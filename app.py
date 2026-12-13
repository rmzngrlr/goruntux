import time
import requests
from flask import Flask, request, jsonify, render_template_string, send_file, Response
import docx
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn
from docx.opc.constants import RELATIONSHIP_TYPE
import io
import re
from PIL import Image as PILImage
import base64
import zipfile
import os
import json
import uuid
import hashlib
import hmac
import secrets
import threading
import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash
from urllib.parse import urlparse, parse_qs

# ----------------- .env YUKLEYICI -----------------
# app.py'yi DOGRUDAN (python app.py) calistirinca da .env okunsun diye (docker-compose
# env_file ile ayni sonuc). Yalniz TANIMSIZ anahtarlari set eder -> mevcut ortam/docker KAZANIR.
# ADMIN_SIFRE, X_VIDEO_TOKEN, GX_AUTH_ZORUNLU vb. dogrudan calismada da devreye girer.
def _gx_env_dosyasi_yukle():
    try:
        yol = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
        if not os.path.exists(yol):
            return
        with open(yol, "r", encoding="utf-8") as f:
            for satir in f:
                satir = satir.strip()
                if not satir or satir.startswith("#") or "=" not in satir:
                    continue
                k, v = satir.split("=", 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k and k not in os.environ:
                    os.environ[k] = v
    except Exception:
        pass

_gx_env_dosyasi_yukle()

# ----------------- GLOBALS & DATA STORAGE -----------------
client_pools = {}
client_jobs = {}
# [FORCE-TRAY] Panel, aktif raporda "Taslak Rafı"na yönlendirme açıksa buraya bildirir (c_id başına bool).
# Açıkken /api/manual/add dedup'ı ATLAR -> raporda zaten olan tweet tekrar yakalanınca havuza GİRER
# (eskiden "duplicate" ile reddediliyordu) -> panelin force-tray divert'i onu Taslak Rafı'na taşır.
client_force_tray = {}

# ----------------- TESHIS (kalici, sifre korumali tani sayfasi) -----------------
# Panel [teshis] loglarini buraya POST eder; /teshis sayfasi (sifre ile) gosterir. Konsol yerine
# buradan bakilir. Sifre: env TESHIS_SIFRE varsa o (duz), yoksa asagidaki HASH (repo'da yalniz hash).
TESHIS_SIFRE_HASH = "1f8de283b8564e9db20bfe63215bf16b9117801c3712f32c7c21690fa0856b18"
_teshis_log = []   # [{t, lvl, msg}] — son 800 kayit (RAM; docker restart'ta sifirlanir)
_TESHIS_MAX = 800

def _teshis_ok(k):
    try:
        k = k or ""
        env = os.environ.get("TESHIS_SIFRE")
        if env:
            return hmac.compare_digest(str(k), str(env))
        return hmac.compare_digest(hashlib.sha256(k.encode("utf-8")).hexdigest(), TESHIS_SIFRE_HASH)
    except Exception:
        return False

def _teshis_ekle(lvl, msg):
    try:
        _teshis_log.append({"t": time.time(), "lvl": (lvl or "info")[:10], "msg": str(msg)[:2000]})
        if len(_teshis_log) > _TESHIS_MAX:
            del _teshis_log[:len(_teshis_log) - _TESHIS_MAX]
    except Exception:
        pass

# --- B (havuz birlesmesi): editor "+" ile eklenen manuel bolumler ARTIK gercek sunucu
# havuzu ogesi olur (link alaninda sentetik "xmanual://<uid>" anahtariyla). Bu bayrak kapaliyken
# tum birlesme davranisi devre disi kalir (auto_start eski kosulsuz temizlige doner, detect_platform
# "manual" dondurmez) -> istemci x_unify_manual bayragiyla birlikte temiz, veri-guvenli geri alma.
X_UNIFY_MANUAL = (os.environ.get("X_UNIFY_MANUAL", "1") != "0")

def is_manual_link(link):
    # Editor-manuel bolum sentetik anahtari. normalize_link_key/x_temizle_link bunu OLDUGU GIBI
    # gecirir (ig/fb/tt/yt/x.com host'u degil), overlay/gorsel/havuz kimligi TEK anahtara duser.
    return bool(link) and str(link).lower().startswith("xmanual://")

def get_client_id():
    try:
        c_id = request.args.get("client_id")
        if not c_id:
            c_id = request.form.get("client_id")
        if not c_id and request.is_json:
            try:
                c_id = request.json.get("client_id")
            except:
                pass
        return c_id or request.remote_addr
    except:
        # Fallback if request context is not active
        return "default"

def get_client_pool():
    c_id = get_client_id()
    if c_id not in client_pools:
        client_pools[c_id] = []
    return client_pools[c_id]

def get_client_job():
    c_id = get_client_id()
    if c_id not in client_jobs:
        client_jobs[c_id] = {
            "job_id": None,
            "scrape_mode": None,
            "tweet_urls": [],
            "results": [],
            "results_count": 0,
            "total_count": 0,
            "status": "idle", # idle, running, completed
            "last_extension_heartbeat": 0.0,
            "start_time": 0.0,
            "end_time": 0.0
        }
    return client_jobs[c_id]

# temp_uploads dizini MUTLAK yol olsun: çalışma dizini (CWD) ne olursa olsun (Docker, .bat,
# farklı klasörden başlatma) görsel yazma ve okuma AYNI yeri gösterir; yoksa dosya "yok" görünüp
# /api/manual/image 500 verebiliyordu.
TEMP_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "temp_uploads")

def save_temp_image(image_bytes):
    if not image_bytes:
        return None
    try:
        os.makedirs(TEMP_DIR, exist_ok=True)
        filepath = os.path.join(TEMP_DIR, f"{uuid.uuid4().hex}.jpg")
        with open(filepath, "wb") as f:
            f.write(image_bytes)
        return filepath
    except Exception as e:
        print(f"save_temp_image error: {e}", flush=True)
        return None

# Clear temp_uploads directory on startup if it exists
if os.path.exists(TEMP_DIR):
    try:
        for f in os.listdir(TEMP_DIR):
            filepath = os.path.join(TEMP_DIR, f)
            if os.path.isfile(filepath):
                os.remove(filepath)
    except Exception as e:
        print(f"Startup clean error: {e}", flush=True)

temp_files = {}

# Fonts list for styling dropdowns
WORD_POPULER_FONTLAR = [
    "Arial", "Calibri", "Cambria", "Century Gothic", "Comic Sans MS", 
    "Consolas", "Courier New", "Georgia", "Helvetica", "Impact", 
    "Segoe UI", "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana"
]

# ----------------- FLASK APP DEFINITION -----------------
app = Flask(__name__)

# ===================== KULLANICI AUTH / YETKI KATMANI =====================
# Sunucu YALNIZCA kimlik + izin + oturum tutar (rapor/icerik ASLA). Kalici SQLite
# (GX_DATA_DIR volume'de) -> docker rebuild hesaplari UCURMAZ. Tek worker + thread'ler:
# tek baglanti + RLock. Geri-donus valfi: GX_AUTH_ZORUNLU=0 -> before_request kapisi kapanir.
GX_DATA_DIR = os.environ.get("GX_DATA_DIR") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "_data")
GX_AUTH_ZORUNLU = (os.environ.get("GX_AUTH_ZORUNLU", "1") != "0")
GX_ADMIN_KULLANICI = "rgurler"              # tek admin (rezerve username)
GX_COOKIE_AD = "gx_session"
GX_COOKIE_MAXAGE = 10 * 365 * 24 * 3600     # ~10 yil = "cerez silinene kadar oturum acik"

_AUTH_LOCK = threading.RLock()
_AUTH_DB = None

def _auth_db():
    global _AUTH_DB
    if _AUTH_DB is None:
        try:
            os.makedirs(GX_DATA_DIR, exist_ok=True)
        except Exception as e:
            print(f"[auth] veri dizini olusturulamadi ({GX_DATA_DIR}): {e}", flush=True)
        _AUTH_DB = sqlite3.connect(os.path.join(GX_DATA_DIR, "goruntux.db"), check_same_thread=False)
        _AUTH_DB.row_factory = sqlite3.Row
        try:
            _AUTH_DB.execute("PRAGMA journal_mode=WAL")
        except Exception:
            pass
    return _AUTH_DB

def _auth_db_init():
    with _AUTH_LOCK:
        db = _auth_db()
        db.execute("""CREATE TABLE IF NOT EXISTS users(
            username TEXT PRIMARY KEY, pass_hash TEXT, is_admin INTEGER DEFAULT 0,
            p_ext INTEGER DEFAULT 0, p_dl INTEGER DEFAULT 0, p_vx INTEGER DEFAULT 0,
            created REAL, last_seen REAL)""")
        db.execute("""CREATE TABLE IF NOT EXISTS sessions(
            token TEXT PRIMARY KEY, username TEXT, created REAL, last_seen REAL, ua TEXT)""")
        # [KILIT] Mevcut DB'lere 'locked' sutunu (yoksa ekle). Kilitli hesap giris yapamaz + acik oturumlari duser.
        try:
            db.execute("ALTER TABLE users ADD COLUMN locked INTEGER DEFAULT 0")
        except Exception:
            pass
        # [EKLENTI SURUM] Kullanicinin KULLANDIGI eklenti surumu (panel bildirir) + en son gorulme zamani.
        for _es_tanim in ("ext_version TEXT", "ext_seen REAL"):
            try:
                db.execute("ALTER TABLE users ADD COLUMN " + _es_tanim)
            except Exception:
                pass
        db.commit()

def _row_locked(row):
    try:
        return bool(row["locked"])
    except Exception:
        return False

def _auth_ad_gecerli(u):
    u = (u or "").strip().lower()
    return bool(re.fullmatch(r"[a-z0-9_.-]{3,32}", u)), u

def _row_val(row, key, default=None):
    # Eski DB satirlarinda yeni sutun (ext_version/ext_seen) olmayabilir -> guvenli oku.
    try:
        v = row[key]
        return default if v is None else v
    except Exception:
        return default

def _auth_user_dict(row):
    if not row:
        return None
    return {
        "username": row["username"], "is_admin": bool(row["is_admin"]),
        "perms": {"extension": bool(row["p_ext"]), "download": bool(row["p_dl"]), "videox": bool(row["p_vx"])},
        "locked": _row_locked(row),
        "ext_version": _row_val(row, "ext_version", ""),
        "ext_seen": _row_val(row, "ext_seen", None),
        "created": row["created"], "last_seen": row["last_seen"],
    }

def _auth_get_user(username):
    with _AUTH_LOCK:
        return _auth_db().execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()

def _auth_create_user(username, password, is_admin=False, perms=(0, 0, 0)):
    now = time.time()
    with _AUTH_LOCK:
        _auth_db().execute(
            "INSERT INTO users(username,pass_hash,is_admin,p_ext,p_dl,p_vx,created,last_seen) VALUES(?,?,?,?,?,?,?,?)",
            (username, generate_password_hash(password), 1 if is_admin else 0, perms[0], perms[1], perms[2], now, now))
        _auth_db().commit()

def _auth_set_password(username, new_password):
    # Kullanici kendi parolasini degistirir (self-service). Oturumlar DUSMEZ (ayni tarayici acik kalir).
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET pass_hash=? WHERE username=?", (generate_password_hash(new_password), username))
        _auth_db().commit()

def _auth_verify(username, password):
    # NOT: kilit kontrolu BURADA YOK -> kilitli hesap giris YAPABILIR (parolasi dogruysa). Panel erisimi
    # before_request gate'inde kilit sayfasiyla engellenir; API uclari 403 doner. [KILIT yeni davranis]
    r = _auth_get_user(username)
    if not r:
        return False
    try:
        return check_password_hash(r["pass_hash"], password)
    except Exception:
        return False

def _auth_touch(username):
    try:
        with _AUTH_LOCK:
            _auth_db().execute("UPDATE users SET last_seen=? WHERE username=?", (time.time(), username))
            _auth_db().commit()
    except Exception:
        pass

def _auth_set_ext_version(username, version):
    # Panel, kullanicinin KULLANDIGI eklenti surumunu (data-x-rapor-version "surum·hash") bildirir -> admin gorur.
    v = (version or "").strip()[:80]
    try:
        with _AUTH_LOCK:
            _auth_db().execute("UPDATE users SET ext_version=?, ext_seen=? WHERE username=?", (v, time.time(), username))
            _auth_db().commit()
    except Exception:
        pass

def _auth_set_perms(username, extension, download, videox):
    # [BAGIMLILIK] indirme + videox eklentiye BAGLI alt-izinlerdir (eklenti olmadan zaten calismaz
    # -> _gxIzin). Eklenti kapaliyken ikisi de ZORLA kapali (tutarlilik; UI baypaslansa da korunur).
    if not extension:
        download = False
        videox = False
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET p_ext=?, p_dl=?, p_vx=? WHERE username=?",
            (1 if extension else 0, 1 if download else 0, 1 if videox else 0, username))
        _auth_db().commit()

def _auth_list_users():
    with _AUTH_LOCK:
        rows = _auth_db().execute("SELECT * FROM users ORDER BY created ASC").fetchall()
    return [_auth_user_dict(r) for r in rows]

def _auth_delete_user(username):
    with _AUTH_LOCK:
        _auth_db().execute("DELETE FROM sessions WHERE username=?", (username,))
        _auth_db().execute("DELETE FROM users WHERE username=?", (username,))
        _auth_db().commit()

def _auth_set_locked(username, locked):
    # [KILIT yeni davranis] Yalnizca locked bayragini yaz; OTURUM SILME. Kilitli kullanici girisli kalir,
    # panel yerine kilit sayfasi gorur; kilit acilinca ayni oturumla panele doner. Enforcement her istekte
    # gate + istemci /api/auth/me yoklamasi (panel: locked->reload; kilit sayfasi: !locked->reload) ile CANLI.
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET locked=? WHERE username=?", (1 if locked else 0, username))
        _auth_db().commit()

def _auth_new_session(username, ua=""):
    tok = secrets.token_urlsafe(32)
    now = time.time()
    with _AUTH_LOCK:
        _auth_db().execute("INSERT INTO sessions(token,username,created,last_seen,ua) VALUES(?,?,?,?,?)",
            (tok, username, now, now, (ua or "")[:200]))
        _auth_db().commit()
    return tok

def _auth_session_user(token):
    if not token:
        return None
    with _AUTH_LOCK:
        s = _auth_db().execute("SELECT username FROM sessions WHERE token=?", (token,)).fetchone()
        if not s:
            return None
        u = _auth_db().execute("SELECT * FROM users WHERE username=?", (s["username"],)).fetchone()
    # [KILIT yeni davranis] Kilitli hesabin oturumu DUSMEZ -> girisli kalir, gate kilit sayfasi gosterir;
    # kilit acilinca ayni oturumla panele doner (hemen kalkar). Kilit durumu her istekte canli okunur.
    return u

def _auth_delete_session(token):
    if not token:
        return
    with _AUTH_LOCK:
        _auth_db().execute("DELETE FROM sessions WHERE token=?", (token,))
        _auth_db().commit()

def _auth_current():
    # Istek cerezinden gecerli kullaniciyi (sqlite Row) cozer; yoksa None.
    try:
        tok = request.cookies.get(GX_COOKIE_AD)
    except Exception:
        tok = None
    return _auth_session_user(tok)

def _auth_secure_req():
    # Cloudflare arkasinda request.is_secure yanlis olabilir -> X-Forwarded-Proto bak.
    try:
        xf = (request.headers.get("X-Forwarded-Proto") or "").lower()
        if xf:
            return "https" in xf
        return bool(request.is_secure)
    except Exception:
        return False

def _auth_set_cookie(resp, token):
    try:
        sec = _auth_secure_req()
        resp.set_cookie(GX_COOKIE_AD, token, max_age=GX_COOKIE_MAXAGE, httponly=True,
            secure=sec, samesite=("None" if sec else "Lax"), path="/")
    except Exception:
        pass
    return resp

def _auth_clear_cookie(resp):
    try:
        sec = _auth_secure_req()
        resp.set_cookie(GX_COOKIE_AD, "", max_age=0, httponly=True,
            secure=sec, samesite=("None" if sec else "Lax"), path="/")
    except Exception:
        pass
    return resp

def _auth_bootstrap_admin():
    # rgurler admin hesabi:
    #  - ILK kurulum (hesap yok): ADMIN_SIFRE ile olustur.
    #  - SONRAKI acilislar: admin bayragi + izinler DAIMA garanti (idempotent), ama PAROLAYA DOKUNMA
    #    -> admin panelden kendi parolasini degistirebilir ve degisiklik deploy/restart'a RAGMEN kalici olur.
    #  - Acil sifirlama: .env'de ADMIN_SIFRE_RESET=1 (ADMIN_SIFRE ile) -> parola ZORLA env'e cekilir.
    #    Kullanildiktan sonra bayragi kaldir (yoksa her acilista yine ezer). [kullanici-auth]
    sifre = os.environ.get("ADMIN_SIFRE")
    sifirla = str(os.environ.get("ADMIN_SIFRE_RESET", "")).strip().lower() in ("1", "true", "yes", "evet", "on", "zorla")
    try:
        r = _auth_get_user(GX_ADMIN_KULLANICI)
        if not r:
            if sifre:
                _auth_create_user(GX_ADMIN_KULLANICI, sifre, is_admin=True, perms=(1, 1, 1))
                print("[auth] admin hesabi (rgurler) olusturuldu (ADMIN_SIFRE).", flush=True)
            else:
                print("[auth] UYARI: rgurler yok ve ADMIN_SIFRE tanimli degil -> admin kurulamadi.", flush=True)
        else:
            with _AUTH_LOCK:
                # admin + izinler her acilista garanti; PAROLA KORUNUR (panelden degistirilebilir, kalici).
                _auth_db().execute("UPDATE users SET is_admin=1, p_ext=1, p_dl=1, p_vx=1 WHERE username=?", (GX_ADMIN_KULLANICI,))
                if sifre and sifirla:
                    _auth_db().execute("UPDATE users SET pass_hash=? WHERE username=?", (generate_password_hash(sifre), GX_ADMIN_KULLANICI))
                    print("[auth] admin parolasi ADMIN_SIFRE_RESET ile SIFIRLANDI (bayragi .env'den kaldirin).", flush=True)
                _auth_db().commit()
    except Exception as e:
        print(f"[auth] admin bootstrap hatasi: {e}", flush=True)

# Kapi atlayan (public) yollar: login/kayit sayfasi+uclari, /api/auth/me (login probe),
# x-video (token), gizlilik, teshis (kendi sifresi), statik asset'ler.
_AUTH_PUBLIC_TAM = {
    "/login", "/api/auth/login", "/api/auth/register", "/api/auth/me", "/api/auth/exists", "/api/auth/logout",
    "/api/x-video", "/gizlilik", "/teshis",
    "/api/teshis/log", "/api/teshis/data", "/api/teshis/clear",
    "/sw.js", "/manifest.webmanifest", "/icon-512.png", "/favicon.ico",
}

def _auth_public_path(p):
    if p in _AUTH_PUBLIC_TAM:
        return True
    for pre in ("/pdfjs/", "/vendor/"):
        if p.startswith(pre):
            return True
    # statik gomulu JS/asset rotalari (kimlik gerektirmez; icerik degil kod)
    if p.endswith((".js", ".css", ".png", ".ico", ".webmanifest", ".svg", ".woff", ".woff2", ".ttf")):
        return True
    return False

def _auth_login_redirect():
    rr = Response(status=302)
    rr.headers["Location"] = "/login"
    return rr

@app.before_request
def _auth_gate():
    # GERI-DONUS VALFI: GX_AUTH_ZORUNLU=0 -> kapi tumuyle kapali (acik erisim).
    if not GX_AUTH_ZORUNLU:
        return None
    try:
        p = request.path or "/"
    except Exception:
        return None
    if request.method == "OPTIONS":
        return None
    if _auth_public_path(p):
        return None
    user = _auth_current()
    # Admin sayfasi + admin uclari -> admin SART (kilitli ise de reddet).
    if p == "/admin" or p.startswith("/api/admin/"):
        if not user:
            return _auth_login_redirect() if p == "/admin" else (jsonify({"error": "giris gerekli"}), 401)
        # Kilitli: API -> JSON 403; /admin sayfasi -> tam-ekran kilit bildirimi (admin de olsa).
        if _row_locked(user):
            if p.startswith("/api/"):
                return jsonify({"error": "Hesabınız kilitli.", "locked": True, "loggedIn": True}), 403
            return Response(LOCKED_PAGE, mimetype="text/html")
        # Admin degil: API -> JSON 403; /admin sayfasi -> kilit ekrani tarzinda sik "erisim yok" sayfasi.
        if not user["is_admin"]:
            if p.startswith("/api/"):
                return (jsonify({"error": "Yetkisiz"}), 403)
            return Response(_erisim_yok_sayfa(
                "Bu sayfaya erişim izniniz yok.",
                "Yönetim paneline yalnızca yöneticiler erişebilir.",
                "Yetkisiz erişim"
            ), mimetype="text/html", status=403)
        return None
    if user:
        # [KILIT] Kilitli hesap girisli kalir ama panele/SPA'ya GIREMEZ: sayfa istegi -> tam-ekran kilit
        # bildirimi (LOCKED_PAGE); API istegi -> 403. Kilit her istekte canli okunur (admin kilitleyince hemen,
        # acinca hemen kalkar; istemci /api/auth/me yoklamasi reload tetikler).
        if _row_locked(user):
            if p.startswith("/api/"):
                return jsonify({"error": "Hesabınız kilitli.", "locked": True, "loggedIn": True}), 403
            return Response(LOCKED_PAGE, mimetype="text/html")
        return None
    # Oturum yok:
    if p.startswith("/api/"):
        return jsonify({"error": "giris gerekli", "loggedIn": False}), 401
    return _auth_login_redirect()

try:
    _auth_db_init()
    _auth_bootstrap_admin()
except Exception as _auth_e:
    print(f"[auth] baslatma hatasi: {_auth_e}", flush=True)

@app.after_request
def add_header(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '-1'
    # [PDF WEBSHOT] pdf.js (self-host, ~1.3MB) ?v=app_build ile sürümlü -> no-store'u EZ, uzun önbellek (her panel açılışında yeniden inmesin). gzip devam eder.
    try:
        if request.path.startswith('/pdfjs/'):
            response.headers['Cache-Control'] = 'public, max-age=31536000, immutable'
            response.headers.pop('Pragma', None); response.headers.pop('Expires', None)
    except Exception:
        pass
    # [HIZ 2026-11-11] gzip: `no-store` KORUNUR, yalnız gövde sıkıştırılır. Panel her açılışta render-bloke ~906KB (panel
    # HTML 465KB + x-editor.js 337KB + yerel JS) indiriyordu → "kabuk geldi, Raporlarım uzun süre boş" = scriptler inene
    # kadar içerik JS'i çalışamıyor. gzip ~253KB'a düşürür (%72). send_file (direct_passthrough), zaten-kodlanmış ve
    # küçük/ikili yanıtlar atlanır. Tersine çevrilebilir: bu bloğu kaldır → eski davranış.
    try:
        _gzip_yanit(response)
    except Exception:
        pass
    return response

def _gzip_yanit(response):
    import gzip as _gz
    ae = (request.headers.get('Accept-Encoding') or '').lower()
    if 'gzip' not in ae:
        return
    if getattr(response, 'direct_passthrough', False):      # send_file / streamed → dokunma
        return
    if response.headers.get('Content-Encoding'):            # zaten kodlanmış
        return
    ct = (response.content_type or '').lower()
    if not ('text/' in ct or 'javascript' in ct or 'json' in ct or 'html' in ct or 'xml' in ct or 'css' in ct or 'svg' in ct):
        return
    data = response.get_data()
    if data is None or len(data) < 600:                     # küçük yanıt: sıkıştırma kârsız
        return
    comp = _gz.compress(data, 6)
    if len(comp) >= len(data):
        return
    response.set_data(comp)
    response.headers['Content-Encoding'] = 'gzip'
    response.headers['Content-Length'] = str(len(comp))
    v = response.headers.get('Vary')
    if not v:
        response.headers['Vary'] = 'Accept-Encoding'
    elif 'accept-encoding' not in v.lower():
        response.headers['Vary'] = v + ', Accept-Encoding'

# ===================== PWA (dik-mobil: ana ekrana ekle, standalone, zoom/scroll kapalı) =====================
# İkon BAŞLANGIÇTA bellekte üretilir (PIL container'da var) -> Dockerfile/yeni dosya GEREKMEZ. Marka: mavi
# yuvarlak kare (#1d9bf0) + beyaz "genişlet" kadraj köşeleri + X (favicon ile aynı). Manifest + SW inline route.
def _pwa_ikon_png(size=512):
    from PIL import Image, ImageDraw
    S = int(size); img = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 7 / 32), fill=(29, 155, 240, 255))
    w = max(2, int(round(S * 2.4 / 32))); sc = S / 32.0
    def _p(x, y): return (x * sc, y * sc)
    def _poly(pts):
        pp = [_p(x, y) for (x, y) in pts]
        d.line(pp, fill=(255, 255, 255, 255), width=w, joint='curve')
        for (x, y) in (pp[0], pp[-1]):
            d.ellipse([x - w / 2.0, y - w / 2.0, x + w / 2.0, y + w / 2.0], fill=(255, 255, 255, 255))
    _poly([(9, 12), (9, 9), (12, 9)]); _poly([(20, 9), (23, 9), (23, 12)])
    _poly([(23, 20), (23, 23), (20, 23)]); _poly([(12, 23), (9, 23), (9, 20)])
    _poly([(13, 13), (19, 19)]); _poly([(19, 13), (13, 19)])
    b = io.BytesIO(); img.save(b, 'PNG'); return b.getvalue()

try:
    PWA_ICON = _pwa_ikon_png(512)
except Exception as _pe:
    print("[pwa] ikon uretilemedi:", _pe, flush=True); PWA_ICON = None

PWA_MANIFEST = json.dumps({
    "name": "GörüntüX", "short_name": "GörüntüX", "start_url": "/", "scope": "/",
    "display": "standalone", "orientation": "any", "background_color": "#0e141f", "theme_color": "#0e141f",
    "icons": [
        {"src": "/icon-512.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ]
})
# Minimal SW: install/activate + (Chrome installability için ŞART) fetch dinleyicisi (no-op -> ağ normal).
PWA_SW = ("self.addEventListener('install',function(e){self.skipWaiting();});"
          "self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});"
          "self.addEventListener('fetch',function(e){});")

@app.route('/icon-512.png', methods=['GET'])
def pwa_icon():
    if PWA_ICON:
        return send_file(io.BytesIO(PWA_ICON), mimetype='image/png')
    return ('', 404)

@app.route('/manifest.webmanifest', methods=['GET'])
def pwa_manifest():
    from flask import Response
    return Response(PWA_MANIFEST, mimetype='application/manifest+json')

@app.route('/sw.js', methods=['GET'])
def pwa_sw():
    from flask import Response
    return Response(PWA_SW, mimetype='application/javascript')

# ----------------- DOCX FORMATTING HELPERS -----------------
def hex_to_rgb(hex_str):
    hex_str = hex_str.lstrip('#')
    return RGBColor(int(hex_str[0:2], 16), int(hex_str[2:4], 16), int(hex_str[4:6], 16))

def cizgi_ekle(paragraf):
    pPr = paragraf._p.get_or_add_pPr()
    pBdr = parse_xml(r'<w:pBdr %s><w:bottom w:val="single" w:sz="6" w:space="4" w:color="auto"/></w:pBdr>' % nsdecls('w'))
    pPr.append(pBdr)

def belgenin_fontunu_ayarla(doc_obj, font_name):
    style_normal = doc_obj.styles['Normal']
    style_normal.font.name = font_name

def baslik_formatla(metin):
    if not metin:
        return ""
    # We no longer aggressively add parentheses around @usernames
    metin = re.sub(r'\s+', ' ', metin).strip()
    return metin

def tweet_kullanici_adi_oku(link):
    if not link:
        return None
    # X/Twitter: x.com/<kullanıcı>/... adresinde İLK yol parçası kullanıcı adıdır.
    # İlk parçayı almak, profil linkinde sonda /media, /with_replies, /photo,
    # /status/<id> gibi ekler olsa BİLE kullanıcı adını doğru verir; böylece profil
    # kartı aynı hesabın tweetleriyle TEK başlık altında gruplanır.
    # Twitter'ın rezerve yollarını (home, search, i, ...) eleriz.
    m = re.search(r'(?:x|twitter)\.com/([^/?#]+)', link, re.IGNORECASE)
    if m:
        uname = m.group(1).lower()
        reserved = {"home", "explore", "notifications", "messages", "search", "i",
                    "settings", "compose", "hashtag", "login", "logout", "signup",
                    "share", "intent", "tos", "privacy", "about", "download"}
        if uname and uname not in reserved:
            return uname
    # Instagram post/reel link - attempt to get username if it's not a generic /p/ URL
    # Unfortunately standard instagram.com/p/ID urls don't contain the username.
    # We will return None for those and rely on the item's title in manual_generate
    # if we want to group Instagram posts. For now, Instagram posts might not group correctly
    # just by URL. Let's return None and we will patch manual_generate instead.
    return None

# Instagram/X gönderilerinde aynı gönderinin embed/normal veya sonda '/' olan
# varyasyonlarını tek bir link olarak eşleştirmek için normalleştirir.
# Böylece aynı gönderi (biri ekran görüntüsü, biri başlık taşıyan) iki ayrı
# havuz öğesine bölünmez.
def normalize_link_key(link):
    if not link:
        return ""
    # --- Faz FB-1: Facebook'ta KIMLIK SORGUDA olabilir (permalink.php?story_fbid=..&id=..,
    # photo.php?fbid=.., /watch/?v=..) -> '?' ile KESMEK YASAK. Kesilirse aynı sayfadaki
    # TUM permalink gonderileri TEK anahtara duser ve IndexedDB'de goruntuler birbirini EZER
    # (hata vermez; rapor dogru link + YANLIS gorselle cikar).
    # fb_canonical_link IDEMPOTENT -> ham link de kanonik link de AYNI anahtari verir.
    # JS ikizi xNormLink AYNI kurali uygular; IKISINI BIRDEN degistir.
    # NOT: guard substring degil detect_platform — 'evil.com/?u=facebook.com' bu dala SAPMAMALI,
    # yoksa onun anahtari da degisir (sorgusu korunur) ve bayt-esitlik bozulur.
    if detect_platform(link) == "fb":
        # Anahtar her zaman kucuk harf (mevcut davranisla ayni: IG /p/CxYz bugun de kucultuluyor).
        # KANONIK LINK orijinal buyuk-kucuk harfi korur ve .docx'e o girer — anahtar yalnizca anahtardir,
        # ondan URL geri kurulmaz.
        return fb_canonical_link(link).split("#")[0].rstrip("/").lower()
    # --- Faz TT-1: TikTok'ta kimlik YOLDA -> sorgu atilabilir (asagidaki varsayilan dal
    # bunu zaten yapardi). AMA yine de delege ediyoruz cunku tt_canonical_link HOST'u da
    # normalize ediyor (m./çıplak -> www). Varsayilan dala biraksaydik
    # m.tiktok.com/@u/video/1 ile www.tiktok.com/@u/video/1 AYRI anahtar olurdu; havuz
    # linki kanonik (www) uretildigi icin gorsel HAM linkin anahtarina yazilir ve
    # ayrisirlardi -> gorsel SESSIZCE kaybolurdu (FB'de ogrenilen tam bu tuzak).
    # JS ikizi xNormLink AYNI kurali uygular; IKISINI BIRDEN degistir.
    if detect_platform(link) == "tt":
        return tt_canonical_link(link).split("#")[0].rstrip("/").lower()
    # --- Faz YT-1: YouTube'da /watch?v=ID kimligi SORGUDA -> '?' ile KESMEK YASAK
    # (FB'deki tuzagin aynisi). Kesilirse TUM izleme linkleri tek anahtara duser ve
    # IndexedDB'de goruntuler birbirini EZER: rapor dogru link + YANLIS gorselle cikar.
    # yt_canonical_link IDEMPOTENT + youtu.be/live/embed formlarini watch?v=ID'ye
    # indiriyor -> ayni video hangi bicimde yapistirilirsa yapistirilsin TEK anahtar.
    # JS ikizi xNormLink AYNI kurali uygular; IKISINI BIRDEN degistir.
    if detect_platform(link) == "yt":
        return yt_canonical_link(link).split("#")[0].rstrip("/").lower()
    l = link.split("?")[0].split("#")[0].strip()
    l = re.sub(r'/embed/?$', '', l, flags=re.IGNORECASE)
    l = l.rstrip('/')
    return l.lower()

def x_temizle_link(link):
    # X/Twitter linklerindeki sorgu (?s=20, ?t=...) ve hash'i atıp kanonik linke çevir.
    # Instagram: reel/reels/tv + izleme parametreleri (?igsh vb.) atılıp kanonik /p/CODE'e çevrilir
    #   (reel tam-ekran oynatıcıda açılıp SS alınamıyordu; /p/ gönderi kartıyla açılır). Carousel
    #   için ?img_index KORUNUR.
    # Gorunumu/orijinal buyuk-kucuk harfi korur; yalnizca sorgu/hash'i kirpar (X icin).
    try:
        if not link:
            return link
        # [WEBSHOT] xmanual:// (editor-manuel / webshot kimligi) OLDUGU GIBI gecer. Webshot linki
        # '?u=<encode edilmis gercek URL>' tasir; encode icinde "max.com" gibi bir dizge olursa asagidaki
        # sosyal substring kontrolleri yanlis tetiklenip sorguyu (gercek URL'yi) kirpardi -> burada kes.
        if is_manual_link(link):
            return link
        low = link.lower()
        if "instagram.com" in low:
            m = re.search(r"/(?:p|reel|reels|tv)/([^/?#]+)", link, re.I)
            if not m:
                return link.split("#")[0].split("?")[0]
            out = "https://www.instagram.com/p/" + m.group(1)
            im = re.search(r"[?&]img_index=([^&#]+)", link, re.I)
            if im:
                out += "?img_index=" + im.group(1)
            return out
        # --- Faz FB-1: Facebook (SALT EKLEME — X/IG dallari degismedi) ---
        if detect_platform(link) == "fb":
            return fb_canonical_link(link)
        # --- Faz YT-1: YouTube (SALT EKLEME) ---
        # Sorgu copu atilir (?t=42s zaman damgasi, ?list=PL... oynatma listesi,
        # ?si=/?pp= paylasim izleme kodu) ve youtu.be/live/embed -> watch?v=ID'ye iner.
        if detect_platform(link) == "yt":
            return yt_canonical_link(link)
        # --- Faz TT-1: TikTok (SALT EKLEME) ---
        # Havuza/rapora giren GORUNUR link. Sorgu atilir: ?is_from_webapp=1&web_id=...
        # web_id TARAYICI izleme kimligidir — raporda durmasi hem cirkin hem anlamsiz,
        # ustelik ayni gonderinin iki linkini farkli gosterirdi (FB'de fbclid ile ayni is).
        if detect_platform(link) == "tt":
            return tt_canonical_link(link)
        if "x.com" in low or "twitter.com" in low:
            return link.split("#")[0].split("?")[0]
        return link
    except Exception:
        return link

# ----------------- PLATFORM TESPITI (Faz FB-1) -----------------
# Platform HICBIR YERDE saklanmaz; her seferinde linkten turetilir. Kural UCLU:
# 'x' | 'ig' | 'fb'. BILINMEYEN -> 'x' (bugunku davranis KORUNUR).
# JS ikizleri: XPlat.platform() (/x-platform.js) ve xPlatformOf() (background.js).
# UCUNU BIRDEN degistir; ayrisirlarsa gruplama/anahtar/goruntu eslesmesi bozulur.

def _is_fb_host(h):
    h = (h or "").lower()
    return h == "facebook.com" or h.endswith(".facebook.com")

def _is_tt_host(h):
    # Faz TT-1. FB ile ayni desen: host-hassas (substring DEGIL) ->
    # 'evil.com/?u=tiktok.com' bu dala SAPMAZ.
    # vm./vt. KISA link alan adlaridir ve tiktok.com altindadir -> buraya dahil.
    h = (h or "").lower()
    return h == "tiktok.com" or h.endswith(".tiktok.com")

def _is_yt_host(h):
    # Faz YT-1. Ayni host-hassas desen.
    # youtu.be AYRI bir alan adidir (youtube.com altinda DEGIL) -> ayrica yazilmali.
    h = (h or "").lower()
    return (h == "youtube.com" or h.endswith(".youtube.com")
            or h == "youtu.be" or h.endswith(".youtu.be"))

def _url_host(link):
    try:
        s = (link or "").strip()
        if s and not re.match(r'^https?://', s, re.I):
            s = "https://" + s.lstrip("/")
        return (urlparse(s).hostname or "").lower()
    except Exception:
        return ""

def detect_platform(link):
    low = (link or "").lower()
    if is_manual_link(link):          # B9: editor-manuel bolum -> kendi platformu ('manual')
        return "manual"
    if "instagram.com" in low:        # MEVCUT KURAL — bilerek DEGISTIRILMEDI
        return "ig"
    _h = _url_host(link)
    if _is_fb_host(_h):               # host-hassas. 'evil.com/?u=facebook.com' KACMAZ,
        return "fb"                   # cunku substring degil gercek host'a bakiyoruz.
    if _is_tt_host(_h):               # Faz TT-1
        return "tt"
    if _is_yt_host(_h):               # Faz YT-1 (yeni)
        return "yt"
    return "x"                        # MEVCUT VARSAYILAN
    # NOT: varsayilan 'x' oldugu icin TANINMAYAN her link sessizce X sayilir. TikTok
    # eklenmeden once bir tiktok linki X basligi altinda rapora giriyordu — FB'de de
    # ayni tuzak vardi. Yeni platform eklerken bu dal MUTLAKA once yazilmali.

# Facebook KIMLIK parametreleri. SIRA ONEMLI: kanonik cikti sabit olsun diye
# beyaz-liste bu sirayla yeniden kurulur (asla kara liste — bilinmeyen izleme
# parametresi eklendiginde sessizce sizmasin).
_FB_ID_PARAMS = ("story_fbid", "id", "fbid", "v")

def fb_canonical_link(link):
    """Facebook linkini kanonik forma cevirir.

    IDEMPOTENT olmak ZORUNDA: kendi ciktisina tekrar uygulandiginda AYNI sonucu
    vermeli. Cunku yerel goruntu anahtari HAM link'ten, havuz link'i KANONIK
    link'ten uretiliyor (widget.js deliverLocalImage vs submit_word_result);
    ikisi ayrisirsa GORSEL SESSIZCE KAYBOLUR.

    X/IG'de kimlik YOLDA (/status/123, /p/CODE) ama FB'de sik sik SORGUDA
    (permalink.php?story_fbid=..&id=..) -> '?' ile kesmek YASAK.
    """
    try:
        s = (link or "").strip()
        if not s:
            return link
        if not re.match(r'^https?://', s, re.I):
            s = "https://" + s.lstrip("/")
        u = urlparse(s)
        if not _is_fb_host(u.hostname):
            return link                      # FB DEGIL -> DOKUNMA
        path = (u.path or "/").rstrip("/")
        low = path.lower()
        q = parse_qs(u.query or "", keep_blank_values=False)

        def g(k):
            v = q.get(k) or []
            return v[0] if v and v[0] else None

        base = "https://www.facebook.com"     # m./web./mbasic. -> www. (host normalizasyonu)

        # 1) /groups/{g}/posts/{id}  (permalink/{id} varyanti AYNI gonderi)
        m = re.match(r'^/groups/([^/]+)/(?:posts|permalink)/([^/]+)$', path, re.I)
        if m:
            return base + "/groups/" + m.group(1) + "/posts/" + m.group(2)
        # 2) /{ad}/posts/{id}
        m = re.match(r'^/([^/]+)/posts/([^/]+)$', path, re.I)
        if m:
            return base + "/" + m.group(1) + "/posts/" + m.group(2)
        # 3) /share/{p|v|r}/{kod}
        m = re.match(r'^/share/([pvr])/([^/]+)$', path, re.I)
        if m:
            return base + "/share/" + m.group(1).lower() + "/" + m.group(2)
        # 4) /reel/{id}
        m = re.match(r'^/reel/([^/]+)$', path, re.I)
        if m:
            return base + "/reel/" + m.group(1)
        # 5) /watch/?v={id}
        if low in ("/watch", "/video.php"):
            v = g("v")
            return (base + "/watch/?v=" + v) if v else base + low
        # 6) photo.php?fbid= ve /photo/?fbid= AYNI fotograf (fbid kuresel tekil) -> TEK form.
        #    set/type yalnizca albom baglami, kimlik DEGIL.
        if low in ("/photo.php", "/photo"):
            fbid = g("fbid")
            return (base + "/photo/?fbid=" + fbid) if fbid else base + low
        # 7) permalink.php / story.php — story.php ile permalink.php BILEREK
        #    birlestirilmedi (FB erisimi olmadan dogrulanamaz; Faz 3'e birakildi).
        if low in ("/permalink.php", "/story.php"):
            sf, pid = g("story_fbid"), g("id")
            out = base + low
            if sf:
                out += "?story_fbid=" + sf
                if pid:
                    out += "&id=" + pid
            return out
        # 8) Taninmayan FB formu: host'u normalize et, YALNIZ beyaz-liste parametrelerini tut.
        keep = [(k, g(k)) for k in _FB_ID_PARAMS if g(k)]
        out = base + path
        if keep:
            out += "?" + "&".join(k + "=" + v for k, v in keep)
        return out
    except Exception:
        return link

def fb_page_slug(link):
    """FB linkinden sayfa/grup kimligini SADECE URL'den cikarir; yoksa None.

      /{ad}/posts/{id}               -> 'ad'
      permalink.php?story_fbid=&id=Y -> 'Y'  (sayisal sayfa id'si — cirkin ama KARARLI)
      /groups/{g}/posts/{id}         -> 'group:{g}'
      /share/p, /reel, /watch, /photo -> None  (isim YALNIZCA Faz 2'de yakalamadan gelir)
    """
    try:
        c = fb_canonical_link(link)
        u = urlparse(c if re.match(r'^https?://', c or "", re.I) else "https://" + (c or "").lstrip("/"))
        if not _is_fb_host(u.hostname):
            return None
        path = (u.path or "").rstrip("/")
        m = re.match(r'^/groups/([^/]+)/posts/', path, re.I)
        if m:
            return "group:" + m.group(1).lower()
        m = re.match(r'^/([^/]+)/posts/', path, re.I)
        if m:
            return m.group(1).lower()
        if path.lower() in ("/permalink.php", "/story.php"):
            q = parse_qs(u.query or "")
            v = (q.get("id") or [None])[0]
            return v.lower() if v else None
        return None      # /share/p, /reel, /watch, /photo -> URL'de isim YOK
    except Exception:
        return None

# --- Faz TT-1: TikTok kanonik link ---
# FB'nin aksine KIMLIK YOLDA (/@kullanici/video/{id}) -> "kimlik sorguda" cehennemi YOK.
# Sorgu TAMAMEN atilir: is_from_webapp, web_id (tarayici izleme kimligi), sender_device...
# hepsi izleme copu; hicbiri gonderiyi ayirt etmez.
#
# IDEMPOTENT olmak ZORUNDA (FB'de ogrenildi): gorsel yazma anahtari HAM linkten, havuz
# linki KANONIK linkten uretiliyor. Ayrisirlarsa goruntuler SESSIZCE kaybolur.
#   tt_canonical_link(tt_canonical_link(x)) == tt_canonical_link(x)
#
# HOST: m./çıplak tiktok.com -> www.tiktok.com. AMA vm./vt. KORUNUR — onlar KISA link
# alan adlari, ayri bir gonderi uzayi; www'ye cevirmek farkli bir sayfaya isaret ederdi.
_TT_KISA_HOSTLAR = ("vm.tiktok.com", "vt.tiktok.com")

def tt_canonical_link(link):
    try:
        s = (link or "").strip()
        if not s:
            return ""
        if not re.match(r'^https?://', s, re.I):
            s = "https://" + s.lstrip("/")
        u = urlparse(s)
        host = (u.hostname or "").lower()
        if not _is_tt_host(host):
            return link
        path = (u.path or "/").rstrip("/")
        if host in _TT_KISA_HOSTLAR:
            # Kisa link: hedefi ancak YONLENME cozer (FB /share/ ile ayni durum).
            # Host'a DOKUNMA, yolu oldugu gibi birak, yalnizca sorguyu at.
            return "https://" + host + (path or "/")
        # Ana site: m./çıplak -> www
        return "https://www.tiktok.com" + (path or "/")
    except Exception:
        return link

# --- Faz YT-1: YouTube kanonik link ---
# UC AYRI KIMLIK YERI (kapsam kullanici karari: video + Shorts + topluluk gonderisi):
#   /watch?v=ID   -> kimlik SORGUDA (FB'deki tuzagin aynisi: '?' ile kesmek YASAK)
#   /shorts/ID    -> kimlik YOLDA
#   /post/ID      -> kimlik YOLDA
#
# AYNI VIDEO, FARKLI BICIMLER -> hepsi AYNI kanonige inmeli, yoksa ayni videoyu iki
# bicimde yapistirinca havuzda IKI oge olur ve iki kez ekran goruntusu alinir:
#   youtu.be/ID          (olculdu: www.youtube.com/watch?v=ID'ye YONLENIYOR)
#   /live/ID, /embed/ID, /v/ID
# Shorts BILEREK AYRI birakildi: /shorts/ID ile /watch?v=ID ayni videoyu gosterse de
# YERLESIMLERI tamamen farkli (dikey oynatici vs normal) -> ayni kanonige indirmek
# yanlis yerlesimde yakalama yapardi.
#
# ATILAN sorgu parametreleri: t/start (zaman damgasi), list/index (oynatma listesi),
# pp/si/feature/ab_channel (izleme/paylasim copu). BEYAZ LISTE degil, yalnizca 'v'
# korunuyor -> bilinmeyen yeni parametreler de kendiliginden atilir.
_YT_KISA_HOSTLAR = ("youtu.be", "www.youtu.be")

def yt_canonical_link(link):
    try:
        s = (link or "").strip()
        if not s:
            return ""
        if not re.match(r'^https?://', s, re.I):
            s = "https://" + s.lstrip("/")
        u = urlparse(s)
        host = (u.hostname or "").lower()
        if not _is_yt_host(host):
            return link
        path = (u.path or "/").rstrip("/")
        q = parse_qs(u.query or "")
        def vid(x):
            return x if re.match(r'^[A-Za-z0-9_-]{5,20}$', x or "") else None
        # 1) youtu.be/ID -> watch?v=ID (olculdu: gercekten oraya yonleniyor)
        if host in _YT_KISA_HOSTLAR:
            m = re.match(r'^/([^/]+)$', path)
            v = vid(m.group(1)) if m else None
            return ("https://www.youtube.com/watch?v=" + v) if v else ("https://www.youtube.com" + (path or "/"))
        # 2) /watch?v=ID  (kimlik SORGUDA)
        if path.lower() == "/watch":
            v = vid((q.get("v") or [None])[0])
            if v:
                return "https://www.youtube.com/watch?v=" + v
            return "https://www.youtube.com/watch"
        # 3) /live/ID, /embed/ID, /v/ID -> normal izleme sayfasi (ayni video, ayni yerlesim)
        m = re.match(r'^/(?:live|embed|v)/([^/]+)$', path, re.I)
        if m:
            v = vid(m.group(1))
            if v:
                return "https://www.youtube.com/watch?v=" + v
        # 4) /shorts/ID -> AYRI tutulur (yerlesim farkli)
        m = re.match(r'^/shorts/([^/]+)$', path, re.I)
        if m:
            v = vid(m.group(1))
            if v:
                return "https://www.youtube.com/shorts/" + v
        # 5) /post/ID -> topluluk gonderisi
        m = re.match(r'^/post/([^/]+)$', path, re.I)
        if m:
            return "https://www.youtube.com/post/" + m.group(1)
        # 6) Taninmayan (kanal sayfasi vb.): host normalize + sorguyu at.
        return "https://www.youtube.com" + (path or "/")
    except Exception:
        return link

def yt_kanal_oku(link):
    """YouTube kanal adi — YALNIZCA URL'de varsa.

    /@kanal/... formunda vardir; ama KAPSAMDAKI formlarin hicbirinde (watch?v=,
    /shorts/, /post/) kanal URL'de YOKTUR -> None doner ve gruplama, yakalamadan
    gelen kanal adina duser (FB'deki /share/ durumunun aynisi).
    """
    try:
        if not link or detect_platform(link) != "yt":
            return None
        u = urlparse(yt_canonical_link(link))
        m = re.match(r'^/@([^/]+)', u.path or "", re.I)
        return m.group(1).lower() if m else None
    except Exception:
        return None

def tt_kullanici_adi_oku(link):
    """TikTok kullanici adi — YOLDAN. /@rtedijital/video/123 -> 'rtedijital'.

    FB'nin aksine bu HER kanonik gonderi linkinde VAR (FB'de /share/, /reel/, /watch/
    formlarinda URL'de isim YOKTU ve yakalamayi beklemek gerekiyordu). Yani TikTok'ta
    gruplama Faz 1'de, YAKALAMA OLMADAN calisir.
    Kisa linkte (vm./vt.) isim yok -> None; gercek ad yonlenmeden/yakalamadan gelir.
    """
    try:
        if not link or detect_platform(link) != "tt":
            return None
        u = urlparse(tt_canonical_link(link))
        m = re.match(r'^/@([^/]+)/(?:video|photo)/\d+', u.path or "", re.I)
        return m.group(1).lower() if m else None
    except Exception:
        return None

# Kullanıcı adı çıkarılamadığında kullanılan genel/yer tutucu başlıklar.
# Bunlar gerçek bir kullanıcı adı geldiğinde üzerine yazılabilir kabul edilir.
_GENERIC_TITLES = {"@instagram_user", "instagram_user", "instagram gönderisi", "instagram gonderisi",
                   "@facebook_user", "facebook_user", "facebook gönderisi", "facebook gonderisi",
                   "@tiktok_user", "tiktok_user", "tiktok gönderisi", "tiktok gonderisi",
                   "@youtube_user", "youtube_user", "youtube videosu", "youtube gönderisi", "youtube gonderisi"}

def is_generic_title(t):
    if not t:
        return True
    return t.strip().lower() in _GENERIC_TITLES

def pool_group_key(item):
    # manual_generate ile AYNI gruplama anahtarı: profil kartı ve tweetler aynı hesapta
    # birleşsin diye. X için kullanıcı adı, Instagram için başlık; ikisi de yoksa None (standalone).
    # v3.75: group_override EN YUKSEK oncelik. RT'li tweet "Rapora Ekle" ile eklendiginde
    # widget RT YAPANIN @kullanici adini group_override olarak gonderir; link'ten turetilen
    # tweet SAHIBI yerine RT yapan kullanilir (kullanici karari). Yalnizca X reposttan gelir,
    # bare handle -> X ad uzayi (fb:/tt:/yt: onekleriyle cakismaz).
    _go = (item.get("group_override") or "").strip().lstrip("@").lower()
    if _go:
        return _go
    link = item.get("link", "") or ""
    username = tweet_kullanici_adi_oku(link)
    if not username and link and "instagram.com" in link.lower():
        t = (item.get("title", "") or "").strip()
        username = t.lower() if t else "@instagram_user"
    # --- Faz FB-1 (SALT EKLEME: X/IG dallari yukarida DEGISMEDI) ---
    # FB anahtarlari 'fb:' ONEKLI olmak ZORUNDA: grup anahtarlari platforma gore
    # isimlendirilmemis, dolayisiyla FB sayfasi 'bbcnews' ile X hesabi '@bbcnews'
    # ayni anahtara duser ve TEK Baslik 2 altinda birlesirdi (ayni markayi X/IG/FB'de
    # izlemek bu urunun ana kullanimi -> ilk gunden cakisirdi).
    # SLUG-ONCE (IG'nin baslik-once mantigindan bilerek FARKLI): slug URL'den gelir,
    # yani Faz 1'de YAKALAMA OLMADAN da gruplama calisir ve test edilebilir.
    if not username and link and detect_platform(link) == "fb":
        slug = fb_page_slug(link)
        if slug:
            username = "fb:" + slug
        else:
            # /share/p, /reel, /watch, /photo -> URL'de isim YOK; gercek ad Faz 2'de
            # yakalamadan gelir ve is_generic_title uzerinden yer tutucunun ustune yazilir.
            t = (item.get("title", "") or "").strip()
            username = ("fb:" + t.lower()) if (t and not is_generic_title(t)) else "fb:@facebook_user"
    # --- Faz TT-1 (SALT EKLEME) ---
    # 'tt:' oneki FB ile AYNI gerekce: TikTok @rtedijital ile X @rtedijital ayni anahtara
    # duser ve TEK Baslik 2 altinda birlesirdi. Onek olmadan cakisirlar.
    # SLUG-ONCE: FB'den farkli olarak TikTok'ta ad HER kanonik gonderi linkinde var ->
    # gruplama yakalama olmadan calisir.
    if not username and link and detect_platform(link) == "tt":
        slug = tt_kullanici_adi_oku(link)
        if slug:
            username = "tt:" + slug
        else:
            # Kisa link (vm./vt./t/) -> URL'de isim YOK; gercek ad yonlenmeden veya
            # yakalamadan gelir ve is_generic_title uzerinden yer tutucunun ustune yazilir.
            t = (item.get("title", "") or "").strip()
            username = ("tt:" + t.lower()) if (t and not is_generic_title(t)) else "tt:@tiktok_user"
    # --- Faz YT-1 (SALT EKLEME) ---
    # 'yt:' oneki FB/TT ile AYNI gerekce: YouTube kanali 'ntvspor' ile X hesabi
    # '@ntvspor' ayni anahtara duser ve TEK Baslik 2 altinda birlesirdi.
    # KAPSAMDAKI formlarda (watch?v=, /shorts/, /post/) kanal URL'de YOK -> gercek ad
    # yakalamadan gelir ve is_generic_title uzerinden yer tutucunun ustune yazilir
    # (FB'nin /share/ durumunun aynisi).
    if not username and link and detect_platform(link) == "yt":
        kanal = yt_kanal_oku(link)
        if kanal:
            username = "yt:" + kanal
        else:
            t = (item.get("title", "") or "").strip()
            username = ("yt:" + t.lower()) if (t and not is_generic_title(t)) else "yt:@youtube_user"
    return username if username else None

def iter_paragraphs_with_hyperlinks(paragraph):
    text = ""
    for child in paragraph._p:
        if child.tag.endswith('r'):
            for t in child.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"):
                if t.text: text += t.text
        elif child.tag.endswith('hyperlink'):
            for t in child.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"):
                if t.text: text += t.text
    return text.strip()

def stili_uygula(run, font_name, size_pt, color_hex, bold=False, italic=False, underline=False):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.font.color.rgb = hex_to_rgb(color_hex)
    run.bold = bold
    run.italic = italic
    run.underline = underline

def link_ekle_hyperlink(paragraf, url, metin, font_name, size_pt, color_hex, underline=False):
    part = paragraf.part
    r_id = part.relate_to(url, RELATIONSHIP_TYPE.HYPERLINK, is_external=True)

    hyperlink = OxmlElement('w:hyperlink')
    hyperlink.set(qn('r:id'), r_id)

    new_run = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')

    c = OxmlElement('w:color')
    c.set(qn('w:val'), color_hex.lstrip('#'))
    rPr.append(c)

    sz = OxmlElement('w:sz')
    sz.set(qn('w:val'), str(size_pt * 2))
    rPr.append(sz)
    szCs = OxmlElement('w:szCs')
    szCs.set(qn('w:val'), str(size_pt * 2))
    rPr.append(szCs)

    rFonts = OxmlElement('w:rFonts')
    rFonts.set(qn('w:ascii'), font_name)
    rFonts.set(qn('w:hAnsi'), font_name)
    rPr.append(rFonts)

    if underline:
        u = OxmlElement('w:u')
        u.set(qn('w:val'), 'single')
        rPr.append(u)

    new_run.append(rPr)

    text_elem = OxmlElement('w:t')
    text_elem.text = metin
    new_run.append(text_elem)

    hyperlink.append(new_run)
    paragraf._p.append(hyperlink)

# --- .docx gorsel olculeri (kullanici karari 2026-07-17) ---
#
# !!! ARTIK JS IKIZI DEGIL - BILEREK AYRISTI (2026-07-17) !!!
# Word'un ASIL uretildigi yol TARAYICI (LOCAL_DOCX_JS). Orasi kullanici istegi uzerine
# SAYFA BAZLI boyutlamaya gecti: sayfalama Word'den devralindi, ayni sayfaya dusen
# gorsellere ORTAK genislik veriliyor (bkz. LOCAL_DOCX_JS ~4270 "SAYFA BAZLI YERLESIM").
# Bu Python yolu ayni seyi YAPAMAZ ve yapmasi da beklenmiyor:
#   - /api/upload/format ("Format Docx" sekmesi) MEVCUT bir .docx'i yeniden bicimlendirir;
#     havuz verisi/en-boy plani yoktur, sayfalamayi yeniden kurmasi ayri bir istir.
#   - /api/manual/generate yalnizca tarayici uretimi HATA VERIRSE devreye giren gorunmez
#     yedektir (xLocalGenEnabled hep true) -> nadir ve "calissin yeter" yolu.
#   - /api/extension/generate_single tek ogedir; eslestirilecek ikinci gorsel yoktur.
# Bu yuzden burasi GORSEL BAZLI basit kuralda birakildi. Iki yol ayni belgeyi ayni
# olcude uretmez; bu bilinen ve kabul edilen fark. Tarayici yolunu degistirirken buraya
# dokunmak GEREKMEZ - ama sunucu yolunun ciktisi "eski duzen" gorunur.
#
# KURAL: GENISLIK-ONCE. Genislik hedefe sabitlenir, yukseklik en-boy oranindan turer
# -> en-boy orani korunur, goruntu esnetilmez, piksel verisi hic islenmez (yalnizca
# Word'un cizim kutusu degisir).
# ONCEKI KURAL YUKSEKLIK-ONCE idi (yukseklik 3.8" herkese sabit, genislik oranla
# degisir): ayni sayfadaki gorsellerin genislikleri 3.8 kata kadar ayrisiyordu
# (olculdu: 524x1180 gonderi karti -> 1.69", 598x250 kisa metin -> 6.50").
#
# TAVAN NEDEN SART: sayfa A4 (11906x16838 twip) + kenar bosluklari (720/1080)
# -> 7.0" x 10.0" kullanilabilir alan. Orani 0.44 olan bir gonderi karti 6" genislikte
# 13.5" yuksek olur, hicbir sayfaya sigmaz. Tavana takilan gorselin genisligi hedeften
# sapar; istek bu yuzden "esit" degil "esit derecesinde yakin".
# 9.0" = 10.0" metin yuksekligi - ~1.0" baslik+link+aralik payi (baslik puntosu
# kullanici tarafindan ayarlanabildigi icin pay genis tutuldu).
#
# HEDEF GENISLIK NEDEN 6.0" (kullanici karari 2026-07-17, "sayfayi taşma olmadan
# doldurabildigimiz kadar dolduralim"): metin alani 7.0" genis; 5.0" hedefte sayfanin
# sag %33'u hep bos kaliyordu. Simulasyon (10 gonderilik temsili karisim) sunu gosterdi:
# hedefi buyutmek EK SAYFAYA MAL OLMUYOR (5.0"->10 sayfa, 7.0"->10 sayfa) cunku uzun
# kartlar zaten YUKSEKLIK tavanina dayali, genisletmek onlara yer ekletmiyor.
#   5.0" -> alan doluluğu %38, genislik farki 1.25x
#   6.0" -> %46, 1.50x   <- secilen orta yol
#   7.0" -> %52, 1.75x
# Doldurma ile genislik esitligi ZIT yonde: tavana dayanmis gorseli genisletmenin tek
# yolu uzatmak, sayfa buna izin vermiyor -> ikisi ayni anda maksimum olamaz.
# (Kenar bosluklarini daraltmak denendi: 0.75"->0.5" doluluğu %52.1 -> %51.9 YAPIYOR,
#  alan buyudukce payda da buyudugu icin ise yaramiyor -> kenar bosluklari degismedi.)
HEDEF_GORSEL_GENISLIK_INCH = 6.0
GORSEL_TAVAN_YUKSEKLIK_INCH = 9.0

def gorsel_ekle_ve_boyutlandir(doc_obj, gorsel_data):
    if not gorsel_data:
        return
    try:
        if isinstance(gorsel_data, str) and os.path.exists(gorsel_data):
            img = PILImage.open(gorsel_data)
            gorsel_input = gorsel_data
        else:
            gorsel_stream = io.BytesIO(gorsel_data)
            img = PILImage.open(gorsel_stream)
            gorsel_stream.seek(0)
            gorsel_input = gorsel_stream
            
        width, height = img.size
        aspect_ratio = width / height
        # GENISLIK-ONCE (bkz. yukaridaki sabitler; JS ikizi imageXml ile ayni kural).
        hedef_genislik_inch = HEDEF_GORSEL_GENISLIK_INCH
        hedef_yukseklik_inch = hedef_genislik_inch / aspect_ratio
        if hedef_yukseklik_inch > GORSEL_TAVAN_YUKSEKLIK_INCH:
            hedef_yukseklik_inch = GORSEL_TAVAN_YUKSEKLIK_INCH
            hedef_genislik_inch = hedef_yukseklik_inch * aspect_ratio
        p_img = doc_obj.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_img.paragraph_format.space_after = Pt(6)
        p_img.add_run().add_picture(gorsel_input, width=Inches(hedef_genislik_inch), height=Inches(hedef_yukseklik_inch))
    except Exception as e:
        print(f"[gorsel_ekle_ve_boyutlandir] Hata: {e}", flush=True)
        try:
            p_img = doc_obj.add_paragraph()
            p_img.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p_img.paragraph_format.space_after = Pt(6)
            if isinstance(gorsel_data, str) and os.path.exists(gorsel_data):
                # Yalnizca genislik verilir -> python-docx yuksekligi orandan hesaplar
                # (zaten genislik-once). Hedef genislige cekildi; tavan yok cunku bu
                # yol sadece olcu okunamadiginda calisan hata yedegi.
                p_img.add_run().add_picture(gorsel_data, width=Inches(HEDEF_GORSEL_GENISLIK_INCH))
            else:
                gorsel_stream = io.BytesIO(gorsel_data)
                p_img.add_run().add_picture(gorsel_stream, width=Inches(HEDEF_GORSEL_GENISLIK_INCH))
        except Exception as inner_e:
            print(f"[gorsel_ekle_ve_boyutlandir] Fallback hatası: {inner_e}", flush=True)

def _eklenti_surumu_oku():
    """Panelin sundugu .zip'teki (yani EN GUNCEL) eklenti surumu — x-word/manifest.json.

    NEDEN ACILISTA BIR KEZ: /api/status 1.5 sn'de bir yoklaniyor; manifest'i her
    yoklamada acmak dakikada ~40 gereksiz disk erisimi olurdu. Docker'da x-word/
    imaja gomulu -> calisirken DEGISMEZ; degisince zaten konteyner yeniden kurulur
    ve bu deger tazelenir.

    Okunamazsa BOS doner ve panel uyariyi HIC gostermez: yanlis "guncelle" uyarisi
    vermektense susmak dogru (kullanici bosuna eklenti yeniden yukler).
    """
    try:
        p = os.path.join(os.path.dirname(__file__), "x-word", "manifest.json")
        with open(p, encoding="utf-8") as f:
            return str(json.load(f).get("version") or "").strip()
    except Exception as e:
        print(f"[eklenti_surum] x-word/manifest.json okunamadi: {e}", flush=True)
        return ""


def _eklenti_icerik_hash():
    """Eklentinin DAVRANIS dosyalarinin (manifest + core JS) icerik hash'i (ilk 8 hex).

    NEDEN: manifest surumu 1.0'da DONDURULDU (elle bump yok) ama kod (widget.js vb.)
    degisince panelin "eklentiniz guncel degil" uyarisini TETIKLEYEBILMEK icin icerige
    bagli bir damga lazim. Eklenti (background.js _eklentiIcerikHash) chrome.runtime.getURL
    ile KENDI ayni dosyalarini fetch'leyip AYNI SIRAYLA + 0x00 ayracla SHA-256 hesaplar ->
    ikizi. Zip dosyalari AYNEN paketledigi (eklenti_zip_olustur degistirmiyor) icin
    kurulu == sunucu -> hash'ler tutar. Acilista bir kez (UYGULAMA_SURUMU ile ayni desen).
    ⚠DOSYA LISTESI/SIRASI eklenti tarafiyla BIREBIR AYNI OLMALI, yoksa damga ayrisir.
    """
    try:
        base = os.path.join(os.path.dirname(__file__), "x-word")
        h = hashlib.sha256()
        for f in ("manifest.json", "bridge.js", "inject.js", "background.js", "widget.js", "webshot.js"):
            with open(os.path.join(base, f), "rb") as fh:
                h.update(fh.read())
            h.update(b"\x00")
        return h.hexdigest()[:8]
    except Exception as e:
        print(f"[eklenti_hash] icerik hash hesaplanamadi: {e}", flush=True)
        return ""


# Panel karsilastirma damgasi: manifest surumu + icerik hash ("1.0·ab12cd34"). Manifest
# surumu 1.0'da DONUK -> tek basina bump yakalamaz; icerik hash kod degisince degisir.
# Eklenti (background.js _eklentiSurumDamga) AYNI formati uretir -> esit degilse "guncelle".
# Gorunur surum 1.0 KALIR (hash soneki ayirt edici bilgi). Hash bossa yalin surum (iki
# taraf da ayni fallback -> yine tutar); manifest bossa damga da bos -> uyari HIC cikmaz.
_ES_MANIFEST = _eklenti_surumu_oku()
_EH_ICERIK = _eklenti_icerik_hash()
EKLENTI_SURUMU = (_ES_MANIFEST + "·" + _EH_ICERIK) if (_ES_MANIFEST and _EH_ICERIK) else _ES_MANIFEST


def _uygulama_surumu_hesapla():
    # Uygulamanin (panel+editor) o anki KOD surumu. app.py + assets/ baytlarinin hash'i ->
    # HER rebuild/deploy'da (herhangi bir kod VEYA asset degisikligi) otomatik degisir; elle bump GEREKMEZ.
    # [REFACTOR] Gomulu HTML/CSS/JS (HTML_TEMPLATE, X_EDITOR_JS...) artik assets/ altinda dosyada ->
    # app.py tek basina hash'lenseydi asset degisiklikleri surumu bump'lamaz, istemci BAYAT editor/panel
    # alirdi (saha-bug'i). Bu yuzden assets/ icerigi de hash'e KATILIR (relpath-sirali, deterministik).
    # Istemci yukluyken bu degeri dondurur (window.X_APP_SURUM); /api/status canli degeri verir -> fark = yeni surum.
    try:
        h = hashlib.md5()
        with open(__file__, "rb") as f:
            h.update(f.read())
        _ak = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
        if os.path.isdir(_ak):
            _yollar = []
            for _kok, _dzn, _dsy in os.walk(_ak):
                for _ad in _dsy:
                    _yollar.append(os.path.join(_kok, _ad))
            for _rel in sorted(os.path.relpath(_p, _ak) for _p in _yollar):
                h.update(_rel.encode("utf-8"))
                with open(os.path.join(_ak, _rel), "rb") as f:
                    h.update(f.read())
        return h.hexdigest()[:10]
    except Exception as e:
        print(f"[uygulama_surum] app.py okunamadi: {e}", flush=True)
        try:
            return hashlib.md5(repr(sorted(globals().keys())).encode("utf-8")).hexdigest()[:10]
        except Exception:
            return "00000000"


UYGULAMA_SURUMU = _uygulama_surumu_hesapla()


def eklenti_zip_olustur():
    zip_buffer = io.BytesIO()
    extension_dir = os.path.join(os.path.dirname(__file__), "x-word")
    if not os.path.exists(extension_dir):
        return None
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
        for root, dirs, files in os.walk(extension_dir):
            for file in files:
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, start=extension_dir)
                zip_file.write(file_path, arcname)
    zip_buffer.seek(0)
    return zip_buffer.getvalue()

# ----------------- ASSET YUKLEYICI (gomulu HTML/CSS/JS artik assets/ altinda dosyada) -----------------
# [REFACTOR] Dev gomulu string sabitleri (HTML_TEMPLATE, X_EDITOR_JS, sayfalar...) assets/ altina tasindi;
# app.py artik merkez yonetici (route + auth + is mantigi). Sabitler import aninda BIR KEZ bellege yuklenir
# (istek-basi disk I/O YOK) -> servis mantigi + perf birebir ayni. Yol __file__'e gore: yerel ve container
# (/app) ikisinde de calisir, cwd'ye bagli DEGIL. newline="" -> bayt-birebir (satir-sonu cevirisi yok).
_ASSET_KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
def _asset_oku(rel):
    with open(os.path.join(_ASSET_KOK, rel), encoding="utf-8", newline="") as f:
        return f.read()

# ----------------- WEB FRONTEND ROUTE -----------------
HTML_TEMPLATE = _asset_oku("html_template.html")

# ----------------- ORTAK PLATFORM MODULU (Faz FB-1) -----------------
# app.py'deki detect_platform / fb_canonical_link / fb_page_slug fonksiyonlarinin
# JS IKIZI. Panel tarafinda UC yerden kullanilir (HTML_TEMPLATE inline, LOCAL_DOCX_JS,
# LOCAL_IMAGES_JS) — ayri ayri kopyalanmasin diye tek dosya olarak sunulur.
#
# background.js (MV3 service worker) uzaktan kod yukleyemedigi icin TEK kacinilmaz
# kopyayi o tutar (xPlatformOf).
#
# !!! BU DOSYA app.py'deki Python ikizleriyle AYNI SONUCU vermek ZORUNDA. Ayrisirlarsa
# havuz ogeleri ile IndexedDB goruntuleri farkli anahtar alir ve GORSELLER KAYBOLUR/KARISIR
# (bkz. xNormLink yorumu — gecmiste tam olarak bu yasandi).
X_PLATFORM_JS = _asset_oku("js/x-platform.js")


def _js_yanit(kaynak):
    """Panele gomulu uretilen JS'i ONBELLEKSIZ sun.

    NEDEN (2026-07-17, sahada isirdi): bu dosyalar <script src="/x-local-docx.js">
    gibi SURUM EKI OLMADAN cagriliyor ve rota hicbir onbellek basligi koymuyordu.
    Word ARTIK TARAYICIDA uretiliyor (LOCAL_DOCX_JS) -> tarayici eski kopyayi
    tutunca `docker compose up -d --build` yapilsa bile ESKI uretici calisiyor ve
    sunucudaki degisiklik kullaniciya hic ulasmiyor. Sessiz: panel yeni, ciktı eski.
    Kullanici "sabit sayfa sonu kalkti" denen surumde hala sayfa sonu davranisi
    gordu; teshis bu oldu.

    Dosyalar kucuk (~25KB) ve panel yerel agda -> no-store'un bedeli yok sayilir,
    karsiliginda "hangi kod calisiyor" belirsizligi tamamen kalkar.
    """
    from flask import Response
    r = Response(kaynak, mimetype='application/javascript')
    r.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    r.headers['Pragma'] = 'no-cache'
    r.headers['Expires'] = '0'
    return r


@app.route('/x-platform.js', methods=['GET'])
def x_platform_js():
    return _js_yanit(X_PLATFORM_JS)

# ----------------- CLIENT-SIDE (BROWSER) DOCX GENERATOR (FAZ 1, ANAHTARLI) -----------------
# Bu JS, panelde (istemci tarayıcısında) .docx üretir. Sunucu tarafı üretim (python-docx)
# olduğu gibi durur; bu yalnızca "Word'ü tarayıcıda üret" anahtarı AÇIK olduğunda kullanılır.
# Jinja brace çakışmasını önlemek için şablona gömülmeyip ayrı bir statik dosya olarak sunulur.
LOCAL_DOCX_JS = _asset_oku("js/local-docx.js")

@app.route('/x-local-docx.js', methods=['GET'])
def x_local_docx_js():
    return _js_yanit(LOCAL_DOCX_JS)

# ----------------- YEREL GORUNTU DEPOSU (Faz #1-A) -----------------
# Ekran goruntuleri, "local_images" bayragi acikken sunucuya gitmez; eklenti bunlari
# guvenilir panel_tab_id uzerinden dogrudan panele iletir ve panel tarayicida IndexedDB'de tutar.
# Sunucu havuzu yalnizca metadata (baslik, link, sira) tasir; goruntu baytlari YERELDE kalir.
# Bayrak KAPALIYKEN bu modul pasiftir; her sey bugunkuyle ayni (sunucu) calisir.
LOCAL_IMAGES_JS = _asset_oku("js/local-images.js")

@app.route('/x-local-images.js', methods=['GET'])
def x_local_images_js():
    return _js_yanit(LOCAL_IMAGES_JS)

# ======================= VIDEOX (/videox = GoruntuX panelinin BIREBIR AYNISI, video_mode) =======================
# /videox, ayni HTML_TEMPLATE'i video_mode=True ile render eder (birebir ayni panel). Asagidaki transform scripti
# (yalniz video_mode'da yuklenir) marka/logo + "Raporlarim"->"Videolarim" + "Rapor'matik"->"Video'matik" donusturur.
# Videolarim = KALICI goruntux_videox (silinene kadar; X'te alinan RT videosu da, Video'matik de buraya duser).
# Video'matik = cok X tweet linki -> widget tek kayitta birlestirip VideoX'e gonderir (ad=Tweet-ID).
VIDEOX_TRANSFORM_JS = _asset_oku("js/videox-transform.js")

@app.route('/videox', methods=['GET'])
def videox_sayfa():
    # [VIDEOX IZIN] Gate zaten giris+kilit kontrolunu yapti; burada yalniz videox izni (p_vx) sart.
    # Izin yoksa (admin muaf) -> kilit ekrani tarzinda sik "erisim yok" sayfasi + GörüntüX'e dön.
    if GX_AUTH_ZORUNLU:
        u = _auth_current()
        if u is not None and not u["is_admin"] and not _row_val(u, "p_vx", 0):
            return Response(_erisim_yok_sayfa(
                "Bu sayfaya erişim izniniz yok.",
                "VideoX'i kullanma yetkiniz bulunmuyor. Erişim için yöneticinizle iletişime geçebilirsiniz.",
                "Erişim izni yok"
            ), mimetype="text/html", status=403)
    return _main_page(True)

@app.route('/videox-transform.js', methods=['GET'])
def videox_transform_js():
    return _js_yanit(VIDEOX_TRANSFORM_JS)


# ======================= PDF WEBSHOT (Chrome'da acik web PDF'i yakala) =======================
# Chrome PDF goruntuleyiciye enjekte EDILEMEZ -> background fetch (host izni) + bytes'i panele yollar;
# panelde pdf.js (self-host /pdfjs) render eder, kullanici SAYFA secip KIRPAR -> X_RAPOR_PDF_EKLE postMessage ->
# bridge -> addToPool (meta sunucuya, gorsel yerel IndexedDB; webshot ile ayni yol). Yalniz GoruntuX ana paneli (video_mode DEGIL).
PDF_YAKALA_JS = _asset_oku("js/pdf-yakala.js")

@app.route('/x-pdf-yakala.js', methods=['GET'])
def x_pdf_yakala_js():
    return _js_yanit(PDF_YAKALA_JS)

@app.route('/pdfjs/<path:fn>', methods=['GET'])
def pdfjs_serve(fn):
    if fn not in ('pdf.min.js', 'pdf.worker.min.js'):
        return ('', 404)
    try:
        p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pdfjs', fn)
        return send_file(p, mimetype='application/javascript')
    except Exception:
        return ('', 404)

# [PDF MOTORU] self-host kutuphaneler: pdf-lib (yazma/export) + fontkit (TTF goml) + DejaVuSans (Turkce metin).
# Rapor PDF ciktisi (gercek sayfa + cizim/metin overlay) + birlesik editor Metin Duzenle kullanir; lazy-load (export aninda fetch). pdf.js gibi whitelist + uzun onbellek.
_VENDOR_MIME = {'pdf-lib.min.js': 'application/javascript', 'fontkit.umd.min.js': 'application/javascript', 'font.ttf': 'font/ttf'}
# [PDF EDITOR — FONT ESLESTIRME] metrik-uyumlu Turkce-kapsamli fontlar: sans=Arimo(Arial), serif=Tinos(Times),
# mono=Cousine(Courier) + bold/italic. Mevcut metni duzenlerken orijinal aile/stile gore secilir -> font degismez.
_VENDOR_FONTS = {'sans', 'sans-b', 'sans-i', 'sans-bi', 'serif', 'serif-b', 'serif-i', 'serif-bi', 'mono', 'mono-b'}
# [KAPAK BASLIGI] Inter Tight (tam, degisken woff2) self-host: PDF kapaklarinin gomulu subset fontu
# (InterTight-Regular) yeni karakter (c,u,s vb.) iceremedigi icin kapak basligini DEGISTIRIRKEN tam font gerekir.
_VENDOR_WOFF2 = {'InterTight-latin', 'InterTight-latinext'}
@app.route('/vendor/<path:fn>', methods=['GET'])
def vendor_serve(fn):
    base = os.path.dirname(os.path.abspath(__file__))
    if fn in _VENDOR_MIME:
        p = os.path.join(base, 'vendor', fn); mt = _VENDOR_MIME[fn]
    elif fn.startswith('fonts/') and fn.endswith('.ttf') and fn[6:-4] in _VENDOR_FONTS:
        p = os.path.join(base, 'vendor', 'fonts', fn[6:-4] + '.ttf'); mt = 'font/ttf'
    elif fn.startswith('fonts/') and fn.endswith('.woff2') and fn[6:-6] in _VENDOR_WOFF2:
        p = os.path.join(base, 'vendor', 'fonts', fn[6:-6] + '.woff2'); mt = 'font/woff2'
    else:
        return ('', 404)
    try:
        resp = send_file(p, mimetype=mt)
        try: resp.headers['Cache-Control'] = 'public, max-age=86400'
        except Exception: pass
        return resp
    except Exception:
        return ('', 404)


# ----------------- KAYITLI RAPORLAR (yerel, coklu, 1 hafta) -----------------
# Kullanici istegi: "Kaydet ve Indir" ile uretilen rapor hem PC'ye iner HEM de panelde
# yerel olarak saklanir; 24 saat->1 hafta sonra otomatik silinir; tekrar acilip duzenlenebilir.
# XLocalImages ile AYNI felsefe: gorseller sunucuya ASLA gitmez. Her rapor KENDI KENDINE YETEN
# bir anlik goruntudur (items + images KOPYASI + .docx blob) -> canli havuz degisse/temizlense
# de kayitli rapor bozulmaz. AYRI DB (goruntux_saved_reports) -> mevcut goruntu deposu (images)
# hic etkilenmez, surum bumplamak gerekmez (sifir risk). Iki store: 'meta' (hafif, liste icin)
# + 'data' (agir: items/images/blob). id ile baglanir; liste yalniz meta okur (hizli).
X_SAVED_REPORTS_JS = _asset_oku("js/x-saved-reports.js")

@app.route('/x-saved-reports.js', methods=['GET'])
def x_saved_reports_js():
    return _js_yanit(X_SAVED_REPORTS_JS)


# ----------------- RAPOR EDİTÖRÜ (metin-editörü önizleme mimarisi) -----------------
# Faz 0 İSKELETİ. BAYRAK KORUMALI (xEditorEnabled, varsayılan KAPALI) -> bu dosya yüklense
# bile hiçbir davranışı değiştirmez; yalnız window.XEditor isim-uzayını + boş modal kancalarını
# tanımlar. Gerçek editör (belge modeli, düzenlenebilir kartlar, görsel-altı metin, stil şeridi)
# Faz 3+'te buraya gelecek. HAM r''' rota: escape-tuzağı yok (ters-bölü/regex güvenli).
X_EDITOR_JS = _asset_oku("js/x-editor.js")


@app.route('/x-editor.js', methods=['GET'])
def x_editor_js():
    return _js_yanit(X_EDITOR_JS)

# [PAYLAŞ/PDF] html2pdf.bundle.min.js (jsPDF+html2canvas) — vendor/ içinden sunulur (LAN istemcileri internetsiz olabilir).
# Sayfada tembel yüklenir (yalnız PDF seçilince). Docker: COPY vendor /app/vendor.
@app.route('/x-html2pdf.js', methods=['GET'])
def x_html2pdf_js():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor", "html2pdf.bundle.min.js")
    return send_file(p, mimetype='application/javascript')

# [PAYLAŞ/PDF — METİN PDF] pdfmake (gerçek metin PDF; Word-benzeri akış) — vendor'dan, tembel yüklenir.
@app.route('/x-pdfmake.js', methods=['GET'])
def x_pdfmake_js():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor", "pdfmake.min.js")
    return send_file(p, mimetype='application/javascript')

@app.route('/x-pdfmake-vfs.js', methods=['GET'])
def x_pdfmake_vfs_js():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor", "pdfmake-vfs.js")
    return send_file(p, mimetype='application/javascript')

# [HIZ 2026-11-11] mammoth + sweetalert2 ARTIK YEREL (eskiden CDN'den render-bloke iniyordu -> internet yavas/kesikse
# "panel asiri gec yuklendi"). vendor'dan sunulur (LAN istemcileri internetsiz olabilir; pdf kutuphaneleri gibi).
# mammoth 642KB -> <script defer> (yalniz Word-Duzenle/onizlemede kullanilir, parse-aninda degil). sweetalert2 79KB ->
# defer DEGIL (window.alert Swal'a sarmalandigi icin es-zamanli lazim). send_file: ETag/Last-Modified ile sartli onbellek
# (surumlu sabit dosyalar; _js_yanit'in no-store'u BURADA gerekmez). Docker: COPY vendor /app/vendor.
@app.route('/x-mammoth.js', methods=['GET'])
def x_mammoth_js():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor", "mammoth.browser.min.js")
    return send_file(p, mimetype='application/javascript')

# [ILERLEME DONMA FIX] mammoth'u Web Worker'da calistir -> agir .docx ayristirmasi ANA-THREAD'i
# bloke etmez -> ilerleme cubugu donmaz, UI kilitlenmez. Worker /x-mammoth.js'i importScripts eder
# (ayni origin; mammoth DOM gerektirmez, worker'da calisir -- canli test edildi).
MAMMOTH_WORKER_JS = _asset_oku("js/mammoth-worker.js")

@app.route('/x-mammoth-worker.js', methods=['GET'])
def x_mammoth_worker_js():
    return _js_yanit(MAMMOTH_WORKER_JS)

@app.route('/x-sweetalert2.js', methods=['GET'])
def x_sweetalert2_js():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor", "sweetalert2.all.min.js")
    return send_file(p, mimetype='application/javascript')

# ----------------- FLASK FRONTEND ROUTES -----------------
# [PERF] HTML_TEMPLATE ~864 KB; render_template_string Jinja'yi HER istekte YENIDEN DERLER (~2 sn CPU).
# Tek surecte bu render sururken diger istekler (status polling vb.) de bekler -> genel yavaslik.
# Cikti YALNIZ video_mode'a (True/False) + sabitlere (app_build, fonts; istek-ozel veri YOK) bagli ->
# varyant basina BIR kez render edip onbellege al. Deploy'da surec yeniden baslar -> cache taze.
_MAIN_PAGE_CACHE = {}
def _main_page(video_mode=False):
    k = bool(video_mode)
    html = _MAIN_PAGE_CACHE.get(k)
    if html is None:
        html = render_template_string(HTML_TEMPLATE, fonts=WORD_POPULER_FONTLAR, app_build=UYGULAMA_SURUMU, video_mode=k)
        _MAIN_PAGE_CACHE[k] = html
    # [PROFIL] Istek-ozel kullanici bilgisini window.__gxUser'a enjekte et -> sag-ust profil hapi
    # FETCH beklemeden ANINDA dolar (gecikme yok). Onbellek (_MAIN_PAGE_CACHE) user-agnostik KALIR:
    # enjeksiyon onbellekten okunan string'in BIR KOPYASINA yapilir, cache sozlugune yazilmaz.
    try:
        row = _auth_current()
        ud = _auth_user_dict(row) if row else None
        if ud:
            veri = json.dumps({"loggedIn": True, "username": ud["username"], "isAdmin": ud["is_admin"], "perms": ud["perms"]})
        else:
            veri = '{"loggedIn":false}'
        html = html.replace("</head>", "<script>window.__gxUser=" + veri + ";</script></head>", 1)
    except Exception:
        pass
    return html

# ===================== /login + /admin SAYFALARI (ham sunulur; Jinja DEGIL) =====================
LOGIN_PAGE = _asset_oku("pages/login.html")

# [KILIT] Kilitli hesabin PANEL yerine gordugu tam-ekran bildirim sayfasi (before_request gate servis eder).
# Giris yapabilir ama panele giremez. ~4sn /api/auth/me yoklar: kilit kalkinca (veya oturum dususe) reload ->
# gate panele/login'e yonlendirir. Ham r''' (apostrof serbest, '''  KULLANMA; JS cift-tirnak).
LOCKED_PAGE = _asset_oku("pages/locked.html")

# ===================== ERISIM YOK (yetkisiz) sayfasi =====================
# Kilit ekrani (LOCKED_PAGE) tarzinda sik, ortali, scroll'suz "erisim izniniz yok" sayfasi + "GörüntüX'e dön"
# butonu (-> /). Kullanimlar: (1) videox izni olmayan kullanici /videox'u acinca, (2) admin olmayan kullanici /admin'e.
# Mobil-scroll guvenli: html,body{height:100%} YOK (login'deki hayalet-scroll'un ayni koku); govde min-height:100dvh.
_ERISIM_YOK_SABLON = _asset_oku("pages/erisim-yok.html")

def _erisim_yok_sayfa(baslik, aciklama, badge="Erişim yok"):
    h = _ERISIM_YOK_SABLON
    h = h.replace("__BADGE__", badge)
    h = h.replace("__BASLIK__", baslik)
    h = h.replace("__ACIKLAMA__", aciklama)
    return h

ADMIN_PAGE = _asset_oku("pages/admin.html")

@app.route('/login', methods=['GET'])
def login_page():
    return Response(LOGIN_PAGE, mimetype='text/html; charset=utf-8')

@app.route('/admin', methods=['GET'])
def admin_page():
    return Response(ADMIN_PAGE, mimetype='text/html; charset=utf-8')

@app.route('/api/auth/register', methods=['POST'])
def api_auth_register():
    d = request.get_json(silent=True) or {}
    ok, u = _auth_ad_gecerli(d.get('username'))
    pw = str(d.get('password') or '')
    if not ok:
        return jsonify({"ok": False, "error": "Kullanıcı adı 3-32 karakter olmalı (harf, rakam, . _ -)."}), 400
    if len(pw) < 6:
        return jsonify({"ok": False, "error": "Parola en az 6 karakter olmalı."}), 400
    if u == GX_ADMIN_KULLANICI or _auth_get_user(u):
        return jsonify({"ok": False, "error": "Bu kullanıcı adı alınmış."}), 409
    try:
        _auth_create_user(u, pw, is_admin=False, perms=(0, 0, 0))   # default-deny
    except Exception:
        return jsonify({"ok": False, "error": "Kayıt başarısız (kullanıcı adı alınmış olabilir)."}), 409
    tok = _auth_new_session(u, request.headers.get('User-Agent', ''))
    _auth_touch(u)
    return _auth_set_cookie(jsonify({"ok": True, "username": u}), tok)

@app.route('/api/auth/login', methods=['POST'])
def api_auth_login():
    d = request.get_json(silent=True) or {}
    _, u = _auth_ad_gecerli(d.get('username'))
    pw = str(d.get('password') or '')
    if not _auth_verify(u, pw):
        return jsonify({"ok": False, "error": "Kullanıcı adı veya parola hatalı."}), 401
    tok = _auth_new_session(u, request.headers.get('User-Agent', ''))
    _auth_touch(u)
    _kilitli = _row_locked(_auth_get_user(u))   # [KILIT] giris basarili ama kilitli -> login sayfasi dogrudan /'e (overlay yok)
    return _auth_set_cookie(jsonify({"ok": True, "username": u, "locked": _kilitli}), tok)

@app.route('/api/auth/exists', methods=['GET'])
def api_auth_exists():
    # Login sayfasi 1. adim: kullanici adi gercekten VAR mi? Yoksa parola adimina GECME.
    ok, u = _auth_ad_gecerli(request.args.get('username'))
    var = False
    if ok:
        try:
            var = _auth_get_user(u) is not None
        except Exception:
            var = False
    rezerve = (u == GX_ADMIN_KULLANICI)   # rgurler: kayitta "alinmis" gorunur (girise DB durumu karar verir)
    return jsonify({"ok": True, "valid": ok, "exists": var, "reserved": rezerve})

@app.route('/api/auth/logout', methods=['POST'])
def api_auth_logout():
    try:
        tok = request.cookies.get(GX_COOKIE_AD)
    except Exception:
        tok = None
    _auth_delete_session(tok)
    return _auth_clear_cookie(jsonify({"ok": True}))

@app.route('/api/auth/me', methods=['GET'])
def api_auth_me():
    r = _auth_current()
    out = {"ext_latest_version": EKLENTI_SURUMU, "app_build": UYGULAMA_SURUMU}
    if not r:
        out["loggedIn"] = False
        return jsonify(out)
    _auth_touch(r["username"])
    out.update({
        "loggedIn": True,
        "username": r["username"],
        "isAdmin": bool(r["is_admin"]),
        "locked": _row_locked(r),   # [KILIT] istemci yoklamasi: panel locked->reload, kilit sayfasi !locked->reload
        "perms": {"extension": bool(r["p_ext"]), "download": bool(r["p_dl"]), "videox": bool(r["p_vx"])},
    })
    return jsonify(out)

@app.route('/api/auth/change-password', methods=['POST'])
def api_auth_change_password():
    # Giris yapmis kullanici KENDI parolasini degistirir: mevcut parola dogrulanir, yeni parola >=6.
    r = _auth_current()
    if not r:
        return jsonify({"ok": False, "error": "Oturum bulunamadı, lütfen tekrar giriş yapın."}), 401
    d = request.get_json(silent=True) or {}
    eski = str(d.get('old_password') or '')
    yeni = str(d.get('new_password') or '')
    u = r["username"]
    if not _auth_verify(u, eski):
        return jsonify({"ok": False, "error": "Mevcut parola hatalı."}), 403
    if len(yeni) < 6:
        return jsonify({"ok": False, "error": "Yeni parola en az 6 karakter olmalı."}), 400
    if yeni == eski:
        return jsonify({"ok": False, "error": "Yeni parola eskisinden farklı olmalı."}), 400
    try:
        _auth_set_password(u, yeni)
    except Exception:
        return jsonify({"ok": False, "error": "Parola güncellenemedi, tekrar deneyin."}), 500
    _auth_touch(u)
    return jsonify({"ok": True})

@app.route('/api/auth/ext-report', methods=['POST'])
def api_auth_ext_report():
    # Panel, kullanicinin KURULU eklenti surumunu bildirir (login sart -> kapidan gecer). Admin panelde gorunur.
    r = _auth_current()
    if not r:
        return jsonify({"ok": False}), 401
    d = request.get_json(silent=True) or {}
    _auth_set_ext_version(r["username"], str(d.get('version') or ''))
    return jsonify({"ok": True})

@app.route('/api/admin/users', methods=['GET'])
def api_admin_users():
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    return jsonify({"ok": True, "users": _auth_list_users(), "now": time.time(), "ext_latest_version": EKLENTI_SURUMU})

@app.route('/api/admin/users/perms', methods=['POST'])
def api_admin_perms():
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    d = request.get_json(silent=True) or {}
    _, target = _auth_ad_gecerli(d.get('username'))
    if not _auth_get_user(target):
        return jsonify({"ok": False, "error": "Kullanıcı yok."}), 404
    if target == GX_ADMIN_KULLANICI:
        return jsonify({"ok": False, "error": "Admin izinleri değiştirilemez."}), 400
    _auth_set_perms(target, bool(d.get('extension')), bool(d.get('download')), bool(d.get('videox')))
    return jsonify({"ok": True})

@app.route('/api/admin/users/lock', methods=['POST'])
def api_admin_lock():
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    d = request.get_json(silent=True) or {}
    _, target = _auth_ad_gecerli(d.get('username'))
    if not _auth_get_user(target):
        return jsonify({"ok": False, "error": "Kullanıcı yok."}), 404
    if target == GX_ADMIN_KULLANICI:
        return jsonify({"ok": False, "error": "Admin kilitlenemez."}), 400
    _auth_set_locked(target, bool(d.get('locked')))
    return jsonify({"ok": True})

@app.route('/api/admin/users/delete', methods=['POST'])
def api_admin_delete():
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    d = request.get_json(silent=True) or {}
    _, target = _auth_ad_gecerli(d.get('username'))
    if target == GX_ADMIN_KULLANICI:
        return jsonify({"ok": False, "error": "Admin silinemez."}), 400
    _auth_delete_user(target)
    return jsonify({"ok": True})

@app.route('/', methods=['GET'])
def index():
    return _main_page(False)

# Faz 3: rapor URL'leri /<slug> -> SPA'yı sun; istemci router pathname slug'ından raporu açar.
# TEK segment (slug / içermez) -> /api/... (çok segment) ve /x-*.js (exact route) buraya DÜŞMEZ.
# Nokta içeren yollar (favicon.ico vb. asset istekleri) SPA'ya yönlenmez -> 404.
@app.route('/<slug>', methods=['GET'])
def spa_slug(slug):
    if '.' in slug:
        return ('', 404)
    return _main_page(False)

# [HİYERARŞİK URL] kök rapor /r/<slug> -> SPA. Statik 'r' öneki genel /<a>/<b>'den daha özel -> önce eşleşir.
@app.route('/r/<slug>', methods=['GET'])
def spa_rapor(slug):
    if '.' in slug:
        return ('', 404)
    return _main_page(False)

# [HİYERARŞİK URL] klasördeki rapor /<klasör>/<rapor> -> SPA (genel iki-segment). İstemci router çözümler.
# /api, /pdfjs, /vendor, /r/<slug> gibi STATİK-önekli route'lar daha özeldir -> bunlar GÖLGELENMEZ.
# Herhangi bir segmentte nokta varsa (asset istekleri) -> 404.
@app.route('/<seg1>/<seg2>', methods=['GET'])
def spa_klasor_rapor(seg1, seg2):
    if '.' in seg1 or '.' in seg2:
        return ('', 404)
    return _main_page(False)

# [IC-ICE] 3+ segmentlik klasor zinciri /<a>/<b>/<c>[/<rapor>] -> SPA (istemci xUrlCoz cozumler).
# Daha ozel route'lar (/api, /pdfjs, /vendor, /r/<slug>, /<slug>, /<seg1>/<seg2>) GOLGELENMEZ.
# Herhangi bir segmentte nokta varsa (asset istekleri) -> 404.
@app.route('/<path:subpath>', methods=['GET'])
def spa_zincir(subpath):
    if '.' in subpath:
        return ('', 404)
    return _main_page(False)

@app.route('/api/tweet/oembed', methods=['GET'])
def get_tweet_oembed():
    tweet_url = request.args.get('url')
    theme = request.args.get('theme', 'dark')
    if not tweet_url:
        return jsonify({"error": "Missing url parameter"}), 400
    try:
        response = requests.get(
            f"https://publish.twitter.com/oembed?url={tweet_url}&theme={theme}&omit_script=true",
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
            timeout=5
        )
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({"error": f"Failed to fetch oEmbed, status {response.status_code}"}), response.status_code
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ---- [MOBIL VIDEO INDIR] X video cozumleyici (iPhone Kisayolu + mobil web icin) --------------------
# Masaustu eklentisi sunucusuz calisir; ancak iOS'ta eklenti/chrome.downloads yok. Mobil icin ayni
# syndication beynini sunucu-tarafinda kullaniyoruz (sunucu-sunucu => CORS yok). TOKEN: cdn.syndication
# ANY bos-olmayan token'i kabul ediyor (garbage test: HTTP 200), bu yuzden V8 base36 taklidi GEREKMEZ.
# Gizlilik: yalniz PUBLIC tweet id'si Twitter CDN'ine gider; kullanici kimligi/cerezi GONDERILMEZ.
def _x_syn_token(tweet_id):
    # Plausible/deterministik, bos-olmayan token (id tabanli base36). Gecerlilik icin dogru olmasi sart degil.
    try:
        x = (int(tweet_id) // 1000) + 1
    except Exception:
        return "a"
    D = "0123456789abcdefghijklmnopqrstuvwxyz"
    s = ""
    while x > 0:
        s = D[x % 36] + s
        x //= 36
    return s or "a"

def _x_syn_best_mp4(variants):
    best, bb = None, -1
    for v in (variants or []):
        if not isinstance(v, dict):
            continue
        ct = v.get("content_type") or v.get("type")
        uu = v.get("url") or v.get("src")
        if ct == "video/mp4" and uu and (v.get("bitrate") or 0) > bb:
            bb = v.get("bitrate") or 0
            best = uu
    return best

def _x_syn_media_urls(j):
    # Tek bir tweet-sozlugundeki (ana VEYA quoted) her videonun en yuksek bitrate mp4'u.
    out = []
    if not isinstance(j, dict):
        return out
    md = j.get("mediaDetails") or (j.get("extended_entities") or {}).get("media") or []
    for m in md:
        vi = m.get("video_info") if isinstance(m, dict) else None
        if vi and vi.get("variants"):
            b = _x_syn_best_mp4(vi["variants"])
            if b and b not in out:
                out.append(b)
    if not out:
        vid = j.get("video") or {}
        if vid.get("variants"):
            b = _x_syn_best_mp4(vid["variants"])
            if b:
                out.append(b)
    return out

def _x_syn_video_list(j):
    # ANA tweet videosu ONCELIKLI. Ana tweet'te video yoksa ALINTI (quoted) tweet'in videosuna
    # dus -> mobil paylasimda cogu zaman alinti videosu indirilmek istenir (ornek: alinti-RT).
    out = _x_syn_media_urls(j)
    if not out and isinstance(j, dict):
        out = _x_syn_media_urls(j.get("quoted_tweet") or {})
    return out

@app.route('/api/x-video', methods=['GET'])
def api_x_video():
    # [TOKEN] Mobil uc gizli token ile korunur (env X_VIDEO_TOKEN). iOS Kestirme URL'sine
    # &key=<token> eklenir. Token env'de yoksa aciktir (dev/geri-uyum).
    _xv_tok = os.environ.get("X_VIDEO_TOKEN")
    if _xv_tok:
        _k = (request.args.get('key') or request.headers.get('X-GX-Key') or '').strip()
        if not hmac.compare_digest(_k, str(_xv_tok)):
            rr = jsonify({"error": "yetkisiz"})
            rr.headers["Access-Control-Allow-Origin"] = "*"
            return rr, 403
    tid = (request.args.get('id') or '').strip()
    if not tid:
        m = re.search(r'/status/(\d+)', request.args.get('url') or '')
        if m:
            tid = m.group(1)
    if not re.fullmatch(r'\d+', tid or ''):
        return jsonify({"error": "gecersiz id (id veya url parametresi gerekli)"}), 400
    try:
        token = _x_syn_token(tid)
        r = requests.get(
            f"https://cdn.syndication.twimg.com/tweet-result?id={tid}&token={token}&lang=en",
            headers={"User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"},
            timeout=6
        )
        if r.status_code != 200:
            return jsonify({"error": f"syndication {r.status_code}"}), 502
        try:
            j = r.json()
        except Exception:
            return jsonify({"error": "yanit cozulemedi"}), 502
        if not isinstance(j, dict) or not j.get("__typename"):
            return jsonify({"error": "tweet bulunamadi (korumali/silinmis olabilir)"}), 404
        urls = _x_syn_video_list(j)
        if not urls:
            return jsonify({"error": "videolu tweet degil"}), 404
        # Mobil kestirme (iOS Shortcuts) icin kolaylik: ?redirect=1 -> en iyi mp4'e 302.
        # Boylece "URL Icerigini Al" yonlendirmeyi izleyip videoyu DOGRUDAN indirir;
        # JSON ayristirma (Sozluk Degeri Al) adimina gerek kalmaz. ?n= ile hangi video (0 tabanli).
        if (request.args.get('redirect') or request.args.get('go') or '').strip().lower() in ('1', 'true', 'yes', 'evet'):
            try:
                idx = max(0, min(len(urls) - 1, int(request.args.get('n') or '0')))
            except Exception:
                idx = 0
            rr = Response(status=302)
            rr.headers["Location"] = urls[idx]
            rr.headers["Access-Control-Allow-Origin"] = "*"
            return rr
        try:
            user = (j.get("user") or {}).get("screen_name") or ""
        except Exception:
            user = ""
        resp = jsonify({"id": tid, "user": user, "count": len(urls), "url": urls[0], "urls": urls})
        resp.headers["Access-Control-Allow-Origin"] = "*"   # ileride mobil web sayfasi da cagirabilsin
        return resp
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/status', methods=['GET'])
def get_status():
    job = get_client_job()
    pool = get_client_pool()
    heartbeat = job.get("last_extension_heartbeat", 0.0)
    # Eklenti her 2 sn heartbeat gönderir; kısa boşluklara (sayfa geçişi, SW yeniden başlaması)
    # dayanmak için eşiği 20 sn tutuyoruz. Böylece eklenti canlıyken panel "bekleniyor"a düşmez.
    is_connected = (time.time() - heartbeat) < 20.0
    return jsonify({
        "status": job["status"],
        "results_count": job["results_count"],
        "total_count": job["total_count"],
        "is_connected": is_connected,
        # Panelin sundugu .zip'teki surum. Panel bunu KURULU surumle (bridge.js'in
        # yazdigi data-x-rapor-version) kiyaslayip "guncelle" uyarisi gosterir.
        "ext_latest_version": EKLENTI_SURUMU,
        # Uygulamanin (panel+editor) CANLI kod surumu. Istemci yuklendiginde donmus
        # window.X_APP_SURUM ile kiyaslanir; fark varsa yeni surum deploy edilmistir ->
        # soft F5 tam reload'a dusurulur (yeni kodu ceker). bkz xSoftYenile/refreshStatus.
        "app_build": UYGULAMA_SURUMU,
        "start_time": job.get("start_time", 0.0),
        "end_time": job.get("end_time", 0.0),
        # [13]: sunucunun efektif birlesme bayragi -> istemci unifyOn() bunu okur (localStorage'tan
        # bagimsiz). X_UNIFY_MANUAL=0 ise ozellik tum tarayicilarda kapanir (airtight geri alma).
        "unify_manual": bool(X_UNIFY_MANUAL),
        "manuel_count": len(pool),
        "manuel_list": [
            {
                "index": i + 1,
                "title": item["title"],
                "link": item["link"] or "",
                "has_image": bool(item["image"]),
                "is_profile": bool(item.get("is_profile", False)),
                "group": pool_group_key(item)
            }
            for i, item in enumerate(pool)
        ]
    })

@app.route('/api/pool/data', methods=['GET'])
def pool_data():
    # İstemci-taraflı (tarayıcıda) Word üretimi için havuzun tam verisini döndürür.
    # Görselleri base64 olarak gömer; böylece panel, sunucuya yük bindirmeden .docx üretebilir.
    # NOT: client_id gönderilmediği için get_client_id() remote_addr'e düşer — bu, sunucu
    # tarafı /api/*/generate ile AYNI havuzu okumayı garanti eder (birebir aynı çıktı).
    pool = get_client_pool()
    items = []
    for _pi, item in enumerate(pool):
        img_b64 = ""
        img_mime = ""
        fp = item.get("image")
        if fp and os.path.exists(fp):
            try:
                with open(fp, "rb") as f:
                    raw = f.read()
                # Gerçek formatı bayt imzasından tespit et (dosya adı .jpg olsa da içerik PNG olabilir).
                if raw[:8].startswith(b'\x89PNG'):
                    img_mime = "image/png"
                elif raw[:3] == b'\xff\xd8\xff':
                    img_mime = "image/jpeg"
                else:
                    img_mime = "image/jpeg"
                img_b64 = base64.b64encode(raw).decode("ascii")
            except Exception:
                pass
        items.append({
            # v3.84: FLAT havuz pozisyonu (1-tabanli) — onizlemede oge silme icin. manual_delete
            # pool[index-1] ile pozisyona gore siliyor; onizleme silme butonu bunu kullanir.
            "index": _pi + 1,
            "title": item.get("title", "") or "",
            "link": item.get("link", "") or "",
            "is_profile": bool(item.get("is_profile", False)),
            # v3.75: RT'li tweet grubu icin. Tarayici .docx ureticisi (LOCAL_DOCX_JS gruplama
            # dongusu) bunu link'ten turetilen sahibe TERCIH eder -> RT yapanin altinda gruplar.
            "group_override": item.get("group_override", "") or "",
            "image_b64": img_b64,
            "image_mime": img_mime
        })
    return jsonify({"items": items})

@app.route('/api/force-tray/set', methods=['POST'])
def force_tray_set():
    # [FORCE-TRAY] Panel, aktif raporda Taslak Rafı yönlendirmesinin açık/kapalı olduğunu bildirir.
    # Açıkken /api/manual/add dedup'ı atlar (yukarıda). c_id başına bool; kapanınca/rapor değişince panel günceller.
    try:
        data = request.json or {}
        on = bool(data.get("on"))
        c_id = get_client_id()
        if on:
            client_force_tray[c_id] = True
        else:
            client_force_tray.pop(c_id, None)
        return jsonify({"status": "success", "on": on})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

@app.route('/api/manual/add', methods=['POST'])
def manual_add():
    try:
        data = request.json or {}
        title = data.get("title", "").strip()
        link = x_temizle_link(data.get("link", "").strip())
        image_data = data.get("image", "")
        is_profile = bool(data.get("is_profile", False))
        is_local = bool(data.get("local", False))
        group_override = (data.get("group_override") or "").strip()

        pool = get_client_pool()

        # Eklentideki "Rapora Ekle" butonu dedup ister (dedup=True gonderir). Ayni link
        # havuzda zaten varsa IKINCI KEZ EKLEME -> "duplicate" doner, kullaniciya "zaten
        # havuzda" uyarisi gosterilir. Panelin elle ekleme yolu (addManualContent) dedup
        # GONDERMEZ -> davranisi birebir korunur.
        # [FORCE-TRAY] Aktif raporda Taslak Rafı yönlendirmesi ACIKSA dedup'i ATLA: raporda zaten
        # olan tweet tekrar yakalanInca havuza GIRSIN ki panel divert'i Rafa tasisin (kullanici:
        # "rapordaki kalsin ama rafa eklensin"). Eskiden "duplicate" ile reddedilip rafa HIC gitmiyordu.
        if data.get("dedup") and link and not client_force_tray.get(get_client_id()):
            norm = normalize_link_key(link)
            for it in pool:
                if it.get("link") and normalize_link_key(it["link"]) == norm:
                    return jsonify({"status": "duplicate", "message": "Bu içerik zaten havuzda."})

        # v3.75: YEREL MOD. "Rapora Ekle" gorselleri SUNUCUYA GELMEZ; eklenti tarayicidaki
        # IndexedDB'ye birakir (word taramasinin xStripForServer yolunun aynisi -> tikanikligi
        # geri getirmemek icin). local=True ise gorsel beklenmez; havuz ogesi yalnizca
        # baslik+link tasir, gorsel panelde link'e gore IndexedDB'den cozulur.
        filepath = None
        if is_local:
            pass
        else:
            if not image_data or not image_data.startswith("data:image/"):
                return jsonify({"status": "error", "message": "Geçersiz görsel verisi."})
            base64_str = image_data.split(",")[1]
            gorsel_bytes = base64.b64decode(base64_str)
            filepath = save_temp_image(gorsel_bytes)

        title_formatted = baslik_formatla(title)
        item = {
            "title": title_formatted if title_formatted else "",
            "image": filepath,
            "link": link if link else None
        }
        if is_profile:
            item["is_profile"] = True
        # RT'li tweet: RT YAPAN hesabin altinda gruplansin (kullanici karari). Widget
        # socialContext'ten RT yapanin @kullanici adini cikarip gonderir. pool_group_key
        # bunu link'ten turetilen sahibe TERCIH eder.
        if group_override:
            item["group_override"] = group_override
        # FIX-POS (havuz birlesmesi): editor "+" bir bolumu ARALARA ekleyebilsin diye istege bagli
        # konumlu ekleme. after_index 0-tabanli gecerli bir konumsa oraya sokulur, degilse sona eklenir
        # (widget/panel eski davranis: after_index gondermez -> append). Mevcut pozisyonlar korunur.
        after_index = data.get("after_index", None)
        if isinstance(after_index, int) and 0 <= after_index <= len(pool):
            pool.insert(after_index, item)
        else:
            pool.append(item)
        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

@app.route('/api/manual/bulk', methods=['POST'])
def manual_bulk():
    # TOPLU ekleme: 'items' dizisini TEK istekte havuza ekler. Kayitli rapor YUKLEME/BIRLESTIRME
    # icin: eskiden her oge ayri /api/manual/add round-trip'i yapiyordu -> 444 bolumluk rapor =
    # 444 ardisik HTTP (tek-process dev server + Cloudflare Tunnel arkasinda KIRILGAN: biri dusunce
    # yukleme komple patliyor / birlestirme yarida kaliyordu). Artik rapor basina 1 istek.
    # Tum ogeler local mod (gorsel SUNUCUYA GELMEZ; panel IndexedDB'den cozer).
    # dedup=True: link normalize edilip mevcut havuzda VEYA bu batch icinde varsa atlanir (birlestirme).
    # Donus: results[j] = items[j] icin 'added' | 'duplicate' | 'skip' (panel gorsel/overlay'i YALNIZ
    # 'added' ogeler icin uygular -> "ilk gelen kazanir" korunur). SIRA: dizinin sirasi AYNEN korunur.
    try:
        data = request.json or {}
        items = data.get("items", [])
        dedup = bool(data.get("dedup", False))
        if not isinstance(items, list):
            return jsonify({"status": "error", "message": "items dizi olmali"}), 400
        pool = get_client_pool()
        seen = set()
        if dedup:
            for it in pool:
                if it.get("link"):
                    seen.add(normalize_link_key(it["link"]))
        added = 0
        skipped = 0
        results = []
        for raw in items:
            if not isinstance(raw, dict):
                results.append("skip")
                continue
            link = x_temizle_link((raw.get("link") or "").strip())
            if dedup and link:
                norm = normalize_link_key(link)
                if norm in seen:
                    results.append("duplicate")
                    skipped += 1
                    continue
                seen.add(norm)
            title = (raw.get("title") or "").strip()
            title_formatted = baslik_formatla(title)
            item = {
                "title": title_formatted if title_formatted else "",
                "image": None,   # local mod: gorsel panelde IndexedDB'den cozulur
                "link": link if link else None
            }
            if raw.get("is_profile"):
                item["is_profile"] = True
            go = (raw.get("group_override") or "").strip()
            if go:
                item["group_override"] = go
            pool.append(item)
            results.append("added")
            added += 1
        return jsonify({"status": "success", "added": added, "skipped": skipped, "results": results})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

@app.route('/api/manual/reorder', methods=['POST'])
def manual_reorder():
    # [TOLERANSLI — Düzey 1] 'order' = havuzun 0-tabanlı indekslerinin YENİ görsel sıradaki dizilimi.
    # Tam permütasyon ŞART DEĞİL: geçerli+tekil indeksler, birlikte işgal ettikleri slotlara (artan konum)
    # verilen sırayla yerleştirilir; referans EDİLMEYEN öğeler yerinde kalır. Böylece editörde elle-eklenen
    # (xmanual://) birim ya da havuz↔rapor sayı uyuşmazlığında REDDETMEDEN en iyi şekilde uygular.
    # Tam permütasyon gelirse sonuç eski davranışla BİREBİR aynıdır (geriye uyumlu). Aynı liste nesnesini
    # yerinde güncelleriz.
    pool = get_client_pool()
    data = request.json or {}
    # [HAVUZ SENKRON FIX] 'order_links' = YENI gorsel siradaki LINK'ler (tam liste). item.index TABANLI 'order'
    # cok-reorder'da bayatliyordu (ilk reorder havuzu permute edince client'in index'leri eskidi -> havuz belge'den
    # sapiyordu). LINK tabanli siralama index bayatlamasina karsi SAGLAM: havuz dogrudan verilen link sirasina dizilir;
    # listede olmayan ogeler (eslesmezse) orijinal sirada sona eklenir. Uzunluk korunur; aksi halde index yoluna duser.
    order_links = data.get("order_links")
    if order_links and isinstance(order_links, list):
        try:
            by_link = {}
            for it in pool:
                k = normalize_link_key(it.get("link") or "")
                if k and k not in by_link:
                    by_link[k] = it
            new_pool = []
            used = set()
            for lk in order_links:
                k = normalize_link_key(lk or "")
                if k and k in by_link and id(by_link[k]) not in used:
                    new_pool.append(by_link[k])
                    used.add(id(by_link[k]))
            for it in pool:   # order_links'te eslesmeyen ogeler -> orijinal sirada SONA
                if id(it) not in used:
                    new_pool.append(it)
                    used.add(id(it))
            if len(new_pool) == len(pool):
                pool[:] = new_pool
                return jsonify({"status": "success", "applied": len(new_pool), "pool": len(pool), "mode": "links"})
            # uzunluk uyusmazsa (beklenmedik) link yolunu BIRAK, index yoluna devam et
        except Exception:
            pass   # link yolu patlarsa index yoluna devam
    order = data.get("order", [])
    n = len(pool)
    try:
        raw = [int(x) for x in order]
    except Exception:
        return jsonify({"status": "error", "message": "Geçersiz sıralama."})
    seen = set()
    clean = []
    for x in raw:
        if 0 <= x < n and x not in seen:
            seen.add(x)
            clean.append(x)
    if not clean:
        return jsonify({"status": "success", "applied": 0, "pool": n})
    positions = sorted(seen)                 # bu öğelerin dolduracağı slotlar (artan)
    new_pool = list(pool)
    for pos, src in zip(positions, clean):   # verilen sırayla, kendi slotlarına yerleştir
        new_pool[pos] = pool[src]
    pool[:] = new_pool
    return jsonify({"status": "success", "applied": len(clean), "pool": n})

@app.route('/api/manual/delete/<int:index>', methods=['POST'])
def manual_delete(index):
    try:
        pool = get_client_pool()
        list_idx = index - 1
        if 0 <= list_idx < len(pool):
            item = pool[list_idx]
            img_val = item.get("image")
            if isinstance(img_val, str) and os.path.exists(img_val):
                try:
                    os.remove(img_val)
                except:
                    pass
            pool.pop(list_idx)
            return jsonify({"status": "success", "message": "Icerik silindi.", "remaining": len(pool)})
        return jsonify({"status": "error", "message": "Gecersiz dizin."})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

@app.route('/api/manual/image/<int:index>', methods=['GET'])
def manual_image(index):
    try:
        pool = get_client_pool()
        list_idx = index - 1
        if 0 <= list_idx < len(pool):
            item = pool[list_idx]
            img_val = item.get("image")
            if img_val:
                # Bytes (bellekte görsel) -> doğrudan gönder.
                if isinstance(img_val, (bytes, bytearray)):
                    return send_file(io.BytesIO(img_val), mimetype="image/png")
                # Dosya yolu -> varsa gönder, yoksa 404 (500 ile çökme!).
                if isinstance(img_val, str):
                    if os.path.exists(img_val):
                        return send_file(img_val)
                    print(f"[manual_image] Dosya yok (index={index}): {img_val}", flush=True)
        return "Resim bulunamadi", 404
    except Exception as e:
        print(f"[manual_image] hata (index={index}): {e}", flush=True)
        return str(e), 500

@app.route('/api/manual/clear', methods=['POST'])
def manual_clear():
    pool = get_client_pool()
    for item in pool:
        img_val = item.get("image")
        if isinstance(img_val, str) and os.path.exists(img_val):
            try:
                os.remove(img_val)
            except:
                pass
    pool.clear()
    
    # Also reset active job status back to idle so completion screens and timers clear
    job = get_client_job()
    job["status"] = "idle"
    job["job_id"] = None
    job["tweet_urls"] = []
    job["results"] = []
    job["results_count"] = 0
    job["total_count"] = 0
    
    return jsonify({"status": "success"})

@app.route('/api/manual/generate', methods=['POST'])
def manual_generate():
    # Faz 4 (tam kaldırma): sunucu-taraflı Word üretimi EMEKLİYE ayrıldı; rapor artık YALNIZCA
    # tarayıcıda (client-side XLocalDocx) üretilir. Aşağıdaki eski gövde ölü koddur (git geçmişi +
    # backup/server-fallbacks-pre-hard-removal dalında korunuyor). "Word Düzenle" (upload_format) ayrıdır, çalışır.
    return jsonify({"status": "error", "message": "Sunucu Word üretimi emekliye ayrıldı; rapor tarayıcıda üretilir."}), 410
    try:
        b_font = request.form.get("b_font", "Arial")
        b_size = int(request.form.get("b_size", 14))
        b_color = request.form.get("b_color", "#000000")
        b_numbered = request.form.get("b_numbered") == "true"
        b_bold = request.form.get("b_bold") == "true"
        b_italic = request.form.get("b_italic") == "true"
        b_underline = request.form.get("b_underline") == "true"

        l_font = request.form.get("l_font", "Calibri")
        l_size = int(request.form.get("l_size", 10))
        l_color = request.form.get("l_color", "#1DA1F2")
        l_underline = request.form.get("l_underline") == "true"

        doc = docx.Document()
        belgenin_fontunu_ayarla(doc, b_font)
        
        # Margins
        for section in doc.sections:
            section.top_margin = Inches(0.5)
            section.bottom_margin = Inches(0.5)
            section.left_margin = Inches(0.75)
            section.right_margin = Inches(0.75)

        groups = {}
        order = []
        
        for item in get_client_pool():
            link = item.get("link", "")
            username = tweet_kullanici_adi_oku(link)

            # For Instagram links, the username is usually stored in the 'title' property of the item,
            # especially if we couldn't extract it from the URL. Let's use the title as the grouping key
            # if it looks like an Instagram link and the title has a username format.
            if not username and link and "instagram.com" in link.lower():
                item_title = item.get("title", "").strip()
                if item_title:
                    # We can use the item title (which for IG is the username or account name) as the grouping key.
                    username = item_title.lower()
                else:
                    # If the frontend failed to get a username and left title empty
                    username = "@instagram_user"

            if username:
                if username not in groups:
                    # For X/Twitter, the username from URL is lowercase, so let's try to preserve original title if available
                    groups[username] = {
                        "title": item.get("title") or username,
                        "items": []
                    }
                    order.append(("group", username))
                groups[username]["items"].append(item)
            else:
                order.append(("standalone", item))

        header_index = 0

        for key_type, key_value in order:
            if key_type == "group":
                username = key_value
                group_data = groups[username]
                
                if "rendered" in group_data:
                    continue
                group_data["rendered"] = True
                
                # Grup başlığı: en eksiksiz başlığı seç. "Ad (@kullanıcı)" biçimini
                # (parantez içeren) düz "@kullanıcı"ya tercih ederiz.
                baslik_text = ""
                for g_item in group_data["items"]:
                    t = (g_item.get("title") or "").strip()
                    if not t:
                        continue
                    if not baslik_text:
                        baslik_text = t
                    if "(" in t:  # "Ad (@kullanıcı)" biçimi tam başlıktır
                        baslik_text = t
                        break

                # Fallback to username if all titles in group are empty
                if not baslik_text:
                    if not username.startswith("@"):
                        baslik_text = f"@{username}"
                    else:
                        baslik_text = username

                header_index += 1
                if b_numbered:
                    baslik_text = f"{header_index}. {baslik_text}"

                p_head = doc.add_paragraph()
                p_head.style = doc.styles['Heading 2']
                p_head.paragraph_format.space_after = Pt(6)
                run_head = p_head.add_run(baslik_text)
                stili_uygula(run_head, b_font, b_size, b_color, bold=b_bold, italic=b_italic, underline=b_underline)

                # Grup içi sıralama artık HAVUZ SIRASINI izler (kullanıcı panelden sürükleyerek
                # düzenleyebilir). Profil kartı normal akışta ilk yakalandığı için zaten en üste
                # gelir; istenirse sürükleyerek değiştirilebilir.
                ordered_items = group_data["items"]

                for idx, g_item in enumerate(ordered_items):
                    if g_item["image"]:
                        gorsel_ekle_ve_boyutlandir(doc, g_item["image"])

                    p_link = doc.add_paragraph()
                    if idx < len(ordered_items) - 1:
                        p_link.paragraph_format.space_after = Pt(12)
                    else:
                        p_link.paragraph_format.space_after = Pt(18)

                    if g_item["link"]:
                        link_ekle_hyperlink(p_link, g_item["link"], g_item["link"], l_font, l_size, l_color, underline=l_underline)

                    if idx == len(ordered_items) - 1:
                        cizgi_ekle(p_link)
            
            elif key_type == "standalone":
                item = key_value
                baslik_text = item["title"]
                
                if baslik_text:
                    header_index += 1
                    if b_numbered:
                        baslik_text = f"{header_index}. {baslik_text}"
                    
                    p_head = doc.add_paragraph()
                    p_head.style = doc.styles['Heading 2']
                    p_head.paragraph_format.space_after = Pt(6)
                    run_head = p_head.add_run(baslik_text)
                    stili_uygula(run_head, b_font, b_size, b_color, bold=b_bold, italic=b_italic, underline=b_underline)
                
                if item["image"]:
                    gorsel_ekle_ve_boyutlandir(doc, item["image"])
                
                p_link = doc.add_paragraph()
                p_link.paragraph_format.space_after = Pt(18)
                if item["link"]:
                    link_ekle_hyperlink(p_link, item["link"], item["link"], l_font, l_size, l_color, underline=l_underline)
                cizgi_ekle(p_link)

        # Clear memory unless specified otherwise
        clear_memory = request.form.get("clear", "true") == "true"
        if clear_memory:
            get_client_pool().clear()

        m_output = io.BytesIO()
        doc.save(m_output)
        m_output.seek(0)

        return send_file(
            m_output,
            mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            as_attachment=True,
            download_name="GörüntüX_Toplu.docx"
        )
    except Exception as e:
        return f"Hata oluştu: {str(e)}", 500

@app.route('/api/auto/start', methods=['POST'])
def auto_start():
    data = request.json or {}
    urls = data.get("urls", [])
    if not urls:
        return jsonify({"status": "error", "message": "Tweet linki bulunamadı."})

    job = get_client_job()
    job["job_id"] = f"job_{int(time.time())}"
    job["scrape_mode"] = "word"
    job["tweet_urls"] = urls
    job["results"] = []
    job["results_count"] = 0
    job["total_count"] = len(urls)
    job["status"] = "running"
    job["start_time"] = time.time()
    
    # Yeni otomasyon başladığında havuzu temizle.
    # B8 (havuz birlesmesi): X_UNIFY_MANUAL acikken havuzu TEMIZLEME -> editor "+" ile kurulan
    # manuel bolumler + eklenti "Rapora Ekle" ogeleri + onceki sonuclar KORUNUR; yeni tarama
    # AYNI havuza eklenir (kullanici: "Baslat deyince de o ayni havuza eklensin").
    pool = get_client_pool()
    if not X_UNIFY_MANUAL:
        pool.clear()

    return jsonify({"status": "success", "job_id": job["job_id"]})

@app.route('/api/auto/reset', methods=['POST'])
def auto_reset():
    job = get_client_job()
    job["status"] = "idle"
    job["job_id"] = None
    job["tweet_urls"] = []
    job["results"] = []
    job["results_count"] = 0
    job["total_count"] = 0
    return jsonify({"status": "success"})

@app.route('/api/auto/generate', methods=['POST'])
def auto_generate():
    return manual_generate()

@app.route('/api/upload/format', methods=['POST'])
def upload_format():
    try:
        uploaded_files = request.files.getlist("doc_file")
        if not uploaded_files or (len(uploaded_files) == 1 and uploaded_files[0].filename == ""):
            return "Dosya yüklenmedi", 400

        # Natural sort helper to ensure correct numeric order (e.g., 1.docx, 2.docx, 10.docx)
        def natural_sort_key(file_obj):
            filename = file_obj.filename or ""
            return [int(text) if text.isdigit() else text.lower() for text in re.split(r'(\d+)', filename)]

        uploaded_files = sorted([f for f in uploaded_files if f and f.filename], key=natural_sort_key)

        b_font = request.form.get("b_font", "Arial")
        b_size = int(request.form.get("b_size", 14))
        b_color = request.form.get("b_color", "#000000")
        b_numbered = request.form.get("b_numbered") == "true"
        b_bold = request.form.get("b_bold") == "true"
        b_italic = request.form.get("b_italic") == "true"
        b_underline = request.form.get("b_underline") == "true"

        l_font = request.form.get("l_font", "Calibri")
        l_size = int(request.form.get("l_size", 10))
        l_color = request.form.get("l_color", "#1DA1F2")
        l_underline = request.form.get("l_underline") == "true"

        yeni_doc = docx.Document()
        belgenin_fontunu_ayarla(yeni_doc, b_font)
        
        # Margins
        for section in yeni_doc.sections:
            section.top_margin = Inches(0.5)
            section.bottom_margin = Inches(0.5)
            section.left_margin = Inches(0.75)
            section.right_margin = Inches(0.75)

        tüm_ögeler = []
        file_stats = []
        total_input_links = 0

        for uploaded_file in uploaded_files:
            if not uploaded_file or uploaded_file.filename == "":
                continue
            try:
                orjinal_doc = docx.Document(uploaded_file)
            except Exception as e:
                print(f"[upload_format] Hata (dosya okunamadı): {e}", flush=True)
                continue

            file_link_count = 0

            # Extract images from this file's rels
            images_dict = {}
            for rel in orjinal_doc.part.rels.values():
                if "image" in rel.target_ref:
                    images_dict[rel.rId] = rel.target_part.blob

            dosya_ögeleri = []
            gecici_oge = {"baslik": "", "gorsel_blob": None, "link": None}

            for p in orjinal_doc.paragraphs:
                text = iter_paragraphs_with_hyperlinks(p)
                has_drawing = "w:drawing" in p._p.xml

                if not text and not has_drawing:
                    continue

                is_link = "twitter.com" in text or "x.com" in text or text.startswith("http")
                if is_link:
                    file_link_count += 1

                extracted_rid = None
                if has_drawing:
                    match = re.search(r'r:embed="([^"]+)"', p._p.xml)
                    if match:
                        extracted_rid = match.group(1)

                if is_link:
                    gecici_oge["link"] = text
                    if gecici_oge.get("gorsel_id") and gecici_oge["gorsel_id"] in images_dict:
                        gecici_oge["gorsel_blob"] = images_dict[gecici_oge["gorsel_id"]]
                    gecici_oge.pop("gorsel_id", None)
                    dosya_ögeleri.append(gecici_oge)
                    gecici_oge = {"baslik": "", "gorsel_blob": None, "link": None}
                    continue

                if has_drawing and extracted_rid:
                    if gecici_oge.get("gorsel_id") or gecici_oge.get("gorsel_blob"):
                        if gecici_oge.get("gorsel_id") and gecici_oge["gorsel_id"] in images_dict:
                            gecici_oge["gorsel_blob"] = images_dict[gecici_oge["gorsel_id"]]
                        gecici_oge.pop("gorsel_id", None)
                        dosya_ögeleri.append(gecici_oge)
                        gecici_oge = {"baslik": gecici_oge["baslik"], "gorsel_blob": images_dict.get(extracted_rid), "link": None}
                    else:
                        gecici_oge["gorsel_id"] = extracted_rid

                if text and not is_link:
                    if gecici_oge.get("gorsel_id") or gecici_oge.get("gorsel_blob") or gecici_oge["link"]:
                        if not gecici_oge["link"]:
                            if gecici_oge.get("gorsel_id") and gecici_oge["gorsel_id"] in images_dict:
                                gecici_oge["gorsel_blob"] = images_dict[gecici_oge["gorsel_id"]]
                            gecici_oge.pop("gorsel_id", None)
                            dosya_ögeleri.append(gecici_oge)
                            gecici_oge = {"baslik": text, "gorsel_blob": None, "link": None}
                        else:
                            gecici_oge["baslik"] += " " + text
                    else:
                        if text.startswith("@") and gecici_oge["baslik"]:
                            gecici_oge["baslik"] += f" {text}"
                        elif not gecici_oge["baslik"]:
                            gecici_oge["baslik"] = text
                        else:
                            gecici_oge["baslik"] += " " + text

            # Append last item for this file
            if gecici_oge["baslik"] or gecici_oge.get("gorsel_id") or gecici_oge.get("gorsel_blob") or gecici_oge["link"]:
                if gecici_oge.get("gorsel_id") and gecici_oge["gorsel_id"] in images_dict:
                    gecici_oge["gorsel_blob"] = images_dict[gecici_oge["gorsel_id"]]
                gecici_oge.pop("gorsel_id", None)
                dosya_ögeleri.append(gecici_oge)

            gecerli_ögeler = [o for o in dosya_ögeleri if o["baslik"].strip() or o["gorsel_blob"]]
            tüm_ögeler.extend(gecerli_ögeler)

            file_stats.append({
                "filename": uploaded_file.filename,
                "link_count": file_link_count
            })
            total_input_links += file_link_count

        # Deduplicate items to prevent duplicate tweets in the final output
        unique_items = []
        seen_links = set()
        for oge in tüm_ögeler:
            link = oge.get("link")
            if link:
                norm_link = link.strip().lower()
                norm_link = norm_link.split('?')[0].rstrip('/')
                if norm_link not in seen_links:
                    seen_links.add(norm_link)
                    unique_items.append(oge)
            else:
                unique_items.append(oge)

        output_link_count = len(seen_links)

        header_index = 0
        for i, oge in enumerate(unique_items):
            baslik_raw = oge["baslik"].strip() if oge["baslik"] else ""
            
            if baslik_raw:
                baslik_text = baslik_formatla(baslik_raw)
                header_index += 1
                if b_numbered:
                    baslik_text = f"{header_index}. {baslik_text}"

                p_head = yeni_doc.add_paragraph()
                p_head.style = yeni_doc.styles['Heading 2']
                p_head.paragraph_format.space_after = Pt(6)
                run_head = p_head.add_run(baslik_text)
                stili_uygula(run_head, b_font, b_size, b_color, bold=b_bold, italic=b_italic, underline=b_underline)

            if oge.get("gorsel_blob"):
                gorsel_ekle_ve_boyutlandir(yeni_doc, oge["gorsel_blob"])

            p_link = yeni_doc.add_paragraph()
            p_link.paragraph_format.space_after = Pt(18)
            if oge["link"]:
                link_ekle_hyperlink(p_link, oge["link"], oge["link"], l_font, l_size, l_color, underline=l_underline)
            # Alt cizgi (divider) YALNIZ bir baslik grubunun SON ogesine konur -> tarayici ureticisiyle
            # (LOCAL_DOCX_JS 'son' bayragi: son:(k===ordered.length-1)) AYNI davranis. Grup biter:
            # sonraki oge YENI bir baslik baslatiyorsa VEYA bu son oge ise. Eskiden HER link altina
            # konuyordu (bug: cok gonderili yazarda her posta cizgi; kullanici bildirdi).
            sonraki_yeni_baslik = (i + 1 < len(unique_items)) and bool(
                unique_items[i + 1]["baslik"] and unique_items[i + 1]["baslik"].strip())
            if (i + 1 == len(unique_items)) or sonraki_yeni_baslik:
                cizgi_ekle(p_link)

        output = io.BytesIO()
        yeni_doc.save(output)
        output.seek(0)

        response = send_file(
            output,
            mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            as_attachment=True,
            download_name="GörüntüX_Birlesik.docx"
        )

        import json
        import base64
        stats_json = json.dumps(file_stats)
        stats_b64 = base64.b64encode(stats_json.encode('utf-8')).decode('utf-8')

        response.headers['X-Merge-Total-Links'] = str(total_input_links)
        response.headers['X-Merge-Output-Links'] = str(output_link_count)
        response.headers['X-Merge-File-Stats'] = stats_b64
        response.headers['Access-Control-Expose-Headers'] = 'X-Merge-Total-Links, X-Merge-Output-Links, X-Merge-File-Stats'

        return response
    except Exception as e:
        return f"Hata oluştu: {str(e)}", 500

@app.route('/api/extension/download_zip', methods=['GET'])
def download_extension_zip():
    zip_data = eklenti_zip_olustur()
    if zip_data:
        return send_file(
            io.BytesIO(zip_data),
            mimetype="application/zip",
            as_attachment=True,
            download_name="GörüntüX.zip"
        )
    return "Eklenti dosyaları bulunamadı", 404

# ----------------- CHROME EXTENSION API ENDPOINTS -----------------
@app.route('/api/extension/poll_job', methods=['GET'])
def poll_job():
    job = get_client_job()
    job["last_extension_heartbeat"] = time.time()
    if job["status"] == "running" and job["tweet_urls"]:
        return jsonify({
            "status": "success",
            "job": {
                "job_id": job["job_id"],
                "scrape_mode": "word",
                "tweet_urls": job["tweet_urls"]
            }
        })
    return jsonify({"status": "no_job"})

@app.route('/api/extension/heartbeat', methods=['GET', 'POST'])
def extension_heartbeat():
    # Eklenti aktif görev sürerken bile bunu düzenli çağırır; panelin "Eklenti bekleniyor"
    # durumuna düşmemesi için yalnızca son görülme zamanını günceller.
    job = get_client_job()
    job["last_extension_heartbeat"] = time.time()
    return jsonify({"status": "success"})

@app.route('/api/extension/update_progress', methods=['POST'])
def update_progress():
    job = get_client_job()
    job["last_extension_heartbeat"] = time.time()
    data = request.json or {}
    job_id = data.get("job_id")
    if job["status"] == "idle" or (job_id and job["job_id"] != job_id):
        print(f"[update_progress] REDDEDILDI (cancelled): gelen_job_id={job_id}, sunucu_job_id={job.get('job_id')}, sunucu_status={job.get('status')}", flush=True)
        return jsonify({"status": "cancelled", "message": "Gorev iptal edildi."})
    job["results_count"] = data.get("current", 0)
    job["total_count"] = data.get("total", 0)
    return jsonify({"status": "success"})

@app.route('/api/extension/submit_word_result', methods=['POST'])
def submit_word_result():
    job = get_client_job()
    pool = get_client_pool()
    job["last_extension_heartbeat"] = time.time()
    data = request.json or {}
    job_id = data.get("job_id")
    if job["status"] == "idle" or (job_id and job["job_id"] != job_id):
        print(f"[submit_word_result] REDDEDILDI (cancelled): gelen_job_id={job_id}, sunucu_job_id={job.get('job_id')}, sunucu_status={job.get('status')}, final={data.get('final')}", flush=True)
        return jsonify({"status": "cancelled", "message": "Gorev iptal edildi."})

    results = data.get("results", [])
    is_final = data.get("final", False)
    
    # Append results incrementally to active_job results
    if "results" not in job or not job["results"]:
        job["results"] = []
    
    for res in results:
        # Check if we already have this in active_job["results"]
        link = x_temizle_link(res.get("link", ""))
        norm_link = normalize_link_key(link)
        res_copy = res.copy()
        if "screenshot" in res_copy:
            del res_copy["screenshot"]
        dup_job = any(normalize_link_key(r.get("link", "")) == norm_link for r in job["results"])
        if not dup_job:
            job["results"].append(res_copy)
            
        img_b64 = res.get("screenshot", "")
        img_bytes = None
        if img_b64:
            try:
                if "," in img_b64:
                    img_bytes = base64.b64decode(img_b64.split(",")[1])
                else:
                    img_bytes = base64.b64decode(img_b64)
            except Exception:
                pass
        
        account = res.get("account_name", "")
        username = res.get("username", "")
        is_profile = bool(res.get("is_profile", False))
        if account or username:
            if link and "instagram.com" in link.lower():
                title = username if username else account
            elif username and account and username not in account:
                title = f"{account} ({username})"
            else:
                title = account if account else username
        else:
            title = ""
        title_formatted = baslik_formatla(title)
        
        # Check if we already have this in pool
        # For Instagram and bulk tasks, we should update the item if we have more info now!
        # Especially if we have an image and the previous one doesn't.
        # Aynı gönderinin embed/normal varyasyonlarını tek öğede birleştirmek için
        # linkleri normalleştirerek karşılaştırırız.
        dup_item_idx = None
        for i, item in enumerate(pool):
            if normalize_link_key(item.get("link", "")) == norm_link:
                dup_item_idx = i
                break

        if dup_item_idx is not None:
            existing = pool[dup_item_idx]
            # Görsel: mevcut öğede görsel yoksa yeni geleni ekle.
            # [3]: temp dosyayı YALNIZ kullanılacaksa yaz (mevcut öğede görsel VARSA yazma) -> yetim dosya sızmasın.
            if img_bytes and not existing.get("image"):
                existing["image"] = save_temp_image(img_bytes)
            # Başlık: mevcut başlık boş/genel ise gerçek bir kullanıcı adıyla değiştir;
            # ya da mevcut başlık tamamen boşsa yeni geleni yaz.
            if title_formatted:
                if is_generic_title(existing.get("title")) and not is_generic_title(title_formatted):
                    existing["title"] = title_formatted
                elif not existing.get("title"):
                    existing["title"] = title_formatted
            # Profil kartı bilgisini koru: herhangi bir gönderimde profil olarak
            # işaretlenmişse öğeyi profil kartı say.
            if is_profile:
                existing["is_profile"] = True
        else:
            pool.append({
                "title": title_formatted if title_formatted else "",
                "image": (save_temp_image(img_bytes) if img_bytes else None),
                "link": link,
                "is_profile": is_profile
            })
        
    if is_final:
        job["status"] = "completed"
        job["end_time"] = time.time()
        
    print(f"[submit_word_result] {len(results)} sonuc alindi (final={is_final}), toplam havuz: {len(pool)}", flush=True)
    return jsonify({"status": "success"})

@app.route('/api/extension/generate_single', methods=['POST'])
def generate_single():
    # Faz 4 (tam kaldırma): sunucu-taraflı tekil Word üretimi de emekliye ayrıldı.
    return jsonify({"status": "error", "message": "Sunucu Word üretimi emekliye ayrıldı."}), 410
    data = request.json or {}
    tweet_url = data.get("tweet_url", "")
    account_name = data.get("account_name", "")
    username = data.get("username", "")
    screenshot_b64 = data.get("screenshot", "")

    print(f"[generate_single] tweet_url={tweet_url}, account={account_name}", flush=True)

    doc = docx.Document()
    for section in doc.sections:
        section.top_margin = Inches(0.5)
        section.bottom_margin = Inches(0.5)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)

    if "instagram.com" in tweet_url.lower():
        baslik_text = username
    elif username and account_name and username not in account_name:
        baslik_text = f"{account_name} ({username})"
    else:
        baslik_text = account_name if account_name else username
    p_head = doc.add_paragraph()
    p_head.style = doc.styles['Heading 2']
    p_head.paragraph_format.space_after = Pt(6)
    run_head = p_head.add_run(baslik_text)
    run_head.font.name = "Arial"
    run_head.font.size = Pt(14)
    run_head.font.bold = True
    run_head.font.color.rgb = RGBColor(0, 0, 0)

    if screenshot_b64:
        try:
            if "," in screenshot_b64:
                img_bytes = base64.b64decode(screenshot_b64.split(",")[1])
            else:
                img_bytes = base64.b64decode(screenshot_b64)
            gorsel_ekle_ve_boyutlandir(doc, img_bytes)
        except Exception as e:
            print(f"[generate_single] GÖRSEL HATASI: {e}", flush=True)

    if tweet_url:
        p_link = doc.add_paragraph()
        p_link.paragraph_format.space_after = Pt(18)
        run_link = p_link.add_run(tweet_url)
        run_link.font.name = "Arial"
        run_link.font.size = Pt(10)
        run_link.font.color.rgb = RGBColor(29, 155, 240)
        run_link.font.underline = True

    # Bottom line
    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_after = Pt(4)
    pPr = p_line._p.get_or_add_pPr()
    pb = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), '6')
    bottom.set(qn('w:space'), '1')
    bottom.set(qn('w:color'), 'D0D0D0')
    pb.append(bottom)
    pPr.append(pb)

    m_output = io.BytesIO()
    doc.save(m_output)
    m_output.seek(0)

    file_id = str(uuid.uuid4())
    temp_files[file_id] = {
        "filename": f"GörüntüX_{username.replace('@', '')}.docx",
        "data": m_output.getvalue()
    }

    host = request.host
    download_url = f"http://{host}/api/extension/download/{file_id}"
    print(f"[generate_single] Dosya hazır: {file_id}", flush=True)
    return jsonify({"status": "success", "download_url": download_url})

@app.route('/api/extension/download/<file_id>', methods=['GET'])
def download_file(file_id):
    if file_id in temp_files:
        f_info = temp_files[file_id]
        return send_file(
            io.BytesIO(f_info["data"]),
            mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            as_attachment=True,
            download_name=f_info["filename"]
        )
    return "Dosya bulunamadı", 404

@app.route('/api/extension/log', methods=['POST'])
def extension_log():
    try:
        data = request.json or {}
        msg = data.get('message', '')
        if msg:
            print(f"[eklenti-log] {msg}", flush=True)
    except Exception:
        pass
    return jsonify({"status": "success"})


# ----------------- TESHIS SAYFASI (kalici, sifre korumali) -----------------
TESHIS_PAGE = _asset_oku("pages/teshis.html")

# [Faz 2.5] /pdfeditor KALDIRILDI: PDF metin duzenleme birlesik Rapor Editorune tasindi
# (window.XPdfMetin motoru + _gdKur 'metinduz' araci). /vendor + pdf.js + /pdfjs KALDI
# (rapor PDF ciktisi + Cihazdan PDF ingest + XPdfMetin bunlari kullanir). IndexedDB 'goruntux_pdfed' artik yazilmaz.

# [GIZLILIK] Chrome Web Store ZORUNLU gizlilik politikasi sayfasi. Kaynak: magaza/gizlilik-politikasi.html
# (eklentinin GERCEK veri akisi: ucuncu-taraf izleyici yok; veri yalniz bu sunucuya rapor icin gider).
# ⚠Web Store'a gondermeden ONCE asagidaki [BURAYA ILETISIM E-POSTANIZI YAZIN] kismini doldur.
# render_template_string DEGIL (Jinja'ya sokma; CSS { } ve HTML olduğu gibi gitsin).
GIZLILIK_PAGE = _asset_oku("pages/gizlilik.html")

@app.route('/gizlilik', methods=['GET'])
def gizlilik_page():
    return Response(GIZLILIK_PAGE, mimetype='text/html; charset=utf-8')

@app.route('/teshis', methods=['GET'])
def teshis_page():
    return Response(TESHIS_PAGE, mimetype='text/html; charset=utf-8')

@app.route('/api/teshis/log', methods=['POST'])
def teshis_log_ekle():
    try:
        d = request.json or {}
        _teshis_ekle(d.get('lvl'), d.get('msg'))
    except Exception:
        pass
    return jsonify({"ok": True})

@app.route('/api/teshis/data', methods=['POST'])
def teshis_data():
    d = request.json or {}
    if not _teshis_ok(d.get('k')):
        return jsonify({"ok": False}), 403
    return jsonify({"ok": True, "logs": _teshis_log[-400:], "app_build": UYGULAMA_SURUMU, "now": time.time()})

@app.route('/api/teshis/clear', methods=['POST'])
def teshis_clear():
    d = request.json or {}
    if not _teshis_ok(d.get('k')):
        return jsonify({"ok": False}), 403
    try:
        _teshis_log.clear()
    except Exception:
        pass
    return jsonify({"ok": True})

# ----------------- MAIN RUNNER -----------------
# v3.78: TEK PORT (3011). Eskiden ayni app 3011 (panel) + 3012 (eklenti API) diye IKI portta
# calisiyordu; ayrim islevsel degil GELENEKti (her iki port da tum route'lari sunuyordu).
# Kullanici karari: sunucu her iki portu SUNMASIN. Eklenti de artik API'yi panelin portundan
# (3011) cagiriyor -> hem panel hem eklenti isi TEK PORTTA. 3012 tamamen kaldirildi.
if __name__ == '__main__':
    print("GörüntüX 3011 portunda başlatılıyor (tek port: panel + eklenti API)...", flush=True)
    try:
        app.run(host='0.0.0.0', port=3011, debug=False, threaded=True)
    except KeyboardInterrupt:
        print("Sunucu kapatılıyor...")

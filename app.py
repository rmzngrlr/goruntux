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
try:
    import jwt as _sso_jwt   # [SSO] PyJWT: panel'in sso_session cerezini dogrular. Yoksa SSO SESSIZCE devre disi (import coktirmez).
except Exception:
    _sso_jwt = None
# [GORUNTUX] Faz 2: saf yardimcilar ayri modullerde (platforms/docx_build/xvideo).
from platforms import (_FB_ID_PARAMS, _TT_KISA_HOSTLAR, _YT_KISA_HOSTLAR, _GENERIC_TITLES,
    is_manual_link,
    tweet_kullanici_adi_oku, normalize_link_key, x_temizle_link, _is_fb_host, _is_tt_host,
    _is_yt_host, _url_host, detect_platform, fb_canonical_link, fb_page_slug, tt_canonical_link,
    yt_canonical_link, yt_kanal_oku, tt_kullanici_adi_oku, is_generic_title, pool_group_key)
from docx_build import (HEDEF_GORSEL_GENISLIK_INCH, GORSEL_TAVAN_YUKSEKLIK_INCH, hex_to_rgb,
    cizgi_ekle, belgenin_fontunu_ayarla, baslik_formatla, iter_paragraphs_with_hyperlinks,
    stili_uygula, link_ekle_hyperlink, gorsel_ekle_ve_boyutlandir)
from xvideo import (_x_syn_token, _x_syn_best_mp4, _x_syn_media_urls, _x_syn_video_list)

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

# ----------------- TESHIS (kalici tani sayfasi; YALNIZ ADMIN) -----------------
# Panel [teshis] loglarini /api/teshis/log'a POST eder (authsiz YAZMA; panel admin olmayabilir). /teshis sayfasi +
# /api/teshis/data + /clear = YALNIZ ADMIN -> asil auth (login) korur, admin kapisi _auth_gate'te. Eski ayri
# TESHIS_SIFRE mekanizmasi (hash/env + _teshis_ok) KALDIRILDI (kullanici karari: ayri sifreye gerek yok).
_teshis_log = []   # [{t, lvl, msg}] — son 800 kayit (RAM; docker restart'ta sifirlanir)
_TESHIS_MAX = 800

def _teshis_ekle(lvl, msg):
    try:
        _teshis_log.append({"t": time.time(), "lvl": (lvl or "info")[:10], "msg": str(msg)[:2000]})
        if len(_teshis_log) > _TESHIS_MAX:
            del _teshis_log[:len(_teshis_log) - _TESHIS_MAX]
    except Exception:
        pass

# ----------------- [X-DOM SAGLIK / KANARYA] -----------------
# X, tweet DOM'unu/veri katmanini habersiz degistirince eklenti sessizce bozuluyor (Ara 2026'da 19 olay, 2 dalga:
# 10 Ara testid temizligi + 25 Ara Relay maskeleme). ERKEN UYARI 3 katman: eklenti X sayfalarindan yollar ->
#   (1) PASIF sinyal: gercek yakalamada bos/supheli alan (bos-yazar/ad/id, rt-fail, case-mismatch, kadraj-anomali, video-veri-yok)
#   (2) AKTIF kanarya: temel DOM varsayimlarini dener (article/odak/handle/ad/id/rt/nested/fiber/video)
#   (3) YAPISAL imza: testid/<time>/role/href-kasasi/fiber/permalink -> degisince admin uyarilir
# Hepsi RAM (restart'ta sifir, _teshis_log gibi; canli izleme icin yeterli -> eklenti sonraki X ziyaretinde yeniden yollar).
_DOM_SIGNAL_KINDS = ("bos-yazar", "bos-ad", "bos-id", "rt-fail", "case-mismatch", "kadraj-anomali", "video-veri-yok")
_DOM_FAIL_ESIK = 5       # son 1 saatte bir fail-turu bu kadardan COK ise -> degraded
_DOM_MAX = 600
_dom_lock = threading.Lock()
_dom_health = {
    "events": [],         # [{t, kind, detail, url, user}]
    "last_fp": None,      # {testid,time,role,nest,hrefcase,fiber,fperma}
    "last_fp_str": "",
    "last_fp_ts": 0.0,
    "fp_changes": [],     # [{t, prev, cur}]
    "last_canary": None,  # {t, url, fails:[...], user}
    "total": 0,
}

def _dom_fp_str(fp):
    # Generic: fp sozlugunun TUM anahtarlarini sirali birlestir -> imza semasi degisince sunucu dokunmaz.
    try:
        if not isinstance(fp, dict) or not fp:
            return ""
        return "|".join(k + "=" + str(fp[k]) for k in sorted(fp.keys()))
    except Exception:
        return ""

def _dom_kaydet(payload):
    """Eklentiden gelen batch: pasif sinyaller + yapisal imza + kanarya. Thread-safe, best-effort."""
    try:
        now = time.time()
        user = str((payload.get("user") or ""))[:64]
        with _dom_lock:
            sigs = payload.get("signals")
            if isinstance(sigs, list):
                for s in sigs[:50]:
                    if not isinstance(s, dict):
                        continue
                    kind = str(s.get("kind") or "")[:24]
                    if kind not in _DOM_SIGNAL_KINDS:
                        continue
                    _dom_health["events"].append({"t": now, "kind": kind,
                                                  "detail": str(s.get("detail") or "")[:240],
                                                  "url": str(s.get("url") or "")[:40], "user": user})
                    _dom_health["total"] += 1
                if len(_dom_health["events"]) > _DOM_MAX:
                    del _dom_health["events"][:len(_dom_health["events"]) - _DOM_MAX]
            fp = payload.get("fp")
            if isinstance(fp, dict):
                fps = _dom_fp_str(fp)
                if fps:
                    if _dom_health["last_fp_str"] and fps != _dom_health["last_fp_str"]:
                        _dom_health["fp_changes"].append({"t": now, "prev": _dom_health["last_fp"], "cur": fp})
                        if len(_dom_health["fp_changes"]) > 50:
                            del _dom_health["fp_changes"][:len(_dom_health["fp_changes"]) - 50]
                        _teshis_ekle("warning", "[X-DOM] YAPISAL IMZA DEGISTI: " + _dom_health["last_fp_str"] + " -> " + fps)
                    _dom_health["last_fp"] = fp
                    _dom_health["last_fp_str"] = fps
                    _dom_health["last_fp_ts"] = now
            can = payload.get("canary")
            if isinstance(can, dict):
                fails = can.get("fails") or []
                fails = [str(x)[:40] for x in fails][:20] if isinstance(fails, list) else []
                _dom_health["last_canary"] = {"t": now, "url": str(can.get("url") or "")[:40], "fails": fails, "user": user}
                if fails:
                    _teshis_ekle("warning", "[X-DOM] KANARYA FAIL (" + (str(can.get("url") or "")[:40]) + "): " + ", ".join(fails))
    except Exception:
        pass

def _dom_ozet():
    """Admin /teshis icin ozet + degraded hesabi."""
    try:
        now = time.time()
        with _dom_lock:
            evs = list(_dom_health["events"])
            last_fp = _dom_health["last_fp"]
            last_fp_ts = _dom_health["last_fp_ts"]
            last_canary = _dom_health["last_canary"]
            fp_changes = list(_dom_health["fp_changes"])
            total = _dom_health["total"]
        c24, c1h = {}, {}
        for e in evs:
            age = now - e["t"]
            if age <= 86400:
                c24[e["kind"]] = c24.get(e["kind"], 0) + 1
            if age <= 3600:
                c1h[e["kind"]] = c1h.get(e["kind"], 0) + 1
        reasons = []
        for k, n in c1h.items():
            if n >= _DOM_FAIL_ESIK:
                reasons.append("son 1s " + k + ": " + str(n))
        if last_canary and last_canary.get("fails"):
            reasons.append("kanarya: " + ", ".join(last_canary["fails"]))
        fp_changed_recent = bool(fp_changes and (now - fp_changes[-1]["t"]) <= 172800)
        if fp_changed_recent:
            reasons.append("yapisal imza degisti")
        return {"degraded": bool(reasons), "reasons": reasons,
                "fp": last_fp, "fp_ts": last_fp_ts, "fp_changed_recent": fp_changed_recent,
                "fp_changes": fp_changes[-5:][::-1], "canary": last_canary,
                "counts24h": c24, "counts1h": c1h,
                "recent": [dict(e) for e in evs[-50:]][::-1], "total": total}
    except Exception:
        return {"degraded": False, "reasons": [], "fp": None, "recent": [], "counts24h": {}, "counts1h": {}, "total": 0}

# --- B (havuz birlesmesi): editor "+" ile eklenen manuel bolumler ARTIK gercek sunucu
# havuzu ogesi olur (link alaninda sentetik "xmanual://<uid>" anahtariyla). Bu bayrak kapaliyken
# tum birlesme davranisi devre disi kalir (auto_start eski kosulsuz temizlige doner, detect_platform
# "manual" dondurmez) -> istemci x_unify_manual bayragiyla birlikte temiz, veri-guvenli geri alma.
X_UNIFY_MANUAL = (os.environ.get("X_UNIFY_MANUAL", "1") != "0")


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

# [SSO] Panel (panel.rgmedya.tr) ortak oturumu: sso_session JWT cerezi, paylasilan SSO_SECRET ile dogrulanir.
# BAYRAK GX_SSO_KABUL=1 OLMADIKCA TAMAMEN DEVRE DISI -> mevcut gx_session davranisi BIREBIR korunur (sifir risk).
# Acik iken: gx_session yoksa sso_session denenir; gecerliyse kullanici cozulur, yerel profil yoksa otomatik olusur.
GX_SSO_SECRET = os.environ.get("SSO_SECRET", "")
GX_SSO_COOKIE = os.environ.get("SSO_COOKIE", "sso_session")
GX_SSO_KABUL = (os.environ.get("GX_SSO_KABUL", "0") == "1")
# [SSO TEK-CIKIS] Uretimde ".rgmedya.tr" -> cikista panelin sso_session cerezini de dusur (yoksa
# cikis gorunur etkisiz: SSO ile aninda tekrar girilir). Panelin SSO_DOMAIN'i ile AYNI olmali.
GX_SSO_DOMAIN = os.environ.get("SSO_DOMAIN", "")
# [BIRLESIK YONETIM] GX /admin sistem disi -> panel.rgmedya.tr/admin'e yonlendir.
GX_PANEL_ADMIN_URL = os.environ.get("GX_PANEL_ADMIN_URL", "https://panel.rgmedya.tr/admin")
GX_PANEL_AYARLAR_URL = os.environ.get("GX_PANEL_AYARLAR_URL", "https://panel.rgmedya.tr/ayarlar")
# [TEK GIRIS] GX kendi /login'i EMEKLI -> tek giris panel.rgmedya.tr/login (kurtarma da panelde).
GX_PANEL_LOGIN_URL = os.environ.get("GX_PANEL_LOGIN_URL", "https://panel.rgmedya.tr/login")
# [KILIT/ONAY] Hesap seviyesi durum ekrani TEK ve PANELDE: kilitli/onay-bekleyen kullanici panel koku
# (panel.rgmedya.tr/) acilinca orada gate A-logolu kilit/onay ekranini gosterir. GX kendi kilit/onay sayfasini GOSTERMEZ.
GX_PANEL_URL = os.environ.get("GX_PANEL_URL", "https://panel.rgmedya.tr/")

# [CAPTURE TUR GRUPLAMA] Gorsel/ekran-goruntulu profil raporunda eklenti her ogeyi tur anahtariyla
# (group_override='gxtip:<tip>') etiketler -> profil karti + gonderi + RT AYRI gruplara bolunur, hepsi
# ayni hesap basligina cozulur ("MAH Ajansi" 3 kere). Kullanici karari (30 Ara): capture'da KAPALI ->
# tur anahtarini YOK SAY, hesabi linkten turet (gonderi x.com/<hesap>, RT 'rt:<hesap>:') -> TEK hesap grubu.
# Link-only raporu AYRI yoldan (tip alani + xLinkRaporKumeKur) gruplanir -> ETKILENMEZ (gxtip kullanmaz).
# BAYRAK GX_CAPTURE_TIPGRUP=1 -> eski tur-gruplu davranis (gxtip gecer). Varsayilan '0' = strip.
GX_CAPTURE_TIPGRUP = (os.environ.get("GX_CAPTURE_TIPGRUP", "0") == "1")

def _capture_go_out(item):
    """Capture tur-gruplamasi KAPALIYKEN (GX_CAPTURE_TIPGRUP!=1): /api/pool/data doner group_override'i
    'gxtip:<tip>' ise GERCEK hesap anahtariyla degistir (local-docx ham group_override okur -> profil karti +
    gonderi + RT TEK hesap grubunda toplansin). GX_CAPTURE_TIPGRUP=1 -> aynen (eski tur-gruplu davranis)."""
    go = (item.get("group_override", "") or "")
    if (not GX_CAPTURE_TIPGRUP) and go.strip().lower().startswith("gxtip:"):
        return pool_group_key(item, strip_gxtip=True) or ""
    return go

# [FAZ 5c] MERKEZI DB (MySQL xserver/cctv_db = panel+Canli Yayin ile ayni kullanici deposu).
# BAYRAK GX_MERKEZI_DB=1 OLMADIKCA KAPALI -> mevcut yerel SQLite davranisi BIREBIR korunur (sifir risk).
GX_MERKEZI_DB = (os.environ.get("GX_MERKEZI_DB", "0") == "1")
GX_MYSQL_HOST = os.environ.get("GX_MYSQL_HOST", "host.docker.internal")
GX_MYSQL_PORT = int(os.environ.get("GX_MYSQL_PORT", "3306") or "3306")
GX_MYSQL_USER = os.environ.get("GX_MYSQL_USER", "root")
GX_MYSQL_PASSWORD = os.environ.get("GX_MYSQL_PASSWORD", "")
GX_MYSQL_DB = os.environ.get("GX_MYSQL_DB", "cctv_db")

# [SOĞUK-BAŞLANGIÇ 503] GX_MERKEZI_DB açıkken rebuild sonrası MySQL ısınana dek auth DB bağlantısı
# (_auth_current -> _auth_session_user -> _auth_db -> _mysql_baglan) kısa süre exception atabilir.
# ESKİDEN: kapı bunu yakalamıyordu -> Flask 500 HTML döner -> /api/status poll r.json() '<!doctype'
# görüp "Status polling hatası" basardı. Bu hata SADECE merkezi-DB geçişinden sonra çıktı (yerel SQLite
# hiç "bağlanamadı" demezdi). Bayrak ON (varsayılan): ısınma hatasında /api/ -> JSON 503 {warming},
# sayfa -> oto-yenilenen "ısınıyor". OFF ('0') -> eski davranış (exception kaçar, 500). Rollback valfi.
GX_SOGUK_503 = (os.environ.get("GX_SOGUK_503", "1") == "1")
_SOGUK_HTML = ("<!doctype html><html lang=\"tr\"><head><meta charset=\"utf-8\">"
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
    "<meta http-equiv=\"refresh\" content=\"3\"><title>GörüntüX</title>"
    "<style>html,body{margin:0;height:100%;background:#0e141f;color:#e7e9ea;"
    "font:15px/1.5 -apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center}"
    ".k{text-align:center;opacity:.92;padding:20px}.k b{display:block;font-size:17px;margin-bottom:8px}"
    ".k span{opacity:.75;font-size:13px}</style></head><body><div class=\"k\">"
    "<b>Sunucu başlatılıyor…</b><span>Birkaç saniye içinde hazır olacak; sayfa kendiliğinden yenilenecek.</span>"
    "</div></body></html>")

_AUTH_LOCK = threading.RLock()
_AUTH_DB = None


# =====================================================================================
# [FAZ 5c] MERKEZI DB (MySQL) KATMANI — bayrak GX_MERKEZI_DB (env).
#   KAPALI (varsayilan): asagidaki SQLite yolu BIREBIR kullanilir (SIFIR regresyon).
#   ACIK: ayni auth cekirdegi MySQL (xserver/cctv_db) uzerinde calisir. GX kodu
#   pass_hash/sec_q/sec_a_hash adlarini kullanir; merkezi (CY baz) tablo
#   password_hash/security_question/security_answer_hash tutar -> sim bu adlari + '?'
#   yer-tutucusunu cevirir ve satirlara GX-adi takma anahtar ekler. Tum DB erisimi
#   _AUTH_LOCK ile serilestirilir (gunicorn -w1) -> tek paylasimli baglanti.
#   /api/x-video (Kestirme) xvid_key aramasi da ayni sim uzerinden MySQL'e gider.
# =====================================================================================
_COL_MAP = {"pass_hash": "password_hash", "sec_q": "security_question", "sec_a_hash": "security_answer_hash"}
_COL_RE = re.compile(r"\b(" + "|".join(map(re.escape, _COL_MAP)) + r")\b")


def _sql_cevir(sql):
    # GX kolon adlari -> merkezi adlar, sonra '?' -> '%s' (GX auth SQL'inde LIKE/% YOK -> guvenli).
    return _COL_RE.sub(lambda m: _COL_MAP[m.group(1)], sql).replace("?", "%s")


class _MyRes:
    """fetchone/fetchall sonuclarina GX-adi takma anahtar ekler, cursor'i kapatir."""
    __slots__ = ("_cur",)

    def __init__(self, cur):
        self._cur = cur

    @staticmethod
    def _fix(row):
        if row is None:
            return None
        for p, c in _COL_MAP.items():
            if c in row:
                row[p] = row[c]   # r["pass_hash"] vb. GX adiyla da okunabilsin
        return row

    def fetchone(self):
        if self._cur is None:
            return None
        r = self._fix(self._cur.fetchone())
        self._cur.close()
        return r

    def fetchall(self):
        if self._cur is None:
            return []
        rows = [self._fix(x) for x in self._cur.fetchall()]
        self._cur.close()
        return rows


class _MyConn:
    """SQLite baglanti arayuzunu (execute/commit) MySQL uzerinde taklit eder (DictCursor)."""

    def __init__(self, conn):
        self._conn = conn

    def execute(self, sql, params=()):
        try:
            self._conn.ping(reconnect=True)
        except Exception:
            pass
        cur = self._conn.cursor()
        cur.execute(_sql_cevir(sql), params)
        if cur.description is None:   # INSERT/UPDATE/DELETE -> sonuc kumesi yok
            cur.close()
            return _MyRes(None)
        return _MyRes(cur)

    def commit(self):
        self._conn.commit()


def _merkezi_sema_garanti(raw):
    # users CY tarafindan olusturulmus; eksik GX kolonlarini idempotent ekle (panel 5b ile ayni sema).
    import pymysql
    eklemeler = [
        "ADD COLUMN p_ext TINYINT(1) NOT NULL DEFAULT 0",
        "ADD COLUMN p_dl TINYINT(1) NOT NULL DEFAULT 0",
        "ADD COLUMN p_vx TINYINT(1) NOT NULL DEFAULT 0",
        "ADD COLUMN p_cy TINYINT(1) NOT NULL DEFAULT 0",
        "ADD COLUMN p_gx TINYINT(1) NOT NULL DEFAULT 1",
        "ADD COLUMN p_gx_linkrapor TINYINT(1) NOT NULL DEFAULT 0",   # [GX LINK RAPORU] profil 'sadece linkler' raporu izni (default kapali, admin muaf; paylasilan tablo, panel ile ayni kolon)
        "ADD COLUMN locked TINYINT(1) NOT NULL DEFAULT 0",
        "ADD COLUMN approved TINYINT(1) NOT NULL DEFAULT 1",
        "ADD COLUMN ext_version VARCHAR(255) NULL",
        "ADD COLUMN ext_seen DOUBLE NULL",
        "ADD COLUMN xvid_key VARCHAR(255) NULL",
        "ADD COLUMN xvid_enabled TINYINT(1) NOT NULL DEFAULT 0",
        "ADD COLUMN created DOUBLE NULL",
        "ADD COLUMN last_seen DOUBLE NULL",
        "ADD COLUMN xvid_dev_limit INT NOT NULL DEFAULT 1",
        "ADD COLUMN kvkk_onay BIGINT NOT NULL DEFAULT 0",   # [KVKK] panel ile ayni kolon (GX yalniz OKUR)
        "ADD COLUMN kvkk_kapsam TEXT NULL",   # [KVKK] onay kapsami "<surum>|<apps>"; GX "gx" uyeligini OKUR
    ]
    with raw.cursor() as cur:
        # [KILIT-ASILMA FIX 2 Oca 2027] Acilis DDL'leri metadata lock'ta SONSUZA DEK asili kalmasin: bir idle
        # transaction users'i tutarsa (ornegin havuzda commit'lenmemis bir SELECT) bu ALTER'lar kilidi bekler ve
        # GX import'unu KOMPLE kilitler -> worker hic hazir olmaz -> Cloudflare 524 (2 Oca olayinin koku). Oturum
        # lock_wait_timeout'unu KISA tut: kilitliyse ALTER ~12sn'de 1205 ile DUSER (asagidaki except'ler tolere
        # eder; kolonlar zaten idempotent) ve GX YINE DE acilir. DDL'ler bitince eski deger geri alinir (normal
        # sorgular kisa timeout'tan etkilenmesin). raw DictCursor -> 'AS lwt' ile oku.
        _eski_lwt = None
        try:
            cur.execute("SELECT @@session.lock_wait_timeout AS lwt")
            _lr = cur.fetchone()
            if _lr is not None:
                _eski_lwt = _lr.get("lwt") if hasattr(_lr, "get") else _lr[0]
            cur.execute("SET SESSION lock_wait_timeout = 12")
        except Exception as _lwe:
            try: print("[gx merkezi-sema] lock_wait_timeout ayarlanamadi (devam): " + str(_lwe), flush=True)
            except Exception: pass
        for a in eklemeler:
            try:
                cur.execute("ALTER TABLE users " + a)
            except Exception as e:
                # [DAYANIKLILIK] Tek bir ADD COLUMN hatasi (zaten var=1060 / ALTER yetkisi yok / baska)
                # TUM app'i dusurmesin -> logla, devam et. Eksik kolonu kod _row_val/try-except ile tolere eder.
                try:
                    print("[gx merkezi-sema] ADD COLUMN atlandi: " + str(a) + " -> " + str(e), flush=True)
                except Exception:
                    pass
        # GX INSERT'leri sec_q/sec_a_hash vermez -> NOT NULL DEFAULT '' (idempotent MODIFY).
        for mod in ("security_question", "security_answer_hash"):
            try:
                cur.execute("ALTER TABLE users MODIFY " + mod + " VARCHAR(255) NOT NULL DEFAULT ''")
            except pymysql.err.OperationalError:
                pass
        try:
            cur.execute("CREATE INDEX idx_users_xvid_key ON users (xvid_key)")
        except pymysql.err.OperationalError as e:
            # 1061=ER_DUP_KEYNAME (index zaten var). 1205=ER_LOCK_WAIT_TIMEOUT (lock_wait_timeout doldu ->
            # kilitli; index'i bu acilista kurma, GX'i DUSURME). Ikisini de tolere et, digerlerini yukselt.
            if not (e.args and e.args[0] in (1061, 1205)):
                raise
        cur.execute("""CREATE TABLE IF NOT EXISTS xvid_devices (
            username VARCHAR(255) NOT NULL, dev VARCHAR(255) NOT NULL,
            first_seen DOUBLE, last_seen DOUBLE, cnt INT NOT NULL DEFAULT 0,
            PRIMARY KEY (username, dev))""")
        cur.execute("""CREATE TABLE IF NOT EXISTS sessions (
            token VARCHAR(255) PRIMARY KEY, username VARCHAR(255),
            created DOUBLE, last_seen DOUBLE, ua TEXT)""")
        # [EKLENTI SURUM] GX, sundugu eklentinin EN GUNCEL damgasini ("surum·hash") merkeze yazar;
        # panel admin bunu okuyup kullanicilarin ext_version'u ile karsilastirir (guncel/eski rozeti).
        # Panel x-word/ dosyalarina sahip degil -> damgayi tek bilen GX. Tabloyu burada OLUSTUR;
        # satiri YAZMA: bu fonksiyon import sirasinda (_auth_db_init, ~satir 940) EKLENTI_SURUMU
        # TANIMLANMADAN once calisir -> damga o an bos olurdu. Yazma, damga tanimli iken
        # _ext_latest_merkeze_yaz() ile yapilir (EKLENTI_SURUMU tanimindan hemen sonra).
        cur.execute("CREATE TABLE IF NOT EXISTS app_meta (k VARCHAR(64) PRIMARY KEY, v TEXT)")
        # [KILIT-ASILMA FIX] DDL'ler bitti -> kalici auth baglantisinin lock_wait_timeout'unu ESKI degerine al
        # (normal sorgular kisa timeout'tan etkilenmesin). Okunamadiysa/hata olursa dokunma.
        if _eski_lwt is not None:
            try:
                cur.execute("SET SESSION lock_wait_timeout = " + str(int(_eski_lwt)))
            except Exception:
                pass
    raw.commit()


def _mysql_baglan():
    import pymysql
    _kw = dict(
        host=GX_MYSQL_HOST, port=GX_MYSQL_PORT, user=GX_MYSQL_USER,
        password=GX_MYSQL_PASSWORD, database=GX_MYSQL_DB, charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor, autocommit=False,
        connect_timeout=5)   # [COLD-START] boot'ta MySQL bir an erisilemezse worker'i 10sn+ asma; hizli-basarisiz
    try:
        raw = pymysql.connect(**_kw)
    except Exception:
        # MySQL 8 caching_sha2_password + TLS'siz + cache-miss -> parola RSA ile sifrelenir
        # (cryptography gerekir; bazi surumlerde "Encryption/decryption failed" patlar). TLS ile
        # (dogrulamasiz) baglaninca parola sifreli kanaldan duz gider, RSA/cryptography gerekmez.
        import ssl as _ssl
        _ctx = _ssl.create_default_context()
        _ctx.check_hostname = False
        _ctx.verify_mode = _ssl.CERT_NONE
        raw = pymysql.connect(ssl=_ctx, **_kw)
    # [CANLI OKUMA] REPEATABLE READ (MySQL varsayilani) + uzun omurlu paylasik baglanti = donmus
    # snapshot: panelin commit'ledigi izin/kilit degisiklikleri GX'te ancak bir sonraki yerel
    # commit'ten sonra gorunurdu. READ COMMITTED -> her SELECT en son commit'li veriyi gorur ->
    # 5d canli izin/kilit zorlamasi aninda calisir. Yazma deseni aynen kalir.
    with raw.cursor() as _c:
        _c.execute("SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED")
    raw.commit()
    try:
        _merkezi_sema_garanti(raw)
    except Exception as _se:
        # [DAYANIKLILIK] Sema garanti tumuyle patlasa bile baglanti donsun -> app ayakta kalir (public rotalar calisir).
        print("[goruntux] merkezi sema garanti HATASI (atlandi, app ayakta): %s" % _se, flush=True)
    print("[goruntux] MERKEZI DB aktif: MySQL %s:%s/%s" % (GX_MYSQL_HOST, GX_MYSQL_PORT, GX_MYSQL_DB), flush=True)
    return _MyConn(raw)


def _sifre_dogrula(saklanan, parola):
    """Merkezi DB'de hash'ler KARISIK: werkzeug (pbkdf2/scrypt) veya bcrypt ($2, eski CY).
    Ikisini de dogrular. Yeni/degisen parolalar werkzeug uretir (generate_password_hash)."""
    h = saklanan or ""
    if not h:
        return False
    try:
        if h[:4] in ("$2a$", "$2b$", "$2y$"):
            import bcrypt
            return bcrypt.checkpw(parola.encode("utf-8"), h.encode("utf-8"))
        return check_password_hash(h, parola)
    except Exception:
        return False


def _auth_db():
    global _AUTH_DB
    if _AUTH_DB is None:
        if GX_MERKEZI_DB:
            _AUTH_DB = _mysql_baglan()
            return _AUTH_DB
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
        if GX_MERKEZI_DB:
            _auth_db()   # baglanirken _merkezi_sema_garanti kolonlari/tablolari idempotent olusturur
            return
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
        # [GUVENLIK SORUSU] sec_q = soru (duz metin), sec_a_hash = cevap (pbkdf2 hash; acik metin YOK).
        # [KESTIRME ANAHTARI] xvid_key = kisisel iOS-kestirme anahtari (opak token); xvid_enabled = admin'in
        # ayri 'Kestirme' ac/kapat bayragi (Video Indirme izninden BAGIMSIZ; varsayilan KAPALI -> admin acar).
        for _es_tanim in ("ext_version TEXT", "ext_seen REAL", "sec_q TEXT", "sec_a_hash TEXT", "xvid_key TEXT", "xvid_enabled INTEGER DEFAULT 0", "approved INTEGER DEFAULT 1", "p_gx INTEGER DEFAULT 1", "p_gx_linkrapor INTEGER DEFAULT 0", "xvid_dev_limit INTEGER DEFAULT 1", "kvkk_onay INTEGER DEFAULT 0", "kvkk_kapsam TEXT"):
            try:
                db.execute("ALTER TABLE users ADD COLUMN " + _es_tanim)
            except Exception:
                pass
        # [KESTIRME CIHAZ] Tek anahtar -> en cok 3 CIHAZ (kestirme 'dev' adini gonderir). Her (kullanici,dev)
        # ciftini say; admin kac cihaz kullanildigini gorur, yeni 4. cihaz reddedilir.
        db.execute("""CREATE TABLE IF NOT EXISTS xvid_devices(
            username TEXT, dev TEXT, first_seen REAL, last_seen REAL, cnt INTEGER DEFAULT 0,
            PRIMARY KEY(username, dev))""")
        db.commit()

def _row_locked(row):
    try:
        return bool(row["locked"])
    except Exception:
        return False

def _row_approved(row):
    # [ONAY] Yeni kayitlar approved=0 ile baslar (panel yerine "onay bekliyor" sayfasi); admin onaylayinca 1.
    # Eski DB satirlari / kolon yoksa -> True (onayli say; mevcut kullanicilar KILITLENMEZ). _row_locked'tan AYRI sistem.
    try:
        v = row["approved"]
        return True if v is None else bool(v)
    except Exception:
        return True

def _row_kvkk(row):
    # [KVKK] GX erisimi icin onay VERILMIS mi. Admin MUAF. Onay bir kez verilmis (kvkk_onay>0) yeter;
    # atanmis uygulama kumesine BAKILMAZ (yeni uygulama atanmasi re-onay tetiklemez). Metin surumunu PANEL
    # zorlar. kvkk_onay=0 -> onaysiz say -> panele yonlendir (orada onay modali).
    try:
        if bool(row["is_admin"]):
            return True
    except Exception:
        pass
    return bool(_row_val(row, "kvkk_onay", 0))

def _auth_ad_gecerli(u):
    # [CASE-DUYARLI] Kullanici adlari YALNIZ kucuk harf; girdiyi kucuge CEVIRMEYIZ -> buyuk harf iceren
    # ad artik GECERSIZ. (Giris zaten panelde; bu yardimci burada SSO sub + admin hedefi icin kullanilir,
    # ikisi de kucuk-harf gelir. Panel ile ayni davranis.)
    u = (u or "").strip()
    return bool(re.fullmatch(r"[a-z0-9_.-]{3,32}", u)), u

def _row_val(row, key, default=None):
    # Eski DB satirlarinda yeni sutun (ext_version/ext_seen) olmayabilir -> guvenli oku.
    try:
        v = row[key]
        return default if v is None else v
    except Exception:
        return default

def _cok_program(row):
    """Kullanicinin portalda >=2 programi var mi (GörüntüX p_gx + Canlı Yayın p_cy + admin->Hesabını Bil).
    Pill'deki 'Panel' butonu YALNIZ bu True iken gosterilir (tek program -> panele donmek anlamsiz)."""
    if not row:
        return False
    adm = bool(row["is_admin"])
    n = 0
    if adm or _row_val(row, "p_gx", 1): n += 1   # GörüntüX
    if adm or _row_val(row, "p_cy", 0): n += 1   # Canlı Yayın
    if adm: n += 1                               # Hesabını Bil (admin)
    return n >= 2


def _auth_user_dict(row):
    if not row:
        return None
    return {
        "username": row["username"], "is_admin": bool(row["is_admin"]),
        "perms": {"extension": bool(row["p_ext"]), "download": bool(row["p_dl"]), "videox": bool(row["p_vx"]),
                  "goruntux": bool(_row_val(row, "p_gx", 1)),
                  "linkrapor": bool(_row_val(row, "p_gx_linkrapor", 0)) or bool(row["is_admin"])},  # [GX LINK RAPORU] panel profil-tarama Spotlight kapisi (admin daima; /me ile ayni mantik)
        # [ERISIM TALEBI] Bekleyen izin talepleri (req_* epoch>0). Panel yazar; GX OKUR -> eklenti izin modali
        # (widget.js) kabul/reddi ANINDA yansitir. Admin -> hepsi False (talep anlamsiz). Panel izin VERINCE req_'i
        # temizler -> kabulde perms.* true + req.* false. Dev SQLite'ta kolon yoksa _row_val 0 doner (sifir risk).
        "req": ({"ext": False, "download": False, "videox": False, "xvid": False} if row["is_admin"] else {
            "ext": bool(int(_row_val(row, "req_ext", 0) or 0)),
            "download": bool(int(_row_val(row, "req_download", 0) or 0)),
            "videox": bool(int(_row_val(row, "req_videox", 0) or 0)),
            "xvid": bool(int(_row_val(row, "req_xvid", 0) or 0)),
        }),
        "cokProgram": _cok_program(row),   # [PANEL BUTONU] pill: >=2 program -> panel.rgmedya.tr kisayolu
        "locked": _row_locked(row),
        "approved": _row_approved(row),   # [ONAY] admin listesi: yeni kayit onay bekliyor mu
        "ext_version": _row_val(row, "ext_version", ""),
        "ext_seen": _row_val(row, "ext_seen", None),
        "xvid_enabled": bool(_row_val(row, "xvid_enabled", 0)),   # [KESTIRME] admin ac/kapat bayragi
        "has_xvid_key": bool(_row_val(row, "xvid_key", "")),      # kullanici anahtar uretmis mi
        "created": row["created"], "last_seen": row["last_seen"],
    }

def _auth_get_user(username):
    # [CASE-DUYARLI] MySQL ..._ci collation buyuk/kucuk harfi yutar; SQL eslesmesine guvenme,
    # saklanan adi birebir karsilastir. (Adlar daima kucuk-harf saklanir; panel ile ayni.)
    with _AUTH_LOCK:
        r = _auth_db().execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
    if r is not None and r["username"] != username:
        return None
    return r

def _auth_create_user(username, password, is_admin=False, perms=(0, 0, 0), approved=True):
    # [ONAY] approved=True varsayilan (admin bootstrap + eski cagri siteleri guvenli). Yeni KAYIT (register)
    # approved=False gecer -> kullanici "onay bekliyor" sayfasi gorur; admin onaylayana dek panele giremez.
    now = time.time()
    with _AUTH_LOCK:
        _auth_db().execute(
            "INSERT INTO users(username,pass_hash,is_admin,p_ext,p_dl,p_vx,created,last_seen,approved) VALUES(?,?,?,?,?,?,?,?,?)",
            (username, generate_password_hash(password), 1 if is_admin else 0, perms[0], perms[1], perms[2], now, now, 1 if approved else 0))
        _auth_db().commit()

def _auth_set_password(username, new_password):
    # Kullanici kendi parolasini degistirir (self-service). Oturumlar DUSMEZ (ayni tarayici acik kalir).
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET pass_hash=? WHERE username=?", (generate_password_hash(new_password), username))
        _auth_db().commit()

def _auth_norm_cevap(a):
    # [GUVENLIK SORUSU] Cevap normalize: bas/son bosluk at, kucuk harf, ic bosluklari tek bosluga sadelestir.
    # Boylece "Mavi " == "mavi" == "  MAVI". Turkce-i duyarliligi bilincli olarak basit tutuldu.
    return " ".join(str(a or "").strip().lower().split())

def _auth_set_security(username, soru, cevap):
    # [GUVENLIK SORUSU] Soru (duz metin, <=200) + cevap (pbkdf2 hash; acik metin saklanmaz). Cevap bossa hash bos.
    soru = str(soru or "").strip()[:200]
    cv = _auth_norm_cevap(cevap)
    h = generate_password_hash(cv) if cv else ""
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET sec_q=?, sec_a_hash=? WHERE username=?", (soru, h, username))
        _auth_db().commit()

def _auth_get_security_q(username):
    r = _auth_get_user(username)
    if not r:
        return ""
    return _row_val(r, "sec_q", "") or ""

def _auth_verify_security(username, cevap):
    r = _auth_get_user(username)
    if not r:
        return False
    h = _row_val(r, "sec_a_hash", "") or ""
    if not h:
        return False
    try:
        return _sifre_dogrula(h, _auth_norm_cevap(cevap))   # werkzeug + bcrypt (merkezi DB karisik hash)
    except Exception:
        return False

def _auth_get_xvid_key(username):
    # [KESTIRME ANAHTARI] Kullanicinin kisisel iOS-kestirme (video indirme) anahtari; yoksa "".
    r = _auth_get_user(username)
    if not r:
        return ""
    return _row_val(r, "xvid_key", "") or ""

def _auth_set_xvid_key(username):
    # [KESTIRME ANAHTARI] Yeni rastgele anahtar uret + sakla (eskisini aninda gecersiz kilar). Opak, URL-guvenli.
    # Yenileme kayitli CIHAZLARI da sifirlar (temiz sayfa: cihazlar yeni anahtarla tekrar kaydolur).
    key = secrets.token_urlsafe(24)
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET xvid_key=? WHERE username=?", (key, username))
        _auth_db().execute("DELETE FROM xvid_devices WHERE username=?", (username,))
        _auth_db().commit()
    return key

def _auth_clear_xvid_key(username):
    # [KESTIRME ANAHTARI] Anahtari sil + kayitli cihazlari temizle -> o kullanicinin kestirmesi calismaz olur.
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET xvid_key='' WHERE username=?", (username,))
        _auth_db().execute("DELETE FROM xvid_devices WHERE username=?", (username,))
        _auth_db().commit()

def _auth_user_by_xvid_key(key):
    # [KESTIRME ANAHTARI] Anahtardan kullaniciyi coz (x-video uc dogrulamasi). Bos/kisa anahtar ASLA eslesmez
    # (bos xvid_key'li satirlari yanlislikla acmamak icin >=16 kati; secrets token ~32 karakter).
    key = (key or "").strip()
    if len(key) < 16:
        return None
    with _AUTH_LOCK:
        return _auth_db().execute("SELECT * FROM users WHERE xvid_key=?", (key,)).fetchone()

def _auth_set_xvid_enabled(username, enabled):
    # [KESTIRME ANAHTARI] Admin 'Kestirme' ac/kapat (Video Indirme izninden bagimsiz). Kapali -> anahtar calismaz.
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET xvid_enabled=? WHERE username=?", (1 if enabled else 0, username))
        _auth_db().commit()

_XVID_CIHAZ_LIMIT = 1   # [KESTIRME CIHAZ] VARSAYILAN cihaz limiti (per-user users.xvid_dev_limit yoksa fallback). Admin panelden kullanici basina degistirir.

def _xvid_limit_from_row(row):
    # [KESTIRME CIHAZ] Kullanici basina cihaz limiti (users.xvid_dev_limit); yok/NULL -> _XVID_CIHAZ_LIMIT. 1..99.
    # Admin -> cihaz limiti yok (daima acik, cok cihaz serbest).
    try:
        if row is not None and _row_val(row, "is_admin", 0):
            return 999
        v = _row_val(row, "xvid_dev_limit", None)
        return _XVID_CIHAZ_LIMIT if v is None else min(99, max(1, int(v)))
    except Exception:
        return _XVID_CIHAZ_LIMIT

def _xvid_norm_dev(dev):
    # [KESTIRME CIHAZ] Cihaz adini sadelestir (bas/son bosluk, ic bosluk tekle, <=60). Bos -> "(bilinmeyen)".
    d = " ".join(str(dev or "").strip().split())[:60]
    return d or "(bilinmeyen)"

def _xvid_device_count(username):
    with _AUTH_LOCK:
        r = _auth_db().execute("SELECT COUNT(*) AS n FROM xvid_devices WHERE username=?", (username,)).fetchone()
    return (r["n"] if r else 0) or 0

def _xvid_device_list(username):
    with _AUTH_LOCK:
        rows = _auth_db().execute(
            "SELECT dev,last_seen,cnt FROM xvid_devices WHERE username=? ORDER BY last_seen DESC", (username,)).fetchall()
    return [{"dev": r["dev"], "last_seen": r["last_seen"], "cnt": r["cnt"]} for r in rows]

def _xvid_reset_devices(username):
    # [KESTIRME CIHAZ] Admin bir kullanicinin kayitli cihazlarini sifirlar (slot'lari serbest birakir).
    with _AUTH_LOCK:
        _auth_db().execute("DELETE FROM xvid_devices WHERE username=?", (username,))
        _auth_db().commit()

def _xvid_remove_device(username, dev):
    # [KESTIRME CIHAZ] Kullanici KENDI tek bir kayitli cihazini kaldirir (o slot serbest kalir).
    dev = _xvid_norm_dev(dev)
    with _AUTH_LOCK:
        _auth_db().execute("DELETE FROM xvid_devices WHERE username=? AND dev=?", (username, dev))
        _auth_db().commit()

def _xvid_touch_device(username, dev):
    # [KESTIRME CIHAZ] Cihazi kaydet/guncelle + limit uygula. Donus: (izin_var_mi, guncel_cihaz_sayisi).
    # Bilinen cihaz -> daima izin (last_seen tazele). Yeni cihaz -> limit dolmussa RED, degilse ekle.
    now = time.time()
    dev = _xvid_norm_dev(dev)
    with _AUTH_LOCK:
        db = _auth_db()
        row = db.execute("SELECT 1 FROM xvid_devices WHERE username=? AND dev=?", (username, dev)).fetchone()
        if row:
            db.execute("UPDATE xvid_devices SET last_seen=?, cnt=cnt+1 WHERE username=? AND dev=?", (now, username, dev))
            db.commit()
            n = db.execute("SELECT COUNT(*) AS n FROM xvid_devices WHERE username=?", (username,)).fetchone()["n"]
            return True, n
        n = db.execute("SELECT COUNT(*) AS n FROM xvid_devices WHERE username=?", (username,)).fetchone()["n"]
        lim = _XVID_CIHAZ_LIMIT
        try:
            lr = db.execute("SELECT xvid_dev_limit AS lim, is_admin AS adm FROM users WHERE username=?", (username,)).fetchone()
            if lr is not None:
                if lr["adm"]:
                    lim = 999   # admin -> cihaz limiti yok
                elif lr["lim"] is not None:
                    lim = min(99, max(1, int(lr["lim"])))
        except Exception:
            lim = _XVID_CIHAZ_LIMIT
        if n >= lim:
            return False, n
        db.execute("INSERT INTO xvid_devices(username,dev,first_seen,last_seen,cnt) VALUES(?,?,?,?,1)", (username, dev, now, now))
        db.commit()
        return True, n + 1

def _auth_verify(username, password):
    # NOT: kilit kontrolu BURADA YOK -> kilitli hesap giris YAPABILIR (parolasi dogruysa). Panel erisimi
    # before_request gate'inde kilit sayfasiyla engellenir; API uclari 403 doner. [KILIT yeni davranis]
    r = _auth_get_user(username)
    if not r:
        return False
    try:
        return _sifre_dogrula(r["pass_hash"], password)   # werkzeug + bcrypt (merkezi DB karisik hash)
    except Exception:
        return False

def _auth_touch(username):
    try:
        with _AUTH_LOCK:
            _auth_db().execute("UPDATE users SET last_seen=? WHERE username=?", (time.time(), username))
            _auth_db().commit()
    except Exception:
        pass

def _auth_set_ext_version(username, version, present=True):
    # Panel, kullanicinin KULLANDIGI eklenti surumunu (data-gx-version "surum·hash") bildirir -> admin gorur.
    # present=False -> eklenti KALDIRILDI/kapandi (panel heartbeat bayatladi): surumu TEMIZLE ama ext_seen'i
    # (son gorulme ani) KORU -> admin "yok" / "cevrimdisi (son: X)" gosterir.
    v = (version or "").strip()[:80]
    try:
        with _AUTH_LOCK:
            if present:
                _auth_db().execute("UPDATE users SET ext_version=?, ext_seen=? WHERE username=?", (v, time.time(), username))
            else:
                _auth_db().execute("UPDATE users SET ext_version='' WHERE username=?", (username,))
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
    out = []
    for r in rows:
        d = _auth_user_dict(r)
        # [KESTIRME CIHAZ] admin: kac cihazda kullaniliyor + cihaz listesi (ad/son-gorulme/sayi)
        d["xvid_dev_count"] = _xvid_device_count(r["username"])
        d["xvid_dev_limit"] = _xvid_limit_from_row(r)
        d["xvid_devices"] = _xvid_device_list(r["username"])
        out.append(d)
    return out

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

def _auth_set_approved(username, approved):
    # [ONAY] Yeni uyeyi admin onaylar (approved 0->1) veya onayi geri alir. OTURUM SILME: kullanici girisli
    # kalir; "onay bekliyor" sayfasi ~4sn /api/auth/me yoklar, approved=1 olunca reload -> panele doner.
    # Kill-switch kilidinden (locked) AYRI, bagimsiz sistem.
    with _AUTH_LOCK:
        _auth_db().execute("UPDATE users SET approved=? WHERE username=?", (1 if approved else 0, username))
        _auth_db().commit()

def _auth_new_session(username, ua=""):
    tok = secrets.token_urlsafe(32)
    now = time.time()
    with _AUTH_LOCK:
        _auth_db().execute("INSERT INTO sessions(token,username,created,last_seen,ua) VALUES(?,?,?,?,?)",
            (tok, username, now, now, (ua or "")[:200]))
        # [TEK CIHAZ] Her kullanici yalnizca TEK cihazda oturum acabilir (SON GIRIS KAZANIR): yeni oturum
        # acilinca ayni kullanicinin DIGER tum oturumlari dusurulur -> eski cihaz ~4sn'de /api/auth/me
        # loggedIn:false gorur, /login'e doner. rgurler (admin) HARIC -> coklu cihaz serbest (kullanici karari).
        if username != GX_ADMIN_KULLANICI:
            _auth_db().execute("DELETE FROM sessions WHERE username=? AND token!=?", (username, tok))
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

def _auth_delete_all_sessions(username):
    # [GUVENLIK SORUSU] Parola 'sifremi unuttum' ile sifirlaninca o kullanicinin TUM acik oturumlarini dusur
    # (ele gecirilmis oturum varsa kesilir; mesru kullanici yeni parolayla tekrar girer).
    try:
        with _AUTH_LOCK:
            _auth_db().execute("DELETE FROM sessions WHERE username=?", (username,))
            _auth_db().commit()
    except Exception:
        pass

# [GUVENLIK SORUSU] 'forgot/reset' brute-force korumasi: kullanici basina son basarisiz denemeler (bellek-ici; -w1).
_FORGOT_DENEME = {}
_FORGOT_LIMIT = 5
_FORGOT_PENCERE = 900.0   # 15 dk

def _forgot_rate_limited(username):
    now = time.time()
    with _AUTH_LOCK:
        lst = [t for t in _FORGOT_DENEME.get(username, []) if now - t < _FORGOT_PENCERE]
        _FORGOT_DENEME[username] = lst
        return len(lst) >= _FORGOT_LIMIT

def _forgot_rate_register(username):
    with _AUTH_LOCK:
        _FORGOT_DENEME.setdefault(username, []).append(time.time())

def _forgot_rate_clear(username):
    with _AUTH_LOCK:
        _FORGOT_DENEME.pop(username, None)

def _sso_user_coz():
    # [SSO] Panel'in sso_session JWT cerezini (paylasilan SSO_SECRET imzasi) dogrula -> 'sub' (kullanici adi) coz ->
    # yerel GoruntuX kullanicisini dondur; YOKSA otomatik olustur (approved=1, izinler default-deny). Yalniz
    # GX_SSO_KABUL + secret + PyJWT varken calisir; aksi halde None (cagiran eski davranisa doner).
    if _sso_jwt is None or not GX_SSO_SECRET:
        return None
    try:
        raw = request.cookies.get(GX_SSO_COOKIE)
    except Exception:
        raw = None
    if not raw:
        return None
    try:
        claims = _sso_jwt.decode(raw, GX_SSO_SECRET, algorithms=["HS256"])
    except Exception:
        return None   # imza/suresi gecersiz -> kabul etme
    _, u = _auth_ad_gecerli(claims.get("sub"))
    if not u:
        return None
    r = _auth_get_user(u)
    if r is None:
        # Panel'de onaylanmis kullanici GoruntuX'e ILK gelis -> yerel profil otomatik olustur (default-deny izinler;
        # rgurler gelirse admin). Parola rastgele (SSO ile girildigi icin yerel parola hic kullanilmaz).
        try:
            _auth_create_user(u, secrets.token_urlsafe(24), is_admin=(u == GX_ADMIN_KULLANICI), perms=(0, 0, 0), approved=True)
        except Exception:
            pass
        r = _auth_get_user(u)
    return r

def _auth_current():
    # Istek cerezinden gecerli kullaniciyi (sqlite Row) cozer; yoksa None.
    try:
        tok = request.cookies.get(GX_COOKIE_AD)
    except Exception:
        tok = None
    u = _auth_session_user(tok)
    if u is not None:
        return u
    # [SSO] gx_session yoksa panel'in sso_session cerezini DENE (yalniz bayrak acikken; varsayilan KAPALI = eski davranis).
    if GX_SSO_KABUL:
        return _sso_user_coz()
    return None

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
    # [SSO TEK-CIKIS] Panelin .rgmedya.tr sso_session cerezini de dusur -> cikinca SSO ile
    # OTOMATIK TEKRAR GIRILMESIN (yoksa logout gorunur etkisiz kalir). Panel ile ayni attribute'lar
    # (domain=SSO_DOMAIN, path=/). Cerez yoksa no-op (zararsiz).
    try:
        sec = _auth_secure_req()
        kw = dict(max_age=0, httponly=True, secure=sec, samesite=("None" if sec else "Lax"), path="/")
        if GX_SSO_DOMAIN:
            kw["domain"] = GX_SSO_DOMAIN
        resp.set_cookie(GX_SSO_COOKIE, "", **kw)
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
# x-video (token), gizlilik, teshis LOG YAZMA (panel authsiz loglar), statik asset'ler.
# ⚠ /teshis sayfasi + /api/teshis/data + /clear PUBLIC DEGIL -> _auth_gate'te YALNIZ ADMIN.
_AUTH_PUBLIC_TAM = {
    "/login", "/api/auth/login", "/api/auth/register", "/api/auth/me", "/api/auth/exists", "/api/auth/logout",
    "/api/auth/forgot/question", "/api/auth/forgot/reset",   # [GUVENLIK SORUSU] sifre kurtarma (public; security-set OTURUMLU -> public DEGIL)
    "/api/x-video", "/gizlilik",
    "/api/extension/latest_version",   # [CY] eklenti son surumu — public+CORS; CY (capraz-origin) 3-durum gostergesi okur
    "/api/teshis/log",   # YALNIZ log YAZMA public; /teshis + data/clear admin-only (_auth_gate)
    "/api/teshis/dom-signal",   # [X-DOM KANARYA] eklenti X sayfasindan yollar (oturumsuz olabilir); okuma /data admin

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
    # [TEK GIRIS] GX kendi login sayfasi emekli -> kimliksiz her istek panel.rgmedya.tr/login'e.
    rr = Response(status=302)
    rr.headers["Location"] = GX_PANEL_LOGIN_URL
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
    # [SSO] Birlesik yonetim panel.rgmedya.tr/admin'e TASINDI -> GX /admin + /api/admin/* SISTEM DISI.
    # /admin sayfasi -> panele 302 yonlendir; /api/admin/* -> 410 Gone (artik GX'te yonetim yok).
    if p == "/admin" or p.startswith("/api/admin/"):
        if p == "/admin":
            rr = Response(status=302)
            rr.headers["Location"] = GX_PANEL_ADMIN_URL
            return rr
        return jsonify({"error": "Yonetim paneli panel.rgmedya.tr/admin'e tasindi.", "moved": True}), 410
    # [TESHIS] /teshis + data/clear = YALNIZ ADMIN (ayri TESHIS_SIFRE kaldirildi; asil auth korur).
    #   /api/teshis/log YUKARIDA public (panel authsiz loglar). Admin kapisi genel akistan ONCE.
    if p == "/teshis" or p == "/api/teshis/data" or p == "/api/teshis/clear":
        _tu = _auth_current()
        if not _tu:
            if p.startswith("/api/"):
                return jsonify({"error": "giris gerekli", "loggedIn": False}), 401
            return _auth_login_redirect()
        if not _tu["is_admin"]:
            if p.startswith("/api/"):
                return jsonify({"error": "yalniz yonetici", "admin_only": True, "loggedIn": True}), 403
            rr = Response(status=302); rr.headers["Location"] = GX_PANEL_URL; return rr
        return None   # admin -> gec (kilit/onay/kvkk admin'de zaten muaf)
    try:
        user = _auth_current()
    except Exception as _ac_e:
        # [SOĞUK-BAŞLANGIÇ] MySQL ısınmadan _auth_current() patlarsa -> eskiden kapıdan kaçıp Flask 500
        # HTML dönerdi; status poll '<!doctype' görürdü. Bayrak GX_SOGUK_503 (varsayılan ON): /api/ ->
        # JSON 503 {warming} (poll sessizce tekrar dener), sayfa -> oto-yenilenen "ısınıyor". OFF -> eski 500.
        if GX_SOGUK_503:
            try:
                print(f"[auth] cold-start warming (_auth_current): {_ac_e}", flush=True)
            except Exception:
                pass
            if p.startswith("/api/"):
                return jsonify({"error": "sunucu isiniyor", "warming": True}), 503
            return Response(_SOGUK_HTML, status=503, mimetype="text/html", headers={"Retry-After": "3"})
        raise
    if user:
        # [KILIT] Kilitli hesap girisli kalir ama GX'e GIREMEZ. TEK kilit ekrani PANELDE (A logolu):
        # sayfa istegi -> panel koku (panel.rgmedya.tr/) 302; API istegi -> 403. Kilit her istekte canli okunur.
        if _row_locked(user):
            if p.startswith("/api/"):
                return jsonify({"error": "Hesabınız kilitli.", "locked": True, "loggedIn": True}), 403
            rr = Response(status=302); rr.headers["Location"] = GX_PANEL_URL; return rr
        # [ONAY] Yeni kayit (approved=0) + admin DEGIL -> onay-bekliyor ekrani da PANELDE: sayfa istegi
        # -> panel koku 302; API istegi -> 403. Admin muaf. Admin onaylayinca istemci yoklamasi panele atar.
        if not user["is_admin"] and not _row_approved(user):
            if p.startswith("/api/"):
                return jsonify({"error": "Hesabınız onay bekliyor.", "pending": True, "loggedIn": True}), 403
            rr = Response(status=302); rr.headers["Location"] = GX_PANEL_URL; return rr
        # [GX ERISIM] p_gx=0 -> GörüntüX kullanma izni admin'ce kapatilmis. Bu UYGULAMA-DUZEYI izin reddi
        # (hesap kilidi/onayindan AYRI): panele atmaz, GX icinde GörüntüX logolu erisim-yok gosterir.
        # Alt-izinler (eklenti/indirme/videox) korunur; p_gx tek ANA anahtar. API -> 403. Admin muaf.
        # KVKK'dan ONCE: GX'i olmayana GX onayi sordurmayiz (panele bounce yerine dogru "erisim yok").
        if not user["is_admin"] and not _row_val(user, "p_gx", 1):
            if p.startswith("/api/"):
                return jsonify({"error": "GörüntüX erişiminiz kapalı.", "no_gx": True, "loggedIn": True}), 403
            return Response(_erisim_yok_sayfa(
                "GörüntüX erişiminiz yok",
                "Bu hesabın GörüntüX kullanma izni şu an kapalı.<br>Erişim için yöneticinize başvurun.",
                "Erişim yok", "goruntux", talep_app="gx"))
        # [KVKK] Buraya ulasan kullanicinin GX erisimi VAR. Onay kapsaminda "gx" yoksa (surum/uygulama kapsami
        # panelde kontrol; GX yalniz "gx" uyeligine bakar) -> onay ekrani da PANELDE: sayfa istegi -> panel
        # koku 302 (portal onay modali cikar); API istegi -> 403. Admin muaf (_row_kvkk icinde). Onaylayinca ayni oturum.
        if not _row_kvkk(user):
            if p.startswith("/api/"):
                return jsonify({"error": "Gizlilik onayı gerekli.", "kvkk": True, "loggedIn": True}), 403
            rr = Response(status=302); rr.headers["Location"] = GX_PANEL_URL; return rr
        return None
    # Oturum yok:
    if p.startswith("/api/"):
        return jsonify({"error": "giris gerekli", "loggedIn": False}), 401
    return _auth_login_redirect()

def _auth_bootstrap_calis():
    try:
        _auth_db_init()
        _auth_bootstrap_admin()
    except Exception as _auth_e:
        print(f"[auth] baslatma hatasi: {_auth_e}", flush=True)

if GX_MERKEZI_DB:
    # [COLD-START] Merkezi MySQL'e baglanti + sema garanti + admin bootstrap import sirasinda
    # yapilinca gunicorn worker'i HAZIR olana dek (ilk istek dahil) bloke oluyordu -> rebuild
    # sonrasi ilk yukleme cok gec aciliyordu. Arka-plan thread'ine al: worker ANINDA hazir
    # (public rotalar -- /, /login->panel, static, /gizlilik -- hemen servis edilir), DB arkada
    # isinir. _AUTH_LOCK (RLock) TUM _auth_db() cagrilarini sardigindan baglanti lock altinda
    # tam BIR kez olur -> yaris yok; warm bitmeden gelen ilk DB-bagimli istek yalnizca kisa sure
    # (lock + connect_timeout=5) bekler. DB o an erisilemezse her istek tekrar dener (self-heal).
    threading.Thread(target=_auth_bootstrap_calis, name="gx-db-warm", daemon=True).start()
else:
    # Yerel SQLite: ani/dosya-tabanli -> import sirasinda bitir (eski davranis BIREBIR).
    _auth_bootstrap_calis()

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








# ----------------- PLATFORM TESPITI (Faz FB-1) -----------------
# Platform HICBIR YERDE saklanmaz; her seferinde linkten turetilir. Kural UCLU:
# 'x' | 'ig' | 'fb'. BILINMEYEN -> 'x' (bugunku davranis KORUNUR).
# JS ikizleri: XPlat.platform() (/x-platform.js) ve xPlatformOf() (background.js).
# UCUNU BIRDEN degistir; ayrisirlarsa gruplama/anahtar/goruntu eslesmesi bozulur.





    # NOT: varsayilan 'x' oldugu icin TANINMAYAN her link sessizce X sayilir. TikTok
    # eklenmeden once bir tiktok linki X basligi altinda rapora giriyordu — FB'de de
    # ayni tuzak vardi. Yeni platform eklerken bu dal MUTLAKA once yazilmali.


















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


def _ext_latest_merkeze_yaz():
    """EKLENTI_SURUMU damgasini merkezi app_meta'ya yazar -> panel admin 'guncel/eski' rozeti.
    AYRI adim cunku _merkezi_sema_garanti import sirasinda (_auth_db_init, ~satir 940) bu global
    TANIMLANMADAN once calisir. Burada, damga tanimliyken, idempotent yazariz. Merkezi DB kapaliysa
    veya damga bossa no-op. _auth_db() import'ta zaten baglandi -> ayni cache'li baglantiyi kullanir."""
    if not GX_MERKEZI_DB or not EKLENTI_SURUMU:
        return
    try:
        with _AUTH_LOCK:
            db = _auth_db()
            db.execute("INSERT INTO app_meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)",
                       ("ext_latest_version", EKLENTI_SURUMU))
            db.commit()
        print("[eklenti_surum] merkeze yazildi: ext_latest_version=" + EKLENTI_SURUMU, flush=True)
    except Exception as e:
        print(f"[eklenti_surum] app_meta'ya yazilamadi: {e}", flush=True)


try:
    _ext_latest_merkeze_yaz()
except Exception as _exv_e:
    print(f"[eklenti_surum] yazma adimi hatasi: {_exv_e}", flush=True)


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
                "VideoX'i kullanma yetkiniz bulunmuyor. Aşağıdaki butonla yöneticinizden erişim isteyebilirsiniz.",
                "Erişim izni yok", "videox", "videox"
            ), mimetype="text/html", status=403)
    return _main_page(True)

@app.route('/videox-transform.js', methods=['GET'])
def videox_transform_js():
    return _js_yanit(VIDEOX_TRANSFORM_JS)


# ======================= PDF WEBSHOT (Chrome'da acik web PDF'i yakala) =======================
# Chrome PDF goruntuleyiciye enjekte EDILEMEZ -> background fetch (host izni) + bytes'i panele yollar;
# panelde pdf.js (self-host /pdfjs) render eder, kullanici SAYFA secip KIRPAR -> GX_PDF_EKLE postMessage ->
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

# ===================== DURUM SAYFALARI (kilit / onay / erisim-yok; ham sunulur) =====================
# [TEK GIRIS] GX /login + /ayarlar + /admin EMEKLI -> hepsi panele 302 yonlenir;
# LOGIN_PAGE / ADMIN_PAGE / AYARLAR_PAGE asset'leri kaldirildi (olu koddu).

# [KILIT/ONAY] GX kendi kilitli/onay-bekliyor sayfasini GOSTERMEZ: bu hesap-seviyesi durumlar artik
# PANELDE (gate kilitli/onay -> panel koku 302). locked.html + beklemede.html kaldirildi.

# ===================== ERISIM YOK (yetkisiz) sayfasi =====================
# Ince-kart "erisim izniniz yok" sayfasi (GörüntüX logolu) + "GörüntüX'e dön" butonu (-> /). Bu UYGULAMA-izni
# durumu GX'te kalir. Kullanimlar: (1) videox izni olmayan kullanici /videox'u acinca, (2) admin olmayan kullanici /admin'e.
# Mobil-scroll guvenli: html,body{height:100%} YOK (login'deki hayalet-scroll'un ayni koku); govde min-height:100dvh.
_ERISIM_YOK_SABLON = _asset_oku("pages/erisim-yok.html")

def _erisim_yok_sayfa(baslik, aciklama, badge="Erişim yok", perm_key="", talep_app=""):
    # perm_key: sayfanin CANLI yoklayacagi izin ("goruntux"/"videox"). Admin izni geri acinca sayfa
    # kendi kendine reload eder. Bos -> poll yok (statik sayfa, eski davranis).
    # talep_app: "gx" -> "Yöneticiden talep et" butonu (panele caprazorigin POST /api/auth/talep).
    #   Bos -> buton yok (orn. VideoX reddi; o izin ayri yonetilir).
    h = _ERISIM_YOK_SABLON
    h = h.replace("__BADGE__", badge)
    h = h.replace("__BASLIK__", baslik)
    h = h.replace("__ACIKLAMA__", aciklama)
    h = h.replace("__POLL_PERM__", perm_key)
    if talep_app:
        talep_html = (
            '<button type="button" class="durum-btn talep-btn" data-app="' + talep_app + '" onclick="_talepEt(this)">'
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
            'stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>'
            '<path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>Yöneticiden talep et</button>'
        )
    else:
        talep_html = ""
    h = h.replace("__TALEP__", talep_html)
    # [PANELE DÖN] Buton MERKEZI PORTALA (?hub=1) doner -> panel koku tek-erisimli kullaniyi otomatik
    # erisebildigi uygulamaya atar; ?hub=1 bunu ATLAR, portal/hub gorunur (atanmamis uygulamalar silik kart).
    # __PANEL_HUB__ = buton href'i; __PANEL_URL__ = talep-JS'inin API tabani (kök; ?hub=1 KOYULMAZ).
    h = h.replace("__PANEL_HUB__", GX_PANEL_URL.rstrip("/") + "/?hub=1")
    h = h.replace("__PANEL_URL__", GX_PANEL_URL)
    return h

@app.route('/login', methods=['GET'])
def login_page():
    # [TEK GIRIS] GX kendi login sayfasi EMEKLI -> panel.rgmedya.tr/login'e 302 (giris + sifre kurtarma panelde).
    rr = Response(status=302)
    rr.headers["Location"] = GX_PANEL_LOGIN_URL
    return rr

# [BIRLESIK YONETIM] GX /admin EMEKLI: before_request gate zaten "/admin" -> GX_PANEL_ADMIN_URL 302'ler
# (gate tek otorite). Eski admin_page rotasi + ADMIN_PAGE asset kaldirildi.

@app.route('/ayarlar', methods=['GET'])
def ayarlar_page():
    # [AYARLAR] Birlesik ayar sayfasi artik PANELDE (panel.rgmedya.tr/ayarlar): Guvenlik + Kestirme +
    # Kilavuz/Gizlilik hepsi orada (merkezi hesap). GX /ayarlar EMEKLI -> panele 302. Mevcut tum
    # gear/PWA baglantilari (location.href='/ayarlar') otomatik yonlenir. AYARLAR_PAGE artik olu kod
    # (tipki /admin -> GX_PANEL_ADMIN_URL gibi). Auth gate (before_request) /ayarlar'i zaten korur.
    rr = Response(status=302)
    rr.headers["Location"] = GX_PANEL_AYARLAR_URL
    return rr

# [TEK GIRIS] Yerel giris/kayit/kullanici-var uclari EMEKLI: tek kimlik = panel.rgmedya.tr (SSO cerezi).
# Yedek birakilmadi (kullanici karari). Hepsi 410 Gone + panele yonlendirme ipucu dondurur.
@app.route('/api/auth/register', methods=['POST'])
def api_auth_register():
    return jsonify({"ok": False, "error": "Kayıt artık panel.rgmedya.tr üzerinden.", "panel": GX_PANEL_LOGIN_URL}), 410

@app.route('/api/auth/login', methods=['POST'])
def api_auth_login():
    return jsonify({"ok": False, "error": "Giriş artık panel.rgmedya.tr üzerinden.", "panel": GX_PANEL_LOGIN_URL}), 410

@app.route('/api/auth/exists', methods=['GET'])
def api_auth_exists():
    return jsonify({"ok": False, "error": "Giriş artık panel.rgmedya.tr üzerinden.", "panel": GX_PANEL_LOGIN_URL}), 410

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
        "approved": _row_approved(r) or bool(r["is_admin"]),   # [ONAY] admin daima onayli; beklemede sayfasi approved->reload
        "kvkk_onay": _row_kvkk(r),   # [KVKK] onaysiz sayfa yoklamasi panele yonlendirir (admin daima onayli)
        "perms": {"extension": bool(r["p_ext"]), "download": bool(r["p_dl"]), "videox": bool(r["p_vx"]),
                  "goruntux": bool(_row_val(r, "p_gx", 1)) or bool(r["is_admin"]),  # [GX ERISIM] ANA izin (admin daima)
                  "linkrapor": bool(_row_val(r, "p_gx_linkrapor", 0)) or bool(r["is_admin"])},  # [GX LINK RAPORU] profil 'sadece linkler' raporu (default kapali; admin daima -> SW perms verbatim -> widget gizler/gosterir)
        # [ERISIM TALEBI] Bekleyen izin talepleri (req_* epoch>0). Eklenti (SW getAuthState -> widget izin modali)
        # OKUR -> kabul/reddi ANINDA yansitir. Admin -> hepsi False. Panel izin VERINCE req_'i temizler -> kabulde
        # perms.* true + req.* false; admin IPTAL -> req.* false (izin yok) -> modal "Yeniden iste". Dev SQLite'ta
        # kolon yoksa _row_val 0 (sifir risk). ⚠/me KENDI out dict'ini kurar (_auth_user_dict DEGIL) -> req BURAYA.
        "req": ({"ext": False, "download": False, "videox": False, "xvid": False} if bool(r["is_admin"]) else {
            "ext": bool(int(_row_val(r, "req_ext", 0) or 0)),
            "download": bool(int(_row_val(r, "req_download", 0) or 0)),
            "videox": bool(int(_row_val(r, "req_videox", 0) or 0)),
            "xvid": bool(int(_row_val(r, "req_xvid", 0) or 0)),
        }),
        "cokProgram": _cok_program(r),   # [PANEL BUTONU] pill canli: >=2 program -> panel kisayolu goster
        "sec_q": _row_val(r, "sec_q", "") or "",             # [GUVENLIK SORUSU] sahibine soru metni (duzenleme formu icin)
        "has_sec": bool(_row_val(r, "sec_a_hash", "")),       # cevap hash'i var mi (cevap ASLA donmez)
        "xvid_key": _row_val(r, "xvid_key", "") or "",        # [KESTIRME ANAHTARI] sahibine kendi anahtari (panelde goster/kopyala)
        "xvid_enabled": bool(_row_val(r, "xvid_enabled", 0)) or bool(r["is_admin"]),  # kestirme acik mi (admin daima)
        "xvid_dev_count": _xvid_device_count(r["username"]),  # kac cihazda kullaniliyor
        "xvid_dev_limit": _xvid_limit_from_row(r),
        "xvid_devices": _xvid_device_list(r["username"]),     # [KESTIRME CIHAZ] sahibine kendi cihaz listesi (modal: listele+sil)
    })
    # [X-DOM KANARYA] Admin'e X-DOM sağlık özeti -> ana panelde proaktif uyarı bandı (admin /teshis açmadan haberdar).
    # YALNIZ admin (başkası görmez/aksiyon alamaz); non-admin poll'ü _dom_ozet'i hiç çağırmaz.
    if bool(r["is_admin"]):
        try:
            _ds = _dom_ozet()
            out["dom_saglik"] = {"degraded": bool(_ds.get("degraded")), "ozet": (" · ".join(_ds.get("reasons") or []))[:200]}
        except Exception:
            pass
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

# [TEK GIRIS] Sifre kurtarma da EMEKLI -> panel.rgmedya.tr/login "Şifremi unuttum" (merkezi hesap). 410 Gone.
@app.route('/api/auth/forgot/question', methods=['POST'])
def api_auth_forgot_question():
    return jsonify({"ok": False, "error": "Şifre kurtarma artık panel.rgmedya.tr'de.", "panel": GX_PANEL_LOGIN_URL}), 410

@app.route('/api/auth/forgot/reset', methods=['POST'])
def api_auth_forgot_reset():
    return jsonify({"ok": False, "error": "Şifre kurtarma artık panel.rgmedya.tr'de.", "panel": GX_PANEL_LOGIN_URL}), 410

@app.route('/api/auth/security-set', methods=['POST'])
def api_auth_security_set():
    # [GUVENLIK SORUSU] Oturumlu: kullanici KENDI guvenlik sorusu+cevabini duzenler; mevcut parola dogrulanir.
    r = _auth_current()
    if not r:
        return jsonify({"ok": False, "error": "Oturum bulunamadı, lütfen tekrar giriş yapın."}), 401
    d = request.get_json(silent=True) or {}
    eski = str(d.get('old_password') or '')
    sec_q = str(d.get('sec_q') or '').strip()
    sec_a = str(d.get('sec_a') or '')
    u = r["username"]
    if not _auth_verify(u, eski):
        return jsonify({"ok": False, "error": "Mevcut parola hatalı."}), 403
    if not sec_q:
        return jsonify({"ok": False, "error": "Güvenlik sorusu gerekli."}), 400
    if len(_auth_norm_cevap(sec_a)) < 2:
        return jsonify({"ok": False, "error": "Güvenlik cevabı en az 2 karakter olmalı."}), 400
    try:
        _auth_set_security(u, sec_q, sec_a)
    except Exception:
        return jsonify({"ok": False, "error": "Güncellenemedi, tekrar deneyin."}), 500
    _auth_touch(u)
    return jsonify({"ok": True})

@app.route('/api/auth/xvid-key/rotate', methods=['POST'])
def api_auth_xvid_key_rotate():
    # [KESTIRME ANAHTARI] Oturumlu: kullanici KENDI kestirme anahtarini uretir/yeniler (eskisi aninda gecersiz).
    # Oturum sart (kapi public degil) -> yalnizca giris yapmis kullanici anahtar alir.
    r = _auth_current()
    if not r:
        return jsonify({"ok": False, "error": "Oturum bulunamadı, lütfen tekrar giriş yapın."}), 401
    try:
        key = _auth_set_xvid_key(r["username"])
    except Exception:
        return jsonify({"ok": False, "error": "Anahtar üretilemedi, tekrar deneyin."}), 500
    return jsonify({"ok": True, "key": key})

@app.route('/api/auth/xvid-key/clear', methods=['POST'])
def api_auth_xvid_key_clear():
    # [KESTIRME ANAHTARI] Oturumlu: kullanici kendi kestirme anahtarini siler (kestirmesi calismaz olur).
    r = _auth_current()
    if not r:
        return jsonify({"ok": False, "error": "Oturum bulunamadı, lütfen tekrar giriş yapın."}), 401
    try:
        _auth_clear_xvid_key(r["username"])
    except Exception:
        return jsonify({"ok": False, "error": "Silinemedi, tekrar deneyin."}), 500
    return jsonify({"ok": True})

@app.route('/api/auth/xvid-device/remove', methods=['POST'])
def api_auth_xvid_device_remove():
    # [KESTIRME CIHAZ] Oturumlu: kullanici KENDI kayitli cihazlarindan birini kaldirir (o slot serbest kalir).
    r = _auth_current()
    if not r:
        return jsonify({"ok": False, "error": "Oturum bulunamadı, lütfen tekrar giriş yapın."}), 401
    d = request.get_json(silent=True) or {}
    dev = str(d.get('dev') or '')
    if not dev.strip():
        return jsonify({"ok": False, "error": "Cihaz belirtilmedi."}), 400
    _xvid_remove_device(r["username"], dev)
    return jsonify({"ok": True, "devices": _xvid_device_list(r["username"]),
                    "count": _xvid_device_count(r["username"]), "limit": _xvid_limit_from_row(r)})

@app.route('/api/auth/ext-report', methods=['POST'])
def api_auth_ext_report():
    # Panel, kullanicinin KURULU eklenti surumunu bildirir (login sart -> kapidan gecer). Admin panelde gorunur.
    r = _auth_current()
    if not r:
        return jsonify({"ok": False}), 401
    d = request.get_json(silent=True) or {}
    # present=False -> panel heartbeat'i (data-gx-ping) bayatladi = eklenti gitti. Varsayilan True (geriye-uyum).
    _auth_set_ext_version(r["username"], str(d.get('version') or ''), bool(d.get('present', True)))
    return jsonify({"ok": True})

@app.route('/api/admin/users', methods=['GET'])
def api_admin_users():
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    return jsonify({"ok": True, "users": _auth_list_users(), "now": time.time(), "ext_latest_version": EKLENTI_SURUMU, "app_build": UYGULAMA_SURUMU})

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

@app.route('/api/admin/users/xvid', methods=['POST'])
def api_admin_xvid():
    # [KESTIRME ANAHTARI] Admin: kullanicinin 'Kestirme' erisimini ac/kapat (Video Indirme izninden BAGIMSIZ).
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    d = request.get_json(silent=True) or {}
    _, target = _auth_ad_gecerli(d.get('username'))
    if not _auth_get_user(target):
        return jsonify({"ok": False, "error": "Kullanıcı yok."}), 404
    if target == GX_ADMIN_KULLANICI:
        return jsonify({"ok": False, "error": "Admin kestirmesi daima açık."}), 400
    _auth_set_xvid_enabled(target, bool(d.get('enabled')))
    return jsonify({"ok": True})

@app.route('/api/admin/users/xvid-reset', methods=['POST'])
def api_admin_xvid_reset():
    # [KESTIRME CIHAZ] Admin: kullanicinin kayitli kestirme cihazlarini sifirla (3 slot'u serbest birak).
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    d = request.get_json(silent=True) or {}
    _, target = _auth_ad_gecerli(d.get('username'))
    if not _auth_get_user(target):
        return jsonify({"ok": False, "error": "Kullanıcı yok."}), 404
    _xvid_reset_devices(target)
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

@app.route('/api/admin/users/approve', methods=['POST'])
def api_admin_approve():
    # [ONAY] Admin yeni uyeyi onaylar (approved 0->1) veya onayi geri alir. Kill-switch kilidinden (/lock) AYRI.
    u = _auth_current()
    if not u or not u["is_admin"]:
        return jsonify({"ok": False}), 403
    d = request.get_json(silent=True) or {}
    _, target = _auth_ad_gecerli(d.get('username'))
    if not _auth_get_user(target):
        return jsonify({"ok": False, "error": "Kullanıcı yok."}), 404
    if target == GX_ADMIN_KULLANICI:
        return jsonify({"ok": False, "error": "Admin daima onaylı."}), 400
    _auth_set_approved(target, bool(d.get('approved')))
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





_XVID_UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
            "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")

def _x_video_coz(tid):
    # [X VIDEO KAYNAGI] X, cdn.syndication.twimg.com'u SUNUCU-TARAFLI isteklerde 403'ledi (Ara 2026;
    # dogru token'la bile). Sira: FxTwitter -> VxTwitter (ikisi de en iyi mp4'u DOGRUDAN verir)
    # -> syndication (son care, su an 403 ama ileride acilabilir). Her kaynak ayri try: biri coker/
    # bulamazsa digeri denenir. Doner (urls, user, kaynak):
    #   urls=liste -> tweet bulundu (bos liste = videosuz tweet); urls=None -> bulunamadi/erisim.
    _bulunamadi = False   # en az bir kaynak kesin 'tweet yok' dedi
    # --- 1) FxTwitter ---
    try:
        r = requests.get("https://api.fxtwitter.com/status/%s" % tid,
                         headers={"User-Agent": _XVID_UA}, timeout=6)
        try:
            j = r.json()   # FxTwitter HER durumda (404 dahil) JSON doner -> 'code'u durumdan bagimsiz oku
        except Exception:
            j = None
        if isinstance(j, dict):
            if j.get("code") == 200:
                tw = j.get("tweet") or {}
                vids = ((tw.get("media") or {}).get("videos")) or []
                urls = [v.get("url") for v in vids if isinstance(v, dict) and v.get("url")]
                return urls, (((tw.get("author") or {}).get("screen_name")) or ""), "fxtwitter"
            if j.get("code") in (401, 404):
                _bulunamadi = True
    except Exception:
        pass
    # --- 2) VxTwitter ---
    try:
        r = requests.get("https://api.vxtwitter.com/status/%s" % tid,
                         headers={"User-Agent": _XVID_UA}, timeout=6)
        if r.status_code == 200:
            j = r.json()
            me = j.get("media_extended") or []
            urls = [x.get("url") for x in me
                    if isinstance(x, dict) and x.get("type") in ("video", "gif") and x.get("url")]
            if j.get("tweetID") or me or (j.get("text") is not None):
                return urls, (j.get("user_screen_name") or ""), "vxtwitter"
        elif r.status_code in (400, 404):
            _bulunamadi = True
    except Exception:
        pass
    # --- 3) syndication (son care) ---
    try:
        token = _x_syn_token(tid)
        r = requests.get("https://cdn.syndication.twimg.com/tweet-result?id=%s&token=%s&lang=en" % (tid, token),
                         headers={"User-Agent": _XVID_UA}, timeout=6)
        if r.status_code == 200:
            j = r.json()
            if isinstance(j, dict) and j.get("__typename"):
                return _x_syn_video_list(j), ((j.get("user") or {}).get("screen_name") or ""), "syndication"
    except Exception:
        pass
    return None, "", ("bulunamadi" if _bulunamadi else "erisim")


@app.route('/api/x-video', methods=['GET'])
def api_x_video():
    # [KESTIRME - JSON GARANTISI] iOS Kestirme bu uctan JSON (Sozluk) bekler. Govdede YAKALANMAMIS bir istisna
    # (orn. cihaz-takibi DB/sema hatasi) Flask HTML 500 doner -> Kestirme "Zengin Metin -> Sozluk donusturulemedi"
    # diye COKER. Tum govdeyi sarip HER DURUMDA JSON don (CORS basligiyla). 'detay' hatayi teshis icin tasir.
    try:
        return _api_x_video_impl()
    except Exception as e:
        try:
            print("[x-video] YAKALANMAMIS HATA:", repr(e), flush=True)
        except Exception:
            pass
        rr = jsonify({"error": "sunucu hatasi", "detay": str(e)[:300]})
        rr.headers["Access-Control-Allow-Origin"] = "*"
        return rr, 500

def _api_x_video_impl():
    # [KISIYE OZEL ANAHTAR - TEK YOL] Mobil uc YALNIZ kisiye ozel anahtarla korunur. Paylasimli
    # X_VIDEO_TOKEN (master token) geri-uyum yolu KALDIRILDI (kullanici karari: yalnizca kisisel
    # anahtarlar gecerli). iOS Kestirme URL'sine &key=<kisisel anahtar>&dev=<cihaz adi> eklenir.
    #   - kisisel anahtar -> hesap KILITSIZ + 'Kestirme' ACIK (veya admin); admin=sinirsiz, digeri EN COK 3 cihaz.
    #   - baska hicbir yol YOK (dev kolayligi haric: GX_AUTH_ZORUNLU=0 iken acik; uretimde auth zorunlu -> anahtarsiz 403).
    # Boylece giris yapmamis / yetkisi olmayan / kilitli biri kestirmeyi KULLANAMAZ; admin panelden izni kaparsa
    # ya da hesabi kilitler/silerse / anahtari silerse o kisinin kestirmesi ANINDA calismaz.
    _k = (request.args.get('key') or request.headers.get('X-GX-Key') or '').strip()
    _yetkili = False
    _red = "anahtar yok (key parametresi bos)"   # [TESHIS] reddetme sebebi -> yanitta 'sebep' alani
    if _k:
        _u = _auth_user_by_xvid_key(_k)
        if _u is None:
            _red = ("anahtar taninmadi (bir hesabin xvid_key'iyle BIREBIR eslesmiyor)"
                    if len(_k) >= 16 else "anahtar cok kisa (<16 karakter) -> gecersiz")
        elif _row_locked(_u):
            _red = "hesap kilitli"
        elif bool(_u["is_admin"]):
            _yetkili = True   # admin: sinirsiz (cihaz sayilmaz)
        elif bool(_row_val(_u, "xvid_enabled", 0)):
            # [KESTIRME CIHAZ] 'Kestirme' ACIK -> tek anahtar en cok 3 CIHAZ; kestirme 'dev' adini gonderir.
            try:
                _ok, _cnt = _xvid_touch_device(_u["username"], request.args.get('dev'))
            except Exception as _de:
                try:
                    print("[x-video] cihaz-takibi HATASI (fail-open):", repr(_de), flush=True)
                except Exception:
                    pass
                _ok = True   # cihaz-takibi DB/sema hatasi indirmeyi ENGELLEMESIN (gecerli anahtar var -> izin ver)
            if _ok:
                _yetkili = True
            else:
                rr = jsonify({"error": "Cihaz sınırı aşıldı (en fazla 3 cihaz). Yöneticiden cihaz sıfırlaması isteyin."})
                rr.headers["Access-Control-Allow-Origin"] = "*"
                return rr, 403
        else:
            _red = "Kestirme izni KAPALI (yoneticiden actirin: /admin -> kullanici -> Kestirme)"
    if (not _yetkili) and (not GX_AUTH_ZORUNLU):
        _yetkili = True       # YALNIZ dev (GX_AUTH_ZORUNLU=0): acik erisim. Uretimde (auth zorunlu) bu dal
                              # CALISMAZ -> gecerli kisisel anahtar / admin yoksa 403 (paylasimli token ARTIK YOK).
    if not _yetkili:
        rr = jsonify({"error": "yetkisiz", "sebep": _red})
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
        urls, user, kaynak = _x_video_coz(tid)
    except Exception as e:
        rr = jsonify({"error": str(e)}); rr.headers["Access-Control-Allow-Origin"] = "*"
        return rr, 500
    if urls is None:
        if kaynak == "erisim":
            rr = jsonify({"error": "video servisine ulasilamadi, tekrar deneyin"})
            rr.headers["Access-Control-Allow-Origin"] = "*"
            return rr, 503
        rr = jsonify({"error": "tweet bulunamadi (korumali/silinmis olabilir)"})
        rr.headers["Access-Control-Allow-Origin"] = "*"
        return rr, 404
    if not urls:
        rr = jsonify({"error": "videolu tweet degil"})
        rr.headers["Access-Control-Allow-Origin"] = "*"
        return rr, 404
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
    resp = jsonify({"id": tid, "user": user, "count": len(urls), "url": urls[0], "urls": urls, "kaynak": kaynak})
    resp.headers["Access-Control-Allow-Origin"] = "*"   # ileride mobil web sayfasi da cagirabilsin
    return resp

@app.route('/api/status', methods=['GET'])
def get_status():
    job = get_client_job()
    pool = get_client_pool()
    heartbeat = job.get("last_extension_heartbeat", 0.0)
    # Eklenti her 2 sn heartbeat gönderir. Eşik 6 sn (3 kaçan heartbeat toleransı): eklenti KALDIRILINCA
    # is_connected ~6sn'de düşer -> panel (3). durumda kaldırmayı makul hızda doğrular. Panel zaten CANLI
    # ping'le (data-gx-ping, ~700ms) yeşil kalır; is_connected yalnız ping bayat/yokken otorite -> SW
    # kısa uykusu panelde yanlış-kırmızı YAPMAZ. (Eskiden 20sn'di; "geliş" tespitini hızlandırmak için düşürüldü.)
    is_connected = (time.time() - heartbeat) < 6.0
    return jsonify({
        "status": job["status"],
        "results_count": job["results_count"],
        "total_count": job["total_count"],
        "is_connected": is_connected,
        # Panelin sundugu .zip'teki surum. Panel bunu KURULU surumle (bridge.js'in
        # yazdigi data-gx-version) kiyaslayip "guncelle" uyarisi gosterir.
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
                "group": pool_group_key(item, strip_gxtip=not GX_CAPTURE_TIPGRUP),
                # [SADECE-LINK HAVUZ] devam sorgusu (xGxRaporDurumHesapla) havuzdan en-yeni icerik tarihini bulsun:
                # lr ogesi RT'de farkli yazar linki tasir (handle url'den anlasilmaz) -> ts dogrudan tarih verir.
                "ts": int(item.get("ts", 0) or 0),
                "lr": bool(item.get("lr", False))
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
            "group_override": _capture_go_out(item),
            # [SADECE-LINK HAVUZ] icerik tarihi + tur -> parcaKur link parcasina gecirir (satir-ici tarih/rozet).
            "ts": int(item.get("ts", 0) or 0),
            "tip": item.get("tip", "") or "",
            "lr": bool(item.get("lr", False)),   # link-raporu ogesi -> editor/docx per-oge cizmez; bolum kartlari turetilir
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
        # [SADECE-LINK HAVUZ] Link raporu ogesi icerik tarihi (ts=ms epoch) + tur (tip) tasir -> editor/PDF/Word
        # satir-ici tarih+rozet dekorasyonu + "Saate gore" siralama bunlari okur. Bellek-ici dict; opsiyonel.
        _ts = data.get("ts")
        if isinstance(_ts, (int, float)) and _ts > 0:
            item["ts"] = int(_ts)
        _tip = (data.get("tip") or "").strip()
        if _tip:
            item["tip"] = _tip
        # [SADECE-LINK HAVUZ] lr=link-raporu ogesi: RAPORUN ASIL KAYNAGI ama editor/docx per-oge KART cizmez
        # (bolum kartlari __xManualClusters'tan havuzdan turetilir; local-docx lr ogelerini gruplamadan duser).
        if data.get("lr"):
            item["lr"] = True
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
            # [SADECE-LINK HAVUZ] ogeler ts (icerik tarihi, ms) + tip (tur) tasiyabilir -> link raporu satir-ici
            # tarih/rozet + "Saate gore" siralama. bulk zaten local (image=None); link raporunda IndexedDB'de
            # gorsel yok -> panel bos gorsel kutusu uretmez (XLocalImages.hasImage false).
            _rts = raw.get("ts")
            if isinstance(_rts, (int, float)) and _rts > 0:
                item["ts"] = int(_rts)
            _rtip = (raw.get("tip") or "").strip()
            if _rtip:
                item["tip"] = _rtip
            if raw.get("lr"):
                item["lr"] = True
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

@app.route('/api/extension/latest_version', methods=['GET'])
def api_extension_latest_version():
    # [CY 3-DURUM] Canli Yayin (capraz-origin) eklenti gostergesi bu uctan "en son surum"u ceker ve
    # kurulu <html data-gx-version> ile kiyaslar (GX pill'iyle BIRE BIR: esit=yesil, farkli=sari, yok=kirmizi).
    # Public (auth YOK) + CORS * : surum degeri hassas degil, kimlik bilgisi tasimaz. Salt-okunur GET.
    rr = jsonify({"ext_latest_version": EKLENTI_SURUMU, "app_build": UYGULAMA_SURUMU})
    rr.headers["Access-Control-Allow-Origin"] = "*"
    return rr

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

@app.route('/api/teshis/dom-signal', methods=['POST'])
def teshis_dom_signal():
    # [X-DOM KANARYA] Eklentinin X sayfalarindan yolladigi pasif sinyal + yapisal imza + kanarya batch'i.
    #   PUBLIC yazma (eklenti panel oturumsuz da olabilir, /api/teshis/log gibi); okuma /api/teshis/data = admin.
    try:
        _dom_kaydet(request.json or {})
    except Exception:
        pass
    return jsonify({"ok": True})

@app.route('/api/teshis/data', methods=['POST'])
def teshis_data():
    # [YALNIZ ADMIN] _auth_gate admin kapisi korur; ayri TESHIS_SIFRE yok.
    # [DB-MOD] Aktif kullanici deposu: GX_MERKEZI_DB bayragi -> MySQL (merkezi/panel+CY ortak) mi, yerel SQLite mi.
    #   Flip (panel merkezi-DB gecisi) yapildiysa db_merkezi=true gorunur; sadece-admin teshis sayfasinda gosterilir.
    return jsonify({"ok": True, "logs": _teshis_log[-400:], "app_build": UYGULAMA_SURUMU, "now": time.time(),
                    "db_merkezi": bool(GX_MERKEZI_DB), "db_ad": (GX_MYSQL_DB if GX_MERKEZI_DB else "SQLite (yerel)"),
                    "dom": _dom_ozet()})

@app.route('/api/teshis/clear', methods=['POST'])
def teshis_clear():
    # [YALNIZ ADMIN] _auth_gate admin kapisi korur; ayri TESHIS_SIFRE yok.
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

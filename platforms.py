# [GORUNTUX] Faz 2: link/platform ayristirma yardimcilari (app.py'den cikarildi).
# Saf/durumsuz: app/request/paylasimli-durum kullanmaz. Tek yon import (app.py -> buraya).
import re
from urllib.parse import urlparse, parse_qs


def is_manual_link(link):
    # Editor-manuel bolum sentetik anahtari. normalize_link_key/x_temizle_link bunu OLDUGU GIBI
    # gecirir (ig/fb/tt/yt/x.com host'u degil), overlay/gorsel/havuz kimligi TEK anahtara duser.
    return bool(link) and str(link).lower().startswith("xmanual://")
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
def pool_group_key(item, strip_gxtip=True):
    # manual_generate ile AYNI gruplama anahtarı: profil kartı ve tweetler aynı hesapta
    # birleşsin diye. X için kullanıcı adı, Instagram için başlık; ikisi de yoksa None (standalone).
    # v3.75: group_override EN YUKSEK oncelik. RT'li tweet "Rapora Ekle" ile eklendiginde
    # widget RT YAPANIN @kullanici adini group_override olarak gonderir; link'ten turetilen
    # tweet SAHIBI yerine RT yapan kullanilir (kullanici karari). Yalnizca X reposttan gelir,
    # bare handle -> X ad uzayi (fb:/tt:/yt: onekleriyle cakismaz).
    _go = (item.get("group_override") or "").strip().lstrip("@").lower()
    # [CAPTURE TUR GRUPLAMA KAPALI] group_override 'gxtip:<tip>' (profil taramasinin tur anahtari) ise onu
    # grup anahtari OLARAK KULLANMA -> profil karti + gonderi + RT tek hesap grubunda toplansin. Gercek hesabi
    # cikar: RT linki 'rt:<handle>:<secId>' -> <handle>; gonderi ise asagidaki link turetmesine (x.com/<hesap>)
    # birak. strip_gxtip=False (GX_CAPTURE_TIPGRUP=1) -> eski davranis: gxtip:<tip> aynen grup anahtari olur.
    if _go.startswith("gxtip:"):
        if strip_gxtip:
            _rtm = re.match(r'^rt:([^:]+):', (item.get("link", "") or ""), re.IGNORECASE)
            if _rtm:
                return _rtm.group(1).lower()
            _go = ""   # gonderi: linkten (x.com/<hesap>/status) turet
        else:
            return _go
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

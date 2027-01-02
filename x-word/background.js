const originalFetch = fetch;
fetch = function(url, options = {}) {
  let urlStr = typeof url === 'string' ? url : (url.url || "");
  if (urlStr.includes('/api/')) {
    // [AUTH] goruntux oturum cerezini (gx_session) kimlikli uclara gonder. SW host_permissions
    // <all_urls> ile cross-origin kimlikli fetch CORS'a takilmaz. credentials elle verilmisse dokunma.
    if (options.credentials == null) options.credentials = 'include';
    return new Promise((resolve, reject) => {
      chrome.storage.local.get(['client_id'], (result) => {
        const clientId = result.client_id || "";
        if (clientId) {
          const delimiter = urlStr.includes('?') ? '&' : '?';
          urlStr = `${urlStr}${delimiter}client_id=${encodeURIComponent(clientId)}`;
          if (typeof url === 'string') {
            url = urlStr;
          } else {
            url = new Request(urlStr, url);
          }
        }
        originalFetch(url, options).then(resolve).catch(reject);
      });
    });
  }
  return originalFetch(url, options);
};

// v3.85: TEK-PORT GECIS ONARIMI. v3.78 oncesi (iki portlu) surumde kurulu server_origin
// ":3012" (eski API portu) olabilir. Artik sunucu YALNIZ :3011'de. Bayat :3012 kalirsa eklenti
// var olmayan porta vurup "yanit yok" ile takilir (addToPool/tarama). SW her acildiginda bayat
// :3012'yi :3011'e cevir -> panel yeniden yuklenmese bile eklenti sunucuya ulasir.
try {
  chrome.storage.local.get(['server_origin'], (r) => {
    const so = r && r.server_origin;
    if (so && so.indexOf(':3012') !== -1) {
      chrome.storage.local.set({ server_origin: so.replace(':3012', ':3011') });
    }
  });
} catch (e) {}

// 2026-11-10: SUNUCU IP DEGISTI (-> 188.166.126.244:3011). Mevcut istemcilerde chrome.storage'da
// ESKI IP saklı -> "Panele git" (panel acik degilken) eski/olu adreste sekme aciyor -> panel acilmiyor.
// server_origin yalniz registerPanel (gercek panel yuklenince) guncellenir ama eski IP'ye ulasilamadigi
// icin kendini duzeltemez (tavuk-yumurta). Bu migration SW her acildiginda BIR KEZ (bayrak ile) stale
// server_origin'i yeni IP'ye tasir. Sonra panel baska adreste acilirsa registerPanel yine gunceller.
// NOT: IP tekrar degisirse yeni bayrakli bir migration gerekir; KALICI cozum sabit DNS adı.
try {
  chrome.storage.local.get(['ip_mig_188_166_126_244'], (r) => {
    if (!r || !r.ip_mig_188_166_126_244) {
      chrome.storage.local.set({ server_origin: 'https://goruntux.rgmedya.tr', ip_mig_188_166_126_244: true });
    }
  });
} catch (e) {}

// 2026-11-13: SABIT DNS GECISI (-> https://goruntux.rgmedya.tr, Cloudflare Tunnel). Onceki ip_mig_* bayragi
// ZATEN calismis istemcilerde stored server_origin HALA eski IP:3011 kalir (o blok atlanir) -> YENI bayrakli
// migration ile bir kez DOMAINE tasi. (Kodun onceki notu: "KALICI cozum sabit DNS adı" -> iste bu.)
try {
  chrome.storage.local.get(['dom_mig_goruntux_rgmedya'], (r) => {
    if (!r || !r.dom_mig_goruntux_rgmedya) {
      chrome.storage.local.set({ server_origin: 'https://goruntux.rgmedya.tr', dom_mig_goruntux_rgmedya: true });
    }
  });
} catch (e) {}

let pollIntervalId = null;

chrome.runtime.onInstalled.addListener(() => {
  try {
    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        if (!tab.url) continue;
        if (tab.url.startsWith("http://") || tab.url.startsWith("https://")) {
          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ["bridge.js"]
          }).catch(err => {});
        }
      }
    });
  } catch (e) {}
  startPolling();
});

// Sunucu gorevini GUVENILIR sekilde iptal et (status=idle). API panelin portunda (tek port),
// client_id'yi global fetch sarmalayicisi ekler, "Failed to fetch" olursa retry eder.
// Boylece panel kapaninca gorev gercekten iptal olur ve panel yeniden acilinca DEVAM ETMEZ.
function resetServerJobReliable(rawOrigin, attempt) {
  attempt = attempt || 1;
  // v3.78: TEK PORT. Eskiden :3011 -> :3012 esleniyordu (API ayri porttaydi). Artik API de
  // panelin portunda (server_origin) -> donusum KALDIRILDI, origin oldugu gibi kullanilir.
  let origin = rawOrigin || "https://goruntux.rgmedya.tr";
  const url = `${origin}/api/auto/reset`; // client_id'yi sarmalayici ekler
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } })
    .then(r => r.json())
    .then(() => logToServer(`[onRemoved] Backend gorevi iptal edildi (status=idle).`))
    .catch(e => {
      logToServer(`[onRemoved] Reset denemesi ${attempt} basarisiz: ${e && (e.message || e)}`);
      if (attempt < 4) setTimeout(() => resetServerJobReliable(rawOrigin, attempt + 1), 800);
    });
}

// GERCEK panel sekmesi kapaninca aktif taramayi iptal et.
// panel_tab_id artik yalnizca registerPanel (meta-isaretli gercek panel) tarafindan atandigi icin,
// bu handler asla bir is-sekmesi ya da yardimci sekmeyle yanlis tetiklenmez (2. tarama guvende).
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  chrome.storage.local.get(null, (allData) => {
    if (chrome.runtime.lastError) return;
    const panelTabId = allData.panel_tab_id;
    if (!panelTabId || panelTabId !== tabId) return; // sadece gercek panel kapanisi

    logToServer(`[onRemoved] Panel sekmesi (${tabId}) kapatildi. Aktif tarama iptal ediliyor...`);

    let keysToRemove = ['aktif_gorev', 'panel_tab_id'];
    let tabsToRemove = [];
    for (let key in allData) {
      if (key.startsWith('x_profil_gorevi_') || key.startsWith('x_word_taramasi_')) {
        let tId = parseInt(key.replace(/^x_(profil_gorevi|word_taramasi)_/, ''));
        if (!isNaN(tId)) tabsToRemove.push(tId);
        keysToRemove.push(key);
      }
    }
    tabsToRemove.forEach(tId => {
      chrome.tabs.remove(tId, () => { if (chrome.runtime.lastError) { /* ignore */ } });
    });
    chrome.storage.local.remove(keysToRemove, () => {
      logToServer(`[onRemoved] Eklenti gorev verileri temizlendi.`);
    });
    resetServerJobReliable(allData.server_origin);
  });
});

// ----------------- PLATFORM TESPITI (Faz FB-1) -----------------
// app.py'deki detect_platform / fb_canonical_link'in KOPYASI.
// !!! Bu TEK KACINILMAZ kopya: MV3 service worker uzaktan kod (/x-platform.js) YUKLEYEMEZ.
// app.py (Python) ve /x-platform.js (panel) ile AYNI SONUCU vermek ZORUNDA — ayrisirsa
// kuyruk eslesmesi ve gruplama bozulur. Degistirirken UCUNU BIRDEN degistir.
function xIsFbHost(h) {
  h = String(h || '').toLowerCase();
  return h === 'facebook.com' || /\.facebook\.com$/.test(h);
}
function xUrlOf(link) {
  let s = String(link == null ? '' : link).trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  try { return new URL(s); } catch (e) { return null; }
}
function xIsYtHost(h) {   // Faz YT-1 (Python: _is_yt_host, panel: XPlat.isYtHost)
  h = String(h || '').toLowerCase();
  return h === 'youtube.com' || /\.youtube\.com$/.test(h)
      || h === 'youtu.be'    || /\.youtu\.be$/.test(h);
}
function xIsTtHost(h) {   // Faz TT-1 (Python: _is_tt_host, panel: XPlat.isTtHost)
  h = String(h || '').toLowerCase();
  return h === 'tiktok.com' || /\.tiktok\.com$/.test(h);
}
// 'x' | 'ig' | 'fb' | 'tt'. BILINMEYEN -> 'x' (mevcut davranis korunur).
// MV3 servis worker'i uzaktan kod YUKLEYEMEZ -> /x-platform.js'i kullanamiyoruz;
// bu, kacinilmaz UCUNCU kopya. Python detect_platform + XPlat.platform ile SIRA DAHIL
// birebir ayni tutulmali.
function xPlatformOf(link) {
  const low = String(link == null ? '' : link).toLowerCase();
  if (low.indexOf('instagram.com') !== -1) return 'ig';
  const u = xUrlOf(link);
  if (u && xIsFbHost(u.hostname)) return 'fb';
  if (u && xIsTtHost(u.hostname)) return 'tt';
  if (u && xIsYtHost(u.hostname)) return 'yt';
  return 'x';
}
// Faz YT-1: /watch?v=ID kimligi SORGUDA; /shorts/ID ve /post/ID YOLDA.
// youtu.be/live/embed -> watch?v=ID (ayni video). Shorts AYRI (yerlesim farkli).
const XYT_KISA_HOSTLAR = ['youtu.be', 'www.youtu.be'];
function xYtVid(x) { return /^[A-Za-z0-9_-]{5,20}$/.test(x || '') ? x : null; }
function xYtCanonical(link) {
  try {
    const u = xUrlOf(link);
    if (!u || !xIsYtHost(u.hostname)) return link;
    const host = String(u.hostname).toLowerCase();
    const path = String(u.pathname || '/').replace(/\/+$/, '');
    let m;
    if (XYT_KISA_HOSTLAR.indexOf(host) !== -1) {
      m = path.match(/^\/([^/]+)$/);
      const v0 = m ? xYtVid(m[1]) : null;
      return v0 ? ('https://www.youtube.com/watch?v=' + v0) : ('https://www.youtube.com' + (path || '/'));
    }
    if (path.toLowerCase() === '/watch') {
      const v1 = xYtVid(u.searchParams.get('v'));
      return v1 ? ('https://www.youtube.com/watch?v=' + v1) : 'https://www.youtube.com/watch';
    }
    m = path.match(/^\/(?:live|embed|v)\/([^/]+)$/i);
    if (m) { const v2 = xYtVid(m[1]); if (v2) return 'https://www.youtube.com/watch?v=' + v2; }
    m = path.match(/^\/shorts\/([^/]+)$/i);
    if (m) { const v3 = xYtVid(m[1]); if (v3) return 'https://www.youtube.com/shorts/' + v3; }
    m = path.match(/^\/post\/([^/]+)$/i);
    if (m) return 'https://www.youtube.com/post/' + m[1];
    return 'https://www.youtube.com' + (path || '/');
  } catch (e) { return link; }
}
function xIsYtPostUrl(link) {
  try {
    if (xPlatformOf(link) !== 'yt') return false;
    const u = xUrlOf(xYtCanonical(link));
    if (!u) return false;
    const p = String(u.pathname || '').replace(/\/+$/, '');
    if (p.toLowerCase() === '/watch') return !!u.searchParams.get('v');
    if (/^\/shorts\/[^/]+$/i.test(p)) return true;
    if (/^\/post\/[^/]+$/i.test(p)) return true;
    return false;
  } catch (e) { return false; }
}
// Faz TT-1: kimlik YOLDA -> sorgu tamamen atilir. vm./vt. kisa host'lari KORUNUR.
const XTT_KISA_HOSTLAR = ['vm.tiktok.com', 'vt.tiktok.com'];
function xTtCanonical(link) {
  try {
    const u = xUrlOf(link);
    if (!u || !xIsTtHost(u.hostname)) return link;
    const host = String(u.hostname).toLowerCase();
    const path = String(u.pathname || '/').replace(/\/+$/, '');
    if (XTT_KISA_HOSTLAR.indexOf(host) !== -1) return 'https://' + host + (path || '/');
    return 'https://www.tiktok.com' + (path || '/');
  } catch (e) { return link; }
}
// Faz TT-1: TikTok GONDERI url'i mi (kapsam: video). Kisa linkler de gonderi sayilir —
// FB /share/ ile ayni: hedefi yonlenme cozer.
function xIsTtPostUrl(link) {
  try {
    if (xPlatformOf(link) !== 'tt') return false;
    const u = xUrlOf(link);
    if (!u) return false;
    const host = String(u.hostname).toLowerCase();
    const p = String(u.pathname || '').replace(/\/+$/, '');
    if (XTT_KISA_HOSTLAR.indexOf(host) !== -1) return /^\/[A-Za-z0-9]+$/.test(p);
    if (/^\/@[^/]+\/(?:video|photo)\/\d+$/i.test(p)) return true;
    if (/^\/t\/[^/]+$/i.test(p)) return true;
    return false;
  } catch (e) { return false; }
}
const XFB_ID_PARAMS = ['story_fbid', 'id', 'fbid', 'v'];   // SIRA ONEMLI
function xFbCanonical(link) {
  try {
    const s = String(link == null ? '' : link).trim();
    if (!s) return link;
    const u = xUrlOf(s);
    if (!u || !xIsFbHost(u.hostname)) return link;
    const path = String(u.pathname || '/').replace(/\/+$/, '');
    const low = path.toLowerCase();
    const g = (k) => { const v = u.searchParams.get(k); return (v === null || v === '') ? null : v; };
    const base = 'https://www.facebook.com';
    let m;
    m = path.match(/^\/groups\/([^/]+)\/(?:posts|permalink)\/([^/]+)$/i);
    if (m) return base + '/groups/' + m[1] + '/posts/' + m[2];
    m = path.match(/^\/([^/]+)\/posts\/([^/]+)$/i);
    if (m) return base + '/' + m[1] + '/posts/' + m[2];
    m = path.match(/^\/share\/([pvr])\/([^/]+)$/i);
    if (m) return base + '/share/' + m[1].toLowerCase() + '/' + m[2];
    m = path.match(/^\/reel\/([^/]+)$/i);
    if (m) return base + '/reel/' + m[1];
    if (low === '/watch' || low === '/video.php') { const v = g('v'); return v ? (base + '/watch/?v=' + v) : (base + low); }
    if (low === '/photo.php' || low === '/photo') { const f = g('fbid'); return f ? (base + '/photo/?fbid=' + f) : (base + low); }
    if (low === '/permalink.php' || low === '/story.php') {
      const sf = g('story_fbid'), pid = g('id');
      let out = base + low;
      if (sf) { out += '?story_fbid=' + sf; if (pid) out += '&id=' + pid; }
      return out;
    }
    const keep = [];
    for (const k of XFB_ID_PARAMS) { const v = g(k); if (v) keep.push(k + '=' + v); }
    let o = base + path;
    if (keep.length) o += '?' + keep.join('&');
    return o;
  } catch (e) { return link; }
}
// FB GONDERI linki mi? (sayfa/profil linkleri kapsam disi)
function xIsFbPostUrl(link) {
  try {
    if (xPlatformOf(link) !== 'fb') return false;
    const u = xUrlOf(link);
    if (!u) return false;
    const p = String(u.pathname || '').replace(/\/+$/, '');
    const low = p.toLowerCase();
    if (/^\/groups\/[^/]+\/(?:posts|permalink)\/[^/]+$/i.test(p)) return true;
    if (/^\/[^/]+\/posts\/[^/]+$/i.test(p)) return true;
    if (/^\/share\/[pvr]\/[^/]+$/i.test(p)) return true;
    if (/^\/reel\/[^/]+$/i.test(p)) return true;
    if ((low === '/watch' || low === '/video.php') && u.searchParams.get('v')) return true;
    if ((low === '/photo.php' || low === '/photo') && u.searchParams.get('fbid')) return true;
    if ((low === '/permalink.php' || low === '/story.php') && u.searchParams.get('story_fbid')) return true;
    return false;
  } catch (e) { return false; }
}

// Faz FB-2 (son parca): Facebook otomasyondan suphelenince gonderi yerine DOGRULAMA
// ekranina yonlendirir (/checkpoint/... veya /challenge/...). O noktada devam etmek
// (yeniden yukleme, sonraki gonderiye gecme) durumu KOTULESTIRIR -> tarama durdurulur.
//
// HIZ YAVASLATMA BILEREK YAPILMADI: plan 3-8sn rastgele bekleme ongoruyordu ama o
// rakam hicbir olcume dayanmiyordu. Olcum sunu gosterdi: gonderiler arasindaki 100ms
// (widget.js) istekler ARASI aralik degil, yakalama bittikten sonraki son sicrama;
// gercek dongu sayfa yuklenmesi + yorum gizleme + kaydir/birlestir + yukleme ile zaten
// SANIYELER suruyor ve sayfaya gore DEGISKEN (yani korunmak istenen "sabit aralik
// imzasi" pratikte zaten yok). Kullanici da sahada sorun yasamadigini bildirdi.
// Bu koruma ise BEDAVA: hicbir seyi yavaslatmaz, yalnizca FB zaten isaretlemisse calisir.
//
// Host'a duyarli (xIsFbHost) ve yol ONEKINE bakar: 'evil.com/?u=facebook.com/checkpoint'
// veya '/bir-sayfa/checkpoint-bilgi' KACMAZ.
function xIsFbCheckpointUrl(link) {
  try {
    if (xPlatformOf(link) !== 'fb') return false;
    const u = xUrlOf(link);
    if (!u) return false;
    const p = String(u.pathname || '').toLowerCase().replace(/\/+$/, '');
    return p === '/checkpoint' || p.startsWith('/checkpoint/')
        || p === '/challenge'  || p.startsWith('/challenge/');
  } catch (e) { return false; }
}

function normalizeUrl(url) {
  if (!url) return "";
  // Faz FB-1: FB'de KIMLIK SORGUDA olabilir (permalink.php?story_fbid=..&id=..) ->
  // '?' ile kesmek YASAK. Kesilirse TUM permalink.php gonderileri ayni degere iner ve
  // word_taramasi URL eslesmesi (background.js ~:193 'startsWith') HER gonderiyi
  // HER digerine eslestirir -> yanlis sayfada yakalama.
  if (xPlatformOf(url) === 'fb') {
    return xFbCanonical(url).split('#')[0].replace(/\/+$/, '').toLowerCase();
  }
  // Faz TT-1: kimlik YOLDA, sorgu atilabilir; ama xTtCanonical HOST'u da normalize
  // ediyor (m./çıplak -> www) -> m.tiktok.com ile www.tiktok.com AYNI degere iner.
  if (xPlatformOf(url) === 'tt') {
    return xTtCanonical(url).split('#')[0].replace(/\/+$/, '').toLowerCase();
  }
  // Faz YT-1: kimlik SORGUDA (/watch?v=) -> '?' ile kesmek YASAK; ayrica youtu.be/live/
  // embed ayni videoya iner -> hangi bicimde acilirsa acilsin ayni degere.
  if (xPlatformOf(url) === 'yt') {
    return xYtCanonical(url).split('#')[0].replace(/\/+$/, '').toLowerCase();
  }
  let clean = url.split('?')[0].toLowerCase().trim();
  clean = clean.replace('://twitter.com', '://x.com');
  if (clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

function isValidOrigin(origin) {
  return origin && (origin.startsWith("http://") || origin.startsWith("https://"));
}

function logToServer(message) {
  try {
    chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
      const origin = res.server_origin || "https://goruntux.rgmedya.tr";
      if (isValidOrigin(origin)) {
        const data = JSON.stringify({ message: message });
        fetch(`${origin}/api/extension/log`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: data
        }).catch(e => {});
      }
    });
  } catch (err) {}
}

// [GÖRSEL TEŞHİS] /teshis log'una yaz (görsel-teslim yolunu izlemek için; logToServer /api/extension/log'a yazar, bu AYRI).
function teshisLog(msg) {
  try {
    chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
      const origin = res.server_origin || "https://goruntux.rgmedya.tr";
      if (isValidOrigin(origin)) {
        fetch(`${origin}/api/teshis/log`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msg: msg, lvl: 'info' }) }).catch(e => {});
      }
    });
  } catch (err) {}
}

// ===== [WEBSHOT] Sosyal-disi sitelerde sayfa-ustu SAYDAM menu (GoruntuX'e Git + Ekran Goruntusu Al) =====
// Chrome action-popup'i opak/siyah ve konumu kontrol edilemiyordu -> onClicked'te webshot.js enjekte edip
// sayfanin sag-ustunde SAYDAM yuzen menu gosteriyoruz. xWebshotPopupOlmali: sosyal-disi + http/https +
// panel/localhost degil + bayrak acik ise true -> menu; aksi halde onClicked panele gider.
// Bayrak x_webshot_acik=false -> menu hic cikmaz (eski davranisa doner).
function xSosyalMi(url) {
  const u = xUrlOf(url);
  if (!u) return false;
  const h = u.hostname;
  if (/(^|\.)(x|twitter)\.com$/i.test(h)) return true;
  if (/(^|\.)instagram\.com$/i.test(h)) return true;
  if (xIsFbHost(h)) return true;
  if (xIsTtHost(h)) return true;
  if (xIsYtHost(h)) return true;
  return false;
}
function xWebshotPopupOlmali(url, cb) {
  const u = xUrlOf(url);
  if (!u || (u.protocol !== 'http:' && u.protocol !== 'https:')) { cb(false); return; }   // chrome:, about:, file: -> yok
  if (xSosyalMi(url)) { cb(false); return; }   // 5 platform -> eski davranis
  chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr", x_webshot_acik: true }, (res) => {
    if (res.x_webshot_acik === false) { cb(false); return; }   // bayrak kapali
    let ph = ''; try { ph = new URL(res.server_origin).hostname; } catch (e) {}
    if (ph && u.hostname === ph) { cb(false); return; }   // panelin kendi host'u -> popup yok (onClicked zaten panele gider)
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') { cb(false); return; }
    cb(true);
  });
}
// (Toolbar tiklamasi onClicked'te ele alinir: sosyal-disi http/https sayfada webshot.js enjekte edilir
//  -> sayfa-ustu SAYDAM menu [GoruntuX'e Git + Ekran Goruntusu Al]; sosyal/panel'de panele gider.
//  setPopup / Chrome action-popup yolu KALDIRILDI: popup opak/siyah ve konumu kontrol edilemiyordu.)

// [SPLASH NÖBETÇİSİ] word_taramasi sırasında bir X tweet sekmesi 'complete'e ulaşmadan takılırsa
// (siyah X-splash = hız bloku; widget enjekte OLMAZ -> widget-içi yüzen kart da çalışmaz) sekmeyi
// SINIRLI kez + backoff ile reload ederiz (kullanıcının 10-15 dk sonra elle yenilemesinin otomatiği).
// Widget-içi kart "yüklendi ama tweet yok" halini; bu nöbetçi "sayfa HİÇ yüklenmedi" halini kapatır.
// Flag: chrome.storage.local x_splash_nobet !== false/'0' (varsayılan AÇIK). İş-kuyruğuna DOKUNMAZ.
var _xSplashWatch = {};
var _xSplashNobetAcik = true;
try { chrome.storage.local.get({ x_splash_nobet: true }, function (r) { _xSplashNobetAcik = (r && r.x_splash_nobet !== false && r.x_splash_nobet !== '0'); }); } catch (e) {}
try { chrome.storage.onChanged.addListener(function (ch, area) { if (area === 'local' && ch && ch.x_splash_nobet) { var v = ch.x_splash_nobet.newValue; _xSplashNobetAcik = (v !== false && v !== '0'); } }); } catch (e) {}
function _xSplashNobetTemizle(tabId) { try { var w = _xSplashWatch[tabId]; if (w && w.timer) { clearTimeout(w.timer); } delete _xSplashWatch[tabId]; } catch (e) {} }

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  try {
    // [PANEL BAYATLAMA FIX] Panel sekmesi (panel_tab_id) GX origin'inden AYRILIRSA (ayni sekmede CY/portal'a
    // gecis) id'yi HEMEN birak -> sonraki yakalama/toolbar YANLIS sekmeye (CY) GITMESIN. Yalniz bu sekme icin;
    // GX'e geri donulunce registerPanel yeniden yazar. (Kullanimdaki _panelGecerli dogrulamasiyla cift-kemer.)
    if (changeInfo.url || changeInfo.status === 'complete') {
      chrome.storage.local.get(['panel_tab_id', 'server_origin'], (pr) => {
        if (chrome.runtime.lastError || !pr || pr.panel_tab_id !== tabId) return;
        const _so = pr.server_origin || "https://goruntux.rgmedya.tr";
        const _u = (tab && tab.url) || changeInfo.url || "";
        if (_u && !_ayniOrigin(_u, _so)) {
          chrome.storage.local.remove('panel_tab_id', () => {});
          try { logToServer(`[panelBayat] Panel sekmesi (${tabId}) GX'ten ayrildi -> panel_tab_id birakildi.`); } catch (e) {}
        }
      });
    }
    if ((changeInfo.status === 'complete' || changeInfo.url) && tab.url) {
      // SILINDI (v3.62): 'config_role.html' URL koklayicisi. HERHANGI bir sayfa
      // ?role=link_only&server_token=... ile acildiginda server_origin'i KENDI origin'ine
      // yaziyordu — yani ziyaret edilen bir site eklentinin "is sunucusunu" ele gecirebilirdi.
      // Kapisi da koda gomulu tek bir dizeydi ('secret_server_bypass_token_2026').
      // config_role.html bu depoda YOK; onceki programin rol/yetki tesisatindan kalma.
      // Yerine gecen dogrulanmis yol registerPanel'dir (meta[name=x-rapor-panel] kapisi).

      // Faz FB-1: FB'de kimlik SORGUDA olabilir -> '?' ile kesersek permalink.php/photo.php/
      // watch gonderileri ayirt edilemez. FB icin sorguyu KORU (kanonik forma indirgeyerek).
      let _plat = xPlatformOf(tab.url);
      // Faz TT-1: TikTok'ta sorgu (is_from_webapp, web_id) atilir + host normalize edilir.
      let temizUrl = (_plat === 'fb') ? xFbCanonical(tab.url)
                   : (_plat === 'tt') ? xTtCanonical(tab.url)
                   : (_plat === 'yt') ? xYtCanonical(tab.url)   // Faz YT-1: kimlik SORGUDA
                   : tab.url.split('?')[0];
      let urlObj;
      try {
        urlObj = new URL(temizUrl);
      } catch(e) {
        return;
      }
      
      let path = urlObj.pathname;
      let isInstagramPost = /^https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel)\/[^/]+/i.test(temizUrl);
      let isFacebookPost = xIsFbPostUrl(temizUrl);   // Faz FB-1
      let isTiktokPost = xIsTtPostUrl(temizUrl);     // Faz TT-1
      let isYoutubePost = xIsYtPostUrl(temizUrl);    // Faz YT-1
      let tivitMi = /^https?:\/\/(?:x|twitter)\.com\/[^/]+\/status\/\d+/.test(temizUrl) || isInstagramPost || isFacebookPost || isTiktokPost || isYoutubePost;
      // [IG ILK-YUK FIX] IG per-gönderi butonu (/p/,/reel/ + modal) icin widget+poller'in HAZIR
      // olmasi gerekir. Eskiden widget yalniz /p/,/reel/'de enjekte oluyordu -> anasayfadan bir
      // gönderiye SPA ile gecince (URL /p/ olur ama render yarisir) buton ILK ACILISTA gelmiyor,
      // F5 gerekiyordu. Cozum: TUM IG icerik sayfalarinda enjekte et (dock gizli yedek, buton
      // zaten yalniz modal+/p/'de gate'li) -> 700ms poller hep calisir, gönderi acilinca aninda
      // yakalar. Giris/DM/checkpoint vb. HARIC.
      let isInstagramGenel = /(?:^|\.)instagram\.com$/i.test(urlObj.hostname)
        && !/^\/(?:accounts|challenge|checkpoint|direct|emails|session|oauth|developer|api|legal|about|privacy|terms)(?:\/|$)/i.test(path);
      // [FB ANASAYFA FIX] FB per-gönderi butonu (⋯'in soluna, [[tekli-ss-butonlari]]) icin widget+poller
      // ANASAYFA FEED'inde + profil/grup/sayfa/watch'ta da HAZIR olmali. Eskiden widget YALNIZ FB POST
      // sayfalarinda (isFacebookPost) enjekte oluyordu -> anasayfadaki kartlara buton gelmiyordu. Cozum:
      // IG'deki isInstagramGenel gibi TUM FB icerik yuzeylerinde enjekte et (dock gizli yedek; buton
      // zaten yalniz gercek gönderi ⋯'i gorulunce cikar). Giris/checkpoint/mesaj/statik sayfalar HARIC.
      let isFacebookGenel = xIsFbHost(urlObj.hostname)
        && !/^\/(?:login|checkpoint|recover|reg|help|policies|privacy|terms|legal|about|settings|messages|oauth|dialog|sharer|plugins|ajax|api)(?:[/.]|$)/i.test(path);
      let retweetSayfasiMi = temizUrl.endsWith('/retweets') || temizUrl.endsWith('/reposts') || temizUrl.endsWith('/quotes') || temizUrl.endsWith('/likes');
      // v3.88: FOTOGRAF/medya alt sayfasi (x.com/user/status/123/photo/1, /media). tivitMi
      // regex'i ONEK eslestigi icin bunlari da yakaliyor -> widget aciliyordu; kullanici
      // istemedi. Widget bu sayfalarda ACILMAZ (asagida gecerlilik kontrolunde disliyoruz).
      let fotografMi = /\/status\/\d+\/(?:photo|media|video)(?:\/|$)/i.test(temizUrl);
      // v3.80: X PROFIL sayfasi. "Rapora Ekle" idle widget'i profilde de gorunsun diye
      // (v3.72'de widget.js icine eklenmisti ama background widget.js'i PROFILE enjekte
      // etmiyordu -> profilde hic acilmiyordu). Tespit widget.js'teki profilMi ile AYNI.
      // [GÖRÜNTÜX İLE RAPORLA #1/#4]: profil KÖK + ALT-SEKMELERI (all/with_replies/reposts/
      // media/highlights/superfollows/affiliates) -> widget enjekte edilsin (buton + /all'a
      // yonlendirme hepsinde calissin; widget.js'teki profilMi ile AYNI).
      let profilMi = false;
      try {
        const _pm = temizUrl.match(/^https?:\/\/(?:x|twitter)\.com\/([^/?#]+)(?:\/(all|with_replies|reposts|media|highlights|superfollows|affiliates))?\/?$/i);
        const _rez = ["home","explore","notifications","messages","search","i","settings",
                      "compose","hashtag","login","logout","signup","share","intent",
                      "tos","privacy","about","download","jobs","developer"];
        if (_pm && _pm[1] && _rez.indexOf(_pm[1].toLowerCase()) === -1) profilMi = true;
      } catch (e) {}
      // [KEŞFET GELİŞMİŞ ARAMA] /explore VE /search -> widget.js enjekte edilsin (sol-nav yeşil ARAMA butonu +
      // popup orada çalışır; Ara'ya basınca /search?q='e gidilir, orada da refine edilebilmeli).
      let kesfetMi = /^https?:\/\/(?:x|twitter)\.com\/(?:explore|search)(?:\/|\?|#|$)/i.test(temizUrl);

      // [TIK SECIM / Step 2] "tweet olan her yer HARIC tweet detay" -> tik ikonlari icin widget.js
      // ANASAYFA ve diger tweet-tasiyan yuzeylere de enjekte edilmeli (eskiden yalniz status/profil/
      // explore/search). Tik'in kendisi /status/ (tweet detay) sayfasinda widget icinde BASTIRILIR,
      // ama enjeksiyon orada zaten var (mevcut "Rapora Ekle" butonu). Burada EKSIK olan yuzeyleri acariz:
      //   /home, /notifications, /i/bookmarks, /i/lists/*, /i/communities/*, /hashtag/*
      let homeMi = /^https?:\/\/(?:x|twitter)\.com\/home(?:\/|\?|#|$)/i.test(temizUrl);
      let digerTweetYuzeyiMi = /^https?:\/\/(?:x|twitter)\.com\/(?:notifications|i\/bookmarks|i\/lists\/|i\/communities\/|hashtag\/)/i.test(temizUrl);

      let storageKey = `x_profil_gorevi_${tabId}`;

      chrome.storage.local.get([storageKey], (result) => {
        try {
          let gorev = result[storageKey];

          // [SPLASH NÖBETÇİSİ] Aktif word_taramasi + bir X /status/ sekmesi: 'complete' gelmeden takılırsa
          // (siyah X-splash) sınırlı kez + backoff reload. Sağlıklı sayfa <5sn'de 'complete' verir -> nöbet
          // temizlenir, reload OLMAZ. Yalnız GERÇEKTEN takılan sekme reload edilir (en çok 8 kez ~13 dk).
          try {
            if (_xSplashNobetAcik) {
              // Kapsam: tweet (/status/) VE profil (x.com/<handle>) + her X sayfası -> scan hangi tür
              // hedefte takılırsa takılsın yakala (kullanıcı örneği: x.com/nafizane profili splash'ta asılı).
              var _wtXSayfa = /^https?:\/\/(?:x|twitter)\.com\//i.test(temizUrl);
              var _wtAktif = !!(gorev && gorev.aktif && gorev.asama === "word_taramasi");
              if (_wtAktif && _wtXSayfa) {
                if (changeInfo.status === 'complete') {
                  _xSplashNobetTemizle(tabId);   // sayfa yüklendi -> nöbet biter (reload yok)
                } else {
                  // hedef = kuyruğun başındaki link (profil VEYA tweet). Takılınca ORAYA yeniden-git:
                  // splash'ta ise aynı URL = reload; /home'a bounce olduysa hedefe geri döner (v3.67'de
                  // silinen "anasayfadan hedefe yönlendir" toparlamasının yükleme-nöbetçili karşılığı).
                  var _hedef = (gorev.kuyruk && gorev.kuyruk.length > 0) ? (gorev.kuyruk[0].url || gorev.kuyruk[0]) : (gorev.aktifTivitUrl || "");
                  var _w = _xSplashWatch[tabId] || (_xSplashWatch[tabId] = { reloads: 0, timer: null });
                  if (_w.timer) clearTimeout(_w.timer);
                  var _sure = Math.min(120000, 45000 + _w.reloads * 25000);   // 45s,70s,95s,120s... backoff
                  _w.timer = setTimeout(function () {
                    _w.timer = null;
                    if (_w.reloads < 8) {
                      _w.reloads++;
                      logToServer(`[splash-nobet] X sayfasi yuklenemeden takildi -> hedefe yeniden-git (${_w.reloads}/8). hedef: ${_hedef || temizUrl}`);
                      try { if (_hedef) chrome.tabs.update(tabId, { url: _hedef }); else chrome.tabs.reload(tabId); } catch (e) {}
                    } else {
                      logToServer(`[splash-nobet] 8 deneme yetmedi -> nobet birakildi. URL: ${temizUrl}`);
                      _xSplashNobetTemizle(tabId);
                    }
                  }, _sure);
                }
              } else {
                _xSplashNobetTemizle(tabId);   // bu sekmede aktif word_taramasi yok -> nöbeti bırak
              }
            }
          } catch (e) {}

          // FB DOGRULAMA EKRANI -> TARAMAYI ANINDA DURDUR (kullanici onayi 2026-07-17).
          // Eslestirme mantigindan ONCE: checkpoint URL'i hedefle eslesmez, dolayisiyla
          // asagidaki "eslesmedi" dali calisir ve gorev ya yeniden yonlendirilir ya da
          // asili kalir; ikisi de FB'ye baski yapmaya DEVAM etmek demektir.
          // Widget'a konamazdi: widgetiFirlat yalnizca URL ESLESIRSE cagriliyor, yani
          // checkpoint sayfasinda widget hic enjekte edilmiyor -> kontrol calismazdi.
          if (gorev && gorev.aktif && xIsFbCheckpointUrl(tab.url)) {
            logToServer(`[Facebook] DOGRULAMA EKRANI ALGILANDI (${path}) — tarama DURDURULUYOR. `
                      + `Devam etmek hesap riskini artirir. Lutfen facebook.com'da dogrulamayi `
                      + `tamamlayip taramayi yeniden baslatin.`);
            // v3.66: sebebi PANELE de bildir. Onceden yalnizca logToServer'a yaziliyordu,
            // yani sebep Docker logunda kaliyordu ve kullanici panelde "tarama bitti"
            // gibi bir sonuc goruyordu. TikTok captcha'sinda ayni kusur sahada yasandi.
            taramaDurduBildir(null, "Facebook doğrulama ekranı çıktı — tarama durduruldu. "
                                  + "facebook.com'da doğrulamayı tamamlayıp taramayı yeniden başlatın.");
            chrome.storage.local.remove(storageKey, () => {
              chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (cfg) => {
                resetServerJobReliable(cfg.server_origin);
              });
            });
            return;
          }

          if (gorev && gorev.aktif) {
            let eslesiyor = false;

            // SILINDI (v3.67): "profil_taramasi" ve "detayli_tarama" dallari. Karsiliklari
            // widget.js'te v3.65'te silindi, isi kuran processServerJob dallari da bu commit'te.
            if (gorev.asama === "word_taramasi") {
              // word_taramasi: kuyrukta sıradaki URL ile karşılaştır
              let normTemiz = normalizeUrl(temizUrl);
              let hedefUrl = (gorev.kuyruk && gorev.kuyruk.length > 0) ? (gorev.kuyruk[0].url || gorev.kuyruk[0]) : (gorev.aktifTivitUrl || "");
              let normHedef = normalizeUrl(hedefUrl);
              if (normTemiz === normHedef || normTemiz.startsWith(normHedef)) {
                eslesiyor = true;
              } else if (xPlatformOf(tab.url) === 'fb') {
                // Faz FB-2: FB /share/{p|v|r}/{kod} linklerini GERCEK gonderiye YONLENDIRIR.
                // SAHA (2026-07-16): kuyrukta /share/v/14jeAjQz7ZP vardi, FB
                //   /reel/2052772415581354/?rdid=...&share_url=https%3A%2F%2F...%2Fshare%2Fv%2F14jeAjQz7ZP
                // adresine goturdu -> duz karsilastirma "eslesmedi" dedi, widget HIC firlatilmadi.
                // FB neyse ki orijinal linki ?share_url= parametresinde TASIYOR.
                // DIKKAT: temizUrl sorgusuz (FB kanonigi) -> share_url icin TAM tab.url gerekli.
                let _suVar = false;
                try {
                  const _su = new URL(tab.url).searchParams.get('share_url');
                  if (_su) {
                    // share_url VARSA BELIRLEYICIDIR: eslesmiyorsa BASKA bir gonderidesin ->
                    // asagidaki yedege DUSME (yoksa yanlis gonderiyi "ulastik" sayip YANLIS
                    // gorseli dogru link altinda rapora koyariz — sessiz ariza).
                    _suVar = true;
                    if (normalizeUrl(_su) === normHedef) {
                      eslesiyor = true;
                      logToServer(`[onUpdated] FB yonlendirmesi share_url ile DOGRULANDI. hedef=${normHedef} -> gercek=${normTemiz}`);
                    } else {
                      logToServer(`[onUpdated] FB share_url BASKA gonderiyi isaret ediyor, eslesme YOK. share_url=${_su} hedef=${normHedef}`);
                    }
                  }
                } catch (e) {}
                // share_url YOKSA: hedef /share/... idi ve simdi bir FB GONDERI sayfasindayiz
                // -> FB yonlendirmis kabul et.
                if (!eslesiyor && !_suVar && /\/share\/[pvr]\//i.test(normHedef) && xIsFbPostUrl(temizUrl)) {
                  eslesiyor = true;
                  logToServer(`[onUpdated] FB /share/ yonlendirmesi kabul edildi (share_url yok). hedef=${normHedef} -> gercek=${normTemiz}`);
                }
              }
            }
            if (eslesiyor) {
              logToServer(`[onUpdated] URL eşleşti, widget fırlatılıyor. tabId=${tabId}, url=${temizUrl}`);
              widgetiFirlat(tabId);
            } else {
              // Eşleşmiyor ise transient veya login/home durumlarına göre yönlendirme yap ya da iptal et
              let lowerUrl = tab.url.toLowerCase();
              let isTransient = false;
              let isHomeOrRoot = false;
              
              if (lowerUrl.startsWith('chrome://') || lowerUrl.startsWith('chrome-extension://') || lowerUrl === 'about:blank') {
                isTransient = true;
              } else {
                try {
                  let urlObj = new URL(lowerUrl);
                  // Faz FB-1: FB eklenmezse her FB gezinmesi 'gecici sayfa' sayilir ->
                  // gorev NE iptal edilir NE ilerler, SONSUZA KADAR asili kalir.
                  // Faz TT-1: tiktok EKLENMEZSE her TikTok gezinmesi 'gecici sayfa' sayilir ->
                  // gorev NE iptal edilir NE ilerler, SONSUZA KADAR asili kalir (FB'de yasandi).
                  const isTargetHost = urlObj.hostname.includes('x.com') || urlObj.hostname.includes('twitter.com') || urlObj.hostname.includes('instagram.com') || xIsFbHost(urlObj.hostname) || xIsTtHost(urlObj.hostname) || xIsYtHost(urlObj.hostname);
                  if (!isTargetHost) {
                    isTransient = true;
                  } else {
                    let path = urlObj.pathname;
                    if (path === '/' || path === '/home') {
                      isHomeOrRoot = true;
                    } else if (path.includes('/login') || path.includes('/signup') || path.includes('/logout') || path.includes('/flow/')) {
                      isTransient = true;
                    }
                  }
                } catch(e) {
                  isTransient = true;
                }
              }
              
              if (isHomeOrRoot) {
                // Kullanıcı giriş yaptı veya anasayfaya yönlendi. Hedef URL'ye tekrar yönlendir.
                // SILINDI (v3.67): profil_taramasi / detayli_tarama / arama_taramasi
                // yonlendirme dallari. Ucu de olu asamalara aitti.
                //
                // BILINCLI OLARAK BOS BIRAKILDI, blok KALDIRILMADI. Sebep: bu 'isHomeOrRoot'
                // dali, /home'a dusen bir gorevin ASAGIDAKI iptal/asili-kalma mantigina
                // dusmesini ENGELLIYOR. Blogu komple silmek DAVRANIS DEGISTIRIRDI.
                //
                // ACIK BOSLUK: canli yol olan "word_taramasi" icin burada bir yonlendirme
                // HIC YOKTU (eski kodda da yoktu) -> targetUrl bos kalir, hicbir sey olmaz.
                // Yani bir Word taramasi sirasinda sekme /home'a duserse gorev kendini
                // toparlamaz. Bu bir REGRESYON DEGIL, onceden beri boyle; ama artik gorunur.
                // Duzeltmek isterse: targetUrl = kuyrugun basindaki URL. Ayri bir is olarak
                // ele alinmali (sonsuz yonlendirme dongusu riski olculmeden eklenmemeli).
                let targetUrl = "";
                if (targetUrl) {
                  logToServer(`[onUpdated] Anasayfadan hedef URL'ye yönlendiriliyor: ${targetUrl}`);
                  chrome.tabs.update(tabId, { url: targetUrl });
                }
              } else if (!isTransient) {
                // Sunucu görevlerinde çerez eksikliği, yönlendirmeler veya sayfa geçişleri nedeniyle
                // görevin kazayla iptal edilmesini önlüyoruz.
                if (gorev.is_server_job) {
                  // Faz FB-2 TANI: "eslesmedi" tek basina sebebi soylemiyor. Asama ve
                  // karsilastirilan iki degeri de yaz ki tahmin yurutmeyelim.
                  let _dbg = "";
                  try {
                    if (gorev.asama === "word_taramasi") {
                      const _h = (gorev.kuyruk && gorev.kuyruk.length > 0)
                        ? (gorev.kuyruk[0].url || gorev.kuyruk[0]) : (gorev.aktifTivitUrl || "");
                      _dbg = ` | TANI asama=${gorev.asama}`
                           + ` kuyrukLen=${gorev.kuyruk ? gorev.kuyruk.length : 0}`
                           + ` kuyruk0tip=${(gorev.kuyruk && gorev.kuyruk[0]) ? (gorev.kuyruk[0].type || 'string') : '-'}`
                           + ` normTemiz="${normalizeUrl(temizUrl)}"`
                           + ` normHedef="${normalizeUrl(_h)}"`
                           + ` hamHedef="${_h}"`
                           + ` temizUrl="${temizUrl}"`;
                    } else {
                      _dbg = ` | TANI asama=${gorev.asama} (word_taramasi DEGIL!)`
                           + ` profilAdi=${gorev.profilAdi || '-'}`;
                    }
                  } catch (e) { _dbg = " | TANI-hata: " + (e.message || e); }
                  logToServer(`[onUpdated] URL eşleşmedi ama sunucu görevi olduğu için iptal edilmedi. URL: ${tab.url}${_dbg}`);
                } else {
                  logToServer(`[onUpdated] Kullanıcı başka sayfaya gittiği için görev iptal edildi. URL: ${tab.url}`);
                  chrome.storage.local.remove(storageKey);
                }
              } else {
                logToServer(`[onUpdated] Geçici sayfa (login/flow vb.) algılandı, görev bekletiliyor. URL: ${tab.url}`);
              }
            }
          } else {
            // Idle modda widget: tekil tweet sayfasi VEYA X profil sayfasi (v3.80).
            // "Rapora Ekle" ikisinde de calisir; RT/quotes/likes gibi alt sayfalar HARIC.
            // (Eskiden yalniz tweet sayfasiydi -> profilde widget hic acilmıyordu.)
            // v3.88: fotograf/medya alt sayfalari HARIC. Ayrica GECERSIZ sayfaya (anasayfa,
            // foto, alakasiz) gidilince mevcut widget KALDIRILIR -> SPA gezinmede widget
            // yanlis sayfada kalmaz (kullanici: profil/tweet widget'i baska sayfaya gidince kapansin).
            // [KULLANICI: GörüntüX nav butonu X'in HER sayfasında olsun — istisnasız] x.com/twitter.com'un TÜM
            // sayfalarında widget enjekte et (foto/medya alt-sayfası hariç; orada sol-nav zaten yok). Nav butonu her
            // yerde çıkar; tik/yakalama gibi diğer özellikler sayfa-İÇİNDE kendi koşullarıyla gating'li kalır.
            const xHostMu = /(?:^|\.)(?:x|twitter)\.com$/i.test(urlObj.hostname);
            // [YT/TT IDLE ENJEKSIYON FIX @bddf4d7-regresyonu] bddf4d7 ("nav X'in HER sayfasinda") bu kosuldaki
            // tivitMi'yi xHostMu ile degistirince YouTube+TikTok idle enjeksiyonu DUSTU: tivitMi
            // (isYoutubePost || isTiktokPost)'u da kapsiyordu; X -> xHostMu, IG/FB -> kendi *Genel bayraklarina
            // tasindi ama YT/TT tasinMADI -> /watch'ta "Rapora Ekle" butonu HIC gelmiyordu (widget hic enjekte
            // edilmiyor). isYoutubePost/isTiktokPost ZATEN hesapli (ustte); whitelist'e geri eklemek bddf4d7
            // oncesi (calisan) davranisi aynen geri getirir. Buton zaten /watch'ta (xYtButonKur) gate'li.
            const _gecerliWidgetSayfasi = (((xHostMu || isInstagramGenel || isFacebookGenel || isYoutubePost || isTiktokPost) && !fotografMi));
            if (_gecerliWidgetSayfasi) {
              chrome.storage.local.get({ otoWidgetAc: true }, (res) => {
                if (res.otoWidgetAc) {
                  widgetiFirlat(tabId);
                }
              });
            } else {
              widgetiGizle(tabId);   // gecersiz sayfa -> varsa widget'i kaldir
            }
          }
        } catch (innerErr) {
          logToServer(`[onUpdated storage callback error] ${innerErr.stack || innerErr}`);
        }
      });
    }
  } catch (outerErr) {
    logToServer(`[onUpdated outer error] ${outerErr.stack || outerErr}`);
  }
});

// v3.66: "tarama NEDEN durdu" bilgisini panele ilet (captcha / checkpoint).
// MODUL SEVIYESINDE tanimli olmasi ZORUNLU: iki ayri kapsamdan cagriliyor —
// onMessage dinleyicisi (TikTok captcha, widget uzerinden) ve tabs.onUpdated
// dinleyicisi (Facebook checkpoint, widget hic enjekte edilmeden).
// Kanal, localImage'in kullandigi yolun aynisi: SW -> bridge.js -> postMessage -> panel.
// panelTabId verilmezse depodaki panel_tab_id kullanilir (FB checkpoint yolu boyle cagirir).
function taramaDurduBildir(panelTabId, sebep) {
  const gonder = (tid) => {
    if (!tid) return;
    try {
      chrome.tabs.sendMessage(tid, { action: "taramaDurdu", sebep: sebep }, () => {
        if (chrome.runtime.lastError) { /* panel dinlemiyorsa sessiz gec */ }
      });
    } catch (e) { /* ignore */ }
  };
  if (panelTabId) { gonder(panelTabId); return; }
  chrome.storage.local.get(['panel_tab_id'], (r) => gonder(r && r.panel_tab_id));
}

// v3.75: "Rapora Ekle" YEREL GORSEL kuyrugu. Gorseller SUNUCUYA GITMEZ; tarayicidaki
// IndexedDB'de (panel sayfasi) tutulur. Yerel depo panel sayfasinda yasadigi icin:
//  - Panel ACIKSA gorsel hemen teslim edilir.
//  - Panel KAPALIYSA gorsel burada (chrome.storage.local) BEKLETILIR ve panel ARKA PLANDA
//    acilir (kullanici X'te kalir, active:false); panel yuklenip registerPanel'e gelince
//    flushPendingLocalImages ile teslim edilir. (unlimitedStorage izni var -> boyut sorunu yok.)
function queueLocalImage(link, dataUrl, origin) {
  chrome.storage.local.get(['pending_local_images'], (r) => {
    let q = (r && r.pending_local_images) || [];
    q = q.filter(x => x.link !== link);   // ayni link -> guncelle
    q.push({ link: link, dataUrl: dataUrl });
    chrome.storage.local.set({ pending_local_images: q }, () => {
      flushPendingLocalImages(origin);
    });
  });
}

function flushPendingLocalImages(origin) {
  chrome.storage.local.get(['pending_local_images', 'panel_tab_id', 'server_origin'], (r) => {
    const q = (r && r.pending_local_images) || [];
    if (!q.length) return;
    const panelTabId = r.panel_tab_id;
    const teslim = (tid) => {
      let kalan = [], bekleyen = q.length;
      const bitir = () => { chrome.storage.local.set({ pending_local_images: kalan }); };
      q.forEach(item => {
        try {
          chrome.tabs.sendMessage(tid, { action: "localImage", link: item.link, dataUrl: item.dataUrl, mime: "" }, () => {
            const err = chrome.runtime.lastError;
            if (err) kalan.push(item);   // teslim olmadi -> kuyrukta kalsin
            if (--bekleyen === 0) bitir();
          });
        } catch (e) { kalan.push(item); if (--bekleyen === 0) bitir(); }
      });
    };
    const gxOrigin = origin || r.server_origin;
    if (panelTabId) {
      // Sekme yasiyor mu DEGIL -> HALA GX mi? (bayat panel_tab_id: ayni sekmede GX->CY). Degilse teslim ETME.
      _panelGecerli(panelTabId, gxOrigin, (ok) => {
        if (ok) { teslim(panelTabId); }
        else {
          // Bayat/yanlis panel -> id'yi birak, gercek GX'i ac. Ogeler KUYRUKTA kalir; GX kaydolunca
          // (registerPanel flush) + periyodik retry ile KESIN teslim -> gorsel/video KAYBOLMAZ.
          chrome.storage.local.remove('panel_tab_id', () => {});
          openPanelBackground(gxOrigin);
        }
      });
    } else {
      openPanelBackground(gxOrigin);
    }
  });
}

// [GX LINK RAPORU] Capture'SIZ sadece-link raporu: panel kapaliyken queue'da (gx_pending_linkrapor) bekler,
// panel acilip KAYDOLUNCA (registerPanel -> flush) teslim edilir (yerel-gorsel akisinin AYNISI). Teslim olunca
// panel ONE getirilir (admin raporu hemen gorsun) ve kuyruktan silinir. Bayat (>5 dk) -> birak.
var _gxLinkRaporTeslimTs = 0;   // [GX LINK RAPORU] cift-teslim kilidi: o an teslim edilen/edilmekte olan yukun ts'i. registerPanel/finalizeAsPanel
                                // BIRDEN COK kez tetiklenebilir (flushPendingLocalImages de bu yuzden idempotent) -> iki flush AYNI yuku teslim etmesin.
function flushPendingLinkRapor(origin) {
  chrome.storage.local.get(['gx_pending_linkrapor', 'panel_tab_id', 'server_origin'], (r) => {
    const p = r && r.gx_pending_linkrapor;
    if (!p) return;
    if (p.ts && (Date.now() - p.ts) > 300000) { chrome.storage.local.remove('gx_pending_linkrapor'); return; }
    const _ts = p.ts || 0;
    const gxOrigin = origin || r.server_origin;
    const teslim = (tid) => {
      if (_ts && _gxLinkRaporTeslimTs === _ts) return;   // ATOMIK cift-teslim engeli (sendMessage'tan HEMEN once; tek is-parcacigi -> ikinci teslim buradan doner)
      _gxLinkRaporTeslimTs = _ts;                         // CLAIM
      try {
        chrome.tabs.sendMessage(tid, { action: "gxProfilLinkRaporPanel", urls: p.urls || [], items: p.items || [], handle: p.handle || "", ad: p.ad || "" }, () => {
          const err = chrome.runtime.lastError;
          if (!err) {
            chrome.storage.local.remove('gx_pending_linkrapor');   // teslim -> kuyruktan sil
            try { chrome.tabs.update(tid, { active: true }); } catch (_) {}
            try { chrome.tabs.get(tid, (t) => { try { if (t && t.windowId != null) chrome.windows.update(t.windowId, { focused: true }); } catch (_) {} }); } catch (_) {}
          } else {
            _gxLinkRaporTeslimTs = 0;   // teslim OLMADI -> claim'i birak, sonraki register/flush tekrar denesin (yuk kuyrukta kalir)
          }
        });
      } catch (e) { _gxLinkRaporTeslimTs = 0; }
    };
    const panelTabId = r.panel_tab_id;
    if (panelTabId) {
      _panelGecerli(panelTabId, gxOrigin, (ok) => {
        if (ok) { teslim(panelTabId); }
        else { chrome.storage.local.remove('panel_tab_id', () => {}); openPanelBackground(gxOrigin); }   // bayat id -> birak + gercek GX'i ac
      });
    } else {
      openPanelBackground(gxOrigin);   // panel yok -> ac; kaydolunca register flush teslim eder
    }
  });
}

// [RT VİDEO] Panele video teslim (görsel akışının AYNISI). Panel kapalıysa pending_videos'ta bekler,
// panel arka planda açılır, flush ile teslim edilir (unlimitedStorage -> boyut OK). Teslim sonrası temizlenir.
function queueVideo(dataUrl, name, origin) {
  chrome.storage.local.get(['pending_videos'], (r) => {
    let q = (r && r.pending_videos) || [];
    q.push({ dataUrl: dataUrl, name: name || '', ts: Date.now() });
    chrome.storage.local.set({ pending_videos: q }, () => { flushPendingVideos(origin); });
  });
}
function flushPendingVideos(origin) {
  chrome.storage.local.get(['pending_videos', 'panel_tab_id', 'server_origin'], (r) => {
    const q = (r && r.pending_videos) || [];
    if (!q.length) return;
    const panelTabId = r.panel_tab_id;
    const teslim = (tid) => {
      let kalan = [], bekleyen = q.length;
      const bitir = () => { chrome.storage.local.set({ pending_videos: kalan }); };
      q.forEach(item => {
        try {
          chrome.tabs.sendMessage(tid, { action: "localVideo", dataUrl: item.dataUrl, name: item.name, ts: item.ts }, () => {
            const err = chrome.runtime.lastError;
            if (err) kalan.push(item);
            if (--bekleyen === 0) bitir();
          });
        } catch (e) { kalan.push(item); if (--bekleyen === 0) bitir(); }
      });
    };
    const gxOrigin = origin || r.server_origin;
    if (panelTabId) {
      // Sekme yasiyor mu DEGIL -> HALA GX mi? (bayat panel_tab_id: ayni sekmede GX->CY). Degilse teslim ETME.
      _panelGecerli(panelTabId, gxOrigin, (ok) => {
        if (ok) { teslim(panelTabId); }
        else {
          // Bayat/yanlis panel -> id'yi birak, gercek GX'i ac. Ogeler KUYRUKTA kalir; GX kaydolunca
          // (registerPanel flush) + periyodik retry ile KESIN teslim -> gorsel/video KAYBOLMAZ.
          chrome.storage.local.remove('panel_tab_id', () => {});
          openPanelBackground(gxOrigin);
        }
      });
    } else {
      openPanelBackground(gxOrigin);
    }
  });
}

// [VIDEOX] Video'matik videoları AYRI kuyruk -> video_panel_tab_id'ye (localVideoX). VideoX kapalıysa pending kalır;
// VideoX açılıp registerVideoPanel gelince ya da periyodik retry'da teslim edilir. (GörüntüX 1-günlük akışından bağımsız.)
function queueVideoX(dataUrl, name, origin, splitler, hizlar) {
  chrome.storage.local.get(['pending_videox'], (r) => {
    let q = (r && r.pending_videox) || [];
    q.push({ dataUrl: dataUrl, name: name || '', ts: Date.now(), splitler: (Array.isArray(splitler) ? splitler : []), hizlar: (Array.isArray(hizlar) ? hizlar : []) });
    chrome.storage.local.set({ pending_videox: q }, () => { flushPendingVideoX(); });
  });
}
// [ÇİFT-TESLİM FIX] Eşzamanlı flush'lar (queueVideoX-sonrası + videoxGit→register + 3.5sn retry) AYNI pending
// item'ı, biri pending'i temizlemeden (sendMessage callback async) TEKRAR gönderip Videolarım'a 2 kayıt yazıyordu
// (oto-render biri 'busy' atlanınca ham kopya silinmeden kalıyor -> "2 video, biri daha uzun"). Bellek-içi kilit
// flush'ları SERİLEŞTİRİR (MV3 SW tek-thread; SW ölürse kilit sıfırlanır -> takılma yok). Teslim-sonrası-onay (kayıp yok) KORUNUR.
var _vxFlushAktif = false;
function flushPendingVideoX() {
  if (_vxFlushAktif) return;
  chrome.storage.local.get(['pending_videox', 'video_panel_tab_id'], (r) => {
    const q = (r && r.pending_videox) || [];
    if (!q.length) return;
    const vtid = r.video_panel_tab_id;
    if (!vtid) return;
    chrome.tabs.get(vtid, (t) => {
      if (chrome.runtime.lastError || !t) return;
      if (_vxFlushAktif) return;   // get async -> iki flush buraya düşmesin (ilk true yapar, ikinci döner)
      _vxFlushAktif = true;
      let kalan = [], bekleyen = q.length;
      const bitir = () => { chrome.storage.local.set({ pending_videox: kalan }, () => { _vxFlushAktif = false; }); };   // [YARIŞ FIX] kilidi pending TEMİZLENDİKTEN sonra bırak -> sonraki flush (register/retry) bayat pending'i okuyup TEKRAR teslim etmesin
      q.forEach(item => {
        try {
          chrome.tabs.sendMessage(vtid, { action: "localVideoX", dataUrl: item.dataUrl, name: item.name, ts: item.ts, splitler: (item.splitler || []), hizlar: (item.hizlar || []) }, () => {
            const err = chrome.runtime.lastError;
            if (err) kalan.push(item);
            if (--bekleyen === 0) bitir();
          });
        } catch (e) { kalan.push(item); if (--bekleyen === 0) bitir(); }
      });
    });
  });
}

// [GÖRSEL KAYBI FIX] Teslim edilememiş (pending) görseller SONSUZA kalmasın -> periyodik RETRY.
// Kök sorun: ilk flush panel hazır değilken (tarama sırasında panel re-render/odak/navigasyon, ya da panel
// henüz registerPanel'e gelmemiş) başarısız olursa, yeniden-deneme YOKTU -> yalnız SONRAKİ queueLocalImage
// flush'ı tetikliyordu; son görsel takılırsa kalıcı kayıp (XLocalImages'e hiç yazılmaz -> snapshot boş -> kayıp).
// Bu retry: pending doluysa ~3.5sn'de bir flush dener -> panel hazır olunca (REOPEN dahil) KESİN teslim ->
// XLocalImages'e yazılır -> x-local-image-added -> oto-kayıt görseli snapshot'a alır. İdempotent (aynı link overwrite).
try {
  setInterval(() => {
    try {
      chrome.storage.local.get(['pending_local_images', 'pending_videos', 'pending_videox', 'pending_pdf_yakala'], (r) => {
        const q = (r && r.pending_local_images) || [];
        if (q && q.length) { flushPendingLocalImages(); }
        const qv = (r && r.pending_videos) || [];
        if (qv && qv.length) { flushPendingVideos(); }
        const qvx = (r && r.pending_videox) || [];
        if (qvx && qvx.length) { flushPendingVideoX(); }
        if (r && r.pending_pdf_yakala) { try { flushPendingPdf(); } catch (e) {} }   // [PDF WEBSHOT] panel hazır olunca teslim
      });
    } catch (e) {}
  }, 3500);
} catch (e) {}

// [PANEL BAYATLAMA FIX] panel_tab_id, AYNI sekmede GX->CY (portal/SSO) gecisiyle bayatlayabilir: sekme
// yasiyor ama artik GX DEGIL -> yakalama/toolbar yanlis sekmeye (CY) gider, gorsel sessizce DUSER.
// Cozum: panel_tab_id'yi KULLANMADAN ONCE origin'ini dogrula. Otorite = server_origin (gercek GX panelinin
// registerPanel'de yazdigi origin). Yeni domain SABIT-KODLANMAZ; GX adres degistirse de calisir.
function _ayniOrigin(url, origin) {
  try { const a = new URL(url), b = new URL(origin); return a.protocol === b.protocol && a.host === b.host; }
  catch (e) { return false; }
}
// [PANEL YOLU] Panel COK yolda sunulur (/, /<slug>, /r/<slug>, /<klasor>/<rapor>...). AMA ayni host'ta
// panel OLMAYAN yardimci/admin sayfalari da var (/teshis, /ayarlar, /gizlilik, /videox, /login). Panel
// tespiti yalniz host'a/origin'e bakip bunlari "panel" SANMASIN -> eski goToPanel /teshis sekmesini
// (ayni host) ONE ALIYORDU. Bu yollari panel-disi say -> /teshis acikken bile gercek panele gidilir.
var _GX_PANEL_DISI_YOL = /^\/(teshis|ayarlar|gizlilik|videox|login)(?:[\/?#]|$)/i;
function _gxPanelOlmayanYol(url) {
  try { return _GX_PANEL_DISI_YOL.test(new URL(url).pathname); } catch (e) { return false; }
}
// tabId yasiyor VE origin'i gxOrigin ile ayni mi? -> cb(gecerliMi, tab).
function _panelGecerli(tabId, gxOrigin, cb) {
  if (!tabId) { try { cb(false); } catch (e) {} return; }
  try {
    chrome.tabs.get(tabId, (t) => {
      if (chrome.runtime.lastError || !t) { try { cb(false); } catch (e) {} return; }
      try { cb(_ayniOrigin(t.url || t.pendingUrl || "", gxOrigin), t); } catch (e) {}
    });
  } catch (e) { try { cb(false); } catch (_) {} }
}

// Paneli ARKA PLANDA ac (active:false -> kullanici X'te kalir). Zaten bir panel sekmesi
// aciksa/yukleniyorsa YENISINI ACMA (birden cok tiklamada coklu sekme olmasin).
function openPanelBackground(origin) {
  let panelUrl = (origin || "https://goruntux.rgmedya.tr");
  chrome.tabs.query({}, (tabs) => {
    // Mevcut GX sekmesini ORIGIN ile bul. Eski ':3011' dev-portu kontrolu uretimde HIC eslesmiyordu
    // -> her tiklamada/teslimde yeni sekme aciliyordu. Origin karsilastirmasi hem dev hem prod calisir.
    // [TESHIS CAKISMASI FIX] /teshis vb. panel-disi sayfalar AYNI origin -> "panel zaten var" SANILMASIN.
    const varOlan = tabs.find(t => _ayniOrigin(t.url || "", panelUrl) && !_gxPanelOlmayanYol(t.url || ""));
    if (varOlan) return;   // panel zaten var/yukleniyor
    chrome.tabs.create({ url: panelUrl, active: false }, () => { if (chrome.runtime.lastError) {} });
  });
}

// ===================== [CY TEMİZ KAYIT yardımcıları] =====================
var _cyRec = {};   // recId -> { tabId, ad }

function _cyCaptureEnjekte(tabId, cb) {
  try {
    chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, files: ['cy-capture.js'] }, function () {
      void chrome.runtime.lastError;   // bazi frame'lere enjekte basarisiz olabilir (zararsiz)
      if (cb) try { cb(); } catch (e) {}
    });
  } catch (e) { if (cb) try { cb(); } catch (_) {} }
}

// CY üst-frame'indeki bridge.js'e ilet -> o da sayfaya window.postMessage(CY_REC_STATUS) atar.
function _cyDurumYolla(tabId, recId, durum, mesaj) {
  if (!tabId) return;
  try { chrome.tabs.sendMessage(tabId, { action: "cyRecStatus", recId: recId, durum: durum, mesaj: mesaj || "" }, function () { void chrome.runtime.lastError; }); } catch (e) {}
}

function _cyDosyaAdi(ad) {
  var t = "";
  try {
    var d = new Date();
    var p = function (n) { return ("0" + n).slice(-2); };
    t = d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  } catch (e) {}
  var base = String(ad || "kayit").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "kayit";
  return t ? (base + " - " + t) : base;
}
// ========================================================================

// v3.88: GECERSIZ sayfada (anasayfa, foto, alakasiz) widget'i KALDIR. SPA gezinmede
// widget.js yeniden calismadigi icin eski widget kalabiliyordu; onUpdated her gezinmede
// tetiklendiginden burada temizliyoruz. xRaporLastUrl sifirlanir ki GECERLI sayfaya (hatta
// ayni tweet'e geri) donunce widget YENIDEN kurulabilsin (guard URL'e gore atlamasin).
function widgetiGizle(tabId) {
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    func: () => {
      try {
        var w = document.getElementById('gx-downloader-widget'); if (w) w.remove();
        var cb = document.getElementById('gx-w-cb-container'); if (cb) cb.remove();
        window.xRaporLastUrl = null;
      } catch (e) {}
    }
  }).catch(() => {});
}

function widgetiFirlat(tabId) {
  logToServer(`[widgetiFirlat] Başlatılıyor: tabId=${tabId}`);
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    func: (id) => { window.xRaporTabId = id; },
    args: [tabId]
  }).then(() => {
    // ASAMA 3 (v3.63 + v3.64): zincir SADELESTIRILDI ve kutuphaneler PAKETTEN CIKARILDI.
    // Eskiden sira su idi: tabId -> html2canvas.min.js -> xlsx.full.min.js -> widget.js.
    // Iki kutuphane de OLUYDU (olculdu: 'html2canvas(' cagrisi 0; 'XLSX.' yalnizca hic
    // cagrilmayan excelDosyasiOlustur icinde) AMA zincirli olduklari icin CANLI yolun
    // on kosuluydular — biri yuklenemezse widget.js HIC enjekte edilmiyordu. Bu yuzden
    // ikiye bolundu: v3.63 yalnizca zinciri kisaltti (dosyalar duruyordu), kullanici
    // sahada dogruladi, v3.64'te dosyalar + manifest kaydi + Excel ureticisi silindi.
    // tabId adimi KALIYOR: widget.js'teki captureAndCrop yolu window.xRaporTabId'yi
    // okuyor ve iki adim da ayni (varsayilan ISOLATED) world'de calisiyor, sira onemli.
    return chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ["widget.js"]
    });
  }).then(() => {
    logToServer(`[widgetiFirlat] widget.js başarıyla yüklendi!`);
  }).catch((err) => logToServer(`[widgetiFirlat] yükleme hatası: ${err.message || err}`));
}

// Clean up storage key when tab is closed to prevent stale tasks
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  let storageKey = `x_profil_gorevi_${tabId}`;
  chrome.storage.local.remove(storageKey);
  try { _xSplashNobetTemizle(tabId); } catch (e) {}   // [SPLASH NÖBETÇİSİ] sekme kapandı -> bekleyen reload timer'ını iptal et
});

// ----------------- MV3 SERVIS WORKER KEEPALIVE -----------------
// bridge.js (panel + x/instagram sayfaları) kalıcı bir port açar. Bağlı bir port olduğu
// sürece MV3 servis worker'ı SONLANDIRILMAZ. Böylece yoklama döngüsü ölmez ve tarama
// bittikten sonra yeni "Başlat" F5 beklemeden çalışır. Bağlantı gelince (ve SW yeni
// uyanmışsa) yoklama döngüsünü de yeniden kurarız.
chrome.runtime.onConnect.addListener((port) => {
  if (!port || port.name !== "x-rapor-keepalive") return;
  try {
    if (typeof startPolling === "function") startPolling();
  } catch (e) { /* ignore */ }
  // bridge.js her 15 sn ping gönderir. Bu mesaj olayı SW'yi canlı tutar; ayrıca her ping'de
  // yoklama döngüsünün ayakta olduğundan emin oluruz (tarama F5 beklemeden başlar).
  port.onMessage.addListener(() => {
    try {
      if (typeof startPolling === "function") startPolling();
      if (typeof checkServerJobs === "function") checkServerJobs();
    } catch (e) { /* ignore */ }
    try { port.postMessage({ t: "keepalive-pong" }); } catch (e) { /* ignore */ }
  });
  port.onDisconnect.addListener(() => {
    if (chrome.runtime.lastError) { /* ignore */ }
  });
});

// SILINDI (v3.62): configureStartupRole(). Acilista tum sekmeleri tarayip config_role.html
// arayan, bulursa server_origin'i o sayfanin origin'ine yazan fonksiyon. config_role.html
// bu depoda YOK -> islev olu, saldiri yuzeyi canliydi. Uc cagri yeri de asagida kaldirildi.

// Clear all tasks on startup or install to ensure a fresh session
chrome.runtime.onStartup.addListener(() => {
  temizleTumGorevler();
  startPolling();
});
chrome.runtime.onInstalled.addListener(() => {
  temizleTumGorevler();
  chrome.storage.local.get(['server_origin'], (res) => {
    const origin = (res.server_origin && res.server_origin.startsWith('http')) ? res.server_origin : "https://goruntux.rgmedya.tr";
    chrome.storage.local.set({
      browser_role: "word",
      server_origin: origin
    }, () => {
      startPolling();
    });
  });
});

// Run directly on script load (using session storage to detect fresh browser launch vs. service worker wakeup from suspension)
chrome.storage.session.get(["initialized"], (sessionRes) => {
  if (!sessionRes.initialized) {
    logToServer("[x-word] Fresh browser session detected. Initializing...");
    temizleTumGorevler();
    // SILINDI (v3.62): closeRestoredTabs() cagrisi — asagidaki nota bak.
    chrome.storage.local.get(['server_origin'], (res) => {
      const origin = (res.server_origin && res.server_origin.startsWith('http')) ? res.server_origin : "https://goruntux.rgmedya.tr";
      chrome.storage.local.set({
        browser_role: "word",
        server_origin: origin
      }, () => {
        chrome.storage.session.set({ initialized: true }, () => {
          startPolling();
        });
        // [ANLIK PANEL YESIL — ENABLE] chrome.runtime.onInstalled eklenti ETKINLESTIRILINCE (enable) TETIKLENMEZ
        // -> zaten-acik PANEL sekmesindeki bridge "dead orphan" kalir (data-gx-installed='false' takili,
        // ping atmaz) -> panel observer yesile donemez. SW fresh-start (enable VE tarayici-acilis) burada calisir:
        // PANEL (server_origin) sekmelerine bridge.js'i YENIDEN enjekte et -> installed 'false'->'true' gecisi ->
        // panel MutationObserver ANINDA yesil. YALNIZ server_origin (x.com'a dokunma -> tarayici-acilista cift-
        // enjeksiyon/listener riski yok). Panel sekmesinde cift-enjeksiyon zararsiz: eski orphan ping-taze gorup
        // YIELD eder (attr dovusu yok), panelde x.com mesaj protokolu olmadigindan listener'lar tetiklenmez.
        try {
          chrome.tabs.query({}, (tabs) => {
            for (const tab of (tabs || [])) {
              if (tab && tab.id != null && tab.url && tab.url.indexOf(origin) === 0) {
                chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["bridge.js"] }).catch(function () {});
              }
            }
          });
        } catch (e) {}
      });
    });
  } else {
    startPolling();
  }
});

function temizleTumGorevler() {
  chrome.storage.local.get(null, (allStorage) => {
    for (let key in allStorage) {
      if (key.startsWith('x_profil_gorevi_')) {
        chrome.storage.local.remove(key);
      }
    }
  });
}

// SILINDI (v3.62): closeRestoredTabs(). Taze tarayici oturumu algilandiginda
// chrome.tabs.query({}) ile TUM sekmeleri dolasip chrome:// disindaki HEPSINI kapatiyordu.
// Onceki urunun "adanmis sunucu tarayicisi" modelinden kalma: orada makine yalnizca is
// yapar, acilista temiz baslamasi mantiklidir. Kullanicinin GUNLUK tarayicisinda ise bu,
// Chrome her acildiginda geri yuklenen sekmelerin kaybi demekti.
// Yanindaki `is_server: true` varsayilanlari da ayni modelden geliyordu, onlar da kaldirildi.

let savedWindowStates = {};

// Web arayüzünden veya widget'tan gelen tarama başlatma / API isteklerini dinle
// captureVisibleTab, Chrome'un saniye-başı çağrı limitine ("MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND")
// takılınca hata döndürür. Çoklu gönderi taramasında bu, bir gönderinin ekran görüntüsüz atlanmasına
// yol açıyordu. Bu yardımcı, hata veya boş sonuç durumunda kısa bekleyip birkaç kez yeniden dener.
function captureVisibleWithRetry(windowId, opts, attempt, maxAttempts, cb) {
  try {
    chrome.tabs.captureVisibleTab(windowId, opts, (dataUrl) => {
      const err = chrome.runtime.lastError; // okumak, "unchecked error" uyarısını da bastırır
      const bos = !dataUrl || dataUrl.length < 1000;
      if ((err || bos) && attempt < maxAttempts) {
        const wait = 700; // limit ~2/sn olduğundan 700ms genelde yeterli
        logToServer(`[capture] Yakalama denemesi ${attempt}/${maxAttempts} başarısız (${err ? err.message : 'boş veri'}), ${wait}ms sonra tekrar...`);
        setTimeout(() => captureVisibleWithRetry(windowId, opts, attempt + 1, maxAttempts, cb), wait);
        return;
      }
      cb(err || null, dataUrl);
    });
  } catch (e) {
    if (attempt < maxAttempts) {
      setTimeout(() => captureVisibleWithRetry(windowId, opts, attempt + 1, maxAttempts, cb), 700);
    } else {
      cb({ message: e.message || String(e) }, null);
    }
  }
}

// --- EKLENTI ICERIK-HASH DAMGASI ---
// Manifest surumu 1.0'da DONUK (elle bump yok). Panelin "guncelle" uyarisini kod degisince
// yine de tetikleyebilmek icin, KENDI davranis dosyalarimizin (manifest + core JS) icerigini
// hash'leriz. Sunucu (app.py _eklenti_icerik_hash) AYNI dosyalari AYNI sirayla + 0x00 ayracla
// SHA-256'lar -> damgalar tutar (zip dosyalari AYNEN paketler). SW ic dosyalari getURL ile
// fetch'leyebilir. Bir kez hesaplanip onbellege alinir.
// ⚠DOSYA LISTESI/SIRASI app.py ile BIREBIR AYNI; degistirirsen IKISINI birden guncelle.
let _icerikHashCache = null;
async function _eklentiIcerikHash() {
  if (_icerikHashCache) return _icerikHashCache;
  const dosyalar = ["manifest.json", "bridge.js", "inject.js", "background.js", "widget.js", "webshot.js"];
  const chunks = [];
  for (const f of dosyalar) {
    try {
      const r = await fetch(chrome.runtime.getURL(f));
      chunks.push(new Uint8Array(await r.arrayBuffer()));
    } catch (e) {
      chunks.push(new Uint8Array(0));
    }
    chunks.push(new Uint8Array([0]));   // 0x00 ayrac (app.py h.update(b"\x00") ikizi)
  }
  let len = 0;
  for (const c of chunks) len += c.length;
  const all = new Uint8Array(len);
  let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.length; }
  const buf = await crypto.subtle.digest("SHA-256", all);
  _icerikHashCache = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 8);
  return _icerikHashCache;
}
// Damga = manifest surumu + icerik hash ("1.0·ab12cd34"). Hash hesaplanamazsa yalin surum
// (sunucu da ayni fallback -> tutar). app.py EKLENTI_SURUMU ile AYNI format.
async function _eklentiSurumDamga() {
  const v = chrome.runtime.getManifest().version;
  try {
    const h = await _eklentiIcerikHash();
    return h ? (v + "·" + h) : v;
  } catch (e) {
    return v;
  }
}

// ===================== AUTH DURUMU (giris + izinler) =====================
// SW tek otorite: goruntux /api/auth/me'yi (oturum cerezli) ceker; sonucu bellekte + storage'da tutar.
// Icerik scriptleri (widget.js) getAuthState mesajiyla okur (cross-origin fetch'i content script YAPAMAZ;
// yalniz SW host_permissions <all_urls> ile CORS'u asar). gx_auth_gate=false -> kapilar atlanir (bugunku davranis).
let _gxAuth = null;   // {loggedIn, perms:{extension,download,videox}, stamp, ts}

function _gxOrigin(cb) {
  chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (r) => {
    cb((r && r.server_origin) || "https://goruntux.rgmedya.tr");
  });
}

// [EKLENTI SURUM BILDIRIMI] SW, giris varken kurulu damgayi /api/auth/ext-report'a yollar -> admin panelde
// kullanicinin surumu PANEL ACILMADAN gorunur (eskiden yalniz goruntux paneli refreshStatus'ta bildiriyordu;
// kullanici yalniz X'te gezerken dusmuyordu). Ayni surum son ~45sn'de bildirildiyse atla (spam engel; ext_seen
// yine ~dakikada taze kalir -> admin "hangi kullanici aktif + hangi surum" gorur). original fetch + credentials.
let _gxSurumBildirimTs = 0, _gxSonBildirilenSurum = "";
function _gxEklentiSurumBildir(origin) {
  try {
    _eklentiSurumDamga().then((v) => {
      if (!v) return;
      var simdi = Date.now();
      if (v === _gxSonBildirilenSurum && (simdi - _gxSurumBildirimTs) < 45000) return;
      originalFetch(origin.replace(/\/+$/, "") + "/api/auth/ext-report", {
        method: "POST", credentials: "include", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: v })
      }).then((r) => { if (r && r.ok) { _gxSonBildirilenSurum = v; _gxSurumBildirimTs = simdi; } }).catch(() => {});
    }).catch(() => {});
  } catch (e) {}
}

// /api/auth/me'yi ORIGINAL fetch ile (wrapper'i atla) ama ELLE credentials:'include' ile cek.
function _gxAuthCek(cb) {
  _gxOrigin((origin) => {
    originalFetch(origin.replace(/\/+$/, "") + "/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.loggedIn !== "undefined") {
          _gxAuth = {
            loggedIn: !!d.loggedIn,
            locked: !!d.locked,   // [KILIT] hesap admin tarafindan kilitli mi -> tum eklenti yuzeyleri kapanir
            perms: (d.perms || { extension: false, download: false, videox: false }),
            req: (d.req || {}),   // [ERISIM TALEBI] bekleyen izin talepleri (req_*) -> widget izin modali kabul/reddi aninda yansitir
            yeni_sistem: !!d.yeni_sistem,   // [SURUM KANALI] iki-katmanli yayin: true -> yeni ozellikler (tik/video kanaryasi) aktif. Sunucu coz (admin daima / kanal 'genel')
            stamp: d.ext_latest_version || "",
            ts: Date.now()
          };
          try { chrome.storage.local.set({ gx_auth: _gxAuth }); } catch (e) {}
          // Giris varsa kurulu surumu bildir (panel acilmasini BEKLEMEDEN admin panele dussun).
          if (d.loggedIn) { try { _gxEklentiSurumBildir(origin); } catch (e) {} }
        } else if (!_gxAuth) {
          _gxAuth = { loggedIn: false, locked: false, perms: { extension: false, download: false, videox: false }, req: {}, yeni_sistem: false, stamp: "", ts: Date.now() };
        }
        if (cb) cb(_gxAuth);
      })
      .catch(() => {
        // Sunucuya ulasilamadi: onceki cache'i KORU (yoksa guvenli varsayilan = kilitli).
        if (!_gxAuth) _gxAuth = { loggedIn: false, locked: false, perms: { extension: false, download: false, videox: false }, req: {}, yeni_sistem: false, stamp: "", ts: Date.now() };
        if (cb) cb(_gxAuth);
      });
  });
}

// cb(auth). Bellekte taze (<60sn) varsa an'inda don; degilse storage'dan yukle + tazele.
function _gxAuthState(cb, zorlaTazele) {
  if (!zorlaTazele && _gxAuth && (Date.now() - _gxAuth.ts < 60000)) { cb(_gxAuth); return; }
  if (_gxAuth == null) {
    chrome.storage.local.get(["gx_auth"], (r) => {
      if (r && r.gx_auth) _gxAuth = r.gx_auth;
      _gxAuthCek(cb);
    });
  } else {
    _gxAuthCek(cb);
  }
}

// Geri-donus valfi: gx_auth_gate=false -> kapilar yok (bugunku acik davranis).
function _gxGateAcik(cb) {
  chrome.storage.local.get({ gx_auth_gate: true }, (r) => cb(!(r && r.gx_auth_gate === false)));
}

// Izin yardimci: cb(izinliMi). Gate kapaliysa DAIMA izinli. download/videox icin ANA 'extension' izni de sart.
function _gxIzin(ozellik, cb) {
  _gxGateAcik((acik) => {
    if (!acik) { cb(true); return; }
    _gxAuthState((a) => {
      if (!a || !a.loggedIn) { cb(false); return; }
      if (a.locked) { cb(false); return; }   // [KILIT] hesap kilitli -> hicbir ozellik calismaz (sunucu da 403'ler)
      const p = a.perms || {};
      if (ozellik === "extension") { cb(!!p.extension); return; }
      cb(!!(p.extension && p[ozellik]));   // download/videox
    });
  });
}

// SW acilisinda + 60sn'de bir auth durumunu tazele (panel acikken keepalive port SW'yi canli tutar).
try { _gxAuthCek(); } catch (e) {}
try { setInterval(function () { try { _gxAuthCek(); } catch (e) {} }, 60000); } catch (e) {}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "gxDomSinyal") {
    // [X-DOM KANARYA] widget.js (X sayfası) pasif sinyal + yapısal imza + kanarya batch'ini buradan
    // sunucuya iletir (content-script'ten doğrudan fetch CORS'a takılabilir; SW host_permissions ile geçer).
    // PUBLIC uç /api/teshis/dom-signal (teshisLog gibi, oturumsuz yazma). Best-effort; hata yutulur.
    try {
      chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
        const origin = res.server_origin || "https://goruntux.rgmedya.tr";
        try {
          fetch(`${origin}/api/teshis/dom-signal`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(message.payload || {})
          }).catch(() => {});
        } catch (e) {}
      });
    } catch (e) {}
    try { sendResponse({ ok: true }); } catch (e) {}
    return false;
  }

  if (message.action === "gxTalep") {
    // [ERISIM TALEBI] Silik buton (izin yok) tiklaninca icerik-script buradan panele talep yollar. x.com'dan
    // panele DOGRUDAN fetch CORS'a takilir; SW (host_permissions <all_urls>) credentials ile gecer -> SSO cookie
    // (.rgmedya.tr, SameSite=None) gider. app: 'download'|'ext'|'videox'|... Panel zaten-verilmis/admin -> ok:true.
    const app = (message.app || "").toString();
    fetch("https://panel.rgmedya.tr/api/auth/talep", {
      method: "POST", credentials: "include", cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app: app })
    })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((j) => { try { sendResponse({ ok: !!(j && j.ok) }); } catch (e) {} })
      .catch(() => { try { sendResponse({ ok: false }); } catch (e) {} });
    return true;   // async sendResponse
  }

  if (message.action === "forcePollJobs") {
    // Panelden gelen dürtme. SW uykudan uyanmış veya yoklama döngüsü ölmüş olabilir;
    // bu yüzden SADECE bir kez yoklamak yetmiyor — F5'in yaptığı gibi 2 sn'lik yoklama
    // DÖNGÜSÜNÜ yeniden kuruyoruz. Böylece "Başlat" F5 beklemeden çalışır.
    if (typeof startPolling === "function") {
      startPolling();
    }
    if (typeof checkServerJobs === "function") {
      checkServerJobs();
    }
    sendResponse({ status: "success" });
    return false;
  }

  if (message.action === "startWordScan") {
    // Panel taramayı DOĞRUDAN başlatır (poll_job'a bağlı DEĞİL). Bu mesaj SW'yi uyandırır ve
    // processServerJob HEMEN sekmeyi açıp görevi depolar. Böylece "Başlat" F5 beklemeden çalışır
    // (çalışan referans eklentinin startScan deseni). Görev depolanınca checkServerJobs'un
    // activeJobFound koruması çift-başlatmayı engeller.
    const job = message.job;
    if (!job) { sendResponse({ status: "error", message: "job yok" }); return false; }
    // MV3 TUZAĞI: storage.get async'tir. Eskiden burada sendResponse senkron çağrılıp
    // return false yapılıyordu; boşta kalmış worker bu mesajla uyanıp cevabı verdiği an
    // Chrome onu TEKRAR askıya alıyor, async callback (processServerJob) HİÇ çalışmıyordu.
    // Sonuç: ikinci taramada "sayaç döndü ama tarama başlamadı" (F5 gerekiyordu).
    // Çözüm: return true ile kanalı açık tut → worker, işi bitirene kadar askıya ALINMAZ;
    // sendResponse'u async iş bitince çağır. Ayrıca yedek olarak yoklama döngüsünü yeniden
    // kur (worker askıya alınınca setInterval ölüyor) — doğrudan yol kaçarsa görev yakalanır.
    chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
      let raw = res.server_origin || "https://goruntux.rgmedya.tr";
      let origin = (raw.startsWith("http://") || raw.startsWith("https://")) ? raw : "https://goruntux.rgmedya.tr";
      try {
        if (typeof processServerJob === "function") processServerJob(job, origin);
      } catch (e) {
        try { logToServer("[startWordScan] hata: " + (e.message || e)); } catch (_) {}
      }
      try { if (typeof startPolling === "function") startPolling(); } catch (_) {}
      try { sendResponse({ status: "success" }); } catch (_) {}
    });
    return true; // kanalı açık tut: worker processServerJob çalışana kadar canlı kalsın
  }

  // [PROFİL MENÜ] Panelden "Bir profili baştan tara": x_gx_pending_scan kur + doğru X alt-sekmesini aç.
  // Eklenti o sayfaya yüklenince mevcut xProfilBeklemedekiTaramaKontrol taramayı sürdürür (yeni tarama kodu yok).
  if (message.action === "profilMenuTara") {
    const handle = (message.handle || "").toString().trim().replace(/^@+/, "");
    const secim = message.secim || {};
    if (!handle || !/^[A-Za-z0-9_]{1,15}$/.test(handle)) { try { sendResponse({ ok: false, sebep: "handle" }); } catch (e) {} return false; }
    // Hedef sekme = türe göre (widget xGxHedefSekmeYolu ile AYNI): tek tür -> o sekme, 2-3/0 -> /all.
    const t = secim.tipler || {};
    const sayi = (t.paylasim ? 1 : 0) + (t.rt ? 1 : 0) + (t.yorum ? 1 : 0);
    let yol = "/all";
    if (sayi === 1) { yol = t.paylasim ? "" : (t.rt ? "/reposts" : "/with_replies"); }
    const url = "https://x.com/" + handle + yol;
    try {
      chrome.storage.local.set({ x_gx_pending_scan: { handle: handle, secim: secim, ts: Date.now() } }, () => {
        void chrome.runtime.lastError;
        // [AÇIK SEKME] Diğer Rapor'matik taramaları gibi: açık bir X sekmesi VARSA onu bu profile yönlendir
        // (en son erişilen tercih edilir), YOKSA yeni X sekmesi aç. Her iki yolda da içerik betiği
        // x_gx_pending_scan'i yüklenince sürdürür (yeni tarama kodu yok).
        const _yeniSekme = () => { try { chrome.tabs.create({ url: url, active: true }, () => { void chrome.runtime.lastError; }); } catch (e) {} };
        try {
          chrome.tabs.query({ url: ["*://x.com/*", "*://twitter.com/*"] }, (tabs) => {
            void chrome.runtime.lastError;
            let hedef = null, enSon = -1;
            (tabs || []).forEach((tb) => {
              const la = (typeof tb.lastAccessed === "number") ? tb.lastAccessed : 0;
              if (la >= enSon) { enSon = la; hedef = tb; }
            });
            if (hedef && hedef.id != null) {
              try {
                chrome.tabs.update(hedef.id, { url: url, active: true }, () => { void chrome.runtime.lastError; });
                if (hedef.windowId != null) { try { chrome.windows.update(hedef.windowId, { focused: true }, () => { void chrome.runtime.lastError; }); } catch (e) {} }
              } catch (e) { _yeniSekme(); }
            } else { _yeniSekme(); }
          });
        } catch (e) { _yeniSekme(); }
        try { sendResponse({ ok: true }); } catch (e) {}
      });
    } catch (e) { try { sendResponse({ ok: false, sebep: "storage" }); } catch (_) {} }
    return true; // async: storage.set callback'inden sonra yanıtla
  }

  // [PROFİL MENÜ] Panelin "Bir profili baştan tara" formu için: tarayıcıda açık bir X PROFİL sekmesinin
  // handle'ını döndür (kullanıcı adını otomatik doldurmak için). Profil olmayan X sayfaları (ana sayfa,
  // keşfet, /status/, foto, rezerve yollar) atlanır; en son erişilen profil sekmesi tercih edilir.
  if (message.action === "profilAcikSekmeHandle") {
    const REZ = ["home","explore","notifications","messages","search","i","settings","compose","hashtag","login","logout","signup","share","intent","tos","privacy","about","download","jobs","developer"];
    const cikar = (u) => {
      try {
        const m = String(u || "").match(/^https?:\/\/(?:x|twitter)\.com\/([^/?#]+)(?:\/(all|with_replies|reposts|media|highlights|superfollows|affiliates))?\/?(?:[?#]|$)/i);
        if (!m || !m[1]) return "";
        const h = m[1];
        if (REZ.indexOf(h.toLowerCase()) !== -1) return "";
        if (!/^[A-Za-z0-9_]{1,15}$/.test(h)) return "";
        return h;
      } catch (e) { return ""; }
    };
    try {
      chrome.tabs.query({ url: ["*://x.com/*", "*://twitter.com/*"] }, (tabs) => {
        void chrome.runtime.lastError;
        let best = "", bestT = -1;
        (tabs || []).forEach((t) => {
          const h = cikar(t.url);
          if (!h) return;
          const la = (typeof t.lastAccessed === "number") ? t.lastAccessed : 0;
          if (la >= bestT) { bestT = la; best = h; }   // en son erişilen profil sekmesi kazanır
        });
        try { sendResponse({ handle: best }); } catch (e) {}
      });
    } catch (e) { try { sendResponse({ handle: "" }); } catch (_) {} }
    return true; // async
  }

  // SILINDI (v3.62) — ucu de widget.js'te SIFIR cagriya sahipti (grep ile dogrulandi):
  //   navigateTab : URL dogrulamasi olmayan zorla sekme yonlendirme. Canli bir gonderen
  //                 eklenirse dogrudan "keyfi yonlendirme" primitifi olurdu.
  //   setTabZoom  : v3.40'ta bilerek terk edilen IG zoom yolunun geride kalan ucu
  //                 (@0d9ca43 temizliginde widget tarafi silinmis, isleyici kalmis).
  //   cropImage   : captureAndCrop ile yer degistirmis eski iki-mesajli kirpma yolu.
  //                 DIKKAT: cropImageInBackground FONKSIYONU duruyor — canli yol onu kullaniyor.

  if (message.action === "captureTab") {
    const tabId    = sender.tab ? sender.tab.id     : null;
    const windowId = sender.tab ? sender.tab.windowId : null;

    // captureVisibleTab için sekmeyi önce aktif yap
    function doCaptureVisible() {
      captureVisibleWithRetry(windowId, { format: 'png' }, 1, 4, (err, dataUrl) => {
        if (err) {
          console.log("[captureTab] Hata:", err.message);
          sendResponse({ status: "error", message: err.message });
        } else if (!dataUrl || dataUrl.length < 1000) {
          console.log("[captureTab] boş veri:", dataUrl ? dataUrl.length : 0);
          sendResponse({ status: "error", message: "Ekran görüntüsü boş (uzunluk: " + (dataUrl ? dataUrl.length : 0) + ")" });
        } else {
          console.log("[captureTab] Başarılı:", dataUrl.length);
          sendResponse({ status: "success", dataUrl: dataUrl });
        }
      });
    }

    if (message.fast) { doCaptureVisible(); return true; }   // [WEBSHOT] aktif sekme -> odak/aktifleştirme+800ms gecikmesi ATLA (tam-sayfa tarama hızlansın)

    if (tabId && windowId) {
      chrome.windows.update(windowId, { focused: true }, () => {
        if (chrome.runtime.lastError) {
          console.log("[captureTab] windows.update hatası:", chrome.runtime.lastError.message);
        }
        chrome.tabs.update(tabId, { active: true }, () => {
          if (chrome.runtime.lastError) {
            console.log("[captureTab] tabs.update hatası:", chrome.runtime.lastError.message);
          }
          setTimeout(() => {
            chrome.tabs.get(tabId, (tab) => {
              if (chrome.runtime.lastError) {
                doCaptureVisible();
                return;
              }
              if (tab && tab.active) {
                doCaptureVisible();
              } else {
                chrome.tabs.update(tabId, { active: true }, () => {
                  setTimeout(doCaptureVisible, 300);
                });
              }
            });
          }, 800);
        });
      });
    } else {
      doCaptureVisible();
    }
    return true;
  }

  // captureAndCrop: Yakalama ve kırpmayı tek mesajda birleştir.
  // İki ayrı mesaj (captureTab + cropImage) arasında service worker uykuya geçerse
  // ikinci yanıt null gelir ve kırpma yapılamaz. Bu action her ikisini tek seferde yapar.
  if (message.action === "captureAndCrop") {
    const tabId    = sender.tab ? sender.tab.id     : null;
    const windowId = sender.tab ? sender.tab.windowId : null;
    const rect     = message.rect;
    const dpr      = message.dpr || 1;
    const vw       = message.vw || 0;   // Faz YT: olcek dpr'den DEGIL, yakalanan goruntuden turetilir

    function doCaptureAndCrop() {
      logToServer(`[captureAndCrop] Yakalıyor. rect=${JSON.stringify(rect)} dpr=${dpr}`);
      captureVisibleWithRetry(windowId, { format: 'png' }, 1, 4, async (err, dataUrl) => {
        if (err || !dataUrl || dataUrl.length < 1000) {
          const errMsg = err ? err.message : "boş veri";
          logToServer(`[captureAndCrop] Yakalama hatası: ${errMsg}`);
          sendResponse({ status: "error", message: errMsg });
          return;
        }
        logToServer(`[captureAndCrop] Yakalandı (${dataUrl.length}). Kırpılıyor...`);
        try {
          const croppedDataUrl = await cropImageInBackground(dataUrl, rect, dpr, vw);
          logToServer(`[captureAndCrop] Kırpma başarılı. Sonuç boyutu: ${croppedDataUrl.length}`);
          sendResponse({ status: "success", dataUrl: croppedDataUrl });
        } catch (cropErr) {
          logToServer(`[captureAndCrop] Kırpma hatası: ${cropErr.message || cropErr}`);
          sendResponse({ status: "error", message: cropErr.message || String(cropErr) });
        }
      });
    }

    if (tabId && windowId) {
      chrome.windows.update(windowId, { focused: true }, () => {
        chrome.tabs.update(tabId, { active: true }, () => {
          setTimeout(() => {
            chrome.tabs.get(tabId, (tab) => {
              if (chrome.runtime.lastError) { doCaptureAndCrop(); return; }
              if (tab && tab.active) {
                doCaptureAndCrop();
              } else {
                chrome.tabs.update(tabId, { active: true }, () => setTimeout(doCaptureAndCrop, 300));
              }
            });
          }, 800);
        });
      });
    } else {
      doCaptureAndCrop();
    }
    return true;
  }


  if (message.action === "fetchImageAsDataUrl") {
    fetch(message.url)
      .then(res => {
        if (!res.ok) throw new Error("Fetch failed: " + res.status);
        const contentType = res.headers.get("content-type") || "image/png";
        return res.arrayBuffer().then(buffer => ({ contentType, buffer }));
      })
      .then(({ contentType, buffer }) => {
        const bytes = new Uint8Array(buffer);
        let binary = "";
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        sendResponse({ status: "success", dataUrl: `data:${contentType};base64,${base64}` });
      })
      .catch(err => {
        console.log("[fetchImageAsDataUrl] error:", err);
        sendResponse({ status: "error", message: err.toString() });
      });
    return true; // Keep message channel open
  }

  // [VIDEO INDIR] Kullanicinin sectigi videoyu Chrome ile dogrudan indir (SUNUCUYA UGRAMAZ).
  // url = sayfadan/agdan yakalanan GERCEK medya URL'si (mp4); Chrome tarayicinin cerez kavanozuyla ceker.
  // Buyuk dosya/CORS/ilerleme/surdurme hepsini chrome.downloads halleder; context-ler arasi byte tasima YOK.
  if (message.action === "videoIndir") {
    _gxIzin("download", function (ok) {   // [AUTH] indirme izni
    if (!ok) { try { sendResponse({ status: "error", message: "Bu ozellik icin yetkiniz yok (indirme kapali)." }); } catch (e) {} return; }
    var _vurl = (message.url || "") + "";
    var _vad = ((message.filename || "video") + "").replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 120) || "video";
    if (!/\.(mp4|webm|mov|m4v|m3u8)$/i.test(_vad)) _vad += ".mp4";
    if (!_vurl || !/^https?:\/\//i.test(_vurl)) { sendResponse({ status: "error", message: "gecersiz video url" }); return true; }
    try {
      if (!chrome.downloads || !chrome.downloads.download) { sendResponse({ status: "error", message: "downloads izni yok (manifest/reload gerekli)" }); return true; }
      chrome.downloads.download({ url: _vurl, filename: "GörüntüX - Videolar/" + _vad, saveAs: false }, function (downloadId) {
        if (chrome.runtime.lastError || downloadId == null) {
          sendResponse({ status: "error", message: (chrome.runtime.lastError && chrome.runtime.lastError.message) || "indirme baslatilamadi" });
        } else {
          sendResponse({ status: "success", downloadId: downloadId });
        }
      });
    } catch (e) {
      sendResponse({ status: "error", message: (e && (e.message || String(e))) || "indirme hatasi" });
    }
    }); // _gxIzin download
    return true; // Keep message channel open (async izin + indirme)
  }

  // [VIDEOX INDIR] VideoX panelindeki videoyu ALT-KLASÖRE indir. <a download> slash'ı siler -> alt-klasör
  // yapamaz; o yüzden data-URL'yi chrome.downloads ile "GörüntüX - Videolar/VideoX Videoları/"e indiriyoruz
  // (X video + CY ile aynı kök). dataUrl = data:video/mp4|webm;base64,... ; uzantı mime'dan türer.
  if (message.action === "videoxIndir") {
    _gxIzin("videox", function (ok) {   // [AUTH] VideoX izni (indirme de buna bağlı)
    if (!ok) { try { sendResponse({ status: "error", message: "VideoX yetkiniz yok." }); } catch (e) {} return; }
    var _vxUrl = (message.dataUrl || "") + "";
    if (!/^data:video\//i.test(_vxUrl)) { try { sendResponse({ status: "error", message: "gecersiz video verisi" }); } catch (e) {} return; }
    var _vxExt = /^data:video\/mp4/i.test(_vxUrl) ? ".mp4" : ".webm";   // [MP4 ÇIKTI] kapsayıcı tipinden uzantı
    var _vxAd = ((message.name || "VideoX") + "").replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 120) || "VideoX";
    _vxAd = _vxAd.replace(/\.(mp4|webm)$/i, "");   // çift uzantı olmasın
    if (!chrome.downloads || !chrome.downloads.download) { try { sendResponse({ status: "error", message: "downloads izni yok (reload gerekli)" }); } catch (e) {} return; }
    try {
      chrome.downloads.download({ url: _vxUrl, filename: "GörüntüX - Videolar/VideoX Videoları/" + _vxAd + _vxExt, saveAs: false }, function (id) {
        var err = chrome.runtime.lastError;
        if (err || id == null) { try { sendResponse({ status: "error", message: (err && err.message) || "indirme baslatilamadi" }); } catch (e) {} }
        else { try { sendResponse({ status: "success", downloadId: id }); } catch (e) {} }
      });
    } catch (e) {
      try { sendResponse({ status: "error", message: (e && (e.message || String(e))) || "indirme hatasi" }); } catch (e2) {}
    }
    }); // _gxIzin videox
    return true; // async izin + indirme
  }

  // [X VIDEO COZ] Tweet DETAY hard-load'unda TweetDetail GraphQL kancamizdan ONCE (prefetch/SSR) gelir ->
  // map bos kalir, buton cikmaz. Cozum: AUTH GEREKTIRMEYEN public embed ucu (cdn.syndication.twimg.com/
  // tweet-result) ile tweet id'den en yuksek bitrate mp4'u coz. Yalniz UST-SEVIYE mediaDetails (ANA tweet;
  // quoted_tweet HARIC). credentials:'omit' -> kullanici cerezi/kimligi GONDERILMEZ (gizlilik).
  if (message.action === "tweetVideoResolve") {
    _gxIzin("download", function (okIzin) {   // [AUTH] indirme izni (coz da indirme akisinin parcasi)
    if (!okIzin) { try { sendResponse({ status: "error", message: "Bu ozellik icin yetkiniz yok (indirme kapali)." }); } catch (e) {} return; }
    var _tid = (message.id || "") + "";
    if (!/^\d+$/.test(_tid)) { sendResponse({ status: "error", message: "gecersiz id" }); return; }
    try {
      var _token = ((Number(_tid) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
      var _synUrl = "https://cdn.syndication.twimg.com/tweet-result?id=" + _tid + "&token=" + _token + "&lang=en";
      var _synBestOf = function (variants) {   // TEK videonun variant'larindan en yuksek bitrate mp4
        var best = null, bb = -1;
        for (var k = 0; k < (variants || []).length; k++) {
          var v = variants[k];
          var ct = v && (v.content_type || v.type), uu = v && (v.url || v.src);
          if (v && ct === "video/mp4" && uu && (v.bitrate || 0) > bb) { bb = (v.bitrate || 0); best = uu; }
        }
        return best;
      };
      var _synList = function (j) {   // ANA tweet (UST-SEVIYE mediaDetails; quoted_tweet HARIC) her videosunun en iyi mp4'u
        var out = [];
        try {
          var md = (j && j.mediaDetails) ? j.mediaDetails
                 : ((j && j.extended_entities && j.extended_entities.media) ? j.extended_entities.media : []);
          for (var i = 0; i < md.length; i++) {
            var vi = md[i] && md[i].video_info;
            if (vi && vi.variants) { var b = _synBestOf(vi.variants); if (b && out.indexOf(b) < 0) out.push(b); }
          }
          if (!out.length && j && j.video && j.video.variants) { var b2 = _synBestOf(j.video.variants); if (b2) out.push(b2); }
        } catch (e) {}
        return out;
      };
      fetch(_synUrl, { credentials: "omit", cache: "force-cache" })
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (j) {
          var list = _synList(j);
          if (list.length) sendResponse({ status: "success", urls: list, url: list[0] });
          else sendResponse({ status: "error", message: "video bulunamadi (korumali/yas-kisitli olabilir)" });
        })
        .catch(function (e) { sendResponse({ status: "error", message: (e && (e.message || String(e))) || "syndication fetch hatasi" }); });
    } catch (e) {
      sendResponse({ status: "error", message: (e && (e.message || String(e))) || "coz hatasi" });
    }
    }); // _gxIzin download
    return true; // async (izin + coz)
  }

  if (message.action === "submitWordResult") {
    let origin = message.origin || "https://goruntux.rgmedya.tr";
    let url = `${origin}/api/extension/submit_word_result`;
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_id: message.job_id,
        results: message.results,
        final: message.final
      })
    })
    .then(r => r.json())
    .then(res => sendResponse(res))
    .catch(err => {
      // TESHIS: submit fetch'i basarisiz olursa (or. "Failed to fetch") bunu SUNUCU loguna da yaz.
      // Boylece "capture'lar oldu ama submit sunucuya ulasmadi" durumunda NEDENINI ve HANGI URL'e
      // gidildigini goruruz (eskiden yalnizca console.log vardi, sunucu logunda gorunmuyordu).
      console.log("submitWordResult error:", err);
      try { logToServer(`[submitWordResult] FETCH HATASI: ${err && (err.message || err)} URL=${url} final=${message.final}`); } catch (_) {}
      sendResponse({ status: "error", message: err.toString() });
    });
    return true; // Keep message channel open
  }

  if (message.action === "resetServerJob") {
    let origin = message.origin || "https://goruntux.rgmedya.tr";
    let clientId = message.client_id || "";
    let resetUrl = `${origin}/api/auto/reset`;
    if (clientId) {
      resetUrl += `?client_id=${encodeURIComponent(clientId)}`;
    }
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    fetch(resetUrl, { method: 'POST', signal: controller.signal })
      .then(r => r.json())
      .then(res => { clearTimeout(timeoutId); sendResponse(res); })
      .catch(err => {
        clearTimeout(timeoutId);
        console.log("resetServerJob error:", err);
        sendResponse({ status: "error", message: err.toString() });
      });
    return true; // Keep message channel open
  }

  if (message.action === "updateWordProgress") {
    let origin = message.origin || "https://goruntux.rgmedya.tr";
    let url = `${origin}/api/extension/update_progress`;
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_id: message.job_id,
        current: message.current,
        total: message.total
      })
    })
    .then(r => r.json())
    .then(res => sendResponse(res))
    .catch(err => {
      console.log("updateWordProgress error:", err);
      sendResponse({ status: "error", message: err.toString() });
    });
    return true; // Keep message channel open
  }

  // v3.72: Widget'taki "Panele Ekle" butonu. Yakalanan gorsel + baslik + linki panelin
  // havuzuna ekler. client_id'yi ustteki global fetch sarmalayicisi ekledigi icin
  // (registerPanel'den gelen) DOGRU istemcinin havuzuna duser. dedup=true -> ayni link
  // zaten varsa sunucu "duplicate" doner. (Eski generateSingleWord + generate_single yolu
  // ZATEN 410 ile emekliydi; kullanici karariyla buton havuza-ekleme oldu.)

  if (message.action === "addToPool") {
    let origin = message.origin || "https://goruntux.rgmedya.tr";
    let url = `${origin}/api/manual/add`;
    // v3.75: YEREL MOD. Sunucuya yalnizca META gider (baslik+link+group_override, GORSELSIZ);
    // gorsel tarayicidaki IndexedDB'ye (panel sayfasi) birakilir -> tikaniklik geri gelmez,
    // word taramasinin xStripForServer yolunun ayni felsefesi. client_id'yi global fetch
    // sarmalayicisi ekler -> DOGRU istemcinin havuzuna duser.
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: message.title || "",
        link: message.link || "",
        is_profile: !!message.is_profile,
        group_override: message.group_override || "",
        local: true,
        dedup: message.dedup !== false   // [WEBSHOT] web yakalamada dedup:false -> ayni sayfadan cok kirpma engellenmez (sosyal yol dedup gondermez -> true kalir)
      })
    })
    .then(r => r.json())
    .then(res => {
      // Meta eklendiyse gorseli YERELE teslim et. duplicate ise gorsel gonderme (zaten var).
      if (res && res.status === "success" && message.image && message.link) {
        queueLocalImage(message.link, message.image, origin);
      }
      sendResponse(res);
    })
    .catch(err => {
      logToServer("[addToPool] hata: " + (err.message || err));
      sendResponse({ status: "error", message: err.toString() });
    });
    return true; // Keep message channel open
  }

  // [HEMEN YAZ reorder] Tarama ONCESI mevcut havuz linkleri (reorder'da sira korunur -> acik rapor ogeleri sona itilmez).
  if (message.action === "getPoolLinks") {
    let origin = message.origin || "https://goruntux.rgmedya.tr";
    fetch(`${origin}/api/pool/data`)
      .then(r => r.json())
      .then(d => { let links = ((d && d.items) || []).map(it => (it && it.link) || "").filter(Boolean); sendResponse({ status: "success", links: links }); })
      .catch(err => { logToServer("[getPoolLinks] hata: " + (err.message || err)); sendResponse({ status: "error", links: [] }); });
    return true; // Keep message channel open
  }

  // [HEMEN YAZ reorder] Profil taramasi SS'leri hemen havuza yazdigindan sira = yakalama (YENI->ESKI).
  // Tarama sonunda order_links (ESKI->YENI) ile havuzu kronolojik dizmek icin /api/manual/reorder'a POST.
  if (message.action === "reorderPool") {
    let origin = message.origin || "https://goruntux.rgmedya.tr";
    fetch(`${origin}/api/manual/reorder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_links: message.order_links || [] })
    })
    .then(r => r.json())
    .then(res => sendResponse(res || {}))
    .catch(err => { logToServer("[reorderPool] hata: " + (err.message || err)); sendResponse({ status: "error", message: err.toString() }); });
    return true; // Keep message channel open
  }

  // v3.81: Widget'taki "Panele Git" butonu. Paneli ONE ALIR; acik degilse yeni sekmede acar.
  // v3.74'te kaldirilan focusOrOpenPanel'in aksine bu EXPLICIT bir kullanici eylemi -> panele
  // GECMEK isteniyor (odaklanir/acilir). MEVCUT X sekmesini KAPATMAZ (gezinme kaybolmasin).
  if (message.action === "goToPanel") {
    const targetOrigin = message.origin || "https://goruntux.rgmedya.tr";
    let targetHost = "";
    try { targetHost = new URL(targetOrigin).hostname; } catch (e) {}
    const _gtpHostEslesir = (t) => {
      if (!t || !t.url) return false;
      let h = ""; try { h = new URL(t.url).hostname; } catch (e) {}
      return !!(targetHost && h && targetHost === h);
    };
    const _gtpOdakla = (panelTab) => {
      chrome.tabs.update(panelTab.id, { active: true }, () => {
        if (panelTab.windowId != null) chrome.windows.update(panelTab.windowId, { focused: true }, () => { if (chrome.runtime.lastError) {} });
      });
    };
    chrome.storage.local.get(['panel_tab_id'], (st) => {
      const pid = (st && st.panel_tab_id != null) ? st.panel_tab_id : null;
      chrome.tabs.query({}, (tabs) => {
        try {
          // [TESHIS CAKISMASI FIX] Panel tespiti ONCE kayitli panel_tab_id (GERCEK panel; bridge.js
          // meta[name=x-rapor-panel] ile isaretli -> /teshis ASLA kaydolmaz). Yoksa host-eslesmesi AMA
          // panel-disi yollari (/teshis, /ayarlar, /gizlilik, /videox, /login) HARIC -> ayni host'taki
          // /teshis sekmesi ONE ALINMAZ.
          // v4.43: BASLIK eslesmesi KALDIRILMISTI (DigitalOcean 'goruntux' basligi); host + panel_tab_id dogru.
          let panelTab = (pid != null) ? tabs.find(t => t.id === pid && _gtpHostEslesir(t)) : null;
          if (!panelTab) panelTab = tabs.find(t => _gtpHostEslesir(t) && !_gxPanelOlmayanYol(t.url));
          if (panelTab) {
            _gtpOdakla(panelTab);
          } else {
            chrome.tabs.create({ url: targetOrigin, active: true }, (newTab) => {
              if (chrome.runtime.lastError || !newTab) return;
              if (newTab.windowId != null) chrome.windows.update(newTab.windowId, { focused: true }, () => { if (chrome.runtime.lastError) {} });
            });
          }
        } catch (err) {
          logToServer(`[goToPanel] ${err.message || err}`);
        }
      });
    });
    sendResponse({ status: "success" });
    return false;
  }

  // [TIK SECIM / Step 2] Widget'ta bir tweet TIKLENINCE (toggle) selimin TAM listesi buraya gelir.
  // Panel ACIKSA linkleri panele ilet -> panel kuyruguna (accumulatedLinks + onizleme) uzlastirilir.
  // Panel KAPALIYSA bir sey yapma: kanonik durum zaten widget tarafinda chrome.storage.local'de
  // (x_secili_tweetler) tutuluyor; panel acilinca registerPanel finalize'inda senkron edilir.
  if (message.action === "tikSecimSenkron") {
    const _links = Array.isArray(message.links) ? message.links : [];
    chrome.storage.local.get(['panel_tab_id'], (res) => {
      const pid = res && res.panel_tab_id;
      if (pid) {
        try { chrome.tabs.sendMessage(pid, { action: "gxTikLinkler", links: _links }, () => { if (chrome.runtime.lastError) { /* panel dinlemiyorsa sessiz */ } }); } catch (e) {}
      }
    });
    try { sendResponse({ status: "ok" }); } catch (_) {}
    return false;
  }

  // [TIK SECIM / Step 2] Panel Baslat'a basinca tik secimini TEMIZLE: storage'i bosalt -> storage.onChanged
  // ile TUM X sekmelerindeki widget'lar __xTikSecili'yi sifirlar (menu kapanir + tikler grilesir).
  // Kuyruktaki (accumulatedLinks) linkler DOKUNULMAZ -> tarama onlari kullanmaya devam eder.
  if (message.action === "tikSecimTemizle") {
    chrome.storage.local.set({ x_secili_tweetler: [] }, () => { if (chrome.runtime.lastError) {} });
    try { sendResponse({ status: "ok" }); } catch (_) {}
    return false;
  }

  // [TIK SECIM / Step 2] Panelden TEK/kismi link silinince -> x_secili_tweetler'den o linkleri cikar
  // (kanonik karsilastirma) -> storage.onChanged ile ilgili tweet(ler) X'te tikten cikar. Boylece
  // silinen link bir daha senkronda/panel-kayitta GERI GELMEZ.
  if (message.action === "tikSecimCikar") {
    const rmv = Array.isArray(message.links) ? message.links : [];
    if (!rmv.length) { try { sendResponse({ status: "ok" }); } catch (_) {} return false; }
    const _norm = (u) => { try { return String(u).split('#')[0].split('?')[0].replace('://twitter.com', '://x.com').replace(/\/+$/, '').toLowerCase(); } catch (e) { return String(u || '').toLowerCase(); } };
    const rmSet = {}; rmv.forEach((l) => { rmSet[_norm(l)] = 1; });
    chrome.storage.local.get(['x_secili_tweetler'], (res) => {
      const cur = (res && res.x_secili_tweetler) || [];
      const kalan = cur.filter((it) => it && it.link && !rmSet[_norm(it.link)]);
      if (kalan.length !== cur.length) {
        chrome.storage.local.set({ x_secili_tweetler: kalan }, () => { if (chrome.runtime.lastError) {} });
      }
    });
    try { sendResponse({ status: "ok" }); } catch (_) {}
    return false;
  }

  // [TIK SECIM / Step 2] Widget "İptal" -> panele ilet: xWidgetTikLinks=[] sifirla (kuyruk korunur).
  // (Widget storage'i zaten sifirladi; bu yalnizca panelin diff-takibini tutarli tutar.)
  if (message.action === "tikPanelReset") {
    chrome.storage.local.get(['panel_tab_id'], (res) => {
      const pid = res && res.panel_tab_id;
      if (pid) { try { chrome.tabs.sendMessage(pid, { action: "gxTikReset" }, () => { if (chrome.runtime.lastError) {} }); } catch (e) {} }
    });
    try { sendResponse({ status: "ok" }); } catch (_) {}
    return false;
  }

  // [TIK SECIM / Step 2] Alt menudeki "Rapor'matik'e Git!" -> paneli ONE AL/AC + Rapormatik sekmesine
  // gec + secili linkleri sagla. goToPanel ile ayni panel-bulma mantigi; ek olarak {goto:true} ile
  // panelde switchTab('tab-auto') tetiklenir. Panel kapaliysa pending_tik_goto isaretlenir ve
  // registerPanel finalize'inda (panel yuklenince) linkler + goto gonderilir.
  if (message.action === "tikPaneleGit") {
    const _links = Array.isArray(message.links) ? message.links : [];
    chrome.storage.local.get(['panel_tab_id', 'server_origin'], (res) => {
      const origin = (res && res.server_origin) || "https://goruntux.rgmedya.tr";
      let host = "";
      try { host = new URL(origin).hostname; } catch (e) {}
      chrome.tabs.query({}, (tabs) => {
        try {
          const panelTab = tabs.find((t) => {
            if (!t.url) return false;
            let h = "";
            try { h = new URL(t.url).hostname; } catch (e) {}
            return host && h && host === h;
          });
          if (panelTab) {
            chrome.tabs.update(panelTab.id, { active: true }, () => {
              if (panelTab.windowId != null) chrome.windows.update(panelTab.windowId, { focused: true }, () => { if (chrome.runtime.lastError) {} });
            });
            try { chrome.tabs.sendMessage(panelTab.id, { action: "gxTikLinkler", links: _links, goto: true }, () => { if (chrome.runtime.lastError) {} }); } catch (e) {}
          } else {
            chrome.storage.local.set({ pending_tik_goto: true });
            chrome.tabs.create({ url: origin, active: true }, (nt) => {
              if (chrome.runtime.lastError || !nt) return;
              if (nt.windowId != null) chrome.windows.update(nt.windowId, { focused: true }, () => { if (chrome.runtime.lastError) {} });
            });
          }
        } catch (err) {
          logToServer(`[tikPaneleGit] ${err.message || err}`);
        }
      });
    });
    try { sendResponse({ status: "ok" }); } catch (_) {}
    return false;
  }

  // SILINDI (v3.62): "setUserAuth" isleyicisi. Cagirani (bridge.js) HER http(s) sayfasindan
  // kosulsuz gonderiyordu; isleyici de server_origin'i sayfanin origin'inden "bootstrap"
  // ediyordu. Sosyal medya host'lari haric tutulmustu ama kalan TUM internet haric DEGILDI.
  // Bootstrap'a gerek yok: yetkili kaynak registerPanel ve o zaten server_origin'i yaziyor
  // (meta[name=x-rapor-panel] kapisiyla). Tasidigi kimlik de sahteydi — username sabit "user".
  // Yazdigi is_authenticated / last_auth_time anahtarlarini HICBIR yer okumuyordu.

  if (message.action === "logToServer") {
    logToServer(message.message);
    sendResponse({ status: "success" });
    return false;
  }

  // Faz #1-A: panelden gelen yerel-goruntu bayragi. Widget bu bayraga gore ekran goruntusunu
  // SUNUCUYA gondermeyip panele iletir.
  if (message.action === "setLocalImages") {
    chrome.storage.local.set({ local_images: !!message.value }, () => {
      logToServer(`[setLocalImages] Yerel goruntu modu: ${!!message.value}`);
    });
    sendResponse({ status: "success" });
    return false;
  }

  // Faz #1-A: widget'tan gelen ekran goruntusunu (sunucuya GITMEYECEK) panele ilet.
  // [GÖRSEL KAYBI FIX — KÖK NEDEN] ESKİDEN DOĞRUDAN chrome.tabs.sendMessage(panelTab) yapiyordu:
  // panel_tab_id YOKSA veya panel hazir degilken sendMessage BASARISIZ olursa gorsel DROP -> KAYIP
  // (pending/retry YOK). Tarama (Rapormatik) bu yolu kullaniyor -> aralikli gorsel kaybi buradandi.
  // ARTIK queueLocalImage'a yonlendir -> pending_local_images'a koy + flush + PERIYODIK RETRY ->
  // panel hazir olunca (REOPEN dahil) KESIN teslim; birakilmaz. (mime dataUrl'den turetilir.)
  if (message.action === "deliverLocalImage") {
    if (message.link && message.dataUrl) {
      chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
        try { queueLocalImage(message.link, message.dataUrl, res.server_origin); } catch (e) {}
        try { sendResponse({ status: "success" }); } catch (_) {}
      });
      return true; // async yanit
    }
    try { sendResponse({ status: "error", message: "link/dataUrl yok" }); } catch (_) {}
    return false;
  }

  // ===================== [CY TEMİZ KAYIT] =====================
  // CY (Canlı Yayın) sayfasının kayıt düğmesi -> bridge -> buraya. cy-capture.js'i TÜM frame'lere enjekte
  // et (HLS=üst frame, YouTube=embed iframe) + başlat komutu yolla. Kayıt bitince cyCapData -> downloads.
  if (message.action === "cyRecStart") {
    var _cyTid = sender && sender.tab && sender.tab.id;
    if (!_cyTid) { try { sendResponse({ status: "error", message: "tab yok" }); } catch (e) {} return false; }
    _cyRec[message.recId] = { tabId: _cyTid, ad: message.ad || "" };
    _cyCaptureEnjekte(_cyTid, function () {
      try {
        chrome.tabs.sendMessage(_cyTid, { action: "cyCapStart", recId: message.recId, mode: message.mode, videoId: message.videoId || "", ad: message.ad || "" }, function () { void chrome.runtime.lastError; });
      } catch (e) {}
    });
    try { sendResponse({ status: "ok" }); } catch (e) {}
    return false;
  }
  if (message.action === "cyRecStop") {
    var _cyR = _cyRec[message.recId];
    var _cyTid2 = (_cyR && _cyR.tabId) || (sender && sender.tab && sender.tab.id);
    if (_cyTid2) { try { chrome.tabs.sendMessage(_cyTid2, { action: "cyCapStop", recId: message.recId }, function () { void chrome.runtime.lastError; }); } catch (e) {} }
    try { sendResponse({ status: "ok" }); } catch (e) {}
    return false;
  }
  // [KESİT] Kayıt sürerken ara-klip: mevcut parçayı indir + aynı akışta kesintisiz devam et (recId AYNI kalır).
  if (message.action === "cyClipCut") {
    var _cyRk = _cyRec[message.recId];
    var _cyTidk = (_cyRk && _cyRk.tabId) || (sender && sender.tab && sender.tab.id);
    if (_cyTidk) { try { chrome.tabs.sendMessage(_cyTidk, { action: "cyCapCut", recId: message.recId }, function () { void chrome.runtime.lastError; }); } catch (e) {} }
    try { sendResponse({ status: "ok" }); } catch (e) {}
    return false;
  }
  // cy-capture.js'ten durum (started/error) -> CY sayfasına ilet.
  if (message.action === "cyCapStatus") {
    var _cyR2 = _cyRec[message.recId] || {};
    _cyDurumYolla(_cyR2.tabId || (sender && sender.tab && sender.tab.id), message.recId, message.durum, message.mesaj);
    return false;
  }
  // cy-capture.js'ten tamamlanmış kayıt (data-URL) -> chrome.downloads ile indir.
  if (message.action === "cyCapData") {
    var _cyR3 = _cyRec[message.recId] || {};
    var _cyTid3 = _cyR3.tabId || (sender && sender.tab && sender.tab.id);
    var _cyUzanti = (/mp4/i.test(message.mime || "") ? ".mp4" : ".webm");   // mime'a göre uzantı (mp4 tercih edilir)
    // [KESİT] Çok-parçalı oturumda her segment ayrı iner (seg=1,2,...). Tek klip (hiç kesit yok = seg 1 + final)
    // eski davranışı korur: SONEK YOK. Çok-parçada "-<seg>" soneki (örn. "... - 20261221-130100-2").
    var _cySeg = message.seg || 1;
    var _cyFinal = (message.final !== false);   // eski mesaj (final yok) -> true say -> sonek yok
    var _cyCok = !(_cySeg === 1 && _cyFinal);
    var _cyDosya = "GörüntüX - Videolar/Canlı Yayın Videoları/" + _cyDosyaAdi(message.ad || _cyR3.ad) + (_cyCok ? ("-" + _cySeg) : "") + _cyUzanti;   // [KLASÖR] ana "GörüntüX - Videolar" altında CY alt-klasörü (X video + VideoX ile aynı kök)
    if (!chrome.downloads || !chrome.downloads.download) {
      _cyDurumYolla(_cyTid3, message.recId, "error", "Eklenti indirme izni yok (güncelleme gerekli).");
      if (_cyFinal) delete _cyRec[message.recId];
      return false;
    }
    // [KESİT] final segment -> done/error (UI sıfırlanır); ara-kesit -> kesit/kesit-hata (UI kayıtta KALIR).
    var _durumOk = _cyFinal ? "done" : "kesit";
    var _durumErr = _cyFinal ? "error" : "kesit-hata";
    try {
      chrome.downloads.download({ url: message.dataUrl, filename: _cyDosya, saveAs: false }, function (id) {
        var err = chrome.runtime.lastError;
        if (err || id == null) _cyDurumYolla(_cyTid3, message.recId, _durumErr, "İndirilemedi: " + ((err && err.message) || "bilinmeyen"));
        else _cyDurumYolla(_cyTid3, message.recId, _durumOk, _cyDosya);
        if (_cyFinal) delete _cyRec[message.recId];   // [KESİT] oturum sürüyorsa (final değil) _cyRec'i KORU -> sonraki segmentler tabId/ad'ı bulur
      });
    } catch (e) {
      _cyDurumYolla(_cyTid3, message.recId, _durumErr, "İndirme hatası.");
      if (_cyFinal) delete _cyRec[message.recId];
    }
    return false;
  }
  // ===========================================================

  // [RT VİDEO] widget'tan gelen RT listesi videosunu panele ilet (pending_videos + flush + retry).
  if (message.action === "deliverVideo") {
    _gxIzin((message.hedef === 'videox') ? "videox" : "extension", function (okIzin) {   // [AUTH] videox hedefi->videox izni; GoruntuX RT videosu->ana extension izni
    if (!okIzin) { try { sendResponse({ status: "error", message: "Bu ozellik icin yetkiniz yok." }); } catch (e) {} return; }
    if (message.dataUrl) {
      chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
        try {
          if (message.hedef === 'videox') queueVideoX(message.dataUrl, message.name, res.server_origin, message.splitler, message.hizlar);   // VideoX: ayrı kalıcı depo (+oto-böl split zamanları +RT hızlı kayıt kesit hızları)
          else queueVideo(message.dataUrl, message.name, res.server_origin);                               // GörüntüX: 1 günlük
        } catch (e) {}
        try { sendResponse({ status: "success" }); } catch (_) {}
      });
      return;
    }
    try { sendResponse({ status: "error", message: "dataUrl yok" }); } catch (_) {}
    }); // _gxIzin
    return true; // async (izin + teslim)
  }

  // [VIDEOX] VideoX paneli kaydı (x-video-panel meta) -> video_panel_tab_id. GörüntüX panelinden AYRI.
  if (message.action === "registerVideoPanel") {
    const stid = sender.tab ? sender.tab.id : null;
    if (!stid) { try { sendResponse({ status: "error" }); } catch (e) {} return false; }
    // [TEK VIDEOX — SAGLAM / SORGU-TABANLI] Bayat video_panel_tab_id (videox kapaninca temizlenmiyor) stored-id yontemini
    // yaniltiyordu (olu id -> url bos -> ikiz BULUNAMAZ -> 2. videox kapanmaz). Cozum: stored-id'ye GUVENME; CANLI sekmeleri
    // SORGULA -> ayni origin'de BASKA bir /videox sekmesi varsa onu odakla + bu fazla sekmeyi kapat. Yoksa bunu video panel
    // yap. (/ ve /videox farkli path -> birlikte acik kalir; sorgu yalniz /videox'leri eslestirir.)
    const _surl = (sender.tab && sender.tab.url) || '';
    let _so = '';
    try { _so = new URL(_surl).origin; } catch (e) {}
    const finalize = () => { chrome.storage.local.set({ video_panel_tab_id: stid }, () => { try { flushPendingVideoX(); } catch (e) {} }); try { sendResponse({ status: "ok", duplicate: false }); } catch (e) {} };
    chrome.tabs.query({}, (tabs) => {
      let other = null;
      try {
        (tabs || []).forEach((t) => {
          if (other || !t || t.id == null || t.id === stid) return;
          try { const u = new URL(t.url || ''); if ((!_so || u.origin === _so) && /^\/videox\/?$/i.test(u.pathname)) other = t; } catch (e) {}
        });
      } catch (e) {}
      if (other) {
        logToServer(`[registerVideoPanel] VideoX zaten acik (Tab ${other.id}). Yeni sekme (${stid}) kapatiliyor, mevcut odaklaniyor.`);
        chrome.tabs.update(other.id, { active: true }, () => { void chrome.runtime.lastError; });
        if (other.windowId != null) chrome.windows.update(other.windowId, { focused: true }, () => { void chrome.runtime.lastError; });
        try { sendResponse({ status: "ok", duplicate: true }); } catch (e) {}
        setTimeout(() => { chrome.tabs.remove(stid, () => { void chrome.runtime.lastError; }); }, 400);
        return;
      }
      finalize();
    });
    return true;   // async
  }

  // [VIDEO'MATIK] VideoX'ten çok-tweet linki -> bir X sekmesine 'videomatikKomut' gönder (orada başlat butonu çıkar).
  if (message.action === "videomatikBaslat") {
    _gxIzin("videox", function (okIzin) {   // [AUTH] VideoX izni
    if (!okIzin) { try { sendResponse({ status: "error", message: "Bu ozellik icin yetkiniz yok (VideoX kapali)." }); } catch (e) {} return; }
    const links = (message && message.links) || [];
    if (!links.length) { try { sendResponse({ status: "error", message: "link yok" }); } catch (e) {} return; }
    // [FIX] İLK TWEET'i aç (x.com/home DEĞİL) -> kullanıcı "Kaydı Başlat" prompt'unu DOĞRU tweet üstünde görür +
    // kayıt o tweet'ten başlar (eskiden x.com/home açıp orada soruyordu -> "Hata" hissi).
    const _ilkTweet = (function () { for (var i = 0; i < links.length; i++) { var m = String(links[i]).match(/https?:\/\/(?:x|twitter)\.com\/[^/\s?#]+\/status\/\d+/i); if (m) return m[0]; } return null; })();
    const _acilacak = _ilkTweet || "https://x.com/home";
    // widget.js enjekte (manifest content_script DEĞİL) -> SONRA 'videomatikKomut' gönder (yoksa dinleyici yok, prompt çıkmaz).
    const gonder = (tid) => {
      const _komutGonder = () => { try { chrome.tabs.sendMessage(tid, { action: "videomatikKomut", links: links }, () => { void chrome.runtime.lastError; }); } catch (e) {} };
      try {
        chrome.scripting.executeScript({ target: { tabId: tid }, func: (id) => { window.xRaporTabId = id; }, args: [tid] })
          .then(() => chrome.scripting.executeScript({ target: { tabId: tid }, files: ["widget.js"] }))
          .then(() => { setTimeout(_komutGonder, 400); })
          .catch(() => { setTimeout(_komutGonder, 500); });
      } catch (e) { setTimeout(_komutGonder, 500); }
    };
    // Hedef sekmeyi İLK TWEET'e götür (yükleme bitince widget+komut). complete gelmezse ~6sn sonra yine dener.
    const _navEtVeGonder = (tid, windowId) => {
      try { if (windowId != null) chrome.windows.update(windowId, { focused: true }, () => { void chrome.runtime.lastError; }); } catch (e) {}
      let _bitti = false;
      const onUpd = (id, info) => { if (id === tid && info.status === 'complete' && !_bitti) { _bitti = true; try { chrome.tabs.onUpdated.removeListener(onUpd); } catch (e) {} gonder(tid); } };
      try { chrome.tabs.onUpdated.addListener(onUpd); } catch (e) {}
      try { chrome.tabs.update(tid, { active: true, url: _acilacak }, () => { void chrome.runtime.lastError; }); } catch (e) {}
      setTimeout(() => { if (!_bitti) { _bitti = true; try { chrome.tabs.onUpdated.removeListener(onUpd); } catch (e) {} gonder(tid); } }, 6000);
    };
    chrome.tabs.query({ url: ["*://x.com/*", "*://twitter.com/*"] }, (tabs) => {
      if (tabs && tabs.length) { _navEtVeGonder(tabs[0].id, tabs[0].windowId); }
      else { chrome.tabs.create({ url: _acilacak }, (t) => { if (t && t.id) { let _b = false; const onUpd = (id, info) => { if (id === t.id && info.status === 'complete' && !_b) { _b = true; try { chrome.tabs.onUpdated.removeListener(onUpd); } catch (e) {} gonder(t.id); } }; try { chrome.tabs.onUpdated.addListener(onUpd); } catch (e) {} setTimeout(() => { if (!_b) { _b = true; try { chrome.tabs.onUpdated.removeListener(onUpd); } catch (e) {} gonder(t.id); } }, 8000); } }); }
    });
    try { sendResponse({ status: "ok" }); } catch (e) {}
    }); // _gxIzin videox
    return true; // async (izin)
  }

  // [İSTEK] Video kaydı bitince kullanıcıyı VideoX paneline (/videox) yönlendir: kayıtlı panel sekmesini öne getir,
  // yoksa /videox sekmesini bul/aç.
  if (message.action === "videoxGit") {
    _gxIzin("videox", function (okIzin) {   // [AUTH] VideoX izni
    if (!okIzin) { try { sendResponse({ status: "error", message: "Bu ozellik icin yetkiniz yok (VideoX kapali)." }); } catch (e) {} return; }
    chrome.storage.local.get({ video_panel_tab_id: null, server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
      const origin = (res.server_origin || "https://goruntux.rgmedya.tr").replace(/\/+$/, "");
      const url = origin + "/videox";
      const odakla = (tid, windowId) => {
        try { chrome.tabs.update(tid, { active: true }, () => { void chrome.runtime.lastError; }); } catch (e) {}
        try { if (windowId != null) chrome.windows.update(windowId, { focused: true }, () => { void chrome.runtime.lastError; }); } catch (e) {}
      };
      const bulVeyaAc = () => {
        try {
          chrome.tabs.query({ url: url + "*" }, (tabs) => {
            if (tabs && tabs.length) { odakla(tabs[0].id, tabs[0].windowId); }
            else { try { chrome.tabs.create({ url: url }); } catch (e) {} }
          });
        } catch (e) { try { chrome.tabs.create({ url: url }); } catch (e2) {} }
      };
      if (res.video_panel_tab_id != null) {
        chrome.tabs.get(res.video_panel_tab_id, (t) => { if (!chrome.runtime.lastError && t && t.id != null) { odakla(t.id, t.windowId); } else { bulVeyaAc(); } });
      } else { bulVeyaAc(); }
    });
    try { sendResponse({ status: "ok" }); } catch (e) {}
    }); // _gxIzin videox
    return true; // async (izin)
  }

  // [TEŞHİS] İçerik script'i (webshot.js) -> buraya logla -> sunucu /teshis.
  if (message.action === "teshisLog") {
    try { xTeshisLog(message.msg, message.lvl); } catch (e) {}
    try { sendResponse({ ok: true }); } catch (e) {}
    return false;
  }

  // [GÖRÜNTÜX İLE RAPORLA Faz3] Widget profil butonu -> paneldeki açık rapor durumunu sorar.
  // panel_tab_id -> bridge.js -> panel sayfası yanıtlar {dolu, ad, sonTarihISO}. Yanıt yoksa
  // panelAcik:false döner (widget güvenli şekilde takvim moduna düşer).
  if (message.action === "gxPanelRaporDurum") {
    chrome.storage.local.get(['panel_tab_id'], (res) => {
      const panelTabId = res.panel_tab_id;
      if (!panelTabId) { try { sendResponse({ panelAcik: false, sebep: "panel-yok" }); } catch (_) {} return; }
      let bitti = false;
      const t = setTimeout(() => { if (!bitti) { bitti = true; try { sendResponse({ panelAcik: false, sebep: "panel-timeout" }); } catch (_) {} } }, 1800);
      try {
        chrome.tabs.sendMessage(panelTabId, { action: "gxRaporDurumSor", handle: message.handle || "" }, (resp) => {
          if (bitti) return; bitti = true; clearTimeout(t);
          const err = chrome.runtime.lastError;
          if (err || !resp) { try { sendResponse({ panelAcik: false, sebep: err ? err.message : "yanit-yok" }); } catch (_) {} return; }
          try { sendResponse(Object.assign({ panelAcik: true }, resp)); } catch (_) {}
        });
      } catch (e) { if (!bitti) { bitti = true; clearTimeout(t); try { sendResponse({ panelAcik: false, sebep: "exception" }); } catch (_) {} } }
    });
    return true; // async yanit
  }

  // [GÖRÜNTÜX İLE RAPORLA Faz4b] Widget profil hasatı -> panele URL listesi ilet; panel
  // kendi kanıtlanmış "Başlat" (startAutomation: /api/auto/start + startWordScan) akışıyla
  // taramayı başlatır (motor X sekmesini URL'lerde gezip yakalar). panel_tab_id gerekir.
  if (message.action === "gxProfilTaraBaslat") {
    chrome.storage.local.get(['panel_tab_id'], (res) => {
      const panelTabId = res.panel_tab_id;
      if (!panelTabId) { try { sendResponse({ status: "no-panel" }); } catch (_) {} return; }
      try {
        chrome.tabs.sendMessage(panelTabId, { action: "gxProfilTaraPanel", urls: message.urls || [], mod: message.mod || "", handle: message.handle || "" }, (resp) => {
          const err = chrome.runtime.lastError;
          try { sendResponse({ status: err ? "error" : "ok", detail: err ? err.message : (resp || {}) }); } catch (_) {}
        });
      } catch (e) { try { sendResponse({ status: "error", detail: String(e) }); } catch (_) {} }
    });
    return true; // async yanit
  }

  // [GX LINK RAPORU] Capture'SIZ yol: widget bulunan linkleri yollar -> panele ilet (gxProfilLinkRaporPanel);
  // panel profil adiyla YENI "sadece linkler" raporu kurar (XSavedReports, ekran goruntusu/sunucu-is YOK) ve
  // editorde acar. Tam-tarama (gxProfilTaraBaslat/startAutomation) yolundan AYRI. Iletim basarili olunca panel
  // sekmesi/penceresi ONE getirilir (admin raporu hemen gorsun). Yanit {ok} widget'a doner.
  // [PANEL OTO-AC] Panel KAPALIYSA (panel_tab_id yok / bayat) HATA verme -> capture gibi: yuku queue'ya al +
  // paneli ac (openPanelBackground); panel kaydolunca flushPendingLinkRapor teslim eder. Yanit {ok:true,
  // status:"panel-opening"} -> widget "panel aciliyor, rapor hazirlaniyor" gosterir.
  if (message.action === "gxProfilLinkRaporBaslat") {
    const payload = { urls: message.urls || [], items: message.items || [], handle: message.handle || "", ad: message.ad || "", ts: Date.now() };
    const _queueAc = (gxOrigin) => {
      chrome.storage.local.set({ gx_pending_linkrapor: payload }, () => { try { flushPendingLinkRapor(gxOrigin); } catch (_) {} });
      try { sendResponse({ ok: true, status: "panel-opening" }); } catch (_) {}
    };
    chrome.storage.local.get(['panel_tab_id', 'server_origin'], (res) => {
      const gxOrigin = message.origin || res.server_origin || "https://goruntux.rgmedya.tr";
      const panelTabId = res.panel_tab_id;
      if (!panelTabId) { _queueAc(gxOrigin); return; }   // panel yok -> queue + ac
      try {
        chrome.tabs.sendMessage(panelTabId, { action: "gxProfilLinkRaporPanel", urls: payload.urls, items: payload.items, handle: payload.handle, ad: payload.ad }, (resp) => {
          const err = chrome.runtime.lastError;
          if (!err) {
            try { chrome.tabs.update(panelTabId, { active: true }); } catch (_) {}
            try { chrome.tabs.get(panelTabId, (t) => { try { if (t && t.windowId != null) chrome.windows.update(t.windowId, { focused: true }); } catch (_) {} }); } catch (_) {}
            try { sendResponse({ ok: true, status: "ok", detail: (resp || {}) }); } catch (_) {}
          } else {
            _queueAc(gxOrigin);   // bayat panel_tab_id / panel hazir degil -> queue + ac (register'da teslim)
          }
        });
      } catch (e) { _queueAc(gxOrigin); }
    });
    return true; // async yanit
  }

  // SILINDI (v3.62): "savePanelOrigin" isleyicisi — registerPanel'in DOGRULAMASIZ atasi.
  // server_origin + panel_tab_id + client_id'yi meta[name=x-rapor-panel] kapisi OLMADAN
  // yaziyordu, yani herhangi bir sayfa kendini "panel" ilan edebilirdi. panel_tab_id
  // "panel kapaninca iptal" ve "tek panel" davranislarini surdugu icin bu ciddi bir saptir.
  // Cagirani yok; yerini registerPanel almis durumda.

  if (message.action === "registerPanel") {
    // SADECE gercek panel (meta-isaretli sayfa) buraya gelir. Iki is:
    //  (1) TEK PANEL: zaten canli bir panel sekmesi acikken yeni sekme panele girerse ->
    //      mevcut olani odakla, yeni sekmeyi KAPAT (kullanici acik panele yonlendirilir).
    //  (2) Aksi halde: bu sekmeyi guvenilir panel_tab_id olarak kaydet + server_origin/client_id.
    // Boylece panel_tab_id her zaman GERCEK paneli gosterir; onRemoved iptali ve tek-panel garantisi saglam olur.
    const rawOrigin = message.origin || "";
    const clientId = message.client_id || "";
    const senderTabId = sender.tab ? sender.tab.id : null;
    if (!rawOrigin || !senderTabId) { sendResponse({ status: "error", message: "origin/tab yok" }); return false; }
    // v3.78: API adresi = panelin ACILDIGI origin (portu DAHIL). Eskiden ":3012" zorlaniyordu
    // (panel :3011, API :3012 ayrimi). Artik TEK PORT: panel hangi porttaysa (3011) eklenti de
    // API'yi ORADAN cagirir. Boylece 3011 hem paneli acar hem eklenti isini yapar. Port-bagimsiz:
    // panel :8080'de acilsa API de :8080. (Sunucu ayni app'i her iki portta sundugu icin calisir.)
    let apiOrigin = rawOrigin;
    try { const u = new URL(rawOrigin); apiOrigin = u.protocol + "//" + u.host; } catch (e) {}

    chrome.storage.local.get(['panel_tab_id'], (res) => {
      const storedPanelTabId = res.panel_tab_id || null;
      const finalizeAsPanel = () => {
        let updateData = { server_origin: apiOrigin, panel_tab_id: senderTabId };
        if (clientId) updateData.client_id = clientId;
        chrome.storage.local.set(updateData, () => {
          logToServer(`[registerPanel] Panel kaydedildi. TabID=${senderTabId}, Origin=${apiOrigin}`);
          // v3.75: Panel yeni acildi/kaydedildi -> bekleyen YEREL "Rapora Ekle" gorsellerini
          // simdi teslim et (panel kapaliyken eklenip kuyrukta bekleyenler). Panel sayfasinin
          // bridge.js'i localImage mesajini alip IndexedDB'ye yazar.
          try { flushPendingLocalImages(apiOrigin); } catch (e) {}
          try { flushPendingLinkRapor(apiOrigin); } catch (e) {}   // [GX LINK RAPORU] panel yeni kaydoldu -> bekleyen sadece-link raporunu teslim et
          // [TIK SECIM / Step 2] Panel yeni acildi -> X'te tiklenen (secili) gonderi linklerini
          // panele senkron et (kuyruk + onizleme). pending_tik_goto varsa Rapormatik sekmesine de gec.
          try {
            chrome.storage.local.get(['x_secili_tweetler', 'pending_tik_goto'], (r2) => {
              const arr = ((r2 && r2.x_secili_tweetler) || []).map((x) => x && x.link).filter(Boolean);
              const goto = !!(r2 && r2.pending_tik_goto);
              if (arr.length || goto) {
                setTimeout(() => {
                  try { chrome.tabs.sendMessage(senderTabId, { action: "gxTikLinkler", links: arr, goto: goto }, () => { if (chrome.runtime.lastError) {} }); } catch (e) {}
                }, 350);
              }
              if (goto) { try { chrome.storage.local.remove('pending_tik_goto'); } catch (e) {} }
            });
          } catch (e) {}
        });
        try { sendResponse({ status: "success", duplicate: false }); } catch (_) {}
      };

      if (storedPanelTabId && storedPanelTabId !== senderTabId) {
        // Kayitli panel sekmesi hala canli ve gercekten ayni panel origin'inde mi?
        chrome.tabs.get(storedPanelTabId, (existingTab) => {
          const err = chrome.runtime.lastError;
          let liveSameOriginPanel = false;
          if (!err && existingTab && existingTab.url) {
            // [TEK PANEL — PATH FARKINDA] /videox AYNI origin ama AYRI panel. Bayat panel_tab_id bir /videox sekmesini
            // gosterirse, yeni ana panel (/) onu "ikiz" sanip KAPANIYORDU. Cozum: mevcut sekme /videox ise ana-panel ikizi SAYMA.
            try { const _eu = new URL(existingTab.url); liveSameOriginPanel = (_eu.origin === rawOrigin) && !/^\/videox\/?$/i.test(_eu.pathname); } catch (e) {}
          }
          if (liveSameOriginPanel) {
            logToServer(`[registerPanel] Panel zaten acik (Tab ${storedPanelTabId}). Yeni sekme (${senderTabId}) kapatiliyor, mevcut odaklaniyor.`);
            chrome.tabs.update(storedPanelTabId, { active: true }, () => { if (chrome.runtime.lastError) { /* ignore */ } });
            if (existingTab.windowId != null) {
              chrome.windows.update(existingTab.windowId, { focused: true }, () => { if (chrome.runtime.lastError) { /* ignore */ } });
            }
            try { sendResponse({ status: "success", duplicate: true }); } catch (_) {}
            // Yeni (fazla) sekmeyi kisa gecikmeyle kapat.
            setTimeout(() => { chrome.tabs.remove(senderTabId, () => { if (chrome.runtime.lastError) { /* ignore */ } }); }, 400);
            return;
          }
          // Eski panel_tab_id olu/gecersiz -> bu sekmeyi panel yap.
          finalizeAsPanel();
        });
      } else {
        finalizeAsPanel();
      }
    });
    return true; // async yanit (chrome.tabs.get / sendResponse)
  }

  if (message.action === "completeJobAndFocusPanel") {
    const targetOrigin = message.origin || "https://goruntux.rgmedya.tr";
    logToServer(`[completeJobAndFocusPanel] Otomasyon tamamlandı. Panel aranıyor: ${targetOrigin}`);
    
    let targetHost = "";
    try {
      targetHost = new URL(targetOrigin).hostname;
    } catch(e) {}

    chrome.tabs.query({}, (tabs) => {
      try {
        // v4.43: BASLIK eslesmesi KALDIRILDI (goToPanel ile tutarli). Panel DAIMA sunucu host'unda
        // (server_origin) -> host eslesmesi kesin. (titleMatch "xrapor" zaten panel basligi "GörüntüX"
        // ile eslesmiyordu; host-only hem dogru hem de yabanci "goruntux/xrapor" baslikli sayfalari secmez.)
        let panelTab = tabs.find(t => {
        if (!t.url) return false;

        let tabHost = "";
        try {
          tabHost = new URL(t.url).hostname;
        } catch(e) {}

        return targetHost && tabHost && targetHost === tabHost;
      });
      
      if (panelTab) {
        // Sekmeyi aktif et ve pencereyi öne al
        chrome.tabs.update(panelTab.id, { active: true }, () => {
          chrome.windows.update(panelTab.windowId, { focused: true }, () => {
            // v3.66: tarama bir SEBEPLE durduysa panele bildir (captcha/checkpoint).
            // Sebep bossa normal bitis/elle durdurma -> hicbir sey gonderilmez.
            if (message.sebep) taramaDurduBildir(panelTab.id, message.sebep);
            // Sonrasında otomasyon yapılan tivit sekmesini kapat
            // SOSYAL SEKMEYI KAPATMA (kullanici istegi): yalnizca panele odaklan; sosyal medya
            // sekmesi (X/Instagram vs.) ACIK kalsin. (Onceden: chrome.tabs.remove(sender.tab.id))
          });
        });
      } else {
        // Bulunamazsa yeni bir sekmede paneli aç
        let fallbackUrl = targetOrigin;   // v3.78: tek port -> donusum yok
        chrome.tabs.create({ url: fallbackUrl, active: true }, (newTab) => {
          if (chrome.runtime.lastError) return;
          chrome.windows.update(newTab.windowId, { focused: true }, () => {
            // SOSYAL SEKMEYI KAPATMA (kullanici istegi): yalnizca panele odaklan; sosyal medya
            // sekmesi (X/Instagram vs.) ACIK kalsin. (Onceden: chrome.tabs.remove(sender.tab.id))
          });
        });
      }
    } catch (err) {
        logToServer(`[completeJobAndFocusPanel query callback error] ${err.message}`);
      }
    });
    sendResponse({ status: "success" });
    return false;
  }

  if (message.action === "getExtensionVersion") {
    // Damga = manifest + icerik hash ("1.0·hash"); bridge.js bunu data-gx-version'a yazar.
    _eklentiSurumDamga().then((v) => { try { sendResponse({ version: v }); } catch (e) {} });
    return true;   // async (icerik hash hesabi)
  }

  // v4.13: Widget'ın sürüm-kilidi için. KURULU eklenti sürümü (getManifest) + sunucunun
  // bildirdigi EN GUNCEL surum (ext_latest_version, /api/status). Widget bunlari kiyaslayip
  // eskiyse "Rapora Ekle" yerine kilit ekrani gosterir (panelin startAutomation kilidinin ikizi).
  // Cross-origin fetch: background host_permissions <all_urls> ile CORS'a takilmaz.
  // FAIL-OPEN: sunucuya ulasilamaz/latest bossa latestVersion="" doner -> widget KILITLEMEZ.
  if (message.action === "getVersionStatus") {
    // localVersion = icerik-hash damgasi ("1.0·hash"); latestVersion = sunucunun ext_latest_version.
    // Panel/widget bunlari STRING-ESITSIZLIGI ile kiyaslar (semver DEGIL; hash sirali degil).
    const origin = message.origin || "https://goruntux.rgmedya.tr";
    const zamanAsimi = new Promise((resolve) => setTimeout(() => resolve(""), 3000));
    const guncelGetir = fetch(`${origin}/api/status`)
      .then((r) => r.json())
      .then((data) => (data && data.ext_latest_version) || "")
      .catch(() => "");
    Promise.all([_eklentiSurumDamga(), Promise.race([guncelGetir, zamanAsimi])]).then(([localVersion, latestVersion]) => {
      try { sendResponse({ localVersion: localVersion, latestVersion: latestVersion }); } catch (e) {}
    });
    return true;   // async sendResponse
  }

  // [AUTH] widget.js (icerik scripti) oturum+izin durumunu buradan okur. SW otorite; cache tazelenip doner.
  // gateAcik=false ise widget kapilari atlar (bugunku acik davranis).
  if (message.action === "getAuthState") {
    _gxGateAcik((gateAcik) => {
      _gxAuthState((a) => {
        var base = a || { loggedIn: false, locked: false, perms: { extension: false, download: false, videox: false }, stamp: "" };
        // [GUNCEL] Kurulu damga (yerel) sunucunun en guncel'inden (base.stamp = ext_latest_version) FARKLIYSA
        // -> ESKI (yesil yuzeyler gizlenir, mavi "Guncelle" karti cikar). Biri bos/hesaplanamaz -> eski=false
        // (fail-open; panel refreshStatus mantigiyla ayni STRING-ESITSIZLIGI).
        _eklentiSurumDamga().then((yerel) => {
          var sunucu = base.stamp || "";
          var eski = !!(yerel && sunucu && yerel !== sunucu);
          try { sendResponse(Object.assign({ gateAcik: gateAcik, outdated: eski, localVersion: yerel }, base)); } catch (e) {}
        }).catch(() => {
          try { sendResponse(Object.assign({ gateAcik: gateAcik, outdated: false }, base)); } catch (e) {}
        });
      }, !!(message && message.force));
    });
    return true;   // async
  }

  // SILINDI (v3.62): "detectActiveProfile" isleyicisi. TUM sekmeleri tarayip acik bir X
  // profilinden kullanici adini cikariyor ve cagirana donduruyordu. Cagirani bridge.js'teki
  // (yine silinen) GX_DETECT_ACTIVE_PROFILE daliydi ve o dal her sayfada dinleniyordu
  // -> herhangi bir site kurbanin X kullanici adini sorabilirdi. Panel bu yolu kullanmiyordu.

  // SILINDI (v3.62): "startScan" isleyicisi. Cagiranin verdigi job'a gore x.com'da sekme
  // aciyordu (profil/detayli/arama asamalari). Tek cagirani bridge.js'teki GX_START_SCAN
  // daliydi; panel o olayi HIC gondermiyor (app.py grep'i ile dogrulandi). Kurdugu
  // gecerliVeri{retweets,quotes,likes} yapisi zaten onceki urunun kazima motoruna aitti.

  // SILINDI (v3.65): app.py'de KARSILIGI OLMAYAN 6 uca POST atan yetim isleyiciler —
  // updateServerStatus (/api/extension/update_status), submitServerResult ve ikinci bir
  // gonderim blogu (/api/extension/submit_result), submitLocalResult
  // (/api/extension/submit_local_result), updateTweetViews (/api/tweets/update_views),
  // saveInteractionsToServer (/api/tweets/save_interactions), closeActiveTab.
  // Hepsi onceki X otomasyon programinin sunucu API'sine konusuyordu; bu depoda o rotalar
  // YOK, yani istekler 404 alip .catch ile sessizce yutuluyordu. Ucu ayrica
  // credentials:'include' ile gonderiyordu — yani ucuncu bir origin'e kullanici cerezi.
  // Cagiranlari widget.js'in olu kazima motorundaydi, o da bu commit'te silindi.

  // SILINDI (v3.61): "syncTwitterCookies" isleyicisi. X oturum cerezlerini okuyup
  // CAGIRANI HIC DOGRULAMADAN geri donduruyordu (bu blokta 'origin' kelimesi bile
  // gecmiyordu). Cifti olan bridge.js dinleyicisi de her http(s) sayfasinda calisiyordu
  // -> ziyaret edilen herhangi bir site cerezleri isteyip sizdirabilirdi.
  // Ozellik ZATEN OLUYDU: panel bu olayi hicbir yerde tetiklemiyor (sunucu tarafi Word
  // uretimi tarayiciya tasinirken yol olmus, tesisati sokulmemis). Manifest'teki
  // "cookies" izni de kaldirildi — chrome.cookies'in tek kullanimi buydu.
});

// SILINDI (v3.85): "render olmadan once panele yonlendir" onUpdated dinleyicisi.
// SAHADA PATLADI: kullanici AYNI IP'de BASKA PORTTA calisan baska bir program acmaya
// calisirken ("95..." yazinca) Chrome adres cubugunda paneli otomatik-tamamliyor,
// dinleyici 'loading' durumunda tab.url'i (henuz gidilmemis panel adresi) yakalayip
// kullaniciyi acik panele yonlendiriyordu. Iki kok sorun: (1) port ':3011' SABITTI ->
// panel baska porttaysa hem yanlis hem de host'a (IP) gore eslesince farkli-port navigasyonu
// yakaliyordu; (2) 'loading' + otomatik-tamamlama = kullanici daha portu YAZMADAN yonlendirme.
// Tek-panel davranisi ZATEN registerPanel'de var ve GUVENLI: yalnizca <meta name="x-rapor-panel">
// tasiyan GERCEK panel sayfasi tetikler (baska program tetiklemez) ve ORIGIN (host+PORT)
// esitligine bakar. Kayip: kucuk bir "flas" (duplike panel DOMContentLoaded'a kadar yuklenir,
// sonra registerPanel odaklayip kapatir) — false-trigger'a kiyasla kabul edilebilir.

// Eklenti simgesine tiklaninca: panel ACIKSA o sekmeye git, DEGILSE yeni sekmede ac.
chrome.action.onClicked.addListener((tab) => {
  // [RT LİSTE VİDEOSU — TETİK TAŞINDI] Video kaydı tetiği artık X sol-nav yeşil "+" SS butonunda SAĞ-TIK
  // (tweet detayda -> video modu, sol-tık kaydeder; bkz widget.js xNavVideoModToggle). Toolbar bu yüzden
  // ARTIK her sayfada DOĞRUDAN PANELE gider (eski status -> xVideoGoster dalı kaldırıldı).
  // [WEBSHOT: SAĞ-TIK] Toolbar butonu diğer TÜM sayfalarda da panele gider (webshot yakalama sağ-tık menüsünde).
  chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr", panel_tab_id: null }, (res) => {
    let panelUrl = (res.server_origin || "https://goruntux.rgmedya.tr") + '/';
    const focusTab = (t) => {
      chrome.tabs.update(t.id, { active: true }, () => { if (chrome.runtime.lastError) { /* ignore */ } });
      if (t.windowId != null) chrome.windows.update(t.windowId, { focused: true }, () => { if (chrome.runtime.lastError) { /* ignore */ } });
    };
    const gxOrigin = res.server_origin || "https://goruntux.rgmedya.tr";
    const findOrOpen = () => {
      chrome.tabs.query({}, (tabs) => {
        // Mevcut GX'i ORIGIN ile bul (eski ':3011' dev-portu uretimde eslesmiyordu -> hep yeni sekme).
        let existingTab = tabs.find(t => _ayniOrigin(t.url || "", gxOrigin));
        if (existingTab) focusTab(existingTab);
        else chrome.tabs.create({ url: panelUrl });
      });
    };
    // panel_tab_id: yasiyor DEGIL -> HALA GX mi? (bayat olabilir: ayni sekmede GX->CY). Degilse birak + GX ac.
    if (res.panel_tab_id) {
      _panelGecerli(res.panel_tab_id, gxOrigin, (ok, pt) => {
        if (ok && pt) focusTab(pt);
        else { chrome.storage.local.remove('panel_tab_id', () => {}); findOrOpen(); }
      });
    } else {
      findOrOpen();
    }
  });
});

// [WEBSHOT SAĞ-TIK] HER web sayfasinda (google.com dahil) sag-tik menusune "Ekran Goruntusu Al" ekler.
// YALNIZ sosyal medyada (X/IG/FB/TikTok/YouTube) GORUNMEZ (kullanici karari: sosyalde ASLA; orada ozel akis var).
// Tiklayinca webshot.js enjekte + DOGRUDAN yakalama (yuzen menuyu atla). Gorunurluk SENKRON xSosyalMi ile
// (xWebshotPopupOlmali async'ti -> google.com'da gec/kacak gorunurluk olabiliyordu; sync -> guvenilir).
// Toolbar butonu artik HER yerde panele gider (yuzen menu/popup kaldirildi).
// [TEŞHİS] webshot sağ-tık akışını sunucu /teshis log'una yaz (hata sahada görünür). İçerik script'i (webshot.js)
// de 'teshisLog' mesajıyla buraya yollar -> sayfa CSP'sine takılmadan buradan POST edilir.
function xTeshisLog(msg, lvl) {
  try {
    chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, function (r) {
      try {
        fetch(((r && r.server_origin) || "https://goruntux.rgmedya.tr").replace(/\/+$/, "") + "/api/teshis/log", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lvl: lvl || "info", msg: "[webshot] " + String(msg).slice(0, 400) })
        }).catch(function () {});
      } catch (e) {}
    });
  } catch (e) {}
}
var XW_MENU_ID = 'gx-webshot-capture';
function xWebshotSagTikGizle(tab) {   // true = menu GIZLI (sosyal veya http/https disi); false = GOSTER
  try { return !tab || !tab.url || !/^https?:\/\//i.test(tab.url) || xSosyalMi(tab.url); } catch (e) { return false; }
}
function xWebshotMenuKur() {
  try {
    chrome.contextMenus.removeAll(function () {
      void chrome.runtime.lastError;
      try {
        chrome.contextMenus.create({
          id: XW_MENU_ID,
          title: 'GörüntüX: Ekran Görüntüsü Al',
          contexts: ['page'],
          documentUrlPatterns: ['http://*/*', 'https://*/*']
        }, function () { void chrome.runtime.lastError;
          try { chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) { if (tabs && tabs[0]) xWebshotMenuGorunur(tabs[0]); }); } catch (e) {}
        });
      } catch (e) {}
    });
  } catch (e) {}
}
function xWebshotMenuGorunur(tab) {
  try { chrome.contextMenus.update(XW_MENU_ID, { visible: !xWebshotSagTikGizle(tab) }, function () { void chrome.runtime.lastError; }); } catch (e) {}
}
try { chrome.runtime.onInstalled.addListener(xWebshotMenuKur); } catch (e) {}
try { chrome.runtime.onStartup.addListener(xWebshotMenuKur); } catch (e) {}
xWebshotMenuKur();   // SW her uyandiginda da kur (removeAll + create idempotent)
try { chrome.tabs.onActivated.addListener(function (info) { try { chrome.tabs.get(info.tabId, function (t) { if (!chrome.runtime.lastError) xWebshotMenuGorunur(t); }); } catch (e) {} }); } catch (e) {}
try { chrome.tabs.onUpdated.addListener(function (tabId, ci, tab) { if (ci && (ci.status === 'complete' || ci.url)) xWebshotMenuGorunur(tab); }); } catch (e) {}
try {
  chrome.contextMenus.onClicked.addListener(function (info, tab) {
    if (!info || info.menuItemId !== XW_MENU_ID || !tab || tab.id == null) { try { xTeshisLog("sağ-tık: tab/menu geçersiz", "warn"); } catch (e) {} return; }
    if (xWebshotSagTikGizle(tab)) { try { xTeshisLog("sağ-tık: uygun olmayan sayfa, atlandı. url=" + (tab.url || ""), "warn"); } catch (e) {} return; }
    // [PDF WEBSHOT] Chrome'da açık web PDF'i -> webshot.js enjekte EDİLEMEZ -> panelde pdf.js yakalama akışı.
    if (/\.pdf(\?|#|$)/i.test(tab.url || "")) {
      chrome.storage.local.get({ x_pdf_webshot: true }, function (cfg) {
        if (cfg && cfg.x_pdf_webshot !== false) { try { xTeshisLog("[pdf] sağ-tık -> PDF yakalama. url=" + (tab.url || "")); xPdfYakalaBaslat(tab); } catch (e) { try { xTeshisLog("[pdf] başlat throw: " + ((e && e.message) || e), "error"); } catch (e2) {} } return; }
        try { chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['webshot.js'] }, function () { void chrome.runtime.lastError; }); } catch (e) {}   // pdf yakalama bayrağı kapalı -> normal webshot (fallback)
      });
      return;
    }
    try { xTeshisLog("sağ-tık tıklandı -> webshot.js enjekte ediliyor. url=" + (tab.url || "") + " tabId=" + tab.id); } catch (e) {}
    // [DAYANIKLILIK] TEK executeScript: webshot.js artık DAİMA doğrudan yakalar (ayrı "bayrak" adımı KALDIRILDI ->
    // iki-adımlı SW/enjeksiyon yarışı ve 'seçildi ama bir şey olmadı' hatası biter). lastError /teshis'e loglanır.
    try {
      chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['webshot.js'] }, function () {
        var err = chrome.runtime.lastError;
        try { xTeshisLog(err ? ("ENJEKSİYON HATASI: " + (err.message || err)) : "webshot.js enjekte edildi (ok).", err ? "error" : "info"); } catch (e) {}
      });
    } catch (e) { try { xTeshisLog("executeScript throw: " + ((e && e.message) || e), "error"); } catch (e2) {} }
  });
} catch (e) {}

// [PDF WEBSHOT] Chrome'da açık web PDF'ini background HOST-iziyle fetch et (CORS yok, çerez için credentials) +
// base64 -> panele yolla. Panel pdf.js (self-host) ile render edip kullanıcı sayfa seçip kırpar -> addToPool.
function xU8ToB64(u8) { var CH = 0x8000, s = ""; for (var i = 0; i < u8.length; i += CH) { s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); } return btoa(s); }
function xPdfYakalaBaslat(tab) {
  if (!tab || !tab.url) return;
  fetch(tab.url, { credentials: 'include' }).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
    var u8 = new Uint8Array(buf);
    if (!(u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46)) { try { xTeshisLog("[pdf] magic yok, PDF değil. url=" + tab.url, "warn"); } catch (e) {} return; }   // %PDF
    if (u8.length > 45 * 1024 * 1024) { try { xTeshisLog("[pdf] çok büyük (" + u8.length + " B), atlandı.", "warn"); } catch (e) {} return; }
    var b64; try { b64 = xU8ToB64(u8); } catch (e) { try { xTeshisLog("[pdf] base64 hata", "error"); } catch (e2) {} return; }
    chrome.storage.local.set({ pending_pdf_yakala: { dataB64: b64, src: tab.url, ts: Date.now() } }, function () {
      chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, function (res) {
        var origin = res.server_origin || "https://goruntux.rgmedya.tr", host = "";
        try { host = new URL(origin).hostname; } catch (e) {}
        chrome.tabs.query({}, function (tabs) {
          var pt = (tabs || []).find(function (t) { try { return t.url && new URL(t.url).hostname === host; } catch (e) { return false; } });
          if (pt) { try { chrome.tabs.update(pt.id, { active: true }, function () { if (pt.windowId != null) chrome.windows.update(pt.windowId, { focused: true }, function () { void chrome.runtime.lastError; }); }); } catch (e) {} setTimeout(flushPendingPdf, 150); }
          else { try { chrome.tabs.create({ url: origin, active: true }, function () { void chrome.runtime.lastError; }); } catch (e) {} }   // yeni panel: registerPanel + ~3.5sn retry teslim eder
        });
      });
    });
  }).catch(function (e) { try { xTeshisLog("[pdf] fetch hata: " + ((e && e.message) || e), "error"); } catch (e2) {} });
}
function flushPendingPdf() {
  chrome.storage.local.get(['pending_pdf_yakala', 'panel_tab_id'], function (r) {
    var p = r && r.pending_pdf_yakala, tid = r && r.panel_tab_id;
    if (!p || tid == null) return;
    chrome.tabs.get(tid, function (t) {
      if (chrome.runtime.lastError || !t) return;
      try { chrome.tabs.sendMessage(tid, { action: "pdfYakala", dataB64: p.dataB64, src: p.src }, function () { if (!chrome.runtime.lastError) { try { chrome.storage.local.remove('pending_pdf_yakala'); } catch (e2) {} } }); } catch (e) {}
    });
  });
}

// --- SERVER POLLING SYSTEM ---

function checkServerJobs() {
  _gxIzin("extension", function (_okExt) {   // [AUTH] giris yok / eklenti izni kapali -> sunucu otomasyon yoklamasini atla (401 spam'i de onler)
  if (!_okExt) { return; }
  try {
    chrome.storage.local.get(null, (allStorage) => {
      try {
        let rawOrigin = allStorage.server_origin || "https://goruntux.rgmedya.tr";
        let origin = (rawOrigin.startsWith('http://') || rawOrigin.startsWith('https://'))
          ? rawOrigin
          : "https://goruntux.rgmedya.tr";
        let role = allStorage.browser_role || "word";

        let activeJobFound = false;
        for (let key in allStorage) {
          if (key.startsWith('x_profil_gorevi_') && allStorage[key] && allStorage[key].aktif) {
            activeJobFound = true;
            break;
          }
        }

        if (activeJobFound) {
          // Aktif görev sürerken yeni görev ÇEKMİYORUZ (çift işleme olmasın) ama yine de
          // heartbeat gönderiyoruz. Böylece eklenti bir kez yüklendikten sonra tarama
          // sürerken bile panel "Eklenti bekleniyor" durumuna DÜŞMEZ.
          fetch(`${origin}/api/extension/heartbeat?role=${role}`).catch(() => {});
          return;
        }

        // logToServer(`[checkServerJobs] Sunucu sorgulanıyor. Rol: ${role}, Origin: ${origin}`);
        fetch(`${origin}/api/extension/poll_job?role=${role}`)
          .then(response => response.json())
          .then(data => {
            try {
              if (data.status === "success" && data.job) {
                logToServer(`[checkServerJobs] Görev alındı: ${data.job.job_id} (mod: ${data.job.scrape_mode})`);
                processServerJob(data.job, origin);
              } else if (data.status === "no_job" && data.close_browser) {
                logToServer(`[checkServerJobs] Görev yok, tarayıcı kapatılıyor...`);
                chrome.windows.getAll({}, (wins) => {
                  wins.forEach(w => {
                    chrome.windows.remove(w.id);
                  });
                });
              }
            } catch (innerErr) {
              logToServer(`[checkServerJobs fetch callback error] ${innerErr.stack || innerErr}`);
            }
          })
          .catch(err => {
            // Sunucu kapalı veya ulaşılamıyor
          });
      } catch (err) {
        logToServer(`[checkServerJobs storage callback error] ${err.stack || err}`);
      }
    });
  } catch (outerErr) {
    logToServer(`[checkServerJobs outer error] ${outerErr.stack || outerErr}`);
  }
  }); // _gxIzin extension
}

function startPolling() {
  if (pollIntervalId) clearInterval(pollIntervalId);
  pollIntervalId = setInterval(checkServerJobs, 2000);
}

let __xJobStarting = false;
function processServerJob(job, origin) {
  try {
    // Senkron kilit: mesajla-başlatma (startWordScan) ile yoklama (checkServerJobs) aynı anda
    // çağırırsa iki sekme açılmasını engeller. Görev depolanınca activeJobFound koruması devralır.
    if (__xJobStarting) {
      logToServer(`[processServerJob] Zaten başlatılıyor, çift-başlatma atlandı. ID: ${job.job_id}`);
      return;
    }
    __xJobStarting = true;
    setTimeout(() => { __xJobStarting = false; }, 4000);
    logToServer(`[processServerJob] Sunucu görevi işlenmeye başlıyor. ID: ${job.job_id}`);
    chrome.tabs.query({}, (tabs) => {
      try {
        // X, Twitter, Instagram veya Facebook sekmesini bul (Faz FB-1: FB eklendi —
        // aksi halde acik bir FB sekmesi is-sekmesi olarak yeniden kullanilmaz, yenisi acilir)
        let workerTab = tabs.find(t => t.url && (t.url.includes('x.com') || t.url.includes('twitter.com') || t.url.includes('instagram.com') || xIsFbHost(xUrlOf(t.url) ? xUrlOf(t.url).hostname : '')));
        
        let targetUrl = "";
        let jobDetails = {};
        
        if (job.scrape_mode === 'word' && job.tweet_urls && job.tweet_urls.length > 0) {
          // Helper to extract username from URL
          const extractUsername = (url) => {
            if (url.includes('instagram.com')) {
              return "instagram";
            }
            // Faz FB-1: FB dali X regex'lerinden ONCE gelmeli. Yoksa FB linki null doner ve
            // asagida (`if (!username) return;`) SESSIZCE DUSER -> kuyruk bos, total_count 0,
            // is bir sekme acip cikmaza girer. Sunucudaki pool_group_key ile AYNI 'fb:' oneki.
            if (xPlatformOf(url) === 'fb') {
              const c = xFbCanonical(url);
              const u = xUrlOf(c);
              const p = u ? String(u.pathname || '').replace(/\/+$/, '') : '';
              let m = p.match(/^\/groups\/([^/]+)\/posts\//i);
              if (m) return 'fb:group:' + m[1].toLowerCase();
              m = p.match(/^\/([^/]+)\/posts\//i);
              if (m) return 'fb:' + m[1].toLowerCase();
              const low = p.toLowerCase();
              if (low === '/permalink.php' || low === '/story.php') {
                const id = u && u.searchParams.get('id');
                if (id) return 'fb:' + id.toLowerCase();
              }
              // /share/p, /reel, /watch, /photo -> URL'de isim YOK. null DONME (dusurur);
              // yer tutucu ver ki gonderi kuyruga girsin; gercek ad Faz 2'de yakalamadan gelecek.
              return 'fb:@facebook_user';
            }
            // Faz TT-1: TikTok dali da X regex'lerinden ONCE. Yoksa link null doner ve
            // `if (!username) return;` ile SESSIZCE DUSER -> kuyruk bos kalir (FB'de yasandi).
            // Sunucudaki pool_group_key ile AYNI 'tt:' oneki.
            // Faz YT-1: X regex'lerinden ONCE. Kanal kapsamdaki formlarda URL'de YOK ->
            // yer tutucu ver ki gonderi kuyruga GIRSIN (null donersek sessizce duser).
            if (xPlatformOf(url) === 'yt') {
              const u = xUrlOf(xYtCanonical(url));
              const p = u ? String(u.pathname || '').replace(/\/+$/, '') : '';
              const m = p.match(/^\/@([^/]+)/i);
              if (m) return 'yt:' + m[1].toLowerCase();
              return 'yt:@youtube_user';
            }
            if (xPlatformOf(url) === 'tt') {
              const u = xUrlOf(xTtCanonical(url));
              const p = u ? String(u.pathname || '').replace(/\/+$/, '') : '';
              const m = p.match(/^\/@([^/]+)\/(?:video|photo)\/\d+/i);
              if (m) return 'tt:' + m[1].toLowerCase();
              // Kisa link (vm./vt./t/) -> URL'de isim YOK; yer tutucu ver ki kuyruga girsin.
              return 'tt:@tiktok_user';
            }
            if (url.includes('/status/')) {
              let match = url.match(/(?:x|twitter)\.com\/([a-zA-Z0-9_]{1,15})\/status/i);
              return match ? match[1].toLowerCase() : null;
            }
            let match = url.match(/(?:x|twitter)\.com\/([a-zA-Z0-9_]{1,15})\/?$/i);
            return match ? match[1].toLowerCase() : null;
          };

          // Helper to guarantee absolute URL with protocol prefix
          const ensureAbsoluteUrl = (url) => {
            let u = url.trim();
            if (!u.startsWith('http://') && !u.startsWith('https://')) {
              u = 'https://' + u;
            }
            return u;
          };

          // Group links by username
          let groups = {};
          job.tweet_urls.forEach(url => {
            let absUrl = ensureAbsoluteUrl(url);
            let username = extractUsername(absUrl);
            if (!username) return;
            if (!groups[username]) {
              groups[username] = { profile: null, tweets: [] };
            }
            const isTweet = absUrl.includes('/status/');
            // Faz FB-1: FB gonderisi ONCE kontrol edilmeli. Yoksa FB linki bu satirdaki
            // '/p/' || '/reel/' testine takilmayip PROFIL sayilir ve yanlis gorev tipi
            // (profile_header) alir. (FB /reel/ zaten '/reel/' iceriyor — ayrimi platform yapar.)
            const isFacebookPost = xIsFbPostUrl(absUrl);
            // Faz TT-1: TikTok gonderisi de IG testinden ONCE dislanmali; aksi halde
            // /@user/photo/123 linki '/p/' iceriyor gibi gorunmez ama kisa linkler ve
            // ileride /photo/ formu yanlis gorev tipine dusebilir.
            const isTiktokPost = xIsTtPostUrl(absUrl);
            const isYoutubePost = xIsYtPostUrl(absUrl);   // Faz YT-1
            const isInstagramPost = !isFacebookPost && !isTiktokPost && !isYoutubePost && (absUrl.includes('/p/') || absUrl.includes('/reel/'));
            if (isTweet || isInstagramPost || isFacebookPost || isTiktokPost || isYoutubePost) {
              if (groups[username].tweets.indexOf(absUrl) === -1) {
                groups[username].tweets.push(absUrl);
              }
            } else {
              groups[username].profile = absUrl;
            }
          });

          // Build structured task queue
          let structuredQueue = [];
          Object.keys(groups).forEach(username => {
            // Schedule a profile header screenshot ONLY if the user explicitly provided the profile URL
            if (groups[username].profile) {
              structuredQueue.push({
                type: "profile_header",
                url: groups[username].profile,
                username: username
              });
            }
            // Schedule all tweets belonging to this profile group
            groups[username].tweets.forEach(tUrl => {
              structuredQueue.push({
                type: "tweet_article",
                url: tUrl,
                username: username
              });
            });
          });

          if (structuredQueue.length > 0) {
            targetUrl = structuredQueue[0].url;
          } else {
            targetUrl = job.tweet_urls[0];
          }

          jobDetails = {
            aktif: true,
            job_id: job.job_id,
            asama: "word_taramasi",
            kuyruk: structuredQueue,
            aktifTivitUrl: targetUrl,
            tivitAdimi: "basla",
            is_server_job: true,
            server_origin: origin,
            combinedData: [],
            total_count: structuredQueue.length
          };
          logToServer(`[processServerJob] Word tarama görevi oluşturuldu. Toplam kuyruk uzunluğu: ${structuredQueue.length}. İlk URL: ${targetUrl}`);
        } else {
          // SILINDI (v3.67): 'list' modunun iki dali + isimsiz else dali. Ucu de onceki X
          // otomasyon programinin tarama tiplerini kuruyordu (detayli_tarama /
          // profil_taramasi) ve karsiliklari widget.js'te v3.65'te ZATEN silinmisti.
          // app.py scrape_mode'u UC yerde de "word" olarak gonderiyor; 'list' hic uretilmiyor.
          //
          // ONEMLI: eski 'else' dali ULASILABILIRDI — "word isi ama tweet_urls bos" durumu
          // oraya dusuyor ve sessizce bir PROFIL TARAMASI kuruyordu. Yani hatali bir is,
          // istenmeyen bir taramaya donusebiliyordu. Artik is birakiliyor ve sunucu serbest
          // birakiliyor; aksi halde gorev sunucuda "calisiyor" gorunup asili kalirdi.
          logToServer(`[processServerJob] Desteklenmeyen/eksik is atlandi. `
                    + `job_id=${job.job_id} scrape_mode=${job.scrape_mode} `
                    + `tweet_urls=${(job.tweet_urls || []).length} -> gorev birakiliyor.`);
          resetServerJobReliable(origin);
          return;
        }

        // Tüm gönderiler (X ve Instagram) doğrudan normal sayfada açılır; embed kullanılmaz.
        let navUrl = targetUrl;

        if (workerTab) {
          // Önce storage'a yaz, sonra sekmeyi yönlendir (onUpdated gelince storage hazır olsun)
          const storageKey = `x_profil_gorevi_${workerTab.id}`;
          let saveData = {};
          saveData[storageKey] = jobDetails;
          logToServer(`[processServerJob] Mevcut sekme yönlendiriliyor. Tab ID: ${workerTab.id}, URL: ${targetUrl}`);
          chrome.storage.local.set(saveData, () => {
            try {
              chrome.tabs.update(workerTab.id, { url: navUrl, active: true }, (tab) => {
                if (tab) {
                  chrome.windows.update(tab.windowId, { focused: true });
                }
              });
            } catch (tabUpdateErr) {
              logToServer(`[processServerJob tab update error] ${tabUpdateErr.stack || tabUpdateErr}`);
            }
          });
        } else {
          // Yeni sekme oluştur: Önce storage'a yaz, sonra sekmeyi aç (onUpdated tetiklenince storage hazır olacak)
          logToServer(`[processServerJob] Yeni sekme oluşturuluyor. URL: ${targetUrl}`);
          
          // Önce geçici bir tab ID ile storage yazıyoruz,
          // gerçek tab ID'yi tab oluştuğunda güncelleyeceğiz
          chrome.tabs.create({ url: navUrl, active: true }, (tab) => {
            try {
              if (!tab) {
                logToServer(`[processServerJob] Hata: chrome.tabs.create tab nesnesi döndürmedi.`);
                return;
              }
              const storageKey = `x_profil_gorevi_${tab.id}`;
              let saveData = {};
              saveData[storageKey] = jobDetails;
              logToServer(`[processServerJob] Yeni sekme oluşturuldu. Tab ID: ${tab.id}, storageKey: ${storageKey}`);
              // Storage'a yazılınca tab zaten yükleniyor olacak.
              // onUpdated complete olayı geldiğinde storage hazır olmayabilir,
              // bu yüzden kısa bir bekleme sonrasında widget'i tekrar fırlatıyoruz.
              chrome.storage.local.set(saveData, () => {
                logToServer(`[processServerJob] Local storage başarıyla güncellendi. Tab ID: ${tab.id}`);
                chrome.windows.update(tab.windowId, { focused: true });
                // Tab yükleme tamamlanmış olabilir ama storage geç yazıldıysa widget açılmamış olabilir.
                // Güvenlik için 1.5s sonra widget'i tekrar zorla fırlat.
                setTimeout(() => {
                  chrome.tabs.get(tab.id, (currentTab) => {
                    if (chrome.runtime.lastError || !currentTab) return;
                    if (currentTab.status === 'complete') {
                      logToServer(`[processServerJob] Gecikme ile widget tekrar firlatiyor. Tab ID: ${tab.id}`);
                      widgetiFirlat(tab.id);
                    }
                  });
                }, 1500);
              });
            } catch (tabCreateCallbackErr) {
              logToServer(`[processServerJob tab create callback error] ${tabCreateCallbackErr.stack || tabCreateCallbackErr}`);
            }
          });
        }
      } catch (innerErr) {
        logToServer(`[processServerJob query callback error] ${innerErr.stack || innerErr}`);
      }
    });
  } catch (outerErr) {
    logToServer(`[processServerJob outer error] ${outerErr.stack || outerErr}`);
  }
}

// SILINDI (v3.67): parseDateToMs. Onceki urunun "tarih araligi filtresi" tesisatiydi
// (start_date/end_date/start_time/end_time -> baslangicMs/bitisMs). Tek cagiranlari bu
// commit'te silinen olu processServerJob dallarindaydi. GorunuX'te tarih filtresi YOK.

async function cropImageInBackground(dataUrl, rect, dpr, vw) {
  try {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)[1];
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    const blob = new Blob([u8arr], { type: mime });
    const imageBitmap = await createImageBitmap(blob);
    
    const srcW = imageBitmap.width;
    const srcH = imageBitmap.height;

    // OLCEK: dpr'ye GUVENME, yakalanan goruntuden TURET.
    //
    // SAHA HATASI (2026-07-20, YouTube): CSS px -> goruntu px cevirimi dpr ile yapiliyordu,
    // ama gercek olcek srcW/viewportGenisligi'dir. Ikisi AYNI DEGIL — en yaygin sebep
    // KAYDIRMA CUBUGU: window.innerWidth cubugu ICERIR, yakalanan goruntu ise icerik
    // alanidir (olculdu: innerWidth=1280, documentElement.clientWidth=1265 -> %1.2 fark).
    // Etkisi CARPANSAL, dolayisiyla hata neredeyse TAMAMEN SAG kenarda birikir:
    //     sag kenar = R2 * (dpr/s),  sol kenar = L * (dpr/s)
    // YouTube'da L~8, R2~803 -> solda 0.1px (gorunmez), sagda ~10px -> tam olarak
    // kullanicinin bildirdigi "ince, tum yukseklikte SAG SERIT" (oneri kucuk resimleri).
    // Ayrica bu, R2'yi kucultmenin neden ise yaramadigini aciklar: serit = R2*(d-1),
    // R2 953->859 seridi 11.3px'ten 10.2px'e indirir (BIR piksel).
    // Olcegi olcerek turetmek kaydirma cubugu / tarayici yakinlastirmasi / kesirli dpr
    // durumlarinin HEPSINI birden cozer.
    let olcek = dpr;
    if (vw > 0 && srcW > 0) {
        const s2 = srcW / vw;
        // Akil sagligi: makul araligin disindaysa dpr'ye don (bozuk yakalama vb.)
        if (s2 > 0.2 && s2 < 8) olcek = s2;
    }
    // NOT (v3.60): burada bir "[crop TANI]" satiri vardi ve DAIRESELDI — vw>0 iken
    // olcek ZATEN srcW/vw'ye esit oldugu icin hesaplanan fark tanim geregi ~0 cikiyordu,
    // yani hicbir olcek uyusmazligini yakalayamazdi. Silindi. Gercek sorun kirpmada
    // degil kadraj dikdortgeninde cikti (widget.js, YouTube sag kenar siniri).
    if (Math.abs(olcek - dpr) > 0.005) {
        logToServer(`[crop] OLCEK duzeltildi: dpr=${dpr} -> olcek=${olcek.toFixed(4)} (srcW=${srcW}, vw=${vw})`);
    }

    let cropX = Math.round(rect.left * olcek);
    let cropY = Math.round(rect.top * olcek);
    let cropW = Math.round(rect.width * olcek);
    let cropH = Math.round(rect.height * olcek);
    
    // Sınırları kaynağa göre sınırla (out-of-bounds hatalarını engelle)
    if (cropX < 0) cropX = 0;
    if (cropY < 0) cropY = 0;
    if (cropX >= srcW) cropX = srcW - 1;
    if (cropY >= srcH) cropY = srcH - 1;
    
    if (cropX + cropW > srcW) {
      cropW = srcW - cropX;
    }
    if (cropY + cropH > srcH) {
      cropH = srcH - cropY;
    }
    
    if (cropW <= 0 || cropH <= 0) {
      return dataUrl;
    }
    
    const canvas = new OffscreenCanvas(cropW, cropH);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageBitmap, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
    
    const croppedBlob = await canvas.convertToBlob({ type: 'image/png' });
    const buffer = await croppedBlob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    return `data:image/png;base64,${base64}`;
  } catch (err) {
    console.log("cropImageInBackground error:", err);
    throw err;
  }
}
// X Rapor - Web Page to Extension Bridge Content Script

// 1. Mark that the extension is installed
document.documentElement.setAttribute('data-gx-installed', 'true');

// [HEARTBEAT] Eklenti CANLI oldugu surece her ~700ms documentElement'e taze zaman damgasi (data-gx-ping) yaz.
// (Panel bayatlama esigi 1.5sn -> 700ms araligi ~2 ping/pencere saglar: jitter'a karsi daha saglam, yanlis "yok" titremesi azalir.)
// Content script HER http(s) sayfasinda calisir, MV3 service worker uykusundan BAGIMSIZDIR.
// ⚠KRITIK (eski bug'in koku): eklenti KALDIRILINCA/KAPANINCA icerik script'i "orphan" olur ama JS baglami
// (setInterval) SAYFA YENILENENE DEK CALISMAYA DEVAM EDER -> naif versiyon ping atmayi surdurup paneli
// YANILTIR (yesil kalir, ancak F5'te duzelir). Orphan'da chrome.runtime.id UNDEFINED olur (ya da erisim throw).
// COZUM: her ping'te canliligi DENETLE -> eklenti gittiyse ping'i GUNCELLEME (bayatlar) -> panel staleness'tan
// (>2.5sn) ANINDA (sayfa yenilemeden) anlar: kutu kirmizi + sunucuya present:false (admin "yok").
(function () {
  function xEklentiCanli() {
    try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (e) { return false; }
  }
  function xRaporPing() {
    if (!xEklentiCanli()) {
      // ORPHAN (bu bridge'in eklentisi kaldirildi/devre-disi). AMA ayni sayfaya CANLI bir bridge (reload ->
      // onInstalled re-inject) enjekte edilmis olabilir; o canli bridge data-gx-ping tazeler. Ping TAZE ise
      // canli bridge VAR -> installed'a DOKUNMA (reload'da yanlis kirmizi flas olmasin). Ping BAYAT(>1.2sn) ise
      // gercekten gidildi -> installed='false': panelin MutationObserver'i POLL BEKLEMEDEN ANINDA kirmizi yapar.
      try {
        var _p = parseInt(document.documentElement.getAttribute('data-gx-ping') || '0', 10);
        if (!_p || (Date.now() - _p) > 1200) {
          if (document.documentElement.getAttribute('data-gx-installed') !== 'false') {
            document.documentElement.setAttribute('data-gx-installed', 'false');
          }
        }
      } catch (e) {}
      return;
    }
    // CANLI -> installed='true' TEYIT ET (orphan yanlislikla 'false' birakmis olabilir; 'false'->'true' gecisi
    // panel observer'ini tetikler -> reinstall'da ANINDA yesil) + taze ping damgasi. (Degismeyene setAttribute
    // yok -> observer gereksiz tetiklenmesin.)
    try {
      if (document.documentElement.getAttribute('data-gx-installed') !== 'true') {
        document.documentElement.setAttribute('data-gx-installed', 'true');
      }
      document.documentElement.setAttribute('data-gx-ping', String(Date.now()));
    } catch (e) {}
  }
  xRaporPing();
  try { setInterval(xRaporPing, 700); } catch (e) {}
})();

// Sürüm damgası = "1.0·<içerik-hash>" -> background.js'ten iste (hash SW dosya erişimi gerektirir;
// content script getManifest ile sadece "1.0"ı bilir). SENKRON "1.0" yazımı KALDIRILDI: hash'siz "1.0"
// sunucunun "1.0·hash"i ile bir an FARKLI görünüp yanıltıcı "güncelle" flaşına yol açıyordu. Damga
// gelene kadar boş bırak (boş -> panel kıyaslamayı atlar, fail-open). Eski (hash'siz) eklentiler hâlâ
// "1.0" yazar -> doğru şekilde "güncel değil" işaretlenir (hash-farkındalı yeni sürüme geçsin).
if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.sendMessage === "function") {
  try {
    chrome.runtime.sendMessage({ action: "getExtensionVersion" }, (response) => {
      if (chrome.runtime.lastError) { return; }
      if (response && response.version) {
        document.documentElement.setAttribute('data-gx-version', response.version);
      }
    });
  } catch (e) {
    // Ignore error
  }
}

// [GÖRÜNTÜX İLE RAPORLA Faz3] SW -> panel durum sorgusu için bekleyen istek haritası.
// Background 'gxRaporDurumSor' yollar; biz panele postMessage'le sorar, panelin
// GX_DURUM_YANIT cevabını eşleştirip sendResponse ile SW'ye döneriz.
var _gxDurumBekleyen = {};
var _gxDurumSayac = 0;

// 1.5. Panel kaydi (server_origin + panel_tab_id) — SADECE GERCEK PANEL.
// Panel HTML'inde <meta name="x-rapor-panel"> isareti var. Yalnizca bu isareti tasiyan sayfa
// kendini panel olarak kaydeder. Boylece rastgele http sekmeleri ya da is-sekmeleri panel_tab_id'yi
// ele geciremez; "panel kapaninca iptal" ve "tek panel/yonlendir" davranislari guvenilir olur.
function xRaporRegisterPanel() {
  try {
    const currentOrigin = window.location.origin;
    const isValid = currentOrigin.startsWith('http://') || currentOrigin.startsWith('https://');
    if (!isValid) return;
    const marker = document.querySelector('meta[name="x-rapor-panel"]');
    if (!marker) return; // gercek GoruntuX paneli degil -> panel olarak kaydetme
    chrome.runtime.sendMessage({
      action: "registerPanel",
      origin: currentOrigin,
      client_id: localStorage.getItem('x_client_id') || ""
    }, (resp) => {
      if (chrome.runtime.lastError) { return; }
      // Zaten baska bir sekmede panel aciksa eklenti onu odaklayip BU sekmeyi kapatir (resp.duplicate).
      // Ekstra bir sey yapmaya gerek yok; ama kapanmadan once kisa bir bilgi gosterebiliriz.
      if (resp && resp.duplicate) {
        try { document.documentElement.innerHTML =
          '<body style="background:#0d1117;color:#c9d1d9;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-size:18px;">Panel zaten baska bir sekmede acik, oraya yonlendiriliyorsunuz...</body>'; } catch (_) {}
      }
    });
  } catch (e) { /* ignore */ }
}

// [VIDEOX] VideoX sayfasi (<meta name="x-video-panel">) kendini AYRI "video panel" olarak kaydeder
// -> background video_panel_tab_id. GoruntuX panelinden bagimsiz (tek-panel surucusuyle catismaz).
function xVideoRegisterPanel() {
  try {
    if (!document.querySelector('meta[name="x-video-panel"]')) return;
    chrome.runtime.sendMessage({ action: "registerVideoPanel" }, (resp) => {
      if (chrome.runtime.lastError) { return; }
      // Zaten baska sekmede /videox aciksa eklenti onu odaklayip BU sekmeyi kapatir (resp.duplicate). Ana panelle AYNI akis.
      if (resp && resp.duplicate) {
        try { document.documentElement.innerHTML =
          '<body style="background:#0d1117;color:#c9d1d9;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-size:18px;">VideoX zaten baska bir sekmede acik, oraya yonlendiriliyorsunuz...</body>'; } catch (_) {}
      }
    });
  } catch (e) { /* ignore */ }
}

if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.sendMessage === "function") {
  try {
    // Panel kaydini DOM hazir olunca yap (meta isareti okunabilsin).
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { xRaporRegisterPanel(); xVideoRegisterPanel(); });
    } else {
      xRaporRegisterPanel(); xVideoRegisterPanel();
    }
    // SILINDI (v3.62): setUserAuth cagrisi. Bu dosya HER http(s) sayfasinda calistigi icin
    // her ziyaret edilen siteden KOSULSUZ gonderiliyordu ve isleyicisi server_origin'i
    // sayfanin origin'inden yazabiliyordu. Ustelik username sabit "user" idi — yani hicbir
    // gercek kimlik tasimyordu. Onceki urunun oturum tesisatindan kalma.
  } catch (e) {
    // Safe to ignore
  }
}

// 2. Panelden gelen postMessage olaylari.
//
// GUVENLIK KAPISI (v3.62). Bu dosya HER http(s) sayfasinda calisiyor (manifest
// content_scripts matches: http://*/*, https://*/*). Eskiden tek kontrol
// `event.source !== window` idi — ama o, sayfanin KENDI JS'ini engellemez; yalnizca
// iframe/baska pencere kaynaklarini eler. Yani ZIYARET EDILEN HERHANGI BIR SITE
// asagidaki dallari tetikleyebiliyordu (silinen cerez koprusuyle ayni sinif).
//
// Artik xRaporRegisterPanel ile AYNI kapi kullaniliyor: yalnizca <meta name="x-rapor-panel">
// isaretini tasiyan GERCEK panel sayfasi bu olaylari gonderebilir. Isaret app.py:780'de
// <head> icinde basiliyor, yani her script'ten ONCE hazir — panel islevi etkilenmez.
//
// SILINEN DALLAR (panelde HIC gondericisi yoktu, app.py grep'i ile dogrulandi):
//   GX_PING/PONG            -> varlik tespiti zaten data-gx-installed ile yapiliyor
//   GX_START_SCAN           -> sayfanin verdigi URL'i sekmede aciyordu
//   GX_DETECT_ACTIVE_PROFILE-> kurbanin X kullanici adini sayfaya donduruyordu
window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  // [VIDEOX] VideoX paneli (x-video-panel) -> Video'matik başlat: linkleri SW'ye ilet (o bir X sekmesine komut yollar).
  if (event.data && event.data.type === "X_VIDEOMATIK_BASLAT" && document.querySelector('meta[name="x-video-panel"]')) {
    try { chrome.runtime.sendMessage({ action: "videomatikBaslat", links: (event.data.links || []) }, () => { void chrome.runtime.lastError; }); } catch (e) {}
    return;
  }
  // [VIDEOX INDIR] VideoX panelindeki videoyu alt-klasöre indir: data-URL'yi SW'ye ilet (chrome.downloads ->
  // "GörüntüX - Videolar/VideoX Videoları/"), sonucu reqId ile panele geri yolla (panel ack gelmezse <a download>'a düşer).
  if (event.data && event.data.type === "GX_VIDEOX_INDIR" && document.querySelector('meta[name="x-video-panel"]')) {
    var _vxReq = event.data.reqId;
    try {
      chrome.runtime.sendMessage({ action: "videoxIndir", dataUrl: event.data.dataUrl, name: event.data.name || "" }, function (resp) {
        void chrome.runtime.lastError;
        try { window.postMessage({ type: "GX_VIDEOX_INDIR_SONUC", reqId: _vxReq, ok: !!(resp && resp.status === "success"), mesaj: (resp && resp.message) || "" }, "*"); } catch (e) {}
      });
    } catch (e) {
      try { window.postMessage({ type: "GX_VIDEOX_INDIR_SONUC", reqId: _vxReq, ok: false, mesaj: "eklenti hatasi" }, "*"); } catch (e2) {}
    }
    return;
  }
  // [CY TEMİZ KAYIT] Canlı Yayın sayfası (meta[name=cy-kayit]) kayıt düğmesi -> SW'ye ilet (serverless klip).
  // Yalnız CY işaretli sayfada relay edilir; rastgele site eklentiyi tetikleyemesin.
  if (event.data && (event.data.type === "CY_REC_START" || event.data.type === "CY_REC_STOP" || event.data.type === "CY_CLIP_CUT") && document.querySelector('meta[name="cy-kayit"]')) {
    try {
      if (event.data.type === "CY_REC_START") {
        chrome.runtime.sendMessage({ action: "cyRecStart", recId: event.data.recId, mode: event.data.mode, videoId: event.data.videoId || "", url: event.data.url || "", ad: event.data.ad || "" }, () => { void chrome.runtime.lastError; });
      } else if (event.data.type === "CY_CLIP_CUT") {
        chrome.runtime.sendMessage({ action: "cyClipCut", recId: event.data.recId }, () => { void chrome.runtime.lastError; });   // [KESİT] mevcut parçayı indir + kayda kesintisiz devam
      } else {
        chrome.runtime.sendMessage({ action: "cyRecStop", recId: event.data.recId }, () => { void chrome.runtime.lastError; });
      }
    } catch (e) {}
    return;
  }
  if (!document.querySelector('meta[name="x-rapor-panel"]')) return;   // yalnizca GERCEK panel

  // [PDF WEBSHOT] Panelde PDF overlay'inden yakalanan gorsel -> havuza (webshot addToPool ile AYNI yol: meta sunucuya, gorsel yerele).
  if (event.data && event.data.type === "GX_PDF_EKLE" && event.data.image && event.data.link) {
    try {
      chrome.storage.local.get({ server_origin: "https://goruntux.rgmedya.tr" }, (res) => {
        try { chrome.runtime.sendMessage({ action: "addToPool", origin: res.server_origin, title: event.data.title || "PDF", link: event.data.link, image: event.data.image, is_profile: false, group_override: "", dedup: false }, () => { void chrome.runtime.lastError; }); } catch (e) {}
      });
    } catch (e) {}
    return;
  }

  // Handle Force Poll requests
  if (event.data && event.data.type === "GX_FORCE_POLL") {
    try {
      chrome.runtime.sendMessage({ action: "forcePollJobs" }, () => {
        if (chrome.runtime.lastError) { /* ignore */ }
      });
    } catch(e) {}
  }

  // [TIK SECIM / Step 2] Panel Baslat/Temizle -> tum tik secimini temizle -> SW storage'i bosaltir.
  if (event.data && event.data.type === "GX_TIK_TEMIZLE") {
    try {
      chrome.runtime.sendMessage({ action: "tikSecimTemizle" }, () => {
        if (chrome.runtime.lastError) { /* ignore */ }
      });
    } catch(e) {}
  }

  // [TIK SECIM / Step 2] Panelden TEK/kismi link silinince -> o linkleri X tik secimden de cikar.
  if (event.data && event.data.type === "GX_TIK_CIKAR" && event.data.links) {
    try {
      chrome.runtime.sendMessage({ action: "tikSecimCikar", links: event.data.links }, () => {
        if (chrome.runtime.lastError) { /* ignore */ }
      });
    } catch(e) {}
  }

  // Word taramasını DOĞRUDAN başlat (poll_job'a bağlı olmadan; SW'yi uyandırır).
  if (event.data && event.data.type === "GX_START_WORD") {
    try {
      chrome.runtime.sendMessage({ action: "startWordScan", job: event.data.job }, () => {
        if (chrome.runtime.lastError) { /* ignore */ }
      });
    } catch(e) {}
  }

  // [PROFİL MENÜ] Rapor'matik'teki "Bir profili baştan tara" formu -> SW x_gx_pending_scan kurar +
  // doğru X alt-sekmesini açar; eklenti o sayfaya yüklenince mevcut resume (xProfilBeklemedekiTaramaKontrol) sürdürür.
  if (event.data && event.data.type === "GX_PROFIL_MENU_TARA" && event.data.handle) {
    try {
      chrome.runtime.sendMessage({ action: "profilMenuTara", handle: event.data.handle, secim: event.data.secim || {} }, () => {
        if (chrome.runtime.lastError) { /* ignore */ }
      });
    } catch(e) {}
  }

  // [PROFİL MENÜ] Panel: tarayıcıda açık bir X PROFİL sekmesinin handle'ını iste -> SW bulup döndürür -> panele geri postla.
  if (event.data && event.data.type === "GX_PROFIL_HANDLE_SOR") {
    try {
      chrome.runtime.sendMessage({ action: "profilAcikSekmeHandle" }, (resp) => {
        if (chrome.runtime.lastError) { /* ignore */ }
        try { window.postMessage({ type: "GX_PROFIL_HANDLE_YANIT", handle: (resp && resp.handle) || "" }, "*"); } catch (e) {}
      });
    } catch(e) {}
  }

  // Faz #1-A: yerel goruntu bayragini eklentiye bildir (widget bu bayraga gore goruntuyu
  // sunucuya gondermeyip panele iletir).
  if (event.data && event.data.type === "GX_SET_LOCAL_IMAGES") {
    try {
      chrome.runtime.sendMessage({ action: "setLocalImages", value: !!event.data.value }, () => {
        if (chrome.runtime.lastError) { /* ignore */ }
      });
    } catch(e) {}
  }

  // [GÖRÜNTÜX İLE RAPORLA Faz3] Panelin durum-sorgusu yanıtı -> bekleyen SW isteğini çöz.
  if (event.data && event.data.type === "GX_DURUM_YANIT" && event.data.reqId != null) {
    var _bek = _gxDurumBekleyen[event.data.reqId];
    if (_bek) {
      delete _gxDurumBekleyen[event.data.reqId];
      try { clearTimeout(_bek.t); } catch (e) {}
      try { _bek.cevapla({ dolu: !!event.data.dolu, ad: event.data.ad || "", sonTarihISO: event.data.sonTarihISO || "" }); } catch (e) {}
    }
  }

});

// Faz #1-A: SW'den gelen yerel goruntuyu panel sayfasina aktar (SW -> bridge -> panel).
// Panel (x-local-images.js) GX_LOCAL_IMAGE mesajini dinleyip IndexedDB'ye yazar.
if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    try {
      if (msg && msg.action === "localImage" && msg.link && msg.dataUrl) {
        window.postMessage({ type: "GX_LOCAL_IMAGE", link: msg.link, dataUrl: msg.dataUrl, mime: msg.mime || "" }, "*");
        sendResponse && sendResponse({ status: "ok" });
      }
      // [CY TEMİZ KAYIT] SW -> CY sayfası: kayıt durumu (started/done/error). SW->sayfa yönü (meta kapısı gerekmez).
      if (msg && msg.action === "cyRecStatus") {
        window.postMessage({ type: "CY_REC_STATUS", recId: msg.recId, durum: msg.durum, mesaj: msg.mesaj || "" }, "*");
        sendResponse && sendResponse({ status: "ok" });
      }
      // [RT VİDEO] SW -> panel: RT listesi videosunu panele ilet (panel IndexedDB'ye yazar, 1 gün saklar).
      if (msg && msg.action === "localVideo" && msg.dataUrl) {
        window.postMessage({ type: "GX_LOCAL_VIDEO", dataUrl: msg.dataUrl, name: msg.name || "", ts: msg.ts || 0 }, "*");
        sendResponse && sendResponse({ status: "ok" });
      }
      // [VIDEOX] SW -> VideoX paneli: Video'matik videosunu ilet (VideoX kalıcı depoya yazar).
      if (msg && msg.action === "localVideoX" && msg.dataUrl) {
        window.postMessage({ type: "GX_LOCAL_VIDEOX", dataUrl: msg.dataUrl, name: msg.name || "", ts: msg.ts || 0, splitler: (msg.splitler || []), hizlar: (msg.hizlar || []) }, "*");
        sendResponse && sendResponse({ status: "ok" });
      }
      // [PDF WEBSHOT] SW -> panel: yakalanacak web PDF'inin byte'ları (base64) -> panel overlay'i açar (pdf.js render + kırp).
      if (msg && msg.action === "pdfYakala" && msg.dataB64) {
        window.postMessage({ type: "GX_PDF_YAKALA", dataB64: msg.dataB64, src: msg.src || "" }, "*");
        sendResponse && sendResponse({ status: "ok" });
      }
      // v3.66: tarama bir SEBEPLE durduysa (TikTok captcha / Facebook dogrulama ekrani)
      // paneli haberdar et. Yon SW -> panel oldugu icin meta kapisi GEREKMEZ: bu mesaj
      // sayfadan gelmiyor, eklentinin kendi service worker'indan geliyor.
      if (msg && msg.action === "taramaDurdu" && msg.sebep) {
        window.postMessage({ type: "GX_TARAMA_DURDU", sebep: msg.sebep }, "*");
        sendResponse && sendResponse({ status: "ok" });
      }
      // [GÖRÜNTÜX İLE RAPORLA Faz3] SW profil butonu adına paneldeki rapor durumunu soruyor.
      // Panele postMessage'le sor, GX_DURUM_YANIT gelince SW'ye dön (async).
      if (msg && msg.action === "gxRaporDurumSor") {
        if (!document.querySelector('meta[name="x-rapor-panel"]')) { try { sendResponse({ dolu: false, sebep: "panel-degil" }); } catch (e) {} return false; }
        var reqId = "gx" + (++_gxDurumSayac) + "_" + Date.now();
        var cevaplandi = false;
        var cevapla = function (d) { if (cevaplandi) return; cevaplandi = true; try { sendResponse(d); } catch (e) {} };
        var t = setTimeout(function () { if (!cevaplandi) { delete _gxDurumBekleyen[reqId]; cevapla({ dolu: false, sebep: "panel-yanit-timeout" }); } }, 1200);
        _gxDurumBekleyen[reqId] = { cevapla: cevapla, t: t };
        try { window.postMessage({ type: "GX_DURUM_SOR", reqId: reqId, handle: msg.handle || "" }, "*"); }
        catch (e) { clearTimeout(t); delete _gxDurumBekleyen[reqId]; cevapla({ dolu: false, sebep: "post-hata" }); }
        return true; // async yanit
      }
      // [TIK SECIM / Step 2] SW -> panele secili tweet linklerini ilet. Panel sayfasi
      // GX_SECILEN_LINKLER dinler -> accumulatedLinks kuyruguna uzlastirir + onizlemeyi gunceller.
      // goto:true ise panelde Rapormatik sekmesine gecilir ("Rapor'matik'e Git!").
      if (msg && msg.action === "gxTikLinkler") {
        if (!document.querySelector('meta[name="x-rapor-panel"]')) { try { sendResponse({ ok: false, sebep: "panel-degil" }); } catch (e) {} return false; }
        try { window.postMessage({ type: "GX_SECILEN_LINKLER", links: msg.links || [], goto: !!msg.goto }, "*"); sendResponse && sendResponse({ ok: true }); }
        catch (e) { try { sendResponse({ ok: false, sebep: "post-hata" }); } catch (_) {} }
        return false;
      }
      // [TIK SECIM / Step 2] Widget "İptal" -> panel xWidgetTikLinks=[] sifirla (kuyruk korunur).
      if (msg && msg.action === "gxTikReset") {
        if (!document.querySelector('meta[name="x-rapor-panel"]')) { try { sendResponse({ ok: false }); } catch (e) {} return false; }
        try { window.postMessage({ type: "GX_TIK_RESET" }, "*"); sendResponse && sendResponse({ ok: true }); }
        catch (e) { try { sendResponse({ ok: false }); } catch (_) {} }
        return false;
      }
      // [GÖRÜNTÜX İLE RAPORLA Faz4b] SW -> panele profil tarama URL listesi ilet.
      if (msg && msg.action === "gxProfilTaraPanel") {
        if (!document.querySelector('meta[name="x-rapor-panel"]')) { try { sendResponse({ ok: false, sebep: "panel-degil" }); } catch (e) {} return false; }
        try { window.postMessage({ type: "GX_PROFIL_TARA", urls: msg.urls || [], mod: msg.mod || "", handle: msg.handle || "" }, "*"); sendResponse && sendResponse({ ok: true }); }
        catch (e) { try { sendResponse({ ok: false, sebep: "post-hata" }); } catch (_) {} }
        return false;
      }
      // [GX LINK RAPORU] SW -> panele capture'SIZ salt-link listesi ilet (panel XSavedReports ile profil adiyla
      // "sadece linkler" raporu kurup editorde acar). gxProfilTaraPanel ikizi; ayri tip -> capture tetiklenMEZ.
      if (msg && msg.action === "gxProfilLinkRaporPanel") {
        if (!document.querySelector('meta[name="x-rapor-panel"]')) { try { sendResponse({ ok: false, sebep: "panel-degil" }); } catch (e) {} return false; }
        try { window.postMessage({ type: "GX_PROFIL_LINK_RAPOR", urls: msg.urls || [], items: msg.items || [], handle: msg.handle || "", ad: msg.ad || "" }, "*"); sendResponse && sendResponse({ ok: true }); }
        catch (e) { try { sendResponse({ ok: false, sebep: "post-hata" }); } catch (_) {} }
        return false;
      }
    } catch (e) {}
    return false;
  });
}

// SILINDI (v3.61): 'gx_request_cookies' dinleyicisi — X oturum cerezlerini
// sayfaya veren kod yolu. Bu dosya HER http(s) sayfasinda calistigi icin (manifest
// content_scripts matches: http://*/*, https://*/*) ziyaret edilen herhangi bir site
// bu olayi tetikleyebiliyordu. Uc kusur ust uste binmisti:
//   1) Cagiran 'confirmed: true' gonderdiginde onay penceresi TAMAMEN atlaniyordu.
//   2) background.js tarafi cagiranin kim oldugunu HIC dogrulamiyordu.
//   3) Yanit, cerezler icindeyken sayfanin DOM'una CustomEvent ile birakiliyordu —
//      hemen ustundeki yorum satiri "avoiding exposing cookies in DOM" diyordu ama
//      yaptigi tam tersiydi.
// Sonuc: auth_token dahil X oturumu sizdirilabilirdi (sifre/2FA atlanir).
// Ozellik ZATEN KULLANILMIYORDU: panel bu olayi hicbir yerde tetiklemiyor ve sunucuda
// cerez tuketen kod yok — sunucu tarafi Word uretimi tarayiciya tasinirken yol olmus,
// tesisati sokulmemis. Islev kaybi YOK.

// ----------------- MV3 SERVIS WORKER KEEPALIVE -----------------
// MV3'te service worker boşta kalınca sonlanır; bu yüzden tarama bitip yeni tarama
// başlatılınca "F5 yapmadan başlamıyor" sorunu oluşuyordu. Kalıcı bir bağlantı (port)
// açık olduğu sürece SW canlı kalır. Panel açık olduğu sürece yoklama döngüsü ölmez,
// böylece "Başlat" F5 beklemeden çalışır. Chrome portu bir süre sonra kapatabilir;
// koptuğunda yeniden bağlanırız.
(function () {
  function xRaporKeepAlive() {
    try {
      const p = chrome.runtime.connect({ name: "x-rapor-keepalive" });
      // Boş bir port bazı Chrome sürümlerinde SW'yi canlı tutmaya yetmiyor.
      // Asıl güvenilir yöntem: port üzerinden düzenli aktivite (her 15 sn ping).
      // Bu, MV3'ün ~30 sn'lik boşta-kalma zaman aşımını sürekli sıfırlar.
      const pinger = setInterval(function () {
        try { p.postMessage({ t: "keepalive-ping" }); }
        catch (e) { clearInterval(pinger); }
      }, 15000);
      p.onDisconnect.addListener(function () {
        clearInterval(pinger);
        if (chrome.runtime.lastError) { /* ignore */ }
        setTimeout(xRaporKeepAlive, 1000);
      });
    } catch (e) {
      setTimeout(xRaporKeepAlive, 2000);
    }
  }
  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.connect) {
    xRaporKeepAlive();
  }
})();

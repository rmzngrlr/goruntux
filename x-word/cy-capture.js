// [CY TEMİZ KAYIT] GörüntüX eklentisi -> Canlı Yayın (CY) için SERVERLESS klip kaydı.
// Bu script CY sekmesinin TÜM frame'lerine (allFrames) enjekte edilir:
//   - HLS   : video CY ÜST-frame'indedir (hls.js MSE, same-origin -> captureStream TEMİZ).
//   - YouTube: video embed iframe'indedir. Script iframe İÇİNDE (youtube.com origin) çalıştığı için
//              video same-origin -> captureStream TEMİZ (sayfanın kendi JS'i cross-origin'den YAPAMAZ).
// Overlay YOK -> temiz klip. Durdurunca Blob -> data-URL -> SW (background.js) chrome.downloads ile indirir.
// (Çapraz-frame blob-URL geçersizliği + iframe'de user-gesture olmaması SW+data-URL yoluyla aşılır.)
//
// ⚠ RAM: chunk'lar bellekte birikir -> client-taraflı kayıtta MAX_MS tavanı ZORUNLU (sunucu yolundaki
//        2 saat burada mantıksız; uzun kayıt sekmeyi şişirir). "Ara sıra kısa klip" senaryosu için 15 dk.
(function () {
  if (window.__cyCapKuruldu) return;   // idempotent: çift enjeksiyonda çift listener olmasın
  window.__cyCapKuruldu = true;

  var MAX_MS = 15 * 60 * 1000;         // RAM-korumalı tavan: 15 dk
  var st = { rec: null, chunks: [], recId: null, stream: null, timer: null, mime: '' };

  function _ytFrameMi() {
    try { return /(^|\.)youtube(-nocookie)?\.com$/i.test(location.hostname); } catch (e) { return false; }
  }
  function _mimeSec() {
    var adaylar = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (var i = 0; i < adaylar.length; i++) {
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(adaylar[i])) return adaylar[i]; } catch (e) {}
    }
    return '';
  }
  // Bu frame kayıt hedefi mi? Değilse null -> sessizce yok say (çok hücre/çok iframe olabilir).
  function _hedefVideo(mode, videoId, recId) {
    try {
      if (mode === 'youtube') {
        if (!_ytFrameMi()) return null;
        if (videoId && location.href.indexOf(videoId) === -1) return null;   // çok YT hücresi -> DOĞRU iframe
        return document.querySelector('video');
      }
      // hls: yalnız ÜST frame + CY'nin işaretlediği video (data-cy-rec=recId)
      if (window.top !== window) return null;
      return document.querySelector('[data-cy-rec="' + recId + '"]') || document.querySelector('video') || null;
    } catch (e) { return null; }
  }

  function _temizle() {
    try { if (st.timer) { clearTimeout(st.timer); st.timer = null; } } catch (e) {}
    try { if (st.stream) st.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
    st.stream = null;
  }
  function _durdur() {
    try { if (st.rec && st.rec.state !== 'inactive') st.rec.stop(); } catch (e) {}
  }
  function _rapor(durum, recId, mesaj) {
    try { chrome.runtime.sendMessage({ action: 'cyCapStatus', durum: durum, recId: recId, mesaj: mesaj || '' }, function () { void chrome.runtime.lastError; }); } catch (e) {}
  }

  function _basla(msg) {
    var video = _hedefVideo(msg.mode, msg.videoId, msg.recId);
    if (!video) return;                       // bu frame hedef değil -> SESSİZ (başka frame raporlar)
    if (st.rec) { try { _durdur(); } catch (e) {} }

    var stream = null;
    try { stream = video.captureStream ? video.captureStream() : (video.mozCaptureStream ? video.mozCaptureStream() : null); }
    catch (e) { _rapor('error', msg.recId, 'captureStream hata (' + (e && e.message ? e.message : '') + ')'); return; }
    if (!stream) { _rapor('error', msg.recId, 'Bu tarayıcı captureStream desteklemiyor.'); return; }
    try {
      if (!stream.getVideoTracks || stream.getVideoTracks().length === 0) {
        _rapor('error', msg.recId, 'Video henüz oynatılmıyor (akışı başlatıp tekrar deneyin).'); return;
      }
    } catch (e) {}

    var mime = _mimeSec();
    var rec;
    try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}); }
    catch (e) { try { rec = new MediaRecorder(stream); } catch (e2) { _rapor('error', msg.recId, 'MediaRecorder açılamadı.'); return; } }

    st.rec = rec; st.chunks = []; st.recId = msg.recId; st.stream = stream; st.mime = rec.mimeType || mime || 'video/webm';
    rec.ondataavailable = function (ev) { try { if (ev.data && ev.data.size > 0) st.chunks.push(ev.data); } catch (e) {} };
    rec.onerror = function () { _rapor('error', msg.recId, 'Kayıt hatası (recorder).'); };
    rec.onstop = function () {
      var blob = null;
      try { blob = new Blob(st.chunks, { type: st.mime }); } catch (e) {}
      _temizle();
      st.rec = null; st.chunks = [];
      if (!blob || !blob.size) { _rapor('error', msg.recId, 'Boş kayıt (içerik yakalanamadı).'); return; }
      try {
        var fr = new FileReader();
        fr.onload = function () {
          try { chrome.runtime.sendMessage({ action: 'cyCapData', recId: msg.recId, dataUrl: fr.result, mime: st.mime, ad: msg.ad || '' }, function () { void chrome.runtime.lastError; }); } catch (e) {}
        };
        fr.onerror = function () { _rapor('error', msg.recId, 'Dosya okunamadı.'); };
        fr.readAsDataURL(blob);
      } catch (e) { _rapor('error', msg.recId, 'Dönüştürme hatası.'); }
    };
    try { rec.start(1000); }               // 1 sn'lik parçalar (moov/webm chunk)
    catch (e) { _rapor('error', msg.recId, 'Kayıt başlatılamadı (' + (e && e.message ? e.message : '') + ')'); st.rec = null; return; }
    st.timer = setTimeout(function () { _durdur(); }, MAX_MS);   // güvenlik tavanı
    _rapor('started', msg.recId, '');
  }

  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || !msg.action) return;
    if (msg.action === 'cyCapStart') { _basla(msg); return; }
    if (msg.action === 'cyCapStop') { if (!st.recId || st.recId === msg.recId) _durdur(); return; }
  });
})();

// [CY TEMİZ KAYIT] GörüntüX eklentisi -> Canlı Yayın (CY) için SERVERLESS klip kaydı.
// Bu script CY sekmesinin TÜM frame'lerine (allFrames) enjekte edilir:
//   - HLS   : video CY ÜST-frame'indedir (hls.js MSE, same-origin).
//   - YouTube: video embed iframe'indedir. Script iframe İÇİNDE (youtube.com origin) çalıştığı için
//              video same-origin (sayfanın kendi JS'i cross-origin'den YAPAMAZ).
// ⚠ GÖRÜNTÜ = CANVAS KÖPRÜSÜ: video.captureStream() doğrudan video'dan alındığında donanım-decode/MSE'de
//   SİYAH kare verir (decode karesi GPU'da kalır). O yüzden oynayan video'yu her karede canvas'a çizip
//   (drawImage, same-origin şart -> taint yok) canvas'tan yakalarız; SES için captureStream track'i temiz.
//   Canvas DOM'a EKLİ tutulur (detached canvas composite edilmeyip captureStream'i siyah bırakabilir) ve
//   çizim requestVideoFrameCallback + rAF ile beslenir. console.log('[cy-cap]') teşhis satırları açık.
// Overlay YOK -> temiz klip. Durdurunca Blob -> data-URL -> SW (background.js) chrome.downloads ile indirir.
// (Çapraz-frame blob-URL geçersizliği + iframe'de user-gesture olmaması SW+data-URL yoluyla aşılır.)
//
// ⚠ RAM: chunk'lar bellekte birikir -> client-taraflı kayıtta MAX_MS tavanı ZORUNLU (sunucu yolundaki
//        2 saat burada mantıksız; uzun kayıt sekmeyi şişirir). "Ara sıra kısa klip" senaryosu için 15 dk.
(function () {
  if (window.__cyCapKuruldu) return;   // idempotent: çift enjeksiyonda çift listener olmasın
  window.__cyCapKuruldu = true;

  var MAX_MS = 15 * 60 * 1000;         // RAM-korumalı tavan: 15 dk
  var st = { rec: null, chunks: [], recId: null, stream: null, srcStream: null, drawStop: null, canvasEl: null, timer: null, mime: '' };

  function _log() {
    try { var a = Array.prototype.slice.call(arguments); a.unshift('[cy-cap]'); console.log.apply(console, a); } catch (e) {}
  }
  // Merkez bölgeden ortalama parlaklık (0-255); köşe letterbox siyahı yanıltmasın diye MERKEZ örneklenir.
  function _parlaklik(ctx, w, h) {
    var rw = Math.min(w, 80) || 1, rh = Math.min(h, 80) || 1;
    var x = Math.max(0, ((w - rw) / 2) | 0), y = Math.max(0, ((h - rh) / 2) | 0);
    var d = ctx.getImageData(x, y, rw, rh).data;
    var t = 0; for (var i = 0; i < d.length; i += 4) { t += d[i] + d[i + 1] + d[i + 2]; }
    return d.length ? (t / (d.length / 4) / 3) : 0;
  }

  function _ytFrameMi() {
    try { return /(^|\.)youtube(-nocookie)?\.com$/i.test(location.hostname); } catch (e) { return false; }
  }
  function _mimeSec() {
    // ⚠ mp4/H.264 TERCİH: canvas-captureStream webm'i Chrome'da bile siyah oynatıyordu (1.9MB içerik VAR ama
    //   konteyner/oynatma sorunu). mp4 konteyneri düzgün + macOS yerinde oynatır. Desteklenmezse webm'e düşer.
    var adaylar = [
      'video/mp4;codecs=avc1.640029,mp4a.40.2',   // H.264 High + AAC
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',   // H.264 Baseline + AAC
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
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
    try { if (st.drawStop) { st.drawStop(); st.drawStop = null; } } catch (e) {}   // canvas çizim döngüsünü durdur
    try { if (st.canvasEl && st.canvasEl.parentNode) st.canvasEl.parentNode.removeChild(st.canvasEl); st.canvasEl = null; } catch (e) {}   // DOM'dan sök
    try { if (st.stream) st.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
    try { if (st.srcStream) st.srcStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}   // kaynak (ses) akışı
    st.stream = null; st.srcStream = null;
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

    // [SİYAH KARE FIX] captureStream'i DOĞRUDAN video'dan almak, donanım-decode / MSE videoda (hls.js + YouTube
    // ikisi de MSE) SİYAH kare verir: decode edilen kare GPU'da kalır, capture video hattına ulaşmaz (bilinen
    // Chromium kısıtı). ÇÖZÜM = canvas köprüsü: oynayan video'yu her karede bir canvas'a çiz (drawImage = ekranda
    // GÖRÜNEN gerçek kareyi alır, decode yolundan bağımsız) ve canvas'tan yakala. Ses captureStream'de temiz gelir.
    var vw = video.videoWidth || 0, vh = video.videoHeight || 0;
    if (!vw || !vh) { _rapor('error', msg.recId, 'Video henüz hazır değil (oynatmayı başlatıp tekrar deneyin).'); return; }

    // Ses kaynağı: doğrudan captureStream (ses sorunsuz). Video track'ini KULLANMAYIZ (siyah olabilir).
    var srcStream = null;
    try { srcStream = video.captureStream ? video.captureStream() : (video.mozCaptureStream ? video.mozCaptureStream() : null); } catch (e) {}

    _log('basla mode=' + msg.mode + ' top=' + (window.top === window) + ' url=' + String(location.href).slice(0, 80));
    _log('video tag=' + video.tagName + ' ' + vw + 'x' + vh + ' paused=' + video.paused + ' readyState=' + video.readyState +
         ' curT=' + (video.currentTime || 0).toFixed(2) + ' srcObj=' + (!!video.srcObject) + ' curSrc=' + String(video.currentSrc || '').slice(0, 40) +
         ' rVFC=' + (!!video.requestVideoFrameCallback));

    // [SABİT ÇÖZÜNÜRLÜK — kullanici karari] Çıktı DAİMA 1920x1080: kaynak kalitesi ne olursa olsun (akis
    //   sonradan kaliteyi yukseltse/dusurse bile) klip sabit 1080p olur. En-boy orani KORUNUR -> kare
    //   dolmazsa siyah kenar (letterbox; dikey kaynakta yan bosluk). Canvas boyutu kayit ortasinda
    //   degistirilemez (MediaRecorder bozulur), bu yuzden hedef BASTA sabitlenir; _ciz her karede anlik
    //   kaynagi bu kareye sigdirir.
    var TW = 1920, TH = 1080;
    var canvas = document.createElement('canvas');
    canvas.width = TW; canvas.height = TH;
    // ⚠ Canvas DOM'a EKLİ olmalı: ekli olmayan (detached) canvas bazı Chrome yollarında composite edilmez,
    //   captureStream karesini güncellemez -> siyah. Görünmez tut ama render-ağacında (2px, opak-değil).
    canvas.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-2147483647';
    try { (document.body || document.documentElement).appendChild(canvas); } catch (e) {}
    st.canvasEl = canvas;
    var ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) { _rapor('error', msg.recId, 'Canvas oluşturulamadı.'); return; }
    var _ciz = function () {
      try {
        var cw = video.videoWidth || vw, ch = video.videoHeight || vh;   // anlik kaynak (akis kalite degistirse de 1080'e sigar)
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TW, TH);              // letterbox zemini + onceki kareyi sil
        if (cw > 0 && ch > 0) {
          var s = Math.min(TW / cw, TH / ch);                           // en-boy koru (kucukse buyut, buyukse kucult)
          var dw = Math.round(cw * s), dh = Math.round(ch * s);
          ctx.drawImage(video, Math.round((TW - dw) / 2), Math.round((TH - dh) / 2), dw, dh);   // ortala
        }
      } catch (e) {}
    };
    _ciz();   // ilk kare

    // Siyah-kare / taint öz-denetimi: ilk kare kapkara VEYA okunamıyorsa (DRM/çapraz-köken) kaydı YAPMA,
    // net hata ver (kapkara dosya üretmektense). getImageData taint'te throw eder -> canvas da yakalayamaz.
    try {
      var _ort = _parlaklik(ctx, canvas.width, canvas.height);
      _log('ilk-kare parlaklik=' + _ort.toFixed(1));
      if (_ort < 3) { _rapor('error', msg.recId, 'Görüntü yakalanamıyor — içerik korumalı (DRM) olabilir ya da çizilmiyor.'); return; }
    } catch (e) {
      _log('ilk-kare getImageData THREW: ' + (e && e.message));
      _rapor('error', msg.recId, 'Görüntü okunamıyor (içerik korumalı/çapraz-köken olabilir).'); return;
    }

    // Çizim döngüsü: requestVideoFrameCallback (her yeni video karesinde çiz, en güveniliri) + rAF yedeği.
    var _ciziyor = true, _raf = 0, _drawN = 0;
    var _ciz2 = function () { _ciz(); _drawN++; };
    if (video.requestVideoFrameCallback) {
      var _vfc = function () { if (!_ciziyor) return; _ciz2(); try { video.requestVideoFrameCallback(_vfc); } catch (e) {} };
      try { video.requestVideoFrameCallback(_vfc); } catch (e) {}
    }
    var _loop = function () { if (!_ciziyor) return; _ciz2(); try { _raf = requestAnimationFrame(_loop); } catch (e) {} };
    try { _raf = requestAnimationFrame(_loop); } catch (e) {}
    st.drawStop = function () { _ciziyor = false; try { if (_raf) cancelAnimationFrame(_raf); } catch (e) {} };

    // TEŞHİS: kayıt sırasında (~1.5sn) canvas gerçekten çiziliyor mu — siyah mı, çizim/video ilerliyor mu?
    setTimeout(function () {
      if (!_ciziyor) return;
      try {
        var p = _parlaklik(ctx, canvas.width, canvas.height);
        _log('rec@1.5s parlaklik=' + p.toFixed(1) + ' drawN=' + _drawN + ' vCur=' + (video.currentTime || 0).toFixed(2) +
             ' paused=' + video.paused + ' vis=' + document.visibilityState);
      } catch (e) { _log('rec@1.5s err ' + (e && e.message)); }
    }, 1500);

    var canvasStream = null;
    try { canvasStream = canvas.captureStream(30); }
    catch (e) { st.drawStop(); _rapor('error', msg.recId, 'Canvas yakalama başlatılamadı.'); return; }

    // Birleşik akış: canvas görüntü + kaynak ses
    var stream = new MediaStream();
    try { canvasStream.getVideoTracks().forEach(function (t) { stream.addTrack(t); }); } catch (e) {}
    try { if (srcStream) srcStream.getAudioTracks().forEach(function (t) { stream.addTrack(t); }); } catch (e) {}
    if (!stream.getVideoTracks || stream.getVideoTracks().length === 0) { st.drawStop(); _rapor('error', msg.recId, 'Video track oluşturulamadı.'); return; }

    var mime = _mimeSec();
    var rec;
    try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}); }
    catch (e) { try { rec = new MediaRecorder(stream); } catch (e2) { st.drawStop(); _rapor('error', msg.recId, 'MediaRecorder açılamadı.'); return; } }

    st.rec = rec; st.chunks = []; st.recId = msg.recId; st.stream = stream; st.srcStream = srcStream; st.mime = rec.mimeType || mime || 'video/webm';
    try {
      var _vt = stream.getVideoTracks()[0];
      _log('tracks video=' + stream.getVideoTracks().length + ' audio=' + stream.getAudioTracks().length + ' mime=' + st.mime);
      if (_vt) _log('vtrack readyState=' + _vt.readyState + ' muted=' + _vt.muted + ' enabled=' + _vt.enabled + ' settings=' + JSON.stringify(_vt.getSettings ? _vt.getSettings() : {}));
    } catch (e) {}
    rec.ondataavailable = function (ev) { try { if (ev.data && ev.data.size > 0) st.chunks.push(ev.data); } catch (e) {} };
    rec.onerror = function () { _rapor('error', msg.recId, 'Kayıt hatası (recorder).'); };
    rec.onstop = function () {
      // ⚠ [DATA-URL VİRGÜL HATASI — kök neden] st.mime = 'video/mp4;codecs=avc1.640029,mp4a.40.2' (veya
      //   'video/webm;codecs=vp9,opus') İÇİNDE VİRGÜL var. Blob'u bu mime'la kurarsak readAsDataURL
      //   'data:video/mp4;codecs=avc1.640029,mp4a.40.2;base64,...' üretir; data-URL ayrıştırıcısı İLK virgülü
      //   (codecs'teki) veri-ayıracı sanar -> virgülden sonrası base64 DEĞİL düz-metin olarak indirilir ->
      //   dosya BOZUK iner (QuickTime+Chrome 0:00, "siyah"). ÇÖZÜM: konteyner mime'ından ;codecs kısmını AT;
      //   temel tür (video/mp4 | video/webm) data-URL için yeterli, bayt içeriği zaten codec'i taşır.
      var temizMime = String(st.mime || 'video/mp4').split(';')[0].trim() || 'video/mp4';
      var blob = null;
      try { blob = new Blob(st.chunks, { type: temizMime }); } catch (e) {}
      _log('onstop chunks=' + st.chunks.length + ' blobSize=' + (blob ? blob.size : 0) + ' mime=' + temizMime);
      _temizle();
      st.rec = null; st.chunks = [];
      if (!blob || !blob.size) { _rapor('error', msg.recId, 'Boş kayıt (içerik yakalanamadı).'); return; }
      try {
        var fr = new FileReader();
        fr.onload = function () {
          try { chrome.runtime.sendMessage({ action: 'cyCapData', recId: msg.recId, dataUrl: fr.result, mime: temizMime, ad: msg.ad || '' }, function () { void chrome.runtime.lastError; }); } catch (e) {}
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

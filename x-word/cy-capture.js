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
  var st = { rec: null, chunks: [], recId: null, stream: null, srcStream: null, drawStop: null, canvasEl: null, timer: null, mime: '', seg: 1, ad: '' };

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
  function _durdur() {   // FINAL stop → onstop canvas/akış köprüsünü SÖKER + 'final' indir
    try { if (st.rec && st.rec.state !== 'inactive') { st.rec.__final = true; st.rec.stop(); } } catch (e) {}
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

    // [KAYNAK-ÇÖZÜNÜRLÜK — kullanici karari (25 Ara 2026), encoder DONMA fix] Çıktı artık kaynağın boyutunda
    //   (1080p TAVAN): 480p/720p kaynağı 1080p'ye BÜYÜTMEK gerçek detay katmıyordu ama 5+ hücre decode +
    //   1080p@30 6Mbps encode = encoder STALL -> klip DONUYORDU (GİRİŞ sağlıklıyken: 5+ hücrede draw/s kaynak
    //   fps'inde + vAdv=1.00 ama çıktı donuk -> encoder-tarafı teşhisi). Native boyutta encode -> encoder yükü
    //   2-6× düşer. Eski "hep 1080p" (12.8) kararı GERİ ALINDI. Canvas boyutu kayıt ortasında değiştirilemez
    //   (MediaRecorder bozulur) -> BASTA kaynak boyutuna sabitlenir (çift sayı, H.264). _ciz letterbox fit
    //   AYNEN kalır (akış aspect değiştirse bile bozulmaz; canvas=kaynak olunca pratikte hiç tetiklenmez).
    var TW = 1920, TH = 1080;
    (function () {
      var _c = Math.min(1, 1920 / vw, 1080 / vh);   // >1080p kaynak küçülür; ≤1080p kaynak AYNEN (_c=1)
      TW = Math.max(2, Math.round(vw * _c / 2) * 2);
      TH = Math.max(2, Math.round(vh * _c / 2) * 2);
    })();
    var canvas = document.createElement('canvas');
    canvas.width = TW; canvas.height = TH;
    // ⚠ Canvas DOM'a EKLİ olmalı: ekli olmayan (detached) canvas bazı Chrome yollarında composite edilmez,
    //   captureStream karesini güncellemez -> siyah. Görünmez tut ama render-ağacında (2px, opak-değil).
    canvas.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-2147483647';
    try { (document.body || document.documentElement).appendChild(canvas); } catch (e) {}
    st.canvasEl = canvas;
    var ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) { _rapor('error', msg.recId, 'Canvas oluşturulamadı.'); return; }
    try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; } catch (e) {}   // [FAZ1] her karede 1080p'ye olceklemede ucuz filtre (varsayilan 'high' pahaliydi)
    var _ciz = function () {
      try {
        var cw = video.videoWidth || vw, ch = video.videoHeight || vh;   // anlik kaynak (akis kalite degistirse de 1080'e sigar)
        if (cw > 0 && ch > 0) {
          var s = Math.min(TW / cw, TH / ch);                           // en-boy koru (kucukse buyut, buyukse kucult)
          var dw = Math.round(cw * s), dh = Math.round(ch * s);
          var dx = Math.round((TW - dw) / 2), dy = Math.round((TH - dh) / 2);
          // [FAZ4] Letterbox zemini: YALNIZ kenar boslugu varsa sil. 16:9 kaynak 1920x1080'i TAM kaplar ->
          //   her karede 2M piksel fillRect saf ana-thread israfi. Dikey/4:3 (dx|dy>0) ise zemini doldur.
          if (dx > 0 || dy > 0) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TW, TH); }
          ctx.drawImage(video, dx, dy, dw, dh);                          // ortala
        } else {
          ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TW, TH);            // kaynak boyutu yok -> siyah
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

    // [FAZ3 GERİ ALINDI → SABİT KARE HIZI] captureStream(0)+requestFrame elle pacing videoyu ana-thread'in
    //   tepki hızına bağlıyordu; ana thread tıkanınca kareler gerçek zamanın gerisinde kalıp SES-GÖRÜNTÜ
    //   KAYMASI (A/V drift) yapıyordu — ses kendi gerçek-zaman saatinde akarken video geride kalıyordu.
    //   captureStream(30) = tarayıcı canvas'ı KENDİ iç ritminde, gerçek-zaman düzenli damgalarla örnekler
    //   (CFR). Çizim bir an takılsa kare TEKRARLANIR ama zaman kaymaz → A/V senkron korunur.
    var canvasStream = null;
    try { canvasStream = canvas.captureStream(30); }
    catch (e) { try { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } catch (e2) {} _rapor('error', msg.recId, 'Canvas yakalama başlatılamadı.'); return; }
    _log('capture ' + TW + 'x' + TH + ' (kaynak ' + vw + 'x' + vh + ') sabit=30fps (captureStream(30) CFR)');

    // [FAZ1] Çizim TEK döngüden: rVFC varsa YALNIZ rVFC (her GERÇEK video karesinde) — rAF yalnız rVFC yoksa
    //   fallback. [FAZ5] ~30fps ÇİZİM TAVANI: capture zaten 30 örnekliyor; 60fps kaynakta saniyede 60 kez
    //   1080p çizmek saf ana-thread yükü (oynatıcıyı boğup İZLERKEN takılma yapıyordu). currentTime guard +
    //   min-aralık: kare ilerlemediyse YA DA son çizimden <~30ms geçtiyse çizme (capture yine de canvas'ın
    //   son içeriğini örnekler; biz yalnız boşu boşuna yeniden çizmeyiz).
    var _ciziyor = true, _raf = 0, _drawN = 0, _lastT = -1, _sonCizZ = 0;
    var _vfcN = 0, _skipSameN = 0, _skipFastN = 0;   // [TEŞHİS] tick/çizim-atlama sayaçları (donma avı)
    var MIN_CIZ_MS = 30;   // ~33fps çizim tavanı
    var _now = function () { try { return (window.performance && performance.now) ? performance.now() : 0; } catch (e) { return 0; } };
    var _kareCiz = function () {
      if (!_ciziyor) return;
      var t = video.currentTime || 0;
      if (t === _lastT) { _skipSameN++; return; }         // kare ilerlemedi → çizme (kaynak-stutter göstergesi)
      var z = _now();
      if (z - _sonCizZ < MIN_CIZ_MS) { _skipFastN++; return; }   // çok sık → atla (capture son kareyi yine örnekler)
      _lastT = t; _sonCizZ = z; _ciz(); _drawN++;
    };
    if (video.requestVideoFrameCallback) {
      var _vfc = function () { if (!_ciziyor) return; _vfcN++; _kareCiz(); try { video.requestVideoFrameCallback(_vfc); } catch (e) {} };
      try { video.requestVideoFrameCallback(_vfc); } catch (e) {}
    } else {
      var _loop = function () { if (!_ciziyor) return; _vfcN++; _kareCiz(); try { _raf = requestAnimationFrame(_loop); } catch (e) {} };
      try { _raf = requestAnimationFrame(_loop); } catch (e) {}
    }
    st.drawStop = function () {
      _ciziyor = false;
      try { if (_raf) cancelAnimationFrame(_raf); } catch (e) {}
      try { if (st._keep) { clearInterval(st._keep); st._keep = null; } } catch (e) {}
      try { if (st._diag) { clearInterval(st._diag); st._diag = null; } } catch (e) {}   // [TEŞHİS] periyodik log durdur
    };

    // [TEŞHİS — 5+ hücre donma avı] Her 3sn: çizim/sunum/atlama hızı + KAYNAK ilerleme oranı (getImageData YOK → yük eklemez).
    //   draw/s düşük + vAdv/wall≈1 + tick/s düşük  → ÇİZİM-AÇLIĞI (GPU/compositor rekabeti; kaynak oynuyor ama kare sunumu geç) → "diğerlerini duraklat" çözümü.
    //   vAdv/wall ≪ 1                              → KAYNAK-STUTTER (akışın kendisi donuyor/buffer; decode/ağ) → farklı çözüm (kalite/buffer).
    //   draw/s ~kaynak-fps + vAdv/wall≈1 ama klip donuk → ENCODER tarafı (enc KB/s ÇÖKER). [25 Ara: encoder
    //   teşhis edildi → kaynak-çözünürlük encode fix uygulandı; enc KB/s doğrulama içindir (sağlıklı ~300-700).]
    st._encBytes = 0;   // [DOĞRULAMA] encoder çıktı byte'ı (ondataavailable toplar; kesit segmentleri boyunca sürer)
    var _dT0 = _now(), _dV0 = (video.currentTime || 0), _dD0 = 0, _dF0 = 0, _dSS0 = 0, _dSF0 = 0, _dEnc0 = 0, _dSn = 0;
    st._diag = setInterval(function () {
      try {
        if (!_ciziyor) return;
        var now = _now(), vNow = (video.currentTime || 0), wall = (now - _dT0) / 1000;
        if (wall <= 0) return;
        _dSn++;
        var _encNow = st._encBytes || 0;
        _log('diag@' + _dSn + ' (' + wall.toFixed(1) + 's) draw/s=' + ((_drawN - _dD0) / wall).toFixed(1) +
             ' tick/s=' + ((_vfcN - _dF0) / wall).toFixed(1) + ' skipSame/s=' + ((_skipSameN - _dSS0) / wall).toFixed(1) +
             ' skipFast/s=' + ((_skipFastN - _dSF0) / wall).toFixed(1) + ' vAdv/wall=' + ((vNow - _dV0) / wall).toFixed(2) +
             ' enc=' + (((_encNow - _dEnc0) / wall / 1024).toFixed(0)) + 'KB/s' +
             ' paused=' + video.paused + ' vis=' + document.visibilityState);
        _dT0 = now; _dV0 = vNow; _dD0 = _drawN; _dF0 = _vfcN; _dSS0 = _skipSameN; _dSF0 = _skipFastN; _dEnc0 = _encNow;
      } catch (e) {}
    }, 3000);

    // TEŞHİS: kayıt sırasında (~1.5sn) canvas gerçekten çiziliyor mu — siyah mı, çizim/video ilerliyor mu?
    setTimeout(function () {
      if (!_ciziyor) return;
      try {
        var p = _parlaklik(ctx, canvas.width, canvas.height);
        _log('rec@1.5s parlaklik=' + p.toFixed(1) + ' drawN=' + _drawN + ' mod=sabit30 vCur=' + (video.currentTime || 0).toFixed(2) +
             ' paused=' + video.paused + ' vis=' + document.visibilityState);
      } catch (e) { _log('rec@1.5s err ' + (e && e.message)); }
    }, 1500);

    // Birleşik akış: canvas görüntü + kaynak ses
    var stream = new MediaStream();
    try { canvasStream.getVideoTracks().forEach(function (t) { stream.addTrack(t); }); } catch (e) {}
    try { if (srcStream) srcStream.getAudioTracks().forEach(function (t) { stream.addTrack(t); }); } catch (e) {}
    if (!stream.getVideoTracks || stream.getVideoTracks().length === 0) { st.drawStop(); _rapor('error', msg.recId, 'Video track oluşturulamadı.'); return; }

    // Akış hazır → segment recorder'ını _recBaslat kurar (seg 1). KESİT'te _recBaslat TEKRAR çağrılır (sonraki segment).
    st.stream = stream; st.srcStream = srcStream; st.recId = msg.recId; st.ad = msg.ad || ''; st.seg = 1;
    st.mime = _mimeSec();   // tercih; gerçek mime _recBaslat'ta rec.mimeType'tan alınır
    try {
      var _vt0 = stream.getVideoTracks()[0];
      _log('tracks video=' + stream.getVideoTracks().length + ' audio=' + stream.getAudioTracks().length + ' mimeTercih=' + st.mime);
      if (_vt0) _log('vtrack readyState=' + _vt0.readyState + ' muted=' + _vt0.muted + ' enabled=' + _vt0.enabled);
    } catch (e) {}
    if (!_recBaslat()) { try { if (st.drawStop) st.drawStop(); } catch (e) {} return; }   // ilk segment açılamadı → çizimi durdur
    _rapor('started', msg.recId, '');
  }

  // [KESİT] st.stream HAZIRKEN yeni bir SEGMENT recorder'ı oluştur + başlat. Her recorder KENDİ _chunks dizisini
  // (closure) tutar → kesitte eski recorder'ın final flush'ı yeni recorder'ın chunk'larına KARIŞMAZ. onstop:
  // rec.__final (durdur) ise canvas/akış köprüsünü SÖK + 'final' indir; değilse (kesit) köprü AYAKTA kalır (kayıt
  // sürer) + parçayı indir. recId/ad oturum boyunca SABİT; seg artan (dosya adı segment'e göre). start(1000)=1sn chunk.
  function _recBaslat() {
    if (!st.stream) { _rapor('error', st.recId, 'Akış yok (iç hata).'); return false; }
    var mime = st.mime || _mimeSec();
    var rec;
    // [FAZ2] Bitrate tavanı: 1080p için ~6 Mbps video + 128k ses → encoder tutarlı hedefle çalışır, zayıf
    //   makinede öngörülemez yüksek varsayılan yüzünden kare düşmesi/kasma azalır. Opts reddedilirse kademeli fallback.
    var _opts = mime ? { mimeType: mime } : {};
    _opts.videoBitsPerSecond = 6000000;
    _opts.audioBitsPerSecond = 128000;
    try { rec = new MediaRecorder(st.stream, _opts); }
    catch (e) {
      try { rec = new MediaRecorder(st.stream, mime ? { mimeType: mime } : {}); }
      catch (e1) { try { rec = new MediaRecorder(st.stream); } catch (e2) { _rapor('error', st.recId, 'MediaRecorder açılamadı.'); return false; } }
    }
    st.rec = rec; st.mime = rec.mimeType || mime || 'video/webm';
    var _chunks = [];                   // BU recorder'a özel (st.chunks paylaşımı → kesit yarışı YOK)
    var _thisSeg = st.seg || 1;         // bu segment'in numarası (onstop async olsa da doğru kalır)
    rec.ondataavailable = function (ev) { try { if (ev.data && ev.data.size > 0) { _chunks.push(ev.data); st._encBytes = (st._encBytes || 0) + ev.data.size; } } catch (e) {} };   // st._encBytes: [DOĞRULAMA] encoder çıktı ölçeri
    rec.onerror = function () { _rapor(rec.__final ? 'error' : 'kesit-hata', st.recId, 'Kayıt hatası (recorder).'); };
    rec.onstop = function () {
      var fin = !!rec.__final;          // bu stop FINAL (durdur) mi yoksa KESİT mi
      // ⚠ [DATA-URL VİRGÜL HATASI — kök neden] st.mime = 'video/mp4;codecs=avc1.640029,mp4a.40.2' (veya
      //   'video/webm;codecs=vp9,opus') İÇİNDE VİRGÜL var. Blob'u bu mime'la kurarsak readAsDataURL
      //   'data:video/mp4;codecs=avc1.640029,mp4a.40.2;base64,...' üretir; data-URL ayrıştırıcısı İLK virgülü
      //   (codecs'teki) veri-ayıracı sanar -> virgülden sonrası base64 DEĞİL düz-metin iner -> dosya BOZUK iner
      //   (QuickTime+Chrome 0:00, "siyah"). ÇÖZÜM: konteyner mime'ından ;codecs kısmını AT; temel tür yeterli.
      var temizMime = String(st.mime || 'video/mp4').split(';')[0].trim() || 'video/mp4';
      var blob = null;
      try { blob = new Blob(_chunks, { type: temizMime }); } catch (e) {}
      _chunks = [];
      _log('onstop seg=' + _thisSeg + ' final=' + fin + ' blobSize=' + (blob ? blob.size : 0) + ' mime=' + temizMime);
      if (fin) { _temizle(); st.rec = null; }   // FINAL: köprüyü sök (KESİT'te DOKUNMA → kayıt sürer)
      if (!blob || !blob.size) { _rapor(fin ? 'error' : 'kesit-hata', st.recId, 'Boş kayıt (içerik yakalanamadı).'); return; }
      try {
        var fr = new FileReader();
        fr.onload = function () {
          try { chrome.runtime.sendMessage({ action: 'cyCapData', recId: st.recId, dataUrl: fr.result, mime: temizMime, ad: st.ad || '', seg: _thisSeg, final: fin }, function () { void chrome.runtime.lastError; }); } catch (e) {}
        };
        fr.onerror = function () { _rapor(fin ? 'error' : 'kesit-hata', st.recId, 'Dosya okunamadı.'); };
        fr.readAsDataURL(blob);
      } catch (e) { _rapor(fin ? 'error' : 'kesit-hata', st.recId, 'Dönüştürme hatası.'); }
    };
    try { rec.start(1000); }               // 1 sn'lik parçalar (moov/webm chunk)
    catch (e) { _rapor('error', st.recId, 'Kayıt başlatılamadı (' + (e && e.message ? e.message : '') + ')'); st.rec = null; return false; }
    try { if (st.timer) clearTimeout(st.timer); } catch (e) {}
    st.timer = setTimeout(function () { _durdur(); }, MAX_MS);   // RAM güvenlik tavanı (per-segment; aşılırsa FINAL stop)
    return true;
  }

  // [KESİT] Ara-klip: mevcut segment'i KES (onstop indirir, köprüyü sökmez) + aynı st.stream'de SONRAKİ segmenti
  // başlat. Kesme noktası = sonraki klibin başlangıcı; kayıt kesintisiz sürer. Arkada ayrı kayıt YOK (tek akış).
  function _kesit() {
    try {
      if (!st.rec || st.rec.state === 'inactive' || !st.stream) return;
      st.rec.__final = false;   // onstop: teardown YAPMA → parça indir, kayıt devam
      st.rec.stop();            // segment N → onstop (kesit) indirir
    } catch (e) { return; }
    st.seg = (st.seg || 1) + 1; // sonraki segment numarası
    _recBaslat();               // segment N+1 başlar (aynı akış; köprü ayakta)
  }

  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || !msg.action) return;
    if (msg.action === 'cyCapStart') { _basla(msg); return; }
    if (msg.action === 'cyCapCut') { if (!st.recId || st.recId === msg.recId) _kesit(); return; }   // [KESİT] indir + kesintisiz devam
    if (msg.action === 'cyCapStop') { if (!st.recId || st.recId === msg.recId) _durdur(); return; }
  });
})();

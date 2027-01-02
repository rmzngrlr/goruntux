// ig-inject.js - Instagram video indirme icin MAIN-world hasatci (SUNUCUSUZ).
// =====================================================================================
// X'te inject.js, GraphQL yanitlarindan video_info.variants -> en iyi mp4'u toplar. IG'de
// AYNI desen, ama alan adi = video_versions (progressive, SESLI+GORUNTULU tek mp4; ffmpeg YOK).
// IG oynaticisi DASH/MSE kullanir -> <video>.src = blob: -> DOGRUDAN INDIRILEMEZ. Bu yuzden:
//   (1) fetch + XHR yanitlarini (/api/graphql, /api/v1/) ozyinelemeli tara,
//   (2) ilk/derin-link sayfada gomulu <script> JSON'unu da tara,
// video_versions bulununca medya SHORTCODE'una (obj.code) gore en iyi mp4'u topla ve gizli
// #gx-ig-vstore DOM dugumune yaz. widget.js (ISOLATED) oradan OKUR ve indirme butonu kurar
// (chrome.downloads -> sunucusuz; background.js 'videoIndir' handler'i generic).
// Karusel: carousel_media cocuklari kendi code'una sahip degil -> post code'unu MIRAS alir ->
// hepsi ayni code altinda LISTE (widget 'Tumu' menusu verir).
// inject.js'e DOKUNULMAZ -> X hasadi izole/degismez. [[video-indir-genisletme-beklemede]] IG dali.
// =====================================================================================

(function () {
  try { if (window.__gxIgInjectDone) return; window.__gxIgInjectDone = true; } catch (e) {}

  var _igMap = {};    // code -> [mp4 url] (sorgu-haric dedupe)
  var _igUser = {};   // code -> username (dosya adi icin)
  try { window.__gxIgVideoMap = _igMap; } catch (e) {}   // teshis: konsoldan Object.keys(__gxIgVideoMap).length

  // video_versions = progressive renditionlar; en yuksek cozunurluklu (area) url'yi sec.
  function _igBestVv(vv) {
    var best = null, ba = -1;
    try {
      for (var i = 0; i < (vv || []).length; i++) {
        var v = vv[i];
        if (v && v.url) { var area = (v.width || 0) * (v.height || 0); if (area >= ba) { ba = area; best = v.url; } }
      }
    } catch (e) {}
    return best;
  }

  // Gizli depo: code basina bir <i data-code data-vlist data-user>. widget.js ISOLATED bunu okur.
  var _store = null;
  function _igStoreEl() {
    try {
      if (_store && _store.isConnected) return _store;
      _store = document.getElementById('gx-ig-vstore');
      if (!_store) {
        _store = document.createElement('div');
        _store.id = 'gx-ig-vstore';
        _store.style.display = 'none';
        (document.body || document.documentElement).appendChild(_store);
      }
    } catch (e) { _store = null; }
    return _store;
  }
  function _igStoreYaz(code) {
    try {
      var st = _igStoreEl(); if (!st) return;
      // code = [A-Za-z0-9_-] -> attribute selector degeri guvenli.
      var rec = st.querySelector('[data-code="' + code + '"]');
      if (!rec) { rec = document.createElement('i'); rec.setAttribute('data-code', code); st.appendChild(rec); }
      var vl = (_igMap[code] || []).join('\n');
      if (rec.getAttribute('data-vlist') !== vl) rec.setAttribute('data-vlist', vl);
      var un = _igUser[code] || '';
      if (un && rec.getAttribute('data-user') !== un) rec.setAttribute('data-user', un);
    } catch (e) {}
  }

  // Ozyinelemeli tara; en yakin medya SHORTCODE'unu (obj.code) tasi. code ile video_versions AYNI
  // medya objesinde kardes -> myCode dogru anahtar. (inject._gxHarvest'in IG karsiligi.)
  function _igHarvest(obj, depth, inCode) {
    if (!obj || typeof obj !== 'object' || depth > 25) return;
    var myCode = inCode;
    try {
      if (typeof obj.code === 'string' && /^[A-Za-z0-9_-]{5,}$/.test(obj.code)) {
        myCode = obj.code;
        try { var un = (obj.user && obj.user.username) || (obj.owner && obj.owner.username) || ''; if (un) _igUser[myCode] = un; } catch (e) {}
      }
    } catch (e) {}
    try {
      if (obj.video_versions && obj.video_versions.length && myCode) {
        var u = _igBestVv(obj.video_versions);
        if (u) {
          if (!_igMap[myCode]) _igMap[myCode] = [];
          var pk = u.split('?')[0], dup = false;
          for (var d = 0; d < _igMap[myCode].length; d++) { if (_igMap[myCode][d].split('?')[0] === pk) { dup = true; break; } }
          if (!dup) { _igMap[myCode].push(u); _igStoreYaz(myCode); }
        }
      }
    } catch (e) {}
    if (Array.isArray(obj)) {
      for (var a = 0; a < obj.length; a++) { try { var va = obj[a]; if (va && typeof va === 'object') _igHarvest(va, depth + 1, myCode); } catch (e) {} }
    } else {
      for (var k in obj) { try { var v = obj[k]; if (v && typeof v === 'object') _igHarvest(v, depth + 1, myCode); } catch (e) {} }
    }
  }

  function _igTryText(t) { try { _igHarvest(JSON.parse(t), 0, null); } catch (e) {} }
  function _igWanted(u) { return !!u && (u.indexOf('/graphql') >= 0 || u.indexOf('/api/') >= 0); }

  // fetch kancasi: yanit KLONLANIR (IG'nin kendi okumasina dokunmaz), orijinal promise aynen doner.
  try {
    var _of = window.fetch;
    if (_of) {
      window.fetch = function () {
        var p = _of.apply(this, arguments);
        try {
          p.then(function (res) {
            try { var u = (res && res.url) || ''; if (_igWanted(u)) res.clone().text().then(_igTryText).catch(function () {}); } catch (e) {}
          }).catch(function () {});
        } catch (e) {}
        return p;
      };
    }
  } catch (e) {}

  // XHR kancasi (yedek).
  try {
    var _oo = XMLHttpRequest.prototype.open, _os = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) { try { this.__igUrl = u; } catch (e) {} return _oo.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function () {
      try {
        var xhr = this;
        this.addEventListener('load', function () {
          try {
            var u = xhr.__igUrl || '';
            if (!_igWanted(u)) return;
            if (xhr.responseType === 'json' && xhr.response) _igHarvest(xhr.response, 0, null);
            else if (xhr.responseType === '' || xhr.responseType === 'text') _igTryText(xhr.responseText);
          } catch (e) {}
        });
      } catch (e) {}
      return _os.apply(this, arguments);
    };
  } catch (e) {}

  // Gomulu <script> JSON taramasi (derin-link / ilk sunucu-render sayfasi: data client-nav fetch'iyle
  // GELMEZ, HTML'e gomulu <script type="application/json"> icindedir). Yalniz 'video_versions' iceren
  // script'ler bir kez parse edilir. Client-nav fetch kancasiyla kapsanir -> bu yalniz ilk yuklemede gerek.
  function _igScanScripts() {
    try {
      var ss = document.getElementsByTagName('script');
      for (var i = 0; i < ss.length; i++) {
        var s = ss[i];
        if (s.__igScanned) continue;
        var t = s.textContent || '';
        if (!t) continue;
        if (t.indexOf('video_versions') < 0) { s.__igScanned = 1; continue; }
        s.__igScanned = 1;
        try { _igHarvest(JSON.parse(t), 0, null); } catch (e) {}
      }
    } catch (e) {}
  }
  var _igScanN = 0;
  var _igScanI = setInterval(function () { _igScanN++; _igScanScripts(); if (_igScanN >= 16) clearInterval(_igScanI); }, 500);
  try { document.addEventListener('DOMContentLoaded', _igScanScripts); } catch (e) {}
})();

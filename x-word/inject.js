// inject.js - Runs in the MAIN world to inspect React Fiber structures on X.com

(function() {
  console.log("X-Rapor Helper inject.js MAIN world script initialized.");

  function tagTweets() {
    // [X TESTID GÖÇÜ 2026-12] article[data-testid="tweet"] -> 0 (X testid'yi KALDIRDI). Çıplak <article>'lar;
    // yalnız status-linkli + NESTED olmayan (alıntı tweet'in iç article'ı hariç) -> widget.js:5618 ile AYNI desen.
    // Eskiden ölü testid seçicisi 0 article buluyordu -> tagTweets erken return -> data-author-* HİÇ set edilmiyordu
    // -> Rapor'matik taramasında yazar boş -> bölüm başlığı "@handle"a (küçük harf) düşüyordu. [[x-testid-kaldirma-gocu]]
    const articles = Array.prototype.slice.call(
      document.querySelectorAll('article:not([data-gx-tagged])')
    ).filter(function (a) {
      return a.querySelector('a[href*="/status/"]') && !(a.parentElement && a.parentElement.closest('article'));
    });
    if (articles.length === 0) return;

    articles.forEach(article => {
      try {
        const key = Object.keys(article).find(k => 
          k.startsWith('__reactProps$') || 
          k.startsWith('__reactFiber$') || 
          k.startsWith('__reactContainer$')
        );
        if (!key) return;
        const fiber = article[key];

        // Traverse React tree to find the tweet object
        let curr = fiber;
        let tweetData = null;
        while (curr) {
          if (curr.memoizedProps && curr.memoizedProps.tweet) {
            tweetData = curr.memoizedProps.tweet;
            break;
          }
          if (curr.props && curr.props.tweet) {
            tweetData = curr.props.tweet;
            break;
          }
          curr = curr.return;
          if (curr && curr.type && curr.type === 'body') break;
        }

        // [X RELAY GÖÇÜ 2026-12] ⚠X veri katmanını Relay'e taşıdı: memoizedProps.tweet artık MASKELİ fragment ref
        // (topKeys: permalink, optional_parts, media_entities2, __fragments, __id). tweetData.user / .retweeted_status /
        // .id_str / .in_reply_to_* HEPSİ undefined -> eski okuma yazar/ID'yi BOŞ bırakıyordu -> Rapor'matik başlıkları
        // bozuldu (reproduce: DevTools fiber dump; d5a2b25 düzeltmesi bu göçle REGRES etti). GÜVENİLİR alanlar:
        // permalink.{href,restId} + optional_parts.*. handle≠görünen ad -> AD'ı DOM'dan a[href="/<handle>"] oku
        // (widget.js de yedekler). RT: Relay'de maskeli -> inject SET ETMEZ; widget.js DOM banner'ı (_liLead) karar verir.
        // [[x-testid-kaldirma-gocu]]
        if (!tweetData) return;   // fiber henüz hazır değil -> data-gx-tagged KOYMA, sonraki tick tekrar denesin

        const pl = tweetData.permalink || {};
        const plHref = pl.href || '';
        const _hm = plHref.match(/^\/([^\/]+)\/status\/(\d+)/);
        const handle = _hm ? _hm[1].toLowerCase() : '';
        const tweetId = (pl.restId && String(pl.restId)) || (_hm ? _hm[2] : '') || '';
        // [X-DOM KANARYA] Fiber-maskesi + permalink göstergesi (yalnız MAIN-world'de okunur) -> documentElement attr;
        // widget.js (isolated) yapısal parmak izine okur. return'DEN ÖNCE: permalink YOK senaryosu da (fperma=n) yakalansın.
        try {
          document.documentElement.setAttribute('data-gx-fiber', tweetData.user ? 'ok' : 'mask');
          document.documentElement.setAttribute('data-gx-fperma', plHref ? 'y' : 'n');
        } catch (e) {}
        if (!handle && !tweetId) return;   // permalink yok -> DOM'a bırak, tekrar dene (tagged KOYMA)

        article.setAttribute('data-gx-tagged', 'true');
        if (tweetId) article.setAttribute('data-gx-tweet-id', tweetId);
        if (handle) article.setAttribute('data-gx-author-username', handle);

        // Görünen AD permalink'te YOK (handle≠ad) -> tweet başlığındaki a[href="/<handle>"] metninden (best-effort).
        let authorName = '';
        if (handle) {
          // [BÜYÜK/KÜÇÜK HARF] handle küçük harfe çevrildi ama DOM href orijinal kasada (/WorldWarWatch) ->
          // a[href="/worldwarwatch"] CSS seçicisi EŞLEŞMEZ -> ad boş. Case-DUYARSIZ karşılaştır.
          try { const _als = article.querySelectorAll('a[href^="/"]'); for (let _ai = 0; _ai < _als.length; _ai++) { if ((_als[_ai].getAttribute('href') || '').toLowerCase() !== '/' + handle) continue; const _tx = (_als[_ai].textContent || '').trim(); if (_tx && _tx.charAt(0) !== '@') { authorName = _tx; break; } } } catch (e) {}
        }
        article.setAttribute('data-gx-author-name', authorName);

        // Reply: optional_parts.has_reply_context güvenilir sinyal (DOM "yanıt olarak" metnine bel bağlamaz).
        const op = tweetData.optional_parts || {};
        article.setAttribute('data-gx-is-reply', op.has_reply_context ? 'true' : 'false');
      } catch (e) {
        // Silent error
      }
    });
  }

  // Periodic polling for untagged tweets (highly efficient on :not([data-gx-tagged]))
  setInterval(tagTweets, 300);

  // ==========================================================================
  // [GX VIDEO] X artik Relay/GraphQL kullaniyor: article fiber'indaki memoizedProps.tweet
  // MASKELI bir fragment ref (__fragments/__id) -> video_info fiber'dan OKUNAMAZ. Bu yuzden
  // AG KANCASI: fetch + XHR GraphQL yanitlarini tarayip video_info.variants'tan en yuksek
  // bitrate mp4'u en yakin tweet id'siyle topla (_gxVideoMap); sonra makaleleri /status/<id>
  // linkinden esleyip data-gx-video yaz. widget.js (isolated) o attribute'tan buton kurar.
  // SUNUCUSUZ; Relay-maskesine ve testid'e bagimli degil -> dayanikli.
  // ==========================================================================
  var _gxVideoMap = {};   // tweetId -> en iyi mp4 url
  try { window.__gxVideoMap = _gxVideoMap; } catch (e) {}   // teshis: konsoldan Object.keys(__gxVideoMap).length
  try { window.__gxStats = { fetchHit: 0, urlMatch: 0, gqlParsed: 0, sampleUrls: [] }; } catch (e) {}   // teshis sayaci
  function _gxBestMp4(variants) {
    var best = null, bb = -1;
    try {
      for (var i = 0; i < (variants || []).length; i++) {
        var v = variants[i];
        if (v && v.content_type === 'video/mp4' && v.url && (v.bitrate || 0) > bb) { bb = (v.bitrate || 0); best = v.url; }
      }
    } catch (e) {}
    return best;
  }
  // GraphQL JSON'u ozyinelemeli tara; en yakin ata id'sini (rest_id/id_str) tasiyarak
  // video_info.variants bulununca _gxVideoMap[id] = en iyi mp4.
  function _gxHarvest(obj, depth, inheritedId) {
    if (!obj || typeof obj !== 'object' || depth > 22) return;
    // SADECE rest_id = TWEET id. (media objesinin kendi id_str'i = medya id -> tweet id'yi
    // ezmesin; yoksa harita medya id'siyle anahtarlanir ve /status/<tweetId> ile eslesmez.)
    var myId = inheritedId;
    try {
      if (obj.rest_id && /^\d+$/.test(String(obj.rest_id))) myId = String(obj.rest_id);
    } catch (e) {}
    try {
      if (obj.video_info && obj.video_info.variants) {
        var u = _gxBestMp4(obj.video_info.variants);
        if (u && myId) {
          if (!_gxVideoMap[myId]) _gxVideoMap[myId] = [];   // TEK tweette >1 video (karisik medya) -> LISTE
          var _pk = u.split('?')[0], _dup = false;
          for (var _di = 0; _di < _gxVideoMap[myId].length; _di++) { if (_gxVideoMap[myId][_di].split('?')[0] === _pk) { _dup = true; break; } }
          if (!_dup) _gxVideoMap[myId].push(u);   // medya sirasinda; sorgu-haric dedupe
        }
      }
    } catch (e) {}
    if (Array.isArray(obj)) {
      for (var a = 0; a < obj.length; a++) { try { var va = obj[a]; if (va && typeof va === 'object') _gxHarvest(va, depth + 1, myId); } catch (e) {} }
    } else {
      for (var k in obj) { try { var v = obj[k]; if (v && typeof v === 'object') _gxHarvest(v, depth + 1, myId); } catch (e) {} }
    }
  }
  function _gxTryParseText(text) { try { var j = JSON.parse(text); try { if (window.__gxStats) window.__gxStats.gqlParsed++; } catch (e2) {} _gxHarvest(j, 0, null); _gxTagSoon(); } catch (e) {} }
  // fetch kancasi: yanit KLONLANIR (X'in kendi okumasina dokunmaz), orijinal promise aynen doner.
  try {
    var _origFetch = window.fetch;
    if (_origFetch) {
      window.fetch = function () {
        var p = _origFetch.apply(this, arguments);
        try {
          p.then(function (res) {
            try {
              var u = (res && res.url) || '';
              try { if (window.__gxStats) { window.__gxStats.fetchHit++; if (window.__gxStats.sampleUrls.length < 10) window.__gxStats.sampleUrls.push(u.slice(0, 70)); } } catch (e2) {}
              if (u.indexOf('/graphql/') >= 0 || u.indexOf('/i/api/') >= 0) { try { if (window.__gxStats) window.__gxStats.urlMatch++; } catch (e3) {} res.clone().text().then(_gxTryParseText).catch(function () {}); }
            } catch (e) {}
          }).catch(function () {});
        } catch (e) {}
        return p;
      };
    }
  } catch (e) {}
  // XHR kancasi (yedek: fetch kullanmayan istekler icin)
  try {
    var _origOpen = XMLHttpRequest.prototype.open;
    var _origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) { try { this.__gxUrl = u; } catch (e) {} return _origOpen.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function () {
      try {
        var xhr = this;
        this.addEventListener('load', function () {
          try {
            var u = xhr.__gxUrl || '';
            if (u.indexOf('/graphql/') >= 0 || u.indexOf('/i/api/') >= 0) {
              if (xhr.responseType === 'json' && xhr.response) { _gxHarvest(xhr.response, 0, null); _gxTagSoon(); }
              else if (xhr.responseType === '' || xhr.responseType === 'text') _gxTryParseText(xhr.responseText);
            }
          } catch (e) {}
        });
      } catch (e) {}
      return _origSend.apply(this, arguments);
    };
  } catch (e) {}
  // ANA tweet id'si: ALINTI embed'ini ([role="link"] kabi) ve photo/video/analytics soneklerini HARIC
  // tutarak en ustteki permalink. Boylece ana tweet'in indir butonu ALINTILANAN tweet'in videosunu
  // yanlislikla indirmez. Bulunamazsa (detay sayfasi: odakli ana tweet'in tarihi link OLMAYABILIR) ->
  // URL'nin /status/<id>'si, YALNIZ bu makalede alinti-disi bir <video> varsa (ana tweet'in kendi videosu).
  function _gxArticleMainId(a) {
    // [X ROLE GÖÇÜ 2026-12] role="link" KALKTI -> alinti dislama (link.closest('[role="link"]')) coktu;
    // article'in ILK /status/ linki ALINTININ oluyordu -> yanlis id -> _gxVideoMap iska -> buton yok.
    // DETAY sayfasinda ODAKLI tweet id'si = URL id: article URL id'sine TEMIZ permalink iceriyorsa onu kullan
    // (alintiyi guvenle atlar). Yol /status/ icermezse (feed/profil) devreye GIRMEZ -> sifir regresyon.
    try {
      var _dpm = location.pathname.match(/\/([^\/]+)\/status\/(\d+)/);
      if (_dpm) {
        var _uid = _dpm[2];
        var _fl = a.querySelectorAll('a[href*="/status/' + _uid + '"]');
        for (var _fi = 0; _fi < _fl.length; _fi++) {
          var _fh = _fl[_fi].getAttribute('href') || '';
          if (new RegExp('/status/' + _uid + '($|\\?|/(?!photo|video|analytics|quotes))').test(_fh))
            return { id: _uid, user: (_dpm[1] && _dpm[1] !== 'i' && _dpm[1] !== 'web') ? _dpm[1] : '' };
        }
      }
    } catch (e) {}
    try {
      var links = a.querySelectorAll('a[href*="/status/"]');
      for (var i = 0; i < links.length; i++) {
        var link = links[i];
        if (link.closest('[role="link"]')) continue;   // alinti tweet embed'i -> ana tweet DEGIL
        var h = link.getAttribute('href') || '';
        if (!/\/status\/\d+($|\?|\/(?!photo|video|analytics))/.test(h)) continue;   // sadece permalink
        var m = h.match(/\/([^\/]+)\/status\/(\d+)/);
        if (m) return { id: m[2], user: m[1] };
      }
    } catch (e) {}
    try {
      var pm = location.pathname.match(/\/([^\/]+)\/status\/(\d+)/);
      if (pm) {
        var vids = a.querySelectorAll('video');
        for (var v = 0; v < vids.length; v++) {
          var el = vids[v], quoted = false;
          while (el && el !== a) { if (el.getAttribute && el.getAttribute('role') === 'link') { quoted = true; break; } el = el.parentElement; }
          if (!quoted) return { id: pm[2], user: pm[1] };   // ana tweet'in KENDI videosu var -> URL id guvenli
        }
      }
    } catch (e) {}
    return null;
  }
  // Makaleleri ANA tweet id'siyle _gxVideoMap'e esle -> data-gx-video (widget.js okur). Her tick yeniden
  // degerlendirilir (React node geri-donusumunde bayatlamasin); yalniz degisince yazilir (churn yok).
  function _gxTagByMap() {
    try {
      var arts = document.getElementsByTagName('article');
      for (var i = 0; i < arts.length; i++) {
        var a = arts[i];
        try {
          var bil = _gxArticleMainId(a);
          var vids = (bil && _gxVideoMap[bil.id] && _gxVideoMap[bil.id].length) ? _gxVideoMap[bil.id] : null;
          if (vids) {
            var joined = vids.join('\n');   // TEK tweette >1 video -> liste (widget split'ler)
            if (a.getAttribute('data-gx-vlist') !== joined) a.setAttribute('data-gx-vlist', joined);
            if (a.getAttribute('data-gx-video') !== vids[0]) a.setAttribute('data-gx-video', vids[0]);   // birincil (back-compat)
            if (a.getAttribute('data-gx-video-id') !== bil.id) a.setAttribute('data-gx-video-id', bil.id);
            var _u = (bil.user && bil.user !== 'i' && bil.user !== 'web') ? bil.user : '';
            if (_u && a.getAttribute('data-gx-video-user') !== _u) a.setAttribute('data-gx-video-user', _u);
          } else if (a.hasAttribute('data-gx-video') || a.hasAttribute('data-gx-vlist')) {   // artik ana tweet videosu yok -> etiketi kaldir
            a.removeAttribute('data-gx-vlist');
            a.removeAttribute('data-gx-video');
            a.removeAttribute('data-gx-video-id');
            a.removeAttribute('data-gx-video-user');
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  // [GECIKME FIX] Harvest sonrasi ANINDA etiketle (600ms tick bekleme). GraphQL yaniti gelir gelmez
  // data-gx-video yazilir -> widget.js (attribute observer) butonu HEMEN kurar. Coalesce: en fazla bir
  // bekleyen 0ms + bir 220ms pas (article parse'tan SONRA render olabilir -> ikinci pas yakalar). 600ms net kalir.
  var _gxSoon0 = null, _gxSoon2 = null;
  function _gxTagSoon() {
    try {
      if (!_gxSoon0) _gxSoon0 = setTimeout(function () { _gxSoon0 = null; try { _gxTagByMap(); } catch (e) {} }, 0);
      if (!_gxSoon2) _gxSoon2 = setTimeout(function () { _gxSoon2 = null; try { _gxTagByMap(); } catch (e) {} }, 220);
    } catch (e) {}
  }
  setInterval(_gxTagByMap, 600);
  // [GECIKME KOKU FIX] Video butonu gec geliyordu: inject yalniz GraphQL yaniti + 600ms poll'da etiketliyordu;
  // makale DOM'a RENDER olunca etiketlemiyordu. widget render aninda butonu kurmaya calisir ama data-gx-video
  // henuz yazilmamis -> ~600ms poll beklenir (tik ise saf DOM oldugu icin aninda gelir). Cozum: yeni <article>
  // eklenince _gxTagSoon() -> ayni karede etiketle (map'te id zaten varsa buton da aninda gelir). widget'in
  // xHizliMountBaslat observer'iyle AYNI desen. documentElement: document_start'ta body henuz olmayabilir.
  // 600ms poll + 0/220ms coalesce YEDEK kalir (regresyon yok).
  try {
    if (window.MutationObserver) {
      var _gxArtMo = new MutationObserver(function (muts) {
        try {
          for (var i = 0; i < muts.length; i++) {
            var ad = muts[i].addedNodes; if (!ad) continue;
            for (var j = 0; j < ad.length; j++) {
              var n = ad[j];
              if (n && n.nodeType === 1 && (n.tagName === 'ARTICLE' || (n.querySelector && n.querySelector('article')))) { _gxTagSoon(); return; }
            }
          }
        } catch (e) {}
      });
      _gxArtMo.observe(document.documentElement, { subtree: true, childList: true });
    }
  } catch (e) {}
})();

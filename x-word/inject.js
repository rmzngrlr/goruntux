// inject.js - Runs in the MAIN world to inspect React Fiber structures on X.com

(function() {
  console.log("X-Rapor Helper inject.js MAIN world script initialized.");

  function tagTweets() {
    const articles = document.querySelectorAll('article[data-testid="tweet"]:not([data-react-tagged])');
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

        // Mark as processed
        article.setAttribute('data-react-tagged', 'true');

        if (tweetData) {
          // 1. Is Retweet
          const isRt = !!tweetData.retweeted_status;
          article.setAttribute('data-is-retweet', isRt ? 'true' : 'false');

          // 2. Is Self Retweet
          let isSelfRt = false;
          if (isRt && tweetData.user && tweetData.retweeted_status.user) {
            isSelfRt = tweetData.user.screen_name.toLowerCase() === tweetData.retweeted_status.user.screen_name.toLowerCase();
          }
          article.setAttribute('data-is-self-retweet', isSelfRt ? 'true' : 'false');

          // 3. Is Reply & Reply To
          let isReply = false;
          let replyTo = "";
          if (tweetData.in_reply_to_screen_name) {
            isReply = true;
            replyTo = tweetData.in_reply_to_screen_name.toLowerCase();
          } else if (tweetData.in_reply_to_status_id_str || tweetData.in_reply_to_user_id_str) {
            isReply = true;
          }
          article.setAttribute('data-is-reply', isReply ? 'true' : 'false');
          article.setAttribute('data-reply-to', replyTo);

          // 4. Timeline ID (for Snowflake UTC time computation)
          // For RTs, tweetData.id_str is the RT action's Snowflake ID (correct for timeline placement date)
          // For normal tweets, it is the tweet ID itself.
          const tweetId = tweetData.id_str || "";
          article.setAttribute('data-tweet-id', tweetId);
          
          // 5. Author Username & Name
          let author = "";
          let authorName = "";
          if (isRt && tweetData.retweeted_status.user) {
            author = tweetData.retweeted_status.user.screen_name.toLowerCase();
            authorName = tweetData.retweeted_status.user.name || "";
          } else if (tweetData.user) {
            author = tweetData.user.screen_name.toLowerCase();
            authorName = tweetData.user.name || "";
          }
          article.setAttribute('data-author-username', author);
          article.setAttribute('data-author-name', authorName);
        }
      } catch (e) {
        // Silent error
      }
    });
  }

  // Periodic polling for untagged tweets (highly efficient on :not([data-react-tagged]))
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
        if (u && myId) _gxVideoMap[myId] = u;
      }
    } catch (e) {}
    if (Array.isArray(obj)) {
      for (var a = 0; a < obj.length; a++) { try { var va = obj[a]; if (va && typeof va === 'object') _gxHarvest(va, depth + 1, myId); } catch (e) {} }
    } else {
      for (var k in obj) { try { var v = obj[k]; if (v && typeof v === 'object') _gxHarvest(v, depth + 1, myId); } catch (e) {} }
    }
  }
  function _gxTryParseText(text) { try { _gxHarvest(JSON.parse(text), 0, null); } catch (e) {} }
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
              if (u.indexOf('/graphql/') >= 0 || u.indexOf('/i/api/') >= 0) { res.clone().text().then(_gxTryParseText).catch(function () {}); }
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
              if (xhr.responseType === 'json' && xhr.response) _gxHarvest(xhr.response, 0, null);
              else if (xhr.responseType === '' || xhr.responseType === 'text') _gxTryParseText(xhr.responseText);
            }
          } catch (e) {}
        });
      } catch (e) {}
      return _origSend.apply(this, arguments);
    };
  } catch (e) {}
  // Makaleleri /status/<id> linkiyle _gxVideoMap'e esle -> data-gx-video (widget.js okur).
  function _gxTagByMap() {
    try {
      var arts = document.getElementsByTagName('article');
      for (var i = 0; i < arts.length; i++) {
        var a = arts[i];
        try {
          if (a.getAttribute('data-gx-video')) continue;   // zaten etiketli
          var links = a.querySelectorAll('a[href*="/status/"]');
          var url = null, vid = null, user = null;
          for (var l = 0; l < links.length; l++) {
            var mm = (links[l].getAttribute('href') || '').match(/\/([^\/]+)\/status\/(\d+)/);
            if (mm && _gxVideoMap[mm[2]]) { url = _gxVideoMap[mm[2]]; vid = mm[2]; user = mm[1]; break; }
          }
          if (url) {
            a.setAttribute('data-gx-video', url);
            a.setAttribute('data-gx-video-id', vid);
            if (user && user !== 'i' && user !== 'web') a.setAttribute('data-gx-video-user', user);
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  setInterval(_gxTagByMap, 600);
})();

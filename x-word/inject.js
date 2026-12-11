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
  // [GX VIDEO] Video tweet'lerinin GERCEK indirilebilir mp4 URL'sini React Fiber
  // tweetData'sindan oku (extended_entities.media[].video_info.variants -> en yuksek
  // bitrate mp4) ve makaleye data-gx-video olarak yaz. widget.js (isolated world)
  // bu attribute'u okuyup "Videoyu Indir" butonu kurar -> chrome.downloads (SUNUCUSUZ).
  // tagTweets'in olu testid'inden BAGIMSIZ: bare <article> + fiber -> regresyon yok.
  // ==========================================================================
  function _gxFiberTweet(article) {
    try {
      var key = Object.keys(article).find(function (k) {
        return k.indexOf('__reactProps$') === 0 || k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactContainer$') === 0;
      });
      if (!key) return null;
      var curr = article[key], td = null, guard = 0;
      while (curr && guard < 160) {
        if (curr.memoizedProps && curr.memoizedProps.tweet) { td = curr.memoizedProps.tweet; break; }
        if (curr.props && curr.props.tweet) { td = curr.props.tweet; break; }
        curr = curr.return; guard++;
        if (curr && curr.type === 'body') break;
      }
      return td;
    } catch (e) { return null; }
  }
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
  function _gxVideoAra(td) {
    var kaynaklar = [];
    if (td) { kaynaklar.push(td); if (td.retweeted_status) kaynaklar.push(td.retweeted_status); if (td.quoted_status) kaynaklar.push(td.quoted_status); }
    for (var s = 0; s < kaynaklar.length; s++) {
      var src = kaynaklar[s];
      var ent = (src.extended_entities || src.entities || {});
      var media = ent.media || [];
      for (var m = 0; m < media.length; m++) {
        if (media[m] && media[m].video_info && media[m].video_info.variants) {
          var u = _gxBestMp4(media[m].video_info.variants);
          if (u) return { url: u, id: (src.id_str || td.id_str || ''), user: ((src.user && src.user.screen_name) || (td.user && td.user.screen_name) || '') };
        }
      }
    }
    return null;
  }
  function tagVideos() {
    try {
      var arts = document.getElementsByTagName('article');
      for (var i = 0; i < arts.length; i++) {
        var a = arts[i];
        try {
          var td = _gxFiberTweet(a);
          if (!td) continue;   // fiber hazir degil -> sonraki tick dene
          var vid = '';
          try { vid = (td.retweeted_status && td.retweeted_status.id_str) || td.id_str || ''; } catch (e) {}
          // Ayni makale ayni tweet'e hala bagliysa + islendiyse atla (recycle-guvenli; id degisince yeniden ayikla).
          if (a.getAttribute('data-gx-vid-id') === vid && a.hasAttribute('data-gx-vid-done')) continue;
          var r = _gxVideoAra(td);
          a.setAttribute('data-gx-vid-done', '1');
          a.setAttribute('data-gx-vid-id', vid);
          if (r && r.url) {
            a.setAttribute('data-gx-video', r.url);
            if (r.user) a.setAttribute('data-gx-video-user', r.user);
            a.setAttribute('data-gx-video-id', r.id || vid || '');
          } else {
            a.removeAttribute('data-gx-video');
            a.removeAttribute('data-gx-video-user');
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  setInterval(tagVideos, 500);
})();

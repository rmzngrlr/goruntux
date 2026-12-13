
(function(){
  // --- host yardimcilari (Python: _is_fb_host / _url_host) ---
  function isFbHost(h){
    h = String(h||'').toLowerCase();
    return h === 'facebook.com' || /\.facebook\.com$/.test(h);
  }
  function isTtHost(h){   // Faz TT-1 (Python: _is_tt_host)
    h = String(h||'').toLowerCase();
    return h === 'tiktok.com' || /\.tiktok\.com$/.test(h);
  }
  function isYtHost(h){   // Faz YT-1 (Python: _is_yt_host)
    h = String(h||'').toLowerCase();
    // youtu.be AYRI alan adi (youtube.com altinda DEGIL) -> ayrica yazilmali.
    return h === 'youtube.com' || /\.youtube\.com$/.test(h)
        || h === 'youtu.be'    || /\.youtu\.be$/.test(h);
  }
  function urlOf(link){
    // Python _url_host ile ayni: protokol yoksa https:// ekle.
    var s = String(link==null?'':link).trim();
    if(!s) return null;
    if(!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/,'');
    try { return new URL(s); } catch(e){ return null; }
  }
  function hostOf(link){ var u = urlOf(link); return u ? String(u.hostname||'').toLowerCase() : ''; }

  // --- platform tespiti (Python: detect_platform) ---
  // 'x' | 'ig' | 'fb' | 'tt'. BILINMEYEN -> 'x' (mevcut davranis KORUNUR).
  // Python detect_platform ile SIRA DAHIL birebir ayni olmali.
  function isManual(link){   // Python is_manual_link ikizi
    return !!link && String(link).toLowerCase().indexOf('xmanual://') === 0;
  }
  function platform(link){
    var low = String(link==null?'':link).toLowerCase();
    if(isManual(link)) return 'manual';                    // B9: editor-manuel bolum (Python detect_platform ikizi)
    if(low.indexOf('instagram.com') !== -1) return 'ig';   // MEVCUT KURAL — DEGISTIRILMEDI
    var h = hostOf(link);
    if(isFbHost(h)) return 'fb';                           // host-hassas
    if(isTtHost(h)) return 'tt';                           // Faz TT-1
    if(isYtHost(h)) return 'yt';                           // Faz YT-1
    return 'x';                                            // MEVCUT VARSAYILAN
  }

  // --- TikTok kanonik link (Python: tt_canonical_link) ---
  // Kimlik YOLDA -> sorgu TAMAMEN atilir (is_from_webapp, web_id = izleme copu).
  // IDEMPOTENT olmak ZORUNDA: gorsel anahtari HAM linkten, havuz linki KANONIK linkten.
  // vm./vt. KISA link alan adlari KORUNUR (ayri gonderi uzayi; www'ye cevirmek yanlis
  // sayfaya isaret ederdi).
  var TT_KISA_HOSTLAR = ['vm.tiktok.com','vt.tiktok.com'];
  function ttCanonical(link){
    try {
      var u = urlOf(link);
      if(!u || !isTtHost(u.hostname)) return link;   // TikTok DEGIL -> DOKUNMA
      var host = String(u.hostname).toLowerCase();
      var path = String(u.pathname || '/').replace(/\/+$/, '');
      if(TT_KISA_HOSTLAR.indexOf(host) !== -1) return 'https://' + host + (path || '/');
      return 'https://www.tiktok.com' + (path || '/');
    } catch(e){ return link; }
  }

  // --- YouTube kanonik link (Python: yt_canonical_link) ---
  // UC kimlik yeri: /watch?v=ID SORGUDA, /shorts/ID ve /post/ID YOLDA.
  // youtu.be/live/embed -> watch?v=ID (ayni video, ayni yerlesim). Shorts AYRI kalir
  // (yerlesim farkli). Yalnizca 'v' korunur -> bilinmeyen parametreler kendiliginden atilir.
  var YT_KISA_HOSTLAR = ['youtu.be','www.youtu.be'];
  function ytVid(x){ return /^[A-Za-z0-9_-]{5,20}$/.test(x||'') ? x : null; }
  function ytCanonical(link){
    try {
      var u = urlOf(link);
      if(!u || !isYtHost(u.hostname)) return link;   // YouTube DEGIL -> DOKUNMA
      var host = String(u.hostname).toLowerCase();
      var path = String(u.pathname || '/').replace(/\/+$/, '');
      var m;
      if(YT_KISA_HOSTLAR.indexOf(host) !== -1){
        m = path.match(/^\/([^/]+)$/);
        var v0 = m ? ytVid(m[1]) : null;
        return v0 ? ('https://www.youtube.com/watch?v=' + v0) : ('https://www.youtube.com' + (path || '/'));
      }
      if(path.toLowerCase() === '/watch'){
        var v1 = ytVid(u.searchParams.get('v'));
        return v1 ? ('https://www.youtube.com/watch?v=' + v1) : 'https://www.youtube.com/watch';
      }
      m = path.match(/^\/(?:live|embed|v)\/([^/]+)$/i);
      if(m){ var v2 = ytVid(m[1]); if(v2) return 'https://www.youtube.com/watch?v=' + v2; }
      m = path.match(/^\/shorts\/([^/]+)$/i);
      if(m){ var v3 = ytVid(m[1]); if(v3) return 'https://www.youtube.com/shorts/' + v3; }
      m = path.match(/^\/post\/([^/]+)$/i);
      if(m) return 'https://www.youtube.com/post/' + m[1];
      return 'https://www.youtube.com' + (path || '/');
    } catch(e){ return link; }
  }
  // Kanal adi YALNIZCA /@kanal/... formunda URL'de vardir; kapsamdaki formlarda YOK -> null.
  function ytChannel(link){
    try {
      if(platform(link) !== 'yt') return null;
      var u = urlOf(ytCanonical(link));
      if(!u) return null;
      var m = String(u.pathname||'').match(/^\/@([^/]+)/i);
      return m ? m[1].toLowerCase() : null;
    } catch(e){ return null; }
  }

  // --- TikTok kullanici adi (Python: tt_kullanici_adi_oku) ---
  // FB'nin aksine HER kanonik gonderi linkinde VAR -> gruplama yakalama olmadan calisir.
  function ttUsername(link){
    try {
      if(platform(link) !== 'tt') return null;
      var u = urlOf(ttCanonical(link));
      if(!u) return null;
      var m = String(u.pathname||'').match(/^\/@([^/]+)\/(?:video|photo)\/\d+/i);
      return m ? m[1].toLowerCase() : null;
    } catch(e){ return null; }
  }

  var FB_ID_PARAMS = ['story_fbid','id','fbid','v'];   // SIRA ONEMLI (Python _FB_ID_PARAMS)

  // --- FB kanoniklestirme (Python: fb_canonical_link) ---
  // IDEMPOTENT olmak ZORUNDA: kendi ciktisina tekrar uygulandiginda AYNI sonuc.
  function fbCanonical(link){
    try{
      var s = String(link==null?'':link).trim();
      if(!s) return link;
      var u = urlOf(s);
      if(!u || !isFbHost(u.hostname)) return link;    // FB DEGIL -> DOKUNMA
      var path = String(u.pathname||'/').replace(/\/+$/,'');
      var low = path.toLowerCase();
      function g(k){ var v = u.searchParams.get(k); return (v === null || v === '') ? null : v; }
      var base = 'https://www.facebook.com';          // m./web./mbasic. -> www.
      var m;
      // 1) /groups/{g}/posts/{id}  (permalink/{id} varyanti AYNI gonderi)
      m = path.match(/^\/groups\/([^/]+)\/(?:posts|permalink)\/([^/]+)$/i);
      if(m) return base + '/groups/' + m[1] + '/posts/' + m[2];
      // 2) /{ad}/posts/{id}
      m = path.match(/^\/([^/]+)\/posts\/([^/]+)$/i);
      if(m) return base + '/' + m[1] + '/posts/' + m[2];
      // 3) /share/{p|v|r}/{kod}
      m = path.match(/^\/share\/([pvr])\/([^/]+)$/i);
      if(m) return base + '/share/' + m[1].toLowerCase() + '/' + m[2];
      // 4) /reel/{id}
      m = path.match(/^\/reel\/([^/]+)$/i);
      if(m) return base + '/reel/' + m[1];
      // 5) /watch/?v={id}
      if(low === '/watch' || low === '/video.php'){
        var v = g('v');
        return v ? (base + '/watch/?v=' + v) : (base + low);
      }
      // 6) photo.php?fbid= ve /photo/?fbid= AYNI fotograf (fbid kuresel tekil) -> TEK form.
      if(low === '/photo.php' || low === '/photo'){
        var fbid = g('fbid');
        return fbid ? (base + '/photo/?fbid=' + fbid) : (base + low);
      }
      // 7) permalink.php / story.php (story.php BILEREK birlestirilmedi — Faz 3)
      if(low === '/permalink.php' || low === '/story.php'){
        var sf = g('story_fbid'), pid = g('id');
        var out = base + low;
        if(sf){ out += '?story_fbid=' + sf; if(pid) out += '&id=' + pid; }
        return out;
      }
      // 8) Taninmayan FB formu: host normalize + YALNIZ beyaz-liste parametreleri.
      var keep = [];
      for(var i=0;i<FB_ID_PARAMS.length;i++){
        var kv = g(FB_ID_PARAMS[i]);
        if(kv) keep.push(FB_ID_PARAMS[i] + '=' + kv);
      }
      var o = base + path;
      if(keep.length) o += '?' + keep.join('&');
      return o;
    } catch(e){ return link; }
  }

  // --- FB sayfa/grup kimligi, SADECE URL'den (Python: fb_page_slug) ---
  function fbPageSlug(link){
    try{
      var c = fbCanonical(link);
      var u = urlOf(c);
      if(!u || !isFbHost(u.hostname)) return null;
      var path = String(u.pathname||'').replace(/\/+$/,'');
      var m = path.match(/^\/groups\/([^/]+)\/posts\//i);
      if(m) return 'group:' + m[1].toLowerCase();
      m = path.match(/^\/([^/]+)\/posts\//i);
      if(m) return m[1].toLowerCase();
      var low = path.toLowerCase();
      if(low === '/permalink.php' || low === '/story.php'){
        var v = u.searchParams.get('id');
        return v ? v.toLowerCase() : null;
      }
      return null;   // /share/p, /reel, /watch, /photo -> URL'de isim YOK
    } catch(e){ return null; }
  }

  // --- genel/yer tutucu baslik (Python: is_generic_title / _GENERIC_TITLES) ---
  // Gercek bir ad geldiginde uzerine yazilabilir kabul edilen basliklar.
  var GENERIC_TITLES = ['@instagram_user','instagram_user','instagram gönderisi','instagram gonderisi',
                        '@facebook_user','facebook_user','facebook gönderisi','facebook gonderisi',
                        '@tiktok_user','tiktok_user','tiktok gönderisi','tiktok gonderisi',
                        '@youtube_user','youtube_user','youtube videosu','youtube gönderisi','youtube gonderisi'];
  function isGenericTitle(t){
    if(!t) return true;
    return GENERIC_TITLES.indexOf(String(t).trim().toLowerCase()) !== -1;
  }

  // --- Grup anahtarindan yedek baslik ---
  // X/IG icin BUGUNKU ifade birebir korunur. FB anahtarlari 'fb:' onekli
  // (ayni adli X hesabiyla CAKISMASIN) -> onek soyulur.
  function groupFallbackTitle(val){
    var v = String(val==null?'':val);
    // B/C: manuel/ayri-kume sentetik anahtarlari (mc-..., xmanual://..., \x01run\x01 bitisik-dizi)
    // BASLIK DEGILDIR -> overlay basligi eksikse rastgele anahtar basliga sizmasin (bos don).
    if(v.indexOf('mc-') === 0 || v.indexOf('xmanual') === 0 || v.indexOf('\u0001run\u0001') === 0) return '';
    if(v.indexOf('fb:') === 0){
      var rest = v.slice(3);
      if(rest.indexOf('group:') === 0) return 'Facebook Grubu: ' + rest.slice(6);
      if(!rest || rest === '@facebook_user') return 'Facebook Gönderileri';
      return rest;
    }
    // Faz TT-1: 'tt:' oneki de soyulur. TikTok'ta ekranda kullanici adi '@' ile
    // gosterilir (@rtedijital) -> X/IG ifadesiyle ayni bicime dusuyoruz.
    if(v.indexOf('yt:') === 0){
      var r3 = v.slice(3);
      if(!r3 || r3 === '@youtube_user') return 'YouTube Videoları';
      return r3;   // kanal adi (yakalamadan gelir) — X/IG'deki gibi '@' EKLENMEZ
    }
    if(v.indexOf('tt:') === 0){
      var r2 = v.slice(3);
      if(!r2 || r2 === '@tiktok_user') return 'TikTok Gönderileri';
      return (r2.charAt(0) === '@') ? r2 : '@' + r2;
    }
    return (v.charAt(0) === '@') ? v : '@' + v;   // MEVCUT — birebir
  }

  window.XPlat = {
    platform: platform,
    fbCanonical: fbCanonical,
    fbPageSlug: fbPageSlug,
    ttCanonical: ttCanonical,
    ttUsername: ttUsername,
    ytCanonical: ytCanonical,
    ytChannel: ytChannel,
    groupFallbackTitle: groupFallbackTitle,
    isManual: isManual,
    isGenericTitle: isGenericTitle,
    isFbHost: isFbHost,
    isTtHost: isTtHost,
    isYtHost: isYtHost
  };
})();

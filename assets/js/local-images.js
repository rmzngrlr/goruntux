
(function(){
  'use strict';
  var DB_NAME='goruntux_local_images', STORE='images';
  var _db=null, _cache={}, _ready=false, _readyPromise=null;

  function xNormLink(link){
    // Sunucu normalize_link_key ile AYNI alt-kume: ?/# soy, trailing /embed, trailing /, lowercase.
    // twitter->x ve orta-string /embed/ collapse YAPILMAZ; aksi halde sunucunun AYRI tuttugu
    // (or. twitter.com vs x.com) iki havuz ogesini istemci tek anahtara birlestirip goruntuleri karistiriyordu.
    // Faz FB-1: Facebook'ta KIMLIK SORGUDA (permalink.php?story_fbid=..&id=..) -> '?' ile kesilemez.
    // XPlat.fbCanonical, Python fb_canonical_link ile AYNI kurali uygular (ikizler test edildi).
    // Sunucu normalize_link_key ile BIRLIKTE degistirilmeli; ayrisirsa goruntuler kaybolur/karisir.
    if(!link) return '';
    if(window.XPlat && XPlat.platform(link)==='fb'){
      // Python: fb_canonical_link(link).split("#")[0].rstrip("/").lower()
      // rstrip('/') TUM sondaki slash'lari atar -> JS'te /\/+$/ (tek slash soyan .slice(0,-1) DEGIL).
      return XPlat.fbCanonical(link).split('#')[0].replace(/\/+$/,'').toLowerCase();
    }
    // Faz TT-1: TikTok'ta kimlik YOLDA, yani asagidaki varsayilan dal sorguyu zaten atardi.
    // AMA delege ediyoruz cunku ttCanonical HOST'u da normalize ediyor (m./çıplak -> www).
    // Varsayilan dala biraksaydik m.tiktok.com/... ile www.tiktok.com/... AYRI anahtar olur,
    // havuz linki kanonik (www) uretildigi icin gorsel HAM linkin anahtarina yazilir ve
    // ayrisirlardi -> gorsel SESSIZCE kaybolurdu. Python normalize_link_key ile AYNI.
    if(window.XPlat && XPlat.platform(link)==='tt'){
      return XPlat.ttCanonical(link).split('#')[0].replace(/\/+$/,'').toLowerCase();
    }
    // Faz YT-1: /watch?v=ID kimligi SORGUDA -> '?' ile KESMEK YASAK (FB tuzagi).
    // ytCanonical youtu.be/live/embed'i de watch?v=ID'ye indiriyor -> ayni video hangi
    // bicimde gelirse gelsin TEK anahtar. Python normalize_link_key ile AYNI.
    if(window.XPlat && XPlat.platform(link)==='yt'){
      return XPlat.ytCanonical(link).split('#')[0].replace(/\/+$/,'').toLowerCase();
    }
    var s=String(link).split('#')[0].split('?')[0].trim().toLowerCase();
    s=s.replace(/\/embed$/,'');
    if(s.length>1 && s.charAt(s.length-1)==='/') s=s.slice(0,-1);
    return s;
  }
  function openDb(){
    return new Promise(function(resolve){
      try{
        var req=indexedDB.open(DB_NAME,1);
        req.onupgradeneeded=function(e){ var db=e.target.result; if(!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE,{keyPath:'k'}); };
        req.onsuccess=function(e){ resolve(e.target.result); };
        req.onerror=function(){ resolve(null); };
      }catch(err){ resolve(null); }
    });
  }
  function loadAll(){
    return new Promise(function(resolve){
      if(!_db){ resolve(); return; }
      try{
        var req=_db.transaction(STORE,'readonly').objectStore(STORE).getAll();
        req.onsuccess=function(){ var arr=req.result||[]; for(var i=0;i<arr.length;i++) _cache[arr[i].k]={dataUrl:arr[i].dataUrl,mime:arr[i].mime}; resolve(); };
        req.onerror=function(){ resolve(); };
      }catch(e){ resolve(); }
    });
  }
  function putItem(k,dataUrl,mime){
    _cache[k]={dataUrl:dataUrl,mime:mime};
    if(!_db){
      // _db henüz açılmadıysa görsel yalnız cache'e (RAM) girer; IndexedDB'ye yazılmaz (nadir erken-yarış).
      return;
    }
    try{ _db.transaction(STORE,'readwrite').objectStore(STORE).put({k:k,dataUrl:dataUrl,mime:mime}); }catch(e){}
  }
  function clearAll(){
    _cache={};
    if(!_db) return Promise.resolve();
    return new Promise(function(resolve){
      try{ var tx=_db.transaction(STORE,'readwrite'); tx.objectStore(STORE).clear(); tx.oncomplete=function(){resolve();}; tx.onerror=function(){resolve();}; }catch(e){ resolve(); }
    });
  }
  // B6: tek görseli sil (editor-manuel öğe silinince IndexedDB'de yetim kalmasın).
  function removeItem(k){
    delete _cache[k];
    if(!_db) return;
    try{ _db.transaction(STORE,'readwrite').objectStore(STORE).delete(k); }catch(e){}
  }
  // Faz #1-D (tam kaldirma): gorseller HER ZAMAN yerel; sunucuya asla gitmez.
  function isEnabled(){ return true; }
  function setEnabled(v){ try{ localStorage.setItem('x_local_images', v?'1':'0'); }catch(e){} }
  function mimeFromDataUrl(u){ var m=/^data:([^;,]+)/.exec(u||''); return (m&&m[1])?m[1]:'image/jpeg'; }
  function base64FromDataUrl(u){ var i=(u||'').indexOf(','); return i>=0?u.slice(i+1):''; }

  window.XLocalImages={
    isEnabled:isEnabled, setEnabled:setEnabled, normLink:xNormLink,
    hasImage:function(link){ return !!_cache[xNormLink(link)]; },
    getImageUrl:function(link){ var e=_cache[xNormLink(link)]; return e?e.dataUrl:''; },
    getBase64:function(link){ var e=_cache[xNormLink(link)]; return e?base64FromDataUrl(e.dataUrl):''; },
    getMime:function(link){ var e=_cache[xNormLink(link)]; return e?(e.mime||mimeFromDataUrl(e.dataUrl)):''; },
    clear:function(){ return clearAll(); },
    // B2/FIX-IMG-RACE: senkron yazım — postMessage'ın async işlenmesini beklemeden _cache'e koyar
    // (ardından gelen fetch-yolu yeniden-plan/kaydet görseli KAÇIRMASIN). IndexedDB'ye de yazar.
    put:function(link,dataUrl,mime){ if(!link||!dataUrl) return; putItem(xNormLink(link), dataUrl, mime||mimeFromDataUrl(dataUrl)); },
    remove:function(link){ removeItem(xNormLink(link)); },   // B6
    count:function(){ return Object.keys(_cache).length; },
    whenReady:function(){ return _readyPromise||Promise.resolve(); }
  };

  // Eklentiden (bridge -> panel postMessage) gelen goruntuleri depola.
  window.addEventListener('message', function(ev){
    if(ev.source!==window) return;
    var d=ev.data;
    if(!d || d.type!=='X_RAPOR_LOCAL_IMAGE') return;
    if(!d.link || !d.dataUrl) return;
    putItem(xNormLink(d.link), d.dataUrl, d.mime||mimeFromDataUrl(d.dataUrl));
    try{ window.dispatchEvent(new CustomEvent('x-local-image-added',{detail:{link:d.link}})); }catch(e){}
  });

  _readyPromise = openDb().then(function(db){ _db=db; return loadAll(); }).then(function(){ _ready=true; try{ window.dispatchEvent(new CustomEvent('x-local-images-ready')); }catch(e){} });
})();

// ===================== RT LİSTE VİDEOSU DEPOSU (yerel IndexedDB, 1 GÜN) =====================
// Eklenti (X) RT listesi videosunu kaydedip background->bridge ile panele iletir (X_RAPOR_LOCAL_VIDEO).
// Panel videoyu IndexedDB'de tutar (en fazla 1 gün), ayarlar dişlisinin solundaki buton->popup ile
// indir/sil sunar. X sayfasında indirme YOK.
(function(){
  'use strict';
  var VDB='goruntux_videos', VSTORE='videos', OMUR=24*60*60*1000;
  var _vdb=null;
  function openVdb(){ return new Promise(function(resolve){ try{ var rq=indexedDB.open(VDB,1); rq.onupgradeneeded=function(){ var db=rq.result; if(!db.objectStoreNames.contains(VSTORE)) db.createObjectStore(VSTORE,{keyPath:'id'}); }; rq.onsuccess=function(){ resolve(rq.result); }; rq.onerror=function(){ resolve(null); }; }catch(e){ resolve(null); } }); }
  function vTx(mode){ try{ return _vdb.transaction(VSTORE,mode).objectStore(VSTORE); }catch(e){ return null; } }
  function vListe(){ return new Promise(function(resolve){ var st=vTx('readonly'); if(!st){ resolve([]); return; } var g=st.getAll(); g.onsuccess=function(){ resolve(g.result||[]); }; g.onerror=function(){ resolve([]); }; }); }
  function vSil(id){ return new Promise(function(resolve){ var st=vTx('readwrite'); if(!st){ resolve(); return; } var d=st.delete(id); d.onsuccess=function(){ resolve(); }; d.onerror=function(){ resolve(); }; }); }
  function vKaydet(rec){ return new Promise(function(resolve){ var st=vTx('readwrite'); if(!st){ resolve(); return; } var p=st.put(rec); p.onsuccess=function(){ resolve(); }; p.onerror=function(){ resolve(); }; }); }
  function vEskiTemizle(){ return vListe().then(function(arr){ var now=Date.now(), eski=arr.filter(function(v){ return (now-(v.ts||0))>OMUR; }); return Promise.all(eski.map(function(v){ return vSil(v.id); })); }); }
  function vTaze(arr){ var now=Date.now(); return (arr||[]).filter(function(v){ return (now-(v.ts||0))<=OMUR; }); }
  function fmtB(n){ n=n||0; if(n<1024) return n+' B'; if(n<1048576) return (n/1024).toFixed(0)+' KB'; return (n/1048576).toFixed(1)+' MB'; }
  function vesc(s){ s=String(s==null?'':s); return s.replace(/[&<>"]/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function vBtnGuncelle(){ try{ var b=document.getElementById('js-video-btn'); if(!b) return; vListe().then(function(arr){ var say=vTaze(arr).length; b.style.display = say>0 ? 'inline-flex' : 'none'; var bd=b.querySelector('.js-video-badge'); if(bd) bd.textContent = say>0 ? String(say) : ''; }); }catch(e){} }
  function vIndir(rec){ try{ var a=document.createElement('a'); a.href=rec.dataUrl; a.download=(rec.name||'RT-listesi')+'.webm'; document.body.appendChild(a); a.click(); a.remove(); }catch(e){} }
  function vStil(){ if(document.getElementById('x-video-pop-style')) return; var s=document.createElement('style'); s.id='x-video-pop-style'; s.textContent=[
    '.js-video-btn svg{ width:17px; height:17px; }',
    '.x-video-pop{ position:fixed; z-index:2147483000; width:330px; max-width:92vw; background:var(--bg-secondary,#15202b); color:var(--text-primary,#e7e9ea); border:1px solid var(--border-color,#38444d); border-radius:12px; box-shadow:0 12px 44px rgba(0,0,0,.45); padding:10px; }',
    '.x-video-pop-bas{ font-weight:700; margin:2px 4px 9px; font-size:13px; }',
    '.x-video-pop-liste{ display:flex; flex-direction:column; gap:7px; max-height:330px; overflow-y:auto; font-size:13px; }',
    '.x-video-row{ display:flex; align-items:center; gap:8px; padding:7px 8px; border:1px solid var(--border-color,#38444d); border-radius:9px; }',
    '.x-video-info{ flex:1 1 auto; min-width:0; font-size:12px; line-height:1.35; }',
    '.x-video-info b{ word-break:break-all; }',
    '.x-video-info span{ opacity:.62; font-size:11px; }',
    '.x-video-act{ flex:0 0 auto; width:34px; height:34px; border:0; border-radius:9px; cursor:pointer; color:#fff; display:inline-flex; align-items:center; justify-content:center; }',
    '.x-video-act svg{ width:17px; height:17px; display:block; }',
    '.x-video-act.ind{ background:#00ba7c; }',
    '.x-video-act.sil{ background:#71767b; }',
    '.x-video-act:hover{ filter:brightness(1.08); }'
  ].join(''); (document.head||document.documentElement).appendChild(s); }
  window.xVideoPopupAc=function(btn){
    try{
      vStil();
      var eski=document.getElementById('x-video-pop'); if(eski){ eski.remove(); return; }
      var pop=document.createElement('div'); pop.id='x-video-pop'; pop.className='x-video-pop';
      pop.innerHTML='<div class="x-video-pop-bas">Kayıtlı RT videoları <span style="opacity:.55;font-weight:400;">· 1 gün saklanır</span></div><div class="x-video-pop-liste">Yükleniyor…</div>';
      document.body.appendChild(pop);
      var r=btn.getBoundingClientRect();
      pop.style.top=Math.round(r.bottom+8)+'px';
      pop.style.left=Math.round(Math.min(Math.max(8, r.right-330), (window.innerWidth-338)))+'px';
      vEskiTemizle().then(vListe).then(function(arr){
        arr=vTaze(arr).sort(function(a,b){ return (b.ts||0)-(a.ts||0); });
        var liste=pop.querySelector('.x-video-pop-liste'); var now=Date.now();
        if(!arr.length){ liste.textContent='Kayıtlı video yok.'; vBtnGuncelle(); return; }
        liste.innerHTML='';
        arr.forEach(function(v){
          var row=document.createElement('div'); row.className='x-video-row';
          var kalanSaat=Math.max(0, Math.round((OMUR-(now-(v.ts||0)))/3600000));
          var t=''; try{ t=new Date(v.ts).toLocaleString('tr-TR'); }catch(e){}
          var info=document.createElement('div'); info.className='x-video-info';
          info.innerHTML='<b>'+vesc(v.name||'Video')+'</b><br><span>'+vesc(t)+' · '+fmtB(v.size)+' · '+kalanSaat+' saat kaldı</span>';
          var ind=document.createElement('button'); ind.className='x-video-act ind'; ind.title='İndir'; ind.setAttribute('aria-label','İndir'); ind.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4v8M6.5 9l3.5 3.5L13.5 9M5 15.5h10"/></svg>';
          ind.onclick=function(){ vIndir(v); try{ pop.remove(); }catch(e){} };   // [İSTEK] indirince popup KAPANIR
          var sil=document.createElement('button'); sil.className='x-video-act sil'; sil.title='Sil'; sil.setAttribute('aria-label','Sil'); sil.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6h11M8 6V4.5h4V6M6.5 6l.6 9h5.8l.6-9M8.5 8.5v4M11.5 8.5v4"/></svg>';
          sil.onclick=function(){ vSil(v.id).then(function(){ row.remove(); vBtnGuncelle(); if(!pop.querySelector('.x-video-row')){ liste.textContent='Kayıtlı video yok.'; } }); };
          row.appendChild(info); row.appendChild(ind); row.appendChild(sil); liste.appendChild(row);
        });
      });
      setTimeout(function(){ document.addEventListener('mousedown', function _k(e){ try{ if(!pop.contains(e.target) && e.target!==btn && !btn.contains(e.target)){ pop.remove(); document.removeEventListener('mousedown',_k); } }catch(x){} }); }, 20);
    }catch(e){}
  };
  window.addEventListener('message', function(ev){
    if(ev.source!==window) return;
    var d=ev.data; if(!d || d.type!=='X_RAPOR_LOCAL_VIDEO' || !d.dataUrl) return;
    var size=0; try{ var ci=d.dataUrl.indexOf(','); size=Math.round((d.dataUrl.length-(ci+1))*0.75); }catch(e){}
    var rec={ id:'v_'+(d.ts||Date.now())+'_'+Math.random().toString(36).slice(2,8), dataUrl:d.dataUrl, name:d.name||'RT-listesi', ts:d.ts||Date.now(), size:size };
    vKaydet(rec).then(function(){ vBtnGuncelle(); });
  });
  openVdb().then(function(db){ _vdb=db; return vEskiTemizle(); }).then(function(){ vBtnGuncelle(); });
})();

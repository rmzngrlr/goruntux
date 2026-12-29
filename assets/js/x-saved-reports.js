
(function(){
  var DB_NAME='goruntux_saved_reports', META='meta', DATA='data', FOLDERS='folders', VER=2;
  // [ÖNİZLEME SÜRÜMÜ] _buildPreview mantığı değişince bump et -> eski kayıtlı önizlemeler (meta.preview) bir kez
  // refreshPreview ile yeniden hesaplanır (bkz xRaporOnizleme). v2 = görsel çoğalma fix (birincil süpersed). [[profil-sadece-link-raporu]]
  var PREV_VER=2;
  var _db=null, _readyPromise=null;

  function openDb(){
    return new Promise(function(resolve){
      var _ans=false; function _res(v){ if(_ans) return; _ans=true; resolve(v); }
      try{
        var req=indexedDB.open(DB_NAME, VER);
        req.onupgradeneeded=function(e){
          var db=e.target.result;
          if(!db.objectStoreNames.contains(META)) db.createObjectStore(META,{keyPath:'id'});
          if(!db.objectStoreNames.contains(DATA)) db.createObjectStore(DATA,{keyPath:'id'});
          // [KLASÖR] VER=2: rapor klasörleri (ayrı store; meta/data DOKUNULMAZ -> mevcut raporlar birebir korunur).
          if(!db.objectStoreNames.contains(FOLDERS)) db.createObjectStore(FOLDERS,{keyPath:'id'});
        };
        req.onsuccess=function(e){
          var db=e.target.result;
          // [KLASÖR] Çoklu-sekme güvenliği: başka sekme yeni sürüme yükseltmek isterse bu bağlantıyı KAPAT (onları
          // bloklama). onblocked'ta asılı kalmamak için de aşağıda guard var. (Sürüm yükseltme = VER bump.)
          try{ db.onversionchange=function(){ try{ db.close(); }catch(x){} _db=null; }; }catch(x){}
          _res(db);
        };
        req.onerror=function(){ _res(null); };
        // [KLASÖR] Başka (eski) sekme v1 bağlantıyı açık tutuyorsa v2 yükseltme BLOKLANIR -> asılı kalmak yerine
        // null ile çöz (galeri boş render olur, donmaz); sekme kapanınca sonraki açılışta yükselir.
        req.onblocked=function(){ _res(null); };
      }catch(err){ _res(null); }
    });
  }
  function _tx(stores, mode){ return _db.transaction(stores, mode); }
  function _reqP(req){ return new Promise(function(res,rej){ req.onsuccess=function(){res(req.result);}; req.onerror=function(){rej(req.error);}; }); }
  function _now(){ try{ return Date.now(); }catch(e){ return 0; } }
  function genId(){
    try{ if(window.crypto && crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
    return 'r_' + _now() + '_' + Math.floor(Math.random()*1e9).toString(36);
  }
  function _norm(s){ return (s==null?'':s).toString().trim().toLowerCase(); }

  function list(){
    return new Promise(function(resolve){
      if(!_db){ resolve([]); return; }
      try{
        var req=_tx(META,'readonly').objectStore(META).getAll();
        req.onsuccess=function(){
          var arr=(req.result||[]).slice();
          arr.sort(function(a,b){ return (b.updatedAt||0)-(a.updatedAt||0); });
          resolve(arr);
        };
        req.onerror=function(){ resolve([]); };
      }catch(e){ resolve([]); }
    });
  }
  function _findByName(name){
    return list().then(function(metas){
      var n=_norm(name);
      for(var i=0;i<metas.length;i++){ if(_norm(metas[i].name)===n) return metas[i]; }
      return null;
    });
  }
  // o = {name, items, images, blob, filename}. Ayni isim varsa GUNCELLER (id+createdAt korunur,
  // updatedAt tazelenir) -> tekrar kaydetme cop kayit uretmez. Yoksa yeni kayit.
  function _getMeta(id){ try{ return _reqP(_tx(META,'readonly').objectStore(META).get(id)).catch(function(){return null;}); }catch(e){ return Promise.resolve(null); } }
  // Kart önizlemesi: öğelerden SIRAYLA başlık + GÖRSEL (küçük thumbnail) + metin satırları çıkar
  // (Google-Docs tarzı küçük sayfa). META'ya yazılır (blob OKUNMADAN galeri çizilir).
  // [{t:'h'|'img'|'p', s:'...'}]. Görsel: images[normLink(link)].dataUrl'den küçük JPEG thumbnail
  // (canvas) üretilir ve normLink'e göre önbelleklenir (her kayıtta tekrar üretilmesin). ASYNC.
  var _onizThumbCache = {};
  function _onizThumb(key, dataUrl, keepAlpha){   // keepAlpha=true -> PNG (şeffaflık korunur; çizim kağıdı için -> galeri zemini temadan)
    // [FIX] Önbellek GÖRSEL İÇERİĞİNE (dataUrl) bağlı; link-anahtarına (key) DEĞİL. Aksi halde iki rapor aynı
    // normLink anahtarını FARKLI görsellerle paylaşınca (aynı tweet 2 raporda / IG karusel) birincinin thumbnail'i
    // ikincide de görünüyordu (benzer başlıklı başka raporun görseli karışması). Aynı görsel yine tek kez üretilir.
    var _ck = dataUrl || key;
    if(_onizThumbCache[_ck]) return Promise.resolve(_onizThumbCache[_ck]);
    return new Promise(function(resolve){
      try{
        var img=new Image();
        img.onload=function(){ try{
          var maxW=150, iw=img.width||maxW, ih=img.height||maxW, s=Math.min(1, maxW/iw);
          var cw=Math.max(1,Math.round(iw*s)), ch=Math.max(1,Math.round(ih*s));
          var c=document.createElement('canvas'); c.width=cw; c.height=ch;
          c.getContext('2d').drawImage(img,0,0,cw,ch);
          var t=keepAlpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg',0.62); _onizThumbCache[_ck]=t; resolve(t);
        }catch(e){ resolve(null); } };
        img.onerror=function(){ resolve(null); };
        img.src=dataUrl;
      }catch(e){ resolve(null); }
    });
  }
  // [ÇİZİM ODAK] Çizim kağıdı ÖNİZLEMESİ (galeri + havuz): sayfanın dolu (saydam-olmayan) alanı %65'ten AZ ise
  // dolu kutuya + %8 pay ile KIRP (içeriğe odaklan) -> büyük boş alan gösterilmez. Yalnız önizleme; gerçek çizim/çıktı değişmez.
  var _ckOdakCache={};
  function _ckOdakThumb(dataUrl, maxW, keepAlpha){
    if(!dataUrl) return Promise.resolve(dataUrl);
    var ck=(keepAlpha?'p':'j')+(maxW||150)+':'+dataUrl.length+':'+dataUrl.slice(-24);
    if(_ckOdakCache[ck]) return Promise.resolve(_ckOdakCache[ck]);
    return new Promise(function(resolve){
      try{
        var img=new Image();
        img.onload=function(){ try{
          var iw=img.naturalWidth||img.width||1, ih=img.naturalHeight||img.height||1;
          var sx=0, sy=0, sw=iw, sh=ih;
          try{
            var cc=document.createElement('canvas'); cc.width=iw; cc.height=ih; var cx=cc.getContext('2d'); cx.drawImage(img,0,0);
            var d=cx.getImageData(0,0,iw,ih).data;
            var minX=iw, minY=ih, maxX=-1, maxY=-1, st=Math.max(1, Math.round(Math.min(iw,ih)/420));
            for(var y=0;y<ih;y+=st){ var ro=y*iw*4; for(var x=0;x<iw;x+=st){ if(d[ro+x*4+3]>16){ if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; if(y>maxY)maxY=y; } } }
            if(maxX>=minX && maxY>=minY){
              var bw=maxX-minX+1, bh=maxY-minY+1;
              if((bw*bh)/(iw*ih) < 0.65){   // dolu alan sayfanın %65'inden az -> odaklan (%8 pay)
                var px=bw*0.08, py=bh*0.08;
                sx=Math.max(0, minX-px); sy=Math.max(0, minY-py);
                sw=Math.min(iw, maxX+1+px)-sx; sh=Math.min(ih, maxY+1+py)-sy;
                // [KUCUK ICERIK ASIRI-ZOOM FIX] Cok kucuk icerik (or. fosforlu NOKTA) kirpilinca minik thumb olusup havuz
                // kartinda CSS ile buyutulunce BULANIK BLOB gorunuyordu. Kirpi en az sayfanin %40'i olsun (icerige ortali)
                // -> nokta thumb'da KUCUK gorunur (dogru), blob degil. Yalnizca onizleme kirpisi; gercek cizim degismez.
                var _mnW=iw*0.4, _mnH=ih*0.4;
                if(sw<_mnW){ var _ccx=sx+sw/2; sx=Math.max(0, Math.min(iw-_mnW, _ccx-_mnW/2)); sw=Math.min(iw-sx, _mnW); }
                if(sh<_mnH){ var _ccy=sy+sh/2; sy=Math.max(0, Math.min(ih-_mnH, _ccy-_mnH/2)); sh=Math.min(ih-sy, _mnH); }
              }
            }
          }catch(_e){}
          var s=Math.min(1, (maxW||150)/Math.max(1,sw));
          var tw=Math.max(1,Math.round(sw*s)), th=Math.max(1,Math.round(sh*s));
          var tc=document.createElement('canvas'); tc.width=tw; tc.height=th;
          tc.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
          var t=keepAlpha ? tc.toDataURL('image/png') : tc.toDataURL('image/jpeg',0.72);
          _ckOdakCache[ck]=t; resolve(t);
        }catch(e){ resolve(dataUrl); } };
        img.onerror=function(){ resolve(dataUrl); };
        img.src=dataUrl;
      }catch(e){ resolve(dataUrl); }
    });
  }
  try{ window.xCkOdakThumb=_ckOdakThumb; }catch(_){}   // havuz (panel) + editör galeri paylaşsın
  // [PDF ÖNİZLEME] A4'ten uzun PDF sayfası önizlemede şerit olmasın -> ilk A4 kısmını (üst) kırpıp thumbnail (A4 oranlı -> normal görünür)
  function _pdfTopThumb(dataUrl, maxW){
    if(!dataUrl) return Promise.resolve(dataUrl);
    var ck='pt'+(maxW||150)+':'+dataUrl.length+':'+dataUrl.slice(-24);
    if(_ckOdakCache[ck]) return Promise.resolve(_ckOdakCache[ck]);
    return new Promise(function(resolve){ try{ var img=new Image(); img.onload=function(){ try{
      var iw=img.naturalWidth||img.width||1, ih=img.naturalHeight||img.height||1;
      var cropH=Math.min(ih, Math.round(iw*1.414));   // ilk A4 bölgesi (üst)
      var s=Math.min(1,(maxW||150)/iw), tw=Math.max(1,Math.round(iw*s)), th=Math.max(1,Math.round(cropH*s));
      var tc=document.createElement('canvas'); tc.width=tw; tc.height=th; var cx=tc.getContext('2d'); cx.fillStyle='#ffffff'; cx.fillRect(0,0,tw,th);
      cx.drawImage(img, 0,0,iw,cropH, 0,0,tw,th);
      var t=tc.toDataURL('image/jpeg',0.75); _ckOdakCache[ck]=t; resolve(t);
    }catch(e){ resolve(dataUrl); } }; img.onerror=function(){ resolve(dataUrl); }; img.src=dataUrl; }catch(e){ resolve(dataUrl); } });
  }
  async function _buildPreview(o){
    o = o || {};
    var items = o.items||[]; var images = o.images||{}; var lines=[];
    var _mcs = o.manualClusters||[];
    if(!items.length && !_mcs.length) return lines;
    var nk = (window.XLocalImages && window.XLocalImages.normLink) ? window.XLocalImages.normLink : function(x){ return (x==null?'':''+x); };
    for(var i=0;i<items.length && lines.length<8;i++){
      var it=items[i]||{};
      if(it.h1_override!=null && (''+it.h1_override).trim()!==''){ lines.push({t:'h', s:(''+it.h1_override).trim().slice(0,70)}); }
      var h=(it.h2_override!=null && (''+it.h2_override).trim()!=='') ? (''+it.h2_override) : (it.title||'');
      if(h && h.trim() && lines.length<8){ lines.push({t:'h', s:h.trim().slice(0,70)}); }
      // [ÇOĞALMA FIX 27 Ara] Birincil (images[link]) thumb'ı, onu TEMSİL eden gorsel parça KENDİ b64'ünü taşıyorsa
      // (= DÜZENLENMİŞ) BASMA. Yoksa bayat images[link] (orijinal) + düzenlenen parça İKİSİ birden görünür (çoğalma;
      // ör. Facebook/eklenti görseli image_b64 BOŞ, görsel yalnız images[link]'te -> d196c79 image_b64 koşulu tutmaz).
      // Birincil slot = image_b64'e PİNLİ parça; image_b64 yoksa İLK gorsel parça. O parçanın kendi b64'ü varsa
      // birincil onunla (düzenlenmiş haliyle) temsil edilir -> ayrı images[link] thumb'ı basma. Word/PDF zaten
      // parçalardan tek görsel üretir. Çoklu-görsel (parça0 b64'süz birincil + parça1 eklenen b64) etkilenmez.
      var _primSupersed=false;
      if(it.parcalar && it.parcalar.length){
        var _ib=it.image_b64||'', _pinIdx=-1, _firstGor=-1;
        for(var _z=0;_z<it.parcalar.length;_z++){ var _pz=it.parcalar[_z]; if(_pz && _pz.tur==='gorsel'){ if(_firstGor<0) _firstGor=_z; if(_ib && _pz.b64===_ib) _pinIdx=_z; } }
        var _primPi=(_pinIdx>=0)?_pinIdx:_firstGor;
        if(_primPi>=0 && it.parcalar[_primPi] && it.parcalar[_primPi].b64) _primSupersed=true;
      }
      // GÖRSEL (birincil, rapordaki sırasına göre): images[normLink] varsa küçük thumbnail (düzenlenen parça süpersed etmediyse)
      var _primThumb=null;
      try{ var ik=nk(it.link||''); var im=images[ik]; if(!_primSupersed && im && im.dataUrl && lines.length<8){ var th=await _onizThumb(ik, im.dataUrl); if(th){ _primThumb=th; lines.push({t:'img', s:th}); } } }catch(e){}
      // PARÇALAR: metin + LİNK (url) + PARÇA-İÇİ GÖRSEL (b64). Eskiden yalnız 'metin' okunuyordu -> link+parça-görsel
      // içeren manuel bölüm "Boş rapor" görünüyordu. Artık link URL'si metin satırı, parça görseli thumbnail olur
      // (birincille aynı görsel çift basılmasın diye _primThumb ile karşılaştır).
      if(it.parcalar){ for(var p=0;p<it.parcalar.length && lines.length<8;p++){ var pc=it.parcalar[p]; if(!pc) continue;
        if(pc.tur==='metin' && pc.metin){ var tx=(''+pc.metin).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); if(tx){ lines.push({t:'p', s:tx.slice(0,90)}); } }
        else if(pc.tur==='link' && pc.url){ var lu=(''+pc.url).trim(); if(lu){ lines.push({t:'p', s:lu.slice(0,90)}); } }
        else if(pc.tur==='gorsel' && pc.b64){ try{ var _ckp=!!pc.cizimKagidi; var _ptall=!!(pc.pdfSayfa && pc.cbW>0 && (pc.cbH/pc.cbW)>1.5); var _du='data:'+(pc.mime||'image/png')+';base64,'+pc.b64; var pth=_ptall ? await _pdfTopThumb(_du, 150) : (_ckp ? await _ckOdakThumb(_du, 150, true) : await _onizThumb((it.link||'')+':p'+p, _du)); if(pth && pth!==_primThumb){ lines.push({t:(_ckp?'ckimg':'img'), s:pth}); } }catch(e){} }   // çizim: dolu alana odaklı (saydam); [PDF] A4ten uzun sayfa -> ilk A4 kısmı
      } }
      // [SADECE-LINK RAPORU] Parçası/görseli olmayan, yalnız link taşıyan öğe (ör. "Sadece linkleri rapora aktar")
      // -> link URL'sini metin satırı yap. Yoksa title+image+parcalar hepsi boş kalır -> rapor "Boş rapor" görünürdü.
      // (Editörde parcaKur bu öğeye {tur:'link'} ekleyip render ediyor; önizlemede de link görünsün.)
      else if(it.link && lines.length<8){ var _ilu=(''+it.link).trim(); if(_ilu){ lines.push({t:'p', s:_ilu.slice(0,90)}); } }
    }
    // [MANUEL KÜME ÖNİZLEME] items boş olsa da manuel bölümler (ör. sadece-link tek-bölüm raporu: başlık + N link
    // kutusu) önizlensin -> başlık (h2_override) satırı + parça linkleri/metin/görsel. Yoksa "Boş rapor" görünür.
    for(var mi=0; mi<_mcs.length && lines.length<8; mi++){
      var _mit=(_mcs[mi] && _mcs[mi].item)||{};
      var _mh=(_mit.h2_override!=null && (''+_mit.h2_override).trim()!=='') ? (''+_mit.h2_override).trim() : '';
      if(_mh && lines.length<8){ lines.push({t:'h', s:_mh.slice(0,70)}); }
      if(_mit.parcalar){ for(var mp=0; mp<_mit.parcalar.length && lines.length<8; mp++){ var _mpc=_mit.parcalar[mp]; if(!_mpc) continue;
        if(_mpc.tur==='metin' && _mpc.metin){ var _mtx=(''+_mpc.metin).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); if(_mtx){ lines.push({t:'p', s:_mtx.slice(0,90)}); } }
        else if(_mpc.tur==='link' && _mpc.url){ var _mlu=(''+_mpc.url).trim(); if(_mlu){ lines.push({t:'p', s:_mlu.slice(0,90)}); } }
        else if(_mpc.tur==='gorsel' && _mpc.b64){ try{ var _mdu='data:'+(_mpc.mime||'image/png')+';base64,'+_mpc.b64; var _mth=await _onizThumb('mc'+mi+':p'+mp, _mdu); if(_mth){ lines.push({t:'img', s:_mth}); } }catch(e){} }
      } }
    }
    return lines;
  }
  // [İÇERİK SAYIMI] Rapor "içerik" sayısı = havuz öğeleri + manuel küme parçaları (ör. sadece-link tek-bölüm
  // raporu: 0 havuz öğesi AMA N link parçası). Yoksa manuel-only rapor itemCount=0 -> kart "0 içerik" görünür
  // ve havuz-boş oto-aç mantığıyla editör açılmazdı. [[profil-sadece-link-raporu]]
  function _icerikSay(o){
    var items=(o && o.items) || [];
    // [ÇİFT-SAYIM FIX] Link-rapor HAVUZU (tüm öğeler lr:true): manualClusters bu items'TAN TÜRETİLİR
    // (xLinkRaporPoolHidre; yalnız render/editör için). Aktif-rapor oto-kayıt HEM items HEM türetilmiş
    // manualClusters'ı saklayınca _icerikSay ikisini de sayıp ~2x şişiriyordu (25 link -> 51, 26 -> 56).
    // ÇÖZÜM (dedup/silme YOK, yalnız sayım): link-havuzunda YALNIZ gerçek link öğelerini say -> profil kartı
    // (is_profile) bölüm başlığıdır, link değil -> editördeki satır sayısıyla (25/26) eşleşir.
    // Bayrak x_linkcount_fix='0' -> eski (çift) davranış (rollback).
    var _fix=true; try{ _fix=(localStorage.getItem('x_linkcount_fix')!=='0'); }catch(e){}
    try{
      if(_fix && window.xLinkRaporPoolMu && window.xLinkRaporPoolMu(items)){
        var c=0; for(var i=0;i<items.length;i++){ var it=items[i]; if(it && it.lr && !it.is_profile) c++; }
        return c;
      }
    }catch(e){}
    var n=items.length;
    try{ (o && o.manualClusters || []).forEach(function(mc){ var p=(mc && mc.item && mc.item.parcalar)||[]; n+=p.length; }); }catch(e){}
    return n;
  }
  // [VERİ KAYBI YEDEK] Bir rapor ANİ BÜYÜK küçülmeyle (depo>=20 & yeni<%60) uzerine yazilmadan ONCE, ESKI (buyuk)
  // halini AYRI bir rapora ("<ad> ⟲yedek HH:MM") kopyalar -> kayip KURTARILABILIR olur. ENGELLEMEZ (save devam eder);
  // yalniz kurtarma noktasi birakir. 45sn/ayni-sayi tekrar yedegi atlanir (spam engel). Rekursiyon yok (yeni id -> _hasId false).
  var _sonYedek = {};
  function _saat(){ try{ var d=new Date(); function p(n){ return (n<10?'0':'')+n; } return p(d.getHours())+':'+p(d.getMinutes()); }catch(e){ return ''; } }
  // [HWM — YÜKSEK SU İŞARETİ] Rapor başına bilinen EN YÜKSEK öğe sayısı (localStorage'ta kalıcı). Kademeli erime
  // (143->130->118... her adım <%20) mevcut %0.8 guard'ı GEÇER; HWM MUTLAK referansla bunu yakalar -> eski büyük
  // hali KURTARMA için yedekler. ASLA engellemez (yalnız yedek = meşru silmeyi bloklamaz). Bayrak x_hwm_yedek (0=kapalı).
  function _hwmYedekAcik(){ try{ return localStorage.getItem('x_hwm_yedek')!=='0'; }catch(e){ return true; } }
  function _hwmOku(id){ try{ var v=parseInt(localStorage.getItem('x_hwm_'+id),10); return isNaN(v)?0:v; }catch(e){ return 0; } }
  function _hwmYaz(id,v){ try{ if(v>0) localStorage.setItem('x_hwm_'+id, String(v)); }catch(e){} }
  function _yedekle(id, eskiSay, yeniSay){
    try{
      var _s=_sonYedek[id]; if(_s && _s.eski===eskiSay && (_now()-_s.ts)<45000) return Promise.resolve();   // yakin zamanda ayni yedek -> atla
      _sonYedek[id]={ ts:_now(), eski:eskiSay };
      return get(id).then(function(old){
        if(!old || !old.items || old.items.length<20) return;
        var _ad=(old.name||'Rapor')+' ⟲yedek '+_saat();
        try{ if(window.xTeshisLog) window.xTeshisLog('[YEDEK] '+String(id).slice(0,8)+' ani kucuilme ('+eskiSay+'->'+yeniSay+') -> "'+_ad+'" ('+old.items.length+' oge) KURTARMA icin saklandi','warning'); }catch(e){}
        return saveReport({ name:_ad, items:old.items, images:old.images||{}, blob:old.blob||null, filename:old.filename||'', editorStyle:old.editorStyle||null, manualClusters:old.manualClusters||[] });
      }).catch(function(){});
    }catch(e){ return Promise.resolve(); }
  }
  function saveReport(o){
    if(!_db) return Promise.reject(new Error('Yerel depo açılamadı'));
    var now=_now();
    // Faz 2: o.id verilirse O id'ye upsert (ad değişse de aynı kayıt — aktif rapor/oto-kayıt);
    // yoksa eski davranış (ada göre bul-güncelle). Geriye tam uyumlu.
    var _hasId = (o.id!=null && o.id!=='');
    // [YENİ KAYIT] o.yeniKayit=true -> ad çakışması aranmaz, DAİMA yeni bağımsız kayıt (cihazdan yükleme: aynı isimli dosyayı
    // 2. kez (ör. başka klasöre) yükleyince _findByName mevcut raporu bulup ÜSTÜNE yazıyordu -> "ana dizindeki kayboldu" veri kaybı).
    var _forceNew = (o.yeniKayit===true);
    var _lookup = _hasId ? _getMeta(o.id) : (_forceNew ? Promise.resolve(null) : _findByName(o.name));
    return _lookup.then(function(existing){
      if (existing && existing.locked) {   // [KİLİT] kilitli rapor ÜZERİNE YAZILMAZ (oto-kayıt/commit dahil); kilit yalnız setLock ile açılır
        try{ if(window.__xKilitKayitUyar) window.__xKilitKayitUyar(); }catch(e){}
        return existing;
      }
      var id = _hasId ? o.id : (existing ? existing.id : genId());
      var createdAt = existing ? (existing.createdAt||now) : now;
      // Ad: açıkça verildiyse onu kullan; verilmediyse (null) mevcut adı KORU (oto-kayıt ad göndermez).
      var _ad = (o.name!=null) ? o.name.toString().trim() : (existing ? (existing.name||'') : '');
      // [VERİ KAYBI] HER kaydi logla (eski->yeni oge sayisi) -> hangi yol kucultuyor /teshis'te kesin gorunur.
      var _eskiSay=(existing && existing.itemCount)||0, _yeniSay=_icerikSay(o);
      try{ if(window.xTeshisLog && _hasId) window.xTeshisLog('[kayit] '+String(id).slice(0,8)+' eski='+_eskiSay+' -> yeni='+_yeniSay+(existing?'':' (yeni rapor)')); }catch(e){}
      // [VERİ KAYBI YEDEK] Ani buyuk kucuilme -> ESKI hali ayri rapora yedekle (ONCE), sonra normal kaydi surdur.
      // + [HWM] Kademeli erime de yakalanir: HWM (tum-zamanlar max) - marj altina dususte de yedekle. ENGELLEMEZ.
      var _hwm = Math.max(_hwmOku(id), _eskiSay, _yeniSay);
      var _hwmMarj = Math.max(3, Math.round(_hwm*0.05));   // %5/en az 3: ilk anlamli erime adimini (ESKI max ezilmeden) yakala; tek-tek kucuk sil yedek uretmez
      // [KASITLI SİL] Kullanıcı editörden link/bölüm SİLDİYSE (son ~20sn; window.__xEdSilimTs) bu düşüş BİLEREK
      // -> ⟲yedek klonu ÜRETME. Yedek yalnız BEKLENMEDİK ani düşüş içindir (deploy/hidrasyon/bayat). HWM yine de
      // current'a İNER (gelecekte yanlış yedek olmasın, yeni baz). Sinyal yoksa (arka-plan/sessiz düşüş) koruma AYNEN.
      // Bayrak x_kasitli_sil='0' -> kapalı (eski davranış). [[profil-sadece-link-raporu]]
      var _kasitli=false; try{ _kasitli = (localStorage.getItem('x_kasitli_sil')!=='0') && !!(window.__xEdSilimTs && (_now()-window.__xEdSilimTs)<20000); }catch(e){}
      var _eromi = (_hasId && existing && _hwmYedekAcik() && _hwm>=20 && _yeniSay>0 && _yeniSay < _hwm - _hwmMarj && !_kasitli);
      var _buyukDusus = (_hasId && existing && _eskiSay>=20 && _yeniSay<_eskiSay*0.8 && !_kasitli);
      var _yedekP = (_buyukDusus || _eromi) ? _yedekle(id, _eskiSay, _yeniSay) : Promise.resolve();
      var _hwmIndir = _eromi || (_kasitli && _yeniSay>0 && _yeniSay < _hwm);   // yedek/erime VEYA kasıtlı silme -> baz current'a insin
      try{ _hwmYaz(id, _hwmIndir ? _yeniSay : Math.max(_hwm, _yeniSay)); }catch(e){}   // decay+spam-engel; yoksa HWM yukari tutulur
      return _yedekP.then(function(){
      // Faz 3: slug (URL /<slug>). Ad değişmediyse mevcut slug korunur; benzersizleştir (başka rapor aynı slug'ı kullanıyorsa -2,-3...).
      return _uniqueSlug(_slugify(_ad||'rapor'), id).then(function(_slug){
       return _buildPreview(o).then(function(_prev){
        var meta = { id:id, name:_ad, slug:_slug, createdAt:createdAt,
                     updatedAt:now, itemCount:_icerikSay(o), preview:_prev, previewVer:PREV_VER,
                     locked:(existing && existing.locked) ? 1 : 0,   // [KİLİT] oto-kayıtta koru (o.locked gönderilmez)
                     folder:(o.folder!=null ? String(o.folder) : (existing ? (existing.folder||'') : '')) };   // [KLASÖR] oto-kayıtta koru (o.folder normalde gönderilmez); yeni raporda o.folder (klasör-içi oluşturma) varsa onu al
        // [PDF MOTORU veri-kaybi guard] gelen pdfs BOS ise mevcut depolanani KORU ({} ile ezme; reload yarisi/oto-kayit).
        var _pdfsGelen = (o.pdfs && Object.keys(o.pdfs).length) ? o.pdfs : null;
        var _pdfsP = _pdfsGelen ? Promise.resolve(_pdfsGelen) : (_hasId ? get(id).then(function(d){ return (d&&d.pdfs)||{}; }).catch(function(){ return {}; }) : Promise.resolve({}));
        return _pdfsP.then(function(_pdfs){
        var data = { id:id, items:o.items||[], images:o.images||{}, pdfs:_pdfs, blob:o.blob||null, filename:o.filename||'', editorStyle:o.editorStyle||null, manualClusters:o.manualClusters||[] };
        return new Promise(function(resolve,reject){
          try{
            var tx=_tx([META,DATA],'readwrite');
            tx.objectStore(META).put(meta);
            tx.objectStore(DATA).put(data);
            tx.oncomplete=function(){ resolve(meta); };
            tx.onerror=function(){ reject(tx.error||new Error('kaydetme hatası')); };
            tx.onabort=function(){ reject(tx.error||new Error('kaydetme iptal (kota?)')); };
          }catch(e){ reject(e); }
        });
        });
       });
      });
      });
    });
  }
  // Faz 3: ad -> URL-güvenli slug (Türkçe harf çevirisi + aksan temizliği).
  function _slugify(s){
    s=(s==null?'':s).toString().trim().toLowerCase();
    var m={'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u','â':'a','î':'i','û':'u'};
    s=s.replace(/[çğıöşüâîû]/g,function(c){return m[c]||c;});
    try{ s=s.normalize('NFKD').replace(/[̀-ͯ]/g,''); }catch(e){}
    s=s.replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    return s||'rapor';
  }
  // base slug'ı diğer raporlara karşı benzersizleştir (self hariç).
  function _uniqueSlug(base, selfId){
    return list().then(function(metas){
      var used={};
      metas.forEach(function(mm){ if(mm.id!==selfId){ var sl=mm.slug||_slugify(mm.name); if(sl) used[sl]=true; } });
      if(!used[base]) return base;
      var i=2; while(used[base+'-'+i]) i++;
      return base+'-'+i;
    });
  }
  // slug -> meta (eski kayıtlarda slug yoksa ad'dan türet). Bulunamazsa null.
  function getBySlug(slug){
    var want=_slugify(slug);
    return list().then(function(metas){
      for(var i=0;i<metas.length;i++){ var sl=metas[i].slug||_slugify(metas[i].name); if(sl===want) return metas[i]; }
      return null;
    });
  }
  function get(id){
    if(!_db) return Promise.resolve(null);
    return Promise.all([
      _reqP(_tx(META,'readonly').objectStore(META).get(id)),
      _reqP(_tx(DATA,'readonly').objectStore(DATA).get(id))
    ]).then(function(r){
      if(!r[0] && !r[1]) return null;
      return Object.assign({}, r[0]||{}, r[1]||{});
    }).catch(function(){ return null; });
  }
  function getBlob(id){
    if(!_db) return Promise.resolve(null);
    return _reqP(_tx(DATA,'readonly').objectStore(DATA).get(id))
      .then(function(d){ return (d && d.blob) ? {blob:d.blob, filename:d.filename||''} : null; })
      .catch(function(){ return null; });
  }
  function remove(id){
    if(!_db) return Promise.resolve();
    return _reqP(_tx(META,'readonly').objectStore(META).get(id)).then(function(meta){
      if(meta && meta.locked) return { blocked:true };   // [KİLİT] kilitli rapor SİLİNMEZ (UI önce engeller; bu son güvenlik ağı)
      return new Promise(function(resolve){
        try{
          var tx=_tx([META,DATA],'readwrite');
          tx.objectStore(META).delete(id); tx.objectStore(DATA).delete(id);
          tx.oncomplete=function(){ resolve(); }; tx.onerror=function(){ resolve(); };
        }catch(e){ resolve(); }
      });
    }).catch(function(){ return; });
  }
  // [KİLİT] Raporu silme/adlandırma/üzerine-kaydetmeye karşı kilitle/aç. updatedAt DEĞİŞMEZ.
  function setLock(id, locked){
    if(!_db) return Promise.resolve(null);
    return _reqP(_tx(META,'readonly').objectStore(META).get(id)).then(function(meta){
      if(!meta) return null;
      meta.locked = locked ? 1 : 0;
      return new Promise(function(res){ try{ var tx=_tx(META,'readwrite'); tx.objectStore(META).put(meta); tx.oncomplete=function(){ res(meta); }; tx.onerror=function(){ res(meta); }; }catch(e){ res(meta); } });
    }).catch(function(){ return null; });
  }
  function rename(id, newName){
    if(!_db) return Promise.resolve();
    return _reqP(_tx(META,'readonly').objectStore(META).get(id)).then(function(meta){
      if(!meta) return;
      if(meta.locked) return meta;   // [KİLİT] kilitli raporun adı DEĞİŞMEZ (UI önce engeller)
      meta.name=(newName==null?'':newName).toString().trim(); meta.updatedAt=_now();
      // Faz 3: ad değişti -> slug'ı da güncelle (URL ada uyar).
      return _uniqueSlug(_slugify(meta.name||'rapor'), id).then(function(sl){
        meta.slug=sl;
        return new Promise(function(resolve){
          var tx=_tx(META,'readwrite'); tx.objectStore(META).put(meta);
          tx.oncomplete=function(){resolve(meta);}; tx.onerror=function(){resolve(meta);};
        });
      });
    }).catch(function(){});
  }
  // updatedAt (SON kayit) esas alinir -> uzerinde calisip tekrar kaydettikce yasar.
  function purgeExpired(ttlMs){
    if(!_db) return Promise.resolve(0);
    var cutoff=_now()-ttlMs;
    return list().then(function(metas){
      var dead=metas.filter(function(m){ return (m.updatedAt||0) < cutoff; }).map(function(m){ return m.id; });
      if(!dead.length) return 0;
      return new Promise(function(resolve){
        try{
          var tx=_tx([META,DATA],'readwrite');
          dead.forEach(function(id){ tx.objectStore(META).delete(id); tx.objectStore(DATA).delete(id); });
          tx.oncomplete=function(){ resolve(dead.length); }; tx.onerror=function(){ resolve(0); };
        }catch(e){ resolve(0); }
      });
    });
  }

  // [PDF ÖNİZLEME] Mevcut raporun META'daki önizlemesini YENİDEN üret (yalnız META yazar, ağır DATA yeniden yazılmaz).
  // Eski kayıtlarda uzun PDF sayfası "şerit" thumbnail olarak cache'lenmişti -> _buildPreview'in güncel (ilk-A4) haliyle tazeler.
  function refreshPreview(id){
    if(!_db||!id) return Promise.resolve(null);
    return get(id).then(function(full){ if(!full) return null;
      return _buildPreview({items:full.items||[], images:full.images||{}, manualClusters:full.manualClusters||[]}).then(function(_prev){
        return _reqP(_tx(META,'readonly').objectStore(META).get(id)).then(function(meta){
          if(!meta) return null; meta.preview=_prev; meta.previewVer=PREV_VER;   // [ÖNİZLEME SÜRÜMÜ] güncel sürümle işaretle -> bir daha yeniden hesaplanmaz
          return new Promise(function(res,rej){ try{ var tx=_tx(META,'readwrite'); tx.objectStore(META).put(meta); tx.oncomplete=function(){ res(meta); }; tx.onerror=function(){ rej(tx.error||new Error('meta yaz hata')); }; }catch(e){ rej(e); } });
        });
      });
    }).catch(function(){ return null; });
  }
  // ===== [KLASÖR] rapor klasörleri (VER=2 'folders' store) + rapor->klasör ataması (meta.folder) =====
  function setFolder(id, folderId){
    if(!_db||!id) return Promise.resolve(null);
    var newF=(folderId==null?'':String(folderId));
    return Promise.all([
      _reqP(_tx(META,'readonly').objectStore(META).get(id)),
      foldersList()
    ]).then(function(r){
      var meta=r[0], folders=r[1]||[];
      if(!meta) return null;
      var curF=meta.folder||'';
      function _lk(fid){ if(!fid) return false; for(var i=0;i<folders.length;i++){ if(folders[i].id===fid) return !!folders[i].locked; } return false; }
      // [KİLİT] kilitli klasörden ÇIKIŞ ya da kilitli klasöre GİRİŞ engelli (UI önce engeller; bu son güvenlik ağı).
      if(_lk(curF) || _lk(newF)) return { blocked:true };
      meta.folder=newF; meta.updatedAt=_now();
      return new Promise(function(res){ try{ var tx=_tx(META,'readwrite'); tx.objectStore(META).put(meta); tx.oncomplete=function(){ res(meta); }; tx.onerror=function(){ res(meta); }; }catch(e){ res(meta); } });
    }).catch(function(){ return null; });
  }
  function foldersList(){
    if(!_db) return Promise.resolve([]);
    return new Promise(function(resolve){
      try{
        var req=_tx(FOLDERS,'readonly').objectStore(FOLDERS).getAll();
        req.onsuccess=function(){ var arr=req.result||[]; arr.sort(function(a,b){ return ((a.order||0)-(b.order||0)) || ((a.createdAt||0)-(b.createdAt||0)); }); resolve(arr); };
        req.onerror=function(){ resolve([]); };
      }catch(e){ resolve([]); }
    });
  }
  // [KLASÖR URL] klasör slug'ını diğer klasörlere karşı benzersizleştir (self hariç). 'r' REZERVE
  // (kök rapor öneki /r/<slug> ile çakışmasın; klasör 'r' olamaz).
  function _folderUniqueSlug(base, selfId, parentId){
    var pid=(parentId==null?'':String(parentId));
    return Promise.all([foldersList(), list()]).then(function(r){
      var fs=r[0]||[], metas=r[1]||[];
      var used={};
      if(pid==='') used['r']=true;   // [KLASÖR URL] 'r' yalnız KÖKTE rezerve (/r/<rapor>); derinde /A/r tek-anlamlı
      // [İÇ-İÇE] kardeş klasörler (aynı parent)
      fs.forEach(function(f){ if(f.id!==selfId && (f.parent||'')===pid){ var sl=f.slug||_slugify(f.name); if(sl) used[sl]=true; } });
      // [İÇ-İÇE] aynı klasördeki raporların slug'ları da (Yol-2: klasör rapor-u GÖLGELEMESİN)
      metas.forEach(function(m){ if((m.folder||'')===pid){ var sl=m.slug||_slugify(m.name); if(sl) used[sl]=true; } });
      if(!used[base]) return base;
      var i=2; while(used[base+'-'+i]) i++;
      return base+'-'+i;
    });
  }
  function folderCreate(name, parentId){
    if(!_db) return Promise.resolve(null);
    var nm=(name==null?'':name).toString().trim()||'Klasör';
    var pid=(parentId==null?'':String(parentId));   // [IC-ICE] ''=ana dizin
    return _folderUniqueSlug(_slugify(nm), null, pid).then(function(slug){
      var rec={ id:genId(), name:nm, slug:slug, parent:pid, createdAt:_now(), updatedAt:_now(), order:_now(), locked:0 };   // [KLASÖR URL] slug; [İÇ-İÇE] parent; [KİLİT] locked
      return new Promise(function(res){ try{ var tx=_tx(FOLDERS,'readwrite'); tx.objectStore(FOLDERS).put(rec); tx.oncomplete=function(){ res(rec); }; tx.onerror=function(){ res(null); }; }catch(e){ res(null); } });
    });
  }
  // [KİLİT] Klasörü silme/adlandırma/rapor-taşımaya karşı kilitle/aç. updatedAt DEĞİŞMEZ.
  function folderSetLock(id, locked){
    if(!_db||!id) return Promise.resolve(null);
    return _reqP(_tx(FOLDERS,'readonly').objectStore(FOLDERS).get(id)).then(function(rec){
      if(!rec) return null;
      rec.locked = locked ? 1 : 0;
      return new Promise(function(res){ try{ var tx=_tx(FOLDERS,'readwrite'); tx.objectStore(FOLDERS).put(rec); tx.oncomplete=function(){ res(rec); }; tx.onerror=function(){ res(rec); }; }catch(e){ res(rec); } });
    }).catch(function(){ return null; });
  }
  function folderRename(id, name){
    if(!_db||!id) return Promise.resolve(null);
    return _reqP(_tx(FOLDERS,'readonly').objectStore(FOLDERS).get(id)).then(function(rec){
      if(!rec) return null;
      if(rec.locked) return rec;   // [KİLİT] kilitli klasörün adı DEĞİŞMEZ (UI önce engeller)
      rec.name=(name==null?'':name).toString().trim()||rec.name; rec.updatedAt=_now();
      return _folderUniqueSlug(_slugify(rec.name), id, rec.parent||'').then(function(slug){
        rec.slug=slug;   // [KLASÖR URL] ad değişince slug (ve URL) de güncellenir
        return new Promise(function(res){ try{ var tx=_tx(FOLDERS,'readwrite'); tx.objectStore(FOLDERS).put(rec); tx.oncomplete=function(){ res(rec); }; tx.onerror=function(){ res(rec); }; }catch(e){ res(rec); } });
      });
    }).catch(function(){ return null; });
  }
  // [İÇ-İÇE] id'nin TÜM alt klasör id'leri (döngü-güvenli BFS). Taşıma döngü-reddi + özyineli silme için.
  function _folderDescendants(id, folders){
    var out=[], stack=[id], seen={};
    while(stack.length){
      var cur=stack.pop();
      folders.forEach(function(f){ if((f.parent||'')===cur && !seen[f.id]){ seen[f.id]=1; out.push(f.id); stack.push(f.id); } });
    }
    return out;
  }
  // [İÇ-İÇE] Klasörü başka klasöre/ana dizine taşı. Döngü + kilit korumalı; yeni parent altında slug yeniden benzersiz.
  function folderSetParent(id, parentId){
    if(!_db||!id) return Promise.resolve(null);
    var pid=(parentId==null?'':String(parentId));
    if(pid===id) return Promise.resolve({ blocked:true });   // kendine taşıma
    return Promise.all([
      _reqP(_tx(FOLDERS,'readonly').objectStore(FOLDERS).get(id)),
      foldersList()
    ]).then(function(r){
      var rec=r[0], folders=r[1]||[];
      if(!rec) return null;
      function _lk(fid){ if(!fid) return false; for(var i=0;i<folders.length;i++){ if(folders[i].id===fid) return !!folders[i].locked; } return false; }
      if(_lk(id) || _lk(pid)) return { blocked:true };   // [KİLİT] kaynak ya da hedef kilitli
      if(pid){ var desc=_folderDescendants(id, folders); if(desc.indexOf(pid)>=0) return { blocked:true }; }   // [DÖNGÜ] hedef, kendi alt-ağacı olamaz
      if((rec.parent||'')===pid) return rec;   // değişiklik yok
      return _folderUniqueSlug(_slugify(rec.name), id, pid).then(function(slug){
        rec.parent=pid; rec.slug=slug; rec.updatedAt=_now();
        return new Promise(function(res){ try{ var tx=_tx(FOLDERS,'readwrite'); tx.objectStore(FOLDERS).put(rec); tx.oncomplete=function(){ res(rec); }; tx.onerror=function(){ res(rec); }; }catch(e){ res(rec); } });
      });
    }).catch(function(){ return null; });
  }
  // [KLASÖR URL] slug -> klasör (eski kayıtta slug yoksa ad'dan türet). Bulunamazsa null.
  function folderGetBySlug(slug){
    var want=_slugify(slug);
    return foldersList().then(function(fs){
      for(var i=0;i<fs.length;i++){ var sl=fs[i].slug||_slugify(fs[i].name); if(sl===want) return fs[i]; }
      return null;
    });
  }
  function folderRemove(id){
    if(!_db||!id) return Promise.resolve(false);
    // [KİLİT] kilitli klasör SİLİNMEZ (UI önce engeller; bu son güvenlik ağı).
    // [İÇ-İÇE SİL] klasör silinince id + TÜM alt klasörleri VE alt-ağaçtaki TÜM raporlar KALICI silinir
    // (meta+data). ⚠Kilit güvencesi: alt-ağaçta kilitli klasör ya da kilitli rapor varsa SİLME ({blocked,locked}).
    // Tek tx (META+DATA+FOLDERS).
    return Promise.all([
      _reqP(_tx(FOLDERS,'readonly').objectStore(FOLDERS).get(id)),
      foldersList(),
      list()
    ]).then(function(r){
      var rec=r[0], folders=r[1]||[], metas=r[2]||[];
      if(rec && rec.locked) return { blocked:true };
      if(!rec) return false;
      var kaldir=[id].concat(_folderDescendants(id, folders));
      var kaldirSet={}; kaldir.forEach(function(x){ kaldirSet[x]=1; });
      var inside=metas.filter(function(m){ return kaldirSet[(m.folder||'')]; });
      // [KİLİT] alt-ağaçta kilitli öğe varsa (klasör ya da rapor) tüm işlemi ENGELLE -> kullanıcı önce kilidi açsın
      var kilitVar = folders.some(function(f){ return kaldirSet[f.id] && f.locked; }) || inside.some(function(m){ return m.locked; });
      if(kilitVar) return { blocked:true, locked:true };
      return new Promise(function(resolve){
        try{
          var tx=_tx([META,DATA,FOLDERS],'readwrite');
          var ms=tx.objectStore(META), ds=tx.objectStore(DATA), fo=tx.objectStore(FOLDERS);
          inside.forEach(function(m){ ms.delete(m.id); ds.delete(m.id); });   // raporu KALICI sil (meta+data) — remove() ile aynı temizlik
          kaldir.forEach(function(fid){ fo.delete(fid); });
          tx.oncomplete=function(){ resolve(true); }; tx.onerror=function(){ resolve(false); };
        }catch(e){ resolve(false); }
      });
    }).catch(function(){ return false; });
  }
  // [KOPYALA] Raporu BAĞIMSIZ kopya olarak çoğalt: yeni id + yeni slug, hedef klasöre (targetFolderId; null=kaynağın klasörü).
  // İçerik derin-kopyalanır (items/manualClusters/editorStyle JSON; images/pdfs map kopyası; blob referans — Blob değişmez + IndexedDB
  // zaten yapısal-klon saklar) -> kopyayı düzenlemek orijinali ETKİLEMEZ. locked=0 (taze kopya). Kilit kontrolü yok: kaynak OKUNUR, değişmez.
  function duplicateReport(srcId, targetFolderId, newName){
    if(!_db) return Promise.reject(new Error('Yerel depo açılamadı'));
    return get(srcId).then(function(src){
      if(!src) return null;
      var now=_now(), nid=genId();
      var ad=(newName!=null && String(newName).trim()) ? String(newName).trim() : ((src.name||'Rapor')+' (kopya)');
      var fld=(targetFolderId!=null) ? String(targetFolderId) : (src.folder||'');
      function _clone(x){ try{ return x==null?x:JSON.parse(JSON.stringify(x)); }catch(e){ return x; } }
      function _mapCopy(m){ var o={}; if(m) for(var k in m){ if(Object.prototype.hasOwnProperty.call(m,k)) o[k]=m[k]; } return o; }
      return _uniqueSlug(_slugify(ad||'rapor'), nid).then(function(slug){
        var items=_clone(src.items)||[];
        var meta={ id:nid, name:ad, slug:slug, createdAt:now, updatedAt:now,
                   itemCount:_icerikSay({items:items, manualClusters:src.manualClusters}), preview:src.preview||'', previewVer:src.previewVer, locked:0, folder:fld };   // kopya: önizleme src'den aynen -> sürüm de src'nin (eskiyse yeniden hesaplanır)
        var data={ id:nid, items:items, images:_mapCopy(src.images), pdfs:_mapCopy(src.pdfs),
                   blob:src.blob||null, filename:src.filename||'',
                   editorStyle:(src.editorStyle?_clone(src.editorStyle):null), manualClusters:_clone(src.manualClusters)||[] };
        return new Promise(function(resolve,reject){
          try{
            var tx=_tx([META,DATA],'readwrite');
            tx.objectStore(META).put(meta); tx.objectStore(DATA).put(data);
            tx.oncomplete=function(){ resolve(meta); };
            tx.onerror=function(){ reject(tx.error||new Error('kopyalama hatası')); };
            tx.onabort=function(){ reject(tx.error||new Error('kopyalama iptal (kota?)')); };
          }catch(e){ reject(e); }
        });
      });
    });
  }
  // [RECOUNT MIGRATION] Tek-seferlik: çift-sayım fix'i (_icerikSay link-havuzu düzeltmesi) ESKİ kayıtlı raporların
  // stale (şişik) itemCount'unu düzeltmez (meta'da donuk). Bu geçiş TÜM raporların itemCount'unu yeniden hesaplayıp
  // META'ya DOĞRUDAN yazar (saveReport DEĞİL -> ⟲yedek TETİKLENMEZ) + şişik HWM'i düzeltilmiş sayıya İNDİRİR ->
  // açılışta yanlış yedek de olmaz. Bir kez çalışır (bayrak x_recount_migr_v1). xLinkRaporPoolMu yüklü değilse
  // bayrak koymadan çıkar (sonraki açılış tekrar dener). [[profil-sadece-link-raporu]]
  function _recountMigr(){
    try{ if(localStorage.getItem('x_recount_migr_v1')==='1') return; }catch(e){ return; }
    if(!_db) return;
    if(typeof window.xLinkRaporPoolMu!=='function') return;   // sayım yardımcısı henüz yok -> sonraki açılışta dener
    list().then(function(metas){
      var _degisen=0, _chain=Promise.resolve();
      (metas||[]).forEach(function(m){
        _chain=_chain.then(function(){
          return get(m.id).then(function(d){
            if(!d) return;
            var yeni=_icerikSay(d);
            try{ if(_hwmOku(m.id) > yeni) _hwmYaz(m.id, yeni); }catch(e){}   // şişik HWM'i indir (ASLA yükseltme)
            if(yeni === (m.itemCount||0)) return;   // sayı zaten doğru -> meta'ya dokunma
            _degisen++;
            return new Promise(function(rz){
              try{ var tx=_tx(META,'readwrite'); tx.objectStore(META).put(Object.assign({}, m, {itemCount:yeni})); tx.oncomplete=function(){rz();}; tx.onerror=function(){rz();}; tx.onabort=function(){rz();}; }
              catch(e){ rz(); }
            });
          }).catch(function(){});
        });
      });
      return _chain.then(function(){
        try{ localStorage.setItem('x_recount_migr_v1','1'); }catch(e){}
        try{ if(window.xTeshisLog) window.xTeshisLog('[RECOUNT] tek-seferlik itemCount yeniden-sayim bitti ('+_degisen+' rapor duzeltildi)'); }catch(e){}
        if(_degisen>0){ try{ if(window.renderSavedReports) window.renderSavedReports(); }catch(e){} }
      });
    }).catch(function(){});
  }
  window.XSavedReports={
    whenReady:function(){ return _readyPromise||Promise.resolve(); },
    save:saveReport, list:list, get:get, getBlob:getBlob,
    remove:remove, rename:rename, setLock:setLock, purgeExpired:purgeExpired,
    getBySlug:getBySlug, slugify:_slugify, buildPreview:_buildPreview, refreshPreview:refreshPreview, PREVIEW_VER:PREV_VER,
    duplicate:duplicateReport,   // [KOPYALA] bağımsız kopya (başka klasöre)
    setFolder:setFolder, foldersList:foldersList, folderCreate:folderCreate, folderRename:folderRename, folderRemove:folderRemove,   // [KLASÖR]
    folderSetLock:folderSetLock,   // [KİLİT] klasör kilidi
    folderSetParent:folderSetParent,   // [İÇ-İÇE] klasör taşıma (ağaç)
    folderGetBySlug:folderGetBySlug   // [KLASÖR URL]
  };
  _readyPromise = openDb().then(function(db){ _db=db; try{ window.dispatchEvent(new CustomEvent('x-saved-reports-ready')); }catch(e){} try{ setTimeout(_recountMigr, 1200); }catch(e){} });   // [RECOUNT] ilk render + x-editor.js (xLinkRaporPoolMu) yüklendikten sonra tek-seferlik düzelt
})();

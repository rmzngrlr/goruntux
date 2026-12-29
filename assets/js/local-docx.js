
(function(){
  var EMU = 914400;
  var enc = new TextEncoder();
  function xmlEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;'); }

  var CRC_TABLE = (function(){ var c,t=[],n,k; for(n=0;n<256;n++){ c=n; for(k=0;k<8;k++){ c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);} t[n]=c>>>0;} return t; })();
  function crc32(buf){ var c=0xFFFFFFFF,i; for(i=0;i<buf.length;i++){ c=CRC_TABLE[(c^buf[i])&0xFF]^(c>>>8);} return (c^0xFFFFFFFF)>>>0; }

  function zipStore(files){
    var chunks=[], central=[], offset=0, i;
    function u16(n){ return [n&0xFF,(n>>8)&0xFF]; }
    function u32(n){ return [n&0xFF,(n>>8)&0xFF,(n>>16)&0xFF,(n>>24)&0xFF]; }
    for(i=0;i<files.length;i++){
      var f=files[i];
      var nameBytes=enc.encode(f.name);
      var crc=crc32(f.data);
      var size=f.data.length;
      var local=[].concat(u32(0x04034b50),u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(size),u32(size),u16(nameBytes.length),u16(0));
      chunks.push(new Uint8Array(local)); chunks.push(nameBytes); chunks.push(f.data);
      var cen=[].concat(u32(0x02014b50),u16(20),u16(20),u16(0),u16(0),u16(0),u16(0),u32(crc),u32(size),u32(size),u16(nameBytes.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset));
      central.push(new Uint8Array(cen)); central.push(nameBytes);
      offset += local.length + nameBytes.length + size;
    }
    var cenSize=0; central.forEach(function(c){ cenSize+=c.length; });
    var cenOffset=offset;
    var end=[].concat(u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(cenSize),u32(cenOffset),u16(0));
    var all=chunks.concat(central,[new Uint8Array(end)]);
    var total=0; all.forEach(function(a){ total+=a.length; });
    var out=new Uint8Array(total), p=0, j;
    for(j=0;j<all.length;j++){ out.set(all[j],p); p+=all[j].length; }
    return out;
  }

  function baslikFormatla(s){ return String(s==null?'':s).replace(/\s+/g,' ').trim(); }

  function tweetKullaniciAdiOku(link){
    if(!link) return null;
    // İlk yol parçası kullanıcı adıdır; sondaki /media, /with_replies, /status/<id> vb. ekleri yok say.
    var m = link.match(/(?:x|twitter)\.com\/([^/?#]+)/i);
    if(m){
      var u=m[1].toLowerCase();
      var reserved=['home','explore','notifications','messages','search','i','settings','compose','hashtag','login','logout','signup','share','intent','tos','privacy','about','download'];
      if(u && reserved.indexOf(u)===-1) return u;
    }
    return null;
  }

  function b64ToBytes(b64){
    var bin=atob(b64), len=bin.length, bytes=new Uint8Array(len), i;
    for(i=0;i<len;i++){ bytes[i]=bin.charCodeAt(i); }
    return bytes;
  }

  function loadImageSize(dataUrl){
    return new Promise(function(resolve){
      var img=new Image();
      img.onload=function(){ resolve({w: img.naturalWidth||img.width, h: img.naturalHeight||img.height}); };
      img.onerror=function(){ resolve({w:0,h:0}); };
      img.src=dataUrl;
    });
  }

  // [ÇOKLU GÖRSEL] Bir öğenin GÖRSEL parçalarını efektif görselleriyle sırayla döndür.
  // Her 'gorsel' parçası kendi b64/mime'ını taşıyabilir (bölüm başına çok görsel); taşımıyorsa
  // [SORUN 2] (x-editor.js ikizi) Yeni eklenen link alanı BOŞ -> item.link'e düşme YALNIZ ASIL link parçasına.
  function yeniLinkBosAcik(){ try{ return localStorage.getItem('x_yeni_link_bos')!=='0'; }catch(e){ return true; } }
  // ASIL link = kullanıcının EKLEMEDİĞİ (_ekLink işaretsiz) İLK link parçasının indeksi; -1 yoksa. KONUMDAN
  // BAĞIMSIZ (görsel üstüne eklenen boş link asıl linki etkilemez -> docx'te tweet linki yer değiştirmez/çiftlenmez).
  function _asilLinkIdx(pc){ if(!pc) return -1; for(var _z=0;_z<pc.length;_z++){ if(pc[_z] && pc[_z].tur==='link' && !pc[_z]._ekLink) return _z; } return -1; }
  // YALNIZ İLK görsel parçası öğenin birincil image_b64'üne düşer (kazıma/eski tek-görsel uyumu).
  // Bayrak x_coklu_gorsel='0' -> part.b64 yok sayılır (eski davranış: yalnız birincil görsel).
  // Dönen: [{k:parçaIndeksi, b64, mime}] — b64 boş olabilir (henüz doldurulmamış kutu).
  function birimGorselleri(item){
    var out=[], usedPrimary=false, pc=(item&&item.parcalar)||[], k, hasGorselPart=false;
    var coklu=true; try{ coklu=(localStorage.getItem('x_coklu_gorsel')!=='0'); }catch(e){}
    // Birincil görsel bir parçaya PİNLİ ise (part.b64===image_b64) fallback'i TEKRAR uygulama (edGorselHarita ikizi).
    if(coklu && item && item.image_b64){ for(k=0;k<pc.length;k++){ if(pc[k] && pc[k].tur==='gorsel' && pc[k].b64===item.image_b64){ usedPrimary=true; break; } } }
    for(k=0;k<pc.length;k++){ if(!pc[k] || pc[k].tur!=='gorsel') continue; hasGorselPart=true;
      var b64=(coklu && pc[k].b64)?pc[k].b64:'', mime=(coklu && pc[k].mime)?pc[k].mime:'';
      if(!b64 && !usedPrimary && item.image_b64){ b64=item.image_b64; mime=item.image_mime||'image/jpeg'; usedPrimary=true; }
      out.push({k:k, b64:b64, mime:mime||'image/jpeg', align:(pc[k].align||'')});   // [GÖRSEL HİZA] parça-bazlı hizalama
    }
    // Parçasız (eski/doğrudan) öğe: 'gorsel' parçası yoksa birincil görsel k=-1 birimi (else dalı için).
    if(!hasGorselPart && item && item.image_b64){ out.push({k:-1, b64:item.image_b64, mime:item.image_mime||'image/jpeg', align:''}); }
    return out;
  }

  // [BAŞLIK OVERRIDE] Her başlık (platform h1 / içerik h2) tekil olarak biçimlenebilir: item.h1_ov / item.h2_ov
  // = yalnız override edilen özellikleri taşıyan nesne {font,size,color,bold,italic,underline,align,word}.
  // Efektif biçim = rol varsayılanı (b1/b global stil) ÜZERİNE override. Bayrak x_h_ov='0' -> override YOK
  // (başlık DAİMA rol varsayılanı; eski davranış birebir).
  function hOvAcik(){ try{ return localStorage.getItem('x_h_ov')!=='0'; }catch(e){ return true; } }
  // [WORD DÜZEYİ] Geçerli Word stilleri. Genel "Stil" ayarı bunlardan biriyse O kullanılır; DEĞİLSE ('oto'/
  // boş = OTOMATİK) role göre otonom varsayılan: platform->Başlık 1, içerik->Başlık 2. Tekil override: ov.word.
  var WORD_GECERLI={Normal:1,Heading1:1,Heading2:1,Heading3:1,Heading4:1};

  async function generateBlob(opts, providedItems){
    var items;
    if (providedItems) {
      // Word Duzenle (client-side, v3.99): ogeler DISARIDAN gelir (mammoth ile ayristirilmis,
      // image_b64 gomulu). Havuz fetch'i + XLocalImages enjeksiyonu ATLANIR. Grup+render AYNI.
      items = providedItems;
    } else {
      var res = await fetch('/api/pool/data');
      var data = await res.json();
      items = (data && data.items) || [];

      // Faz #1-A: Yerel modda goruntuler sunucuda YOK (image_b64 bos gelir);
      // tarayicidaki IndexedDB'den link'e gore enjekte et.
      try {
        if (window.XLocalImages && window.XLocalImages.isEnabled()) {
          // IndexedDB->_cache yuklemesi bitene kadar bekle (taze panel yenilemesinde goruntusuz .docx olmasin).
          if (window.XLocalImages.whenReady) { try { await window.XLocalImages.whenReady(); } catch(e){} }
          for (var _i=0; _i<items.length; _i++){
            var _lk = items[_i].link || '';
            if (window.XLocalImages.hasImage(_lk)) {
              items[_i].image_b64 = window.XLocalImages.getBase64(_lk);
              items[_i].image_mime = window.XLocalImages.getMime(_lk);
            }
          }
        }
      } catch(e){}
      // [AYIR / KÜME TAŞIMA KALICILIĞI] group_override GRUPLAMAYI plan ANINDA belirler; overlay'de saklanır
      // ama sunucu havuzunda YOKTUR. Reopen'da ham havuz çekilince "kendi başlığına ayır"/küme taşıma
      // kaybolurdu (restore plan SONRASI item'a yazdığı için geç kalır). Çözüm: plan ÖNCESİ overlay'den enjekte.
      try {
        var _ovB = (window.__xEditorOverlay && window.__xEditorOverlay.byLink) || {};
        var _nk = (window.XLocalImages && window.XLocalImages.normLink) ? window.XLocalImages.normLink : function(x){ return String(x||''); };
        for (var _gi=0; _gi<items.length; _gi++){
          var _oe = _ovB[ _nk(items[_gi].link||'') ];
          if (_oe){
            if (_oe.grup != null) items[_gi].group_override = _oe.grup;
            if (_oe.h2 != null) items[_gi].h2_override = _oe.h2;   // başlık (açık boş '' dahil) -> plan derivation'a aynen gider (ayır boş başlık + düzenlenen başlık docx'e yansır)
          }
        }
      } catch(e){}
    }

    // [SADECE-LINK HAVUZ] lr:true havuz ögeleri RAPORUN ASIL KAYNAĞIDIR ama per-öge KART/blok olarak ÇİZİLMEZ:
    // bölüm kartları __xManualClusters'tan (havuzdan türetilmiş; xLinkRaporKumeKur) gelir. Burada gruplamadan
    // DÜŞÜR ki çift çizim olmasın. Legacy manualCluster raporları lr taşımaz -> etkilenmez. __birimler
    // sağlandığında (editör/docx) grup zaten 963'te eziliyor -> bu filtre yalnız planGetir/ham-havuz yolunu etkiler.
    try { items = (items || []).filter(function(it){ return !(it && it.lr); }); } catch(e){}

    // [bitişik-dizi gruplama]: Manuel bölüm VARSA (belge-oluşturucu modu) otomatik hesap gruplaması
    // ARDIŞIK diziye iner -> aynı hesabın havuzda yan yana içerikleri birleşir, araya manuel/başka
    // hesap girince grup O NOKTADA bölünür (A1, manuel, A2 mümkün). ELLE taşıma (group_override) ve
    // saf tarama (manuel yok) HER ZAMAN tam-birleşir (eski davranış birebir).
    var _hasManual=false; for(var _hm=0;_hm<items.length;_hm++){ if(items[_hm] && xIsManualLink(items[_hm].link||'')){ _hasManual=true; break; } }
    // [bitişik-dizi: OTO group_override dahil] Bayrak (geri alınabilir): manuel VARKEN otomatik @handle
    // group_override'lı öğeler de ardışık-diziye girsin (araya manuel koyunca hesap O NOKTADA bölünür).
    // '0' -> eski davranış (herhangi group_override her zaman tam birleşir). ELLE taşıma ('mc-'/run-key)
    // bu bayraktan BAĞIMSIZ her zaman tam birleşir.
    var _manualSplitsAuto=true; try{ _manualSplitsAuto = (localStorage.getItem('x_manual_splits_auto')!=='0'); }catch(e){}
    // [RAFTAN BAŞLIKSIZ SABİT] Raftan FARKLI hesaba ait öğe, mevcut bir hesabın bloğunun ORTASINA bırakılınca
    // drop handler group_override'a sentinel ('\u0002pin') yazar -> burada MANUEL gibi davranır: ardışık-diziyi
    // açar (_hasManual=true -> host hesap O NOKTADA bölünür) + öğe BAŞLIKSIZ standalone olarak bırakıldığı
    // konumda kalır (A1, pin-öğe, A2). Bayrak x_pin_basliksiz='0' -> kapalı: sentinel yok sayılır, öğe kendi
    // hesabında normal gruplanır (eski davranış birebir). Kalıcılık group_override (grup) overlay'inden GELİR
    // (ek serileştirme yok).
    var _PINSEN='\u0002pin';
    var _pinBasOn=true; try{ _pinBasOn=(localStorage.getItem('x_pin_basliksiz')!=='0'); }catch(e){}
    // [CAPTURE TÜR GRUP] Görsel/ekran-görüntülü profil raporunda eklentinin yazdığı group_override='gxtip:<tip>'
    // tür gruplarını (RT/Gönderiler/Yorumlar + Başlık 1) UYGULA/UYGULAMA. Kullanıcı kararı (30 Ara): capture'da
    // KAPALI -> öğeler KENDİ HESABINDA gruplanır (tür ayrımı+H1 YOK). Link-only raporu AYRI yoldan
    // (xLinkRaporKumeKur, x_profil_tipgrup -> __birimler) gruplanır -> ETKİLENMEZ (gxtip kullanmaz; @handle grup).
    // Bayrak x_capture_tipgrup='1' -> aç (eski tür-gruplu davranış).
    var _captureTipOn=false; try{ _captureTipOn=(localStorage.getItem('x_capture_tipgrup')==='1'); }catch(e){}
    if(_pinBasOn && !_hasManual){ for(var _ps=0;_ps<items.length;_ps++){ if(items[_ps] && String(items[_ps].group_override||'')===_PINSEN){ _hasManual=true; break; } } }
    var groups={}, order=[], idx, _prevAutoUser=null, _runFirst='';
    // [WEBSHOT TEK-LİNK] __linkGizle'i her planda SIFIRLA (yalnız webshot grubunun son-olmayan üyesinde true olacak).
    // Öğe webshot grubundan çıkarsa bayat true kalmasın; standalone/sosyal öğeler linklerini korur.
    try{ for(var _lz=0;_lz<items.length;_lz++){ if(items[_lz]) items[_lz].__linkGizle=false; } }catch(e){}
    for(idx=0; idx<items.length; idx++){
      var item=items[idx];
      var link=item.link||'';
      // [RAFTAN BAŞLIKSIZ SABİT] sentinel'li öğe: bırakıldığı konuma BAŞLIKSIZ standalone otur (standalone
      // _prevAutoUser'ı sıfırlar -> host hesap O NOKTADA bölünür). entryPlatform/emit için __pinbas işaretle.
      if(_pinBasOn && String(item.group_override||'')===_PINSEN){ item.__native=''; item.__pinbas=true; order.push(['standalone', item]); _prevAutoUser=null; continue; }
      // v3.75: group_override EN YUKSEK oncelik — sunucudaki pool_group_key'in IKIZI.
      // RT'li tweet "Rapora Ekle" ile RT YAPANIN altinda gruplanir (widget socialContext'ten
      // @kullanici gonderir). Word TARAYICIDA uretildigi icin Baslik 2 gruplamasini belirleyen
      // yer BURASI; yalniz Python'u degistirmek yetmez (FB/TT/YT yorumlarindaki uyari).
      var _goSrc=(item.group_override||'')+''; if(_goSrc===_PINSEN) _goSrc='';   // [RAFTAN BAŞLIKSIZ] bayrak kapalıyken sentinel'i yok say (öğe kendi hesabında normal gruplanır)
      if(!_captureTipOn && _goSrc.trim().toLowerCase().indexOf('gxtip:')===0) _goSrc='';   // [CAPTURE TÜR GRUP KAPALI] gxtip:<tip> yok say -> öğe KENDİ HESABINDA gruplanır (tür ayrımı+H1 yok); link raporu @handle kullanır, etkilenmez
      var _go = _goSrc.trim().replace(/^@+/, '').toLowerCase();
      // #2: YERLI küme anahtarı (group_override YOK sayılarak) -> başlık türetmesi, kümeye elle
      // TAŞINAN yabancı öğenin başlığını kullanmasın (sadece yerli üyeler başlığı belirler).
      var _native = tweetKullaniciAdiOku(link);
      if(!_native && link && link.toLowerCase().indexOf('instagram.com')!==-1){
        var t0=(item.title||'').trim();
        _native = t0 ? t0.toLowerCase() : '@instagram_user';
      }
      // Faz FB-1: sunucudaki pool_group_key ile AYNI kural. IKISINI BIRDEN degistir.
      if(!_native && link && window.XPlat && XPlat.platform(link)==='fb'){
        var slug = XPlat.fbPageSlug(link);
        if(slug){ _native = 'fb:' + slug; }
        else {
          var tf=(item.title||'').trim();
          _native = (tf && !XPlat.isGenericTitle(tf)) ? ('fb:' + tf.toLowerCase()) : 'fb:@facebook_user';
        }
      }
      // Faz TT-1: sunucudaki pool_group_key 'tt:' dalinin IKIZI.
      // BU DAL FAZ 1'DE ATLANDI -> username null kaliyor -> her gonderi 'standalone'
      // oluyor ve KENDI Baslik 2'sini aliyordu. Kullanici bildirdi: "ayni kullanicinin
      // bircok TikTok linkini verdim, her ss icin ayri baslik yapti."
      // Word TARAYICIDA uretiliyor -> Baslik 2 gruplamasini belirleyen yer BURASI;
      // sunucudaki pool_group_key'i duzeltmek TEK BASINA yetmiyor. (Ustteki FB yorumu
      // "IKISINI BIRDEN degistir" diye uyariyordu; tam o tuzaga dustum.)
      if(!_native && link && window.XPlat && XPlat.platform(link)==='tt'){
        var ttSlug = XPlat.ttUsername(link);
        if(ttSlug){ _native = 'tt:' + ttSlug; }
        else {
          // Kisa link (vm./vt./t/) -> URL'de isim YOK; gercek ad yakalamadan gelir.
          var tt2=(item.title||'').trim();
          _native = (tt2 && !XPlat.isGenericTitle(tt2)) ? ('tt:' + tt2.toLowerCase()) : 'tt:@tiktok_user';
        }
      }
      // Faz YT-1: sunucudaki pool_group_key 'yt:' dalinin IKIZI.
      // (TikTok'ta bu ikizi ATLAMISTIM -> Word'de her gonderi AYRI Baslik 2 almisti.
      //  Ayni hatayi tekrarlamamak icin bu sefer AYNI commit'te.)
      if(!_native && link && window.XPlat && XPlat.platform(link)==='yt'){
        var ytK = XPlat.ytChannel(link);
        if(ytK){ _native = 'yt:' + ytK; }
        else {
          // watch?v= / shorts / post -> kanal URL'de YOK; gercek ad yakalamadan gelir.
          var yt2=(item.title||'').trim();
          _native = (yt2 && !XPlat.isGenericTitle(yt2)) ? ('yt:' + yt2.toLowerCase()) : 'yt:@youtube_user';
        }
      }
      item.__native = _native || '';     // başlık türetmesi için yerli anahtar
      var username = _go ? _go : _native;
      if(username){
        var gkey;
        // ELLE grup anahtarı mı? 'mc-' = "kendi başlığı/ayır" + küme-birleştir; '\u0001' = run-key'e taşıma.
        // Bunları kullanıcı BİLEREK grupladı -> _hasManual olsa da HER ZAMAN tam birleş. OTO @handle
        // group_override (Word Düzenle başlığı / RT yapan / kayıttan geri yüklenen) ELLE DEĞİL -> manuel
        // varken ardışık-diziye girer ki araya konan manuel bölüm hesabı O NOKTADA bölebilsin. (KÖK NEDEN:
        // eski "if(_go) her zaman tam birleş" dalı, group_override'lı A1/A2 arasına manuel giremiyordu.)
        var _goElle = _go && (_go.indexOf('mc-')===0 || _go.indexOf('\u0001')!==-1);
        if(_go && (_goElle || !_manualSplitsAuto || !_hasManual)){ gkey=username; _prevAutoUser=null; }   // ELLE grup / bayrak-kapalı / manuel-yok -> tam birleş (eski)
        else if(_hasManual){                                          // belge modu: ardışık-dizi (OTO group_override DAHİL araya manuel girince böl)
          if(username!==_prevAutoUser){ _runFirst = link || ('oge'+idx); }   // yeni run -> ilk öğenin linki (KARARLI: planlar arası aynı -> menüden taşıma yapışır)
          gkey='\u0001run\u0001'+username+'\u0001'+_runFirst;
          _prevAutoUser=username;
        } else { gkey=username; _prevAutoUser=username; }             // saf tarama -> tam birleş (eski)
        if(!groups[gkey]){ groups[gkey]={items:[]}; order.push(['group',gkey]); }
        groups[gkey].items.push(item);
      } else {
        order.push(['standalone', item]);
        _prevAutoUser=null;                                           // standalone (manuel dahil) ardışık diziyi kırar
      }
    }

    var rels=[], media=[], ridCounter=0, docPrId=1;
    // [PDF MOTORU] A4'ten UZUN PDF sayfa gorselini N yatay banda dilimle (her bant ayri Word sayfasi -> tasmaz). -> [jpeg b64,..]
    function _pdfSayfaDilimle(b64, mime, bands){
      return new Promise(function(res){ try{
        var im=new Image();
        im.onload=function(){ try{
          var W=im.naturalWidth||im.width, H=im.naturalHeight||im.height, bh=Math.floor(H/bands), out=[];
          for(var i=0;i<bands;i++){ var y0=i*bh, hh=(i===bands-1)?(H-y0):bh; if(hh<1) continue;
            var c=document.createElement('canvas'); c.width=W; c.height=hh; var x=c.getContext('2d'); x.fillStyle='#ffffff'; x.fillRect(0,0,W,hh);
            x.drawImage(im, 0,y0,W,hh, 0,0,W,hh); out.push(c.toDataURL('image/jpeg',0.9).split(',')[1]); }
          res(out);
        }catch(e){ res(null); } };
        im.onerror=function(){ res(null); };
        im.src='data:'+(mime||'image/jpeg')+';base64,'+b64;
      }catch(e){ res(null); } });
    }
    function addImageRaw(b64, mime){
      if(!b64) return null;
      mime=mime||'image/jpeg';
      var ext=(mime.indexOf('png')!==-1)?'png':'jpeg';
      var name='image'+(media.length+1)+'.'+ext;
      media.push({name:'word/media/'+name, data:b64ToBytes(b64)});
      ridCounter++; var rid='rIdImg'+ridCounter;
      rels.push({id:rid, type:'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', target:'media/'+name});
      return rid;
    }
    function addImage(item){ return item ? addImageRaw(item.image_b64, item.image_mime) : null; }
    function addHyperlink(url){
      ridCounter++; var rid='rIdLnk'+ridCounter;
      rels.push({id:rid, type:'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', target:url, mode:'External'});
      return rid;
    }

    var bColor=(opts.b_color||'#000000').replace('#','');
    var lColor=(opts.l_color||'#1DA1F2').replace('#','');
    var bSz=(parseInt(opts.b_size,10)||14)*2;
    var lSz=(parseInt(opts.l_size,10)||10)*2;
    var b1Color=(opts.b1_color||'#000000').replace('#','');
    var b1Sz=(parseInt(opts.b1_size,10)||18)*2;
    var b1Font=opts.b1_font||opts.b_font||'Arial';
    // Faz 2: Eklenen Metin stili + hizalama. Metin rengi/boyutu/fontu (bColor/bSz deseni).
    var mColor=(opts.m_color||'#000000').replace('#','');
    var mSz=(parseInt(opts.m_size,10)||11)*2;
    var mFont=opts.m_font||opts.b_font||'Calibri';
    // Hizalama (w:jc): stil ayarindaki *_align -> docx. Varsayilan 'left' = Word varsayilani ->
    // eski cikti BIREBIR ayni (jc eklenmemis gibi render edilir). Gecerli: left/center/right/both.
    function jc(align){
      var a=(align||'left'); if(a!=='center'&&a!=='right'&&a!=='both') a='left';
      return '<w:jc w:val="'+a+'"/>';
    }

    // [SATIR ARALIĞI] METİN paragraflarına (başlık/metin/link) uygulanacak w:line attribute'u. GÖRSEL HARİÇ:
    // lineRule="auto" bir görsel paragrafını 1,5 katına ŞİŞİRİR -> görsel altında kocaman boşluk/sayfa taşması (regresyon).
    // Genel ayar opts.m_line (varsayılan 1,5). 1,0'da boş (eski birebir). Bayrak x_satir_aralik='0' -> kapalı.
    function _satirLineAttr(){
      var on=true; try{ on=(localStorage.getItem('x_satir_aralik')!=='0'); }catch(_){}
      var mult=on?(parseFloat(opts.m_line||'1.5')||1.5):1.0;
      return (mult && Math.abs(mult-1.0)>0.001)?(' w:line="'+Math.round(240*mult)+'" w:lineRule="auto"'):'';
    }
    // [BAŞLIK OVERRIDE] rol varsayılanı (b/b1) ÜZERİNE başlık-başına override (ov) birleştir. ov yoksa/bayrak
    // kapalıysa eski çıktı BİREBİR (rol global stili). ov alanları: font,size(pt),color(#hex),bold,italic,
    // underline,align,word(Heading1..4/Normal). keepNext: başlık sonraki paragrafla aynı sayfada kalır.
    function headingXml(text, ov){
      ov = (hOvAcik() && ov) ? ov : {};
      var font=ov.font||opts.b_font;
      var color=(ov.color?String(ov.color).replace('#',''):bColor);
      var sz=(ov.size!=null?(parseInt(ov.size,10)||14)*2:bSz);
      var bold=(ov.bold!=null?ov.bold:opts.b_bold), ital=(ov.italic!=null?ov.italic:opts.b_italic), und=(ov.underline!=null?ov.underline:opts.b_underline), strk=(ov.strike!=null?ov.strike:opts.b_strike);
      var align=ov.align||opts.b_align;
      var word=WORD_GECERLI[ov.word]?ov.word:(WORD_GECERLI[opts.b_wordstyle]?opts.b_wordstyle:'Heading2');   // tekil override -> genel Stil -> OTOMATİK (Başlık 2)
      var rPr='<w:rFonts w:ascii="'+xmlEsc(font)+'" w:hAnsi="'+xmlEsc(font)+'"/>';
      if(bold) rPr+='<w:b/>';
      if(ital) rPr+='<w:i/>';
      if(und) rPr+='<w:u w:val="single"/>';
      if(strk) rPr+='<w:strike/>';
      rPr+='<w:color w:val="'+color+'"/><w:sz w:val="'+sz+'"/><w:szCs w:val="'+sz+'"/>';
      // [BAŞLIK–PARAGRAF] başlık ile altındaki paragraf arası boşluk = b_after (pt -> twip ×20). Varsayılan 6pt=120 (eski birebir).
      var _bAfterPt=parseInt(opts.b_after,10); if(isNaN(_bAfterPt)||_bAfterPt<0) _bAfterPt=6;
      return '<w:p><w:pPr><w:pStyle w:val="'+word+'"/><w:keepNext/><w:keepLines/>'+jc(align)+'<w:spacing w:after="'+(_bAfterPt*20)+'"'+_satirLineAttr()+'/></w:pPr><w:r><w:rPr>'+rPr+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(text)+'</w:t></w:r></w:p>';
    }
    function heading1Xml(text, ov){
      ov = (hOvAcik() && ov) ? ov : {};
      var font=ov.font||b1Font;
      var color=(ov.color?String(ov.color).replace('#',''):b1Color);
      var sz=(ov.size!=null?(parseInt(ov.size,10)||18)*2:b1Sz);
      var bold=(ov.bold!=null?ov.bold:opts.b1_bold), ital=(ov.italic!=null?ov.italic:opts.b1_italic), und=(ov.underline!=null?ov.underline:opts.b1_underline), strk=(ov.strike!=null?ov.strike:opts.b1_strike);
      var align=ov.align||opts.b1_align;
      var word=WORD_GECERLI[ov.word]?ov.word:(WORD_GECERLI[opts.b1_wordstyle]?opts.b1_wordstyle:'Heading1');   // tekil override -> genel Stil -> OTOMATİK (Başlık 1)
      var rPr='<w:rFonts w:ascii="'+xmlEsc(font)+'" w:hAnsi="'+xmlEsc(font)+'"/>';
      if(bold) rPr+='<w:b/>';
      if(ital) rPr+='<w:i/>';
      if(und) rPr+='<w:u w:val="single"/>';
      if(strk) rPr+='<w:strike/>';
      rPr+='<w:color w:val="'+color+'"/><w:sz w:val="'+sz+'"/><w:szCs w:val="'+sz+'"/>';
      return '<w:p><w:pPr><w:pStyle w:val="'+word+'"/>'+jc(align)+'<w:spacing w:before="240" w:after="120"'+_satirLineAttr()+'/></w:pPr><w:r><w:rPr>'+rPr+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(text)+'</w:t></w:r></w:p>';
    }
    // Olcuyu ARTIK SECMIYOR, verileni cizer. Boyut karari sayfa planlamasinda
    // (xSayfalaVeBoyutla) verilir cunku ortak genislik "ayni sayfada kim var"a bagli.
    function imageXmlRaw(b64, mime, wIn, hIn, align, keepN, bord, pbBefore){
      var rid=addImageRaw(b64, mime);
      if(!rid) return '';
      return _imageXmlFromRid(rid, wIn, hIn, align, keepN, bord, pbBefore);
    }
    // [ÇİZİM 9A] Çizim vektörlerini Word DrawingML GRUBU (wpg:wgp) -> her şekil/metin/elips AYRI NESNE (Word'de düzenlenebilir). Kalem=pic (hibrit).
    function _ckEscXml(s){ return (''+(s==null?'':s)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function _ckWordGrupXml(er, groupWin, pbBefore, beforeTwip){
      // Her şekil AYRI floating anchor (wp:anchor) olarak çıkar -> Word her birini BAĞIMSIZ nesne sayar
      // (eski: tek wpg:wgp grubu = tek seçilebilir nesne). Bayrak x_ck_word_pershape.
      if(!er || !er.prims) return '';
      var _perShape = true;
      try{ if(localStorage.getItem('x_ck_word_pershape')==='0') _perShape=false; }catch(e){}
      var GW=Math.round(groupWin*914400), GH=Math.round(GW/(er.aspect||0.7));
      function EX(f){ return Math.round(f*GW); } function EY(f){ return Math.round(f*GH); }
      var id=docPrId;
      var WPS='http://schemas.microsoft.com/office/word/2010/wordprocessingShape';
      var PIC='http://schemas.openxmlformats.org/drawingml/2006/picture';
      // Her nesneyi KENDİ frame'i ile saran anchor; konum: yatay=margin'e göre, dikey=paragrafa göre.
      // Böylece şekiller içerik (margin) alanına yerleşir, paragraf GH kadar yükseklik ayırır.
      function anc(nm, X, Y, W, H, uri, inner){
        X=Math.max(0,Math.round(X)); Y=Math.max(0,Math.round(Y)); W=Math.max(1,Math.round(W)); H=Math.max(1,Math.round(H));
        return '<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="'+(5000+id)+'" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">'
          +'<wp:simplePos x="0" y="0"/>'
          +'<wp:positionH relativeFrom="margin"><wp:posOffset>'+X+'</wp:posOffset></wp:positionH>'
          +'<wp:positionV relativeFrom="paragraph"><wp:posOffset>'+Y+'</wp:posOffset></wp:positionV>'
          +'<wp:extent cx="'+W+'" cy="'+H+'"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/>'
          +'<wp:docPr id="'+id+'" name="'+nm+id+'"/><wp:cNvGraphicFramePr/>'
          +'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="'+uri+'">'
          +inner+'</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>';
      }
      var runs='', kids='';
      function _ckWordLn(p){   // [ÇİZGİ STİLİ] <a:ln> içeriği: prstDash (kesikli/noktalı) + yok=noFill(çizgisiz)
        var st=p.stil||'duz';
        if(st==='yok') return '<a:ln><a:noFill/></a:ln>';
        var dash=(st==='kesikli')?'<a:prstDash val="dash"/>':(st==='kesikliDar')?'<a:prstDash val="sysDash"/>':(st==='noktali')?'<a:prstDash val="sysDot"/>':'';
        return '<a:ln w="'+Math.max(3175,EX(p.kal))+'"><a:solidFill><a:srgbClr val="'+p.renk+'"/></a:solidFill>'+dash+(p.ok?'<a:tailEnd type="triangle" w="med" len="med"/>':'')+'</a:ln>';
      }
      function _ckWordDolgu(p){   // [DOLGU] şekil iç dolgusu: solidFill (+alpha opaklık) | noFill(dolgusuz)
        if(!p.dolgu) return '<a:noFill/>';
        var a=(p.dolguA==null?1:p.dolguA), al=(a<1)?('<a:alpha val="'+Math.round(a*100000)+'"/>'):'';
        return '<a:solidFill><a:srgbClr val="'+p.dolgu+'">'+al+'</a:srgbClr></a:solidFill>';
      }
      er.prims.forEach(function(p){ id++;
        var inner='', nm='', aX=0, aY=0, aW=0, aH=0, uri=WPS;
        if(p.t==='rect' || p.t==='ellipse'){
          var W=Math.max(1,EX(p.w)), H=Math.max(1,EY(p.h));
          var _rotS=p.aci?(' rot="'+Math.round((((p.aci%360)+360)%360)*60000)+'"'):'';   // [DÖNDÜR] serbest açı -> DrawingML rot (merkez etrafında)
          inner='<wps:wsp><wps:cNvPr id="'+id+'" name="s'+id+'"/><wps:cNvSpPr/><wps:spPr>'
            +'<a:xfrm'+_rotS+'><a:off x="0" y="0"/><a:ext cx="'+W+'" cy="'+H+'"/></a:xfrm>'
            +'<a:prstGeom prst="'+(p.t==='ellipse'?'ellipse':'rect')+'"><a:avLst/></a:prstGeom>'+_ckWordDolgu(p)
            +_ckWordLn(p)+'</wps:spPr><wps:bodyPr/></wps:wsp>';
          nm='s'; aX=EX(p.x); aY=EY(p.y); aW=W; aH=H; uri=WPS;
        } else if(p.t==='line'){
          var x1=EX(p.x1),y1=EY(p.y1),x2=EX(p.x2),y2=EY(p.y2);
          var bx=Math.min(x1,x2),by=Math.min(y1,y2),bw=Math.max(1,Math.abs(x2-x1)),bh=Math.max(1,Math.abs(y2-y1));
          inner='<wps:wsp><wps:cNvPr id="'+id+'" name="ok'+id+'"/><wps:cNvSpPr/><wps:spPr>'
            +'<a:xfrm><a:off x="0" y="0"/><a:ext cx="'+bw+'" cy="'+bh+'"/></a:xfrm>'
            +'<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="'+bw+'" b="'+bh+'"/>'
            +'<a:pathLst><a:path w="'+bw+'" h="'+bh+'"><a:moveTo><a:pt x="'+(x1-bx)+'" y="'+(y1-by)+'"/></a:moveTo><a:lnTo><a:pt x="'+(x2-bx)+'" y="'+(y2-by)+'"/></a:lnTo></a:path></a:pathLst></a:custGeom>'
            +'<a:noFill/>'+_ckWordLn(p)+'</wps:spPr><wps:bodyPr/></wps:wsp>';
          nm='ok'; aX=bx; aY=by; aW=bw; aH=bh; uri=WPS;
        } else if(p.t==='text'){
          var W, H, szHalf, _rotA='';
          if(p.rot){   // [YATAY] 90° döndürülmüş metin: doğal kutu (p.w*GH × p.h*GW) + MERKEZ konumlama + rot=90°
            W=Math.max(1,Math.round(p.w*GH)); H=Math.max(1,Math.round(p.h*GW));
            aX=Math.round((1-(p.y+p.h/2))*GW - W/2); aY=Math.round((p.x+p.w/2)*GH - H/2);
            szHalf=Math.max(2, Math.round(p.boyut*groupWin*72*2/(er.aspect||0.7)));   // yatay: font = *groupWin / portre-oran
          } else {
            W=Math.max(1,EX(p.w)); H=Math.max(1,EY(p.h));
            szHalf=Math.max(2, Math.round(p.boyut*groupWin*72*2));
            aX=EX(p.x); aY=EY(p.y);
          }
          var _tta=((((p.rot?90:0)+(p.aci||0))%360)+360)%360; _rotA=_tta?(' rot="'+Math.round(_tta*60000)+'"'):'';   // [DÖNDÜR] frame 90° (yatay) + serbest aci
          var arkaFill='<a:noFill/>';
          if(p.arka===1) arkaFill='<a:solidFill><a:srgbClr val="000000"><a:alpha val="38000"/></a:srgbClr></a:solidFill>';
          else if(p.arka===2) arkaFill='<a:solidFill><a:srgbClr val="000000"><a:alpha val="82000"/></a:srgbClr></a:solidFill>';
          inner='<wps:wsp><wps:cNvPr id="'+id+'" name="t'+id+'"/><wps:cNvSpPr txBox="1"/><wps:spPr>'
            +'<a:xfrm'+_rotA+'><a:off x="0" y="0"/><a:ext cx="'+W+'" cy="'+H+'"/></a:xfrm>'
            +'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'+arkaFill+'<a:ln><a:noFill/></a:ln></wps:spPr>'
            +'<wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>'
            +'<w:r><w:rPr>'+(p.kalin?'<w:b/>':'')+'<w:color w:val="'+p.renk+'"/><w:sz w:val="'+szHalf+'"/><w:szCs w:val="'+szHalf+'"/><w:rFonts w:ascii="'+_ckEscXml(p.font)+'" w:hAnsi="'+_ckEscXml(p.font)+'"/></w:rPr><w:t xml:space="preserve">'+_ckEscXml(p.metin)+'</w:t></w:r>'
            +'</w:p></w:txbxContent></wps:txbx><wps:bodyPr lIns="0" tIns="0" rIns="0" bIns="0" wrap="none" anchor="t"/></wps:wsp>';
          nm='t'; aW=W; aH=H; uri=WPS;
        } else if(p.t==='image' && p.b64){
          var rid=addImageRaw(p.b64, p.mime);
          if(rid){
            var W, H, _rotAi='';
            if(p.rot){ W=Math.max(1,Math.round(p.w*GH)); H=Math.max(1,Math.round(p.h*GW)); aX=Math.round((1-(p.y+p.h/2))*GW - W/2); aY=Math.round((p.x+p.w/2)*GH - H/2); }   // [YATAY] görsel 90° döner, merkez konum
            else { W=Math.max(1,EX(p.w)); H=Math.max(1,EY(p.h)); aX=EX(p.x); aY=EY(p.y); }
            var _tai=((((p.rot?90:0)+(p.aci||0))%360)+360)%360; _rotAi=_tai?(' rot="'+Math.round(_tai*60000)+'"'):'';   // [DÖNDÜR] frame 90° (yatay) + serbest aci
            inner='<pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="g'+id+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm'+_rotAi+'><a:off x="0" y="0"/><a:ext cx="'+W+'" cy="'+H+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>';
            nm='g'; aW=W; aH=H; uri=PIC;
          } else return;
        } else return;
        runs+=anc(nm, aX, aY, aW, aH, uri, inner);
        // Eski grup yolu (bayrak kapalı): aynı inner ama off=mutlak, grup içine.
        if(!_perShape){
          var inG=inner.replace('<a:off x="0" y="0"/>','<a:off x="'+aX+'" y="'+aY+'"/>');
          kids+=inG;
        }
      });
      if(er.penImg && er.penBox){ id++; var prid=addImageRaw(er.penImg,'image/png'), pb=er.penBox;
        if(prid){
          var W, H, aX, aY, _rotAp='';
          if(er.penRot){ W=Math.max(1,Math.round(pb.w*GH)); H=Math.max(1,Math.round(pb.h*GW)); aX=Math.round((1-(pb.y+pb.h/2))*GW - W/2); aY=Math.round((pb.x+pb.w/2)*GH - H/2); _rotAp=' rot="5400000"'; }   // [YATAY] kalem rasteri 90° döner
          else { W=Math.max(1,EX(pb.w)); H=Math.max(1,EY(pb.h)); aX=EX(pb.x); aY=EY(pb.y); }
          var inner='<pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="kalem'+id+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+prid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm'+_rotAp+'><a:off x="0" y="0"/><a:ext cx="'+W+'" cy="'+H+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>';
          runs+=anc('kalem', aX, aY, W, H, PIC, inner);
          if(!_perShape) kids+=inner.replace('<a:off x="0" y="0"/>','<a:off x="'+aX+'" y="'+aY+'"/>');
        }
      }
      docPrId=id+1;
      var _pbb=pbBefore?'<w:pageBreakBefore/>':'';
      if(_perShape){
        // Paragraf GH kadar yükseklik ayırsın (exact satır) ki floating şekiller için yer kalsın,
        // sonraki içerik çizimin üstüne binmesin.
        var _lineTw=Math.max(240, Math.round(GH/914400*1440));
        return '<w:p><w:pPr>'+_pbb+'<w:spacing w:before="'+(beforeTwip||0)+'" w:after="120" w:line="'+_lineTw+'" w:lineRule="exact"/></w:pPr>'+runs+'</w:p>';
      }
      // Bayrak kapalı: eski tek-grup yolu (geri dönük).
      var gid=docPrId++;
      var _bf=beforeTwip?('<w:spacing w:before="'+beforeTwip+'" w:after="120"/>'):'<w:spacing w:after="120"/>';
      return '<w:p><w:pPr>'+_pbb+'<w:jc w:val="center"/>'+_bf+'</w:pPr><w:r><w:drawing>'
        +'<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+GW+'" cy="'+GH+'"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="'+gid+'" name="Cizim'+gid+'"/><wp:cNvGraphicFramePr/>'
        +'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup">'
        +'<wpg:wgp><wpg:cNvGrpSpPr/><wpg:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+GW+'" cy="'+GH+'"/><a:chOff x="0" y="0"/><a:chExt cx="'+GW+'" cy="'+GH+'"/></a:xfrm></wpg:grpSpPr>'
        +kids+'</wpg:wgp></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
    }
    function imageXml(item, wIn, hIn, align, keepN){
      var rid=addImage(item);
      if(!rid) return '';
      return _imageXmlFromRid(rid, wIn, hIn, align, keepN);
    }
    // [GÖRSEL HİZA] efektif hizalama = parça override -> yoksa genel g_align -> yoksa left.
    // Bayrak x_gorsel_hiza='0' -> daima left (eski çıktı birebir). Görselde 'both' anlamsız -> jc coerce eder.
    function _gorselJc(align){
      var al=align||(opts.g_align||'left');
      try{ if(localStorage.getItem('x_gorsel_hiza')==='0') al='left'; }catch(_){}
      if(al==='both') al='left';
      return jc(al);
    }
    function _imageXmlFromRid(rid, wIn, hIn, align, keepN, bord, pbBefore){
      var cx=Math.round(wIn*EMU), cy=Math.round(hIn*EMU), id=docPrId++;
      // keepNext: gorsel kendi linkinden AYRI sayfaya dusmesin (sayfa sinirini Word belirliyor).
      // [KEEPNEXT FIX] görsel içeriğin SON parçasıysa (ör. link üstte -> görsel altta) keepNext EKLEME.
      // [ÇİZGİ GÖRSELE] görsel SON parça + grup-sonu ise ayraç çizgisini AYRI grupSonuXml paragrafı
      // yerine GÖRSELE göm -> link-üstte ile link-altta YAPISI/yüksekliği eşit kalır (ekstra paragraf
      // yüksekliği yok -> 2-görsel/sayfa bozulmaz). Link-altta değişmez (orada çizgi zaten linkte).
      var _kn=(keepN===false)?'':'<w:keepNext/>';
      var _pbb=pbBefore?'<w:pageBreakBefore/>':'';   // [ÇİZİM KAĞIDI] çizim kendi sayfasında başlar (tam sayfa)
      var _bd=bord?'<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="auto"/></w:pBdr>':'';
      // bordered görsel alt-boşluğu 360 = link-altta'nın bordered-link'i ile AYNI -> grup-sonu (son eleman)
      // boşluğu eşit, sayfa-sonunda çöpe giden pay eşit. [SAYFALAMA: son elemanın af'ı sayfa sonunda sayılmaz;
      // link-altta son=L(af360), link-üstte son=IMG(af360) -> eşit; iç boşluklar da 120/120 (bkz. link af=120).]
      var _aft=bord?360:120;
      return '<w:p><w:pPr>'+_pbb+_kn+_bd+_gorselJc(align)+'<w:spacing w:after="'+_aft+'"/></w:pPr><w:r><w:drawing>'
        + '<wp:inline distT="0" distB="0" distL="0" distR="0">'
        + '<wp:extent cx="'+cx+'" cy="'+cy+'"/>'
        + '<wp:effectExtent l="0" t="0" r="0" b="0"/>'
        + '<wp:docPr id="'+id+'" name="Picture '+id+'"/>'
        + '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
        + '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        + '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        + '<pic:nvPicPr><pic:cNvPr id="'+id+'" name="Picture '+id+'"/><pic:cNvPicPr/></pic:nvPicPr>'
        + '<pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
        + '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
        + '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
    }
    // [SAATE GÖRE] ts(ms) -> "26 Ara 2026 09:14" (Word öneki); tür etiketi _lsTurWord.
    function _lsFmtWord(ms){ try{ if(!ms) return ''; var d=new Date(ms); if(isNaN(d.getTime())) return ''; var A=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara']; var p=function(n){ return (n<10?'0':'')+n; }; return d.getDate()+' '+A[d.getMonth()]+' '+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes()); }catch(e){ return ''; } }
    function _lsTurWord(tip){ return ({ paylasim:'Gönderi', rt:'RT', yorum:'Yorum' })[tip]||''; }
    function _lsRzHexWord(tip){ return (tip==='yorum')?'8a6212':(tip==='rt')?'1f7a3d':'1a56c4'; }
    function linkXml(url, afterTwips, withBorder, keepN, prefix, rzLbl, rzTip){
      // [KEEPNEXT FIX] link içeriğin SON parçası DEĞİLSE (ör. link üstte -> ardından görsel gelir)
      // keepNext -> görsel linkinden kopup sonraki sayfaya kaçmaz (orphan başlık+link boşluğu biter).
      var pPr=((keepN===true)?'<w:keepNext/>':'')+jc(opts.l_align)+'<w:spacing w:after="'+afterTwips+'"'+_satirLineAttr()+'/>';
      if(withBorder) pPr+='<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="auto"/></w:pBdr>';
      var inner='';
      if(url){
        var rid=addHyperlink(url);
        var rPr='<w:color w:val="'+lColor+'"/><w:sz w:val="'+lSz+'"/><w:szCs w:val="'+lSz+'"/><w:rFonts w:ascii="'+xmlEsc(opts.l_font)+'" w:hAnsi="'+xmlEsc(opts.l_font)+'"/>';
        if(opts.l_bold) rPr+='<w:b/>';
        if(opts.l_italic) rPr+='<w:i/>';
        if(opts.l_underline) rPr+='<w:u w:val="single"/>';
        if(opts.l_strike) rPr+='<w:strike/>';
        var _hyper='<w:hyperlink r:id="'+rid+'"><w:r><w:rPr>'+rPr+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(url)+'</w:t></w:r></w:hyperlink>';
        if(prefix||rzLbl){
          // [SAATE GÖRE] SÜTUN hizası = sekme durakları: [gri tarih] \t [renkli tür] \t [link] -> TÜM linkler aynı x'te
          pPr+='<w:tabs><w:tab w:val="left" w:pos="2340"/><w:tab w:val="left" w:pos="3600"/></w:tabs>';
          var _szf='<w:sz w:val="'+lSz+'"/><w:szCs w:val="'+lSz+'"/><w:rFonts w:ascii="'+xmlEsc(opts.l_font)+'" w:hAnsi="'+xmlEsc(opts.l_font)+'"/>';
          var _dR=prefix?('<w:r><w:rPr><w:color w:val="667788"/>'+_szf+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(prefix)+'</w:t></w:r>'):'';
          var _tR=rzLbl?('<w:r><w:rPr><w:b/><w:color w:val="'+_lsRzHexWord(rzTip)+'"/>'+_szf+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(rzLbl)+'</w:t></w:r>'):'';
          inner=_dR+'<w:r><w:tab/></w:r>'+_tR+'<w:r><w:tab/></w:r>'+_hyper;
        } else { inner=_hyper; }
      }
      return '<w:p><w:pPr>'+pPr+'</w:pPr>'+inner+'</w:p>';
    }
    // Faz 2: Eklenen serbest metin paragrafi (görselin altına/üstüne). m_ stili + hizalama.
    // keepNext: metin kendinden onceki gorsele/baslaga bagli kalir. xmlEsc ZORUNLU.
    // Zengin metin: editör metin bloğu HTML (b/i/u/br) tutabilir -> satır-içi biçimli PARÇALARA ayır.
    // Düz metin (eski) -> tek parça. Her parçada temel m-stil + satır-içi (seçime özel) biçim birleşir.
    // [FAZ B] Satır-içi <span style>'tan font-family/color/font-size de toplanır (iç içe span'de iç olan kazanır).
    function _hex6(c){ c=String(c==null?'':c).trim(); var m;
      if(/^#[0-9a-f]{6}$/i.test(c)) return c.slice(1).toLowerCase();
      if(/^#[0-9a-f]{3}$/i.test(c)){ return (c[1]+c[1]+c[2]+c[2]+c[3]+c[3]).toLowerCase(); }
      if((m=c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i))){ function h(n){ n=Math.max(0,Math.min(255,parseInt(n,10)||0)).toString(16); return n.length<2?'0'+n:n; } return (h(m[1])+h(m[2])+h(m[3])).toLowerCase(); }
      return null;
    }
    function _font1(f){ f=String(f==null?'':f).split(',')[0].trim().replace(/^['"]|['"]$/g,'').trim(); return f||null; }
    function textRuns(html){
      var runs=[];
      try{
        var box=document.createElement('div'); box.innerHTML=String(html==null?'':html);
        (function walk(node, fmt){
          for(var c=node.firstChild;c;c=c.nextSibling){
            if(c.nodeType===3){ var t=c.nodeValue; if(t) runs.push({text:t,b:fmt.b,i:fmt.i,u:fmt.u,s:fmt.s,f:fmt.f,c:fmt.c,sz:fmt.sz,link:fmt.link}); }
            else if(c.nodeType===1){
              var tag=c.tagName.toLowerCase();
              if(tag==='br'){ runs.push({br:true}); continue; }
              var nf={b:fmt.b,i:fmt.i,u:fmt.u,s:fmt.s,f:fmt.f,c:fmt.c,sz:fmt.sz,link:fmt.link};
              if(tag==='a'){ var _ah=(c.getAttribute&&c.getAttribute('href'))||''; if(_ah) nf.link=_ah; }   // [SATIR-İÇİ LİNK]
              if(tag==='b'||tag==='strong') nf.b=true;
              if(tag==='i'||tag==='em') nf.i=true;
              if(tag==='u'||tag==='ins') nf.u=true;
              if(tag==='s'||tag==='strike'||tag==='del') nf.s=true;   // [ÜSTÜ ÇİZİLİ]
              var st=(c.getAttribute&&c.getAttribute('style'))||'', m;
              if(/font-weight\s*:\s*(bold|[6-9]00)/i.test(st)) nf.b=true;
              if(/font-style\s*:\s*italic/i.test(st)) nf.i=true;
              if(/text-decoration[^;"']*underline/i.test(st)) nf.u=true;
              if(/text-decoration[^;"']*line-through/i.test(st)) nf.s=true;   // [ÜSTÜ ÇİZİLİ]
              if((m=st.match(/font-family\s*:\s*([^;]+)/i))){ var f1=_font1(m[1]); if(f1) nf.f=f1; }
              if((m=st.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i))){ var c1=_hex6(m[1]); if(c1) nf.c=c1; }
              if((m=st.match(/font-size\s*:\s*([\d.]+)pt/i))){ var z=parseFloat(m[1]); if(z) nf.sz=Math.round(z*2); }
              walk(c, nf);
            }
          }
        })(box, {b:false,i:false,u:false,s:false,f:null,c:null,sz:null,link:null});
      }catch(e){ runs=[{text:String(html==null?'':html),b:false,i:false,u:false,s:false}]; }
      if(!runs.length) runs=[{text:'',b:false,i:false,u:false,s:false}];
      return runs;
    }
    function textXml(metin, keepN){
      // [SATIR ARALIGI] metin paragrafi: satir araligi (w:line) + oncesi/sonrasi bosluk. Varsayilan (1.0 + kapali) -> w:after=120 (eski birebir). Bayrak x_satir_aralik=0 -> eski.
      var _saOn=true; try{ _saOn=(localStorage.getItem('x_satir_aralik')!=='0'); }catch(_){}
      var _mMult=_saOn?(parseFloat(opts.m_line||'1.5')||1.5):1.0;
      var _mBefore=(_saOn && opts.m_space_before)?'200':null;
      var _mAfter=(_saOn && opts.m_space_after)?'240':'120';
      var _mLine=(_mMult && Math.abs(_mMult-1.0)>0.001)?(' w:line="'+Math.round(240*_mMult)+'" w:lineRule="auto"'):'';
      var _mSp='<w:spacing'+(_mBefore!=null?(' w:before="'+_mBefore+'"'):'')+' w:after="'+_mAfter+'"'+_mLine+'/>';
      // [SATIR-ICI LINK] link run gruplama + rPr kurma (eski textXml govdesi; yeniden kullanilabilir)
      function _bodyRuns(runs){
        var body='', _hlAcik=false, _hlUrl=null;
        function _hlKapat(){ if(_hlAcik){ body+='</w:hyperlink>'; _hlAcik=false; _hlUrl=null; } }
        for(var r=0;r<runs.length;r++){ var run=runs[r];
          if(run.br){ _hlKapat(); body+='<w:r><w:br/></w:r>'; continue; }
          if(run.text==null || run.text==='') continue;
          if(run.link){ if(!_hlAcik || _hlUrl!==run.link){ _hlKapat(); body+='<w:hyperlink r:id="'+addHyperlink(run.link)+'">'; _hlAcik=true; _hlUrl=run.link; } }
          else { _hlKapat(); }
          var rF=run.f||mFont, rC=run.c||(run.link?lColor:mColor), rSz=run.sz||mSz;
          var rPr='<w:rFonts w:ascii="'+xmlEsc(rF)+'" w:hAnsi="'+xmlEsc(rF)+'"/>';
          if(opts.m_bold || run.b) rPr+='<w:b/>';
          if(opts.m_italic || run.i) rPr+='<w:i/>';
          if(opts.m_underline || run.u || run.link) rPr+='<w:u w:val="single"/>';
          if(opts.m_strike || run.s) rPr+='<w:strike/>';
          rPr+='<w:color w:val="'+rC+'"/><w:sz w:val="'+rSz+'"/><w:szCs w:val="'+rSz+'"/>';
          body+='<w:r><w:rPr>'+rPr+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(run.text)+'</w:t></w:r>';
        }
        _hlKapat();
        return body;
      }
      function _bosBody(){ return '<w:r><w:rPr><w:rFonts w:ascii="'+xmlEsc(mFont)+'" w:hAnsi="'+xmlEsc(mFont)+'"/><w:color w:val="'+mColor+'"/><w:sz w:val="'+mSz+'"/><w:szCs w:val="'+mSz+'"/></w:rPr><w:t xml:space="preserve"></w:t></w:r>'; }
      function _para(body, kn, indAttr){ return '<w:p><w:pPr>'+((kn===false)?'':'<w:keepNext/>')+jc(opts.m_align)+(indAttr||'')+_mSp+'</w:pPr>'+body+'</w:p>'; }
      // [LISTE/GIRINTI] liste/girinti YOKSA eski tek-paragraf yol (regresyon-guvenli; cikti eski ile birebir)
      var _lstVar=false; try{ _lstVar=/<(ul|ol)[\s>]/i.test(String(metin||'')) || /margin-left/i.test(String(metin||'')); }catch(_){}
      if(!_lstVar){ var body0=_bodyRuns(textRuns(metin)); if(!body0) body0=_bosBody(); return _para(body0, keepN, ''); }
      // [LISTE/GIRINTI] liste/girinti VAR -> paragraf DIZISI. Her li kendi <w:p> (w:ind sol girinti) + isaret/numara DUZ METIN
      // (numbering.xml YOK -> daima gecerli docx; Word-ici duzenlemede yeniden-numaralanmaz). Girinti divi = w:ind.
      var box=document.createElement('div'); box.innerHTML=String(metin==null?'':metin);
      var out='', buf=[];
      function _flush(kn){ if(!buf.length) return; var tmp=document.createElement('div'); for(var i=0;i<buf.length;i++) tmp.appendChild(buf[i].cloneNode(true)); buf=[]; var hasT=((tmp.textContent||'').replace(/\s+/g,'')!=='')||tmp.querySelector('a'); if(!hasT) return; out+=_para(_bodyRuns(textRuns(tmp.innerHTML)), kn, ''); }
      function _mark(txt){ return '<w:r><w:rPr><w:rFonts w:ascii="'+xmlEsc(mFont)+'" w:hAnsi="'+xmlEsc(mFont)+'"/><w:color w:val="'+mColor+'"/><w:sz w:val="'+mSz+'"/><w:szCs w:val="'+mSz+'"/></w:rPr><w:t xml:space="preserve">'+xmlEsc(txt)+'</w:t></w:r>'; }
      function _walkList(listEl, level){
        var type=listEl.tagName.toLowerCase(), ord=0;
        for(var c=listEl.firstChild;c;c=c.nextSibling){ if(c.nodeType!==1) continue; var ct=c.tagName.toLowerCase();
          if(ct==='ul'||ct==='ol'){ _walkList(c, level+1); continue; }   // [GIRINTI] listenin DOGRUDAN icinde liste (Chrome indent <ul><ul>)
          if(ct!=='li') continue; ord++;
          var inlineBox=document.createElement('div'), subs=[];
          for(var cc=c.firstChild;cc;cc=cc.nextSibling){ var tn=(cc.nodeType===1?cc.tagName.toLowerCase():''); if(tn==='ul'||tn==='ol'){ subs.push(cc); } else { inlineBox.appendChild(cc.cloneNode(true)); } }
          var mk=(type==='ol')?(ord+'.  '):(String.fromCharCode(8226)+'  ');
          out+=_para(_mark(mk)+_bodyRuns(textRuns(inlineBox.innerHTML)), undefined, '<w:ind w:left="'+(360+level*360)+'"/>');
          for(var s=0;s<subs.length;s++) _walkList(subs[s], level+1);
        }
      }
      for(var node=box.firstChild;node;node=node.nextSibling){
        if(node.nodeType===1){ var t=node.tagName.toLowerCase();
          if(t==='ul'||t==='ol'){ _flush(false); _walkList(node, 0); continue; }
          if(t==='div' && /margin-left/i.test(node.getAttribute('style')||'')){ _flush(false); var px=0, mm=(node.getAttribute('style')||'').match(/margin-left\s*:\s*([\d.]+)px/i); if(mm) px=Math.round(parseFloat(mm[1])||0); var bd=_bodyRuns(textRuns(node.innerHTML))||_bosBody(); out+=_para(bd, undefined, '<w:ind w:left="'+Math.round(px*15)+'"/>'); continue; }
        }
        buf.push(node);
      }
      _flush(keepN);
      if(!out) out=_para(_bosBody(), keepN, '');
      return out;
    }
    // [ARA BAŞLIK] parça-içi başlık (tur:'baslik') -> Word: NORMAL paragraf (Başlık 2 stili DEĞİL) +
    // metin boyutu + KALIN baseline (editör .ed-abas CSS'iyle tutarlı) + kullanıcının SATIR-İÇİ biçimi
    // (italik/altçizgi/üstü-çizili/renk/boyut) KORUNUR.
    // ⚠4 Ara: ESKİDEN <w:pStyle Heading2> vardı -> Word'de "Başlık 2" olarak görünüyordu (kullanıcı istemedi;
    //   raporda İçindekiler/TOC yok, yani Heading2 semantik kazanç sağlamıyordu). pStyle KALDIRILDI.
    // textXml ile aynı textRuns motoru; fark: kalın her zaman açık + keepNext/keepLines (sayfalama; stil değil).
    function abasXml(metin){
      var runs=textRuns(metin), body='';
      for(var r=0;r<runs.length;r++){ var run=runs[r];
        if(run.br){ body+='<w:r><w:br/></w:r>'; continue; }
        if(run.text==null || run.text==='') continue;
        var rF=run.f||mFont, rC=run.c||mColor, rSz=run.sz||mSz;
        var rPr='<w:rFonts w:ascii="'+xmlEsc(rF)+'" w:hAnsi="'+xmlEsc(rF)+'"/>';
        rPr+='<w:b/>';                                   // ara başlık KALIN baseline (editörle tutarlı)
        if(run.i) rPr+='<w:i/>';                         // kullanıcı italik yaptıysa korunur
        if(run.u || run.link) rPr+='<w:u w:val="single"/>';
        if(run.s) rPr+='<w:strike/>';                    // üstü çizili korunur
        rPr+='<w:color w:val="'+rC+'"/><w:sz w:val="'+rSz+'"/><w:szCs w:val="'+rSz+'"/>';
        body+='<w:r><w:rPr>'+rPr+'</w:rPr><w:t xml:space="preserve">'+xmlEsc(run.text)+'</w:t></w:r>';
      }
      if(!body) return '';
      return '<w:p><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:after="120"/></w:pPr>'+body+'</w:p>';
    }
    // Faz 4b: grup-sonu ayraç çizgisi (parçalar modunda link'ten AYRI boş sınır paragrafı).
    // Eskiden link paragrafının alt-sınırıydı; parça sırası serbest olunca link en altta olmayabilir.
    function grupSonuXml(){
      return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="auto"/></w:pBdr><w:spacing w:after="360"/></w:pPr></w:p>';
    }

    // v3.75: RT'li ogenin linki SENTETIK ic anahtardir ("rt:{rt_yapan}:{tweet_id}") -> raporda
    // GOSTERILMEZ (kullanici karari: RT'de link koymaya gerek yok). Anahtar yalnizca gorsel
    // eslesmesi + dedup icin var; RT'nin kendine ait gercek bir URL'si zaten yok. entryPlatform
    // GERCEK item.link'i kullandigi icin ('rt:...' -> XPlat.platform -> 'x') X bolumu etkilenmez.
    function xIsManualLink(lk){ return !!lk && String(lk).toLowerCase().indexOf('xmanual://') === 0; }
    // [#1 PLATFORM BAŞLIĞI DÜZENLE] Platform adı başlığının (h1) kullanıcı düzenlemesi: ilk öğenin
    // h1_override'ı -> PLAT_LABEL yerine o metin basılır. Yalnız h1 ZATEN basılıyorsa (platform değişimi) geçerli.
    function ovH1(it){ return (it && it.h1_override!=null && String(it.h1_override).trim()!=='') ? String(it.h1_override) : null; }
    function xRaporLinkGoster(it){
      var lk = (it && it.link) || '';
      // [WEBSHOT] xmanual://ws-<uid>?u=<encode edilmis gercek URL> -> sayfanin GERCEK linki raporda GOSTERILIR.
      // (RT SS ve editor-manuel xmanual linklerinde '?u=' YOK -> eski davranis: link gosterilmez.)
      if (xIsManualLink(lk)) {
        var _qi = lk.indexOf('?u=');
        if (_qi !== -1) { try { var _u = decodeURIComponent(lk.slice(_qi + 3)); if (_u) return _u; } catch (e) {} }
        return '';
      }
      // rt: sentetik RT anahtari raporda GOSTERILMEZ.
      return (String(lk).indexOf('rt:') === 0) ? '' : lk;
    }

    // Platform tespiti: bir order girisinin (grup/standalone) platformu, ilk ogesinin linkinden.
    // Faz FB-1: kural artik UCLU ve XPlat'a (sunucudaki detect_platform ikizi) delege edilir.
    // Eskiden 'instagram.com degilse X' idi -> Facebook linki SESSIZCE X sayilirdi.
    var PLAT_LABEL = { x:'X (Twitter)', ig:'Instagram', fb:'Facebook', tt:'TikTok', yt:'YouTube', manual:'Manuel Bölümler' };
    function entryPlatform(entry){
      var it = (entry[0]==='group') ? groups[entry[1]].items[0] : entry[1];
      if(it && it.__pinbas) return 'manual';   // [RAFTAN BAŞLIKSIZ SABİT] pin'li öğe platform grubu oluşturmaz -> konumunda başlıksız kalır
      var lk = ((it && it.link)||'');
      if(window.XPlat) return XPlat.platform(lk);
      return (lk.toLowerCase().indexOf('instagram.com')!==-1) ? 'ig' : 'x';  // XPlat yoksa eski davranis
    }
    // Platformlarin ILK GORUNME sirasi (havuz sirasina gore).
    var platSeen={}, platOrder=[], _pi;
    for(_pi=0; _pi<order.length; _pi++){
      var _p=entryPlatform(order[_pi]);
      if(!platSeen[_p]){ platSeen[_p]=true; platOrder.push(_p); }
    }
    // Faz FB-1: ikili '&&' yerine "birden fazla platform var mi". Tek platformda
    // Baslik 1 BASILMAZ (mevcut davranis birebir korunur).
    // [manuel araya girsin]: multiPlatform SAYIMINDA 'manual' SAYILMAZ -> "manuel + tek
    // taranmis platform" (veya yalniz manuel) tek-platform yoluna duser = HAVUZ SIRASI emisyonu
    // -> manuel bolumler eklendikleri yerde, bolumler ARASINDA kalir (ayri "Manuel Bolumler"
    // kumesi/basligi OLUSMAZ). Saf cok-platform taramada (>=2 taranmis) eski gruplama korunur.
    var multiPlatform = platOrder.filter(function(p){ return p!=='manual'; }).length > 1;

    // ================= SAYFA BAZLI YERLESIM (kullanici karari 2026-07-17) =================
    // Istek: "genislik/yukseklik oranini bozmadan oyle ayarla ki, gorselin yuksekligi
    // cok uzun degilse bir sayfada en az 2 gorsel olsun (Baslik2-Gorsel-Link x2); o
    // sayfadaki 2 gorselin genislikleri ayni olacak kadar yakin olsun; bu sekillendirme
    // SAYFA BAZLI olsun."
    //
    // Bunun icin sayfalamayi Word'den DEVRALIYORUZ (kendi sayfa sonumuzu koyuyoruz):
    // "ayni sayfada kim var" bilinmeden ortak genislik hesaplanamaz, dolayisiyla
    // sayfalamayi Word'e birakip ayni anda sayfa bazli boyutlama yapmak imkansiz.
    //
    // MATEMATIK: iki gorsel de W genisse yukseklikleri W/ar1 ve W/ar2 olur (oran
    // KORUNUR, esneme yok). Sayfaya sigma sarti:
    //     W*(1/ar1 + 1/ar2) + paylar <= SAYFA_H
    //     W = min(METIN_W, (SAYFA_H - paylar) / (1/ar1 + 1/ar2))
    // W esigin altina duserse gorseller "cok uzun" demektir -> cift bozulur, gorsel
    // TEK BASINA sayfaya gider ve orada W = min(METIN_W, (SAYFA_H - pay) * ar) olur.
    // Ornek (olculdu): iki IG/FB gonderi karti (oran 0.44) ayni sayfaya ancak 1.81"
    // ile sigiyor -> esigin altinda -> her biri tek basina 4.03" x 9.0".
    var SAYFA_H = 10.69;      // A4: 16838 - 720 - 720 = 15398 twip / 1440
    var METIN_W = 6.76;       // A4: 11906 - 1080 - 1080 = 9746 twip / 1440 (taşmaya karşı hafif aşağı yuvarlandı)
    var ESIK_W  = 2.5;        // kullanici karari: ortak genislik bunun altina duserse cift bozulur
    var GUVENLIK_PAY = 0.25;  // Word'un satir yuksekligini birebir bilemeyiz -> temkinli pay

    var b1Pt=(parseInt(opts.b1_size,10)||18), bPt=(parseInt(opts.b_size,10)||14), lPt=(parseInt(opts.l_size,10)||10), mPt=(parseInt(opts.m_size,10)||11);

    // Metin yuksekligi tahmini. Link metni URL'nin TAMAMI ve FB pfbid linkleri ~120
    // karakter -> 7"lik satira sigmaz, 2 satira kayar. AZ tahmin edersek sayfa TASAR
    // ve Word kendi sayfa sonunu atar (tam kacindigimiz sey) -> karakter genisligi
    // ve satir yuksekligi bilerek BOL tutuldu; fazla tahmin yalnizca gorseli bir
    // miktar kucultur, bicimi bozmaz.
    function satirSayisi(metin, puntoPt, genislikIn){
      var karGenPt = 0.55 * puntoPt;                 // Calibri ~0.5; temkinli
      var satirBasiKar = Math.max(1, Math.floor((genislikIn*72) / karGenPt));
      return Math.max(1, Math.ceil(String(metin||'').length / satirBasiKar));
    }
    // [SATIR ARALIĞI BOYUTLAMA] metin yüksekliğine satır-aralığı çarpanını KAT. Emisyonda başlık/link/metin
    // w:line="240*m_line" (lineRule=auto) ile m_line KATINA çıkar; birimPay bunu saymazsa (sabit 1.2) metni
    // olduğundan kısa sanıp görselleri FAZLA büyük boyutlar -> sayfa taşar, 2-görsel/sayfa bozulur (1,5 satır
    // aralığında link-üstte'de görünür oldu; 1,0'da sorun yoktu -> kullanıcı testiyle doğrulandı). Bayrak x_sizing_line.
    var _lineMult=1.0; try{ if(localStorage.getItem('x_sizing_line')!=='0' && localStorage.getItem('x_satir_aralik')!=='0') _lineMult=parseFloat(opts.m_line||'1.5')||1.5; }catch(e){}
    function metinY(metin, puntoPt, genislikIn, afterTwip){
      return satirSayisi(metin, puntoPt, genislikIn) * (1.2*puntoPt*_lineMult)/72 + (afterTwip/1440);
    }
    // Bir birimin gorsel DISI dikey maliyeti (baslik + link + araliklar)
    function birimPay(b){
      var p=0;
      if(b.h1) p += 240/1440 + metinY(b.h1, b1Pt, METIN_W, 120);  // Baslik1: before 240
      if(b.h2){ var _h2pt=bPt; if(hOvAcik() && b.h2ov && b.h2ov.size!=null){ _h2pt=parseInt(b.h2ov.size,10)||bPt; } p += metinY(b.h2, _h2pt, METIN_W, 120); }   // Baslik2 (override boyutu varsa onunla)
      // Faz 2/4b KRITIK: eklenen metinlerin dikey maliyeti. KATILMAZSA sayfa tasar ve Word KENDI
      // sayfa sonunu atar (tarihsel bug). Sira onemsiz (toplam ayni) -> parcalar VEYA metin_bloklari.
      var _mt=[], _k;
      if(b.item && b.item.parcalar){ for(_k=0;_k<b.item.parcalar.length;_k++){ if(b.item.parcalar[_k].tur==='metin') _mt.push(b.item.parcalar[_k].metin); } }
      else { var _mb=(b.item && b.item.metin_bloklari)||[]; for(_k=0;_k<_mb.length;_k++){ _mt.push(_mb[_k]&&_mb[_k].metin); } }
      for(_k=0;_k<_mt.length;_k++){ var _t=String(_mt[_k]||'').trim(); if(_t) p += metinY(_t, mPt, METIN_W, 120); }
      if(b.item.image_b64) p += 120/1440;                          // gorsel paragrafi after
      p += metinY(b.link||'', lPt, METIN_W, b.son?360:240);        // link
      return p;
    }
    // Bir sayfadaki TUM gorsellere verilecek ORTAK genislik
    function ortakGenislik(grup, extraPay){
      var pay=(extraPay||0), tersToplam=0, i;   // extraPay: çiftin ARASINDAKİ metin-only (manuel) birimlerin yüksekliği
      for(i=0;i<grup.length;i++){ pay += birimPay(grup[i]); if(grup[i].ar) tersToplam += 1/grup[i].ar; }
      var kalan = SAYFA_H - pay - GUVENLIK_PAY;
      if(kalan<=0) return 0;
      if(tersToplam<=0) return METIN_W;   // sayfada hic gorsel yok -> genislik onemsiz
      return Math.min(METIN_W, kalan/tersToplam);
    }

    // ---- 1. GECIS: birimleri topla (henuz XML yok). Birim = 1 gorsel + linki;
    //      onune dusen Baslik1/Baslik2 birimle birlikte tasinir.
    //      NOT: Baslik2 GRUP basina bir kez basilir (mevcut yapi) -> bir hesabin 3
    //      gonderisi varsa yapi H2 + (gorsel+link)x3 olur; sayfa sonu grubun ortasina
    //      denk gelirse Baslik2 TEKRARLANMAZ. Word'un bugunku davranisiyla ayni.
    var birimler=[], headerIndex=0;
    // [PROFİL TÜR GRUPLAMA] group_override='gxtip:<tip>' anahtarlı gruplar = profil taramasının tür grupları
    // (Paylaşımlar/RT'ler/Yorumlar). Bu gruplarda hesap-adı Başlık 2'si BASTIRILIR (tür başlığı + profil kartı yeterli);
    // ≥2 tür grubu varsa tek-platform dalında tür etiketi Başlık 1 olarak basılır. Bayrak x_profil_tipgrup='0' -> kapalı.
    var _profTipOn=true; try{ _profTipOn=(localStorage.getItem('x_profil_tipgrup')!=='0'); }catch(e){}
    var TIP_LABEL={ paylasim:'Gönderiler', rt:"RT'ler", yorum:'Yorumlar' };   // terim TEK: "Gönderiler" (kullanıcı kararı 27 Ara)
    // [tekrar eden hesap başlığı]: bitişik-dizi grubu aynı hesabı birden çok run'a böldüğünde (araya
    // manuel girince) YALNIZ İLK run'ın OTOMATİK başlığı basılır; sonraki run'larda başlık BOŞ bırakılır
    // (null değil -> alan durur, kullanıcı isterse elle yazar; boşsa Word'e basılmaz). Kullanıcının elle
    // verdiği başlık (h2_override) her run'da gösterilir.
    var _seenUser={};
    function toplaEntry(entry, h1){
      var type=entry[0], val=entry[1];
      if(type==='group'){
        var group=groups[val];
        var _isTipGrup = _profTipOn && String(val).indexOf('gxtip:')===0;   // [TÜR GRUPLAMA] tür grubu -> hesap h2'si bastırılır (tür Başlık 1 + profil kartı yeterli)
        // v3.77: PROFIL KARTI HER ZAMAN grubun EN USTUNDE (kullanici istegi). Havuz surukleme
        // sirasi ne olursa olsun profil kartlari basa alinir; geri kalanlar havuz sirasinda.
        // Kararli bolme (sort degil) -> profiller ve digerleri kendi ic sirasini korur.
        // h2 (hesap basligi) zaten k===0'a konuyor -> profil kartinin uzerine oturur, dogru.
        // Faz 6: ordered'i baslik hesabindan ONCE kur -> baslik override'i ordered[0]'da aranir.
        var _prof=[], _rest=[];
        for(var _gi=0;_gi<group.items.length;_gi++){ (group.items[_gi].is_profile?_prof:_rest).push(group.items[_gi]); }
        var ordered=_prof.concat(_rest);
        headerIndex++;   // her grup bir baslik indeksi tuketir (eski ile ayni zamanlama)
        // Faz 6: editorde grubun basligi duzenlendiyse (ordered[0].h2_override) NIHAI baslik ODUR —
        // verbatim (kullanicinin gordugu gibi, numara dahil). item.title DEGISMEZ -> gruplama anahtari
        // ve '(' sezgisi bozulmaz (IG bolunmesi + kardes-ezme kök nedeni giderilir). Override YOKSA
        // ESKI davranis birebir: '(' sezgisi + fallback + numara.
        // [AYIR/BOŞ BAŞLIK] h2_override AÇIKÇA BOŞ ('' ) ise başlığı HESAP ADINDAN TÜRETME -> boş kalsın
        // (kullanıcı "kendi başlığına ayır"da yeni bölüm boş başlasın; elle temizlenen başlık da boş kalır).
        // null = hiç düzenlenmemiş -> eski türetme; dolu = verbatim.
        var _ovr=(ordered[0] && ordered[0].h2_override!=null) ? String(ordered[0].h2_override) : null;
        var baslik='';
        if(_ovr!=null && String(_ovr).trim()===''){ baslik=''; }   // açık boş -> başlıksız kalır (türetme yok)
        else if(_ovr!=null){ baslik=_ovr; }
        else {
          // #2: YERLI üye (grup anahtarıyla eşleşen __native) başlığı önce gelir; kümeye elle TAŞINAN
          // yabancı öğenin başlığı kümeyi EZMEZ. Yerli yoksa eski davranış ('(' tercihi, sonra ilk).
          var gi, _first='', _anyParan='', _nativeB='', _nbParen=false;
          for(gi=0; gi<group.items.length; gi++){
            var _gIt=group.items[gi], tt=(_gIt.title||'').trim();
            if(!tt) continue;
            if(!_first) _first=tt;
            if(!_anyParan && tt.indexOf('(')!==-1) _anyParan=tt;
            if(_gIt.__native===val){
              if(!_nativeB){ _nativeB=tt; _nbParen=(tt.indexOf('(')!==-1); }
              else if(!_nbParen && tt.indexOf('(')!==-1){ _nativeB=tt; _nbParen=true; }
            }
          }
          baslik = _nativeB || _anyParan || _first;
          // Faz FB-1: FB anahtarlari 'fb:' onekli -> XPlat onegi soyar/etiketler. X/IG BIREBIR ayni.
          if(!baslik) baslik = window.XPlat ? XPlat.groupFallbackTitle(val)
                                            : ((val.charAt(0)==='@') ? val : '@'+val);
          if(opts.b_numbered && baslik) baslik = headerIndex+'. '+baslik;   // [8]: boş başlığa (tümü-boş manuel/birleşik küme) "N." basma -> stray başlık olmasın
        }
        // Aynı hesabın TEKRAR eden (bitişik-dizi) run'ında otomatik başlığı bastırma (boş bırak).
        var _isRun=(String(val).indexOf('\u0001run\u0001')===0);
        var _acctUser=_isRun ? String(val).split('\u0001')[2] : null;
        var _suppress=false;
        if(_isRun){
          if(_ovr!==null){ _seenUser[_acctUser]=true; }          // elle override -> göster + işaretle
          else if(_seenUser[_acctUser]){ _suppress=true; }       // oto başlık TEKRARI -> boş
          else { _seenUser[_acctUser]=true; }                    // ilk oto başlık -> göster + işaretle
        }
        var k, _wsGrup=(String(val).indexOf('mc-ws:')===0);   // [WEBSHOT TEK-LİNK] webshot grubu: link YALNIZ SON (en alt) görselde
        for(k=0;k<ordered.length;k++){
          // h2 YALNIZCA grubun ILK gonderisinde. _suppress ise boş '' (null DEĞİL) -> alan durur, Word'e basılmaz.
          var _h2 = opts.b_basliksiz ? null : (k===0 ? (_isTipGrup ? null : (_suppress ? '' : baslikFormatla(baslik))) : null);   // [TÜR GRUPLAMA] tür grubunda hesap h2'si yok (null)
          // [WEBSHOT TEK-LİNK] Aynı sayfanın webshot görselleri (mc-ws:) -> link tekrar etmesin: SON üye (en alt)
          // HARİÇ link gizli. __linkGizle editör parcaKur ikizi için (o item.link'ten link parçası kurar); çıktı
          // ise birim.link'i kullanır -> ikisini birden bastır. Son üye linki gösterir (kullanıcı: "hep en altta").
          var _wsLinkGizle=(_wsGrup && k<ordered.length-1);
          if(ordered[k]){ try{ ordered[k].__linkGizle=_wsLinkGizle; }catch(e){} }
          birimler.push({ h1:((k===0 && h1) ? (ovH1(ordered[0])||h1) : null), h2:_h2,
                          h1ov:((k===0 && ordered[0])?(ordered[0].h1_ov||null):null), h2ov:((ordered[0])?(ordered[0].h2_ov||null):null),   // [BAŞLIK OVERRIDE] platform/içerik başlığı tekil biçim (ordered[0] taşır)
                          item:ordered[k], link:(_wsLinkGizle?'':xRaporLinkGoster(ordered[k])), son:(k===ordered.length-1),
                          grup:val, grupBaslik:baslik });   // #2: küme anahtarı + başlığı (öğeyi farklı kümeye taşıma UI'si için)
        }
      } else {
        var item2=val;
        // Faz 6: standalone baslik override'i varsa verbatim; yoksa title + (varsa) numara.
        var _ovr2=(item2.h2_override!=null && String(item2.h2_override).trim()!=='') ? String(item2.h2_override) : null;
        var b2;
        if(_ovr2!=null){ headerIndex++; b2=_ovr2; }
        else if(item2.__pinbas){ b2=''; }   // [RAFTAN BAŞLIKSIZ SABİT] pin + kullanıcı başlığı yok -> başlıksız (kullanıcı başlık yazarsa yukarıdaki _ovr2 dalı gösterir)
        else { b2=(item2.title||'').trim(); if(b2){ headerIndex++; if(opts.b_numbered) b2=headerIndex+'. '+b2; } }
        // B5: editor-manuel standalone -> baslik satiri HER ZAMAN duzenlenebilir olsun diye h2 '' (null DEGIL);
        // bos kalirsa docx'te baslik BASILMAZ (if(u.h2)). Overlay geri-yukleme de b.h2!=null ister.
        var _man2 = xIsManualLink(item2.link) || (item2.__pinbas && !_ovr2);   // [RAFTAN BAŞLIKSIZ SABİT] pin -> başlıksız alan (h2 '', null değil -> düzenlenebilir)
        birimler.push({ h1:(h1!=null ? (ovH1(item2)||h1) : null), h2:(opts.b_basliksiz?null:(b2?baslikFormatla(b2):(_man2?'':null))),
                        h1ov:(item2.h1_ov||null), h2ov:(item2.h2_ov||null),   // [BAŞLIK OVERRIDE] standalone başlık tekil biçim
                        item:item2, link:xRaporLinkGoster(item2), son:true,
                        grup:null, grupBaslik:b2 });   // standalone = kendi kümesi (grup anahtarı yok)
      }
    }
    if(multiPlatform){
      // [PLATFORMA GÖRE GRUPLA — VARSAYILAN (kullanıcı kararı 2026-11-04)]: her platform ILK GÖRÜNME
      // sırasında TEK Başlık 1 alır; aynı platformun gönderileri (arada başka platform olsa da) o başlık
      // altında toplanır -> "IG … FB … IG" çıktıda tek Instagram + tek Facebook verir (ikinci "Instagram"
      // başlığı BASILMAZ; kullanıcı "halihazırda IG varken yeni IG başlığı açtı" hatası). Manuel ('manual')
      // bölüm AYRI "Manuel Bölümler" grubu OLUŞTURMAZ -> önceki taranmış gönderinin platform grubunda, o
      // gönderinin hemen ardından yerinde kalır (başlıksız). Bayraklar (geri alınabilir):
      //   x_mp_platgroup='0' -> havuz-sırası (platform değişince başlık), x_mp_poolorder='0' -> eski tam gruplama.
      var _mpPlatGroup=true; try{ _mpPlatGroup=(localStorage.getItem('x_mp_platgroup')!=='0'); }catch(e){}
      var _mpPool=true; try{ _mpPool=(localStorage.getItem('x_mp_poolorder')!=='0'); }catch(e){}
      if(_mpPlatGroup){
        // Her girişin platformu + manuel girişin "sahip platformu" (önceki taranmış girişin platformu; yoksa null).
        var _eps=[], _owner=[], _lastScan=null, oiG;
        for(oiG=0; oiG<order.length; oiG++){
          var _epG=entryPlatform(order[oiG]); _eps[oiG]=_epG;
          if(_epG!=='manual'){ _lastScan=_epG; _owner[oiG]=_epG; } else { _owner[oiG]=_lastScan; }
        }
        // Baş-manueller (öncesinde taranmış giriş YOK): havuz konumunda, başlıksız kalır.
        for(oiG=0; oiG<order.length; oiG++){ if(_eps[oiG]==='manual' && _owner[oiG]===null) toplaEntry(order[oiG], null); }
        // Platformları ilk-görünme sırasında grupla; başlık platformun ILK taranmış girişinde; manuel giriş
        // sahip platformunun grubunda, özgün sırada (önceki taranmış girişinin hemen ardında) emitlenir.
        var pjG, oiH;
        for(pjG=0; pjG<platOrder.length; pjG++){
          var platG=platOrder[pjG]; if(platG==='manual') continue;
          var ilkG=true;
          for(oiH=0; oiH<order.length; oiH++){
            if(_eps[oiH]==='manual'){ if(_owner[oiH]===platG) toplaEntry(order[oiH], null); }
            else if(_eps[oiH]===platG){ toplaEntry(order[oiH], ilkG ? (PLAT_LABEL[platG] || 'X (Twitter)') : null); ilkG=false; }
          }
        }
      } else if(_mpPool){
        // [HAVUZ SIRASI]: çıktı havuz sırasını izler; platform başlığı yalnız taranmış platform DEĞİŞİNCE basılır.
        var oiP, _lastPlat=null;
        for(oiP=0; oiP<order.length; oiP++){
          var _ep=entryPlatform(order[oiP]);
          if(_ep==='manual'){ toplaEntry(order[oiP], null); }                 // dümdüz: başlık yok, havuz konumunda
          else { toplaEntry(order[oiP], (_ep!==_lastPlat) ? (PLAT_LABEL[_ep] || 'X (Twitter)') : null); _lastPlat=_ep; }
        }
      } else {
        // Eski davranış: platforma göre grupla (ilk görünen platform önce; 'manual' -> "Manuel Bölümler").
        var pj, oi;
        for(pj=0; pj<platOrder.length; pj++){
          var plat=platOrder[pj], ilk=true;
          for(oi=0; oi<order.length; oi++){
            if(entryPlatform(order[oi])===plat){ toplaEntry(order[oi], ilk ? (PLAT_LABEL[plat] || 'X (Twitter)') : null); ilk=false; }
          }
        }
      }
    } else {
      // Tek platform -> normalde Baslik 1 yok (mevcut davranis).
      // [PROFİL TÜR GRUPLAMA] gxtip:<tip> anahtarlı ≥2 grup varsa tür etiketini (Paylaşımlar/RT'ler/Yorumlar)
      // Başlık 1 olarak bas (her tür grubunun İLK öğesinde bir kez). 1 tür grubu -> başlıksız (eski gibi).
      var oi2, _tipDistinct=0, _tipSeen0={};
      if(_profTipOn){
        for(oi2=0; oi2<order.length; oi2++){
          if(order[oi2][0]==='group' && String(order[oi2][1]).indexOf('gxtip:')===0){
            var _tk0=String(order[oi2][1]).slice(6); if(!_tipSeen0[_tk0]){ _tipSeen0[_tk0]=true; _tipDistinct++; }
          }
        }
      }
      var _tipH1=(_profTipOn && _tipDistinct>=2), _tipH1Done={};
      for(oi2=0; oi2<order.length; oi2++){
        var _e2=order[oi2], _h1t=null;
        if(_tipH1 && _e2[0]==='group' && String(_e2[1]).indexOf('gxtip:')===0){
          var _tk2=String(_e2[1]).slice(6);
          if(!_tipH1Done[_tk2]){ _h1t=TIP_LABEL[_tk2]||_tk2; _tipH1Done[_tk2]=true; }
        }
        toplaEntry(_e2, _h1t);
      }
    }

    // #2 (doküman-oluşturucu): editör, GÖRÜNÜMÜNÜ (manuel bloklar + küme taşımalar dahil) birebir
    // docx'e aktarmak için kendi hazır belge.birimler'ini verebilir -> gruplama/sıra EZİLİR, birebir o çizilir.
    if (opts && opts.__birimler && opts.__birimler.length) { birimler = opts.__birimler; }

    // AYRAÇ ÇİZGİSİ (cizgi): grup-sonu (son) birimde çizilir AMA (a) manuel/hesapsız birimden SONRA
    // çizilmez, (b) AYNI hesap ileride (arada yalnız manuel/hesapsız birim varken) DEVAM ediyorsa
    // çizilmez. Böylece "A1, manuel, A2" dizisinde yalnız A2 sonrası ayraç olur; A1 ve manuel sonrası
    // uzun çizgi OLMAZ (kullanıcı isteği). Saf taramada her grup ayrı hesap -> eski davranış birebir.
    function _acctOf(bb){ return (bb && bb.item && bb.item.__native) ? String(bb.item.__native) : ''; }
    for(var _ci=0; _ci<birimler.length; _ci++){
      var _bb=birimler[_ci]; _bb.cizgi = !!_bb.son;
      if(!_bb.cizgi) continue;
      var _ac=_acctOf(_bb);
      if(!_ac){ _bb.cizgi=false; continue; }   // manuel/hesapsız -> ardından çizgi yok
      for(var _cj=_ci+1; _cj<birimler.length; _cj++){
        var _na=_acctOf(birimler[_cj]);
        if(_na==='') continue;                 // manuel -> şeffaf, atla
        if(_na===_ac) _bb.cizgi=false;          // aynı hesap devam -> çizgi çizme
        break;                                  // farklı hesap -> çizgiyi koru
      }
    }

    // Faz 3 (Rapor Editörü): editör GÖRÜNÜMÜ çıktıyla BİREBİR eşleşsin diye aynı gruplama/birim
    // planını paylaşır. __planOnly -> docx üretmeden (media/rels kurulmadan) render planını döndür.
    // Normal docx yolu etkilenmez (yalnız bu bayrakla erken döner).
    if (opts && opts.__planOnly) {
      return { birimler: birimler, multiPlatform: multiPlatform, platOrder: platOrder, groups: groups };
    }


    // ---- 2. GECIS: GÖRSEL BİRİMLERİ (parça bazında) topla + en-boy oranlarını oku.
    // [ÇOKLU GÖRSEL] Bir birimde birden çok 'gorsel' parçası olabilir; her biri ayrı GÖRSEL BİRİMİ
    // ('_imgUnits') -> çiftleme/boyutlama bunların üzerinden yürür. Tek-görsel belgede her birim 1 birim
    // üretir (unitPay==birimPay) -> eski per-birim boyutlamayla BİREBİR aynı. Görsel boşsa (kutu) atlanır.
    var bi2, _imgUnits=[];
    for(bi2=0; bi2<birimler.length; bi2++){
      var bu=birimler[bi2];
      bu._imgUnits=[];
      var _gs=birimGorselleri(bu.item);
      for(var _gg=0; _gg<_gs.length; _gg++){
        if(!_gs[_gg].b64) continue;
        var _pidx0=_gs[_gg].k, _p0=(bu.item && bu.item.parcalar && _pidx0>=0)?bu.item.parcalar[_pidx0]:null, _cizim0=!!(_p0 && _p0.cizimKagidi), _yatay0=!!(_p0 && _p0.yatay);
        var _u={bi:bi2, k:_gs[_gg].k, b64:_gs[_gg].b64, mime:_gs[_gg].mime, align:(_gs[_gg].align||''), ar:null, w:0, h:0, cizim:_cizim0, yatay:_yatay0};
        var _sz=await loadImageSize('data:'+(_u.mime||'image/jpeg')+';base64,'+_u.b64);
        var _ar0=(_sz.w>0 && _sz.h>0)?(_sz.w/_sz.h):(4.5/3.8);   // bozuk veri -> eski yedek oran
        _u.ar=(_cizim0 && _yatay0 && _ar0>0)?(1/_ar0):_ar0;   // [YATAY] çıktıda 90° döner -> kutu PORTRE (b64 yatay oranının TERSİ)
        bu._imgUnits.push(_u); _imgUnits.push(_u);
      }
    }

    // Bir görsel-biriminin GÖRSELSİZ dikey maliyeti: her görselin alt boşluğu (120) + (birimin İLK
    // görseliyse) başlık+metin+link bir kez. Tek-görselde unitPay(ilk)==birimPay (uyum).
    function unitPay(u, isFirst){
      if(!isFirst) return 120/1440;           // ek görsel: yalnız alt boşluk
      var bu=birimler[u.bi], p=birimPay(bu);   // başlık+metin(parcalar VEYA metin_bloklari)+link (+item.image_b64 varsa 120)
      if(!(bu.item && bu.item.image_b64)) p += 120/1440;   // parça-görsel birincili: birimPay 120 eklemedi -> ilk görsel için ekle
      return p;
    }
    function _ilkMi(u){ var iu=birimler[u.bi]._imgUnits; return !!(iu && iu.length && iu[0]===u); }
    function araMetinPay(uA, uB){ var p=0; for(var bb=uA.bi+1; bb<uB.bi; bb++){ var bx=birimler[bb]; if(!(bx._imgUnits && bx._imgUnits.length)) p += birimPay(bx); } return p; }   // aradaki GÖRSELSİZ (metin-only) birimler
    function ortakGenislikU(uA, uB){
      var pay=unitPay(uA,_ilkMi(uA))+unitPay(uB,_ilkMi(uB))+araMetinPay(uA,uB);
      var ters=0; if(uA.ar) ters+=1/uA.ar; if(uB.ar) ters+=1/uB.ar;
      var kalan=SAYFA_H-pay-GUVENLIK_PAY;
      if(kalan<=0) return 0; if(ters<=0) return METIN_W; return Math.min(METIN_W, kalan/ters);
    }

    // ---- 3. GECIS: GÖRSEL BİRİMLERİNİ çiftle (2 görsel/sayfa, ORTAK genişlik). Birim=görsel-parçası.
    var sayfalar=[];
    var _pz=0;
    while(_pz < _imgUnits.length){
      var _a=_imgUnits[_pz], _b=(_pz+1<_imgUnits.length)?_imgUnits[_pz+1]:null;
      if(_a.cizim){ var _ckW=Math.min(METIN_W, METIN_W-0.5); _a.w=_ckW; _a.h=_a.ar?(_ckW/_a.ar):0; _pz+=1; continue; }   // [ÇİZİM KAĞIDI] STANDART A4 kenar boşluğu (2.54cm: METIN_W 6.76in - 0.5 = 6.26in) + ortalı (emisyonda center) + kendi sayfası
      var ciftKuruldu=false;
      if(_b && !_b.cizim){   // çizim ile eşleşme YOK (çizim kendi sayfasını alır)
        var W2=ortakGenislikU(_a,_b);
        if(W2 >= ESIK_W){ _a.w=W2; _a.h=_a.ar?(W2/_a.ar):0; _b.w=W2; _b.h=_b.ar?(W2/_b.ar):0; _pz+=2; ciftKuruldu=true; }
      }
      if(!ciftKuruldu){
        var kalan1=SAYFA_H - unitPay(_a,_ilkMi(_a)) - GUVENLIK_PAY;   // tek başına sayfa (tüm yükseklik ona)
        var W1=_a.ar?Math.min(METIN_W, Math.max(0.1, kalan1)*_a.ar):METIN_W;
        _a.w=W1; _a.h=_a.ar?(W1/_a.ar):0; _pz+=1;
      }
    }
    // Emisyon sırası = plan/havuz sırası (serbest akış); boyutlar görsel-birimlerine kondu.
    for(var _z2=0;_z2<birimler.length;_z2++){ sayfalar.push([birimler[_z2]]); }

    // ---- 4. GECIS: XML uret. SABIT SAYFA SONU YOK (kullanici istegi 2026-07-17).
    //
    // Once buraya acik sayfa sonu (<w:br w:type="page"/>) konuyordu. Kullanici bildirdi:
    // "wordu hazirlayip ciktiyi aldiktan sonra bir sayfada 1 gorseli silince olmasi
    // gereken otomatik kayma sayfa sonu yuzunden olmuyor." Dogru teshis - ve mekanizma
    // TEK: sabit sayfa sonu hem yerlesimi civiliyor hem de kaymayi engelliyordu.
    //
    // Cakismayi cozen olcum: yerlesimi saglayan sey sayfa sonu DEGIL, BOYUTLAMA.
    // 3. gecis gorselleri zaten "cift sayfaya sigacak" sekilde boyutluyor; ustelik
    // ucuncu bir giris sayfaya sigmiyor (en kisa uc giris 10.98" > 10"). Bu yuzden
    // sayfa sonlari kaldirilinca Word'un kendi akisi PLANIN AYNISINI uretiyor
    // (simule edildi: s1[kisa,kisa] s2[uzun] s3[uzun] s4[orta,kisa] - birebir ayni).
    // Sayfalar 'sayfalar' dizisinde planlandigi gibi olusur ama artik SERBEST akar:
    // kullanici bir gorseli silince sonrasi kendiliginden yukari kayar.
    //
    // Yerlesimi kopmalara karsi keepNext koruyor (headingXml + imageXml): baslik
    // gorselinden, gorsel de linkinden ayri sayfaya dusmez.
    // [KEEPNEXT FIX] içeriğin SON parçası HARİÇ her parça keepNext alır -> "link üstte"de görsel linkinden
    // kopup sonraki sayfaya kaçmaz (başlık+link orphan boşluğu biter). Varsayılan sıra (görsel üstte) BYTE-AYNI.
    // Bayrak x_keepnext_fix='0' -> eski davranış (link keepNext'siz, görsel/metin hep keepNext).
    var _KN_FIX=true; try{ _KN_FIX=(localStorage.getItem('x_keepnext_fix')!=='0'); }catch(e){}
    // [ÇİZGİ GÖRSELE] grup-sonu ayraç çizgisi, SON parça görselse ayrı paragraf yerine görsele gömülür.
    var _CIZGI_GORSELE=true; try{ _CIZGI_GORSELE=(localStorage.getItem('x_cizgi_gorsele')!=='0'); }catch(e){}
    var body=[], si, bj;
    for(si=0; si<sayfalar.length; si++){
      for(bj=0; bj<sayfalar[si].length; bj++){
        var u=sayfalar[si][bj];
        if(u.h1) body.push(heading1Xml(u.h1, u.h1ov));   // platform başlığı (b1) + tekil override
        if(u.h2) body.push(headingXml(u.h2, u.h2ov));   // içerik başlığı (b) + tekil override
        // Faz 4b: SIRALANABILIR PARÇALAR. item.parcalar varsa kullanıcının düzenlediği serbest
        // sıra (gorsel/metin/link). Yoksa ESKI yol (metin_bloklari konum alt/ust) -> cikti birebir.
        var _pc=(u.item && u.item.parcalar) ? u.item.parcalar : null;
        if(_pc){
          // [ÇOKLU GÖRSEL] parça-indeksi -> görsel-birimi (b64+boyut) haritası
          var _um={}; if(u._imgUnits){ for(var _uu=0;_uu<u._imgUnits.length;_uu++){ if(u._imgUnits[_uu].b64) _um[u._imgUnits[_uu].k]=u._imgUnits[_uu]; } }
          // Grup-sonu ayraç çizgisi: son BASILAN parça link ise çizgiyi O linkin alt-kenarlığı yap
          // (eski davranış) -> link ile çizgi arasında FAZLADAN BOŞ SATIR olmaz. Link son değilse
          // (ör. "link üstte"de görsel altta) ayrı grupSonuXml paragrafı kullan.
          var _lastEmit=-1;
          var _asilL=_asilLinkIdx(_pc);   // [SORUN 2] asıl link indeksi (işaretsiz ilk link) -> yalnız o item.link'e düşer
          for(var _q=0;_q<_pc.length;_q++){ var _pq=_pc[_q];
            if(_pq.tur==='gorsel'){ if(_um[_q]) _lastEmit=_q; }
            else if(_pq.tur==='metin' || _pq.tur==='baslik'){ if(String(_pq.metin||'').replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').trim()) _lastEmit=_q; }
            else if(_pq.tur==='link'){ var _lq=(_pq.url!=null && String(_pq.url).trim()!=='')?String(_pq.url).trim():((yeniLinkBosAcik() && _q!==_asilL)?'':u.link); if(_lq) _lastEmit=_q; }
          }
          var _cizgiKondu=false;
          for(var _pi=0; _pi<_pc.length; _pi++){
            var _p=_pc[_pi];
            if(_p.tur==='gorsel'){ var _iu=_um[_pi]; if(_iu){
              if(_iu.cizim){   // [9A] çizim -> YEREL NESNELER (DrawingML grubu); boş/hata -> görsel fallback
                var _ckP0=(u.item && u.item.parcalar)?u.item.parcalar[_iu.k]:null;
                if(_ckP0 && _ckP0.pdfSayfa){   // [PDF MOTORU] PDF sayfasi -> yuksek-coz GORSEL (sayfa+objs opak b64); vektor/cok-sayfa YOK
                  var _A4band=9.3;   // A4 kullanilabilir bant yuksekligi (inc); _iu.w ~6.26in
                  if(_iu.h <= _A4band+0.4){ body.push(imageXmlRaw(_iu.b64, _iu.mime, _iu.w, _iu.h, 'center', false, false, true)); }   // sigiyorsa tek sayfa
                  else {   // A4'ten UZUN -> yatay bantlara dilimle, her bant AYRI sayfa (pbBefore) -> Word'de tasmaz
                    var _nb=Math.max(2, Math.ceil(_iu.h/_A4band)), _bh=_iu.h/_nb, _dilimler=null;
                    try{ _dilimler=await _pdfSayfaDilimle(_iu.b64, _iu.mime, _nb); }catch(_ed){ _dilimler=null; }
                    if(_dilimler && _dilimler.length){ for(var _ds=0; _ds<_dilimler.length; _ds++) body.push(imageXmlRaw(_dilimler[_ds], 'image/jpeg', _iu.w, _bh, 'center', false, false, true)); }
                    else body.push(imageXmlRaw(_iu.b64, _iu.mime, _iu.w, _A4band, 'center', false, false, true));   // dilim hatasi -> en azindan 1 sayfaya sigdir
                  }
                }
                else {
                var _ckParca=(u.item && u.item.parcalar)?u.item.parcalar[_iu.k]:null;
                var _ckSay=(_ckParca && (_ckParca.ckSayfa|0))||1;
                if(_ckParca && !_ckParca.yatay && _ckSay>1 && window.xCkRenderPages){   // [SINIRSIZ] çok-sayfa dikey çizim -> her A4 bandı AYRI sayfa (raster dilim)
                  var _slices=null; try{ _slices=await window.xCkRenderPages(_ckParca.cizimObjeleri||[], _ckParca.cbW, _ckParca.cbH, _ckSay); }catch(_es){ _slices=null; }
                  if(_slices && _slices.length){ var _mpW=_iu.w, _mpH=_mpW*(((_ckParca.cbH||1754))/((_ckParca.cbW||1240)));   // her band A4 oranı
                    for(var _ms=0; _ms<_slices.length; _ms++) body.push(imageXmlRaw(_slices[_ms], 'image/png', _mpW, _mpH, 'center', false, false, true));   // her band kendi sayfasında (pbBefore)
                  } else body.push(imageXmlRaw(_iu.b64, _iu.mime, _iu.w, _iu.h, 'center', false, false, true));   // fallback
                } else {
                  var _grpX='';
                  try{ var _er=(_ckParca && window.xCkExportPrim)?window.xCkExportPrim(_ckParca.cizimObjeleri||[], _ckParca.cbW, _ckParca.cbH):null;
                    if(_er && _ckParca && _ckParca.yatay && window.xCkRotateEr90) _er=window.xCkRotateEr90(_er);   // [YATAY] yatay çizim -> 90° döndür (dikey sayfaya oturur)
                    // [YATAY] yatay çizimde b64 FALLBACK yok (b64 yatay -> portre kutuda EZİLİR); native yolu zorla (boş olsa bile).
                    if(_er && (((_er.prims && _er.prims.length) || _er.penImg) || (_ckParca && _ckParca.yatay))) _grpX=_ckWordGrupXml(_er, _iu.w, true, 720);
                  }catch(_eg){ _grpX=''; }
                  body.push(_grpX || imageXmlRaw(_iu.b64, _iu.mime, _iu.w, _iu.h, 'center', false, false, true));
                }
                }   // [PDF MOTORU] pdfSayfa-else kapanis
              } else { var _imgBord=(_CIZGI_GORSELE && u.cizgi && _pi===_lastEmit); body.push(imageXmlRaw(_iu.b64, _iu.mime, _iu.w, _iu.h, _iu.align, _KN_FIX ? (_pi!==_lastEmit) : true, _imgBord, false)); if(_imgBord) _cizgiKondu=true; }
            } }   // çizim ORTALI (standart kenar boşluğu)
            else if(_p.tur==='metin'){ var _mh=String(_p.metin||''); var _mtxt=_mh.replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').trim(); if(_mtxt) body.push(textXml(_mh, _KN_FIX ? (_pi!==_lastEmit) : true)); }
            else if(_p.tur==='baslik'){ var _bx=abasXml(String(_p.metin||'')); if(_bx) body.push(_bx); }   // [ARA BAŞLIK] parça-içi başlık -> Word: NORMAL paragraf (Başlık 2 DEĞİL) + metin boyutu + kalın baseline + kullanıcının satır-içi biçimi (italik/renk/altçizgi/vb.) KORUNUR (abasXml)
            else if(_p.tur==='link'){ var _lu=(_p.url!=null && String(_p.url).trim()!=='')?String(_p.url).trim():((yeniLinkBosAcik() && _pi!==_asilL)?'':u.link);
              if(_lu){ var _bord=(u.cizgi && _pi===_lastEmit); var _pfxW='', _rzW='', _rzT=''; if(_p.satir){ _pfxW=(_p.ts?_lsFmtWord(_p.ts):''); _rzW=_lsTurWord(_p.tip); _rzT=_p.tip||''; } body.push(linkXml(_lu, _bord?360:120, _bord, _KN_FIX ? (_pi!==_lastEmit) : false, _pfxW, _rzW, _rzT)); if(_bord) _cizgiKondu=true; } }   // [SAYFALAMA/SAATE GÖRE] satir -> tarih+tür öneki (gri tarih + renkli tür run)
          }
          if(u.cizgi && !_cizgiKondu) body.push(grupSonuXml());   // link son değilse: ayrı ayraç (parça sırası serbest)
        } else {
          var _mb=(u.item && u.item.metin_bloklari)||[];
          _mb.forEach(function(mb){ if(mb && mb.konum==='ust' && String(mb.metin||'').trim()) body.push(textXml(mb.metin)); });
          var _pu0=(u._imgUnits && u._imgUnits[0]); if(_pu0 && _pu0.b64) body.push(imageXmlRaw(_pu0.b64, _pu0.mime, _pu0.w, _pu0.h, _pu0.align));   // parçasız öğe: birincil görsel birimi (k=-1)
          _mb.forEach(function(mb){ if(mb && mb.konum!=='ust' && String(mb.metin||'').trim()) body.push(textXml(mb.metin)); });
          body.push(linkXml(u.link, u.cizgi?360:240, u.cizgi));
        }
      }
    }

    // [SAYFA NO] opts.pn_on -> altbilgi/üstbilgi parçası ( PAGE alanı ) + sectPr referansı + rels + content-type.
    // Varsayılan kapalı -> hiçbir şey eklenmez (eski çıktı birebir). Konum footer/header, hizalama, biçim seçilir.
    var _pnRef='', _pnPart=null, _pnRel='', _pnCT='';
    if(opts.pn_on){
      var _pnHeader=(opts.pn_pos==='header');
      var _pnAl=(opts.pn_align==='left'||opts.pn_align==='center')?opts.pn_align:'right';
      var _pnFmt=opts.pn_fmt||'plain';
      var _pnTag=_pnHeader?'w:hdr':'w:ftr';
      var _pnFile=_pnHeader?'header1.xml':'footer1.xml';
      var _pnRefTag=_pnHeader?'w:headerReference':'w:footerReference';
      var _pnRelType=_pnHeader?'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header':'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer';
      var _pnCTType=_pnHeader?'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml':'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml';
      var _pnId='rIdPageNo';
      function _pnFld(instr){ return '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> '+instr+' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>'; }
      function _pnTxt(t){ return '<w:r><w:t xml:space="preserve">'+xmlEsc(t)+'</w:t></w:r>'; }
      var _pnInner=(_pnFmt==='sayfa') ? (_pnTxt('Sayfa ')+_pnFld('PAGE'))
                 : (_pnFmt==='xofn') ? (_pnFld('PAGE')+_pnTxt(' / ')+_pnFld('NUMPAGES'))
                 : _pnFld('PAGE');
      var _pnXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        +'<'+_pnTag+' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        +'<w:p><w:pPr><w:jc w:val="'+_pnAl+'"/></w:pPr>'+_pnInner+'</w:p>'
        +'</'+_pnTag+'>';
      _pnRef='<'+_pnRefTag+' w:type="default" r:id="'+_pnId+'"/>';
      _pnPart={name:'word/'+_pnFile, data:enc.encode(_pnXml)};
      _pnRel='<Relationship Id="'+_pnId+'" Type="'+_pnRelType+'" Target="'+_pnFile+'"/>';
      _pnCT='<Override PartName="/word/'+_pnFile+'" ContentType="'+_pnCTType+'"/>';
    }
    // sectPr öğe sırası: (header/footer)Reference -> pgSz -> pgMar (şema sırası).
    var sectPr='<w:sectPr>'+_pnRef+'<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="1080" w:bottom="720" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>';   // A4 (210x297mm = 11906x16838 twip)
    var documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
      + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      + 'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
      + 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
      + 'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" '
      + 'xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" '
      + 'xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">'
      + '<w:body>'+body.join('')+sectPr+'</w:body></w:document>';

    var relsXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    var ri;
    for(ri=0; ri<rels.length; ri++){
      var r=rels[ri];
      relsXml += '<Relationship Id="'+r.id+'" Type="'+r.type+'" Target="'+xmlEsc(r.target)+'"'+(r.mode?(' TargetMode="'+r.mode+'"'):'')+'/>';
    }
    relsXml += _pnRel;   // [SAYFA NO] footer/header ilişkisi (varsa)
    relsXml += '</Relationships>';

    var stylesXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
      + '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>'
      + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
      + '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr></w:style>'
      + '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="1"/></w:pPr></w:style>'
      + '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="2"/></w:pPr></w:style>'
      + '<w:style w:type="paragraph" w:styleId="Heading4"><w:name w:val="heading 4"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="3"/></w:pPr></w:style>'
      + '</w:styles>';

    var contentTypes='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Default Extension="png" ContentType="image/png"/>'
      + '<Default Extension="jpeg" ContentType="image/jpeg"/>'
      + '<Default Extension="jpg" ContentType="image/jpeg"/>'
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
      + '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
      + _pnCT   // [SAYFA NO] footer/header content-type (varsa)
      + '</Types>';

    var rootRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
      + '</Relationships>';

    var files=[
      {name:'[Content_Types].xml', data:enc.encode(contentTypes)},
      {name:'_rels/.rels', data:enc.encode(rootRels)},
      {name:'word/document.xml', data:enc.encode(documentXml)},
      {name:'word/styles.xml', data:enc.encode(stylesXml)},
      {name:'word/_rels/document.xml.rels', data:enc.encode(relsXml)}
    ];
    if(_pnPart) files.push(_pnPart);   // [SAYFA NO] footer/header parçası (varsa)
    var mi;
    for(mi=0; mi<media.length; mi++){ files.push(media[mi]); }
    var zipBytes=zipStore(files);
    return new Blob([zipBytes], {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  }

  // SURUM DAMGASI: Word tarayicida uretiliyor; bu dosyanin eski kopyasi onbellekte
  // kalirsa sunucu guncellense bile ESKI uretici calisir ve fark sessizce gizlenir
  // (sahada tam bunu yasadik -> rota artik no-store, bkz. _js_yanit). Konsolda hangi
  // surumun calistigi GORULEBILIR olsun diye basiliyor.
  console.log('[GörüntüX] x-local-docx.js — sayfa bazli yerlesim, sabit sayfa sonu YOK (2026-07-17)');
  // ---- Word Duzenle (client-side, v3.99): yuklenen .docx'i mammoth ile oku -> ogeler -> generateBlob ----
  // Dosya sunucuya GITMEZ. mammoth (CDN, onizlemede zaten yuklu) .docx->HTML verir: h2 baslik,
  // <p><img data-uri>, <p><a href>. Rapor yapisini (h2, img, link, img, link) ogelere ceviririz.
  // Bu blok HAM r-string icinde -> regex ters-bolu kacislari guvenli (HTML_TEMPLATE tuzagi yok).
  function xParseReportHtml(html){
    // v4.7: her ogeye baslikdaki @handle'i group_override yap. Sebep: RT (repost) ekran goruntusunun
    // docx'te LINKI GIZLI (xRaporLinkGoster rt:'yi bosaltir) -> linksiz oge generateBlob'da username
    // turetemeyip STANDALONE oluyor ve AYRI baslik aliyordu (kullanici: MAH'a 2 baslik kondu). Baslik
    // "Ad (@handle)" -> @handle grup anahtari. generateBlob group_override'i EN yuksek oncelikle
    // kullanir -> kaynak raporun basligina gore gruplanir (RT dahil dogru birlesir). Normal ogede
    // title@handle == link-username (davranis ayni); RT'de title@handle = repost yapan -> duzelir.
    function _grup(baslik){
      var m = String(baslik || '').match(/@([A-Za-z0-9_]+)/);
      return m ? m[1].toLowerCase() : '';
    }
    var _rtSayac = 0, _rtBaz = Date.now();   // RT/linksiz görsel için benzersiz sentetik anahtar tabanı
    function _oge(title, link, img, mime, parcalar){
      // [RT SS FIX] RT (repost) ekran görüntüsü docx'te LİNKSİZ gelir (link gizli). link='' olunca görsel ''
      // anahtarına yazılıp ÇAKIŞIR, ayrıca cihazdanYukle/submitMod1 "if(lk && image_b64)" ile linksizi ATLAR
      // -> RT SS kaybolur, bölüm boş açılır. Çözüm: linksiz-görsele BENZERSİZ sentetik link (xmanual://) ver
      // -> görsel kendi anahtarına persist eder + ayrı öğe olur; group_override (başlıktaki @handle) RT yapanın
      // altında tutar. parcalar görsel-only -> link GÖRÜNMEZ (yalnız iç anahtar).
      // [FIX] Linksiz GÖRSEL (RT) VEYA linksiz NORMAL METİN -> benzersiz sentetik xmanual:// link. Aksi halde
      // havuz/overlay LINK-ANAHTARLI olduğundan (_ov.byLink[xOvKey(link)]) link='' öğeler çakışır/düşer ->
      // metin/görsel KAYBOLUR. Sentetik link = kendi anahtarına persist + ayrı öğe; link çıktıda GÖRÜNMEZ.
      var _metinVar = !!(parcalar && parcalar.length && parcalar.some(function (p) { return p && p.tur === 'metin'; }));
      if ((link == null || link === '') && (img || _metinVar)) { link = 'xmanual://rtss-' + _rtBaz + '-' + (++_rtSayac); }
      var o = { title: title, link: link, image_b64: img, image_mime: mime };
      var g = _grup(title);
      if (g) { o.group_override = g; }
      // v4.28: kaynak rapordaki link/gorsel sirasini KORU (asagida saptanan duzene gore).
      // parcaKur bu parcalar doluysa dokunmaz -> editor/docx kaynak sirayi aynen gosterir.
      if (parcalar && parcalar.length) { o.parcalar = parcalar; }
      return o;
    }
    var items = [];
    try {
      var doc = new DOMParser().parseFromString(html || '', 'text/html');
      var blocks = (doc && doc.body) ? doc.body.children : [];
      // v4.28: once bloklari DUZ bir belirtec akisina indir (h / img / link). Boylece
      // "link gorselin ustunde mi altinda mi" GLOBAL olarak saptanabilir (kullanici istegi).
      var toks = [];
      var _pushMetin = function (_t) { if (!_t) return; var _lt = toks[toks.length - 1]; if (_lt && _lt.t === 'metin') { _lt.text += '<br>' + _t; } else { toks.push({ t: 'metin', text: _t }); } };   // ardışık metin TEK parça; ayraç <br> (HTML'de \n görünmez -> paragraflar yapışıyordu). <br> editör+Word(w:br)+PDF'te satır sonu.
      var _pushBosSatir = function () { var _lt = toks[toks.length - 1]; if (_lt && _lt.t === 'metin') { _lt.text += '<br>'; } };   // [BOŞ SATIR] Word boş paragrafı (mammoth ignoreEmptyParagraphs:false ile <p></p>) -> mevcut metne +1 <br>; sonraki metin de <br> ekler -> aralarında BOŞ SATIR. (Baştaki/ardışıksız boş metin yoksa dokunmaz.)
      var _esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
      var _mkHtml = function (node) {   // blok içeriğini güvenli HTML'e çevir: yalnız <a href> ve <br> korunur, gerisi kaçışlı düz metin
        var _o = '', _ch = node.childNodes || [];
        for (var _c = 0; _c < _ch.length; _c++){
          var _n = _ch[_c];
          if (_n.nodeType === 3) { _o += _esc(_n.nodeValue || ''); }
          else if (_n.nodeType === 1) {
            var _tg = (_n.tagName || '').toLowerCase();
            if (_tg === 'br') { _o += '<br>'; }
            else if (_tg === 'a' && _n.getAttribute('href')) { _o += '<a href="' + _esc(_n.getAttribute('href')) + '">' + _esc(_n.textContent || '') + '</a>'; }
            else { _o += _mkHtml(_n); }
          }
        }
        return _o;
      };
      for (var i = 0; i < blocks.length; i++){
        var el = blocks[i];
        var tag = (el.tagName || '').toLowerCase();
        if (/^h[1-6]$/.test(tag)) { toks.push({ t: 'h', text: (el.textContent || '').trim() }); continue; }
        var a = el.querySelector ? el.querySelector('a[href]') : null;
        var img = el.querySelector ? el.querySelector('img') : null;
        if (a) {
          // [FIX p+a+txt] GörüntüX docx'inde bir <p> ya PERMALINK satırıdır (tüm metin <a> içinde = URL) ya da
          // içinde SATIR-İÇİ link olan TWEET METNİdir. Ayırt et: <a>'lar silinince metin KALIYORsa -> tweet metni
          // (metin parçası, satır-içi link korunur, AYRI link token ÜRETME -> öğe bölünmez). Kalmıyorsa -> permalink.
          var _disMetin = '';
          try {
            var _clone = el.cloneNode(true);
            var _as = _clone.querySelectorAll ? _clone.querySelectorAll('a[href]') : [];
            for (var _ai = 0; _ai < _as.length; _ai++){ if (_as[_ai] && _as[_ai].parentNode) _as[_ai].parentNode.removeChild(_as[_ai]); }
            _disMetin = (_clone.textContent || '').replace(/\s+/g, ' ').trim();
          } catch (e) {}
          if (_disMetin) { _pushMetin(_mkHtml(el).replace(/\s+/g, ' ').trim()); }   // tweet metni (satır-içi link gömülü) -> metin parçası
          else { toks.push({ t: 'link', href: (a.getAttribute('href') || '') }); }   // yalnız URL -> permalink link satırı
        } else if (img) {
          var src = img.getAttribute('src') || '';
          var ci = src.indexOf(',');
          if (src.indexOf('data:') === 0 && ci > 0) {
            var meta = src.slice(5, ci);            // "image/png;base64"
            toks.push({ t: 'img', mime: (meta.split(';')[0] || 'image/jpeg'), b64: src.slice(ci + 1) });
          }
        } else {
          // [FIX] NORMAL METİN: başlık/link/görsel olmayan düz metin paragrafı -> 'metin' token (kaçışlı HTML).
          // BOŞ paragraf (<p></p>) -> boş satır (_pushBosSatir); dolu -> metin.
          var _dz = _esc((el.textContent || '').replace(/\s+/g, ' ').trim());
          if (_dz) { _pushMetin(_dz); } else { _pushBosSatir(); }
        }
      }
      // v4.28: DUZEN SAPTAMA — ilk link, ilk gorselden ONCE mi geliyor? (basliklar sayilmaz)
      // Kullanici: "ilk linkin gorselin altinda mi ustunde mi oldugunu cozerek bolumle".
      var firstImg = -1, firstLink = -1;
      for (var t = 0; t < toks.length; t++){
        if (firstImg < 0 && toks[t].t === 'img') firstImg = t;
        if (firstLink < 0 && toks[t].t === 'link') firstLink = t;
      }
      var linkUst = (firstLink >= 0 && (firstImg < 0 || firstLink < firstImg));
      var curBaslik = '';
      // [FIX] Parçaları BELGE SIRASINDA biriktir -> 'metin' (normal metin) de dahil olur. gorsel/link marker'ları
      // öğe seviyesindeki link/img'den doldurulur (eski davranış birebir); metin parçası kendi metnini taşır.
      var _parcaCevir = function (par) { return par.map(function (p) { return p.tur === 'metin' ? { tur: 'metin', metin: p.metin } : { tur: p.tur }; }); };
      if (!linkUst) {
        // GORSEL-USTTE: [gorsel?][metin?][link] -> öğe; link öğeyi kapatır. Standalone görsel/metin kendi öğesi.
        var par = [], curImg = null, curMime = '', curLink = '';
        var _flushG = function () { if (!par.length) return; items.push(_oge(curBaslik, curLink, curImg, curMime, _parcaCevir(par))); par = []; curImg = null; curMime = ''; curLink = ''; };
        var _parLink = function () { for (var _z = 0; _z < par.length; _z++){ if (par[_z].tur === 'link') return true; } return false; };
        for (var j = 0; j < toks.length; j++){
          var tk = toks[j];
          // [FIX] Yeni öğe sınırı = GÖRSEL (veya başlık), link DEĞİL. Böylece [görsel][link][metin] sırası (tweet
          // metni linkten SONRA gelen metin parçası) tek öğede/doğru tweet'te kalır. Link ve metin akan öğeye
          // eklenir; bir sonraki görsel (ya da birikmiş linksiz-link) öğeyi kapatır.
          if (tk.t === 'h') { _flushG(); curBaslik = tk.text; }
          else if (tk.t === 'metin') { par.push({ tur: 'metin', metin: tk.text }); }
          else if (tk.t === 'link') { par.push({ tur: 'link' }); curLink = tk.href; }
          else if (tk.t === 'img') { if (curImg || _parLink()) _flushG(); par.push({ tur: 'gorsel' }); curImg = tk.b64; curMime = tk.mime; }
        }
        _flushG();
      } else {
        // LINK-USTTE: [link][metin?][gorsel?] -> öğe; görsel öğeyi kapatır. Linksiz görsel/metin kendi öğesi.
        var parL = [], curLinkH = '', curImgL = null, curMimeL = '';
        var _flushL = function () { if (!parL.length) return; items.push(_oge(curBaslik, curLinkH, curImgL, curMimeL, _parcaCevir(parL))); parL = []; curLinkH = ''; curImgL = null; curMimeL = ''; };
        for (var j2 = 0; j2 < toks.length; j2++){
          var tk2 = toks[j2];
          if (tk2.t === 'h') { _flushL(); curBaslik = tk2.text; }
          else if (tk2.t === 'metin') { parL.push({ tur: 'metin', metin: tk2.text }); }
          else if (tk2.t === 'link') { if (curLinkH || parL.some(function (p) { return p.tur === 'link'; })) _flushL(); parL.push({ tur: 'link' }); curLinkH = tk2.href; }
          else if (tk2.t === 'img') { parL.push({ tur: 'gorsel' }); curImgL = tk2.b64; curMimeL = tk2.mime; _flushL(); }
        }
        _flushL();
      }
    } catch (e) {}
    return items;
  }
  function _wdNaturalKey(s){
    return String(s == null ? '' : s).split(/(\d+)/).map(function(t){
      return /^\d+$/.test(t) ? parseInt(t, 10) : t.toLowerCase();
    });
  }
  function _wdNaturalCmp(a, b){
    var ka = _wdNaturalKey(a), kb = _wdNaturalKey(b), n = Math.max(ka.length, kb.length);
    for (var i = 0; i < n; i++){
      var x = ka[i], y = kb[i];
      if (x === undefined) return -1;
      if (y === undefined) return 1;
      if (typeof x === 'number' && typeof y === 'number') { if (x !== y) return x - y; }
      else { var xs = String(x), ys = String(y); if (xs !== ys) return xs < ys ? -1 : 1; }
    }
    return 0;
  }
  function _wdNormLink(link){
    // Sunucu upload_format dedup ikizi: link.strip().lower().split('?')[0].rstrip('/')
    return String(link == null ? '' : link).trim().toLowerCase().split('?')[0].replace(/\/+$/, '');
  }
  // [ILERLEME DONMA FIX] Mammoth'u Web Worker'da calistir -> agir ayristirma ANA-THREAD'i bloke etmez
  // (ilerleme cubugu + UI donmaz). Worker kurulamazsa (eski tarayici) ana-thread'e duser.
  function _mwCreate(){ try{ return new Worker('/x-mammoth-worker.js'); }catch(e){ return null; } }
  function _mwConvert(worker, buf, timeoutMs){
    return new Promise(function(resolve, reject){
      var id = 'm' + Date.now() + '_' + Math.round(Math.random()*1e6), done = false;
      var to = setTimeout(function(){ if(!done){ done=true; try{ worker.removeEventListener('message', onMsg); }catch(e){} reject(new Error('Word okuma zaman asimi (' + Math.round(timeoutMs/1000) + 'sn)')); } }, timeoutMs);
      function onMsg(ev){ var d = ev.data || {}; if(d.id !== id || done) return; done = true; clearTimeout(to); try{ worker.removeEventListener('message', onMsg); }catch(e){} if(d.ok) resolve(d.html || ''); else reject(new Error(d.error || 'Word okuma hatasi')); }
      worker.addEventListener('message', onMsg);
      // KOPYA (transfer DEGIL): buf ana-thread'te KALSIN -> worker hata verirse ana-thread'e dusebilelim.
      try{ worker.postMessage({ id: id, buf: buf }); }catch(e2){ clearTimeout(to); reject(e2); }
    });
  }
  async function clientWordDuzenle(files, opts){
    var _TL = function(m, l){ try{ if(window.xTeshisLog) window.xTeshisLog(m, l); }catch(e){} };   // /teshis logu
    var _t0 = Date.now();
    var _worker = _mwCreate();
    _TL('[word] worker: ' + (_worker ? 'AKTIF (ana-thread serbest)' : 'yok -> ana-thread'));
    var arr = Array.prototype.slice.call(files || []).filter(function(f){ return f && f.name; });
    arr.sort(function(a, b){ return _wdNaturalCmp(a.name || '', b.name || ''); });
    _TL('[word] basladi: ' + arr.length + ' dosya [' + arr.map(function(f){ return (f.name || '') + '(' + Math.round((f.size||0)/1024) + 'KB)'; }).join(', ') + ']');
    // [İLERLEME] Paylaşılan GERÇEK ilerleme durumu -> hem alttaki format çubuğu hem "Dosya açılıyor" toast'ı bunu okur
    // (sahte ease-out YOK: zaman-tahmini + dosya-adımı). Worker ana-thread'i serbest tuttuğu için interval'lar akar.
    try {
      var _tb = arr.reduce(function(a,f){ return a + (f.size||0); }, 0);
      window.__wdProg = { t0: Date.now(), estMs: Math.max(3000, Math.round(_tb/1048576*620) + arr.length*700), biten: 0, say: arr.length || 1 };
    } catch (e) {}
    var allItems = [], fileStats = [], totalLinks = 0;
    for (var i = 0; i < arr.length; i++){
      try { if (window.__wdProg) window.__wdProg.biten = i; } catch (e) {}
      try { if (window.xFmtDosya) window.xFmtDosya(i, arr.length, arr[i].name); } catch (e) {}
      // Ağır parse ana-thread'i bloke etmeden ÖNCE "dosya i işleniyor" metni boyansın (çift rAF = bir paint).
      try { await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); } catch (e) {}
      var f = arr[i], items = [], _ft = Date.now();
      try {
        var buf = await f.arrayBuffer();
        // mammoth CDN'den yuklu; erisilemezse hang etmesin diye timeout. 230 sayfa gibi BUYUK .docx 20sn'yi
        // asabiliyordu -> timeout -> items bos -> "icerik okunamadi". Timeout dosya boyutuna gore (12sn/MB,
        // min 30sn, max 240sn) -> buyuk dosyaya yeter, yine de sonsuz asilmaz.
        var _tmo = Math.min(240000, Math.max(30000, Math.round((buf.byteLength||0)/1024/1024) * 12000));
        var _html = null, _anaThread = !_worker;
        if (_worker) {
          try { _html = await _mwConvert(_worker, buf, _tmo); }   // WORKER: agir ayristirma ana-thread'i BLOKE ETMEZ -> ilerleme donmaz
          catch (werr) {
            if (/zaman asimi/i.test(werr && werr.message || '')) throw werr;   // timeout -> ana-thread de asar, dusme
            _TL('[word] worker hata, ana-thread fallback: ' + (werr && werr.message || werr), 'error');
            _anaThread = true;   // worker uyumsuz -> bu dosyada ana-thread (buf kopyalandi, elimizde)
          }
        }
        if (_anaThread) {
          var mres = await Promise.race([
            mammoth.convertToHtml({ arrayBuffer: buf }, { ignoreEmptyParagraphs: false }),
            new Promise(function (_r, rej) { setTimeout(function () { rej(new Error('Word okuma zaman asimi (' + Math.round(_tmo/1000) + 'sn)')); }, _tmo); })
          ]);
          _html = (mres || {}).value || '';
        }
        items = xParseReportHtml(_html || '');
        _TL('[word] "' + (f.name||'') + '" -> ' + items.length + ' oge (' + (Date.now()-_ft) + 'ms)');
      } catch (e) { items = []; _TL('[word] "' + (f.name||'') + '" HATA: ' + (e && e.message ? e.message : e) + ' (' + (Date.now()-_ft) + 'ms)', 'error'); }
      var lc = 0;
      for (var j = 0; j < items.length; j++){ if (items[j].link) lc++; }
      totalLinks += lc;
      fileStats.push({ filename: f.name, link_count: lc });
      allItems = allItems.concat(items);
    }
    try { if (_worker) _worker.terminate(); } catch (e) {}   // worker isi bitti
    if (allItems.length === 0) {
      _TL('[word] TUM dosyalardan 0 oge okundu -> hata', 'error');
      throw new Error('Yuklenen dosyalardan icerik okunamadi (Word bicimi taninmadi, cok buyuk ya da bos).');
    }
    var seen = {}, deduped = [];
    for (var k = 0; k < allItems.length; k++){
      var it = allItems[k];
      if (it.link) { var nk = _wdNormLink(it.link); if (seen[nk]) continue; seen[nk] = true; }
      deduped.push(it);
    }
    var outputLinks = 0; for (var s in seen) { if (seen.hasOwnProperty(s)) outputLinks++; }
    _TL('[word] toplam ' + allItems.length + ' oge -> dedup ' + deduped.length + '; blob uretiliyor...');
    try { if (window.__wdProg) window.__wdProg.biten = arr.length; } catch (e) {}   // tüm dosyalar bitti -> taban yüksek
    try { if (window.xFmtDosya) window.xFmtDosya(arr.length, arr.length, ''); } catch (e) {}
    try { if (window.xFmtDurum) window.xFmtDurum('Rapor oluşturuluyor (' + deduped.length + ' bölüm)...'); } catch (e) {}
    try { await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); } catch (e) {}
    var _bt = Date.now();
    var blob = await generateBlob(opts, deduped);
    _TL('[word] BITTI: blob ' + (blob && blob.size ? Math.round(blob.size/1024) + 'KB' : '?') + ' (blob ' + (Date.now()-_bt) + 'ms, toplam ' + (Date.now()-_t0) + 'ms)');
    // __wdProg TEMIZLENMEZ: biten=say ile ~%97'de kalır (toast/çubuk geri gitmesin); sonraki çağrı başında ezilir.
    // items: Kayitli Rapor olarak kaydetmek icin (submitMod1 'Kaydet ve Indir' yolu).
    return { blob: blob, items: deduped, totalLinks: totalLinks, outputLinks: outputLinks, fileStats: fileStats };
  }

  window.XLocalDocx = { generateBlob: generateBlob, clientWordDuzenle: clientWordDuzenle, parseReportHtml: xParseReportHtml };
})();

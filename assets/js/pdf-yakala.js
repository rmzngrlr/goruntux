
(function(){
  "use strict";
  if(window.__VIDEO_MODE) return;
  if(window.__xPdfYakalaKur) return; window.__xPdfYakalaKur=true;
  // [PDF KIRP = WEBSHOT] Kirpma UX'i webshot (webshot.js kirpUIKur) ile BIREBIR: canvas tabanli,
  // disi dim+blur, 3x3 izgara, 4 kose + 4 kenar tutamaci, kenar/kose resize + ici-surukle tasi,
  // Shift=oran kilidi, WxH etiketi, ok-tuslari ince ayar, kenar auto-scroll. Fark: PDF cok-sayfa (nav).
  var KABA=false; try{ KABA=!!(window.matchMedia && matchMedia("(pointer:coarse)").matches); }catch(e){}
  function lib(){ try{ return window.pdfjsLib||null; }catch(e){ return null; } }
  // [BOS SECIM] PDF overlay'inde kirp secimi BASTAN BOS gelsin (surukle ile olustur); '0' -> eski tum-sayfa secili.
  function _bosSecimVar(){ try{ return localStorage.getItem("x_pdf_bos_secim")!=="0"; }catch(e){ return true; } }
  function _viewHafizaAcik(){ try{ return localStorage.getItem("x_pdf_view_hafiza")!=="0"; }catch(e){ return true; } }   // [VIEW HAFIZA] gorsel modda sayfa-ici scroll+zoom konumunu hatirla (0=kapali)
  function stil(){ if(document.getElementById("x-pdfy-stil")) return; var s=document.createElement("style"); s.id="x-pdfy-stil"; s.textContent=[
    ".x-pdfy-ov{position:fixed;inset:0;z-index:2147483600;background:rgba(10,14,20,.97);display:flex;flex-direction:column;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;}",
    ".x-pdfy-ust{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:8px 14px;background:rgba(0,0,0,.35);color:#e7e9ea;font-size:13px;font-weight:600;user-select:none;flex-wrap:wrap;justify-content:center;}",
    ".x-pdfy-logo{background:#1d9bf0;color:#fff;font-weight:800;padding:2px 8px;border-radius:6px;}",
    ".x-pdfy-sar{flex:1 1 auto;width:100%;overflow:auto;background:#000;text-align:center;}",
    ".x-pdfy-sar canvas{display:block;margin:0 auto;touch-action:none;cursor:crosshair;}",
    ".x-pdfy-alt{flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:10px;padding:8px;background:rgba(0,0,0,.35);flex-wrap:wrap;}",
    ".x-pdfy-btn{border:0;border-radius:10px;padding:9px 16px;font:700 13px -apple-system,Segoe UI,Arial;cursor:pointer;background:#1d9bf0;color:#fff;}",
    ".x-pdfy-btn.ikc{background:#1c2732;color:#e7e9ea;font-weight:600;}",
    ".x-pdfy-btn.aktif{background:#1d9bf0 !important;color:#fff !important;}",
    ".x-pdfy-btn:disabled{opacity:.4;cursor:default;}",
    ".x-pdfy-btn:hover:not(:disabled){filter:brightness(1.1);}",
    ".x-pdfy-ip{font:600 12px -apple-system;color:#9fb3c2;}",
    ".x-pdfy-yuk{color:#cfe0ee;font:600 14px -apple-system;padding:44px 60px;text-align:center;}"
  ].join(""); document.head.appendChild(s); }

  var ov=null, sar=null, canvas=null, ctx=null, blurCv=null, srcCv=null, _resizeH=null;
  var pdfDoc=null, pageNo=1, numPages=0, _src="", busy=false, _mode="";   // _mode='gorsel' -> kirpilan editorde o bolumun gorseli (addToPool DEGIL)
  var iw=0, ih=0, scale=1, cw=0, ch=0, crop={x:0,y:0,w:0,h:0}, drag=null;
  // [OGE SEC] webshot "Oge Sec" PDF esdegeri: metin-blok tespiti (getTextContent) VEYA taranmis PDF icin
  // whitespace-fallback; hover=vurgu, tik=kirp kutusunu o bloga oturt. Bayrak x_pdf_ogesec (0=kapali).
  var _curPage=null, _curVp=null, _ogeModu=false, _bloklar=null, _hoverBlok=null, _blokMesgul=false, _zoom=1;
  var _restoreView=null;   // [VIEW HAFIZA] ac()'ta kurulur; sayfaCiz TEK seferlik uygular (kaldigi scroll+zoom)
  // [VIEW HAFIZA] gosterilen icerik-uzayi merkez noktasini (cx,cy = kaynak-piksel) + zoom'u oturum hafizasina yaz.
  // Merkez-nokta + zoom-carpani kullanildigi icin viewport genisligi/zoom farklarina dayaniklidir (bkz _zoomSet matematigi).
  function _viewKaydet(){ try{ if(_mode!=="gorsel"||!_viewHafizaAcik()||!sar) return; var mT=sar.scrollHeight-sar.clientHeight, mL=sar.scrollWidth-sar.clientWidth; window.__xPdfSonZoom=(_zoom||1); window.__xPdfSonFTop=(mT>0?Math.min(1,Math.max(0,sar.scrollTop/mT)):0); window.__xPdfSonFLeft=(mL>0?Math.min(1,Math.max(0,sar.scrollLeft/mL)):0); }catch(e){} }

  function S(v){ return v*scale; } function U(v){ return v/scale; }
  function kapat(){ try{ document.removeEventListener("keydown", kd, true); }catch(e){} try{ if(_resizeH) window.removeEventListener("resize", _resizeH); }catch(e){} _resizeH=null; try{ if(ov) ov.remove(); }catch(e){} ov=null; canvas=null; ctx=null; srcCv=null; blurCv=null; pdfDoc=null; drag=null; }

  // [UZUN SAYFA FIX] Temel olcek = GENISLIGE sigdir (dikey KAYDIRILABILIR). Eskiden yukseklige de sigdiriyordu ->
  // asiri uzun sayfa (or. 1350x12000) ince serit olup okunamiyordu. Artik tam genislik + dikey scroll + zoom.
  function _fitW(){ var availW=(sar.clientWidth||document.documentElement.clientWidth||window.innerWidth)-2; var s=Math.min(availW/iw, 1); return (s>0)?s:0.1; }
  function _olcekle(){
    var base=_fitW();
    scale=base*(_zoom||1);
    scale=Math.min(scale, 16000/iw, 16000/ih);   // tek-canvas boyut limiti (asiri uzun/yuksek zoom)
    if(!(scale>0)) scale=base;
    cw=Math.max(1,Math.round(iw*scale)); ch=Math.max(1,Math.round(ih*scale));
    canvas.width=cw; canvas.height=ch;
  }
  function _zoomLbl(){ try{ var e=ov.querySelector(".x-pdfy-zlbl"); if(e) e.textContent=Math.round((_zoom||1)*100)+"%"; }catch(x){} }
  function _zoomSet(z){
    if(!canvas||!srcCv) return;
    var old=scale||1;
    var cx=(sar.scrollLeft+sar.clientWidth/2)/old, cy=(sar.scrollTop+sar.clientHeight/2)/old;   // merkezdeki kaynak noktayi koru
    _zoom=Math.max(0.25, Math.min(5, z));
    _olcekle(); blurGuncelle(); ciz(); _zoomLbl();
    try{ sar.scrollLeft=cx*scale-sar.clientWidth/2; sar.scrollTop=cy*scale-sar.clientHeight/2; }catch(e){}
    try{ _viewKaydet(); }catch(e){}   // [VIEW HAFIZA] zoom degisince konumu hatirla
  }
  function blurGuncelle(){ try{ blurCv.width=cw; blurCv.height=ch; var bl=Math.max(3,Math.round(Math.min(cw,ch)*0.012)); var bx=blurCv.getContext("2d"); bx.filter="blur("+bl+"px)"; bx.drawImage(srcCv,0,0,cw,ch); bx.filter="none"; }catch(e){} }
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function ciz(){
    if(!ctx||!srcCv) return;
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cw,ch); ctx.drawImage(srcCv,0,0,cw,ch);
    if(_ogeModu){
      if(_bloklar){ ctx.strokeStyle="rgba(29,155,240,0.35)"; ctx.lineWidth=1; for(var _bi=0;_bi<_bloklar.length;_bi++){ var _bk=_bloklar[_bi]; ctx.strokeRect(S(_bk.x),S(_bk.y),S(_bk.w),S(_bk.h)); } }
      if(_hoverBlok){ var _hb=_hoverBlok; ctx.fillStyle="rgba(29,155,240,0.22)"; ctx.fillRect(S(_hb.x),S(_hb.y),S(_hb.w),S(_hb.h)); ctx.strokeStyle="#1d9bf0"; ctx.lineWidth=2; ctx.strokeRect(S(_hb.x),S(_hb.y),S(_hb.w),S(_hb.h)); }
      return;
    }
    if(crop.w<1 || crop.h<1) return;   // [BOS SECIM] secim yok -> temiz sayfa (dim/tutamac/etiket cizme)
    var kx=S(crop.x), ky=S(crop.y), kw=S(crop.w), kh=S(crop.h);
    ctx.save(); ctx.beginPath(); ctx.rect(0,0,cw,ch); ctx.rect(kx,ky,kw,kh); ctx.clip("evenodd");
    ctx.drawImage(blurCv,0,0); ctx.fillStyle="rgba(0,0,0,0.30)"; ctx.fillRect(0,0,cw,ch); ctx.restore();
    if(kw>26 && kh>26){
      ctx.strokeStyle="rgba(255,255,255,0.38)"; ctx.lineWidth=1; ctx.beginPath();
      ctx.moveTo(kx+kw/3,ky); ctx.lineTo(kx+kw/3,ky+kh); ctx.moveTo(kx+2*kw/3,ky); ctx.lineTo(kx+2*kw/3,ky+kh);
      ctx.moveTo(kx,ky+kh/3); ctx.lineTo(kx+kw,ky+kh/3); ctx.moveTo(kx,ky+2*kh/3); ctx.lineTo(kx+kw,ky+2*kh/3); ctx.stroke();
    }
    ctx.strokeStyle="#fff"; ctx.lineWidth=1.5; ctx.strokeRect(kx,ky,kw,kh);
    var hs=5; ctx.fillStyle="#fff";
    [[crop.x,crop.y],[crop.x+crop.w,crop.y],[crop.x,crop.y+crop.h],[crop.x+crop.w,crop.y+crop.h]].forEach(function(c){ ctx.fillRect(S(c[0])-hs,S(c[1])-hs,hs*2,hs*2); });
    var b2=9;
    ctx.fillRect(kx+kw/2-b2,ky-2,b2*2,4); ctx.fillRect(kx+kw/2-b2,ky+kh-2,b2*2,4);
    ctx.fillRect(kx-2,ky+kh/2-b2,4,b2*2); ctx.fillRect(kx+kw-2,ky+kh/2-b2,4,b2*2);
    var lbl=Math.round(crop.w)+" x "+Math.round(crop.h);
    ctx.font="bold 12px -apple-system,Segoe UI,Arial"; ctx.textBaseline="middle"; ctx.textAlign="left";
    var tw=ctx.measureText(lbl).width, pw=tw+14, ph=22, lx=kx, ly=ky-6-ph/2; if(ly-ph/2<2) ly=ky+6+ph/2;
    ctx.fillStyle="rgba(17,24,36,0.92)"; rr(ctx,lx,ly-ph/2,pw,ph,5); ctx.fill(); ctx.fillStyle="#fff"; ctx.fillText(lbl,lx+7,ly+0.5);
  }
  function cropTut(p){
    var t=(KABA?16:12)/scale;
    var kose=[["x","y",crop.x,crop.y],["xw","y",crop.x+crop.w,crop.y],["x","yh",crop.x,crop.y+crop.h],["xw","yh",crop.x+crop.w,crop.y+crop.h]];
    for(var i=0;i<kose.length;i++){ if(Math.abs(p.x-kose[i][2])<=t && Math.abs(p.y-kose[i][3])<=t) return {kose:kose[i][0]+"_"+kose[i][1]}; }
    var inX=(p.x>=crop.x-t && p.x<=crop.x+crop.w+t), inY=(p.y>=crop.y-t && p.y<=crop.y+crop.h+t);
    if(inX && Math.abs(p.y-crop.y)<=t) return {kenar:"n"};
    if(inX && Math.abs(p.y-(crop.y+crop.h))<=t) return {kenar:"s"};
    if(inY && Math.abs(p.x-crop.x)<=t) return {kenar:"w"};
    if(inY && Math.abs(p.x-(crop.x+crop.w))<=t) return {kenar:"e"};
    if(p.x>=crop.x && p.x<=crop.x+crop.w && p.y>=crop.y && p.y<=crop.y+crop.h) return {tasi:true};
    return null;
  }
  function imlec(m){ if(!m) return "crosshair"; if(m.tasi) return "move"; if(m.kenar) return (m.kenar==="n"||m.kenar==="s")?"ns-resize":"ew-resize"; if(m.kose) return (m.kose==="x_y"||m.kose==="xw_yh")?"nwse-resize":"nesw-resize"; return "crosshair"; }
  function noktaSrc(e){ var r=canvas.getBoundingClientRect(); return {x:U(e.clientX-r.left), y:U(e.clientY-r.top)}; }
  function pd(e){
    if(e.button!=null && e.button!==0) return;
    e.preventDefault();
    if(_ogeModu){ var _pb=noktaSrc(e); var _hb=_blokBul(_pb); if(_hb){ var _pd2=6; var _nx=Math.max(0,_hb.x-_pd2), _ny=Math.max(0,_hb.y-_pd2); crop={x:_nx, y:_ny, w:Math.min(iw-_nx,_hb.w+_pd2*2), h:Math.min(ih-_ny,_hb.h+_pd2*2)}; } _ogeSecKapat(); ciz(); return; }
    var p=noktaSrc(e), ct=(crop.w<2||crop.h<2)?null:cropTut(p);   // [BOS SECIM] secim yokken tik = DAIMA taze kutu (tutamac/tasima arama)
    if(ct) drag={mod:ct,sx:p.x,sy:p.y,o:{x:crop.x,y:crop.y,w:crop.w,h:crop.h}};
    else { crop={x:p.x,y:p.y,w:0,h:0}; drag={mod:{kose:"xw_yh"},sx:p.x,sy:p.y,o:{x:p.x,y:p.y,w:0,h:0}}; }
    try{ canvas.setPointerCapture(e.pointerId); }catch(_){} ciz();
  }
  function pm(e){
    if(_ogeModu){ var _pp=noktaSrc(e); var _hb=_blokBul(_pp); if(_hb!==_hoverBlok){ _hoverBlok=_hb; ciz(); } if(canvas) canvas.style.cursor=_hb?"pointer":"crosshair"; return; }
    if(drag){ var cr=sar.getBoundingClientRect(); if(e.clientY>cr.bottom-26 && sar.scrollTop<sar.scrollHeight-sar.clientHeight) sar.scrollTop+=16; else if(e.clientY<cr.top+26 && sar.scrollTop>0) sar.scrollTop-=16; }
    var p=noktaSrc(e);
    if(!drag){ if(canvas) canvas.style.cursor=imlec(cropTut(p)); return; }
    var m=drag.mod, b=drag.o;
    if(m.tasi){ crop.x=b.x+(p.x-drag.sx); crop.y=b.y+(p.y-drag.sy); crop.x=Math.max(0,Math.min(crop.x,Math.max(0,iw-crop.w))); crop.y=Math.max(0,Math.min(crop.y,Math.max(0,ih-crop.h))); }
    else {
      var x1=b.x, y1=b.y, x2=b.x+b.w, y2=b.y+b.h;
      if(m.kenar){ if(m.kenar==="w") x1=p.x; else if(m.kenar==="e") x2=p.x; else if(m.kenar==="n") y1=p.y; else if(m.kenar==="s") y2=p.y; }
      else {
        var movR=(m.kose.indexOf("xw")===0), movB=(m.kose.indexOf("yh")>=0), nx=p.x, ny=p.y;
        if(e.shiftKey && b.w>0 && b.h>0){ var ax=movR?b.x:(b.x+b.w), ay=movB?b.y:(b.y+b.h), ar=b.w/b.h, rw=Math.abs(nx-ax), rh=Math.abs(ny-ay), w2, h2; if(rw/ar>=rh){ w2=rw; h2=rw/ar; } else { h2=rh; w2=rh*ar; } nx=ax+(movR?1:-1)*w2; ny=ay+(movB?1:-1)*h2; }
        if(movR) x2=nx; else x1=nx; if(movB) y2=ny; else y1=ny;
      }
      crop.x=Math.min(x1,x2); crop.y=Math.min(y1,y2); crop.w=Math.abs(x2-x1); crop.h=Math.abs(y2-y1);
      crop.x=Math.max(0,Math.min(crop.x,iw)); crop.y=Math.max(0,Math.min(crop.y,ih));
      crop.w=Math.max(1,Math.min(crop.w,iw-crop.x)); crop.h=Math.max(1,Math.min(crop.h,ih-crop.y));
    }
    ciz();
  }
  function pu(e){ drag=null; try{ canvas.releasePointerCapture(e.pointerId); }catch(_){} }
  // ===== [OGE SEC] blok tespiti + hover/snap =====
  function _ogeSecVar(){ try{ return localStorage.getItem("x_pdf_ogesec")!=="0"; }catch(e){ return true; } }
  function _blokBul(p){
    if(!_bloklar||!_bloklar.length) return null;
    var best=null, bestA=Infinity;
    for(var i=0;i<_bloklar.length;i++){ var b=_bloklar[i];
      if(p.x>=b.x && p.x<=b.x+b.w && p.y>=b.y && p.y<=b.y+b.h){ var a=b.w*b.h; if(a<bestA){ bestA=a; best=b; } }
    }
    return best;
  }
  function _blokHint(){ try{ var h=ov.querySelector(".x-pdfy-hint"); if(h) h.textContent = _ogeModu ? "Öğe Seç: içeriğe tıkla = o bloğu kırpma kutusuna oturt (Esc = iptal)" : "Sürükle = seç · köşe/kenar = boyutlandır · içini sürükle = taşı · seçimsiz = tüm sayfa"; }catch(e){} }
  function _ogeSecKapat(){ _ogeModu=false; _hoverBlok=null; try{ var b=ov.querySelector(".x-pdfy-oge"); if(b) b.classList.remove("aktif"); }catch(e){} if(canvas) canvas.style.cursor="crosshair"; _blokHint(); }
  // Metinli PDF: getTextContent -> metin parcalarini satir, satirlari paragraf-blogu olarak grupla (SRC px).
  async function _blokTextHesapla(){
    try{
      var L=lib(); if(!L||!L.Util||!_curPage||!_curVp) return null;
      var tc=await _curPage.getTextContent();
      var items=(tc&&tc.items)||[], runs=[];
      for(var i=0;i<items.length;i++){ var it=items[i];
        if(!it.str || !it.str.trim() || !it.transform) continue;
        var tx=L.Util.transform(_curVp.transform, it.transform);
        var fh=Math.hypot(tx[2],tx[3]) || Math.abs(tx[3]) || 10;
        var w=(it.width||0)*_curVp.scale; if(w<=0) w=fh*0.5;
        runs.push({x:tx[4], y:tx[5]-fh, w:w, h:fh});
      }
      if(runs.length<2) return null;
      runs.sort(function(a,b){ return (a.y-b.y)||(a.x-b.x); });
      var lines=[];
      for(var r=0;r<runs.length;r++){ var ru=runs[r], placed=false;
        for(var l=lines.length-1;l>=0 && l>=lines.length-4;l--){ var ln=lines[l];
          if(Math.abs((ru.y+ru.h/2)-(ln.y+ln.h/2)) < Math.max(ru.h,ln.h)*0.6){
            var nx=Math.min(ln.x,ru.x), ny=Math.min(ln.y,ru.y), nr=Math.max(ln.x+ln.w,ru.x+ru.w), nb=Math.max(ln.y+ln.h,ru.y+ru.h);
            ln.x=nx; ln.y=ny; ln.w=nr-nx; ln.h=nb-ny; placed=true; break;
          }
        }
        if(!placed) lines.push({x:ru.x,y:ru.y,w:ru.w,h:ru.h});
      }
      lines.sort(function(a,b){ return a.y-b.y; });
      var hs=lines.map(function(l){return l.h;}).sort(function(a,b){return a-b;});
      var medH=hs[Math.floor(hs.length/2)]||12;
      // [INCE BLOK] Paragraf kirilimi UYARLANABILIR: ardisik satir bosluklarinin MEDYANI = tipik satir araligi;
      // bundan belirgin BUYUK boslukta bol -> navbar/baslik/her paragraf AYRI blok (siki satirlar yine birlesir).
      var gaps=[]; for(var g=1;g<lines.length;g++){ var gp=lines[g].y-(lines[g-1].y+lines[g-1].h); if(gp>=0) gaps.push(gp); }
      gaps.sort(function(a,b){return a-b;});
      var medGap=gaps.length?gaps[Math.floor(gaps.length/2)]:medH*0.3;
      var splitThr=Math.max(medH*0.45, medGap*1.7);
      var blocks=[], cur=null;
      for(var li=0;li<lines.length;li++){ var l2=lines[li];
        if(cur){ var vGap=l2.y-(cur.y+cur.h), xo=Math.min(cur.x+cur.w,l2.x+l2.w)-Math.max(cur.x,l2.x);
          if(vGap<=splitThr && vGap>-medH*0.6 && xo>Math.min(cur.w,l2.w)*0.1){
            var bx=Math.min(cur.x,l2.x), by=Math.min(cur.y,l2.y), br=Math.max(cur.x+cur.w,l2.x+l2.w), bb=Math.max(cur.y+cur.h,l2.y+l2.h);
            cur.x=bx; cur.y=by; cur.w=br-bx; cur.h=bb-by; continue;
          }
        }
        cur={x:l2.x,y:l2.y,w:l2.w,h:l2.h}; blocks.push(cur);
      }
      blocks=blocks.filter(function(b){ return b.w>4 && b.h>4; });
      return blocks.length?blocks:null;
    }catch(e){ return null; }
  }
  // Taranmis/goruntu PDF (metin yok): kucuk olcekte ink-profili ile satir bantlari -> sutun bloklari (SRC px).
  function _blokWhitespaceHesapla(){
    try{
      if(!srcCv) return [];
      var sw=160, sh=Math.max(1,Math.round(sw*ih/iw));
      var tmp=document.createElement("canvas"); tmp.width=sw; tmp.height=sh;
      var tcx=tmp.getContext("2d"); tcx.drawImage(srcCv,0,0,sw,sh);
      var d=tcx.getImageData(0,0,sw,sh).data;
      function dark(i){ return d[i+3]>10 && (d[i]<235||d[i+1]<235||d[i+2]<235); }
      var rowInk=[]; for(var y=0;y<sh;y++){ var cnt=0; for(var x=0;x<sw;x++){ if(dark((y*sw+x)*4)) cnt++; } rowInk[y]=cnt; }
      var bands=[], st=-1;
      for(var y2=0;y2<sh;y2++){ var on=rowInk[y2]>0; if(on&&st<0) st=y2; else if(!on&&st>=0){ bands.push([st,y2-1]); st=-1; } }
      if(st>=0) bands.push([st,sh-1]);
      // [INCE BLOK] Satir bantlarini UYARLANABILIR grupla: ardisik bant bosluklarinin medyani = tipik satir araligi;
      // yalniz bundan kucuk boslukta birlestir -> navbar/baslik/paragraf AYRI kalir.
      var bgaps=[]; for(var g=1;g<bands.length;g++){ var gp=bands[g][0]-bands[g-1][1]; if(gp>=0) bgaps.push(gp); }
      bgaps.sort(function(a,b){return a-b;});
      var medBGap=bgaps.length?bgaps[Math.floor(bgaps.length/2)]:2, gapThr=Math.max(2, medBGap*1.4);
      var mb=[]; for(var b=0;b<bands.length;b++){ if(mb.length && bands[b][0]-mb[mb.length-1][1]<=gapThr) mb[mb.length-1][1]=bands[b][1]; else mb.push(bands[b].slice()); }
      var sbx=iw/sw, sby=ih/sh, blocks=[];
      for(var bi=0;bi<mb.length;bi++){ var y0=mb[bi][0], y1=mb[bi][1], colInk=[];
        for(var xx=0;xx<sw;xx++){ var c2=0; for(var yy=y0;yy<=y1;yy++){ if(dark((yy*sw+xx)*4)) c2++; } colInk[xx]=c2; }
        var cols=[], cst=-1;
        for(var xx2=0;xx2<sw;xx2++){ var con=colInk[xx2]>0; if(con&&cst<0) cst=xx2; else if(!con&&cst>=0){ cols.push([cst,xx2-1]); cst=-1; } }
        if(cst>=0) cols.push([cst,sw-1]);
        var cm=[]; for(var c=0;c<cols.length;c++){ if(cm.length && cols[c][0]-cm[cm.length-1][1]<=3) cm[cm.length-1][1]=cols[c][1]; else cm.push(cols[c].slice()); }
        for(var cc=0;cc<cm.length;cc++){ var x0=cm[cc][0], x1=cm[cc][1]; blocks.push({x:x0*sbx, y:y0*sby, w:(x1-x0+1)*sbx, h:(y1-y0+1)*sby}); }
      }
      return blocks.filter(function(b){ return b.w>8 && b.h>8; });
    }catch(e){ return []; }
  }
  async function _ogeSecAc(){
    if(_ogeModu){ _ogeSecKapat(); ciz(); return; }
    if(_blokMesgul || !srcCv) return;
    _blokMesgul=true;
    try{ if(!_bloklar){ var bl=await _blokTextHesapla(); if(!bl||!bl.length){ bl=_blokWhitespaceHesapla(); } _bloklar=bl||[]; } }
    catch(e){ _bloklar=_bloklar||[]; }
    _blokMesgul=false;
    if(!_bloklar.length){ try{ if(window.showToast) window.showToast("Bu sayfada seçilebilir öğe bulunamadı — elle kırpabilirsin.","info"); }catch(e){} return; }
    _ogeModu=true; _hoverBlok=null;
    try{ var b=ov.querySelector(".x-pdfy-oge"); if(b) b.classList.add("aktif"); }catch(e){}
    if(canvas) canvas.style.cursor="pointer"; _blokHint(); ciz();
  }
  function kd(e){
    if(!ov) return;
    if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); if(_ogeModu){ _ogeSecKapat(); ciz(); } else { kapat(); } return; }
    if(e.key==="Enter"){ e.preventDefault(); e.stopPropagation(); ekle(); return; }
    if(!e.ctrlKey && !e.metaKey && (e.key==="+"||e.key==="=")){ e.preventDefault(); e.stopPropagation(); _zoomSet((_zoom||1)*1.25); return; }
    if(!e.ctrlKey && !e.metaKey && (e.key==="-"||e.key==="_")){ e.preventDefault(); e.stopPropagation(); _zoomSet((_zoom||1)/1.25); return; }
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"||e.key==="ArrowUp"||e.key==="ArrowDown"){
      e.preventDefault(); e.stopPropagation();
      var st=e.shiftKey?10:1, dx=(e.key==="ArrowLeft"?-st:(e.key==="ArrowRight"?st:0)), dy=(e.key==="ArrowUp"?-st:(e.key==="ArrowDown"?st:0));
      crop.x=Math.max(0,Math.min(crop.x+dx,iw-crop.w)); crop.y=Math.max(0,Math.min(crop.y+dy,ih-crop.h)); ciz();
    }
  }
  function kur(){
    stil();
    ov=document.createElement("div"); ov.className="x-pdfy-ov";
    ov.innerHTML=
      '<div class="x-pdfy-ust">'+
        '<button class="x-pdfy-btn ikc x-pdfy-prev">&#8249; Önceki</button>'+
        '<span class="x-pdfy-ip x-pdfy-sayfa">- / -</span>'+
        '<button class="x-pdfy-btn ikc x-pdfy-next">Sonraki &#8250;</button>'+
        (_mode==="gorsel"?'<button class="x-pdfy-btn ikc x-pdfy-baska" title="Başka bir PDF dosyası seç">📄 Başka PDF</button>':'')+
        '<button class="x-pdfy-btn ikc x-pdfy-oge">⊹ Öğe Seç</button>'+
        '<button class="x-pdfy-btn ikc x-pdfy-zout" title="Uzaklaştır (-)">➖</button>'+
        '<span class="x-pdfy-ip x-pdfy-zlbl" title="Genişliğe sığdır (tıkla)" style="min-width:42px;text-align:center;cursor:pointer;">100%</span>'+
        '<button class="x-pdfy-btn ikc x-pdfy-zin" title="Yakınlaştır (+)">➕</button>'+
        '<span class="x-pdfy-ip x-pdfy-hint">Sürükle = seç · köşe/kenar = boyutlandır · içini sürükle = taşı · seçimsiz = tüm sayfa</span>'+
      '</div>'+
      '<div class="x-pdfy-sar"><div class="x-pdfy-yuk">PDF yükleniyor...</div></div>'+
      '<div class="x-pdfy-alt">'+
        '<button class="x-pdfy-btn ikc x-pdfy-tum">⤢ Tüm sayfa</button>'+
        '<button class="x-pdfy-btn ikc x-pdfy-kapat">✕ Kapat</button>'+
        '<button class="x-pdfy-btn x-pdfy-ekle">✓ '+(_mode==="gorsel"?"Kırp ve Kullan":"Kırp ve Ekle")+'</button>'+
      '</div>';
    document.body.appendChild(ov);
    sar=ov.querySelector(".x-pdfy-sar");
    try{ sar.addEventListener("scroll", function(){ _viewKaydet(); }, {passive:true}); }catch(e){}   // [VIEW HAFIZA] kaydirdikca kaldigi konumu hatirla
    ov.querySelector(".x-pdfy-prev").addEventListener("click", function(){ git(-1); });
    ov.querySelector(".x-pdfy-next").addEventListener("click", function(){ git(1); });
    ov.querySelector(".x-pdfy-kapat").addEventListener("click", kapat);
    ov.querySelector(".x-pdfy-ekle").addEventListener("click", ekle);
    ov.querySelector(".x-pdfy-tum").addEventListener("click", function(){ crop={x:0,y:0,w:iw,h:ih}; if(_ogeModu) _ogeSecKapat(); ciz(); });
    var _ogeBtn=ov.querySelector(".x-pdfy-oge"); if(_ogeBtn){ if(!_ogeSecVar()){ _ogeBtn.remove(); } else { _ogeBtn.addEventListener("click", _ogeSecAc); } }
    var _baskaBtn=ov.querySelector(".x-pdfy-baska"); if(_baskaBtn) _baskaBtn.addEventListener("click", _baskaPdf);   // [PDF HAFIZA] farkli PDF sec
    ov.querySelector(".x-pdfy-zin").addEventListener("click", function(){ _zoomSet((_zoom||1)*1.25); });
    ov.querySelector(".x-pdfy-zout").addEventListener("click", function(){ _zoomSet((_zoom||1)/1.25); });
    ov.querySelector(".x-pdfy-zlbl").addEventListener("click", function(){ _zoomSet(1); });
    document.addEventListener("keydown", kd, true);
    _resizeH=function(){ if(ov&&srcCv&&canvas){ _olcekle(); blurGuncelle(); ciz(); } };
    window.addEventListener("resize", _resizeH);
  }
  function git(d){ if(busy) return; var n=pageNo+d; if(n<1||n>numPages) return; pageNo=n; if(_mode==="gorsel"){ try{ window.__xPdfSonPage=pageNo; }catch(e){} } sayfaCiz(); }   // [PDF HAFIZA] kaldigi sayfayi ANINDA hatirla (render beklemeden)
  function sayfaGuncelle(){ try{ var s=ov.querySelector(".x-pdfy-sayfa"); if(s) s.textContent=pageNo+" / "+numPages; ov.querySelector(".x-pdfy-prev").disabled=(pageNo<=1); ov.querySelector(".x-pdfy-next").disabled=(pageNo>=numPages); if(_mode==="gorsel"){ try{ window.__xPdfSonPage=pageNo; }catch(e){} } }catch(e){} }   // [PDF HAFIZA] gorsel modda kaldigi sayfayi hatirla
  function sayfaCiz(){
    if(!pdfDoc) return; busy=true;
    _bloklar=null; _ogeModu=false; _hoverBlok=null; _zoom=(_restoreView?(_restoreView.zoom||1):1);   // yeni sayfa -> bloklar yeniden hesaplanir, oge-sec sifir; zoom = geri-yukleme varsa kaydedilen, yoksa 1 (genislige sigar)
    pdfDoc.getPage(pageNo).then(function(page){
      _curPage=page;
      var vp=page.getViewport({scale:2}); _curVp=vp;
      var c=document.createElement("canvas"); c.width=Math.max(1,Math.round(vp.width)); c.height=Math.max(1,Math.round(vp.height));
      return page.render({canvasContext:c.getContext("2d"), viewport:vp}).promise.then(function(){ return c; });
    }).then(function(c){
      srcCv=c; iw=c.width; ih=c.height;
      sar.innerHTML="";
      canvas=document.createElement("canvas"); ctx=canvas.getContext("2d"); blurCv=document.createElement("canvas");
      sar.appendChild(canvas);
      crop = _bosSecimVar() ? {x:0,y:0,w:0,h:0} : {x:0,y:0,w:iw,h:ih};   // [BOS SECIM] varsayilan SECIM YOK (surukle ile olustur); secimsiz Ekle / "Tum sayfa" = tum sayfa
      try{ var _ob=ov.querySelector(".x-pdfy-oge"); if(_ob) _ob.classList.remove("aktif"); }catch(e){} _blokHint(); _zoomLbl();
      _olcekle(); blurGuncelle(); ciz();
      if(_restoreView){   // [VIEW HAFIZA] kaldigi scroll konumunu geri yukle (kesir). canvas layout'u (scrollHeight) birkac ms gecikebilir -> setTimeout poll ile ~1sn boyunca YENIDEN-uygula (mT>0 olunca kesir oturur; rAF gizli panelde throttle oldugundan setTimeout kullanilir). TEK seferlik.
        var _rv=_restoreView; _restoreView=null; var _rvSar=sar;
        (function(rv, s){ var tr=0;
          function _ap(){ try{ if(!s) return; var mT=s.scrollHeight-s.clientHeight, mL=s.scrollWidth-s.clientWidth;
            if(rv.alt!=null){ if(mT>0){ s.scrollTop=Math.max(0, Math.min(mT, (rv.alt||0)*s.scrollHeight - 8)); } }   // [DEVAM HAFIZA] son parca alt kenari viewport tepesine (~8px marj -> onceki kenar gorunur)
            else { if(mT>0){ s.scrollTop=Math.max(0,(rv.fTop||0)*mT); } if(mL>0){ s.scrollLeft=Math.max(0,(rv.fLeft||0)*mL); } }
          }catch(e){} tr++; if(tr<14){ try{ setTimeout(_ap, tr<5?16:(tr<9?60:150)); }catch(e){} } }
          _ap(); })(_rv, _rvSar);
        try{ _zoomLbl(); }catch(e){}
      } else { try{ sar.scrollTop=0; sar.scrollLeft=0; }catch(e){} try{ _viewKaydet(); }catch(e){} }   // normal: tepe + gosterilen konumu hafizaya yaz
      canvas.addEventListener("pointerdown", pd);
      canvas.addEventListener("pointermove", pm);
      canvas.addEventListener("pointerup", pu);
      sayfaGuncelle(); busy=false;
    }).catch(function(e){ try{ sar.innerHTML='<div class="x-pdfy-yuk">Sayfa çizilemedi.</div>'; }catch(x){} busy=false; });
  }
  function ekle(){
    if(!srcCv||busy) return;
    if(_ogeModu) _ogeSecKapat();
    var sx,sy,sw,sh;
    if(crop && crop.w>=4 && crop.h>=4){ sx=crop.x; sy=crop.y; sw=crop.w; sh=crop.h; } else { sx=0; sy=0; sw=iw; sh=ih; }
    var oc=document.createElement("canvas"); oc.width=Math.max(1,Math.round(sw)); oc.height=Math.max(1,Math.round(sh));
    try{ oc.getContext("2d").drawImage(srcCv, sx, sy, sw, sh, 0, 0, oc.width, oc.height); }catch(e){ return; }
    var img; try{ img=oc.toDataURL("image/png"); }catch(e){ return; }
    if(_mode==="gorsel"){
      try{ if(_viewHafizaAcik() && ih>0){ window.__xPdfSonAltFrac=Math.min(1,(sy+sh)/ih); window.__xPdfSonAltPage=pageNo; window.__xPdfSonZoom=(_zoom||1); window.__xPdfSonPage=pageNo; } }catch(e){}   // [DEVAM HAFIZA] eklenen bolgenin ALT kenari -> sonraki acilista buradan (altindan) devam
      window.postMessage({ type:"X_RAPOR_PDF_GORSEL", image:img }, "*"); kapat(); return; }   // [EDITOR GORSEL] kirpilani o bolumun gorseli yap + overlay'i kapat (tek kirp)
    var _gx=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    var _web=/^https?:\/\//i.test(_src||"");   // web PDF (sag-tik) = gercek URL ; yerel/cihazdan PDF = dosya adi (URL yok)
    // [YEREL PDF LINK YOK] Cihazdan yuklenen PDF SS'inin GERCEK bir URL'i yok -> xmanual:// (benzersiz anahtar -> gorsel
    // cakismaz; manuel oge -> rapora LINK GOSTERILMEZ). Web PDF (http/https) ise gercek URL + sayfa linki korunur.
    var link=_web ? (_src+"#page="+pageNo+"&gx="+_gx) : ("xmanual://pdf-"+_gx);
    var ad=(_src?((_src.split("/").pop()||"").split("?")[0].slice(0,60)+" - "):"")+"s."+pageNo;
    window.postMessage({ type:"X_RAPOR_PDF_EKLE", image:img, link:link, title:"PDF: "+ad }, "*");
    var b=ov.querySelector(".x-pdfy-ekle"); if(b){ var o=b.textContent; b.textContent="Eklendi ✓"; b.disabled=true; setTimeout(function(){ try{ b.textContent=o; b.disabled=false; }catch(e){} }, 1400); }
  }
  function ac(u8, kaynak, mode, basla){
    var L=lib(); if(!L){ try{ if(window.showToast) window.showToast("PDF motoru (pdf.js) yüklenemedi.","danger"); }catch(e){} return; }
    _src=kaynak||""; _mode=mode||""; pageNo=Math.max(1, (basla|0)||1);   // [PDF HAFIZA] kaldigi sayfadan basla (basla); yuklenince numPages'e kelepcele
    _restoreView=null;
    try{ if(_mode==="gorsel" && _viewHafizaAcik()){
      if(window.__xPdfSonAltFrac!=null && (window.__xPdfSonAltPage==null || window.__xPdfSonAltPage===pageNo)){ _restoreView={ zoom:(window.__xPdfSonZoom||1), alt:(window.__xPdfSonAltFrac||0) }; }   // [DEVAM HAFIZA] son eklenen parcanin ALTINDAN devam (oncelik)
      else if(window.__xPdfSonZoom!=null && window.__xPdfSonFTop!=null){ _restoreView={ zoom:(window.__xPdfSonZoom||1), fTop:(window.__xPdfSonFTop||0), fLeft:(window.__xPdfSonFLeft||0) }; }   // [VIEW HAFIZA] yoksa kaldigi scroll+zoom (kesir)
    } }catch(e){}
    if(ov) kapat(); kur();
    try{ L.GlobalWorkerOptions.workerSrc="/pdfjs/pdf.worker.min.js"; }catch(e){}
    L.getDocument({data:u8}).promise.then(function(pdf){ pdfDoc=pdf; numPages=pdf.numPages; if(pageNo>numPages) pageNo=numPages; sayfaCiz(); })
    .catch(function(e){ try{ if(sar) sar.innerHTML='<div class="x-pdfy-yuk">PDF açılamadı.</div>'; }catch(x){} });
  }
  // [PDF HAFIZA] Overlay icinden FARKLI PDF sec -> oturum hafizasini guncelle + yeni PDF ile yeniden ac (sayfa 1).
  function _baskaPdf(){
    try{
      var inp=document.createElement("input"); inp.type="file"; inp.accept="application/pdf,.pdf"; inp.style.display="none";
      inp.addEventListener("change", function(){ var f=inp.files&&inp.files[0]; if(!f){ try{inp.remove();}catch(e){} return; }
        var fr=new FileReader();
        fr.onload=function(){ try{
          var u8=new Uint8Array(fr.result), CH=0x8000, s=""; for(var i=0;i<u8.length;i+=CH){ s+=String.fromCharCode.apply(null, u8.subarray(i,i+CH)); }
          var b64=btoa(s);
          try{ window.__xPdfSonB64=b64; window.__xPdfSonAd=(f.name||"yerel.pdf"); window.__xPdfSonPage=1; window.__xPdfSonAltFrac=null; window.__xPdfSonAltPage=null; window.__xPdfSonFTop=null; window.__xPdfSonFLeft=null; }catch(e){}   // [DEVAM HAFIZA] yeni dosya -> devam/scroll noktasi sifir
          ac(u8, f.name||"yerel.pdf", _mode, 1);
        }catch(e){} try{ inp.remove(); }catch(e){} };
        fr.onerror=function(){ try{ inp.remove(); }catch(e){} };
        fr.readAsArrayBuffer(f);
      });
      document.body.appendChild(inp); inp.click();
    }catch(e){}
  }
  window.addEventListener("message", function(ev){
    if(ev.source!==window) return; var d=ev.data; if(!d||d.type!=="X_RAPOR_PDF_YAKALA"||!d.dataB64) return;
    try{ var bin=atob(d.dataB64); var u8=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i); ac(u8, d.src||"", d.mode||"", d.basla||1); }catch(e){}
  });
})();

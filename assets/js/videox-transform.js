
(function(){
  "use strict";
  if(!window.__VIDEO_MODE) return;
  var VDB="goruntux_videox", VSTORE="videos", _db=null;
  function esc(s){ s=String(s==null?"":s); return s.replace(/[&<>"]/g,function(c){ return ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"})[c]; }); }
  function fmtB(n){ n=n||0; if(n<1024) return n+" B"; if(n<1048576) return (n/1024).toFixed(0)+" KB"; return (n/1048576).toFixed(1)+" MB"; }
  function openDb(){ return new Promise(function(res){ try{ var rq=indexedDB.open(VDB,1); rq.onupgradeneeded=function(){ var db=rq.result; if(!db.objectStoreNames.contains(VSTORE)) db.createObjectStore(VSTORE,{keyPath:"id"}); }; rq.onsuccess=function(){ res(rq.result); }; rq.onerror=function(){ res(null); }; }catch(e){ res(null); } }); }
  function tx(m){ try{ return _db.transaction(VSTORE,m).objectStore(VSTORE); }catch(e){ return null; } }
  function liste(){ return new Promise(function(res){ var st=tx("readonly"); if(!st){ res([]); return; } var g=st.getAll(); g.onsuccess=function(){ res(g.result||[]); }; g.onerror=function(){ res([]); }; }); }
  function put(r){ return new Promise(function(res){ var st=tx("readwrite"); if(!st){ res(); return; } var p=st.put(r); p.onsuccess=function(){ res(); }; p.onerror=function(){ res(); }; }); }
  function del(id){ return new Promise(function(res){ var st=tx("readwrite"); if(!st){ res(); return; } var d=st.delete(id); d.onsuccess=function(){ res(); }; d.onerror=function(){ res(); }; }); }
  // [MP4 ÇIKTI] Kayıt/render mime: mp4/avc1 tercih, yoksa webm. Uzantı dataUrl'in kapsayıcı tipinden türetilir.
  function vxEnIyiMime(){ var t=["video/mp4;codecs=avc1.640028","video/mp4;codecs=avc1.42E01E","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm"]; try{ for(var i=0;i<t.length;i++){ if(window.MediaRecorder && MediaRecorder.isTypeSupported(t[i])) return t[i]; } }catch(e){} return "video/webm"; }
  function vxExt(durl){ return /^data:video\/mp4/i.test(durl||"") ? ".mp4" : ".webm"; }
  // [KLASÖR] İndirmeyi EKLENTİYE yönlendir -> "GörüntüX - Videolar/VideoX Videoları/" alt-klasörü (sayfa-içi <a download>
  // slash'ı siler, alt-klasör YAPAMAZ). Eklenti ~2.5sn ack vermezse (bridge/eklenti yok) eski <a download>'a düş
  // (İndirilenler kökü). reqId eşleştirme -> ÇİFT-İNDİRME YOK (ack timer'ı iptal eder; çoklu-seçim her biri ayrı reqId).
  var _vxIndSeq=0, _vxIndBek={};
  function _vxIndAnchor(v){ try{ var a=document.createElement("a"); a.href=v.dataUrl; a.download=(v.name||"video")+vxExt(v.dataUrl); document.body.appendChild(a); a.click(); a.remove(); }catch(e){} }
  function indir(v){
    try{
      var rid=(++_vxIndSeq);
      _vxIndBek[rid]={ v:v, timer:setTimeout(function(){ if(_vxIndBek[rid]){ delete _vxIndBek[rid]; _vxIndAnchor(v); } }, 2500) };
      window.postMessage({ type:"GX_VIDEOX_INDIR", reqId:rid, dataUrl:v.dataUrl, name:(v.name||"video") }, "*");
    }catch(e){ _vxIndAnchor(v); }
  }
  try{ window.addEventListener("message", function(ev){
    if(ev.source!==window || !ev.data || ev.data.type!=="GX_VIDEOX_INDIR_SONUC") return;
    var b=_vxIndBek[ev.data.reqId]; if(!b) return; delete _vxIndBek[ev.data.reqId];
    try{ clearTimeout(b.timer); }catch(e){}
    if(!ev.data.ok) _vxIndAnchor(b.v);   // eklenti indiremedi -> köke düş (yine de dosya insin)
  }); }catch(e){}
  function stil(){ if(document.getElementById("vx-stil")) return; var s=document.createElement("style"); s.id="vx-stil"; s.textContent=[
    // [VIDEOX GALERİ] Videolarım = Raporlarım ile BİREBİR aynı x-gal-* galeri (kart/seç/indir/sil/inline-rename +
    // alt seçim-çubuğu sınıfları HTML_TEMPLATE'ten gelir). Yalnız .x-gal-page İÇİNE video posteri + oynat + süre.
    "#vx-videolarim{ display:block; }",
    "#vx-videolarim .x-gal-page .vx-poster{ position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#000; }",
    "#vx-videolarim .x-gal-page .vx-poster.yok{ background:linear-gradient(135deg,#1c2732,#0e1620); }",
    "#vx-videolarim .x-gal-page .vx-poster img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }",
    "#vx-videolarim .x-gal-page .vx-play{ position:relative; width:42px; height:42px; border-radius:50%; background:rgba(244,33,46,.92); display:flex; align-items:center; justify-content:center; box-shadow:0 4px 16px rgba(0,0,0,.5); pointer-events:none; z-index:1; }",
    "#vx-videolarim .x-gal-page .vx-play svg{ width:18px; height:18px; margin-left:2px; fill:#fff; }",
    "#vx-videolarim .x-gal-page .vx-sure{ position:absolute; top:7px; right:7px; background:rgba(0,0,0,.8); color:#fff; font-size:11px; font-weight:600; padding:1px 6px; border-radius:5px; z-index:2; }",
    "#vx-videolarim .x-gal-card:has(.vx-check:checked) .x-gal-page{ border-color:#1d9bf0 !important; box-shadow:0 0 0 2px #1d9bf0 !important; }",
    ".vx-bos{ opacity:.6; font-size:13px; padding:10px 2px; }",
    // [VIDEOX ÖZEL OYNATICI] native yerine kırmızı-temalı custom player (modal).
    ".vx-pl-ov{ position:fixed; inset:0; z-index:2147483500; background:rgba(0,0,0,.9); display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box; }",
    ".vx-pl{ position:relative; display:flex; flex-direction:column; max-width:94vw; max-height:92vh; }",
    ".vx-pl-stage{ position:relative; background:#000; border-radius:12px 12px 0 0; overflow:hidden; display:flex; align-items:center; justify-content:center; min-height:120px; }",
    ".vx-pl-stage video{ max-width:94vw; max-height:78vh; width:auto; height:auto; display:block; }",
    ".vx-pl-big{ position:absolute; inset:0; display:flex; align-items:center; justify-content:center; cursor:pointer; }",
    ".vx-pl-big .d{ width:68px; height:68px; border-radius:50%; background:rgba(244,33,46,.92); display:flex; align-items:center; justify-content:center; box-shadow:0 6px 24px rgba(0,0,0,.6); transition:transform .14s,opacity .2s; }",
    ".vx-pl-big .d svg{ width:28px; height:28px; fill:#fff; margin-left:3px; }",
    ".vx-pl-big{ cursor:pointer; }",
    ".vx-pl-big.oynarken .d{ opacity:0; transform:scale(.7); }",
    ".vx-pl-ctrl{ background:#0e1620; border-radius:0 0 12px 12px; padding:11px 14px 13px; display:flex; flex-direction:column; gap:9px; border:1px solid var(--border-color,#2f3b47); border-top:0; }",
    ".vx-pl-seek{ position:relative; height:6px; background:#2f3b47; border-radius:3px; cursor:pointer; }",
    ".vx-pl-seek .dolu{ position:absolute; left:0; top:0; bottom:0; width:0; background:#f4212e; border-radius:3px; }",
    ".vx-pl-seek .nok{ position:absolute; top:50%; left:0; width:13px; height:13px; margin-left:-6px; transform:translateY(-50%); background:#fff; border-radius:50%; box-shadow:0 1px 4px rgba(0,0,0,.5); }",
    ".vx-pl-row{ display:flex; align-items:center; gap:12px; flex-wrap:wrap; }",
    ".vx-pl-btn{ border:0; background:transparent; color:#e7e9ea; cursor:pointer; display:flex; align-items:center; justify-content:center; padding:4px; }",
    ".vx-pl-btn svg{ width:20px; height:20px; fill:currentColor; }",
    ".vx-pl-btn:hover{ color:#f4212e; }",
    ".vx-pl-time{ font-size:12px; color:#8899a6; }",
    ".vx-pl-time b{ color:#e7e9ea; font-weight:600; }",
    ".vx-pl-sp{ flex:1 1 auto; }",
    ".vx-pl-title{ font-size:12px; color:#cfd9e0; max-width:34vw; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }",
    ".vx-pl-close{ position:absolute; top:-15px; right:-15px; width:36px; height:36px; border-radius:50%; border:0; background:#f4212e; color:#fff; font-size:17px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(0,0,0,.5); z-index:2; }",
    ".vx-pl-btn.duz:hover{ color:#f4212e; }",
    ".vx-pl.duzenle .vx-pl-btn.duz{ display:none; }",
    ".vx-pl-edit{ display:none; background:#0e1620; border:1px solid var(--border-color,#2f3b47); border-top:0; border-radius:0 0 12px 12px; padding:10px 14px 14px; flex-direction:column; gap:10px; }",
    ".vx-pl.duzenle .vx-pl-ctrl{ border-radius:0; }",
    ".vx-pl.duzenle .vx-pl-edit{ display:flex; }",
    ".vx-pe-ust{ display:flex; align-items:center; gap:9px; flex-wrap:wrap; }",
    ".vx-pe-bol{ display:inline-flex; align-items:center; gap:6px; background:#f4212e; color:#fff; border:0; border-radius:9px; padding:7px 13px; font-size:13px; font-weight:700; cursor:pointer; }",
    ".vx-pe-bol svg{ width:17px; height:17px; }",
    ".vx-pe-bol:hover{ filter:brightness(1.08); }",
    ".vx-pe-ipuc{ font-size:11.5px; color:#8899a6; max-width:300px; line-height:1.35; }",
    ".vx-pe-onizle,.vx-pe-iptal{ display:inline-flex; align-items:center; gap:5px; border:0; border-radius:9px; padding:7px 13px; font-size:13px; font-weight:600; cursor:pointer; color:#fff; }",
    ".vx-pe-onizle{ background:#1d9bf0; } .vx-pe-iptal{ background:#2f3b47; color:#e7e9ea; }",
    ".vx-pe-onizle svg{ width:15px; height:15px; }",
    ".vx-pe-onizle:hover,.vx-pe-iptal:hover{ filter:brightness(1.1); }",
    // [#2+#7 CapCut zaman cizelgesi] ilerleme cubugu (.vx-pl-seek) ile BIREBIR hizali: ayni 14px kenar bosluk + ayni %-esleme.
    ".vx-tl{ position:relative; height:62px; user-select:none; touch-action:none; }",
    ".vx-tl-track{ position:absolute; inset:0; background:#121c26; border:1px solid #2f3b47; border-radius:8px; overflow:hidden; }",
    ".vx-seg{ position:absolute; top:0; bottom:0; box-sizing:border-box; background:linear-gradient(180deg,rgba(29,155,240,.22),rgba(29,155,240,.10)); box-shadow:inset 0 0 0 1px rgba(255,255,255,.06); display:flex; align-items:center; justify-content:center; overflow:hidden; cursor:pointer; }",
    ".vx-seg:nth-child(even){ background:linear-gradient(180deg,rgba(29,155,240,.14),rgba(29,155,240,.06)); }",
    ".vx-seg:hover{ box-shadow:inset 0 0 0 1px rgba(29,155,240,.85); }",
    ".vx-seg.silik{ background:repeating-linear-gradient(45deg,rgba(224,36,94,.17),rgba(224,36,94,.17) 7px,rgba(224,36,94,.06) 7px,rgba(224,36,94,.06) 14px); }",
    ".vx-seg-in{ display:flex; flex-direction:column; align-items:center; gap:2px; padding:0 4px; pointer-events:none; text-align:center; }",
    ".vx-seg-no{ font-size:10px; font-weight:700; color:#cfe6ff; }",
    ".vx-seg-sure{ font-size:10px; color:#9fb3c2; white-space:nowrap; }",
    ".vx-seg-hz{ font-size:9.5px; font-weight:700; color:#101317; background:#ffd166; border-radius:4px; padding:0 4px; }",
    ".vx-seg-x{ font-size:9px; font-weight:700; color:#ff8fab; }",
    ".vx-tl-cut{ position:absolute; top:0; bottom:0; width:2px; margin-left:-1px; background:#ffd166; box-shadow:0 0 4px rgba(255,209,102,.7); pointer-events:none; z-index:3; }",
    ".vx-tl-head{ position:absolute; top:-4px; bottom:-4px; width:2px; margin-left:-1px; background:#f4212e; box-shadow:0 0 6px rgba(244,33,46,.9); pointer-events:none; z-index:4; }",
    ".vx-tl-head:before{ content:''; position:absolute; top:-5px; left:-4px; border-left:5px solid transparent; border-right:5px solid transparent; border-top:6px solid #f4212e; }",
    // [#3+#4] segment sag-tik (uzun-basma) menusu: hiz + sil/geri-al
    ".vx-segmenu{ position:fixed; z-index:2147483600; background:#0e1620; border:1px solid #2f3b47; border-radius:10px; padding:8px; box-shadow:0 10px 30px rgba(0,0,0,.6); min-width:156px; }",
    ".vx-segmenu .b{ font-size:10.5px; color:#8899a6; margin:0 2px 5px; letter-spacing:.3px; }",
    ".vx-segmenu-hz{ display:flex; gap:4px; flex-wrap:wrap; margin-bottom:7px; }",
    ".vx-segmenu-hz button{ flex:1 1 auto; min-width:34px; background:#1c2430; color:#e7e9ea; border:1px solid #2f3b47; border-radius:6px; font-size:11px; font-weight:700; padding:4px 0; cursor:pointer; }",
    ".vx-segmenu-hz button.sec{ background:#1d9bf0; border-color:#1d9bf0; color:#fff; }",
    ".vx-segmenu-hz button:hover{ border-color:#1d9bf0; }",
    ".vx-segmenu-sil{ width:100%; display:flex; align-items:center; justify-content:center; gap:7px; background:#2a1620; color:#ff8fab; border:1px solid rgba(224,36,94,.4); border-radius:7px; font-size:12.5px; font-weight:700; padding:7px 10px; cursor:pointer; }",
    ".vx-segmenu-sil.geri{ background:#13251c; color:#67e0a3; border-color:rgba(0,186,124,.4); }",
    ".vx-segmenu-sil:hover{ filter:brightness(1.12); }",
    // [#1] arka plan render ilerleme toasti (sag alt) — modal kapandiktan sonra da surer
    ".vx-rtoast{ position:fixed; right:18px; bottom:18px; z-index:2147483600; width:280px; max-width:calc(100vw - 36px); background:#0e1620; border:1px solid #2f3b47; border-radius:12px; padding:12px 14px; box-shadow:0 12px 34px rgba(0,0,0,.55); transform:translateY(16px); opacity:0; transition:transform .28s,opacity .28s; }",
    ".vx-rtoast.acik{ transform:translateY(0); opacity:1; }",
    ".vx-rtoast.ok{ border-color:rgba(0,186,124,.5); } .vx-rtoast.hata{ border-color:rgba(224,36,94,.5); }",
    ".vx-rtoast-row{ display:flex; align-items:center; gap:9px; margin-bottom:9px; }",
    ".vx-rtoast-ic{ font-size:16px; }",
    ".vx-rtoast-txt{ font-size:12.5px; color:#e7e9ea; line-height:1.3; }",
    ".vx-rtoast-bar{ height:7px; background:#2f3b47; border-radius:4px; overflow:hidden; }",
    ".vx-rtoast-dolu{ height:100%; width:0; background:#00ba7c; transition:width .18s; }",
    // [RT HIZLI KAYIT] oto-render SIRASINDA galeri kartı: kilitli (tıklanamaz/izlenemez) + ortada % overlay (toast YOK)
    ".x-gal-card.vx-rendering{ pointer-events:none; }",
    ".x-gal-card.vx-rendering .x-gal-page{ cursor:default; }",
    ".vx-render-ov{ position:absolute; inset:0; z-index:6; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; background:rgba(8,14,20,.74); color:#fff; }",
    ".vx-render-sp{ width:26px; height:26px; border-radius:50%; border:3px solid rgba(255,255,255,.22); border-top-color:#f4212e; animation:vx-spin .8s linear infinite; }",
    "@keyframes vx-spin{ to{ transform:rotate(360deg); } }",
    ".vx-render-pct{ font-size:17px; font-weight:800; letter-spacing:.3px; }",
    ".vx-render-tx{ font-size:10.5px; font-weight:700; color:#cfd9e0; text-transform:uppercase; letter-spacing:.6px; }",
    // [SEKME-DAYANIKLI RENDER] duraklatma: spinner donar + kehribar; "Sekmeye dönün" vurgulu
    ".x-gal-card.vx-render-durdu .vx-render-sp{ animation-play-state:paused; border-top-color:#f5a623; border-color:rgba(245,166,35,.3); }",
    ".x-gal-card.vx-render-durdu .vx-render-tx{ color:#f5a623; }",
    ".vx-rtoast.durdu{ border-color:rgba(245,166,35,.6); } .vx-rtoast.durdu .vx-rtoast-dolu{ background:#f5a623; }",
    // [VIDEOX] Video'matik artik Rapor'matik .form-group/.btn temasini kullanir (textarea kucuk + oto-buyur, inline).
    // CANLI onizleme listesi (ekleme mantigi Rapor'matik ile birebir): yapistirinca kutu bosalir, link asagida listelenir.
    "#vx-vm-list a:hover{ text-decoration:underline; }",
    // [VIDEOX] GoruntuX rapor-ozel alanlari gizle (!important -> panel JS re-show edemez): havuz + rapor sekme icerikleri.
    "#manual-list-section{ display:none !important; }",
    "#tab-manual{ display:none !important; }",
    ".tab-btn[data-tab=\"tab-manual\"]{ display:none !important; }",
    "#tab-format > *:not(#vx-videolarim){ display:none !important; }",
    "#tab-auto > *:not(#vx-videomatik){ display:none !important; }"
  ].join(""); document.head.appendChild(s); }
  function fmtSure(s){ s=Math.max(0, Math.floor(s||0)); var m=Math.floor(s/60), ss=s%60; return m+":"+(ss<10?"0":"")+ss; }
  // Videodan poster (ilk kare) + süre üret -> galeri kartı küçük-resmi. dataURL video same-origin -> canvas tainted DEĞİL.
  function _cek(vd, son){
    try{ var w=vd.videoWidth||320, h=vd.videoHeight||180; var sc=Math.min(1,480/Math.max(1,w)); var cc=document.createElement("canvas"); cc.width=Math.max(2,Math.round(w*sc)); cc.height=Math.max(2,Math.round(h*sc)); cc.getContext("2d").drawImage(vd,0,0,cc.width,cc.height); son(cc.toDataURL("image/jpeg",0.72), vd.duration||0); }
    catch(e){ son("", vd.duration||0); }
    try{ vd.removeAttribute("src"); vd.load(); }catch(e){}
  }
  function posterUret(v, cb){
    var bitti=false; function son(p,d){ if(bitti) return; bitti=true; try{ cb(p,d); }catch(e){} }
    try{
      var vd=document.createElement("video"); vd.muted=true; vd.preload="auto"; vd.src=v.dataUrl;
      // Poster = TWEET introsu (kullanıcı: önizlemede tweet görünsün). İlk kare (beyaz başlangıç/geçiş) DEĞİL,
      // ~3.5sn (startup+çerçeveleme sonrası tweet gösterilir). Kırpma düzeldiğinden tweet temiz görünür.
      vd.addEventListener("loadedmetadata", function(){ try{ var d=vd.duration; var hedef=(isFinite(d)&&d>5)?Math.min(d-0.25, 3.5):((isFinite(d)&&d>0.6)?d*0.4:0.1); vd.currentTime=Math.max(0.1, hedef); }catch(e){ _cek(vd, son); } });
      vd.addEventListener("seeked", function(){ _cek(vd, son); });
      vd.addEventListener("error", function(){ son("",0); });
      setTimeout(function(){ if(!bitti){ _cek(vd, son); } }, 4000);
    }catch(e){ son("",0); }
  }
  // [#1 ARKA PLAN RENDER] Kaydet'e basinca modal KAPANIR; render ekran-disi gizli <video>+canvas duzeneginde
  // surer, sag-alt toast %'yi gosterir. Modaldan bagimsiz (vxPlayer kapansa da calisir) -> modul kapsaminda.
  var _vxRenderBusy=false;
  // [RT HIZLI KAYIT] OTO-render edilen HAM video id + yüzde -> galeri kartı KİLİTLİ (izlenemez) + % overlay (toast YOK).
  var _vxRenderKart={ id:null, pct:0 };
  function vxRenderKartPct(pct){ _vxRenderKart.pct=pct; try{ var c=document.querySelector('.x-gal-card.vx-rendering[data-vid="'+_vxRenderKart.id+'"] .vx-render-pct'); if(c) c.textContent="%"+pct; }catch(e){} }
  // [SEKME-DAYANIKLI RENDER] Duraklatma göstergesi: kart overlay'inde "Sekmeye dönün" + spinner donar (oto); toast'ta aynı (manuel).
  function vxRenderKartDur(dur){ try{ var c=document.querySelector('.x-gal-card.vx-rendering[data-vid="'+_vxRenderKart.id+'"]'); if(!c) return; c.classList.toggle("vx-render-durdu", !!dur); var tx=c.querySelector(".vx-render-tx"); if(tx) tx.textContent = dur ? "Sekmeye dönün" : "Hazırlanıyor"; }catch(e){} }
  function vxRenderToastDur(t, dur){ try{ if(!t) return; var txt=t.querySelector(".vx-rtoast-txt"), ic=t.querySelector(".vx-rtoast-ic"); if(dur){ t.classList.add("durdu"); if(ic) ic.textContent="⏸"; if(txt) txt.textContent="Sekmeye dönün — render duraklatıldı"; } else { t.classList.remove("durdu"); if(ic) ic.innerHTML="&#127916;"; if(txt) txt.textContent="Yeni video oluşturuluyor…"; } }catch(e){} }
  function vxRenderToast(){ var t=document.createElement("div"); t.className="vx-rtoast"; t.innerHTML='<div class="vx-rtoast-row"><span class="vx-rtoast-ic">&#127916;</span><span class="vx-rtoast-txt">Yeni video oluşturuluyor… %0</span></div><div class="vx-rtoast-bar"><div class="vx-rtoast-dolu"></div></div>'; document.body.appendChild(t); requestAnimationFrame(function(){ t.classList.add("acik"); }); return t; }
  function vxRenderToastPct(t, pr){ try{ var p=Math.round(Math.min(1,Math.max(0,pr))*100); t.querySelector(".vx-rtoast-dolu").style.width=p+"%"; t.querySelector(".vx-rtoast-txt").textContent="Yeni video oluşturuluyor… %"+p; }catch(e){} }
  function vxRenderToastDone(t, ok, msg){ try{
    if(ok){ t.classList.add("ok"); t.querySelector(".vx-rtoast-ic").textContent="✓"; t.querySelector(".vx-rtoast-txt").textContent="Video Videolarım'a kaydedildi."; t.querySelector(".vx-rtoast-dolu").style.width="100%"; }
    else { t.classList.add("hata"); t.querySelector(".vx-rtoast-ic").textContent="⚠"; t.querySelector(".vx-rtoast-txt").textContent=msg||"Video oluşturulamadı."; }
    setTimeout(function(){ try{ t.classList.remove("acik"); }catch(e){} setTimeout(function(){ try{ t.remove(); }catch(e){} }, 400); }, ok?3200:4800);
  }catch(e){} }
  // plan: [{start,end,dahil,hiz}]; dahil kesitler sirayla, kendi hiziyla canvas'a cizilip webm'e kodlanir (sessiz).
  function vxBgRender(v, plan, w, h){
    if(_vxRenderBusy){ if(!(v&&v._oto)){ try{ if(window.showToast) window.showToast("Bir video zaten oluşturuluyor, bitince tekrar dene.","danger"); }catch(e){} } return; }
    var kalan=plan.filter(function(s){return s.dahil;}); if(!kalan.length) return;
    _vxRenderBusy=true;
    var _oto=!!(v&&v._oto);
    if(_oto){ _vxRenderKart={id:v._kaynakId, pct:0}; try{ renderVideolar(); }catch(e){} }   // oto: ham kartı KİLİTLE (izlenemez, % overlay)
    var toast=_oto ? null : vxRenderToast();   // oto: sağ-alt toast YOK (% sadece kartta)
    var rig=document.createElement("div"); rig.style.cssText="position:fixed;left:-99999px;top:0;opacity:0;pointer-events:none;z-index:-1;";
    var rv=document.createElement("video"); rv.muted=true; rv.playsInline=true; rv.preload="auto"; rv.src=v.dataUrl;
    rig.appendChild(rv); document.body.appendChild(rig);
    var bitti=false, _gorunurlukKapat=null;
    function fail(msg){ if(bitti) return; bitti=true; _vxRenderBusy=false; try{ if(_gorunurlukKapat) _gorunurlukKapat(); }catch(e){} try{ rig.remove(); }catch(e){}
      if(_oto){ _vxRenderKart={id:null,pct:0}; try{ renderVideolar(); }catch(e){} try{ if(window.showToast) window.showToast(msg||"Video oluşturulamadı.","danger"); }catch(e){} }   // oto: kilidi aç (ham yedek izlenebilir) + kısa hata
      else { vxRenderToastDone(toast, false, msg); } }
    rv.addEventListener("error", function(){ fail("Video yüklenemedi."); });
    rv.addEventListener("loadedmetadata", function(){
      var W=w||rv.videoWidth||640, H=h||rv.videoHeight||360;
      var cnv=document.createElement("canvas"); cnv.width=W; cnv.height=H; var cx=cnv.getContext("2d");
      var cstream; try{ cstream=cnv.captureStream(30); }catch(e){ fail("Tarayıcı video üretmeyi desteklemiyor."); return; }
      var mime=vxEnIyiMime();   // [MP4 ÇIKTI] mp4/avc1 tercih, yoksa webm (hız-render çıktısı da mp4 olsun)
      var rec; try{ rec=new MediaRecorder(cstream,{mimeType:mime, videoBitsPerSecond:1800000}); }catch(e){ try{ rec=new MediaRecorder(cstream); }catch(e2){ fail("Video üretimi bu tarayıcıda desteklenmiyor."); return; } }
      var chunks=[]; rec.ondataavailable=function(e){ if(e.data&&e.data.size) chunks.push(e.data); };
      var toplamSrc=Math.max(0.001, kalan.reduce(function(a,s){return a+(s.end-s.start);},0)), bitenSrc=0;
      var calisiyor=true, raf=0, i=0, recBasladi=false, _duraklat=false;
      // [SEKME-DAYANIKLI RENDER] Arka sekmede rAF askıya alınınca canvas donar + kaynak video kaçar -> çıktı bozulurdu.
      // Çözüm: sekme gizlenince rec.pause()+rv.pause() (gizli süre çıktıya EKLENMEZ, video kaçmaz); dönünce resume+play ->
      // döngüler tam kaldığı yerden sürer, çıktı kesintisiz render ile birebir. Kapat: localStorage x_render_duraklat='0'.
      var _durAktif=true; try{ _durAktif=(localStorage.getItem('x_render_duraklat')!=='0'); }catch(e){}
      var _eskiBaslik=null;
      function _gorunurluk(){
        if(bitti || !recBasladi) return;
        if(document.hidden){
          if(_duraklat) return; _duraklat=true;
          try{ if(rec.state==='recording') rec.pause(); }catch(e){}
          try{ rv.pause(); }catch(e){}
          try{ if(_eskiBaslik===null) _eskiBaslik=document.title; document.title="⏸ Render durakladı — sekmeye dönün"; }catch(e){}   // [UYARI] sekme değişince başlıkta uyarı (sekme çubuğunda görünür)
          try{ if(_oto) vxRenderKartDur(true); else vxRenderToastDur(toast, true); }catch(e){}
        } else {
          if(!_duraklat) return; _duraklat=false;
          try{ if(rec.state==='paused') rec.resume(); }catch(e){}
          try{ var _p=rv.play(); if(_p&&_p.catch) _p.catch(function(){}); }catch(e){}
          try{ if(_eskiBaslik!==null){ document.title=_eskiBaslik; _eskiBaslik=null; } }catch(e){}
          try{ if(_oto) vxRenderKartDur(false); else vxRenderToastDur(toast, false); }catch(e){}
        }
      }
      if(_durAktif){ document.addEventListener('visibilitychange', _gorunurluk); _gorunurlukKapat=function(){ try{ document.removeEventListener('visibilitychange', _gorunurluk); }catch(e){} try{ if(_eskiBaslik!==null){ document.title=_eskiBaslik; _eskiBaslik=null; } }catch(e){} }; }
      function ciz(){ if(!calisiyor) return; try{ cx.drawImage(rv,0,0,cnv.width,cnv.height); }catch(e){} raf=requestAnimationFrame(ciz); }
      function _seekVe(t, cb){ var d=false; function on(){ if(d) return; d=true; try{ rv.removeEventListener("seeked",on); }catch(e){} cb(); } try{ rv.addEventListener("seeked", on); }catch(e){} try{ rv.currentTime=t; }catch(e){ on(); } setTimeout(on, 1200); }
      function ilerleme(s){ var ic=s?Math.max(0,rv.currentTime-s.start):0; var pr=(bitenSrc+ic)/toplamSrc; if(_oto) vxRenderKartPct(Math.round(Math.min(1,Math.max(0,pr))*100)); else vxRenderToastPct(toast, pr); }
      function seg(){ if(i>=kalan.length){ calisiyor=false; try{ if(raf) cancelAnimationFrame(raf); }catch(e){} if(recBasladi){ try{ rec.stop(); }catch(e){} } else { fail("Çıktı boş."); } return; } var s=kalan[i]; rv.playbackRate=s.hiz; _seekVe(s.start, function(){ try{ rv.play(); }catch(e){} tik(s); }); }
      function tik(s){ if(!calisiyor) return; if(_duraklat){ requestAnimationFrame(function(){ tik(s); }); return; }   // [SEKME-DAYANIKLI] duraklatıldıysa ilerletme, sadece yeniden-zamanla
        ilerleme(s); if(rv.currentTime>=s.end-0.03||rv.ended){ try{ rv.pause(); }catch(e){} bitenSrc+=(s.end-s.start); i++; seg(); return; } requestAnimationFrame(function(){ tik(s); }); }
      rec.onstop=function(){ if(bitti) return;
        var blob=new Blob(chunks,{type:(mime.indexOf("mp4")>=0?"video/mp4":"video/webm")});   // [MP4 ÇIKTI] kapsayıcı tipi (codecs HARİÇ -> dataUrl temiz)
        try{ var fr=new FileReader(); fr.onload=function(){ var durl=fr.result; var size=0; try{ var ci=durl.indexOf(","); size=Math.round((durl.length-(ci+1))*0.75); }catch(e){}
          var _ad=(v._oto ? (v.name||"video") : ((v.name||"video")+" (düzenlendi)"));   // [RT HIZLI KAYIT] oto-render: ham videonun ADINI koru (ekleme yok); manuel düzenleme: "(düzenlendi)"
          put({ id:"vx_"+Date.now()+"_"+Math.random().toString(36).slice(2,8), dataUrl:durl, name:_ad, ts:Date.now(), size:size }).then(function(){
            function _bitir(){ bitti=true; _vxRenderBusy=false; try{ if(_gorunurlukKapat) _gorunurlukKapat(); }catch(e){} try{ rig.remove(); }catch(e){} if(_oto){ _vxRenderKart={id:null,pct:0}; try{ renderVideolar(); }catch(e){} } else { vxRenderToastDone(toast, true); try{ renderVideolar(); }catch(e){} } }
            if(v._oto && v._kaynakId){ del(v._kaynakId).then(_bitir); } else { _bitir(); }   // oto: hızlı ham kaynağı sil (AWAIT) -> renderVideolar YALNIZ normal videoyu gösterir, kilit kalkar
          });
        }; fr.readAsDataURL(blob); }catch(e){ fail("Kaydetme hatası."); }
      };
      // [#8 BAŞTAKİ BEYAZ FIX] rec'i erken başlatma: önce ilk kesidin başına git + bir kare çiz, SONRA kaydı başlat ->
      // çıktı doğrudan tweet-detay introsuyla başlar; baştaki ~1sn boş/beyaz kare olmaz.
      ciz();
      var ilkT=kalan[0].start; if(!(ilkT>0.03)) ilkT=0.03;
      _seekVe(ilkT, function(){
        try{ cx.drawImage(rv,0,0,cnv.width,cnv.height); }catch(e){}
        try{ rec.start(); recBasladi=true; }catch(e){ fail("Kayıt başlatılamadı."); return; }
        i=0; var s0=kalan[0]; rv.playbackRate=s0.hiz; try{ rv.play(); }catch(e){} tik(s0);
      });
    });
  }
  // [RT HIZLI KAYIT] Hızlı kaydedilmiş videonun kesit planını kur: splitler -> kesitler (duzAc ile BİREBİR aynı
  // filtre), hizlar (seg hızları) UZUNLUK EŞLEŞİRSE uygulanır (intro=1×, liste=1/kat). Eşleşmezse tüm kesitler 1×.
  function vxOtoPlan(v, dur){
    var pts=[]; try{ if(Array.isArray(v.splitler)){ v.splitler.forEach(function(t){ t=+t; if(isFinite(t)&&t>0.4&&t<dur-0.4) pts.push(t); }); } }catch(e){}
    pts.sort(function(a,b){ return a-b; });
    var temiz=[]; pts.forEach(function(t){ if(!temiz.length||t-temiz[temiz.length-1]>0.4) temiz.push(t); });
    var segs=[], prev=0;
    temiz.forEach(function(t){ segs.push({start:prev, end:t, dahil:true, hiz:1}); prev=t; });
    segs.push({start:prev, end:dur, dahil:true, hiz:1});
    try{ if(Array.isArray(v.hizlar) && v.hizlar.length===segs.length){ segs.forEach(function(s,ix){ var h=+v.hizlar[ix]; if(h>0) s.hiz=h; }); } }catch(e){}
    return segs;
  }
  // [RT HIZLI KAYIT] Yeni gelen video 1× OLMAYAN kesit hızları taşıyorsa (hızlı kaydedilmiş) -> arka planda OTOMATİK
  // normale çevir: süreyi oku, planı kur, plan gerçekten yavaşlatma içeriyorsa vxBgRender çağır (bitince ham kaynağı sil).
  var _vxOtoYapildi = (window.__vxOtoYapildi = window.__vxOtoYapildi || {});
  function vxOtoRenderDene(v){
    try{
      if(!v || !Array.isArray(v.hizlar) || !v.hizlar.some(function(h){ return +h && +h!==1; })) return;   // hepsi 1× -> render yok
      if(v.id){ if(_vxOtoYapildi[v.id]) return; _vxOtoYapildi[v.id]=1; }   // [ÇİFT-TESLİM FIX] aynı id iki kez oto-render edilmesin (çift-teslim slip olsa bile 2. render YOK)
      var tmp=document.createElement("video"); tmp.muted=true; tmp.preload="metadata"; tmp.src=v.dataUrl; var done=false;
      function go(){ if(done) return; done=true; var dur=tmp.duration; try{ tmp.removeAttribute("src"); tmp.load(); }catch(e){}
        if(!isFinite(dur)||dur<=0.3) return;   // süre okunamadı -> ham kalsın
        var plan=vxOtoPlan(v, dur);
        if(!plan.some(function(s){ return s.hiz && s.hiz!==1; })) return;   // hizalama tutmadı -> gereksiz 1× re-encode yapma, ham kalsın
        vxBgRender({dataUrl:v.dataUrl, name:(v.name||"video"), _oto:true, _kaynakId:v.id}, plan, 0, 0);
      }
      tmp.addEventListener("loadedmetadata", go);
      tmp.addEventListener("error", function(){ done=true; });   // yüklenmezse ham kalır
      setTimeout(go, 4000);
    }catch(e){}
  }
  // [VIDEOX ÖZEL OYNATICI] native <video controls> yerine kırmızı-temalı custom player (viewport'a sığar, scroll yok).
  // Oynat/Duraklat (merkez + çubuk), sürükle-seek, süre, ses, Düzenle (CapCut-vari çizelge), İndir; klavye: Boşluk/k, ←/→, m, Esc.
  function vxPlayer(v){
    var eski=document.getElementById("vx-player-modal"); if(eski) eski.remove();
    var ov=document.createElement("div"); ov.id="vx-player-modal"; ov.className="vx-pl-ov";
    ov.innerHTML=`<div class="vx-pl">
      <button class="vx-pl-close" type="button" aria-label="Kapat">&#10005;</button>
      <div class="vx-pl-stage"><video playsinline></video><div class="vx-pl-big"><div class="d"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div></div></div>
      <div class="vx-pl-ctrl">
        <div class="vx-pl-seek"><div class="dolu"></div><div class="nok"></div></div>
        <div class="vx-pl-row">
          <button class="vx-pl-btn oyn" type="button" aria-label="Oynat/Duraklat"><svg class="i-oyn" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
          <span class="vx-pl-time"><b class="su">0:00</b> / <span class="to">0:00</span></span>
          <button class="vx-pl-btn ses" type="button" aria-label="Ses"><svg class="i-ses" viewBox="0 0 24 24"><path d="M3 10v4h4l5 5V5L7 10H3z"/></svg></button>
          <span class="vx-pl-title"></span>
          <span class="vx-pl-sp"></span>
          <button class="vx-pl-btn duz" type="button" aria-label="Düzenle" title="Düzenle: böl / hız / kesit sil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg></button>
          <button class="vx-pl-btn ind" type="button" aria-label="İndir" title="İndir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v10m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"/></svg></button>
        </div>
      </div>
      <div class="vx-pl-edit">
        <div class="vx-pe-ust">
          <button class="vx-pe-bol" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M7 8l-3 4 3 4"/><path d="M17 8l3 4-3 4"/></svg>Oynatma anından böl</button>
          <span class="vx-pe-ipuc">Çizelgeye tıkla/sürükle → kafayı taşı, <b>Böl</b>'e bas. Kesite <b>sağ tık</b>: hız / sil. Bitince ↓ <b>İndir</b> = yeni video olarak kaydeder.</span>
          <span class="vx-pl-sp"></span>
          <button class="vx-pe-onizle" type="button"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Önizle</button>
          <button class="vx-pe-iptal" type="button">İptal</button>
        </div>
        <div class="vx-tl"><div class="vx-tl-track"></div><div class="vx-tl-head"></div></div>
      </div>
    </div>`;
    var pl=ov.querySelector(".vx-pl"), vd=ov.querySelector("video"); vd.src=v.dataUrl;
    var big=ov.querySelector(".vx-pl-big"), seek=ov.querySelector(".vx-pl-seek"), dolu=ov.querySelector(".dolu"), nok=ov.querySelector(".nok");
    var su=ov.querySelector(".su"), to=ov.querySelector(".to"), iOyn=ov.querySelector(".i-oyn"), iSes=ov.querySelector(".i-ses");
    var tl=ov.querySelector(".vx-tl"), track=ov.querySelector(".vx-tl-track"), tlHead=ov.querySelector(".vx-tl-head"), indBtn=ov.querySelector(".ind");
    ov.querySelector(".vx-pl-title").textContent=v.name||"video";
    var PLAY='<path d="M8 5v14l11-7z"/>', PAUSE='<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>';
    var SES_ON='<path d="M3 10v4h4l5 5V5L7 10H3z"/><path d="M15.5 8.5a4 4 0 010 7" fill="none" stroke="currentColor" stroke-width="2"/>', SES_OFF='<path d="M3 10v4h4l5 5V5L7 10H3z"/><path d="M16 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2"/>';
    function senkOyn(){ var p=_onizAktif || (!vd.paused && !vd.ended); iOyn.innerHTML=p?PAUSE:PLAY; big.classList.toggle("oynarken", p); }
    // [B] Düzenleme modunda ▶/boşluk/merkez = EDİT önizlemesi (kesit hızları + silinenler atlanır); değilse ham kaynak.
    function oynDur(){ if(pl.classList.contains("duzenle")){ onizToggle(); return; } try{ if(vd.paused||vd.ended) vd.play(); else vd.pause(); }catch(e){} }
    function senkSes(){ iSes.innerHTML=vd.muted?SES_OFF:SES_ON; }
    ov.querySelector(".oyn").onclick=oynDur; big.onclick=oynDur;
    vd.addEventListener("play", senkOyn); vd.addEventListener("pause", senkOyn); vd.addEventListener("ended", senkOyn);
    vd.addEventListener("loadedmetadata", function(){ to.textContent=fmtSure(vd.duration); });
    vd.addEventListener("timeupdate", function(){ var d=vd.duration||0, pr=d?(vd.currentTime/d):0; dolu.style.width=(pr*100)+"%"; nok.style.left=(pr*100)+"%"; try{ tlHead.style.left=(pr*100)+"%"; }catch(e){} su.textContent=fmtSure(vd.currentTime); });
    // [#7] seek hem ilerleme çubuğundan hem çizelgeden; AYNI %-eşleme (x -> zaman). İkisi aynı genişlik/hizada olduğundan birebir.
    function seekToEl(cx, el){ try{ var r=el.getBoundingClientRect(); var pr=Math.min(1,Math.max(0,(cx-r.left)/Math.max(1,r.width))); vd.currentTime=pr*(vd.duration||0); }catch(e){} }
    var kaydirEl=null;
    seek.addEventListener("mousedown", function(e){ kaydirEl=seek; seekToEl(e.clientX, seek); });
    tl.addEventListener("mousedown", function(e){ if(e.button!==0) return; kaydirEl=track; seekToEl(e.clientX, track); });
    function _mm(e){ if(kaydirEl) seekToEl(e.clientX, kaydirEl); }
    function _mu(){ kaydirEl=null; }
    document.addEventListener("mousemove", _mm); document.addEventListener("mouseup", _mu);
    function _tm(e){ if(kaydirEl && e.touches && e.touches[0]) seekToEl(e.touches[0].clientX, kaydirEl); }
    function _te(){ kaydirEl=null; }
    seek.addEventListener("touchstart", function(e){ if(e.touches&&e.touches[0]){ kaydirEl=seek; seekToEl(e.touches[0].clientX, seek); } }, {passive:true});
    tl.addEventListener("touchstart", function(e){ if(e.touches&&e.touches[0]){ kaydirEl=track; seekToEl(e.touches[0].clientX, track); } }, {passive:true});
    document.addEventListener("touchmove", _tm, {passive:true}); document.addEventListener("touchend", _te);
    ov.querySelector(".ses").onclick=function(){ vd.muted=!vd.muted; senkSes(); };
    // [#6] İndir: normal mod = videoyu indir (uzantı mp4/webm dataUrl'den); düzenleme modu = YENİ VIDEO olarak kaydet (render).
    indBtn.onclick=function(){ if(pl.classList.contains("duzenle")) kaydet(); else indir(v); };
    // ===== DÜZENLE (CapCut-vari çizelge): böl / sağ-tık (uzun-basma) hız+sil -> YENİ video (arka planda kodlama). =====
    var duzBtn=ov.querySelector(".duz");
    var _segler=null, _HIZLAR=[0.5,1,1.5,2,4], _onizAktif=false, _segMenuEl=null;
    function _toast(m,t){ try{ if(window.showToast) window.showToast(m,t||"info"); }catch(e){} }
    function duzAc(){
      if(!isFinite(vd.duration)||vd.duration<=0.2){ _toast("Video süresi henüz okunmadı, bir saniye sonra tekrar dene.","danger"); return; }
      pl.classList.add("duzenle"); try{ vd.pause(); }catch(e){} vd.playbackRate=1;
      try{ indBtn.setAttribute("title","Yeni video olarak kaydet"); }catch(e){}
      var dur=vd.duration;
      // [OTO-BÖL] Kayıttaki tweet<->liste geçiş anları (v.splitler) -> kesitlere ÖNCEDEN böl (yoksa tek kesit).
      var pts=[]; try{ if(Array.isArray(v.splitler)){ v.splitler.forEach(function(t){ t=+t; if(isFinite(t)&&t>0.4&&t<dur-0.4) pts.push(t); }); } }catch(e){}
      pts.sort(function(a,b){ return a-b; });
      var temiz=[]; pts.forEach(function(t){ if(!temiz.length||t-temiz[temiz.length-1]>0.4) temiz.push(t); });
      _segler=[]; var prev=0;
      temiz.forEach(function(t){ _segler.push({start:prev, end:t, dahil:true, hiz:1}); prev=t; });
      _segler.push({start:prev, end:dur, dahil:true, hiz:1});
      try{ if(Array.isArray(v.hizlar) && v.hizlar.length===_segler.length){ _segler.forEach(function(s,ix){ var h=+v.hizlar[ix]; if(h>0) s.hiz=h; }); } }catch(e){}   // [RT HIZLI KAYIT] ham video kesit hızlarıyla geldiyse (oto-render atlanmış/başarısız) editörde ÖN-SEÇİLİ gelir -> tek tık Kaydet
      segRender();
    }
    function duzKapat(){ _onizAktif=false; pl.classList.remove("duzenle"); vd.playbackRate=1; try{ vd.pause(); }catch(e){} segMenuKapat(); senkOyn(); try{ indBtn.setAttribute("title","İndir"); }catch(e){} }
    function segBol(){
      if(!_segler) return; var t=vd.currentTime;
      for(var i=0;i<_segler.length;i++){ var s=_segler[i]; if(t>s.start+0.25 && t<s.end-0.25){ _segler.splice(i,1,{start:s.start,end:t,dahil:s.dahil,hiz:s.hiz},{start:t,end:s.end,dahil:s.dahil,hiz:s.hiz}); segRender(); return; } }
      _toast("Bölme noktası bir kesidin ortasında olmalı (ucuna çok yakın değil).","danger");
    }
    // [#3+#4] sağ-tık / uzun-basma menüsü: hız seç + kesidi sil/geri al (satır-içi butonlar KALDIRILDI)
    function segMenuKapat(){ if(_segMenuEl){ try{ _segMenuEl.remove(); }catch(e){} _segMenuEl=null; document.removeEventListener("mousedown", _segMenuDis, true); } }
    function _segMenuDis(e){ if(_segMenuEl && !_segMenuEl.contains(e.target)) segMenuKapat(); }
    function segMenu(s, x, y){
      segMenuKapat();
      var m=document.createElement("div"); m.className="vx-segmenu";
      var hz='<div class="b">HIZ</div><div class="vx-segmenu-hz">'+_HIZLAR.map(function(h){ return '<button type="button" data-h="'+h+'"'+(h===s.hiz?' class="sec"':'')+'>'+h+'×</button>'; }).join("")+'</div>';
      m.innerHTML=hz+'<button type="button" class="vx-segmenu-sil'+(s.dahil?'':' geri')+'">'+(s.dahil?'Kesidi sil':'Geri al')+'</button>';
      document.body.appendChild(m);
      var mw=m.offsetWidth||160, mh=m.offsetHeight||120, vw=window.innerWidth||800, vh=window.innerHeight||600;
      m.style.left=Math.max(8, Math.min(x, vw-mw-8))+"px"; m.style.top=Math.max(8, Math.min(y, vh-mh-8))+"px";
      Array.prototype.forEach.call(m.querySelectorAll(".vx-segmenu-hz button"), function(b){ b.addEventListener("click", function(){ s.hiz=+b.getAttribute("data-h"); segMenuKapat(); segRender(); }); });
      m.querySelector(".vx-segmenu-sil").addEventListener("click", function(){ s.dahil=!s.dahil; segMenuKapat(); segRender(); });
      _segMenuEl=m;
      setTimeout(function(){ document.addEventListener("mousedown", _segMenuDis, true); }, 20);
    }
    function segRender(){
      if(!track||!_segler) return; var dur=vd.duration||1;
      track.innerHTML="";
      _segler.forEach(function(s, idx){
        var leftP=Math.max(0,Math.min(100, s.start/dur*100)), wP=Math.max(0,Math.min(100, (s.end-s.start)/dur*100));
        var blok=document.createElement("div"); blok.className="vx-seg"+(s.dahil?"":" silik");
        blok.style.left=leftP.toFixed(3)+"%"; blok.style.width=wP.toFixed(3)+"%";
        blok.innerHTML='<div class="vx-seg-in"><span class="vx-seg-no">'+(idx+1)+'</span><span class="vx-seg-sure">'+fmtSure(s.end-s.start)+'</span>'+(s.hiz!==1?'<span class="vx-seg-hz">'+s.hiz+'×</span>':'')+(s.dahil?'':'<span class="vx-seg-x">silindi</span>')+'</div>';
        blok.addEventListener("contextmenu", function(e){ e.preventDefault(); e.stopPropagation(); segMenu(s, e.clientX, e.clientY); });
        var lpT=null, lpX=0, lpY=0;
        blok.addEventListener("touchstart", function(e){ if(!(e.touches&&e.touches[0])) return; lpX=e.touches[0].clientX; lpY=e.touches[0].clientY; lpT=setTimeout(function(){ lpT=null; segMenu(s, lpX, lpY); }, 500); }, {passive:true});
        blok.addEventListener("touchmove", function(e){ if(lpT&&e.touches&&e.touches[0]&&(Math.abs(e.touches[0].clientX-lpX)>8||Math.abs(e.touches[0].clientY-lpY)>8)){ clearTimeout(lpT); lpT=null; } }, {passive:true});
        blok.addEventListener("touchend", function(){ if(lpT){ clearTimeout(lpT); lpT=null; } });
        track.appendChild(blok);
      });
      // bölme çizgileri (iç sınırlar) — konum çizelgede = ilerleme çubuğunda BİREBİR aynı
      for(var k=1;k<_segler.length;k++){ var cut=document.createElement("div"); cut.className="vx-tl-cut"; cut.style.left=(_segler[k].start/dur*100).toFixed(3)+"%"; track.appendChild(cut); }
      try{ var prNow=vd.duration?(vd.currentTime/vd.duration):0; tlHead.style.left=(prNow*100)+"%"; }catch(e){}
    }
    function _seekVe(t, cb){ var d=false; function on(){ if(d) return; d=true; try{ vd.removeEventListener("seeked",on); }catch(e){} cb(); } try{ vd.addEventListener("seeked", on); }catch(e){} try{ vd.currentTime=t; }catch(e){ on(); } setTimeout(on, 900); }
    function onizDurdur(){ _onizAktif=false; vd.playbackRate=1; try{ vd.pause(); }catch(e){} senkOyn(); }
    function onizToggle(){ if(_onizAktif) onizDurdur(); else onizle(); }
    function onizle(){
      if(!_segler) return; var kalan=_segler.filter(function(s){return s.dahil;}); if(!kalan.length){ _toast("Önizlenecek kesit yok.","danger"); return; }
      _onizAktif=true; senkOyn(); var i=0;
      function seg(){ if(!_onizAktif) return; if(i>=kalan.length){ _onizAktif=false; vd.playbackRate=1; try{vd.pause();}catch(e){} senkOyn(); return; } var s=kalan[i]; vd.playbackRate=s.hiz; _seekVe(s.start, function(){ if(!_onizAktif) return; try{ vd.play(); }catch(e){} tik(s); }); }
      function tik(s){ if(!_onizAktif) return; if(vd.currentTime>=s.end-0.03||vd.ended){ i++; seg(); return; } requestAnimationFrame(function(){ tik(s); }); }
      seg();
    }
    // [#1+#6] Kaydet = ARKA PLAN render + modal hemen kapanır + sağ-alt ilerleme toastı. (İndir butonu bunu çağırır.)
    function kaydet(){
      if(!_segler) return; var kalan=_segler.filter(function(s){return s.dahil;});
      if(!kalan.length){ _toast("En az bir kesit kalmalı.","danger"); return; }
      var w=vd.videoWidth||640, h=vd.videoHeight||360;
      var plan=_segler.map(function(s){ return {start:s.start, end:s.end, dahil:s.dahil, hiz:s.hiz}; });
      _onizAktif=false;
      vxBgRender({dataUrl:v.dataUrl, name:(v.name||"video")}, plan, w, h);
      kapan();
    }
    if(duzBtn) duzBtn.onclick=function(){ _onizAktif=false; duzAc(); };
    ov.querySelector(".vx-pe-bol").onclick=segBol;
    ov.querySelector(".vx-pe-onizle").onclick=onizToggle;
    ov.querySelector(".vx-pe-iptal").onclick=function(){ _onizAktif=false; duzKapat(); };
    var oncekiOf=""; try{ oncekiOf=document.body.style.overflow; }catch(e){}
    function kapan(){ try{ vd.pause(); }catch(e){} try{ document.body.style.overflow=oncekiOf; }catch(e){} document.removeEventListener("keydown",key); document.removeEventListener("mousemove",_mm); document.removeEventListener("mouseup",_mu); document.removeEventListener("touchmove",_tm); document.removeEventListener("touchend",_te); segMenuKapat(); ov.remove(); }
    ov.querySelector(".vx-pl-close").onclick=kapan;
    ov.addEventListener("click", function(e){ if(e.target===ov) kapan(); });
    function key(e){ if(e.key==="Escape"){ if(_segMenuEl){ segMenuKapat(); return; } if(pl.classList.contains("duzenle")){ _onizAktif=false; duzKapat(); return; } kapan(); } else if(e.key===" "||e.key==="k"){ e.preventDefault(); oynDur(); } else if(e.key==="ArrowRight"){ try{ vd.currentTime=Math.min((vd.duration||0),vd.currentTime+5); }catch(_){} } else if(e.key==="ArrowLeft"){ try{ vd.currentTime=Math.max(0,vd.currentTime-5); }catch(_){} } else if(e.key==="m"){ vd.muted=!vd.muted; senkSes(); } }
    document.addEventListener("keydown", key);
    try{ document.body.style.overflow="hidden"; }catch(e){}
    document.body.appendChild(ov);
    senkSes(); senkOyn();
    try{ var pp=vd.play(); if(pp&&pp.catch) pp.catch(function(){ senkOyn(); }); }catch(e){}
  }
  // [VIDEOX GALERİ] İkonlar Raporlarım galerisiyle BİREBİR (app.py _SVG_INDIR/_SVG_SIL kopyası).
  var _SVG_INDIR='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10"/><path d="M6 9.5l4 3.5 4-3.5"/><path d="M4.5 16.5h11"/></svg>';
  var _SVG_SIL='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6h11"/><path d="M8 6V4.5h4V6"/><path d="M6 6l.7 10h6.6L14 6"/><path d="M8.6 9v4M11.4 9v4"/></svg>';
  // İSİM DÜZENLEME (Raporlarım xGalRename birebir): çift-tık -> inline contenteditable; Enter/blur kaydet, Esc iptal.
  function vxRename(adEl, v){
    if(adEl._duzen) return;
    var cur=(adEl.textContent||"").trim();
    adEl._duzen=true; adEl.setAttribute("contenteditable","true"); adEl.classList.add("x-gal-ad-edit"); adEl.focus();
    try{ var rng=document.createRange(); rng.selectNodeContents(adEl); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); }catch(e){}
    var bitti=false;
    function son(kaydet){
      if(bitti) return; bitti=true;
      adEl.removeAttribute("contenteditable"); adEl.classList.remove("x-gal-ad-edit"); adEl._duzen=false;
      var yeni=(adEl.textContent||"").trim();
      if(!kaydet||!yeni||yeni===cur){ adEl.textContent=cur; return; }   // iptal/boş/aynı -> eski ad
      adEl.textContent=yeni; v.name=yeni; try{ put(v); }catch(e){}   // IndexedDB kaydı güncelle (kalıcı)
    }
    adEl.addEventListener("keydown", function kd(e){ if(e.key==="Enter"){ e.preventDefault(); adEl.removeEventListener("keydown",kd); adEl.blur(); } else if(e.key==="Escape"){ e.preventDefault(); adEl.removeEventListener("keydown",kd); son(false); } });
    adEl.addEventListener("blur", function ob(){ adEl.removeEventListener("blur",ob); son(true); });
  }
  // ALT SEÇİM ÇUBUĞU (Raporlarım .x-secim-bar birebir sınıf; Birleştir YOK -> videolar birleşmez, yalnız İndir+Sil).
  function vxSecilenler(){ var a=[]; try{ Array.prototype.forEach.call(document.querySelectorAll("#vx-videolarim .vx-check:checked"),function(c){ var card=c.closest(".x-gal-card"); if(card&&card.getAttribute("data-vid")) a.push(card.getAttribute("data-vid")); }); }catch(e){} return a; }
  function vxSecimBar(){
    var bar=document.getElementById("vx-secim-bar"); if(bar) return bar;
    bar=document.createElement("div"); bar.id="vx-secim-bar"; bar.className="x-secim-bar";
    bar.innerHTML='<span class="x-secim-sayi" id="vx-secim-sayi">0 seçili</span>'
      +'<button class="x-secim-btn" type="button" id="vx-s-ind" title="Seçili videoları indir">'+_SVG_INDIR+' İndir</button>'
      +'<button class="x-secim-btn danger" type="button" id="vx-s-sil" title="Seçili videoları sil">'+_SVG_SIL+' Sil</button>'
      +'<button class="x-secim-kapat" type="button" id="vx-s-kapat" title="Seçimi temizle">✕</button>';
    document.body.appendChild(bar);
    bar.querySelector("#vx-s-ind").addEventListener("click", vxSecimIndir);
    bar.querySelector("#vx-s-sil").addEventListener("click", vxSecimSil);
    bar.querySelector("#vx-s-kapat").addEventListener("click", vxSecimTemizle);
    return bar;
  }
  function vxSecimGuncelle(){ var bar=vxSecimBar(); var n=vxSecilenler().length; try{ document.getElementById("vx-secim-sayi").textContent=n+" seçili"; }catch(e){} if(n>0) bar.classList.add("acik"); else bar.classList.remove("acik"); }
  function vxSecimTemizle(){ try{ Array.prototype.forEach.call(document.querySelectorAll("#vx-videolarim .vx-check:checked"),function(c){ c.checked=false; }); }catch(e){} vxSecimGuncelle(); }
  function vxSecimIndir(){ var ids=vxSecilenler(); if(!ids.length) return; liste().then(function(arr){ var map={}; arr.forEach(function(v){ map[v.id]=v; }); ids.forEach(function(id,i){ var v=map[id]; if(v) setTimeout(function(){ indir(v); }, i*450); }); }); }
  // Silme onayı Raporlarım ile BİREBİR: panelin xConfirm stilli dialog'u (native confirm değil).
  function vxSilOnay(mesaj, baslik){ try{ if(window.xConfirm) return window.xConfirm(mesaj, { title:baslik, okText:"Sil", danger:true, icon:(window._XSVG_COP||undefined) }); }catch(e){} return Promise.resolve(window.confirm(mesaj)); }
  function vxSecimSil(){ var ids=vxSecilenler(); if(!ids.length) return; vxSilOnay(ids.length+" videoyu silmek istediğine emin misin? Bu işlem geri alınamaz.", "Seçilenleri Sil").then(function(ok){ if(!ok) return; Promise.all(ids.map(function(id){ return del(id); })).then(function(){ renderVideolar(); }); }); }
  function renderVideolar(){
    var box=document.getElementById("vx-videolarim"); if(!box) return;
    liste().then(function(arr){
      arr.sort(function(a,b){ return (b.ts||0)-(a.ts||0); });
      try{ var cb=document.getElementById("vx-count"); if(cb){ cb.textContent=String(arr.length); cb.style.display = arr.length ? "inline-flex" : "none"; } }catch(e){}
      if(!arr.length){ box.innerHTML="<div class=\"vx-bos\">Henüz video yok. Video'matik ile veya X'te RT videosu alınca burada birikir.</div>"; vxSecimGuncelle(); return; }
      box.innerHTML="";
      var grid=document.createElement("div"); grid.className="x-gal-grid"; box.appendChild(grid);
      arr.forEach(function(v){
        var t=""; try{ t=new Date(v.ts).toLocaleDateString("tr-TR"); }catch(e){}
        var card=document.createElement("div"); card.className="x-gal-card"; card.setAttribute("data-vid", v.id); card.title="Aç";
        card.innerHTML="<div class=\"x-gal-page\">"
            +"<input type=\"checkbox\" class=\"x-gal-check vx-check\" title=\"Seç (toplu işlem)\">"
            +"<div class=\"vx-poster yok\"><div class=\"vx-play\"><svg viewBox=\"0 0 24 24\"><path d=\"M8 5v14l11-7z\"/></svg></div></div>"
            +"<span class=\"vx-sure\" style=\"display:none\"></span>"
            +"<div class=\"x-gal-ara\"><button class=\"x-gal-ikon vx-ind\" type=\"button\" title=\"İndir\">"+_SVG_INDIR+"</button>"
            +"<button class=\"x-gal-ikon x-gal-sil vx-sil\" type=\"button\" title=\"Sil\">"+_SVG_SIL+"</button></div>"
          +"</div>"
          +"<div class=\"x-gal-meta\"><div class=\"x-gal-ad\" title=\"Çift tıkla: adı düzenle\"></div><div class=\"x-gal-alt\"></div></div>";
        var adEl=card.querySelector(".x-gal-ad"); adEl.textContent=v.name||"video";
        card.querySelector(".x-gal-alt").textContent=fmtB(v.size)+" · "+t;
        var poster=card.querySelector(".vx-poster"), sureEl=card.querySelector(".vx-sure"), chk=card.querySelector(".vx-check");
        posterUret(v, function(p, dur){
          try{ if(p){ var im=document.createElement("img"); im.alt=""; im.src=p; poster.insertBefore(im, poster.firstChild); poster.classList.remove("yok"); } }catch(e){}
          try{ if(dur>0){ sureEl.textContent=fmtSure(dur); sureEl.style.display="block"; } }catch(e){}
        });
        var _rendering=!!(_vxRenderKart.id && v.id===_vxRenderKart.id);   // [RT HIZLI KAYIT] bu kart OTO-render ediliyor
        if(_rendering){
          // KİLİTLİ KART: izlenemez (▶ yok, tıklama/indir/sil/seç kapalı -> CSS pointer-events:none), ortada % overlay (toast yerine).
          card.classList.add("vx-rendering"); card.title="Video hazırlanıyor…";
          try{ var _pl=card.querySelector(".vx-play"); if(_pl) _pl.remove(); }catch(e){}
          try{ var _ara=card.querySelector(".x-gal-ara"); if(_ara) _ara.style.display="none"; }catch(e){}
          try{ if(chk) chk.style.display="none"; }catch(e){}
          var ov=document.createElement("div"); ov.className="vx-render-ov";
          ov.innerHTML='<div class="vx-render-sp"></div><div class="vx-render-pct">%'+(_vxRenderKart.pct||0)+'</div><div class="vx-render-tx">Hazırlanıyor</div>';
          try{ card.querySelector(".x-gal-page").appendChild(ov); }catch(e){}
        } else {
          card.addEventListener("click", function(){
            if(vxSecilenler().length>0){ chk.checked=!chk.checked; vxSecimGuncelle(); return; }   // seçim modu: kart tık = seç/bırak
            vxPlayer(v);
          });
          chk.addEventListener("click", function(e){ e.stopPropagation(); });
          chk.addEventListener("change", vxSecimGuncelle);
          card.querySelector(".vx-ind").addEventListener("click", function(e){ e.stopPropagation(); indir(v); });
          card.querySelector(".vx-sil").addEventListener("click", function(e){ e.stopPropagation(); vxSilOnay("Bu videoyu silmek istediğine emin misin? Bu işlem geri alınamaz.", "Videoyu Sil").then(function(ok){ if(ok) del(v.id).then(renderVideolar); }); });
          adEl.addEventListener("click", function(e){ e.stopPropagation(); });
          adEl.addEventListener("dblclick", function(e){ e.stopPropagation(); vxRename(adEl, v); });
        }
        grid.appendChild(card);
      });
      vxSecimGuncelle();
    });
  }
  function metinDegis(btn, eski, yeni){ try{ Array.prototype.forEach.call(btn.childNodes,function(n){ if(n.nodeType===3 && n.textContent.indexOf(eski)!==-1){ n.textContent=n.textContent.replace(eski,yeni); } }); }catch(e){} }
  function donustur(){
    try{
      stil();
      document.title="VideoX";
      try{ var am=document.querySelector('meta[name="apple-mobile-web-app-title"]'); if(am) am.setAttribute("content","VideoX"); }catch(e){}
      var tt=document.querySelector("h1 .title-text"); if(tt) tt.textContent="VideoX";
      var lo=document.querySelector("h1 .emoji svg"); if(lo){ lo.outerHTML='<svg width="30" height="30" viewBox="0 0 32 32" style="display:block" xmlns="http://www.w3.org/2000/svg"><rect width="32" height="32" rx="7" fill="#f4212e"/><g fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12V9h3"/><path d="M20 9h3v3"/><path d="M23 20v3h-3"/><path d="M12 23H9v-3"/></g><circle cx="16" cy="16" r="3.2" fill="#ffffff"/></svg>'; }
      try{ var h1=document.querySelector("h1"); var sub=h1 && h1.nextElementSibling; if(sub && sub.tagName==="P") sub.textContent="Çoklu tweet RT listesi videosu üret ve sakla"; }catch(e){}
      // [VIDEOX KILAVUZ] GörüntüX kullanım kılavuzunu VideoX kılavuzuyla değiştir (ayrı kılavuz).
      try{ Array.prototype.forEach.call(document.querySelectorAll("h2"),function(h){ if((h.textContent||"").indexOf("GörüntüX Eklentisi")!==-1) h.textContent="GörüntüX/VideoX Eklentisi"; }); }catch(e){}
      try{ var kh3=document.getElementById("x-kilavuz-h3"); if(kh3){ Array.prototype.forEach.call(kh3.childNodes,function(n){ if(n.nodeType===3 && n.textContent.trim()) n.textContent="Kurulum ve VideoX Kullanım Kılavuzu"; }); } }catch(e){}
      try{ var kic=document.getElementById("x-kilavuz-icerik"); if(kic){ kic.innerHTML=`
        <div style="font-weight:800;color:#1d9bf0;margin:4px 0 6px;font-size:12.5px;">1 · KURULUM (ilk kez)</div>
        <ol style="padding-left:20px;margin:0 0 6px;">
          <li><b>İndir ve çıkar:</b> <b>Eklentiyi İndir</b> ile zip iner; <b>sabit bir klasöre</b> çıkar (taşıma/silme).</li>
          <li><b>Geliştirici modu:</b> <code>chrome://extensions</code> → <b>Geliştirici modu</b> AÇIK.</li>
          <li><b>Yükle:</b> <b>Paketlenmemiş öğe yükle</b> → çıkardığın <b>klasörü</b> seç.</li>
          <li><b>Hazır:</b> sağ-üst kutu <b>yeşil</b> olunca kurulum tamam.</li>
        </ol>
        <div style="font-weight:800;color:#f4212e;margin:16px 0 6px;font-size:12.5px;">2 · X'TE VİDEO ALMA (tek tweet)</div>
        <ul style="padding-left:20px;margin:0 0 6px;">
          <li>Tweet detayında sol-nav <b>yeşil "+"</b> butonuna <b>SAĞ-TIK</b> → buton <b>kırmızı video moduna</b> döner.</li>
          <li><b>SOL-TIK</b> → <b>Paylaş</b> (bu sekme) → önce tweet, sonra <b>/retweets listesi</b> videoya alınır → biter → <b>Videolarım</b>'a düşer.</li>
        </ul>
        <div style="font-weight:800;color:#f4212e;margin:16px 0 6px;font-size:12.5px;">3 · VİDEO'MATİK (toplu → tek video)</div>
        <ul style="padding-left:20px;margin:0 0 6px;">
          <li><b>Video'matik</b> sekmesine birden çok X tweet linkini (her satıra bir) yapıştır → <b>Başlat</b>.</li>
          <li>X sekmesi öne gelir; <b>ortadaki "Kaydı Başlat"a bas</b> → <b>"Bu sekmeyi paylaş"</b> onayı → tüm tweet'ler <b>ardı ardına tek videoda</b> birleşir; ad <b>Tweet-ID'li</b> olur.</li>
        </ul>
        <div style="font-weight:800;color:#00ba7c;margin:16px 0 6px;font-size:12.5px;">4 · VİDEOLARIM</div>
        <ul style="padding-left:20px;margin:0;">
          <li>Kaydedilen videolar <b>Videolarım</b> sekmesinde <b>kalıcı</b> saklanır (silinene kadar): <b>Oynat / İndir / Sil</b>.</li>
        </ul>`; } }catch(e){}
      var rb=document.querySelector('[data-tab="tab-format"]'); if(rb){ metinDegis(rb,"Raporlarım","Videolarım"); if(!document.getElementById("vx-count")){ var cb=document.createElement("span"); cb.id="vx-count"; cb.className="tab-count-badge"; cb.style.display="none"; cb.textContent="0"; rb.appendChild(cb); } }
      var ab=document.querySelector('[data-tab="tab-auto"]'); if(ab) metinDegis(ab,"Rapor'matik","Video'matik");
      var tf=document.getElementById("tab-format");
      if(tf && !document.getElementById("vx-videolarim")){ Array.prototype.forEach.call(tf.children,function(c){ try{ c.style.display="none"; }catch(e){} }); var box=document.createElement("div"); box.id="vx-videolarim"; tf.appendChild(box); renderVideolar(); }
      var ta=document.getElementById("tab-auto");
      if(ta && !document.getElementById("vx-videomatik")){
        Array.prototype.forEach.call(ta.children,function(c){ try{ c.style.display="none"; }catch(e){} });
        var vm=document.createElement("div"); vm.id="vx-videomatik";
        // Rapor'matik kartı GİBİ: aynı .card / .x-shead / .form-group / .btn + CANLI link önizleme (ekleme mantığı birebir).
        vm.innerHTML=`<div class="card"><h3 class="x-shead"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7.5"/><circle cx="10" cy="10" r="3" fill="currentColor"/></svg>Video'matik ile Toplu Video Üretme</h3>
          <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 20px;">Chrome'daki <b>GörüntüX/VideoX</b> eklentisiyle çalışır. Birden çok X tweet linkini aşağıya yapıştır; eklenti hepsini ardı ardına ziyaret edip her birinin RT listesini <b>tek videoda</b> birleştirir. Çıktının adı <b>Tweet-ID</b>'li olur.</p>
          <div class="form-group" id="vx-vm-group"><label for="vx-vm-ta">Video Alınacak X Tweet Linkleri (Her Satıra Bir):</label><textarea id="vx-vm-ta" style="height:38px; min-height:38px; max-height:38px; resize:none; overflow-y:hidden; line-height:24px; padding:6px 12px;" placeholder="https://x.com/kullanici/status/123...&#10;https://x.com/kullanici/status/456..."></textarea></div>
          <div id="vx-vm-preview" style="display:none; margin-bottom:20px; border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:14px; background:rgba(244,33,46,0.06);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h5 style="margin:0; font-size:14px; font-weight:600; color:#e7e9ea;">🎥 Video Alınacak Tweetler</h5>
              <div style="display:flex; align-items:center; gap:8px;">
                <button type="button" id="vx-vm-clear" style="background:rgba(224,36,94,0.1); border:1px solid rgba(224,36,94,0.2); color:var(--danger-color,#e0245e); font-size:11px; padding:2px 8px; border-radius:6px; cursor:pointer; font-weight:600;">Temizle</button>
                <span id="vx-vm-count" style="font-size:12px; font-weight:bold; background:#f4212e; color:white; padding:2px 8px; border-radius:10px;">0 adet</span>
              </div>
            </div>
            <div id="vx-vm-list" style="max-height:500px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding-right:4px;"></div>
          </div>
          <div style="display:flex; gap:15px;"><button class="btn" style="flex:1; background:#f4212e; border-color:#f4212e; color:#fff;" id="vx-vm-start"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7.5"/><circle cx="10" cy="10" r="3.4" fill="currentColor"/></svg> Video'matik Başlat</button></div>
          <div class="vx-hint" style="margin-top:12px; min-height:16px;"></div></div>`;
        ta.appendChild(vm);
        // --- CANLI ÖNİZLEME (Rapor'matik "accumulatedLinks + updateLinksPreview" mantığı birebir, X-tweet özel) ---
        var vmLinks=[];
        function vmClean(l){ l=String(l||"").trim(); try{ if(typeof xCleanLink==="function") return xCleanLink(l); }catch(e){} return l.split("?")[0].split("#")[0]; }
        function vmId(l){ var m=String(l||"").match(/status\/(\d+)/); return m?m[1]:""; }
        function vmRender(){
          var pv=document.getElementById("vx-vm-preview"), ls=document.getElementById("vx-vm-list"), ct=document.getElementById("vx-vm-count");
          if(!pv||!ls||!ct) return;
          if(!vmLinks.length){ pv.style.display="none"; ls.innerHTML=""; return; }
          pv.style.display="block"; ct.textContent=vmLinks.length+" adet";
          var html="";
          vmLinks.forEach(function(u){
            var id=vmId(u);
            html+='<div style="display:flex; justify-content:space-between; align-items:center; font-size:12px;">';
            html+="<a href='"+esc(u)+"' target='_blank' style='color:var(--text-secondary); text-decoration:none; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:80%;'>&#128279; Tweet ID'si: "+esc(id||u)+"</a>";
            html+='<button type="button" class="vx-vm-del" data-u="'+esc(u)+'" style="background:none; border:none; color:var(--danger-color,#e0245e); cursor:pointer; font-weight:bold; font-size:12px; padding:2px 6px;">&#10060;</button>';
            html+='</div>';
          });
          ls.innerHTML=html;
          Array.prototype.forEach.call(ls.querySelectorAll(".vx-vm-del"),function(b){ b.onclick=function(){ var u=b.getAttribute("data-u"); var i=vmLinks.indexOf(u); if(i!==-1){ vmLinks.splice(i,1); vmRender(); } }; });
        }
        function vmEmme(){
          var el=document.getElementById("vx-vm-ta"); if(!el) return;
          var lines=(el.value||"").split(/\s+/).map(function(x){ return x.trim(); }).filter(Boolean);
          var kalan=[], eklendi=0;
          lines.forEach(function(ln){
            if(/status\/\d+/.test(ln)){ var c=vmClean(ln); var idc=vmId(c); var dup=vmLinks.some(function(x){ return idc && vmId(x)===idc; }); if(!dup){ vmLinks.push(c); eklendi++; } }
            else { kalan.push(ln); }
          });
          if(eklendi>0){ el.value=kalan.join("\n"); vmRender(); try{ if(typeof autoResizeTextarea==="function") autoResizeTextarea(el); }catch(e){} try{ if(typeof showToast==="function") showToast(eklendi+" link eklendi","success"); }catch(e){} }
        }
        var taEl=document.getElementById("vx-vm-ta");
        if(taEl){
          taEl.addEventListener("input", function(){ try{ if(typeof autoResizeTextarea==="function") autoResizeTextarea(taEl); }catch(e){} vmEmme(); });
          taEl.addEventListener("paste", function(){ setTimeout(vmEmme,30); });
        }
        var clr=document.getElementById("vx-vm-clear");
        if(clr) clr.addEventListener("click", function(){ vmLinks=[]; vmRender(); var e=document.getElementById("vx-vm-ta"); if(e){ e.value=""; try{ if(typeof autoResizeTextarea==="function") autoResizeTextarea(e); }catch(_){} } });
        vm.querySelector("#vx-vm-start").addEventListener("click",function(){
          var h=vm.querySelector(".vx-hint");
          vmEmme();   // textarea'da kalan yapıştırılmamış linkleri de son bir kez emdir
          var links=vmLinks.slice();
          if(!links.length){ h.style.color="#f4212e"; h.textContent="Geçerli tweet linki bulunamadı."; return; }
          window.postMessage({ type:"X_VIDEOMATIK_BASLAT", links:links }, "*");
          h.style.color="#00ba7c"; h.textContent=links.length+" tweet X sekmesine gönderildi — açılan X sekmesinde ortadaki \"Kaydı Başlat\"a basıp paylaşımı onayla.";
        });
      }
    }catch(e){}
  }
  window.addEventListener("message", function(ev){
    if(ev.source!==window) return; var d=ev.data; if(!d || d.type!=="GX_LOCAL_VIDEOX" || !d.dataUrl) return;
    var size=0; try{ var ci=d.dataUrl.indexOf(","); size=Math.round((d.dataUrl.length-(ci+1))*0.75); }catch(e){}
    var _vid={ id:"vx_"+(d.ts||Date.now()), dataUrl:d.dataUrl, name:d.name||"video", ts:d.ts||Date.now(), size:size, splitler:(Array.isArray(d.splitler)?d.splitler:[]), hizlar:(Array.isArray(d.hizlar)?d.hizlar:[]) };   // [ÇİFT-TESLİM FIX] id=teslim ts'inden DETERMİNİSTİK (random ek YOK) -> aynı item iki kez gelirse put ÜZERİNE yazar (2 kayıt olmaz)
    // Ham videoyu ÖNCE sakla (kayıt asla kaybolmaz), sonra RT hızlı kayıt ise OTOMATİK normale çevir (bitince ham silinir).
    put(_vid).then(function(){ renderVideolar(); try{ vxOtoRenderDene(_vid); }catch(e){} });
  });
  // Eski GoruntuX 1-gunluk deposundaki (goruntux_videos) videolari KALICI goruntux_videox'e tasi (bir kez; idempotent).
  // Eski GoruntuX 1-gunluk goruntux_videos -> KALICI goruntux_videox TASI (kopyala + KAYNAGI TEMIZLE), BIR KEZ.
  // (Eskiden her yenilemede re-kopyaliyordu -> silinen video kaynakta durdugu icin geri geliyordu. FIX.)
  function migrate(){
    return new Promise(function(res){
      try{
        try{ if(localStorage.getItem("vx_migrated")==="1"){ res(); return; } }catch(e){}
        var bitir=function(){ try{ localStorage.setItem("vx_migrated","1"); }catch(e){} res(); };
        var rq=indexedDB.open("goruntux_videos");
        rq.onsuccess=function(){ var odb=rq.result;
          try{
            if(!odb.objectStoreNames.contains("videos")){ try{odb.close();}catch(e){} bitir(); return; }
            var g=odb.transaction("videos","readonly").objectStore("videos").getAll();
            g.onsuccess=function(){ var arr=g.result||[];
              Promise.all(arr.map(function(v){ return put({ id:v.id, dataUrl:v.dataUrl, name:v.name||"video", ts:v.ts||Date.now(), size:v.size||0 }); })).then(function(){
                try{ var cl=odb.transaction("videos","readwrite").objectStore("videos").clear(); cl.onsuccess=function(){ try{odb.close();}catch(e){} bitir(); }; cl.onerror=function(){ try{odb.close();}catch(e){} bitir(); }; }
                catch(e){ try{odb.close();}catch(_){} bitir(); }
              });
            };
            g.onerror=function(){ try{odb.close();}catch(e){} bitir(); };
          }catch(e){ try{odb.close();}catch(_){} bitir(); }
        };
        rq.onerror=function(){ bitir(); };
      }catch(e){ res(); }
    });
  }
  function basla(){ openDb().then(function(db){ _db=db; return migrate(); }).then(function(){ donustur(); }); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",basla); else basla();
})();

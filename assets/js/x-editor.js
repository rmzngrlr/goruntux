
/* GörüntüX — Rapor Editörü (Faz 4c: sürükle-bırak parça sıralama + görünür Metin Ekle + stil şeridi).
   Parçalar (gorsel/metin/link) tutamaktan (⠿) SÜRÜKLENEREK yer değiştirir. "+ Metin Ekle" kartın
   üstünde; yeni metin en alta eklenir + oraya kaydırılır. TEK-KAYNAK: plan generateBlob(__planOnly). */
(function () {
  "use strict";
  var XE = (window.XEditor = window.XEditor || {});
  XE.VERSION = "9j54 · 2026-12-12 [RAF RAPOR ADI]: Raftan (hicbir rapor acik degilken) yeni rapor adi 'PDF Yakalama - tarih' oluyordu (sacma). FIX: ad artik tarih-saat, or. 12 Aralik 2026 01-52-04; kaynak/aktif-rapor onek kaldirildi. || 9j53 · 2026-12-10 [PROFIL TARAMA OTO-RAPOR FIX-2]: IKI divert yolu vardi; refreshStatus poll (_rafaGider) oto-kayittan ONCE dogrudan rafa tasiyordu. _rafaGider hesabina da profil karti muafiyeti (xProfilRaporAdiCoz(manuel_list)) -> profil taramasi artik rafa gitmez, oto-rapor olusur. || 9j52 · 2026-12-10 [PROFIL TARAMA OTO-RAPOR]: Profil taramasi da Rapormatik gibi -> hicbir rapor acik degilse OTOMATIK rapor olusturur, adi = hesap adi. Oto-kayit no-report dalinda havuzda profil karti (is_profile) varsa tepsiye-divert ATLANIR; ad zaten xProfilRaporAdiCoz ile havuzdan tureniyordu. ||9j51 · 2026-12-10 [RAF LB OKSUZ]: Raftan oge silinince (× / Tumunu sil) o ogenin ACIK tam-ekran (lightbox) onizlemesi otomatik kapanir -> oksuz kalmaz. window.__xEdLightboxSrc (acik src) + __xEdLightboxKapat (global kapat) + _rafLbKapatEger (silinen src gosteriliyorsa kapat). Bayrak x_raf_lb_oto_kapat=0 -> eski (kapali). || 9j50 · 2026-12-08 [LISTE DURUM TUMUNU-SEC FIX-2]: 9j49 yetmedi — GERCEK editorde execCommand listeyi <div> ile sarıyor (.ed-metin>div>ol>li). 9j49 tumunu-sec'te startContainer=.ed-metin'den 1 seviye inip <div>'e variyor, oradan YUKARI yuruyunce ol'u bulamiyordu (ol o div'in ICINDE). FIX-2: o offsetteki cocuga indikten sonra EN DERIN ilk-cocuga kadar in (while firstChild -> li metni), sonra yukari yuru -> li -> ol. Tek-satir caret (startContainer=text) degismeden calisir. ⚠DERS: sentetik innerHTML='<ol><li>' testi GERCEK DOM'u (div-sarmali) yansitmadi -> gercek liste kurup test et. || 9j49 · 2026-12-08 [LISTE DURUM TUMUNU-SEC FIX]: Iki+ satirli numarali/maddeli listede Ctrl+A / tumunu-sec yapinca buton vurgusu YANMIYORDU. KOK: selectNodeContents(.ed-metin) -> range.startContainer = .ed-metin ELEMENTI (offset 0); _listeDurumu yukari yuruyunce hemen .ed-metin sinirina carpip null donuyordu. FIX: _rtListeSenk'te startContainer element ise once gercek baslangic dugumune in (childNodes[startOffset]), sonra _listeDurumu. ||9j48 · 2026-12-08 [LISTE DURUM GOSTERGE]: Secili metin/satir/paragraf numarali mi maddeli mi -> sag-tik panelindeki madde/numara butonu CANLI 'aktif' vurgu alir (B/I/U gibi mavi dolu). _listeDurumu (secim anchor'undan .ed-metin sinirina kadar yurur -> ul/ol) + _rtListeSenk (madde=insertUnorderedList, numara=insertOrderedList butonlarini toggle). 3 tetik: (1) panel acilisinda _rtInfo.range'e gore, (2) madde/numara toggle sonrasi _listeGirintiUygula icinde, (3) CANLI: panel acikken selectionchange (debounce 60ms) -> ok tuslariyla satir gezerken anlik. Yalniz gorsel; _rtInfo.range'e dokunmaz (uygulama hedefi degismez). Bayrak x_ed_liste_durum='0' -> sonuk (butonlar isaretlenmez). YEREL (yalniz X_EDITOR_JS; Word/PDF/HTML_TEMPLATE degismedi). || 9j47 · 2026-12-08 [LISTE ARAC IPUCU]: Sag-tik panelindeki yeni Liste/Girinti butonlarina (madde/numara/girinti+/girinti-) sistem temali arac ipucu (tooltip) eklendi. _tooltipKur gate'ine sag-tik paneli ici (_rtIci = #ed-rt-panel) eklendi -> body'e ekli panel de artik styled #ed-tip balonu gosterir; 4 buton native title yerine data-tip kullanir (Madde isaretli liste / Numarali liste / Girintiyi artir / Girintiyi azalt) -> native title flashi yok, Turkce styled balon. YEREL (yalniz X_EDITOR_JS; HTML_TEMPLATE / Word / PDF degismedi). || 9j46 · 2026-12-08 [LISTE/GIRINTI]: Editor metin alanina madde isaretli liste + numarali liste + girinti (sag-tik panelinde Liste/Girinti satiri, 4 SVG buton: madde/numara/girinti+/girinti-). Yalniz NORMAL metin parcasinda (ara baslik .ed-abas ve link alani .ed-link-edit HARIC); secim olmasa da imlecin satirina uygulanir (_listeGirintiUygula -> execCommand insertUnorderedList/insertOrderedList/indent/outdent; girinti styleWithCSS=true -> margin-left). Panel rt-lb butonlari auto-kapanmadan muaf (girinti art arda basilabilir). KALICILIK: sanitizeMetin + _blokDuzle ul/ol/li yapisini ve sol-marjli girinti divini (data-ind -> margin-left normalize, 0-480px) KORUR (eskiden _blokDuzle hepsini <br>'ye dumduz ediyordu, walk allowlist disi silerdi); renderMetin regex ul|ol|li|div eklendi (liste-only metin kacisli olmasin). CIKTI: Word (LOCAL_DOCX_JS textXml) liste varsa paragraf DIZISI -> her li kendi <w:p> + <w:ind> sol girinti + isaret/numara DUZ METIN (numbering.xml YOK -> daima gecerli docx; Word-ici duzenlemede yeniden-numaralanmaz); nested liste (li-ici VE Chrome indent <ul><ul>) + girinti divi (px*15 twip) desteklenir; liste YOKSA eski tek-paragraf yol birebir (regresyon-guvenli). PDF (HTML_TEMPLATE _pmListe/mBlok) pdfmake yerlesik ul/ol (oto isaret/numara) + girinti margin; liste yoksa eski _pmRuns yol. Koyu temada execCommand enjekte color:rgb(0,0,0) span zaten mevcut CSS override ile acik gosterilir. Bayrak x_ed_liste=0 -> eski duz davranis (liste/girinti kapali, sanitize <br>'ye duzler). YEREL dogrulama (3011 gercek editor+docx+pdf): madde/numara/girinti/outdent/toggle-off round-trip (sanitize birebir korur), Word nested bullet+numara+girinti 360/720/1200 twip, PDF uretim 9KB hatasiz, duz metin regresyon (2 br, w:ind yok). || 9j45 · 2026-12-07 [RAF HAYALET DOM]: Raf (Taslak Rafi) BOS (0 oge, yesil sekme gizli) iken Galeri/Sirala'dan kart surukleyince acilan dock'ta DAHA ONCE SILINEN ogeler hayalet gibi gorunuyordu ('Raftakiler 7', 'Bu Rapora Ekle 7'). Kok neden: _ciz bos dalda paneli SADECE display:none yapip ciyordu, ic DOM (liste+sayac+butonlar) gizli panelde duruyordu; galeri surukleme _galDropModAc paneli _ciz'siz sadece display:flex ile aciyordu -> son dolu cizimin bayat DOM'u gorunuyordu. Veri DOGRU: _ciz hem dolu hem bos dalda _persist cagiriyor -> silme IndexedDB'ye yazili (reload'da geri gelmez); butonlar canli __xPdfYakTepsi okur (snapshot degil) -> veri geri-gelme riski yok, TAMAMEN gorsel. FIX: (1) _ciz bos dali ic DOM'u (baslik+liste+altlar) temizler; (2) _galDropModAc paneli acmadan once _ciz() ile senkronlar + bos rafta 'buraya birak' placeholder gosterir (drop hedefi olarak acik kalir). Bayrak x_raf_dock_sync=0 -> eski davranis. || 9j44 · 2026-12-07 [GALERI HIDRE GOZCU]: Galeri 'Icerikler yukleniyor' takilmasi/gec acilmasi cozuldu. Kok neden: __xEdHidre bayragini (galeri yukleme ekrani) YALNIZ 1.5sn /api/status poll temizliyordu; baseline __xSonHavuzSayi=0 -> en az 2 tik gecikme (gec yuklenir); poll temizleme dalinin kosullari (modal .active, !__xEdAcCalisiyor, !force-tray, buyume durdu, __xEdBekle==null) biri bozulursa (arka planda acilan rapor, askida kalan XE.ac, durmus poll) bayrak SURESIZ takili -> hic acilmaz. FIX: _galeriCiz yukleme ekranini gosterince poll-BAGIMSIZ gozcu XE._galHidreIzle baslar -> ~450ms'de bir /api/status sayisini okur, 2 ardisik okumada SABITLENINCE __xEdHidre kapatir + XE.ac({}) ile belgeyi tam havuzdan kurar + gercek kartlar (tipik ~0.9sn); SERT TAVAN 6sn (modal/flag/poll ne olursa olsun temizler, askida XE.ac bayragini zorla acar). Poll zaten once temizlerse gozcu durur (cakisma yok). Editor X ile KAPANIRSA gozcu durur + XE.ac modali YENIDEN ACMAZ (modal .active guard; kapat _galeriModu sifirlamadigi icin sart). Veri-kaybi korumasi korunur (render oncesi sayi sabitlenmesini bekler, belge tam havuzdan kurulur). Bayrak x_gal_hidre_izle=0 -> gozcu kapali (eski poll-only). || 9j43 · 2026-12-07 [RAFA MENU TOOLTIP]: Rafa Gonder menusu (Kopyala/Tasi) tooltip'leri artik SISTEM temali (#ed-tip koyu balon), native title degil. Kok neden: _tooltipKur document mouseover kapisi yalniz .ed-yak-dock veya aktif #editorModal ici icin calisiyordu; menu body'e fixed eklendiginden disarida kaliyordu -> native title. FIX: kapiya .ed-tepsi-menu eklendi + menu butonlari title yerine data-tip (duzgun Turkce, native hic cikmaz). || 9j42 · 2026-12-07 [RAFA GONDER MENUSU]: Bolum kartindaki tek 'Rafa' butonu artik tikla->asagi acilir menu: KOPYALA (bolum raporda kalir, icerigi Taslak Rafina kopyalanir) + TASI (bolum silinir, icerigi tasinir). Ikisi de YALNIZ SVG ikon + title. Kopyala = tasima motorunun aynisi (_bolumTepsiyePush derin-kopya) ama _sil YOK. Menu body'e fixed, buton altina konumlanir; disari tik/scroll/resize/Escape kapatir; acikken tekrar tik = kapat. CSS .ed-tepsi-menu (ed-szc-pop deseni). || 9j41 · 2026-12-07 [TEPSI CIZGI ORTALA+AUTO-SCROLL]: Raftan iki bolum arasina oge birakirken mavi cizgi artik iki kartin TAM ORTASINDA (kartlar arasi ed-ekle-zon nedeniyle gercek bosluk ~37px; eski sabit -7px alt-karta yapisiyordu). Pseudo top/bottom CSS degiskeniyle (gercek orta - kart kenari) surulur; surukleme boyunca zon +Bolum/+Not butonlari gizli (ed-tray-aktif). Ayrica tepsi surukleme icin KENAR AUTO-SCROLL (eskiden yalniz ic reorder _drag'de vardi): isaretci ust/alt kenara (EDGE 80, SPEED 16) yaklasinca liste kayar + isaretci sabitken cizgi tazelenir. Bayrak x_gal_cizgi_ortala=0 -> eski (kenar) ofset davranisi. || 9j40 · 2026-12-07 [EKLEME CIZGISI ORTALA]: Galeri/Sirala ekleme-cizgisi (surukle-birak isaretcisi) TUM baglamlarda gap ORTASINDA. Eski: yalniz duz kart ortaliydi; kume kutusu (overflow:hidden disariyi kirpar) ve raf->editor (ed-tray box-shadow) KENARA yapisiyordu. FIX (additive, html:not(.x-gal-ins-eski)): kume overflow:visible + baslik radius + cizgi -10px; ed-tray kenar-shadow yerine gap-ortasi yatay pseudo; ozet -11px. Bayrak x_gal_cizgi_ortala=0 -> eski. || 9j39 · 2026-12-06 [METINDUZ HIZA]: Metin Duzenle degistirilen metni orijinal kutunun HIZASINA gore yerlestirir (eski hep sol-sabit x:g.x -> ortali avatar/baslikta genis yeni yazi saga tasiyordu). OTOMATIK ortali-tespit (sayfa merkezi, sol/sag marj ~esit -> orta: x=g.x+g.w/2-wpt/2) + MANUEL inline Sol/Orta/Sag dugmesi (_mdHiza gid basina; hiza degisince metin ayni olsa da yeniden yerlesir). Bayrak x_md_hiza=0 eski. || 9j38 · 2026-12-06 [METINDUZ ON-DOLGU BOSLUK]: PDF Metin Duzenle tek-satir on-dolgusu GERCEK bosluklari korur (baslik Fon Tartismasi bosluklu; eskiden FonTartismasi bitisikti). analiz() yalniz-bosluk ogeleri atiyordu -> FIX: gercek bosluk run _ws ogesi olarak korunur + komsu kelimeye tek bosluk ile birlesir (camelCase tahmini DEGIL -> BraindPower/TikTok/YouTube bolunmez). Bayrak x_md_bosluk=0 eski. || 9j37 · 2026-12-06 [PDF METIN DUZENLE KILIT]: metinduz duzenleme nesneleri (whiteout+yeni yazi, _md) SEC modunda tikla-secilemez/suruklenemez (vurus+marquee _md atlar) -> kazara ayirip orijinali aciga cikaramaz (kopyalama goruntusu biter); tekrar duzenleme Metin Duzenle araci ile. KULLANICI: grupla+kilitle. Bayrak x_md_kilit=0 eski. || 9j36 · 2026-12-06 [METIN DUZENLE WEB FONT]: Metin Duzenle, PDF gomulu font ailesi self-host web fontumuzla (Inter Tight) eslesince yeni yaziyi TAM web font ile cizer (gomulu subset + Arial fallback karisimi yerine) -> eksik harf (c,u,s) icin Arial fallback olmaz, karisik font yok. Ayri Kapak Basligi butonu kaldirildi (gereksiz). analiz gercek font adi (rname) tasir; _webFontCoz aile+agirlik (PostScript son-ek SemiBold=600 vb) bulur; metinGorselUret/metinParGorselUret opsiyonel wf parametresi tum karakterleri web fontla cizer; commit once _kapakFontYukle ile FontFace yukler. Bayrak x_md_webfont=0 eski subset. || 9j35 · 2026-12-06 [KAPAK BASLIGI]: PDF kapak basligini kolayca degistir ozelligi. Metin Duzenle gomulu subset fontu yeni harf (c,u,s) iceremeyip Arial fallback yapinca KARISIK font cikiyordu -> yeni buton (yalniz PDF, metinduz yani): sayfadaki en buyuk punto basligi otomatik bulur, dialog ile yeni metin -> TAM Inter Tight (self-host vendor/fonts woff2 latin+latin-ext, degisken 100-900) ile cizer; agirlik orijinal genislige gore otomatik eslenir (orn 600), renk/merkez korunur, eski yazi _mdZeminKur ile gradient-yama kaynasir. Bayrak x_kapak_basligi=0 gizler. || 9j34 · 2026-12-06 [PDF METIN ZEMIN YENIDEN-KUR]: PDF Metin Duzenle whiteout bandi gradient kapakta parlak+beyaz-cizgi sirityordu (eski uzak-serit-kopya UZAKTAKI parlak bolgeden aliyordu). FIX: _mdZeminKur = kutunun HEMEN cevresindeki kenar piksellerinden YEREL bilinear gradient yeniden-kur -> whiteout gorsel-yama kaynasir. x_pdf_md_yama=0 duz dolgu. || 9j33 · 2026-12-06 [KOPYALA SECIM CUBUGUNA]: Bagimsiz kopya butonu kart uzerinden kaldirildi -> yalniz tik ile secince alt secim-cubugunda Kopyala; secili raporlar klasor-secici popover ile hedefe duplicate. x_rapor_kopyala=0 gizler. || 9j32 · 2026-12-06 [CIHAZDAN YENI KAYIT]: Cihazdan ayni isimli dosyayi 2. kez/baska klasore yukleyince mevcudun USTUNE yaziyordu (ilk yukleme kayboluyordu) -> cihazdan save yeniKayit:true ile DAIMA yeni bagimsiz rapor (yeni id+slug); _findByName ad-aramasi atlanir. Bayrak x_cihaz_yeni_kayit=0. || 9j31 · 2026-12-06 [RAPOR KOPYALA]: Rapor kartinda kopyala butonu -> raporu BAGIMSIZ kopya olarak secilen klasore cogaltir (yeni id+slug, icerik derin-kopya, orijinali etkilemez; kaynak yalniz okunur). XSavedReports.duplicate. Bayrak x_rapor_kopyala=0. || 9j30 · 2026-12-06 [PDF METIN DUZENLE ZEMIN]: PDF Metin Duzenle ile kapak/baslik degistirince whiteout seridi gradient/renkli zemine oturmuyordu (gri/beyaz surituyor). FIX 2 katman: (1) bg rengi kutunun METIN-DISI kenar-halkasindan orneklenir (buyuk beyaz harf bg yi kirletmez), (2) zemin tek-renk degilse (kenar luma std>18) metnin yakinindan temiz bir zemin seridi kopyalanip whiteout GORSEL-yama olur (gradient e kaynasir, orijinali tam orter); temiz serit yoksa duz dolgu. Bayraklar x_pdf_md_kenar_ornek/x_pdf_md_yama=0 -> eski. || 9j29 · 2026-12-06 [CIHAZDAN KLASOR+SURUKLE]: Cihazdan Word/PDF yukleme -> rapor bulunulan klasore duser (eski koke), galeriye surukle-birak ile de yukleme, yukleyince hemen acilmaz (Raporlarimda durur); bayraklar x_cihaz_klasor/x_cihaz_surukle/x_cihaz_hemen_ac. || 9j28 [SAG-TIK SECIM KORU]: Sag-tik Kes bazen no-op oluyordu (secimin disina/kenarina sag-tik -> Chrome secimi cokertir -> contextmenu cokuk secim -> Kes disabled); FIX: capture-fazi mousedown(buton2) secimi cokmeden ONCE saklar (__edSagSecim), contextmenu cokuk secim bulursa 1.5sn icinde buna duser -> Kes aktif; bayrak x_sag_secim_koru=0. || ESKI 9j27 [MENU PIN MUAF]: Sag-tik menu aksiyonu (Kes/Kopyala/Sil/Yapistir/bicim) _clipGeri/inline el.focus() ile alani yeniden odaklayinca focus-pin karti kaydiriyordu (konumlanma+titreme) -> el.focus() oncesi __edMenuRefocusTS + focus-pin taze damgada (<400ms) pin atla + preventScroll. Gercek alan-tiki sifirlar. x_menu_pin_muaf=0 eski. · 9j26 · 2026-12-06 [COK-TIK GECIKME 300->200]: secim-menu debounce varsayilan 300->200ms (x_secim_cok_tik_ms). · 9j25 · 2026-12-06 [COK-TIK MENU DEBOUNCE]: Paragrafta cift-tik auto-menu aninda acilip uclu-tikla paragraf secimini boluyordu -> mouseup cok-tikta (detail>=2) menuyu ~300ms geciktir + mousedown bekleyeni iptal (3. basis kelime-menusunu yutar); surukle-sec aninda. Bayrak x_secim_cok_tik_ms=0 eski. · 9j24 · 2026-12-06 [AKILLI PIN]: Masaustu uzun-bolum odak-pin akilli -> nokta kart ustune yakinsa (tepeye alinca gorunur kalir) bolum ustunu seride sabitle, altta ise yalniz noktayi gorunur tut (yukari atma yok); kisa bolum hep tepeye. Bayrak x_akilli_pin=0 eski. · 9j23 · 2026-12-06 [SERIT FLASH FIX]: Ilk editor acilista header altinda bos ed-serit toolbar ~300ms acilip kapaniyordu. Serit bos raporda gizli (_ciz 20716) ama yeniRaporVeEditor modal-i 6287-de aciyor + eager editor CSS (06c) seriti styled yaptigindan newReport (~300ms) boyunca bos serit bar goruntuleniyordu. FIX: pre-render aninda editor-serit display:none (bos rapor = serit gizli olacak). · 9j22 · 2026-12-06 [BEYAZ FLASH FIX]: Ilk editor acilista koyu-header + beyaz-govde flasi (~250ms). Kok neden: yeniRaporVeEditor modal-i active yapiyor (6283) ama stilEnjekte (editor CSS, koyu .preview-body override dahil) ancak XE.ac icinde (16084); aradaki newReport (~29ms) boyunca head-in beyaz .preview-body (#fff) gorunuyordu (yalniz ilk acilis; sonra x-editor-style kalici). FIX: stilEnjekte eager (modul yuklenince) + head fallback body:not(.light-theme) #editorModal .preview-body=#0f1621. · 9j21 · 2026-12-06 [ACILIS BOS-DURUM HEMEN]: Yeni rapor acilista Bolum Ekle / Not Kagidi butonlari ~35ms gec geliyordu (modal t=0 acilip newReport+planGetir boyunca editor-root bos). FIX: yeniRaporVeEditor newReport ONCESI XE._bosRaporHtml ile bos-durum iskeletini basar -> butonlar t~0 gorunur (tiklama delege); XE.ac opts.bosHazir + .ed-bolum-ekle varsa Yukleniyor flasiyla ezmez; _ciz ~35ms-de ayni gorunumu yeniden cizer (buton kaybolmaz). Bayrak x_bos_hazir=0 -> eski. · 9j20 · 2026-12-06 [ACILIS TEPE SABIT-2]: fresh acilista _ciz force-top (scrollTop=0) modal HENUZ display:none iken (active _ciz-den SONRA) calisip kalici preview-body scroller-in eski offset-ini ezemiyordu -> ayni rapor ac-kapa-da eski konumdan aciliyordu. FIX: modal GORUNUR olduktan SONRA fresh (scrollIndex haric) preview-body.scrollTop=0 (sync+rAF); isaret+tik+kayit korunur. · 9j19 · 2026-12-05 [ACILIS TEPE SABIT]:Galeri-acilistan sonra canli-yenileme pollu editoru fresh-siz XE.ac ile yeniden cizip taze-acilisin scrollTop=0ini eziyordu (zamanlamaya gore bazen ustte bazen degil). FIX: XE.__raporKaydirildi (acilista/rapor-degisiminde false; kullanici pointerdown/wheel/touch ya da bolume-git/Burada-kalmistiniz-isaret-tik ile true); false iken fresh-siz re-render preview-body.scrollTop=0 sabit -> rapor DAIMA tepeden acilir, kullanici kaydirinca korunur. Bayrak x_scroll_acilis_sabit=0 -> eski. · 9j18 ·2026-11-29 [YAKALAMA TEPSİSİ — AÇIK RAPOR YOKKEN NON-RAPOR'MATİK]: (1) Tepsi öğesi artık başlık+link taşır; _raporOlustur/_buRaporaEkle/_raporaEkleUygula gerçek başlık+linki kullanır (PDF boşsa sentetik xmanual://). Commit = gerçek bölüm (h2 + görsel + link). (2) Tepsi UX: 'Tümü' toggle (yanar=hepsi seçili, tekrar=hiçbiri), 'Tümünü sil' (xConfirm onaylı), öğe çift-tık → _lightboxAc(src,null) ile önizleme (Görsel Düzenle YOK). (3) ROUTING: açık rapor YOK + Rapor'matik DEĞİL (/api/status status==='idle') + flag x_yak_tepsi!=='0' ise, yakalama oto-oluşturma yerine Yakalama Tepsisine taşınır (_xHavuzuTepsiyeTasi: havuz→{b64,mime,title,link,sec}, görsel XLocalImages'ten, havuz temizlenir). Açık rapor var → doğrudan aktif rapora (eski). Rapor'matik (status≠idle) → oto-oluştur (eski). · 9j17 · 2026-11-28 [TEŞHİS TEMİZLENDİ]: Sıra-değiştirme teşhis logları (geçici [TESHIS …]: kume-no / bolum-tasi / gal-uygula / ac-replan / kapat / oto-kayit / kayit-build / planGetir-giris/cikis / openRapor-snapshot) KALDIRILDI; kalıcı xTeshisLog altyapısı ve [galeri-sira] özeti duruyor. DAVRANIŞ FIX'LERİ KORUNDU: çift-tetik re-entrancy kilidi (XE._reorderCalisyor), kapanış belge-sırası (xBuildReport _matched===items.length → 'active' aranmadan belge sırası), havuz link-tabanlı reorder (order_links). · 9j16 · 2026-11-28 [HAVUZ SENKRON FIX — LINK TABANLI REORDER]: Teşhis gösterdi: planlama masum (giriş=çıkış), kapat→aç düzeldi (9j14), AMA editör reorder'ı HAVUZA anında/sadık yansımıyordu. Kök neden: /api/manual/reorder item.index (orijinal konum) ile çağrılıyordu; ilk reorder havuzu permute edince index'ler bayatlıyor -> çok-reorder'da havuz belge'den sapıyor -> editörü (raporu değil) tekrar açınca planGetir sapmış havuzu okuyup yanlış sıra gösteriyor (ve o yanlış sıra kaydedilebiliyor). FIX: reorder POST artık order_links (belge'nin TAM link sırası) de gönderir; sunucu havuzu bu link sırasına BİREBİR dizer (index bayatlamasına karşı sağlam, eşleşmeyen öğe sona). order (index) geriye-uyum için duruyor. Böylece havuz her reorder'da belge ile senkron. · 9j15 · 2026-11-28 [TEŞHİS — TEKRAR AÇMADA SIRA]: Kayıt düzeldi (9j14) ama tekrar açınca (ac-replan) sıra farklı geliyor. Reopen planGetir ile HAVUZDAN re-plan ediyor; havuz çok-reorder'da sapmış olabilir. Teşhis: [TESHIS planGetir-giris] items VERILDI mi yoksa null->HAM-HAVUZ sırası + [TESHIS planGetir-cikis] planlanan sıra (giriş≠çıkış ise gruplama/profil-pin yeniden sıralıyor) + [TESHIS openRapor-snapshot] kayıtlı rapor sırası (havuza bulk yazılacak). Böylece 'havuz mı sapmış yoksa planlama mı yeniden sıralıyor' netleşir. Davranış değişmez, yalnız log. · 9j14 · 2026-11-28 [KAPANIŞTA SIRA FIX]: Teşhis doğruladı: editörde reorder doğru ama kapatınca değişiyor. Kök neden: xBuildReport belge(editör) sırasını YALNIZ editör 'active' iken kullanıyordu; kapanış sonrası debounce'lı (1500ms) oto-kayıt editör active DEĞİLken çalışıp HAVUZ sırasına düşüyordu — ve çok-reorder'da havuz belge'den sapmış oluyordu (reorder POST'ları item.index tabanlı; havuz bir kez dizilince index'ler kayıyor) -> kaydedilen rapor yanlış sıralı -> tekrar açınca yanlış sıra. FIX: belge havuzu TAM kapsadığında (_matched===items.length) 'active' şartı ARANMADAN belge sırası kullanılır; belge boş/eksik/başka rapor -> havuz sırası (değişmez). Böylece kapanışta belge hâlâ doluysa (teşhis: belgeN=251) kullanıcının gördüğü sıra kaydedilir. · 9j13 · 2026-11-28 [TEŞHİS — KAPANIŞTA SIRA BOZULMASI]: Editörde sıra doğru ama KAPATINCA değişiyor. Teşhis: [TESHIS kapat] kapanıştaki belge sırası · [TESHIS oto-kayit] kayıt ne zaman + editör o an AÇIK mı · [TESHIS kayit-build] edAcik + belge-sırası KULLANILDI mı yoksa HAVUZ sırası mı + kaydedilecek ilk8. Hipotez: oto-kayıt 1500ms debounce + XE.kapat flush ETMİYOR -> kapanış sonrası kayıt editör 'active' değilken çalışıp xBuildReport'u HAVUZ sırasına düşürüyor (belge sırası yerine). Davranış değişmez, yalnız log. · 9j12 · 2026-11-28 [SIRA DEĞİŞTİRME — ÇİFT-TETİK FIX]: Teşhis kök nedeni gösterdi: numara input'una (küme-no / bölüm sıra-no) Enter basınca git() → _galKumeNoyaTasi/_bolumTasiYap → _galeriUygula → _galeriCiz/_ciz yeniden-render; ODAKLI input DOM'dan kalkarken tarayıcı SENKRON 'blur' fırlatıyor, handler _d hâlâ true olduğundan git() TEKRAR çalışıyordu (re-entrant). 2. çağrı yeniden-çizilen DOM'da data-k=aynı iken KOMŞU kümeye denk gelip onu da taşıyor -> hedef 1 slot aşağı ('50->1, 51->2'). FIX: (1) _galeriUygula re-entrancy kilidi (XE._reorderCalisyor): render bitene kadar 2. reorder yok sayılır (tüm yolları kapsar: küme kbox/özet + kart + sürükle). (2) git()'lerde _d=false EN BAŞTA -> render sırasındaki blur git()'i yeniden çağırmaz. · 9j11 · 2026-11-28 [TEŞHİS — SIRA DEĞİŞTİRME]: Reorder yollarına canlı xTeshisLog eklendi (/teshis'ten okunur): [TESHIS kume-no] fromK/yazilan/to/N/yeniKumeSira · [TESHIS bolum-tasi] bi/hedefBi/taşınan · [TESHIS gal-uygula] gelen arr ilk8 · [TESHIS ac-replan] reorder sonrası havuzdan yeniden-plan sırayı GERİ ALDI mı (reorderSonrasiMs<8000). XE._tsk kısa-kimlik yardımcısı. Davranış değişmez; yalnız log. · 9j10 · 2026-11-28 [SIRA DEĞİŞTİRME FIX — SAYI/OK + KALICILIK]: Bölüm sıra no yazma + ▲▼ taşıma (XE._bolumTasiYap) eskiden havuza reorder POST edip XE.ac({}) ile HAVUZDAN yeniden-plan ediyordu; planGetir profil-önce pin'i (is_profile grubun başına) + gruplamayı yeniden uyguladığı için üste taşınan kart bir slot kayıyordu ('1 yazıyorum 2'ye atıyor') ve editör kapanınca sıra bozuluyordu. ARTIK galeri sürüklemeyle AYNI optimistik yol: belge.birimler doğrudan dizilir (XE._galeriUygula) -> anında _ciz + havuz reorder (fire-and-forget) + oto-kayıt planla; XE.ac re-plan YOK => off-by-one yok, görünen sıra = kaydedilen sıra. Galeri/Sırala kalıcılık fix'i (xBuildReport editör görünür sırasına göre dizer) her iki yolu da kapsar. · 9j9 · 2026-11-28 [BÖLÜM KARTI PANO SOL BOŞLUK DÜZELTME]: PDF butonu birleşince (.ed-img-pdfsec kalktı) .ed-img-pano padding-left:58 (iki butona göreydi) -> 32 (tek buton); placeholder gereksiz boşluktan başlamaz. · 9j8 · 2026-11-28 [BÖLÜM KARTI BUTON BİRLEŞTİR + TOOLBAR EŞİT BOY]: (1) Bölüm kartı görsel kutusundaki 2 buton (.ed-img-pcsec cihazdan görsel + .ed-img-pdfsec PDF yakala) TEK butona birleşti: 'Cihazdan seç' artık görsel VEYA PDF kabul eder -> yeni XE._cihazSec; PDF seçilince aynı kırpma akışı (GX_PDF_YAKALA mode=gorsel) -> kırpılan bölge o bölümün görseli olur. pdfsec butonu+handler kaldırıldı. (2) Editör toolbar'ındaki TÜM butonlar aynı boy (34×34): sekil/kalem 'auto' genişlikti -> 34×34 + chevron köşeye (mutlak, genişlik eklemez); .ed-gd-tools .ed-gd-mini (görsel/kırp/çizgili/kareli) 30h->34×34; Renk swatch 30×30->34×34. · 9j7 · 2026-11-28 [YAKALA BUTONU İKONU = KIRP]: PDF sayfası editöründeki yakala butonu ikonu belge/PDF ikonuydu (zaten PDF'deyiz, gereksiz) -> KIRPMA (crop; iki köşe braketi) ikonuna çevrildi. Başlık 'Sayfadan görsel yakala (kırp)' (PDF öneki kaldırıldı). · 9j6 · 2026-11-28 [RENK BUTONU DA HOVER MAVİ]: 'Renk' butonu (.ed-gd-renk label + .ed-gd-renk-inp) genel toolbar hover kuralına girmiyordu -> hover'da çerçevesi MAVİ (#1565c0 / #1d9bf0); swatch rengi sabit. · 9j5 · 2026-11-28 [TOOLBAR HOVER MAVİ (HEPSİ) + SEÇİM TİKİ DÜZ SVG]: (1) Editör toolbar'ındaki TÜM butonlar (.ed-gd-tool + .ed-gd-mini, aktif hariç) hover'da MAVİ (açık #1565c0 / koyu #1d9bf0); eski PDF-özel kırmızı kaldırıldı. (2) Yakalama tepsisi seçim kutusundaki tik, font glyph (✓) yerine temiz SVG çizgi-tik (M5 12.5l4 4 10-10). · 9j4 · 2026-11-28 [PDF YAKALA BUTONU HOVER MAVİ]: Editör toolbar'ındaki 'PDF sayfasından görsel yakala' butonu hover'da KIRMIZI oluyordu (#c0392b/#e67e73) -> tema MAVİSİNE (#1565c0 / #1d9bf0) alındı; yanındaki görsel ekle butonu da aynı mavi hover. · 9j3 · 2026-11-28 [PDF YAKALA: DOCK SEKME İKON+ROZET HİZA]: dock sekmesinde ⧉ ikon ile sayı rozeti aynı boy/hizada (ikisi 24×24, ortalı); rozet tam DAİRE (border-radius:50%, 24×24). CSS iki kopyada (editör bloğu + head enjeksiyonu) replace_all ile güncellendi. · 9j2 · 2026-11-28 [PDF YAKALA: DOCK CSS GLOBAL HEAD (BOZUK GÖRÜNÜM FIX)]: Tepsi body'de (editör kapalıyken panelde) gösterilirken .ed-yak-* CSS editör overlay'inin stilinde olduğundan UYGULANMIYORDU -> elemanlar çıplak/dağınık. FIX: global modül init'te .ed-yak-* CSS'i <style id=ed-yak-css> olarak document.head'e enjekte eder (editör durumundan bağımsız her zaman uygulanır). Konsol: getComputedStyle dock position:fixed + tab yeşil + panel 286px + görsel ekran görüntüsü doğru. · 9j1 · 2026-11-28 [PDF YAKALA: TEPSİ DOCK + TEK-EKRAN SEÇİCİ + GENİŞ]: (1) Yakalama tepsisi artık sağ kenara yaslı DOCK (.ed-yak-dock): varsayılan kapalı (kenarda sekme + sayı), MOUSE gelince açılır, dışına TIK/ayrılınca kenara girer (seçim ekranındayken ayrılma kapatmaz, yalnız dış-tık). (2) 'Başka Rapora Ekle' seçici ayrı popover DEĞİL -> TEPSİ İÇİNDE görünüm (rapor listesi / konum) + '← Geri' (tek ekran, view yönlendirici _view ana/rapor/konum). (3) Tepsi genişledi 212->286px. Global modül + IndexedDB persist (açılışta KAPALI dock olarak geri yükler) + boşalınca gizlenir KORUNDU. Konsol testi: dock aç/kapa + tepsi-içi seçici + Geri + refresh-restore PASS. · 9j0 · 2026-11-28 [PDF YAKALA: TEPSİ GLOBAL MODÜL + REFRESH KALICI + POPOVER]: (1) Yakalama tepsisi + 'Rapora ekle' modalı _gdKur içinden GLOBAL window.__xYak modülüne taşındı (editörden bağımsız) -> editör kapansa VE sayfa yenilense de kalır. (2) Durum window.__xPdfYakTepsi IndexedDB'ye (goruntux_yakala) persist; her render'da yazılır, sayfa açılışında _yakInit ile geri yüklenir (seçim durumu dahil). Konsol testi: render + refresh-restore + boşalınca-kapanma + depo-temizleme PASS. (3) Tepsi boşalınca kendiliğinden kapanır (görünürlük=sadece dolu). (4) 'Başka Rapora Ekle' modalı artık ekran ortasında değil, Yakalama tepsisinin SOLUNA yaslı popover (_yakModalKonumla). (5) 'Bu Rapora Ekle' (R/E büyük). · 9i9 · 2026-11-28 [PDF YAKALA: BUTON ADI 'BAŞKA RAPORA EKLE']: 'Varolan Rapora Ekle' -> 'Başka Rapora Ekle' (kapalı raporlar modalı). · 9i8 · 2026-11-28 [PDF YAKALA: 'BU RAPORA EKLE' (AÇIK RAPOR, CANLI HAVUZ)]: Tepsiye 3. buton 'Bu rapora ekle' -> o an AÇIK/aktif rapora SEÇİLİ görselleri ekler. Kayıt verisi değil CANLI HAVUZ yolu: XLocalImages.put + /api/manual/bulk (local:true, ekler) + __xPoolDirty + refreshStatus (canlı görünüm) + xOtoKayitPlanla (kalıcı) -> canlı/kayıt çakışmaz (webshot deseni). Yalnız açık rapor varken görünür (başlık=rapor adı). 'Varolan Rapora Ekle' (kapalı raporlar, kayıt yolu, aktif hariç) aynen durur. Senaryo: PDF'ten yakala -> kapat -> başka rapor aç -> 'Bu rapora ekle'. · 9i7 · 2026-11-28 [PDF YAKALA: TEPSİ BODY'DE KALICI + SEÇİM + BUTON ADI/GENİŞLİK]: (1) Tepsi+modal artık document.body'de (editör overlay'i yerine) -> editör kapansa da tepsi doluysa AÇIK kalır; singleton (yeni editör aynısını kullanır). (2) Tepside her görselde SEÇİM kutusu (✓, varsayılan hepsi seçili); 'Rapor Oluştur (N)' / 'Varolan Rapora Ekle (N)' yalnız SEÇİLİ görselleri işler, eklenince seçililer çıkar, seçili olmayanlar tepside KALIR. (3) Buton metni 'Varolan Rapora Ekle' (…kaldırıldı), tepsi genişliği 160->212px (metin tam sığsın). · 9i6 · 2026-11-28 [PDF YAKALA: VAROLAN RAPORA EKLE (KAPALI DAHİL)]: Tepsiye 'Varolan rapora ekle…' -> modal: (1) kayıtlı rapor seç (AÇIK/aktif rapor hariç -> canlı havuz ile kayıt çakışmasın), (2) konum seç (En başa / bölüm önizlemeleri arası / En sona) -> görseller o raporun KAYIT verisine (XSavedReports) eklenir + kaydedilir; rapor AÇILMAZ, sadece bildirim. Her görsel ayrı bölüm (xmanual://pdfyak-uid); name:null (ad korunur), blob:null (indirmede yeniden üretilir). Kayıtlı Word indirmesine blob:null fallback (_savedWordUret). Kapalı raporlara da eklenir. · 9i5 · 2026-11-28 [PDF YAKALA: ÖĞE SEÇ + TEPSİ SÜRÜKLE GERİ BİLDİRİMİ]: (1) Yakala barına '⊹ Öğe Seç' toggle: açıkken içerik bloğuna (metinduz _mdSess.grp paragraf + imgs görsel blokları; _imgVur/_mdGrpVur hover vurgusu _mdHoverGoster) tıkla -> kırpma kutusu o bloğa otursun (sonra kenar/köşeden ayarla + Ekle). _mdYukle tembel yükler; Esc önce öğe-seç'i iptal eder (yakala açık kalır). (2) Tepside sürükle-sırala geri bildirimi netleşti: üst/alt kenar -> ARAYA mavi ÇİZGİ (ins-ust/ins-alt), orta -> öğe ÜSTÜNDE mavi DÖRTGEN (hover-box, sonrasına ekler). · 9i4 · 2026-11-28 [PDF YAKALA: DİLİMLE-İLERLE + TEPSİ ARAYA-SIRALA]: (1) Ekle'den sonra seçim kutusu KENDİ BOYU KADAR AŞAĞI kayar (bir sonraki dilim, aynı x/w/h; son dilim sayfa sonunda biter; yeni kutu görünür alana otomatik kaydırılır) -> ardışık Ekle = sayfayı yukarıdan aşağı dilimle; kutuyu büyütünce sonraki kayma yeni boya göre. (2) Yakalananlar tepsisinde sürükle-sırala artık öğeye değil ARAYA bırakır (öğenin üst/alt yarısı -> ins-ust/ins-alt mavi çizgi; 3.'yü 1-2 arasına koyabilirsin). · 9i3 · 2026-11-28 [PDF YAKALA: BAŞTA SEÇİMSİZ + ÖNCEKİ ALAN KALIR + EKLE BUTONU ŞERİT ALTINDA]: (1) Yakala başlayınca artık tam-sayfa değil SEÇİMSİZ açılır (temiz sayfa, kullanıcı ilk kutuyu çizer; _yakalaBaslat crop=null); Ekle'den sonra kutu AYNEN kalır -> önceki alan seçili devam eder (crop sıfırlanmaz) — eski PDF SS mantığı. (2) 'Ekle ✓' butonu toolbar yerine ŞERİDİN HEMEN ALTINDA, sayfanın üstünde yüzer (.ed-yak-ekle; sar rect üst-orta, position:fixed; _kirpBtnGoster konumlar). · 9i2 · 2026-11-28 [PDF'TEN YAKALA → SAĞ TEPSİ → ARKA PLANDA YENİ RAPOR]: Editörde PDF sayfası açıkken üst şeritteki 'PDF sayfasından görsel yakala' butonu (.ed-gd-ckpdf) artık ayrı overlay açmaz; YERİNDE kırpma modunu başlatır (_yakalaBaslat -> mevcut mac-kırp UI'ı _yakalaMod bayrağıyla; onay 'Ekle ✓'). Her Ekle kırpılan bölgeyi base'ten yüksek-çözde alır -> sağda zarif tepsiye (.ed-yak-tepsi) biriktirir (küçük resim + × sil + HTML5 sürükle-sırala; durum window.__xPdfYakTepsi, sayfa/öğe değişince kalır). 'Rapor Oluştur' -> her görsel AYRI bölüm olacak şekilde XSavedReports.save (openSavedReport ÇAĞRILMAZ -> aktif rapor değişmez) + toast; ad = aktif rapor adı + tarih. Bayrak x_pdf_yakala_tepsi (0 -> eski 'bu kağıda görsel ekle'). Yalnız app.py. · 9i1 · 2026-11-28 [ÇERÇEVELİ GÖRSEL DÜZ SEÇ MODUNDA SEÇİLEMEZ]: Değiştirilmiş (çerçeveli) PDF görseli + whiteout dikdörtgeni, metinduz dışındayken (düz seç modunda) tıklayarak seçilebiliyordu (abes). vurus() hit-testi artık _cerceve/_imgReg nesnesini SEÇİLİ DEĞİLSE atlıyor -> düz modda tıkla-seçilemez; yalnız metinduz'da seçilir. Zaten seçiliyse (metinduz'dan gelen/az önce benimsenen) taşı/boyutlandır/kaydır çalışmaya devam eder. · 9i0 · 2026-11-28 [PDF METİN PARAGRAF SARMA + ÇERÇEVE MENÜSÜ MOD KAPISI]: (1) Metin Düzenle'de baştaki ':' etiketi 1. satırı sola kaydırdığında devam (sarma) satırları ayrı bloğa düşüyordu -> paragraf gruplamaya 'içeride' testi: devam satırı önceki GENİŞ satırın yatay aralığının sol yarısında başlıyorsa aynı blok (iki ayrı sütun yatay aralıkları örtüşmediğinden ayrı kalır; 2-sütun + normal paragraf regresyonu izole harness ile doğrulandı). (2) Çerçeveli görsel ayar menüsü (.ed-gd-cergrp) düz 'seç' modunda da çıkıyordu -> _cerSecili artık _mdSess (metinduz oturumu) açıkken döner; metinduz'a girilmemişken görsele tıklayınca menü çıkmaz (seçim/taşıma normal). · 9h9 · 2026-11-28 [YASLANMIŞ METİN BİRLEŞME EŞİĞİ]: PDF Metin Düzenle'de iki yana yaslı (justified) paragraflar kelime kelime parçalanıp ayrı kutular oluyordu (uzun URL vb. ile geniş kelime araları). Aynı-satır kelime birleştirme eşiği `c.fs*0.9` -> `c.fs*2.2` yükseltildi: geniş boşluklu yaslı kelimeler tek satır/paragrafta birleşir. Sütun aralığı tipik olarak ~>3fs olduğundan çok-sütun düzen (fonrapor 2-sütun) ayrılmaya devam eder — YEREL test önerilir. · 9h8 · 2026-11-28 [ÇERÇEVE AYAR MENÜSÜ GÖRSELİN YANINDA]: Kullanıcı 'ayar menüsü üst şeritte değil görselin yanında (sağ-tık menüsü gibi) olsun'. .ed-gd-cergrp artık toolbar yerine position:fixed YÜZEN popover -> seçili çerçeveli görselin ÜSTÜNDE ortalı (yer yoksa altında); `_cerPopKonumla` (ciz + _metgrpUygula + scroll'da takip eder, pan/zoom/taşıma'da görseli izler). Butonlar/wiring aynı (ov.querySelector). · 9h7 · 2026-11-28 [GÖRSELE TIKLA = DÜZENLE (dosya sorma)]: Kullanıcı 'görsele tıklayınca yenisi seçtiriyor, ben düzenlemek istiyorum'. metinduz'da görsele tıklayınca artık dosya penceresi AÇILMAZ -> görsel SEÇİLİR (sec + ayar grubu çıkar; `_imgAdopt`: orijinali render'dan (_mdCv) kırpıp çerçeveli-seçili obje yapar, picker yok). Değiştirmek için ayar grubundaki 'Değiştir' butonu (`_cerDegistir`). Zaten çerçeveli ise `_cerBul`→seç. · 9h6 · 2026-11-28 [ÇERÇEVE SEÇ-DÜZELTME + KALEM İKONLARI]: (1) metinduz modunda ZATEN değiştirilmiş (çerçeveli) görsele tıklayınca YENİDEN değiştir yerine SEÇ (sec'e geç -> ayar grubu; `_cerBul(reg)` ile framed obje bul). Yeniden değiştirmek için ayar grubuna 'Değiştir' butonu (`_cerDegistir`: çerçeve korunur, yeni görsel + ayar sıfırlanır). (2) Kalem dropdown ikonları hepsi kalem gibiydi -> her seçeneğe UYGUN ayırt edilebilir tek-renk SVG (Normal=kalem, Vurgula=fosforlu+çizgi, Sprey=sprey ucu+nokta, Fosforlu=kalın marker, Fırça=fırça, Neon=parlayan çizgi, Kaligrafi=açılı uç). · 9h5 · 2026-11-28 [PDF GÖRSEL ÇERÇEVE]: Değiştirilen görsel artık eski ALANA bağlı SABİT ÇERÇEVE + içine kırpılı yerleşir (düzen bozulmaz; varsayılan DOLDUR/cover). Obje {t:gorsel, _cerceve, _oB64/_oMime (orijinal), _fit cover|contain, _zoom, _ox/_oy odak}. Seçiliyken ayar grubu (.ed-gd-cergrp): Doldur/Sığdır, Büyüt/Küçült (zoom), Kaydır (çerçeve içinde sürükle=pan, tasi-guard _cerPan), köşe tutamaçlarıyla çerçeve boyutlandır (_resizableMi'ye framed eklendi). Canlı clip+drawImage render (_cerCiz, _cerFit); çıktı/kayıt için kırpılmış b64 (_cerBake; her ayarda + pan/resize bırakınca). Orijinal saklanır -> tekrar ayarlanabilir. Objs plain gorsel -> mevcut Word/PDF hattı (sıfır ek çıktı kodu). · 9h4 · 2026-11-28 [PDF DÜZENLE TEK BUTON]: 'Metin Düzenle' + 'Görsel Düzenle' TEK butonda birleşti (data-tool=metinduz; ayrı görsel-düzenle butonu/gorseldeg KALDIRILDI). metinduz modu artık hem METİN (mavi kesikli kutu, tıkla-yaz) hem GÖRSEL (yeşil kesikli kutu, tıkla-değiştir) kutularını gösterir; hover görsel-önce hit-test (görsel=yeşil/pointer, metin=mavi/text; _mdHoverTip); tıkla: görsel->değiştir, metin->inline editör. _mdSess zaten grp+imgs içeriyor (tek yükleme). _imgOverlayCiz artık ölü-kod. · 9h3 · 2026-11-28 [PDF GÖRSEL DEĞİŞTİR]: PDF sayfasındaki gömülü görseli tıkla-değiştir. Yeni araç 'Görsel Düzenle' (data-tool=gorseldeg, metinduz'un yanı, yalnız _pdf). XPdfMetin.analiz artık getOperatorList + CTM takibi (save/restore/transform/form XObject) ile paintImageXObject/Jpeg/Inline görsellerinin bbox'unu döndürür (imgs; editör-px, vp.transform). gorseldeg: yeşil kesikli kutular (_imgOverlayCiz) + hover DOM kutusu (_mdHoverGoster) + tıkla (_imgVur hit-test) -> dosya seç (_imgDegistirAc) -> eski bölge whiteout (dikdortgen, bg=_imgBgOrnekle) + yeni görsel bölgeye orantılı sığdırılır (_imgDegistirYerlestir; _imgReg id ile tekrar değiştirilebilir). Objs -> Word/PDF çıktısı (mevcut hat; sıfır ek kod). Görsel yoksa 'değiştirilebilir görsel yok'. · 9h2 · 2026-11-28 [PDF METİN DÜZENLE HOVER HIZI + VURGU İMLECİ]: (1) Metin Düzenle'de metin kutusuna gelince odak/vurgu 1-2sn gecikiyordu — hover her değişince tüm dev canvas'ı ciz() ile yeniden çiziyordu (uzun PDF + hi-res base). FIX: hover vurgusu artık HAFİF DOM kutusu (.ed-gd-mdhover; _mdHoverGoster/_mdHoverGizle; _hlPrev deseni; ciz() YOK) -> anında; statik grup kutuları canvas'ta (dashed), kaydırma/zoom'da DOM kutusu _mdOverlayCiz+scroll ile yeniden konumlanır, pointerleave/araç-değişimi/tıkla-düzenle'de gizlenir. (2) Vurgula aracı imleci '+' (crosshair) yerine fosforlu KALEM UCU SVG (_vurguImlec; ucu = o anki vurgu rengi, renk değişince canlı; _imlecVarsayilan). · 9h1 · 2026-11-28 [GALERİ DÜZ KART EŞİT YÜKSEKLİK]: Düz (kümesiz) galeride kartlar içeriğe göre farklı yükseklikteydi (pdftop uzun PDF ~254px vs contain ~201px; CSS grid satır-içi gerdirip boşluk bırakıyordu). FIX: düz karta da kümeli görünümdeki sabit-yükseklik kuralı (.ed-gal-grid:not(.kumeli):not(.ozet) > .ed-gal-card height:210 + .ed-gal-img flex:1 + img height:100%) + pdftop görseli aspect-ratio yerine YÜKSEKLİĞİ doldurur (cover/top) -> tüm kartlar aynı boyda (hem düz hem kümeli). · 9h0 · 2026-11-28 [AD DEĞİŞİKLİĞİ: \"Not Kağıdı\"]: Kullanıcıya görünen \"Çizim Kağıdı / + Çizim\" adı artık \"Not Kağıdı / + Not\" (PDF de artık bu kağıtta). Değişen görünür metinler: + Çizim Kağıdı→+ Not Kağıdı, + Çizim→+ Not, ekle-menü + kenar ekle \"Çizim ekle\"→\"Not ekle\", tooltip/toast/confirm/alt (…çizim kağıdı…→…not kağıdı…, Bu çizim sayfası→Bu not sayfası, Çizim yok→İçerik yok, Paylaş Çizim→Not). İÇ KOD ADLARI DEĞİŞMEDİ (cizimKagidi, _cizimKagidi*, .ed-ck-*, .ed-cizim-ekle, ckObjs, bayraklar) + kod yorumları aynı (iç kavram=cizim) + \"çizim\" eylem/araç olarak KALIR (kalem/şekil/ok, çizim/metin/görsel/PDF içerik listesi). · 9g9 · 2026-11-28 [GALERİ KART KÜME/BAŞLIK]: Galeri kartına sağ-tık menüsü (eski: yalnız 'Sil') -> küme/başlık değiştir. (1) 'Kendi başlığı altına al…' -> SİSTEM temalı xPrompt (tarayıcı native prompt DEĞİL) ile özel başlık; kart kendi kümesine alınır (XE._galKumeAdlandir: taze group_override + h2_override=ad). (2) 'Şu bölüme taşı' -> mevcut başlıklı kümeler (hedeflerHesapla) listesi -> XE._kumeTasi(i,key) (editör kalem menüsüyle AYNI motor). (3) çok-üyeli kümede 'Kümeden çıkar (boş başlık)' -> _kumeTasi('__yeni'). Hepsi overlay'e yazılır (KALICI; Geri Al ile dönülebilir). Menü: başlık/ayraç/ellipsis + kaydırma (#ed-gal-ctx). · 9g8 · 2026-11-28 [PDF ZOOM ÇÖZÜNÜRLÜK]: Editörde PDF sayfasına yakınlaşınca (zoom) metin bulanıklaşıyordu — depolanmış sayfa ~1100px base görüntüsüydü, max zoom display canvas'ı cihaz-pikselde çok daha geniş (ör. 3936px) olunca ~3.6× upscale bulanık. FIX: zoom değişince sayfa gerçek PDF'ten display cihaz-piksel genişliğinde YENİDEN render edilir (_pdfHiBase / _pdfHiResPlan+_pdfHiResUret; debounce 150ms; tavanlar 4200px & 10000px tek-boyut & 24MP alan; küçük zoom'da base'e geri döner; olcekle() hook). Tüm PDF sayfalarında net. · 9g7 · 2026-11-28 [GALERİ TEKİL = KUTULU + BOŞ BAŞLIK]: Karışık görünümde (gerçek küme + tekil) tekil çizim kartları DÜZ kalınca kümeli kutularla yan yana 'anormal' görünüyordu. Kullanıcı: tekilleri de KUTUYA al ama 'Tekil' başlığı olmasın. FIX: önceki düz-kart/kbox-tekil yaklaşımı geri alındı; tekil küme de normal KUTU + şerit (numara + tutamaç) ama ad BOŞ (esc('')) -> 'Tekil' yazısı yok. Normal + özet (deste) görünümde tutarlı. DnD şerit-sürükle (tüm kümeler, tekil dahil). Hepsi-tekil hâlâ düz görünüm (_gercekKume). · 9g6 · 2026-11-27 [PDF METİN DÜZENLE tarih sarma FIX]: 2-satırlı kısa hücre (tarih '27.09.2026 00:38') düzenlerken inline editör 'overflow-wrap:break-word' (miras) + colW'ya tam-oturan genişlik yüzünden '2026'yı '202'+'6' diye KIRIYORDU (6 alt satıra). FIX: .ed-gd-mdinp overflow-wrap:normal + word-break:keep-all + overflow:visible; çok-satır editör genişliğine slack (S(colW)+S(fs)+4) + render sonrası scrollWidth ile içeriğe oturt (font min-boyut/metrik farkı). Token artık kırılmaz. · 9g5 · 2026-11-27 [GALERİ TEKİL BAŞLIK + GALERİ/RAPORLARIM UZUN SAYFA]: (1) Galeri'de GERÇEK KÜME YOKSA (hepsi tekil/S-anahtar) 'Tekil' başlıkları anlamsızdı -> düz görünüme düşülür (temiz kartlar, başlık yok, sürükle/çift-tık korunur; _gercekKume). (2) Galeri kartı A4'ten uzun PDF sayfası -> ilk A4 kısmı (.ed-gal-ckimg-pdftop, _galPdfTall; odakThumb hariç). (3) Raporlarım kartı önizleme: uzun PDF şerit yerine ilk-A4 thumbnail (_pdfTopThumb; _buildPreview'de kullanılır; mevcut kayıtlar refreshPreview ile tazelenir). · 9g4 · 2026-11-27 [PDF UZUN SAYFA ÖNİZLEME]: A4'ten uzun PDF sayfası kartta/havuzda aşırı uzun-ince thumbnail yerine İLK A4 KISMI (üst) gösterilir. Kart img .ed-ck-pdftop (aspect-ratio 1/1.414 + object-fit:cover + object-position:top; _pdfTall = p.pdfSayfa && cbH/cbW>1.5). Havuz .item-thumb-pdftop (cover+top, cizim contain ezilir; poolPdfTall). Editörde TAM sayfa düzenlenir (sadece önizleme kırpılır). · 9g3 · 2026-11-27 [PDF VURGU buton konumu + PERFORMANS]: (1) Vurgula artik KALEM DROPDOWN'inda Normal'in altinda (2. sira; data-tool=vurgula -> kalem-opt handler tool'a gecer; kalem butonu vurgu'da da aktif). (2) PDF Metin Duzenle (metinduz) butonu T/Yazi butonunun SOLUNDA (ana toolbar). (3) PERFORMANS: fosforlu surukleme GEC geliyordu (uzun sayfada her pointermove'da 36MP canvas drawImage) -> artik HAFIF DOM onizleme: surukleme sirasinda canvas YENIDEN CIZILMEZ, vurgu dikdortgenleri fixed <i> ogeleri (.ed-gd-hlprev); birakinca tek ciz + obje. _hlPrevBasla/Guncelle/Bitir. · 9g2 · 2026-11-27 [PDF VURGU — fosforlu kalem]: PDF sayfasinda yeni 'Vurgula' araci (kalem butonunun hemen yani, 2. sira; data-tool=vurgula, yalniz _pdf). Metin uzerinde SURUKLE -> metne-hizali yari-saydam (dolguA 0.35) renkli vurgu; tek satir = baslangic-x->bitis-x, cok satir = ilk/orta/son satir (cumle secimi). _mdSess (XPdfMetin.analiz) yeniden kullanilir; _hlLineAt (satir y-bandi) + _hlRects (satir-hizali dikdortgenler, cok-sutun x-ortusme filtresi) + _vurguCommit (tek-katman: ayni satir+renk ortusen vurgularla birlesir -> koyulasmaz). Vurgu = {t:dikdortgen, dolgu:_vurguRenk, dolguA:0.35, kenarsiz, _hl:true} -> Word raster + PDF drawRectangle opacity (metin saydam altindan gorunur). Renk varsayilan #ffe100 sari, renk seciciyle degisir (vurgu aracinda renk=_vurguRenk). Silme: Sec araciyla tikla+sil. DOGRULANDI: tek+cok satir, tek-katman birlesme, cikti prim. · 9g1 · 2026-11-27 [PDF METIN DUZENLE FIX — uzun sayfa 'tek yeri duzenliyor']: A4'ten UZUN PDF sayfasinda (or. fonrapor sf1 cbH=4455) noktaSrc clamp'i cizim-kagidi margin'ini (_ckMargin my=h*0.035=156px) PDF'te de uyguluyordu -> ust ~156px'teki TUM metin tiklamalari (baslik/alt-baslik/title) tek y'ye (my) sikisip hep AYNI gruba dusuyordu. FIX: _ckMarginEf() helper (PDF'te {0,0}); noktaSrc clamp + hizalama + resize + icerik-genislik + kirpma bunu kullanir -> PDF sayfasinda kenar bosluk 0 (tam sayfa), her grup kendi konumunda duzenlenir. DOGRULANDI: fonrapor sf1 subtitle/title/para/1.292 -> 4 farkli grup 4 farkli konum. · 9g0 · 2026-11-27 [PDF METIN DUZENLE — Faz2.2/2.3]: Birlesik editorde _pdf sayfada 'Metin Duzenle' araci (data-tool=metinduz; cizgili/kareli gibi yalniz PDF) -> window.XPdfMetin.analiz ile metin katmani grup kutulari (mavi kesikli + hover dolu) -> gruba tikla inline contentEditable editor (gomulu font/agirlik + ornekli bg/fg) -> commit: ORIJINALI whiteout (kenarsiz dolgu dikdortgen) + yeni metin font-korumali raster (gorsel obj); tek-satir=metinGorselUret, paragraf=metinParGorselUret word-wrap. Re-edit gid (md<x>_<y>) ile ESKI obj'leri degistirir (yigilma yok) + whiteout'ta _mdTxt ile duzenlenmis metni hatirlar. objs standart -> Word raster + PDF overlay (Faz1 hatti) otomatik. Reload + F5-editor-restore kalici. Dogrulandi: fonrapor sf5 2 grup duzenleme, Turkce glifler kusursuz, reload survive. · 9f9 · 2026-11-27 [PAYLAS GIT-GEL FIX]: paylas popover modal-body scrollbar-gutter:stable + overflow-x:hidden -> cikti bicimine gore scrollbar gir/cikta yatay reflow (git-gel) biter. · 9f8 · 2026-11-27 [PAYLAS PNG/JPG = CIZIM]: Paylas'ta rapor cizim kagidi icermiyorsa PNG/JPG butonlari gizli (x_paylas_png_cizim; secili ise secilmemis gibi kalir, Word'e dusmez); icerik izgarasi PNG/JPG=yalniz cizim (mevcuttu). · 9f7 · 2026-11-27 [VERI-DAYANIKLILIK DETERMINISTIK]: (1) reload re-hidre esigi havuz<rapor (off-by-N tolerans yok) -> parcali havuz asla saglam raporu ezmez; (2) HWM yedek (x_hwm_yedek) kalici yuksek-su-isareti ile kademeli erimede eski buyuk hali KURTARMA icin yedekler (mutlak, ENGELLEMEZ). · 9f6 · 2026-11-27 [DESTE SURUKLE + KUME GORUNUMU]: kume suruklerken setDragImage DESTE gorseli (x_gal_deste); Ters cevir yani 'Kume gorunumu' butonu = her kume tek deste-kart, surukle=sirala + numara + sag-tik/cop=sil (x_gal_ozet, _galKumeTasi/_galKumeNoyaTasi/_galKumeSil yeniden). · 9f5 · 2026-11-27 [GALERI SIL OPTIMISTIK]: sil=_galSmoothSil (belgeden cikar + yerel reindex + _galeriCiz AGSIZ + arka plan havuz sil); XE.ac kaldirildi -> refresh flashi gitti; Geri Al ile donulebilir. · 9f4 · 2026-11-27 [GALERI SAG-TIK MENU GENISLIK]: menu width:max-content -> icerige gore daralir (Sil dar). · 9f3 · 2026-11-27 [GALERI SAG-TIK MENU RENK]: menu #editorModal disinda -> buton stili kendi icinde sifirlandi (iki tema; koyu menu bg/metin/sil renkleri). · 9f2 · 2026-11-27 [GALERI SAG-TIK SIL]: kart/kume sag-tik -> bizim menu -> Sil (kart=XE._sil, kume=XE._galKumeSil onayli+DESC havuz silme); Geri Al ile donulebilir; galeri modu korunur. · 9f1 · 2026-11-27 [GALERI/SIRALA DUZEY 1: optimistik sira (once ciz sonra arka plan havuz POST) + toleransli reorder sunucu + kume ekleme cizgisi (kart gibi) + kume karti overflow kaldirildi] · 9f0 · 2026-11-27 [KUME DRAG=KART GIBI + ESIT KART YUKSEKLIGI] numaradan surukle=kumeyi tasir (input draggable + dragstart kumeyi baslatir; yazma korunur) + kume kartlari sabit 210px esit yukseklik. · 9e9 · 2026-11-27 [GALERI KUME RENK KALDIRILDI] kume kutusu + baslik/devam seridi NOTR (data-kc paleti silindi); kullanici: baslik varken renge gerek yok. · 9e8 · 2026-11-26 [GALERI KUME ROTUS] devam seridi baslik seridiyle ayni yukseklik (min-height:35); kutu arka plan tinti kaldirildi (background:transparent, renk sadece kenar+serit). · 9e7 · 2026-11-26 [GALERI KUME KUTU-GRID] Baslik KUTUNUN ust seridinde (kartta degil); her satir-parcasi grid-column:span kutu, ustte baslik/devam seridi + altinda notr kartlar; kesintisiz akis (N sutun genislikten, ResizeObserver). DnD baslik seridi=kume. Harness PASS. · 9e6 · 2026-11-26 [GALERI KUME PARCA-CERCEVE + NOTR KART] Kesintisiz akis + kume sarkinca her satirdaki parcasini saran dikdortgen cerceve (overlay, layout-olculur + ResizeObserver); ilk parca baslik, devamda ok-isaret. Kart govdeleri NOTR (renk sadece cerceve+baslik). _galSegmentCiz. Harness PASS. · 9e5 · 2026-11-26 [GALERI KUME KESINTISIZ] Kume = kutu DEGIL; kartlar kesintisiz akar + kumesine gore renklenir + her kumenin ilk karti etiketli kume-karti (no+kisi). Etiket surukle/numara = kume sirasi; kart surukle = kume-ici. Harness PASS. · 9e4 · 2026-11-26 [GALERI KUME YENI-SATIR] Kume isareti inline hucre + grid-column:1 -> her kume sutun 1 de (yeni satir basi) baslar, kartlari yaninda yan yana akar, dolunca sonraki kume yeni satirda (alt satira sarkabilir). DnD kume bolgesi dikey (_zonY). Harness PASS. · 9e3 · 2026-11-26 [GALERI KUME ISARETI YAN YANA] Kume basligi tam-genislik bant degil, KARTLARLA AYNI izgara hucresi (.ed-gal-kbas, acik-mavi baslangic-karti) -> hepsi yan yana akar. DnD kume bolgesi yatay (_zon). Harness PASS. · 9e2 · 2026-11-26 [GALERI KUME TEK-IZGARA] Kume gorunumu ayri kutulardan TEK surekli izgaraya: tam-genislik baslik seridi (.ed-gal-kbas grid-column:1/-1) + kartlar ard arda akar. Siralama/kume-ici/flassiz-DOM tek-izgaraya gore. Harness PASS. · 9e1 · 2026-11-26 [GALERI KUMELEME] Galeri/Sirala KUMELI gorunum: ayni kisi/@handle = cerceveli kume. Kume sirasi (baslik surukle + numara yaz) + kume-ici sira (kart surukle, kumede kalir, profil basta). Duz 1..N global numara korunur. Bayrak x_gal_kume. _galKumeler/_galKumeDndKur/_galKumeTasi/_galKumeNoyaTasi/_galKumeDom. Harness PASS. · 9d9 · 2026-11-26 [EDITOR HEMEN KAPAT + GERI-YUKLEME ROZETI] Reload sonrasi buyuk rapor geri-yuklenirken editor ✕: (1) HEMEN kapanir + restore poll durur (window.__xEdRestoreIptalEt) + ucustaki XE.ac render nesil-korumasi (XE._acGen/XE._kapatGen) ile active-i geri koymaz. (2) ⏳ Rapor geri yukleniyor rozeti (x-ed-yuk). Nesil protokolu + rozet yerel harness onayli. · 9d8 · 2026-11-26 [LINK ONIZLEME STABIL] X link onizleme hover beklemesi 2sn->1sn. · 9d7 · 2026-11-26 [RAPOR EDITOR İTERASYON] (1) Scrollbar kart sayacı: alt input+Git satırı KALDIRILDI; üstteki 'N / toplam'daki N artık DÜZENLENEBİLİR input (yaz + Enter VEYA başka yere tıkla=git). (2) X link önizleme tetiği link-metni yerine 'Aç' butonuna (.ed-link-ac) taşındı: butonun üstüne 2sn gelince sibling .ed-link-edit URL'sinden embed açılır. · 9d6 · 2026-11-26 [RAPOR EDITOR LİNK ÖNİZLEME] Editörde bir X TWEET linki (/status/<id>) üzerinde 2sn bekleyince X embed (platform.twitter.com/embed/Tweet.html) iframe popover'ı; Türkçe (lang=tr), editör temasına uygun light/dark, dnt=true, twttr.private.resize ile oto-yükseklik. YALNIZ tweet linkleri (profil/non-X/liste yok). Hover .ed-link-edit/.ed-link/.ed-metin a; link+popover hover'ında kalır, çıkınca 300ms sonra gizlenir, Esc kapatır. Masaüstü (x-mobile kapalı), bayrak x_link_onizle. 12-URL regex + 8-adım embed harness onaylı. · 9d5 · 2026-11-26 [RAPOR EDITOR SCROLLBAR KART SAYACI] preview-body SAĞ-KENAR (13px scrollbar) mousedown -> 'kaçıncı / toplam' + numara yazıp 'Git' paneli (body'ye eklenir, imleç hizasında belirir, ~2.8sn/dışarı-tık gizler). Aktif kart = şerit altı çizgisinin üstündeki son görünür .ed-card/.ed-plat (scroll'da canlı güncel). Git = XE._bolumeGit(hedef kartın data-i'si); numara 1..toplam kelepçeli. Masaüstü (x-mobile gizli). Harness 6-senaryo onaylı. · 9d4 · 2026-11-25 [RAPOR EDITOR BÖLÜME GİT] Galeri/Sırala kartına çift-tık = o bölüme git (galeriden çık + anlık kaydır + vurgu); bölüm tam-ekranından çıkış artık gelinen bölüme döner (başa değil); ortak XE._bolumeGit(i) + ed-bolum-vurgu. · 9d3 · 2026-11-25 [VIDEOX EDITOR CapCut] Oynatici duzenleme: arka-plan render (modal kapanir + sag-alt toast), ilerleme cubugu ile BIREBIR hizali kesit cizelgesi + ortak playhead, hiz/sil sag-tik menusu, makas editorde gizli, Indir=yeni-video-kaydet, ciktida bastaki beyaz giderildi (editor pre-roll + Video-matik rec.start ertelendi). · 9d2 · 2026-11-23 [WEBSHOT editör link] linkGoster (xRaporLinkGoster ikizi) xmanual ?u= decode -> webshot sayfa linki editörde de görünür. · 9d1 · 2026-11-22 [MAC KIRP BLUR] Kirp dis bolge bulanik + 0.30 karartma (evenodd clip + ctx.filter blur, base reblur; eski 0.45 duz karartma). · 9d0 · 2026-11-22 [MAC KIRP] Gorsel editor Kirp araci macOS-vari: acilista tum-gorsel oneri kutusu + 8 tutamac (kose+kenar) + 3x3 izgara + canli WxH + klavye (Enter/Esc/oklar) + Shift oran kilidi + hover imlec; bayrak x_kirp_mac=0 eski. · 9cf · 2026-11-22 [EKLENTI ICERIK-HASH DAMGASI] surum 1.0 donuk kalirken kod degisince eklenti-guncelle uyarisi tetiklensin diye damga = manifest + icerik-hash (manifest/bridge/inject/background/widget SHA-256 ilk 8hex); background.js getURL ile kendi dosyalarini hashler, app.py ayni dosyalari ayni sirayla hashler, panel+widget string-esitsizligi kiyaslar (semver degil; hash sirali degil). bridge.js senkron 1.0 yazimi kaldirildi. · 9ce · 2026-11-22 [WIN SCROLLBAR] #editorModal .preview-body scrollbar-gutter:stable->auto (Windows classic scrollbar kalici serit/gereksiz scrollbar; Mac overlay degismez). [ŞERİT ODAK KORU] format toggle/butona tiklayinca imlec metinde kalir (host mousedown preventDefault; select/input haric). · 9cd · 2026-11-19 [PROFIL TARA HANDOFF] eklenti profil hasati URL listesini GX_PROFIL_TARA ile panele yollar -> panel accumulatedLinks + startAutomation (kanitlanmis Baslat: /api/auto/start unify-append + startWordScan -> mevcut yakalama motoru). [PROFIL RAPOR DURUM RESPONDER] eklenti profil butonu paneldeki acik rapor durumunu sorar (GX_DURUM_SOR) -> havuz /api/status manuel_list'ten bu handle status linkleri (/<handle>/status/<id> veya rt:<handle>:<id>) Snowflake->UTC en-yeni tarih = devam-sinir; GX_DURUM_YANIT {dolu,ad,sonTarihISO}; tweet yoksa dolu:false. [HIZALAMA 3-CIZGI KIRMIZI] ayni-genislik/hizali 2 kare -> sol+merkez+sag cakisan tum hizalar ayri KIRMIZI kesik cizgi (eski: tek en-yakin, pembe); _hizalaSnap her dragged X/Y cizgisi icin ayri kilavuz; ciz line=kirmizi, gap=pembe. [RESIZE KENAR-HIZA + AYNI-BOYUT] boyutlandirirken surUklenen kenar diger oge/sayfa kenarina snap+kesik cizgi; yoksa genislik/yukseklik baska ogeye esitle+indikator; ok ucu da. _kenarHizSnap/_enYakinBoyut. [HIZALAMA KILAVUZU] surukleyince oge/sayfa kenar-merkez snap+kesik cizgi (Faz1) + esit-aralik (Faz2); Alt=snap kapali; _hizalaSnap/_kilavuzlar; x_ck_hizalama. [DISA AKTAR UI] PNG/SVG butonlari sade (aciklama->title) + yan yana. [CIZIM SECIM DISA AKTAR] sag-tik secimi PNG(2x seffaf)/SVG(AI+Canva) indir; cikti=secim bbox (A4 degil); PNG cizObj offscreen, SVG oge->element. x_ck_disaaktar. [GORSEL SEC TOOLTIP] tooltip sabit 'Cihazinizdan gorsel secin.' (cihaz-bagimsiz). [GORSEL SEC=LINK AC GIBI] .ed-img-pcsec sol-basta ikon-only klasor butonu (absolute left:4, silik .4->hover opak); placeholder sagdan (padding-left:32); tiklama _gorselSec aynen. [TAM-EKRAN ESC/LIGHTBOX FIX] tam-ekran keydown handler basina lightbox-acik muafiyeti (erken return, stopProp yok) -> lightbox acikken ESC resmi kapatir, tam ekran kalir. [LINK AC SOL-BAS] Ac butonu linkin basinda=input sol-ust kosede (left:4), 22px; metin padding-left:32 ile sagdan baslar; silik .4 -> hover opak; bosken gizli. [LINK AC SATIR-ICI] Ac butonu linkin yaninda (.ed-link-wrap flex), silik opacity .4 -> hover opak; bosken gizli. [LINK AC BOSSA GIZLE] link bosken Ac butonu display:none (ed-link-bos), yazinca/silince canli (_acSenk). [LINK AC] link satiri kose Ac butonu -> _edLinkAc(yeni sekme); duz tik duzenler (contenteditable degismez). [BASLIK TEKLI SIL] baslik-sil -> b.h2=null + h2_sil (overlay h2sil + _snapItems + rebuild noktalari); "+"->Baslik geri ekler; cikti h2_override='' basliksiz. [CIKTI DOSYA ADI=RAPOR ADI] xIndirmeDosyaAdi aktif rapor adini kullanir. [SIL IPUCU] baslik='Bu basligi sil' / metin='Bu metni sil' / link='Bu linki sil'. [KOSE SIL BUTONU] baslik-sil kosulu kaldirildi (bos baslikta da gorunur, tutarli). .ed-parca + .ed-h2-box position:relative; .ed-metin-sil/.ed-baslik-sil absolute sag-ust kose (22x22), @media (hover) gizle-gelince-goster, dokunmatikte hep gorunur. baslik .ed-h2-box icinde -> cop kutusu cakismasi bitti. [PAYLAS ICERIK SECIMI FAZ3] Secili bolum/cizim FILTRESI Word+PDF: window.__xPaylasFiltre -> XE._filtreliBirimler (toItems/docxOpts), PDF pdfmake .ed-card data-i atla + raster klon cikar + xBuildReport items/__birimler. saved=tam belge. [KART SIL=IKON] bolum/cizim karti sil butonu yalniz ✕ ikon + Sil tooltip. [IKI PARMAK JEST KILIDI] pinch pan/zoom karismasi: ilk harekette moda kilit. [HEPSI ACIK TEK SATIR] cizim serit ⋯ kalkti, hepsi seritte nowrap+scroll. [CIZIM MOBIL SERIT + IKI PARMAK v2] serit sadelesti (zoom+gorsel/cizgili/kareli -> ⋯ Daha fazla menusu, tek satira siger); acilir menuler .ed-gd-box a tasindi (iOS overflow-fixed kirpma fix -> dropdownlar acilir); El araci kaldirildi; iki-parmak GERCEK pan + ivme; bos bolumde #editor-root scrollbar mobilde gizlendi. [SCROLLBAR GEREKINCE] tam-ekran bolum #editor-root mobilde scrollbar-gutter:auto (stable yerine) -> gereksiz serit yok, overlay scrollbar yalniz kayarken. [CIZIM TAM-EKRAN PARMAK FIX] avuc-reddi (width>40px) iOS parmak temasini avuc sanip pd basinda engelliyordu -> tam-ekran cizimde cizim+metin+secim+pan hepsi bloke. FIX: boyut-reddi yalniz gercek kalem(Pencil) gorulduyse (_penGorulduMu) uygulanir -> parmakla cizen asla engellenmez; + EL/KAYDIR araci (tek parmak surukle=kaydir, iki parmak her yerde kaydir+zoom). [KLAVYE FIX — BANT-PIN MODAL + AYRI OPAK ZEMIN] Kapsamli Workflow (3 tasarim + adversaryel): tek modale iki catisan is (arkayi-kapat + icerigi-sinirla) yukleniyordu -> dz(arka)/ea(void)/eb(cokme). COZUM iki elemana AYIR: (1) modal GORUNUR BANDA [--vv-top..--vv-bottom] (cihazda onayli cizim .ed-gd-ov deseni, kesin-px vv API yukseklik; 100dvh/padding/box-sizing YOK=eb cokmesi imkansiz; !important satir 11482 top:0 ezmesini yener; max(160px) taban) -> icerik bantta=void yok, ust bar bantta=kaybolmaz; (2) body'ye AYRI opak #ed-tam-backdrop (fixed top:0 height:100lvh z1999, modal 2000 alti, renk modal zemini birebir) -> bant disi (iOS aksesuar+klavye arkasi) opak=arka gorunmez (dz'nin eksigiydi). x-ed-tam html bayragi (_tamEkranUygula ac/kapa + XE.kapat temizle=asili-kalma fix) backdrop CSS kapisi. Ustte+altta iki serit sabit, icerik arada kayar. + [KLAVYE VOID FIX 2 GERI ALINDI] eb'deki modal padding-bottom:var(--kb-inset)+box-sizing:border-box GERCEK iOS'ta icerigi BOSALTTI (ust bar/kart/serit kayboldu; emulator SIMULE'de dogru gorunuyordu = 100dvh/padding iOS'ta farkli). Geri alindi -> ea durumu (modal tam boy, arka DUZELDI; void/scroll henuz var). Dogru void cozumu kapsamli Workflow analizi (3 tasarim + adversaryel dogrulama) sonrasi. + [KLAVYE VOID FIX 2 — ICERIK KUTUSU SINIRLA] Arka gorunme cozuldu (modal tam boy) AMA kullanici: klavye acinca yine asagiya asiri bosluk + gereksiz scroll. Sebep: modal tam boy olunca icerik alani (preview-body) da tam boy -> icerik klavye ARKASINA uzuyor, oraya scroll + bosluk. COZUM: modal yine TAM BOY (opak zemin arka kapar) ama ICERIK KUTUSU klavye ustune sinirlanir: html.x-mobile.x-dik.x-ed-yaz #editorModal.ed-tek-oge{padding-bottom:var(--kb-inset);box-sizing:border-box} -> flex icerik [0,100dvh-kb]=klavye tepesine kadar, padding alani opak zemin (arka yok). Icerik klavye arkasina uzamaz = bosluk/scroll gider. Standart flex+padding (emulator gecerli). + [KLAVYE ARKASI FIX 2 — MODAL TAM BOY] Shrink (modal gorunur alana kucultme) iOS'ta cozmedi: cihaz teshisi modal b=456=--vv-bottom (modal klavye tepesine kadar) gosterdi AMA kullanici hala 'klavye arkasindan ana editor/panel gorunuyor' dedi -> iOS form-aksesuar cubugu (^v done + autocomplete) bolgesi klavye icinde ama modal orada bitince ARKASINDAKI sayfa gorunuyor. COZUM: modal-shrink KALDIRILDI, modal TAM BOY (100dvh) kalir -> opak zemin klavyenin arkasini da kaplar, arka asla gorunmez. Void zaten _hizalaBolum guard (inline 360 temizle) + #editor-root padding-bottom:76 ile cozulu (teshis: pb scroll:0, comp:76). KB teshis build etiketi tarih-bagimsiz regex. + [KLAVYE ARKASI GAP FIX] Cihaz teshisi: modal b:456 ama --vv-bottom:471 -> modal klavyenin 15px USTUNDE bitiyor, aradan ARKA (ana editor/panel ana sayfa) gorunuyor (kullanici: klavye arkasindan gorunuyor). KOK: satir 11482 x-ios.x-ed-yaz #editorModal{top:var(--vv-offset)=0} modal top'u 0'a sabitliyor -> benim top:var(--vv-top)=15 ezilip modal [0,456] oluyor (height=471-15=456). FIX: top ile cakismak yerine height=var(--vv-bottom) -> modal [0,--vv-bottom]=[0,471] klavye tepesine kadar kaplar, gap yok. _hizalaBolum inline-padding guard (dy) + modal-shrink birlikte: pb scroll:0 + arka gorunmez. + [TAM-EKRAN KLAVYE _hizalaBolum FIX + KB TESHIS] Onceki CSS void-fix (dx) CIHAZDA calismadi cunku _hizalaBolum/_hizalaAlan (bolum-pin JS) #editor-root.style.paddingBottom'u INLINE kb+24(~360)+ olarak set edip CSS 76px'i EZIYOR + pb.scrollTop ile kaydiriyordu -> void + 'klavye ustunde arka gorunuyor'. FIX: _hizalaBolum + _hizalaAlan basina 'ed-tek-oge ise inline paddingBottom temizle + return' guard -> tam-ekranda pin/dinamik-dolgu YOK, modal-shrink + CSS 76px uygulanir. + KB TESHIS kutusu (#ed-kb-dbg kirmizi, ust-orta): modal/serit/root/vv geometrisi (cihazdan veri). + [TAM-EKRAN BOLUM KLAVYE VOID FIX] Kullanici: tam-ekran tek bolumde klavye acilinca asagida uzun bos alan + gereksiz scroll. Sebep: #editor-root padding-bottom:calc(--kb-inset+24)=~360px (normal editor icin, son alani klavye ustune kaydirmak) + modal TAM BOY (klavye arkasina uzuyor) -> tek kisa bolumde dev VOID. COZUM cizim overlay-shrink gibi: html.x-mobile.x-dik.x-ed-yaz #editorModal.ed-tek-oge{top:var(--vv-top);height:calc(--vv-bottom - --vv-top)} (modali GORUNUR alana kucult) + ayni scope #editor-root padding-bottom:76px (yalnizca sabit bicim seridi payi). Dogrulama (3017 sim kb: --vv-top=40 --vv-bottom=476): modal 40..476 (gorunur alan), sag_top=40, preview-body scrollable=0 (VOID yok). Yalniz ed-tek-oge (normal editor x-ed-yaz padding'i degismez). + [TAM-EKRAN BAR = ANA EDITOR KONUMU] Kullanici: tam-ekran ust bari ana editor seridi konumunda olsun. Cizim (.ed-gd-sag) + bolum (#ed-tam-sag) ust bar padding'i ANA EDITOR seridi (.modal-header) ile BIREBIR: padding:14px 12px 8px (base) + html.x-mobile.x-dik.x-pwa override padding-top:max(calc(var(--safe-top)+30px),46px) (modal-header line 11383 ile ayni formul) -> fullscreen bar butonlari ana editor ikonlariyla AYNI yukseklikte (eski 8+env(safe-area-inset-top) = 22px daha yukaridaydi). + [TESHIS KUTULARI KALDIRILDI] Cizim (#ed-ck-dbg yesil) + bolum (#ed-bolum-dbg sari) gecici teshis okuma kutulari KALDIRILDI: her iki ust bar GERCEK iOS CIHAZDA dogrulandi (cizim sag ed-gd-box top:0 h:110; bolum #ed-tam-sag editorModal top:0 h:110; build yuklu). Kullanici 'ust bar ustunde hafif blurluk' = yari-saydam (rgba .82) teshis kutularinin bar uzerine binmesiydi (barlar TAM OPAK #1d252f, backdrop-filter/filter YOK; modal+overlay opak-kapali) -> kutular kalkinca blur gider. + [MOBIL iOS BOLUM TAM-EKRAN AKIS FIX] Cizim ust bar CIHAZDA dogrulandi (teshis: sag ed-gd-box static order:0 top:0 h:110 = centik alti; cls x-mobile,x-dik,x-ios,x-pwa; build yuklu) -> ayni sorun BOLUM tam ekranda da vardi (#ed-tam-sag hala position:fixed = ayni iOS hatasi). Cizimle BIREBIR cozum: #editorModal.ed-tek-oge mobilde FLEX-KOLON (display'e dokunulmaz -> .modal.active gizle/goster korunur), #ed-tam-sag position:static order:0 UST + .preview-body order:1 flex:1 (padding-top:0; eski 52px kaldirildi); #ed-tam-sag safe-area-inset-top padding (centik alti); _tamOkKur'da #ed-tam-sag .preview-body ONUNE eklenir (DOM-ilk; desktop'ta absolute oldugundan gorunumu etkilemez). + BOLUM teshisi (#ed-bolum-dbg SARI, body'ye, _tamEkranUygula sonu). + [MOBIL iOS DERIN FIX + TESHIS] 3 kor deneme (hepsi emulatorde dogrulandi, gercek iOS'ta basarisiz) sonrasi 3 paralel Explore ajani kok-neden taradi. (A) BUILD PROPAGATION: <script src> etiketlerine ?v={{app_build}} cache-bust -> rebuild sonrasi tam reload KESIN taze kod (soft-reload F5'i yakaliyor + PWA'da yenile butonu yok -> cihaz eski kod calistirabiliyordu). (B) TESHIS: cizim editorunde GECICI yesil okuma kutusu (#ed-ck-dbg, body'ye eklenir=iOS fixed guvenli; build/cls/vv/ov/sag geometrisi) -> kullanici ekran goruntusu=cihazdan gercek veri. (C) UST BAR [Suspect #2]: .ed-gd-ov mobilde align-items:flex-start (base center idi -> kutu icerigi uzunsa iOS satir-konteyner dikey ortalayip bar'i viewport USTUNE itiyordu) + tasima appendChild->insertBefore(firstChild)=DOM ILK (order onurlanmasa bile ustte) + orientationchange/resize'de _mobilCkDuzenle yeniden (x-dik gec gelir/donus). (D) METIN MODU [Suspect #1]: --vv-top (vv.offsetTop) canli var; .x-ck-yaz .ed-gd-ov top:var(--vv-top) height:calc(--vv-bottom - --vv-top) -> kucik overlay iOS viewport kaymasini izler, ust bar gorunur alanda kalir (eski top:0 idi, offsetTop>0'da bar ekran disi). + [MOBIL FAZ3/4 AKIS-DUZEN REWORK — position:fixed YOK] Gercek iOS cihazda (Safari+PWA) tam-ekran cizim: (1) ust aksiyon bari GORUNMUYORDU, (2) metin eklerken serit BERBAT dagiliyordu. KOK NEDEN: overflow kabi (.ed-gd-box overflow:hidden / .ed-gd-ust -webkit-overflow-scrolling) ICINDEKI position:fixed cocuklar iOS Safari'de kayboluyor/yanlis konumlaniyor (emulator Android uretmedigi icin gorulmedi). COZUM: fixed TAMAMEN birakildi, FLEX-AKIS. (a) .ed-gd-sag order:0 UST, .ed-gd-tuval-sar order:1 ORTA, .ed-gd-ust order:2 ALT (hicbiri fixed degil); .ed-gd-box overflow:visible + padding-top:0; bar safe-area-inset-top padding (centik alti). (b) FAZ4 metin modu: fixed-serit-kaldirma yerine TUM OVERLAY klavye tepesine kuculur (.x-ck-yaz .ed-gd-ov height=--vv-bottom) -> akistaki alt serit dogal olarak klavye ustunde. Dropdown panelleri hala fixed ama box overflow:visible ile kirpilmaz. _gdKur'da .ed-gd-sag .ed-gd-box'a flex cocuk olarak tasinir (order:0 icin). + [MOBIL FAZ3 iOS UST-BAR FIX] Gercek iOS cihazda tam-ekran cizim ust aksiyon bari (.ed-gd-sag geri/ileri/sil/onayla) GORUNMUYORDU (emulator Android'de sorunsuzdu): .ed-gd-sag, -webkit-overflow-scrolling:touch olan .ed-gd-ust ICINDE position:fixed idi -> iOS Safari bilinen hatasi (scroll-kabindaki fixed cocuk kaybolur/yanlis konum). FIX: _gdKur'da (mobil-dik) .ed-gd-sag .ed-gd-ust'ten CIKARILIP .ed-gd-box'a tasinir (plain overflow:hidden fixed'i kirpmaz); handler'lar butona dogrudan bagli, tasima korur. + SAFE-AREA: .ed-gd-sag padding-top=calc(8px+env(safe-area-inset-top)), .ed-gd-box padding-top=calc(52px+safe) -> bar bildirim cubugunun/centigin HEMEN ALTINDA (kullanici istegi). CIHAZ TESTI: iOS'ta bar artik gorunmeli. + [MOBIL FAZ4-cizim-metin] dik-mobilde cizim metin eklerken alt serit KLAVYE USTUNE cikar: .ed-gd-yazi-inp (yazi) / .ed-gd-sekil-inp (sekil metni) ODAKTA -> html.x-ck-yaz; CSS .ed-gd-ust position:fixed top:var(--vv-bottom) translateY(-100%) (bolum x-ed-yaz ile AYNI mekanizma; --vv-bottom global vv handler canli). focusin/focusout overlay delegasyonu (_ckYazAlanMi; sekil textarea dinamik), odak baska metin inputuna gecerse kalir (setTimeout activeElement), kapat()'ta temizlenir. CIHAZ TESTI gerekir (emulator gercek klavye kaldirmaz; sinif-toggle + CSS dogrulandi). + [MOBIL FAZ3-cizim] tam-ekran CIZIM editoru mobil-dik yeniden-duzen: (1) aksiyon grubu .ed-gd-sag (geri/ileri/sil/onayla) EN USTE tam-genislik sabit bar (position:fixed top:0 w:100% z48 koyu #1d252f; bolum FAZ1 ile birebir); .ed-gd-box padding-top:52 (box-sizing:border-box). (2) arac cubugu .ed-gd-ust flex order:2 -> EN ALTA; flex-wrap:nowrap + overflow-x:auto = tek yatay-kaydirmali serit; tuval-sar order:1 ortada; alt serit padding-bottom safe-area-inset-bottom. (3) zoom/pager .ed-gd-zoom JS (_gdKur append sonrasi, yalniz _cz + x-mobile.x-dik) ile .ed-gd-ust ICINE tasinir + CSS position:static/opacity:1 = birlesik tek alt serit. (4) arac dropdown'lari (sekil/kalem/kontur/dolgu) overflow-x serit ustunde asagi-acilinca KIRPILIR -> dik-mobilde position:fixed SABIT PANEL alt seridin hemen ustunde (left/right:8 bottom:calc(--ck-ust-h+6) max-h46vh z62); --ck-ust-h = _ckUstYukGuncelle olcer (olcekle sonu, mobil-dik). Gorselde zoom yok (move atlanir). YALNIZ mobil-dik fullscreen. + [MOBIL FAZ1-bolum] tam-ekran bolum UST AKSIYON BARI: #ed-tam-sag (masaustunde sagda yuzen geri/ileri/sil/onayla) mobilde EN USTTE tam-genislik sabit bar (position:fixed top:0 w:100% bg koyu/acik-tema); .preview-body padding-top:52px icerik altindan baslar. Eskiden butonlar iceri yuzuyor Baslik ile cakisiyordu. YALNIZ mobil-dik fullscreen. + [MOBIL FAZ2] tam-ekran bolum (ed-tek-oge) yazma modunda bicim seridi KLAVYE-USTU (regresyon fix): GRI SERIT fix (#editorModal.ed-tek-oge #editor-serit position:static, 2id) mobil klavye-serit position:fixed konumunu OZGULLUKLE eziyordu -> serit ekran DISINA (top:-h) kaciyor bicim kontrolleri erisilmiyordu. Daha yuksek ozgulluk (html.x-mobile.x-dik.x-ed-yaz #editorModal.ed-tek-oge #editor-serit{position:fixed;flex:none}, 2id+4class) ile fixed geri. Dogrulandi mobil 375: tam-ekran x-ed-yaz -> serit fixed bottom=klavye-tepesi ekranda. YALNIZ mobil-dik + fullscreen. + [BIRLESIK SIL FIX] tam-ekranda son cizim silinince komsu BOLUM varsa ANA EDITORE atiyordu -> _ckSil komsuyu artik UNIFIED _ogeListe (bolum+cizim) ile buluyor (eski yalniz _ckListe=cizim-only): komsu cizim->_cizimKagidiAc, komsu BOLUM->_tamEkranAc (stash overlay cift-rAF _eskiKapat=ortusme goz-kirpmasiz), komsu yok->kapat (ana editor). Dogrulandi (3017): [bolum,cizim] cizim-sil -> BOLUM TAM-EKRAN (eskiden ANA EDITOR). + [STILLI ONAY] cizim sayfa-sil NATIVE window.confirm yerine PANEL popup dialogu (await window.xConfirm): xConfirm/xPrompt/xDialog window nesnesine acildi (HTML_TEMPLATE tanimli, ayri script x-editor.js erisemiyordu) -> .ed-gd-sil click handler async; title Sayfayi sil, okText Sil, danger. Native confirm yalniz xConfirm yoksa yedek. Diger alertler zaten window.alert Swal sarmali. + [FOSFORLU NOKTA + THUMB BLOB] (1) _ckOdakThumb (havuz/galeri cizim onizleme): cok kucuk icerik (or. fosforlu NOKTA) kirpinca minik thumb olusup havuz kartinda CSS buyutme ile BULANIK BLOB goruluyordu -> kirpi en az sayfa %40 (icerige ortali), nokta thumb'da KUCUK gorunur (blob degil). (2) _fircaCiz fosforlu tek-nokta: butt-cap polyline HICBIR SEY cizmiyordu -> fosforlu daire (nokta) eklendi. Yalniz onizleme kirpisi + nokta cizimi; gercek cizim/cikti DEGISMEZ. + [IKON STANDART] bolum tam-ekran sag ikon grubu (#ed-tam-sag: geri/ileri/sil/onayla) cizimdeki .ed-gd-sag ile BIREBIR AYNI konuma getirildi: right 14->12px (cizim toolbar .ed-gd-ust padding-right:12 ile ayni) -> cizim/bolum sag ikon BASLANGICI ayni (ikisi de 838-1012 inset 12 dogrulandi; icerik ayni butonlar). ResizeObserver kart-hizalamasi KALDIRILDI (artik gereksiz: scrollbar toolbar seviyesinde degil, #editor-root'ta). Butonlar zaten ayni sinif (ed-gd-mini/ed-gd-kaydet 39/38/34 gap 8). + [GRI SERIT YOK] bolum tam-ekranda (ed-tek-oge) ust toolbar artik TAM GENISLIK = sag ustteki gri scrollbar-gutter seridi GITTI (kullanici: koyu bar en saga gitmiyor, gri bosluk var; sadece bolumde, cizimde yok). COZUM: scroll'u toolbar'in ALTINA aldik -> preview-body flex-kolon + overflow:hidden (scroll ETMEZ), #editor-serit statik header (tam genislik, sticky degil), scroll #editor-root'ta (flex:1 overflow-y:auto; toolbar ALTINDAN baslar) -> bolum karti asagi buyuyunce scrollbar yine calisir (scroll_edebiliyor dogrulandi: scrollHeight 1784>674). editor-root scrollbar track SEFFAF (kisa bolumde oluk gorunmez, thumb yalniz kayarken). Cizim editoru gibi; normal rapor editoru DEGISMEZ. + [ONAY HIZA 2] #ed-tam-sag kart-hizalamasi ResizeObserver(preview-body) + rAF + 180ms ile SAGLAM yapildi: kisa bolumde scrollbar SONRADAN belirince (icerik uzayinca) da yeniden hizalanir; eski tek-rAF erken olcup kartı 15px asiyordu (kullanici 'ust serit tam mi' tekrar sordu). m.__onayHizala. + [TAM EKRAN ONAY HIZA] bolum tam-ekran sag-ust #ed-tam-sag sag kenari _tamEkranUygula rAF'inde icerik kartinin sag kenariyla hizalanir (vw-card.right) -> kaydirma cubugu genisligi otomatik dahil, Onayla(tik) karti ASMAZ (eski sabit right:14px scrollbar'i saymiyordu = ✓ karti 15px asiyordu). + [F5 GERI-YUKLE] _cizimKagidiAc/_gorselDuzenleAc window.__xCkCur izler (F5 snapshot icin; ana mantik HTML_TEMPLATE xEdSnapshot/xEditorGeriYukle). + [SINIRSIZ ROZET] uzatilmis cizim (ckSayfa>1) editor kartinda N sayfa rozeti (.ed-ck-badge) + havuz thumbda sayfa sayisi (.pool-ck-badge/poolCizimSayfa). + [ONIZLEME KALEM KOYU] koyu onizlemede kalem/firca da acik (ekranKoyu xCkExportPrim HX+_fircaCiz _gr). + [CIZIM ESIK + ONIZLEME KOYU TEMA] yeni bos A4 icerik son sayfanin alt ~%20sine gelince acilir (_ckSayfaGuncelle yInLast>baseH*0.80; ust koseye cizince acilmaz); cok-sayfa onizleme koyu temada koyu A4+acik icerik (xCkRenderPages ekranKoyu param) acik temada beyaz A4. + [CIZIM ONIZLEME COK-SAYFA] lightbox sinirsiz cizimin (ckSayfa>1) TUM A4 sayfalarini dikey stack + scroll (scrollbar GIZLI ed-lb-ckwrap); xCkRenderPages dilimleri beyaz A4; _lightboxAc parca.ckSayfa. + [UI] toast sira sayisi (Bu cizim N. A4 sayfasina tasiyor). + [CIZIM SINIRSIZ UI] sayfa-asim uyarisi ANLIK TOAST (yeni sayfada belir+2.4sn son, .gor opacity; surekli durmaz, koyu/sade); A4 sayfa-siniri SAYDAM GRI ince kesik cizgi (pembe degil); 'Sayfa N' etiketi KISA+SILIK (10px gri, arka plan yok). + [CIZIM SINIRSIZ OTO-UZAMA] manuel +Sayfa/scroll-grow kaldirildi; icerigin altinda DAIMA 1 bos headroom A4 (_ckSayfa=_ckDoluSayfa()+1); alta cizince tuval oto-uzar (ciz->_ckSayfaGuncelle->olcekle); bos headroom editorde gorunur AMA render'a girmez (cikti=_ckContentPages=max(1,dolu)). + [CIZIM SINIRSIZ KAYDIRMA] dikey cizim asagi sinirsiz (tuval=_ckSayfa x A4, _ckTotH); +Sayfa + scroll-grow + sayfa-siniri cizgi/etiket (_ckSonsuzGuide) + asim uyarisi (ed-gd-ck-uyari); cikti COK-SAYFA=RASTER DILIM (tek-sayfa vektor), xCkRenderPages (noMargin prim + xCkRenderRot90 + dilim) -> Word imageXmlRaw pbBefore + PDF image pageBreak; parca.ckSayfa kalici; YALNIZ dikey; bayrak x_ck_sonsuz. + [USTU CIZILI] alti-cizili (U) yaninda ustu-cizili (S) her yerde: satir-ici rt-menu S (_inlineUygula strikethrough), blok-duzeyi _gYazi ed-tgl-s + ayar checkbox (b1/b/l/m _strike) + baslik override rt-menu S (_rtEff/_hOvSec/stilCssOv strike); cikti Word <w:strike/> + PDF decoration lineThrough (_pmDeco birlesik) + editor stilCss line-through. + [MOBIL RENK FIX] mobil inline renk uygulanmiyordu -> rt-panel disari-tikla-kapat/scroll-kapat/mouseup-render dinleyicilerine .ed-renk-pop (mobil palette) muafiyeti eklendi (palette tiklaninca _rtInfo=null olmasin). + [SEKIL ICI METIN] dikdortgen/elipse cift-tik -> sekil icinde kelime-sarmali ortali metin (o.ic; _ckSekilMetinCiz klip+sar; _ckSekilMetinDuzenle textarea; dblclick rect/elips; Esc _sekilTa; cikti xCkExportPrim satir->text prim). + [KARELI DEFTER] cizgili yanina kareli defter + grid ikon (.ed-gd-ckkareli); _kareli cizgiliyle karsilikli dislar; _ckKareliCiz yatay+dikey (kareler); parca.kareli kaydet/yukle (onKaydet 8.param). + [SAG-ALT SIRA NO BIREBIR] #ed-tam-sira (bolum tam ekran) cizim zoom sayisiyla birebir: acik tema override (bg+golge+metin) + min-height 38px flex-center (dikey konum ayni, ziplamaz); zoom cubuguna dokunulmadi. + [ACIL FIX METIN ALANI KAPANIYORDU] oto-kayit (_kaydetParca auto) yazarken yaziInp'i kapatiyordu (_yaziBitir) -> auto iken _yaziBitir cagirma + input'ta _ckAutoKaydet planla. + [TAM EKRAN ONAYLA + A4 GORUNUM] tam ekranda Vazgec(X) kaldirildi, Kaydet->Onayla(tik) (cizim _cz + #ed-tam-sag; gorsel editor Vazgec+Kaydet kalir; .ed-gd-onayla solmaz); bolum tam ekran kart=A4 beyaz + arka=acik gri (tuval-sar gibi); sag-tik Boyut (mm) kucuk harf. + [SAG TIK MENU DIKEY DUZEN] onayli mockup: ikon sirasi (Kes/Kopyala/Yapistir/Sil/Tumunu-sec) + One/Arkaya yan yana (menu kapanmaz) + ACIK Boyut (mm) inline (_boyutInline, Enter uygula, oran kilidi). Esc menu-oncelikli, Delete/Backspace _alanOdakli iken oge silmez. + [OLCU BIRIM ETIKETI] Konumlandir paneli px (Genislik/Yukseklik/X/Y px, Donme °), Boyut menusu mm (Genislik/Yukseklik mm) -> birim karmasasi netlesti (210px=36mm). + [SAGTIK IKON-ONLY + A4-BOS KAPAT] sag-tik menu Rapor Editoru gibi ikon-only yatay cubuk (_CLIP_SVG + _CK_CTX_SVG, title tooltip); konum paneli A4 tamamen bosalinca kapanir (_selBtn objs.length=0 -> _konumPanelAc(false)+buton gizle), oge varken kalici. + [CIZIM OTO-KAYIT] cizim duzenlemeleri otomatik kaydedilir (itUndo -> 1sn debounce _ckAutoKaydet -> _kaydetParca(auto) -> onKaydet __xPoolDirty + xOtoKayitPlanla -> IndexedDB); Kaydet basmadan reload/kapatmada KAYBOLMAZ (dogrulandi). onKaydet auto param (undo/render atla); kapat flush + unload (pagehide/visibilitychange) backstop; bolum tam ekran zaten oto-kayitli. + [CIZIM KISAYOL+SAGTIK+TOOLTIP+PANEL KALICI] Ctrl+A/C/X/V (editor-ici pano, yapistir 24px) + sag-tik menu (.ed-ck-ctx Kes/Kopyala/Yapistir/Sil/Tumunu sec/One-Arkaya + Boyut mm; eski Boyut-sagtik handler kaldirildi=cakisma); konum/katman paneli secim kalkinca KAPANMAZ (_selBtn _varSec||_acik); Sil tooltip cift/eski gosterim duzeldi (data-tip + title kaldir). + [KATMANLAR COKLU + KARE/DAIRE] konum butonu secili.length>=1 iken gorunur (coklu secimde de Katmanlar); liste secili TUM satirlari vurgular; _kareMi (~esit kenar %8) -> dikdortgen=Kare, elips=Daire. + [KONUMLANDIR KATMANLAR SEKMESI] panelde Duzenle/Katmanlar sekmeleri; Katmanlar = sayfa ogeleri ustten-alta (mini onizleme + ad), tik=sec + surukle=z-sirala (Tumu), filtre Tumu/Ust-uste. _katmanTabSec/_katFiltSec/_katmanRebuild/_katmanThumb/_katRowSec/_katDrag*. + [KONUM PANEL SOLA] .ed-gd-konum right->left:14px. + [DPR MOIRE FIX] cizim/gorsel canvas backing store CIHAZ pikselinde (cv.width=_cw*_dpr, cv.style=_cw CSS; _dpr=devicePixelRatio<=3); ciz() ctx.setTransform(_dpr) mantiksal cizim; tum cv.width/height -> _cw/_ch (clear/zemin/base/cizgi/margin/crop/snap); S/noktaSrc degismez (pointer dogru); KAYDET ayri native (_expC) etkilenmez. + [ACIK TEMA + KONUM GIZLE] T: body.light-theme .ed-gd-tuval-sar (A4 cevresi) + .ed-gd-zoom/zbtn/zval/zsira/zsep acik tema override (zoom cubugu aydinlik). U: _selBtn tek secili oge yoksa .ed-gd-konum-btn display:none + _konumPanelAc(false) (panel kapat). + [KONUM BUTON SOLA + IKON] Q: .ed-gd-konum-btn sag gruptan SOL araclarin sonuna (stil-sag arasi). R: panel Katman+Hizala butonlarina SVG ikon (chevron / bar+kutu), .ed-gd-konum-g2 button flex ikon+span. + [KONUMLANDIR M-a] cizim+gorsel editor tek secili oge icin panel (.ed-gd-konum, toolbar .ed-gd-konum-btn ac/kapa): Katman (_katman objs z-sira), Sayfaya hizala (_hizala ust/alt/sol/sag/orta-h/orta-v, _ckMargin alani + sayfa merkezi), Gelismis W/H (_konumUygulaWH + oran kilidi) / X/Y (_konumUygulaXY) / Donme (_konumUygulaAci). _objShift/_objScale tum tipler; objKutu sol-ust + _aciG; _selBtn gunceller. + [MERKEZ KILAVUZU] M-b: cizim/gorsel editor oge surukle -> grup merkezi sayfa merkezine yakin (6px/scale) -> tam ortaya snap + x/y kilavuz cizgisi (_snapX/_snapY, ciz() cizer, drag.gbx0/gby0 baslangic merkez, tasi pu temizler). + [KLAVYE NAV + BOLUM SIRA + TOOLTIP SADE] L: tam ekran sayfa disi iken sol/sag ok onceki/sonraki (section document keydown -> _tamGit [ae editable degil + overlay yok]; cizim ov keydown -> _ckGecis [_ckPager + secili yok, uctan pasif]). N: bolum tam ekran sag altta #ed-tam-sira (ci+1/toplam, _tamEkranUygula gunceller). O: cizim nav ok tooltip Onceki/Sonraki (sonraki/onceki tip bilinemez). + [CIZIM SIRA] cizim editoru sag-alt zoom bolumunde yatay saginda anlik SIRA NO = ana editor sira numarasi: _ckIdx+1 / _ckLen (.ed-gd-zsira, yalniz _ckPager); gezinmede overlay rebuild -> otomatik guncellenir. + [KENAR SONMESIN + CIZIM TAM-BTN YOK] I: kenar oklari/ekleme yiginlari tiklama/render sonrasi sonmuyor -> XE._mx/_my global son-fare izleyici (document mousemove) + section m.__tamReveal (_tamEkranUygula sonu) + cizim _okKenar rAF ile yeniden belirt (fare kenardaysa yanik kalir). J: ana editorde cizim kartinda .ed-tam-btn RENDER EDILMEZ (_ckKart kosul, Duzenle zaten acar), yalniz bolum kartinda. + [CIZIM KENAR = SECTION] cizim editoru kenar ekleme = bolum full-screen gibi iki buton (.ed-tek-ekle .ekb mavi/.ekc yesil, CSS .ed-gd-ov kapsar); _ckEkleBolum: _ckCommit + await _bolumEkle(link) -> ov.ckOut+pointer-none -> _tamEkranAc section FS (cizim overlay altinda) -> cift-rAF kapat (flash yok, ana editore ATMAZ); cizim=_ckGecis(add/addBefore) pager; oklar nav-only (uc kenarda .yok, stack gosterilir); _ckEkleMenu kaldirildi. + [TAM EKRAN F-G-H + LINK ODAK] F: tam ekran bolum silinince komsu cizimse CIZIM EDITORU acilir (_tamEkranUygula _fpp=cizimKagidi kontrolu -> ed-tek-oge kaldir + _cizimKagidiAc; eskiden metin serit+cizim karti yanlis gorunuyordu). G: Bolum ekle odakta kalir (_tamEkle bolum: await XE._bolumEkle(link doner) -> _tamEkranAc(yeni); ana editore atmaz). H: Cizim ekle flash yok (_cizimKagidiEkle + XE._ckEski ortusme -> _cizimKagidiAc). LINK ODAK: XE._tamLink (index degil) -> _tamEkranAc/sil ayarlar, fresh/kapat temizler, _tamEkranUygula linkten index cozer (kaymaya dayanikli). + [TAM EKRAN A-E] (A) kart genisligi cap kalkti = ANA EDITOR genisligi (.ed-tek max-width yok). (B) Kaydet SOLUK: _tamKaydetGuncelle(XE._dirty -> #ed-tam-kaydet .ed-gd-soluk) _geriBtnGuncelle/_tamEkranUygula/_ovSet'ten. (C) kenar MENUSUZ ekle: .ed-tek-ekle-sol/sag (Bolum .ekb mavi / Cizim .ekc yesil, ana editor renkleri) -> _tamEkle(taraf,tip) tek tik; oklar .ed-tek-ok yalniz gezinme (_tamEkranUygula solEk/sagEk ile .yok gecer). (D) #editorModal.ed-tek-oge .ed-root>.ed-line gizli. (E) cizim<->bolum gecis titreme ORTUSME: bolum->cizim XE._ckEski={kapat:_tamEkranKapat} stash -> _cizimKagidiAc onload cift-rAF kaldirir (odak hemen kapanmaz); cizim->bolum _ckGecis bolum dali ov.ckOut+pointer-none -> _tamEkranAc (overlay altinda) -> cift-rAF kapat. + [TAM EKRAN SAG UST = CIZIM] sag ust = #ed-tam-sag (cizim .ed-gd-sag birebir): Geri(ed-tam-geri)/Ileri(ed-tam-ileri)/Sil(ed-tam-sil) mini + Vazgec(ed-gd-vaz gri X)/Kaydet(ed-gd-kaydet mavi disket) ico. Geri=XE.geriAl, Ileri=XE.ileriAl (odak korunur; _geriBtnGuncelle ed-tam-geri/ileri disabled senkron), Sil=XE._sil(XE._tamBi), Vazgec/Kaydet=XE._tamEkranKapat; serit padding-right 232. + [TAM EKRAN BOLUM = CIZIM FORMATI] bolum tam ekran = cizim editoru kabugu: #editorModal.ed-tek-oge .modal-header gizli + .ed-card.ed-tek .ed-kart-ust gizli + sag-ust cikis X (#ed-tam-cik, _tamOkKur icinde olusturulur, XE._tamEkranKapat cagirir); ust serit metne gore. + [TAM EKRAN BIRLESIK ASAMA2-3] XE._ogeListe (tum birimler sirali + cizim mi). (2a) Odak oklari _tamOkKur/_tamGit: birlesik listede prev/next -> _tamEkranAc dagitir (cizim->editor+odaktan cik, bolum->odak). (2b) _cizimKagidiAc _idx/_L = _ogeListe; _ckGit prev/next cizim komsuyu acar; _ckHedef(tur) komsu tipini verir; _ckGecis BOLUM hedefinde kapat+_tamEkranAc (ortusme yok), cizimde eski ortusme. (3) XE._ekleMenuAc(x,y,{bolum,cizim}) govde-fixed popup z-6300; odakta _tamEkleMenu + cizimde _ckEkleMenu uc '+'lerden acilir (afterUid: once=onceki uid veya '', sonra=guncel uid); bolum=XE._bolumEkle(afterUid), cizim=_cizimKagidiEkleVeAc/_ckGecis(add/addBefore). Uc oklari '+' (ekle sinifi) olur, ortadakiler prev/next oku. + [TAM EKRAN OGE ASAMA1] Bolum kartinda .ed-tam-btn (ikon; .ed-kart-ust'te sira<->Sil arasi). XE._tamEkranAc(bi): cizim parcali oge -> _cizimKagidiAc; normal bolum -> TEK-OGE odak (#editorModal.ed-tek-oge; .ed-root>.ed-card gizli, odakli .ed-card.ed-tek ortalı gorunur; ekleme zonlari/platform basligi gizli). _tamEkranUygula _ciz SONRASI odagi geri uygular (XE._tamBi stabil). _tamEkranKapat: toggle (ayni butona bas) + Esc (cizim overlay yoksa). Bayrak x_tam_ekran=0 -> html.x-tamekran-kapali buton gizler. fresh acilis + XE.kapat _tamBi reset. Mevcut serit + contenteditable AYNEN kullanilir (ayni veri). Birlesik gezinme (bolum+cizim) + kenar +Bolum/+Cizim = ASAMA 2-3. + [GOZ KIRPMA 2] (1) XE.ac: m.classList.add('active') TAZE acilista ERTELENDI -> _ciz (icerik render) SONRASI + catch dalinda gosterilir. Boylece Editorde Duzenle'de modal once beyaz/Yukleniyor gosterip sonra icerik basmiyor (goz kirpma yok); icerikle birlikte tek seferde acilir. Yenileme (fresh degil) modali zaten acik, dokunulmaz. (2) Sag-tik menusunde boyut dropdownu acinca rt-menu KAPANIYORDU. KOK NEDEN (stack+window.event teshisi): rt-panel click handler = icindeki herhangi bir <button> tiklaninca setTimeout(_sagTikKapat,0); combo ▾ chevron bir <button> oldugundan chevron click menuyu async kapatiyordu. FIX: o handler'a !e.target.closest('.ed-szc') (chevron=dropdown tetigi, kapatma yok). YAN fixler: _sagTikKur scroll-close + combo scroll-close e.target .ed-szc-pop ise MUAF (popup liste kaydirma/scrollIntoView rt+popup'i kapatmasin); _ac scrollIntoView -> pop.scrollTop (yalniz popup); .ed-szc-pop rt mousedown/mouseup muafiyeti (preset secimi = gövde-popup, rt disi click sayilmasin). Boylece: chevron ac + liste kaydir + preset sec -> rt-menu acik kalir. + [RAPOR BOYUT DROPDOWN] Rapor editoru toolbar (data-t=size) + sag-tik rt-size BOYUT inputlari .ed-szc combo'ya sarildi: input + .ed-szc-dd (U+25BE chevron) -> body'ye fixed .ed-szc-pop preset boyut listesi [8..72]; secim input.value set + input/change dispatch (mevcut data-t / .rt-size handlerlari aynen calisir); KLAVYE ile yazma korundu (type=number spinner CSS gizli). Tek document-level delegated mousedown handler + Esc/scroll/resize kapatir. + [CIZIM SAYFA GECIS ORTUSMESI] Sayfa gecis GOZ KIRPMASI cozuldu: OPAK ORTU (arada bos kare kaliyordu) yerine ORTUSME. _gecisBaslat(): eski overlay'i KAPATMA -> ov.style.pointerEvents=none + XE._ckEski={kapat,ov,t} stash; yeni overlay _gdKur ile DOM'da SONRA + z-5000 OPAK (box %100 doldurur) -> eskinin USTUNE biner; _cizimKagidiAc onload CIFT-rAF ile XE._ckEski.kapat() (eski overlay'i kaldirir). Boylece arac cubugu HIC kaybolmaz, sadece canvas icerigi degisir -> goz kirpma yok. _ckGecis + sayfa-sil(ckLen>1) + ekle ayni yol; son/tek sayfa sil = gercek kapat (komsu yok). 6sn guvenlik timeout (hata). overlay id=ed-gd-ov cift olur ama tek tuketen getElementById guard=editor-acik dogru kalir. .ed-gd-gecis-ortu KALDIRILDI. + [CIZIM EDITOR: ORTALA<100 / GECIS ORTUSU / SAYFA SIL] (1) olcekle: cv.style.margin = (_cz && zoom<1) ? auto (TAM ORTALA, %100 alti) : 0 auto auto auto (UST-hiza, fit/buyutme). (2) _gecisOrtuEkle(): .ed-gd-gecis-ortu OPAK div (editor box bg, fixed inset 0, z-4999), _ckGecis + sayfa-sil (ckLen>1) oncesi eklenir, _cizimKagidiAc onload CIFT-rAF kaldirir -> sayfa gecisi/ekle/sil FLASSIZ (ana editor artik gorunmuyor). (3) Sil butonu (.ed-gd-sil): secili yok + _ckPager -> SAYFA sil (_ckSil: komsu link sakla -> XE._sil(curBi) [kart Sil ile ayni havuz-API yolu] -> komsu sayfayi ac, son/tek->kapali); secili -> oge sil (eski). _selBtn tooltip (Secili sil/Sayfa sil) + enabled durumu (pager'da hep aktif); init'te _selBtn cagrisi eklendi. Dolu sayfa silmede confirm. + [CIZIM PAGER ILK SAYFA SOL + / OK ORTA-BANT / A4 UST-HIZA] (1) ilk cizim sayfasinda sol ok artik YESIL + = basa yeni cizim kagidi ekle+ac (addBefore: guncel cizimin HEMEN onune; XE._cizimKagidiEkle/_cizimKagidiEkleVeAc explicitIdx parametresi aldi, _ckGit addBefore dali guncelin cit.index-1 havuz konumunu veriyor; en bastaysa 0=en bas). (2) gezinme oklari _okKenar: dikey MERKEZ-BANT (Math.abs(my-h/2) < h*0.32) + eski kenar-yakinligi -> sag-ust Kaydet / sag-alt zoom butonlari uzerinde gizli (mouse A4 ustunde olsa da yalniz dikey ortadayken belirir). (3) A4 canvas .ed-gd-tuval margin:auto -> margin:0 auto auto auto (UST-hiza) + tuval-sar padding 10->4 + fitScale -22->-10: yatay A4 kisa sayfada ust bosluk ~0, artan bosluk ALTA toplanir, tasan canvasta ust artik kirpilmaz (eski margin:auto ust-kirpma bug'i da duzeldi). + [CIZIM ZOOM KADEME] +/- butonlari artik SABIT kademelere oturur (eski surekli x1.25 degil): _ZOOM_KADEME=[0.5,0.67,0.75,1,1.25,1.5,2,3,4] (%50-400); + bir ust / - bir alt durak. %100 (zoom=1) GARANTI durak -> wheel degerinden bile +/- ile 100'e oturur. (wheel yine surekli.) + [CIZIM A4 RESPONSIVE/SCROLL FIX] fitScale tuval-sar padding'ini (10*2=20) SAYMIYORDU -> canvas clientWidth-4 boyutlanip ~16px tasiyor, gereksiz scroll. FIX -4 -> -22 (padding+tampon): contain (varsayilan, min(gen,yuk)) artik gercekten sigar; dikey+yatay A4 her cihaz/ekran boyutuna gore sigar, scroll yok (dogrulama: dikey 390x552 + yatay 390x276, scrollWidth=clientWidth). + [CIZIM PAGER OK TARZI] gezinme oklari: (1) YALNIZ fare sag/sol KENARA gelince belirir (A4/orta uzerinde gizli) -> JS mousemove kenar-yakinligi (.gorunur); eski CSS .ed-gd-box:hover tum kutuyu kapsiyordu. (2) YUVARLAK degil -> KENAR SEKMESI tarzi (dikey yuvarlak-dikdortgen, kenara yasli: sol border-radius 0 13 13 0 / sag 13 0 0 13). Mavi/yesil korundu. + [CIZIM PAGER] cizim editoru cok-sayfa gezgini: GIZLI sol/sag oklar (fare editore gelince belirir); sol=onceki (ilk sayfada gizli), sag=sonraki, SON sayfada sag=yesil '+' (yeni cizim kagidi ekle+ac). Gezinirken mevcut sayfa parcaya COMMIT edilir (degisiklik kaybolmaz). Kaydet=tum degisiklikleri kaydedip KAPATIR; kaydedilecek degisiklik yoksa Kaydet SOLUK (_ckDirty, itUndo set eder). XE._ckListe (rapordaki tum cizimler sirali), _cizimKagidiAc ckPager+ckGit, _cizimKagidiEkleVeAc. Navigasyon close+reopen (hafif flas). + [METIN TOGGLE DRIFT FIX] yatay-dikey git-gel'de metin KADEMELI kayiyordu: metin merkez-donusunde geri-koyma yaziKutuSrc (padding'li) yk.w/2 kullaniyordu -> her toggle -pX/-pY birikti. FIX: metin METRIGI (yaziMetrikPx, padding'siz) ile merkez+geri-koyma -> gidis-donus BIREBIR (birim test 5 tur drift=0). + [DONDURME YON DUZELTME] yatayda metin/gorsel frame donusu TERS yondeydi: toggle KONUMLARI CCW (ust->sol kullanici mantigi) ama glyph +90 CW donuyordu -> icerik sayfayla TERS. FIX: _frameAci +90 -> -90 (CCW; glyph artik konumlarla ayni yonde). Metin toggle konumu da MERKEZDEN doner (yaziKutuSrc merkez). NOT: Word/PDF cikti frame yonu (eski CW) EDITORLE artik ters -> cikti hizalamasi kullanici dogrulamasiyla ayrica yapilacak. + [DONDURME ROTUSLARI] (1) YATAYDA metin+gorsel editorde de 90 DONER: _frameAci (yatay+yazi/gorsel=90), _aciG=serbest+frame; render/hit-test/resize/tutamac _aciG ile; tutamac SERBEST aci set eder (gosterim-frame). Cikti rot=true ile eslesir (degismez). (2) Dondurme tutamaci DONUSUM IKONLU: beyaz daire + mavi cift dairesel ok. (3) Donerken tutamac yaninda DERECE gostergesi (yuvarlak etiket, _aciG). + [CIZIM SERBEST DONDURME] Canva gibi acili dondurme: sekil/metin/gorsel/kalem SEC -> alt-orta tutamac, surukle dondur (1 derece hassas, Shift=15 snap); o.aci; dondurulmus hit-test+resize YEREL cerceve (karsi tutamac sabit); dondurme tutamaci cizgiyle bagli daire. Toggle acyi da +-90 dondurur (metin/gorsel dahil her sey sayfayla doner; w/h-swap yalniz aci=0 icin -> eski cikti korunur). Cikti: Word DrawingML rot=aci*60000 (frame 90 + serbest aci); PDF dondurulmus raster (landscape per-prim aci + portre-serbest-dondurulmus duz raster, pdfmake prim doduremez). Bayrak x_ck_dondur. + [EDITOR ARAC CUBUK IKON-ONLY] cizim/gorsel editor ust seridinde Gorsel+Cizgili+Sil+Vazgec+Kaydet butonlari IKON-ONLY (metin kaldirildi, title tooltip): Gorsel=resim, Cizgili=cizgi-ikon, Sil=cop, Vazgec=X, Kaydet=disket; ed-gd-ico kare btn CSS. + [CIZIM YATAY TOGGLE YON+KAYIPSIZ] cizim kagidi dikey<->yatay: Dikey->Yatay 90 CCW/saat-tersi (ust->sol, alt->sag, sag->ust, sol->alt = kullanici mantigi), Yatay->Dikey 90 CW (sol->ust). toggle ccw=!_yatay. Gidis-donus D->Y->D BIREBIR kayipsiz (CCW+CW=kimlik). _dondurObjs90(arr,W,H,ccw). cikti/kaydet etkilenmez. + [CTRL+TIK LINK] rapor editoru Ctrl/Cmd+tik link acar (.ed-link-edit metni + .ed-metin <a> href; x_ctrl_link). + [DUZENLE KALEM SAGA] tum edit-kalem ikonlari saga (mirror); cizme-kalemi sola. + [GORSEL EDITOR UST SERIT] gorsel duzenleyici ust seridi cizim ile birebir: font dropdown + boyut dropdown her iki modda (gorselde _ckPtPx=1, _yzSel=en-yakin); Cizgili/Gorsel-ekle gorselde YOK (cizim-kagidi ozel), kirp SADECE gorsel. + cizim-gomulu gorsele TEK-TIK -> ust serit Duzenle (kalem) butonu (_selBtn gosterir) + cift-tik (_ckGorselDuzenle). Bayrak x_gorsel_duzenle. (7w korunur)";
  /* ============================================================================
     [PDF METİN MOTORU — Faz 2] window.XPdfMetin
     /pdfeditor'daki font-korumalı metin motorunun DOM'suz / durumsuz (S'siz) portu.
     Birleşik editörde (çizim kağıdı + PDF sayfası) "Metin Düzenle" aracı bunu kullanır.
       sess = XPdfMetin.analiz(pdfPage, scale)  -> {txt, grp, fontCov, charRef, _memo}
              (koordinatlar EDITOR-UZAYINDA: scale=cbW/pageWpt -> cbW×cbH px)
       XPdfMetin.boxRenkOrnekle(canvas, box)    -> {bg,fg}  (canvas AYNI scale'de render)
       XPdfMetin.embedStack(sess, lname, cf)    -> önizleme font-stack
       XPdfMetin.metinGorselUret(sess, lname, txt, fsPt, renk, fbCss, cf)       -> {url,wpt,hpt,ascpt}
       XPdfMetin.metinParGorselUret(sess, lname, txt, fsPt, renk, fbCss, colWpt, lineHpt, cf)
     Not: /pdfeditor kopyası (PDFEDITOR_PAGE) Faz 2.5'te tümüyle silinecek; çatışma yok. */
  window.XPdfMetin = (function(){
    function fontKeyOf(s){ s=(s||"").toLowerCase();
      var bold=/bold|black|heavy|semibold|demibold|700|800|900/.test(s), ital=/italic|oblique/.test(s);
      var base=(/times|serif|roman|georgia|minion|garamond|plantin|antiqua|cambria/.test(s)&&!/sans/.test(s))?"serif":(/courier|mono|consol|typewriter/.test(s)?"mono":"sans");
      if(base==="mono") return bold?"mono-b":"mono";
      return base+(bold&&ital?"-bi":(bold?"-b":(ital?"-i":"")));
    }
    function hx2(r,g,b){ return "#"+[r,g,b].map(function(v){ v=Math.max(0,Math.min(255,Math.round(v))); return ("0"+v.toString(16)).slice(-2); }).join(""); }
    // Kutu bölgesinden arka plan (en sık renk) + ön plan (en zıt metin) örnekle. canvas = sayfanın box ile AYNI
    // koordinat-uzayında (cbW×cbH) render edilmiş hali; box.x/y/w/h o uzayda -> doğrudan piksel örnekle.
    function boxRenkOrnekle(cv,box,cbW){
      try{ if(!cv||!cv.width) return {bg:"#ffffff",fg:"#111111",uniform:true};
        var cx2=cv.getContext("2d");
        var sc=cv.width/(cbW||cv.width);   // box cbW uzayında; cv aynı uzayda render ise sc≈1 (farklı çözünürlükte esneklik)
        var x0=Math.max(0,Math.floor(box.x*sc)), y0=Math.max(0,Math.floor(box.y*sc));
        var w0=Math.min(cv.width-x0,Math.ceil(box.w*sc)), h0=Math.min(cv.height-y0,Math.ceil(box.h*sc)); if(w0<1||h0<1) return {bg:"#ffffff",fg:"#111111",uniform:true};
        var dIn=cx2.getImageData(x0,y0,w0,h0).data, i, q;
        // [KENAR-HALKA bg] Arka plan rengini kutunun METİN-DIŞI çevre şeridinden (üst/alt/sol/sağ) örnekle ->
        // büyük/kalın harf bg'yi kirletmesin. Eski: iç en-sık renk -> başlıkta beyaz harf baskın çıkıp band beyaz/gri oluyordu.
        // Bayrak x_pdf_md_kenar_ornek=0 -> eski (iç) örnekleme.
        var kenar=true; try{ kenar=(localStorage.getItem('x_pdf_md_kenar_ornek')!=='0'); }catch(_){}
        var ringPx=[];
        if(kenar){ var pad=Math.max(2,Math.round(h0*0.45));
          var regs=[[x0,y0-pad,w0,pad],[x0,y0+h0,w0,pad],[x0-pad,y0,pad,h0],[x0+w0,y0,pad,h0]];
          for(var ri=0;ri<regs.length;ri++){ var rx=Math.max(0,regs[ri][0]), ry=Math.max(0,regs[ri][1]); var rw=Math.min(cv.width-rx,regs[ri][2]), rh=Math.min(cv.height-ry,regs[ri][3]); if(rw<1||rh<1) continue; var dr=cx2.getImageData(rx,ry,rw,rh).data; for(var k=0;k<dr.length;k+=4){ if(dr[k+3]<128) continue; ringPx.push(dr[k],dr[k+1],dr[k+2]); } } }
        var innerFlat=[]; for(i=0;i<dIn.length;i+=4){ if(dIn[i+3]<128) continue; innerFlat.push(dIn[i],dIn[i+1],dIn[i+2]); }
        var useRing=(kenar && ringPx.length>=12), bgSrc=useRing?ringPx:innerFlat; if(!bgSrc.length) return {bg:"#ffffff",fg:"#111111",uniform:true};
        var cnt={},bestK=-1,bestN=0;
        for(i=0;i<bgSrc.length;i+=3){ q=((bgSrc[i]>>4)<<8)|((bgSrc[i+1]>>4)<<4)|(bgSrc[i+2]>>4); cnt[q]=(cnt[q]||0)+1; if(cnt[q]>bestN){ bestN=cnt[q]; bestK=q; } }
        var sr=0,sg=0,sb=0,sn=0; for(i=0;i<bgSrc.length;i+=3){ q=((bgSrc[i]>>4)<<8)|((bgSrc[i+1]>>4)<<4)|(bgSrc[i+2]>>4); if(q===bestK){ sr+=bgSrc[i]; sg+=bgSrc[i+1]; sb+=bgSrc[i+2]; sn++; } }
        var br=sr/sn, bgg=sg/sn, bb=sb/sn, bgLum=0.299*br+0.587*bgg+0.114*bb;
        // uniform? YALNIZ halka ölçüldüğünde güvenilir (iç kutuda metin varyansı yanıltır). Yüksek luma std -> gradient/görsel zemin.
        var uniform=true; if(useRing){ var vr=0,vn=0; for(i=0;i<bgSrc.length;i+=3){ var dl=(0.299*bgSrc[i]+0.587*bgSrc[i+1]+0.114*bgSrc[i+2])-bgLum; vr+=dl*dl; vn++; } uniform=((vn?Math.sqrt(vr/vn):0)<18); }
        // fg (metin) = kutu İÇİNDEN en zıt renk
        var fr=br,fg2=bgg,fb2=bb, bestD=-1; for(i=0;i<dIn.length;i+=4){ if(dIn[i+3]<128) continue; var L=0.299*dIn[i]+0.587*dIn[i+1]+0.114*dIn[i+2]; var dd=Math.abs(L-bgLum); if(dd>bestD){ bestD=dd; fr=dIn[i]; fg2=dIn[i+1]; fb2=dIn[i+2]; } }
        if(bestD<24){ fr=(bgLum>128)?17:238; fg2=fr; fb2=fr; }
        return { bg:hx2(br,bgg,bb), fg:hx2(fr,fg2,fb2), uniform:uniform };
      }catch(e){ return {bg:"#ffffff",fg:"#111111",uniform:true}; }
    }
    function glyphImza(fam,ch){ try{ var c=document.createElement("canvas"); c.width=52; c.height=52; var x=c.getContext("2d"); x.font='32px "'+fam+'",monospace'; var w=x.measureText(ch).width; x.textBaseline="alphabetic"; x.fillStyle="#000"; x.fillText(ch,4,40); var d=x.getImageData(0,0,52,52).data, n=0; for(var i=3;i<d.length;i+=4) if(d[i]>16) n++; return {w:w,n:n}; }catch(e){ return {w:-1,n:-1}; } }
    function glyphEsit(a,b,ch){ var A=glyphImza(a,ch), B=glyphImza(b,ch); return A.n>0 && Math.abs(A.w-B.w)<1.0 && Math.abs(A.n-B.n)<=Math.max(3,B.n*0.1); }
    function fontKapsar(sess,lname,ch){
      if(ch===" "||ch==="\t"||ch==="\n") return true; if(!lname) return false;
      var cs=sess.fontCov&&sess.fontCov[lname]; if(cs&&cs[ch]) return true;
      var ref=sess.charRef&&sess.charRef[ch]; if(!ref||ref===lname) return false;
      var key=lname+"|"+ch; if(sess._memo[key]!=null) return sess._memo[key];
      var ok=glyphEsit(lname,ref,ch); sess._memo[key]=ok; return ok;
    }
    function karFontu(sess,lname,ch,fbCss,cf){ if(lname&&fontKapsar(sess,lname,ch)) return '"'+lname+'",'+fbCss; if(cf&&cf[ch]&&cf[ch]!==lname) return '"'+cf[ch]+'",'+fbCss; var ref=sess.charRef&&sess.charRef[ch]; if(ref&&ref!==lname) return '"'+ref+'",'+fbCss; return fbCss; }
    function embedStack(sess,primary,cf){ var out=[], seen={}; if(primary){ out.push('"'+primary+'"'); seen[primary]=1; } if(cf) for(var c0 in cf){ var cfl=cf[c0]; if(cfl&&!seen[cfl]){ out.push('"'+cfl+'"'); seen[cfl]=1; } } if(sess.fontCov) for(var k in sess.fontCov){ if(!seen[k]){ out.push('"'+k+'"'); seen[k]=1; } } return out.join(","); }
    function metinGorselUret(sess,lname,txt,fsPt,renk,fbCss,cf,wf){
      return new Promise(function(res){
        var dpr=3, fsPx=Math.max(4,fsPt*dpr); fbCss=fbCss||"Arial,Helvetica,sans-serif";
        var wfc=wf?((wf.italic?'italic ':'')+(wf.weight||400)+' '):'';   // [WEB FONT] PDF ailesi self-host web fontla eşleşti -> TÜM karakterler TAM web font (subset+Arial karışımı yok)
        function fontFor(ch){ return wf ? (wfc+fsPx+'px "'+wf.family+'",'+fbCss) : (fsPx+'px '+karFontu(sess,lname,ch,fbCss,cf)); }
        function ciz(){ try{
          var mc=document.createElement("canvas"), cx=mc.getContext("2d");
          var chs=Array.from(txt), asc=fsPx*0.8, desc=fsPx*0.3, total=0, i, m;
          for(i=0;i<chs.length;i++){ cx.font=fontFor(chs[i]); m=cx.measureText(chs[i]); total+=m.width; if(m.actualBoundingBoxAscent>asc) asc=m.actualBoundingBoxAscent; if(m.actualBoundingBoxDescent>desc) desc=m.actualBoundingBoxDescent; }
          var w=Math.ceil(total)+6, h=Math.ceil(asc+desc)+6; if(w<3||h<3){ res(null); return; }
          mc.width=w; mc.height=h; cx.fillStyle=renk||"#111"; cx.textBaseline="alphabetic";
          var x=3; for(i=0;i<chs.length;i++){ cx.font=fontFor(chs[i]); cx.fillText(chs[i],x,3+asc); x+=cx.measureText(chs[i]).width; }
          res({url:mc.toDataURL("image/png"), wpt:w/dpr, hpt:h/dpr, ascpt:(asc+3)/dpr});
        }catch(e){ res(null); } }
        try{ if(wf&&document.fonts&&document.fonts.load){ document.fonts.load(wfc+fsPx+'px "'+wf.family+'"', txt).then(ciz,ciz); } else if(lname&&document.fonts&&document.fonts.load){ document.fonts.load(fsPx+'px "'+lname+'"').then(ciz,ciz); } else ciz(); }catch(e){ ciz(); }
      });
    }
    function metinParGorselUret(sess,lname,txt,fsPt,renk,fbCss,colWpt,lineHpt,cf,wf){
      return new Promise(function(res){
        var dpr=3, fsPx=Math.max(4,fsPt*dpr), colW=Math.max(20,colWpt*dpr), lineH=(lineHpt>0?lineHpt:fsPt*1.3)*dpr; fbCss=fbCss||"Arial,Helvetica,sans-serif";
        var wfc=wf?((wf.italic?'italic ':'')+(wf.weight||400)+' '):'';   // [WEB FONT] bkz metinGorselUret
        function fontFor(ch){ return wf ? (wfc+fsPx+'px "'+wf.family+'",'+fbCss) : (fsPx+'px '+karFontu(sess,lname,ch,fbCss,cf)); }
        function genis(cx,s){ var t=0; for(var i=0;i<s.length;i++){ cx.font=fontFor(s[i]); t+=cx.measureText(s[i]).width; } return t; }
        function ciz(){ try{
          var mc=document.createElement("canvas"), cx=mc.getContext("2d");
          var words=txt.split(/\s+/).filter(Boolean), lines=[], cur="";
          for(var wi=0;wi<words.length;wi++){ var w=words[wi], trial=cur?cur+" "+w:w; if(cur && genis(cx,trial)>colW){ lines.push(cur); cur=w; } else cur=trial; }
          if(cur) lines.push(cur);
          if(!lines.length){ res(null); return; }
          var asc=fsPx*0.8, desc=fsPx*0.3, maxw=0, i2;
          for(i2=0;i2<lines.length;i2++){ var lw=genis(cx,lines[i2]); if(lw>maxw) maxw=lw; }
          var W=Math.ceil(Math.max(maxw,colW))+6, H=Math.ceil((lines.length-1)*lineH+asc+desc)+6;
          mc.width=W; mc.height=H; cx.fillStyle=renk||"#111"; cx.textBaseline="alphabetic";
          for(i2=0;i2<lines.length;i2++){ var x=3, y=3+asc+i2*lineH, s=lines[i2]; for(var ci=0;ci<s.length;ci++){ cx.font=fontFor(s[ci]); cx.fillText(s[ci],x,y); x+=cx.measureText(s[ci]).width; } }
          res({url:mc.toDataURL("image/png"), wpt:W/dpr, hpt:H/dpr, ascpt:(asc+3)/dpr});
        }catch(e){ res(null); } }
        try{ if(wf&&document.fonts&&document.fonts.load){ document.fonts.load(wfc+fsPx+'px "'+wf.family+'"', txt).then(ciz,ciz); } else if(lname&&document.fonts&&document.fonts.load){ document.fonts.load(fsPx+'px "'+lname+'"').then(ciz,ciz); } else ciz(); }catch(e){ ciz(); }
      });
    }
    // [PDF GÖRSEL] getOperatorList + CTM (save/restore/transform/form XObject) takibiyle sayfadaki gömülü görsellerin bbox'u -> editör-px (vp.transform). paintImageXObject/Jpeg/Inline.
    function _gorselBul(opList, vp){ var imgs=[]; try{
        var OPS=window.pdfjsLib.OPS, U=window.pdfjsLib.Util; if(!OPS||!opList||!opList.fnArray) return imgs;
        var ctm=[1,0,0,1,0,0], st=[];
        for(var i=0;i<opList.fnArray.length;i++){ var fn=opList.fnArray[i], a=opList.argsArray[i];
          if(fn===OPS.save){ st.push(ctm.slice()); }
          else if(fn===OPS.restore){ ctm=st.pop()||[1,0,0,1,0,0]; }
          else if(fn===OPS.transform){ ctm=U.transform(ctm, a); }
          else if(fn===OPS.paintFormXObjectBegin){ st.push(ctm.slice()); if(a&&a[0]) ctm=U.transform(ctm, a[0]); }
          else if(fn===OPS.paintFormXObjectEnd){ ctm=st.pop()||[1,0,0,1,0,0]; }
          else if(fn===OPS.paintImageXObject || fn===OPS.paintJpegXObject || fn===OPS.paintInlineImage){
            var fl=U.transform(vp.transform, ctm);
            var p0=U.applyTransform([0,0],fl), p1=U.applyTransform([1,0],fl), p2=U.applyTransform([1,1],fl), p3=U.applyTransform([0,1],fl);
            var xs=[p0[0],p1[0],p2[0],p3[0]], ys=[p0[1],p1[1],p2[1],p3[1]];
            var bx=Math.min(xs[0],xs[1],xs[2],xs[3]), by=Math.min(ys[0],ys[1],ys[2],ys[3]);
            var bw=Math.max(xs[0],xs[1],xs[2],xs[3])-bx, bh=Math.max(ys[0],ys[1],ys[2],ys[3])-by;
            if(bw>=16 && bh>=16) imgs.push({x:bx, y:by, w:bw, h:bh});
          }
        }
      }catch(_){} return imgs; }
    // pdf.js sayfasının metin + görsel katmanını çöz -> {txt, grp, fontCov, charRef, imgs}. Koordinatlar scale ile çarpılı (cbW×cbH px).
    function analiz(page, scale){
      var vp=page.getViewport({scale:scale});
      return Promise.all([page.getTextContent(), page.getOperatorList().catch(function(){ return null; })]).then(function(res){
        var tc=res[0], opList=res[1], stil=tc.styles||{}, raw=[], fontCov={}, charRef={};
        var _bosOn=true; try{ _bosOn=(localStorage.getItem('x_md_bosluk')!=='0'); }catch(_){}   // [PDF METİN BOŞLUK] PDF'teki GERÇEK boşluk karakterlerini koru (ör. "Fon Tartışması"); eskiden !trim() ile atılıp kayboluyordu -> prefill "FonTartışması"
        for(var i=0;i<tc.items.length;i++){ var it=tc.items[i]; if(!it.str) continue;
          var _ws=!it.str.trim();   // boşluk-only item
          if(_ws && (!_bosOn || it.str.indexOf(' ')<0)) continue;   // bayrak kapalı VEYA gerçek boşluk değil (tab/newline) -> eski: at
          var tm=window.pdfjsLib.Util.transform(vp.transform,it.transform);
          var fs=Math.hypot(tm[2],tm[3])||(it.height*scale)||10; if(fs<1) fs=10;
          var x=tm[4], yTop=tm[5]-fs, w=it.width*scale; if(!(w>1)) w=it.str.length*fs*0.5;
          if(_ws){ raw.push({str:' ',x:x,y:yTop,w:w,h:fs*1.2,fs:fs,_ws:true}); continue; }   // boşluğu işaretle: kendi grubunu AÇMAZ, merge'de aktif satıra eklenir
          var realName="", lname=""; try{ if(page.commonObjs&&page.commonObjs.has&&page.commonObjs.has(it.fontName)){ var fo=page.commonObjs.get(it.fontName); realName=(fo&&fo.name)||""; lname=(fo&&fo.loadedName)||""; } }catch(_){}
          var fam=(stil[it.fontName]&&stil[it.fontName].fontFamily)||"";
          if(lname){ var cs=fontCov[lname]||(fontCov[lname]={}); for(var ck=0;ck<it.str.length;ck++){ var ch0=it.str[ck]; cs[ch0]=1; if(charRef[ch0]==null) charRef[ch0]=lname; } }
          raw.push({str:it.str,x:x,y:yTop,w:w,h:fs*1.2,fs:fs,font:fontKeyOf(realName+" "+fam),lname:lname,rname:(realName||fam||"")});
        }
        raw.sort(function(a,b){ var dy=a.y-b.y; return (Math.abs(dy)>Math.min(a.fs,b.fs)*0.45)?dy:(a.x-b.x); });
        var mg=[];
        for(var m=0;m<raw.length;m++){ var c=raw[m], l=mg[mg.length-1];
          if(c._ws){ if(l && Math.abs(l.y-c.y)<c.fs*0.45 && c.x>=l.x-1 && (c.x-(l.x+l.w))<c.fs*2.2){ if(!/\s$/.test(l.str)) l.str+=" "; l.w=Math.max(l.x+l.w,c.x+c.w)-l.x; } continue; }   // [BOŞLUK] gerçek boşluk karakteri: aktif satıra ekle, yeni grup/line AÇMA (başka satır/uzaksa at)
          if(l && Math.abs(l.fs-c.fs)<1.6 && Math.abs(l.y-c.y)<c.fs*0.45 && c.x>=l.x-1 && (c.x-(l.x+l.w))<c.fs*2.2){   // [YASLAMA] aynı satır kelime birleştirme eşiği 0.9->2.2 fs: iki yana yaslı (justified) geniş boşluklu kelimeler de tek satırda birleşsin (uzun URL vb. ile parçalanmasın); sütun aralığı çok daha geniş (~>3fs) olduğundan çok-sütun düzen etkilenmez
            var gap=c.x-(l.x+l.w); if(gap>c.fs*0.22 && !/\s$/.test(l.str) && !/^\s/.test(c.str)) l.str+=" "; l.str+=c.str; l.w=Math.max(l.x+l.w,c.x+c.w)-l.x; l.h=Math.max(l.h,c.h);
            if(c.lname) for(var cz=0;cz<c.str.length;cz++){ if(!l.cf[c.str[cz]]) l.cf[c.str[cz]]=c.lname; }
            if(c.str.length>l._mf){ l._mf=c.str.length; l.font=c.font; l.lname=c.lname; l.rname=c.rname; }
          } else { var ncf={}; if(c.lname) for(var cy=0;cy<c.str.length;cy++) ncf[c.str[cy]]=c.lname; mg.push({str:c.str,x:c.x,y:c.y,w:c.w,h:c.h,fs:c.fs,font:c.font,lname:c.lname,rname:c.rname,_mf:c.str.length,cf:ncf}); }
        }
        var grp=[];
        for(var gg=0; gg<mg.length; gg++){ var li=mg[gg], best=null;
          for(var q=grp.length-1; q>=0; q--){ var G=grp[q]; var pl=mg[G.tis[G.tis.length-1]];
            if(pl.y>=li.y) continue; var dy=li.y-pl.y; if(dy>li.fs*2.4) continue;
            var ayniFont=(pl.font===li.font && (pl.lname||"")===(li.lname||"") && Math.abs(pl.fs-li.fs)<1.6);
            var solHiza=Math.abs(pl.x-li.x)<li.fs*0.6;
            var genisPl=pl.w>li.fs*6; var iceride=genisPl && li.x>=pl.x-li.fs*0.6 && li.x<=pl.x+pl.w*0.5;   // [SARMA] devam satırı önceki GENİŞ satırın yatay aralığının sol yarısında başlıyorsa (ör. baştaki ":" etiketi 1. satırı sola kaydırmış, devamı değer hizasında) aynı blok say; iki ayrı sütun yatay aralıkları örtüşmediğinden (sağ sütun pl.x+pl.w/2'nin sağında) ayrı kalır
            var hiza=solHiza||iceride; var satirArasi=(dy>li.fs*0.6 && dy<li.fs*2.2);
            if(ayniFont && hiza && satirArasi){ best=G; break; }
          }
          if(best){ var pdy=li.y-mg[best.tis[best.tis.length-1]].y; best.tis.push(gg); best.x=Math.min(best.x,li.x); best.colW=Math.max(best.colW,(li.x+li.w)-Math.min(best.x,li.x)); best.w=best.colW; best.h=(li.y+li.h)-best.y; if(best.lineH==null) best.lineH=pdy; for(var ck2 in li.cf){ if(!best.cf[ck2]) best.cf[ck2]=li.cf[ck2]; } }
          else { var gcf={}; for(var ck3 in li.cf) gcf[ck3]=li.cf[ck3]; grp.push({tis:[gg], x:li.x, y:li.y, w:li.w, h:li.h, colW:li.w, fs:li.fs, font:li.font, lname:li.lname, rname:li.rname, cf:gcf, lineH:null, edited:false, str:li.str}); }
        }
        return {txt:mg, grp:grp, fontCov:fontCov, charRef:charRef, imgs:_gorselBul(opList, vp), _memo:{}};
      });
    }
    return { analiz:analiz, boxRenkOrnekle:boxRenkOrnekle, embedStack:embedStack, metinGorselUret:metinGorselUret, metinParGorselUret:metinParGorselUret, karFontu:karFontu, fontKapsar:fontKapsar, fontKeyOf:fontKeyOf };
  })();

  // [GÖRÜNTÜX İLE RAPORLA Faz3] PANEL YANITLAYICISI: eklenti profil butonu "paneldeki
  // açık rapor dolu mu + en-yeni içerik tarihi (devam sınırı)" diye sorar. bridge.js
  // GX_DURUM_SOR postlar -> havuzdan (/api/status manuel_list) bu handle'ın status
  // linklerini (/<handle>/status/<id> veya rt:<handle>:<id>) bulup Snowflake id -> UTC ile
  // EN YENİ tarihi hesaplar; GX_DURUM_YANIT ile döner. Tweet öğesi yoksa dolu:false
  // (eklenti güvenli şekilde takvim moduna düşer). Yalnız okuma; yan etki yok.
  try {
    window.addEventListener("message", function (ev) {
      if (ev.source !== window) return;
      var d = ev.data;
      if (!d || d.type !== "GX_DURUM_SOR" || d.reqId == null) return;
      var reqId = d.reqId, handle = (d.handle || "").toLowerCase();
      var yanitla = function (res) {
        try { window.postMessage({ type: "GX_DURUM_YANIT", reqId: reqId, dolu: !!res.dolu, ad: res.ad || "", sonTarihISO: res.sonTarihISO || "" }, "*"); } catch (e) {}
      };
      xGxRaporDurumHesapla(handle).then(yanitla).catch(function () { yanitla({ dolu: false }); });
    });
  } catch (e) {}
  function xGxRaporDurumHesapla(handle) {
    return new Promise(function (resolve) {
      var ad = ""; try { ad = window.__xActiveReportName || ""; } catch (e) {}
      var cid = ""; try { cid = localStorage.getItem("x_client_id") || ""; } catch (e) {}
      if (!cid) { resolve({ dolu: false, ad: ad }); return; }
      fetch("/api/status?client_id=" + encodeURIComponent(cid)).then(function (r) { return r.json(); }).then(function (j) {
        var list = (j && j.manuel_list) || [];
        var enYeniMs = 0;
        var hRe = handle ? new RegExp("(?:/|^)" + handle + "/status/(\\d{5,25})", "i") : null;
        var rtRe = handle ? new RegExp("^rt:" + handle + ":(\\d{5,25})", "i") : null;
        for (var i = 0; i < list.length; i++) {
          var link = (list[i] && list[i].link) || "";
          var m = (hRe && link.match(hRe)) || (rtRe && link.match(rtRe));
          if (!m) continue;
          try { var ms = Number((BigInt(m[1]) >> BigInt(22)) + BigInt(1288834974657)); if (ms > enYeniMs) enYeniMs = ms; } catch (e) {}
        }
        resolve({ dolu: enYeniMs > 0, ad: ad, sonTarihISO: enYeniMs ? new Date(enYeniMs).toISOString() : "" });
      }).catch(function () { resolve({ dolu: false, ad: ad }); });
    });
  }

  // [GÖRÜNTÜX İLE RAPORLA Faz4b] Eklenti profil hasatının URL listesini (profil kartı +
  // öğeler eski->yeni) alıp panelin KANITLANMIŞ "Başlat" akışını tetikler: accumulatedLinks'e
  // yazar + startAutomation() çağırır (-> /api/auto/start [unify açıkken havuzu TEMİZLEMEZ =
  // devam modunda veri-kaybı-güvenli] + startWordScan -> mevcut yakalama motoru). Yalnız panel.
  try {
    window.addEventListener("message", function (ev) {
      if (ev.source !== window) return;
      var d = ev.data;
      if (!d || d.type !== "GX_PROFIL_TARA") return;
      var urls = (d.urls && d.urls.length) ? d.urls.slice() : [];
      if (!urls.length) return;
      try {
        // [PROFIL RAPOR ADI] Yalnız SIFIRDAN açılan (aktif rapor YOK) profil taramasında yeni raporun adını
        // profilin @handle'ı yap. Devam eden (aktif rapor var) taramada DOKUNMA. Oto-oluşturmada tüketilir (5530).
        try {
          var _h = (d.handle || '').replace(/^@+/, '');
          if (_h && typeof xAktifRaporId === 'function' && xAktifRaporId() === '') { window.__xProfilRaporAdi = '@' + _h; window.__xProfilRaporAdiTS = Date.now(); }
          else { window.__xProfilRaporAdi = null; }
        } catch (e) {}
        window.accumulatedLinks = urls;
        if (typeof window.startAutomation === "function") window.startAutomation();
      } catch (e) {}
    });
  } catch (e) {}

  // [GX LINK RAPORU] Eklenti sonuç ekranındaki (yalnız izinli/admin) "Sadece linkleri rapora aktar"
  // butonundan gelen capture'SIZ link listesi: profil adıyla YENİ rapor oluştur (her link AYRI tıklanabilir
  // öğe = {title:'',link}; image yok -> editör tek link parçası olarak çizer), Raporlarım'a yaz + editörde aç.
  // XSavedReports DOĞRUDAN IndexedDB -> pool/capture motoru ÇALIŞMAZ (tam-tarama/startAutomation yolundan AYRI).
  // Her çağrıda taze id (window.generateUUID) -> aynı adlı önceki raporu EZMEZ (upsert değil, yeni rapor).
  try {
    window.addEventListener("message", function (ev) {
      if (ev.source !== window) return;
      var d = ev.data;
      if (!d || d.type !== "GX_PROFIL_LINK_RAPOR") return;
      // [TÜR GRUPLAMA 2026-12-27] items=[{url,tip}] (yeni, tür bilgisiyle); urls (geriye-uyum: eski eklenti) -> tip=''.
      var _items = (d.items && d.items.length) ? d.items.slice() : ((d.urls && d.urls.length) ? d.urls.map(function (u) { return { url: u, tip: '' }; }) : []);
      _items = _items.filter(function (x) { return x && x.url; });
      if (!_items.length) return;
      try {
        if (!window.XSavedReports || typeof window.XSavedReports.save !== "function") return;
        var _h = (d.handle || '').replace(/^@+/, '');
        var _ad = (d.ad || '').trim();
        // [SADECE-LINK BAŞLIK] "Ad (@kullanıcıadı)" (xProfilKartMeta kuralı; ad eklentiden document.title'dan, yoksa "@handle").
        var baslik = _ad ? (_ad + ' (@' + _h + ')') : (_h ? ('@' + _h) : 'Profil linkleri');
        var _mkId = function () { return (typeof yeniManId === 'function') ? yeniManId() : ('man' + Date.now() + 'x' + Math.floor(Math.random() * 1e6)); };
        // [TÜR GRUPLAMA] 2+ farklı tür + bayrak açık -> tür başına AYRI bölüm (Gönderiler->RT'ler->Yorumlar), tür İÇİNDE
        // widget sırası (eski->yeni). Tek tür / bayrak kapalı / tür yok -> eski tek-bölüm (hesap adlı). Bayrak x_profil_tipgrup='0'.
        var _tipOn = true; try { _tipOn = (localStorage.getItem('x_profil_tipgrup') !== '0'); } catch (e) {}
        var _TIPLBL = { paylasim: 'Gönderiler', rt: "RT'ler", yorum: 'Yorumlar' }, _TIPSIRA = ['paylasim', 'rt', 'yorum'];
        var _tipSet = {}; _items.forEach(function (o) { if (o.tip) _tipSet[o.tip] = 1; });
        var _grupla = _tipOn && Object.keys(_tipSet).length >= 2;
        var _clusters = [], _prevUid = '';
        var _ekleBolum = function (label, arr) {   // afterUid ZİNCİRİ: ilk='' sonra her biri öncekinin uid'i -> manuelEkle sırayı korur (hepsi '' olsa TERS dizilir)
          if (!arr.length) return; var _u = _mkId();
          _clusters.push({ afterUid: _prevUid, item: { manual: true, uid: _u, link: '', h2_override: label, parcalar: arr.map(function (o) { return { tur: 'link', url: o.url }; }) } });
          _prevUid = _u;
        };
        if (_grupla) {
          _TIPSIRA.forEach(function (tk) { _ekleBolum(_TIPLBL[tk], _items.filter(function (o) { return o.tip === tk; })); });
          _ekleBolum(baslik, _items.filter(function (o) { return _TIPSIRA.indexOf(o.tip) < 0; }));   // bilinmeyen/boş tür -> sona hesap adlı bölüm (link kaybolmasın)
        }
        if (!_clusters.length) _ekleBolum(baslik, _items);   // tek tür / bayrak kapalı -> eski tek-bölüm (h2=hesap adı)
        // [ANA BAŞLIK] gruplamada ilk bölüme hesap adını h1 (ed-plat, BÜYÜK ana başlık) olarak ver -> tür başlıkları (Gönderiler/RT'ler) onun ALTINDA yan başlık (h2) kalır. Tek-bölümde zaten h2=hesap adı, h1 gereksiz.
        if (_grupla && _clusters.length && _clusters[0].item) _clusters[0].item.h1_override = baslik;
        var rec = { name: baslik, items: [], images: {}, blob: null, filename: (_h || 'profil') + '.docx', manualClusters: _clusters };
        try { if (typeof window.xBuildStyleOpts === "function") rec.editorStyle = window.xBuildStyleOpts(); } catch (e) {}
        try { if (typeof window.generateUUID === "function") rec.id = window.generateUUID(); } catch (e) {}
        window.XSavedReports.save(rec).then(function (meta) {
          try { if (typeof window.renderSavedReports === "function") window.renderSavedReports(); } catch (e) {}
          try { if (meta && meta.id && typeof window.openSavedReport === "function") window.openSavedReport(meta.id, { editorBosAc: true }); } catch (e) {}   // havuz boş (manuel-only) -> editörü oto-aç
        }).catch(function () {});
      } catch (e) {}
    });
  } catch (e) {}

  // [SADECE-LINK RAPORU — TOOLBAR] Yapısal CANLI kapı: rapor = HER bölümü manuel VE o bölümün TÜM parçaları 'link'
  // ise true (en az 1 link). Üst şerit "Linkleri kopyala" butonu yalnız bu durumda görünür; kullanıcı rapora
  // metin/görsel/havuz bölümü katınca yapı bozulur -> false -> buton anında gizlenir.
  // [TÜR GRUPLAMA 2026-12-27] TEK-bölüm şartı KALKTI: tür-gruplu link raporu N bölüm (Gönderiler/RT'ler/Yorumlar)
  // olabilir; hepsi tümü-link olduğu sürece link raporu sayılır. [[profil-sadece-link-raporu]]
  function xLinkRaporMu() {
    try {
      var B = (XE.belge && XE.belge.birimler) || [];
      if (!B.length) return false;
      var _linkVar = false;
      for (var b = 0; b < B.length; b++) {
        var it = B[b] && B[b].item; if (!it) return false;
        var pc = it.parcalar || []; if (!pc.length) return false;
        for (var i = 0; i < pc.length; i++) { if (!pc[i] || pc[i].tur !== 'link') return false; }
        _linkVar = true;
      }
      return _linkVar;
    } catch (e) { return false; }
  }
  XE._linkRaporMu = xLinkRaporMu;
  // Tek-bölüm link raporundaki TÜM linkleri panoya kopyala: her satırda 1 link, aralarında 1 BOŞ satır ('\n\n').
  window.xLinkleriKopyala = function () {
    try {
      if (!xLinkRaporMu()) return;
      var pc = ((XE.belge.birimler[0] || {}).item || {}).parcalar || [], urls = [];
      for (var i = 0; i < pc.length; i++) { if (pc[i] && pc[i].tur === 'link') { var u = (pc[i].url != null ? ('' + pc[i].url) : '').trim(); if (u) urls.push(u); } }
      if (!urls.length) { try { if (window.showToast) window.showToast('Kopyalanacak link yok.', 'info'); } catch (e) {} return; }
      var metin = urls.join('\n\n');
      var _ok = function () { try { if (window.showToast) window.showToast(urls.length + ' link kopyalandı.', 'success'); } catch (e) {} };
      var _fb = function () { try { var ta = document.createElement('textarea'); ta.value = metin; ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta); ta.focus(); ta.select(); document.execCommand('copy'); ta.remove(); _ok(); } catch (e) { try { if (window.showToast) window.showToast('Kopyalanamadı.', 'danger'); } catch (_) {} } };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(metin).then(_ok, _fb); } else { _fb(); }
    } catch (e) {}
  };

  // [TIK SECIM / Step 2] X sekmesinde tiklenen (secili) gonderi linkleri burada CANLI alinir.
  // Widget her toggle'da TAM listeyi yollar; biz Rapormatik kuyruguna (accumulatedLinks + onizleme)
  // UZLASTIRIRIZ: tik-kaldirilan (eski widget set'te olup yenide olmayan) kuyruktan cikar, yeni
  // tikler eklenir (dedup); elle girilen linkler KORUNUR. Boylece veri kaybi olmaz, anlik gorunur
  // ve Baslat dogrudan tuketir. goto:true ise Rapormatik sekmesine gecilir.
  try {
    window.addEventListener("message", function (ev) {
      if (ev.source !== window) return;
      var d = ev.data;
      if (!d || d.type !== "GX_SECILEN_LINKLER") return;
      try { xTikSeciliSenkron(d.links || []); } catch (e) {}
      if (d.goto) {
        try {
          // [TIK GOTO] Editor ACIKsa editore DOKUNMA (kullanici karari): editor kapatma/kucultme YOK ->
          // rapor verisi+gorunum hic bolunmez. Tiklenen kuyruk (accumulatedLinks) zaten hazir; xTikSeciliSenkron
          // onizlemeyi de cizdi. Rapor-kapatmada bile tik-kuyrugu KORUNUR (bkz _raporuKapatImpl re-seed), yani
          // "ben raporu kapatinca tikledigim Rapor'matik'te gorunur". Burada yalniz "N eklendi" bildirimi veririz.
          // Editor KAPALIYSA normal davranis: Rapor'matik sekmesine gec + onizlemeyi tazele.
          var _edM = document.getElementById("editorModal");
          var _edAcik = !!(_edM && _edM.classList.contains("active"));
          if (_edAcik) {
            try {
              var _n = (d.links || []).length;
              if (_n && typeof window.showToast === "function") {
                window.showToast(_n + " gönderi Rapor'matik listesine eklendi.", "success");
              }
            } catch (e) {}
          } else {
            if (typeof switchTab === "function") switchTab("tab-auto");
            if (typeof updateLinksPreview === "function") updateLinksPreview();
          }
        } catch (e) {}
      }
    });
  } catch (e) {}
  function xTikSeciliSenkron(yeni) {
    window.xWidgetTikLinks = window.xWidgetTikLinks || [];
    window.accumulatedLinks = window.accumulatedLinks || [];
    var temiz = (yeni || []).map(function (l) { return (typeof xCleanLink === "function") ? xCleanLink(l) : String(l || ""); }).filter(function (l) { return l; });
    var yeniSet = {}; temiz.forEach(function (l) { yeniSet[l] = 1; });
    var eskiSet = {}; window.xWidgetTikLinks.forEach(function (l) { eskiSet[l] = 1; });
    // tik-kaldirilanlari (eski widget set'te olup yenide olmayanlari) kuyruktan cikar
    window.accumulatedLinks = window.accumulatedLinks.filter(function (l) { return !(eskiSet[l] && !yeniSet[l]); });
    // yeni tikleri ekle (dedup)
    temiz.forEach(function (l) { if (window.accumulatedLinks.indexOf(l) === -1) window.accumulatedLinks.push(l); });
    window.xWidgetTikLinks = temiz;
    if (typeof updateLinksPreview === "function") updateLinksPreview();
  }
  window.xTikSeciliSenkron = xTikSeciliSenkron;
  // [TIK SECIM / Step 2] Baslat'ta cagrilir: tik secimini BITIR. window.xWidgetTikLinks sifirlanir
  // (kuyruktaki linkler accumulatedLinks'te KALIR -> tarama kullanir; sonraki yeni tik onlari SILMEZ) +
  // X sekmelerine temizle sinyali (bridge -> SW -> x_secili_tweetler=[] -> onChanged: menu kapanir, tikler grilesir).
  function xTikSecimBitir() {
    try { window.xWidgetTikLinks = []; } catch (e) {}
    try { window.postMessage({ type: 'GX_TIK_TEMIZLE' }, '*'); } catch (e) {}
  }
  window.xTikSecimBitir = xTikSecimBitir;
  // [TIK SECIM / Step 2] Panelden TEK/kismi link silinince (önizleme ❌ / Temizle): o linkleri X'teki
  // tik secimden de CIKAR. Yoksa tweet X'te tikli kalir -> sonraki senkron/panel-kayit linki GERI GETIRIR.
  // Panel takibi (xWidgetTikLinks) guncellenir + GX_TIK_CIKAR -> bridge -> SW -> x_secili_tweetler'den
  // sil -> onChanged: ilgili tweet X'te tikten cikar.
  function xTikPaneldenCikar(links) {
    try {
      links = (links || []).filter(Boolean);
      if (!links.length) return;
      if (Array.isArray(window.xWidgetTikLinks)) {
        var rm = {}; links.forEach(function (l) { rm[l] = 1; });
        window.xWidgetTikLinks = window.xWidgetTikLinks.filter(function (l) { return !rm[l]; });
      }
      window.postMessage({ type: 'GX_TIK_CIKAR', links: links }, '*');
    } catch (e) {}
  }
  window.xTikPaneldenCikar = xTikPaneldenCikar;
  // [TIK SECIM / Step 2] Widget "İptal" -> X tik secimi sifirlandi (tikler grilesti, menu kapandi).
  // Panelin widget-takibini (xWidgetTikLinks) sifirla AMA kuyruga (accumulatedLinks) DOKUNMA -> linkler
  // Rapor'matik'te KALIR (kullanici istegi). xWidgetTikLinks=[] olmazsa sonraki yeni tik senkronu
  // bu linkleri "unticked" sanip kuyruktan silerdi.
  try {
    window.addEventListener("message", function (ev) {
      if (ev.source !== window) return;
      var d = ev.data;
      if (!d || d.type !== "GX_TIK_RESET") return;
      try { window.xWidgetTikLinks = []; } catch (e) {}
    });
  } catch (e) {}

  // [BOYUT COMBO] Yazı boyutu = YAZILABİLİR dropdown (çizim editörü dropdown görünümü + klavye). .ed-szc-dd (▾) butonuna basınca
  // preset boyut listesi (body'ye fixed popup, kırpılmaz) açılır; seçim input.value'yu set edip 'input'+'change' tetikler
  // -> mevcut data-t / .rt-size handler'ları aynen çalışır. Input YİNE klavye ile yazılabilir (type=number, spinner gizli).
  (function(){
    var _POP=null, _COMBO=null;
    var _SZ=[8,9,10,11,12,14,16,18,20,24,28,32,36,40,48,56,64,72];
    function _kapat(){ if(_POP && _POP.parentNode) _POP.parentNode.removeChild(_POP); _POP=null; _COMBO=null; }
    function _ac(combo){
      _kapat(); _COMBO=combo;
      var inp=combo.querySelector('.ed-szc-inp'); if(!inp) return;
      var mn=parseFloat(inp.min)||1, mx=parseFloat(inp.max)||999, cur=Math.round(parseFloat(inp.value)||0);
      var pop=document.createElement('div'); pop.className='ed-szc-pop';
      pop.innerHTML=_SZ.filter(function(s){ return s>=mn && s<=mx; }).map(function(s){ return '<div class="ed-szc-opt'+(s===cur?' sel':'')+'" data-s="'+s+'">'+s+'</div>'; }).join('');
      document.body.appendChild(pop); _POP=pop;
      var r=combo.getBoundingClientRect(), ph=pop.offsetHeight, vh=window.innerHeight||600, vw=window.innerWidth||800;
      pop.style.minWidth=Math.max(52, Math.round(r.width))+'px';
      pop.style.left=Math.round(Math.min(r.left, vw-pop.offsetWidth-6))+'px';
      var top=r.bottom+2; if(top+ph>vh-6) top=Math.max(6, r.top-ph-2);
      pop.style.top=Math.round(top)+'px';
      var sel=pop.querySelector('.ed-szc-opt.sel'); if(sel){ try{ var _sc=Math.max(0, sel.offsetTop - pop.clientHeight/2 + sel.offsetHeight/2); if(_sc>0) pop.scrollTop=_sc; }catch(_){} }   // seçiliyi ortala: YALNIZ popup kayar (scrollIntoView sayfayı da kaydırıp rt-menüyü kapatabiliyordu); _sc=0 ise scrollTop'a yazma (gereksiz scroll event'i = rt-close tetiğini atla)
      pop.addEventListener('mousedown', function(e){ var o=e.target.closest && e.target.closest('.ed-szc-opt'); if(!o) return; e.preventDefault(); e.stopPropagation(); inp.value=o.getAttribute('data-s'); try{ inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true})); }catch(_){} _kapat(); try{ inp.focus(); }catch(_){} });
    }
    document.addEventListener('mousedown', function(e){
      var dd=e.target.closest && e.target.closest('.ed-szc-dd');
      if(dd){ e.preventDefault(); var combo=dd.closest('.ed-szc'); if(_POP && _COMBO===combo){ _kapat(); } else if(combo){ _ac(combo); } return; }
      if(_POP && !(e.target.closest && e.target.closest('.ed-szc-pop'))) _kapat();
    }, true);
    window.addEventListener('resize', _kapat, true);
    window.addEventListener('scroll', function(e){ if(e.target && e.target.closest && e.target.closest('.ed-szc-pop')) return; _kapat(); }, true);   // popup'un KENDİ iç kaydırması (uzun liste 8..72) popup'u kapatMAsın; sayfa/dış kaydırma kapatır
    document.addEventListener('keydown', function(e){ if(_POP && e.key==='Escape') _kapat(); }, true);
  })();
  XE.belge = { stil: {}, birimler: [] };
  var _drag = null;
  var _savedScroll = null;   // [scroll zıplamasını önle]: re-render'da preview-body scroll'u korunur
  // Faz 7: sürükleme sırasında editör gövdesinin kenarına yaklaşınca OTOMATİK KAYDIRMA
  // (uzun kart/liste içinde parçayı yukarı/aşağı sürüklerken scroll kolaylaşsın).
  var _dragY = 0, _dragRaf = 0, _trayDrag = false, _trayN = null;   // [TEPSI AUTO-SCROLL] _trayDrag: raf(tepsi)->editor surukleme aktif mi; _trayN: birakma konumu
  function _traySc(){ return document.querySelector('#editorModal .preview-body'); }
  function _trayIndTemizle(){ var sc=_traySc(); if(!sc) return; var k=sc.querySelectorAll('.ed-card.ed-tray-ust,.ed-card.ed-tray-alt'); for(var i=0;i<k.length;i++){ k[i].classList.remove('ed-tray-ust','ed-tray-alt'); } }
  function _trayBitir(){ _trayDrag=false; _trayIndTemizle(); _trayN=null; var sc=_traySc(); if(sc){ try{ sc.classList.remove('ed-tray-aktif'); }catch(_){} } }
  // [TEPSI CIZGI ORTALA] Birakma cizgisi iki bolum kartinin TAM ORTASINA konur. Kartlar arasi ed-ekle-zon
  // nedeniyle bosluk 12px degil ~37px; sabit ofset ortalayamiyordu. Pseudo-cizginin top/bottom'u CSS degiskeniyle
  // (gercek orta - kart kenari) surulur -> arada ne olursa olsun (ed-ekle-zon/ed-plat/ed-line) dogru ortalar.
  function _trayIndikatorGuncelle(){
    var sc=_traySc(); if(!sc) return;
    var kartlar=sc.querySelectorAll('.ed-card'); var idx=kartlar.length, y=_dragY, i, r;
    for(i=0;i<kartlar.length;i++){ r=kartlar[i].getBoundingClientRect(); if(y < r.top + r.height/2){ idx=i; break; } }
    _trayN=idx; _trayIndTemizle();
    if(!kartlar.length) return;
    var ortala=true; try{ ortala=!document.documentElement.classList.contains('x-gal-ins-eski'); }catch(_){}
    if(idx < kartlar.length){
      var below=kartlar[idx], bR=below.getBoundingClientRect(), midY;
      if(idx>0){ var aR=kartlar[idx-1].getBoundingClientRect(); midY=(aR.bottom+bR.top)/2; }
      else { var pz=below.previousElementSibling; if(pz){ var pr=pz.getBoundingClientRect(); midY=(pr.top+pr.bottom)/2; } else { midY=bR.top-8; } }
      if(ortala){ var _bt=parseFloat(getComputedStyle(below).borderTopWidth)||0; below.style.setProperty('--ed-tray-top', (Math.round((midY-bR.top-_bt-1.5)*10)/10)+'px'); }   // -borderTop -cizgiYuksekligi/2 (3px) -> cizgi MERKEZI tam ortada
      below.classList.add('ed-tray-ust');
    } else {
      var last=kartlar[kartlar.length-1], lR=last.getBoundingClientRect(), midY2;
      var nz=last.nextElementSibling; if(nz){ var nr=nz.getBoundingClientRect(); midY2=(nr.top+nr.bottom)/2; } else { midY2=lR.bottom+8; }
      if(ortala){ var _bb=parseFloat(getComputedStyle(last).borderBottomWidth)||0; last.style.setProperty('--ed-tray-bot', (Math.round((lR.bottom-_bb-1.5-midY2)*10)/10)+'px'); }   // -borderBottom -cizgiYuksekligi/2 -> cizgi MERKEZI tam ortada
      last.classList.add('ed-tray-alt');
    }
  }
  function _autoScrollTick(){
    if(!_drag && !_trayDrag){ _dragRaf = 0; return; }
    var sc = _traySc();
    if(sc){
      var r = sc.getBoundingClientRect(), EDGE = 80, SPEED = 16;
      if(_dragY < r.top + EDGE && sc.scrollTop > 0) sc.scrollTop -= SPEED;
      else if(_dragY > r.bottom - EDGE) sc.scrollTop += SPEED;
      if(_trayDrag) _trayIndikatorGuncelle();   // [TEPSI AUTO-SCROLL] isaretci sabitken kaydirma kartlari oynatir -> cizgiyi tazele
    }
    _dragRaf = requestAnimationFrame(_autoScrollTick);
  }
  function _dragScrollKur(){
    var sc = document.querySelector('#editorModal .preview-body');
    if(!sc || sc._dragScrollBound) return;
    sc._dragScrollBound = true;
    sc.addEventListener('dragover', function(e){ if(_drag){ _dragY = e.clientY; } });
  }
  // [TEPSİ SÜRÜKLE-BIRAK] Açık editörde iki bölüm arasına tepsi öğesi bırakma. Yalnız tray-drag'de
  // (application/x-gx-tray) etkin; iç bölüm reorder'ı (_drag) ETKİLENMEZ. N = bırakma boşluğundan önceki
  // .ed-card sayısı (havuz sırası ≈ görüntü sırası) -> __xTepsidenHavuzaEkle(payload, N). Hesap-gruplaması
  // mevcut hesapları birleştirir (konum yok sayılır); yeni hesap/manuel öğe N konumuna gider.
  function _edTrayDragMi(e){ try{ return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types||[], 'application/x-gx-tray')>=0; }catch(_){ return false; } }
  function _edTrayDropKur(){
    var sc = document.querySelector('#editorModal .preview-body');
    if(!sc || sc._trayDropBound) return;
    sc._trayDropBound = true;
    sc.addEventListener('dragover', function(e){
      if(!_edTrayDragMi(e)) return;
      e.preventDefault(); try{ e.dataTransfer.dropEffect='copy'; }catch(_){}
      _dragY = e.clientY; _trayDrag = true;
      try{ sc.classList.add('ed-tray-aktif'); }catch(_){}   // [TEPSI] zon ekle-butonlarini surukleme boyunca sakla (cizgi temiz ortalansin)
      _trayIndikatorGuncelle();
      if(!_dragRaf) _dragRaf = requestAnimationFrame(_autoScrollTick);   // [TEPSI AUTO-SCROLL] kenar-kaydirma dongusu
    });
    sc.addEventListener('dragleave', function(e){ if(!sc.contains(e.relatedTarget)){ _trayBitir(); } });
    sc.addEventListener('drop', function(e){
      if(!_edTrayDragMi(e)) return;
      e.preventDefault(); var N=_trayN; _trayBitir();
      var payload=(window.__xTraySuruk||[]).slice();
      if(!payload.length || N==null) return;
      try{ if(typeof window.__xTepsidenHavuzaEkle==='function') window.__xTepsidenHavuzaEkle(payload, N); }catch(_){}
    });
    if(!window.__xTrayDragEndBound){ window.__xTrayDragEndBound=true; document.addEventListener('dragend', function(){ if(_trayDrag) _trayBitir(); }); }   // surukleme editor disinda biterse/iptalde temizle
  }

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  // [FAZ B] Satır-içi biçimde izin verilen span stil özellikleri: font-family, color, font-size.
  // Diğer tüm stil/öznitelik atılır. px -> pt'ye çevrilir (docx pt bazlı).
  function _temizStil(st){
    st=String(st||''); var out='', m;
    if((m=st.match(/font-family\s*:\s*([^;]+)/i))){ var f=m[1].split(',')[0].replace(/['"]/g,'').trim(); if(f) out+="font-family:'"+f+"',sans-serif;"; }
    if((m=st.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i))){ var c=m[1].trim(); if(c) out+='color:'+c+';'; }
    if((m=st.match(/font-size\s*:\s*([\d.]+)(pt|px)/i))){ var num=parseFloat(m[1]); var pt=(m[2].toLowerCase()==='px')?Math.round(num/1.3333):num; if(pt) out+='font-size:'+pt+'pt;'; }
    return out;
  }
  // [SATIR-İÇİ LİNK] Güvenli URL: javascript:/data: (XSS) düşer; şemasızsa https:// eklenir (www./nokta içeren).
  function _temizUrl(u){ u=String(u==null?'':u).trim(); if(!u) return '';
    if(/^\s*(javascript|data|vbscript)\s*:/i.test(u)) return '';
    if(!/^[a-z][a-z0-9+.\-]*:\/\//i.test(u) && !/^(mailto:|tel:|#|\/)/i.test(u)){ if(/\./.test(u)) u='https://'+u; }   // şema yoksa + nokta varsa https://
    return u;
  }
  // [YAPIŞTIRMA SATIR SONU] Blok elemanları (<div>/<p>/...) SATIR SINIRIDIR. Eskiden sanitizeMetin bunları
  // açıp atıyordu -> çok-satırlı/boşluklu yapıştırma kapat-aç'ta BİRLEŞİYORDU. Blokları <br>'ye çevir:
  // her bloğun önüne (önceki içerik varsa) sınır <br>; boş-blok placeholder <br>'ini KALDIR (çift sayma yok).
  // İç içe bloklar önce düzlenir; inline biçim (b/i/u/span) sonraki walk'ta korunur.
  var _BLOK_ET={div:1,p:1,li:1,ul:1,ol:1,section:1,article:1,header:1,footer:1,main:1,aside:1,nav:1,h1:1,h2:1,h3:1,h4:1,h5:1,h6:1,blockquote:1,pre:1,figure:1,figcaption:1,table:1,thead:1,tbody:1,tr:1,dl:1,dt:1,dd:1};
  // [LİSTE/GİRİNTİ] Metin alanında madde/numara listesi + girinti (vars. AÇIK; bayrak x_ed_liste='0' -> eski düz davranış:
  // ul/ol/li yine <br>'ye düzlenir, girinti yok sayılır). Açıkken ul/ol/li yapısı ve sol-marjlı girinti KORUNUR.
  function _listeOn(){ try{ return localStorage.getItem('x_ed_liste')!=='0'; }catch(e){ return true; } }
  // Bir bloğun SOL girinti px değeri (margin-left ya da margin kısayolu 4. değer); yoksa 0.
  function _solGirinti(el){ try{ var st=(el.getAttribute&&el.getAttribute('style'))||'', m;
      if((m=st.match(/margin-left\s*:\s*([\d.]+)px/i))) return Math.round(parseFloat(m[1])||0);
      if((m=st.match(/(?:^|;)\s*margin\s*:\s*([^;]+)/i))){ var ps=m[1].trim().split(/\s+/); if(ps.length===4){ var mm=(String(ps[3]).match(/([\d.]+)px/i)); if(mm) return Math.round(parseFloat(mm[1])||0); } }
      return 0; }catch(e){ return 0; } }
  function _oncekiIcerikVar(c){ var p=c.previousSibling; while(p){ if(p.nodeType===1) return true; if(p.nodeType===3 && String(p.nodeValue).replace(/\s+/g,'')!=='') return true; p=p.previousSibling; } return false; }
  function _blokDuzle(node){
    var _liste=_listeOn();
    var kids=Array.prototype.slice.call(node.childNodes);
    kids.forEach(function(c){
      if(c.nodeType!==1) return;
      var tag=c.tagName.toLowerCase();
      if(_liste && (tag==='ul'||tag==='ol')){ _blokDuzle(c); return; }   // [LİSTE] listeyi KORU, içine in (li + iç listeler)
      if(_liste && tag==='li'){ _blokDuzle(c); return; }                  // [LİSTE] li'yi KORU, içindeki (liste olmayan) blokları düzle
      if(_liste && (tag==='div'||tag==='blockquote'||tag==='p') && _solGirinti(c)>0){   // [GİRİNTİ] sol-marjlı blok -> normalize girinti kutusu, KORU
        _blokDuzle(c);
        var gi=_solGirinti(c);
        var nd=document.createElement('div'); nd.setAttribute('style','margin-left:'+gi+'px'); nd.setAttribute('data-ind','1');
        while(c.firstChild) nd.appendChild(c.firstChild);
        node.replaceChild(nd, c);
        return;
      }
      if(_BLOK_ET[tag]){
        _blokDuzle(c);   // önce iç içe blokları düzle
        if(c.childNodes.length===1 && c.firstChild.nodeType===1 && c.firstChild.tagName && c.firstChild.tagName.toLowerCase()==='br'){ c.removeChild(c.firstChild); }   // boş-blok placeholder <br>'i
        if(_oncekiIcerikVar(c)){ node.insertBefore(document.createElement('br'), c); }   // satır sınırı
        while(c.firstChild) node.insertBefore(c.firstChild, c);   // bloğu aç
        node.removeChild(c);
      } else { _blokDuzle(c); }   // inline içinde iç içe blok (nadir)
    });
  }
  // Zengin metin: b/strong/i/em/u/br + font/renk/boyut taşıyan span'ler korunur (seçime özel biçim).
  // Diğer etiketler açılır (içerik kalır); stil-tabanlı kalın/eğik/altçizgi b/i/u'ya sarılır.
  function sanitizeMetin(html){
    try{ var d=document.createElement('div'); d.innerHTML=String(html==null?'':html);
      var _liste=_listeOn();   // [LİSTE/GİRİNTİ]
      _blokDuzle(d);   // [YAPIŞTIRMA SATIR SONU] blokları <br>'ye çevir (inline walk'tan ÖNCE) — liste/girinti _blokDuzle'de KORUNUR
      (function walk(n){ var kids=Array.prototype.slice.call(n.childNodes);
        kids.forEach(function(c){
          if(c.nodeType===1){ var tag=c.tagName.toLowerCase();
            var st=(c.getAttribute&&c.getAttribute('style'))||'';
            if(_liste && (tag==='ul'||tag==='ol'||tag==='li')){   // [LİSTE] yapıyı KORU: attribute temizle, içeriği inline-sanitize + iç listeler
              while(c.attributes && c.attributes.length) c.removeAttribute(c.attributes[0].name);
              walk(c); return;
            }
            if(_liste && tag==='div' && c.getAttribute('data-ind')){   // [GİRİNTİ] sol-marjlı kutu: normalize margin-left'i KORU
              var _gi=_solGirinti(c); var _gc=Math.max(0, Math.min(_gi, 480));
              while(c.attributes && c.attributes.length) c.removeAttribute(c.attributes[0].name);
              if(_gc>0){ c.setAttribute('style','margin-left:'+_gc+'px'); walk(c); return; }
              while(c.firstChild) n.insertBefore(c.firstChild,c); n.removeChild(c); return;   // girinti 0 -> kutuyu aç
            }
            if(tag==='a'){   // [SATIR-İÇİ LİNK] <a href>'i KORU (yalnız güvenli href); geçersizse aç
              var _ah=_temizUrl((c.getAttribute&&c.getAttribute('href'))||'');
              while(c.attributes && c.attributes.length) c.removeAttribute(c.attributes[0].name);
              if(_ah){ c.setAttribute('href', _ah); walk(c); }
              else { while(c.firstChild) n.insertBefore(c.firstChild,c); n.removeChild(c); }
              return;
            }
            if(['b','strong','i','em','u','s','strike','del','br'].indexOf(tag)!==-1){   // [ÜSTÜ ÇİZİLİ] s/strike/del KORUNUR
              while(c.attributes && c.attributes.length) c.removeAttribute(c.attributes[0].name); if(tag!=='br') walk(c);
            } else {
              var isB=/font-weight\s*:\s*(bold|[6-9]00)/i.test(st), isI=/font-style\s*:\s*italic/i.test(st), isU=/text-decoration[^;"']*underline/i.test(st), isS=/text-decoration[^;"']*line-through/i.test(st);
              var clean=_temizStil(st);
              if(clean){
                var span=document.createElement('span'); span.setAttribute('style', clean);
                while(c.firstChild) span.appendChild(c.firstChild);
                var top=span;
                if(isS){ var ws=document.createElement('s'); ws.appendChild(top); top=ws; }   // [ÜSTÜ ÇİZİLİ]
                if(isU){ var wu=document.createElement('u'); wu.appendChild(top); top=wu; }
                if(isI){ var wi=document.createElement('i'); wi.appendChild(top); top=wi; }
                if(isB){ var wb=document.createElement('b'); wb.appendChild(top); top=wb; }
                n.replaceChild(top,c); walk(span);
              } else if(isB||isI||isU||isS){
                var wrap=isB?'b':(isI?'i':(isU?'u':'s')); var w=document.createElement(wrap); while(c.firstChild) w.appendChild(c.firstChild); n.replaceChild(w,c); walk(w);
              } else { while(c.firstChild) n.insertBefore(c.firstChild,c); n.removeChild(c); }
            }
          } else if(c.nodeType!==3){ n.removeChild(c); }
        });
      })(d);
      // [PLACEHOLDER] İçerik GÖRSEL OLARAK boş (metin yok; yalnız stray <br> / boşluk) -> '' döndür ki MODELE '<br>'
      // yazılmasın. Yoksa alan ekranda boş görünse de (DOM temizlense de) model '<br>' tutar; editör yeniden
      // açılınca renderMetin('<br>') onu HTML sayip basar -> :empty bozulur -> placeholder DÖNMEZ. Kes/Sil + klavye-sil ortak.
      if((d.textContent||'')==='' && !d.querySelector('img')) return '';
      return d.innerHTML;
    }catch(e){ return esc(String(html==null?'':html)); }
  }
  function renderMetin(m){ m=String(m==null?'':m); return /<(b|strong|i|em|u|s|strike|del|br|span|a|ul|ol|li|div)[ >\/]/i.test(m) ? m : esc(m); }   // [LİSTE/GİRİNTİ] ul/ol/li + girinti div de HTML sayılır
  // B (havuz birlesmesi): editor-manuel bolum sentetik anahtari (xmanual://<uid>) -> HEM havuz
  // kimligi HEM overlay HEM yerel gorsel anahtari (tek anahtar; gorsel/parca desenkron imkansiz).
  function edManual(lk){ return !!lk && String(lk).toLowerCase().indexOf('xmanual://')===0; }
  // [13]: SUNUCU bayrağı (X_UNIFY_MANUAL, /api/status -> window.__xUnifyServer) KAPALIYSA özellik tümden
  // kapanır (istemci localStorage'tan bağımsız); böylece sunucu-tarafı geri alma airtight. Aksi halde
  // per-tarayıcı localStorage x_unify_manual (varsayılan AÇIK).
  function unifyOn(){ try{ if(window.__xUnifyServer===false) return false; return localStorage.getItem('x_unify_manual')!=='0'; }catch(e){ return true; } }
  XE._unifyOn = unifyOn;   // panel kodu (startAutomation vb.) için
  XE._dirty = false;   // E1: kaydedilmemis degisiklik -> kapanista sorulur
  var _manSeq = 0;     // monotonik sayac: ayni ms uid cakismasini onler
  function linkGoster(it){ var lk=(it&&it.link)||'';
    // [WEBSHOT] xmanual://ws-<uid>?u=<encode edilmis gercek URL> -> editörde GERÇEK sayfa linki gösterilir
    // (LOCAL_DOCX_JS xRaporLinkGoster İKİZİ; RT SS / editör-manuel xmanual'da '?u=' YOK -> eski: link gizli).
    if(edManual(lk)){ var _qi=lk.indexOf('?u='); if(_qi!==-1){ try{ var _u=decodeURIComponent(lk.slice(_qi+3)); if(_u) return _u; }catch(e){} } return ''; }
    return (String(lk).indexOf('rt:')===0) ? '' : lk;
  }
  // [SORUN 2] Yeni eklenen link alanı BOŞ gelsin (eklenti tweet linki otomatik dolmasın). Boş url -> item.link
  // düşmesi YALNIZ bölümün ASIL link parçasına uygulanır. Bayrak kapalı ('0') -> eski davranış (hep düşer).
  function yeniLinkBosAcik(){ try{ return localStorage.getItem('x_yeni_link_bos')!=='0'; }catch(e){ return true; } }
  // ASIL link = kullanıcının EKLEMEDİĞİ (_ekLink işaretsiz) İLK link parçasının indeksi; -1 yoksa. KONUMDAN
  // BAĞIMSIZ: görselin üstüne eklenen boş link (işaretli) asıl linki ETKİLEMEZ -> görünüm/sıra takası OLMAZ.
  function _asilLinkIdx(pc){ if(!pc) return -1; for(var _z=0;_z<pc.length;_z++){ if(pc[_z] && pc[_z].tur==='link' && !pc[_z]._ekLink) return _z; } return -1; }
  function stilOku(){ try { return (typeof window.xBuildStyleOpts==='function') ? window.xBuildStyleOpts() : {}; } catch(e){ return {}; } }
  function yeniId(){ return 'm'+Date.now()+Math.floor(Math.random()*100000); }

  // ====== GERİ AL / İLERİ AL (editör geçmişi) ======
  // Tam durum anlık-görüntüsü: havuz öğe listesi (sıra+meta) + overlay + manuel bloklar + açık-rapor adı + stil.
  // Geri-yüklemede havuz YALNIZ üyelik/sıra değişmişse yeniden kurulur (içerik/başlık/taşıma/stil değişiklikleri
  // havuza dokunmaz = hızlı). Silinen öğenin görseli oturum-içi _imgStore'dan geri gelir (B6 görseli temizlense bile).
  XE._undoStack = []; XE._redoStack = []; XE._imgStore = {};
  XE._externalMode = false;   // [1] Word Düzenle (providedItems, .index YOK) -> snapshot havuz yerine belge item'larını tutar
  var _UNDO_MAX = 50;
  var _pendingSnap = null;   // metin/başlık/link alanına odaklanınca alınır; ilk girişte yığına atılır
  var _restoring = false;    // geri-yükleme sırasında yeni snapshot ALMA (programatik stil olayları tetiklenebilir)
  var _busy = false;         // [5] async yapısal işlem (sil/ekle/restore) uçuştayken geri/ileri REDDET (yarış önler)
  function _imgStoreTopla(){
    try{ (XE.belge.birimler||[]).forEach(function(b){ if(b&&b.item&&b.item.link&&b.item.image_b64){ XE._imgStore[b.item.link]={ dataUrl:'data:'+(b.item.image_mime||'image/jpeg')+';base64,'+b.item.image_b64, mime:(b.item.image_mime||'image/jpeg') }; } }); }catch(e){}
  }
  function _poolSnap(){
    var arr=(XE.belge.birimler||[]).filter(function(b){ return b&&b.item&&b.item.index!=null; }).map(function(b){ return b.item; });
    arr.sort(function(a,b){ return (a.index||0)-(b.index||0); });
    return arr.map(function(it){ return { link:it.link||'', title:it.title||'', group_override:(it.group_override||''), is_profile:!!it.is_profile }; });
  }
  XE._snap = function(){
    _imgStoreTopla();
    // [GÖRSEL KESME GERİ-AL 2026-11-10o] O an BİRİNCİL görseli (image_b64) OLAN linkler -> restore'da XLocalImages'ı
    // bu listeye göre senkronlar (listede olan link görseli geri konur, olmayan kaldırılır). Böylece birincil görsel
    // KESME geri-al'da döner, redo'da gitmiş kalır. (Parça görselleri overlay.parcalar ile zaten dönüyor.)
    var _imgLinks=[]; try{ (XE.belge.birimler||[]).forEach(function(b){ if(b&&b.item&&b.item.link&&b.item.image_b64) _imgLinks.push(b.item.link); }); }catch(e){}
    var base = { overlay: JSON.parse(JSON.stringify(window.__xEditorOverlay||{byLink:{},style:null})),
      manual: JSON.parse(JSON.stringify(window.__xManualClusters||[])),
      openName: window.__openReportName||'',
      imgLinks: _imgLinks,
      style: (typeof window.xBuildStyleOpts==='function'? window.xBuildStyleOpts():{}) };
    if(XE._externalMode){
      // [1]: Word Düzenle (dış öğeler, havuz YOK) -> belge item'larının TAM kopyası; restore ac({items}) ile replay.
      base.external=true;
      base.items=(XE.belge.birimler||[]).map(function(b){ return JSON.parse(JSON.stringify(b.item||{})); });
    } else { base.pool=_poolSnap(); }
    return base;
  };
  function _geriBtnGuncelle(){ try{ var g=document.getElementById('ed-geri'), i=document.getElementById('ed-ileri'); if(g) g.disabled=!XE._undoStack.length; if(i) i.disabled=!XE._redoStack.length;
    var g2=document.getElementById('ed-tam-geri'), i2=document.getElementById('ed-tam-ileri'); if(g2) g2.disabled=!XE._undoStack.length; if(i2) i2.disabled=!XE._redoStack.length;   /* [TAM EKRAN SAĞ ÜST] odak modu geri/ileri butonlarını da senkronla */
    try{ var _kb=document.getElementById('ed-tam-kaydet'); if(_kb) _kb.classList.toggle('ed-gd-soluk', !XE._dirty); }catch(_){}   /* [TAM EKRAN KAYDET SOLUK] değişiklik yoksa Kaydet soluk */
  }catch(e){} }
  XE._pushUndo = function(){
    if(_restoring) return;
    try{ XE._undoStack.push(XE._snap()); if(XE._undoStack.length>_UNDO_MAX) XE._undoStack.shift(); XE._redoStack=[]; _geriBtnGuncelle(); }catch(e){}
  };
  function _linkSig(items){ return (items||[]).map(function(p){ return p.link||''; }).join('\n'); }
  XE._restore = async function(snap){
    if(!snap) return;
    _restoring=true; _busy=true;
    try{
      window.__xEditorOverlay = JSON.parse(JSON.stringify(snap.overlay||{byLink:{},style:null}));
      window.__xManualClusters = JSON.parse(JSON.stringify(snap.manual||[]));
      window.__openReportName = snap.openName||'';
      if(snap.style && typeof window.xApplyStyleOpts==='function'){ try{ window.xApplyStyleOpts(snap.style); }catch(e){} }
      if(snap.external){
        // [1]: Word Düzenle -> dış öğeleri replay et; sunucu havuzuna DOKUNMA.
        XE._dirty=true;
        await XE.ac({ items: JSON.parse(JSON.stringify(snap.items||[])) });
        return;
      }
      // Havuz modu: canlı havuzu + iş durumunu çek. [2] Fetch başarısızsa ya da [7] tarama SÜRÜYORSA
      // yıkıcı yeniden-kurma YAPMA (yalnız overlay/stil'i yeniden çiz); yoksa sadece üyelik/sıra değiştiyse kur.
      var st=null; try{ st=await fetch('/api/status').then(function(r){return r.json();}); }catch(e){ st=null; }
      if(st===null){ XE._dirty=true; await XE.ac({}); return; }                                 // [2]: fetch hatası -> havuzu YIKMA
      if(st.status==='running'){ if(window.showToast) showToast('Tarama sürerken havuz yeniden kurulamaz; içerik/stil geri alındı.','warning'); XE._dirty=true; await XE.ac({}); return; }  // [7]: çalışan işi EZME
      var cur=(st.manuel_list)||[];
      if(_linkSig(cur) !== _linkSig(snap.pool)){
        try{ await fetch('/api/manual/clear',{method:'POST'}); }catch(e){}
        if(window.XLocalImages && window.XLocalImages.clear){ try{ await window.XLocalImages.clear(); }catch(e){} }
        // Görselleri geri koy (client-side, round-trip yok)
        for(var k=0;k<snap.pool.length;k++){ var p=snap.pool[k]; var im=XE._imgStore[p.link];
          if(im && window.XLocalImages && window.XLocalImages.put){ try{ window.XLocalImages.put(p.link, im.dataUrl, im.mime); }catch(e){} }
        }
        // Havuzu TEK TOPLU istekle geri kur (büyük havuzda öğe-öğe yüzlerce HTTP -> yavaş/kırılgan; sıra korunur).
        var _rb=snap.pool.map(function(p){ var b={ title:p.title||'', link:p.link||'' }; if(p.is_profile) b.is_profile=true; if(p.group_override) b.group_override=p.group_override; return b; });
        if(_rb.length){ try{ await fetch('/api/manual/bulk',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ items:_rb, local:true })}); }catch(e){} }
      }
      // [GÖRSEL KESME GERİ-AL 2026-11-10o] Havuz üyeliği DEĞİŞMESE de (yalnız görsel silme/kesme -> link listesi aynı)
      // birincil görseli snapshot'a göre senkronla: snap.imgLinks'te olan link -> görseli XLocalImages'a geri koy
      // (iç _imgStore'dan); olmayan -> kaldır. -> kesilen birincil görsel geri-al'da DÖNER, redo'da gitmiş kalır.
      // (ac() manuel öğelerin image_b64'ünü XLocalImages'tan enjekte ediyor.) Bayrak x_gorsel_geri='0' -> kapalı.
      try{
        if(localStorage.getItem('x_gorsel_geri')!=='0' && window.XLocalImages && snap.pool){
          var _imgSet={}; (snap.imgLinks||[]).forEach(function(l){ _imgSet[l]=1; });
          for(var _si=0;_si<snap.pool.length;_si++){ var _sp=snap.pool[_si]; if(!_sp||!_sp.link) continue;
            if(_imgSet[_sp.link]){ var _sim=XE._imgStore[_sp.link]; if(_sim && _sim.dataUrl && window.XLocalImages.put){ try{ await window.XLocalImages.put(_sp.link, _sim.dataUrl, _sim.mime); }catch(e){} } }
            else if(window.XLocalImages.remove){ try{ await window.XLocalImages.remove(_sp.link); }catch(e){} }
          }
        }
      }catch(e){}
      XE._dirty=true;
      await XE.ac({});   // non-fresh -> yığınları sıfırlamaz; taze havuz+overlay'den çizer
    } finally { _restoring=false; _busy=false; _geriBtnGuncelle(); }
  };
  XE.geriAl = async function(){
    if(_restoring || _busy) return;   // [5] işlem uçuştayken reddet
    if(!XE._undoStack.length){ if(window.showToast) showToast('Geri alınacak bir şey yok.','info'); return; }
    XE._redoStack.push(XE._snap()); if(XE._redoStack.length>_UNDO_MAX) XE._redoStack.shift();
    await XE._restore(XE._undoStack.pop());
  };
  XE.ileriAl = async function(){
    if(_restoring || _busy) return;
    if(!XE._redoStack.length){ if(window.showToast) showToast('İleri alınacak bir şey yok.','info'); return; }
    XE._undoStack.push(XE._snap()); if(XE._undoStack.length>_UNDO_MAX) XE._undoStack.shift();
    await XE._restore(XE._redoStack.pop());
  };
  XE._geriSifirla = function(){ XE._undoStack=[]; XE._redoStack=[]; _pendingSnap=null; XE._imgStore={}; _geriBtnGuncelle(); };
  // metin/başlık/link alanı: odak->ön-anlık al, İLK giriş->yığına at (alan başına TEK undo adımı).
  XE._alanOdak = function(){ if(_restoring) return; _pendingSnap = XE._snap(); };
  XE._alanGiris = function(){ if(_restoring || !_pendingSnap) return; XE._undoStack.push(_pendingSnap); if(XE._undoStack.length>_UNDO_MAX) XE._undoStack.shift(); XE._redoStack=[]; _pendingSnap=null; _geriBtnGuncelle(); };
  XE._alanBlur = function(){ _pendingSnap=null; };
  // Klavye: editör açıkken Ctrl/Cmd+Z geri, Ctrl/Cmd+Y veya Ctrl/Cmd+Shift+Z ileri. Metin alanı
  // İÇİNDEYKEN native undo'yu bırak (karakter-karakter); alan DIŞINDA editör-geçmişi. Butonlar her zaman editör-geçmişi.
  function _klavyeKur(){
    if(window.__edKlavye) return; window.__edKlavye=true;
    document.addEventListener('keydown', function(e){
      var m=document.getElementById('editorModal'); if(!m || !m.classList.contains('active')) return;
      if(!(e.ctrlKey || e.metaKey)) return;
      var ae=document.activeElement; var inEditable = !!(ae && (ae.isContentEditable || ae.tagName==='INPUT' || ae.tagName==='TEXTAREA'));
      if(inEditable) return;   // alan içinde -> native undo/redo
      var key=(e.key||'').toLowerCase();
      if(key==='z' && !e.shiftKey){ e.preventDefault(); XE.geriAl(); }
      else if(key==='y' || (key==='z' && e.shiftKey)){ e.preventDefault(); XE.ileriAl(); }
    });
  }
  // [RAPOR ADI] Üst çubuktaki inline rapor adı alanı: Enter/blur -> kaydet (ana script window.xEdRaporAdiKaydet),
  // Escape -> iptal. Dinleyiciler bir kez; her açılışta mevcut adla doldurulur (xEdRaporAdiDoldur).
  function _raporAdiKur(){
    var inp=document.getElementById('ed-rapor-adi'); if(!inp) return;
    if(!inp._xKur){ inp._xKur=true;
      inp.addEventListener('keydown', function(e){
        if(e.key==='Enter'){ e.preventDefault(); inp.blur(); }                 // Enter -> blur -> kaydet
        else if(e.key==='Escape'){ e.preventDefault(); try{ if(window.xEdRaporAdiDoldur) window.xEdRaporAdiDoldur(); }catch(_){ } inp.blur(); }   // iptal: eski ada dön
      });
      inp.addEventListener('blur', function(){ try{ if(window.xEdRaporAdiKaydet) window.xEdRaporAdiKaydet(inp.value); }catch(_){ } });
    }
    try{ if(window.xEdRaporAdiDoldur) window.xEdRaporAdiDoldur(); }catch(_){ }   // açılışta mevcut adla doldur
  }
  // [TOOLTIP] Temaya uygun özel tooltip: native 'title' yerine tek yüzen #ed-tip. Delegasyon -> tüm
  // butonlar/etiketler otomatik kapsanır (dinamik render dahil). title -> data-tip'e taşınır (native sustur).
  var _tipEl=null, _tipTmr=null;
  function _edAktifMi(){ var m=document.getElementById('editorModal'); return !!(m && m.classList.contains('active')); }
  function _tipHedef(t){ return (t && t.closest) ? t.closest('[title],[data-tip]') : null; }
  // [NATIVE-ÖNCELİK] Native 'title' VARSA otoriter kabul edilir (data-tip'e taşınır, title kaldırılır) -> dinamik
  // güncellenen title'lar (tam-ekran butonu b.title=..., forcetray) bayat data-tip / çift-tooltip yapmaz.
  // [A11Y] aria-label yoksa title'dan yaz; engine-sahipli aria (el.__tipA) dinamik title'la tazelenir (yazar aria'sı korunur).
  function _tipMetin(el){ var nt=el.getAttribute('title'); if(nt!=null){ el.setAttribute('data-tip', nt); if(nt){ var a=el.getAttribute('aria-label'); if(!a || el.__tipA){ try{ el.setAttribute('aria-label', nt); el.__tipA=true; }catch(_){} } } el.removeAttribute('title'); return nt; } return el.getAttribute('data-tip')||''; }
  function _tipGoster(el, text){
    var tip=document.getElementById('ed-tip'); if(!tip) return;
    tip.textContent=text; tip.style.display='block'; tip.style.visibility='hidden'; tip.style.left='0px'; tip.style.top='0px'; tip.style.removeProperty('--ok');
    /* [SAG BOSLUK] max-width'te icerik sarinca kutu max-width'te kalip sagda bosluk birakiyordu.
       Icerigin gercek en-genis satirina gore kutuyu daralt (Range bbox); kisa/tek-satir tooltip degismez. */
    tip.style.width='';
    try{ var _rg=document.createRange(); _rg.selectNodeContents(tip); var _lw=_rg.getBoundingClientRect().width;
      if(_lw>0){ var _cs=getComputedStyle(tip);   /* border-box ise icerik _lw kadar kalsin diye yatay padding+border ekle (yoksa metin tekrar daralip sarar) */
        var _ex=(_cs.boxSizing==='border-box')?(parseFloat(_cs.paddingLeft)+parseFloat(_cs.paddingRight)+parseFloat(_cs.borderLeftWidth)+parseFloat(_cs.borderRightWidth)):0;
        tip.style.width=Math.ceil(_lw+_ex)+'px'; } }catch(_){}
    var r=el.getBoundingClientRect(); var tw=tip.offsetWidth, th=tip.offsetHeight;
    var cx=r.left + r.width/2;
    var left=cx - tw/2; if(left<6) left=6; if(left+tw>window.innerWidth-6) left=window.innerWidth-tw-6;
    var top=r.bottom + 9, pos='alt';
    if(top+th>window.innerHeight-6){ top=r.top - th - 9; pos='ust'; }   // yer yoksa üstüne
    var ok=cx-left; if(ok<12) ok=12; if(ok>tw-12) ok=tw-12;             // ok öğenin ortasına baksın
    tip.style.left=Math.round(left)+'px'; tip.style.top=Math.round(top)+'px';
    tip.setAttribute('data-pos', pos); tip.style.setProperty('--ok', Math.round(ok)+'px');
    tip.style.visibility='visible';
  }
  function _tipGizle(){ var tip=document.getElementById('ed-tip'); if(tip) tip.style.display='none'; }
  function _tooltipKur(){
    if(window.__edTipKur) return; window.__edTipKur=true;
    try{ if(window.matchMedia && window.matchMedia('(hover: none)').matches) return; }catch(_){}   // [DOKUNMA] kaba işaretçide (mobil) motor kurulmaz -> takılı balon olmaz
    var tip=document.createElement('div'); tip.id='ed-tip'; tip.style.display='none'; (document.body||document.documentElement).appendChild(tip);
    document.addEventListener('mouseover', function(e){
      var el=_tipHedef(e.target); if(!el) return;
      // [KAPSAM — HER YERDE] Eskiden yalnız editör/yakalama-tepsisi/rafa-gönder menüsü/sağ-tık paneli temalı tooltip
      // alırdı; artık TÜM uygulamada her [title]/[data-tip] öğesi alır (ana araç çubuğu, profil pill, nav, galeri...).
      if(el===_tipEl) return; _tipEl=el;
      var t=_tipMetin(el); clearTimeout(_tipTmr); _tipGizle();
      if(!t) return;
      _tipTmr=setTimeout(function(){ if(_tipEl===el) _tipGoster(el, t); }, 350);
    });
    document.addEventListener('mouseout', function(e){
      var el=_tipHedef(e.target); if(!el) return;
      if(e.relatedTarget && el.contains(e.relatedTarget)) return;   // çocuğa geçiş -> gizleme
      if(el===_tipEl) _tipEl=null;
      clearTimeout(_tipTmr); _tipGizle();
    });
    document.addEventListener('mousedown', function(){ clearTimeout(_tipTmr); _tipGizle(); _tipEl=null; }, true);
    window.addEventListener('scroll', function(){ clearTimeout(_tipTmr); _tipGizle(); }, true);
  }
  try{ window.__xEdTooltipKur=_tooltipKur; }catch(_){}   // [YAKALAMA TEPSİSİ] tepsi global -> editör açılmadan da temalı tooltip kurulabilsin
  // [YÜK-ANI] Editör/tepsi hiç açılmasa da tooltip motoru her sayfa yüklenince kurulsun (kapsam: tüm uygulama).
  try{ if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', function(){ try{ _tooltipKur(); }catch(_){} }); } else { _tooltipKur(); } }catch(_){}
  // [LİNK AÇ] link URL metnini protokol ekleyip (https:// yoksa) yeni sekmede açar.
  // TEK KAYNAK: hem köşedeki "Aç" butonu hem Ctrl/Cmd+tık bunu kullanır.
  function _edLinkAc(url){ if(url==null) return; url=String(url).trim(); if(!url) return; if(!/^(https?:|mailto:|tel:)/i.test(url)) url='https://'+url.replace(/^\/+/,''); try{ window.open(url,'_blank','noopener'); }catch(_){} }
  // [LIGHTBOX] Görsele çift tık -> tam ekran görüntüleyici: görsel ekran sınırlarına SIĞDIRILIR (contain),
  // boşluklar aynı görselin BLUR'lu dolgusu; X ya da ESC ile çıkış (arka plana tıklama da kapatır).
  function _lightboxKur(){
    if(window.__edLbKur) return; window.__edLbKur=true;
    document.addEventListener('dblclick', function(e){
      var m=document.getElementById('editorModal'); if(!m || !m.classList.contains('active')) return;
      var img=(e.target && e.target.closest) ? e.target.closest('.ed-img') : null;
      if(img && img.getAttribute('src')){ e.preventDefault(); _lightboxAc(img.getAttribute('src'), img); }
    });
    document.addEventListener('click', function(e){   // [CTRL+TIK LİNK] Ctrl/Cmd+tık -> linki yeni sekmede aç (link alanı + metin içi <a>); bayrak x_ctrl_link
      if(!(e.ctrlKey||e.metaKey)) return;
      var _acik=true; try{ _acik=localStorage.getItem('x_ctrl_link')!=='0'; }catch(_){} if(!_acik) return;
      var m=document.getElementById('editorModal'); if(!m || !m.classList.contains('active')) return;
      var t=e.target; if(!t || !t.closest) return;
      var url=null, a=t.closest('a');
      if(a && a.getAttribute('href') && a.closest('.ed-metin')){ url=a.getAttribute('href'); }   // metin içi link
      else { var le=t.closest('.ed-link-edit'); if(le){ url=(le.textContent||'').trim(); } }   // link alanı (URL metni)
      if(url){ e.preventDefault(); e.stopPropagation(); _edLinkAc(url); }
    }, true);
    // [PAYLAŞ "BU SAYFA"] son düzenlenen/odaklanan bölüm birimini izle (metin/başlık/link/görsel alanı odağı + kart tıklaması).
    document.addEventListener('focusin', function(e){
      try{ var t=e.target; if(!t||!t.closest) return; var card=t.closest('#editor-root .ed-card[data-i]'); if(!card) return; var bi=parseInt(card.getAttribute('data-i'),10); if(!isNaN(bi)) window.__xSonDuzenlenenBi=bi; }catch(_){}
    }, true);
    document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ var lb=document.getElementById('ed-lightbox'); if(lb && lb.classList.contains('acik')){ e.preventDefault(); _lightboxKapat(); } } });
  }
  function _lightboxAc(src, srcImg){
    var lb=document.getElementById('ed-lightbox');
    if(!lb){ lb=document.createElement('div'); lb.id='ed-lightbox'; (document.body||document.documentElement).appendChild(lb); }   // kapanış YALNIZ X / ESC (arka-plan tıklaması YOK)
    var btn=document.createElement('button'); btn.className='ed-lb-kapat'; btn.type='button'; btn.title='Kapat (ESC)'; btn.innerHTML='&#10005;';
    btn.addEventListener('click', function(e){ e.stopPropagation(); _lightboxKapat(); });
    lb.innerHTML='';   // arka plan = backdrop-filter ile BLUR'LU EDİTÖR (ayrı görsel yok)
    var _ck=!!(srcImg && srcImg.classList && srcImg.classList.contains('ed-ck-img'));
    var _bi=srcImg?parseInt(srcImg.getAttribute('data-i'),10):NaN, _pp=srcImg?parseInt(srcImg.getAttribute('data-p'),10):NaN;
    // [ÇOK-SAYFA ÖNİZLEME] sınırsız dikey çizimde (ckSayfa>1) TÜM A4 sayfalarını dikey stack halinde göster -> scroll ile
    // hepsini gör (scrollbar GİZLİ). Tek-sayfa/normal görselde eski tek <img>.
    var _parca=null, _ckSay=1;
    try{ if(_ck && !isNaN(_bi) && !isNaN(_pp)){ _parca=XEditor.belge.birimler[_bi].item.parcalar[_pp]; _ckSay=(_parca && (_parca.ckSayfa|0))||1; } }catch(_){}
    if(_ck && _ckSay>1 && _parca && window.xCkRenderPages){
      var wrap=document.createElement('div'); wrap.className='ed-lb-ckwrap';
      var ph=document.createElement('img'); ph.className='ed-lb-ckpage'; ph.src=src; try{ ph.style.background=_ckZeminRenk(); }catch(_){}   // placeholder (sayfa-1 b64) -> dilimler gelince değişir
      wrap.appendChild(ph); lb.appendChild(wrap);
      var _lbKoyu=false; try{ _lbKoyu=_ckKoyuMu(); }catch(_){}   // koyu tema -> ekran renkleri (koyu->açık) + koyu A4 zemin (tek-sayfa lightbox ile tutarlı); açık tema -> beyaz A4 + çıktı renkleri
      var _lbBg='#ffffff'; try{ _lbBg=_ckZeminRenk(); }catch(_){}
      window.xCkRenderPages(_parca.cizimObjeleri||[], _parca.cbW, _parca.cbH, _ckSay, _lbKoyu).then(function(slices){
        if(!slices || !slices.length) return;
        wrap.innerHTML='';
        for(var i=0;i<slices.length;i++){ var pg=document.createElement('img'); pg.className='ed-lb-ckpage'; pg.src='data:image/png;base64,'+slices[i]; pg.style.background=_lbBg; wrap.appendChild(pg); }   // koyu temada koyu A4 + açık içerik; açık temada beyaz A4
      }).catch(function(){});
    } else {
      var im=document.createElement('img'); im.className='ed-lb-img'; im.src=src;
      if(_ck){ try{ im.style.background=_ckZeminRenk(); }catch(_){ im.style.background='#fff'; } }   // [ÇİZİM LIGHTBOX] şeffaf çizim b64 -> opak A4 zemin (tema; arkadaki blur görünmesin)
      lb.appendChild(im);
    }
    // [DÜZENLE] sağ-üstte çarpının YANINA kalem: çizim kağıdı -> çizim editörü; normal görsel -> görsel düzenleyici (kırp/yazı).
    try{
      if(srcImg && !isNaN(_bi) && !isNaN(_pp) && (_ck || _gorselDuzenleAcikMi())){
        var dz=document.createElement('button'); dz.className='ed-lb-duzenle'; dz.type='button'; dz.title=_ck?'Not kağıdını düzenle':'Görseli düzenle (Kırp / Yazı)';
        dz.innerHTML='<svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 4.5l-3 3M16 16l-.9-3.4-8.1-8.1-3 3 8.1 8.1L16 16z"/></svg>';
        dz.addEventListener('click', function(e){ e.stopPropagation(); _lightboxKapat(); setTimeout(function(){ try{ if(_ck) XE._cizimKagidiAc(_bi,_pp); else XE._gorselDuzenleAc(_bi,_pp); }catch(_){} }, 40); });
        lb.appendChild(dz);
      }
    }catch(_){}
    lb.appendChild(btn);
    lb.classList.add('acik');
    try{ window.__xEdLightboxSrc=src||''; }catch(_){}   // [RAF LB SENK] gösterilen src -> rafta o öğe silinince öksüz kalmasın (otomatik kapat)
  }
  function _lightboxKapat(){ var lb=document.getElementById('ed-lightbox'); if(lb){ lb.classList.remove('acik'); lb.innerHTML=''; } try{ window.__xEdLightboxSrc=''; }catch(_){} }
  try{ window.__xEdLightboxAc=_lightboxAc; }catch(_){}   // [YAKALAMA TEPSİSİ] çift-tık önizleme için (srcImg=null -> Görsel Düzenle butonu çıkmaz)
  try{ window.__xEdLightboxKapat=_lightboxKapat; }catch(_){}   // [RAF LB SENK] raf silme -> açık önizlemeyi kapatabilsin
  // [BÖLÜM PIN] Kullanıcı isteği: bir bölümde HERHANGİ bir alana ilk dokunuşta o BÖLÜM 1 KERE üste gelsin
  // (şeridin hemen altına); sonra aynı bölüm içinde başka alana geçince GEREKSİZ scroll olmasın (stabil).
  // -> odaklanan alanın .ed-card'ını şeridin altına hizala; kart zaten hizalıysa dokunma. Mobil kendi mantığında
  // (dokunma) -> x-mobile'da DEVRE DIŞI (bkz. [[mobil-responsive]]/[[ios-klavye-vvtop-fixed-modal]] — Android'i bozma).
  // Bayrak x_odak_ust='0' -> kapalı.
  function _odakUstKur(){
    if(window.__edOdakUst) return; window.__edOdakUst=true;
    // [UZUN BÖLÜM FIX] Masaüstünde alana TIKLAMA Y'sini yakala -> odak-pin bu noktayı görünür tutar, bölüm üstünü ZORLA almaz.
    document.addEventListener('pointerdown', function(e){ try{ if(document.documentElement.classList.contains('x-mobile')) return; var _t=e.target; if(_t&&_t.closest&&_t.closest('.ed-h2,.ed-metin,.ed-link-edit,.ed-img-pano,.ed-plat')){ window.__edTikY=e.clientY; window.__edTikTS=Date.now(); window.__edMenuRefocusTS=0; } }catch(_){} }, true);
    document.addEventListener('focusin', function(e){
      try{
        if(document.documentElement.classList.contains('x-mobile')) return;   // mobil: dokunma mantığı ayrı
        try{ if(localStorage.getItem('x_odak_ust')==='0') return; }catch(_){}
        try{ if(localStorage.getItem('x_menu_pin_muaf')!=='0' && window.__edMenuRefocusTS && (Date.now()-window.__edMenuRefocusTS)<400) return; }catch(_){}   // [MENU PIN MUAF] menü aksiyonu (Kes/Kopyala/Sil/Yapistir/bicim) programatik el.focus() -> focus-pin kaydirmasi YOK (kart yeniden-konumlanma + titreme fix); x_menu_pin_muaf='0' -> eski
        var m=document.getElementById('editorModal'); if(!m || !m.classList.contains('active')) return;
        if(document.getElementById('ed-gd-ov')) return;   // çizim editörü açıkken dokunma
        var lb=document.getElementById('ed-lightbox'); if(lb && lb.classList.contains('acik')) return;   // lightbox açıkken dokunma
        var t=e.target; if(!t || !t.closest) return;
        var ed=t.closest('.ed-h2,.ed-metin,.ed-link-edit,.ed-img-pano,.ed-plat'); if(!ed) return;
        var sc=m.querySelector('.preview-body'); if(!sc) return;
        var sr=sc.getBoundingClientRect();
        // [ŞERİT ALTINA 13l] görünür üst sınır = ayar şeridinin HEMEN ALTI + 8px (şerit preview-body üstünü kaplar).
        var _srEl=document.getElementById('editor-serit');
        var pad = _srEl ? Math.round(_srEl.getBoundingClientRect().bottom - sr.top + 8) : 118;
        if(pad<8) pad=8;
        var _ust=sr.top+pad, _alt=sr.bottom-24;   // görünür bölge [şerit-altı, gövde-altı]
        // [KISA/NORMAL BÖLÜM = ESKİ PIN — kullanıcı beğeniyor] Bölüm ekrana SIĞIYORSA eski davranış: bölüm ÜSTÜNÜ şeride
        // hizala (üste zıplat). Yalnız bölüm ekrandan UZUNSA (sığmıyor) aşağıdaki tık-noktası mantığına geç (yukarı sıçratma).
        var _kart=ed.closest('.ed-card')||ed, _kr=_kart.getBoundingClientRect();
        var _gorunurH=sr.bottom-_ust;   // şerit altındaki kullanılabilir yükseklik
        if(_kr.height <= _gorunurH+4){
          var _fark=_kr.top-_ust;
          if(Math.abs(_fark)<12) return;   // zaten pinli -> aynı bölüm içi geçişte stabil
          var _ht0=sc.scrollTop+_fark; if(_ht0<0) _ht0=0;
          try{ sc.style.overflowY='hidden'; }catch(_){}
          sc.scrollTo({top:_ht0, behavior:'smooth'});
          clearTimeout(window.__odakKilitT); window.__odakKilitT=setTimeout(function(){ try{ sc.style.overflowY=''; }catch(_){} }, 500);
          return;
        }
        // [UZUN BÖLÜM FIX] ESKİ: bölüm (kart) ÜSTÜNÜ şeride hizala -> UZUN bölümde ALTA tıklayınca EKRAN YUKARI sıçrıyordu
        // (kullanıcı: "altına tıklayınca beni yukarı atıyor"). YENİ (yalnız uzun bölüm): odaklanan NOKTA (tık Y'si; yoksa
        // imleç; yoksa alan üstü) zaten görünürse HİÇ kaydırma; yalnız şerit altında/ekran dışında gizliyse min kaydır.
        function _uygula(pTop, pBottom){
          var dy=0;
          if(pTop < _ust) dy=pTop-_ust;              // odak noktası üstte gizli -> yukarı aç (minimum)
          else if(pBottom > _alt) dy=pBottom-_alt;   // altta gizli -> aşağı aç (minimum)
          if(Math.abs(dy)<6) return;                 // zaten görünür -> OYNAMA (uzun bölümde sıçrama yok)
          var _ht=sc.scrollTop+dy; if(_ht<0) _ht=0;
          try{ sc.style.overflowY='hidden'; }catch(_){}   // native focus-scroll ile çarpışmasın
          sc.scrollTo({top:_ht, behavior:'smooth'});
          clearTimeout(window.__odakKilitT); window.__odakKilitT=setTimeout(function(){ try{ sc.style.overflowY=''; }catch(_){} }, 500);
        }
        // [AKILLI PIN 2026-12-06e] Uzun bölümde odak noktası (tık/imleç) üst kısımdaysa -> tepeye sabitleyince hâlâ
        // GÖRÜNÜR kalıyorsa bölüm ÜSTÜNÜ şeride sabitle (kısa bölüm gibi "tepeye al"); altta ise (tepeye alınca nokta
        // şerit-altı görünür alandan kaçacaksa) yalnız noktayı görünür tut -> "altına tıklayınca beni yukarı atıyor" OLMAZ.
        // Karar: noktanın kart üstünden uzaklığı (_off) <= şerit-altı kullanılabilir yükseklik -> pin; aksi halde yalnız göster.
        // Bayrak x_akilli_pin='0' -> eski (uzun bölümde hiç pin, yalnız nokta görünür).
        var _akilliPin=true; try{ _akilliPin=(localStorage.getItem('x_akilli_pin')!=='0'); }catch(_){}
        function _pinUst(){ var _kr2=_kart.getBoundingClientRect(); var _fark=_kr2.top-_ust; if(Math.abs(_fark)<12) return; var _ht=sc.scrollTop+_fark; if(_ht<0) _ht=0; try{ sc.style.overflowY='hidden'; }catch(_){} sc.scrollTo({top:_ht, behavior:'smooth'}); clearTimeout(window.__odakKilitT); window.__odakKilitT=setTimeout(function(){ try{ sc.style.overflowY=''; }catch(_){} }, 500); }
        function _karar(pTop, pBottom){ if(_akilliPin){ var _kr2=_kart.getBoundingClientRect(); var _off=pTop-_kr2.top; if(_off <= _gorunurH-24){ _pinUst(); return; } } _uygula(pTop, pBottom); }
        // TAZE tık noktası (en doğru niyet): akıllı pin -> üstse tepeye al, altsa noktayı görünür tut
        if(window.__edTikTS && (Date.now()-window.__edTikTS)<600 && window.__edTikY!=null){ _karar(window.__edTikY, window.__edTikY); return; }
        // klavye/programatik odak (tık yok) -> imleç (rAF ile otursun) ya da alanın ÜST kısmı
        requestAnimationFrame(function(){ try{
          if(document.activeElement!==ed && !(ed.contains&&ed.contains(document.activeElement))) return;   // odak değişti -> boşver
          var pTop=null, pBottom=null;
          try{ var _s=window.getSelection(); if(_s&&_s.rangeCount&&_s.anchorNode&&ed.contains(_s.anchorNode)){ var _r=_s.getRangeAt(0).getBoundingClientRect(); if(_r&&(_r.height||_r.top||_r.bottom)){ pTop=_r.top; pBottom=_r.bottom; } } }catch(_){}
          if(pTop==null){ var _er=ed.getBoundingClientRect(); pTop=_er.top; pBottom=Math.min(_er.bottom, _er.top+28); }   // imleç yok (görsel vb.) -> alanın ÜSTÜ referans (uzun alanı yukarı zorlama)
          _karar(pTop, pBottom);
        }catch(_){} });
      }catch(_){}
    });
  }
  // ===================== RAPOR-BAZLI SCROLL HAFIZASI =====================
  // Her raporun editör scroll konumunu rapor-ID'ye göre localStorage'da saklar; raporu açınca oraya götürür +
  // scrollbar'da "Burada kalmıştınız" işareti gösterir. Kaydetme: kaydırdıkça debounce'lu. Konum = ÇIPA (en üstteki
  // görünür bölümün link'i + o bölümün üstünden offset -> içerik değişse de doğru bölüme) + ham st/scrollHeight fallback.
  function _rScrollKey(id){ return 'x_ed_scroll_'+id; }
  function _rPB(){ return document.querySelector('#editorModal .preview-body'); }   // (modül düzeyi; _edPB iç kapsamda erişilemiyor)
  function _rScrollTopla(){
    try{
      var pb=_rPB(); if(!pb) return null;
      var _srEl=document.getElementById('editor-serit'); var sr=pb.getBoundingClientRect();
      var ustRef=_srEl?_srEl.getBoundingClientRect().bottom:sr.top;   // görünür üst referans (şerit altı)
      var kartlar=pb.querySelectorAll('.ed-card'); var link=null, off=0;
      for(var i=0;i<kartlar.length;i++){ var r=kartlar[i].getBoundingClientRect(); if(r.bottom>ustRef+2){   // ilk görünür bölüm
        var _b=XE.belge.birimler[+kartlar[i].getAttribute('data-i')];
        link=(_b&&_b.item&&_b.item.link)||null; off=Math.round(ustRef-r.top); break;
      } }
      return { st:Math.round(pb.scrollTop), sh:Math.round(pb.scrollHeight), link:link, off:off };
    }catch(_){ return null; }
  }
  var _rScrollT=null;
  function _rScrollKaydet(){
    try{
      if(XE.__scrollRestoring) return;   // restore sürerken KAYDETME (üzerine top/0 yazma)
      var id=''; try{ id=(window.xAktifRaporId&&window.xAktifRaporId())||''; }catch(_){} if(!id) return;
      var p=_rScrollTopla(); if(!p) return;
      localStorage.setItem(_rScrollKey(id), JSON.stringify(p));
    }catch(_){}
  }
  function _rScrollKur(){
    if(window.__edRScroll) return; window.__edRScroll=true;
    try{ var pb=_rPB(); if(pb){ pb.addEventListener('scroll', function(){ clearTimeout(_rScrollT); _rScrollT=setTimeout(_rScrollKaydet, 350); }, {passive:true});
      // [ACILIS TEPE SABIT] Kullanici raporu actiktan SONRA gercekten kaydirinca isaretle -> sonraki fresh-siz
      // re-render (canli-yenileme pollu / ekle / sil / tasi) onu tepeye geri indirmesin. Fresh ya da rapor
      // degisiminde sifirlanir. Boylece "DAIMA en ustten ac" acilis-sonrasi ikinci render-da da korunur.
      ['pointerdown','wheel','touchstart'].forEach(function(_ev){ try{ pb.addEventListener(_ev, function(){ try{ XE.__raporKaydirildi=true; }catch(_x){} }, {passive:true}); }catch(_x){} });
    } }catch(_){}
  }
  function _rScrollIsaretGizle(){ try{ clearTimeout(window.__scrMarkT); var el=document.getElementById('ed-scrmark'); if(el){ el.classList.remove('acik'); setTimeout(function(){ try{ if(el&&el.parentNode) el.remove(); }catch(_){} }, 300); } }catch(_){} }
  // kayıtlı konumun (çıpa->ham st fallback) güncel scrollTop hedefi; işarete tıklayınca buraya gidilir
  function _rHedef(pos, pb){
    try{
      if(pos && pos.link){ var kartlar=pb.querySelectorAll('.ed-card'); for(var i=0;i<kartlar.length;i++){ var _b=XE.belge.birimler[+kartlar[i].getAttribute('data-i')]; if(_b&&_b.item&&_b.item.link===pos.link){
        var _srEl=document.getElementById('editor-serit'); var sr=pb.getBoundingClientRect(); var ustRef=_srEl?_srEl.getBoundingClientRect().bottom:sr.top;
        var r=kartlar[i].getBoundingClientRect(); var h=pb.scrollTop+(r.top-ustRef)+((pos.off)||0);
        var mx=pb.scrollHeight-pb.clientHeight; if(h>mx)h=mx; if(h<0)h=0; return Math.round(h);
      } } }
    }catch(_){}
    var hedef=(pos&&pos.st!=null)?pos.st:0; var maxS=pb.scrollHeight-pb.clientHeight; if(hedef>maxS)hedef=maxS; if(hedef<0)hedef=0; return Math.round(hedef);
  }
  XE._rScrollIsaret = function(id){
    try{
      var raw=null; try{ raw=localStorage.getItem(_rScrollKey(id)); }catch(_){} if(!raw) return;
      var pos=null; try{ pos=JSON.parse(raw); }catch(_){} if(!pos) return;
      var pb=_rPB(); if(!pb) return;
      var maxS=pb.scrollHeight-pb.clientHeight; if(maxS<=40) return;   // kısa rapor -> işaret gereksiz
      var st=(pos.st!=null)?pos.st:0; if(st<6) return;                 // en üstteyse işaret yok
      _rScrollIsaretGizle();
      var sr=pb.getBoundingClientRect();
      var y=sr.top + Math.max(0,Math.min(1, st/maxS))*(sr.height-24) + 12;   // scrollbar üzerindeki konum
      var el=document.createElement('div'); el.id='ed-scrmark'; el.className='ed-scrmark';
      el.innerHTML='<span class="ed-scrmark-lbl">Burada kalmıştınız</span><span class="ed-scrmark-dot"></span>';
      el.style.top=Math.round(y)+'px'; el.style.right=Math.max(6, Math.round(window.innerWidth - sr.right + 6))+'px';
      el.title='Kaldığın konuma git';
      el.addEventListener('click', function(){ try{ XE.__raporKaydirildi=true; }catch(_x){} var _h=_rHedef(pos, pb); try{ pb.scrollTo({top:_h, behavior:'smooth'}); }catch(_){ pb.scrollTop=_h; } _rScrollIsaretGizle(); });   // [ACILIS TEPE SABIT] isarete tik = kasitli konum -> re-render tepeye indirmesin
      document.body.appendChild(el);
      setTimeout(function(){ try{ el.classList.add('acik'); }catch(_){} }, 20);   // fade-in (rAF gizli panede throttle olur -> setTimeout güvenli)
      window.__scrMarkT=setTimeout(_rScrollIsaretGizle, 6000);   // ~6sn sonra sol
    }catch(_){}
  };
  XE._rScrollRestore = function(id){
    try{
      var raw=null; try{ raw=localStorage.getItem(_rScrollKey(id)); }catch(_){}
      if(!raw){ XE.__scrollRestoring=false; return; }
      var pos=null; try{ pos=JSON.parse(raw); }catch(_){}
      if(!pos || ((pos.st==null||pos.st<4) && !pos.link)){ XE.__scrollRestoring=false; return; }   // kayıt yok / en üst -> dokunma
      var pb=_rPB(); if(!pb){ XE.__scrollRestoring=false; return; }
      // [EN ÜSTTEN AÇ] Otomatik scroll YOK: editör her zaman en üstten açılır. Yalnız "Burada kalmıştınız"
      // işaretini göster; kullanıcı tıklarsa kaldığı konuma gider. Açılış penceresinde __scrollRestoring açık
      // kalır: rapor değişiminde preview-body kısa içeriğe clamp olup scrollTop 0'a düşerken tetiklenen 'scroll'
      // olayı, YENİ raporun kayıtlı konumunu top=0 ile EZMESIN. Gerçek kullanıcı scroll'unda serbest bırakılır.
      var _iptal=false, _bitti=false;
      function _serbest(){ if(_bitti) return; _bitti=true; try{ XE.__scrollRestoring=false; }catch(_){} }
      function _kesildi(){ _iptal=true; _serbest(); _rScrollIsaretGizle(); }   // gerçek kullanıcı scroll'u -> kayıt serbest + bayat işaret gizle
      try{ pb.addEventListener('pointerdown', _kesildi, {once:true, passive:true}); pb.addEventListener('wheel', _kesildi, {once:true, passive:true}); pb.addEventListener('touchstart', _kesildi, {once:true, passive:true}); }catch(_){}
      setTimeout(_serbest, 3000);   // kullanıcı hiç dokunmasa da en geç ~3sn sonra kaydı serbest bırak
      // İşaret: SS görselleri async yüklenince scrollHeight büyür; maxS>40 olur olmaz TEK sefer göster.
      var _mTries=0, _mIv=setInterval(function(){
        _mTries++;
        if(_iptal){ clearInterval(_mIv); return; }   // kullanıcı kaydırdı -> işaret gereksiz
        try{ var _pb2=_rPB(); if(_pb2 && (_pb2.scrollHeight-_pb2.clientHeight)>40){ XE._rScrollIsaret(id); clearInterval(_mIv); return; } }catch(_){}
        if(_mTries>=25){ clearInterval(_mIv); }   // ~3sn sonra vazgeç (gerçekten kısa/boş rapor)
      }, 120);
    }catch(_){ XE.__scrollRestoring=false; }
  };
  // ===================== RENK PALETİ (Google Docs tarzı palet + özel HSV seçici) =====================
  // Editördeki TÜM renk inputlarını (input[type=color]) yakalar: tıklayınca yerel seçici yerine bu paleti açar.
  // Seçim input.value'ya yazılır + input/change tetiklenir (eski mantık korunur). Bayrak x_renk_palet='0' -> yerel seçici.
  (function(){
    if(window.xRenkPaletiAc) return;
    function _rpAcikMi(){ try{ return localStorage.getItem('x_renk_palet')!=='0'; }catch(_){ return true; } }
    // [PALET] Sistematik ızgara: 1. satır GRİ (siyah->beyaz), sütunlar GÖKKUŞAĞI (36° adım), satırlar AÇIK->KOYU.
    var PALET=(function(){
      var rows=[], grays=[]; for(var g=0;g<10;g++){ var vv=Math.round(255*g/9); grays.push(rgb2hex(vv,vv,vv)); } rows.push(grays);
      var HUES=[0,36,72,108,144,180,216,252,288,324];
      var MAIN={s:0.85,v:0.97}, VARS=[{s:0.20,v:1.0},{s:0.38,v:0.97},{s:0.56,v:0.90},{s:0.76,v:0.74},{s:0.92,v:0.55},{s:1.0,v:0.37}];
      rows.push(HUES.map(function(h){ var c=hsv2rgb(h,MAIN.s,MAIN.v); return rgb2hex(c.r,c.g,c.b); }));
      VARS.forEach(function(vr){ rows.push(HUES.map(function(h){ var c=hsv2rgb(h,vr.s,vr.v); return rgb2hex(c.r,c.g,c.b); })); });
      return rows;
    })();
    function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
    function hex2rgb(h){ h=(h||'').replace('#',''); if(h.length===3) h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; var n=parseInt(h,16); if(isNaN(n)) return {r:0,g:0,b:0}; return {r:(n>>16)&255,g:(n>>8)&255,b:n&255}; }
    function _h2(n){ n=clamp(Math.round(n),0,255).toString(16); return n.length<2?'0'+n:n; }
    function rgb2hex(r,g,b){ return '#'+_h2(r)+_h2(g)+_h2(b); }
    function rgb2hsv(r,g,b){ r/=255;g/=255;b/=255; var mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,h=0; if(d){ if(mx===r)h=((g-b)/d)%6; else if(mx===g)h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0)h+=360; } return {h:h,s:mx?d/mx:0,v:mx}; }
    function hsv2rgb(h,s,v){ var c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c,r=0,g=0,b=0; if(h<60){r=c;g=x;} else if(h<120){r=x;g=c;} else if(h<180){g=c;b=x;} else if(h<240){g=x;b=c;} else if(h<300){r=x;b=c;} else {r=c;b=x;} return {r:(r+m)*255,g:(g+m)*255,b:(b+m)*255}; }
    function ozelRenkler(){ try{ return JSON.parse(localStorage.getItem('x_ozel_renkler')||'[]'); }catch(_){ return []; } }
    function ozelEkle(hex){ try{ var a=ozelRenkler().filter(function(c){return (''+c).toLowerCase()!==(''+hex).toLowerCase();}); a.unshift(hex); a=a.slice(0,10); localStorage.setItem('x_ozel_renkler', JSON.stringify(a)); }catch(_){} }
    var _pop=null, _anchor=null;
    function kapat(){ if(_pop){ try{_pop.remove();}catch(_){} _pop=null; _anchor=null; document.removeEventListener('mousedown', _dis, true); document.removeEventListener('keydown', _esc, true); } }
    function _dis(e){ if(_pop && !_pop.contains(e.target) && e.target!==_anchor){ kapat(); } }
    function _esc(e){ if(e.key==='Escape' && _pop){ e.preventDefault(); e.stopPropagation(); kapat(); } }
    function konumla(el){ if(!_pop) return; var r=el.getBoundingClientRect(); var pw=_pop.offsetWidth||260, ph=_pop.offsetHeight||300;
      var left=r.left, top=r.bottom+6; if(left+pw>innerWidth-8) left=innerWidth-pw-8; if(left<8)left=8;
      if(top+ph>innerHeight-8) top=Math.max(8, r.top-ph-6); _pop.style.left=left+'px'; _pop.style.top=top+'px'; }
    window.xRenkPaletiAc=function(anchorEl, curColor, onPick){
      kapat(); _anchor=anchorEl;
      _pop=document.createElement('div'); _pop.className='xrp-pop';
      var h='<div class="xrp-grid">';
      for(var r=0;r<PALET.length;r++){ for(var c=0;c<PALET[r].length;c++){ var col=PALET[r][c]; h+='<button type="button" class="xrp-sw'+((curColor&&(''+curColor).toLowerCase()===col.toLowerCase())?' sec':'')+'" data-c="'+col+'" style="background:'+col+'" title="'+col+'"></button>'; } }
      h+='</div><div class="xrp-ozbas">ÖZEL</div><div class="xrp-ozrow"><button type="button" class="xrp-oz-ekle" title="Özel renk seç">+</button>';
      if(window.EyeDropper) h+='<button type="button" class="xrp-oz-damla" title="Ekrandan renk seç (damlalık)"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 3.5l3 3-8.5 8.5H5v-3z"/><path d="M12.5 4.5l1.8-1.8a1.3 1.3 0 0 1 1.9 1.9L14.5 6.5"/></svg></button>';
      var oz=ozelRenkler(); for(var i=0;i<oz.length;i++){ h+='<button type="button" class="xrp-sw xrp-ozsw" data-c="'+oz[i]+'" style="background:'+oz[i]+'" title="'+oz[i]+'"></button>'; }
      h+='</div>';
      _pop.innerHTML=h; document.body.appendChild(_pop);
      _pop.addEventListener('click', function(e){
        var sw=e.target&&e.target.closest?e.target.closest('.xrp-sw'):null;
        if(sw){ try{onPick&&onPick(sw.getAttribute('data-c'));}catch(_){} kapat(); return; }
        if(e.target&&e.target.closest&&e.target.closest('.xrp-oz-ekle')){ var cc=curColor; kapat(); ozelSeciciAc(anchorEl, cc, function(hex){ ozelEkle(hex); try{onPick&&onPick(hex);}catch(_){} }); return; }
        if(e.target&&e.target.closest&&e.target.closest('.xrp-oz-damla')&&window.EyeDropper){ try{ new EyeDropper().open().then(function(res){ ozelEkle(res.sRGBHex); try{onPick&&onPick(res.sRGBHex);}catch(_){} kapat(); }).catch(function(){}); }catch(_){} return; }
      });
      konumla(anchorEl);
      setTimeout(function(){ document.addEventListener('mousedown', _dis, true); document.addEventListener('keydown', _esc, true); }, 0);
    };
    function ozelSeciciAc(anchorEl, curColor, onPick){
      kapat();
      var rgb=hex2rgb(curColor||'#ff0000'), hsv=rgb2hsv(rgb.r,rgb.g,rgb.b);
      _pop=document.createElement('div'); _pop.className='xrp-pop xrp-ozsec';
      _pop.innerHTML=''
        +'<div class="xrp-sv"><div class="xrp-sv-sat"></div><div class="xrp-sv-val"></div><div class="xrp-sv-knob"></div></div>'
        +'<div class="xrp-mid"><div class="xrp-onizle"></div>'
        +(window.EyeDropper?'<button type="button" class="xrp-damla2" title="Damlalık"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 3.5l3 3-8.5 8.5H5v-3z"/><path d="M12.5 4.5l1.8-1.8a1.3 1.3 0 0 1 1.9 1.9L14.5 6.5"/></svg></button>':'')
        +'<div class="xrp-hue"><div class="xrp-hue-knob"></div></div></div>'
        +'<div class="xrp-inputs"><label class="xrp-lb">Onaltılık<input type="text" class="xrp-hex" maxlength="7"></label><label class="xrp-lb">K<input type="number" class="xrp-r" min="0" max="255"></label><label class="xrp-lb">Y<input type="number" class="xrp-g" min="0" max="255"></label><label class="xrp-lb">B<input type="number" class="xrp-b" min="0" max="255"></label></div>'
        +'<div class="xrp-btns"><button type="button" class="xrp-iptal">İptal</button><button type="button" class="xrp-tamam">Tamam</button></div>';
      document.body.appendChild(_pop);
      var sv=_pop.querySelector('.xrp-sv'), svKnob=_pop.querySelector('.xrp-sv-knob'), hue=_pop.querySelector('.xrp-hue'), hueKnob=_pop.querySelector('.xrp-hue-knob'), onz=_pop.querySelector('.xrp-onizle'), hexI=_pop.querySelector('.xrp-hex'), rI=_pop.querySelector('.xrp-r'), gI=_pop.querySelector('.xrp-g'), bI=_pop.querySelector('.xrp-b');
      var H=hsv.h, S=hsv.s, V=hsv.v;
      function cur(){ var c=hsv2rgb(H,S,V); return {r:Math.round(c.r),g:Math.round(c.g),b:Math.round(c.b)}; }
      function uygula(src){
        var hr=hsv2rgb(H,1,1); _pop.querySelector('.xrp-sv-sat').style.background='linear-gradient(to right,#fff,'+rgb2hex(hr.r,hr.g,hr.b)+')';
        svKnob.style.left=(S*100)+'%'; svKnob.style.top=((1-V)*100)+'%'; hueKnob.style.left=(H/360*100)+'%';
        var c=cur(), hex=rgb2hex(c.r,c.g,c.b); onz.style.background=hex; svKnob.style.background=hex;
        if(src!=='hex') hexI.value=hex; if(src!=='rgb'){ rI.value=c.r; gI.value=c.g; bI.value=c.b; }
      }
      function svSet(e){ var r=sv.getBoundingClientRect(); S=clamp((e.clientX-r.left)/r.width,0,1); V=clamp(1-(e.clientY-r.top)/r.height,0,1); uygula(); }
      sv.addEventListener('pointerdown', function(e){ e.preventDefault(); try{sv.setPointerCapture(e.pointerId);}catch(_){} svSet(e); var mv=function(ev){svSet(ev);}, up=function(){ sv.removeEventListener('pointermove',mv); sv.removeEventListener('pointerup',up); }; sv.addEventListener('pointermove',mv); sv.addEventListener('pointerup',up); });
      function hueSet(e){ var r=hue.getBoundingClientRect(); H=clamp((e.clientX-r.left)/r.width,0,1)*360; uygula(); }
      hue.addEventListener('pointerdown', function(e){ e.preventDefault(); try{hue.setPointerCapture(e.pointerId);}catch(_){} hueSet(e); var mv=function(ev){hueSet(ev);}, up=function(){ hue.removeEventListener('pointermove',mv); hue.removeEventListener('pointerup',up); }; hue.addEventListener('pointermove',mv); hue.addEventListener('pointerup',up); });
      hexI.addEventListener('input', function(){ var v=this.value.trim(); if(!/^#?[0-9a-fA-F]{6}$/.test(v)&&!/^#?[0-9a-fA-F]{3}$/.test(v)) return; var rr=hex2rgb(v), hh=rgb2hsv(rr.r,rr.g,rr.b); H=hh.h;S=hh.s;V=hh.v; uygula('hex'); });
      function rgbChange(){ var rr=clamp(+rI.value||0,0,255),gg=clamp(+gI.value||0,0,255),bb=clamp(+bI.value||0,0,255); var hh=rgb2hsv(rr,gg,bb); H=hh.h;S=hh.s;V=hh.v; uygula('rgb'); }
      rI.addEventListener('input',rgbChange); gI.addEventListener('input',rgbChange); bI.addEventListener('input',rgbChange);
      var dm2=_pop.querySelector('.xrp-damla2'); if(dm2&&window.EyeDropper) dm2.addEventListener('click', function(){ try{ new EyeDropper().open().then(function(res){ var rr=hex2rgb(res.sRGBHex), hh=rgb2hsv(rr.r,rr.g,rr.b); H=hh.h;S=hh.s;V=hh.v; uygula(); }).catch(function(){}); }catch(_){} });
      _pop.querySelector('.xrp-iptal').addEventListener('click', kapat);
      _pop.querySelector('.xrp-tamam').addEventListener('click', function(){ var c=cur(); try{onPick&&onPick(rgb2hex(c.r,c.g,c.b));}catch(_){} kapat(); });
      uygula(); konumla(anchorEl);
      setTimeout(function(){ document.addEventListener('mousedown', _dis, true); document.addEventListener('keydown', _esc, true); try{hexI.focus();hexI.select();}catch(_){} }, 0);
    }
    function _hedefMi(inp){ try{ return inp && inp.tagName==='INPUT' && inp.type==='color' && (inp.closest('#editorModal')||inp.closest('.ed-gd-ov')||inp.closest('#ed-rt-panel')); }catch(_){ return false; } }   // [RENK PALETİ] sağ-tık menüsü (#ed-rt-panel body'de, editorModal dışı) de ana paleti açsın
    document.addEventListener('mousedown', function(e){
      if(!_rpAcikMi()) return;
      var inp=e.target && e.target.closest ? e.target.closest('input[type=color]') : null;
      if(!_hedefMi(inp)) return;
      e.preventDefault(); e.stopPropagation();
      xRenkPaletiAc(inp, inp.value, function(hex){ inp.value=hex; try{ inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new Event('change',{bubbles:true})); }catch(_){} });
    }, true);
    document.addEventListener('click', function(e){   // bazı tarayıcılarda yerel seçici click'te açılır -> engelle (palet mousedown'da açıldı)
      if(!_rpAcikMi()) return;
      var inp=e.target && e.target.closest ? e.target.closest('input[type=color]') : null;
      if(_hedefMi(inp)){ e.preventDefault(); e.stopPropagation(); }
    }, true);
  })();
  // [TAM EKRAN] Üst çubuk butonu -> tarayıcı tam ekranı (editör/panel ekranını kaplar). Tekrar/ESC ile çıkılır.
  XE.tamEkran = function(){
    try{
      var fs=document.fullscreenElement||document.webkitFullscreenElement;
      if(!fs){ var de=document.documentElement; (de.requestFullscreen||de.webkitRequestFullscreen||function(){}).call(de); }
      else { (document.exitFullscreen||document.webkitExitFullscreen||function(){}).call(document); }
    }catch(e){}
  };
  function _tamEkranIkonGuncelle(){
    var b=document.getElementById('ed-ik-tamekran-btn'); if(!b) return;
    var fs=!!(document.fullscreenElement||document.webkitFullscreenElement);
    b.title=fs?'Tam ekrandan çık (ESC)':'Tam ekran';
    b.innerHTML=fs
      ? '<svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5H7.5V3.5"/><path d="M16.5 7.5H12.5V3.5"/><path d="M3.5 12.5H7.5V16.5"/><path d="M16.5 12.5H12.5V16.5"/></svg>'
      : '<svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 3.5H3.5V7.5"/><path d="M12.5 3.5H16.5V7.5"/><path d="M7.5 16.5H3.5V12.5"/><path d="M12.5 16.5H16.5V12.5"/></svg>';
  }
  function _tamEkranKur(){
    if(!window.__edFsKur){ window.__edFsKur=true;
      document.addEventListener('fullscreenchange', _tamEkranIkonGuncelle);
      document.addEventListener('webkitfullscreenchange', _tamEkranIkonGuncelle);
    }
    _tamEkranIkonGuncelle();   // açılışta mevcut duruma göre ikon
  }
  // [SAYFA NO] Şeritteki "Sayfa no" menüsünü doldurur (butona tıklayınca açılır; bağlama _panelCiz post-render'da).
  // Değerler gizli backing input'lara (pn_on/pn_pos/pn_align/pn_fmt) yazılır -> xBuildStyleOpts -> docx. Yalnız Word çıktısı.
  function _sayfaNoMenuCiz(){
    var m=document.getElementById('ed-sayfano-menu'); if(!m) return;
    function g(id,d){ var e=document.getElementById(id); return e?(e.type==='checkbox'?e.checked:e.value):d; }
    var on=!!g('pn_on',false), pos=g('pn_pos','footer'), al=g('pn_align','right'), fmt=g('pn_fmt','plain');
    function grp(baslik, key, cur, secs){ var s='<div class="ed-sn-grp'+(on?'':' pasif')+'"><div class="ed-sn-lbl">'+baslik+'</div><div class="ed-sn-opts">'; for(var i=0;i<secs.length;i++){ s+='<button type="button" class="ed-sn-opt'+(cur===secs[i][0]?' aktif':'')+'" data-k="'+key+'" data-v="'+secs[i][0]+'">'+secs[i][1]+'</button>'; } return s+'</div></div>'; }
    var h='';
    h+='<label class="ed-sn-on-row"><input type="checkbox" class="ed-sn-on"'+(on?' checked':'')+'> Sayfa numarası (Word çıktısı)</label>';
    h+='<div class="ed-sn-sep"></div>';
    h+=grp('Konum','pos',pos,[['footer','Altta'],['header','Üstte']]);
    h+=grp('Hizalama','align',al,[['left','Sol'],['center','Orta'],['right','Sağ']]);
    h+=grp('Biçim','fmt',fmt,[['plain','1'],['sayfa','Sayfa 1'],['xofn','1 / N']]);
    m.innerHTML=h;
    var cb=m.querySelector('.ed-sn-on'); if(cb) cb.addEventListener('change', function(){ XE._sayfaNoUygula('on', cb.checked); });
    m.querySelectorAll('.ed-sn-opt').forEach(function(b){ b.addEventListener('click', function(e){ e.stopPropagation(); XE._sayfaNoUygula(b.getAttribute('data-k'), b.getAttribute('data-v')); }); });
  }
  XE._sayfaNoUygula = function(prop, v){
    XE._pushUndo();
    var map={on:'pn_on', pos:'pn_pos', align:'pn_align', fmt:'pn_fmt'}, id=map[prop]; if(!id) return;
    var el=document.getElementById(id); if(el){ if(el.type==='checkbox') el.checked=!!v; else el.value=v; }
    if(typeof window.xSaveStyles==='function'){ try{ window.xSaveStyles(); }catch(_){} }
    try{ window.__xPoolDirty=true; }catch(_){}
    XE._dirty=true;
    _sayfaNoMenuCiz();   // menüyü tazele (aktif durum + pasif/aktif)
  };

  var CSS = `
#editorModal.modal{align-items:stretch;justify-content:stretch;background:#fff;backdrop-filter:none;padding:0;}
#editorModal .preview-modal-content{width:100%;max-width:none;height:100vh;border:0;border-radius:0;box-shadow:none;animation:none;}
#editorModal .preview-body{display:block;overflow-y:auto;overflow-x:hidden;overscroll-behavior:none;scroll-padding-top:118px;scrollbar-gutter:auto;scrollbar-width:thin;scrollbar-color:#b6c0cb #eef1f4;}
/* GÖRÜNÜR/KALICI scroll çubuğu (editör uzun; overlay-scrollbar gizli kalıyordu -> kullanıcı kaydırabildiğini görmüyordu) */
#editorModal .preview-body::-webkit-scrollbar{width:13px;height:13px;}
#editorModal .preview-body::-webkit-scrollbar-track{background:#eef1f4;}
#editorModal .preview-body::-webkit-scrollbar-thumb{background:#b6c0cb;border-radius:8px;border:3px solid #eef1f4;background-clip:padding-box;min-height:40px;}
#editorModal .preview-body::-webkit-scrollbar-thumb:hover{background:#8a94a0;background-clip:padding-box;border:3px solid #eef1f4;}
/* [SCROLLBAR KART SAYACI] sağ-kenar (scrollbar) mousedown -> "kaçıncı / toplam" + git paneli (body'ye eklenir, masaüstü) */
.ed-scrnav{position:fixed;z-index:2147483000;display:none;background:#ffffff;border:1px solid #d7dee6;border-radius:11px;padding:7px 10px;box-shadow:0 8px 28px rgba(0,0,0,.20);font-family:inherit;}
.ed-scrnav.acik{display:block;}
.ed-scrnav-say{display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:800;color:#1565c0;white-space:nowrap;font-variant-numeric:tabular-nums;}
.ed-scrnav-inp{width:42px;padding:3px 4px;border:1px solid #cfd8e0;border-radius:7px;font-size:14px;font-weight:800;text-align:center;color:#1565c0;background:#fff;-moz-appearance:textfield;font-variant-numeric:tabular-nums;}
.ed-scrnav-inp:focus{outline:none;border-color:#1565c0;background:rgba(21,101,192,.06);}
.ed-scrnav-inp::-webkit-outer-spin-button,.ed-scrnav-inp::-webkit-inner-spin-button{-webkit-appearance:none;margin:0;}
.ed-scrnav-ap{color:#8a94a0;font-weight:700;}
.ed-scrnav-top{color:#1565c0;}
body:not(.light-theme) .ed-scrnav{background:#17212e;border-color:#2f5f8a;box-shadow:0 8px 28px rgba(0,0,0,.5);}
body:not(.light-theme) .ed-scrnav-say,body:not(.light-theme) .ed-scrnav-top{color:#6fb4ef;}
.ed-scrmark{position:fixed;z-index:2147483200;display:flex;align-items:center;gap:7px;background:#1565c0;color:#fff;font-family:inherit;font-size:12px;font-weight:700;padding:5px 11px;border-radius:999px;box-shadow:0 5px 18px rgba(0,0,0,.32);cursor:pointer;opacity:0;transform:translateX(10px);transition:opacity .25s ease,transform .25s ease;white-space:nowrap;letter-spacing:.2px;}
.ed-scrmark.acik{opacity:1;transform:translateX(0);}
.ed-scrmark:hover{background:#1457a8;}
.ed-scrmark-dot{width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.35);flex:none;}
body:not(.light-theme) .ed-scrnav-inp{background:#0f1621;border-color:#2f5f8a;color:#6fb4ef;}
body:not(.light-theme) .ed-scrnav-ap{color:#5a6b7a;}
/* [LİNK ÖNİZLEME] Editörde X tweet linki üzerinde 2sn bekleyince X embed (iframe) popover'ı (body'ye eklenir, masaüstü) */
.x-link-onizle{position:fixed;z-index:2147483000;width:400px;max-width:calc(100vw - 16px);background:#fff;border:1px solid #d7dee6;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,.22);overflow:hidden;display:none;}
.x-link-onizle.acik{display:block;}
.x-link-onizle .x-lo-frame{display:block;width:100%;height:220px;border:0;background:transparent;transition:opacity .15s ease;}
.x-link-onizle .x-lo-yuk{display:flex;align-items:center;gap:8px;padding:14px 16px;font-size:13px;color:#536471;}
.x-link-onizle .x-lo-spin{width:16px;height:16px;flex:0 0 auto;border:2px solid #cfd8e0;border-top-color:#1565c0;border-radius:50%;animation:xloSpin .8s linear infinite;}
@keyframes xloSpin{to{transform:rotate(360deg);}}
body:not(.light-theme) .x-link-onizle{background:#15202b;border-color:#2f3b47;box-shadow:0 10px 34px rgba(0,0,0,.55);}
body:not(.light-theme) .x-link-onizle .x-lo-yuk{color:#8899a6;}
#editorModal .ed-serit{position:sticky;top:0;z-index:5;background:linear-gradient(#ffffff,#f2f5f9);border-bottom:1px solid #d0d7de;padding:10px 16px;box-shadow:0 1px 4px rgba(16,24,40,0.05);}
#editorModal .ed-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;}
#editorModal .ed-tab{border:1px solid #d7dde3;background:#fff;color:#3a4654;border-radius:8px;padding:5px 14px;font-size:12px;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s;}
#editorModal .ed-tab:hover{background:#eef5ff;border-color:#9ec5f0;}
#editorModal .ed-tab.aktif{background:#1565c0;color:#fff;border-color:#1565c0;box-shadow:0 1px 3px rgba(21,101,192,0.35);}
#editorModal .ed-panel{display:flex;gap:9px;flex-wrap:wrap;align-items:center;}
/* [ŞERİT GRUPLARI] Word gibi ayraçlı gruplar: her grup kendi içinde sıkı, gruplar arası dikey çizgi. */
#editorModal .ed-grp{display:inline-flex;align-items:center;gap:7px;padding-right:12px;border-right:1px solid #bcc6d1;min-height:30px;}
#editorModal .ed-grp:last-child{border-right:none;padding-right:0;}
/* [TOOLTIP] #ed-tip CSS'i html_template.html ana <style>'ına TAŞINDI (token-tabanlı, tema-uyumlu, her sayfa yükte hazır). Burada tekrar TANIMLANMAZ (çift-tanım tema'yı ezerdi). */
#editorModal .ed-panel label{display:flex;align-items:center;gap:5px;font-size:11px;color:#57606a;font-weight:600;}
#editorModal .ed-panel select,#editorModal .ed-panel input[type=number]{font-size:12px;padding:4px 6px;border:1px solid #d0d7de;border-radius:7px;color:#15202b;background:#fff;height:30px;box-sizing:border-box;}
#editorModal .ed-panel select:focus,#editorModal .ed-panel input:focus{outline:none;border-color:#1565c0;box-shadow:0 0 0 2px rgba(21,101,192,0.15);}
/* [SATIR ARALIĞI] Word benzeri açılır menü (sayılar + altında paragraf önce/sonra boşluk). */
#editorModal .ed-ls{position:relative;display:inline-flex;}
#editorModal .ed-ls-btn{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border:1px solid #d0d7de;border-radius:7px;background:#fff;color:#3a4654;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;}
#editorModal .ed-ls-btn:hover{background:#eef5ff;border-color:#9ec5f0;}
#editorModal .ed-ls-btn b{color:#15202b;}
#editorModal .ed-ls-ok{color:#8a94a0;font-size:10px;}
#editorModal .ed-ls-menu{position:absolute;top:34px;left:0;z-index:30;min-width:230px;background:#fff;border:1px solid #d0d7de;border-radius:10px;box-shadow:0 8px 24px rgba(16,24,40,0.16);padding:5px;}
#editorModal .ed-ls-opt{display:flex;align-items:center;gap:7px;width:100%;text-align:left;border:none;background:transparent;color:#334;font-size:12px;font-weight:600;padding:7px 10px;border-radius:6px;cursor:pointer;white-space:nowrap;box-sizing:border-box;}
#editorModal .ed-ls-opt:hover{background:#eef5ff;}
#editorModal .ed-ls-tik{display:inline-flex;width:14px;justify-content:center;color:#1565c0;font-weight:800;}
#editorModal .ed-ls-sep{height:1px;background:#e3e8ee;margin:5px 4px;}
/* [SAYFA NO] Üst çubuk "Sayfa no" açılır menüsü (aç/kapa + konum + hizalama + biçim). */
#editorModal .ed-sn{position:relative;display:inline-flex;}
#editorModal .ed-sn-menu{position:absolute;top:36px;left:0;z-index:40;min-width:236px;background:#fff;border:1px solid #d0d7de;border-radius:11px;box-shadow:0 10px 30px rgba(16,24,40,0.2);padding:11px 12px;color:#15202b;text-align:left;}
#editorModal .ed-sn-on-row{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:#15202b;cursor:pointer;}
#editorModal .ed-sn-on-row input{width:15px;height:15px;cursor:pointer;}
#editorModal .ed-sn-sep{height:1px;background:#e3e8ee;margin:9px 0;}
#editorModal .ed-sn-grp{margin:9px 0;}
#editorModal .ed-sn-lbl{font-size:10px;font-weight:700;color:#8a94a0;text-transform:uppercase;letter-spacing:.5px;margin-bottom:5px;}
#editorModal .ed-sn-opts{display:flex;gap:5px;flex-wrap:wrap;}
#editorModal .ed-sn-opt{border:1px solid #d7dde3;background:#fff;color:#3a4654;border-radius:7px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer;transition:background .1s,border-color .1s;}
#editorModal .ed-sn-opt:hover{background:#eef5ff;border-color:#9ec5f0;}
#editorModal .ed-sn-opt.aktif{background:#1565c0;color:#fff;border-color:#1565c0;}
#editorModal .ed-sn-grp.pasif{opacity:.4;}
#editorModal .ed-panel input[type=color]{width:30px;height:30px;padding:0;border:1px solid #d0d7de;border-radius:7px;background:#fff;cursor:pointer;}
/* [BAĞLAM] Font'un solunda "şu an düzenlenen öğe" göstergesi (etiket) / başlık türü açılır menüsü. */
/* [ŞERİT SABİT HİZA] Etiket metni (Başlık/Link/Metin/Platform Adı) farklı genişlikte -> şerit kayıyordu.
   Sabit genişlik + ORTALI metin -> "Font" ve sonrası DAİMA aynı yatay konumda kalır, yalnız etiket değişir. */
#editorModal .ed-ctx{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;box-sizing:border-box;width:106px;flex:none;padding:0 10px;margin-right:4px;border:1px solid #cfe0f5;background:#eef5ff;border-radius:7px;font-size:13px;font-weight:700;color:#1565c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#editorModal .ed-ctx-sel{font-weight:600;}
#editorModal .ed-ctx-sel .ed-ctx-ad{color:#57606a;font-weight:700;}
#editorModal .ed-ctx select{height:24px;padding:2px 4px;border:1px solid #cfe0f5;border-radius:6px;background:#fff;color:#15202b;font-size:12px;font-weight:600;cursor:pointer;}
#editorModal .ed-ctx select:focus{outline:none;border-color:#1565c0;box-shadow:0 0 0 2px rgba(21,101,192,0.15);}
#editorModal .ed-biu{display:inline-flex;gap:3px;padding:2px;background:#eaeef3;border-radius:8px;}
#editorModal .ed-tgl{position:relative;display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;border-radius:6px;cursor:pointer;color:#3a4654;transition:background .1s;}
#editorModal .ed-tgl input{position:absolute;opacity:0;width:0;height:0;margin:0;}
#editorModal .ed-tgl span{font-size:14px;line-height:1;}
#editorModal .ed-tgl-b span{font-weight:800;}
#editorModal .ed-tgl-i span{font-style:italic;font-family:Georgia,'Times New Roman',serif;}
#editorModal .ed-tgl-u span{text-decoration:underline;}
#editorModal .ed-tgl-s span{text-decoration:line-through;}
#editorModal .ed-tgl:hover{background:#d9e2ec;}
#editorModal .ed-tgl:has(input:checked){background:#1565c0;color:#fff;box-shadow:0 1px 2px rgba(21,101,192,0.4);}
/* İkon+METİN toggle (Link üstte / Başlıksız): numaralandırma gibi aç/kapa buton ama metinli. */
#editorModal .ed-tgl-metinli{width:auto;padding:0 11px;gap:6px;border:1px solid #d7dde3;background:#f6f8fa;}
#editorModal .ed-tgl-metinli span{font-size:11px;font-weight:600;line-height:1;}
#editorModal .ed-tgl-metinli:hover:not(:has(input:checked)){background:#eef5ff;}
#editorModal .ed-tgl-metinli:has(input:checked){background:#1565c0;border-color:#1565c0;color:#fff;}
#editorModal .ed-chk{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#57606a;font-weight:600;padding:5px 8px;border:1px solid #d7dde3;border-radius:7px;background:#fff;cursor:pointer;}
#editorModal .ed-chk:has(input:checked){background:#eef5ff;border-color:#9ec5f0;color:#1565c0;}
#editorModal .ed-chk input{cursor:pointer;}
#editorModal .ed-hiza{display:inline-flex;gap:3px;padding:2px;background:#eaeef3;border-radius:8px;}
#editorModal .ed-hb{display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;border:none;background:transparent;color:#3a4654;border-radius:6px;cursor:pointer;padding:0;transition:background .1s;}
#editorModal .ed-hb:hover{background:#d9e2ec;}
#editorModal .ed-hb.aktif{background:#1565c0;color:#fff;box-shadow:0 1px 2px rgba(21,101,192,0.4);}
#editorModal .ed-tgl-num svg,#editorModal .ed-hb svg,#editorModal .ed-tut svg,#editorModal .ed-kume-kalem svg{display:block;}
#editorModal .ed-root{padding:12px 18px 28px;color:#15202b;}
#editorModal .ed-plat{border-bottom:2px solid #d0d7de;padding-bottom:5px;margin:20px 0 10px;scroll-margin-top:118px;cursor:pointer;border-radius:5px;transition:background .1s;}
#editorModal .ed-plat:hover{background:rgba(21,101,192,0.06);}
#editorModal .ed-plat:first-child{margin-top:4px;}
#editorModal .ed-card{position:relative;background:#f6f8fa;border:1px solid #d0d7de;border-radius:12px;padding:14px 16px;margin:0 0 12px;scroll-margin-top:118px;}
#editorModal .ed-card.ed-tray-ust{box-shadow:0 -4px 0 -1px #1d9bf0;}   /* [TEPSİ SÜRÜKLE-BIRAK] bu bölümün ÜSTÜNE bırakılacak */
#editorModal .ed-card.ed-tray-alt{box-shadow:0 4px 0 -1px #1d9bf0;}    /* [TEPSİ SÜRÜKLE-BIRAK] en sona (son bölümün altına) bırakılacak */
#editorModal .ed-card.ed-bolum-vurgu,#editorModal .ed-plat.ed-bolum-vurgu{animation:edBolumVurgu 1.5s ease;}
@keyframes edBolumVurgu{0%{box-shadow:0 0 0 3px rgba(29,155,240,0);}16%{box-shadow:0 0 0 3px rgba(29,155,240,.9);}62%{box-shadow:0 0 0 3px rgba(29,155,240,.75);}100%{box-shadow:0 0 0 3px rgba(29,155,240,0);}}
/* [BÖLÜM SIRALA] kart sağ-üst kümesi: [▲ sıra-no ▼] + ✕ Sil */
#editorModal .ed-kart-ust{position:absolute;top:9px;right:12px;z-index:2;display:flex;align-items:center;gap:7px;}
#editorModal .ed-sira{display:inline-flex;align-items:center;gap:2px;background:#eef1f4;border:1px solid #dfe4ea;border-radius:8px;padding:2px;opacity:.22;transition:opacity .12s;}
#editorModal .ed-card:hover .ed-sira{opacity:.5;}
#editorModal .ed-sira:hover,#editorModal .ed-sira:focus-within{opacity:1;}
#editorModal .ed-sira-btn{width:20px;height:22px;border:none;background:transparent;color:#3a4654;border-radius:5px;cursor:pointer;font-size:9px;line-height:1;padding:0;display:inline-flex;align-items:center;justify-content:center;}
#editorModal .ed-sira-btn:hover:not([disabled]){background:#d9e2ec;}
#editorModal .ed-sira-btn[disabled]{opacity:.3;cursor:default;}
#editorModal .ed-sira-no{width:34px;height:22px;border:1px solid #cfd7df;border-radius:5px;text-align:center;font-size:12px;font-weight:600;color:#15202b;background:#fff;padding:0 2px;box-sizing:border-box;-moz-appearance:textfield;}
#editorModal .ed-sira-no::-webkit-outer-spin-button,#editorModal .ed-sira-no::-webkit-inner-spin-button{-webkit-appearance:none;margin:0;}
#editorModal .ed-del{width:26px;height:24px;border:1px solid var(--border-color, rgba(136,153,166,0.3));border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;background:var(--bg-card);color:var(--text-secondary, #8899a6);padding:0;transition:all .12s ease;}   /* [SIL=COP KUTUSU] galeri .x-gal-ikon gibi NOTR (kart-zemin, ikincil renk, ince cerceve); surekli kirmizi DEGIL */
#editorModal .ed-del:hover{color:#e0245e;border-color:#e0245e;}   /* [SIL=COP KUTUSU] uzerine gelince ikon+cerceve KIRMIZI (galeri .x-gal-sil:hover gibi) */
#editorModal .ed-del svg{width:15px;height:15px;display:block;}
#editorModal .ed-tepsiye{width:26px;height:24px;border:1px solid var(--border-color, rgba(136,153,166,0.3));border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;background:var(--bg-card);color:var(--text-secondary, #8899a6);padding:0;opacity:.3;transition:opacity .12s,background .12s,color .12s,border-color .12s;}   /* [TEPSİYE TAŞI] .ed-tam-btn gibi: silik (opacity:.3), kart-hover-da belirir, buton-hover-da tam+MAVİ */
#editorModal .ed-card:hover .ed-tepsiye{opacity:.62;}
#editorModal .ed-tepsiye:hover{opacity:1;color:#1565c0;border-color:#9ec3ea;background:#eef5ff;}
#editorModal .ed-tepsiye svg{width:15px;height:15px;display:block;}
body:not(.light-theme) #editorModal .ed-tepsiye{background:#1b2735;color:#c5cfda;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-tepsiye:hover{background:#22384f;color:#8fc2f2;border-color:#3a5674;}
/* [TAM EKRAN ÖĞE] kart sağ-üstünde ikon buton (sıralama ile Sil arası) -> tek-öğe tam ekran odak modu */
#editorModal .ed-tam-btn{width:28px;height:26px;border:1px solid #cfd7df;background:#fff;color:#3a4654;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;opacity:.3;transition:opacity .12s,background .12s,color .12s,border-color .12s;}
#editorModal .ed-card:hover .ed-tam-btn{opacity:.62;}
#editorModal .ed-tam-btn:hover{opacity:1;background:#eef5ff;color:#1565c0;border-color:#9ec3ea;}
#editorModal.ed-tek-oge .ed-tam-btn{opacity:1;background:#1565c0;color:#fff;border-color:#1565c0;}
body:not(.light-theme) #editorModal .ed-tam-btn{background:#1b2735;color:#c5cfda;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-tam-btn:hover{background:#22384f;color:#8fc2f2;border-color:#3a5674;}
html.x-tamekran-kapali #editorModal .ed-tam-btn{display:none;}
#editorModal.ed-tek-oge .ed-root>.ed-ekle-zon,#editorModal.ed-tek-oge .ed-root>.ed-plat,#editorModal.ed-tek-oge .ed-root>.ed-line{display:none!important;}   /* [TAM EKRAN] ekleme zonları + platform başlığı + grup ayraç çizgisi (tek kart görünümünde anlamsız) gizli */
#editorModal.ed-tek-oge .ed-root>.ed-card{display:none;}
#editorModal.ed-tek-oge .ed-root>.ed-card.ed-tek{display:block;}   /* [TAM EKRAN GENIŞLİK] ana editördeki kart genişliğinin AYNISI: max-width cap YOK -> .ed-root'u (tam modal genişliği − padding) doldurur (normal .ed-card margin:0 0 12px miras) */
/* [TAM EKRAN BÖLÜM = A4 GÖRÜNÜMÜ] YALNIZ tam ekran bölüm: kart = A4 kağıdı (beyaz), arkası = A4 çevresindeki açık gri (çizim .ed-gd-tuval-sar gibi) */
#editorModal.ed-tek-oge.modal{background:#e9edf3;}
#editorModal.ed-tek-oge .preview-body{background:#e9edf3;}
#editorModal.ed-tek-oge .ed-card.ed-tek{background:#ffffff;border-color:#dfe4ea;box-shadow:0 1px 8px rgba(16,24,40,0.07);}
body:not(.light-theme) #editorModal.ed-tek-oge.modal{background:#2b3440;}
body:not(.light-theme) #editorModal.ed-tek-oge .preview-body{background:#2b3440;}
body:not(.light-theme) #editorModal.ed-tek-oge .ed-card.ed-tek{background:#17212e;border-color:#2c3a4a;box-shadow:0 1px 8px rgba(0,0,0,0.25);}
#editorModal.ed-tek-oge .ed-root{padding-top:14px;}
/* [TAM EKRAN ÖĞE] odak modu = çizim editörü gibi TEMİZ tam ekran: rapor başlığı gizli, üstte yalnız (metne göre) şerit + köşede çıkış X */
#editorModal.ed-tek-oge .modal-header{display:none;}
#editorModal.ed-tek-oge .ed-card.ed-tek .ed-kart-ust{display:none;}
#editorModal.ed-tek-oge .ed-serit{padding-right:232px;}
/* [GRI SERIT YOK] Bolum tam-ekranda (ed-tek-oge) scroll'u toolbar'in ALTINA al (cizim editoru gibi): preview-body flex-kolon + scroll ETMEZ -> toolbar (#editor-serit) TAM GENISLIK = ust koyu bar en saga kadar gider, sag ustteki gri scrollbar-gutter seridi YOK. Scroll #editor-root'ta (toolbar ALTINDAN baslar) -> bolum karti asagi buyuyunce scrollbar yine calisir. YALNIZ fullscreen; normal rapor editoru (preview-body scroll + sticky serit) DEGISMEZ. */
#editorModal.ed-tek-oge .preview-body{display:flex;flex-direction:column;overflow:hidden;scrollbar-gutter:auto;}
#editorModal.ed-tek-oge #editor-serit{position:static;flex:0 0 auto;}
#editorModal.ed-tek-oge #editor-root{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable;scroll-padding-top:10px;scrollbar-color:#3a4a5c transparent;}
/* editor-root reserved gutter (stable) icerik zeminiyle KAYNASIR -> kisa bolumde gorunur iz YOK; thumb yalniz gercekten kayarken (icerik tasarsa) belirir. Acik temada da uyumlu. */
/* [SCROLLBAR GEREKINCE] Mobilde stable ayrilan serit cihazda gorunur iz birakiyordu -> auto: yer ayirma YOK, iOS/Android overlay scrollbar YALNIZ kayarken belirir (icerik sigarsa hic gorunmez). Masaustu stable kalir (serit gorunmez + icerik kaymaz). */
html.x-mobile #editorModal.ed-tek-oge #editor-root{scrollbar-gutter:auto;scrollbar-width:none;}
/* [SCROLLBAR GEREKINCE v2] Mobilde #editor-root scrollbar'ini GIZLE: iOS'ta scrollbar-gutter yok sayilir + ::-webkit-scrollbar width:11px bos bolumde bile serit/iz birakiyordu -> dokunarak kaydirma zaten var, gorunur cubuga gerek yok (boş bölümde gereksiz scrollbar sikayeti). Masaustu degismez. */
html.x-mobile #editorModal.ed-tek-oge #editor-root::-webkit-scrollbar{width:0;height:0;display:none;}
#editorModal.ed-tek-oge #editor-root::-webkit-scrollbar{width:11px;height:11px;}
#editorModal.ed-tek-oge #editor-root::-webkit-scrollbar-track{background:transparent;}
#editorModal.ed-tek-oge #editor-root::-webkit-scrollbar-thumb{background:rgba(136,153,166,.45);border-radius:6px;border:3px solid transparent;background-clip:padding-box;min-height:40px;}
#editorModal.ed-tek-oge #editor-root::-webkit-scrollbar-thumb:hover{background:rgba(136,153,166,.7);background-clip:padding-box;border:3px solid transparent;}
/* [TAM EKRAN SAĞ ÜST = ÇİZİM] çizim editörünün sağ üst grubunun (.ed-gd-sag) birebir aynısı: Geri / İleri / Sil (mini) + Vazgeç (gri X) + Kaydet (mavi disket, ico). Butonlar çizim editörünün .ed-gd-mini/.ed-gd-btn/.ed-gd-ico/.ed-gd-vaz/.ed-gd-kaydet sınıflarını yeniden kullanır → aynı görünüm + tema duyarlı + disabled stili. Konteyner sağ üstte sabit, şeride binmesin diye şeride padding-right verildi. */
#ed-tam-sag{display:none;position:absolute;top:9px;right:12px;z-index:47;align-items:center;gap:8px;}   /* [IKON STANDART] sag grup cizimdeki .ed-gd-sag ile AYNI konum: right:12px (cizim toolbar .ed-gd-ust padding-right:12 ile ayni) -> cizim/bolum sag ikon baslangici BIREBIR; butonlar zaten ayni sinif (ed-gd-mini/ed-gd-kaydet 39/38/34, gap 8) */
#editorModal.ed-tek-oge #ed-tam-sag{display:inline-flex;}
#ed-tam-sag>button{box-shadow:0 2px 9px rgba(0,0,0,.16);}
/* [N/P] bölüm tam ekranda sağ altta anlık sıra no — ÇİZİM editörü zoom çubuğundaki sayı (.ed-gd-zoom+.ed-gd-zsira) ile BİREBİR: bg 0.74 (açık tema 0.92+gölge), radius 11, opacity .26->1, blur, right:14 bottom:14, 12px/700, letter .2px, padding 4px 11px (sayı sağ kenarı aynı ~25px); + min-height 38px (zoom butonu 30 + 4*2 padding = zoom hapı yüksekliği) -> sayı DİKEY konumu da birebir (mod değişince zıplamaz) */
#ed-tam-sira{display:none;align-items:center;justify-content:center;box-sizing:border-box;min-height:38px;position:absolute;right:14px;bottom:14px;z-index:46;background:rgba(18,26,36,0.74);color:#fff;font-size:12px;font-weight:700;padding:4px 11px;border-radius:11px;user-select:none;white-space:nowrap;letter-spacing:.2px;opacity:.26;transition:opacity .15s ease;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);}
#editorModal.ed-tek-oge #ed-tam-sira{display:flex;}
#editorModal.ed-tek-oge:hover #ed-tam-sira{opacity:1;}
body.light-theme #ed-tam-sira{background:rgba(235,239,244,0.92);box-shadow:0 2px 10px rgba(0,0,0,0.12);color:#2a3744;}   /* [BİREBİR] çizim zoom çubuğu açık tema (.ed-gd-zoom + .ed-gd-zsira) ile aynı arka koyuluk + metin rengi */
/* [TAM EKRAN ÖĞE] birleşik gezinme okları (bölüm+çizim ayrımsız); çizim pager'ı gibi kenar-sekmesi, fare kenara+dikey ortaya gelince belirir */
#editorModal .ed-tek-ok{display:none;position:absolute;top:50%;transform:translateY(-50%);z-index:44;width:32px;height:66px;border:none;background:rgba(21,101,192,0.96);color:#fff;cursor:pointer;align-items:center;justify-content:center;padding:0;opacity:0;transition:opacity .15s ease,width .12s ease;pointer-events:none;}
#editorModal.ed-tek-oge .ed-tek-ok:not(.yok){display:flex;}
#editorModal .ed-tek-ok.gorunur:not(.yok){opacity:1;pointer-events:auto;}
#editorModal .ed-tek-ok:hover{width:39px;}
#editorModal .ed-tek-ok-sol{left:0;border-radius:0 13px 13px 0;}
#editorModal .ed-tek-ok-sag{right:0;border-radius:13px 0 0 13px;}
#editorModal .ed-tek-ok.yok{display:none;}
#editorModal .ed-tek-ok.ekle{background:rgba(38,166,91,0.97);}
/* [TAM EKRAN KENAR EKLE] ilk öğe sol / son öğe sağ kenarda MENÜSÜZ doğrudan ekleme: Bölüm (mavi) + Çizim (yeşil) ayrı butonlar — ana editör renkleri (.ed-bolum-ekle/.ed-cizim-ekle), hover'da dolu renk; fare kenar+dikey-orta belirir (oklarla aynı) */
/* [KENAR EKLE] hem bölüm tam ekran (#editorModal.ed-tek-oge) hem ÇİZİM editörü (.ed-gd-ov) için ORTAK iki-buton kenar ekleme: base display:none, gösterim gate'i iki bağlamda (section focus / çizim overlay); .yok hep gizler */
.ed-tek-ekle{display:none;position:absolute;top:50%;transform:translateY(-50%);z-index:45;flex-direction:column;gap:4px;opacity:0;transition:opacity .15s ease;pointer-events:none;}
.ed-tek-ekle-sol{left:0;}
.ed-tek-ekle-sag{right:0;}
#editorModal.ed-tek-oge .ed-tek-ekle:not(.yok),.ed-gd-ov .ed-tek-ekle:not(.yok){display:flex;}
.ed-tek-ekle.gorunur:not(.yok){opacity:1;pointer-events:auto;}
.ed-tek-ekle.yok{display:none;}
.ed-tek-ekle button{width:42px;height:40px;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:background .12s,color .12s;box-shadow:0 2px 8px rgba(0,0,0,.18);}
.ed-tek-ekle button svg{display:block;}
.ed-tek-ekle-sol button{border-radius:0 11px 11px 0;}
.ed-tek-ekle-sag button{border-radius:11px 0 0 11px;}
.ed-tek-ekle .ekb{background:#eef5ff;color:#1565c0;}
.ed-tek-ekle .ekb:hover{background:#1565c0;color:#fff;}
.ed-tek-ekle .ekc{background:#e6f7f1;color:#0e7c66;}
.ed-tek-ekle .ekc:hover{background:#0e7c66;color:#fff;}
body:not(.light-theme) .ed-tek-ekle .ekb{background:#15314a;color:#7db6ec;}
body:not(.light-theme) .ed-tek-ekle .ekb:hover{background:#1565c0;color:#fff;}
body:not(.light-theme) .ed-tek-ekle .ekc{background:#123a31;color:#5fd3b4;}
body:not(.light-theme) .ed-tek-ekle .ekc:hover{background:#0e7c66;color:#fff;}
/* [EKLE MENÜSÜ] kenar "+" -> Bölüm / Çizim seçimi (tam ekran odağı + çizim editörü ortak; gövdeye eklenir) */
.ed-ekle-menu{position:fixed;z-index:6300;display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid #d0d7de;border-radius:10px;box-shadow:0 12px 34px rgba(0,0,0,.26);padding:5px;min-width:120px;}
.ed-ekle-menu button{display:flex;align-items:center;gap:8px;height:34px;padding:0 12px;border:none;background:transparent;color:#15202b;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer;text-align:left;}
.ed-ekle-menu button:hover{background:#e6f7f1;color:#0e7c66;}
body:not(.light-theme) .ed-ekle-menu{background:#15202b;border-color:#2c3a4a;}
body:not(.light-theme) .ed-ekle-menu button{color:#e7e9ea;}
body:not(.light-theme) .ed-ekle-menu button:hover{background:#13463b;color:#5fd3b4;}
/* Başlık satırı: SOL OLUKTA kalem (+/⠿ ile aynı 26px sütun) + sağında başlık. Kalem başlıkla DİKEY
   ORTALI (align-items:center); başlık alt-boşluğu SATIRA taşındı (ed-h2 margin:0) -> kalem metnin tam
   ortasında (metin+margin değil). x-sütunu korunur (align-items yalnız dikey). */
#editorModal .ed-h2-row{display:flex;align-items:center;gap:8px;margin:0 0 6px;}
#editorModal .ed-kume-gutter{flex:none;width:26px;display:inline-flex;justify-content:center;}
#editorModal .ed-h2-sar{flex:1;min-width:0;display:flex;align-items:center;padding-right:160px;}   /* sağ-üst küme ([▲ no ▼] + ✕ Sil) yer */
#editorModal .ed-h2{display:inline-block;outline:none;border:1px dashed transparent;border-radius:6px;padding:2px 6px 2px 11px;margin:0;min-width:120px;flex:0 0 auto;max-width:100%;box-shadow:inset 3px 0 0 #1DA1F2;}
#editorModal .ed-h2:empty:before{content:"Başlık";color:#9aa3ad;font-weight:normal;}
#editorModal .ed-h2:hover{border-color:#c0c7cf;}
#editorModal .ed-h2:focus{border-color:#1DA1F2;background:rgba(29,161,242,0.08);}
#editorModal .ed-metin-ekle{display:block;width:fit-content;background:#fff;border:1px dashed #9ab;color:#1565c0;border-radius:7px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer;margin:0 0 10px;}
#editorModal .ed-metin-ekle:hover{background:#eef5ff;}
#editorModal .ed-parca{display:flex;gap:8px;align-items:flex-start;margin:0 0 3px;border-top:2px solid transparent;border-bottom:2px solid transparent;}
#editorModal .ed-parca.ed-ust{border-top-color:#1DA1F2;}
#editorModal .ed-parca.ed-alt{border-bottom-color:#1DA1F2;}
#editorModal .ed-parca.ed-suruk{opacity:.45;}
/* [titreme önleme] Taşıma tutamağı (⠿) da "+" gibi: hep yerinde, soluk; kart üstüne hafif, üstüne gelince opak. */
#editorModal .ed-tut{flex:none;width:26px;padding:4px 0;display:inline-flex;align-items:center;justify-content:center;cursor:grab;user-select:none;color:#8a94a0;font-size:15px;line-height:1;border:1px solid transparent;border-radius:6px;background:transparent;opacity:.3;transition:opacity .12s,background .12s,color .12s,border-color .12s;}   /* sabit 26px sütun -> "+" ile hizalı */
#editorModal .ed-card:hover .ed-tut{opacity:.6;}
#editorModal .ed-card:hover .ed-tut:hover,#editorModal .ed-tut:active{opacity:1;}
#editorModal .ed-tut:hover{opacity:1;background:#eef5ff;color:#1565c0;border-color:#9ec5f0;}
#editorModal .ed-tut:active{cursor:grabbing;}
#editorModal .ed-parca-ic{flex:1;min-width:0;}
#editorModal .ed-parca-bos{color:#9aa3ad;font-size:12px;font-style:italic;padding:4px 0;}
/* Başlık ikon butonları (✕/Kaydet/İndir/Geri/İleri): dinlenmede TEK gri renk, hover'da semantik renk
   CANLANIR, pasif (geri/ileri alınacak yokken) SİLİK. SVG currentColor ile renk alır. */
#editorModal .ed-ikon-btn{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0;border:none;background:transparent;color:#9aa4b0;border-radius:8px;cursor:pointer;transition:color .12s,background .12s,opacity .12s;}
/* [PWA/TAM EKRAN — editör] #editorModal .ed-ikon-btn{display:inline-flex} özgüllüğü (1,1,0) genel .js-pwa-btn{display:none} (0,1,0)
   kuralını EZİYORDU -> "Ana ekrana ekle" editörde MASAÜSTÜNDE de görünüyordu. ID-özgüllüklü kurallarla düzelt:
   masaüstü editörde PWA gizli/fs görünür; mobil editörde fs gizli/PWA görünür (panel header'daki ayrımla aynı). */
#editorModal .ed-ikon-btn.js-pwa-btn{display:none;}
html.x-mobile #editorModal .ed-ikon-btn.js-fs-btn{display:none;}
html.x-mobile #editorModal .ed-ikon-btn.js-pwa-btn{display:inline-flex;}
/* [AYARLAR] menüdeki tema/tam-ekran ikonları: xTemaUygula/_fsIkonGuncelle attribute'suz SVG basıyor -> üst çubuk ikonlarıyla aynı 19px'e sabitle */
#editorModal .ayar-menu .ed-ikon-btn svg{width:19px;height:19px;}
#editorModal .ed-ikon-btn:hover:not(:disabled){background:#eef2f6;}
#editorModal .ed-ikon-btn:disabled{opacity:.3;cursor:default;}
/* [SADECE-LINK RAPORU] Biçim şeridinde (Başlıksız yanında) "Linkleri kopyala" pill: ikon+metin, accent; yalnız
   link raporunda _panelCiz render eder (yoksa hiç basılmaz), _ciz canlı-gizler (yapı bozulunca). */
#editorModal .ed-panel .ed-serit-linkkopya{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border:1px solid rgba(29,161,242,0.45);background:rgba(29,161,242,0.08);color:#1DA1F2;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;white-space:nowrap;font-family:inherit;box-sizing:border-box;}
#editorModal .ed-panel .ed-serit-linkkopya:hover{background:rgba(29,161,242,0.16);}
#editorModal .ed-panel .ed-serit-linkkopya svg{flex:none;}
/* [RAPOR ADI] Üst çubukta (galeri butonunun solunda) tek-tıkla düzenlenen rapor adı. Koyu başlıkta açık metin. */
#editorModal .ed-rapor-adi{background:transparent;border:1px solid transparent;border-radius:8px;color:var(--text-primary,#e7edf3);font-size:14px;font-weight:600;text-align:right;padding:6px 10px;min-width:150px;max-width:300px;margin-right:8px;outline:none;transition:background .12s,border-color .12s;box-sizing:border-box;}
#editorModal .ed-rapor-adi::placeholder{color:var(--text-secondary,#8899a6);font-weight:500;}
#editorModal .ed-rapor-adi:hover{background:rgba(255,255,255,0.07);border-color:rgba(255,255,255,0.14);}
#editorModal .ed-rapor-adi:focus{background:rgba(255,255,255,0.11);border-color:#1d9bf0;}
#editorModal .ed-ik-nav:hover:not(:disabled),#editorModal .ed-ik-indir:hover:not(:disabled){color:#1565c0;}
#editorModal .ed-ik-galeri:hover:not(:disabled){color:#1565c0;}
#editorModal .ed-ik-galeri.aktif{color:#1d9bf0;background:#e8f4fd;}
#editorModal .js-forcetray-btn.aktif{color:#1d9bf0;background:#e8f4fd;}   /* [FORCE TRAY] aktif = vurgulu (sosyal eklemeler tepsiye) */
body:not(.light-theme) #editorModal .js-forcetray-btn.aktif{color:#8fc2f2;background:#15314a;}
/* Galeri / Sırala görünümü — bölüm kartları ızgarası + sürükle-bırak (araya ekle / üste bırak=yer değiştir) */
/* [KENAR BOŞLUĞU] Galeri #editor-root'a doğrudan render (.ed-root padding yok) -> sarmalayıcıyla kenar boşluğu. */
#editorModal .ed-gal-pad{padding:16px 20px 24px;}
html.x-mobile.x-dik #editorModal .ed-gal-pad{padding:12px 12px 20px;}
#editorModal .ed-gal-ipucu{font-size:12px;color:#5b6b7b;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;padding:9px 13px;margin:0 0 16px;line-height:1.5;}
#editorModal .ed-gal-ust{display:flex;align-items:center;gap:10px;margin:0 0 16px;flex-wrap:wrap;}
#editorModal .ed-gal-ust .ed-gal-ipucu{margin:0;flex:1 1 auto;}
#editorModal .ed-gal-ters{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #cbd5e1;color:#1565c0;border-radius:8px;padding:8px 13px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;}
#editorModal .ed-gal-ters svg{flex:0 0 auto;}
#editorModal .ed-gal-ters:hover{background:#eef5ff;border-color:#1565c0;}
body:not(.light-theme) #editorModal .ed-gal-ters{background:#17212e;border-color:#2c3a4a;color:#4ea3ec;}
body:not(.light-theme) #editorModal .ed-gal-ters:hover{background:#1c2a3a;border-color:#4ea3ec;}
/* [GALERİ HİDRASYON] Uzun rapor yüklenirken galeri "İçerikler yükleniyor" göster -> yükleme bitince kartlar 1 kez çizilir (titreme yok). */
#editorModal .ed-gal-yuk{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:220px;color:#5b6b7b;font-size:14px;text-align:center;padding:40px 20px;}
#editorModal .ed-gal-yuk .ed-gal-spin{width:30px;height:30px;border:3px solid #d5dde5;border-top-color:#1d9bf0;border-radius:50%;animation:edGalSpin .8s linear infinite;}
@keyframes edGalSpin{to{transform:rotate(360deg);}}
body:not(.light-theme) #editorModal .ed-gal-yuk{color:#9aa6b2;}
body:not(.light-theme) #editorModal .ed-gal-yuk .ed-gal-spin{border-color:#2c3a4a;border-top-color:#1d9bf0;}
#editorModal .ed-gal-ipucu b{color:#1d4a6b;}
#editorModal .ed-gal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:16px;padding-bottom:24px;}
#editorModal .ed-gal-card{position:relative;background:#fff;border:1px solid #dfe4ea;border-radius:11px;padding:11px;padding-top:36px;cursor:grab;transition:box-shadow .12s,border-color .12s,transform .12s;user-select:none;}
#editorModal .ed-gal-card:hover{box-shadow:0 4px 14px rgba(0,0,0,.10);transform:translateY(-1px);}
#editorModal .ed-gal-card:active{cursor:grabbing;}
#editorModal .ed-gal-card.suruklenen{opacity:.35;}
#editorModal .ed-gal-card.swap-hedef{border-color:#f7931e;box-shadow:0 0 0 2px #f7931e;}
#editorModal .ed-gal-card.ekle-sol::before,#editorModal .ed-gal-card.ekle-sag::after{content:'';position:absolute;top:4px;bottom:4px;width:4px;border-radius:3px;background:#1d9bf0;box-shadow:0 0 6px rgba(29,155,240,.6);}
#editorModal .ed-gal-card.ekle-sol::before{left:-10px;}
#editorModal .ed-gal-card.ekle-sag::after{right:-10px;}
#editorModal .ed-gal-no{position:absolute;top:9px;left:9px;min-width:21px;height:21px;padding:0 6px;border-radius:11px;background:#1d9bf0;color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;z-index:2;box-shadow:0 1px 3px rgba(0,0,0,.2);}
/* [GALERİ KÜMELEME — KUTU-GRID] kesintisiz akış; her kümenin satır-parçası = grid-column:span KUTU. Başlık (küme-no +
   kişi) KUTU ÜST ŞERİDİNDE (kartta değil), altında kartlar NÖTR; devam parçasında "↩ devam". Renk sadece kutu kenarı+şerit. */
#editorModal .ed-gal-grid.ed-gal-kumeli{align-items:start;}
#editorModal .ed-gal-kbox{position:relative;min-width:0;border:1px solid #d7dde6;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;background:transparent;transition:box-shadow .12s,opacity .12s;}
#editorModal .ed-gal-kbox-bas,#editorModal .ed-gal-kbox-devam{display:flex;align-items:center;gap:8px;min-height:35px;box-sizing:border-box;padding:6px 10px;cursor:grab;user-select:none;background:#eef2f8;color:#334;border-bottom:1px solid #d7dde6;}
#editorModal .ed-gal-kbox-bas:active,#editorModal .ed-gal-kbox-devam:active{cursor:grabbing;}
#editorModal .ed-gal-kbox-devam{font-weight:800;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#editorModal .ed-gal-kbox-ad{flex:1 1 auto;min-width:0;font-weight:800;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#editorModal .ed-gal-kbox-tut{flex:none;opacity:.55;font-size:13px;letter-spacing:-3px;}
#editorModal .ed-gal-kbox-grid{display:grid;gap:11px;padding:11px;align-items:stretch;}
/* [KÜME KART EŞİT YÜKSEKLİK] küme kartları birbirine EŞİT (sabit yükseklik); görsel kalan alanı doldurur -> tüm küme kartları aynı boyda */
#editorModal .ed-gal-kbox-grid .ed-gal-card{display:flex;flex-direction:column;height:210px;}
#editorModal .ed-gal-kbox-grid .ed-gal-card .ed-gal-img{flex:1 1 auto;min-height:0;}
#editorModal .ed-gal-kbox-grid .ed-gal-card .ed-gal-img img{height:100%;max-height:none;}
/* [DÜZ GALERİ EŞİT YÜKSEKLİK] düz (kümesiz) görünümde de TÜM kartlar aynı boyda — kümeli görünümle birebir.
   Eskiden kart yüksekliği içeriğe (pdftop aspect / contain max-height) göre değişiyordu (201 vs 254px). */
#editorModal .ed-gal-grid:not(.ed-gal-kumeli):not(.ed-gal-ozet) > .ed-gal-card{display:flex;flex-direction:column;height:210px;}
#editorModal .ed-gal-grid:not(.ed-gal-kumeli):not(.ed-gal-ozet) > .ed-gal-card .ed-gal-img{flex:1 1 auto;min-height:0;}
#editorModal .ed-gal-grid:not(.ed-gal-kumeli):not(.ed-gal-ozet) > .ed-gal-card .ed-gal-metin{flex:1 1 auto;min-height:0;}
/* [GALERİ GÖRSEL DOLDUR] görsel kutuyu doldurur (düz + kümeli); uzun PDF sayfası (pdftop) aspect-ratio yerine
   yüksekliği tamamlar (üstten kırp) -> sabit kart yüksekliğine uyar; contain görsel (çizim) yüksekliğe sığar, kırpılmaz. */
#editorModal .ed-gal-card .ed-gal-img img{height:100%!important;max-height:none!important;}
#editorModal .ed-gal-card .ed-gal-ckimg-pdftop{aspect-ratio:auto!important;height:100%!important;max-height:none!important;object-fit:cover!important;object-position:top center!important;width:100%!important;}
#editorModal .ed-gal-kume-noinp{flex:none;width:34px;height:21px;text-align:center;border:1px solid rgba(0,0,0,.22);border-radius:6px;background:rgba(255,255,255,.55);color:inherit;font-size:12px;font-weight:800;padding:0 1px;cursor:text;-moz-appearance:textfield;}
#editorModal .ed-gal-kume-noinp::-webkit-outer-spin-button,#editorModal .ed-gal-kume-noinp::-webkit-inner-spin-button{-webkit-appearance:none;margin:0;}
#editorModal .ed-gal-kbox.kume-suruklenen{opacity:.4;}
#editorModal .ed-gal-kbox.kume-swap{box-shadow:0 0 0 2px #f7931e;}
/* [KÜME EKLEME ÇİZGİSİ] kart ekleme çizgisiyle AYNI: ince mavi dikey bar. Kutu overflow:hidden olduğu için
   iç kenara (inset) konur -> kutular arası bırakmada "buraya gelecek" çizgisi görünür (kartlardaki gibi). */
#editorModal .ed-gal-kbox.kume-sol::before,#editorModal .ed-gal-kbox.kume-sag::after{content:'';position:absolute;top:4px;bottom:4px;width:4px;border-radius:3px;background:#1d9bf0;box-shadow:0 0 6px rgba(29,155,240,.6);z-index:6;pointer-events:none;}
#editorModal .ed-gal-kbox.kume-sol::before{left:0;}
#editorModal .ed-gal-kbox.kume-sag::after{right:0;}
/* [KÜME GÖRÜNÜMÜ — ÖZET] "Ters çevir" yanı buton + her kümeyi tek DESTE-kart göster (sırala + sil). */
#editorModal .ed-gal-ozet-btn{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #cbd5e1;color:#1565c0;border-radius:8px;padding:8px 13px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;}
#editorModal .ed-gal-ozet-btn svg{flex:0 0 auto;}
#editorModal .ed-gal-ozet-btn:hover{background:#eef5ff;border-color:#1565c0;}
#editorModal .ed-gal-ozet-btn.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
#editorModal .ed-gal-grid.ed-gal-ozet{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px;align-items:start;}
#editorModal .ed-gal-ocell{position:relative;height:120px;cursor:grab;user-select:none;}
#editorModal .ed-gal-ocell:active{cursor:grabbing;}
#editorModal .ed-gal-oback{position:absolute;left:0;top:0;right:0;bottom:0;border-radius:12px;background:#eef2f7;border:1px solid #d7dde6;}
#editorModal .ed-gal-oback.ob1{transform:rotate(-3deg) translate(-4px,4px);}
#editorModal .ed-gal-oback.ob2{transform:rotate(2deg) translate(4px,2px);background:#e6ebf2;}
#editorModal .ed-gal-ocell .ed-gal-ocard{position:relative;height:100%;border-radius:12px;background:#fff;border:1px solid #cdd6e0;box-shadow:0 6px 16px rgba(20,40,70,.14);overflow:hidden;display:flex;flex-direction:column;}
#editorModal .ed-gal-ocell .ed-gal-ohead{display:flex;align-items:center;gap:7px;padding:7px 9px;background:#eef2f8;border-bottom:1px solid #d7dde6;}
#editorModal .ed-gal-oad{flex:1 1 auto;min-width:0;font-weight:800;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#243244;}
#editorModal .ed-gal-odel{flex:none;width:24px;height:22px;display:inline-flex;align-items:center;justify-content:center;border:none;background:transparent;color:#c0505a;cursor:pointer;border-radius:6px;padding:0;}
#editorModal .ed-gal-odel:hover{background:#fbe9ea;}
#editorModal .ed-gal-obody{flex:1 1 auto;display:flex;align-items:center;justify-content:center;}
#editorModal .ed-gal-ocount{background:#eaf4fd;color:#0b5aa0;font-weight:700;font-size:11px;padding:3px 10px;border-radius:999px;border:1px solid #bfe0fb;}
#editorModal .ed-gal-ocell.kume-suruklenen .ed-gal-ocard{opacity:.4;}
#editorModal .ed-gal-ocell.oz-swap .ed-gal-ocard{box-shadow:0 0 0 2px #f7931e;border-color:#f7931e;}
#editorModal .ed-gal-ocell.oz-sol::before,#editorModal .ed-gal-ocell.oz-sag::after{content:'';position:absolute;top:4px;bottom:4px;width:4px;border-radius:3px;background:#1d9bf0;box-shadow:0 0 6px rgba(29,155,240,.6);z-index:6;pointer-events:none;}
#editorModal .ed-gal-ocell.oz-sol::before{left:-9px;}
#editorModal .ed-gal-ocell.oz-sag::after{right:-9px;}
/* [EKLEME ÇİZGİSİ ORTALA] düz galeri çizgisi gap ortasında (gap 16, offset -10 -> merkez -8). Küme/raf/özet de AYNI gap-ortasına. Hepsi additive + html.x-gal-ins-eski ile eskiye döner (bayrak x_gal_cizgi_ortala=0). */
/* küme kutusu: overflow:hidden dışarı taşan çizgiyi kırpıyordu -> overflow:visible + başlık şeridine radius (köşe korunur) + çizgi -10px (gap ortası) */
html:not(.x-gal-ins-eski) #editorModal .ed-gal-kbox{overflow:visible;}
html:not(.x-gal-ins-eski) #editorModal .ed-gal-kbox-bas{border-radius:11px 11px 0 0;}
html:not(.x-gal-ins-eski) #editorModal .ed-gal-kbox.kume-sol::before{left:-10px;}
html:not(.x-gal-ins-eski) #editorModal .ed-gal-kbox.kume-sag::after{right:-10px;}
/* özet deste: gap 18 -> offset -11 (merkez -9) */
html:not(.x-gal-ins-eski) #editorModal .ed-gal-ocell.oz-sol::before{left:-11px;}
html:not(.x-gal-ins-eski) #editorModal .ed-gal-ocell.oz-sag::after{right:-11px;}
/* raftan editöre bölüm arası: kenara yapışık box-shadow yerine gap ortasında YATAY çizgi (gap = .ed-card margin-bottom 12px -> merkez ~ -6px) */
html:not(.x-gal-ins-eski) #editorModal .ed-card.ed-tray-ust,html:not(.x-gal-ins-eski) #editorModal .ed-card.ed-tray-alt{box-shadow:none;}
html:not(.x-gal-ins-eski) #editorModal .ed-card.ed-tray-ust::before,html:not(.x-gal-ins-eski) #editorModal .ed-card.ed-tray-alt::after{content:'';position:absolute;left:6px;right:6px;height:3px;border-radius:3px;background:#1d9bf0;box-shadow:0 0 6px rgba(29,155,240,.6);pointer-events:none;}
html:not(.x-gal-ins-eski) #editorModal .ed-card.ed-tray-ust::before{top:var(--ed-tray-top,-7px);}
html:not(.x-gal-ins-eski) #editorModal .ed-card.ed-tray-alt::after{bottom:var(--ed-tray-bot,-7px);}
html:not(.x-gal-ins-eski) #editorModal .preview-body.ed-tray-aktif .ed-ekle-zon .ed-bolum-ekle,html:not(.x-gal-ins-eski) #editorModal .preview-body.ed-tray-aktif .ed-ekle-zon .ed-cizim-ekle{opacity:0!important;}
/* küme renkleri KALDIRILDI — kutu + başlık şeridi NÖTR (kullanıcı: galeride küme başlığı varken renk gereksiz) */
#editorModal .ed-gal-bas{font-weight:700;font-size:12px;line-height:1.3;color:#15202b;margin:0 0 9px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
#editorModal .ed-gal-bassiz{color:#94a3b8;font-weight:500;font-style:italic;}
#editorModal .ed-gal-img{border-radius:7px;overflow:hidden;border:1px solid #eef1f4;background:#f8fafc;}
#editorModal .ed-gal-img img{display:block;width:100%;max-height:130px;object-fit:cover;pointer-events:none;}
/* [ÇİZİM ODAK] çizim galeri önizlemesi: dolu alana odaklı + paper zemin (temaya göre) + tam görün (contain) */
#editorModal .ed-gal-ck{background:#ffffff;}
#editorModal .ed-gal-ckimg{object-fit:contain !important;max-height:150px !important;}
#editorModal .ed-gal-ckimg-pdftop{object-fit:cover !important;object-position:top center !important;aspect-ratio:1/1.3 !important;max-height:none !important;width:100% !important;height:auto !important;}   /* [PDF ÖNİZLEME] galeri: A4'ten uzun PDF sayfası ilk A4 kısmı (üst) */
body:not(.light-theme) #editorModal .ed-gal-ck{background:#17212e;}
#editorModal .ed-gal-imgyok{height:58px;display:flex;align-items:center;justify-content:center;color:#b6c0cb;font-size:11px;border-style:dashed;}
#editorModal .ed-gal-metin{font-size:11px;color:#64748b;line-height:1.5;margin-top:7px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
#editorModal .ed-ik-kapat:hover:not(:disabled){color:#e0245e;}
/* [GÖRSEL ALANI = link/metin input] Kullanıcı isteği: boş görsel kutusu link (.ed-link-edit) ve metin (.ed-metin)
   input'larıyla BİRE BİR aynı boyut/görünüm (1px dashed #d0d7de, radius 6, min-height 20, pad 5/8, bg #fff, sol hizalı)
   olsun; "Bilgisayardan seç" (cihazdan görsel yükle) butonu input'un SAĞINA yaslı kalır. */
#editorModal .ed-img-pano{position:relative;outline:none;border:1px dashed #d0d7de;border-radius:6px;padding:4px 8px 4px 32px;min-height:20px;line-height:1.3;background:#fff;display:flex;align-items:center;justify-content:flex-start;gap:8px;text-align:left;color:#57606a;font-size:12px;cursor:text;}   /* [GÖRSEL SEÇ] padding-left:32 -> sol baştaki TEK ikon butona (cihazdan görsel/PDF) yer (placeholder örtüşmez; PDF butonu birleşti) */
#editorModal .ed-img-pano:focus{border-color:#1565c0;border-style:solid;background:rgba(21,101,192,0.05);}
#editorModal .ed-img-pano .ed-img-ph{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}   /* placeholder tek satır -> dar alanda da pano input yüksekliğinde kalır (sarma yok) */
/* [GÖRSEL SEÇ=LİNK AÇ GİBİ] mavi pill yerine sol-başta ikon-only buton; normalde SİLİK (opacity .4), mouse gelince OPAK+tıklanır (link-aç butonuyla birebir). */
#editorModal .ed-img-pano .ed-img-pcsec{position:absolute;top:50%;left:4px;transform:translateY(-50%);z-index:2;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;padding:0;margin:0;border:1px solid #d0d7de;border-radius:6px;background:#fff;color:#1565c0;cursor:pointer;opacity:.4;box-shadow:0 1px 4px rgba(16,24,40,0.14);user-select:none;transition:opacity .12s,background .12s,border-color .12s;}
#editorModal .ed-img-pano .ed-img-pcsec svg{width:14px;height:14px;display:block;}
#editorModal .ed-img-pano:hover .ed-img-pcsec,#editorModal .ed-img-pano .ed-img-pcsec:hover{opacity:1;}
#editorModal .ed-img-pano .ed-img-pcsec:hover{background:#eef5ff;border-color:#1565c0;}
body:not(.light-theme) #editorModal .ed-img-pano .ed-img-pcsec{background:#1b2735;color:#4ea3ec;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-img-pano .ed-img-pcsec:hover{background:#1e3650;border-color:#1d9bf0;}
/* [PDF TEN YAKALA] cihazdan-görsel ikonunun hemen SAĞINA PDF ikonu (kırmızımsı ton -> ayırt edilir) */
#editorModal .ed-img-pano .ed-img-pdfsec{position:absolute;top:50%;left:30px;transform:translateY(-50%);z-index:2;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;padding:0;margin:0;border:1px solid #d0d7de;border-radius:6px;background:#fff;color:#1565c0;cursor:pointer;opacity:.4;box-shadow:0 1px 4px rgba(16,24,40,0.14);user-select:none;transition:opacity .12s,background .12s,border-color .12s,color .12s;}
#editorModal .ed-img-pano .ed-img-pdfsec svg{width:14px;height:14px;display:block;}
#editorModal .ed-img-pano:hover .ed-img-pdfsec,#editorModal .ed-img-pano .ed-img-pdfsec:hover{opacity:1;}
#editorModal .ed-img-pano .ed-img-pdfsec:hover{background:#fdecea;border-color:#c0392b;color:#c0392b;}
body:not(.light-theme) #editorModal .ed-img-pano .ed-img-pdfsec{background:#1b2735;color:#4ea3ec;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-img-pano .ed-img-pdfsec:hover{background:#3a1e1e;border-color:#e74c3c;color:#e67e73;}
#editorModal .ed-img{max-width:100%;max-height:380px;border-radius:8px;display:block;object-fit:contain;}
/* [GÖRSEL DÜZENLEYİCİ 2026-11-10p] crop + yazı + ok/dikdörtgen/kalem modalı (body'ye eklenir; #editorModal'dan BAĞIMSIZ) */
.ed-gd-ov{position:fixed;inset:0;z-index:5000;background:rgba(10,15,22,0.72);display:flex;align-items:center;justify-content:center;padding:0;box-sizing:border-box;}
/* [TAM EKRAN 2026-11-10q] Kullanıcı: düzenleyici tam ekran olsun -> kutu viewport'u KAPLAR. */
.ed-gd-box{position:relative;background:#fff;border-radius:0;box-shadow:none;display:flex;flex-direction:column;width:100%;height:100%;max-width:100%;max-height:100%;overflow:hidden;box-sizing:border-box;}
/* [ÇİZİM PAGER] gezinme okları — KENAR SEKMESİ tarzı (yuvarlak değil, kenara yaslı); YALNIZ fare sağ/sol KENARA gidince belirir (.gorunur, JS mousemove ile; A4 üzerindeyken görünmez). Son sayfada sağ yeşil "+". */
.ed-gd-ok{position:absolute;top:50%;transform:translateY(-50%);z-index:40;width:32px;height:66px;border:none;display:inline-flex;align-items:center;justify-content:center;background:rgba(21,101,192,0.96);color:#fff;cursor:pointer;opacity:0;transition:opacity .16s, background .15s, width .12s;box-shadow:0 2px 14px rgba(0,0,0,0.42);pointer-events:none;}
.ed-gd-ok svg{display:block;}
.ed-gd-ok-sol{left:0;border-radius:0 13px 13px 0;}
.ed-gd-ok-sag{right:0;border-radius:13px 0 0 13px;}
.ed-gd-ok.yok{display:none;}
.ed-gd-ok.ekle{background:rgba(38,166,91,0.97);}
.ed-gd-ok.gorunur:not(.yok){opacity:1;pointer-events:auto;}
.ed-gd-ok-sol:hover,.ed-gd-ok-sag:hover{width:39px;}
.ed-gd-ok:not(.ekle):hover{background:rgba(21,101,192,1);}
.ed-gd-ok.ekle:hover{background:rgba(38,166,91,1);}
.ed-gd-ust{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid #e3e8ee;background:#f7f9fc;}
.ed-gd-tools{display:inline-flex;gap:3px;}
.ed-gd-tool{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #cfd8e3;background:#fff;color:#334;border-radius:8px;cursor:pointer;}
.ed-gd-tool.aktif{background:#1565c0;border-color:#1565c0;color:#fff;}
.ed-gd-tool,.ed-gd-mini{transition:color .12s,border-color .12s;}   /* [TOOLBAR] yumuşak hover geçişi */
.ed-gd-tool:not(.aktif):hover,.ed-gd-mini:not(.aktif):hover{color:#1565c0;border-color:#1565c0;}   /* [TOOLBAR] hover MAVİ (tema accent) — TÜM butonlar; aktif hariç. Eski PDF-kırmızı kaldırıldı. */
body:not(.light-theme) .ed-gd-tool:not(.aktif):hover,body:not(.light-theme) .ed-gd-mini:not(.aktif):hover{color:#1d9bf0;border-color:#1d9bf0;}
/* [ŞEKİL] dörtgen/yuvarlak/ok dropdown butonu + aşağı açılan menü */
.ed-gd-sekil-wrap{position:relative;display:inline-flex;}
.ed-gd-sekil-btn{width:34px;min-width:34px;padding:0;gap:0;position:relative;}   /* [TOOLBAR] 34x34 (diğer butonlarla aynı); chevron köşede */
.ed-gd-sekil-kar{opacity:.7;position:absolute;right:2px;bottom:2px;width:7px;height:7px;}
.ed-gd-tools .ed-gd-mini{width:34px;height:34px;padding:0;gap:0;}   /* [TOOLBAR] görsel/kırp/çizgili/kareli de 34x34 */
.ed-gd-sekil-menu{display:none;position:absolute;top:calc(100% + 5px);left:0;z-index:30;background:#fff;border:1px solid #cfd8e3;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,0.22);padding:5px;min-width:160px;}
.ed-gd-sekil-wrap.acik .ed-gd-sekil-menu{display:block;}
.ed-gd-sekil-opt{display:flex;align-items:center;gap:9px;width:100%;border:none;background:none;color:#334;font-size:13px;font-weight:600;padding:8px 10px;border-radius:7px;cursor:pointer;text-align:left;}
.ed-gd-sekil-opt:hover{background:#eef5ff;}
.ed-gd-sekil-opt svg{flex:none;}
body:not(.light-theme) .ed-gd-sekil-menu{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-gd-sekil-opt{color:#e7e9ea;}
body:not(.light-theme) .ed-gd-sekil-opt:hover{background:#243447;}
/* [FIRÇA] kalem = dropdown-buton (Şekil butonu ile birebir aynı görünüm); tıkla -> fırça listesi açılır */
.ed-gd-kalem-wrap{position:relative;display:inline-flex;}
.ed-gd-kalem-btn{width:34px;min-width:34px;padding:0;gap:0;position:relative;}   /* [TOOLBAR] 34x34; chevron köşede */
.ed-gd-kalem-menu{display:none;position:absolute;top:calc(100% + 5px);left:0;z-index:30;background:#fff;border:1px solid #cfd8e3;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,0.22);padding:5px;min-width:160px;}
.ed-gd-kalem-wrap.acik .ed-gd-kalem-menu{display:block;}
.ed-gd-kalem-opt{display:flex;align-items:center;gap:9px;width:100%;border:none;background:none;color:#334;font-size:13px;font-weight:600;padding:8px 10px;border-radius:7px;cursor:pointer;text-align:left;}
.ed-gd-kalem-opt:hover{background:#eef5ff;}
.ed-gd-kalem-opt.aktif{background:#e3effe;color:#1565c0;}
.ed-gd-kalem-opt svg{flex:none;}
body:not(.light-theme) .ed-gd-kalem-menu{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-gd-kalem-opt{color:#e7e9ea;}
body:not(.light-theme) .ed-gd-kalem-opt:hover{background:#243447;}
body:not(.light-theme) .ed-gd-kalem-opt.aktif{background:#243447;color:#8ecbff;}
/* [MOBIL ŞERİT v2] Açılır menü mobilde .ed-gd-box'a taşınır (iOS'ta overflow kabı içindeki fixed çocuk kırpılır) -> wrap-seçici yetmez; menünün KENDİSİNE .acik ile de göster. */
.ed-gd-sekil-menu.acik,.ed-gd-kalem-menu.acik,.ed-gd-kal-menu.acik,.ed-gd-dolgu-menu.acik,.ed-gd-more-menu.acik{display:block;}
/* [MOBIL ŞERİT] "Daha fazla" (⋯) menüsü — masaüstünde gizli (display:none), yalnız mobilde görünür (aşağıda) */
.ed-gd-more-wrap{position:relative;display:none;}
.ed-gd-more-btn{width:auto;min-width:34px;padding:0 6px;}
.ed-gd-more-menu{display:none;position:absolute;top:calc(100% + 5px);right:0;z-index:30;background:#fff;border:1px solid #cfd8e3;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,0.22);padding:8px;min-width:210px;}
body:not(.light-theme) .ed-gd-more-menu{background:#1b2735;border-color:#2c3a4a;}
.ed-gd-more-menu .ed-gd-ckgrp,.ed-gd-more-menu .ed-gd-zoom{display:flex;align-items:center;justify-content:flex-start;gap:8px;position:static;opacity:1;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;padding:5px 2px;margin:0;width:100%;box-sizing:border-box;}
.ed-gd-more-menu .ed-gd-ckgrp{border-bottom:1px solid #e3e8ee;margin-bottom:3px;padding-bottom:7px;}
body:not(.light-theme) .ed-gd-more-menu .ed-gd-ckgrp{border-color:#2c3a4a;}
.ed-gd-stil{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap;}
.ed-gd-renk{display:inline-flex;align-items:center;cursor:pointer;}
/* [RENK KUTUSU] rapor editörü şeridindeki renk kutusuyla (.ed-panel input[type=color]) BİREBİR aynı görünüm */
.ed-gd-renk-inp{width:34px;height:34px;border:1px solid #d0d7de;border-radius:8px;padding:0;background:#fff;cursor:pointer;transition:border-color .12s;}   /* [TOOLBAR] 34x34 (diğer butonlarla aynı) */
body:not(.light-theme) .ed-gd-renk-inp{background:#1b2735;border-color:#2c3a4a;}
.ed-gd-renk:hover .ed-gd-renk-inp{border-color:#1565c0;}   /* [TOOLBAR] Renk butonu da hover MAVİ (yalnız çerçeve; swatch rengi sabit kalır) */
body:not(.light-theme) .ed-gd-renk:hover .ed-gd-renk-inp{border-color:#1d9bf0;}
.ed-gd-say{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#475569;}
/* [ÇİZGİ STİLİ 2026-11-13] Kalınlık = açılır panel (stil butonları + kalınlık slider + sayısal) */
.ed-gd-kal-wrap{position:relative;display:inline-flex;}
.ed-gd-kal-btn{width:auto;min-width:34px;padding:0 4px;gap:1px;}
.ed-gd-kal-menu{display:none;position:absolute;top:calc(100% + 5px);left:0;z-index:30;background:#fff;border:1px solid #cfd8e3;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,0.22);padding:9px;min-width:200px;}
.ed-gd-kal-wrap.acik .ed-gd-kal-menu{display:block;}
.ed-gd-kal-stiller{display:flex;gap:4px;margin-bottom:9px;}
.ed-gd-stil-opt{flex:1 1 0;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #cfd8e3;background:#fff;color:#334;border-radius:7px;cursor:pointer;padding:0;}
.ed-gd-stil-opt:hover{background:#eef5ff;}
.ed-gd-stil-opt.aktif{background:#1565c0;border-color:#1565c0;color:#fff;}
.ed-gd-kal-say{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#475569;}
.ed-gd-kal-say input[type=range]{flex:1 1 auto;min-width:88px;}
.ed-gd-kal-num{width:48px;flex:none;border:1px solid #d0d7de;border-radius:6px;padding:4px 6px;font-size:12px;text-align:right;background:#fff;color:#0f1419;}
body:not(.light-theme) .ed-gd-kal-menu{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-gd-stil-opt{background:#1b2735;border-color:#2c3a4a;color:#e7e9ea;}
body:not(.light-theme) .ed-gd-stil-opt:hover{background:#243447;}
body:not(.light-theme) .ed-gd-stil-opt.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
body:not(.light-theme) .ed-gd-kal-say{color:#9aa6b2;}
body:not(.light-theme) .ed-gd-kal-num{background:#0f1720;border-color:#2c3a4a;color:#e7e9ea;}
/* [DOLGU 2026-11-13] tek buton -> dropdown: renk swatch + Dolgu yok + opaklık */
.ed-gd-dolgu-wrap{position:relative;display:inline-flex;}
.ed-gd-dolgu-btn{width:auto;min-width:34px;padding:0 4px;gap:1px;}
.ed-gd-dolgu-menu{display:none;position:absolute;top:calc(100% + 5px);left:0;z-index:30;background:#fff;border:1px solid #cfd8e3;border-radius:9px;box-shadow:0 8px 24px rgba(0,0,0,0.22);padding:10px;min-width:300px;}
.ed-gd-dolgu-wrap.acik .ed-gd-dolgu-menu{display:block;}
.ed-gd-dolgu-r1{display:flex;align-items:center;gap:8px;margin-bottom:10px;}
.ed-gd-dolgu-yok{flex:none;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #cfd8e3;background:#fff;color:#334;border-radius:7px;cursor:pointer;padding:0;}
.ed-gd-dolgu-yok:hover{background:#eef5ff;}
.ed-gd-dolgu-yok.aktif{background:#1565c0;border-color:#1565c0;color:#fff;}
.ed-gd-dolgu-renkler{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
.ed-gd-dolgu-renk{width:24px;height:24px;flex:none;border:1px solid #d0d7de;border-radius:6px;cursor:pointer;padding:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.06);}
.ed-gd-dolgu-renk:hover{transform:scale(1.08);}
.ed-gd-dolgu-renk.sec{outline:2px solid #1d9bf0;outline-offset:1px;border-color:#1d9bf0;}
.ed-gd-dolgu-pal{width:26px;height:26px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:1px solid #cfd8e3;background:#fff;border-radius:6px;cursor:pointer;padding:0;}
.ed-gd-dolgu-pal:hover{background:#eef5ff;}
.ed-gd-dolgu-r2{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#475569;}
.ed-gd-dolgu-r2 input[type=range]{flex:1 1 auto;min-width:80px;}
.ed-gd-dolgu-opakv{min-width:34px;text-align:right;}
body:not(.light-theme) .ed-gd-dolgu-menu{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-gd-dolgu-yok{background:#1b2735;border-color:#2c3a4a;color:#e7e9ea;}
body:not(.light-theme) .ed-gd-dolgu-yok:hover{background:#243447;}
body:not(.light-theme) .ed-gd-dolgu-yok.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
body:not(.light-theme) .ed-gd-dolgu-renk{border-color:#2c3a4a;}
body:not(.light-theme) .ed-gd-dolgu-pal{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-gd-dolgu-pal:hover{background:#243447;}
body:not(.light-theme) .ed-gd-dolgu-r2{color:#9aa6b2;}
.ed-gd-say input[type=range]{width:88px;}
.ed-gd-mini{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:30px;padding:0 10px;border:1px solid #cfd8e3;background:#fff;color:#334;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;line-height:1;}
.ed-gd-mini svg{display:block;}
.ed-gd-mini.aktif{background:#1565c0;border-color:#1565c0;color:#fff;}
/* [ÇİZİM METİN] font seçici (rapor editörü gibi) + Abc arka plan önizleme butonu */
.ed-gd-font,.ed-gd-yzsel{height:30px;max-width:130px;padding:0 8px;border:1px solid #cfd8e3;background:#fff;color:#334;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;line-height:1;}
.ed-gd-yzsel{max-width:64px;padding:0 6px;}   /* [UI] boyut dropdown: font seçici ile aynı stil, dar */
body:not(.light-theme) .ed-gd-font,body:not(.light-theme) .ed-gd-yzsel{background:#1b2735;border-color:#2c3a4a;color:#e7e9ea;}
/* [ABC] inaktif=açık buton (saydam Abc); aktif(kademe>0)=MAVİ dolu buton -> yarı/opak arka ayırt edilir */
.ed-gd-arka{background:#fff !important;color:#15202b !important;border-color:#cfd8e3 !important;padding:0 8px !important;}
.ed-gd-arka .ed-abc{display:inline-block;padding:2px 7px;border-radius:4px;color:#15202b;font-weight:700;line-height:1.1;}
.ed-gd-arka.aktif{background:#1d9bf0 !important;border-color:#1d9bf0 !important;}
.ed-gd-arka.aktif .ed-abc{color:#fff;}
.ed-gd-arka.ed-arka-s1 .ed-abc{background:rgba(0,0,0,0.30);color:#fff;}   /* yarı saydam */
.ed-gd-arka.ed-arka-s2 .ed-abc{background:rgba(0,0,0,0.80);color:#fff;}   /* tam opak */
body:not(.light-theme) .ed-gd-arka{background:#1b2735 !important;color:#e7e9ea !important;border-color:#2c3a4a !important;}
body:not(.light-theme) .ed-gd-arka .ed-abc{color:#e7e9ea;}
body:not(.light-theme) .ed-gd-arka.aktif{background:#1d9bf0 !important;border-color:#1d9bf0 !important;}
body:not(.light-theme) .ed-gd-arka.aktif .ed-abc{color:#fff;}
.ed-gd-mini:disabled{opacity:.4;cursor:default;}
/* [10s] "Kırp ✓" = kırpmayı UYGULA eylemi -> belirgin yeşil, Kaydet/Vazgeç ile aynı boyda, yazı+ikon ORTALI. */
.ed-gd-kirpuygula{height:34px;padding:0 16px;gap:6px;background:#17a34a;border-color:#17a34a;color:#fff;font-size:13px;font-weight:700;}
.ed-gd-kirpuygula:hover{background:#148540;border-color:#148540;}
body:not(.light-theme) .ed-gd-kirpuygula{background:#1e9e5a;border-color:#1e9e5a;color:#fff;}
/* [PDF YAKALA TEPSİSİ] PDF sayfasından yakalanan SS'ler sağda birikir -> "Rapor Oluştur" arka planda yeni rapor */
/* [PDF YAKALA] DOCK: sağ kenara yaslı; mouse gelince açılır, dışına tık/ayrılınca kenara girer */
.ed-yak-dock{position:fixed;right:0;top:84px;z-index:5300;display:none;align-items:flex-start;transform:translateX(286px);transition:transform .22s ease;font-family:inherit;}
.ed-yak-dock.genis{transform:translateX(0);}
.ed-yak-dock.sol{right:auto;left:0;flex-direction:row-reverse;transform:translateX(-286px);}
.ed-yak-dock.sol.genis{transform:translateX(0);}
.ed-yak-dock.sol .ed-yak-tab{border-radius:0 11px 11px 0;box-shadow:5px 6px 20px rgba(0,0,0,.45);}
.ed-yak-dock.sol .ed-yak-tepsi{border-radius:0 12px 12px 0;}
.ed-yak-taraf{height:22px;width:24px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #3a4a5c;background:#1a2733;color:#cfe0f0;padding:0;}
.ed-yak-taraf:hover{background:#243244;border-color:#1d9bf0;color:#fff;}
.ed-yak-tab{width:34px;margin-top:10px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:13px 0;background:#17a34a;color:#fff;border-radius:11px 0 0 11px;cursor:pointer;box-shadow:-5px 6px 20px rgba(0,0,0,.45);user-select:none;}
.ed-yak-dock.gal-drop .ed-yak-tab{box-shadow:-5px 6px 20px rgba(0,0,0,.45),0 0 0 3px rgba(29,155,240,.6);}
.ed-yak-dock.gal-drop.sol .ed-yak-tab{box-shadow:5px 6px 20px rgba(0,0,0,.45),0 0 0 3px rgba(29,155,240,.6);}
.ed-yak-dock.gal-drop-hover .ed-yak-tab{background:#1d9bf0;transform:scale(1.07);}
.ed-yak-dock.gal-drop-hover .ed-yak-tepsi{outline:2px dashed #1d9bf0;outline-offset:-4px;}
.ed-yak-tab-ikon{font-size:20px;line-height:1;width:24px;height:24px;display:flex;align-items:center;justify-content:center;}
.ed-yak-tab-say{background:#fff;color:#128a3e;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;padding:0;box-sizing:border-box;}
.ed-yak-tepsi{width:286px;max-height:calc(100vh - 94px);display:flex;flex-direction:column;background:#1c2733;border:1px solid #2f3e4e;border-radius:12px 0 0 12px;box-shadow:0 10px 32px rgba(0,0,0,.5);overflow:hidden;}
.ed-yak-bas .ed-yak-modal-baslik{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ed-yak-altlar .ed-yak-m-geri,.ed-yak-altlar .ed-yak-m-ekle{height:34px;width:100%;border:none;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;}
.ed-yak-tepsi.acik{display:flex;}
.ed-yak-bas{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px;font-size:12px;font-weight:700;color:#e7eef5;border-bottom:1px solid #2f3e4e;}
.ed-yak-bas .ed-yak-say{background:#17a34a;color:#fff;border-radius:10px;padding:1px 7px;font-size:11px;} .ed-yak-araclar{display:inline-flex;gap:6px;align-items:center;margin-left:auto;} .ed-yak-tumsec,.ed-yak-tumsil{height:22px;padding:0 9px;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid #3a4a5c;background:#1a2733;color:#cfe0f0;white-space:nowrap;} .ed-yak-tumsec.acik{background:#17a34a;border-color:#17a34a;color:#fff;} .ed-yak-tumsil{border-color:#5a2f3a;color:#e9b8c2;} .ed-yak-tumsil:hover{background:#c0392b;border-color:#c0392b;color:#fff;}
.ed-yak-liste{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:8px;}
.ed-yak-item{position:relative;border:1px solid #33475a;border-radius:8px;overflow:hidden;background:#0f1824;cursor:grab;flex:0 0 auto;}
.ed-yak-item.suruk{opacity:.4;}
.ed-yak-item.pasif img{opacity:.38;}   /* [PDF YAKALA] seçili DEĞİL -> görsel soluk */
.ed-yak-sec{position:absolute;top:4px;left:4px;width:22px;height:22px;border:2px solid #cfd8e2;border-radius:6px;background:rgba(10,16,22,.72);color:#fff;font-size:13px;font-weight:700;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;}   /* [PDF YAKALA] seçim kutusu */
.ed-yak-sec.acik{background:#17a34a;border-color:#17a34a;}
.ed-yak-item.ins-ust{box-shadow:0 -4px 0 -1px #1d9bf0;}   /* [PDF YAKALA] ARAYA bırak -> üstte belirgin mavi çizgi (boşlukta görünür) */
.ed-yak-item.ins-alt{box-shadow:0 4px 0 -1px #1d9bf0;}    /* ARAYA bırak -> altta belirgin mavi çizgi */
.ed-yak-item.hover-box{outline:2px solid #1d9bf0;outline-offset:-2px;}   /* ÖĞE ÜSTÜNDE -> mavi dörtgen vurgu (bu öğeden sonraya ekler) */
.ed-yak-imgwrap{width:100%;display:flex;justify-content:center;background:#0f1824;} .ed-yak-item img{display:block;max-width:100%;max-height:360px;width:auto;height:auto;pointer-events:none;} .ed-yak-imgwrap.ed-yak-metinwrap{display:block;padding:10px 12px;} .ed-yak-metin-rozet{display:inline-flex;align-items:center;gap:4px;margin-bottom:6px;font-size:10px;font-weight:700;color:#8fb4d8;background:#17273a;border:1px solid #2a4a66;border-radius:6px;padding:2px 7px;letter-spacing:.3px;} .ed-yak-metin-bas{display:block;font-weight:700;color:#e7eef5;margin-bottom:3px;} .ed-yak-metin-on{font-size:11.5px;line-height:1.5;color:#c3d2e0;max-height:132px;overflow:hidden;white-space:normal;word-break:break-word;display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;}
.ed-yak-sil{position:absolute;top:4px;right:4px;width:22px;height:22px;border:none;border-radius:50%;background:rgba(10,16,22,.82);color:#fff;font-size:15px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;}
.ed-yak-sil:hover{background:#c0392b;}
.ed-yak-no{position:absolute;bottom:4px;left:4px;background:rgba(10,16,22,.78);color:#cdd8e3;font-size:10px;border-radius:5px;padding:1px 5px;}
.ed-yak-olustur{margin:0;height:36px;border:none;border-radius:9px;background:#17a34a;color:#fff;font-size:13px;font-weight:700;cursor:pointer;}
.ed-yak-olustur:hover{background:#148540;}
.ed-yak-olustur:disabled{opacity:.5;cursor:default;}
.ed-yak-bos{padding:14px 11px;font-size:11px;color:#8aa0b3;text-align:center;line-height:1.45;}
/* [PDF YAKALA] kontrol barı: şeridin hemen altında, sayfanın üstünde yüzer (üst-orta); "Öğe Seç" toggle + "Ekle ✓" — konum JS ile sar rect'ine göre */
.ed-yak-bar{position:fixed;z-index:5250;display:none;align-items:center;gap:8px;transform:translateX(-50%);}
.ed-yak-bar.acik{display:inline-flex;}
.ed-yak-ogesec{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 16px;border:1px solid #3a4a5c;border-radius:10px;background:#1c2733;color:#dbe6f0;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35);}
.ed-yak-ogesec:hover{background:#243244;}
.ed-yak-ogesec.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
.ed-yak-ekle{display:none;align-items:center;gap:7px;height:38px;padding:0 22px;border:none;border-radius:10px;background:#17a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);}
.ed-yak-ekle.acik{display:inline-flex;}
.ed-yak-ekle:hover{background:#148540;}
/* [PDF YAKALA] tepsi alt butonları: Rapor Oluştur (yeni) + Rapora Ekle (varolan) */
.ed-yak-altlar{display:flex;flex-direction:column;gap:6px;margin:8px;}
.ed-yak-olustur,.ed-yak-ekle-rapor,.ed-yak-bu{white-space:nowrap;}
.ed-yak-bu{height:36px;border:none;border-radius:9px;background:#1d9bf0;color:#fff;font-size:13px;font-weight:700;cursor:pointer;overflow:hidden;text-overflow:ellipsis;}   /* [PDF YAKALA] açık rapora hızlı ekle */
.ed-yak-bu:hover{background:#1a8cd8;}
.ed-yak-bu:disabled{opacity:.5;cursor:default;}
.ed-yak-ekle-rapor{height:34px;border:1px solid #3a506a;border-radius:9px;background:#1a2733;color:#cfe0f0;font-size:13px;font-weight:600;cursor:pointer;}
.ed-yak-ekle-rapor:hover{background:#223040;}
.ed-yak-ekle-rapor:disabled{opacity:.5;cursor:default;}
/* [PDF YAKALA] "Rapora Ekle" modalı: rapor + konum seç */
.ed-yak-modal{position:fixed;inset:0;z-index:5400;display:none;background:rgba(6,10,15,.28);}   /* [PDF YAKALA] tepsiye yaslı popover: dışına tık kapatır (hafif karartma) */
.ed-yak-modal.acik{display:block;}
.ed-yak-modal-panel{position:fixed;width:340px;max-width:92vw;max-height:80vh;display:flex;flex-direction:column;background:#141d27;border:1px solid #2b3a4a;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.55);overflow:hidden;}   /* konum JS ile tepsinin yanına */
.ed-yak-modal-bas{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 16px;border-bottom:1px solid #2b3a4a;color:#e7eef5;font-size:15px;font-weight:700;}
.ed-yak-modal-bas .kapat{border:none;background:transparent;color:#9fb2c4;font-size:20px;cursor:pointer;line-height:1;padding:0 4px;}
.ed-yak-modal-govde{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;}
.ed-yak-modal-bos{padding:22px 12px;text-align:center;color:#8aa0b3;font-size:12px;line-height:1.5;}
.ed-yak-rapor-sat{display:flex;align-items:center;gap:10px;padding:11px 12px;border:1px solid #2b3a4a;border-radius:10px;background:#1a2733;color:#dbe6f0;cursor:pointer;text-align:left;}
.ed-yak-rapor-sat:hover{background:#223040;border-color:#3a506a;}
.ed-yak-rapor-sat .ad{flex:1;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ed-yak-rapor-sat .meta{font-size:11px;color:#8aa0b3;flex:none;}
.ed-yak-konum{padding:7px 12px;border:1px dashed #3a4a5c;border-radius:8px;background:#121b24;color:#9fb2c4;font-size:12px;cursor:pointer;text-align:center;}
.ed-yak-konum:hover{border-color:#1d9bf0;color:#cfe4f5;}
.ed-yak-konum.secili{border-style:solid;border-color:#17a34a;background:rgba(23,163,74,.16);color:#dff3e6;font-weight:600;}
.ed-yak-oge-onizle{display:flex;align-items:center;gap:8px;padding:5px 10px;color:#aebccb;font-size:12px;}
.ed-yak-oge-onizle img{width:30px;height:30px;object-fit:cover;border-radius:5px;border:1px solid #2b3a4a;flex:none;}
.ed-yak-oge-onizle .baslik{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ed-yak-modal-alt{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid #2b3a4a;}
.ed-yak-modal-alt button{height:36px;padding:0 18px;border-radius:9px;border:none;font-size:13px;font-weight:700;cursor:pointer;}
.ed-yak-m-geri{background:#263543;color:#cdd8e3;}
.ed-yak-m-ekle{background:#17a34a;color:#fff;}
.ed-yak-m-ekle:disabled{opacity:.5;cursor:default;}
.ed-gd-sag{margin-left:auto;display:inline-flex;align-items:center;gap:8px;}
.ed-gd-btn{height:34px;padding:0 16px;border-radius:8px;border:none;font-size:13px;font-weight:700;cursor:pointer;}
.ed-gd-vaz{background:#eef1f5;color:#334;}
.ed-gd-kaydet{background:#1565c0;color:#fff;}
.ed-gd-kaydet.ed-gd-soluk{opacity:0.42;}   /* [ÇİZİM PAGER] kaydedilecek değişiklik yoksa Kaydet soluk */
.ed-gd-onayla.ed-gd-soluk{opacity:1;}   /* [OTO-KAYIT] "Onayla" (tik) butonu HİÇ solmaz (oto-kayıt var; her zaman tıklanabilir = bitir) */
.ed-gd-btn.ed-gd-ico{width:34px;padding:0;display:inline-flex;align-items:center;justify-content:center;}
.ed-gd-btn.ed-gd-ico svg{display:block;}
.ed-gd-tuval-sar{flex:1;min-height:120px;display:flex;background:#2b3440;padding:4px;overflow:auto;box-sizing:border-box;}
.ed-gd-tuval{display:block;margin:0 auto auto auto;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,0.3);touch-action:none;}
.ed-gd-ck-uyari{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;z-index:30;background:rgba(40,52,68,0.94);color:#eef2f7;font-size:12px;font-weight:500;padding:6px 13px;border-radius:9px;box-shadow:0 3px 14px rgba(0,0,0,0.32);max-width:90%;text-align:center;pointer-events:none;opacity:0;transition:opacity .35s ease;}
.ed-gd-ck-uyari.gor{opacity:1;}
/* [ÇİZİM ZOOM] sağ-alt kontroller — silik, fare üstüne gelince (kutu hover) belirginleşir */
.ed-gd-zoom{position:absolute;right:14px;bottom:14px;z-index:6;display:flex;align-items:center;gap:4px;background:rgba(18,26,36,0.74);border-radius:11px;padding:4px 6px;opacity:.26;transition:opacity .15s ease;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);}
.ed-gd-box:hover .ed-gd-zoom,.ed-gd-zoom:hover{opacity:1;}
.ed-gd-zbtn{width:30px;height:30px;border:none;border-radius:7px;background:rgba(255,255,255,0.13);color:#fff;font-size:17px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;}
.ed-gd-zbtn:hover{background:rgba(255,255,255,0.28);}
.ed-gd-zbtn.aktif{background:#1d9bf0;}
.ed-gd-zval{min-width:42px;text-align:center;color:#fff;font-size:12px;font-weight:600;user-select:none;}
.ed-gd-zsep{width:1px;align-self:stretch;margin:2px 2px;background:rgba(255,255,255,0.22);}
.ed-gd-zsira{color:#fff;font-size:12px;font-weight:700;padding:0 5px;user-select:none;white-space:nowrap;letter-spacing:.2px;}   /* [K] anlık sıra no (ana editör sıralamasıyla aynı) */
/* [T] AÇIK TEMA: A4 çevresi (tuval-sar) + sağ-alt zoom çubuğu koyu kalıyordu -> açık temada aydınlat (editör varsayılanı koyu, açık temada override) */
body.light-theme .ed-gd-tuval-sar{background:#e9edf3;}
body.light-theme .ed-gd-zoom{background:rgba(235,239,244,0.92);box-shadow:0 2px 10px rgba(0,0,0,0.12);}
body.light-theme .ed-gd-zbtn{background:rgba(0,0,0,0.06);color:#2a3744;}
body.light-theme .ed-gd-zbtn:hover{background:rgba(0,0,0,0.12);}
body.light-theme .ed-gd-zbtn.aktif{background:#1d9bf0;color:#fff;}
body.light-theme .ed-gd-zval{color:#2a3744;}
body.light-theme .ed-gd-zsira{color:#2a3744;}
body.light-theme .ed-gd-zsep{background:rgba(0,0,0,0.18);}
/* [M-a KONUMLANDIR PANELI] seçili öğe için boyut/konum/döndürme + hizala + katman */
.ed-gd-cergrp{display:none;position:fixed;z-index:5200;align-items:center;gap:3px;background:rgba(24,34,47,0.97);border:1px solid rgba(255,255,255,0.14);border-radius:11px;padding:4px;box-shadow:0 8px 26px rgba(0,0,0,0.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}
.ed-gd-cergrp .ed-gd-mini{width:34px;height:34px;}
.ed-gd-cergrp .ed-gd-cer-fit.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
body.light-theme .ed-gd-cergrp{background:rgba(247,249,252,0.98);border-color:#d7dee6;}
.ed-gd-konum{position:absolute;top:62px;left:14px;z-index:30;width:252px;max-height:calc(100% - 92px);overflow-y:auto;display:flex;flex-direction:column;background:rgba(18,26,36,0.95);border:1px solid rgba(255,255,255,0.12);border-radius:13px;box-shadow:0 8px 30px rgba(0,0,0,0.42);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);color:#e7edf3;font-size:13px;}
.ed-gd-konum-bas{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;font-weight:700;font-size:14px;border-bottom:1px solid rgba(255,255,255,0.1);}
.ed-gd-konum-kapat{width:26px;height:26px;border:none;background:transparent;color:#aeb8c4;cursor:pointer;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;}
.ed-gd-konum-kapat:hover{background:rgba(255,255,255,0.1);color:#fff;}
.ed-gd-konum-ic{padding:4px 12px 12px;transition:opacity .12s;}
.ed-gd-konum-blk{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#8c98a6;margin:11px 0 6px;}
.ed-gd-konum-g2{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
.ed-gd-konum-g2 button{height:36px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);color:#dfe6ee;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;padding:0 9px;display:inline-flex;align-items:center;justify-content:flex-start;gap:7px;transition:background .12s,border-color .12s;min-width:0;}
.ed-gd-konum-g2 button svg{flex:none;opacity:.85;}
.ed-gd-konum-g2 button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ed-gd-konum-g2 button:hover:not(:disabled){background:rgba(29,155,240,0.22);border-color:rgba(29,155,240,0.5);color:#fff;}
.ed-gd-konum-g2 button:hover:not(:disabled) svg{opacity:1;}
.ed-gd-konum-g2 button:disabled{opacity:.4;cursor:default;}
.ed-gd-konum-wh{display:flex;align-items:flex-end;gap:7px;margin-top:7px;}
.ed-gd-konum-wh label{flex:1;display:flex;flex-direction:column;gap:3px;font-size:11px;color:#9aa6b2;min-width:0;}
.ed-gd-konum-wh input{width:100%;height:32px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#fff;border-radius:7px;padding:0 8px;font-size:13px;box-sizing:border-box;-moz-appearance:textfield;}
.ed-gd-konum-wh input:focus{outline:none;border-color:#1d9bf0;}
.ed-gd-konum-wh input::-webkit-inner-spin-button,.ed-gd-konum-wh input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
.ed-gd-konum-wh .k-oran{width:34px;height:32px;flex:none;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#cfd8e2;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}
.ed-gd-konum-wh .k-oran.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
.ed-gd-mini.ed-gd-konum-btn.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
body.light-theme .ed-gd-konum{background:rgba(247,249,252,0.97);border-color:#d7dee6;color:#1a2430;}
body.light-theme .ed-gd-konum-g2 button{background:#fff;border-color:#d7dee6;color:#2a3744;}
body.light-theme .ed-gd-konum-wh input{background:#fff;border-color:#d0d8e0;color:#15202b;}
/* [KATMANLAR] Konumlandir paneli sekmeleri + katman listesi (Canva-benzeri) */
.ed-gd-konum-tabs{display:flex;gap:2px;padding:0 10px;border-bottom:1px solid rgba(255,255,255,0.09);}
.ed-gd-ktab{flex:1;background:none;border:none;color:#9fb0c3;font-size:12.5px;font-weight:600;padding:9px 4px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;}
.ed-gd-ktab:hover{color:#cdd7e2;}
.ed-gd-ktab.aktif{color:#e7edf3;border-bottom-color:#1d9bf0;}
.ed-gd-konum-kat{flex-direction:column;gap:8px;padding:10px 12px 12px;}
.ed-gd-kat-filt{display:flex;gap:3px;background:rgba(255,255,255,0.06);border-radius:9px;padding:3px;}
.ed-gd-kfilt{flex:1;background:none;border:none;color:#9fb0c3;font-size:11.5px;font-weight:600;padding:6px 4px;border-radius:7px;cursor:pointer;white-space:nowrap;}
.ed-gd-kfilt:hover{color:#dfe6ee;}
.ed-gd-kfilt.aktif{background:rgba(255,255,255,0.15);color:#fff;}
.ed-gd-kat-liste{position:relative;display:flex;flex-direction:column;gap:5px;max-height:46vh;overflow-y:auto;}
.ed-gd-kat-row{display:flex;align-items:center;gap:8px;padding:5px 7px;background:rgba(255,255,255,0.05);border:1px solid transparent;border-radius:9px;cursor:pointer;user-select:none;-webkit-user-select:none;}
.ed-gd-kat-row:hover{background:rgba(255,255,255,0.1);}
.ed-gd-kat-row.sec{border-color:#1d9bf0;background:rgba(29,155,240,0.16);}
.ed-gd-kat-row.suru{opacity:.45;}
.ed-gd-kat-tut{flex:none;display:inline-flex;align-items:center;color:#7f8fa3;cursor:grab;}
.ed-gd-kat-th{flex:none;border-radius:3px;display:block;}
.ed-gd-kat-ad{flex:1;min-width:0;font-size:12px;color:#cdd7e2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ed-gd-kat-ind{position:absolute;left:3px;right:3px;height:2px;background:#1d9bf0;border-radius:2px;display:none;pointer-events:none;box-shadow:0 0 4px rgba(29,155,240,0.6);}
.ed-gd-kat-bos{color:#8794a5;font-size:12px;text-align:center;padding:16px 0;}
body.light-theme .ed-gd-konum-tabs{border-bottom-color:#e0e5ec;}
body.light-theme .ed-gd-ktab{color:#5b6775;}
body.light-theme .ed-gd-ktab:hover{color:#2a3744;}
body.light-theme .ed-gd-ktab.aktif{color:#162029;}
body.light-theme .ed-gd-kat-filt{background:#eef1f5;}
body.light-theme .ed-gd-kfilt{color:#5b6775;}
body.light-theme .ed-gd-kfilt.aktif{background:#fff;color:#162029;box-shadow:0 1px 3px rgba(0,0,0,0.1);}
body.light-theme .ed-gd-kat-row{background:#f1f4f8;}
body.light-theme .ed-gd-kat-row:hover{background:#e6ebf1;}
body.light-theme .ed-gd-kat-row.sec{background:rgba(29,155,240,0.13);}
body.light-theme .ed-gd-kat-ad{color:#3a4654;}
/* [SAĞ TIK MENÜ] çizim/görsel editör bağlam menüsü — DİKEY panel: ikon sırası + katman butonları + açık Boyut (mm) */
.ed-ck-ctx{position:fixed;z-index:6000;width:244px;display:flex;flex-direction:column;background:#1b2735;border:1px solid #2c3a4a;border-radius:11px;padding:7px;box-shadow:0 10px 32px rgba(0,0,0,0.45);color:#e7edf3;}
.ed-ck-sep{height:1px;background:rgba(255,255,255,0.12);margin:7px 3px;}
.ed-ck-ikonlar{display:flex;gap:2px;justify-content:space-between;}
.ed-ck-ikonlar button{flex:1;height:34px;padding:0;display:inline-flex;align-items:center;justify-content:center;background:none;border:none;color:inherit;border-radius:7px;cursor:pointer;}
.ed-ck-ikonlar button svg{display:block;}
.ed-ck-ikonlar button:hover:not(:disabled){background:rgba(255,255,255,0.1);}
.ed-ck-ikonlar button:disabled{opacity:.35;cursor:default;}
.ed-ck-kat{display:flex;gap:6px;}
.ed-ck-kat button{flex:1;height:34px;display:inline-flex;align-items:center;justify-content:center;gap:6px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.14);color:#dfe6ee;border-radius:8px;font-size:12px;font-weight:500;cursor:pointer;min-width:0;}
.ed-ck-kat button svg{flex:none;opacity:.85;}
.ed-ck-kat button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ed-ck-kat button:hover{background:rgba(29,155,240,0.22);border-color:rgba(29,155,240,0.5);color:#fff;}
.ed-ck-disa{display:flex;gap:6px;flex-wrap:wrap;}
.ed-ck-disa button{flex:1 1 72px;min-width:0;height:34px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.14);color:#dfe6ee;border-radius:8px;font-size:12px;font-weight:500;cursor:pointer;}
.ed-ck-disa button svg{flex:none;opacity:.85;}
.ed-ck-disa button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ed-ck-disa button:hover{background:rgba(29,155,240,0.22);border-color:rgba(29,155,240,0.5);color:#fff;}
body.light-theme .ed-ck-disa button{background:#fff;border-color:#d7dee6;color:#2a3744;}
body.light-theme .ed-ck-disa button:hover{background:rgba(29,155,240,0.12);border-color:#1d9bf0;color:#15202b;}
.ed-ck-boyut{padding:2px 3px 3px;}
.ed-ck-boyut-bas{font-size:12px;font-weight:500;color:#9aa6b2;margin-bottom:7px;}
.ed-ck-boyut-row{display:flex;gap:7px;align-items:flex-end;}
.ed-ck-boyut-row label{flex:1;display:flex;flex-direction:column;gap:3px;font-size:11px;color:#9aa6b2;min-width:0;}
.ed-ck-boyut-row input{width:100%;height:32px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#fff;border-radius:7px;padding:0 8px;font-size:13px;box-sizing:border-box;-moz-appearance:textfield;}
.ed-ck-boyut-row input:focus{outline:none;border-color:#1d9bf0;}
.ed-ck-boyut-row input::-webkit-inner-spin-button,.ed-ck-boyut-row input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
.ed-ck-oran{width:34px;height:32px;flex:none;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#cfd8e2;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}
.ed-ck-oran.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
body.light-theme .ed-ck-ctx{background:#fff;border-color:#d7dee6;color:#2a3744;box-shadow:0 10px 32px rgba(16,24,40,0.2);}
body.light-theme .ed-ck-sep{background:#e5e9ee;}
body.light-theme .ed-ck-ikonlar button:hover:not(:disabled){background:#eef1f5;}
body.light-theme .ed-ck-kat button{background:#fff;border-color:#d7dee6;color:#2a3744;}
body.light-theme .ed-ck-boyut-bas{color:#8893a0;}
body.light-theme .ed-ck-boyut-row label{color:#5b6775;}
body.light-theme .ed-ck-boyut-row input{background:#fff;border-color:#d0d8e0;color:#15202b;}
body.light-theme .ed-ck-oran{background:#fff;border-color:#d0d8e0;color:#3a4654;}
.ed-gd-yazi-inp{position:fixed;z-index:5100;border:1px solid #1565c0;border-radius:4px;padding:2px 6px;font-family:Arial;background:#fff;color:#111;box-shadow:0 2px 10px rgba(0,0,0,0.25);min-width:120px;}
/* [ŞEKİL METNİ] geometrik şekil içine metin düzenleme textarea'sı (şekil sınırlarına oturur) */
.ed-gd-sekil-inp{position:fixed;z-index:5100;box-sizing:border-box;border:1px dashed #1d9bf0;border-radius:4px;padding:2px;margin:0;font-family:Arial;line-height:1.28;text-align:center;background:rgba(255,255,255,0.93);color:#111;resize:none;overflow:hidden;outline:none;box-shadow:0 2px 10px rgba(0,0,0,0.22);}
body:not(.light-theme) .ed-gd-sekil-inp{background:rgba(23,33,46,0.95);color:#e7edf3;border-color:#1d9bf0;}
.ed-gd-mdinp{position:fixed;z-index:5100;box-sizing:border-box;padding:0 1px;margin:0;border:0;outline:2px solid #1d9bf0;outline-offset:0;border-radius:2px;overflow:visible;white-space:pre;overflow-wrap:normal;word-break:keep-all;box-shadow:0 2px 12px rgba(0,0,0,0.28);min-width:8px;}
.ed-gd-hlprev{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:5050;}
.ed-gd-hlprev i{position:absolute;opacity:0.35;border-radius:1px;}
/* [PDF METİN DÜZENLE] hover vurgusu = hafif DOM kutusu (fixed; ciz() yerine -> uzun sayfada gecikmesiz) */
.ed-gd-mdhover{position:fixed;pointer-events:none;z-index:5050;box-sizing:border-box;background:rgba(29,155,240,0.14);border:1px solid rgba(29,155,240,0.95);border-radius:2px;}
html.x-mobile.x-dik .ed-gd-box{width:100%;height:100%;}
html.x-mobile.x-dik .ed-gd-say input[type=range]{width:60px;}
html.x-mobile.x-dik .ed-gd-ust{gap:6px;padding:6px 8px;}
body:not(.light-theme) .ed-gd-box{background:#0f1720;}
body:not(.light-theme) .ed-gd-ust{background:#121c27;border-color:#24323f;}
body:not(.light-theme) .ed-gd-tool,body:not(.light-theme) .ed-gd-mini{background:#1b2735;border-color:#2c3a4a;color:#e7e9ea;}
body:not(.light-theme) .ed-gd-tool.aktif,body:not(.light-theme) .ed-gd-mini.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;}
body:not(.light-theme) .ed-gd-vaz{background:#24323f;color:#e7e9ea;}
body:not(.light-theme) .ed-gd-say{color:#9aa6b2;}
body:not(.light-theme) .ed-gd-yazi-inp{background:#1b2735;color:#e7e9ea;border-color:#1d9bf0;}
/* [ÇİZİM BOYUT 2026-11-13] şekle çift-tık -> X-Y ölçü menüsü (dikdörtgen/elips) */
.ed-gd-boyut-pop{position:fixed;z-index:5200;background:#fff;border:1px solid #d0d7de;border-radius:10px;padding:10px 11px;box-shadow:0 6px 24px rgba(0,0,0,0.22);min-width:190px;font-size:13px;color:#0f1419;}
.ed-gd-bp-baslik{font-weight:700;font-size:12px;margin-bottom:8px;color:#536471;}
.ed-gd-bp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:7px;}
.ed-gd-bp-row input{width:74px;padding:6px 7px;border:1px solid #d0d7de;border-radius:7px;font-size:13px;text-align:right;background:#fff;color:#0f1419;}
.ed-gd-bp-oran{display:flex;align-items:center;gap:7px;margin:2px 0 9px;font-size:12px;font-weight:600;color:#475569;cursor:pointer;user-select:none;}
.ed-gd-bp-oran input{width:15px;height:15px;flex:none;cursor:pointer;accent-color:#1d9bf0;}
body:not(.light-theme) .ed-gd-bp-oran{color:#9aa6b2;}
.ed-gd-bp-alt{display:flex;justify-content:flex-end;gap:7px;margin-top:4px;}
.ed-gd-bp-alt button{border:none;border-radius:7px;padding:7px 14px;font-size:12px;font-weight:600;cursor:pointer;}
.ed-gd-bp-iptal{background:#eff3f4;color:#0f1419;}
.ed-gd-bp-uygula{background:#1d9bf0;color:#fff;}
body:not(.light-theme) .ed-gd-boyut-pop{background:#1b2735;border-color:#2c3a4a;color:#e7e9ea;}
body:not(.light-theme) .ed-gd-bp-baslik{color:#9aa6b2;}
body:not(.light-theme) .ed-gd-bp-row input{background:#0f1720;border-color:#2c3a4a;color:#e7e9ea;}
body:not(.light-theme) .ed-gd-bp-iptal{background:#24323f;color:#e7e9ea;}
#editorModal .ed-metin{outline:none;border:1px dashed #d0d7de;border-radius:6px;padding:5px 8px;min-height:20px;background:#fff;}
#editorModal .ed-metin.ed-abas{font-weight:700 !important;background:transparent;border-left:3px solid #f97316;padding-left:9px;}
body:not(.light-theme) #editorModal .ed-metin.ed-abas{background:transparent;border-left-color:#f97316;}
#editorModal .ed-metin.ed-abas:empty:before{content:"Başlık yazın…";}
#editorModal .ed-metin:empty:before{content:"Metin yazın…";color:#9aa3ad;}
#editorModal .ed-metin:focus{border-color:#1DA1F2;border-style:solid;background:rgba(29,161,242,0.04);}
#editorModal .ed-metin a{color:#1565c0;text-decoration:underline;cursor:text;}   /* [SATIR-İÇİ LİNK] editörde link görünümü; düzenleme için cursor text */
#editorModal .ed-metin ul,#editorModal .ed-metin ol{margin:4px 0;padding-left:1.7em;}   /* [LİSTE/GİRİNTİ] madde/numara listesi editörde görünür işaretli */
#editorModal .ed-metin li{margin:2px 0;}
#editorModal .ed-metin ul{list-style:disc;}
#editorModal .ed-metin ol{list-style:decimal;}
#editorModal .ed-metin ul ul{list-style:circle;}
#editorModal .ed-metin ol ol{list-style:lower-alpha;}
#editorModal .ed-tur{flex:none;display:none;align-self:flex-start;font-size:11px;padding:3px 5px;border:1px solid #d0d7de;border-radius:6px;background:#fff;color:#334;cursor:pointer;}
#editorModal .ed-parca:hover .ed-tur{display:inline-block;}
/* "Başka bölüme taşı": büyük açılır kutu yerine başlığın sağında KALEM ikonu + açılır menü. */
#editorModal .ed-kume-wrap{vertical-align:middle;}
/* [titreme önleme] kalem hep yerinde, soluk; kart üstüne gelince hafif, buton üstünde tam opak. Küçültüldü. */
#editorModal .ed-kume-kalem{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:1px solid transparent;background:transparent;color:#8a94a0;border-radius:6px;cursor:pointer;padding:0;opacity:.3;transition:opacity .12s,color .12s,background .12s,border-color .12s;}
#editorModal .ed-card:hover .ed-kume-kalem{opacity:.6;}
#editorModal .ed-card:hover .ed-kume-kalem:hover,#editorModal .ed-pz-wrap.acik .ed-kume-kalem{opacity:1;}
#editorModal .ed-kume-kalem:hover,#editorModal .ed-pz-wrap.acik .ed-kume-kalem{color:#1565c0;background:#eef5ff;border-color:#9ec5f0;}
#editorModal .ed-kume-satir{margin:0 0 8px;}
#editorModal .ed-kume-menu{min-width:180px;max-height:300px;overflow:auto;}
#editorModal .ed-kume-opt{text-align:left;font-size:12px;font-weight:600;color:#334;background:transparent;border:none;border-radius:6px;padding:7px 10px;cursor:pointer;width:100%;white-space:nowrap;}
#editorModal .ed-kume-opt:hover{background:#eef5ff;color:#1565c0;}
/* [GALERİ SAĞ-TIK MENÜSÜ] kart/küme sağ-tık -> "Sil". Menü body'ye eklenir (#editorModal DIŞINDA) -> buton stilini
   KENDİ içinde TAM sıfırla (yoksa native buton = açık gri kutu, tema uyumsuz). İki tema (varsayılan=koyu). */
#ed-gal-ctx{position:fixed;z-index:6300;width:max-content;min-width:0;max-width:300px;max-height:min(62vh,440px);overflow-y:auto;overflow-x:hidden;background:#ffffff;border:1px solid #d7dde6;border-radius:11px;box-shadow:0 14px 36px rgba(10,16,24,.32);padding:5px;}
#ed-gal-ctx .ed-kume-opt{display:flex;align-items:center;width:100%;box-sizing:border-box;text-align:left;background:transparent;border:none;border-radius:7px;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:600;color:#2a3b4d;cursor:pointer;white-space:nowrap;}
#ed-gal-ctx .ed-kume-opt:hover{background:#eef3fb;}
#ed-gal-ctx .ed-gal-ctx-ad{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
#ed-gal-ctx .ed-gal-ctx-bas{padding:8px 12px 3px;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8a97a6;white-space:nowrap;}
#ed-gal-ctx .ed-gal-ctx-ayrac{height:1px;background:#e6ebf2;margin:5px 8px;}
#ed-gal-ctx .ed-gal-ctx-sil{color:#d13b2e;}
#ed-gal-ctx .ed-gal-ctx-sil:hover{background:#fdeceb;color:#c0392b;}
body:not(.light-theme) #ed-gal-ctx{background:#1b2735;border-color:#30425a;box-shadow:0 14px 36px rgba(0,0,0,.55);}
body:not(.light-theme) #ed-gal-ctx .ed-kume-opt{color:#cdd6e0;}
body:not(.light-theme) #ed-gal-ctx .ed-kume-opt:hover{background:#263546;}
body:not(.light-theme) #ed-gal-ctx .ed-gal-ctx-bas{color:#7e8ea0;}
body:not(.light-theme) #ed-gal-ctx .ed-gal-ctx-ayrac{background:#30425a;}
body:not(.light-theme) #ed-gal-ctx .ed-gal-ctx-sil{color:#ff7a6e;}
body:not(.light-theme) #ed-gal-ctx .ed-gal-ctx-sil:hover{background:#3a201d;color:#ff7a6e;}
#editorModal .ed-metin-sil{flex:none;width:26px;height:26px;border:1px solid #d0d7de;background:#fff;color:#e0245e;border-radius:6px;font-size:16px;line-height:1;cursor:pointer;}
#editorModal .ed-metin-sil:hover{background:#ffeef0;}
/* [KÖŞE SİL] başlık/metin/link/görsel ortak: "−" sil butonu içeriğin kendi input kutusunun SAĞ-ÜST köşesinde.
   Konum (absolute) her cihazda; "gizle -> fare gelince göster" YALNIZ fareli cihazda (@media hover) -> dokunmatikte hep görünür.
   Başlık .ed-h2-box içinde -> kart sağ-üstündeki çöp kutusuyla (.ed-kart-ust) çakışmaz. */
#editorModal .ed-parca{position:relative;}
#editorModal .ed-h2-box{position:relative;flex:0 0 auto;max-width:100%;display:inline-block;}
#editorModal .ed-parca>.ed-metin-sil,#editorModal .ed-h2-box>.ed-baslik-sil{position:absolute;top:3px;right:3px;z-index:3;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;padding:0;font-size:15px;box-shadow:0 1px 4px rgba(16,24,40,0.14);transition:opacity .12s,background .12s,border-color .12s;}
@media (hover:hover) and (pointer:fine){
#editorModal .ed-parca>.ed-metin-sil,#editorModal .ed-h2-box>.ed-baslik-sil{opacity:0;pointer-events:none;}
#editorModal .ed-parca:hover>.ed-metin-sil,#editorModal .ed-h2-row:hover .ed-h2-box>.ed-baslik-sil{opacity:1;pointer-events:auto;}
}
/* [LİNK AÇ] "Aç" butonu LİNKİN BAŞINDA = input'un SOL-ÜST köşesinde (left:4px), TAM BOYUT (22px); link metni padding-left:32px ile butonun SAĞINDAN başlar (örtüşme YOK). Sil butonu gibi ama gizli DEĞİL: normalde SİLİK (opacity .4), mouse gelince OPAK+tıklanır. Düz tık yine .ed-link-edit'i DÜZENLER. Link boşsa gizli. */
#editorModal .ed-link-wrap{position:relative;max-width:100%;}
#editorModal .ed-link-wrap>.ed-link-edit{padding-left:32px;}   /* [LİNK AÇ] sol baştaki "Aç" butonuna yer aç -> link metni butonun sağından başlar (örtüşme yok) */
#editorModal .ed-link-wrap.ed-link-bos>.ed-link-edit{padding-left:8px;}   /* link BOŞ (buton yok) -> girinti normale döner */
#editorModal .ed-link-wrap>.ed-link-ac{position:absolute;top:3px;left:4px;z-index:3;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:1px solid #d0d7de;border-radius:6px;background:#fff;color:#1565c0;cursor:pointer;opacity:.4;box-shadow:0 1px 4px rgba(16,24,40,0.14);transition:opacity .12s,background .12s,border-color .12s;}
#editorModal .ed-link-wrap>.ed-link-ac svg{width:14px;height:14px;display:block;}
#editorModal .ed-link-wrap:hover>.ed-link-ac,#editorModal .ed-link-wrap>.ed-link-ac:hover{opacity:1;}
#editorModal .ed-link-wrap>.ed-link-ac:hover{background:#eef5ff;border-color:#1565c0;}
#editorModal .ed-link-wrap>.ed-link-ac.ed-link-bos{display:none;}   /* [LİNK AÇ GİZLE] link boşsa buton yok */
body:not(.light-theme) #editorModal .ed-link-wrap>.ed-link-ac{background:#1b2735;color:#4ea3ec;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-link-wrap>.ed-link-ac:hover{background:#1e3650;border-color:#1d9bf0;}
#editorModal .ed-link{display:block;font-size:12px;color:#1565c0;word-break:break-all;text-decoration:none;}
#editorModal .ed-link:hover{text-decoration:underline;}
#editorModal .ed-link-edit{outline:none;border:1px dashed #d0d7de;border-radius:6px;padding:4px 8px;min-height:18px;background:#fff;cursor:text;}
#editorModal .ed-link-edit:empty:before{content:"Bağlantı URL'si…";color:#9aa3ad;}
#editorModal .ed-link-edit:focus{border-color:#1565c0;border-style:solid;background:rgba(21,101,192,0.05);}
#editorModal .ed-ustswap{margin-left:6px;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#334;cursor:pointer;user-select:none;padding:2px 8px;border:1px solid #d0d7de;border-radius:16px;background:#f6f8fa;}
#editorModal .ed-ustswap input{width:16px;height:16px;cursor:pointer;accent-color:#1DA1F2;}
#editorModal .ed-line{border:0;border-top:2px solid #d0d7de;margin:2px 0 18px;}
#editorModal .ed-ekle-zon{display:flex;justify-content:flex-start;align-items:center;min-height:18px;margin:0 0 4px;}
/* [titreme önleme] "+ Bölüm" hep yerinde + çok saydam; bölge üstüne gelince hafif, buton üstünde tam opak. */
#editorModal .ed-bolum-ekle{display:inline-block;font-size:11px;font-weight:700;color:#1565c0;background:#eef5ff;border:1px dashed #9ab;border-radius:13px;padding:3px 10px;cursor:pointer;opacity:.2;transition:opacity .12s,background .12s,color .12s;}
#editorModal .ed-ekle-zon:hover .ed-bolum-ekle{opacity:.55;}
#editorModal .ed-ekle-zon:hover .ed-bolum-ekle:hover,#editorModal .ed-ekle-zon.hep .ed-bolum-ekle{opacity:1;}
#editorModal .ed-ekle-zon.hep{justify-content:center;margin:10px 0;}
#editorModal .ed-ekle-zon.hep .ed-bolum-ekle{font-size:13px;padding:8px 22px;opacity:1;}
#editorModal .ed-bolum-ekle:hover{background:#1565c0;color:#fff;}
/* [ÇİZİM KAĞIDI] "+ Çizim" butonu (Bölüm'ün yanında, teal aksan) + çizim görseli üstünde "Düzenle" overlay */
#editorModal .ed-cizim-ekle{display:inline-block;margin-left:7px;font-size:11px;font-weight:700;color:#0e7c66;background:#e6f7f1;border:1px dashed #6cc;border-radius:13px;padding:3px 10px;cursor:pointer;opacity:.2;transition:opacity .12s,background .12s,color .12s;}
#editorModal .ed-ekle-zon:hover .ed-cizim-ekle{opacity:.55;}
#editorModal .ed-ekle-zon:hover .ed-cizim-ekle:hover,#editorModal .ed-ekle-zon.hep .ed-cizim-ekle{opacity:1;}
#editorModal .ed-ekle-zon.hep .ed-cizim-ekle{font-size:13px;padding:8px 22px;opacity:1;}
#editorModal .ed-cizim-ekle:hover{background:#0e7c66;color:#fff;}
body:not(.light-theme) #editorModal .ed-cizim-ekle{background:#0f3b32;color:#5fd3b4;border-color:#2b6b5c;}
#editorModal .ed-ck-sar{position:relative;display:inline-block;max-width:100%;}
/* [ÇİZİM TEMA] çizim görseli ŞEFFAF -> A4 zemini CSS'ten (temaya göre); açık=beyaz sayfa, koyu=koyu sayfa */
#editorModal .ed-ck-img{background:#ffffff;border:1px solid rgba(136,153,166,0.28);box-shadow:0 1px 6px rgba(0,0,0,0.12);transition:filter .22s ease;}
#editorModal .ed-ck-img.ed-ck-pdftop{aspect-ratio:1/1.414;object-fit:cover;object-position:top center;height:auto;}   /* [PDF ÖNİZLEME] A4'ten uzun PDF sayfası kartta A4 oranında + üst kısım (ilk A4) görünür; editörde tam sayfa düzenlenir */
body:not(.light-theme) #editorModal .ed-ck-img{background:#17212e;border-color:rgba(136,153,166,0.3);box-shadow:0 1px 8px rgba(0,0,0,0.45);}
/* [SINIRSIZ ROZET] çizim >1 A4'e uzatılmışsa kart sağ-üst köşesinde "N sayfa" rozeti (uzatıldığını belli eder) */
#editorModal .ed-ck-badge{position:absolute;top:8px;right:8px;z-index:4;display:inline-flex;align-items:center;gap:4px;background:rgba(21,101,192,0.94);color:#fff;font-size:10.5px;font-weight:700;padding:3px 8px 3px 7px;border-radius:11px;box-shadow:0 2px 8px rgba(0,0,0,0.32);pointer-events:none;letter-spacing:.2px;line-height:1;}
/* [ÇİZİM DÜZENLE] buton çizim kağıdının TAM ORTASINDA; kartta gezinince kağıt hafif blur'lanır + buton şık belirir */
#editorModal .ed-ck-duzenle{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:3;background:rgba(21,101,192,.82);color:#fff;border:none;border-radius:18px;padding:7px 18px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4);opacity:.32;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);transition:opacity .2s ease,background .2s ease,transform .2s ease;}
#editorModal .ed-ck-sar:hover .ed-ck-img{filter:blur(2px);}
#editorModal .ed-ck-sar:hover .ed-ck-duzenle{opacity:1;transform:translate(-50%,-50%) scale(1.05);}
#editorModal .ed-ck-duzenle:hover{background:#0d4f98;transform:translate(-50%,-50%) scale(1.08);}
#editorModal .ed-pe-wrap{position:relative;display:inline-block;margin:0 0 10px;}
#editorModal .ed-pe-btn{font-size:12px;font-weight:600;color:#1565c0;background:#fff;border:1px dashed #9ab;border-radius:7px;padding:5px 12px;cursor:pointer;}
#editorModal .ed-pe-wrap:hover .ed-pe-btn{background:#eef5ff;}
#editorModal .ed-pe-menu{display:none;position:absolute;top:100%;left:0;z-index:6;background:#fff;border:1px solid #d0d7de;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,0.14);padding:4px;flex-direction:column;min-width:130px;}
#editorModal .ed-pe-wrap:hover .ed-pe-menu{display:flex;}
#editorModal .ed-pe{text-align:left;font-size:12px;font-weight:600;color:#334;background:transparent;border:none;border-radius:6px;padding:7px 10px;cursor:pointer;}
#editorModal .ed-pe:hover{background:#eef5ff;color:#1565c0;}
#editorModal .ed-pz{display:flex;justify-content:flex-start;min-height:2px;margin:-1px 0;}   /* öğeler arası boşluğu daralt */
#editorModal .ed-pz-wrap{position:relative;display:inline-flex;}
#editorModal .ed-pz>.ed-pz-wrap{width:26px;justify-content:center;}   /* "+" sabit 26px sol sütun -> ⠿ ile aynı merkez (hizalı) */
/* [titreme önleme] display yerine OPACITY: işaret HEP yerinde durur (yerleşim kaymaz) -> mouse gezince
   titremez. Varsayılan çok saydam; bölge üstüne gelince hafif, butonun üstüne gelince tam opak. Küçültüldü. */
#editorModal .ed-pz-art{display:inline-flex;width:15px;height:15px;border-radius:50%;border:1px solid #9ab;background:#eef5ff;color:#1565c0;font-size:11px;font-weight:700;line-height:1;cursor:pointer;padding:0;align-items:center;justify-content:center;opacity:.18;transition:opacity .12s,background .12s,color .12s;}
#editorModal .ed-pz:hover .ed-pz-art{opacity:.5;}
#editorModal .ed-pz:hover .ed-pz-art:hover,#editorModal .ed-pz-wrap.acik .ed-pz-art{opacity:1;}
#editorModal .ed-pz-wrap.acik .ed-pz-art{background:#1565c0;color:#fff;}
#editorModal .ed-pz-menu{display:none;position:absolute;top:100%;left:0;margin-top:2px;z-index:7;background:#fff;border:1px solid #d0d7de;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,0.16);padding:4px;flex-direction:column;min-width:130px;}
#editorModal .ed-pz-wrap.acik .ed-pz-menu{display:flex;}
#editorModal .ed-ekle-zon.ed-drop{min-height:30px;background:#eef5ff;border:2px dashed #1565c0;border-radius:8px;margin:4px 0;}
#editorModal .ed-card-man{border-style:dashed;}
#editorModal .ed-kltut{display:inline-block;margin:0 0 8px;font-size:11px;font-weight:600;color:#1565c0;background:#eef5ff;border:1px solid #c0c7cf;border-radius:12px;padding:3px 9px;cursor:grab;user-select:none;opacity:.3;transition:opacity .12s;}   /* [SİLİK] mouse kartın üstünde değilken silik; kart-hover/direkt-hover'da opak (ed-sira deseni) */
#editorModal .ed-card:hover .ed-kltut{opacity:.7;}
#editorModal .ed-kltut:hover{opacity:1;}
#editorModal .ed-kltut:active{cursor:grabbing;}
/* [SAĞ-TIK BİÇİM PANELİ] başlık (tüm başlık) + metin seçimi (satır-içi). */
#ed-rt-panel{position:fixed;display:none;z-index:3200;min-width:230px;background:#fff;border:1px solid #cfd7df;border-radius:10px;padding:8px;box-shadow:0 8px 28px rgba(16,24,40,0.22);font-size:12px;color:#1f2b38;}
#ed-rt-panel .rt-title{font-size:11px;font-weight:700;color:#1565c0;margin:0 2px 7px;padding-bottom:5px;border-bottom:1px solid #eef1f4;}
#ed-rt-panel .rt-row{display:flex;align-items:center;gap:7px;margin:5px 2px;font-size:11px;color:#57606a;font-weight:600;}
#ed-rt-panel label.rt-row,#ed-rt-panel .rt-row label{display:flex;align-items:center;gap:5px;}
#ed-rt-panel select,#ed-rt-panel input[type=number]{font-size:12px;padding:3px 5px;border:1px solid #d0d7de;border-radius:6px;color:#15202b;background:#fff;height:28px;box-sizing:border-box;}
#ed-rt-panel select{max-width:150px;}
#ed-rt-panel input[type=color]{width:28px;height:28px;padding:0;border:1px solid #d0d7de;border-radius:6px;background:#fff;cursor:pointer;}
/* [BOYUT COMBO] yazı boyutu = YAZILABİLİR dropdown (çizim editörü dropdown stili + klavye ile yazma): input + ▾ chevron + preset popup (body'ye fixed, kırpılmaz). Mevcut input KORUNUR (data-t / .rt-size handler'ları çalışmaya devam eder); popup seçimi value set edip 'input'+'change' tetikler. */
.ed-szc{position:relative;display:inline-flex;align-items:center;vertical-align:middle;}
.ed-szc .ed-szc-inp{-moz-appearance:textfield;padding-right:15px;}
.ed-szc .ed-szc-inp::-webkit-inner-spin-button,.ed-szc .ed-szc-inp::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
.ed-szc .ed-szc-dd{position:absolute;right:2px;top:1px;bottom:1px;width:14px;border:none;background:transparent;color:inherit;cursor:pointer;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:9px;opacity:.6;line-height:1;}
.ed-szc .ed-szc-dd:hover{opacity:1;}
.ed-szc-pop{position:fixed;z-index:6200;max-height:232px;overflow-y:auto;background:#fff;border:1px solid #d0d7de;border-radius:9px;box-shadow:0 12px 34px rgba(0,0,0,.26);padding:4px;min-width:52px;box-sizing:border-box;}
.ed-szc-pop .ed-szc-opt{padding:5px 10px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;text-align:center;color:#15202b;white-space:nowrap;}
.ed-szc-pop .ed-szc-opt:hover,.ed-szc-pop .ed-szc-opt.sel{background:#1d9bf0;color:#fff;}
body:not(.light-theme) .ed-szc-pop{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-szc-pop .ed-szc-opt{color:#e7e9ea;}
.ed-tepsi-menu{position:fixed;z-index:6200;display:flex;gap:3px;padding:4px;background:#fff;border:1px solid #d0d7de;border-radius:10px;box-shadow:0 12px 34px rgba(0,0,0,.26);box-sizing:border-box;}
.ed-tepsi-menu .ed-tepsi-opt{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:none;background:transparent;border-radius:8px;color:#1565c0;cursor:pointer;transition:background .12s,color .12s;}
.ed-tepsi-menu .ed-tepsi-opt:hover{background:#eef5ff;color:#0d47a1;}
.ed-tepsi-menu .ed-tepsi-opt[data-act="tasi"]{color:#b4531a;}
.ed-tepsi-menu .ed-tepsi-opt[data-act="tasi"]:hover{background:#fff1e8;color:#9a3d0a;}
body:not(.light-theme) .ed-tepsi-menu{background:#1b2735;border-color:#2c3a4a;}
body:not(.light-theme) .ed-tepsi-menu .ed-tepsi-opt{color:#6ab3ff;}
body:not(.light-theme) .ed-tepsi-menu .ed-tepsi-opt:hover{background:#243447;color:#9fd0ff;}
body:not(.light-theme) .ed-tepsi-menu .ed-tepsi-opt[data-act="tasi"]{color:#e8a06a;}
body:not(.light-theme) .ed-tepsi-menu .ed-tepsi-opt[data-act="tasi"]:hover{background:#3a2a1e;color:#f3b887;}
#ed-rt-panel .rt-biu,#ed-rt-panel .rt-hiza{gap:3px;background:#eef1f4;border-radius:7px;padding:3px;display:inline-flex;}
#ed-rt-panel .rt-tgl,#ed-rt-panel .rt-hb{width:30px;height:27px;border:none;background:transparent;color:#3a4654;border-radius:5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1;padding:0;}
#ed-rt-panel .rt-tgl:hover,#ed-rt-panel .rt-hb:hover{background:#d9e2ec;}
#ed-rt-panel .rt-tgl.aktif,#ed-rt-panel .rt-hb.aktif{background:#1565c0;color:#fff;}
#ed-rt-panel .rt-tgl b{font-weight:800;} #ed-rt-panel .rt-tgl i{font-style:italic;font-family:Georgia,serif;} #ed-rt-panel .rt-tgl u{text-decoration:underline;} #ed-rt-panel .rt-tgl s{text-decoration:line-through;}
/* [KES/KOPYALA/YAPIŞTIR/SİL] en-üst ikon satırı: gruplu çubuk + silik (disabled) durum */
#ed-rt-panel .rt-clip{gap:3px;background:#eef1f4;border-radius:7px;padding:3px;display:flex;justify-content:space-between;margin:0 2px 8px;}
#ed-rt-panel .rt-ik{flex:1;height:28px;border:none;background:transparent;color:#3a4654;border-radius:5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;}
#ed-rt-panel .rt-ik:hover{background:#d9e2ec;}
#ed-rt-panel .rt-ik:disabled{opacity:.35;cursor:default;}
#ed-rt-panel .rt-ik:disabled:hover{background:transparent;}
#ed-rt-panel .rt-reset{width:100%;border:1px solid #d7dde3;background:#f6f8fa;color:#3a4654;border-radius:7px;padding:6px 8px;font-size:11px;font-weight:600;cursor:pointer;}
#ed-rt-panel .rt-reset:hover{background:#fdecef;border-color:#f3b6c4;color:#c81e4f;}
#ed-rt-panel .rt-reset:disabled{opacity:.45;cursor:default;}
#ed-rt-panel .rt-reset:disabled:hover{background:#f6f8fa;border-color:#d7dde3;color:#3a4654;}
#ed-rt-panel .rt-reset.rt-linksil{display:inline-flex;align-items:center;justify-content:center;gap:6px;color:#1565c0;}
#ed-rt-panel .rt-reset.rt-linksil:hover{background:#fdecef;border-color:#f3b6c4;color:#c81e4f;}
#ed-rt-panel .rt-linkrow{display:flex;align-items:center;gap:6px;}
#ed-rt-panel .rt-linkurl{flex:1;min-width:0;font-size:12px;padding:5px 7px;border:1px solid #d0d7de;border-radius:6px;color:#15202b;background:#fff;height:28px;box-sizing:border-box;}
#ed-rt-panel .rt-linkyap{flex:none;width:34px;height:28px;border:1px solid #cfe0f5;background:#eef5ff;color:#1565c0;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}
#ed-rt-panel .rt-linkyap:hover{background:#1565c0;color:#fff;border-color:#1565c0;}
#editorModal .ed-bos{padding:28px;text-align:center;color:#57606a;font-size:14px;}
/* [LIGHTBOX] Görsele çift tık -> tam ekran: görsel contain (ekrana sığar), boşluklar aynı görselin blur dolgusu. X/ESC/arka-plan kapatır. */
/* Arka plan = backdrop-filter ile ARKADAKİ EDİTÖR ekranının blur'u (boşluklar blurlu editör); görsel sharp üstte. */
#ed-lightbox{position:fixed;inset:0;z-index:5000;display:none;align-items:center;justify-content:center;overflow:hidden;background:rgba(6,9,14,0.55);backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);}
#ed-lightbox.acik{display:flex;animation:edLbIn .16s ease;}
#ed-lightbox .ed-lb-img{position:relative;max-width:94vw;max-height:92vh;object-fit:contain;border-radius:8px;box-shadow:0 14px 50px rgba(0,0,0,0.6);cursor:default;}
/* [ÇOK-SAYFA ÖNİZLEME] sınırsız çizimin tüm A4 sayfaları dikey stack -> scroll ile hepsi görünür, scrollbar GİZLİ */
#ed-lightbox .ed-lb-ckwrap{max-width:min(94vw,62vh);max-height:92vh;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;-ms-overflow-style:none;display:flex;flex-direction:column;gap:14px;padding:2px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}
#ed-lightbox .ed-lb-ckwrap::-webkit-scrollbar{display:none;width:0;height:0;}
#ed-lightbox .ed-lb-ckpage{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 8px 34px rgba(0,0,0,0.55);}
#ed-lightbox .ed-lb-kapat{position:fixed;top:16px;right:18px;z-index:2;width:40px;height:40px;border:none;border-radius:50%;background:rgba(224,36,46,0.92);color:#fff;font-size:18px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px);transition:background .14s ease,transform .14s ease;}
#ed-lightbox .ed-lb-kapat:hover{background:rgba(200,22,36,1);transform:scale(1.14);}
#ed-lightbox .ed-lb-duzenle{position:fixed;top:16px;right:66px;z-index:2;width:40px;height:40px;border:none;border-radius:50%;background:rgba(21,101,192,0.9);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px);transition:background .14s ease,transform .14s ease;}
#ed-lightbox .ed-lb-duzenle:hover{background:rgba(13,71,161,1);transform:scale(1.14);}
/* [RENK PALETİ] Google Docs tarzı palet + özel HSV seçici (editördeki tüm renk inputları) */
.xrp-pop{position:fixed;z-index:6000;background:#fff;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,0.28);padding:12px;box-sizing:border-box;user-select:none;}
.xrp-grid{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;}
.xrp-sw{width:26px;height:26px;border-radius:50%;border:1px solid rgba(0,0,0,0.12);cursor:pointer;padding:0;transition:transform .08s;}
.xrp-sw:hover{transform:scale(1.18);box-shadow:0 1px 5px rgba(0,0,0,0.32);}
.xrp-sw.sec{box-shadow:0 0 0 2px #1565c0;}
.xrp-ozbas{font-size:11px;font-weight:700;color:#5f6368;letter-spacing:.5px;margin:12px 2px 7px;}
.xrp-ozrow{display:flex;align-items:center;gap:7px;flex-wrap:wrap;}
.xrp-oz-ekle,.xrp-oz-damla{width:30px;height:30px;border-radius:50%;border:1px solid #dadce0;background:#fff;color:#444;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;padding:0;}
.xrp-oz-ekle:hover,.xrp-oz-damla:hover{background:#f1f3f4;}
.xrp-ozsec{width:290px;}
.xrp-sv{position:relative;width:100%;height:168px;border-radius:7px;overflow:hidden;cursor:crosshair;touch-action:none;}
.xrp-sv-sat{position:absolute;inset:0;}
.xrp-sv-val{position:absolute;inset:0;background:linear-gradient(to top,#000,rgba(0,0,0,0));}
.xrp-sv-knob{position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.4);transform:translate(-50%,-50%);pointer-events:none;}
.xrp-mid{display:flex;align-items:center;gap:10px;margin:12px 0;}
.xrp-onizle{width:40px;height:40px;border-radius:50%;border:1px solid rgba(0,0,0,.15);flex:none;}
.xrp-damla2{width:38px;height:38px;border-radius:9px;border:1px solid #dadce0;background:#fff;color:#444;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none;}
.xrp-damla2:hover{background:#f1f3f4;}
.xrp-hue{position:relative;flex:1;height:14px;border-radius:7px;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);cursor:pointer;touch-action:none;}
.xrp-hue-knob{position:absolute;top:50%;width:18px;height:18px;border-radius:50%;background:#fff;border:1px solid rgba(0,0,0,.3);box-shadow:0 1px 3px rgba(0,0,0,.3);transform:translate(-50%,-50%);pointer-events:none;}
.xrp-inputs{display:flex;gap:8px;margin-bottom:12px;}
.xrp-lb{display:flex;flex-direction:column;font-size:11px;color:#5f6368;gap:3px;flex:1;}
.xrp-lb:first-child{flex:2.1;}
.xrp-inputs input{width:100%;box-sizing:border-box;height:32px;border:1px solid #dadce0;border-radius:6px;padding:0 6px;font-size:13px;color:#202124;text-align:center;}
.xrp-inputs input:focus{border-color:#1565c0;outline:none;}
.xrp-hex{text-align:left !important;}
.xrp-btns{display:flex;justify-content:flex-end;gap:10px;}
.xrp-iptal,.xrp-tamam{height:38px;padding:0 20px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer;}
.xrp-iptal{background:#fff;border:1px solid #dadce0;color:#1565c0;}
.xrp-tamam{background:#1565c0;border:1px solid #1565c0;color:#fff;}
.xrp-iptal:hover{background:#f1f3f4;}.xrp-tamam:hover{background:#0d47a1;}
body:not(.light-theme) .xrp-pop{background:#1f2733;box-shadow:0 10px 34px rgba(0,0,0,0.5);}
body:not(.light-theme) .xrp-ozbas,body:not(.light-theme) .xrp-lb{color:#9aa6b2;}
body:not(.light-theme) .xrp-oz-ekle,body:not(.light-theme) .xrp-oz-damla,body:not(.light-theme) .xrp-damla2,body:not(.light-theme) .xrp-inputs input{background:#2a3542;border-color:#3a4a5c;color:#e7e9ea;}
body:not(.light-theme) .xrp-oz-ekle:hover,body:not(.light-theme) .xrp-oz-damla:hover,body:not(.light-theme) .xrp-damla2:hover{background:#334153;}
body:not(.light-theme) .xrp-iptal{background:#2a3542;border-color:#3a4a5c;color:#4ea3ec;}
@keyframes edLbIn{from{opacity:0;}to{opacity:1;}}

/* ================= [DARK TEMA] Editör karanlık tema (app dark iken; body.light-theme'de orijinal açık CSS kalır) ================= */
body:not(.light-theme) #editorModal.modal{background:#0f1621;}
body:not(.light-theme) #editorModal .preview-body{background:#0f1621;scrollbar-color:#3a4a5c #17212e;}
body:not(.light-theme) #editorModal .preview-body::-webkit-scrollbar-track{background:#17212e;}
body:not(.light-theme) #editorModal .preview-body::-webkit-scrollbar-thumb{background:#3a4a5c;border-color:#17212e;}
body:not(.light-theme) #editorModal .preview-body::-webkit-scrollbar-thumb:hover{background:#4a5c70;border-color:#17212e;}
body:not(.light-theme) #editorModal .ed-serit{background:linear-gradient(#17212e,#141d28);border-bottom-color:#2c3a4a;box-shadow:0 1px 4px rgba(0,0,0,0.3);}
body:not(.light-theme) #editorModal .ed-root{color:#e7e9ea;}
body:not(.light-theme) #editorModal .ed-panel label{color:#9aa6b2;}
body:not(.light-theme) #editorModal .ed-panel select,body:not(.light-theme) #editorModal .ed-panel input[type=number],body:not(.light-theme) #editorModal .ed-panel input[type=color],body:not(.light-theme) #editorModal .ed-ctx select,body:not(.light-theme) #editorModal .ed-sira-no,body:not(.light-theme) #editorModal .ed-metin-sil,body:not(.light-theme) #editorModal .ed-tur{background:#1b2735;color:#e7e9ea;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-ls-btn,body:not(.light-theme) #editorModal .ed-sn-opt,body:not(.light-theme) #editorModal .ed-tab{background:#1b2735;color:#c5cfda;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-ls-btn b{color:#e7e9ea;}
body:not(.light-theme) #editorModal .ed-ls-menu,body:not(.light-theme) #editorModal .ed-sn-menu,body:not(.light-theme) #editorModal .ed-pz-menu,body:not(.light-theme) #editorModal .ed-pe-menu,body:not(.light-theme) #ed-rt-panel{background:#17212e;border-color:#2c3a4a;color:#e7e9ea;box-shadow:0 10px 30px rgba(0,0,0,0.55);}
body:not(.light-theme) #editorModal .ed-ls-opt,body:not(.light-theme) #editorModal .ed-pe,body:not(.light-theme) #editorModal .ed-kume-opt{color:#c5cfda;}
body:not(.light-theme) #editorModal .ed-ls-opt:hover,body:not(.light-theme) #editorModal .ed-pe:hover,body:not(.light-theme) #editorModal .ed-kume-opt:hover,body:not(.light-theme) #editorModal .ed-sn-opt:hover,body:not(.light-theme) #editorModal .ed-ls-btn:hover,body:not(.light-theme) #editorModal .ed-tab:hover{background:#1e3650;border-color:#2f5f8a;color:#e7e9ea;}
body:not(.light-theme) #editorModal .ed-ls-sep,body:not(.light-theme) #editorModal .ed-sn-sep{background:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-sn-lbl,body:not(.light-theme) #editorModal .ed-ls-ok{color:#8a97a5;}
body:not(.light-theme) #editorModal .ed-biu,body:not(.light-theme) #editorModal .ed-hiza{background:#222d3a;}
body:not(.light-theme) #editorModal .ed-tgl,body:not(.light-theme) #editorModal .ed-hb,body:not(.light-theme) #editorModal .ed-sira-btn{color:#c5cfda;}
body:not(.light-theme) #editorModal .ed-tgl:hover,body:not(.light-theme) #editorModal .ed-hb:hover,body:not(.light-theme) #editorModal .ed-sira-btn:hover:not([disabled]){background:#2f3e4e;}
body:not(.light-theme) #editorModal .ed-tgl-metinli,body:not(.light-theme) #editorModal .ed-chk,body:not(.light-theme) #editorModal .ed-ustswap{background:#1b2735;border-color:#2c3a4a;color:#c5cfda;}
body:not(.light-theme) #editorModal .ed-tgl-metinli:hover:not(:has(input:checked)){background:#1e3650;}
/* [DARK AKTİF] dark base override'ı :has(input:checked)/.aktif'i ezdiği için AKTİF durumları #editorModal specificity'siyle geri ekle -> tıklanınca belirgin mavi. */
body:not(.light-theme) #editorModal .ed-tgl-metinli:has(input:checked),body:not(.light-theme) #editorModal .ed-tgl:has(input:checked),body:not(.light-theme) #editorModal .ed-hb.aktif,body:not(.light-theme) #editorModal .ed-sn-opt.aktif,body:not(.light-theme) #editorModal .ed-tab.aktif{background:#1d9bf0 !important;border-color:#1d9bf0 !important;color:#fff !important;box-shadow:0 1px 3px rgba(29,155,240,0.45);}
body:not(.light-theme) #editorModal .ed-chk:has(input:checked){background:#17314a !important;border-color:#2f5f8a !important;color:#6fb4ef !important;}
body:not(.light-theme) #ed-rt-panel .rt-tgl.aktif,body:not(.light-theme) #ed-rt-panel .rt-hb.aktif{background:#1d9bf0;color:#fff;}
body:not(.light-theme) #editorModal .ed-sira{background:#222d3a;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-ctx{background:#14314a;border-color:#2f5f8a;color:#6fb4ef;}
body:not(.light-theme) #editorModal .ed-ctx select{background:#1b2735;color:#e7e9ea;border-color:#2f5f8a;}
body:not(.light-theme) #editorModal .ed-grp{border-right-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-card{background:#17212e;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-plat{border-bottom-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-plat:hover{background:rgba(29,155,240,0.1);}
body:not(.light-theme) #editorModal .ed-metin,body:not(.light-theme) #editorModal .ed-link-edit{background:#121b26;border-color:#2c3a4a;color:#e7e9ea;}
body:not(.light-theme) #editorModal .ed-metin:focus,body:not(.light-theme) #editorModal .ed-link-edit:focus{background:rgba(29,161,242,0.08);border-color:#1d9bf0;}
body:not(.light-theme) #editorModal .ed-metin a,body:not(.light-theme) #editorModal .ed-link{color:#4ea3ec;}
/* [DARK METİN RENGİ] Dark editörde SİYAH seçilen metin OKUNUR (açık) görünsün; Word ÇIKTISI gerçek rengi (siyah) kullanır
   -> yalnız EKRAN. İnline renk (stilCss color:#000000 + color picker rgb(0,0,0)) CSS'i yener; bu yüzden !important + siyah hedefli. */
body:not(.light-theme) #editorModal .ed-root [style*="color:#000000"],
body:not(.light-theme) #editorModal .ed-root [style*="color: rgb(0, 0, 0)"],
body:not(.light-theme) #editorModal .ed-root [style*="color:rgb(0, 0, 0)"],
body:not(.light-theme) #editorModal .ed-root [style*="color:rgb(0,0,0)"],
body:not(.light-theme) #editorModal .ed-root [style*="color: black"],
body:not(.light-theme) #editorModal .ed-root [style*="color:black"]{color:#e7e9ea !important;}
body:not(.light-theme) #editorModal .ed-h2:hover{border-color:#3a4a5c;}
body:not(.light-theme) #editorModal .ed-h2:focus{background:rgba(29,161,242,0.1);}
body:not(.light-theme) #editorModal .ed-h2:empty:before,body:not(.light-theme) #editorModal .ed-metin:empty:before,body:not(.light-theme) #editorModal .ed-link-edit:empty:before,body:not(.light-theme) #editorModal .ed-parca-bos{color:#6b7785;}
body:not(.light-theme) #editorModal .ed-img-pano{background:#121b26;border-color:#2c3a4a;color:#9aa6b2;}
body:not(.light-theme) #editorModal .ed-img-pano:focus{background:rgba(29,161,242,0.08);border-color:#1d9bf0;}
body:not(.light-theme) #editorModal .ed-metin-ekle,body:not(.light-theme) #editorModal .ed-pe-btn{background:#1b2735;color:#4ea3ec;border-color:#3a4a5c;}
body:not(.light-theme) #editorModal .ed-metin-ekle:hover,body:not(.light-theme) #editorModal .ed-pe-wrap:hover .ed-pe-btn{background:#1e3650;}
body:not(.light-theme) #editorModal .ed-metin-sil:hover{background:#3a1f28;}
body:not(.light-theme) #editorModal .ed-line{border-top-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-ikon-btn:hover:not(:disabled){background:#222d3a;}
body:not(.light-theme) #editorModal .ed-tut:hover{background:#1e3650;color:#6fb4ef;border-color:#2f5f8a;}
body:not(.light-theme) #editorModal .ed-kume-kalem:hover,body:not(.light-theme) #editorModal .ed-pz-wrap.acik .ed-kume-kalem{color:#6fb4ef;background:#1e3650;border-color:#2f5f8a;}
body:not(.light-theme) #editorModal .ed-bolum-ekle,body:not(.light-theme) #editorModal .ed-pz-art,body:not(.light-theme) #editorModal .ed-kltut{background:#17314a;color:#6fb4ef;border-color:#2f5f8a;}
body:not(.light-theme) #editorModal .ed-ekle-zon.ed-drop{background:#17314a;border-color:#1d9bf0;}
body:not(.light-theme) #editorModal .ed-gal-card{background:#17212e;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-gal-card:hover{box-shadow:0 4px 14px rgba(0,0,0,.4);}
body:not(.light-theme) #editorModal .ed-gal-bas{color:#e7e9ea;}
body:not(.light-theme) #editorModal .ed-gal-metin{color:#9aa6b2;}
body:not(.light-theme) #editorModal .ed-gal-img{background:#15202d;border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-gal-ipucu{background:#15202d;border-color:#2c3a4a;color:#9aa6b2;}
body:not(.light-theme) #editorModal .ed-gal-ipucu b{color:#6fb4ef;}
/* [KÜME RENK — KOYU TEMA] kutu kenarı + başlık şeridi */
body:not(.light-theme) #editorModal .ed-gal-kume-noinp{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.25);color:inherit;}
/* küme kutusu koyu tema NÖTR (renk paleti kaldırıldı) */
body:not(.light-theme) #editorModal .ed-gal-kbox{border-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-gal-kbox-bas,body:not(.light-theme) #editorModal .ed-gal-kbox-devam{background:#1a2635;color:#e7e9ea;border-bottom-color:#2c3a4a;}
/* [KÜME GÖRÜNÜMÜ — KOYU TEMA] */
body:not(.light-theme) #editorModal .ed-gal-ozet-btn{background:#17212e;border-color:#2c3a4a;color:#4ea3ec;}
body:not(.light-theme) #editorModal .ed-gal-ozet-btn:hover{background:#1c2a3a;border-color:#4ea3ec;}
body:not(.light-theme) #editorModal .ed-gal-ozet-btn.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#06243b;}
body:not(.light-theme) #editorModal .ed-gal-oback{background:#141c27;border-color:#2a3647;}
body:not(.light-theme) #editorModal .ed-gal-oback.ob2{background:#18222f;}
body:not(.light-theme) #editorModal .ed-gal-ocell .ed-gal-ocard{background:#1b2635;border-color:#30425a;box-shadow:0 8px 20px rgba(0,0,0,.45);}
body:not(.light-theme) #editorModal .ed-gal-ocell .ed-gal-ohead{background:#1a2635;border-bottom-color:#2c3a4a;}
body:not(.light-theme) #editorModal .ed-gal-oad{color:#e7e9ea;}
body:not(.light-theme) #editorModal .ed-gal-odel{color:#ff7a6e;}
body:not(.light-theme) #editorModal .ed-gal-odel:hover{background:#3a201d;}
body:not(.light-theme) #editorModal .ed-gal-ocount{background:#06243b;color:#cfe8fb;border-color:#1d9bf0;}
body:not(.light-theme) #editorModal .ed-ik-galeri.aktif{background:#15314a;}
body:not(.light-theme) #editorModal .ed-bos{color:#9aa6b2;}
body:not(.light-theme) #ed-rt-panel .rt-row{color:#9aa6b2;}
body:not(.light-theme) #ed-rt-panel .rt-title{border-bottom-color:#2c3a4a;}
body:not(.light-theme) #ed-rt-panel select,body:not(.light-theme) #ed-rt-panel input[type=number],body:not(.light-theme) #ed-rt-panel input[type=color],body:not(.light-theme) #ed-rt-panel .rt-linkurl{background:#1b2735;color:#e7e9ea;border-color:#2c3a4a;}
body:not(.light-theme) #ed-rt-panel .rt-biu,body:not(.light-theme) #ed-rt-panel .rt-hiza,body:not(.light-theme) #ed-rt-panel .rt-clip{background:#222d3a;}
body:not(.light-theme) #ed-rt-panel .rt-tgl,body:not(.light-theme) #ed-rt-panel .rt-hb,body:not(.light-theme) #ed-rt-panel .rt-ik{color:#c5cfda;}
body:not(.light-theme) #ed-rt-panel .rt-tgl:hover,body:not(.light-theme) #ed-rt-panel .rt-hb:hover,body:not(.light-theme) #ed-rt-panel .rt-ik:hover{background:#2f3e4e;}
body:not(.light-theme) #ed-rt-panel .rt-ik:disabled:hover{background:transparent;}
body:not(.light-theme) #ed-rt-panel .rt-reset{background:#1b2735;color:#c5cfda;border-color:#2c3a4a;}
body:not(.light-theme) #ed-rt-panel .rt-reset:hover{background:#3a1f28;border-color:#7a3a4a;color:#f08ca0;}
body:not(.light-theme) #ed-rt-panel .rt-linkyap{background:#17314a;border-color:#2f5f8a;color:#6fb4ef;}

/* ===================== DİK-MOBİL EDİTÖR (Faz 2-3) — yalnız html.x-mobile.x-dik ===================== */
/* Üst çubuk: başlık metni + uzun rapor-adı (tarih), ✕/Paylaş/galeri/ayar butonlarını ekran dışına İTMESİN.
   Başlık metni gizlenir (ikon kalır), rapor-adı DARALIR (min-width:0), butonlar HER ZAMAN görünür. */
/* [ÜST SINIR] Editör başlığı safe-area-top'u İZLER: Safari araç çubuğu açıkken env=0 -> kompakt (14px, eski 34px
   "boşluklu"ydu); araç çubuğu kapanınca/PWA'da env=~59 -> çentiği temizler. Header flex:none (sabit, içerik altına
   sızmaz) + opak arka plan -> çentik şeridi temiz. */
/* [GEREKSİZ SCROLL + ALTTA PANEL] Editör modal'ı fixed+height:100% ile BÜYÜK viewport kadardı (araç çubuğu açıkken
   görünürden uzun -> scroll). 100svh denedim ama svh = EN KÜÇÜK (araç-çubuğu-AÇIK) yükseklik -> çubuk gizlenince modal
   KISA kalıp ALTINDA panel görünüyordu. DOĞRUSU 100dvh (DİNAMİK = o anki görünür alan): hem tam kaplar (alt boşluk yok)
   hem içerik sığar (scroll yok). İçerik modal'ı %100 doldurur. */
html.x-mobile.x-dik #editorModal.modal{height:100vh;height:100dvh;}
html.x-mobile.x-dik #editorModal .preview-modal-content{height:100%;}
html.x-mobile.x-dik #editorModal .modal-header{padding:8px 8px;padding-top:14px;gap:4px;background:var(--bg-modal);position:relative;z-index:5;}
/* [EDİTÖR ÜST 2026-11-08f] Ana panelle aynı (+16 -> safe-top+30). */
html.x-mobile.x-dik.x-pwa #editorModal .modal-header{padding-top:max(calc(var(--safe-top) + 30px), 46px);}
html.x-mobile.x-dik body:not(.light-theme) #editorModal .modal-header{background:#0f1621;}
/* [TABLET HİBRİT — editör] Tablette düzenleme alanı tam genişlikte yayılmasın (belge çok geniş); ~760px'e ORTALA
   (tablette standart belge editörü deseni). Galeri/Sırala görünümü (.ed-gal-pad varsa) tam genişlik KALSIN (çok-sütun
   sıralama için) -> :not(:has(.ed-gal-pad)) ile ayır (:has desteklenmezse kural uygulanmaz = tam genişlik, güvenli). */
html.x-mobile.x-dik.x-tablet #editorModal #editor-root:not(:has(.ed-gal-pad)){max-width:760px;margin-left:auto;margin-right:auto;}
html.x-mobile.x-dik #editorModal .modal-header > div:first-child{flex:none;gap:4px;}
html.x-mobile.x-dik #editorModal .modal-header > div:last-child{flex:1 1 auto;min-width:0;justify-content:flex-end;}
html.x-mobile.x-dik #editorModal .x-shead{font-size:0;gap:0;flex:none;}
html.x-mobile.x-dik #editorModal .x-shead svg{width:22px;height:22px;flex:none;}
html.x-mobile.x-dik #editorModal .ed-rapor-adi{flex:0 1 auto;min-width:0;width:auto;max-width:none;font-size:12px;padding:6px 6px;margin-right:2px;}
html.x-mobile.x-dik #editorModal .ed-ikon-btn{flex:none;}
/* Faz 2: Şerit TEK SATIR yatay kaydırmalı (iPhone Notes); dokunuş hedefleri büyük. */
html.x-mobile.x-dik #editorModal .ed-serit{padding:8px 10px;}
html.x-mobile.x-dik #editorModal .ed-panel{min-height:38px;}
html.x-mobile.x-dik #editorModal .ed-panel{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:8px;}
html.x-mobile.x-dik #editorModal .ed-panel::-webkit-scrollbar{display:none;}
html.x-mobile.x-dik #editorModal .ed-grp{flex:none;padding-right:10px;}
html.x-mobile.x-dik #editorModal .ed-ctx{display:inline-flex;height:38px;font-size:13px;}
html.x-mobile.x-dik #editorModal .ed-panel select,html.x-mobile.x-dik #editorModal .ed-panel input[type=number]{height:38px;font-size:14px;padding:6px 8px;}
/* [2 MENÜ FİX] iOS'ta <select>'e dokununca NATIVE picker xcs listesinin YANINDA açılıp odağı çalıyordu (klavye
   kapanır, "2 menü"). pointer-events:none -> native picker HİÇ açılmaz; dokunuş üstteki label'a geçer, handler
   label üstünden select'i bulup xcs'i açar (odak editable'da kalır -> klavye KALIR). Değer xcs ile programatik set. */
html.x-mobile.x-dik #editorModal .ed-panel select{pointer-events:none;}
html.x-mobile.x-dik #editorModal .ed-panel label:has(select){cursor:pointer;}
html.x-mobile.x-dik #editorModal .ed-panel input[type=color]{width:38px;height:38px;}
/* [RENK PALETİ] Mobilde native color picker her OS'ta FARKLI -> tutarlı özel palet. Color input pointer-events:none
   (dokunuş label'a düşer, handler paleti açar); _renkPaletAc popup'ı sabit renkler + "Özel"(native) gösterir. */
html.x-mobile.x-dik #editorModal .ed-panel input[type=color],html.x-mobile.x-dik #ed-rt-panel input[type=color]{pointer-events:none;}
.ed-renk-pop{position:fixed;z-index:4300;background:#fff;border:1px solid #d0d7de;border-radius:13px;padding:11px;box-shadow:0 12px 34px rgba(16,24,40,0.42);max-width:92vw;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;}
body:not(.light-theme) .ed-renk-pop{background:#17212e;border-color:#2c3a4a;}
.ed-renk-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:9px;}
.ed-renk-sw{width:36px;height:36px;border-radius:9px;border:2px solid rgba(0,0,0,.12);cursor:pointer;padding:0;}
.ed-renk-sw.sec{border-color:#1d9bf0;box-shadow:0 0 0 2px #1d9bf0;}
.ed-renk-ozel{display:block;width:100%;margin-top:11px;padding:10px;border:1px solid #d0d7de;background:#f6f8fa;color:#15202b;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer;}
body:not(.light-theme) .ed-renk-ozel{background:#1b2735;color:#e7e9ea;border-color:#2c3a4a;}
html.x-mobile.x-dik #editorModal .ed-tgl,html.x-mobile.x-dik #editorModal .ed-hb{height:38px;min-width:38px;}
html.x-mobile.x-dik #editorModal .ed-tgl-metinli{height:38px;}
html.x-mobile.x-dik #editorModal .ed-root{padding:10px 12px 40px;}
html.x-mobile.x-dik #editorModal .preview-body{scroll-padding-top:12px;}
html.x-mobile.x-dik #editorModal .ed-plat,html.x-mobile.x-dik #editorModal .ed-card{scroll-margin-top:12px;}
/* Faz 3: Şerit klavye KAPALIYKEN GİZLİ (içerik tam ekran). Bir alana odaklanınca (html.x-ed-yaz) KLAVYENİN
   HEMEN ÜSTÜNE sabitlenir (bottom = --kb-inset; Faz 0 visualViewport ile günceller). iOS'ta cihaz testi gerekir. */
html.x-mobile.x-dik #editorModal .ed-serit{display:none;}
/* [iOS KENAR-SWIPE] Şerit bottom:0'da (iPhone home-bar bölgesi) iken yatay çekiş iOS app-geçiş gesture'ını
   tetikliyordu. bottom = max(kb-inset, safe-area) -> klavye kapalıyken home-bar'ın ÜSTÜnde kalır (gesture bölgesi
   dışı); klavye açıkken zaten inset>safe-area -> klavyenin üstünde. touch-action:pan-x -> yatay kaydırma bizde. */
/* [iOS FORM ÇUBUĞU] iOS klavye üstünde kendi "^v✓" form-asistan çubuğunu basar (native, web'den kaldırılamaz).
   Şeridi onun üstüne oturtmak için bottom:kb-inset DEĞİL, top:var(--vv-bottom)+translateY(-100%) kullan:
   --vv-bottom = görünür alanın alt kenarı (visualViewport.offsetTop+height) -> şerit daima klavye/çubuğun üstünde. */
html.x-mobile.x-dik.x-ed-yaz #editorModal .ed-serit{display:block;position:fixed;left:0;right:0;bottom:auto;top:var(--vv-bottom, 100%);transform:translateY(-100%);z-index:4000;box-shadow:0 -2px 12px rgba(16,24,40,0.22);border-top:1px solid #d0d7de;border-bottom:none;touch-action:pan-x;}
/* [MOBIL YAZMA ŞERİDİ TAM-EKRAN FIX - Faz2] GRI SERIT fix (#editorModal.ed-tek-oge #editor-serit{position:static}, 2 id) mobil klavye-üstü şeridin position:fixed'ini ÖZGÜLLÜKLE eziyordu -> yazma modunda şerit ekran DIŞINA (top:-h) kaçıyordu, biçim kontrolleri erişilemiyordu. Daha yüksek özgüllük (2 id + 4 class) ile fixed geri gelir: tam-ekranda da şerit klavyenin üstünde (Google Dokümanlar gibi). */
html.x-mobile.x-dik.x-ed-yaz #editorModal.ed-tek-oge #editor-serit{position:fixed;flex:none;}
/* [MOBIL FAZ1 — AKIS DUZEN, position:fixed YOK] Tam-ekran BOLUM ust aksiyon bari (#ed-tam-sag: geri/ileri/sil/onayla). Eskiden position:fixed idi -> cizim .ed-gd-sag ile AYNI iOS hatasi (gercek iOS Safari/PWA'da GORUNMUYOR; emulator Android'de sorunsuz). COZUM cizimle BIREBIR (cizim cihazda dogrulandi): #editorModal.ed-tek-oge mobilde FLEX-KOLON -> #ed-tam-sag order:0 UST akis (static) + .preview-body order:1 flex:1 ORTA/ALT. Hicbiri fixed DEGIL. display'e DOKUNULMAZ (.modal.active display:flex gizle/goster korunur). #ed-tam-sag ayrica JS'te .preview-body ONUNE eklenir (DOM-ilk; order onurlanmasa bile ustte; desktop'ta absolute oldugundan etkilenmez). */
html.x-mobile.x-dik #editorModal.ed-tek-oge{flex-direction:column;align-items:stretch;justify-content:flex-start;}
html.x-mobile.x-dik #editorModal.ed-tek-oge #ed-tam-sag{position:static;order:0;flex:0 0 auto;width:100%;display:flex!important;justify-content:flex-end;align-items:center;gap:8px;padding:14px 12px 8px;margin:0;box-sizing:border-box;background:#e9edf3;border-bottom:1px solid #dfe4ea;}   /* UST aksiyon bari = flex-akis (order:0, en dusuk -> UST); konum ANA EDITOR seridi (.modal-header) ile BIREBIR -> padding-top:14 base + x-pwa override (asagi) */
html.x-mobile.x-dik.x-pwa #editorModal.ed-tek-oge #ed-tam-sag{padding-top:max(calc(var(--safe-top) + 30px), 46px);}   /* [ANA EDITOR KONUMU] PWA'da .modal-header ile AYNI: safe-top+30 (min 46) */
html.x-mobile.x-dik body:not(.light-theme) #editorModal.ed-tek-oge #ed-tam-sag{background:#1d252f;border-bottom-color:#2c3a4a;}
/* KRITIK: modalin DOGRUDAN flex cocugu .preview-modal-content'tir (.preview-body ONUN ICINDE). Varsayilan order:0 -> #ed-tam-sag ile ESIT -> DOM sirasi kazanip bar ALTA dusuyordu. Icerigi order:1 yap (bar order:0'dan SONRA = altinda) + flex:1 doldur. */
html.x-mobile.x-dik #editorModal.ed-tek-oge .preview-modal-content{order:1;flex:1 1 auto;min-height:0;}
html.x-mobile.x-dik #editorModal.ed-tek-oge .preview-body{padding-top:0;}
/* [MOBIL FAZ1b] Cizim editoru aksiyon grubu (.ed-gd-sag: geri/ileri/sil/onayla) -> EN USTE tam-genislik sabit bar (bolum ile ayni gorunum). */
/* [MOBIL FAZ3 — AKIS DUZEN, position:fixed YOK] iOS Safari/PWA'da overflow kabi icindeki position:fixed cocuklar KAYBOLUYOR/yanlis konumlaniyordu (ust bar gorunmuyor + metin modu BERBAT; emulator Android'de sorunsuz). COZUM: TUM cubuklar normal FLEX-AKIS. .ed-gd-box flex-kolon -> aksiyon(order:0 UST) + canvas(order:1 ORTA) + araclar(order:2 ALT). Hicbiri fixed DEGIL. */
/* [iOS UST-BAR FIX — Suspect #2] .ed-gd-ov base align-items:center; iOS'ta kutu icerigi overlay'den uzun olursa satir-konteyner kutuyu DIKEY ORTALAYIP ustunu (order:0 bar) viewport ustune itiyordu -> bar gorunmez. Mobilde USTE YASLA (flex-start) + yatayda stretch: kutu daima overlay'in ust kenarindan baslar, bar asla yukari itilmez. */
html.x-mobile.x-dik .ed-gd-ov{align-items:flex-start;justify-content:flex-start;}
html.x-mobile.x-dik .ed-gd-ov .ed-gd-sag{order:0;flex:0 0 auto;width:100%;display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:14px 12px 8px;margin:0;box-sizing:border-box;background:#1d252f;border-bottom:1px solid #2c3a4a;}   /* UST aksiyon bari = flex-akis (order:0); konum ANA EDITOR seridi (.modal-header) ile BIREBIR -> padding-top:14 base + x-pwa override (asagi) */
html.x-mobile.x-dik.x-pwa .ed-gd-ov .ed-gd-sag{padding-top:max(calc(var(--safe-top) + 30px), 46px);}   /* [ANA EDITOR KONUMU] PWA'da .modal-header ile AYNI: safe-top+30 (min 46) -> fullscreen bar ana editor seridiyle ayni yukseklikte */
html.x-mobile.x-dik .ed-gd-ov .ed-gd-box{overflow:visible;padding-top:0;}   /* bar artik akista (padding-top gereksiz); fixed dropdown panelleri iOS'ta overflow:hidden ile kirpilmasin diye box overflow:visible (canvas kendi .ed-gd-tuval-sar overflow'uyla kirpar) */
html.x-mobile.x-dik .ed-gd-ov .ed-gd-tuval-sar{order:1;min-height:0;}   /* canvas ORTADA (flex:1 dolu alan); min-height:0 -> klavye/kucuk alanda daralabilsin */
/* [MOBIL FAZ3] Cizim araclari (.ed-gd-ust) order:2 ALTA; tek yatay-kaydirmali serit; zoom (.ed-gd-zoom) JS ile icine tasinir = birlesik. */
html.x-mobile.x-dik .ed-gd-ov .ed-gd-ust{order:2;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;flex:0 0 auto;border-bottom:none;border-top:1px solid #24323f;padding-bottom:calc(6px + env(safe-area-inset-bottom));}
html.x-mobile.x-dik .ed-gd-ov .ed-gd-ust .ed-gd-zoom{position:static;opacity:1;flex:0 0 auto;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;}
/* [HEPSI ACIK TEK SATIR] Tam-ekran cizim alt serit = SABIT tek satir + yatay kaydirmali; ASLA 2 satira sarmaz (metin modunda font/boyut/arka eklense bile). .ed-gd-stil taban flex-wrap:wrap -> mobilde nowrap; ckgrp da nowrap; tum alt-gruplar tek hat. Serit eni degismez (100% + overflow-x:auto). */
html.x-mobile.x-dik .ed-gd-ov .ed-gd-ust .ed-gd-stil,
html.x-mobile.x-dik .ed-gd-ov .ed-gd-ust .ed-gd-ckgrp,
html.x-mobile.x-dik .ed-gd-ov .ed-gd-ust .ed-gd-tools{flex-wrap:nowrap;flex:0 0 auto;}
/* [MOBIL FAZ3] Arac dropdown'lari (sekil/kalem/kontur/dolgu) yatay-kaydirmali seritte asagi-acilinca kirpilir -> SABIT PANEL alt seridin ustunde (box overflow:visible oldugundan iOS'ta da kirpilmaz). --ck-ust-h=_ckUstYukGuncelle. */
html.x-mobile.x-dik .ed-gd-ov .ed-gd-sekil-menu,
html.x-mobile.x-dik .ed-gd-ov .ed-gd-kalem-menu,
html.x-mobile.x-dik .ed-gd-ov .ed-gd-kal-menu,
html.x-mobile.x-dik .ed-gd-ov .ed-gd-dolgu-menu,
html.x-mobile.x-dik .ed-gd-ov .ed-gd-more-menu{position:fixed;top:auto;left:8px;right:8px;bottom:calc(var(--ck-ust-h, 56px) + 6px);min-width:0;max-width:none;max-height:46vh;overflow:auto;z-index:62;}
/* [MOBIL ŞERİT] ⋯ "Daha fazla" butonu yalnız mobilde görünür (görsel/çizgili/kareli/zoom buraya taşınır -> şerit sadeleşir) */
html.x-mobile.x-dik .ed-gd-ov .ed-gd-more-wrap{display:none;}   /* [HEPSI ACIK TEK SATIR] ⋯ Daha fazla YOK: tum butonlar seritte, tek satir + yatay kaydirmali */
/* [MOBIL FAZ4 — AKIS, position:fixed YOK] Cizim metin eklerken (yazi/sekil-metni odakta -> x-ck-yaz) alt arac serit klavyenin ustunde olmali. FIXED-serit-kaldirma iOS'ta BERBAT oluyordu (kontroller dagiliyor) -> yerine TUM OVERLAY'i GORUNUR alana (visualViewport) otur. [Suspect #1 FIX] Eski hali height=--vv-bottom + top:0 idi; iOS metin odakta vv.offsetTop>0 yapinca overlay'in ust offsetTop px'i (ust bar) ekran DISINA kayiyordu. Simdi overlay gorunur alana TAM oturur: top=--vv-top (vv.offsetTop), height=gorunur yukseklik (--vv-bottom - --vv-top). Boylece ust bar gorunur alanin tepesinde, alt serit klavye tepesinde. --vv-top/--vv-bottom = global visualViewport handler (canli). */
html.x-mobile.x-dik.x-ck-yaz .ed-gd-ov{top:var(--vv-top, 0px);bottom:auto;height:calc(var(--vv-bottom, 100%) - var(--vv-top, 0px));}
/* [DİK-MOBİL Faz 3+] Yazarken SAYFAYI KİLİTLE: iOS'ta ekranı aşağı çekince (overscroll/rubber-band)
   visualViewport.offsetTop oynuyor -> --kb-inset şişip SABİT şerit ekranın ortasına kayıyordu. Body/html
   scroll+bounce kapalı -> editör içeriği .preview-body'nin KENDİ iç scroll'uyla kayar (sayfa oynamaz),
   şerit klavyenin üstünde SABİT kalır. Yalnız yazarken (x-ed-yaz); odak çıkınca kilit kalkar. */
html.x-mobile.x-dik.x-ed-yaz,html.x-mobile.x-dik.x-ed-yaz body{overflow:hidden!important;overscroll-behavior:none;}
/* [ODAK KAYMA ÖNLE 09i] (09g transform geri alındı — iOS görsel-viewport kaymasını iptal etmiyordu.) iOS odakta
   alanı klavyenin hemen üstüne çeker; şeridimiz orada olduğundan alanı ŞERİDİN ALTINA çekmek için sayfayı kaydırıyor
   (titreme ~şerit yüksekliği). scroll-padding-bottom'a klavye+şerit payı koy -> tarayıcı/iOS odaklı alanı ŞERİDİN
   ÜSTÜNDE tutar -> aşağı çekmez, kayma/titreme azalır. Standart mekanizma, risksiz. */
/* [CREEP ÖNLE 09k] scroll-padding-top 118 -> 8: iOS odağı getirdiği pencere = [scroll-padding-top, alt]. 118 çok
   büyüktü -> pencere daralıp alt alanlar sığmayınca her tıkta YUKARI kayıyordu. 8 ile pencere tüm görünür alanı
   kaplar -> görünür alanlar yeniden-konumlanmaz, bölüm SABİT kalır. (bottom = kb+64: titreme fix, alan şerit üstünde.) */
/* (10d deneyi: scroll-padding-bottom kb+8 vvTop'u DEGISTIRMEDI -> iOS itisi scroll-padding'den bagimsiz. kb+64'e geri.) */
html.x-mobile.x-dik.x-ed-yaz #editorModal .preview-body{scroll-padding-top:8px;scroll-padding-bottom:calc(var(--kb-inset,0px) + 64px);}
/* [İÇERİK SABİT 10e] iOS odakta visual-viewport'u offsetTop (--vv-offset) kadar yukari itiyor (issue 1) -> icerik
   gorsel olarak yukari kayiyordu. Modal fixed; TOP'unu --vv-offset'e ayarla -> modal asagi kayip itisi NOTRLER, icerik
   (Baslik) gorsel SABIT kalir. Serit (#editor-serit) fixed+viewport-rel; 'top' transform DEGIL -> ribbon'a containing
   block yaratmaz, serit bozulmaz. (position:fixed kutu top=+vvOffset ile ekranda kaliyordu -> ayni kanitli mekanizma.) */
/* [ANDROID FİX 10l] Modal-top counter YALNIZ iOS'ta (x-ios): --vv-offset Android'de rol oynamaz; .x-ios kapısıyla
   Android'de top hiç ellenmez. (10j/10k kompakt CSS kaldırıldı — kullanıcı 10i'yi seçti, kompakt artık yok.) */
html.x-mobile.x-dik.x-ios.x-ed-yaz #editorModal{top:var(--vv-offset,0px);}
/* İçerik sonu sabit şeridin ALTINDA kalmasın: şerit+klavye kadar alt dolgu (son satır üste kaydırılabilsin). */
/* [ODAK KAYDIR 2026-11-09b] Alt-dolgu yalnız BASE (kb + 24): son içerik şerit/klavye altında kalmasın. Bölümü üst
   bara hizalamak için gereken EKSTRA dolguyu _hizalaBolum JS'i DİNAMİK ekler (tam-yeterli) ve max-scroll'u hedefe
   kilitler -> boş VOID yok (eski 50vh sabit dolgunun yarattığı "istenmeyen scroll" + overscroll-sarsıntı gitti). */
html.x-mobile.x-dik.x-ed-yaz #editorModal #editor-root{padding-bottom:calc(var(--kb-inset,0px) + 24px);}
/* [TAM-EKRAN BOLUM KLAVYE — MODAL TAM BOY, SHRINK YOK] Tek kisa bolumde klavye acilinca #editor-root padding-bottom:kb+24 (~360px) ASAGIDA UZUN BOS ALAN + gereksiz scroll yaratiyordu (asil kaynak: _hizalaBolum INLINE padding, JS guard ile cozuldu). ONCE modali gorunur alana KUCULTMUSTUK (shrink) AMA iOS'ta modal klavye tepesinde bitince, iOS form-aksesuar cubugu (^v done) bolgesinin ARKASINDAN sayfa (ana editor/panel) gorunuyordu ("klavye arkasindan arka gorunuyor"). COZUM: modal TAM BOY kalsin (satir 11379 100dvh; shrink YOK) -> opak modal zemini klavyenin de ARKASINI kaplar, arka asla gorunmez. Void'i modal-shrink DEGIL, #editor-root padding-bottom:76 (360 yerine) + _hizalaBolum guard cozuyor. */
html.x-mobile.x-dik.x-ed-yaz #editorModal.ed-tek-oge #editor-root{padding-bottom:76px;}
/* [KLAVYE FIX — BANT-PIN MODAL + AYRI OPAK ZEMIN] (kapsamli Workflow analizi: 3 bagimsiz tasarim + adversaryel dogrulama, hepsi birlesti). SORUN: tek modale iki CATISAN is yukluyorduk -> ya arka (dz: modal klavye tepesinde biter, iOS form-aksesuar bolgesi arkayi gosterir), ya void (ea: tam-boy modal -> icerik klavye arkasina uzar), ya cokme (eb: 100dvh+padding+box-sizing -> icerik ~0). COZUM iki isi IKI elemana AYIR: (1) modali GORUNUR BANDA [--vv-top..--vv-bottom] oturt (CIHAZDA ONAYLI cizim .ed-gd-ov x-ck-yaz deseni, satir 11461 ile BIREBIR; kesin-px yukseklik = visualViewport API, 100dvh/padding/box-sizing YOK -> eb cokmesi imkansiz; icerik bantta = void/scroll yok). !important: satir 11482 (x-ios top:--vv-offset) esit-ozgullukte modal top'u 0'a ceker -> !important ile --vv-top garanti (offsetTop>0'da ust bar bantta kalir). max(160px) taban = patolojik --vv-bottom<--vv-top'a sigorta. (2) body'ye AYRI opak backdrop (#ed-tam-backdrop): bant disindaki [--vv-bottom..ekran-alti] (iOS aksesuar cubugu + klavye arkasi) opak kaplanir -> arka gorunmez. dz'nin tek eksigi buydu. */
#ed-tam-backdrop{display:none;position:fixed;left:0;right:0;top:0;height:100vh;height:100lvh;z-index:1999;background:#2b3440;pointer-events:none;}
body.light-theme #ed-tam-backdrop{background:#e9edf3;}
html.x-mobile.x-dik.x-ed-yaz.x-ed-tam #ed-tam-backdrop{display:block;}
html.x-mobile.x-dik.x-ed-yaz #editorModal.ed-tek-oge{top:var(--vv-top,0px)!important;bottom:auto!important;height:max(160px, calc(var(--vv-bottom,100dvh) - var(--vv-top,0px)))!important;}
`;
  function stilEnjekte(){ if(document.getElementById('x-editor-style')) return; var st=document.createElement('style'); st.id='x-editor-style'; st.textContent=CSS; (document.head||document.documentElement).appendChild(st); }
  try{ window.__xEdStilEnjekte=stilEnjekte; }catch(_){}   // [YAKALAMA TEPSİSİ] editör CSS'i (#ed-tip tooltip dahil) global head'e; editör açılmadan da tepside temalı tooltip için
  // [BEYAZ FLASH FIX] Editör CSS'ini sayfa yüklenir yüklenmez HEMEN enjekte et. Aksi halde ilk editör açılışında
  // yeniRaporVeEditor modal'ı active yapıyor (6283) ama stilEnjekte ancak XE.ac içinde (16084) çağrılıyordu;
  // aradaki newReport (~29ms) boyunca editör CSS'i yok -> head'in beyaz .preview-body'si (background:#fff) görünüp
  // koyu-header + beyaz-gövde flaşı yaratıyordu (yalnız İLK açılışta; sonra x-editor-style kalıcı). Eager = pencere kapanır.
  try{ if(document.head){ stilEnjekte(); } else { document.addEventListener('DOMContentLoaded', function(){ try{ stilEnjekte(); }catch(_){} }); } }catch(_){}
  // [DİK-MOBİL Faz 3] Şerit klavye üstünde: editör-root'taki bir alan ODAKLANINCA <html>.x-ed-yaz ekle
  // (CSS şeridi klavyenin üstüne sabitler), odak çıkınca kaldır. Şerit buton/toggle'larına dokununca
  // editable'ın odağı KORUNSUN (bar kaybolmasın) -> onlarda mousedown/touchstart preventDefault (select/input hariç).
  function _mobilSeritKur(){
    if(XE.__mobSeritKuruldu) return; XE.__mobSeritKuruldu=true;
    var de=document.documentElement, m=document.getElementById('editorModal'); if(!m) return;
    function dikMobil(){ return de.classList.contains('x-mobile') && de.classList.contains('x-dik'); }
    // [ANDROID FİX 10l] iOS tespiti: klavye-kaçınma viewport itişi (vvTop) YALNIZ iOS'ta olur -> odak-hizalama/scroll
    // müdahaleleri yalnız burada çalışır. Android (ve diğerleri) native klavye yönetimiyle sorunsuz -> müdahale YOK.
    function iOS(){ try{ var ua=navigator.userAgent||''; return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints||0)>1); }catch(e){ return false; } }
    function alanMi(t){ return !!(t && (t.isContentEditable || t.tagName==='INPUT' || t.tagName==='TEXTAREA') && t.closest && t.closest('#editor-root')); }
    // [iOS ^v✓ ÇUBUĞU AZALT] iOS klavye-üstü form-asistan çubuğundaki < > okları SAYFADAKİ form alanları (select/number/
    // color) arasında gezinmek için çıkar. Bu alanları iOS gezinmesinden çıkar (tabindex=-1) -> oklar (belki çubuk) gider.
    // Mobilde select'ler zaten xcs/pointer-events:none (tabindex gereksiz); sayı/renk tap ile yine odaklanır. NOT: iOS
    // keyboard accessory bar web'den TAM garantiyle kaldırılamaz; bu bir azaltma denemesi. Bayrak x_ios_bar='0' kapatır.
    var _iosBarOff=true; try{ _iosBarOff=(localStorage.getItem('x_ios_bar')!=='0'); }catch(e){}
    var _barSweepT=null, _barSweep=function(){ clearTimeout(_barSweepT); _barSweepT=setTimeout(function(){ try{ if(!dikMobil()) return; m.querySelectorAll('select,input[type=number],input[type=color],input[type=range]').forEach(function(el){ if(el.getAttribute('tabindex')!=='-1') el.setAttribute('tabindex','-1'); }); }catch(e){} }, 120); };
    if(_iosBarOff){ _barSweep(); try{ new MutationObserver(function(){ _barSweep(); }).observe(m, {childList:true, subtree:true}); }catch(e){} }
    // [BÖLÜM HİZALA x_odak_kaydir 2026-11-08j] Kullanıcı: düzenlenen BÖLÜM (kart), editör üst barının (başlık+indir)
    // HEMEN ALTINA hizalansın — içindeki alan değil, bölümün kendisi. Bir kez hizalanır; bölüm uzunluğu DEĞİŞMEDİKÇE
    // sabit kalır (alanlar arası geçişte kaymaz). Bölüm UZARSA (yazarken) imleç görünür kalacak şekilde ayarlanır.
    // Bayrak x_odak_kaydir=0 kapatır; yalnız dik-mobil.
    function _edKart(el){ return (el && el.closest) ? el.closest('#editor-root .ed-card') : null; }
    function _edPB(){ return document.querySelector('#editorModal .preview-body'); }
    function _barAlti(){ var pb=_edPB(); return pb ? pb.getBoundingClientRect().top : 0; }   // üst bar (modal-header) hemen altı = preview-body üstü
    function _bandAlt(){ var vvB=parseFloat(getComputedStyle(de).getPropertyValue('--vv-bottom')); if(!vvB){ vvB=window.visualViewport?(window.visualViewport.offsetTop+window.visualViewport.height):(window.innerHeight||0); } var sr=document.getElementById('editor-serit'); var rh=(sr&&getComputedStyle(sr).display!=='none')?sr.offsetHeight:0; return vvB-rh-10; }
    function _imlecRect(el){ var r=null; try{ var s=window.getSelection(); if(s&&s.rangeCount){ var rg=s.getRangeAt(0); if(el.contains&&el.contains(rg.startContainer)){ var rr=rg.getBoundingClientRect(); if(rr&&(rr.height>0||rr.top>0)) r=rr; } } }catch(_){} return r||(el?el.getBoundingClientRect():null); }
    function _pbKaydir(delta){ var pb=_edPB(); if(!pb) return; delta=Math.round(delta); if(Math.abs(delta)>2){ try{ pb.scrollTo({top: pb.scrollTop+delta, behavior:'smooth'}); }catch(_){ pb.scrollTop+=delta; } } }
    // [BÖLÜM HİZALA + VOID/SARSINTI ÖNLE 2026-11-09b] Bölümü üst bar altına hizala; kart üstü hizalanınca odaklı alan
    // bandın ALTINA kaçıyorsa alanı görünür yapacak kadar DAHA kaydır. Dinamik alt-dolgu: max-scroll = TAM hedef konum
    // -> altta BOŞ VOID yok + iOS'un odakta overscroll-SARSINTISI için boşluk yok. (50vh sabit dolgu YERİNE bu.) Anlık
    // (instant) -> native focus-scroll ile çekişmez (titreme yok).
    function _hizalaBolum(card, el){ try{
      if(!card || !dikMobil()) return;
      try{ var _mt=document.getElementById('editorModal'); if(_mt && _mt.classList.contains('ed-tek-oge')){ var _r=document.getElementById('editor-root'); if(_r) _r.style.paddingBottom=''; return; } }catch(_){}   // [TAM EKRAN] bolum-pin/dinamik-dolgu YOK: modal zaten GORUNUR alana kucultuluyor (CSS .ed-tek-oge x-ed-yaz) + #editor-root padding-bottom:76 yeterli -> inline dolgu (kb+24=~360) VOID yaratiyordu; inline dolguyu temizle + cik (CSS uygulansin)
      try{ if(localStorage.getItem('x_odak_kaydir')==='0') return; }catch(_){}
      if(document.querySelector('.xcs-list')||document.getElementById('ed-renk-pop')) return;
      var pb=_edPB(), root=document.getElementById('editor-root'); if(!pb||!root) return;
      var kb=parseFloat(getComputedStyle(de).getPropertyValue('--kb-inset'))||0;
      var base=Math.round(kb+24);
      root.style.paddingBottom=base+'px';   // dinamik ekstrayı sıfırla -> ölçüm doğru olsun
      var delta=Math.round(card.getBoundingClientRect().top-(_barAlti()+8));
      var D=pb.scrollTop+delta; if(D<0) D=0;
      var hedef=D;   // [09l] YALNIZCA bölüm üstünü bara hizala. (Odaklı alanı göstermek için EKSTRA yukarı-kaydırma
      // KALDIRILDI -> alt alana/link'e odaklanınca "Başlık yukarı kaymıyor". Uzun bölümde alt alan yazarken
      // _odakKart('input') görünür tutar; odakta değil.)
      var maxNat=pb.scrollHeight-pb.clientHeight;
      if(hedef>maxNat){ root.style.paddingBottom=(base+Math.round(hedef-maxNat))+'px'; }   // tam hedef kadar -> max-scroll=hedef, void yok
      pb.scrollTop=hedef;
    }catch(e){} }
    // [ODAK HİZALA 10i — YALNIZ iOS] iOS odakta visual-viewport'u itiyordu (vvTop); odaklanan ALANI üst bara hizalayınca
    // alan iOS'un itme eşiğinin üstüne çıkar -> iOS İTMEZ (vvTop=0) -> ne kayma ne titreme (kullanıcı onayladı). Dinamik
    // alt-dolgu = tam-hedef (void yok). ANLIK (native focus-scroll ile çekişmesin). Android'de ÇALIŞMAZ (iOS() kapısı;
    // orada native yönetim sorunsuz, müdahale gerekmez). counter KAPALI.
    function _hizalaAlan(el){ try{
      if(!el || !dikMobil() || !iOS()) return;
      try{ var _mt=document.getElementById('editorModal'); if(_mt && _mt.classList.contains('ed-tek-oge')){ var _r=document.getElementById('editor-root'); if(_r) _r.style.paddingBottom=''; return; } }catch(_){}   // [TAM EKRAN] alan-hizala/dolgu YOK (modal gorunur alana kucultuluyor); inline dolguyu temizle + cik
      if(document.querySelector('.xcs-list')||document.getElementById('ed-renk-pop')) return;
      var pb=_edPB(), root=document.getElementById('editor-root'); if(!pb||!root) return;
      var kb=parseFloat(getComputedStyle(de).getPropertyValue('--kb-inset'))||0;
      var base=Math.round(kb+24);
      root.style.paddingBottom=base+'px';
      var delta=Math.round(el.getBoundingClientRect().top-(_barAlti()+8));
      var D=pb.scrollTop+delta; if(D<0) D=0;
      var maxNat=pb.scrollHeight-pb.clientHeight;
      if(D>maxNat){ root.style.paddingBottom=(base+Math.round(D-maxNat))+'px'; }
      pb.scrollTop=D;
    }catch(e){} }
    function _odakKart(el, mode){ try{
      if(!el || !dikMobil()) return;
      try{ if(localStorage.getItem('x_odak_kaydir')==='0') return; }catch(_){}
      if(document.querySelector('.xcs-list')||document.getElementById('ed-renk-pop')) return;   // dropdown/picker açıksa karışma
      var card=_edKart(el); if(!card) return;
      if(mode==='input'){
        if(card===XE.__odakKart && card.offsetHeight > (XE.__odakKartH||0)+4){   // bölüm UZADI
          var cr=_imlecRect(el), bb=_bandAlt();
          if(cr && cr.bottom > bb){ var _pb=_edPB(); if(_pb) _pb.scrollTop += Math.round(cr.bottom - bb + 20); }   // imleç klavye/şerit altına kaçtıysa görünür yap (ANLIK)
          XE.__odakKartH=card.offsetHeight;
        }
      }
    }catch(e){} }
    // [ODAK KİLİT 09c] iOS, bir alana odaklanınca scroll container'ı o alanı göstermek için KAYDIRIR -> alan geçişinde
    // SARSINTI (iPhone'a özgü; Android'de yok). Odak geçişi SIRASINDA preview-body'yi overflow:hidden yap -> iOS native
    // focus-scroll SCROLL EDEMEZ; programatik _hizalaBolum yine çalışır (scrollTop set edilebilir). ~450ms sonra geri aç.
    // Böylece geçiş sabit/sarsıntısız; bölüm konumunu yalnız BİZ belirleriz. (Pin'in tersine: çekişme değil, kilit.)
    function _odakKilit(){ try{ var pb=_edPB(); if(!pb) return; pb.style.overflowY='hidden'; clearTimeout(XE.__okT); XE.__okT=setTimeout(function(){ try{ pb.style.overflowY=''; }catch(_){} }, 450); }catch(e){} }
    // [BÖLÜM TUT 09n] iOS (SADECE iPhone; Android'de yok) odakta içeriği YUKARI kaydırıyor -> bölüm yukarı kayıyordu.
    // hedef verilirse (DOKUNMA anında yakalanan odak-ÖNCESİ scroll) ona, yoksa mevcut scroll'a ~550ms geri zorla ->
    // iOS'un kaydırmasını geri alır, bölüm SABİT kalır. (Titreme iOS vv'den; scroll-padding-bottom ile gitti -> tutma
    // titreme getirmez.) KRİTİK: iOS kaydırmayı odaktan ÖNCE yapabildiği için focusin'de yakalamak GEÇ -> touchstart'ta
    // yakalanan __preOdakScroll kullanılır (aşağıda).
    function _bolumTut(hedef){ try{ var pb=_edPB(); if(!pb) return; var h=(hedef!=null)?hedef:pb.scrollTop; cancelAnimationFrame(XE.__tutRaf||0); var until=Date.now()+550;
      (function tut(){ try{ if(Math.abs(pb.scrollTop-h)>2) pb.scrollTop=h; }catch(_){} if(Date.now()<until) XE.__tutRaf=requestAnimationFrame(tut); })();
    }catch(e){} }
    // [ODAK-ÖNCESİ SCROLL YAKALA 09n] iOS odak-scroll'u focusin'den ÖNCE olabildiğinden, DOKUNMA (pointerdown/touchstart,
    // capture) anında — henüz kaymadan — preview-body scroll'unu sakla. focusin'de AYNI bölümse buraya geri zorlanır.
    try{
      m.addEventListener('touchstart', function(e){ try{ if(dikMobil() && alanMi(e.target)){ var pb=_edPB(); XE.__preOdakScroll = pb ? pb.scrollTop : null; XE.__preOdakKart = _edKart(e.target); } }catch(_){} }, true);
      m.addEventListener('pointerdown', function(e){ try{ if(dikMobil() && alanMi(e.target)){ var pb=_edPB(); XE.__preOdakScroll = pb ? pb.scrollTop : null; XE.__preOdakKart = _edKart(e.target); } }catch(_){} }, true);
    }catch(_){}
    // [TEŞHİS KUTULARI KALDIRILDI 10l] #x-cm (yeşil) + #x-td (sarı) geçici ölçüm kutuları ve _titreDebug kaldırıldı.
    m.addEventListener('focusin', function(e){ if(dikMobil() && alanMi(e.target)){ de.classList.add('x-ed-yaz');
      var _odakEl=e.target, _card=_edKart(_odakEl);
      XE.__odakKart=_card; XE.__odakKartH=_card?_card.offsetHeight:0;
      // [BÖLÜM PIN — her cihaz, 13k] Kullanıcı: bir bölümde HERHANGİ alana İLK dokunuşta o bölüm 1 KERE üste gelsin;
      // AYNI bölüm içinde başka alana geçince GEREKSİZ scroll olmasın. KONUM-TABANLI guard: kart üstü bara yakınsa
      // (zaten pinli) DOKUNMA -> aynı bölüm içi geçiş stabil; değilse (ilk dokunuş / kaydırıp geri gelme) bölümü
      // _hizalaBolum ile üste al + native odak-kaydırmasını _odakKilit (overflow:hidden) ile blokla (sarsıntı/çift-
      // sıçrama yok). Yazarken imleç _odakKart('input') ile görünür tutulur. Bayrak x_bolum_pin='0' -> ESKİ davranış
      // (iOS alan-hizala / Android native). DİKKAT: iOS klavye bölgesi -> gerçek cihazda test ŞART.
      var _bpAcik=true; try{ _bpAcik=(localStorage.getItem('x_bolum_pin')!=='0'); }catch(_){}
      if(_bpAcik && _card){
        var _ct=_card.getBoundingClientRect().top, _ht=_barAlti()+8;
        if(Math.abs(_ct-_ht)>12){                 // bölüm üstte DEĞİL -> 1 kere pinle
          XE.__pinnedKart=_card;
          try{ _odakKilit(); }catch(_){}          // native focus-scroll'u kilitle (iOS+Android çekişme önle)
          try{ _hizalaBolum(_card, _odakEl); }catch(_){}
          if(iOS()){ try{ [140,340,620].forEach(function(ms){ setTimeout(function(){ try{ if(document.activeElement===_odakEl){ var _c2=_card.getBoundingClientRect().top; if(Math.abs(_c2-(_barAlti()+8))>12) _hizalaBolum(_card,_odakEl); } }catch(_){} }, ms); }); }catch(_){} }
        }
        // zaten pinli -> dokunma (aynı bölüm içi alan geçişi stabil)
      } else if(iOS()){
        // [ESKİ — flag kapalı] iOS odaklanan ALANI üst bara hizala (10i: vvTop=0). Android native (müdahale yok).
        try{ _hizalaAlan(_odakEl); }catch(_){}
        try{ [140,340,620].forEach(function(ms){ setTimeout(function(){ try{ if(document.activeElement===_odakEl) _hizalaAlan(_odakEl); }catch(_){} }, ms); }); }catch(_){}
      }
      // [KB TAZELE] YALNIZ klavye AÇILIRKEN (ilk odak) --kb-inset'i yeniden ölç; alanlar arası geçişte (klavye açık) ATLA.
      var _kbAcik=false; try{ _kbAcik=(parseFloat(getComputedStyle(de).getPropertyValue('--kb-inset'))||0)>80; }catch(_){}
      if(!_kbAcik){ try{ [140,320,600].forEach(function(ms){ setTimeout(function(){ try{ if(window.__kbOlc) window.__kbOlc(); }catch(_){} }, ms); }); }catch(_){} }
      if(_iosBarOff) _barSweep();
    } });
    // [BÖLÜM HİZALA — yazarken büyüme] Bölüm uzadıkça (metin alanı büyür) imleci görünür tut (debounce).
    var _edInpT=null;
    m.addEventListener('input', function(e){ if(!dikMobil() || !iOS() || !alanMi(e.target)) return; var el=e.target; clearTimeout(_edInpT); _edInpT=setTimeout(function(){ _odakKart(el,'input'); }, 60); }, true);
    // GİZLEME artık KLAVYE durumuna bağlı (Faz 0 visualViewport kb handler: klavye kapanınca + alan odaklı değilse
    // x-ed-yaz kalkar). Böylece metin/link/başlık ARASI geçişte klavye açık kaldığından şerit SABİT -> TİTREMEZ.
    // visualViewport YOKSA focusout-yedeği (uzun gecikme, alanlar arası geçişi bozmasın).
    if(!window.visualViewport){ m.addEventListener('focusout', function(){ if(!dikMobil()) return; setTimeout(function(){ if(!alanMi(document.activeElement)) de.classList.remove('x-ed-yaz'); }, 400); }); }
    var serit=document.getElementById('editor-serit');
    if(serit){
      // [YATAY KAYDIRMA + BİÇİM BUTONU KLAVYE-KORUMA] Şerit NATIVE yatay kayar (.ed-panel overflow-x:auto) ->
      // touchstart'ta GENEL preventDefault YOK (kaydırma serbest). Biçim BUTONU/TOGGLE'a (B/I/U/hiza/Link üstte)
      // DOKUNUNCA iOS contenteditable'ı blur edip klavyeyi kapatıyordu -> çözüm: TAP ise touchend'de preventDefault
      // (focus-steal + native click iptal -> klavye+şerit KALIR) + aksiyonu MANUEL tetikle. Kaydırma (drag) ise
      // dokunma -> native scroll olur. <select> -> touchstart'ta xcs. Renk/Boyut INPUT native (focus ister ->
      // numeric/picker; şeridin gizlenmemesi Faz 0 vv handler editor-serit odağı korumasıyla). Stil uygulaması
      // dik-mobilde _stilCanliYansit (inline, _ciz YOK) -> odaklı düğüm ölmez -> klavye kalır.
      function _selHedef(t){ if(!t||!t.closest) return null; var s=t.closest('select'); if(!s){ var lbl=t.closest('label'); if(lbl) s=lbl.querySelector('select'); }   // pointer-events:none select -> dokunuş label'a düşer; select'i label içinden bul
        return (s && !s.disabled && !s.multiple && !s.hasAttribute('data-xcs-off'))?s:null; }
      var _tx=0,_ty=0,_tmoved=false;
      serit.addEventListener('touchstart', function(e){
        if(!dikMobil()) return;
        var p=e.touches&&e.touches[0];
        // Font/Stil/Renk/buton TAP'te (touchend) açılır -> ŞERİTİ SAĞA-SOLA KAYDIRIRKEN (drag) MENÜ AÇILMAZ
        // (eskiden touchstart'ta açıyordu; parmak değer değmez açıyordu). touchstart yalnız tap/scroll izler.
        _tx=p?p.clientX:0; _ty=p?p.clientY:0; _tmoved=false;   // preventDefault YOK -> kaydırma serbest
      }, {passive:false});
      serit.addEventListener('touchmove', function(e){
        if(!dikMobil()||_tmoved) return;
        var p=e.touches&&e.touches[0]; if(!p) return;
        if(Math.abs(p.clientX-_tx)>8 || Math.abs(p.clientY-_ty)>8) _tmoved=true;   // sürükleme -> tap değil (kaydırma)
      }, {passive:true});
      serit.addEventListener('touchend', function(e){
        if(!dikMobil() || _tmoved) return;   // kaydırmaysa dokunma (scroll oldu -> menü AÇMA)
        var t=e.target; if(!t||!t.closest) return;
        var ce=e.changedTouches&&e.changedTouches[0];
        // [FONT/STİL] net-tap (select KUTUSU rect'i; label metni değil) -> xcs TOGGLE. touchend'de preventDefault ->
        // sentetik click/mousedown bastırılır -> label->select odak-ilişkisi tetiklenmez -> editable odaklı KALIR
        // -> KLAVYE KAPANMAZ. Scroll (_tmoved) buraya hiç gelmez.
        var s=_selHedef(t);
        if(s){
          var r0=s.getBoundingClientRect();
          var icinde = ce && ce.clientX>=r0.left-2 && ce.clientX<=r0.right+2 && ce.clientY>=r0.top-2 && ce.clientY<=r0.bottom+2;
          if(icinde){ e.preventDefault(); try{ if(window._xcsSel===s && document.querySelector('.xcs-list')){ window._xcsKapat&&window._xcsKapat(); } else { window._xcsAc&&window._xcsAc(s); } }catch(_){} }
          return;
        }
        if(t.closest('input,textarea,option,.xcs-list')) return;   // renk/boyut input -> renk document handler / native
        var tgl=t.closest('.ed-tgl');
        if(tgl){ var cb=tgl.querySelector('input[type=checkbox]'); if(cb){ e.preventDefault(); cb.checked=!cb.checked; try{ cb.dispatchEvent(new Event('change',{bubbles:true})); }catch(_){} } return; }   // toggle: manuel (odak editable'da kalır)
        var btn=t.closest('button');
        if(btn){ e.preventDefault(); try{ btn.click(); }catch(_){} return; }   // buton (hiza vb): programatik click -> odak taşımaz
      }, {passive:false});
      serit.addEventListener('mousedown', function(e){   // pane/fare: select -> xcs (net-tap); buton/toggle -> odağı koru
        if(!dikMobil()) return;
        var t=e.target; var s=_selHedef(t);
        if(s){   // net-tap: select KUTUSU rect'i (sentetik mousedown "Font" metninde AÇMASIN)
          var r0=s.getBoundingClientRect();
          var icinde = e.clientX>=r0.left-2 && e.clientX<=r0.right+2 && e.clientY>=r0.top-2 && e.clientY<=r0.bottom+2;
          if(icinde){ e.preventDefault(); try{ if(window._xcsSel===s && document.querySelector('.xcs-list')){ window._xcsKapat&&window._xcsKapat(); } else { window._xcsAc&&window._xcsAc(s); } }catch(_){} }
          return;
        }
        if(t && t.closest && t.closest('input,textarea,option,.xcs-list')) return;
        e.preventDefault();   // mousedown preventDefault click'i İPTAL ETMEZ (native toggle/click çalışır), odağı korur
      });
      // [SELECT ODAK FİX] <label>Font <select> yapısında label'a CLICK -> label içindeki select'e odak verir
      // (pointer-events:none'ı aşan label-kontrol ilişkisi; mousedown preventDefault bunu durdurmaz) -> editable
      // blur -> klavye kapanır. Select-label click'ini preventDefault et -> select ODAKLANMAZ, klavye KALIR.
      serit.addEventListener('click', function(e){ if(!dikMobil()) return; if(_selHedef(e.target)) e.preventDefault(); });
    }
    // ===== [RENK PALETİ] Mobilde native color picker her OS'ta FARKLI -> tutarlı özel palet (kullanıcı isteği) =====
    // Color input pointer-events:none (CSS) -> dokunuş label'a düşer; aşağıdaki doküman handler'ı NET-TAP ise paleti
    // açar (şerit + seçim-menüsü renk input'ları). Swatch seç -> input.value + input/change dispatch (mevcut handler
    // uygular). "Özel" -> native picker (kaçış yolu). Bir kez kurulur (_mobilSeritKur guard'lı).
    var RENK_PALET=['#000000','#555555','#888888','#bbbbbb','#dddddd','#ffffff','#e0245e','#f7931e','#ffcd00','#00ba7c','#1d9bf0','#1565c0','#7856ff','#f91880','#8b572a','#2e7d32','#c62828','#283593'];
    var _renkAcikInput=null;   // [TOGGLE] palet hangi input için açık (re-tap kapatır)
    function _renkPaletKapat(){ var p=document.getElementById('ed-renk-pop'); if(p&&p.parentNode) p.parentNode.removeChild(p); _renkAcikInput=null; }
    function _renkHedef(t){ if(!t||!t.closest) return null; var ci=t.closest('input[type=color]'); if(!ci){ var lbl=t.closest('label'); if(lbl) ci=lbl.querySelector('input[type=color]'); } return (ci && (ci.closest('#editor-serit')||ci.closest('#ed-rt-panel')))?ci:null; }
    function _renkPaletKonumla(pop, inputEl){ var r=inputEl.getBoundingClientRect(); var ih=window.innerHeight||document.documentElement.clientHeight; var vw=window.innerWidth||document.documentElement.clientWidth; var kb=parseFloat(getComputedStyle(de).getPropertyValue('--kb-inset'))||0; var visBottom=ih-kb; var pw=pop.offsetWidth; var left=r.left; if(left+pw>vw-8) left=vw-8-pw; if(left<8) left=8; pop.style.left=Math.round(left)+'px'; var rb=visBottom-r.bottom-10, ra=r.top-10; if(ra>rb){ pop.style.bottom=Math.round(ih-r.top+6)+'px'; pop.style.top='auto'; } else { pop.style.top=Math.round(r.bottom+6)+'px'; pop.style.bottom='auto'; } }
    function _renkPaletAc(inputEl){ _renkPaletKapat(); _renkAcikInput=inputEl; var cur=(inputEl.value||'').toLowerCase(); var pop=document.createElement('div'); pop.className='ed-renk-pop'; pop.id='ed-renk-pop'; var grid=document.createElement('div'); grid.className='ed-renk-grid'; RENK_PALET.forEach(function(c){ var sw=document.createElement('button'); sw.type='button'; sw.className='ed-renk-sw'+((c.toLowerCase()===cur)?' sec':''); sw.style.background=c; sw.setAttribute('data-c',c); sw.title=c; grid.appendChild(sw); }); pop.appendChild(grid); var ozel=document.createElement('button'); ozel.type='button'; ozel.className='ed-renk-ozel'; ozel.textContent='Özel renk…'; pop.appendChild(ozel); document.body.appendChild(pop); _renkPaletKonumla(pop, inputEl);
      function uygula(c){ try{ inputEl.value=c; inputEl.dispatchEvent(new Event('input',{bubbles:true})); inputEl.dispatchEvent(new Event('change',{bubbles:true})); }catch(e){} _renkPaletKapat(); }
      grid.addEventListener('click', function(e){ var b=e.target&&e.target.closest?e.target.closest('.ed-renk-sw'):null; if(b){ e.preventDefault(); e.stopPropagation(); uygula(b.getAttribute('data-c')); } }, true);
      ozel.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); _renkPaletKapat(); try{ var oPE=inputEl.style.pointerEvents; inputEl.style.pointerEvents='auto'; inputEl.focus(); inputEl.click(); setTimeout(function(){ inputEl.style.pointerEvents=oPE||''; }, 400); }catch(e){} }, true);
    }
    // Renk input: TAP'te (touchend, kaydırma değil) aç -> ŞERİT KAYDIRIRKEN AÇILMAZ. NET-TAP (swatch rect içinde).
    // TOGGLE: aynı input için palet açıksa re-tap KAPATIR. touchend preventDefault -> sentetik click bastırılır ->
    // label->color-input odak-ilişkisi tetiklenmez -> editable odaklı KALIR -> KLAVYE KAPANMAZ. (pointer-events:none)
    var _renkPend=null,_renkTx=0,_renkTy=0,_renkMoved=false;
    document.addEventListener('touchstart', function(e){ if(!dikMobil()){ _renkPend=null; return; } var ci=_renkHedef(e.target); if(!ci){ _renkPend=null; return; } var p=e.touches&&e.touches[0]; var r=ci.getBoundingClientRect(); if(p && !(p.clientX>=r.left-2&&p.clientX<=r.right+2&&p.clientY>=r.top-2&&p.clientY<=r.bottom+2)){ _renkPend=null; return; } _renkPend=ci; _renkTx=p?p.clientX:0; _renkTy=p?p.clientY:0; _renkMoved=false; }, {capture:true, passive:true});
    document.addEventListener('touchmove', function(e){ if(!_renkPend||_renkMoved) return; var p=e.touches&&e.touches[0]; if(p && (Math.abs(p.clientX-_renkTx)>8||Math.abs(p.clientY-_renkTy)>8)) _renkMoved=true; }, {capture:true, passive:true});
    document.addEventListener('touchend', function(e){ if(!dikMobil()||!_renkPend||_renkMoved){ _renkPend=null; return; } var ci=_renkPend; _renkPend=null; e.preventDefault(); e.stopPropagation(); if(_renkAcikInput===ci && document.getElementById('ed-renk-pop')){ _renkPaletKapat(); } else { _renkPaletAc(ci); } }, {capture:true, passive:false});
    document.addEventListener('mousedown', function(e){ if(!dikMobil()) return; var ci=_renkHedef(e.target); if(ci){ e.preventDefault(); e.stopPropagation(); if(_renkAcikInput===ci && document.getElementById('ed-renk-pop')){ _renkPaletKapat(); } else { _renkPaletAc(ci); } } }, true);
    document.addEventListener('click', function(e){ if(!dikMobil()) return; if(_renkHedef(e.target)) e.preventDefault(); }, true);
    // dışarı tıkla kapat (palet dışı)
    document.addEventListener('mousedown', function(e){ var pp=document.getElementById('ed-renk-pop'); if(pp && !(e.target.closest&&e.target.closest('#ed-renk-pop')) && !_renkHedef(e.target)) _renkPaletKapat(); });
    document.addEventListener('touchstart', function(e){ var pp=document.getElementById('ed-renk-pop'); if(pp && !(e.target.closest&&e.target.closest('#ed-renk-pop')) && !_renkHedef(e.target)) _renkPaletKapat(); }, true);
  }

  function stilCss(o, pre){
    var f=o[pre+'_font']||'', s=o[pre+'_size']||'', c=o[pre+'_color']||'', al=o[pre+'_align']||'left';
    var css="";
    if(f) css+="font-family:'"+f+"',sans-serif;";
    if(s) css+="font-size:"+(parseInt(s,10)||12)+"pt;";
    if(c) css+="color:"+c+";";
    css+="font-weight:"+(o[pre+'_bold']?'700':'400')+";";
    css+="font-style:"+(o[pre+'_italic']?'italic':'normal')+";";
    var _dec=[]; if(o[pre+'_underline']) _dec.push('underline'); if(o[pre+'_strike']) _dec.push('line-through');
    css+="text-decoration:"+(_dec.length?_dec.join(' '):'none')+";";
    var jc={left:'left',center:'center',right:'right',both:'justify'}[al]||'left';
    css+="text-align:"+jc+";";
    return css;
  }
  // [BAŞLIK OVERRIDE] Bayrak x_h_ov='0' -> başlık-başına override kapalı (rol varsayılanı; eski davranış).
  function hOvAcik(){ try{ return localStorage.getItem('x_h_ov')!=='0'; }catch(e){ return true; } }
  var WORD_GECERLI_ED={Normal:1,Heading1:1,Heading2:1,Heading3:1,Heading4:1};
  // Rol varsayılan stili (b/b1 global) ÜZERİNE başlık-başına override (ov) birleşmiş CSS döndürür.
  // ov alanları: font,size(pt),color(#hex),bold,italic,underline,align. Yoksa stilCss ile birebir aynı.
  function stilCssOv(o, pre, ov){
    if(!hOvAcik() || !ov) return stilCss(o, pre);
    var f=(ov.font!=null?ov.font:o[pre+'_font'])||'', s=(ov.size!=null?ov.size:o[pre+'_size'])||'';
    var c=(ov.color!=null?ov.color:o[pre+'_color'])||'', al=(ov.align!=null?ov.align:o[pre+'_align'])||'left';
    var bold=(ov.bold!=null?ov.bold:o[pre+'_bold']), ital=(ov.italic!=null?ov.italic:o[pre+'_italic']), und=(ov.underline!=null?ov.underline:o[pre+'_underline']), strk=(ov.strike!=null?ov.strike:o[pre+'_strike']);
    var css="";
    if(f) css+="font-family:'"+f+"',sans-serif;";
    if(s) css+="font-size:"+(parseInt(s,10)||12)+"pt;";
    if(c) css+="color:"+c+";";
    css+="font-weight:"+(bold?'700':'400')+";";
    css+="font-style:"+(ital?'italic':'normal')+";";
    var _dec=[]; if(und) _dec.push('underline'); if(strk) _dec.push('line-through');
    css+="text-decoration:"+(_dec.length?_dec.join(' '):'none')+";";
    var jc={left:'left',center:'center',right:'right',both:'justify'}[al]||'left';
    css+="text-align:"+jc+";";
    return css;
  }

  // Faz 6: genel "link üstte" tercihi (localStorage). Kapalı: görsel üstte/link altta (varsayılan).
  function linkUstteFlag(){ try{ return localStorage.getItem('x_link_ustte')==='1'; }catch(e){ return false; } }
  function linkUstteSet(v){ try{ localStorage.setItem('x_link_ustte', v?'1':'0'); }catch(e){} }
  function linkUstScrollFix(){ try{ return localStorage.getItem('x_linkust_scroll_fix')!=='0'; }catch(e){ return true; } }   // [SCROLL FIX] varsayılan açık
  function parcaKur(item){
    if(item.parcalar && item.parcalar.length) return;
    var linkUst=linkUstteFlag();
    var pc=[]; var mb=item.metin_bloklari||[];
    mb.forEach(function(m){ if(m && m.konum==='ust') pc.push({tur:'metin', id:yeniId(), metin:m.metin||''}); });
    if(linkUst && linkGoster(item) && !item.__linkGizle) pc.push({tur:'link'});   // tik açık: link görselin üstünde ([WEBSHOT TEK-LİNK] __linkGizle=son-olmayan webshot üyesi -> link yok)
    if(item.image_b64) pc.push({tur:'gorsel'});
    mb.forEach(function(m){ if(m && m.konum!=='ust') pc.push({tur:'metin', id:yeniId(), metin:m.metin||''}); });
    if(!linkUst && linkGoster(item) && !item.__linkGizle) pc.push({tur:'link'});  // normal: link görselin altında ([WEBSHOT TEK-LİNK] bastırma)
    item.parcalar=pc;
  }
  // [ÇOKLU GÖRSEL] Editör karşılığı (x-local-docx.js'teki birimGorselleri ikizi): her 'gorsel' parçasının
  // efektif görseli. Parçanın kendi b64'ü yoksa YALNIZ ilk görsel parçası öğenin birincil image_b64'üne düşer.
  // Bayrak x_coklu_gorsel='0' -> part.b64 yok sayılır (eski tek-görsel). Dönen: {parçaIndeksi: {b64,mime}}.
  function cokluGorselAcik(){ try{ return localStorage.getItem('x_coklu_gorsel')!=='0'; }catch(e){ return true; } }
  // [GÖRSEL HİZA] görsel hizalama özelliği açık mı (global g_align + görsel-başına sağ-tık). '0' -> kapalı (daima sola).
  function gorselHizaAcik(){ try{ return localStorage.getItem('x_gorsel_hiza')!=='0'; }catch(e){ return true; } }
  // [GÖRSEL HİZA] bir görsel parçasının efektif hizalaması: parça override -> genel g_align -> left. Bayrak kapalı -> left.
  function gorselEfHiza(pAlign, o){ if(!gorselHizaAcik()) return 'left'; var a=pAlign||((o&&o.g_align)||'left'); return (a==='center'||a==='right')?a:'left'; }
  function grupAd(key){ for(var _gi=0;_gi<GRUPLAR.length;_gi++){ if(GRUPLAR[_gi].key===key) return GRUPLAR[_gi].ad; } return ''; }
  function edGorselHarita(item){
    var map={}, usedPrimary=false, pc=(item&&item.parcalar)||[], k, coklu=cokluGorselAcik();
    // Birincil görsel (item.image_b64) bir parçaya PİNLİ ise (part.b64===image_b64) fallback'i TEKRAR
    // uygulama (yoksa üste eklenen boş kutu birincili "çalar"). bkz. gorselSlot pinleme.
    if(coklu && item && item.image_b64){ for(k=0;k<pc.length;k++){ if(pc[k] && pc[k].tur==='gorsel' && pc[k].b64===item.image_b64){ usedPrimary=true; break; } } }
    for(k=0;k<pc.length;k++){ if(!pc[k] || pc[k].tur!=='gorsel') continue;
      var b64=(coklu && pc[k].b64)?pc[k].b64:'', mime=(coklu && pc[k].mime)?pc[k].mime:'';
      if(!b64 && !usedPrimary && item.image_b64){ b64=item.image_b64; mime=item.image_mime||'image/jpeg'; usedPrimary=true; }
      map[k]={b64:b64, mime:mime||'image/jpeg', align:(pc[k].align||'')};   // [GÖRSEL HİZA]
    }
    return map;
  }
  // [LİNK ÜSTTE — HEDEFLİ TAŞIMA] Eskiden tüm belgeyi _ciz ile YENİDEN KURUYORDU -> tüm editör repaint = "hareketlenme"
  // + scroll. ARTIK: yalnız link PARÇA DÜĞÜMÜNÜ ilgili kartta yerinde taşır (diğer kartlar/doküman hiç dokunulmaz,
  // görseller yeniden-decode edilmez). Yapı beklenmedikse _ciz'e güvenli fallback. Veri (parcalar) + overlay güncellenir.
  function _linkUstteDomTasi(root, bi, li, basaMi){
    if(!root) return false;
    var card=root.querySelector('.ed-card[data-i="'+bi+'"]'); if(!card) return false;
    var parcaNodes=[], pzNodes=[], c;
    for(c=card.firstChild;c;c=c.nextSibling){ if(c.nodeType===1 && c.classList){ if(c.classList.contains('ed-parca')) parcaNodes.push(c); else if(c.classList.contains('ed-pz')) pzNodes.push(c); } }
    var n=parcaNodes.length, x;
    if(n===0 || li<0 || li>=n || pzNodes.length!==n+1) return false;   // yapı beklenmedik -> fallback
    var linkNode=parcaNodes[li];
    function numP(node, j){ node.setAttribute('data-p', j); var ds=node.querySelectorAll('[data-p]'); for(var z=0;z<ds.length;z++) ds[z].setAttribute('data-p', j); }
    function numPz(node, pos){ node.setAttribute('data-pos', pos); var ds=node.querySelectorAll('[data-pos]'); for(var z=0;z<ds.length;z++) ds[z].setAttribute('data-pos', pos); }
    // [KRİTİK — H2] GÖRSELLİ parçalara ASLA dokunma (detach+reattach büyük <img>'de repaint/flicker yapar).
    // 1) pz'leri (HAFİF, görselsiz) çıkar. 2) YALNIZ link parça düğümünü taşı. 3) pz'leri aralara yeniden ser + numarala.
    for(x=0;x<pzNodes.length;x++) card.removeChild(pzNodes[x]);
    if(basaMi){ var ilkParca=null; for(c=card.firstChild;c;c=c.nextSibling){ if(c.nodeType===1 && c.classList && c.classList.contains('ed-parca')){ ilkParca=c; break; } } if(ilkParca && ilkParca!==linkNode) card.insertBefore(linkNode, ilkParca); }
    else { card.appendChild(linkNode); }   // en sona (pz'ler çıktı -> kartın son çocuğu son parça)
    var yeniParca=[]; for(c=card.firstChild;c;c=c.nextSibling){ if(c.nodeType===1 && c.classList && c.classList.contains('ed-parca')) yeniParca.push(c); }
    for(var j=0;j<yeniParca.length;j++){ card.insertBefore(pzNodes[j], yeniParca[j]); numPz(pzNodes[j], j); numP(yeniParca[j], j); }
    card.appendChild(pzNodes[n]); numPz(pzNodes[n], n);
    return true;
  }
  XE._linkUstteUygula = function(on){
    XE._pushUndo();
    XE._dirty=true;   // [4]: "Link üstte" tercihi de kirletir
    var root=document.getElementById('editor-root');
    var pb=document.querySelector('#editorModal .preview-body');
    // [SCROLL FIX] #ed-link-ust ODAK alınca tarayıcı, yapışkan şeridi "görünür kılmak" için preview-body'yi
    // yukarı kaydırıyor (mousedown->odak, toggle'dan ÖNCE; her tıklamada ~bir görsel yukarı tırmandırıyordu).
    // Toggle'ın koruyacağı scroll = kutuya TIKLAMA ÂNINDAKİ (odak-öncesi) değer. Bayrak x_linkust_scroll_fix.
    var _st=(linkUstScrollFix() && XE.__luScroll!=null) ? XE.__luScroll : (pb?pb.scrollTop:0);
    XE.__luScroll=null;
    var _fallback=false;
    // Yalnız LİNK parçasını taşı: üstte->en başa, altta->en sona. Görsel ve ARADAKİ METİN kendi sırasını KORUR.
    (XE.belge.birimler||[]).forEach(function(b, bi){
      if(!b || !b.item || !b.item.parcalar) return;
      var pc=b.item.parcalar, gi=-1, li=-1, x;
      for(x=0;x<pc.length;x++){ if(pc[x].tur==='gorsel' && gi<0) gi=x; else if(pc[x].tur==='link' && li<0) li=x; }
      if(li<0) return;                              // link yoksa dokunma
      var basaMi=null;
      if(gi>=0){ var linkOnce=(li<gi); if(on && !linkOnce) basaMi=true; else if(!on && linkOnce) basaMi=false; }   // görselli: görsele göre
      else { if(on && li!==0) basaMi=true; else if(!on && li!==pc.length-1) basaMi=false; }                        // görselsiz: başa/sona
      if(basaMi===null) return;                     // zaten doğru konumda
      var liEski=li;
      var el=pc.splice(li,1)[0]; if(basaMi) pc.unshift(el); else pc.push(el);   // VERİ
      XE._ovSet(bi);
      if(!_linkUstteDomTasi(root, bi, liEski, basaMi)) _fallback=true;          // DOM (yapı bozuksa fallback işaretle)
    });
    if(_fallback){ _savedScroll=_st; XE._ciz(); }   // güvenli geri-dönüş (beklenmedik yapı); _ciz scroll'u _savedScroll'dan geri yükler (H3)
    if(pb){ pb.scrollTop=_st; var _tgt=_st; try{ requestAnimationFrame(function(){ if(pb && Math.abs(pb.scrollTop-_tgt)>2) pb.scrollTop=_tgt; }); }catch(e){} }   // [SCROLL FIX] odak-kaydırması geç gelirse rAF ile de düzelt
  };

  // Faz 5: editör çalışma durumu (parcalar + düzenlenen başlık) panel-düzeyi bir overlay'de yaşar.
  // manual_add yalnız 5 alan taşıdığı için parcalar havuzdan geçmez; overlay bu köprüdür:
  // editör her değişiklikte YAZAR, açılışta OKUR, panel kaydet/aç bunu snapshot'a taşır/geri yükler.
  function ovKey(link){ try{ return (window.XLocalImages && window.XLocalImages.normLink) ? window.XLocalImages.normLink(link||'') : String(link||''); }catch(e){ return String(link||''); } }
  function ovStore(){ window.__xEditorOverlay = window.__xEditorOverlay || { byLink:{}, style:null }; if(!window.__xEditorOverlay.byLink) window.__xEditorOverlay.byLink={}; return window.__xEditorOverlay; }
  XE._ovSet = function(bi){ var b=XE.belge.birimler[bi]; if(!b||!b.item) return; XE._dirty=true; try{ window.__xPoolDirty=true; }catch(e){}  /* [EŞLEŞME] havuz görünümü bir sonraki poll'da yeniden çizilsin (editör düzenlemesi yansısın) */ if(b.item.manual && !edManual(b.item.link)) return;  /* YALNIZ eski (link='') manuel bloklar overlay dışı; birleşik xmanual:// öğeler overlay'e YAZILIR (B3) */ try{ ovStore().byLink[ovKey(b.item.link)] = { parcalar: JSON.parse(JSON.stringify(b.item.parcalar||[])), h2:(b.item.h2_override!=null?String(b.item.h2_override):null), h2sil:(b.item.h2_sil?1:0), grup:(b.item.group_override!=null?String(b.item.group_override):null), h1over:(b.item.h1_override!=null?String(b.item.h1_override):null), h1ov:(b.item.h1_ov?JSON.parse(JSON.stringify(b.item.h1_ov)):null), h2ov:(b.item.h2_ov?JSON.parse(JSON.stringify(b.item.h2_ov)):null) }; }catch(e){} try{ var _kb=document.getElementById('ed-tam-kaydet'); if(_kb) _kb.classList.toggle('ed-gd-soluk', !XE._dirty); }catch(_){} };   /* [TAM EKRAN KAYDET SOLUK] içerik düzenlemesi (ovSet) -> Kaydet artık aktif */

  var GRUPLAR=[
    {key:'b1', ad:'Platform Adı', ids:{font:'b1_font',size:'b1_size',color:'b1_color',bold:'b1_bold',italic:'b1_italic',underline:'b1_underline',strike:'b1_strike',align:'b1_align',wordstyle:'b1_wordstyle'}},
    {key:'b',  ad:'Başlık', ids:{font:'b_font',size:'b_size',color:'b_color',bold:'b_bold',italic:'b_italic',underline:'b_underline',strike:'b_strike',align:'b_align',numbered:'b_numbered',basliksiz:'b_basliksiz',wordstyle:'b_wordstyle'}},
    {key:'l',  ad:'Link',     ids:{font:'l_font',size:'l_size',color:'l_color',bold:'l_bold',italic:'l_italic',underline:'l_underline',strike:'l_strike',align:'l_align'}},
    {key:'m',  ad:'Metin',    ids:{font:'m_font',size:'m_size',color:'m_color',bold:'m_bold',italic:'m_italic',underline:'m_underline',strike:'m_strike',align:'m_align'}}
  ];
  var _rt=null;
  function canliCiz(){ if(_rt) clearTimeout(_rt); _rt=setTimeout(function(){ XE._ciz(); }, 160); }

  XE.planGetir = async function(items, stil){
    if(!window.XLocalDocx || !window.XLocalDocx.generateBlob) throw new Error('x-local-docx.js yüklü değil');
    var opts = Object.assign({ __planOnly: true }, stil||{});
    return await window.XLocalDocx.generateBlob(opts, items||null);
  };

  // [ACILIS BOS-DURUM HEMEN] Yeni rapor acilista "Bolum Ekle / Not Kagidi" butonlari ~35ms gec geliyordu
  // (modal t=0 acilip newReport()+planGetir boyunca editor-root bos kaliyor). yeniRaporVeEditor bu iskeleti
  // newReport ONCESI basar -> butonlar t~0 gorunur (tiklama delege). _ciz'in bos-durum markup'i (metin + ekle-zonu)
  // ile ES tutulmali; drift olsa bile _ciz ~35ms'de ayni gorunumu yeniden cizer, buton KAYBOLMAZ. Bayrak x_bos_hazir='0'.
  XE._bosRaporHtml = function(){
    return '<div class="ed-root"><div class="ed-bos">Henüz içerik yok. Aşağıdaki <b>+ Bölüm Ekle</b> ile bir bölüm açıp içine başlık/metin/görsel/link ekleyerek rapor oluşturabilirsin.</div>'
      + '<div class="ed-ekle-zon hep" data-after=""><button class="ed-bolum-ekle" data-after="" title="Buraya yeni bir BÖLÜM ekle (içine başlık/metin/görsel/link koyarsın)">+ Bölüm Ekle</button><button class="ed-cizim-ekle" data-after="" title="Buraya bir NOT KAĞIDI ekle — A4 not sayfası (çizim/metin/görsel/PDF); raporda ve çıktıda GÖRSEL olur">+ Not Kağıdı</button></div></div>';
  };

  XE.ac = async function(opts){
    opts = opts||{};
    var _gen=(XE._acGen=(XE._acGen||0)+1);   // [HEMEN KAPAT] bu render'ın nesil no'su; render SÜRERKEN ✕ basılırsa XE._kapatGen=_gen olur -> sonda active GERİ KONMAZ (editör kapalı kalır)
    try{ window.__xEdAcCalisiyor = true; }catch(e){}   // poll canlı-yenilemesi bununla çakışmasın
    stilEnjekte();
    try{ document.documentElement.classList.toggle('x-tamekran-kapali', !tamEkranAcik()); }catch(e){}   // [TAM EKRAN ÖĞE] bayrak kapalıysa kart butonunu gizle
    try{ _mobilSeritKur(); }catch(e){}   // [DİK-MOBİL] şerit klavye-üstü odak dinleyicileri (bir kez)
    var m=document.getElementById('editorModal'); if(m && !opts.fresh) m.classList.add('active');   // [TİTREME FİX] TAZE açılışta modalı HENÜZ gösterme -> içerik _ciz ile hazır olunca göster (beyaz/"Yükleniyor" flaşı = göz kırpma yok). Yenileme (ekle/sil/taşı) zaten açık.
    _dragScrollKur();   // Faz 7: sürükleme kenar-otomatik-kaydırmasını bağla (bir kez)
    _edTrayDropKur();   // [TEPSİ SÜRÜKLE-BIRAK] editöre tepsi öğesi bırakma hedefi (bir kez)
    _sagTikKur();       // SAĞ-TIK biçim paneli: başlık (tüm başlık) + metin seçimi (satır-içi) (bir kez)
    _klavyeKur();       // geri/ileri klavye kısayolları (bir kez)
    _raporAdiKur();     // [RAPOR ADI] üst çubuk inline ad alanı: dinleyiciler (bir kez) + mevcut adla doldur
    _tooltipKur();      // [TOOLTIP] temaya uygun özel tooltip sistemi (bir kez)
    _lightboxKur();     // [LIGHTBOX] görsele çift tık -> tam ekran görüntüleyici (bir kez)
    _tamEkranKur();     // [TAM EKRAN] fullscreen dinleyici + ikon durumu
    _odakUstKur();      // [ODAK ÜSTTE] masaüstünde düzenlenen alanı tepeye hizala (bir kez)
    _rScrollKur();      // [RAPOR SCROLL HAFIZA] preview-body scroll -> debounce'lu kaydet (bir kez)
    try{ if(window.xForceTrayDurumYansit) window.xForceTrayDurumYansit(); }catch(_){}   // [RAF BUTONU ÜST ÇUBUKTA] buton artık ayar-menü dışında hep görünür -> editör açılınca aktif/pasif durumunu yansıt (eskiden yalnız menü açılınca)
    // [scroll zıplamasını önle]: taze açılış DEĞİLSE (ekle/sil/taşı/yeniden-plan) mevcut scroll'u sakla
    // -> _ciz re-render sonrası geri koyar (araya bölüm ekleyince "en üste atma" hissi gitsin).
    if(!opts.fresh){ var _pb0=document.querySelector('#editorModal .preview-body'); _savedScroll = _pb0 ? _pb0.scrollTop : null; }
    else { _savedScroll = null; try{ XE.__raporKaydirildi=false; }catch(_){} }   // [ACILIS TEPE SABIT] taze acilis -> tepe-kilidini yenile (kullanici henuz kaydirmadi)
    // [titreme/refresh önleme] "Yükleniyor…" boş flaşını YALNIZ taze açılışta (veya içerik boşken) göster.
    // Ekle/sil/taşı/yeniden-plan'da eski içerik EKRANDA KALSIN; _ciz hazır olunca tek seferde değiştirir ->
    // sunucu re-fetch'i sürerken ekran boşalmaz, "refresh" hissi gitmez.
    var root=document.getElementById('editor-root'); if(root && (opts.fresh || !root.querySelector('.ed-root')) && !(opts.bosHazir && root.querySelector('.ed-bolum-ekle'))) root.innerHTML='<div class="ed-bos">Yükleniyor…</div>';   // [ACILIS BOS-DURUM HEMEN] bosHazir + onceden basili bos-durum butonu varsa "Yukleniyor" ile EZME (titreme olmasin)
    try {
      var stil=stilOku();
      var plan=await XE.planGetir(opts.items||null, stil);
      XE.belge={ stil:stil, birimler:(plan&&plan.birimler)||[], multiPlatform:!!(plan&&plan.multiPlatform) };
      XE.belge.birimler.forEach(function(b,i){
        if(!b.item) return;
        if(!b.item.uid) b.item.uid=((b.item.link||'oge'))+'#'+i;
        parcaKur(b.item);
        // Faz 5/6: overlay'de bu link için parçalar/başlık-override varsa geri yükle.
        // Başlık override YALNIZ başlık taşıyan birime (b.h2!=null) uygulanır -> ikincil gönderilere
        // sahte başlık basılmaz ve plandaki numara/sezgi değeri ham title ile EZİLMEZ (Faz 5 gerilemesi).
        var ov=ovStore().byLink[ovKey(b.item.link)];
        if(ov){ if(ov.parcalar && ov.parcalar.length) b.item.parcalar=JSON.parse(JSON.stringify(ov.parcalar)); if(ov.h2!=null && b.h2!=null){ b.item.h2_override=ov.h2; b.h2=ov.h2; } if(ov.grup!=null){ b.item.group_override=ov.grup; } if(ov.h1over!=null){ b.item.h1_override=ov.h1over; if(b.h1!=null) b.h1=ov.h1over; } if(ov.h1ov){ b.item.h1_ov=ov.h1ov; b.h1ov=ov.h1ov; } if(ov.h2ov){ b.item.h2_ov=ov.h2ov; b.h2ov=ov.h2ov; } if(ov.h2sil){ b.item.h2_sil=true; b.h2=null; } }   // [9]: küme taşıma + [PLATFORM BAŞLIĞI METNİ] h1over + [BAŞLIK STİL OVERRIDE] h1ov/h2ov geri yükle + [BAŞLIK TEKLİ SİL] h2sil -> başlık satırı render edilmez (çıktıda h2_override='' zaten başlıksız)
      });
      XE._manuelEkle();   // #2: manuel blokları (kümeler arası eklenen) konumlarına enjekte et
      // [1]: DIŞ MOD tespiti — hiçbir öğe .index taşımıyorsa (Word Düzenle providedItems) havuz-tabanlı
      // snapshot işe yaramaz; snapshot belge item'larını tutar, restore ac({items}) ile replay eder.
      XE._externalMode = ((XE.belge.birimler||[]).length>0) && !(XE.belge.birimler||[]).some(function(b){ return b.item && b.item.index!=null; });
      XE._seritKur();
      if(opts.fresh){ XE._galeriModu=false; XE._tamBi=null; XE._tamLink=null; }   // taze açılış -> normal (düzenleme) modda başla (galeri/tam-ekran odağında takılı kalma)
      // GÖRÜNÜM DAĞITIMI: galeri modundaysa kart ızgarası, değilse normal editör. Şerit galeri modunda gizli.
      var _serit=document.getElementById('editor-serit'); if(_serit){ _serit.style.display = XE._galeriModu ? 'none' : ''; }
      var _gbtn=document.querySelector('#editorModal .ed-ik-galeri'); if(_gbtn){ if(XE._galeriModu){ _gbtn.classList.add('aktif'); } else { _gbtn.classList.remove('aktif'); } }
      if(XE._galeriModu && XE._galeriCiz){ XE._galeriCiz(); } else { XE._ciz(); }
      if(opts.fresh && m && !m.classList.contains('active') && XE._kapatGen!==_gen) m.classList.add('active');   // [TİTREME FİX] içerik hazır -> modalı TEK seferde göster (flaşsız). [HEMEN KAPAT] render sürerken ✕ (kapatGen==_gen) ise GERİ AÇMA
      // [ACILIS TEPE SABIT] Fresh acilista _ciz force-top'u (scrollTop=0) modal HENUZ display:none iken calisiyor ->
      // kalici preview-body scroller kapatmadan onceki offset'i (orn. 1500) koruyor, modal gorununce geri geliyordu.
      // Modal GORUNUR olduktan SONRA tepeye sabitle (hem senkron hem rAF ile reflow'a karsi). scrollIndex haric -> o _kaydir ile konumlanir.
      if(opts.fresh && opts.scrollIndex==null){ try{ var _acSb=true; try{ _acSb=(localStorage.getItem('x_scroll_acilis_sabit')!=='0'); }catch(_e){} if(_acSb){ var _pbF=document.querySelector('#editorModal .preview-body'); if(_pbF){ _pbF.scrollTop=0; requestAnimationFrame(function(){ try{ if(!XE.__raporKaydirildi){ var _p2=document.querySelector('#editorModal .preview-body'); if(_p2) _p2.scrollTop=0; } }catch(_r){} }); } } }catch(_f){} }
      if(opts.fresh){ XE._dirty=false; XE._geriSifirla(); }   // FIX-DIRTY + geçmiş: yalnız GERÇEK taze açılışta sıfırla (yeniden-plan/ekle/sil/geri-al DEĞİL)
      _geriBtnGuncelle();
      if(opts.scrollIndex!=null){ setTimeout(function(){ XE._kaydir(opts.scrollIndex); }, 120); setTimeout(function(){ XE._kaydir(opts.scrollIndex); }, 360); }   // layout/görsel otursun diye iki kez (anlık)
    } catch(e){ if(root) root.innerHTML='<div class="ed-bos" style="color:#e0245e">Editör yüklenemedi: '+esc(e&&e.message||e)+'</div>'; if(opts.fresh && m && !m.classList.contains('active') && XE._kapatGen!==_gen) m.classList.add('active'); }   // [TİTREME FİX] hata olsa da modalı göster (taze açılış) ki mesaj görünsün. [HEMEN KAPAT] ✕ ise GERİ AÇMA
    finally { try{ window.__xEdAcCalisiyor = false; }catch(e){} }
  };

  // ✕ ile kapat: SORMADAN kapat (kullanıcı isteği). Havuz "Kaydet" artık temizlemediği için çıkınca
  // hiçbir şey kaybolmaz (havuz + overlay panelde durur); kaydetmek isteyen "💾 Kaydet"i kullanır.
  XE.kapat = function(){
    /* [HEMEN KAPAT] Reload sonrası geri-yükleme sürerken ✕: (a) restore poll'u DURDUR (editör tekrar açılmasın),
       (b) o an uçuştaki XE.ac render'ı bu kapatmayı GÖRÜR (XE._kapatGen) -> sonunda active'i geri koymasın. */
    try{ if(window.__xEdRestoreIptalEt) window.__xEdRestoreIptalEt(); }catch(_){}
    try{ XE._kapatGen = XE._acGen||0; }catch(_){}
    try{ if(window.__xEdYukGizle) window.__xEdYukGizle(); }catch(_){}   /* gösterge varsa gizle (ayrı script -> window köprüsü) */
    try{ _rScrollKaydet(); }catch(_){}                 /* [RAPOR SCROLL HAFIZA] kapanmadan önce son konumu yaz (debounce beklemeden) */
    try{ XE.__scrollSonId=null; }catch(_){}            /* tekrar açınca kaydedilen konuma restore tetiklensin */
    try{ var _sm=document.getElementById('ed-scrmark'); if(_sm) _sm.remove(); }catch(_){}   /* "Burada kalmıştınız" işaretini kaldır */
    var m=document.getElementById('editorModal'); if(m){ if(!window.__xEdGecis) m.classList.remove('active'); m.classList.remove('ed-tek-oge'); } try{ document.documentElement.classList.remove('x-ed-tam'); }catch(_){}   /* [YENİ RAPOR FLASH FIX] __xEdGecis açıkken (yeniRaporVeEditor geçişi) modal'ı GİZLEME -> Raporlarım bir an görünmesin */   /* [KLAVYE FIX] editor X ile kapatilinca x-ed-tam ASILI KALMASIN (yoksa sonra panel/sayfa input'una odaklaninca backdrop paneli opak orter = regresyon) */ XE._tamBi=null; XE._tamLink=null; XE._dirty=false; try{ if(window.xBosAktifRaporuKapat) window.xBosAktifRaporuKapat(); }catch(_){}   /* [BOŞ RAPOR DEAKTİF] editör ✕ -> aktif rapor boşsa (havuz+kayıt boş) "● Açık" kalkar (kayıt listede kalır) */ };
  // D3: editör "💾 Kaydet" -> panel snapshot rutinini (havuz+overlay) çağırır; indirmez. Başarıda kapatır.
  XE.kaydet = async function(){
    try{
      // Faz 2: oto-kayıt AÇIKsa editör "Kaydet" = anında flush (ad sorMA, havuz temizleME, kapatMA).
      var _otoAcik = (typeof window.xOtoKayitAcik==='function') ? window.xOtoKayitAcik()
                   : (function(){ try{ return localStorage.getItem('x_oto_kayit')!=='0'; }catch(e){ return true; } })();
      if(_otoAcik){
        XE._dirty=false;
        if(typeof window.xOtoKayitFlush==='function'){ await window.xOtoKayitFlush(); }
        else if(typeof window.xOtoKayitYap==='function'){ await window.xOtoKayitYap(); }
        if(window.showToast) window.showToast('Kaydedildi (otomatik).','success');
        return true;
      }
      // --- Eski model (oto-kayıt KAPALI): ad sor -> snapshot -> havuz sıfırla -> kapat ---
      if(typeof window.xSnapshotReport!=='function'){ if(window.showToast) window.showToast('Kaydetme kullanılamıyor.','danger'); return false; }
      var def = (window.__openReportName && String(window.__openReportName).trim()) ? window.__openReportName
              : ((typeof window.xTarihSaatDamgasi==='function') ? window.xTarihSaatDamgasi() : 'Rapor');
      var name = (typeof window.xPrompt==='function')
               ? await window.xPrompt('Rapor için bir ad girin:', def, { title:'💾 Kaydet', okText:'Kaydet' })
               : def;
      if(name===null) return false;                  // iptal
      name=(String(name||'').trim())||def;
      var ok = await window.xSnapshotReport(name);
      if(ok){ XE._dirty=false; XE.kapat(); if(window.showToast) window.showToast('Kaydedildi: '+name+' (havuz sıfırlandı)','success'); }   // [Kaydet = COMMIT] havuz sıfırlandı → editör kapanır
      return ok;
    }catch(e){ if(window.showToast) window.showToast('Kaydedilemedi: '+(e&&e.message||e),'danger'); return false; }
  };

  XE._seritKur = function(){
    var host=document.getElementById('editor-serit'); if(!host) return;
    // [ŞERİT ODAK KORU] Format toggle/butona (B/I/U/S = checkbox, hizalama ed-hb, dropdown toggle) tıklayınca
    // contenteditable İMLECİ KAÇMASIN: mousedown'da odak çalmayı engelle -> click yine çalışır (ayar uygulanır),
    // imleç metinde kalır, kullanıcı orada devam eder. Odak GEREKEN kontroller (Font/Stil select, Boyut/Renk
    // input, boyut combo girişi, açık liste) HARİÇ -> onlar normal odak alır. Bir kez (delege, host innerHTML yenilense de kalır).
    if (!host.__xOdakKoru) { host.__xOdakKoru = 1; host.addEventListener('mousedown', function(e){
      try { var t=e.target; if (t && t.closest && t.closest('select, input[type="number"], input[type="text"], input[type="color"], .ed-szc-inp, .ed-szc-pop, .xcs-list')) return; e.preventDefault(); } catch(_){}
    }); }
    // [sekmeler GİZLİ] Stil sekmeleri (Platform Adı/İçerik Başlığı/Link/Metin) kaldırıldı; şerit artık
    // editörde TIKLANAN öğeye göre otomatik ilgili grubun kontrollerini gösterir (_seritSekme:
    // platform->b1, başlık->b, metin->m, link->l). "Link üstte" aşağıya, kontrollerin yanına ikon-toggle
    // olarak taşındı (_panelCiz). Etiketsiz sade.
    host.innerHTML='<div class="ed-panel" id="ed-panel"></div>';
    if(!XE._aktifGrup) XE._aktifGrup='b';
    XE._panelCiz(XE._aktifGrup);
  };
  // Düzenlenen ögeye göre şerit otomatik geçsin (platform->b1, başlık->b, metin->m, link->l). Sekme YOK.
  XE._seritSekme = function(key){ XE._seritSekmeCtx(key, null); };
  // [BAĞLAM] Şeridi değiştir + "hangi öğe" bağlamını güncelle (Font solundaki gösterge/başlık-türü menüsü için).
  // ctx: {kind:'h2'|'plat'|'metin'|'link', bi:<birim indeksi>}. Grup aynı olsa bile bağlam (ör. farklı başlık)
  // değişebilir -> paneli yine çiz (hafif; yalnız şerit DOM'u, editör gövdesi/odağı etkilenmez).
  XE._seritSekmeCtx = function(key, ctx){
    XE._aktifBaglam = ctx || null;
    XE._aktifGrup = key; XE._panelCiz(key);
  };
  // [BAŞLIK OVERRIDE] Bir başlığa (rol: 'h1'=platform / 'h2'=içerik) tekil biçim uygula. prop: font/size/
  // color/bold/italic/underline/align/word. val boş -> o özelliğin override'ı kalkar; nesne boşalırsa override
  // tümden silinir (rol varsayılanına döner). Canlı önizleme YERİNDE yapılır (full _ciz YOK -> popover kararlı).
  XE._hOvSec = function(bi, rol, prop, val){
    if(!hOvAcik()) return;   // bayrak kapalı -> override YAZMA (snapshot'a sızmasın; airtight geri alma)
    var b=XE.belge.birimler[bi]; if(!b||!b.item) return;
    XE._pushUndo();
    var ik=(rol==='h1')?'h1_ov':'h2_ov', bk=(rol==='h1')?'h1ov':'h2ov';
    var ov=b.item[ik]?JSON.parse(JSON.stringify(b.item[ik])):{};
    if(val==null || val===''){ delete ov[prop]; } else { ov[prop]=val; }
    var bos=true,k; for(k in ov){ if(ov.hasOwnProperty(k)){ bos=false; break; } }
    if(bos){ try{ delete b.item[ik]; }catch(e){ b.item[ik]=null; } b[bk]=null; } else { b.item[ik]=ov; b[bk]=ov; }
    XE._ovSet(bi); XE._dirty=true;
    _hBaslikStilYansit(bi, rol);   // başlık öğesinin stilini yerinde güncelle (word hariç görünür)
  };
  // Bir başlığın TÜM override'ını temizle (rol varsayılanına dön).
  XE._hOvSifirla = function(bi, rol){
    if(!hOvAcik()) return;
    var b=XE.belge.birimler[bi]; if(!b||!b.item) return;
    XE._pushUndo();
    try{ delete b.item[rol==='h1'?'h1_ov':'h2_ov']; }catch(e){ b.item[rol==='h1'?'h1_ov':'h2_ov']=null; }
    b[rol==='h1'?'h1ov':'h2ov']=null;
    XE._ovSet(bi); XE._dirty=true; _hBaslikStilYansit(bi, rol);
  };
  // Başlık öğesinin inline stilini efektif (rol varsayılanı + override) değere set et (canlı önizleme).
  function _hBaslikStilYansit(bi, rol){
    var b=XE.belge.birimler[bi]; if(!b) return; var o=stilOku();
    var sel=(rol==='h1')?'.ed-plat[data-i="'+bi+'"]':'.ed-h2[data-i="'+bi+'"]';
    var el=document.querySelector('#editor-root '+sel); if(!el) return;
    el.setAttribute('style', stilCssOv(o, (rol==='h1'?'b1':'b'), (rol==='h1'?b.h1ov:b.h2ov)));
    if(rol==='h2'){ var sar=el.closest('.ed-h2-sar'); if(sar){ var al=((b.h2ov&&b.h2ov.align)||o.b_align); sar.style.justifyContent=({left:'flex-start',center:'center',right:'flex-end',both:'flex-start'}[al]||'flex-start'); } }
  }
  XE._panelCiz = function(key){
    var g=null,i; for(i=0;i<GRUPLAR.length;i++){ if(GRUPLAR[i].key===key){ g=GRUPLAR[i]; break; } }
    var panel=document.getElementById('ed-panel'); if(!g||!panel) return;
    var ids=g.ids;
    function val(id){ var e=document.getElementById(id); return e?(e.type==='checkbox'?e.checked:e.value):''; }
    function nhex(c){ c=(c||'').trim(); return /^#[0-9a-fA-F]{6}$/.test(c)?c:'#000000'; }
    // [#2 ŞERİT SENKRONU] Başlık odaklıysa kontrollerin GÖSTERİM değeri = o başlığın EFEKTİF stili (genel +
    // o başlığa özel sağ-tık override'ı). Düzenleme YİNE GENEL'e yazar (o türdeki tüm başlıklar; override'lar
    // korunur) -> hval YALNIZ gösterim. Metin/Link'te (başlık değil) genel değere düşer.
    var _ctxB=XE._aktifBaglam||{};
    var _hBi=((_ctxB.kind==='h2'||_ctxB.kind==='plat') && _ctxB.bi!=null && XE.belge.birimler[_ctxB.bi]) ? _ctxB.bi : null;
    var _hRol=(_ctxB.kind==='plat')?'h1':'h2';
    function hval(prop, id){ if(_hBi!=null){ try{ return _rtEff(_hBi,_hRol,prop); }catch(e){} } return val(id); }
    var fontOpts=(document.getElementById('b_font')||{}).innerHTML||'';
    var h='';
    // [BAĞLAM] Font'un solunda "şu an hangi öğe düzenleniyor" göstergesi (okunur etiket; tür seçtirmez).
    // Tekil (o başlığa özel) biçim için başlığa SAĞ TIKLANIR -> _hOvPanel.
    var _ctx=XE._aktifBaglam||{};
    var _ctxAd=(_ctx.kind==='plat')?'Platform Adı':(_ctx.kind==='metin')?'Metin':(_ctx.kind==='link')?'Link':(_ctx.kind==='h2')?'Başlık':grupAd(key);
    // [ŞERİT GRUPLARI] Word gibi: Bağlam (ctx) ayrı; sonra Yazı Tipi | Paragraf | Başlık | Belge grupları ayraçlı (.ed-grp).
    var _gBaglam='<span class="ed-ctx" title="Şu an düzenlenen öğenin genel ayarları. Tek bir başlığı ayrı biçimlemek için başlığa sağ tıkla.">'+esc(_ctxAd)+'</span>';
    // --- Yazı Tipi: Font + Boyut + Renk + B/I/U ---
    var _gYazi='';
    _gYazi+='<label>Font <select data-t="'+ids.font+'">'+fontOpts+'</select></label>';
    _gYazi+='<label>Boyut <span class="ed-szc"><input type="number" class="ed-szc-inp" data-t="'+ids.size+'" min="6" max="48" value="'+esc(hval('size',ids.size))+'" style="width:52px"><button type="button" class="ed-szc-dd" tabindex="-1" aria-label="Boyut listesi">▾</button></span></label>';
    _gYazi+='<label>Renk <input type="color" data-t="'+ids.color+'" value="'+nhex(hval('color',ids.color))+'"></label>';
    _gYazi+='<span class="ed-biu">';
    _gYazi+='<label class="ed-tgl ed-tgl-b" title="Kalın"><input type="checkbox" data-t="'+ids.bold+'" '+(hval('bold',ids.bold)?'checked':'')+'><span>B</span></label>';
    _gYazi+='<label class="ed-tgl ed-tgl-i" title="Eğik"><input type="checkbox" data-t="'+ids.italic+'" '+(hval('italic',ids.italic)?'checked':'')+'><span>I</span></label>';
    _gYazi+='<label class="ed-tgl ed-tgl-u" title="Altı çizili"><input type="checkbox" data-t="'+ids.underline+'" '+(hval('underline',ids.underline)?'checked':'')+'><span>U</span></label>';
    _gYazi+='<label class="ed-tgl ed-tgl-s" title="Üstü çizili"><input type="checkbox" data-t="'+ids.strike+'" '+(hval('strike',ids.strike)?'checked':'')+'><span>S</span></label>';
    _gYazi+='</span>';
    // --- Paragraf: hizalama + (metin: satır aralığı) + (başlık: numaralandırma) ---
    var _hv=hval('align',ids.align)||'left';
    var _gPar='<span class="ed-hiza">';
    _gPar+='<button class="ed-hb'+(_hv==='left'?' aktif':'')+'" data-a="'+ids.align+'" data-v="left" title="Sola"><svg viewBox="0 0 16 16" width="14" height="14"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M2 4h12"/><path d="M2 8h8"/><path d="M2 12h10"/></g></svg></button>';
    _gPar+='<button class="ed-hb'+(_hv==='center'?' aktif':'')+'" data-a="'+ids.align+'" data-v="center" title="Ortaya"><svg viewBox="0 0 16 16" width="14" height="14"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M2 4h12"/><path d="M4 8h8"/><path d="M3 12h10"/></g></svg></button>';
    _gPar+='<button class="ed-hb'+(_hv==='right'?' aktif':'')+'" data-a="'+ids.align+'" data-v="right" title="Sağa"><svg viewBox="0 0 16 16" width="14" height="14"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M2 4h12"/><path d="M6 8h8"/><path d="M4 12h10"/></g></svg></button>';
    _gPar+='<button class="ed-hb'+(_hv==='both'?' aktif':'')+'" data-a="'+ids.align+'" data-v="both" title="İki yana"><svg viewBox="0 0 16 16" width="14" height="14"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M2 4h12"/><path d="M2 8h12"/><path d="M2 12h12"/></g></svg></button>';
    _gPar+='</span>';
    // [SATIR ARALIĞI] Şeritten KALDIRILDI -> Paylaş popup "Word çıktı ayarları" (gizli #m_line/#m_space_*; yalnız Word çıktısı, editör görünümünü etkilemez).
    if(ids.numbered) _gPar+='<label class="ed-tgl ed-tgl-num" title="Otomatik numaralandır (1. 2. 3.)"><input type="checkbox" data-t="'+ids.numbered+'" '+(val(ids.numbered)?'checked':'')+'><svg viewBox="0 0 16 16" width="15" height="15"><g stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M6.5 4h8"/><path d="M6.5 8.5h8"/><path d="M6.5 13h8"/></g><g fill="currentColor" font-size="4.6" font-family="sans-serif"><text x="0.5" y="5.6">1</text><text x="0.5" y="10.1">2</text><text x="0.5" y="14.6">3</text></g></svg></label>';
    // --- Başlık: (içerik başlığı: Alt boşluk) + Stil(düzey) + Başlıksız ---
    var _gBaslik='';
    // [ALT BOŞLUK] Şeritten KALDIRILDI -> Paylaş popup "Word çıktı ayarları" (gizli #b_after; yalnız Word çıktısı).
    if(ids.wordstyle) _gBaslik+='<label title="Word başlık düzeyi (bu türdeki tüm başlıklar). Tek başlık için başlığa sağ tıkla.">Stil <select data-t="'+ids.wordstyle+'"><option value="Heading1">Başlık 1</option><option value="Heading2">Başlık 2</option><option value="Heading3">Başlık 3</option><option value="Heading4">Başlık 4</option><option value="Normal">Normal</option></select></label>';
    if(ids.basliksiz) _gBaslik+='<label class="ed-tgl ed-tgl-metinli" title="İşaretliyse bu grubun içerik başlığı Word çıktısında basılmaz."><input type="checkbox" data-t="'+ids.basliksiz+'" '+(val(ids.basliksiz)?'checked':'')+'><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2.5 4.5h7"/><path d="M2.5 8h5"/><path d="M12.8 3.3l-9.5 9.5"/></svg><span>Başlıksız</span></label>';
    // --- Belge (çıktı): Link üstte + Sayfa no ---
    var _gBelge='';
    _gBelge+='<label class="ed-tgl ed-tgl-metinli" title="Link üstte: link görselin ÜSTÜNDE (kapalı: görsel üstte, link altta)"><input type="checkbox" id="ed-link-ust" '+(linkUstteFlag()?'checked':'')+'><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 3.6h11" stroke-linecap="round"/><rect x="2.5" y="6.2" width="11" height="7" rx="1.3"/></svg><span>Link üstte</span></label>';
    // [SAYFA NO] Şeritten KALDIRILDI -> Paylaş popup "Word çıktı ayarları" (gizli #pn_*; yalnız Word çıktısı).
    function _grp(inner){ return inner ? ('<span class="ed-grp">'+inner+'</span>') : ''; }
    h += _gBaglam + _grp(_gYazi) + _grp(_gPar) + _grp(_gBaslik) + (key==='l' ? _grp(_gBelge) : '');   // [LINK ÜSTTE] yalnız LİNK bağlamında (bir link input'una tıklayınca key='l') göster; işlev aynı (global)
    // [SADECE-LINK RAPORU] Yapı tek-bölüm + tüm parçalar link ise şeride (Başlıksız yanında) "Linkleri kopyala".
    // Yalnız bu yapıda basılır (yoksa hiç gelmez); _ciz canlı-gizler (yapı bozulunca). [[profil-sadece-link-raporu]]
    try{ if(typeof xLinkRaporMu==='function' && xLinkRaporMu()){ h += '<button type="button" id="ed-linkleri-kopyala" class="ed-serit-linkkopya" onclick="window.xLinkleriKopyala&&window.xLinkleriKopyala()" title="Rapordaki tüm linkleri kopyala — her satırda bir link, aralarında boş satır"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 9.4a2.3 2.3 0 0 0 3.3 0l1.8-1.8a2.3 2.3 0 1 0-3.3-3.3l-.5.5"/><path d="M9.4 6.6a2.3 2.3 0 0 0-3.3 0L4.3 8.4a2.3 2.3 0 1 0 3.3 3.3l.5-.5"/></svg><span>Linkleri kopyala</span></button>'; } }catch(e){}
    panel.innerHTML=h;
    var fs=panel.querySelector('select[data-t="'+ids.font+'"]'); if(fs) fs.value=hval('font',ids.font);
    if(ids.wordstyle){ var ws=panel.querySelector('select[data-t="'+ids.wordstyle+'"]'); if(ws){ var _wv=hval('word',ids.wordstyle); ws.value=WORD_GECERLI_ED[_wv]?_wv:(key==='b1'?'Heading1':'Heading2'); } }   // başlık odaklıysa efektif düzey; değilse genel
    panel.querySelectorAll('[data-t]').forEach(function(ctrl){
      var ev=(ctrl.tagName==='SELECT'||ctrl.type==='checkbox')?'change':'input';   // [RENK ANLIK] color da 'input' -> seçerken uygulanır
      // [4]: stil kontrolüne ODAKLANINCA ön-anlık al, değişince TEK adım işle (sayı girişinde her tuşta
      // yığını taşırma). Eski çift 'input' bağlaması (number) KALDIRILDI (ev zaten 'input').
      ctrl.addEventListener('focus', function(){ XE._alanOdak(); });
      ctrl.addEventListener(ev, function(){ XE._stilUygula(ctrl); });
    });
    // Hizalama ikon butonları (Word gibi): tıklanınca ilgili hiza girdisini set eder + canlı yansıtır.
    panel.querySelectorAll('.ed-hb').forEach(function(btn){
      btn.addEventListener('click', function(){ XE._hizaSec(btn.getAttribute('data-a'), btn.getAttribute('data-v')); });
    });
    // "Link üstte" ikon-toggle (global): değişince tüm kartlarda link konumunu uygular.
    var _lu=panel.querySelector('#ed-link-ust');
    if(_lu){
      var _luLbl=_lu.closest('label')||_lu;
      _luLbl.addEventListener('mousedown', function(){ try{ var _pb=document.querySelector('#editorModal .preview-body'); XE.__luScroll=_pb?_pb.scrollTop:null; }catch(e){ XE.__luScroll=null; } }, true);   // [SCROLL FIX] odak-öncesi scroll'u yakala (mousedown, odak-kaydırmasından önce)
      _lu.addEventListener('change', function(){ linkUstteSet(_lu.checked); XE._linkUstteUygula(_lu.checked); });
    }
    // [SAYFA NO + SATIR ARALIĞI] Şerit bağlamaları KALDIRILDI -> kontroller Paylaş popup "Word çıktı ayarları"na taşındı (xPaylasWordAyarKur/Doldur).
  };
  // [SATIR ARALIĞI] Menüden satır aralığı/paragraf boşluğu uygula (gizli backing input + kaydet + per-rapor). Panel tazelenir (etiket/tik).
  XE._satirAralikUygula = function(prop, v){
    XE._pushUndo();
    if(prop==='line'){ var el=document.getElementById('m_line'); if(el) el.value=v; }
    else { var id=(prop==='before')?'m_space_before':'m_space_after'; var el2=document.getElementById(id); if(el2) el2.checked=!el2.checked; }
    if(typeof window.xSaveStyles==='function'){ try{ window.xSaveStyles(); }catch(_){} }
    try{ window.__xPoolDirty=true; }catch(_){}
    XE._dirty=true;
    XE._panelCiz(XE._aktifGrup);   // etiket + ✓ tazele (menü kapanır — Word gibi)
  };
  XE._hizaSec = function(inputId, v){
    XE._pushUndo();
    var el=document.getElementById(inputId); if(el){ el.value=v; }
    if(typeof window.xSaveStyles==='function') try{ window.xSaveStyles(); }catch(e){}
    var grp=document.querySelector('.ed-hiza'); if(grp){ grp.querySelectorAll('.ed-hb').forEach(function(b){ b.classList.toggle('aktif', b.getAttribute('data-v')===v); }); }
    XE._dirty=true;   // [4]: biçim değişikliği de kirletir -> kapanışta sorulur
    var _d=document.documentElement; if(_d.classList.contains('x-mobile')&&_d.classList.contains('x-dik')){ XE._stilCanliYansit(); } else { canliCiz(); }   // dik-mobil: inline hiza (odak/klavye kalır)
  };
  // Yapısal stiller (numara/başlıksız/başlık-türü) h2'yi PLAN anında belirler -> canlı yansısın diye
  // YENİDEN PLANLA; CSS stilleri (font/renk/hiza) hızlı _ciz yolunda kalır.
  var STRUKT_STIL = { b_numbered:1, b_basliksiz:1 };
  XE._stilUygula = function(ctrl){
    var id=ctrl.getAttribute('data-t'); var tgt=document.getElementById(id); if(!tgt) return;
    XE._alanGiris();   // [4]: odakta alınan ön-anlığı TEK sefer işle (her tuşta yığını taşırma)
    if(tgt.type==='checkbox') tgt.checked=ctrl.checked; else tgt.value=ctrl.value;
    if(typeof window.xSaveStyles==='function') try { window.xSaveStyles(); } catch(e){}
    XE._dirty=true;   // [4]: stil/yapısal (font/renk/Başlıksız/Numara) değişikliği de kirletir
    try{ window.__xPoolDirty=true; }catch(e){}   // [STANDART STİL] stil değişimi oto-kayıtı tetikler -> raporun editorStyle'ına yazılır (per-rapor)
    if(STRUKT_STIL[id]){ XE._yenidenPlanla(); }
    else { var _d=document.documentElement; if(_d.classList.contains('x-mobile')&&_d.classList.contains('x-dik')){ XE._stilCanliYansit(); } else { canliCiz(); } }   // dik-mobil: inline (odak/klavye kalır); masaüstü: tam _ciz
  };
  // Mevcut belge öğeleriyle planı yeniden kur (havuzu YENİDEN ÇEKMEZ; parçalar/override overlay'den korunur).
  XE._yenidenPlanla = function(){ try { XE.ac({ items: XE.toItems() }); } catch(e){} };
  // [CANLI STİL YANSIT] Biçim (font/boyut/renk/B/I/U/hiza) değişince TAM _ciz (editor-root'u root.innerHTML ile
  // YENİDEN KURAR -> odaklı contenteditable düğüm ÖLÜR -> blur -> iOS'ta klavye kapanır; debounce'lı yeniden-focus
  // da gesture dışı olduğundan klavyeyi geri AÇMAZ) YERİNE canlı elemanların inline stilini YERİNDE güncelle
  // (düğüm değişmez -> odak + KLAVYE kalır). _ciz ile AYNI üreticiler (stilCss/stilCssOv) -> görünüm birebir.
  XE._stilCanliYansit = function(){
    var root=document.getElementById('editor-root'); if(!root) return;
    var o=stilOku(), cm=stilCss(o,'m'), cl=stilCss(o,'l'), B=XE.belge.birimler||[];
    root.querySelectorAll('.ed-plat').forEach(function(el){ var b=B[+el.getAttribute('data-i')]||{}; el.setAttribute('style', stilCssOv(o,'b1',b.h1ov)); });
    root.querySelectorAll('.ed-h2').forEach(function(el){ var b=B[+el.getAttribute('data-i')]||{}; el.setAttribute('style', stilCssOv(o,'b',b.h2ov)); var sar=el.closest('.ed-h2-sar'); if(sar){ var al=((hOvAcik()&&b.h2ov&&b.h2ov.align)||o.b_align); sar.style.justifyContent=({left:'flex-start',center:'center',right:'flex-end',both:'flex-start'}[al]||'flex-start'); } });
    root.querySelectorAll('.ed-metin').forEach(function(el){ el.setAttribute('style', cm); });
    root.querySelectorAll('.ed-link-edit').forEach(function(el){ el.setAttribute('style', cl); });
  };
  // #4: Bir parçanın TÜRÜNÜ değiştir (Metin <-> Link; veya "Başlık yap").
  XE._turDegistir = function(i, pk, tur){
    var b=XE.belge.birimler[i]; if(!b||!b.item||!b.item.parcalar) return;
    var p=b.item.parcalar[pk]; if(!p) return;
    XE._pushUndo();
    var metin=(p.tur==='metin') ? (p.metin||'') : (p.tur==='link') ? ((p.url!=null&&p.url!=='')?p.url:(b.item.link||'')) : '';
    if(tur==='metin'){ b.item.parcalar[pk]={tur:'metin', id:yeniId(), metin:metin}; XE._ovSet(i); XE._ciz(); }
    else if(tur==='link'){ b.item.parcalar[pk]={tur:'link', url:metin}; XE._ovSet(i); XE._ciz(); }
    else if(tur==='baslik'){
      var _byOn=false; try{ _byOn=(localStorage.getItem('x_baslik_yap')==='1'); }catch(e){}
      if(!_byOn) return;   // [BAŞLIK YALNIZ BÖLÜM BAŞINDA] içerik metni başlık yapılamaz
      b.item.h2_override=metin; b.item.parcalar.splice(pk,1); b.h2=metin;
      // Öğe bir kümenin ORTASINDAYSA (b.h2 yoktu) başlık görünmez -> KENDİ kümesine al.
      if(b.grup!=null){ b.item.group_override='mc-'+(b.item.uid||Date.now())+'-'+Math.floor(Math.random()*1e6); }
      XE._ovSet(i); XE._yenidenPlanla();   // group değişebilir -> yeniden planla
    }
  };
  // #2: Öğeyi farklı kümeye taşı (group_override ile). grupKey: mevcut küme anahtarı, '' (kendi), '__yeni'.
  XE._kumeTasi = function(i, grupKey){
    var b=XE.belge.birimler[i]; if(!b||!b.item) return;
    // [6] no-op: mevcut küme anahtarıyla aynı hedef seçildiyse (özel komut değilse) atla.
    if(grupKey!=='__yeni' && (grupKey||'').indexOf('__solo:')!==0 && (b.item.group_override||'')===(grupKey||'')){ return; }
    XE._pushUndo();
    if(grupKey==='__yeni'){ b.item.group_override='mc-'+(b.item.uid||Date.now())+'-'+Math.floor(Math.random()*1e6);
      b.item.h2_override=''; b.h2='';   // [AYIR -> BOŞ BAŞLIK] ayrılan bölüm hesap adını KOPYALAMASIN; boş başlasın, kullanıcı adlandırsın
    }
    else if(grupKey && grupKey.indexOf('__solo:')===0){
      // C3: tek-başına bir bölümle BİRLEŞTİR — hedef ile taşınan öğeye ORTAK bir küme anahtarı ver.
      var tuid=grupKey.slice(7), tgt=null, ti=-1, B=XE.belge.birimler||[];
      for(var j=0;j<B.length;j++){ if(B[j].item && B[j].item.uid===tuid){ tgt=B[j]; ti=j; break; } }
      if(!tgt) return;
      var shared = (tgt.item.group_override && String(tgt.item.group_override)) || ('mc-'+(tgt.item.uid||Date.now())+'-'+Math.floor(Math.random()*1e6));
      tgt.item.group_override = shared; b.item.group_override = shared;
      // [10]: "B'yi T'ye taşı" -> T'nin başlığı kalsın. Küme başlığı ordered[0].h2_override'dan türer ve
      // ordered[0] havuz-sırası-ilk öğedir (T olmayabilir). İKİSİNE de T'nin başlığını yazarak hangisi
      // ilk olursa olsun T'nin başlığı görünür; diğeri zaten ikincil olduğu için başlık basmaz.
      var _tbaslik = (tgt.item.h2_override!=null && String(tgt.item.h2_override).trim()!=='') ? String(tgt.item.h2_override)
                   : (tgt.h2!=null && String(tgt.h2).trim()!=='') ? String(tgt.h2)
                   : (String(tgt.item.title||'').trim());
      if(_tbaslik){ tgt.item.h2_override=_tbaslik; b.item.h2_override=_tbaslik; }
      XE._ovSet(ti);   // hedef biriminin overlay'i de ortak anahtar + başlıkla güncellensin
    }
    else { b.item.group_override = grupKey || ''; }
    XE._ovSet(i); XE._yenidenPlanla();
  };

  // #2: MANUEL bloklar (havuza bağlı OLMAYAN, kümeler arası eklenen içerik) panel-global listede yaşar.
  function manuelStore(){ window.__xManualClusters = window.__xManualClusters || []; return window.__xManualClusters; }
  function yeniManId(){ return 'man'+Date.now()+'x'+(_manSeq++)+'x'+Math.floor(Math.random()*1e6); }
  // belge.birimler kurulduktan SONRA manuel blokları afterUid konumlarına yerleştir (kendi kümeleri).
  XE._manuelEkle = function(){
    var mc=manuelStore(); if(!mc.length) return;
    var B=XE.belge.birimler;
    mc.forEach(function(entry){
      var it=entry.item;
      // Manuel bölümde başlık alanı HEP görünür (boşken de düzenlenebilir); boşsa Word'e basılmaz.
      var birim={ h1:(it.h1_override!=null ? String(it.h1_override) : null), h2:String(it.h2_override!=null ? it.h2_override : ''),   // [MANUEL h1] h1_override -> ed-plat ana başlık (ör. link-raporu hesap başlığı)
                  item:it, link:'', son:true, manual:true, grup:'m-'+it.uid, grupBaslik:(it.h2_override||'') };
      var pos=B.length;
      if(entry.afterUid===''){ pos=0; }
      else { for(var i=0;i<B.length;i++){ if(B[i].item && B[i].item.uid===entry.afterUid){ pos=i+1; break; } } }
      B.splice(pos, 0, birim);
    });
  };
  // Yeni bölüm (manuel) — ŞABLONLU gelir: başlık + metin + link slotları (boş). Doldurulmayan
  // slotlar indirilen Word'de BASILMAZ (hizalama ona göre akar). İstenirse + ile parça eklenir.
  // B1 (havuz birlesmesi): "+" artik GERCEK sunucu havuzu ogesi tohumlar (sentetik xmanual:// link).
  // Boylece havuz bosken editorden eklenince havuz OLUSUR; eklenti/Baslat ayni havuza biner; Kaydet'e
  // kadar her sey havuzda birikir. Zengin iskelet (baslik+metin+link) overlay'de sentetik anahtarla yasar.
  XE._bolumEkle = async function(afterUid){
    XE._pushUndo();
    if(!unifyOn()){ return XE._bolumEkleLegacy(afterUid); }
    var uid=yeniManId(), link='xmanual://'+uid;
    // [GÖRSEL-SIRA normalizasyonu — commit sonrası] Havuz sırası, editörün gösterdiği GRUPLU GÖRSEL
    // sıradan AYRI olabilir: iç içe eklenen çok-hesaplı havuzda (örn. havuz [A1,B1,A2] -> editör görsel
    // [A1,A2,B1]) "+" ile A1-A2 arasına eklemek, manueli A1'in HAM havuz-konumuna (B1'den önce) sokup
    // A2'yi alta düşürüyordu. Çözüm: eklemeden ÖNCE havuzu GÖRSEL sıraya diz, sonra tıklanan öğenin
    // GÖRSEL konumunun ardına ekle. Bayrak (geri alınabilir): localStorage x_bolum_gorsel_sira='0' ->
    // eski ham-indeks davranışı.
    var _gorselSiraAcik=true; try{ _gorselSiraAcik=(localStorage.getItem('x_bolum_gorsel_sira')!=='0'); }catch(e){}
    var B=XE.belge.birimler||[];
    var afterIndex=null, _gorselKullan=false;
    if(_gorselSiraAcik){
      var poolB=[]; for(var i=0;i<B.length;i++){ if(B[i].item && B[i].item.index!=null) poolB.push(B[i]); }
      var yeniSira=poolB.map(function(b){ return b.item.index-1; });   // GÖRSEL sıradaki 0-tabanlı havuz konumları
      var _perm=(yeniSira.length>0), _srt=yeniSira.slice().sort(function(a,b){ return a-b; });   // tam permütasyon mu? (reorder bunu şart koşar)
      for(var s=0;s<_srt.length && _perm;s++){ if(_srt[s]!==s) _perm=false; }
      if(_perm){
        var afterPos=-1;
        if(afterUid){ for(var j=0;j<poolB.length;j++){ if(poolB[j].item.uid===afterUid){ afterPos=j; break; } } }
        if(afterUid==='' || afterPos>=0){
          var _farkli=false; for(var k=0;k<yeniSira.length;k++){ if(yeniSira[k]!==k){ _farkli=true; break; } }
          if(_farkli){ try{ await fetch('/api/manual/reorder', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({order:yeniSira})}); }catch(e){} }
          afterIndex=(afterUid==='')?0:(afterPos+1);   // normalize sonrası havuz=görsel sıra -> görsel konumun ardı
          _gorselKullan=true;
        }
      }
    }
    if(!_gorselKullan){   // eski yol: afterUid biriminin HAM havuz pozisyonu (1-tabanli) / en üst / bulunamazsa sona
      if(afterUid){ for(var i2=0;i2<B.length;i2++){ if(B[i2].item && B[i2].item.uid===afterUid && B[i2].item.index!=null){ afterIndex=B[i2].item.index; break; } } }
      else if(afterUid==='') afterIndex=0;
    }
    // Overlay'e ŞABLON tohumu -> "+" hemen GÖRSEL+başlık+metin+link iskeleti doğursun ve havuz yeniden-fetch'inde yaşasın.
    // [GÖRSEL OTONOM] Yeni bölüme boş {tur:'gorsel'} slotu da tohumlanır -> görsel ekleme kutusu (.ed-img-pano) otomatik
    // çıkar (kullanıcı isteği; _panoBekle YOK -> odak çalınmaz, link/metin önce yazılabilir). Bayrak x_yeni_bolum_gorsel='0'
    // -> eski davranış (görsel slotu yok). [Link üstte] açıksa link kutusu metnin ÜSTÜNDE tohumlanır; kapalıysa metin üstte.
    var _gorselSeed=true; try{ _gorselSeed=(localStorage.getItem('x_yeni_bolum_gorsel')!=='0'); }catch(e){}
    var _luSeed = linkUstteFlag()
      ? [{tur:'link', url:''},{tur:'metin', id:yeniId(), metin:''}]
      : [{tur:'metin', id:yeniId(), metin:''},{tur:'link', url:''}];
    if(_gorselSeed){ _luSeed.unshift({tur:'gorsel'}); }   // görsel en üstte (ekran görüntüsü tipik olarak başta)
    try{ ovStore().byLink[ovKey(link)] = { parcalar:_luSeed, h2:'', grup:null }; }catch(e){}
    var body={ title:'', link:link, local:true };
    if(afterIndex!=null) body.after_index=afterIndex;       // GÖRSEL konumun ardına (normalize edildi) ya da eski ham-indeks
    XE._dirty=true;
    _busy=true;   // [5] uçuştayken geri/ileri reddedilsin
    try{
      try{ await fetch('/api/manual/add', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}); }catch(e){}
      await XE.ac({});   // havuzdan yeniden kur -> yeni öğe gerçek .index + görsel-enjeksiyon yolu
    } finally { _busy=false; }
    return link;   // [G FIX] yeni bölümün linkini döndür -> tam ekran ekleme sonrası yeni bölüme odaklanabilsin
  };
  XE._bolumEkleLegacy = function(afterUid){
    var it={ manual:true, uid:yeniManId(), link:'', h2_override:'', parcalar:(linkUstteFlag() ? [ {tur:'link', url:''}, {tur:'metin', id:yeniId(), metin:''} ] : [ {tur:'metin', id:yeniId(), metin:''}, {tur:'link', url:''} ]) };
    manuelStore().push({ afterUid: afterUid||'', item: it });
    XE._dirty=true;
    XE._yenidenPlanla();
  };
  // [BÖLÜM SIRALA] Kartı görsel sırada hedefBi konumuna taşı -> havuzu yeni görsel sıraya diz (/api/manual/
  // reorder) -> yeniden planla. Böylece editör sırası = havuz sırası (eşleşme). hedefBi 0-tabanlı birim indeksi.
  XE._bolumTasiYap = function(bi, hedefBi){
    var B=XE.belge.birimler||[];
    if(bi<0 || bi>=B.length) return;
    if(hedefBi<0) hedefBi=0; if(hedefBi>B.length-1) hedefBi=B.length-1;
    if(hedefBi===bi) return;
    // [SIRA FIX 9j10] ESKİDEN: havuza reorder POST + XE.ac({}) ile HAVUZDAN yeniden-plan edilirdi; planGetir
    // profil-önce pin'ini (bkz. ~10042 is_profile grubun başına) + gruplamayı YENİDEN uyguladığı için üste
    // taşınan kart bir slot kayıyordu ("1 yazıyorum 2'ye atıyor") ve editör kapanınca eski sıra geri geliyordu.
    // ARTIK: galeri sürüklemeyle BİREBİR AYNI optimistik yol -> belge.birimler'i doğrudan diz + _ciz +
    // havuz reorder (fire-and-forget) + oto-kayıt planla. XE.ac re-plan YOK => off-by-one yok; görünen sıra =
    // kaydedilen sıra (xBuildReport editör sırasına göre dizer -> editör kapansa da kalıcı).
    var arr=B.slice(); var moved=arr.splice(bi,1)[0]; arr.splice(hedefBi,0,moved);
    XE._galeriUygula(arr);
  };
  // ===== GALERİ / SIRALA görünümü: bölümleri kart ızgarasında göster + sürükle-bırak ile sırala.
  // İKİ MOD: iki kartın ARASINA bırak = araya ekle (kaydırma); bir kartın ÜSTÜNE bırak = yer değiştir (swap).
  // Profil-önce kuralı XE.ac re-plan'inde ZATEN uygulanır (profil kartı grubunun en üstünde kalır). =====
  XE._galeriModu = false;
  XE.galeriToggle = function(){
    XE._galeriModu = !XE._galeriModu;
    var serit=document.getElementById('editor-serit'); if(serit){ serit.style.display = XE._galeriModu ? 'none' : ''; }
    var btn=document.querySelector('#editorModal .ed-ik-galeri'); if(btn){ if(XE._galeriModu){ btn.classList.add('aktif'); } else { btn.classList.remove('aktif'); } }
    if(XE._galeriModu){ XE._galeriCiz(); try{ var _pb=document.querySelector('#editorModal .preview-body'); if(_pb) _pb.scrollTop=0; var _er=document.getElementById('editor-root'); if(_er) _er.scrollTop=0; }catch(_){ } }   // [GALERİ EN ÜSTTE AÇ] kaydırma kabı önceki (aşağı) konumunu koruyordu -> galeri açılınca başa sıfırla
    else { XE._ciz(); }
  };
  // [BÖLÜME GİT] normal (düzenleme) görünümünde i. bölüm kartına yumuşak kaydır + kısa vurgu.
  // Galeri çift-tıkı ve tam-ekrandan çıkış ortak kullanır (başa değil, o bölüme döner).
  XE._bolumeGit = function(i, vurgu){
    try{
      var root=document.getElementById('editor-root'); if(!root) return;
      var sel1='.ed-card[data-i="'+i+'"]', sel2='.ed-plat[data-i="'+i+'"]', vurguDone=false, bitti=false, ro=null;
      var kap=document.querySelector('#editorModal .preview-body')||root;
      function el(){ return root.querySelector(sel1)||root.querySelector(sel2); }
      function dur(){ if(bitti) return; bitti=true; try{ if(ro) ro.disconnect(); }catch(_){} try{ kap.removeEventListener('wheel', _usr); kap.removeEventListener('touchstart', _usr); document.removeEventListener('keydown', _usr); }catch(_){} }
      function _usr(){ dur(); }
      // [ŞERİT ALTINA — _odakUstKur İKİZİ] Input'a tıklayınca bölümü şeridin altına sabitleyen _odakUstKur ile BİREBİR
      // aynı konum: sabit 118 DEĞİL, ayar şeridinin (editor-serit) ÖLÇÜLEN alt kenarı + 8px (118 ~65px kopuk boşluk bırakıyordu).
      function hizala(){ if(bitti) return; var e=el(); if(!e) return;
        try{ var sr=kap.getBoundingClientRect(), er=e.getBoundingClientRect(); var _sr=document.getElementById('editor-serit'); var pad=_sr?Math.round(_sr.getBoundingClientRect().bottom - sr.top + 8):118; if(pad<8) pad=8; var hedef=kap.scrollTop + (er.top-(sr.top+pad)); if(!isFinite(hedef)||hedef<0) hedef=0; kap.scrollTop=hedef; }
        catch(_1){ try{ e.scrollIntoView({block:'start'}); }catch(_2){} }
        if(vurgu!==false && !vurguDone){ vurguDone=true; e.classList.add('ed-bolum-vurgu'); setTimeout(function(){ try{ e.classList.remove('ed-bolum-vurgu'); }catch(_){} }, 1600); }
      }
      if(!el()) return;
      requestAnimationFrame(function(){ requestAnimationFrame(hizala); });
      // [REFLOW-DAYANIKLI] base64 GÖRSELLER async yerleşirken üstteki kartlar büyüyüp hedefi aşağı itiyordu (zamanlayıcı
      // tabanlı eski yöntem data: URL layout'u geç oturunca kaçırıyordu -> kart ekrandan kaçıyordu). ResizeObserver: içerik
      // HER boyut değiştiğinde (timing bağımsız) hedefi yeniden ÜSTE hizalar. Kullanıcı gerçekten kaydırınca (wheel/touch/tuş) bırak; 6sn backstop.
      try{ ro=new ResizeObserver(function(){ hizala(); }); ro.observe(root); var _rr=root.querySelector('.ed-root'); if(_rr) ro.observe(_rr); }catch(_){}
      try{ kap.addEventListener('wheel', _usr, {passive:true}); kap.addEventListener('touchstart', _usr, {passive:true}); document.addEventListener('keydown', _usr); }catch(_){}
      setTimeout(dur, 6000);
    }catch(e){}
  };
  // [SCROLLBAR KART SAYACI] Rapor editöründe preview-body SAĞ-KENAR (13px klasik webkit scrollbar) mousedown ->
  // "kaçıncı / toplam" + "git" paneli. Masaüstü (mobilde x-mobile ile gizli). Scrollbar klasik -> relX>=clientWidth
  // güvenilir (Mac+Win Chrome; overlay sorunu yok). Panel body'ye eklenir, sağ kenarda imleç hizasında belirir,
  // etkileşim bitince ~2.8sn sonra / dışarı tıklayınca gizlenir. Git = XE._bolumeGit(hedef kartın data-i'si).
  (function(){
    if(window.__edScrNavKur) return; window.__edScrNavKur=true;
    var panel=null, gizleT=0, _pb=null, _raf=0;
    function mobil(){ try{ return document.documentElement.classList.contains('x-mobile'); }catch(e){ return false; } }
    function serit(){ return document.getElementById('editor-serit') || document.querySelector('#editorModal .ed-serit'); }
    function kartlar(pb){ try{ var a=Array.prototype.slice.call(pb.querySelectorAll('.ed-card[data-i], .ed-plat[data-i]')); a.sort(function(x,y){ return (parseInt(x.getAttribute('data-i'),10)||0)-(parseInt(y.getAttribute('data-i'),10)||0); }); return a; }catch(e){ return []; } }
    function aktifIdx(pb, arr){ try{ var s=serit(); var cizgi=s?s.getBoundingClientRect().bottom:pb.getBoundingClientRect().top; var idx=0; for(var i=0;i<arr.length;i++){ if(arr[i].getBoundingClientRect().top <= cizgi+6) idx=i; else break; } return idx; }catch(e){ return 0; } }
    function guncelle(){ try{ if(!panel||!_pb) return; var arr=kartlar(_pb); var t=arr.length, cur=aktifIdx(_pb,arr)+1; var top=panel.querySelector('.ed-scrnav-top'); if(top) top.textContent=String(t); var inp=panel.querySelector('.ed-scrnav-inp'); if(inp){ inp.setAttribute('max', String(t)); if(document.activeElement!==inp) inp.value=String(cur); } }catch(e){} }
    function guncelleT(){ if(_raf) return; _raf=requestAnimationFrame(function(){ _raf=0; guncelle(); }); }
    function zamanla(){ clearTimeout(gizleT); gizleT=setTimeout(function(){ try{ if(!panel) return; if(document.activeElement===panel.querySelector('input')) return; if(panel.matches(':hover')) return; gizle(); }catch(e){} }, 2800); }
    function kur(){
      if(panel) return;
      panel=document.createElement('div'); panel.className='ed-scrnav';
      // Üst "N / toplam"; N = DÜZENLENEBİLİR input (yaz + Enter/dışarı-tık = git). Ayrı Git butonu/satırı YOK.
      panel.innerHTML='<div class="ed-scrnav-say"><input class="ed-scrnav-inp" type="number" min="1" inputmode="numeric" aria-label="Kart numarasi"><span class="ed-scrnav-ap">/</span><span class="ed-scrnav-top">1</span></div>';
      document.body.appendChild(panel);
      var inp=panel.querySelector('.ed-scrnav-inp'); var _dirty=false;
      function gider(){ try{ var pb=_pb||document.querySelector('#editorModal .preview-body'); if(pb){ var arr=kartlar(pb); var t=arr.length, n=parseInt(inp.value,10); if(!isNaN(n) && t){ if(n<1)n=1; if(n>t)n=t; var di=parseInt(arr[n-1].getAttribute('data-i'),10); if(!isNaN(di)) XE._bolumeGit(di, true); } } }catch(e){} _dirty=false; setTimeout(guncelle, 80); zamanla(); }
      inp.addEventListener('focus', function(){ clearTimeout(gizleT); _dirty=false; try{ inp.select(); }catch(e){} });
      inp.addEventListener('input', function(){ _dirty=true; });
      inp.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); gider(); try{ inp.blur(); }catch(x){} } else if(e.key==='Escape'){ _dirty=false; try{ inp.blur(); }catch(x){} guncelle(); } });
      inp.addEventListener('blur', function(){ if(_dirty) gider(); else zamanla(); });   // başka yere tıklayınca (blur) = git (yazıldıysa)
      panel.addEventListener('mousedown', function(e){ e.stopPropagation(); });
      panel.addEventListener('mouseenter', function(){ clearTimeout(gizleT); });
      panel.addEventListener('mouseleave', zamanla);
    }
    function konumla(pb, y){ try{ var r=pb.getBoundingClientRect(); panel.style.right=Math.max(6, (window.innerWidth - r.right) + 18)+'px'; var h=panel.offsetHeight||72; var ty=((y!=null?y:(r.top+r.bottom)/2)) - h/2; ty=Math.max(r.top+8, Math.min(ty, r.bottom-h-8)); panel.style.top=ty+'px'; }catch(e){} }
    function gizle(){ if(panel) panel.classList.remove('acik'); }
    function goster(pb, y){ kur(); _pb=pb; panel.classList.add('acik'); guncelle(); konumla(pb, y); zamanla(); }
    document.addEventListener('mousedown', function(e){
      try{
        if(mobil()) return;
        if(panel && panel.contains(e.target)) return;
        var pb=(e.target && e.target.closest) ? e.target.closest('#editorModal .preview-body') : null;
        if(!pb){ if(panel && panel.classList.contains('acik')) gizle(); return; }
        if(pb.scrollHeight <= pb.clientHeight+2) return;         // scrollbar yok
        if(kartlar(pb).length < 2) return;                        // <2 kart -> gereksiz
        var r=pb.getBoundingClientRect(); var relX=e.clientX - r.left;
        if(relX >= pb.clientWidth - 2){ goster(pb, e.clientY); }  // sağ-kenar scrollbar bölgesi
        else if(panel && panel.classList.contains('acik')){ gizle(); }
      }catch(err){}
    }, true);
    document.addEventListener('scroll', function(e){ try{ if(!panel||!panel.classList.contains('acik')) return; var pb=e.target; if(pb && pb.classList && pb.classList.contains('preview-body')){ _pb=pb; guncelleT(); zamanla(); } }catch(err){} }, true);
  })();
  // [LİNK ÖNİZLEME] Rapor editöründe bir X TWEET linki (/status/<id>) üzerinde 2sn bekleyince X embed (iframe) popover'ı.
  // YALNIZ tweet linkleri (profil/non-X yok). Türkçe (lang=tr), editör temasına uygun, dnt=true (X'e yalnız public URL gider).
  // Masaüstü (x-mobile kapalı). Kapat: localStorage x_link_onizle='0'. Embed twttr.private.resize ile yükseklik verir -> oto-boyut.
  (function(){
    if(window.__edLinkOnizleKur) return; window.__edLinkOnizleKur=true;
    var pop=null, f=null, timer=0, hideT=0, aktifLink=null, sonLink=null, curId='';
    function acikMi(){ try{ return localStorage.getItem('x_link_onizle')!=='0'; }catch(e){ return true; } }
    function mobil(){ try{ return document.documentElement.classList.contains('x-mobile'); }catch(e){ return false; } }
    function koyu(){ try{ return !document.body.classList.contains('light-theme'); }catch(e){ return true; } }
    function tweetId(url){ try{ var m=String(url||'').match(/(?:x|twitter)\.com\/(?:[^\/\s?#]+\/)*status(?:es)?\/(\d+)/i); return m?m[1]:''; }catch(e){ return ''; } }
    // Tetik = link satırındaki "Aç" butonu (.ed-link-ac). URL = aynı .ed-link-wrap içindeki .ed-link-edit metni.
    function linkEl(t){ try{ return (t && t.closest) ? t.closest('#editorModal .ed-link-ac') : null; }catch(e){ return null; } }
    function linkUrl(el){ try{ var wrap=el.closest ? el.closest('.ed-link-wrap') : null; var le=wrap ? wrap.querySelector('.ed-link-edit') : null; return le ? (le.textContent||'').trim() : ''; }catch(e){ return ''; } }
    function iptalHide(){ clearTimeout(hideT); }
    function planHide(){ clearTimeout(hideT); hideT=setTimeout(gizle, 300); }
    function gizle(){ if(pop) pop.classList.remove('acik'); if(f){ try{ f.remove(); }catch(e){} f=null; } curId=''; }
    function kur(){ if(pop) return; pop=document.createElement('div'); pop.className='x-link-onizle'; document.body.appendChild(pop); pop.addEventListener('mouseenter', iptalHide); pop.addEventListener('mouseleave', planHide); }
    function konumla(link){ try{ if(!pop||!link) return; var r=link.getBoundingClientRect(); var w=pop.offsetWidth||400, h=pop.offsetHeight||240, vw=window.innerWidth||0, vh=window.innerHeight||0; var x=Math.max(8, Math.min(r.left, vw-w-8)); var y=r.bottom+8; if(y+h>vh-8){ var yu=r.top-h-8; y=(yu>=8)?yu:Math.max(8, vh-h-8); } pop.style.left=x+'px'; pop.style.top=y+'px'; }catch(e){} }
    function goster(link, id){
      kur(); curId=id; sonLink=link; iptalHide();
      if(f){ try{ f.remove(); }catch(e){} f=null; }
      pop.innerHTML='<div class="x-lo-yuk"><div class="x-lo-spin"></div>Önizleme yükleniyor…</div>';
      f=document.createElement('iframe'); f.className='x-lo-frame'; f.setAttribute('scrolling','no'); f.setAttribute('frameborder','0'); f.setAttribute('title','X önizleme'); f.setAttribute('allowtransparency','true');
      f.src='https://platform.twitter.com/embed/Tweet.html?id='+encodeURIComponent(id)+'&dnt=true&theme='+(koyu()?'dark':'light')+'&lang=tr';
      f.style.opacity='0';
      f.addEventListener('load', function(){ try{ var y=pop.querySelector('.x-lo-yuk'); if(y) y.remove(); }catch(e){} try{ f.style.opacity='1'; }catch(e){} });
      pop.appendChild(f); pop.classList.add('acik'); konumla(link);
    }
    // Embed yükseklik mesajı -> iframe oto-boyut (yalnız güncel iframe + eşleşen tweet)
    window.addEventListener('message', function(e){
      try{
        if(!f || !pop || e.source !== f.contentWindow) return;
        var d=(typeof e.data==='string')?JSON.parse(e.data):e.data; var emb=d && d['twttr.embed'];
        if(emb && emb.method==='twttr.private.resize' && emb.params && emb.params[0]){
          var p=emb.params[0]; if(p.data && String(p.data.tweet_id)!==String(curId)) return;
          var h=+p.height; if(h>40){ f.style.height=Math.min(h,640)+'px'; konumla(sonLink); }
        }
      }catch(err){}
    });
    document.addEventListener('mouseover', function(e){
      try{
        if(!acikMi() || mobil()) return;
        var link=linkEl(e.target); if(!link || link===aktifLink) return;
        var id=tweetId(linkUrl(link)); if(!id) return;
        aktifLink=link; iptalHide(); clearTimeout(timer);
        timer=setTimeout(function(){ goster(link, id); }, 1000);   // [STABIL] bekleme 2sn -> 1sn (kucuk Ac butonunda daha hizli/stabil tetik)
      }catch(err){}
    });
    document.addEventListener('mouseout', function(e){
      try{
        var link=linkEl(e.target); if(!link || link!==aktifLink) return;
        if(e.relatedTarget && link.contains && link.contains(e.relatedTarget)) return;  // link içinde geziniyor
        clearTimeout(timer); aktifLink=null; planHide();
      }catch(err){}
    });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape' && pop && pop.classList.contains('acik')) gizle(); });
  })();
  // Galeri kartına çift tık -> galeriden çık + o bölüme git.
  XE._galeriBolumeGit = function(i){ if(XE._galeriModu){ try{ XE.galeriToggle(); }catch(_){ } } XE._bolumeGit(i, true); };
  // ===== [GALERİ KÜMELEME] Aynı kişi/@handle bitişik kartları = bir KÜME (çerçeveli). Küme sırası + küme-içi sıra
  // AYRI düzenlenir (kullanıcı: raporu düzenlerken iki ayrı karar = kişi sırası + kişinin tweet sırası). Sunucu
  // tarafı DEĞİŞMEZ: hem küme hem küme-içi taşıma, düz birimler dizisinin yeniden sıralanması -> _galeriUygula.
  // Bayrak x_gal_kume (0=eski düz galeri). Grup anahtarı/profil tespiti _galeriTersCevir ile AYNI mantık. =====
  XE._galKumeAcik = function(){ try{ return localStorage.getItem('x_gal_kume')!=='0'; }catch(e){ return true; } };
  // [KÜME GÖRÜNÜMÜ] özet modu feature bayrağı (0=kapalı) + [DESTE SÜRÜKLEME] setDragImage deste görseli (0=kapalı)
  XE._galOzetAcik = function(){ try{ return localStorage.getItem('x_gal_ozet')!=='0'; }catch(e){ return true; } };
  XE._galDesteAcik = function(){ try{ return localStorage.getItem('x_gal_deste')!=='0'; }catch(e){ return true; } };
  try{ if(XE._galOzetModu==null) XE._galOzetModu = (localStorage.getItem('x_gal_ozet_mod')==='1'); }catch(e){ XE._galOzetModu=false; }   // özet modu runtime (yapışkan)
  // [DESTE SÜRÜKLEME] Küme sürüklerken sürükleme görseli = kümenin kartlarından stilize bir DESTE (isim + "N bölüm"
  // rozeti). Yalnız görsel: drop/sıralama mantığına DOKUNMAZ. Düğüm body ye ekran-dışı eklenir, snapshot sonrası silinir.
  XE._galDesteImg = function(k){
    try{
      if(!XE._galDesteAcik()) return null;
      var ad=(XE._galAdlar && XE._galAdlar[k]!=null) ? String(XE._galAdlar[k]) : 'Küme';
      var B=XE.belge.birimler||[], K=XE._galKumeler(B), c=K[k], n=c?c.idx.length:0;
      var FS='-apple-system,system-ui,Segoe UI,Arial,sans-serif';
      var w=document.createElement('div');
      w.style.cssText='position:fixed;top:-9999px;left:-9999px;width:150px;height:116px;pointer-events:none;z-index:-1;';
      var b1='position:absolute;left:0;top:0;width:150px;height:116px;background:#18222f;border:1px solid #2a3647;border-radius:12px;transform:rotate(-5deg) translate(-7px,5px);';
      var b2='position:absolute;left:0;top:0;width:150px;height:116px;background:#1e2a3a;border:1px solid #38485e;border-radius:12px;transform:rotate(3deg) translate(5px,3px);';
      var fr='position:relative;width:150px;height:116px;background:#223247;border:1px solid #3f5673;border-radius:12px;box-shadow:0 12px 26px rgba(0,0,0,.55);overflow:hidden;';
      var hd='display:flex;align-items:center;padding:8px 10px;background:#1d9bf0;color:#06243b;font-weight:700;font-size:12px;font-family:'+FS+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      var rz='position:absolute;right:8px;bottom:10px;background:#06243b;color:#cfe8fb;font-weight:700;font-size:11px;font-family:'+FS+';padding:3px 8px;border-radius:999px;border:1px solid #1d9bf0;';
      w.innerHTML='<div style="'+b1+'"></div><div style="'+b2+'"></div><div style="'+fr+'"><div style="'+hd+'">'+esc(ad)+'</div><div style="'+rz+'">'+n+' bölüm</div></div>';
      document.body.appendChild(w); XE.__galDesteNode=w;
      setTimeout(function(){ try{ if(w&&w.parentNode) w.parentNode.removeChild(w); if(XE.__galDesteNode===w) XE.__galDesteNode=null; }catch(_){} }, 80);
      return w;
    }catch(e){ return null; }
  };
  XE._galDesteTemizle = function(){ try{ if(XE.__galDesteNode){ if(XE.__galDesteNode.parentNode) XE.__galDesteNode.parentNode.removeChild(XE.__galDesteNode); XE.__galDesteNode=null; } }catch(_){} };
  // [KÜME GÖRÜNÜMÜ] "Ters çevir" yanı buton + toggle. Mantık = mevcut _galKumeTasi/_galKumeNoyaTasi/_galKumeSil.
  XE._galOzBtnHtml = function(active){ return '<button class="ed-gal-ozet-btn'+(active?' aktif':'')+'" type="button" title="Küme görünümü: her kümeyi tek kart göster; sırala ve sil."><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3l7 3.5-7 3.5-7-3.5L10 3Z"/><path d="M3 10.5l7 3.5 7-3.5"/></svg>Küme görünümü</button>'; };
  XE.galOzetToggle = function(){ XE._galOzetModu=!XE._galOzetModu; try{ localStorage.setItem('x_gal_ozet_mod', XE._galOzetModu?'1':'0'); }catch(e){} try{ XE._galeriCiz(); var _pb=document.querySelector('#editorModal .preview-body'); if(_pb) _pb.scrollTop=0; var _er=document.getElementById('editor-root'); if(_er) _er.scrollTop=0; }catch(_){} };
  XE._galProfilMi = function(lk){ lk=String(lk||'').trim(); var m=lk.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,30})\/?(?:\?.*)?$/i); if(!m) return false; return ['i','home','explore','search','notifications','messages','settings','compose','hashtag','bookmarks','login','intent'].indexOf(m[1].toLowerCase())<0; };
  XE._galPid = function(b){ if(!b) return false; if(b.is_profile || (b.item && b.item.is_profile)) return true; return XE._galProfilMi((b.item&&b.item.link)||b.link); };
  XE._galGk = function(b){ if(!b) return null; if(b.grup!=null && b.grup!=='') return 'G'+b.grup; var lk=String((b.item&&b.item.link)||b.link||''); var m=lk.match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)/i); if(m && m[1].toLowerCase()!=='i') return 'U'+m[1].toLowerCase(); m=lk.match(/^(?:rt|rtss|manual):([^:?\/]+)/i); if(m) return 'U'+m[1].toLowerCase(); var t=String((b.grupBaslik||'')||(b.item&&b.item.title)||''); m=t.match(/@([A-Za-z0-9_]+)/); if(m) return 'U'+m[1].toLowerCase(); return null; };
  // Bitişik aynı-anahtar bloklar = kümeler: [{key, idx:[global index], i0, i1}]. Anahtarsız (standalone) = tek-kart küme.
  XE._galKumeler = function(B){ B=B||[]; var res=[], i=0; while(i<B.length){ var g=XE._galGk(B[i]), j=i, idx=[i]; if(g!=null){ while(j+1<B.length && XE._galGk(B[j+1])===g){ j++; idx.push(j); } } res.push({key:(g!=null?g:('S'+i)), idx:idx, i0:i, i1:j}); i=j+1; } return res; };
  XE._galKartBas = function(b){ if(!b) return ''; var it=b.item||{}; return (b.h2!=null && String(b.h2).trim()!=='') ? String(b.h2) : ((b.h1!=null && String(b.h1).trim()!=='') ? String(b.h1) : (it.title||'')); };
  // [GALERI HIDRE GOZCU] Yukleme ekrani (__xEdHidre) gosterilince poll-BAGIMSIZ gozcu baslar: havuz
  // sayisi ~450ms'de bir okunur, 2 ardisik okumada SABITLENINCE (veya 6sn sert tavan) bayrak kapatilir +
  // belge TAM havuzdan yeniden kurulur + gercek kartlar cizilir. Boylece yukleme ekrani, poll'un dar ve
  // kirilgan temizleme daline (modal .active / !__xEdAcCalisiyor / !force-tray / buyume durdu) MAHKUM
  // kalmaz: o kosullar bozulsa bile (arka planda acilan rapor, askida kalan XE.ac, durmus poll) galeri
  // en gec 6sn'de acilir ve tipik gecikme ~1.5-3sn yerine ~0.9sn olur. Veri-kaybi korumasi korunur:
  // render'dan ONCE havuz sayisinin sabitlenmesini bekler + belgeyi tam havuzdan kurar.
  // Bayrak x_gal_hidre_izle='0' -> gozcu kapali (eski poll-only davranis).
  XE._galHidreIzle = function(){
    try{ if(localStorage.getItem('x_gal_hidre_izle')==='0') return; }catch(e){}
    if(XE.__galHidreT) return;                                   // zaten gozluyor (tek gozcu)
    var bas=Date.now(), sonC=-1, sabit=0;
    function dur(){ try{ if(XE.__galHidreT){ clearInterval(XE.__galHidreT); XE.__galHidreT=0; } }catch(e){} }
    function ciz(c){
      dur();
      window.__xEdHidre=false; window.__xEdBekle=null;
      if(c>=0) window.__xSonHavuzSayi=c;
      try{ window.__xEdAcCalisiyor=false; }catch(e){}            // askida kalmis olabilir -> ac (saglikli halde gozcu tiki aninda zaten false; no-op). Boylece XE.ac belgeyi TAM havuzdan TAZE kurabilir (bayat kart yok)
      if(!XE._galeriModu) return;                                // bu arada galeri kapandiysa cizme
      var _mc=document.getElementById('editorModal'); if(!_mc || !_mc.classList.contains('active')) return;   // editor KAPANDI (X) -> XE.ac modali YENIDEN ACMASIN (bayrak temizlendi, sonraki acilis temiz)
      try{ Promise.resolve(XE.ac({})).then(function(){ try{ if(XE._galeriModu && XE._galeriCiz) XE._galeriCiz(); }catch(e){} }).catch(function(){ try{ if(XE._galeriModu && XE._galeriCiz) XE._galeriCiz(); }catch(e){} }); }
      catch(e){ try{ if(XE._galeriModu && XE._galeriCiz) XE._galeriCiz(); }catch(_){} }
    }
    XE.__galHidreT = setInterval(function(){
      if(!window.__xEdHidre){ dur(); return; }                  // poll zaten temizledi
      if(!XE._galeriModu){ dur(); return; }                     // galeri kapandi
      var _mt=document.getElementById('editorModal'); if(!_mt || !_mt.classList.contains('active')){ dur(); return; }   // editor KAPANDI (X) -> gozcu dursun (XE.ac modali yeniden acmasin)
      var cap=(Date.now()-bas) > 6000;                          // sert tavan 6sn
      fetch('/api/status').then(function(r){ return r.json(); }).then(function(d){
        var c=(d && d.manuel_count) || 0;
        if(c===sonC){ sabit++; } else { sabit=0; sonC=c; }
        if(cap || (sabit>=1 && c>0)){ ciz(c); }                 // 2 ardisik SABIT (icerik var) ya da tavan
      }).catch(function(){ if(cap) ciz(-1); });                 // /api/status bozuk ama tavan -> yine de ac
    }, 450);
  };
  XE._galeriCiz = function(){
    var root=document.getElementById('editor-root'); if(!root) return;
    // [GALERİ HİDRASYON] Rapor içerikleri HÂLÂ yükleniyorsa (poll havuzu dolduruyor) kartları çizME -> titreme.
    // "İçerikler yükleniyor" göster; poll büyüme durunca __xEdHidre'yi kapatıp _galeriCiz'i YENİDEN çağırır (gerçek kartlar).
    if(window.__xEdHidre){ if(!root.querySelector('.ed-gal-yuk')){ root.innerHTML='<div class="ed-gal-pad"><div class="ed-gal-yuk"><div class="ed-gal-spin"></div><div>İçerikler yükleniyor…<br><span style="font-size:12px;opacity:.8">Rapor hazır olunca kartlar görünecek.</span></div></div></div>'; } try{ XE._galHidreIzle(); }catch(e){} return; }
    var B=XE.belge.birimler||[];
    if(!B.length){ root.innerHTML='<div class="ed-bos">Henüz bölüm yok. Düzenleme görünümünde "+ Bölüm" ile ekleyebilirsin.</div>'; return; }
    // tek kart HTML (düz + küme ortak)
    function kartHtml(i, kk, kc, klabel){
      var b=B[i]||{}, it=b.item||{};
      var bas = XE._galKartBas(b);
      var imgUrl='', _ckGal=false, _galPdfTall=false;   // x-editor.js scope: birincil görsel (item.image_b64) + edGorselHarita (parça-görsel) ikizini kullan
      if(it.image_b64){ imgUrl='data:'+(it.image_mime||'image/jpeg')+';base64,'+it.image_b64; }
      else { try{ var gm=edGorselHarita(it); for(var gk in gm){ if(gm[gk] && gm[gk].b64){ imgUrl='data:'+(gm[gk].mime||'image/jpeg')+';base64,'+gm[gk].b64; var _gp=it.parcalar && it.parcalar[gk]; if(_gp && _gp.cizimKagidi){ _ckGal=true; if(_gp.pdfSayfa && _gp.cbW>0 && (_gp.cbH/_gp.cbW)>1.5) _galPdfTall=true; } break; } } }catch(_g){} }   // [PDF ÖNİZLEME] galeri: A4'ten uzun PDF sayfası -> ilk A4 kısmı (üst)
      var metin='';
      if(!bas && !imgUrl && it.parcalar){ for(var pp=0;pp<it.parcalar.length;pp++){ var pc=it.parcalar[pp]; if(pc && pc.tur==='metin' && pc.metin){ metin=(''+pc.metin).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,100); if(metin) break; } if(pc && pc.tur==='link' && pc.url && !metin){ metin=(''+pc.url).slice(0,100); } } }
      var ust = bas ? ('<div class="ed-gal-bas">'+esc(bas)+'</div>') : '';
      var gorsel = imgUrl ? ('<div class="ed-gal-img'+(_ckGal?' ed-gal-ck':'')+(_galPdfTall?' ed-gal-img-pdftop':'')+'"><img'+(_ckGal?(' class="ed-gal-ckimg'+(_galPdfTall?' ed-gal-ckimg-pdftop':'')+'"'):'')+' src="'+imgUrl+'" alt=""></div>') : '';
      var govde = '';
      if(!ust && !gorsel){ govde = metin ? ('<div class="ed-gal-metin">'+esc(metin)+'</div>') : '<div class="ed-gal-bas ed-gal-bassiz">(içeriksiz bölüm)</div>'; }
      var _kcAttr = (kc!=null) ? (' data-kc="'+kc+'"') : '';   // [KÜME RENK] kartı kümesine göre renklendir (bitişik kümeler farklı renk)
      var _kAttr = (kk!=null) ? (' data-k="'+kk+'"') : '';
      var _klab = '';   // [KÜME KARTI] her kümenin İLK kartı: küme etiketi (no + kişi) + sürükle/no ile küme sırası
      if(klabel){ _klab = '<div class="ed-gal-klabel" draggable="true" title="Sürükle = küme sırası · numarayı yaz = o sıraya taşı"><input class="ed-gal-kume-noinp" type="number" min="1" draggable="false" value="'+klabel.no+'" aria-label="Küme numarası"><span class="ed-gal-klabel-ad">'+esc(klabel.ad)+'</span></div>'; }
      return '<div class="ed-gal-card'+(klabel?' ed-gal-kilk':'')+'" draggable="true" data-i="'+i+'"'+_kAttr+_kcAttr+' title="Çift tık: bu bölüme git · sürükle: sırayı değiştir">'+_klab+'<div class="ed-gal-no">'+(i+1)+'</div>'+ust+gorsel+govde+'</div>';
    }
    var TERSBTN='<button class="ed-gal-ters" type="button" title="Sıralamayı ters çevir (A-B-C → C-B-A). Profil kartları grubunun en üstünde kalır; içerik korunur."><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15.5V4.5"/><path d="M3.5 7L6 4.5 8.5 7"/><path d="M14 4.5v11"/><path d="M11.5 13L14 15.5 16.5 13"/></svg>Ters çevir</button>';
    // [KÜME GÖRÜNÜMÜ] özet modu açıksa: her kümeyi tek deste-kart göster (kümeli görünümün alt-modu).
    if(XE._galKumeAcik() && XE._galOzetAcik() && XE._galOzetModu){ XE._galOzetCiz(root, B, TERSBTN); return; }
    // [GALERİ KENAR BOŞLUĞU] Galeri #editor-root'a DOĞRUDAN render (.ed-root padding YOK) -> .ed-gal-pad ile kenar boşluğu.
    // [TEKİL BAŞLIK YOK] Gerçek küme yoksa (her küme tek öğe + "S" anahtarı = hepsi Tekil) kümeli görünüm anlamsız
    // ("Tekil" başlıkları gereksiz) -> düz görünüme düş (temiz kartlar, başlık yok, sürükle/çift-tık korunur).
    var _gercekKume = XE._galKumeAcik() && (function(){ try{ var _K=XE._galKumeler(B); return _K.some(function(c){ return (c.idx&&c.idx.length>1) || !/^S\d+$/.test(String(c.key)); }); }catch(_){ return true; } })();
    if(_gercekKume){
      // ---- KÜME GÖRÜNÜMÜ: kesintisiz akış; her kümenin HER SATIRDAKİ parçası = gerçek KUTU (grid-column:span). Başlık
      // (küme-no + kişi) KUTUNUN ÜST ŞERİDİNDE (kartta değil); kartlar şeridin ALTINDA kutunun içinde (NÖTR). Devam
      // parçasında "↩ devam" şeridi. N sütun = genişlikten (sarkma); başlık şeridi sürükle/numara = küme sırası (tüm
      // parçalar birlikte); kart sürükle = küme-içi (data-k). Ekran değişince N değişirse yeniden döşe (ResizeObserver). ----
      var K=XE._galKumeler(B);
      XE._galAdlar=[]; XE._galTekil=[];
      var _rw=(root.clientWidth||0)-40, _gp=12;   // [SAĞ KESİK FIX] -40 = .ed-gal-pad yatay padding (20+20); eski -36 fazla yer sanıp grid'i taşırıyordu. _gp=12 = inline grid gap (CSS 16px'i inline 12 ile ezdik) -> hesap gerçek gap'le eşleşir
      // [STANDART KART — 7 SIĞAR, SABİT GENİŞLİK] Kullanıcı kararı: "7'si tek satıra sığsın, sabit ~255px". Kart genişliği _kw
      // SAYIDAN bağımsız, yalnız EKRAN genişliğine bağlı: 7 kartın sığacağı genişlik = (rw-6*gap)/7, ÜST sınır 255 (geniş ekranda
      // devleşmez), ALT sınır 170 (çok dar ekranda satıra 7 sığmaz -> _nw düşer, 7 alt satıra sarkar). Sütun GENİŞLİĞİ SABİT _kw px
      // (1fr/stretch DEĞİL) -> 3 kart da 7 kart da ~_kw (silmede boyut DEĞİŞMEZ, az kart devleşmez/daralmaz, sağda boşluk olur).
      var _kw=Math.max(170, Math.min(255, Math.floor(((_rw>0?_rw:1800)-6*_gp)/7)));
      var _nw=(_rw>0)?Math.max(1, Math.floor((_rw+_gp)/(_kw+_gp))):7;   // bu _kw ile satıra kaç kart sığar (taşma önler)
      var N=Math.max(1, Math.min(7, B.length, _nw));   // EN FAZLA 7/satır; kart sayısı ve genişlik-fit ile sınırlı
      XE._galLastN=N; XE._galLastKw=_kw;
      var flat=[];
      for(var n=0;n<K.length;n++){ var c=K[n], ad='';
        var _tk=(c.idx.length===1 && /^S\d+$/.test(String(c.key)));   // [TEKİL] tek öğe + S-anahtar -> TEKİL: başlık şeridi YOK (düz kart), 'Tekil' etiketi gösterilmez
        for(var z=0;z<c.idx.length;z++){ if(XE._galPid(B[c.idx[z]])){ ad=XE._galKartBas(B[c.idx[z]]); break; } }
        if(!ad) ad=XE._galKartBas(B[c.idx[0]]);
        if(!ad && !_tk) ad=String(c.key).replace(/^U/,'@').replace(/^G/,'Grup ');   // tekil değilse key-based; tekilde ad BOŞ (strip yok)
        XE._galAdlar[n]=ad; XE._galTekil[n]=_tk;
        for(var z2=0;z2<c.idx.length;z2++){ flat.push({gi:c.idx[z2], k:n}); }
      }
      // satırları N'e göre döşe -> her (küme,satır) bitişik parçası bir segment; her satır TAM N kart (son hariç)
      var segs=[], col=0, cur=null;
      for(var fi=0;fi<flat.length;fi++){ if(col>=N){ col=0; if(cur){ segs.push(cur); cur=null; } }
        var f=flat[fi]; if(cur && cur.k===f.k){ cur.cards.push(f.gi); } else { if(cur) segs.push(cur); cur={k:f.k, cards:[f.gi]}; } col++; }
      if(cur) segs.push(cur);
      var _seen={}; for(var si=0;si<segs.length;si++){ segs[si].ilk=!_seen[segs[si].k]; _seen[segs[si].k]=true; }
      var h='<div class="ed-gal-pad"><div class="ed-gal-ust">'+TERSBTN+(XE._galOzetAcik()?XE._galOzBtnHtml(false):'')+'<div class="ed-gal-ipucu"><b>Çift tıkla</b> = o bölüme git. Küme <b>başlığını (kutu üstü)</b> sürükle ya da numarasını yaz = küme sırası. <b>Kartı</b> sürükle = küme içinde sırala.</div></div><div class="ed-gal-grid ed-gal-kumeli" style="grid-template-columns:repeat('+N+','+_kw+'px);gap:12px;justify-content:start;">';
      for(var s3=0;s3<segs.length;s3++){ var g=segs[s3]; var _kc=(g.k%6), sp=g.cards.length; var _tk=XE._galTekil[g.k], _ad=XE._galAdlar[g.k]||'';
        var strip = g.ilk   // [TEKİL] tekilde de KUTU + şerit; ad BOŞ (esc('')) -> "Tekil" yazısı yok (sadece numara + tutamaç)
          ? ('<div class="ed-gal-kbox-bas'+(_tk?' ed-gal-kbox-bas-tekil':'')+'" draggable="true" data-k="'+g.k+'" title="Sürükle = sıra · numara yaz = o sıraya"><input class="ed-gal-kume-noinp" type="number" min="1" draggable="true" value="'+(g.k+1)+'" aria-label="Sıra numarası"><span class="ed-gal-kbox-ad">'+esc(_ad)+'</span><span class="ed-gal-kbox-tut" aria-hidden="true">⋮⋮</span></div>')
          : ('<div class="ed-gal-kbox-devam" draggable="true" data-k="'+g.k+'" title="Sürükle = sıra">↩ '+esc(_ad)+' (devam)</div>');
        h+='<div class="ed-gal-kbox" data-k="'+g.k+'" data-kc="'+_kc+'" style="grid-column:span '+sp+';">'+strip+'<div class="ed-gal-kbox-grid" style="grid-template-columns:repeat('+sp+',minmax(0,1fr));">';
        for(var ci=0;ci<g.cards.length;ci++){ h+=kartHtml(g.cards[ci], g.k); }   // kart NÖTR, etiket YOK
        h+='</div></div>';
      }
      h+='</div></div>';
      root.innerHTML=h;
      try{ var _tcb0=root.querySelector('.ed-gal-ters'); if(_tcb0) _tcb0.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); XE._galeriTersCevir(); }); }catch(_){}
      try{ var _ozb0=root.querySelector('.ed-gal-ozet-btn'); if(_ozb0) _ozb0.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); XE.galOzetToggle(); }); }catch(_){}
      try{ if(window.xCkOdakThumb) root.querySelectorAll('.ed-gal-ckimg:not(.ed-gal-ckimg-pdftop)').forEach(function(im){ var full=im.getAttribute('src'); window.xCkOdakThumb(full, 320, true).then(function(u){ if(u) im.src=u; }); }); }catch(_){}
      XE._galKumeDndKur(root);
      try{ if(XE.__galSegRO){ XE.__galSegRO.disconnect(); XE.__galSegRO=null; }   // ekran değişince N değişirse yeniden döşe
        var _sg=root.querySelector('.ed-gal-grid.ed-gal-kumeli');
        if(_sg && window.ResizeObserver){ XE.__galSegRO=new ResizeObserver(function(){ clearTimeout(XE.__galSegT); XE.__galSegT=setTimeout(function(){ if(!(XE._galeriModu && XE._galKumeAcik())) return; var rr=document.getElementById('editor-root'); if(!rr) return; var w2=(rr.clientWidth||0)-40; var _kw2=Math.max(170, Math.min(255, Math.floor(((w2>0?w2:1800)-6*12)/7))); var _nw2=(w2>0)?Math.max(1,Math.floor((w2+12)/(_kw2+12))):7; var _bl=(XE.belge&&XE.belge.birimler)?XE.belge.birimler.length:0; var n2=Math.max(1, Math.min(7, _bl, _nw2)); if(n2!==XE._galLastN){ XE._galeriCiz(); } else if(Math.abs(_kw2-(XE._galLastKw||0))>=3){ var _g2=document.querySelector('#editor-root .ed-gal-grid.ed-gal-kumeli'); if(_g2){ _g2.style.gridTemplateColumns='repeat('+n2+','+_kw2+'px)'; XE._galLastKw=_kw2; } } }, 110); }); XE.__galSegRO.observe(_sg); }   // [TİTREME FİX] sütun SAYISI değişince tam re-render; yalnız GENİŞLİK değişince DOM'u KURMA, sadece grid stilini güncelle (yumuşak, titreme/flash yok). <3px jitter yok say.
      }catch(_){}
      return;
    }
    // ---- DÜZ GÖRÜNÜM (eski; bayrak kapalı) ----
    var h='<div class="ed-gal-pad"><div class="ed-gal-ust">'+TERSBTN+'<div class="ed-gal-ipucu"><b>Çift tıkla</b> = o bölüme git. Kartları sürükleyip sırala: iki kartın <b>arasına</b> bırak = araya ekle; bir kartın <b>üstüne</b> bırak = yer değiştir. (Profil kartı her zaman grubunun en üstünde kalır.)</div></div><div class="ed-gal-grid">';
    for(var i=0;i<B.length;i++){ h+=kartHtml(i); }
    h+='</div></div>';
    root.innerHTML=h;
    try{ var _tcb=root.querySelector('.ed-gal-ters'); if(_tcb) _tcb.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); XE._galeriTersCevir(); }); }catch(_){}
    // [ÇİZİM ODAK] çizim kartı önizlemelerini dolu alana odakla (büyük boş alan gösterme)
    try{ if(window.xCkOdakThumb) root.querySelectorAll('.ed-gal-ckimg:not(.ed-gal-ckimg-pdftop)').forEach(function(im){ var full=im.getAttribute('src'); window.xCkOdakThumb(full, 320, true).then(function(u){ if(u) im.src=u; }); }); }catch(_){}
    XE._galeriDndKur(root);
  };
  // [GALERİ -> TEPSİ] küme index -> units dizisi; kart index -> [unit]. Sürükle-bırak payload'u için (sağ-tık "Tepsiye taşı" ile AYNI motor: __xEdTepsiyeTasiCoklu).
  XE._galKumeUnits = function(k){ try{ var B=XE.belge.birimler||[]; var K=XE._galKumeler(B); if(!K||!K[k]) return []; var u=[]; for(var z=0;z<K[k].idx.length;z++){ var b=B[K[k].idx[z]]; if(b) u.push(b); } return u; }catch(_){ return []; } };
  XE._galKartUnit = function(i){ try{ var B=XE.belge.birimler||[]; return (i>=0&&B[i])?[B[i]]:[]; }catch(_){ return []; } };
  // Galeri dragstart'ında çağrılır: payload'u global'e koy + marker set + boş tepside dock'u drop-hedefi olarak göster.
  XE._galTrayDragBasla = function(e, units){ try{ window.__xGalTepsiSuruk=units||[]; if(e&&e.dataTransfer) e.dataTransfer.setData('application/x-gx-galtray','1'); if(window.__xGalTrayDropAc) window.__xGalTrayDropAc(); }catch(_){} };
  XE._galTrayDragBitir = function(){ try{ window.__xGalTepsiSuruk=null; if(window.__xGalTrayDropKapat) window.__xGalTrayDropKapat(); }catch(_){} };
  XE._galeriDndKur = function(root){
    var grid=root.querySelector('.ed-gal-grid'); if(!grid) return;
    XE._galCtxKur(grid);   // [GALERİ SAĞ-TIK] düz görünümde kart -> Sil menüsü
    var _from=-1;
    function _temizle(){ var ks=grid.querySelectorAll('.ed-gal-card'); for(var z=0;z<ks.length;z++){ ks[z].classList.remove('swap-hedef','ekle-sol','ekle-sag'); } }
    function _zon(card, clientX){ var r=card.getBoundingClientRect(); var x=clientX-r.left; var w=r.width||1; if(x < w*0.28) return 'once'; if(x > w*0.72) return 'sonra'; return 'swap'; }
    grid.addEventListener('dragstart', function(e){ var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; if(!c) return; _from=+c.getAttribute('data-i'); c.classList.add('suruklenen'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', String(_from)); }catch(_){} XE._galTrayDragBasla(e, XE._galKartUnit(_from)); });
    grid.addEventListener('dragover', function(e){ var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; if(!c || _from<0) return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} var to=+c.getAttribute('data-i'); _temizle(); if(to===_from) return; var z=_zon(c, e.clientX); if(z==='swap'){ c.classList.add('swap-hedef'); } else if(z==='once'){ c.classList.add('ekle-sol'); } else { c.classList.add('ekle-sag'); } });
    grid.addEventListener('drop', function(e){ var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; if(!c || _from<0) return; e.preventDefault(); var to=+c.getAttribute('data-i'); var z=_zon(c, e.clientX); _temizle(); var f=_from; _from=-1; if(to===f) return; XE._galeriTasi(f, to, z); });
    grid.addEventListener('dragend', function(){ _from=-1; var ks=grid.querySelectorAll('.ed-gal-card'); for(var z=0;z<ks.length;z++){ ks[z].classList.remove('suruklenen','swap-hedef','ekle-sol','ekle-sag'); } XE._galTrayDragBitir(); });
    // [ÇİFT TIK -> BÖLÜME GİT] bir karta çift tıkla = galeriden çık + o bölüme kaydır.
    grid.addEventListener('dblclick', function(e){ var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; if(!c) return; XE._galeriBolumeGit(+c.getAttribute('data-i')); });
  };
  // [KÜME DnD] Kutu üst ŞERİDİ (.ed-gal-kbox-bas / .ed-gal-kbox-devam) sürükle = küme sırası (tüm parçalar birlikte);
  // normal kart sürükle = YALNIZ kendi kümesinde sırala (kart.data-k). Küme hedefi = herhangi bir .ed-gal-kbox kutusu.
  XE._galKumeDndKur = function(root){
    var cont=root.querySelector('.ed-gal-grid.ed-gal-kumeli'); if(!cont) return;
    XE._galCtxKur(cont);   // [GALERİ SAĞ-TIK] kart/küme -> Sil menüsü
    var _cardFrom=-1, _cardFromK=-1, _kumeFrom=-1;
    function _temizle(){ try{ cont.querySelectorAll('.ed-gal-card').forEach(function(c){ c.classList.remove('swap-hedef','ekle-sol','ekle-sag'); }); cont.querySelectorAll('.ed-gal-kbox').forEach(function(k){ k.classList.remove('kume-swap','kume-sol','kume-sag'); }); }catch(_){} }
    function _zon(el, clientX){ var r=el.getBoundingClientRect(); var x=clientX-r.left, w=r.width||1; if(x < w*0.28) return 'once'; if(x > w*0.72) return 'sonra'; return 'swap'; }
    cont.addEventListener('dragstart', function(e){
      var strip=(e.target && e.target.closest) ? e.target.closest('.ed-gal-kbox-bas,.ed-gal-kbox-devam') : null;   // kutu başlığı/devam -> KÜME sürükle
      if(strip){ _kumeFrom=+strip.getAttribute('data-k'); _cardFrom=-1; _cardFromK=-1; var bx=strip.closest('.ed-gal-kbox'); if(bx) bx.classList.add('kume-suruklenen'); var _di=XE._galDesteImg(_kumeFrom); if(_di){ try{ e.dataTransfer.setDragImage(_di, 72, 30); }catch(_){} } try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','K'+_kumeFrom); }catch(_){} XE._galTrayDragBasla(e, XE._galKumeUnits(_kumeFrom)); return; }
      var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null;   // normal kart -> küme-içi
      if(c){ _cardFrom=+c.getAttribute('data-i'); _cardFromK=+c.getAttribute('data-k'); _kumeFrom=-1; c.classList.add('suruklenen'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','C'+_cardFrom); }catch(_){} XE._galTrayDragBasla(e, XE._galKartUnit(_cardFrom)); }
    });
    cont.addEventListener('dragover', function(e){
      if(_kumeFrom>=0){ var bx=(e.target && e.target.closest) ? e.target.closest('.ed-gal-kbox') : null; if(!bx) return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} var toK=+bx.getAttribute('data-k'); _temizle(); if(toK===_kumeFrom) return; var z=_zon(bx, e.clientX); bx.classList.add(z==='swap'?'kume-swap':(z==='once'?'kume-sol':'kume-sag')); return; }
      if(_cardFrom>=0){ var c2=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; if(!c2 || +c2.getAttribute('data-k')!==_cardFromK) return;   // YALNIZ kendi kümesi
        e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} var to=+c2.getAttribute('data-i'); _temizle(); if(to===_cardFrom) return; var z2=_zon(c2, e.clientX); c2.classList.add(z2==='swap'?'swap-hedef':(z2==='once'?'ekle-sol':'ekle-sag')); }
    });
    cont.addEventListener('drop', function(e){
      if(_kumeFrom>=0){ var bx=(e.target && e.target.closest) ? e.target.closest('.ed-gal-kbox') : null; _temizle(); if(bx){ e.preventDefault(); var toK=+bx.getAttribute('data-k'); var z=_zon(bx, e.clientX); var f=_kumeFrom; _kumeFrom=-1; if(toK!==f) XE._galKumeTasi(f, toK, z); } _kumeFrom=-1; return; }
      if(_cardFrom>=0){ var c2=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; _temizle(); if(c2 && +c2.getAttribute('data-k')===_cardFromK){ e.preventDefault(); var to=+c2.getAttribute('data-i'); var z2=_zon(c2, e.clientX); var f2=_cardFrom; _cardFrom=-1; if(to!==f2) XE._galeriTasi(f2, to, z2); } _cardFrom=-1; _cardFromK=-1; }
    });
    cont.addEventListener('dragend', function(){ _cardFrom=-1; _cardFromK=-1; _kumeFrom=-1; try{ cont.querySelectorAll('.suruklenen,.kume-suruklenen').forEach(function(x){ x.classList.remove('suruklenen','kume-suruklenen'); }); }catch(_){} try{ XE._galDesteTemizle(); }catch(_){} _temizle(); XE._galTrayDragBitir(); });
    cont.addEventListener('dblclick', function(e){ if(e.target && e.target.closest && e.target.closest('.ed-gal-kbox-bas,.ed-gal-kbox-devam')) return; var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-card') : null; if(!c) return; XE._galeriBolumeGit(+c.getAttribute('data-i')); });
    // [KÜME NO] kutu başlığındaki numarayı yaz+Enter/blur = kümeyi o sıraya taşı
    cont.querySelectorAll('.ed-gal-kume-noinp').forEach(function(inp){
      var _d=false;
      function git(){ _d=false; try{ var s=inp.closest('.ed-gal-kbox-bas'); if(!s) return; var fromK=+s.getAttribute('data-k'); var v=parseInt(inp.value,10); if(!isNaN(v)) XE._galKumeNoyaTasi(fromK, v); }catch(e){} }   // [9j12] _d=false EN BAŞTA: re-render odaklı input'u kaldırınca gelen senkron blur git()'i TEKRAR çağırmasın (re-entrant off-by-one fix)
      inp.addEventListener('focus', function(){ _d=false; try{ inp.select(); }catch(_){} });
      inp.addEventListener('input', function(){ _d=true; });
      inp.addEventListener('keydown', function(e){ e.stopPropagation(); if(e.key==='Enter'){ e.preventDefault(); git(); try{ inp.blur(); }catch(_){} } else if(e.key==='Escape'){ _d=false; try{ inp.blur(); }catch(_){} } });
      inp.addEventListener('blur', function(){ if(_d) git(); });
      inp.addEventListener('mousedown', function(e){ e.stopPropagation(); });
      // [KÜME DRAG = KART GİBİ] Numarayı KAVRAYIP sürüklemek de kümeyi taşısın (kullanıcı kartlardaki gibi numaradan
      // kavrıyor). Önceden input dragstart İPTAL ediliyordu -> numaradan sürükleme ölüydü. Artık dragstart kümeyi
      // başlatır (strip ile aynı). Yazmak için TIK+klavye hâlâ çalışır (tık=drag değil; sürükleme=taşı).
      inp.addEventListener('dragstart', function(e){
        var s=inp.closest('.ed-gal-kbox-bas,.ed-gal-kbox-devam'); if(!s){ return; }
        _kumeFrom=+s.getAttribute('data-k'); _cardFrom=-1; _cardFromK=-1;
        var bx=s.closest('.ed-gal-kbox'); if(bx) bx.classList.add('kume-suruklenen');
        var _di=XE._galDesteImg(_kumeFrom); if(_di){ try{ e.dataTransfer.setDragImage(_di, 72, 30); }catch(_){} }
        try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','K'+_kumeFrom); }catch(_){}
        XE._galTrayDragBasla(e, XE._galKumeUnits(_kumeFrom));
        e.stopPropagation();   // kümeyi kendimiz başlattık; cont dragstart tekrar işlemesin
      });
    });
  };
  // [KÜME GÖRÜNÜMÜ — ÖZET ÇİZİM] Her kümeyi tek DESTE-kart göster (küme-no + isim + "N bölüm" + çöp). Sıralama ve
  // silme MEVCUT fonksiyonlarla: _galKumeTasi / _galKumeNoyaTasi / _galKumeSil (optimistik + Geri Al). İsim tespiti
  // kümeli görünümle AYNI (profil kartı önce, yoksa ilk kart başlığı, yoksa anahtardan türet).
  XE._galOzetCiz = function(root, B, TERSBTN){
    var K=XE._galKumeler(B); XE._galAdlar=[];
    for(var n=0;n<K.length;n++){ var c=K[n], ad='';
      for(var z=0;z<c.idx.length;z++){ if(XE._galPid(B[c.idx[z]])){ ad=XE._galKartBas(B[c.idx[z]]); break; } }
      if(!ad) ad=XE._galKartBas(B[c.idx[0]]);
      if(!ad && !/^S\d+$/.test(String(c.key))) ad=String(c.key).replace(/^U/,'@').replace(/^G/,'Grup ');   // [TEKİL] tekilde ad BOŞ -> "Tekil" yazısı yok (özet/deste görünümü)
      XE._galAdlar[n]=ad;
    }
    var _sil=_galSilIko;
    var h='<div class="ed-gal-pad"><div class="ed-gal-ust">'+TERSBTN+XE._galOzBtnHtml(true)+'<div class="ed-gal-ipucu"><b>Küme görünümü:</b> her kart bir küme. Sürükle = kümeyi sırala; numarayı yaz = o sıraya; sağ-tık ya da çöp = kümeyi sil. Tekrar <b>Küme görünümü</b> butonuna basınca kartlı görünüme döner.</div></div><div class="ed-gal-grid ed-gal-ozet">';
    for(var n2=0;n2<K.length;n2++){ var cnt=K[n2].idx.length;
      h+='<div class="ed-gal-ocell" draggable="true" data-k="'+n2+'" title="Sürükle = kümeyi sırala · sağ-tık = sil">'
        +'<div class="ed-gal-oback ob1"></div><div class="ed-gal-oback ob2"></div>'
        +'<div class="ed-gal-ocard"><div class="ed-gal-ohead"><input class="ed-gal-kume-noinp" type="number" min="1" draggable="true" value="'+(n2+1)+'" aria-label="Küme numarası"><span class="ed-gal-oad">'+esc(XE._galAdlar[n2])+'</span><button type="button" class="ed-gal-odel" data-k="'+n2+'" draggable="false" title="Kümeyi sil" aria-label="Kümeyi sil">'+_sil+'</button></div>'
        +'<div class="ed-gal-obody"><span class="ed-gal-ocount">'+cnt+' bölüm</span></div></div>'
      +'</div>';
    }
    h+='</div></div>';
    root.innerHTML=h;
    try{ var _t=root.querySelector('.ed-gal-ters'); if(_t) _t.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); XE._galeriTersCevir(); }); }catch(_){}
    try{ var _o=root.querySelector('.ed-gal-ozet-btn'); if(_o) _o.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); XE.galOzetToggle(); }); }catch(_){}
    XE._galOzetDndKur(root);
  };
  // [KÜME GÖRÜNÜMÜ — DnD] Deste-kart sürükle = kümeyi sırala (_galKumeTasi); numara = _galKumeNoyaTasi; çöp/sağ-tık =
  // _galKumeSil. Sürükle görseli = aynı DESTE (_galDesteImg). Kart drop'u küme seti değiştirip _galeriCiz ile re-render.
  XE._galOzetDndKur = function(root){
    var cont=root.querySelector('.ed-gal-grid.ed-gal-ozet'); if(!cont) return;
    var _from=-1;
    function _temizle(){ try{ cont.querySelectorAll('.ed-gal-ocell').forEach(function(c){ c.classList.remove('oz-swap','oz-sol','oz-sag'); }); }catch(_){} }
    function _zon(el, clientX){ var r=el.getBoundingClientRect(); var x=clientX-r.left, w=r.width||1; if(x<w*0.28) return 'once'; if(x>w*0.72) return 'sonra'; return 'swap'; }
    cont.addEventListener('dragstart', function(e){
      var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-ocell') : null; if(!c) return;
      _from=+c.getAttribute('data-k'); c.classList.add('kume-suruklenen');
      try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','K'+_from); }catch(_){}
      var _di=XE._galDesteImg(_from); if(_di){ try{ e.dataTransfer.setDragImage(_di, 72, 30); }catch(_){} }
      XE._galTrayDragBasla(e, XE._galKumeUnits(_from));
    });
    cont.addEventListener('dragover', function(e){ if(_from<0) return; var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-ocell') : null; if(!c) return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} var toK=+c.getAttribute('data-k'); _temizle(); if(toK===_from) return; var z=_zon(c, e.clientX); c.classList.add(z==='swap'?'oz-swap':(z==='once'?'oz-sol':'oz-sag')); });
    cont.addEventListener('drop', function(e){ if(_from<0) return; var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-ocell') : null; _temizle(); if(c){ e.preventDefault(); var toK=+c.getAttribute('data-k'); var z=_zon(c, e.clientX); var f=_from; _from=-1; if(toK!==f) XE._galKumeTasi(f, toK, z); } _from=-1; });
    cont.addEventListener('dragend', function(){ _from=-1; _temizle(); try{ cont.querySelectorAll('.kume-suruklenen').forEach(function(x){ x.classList.remove('kume-suruklenen'); }); }catch(_){} try{ XE._galDesteTemizle(); }catch(_){} XE._galTrayDragBitir(); });
    cont.addEventListener('contextmenu', function(e){ var c=(e.target && e.target.closest) ? e.target.closest('.ed-gal-ocell') : null; if(!c) return; e.preventDefault(); var k=+c.getAttribute('data-k'); var B=XE.belge.birimler||[], K=XE._galKumeler(B); var n=(K[k]?K[k].idx.length:0); XE._galCtxGoster(e.clientX, e.clientY, [{etiket:_galSilIko+'Kümeyi sil ('+n+' kart)', danger:true, fn:function(){ XE._galKumeSil(k); }}]); });
    cont.querySelectorAll('.ed-gal-odel').forEach(function(btn){
      btn.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); var k=+btn.getAttribute('data-k'); XE._galKumeSil(k); });
      btn.addEventListener('mousedown', function(e){ e.stopPropagation(); });
    });
    cont.querySelectorAll('.ed-gal-ocell .ed-gal-kume-noinp').forEach(function(inp){
      var _d=false;
      function git(){ _d=false; try{ var card=inp.closest('.ed-gal-ocell'); if(!card) return; var fromK=+card.getAttribute('data-k'); var v=parseInt(inp.value,10); if(!isNaN(v)) XE._galKumeNoyaTasi(fromK, v); }catch(e){} }   // [9j12] _d=false EN BAŞTA: re-render odaklı input'u kaldırinca gelen senkron blur git()'i TEKRAR çağırmasın (re-entrant off-by-one fix)
      inp.addEventListener('focus', function(){ _d=false; try{ inp.select(); }catch(_){} });
      inp.addEventListener('input', function(){ _d=true; });
      inp.addEventListener('keydown', function(e){ e.stopPropagation(); if(e.key==='Enter'){ e.preventDefault(); git(); try{ inp.blur(); }catch(_){} } else if(e.key==='Escape'){ _d=false; try{ inp.blur(); }catch(_){} } });
      inp.addEventListener('blur', function(){ if(_d) git(); });
      inp.addEventListener('mousedown', function(e){ e.stopPropagation(); });
      inp.addEventListener('dragstart', function(e){ var card=inp.closest('.ed-gal-ocell'); if(!card){ return; } _from=+card.getAttribute('data-k'); card.classList.add('kume-suruklenen'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','K'+_from); }catch(_){} var _di=XE._galDesteImg(_from); if(_di){ try{ e.dataTransfer.setDragImage(_di, 72, 30); }catch(_){} } XE._galTrayDragBasla(e, XE._galKumeUnits(_from)); e.stopPropagation(); });
    });
  };
  // [KÜME PARÇA-ÇERÇEVE] Kesintisiz akışta kümeler satırlara sarkar -> her kümenin HER SATIRDAKİ bitişik parçasını
  // saran dikdörtgen çerçeve çiz (overlay). İlk parça = küme kartı (etiket zaten ilk kartta); devam parçalarına "↩"
  // işareti. Küme rengine göre. Layout'tan ÖLÇÜLÜR (sarkma genişliğe bağlı) -> render + resize + görsel-yükleme sonrası.
  XE._galSegAC=['#7f77dd','#1d9e75','#d85a30','#378add','#ba7517','#d4537e'];   // küme çerçeve aksan renkleri (6 döner)
  XE._galSegHB=['#2a2f55','#184a3d','#4a2f24','#1b3e5c','#4a3c14','#4a2838'];   // devam işareti zemin
  XE._galSegHT=['#c3bdf5','#8fe0c2','#eaab8c','#8fc0ec','#e4c178','#e8a3bd'];   // devam işareti metin
  XE._galSegmentCiz = function(){
    try{
      var grid=document.querySelector('#editor-root .ed-gal-grid.ed-gal-kumeli'); if(!grid) return;
      var old=grid.querySelector(':scope > .ed-gal-seglayer'); if(old) old.remove();
      var cards=grid.querySelectorAll(':scope > .ed-gal-card'); if(!cards.length) return;
      var segs=[], cur=null;
      for(var i=0;i<cards.length;i++){ var c=cards[i];
        var k=+c.getAttribute('data-k'); var kc=+(c.getAttribute('data-kc')||0);
        var L=c.offsetLeft, R=c.offsetLeft+c.offsetWidth, T=c.offsetTop, Bt=c.offsetTop+c.offsetHeight;
        if(cur && cur.k===k && Math.abs(cur.T-T)<2){ cur.R=Math.max(cur.R,R); cur.Bt=Math.max(cur.Bt,Bt); cur.L=Math.min(cur.L,L); }
        else { if(cur) segs.push(cur); cur={k:k, kc:kc, L:L, R:R, T:T, Bt:Bt}; }
      }
      if(cur) segs.push(cur);
      var gorulen={};
      for(var s=0;s<segs.length;s++){ var sg=segs[s]; sg.ilk=!gorulen[sg.k]; gorulen[sg.k]=true; }
      var layer=document.createElement('div'); layer.className='ed-gal-seglayer';
      var pad=4;
      for(var s2=0;s2<segs.length;s2++){ var g=segs[s2]; var ci=g.kc%6; var ac=XE._galSegAC[ci];
        var d=document.createElement('div'); d.className='ed-gal-seg';
        d.style.left=(g.L-pad)+'px'; d.style.top=(g.T-pad)+'px'; d.style.width=(g.R-g.L+2*pad)+'px'; d.style.height=(g.Bt-g.T+2*pad)+'px'; d.style.borderColor=ac;
        if(!g.ilk){ var m=document.createElement('div'); m.className='ed-gal-seg-devam'; m.textContent='↩ devam'; m.style.background=XE._galSegHB[ci]; m.style.color=XE._galSegHT[ci]; d.appendChild(m); }
        layer.appendChild(d);
      }
      grid.appendChild(layer);
    }catch(e){}
  };
  // Küme bloğunu (bitişik) başka kümeye göre taşı; mod once/sonra/swap. Sunucu sırası = düz birimler dizisi.
  XE._galKumeTasi = function(fromK, toK, mod){
    var B=XE.belge.birimler||[]; var K=XE._galKumeler(B);
    if(fromK<0||toK<0||fromK>=K.length||toK>=K.length||fromK===toK) return;
    var blocks=K.map(function(c){ return B.slice(c.i0, c.i1+1); });
    var order=[]; for(var n=0;n<K.length;n++) order.push(n);
    if(mod==='swap'){ var t=order[fromK]; order[fromK]=order[toK]; order[toK]=t; }
    else { var hedef=(mod==='sonra')?toK+1:toK; var mv=order.splice(fromK,1)[0]; if(fromK<hedef) hedef--; order.splice(hedef,0,mv); }
    var arr=[]; for(var n2=0;n2<order.length;n2++) arr=arr.concat(blocks[order[n2]]);
    XE._galeriUygula(arr);
  };
  // Kümeyi 1-tabanlı hedef sıraya taşı (numara girişi).
  XE._galKumeNoyaTasi = function(fromK, hedefPos){
    var B=XE.belge.birimler||[]; var K=XE._galKumeler(B); var N=K.length; if(N<2) return;
    hedefPos=Math.max(1,Math.min(N, hedefPos|0)); var to=hedefPos-1; if(to===fromK) return;
    var blocks=K.map(function(c){ return B.slice(c.i0, c.i1+1); });
    var order=[]; for(var n=0;n<N;n++) order.push(n);
    var mv=order.splice(fromK,1)[0]; order.splice(to,0,mv);
    var arr=[]; for(var n2=0;n2<order.length;n2++) arr=arr.concat(blocks[order[n2]]);
    XE._galeriUygula(arr);
  };
  // [KÜME DOM] Reorder sonrası kart/küme DÜĞÜMLERİNİ yerinde taşı (görsel yeniden-decode YOK = flaşsız). Küme
  // kümesi değişmediyse (bölünme/birleşme yok) in-place; değiştiyse tam _galeriCiz. oldB = eski birimler dizisi.
  XE._galKumeDom = function(oldB){
    try{
      var cont=document.querySelector('#editor-root .ed-gal-grid.ed-gal-kumeli'); if(!cont){ XE._galeriCiz(); return; }
      var B=XE.belge.birimler||[]; var K=XE._galKumeler(B);
      var basByKey={}; cont.querySelectorAll('.ed-gal-kbas').forEach(function(f){ basByKey[f.getAttribute('data-key')]=f; });
      var cardByOld={}; cont.querySelectorAll('.ed-gal-card').forEach(function(c){ cardByOld[+c.getAttribute('data-i')]=c; });
      var okr=true; for(var n=0;n<K.length;n++){ if(!basByKey[K[n].key]){ okr=false; break; } }
      if(!okr || Object.keys(basByKey).length!==K.length){ XE._galeriCiz(); return; }   // küme seti değişti -> tam çiz
      // TEK ızgara: sırayla başlık şeridi + o kümenin kartlarını cont'a APPEND et (düğüm taşır -> flaşsız).
      for(var n2=0;n2<K.length;n2++){ var c=K[n2]; var f=basByKey[c.key]; cont.appendChild(f); f.setAttribute('data-k', n2);
        var noi=f.querySelector('.ed-gal-kume-noinp'); if(noi && document.activeElement!==noi) noi.value=(n2+1);
        var say=f.querySelector('.ed-gal-kume-say'); if(say) say.textContent=c.idx.length+' kart';
        for(var z=0;z<c.idx.length;z++){ var gi=c.idx[z]; var oldI=oldB.indexOf(B[gi]); var card=cardByOld[oldI];
          if(card){ cont.appendChild(card); card.setAttribute('data-i', gi); card.setAttribute('data-k', n2); var noc=card.querySelector('.ed-gal-no'); if(noc) noc.textContent=(gi+1); } }
      }
    }catch(e){ try{ XE._galeriCiz(); }catch(_){} }
  };
  XE._galeriTasi = function(from, to, mod){
    var B=XE.belge.birimler||[]; if(from<0||from>=B.length||to<0||to>=B.length) return;
    var arr=B.slice();
    if(mod==='swap'){ var t=arr[from]; arr[from]=arr[to]; arr[to]=t; }
    else { var hedef=(mod==='sonra')?to+1:to; var moved=arr.splice(from,1)[0]; if(from<hedef) hedef--; arr.splice(hedef,0,moved); }
    XE._galeriUygula(arr);
  };
  XE._galeriUygula = function(arr){
    var B=XE.belge.birimler||[]; if(!arr || arr.length!==B.length) return;
    var ayni=true; for(var z=0;z<arr.length;z++){ if(arr[z]!==B[z]){ ayni=false; break; } } if(ayni) return;
    // [ÇİFT-TETİK / RE-ENTRANCY KORUMASI 9j12] Numara input'u (küme-no / bölüm sıra-no) Enter ile yeniden-render
    // tetikleyince, ODAKLI input DOM'dan kalkarken tarayıcı SENKRON 'blur' fırlatıyor -> handler _d hâlâ true
    // olduğundan git()'i TEKRAR çağırıyordu (re-entrant). 2. çağrı yeniden-çizilen DOM'da data-k=aynı iken artık
    // KOMŞU kümeye denk geldiğinden onu da taşıyıp hedefi 1 slot aşağı kaydırıyordu ("50->1, 51->2"). ÇÖZÜM: bu
    // çağrı (ve içindeki _galeriCiz/_ciz render'ı) bitene kadar KİLİTLE; render sırasında gelen 2. reorder'ı yok say.
    if(XE._reorderCalisyor){ return; }   // [ÇİFT-TETİK] render sırasındaki 2. reorder'ı yok say (re-entrant blur fix)
    XE._reorderCalisyor=true;
    try{
    XE._pushUndo();
    var _eskiB=B.slice();
    // [DÜZEY 1 — OPTİMİSTİK] ÖNCE yerelde uygula + çiz (ANINDA; sunucu cevabını BEKLEME). Sonra arka planda yaz.
    XE.belge.birimler=arr; XE._dirty=true; try{ window.__xPoolDirty=true; }catch(e){}
    if(XE._galeriModu && XE._galKumeAcik()){ XE._galeriCiz(); }   // küme modu: tam re-render (etiket yeni ilk karta geçsin)
    else if(XE._galeriModu){ var _grid=document.querySelector('#editor-root .ed-gal-grid');
      if(_grid){   // düz galeri: kart DÜĞÜMLERİNİ yerinde taşı (görsel yeniden-decode YOK -> flaşsız)
        var _nodeByOld={}; _grid.querySelectorAll('.ed-gal-card').forEach(function(c){ _nodeByOld[+c.getAttribute('data-i')]=c; });
        for(var kk=0;kk<arr.length;kk++){ var _oldIdx=_eskiB.indexOf(arr[kk]); var _node=_nodeByOld[_oldIdx];
          if(_node){ _grid.appendChild(_node); _node.setAttribute('data-i', kk); var _no=_node.querySelector('.ed-gal-no'); if(_no) _no.textContent=(kk+1); } }
      } else { XE._galeriCiz(); }
    } else { XE._ciz(); }
    // [DÜZEY 1 — ARKA PLAN KALICILIK] Havuza yaz (beklemeden; toleranslı sunucu kısmi/uyuşmazlıkta da en iyi uygular).
    // Yalnız havuz-destekli (.item.index olan) birimlerin YENİ görsel sırası gönderilir; değişmemişse yazma atlanır.
    try{
      var yeni=[]; for(var k=0;k<arr.length;k++){ if(arr[k].item && arr[k].item.index!=null) yeni.push(arr[k].item.index-1); }
      var eski=[]; for(var k2=0;k2<_eskiB.length;k2++){ if(_eskiB[k2].item && _eskiB[k2].item.index!=null) eski.push(_eskiB[k2].item.index-1); }
      var degisti=(yeni.length>0 && yeni.length!==eski.length);
      if(!degisti && yeni.length>0){ for(var d=0;d<yeni.length;d++){ if(yeni[d]!==eski[d]){ degisti=true; break; } } }
      if(degisti){
        // [HAVUZ SENKRON FIX 9j16] LINK tabanli tam sira da gonder -> sunucu havuzu belge'ye BIREBIR dizer (item.index
        // bayatlamasi yok). Boylece editor-tekrar-acma / mid-session re-plan HAVUZU okuyunca da dogru sira gelir.
        var _links=[]; for(var _li=0;_li<arr.length;_li++){ var _l=arr[_li] && arr[_li].item && arr[_li].item.link; if(_l) _links.push(_l); }
        fetch('/api/manual/reorder', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({order:yeni, order_links:_links})}).catch(function(){});
      }
    }catch(e){}
    try{ if(window.xOtoKayitPlanla) window.xOtoKayitPlanla(); }catch(e){}   // [GALERİ SIRA FIX] reorder -> oto-kaydı AÇIKÇA planla (poll'e güvenme); kayıt editör sırasına göre dizilir (xBuildReport) -> editör kapansa da kalıcı
    } finally { XE._reorderCalisyor=false; }
  };
  // ===== [GALERİ SAĞ-TIK MENÜSÜ] Kart ya da küme başlığında sağ-tık -> bizim menü -> "Sil". =====
  // Kart sil = XE._sil (tek birim; havuz+overlay; Geri Al snapshot'tan havuzu geri kurar -> dönülebilir).
  // Küme sil = XE._galKumeSil (küme kartlarının TAMAMI; onaylı; yine Geri Al ile dönülebilir). Menü body'ye
  // eklenir (fixed), dış tık / Esc / kaydırma ile kapanır. XE.ac({}) galeri modunu korur -> silme sonrası galeride kalır.
  // [BİZİM ÇÖP KOVASI] app geneli sil ikonu (.ed-del / _XSVG_COP ile BİREBİR: kapak+sap+gövde+2 dikey çizgi).
  var _galSilIko='<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:7px;flex:none;"><path d="M4.5 6h11"/><path d="M8 6V4.5h4V6"/><path d="M6 6l.7 10h6.6L14 6"/><path d="M8.6 9v4M11.4 9v4"/></svg>';
  // [KÜME MENÜSÜ İKONLARI] kalem (özel başlık) · ok (mevcut kümeye taşı) · ayır (kendi kümesi). Sil ikonuyla aynı stil.
  var _galKalemIko='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:8px;flex:none;"><path d="M5.5 2.5l-3 3"/><path d="M7 4L13.5 10.5V13H11L4.5 6.5z"/></svg>';
  var _galTasiIko='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:8px;flex:none;"><path d="M3 8h9"/><path d="M8.5 4.5L12.5 8l-4 3.5"/></svg>';
  var _galAyirIko='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:8px;flex:none;"><path d="M8 2.5v11"/><path d="M4.5 6L8 2.5 11.5 6"/><path d="M3 13.5h3M10 13.5h3"/></svg>';
  XE._galCtxKapat = function(){ var m=document.getElementById('ed-gal-ctx'); if(m && m.parentNode) m.parentNode.removeChild(m);
    document.removeEventListener('mousedown', XE._galCtxDis, true); document.removeEventListener('keydown', XE._galCtxEsc, true); window.removeEventListener('scroll', XE._galCtxKapat, true); };
  XE._galCtxDis = function(e){ var m=document.getElementById('ed-gal-ctx'); if(m && !m.contains(e.target)) XE._galCtxKapat(); };
  XE._galCtxEsc = function(e){ if(e.key==='Escape') XE._galCtxKapat(); };
  XE._galCtxGoster = function(x, y, secenekler){
    XE._galCtxKapat();
    var m=document.createElement('div'); m.id='ed-gal-ctx'; m.className='ed-kume-menu';
    var h=''; for(var i=0;i<secenekler.length;i++){ var _s=secenekler[i];
      if(_s.bas!=null){ h+='<div class="ed-gal-ctx-bas">'+esc(_s.bas)+'</div>'; continue; }   // [KÜME MENÜSÜ] bölüm başlığı (tıklanamaz)
      if(_s.ayrac){ h+='<div class="ed-gal-ctx-ayrac"></div>'; continue; }                     // ayraç çizgisi
      h+='<button type="button" class="ed-kume-opt'+(_s.danger?' ed-gal-ctx-sil':'')+'" data-i="'+i+'">'+_s.etiket+'</button>'; }
    m.innerHTML=h; document.body.appendChild(m);
    var mw=m.offsetWidth||170, mh=m.offsetHeight||44, vw=window.innerWidth, vh=window.innerHeight;
    m.style.left=Math.max(6, Math.min(x, vw-mw-8))+'px'; m.style.top=Math.max(6, Math.min(y, vh-mh-8))+'px';
    m.querySelectorAll('.ed-kume-opt').forEach(function(b){ b.addEventListener('click', function(){ var idx=+b.getAttribute('data-i'); XE._galCtxKapat(); try{ secenekler[idx].fn(); }catch(e){} }); });
    setTimeout(function(){ document.addEventListener('mousedown', XE._galCtxDis, true); document.addEventListener('keydown', XE._galCtxEsc, true); window.addEventListener('scroll', XE._galCtxKapat, true); }, 0);
  };
  // [KÜME BAŞLIĞI DEĞİŞTİR] Bir kartı KENDİ kümesine al + özel başlık ver (ayır + adlandır tek adımda).
  // group_override = taze anahtar (kendi kümesi); h2_override = yazılan başlık. _kumeTasi('__yeni') ile aynı
  // yol (overlay'e yazılır -> KALICI; Geri Al ile dönülebilir), tek fark başlık boş değil özel.
  XE._galKumeAdlandir = function(i, ad){
    var b=XE.belge.birimler[i]; if(!b||!b.item) return;
    XE._pushUndo();
    b.item.group_override='mc-'+(b.item.uid||Date.now())+'-'+Math.floor(Math.random()*1e6);
    b.item.h2_override=String(ad||''); b.h2=String(ad||'');
    XE._ovSet(i); XE._yenidenPlanla();
  };
  // [KÜME MENÜSÜ] Bir galeri kartı (bi) sağ-tık menüsü seçenekleri: özel başlık + mevcut kümeye taşı + ayır + Sil.
  // Taşıma/ayırma motoru = mevcut XE._kumeTasi (editör kalem menüsüyle aynı); hedefler = hedeflerHesapla (başlıklı
  // kümeler/bölümler). self hedef hariç; tek-üyeyse "ayır" gösterilmez.
  XE._galKartCtxSecenekler = function(i){
    var B=XE.belge.birimler||[], b=B[i], sec=[]; if(!b||!b.item) return sec;
    var unit=b, selfKey=(b.grup!=null)?b.grup:('__solo:'+((b.item&&b.item.uid)||i));
    // 1) Özel başlık -> kendi kümesi
    sec.push({etiket:_galKalemIko+'<span class="ed-gal-ctx-ad">Kendi başlığı altına al…</span>', fn:function(){
      var mv=(b.item && b.item.h2_override!=null && String(b.item.h2_override).trim()!=='') ? String(b.item.h2_override) : (XE._galKartBas(b)||'');
      // [SİSTEM MODAL] native prompt yerine uygulamanın temalı dialogu (window.xPrompt); yoksa yerel fallback.
      var _p = (typeof window.xPrompt==='function')
             ? window.xPrompt('Bu bölüm için bir küme başlığı yaz:', mv, { title:'Küme başlığı', okText:'Uygula' })
             : Promise.resolve((function(){ try{ return window.prompt('Bu bölüm için küme başlığı:', mv); }catch(e){ return null; } })());
      Promise.resolve(_p).then(function(ad){ if(ad==null) return; XE._galKumeAdlandir(i, String(ad).trim()); });
    }});
    // 2) Mevcut (başlıklı) kümeye taşı
    var hedef=(typeof hedeflerHesapla==='function') ? hedeflerHesapla(B) : [];
    var difs=[]; for(var hi=0;hi<hedef.length;hi++){ if(hedef[hi].key!==selfKey) difs.push(hedef[hi]); }
    if(difs.length){
      sec.push({bas:'Şu bölüme taşı'});
      for(var d=0;d<difs.length;d++){ (function(key, ad){
        sec.push({etiket:_galTasiIko+'<span class="ed-gal-ctx-ad">'+esc(ad)+'</span>', fn:function(){ XE._kumeTasi(i, key); }});
      })(difs[d].key, difs[d].ad); }
    }
    // 3) Kümeden çıkar (kendi kümesi, boş başlık) — yalnız çok-üyeli kümede anlamlı
    var grpN=0; if(b.grup!=null){ for(var g=0;g<B.length;g++){ if(B[g] && B[g].grup===b.grup) grpN++; } }
    if(grpN>1){ sec.push({etiket:_galAyirIko+'<span class="ed-gal-ctx-ad">Kümeden çıkar (boş başlık)</span>', fn:function(){ XE._kumeTasi(i, '__yeni'); }}); }
    // 4) Tepsiye taşı + Sil
    sec.push({ayrac:true});
    sec.push({etiket:'⧉ <span class="ed-gal-ctx-ad">Rafa taşı</span>', fn:function(){ XE._tepsiyeTasi(i); }});   // [GALERİ] bu kartı (bölümü) Taslak Rafına taşı
    sec.push({etiket:_galSilIko+'Sil', danger:true, fn:function(){ if(unit) XE._galSmoothSil([unit]); }});
    return sec;
  };
  XE._galCtxKur = function(cont){
    if(!cont || cont.__galCtxKuruldu) return; cont.__galCtxKuruldu=true;
    cont.addEventListener('contextmenu', function(e){
      var t=e.target; if(!t||!t.closest) return;
      var strip=t.closest('.ed-gal-kbox-bas,.ed-gal-kbox-devam');   // küme başlığı/devam -> KÜMEYİ sil
      var card=t.closest('.ed-gal-card');                            // kart -> küme/başlık değiştir + bu kartı sil
      if(strip){ e.preventDefault();
        var k=+strip.getAttribute('data-k'); var B=XE.belge.birimler||[], K=XE._galKumeler(B);
        var n=(K[k]?K[k].idx.length:0);
        var _kunits=[]; if(K[k]){ for(var _z=0;_z<K[k].idx.length;_z++){ if(B[K[k].idx[_z]]) _kunits.push(B[K[k].idx[_z]]); } }   // [GALERİ] kümenin TÜM birimleri
        XE._galCtxGoster(e.clientX, e.clientY, [
          {etiket:'⧉ Kümeyi Rafa taşı ('+n+' kart)', fn:function(){ XE._tepsiyeTasiCoklu(_kunits); }},
          {ayrac:true},
          {etiket:_galSilIko+'Kümeyi sil ('+n+' kart)', danger:true, fn:function(){ XE._galKumeSil(k); }}
        ]);
      } else if(card){ e.preventDefault();
        var i=+card.getAttribute('data-i');
        XE._galCtxGoster(e.clientX, e.clientY, XE._galKartCtxSecenekler(i));
      }
    });
  };
  XE._galKumeSil = async function(k){
    var B=XE.belge.birimler||[], K=XE._galKumeler(B); if(k<0||k>=K.length) return;
    var idxList=K[k].idx.slice(), units=[]; for(var z=0;z<idxList.length;z++){ if(B[idxList[z]]) units.push(B[idxList[z]]); }
    if(!units.length) return;
    var ad=(XE._galAdlar&&XE._galAdlar[k])||'Bu küme';
    var mesaj=ad+' kümesindeki '+units.length+' kart silinecek. Geri Al ile dönebilirsin.';
    var onay = window.xConfirm ? await window.xConfirm(mesaj, {title:'Kümeyi sil', okText:'Sil', danger:true}) : (window.confirm ? window.confirm(mesaj) : true);
    if(!onay) return;
    XE._galSmoothSil(units);   // optimistik (flash YOK)
  };
  // [GALERİ OPTİMİSTİK SİL] Flash YOK (XE.ac=tam-yükleme değil): (1) belge'den çıkar + pool-backed birimleri yerel
  // REINDEX et (1..m; sunucu silme sonrası reindex ile eşleşsin ki SONRAKİ silme/sıra doğru) + _galeriCiz (AĞSIZ;
  // reorder cluster modunda da bunu kullanıyor -> flaşsız). (2) Arka planda havuzdan sil (DESC). UI zaten güncellendi
  // -> algılanan bekleme yok. _busy serileştirir (stale-index yarışı + undo yarışı yok). Geri Al snapshot'tan +
  // /api/manual/bulk ile havuzu geri kurar -> DÖNÜLEBİLİR.
  XE._galSmoothSil = async function(units){
    if(_busy) return;
    var B=XE.belge.birimler||[]; if(!units || !units.length) return;
    var sil=[]; for(var s=0;s<units.length;s++){ if(units[s]) sil.push(units[s]); } if(!sil.length) return;
    XE._pushUndo(); XE._dirty=true;
    var mc=(typeof manuelStore==='function')?manuelStore():null, poolIdx=[];
    for(var u=0;u<sil.length;u++){ var it=sil[u].item;
      if(it && it.manual){ if(mc){ for(var m2=0;m2<mc.length;m2++){ if(mc[m2].item.uid===it.uid){ mc.splice(m2,1); break; } } } }
      else if(it && it.index!=null){ poolIdx.push(it.index); }
      try{ if(window.XLocalImages && window.XLocalImages.remove && it && it.link){ window.XLocalImages.remove(it.link); } }catch(e){}
    }
    // 1) OPTİMİSTİK YEREL: belge'den çıkar + pool-backed reindex (sunucu post-silme havuzuyla eşleşsin)
    var kalan=[]; for(var b=0;b<B.length;b++){ if(sil.indexOf(B[b])<0) kalan.push(B[b]); }
    XE.belge.birimler=kalan;
    var cnt=0; for(var r=0;r<kalan.length;r++){ if(kalan[r].item && kalan[r].item.index!=null){ cnt++; kalan[r].item.index=cnt; } }
    try{ window.__xPoolDirty=true; }catch(e){}
    if(kalan.length===0 && window.xBosaltOnayVer){ try{ window.xBosaltOnayVer(); }catch(e){} }   // raporu boşaltıyorsa boş-kayıt onayı
    if(XE._galeriModu){ XE._galeriCiz(); } else { XE._ciz(); }
    // 2) ARKA PLAN SUNUCU SİL (DESC; _busy serileştirir -> UI zaten güncel, bekleme algılanmaz)
    _busy=true;
    try{ poolIdx.sort(function(a,b){return b-a;}); for(var p=0;p<poolIdx.length;p++){ try{ await fetch('/api/manual/delete/'+poolIdx[p], {method:'POST'}); }catch(e){} } }
    finally { _busy=false; }
  };
  // [TERS ÇEVİR] Sırayı ters: A-B-C -> C-B-A. GRUP-KORUMALI: tümünü ters çevir, sonra her BİTİŞİK grup bloğunda
  // (aynı b.grup) profil kartını (is_profile) bloğun BAŞINA al -> profil grubunun en üstünde kalır. İçerik overlay
  // link-anahtarlı olduğundan kaybolmaz/karışmaz; _galeriUygula undo'ya yazar + sunucu sırasını günceller (geri alınabilir).
  XE._galeriTersCevir = function(){
    var B=XE.belge.birimler||[]; if(B.length<2) return;
    // [PROFİL KARTI TESPİTİ] is_profile bayrağı galeri birimlerine ULAŞMIYOR (buildBirimler taşımıyor; /teshis ile
    // teyitli: hepsi isP=false). Çözüm: ÇIPLAK profil linki (x.com/<handle>, /status YOK) = profil kartı.
    function _profilMi(lk){ lk=String(lk||'').trim(); var m=lk.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,30})\/?(?:\?.*)?$/i); if(!m) return false; return ['i','home','explore','search','notifications','messages','settings','compose','hashtag','bookmarks','login','intent'].indexOf(m[1].toLowerCase())<0; }
    function _pid(b){ if(!b) return false; if(b.is_profile || (b.item && b.item.is_profile)) return true; return _profilMi((b.item&&b.item.link)||b.link); }   // profil kartı mı (bayrak YOKSA link deseninden)
    // [GRUP ANAHTARI] b.grup doluysa onu; YOKSA (standalone capture raporu) link/başlıktan @handle türet ->
    // aynı hesabın profil+tweetleri AYNI anahtar -> profil o grubun başında tutulur.
    function _gk(b){
      if(!b) return null;
      if(b.grup!=null && b.grup!=='') return 'G'+b.grup;
      var lk=String((b.item&&b.item.link)||b.link||'');
      var m=lk.match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)/i); if(m && m[1].toLowerCase()!=='i') return 'U'+m[1].toLowerCase();
      m=lk.match(/^(?:rt|rtss|manual):([^:?\/]+)/i); if(m) return 'U'+m[1].toLowerCase();
      var t=String((b.grupBaslik||'')||(b.item&&b.item.title)||''); m=t.match(/@([A-Za-z0-9_]+)/); if(m) return 'U'+m[1].toLowerCase();
      return null;   // grupsuz standalone
    }
    var arr=B.slice().reverse();
    var i=0;
    while(i<arr.length){
      var g=_gk(arr[i]), j=i;
      if(g!=null){ while(j+1<arr.length && _gk(arr[j+1])===g) j++; }   // bitişik aynı-grup (b.grup VEYA türetilen @handle) bloğu [i..j]
      if(j>i){ for(var p=i;p<=j;p++){ if(_pid(arr[p])){ if(p!==i){ var _pr=arr.splice(p,1)[0]; arr.splice(i,0,_pr); } break; } } }   // profil kartını bloğun BAŞINA
      i=j+1;
    }
    XE._galeriUygula(arr);
  };
  // Bir KARTA (bölüm/havuz) pos KONUMUNA parça ekle. tur: baslik/metin/link/gorsel. ekstra={b64,mime}.
  XE._parcaEkle = function(i, tur, ekstra, pos){
    var b=XE.belge.birimler[i]; if(!b||!b.item) return;
    XE._pushUndo();
    if(!b.item.parcalar) b.item.parcalar=[];
    if(pos==null || pos<0 || pos>b.item.parcalar.length) pos=b.item.parcalar.length;
    if(tur==='baslik'){ b.item.h2_sil=false; b.item.h2_override=''; b.h2=''; XE._ovSet(i); XE._ciz(); setTimeout(function(){ try{ var _he=document.querySelector('#editor-root .ed-card[data-i="'+i+'"] .ed-h2'); if(_he){ _he.focus(); } }catch(_){} }, 40); return; }   // [BAŞLIK EKLE] h2_sil temizle + BOŞ başlık alanı (b.h2='') -> satır yeniden görünür + odaklan (metin/link gibi "+"-ile ekle)
    if(tur==='panoSlot'){
      // #3: pano görseli INLINE yapıştırma yuvası (popup YOK) -> boş gorsel işaretçisi ekle; _ciz onu
      // odaklı yapıştırma kutusu çizer, kullanıcı oraya Ctrl+V yapınca görsel dolar ("metin ekler gibi").
      var _gi0=-1; for(var _g0=0;_g0<b.item.parcalar.length;_g0++){ if(b.item.parcalar[_g0].tur==='gorsel'){ _gi0=_g0; break; } }
      if(_gi0<0){ b.item.parcalar.splice(pos,0,{tur:'gorsel'}); _gi0=pos; }   // yoksa boş yuva ekle
      b.item._panoBekle=true; b.item._panoBekleP=_gi0;   // _ciz paste kutusunu odaklasın
      XE._ovSet(i); XE._ciz(); return;
    }
    if(tur==='gorselSlot'){
      // [ÇOKLU GÖRSEL] HER ZAMAN yeni BOŞ görsel parçası ekle (üst üste yığılabilsin); _ciz kutuyu
      // çizer (Ctrl+V + 📁 PC-seç) ve o parçayı odaklar. Görsel o PARÇANIN b64'üne yazılır.
      // ÖNCE: birincil görsel (item.image_b64 — eklenti/kazıma/eski) bir parçada "yüzüyorsa" onu O PARÇAYA
      // PİNLE -> yeni kutu ÜSTE de ALTA da eklense birincil görsel kaymaz/çalınmaz. (image_b64+XLocalImages
      // DURUR -> reload güvenli; edGorselHarita/birimGorselleri pinli birincili çift kullanmaz.)
      if(cokluGorselAcik() && b.item.image_b64){
        var _pin=-1; for(var _pp=0;_pp<b.item.parcalar.length;_pp++){ if(b.item.parcalar[_pp].tur==='gorsel' && !b.item.parcalar[_pp].b64){ _pin=_pp; break; } }
        if(_pin>=0){ b.item.parcalar[_pin].b64=b.item.image_b64; b.item.parcalar[_pin].mime=b.item.image_mime||'image/jpeg'; }
      }
      b.item.parcalar.splice(pos,0,{tur:'gorsel'});
      b.item._panoBekle=true; b.item._panoBekleP=pos;   // yeni eklenen kutuyu odakla
      XE._ovSet(i); XE._ciz(); return;
    }
    if(tur==='gorsel'){ if(!(ekstra&&ekstra.b64)) return; b.item.image_b64=ekstra.b64; b.item.image_mime=ekstra.mime||'image/png';
      // B2/FIX-IMG-RACE: birleşik manuel öğenin görseli SENKRON olarak XLocalImages'a (sentetik link anahtarı)
      // yazılır -> ardından gelen havuz yeniden-fetch/kaydet görseli kaçırmaz (sunucuya GİTMEZ, yerel kalır).
      if(edManual(b.item.link) && window.XLocalImages && window.XLocalImages.put){
        try{ window.XLocalImages.put(b.item.link, 'data:'+b.item.image_mime+';base64,'+b.item.image_b64, b.item.image_mime); }catch(e){}
      }
      var gi=-1; for(var gg=0;gg<b.item.parcalar.length;gg++){ if(b.item.parcalar[gg].tur==='gorsel'){ gi=gg; break; } }
      if(gi>=0){ var g=b.item.parcalar.splice(gi,1)[0]; if(gi<pos) pos--; b.item.parcalar.splice(pos,0,g); }
      else { b.item.parcalar.splice(pos,0,{tur:'gorsel'}); }
      XE._ovSet(i); XE._ciz(); return;
    }
    // [SORUN 2] Kullanıcının EKLEDİĞİ link parçasını işaretle (_ekLink) -> asıl (eklenti/kazıma) linkiyle karışmaz;
    // boş kalır, item.link'e düşmez. KONUMDAN BAĞIMSIZ (görsel üstüne/altına eklense de asıl link yerinde kalır).
    var yeni = (tur==='metin') ? {tur:'metin', id:yeniId(), metin:''} : (tur==='link') ? {tur:'link', url:'', _ekLink:true} : null;
    if(!yeni) return;
    b.item.parcalar.splice(pos,0,yeni); XE._ovSet(i); XE._ciz();
    if(tur==='metin'){ var el=document.querySelector('#editor-root .ed-card[data-i="'+i+'"] .ed-metin[data-p="'+pos+'"]'); if(el){ el.scrollIntoView({block:'center'}); el.focus(); } }
  };
  // [ÇOKLU GÖRSEL] Bir görsel parçasına görsel yaz (Ctrl+V ve 📁 PC-seç ortak yolu). Çoklu AÇIKSA görsel
  // O PARÇANIN b64'üne (parcalar'da -> overlay/snapshot ile kalıcı). KAPALIYSA eski: öğenin image_b64'ü + XLocalImages.
  XE._gorselParcaYaz = function(bi, pp, b64, mime){
    var b=XE.belge.birimler[bi]; if(!b||!b.item) return;
    XE._pushUndo();
    mime=mime||'image/png';
    if(cokluGorselAcik() && b.item.parcalar && b.item.parcalar[pp] && b.item.parcalar[pp].tur==='gorsel'){
      // [ÇOĞALMA FIX 25 Ara] Parça DÜZENLEMEDEN ÖNCE kendi b64'ü YOKSA BİRİNCİL görseli (item.image_b64 ↔ havuz/
      // XLocalImages images[link]) gösteriyordu. Yalnız parçaya yazınca orijinal XLocalImages[link]'te KALIR -> kaydedilen
      // raporun images[link]=orijinal + parça.b64=düzenlenen taşır -> ÖNİZLEME (_buildPreview) İKİSİNİ de gösterir
      // ("önceki + sonraki"). FIX: parça birincili gösteriyorduysa birincili + XLocalImages'i de düzenlenene güncelle
      // (tek kaynak). Kendi b64'ü olan (çok-görselde eklenen AYRI görsel) parça düzenlemesi birincili BOZMAZ.
      var _oncekiOwn=b.item.parcalar[pp].b64||'';
      var _ef=''; try{ var _hm=edGorselHarita(b.item); _ef=(_hm[pp]&&_hm[pp].b64)||''; }catch(_){}
      var _birincildi=(!_oncekiOwn && b.item.image_b64 && _ef===b.item.image_b64);
      b.item.parcalar[pp].b64=b64; b.item.parcalar[pp].mime=mime;   // parçanın kendi görseli
      if(_birincildi){
        b.item.image_b64=b64; b.item.image_mime=mime;
        if(b.item.link && window.XLocalImages && window.XLocalImages.put){ try{ window.XLocalImages.put(b.item.link, 'data:'+mime+';base64,'+b64, mime); }catch(_){} }   // önizleme/kayıt kaynağı da güncellensin -> çift görünmesin
      }
    } else {
      b.item.image_b64=b64; b.item.image_mime=mime;
      if(edManual(b.item.link) && window.XLocalImages && window.XLocalImages.put){ try{ window.XLocalImages.put(b.item.link, 'data:'+mime+';base64,'+b64, mime); }catch(_){} }
    }
    b.item._panoBekle=false; b.item._panoBekleP=null;
    XE._ovSet(bi); XE._ciz();
  };
  // [ÇOKLU GÖRSEL] Bir görsel parçasını editörden SİL (manuel eklenen VE eklenti/kazıma görseli).
  // Parça kendi b64'ünü taşıyorsa yalnız parça kaldırılır. Birincil görseli (item.image_b64 — eklenti/
  // kazıma/eski) kullanıyorsa item.image_b64 + XLocalImages de temizlenir (tekrar enjekte edilip GERİ GELMESİN).
  XE._gorselSil = function(bi, pp){
    var b=XE.belge.birimler[bi]; if(!b||!b.item||!b.item.parcalar) return;
    var p=b.item.parcalar[pp]; if(!p || p.tur!=='gorsel') return;
    XE._pushUndo();
    // Bu parça BİRİNCİL görseli (item.image_b64 — eklenti/kazıma/eski) GERÇEKTEN mi kullanıyor?
    // = kendi b64'ü YOK + item.image_b64 VAR + kendisinden ÖNCE b64'süz görsel parçası YOK (birincili
    // İLK b64'süz görsel parçası alır; edGorselHarita ikizi). Aksi halde (ör. görselin ALTINA eklenen
    // BOŞ KUTU) birincile DOKUNMA -> yalnız o boş parçayı kaldır (eklenti görseli silinmesin).
    var usesPrimary=false;
    if(b.item.image_b64){
      // Birincil görsel (item.image_b64) bir parçaya PİNLİ mi? (part.b64===image_b64)
      var pinIdx=-1; for(var r=0;r<b.item.parcalar.length;r++){ if(b.item.parcalar[r].tur==='gorsel' && b.item.parcalar[r].b64===b.item.image_b64){ pinIdx=r; break; } }
      if(pinIdx>=0){ usesPrimary=(pinIdx===pp); }   // PİNLİ: yalnız O parçayı silmek birincili temizler (boş kutu silinince DOKUNMA)
      else if(!p.b64){                               // PİNSİZ: YÜZEN birincil = ilk b64'süz görsel parçası
        var oncekiBosGorsel=false;
        for(var q=0;q<pp;q++){ var pq=b.item.parcalar[q]; if(pq && pq.tur==='gorsel' && !pq.b64){ oncekiBosGorsel=true; break; } }
        usesPrimary=!oncekiBosGorsel;
      }
    }
    if(usesPrimary){
      b.item.image_b64=''; b.item.image_mime='';
      if(b.item.link && window.XLocalImages && window.XLocalImages.remove){ try{ window.XLocalImages.remove(b.item.link); }catch(_){} }
    }
    b.item.parcalar.splice(pp,1);   // görsel parçasını kaldır
    XE._ovSet(bi); XE._ciz();
  };
  // [GÖRSEL HİZA] Bir görsel parçasının hizasını ayarla (Sol/Orta/Sağ). v boş -> override kaldır (genel g_align miras).
  XE._gorselHiza = function(bi, pp, v){
    if(!gorselHizaAcik()) return;
    var b=XE.belge.birimler[bi]; if(!b||!b.item||!b.item.parcalar) return;
    var p=b.item.parcalar[pp]; if(!p || p.tur!=='gorsel') return;
    XE._pushUndo();
    if(v==='center'||v==='right'||v==='left'){ p.align=v; } else { try{ delete p.align; }catch(_){ p.align=''; } }
    XE._ovSet(bi); XE._dirty=true; XE._ciz();
  };
  // [GÖRSEL HİZA] Seçilen hizayı TÜM görsellere uygula: genel g_align'ı yaz (per-rapor editorStyle'a gider) +
  // her görselin parça override'ını temizle -> hepsi genel hizayı izler ("en üstten").
  XE._gorselHizaTum = function(v){
    if(!gorselHizaAcik()) return;
    v=(v==='center'||v==='right')?v:'left';
    XE._pushUndo();
    var el=document.getElementById('g_align'); if(el){ el.value=v; }
    if(typeof window.xSaveStyles==='function'){ try{ window.xSaveStyles(); }catch(_){} }
    (XE.belge.birimler||[]).forEach(function(b, bi){
      if(!b || !b.item || !b.item.parcalar) return;
      var vardi=false;
      b.item.parcalar.forEach(function(pp){ if(pp && pp.tur==='gorsel' && pp.align!=null){ try{ delete pp.align; }catch(_){ pp.align=''; } vardi=true; } });
      if(vardi) XE._ovSet(bi);
    });
    try{ window.__xPoolDirty=true; }catch(_){}
    XE._dirty=true; XE._ciz();
  };
  // ============== GÖRSEL DÜZENLEYİCİ (Kırp + Yazı + Ok + Dikdörtgen + Kalem) 2026-11-10p ==============
  // Canvas tabanlı, HARİCİ KÜTÜPHANE YOK -> HTTP IP'de sorunsuz (yalnız rebuild). Kaydet -> _gorselParcaYaz
  // (geri-al'a dahil). Orijinal görsele KAYDEDENE kadar dokunulmaz. Bayrak x_gorsel_duzenle='0' -> kapalı.
  function _gorselDuzenleAcikMi(){ try{ return localStorage.getItem('x_gorsel_duzenle')!=='0'; }catch(_){ return true; } }
  XE._gorselDuzenleAc = function(bi, pp){
    if(!_gorselDuzenleAcikMi()) return;
    try{ var _b=(XE.belge.birimler||[])[bi]; var _pa=_b&&_b.item&&_b.item.parcalar&&_b.item.parcalar[pp]; if(_pa&&_pa.cizimKagidi){ XE._cizimKagidiAc(bi,pp); return; } }catch(_){}   // çizim kağıdı -> çizim editörü
    var dat=null; try{ dat=_gorselClipData(bi,pp); }catch(_){}
    if(!dat || !dat.b64){ try{ if(window.showToast) showToast('Görsel bulunamadı.','warning'); }catch(_){} return; }
    try{ var _gb=(XE.belge.birimler||[])[bi]; window.__xCkCur={ link:(_gb&&_gb.item&&_gb.item.link)||null, pp:pp, tur:'gorsel' }; }catch(_){}   // [F5 GERİ-YÜKLE] açık görsel editörünün parçası
    try{ window.__xSonDuzenlenenBi=bi; }catch(_){}   // [PAYLAŞ "BU SAYFA"] son düzenlenen birim
    var mime=dat.mime||'image/png';
    var im=new Image();
    im.onload=function(){ try{ _gdKur(bi, pp, im, mime); }catch(e){ try{ if(window.showToast) showToast('Düzenleyici açılamadı.','error'); }catch(_){} } };
    im.onerror=function(){ try{ if(window.showToast) showToast('Görsel yüklenemedi.','error'); }catch(_){} };
    im.src='data:'+mime+';base64,'+dat.b64;
  };
  // [PDF YAKALA] Yakalama tepsisi + 'Rapora ekle' modali GLOBAL modul (editorden bagimsiz -> editor kapansa/sayfa yenilense de kalir). Durum window.__xPdfYakTepsi + IndexedDB persist.
  if(!window.__xYak){
  window.__xYak=(function(){
    window.__xPdfYakTepsi=window.__xPdfYakTepsi||[];
    if(!document.getElementById('ed-yak-css')){ try{ var _ys=document.createElement('style'); _ys.id='ed-yak-css'; _ys.textContent='.ed-yak-dock{position:fixed;right:0;top:84px;z-index:5300;display:none;align-items:flex-start;transform:translateX(286px);transition:transform .22s ease;font-family:inherit;} .ed-yak-dock.genis{transform:translateX(0);} .ed-yak-dock.sol{right:auto;left:0;flex-direction:row-reverse;transform:translateX(-286px);} .ed-yak-dock.sol.genis{transform:translateX(0);} .ed-yak-dock.sol .ed-yak-tab{border-radius:0 11px 11px 0;box-shadow:5px 6px 20px rgba(0,0,0,.45);} .ed-yak-dock.sol .ed-yak-tepsi{border-radius:0 12px 12px 0;} .ed-yak-taraf{height:22px;width:24px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #3a4a5c;background:#1a2733;color:#cfe0f0;padding:0;} .ed-yak-taraf:hover{background:#243244;border-color:#1d9bf0;color:#fff;} .ed-yak-tab{width:34px;margin-top:10px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:13px 0;background:#17a34a;color:#fff;border-radius:11px 0 0 11px;cursor:pointer;box-shadow:-5px 6px 20px rgba(0,0,0,.45);user-select:none;} .ed-yak-dock.gal-drop .ed-yak-tab{box-shadow:-5px 6px 20px rgba(0,0,0,.45),0 0 0 3px rgba(29,155,240,.6);} .ed-yak-dock.gal-drop.sol .ed-yak-tab{box-shadow:5px 6px 20px rgba(0,0,0,.45),0 0 0 3px rgba(29,155,240,.6);} .ed-yak-dock.gal-drop-hover .ed-yak-tab{background:#1d9bf0;transform:scale(1.07);} .ed-yak-dock.gal-drop-hover .ed-yak-tepsi{outline:2px dashed #1d9bf0;outline-offset:-4px;} .ed-yak-tab-ikon{font-size:20px;line-height:1;width:24px;height:24px;display:flex;align-items:center;justify-content:center;} .ed-yak-tab-say{background:#fff;color:#128a3e;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;padding:0;box-sizing:border-box;} .ed-yak-tepsi{width:286px;max-height:calc(100vh - 94px);display:flex;flex-direction:column;background:#1c2733;border:1px solid #2f3e4e;border-radius:12px 0 0 12px;box-shadow:0 10px 32px rgba(0,0,0,.5);overflow:hidden;} .ed-yak-bas .ed-yak-modal-baslik{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .ed-yak-altlar .ed-yak-m-geri,.ed-yak-altlar .ed-yak-m-ekle{height:34px;width:100%;border:none;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;} .ed-yak-tepsi.acik{display:flex;} .ed-yak-bas{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px;font-size:12px;font-weight:700;color:#e7eef5;border-bottom:1px solid #2f3e4e;} .ed-yak-bas .ed-yak-say{background:#17a34a;color:#fff;border-radius:10px;padding:1px 7px;font-size:11px;} .ed-yak-araclar{display:inline-flex;gap:6px;align-items:center;margin-left:auto;} .ed-yak-tumsec,.ed-yak-tumsil{height:22px;padding:0 9px;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid #3a4a5c;background:#1a2733;color:#cfe0f0;white-space:nowrap;} .ed-yak-tumsec.acik{background:#17a34a;border-color:#17a34a;color:#fff;} .ed-yak-tumsil{border-color:#5a2f3a;color:#e9b8c2;} .ed-yak-tumsil:hover{background:#c0392b;border-color:#c0392b;color:#fff;} .ed-yak-liste{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:8px;} .ed-yak-item{position:relative;border:1px solid #33475a;border-radius:8px;overflow:hidden;background:#0f1824;cursor:grab;flex:0 0 auto;} .ed-yak-item.suruk{opacity:.4;} .ed-yak-item.pasif img{opacity:.38;} .ed-yak-sec{position:absolute;top:4px;left:4px;width:22px;height:22px;border:2px solid #cfd8e2;border-radius:6px;background:rgba(10,16,22,.72);color:#fff;font-size:13px;font-weight:700;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;} .ed-yak-sec.acik{background:#17a34a;border-color:#17a34a;} .ed-yak-item.ins-ust{box-shadow:0 -4px 0 -1px #1d9bf0;} .ed-yak-item.ins-alt{box-shadow:0 4px 0 -1px #1d9bf0;} .ed-yak-item.hover-box{outline:2px solid #1d9bf0;outline-offset:-2px;} .ed-yak-imgwrap{width:100%;display:flex;justify-content:center;background:#0f1824;} .ed-yak-item img{display:block;max-width:100%;max-height:360px;width:auto;height:auto;pointer-events:none;} .ed-yak-imgwrap.ed-yak-metinwrap{display:block;padding:10px 12px;} .ed-yak-metin-rozet{display:inline-flex;align-items:center;gap:4px;margin-bottom:6px;font-size:10px;font-weight:700;color:#8fb4d8;background:#17273a;border:1px solid #2a4a66;border-radius:6px;padding:2px 7px;letter-spacing:.3px;} .ed-yak-metin-bas{display:block;font-weight:700;color:#e7eef5;margin-bottom:3px;} .ed-yak-metin-on{font-size:11.5px;line-height:1.5;color:#c3d2e0;max-height:132px;overflow:hidden;white-space:normal;word-break:break-word;display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;} .ed-yak-sil{position:absolute;top:4px;right:4px;width:22px;height:22px;border:none;border-radius:50%;background:rgba(10,16,22,.82);color:#fff;font-size:15px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;} .ed-yak-sil:hover{background:#c0392b;} .ed-yak-no{position:absolute;bottom:4px;left:4px;background:rgba(10,16,22,.78);color:#cdd8e3;font-size:10px;border-radius:5px;padding:1px 5px;} .ed-yak-olustur{margin:0;height:36px;border:none;border-radius:9px;background:#17a34a;color:#fff;font-size:13px;font-weight:700;cursor:pointer;} .ed-yak-olustur:hover{background:#148540;} .ed-yak-olustur:disabled{opacity:.5;cursor:default;} .ed-yak-bos{padding:14px 11px;font-size:11px;color:#8aa0b3;text-align:center;line-height:1.45;} .ed-yak-bar{position:fixed;z-index:5250;display:none;align-items:center;gap:8px;transform:translateX(-50%);} .ed-yak-bar.acik{display:inline-flex;} .ed-yak-ogesec{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 16px;border:1px solid #3a4a5c;border-radius:10px;background:#1c2733;color:#dbe6f0;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35);} .ed-yak-ogesec:hover{background:#243244;} .ed-yak-ogesec.aktif{background:#1d9bf0;border-color:#1d9bf0;color:#fff;} .ed-yak-ekle{display:none;align-items:center;gap:7px;height:38px;padding:0 22px;border:none;border-radius:10px;background:#17a34a;color:#fff;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4);} .ed-yak-ekle.acik{display:inline-flex;} .ed-yak-ekle:hover{background:#148540;} .ed-yak-altlar{display:flex;flex-direction:column;gap:6px;margin:8px;} .ed-yak-olustur,.ed-yak-ekle-rapor,.ed-yak-bu{white-space:nowrap;} .ed-yak-bu{height:36px;border:none;border-radius:9px;background:#1d9bf0;color:#fff;font-size:13px;font-weight:700;cursor:pointer;overflow:hidden;text-overflow:ellipsis;} .ed-yak-bu:hover{background:#1a8cd8;} .ed-yak-bu:disabled{opacity:.5;cursor:default;} .ed-yak-ekle-rapor{height:34px;border:1px solid #3a506a;border-radius:9px;background:#1a2733;color:#cfe0f0;font-size:13px;font-weight:600;cursor:pointer;} .ed-yak-ekle-rapor:hover{background:#223040;} .ed-yak-ekle-rapor:disabled{opacity:.5;cursor:default;} .ed-yak-modal{position:fixed;inset:0;z-index:5400;display:none;background:rgba(6,10,15,.28);} .ed-yak-modal.acik{display:block;} .ed-yak-modal-panel{position:fixed;width:340px;max-width:92vw;max-height:80vh;display:flex;flex-direction:column;background:#141d27;border:1px solid #2b3a4a;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.55);overflow:hidden;} .ed-yak-modal-bas{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 16px;border-bottom:1px solid #2b3a4a;color:#e7eef5;font-size:15px;font-weight:700;} .ed-yak-modal-bas .kapat{border:none;background:transparent;color:#9fb2c4;font-size:20px;cursor:pointer;line-height:1;padding:0 4px;} .ed-yak-modal-govde{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;} .ed-yak-modal-bos{padding:22px 12px;text-align:center;color:#8aa0b3;font-size:12px;line-height:1.5;} .ed-yak-rapor-sat{display:flex;align-items:center;gap:10px;padding:11px 12px;border:1px solid #2b3a4a;border-radius:10px;background:#1a2733;color:#dbe6f0;cursor:pointer;text-align:left;} .ed-yak-rapor-sat:hover{background:#223040;border-color:#3a506a;} .ed-yak-rapor-sat .ad{flex:1;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .ed-yak-rapor-sat .meta{font-size:11px;color:#8aa0b3;flex:none;} .ed-yak-konum{padding:7px 12px;border:1px dashed #3a4a5c;border-radius:8px;background:#121b24;color:#9fb2c4;font-size:12px;cursor:pointer;text-align:center;} .ed-yak-konum:hover{border-color:#1d9bf0;color:#cfe4f5;} .ed-yak-konum.secili{border-style:solid;border-color:#17a34a;background:rgba(23,163,74,.16);color:#dff3e6;font-weight:600;} .ed-yak-oge-onizle{display:flex;align-items:center;gap:8px;padding:5px 10px;color:#aebccb;font-size:12px;} .ed-yak-oge-onizle img{width:30px;height:30px;object-fit:cover;border-radius:5px;border:1px solid #2b3a4a;flex:none;} .ed-yak-oge-onizle .baslik{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;} .ed-yak-modal-alt{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;border-top:1px solid #2b3a4a;} .ed-yak-modal-alt button{height:36px;padding:0 18px;border-radius:9px;border:none;font-size:13px;font-weight:700;cursor:pointer;} .ed-yak-m-geri{background:#263543;color:#cdd8e3;} .ed-yak-m-ekle{background:#17a34a;color:#fff;} .ed-yak-m-ekle:disabled{opacity:.5;cursor:default;}'; (document.head||document.documentElement).appendChild(_ys); }catch(_){} }  // [PDF YAKALA] tepsi CSS'i global head'e (editor kapaliyken de uygulanir)
    var _suruk=null,_dropPos=null,_view='ana',_hedefId=null,_hedefAd='',_hedefRec=null,_pos=null,_daraltT=null,_disTik=false;
    var _dbP=null;
    function _dbOpen(){ if(_dbP) return _dbP; _dbP=new Promise(function(res,rej){ try{ var r=indexedDB.open('goruntux_yakala',1); r.onupgradeneeded=function(){ try{ r.result.createObjectStore('t'); }catch(_){} }; r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; }catch(e){ rej(e); } }); return _dbP; }
    function _persist(){ try{ _dbOpen().then(function(db){ try{ var tx=db.transaction('t','readwrite'); tx.objectStore('t').put((window.__xPdfYakTepsi||[]).slice(),'current'); }catch(_){} }).catch(function(){}); }catch(_){} }
    function _restore(){ return _dbOpen().then(function(db){ return new Promise(function(res){ try{ var tx=db.transaction('t','readonly'); var g=tx.objectStore('t').get('current'); g.onsuccess=function(){ res(g.result||[]); }; g.onerror=function(){ res([]); }; }catch(_){ res([]); } }); }).catch(function(){ return []; }); }
    function _secSay(){ var a=window.__xPdfYakTepsi||[],n=0; for(var i=0;i<a.length;i++){ if(a[i]&&a[i].sec!==false)n++; } return n; }
    function _indTemizle(b){ try{ b.querySelectorAll('.ed-yak-item.ins-ust, .ed-yak-item.ins-alt, .ed-yak-item.hover-box').forEach(function(x){ x.classList.remove('ins-ust','ins-alt','hover-box'); }); }catch(_){} }
    // ---- dock (sağ kenar; mouse gelince açılır, dışına tık/ayrılınca kenara girer) ----
    function _genislet(){ if(_daraltT){ clearTimeout(_daraltT); _daraltT=null; } var d=document.querySelector('.ed-yak-dock'); if(d) d.classList.add('genis'); }
    function _daralt(){ if(_daraltT){ clearTimeout(_daraltT); _daraltT=null; } var d=document.querySelector('.ed-yak-dock'); if(d) d.classList.remove('genis'); if(_view!=='ana'){ _view='ana'; _ciz(); } }
    function _daraltPlanla(){ if(_daraltT) clearTimeout(_daraltT); _daraltT=setTimeout(_daralt,450); }
    // [GALERİ -> TEPSİ] Galeri/Sırala ekranından kart/küme sürükleyip tepsiye bırakma. Boş tepside dock gizli olur ->
    // drag sırasında dock'u drop-hedefi olarak göster; bırakılmazsa (ve tepsi boşsa) geri gizle. Marker='application/x-gx-galtray'.
    function _galTrayMarkerVar(e){ try{ var t=e.dataTransfer&&e.dataTransfer.types; if(!t) return false; for(var i=0;i<t.length;i++){ if(t[i]==='application/x-gx-galtray') return true; } return false; }catch(_){ return false; } }
    function _galDropModAc(){ try{
      var d=_dockEl();
      var _dsync=true; try{ _dsync=(localStorage.getItem('x_raf_dock_sync')!=='0'); }catch(_){}
      if(_dsync){
        try{ _ciz(); }catch(_){}   // [RAF HAYALET FIX] paneli ACMADAN once guncel rafi ciz -> bayat (silinmis) DOM temizlensin / guncel ogeler gelsin
        var arr=window.__xPdfYakTepsi||[];
        if(!arr.length){   // bos raf: _ciz paneli gizledi + icini temizledi -> galeri drop HEDEFI olarak YINE de goster + bos mesaj (hayalet 7 yerine)
          try{ var _pn=d.querySelector('.ed-yak-tepsi'); var _gv=_pn&&_pn.querySelector('.ed-yak-liste'); if(_gv && !_gv.querySelector('.ed-yak-bos')){ var _bo=document.createElement('div'); _bo.className='ed-yak-bos'; _bo.textContent='Rafa eklemek için buraya bırak'; _gv.appendChild(_bo); } var _ts=d.querySelector('.ed-yak-tab-say'); if(_ts) _ts.textContent='0'; }catch(_){}
        }
      }
      d.style.display='flex'; d.classList.add('gal-drop');
    }catch(_){} }
    function _galDropModKapat(){ try{ var d=document.querySelector('.ed-yak-dock'); if(d){ d.classList.remove('gal-drop','gal-drop-hover'); } _ciz(); }catch(_){} }
    try{ window.__xGalTrayDropAc=_galDropModAc; window.__xGalTrayDropKapat=_galDropModKapat; }catch(_){}
    // [TEPSİ TARAFI] sağ (varsayılan) / sol — localStorage x_yak_sol; dock'a .sol sınıfı (CSS ayna).
    function _solMu(){ try{ return localStorage.getItem('x_yak_sol')==='1'; }catch(_){ return false; } }
    function _tarafUygula(){ var d=document.querySelector('.ed-yak-dock'); if(d) d.classList.toggle('sol', _solMu()); }
    function _tarafAyarla(sol){ try{ localStorage.setItem('x_yak_sol', sol?'1':'0'); }catch(_){} _tarafUygula(); try{ _ciz(); }catch(_){} }
    // [TEPSİ TARAFI] Yeşil tab'ı SERT sağa/sola çek -> dock o tarafa geçer (ok butonu YOK). Eşik 45px; pointer-capture.
    function _tarafSuruklemeKur(tab){
      tab.addEventListener('pointerdown', function(e){
        if(e.button!=null && e.button!==0) return;
        var sx=e.clientX;
        try{ tab.setPointerCapture(e.pointerId); }catch(_){}
        function bitir(ev){
          tab.removeEventListener('pointerup', bitir); tab.removeEventListener('pointercancel', bitir);
          try{ tab.releasePointerCapture(e.pointerId); }catch(_){}
          var dx=((ev&&ev.clientX!=null)?ev.clientX:sx)-sx;
          if(Math.abs(dx)>=45){ var sol=(dx<0); if(sol!==_solMu()) _tarafAyarla(sol); }   // sola çekiş->sol, sağa çekiş->sağ
        }
        tab.addEventListener('pointerup', bitir); tab.addEventListener('pointercancel', bitir);
      });
    }
    function _dockEl(){
      var d=document.querySelector('.ed-yak-dock'); if(d) return d;
      d=document.createElement('div'); d.className='ed-yak-dock'; d.style.display='none';
      var tab=document.createElement('div'); tab.className='ed-yak-tab';
      var ti=document.createElement('span'); ti.className='ed-yak-tab-ikon'; ti.textContent='⧉'; tab.appendChild(ti);
      var ts=document.createElement('span'); ts.className='ed-yak-tab-say'; ts.textContent='0'; tab.appendChild(ts);
      try{ _tarafSuruklemeKur(tab); }catch(_){}   // [TEPSİ TARAFI] tab'ı sert sağa/sola çek -> yer değiştir
      d.appendChild(tab);
      var panel=document.createElement('div'); panel.className='ed-yak-tepsi';
      var bas=document.createElement('div'); bas.className='ed-yak-bas'; panel.appendChild(bas);
      var govde=document.createElement('div'); govde.className='ed-yak-liste'; panel.appendChild(govde);
      var alt=document.createElement('div'); alt.className='ed-yak-altlar'; panel.appendChild(alt);
      d.appendChild(panel);
      tab.addEventListener('mouseenter', _genislet);   // [TEPSİ AÇILIŞ] yalnız YEŞİL tab'a gelince aç (tüm dock-sütununa değil)
      d.addEventListener('mouseleave', function(){ if(_view==='ana') _daraltPlanla(); });
      // [GALERİ -> TEPSİ] Galeri kart/küme sürüklemesini dock üzerine bırak -> tepsiye taşı (sağ-tık "Tepsiye taşı" motoruyla AYNI).
      // ⚠dropEffect='move' OLMALI: galeri dragstart effectAllowed='move' -> 'copy' ile UYUMSUZ (tarayıcı drop'u reddeder, drop
      // olayı HİÇ tetiklenmez, dragend 'none' ile biter). dragenter'da da preventDefault (bazı tarayıcılar drop için şart).
      d.addEventListener('dragenter', function(e){ if(!_galTrayMarkerVar(e)) return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} d.classList.add('gal-drop-hover'); _genislet(); });
      d.addEventListener('dragover', function(e){ if(!_galTrayMarkerVar(e)) return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} d.classList.add('gal-drop-hover'); _genislet(); });
      d.addEventListener('dragleave', function(e){ if(!_galTrayMarkerVar(e)) return; try{ if(!d.contains(e.relatedTarget)) d.classList.remove('gal-drop-hover'); }catch(_){} });
      d.addEventListener('drop', function(e){ if(!_galTrayMarkerVar(e)) return; e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} d.classList.remove('gal-drop-hover'); var u=window.__xGalTepsiSuruk; window.__xGalTepsiSuruk=null; if(u && u.length){ try{ if(window.__xEdTepsiyeTasiCoklu) window.__xEdTepsiyeTasiCoklu(u); }catch(_){} } });
      if(!_disTik){ _disTik=true; document.addEventListener('mousedown', function(e){ var dk=document.querySelector('.ed-yak-dock'); if(dk && dk.classList.contains('genis') && !dk.contains(e.target)){ _daralt(); } }, true); }
      document.body.appendChild(d); try{ _tarafUygula(); }catch(_){}   // [TEPSİ TARAFI] kayıtlı sağ/sol uygula
      try{ if(window.__xEdStilEnjekte) window.__xEdStilEnjekte(); }catch(_){} try{ if(window.__xEdTooltipKur) window.__xEdTooltipKur(); }catch(_){}   // [YAKALAMA TEPSİSİ] editör CSS'ini (#ed-tip) global enjekte et SONRA temalı tooltip (editör açılmasa da çalışsın)
      return d;
    }
    // ---- render yönlendirici ----
    function _ciz(){
      var arr=window.__xPdfYakTepsi||[]; var d=_dockEl();
      var ts=d.querySelector('.ed-yak-tab-say'); if(ts) ts.textContent=String(arr.length);
      if(!arr.length){
        var _dsync0=true; try{ _dsync0=(localStorage.getItem('x_raf_dock_sync')!=='0'); }catch(_){}
        if(_dsync0){ try{ var _p0=d.querySelector('.ed-yak-tepsi'); if(_p0){ ['.ed-yak-bas','.ed-yak-liste','.ed-yak-altlar'].forEach(function(s){ var _n=_p0.querySelector(s); if(_n){ while(_n.firstChild) _n.removeChild(_n.firstChild); } }); } }catch(_){} }   // [RAF HAYALET FIX] bos rafta paneli SADECE gizlemek yetmez; ic DOM (kart/sayac/buton) oylece durur -> galeri surukleme _galDropModAc paneli _ciz'siz acinca SILINMIS ogeler hayalet gibi gorunuyordu. Ic icerigi (baslik+liste+butonlar) TEMIZLE ki gizli panelde bayat DOM kalmasin. Bayrak x_raf_dock_sync=0 -> eski (temizlemez).
        d.style.display='none'; d.classList.remove('genis'); _view='ana'; try{ _persist(); }catch(_){} return;
      }
      d.style.display='flex';
      var panel=d.querySelector('.ed-yak-tepsi');
      var bas=panel.querySelector('.ed-yak-bas'), govde=panel.querySelector('.ed-yak-liste'), alt=panel.querySelector('.ed-yak-altlar');
      var _scKoru=0; try{ _scKoru=govde.scrollTop||0; }catch(_){}   // [SCROLL KORU] liste yeniden kurulunca scroll 0'a düşüyordu -> seçim/sil tepeye zıplatıyordu; koru
      while(bas.firstChild) bas.removeChild(bas.firstChild);
      while(govde.firstChild) govde.removeChild(govde.firstChild);
      while(alt.firstChild) alt.removeChild(alt.firstChild);
      if(_view==='rapor') _cizRapor(bas,govde,alt);
      else if(_view==='konum') _cizKonum(bas,govde,alt);
      else _cizAna(bas,govde,alt);
      try{ govde.scrollTop=_scKoru; }catch(_){}
      try{ requestAnimationFrame(function(){ try{ govde.scrollTop=_scKoru; }catch(_){} }); }catch(_){}   // görsel-yükleme sonrası layout için ikinci kez
      try{ _persist(); }catch(_){}
    }
    // [YAKALAMA TEPSİSİ] Aktif rapor AUTHORITATIVE kaynağı = x_active_report_id (localStorage; routing ile AYNI sinyal).
    // window.__xActiveReportName/Slug bellekte BAYAT kalabilir (rapor kapanınca global temizlenmezse); id boşsa aktif rapor YOK.
    // Kullanıcı kanıtı: sayfa yenileyince düzeliyor (global sıfırlanıp id ile tutarlanıyor) -> authoritative kaynak id olmalı.
    function _aktifRapor(){ var id=''; try{ id=localStorage.getItem('x_active_report_id')||''; }catch(_){}
      if(!id) return {id:'',ad:'',slug:''};
      return {id:id, ad:((typeof window.__xActiveReportName==='string')?window.__xActiveReportName.trim():''), slug:(window.__xActiveReportSlug||'')}; }
    // [SÜRÜKLE-BIRAK] Çoklu seçimde "deste" drag-image (istiflenmiş kart + sayı rozeti); offscreen DOM.
    // [TEK SÜRÜKLE] Tek görsel = temiz görsel + İNCE YEŞİL çerçeve (tik/× overlay YOK).
    function _tekDragImg(b64, mime, txt){
      var d=document.getElementById('x-tray-dragimg'); if(d) d.remove();
      d=document.createElement('div'); d.id='x-tray-dragimg';
      if(b64 && String(b64).length){
        d.style.cssText='position:fixed;top:-9999px;left:-9999px;pointer-events:none;z-index:-1;border:2px solid #17a34a;border-radius:8px;overflow:hidden;background:#0f1824;box-shadow:0 6px 18px rgba(0,0,0,.45);line-height:0;';
        var im=document.createElement('img'); im.src='data:'+(mime||'image/png')+';base64,'+b64; im.style.cssText='display:block;max-width:150px;max-height:150px;width:auto;height:auto;'; d.appendChild(im);
      } else {
        // [RAF METİN] görselsiz öğe -> metin kartı drag-image (kırık <img> yerine)
        d.style.cssText='position:fixed;top:-9999px;left:-9999px;pointer-events:none;z-index:-1;border:2px solid #17a34a;border-radius:8px;overflow:hidden;background:#0f1824;box-shadow:0 6px 18px rgba(0,0,0,.45);width:170px;max-height:110px;padding:10px 12px;font:600 12px/1.45 sans-serif;color:#c3d2e0;';
        d.textContent=(txt&&String(txt).trim())?String(txt).trim().slice(0,160):'¶ Metin bölümü';
      }
      document.body.appendChild(d); return d;
    }
    // [ÇOKLU SÜRÜKLE] Deste = GERÇEK görseller istiflenir (ilk 3) + sayı rozeti; her kart ince yeşil çerçeve.
    function _desteDragImg(payload){
      var d=document.getElementById('x-tray-dragimg'); if(d) d.remove();
      d=document.createElement('div'); d.id='x-tray-dragimg';
      var n=payload.length, gc=Math.min(3,n);
      d.style.cssText='position:fixed;top:-9999px;left:-9999px;pointer-events:none;z-index:-1;width:'+(118+(gc-1)*10)+'px;height:'+(108+(gc-1)*9)+'px;';
      for(var k=gc-1;k>=0;k--){ var o=payload[k]||{}; var c=document.createElement('div'); c.style.cssText='position:absolute;left:'+(k*10)+'px;top:'+(k*9)+'px;width:110px;height:100px;border:2px solid #17a34a;border-radius:8px;overflow:hidden;background:#0f1824;box-shadow:0 4px 12px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;line-height:0;';
        if(o.b64){ var im=document.createElement('img'); im.src='data:'+(o.mime||'image/png')+';base64,'+o.b64; im.style.cssText='max-width:110px;max-height:100px;width:auto;height:auto;display:block;'; c.appendChild(im); }
        d.appendChild(c); }
      var badge=document.createElement('div'); badge.textContent=String(n); badge.style.cssText='position:absolute;right:0;top:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#17a34a;color:#fff;font:700 12px sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.5);z-index:5;'; d.appendChild(badge);
      document.body.appendChild(d); return d;
    }
    function _desteDragImgTemizle(){ var d=document.getElementById('x-tray-dragimg'); if(d) d.remove(); }
    // [RAF METİN ÖNİZLEME] Görselsiz (yalnız metin/link) rafa taşınan bölüm için kırık <img> yerine METİN önizlemesi.
    // Başlık (varsa) + parçalardaki metin/link düz-metne indirgenip birleştirilir (HTML etiketleri temizlenir).
    function _rafOgeMetin(oge){
      var _parts=[]; try{
        var _pc=(oge && oge.oge && oge.oge.parcalar) || [];
        for(var _k=0;_k<_pc.length;_k++){ var _p=_pc[_k]; if(!_p) continue;
          if((_p.tur==='metin'||_p.tur==='baslik') && _p.metin){ var _tx=String(_p.metin).replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/\s+/g,' ').trim(); if(_tx) _parts.push(_tx); }
          else if(_p.tur==='link' && _p.url){ var _u=String(_p.url).trim(); if(_u) _parts.push(_u); }
        }
      }catch(_){}
      return _parts.join(' — ');
    }
    // [RAF LB SENK] Raftan silinen öğenin tam-ekran (lightbox) önizlemesi öksüz kalmasın -> o src gösteriliyorsa kapat.
    // src biçimi çift-tık açılışıyla (dblclick) BİREBİR aynı olmalı: 'data:'+mime+';base64,'+b64.
    function _ogeSrc(o){ return o?('data:'+(o.mime||'image/png')+';base64,'+o.b64):''; }
    function _rafLbKapatEger(srcler){
      try{
        if(localStorage.getItem('x_raf_lb_oto_kapat')==='0') return;   // bayrak: '0' -> otomatik kapatma kapalı
        var cur=window.__xEdLightboxSrc; if(!cur) return;
        if(srcler && srcler.indexOf(cur)>=0 && typeof window.__xEdLightboxKapat==='function') window.__xEdLightboxKapat();
      }catch(_){}
    }
    function _cizAna(bas,govde,alt){
      var arr=window.__xPdfYakTepsi||[];
      var t=document.createElement('span'); t.textContent='Raftakiler'; bas.appendChild(t);
      var say=document.createElement('span'); say.className='ed-yak-say'; say.textContent=String(arr.length); bas.appendChild(say);
      // [TEPSİ ARAÇLAR] Tümünü seç (toggle) + Tümünü sil
      var _ara=document.createElement('div'); _ara.className='ed-yak-araclar';
      var _tumSecili=(arr.length>0 && _secSay()===arr.length);
      var _bsec=document.createElement('button'); _bsec.type='button'; _bsec.className='ed-yak-tumsec'+(_tumSecili?' acik':''); _bsec.textContent='Tümü'; _bsec.title=_tumSecili?'Tüm seçimi kaldır':'Tümünü seç';
      _bsec.addEventListener('click',function(e){ e.stopPropagation(); var a=window.__xPdfYakTepsi||[]; var hepsi=(a.length>0 && _secSay()===a.length); for(var k=0;k<a.length;k++){ if(a[k]) a[k].sec=!hepsi; } _ciz(); });
      _ara.appendChild(_bsec);
      var _bsil=document.createElement('button'); _bsil.type='button'; _bsil.className='ed-yak-tumsil'; _bsil.textContent='Tümünü sil'; _bsil.title='Rafı boşalt';
      _bsil.addEventListener('click',function(e){ e.stopPropagation(); var a=window.__xPdfYakTepsi||[]; if(!a.length) return; var _temizle=function(){ var _all=(window.__xPdfYakTepsi||[]).map(_ogeSrc); window.__xPdfYakTepsi=[]; _ciz(); _rafLbKapatEger(_all); }; if(typeof window.xConfirm==='function'){ window.xConfirm('Raftaki '+a.length+' görseli tamamen sil?',{title:'Tümünü sil',okText:'Sil',danger:true}).then(function(ok){ if(ok) _temizle(); }); } else { if(window.confirm('Raftaki '+a.length+' görseli sil?')) _temizle(); } });
      _ara.appendChild(_bsil);
      bas.appendChild(_ara);
      for(var i=0;i<arr.length;i++){ (function(ix){
        var _secli=(arr[ix].sec!==false);
        var it=document.createElement('div'); it.className='ed-yak-item'+(_secli?'':' pasif'); it.setAttribute('draggable','true'); it.setAttribute('data-ix',String(ix));
        var iw=document.createElement('div'); iw.className='ed-yak-imgwrap';   // [TEPSİ] görsel ORİJİNAL boyutta; taşarsa kutu-içi scrollbar
        if(arr[ix].b64 && String(arr[ix].b64).length){
          var img=document.createElement('img'); img.src='data:'+(arr[ix].mime||'image/png')+';base64,'+arr[ix].b64; iw.appendChild(img);
        } else {
          // [RAF METİN] görselsiz (yalnız metin) bölüm -> kırık görsel yerine metin önizleme
          iw.classList.add('ed-yak-metinwrap');
          var _rz=document.createElement('span'); _rz.className='ed-yak-metin-rozet'; _rz.textContent='¶ Metin'; iw.appendChild(_rz);
          var _mbas=(arr[ix].title!=null?String(arr[ix].title):'').trim();
          if(_mbas){ var _mb=document.createElement('span'); _mb.className='ed-yak-metin-bas'; _mb.textContent=_mbas; iw.appendChild(_mb); }
          var _mp=document.createElement('div'); _mp.className='ed-yak-metin-on'; _mp.textContent=_rafOgeMetin(arr[ix])||'(metin bölümü)'; iw.appendChild(_mp);
        }
        it.appendChild(iw);
        var chk=document.createElement('button'); chk.type='button'; chk.className='ed-yak-sec'+(_secli?' acik':''); chk.title=_secli?'Seçili — eklenecek':'Seçili değil';
        if(_secli){ var _sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); _sv.setAttribute('viewBox','0 0 24 24'); _sv.setAttribute('width','14'); _sv.setAttribute('height','14'); var _pa=document.createElementNS('http://www.w3.org/2000/svg','path'); _pa.setAttribute('d','M5 12.5l4 4 10-10'); _pa.setAttribute('fill','none'); _pa.setAttribute('stroke','#fff'); _pa.setAttribute('stroke-width','2.6'); _pa.setAttribute('stroke-linecap','round'); _pa.setAttribute('stroke-linejoin','round'); _sv.appendChild(_pa); chk.appendChild(_sv); }   // [PDF YAKALA] normal düz tik (SVG çizgi)
        chk.addEventListener('click',function(e){ e.stopPropagation(); var a=window.__xPdfYakTepsi||[]; if(a[ix]) a[ix].sec=(a[ix].sec===false); _ciz(); }); it.appendChild(chk);
        var no=document.createElement('span'); no.className='ed-yak-no'; no.textContent=String(ix+1); it.appendChild(no);
        var sil=document.createElement('button'); sil.className='ed-yak-sil'; sil.type='button'; sil.textContent='×'; sil.title='Kaldır';
        sil.addEventListener('click',function(e){ e.stopPropagation(); var a=window.__xPdfYakTepsi||[]; var _ds=_ogeSrc(a[ix]); a.splice(ix,1); _ciz(); _rafLbKapatEger([_ds]); }); it.appendChild(sil);   // [RAF LB SENK] silinen öğe önizlemede açıksa tam-ekranı kapat
        it.addEventListener('dragstart',function(e){
          if(e.target && e.target.closest && e.target.closest('.ed-yak-sec,.ed-yak-sil')){ e.preventDefault(); return; }   // [FIX] seçim(✓)/sil(×) butonundan drag BAŞLATMA (tıklarken kazara reorder/tepeye-atma olmasın)
          _suruk=ix; _dropPos=null; it.classList.add('suruk');
          var a=window.__xPdfYakTepsi||[]; var secili=a.filter(function(x){ return x && x.sec!==false; });
          var payload=(a[ix] && a[ix].sec!==false && secili.length>0) ? secili : (a[ix]?[a[ix]]:[]);   // sürüklenen seçiliyse TÜM seçili set; değilse yalnız o
          window.__xTraySuruk=payload;   // [SÜRÜKLE-BIRAK] dış hedefler (editör/panel havuz) buradan okur
          try{ e.dataTransfer.effectAllowed='copyMove'; e.dataTransfer.setData('text/plain',String(ix)); e.dataTransfer.setData('application/x-gx-tray','1'); }catch(_){}
          try{ var gi=(payload.length>1)?_desteDragImg(payload):_tekDragImg(payload[0]&&payload[0].b64, payload[0]&&payload[0].mime, payload[0]&&_rafOgeMetin(payload[0])); if(gi) e.dataTransfer.setDragImage(gi,24,24); }catch(_){}   // tek=temiz görsel+yeşil çerçeve, çoklu=gerçek-görselli deste; görselsiz=metin kartı
        });
        it.addEventListener('dragend',function(){ it.classList.remove('suruk'); _indTemizle(govde); try{ window.__xTraySuruk=null; }catch(_){} _desteDragImgTemizle(); });
        it.addEventListener('dragover',function(e){ e.preventDefault(); if(_suruk==null) return; var r=it.getBoundingClientRect(); var rel=(e.clientY-r.top)/Math.max(1,r.height); _indTemizle(govde); if(rel<0.3){ _dropPos=ix; it.classList.add('ins-ust'); } else if(rel>0.7){ _dropPos=ix+1; it.classList.add('ins-alt'); } else { _dropPos=ix+1; it.classList.add('hover-box'); } });
        it.addEventListener('dragleave',function(){ it.classList.remove('ins-ust','ins-alt','hover-box'); });
        it.addEventListener('drop',function(e){ e.preventDefault(); _indTemizle(govde); var from=_suruk,pos=_dropPos; _suruk=null; _dropPos=null; if(from==null||pos==null) return; var a=window.__xPdfYakTepsi||[]; if(from<0||from>=a.length) return; var m=a.splice(from,1)[0]; var ins=(pos>from)?pos-1:pos; ins=Math.max(0,Math.min(ins,a.length)); a.splice(ins,0,m); _ciz(); });
        it.addEventListener('dblclick',function(e){ e.stopPropagation(); try{ var _src='data:'+(arr[ix].mime||'image/png')+';base64,'+arr[ix].b64; if(typeof window.__xEdLightboxAc==='function') window.__xEdLightboxAc(_src,null); }catch(_){} });   // [TEPSİ] çift-tık -> bölüm kartı gibi önizleme (Görsel Düzenle YOK)
        govde.appendChild(it);
      })(i); }
      var _ns=_secSay();
      var _aktifAd=_aktifRapor().ad;   // [YAKALAMA TEPSİSİ] id boşsa '' -> "Bu Rapora Ekle" ÇIKMAZ (bayat __xActiveReportName'e GÜVENME)
      if(_aktifAd){ var bu=document.createElement('button'); bu.type='button'; bu.className='ed-yak-bu'; bu.disabled=!_ns; bu.textContent='Bu Rapora Ekle'+(_ns?(' ('+_ns+')'):''); bu.title='Açık rapora ekle: '+_aktifAd; bu.addEventListener('click',_buRaporaEkle); alt.appendChild(bu); }
      var ob=document.createElement('button'); ob.type='button'; ob.className='ed-yak-olustur'; ob.disabled=!_ns; ob.textContent='Rapor Oluştur'+(_ns?(' ('+_ns+')'):''); ob.addEventListener('click',_raporOlustur); alt.appendChild(ob);
      var re=document.createElement('button'); re.type='button'; re.className='ed-yak-ekle-rapor'; re.disabled=!_ns; re.textContent='Başka Rapora Ekle'+(_ns?(' ('+_ns+')'):''); re.addEventListener('click',_raporaEkleAc); alt.appendChild(re);
    }
    function _geriBtn(alt){ var g=document.createElement('button'); g.type='button'; g.className='ed-yak-m-geri'; g.textContent='← Geri'; g.addEventListener('click',function(){ _view='ana'; _ciz(); }); alt.appendChild(g); }
    function _cizRapor(bas,govde,alt){
      var t=document.createElement('span'); t.className='ed-yak-modal-baslik'; t.textContent='Hangi rapora? ('+_secSay()+')'; bas.appendChild(t);
      _geriBtn(alt);
      var yuk=document.createElement('div'); yuk.className='ed-yak-modal-bos'; yuk.textContent='Raporlar yükleniyor…'; govde.appendChild(yuk);
      Promise.resolve(window.XSavedReports&&window.XSavedReports.whenReady?window.XSavedReports.whenReady():null).then(function(){ return window.XSavedReports.list(); }).then(function(list){
        if(_view!=='rapor') return;
        while(govde.firstChild) govde.removeChild(govde.firstChild);
        var aktifSlug=_aktifRapor().slug;   // [YAKALAMA TEPSİSİ] aktif rapor yoksa hiçbir raporu listeden dışlama
        var uygun=(list||[]).filter(function(mt){ return !(aktifSlug && mt.slug===aktifSlug); });
        if(!uygun.length){ var bo=document.createElement('div'); bo.className='ed-yak-modal-bos'; bo.textContent=(list&&list.length)?'Başka (açık olmayan) rapor yok. Yeni için “Rapor Oluştur”.':'Henüz kayıtlı rapor yok.'; govde.appendChild(bo); return; }
        uygun.forEach(function(mt){ var row=document.createElement('button'); row.type='button'; row.className='ed-yak-rapor-sat'; var ad=document.createElement('span'); ad.className='ad'; ad.textContent=mt.name||'(adsız rapor)'; row.appendChild(ad); var meta=document.createElement('span'); meta.className='meta'; meta.textContent=((mt.itemCount||0)+' bölüm'); row.appendChild(meta); row.addEventListener('click',function(){ _raporSec(mt); }); govde.appendChild(row); });
      }).catch(function(){ if(_view!=='rapor') return; while(govde.firstChild) govde.removeChild(govde.firstChild); var e=document.createElement('div'); e.className='ed-yak-modal-bos'; e.textContent='Raporlar okunamadı.'; govde.appendChild(e); });
    }
    function _raporSec(mt){ if(!mt) return; _hedefId=mt.id; _hedefAd=mt.name||'rapor'; _hedefRec=null; _pos=null; _view='konum'; _ciz();
      window.XSavedReports.get(mt.id).then(function(rec){ _hedefRec=rec||null; if(_view==='konum') _ciz(); }).catch(function(){ _hedefRec=null; if(_view==='konum') _ciz(); });
    }
    function _cizKonum(bas,govde,alt){
      var t=document.createElement('span'); t.className='ed-yak-modal-baslik'; t.textContent='Nereye? · '+(_hedefAd||'rapor'); bas.appendChild(t);
      _geriBtn(alt);
      if(!_hedefRec){ var y=document.createElement('div'); y.className='ed-yak-modal-bos'; y.textContent='Rapor okunuyor…'; govde.appendChild(y); return; }
      var items=(_hedefRec.items||[]); if(_pos==null) _pos=items.length;
      function kb(idx,et){ var b=document.createElement('div'); b.className='ed-yak-konum'+(idx===_pos?' secili':''); b.textContent=et; b.setAttribute('data-pos',String(idx)); b.addEventListener('click',function(){ _pos=idx; govde.querySelectorAll('.ed-yak-konum').forEach(function(x){ x.classList.toggle('secili',parseInt(x.getAttribute('data-pos'),10)===_pos); }); var ek=alt.querySelector('.ed-yak-m-ekle'); if(ek) ek.disabled=false; }); return b; }
      govde.appendChild(kb(0,'⌃ En başa'));
      for(var i=0;i<items.length;i++){ var it=items[i],mime=it.image_mime||'image/jpeg'; var oge=document.createElement('div'); oge.className='ed-yak-oge-onizle'; if(it.image_b64){ var im=document.createElement('img'); im.src='data:'+mime+';base64,'+it.image_b64; oge.appendChild(im); } var bs=document.createElement('span'); bs.className='baslik'; bs.textContent=(it.title&&String(it.title).trim())?String(it.title).trim():(it.image_b64?'(görsel)':'(içerik '+(i+1)+')'); oge.appendChild(bs); govde.appendChild(oge); govde.appendChild(kb(i+1,(i===items.length-1)?'⌄ En sona':'↳ buraya')); }
      if(!items.length){ var bo=document.createElement('div'); bo.className='ed-yak-modal-bos'; bo.textContent='Rapor boş — görseller başa eklenecek.'; govde.appendChild(bo); }
      var ek=document.createElement('button'); ek.type='button'; ek.className='ed-yak-m-ekle'; ek.textContent='Ekle'; ek.disabled=(_pos==null||!_hedefRec); ek.addEventListener('click',_raporaEkleUygula); alt.appendChild(ek);
    }
    function _raporaEkleAc(){ if(!_secSay()) return; if(!(window.XSavedReports&&window.XSavedReports.list)){ if(window.showToast) window.showToast('Rapor bileşeni hazır değil (sayfayı yenileyin).','danger'); return; } _view='rapor'; _genislet(); _ciz(); }
    // [TEPSİYE TAŞI — geri-commit] 'oge' taşıyan tepsi öğesi = TAM bölüm. Görsel = oge.image_b64; overlay (parcalar +
    // override'lar) kurulur -> editör/Word bölümü AYNEN yeniden kurar. normLink anahtarı save-okuyucu xOvKey ile AYNI.
    function _ogeImgB64(o){ return (o && o.oge && o.oge.image_b64) ? o.oge.image_b64 : (o?o.b64:''); }
    function _ogeOverlayKur(link, oge){
      try{ if(!oge) return;
        var nk=(window.XLocalImages && window.XLocalImages.normLink)?window.XLocalImages.normLink(link):String(link||'');
        window.__xEditorOverlay=window.__xEditorOverlay||{byLink:{},style:null}; if(!window.__xEditorOverlay.byLink) window.__xEditorOverlay.byLink={};
        window.__xEditorOverlay.byLink[nk]={ parcalar:(oge.parcalar?JSON.parse(JSON.stringify(oge.parcalar)):[]), h2:(oge.h2_override!=null?String(oge.h2_override):null), h2sil:(oge.h2_sil?1:0), grup:(oge.group_override!=null?String(oge.group_override):null), h1over:(oge.h1_override!=null?String(oge.h1_override):null), h1ov:(oge.h1_ov||null), h2ov:(oge.h2_ov||null) };
      }catch(_){}
    }
    // saved-report (its/yeni) zengin item: oge varsa parcalar+override; yoksa eski tek-görsel.
    function _ogeItem(o, _bl, mime){
      if(o && o.oge){ var g=o.oge; var it2={ title:(g.title!=null?String(g.title):(o.title||'')), link:_bl, image_b64:(g.image_b64||o.b64||''), image_mime:(g.image_mime||mime), parcalar:(g.parcalar?JSON.parse(JSON.stringify(g.parcalar)):[]) };
        if(g.h2_override!=null) it2.h2_override=g.h2_override; if(g.group_override!=null) it2.group_override=g.group_override; if(g.h1_override!=null) it2.h1_override=g.h1_override; if(g.h1_ov) it2.h1_ov=g.h1_ov; if(g.h2_ov) it2.h2_ov=g.h2_ov; return it2; }
      return { title:(o&&o.title!=null?String(o.title):''), link:_bl, image_b64:(o?o.b64:''), image_mime:mime };
    }
    function _raporOlustur(){
      var arr=(window.__xPdfYakTepsi||[]).filter(function(x){ return x && x.sec!==false; }); if(!arr.length) return;
      if(!window.XSavedReports || !window.XSavedReports.save){ if(window.showToast) window.showToast('Rapor bileşeni hazır değil (sayfayı yenileyin).','danger'); return; }
      var nk=(window.XLocalImages && window.XLocalImages.normLink) ? window.XLocalImages.normLink : function(x){ return String(x||''); };
      var its=[],images={};
      for(var i=0;i<arr.length;i++){ var uid=(window.generateUUID?window.generateUUID():(Date.now().toString(36)+Math.random().toString(36).slice(2))); var mime=arr[i].mime||'image/png'; var _bl=(arr[i].link&&String(arr[i].link).trim())?String(arr[i].link).trim():('xmanual://pdfyak-'+uid); var _bt=(arr[i].title!=null)?String(arr[i].title):''; its.push(_ogeItem(arr[i],_bl,mime)); var _ib=_ogeImgB64(arr[i]); images[nk(_bl)]={ dataUrl:'data:'+mime+';base64,'+_ib, mime:mime }; }   // [YAKALAMA TEPSİSİ] oge varsa TAM bölüm (parcalar); yoksa sosyal başlık+link
      // [YAKALAMA TEPSİSİ] raftan yeni rapor adı = TEK KAYNAK merkezi damga xTarihSaatDamgasi() (ör. "12 Aralık 2026 01-52-04"); eski 'PDF Yakalama'/aktif-rapor öneki kaldırıldı. window. ile çağır (bu fonksiyon X_EDITOR_JS dışında), ulaşılamazsa birebir aynı inline fallback.
      var name=(typeof window.xTarihSaatDamgasi==='function') ? window.xTarihSaatDamgasi() : (function(){ var d=new Date(), _p=function(n){ return ('0'+n).slice(-2); }, _a=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']; return d.getDate()+' '+_a[d.getMonth()]+' '+d.getFullYear()+' '+_p(d.getHours())+'-'+_p(d.getMinutes())+'-'+_p(d.getSeconds()); })();
      var filename=(typeof window.xRaporDosyaAdi==='function') ? window.xRaporDosyaAdi(name) : (name+'.docx');
      var style=(typeof window.xBuildStyleOpts==='function') ? window.xBuildStyleOpts() : {};
      Promise.resolve(window.XSavedReports.whenReady ? window.XSavedReports.whenReady() : null).then(function(){ return window.XSavedReports.save({ name:name, items:its, images:images, blob:null, filename:filename, editorStyle:style, manualClusters:[] }); }).then(function(meta){
        window.__xPdfYakTepsi=(window.__xPdfYakTepsi||[]).filter(function(x){ return x && x.sec===false; }); _ciz();
        try{ if(window.renderSavedReports) window.renderSavedReports(); }catch(_){}   // [TEPSİ] yeni rapor panelde ANINDA görünsün (yenilemeden)
        if(window.showToast) window.showToast('Yeni rapor oluşturuldu: '+name+' — Raporlarım’da (açılmadı).','success');
      }).catch(function(err){ if(window.showToast) window.showToast('Rapor oluşturulamadı: '+((err&&err.message)||err),'danger'); });
    }
    // [TEKRAR UYARI] Raftan AÇIK rapora eklerken, linki raporda ZATEN olan öğeleri tespit et + kullanıcıya SOR (Yine de ekle /
    // Sadece yeniler / Vazgeç). Kullanıcı kararı; SESSİZ dedup YOK (geçmişte ince-öğe dedup GERÇEK veri kaybı yaptı -> kaldırıldı).
    function _yakNk(l){ try{ return (window.XLocalImages&&window.XLocalImages.normLink)?window.XLocalImages.normLink(l||''):String(l||''); }catch(_){ return String(l||''); } }
    function _yakRaporLinkSeti(){ return fetch('/api/pool/data').then(function(r){ return r.json(); }).then(function(pd){ var set={}; ((pd&&pd.items)||[]).forEach(function(it){ var l=(it&&it.link)?String(it.link).trim():''; if(l) set[_yakNk(l)]=true; }); _yakBelgeLinkEkle(set); return set; }).catch(function(){ var set={}; try{ _yakBelgeLinkEkle(set); }catch(_){} return set; }); }
    // [EDİTÖR AÇIK] Rapor içeriği editör BELGE'sinde (havuz belge'den sapmış olabilir -> dedup havuzu okursa duplicate kaçar, kullanıcı kanıtı: aynı tweet raporda 2 kez). Belge linklerini de kat.
    function _yakBelgeLinkEkle(set){ try{ var B=(window.XEditor && window.XEditor.belge && window.XEditor.belge.birimler)||[]; for(var i=0;i<B.length;i++){ var b=B[i]; var l=(b && b.item && b.item.link)?String(b.item.link).trim():''; if(l) set[_yakNk(l)]=true; } }catch(_){} }
    function _yakTekrarSuz(secItems){   // -> Promise<{devam:bool, ogeler:[...]}> (raporda zaten olanlar için sor)
      return _yakRaporLinkSeti().then(function(mevcut){
        var dup=[]; for(var i=0;i<secItems.length;i++){ var l=(secItems[i].link&&String(secItems[i].link).trim())?String(secItems[i].link).trim():''; if(l && mevcut[_yakNk(l)]) dup.push(secItems[i]); }
        if(!dup.length) return {devam:true, ogeler:secItems};   // tekrar yok -> normal
        var totN=secItems.length, dupN=dup.length;
        var msg=(dupN===totN) ? ((dupN===1?'Bu tweet':(dupN+' tweet'))+' raporda ZATEN var. Yine de ekleyeyim mi?') : (totN+' seçili tweetten '+dupN+'’i raporda ZATEN var. Nasıl devam edeyim?');
        if(typeof window.xDialog!=='function') return {devam:true, ogeler:secItems};   // dialog yoksa eski davranış (regresyon yok)
        return window.xDialog({ title:'Tekrar eden tweet', message:msg, okText:'Yine de ekle', thirdText:'Sadece yenileri ekle', cancelText:'Vazgeç' }).then(function(ans){
          if(ans===false) return {devam:false, ogeler:[]};         // Vazgeç
          if(ans===true) return {devam:true, ogeler:secItems};     // Yine de ekle (kopyayla)
          var yeni=[]; for(var j=0;j<secItems.length;j++){ if(dup.indexOf(secItems[j])<0) yeni.push(secItems[j]); }   // 'third' = Sadece yeniler
          if(!yeni.length){ if(window.showToast) window.showToast('Eklenecek yeni tweet yok (hepsi zaten raporda).','warning'); return {devam:false, ogeler:[]}; }
          return {devam:true, ogeler:yeni};
        });
      });
    }
    function _buRaporaEkle(){
      var arr=(window.__xPdfYakTepsi||[]).filter(function(x){ return x && x.sec!==false; }); if(!arr.length) return;
      var ad=_aktifRapor().ad;   // [YAKALAMA TEPSİSİ] authoritative (id boşsa '' -> "Önce bir rapor açın")
      if(!ad){ if(window.showToast) window.showToast('Önce bir rapor açın — bu buton AÇIK rapora ekler.','danger'); return; }
      if(!(window.XLocalImages && window.XLocalImages.put)){ if(window.showToast) window.showToast('Yerel görsel deposu hazır değil (sayfayı yenileyin).','danger'); return; }
      _yakTekrarSuz(arr).then(function(k){ if(!k.devam || !k.ogeler.length) return; _buRaporaEkleUygula(k.ogeler, ad); });   // [TEKRAR UYARI] önce sor
    }
    function _buRaporaEkleUygula(arr, ad){
      var items=[];
      for(var i=0;i<arr.length;i++){ var uid=(window.generateUUID?window.generateUUID():(Date.now().toString(36)+Math.random().toString(36).slice(2))); var mime=arr[i].mime||'image/png'; var _bl=(arr[i].link&&String(arr[i].link).trim())?String(arr[i].link).trim():('xmanual://pdfyak-'+uid); var _bt=(arr[i].title!=null)?String(arr[i].title):''; var _ib=_ogeImgB64(arr[i]); try{ window.XLocalImages.put(_bl,'data:'+mime+';base64,'+_ib,mime); }catch(_){} items.push({ title:_bt, link:_bl }); _ogeOverlayKur(_bl, arr[i].oge); }   // [YAKALAMA TEPSİSİ] başlık+link; oge varsa overlay (parcalar) de kurulur
      try{ if(window.xForceTrayBaselineEkle) window.xForceTrayBaselineEkle(items.map(function(it){ return it.link; })); }catch(_){}   // [ÇATIŞMA FİX] eklenen linkler force-tray baseline'ına -> divert bunları GERİ rafa çekmesin (bulk'tan ÖNCE, sync)
      fetch('/api/manual/bulk', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ items:items, local:true })}).then(function(r){ return r.json(); }).then(function(res){
        if(!res || res.status!=='success'){ throw new Error((res&&res.message)||'havuza eklenemedi'); }
        try{ window.__xPoolDirty=true; }catch(_){}
        try{ if(typeof window.refreshStatus==='function') window.refreshStatus(); }catch(_){}
        try{ if(typeof window.xOtoKayitPlanla==='function') window.xOtoKayitPlanla(); }catch(_){}
        window.__xPdfYakTepsi=(window.__xPdfYakTepsi||[]).filter(function(x){ return arr.indexOf(x)<0; }); _ciz();   // [TEKRAR UYARI] SADECE eklenenleri raftan düşür (atlanan tekrarlar + seçilmeyenler kalır)
        try{ if(window.renderSavedReports) window.renderSavedReports(); }catch(_){}   // [TEPSİ] liste anında tazelensin
        try{ var _em=document.getElementById('editorModal'); if(_em && _em.classList.contains('active') && window.XEditor && window.XEditor.ac && typeof window.xForceTrayMi==='function' && window.xForceTrayMi()){ Promise.resolve(window.XEditor.ac({})).catch(function(){}); } }catch(_){}   // [FORCE-TRAY CASE 3] poll re-plan force-tray'de KAPALI -> "Bu Rapora Ekle" eklenenleri editörde göstermek için AÇIKÇA yeniden kur
        if(window.showToast) window.showToast(items.length+' görsel “'+ad+'” raporuna eklendi.','success');
      }).catch(function(err){ if(window.showToast) window.showToast('Eklenemedi: '+((err&&err.message)||err),'danger'); });
    }
    // [SÜRÜKLE-BIRAK] Tepsi öğelerini (gerçek nesne dizisi) AÇIK raporun havuzuna insertIndex KONUMUNA ekler.
    // _buRaporaEkle motoruyla aynı (görsel yerel + /api/manual/bulk) ama SONRASINDA order_links ile tam o konuma dizer.
    // bulk havuza SONA ekler -> yeni öğeler = havuzun son N'i (konum-tabanlı; link çakışmasına bağışık).
    function _tepsidenHavuzaEkle(ogeler, insertIndex){
      var ar=_aktifRapor(); if(!ar.id){ if(window.showToast) window.showToast('Önce bir rapor açın — sürükle-bırak AÇIK rapora ekler.','danger'); return Promise.resolve(false); }
      if(!ogeler || !ogeler.length) return Promise.resolve(false);
      if(!(window.XLocalImages && window.XLocalImages.put)){ if(window.showToast) window.showToast('Yerel görsel deposu hazır değil (sayfayı yenileyin).','danger'); return Promise.resolve(false); }
      return _yakTekrarSuz(ogeler).then(function(k){ if(!k.devam || !k.ogeler.length) return false; return _tepsidenHavuzaEkleUygula(k.ogeler, insertIndex); });   // [TEKRAR UYARI] önce sor; atlananlar rafta kalır
    }
    function _tepsidenHavuzaEkleUygula(ogeler, insertIndex){
      var items=[], yeniSay=ogeler.length;
      // [RAFTAN BAŞLIKSIZ SABİT] blok-ortası tespiti: bırakma boşluğu (insertIndex) bir hesabın bloğunun TAM
      // ORTASINDA mı? (önceki + sonraki kartın __native hesabı AYNI) ve bırakılan öğe o hesaba ait DEĞİL mi?
      // Öyleyse öğeye group_override sentinel ('\u0002pin') yaz -> gruplama onu bırakıldığı yere BAŞLIKSIZ
      // sabitler + host hesabı O NOKTADA böler; ayrıca engellemeyen bir uyarı (toast) göster. Kenar/uç/aynı-hesap
      // bırakmada pin YOK (eski davranış). Bayrak x_pin_basliksiz='0' -> tamamen kapalı.
      var _pinBasOn=true; try{ _pinBasOn=(localStorage.getItem('x_pin_basliksiz')!=='0'); }catch(e){}
      var _blokOrta=false, _blokAcct='', _blokLabel='';
      try{
        var _em=document.getElementById('editorModal');
        var _B=(window.XEditor&&window.XEditor.belge&&window.XEditor.belge.birimler)||[];
        if(_pinBasOn && _em && _em.classList.contains('active') && insertIndex>0 && insertIndex<_B.length){
          var _bOn=_B[insertIndex-1], _bSo=_B[insertIndex];
          var _n1=(_bOn&&_bOn.item&&_bOn.item.__native)||'', _n2=(_bSo&&_bSo.item&&_bSo.item.__native)||'';
          if(_n1 && _n1===_n2){ _blokOrta=true; _blokAcct=_n1; _blokLabel=String((_bOn.h2||_bOn.grupBaslik||'')).replace(/^\d+\.\s*/,'').trim(); }
        }
      }catch(e){}
      function _ayniHesapMi(lk, acct){ try{ if(!acct) return false; var l=String(lk||'').toLowerCase(); var a=String(acct).toLowerCase().replace(/^(fb|tt|yt):/,'').replace(/^@+/,''); if(!a) return false; return l.indexOf(a)!==-1; }catch(e){ return false; } }
      var _nkOv=(window.XLocalImages&&window.XLocalImages.normLink)?window.XLocalImages.normLink:function(x){return String(x||'');};
      var _pinN=0;
      for(var i=0;i<ogeler.length;i++){ var o=ogeler[i]; var uid=(window.generateUUID?window.generateUUID():(Date.now().toString(36)+Math.random().toString(36).slice(2))); var mime=o.mime||'image/png'; var _bl=(o.link&&String(o.link).trim())?String(o.link).trim():('xmanual://pdfyak-'+uid); var _bt=(o.title!=null)?String(o.title):''; var _ib=_ogeImgB64(o); try{ window.XLocalImages.put(_bl,'data:'+mime+';base64,'+_ib,mime); }catch(_){} items.push({ title:_bt, link:_bl }); _ogeOverlayKur(_bl, o.oge);
        // [RAFTAN BAŞLIKSIZ SABİT] foreign-hesap + blok-ortası + gerçek link -> sentinel (başlıksız sabit)
        if(_pinBasOn && _blokOrta && _bl.indexOf('xmanual://')!==0 && !_ayniHesapMi(_bl, _blokAcct)){
          try{ var _ov=window.__xEditorOverlay||(window.__xEditorOverlay={byLink:{},style:null}); if(!_ov.byLink)_ov.byLink={}; var _ok=_nkOv(_bl); _ov.byLink[_ok]=Object.assign({}, _ov.byLink[_ok]||{}, {grup:'\u0002pin'}); _pinN++; }catch(_){}
        }
      }   // [SÜRÜKLE-BIRAK] oge varsa overlay (parcalar) de kurulur
      if(_pinN>0 && window.showToast){ try{ window.showToast((_blokLabel?('"'+_blokLabel+'" '):'')+'bölümünün arasına başlıksız eklendi (farklı hesaba ait).','info'); }catch(_){} }
      try{ if(window.xForceTrayBaselineEkle) window.xForceTrayBaselineEkle(items.map(function(it){ return it.link; })); }catch(_){}   // [ÇATIŞMA FİX] sürükle-bırakla eklenen linkler baseline'a -> divert geri çekmesin
      return fetch('/api/manual/bulk', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ items:items, local:true })}).then(function(r){ return r.json(); }).then(function(res){
        if(!res || res.status!=='success'){ throw new Error((res&&res.message)||'havuza eklenemedi'); }
        return fetch('/api/pool/data').then(function(r){ return r.json(); }).then(function(pd){
          var tum=((pd&&pd.items)||[]).map(function(x){ return x.link||''; });
          var kesim=Math.max(0, tum.length-yeniSay);
          var mevcut=tum.slice(0,kesim), yeni=tum.slice(kesim);   // yeni eklenenler = SON N (bulk append)
          var N=Math.max(0, Math.min(insertIndex, mevcut.length));
          var order=mevcut.slice(0,N).concat(yeni, mevcut.slice(N));
          return fetch('/api/manual/reorder', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ order_links:order })}).then(function(r){ return r.json(); });
        });
      }).then(function(){
        window.__xPdfYakTepsi=(window.__xPdfYakTepsi||[]).filter(function(x){ return ogeler.indexOf(x)<0; });   // bırakılan GERÇEK nesneleri tepsiden düşür
        try{ window.__xPoolDirty=true; }catch(_){}
        try{ if(typeof window.refreshStatus==='function') window.refreshStatus(); }catch(_){}
        try{ if(typeof window.xOtoKayitPlanla==='function') window.xOtoKayitPlanla(); }catch(_){}
        try{ _ciz(); }catch(_){}
        try{ if(window.renderSavedReports) window.renderSavedReports(); }catch(_){}
        try{ var _em=document.getElementById('editorModal'); if(_em && _em.classList.contains('active') && window.XEditor && window.XEditor.ac && typeof window.xForceTrayMi==='function' && window.xForceTrayMi()){ Promise.resolve(window.XEditor.ac({})).catch(function(){}); } }catch(_){}   // [FORCE-TRAY CASE 3] poll re-plan kapalı -> sürükle-bırak eklenenleri editörde göstermek için açıkça yeniden kur
        if(window.showToast) window.showToast(items.length+' görsel rapora eklendi (sürükle-bırak).','success');
        return true;
      }).catch(function(err){ if(window.showToast) window.showToast('Eklenemedi: '+((err&&err.message)||err),'danger'); return false; });
    }
    try{ window.__xTepsidenHavuzaEkle=_tepsidenHavuzaEkle; }catch(_){}   // panel (HTML_TEMPLATE) + editör drop köprüsü
    function _raporaEkleUygula(){
      var rec=_hedefRec,pos=_pos,id=_hedefId,ad=_hedefAd; var arr=(window.__xPdfYakTepsi||[]).filter(function(x){ return x && x.sec!==false; });
      if(!rec || pos==null || id==null || !arr.length) return;
      var nk=(window.XLocalImages && window.XLocalImages.normLink) ? window.XLocalImages.normLink : function(x){ return String(x||''); };
      var items=(rec.items||[]).slice(); var images=Object.assign({}, rec.images||{}); var yeni=[];
      for(var i=0;i<arr.length;i++){ var uid=(window.generateUUID?window.generateUUID():(Date.now().toString(36)+Math.random().toString(36).slice(2))); var mime=arr[i].mime||'image/png'; var _bl=(arr[i].link&&String(arr[i].link).trim())?String(arr[i].link).trim():('xmanual://pdfyak-'+uid); var _bt=(arr[i].title!=null)?String(arr[i].title):''; yeni.push(_ogeItem(arr[i],_bl,mime)); var _ib=_ogeImgB64(arr[i]); images[nk(_bl)]={ dataUrl:'data:'+mime+';base64,'+_ib, mime:mime }; }   // [YAKALAMA TEPSİSİ] oge varsa TAM bölüm (parcalar); yoksa başlık+link
      var ins=Math.max(0, Math.min(pos, items.length)); var yeniItems=items.slice(0,ins).concat(yeni, items.slice(ins));
      Promise.resolve(window.XSavedReports.whenReady?window.XSavedReports.whenReady():null).then(function(){ return window.XSavedReports.save({ id:id, name:null, items:yeniItems, images:images, blob:null, filename:(rec.filename||''), editorStyle:(rec.editorStyle||null), manualClusters:(rec.manualClusters||[]), pdfs:(rec.pdfs||{}) }); }).then(function(){
        window.__xPdfYakTepsi=(window.__xPdfYakTepsi||[]).filter(function(x){ return x && x.sec===false; }); _view='ana'; _ciz(); _daralt();
        try{ if(window.renderSavedReports) window.renderSavedReports(); }catch(_){}   // [TEPSİ] liste anında tazelensin (bölüm sayısı güncellensin)
        if(window.showToast) window.showToast(arr.length+' görsel “'+(ad||'rapor')+'” raporuna eklendi (açılmadı).','success');
      }).catch(function(err){ if(window.showToast) window.showToast('Eklenemedi: '+((err&&err.message)||err),'danger'); });
    }
    function _yakInit(){ try{ _restore().then(function(arr){ if(arr && arr.length){ window.__xPdfYakTepsi=arr; try{ _ciz(); }catch(_){} } }); }catch(_){} }
    if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', _yakInit); } else { _yakInit(); }
    return { ciz:_ciz, persist:_persist };
  })();
  }

  function _gdKur(bi, pp, img0, mime, opts){
    opts=opts||{};
    var _cz=!!opts.cizim, _pdf=!!opts.pdfSayfa, _pdfKey=opts.pdfKaynakKey||null, _pdfNo=opts.pdfSayfaNo||0, _cizgili=!!opts.cizgili, _kareli=!!opts.kareli, _onKaydet=opts.onKaydet, _gorselKaydet=opts.gorselKaydet, _imgC={};   // [ÇİZİM KAĞIDI] mod bayrakları (_pdf=PDF sayfasi: cizgili/kareli yok + taban opak + margin yok; _cizgili/_kareli defter) + görsel-obje önbelleği
    var _mdSess=null, _mdCv=null, _mdYuk=false, _mdHata=false, _mdInp=null, _mdHover=null, _mdHoverEl=null, _mdHoverTip='txt';   // [PDF DÜZENLE] analiz oturumu (metin grp + görsel imgs) + örnekleme-canvas + durum + hover DOM kutusu + hover tipi (txt/img renk) (yalnız _pdf)
    function _ckMarginEf(){ return _pdf ? {mx:0,my:0} : _ckMargin(baseW,baseH); }   // [PDF MOTORU] PDF sayfasinda kenar bosluk YOK (tam sayfa); koordinat clamp/hizalama/kirpma bunu kullanir (yoksa uzun sayfada ust-margin tiklamalari tek y'ye sikisir = "tek yeri duzenler")
    var _vurguRenk='#ffe100', _hlDrag=null, _hlPrevEl=null;   // [PDF VURGU] fosforlu renk (varsayilan sari) + aktif surukleme {s,e} (obj-uzayi noktalar) + hafif DOM onizleme katmani (ciz() YOK -> uzun sayfada akici)
    var _pdfHiBase=null, _pdfHiW=0, _pdfHiTmr=null, _pdfHiBusy=false;   // [PDF ZOOM NET] yakinlastiginca PDF sayfasini o anki cozunurlukte YENIDEN render (vektorden); sadece GOSTERIM (stored b64/koordinat degismez); geçici -> kalici bellek yok
    var _ckPager=!!opts.ckPager, _ckGit=opts.ckGit, _ckSil=opts.ckSil, _ckHedef=opts.ckHedef, _ckIdx=(opts.ckIdx||0), _ckLen=(opts.ckLen||1), _ckDirty=false;   // [ÇİZİM PAGER] çok-sayfa gezinme: sol/sağ ok, son öğede sağ=+ekle; _ckSil=sayfa sil; _ckHedef=birleşik gezinmede prev/next hedef türü (bölüm->kapat+odak)
    // [ÇİZİM SINIRSIZ KAYDIRMA — x_ck_sonsuz] Dikey çizim kağıdı AŞAĞI doğru sınırsız uzayabilir: tuval yüksekliği = _ckSayfa × A4yüksekliği.
    // Çıktı (Word/PDF) her A4 bandını AYRI sayfaya raster-dilimler (tek-sayfa çizim ESKISI GIBI vektör kalır). YALNIZ DİKEY; yatayda tek A4.
    // Bayrak x_ck_sonsuz VARSAYILAN AÇIK (!=='0'); kapatmak için localStorage x_ck_sonsuz='0' (eski tek-A4 davranışı).
    var _ckSayfa=Math.max(1, (opts.ckSayfa|0)||1);   // çizim içerik sayfa sayısı (A4 yüksekliği katı)
    function _ckSonsuzBayrak(){ try{ return localStorage.getItem('x_ck_sonsuz')!=='0'; }catch(e){ return true; } }
    function _ckSonsuz(){ return !!(_cz && !_pdf && !_yatay && _ckSonsuzBayrak()); }   // sınırsız (çok-sayfa) mod aktif mi; [PDF MOTORU] PDF sayfasinda KAPALI (sabit boyut)
    function _ckTotH(){ return _ckSonsuz() ? (_ckSayfa*baseH) : baseH; }      // toplam içerik yüksekliği (src px); sonsuz kapalı/yatay -> tek A4
    var _yatay=!!opts.yatay;   // [ÇİZİM YATAY] A4 landscape modu (tuval geniş); çıktıda 90° döndürülüp dikey sayfaya oturur
    function _dondurObjs90(arr, W, H, ccw){   // [YATAY] içerik KONUMLARINI 90° döndür. ccw=false: saat yönü/CW (x,y)->(H-y,x) [KULLANIM: Yatay->Dikey, sol->üst]. ccw=true: saat-tersi/CCW (x,y)->(y,W-x) [KULLANIM: Dikey->Yatay, üst->sol = kullanıcı mantığı]. İki yön birbirinin TAM tersi -> gidiş-dönüş (D->Y->D) KAYIPSIZ (şekil çizdiği yere birebir döner). Dikdörtgen/elips: en<->boy swap. Görsel/metin: YALNIZ konum (editörde dik kalır; çıktıda döner). Kalem: tüm noktalar.
      function P(x,y){ return ccw ? {x:y, y:W-x} : {x:H-y, y:x}; }
      var dA = ccw ? -90 : 90;   // [DÖNDÜR] serbest açılı (aci!=0) nesnenin açı kayması: D->Y CCW -> -90, Y->D CW -> +90.
      return (arr||[]).map(function(o){ o=JSON.parse(JSON.stringify(o)); var t=o.t;
        if(t==='dikdortgen'||t==='elips'){
          if(o.aci){ var kk={x:Math.min(o.x,o.x+o.w),y:Math.min(o.y,o.y+o.h),w:Math.abs(o.w),h:Math.abs(o.h)}; var c=P(kk.x+kk.w/2,kk.y+kk.h/2); o.x=c.x-kk.w/2; o.y=c.y-kk.h/2; o.w=kk.w; o.h=kk.h; o.aci=((((o.aci||0)+dA)%360)+360)%360; }   // [DÖNDÜR] döndürülmüş: merkez döner + aci (w/h swap YOK)
          else { var a=P(o.x,o.y), b=P(o.x+o.w,o.y+o.h); o.x=Math.min(a.x,b.x); o.y=Math.min(a.y,b.y); o.w=Math.abs(a.x-b.x); o.h=Math.abs(a.y-b.y); }   // eksen-hizalı: w/h swap (eski; aci=0 çıktısı AYNEN korunur)
        }
        else if(t==='ok'){ var p1=P(o.x1,o.y1), p2=P(o.x2,o.y2); o.x1=p1.x; o.y1=p1.y; o.x2=p2.x; o.y2=p2.y; }
        else if(t==='gorsel'){ var cx=o.x+(o.w||0)/2, cy=o.y+(o.h||0)/2, c2=P(cx,cy); o.x=c2.x-(o.w||0)/2; o.y=c2.y-(o.h||0)/2; }   // konum döner; serbest aci KORUNUR (frame 90° editör render + çıktı rot=true ile)
        else if(t==='yazi'){ var _ym=yaziMetrikPx(o, o.boyut), _yh=(_ym.asc+_ym.desc), _yc2=P(o.x+_ym.w/2, o.y+_yh/2); o.x=_yc2.x-_ym.w/2; o.y=_yc2.y-_yh/2; }   // MERKEZ döner — metin METRİĞİ ile (padding'li yaziKutuSrc DEĞİL -> gidiş-dönüş KAYIPSIZ, kademeli kayma yok); serbest aci KORUNUR
        else if(t==='kalem'){ o.nk=(o.nk||[]).map(function(p){ return P(p.x,p.y); }); }   // noktalar döner; serbest aci KORUNUR
        return o;
      });
    }
    var base=img0, baseW=img0.naturalWidth||img0.width||1, baseH=img0.naturalHeight||img0.height||1;
    var objs=(_cz && opts.objs) ? JSON.parse(JSON.stringify(opts.objs)) : [];   // {t:'yazi'|'ok'|'dikdortgen'|'kalem'|'gorsel', ...} src-koordinat
    var tool='sec', secili=[], marq=null;   // secili=ÇOKLU seçim dizisi; marq=marquee (lasso) dikdörtgeni src
    var _pano=null, _ckCtxEl=null, _sekilTa=null;   // [KOPYALA/YAPIŞTIR] editör-içi pano + sağ-tık menü öğesi + [ŞEKİL METNİ] açık textarea
    var _CK_CTX_SVG={   // [SAĞ TIK İKON] katman + boyut ikonları (clipboard ikonları Rapor Editörü _CLIP_SVG'den gelir)
      one:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10.5l5-5 5 5"/><path d="M5 14.5l5-5 5 5"/></svg>',
      arka:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5l5 5 5-5"/><path d="M5 9.5l5 5 5-5"/></svg>',
      boyut:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6.5" width="13" height="7" rx="1"/><path d="M7 9.2v1.6M10 8.6v2.8M13 9.2v1.6"/></svg>'
    };
    var renk=_cz?'#000000':'#e02020';   // [ÇİZİM] varsayılan "otonom" renk = ÇIKTIDA SİYAH olan renk (#000000); ekranda _gostRenk ile açık görünür. Görsel editörü kırmızı kalır.
    var kalinlik=Math.max(3, Math.round(Math.max(baseW,baseH)/260));
    var _firca='normal';   // [FIRÇA] aktif kalem fırçası: normal/sprey/fosforlu/firca/neon/kaligrafi
    var _stil='duz';   // [ÇİZGİ STİLİ] aktif şekil çizgi stili: duz/kesikli/kesikliDar/noktali/yok (yalnız dikdörtgen/elips/ok; bayrak x_ck_stil)
    var _dolgu=null, _dolguA=1;   // [DOLGU] aktif dolgu rengi (hex | null=dolgusuz) + opaklık 0..1 (yalnız kapalı şekil: dikdörtgen/elips; bayrak x_ck_dolgu)
    // [ÇİZİM METİN] font listesi (rapor editörü ile aynı) + varsayılan boyut RAPOR m_size'a göre (pt -> canvas px).
    var _CK_FONTLAR=['Arial','Calibri','Cambria','Century Gothic','Comic Sans MS','Consolas','Courier New','Georgia','Helvetica','Impact','Segoe UI','Tahoma','Times New Roman','Trebuchet MS','Verdana'];
    var yaziFont='Arial';
    var _repMSize=(function(){ try{ return parseInt((document.getElementById('m_size')||{}).value,10)||12; }catch(_){ return 12; } })();
    var _ckIcerikPx = _cz ? (baseW - 2*_ckMarginEf().mx) : baseW;   // çizim içerik-alanı genişliği (px) -> çıktıda _CK_CIKTI_IN inç ([PDF] margin 0 -> tam sayfa)
    var _ckPtPx = _cz ? (_ckIcerikPx/(_CK_CIKTI_IN*72)) : 1;   // 1 pt = bu kadar canvas px (dropdown pt -> px)
    var _CK_BOYUTLAR=[8,9,10,11,12,14,16,18,20,24,28,32,36,40,48,56,64,72];   // çizim yazı boyutu dropdown (pt)
    var yaziBoyut = _cz ? Math.max(10, Math.round(_repMSize * _ckPtPx)) : Math.max(16, Math.round(Math.max(baseW,baseH)/20));
    var yaziArkaSev=0;   // [ÇİZİM METİN ARKA] 0=saydam(yok,okunurluk için kontur) | 1=yarı saydam | 2=tam opak
    var crop=null;               // kırp modunda {x,y,w,h} src
    var _yakalaMod=false;        // [PDF YAKALA] true -> kırpma UI'ı "sayfadan yakala" modunda: onay base'i KIRPMAZ, tepsiye ekler
    var _yakSuruk=null;          // [PDF YAKALA] tepside sürükle-sırala kaynağı index
    var _yakDropPos=null;        // [PDF YAKALA] bırakılacak ARA konum (0..n; öğenin üst/alt yarısına göre)
    var _ogeSecMod=false;        // [PDF YAKALA ÖĞE SEÇ] true -> içerik bloğuna tıkla, kırpma kutusu otursun (metinduz _mdSess.grp/imgs blokları)
    var _ekranMod=true;          // [#12] true=EKRAN render (koyu temada koyu renkler AÇIK görünür); kaydet'te false=GERÇEK renk (çıktı/b64 siyah)
    function _renkKoyuMu(hex){ try{ hex=(''+hex).replace('#',''); if(hex.length===3)hex=hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2]; var n=parseInt(hex,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255; return (0.299*r+0.587*g+0.114*b)<70; }catch(_){ return false; } }
    function _renkAc(hex){ try{ hex=(''+hex).replace('#',''); if(hex.length===3)hex=hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2]; var n=parseInt(hex,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255; r=Math.round(r+(255-r)*0.82); g=Math.round(g+(255-g)*0.82); b=Math.round(b+(255-b)*0.82); function h2(v){ v=v.toString(16); return v.length<2?'0'+v:v; } return '#'+h2(r)+h2(g)+h2(b); }catch(_){ return '#e7e9ea'; } }
    function _gostRenk(hex){ return (_cz && _ekranMod && _ckKoyuMu() && _renkKoyuMu(hex)) ? _renkAc(hex) : hex; }   // EKRANDA koyu renk -> açık (çıktıda/gerçekte aynen)
    var hist=[];                 // editör-içi geri al yığını: {objs, b, w, h}
    var redoHist=[];             // ileri al yığını
    // ---- DOM ----
    var ov=document.createElement('div'); ov.className='ed-gd-ov'; ov.id='ed-gd-ov';
    var araclar=[['sec','Seç / Taşı','M4 3l6 14 2.2-5.6L18 9z']];
    if(!_cz) araclar.push(['kirp','Kırp','M5 2v12a1 1 0 0 0 1 1h12M2 5h12a1 1 0 0 1 1 1v12']);   // kırp: çizim kağıdında yok
    araclar.push(['yazi','Yazı','M4 5h12M10 5v11']);   // [FIRÇA] kalem artık dropdown-buton (Şekil gibi), araç listesinde değil
    // [ŞEKİL] dörtgen + ok + elips TEK dropdown butonda (tıkla -> aşağı açılır menü). İkonlar:
    var _SEKILLER=[['dikdortgen','Dikdörtgen','M3.5 4.5h13v11h-13z'],['elips','Yuvarlak (elips)','M10 4.5c3.6 0 6.5 2.46 6.5 5.5s-2.9 5.5-6.5 5.5S3.5 13.04 3.5 10 6.4 4.5 10 4.5z'],['ok','Ok','M4 16L16 4M9 4h7v7']];
    var _STILLER=[   // [ÇİZGİ STİLİ] panel seçenekleri (ekran görüntüsü sırası): yok / düz / kesikli / kesikli-dar / noktalı
      ['yok','Çizgisiz','<circle cx="10" cy="10" r="7.2"/><line x1="5" y1="15" x2="15" y2="5"/>'],
      ['duz','Düz','<line x1="2.5" y1="10" x2="17.5" y2="10"/>'],
      ['kesikli','Kesikli','<line x1="2.5" y1="10" x2="17.5" y2="10" stroke-dasharray="6 3"/>'],
      ['kesikliDar','Kesikli (dar)','<line x1="2.5" y1="10" x2="17.5" y2="10" stroke-dasharray="2 2"/>'],
      ['noktali','Noktalı','<line x1="2.5" y1="10" x2="17.5" y2="10" stroke-dasharray="0.4 3" stroke-linecap="round"/>']
    ];
    var _DOLGU_RENKLER=['#000000','#ffffff','#e53935','#fb8c00','#fdd835','#43a047','#1e88e5','#8e24aa'];   // [DOLGU] hızlı renk örnekleri (en başta SİYAH); en sağda palet ikonu = daha fazla renk
    function _sekilIkon(t){ for(var i=0;i<_SEKILLER.length;i++) if(_SEKILLER[i][0]===t) return _SEKILLER[i][2]; return _SEKILLER[0][2]; }
    // [FIRÇA] kalem fırça türleri: [anahtar, ad, ikon-path]
    var _FIRCALAR=[
      ['normal','Normal','M13 4l3 3-8.5 8.5-3.8 .7 .7-3.8z'],
      ['sprey','Sprey','M5 5l2.3 2.3M9.5 9.5h.01M12 8h.01M11 12h.01M13.5 10.5h.01M14.8 7.8h.01M15.3 13h.01M8 11.5h.01M10.5 14.5h.01M13 14h.01'],
      ['fosforlu','Fosforlu','M11 4l5 5-6 6H5.5v-4.5zM4 17.5h9'],
      ['firca','Fırça','M15 3.5l1.8 1.8-5.8 5.8-1.8-1.8zM8.7 11.2c-2.4 1-2.4 3.5-4.7 4.6 1-2.4 1.7-3.4 4.1-4.6z'],
      ['neon','Neon','M4 14c3.5-4.5 6.5-6.5 11-8M6 16.3l-1.6 1.6M15.2 5.2l1.6-1.6M4.7 6.3l-1.6-1.6M16 15l1.6 1.6'],
      ['kaligrafi','Kaligrafi','M6.5 16.5l6-10 3.3 2-6 10zM12.5 6.5l1.5 .9M4.6 15l3.3 2']
    ];
    function _fircaIkon(k){ for(var i=0;i<_FIRCALAR.length;i++) if(_FIRCALAR[i][0]===k) return _FIRCALAR[i][2]; return _FIRCALAR[0][2]; }
    function _fircaAd(k){ for(var i=0;i<_FIRCALAR.length;i++) if(_FIRCALAR[i][0]===k) return _FIRCALAR[i][1]; return _FIRCALAR[0][1]; }
    var tbBtns='';
    for(var ai=0;ai<araclar.length;ai++){ var a=araclar[ai];
      if(a[0]==='yazi' && _pdf){ tbBtns+='<button type="button" class="ed-gd-tool ed-gd-ckmetin'+(tool==='metinduz'?' aktif':'')+'" data-tool="metinduz" title="PDF içeriğini düzenle: metne tıkla-yaz · görsele tıkla-değiştir"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 3.5h7M3.5 6h4.5"/><rect x="3.5" y="8.5" width="6" height="5" rx="0.9"/><path d="M13.2 8.6l3.3 3.3-4.1 4.1H9.1v-3.3z"/></svg></button>'; }   // [PDF DÜZENLE] T (Yazı) butonunun SOLUNDA; yalnız PDF sayfasında — tek buton: metne tıkla-yaz + görsele tıkla-değiştir
      tbBtns+='<button type="button" class="ed-gd-tool'+(a[0]===tool?' aktif':'')+'" data-tool="'+a[0]+'" title="'+a[1]+'"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+a[2]+'"/></svg></button>';
      if(a[0]==='yazi'){   // Yazı'dan sonra Kalem(fırça) + Şekil dropdown'ları
        tbBtns+='<span class="ed-gd-kalem-wrap"><button type="button" class="ed-gd-tool ed-gd-kalem-btn'+(tool==='kalem'?' aktif':'')+'" title="Kalem — fırça türü seç (Normal/Sprey/Fosforlu/Fırça/Neon/Kaligrafi)"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+_fircaIkon(_firca)+'"/></svg><svg class="ed-gd-sekil-kar" viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg></button>'
          +'<span class="ed-gd-kalem-menu">'+_FIRCALAR.map(function(f,fi){ var _b='<button type="button" class="ed-gd-kalem-opt'+(f[0]===_firca && tool==='kalem'?' aktif':'')+'" data-firca="'+f[0]+'" title="'+f[1]+'"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+f[2]+'"/></svg><span>'+f[1]+'</span></button>'; if(fi===0 && _pdf){ _b+='<button type="button" class="ed-gd-kalem-opt ed-gd-kalem-vurgu'+(tool==='vurgula'?' aktif':'')+'" data-tool="vurgula" title="Metni fosforlu kalemle vurgula (üzerinde sürükle)"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l4-4 2.5 2.5-4 4-3 .5z"/><path d="M4.5 16.5h9"/></svg><span>Vurgula</span></button>'; } return _b; }).join('')+'</span></span>';   // [PDF VURGU] Normal'in altına (2. sıra) Vurgula; data-tool ile kalem-opt handler tool'a geçer
        var _sa=(tool==='dikdortgen'||tool==='ok'||tool==='elips')?tool:'dikdortgen';
        tbBtns+='<span class="ed-gd-sekil-wrap"><button type="button" class="ed-gd-tool ed-gd-sekil-btn'+((tool==='dikdortgen'||tool==='ok'||tool==='elips')?' aktif':'')+'" data-sekil="'+_sa+'" title="Şekil (dörtgen / yuvarlak / ok)"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+_sekilIkon(_sa)+'"/></svg><svg class="ed-gd-sekil-kar" viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg></button>'
          +'<span class="ed-gd-sekil-menu">'+_SEKILLER.map(function(s){return '<button type="button" class="ed-gd-sekil-opt" data-tool="'+s[0]+'" title="'+s[1]+'"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+s[2]+'"/></svg><span>'+s[1]+'</span></button>';}).join('')+'</span></span>';
      }
    }
    var _yzSelPt=Math.round(yaziBoyut/_ckPtPx), _yzSel=_CK_BOYUTLAR[0], _yzBd=1e9; _CK_BOYUTLAR.forEach(function(sz){ var dd=Math.abs(sz-_yzSelPt); if(dd<_yzBd){ _yzBd=dd; _yzSel=sz; } });   // [YAZI BOYUT] dropdown varsayılan seçimi = mevcut boyuta en yakın
    ov.innerHTML=''
      +'<div class="ed-gd-box">'
      +'  <div class="ed-gd-ust">'
      +'    <div class="ed-gd-tools">'+tbBtns+'</div>'
      +(_cz?('<div class="ed-gd-tools ed-gd-ckgrp"><button type="button" class="ed-gd-mini ed-gd-ckgorsel" title="Not kağıdına görsel ekle (istediğin yere)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="1.5"/><circle cx="7.5" cy="8.5" r="1.3"/><path d="M4 14l4-3.5 3 2.5 3-2.5 2 2"/></svg></button><button type="button" class="ed-gd-mini ed-gd-ckpdf" title="Sayfadan görsel yakala (kırp)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2v13h13"/><path d="M15 18V5H2"/></svg></button>'+(_pdf?'':'<button type="button" class="ed-gd-mini ed-gd-ckcizgili'+(_cizgili?' aktif':'')+'" title="Çizgili defter formu aç/kapa"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3.5" y1="6" x2="16.5" y2="6"/><line x1="3.5" y1="10" x2="16.5" y2="10"/><line x1="3.5" y1="14" x2="16.5" y2="14"/></svg></button><button type="button" class="ed-gd-mini ed-gd-ckkareli'+(_kareli?' aktif':'')+'" title="Kareli defter formu aç/kapa"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="3.5" y1="7.5" x2="16.5" y2="7.5"/><line x1="3.5" y1="12.5" x2="16.5" y2="12.5"/><line x1="7.5" y1="3.5" x2="7.5" y2="16.5"/><line x1="12.5" y1="3.5" x2="12.5" y2="16.5"/></svg></button>')+'</div>'):'')
      +'    <div class="ed-gd-stil">'
      +'      <label class="ed-gd-renk" title="Renk"><input type="color" class="ed-gd-renk-inp" value="'+renk+'"></label>'
      +(_cz?('<button type="button" class="ed-gd-tool ed-gd-gorseldz" title="Görseli düzenle (kırp/yazı/ok/dikdörtgen/kalem)" style="display:none;"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 3.5l-4 4M16 16l-.9-3.6-8.6-8.6-3.1 3.1 8.6 8.6z"/></svg></button>'):'')   // [ÇİZİM GÖRSEL DÜZENLE] renk paletinin hemen sağında, ikon-only; gömülü görsel seçiliyken görünür
      +'      <div class="ed-gd-kalgrp ed-gd-kal-wrap" title="Çizgi stili ve kalınlığı">'
      +'        <button type="button" class="ed-gd-tool ed-gd-kal-btn" title="Kontur stili"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="butt"><line x1="3" y1="5.5" x2="17" y2="5.5"/><line x1="3" y1="10" x2="17" y2="10" stroke-dasharray="3 2.5"/><line x1="3" y1="14.5" x2="17" y2="14.5" stroke-dasharray="0.5 2.875" stroke-linecap="round"/></svg><svg class="ed-gd-sekil-kar" viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg></button>'
      +'        <div class="ed-gd-kal-menu">'
      +'          <div class="ed-gd-kal-stiller">'+_STILLER.map(function(s){return '<button type="button" class="ed-gd-stil-opt'+(s[0]===_stil?' aktif':'')+'" data-stil="'+s[0]+'" title="'+s[1]+'"><svg viewBox="0 0 20 20" width="22" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="round">'+s[2]+'</svg></button>';}).join('')+'</div>'
      +'          <div class="ed-gd-kal-say"><span>Kalınlık</span><input type="range" class="ed-gd-kal" min="1" max="40" value="'+kalinlik+'"><input type="number" class="ed-gd-kal-num" min="1" max="40" value="'+kalinlik+'"></div>'
      +'        </div>'
      +'      </div>'
      +'      <div class="ed-gd-dolgugrp ed-gd-dolgu-wrap" title="Dolgu rengi ve opaklığı">'
      +'        <button type="button" class="ed-gd-tool ed-gd-dolgu-btn" title="Dolgu"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 2.8l6.7 6.7-5.2 5.2a1.8 1.8 0 0 1-2.5 0L3.3 10.5a1.8 1.8 0 0 1 0-2.5z"/><path d="M8.5 2.8L7 1.3"/><path d="M16.7 12c.7.9.7 2.1 0 2.9a1.9 1.9 0 0 1-2.7 0c-.7-.8-.7-2 0-2.9.4-.6 1.3-1.4 1.3-1.4s.9.8 1.4 1.4z"/></svg><svg class="ed-gd-sekil-kar" viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg></button>'
      +'        <div class="ed-gd-dolgu-menu">'
      +'          <div class="ed-gd-dolgu-r1"><button type="button" class="ed-gd-dolgu-yok'+(_dolgu?'':' aktif')+'" title="Dolgu yok"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="7.2"/><line x1="5" y1="15" x2="15" y2="5"/></svg></button>'
      +'            <div class="ed-gd-dolgu-renkler">'+_DOLGU_RENKLER.map(function(c){return '<button type="button" class="ed-gd-dolgu-renk'+((_dolgu&&_dolgu.toLowerCase()===c.toLowerCase())?' sec':'')+'" data-c="'+c+'" style="background:'+c+'" title="'+c+'"></button>';}).join('')+'<button type="button" class="ed-gd-dolgu-pal" title="Daha fazla renk"><svg viewBox="0 0 20 20" width="16" height="16"><circle cx="7.3" cy="7.3" r="3.1" fill="#e53935"/><circle cx="12.7" cy="8.2" r="3.1" fill="#43a047"/><circle cx="9.6" cy="12.8" r="3.1" fill="#1e88e5"/></svg></button></div></div>'
      +'          <div class="ed-gd-dolgu-r2"><span>Opaklık</span><input type="range" class="ed-gd-dolgu-opak" min="0" max="100" value="'+Math.round(_dolguA*100)+'"><span class="ed-gd-dolgu-opakv">'+Math.round(_dolguA*100)+'%</span></div>'
      +'        </div>'
      +'      </div>'
      +'      <div class="ed-gd-cergrp" title="Görsel çerçevesi: değiştir, doldur/sığdır, büyüt/küçült">'
      +'        <button type="button" class="ed-gd-mini ed-gd-cer-degistir" title="Görseli değiştir (yeni görsel seç)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.3" y="4.5" width="9.5" height="7.5" rx="1.2"/><circle cx="5" cy="7" r="1"/><path d="M2.8 11l2.4-2 1.7 1.3"/><path d="M13.5 7.3a4 4 0 0 1 4 4"/><path d="M17.5 11.3v-2.6h-2.6"/><path d="M17.3 14.5a4 4 0 0 1-4 4"/><path d="M13.3 14.5v2.6h2.6"/></svg></button>'
      +'        <button type="button" class="ed-gd-mini ed-gd-cer-fit" title="Doldur / Sığdır (çerçeveyi doldur ↔ görseli sığdır)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="14" height="11" rx="1.3"/><path d="M7.5 8l-2 2 2 2M12.5 8l2 2-2 2"/></svg></button>'
      +'        <button type="button" class="ed-gd-mini ed-gd-cer-kucult" title="Görseli küçült (çerçeve içinde)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5.5 10h9"/></svg></button>'
      +'        <button type="button" class="ed-gd-mini ed-gd-cer-buyut" title="Görseli büyüt (çerçeve içinde)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 5.5v9M5.5 10h9"/></svg></button>'
      +'        <button type="button" class="ed-gd-mini ed-gd-cer-sifirla" title="Sıfırla (ortala + doldur)"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 8.2a6 6 0 1 0 .5 3.3"/><path d="M15.8 3.8v4.4h-4.4"/></svg></button>'
      +'      </div>'
      +('<select class="ed-gd-font ed-gd-metgrp" title="Yazı tipi (font)">'+_CK_FONTLAR.map(function(f){return '<option value="'+f+'"'+(f===yaziFont?' selected':'')+'>'+f+'</option>';}).join('')+'</select>')   // [GÖRSEL=ÇİZİM] font dropdown her iki modda
      +('<label class="ed-gd-say ed-gd-yzgrp ed-gd-metgrp" title="Yazı boyutu">Yazı<select class="ed-gd-yzsel">'+_CK_BOYUTLAR.map(function(sz){return '<option value="'+sz+'"'+(sz===_yzSel?' selected':'')+'>'+sz+'</option>';}).join('')+'</select></label>')   // [GÖRSEL=ÇİZİM] boyut dropdown her iki modda (görselde _ckPtPx=1 -> pt=px)
      +'      <button type="button" class="ed-gd-mini ed-gd-arka ed-gd-metgrp ed-arka-s'+yaziArkaSev+(yaziArkaSev>0?' aktif':'')+'" title="Yazı arka planı: saydam / yarı saydam / opak (tıkla değiştir)"><span class="ed-abc">Abc</span></button>'
      +'    </div>'
      +'    <button type="button" class="ed-gd-mini ed-gd-konum-btn" title="Konumlandır (boyut / konum / döndürme / hizala / katman)" disabled><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="12" height="12" rx="1.5"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2"/></svg></button>'   // [M-a Q] konumlandır butonu SOL araçların en sağında (sağ grubun öncesinde); gerektiğinde panel açar
      +'    <span class="ed-gd-more-wrap"><button type="button" class="ed-gd-tool ed-gd-more-btn" title="Daha fazla (görsel / defter / yakınlaştırma)"><svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor"><circle cx="4.5" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="15.5" cy="10" r="1.7"/></svg></button><div class="ed-gd-more-menu"></div></span>'   // [MOBIL ŞERİT] "Daha fazla" menüsü: mobilde görsel/çizgili/kareli/zoom buraya taşınır (şerit sadeleşir); masaüstünde gizli
      +'    <div class="ed-gd-sag">'
      +'      <button type="button" class="ed-gd-mini ed-gd-geri" title="Geri al" disabled><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5h7a4 4 0 1 1 0 8H8.5"/><path d="M7.5 4.5l-3 3 3 3"/></svg></button>'
      +'      <button type="button" class="ed-gd-mini ed-gd-ileri" title="İleri al" disabled><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 7.5h-7a4 4 0 1 0 0 8h3"/><path d="M12.5 4.5l3 3-3 3"/></svg></button>'
      +'      <button type="button" class="ed-gd-mini ed-gd-sil" title="Seçiliyi sil" disabled><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h12"/><path d="M8 6V4h4v2"/><path d="M6 6l.7 10a1 1 0 0 0 1 .95h4.6a1 1 0 0 0 1-.95L15 6"/><path d="M9 9.5v4M11 9.5v4"/></svg></button>'
      +'      <button type="button" class="ed-gd-mini ed-gd-kirpuygula" title="Kırpmayı uygula" style="display:none;">Kırp ✓</button>'
      +(_cz ? '' : '      <button type="button" class="ed-gd-btn ed-gd-ico ed-gd-vaz" title="Vazgeç"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><line x1="5.5" y1="5.5" x2="14.5" y2="14.5"/><line x1="14.5" y1="5.5" x2="5.5" y2="14.5"/></svg></button>')   // [OTO-KAYIT] çizimde Vazgeç YOK (tek "Onayla"); görselde (oto-kayıt yok) Vazgeç+Kaydet kalır
      +'      <button type="button" class="ed-gd-btn ed-gd-ico ed-gd-kaydet'+(_cz?' ed-gd-onayla':'')+'" title="'+(_cz?'Onayla':'Kaydet')+'">'+(_cz?'<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5l3.5 3.5 7.5-8.5"/></svg>':'<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 3.5h8l3 3v10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z"/><path d="M7 3.5v4h5v-4"/><path d="M7 16.5v-5h6v5"/></svg>')+'</button>'   // [OTO-KAYIT] çizim: Onayla (tik) = kaydet+kapat; görsel: Kaydet (disket)
      +'    </div>'
      +'  </div>'
      +'  <div class="ed-gd-tuval-sar"><canvas class="ed-gd-tuval"></canvas></div>'
      +'  <div class="ed-gd-ck-uyari"></div>'
      +(_ckPager?('<button type="button" class="ed-gd-ok ed-gd-ok-sol'+((_ckIdx<=0)?' ekle':'')+'" title="'+((_ckIdx<=0)?'Başa ekle':'Önceki')+'">'+((_ckIdx<=0)?'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>':'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>')+'</button>'
        +'<button type="button" class="ed-gd-ok ed-gd-ok-sag'+((_ckIdx>=_ckLen-1)?' ekle':'')+'" title="'+((_ckIdx>=_ckLen-1)?'Sona ekle':'Sonraki')+'">'+((_ckIdx>=_ckLen-1)?'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>':'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>')+'</button>'):'')
      +(_cz?('<div class="ed-gd-zoom">'
        +'<button type="button" class="ed-gd-zbtn ed-gd-zout" title="Uzaklaştır (fare tekeri / pinch)">&minus;</button>'
        +'<span class="ed-gd-zval">100%</span>'
        +'<button type="button" class="ed-gd-zbtn ed-gd-zin" title="Yakınlaştır (fare tekeri / pinch)">+</button>'
        +'<button type="button" class="ed-gd-zbtn ed-gd-zfit" title="Sığdırma: genişliğe ↔ yüksekliğe"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8V3h5M17 12v5h-5M3 12v5h5M17 8V3h-5"/></svg></button>'
        +'<span class="ed-gd-zsep"></span>'
        +'<button type="button" class="ed-gd-zbtn ed-gd-ckyatay'+(_yatay?' aktif':'')+'" title="Yatay / Dikey (90° döndür)"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="15" height="9" rx="1"/><path d="M12.5 8l2.5 2-2.5 2"/></svg></button>'
        +(_ckPager?('<span class="ed-gd-zsep"></span><span class="ed-gd-zsira" title="Anlık sıra: kaçıncı bölüm/not kağıdı (ana editör sıra numarası / toplam)">'+(_ckIdx+1)+' / '+_ckLen+'</span>'):'')   // [K] yatay butonunun hemen sağında anlık konum = ana editör sıra no (_ckIdx birleşik liste 1:1 birim index)
        +'</div>'):'')
      +'<div class="ed-gd-konum" style="display:none;">'   // [M-a KONUMLANDIR PANELI] seçili öğe için konum/boyut/döndürme + hizala + katman (çizim + görsel editör ortak)
      +'  <div class="ed-gd-konum-bas"><span>Konumlandır</span><button type="button" class="ed-gd-konum-kapat" title="Kapat"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5.5 5.5l9 9"/><path d="M14.5 5.5l-9 9"/></svg></button></div>'
      +'  <div class="ed-gd-konum-tabs"><button type="button" class="ed-gd-ktab aktif" data-ktab="duzenle">Düzenle</button><button type="button" class="ed-gd-ktab" data-ktab="katman">Katmanlar</button></div>'
      +'  <div class="ed-gd-konum-ic">'
      +'    <div class="ed-gd-konum-blk">Katman</div>'
      +'    <div class="ed-gd-konum-g2">'
      +'<button type="button" data-kat="one"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l5-5 5 5"/></svg><span>Bir öne</span></button>'
      +'<button type="button" data-kat="arka"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7.5l5 5 5-5"/></svg><span>Bir arkaya</span></button>'
      +'<button type="button" data-kat="enone"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10.5l5-5 5 5"/><path d="M5 14.5l5-5 5 5"/></svg><span>En öne</span></button>'
      +'<button type="button" data-kat="enarka"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5l5 5 5-5"/><path d="M5 9.5l5 5 5-5"/></svg><span>En arkaya</span></button>'
      +'</div>'
      +'    <div class="ed-gd-konum-blk">Sayfaya hizala</div>'
      +'    <div class="ed-gd-konum-g2">'
      +'<button type="button" data-hiza="ust"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 4h13"/><rect x="7" y="7" width="6" height="8.5" rx="1"/></svg><span>Üst</span></button>'
      +'<button type="button" data-hiza="sol"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3.5v13"/><rect x="7" y="7" width="8.5" height="6" rx="1"/></svg><span>Sol</span></button>'
      +'<button type="button" data-hiza="ortav"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10h13" stroke-dasharray="2.5 2"/><rect x="7" y="5.5" width="6" height="9" rx="1"/></svg><span>Orta ↕</span></button>'
      +'<button type="button" data-hiza="ortah"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5v13" stroke-dasharray="2.5 2"/><rect x="5.5" y="7" width="9" height="6" rx="1"/></svg><span>Orta ↔</span></button>'
      +'<button type="button" data-hiza="alt"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 16h13"/><rect x="7" y="4.5" width="6" height="8.5" rx="1"/></svg><span>Alt</span></button>'
      +'<button type="button" data-hiza="sag"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5v13"/><rect x="4.5" y="7" width="8.5" height="6" rx="1"/></svg><span>Sağ</span></button>'
      +'</div>'
      +'    <div class="ed-gd-konum-blk">Gelişmiş</div>'
      +'    <div class="ed-gd-konum-wh"><label>Genişlik (px)<input class="k-w" type="number" step="1"></label><label>Yükseklik (px)<input class="k-h" type="number" step="1"></label><button type="button" class="k-oran" title="En-boy oranını koru"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="9" width="10" height="7" rx="1.3"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/></svg></button></div>'   // [BİRİM] panel PİKSEL (A4 iç koordinat 1240×1754); Boyut (mm) menüsü MİLİMETRE — ayrımı netleştir
      +'    <div class="ed-gd-konum-wh"><label>X (px)<input class="k-x" type="number" step="1"></label><label>Y (px)<input class="k-y" type="number" step="1"></label><label>Dönme (°)<input class="k-aci" type="number" step="1"></label></div>'
      +'  </div>'
      +'  <div class="ed-gd-konum-kat" style="display:none;">'   // [KATMANLAR] sayfadaki öğeler (üstten alta z-sırası) + tık=seç + sürükle=sırala
      +'    <div class="ed-gd-kat-filt"><button type="button" class="ed-gd-kfilt aktif" data-kfilt="tum">Tümü</button><button type="button" class="ed-gd-kfilt" data-kfilt="ust">Üst üste gelenler</button></div>'
      +'    <div class="ed-gd-kat-liste"></div>'
      +'  </div>'
      +'</div>'
      +'  <input type="text" class="ed-gd-yazi-inp" placeholder="Yazı..." style="display:none;">'
      +'</div>';
    (document.body||document.documentElement).appendChild(ov);
    // [MOBIL FAZ3 — AKIS DUZEN + iOS SAGLAMLASTIRMA] Dik-mobil tam-ekran cizim yerlesim tasimalari. (a) zoom/pager (.ed-gd-zoom) araclar seridinin (.ed-gd-ust) ICINE -> tek birlesik alt serit (yalniz cizim _cz). (b) UST aksiyon bari (.ed-gd-sag) .ed-gd-ust'ten CIKARILIP .ed-gd-box'a DOGRUDAN FLEX COCUK + DOM'da ILK (insertBefore firstChild) -> CSS order:0 onurlanmasa BILE en ustte (position:fixed KULLANILMAZ; iOS'ta overflow kabi icindeki fixed kayboluyordu). Buton handler'lari butonlara DOGRUDAN bagli -> tasima bozmaz. IDEMPOTENT + orientationchange/resize'de yeniden calisir (x-dik acilistan SONRA gelirse ya da donunce de bar dogru yerde) -> _mobilCkDuzenle.
    // [MOBIL ŞERİT v2] Dik-mobilde: (a) zoom + ckgrp(görsel/çizgili/kareli) -> ⋯ "Daha fazla" menüsüne (şerit sadeleşir, çizim modunda tek satıra sığar). (b) UST aksiyon bari (.ed-gd-sag) -> .ed-gd-box'a ilk flex çocuk (order:0 üst). (c) KRİTİK iOS: açılır menüler (şekil/kalem/kontur/dolgu/⋯) .ed-gd-ust (overflow-x:auto) İÇİNDE position:fixed -> iOS overflow kabı içindeki fixed çocuğu KIRPAR (açılmıyor görünür). Menüleri .ed-gd-box'a (overflow:visible) taşı -> iOS'ta da açılır. Masaüstüne dönünce menüler wrap'larına geri. IDEMPOTENT.
    var _CK_MENU_CIFT=[['.ed-gd-sekil-menu','.ed-gd-sekil-wrap'],['.ed-gd-kalem-menu','.ed-gd-kalem-wrap'],['.ed-gd-kal-menu','.ed-gd-kal-wrap'],['.ed-gd-dolgu-menu','.ed-gd-dolgu-wrap'],['.ed-gd-more-menu','.ed-gd-more-wrap']];
    function _mobilCkDuzenle(){ try{ var _dH=document.documentElement, _mob=(_dH.classList.contains('x-mobile') && _dH.classList.contains('x-dik'));
      var _mBox=ov.querySelector('.ed-gd-box');
      if(_mob){
        var _mMore=ov.querySelector('.ed-gd-more-menu');
        if(_cz){ var _mUst=ov.querySelector('.ed-gd-ust'), _mZoom=ov.querySelector('.ed-gd-zoom'); if(_mUst && _mZoom && _mZoom.parentNode!==_mUst){ _mUst.appendChild(_mZoom); } }   // [HEPSI ACIK TEK SATIR] zoom seride (inline); gorsel/cizgili/kareli (ckgrp) zaten seritte -> hepsi tek satir + kaydirmali (⋯ YOK)
        var _mSag=ov.querySelector('.ed-gd-sag'); if(_mBox && _mSag && !(_mSag.parentNode===_mBox && _mBox.firstElementChild===_mSag)){ _mBox.insertBefore(_mSag, _mBox.firstChild); }
        if(_mBox){ _CK_MENU_CIFT.forEach(function(p){ var _m=ov.querySelector(p[0]); if(_m && _m.parentNode!==_mBox){ _mBox.appendChild(_m); } }); }   // menüler kaba (overflow:visible) -> iOS fixed kırpılmaz
      } else {
        // masaüstü: menüleri wrap'larına geri koy (position:absolute düzgün konumlanır)
        _CK_MENU_CIFT.forEach(function(p){ var _m=ov.querySelector(p[0]), _w=ov.querySelector(p[1]); if(_m && _w && _m.parentNode!==_w){ _w.appendChild(_m); } });
      }
    }catch(_mze){} }
    _mobilCkDuzenle();
    // [TESHIS KALDIRILDI] Gecici #ed-ck-dbg yesil okuma kutusu kaldirildi (cizim ust bar cihazda dogrulandi: sag top:0).
    // [MOBIL FAZ4] Dik-mobilde cizim metin inputu (.ed-gd-yazi-inp yazi / .ed-gd-sekil-inp sekil metni) ODAKTA iken alt serit klavye ustune cikar: html.x-ck-yaz ekle/kaldir (CSS --vv-bottom ile serit yukari). focusin/focusout bubble; sekil metni textarea dinamik olusur -> delegasyon overlay'de. Odak baska metin inputuna gecerse kalir (setTimeout ile activeElement kontrolu).
    function _ckYazAlanMi(t){ return !!(t && t.classList && (t.classList.contains('ed-gd-yazi-inp') || t.classList.contains('ed-gd-sekil-inp'))); }
    function _ckDikMobil(){ var d=document.documentElement; return d.classList.contains('x-mobile') && d.classList.contains('x-dik'); }
    ov.addEventListener('focusin', function(e){ try{ if(_ckDikMobil() && _ckYazAlanMi(e.target)){ document.documentElement.classList.add('x-ck-yaz'); } }catch(_){} });
    ov.addEventListener('focusout', function(e){ try{ if(!_ckYazAlanMi(e.target)) return; setTimeout(function(){ try{ if(!_ckYazAlanMi(document.activeElement)) document.documentElement.classList.remove('x-ck-yaz'); }catch(_){} }, 60); }catch(_){} });
    var cv=ov.querySelector('.ed-gd-tuval'), ctx=cv.getContext('2d');
    try{ var _mdSarEl=ov.querySelector('.ed-gd-tuval-sar');   // [PDF METİN] hover DOM kutusu: kaydırınca yeni konuma getir, imleç tuvalden çıkınca gizle
      if(_mdSarEl) _mdSarEl.addEventListener('scroll', function(){ if(_mdHoverEl && _mdHover) _mdHoverGoster(_mdHover); try{ _cerPopKonumla(); }catch(_){} });
      cv.addEventListener('pointerleave', function(){ if(_mdHoverEl){ _mdHoverGizle(); _mdHover=null; } });
    }catch(_){}
    var sar=ov.querySelector('.ed-gd-tuval-sar');
    var yaziInp=ov.querySelector('.ed-gd-yazi-inp');
    var _asp0=((opts.cbH||1)/(opts.cbW||1));   // [PDF MOTORU] A4'ten UZUN (aspect>1.5) sayfa -> varsayilan GENISLIGE sigdir (okunur boyut, dikey kaydir); A4/yatay -> tumunu sigdir
    var scale=1, fitMode=(_asp0>1.5?'width':'height'), zoom=1;   // [ÇİZİM ZOOM] fitMode:'height'(contain,varsayılan)|'width'; zoom=kullanıcı çarpanı (yalnız _cz)
    var _dpr=1, _cw=0, _ch=0;   // [S DPR] cihaz-piksel-oranı + MANTIKSAL canvas boyutu (CSS px); backing store _cw*_dpr -> retina'da keskin çizgi (çizgili defter moiré gider)

    function fitScale(){
      // [RESPONSIVE] tuval-sar padding'ini (4px*2=8) + küçük tampon DÜŞ -> contain gerçekten sığar, gereksiz scroll yok.
      // Her cihaz/yönelim: min(genişlik,yükseklik) ile ekrana sığar. Canvas tuval-sar'da ÜST-hizalı (margin:0 auto auto auto)
      // -> yatay A4 gibi kısa sayfalarda ÜST boşluk ~0, artan boşluk alta toplanır (dağılmaz); taşan canvas'ta üst kırpılmaz.
      var _p=10, maxW=Math.max(60, sar.clientWidth-_p), maxH=Math.max(60, sar.clientHeight-_p);
      if(_cz && fitMode==='width') return maxW/baseW;             // genişliğe sığdır (yükseklik taşar -> dikey kaydır)
      return Math.min(maxW/baseW, maxH/baseH, _cz?99:4);          // contain: hem genişlik hem yükseklik sığar (varsayılan)
    }
    function olcekle(){
      var fs=fitScale(); scale=Math.min(fs*(_cz?zoom:1), 8); if(!(scale>0)) scale=1;
      _cw=Math.round(baseW*scale); _ch=Math.round(_ckTotH()*scale);   // [S DPR] mantıksal (CSS) boyut; [SINIRSIZ] yükseklik = _ckSayfa×A4 (sonsuz modda taşar -> dikey kaydır)
      _dpr=Math.max(1, Math.min(window.devicePixelRatio||1, 3));   // [S DPR] backing store cihaz pikselinde (keskin); 3 ile sınırlı (bellek)
      cv.width=Math.round(_cw*_dpr); cv.height=Math.round(_ch*_dpr);
      cv.style.width=_cw+'px'; cv.style.height=_ch+'px';
      cv.style.margin=(_cz && zoom<1) ? 'auto' : '0 auto auto auto';   // [RESPONSIVE] %100 ALTINDA (zoom<1, küçültülmüş) -> tuvali TAM ortala; %100/üstü (fit/büyütme) -> ÜST-hiza (yatay A4 kısa sayfada üst boşluk ~0)
      if(_cz) _zoomGoster();
      _ckUstYukGuncelle();
      if(_pdf){ try{ _pdfHiResPlan(); }catch(_){} }   // [ZOOM NET] ölçek/zoom değişti -> gösterim çözünürlüğünde hi-res render planla (debounce)
    }
    // [MOBIL FAZ3] Dik-mobilde alt araç şeridinin yüksekliğini ölç -> --ck-ust-h (dropdown panelleri şeridin hemen üstüne otursun). Yalnız mobil-dik; masaüstünde no-op.
    function _ckUstYukGuncelle(){ try{ var _dH=document.documentElement; if(!(_dH.classList.contains('x-mobile') && _dH.classList.contains('x-dik'))) return; var _u=ov.querySelector('.ed-gd-ust'); if(_u){ ov.style.setProperty('--ck-ust-h', _u.offsetHeight+'px'); } }catch(_){} }
    function _zoomGoster(){ try{ var el=ov.querySelector('.ed-gd-zval'); if(el) el.textContent=Math.round(zoom*100)+'%'; var fb=ov.querySelector('.ed-gd-zfit'); if(fb) fb.classList.toggle('aktif', fitMode==='width'); }catch(_){} }
    // [ÇİZİM ZOOM KADEMELERİ] +/- butonları SABİT kademelere oturur; %100 (zoom=1) GARANTİ bir durak.
    var _ZOOM_KADEME=[0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4];   // %50,67,75,100,125,150,200,300,400
    function _zoomSonraki(z){ for(var i=0;i<_ZOOM_KADEME.length;i++){ if(_ZOOM_KADEME[i] > z+1e-4) return _ZOOM_KADEME[i]; } return _ZOOM_KADEME[_ZOOM_KADEME.length-1]; }   // bir üst kademe
    function _zoomOnceki(z){ for(var i=_ZOOM_KADEME.length-1;i>=0;i--){ if(_ZOOM_KADEME[i] < z-1e-4) return _ZOOM_KADEME[i]; } return _ZOOM_KADEME[0]; }   // bir alt kademe
    function _setZoom(z, cx, cy){   // z=yeni zoom; cx,cy=sabit kalacak ekran noktası (yoksa scroll korunur)
      z=Math.max(0.5, Math.min(z, 6)); if(Math.abs(z-zoom)<0.0005){ _zoomGoster(); return; }
      var anc=null; if(cx!=null){ var r=cv.getBoundingClientRect(); anc={ sx:U(cx-r.left), sy:U(cy-r.top), cx:cx, cy:cy }; }
      zoom=z; olcekle(); ciz();
      if(anc){ var r2=cv.getBoundingClientRect(); sar.scrollLeft += (r2.left+S(anc.sx))-anc.cx; sar.scrollTop += (r2.top+S(anc.sy))-anc.cy; }
    }
    function _fitDegis(){ fitMode=(fitMode==='height')?'width':'height'; zoom=1; olcekle(); ciz(); try{ sar.scrollTop=0; sar.scrollLeft=0; }catch(_){} }
    function S(v){ return v*scale; }                       // src -> ekran
    // [SINIRSIZ] Çok-sayfa dikey çizim kılavuzu (ekran-only; çıktıya gömülmez): sürekli çizgili/kareli +
    // kenar boşluğu kutusu (tüm içerik boyu) + her A4 sınırında kesikli "sayfa-sınırı" çizgisi + "Sayfa N" etiketi.
    function _ckSonsuzGuide(cx){
      var pm=_ckMargin(baseW, baseH), toth=_ckSayfa*baseH;
      var bx0=S(pm.mx), bx1=S(baseW-pm.mx), by0=S(pm.my), by1=S(toth-pm.my);
      var koyu=_ckKoyuMu();
      if(_cizgili || _kareli){   // sürekli çizgili/kareli (aralık = TEK sayfa/42 -> sayfadan sayfaya kesintisiz)
        var gap=Math.round(baseH/42); if(gap<8) gap=8;
        cx.save(); cx.strokeStyle=koyu?'rgba(150,170,200,0.34)':'rgba(120,140,170,0.5)'; cx.lineWidth=Math.max(1,Math.round(_cw/950));
        for(var yy=pm.my+gap; yy<toth-pm.my; yy+=gap){ cx.beginPath(); cx.moveTo(bx0,S(yy)); cx.lineTo(bx1,S(yy)); cx.stroke(); }
        if(_kareli){ for(var xx=pm.mx+gap; xx<baseW-pm.mx; xx+=gap){ cx.beginPath(); cx.moveTo(S(xx),by0); cx.lineTo(S(xx),by1); cx.stroke(); } }
        cx.restore();
      }
      cx.save(); cx.setLineDash([Math.max(3,Math.round(_cw/120)), Math.max(2,Math.round(_cw/190))]);   // kenar boşluğu kutusu
      cx.lineWidth=Math.max(1,Math.round(_cw/820)); cx.strokeStyle=koyu?'rgba(140,165,205,0.5)':'rgba(96,125,170,0.45)';
      cx.strokeRect(bx0,by0,bx1-bx0,by1-by0); cx.restore();
      for(var p=1;p<_ckSayfa;p++){   // sayfa-sınırı: SAYDAM GRİ kesik çizgi + KISA/SİLİK "Sayfa N" etiketi
        var py=S(p*baseH);
        cx.save(); cx.setLineDash([6,6]); cx.lineWidth=Math.max(1,Math.round(_cw/1050));
        cx.strokeStyle=koyu?'rgba(150,170,200,0.22)':'rgba(120,140,170,0.26)';   // saydamlı gri kesik çizgi
        cx.beginPath(); cx.moveTo(0,py); cx.lineTo(_cw,py); cx.stroke();
        cx.setLineDash([]); cx.font='10px -apple-system,Segoe UI,Arial'; cx.textBaseline='top'; cx.textAlign='left';
        cx.fillStyle=koyu?'rgba(150,170,200,0.42)':'rgba(110,130,160,0.48)';   // silik gri metin, arka plan YOK
        cx.fillText('Sayfa '+(p+1), 6, py+4); cx.restore();
      }
    }
    // [SINIRSIZ] en alttaki içeriğin y'si -> gerçek DOLU A4 sayfa sayısı (boş=0) -> render/çıktı bu kadar sayfa.
    function _ckMaxContentY(){ var my=0; for(var i=0;i<objs.length;i++){ try{ var k=objKutu(objs[i]); if(k){ var b=k.y+k.h; if(b>my) my=b; } }catch(_){} } return my; }
    function _ckDoluSayfa(){ if(!_ckSonsuz()) return 1; var y=_ckMaxContentY(); return y>0 ? Math.min(60, Math.ceil(y/baseH)) : 0; }   // GERÇEK içerikli sayfa sayısı (boş çizim=0)
    function _ckContentPages(){ return Math.max(1, _ckDoluSayfa()); }   // render/çıktı sayfa sayısı (en az 1; boş çizim tek A4)
    // [SINIRSIZ] "içeriğin altında DAİMA 1 boş A4" modeli: editör sayfa sayısı = dolu + 1 (kullanıcı alta çizdikçe
    // kağıt otomatik bir A4 uzar; boş son sayfa editörde görünür ama ÇIKTIYA girmez). ciz() her çağrıda uygular.
    function _ckSayfaGuncelle(){   // [EŞİK] yeni boş A4 ANCAK içerik son sayfanın ALT ~%20'sine (alt satırlar) gelince açılır (hemen değil).
      var ns;
      if(!_ckSonsuz()){ ns=1; }
      else { var y=_ckMaxContentY();
        if(y<=0){ ns=1; }   // boş çizim -> tek A4
        else { var dolu=Math.min(60, Math.ceil(y/baseH)); var yInLast=y-(dolu-1)*baseH;   // son içerikli sayfadaki y (0..baseH)
          ns=(yInLast > baseH*0.80) ? Math.min(60, dolu+1) : dolu; }   // içerik son sayfanın alt %20'sine girdiyse 1 boş headroom A4, değilse tam dolu sayfa
      }
      if(ns!==_ckSayfa){ _ckSayfa=ns; return true; } return false;
    }
    // [SINIRSIZ] uyarı ARTIK ANLIK (kaydedildi-bildirimi gibi): yalnız YENİ sayfaya taşınca belirir, ~2.4sn sonra söner (sürekli durmaz).
    var _ckUyariSon=1, _ckUyariTmr=null;
    function _ckUyariGoster(cp){ try{ var el=ov.querySelector('.ed-gd-ck-uyari'); if(!el) return; el.textContent='Bu not '+cp+'. A4 sayfasına taşıyor — çıktı '+cp+' ayrı sayfa olacak.'; el.classList.add('gor'); if(_ckUyariTmr) clearTimeout(_ckUyariTmr); _ckUyariTmr=setTimeout(function(){ try{ el.classList.remove('gor'); }catch(_){} }, 2400); }catch(_){} }
    function _ckUyariGuncelle(){ try{ if(!_ckSonsuz()){ _ckUyariSon=1; return; } var cp=_ckContentPages(); if(cp>_ckUyariSon && cp>1) _ckUyariGoster(cp); _ckUyariSon=cp; }catch(_){} }
    function U(v){ return v/scale; }                       // ekran -> src
    function noktaSrc(e){ var r=cv.getBoundingClientRect(); var x=U(e.clientX-r.left), y=U(e.clientY-r.top);
      if(_cz){ var m=_ckMarginEf(); x=Math.max(m.mx, Math.min(x, baseW-m.mx)); y=Math.max(m.my, Math.min(y, _ckTotH()-m.my)); }   // [ÇİZİM] kesik-çizgili kutu DIŞINA çizim yok; [SINIRSIZ] dikey sınır = tüm içerik yüksekliği (A4 altına çizilebilir)
      return { x:x, y:y }; }

    // ---- çizim ----
    // [YAZI KUTUSU SIKI 2026-11-10u] Gerçek glif metrikleri (actualBoundingBox) -> kutu/arka metne TAM otursun
    // (eski boyut*1.25 + 'top' baseline leading'i gereksiz ALT BOŞLUK bırakıyordu).
    function yaziMetrikPx(o, fpx){
      ctx.save(); ctx.font=(o.kalin?'bold ':'')+fpx+'px '+(o.font||'Arial'); var m=ctx.measureText(o.metin||' '); ctx.restore();
      var asc=m.actualBoundingBoxAscent, desc=m.actualBoundingBoxDescent;
      if(!(asc>0)) asc=fpx*0.8; if(!(desc>=0)) desc=fpx*0.22;
      return { w:m.width, asc:asc, desc:desc };
    }
    function yaziKutuSrc(o){   // src px (hit-test/seçim) — x,y SOL-ÜST, metne SIKI
      var pX=o.boyut*0.14, pY=o.boyut*0.1, mm=yaziMetrikPx(o, o.boyut);
      return { x:o.x-pX, y:o.y-pY, w:mm.w+pX*2, h:mm.asc+mm.desc+pY*2 };
    }
    function _stilAcik(){ try{ return localStorage.getItem('x_ck_stil')!=='0'; }catch(_){ return true; } }
    function _dolguAcik(){ try{ return localStorage.getItem('x_ck_dolgu')!=='0'; }catch(_){ return true; } }
    function _stilDash(stil, w){   // [ÇİZGİ STİLİ] ekran setLineDash deseni (px; kalınlıkla ölçekli). duz/yok -> []
      w=Math.max(1,w);
      if(stil==='kesikli') return [w*2.6, w*2.0];
      if(stil==='kesikliDar') return [w*1.3, w*1.3];
      if(stil==='noktali') return [Math.max(0.3,w*0.12), w*1.8];
      return [];
    }
    function _stilCtxUygula(cx, o, wpx){   // şekil stroke'u öncesi dash+cap kur
      if(!_stilAcik()){ cx.setLineDash([]); return; }
      var st=o.stil||'duz'; cx.setLineDash(_stilDash(st, wpx)); if(st==='noktali') cx.lineCap='round';
    }
    function cizObj(o){
      ctx.save();
      var _ac=_aciG(o);
      if(_ac && _donebilirMi(o)){ var _ck=objKutu(o), _cx=S(_ck.x+_ck.w/2), _cy=S(_ck.y+_ck.h/2); ctx.translate(_cx,_cy); ctx.rotate(_ac*Math.PI/180); ctx.translate(-_cx,-_cy); }   // [DÖNDÜR] nesneyi merkez etrafında gösterim-açısı (serbest + frame) kadar döndür
      if(o.t==='yazi'){
        var fs=S(o.boyut), pX=fs*0.14, pY=fs*0.1, mm=yaziMetrikPx(o, fs);
        var bx=S(o.x), by=S(o.y), baseY=by+mm.asc;   // o.y = görsel ÜST; baseline = üst + ascent (metne SIKI)
        ctx.font=(o.kalin?'bold ':'')+fs+'px '+(o.font||'Arial'); ctx.textBaseline='alphabetic';
        var _as=(typeof o.arka==='number')?o.arka:(o.arka?2:0);   // [ARKA] 0 saydam | 1 yarı saydam | 2 tam opak
        if(_as>0){ ctx.fillStyle=(_as===1?'rgba(0,0,0,0.38)':'rgba(0,0,0,0.82)'); ctx.fillRect(bx-pX, by-pY, mm.w+pX*2, mm.asc+mm.desc+pY*2); }
        ctx.fillStyle=_gostRenk(o.renk);
        if(_as===0){ ctx.lineWidth=Math.max(2,fs*0.08); ctx.strokeStyle='rgba(0,0,0,0.55)'; ctx.strokeText(o.metin||'', bx, baseY); }
        ctx.fillText(o.metin||'', bx, baseY);
      } else if(o.t==='dikdortgen'){
        if(o.dolgu){ ctx.save(); ctx.globalAlpha=(o.dolguA==null?1:o.dolguA); ctx.fillStyle=_gostRenk(o.dolgu); ctx.fillRect(S(o.x), S(o.y), S(o.w), S(o.h)); ctx.restore(); }   // [DOLGU] önce iç dolgu (opaklıkla), sonra kontur
        if(!(_stilAcik() && (o.stil||'duz')==='yok')){ ctx.lineWidth=S(o.kal); ctx.strokeStyle=_gostRenk(o.renk); _stilCtxUygula(ctx,o,S(o.kal));
          ctx.strokeRect(S(o.x), S(o.y), S(o.w), S(o.h)); }
        if(o.ic && (o.ic+'').trim() && !(_sekilTa && _sekilTa.__obj===o)) _ckSekilMetinCiz(o);   // [ŞEKİL METNİ] iç metin (sınır içinde, düzenlenirken textarea gösterilir -> çift çizme)
      } else if(o.t==='elips'){
        var _ecx=S(o.x+o.w/2), _ecy=S(o.y+o.h/2), _erx=Math.abs(S(o.w)/2), _ery=Math.abs(S(o.h)/2);
        if(o.dolgu){ ctx.save(); ctx.globalAlpha=(o.dolguA==null?1:o.dolguA); ctx.fillStyle=_gostRenk(o.dolgu); ctx.beginPath(); ctx.ellipse(_ecx,_ecy,_erx,_ery,0,0,Math.PI*2); ctx.fill(); ctx.restore(); }   // [DOLGU] iç dolgu
        if(!(_stilAcik() && (o.stil||'duz')==='yok')){ ctx.lineWidth=S(o.kal); ctx.strokeStyle=_gostRenk(o.renk); _stilCtxUygula(ctx,o,S(o.kal));
          ctx.beginPath(); ctx.ellipse(_ecx,_ecy,_erx,_ery,0,0,Math.PI*2); ctx.stroke(); }
        if(o.ic && (o.ic+'').trim() && !(_sekilTa && _sekilTa.__obj===o)) _ckSekilMetinCiz(o);   // [ŞEKİL METNİ] iç metin
      } else if(o.t==='ok'){
        if(!(_stilAcik() && (o.stil||'duz')==='yok')){
        ctx.lineWidth=S(o.kal); ctx.strokeStyle=_gostRenk(o.renk); ctx.fillStyle=_gostRenk(o.renk); ctx.lineCap='round'; _stilCtxUygula(ctx,o,S(o.kal));
        ctx.beginPath(); ctx.moveTo(S(o.x1),S(o.y1)); ctx.lineTo(S(o.x2),S(o.y2)); ctx.stroke();
        ctx.setLineDash([]);   // başlık (ok ucu) KESİKSİZ dolu üçgen
        if(!o.basliksiz){   // [ÇİZGİ] basliksiz = düz çizgi (ok başlığı YOK); normal ok'ta başlık çizilir
          var ang=Math.atan2(o.y2-o.y1, o.x2-o.x1), hl=Math.max(S(o.kal)*3.2, 10);
          ctx.beginPath(); ctx.moveTo(S(o.x2),S(o.y2));
          ctx.lineTo(S(o.x2)-hl*Math.cos(ang-0.42), S(o.y2)-hl*Math.sin(ang-0.42));
          ctx.lineTo(S(o.x2)-hl*Math.cos(ang+0.42), S(o.y2)-hl*Math.sin(ang+0.42));
          ctx.closePath(); ctx.fill();
        }
        }
      } else if(o.t==='kalem'){
        window._fircaCiz(ctx, o.nk||[], o.firca, _gostRenk(o.renk), o.kal, o.seed, scale, 0, 0, (_ekranMod && _ckKoyuMu()));   // [FIRÇA] fırça türüne göre (ekran: sc=scale, offset=0); fosforlu koyu ekranda screen
      } else if(o.t==='gorsel'){   // [ÇİZİM KAĞIDI] yerleştirilmiş görsel (yüklü değilse yüklenince yeniden çiz)
        if(o._cerceve){ _cerCiz(o); }   // [PDF GÖRSEL ÇERÇEVE] sabit çerçeve + içine clip'li görsel (Doldur/Sığdır/zoom/pan)
        else { var _im=_imgC[(o.b64||'').slice(0,48)];
          if(_im){ ctx.drawImage(_im, S(o.x), S(o.y), S(o.w), S(o.h)); }
          else { _ckImgYukle(o, function(){ ciz(); }); ctx.save(); ctx.fillStyle='rgba(180,190,205,.3)'; ctx.fillRect(S(o.x),S(o.y),S(o.w),S(o.h)); ctx.restore(); } }
      }
      ctx.restore();
    }
    function _ckImgYukle(o, cb){ var key=(o.b64||'').slice(0,48); if(_imgC[key]){ cb&&cb(_imgC[key]); return; } var im=new Image(); im.onload=function(){ _imgC[key]=im; cb&&cb(im); }; im.src='data:'+(o.mime||'image/png')+';base64,'+(o.b64||''); }
    // ===== [PDF GÖRSEL ÇERÇEVE] değiştirilen görsel = SABİT çerçeve (eski alan) + içine Doldur/Sığdır + büyüt/küçült/kaydır. Canlı clip+drawImage render; çıktı/kayıt için _cerBake (kırpılmış b64). Obje: {t:'gorsel', _cerceve, _oB64,_oMime (orijinal), _fit:'cover'|'contain', _zoom, _ox,_oy (0..1 odak)} =====
    function _cerOrig(o, cb){ var k='O'+((o._oB64||'').slice(0,40)); var im=_imgC[k]; if(im){ if(im.naturalWidth && cb) cb(im); return im; } im=new Image(); _imgC[k]=im; im.onload=function(){ try{ _cerBake(o); }catch(_){} try{ ciz(); }catch(_){} if(cb) cb(im); }; im.src='data:'+(o._oMime||'image/png')+';base64,'+(o._oB64||''); return im; }
    function _cerFit(o, iw, ih, fw, fh){ var iar=iw/Math.max(1,ih), far=fw/Math.max(1,fh); var base=(o._fit==='contain')?((iar>far)?(fw/iw):(fh/ih)):((iar>far)?(fh/ih):(fw/iw)); var sc=base*(o._zoom||1), dw=iw*sc, dh=ih*sc; var ox=(o._ox==null?0.5:o._ox), oy=(o._oy==null?0.5:o._oy); return {dw:dw, dh:dh, dx:fw/2-dw*ox, dy:fh/2-dh*oy}; }   // cover(doldur) | contain(sığdır) + zoom + odak -> hedef frame'e yerleşim
    function _cerCiz(o){ var k='O'+((o._oB64||'').slice(0,40)), im=_imgC[k]; var fx=S(o.x), fy=S(o.y), fw=S(o.w), fh=S(o.h);
      if(!im){ _cerOrig(o); im=_imgC[k]; }
      if(!im || !im.naturalWidth){ var bk=_imgC[(o.b64||'').slice(0,48)]; if(bk){ try{ ctx.drawImage(bk, fx,fy,fw,fh); }catch(_){} } else { ctx.save(); ctx.fillStyle='rgba(180,190,205,.3)'; ctx.fillRect(fx,fy,fw,fh); ctx.restore(); if(o.b64) _ckImgYukle(o,function(){ciz();}); } return; }
      var r=_cerFit(o, im.naturalWidth, im.naturalHeight, fw, fh); ctx.save(); ctx.beginPath(); ctx.rect(fx,fy,fw,fh); ctx.clip(); try{ ctx.drawImage(im, fx+r.dx, fy+r.dy, r.dw, r.dh); }catch(_){} ctx.restore(); }
    function _cerBake(o){ try{ var k='O'+((o._oB64||'').slice(0,40)), im=_imgC[k]; if(!im || !im.naturalWidth) return;
        var q=2, bw=Math.max(1,Math.round((o.w||1)*q)), bh=Math.max(1,Math.round((o.h||1)*q)); if(bw*bh>9000000){ var kk=Math.sqrt(9000000/(bw*bh)); bw=Math.max(1,Math.round(bw*kk)); bh=Math.max(1,Math.round(bh*kk)); }
        var c2=document.createElement('canvas'); c2.width=bw; c2.height=bh; var x2=c2.getContext('2d'); var r=_cerFit(o, im.naturalWidth, im.naturalHeight, bw, bh); x2.clearRect(0,0,bw,bh); x2.drawImage(im, r.dx, r.dy, r.dw, r.dh);
        var du=c2.toDataURL('image/png'); o.b64=du.split(',')[1]; o.mime='image/png'; var di=new Image(); var dk=(o.b64||'').slice(0,48); di.onload=function(){ _imgC[dk]=di; }; di.src=du;
      }catch(_){} }
    function _cerPan(o, base, dx, dy){ var k='O'+((o._oB64||'').slice(0,40)), im=_imgC[k]; if(!im||!im.naturalWidth) return; var r=_cerFit(o, im.naturalWidth, im.naturalHeight, (o.w||1), (o.h||1)); o._ox=Math.max(0,Math.min(1,(base._ox==null?0.5:base._ox) - dx/Math.max(1,r.dw))); o._oy=Math.max(0,Math.min(1,(base._oy==null?0.5:base._oy) - dy/Math.max(1,r.dh))); }
    function _cerSecili(){ return (_mdSess && secili.length===1 && secili[0] && secili[0]._cerceve) ? secili[0] : null; }   // tek seçili çerçeveli görsel — YALNIZ metinduz (PDF düzenle) oturumu açıkken ayar menüsü çıksın; düz seç modunda (metinduz'a hiç girilmemişken) görsele tıklayınca menü çıkmaz (seçim/taşıma normal çalışır)
    function _cerBul(reg){ if(!reg) return null; var rid='img'+Math.round(reg.x)+'_'+Math.round(reg.y); for(var i=0;i<objs.length;i++){ if(objs[i] && objs[i]._cerceve && objs[i]._imgReg===rid) return objs[i]; } return null; }   // [ÇERÇEVE] bu bölge zaten değiştirilmiş mi (framed obje var mı)
    function _cerPopKonumla(){   // [ÇERÇEVE] ayar menüsü (.ed-gd-cergrp) yüzer: seçili görselin ÜSTÜNDE (sağ-tık menüsü gibi); yoksa gizle. Pan/zoom/scroll'da yeniden konumlanır.
      var cg=ov.querySelector('.ed-gd-cergrp'); if(!cg) return; var o=_cerSecili(); if(!o){ cg.style.display='none'; return; }
      var _fb=cg.querySelector('.ed-gd-cer-fit'); if(_fb) _fb.classList.toggle('aktif', (o._fit||'cover')!=='contain');
      cg.style.display='flex';
      var r=cv.getBoundingClientRect(), ix=r.left+S(o.x), iy=r.top+S(o.y), iw=S(o.w), ih=S(o.h);
      var pw=cg.offsetWidth||210, ph=cg.offsetHeight||42;
      var left=ix+iw/2-pw/2, top=iy-ph-10; if(top<r.top+2) top=iy+ih+10;   // üstte yer yoksa altına
      left=Math.max(6, Math.min(left, (window.innerWidth||800)-pw-6)); top=Math.max(6, Math.min(top, (window.innerHeight||600)-ph-6));
      cg.style.left=left+'px'; cg.style.top=top+'px'; }
    function _imgAdopt(reg){ if(!reg || !_mdCv) return;   // [ÇERÇEVE] görsele tıkla -> dosya SORMADAN seç: orijinali render'dan kırpıp çerçeveli-seçili obje yap (Değiştir ile sonra swap)
      itUndo();
      var rid='img'+Math.round(reg.x)+'_'+Math.round(reg.y);
      for(var qi=objs.length-1; qi>=0; qi--){ if(objs[qi]._imgReg===rid) objs.splice(qi,1); }
      var cw=Math.max(1,Math.round(reg.w)), ch=Math.max(1,Math.round(reg.h));
      var c2=document.createElement('canvas'); c2.width=cw; c2.height=ch; var x2=c2.getContext('2d');
      try{ x2.drawImage(_mdCv, Math.round(reg.x), Math.round(reg.y), cw, ch, 0, 0, cw, ch); }catch(_){}
      var du; try{ du=c2.toDataURL('image/png'); }catch(_){ return; } var ob64=(du.split(',')[1]||'');
      var bg=_imgBgOrnekle(reg);
      objs.push({t:'dikdortgen', x:reg.x, y:reg.y, w:reg.w, h:reg.h, renk:bg, kal:0, stil:'yok', dolgu:bg, dolguA:1, _imgReg:rid});
      var o={t:'gorsel', x:reg.x, y:reg.y, w:reg.w, h:reg.h, _cerceve:true, _oB64:ob64, _oMime:'image/png', _fit:'cover', _zoom:1, _ox:0.5, _oy:0.5, _imgReg:rid, b64:'', mime:'image/png'};
      var im=new Image(); im.onload=function(){ try{ _cerBake(o); }catch(_){} try{ ciz(); }catch(_){} try{ _ckAutoKaydet(); }catch(_){} }; im.src=du; _imgC['O'+(ob64.slice(0,40))]=im;
      objs.push(o); secili=[o]; tool='sec'; _toolYansit(); _selBtn(); _mdHoverGizle(); _mdHover=null; ciz(); }
    function _cerDegistir(o){ if(!o||!o._cerceve) return;   // [ÇERÇEVE] zaten değiştirilmiş görseli YENİDEN değiştir (çerçeve korunur; yeni görsel + ayar sıfırlanır)
      var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
      inp.onchange=function(){ var f=inp.files&&inp.files[0]; if(!f) return; var rd=new FileReader(); rd.onload=function(){ try{ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return; var b64=du.slice(ci+1); var m=(du.slice(5,ci).split(';')[0])||'image/png'; itUndo(); o._oB64=b64; o._oMime=m; o._zoom=1; o._ox=0.5; o._oy=0.5; var im=new Image(); im.onload=function(){ _imgC['O'+(b64.slice(0,40))]=im; try{ _cerBake(o); }catch(_){} ciz(); try{ _ckAutoKaydet(); }catch(_){} }; im.src=du; }catch(_){} }; rd.readAsDataURL(f); };
      inp.click(); }
    function kutuKesisir(a,b){ return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y; }   // dikdörtgen kesişim (marquee seçim)
    function objKutu(o){
      if(o.t==='yazi'){ return yaziKutuSrc(o); }
      if(o.t==='dikdortgen'||o.t==='elips'){ return {x:Math.min(o.x,o.x+o.w), y:Math.min(o.y,o.y+o.h), w:Math.abs(o.w), h:Math.abs(o.h)}; }
      if(o.t==='ok'){ return {x:Math.min(o.x1,o.x2), y:Math.min(o.y1,o.y2), w:Math.abs(o.x2-o.x1), h:Math.abs(o.y2-o.y1)}; }
      if(o.t==='kalem'){ var xs=o.nk.map(function(p){return p.x;}), ys=o.nk.map(function(p){return p.y;}); var x0=Math.min.apply(null,xs), y0=Math.min.apply(null,ys); return {x:x0,y:y0,w:Math.max.apply(null,xs)-x0,h:Math.max.apply(null,ys)-y0}; }
      if(o.t==='gorsel'){ return {x:o.x, y:o.y, w:o.w, h:o.h}; }
      return {x:0,y:0,w:0,h:0};
    }
    // [ÇİZİM BOYUTLANDIR 2026-11-13] tek-tık seçili şekle tutamaçlarla yeniden boyut + çift-tık X-Y ölçü menüsü (bayrak x_ck_boyut='0' -> kapalı)
    function _boyutAcik(){ try{ return localStorage.getItem('x_ck_boyut')!=='0'; }catch(_){ return true; } }
    function _resizableMi(o){ return !!(o && (o.t==='dikdortgen'||o.t==='elips'||o.t==='ok'||(o.t==='gorsel'&&o._cerceve))); }   // [ÇERÇEVE] çerçeveli görsel de köşe tutamaçlarıyla boyutlanır (frame)
    // [DÖNDÜR 2026-11-14] serbest açı döndürme (Canva gibi tutamaç). Bayrak x_ck_dondur='0' -> kapalı.
    function _donAcik(){ try{ return localStorage.getItem('x_ck_dondur')!=='0'; }catch(_){ return true; } }
    function _donebilirMi(o){ return !!(o && (o.t==='dikdortgen'||o.t==='elips'||o.t==='yazi'||o.t==='gorsel'||o.t==='kalem')); }   // döndürme tutamacı olan tipler (kalem dahil; ok uçlarla döner)
    function _aci(o){ return (o && o.aci) ? o.aci : 0; }   // SERBEST açı (tutamaçla set edilen; derece, saat yönü)
    function _frameAci(o){ return (_yatay && o && (o.t==='yazi'||o.t==='gorsel')) ? -90 : 0; }   // [YAZI/GÖRSEL DÖN] yatayda metin/görsel frame -90° (CCW): toggle KONUMLARI CCW (üst->sol) döndürüyor -> glyph de AYNI yönde dönsün (içerik sayfayla birlikte, tutarlı). rect/elips w/h-swap, kalem noktalarla -> frame 0.
    function _aciG(o){ return ((((_aci(o)+_frameAci(o))%360)+360)%360); }   // GÖSTERİM açısı = serbest + frame (render/tutamaç/hit-test bununla hizalanır)
    function _rotP(px,py,cx,cy,deg){ var a=deg*Math.PI/180, c=Math.cos(a), s=Math.sin(a), dx=px-cx, dy=py-cy; return { x:cx+dx*c-dy*s, y:cy+dx*s+dy*c }; }   // (cx,cy) etrafında deg° döndür
    function _objMerkez(o){ if(o.t==='ok'){ return {x:(o.x1+o.x2)/2, y:(o.y1+o.y2)/2}; } var k=objKutu(o); return {x:k.x+k.w/2, y:k.y+k.h/2}; }
    function _pLocal(o,p){ var a=_aciG(o); if(!a) return p; var c=_objMerkez(o); return _rotP(p.x,p.y,c.x,c.y,-a); }   // pointer -> nesnenin döndürülmemiş yerel çerçevesi (hit-test/resize)
    function _dondurTutamac(o){ var k=objKutu(o), cx=k.x+k.w/2, cy=k.y+k.h/2, off=26/scale; return _rotP(cx, k.y+k.h+off, cx, cy, _aciG(o)); }   // döndürme tutamacı src konumu (alt-orta + offset, nesneyle döner)
    function _dondurVur(o,p){ var h=_dondurTutamac(o), t=13/scale; return (Math.abs(p.x-h.x)<=t && Math.abs(p.y-h.y)<=t); }
    function _sekilTutamaclari(o){   // NATIVE koordinatta tutamaçlar (döndürülmüşse pozisyonlar da döner)
      if(o.t==='ok'){ return [{k:'p1',x:o.x1,y:o.y1,yuvarlak:true},{k:'p2',x:o.x2,y:o.y2,yuvarlak:true}]; }
      var k=objKutu(o), cx=k.x+k.w/2, cy=k.y+k.h/2, a=_aciG(o);
      var hs=[{k:'nw',x:k.x,y:k.y},{k:'ne',x:k.x+k.w,y:k.y},{k:'sw',x:k.x,y:k.y+k.h},{k:'se',x:k.x+k.w,y:k.y+k.h},
              {k:'n',x:cx,y:k.y},{k:'s',x:cx,y:k.y+k.h},{k:'w',x:k.x,y:cy},{k:'e',x:k.x+k.w,y:cy}];
      if(a) hs=hs.map(function(h){ var r=_rotP(h.x,h.y,cx,cy,a); return {k:h.k,x:r.x,y:r.y}; });
      return hs;
    }
    function _tutamacVur(o,p){ var hs=_sekilTutamaclari(o), t=12/scale; for(var i=0;i<hs.length;i++){ if(Math.abs(p.x-hs[i].x)<=t && Math.abs(p.y-hs[i].y)<=t) return hs[i].k; } return null; }
    function _ckPxPerMm(){ var mmW=(_yatay?297:210); return (baseW||1240)/mmW; }   // A4 fiziksel ölçü: dikey 210mm / yatay 297mm genişlik
    var _boyutPop=null;
    function _boyutMenuKapat(){ if(_boyutPop && _boyutPop.parentNode) _boyutPop.parentNode.removeChild(_boyutPop); _boyutPop=null; }
    function _boyutMenuAc(o, ev){
      if(!(o && (o.t==='dikdortgen'||o.t==='elips'))) return;
      _boyutMenuKapat();
      var ppm=_ckPxPerMm(), k0=objKutu(o);
      var pop=document.createElement('div'); pop.className='ed-gd-boyut-pop';
      pop.innerHTML =
        '<div class="ed-gd-bp-baslik">Boyut (mm)</div>'+
        '<label class="ed-gd-bp-row"><span>Genişlik (mm)</span><input type="number" class="ed-gd-bp-w" min="1" step="1" value="'+Math.round(k0.w/ppm)+'"></label>'+   // [BİRİM] MİLİMETRE (gerçek A4 ölçü); Konumlandır paneli piksel
        '<label class="ed-gd-bp-row"><span>Yükseklik (mm)</span><input type="number" class="ed-gd-bp-h" min="1" step="1" value="'+Math.round(k0.h/ppm)+'"></label>'+
        '<label class="ed-gd-bp-oran"><input type="checkbox" class="ed-gd-bp-kilit"><span>En-boy oranını koru</span></label>'+
        '<div class="ed-gd-bp-alt"><button type="button" class="ed-gd-bp-iptal">İptal</button><button type="button" class="ed-gd-bp-uygula">Uygula</button></div>';
      ov.appendChild(pop); _boyutPop=pop;
      var cvR=cv.getBoundingClientRect(), pw=pop.offsetWidth, ph=pop.offsetHeight;
      var sx, sy;
      if(ev && ev.clientX!=null){ sx=ev.clientX+4; sy=ev.clientY+4; }   // sağ-tık konumuna (imlece) yerleştir
      else { sx=cvR.left+S(k0.x); sy=cvR.top+S(k0.y+k0.h)+8; }
      sx=Math.max(8, Math.min(sx, window.innerWidth-pw-8)); sy=Math.max(8, Math.min(sy, window.innerHeight-ph-8));
      pop.style.left=sx+'px'; pop.style.top=sy+'px';
      var wi=pop.querySelector('.ed-gd-bp-w'), hi=pop.querySelector('.ed-gd-bp-h');
      var kilit=pop.querySelector('.ed-gd-bp-kilit'), _ar=(k0.h>0)?(k0.w/k0.h):1;   // [ORAN KİLİDİ] en/boy; işaretlenince mevcut oranı kilitler, bir alan değişince diğeri orantılı
      kilit.addEventListener('change', function(){ if(kilit.checked){ var wv0=parseFloat(wi.value), hv0=parseFloat(hi.value); if(wv0>0 && hv0>0) _ar=wv0/hv0; } });
      wi.addEventListener('input', function(){ if(kilit.checked){ var wv0=parseFloat(wi.value); if(wv0>0) hi.value=Math.max(1,Math.round(wv0/_ar)); } });
      hi.addEventListener('input', function(){ if(kilit.checked){ var hv0=parseFloat(hi.value); if(hv0>0) wi.value=Math.max(1,Math.round(hv0*_ar)); } });
      function _uygula(){ var wv=parseFloat(wi.value), hv=parseFloat(hi.value);
        if(!(wv>0)||!(hv>0)){ _boyutMenuKapat(); return; }
        var kk=objKutu(o), m2=_ckMarginEf();
        var nw=Math.max(5, Math.min(wv*ppm, baseW-m2.mx-kk.x)), nh=Math.max(5, Math.min(hv*ppm, _ckTotH()-m2.my-kk.y));   // [SINIRSIZ] dikey sınır = tüm içerik yüksekliği
        itUndo(); o.x=kk.x; o.y=kk.y; o.w=nw; o.h=nh; ciz(); _boyutMenuKapat();
      }
      pop.querySelector('.ed-gd-bp-uygula').addEventListener('click', _uygula);
      pop.querySelector('.ed-gd-bp-iptal').addEventListener('click', _boyutMenuKapat);
      pop.addEventListener('keydown', function(ev2){ if(ev2.key==='Enter'){ ev2.preventDefault(); _uygula(); } else if(ev2.key==='Escape'){ ev2.preventDefault(); _boyutMenuKapat(); } });
      pop.addEventListener('pointerdown', function(ev2){ ev2.stopPropagation(); });
      setTimeout(function(){ try{ wi.focus(); wi.select(); }catch(_){} }, 0);
    }
    // ===== [M-a KONUMLANDIR PANELI] seçili öğe: boyut/konum/döndürme + sayfaya hizala + katman sırası (çizim + görsel editör ortak) =====
    var _oranKilit=false;
    var _katTab='duzenle', _katFilt='tum', _katDrag=null;   // [KATMANLAR] aktif sekme + liste filtresi (tum/ust) + sürükle-reorder durumu
    function _objShift(o,dx,dy){ if(o.t==='ok'){o.x1+=dx;o.y1+=dy;o.x2+=dx;o.y2+=dy;} else if(o.t==='kalem'){for(var _si=0;_si<o.nk.length;_si++){o.nk[_si].x+=dx;o.nk[_si].y+=dy;}} else {o.x+=dx;o.y+=dy;} }
    function _objScale(o,sx,sy,px,py){ function f(x,y){return {x:px+(x-px)*sx,y:py+(y-py)*sy};}
      if(o.t==='ok'){var a=f(o.x1,o.y1),b=f(o.x2,o.y2);o.x1=a.x;o.y1=a.y;o.x2=b.x;o.y2=b.y;}
      else if(o.t==='kalem'){for(var _si=0;_si<o.nk.length;_si++){var p=f(o.nk[_si].x,o.nk[_si].y);o.nk[_si].x=p.x;o.nk[_si].y=p.y;}}
      else if(o.t==='yazi'){var q=f(o.x,o.y);o.x=q.x;o.y=q.y; if(o.boyut) o.boyut=Math.max(4,o.boyut*sy);}
      else {var r=f(o.x,o.y);o.x=r.x;o.y=r.y; o.w*=sx; o.h*=sy;} }
    function _konumTekSec(){ return (secili.length===1)?secili[0]:null; }
    function _konumPanel(){ return ov.querySelector('.ed-gd-konum'); }
    function _konumAcik(){ var p=_konumPanel(); return !!(p && p.style.display!=='none'); }
    function _konumGuncelle(){ var p=_konumPanel(); if(!p || p.style.display==='none') return; if(_katTab==='katman'){ try{ _katmanRebuild(); }catch(_){} }   // [KATMANLAR] sekme açıksa listeyi tazele (seçim/konum/boyut değişince)
      var o=_konumTekSec();
      var gi=p.querySelector('.ed-gd-konum-ic'); if(gi) gi.style.opacity=o?'1':'0.4';
      Array.prototype.forEach.call(p.querySelectorAll('input,button[data-hiza],button[data-kat],.k-oran'),function(el){ el.disabled=!o; });
      if(!o) return; var k=objKutu(o);
      function set(sel,v){ var el=p.querySelector(sel); if(el && document.activeElement!==el) el.value=(Math.round(v*10)/10); }
      set('.k-x',k.x); set('.k-y',k.y); set('.k-w',k.w); set('.k-h',k.h); set('.k-aci',_aciG(o));
      var ob=p.querySelector('.k-oran'); if(ob) ob.classList.toggle('aktif',_oranKilit); }
    function _konumUygulaXY(){ var o=_konumTekSec(),p=_konumPanel(); if(!o) return; var k=objKutu(o); var nx=parseFloat(p.querySelector('.k-x').value), ny=parseFloat(p.querySelector('.k-y').value); if(isNaN(nx))nx=k.x; if(isNaN(ny))ny=k.y; itUndo(); _objShift(o,nx-k.x,ny-k.y); ciz(); _konumGuncelle(); }
    function _konumUygulaWH(hangi){ var o=_konumTekSec(),p=_konumPanel(); if(!o) return; var k=objKutu(o); if(!(k.w>0)||!(k.h>0)) return; var nw=parseFloat(p.querySelector('.k-w').value), nh=parseFloat(p.querySelector('.k-h').value); if(!(nw>0))nw=k.w; if(!(nh>0))nh=k.h; if(_oranKilit){ if(hangi==='w'){ nh=nw*(k.h/k.w); } else { nw=nh*(k.w/k.h); } } itUndo(); _objScale(o,nw/k.w,nh/k.h,k.x,k.y); ciz(); _konumGuncelle(); }
    function _konumUygulaAci(){ var o=_konumTekSec(),p=_konumPanel(); if(!o) return; var na=parseFloat(p.querySelector('.k-aci').value); if(isNaN(na))na=_aciG(o); itUndo(); o.aci=((((na-_frameAci(o))%360)+360)%360); ciz(); _konumGuncelle(); }
    function _hizala(yon){ var o=_konumTekSec(); if(!o) return; var k=objKutu(o), mm=_ckMarginEf(); itUndo();
      if(yon==='sol') _objShift(o, mm.mx-k.x, 0);
      else if(yon==='sag') _objShift(o, (baseW-mm.mx-k.w)-k.x, 0);
      else if(yon==='ust') _objShift(o, 0, mm.my-k.y);
      else if(yon==='alt') _objShift(o, 0, (_ckTotH()-mm.my-k.h)-k.y);   // [SINIRSIZ] "alt"a hizala = son sayfanın altı
      else if(yon==='ortah') _objShift(o, (baseW/2-k.w/2)-k.x, 0);
      else if(yon==='ortav') _objShift(o, 0, (baseH/2-k.h/2)-k.y);
      ciz(); _konumGuncelle(); }
    function _katman(yon){ var o=_konumTekSec(); if(!o) return; var i=objs.indexOf(o); if(i<0) return; itUndo(); objs.splice(i,1);
      if(yon==='one') objs.splice(Math.min(objs.length,i+1),0,o);
      else if(yon==='arka') objs.splice(Math.max(0,i-1),0,o);
      else if(yon==='enone') objs.push(o);
      else if(yon==='enarka') objs.unshift(o);
      ciz(); _konumGuncelle(); }
    function _konumPanelAc(ac){ var p=_konumPanel(),b=ov.querySelector('.ed-gd-konum-btn'); if(!p) return; p.style.display=ac?'flex':'none'; if(b) b.classList.toggle('aktif',ac); if(ac) _konumGuncelle(); }
    function _konumPanelToggle(){ _konumPanelAc(!_konumAcik()); }
    // ===== [KATMANLAR] Konumlandır panelindeki "Katmanlar" sekmesi: sayfadaki tüm öğeler üstten-alta (z-sırası),
    // her satır mini önizleme + ad; TIK = o öğeyi seç; SÜRÜKLE = z-sırasını değiştir (yalnız "Tümü"). "Üst üste gelenler" = seçili öğeyle kesişenler.
    function _katmanTabSec(which){ var p=_konumPanel(); if(!p) return; _katTab=which;
      var ic=p.querySelector('.ed-gd-konum-ic'), kat=p.querySelector('.ed-gd-konum-kat');
      if(ic) ic.style.display=(which==='katman')?'none':'';
      if(kat) kat.style.display=(which==='katman')?'flex':'none';
      Array.prototype.forEach.call(p.querySelectorAll('.ed-gd-ktab'),function(b){ b.classList.toggle('aktif', b.getAttribute('data-ktab')===which); });
      if(which==='katman') _katmanRebuild(); }
    function _katFiltSec(f){ _katFilt=f; var p=_konumPanel(); if(p){ Array.prototype.forEach.call(p.querySelectorAll('.ed-gd-kfilt'),function(b){ b.classList.toggle('aktif', b.getAttribute('data-kfilt')===f); }); } _katmanRebuild(); }
    function _kareMi(o){ var aw=Math.abs(o.w||0), ah=Math.abs(o.h||0); return (aw>0 && ah>0 && Math.min(aw,ah)/Math.max(aw,ah) >= 0.92); }   // [KATMANLAR AD] kenarlar ~eşit (%8 tolerans) -> kare / daire
    function _katmanAd(o){ if(o.t==='yazi'){ var m=(o.metin||'').trim(); return m?m:'Metin'; } if(o.t==='dikdortgen') return (_kareMi(o)?'Kare':'Dikdörtgen'); if(o.t==='elips') return (_kareMi(o)?'Daire':'Elips'); if(o.t==='ok') return (o.basliksiz?'Çizgi':'Ok'); if(o.t==='kalem') return 'Kalem'; if(o.t==='gorsel') return 'Görsel'; return 'Öğe'; }
    function _rrPath(c,x,y,w,h,r){ r=Math.min(r,w/2,h/2); c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
    function _katThumbObj(c,o,ox,oy,st){ function X(x){return ox+x*st;} function Y(y){return oy+y*st;} function Sv(v){return v*st;}
      c.save(); var a=_aciG(o);
      if(a && _donebilirMi(o)){ var k=objKutu(o), cx=X(k.x+k.w/2), cy=Y(k.y+k.h/2); c.translate(cx,cy); c.rotate(a*Math.PI/180); c.translate(-cx,-cy); }
      var col=_gostRenk(o.renk||'#111');
      if(o.t==='dikdortgen'){ if(o.dolgu){ c.save(); c.globalAlpha=(o.dolguA==null?1:o.dolguA); c.fillStyle=_gostRenk(o.dolgu); c.fillRect(X(o.x),Y(o.y),Sv(o.w),Sv(o.h)); c.restore(); } c.lineWidth=Math.max(0.7,Sv(o.kal||4)); c.strokeStyle=col; c.strokeRect(X(o.x),Y(o.y),Sv(o.w),Sv(o.h)); }
      else if(o.t==='elips'){ var ecx=X(o.x+o.w/2),ecy=Y(o.y+o.h/2),erx=Math.abs(Sv(o.w)/2),ery=Math.abs(Sv(o.h)/2); if(o.dolgu){ c.save(); c.globalAlpha=(o.dolguA==null?1:o.dolguA); c.fillStyle=_gostRenk(o.dolgu); c.beginPath(); c.ellipse(ecx,ecy,erx,ery,0,0,6.2832); c.fill(); c.restore(); } c.lineWidth=Math.max(0.7,Sv(o.kal||4)); c.strokeStyle=col; c.beginPath(); c.ellipse(ecx,ecy,erx,ery,0,0,6.2832); c.stroke(); }
      else if(o.t==='ok'){ c.lineWidth=Math.max(0.7,Sv(o.kal||4)); c.strokeStyle=col; c.fillStyle=col; c.lineCap='round'; c.beginPath(); c.moveTo(X(o.x1),Y(o.y1)); c.lineTo(X(o.x2),Y(o.y2)); c.stroke(); if(!o.basliksiz){ var ang=Math.atan2(o.y2-o.y1,o.x2-o.x1), hl=Math.max(Sv(o.kal||4)*3.2,3); c.beginPath(); c.moveTo(X(o.x2),Y(o.y2)); c.lineTo(X(o.x2)-hl*Math.cos(ang-0.42),Y(o.y2)-hl*Math.sin(ang-0.42)); c.lineTo(X(o.x2)-hl*Math.cos(ang+0.42),Y(o.y2)-hl*Math.sin(ang+0.42)); c.closePath(); c.fill(); } }
      else if(o.t==='kalem'){ var nk=o.nk||[]; if(nk.length){ c.lineWidth=Math.max(0.7,Sv(o.kal||3)); c.strokeStyle=col; c.lineCap='round'; c.lineJoin='round'; c.beginPath(); c.moveTo(X(nk[0].x),Y(nk[0].y)); for(var i=1;i<nk.length;i++) c.lineTo(X(nk[i].x),Y(nk[i].y)); c.stroke(); } }
      else if(o.t==='yazi'){ var fs=Math.max(5,Sv(o.boyut||40)); c.fillStyle=_gostRenk(o.renk||'#111'); c.font=(o.kalin?'bold ':'')+fs+'px '+(o.font||'Arial'); c.textBaseline='top'; c.fillText((o.metin||'').slice(0,40), X(o.x), Y(o.y)); }
      else if(o.t==='gorsel'){ var key=(o.b64||'').slice(0,48), im=_imgC[key]; if(im){ try{ c.drawImage(im, X(o.x),Y(o.y),Sv(o.w),Sv(o.h)); }catch(_){} } else { c.fillStyle='rgba(150,160,175,0.55)'; c.fillRect(X(o.x),Y(o.y),Sv(o.w),Sv(o.h)); _ckImgYukle(o,function(){ try{ if(_konumAcik() && _katTab==='katman') _katmanRebuild(); }catch(_){} }); } }
      c.restore(); }
    function _katmanThumb(o, tc){ var TW=46, TH=32, dpr=Math.max(1,Math.min(window.devicePixelRatio||1,3));
      tc.width=Math.round(TW*dpr); tc.height=Math.round(TH*dpr); tc.style.width=TW+'px'; tc.style.height=TH+'px';
      var c=tc.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,TW,TH);
      var pr=(baseH>0?baseW/baseH:0.707), pw, ph; if(TW/TH > pr){ ph=TH; pw=TH*pr; } else { pw=TW; ph=TW/pr; }
      var ox=(TW-pw)/2, oy=(TH-ph)/2, st=(baseW>0?pw/baseW:1);
      c.save(); _rrPath(c,ox,oy,pw,ph,3); c.clip();
      if(_cz && !_pdf){ c.fillStyle=_ckZeminRenk(); c.fillRect(ox,oy,pw,ph); } else if(base && base.width){ try{ c.drawImage(base,ox,oy,pw,ph); }catch(_){ c.fillStyle='#ccc'; c.fillRect(ox,oy,pw,ph); } } else { c.fillStyle='#fff'; c.fillRect(ox,oy,pw,ph); }
      try{ _katThumbObj(c,o,ox,oy,st); }catch(_){}
      c.restore();
      c.strokeStyle=(_ckKoyuMu()?'rgba(255,255,255,0.22)':'rgba(120,130,145,0.5)'); c.lineWidth=1; _rrPath(c,ox+0.5,oy+0.5,pw-1,ph-1,3); c.stroke(); }
    function _katmanRebuild(){ var p=_konumPanel(); if(!p) return; var liste=p.querySelector('.ed-gd-kat-liste'); if(!liste || _katDrag) return;
      var sel=_konumTekSec(), arr=[];
      for(var i=objs.length-1;i>=0;i--){ var o=objs[i]; if(_katFilt==='ust' && sel){ if(o!==sel && !kutuKesisir(objKutu(o),objKutu(sel))) continue; } arr.push(o); }
      liste.innerHTML='';
      if(!arr.length){ var bos=document.createElement('div'); bos.className='ed-gd-kat-bos'; bos.textContent=(_katFilt==='ust'?'Üst üste gelen öğe yok':'Katman yok'); liste.appendChild(bos); return; }
      arr.forEach(function(o){ var row=document.createElement('div'); row.className='ed-gd-kat-row'+((secili.indexOf(o)>=0)?' sec':''); row._kobj=o; row.title=_katmanAd(o);   // [ÇOKLU] seçili tüm öğelerin satırı vurgulanır (tek değil)
        var tut=document.createElement('span'); tut.className='ed-gd-kat-tut'; tut.innerHTML='<svg viewBox="0 0 20 20" width="12" height="16" fill="currentColor"><circle cx="7" cy="5" r="1.4"/><circle cx="13" cy="5" r="1.4"/><circle cx="7" cy="10" r="1.4"/><circle cx="13" cy="10" r="1.4"/><circle cx="7" cy="15" r="1.4"/><circle cx="13" cy="15" r="1.4"/></svg>';
        var tc=document.createElement('canvas'); tc.className='ed-gd-kat-th'; try{ _katmanThumb(o,tc); }catch(_){}
        var ad=document.createElement('span'); ad.className='ed-gd-kat-ad'; ad.textContent=_katmanAd(o);
        row.appendChild(tut); row.appendChild(tc); row.appendChild(ad); liste.appendChild(row); }); }
    function _katRowSec(o){ secili=[o]; tool='sec'; try{ _toolYansit(); }catch(_){} _selBtn(); ciz(); }
    function _katDragMove(y){ var p=_konumPanel(); if(!p) return; var liste=p.querySelector('.ed-gd-kat-liste'); if(!liste) return;
      var rows=Array.prototype.slice.call(liste.querySelectorAll('.ed-gd-kat-row'));
      var ind=liste.querySelector('.ed-gd-kat-ind'); if(!ind){ ind=document.createElement('div'); ind.className='ed-gd-kat-ind'; liste.appendChild(ind); }
      var tgt=rows.length; for(var i=0;i<rows.length;i++){ var r=rows[i].getBoundingClientRect(); if(y < r.top + r.height/2){ tgt=i; break; } }
      _katDrag.tgt=tgt;
      if(tgt<rows.length){ ind.style.top=rows[tgt].offsetTop+'px'; } else if(rows.length){ var last=rows[rows.length-1]; ind.style.top=(last.offsetTop+last.offsetHeight+3)+'px'; } else { ind.style.top='0px'; }
      ind.style.display='block'; }
    function _katDragBitir(){ var p=_konumPanel(), liste=p?p.querySelector('.ed-gd-kat-liste'):null;
      var rows=liste?Array.prototype.slice.call(liste.querySelectorAll('.ed-gd-kat-row')):[];
      var vis=rows.map(function(r){ return r._kobj; }), from=vis.indexOf(_katDrag.obj), tgt=(_katDrag.tgt==null?vis.length:_katDrag.tgt);
      if(from>=0){ vis.splice(from,1); var insAt=(tgt>from?tgt-1:tgt); insAt=Math.max(0,Math.min(insAt,vis.length)); vis.splice(insAt,0,_katDrag.obj);
        if(insAt!==from){ itUndo(); objs=vis.slice().reverse(); ciz(); } }
      var ind=liste&&liste.querySelector('.ed-gd-kat-ind'); if(ind) ind.style.display='none';
      _katDrag=null; _katmanRebuild(); }
    function ciz(){
      if(_cz && _ckSonsuz() && _ckSayfaGuncelle()) olcekle();   // [SINIRSIZ] içerik değişince sayfa sayısı (dolu+1) güncellenir -> tuval boyu ayarlanır (alta çizdikçe oto-uzar)
      olcekleGerek();
      ctx.setTransform(_dpr,0,0,_dpr,0,0);   // [S DPR] mantıksal koordinatta çiz (S(v)=v*scale aynen); bağlam cihaz pikseline eşler -> keskin
      ctx.clearRect(0,0,_cw,_ch);
      if(_cz && !_pdf){ ctx.fillStyle=_ckZeminRenk(); ctx.fillRect(0,0,_cw,_ch); }   // [ÇİZİM TEMA] A4 zemini EKRANDA temaya göre (koyu/açık); KAYDET'te şeffaf (çıktı beyaz)
      else ctx.drawImage((_pdfHiBase||base),0,0,_cw,_ch);   // [PDF MOTORU] zemin = render edilmis sayfa; [ZOOM NET] yakinlasinca hi-res taban varsa onu (keskin)
      if(_cz && _ckSonsuz()){ _ckSonsuzGuide(ctx); }   // [SINIRSIZ] çok-sayfa: sürekli çizgili/kareli + sayfa-sınırı + "Sayfa N"
      else {
        if(_cz && _cizgili) _ckCizgiCiz(ctx, _cw, _ch);   // [ÇİZİM KAĞIDI] çizgili defter (dinamik, taban beyaz)
        if(_cz && _kareli) _ckKareliCiz(ctx, _cw, _ch);   // [ÇİZİM KAĞIDI] kareli defter (dinamik, taban beyaz)
        if(_cz && !_pdf) _ckMarginCiz(ctx, _cw, _ch);   // [ÇİZİM KAĞIDI] Word-sayfası margin kılavuzu (ekran-only); [PDF MOTORU] PDF sayfasinda YOK
      }
      for(var i=0;i<objs.length;i++) cizObj(objs[i]);
      if(_pdf && tool==='metinduz'){ _mdOverlayCiz(); }   // [PDF DÜZENLE] metin grup kutuları (mavi) + görsel kutuları (yeşil) + hover + durum
      if(_pdf && tool==='vurgula' && !_mdSess){ _mdOverlayCiz(); }   // [PDF VURGU] yalnız yükleniyor banner'ı (sürükleme önizlemesi DOM'da; canvas yeniden çizilmez)
      for(var _si=0;_si<secili.length;_si++){ var _so=secili[_si]; if(_so.t==='ok' && secili.length===1) continue;   // [BOYUTLANDIR] tek seçili çizgi/ok: kesikli kutu YOK (yalnız 2 uç noktası)
        var k=objKutu(_so); var _sa=_aciG(_so); ctx.save(); ctx.setLineDash([5,4]); ctx.lineWidth=1.5; ctx.strokeStyle='#1d9bf0';
        if(_sa && _donebilirMi(_so)){ var _scx=S(k.x+k.w/2), _scy=S(k.y+k.h/2); ctx.translate(_scx,_scy); ctx.rotate(_sa*Math.PI/180); ctx.translate(-_scx,-_scy); }   // [DÖNDÜR] seçim kutusu da döner
        ctx.strokeRect(S(k.x)-3,S(k.y)-3,S(k.w)+6,S(k.h)+6); ctx.restore(); }
      if(_boyutAcik() && secili.length===1 && _resizableMi(secili[0])){ var _hh=_sekilTutamaclari(secili[0]); ctx.save(); ctx.fillStyle='#fff'; ctx.strokeStyle='#1d9bf0'; ctx.lineWidth=1.5; for(var _hj=0;_hj<_hh.length;_hj++){ var _hx=S(_hh[_hj].x), _hy=S(_hh[_hj].y); ctx.beginPath(); if(_hh[_hj].yuvarlak){ ctx.arc(_hx,_hy,5.5,0,6.2832); } else { ctx.rect(_hx-5,_hy-5,10,10); } ctx.fill(); ctx.stroke(); } ctx.restore(); }   // [BOYUTLANDIR] tek seçili şekil -> tutamaçlar
      if(_donAcik() && secili.length===1 && _donebilirMi(secili[0])){   // [DÖNDÜR] döndürme tutamacı: dönüşüm ikonlu daire + (dönerken) derece göstergesi
        var _rSo=secili[0], _rk=objKutu(_rSo), _rc={x:_rk.x+_rk.w/2, y:_rk.y+_rk.h/2};
        var _rbm=_rotP(_rc.x, _rk.y+_rk.h, _rc.x, _rc.y, _aciG(_rSo)), _rh=_dondurTutamac(_rSo);
        var hx=S(_rh.x), hy=S(_rh.y);
        ctx.save(); ctx.setLineDash([]);
        ctx.strokeStyle='#1d9bf0'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(S(_rbm.x),S(_rbm.y)); ctx.lineTo(hx,hy); ctx.stroke();   // bağlantı çizgisi
        ctx.beginPath(); ctx.arc(hx,hy,11,0,6.2832); ctx.fillStyle='#fff'; ctx.fill(); ctx.strokeStyle='#1d9bf0'; ctx.lineWidth=1.5; ctx.stroke();   // beyaz daire
        // dönüşüm ikonu: mavi çift dairesel ok
        ctx.strokeStyle='#1d9bf0'; ctx.fillStyle='#1d9bf0'; ctx.lineWidth=1.6; ctx.lineCap='round'; var _ir=5.4;
        function _okUcu(a){ var px=hx+_ir*Math.cos(a), py=hy+_ir*Math.sin(a), t=a+Math.PI/2; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+3.6*Math.cos(t-0.55),py+3.6*Math.sin(t-0.55)); ctx.lineTo(px+3.6*Math.cos(t+0.55),py+3.6*Math.sin(t+0.55)); ctx.closePath(); ctx.fill(); }
        ctx.beginPath(); ctx.arc(hx,hy,_ir, Math.PI*1.12, Math.PI*1.9); ctx.stroke(); _okUcu(Math.PI*1.9);
        ctx.beginPath(); ctx.arc(hx,hy,_ir, Math.PI*0.12, Math.PI*0.9); ctx.stroke(); _okUcu(Math.PI*0.9);
        ctx.restore();
        if(drag && drag.tip==='dondur'){   // [DÖNDÜR] dönerken derece göstergesi (tutamacın yanında)
          var _deg=Math.round(_aciG(_rSo))+'°';
          ctx.save(); ctx.font='bold 13px -apple-system,Segoe UI,Arial'; ctx.textBaseline='middle'; ctx.textAlign='left';
          var _tw=ctx.measureText(_deg).width, _pw=_tw+14, _ph=23, _lx=hx+17, _ly=hy;
          ctx.fillStyle='rgba(17,24,36,0.94)'; ctx.beginPath();
          (function(x,y,w,h,r){ ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); })(_lx,_ly-_ph/2,_pw,_ph,6);
          ctx.fill(); ctx.strokeStyle='rgba(29,155,240,0.7)'; ctx.lineWidth=1; ctx.stroke();
          ctx.fillStyle='#fff'; ctx.fillText(_deg,_lx+7,_ly+0.5); ctx.restore();
        }
      }
      if(marq){ ctx.save(); ctx.setLineDash([4,3]); ctx.lineWidth=1; ctx.strokeStyle='#1d9bf0'; ctx.fillStyle='rgba(29,155,240,0.14)'; ctx.fillRect(S(marq.x),S(marq.y),S(marq.w),S(marq.h)); ctx.strokeRect(S(marq.x),S(marq.y),S(marq.w),S(marq.h)); ctx.restore(); }
      if(tool==='kirp' && crop){
        ctx.save();
        var _kx=S(crop.x),_ky=S(crop.y),_kw=S(crop.w),_kh=S(crop.h), _mac=_kirpMac();
        if(_mac){   // [MAC KIRP] dış bölge: bulanık görsel + %30 karartma (iOS/modern kırpma hissi)
          ctx.save();
          ctx.beginPath(); ctx.rect(0,0,_cw,_ch); ctx.rect(_kx,_ky,_kw,_kh); ctx.clip('evenodd');   // crop dikdörtgeni delik (evenodd) -> yalnız DIŞ bölge
          var _bl2=Math.max(3, Math.round(Math.min(_cw,_ch)*0.015));
          try{ ctx.filter='blur('+_bl2+'px)'; ctx.drawImage(base,0,0,_cw,_ch); ctx.filter='none'; }catch(_){}   // ana çizimle aynı base, bulanık (filter desteklenmezse yalnız karartma)
          ctx.fillStyle='rgba(0,0,0,0.30)'; ctx.fillRect(0,0,_cw,_ch);
          ctx.restore();
        } else {
          ctx.fillStyle='rgba(0,0,0,0.45)';
          ctx.fillRect(0,0,_cw,S(crop.y));
          ctx.fillRect(0,S(crop.y+crop.h),_cw,_ch-S(crop.y+crop.h));
          ctx.fillRect(0,S(crop.y),S(crop.x),S(crop.h));
          ctx.fillRect(S(crop.x+crop.w),S(crop.y),_cw-S(crop.x+crop.w),S(crop.h));
        }
        if(_mac && _kw>26 && _kh>26){   // [MAC KIRP] 3x3 üçte-bir ızgara (kutu içinde)
          ctx.strokeStyle='rgba(255,255,255,0.38)'; ctx.lineWidth=1; ctx.beginPath();
          ctx.moveTo(_kx+_kw/3,_ky); ctx.lineTo(_kx+_kw/3,_ky+_kh); ctx.moveTo(_kx+2*_kw/3,_ky); ctx.lineTo(_kx+2*_kw/3,_ky+_kh);
          ctx.moveTo(_kx,_ky+_kh/3); ctx.lineTo(_kx+_kw,_ky+_kh/3); ctx.moveTo(_kx,_ky+2*_kh/3); ctx.lineTo(_kx+_kw,_ky+2*_kh/3);
          ctx.stroke();
        }
        ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.strokeRect(_kx,_ky,_kw,_kh);
        var hs=5; ctx.fillStyle='#fff';
        [[crop.x,crop.y],[crop.x+crop.w,crop.y],[crop.x,crop.y+crop.h],[crop.x+crop.w,crop.y+crop.h]].forEach(function(c){ ctx.fillRect(S(c[0])-hs,S(c[1])-hs,hs*2,hs*2); });
        if(_mac){   // [MAC KIRP] kenar-ortası tutamaçları (kısa çubuk) + canlı boyut etiketi
          var _bl=9;
          ctx.fillRect(_kx+_kw/2-_bl,_ky-2,_bl*2,4); ctx.fillRect(_kx+_kw/2-_bl,_ky+_kh-2,_bl*2,4);
          ctx.fillRect(_kx-2,_ky+_kh/2-_bl,4,_bl*2); ctx.fillRect(_kx+_kw-2,_ky+_kh/2-_bl,4,_bl*2);
          var _lbl=Math.round(crop.w)+' × '+Math.round(crop.h);
          ctx.font='bold 12px -apple-system,Segoe UI,Arial'; ctx.textBaseline='middle'; ctx.textAlign='left';
          var _ltw=ctx.measureText(_lbl).width, _lpw=_ltw+14, _lph=22, _llx=_kx, _lly=_ky-6-_lph/2;
          if(_lly-_lph/2<2) _lly=_ky+6+_lph/2;
          ctx.fillStyle='rgba(17,24,36,0.92)'; ctx.beginPath();
          (function(x,y,w,h,r){ ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); })(_llx,_lly-_lph/2,_lpw,_lph,5);
          ctx.fill(); ctx.fillStyle='#fff'; ctx.fillText(_lbl,_llx+7,_lly+0.5);
        }
        ctx.restore();
      }
      if(_kilavuzlar.length){   // [HİZALAMA KILAVUZU] Canva/Adobe-vari: hizalama kesik çizgileri (KIRMIZI) + eşit-aralık indikatörleri (pembe)
        ctx.save(); ctx.lineWidth=1.3;
        for(var _gl2=0;_gl2<_kilavuzlar.length;_gl2++){ var _g=_kilavuzlar[_gl2];
          if(_g.t==='line'){ ctx.strokeStyle='rgba(234,40,52,0.96)'; ctx.setLineDash([6,5]); ctx.beginPath();
            if(_g.yon==='v'){ ctx.moveTo(S(_g.pos),S(_g.a)); ctx.lineTo(S(_g.pos),S(_g.b)); } else { ctx.moveTo(S(_g.a),S(_g.pos)); ctx.lineTo(S(_g.b),S(_g.pos)); }
            ctx.stroke();
          } else if(_g.t==='gap'){ ctx.strokeStyle='rgba(236,64,122,0.95)'; ctx.setLineDash([]);   // eşit-aralık: düz segment + iki uç tırnağı (pembe)
            if(_g.yon==='h'){ var _gy=S(_g.pos),_gx1=S(_g.x1),_gx2=S(_g.x2); ctx.beginPath(); ctx.moveTo(_gx1,_gy); ctx.lineTo(_gx2,_gy); ctx.moveTo(_gx1,_gy-4); ctx.lineTo(_gx1,_gy+4); ctx.moveTo(_gx2,_gy-4); ctx.lineTo(_gx2,_gy+4); ctx.stroke(); }
            else { var _gx=S(_g.pos),_gy1=S(_g.x1),_gy2=S(_g.x2); ctx.beginPath(); ctx.moveTo(_gx,_gy1); ctx.lineTo(_gx,_gy2); ctx.moveTo(_gx-4,_gy1); ctx.lineTo(_gx+4,_gy1); ctx.moveTo(_gx-4,_gy2); ctx.lineTo(_gx+4,_gy2); ctx.stroke(); }
          }
        }
        ctx.setLineDash([]); ctx.restore();
      }
      if(_cz && _ckSonsuz()) _ckUyariGuncelle();   // [SINIRSIZ] sayfa aşımı uyarısını güncel tut
      try{ _cerPopKonumla(); }catch(_){}   // [ÇERÇEVE] ayar menüsü seçili görseli takip etsin (pan/zoom/taşıma/scroll)
    }
    var _olW=0,_olH=0;
    function olcekleGerek(){ if(sar.clientWidth!==_olW||sar.clientHeight!==_olH){ _olW=sar.clientWidth; _olH=sar.clientHeight; olcekle(); } }

    // ---- geri al (editör-içi) ----
    function anlik(){ return { objs:JSON.parse(JSON.stringify(objs)), b:base.src, w:baseW, h:baseH, cizgili:_cizgili, kareli:_kareli, yatay:_yatay, ckSayfa:_ckSayfa }; }
    function itUndo(){ hist.push(anlik()); if(hist.length>40) hist.shift(); redoHist=[]; _geriBtn(); if(_ckPager && !_ckDirty){ _ckDirty=true; _ckKaydetBtnGuncelle(); } try{ _ckAutoKaydet(); }catch(_){} }   // YENİ değişiklik -> ileri yığını geçersiz + [PAGER] dirty işaretle + [OTO-KAYIT] debounce planla
    function _uygula(s){ objs=JSON.parse(JSON.stringify(s.objs)); if(s.ckSayfa!==undefined) _ckSayfa=Math.max(1, s.ckSayfa|0); if(s.cizgili!==undefined){ _cizgili=!!s.cizgili; var _cb=ov.querySelector('.ed-gd-ckcizgili'); if(_cb) _cb.classList.toggle('aktif',_cizgili); } if(s.kareli!==undefined){ _kareli=!!s.kareli; var _kb=ov.querySelector('.ed-gd-ckkareli'); if(_kb) _kb.classList.toggle('aktif',_kareli); } if(s.yatay!==undefined){ _yatay=!!s.yatay; var _yb=ov.querySelector('.ed-gd-ckyatay'); if(_yb) _yb.classList.toggle('aktif',_yatay); } if(base.src!==s.b){ var ni=new Image(); ni.onload=function(){ base=ni; baseW=s.w; baseH=s.h; _ckSayfaGuncelle(); olcekle(); ciz(); }; ni.src=s.b; } else { baseW=s.w; baseH=s.h; } secili=[]; _ckSayfaGuncelle(); _selBtn(); olcekle(); ciz(); }
    function geriAl(){ if(!hist.length) return; redoHist.push(anlik()); _uygula(hist.pop()); _geriBtn(); }
    function ileriAl(){ if(!redoHist.length) return; hist.push(anlik()); _uygula(redoHist.pop()); _geriBtn(); }
    function _geriBtn(){ var g=ov.querySelector('.ed-gd-geri'); if(g) g.disabled=!hist.length; var f=ov.querySelector('.ed-gd-ileri'); if(f) f.disabled=!redoHist.length; }
    function _selBtn(){ var b=ov.querySelector('.ed-gd-sil'); if(b){ function _t(x){ try{ b.setAttribute('data-tip',x); b.removeAttribute('title'); }catch(_){} }   // [TOOLTIP FIX] özel tooltip data-tip okur + ilk hover'da title'ı data-tip'e taşıyıp siler; dinamik tooltip'i data-tip'e yaz + native title kaldır (çift/eski tooltip olmasın)
      if(secili.length){ b.disabled=false; _t('Seçiliyi sil'); b.classList.remove('ed-gd-sil-sayfa'); } else if(_ckPager){ b.disabled=false; _t('Sayfayı sil'); b.classList.add('ed-gd-sil-sayfa'); } else { b.disabled=true; _t('Seçiliyi sil'); b.classList.remove('ed-gd-sil-sayfa'); } }   // [PAGER] seçili yok + çok-sayfa -> Sil = SAYFA sil (tooltip değişir); seçili var -> öge sil
      try{ var _kb=ov.querySelector('.ed-gd-konum-btn'); if(_kb){
        if(!objs.length){ _konumPanelAc(false); _kb.style.display='none'; _kb.disabled=true; }   // [#2 ŞERH] A4 TAMAMEN BOŞ (son öğe de silindi) -> konumlandıracak bir şey yok -> paneli KAPAT + butonu gizle
        else { var _varSec=(secili.length>=1), _acik=_konumAcik(); _kb.style.display=(_varSec||_acik)?'':'none'; _kb.disabled=!(_varSec||_acik); }   // A4'te öğe VAR: en az bir seçili VEYA panel açık -> buton görünür; seçim kalkınca panel KAPANMAZ (kalıcı; komşuya atlamaz, yalnız X/toggle kapatır)
      } }catch(_){}   // [M-a U + ÇOKLU + #2]
      try{ _konumGuncelle(); }catch(_){}   // [M-a] seçim değişince panel alanlarını güncelle
      var gd=ov.querySelector('.ed-gd-gorseldz'); if(gd) gd.style.display=(_cz && secili.length===1 && secili[0] && secili[0].t==='gorsel')?'inline-flex':'none'; try{ _metgrpUygula(); }catch(_){} }

    // ---- hit test ----
    function noktaMesafe(px,py,ax,ay,bx,by){ var dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy; if(l2===0) return Math.hypot(px-ax,py-ay); var t=((px-ax)*dx+(py-ay)*dy)/l2; t=Math.max(0,Math.min(1,t)); return Math.hypot(px-(ax+t*dx),py-(ay+t*dy)); }
    function vurus(p){
      var _mdKilit=true; try{ _mdKilit=(localStorage.getItem('x_md_kilit')!=='0'); }catch(_){}   // [PDF METİN KİLİT] metinduz düzenleme nesnesi (örtü+yeni yazı) yerinde kilitli mi
      for(var i=objs.length-1;i>=0;i--){ var o=objs[i];
        if((o._cerceve || o._imgReg || (o._md && _mdKilit)) && secili.indexOf(o)<0) continue;   // [PDF DÜZENLE] çerçeveli görsel + whiteout + metinduz düzenleme (örtü+yeni yazı, _md) düz seç modunda TIKLA-SEÇİLEMEZ/SÜRÜKLENEMEZ -> kazara ayrılıp orijinali açığa çıkaramaz (kullanıcı isteği "grupla+kilitle"); PDF içeriği yalnız metinduz aracıyla seçilir/düzenlenir. Zaten seçiliyse (metinduz'dan gelen) ATLANMAZ. Bayrak x_md_kilit=0 -> kilit kapalı (eski; sürüklenebilir).
        var pl=_pLocal(o,p);   // [DÖNDÜR] döndürülmüşse pointer'ı yerel çerçeveye çevir
        if(o.t==='ok'){ if(noktaMesafe(pl.x,pl.y,o.x1,o.y1,o.x2,o.y2) <= Math.max(o.kal*1.5,10)) return o; }
        else if(o.t==='kalem'){ for(var j=1;j<o.nk.length;j++){ if(noktaMesafe(pl.x,pl.y,o.nk[j-1].x,o.nk[j-1].y,o.nk[j].x,o.nk[j].y) <= Math.max(o.kal*1.5,10)) return o; } }
        else { var k=objKutu(o); if(pl.x>=k.x-6 && pl.x<=k.x+k.w+6 && pl.y>=k.y-6 && pl.y<=k.y+k.h+6) return o; }
      }
      return null;
    }
    // [MAC KIRP 2026-11-22] macOS Önizleme-vari kırpma: açılış önerisi (tüm görsel) + 8 tutamaç (4 köşe + 4 kenar) + 3x3 ızgara + canlı WxH + klavye. Bayrak x_kirp_mac='0' -> eski (köşe-only, önerisiz).
    function _kirpMac(){ try{ return localStorage.getItem('x_kirp_mac')!=='0'; }catch(_){ return true; } }
    function _kirpKabaPtr(){ try{ return !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); }catch(_){ return false; } }
    function _kirpImlec(m){ if(!m) return 'crosshair'; if(m.tasi) return 'move'; if(m.kenar) return (m.kenar==='n'||m.kenar==='s')?'ns-resize':'ew-resize'; if(m.kose) return (m.kose==='x_y'||m.kose==='xw_yh')?'nwse-resize':'nesw-resize'; return 'crosshair'; }
    function cropTut(p){
      if(!crop) return null; var t=(_kirpKabaPtr()?16:12)/scale;
      var kose=[['x','y',crop.x,crop.y],['xw','y',crop.x+crop.w,crop.y],['x','yh',crop.x,crop.y+crop.h],['xw','yh',crop.x+crop.w,crop.y+crop.h]];
      for(var i=0;i<kose.length;i++){ if(Math.abs(p.x-kose[i][2])<=t && Math.abs(p.y-kose[i][3])<=t) return {kose:kose[i][0]+'_'+kose[i][1]}; }
      if(_kirpMac()){   // [MAC KIRP] kenar-ortası tutamaçları (köşelerden SONRA -> köşe önceliği)
        var inX=(p.x>=crop.x-t && p.x<=crop.x+crop.w+t), inY=(p.y>=crop.y-t && p.y<=crop.y+crop.h+t);
        if(inX && Math.abs(p.y-crop.y)<=t) return {kenar:'n'};
        if(inX && Math.abs(p.y-(crop.y+crop.h))<=t) return {kenar:'s'};
        if(inY && Math.abs(p.x-crop.x)<=t) return {kenar:'w'};
        if(inY && Math.abs(p.x-(crop.x+crop.w))<=t) return {kenar:'e'};
      }
      if(p.x>=crop.x && p.x<=crop.x+crop.w && p.y>=crop.y && p.y<=crop.y+crop.h) return {tasi:true};
      return null;
    }

    // ---- pointer ----
    var drag=null, ptrs={}, pinch=null;   // [ÇİZİM PINCH] aktif parmaklar + pinch durumu (iki parmak = yakınlaştır/pan)
    var _momRAF=0, _panVy=0, _panLastTop=0, _panLastT=0;   // [İKİ PARMAK İVME] iki-parmak kaydırma hızı + sönümlemeli devam (flick = uzun kağıtta hızlı gezinme)
    function _momDur(){ if(_momRAF){ try{ cancelAnimationFrame(_momRAF); }catch(_){} _momRAF=0; } _panVy=0; _panLastT=0; }
    function _momBasla(){ if(!(Math.abs(_panVy)>0.08)){ _panVy=0; return; } var _v=_panVy; _panVy=0; if(_momRAF){ try{ cancelAnimationFrame(_momRAF); }catch(_){} } function _step(){ _v*=0.93; var _b=sar.scrollTop; sar.scrollTop += _v*16; if(Math.abs(_v)<0.03 || Math.abs(sar.scrollTop-_b)<0.5){ _momRAF=0; return; } _momRAF=requestAnimationFrame(_step); } _momRAF=requestAnimationFrame(_step); }   // [İKİ PARMAK İVME] sönümlemeli kaydırma (scrollTop kendiliğinden sınırlanır -> uçta durur)
    // [PALM REJECTION] tablet: parmak ucu / kalem ile yazarken avuç (topuk) değmesi işlememeli (hibrit, bayrak x_ck_palm).
    var _sonKalemT=0, _kalemDown=false, _dragBaslaT=0, _penGorulduMu=false;   // kalem (pen) son kullanım + aktif-down + çizim başlangıç zamanı; _penGorulduMu=bu oturumda hiç gerçek kalem(Pencil) dokundu mu -> boyut-tabanlı avuç-reddi YALNIZ o zaman devreye girer (parmakla çizen iPhone kullanıcısı asla engellenmez)
    // [HİZALAMA KILAVUZU 2026-11-19] Canva/Adobe akıllı kılavuzlar: sürüklerken diğer öğelerin + sayfanın kenar/merkezlerine
    // hizalanınca kesik çizgi + snap (Faz1), ayrıca eşit-aralık (Faz2). Alt basılıyken snap geçici KAPALI. Bayrak x_ck_hizalama.
    var _kilavuzlar=[];   // aktif kılavuzlar: {t:'line',yon:'v'|'h',pos,a,b} (hizalama) | {t:'gap',yon:'h'|'v',pos,x1,x2} (eşit-aralık indikatörü)
    function _hizalamaAcik(){ try{ return localStorage.getItem('x_ck_hizalama')!=='0'; }catch(_){ return true; } }
    function _grupKutu(list){ var l=1/0,t=1/0,r=-1/0,b=-1/0; for(var i=0;i<list.length;i++){ var k=objKutu(list[i]); if(k.x<l)l=k.x; if(k.y<t)t=k.y; if(k.x+k.w>r)r=k.x+k.w; if(k.y+k.h>b)b=k.y+k.h; } return {l:l,t:t,r:r,b:b}; }
    function _gapSeg(a,b,pos,yatay){ return yatay ? {t:'gap',yon:'h',pos:pos,x1:a,x2:b} : {t:'gap',yon:'v',pos:pos,x1:a,x2:b}; }
    // [FAZ2 EŞİT ARALIK] tek eksende: (A) dragged iki yan komşu arasında -> boşlukları eşitle; (B) tek yanda 2 statik -> onların boşluğuna eşitle (sıra devamı). gaps=indikatör segment.
    function _esitAralik(gLo,gHi,pLo,pHi,statik,thr,yatay){
      var W=gHi-gLo, band=[];
      for(var i=0;i<statik.length;i++){ var so=statik[i], sLo=yatay?so.l:so.t, sHi=yatay?so.r:so.b, p0=yatay?so.t:so.l, p1=yatay?so.b:so.r;
        if(Math.max(pLo,p0) >= Math.min(pHi,p1)) continue;   // dik eksende örtüşme yok -> farklı şerit
        band.push({lo:sLo,hi:sHi,p0:p0,p1:p1}); }
      if(!band.length) return null; band.sort(function(a,b){ return a.lo-b.lo; });
      var before=[], after=[];
      for(var k=0;k<band.length;k++){ if(band[k].hi<=gLo+0.5) before.push(band[k]); else if(band[k].lo>=gHi-0.5) after.push(band[k]); }
      if(before.length && after.length){   // (A) iki yan komşu arasında eşit boşluk
        var L=before[before.length-1], R=after[0], tgt=(L.hi+R.lo-W)/2, diff=tgt-gLo;
        if((tgt-L.hi)>1 && (R.lo-(tgt+W))>1 && Math.abs(diff)<thr*1.8){ var pcA=(Math.max(pLo,L.p0,R.p0)+Math.min(pHi,L.p1,R.p1))/2; return {diff:diff, gaps:[_gapSeg(L.hi,tgt,pcA,yatay),_gapSeg(tgt+W,R.lo,pcA,yatay)]}; }
      }
      if(after.length>=2){ var R1=after[0],R2=after[1],G=R2.lo-R1.hi; if(G>1){ var tgtB=R1.lo-G-W, diffB=tgtB-gLo; if(Math.abs(diffB)<thr*1.8){ var pcB=(Math.max(pLo,R1.p0,R2.p0)+Math.min(pHi,R1.p1,R2.p1))/2; return {diff:diffB, gaps:[_gapSeg(tgtB+W,R1.lo,pcB,yatay),_gapSeg(R1.hi,R2.lo,pcB,yatay)]}; } } }
      if(before.length>=2){ var L1=before[before.length-1],L2=before[before.length-2],G2=L1.lo-L2.hi; if(G2>1){ var tgtC=L1.hi+G2, diffC=tgtC-gLo; if(Math.abs(diffC)<thr*1.8){ var pcC=(Math.max(pLo,L1.p0,L2.p0)+Math.min(pHi,L1.p1,L2.p1))/2; return {diff:diffC, gaps:[_gapSeg(L2.hi,L1.lo,pcC,yatay),_gapSeg(L1.hi,tgtC,pcC,yatay)]}; } } }
      return null;
    }
    function _hizalaSnap(dx,dy,altKapali){
      _kilavuzlar=[];
      if(altKapali || !_hizalamaAcik() || !drag || !drag.gbb0) return {dx:dx,dy:dy};
      var thr=7/(scale||1), totH=_ckTotH(), statik=[];
      for(var i=0;i<objs.length;i++){ if(drag.ogeler.indexOf(objs[i])>=0) continue; var k=objKutu(objs[i]); statik.push({l:k.x,t:k.y,r:k.x+k.w,b:k.y+k.h,cx:k.x+k.w/2,cy:k.y+k.h/2}); }
      var gl=drag.gbb0.l+dx, gt=drag.gbb0.t+dy, gr=drag.gbb0.r+dx, gb=drag.gbb0.b+dy;
      var dragX=[gl,(gl+gr)/2,gr], bestX=null; function _tX(tv){ for(var j=0;j<3;j++){ var d=tv-dragX[j]; if(Math.abs(d)<thr && (!bestX||Math.abs(d)<Math.abs(bestX.d))) bestX={d:d,pos:tv}; } }
      for(var s=0;s<statik.length;s++){ _tX(statik[s].l); _tX(statik[s].cx); _tX(statik[s].r); } _tX(0); _tX(baseW/2); _tX(baseW);
      if(bestX) dx+=bestX.d;
      var dragY=[gt,(gt+gb)/2,gb], bestY=null; function _tY(tv){ for(var j=0;j<3;j++){ var d=tv-dragY[j]; if(Math.abs(d)<thr && (!bestY||Math.abs(d)<Math.abs(bestY.d))) bestY={d:d,pos:tv}; } }
      for(var s2=0;s2<statik.length;s2++){ _tY(statik[s2].t); _tY(statik[s2].cy); _tY(statik[s2].b); } _tY(0); _tY(totH/2); _tY(totH);
      if(bestY) dy+=bestY.d;
      gl=drag.gbb0.l+dx; gt=drag.gbb0.t+dy; gr=drag.gbb0.r+dx; gb=drag.gbb0.b+dy;
      if(bestX){ var _dxl=[gl,(gl+gr)/2,gr]; for(var _dli=0;_dli<_dxl.length;_dli++){ var _dv=_dxl[_dli], _mt=false, lo=gt,hi=gb; for(var s3=0;s3<statik.length;s3++){ var o3=statik[s3]; if(Math.abs(o3.l-_dv)<0.6||Math.abs(o3.cx-_dv)<0.6||Math.abs(o3.r-_dv)<0.6){ _mt=true; lo=Math.min(lo,o3.t); hi=Math.max(hi,o3.b); } } if(Math.abs(_dv)<0.6||Math.abs(_dv-baseW)<0.6||Math.abs(_dv-baseW/2)<0.6){ _mt=true; lo=0; hi=totH; } if(_mt) _kilavuzlar.push({t:'line',yon:'v',pos:_dv,a:lo,b:hi}); } }
      if(bestY){ var _dyl=[gt,(gt+gb)/2,gb]; for(var _dlj=0;_dlj<_dyl.length;_dlj++){ var _dvy=_dyl[_dlj], _mty=false, lo2=gl,hi2=gr; for(var s4=0;s4<statik.length;s4++){ var o4=statik[s4]; if(Math.abs(o4.t-_dvy)<0.6||Math.abs(o4.cy-_dvy)<0.6||Math.abs(o4.b-_dvy)<0.6){ _mty=true; lo2=Math.min(lo2,o4.l); hi2=Math.max(hi2,o4.r); } } if(Math.abs(_dvy)<0.6||Math.abs(_dvy-totH)<0.6||Math.abs(_dvy-totH/2)<0.6){ _mty=true; lo2=0; hi2=baseW; } if(_mty) _kilavuzlar.push({t:'line',yon:'h',pos:_dvy,a:lo2,b:hi2}); } }
      if(!bestX){ var sx=_esitAralik(gl,gr,gt,gb,statik,thr,true); if(sx){ dx+=sx.diff; gl=drag.gbb0.l+dx; gr=drag.gbb0.r+dx; for(var gi=0;gi<sx.gaps.length;gi++) _kilavuzlar.push(sx.gaps[gi]); } }
      if(!bestY){ var sy=_esitAralik(gt,gb,gl,gr,statik,thr,false); if(sy){ dy+=sy.diff; gt=drag.gbb0.t+dy; gb=drag.gbb0.b+dy; for(var gj=0;gj<sy.gaps.length;gj++) _kilavuzlar.push(sy.gaps[gj]); } }
      return {dx:dx,dy:dy};
    }
    // [RESIZE SNAP] boyutlandırırken: sürüklenen KENARI diğer öğe/sayfanın kenar/merkezine yapıştır (_kenarHizSnap); ya da genişlik/yüksekliği başka bir öğeye EŞİTLE (_enYakinBoyut). drag.o = resize edilen öğe (hariç tutulur).
    function _kenarHizSnap(val, yatay){ if(!_hizalamaAcik()) return null; var thr=7/(scale||1), best=null;
      for(var i=0;i<objs.length;i++){ if(objs[i]===drag.o) continue; var k=objKutu(objs[i]), c=yatay?[k.x,k.x+k.w/2,k.x+k.w]:[k.y,k.y+k.h/2,k.y+k.h]; for(var j=0;j<3;j++){ var d=c[j]-val; if(Math.abs(d)<thr && (!best||Math.abs(d)<Math.abs(best.d))) best={d:d,pos:c[j],k:k,sayfa:false}; } }
      var pg=yatay?[0,baseW/2,baseW]:[0,_ckTotH()/2,_ckTotH()]; for(var q=0;q<3;q++){ var d2=pg[q]-val; if(Math.abs(d2)<thr && (!best||Math.abs(d2)<Math.abs(best.d))) best={d:d2,pos:pg[q],k:null,sayfa:true}; }
      return best; }
    function _enYakinBoyut(dim, yatay){ if(!_hizalamaAcik()) return null; var thr=7/(scale||1), best=null; for(var i=0;i<objs.length;i++){ if(objs[i]===drag.o) continue; var k=objKutu(objs[i]); if(k.w<5||k.h<5) continue; var v=yatay?k.w:k.h, d=v-dim; if(Math.abs(d)<thr && (!best||Math.abs(d)<Math.abs(best.d))) best={d:d,v:v,k:k}; } return best; }
    var _palmOn=true; try{ _palmOn=(localStorage.getItem('x_ck_palm')!=='0'); }catch(_){}
    var _avucEsik=40; try{ var _pe=localStorage.getItem('x_ck_palm_esik'); if(_pe){ var _pn=parseInt(_pe,10); if(_pn>0) _avucEsik=_pn; } }catch(_){}   // temas boyutu eşiği (CSS px); cihaza göre ayarlanır
    function _kalemAktifMi(){ return _kalemDown || (_now()-_sonKalemT < 700); }   // kalem down ya da son 700ms içinde -> dokunuşları ele
    function _avucMu(e){ var w=e.width||0, h=e.height||0; return (w>_avucEsik || h>_avucEsik); }   // geniş temas = avuç (cihaz width/height bildirirse)
    function _now(){ try{ return Date.now(); }catch(_){ return 0; } }
    function pd(e){
      _momDur();   // [İKİ PARMAK İVME] yeni dokunuş -> sönümlemeli kaydırmayı durdur
      if(e.target===yaziInp) return;
      if(e.button===2) return;   // [BOYUTLANDIR] sağ tık -> contextmenu ele alır (pd çizim/seçim yapmaz)
      if(_boyutPop) _boyutMenuKapat();   // [BOYUTLANDIR] tuvale dokun -> açık ölçü menüsü kapansın
      if(_cz && _palmOn){   // [PALM L1+L2] kalem aktifken dokunuş (avuç+parmak) YOK; geniş temas (avuç) YOK -- AMA boyut-reddi yalnız gerçek kalem görülmüşse (parmakla çizen iPhone kullanıcısı asla "avuç" sanılıp engellenmez)
        if(e.pointerType==='pen'){ _penGorulduMu=true; _kalemDown=true; _sonKalemT=_now(); }
        else if(e.pointerType==='touch'){ if(_kalemAktifMi() || (_penGorulduMu && _avucMu(e))) return; }
      }
      try{ cv.setPointerCapture && cv.setPointerCapture(e.pointerId); }catch(_){}
      ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
      if(Object.keys(ptrs).length===1) _dragBaslaT=_now();   // ilk temas -> çizim başlangıcı (L3 zamanlama için)
      if(_cz && Object.keys(ptrs).length>=2){   // ikinci parmak indi -> PINCH (çizimi iptal et)
        // [PALM L3] çizim sürerken gelen GENİŞ ya da GEÇ (>300ms) 2. dokunuş = avuç -> pinç YOK, çizim DEVAM
        if(_palmOn && e.pointerType==='touch' && ((_penGorulduMu && _avucMu(e)) || (drag && (_now()-_dragBaslaT)>300))){ delete ptrs[e.pointerId]; try{ cv.releasePointerCapture && cv.releasePointerCapture(e.pointerId); }catch(_){} return; }
        if(drag){ if((drag.tip==='ciz'||drag.tip==='kalem') && objs.length){ objs.pop(); if(hist.length){ hist.pop(); _geriBtn(); } } drag=null; }
        var _id=Object.keys(ptrs), _pa=ptrs[_id[0]], _pb=ptrs[_id[1]];
        pinch={ d0:Math.max(1,Math.hypot(_pa.x-_pb.x,_pa.y-_pb.y)), z0:zoom, mx0:(_pa.x+_pb.x)/2, my0:(_pa.y+_pb.y)/2, mode:null }; ciz(); return;   // [JEST KİLİDİ] mx0/my0=başlangıç orta nokta; mode=null -> ilk hareketten PAN/ZOOM kararı verilene dek beklenir
      }
      var p=noktaSrc(e);
      if(tool==='metinduz'){ if(_mdSess){ var _hi=_imgVur(p); if(_hi){ var _cx=_cerBul(_hi); if(_cx){ secili=[_cx]; tool='sec'; _toolYansit(); _selBtn(); _mdHoverGizle(); _mdHover=null; ciz(); } else { _imgAdopt(_hi); } } else { var _hg=_mdGrpVur(p); if(_hg){ _mdDuzenleAc(_hg); } } } return; }   // [PDF DÜZENLE] görsele tıkla: zaten çerçeveliyse SEÇ, değilse SEÇ-olarak-benimse (_imgAdopt; dosya SORMADAN; Değiştir ile swap); metne tıkla -> inline editör
      if(tool==='vurgula'){ if(_mdSess){ _hlDrag={s:p, e:p}; drag={tip:'vurgu'}; _hlPrevBasla(); _hlPrevGuncelle(); } return; }   // [PDF VURGU] metin üzerinde sürükle -> fosforlu vurgu (DOM önizleme; ciz() yok -> akıcı)
      if(tool==='sec'){
        if(_donAcik() && secili.length===1 && _donebilirMi(secili[0]) && _dondurVur(secili[0], p)){ itUndo(); var _dc=_objMerkez(secili[0]); drag={tip:'dondur', o:secili[0], cx:_dc.x, cy:_dc.y}; cv.style.cursor='grabbing'; ciz(); return; }   // [DÖNDÜR] döndürme tutamacına bas -> döndür (resize/seç/taşıdan ÖNCE)
        if(_boyutAcik() && secili.length===1 && _resizableMi(secili[0])){ var _hk=_tutamacVur(secili[0], p); if(_hk){ itUndo(); drag={tip:'resize', o:secili[0], h:_hk, b:JSON.parse(JSON.stringify(secili[0]))}; cv.style.cursor='grabbing'; ciz(); return; } }   // [BOYUTLANDIR] tutamaca bas -> yeniden boyut (seç/taşıdan ÖNCE)
        var o=vurus(p);
        if(o){ if(secili.indexOf(o)<0) secili=[o];   // yeni öğeye bas -> tekli seç; zaten seçili öğeye bas -> grubu KORU (grup taşı)
          drag={tip:'tasi', sx:p.x, sy:p.y, ogeler:secili.slice(), baslar:secili.map(function(s){ return JSON.parse(JSON.stringify(s)); })};
          try{ var _gl=Infinity,_gt=Infinity,_gr=-Infinity,_gb=-Infinity; for(var _gi=0;_gi<secili.length;_gi++){ var _gk=objKutu(secili[_gi]); _gl=Math.min(_gl,_gk.x); _gt=Math.min(_gt,_gk.y); _gr=Math.max(_gr,_gk.x+_gk.w); _gb=Math.max(_gb,_gk.y+_gk.h); } drag.gbx0=(_gl+_gr)/2; drag.gby0=(_gt+_gb)/2; drag.gbb0={l:_gl,t:_gt,r:_gr,b:_gb}; }catch(_){}   // [M-b] başlangıç grup merkezi + [HİZALAMA] grup sınır-kutusu (kenar/merkez snap için)
          _stilYansit(); }
        else { secili=[]; marq={x:p.x,y:p.y,w:0,h:0}; drag={tip:'marquee', sx:p.x, sy:p.y}; }   // boşluğa bas-çek -> marquee (lasso)
        _selBtn(); ciz(); return; }
      if(_yakalaMod && _ogeSecMod){ var _ob=_ogeBlokBul(p); if(_ob){ crop={x:_ob.x, y:_ob.y, w:_ob.w, h:_ob.h}; _ogeSecKapat(); try{ cv.style.cursor=_imlecVarsayilan(); }catch(_){} _kirpBtnGoster(); ciz(); } return; }   // [PDF YAKALA ÖĞE SEÇ] bloğa tıkla -> kırpma kutusu o bloğa otursun (öğe-seç kapanır; kenar/köşeden ayarlanır, sonra Ekle)
      if(tool==='kirp'){ var ct=cropTut(p); if(ct){ drag={tip:'crop', mod:ct, sx:p.x, sy:p.y, o:JSON.parse(JSON.stringify(crop))}; } else { crop={x:p.x,y:p.y,w:0,h:0}; drag={tip:'crop', mod:{kose:'xw_yh'}, sx:p.x, sy:p.y, o:JSON.parse(JSON.stringify(crop))}; } ciz(); return; }
      if(tool==='yazi'){ _yaziEkle(p); return; }
      if(tool==='ok'){ itUndo(); var o2={t:'ok', x1:p.x, y1:p.y, x2:p.x, y2:p.y, renk:renk, kal:kalinlik, stil:_stil}; objs.push(o2); drag={tip:'ciz', o:o2}; return; }   // snapshot MUTASYONDAN ÖNCE (geri-al gerçekten silsin + buton hemen aktif)
      if(tool==='dikdortgen'){ itUndo(); var o3={t:'dikdortgen', x:p.x, y:p.y, w:0, h:0, renk:renk, kal:kalinlik, stil:_stil, dolgu:_dolgu, dolguA:_dolguA}; objs.push(o3); drag={tip:'ciz', o:o3}; return; }
      if(tool==='elips'){ itUndo(); var oe={t:'elips', x:p.x, y:p.y, w:0, h:0, renk:renk, kal:kalinlik, stil:_stil, dolgu:_dolgu, dolguA:_dolguA}; objs.push(oe); drag={tip:'ciz', o:oe}; return; }
      if(tool==='kalem'){ itUndo(); var o4={t:'kalem', nk:[{x:p.x,y:p.y}], renk:renk, kal:kalinlik, firca:_firca}; if(_firca==='sprey') o4.seed=Math.floor(Math.random()*1e9); objs.push(o4); drag={tip:'kalem', o:o4}; return; }   // [FIRÇA] aktif fırça + sprey tohum (deterministik)
    }
    function pm(e){
      if(_cz && _palmOn && e.pointerType==='pen'){ _sonKalemT=_now(); }   // [PALM] kalem hareketi de "kalem aktif" penceresini canlı tutar
      if(ptrs[e.pointerId]) ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
      if(pinch){ var _id=Object.keys(ptrs); if(_id.length>=2){ var _a=ptrs[_id[0]], _b=ptrs[_id[1]]; var _d=Math.hypot(_a.x-_b.x,_a.y-_b.y), _mx=(_a.x+_b.x)/2, _my=(_a.y+_b.y)/2;
        if(pinch.mode==null){   // [JEST KİLİDİ] niyet belli değil -> başlangıca göre MESAFE mi (ZOOM) ORTA-NOKTA mu (PAN) baskın; ilk ~12px'i geçen moda KİLİTLE -> jest boyunca diğeri çalışmaz (kaydırma/zoom karışmaz)
          var _dd=Math.abs(_d-pinch.d0), _md=Math.hypot(_mx-pinch.mx0, _my-pinch.my0);
          if(Math.max(_dd,_md)>12){ pinch.mode=(_dd>_md)?'zoom':'pan'; pinch.d0=_d; pinch.z0=zoom; }   // karar + tabanı sıfırla (moda geçişte sıçrama olmaz)
          pinch.lmx=_mx; pinch.lmy=_my; return;   // bekleme/karar karesi: bu karede uygulama yok
        }
        if(pinch.mode==='pan'){   // [JEST KİLİDİ] yalnız KAYDIR (zoom yok)
          if(pinch.lmx!=null){ sar.scrollLeft-=(_mx-pinch.lmx); sar.scrollTop-=(_my-pinch.lmy); }
          pinch.lmx=_mx; pinch.lmy=_my;
          var _nt=_now(); if(_panLastT){ var _ddt=_nt-_panLastT; if(_ddt>4 && _ddt<120) _panVy=(sar.scrollTop-_panLastTop)/_ddt; } _panLastT=_nt; _panLastTop=sar.scrollTop;   // [İVME] yalnız pan modunda hız izle
        } else {   // [JEST KİLİDİ] yalnız YAKINLAŞTIR (merkez sabit; kullanıcı-kaydırma yok)
          var nz=Math.max(0.5,Math.min(pinch.z0*(_d/pinch.d0),6));
          if(Math.abs(nz-zoom)>0.002){ var r=cv.getBoundingClientRect(), sx=U(_mx-r.left), sy=U(_my-r.top); zoom=nz; olcekle(); ciz(); var r2=cv.getBoundingClientRect(); sar.scrollLeft+=(r2.left+S(sx))-_mx; sar.scrollTop+=(r2.top+S(sy))-_my; }
          pinch.lmx=_mx; pinch.lmy=_my;
        } } return; }   // [İKİ PARMAK İVME] dikey hızı izle (px/ms)
      if(!drag){ if(_pdf && tool==='metinduz' && _mdSess){ var _pp=noktaSrc(e); var _hi=_imgVur(_pp); var _hg=_hi?null:_mdGrpVur(_pp); var _h=_hi||_hg; cv.style.cursor=_hi?'pointer':(_hg?'text':'default'); var _tp=_hi?'img':'txt'; if(_h!==_mdHover){ _mdHover=_h; _mdHoverTip=_tp; _mdHoverGoster(_h, _tp); } return; }   /* [PDF DÜZENLE] görsel-önce hit-test; görsel=yeşil/pointer, metin=mavi/text; hover DOM kutusu (ciz() YOK -> gecikmesiz) */ if(_yakalaMod && _ogeSecMod){ if(_mdSess){ var _yp=noktaSrc(e); var _yi=_imgVur(_yp); var _yg=_yi?null:_mdGrpVur(_yp); var _yh=_yi||_yg; cv.style.cursor=_yh?'pointer':'crosshair'; var _ytp=_yi?'img':'txt'; if(_yh!==_mdHover){ _mdHover=_yh; _mdHoverTip=_ytp; _mdHoverGoster(_yh, _ytp); } } return; }   /* [PDF YAKALA ÖĞE SEÇ] blok hover vurgusu (metinduz hover ikizi) */ if(_kirpMac() && tool==='kirp' && crop){ try{ cv.style.cursor=_kirpImlec(cropTut(noktaSrc(e))); }catch(_){} } return; }   // [MAC KIRP] sürükleme yokken kırp tutamaç/iç/dış imleci; [PDF METİN] grup hover vurgusu
      var p=noktaSrc(e);
      if(drag.tip==='vurgu'){ if(_hlDrag){ _hlDrag.e=p; _hlPrevGuncelle(); } return; }   // [PDF VURGU] sürükleme -> hafif DOM önizleme (canvas yeniden çizilmez -> uzun sayfada gecikme yok)
      if(drag.tip==='tasi'){ var dx=p.x-drag.sx, dy=p.y-drag.sy;   // TÜM seçili öğeleri birlikte taşı
        if(drag.ogeler.length===1 && drag.ogeler[0]._cerceve){ _cerPan(drag.ogeler[0], drag.baslar[0], dx, dy); ciz(); return; }   // [ÇERÇEVE] tek çerçeveli görsel sürükle = içindeki görseli KAYDIR (çerçeve sabit kalır; taşımaz)
        var _sn=_hizalaSnap(dx, dy, e.altKey); dx=_sn.dx; dy=_sn.dy;   // [HİZALAMA KILAVUZU] diğer öğeler/sayfa kenar-merkez snap + eşit-aralık + kesik kılavuz (Alt basılı=snap geçici KAPALI)
        for(var _mi=0;_mi<drag.ogeler.length;_mi++){ var o=drag.ogeler[_mi], b=drag.baslar[_mi];
          if(o.t==='ok'){ o.x1=b.x1+dx; o.y1=b.y1+dy; o.x2=b.x2+dx; o.y2=b.y2+dy; }
          else if(o.t==='kalem'){ for(var _ki=0;_ki<o.nk.length;_ki++){ o.nk[_ki].x=b.nk[_ki].x+dx; o.nk[_ki].y=b.nk[_ki].y+dy; } }
          else { o.x=b.x+dx; o.y=b.y+dy; }
        }
        ciz(); return;
      }
      if(drag.tip==='dondur'){ var _ang=Math.atan2(p.y-drag.cy, p.x-drag.cx)*180/Math.PI - 90; if(e.shiftKey){ _ang=Math.round(_ang/15)*15; } drag.o.aci=((((Math.round(_ang)-_frameAci(drag.o))%360)+360)%360); ciz(); return; }   // [DÖNDÜR] gösterim açısı pointer'dan; SERBEST aci = gösterim - frame (1° hassas; Shift=15° snap)
      if(drag.tip==='resize'){ var ro=drag.o, hk=drag.h;   // [BOYUTLANDIR] tutamacı sürükle (p zaten margin'e kıstırılmış)
        if(ro.t==='ok'){ _kilavuzlar=[]; var _ex=p.x,_ey=p.y;   // [KENAR HİZA] ok ucunu statik kenar/merkeze yapıştır
          if(!e.altKey && _hizalamaAcik()){ var _s1=_kenarHizSnap(_ex,true); if(_s1){ _ex=_s1.pos; _kilavuzlar.push({t:'line',yon:'v',pos:_s1.pos,a:(_s1.sayfa||!_s1.k)?0:_s1.k.y,b:(_s1.sayfa||!_s1.k)?_ckTotH():_s1.k.y+_s1.k.h}); } var _s2=_kenarHizSnap(_ey,false); if(_s2){ _ey=_s2.pos; _kilavuzlar.push({t:'line',yon:'h',pos:_s2.pos,a:(_s2.sayfa||!_s2.k)?0:_s2.k.x,b:(_s2.sayfa||!_s2.k)?baseW:_s2.k.x+_s2.k.w}); } }
          if(hk==='p1'){ ro.x1=_ex; ro.y1=_ey; } else { ro.x2=_ex; ro.y2=_ey; } }
        else if(_aciG(drag.b)){   // [DÖNDÜR] döndürülmüş şekilde resize: yerel çerçevede, karşı tutamaç sabit
          var bk2=objKutu(drag.b), a2=_aciG(drag.b)*Math.PI/180, hw2=bk2.w/2, hh2=bk2.h/2, C0x=bk2.x+hw2, C0y=bk2.y+hh2;
          var ux=Math.cos(a2), uy=Math.sin(a2), vx=-Math.sin(a2), vy=Math.cos(a2);
          var AN={nw:[hw2,hh2,1,1],ne:[-hw2,hh2,1,1],sw:[hw2,-hh2,1,1],se:[-hw2,-hh2,1,1],n:[0,hh2,0,1],s:[0,-hh2,0,1],w:[hw2,0,1,0],e:[-hw2,0,1,0]}[hk];
          var ancx=C0x+AN[0]*ux+AN[1]*vx, ancy=C0y+AN[0]*uy+AN[1]*vy;
          var ddx=p.x-ancx, ddy=p.y-ancy, du=ddx*ux+ddy*uy, dv=ddx*vx+ddy*vy;
          var nW=AN[2]?Math.max(5,Math.abs(du)):bk2.w, nH=AN[3]?Math.max(5,Math.abs(dv)):bk2.h;
          var ncx=ancx+(AN[2]?du/2:0)*ux+(AN[3]?dv/2:0)*vx, ncy=ancy+(AN[2]?du/2:0)*uy+(AN[3]?dv/2:0)*vy;
          ro.x=ncx-nW/2; ro.y=ncy-nH/2; ro.w=nW; ro.h=nH; ciz(); return;
        }
        else { var bk=objKutu(drag.b), L=bk.x, R=bk.x+bk.w, T=bk.y, B=bk.y+bk.h;
          var _kose=(hk==='nw'||hk==='ne'||hk==='sw'||hk==='se');
          if(e.shiftKey && _kose && bk.h>0){   // [ORAN KİLİDİ] Shift + KÖŞE tutamaç -> en/boy oranını koru (karşı köşe sabit)
            var _bar=bk.w/bk.h, _ax=(hk==='nw'||hk==='sw')?(bk.x+bk.w):bk.x, _ay=(hk==='nw'||hk==='ne')?(bk.y+bk.h):bk.y;
            var _rw=Math.abs(p.x-_ax), _rh=Math.abs(p.y-_ay), _nw, _nh;
            if(_rw/_bar >= _rh){ _nw=_rw; _nh=_rw/_bar; } else { _nh=_rh; _nw=_rh*_bar; }
            var _sx2=(p.x>=_ax)?1:-1, _sy2=(p.y>=_ay)?1:-1;
            var _mm3=_ckMarginEf(), _mxw=(_sx2>0)?(baseW-_mm3.mx-_ax):(_ax-_mm3.mx), _mxh=(_sy2>0)?(_ckTotH()-_mm3.my-_ay):(_ay-_mm3.my);   // [SINIRSIZ] dikey resize sınırı = tüm içerik yüksekliği
            var _sc=Math.min(1, (_nw>0?_mxw/_nw:1), (_nh>0?_mxh/_nh:1)); if(_sc>0 && _sc<1){ _nw*=_sc; _nh*=_sc; }   // margin dışına taşmasın (orantılı küçült)
            L=Math.min(_ax,_ax+_sx2*_nw); R=Math.max(_ax,_ax+_sx2*_nw); T=Math.min(_ay,_ay+_sy2*_nh); B=Math.max(_ay,_ay+_sy2*_nh);
          } else {
            _kilavuzlar=[];
            var _lM=(hk==='nw'||hk==='sw'||hk==='w'), _rM=(hk==='ne'||hk==='se'||hk==='e'), _tM=(hk==='nw'||hk==='ne'||hk==='n'), _bM=(hk==='sw'||hk==='se'||hk==='s');
            var _px=p.x, _py=p.y;
            if(!e.altKey && _hizalamaAcik()){
              if(_lM||_rM){ var _fx=_lM?R:L, _es=_kenarHizSnap(_px,true);   // [KENAR HİZA] X: sürüklenen dikey kenarı statik kenar/merkeze yapıştır
                if(_es){ _px=_es.pos; var _ea=Math.min(T,B,(_es.k?_es.k.y:T)), _eb=Math.max(T,B,(_es.k?_es.k.y+_es.k.h:B)); if(_es.sayfa){_ea=0;_eb=_ckTotH();} _kilavuzlar.push({t:'line',yon:'v',pos:_es.pos,a:_ea,b:_eb}); }
                else { var _nw=Math.abs(_px-_fx), _bz=_enYakinBoyut(_nw,true);   // [AYNI BOYUT] genişliği başka öğeye eşitle
                  if(_bz){ _px=_fx+((_px>=_fx)?1:-1)*_bz.v; var _ry=(T+B)/2, _ky=_bz.k.y+_bz.k.h/2, _nl=Math.min(_fx,_px), _nr=Math.max(_fx,_px); _kilavuzlar.push({t:'gap',yon:'h',pos:_ry,x1:_nl,x2:_nr}); _kilavuzlar.push({t:'gap',yon:'h',pos:_ky,x1:_bz.k.x,x2:_bz.k.x+_bz.k.w}); } } }
              if(_tM||_bM){ var _fy=_tM?B:T, _es2=_kenarHizSnap(_py,false);   // [KENAR HİZA] Y
                if(_es2){ _py=_es2.pos; var _ea2=Math.min(L,R,(_es2.k?_es2.k.x:L)), _eb2=Math.max(L,R,(_es2.k?_es2.k.x+_es2.k.w:R)); if(_es2.sayfa){_ea2=0;_eb2=baseW;} _kilavuzlar.push({t:'line',yon:'h',pos:_es2.pos,a:_ea2,b:_eb2}); }
                else { var _nh=Math.abs(_py-_fy), _bz2=_enYakinBoyut(_nh,false);   // [AYNI BOYUT] yüksekliği başka öğeye eşitle
                  if(_bz2){ _py=_fy+((_py>=_fy)?1:-1)*_bz2.v; var _rx=(L+R)/2, _kx=_bz2.k.x+_bz2.k.w/2, _nt=Math.min(_fy,_py), _nb=Math.max(_fy,_py); _kilavuzlar.push({t:'gap',yon:'v',pos:_rx,x1:_nt,x2:_nb}); _kilavuzlar.push({t:'gap',yon:'v',pos:_kx,x1:_bz2.k.y,x2:_bz2.k.y+_bz2.k.h}); } } }
            }
            if(_lM) L=_px; if(_rM) R=_px; if(_tM) T=_py; if(_bM) B=_py;
          }
          ro.x=Math.min(L,R); ro.y=Math.min(T,B); ro.w=Math.max(5,Math.abs(R-L)); ro.h=Math.max(5,Math.abs(T-B)); }
        ciz(); return;
      }
      if(drag.tip==='marquee'){ marq={x:Math.min(drag.sx,p.x), y:Math.min(drag.sy,p.y), w:Math.abs(p.x-drag.sx), h:Math.abs(p.y-drag.sy)}; ciz(); return; }
      if(drag.tip==='crop'){ var m=drag.mod, b2=drag.o;
        if(m.tasi){ crop.x=b2.x+(p.x-drag.sx); crop.y=b2.y+(p.y-drag.sy);
          crop.x=Math.max(0,Math.min(crop.x,Math.max(0,baseW-crop.w))); crop.y=Math.max(0,Math.min(crop.y,Math.max(0,baseH-crop.h))); }   // [TAŞIMA] boyut SABİT, yalnız konum kıstır (kenara dayayınca kutu küçülmesin)
        else { var x1=b2.x, y1=b2.y, x2=b2.x+b2.w, y2=b2.y+b2.h;
          if(m.kenar){ if(m.kenar==='w') x1=p.x; else if(m.kenar==='e') x2=p.x; else if(m.kenar==='n') y1=p.y; else if(m.kenar==='s') y2=p.y; }   // [MAC KIRP] tek-eksen kenar tutamacı
          else { var _movR=(m.kose.indexOf('xw')===0), _movB=(m.kose.indexOf('yh')>=0), _nx=p.x, _ny=p.y;
            if(e.shiftKey && _kirpMac() && b2.w>0 && b2.h>0){   // [MAC KIRP] Shift = oran kilidi (karşı köşe sabit, orijinal crop oranı)
              var _ax=_movR?b2.x:(b2.x+b2.w), _ay=_movB?b2.y:(b2.y+b2.h), _ar=b2.w/b2.h, _rw=Math.abs(_nx-_ax), _rh=Math.abs(_ny-_ay), _w2, _h2;
              if(_rw/_ar>=_rh){ _w2=_rw; _h2=_rw/_ar; } else { _h2=_rh; _w2=_rh*_ar; }
              _nx=_ax+(_movR?1:-1)*_w2; _ny=_ay+(_movB?1:-1)*_h2;
            }
            if(_movR) x2=_nx; else x1=_nx; if(_movB) y2=_ny; else y1=_ny;
          }
          crop.x=Math.min(x1,x2); crop.y=Math.min(y1,y2); crop.w=Math.abs(x2-x1); crop.h=Math.abs(y2-y1);
          crop.x=Math.max(0,Math.min(crop.x,baseW)); crop.y=Math.max(0,Math.min(crop.y,baseH));   // [BOYUTLANDIR] sınıra kıstır (w/h daralması doğru)
          crop.w=Math.max(1,Math.min(crop.w,baseW-crop.x)); crop.h=Math.max(1,Math.min(crop.h,baseH-crop.y));
        }
        ciz(); return;
      }
      if(drag.tip==='ciz'){ var o5=drag.o; if(o5.t==='ok'){ o5.x2=p.x; o5.y2=p.y; } else { o5.w=p.x-o5.x; o5.h=p.y-o5.y; } ciz(); return; }
      if(drag.tip==='kalem'){ drag.o.nk.push({x:p.x,y:p.y}); ciz(); return; }
    }
    function pu(e){
      if(_cz && _palmOn && e.pointerType==='pen'){ _kalemDown=false; _sonKalemT=_now(); }   // [PALM] kalem kalktı -> 700ms pencere başlasın
      // [PALM L4] OS donanım avuç-reddi / iptal -> yarım çizimi GERİ AL (kalıntı iz kalmaz). drag pinç'te zaten null -> çift-pop yok.
      if(e.type==='pointercancel' && _cz && _palmOn && drag && (drag.tip==='ciz'||drag.tip==='kalem')){ if(objs.length) objs.pop(); if(hist.length){ hist.pop(); _geriBtn(); } drag=null; if(ptrs[e.pointerId]) delete ptrs[e.pointerId]; ciz(); return; }
      if(ptrs[e.pointerId]) delete ptrs[e.pointerId];
      if(pinch){ if(Object.keys(ptrs).length<2){ pinch=null; _momBasla(); } return; }   // [İKİ PARMAK İVME] parmaklar kalkınca sönümlemeli kaydırmayı başlat (flick)
      if(!drag){ return; }
      var d=drag; drag=null;
      if(d.tip==='vurgu'){ _hlPrevBitir(); if(_hlDrag){ _vurguCommit(_hlRects(_hlDrag.s, _hlDrag.e)); _hlDrag=null; } ciz(); return; }   // [PDF VURGU] sürükleme bitti -> önizlemeyi kaldır + vurgu objeleri + tek ciz()
      if(d.tip==='tasi'){ itUndoGrup(d); _kilavuzlar=[]; if(d.ogeler && d.ogeler.length===1 && d.ogeler[0]._cerceve){ try{ _cerBake(d.ogeler[0]); }catch(_){} try{ _ckAutoKaydet(); }catch(_){} } ciz(); }   // [HİZALAMA] taşıma bitti; [ÇERÇEVE] pan bitince re-bake (çıktı/kayıt güncel)
      else if(d.tip==='resize'){ cv.style.cursor=_imlecVarsayilan(); _kilavuzlar=[]; if(d.o && d.o._cerceve){ try{ _cerBake(d.o); }catch(_){} try{ _ckAutoKaydet(); }catch(_){} } _stilYansit(); ciz(); }   // [BOYUTLANDIR] boyut değişti; [ÇERÇEVE] frame resize bitince re-bake
      else if(d.tip==='dondur'){ cv.style.cursor=_imlecVarsayilan(); _stilYansit(); }   // [DÖNDÜR] açı değişti (undo pd'de alındı)
      else if(d.tip==='marquee'){ if(marq && (marq.w>3||marq.h>3)){ var _mdK2=true; try{ _mdK2=(localStorage.getItem('x_md_kilit')!=='0'); }catch(_){} secili=objs.filter(function(o){ return kutuKesisir(objKutu(o), marq) && !(o._md && _mdK2); }); if(secili.length===1) _stilYansit(); } marq=null; _selBtn(); ciz(); }   // [PDF METİN KİLİT] marquee de kilitli metinduz düzenleme nesnelerini (_md) atlar
      else if(d.tip==='crop'){ /* kırp uygula butonuyla */ }
      else if(d.tip==='ciz'){ var o=d.o; if((o.t==='ok' && Math.hypot(o.x2-o.x1,o.y2-o.y1)<4) || ((o.t==='dikdortgen'||o.t==='elips') && (Math.abs(o.w)<4||Math.abs(o.h)<4))){ objs.pop(); if(hist.length){ hist.pop(); _geriBtn(); } ciz(); } }   // iptal -> snapshot'ı da geri al
      else if(d.tip==='kalem'){ if(d.o.nk.length<2){ objs.pop(); if(hist.length){ hist.pop(); _geriBtn(); } ciz(); }
        else {
          // [ŞEKİL TANIMA] Normal kalem + bayrak açık -> serbest izi tanınan temiz şekle çevir. itUndo() ile serbest iz
          // undo'ya işlenir -> TEK geri-al serbest çizime döndürür, ikinci geri-al çizim-öncesine. Bayrak x_sekil_tani='0' -> kapalı.
          var _stAcik=true; try{ _stAcik=localStorage.getItem('x_sekil_tani')!=='0'; }catch(_){}
          if(_cz && _stAcik && _firca==='normal' && window.xSekilTani){
            var _sek=null; try{ _sek=window.xSekilTani(d.o.nk); }catch(_){}
            if(_sek){ itUndo(); _sek.renk=d.o.renk; _sek.kal=d.o.kal; var _ix=objs.indexOf(d.o); if(_ix>=0) objs[_ix]=_sek; secili=[]; _selBtn(); ciz(); }
          }
        }
      }
      try{ if(_konumAcik()) _konumGuncelle(); }catch(_){}   // [KATMANLAR/M-a] canvas taşı/boyut/döndür sonrası panel alanları + katman önizlemeleri tazele
      _kirpBtnGoster();
    }
    function itUndoGrup(d){ // GRUP taşıma geri-al: öğeleri taşımadan ÖNCEKİ hale koy -> itUndo (o anı yakalar) -> sonra taşınmış hale geri koy.
      try{
        var yeniler=d.ogeler.map(function(o){ return JSON.parse(JSON.stringify(o)); });
        for(var i=0;i<d.ogeler.length;i++){ var o=d.ogeler[i]; Object.keys(o).forEach(function(k){ delete o[k]; }); Object.assign(o, d.baslar[i]); }
        itUndo();
        for(var j=0;j<d.ogeler.length;j++){ var o2=d.ogeler[j]; Object.keys(o2).forEach(function(k){ delete o2[k]; }); Object.assign(o2, yeniler[j]); }
        ciz();
      }catch(_){ }
    }

    // ---- yazı ----
    function _yaziEkle(p){
      itUndo();   // snapshot MUTASYONDAN ÖNCE -> yazı eklenince geri-al hemen aktif + gerçekten siler (iptal edilirse geri alınır)
      var o={t:'yazi', x:p.x, y:p.y, metin:'', boyut:yaziBoyut, renk:renk, kalin:false, arka:yaziArkaSev, font:yaziFont};
      objs.push(o); secili=[o]; tool='sec'; _toolYansit(); _selBtn();
      _yaziDuzenle(o, true);
    }
    function _yaziDuzenle(o, yeni){
      var r=cv.getBoundingClientRect();
      yaziInp.style.display='block';
      yaziInp.style.left=(r.left+S(o.x))+'px';
      yaziInp.style.top=(r.top+S(o.y))+'px';
      yaziInp.style.fontSize=Math.max(12,Math.min(40,S(o.boyut)))+'px';
      yaziInp.value=o.metin;
      yaziInp.__obj=o; yaziInp.__yeni=yeni;
      setTimeout(function(){ try{ yaziInp.focus(); yaziInp.select(); }catch(_){} }, 20);
    }
    function _yaziBitir(){
      var o=yaziInp.__obj; if(!o){ yaziInp.style.display='none'; return; }
      o.metin=yaziInp.value; yaziInp.style.display='none'; var yeni=yaziInp.__yeni; yaziInp.__obj=null;
      // snapshot _yaziEkle/dblclik'te ÖNCEDEN alındı. Boş + YENİ ise hiç yazı olmadı -> snapshot'ı geri al (hayalet undo yok).
      if(!o.metin.trim()){ var ix=objs.indexOf(o); if(ix>=0) objs.splice(ix,1); secili=[]; _selBtn(); if(yeni && hist.length){ hist.pop(); _geriBtn(); } }
      ciz();
    }
    yaziInp.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); _yaziBitir(); } else if(e.key==='Escape'){ e.preventDefault(); yaziInp.value=yaziInp.__yeni?'':( yaziInp.__obj?yaziInp.__obj.metin:''); _yaziBitir(); } });
    // ===== [ŞEKİL METNİ] dikdörtgen/elips içine ÇİFT TIK -> şekil sınırları içinde (sarılmış, ortalı) metin yaz =====
    function _ckSekilMetinCiz(o){   // cizObj içinden (döndürme transformu uygulanmış) çağrılır -> metin şekille döner
      var k=objKutu(o), pad=Math.max(6,(o.kal||3)*1.5), iw=k.w-2*pad, ih=k.h-2*pad; if(iw<10||ih<10) return;
      var fs=_ckSekilMetinBoyut(o, baseW), sfs=Math.max(8,S(fs));
      ctx.save();
      ctx.beginPath();   // ŞEKİL SINIRI içine kırp (dışına taşmasın)
      if(o.t==='elips'){ ctx.ellipse(S(k.x+k.w/2), S(k.y+k.h/2), Math.max(1,Math.abs(S(k.w)/2)-S(pad)), Math.max(1,Math.abs(S(k.h)/2)-S(pad)), 0,0,6.2832); }
      else { ctx.rect(S(k.x+pad), S(k.y+pad), S(iw), S(ih)); }
      ctx.clip();
      ctx.font=(o.icKalin?'bold ':'')+sfs+'px '+(o.icFont||'Arial'); ctx.textBaseline='top'; ctx.fillStyle=_gostRenk(o.icRenk||'#111827');
      var lines=_ckWrap(ctx, o.ic, S(iw)), lh=sfs*1.28, total=lines.length*lh, sy=S(k.y+pad)+Math.max(0,(S(ih)-total)/2);
      for(var li=0;li<lines.length;li++){ var ln=lines[li], lw=ctx.measureText(ln).width; ctx.fillText(ln, S(k.x+pad)+Math.max(0,(S(iw)-lw)/2), sy+li*lh); }
      ctx.restore();
    }
    function _ckSekilMetinKapat(){ var ta=_sekilTa; if(!ta) return; _sekilTa=null; try{ var o=ta.__obj; if(o) o.ic=ta.value; }catch(_){} try{ ta.remove(); }catch(_){} ciz(); }
    function _ckSekilMetinDuzenle(o){
      _ckSekilMetinKapat();
      var k=objKutu(o), r=cv.getBoundingClientRect(), pad=Math.max(6,(o.kal||3)*1.5), fs=_ckSekilMetinBoyut(o, baseW);
      var ta=document.createElement('textarea'); ta.className='ed-gd-sekil-inp'; ta.__obj=o; ta.value=o.ic||''; ta.setAttribute('placeholder','Metin…');
      ta.style.left=(r.left+S(k.x+pad))+'px'; ta.style.top=(r.top+S(k.y+pad))+'px';
      ta.style.width=Math.max(24,S(k.w-2*pad))+'px'; ta.style.height=Math.max(18,S(k.h-2*pad))+'px';
      ta.style.fontSize=Math.max(11,Math.min(44,S(fs)))+'px';
      ov.appendChild(ta); _sekilTa=ta; itUndo();
      setTimeout(function(){ try{ ta.focus(); ta.select(); }catch(_){} }, 20);
      ta.addEventListener('input', function(){ o.ic=ta.value; if(_cz && _onKaydet && _ckPager){ if(!_ckDirty){ _ckDirty=true; try{ _ckKaydetBtnGuncelle(); }catch(_){} } try{ _ckAutoKaydet(); }catch(_){} } });   // canlı sakla + oto-kayıt
      ta.addEventListener('keydown', function(e){ e.stopPropagation(); if(e.key==='Escape'){ e.preventDefault(); _ckSekilMetinKapat(); } });   // Esc = bitir; stopPropagation -> editör kısayolları/sil çalışmasın
      ta.addEventListener('blur', function(){ _ckSekilMetinKapat(); });
    }
    yaziInp.addEventListener('blur', function(){ _yaziBitir(); });
    yaziInp.addEventListener('input', function(){ var o=yaziInp.__obj; if(o){ o.metin=yaziInp.value; ciz(); if(_cz && _onKaydet && _ckPager){ if(!_ckDirty){ _ckDirty=true; try{ _ckKaydetBtnGuncelle(); }catch(_){} } try{ _ckAutoKaydet(); }catch(_){} } } });   // [YAZMA ALANI FIX] yazarken de oto-kayıt planla (alan kapanmadan metin kalıcı olsun)

    // ---- kırp uygula ----
    function kirpUygula(){
      if(_yakalaMod){ _yakalaEkle(); return; }   // [PDF YAKALA] bu moddayken onay = tepsiye ekle (base'i kırpma)
      if(!crop || crop.w<2 || crop.h<2) return;
      itUndo();
      var c=document.createElement('canvas'); c.width=Math.round(crop.w); c.height=Math.round(crop.h);
      c.getContext('2d').drawImage(base, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
      var ni=new Image();
      ni.onload=function(){ base=ni; baseW=c.width; baseH=c.height;
        for(var i=0;i<objs.length;i++){ var o=objs[i];
          if(o.t==='yazi'||o.t==='dikdortgen'||o.t==='elips'){ o.x-=crop.x; o.y-=crop.y; }
          else if(o.t==='ok'){ o.x1-=crop.x; o.y1-=crop.y; o.x2-=crop.x; o.y2-=crop.y; }
          else if(o.t==='kalem'){ for(var j=0;j<o.nk.length;j++){ o.nk[j].x-=crop.x; o.nk[j].y-=crop.y; } }
        }
        crop=null; tool='sec'; _toolYansit(); _kirpBtnGoster(); olcekle(); ciz();
      };
      ni.src=c.toDataURL('image/png');
    }

    // ---- [PDF YAKALA] sayfadan bölge yakala -> sağ tepsi -> arka planda yeni rapor ----
    function _yakFlag(){ try{ return localStorage.getItem('x_pdf_yakala_tepsi')!=='0'; }catch(_){ return true; } }   // varsayılan açık; 0 -> eski "bu kağıda görsel ekle"
    function _yakalaBaslat(){   // PDF sayfası açıkken yakala butonu -> yerinde kırpma (modal yok), onay=Ekle (tepsiye)
      _aracSec('kirp'); _yakalaMod=true; _ogeSecMod=false; crop=null;   // [PDF YAKALA] BAŞTA SEÇİM YOK (temiz sayfa; kullanıcı ilk kutuyu çizer / Öğe Seç ile bloğa tıklar) — eski PDF SS mantığı
      _kirpBtnGoster(); cv.style.cursor=_imlecVarsayilan(); ciz();
      if(window.showToast){ try{ window.showToast('Bölgeyi seçip “Ekle ✓” de — sağdaki Taslak Rafında birikir.'); }catch(_){} }
    }
    function _yakalaEkle(){   // seçili bölgeyi sayfadan (base) yüksek-çözde kırp -> tepsiye it; mod devam (tam-sayfa önerisi)
      if(!crop || crop.w<2 || crop.h<2){ if(window.showToast) window.showToast('Önce bir bölge seç.', 'danger'); return; }
      var sw=Math.round(crop.w), sh=Math.round(crop.h);
      var rx=(base.naturalWidth||base.width||baseW)/baseW, ry=(base.naturalHeight||base.height||baseH)/baseH;   // base doğal çözünürlük / editör px (PDF sayfası genelde 1)
      var c=document.createElement('canvas'); c.width=Math.max(1,Math.round(sw*rx)); c.height=Math.max(1,Math.round(sh*ry));
      try{ c.getContext('2d').drawImage(base, crop.x*rx, crop.y*ry, sw*rx, sh*ry, 0, 0, c.width, c.height); }catch(_){ return; }
      var du; try{ du=c.toDataURL('image/png'); }catch(_){ return; }
      window.__xPdfYakTepsi=window.__xPdfYakTepsi||[];
      window.__xPdfYakTepsi.push({ b64:(du.split(',')[1]||''), mime:'image/png', w:c.width, h:c.height, sec:true });   // sec:true -> varsayılan seçili
      // [PDF YAKALA] seçim kutusu KENDİ BOYU KADAR AŞAĞI kayar (bir sonraki dilim; aynı x/w, aynı h) -> ardışık Ekle = sayfayı yukarıdan aşağı dilimle. Kullanıcı kutuyu büyütürse sonraki kayma yeni boya göre (crop.h anlık okunur). Son dilim sayfa sonunda biter; yer kalmazsa kutu olduğu gibi durur.
      var _ny=crop.y+crop.h;
      if(_ny+2 <= baseH){ crop={x:crop.x, y:_ny, w:crop.w, h:Math.min(crop.h, baseH-_ny)}; }
      _kirpBtnGoster(); try{ window.__xYak&&window.__xYak.ciz(); }catch(_){}
      try{ var _sr=sar.getBoundingClientRect(), _cr=cv.getBoundingClientRect(), _bt=_cr.top+S(crop.y), _bb=_cr.top+S(crop.y+crop.h); if(_bb>_sr.bottom-16 || _bt<_sr.top+16){ sar.scrollTop += (_bt-(_sr.top+48)); } }catch(_){}   // yeni kutuyu görünür alana getir (uzun sayfada dilimlerken takip)
      ciz();
      if(window.showToast){ try{ window.showToast('Eklendi · Rafta '+window.__xPdfYakTepsi.length+' görsel'); }catch(_){} }
    }

    // ---- stil yansıtma (seçili obje -> toolbar) ----
    function _stilYansit(){ if(secili.length!==1) return; var sel=secili[0];   // yalnız TEK seçili öğenin stilini toolbar'a yansıt
      var ri=ov.querySelector('.ed-gd-renk-inp'); if(ri && sel.renk){ ri.value=sel.renk; renk=sel.renk; }
      if(sel.t==='yazi'){ var yb=ov.querySelector('.ed-gd-yzb'); if(yb){ yb.value=sel.boyut; } yaziBoyut=sel.boyut;
        var ys=ov.querySelector('.ed-gd-yzsel'); if(ys){ var _pt=Math.round(sel.boyut/_ckPtPx), _en=_CK_BOYUTLAR[0], _bd=1e9; _CK_BOYUTLAR.forEach(function(sz){ var dd=Math.abs(sz-_pt); if(dd<_bd){_bd=dd;_en=sz;} }); ys.value=String(_en); }
        var fsel=ov.querySelector('.ed-gd-font'); if(fsel && sel.font){ fsel.value=sel.font; yaziFont=sel.font; }
        yaziArkaSev=(typeof sel.arka==='number')?sel.arka:(sel.arka?2:0); _arkaBtnYansit(); }
      else if(sel.kal){ var kb=ov.querySelector('.ed-gd-kal'); if(kb){ kb.value=sel.kal; kalinlik=sel.kal; } var kn=ov.querySelector('.ed-gd-kal-num'); if(kn) kn.value=sel.kal; }
      if(sel.t==='dikdortgen'||sel.t==='elips'||sel.t==='ok'){ _stil=sel.stil||'duz'; _stilBtnYansit(); }   // [ÇİZGİ STİLİ] seçili şeklin stilini şeride yansıt
      if(sel.t==='dikdortgen'||sel.t==='elips'){ _dolgu=sel.dolgu||null; _dolguA=(sel.dolguA==null?1:sel.dolguA); _dolguYansit(); }   // [DOLGU] seçili kapalı şeklin dolgusunu yansıt
      if(sel.t==='kalem' && sel.firca){ _firca=sel.firca; try{ _fircaYansit(); }catch(_){} }   // [FIRÇA] seçili kalemin fırçasını şeride yansıt
      _metgrpUygula();
    }
    function _arkaBtnYansit(){ var b=ov.querySelector('.ed-gd-arka'); if(!b) return; b.classList.remove('ed-arka-s0','ed-arka-s1','ed-arka-s2'); b.classList.add('ed-arka-s'+yaziArkaSev); b.classList.toggle('aktif', yaziArkaSev>0); }
    function _metgrpUygula(){   // [ÇİZİM+GÖRSEL] metin kontrolleri (font/boyut/Abc) YALNIZ metin aracı/seçimi; Kalınlık şekil+kalem; çizgi stili+dolgu YALNIZ şekil — HER İKİ MODDA (bağlamsal)
      var mm=(tool==='yazi') || (secili.length && secili.some(function(s){return s.t==='yazi';}));
      var sk=(tool==='ok'||tool==='dikdortgen'||tool==='elips') || (secili.length && secili.some(function(s){return s.t==='ok'||s.t==='dikdortgen'||s.t==='elips';}));   // ŞEKİL (çizgi stili uygulanır)
      var kk=sk || tool==='kalem' || (secili.length && secili.some(function(s){return s.t==='kalem';}));   // şekil + kalem -> Kalınlık paneli
      var kapali=(tool==='dikdortgen'||tool==='elips') || (secili.length && secili.some(function(s){return s.t==='dikdortgen'||s.t==='elips';}));   // DOLGU yalnız kapalı şekil (dikdörtgen/elips)
      ov.querySelectorAll('.ed-gd-metgrp').forEach(function(e){ e.style.display=mm?'':'none'; });
      var kg=ov.querySelector('.ed-gd-kalgrp'); if(kg) kg.style.display=kk?'':'none';
      var kst=ov.querySelector('.ed-gd-kal-stiller'); if(kst) kst.style.display=(sk && _stilAcik())?'':'none';   // çizgi stili satırı YALNIZ şekil + bayrak açık
      var dg=ov.querySelector('.ed-gd-dolgugrp'); if(dg) dg.style.display=(kapali && _dolguAcik())?'':'none';
      try{ _cerPopKonumla(); }catch(_){}   // [ÇERÇEVE] ayar menüsü görselin yanında yüzer (seçim değişince konumla/gizle)
    }
    function _toolYansit(){ ov.querySelectorAll('.ed-gd-tool').forEach(function(b){ if(b.classList.contains('ed-gd-sekil-btn')||b.classList.contains('ed-gd-kalem-btn')) return; b.classList.toggle('aktif', b.getAttribute('data-tool')===tool); });
      var sb=ov.querySelector('.ed-gd-sekil-btn'); if(sb){ var _sekilAktif=(tool==='dikdortgen'||tool==='ok'||tool==='elips'); sb.classList.toggle('aktif', _sekilAktif); if(_sekilAktif){ var ic=sb.querySelector('path'); if(ic) ic.setAttribute('d', _sekilIkon(tool)); sb.setAttribute('data-sekil', tool); } }
      var kb0=ov.querySelector('.ed-gd-kalem-btn'); if(kb0){ kb0.classList.toggle('aktif', tool==='kalem'||tool==='vurgula'); var kic=kb0.querySelector('path'); if(kic) kic.setAttribute('d', _fircaIkon(_firca)); ov.querySelectorAll('.ed-gd-kalem-opt').forEach(function(o){ o.classList.toggle('aktif', o.getAttribute('data-tool')==='vurgula' ? tool==='vurgula' : (tool==='kalem' && o.getAttribute('data-firca')===_firca)); }); }   // [FIRÇA] kalem dropdown aktiflik + ikon; [PDF VURGU] kalem butonu vurgu'da da aktif + Vurgula item vurgu'da aktif
      _kirpBtnGoster(); _metgrpUygula(); cv.style.cursor=_imlecVarsayilan(); }
    function _yakBarEl(){   // [PDF YAKALA] kontrol barı (⊹ Öğe Seç toggle + Ekle ✓) — şeridin altında yüzer; tembel oluştur
      var bar=ov.querySelector('.ed-yak-bar'); if(bar) return bar;
      bar=document.createElement('div'); bar.className='ed-yak-bar';
      var os=document.createElement('button'); os.type='button'; os.className='ed-yak-ogesec'; os.title='Öğe Seç: içerik bloğuna tıkla, kırpma kutusu otursun'; os.textContent='⊹ Öğe Seç';
      os.addEventListener('click', _ogeSecToggle); bar.appendChild(os);
      var ek=document.createElement('button'); ek.type='button'; ek.className='ed-yak-ekle'; ek.textContent='Ekle ✓'; ek.title='Seçili bölgeyi Rafa ekle';
      ek.addEventListener('click', function(){ _yakalaEkle(); }); bar.appendChild(ek);
      ov.appendChild(bar); return bar;
    }
    function _ogeBlokBul(p){ return _mdSess ? (_imgVur(p)||_mdGrpVur(p)) : null; }   // [PDF YAKALA ÖĞE SEÇ] nokta altındaki en küçük içerik bloğu (görsel önce, sonra metin paragrafı)
    function _ogeSecKapat(){ _ogeSecMod=false; _mdHoverGizle(); _mdHover=null; try{ cv.style.cursor=_imlecVarsayilan(); }catch(_){} _kirpBtnGoster(); }
    function _ogeSecToggle(){   // [PDF YAKALA ÖĞE SEÇ] aç/kapa: içerik bloklarını (metinduz _mdSess) yükle, hover vurgusu + tıkla-otur
      _ogeSecMod=!_ogeSecMod;
      if(_ogeSecMod){ if(!_mdSess && !_mdYuk && !_mdHata){ _mdYukle(); } try{ cv.style.cursor='pointer'; }catch(_){} if(window.showToast){ try{ window.showToast(_mdSess?'Öğe Seç: içerik bloğuna tıkla.':'Öğe Seç: içerik çözümleniyor…'); }catch(_){} } }
      else { _mdHoverGizle(); _mdHover=null; try{ cv.style.cursor=_imlecVarsayilan(); }catch(_){} }
      _kirpBtnGoster(); ciz();
    }
    function _kirpBtnGoster(){
      var valid=(tool==='kirp' && crop && crop.w>2 && crop.h>2);
      var b=ov.querySelector('.ed-gd-kirpuygula'); if(b){ b.style.display=(valid && !_yakalaMod)?'inline-flex':'none'; b.textContent='Kırp ✓'; }   // normal kırp onayı toolbar'da; yakala modunda GİZLİ
      var bar=ov.querySelector('.ed-yak-bar'); if(_yakalaMod && !bar) bar=_yakBarEl();   // [PDF YAKALA] bar yalnız yakala modunda oluşur
      if(bar){ bar.classList.toggle('acik', _yakalaMod);
        if(_yakalaMod){ try{ var r=sar.getBoundingClientRect(); bar.style.top=(r.top+8)+'px'; bar.style.left=(r.left+r.width/2)+'px'; }catch(_){}
          var ek=bar.querySelector('.ed-yak-ekle'); if(ek) ek.classList.toggle('acik', valid);
          var os=bar.querySelector('.ed-yak-ogesec'); if(os) os.classList.toggle('aktif', !!_ogeSecMod);
        }
      }
    }

    // ---- toolbar olayları ----
    function _aracSec(t){ var _wasYak=_yakalaMod; _yakalaMod=false; _ogeSecMod=false;   /* [PDF YAKALA] araç değişince yakala + öğe-seç modundan çık (hover başta _mdHoverGizle ile temizlenir) */ tool=t; _mdHoverGizle(); _mdHover=null;   /* [PDF METİN] araç değişince hover kutusunu temizle */ if(tool!=='kirp'){ crop=null; } else if(_kirpMac() && !crop){ crop={x:0,y:0,w:baseW,h:baseH}; }   /* [MAC KIRP] Kırp'a geçince tüm görseli kaplayan öneri kutusu (macOS Önizleme gibi; sonra tutamaçla daralt) */ marq=null; if(tool!=='sec'){ secili=[]; _selBtn(); } if((t==='metinduz'||t==='vurgula') && _pdf && !_mdSess && !_mdYuk && !_mdHata){ _mdYukle(); }   // [PDF DÜZENLE/VURGU] ilk seçimde metin+görsel katmanını yükle (ikisi de _mdSess kullanır; metinduz hem metin hem görsel)
      if(_pdf){ var _vri=ov.querySelector('.ed-gd-renk-inp'); if(_vri) _vri.value=(t==='vurgula'?_vurguRenk:renk); }   // [PDF VURGU] renk seçici: vurgu aracında fosforlu rengi, diğerinde çizim rengi gösterir
      _toolYansit(); ciz(); }
    // ===== [KOPYALA/YAPIŞTIR + SAĞ TIK] editör-içi pano (Ctrl+A/C/X/V) + bağlam menüsü (Rapor Editörü gibi) =====
    // ===== [PDF METİN DÜZENLE] (_pdf) — window.XPdfMetin motoruyla mevcut metni font-korumalı düzenle =====
    function _mdYukle(){
      if(!_pdfKey || !_pdfNo){ _mdHata=true; return; }
      var bytes=(window.__xReportPdfs||{})[_pdfKey];
      if(!bytes || !window.pdfjsLib || !window.XPdfMetin){ _mdHata=true; try{ ciz(); }catch(_){} return; }
      _mdYuk=true; try{ ciz(); }catch(_){}
      window.__xReportPdfDocs=window.__xReportPdfDocs||{};
      var dp=window.__xReportPdfDocs[_pdfKey];
      if(!dp){ var u8=(bytes instanceof Uint8Array)?bytes:new Uint8Array(bytes); dp=window.pdfjsLib.getDocument({data:u8.slice()}).promise; window.__xReportPdfDocs[_pdfKey]=dp; }
      dp.then(function(doc){ return doc.getPage(_pdfNo); }).then(function(page){
        var vp1=page.getViewport({scale:1}), sc=(baseW||vp1.width)/vp1.width, vp=page.getViewport({scale:sc});
        var mc=document.createElement('canvas'); mc.width=Math.max(1,Math.ceil(vp.width)); mc.height=Math.max(1,Math.ceil(vp.height));
        var mcx=mc.getContext('2d'); mcx.fillStyle='#ffffff'; mcx.fillRect(0,0,mc.width,mc.height);
        return page.render({canvasContext:mcx, viewport:vp}).promise.then(function(){
          return window.XPdfMetin.analiz(page, sc).then(function(sess){ _mdSess=sess; _mdCv=mc; _mdYuk=false; try{ ciz(); }catch(_){} });
        });
      }).catch(function(e){ _mdYuk=false; _mdHata=true; try{ if(window.showToast) showToast('PDF metni çözülemedi.','error'); }catch(_){} try{ ciz(); }catch(_){} });
    }
    function _mdGrpVur(p){ if(!_mdSess) return null; var gs=_mdSess.grp, best=null, bestA=Infinity;
      for(var i=0;i<gs.length;i++){ var g=gs[i]; if(p.x>=g.x-2 && p.x<=g.x+g.w+2 && p.y>=g.y-2 && p.y<=g.y+g.h+2){ var a=Math.max(1,g.w)*Math.max(1,g.h); if(a<bestA){ bestA=a; best=g; } } }
      return best;
    }
    function _mdOverlayCiz(){
      if(!_mdSess){ ctx.save(); ctx.fillStyle=(_mdHata?'rgba(244,33,46,0.12)':'rgba(29,155,240,0.10)'); ctx.fillRect(0,0,_cw,Math.min(_ch,26)); ctx.fillStyle=(_mdHata?'#f4212e':'#1d9bf0'); ctx.font='600 12px -apple-system,Segoe UI,Arial'; ctx.textBaseline='middle'; ctx.fillText(_mdHata?'PDF içeriği çözülemedi':'PDF içeriği yükleniyor…', 10, 13); ctx.restore(); return; }
      ctx.save();
      var gs=_mdSess.grp;
      ctx.lineWidth=1; ctx.strokeStyle='rgba(29,155,240,0.42)'; ctx.setLineDash([4,3]);   // [PDF DÜZENLE] statik METİN grup kutuları (mavi dashed); hover DOM'da (_mdHoverGoster) -> ciz() hover'da çağrılmaz
      for(var i=0;i<gs.length;i++){ var g=gs[i]; ctx.strokeRect(S(g.x)+0.5, S(g.y)+0.5, Math.max(1,S(g.w)), Math.max(1,S(g.h))); }
      var _im=_mdSess.imgs||[];
      if(_im.length){ ctx.lineWidth=1.3; ctx.strokeStyle='rgba(14,124,102,0.85)'; ctx.setLineDash([5,3]); for(var j=0;j<_im.length;j++){ var g2=_im[j]; ctx.strokeRect(S(g2.x)+0.5, S(g2.y)+0.5, Math.max(1,S(g2.w)), Math.max(1,S(g2.h))); } }   // [PDF DÜZENLE] statik GÖRSEL kutuları (yeşil dashed)
      ctx.restore();
      if(_mdHover) _mdHoverGoster(_mdHover, _mdHoverTip);   // zoom/scroll/yeniden-çizim sonrası DOM hover kutusunu yeni konuma getir
    }
    // ===== [PDF GÖRSEL DEĞİŞTİR] sayfadaki gömülü görseli (_mdSess.imgs) tıkla -> yeni görsel; eski bölge whiteout + yeni görsel (metin motorunun whiteout+raster ikizi; objs -> Word/PDF çıktısı) =====
    function _imgVur(p){ if(!_mdSess||!_mdSess.imgs) return null; var gs=_mdSess.imgs, best=null, bestA=Infinity;
      for(var i=0;i<gs.length;i++){ var g=gs[i]; if(p.x>=g.x-2 && p.x<=g.x+g.w+2 && p.y>=g.y-2 && p.y<=g.y+g.h+2){ var a=Math.max(1,g.w)*Math.max(1,g.h); if(a<bestA){ bestA=a; best=g; } } }
      return best; }
    function _imgOverlayCiz(){
      if(!_mdSess){ ctx.save(); ctx.fillStyle=(_mdHata?'rgba(244,33,46,0.12)':'rgba(14,124,102,0.12)'); ctx.fillRect(0,0,_cw,Math.min(_ch,26)); ctx.fillStyle=(_mdHata?'#f4212e':'#0e7c66'); ctx.font='600 12px -apple-system,Segoe UI,Arial'; ctx.textBaseline='middle'; ctx.fillText(_mdHata?'PDF çözülemedi':'Görseller yükleniyor…', 10, 13); ctx.restore(); return; }
      var gs=_mdSess.imgs||[]; ctx.save();
      if(!gs.length){ ctx.fillStyle='rgba(14,124,102,0.12)'; ctx.fillRect(0,0,_cw,Math.min(_ch,24)); ctx.fillStyle='#0e7c66'; ctx.font='600 12px -apple-system,Segoe UI,Arial'; ctx.textBaseline='middle'; ctx.fillText('Bu sayfada degistirilebilir gorsel yok', 10, 12); }
      ctx.lineWidth=1.3; ctx.strokeStyle='rgba(14,124,102,0.85)'; ctx.setLineDash([5,3]);
      for(var i=0;i<gs.length;i++){ var g=gs[i]; ctx.strokeRect(S(g.x)+0.5, S(g.y)+0.5, Math.max(1,S(g.w)), Math.max(1,S(g.h))); }
      ctx.restore();
      if(_mdHover) _mdHoverGoster(_mdHover); }
    function _imgBgOrnekle(box){ try{ if(!_mdCv) return '#ffffff'; var cx=_mdCv.getContext('2d'); var pad=Math.max(3, Math.min(box.w,box.h)*0.06);
        var pts=[[box.x-pad,box.y-pad],[box.x+box.w+pad,box.y-pad],[box.x-pad,box.y+box.h+pad],[box.x+box.w+pad,box.y+box.h+pad],[box.x+box.w/2,box.y-pad],[box.x+box.w/2,box.y+box.h+pad]];
        var rs=0,gs=0,bs=0,n=0; for(var i=0;i<pts.length;i++){ var px=Math.round(pts[i][0]), py=Math.round(pts[i][1]); if(px<0||py<0||px>=_mdCv.width||py>=_mdCv.height) continue; var d=cx.getImageData(px,py,1,1).data; if(d[3]<200) continue; rs+=d[0]; gs+=d[1]; bs+=d[2]; n++; }
        if(!n) return '#ffffff'; var _h2=function(v){ v=Math.round(v/n); return ('0'+v.toString(16)).slice(-2); }; return '#'+_h2(rs)+_h2(gs)+_h2(bs);
      }catch(_){ return '#ffffff'; } }
    function _imgDegistirAc(reg){ if(!reg) return;
      var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
      inp.onchange=function(){ var f=inp.files&&inp.files[0]; if(!f) return; var rd=new FileReader(); rd.onload=function(){ try{ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return; var b64=du.slice(ci+1); var m=(du.slice(5,ci).split(';')[0])||'image/png'; _imgDegistirYerlestir(b64, m, reg); }catch(_){} }; rd.readAsDataURL(f); };
      inp.click(); }
    function _imgDegistirYerlestir(b64, m, reg){ try{
        var du='data:'+(m||'image/png')+';base64,'+b64; var im=new Image();
        im.onload=function(){ try{
          itUndo();
          var rid='img'+Math.round(reg.x)+'_'+Math.round(reg.y);
          for(var qi=objs.length-1; qi>=0; qi--){ if(objs[qi]._imgReg===rid) objs.splice(qi,1); }   // ayni bolgenin onceki degisikligini kaldir -> tekrar degistirilebilir
          var bg=_imgBgOrnekle(reg);
          objs.push({t:'dikdortgen', x:reg.x, y:reg.y, w:reg.w, h:reg.h, renk:bg, kal:0, stil:'yok', dolgu:bg, dolguA:1, _imgReg:rid});   // whiteout (eski görseli ört; Sığdır modunda kenar boşluğu bu zemini gösterir)
          // [ÇERÇEVE] yeni görsel = eski ALANA bağlı çerçeveli obje; varsayılan DOLDUR (cover). İçinde Doldur/Sığdır + büyüt/küçült + kaydır.
          var o={t:'gorsel', x:reg.x, y:reg.y, w:reg.w, h:reg.h, _cerceve:true, _oB64:b64, _oMime:(m||'image/png'), _fit:'cover', _zoom:1, _ox:0.5, _oy:0.5, _imgReg:rid, b64:'', mime:'image/png'};
          _imgC['O'+((b64||'').slice(0,40))]=im;   // orijinal görsel cache
          _cerBake(o);   // çıktı/kayıt için kırpılmış b64 üret
          objs.push(o); secili=[o]; tool='sec'; _toolYansit(); _selBtn(); _mdHoverGizle(); _mdHover=null; ciz();
          try{ _ckAutoKaydet(); }catch(_){}
        }catch(_){} }; im.src=du;
      }catch(_){} }
    // [PDF METİN — ZEMİN YENİDEN-KUR] whiteout dikdörtgeni gradient/renkli zemine OTURMAZ. ESKİ yöntem (uzaktan temiz şerit
    // kopyalama) metni/görseli atlayıp UZAKTAKİ farklı-parlaklıkta bir bölgeden şerit alıyordu -> PARLAK BANT + beyaz kalıntı
    // (radyal/merkez-glow kapakta sırıttı). YENİ: zemin tek-renk DEĞİLSE (rk.uniform===false) whiteout'u, kutunun HEMEN
    // ÇEVRESİNDEKİ temiz kenar piksellerinden (üst/alt satır + sol/sağ sütun) YEREL olarak bilinear yeniden-kur -> lineer de
    // radyal de gradient'e kaynaşır, orijinali TAM örter (opak). Kurulamaz VEYA tek-renkse -> kenar-örnekli düz dolgu.
    // Bayrak x_pdf_md_yama=0 -> hep düz dolgu.
    function _mdZeminKur(g){ if(!_mdCv) return null;
      try{
        var sc=_mdCv.width/(baseW||_mdCv.width);
        var bx=Math.round((g.x-1)*sc), by=Math.round((g.y-1)*sc), bw=Math.round((g.w+2)*sc), bh=Math.round((g.h+2)*sc);
        bx=Math.max(0,bx); by=Math.max(0,by); bw=Math.min(bw,_mdCv.width-bx); bh=Math.min(bh,_mdCv.height-by);
        if(bw<2 || bh<2) return null;
        var cx=_mdCv.getContext("2d"), off=Math.max(3, Math.round(bh*0.12));   // kenar ofseti: kutunun hemen dışındaki temiz piksel
        function rowAt(yy){ yy=Math.max(0,Math.min(_mdCv.height-1,yy)); return cx.getImageData(bx,yy,bw,1).data; }
        function colAt(xx){ xx=Math.max(0,Math.min(_mdCv.width-1,xx)); return cx.getImageData(xx,by,1,bh).data; }
        var top=rowAt(by-off), bot=rowAt(by+bh+off), lef=colAt(bx-off), rig=colAt(bx+bw+off);
        var out=cx.createImageData(bw,bh), od=out.data, denom=(bw+bh)||1, iy, ix, c;
        for(iy=0;iy<bh;iy++){ var fy=bh>1?iy/(bh-1):0;
          for(ix=0;ix<bw;ix++){ var fx=bw>1?ix/(bw-1):0, o=(iy*bw+ix)*4;
            for(c=0;c<3;c++){ var Hc=lef[iy*4+c]*(1-fx)+rig[iy*4+c]*fx, Vc=top[ix*4+c]*(1-fy)+bot[ix*4+c]*fy;
              od[o+c]=Math.round((Hc*bh + Vc*bw)/denom); }   // kutunun KISA boyutunu tarayan interp daha güvenilir -> ağırlıklı
            od[o+3]=255; } }
        var pc=document.createElement("canvas"); pc.width=bw; pc.height=bh; pc.getContext("2d").putImageData(out,0,0);
        var du=pc.toDataURL("image/png"), b64=(du.split(",")[1]||"");
        return b64 ? b64 : null;
      }catch(_){ return null; }
    }
    function _mdWhiteoutObj(g, rk, gid){
      var bx=g.x-1, by=g.y-1, bw=g.w+2, bh=g.h+2;
      var yama=true; try{ yama=(localStorage.getItem('x_pdf_md_yama')!=='0'); }catch(_){}
      if(yama && rk && rk.uniform===false && _mdCv){ var b64=_mdZeminKur(g);
        if(b64) return {t:'gorsel', x:bx, y:by, w:bw, h:bh, b64:b64, mime:'image/png', _md:gid}; }
      return {t:'dikdortgen', x:bx, y:by, w:bw, h:bh, renk:rk.bg, kal:0, stil:'yok', dolgu:rk.bg, dolguA:1, _md:gid};
    }
    // [WEB FONT EŞLE] PDF gömülü font ailesi self-host ettiğimiz tam web fontumuzla eşleşiyor mu? -> {family,weight,italic} | null.
    // Eşleşirse Metin Düzenle yeni yazıyı gömülü SUBSET + Arial karışımı yerine TAM web font ile çizer (eksik harf c/u/ş Arial'e DÜŞMEZ -> karışık font yok).
    // Şimdilik yalnız Inter Tight (vendor/fonts woff2). Ağırlık PostScript adı son-ekinden (SemiBold=600 vb.), yoksa kalın-bayrağından. Bayrak x_md_webfont=0 -> kapalı (eski subset davranışı).
    function _webFontCoz(rname, fontKey){
      try{
        var n=(rname||'').replace(/^[A-Z]{6}\+/,'').replace(/[\s_\-]/g,'').toLowerCase();
        if(!n) return null;
        var fam=null; if(n.indexOf('intertight')>=0) fam='Inter Tight';
        if(!fam) return null;
        var italic=/italic|oblique/.test(n) || (fontKey && (fontKey.slice(-2)==='-i' || fontKey.slice(-3)==='-bi'));
        var w=0;
        if(/thin|hairline/.test(n)) w=100;
        else if(/extralight|ultralight/.test(n)) w=200;
        else if(/semibold|demibold/.test(n)) w=600;
        else if(/extrabold|ultrabold/.test(n)) w=800;
        else if(/black|heavy/.test(n)) w=900;
        else if(/bold/.test(n)) w=700;
        else if(/medium/.test(n)) w=500;
        else if(/light/.test(n)) w=300;
        else if(/regular|normal|book/.test(n)) w=400;
        if(!w){ var boldish=fontKey && (fontKey.slice(-2)==='-b' || fontKey.slice(-3)==='-bi'); w=boldish?700:400; }
        return {family:fam, weight:w, italic:!!italic};
      }catch(e){ return null; }
    }
    // [PDF METİN HİZA] değiştirilen metni orijinal kutunun HİZASINA göre yerleştir (eski: hep sol-sabit x:g.x). Otomatik: orijinalde ortalı (sayfa merkezinde, sol/sağ marj ~eşit) öğe -> 'orta'; manuel: inline editör Sol/Orta/Sağ düğmesi (gid başına _mdHiza'da hatırlanır). Bayrak x_md_hiza=0 -> hep sol-sabit (eski davranış).
    var _mdHiza={};
    function _mdHizaOto(g){ try{ var sol=g.x, sag=baseW-(g.x+g.w), tol=Math.max(8, baseW*0.03); if(sol>tol && Math.abs(sol-sag)<tol) return 'orta'; }catch(_){} return 'sol'; }
    function _mdHizaX(g, wpt, hiza){ if(hiza==='orta') return g.x + g.w/2 - wpt/2; if(hiza==='sag') return g.x + g.w - wpt; return g.x; }
    function _mdDuzenleAc(g){
      _mdHoverGizle(); _mdHover=null;   // [PDF METİN] inline editör açılınca hover kutusunu kaldır
      if(_mdInp){ try{ _mdInp.__commit && _mdInp.__commit(); }catch(_){} }
      var gid='md'+Math.round(g.x)+'_'+Math.round(g.y), tekSatir=(g.tis.length<=1);
      var _hizaOn=true; try{ _hizaOn=(localStorage.getItem('x_md_hiza')!=='0'); }catch(_){}
      var curHiza=(_hizaOn ? (_mdHiza[gid]||_mdHizaOto(g)) : 'sol'), hizaIlk=curHiza, hizaDokunuldu=false, hbar=null;
      var r=cv.getBoundingClientRect(), rk=window.XPdfMetin.boxRenkOrnekle(_mdCv, g, baseW), lhPt=(g.lineH>0?g.lineH:g.fs*1.3);
      var prev=null; for(var qi=0;qi<objs.length;qi++){ if(objs[qi]._md===gid && objs[qi]._mdTxt!=null){ prev=objs[qi]; break; } }
      var orij = tekSatir ? (g.str||'') : g.tis.map(function(ti){ return (_mdSess.txt[ti]||{}).str||''; }).join(' ');
      var mevcut = (prev!=null)? prev._mdTxt : orij;
      var fk=g.font||'sans', fb=(fk.indexOf('serif')===0)?'"Times New Roman",Georgia,serif':((fk.indexOf('mono')===0)?'"Courier New",monospace':'Arial,Helvetica,sans-serif');
      var kalinMi=(fk.slice(-2)==='-b'||fk.slice(-3)==='-bi');
      var inp=document.createElement('div'); inp.className='ed-gd-mdinp'; inp.contentEditable='true';
      inp.style.left=(r.left+S(g.x))+'px'; inp.style.top=(r.top+S(g.y))+'px'; inp.style.fontSize=Math.max(8,Math.round(S(g.fs)))+'px'; inp.style.color=rk.fg; inp.style.background=rk.bg;
      if(tekSatir){ inp.style.whiteSpace='pre'; inp.style.minWidth=Math.round(S(g.w))+'px'; }
      else { inp.style.whiteSpace='pre-wrap'; inp.style.width=Math.round(S(g.colW) + S(g.fs) + 4)+'px'; inp.style.lineHeight=Math.round(S(lhPt))+'px'; inp.style.minHeight=Math.round(S(g.h))+'px'; }   // [PDF METİN] genişliğe slack (font metrik farkı + padding) -> "27.09.2026" gibi token colW'ya 1-2px taşıp "2026"nın 6'sı alt satıra kaymasın
      function fontGuncelle(){ if(g.lname){ inp.style.fontFamily=window.XPdfMetin.embedStack(_mdSess,g.lname,g.cf)+','+fb; inp.style.fontWeight=''; inp.style.fontStyle=''; } else { inp.style.fontFamily=fb; inp.style.fontWeight=kalinMi?'bold':''; inp.style.fontStyle=(fk.slice(-2)==='-i'||fk.slice(-3)==='-bi')?'italic':''; } }
      inp.textContent=mevcut; fontGuncelle(); inp.addEventListener('input',fontGuncelle);
      ov.appendChild(inp); _mdInp=inp;
      function _inpYerlestir(){ try{ if(!inp.parentNode) return; inp.style.textAlign=(curHiza==='orta'?'center':(curHiza==='sag'?'right':'left')); var w=inp.offsetWidth||S(g.w); if(curHiza==='orta') inp.style.left=((r.left+S(g.x+g.w/2))-w/2)+'px'; else if(curHiza==='sag') inp.style.left=((r.left+S(g.x+g.w))-w)+'px'; else inp.style.left=(r.left+S(g.x))+'px'; }catch(_){} }
      inp.addEventListener('input',_inpYerlestir);
      if(_hizaOn){
        hbar=document.createElement('div');
        hbar.style.cssText='position:fixed;z-index:2147483646;display:flex;gap:2px;background:#0f1620;border:1px solid #2b3440;border-radius:7px;padding:2px;box-shadow:0 2px 8px rgba(0,0,0,0.45);';
        var _bSol,_bOrta,_bSag;
        var _hakt=function(){ var m=[['sol',_bSol],['orta',_bOrta],['sag',_bSag]]; for(var hi=0;hi<m.length;hi++){ if(!m[hi][1]) continue; var on=(curHiza===m[hi][0]); m[hi][1].style.background=on?'#1d9bf0':'transparent'; m[hi][1].style.color=on?'#fff':'#cfd8e3'; } };
        var _hmk=function(key,lbl){ var b=document.createElement('button'); b.type='button'; b.textContent=lbl; b.style.cssText='font:600 11px system-ui,-apple-system,sans-serif;color:#cfd8e3;background:transparent;border:0;border-radius:5px;padding:3px 8px;cursor:pointer;'; b.addEventListener('mousedown',function(ev){ ev.preventDefault(); ev.stopPropagation(); }); b.addEventListener('click',function(ev){ ev.preventDefault(); ev.stopPropagation(); curHiza=key; _mdHiza[gid]=key; hizaDokunuldu=true; _hakt(); _inpYerlestir(); try{ inp.focus(); }catch(_){} }); hbar.appendChild(b); return b; };
        _bSol=_hmk('sol','Sol'); _bOrta=_hmk('orta','Orta'); _bSag=_hmk('sag','Sağ');
        _hakt(); ov.appendChild(hbar);
        hbar.style.left=(r.left+S(g.x))+'px'; hbar.style.top=Math.max(4,(r.top+S(g.y)-30))+'px';
      }
      setTimeout(_inpYerlestir,0);
      if(!tekSatir){ var _wfit=function(){ try{ if(!inp.parentNode) return; var _nw=inp.scrollWidth; if(_nw>inp.clientWidth) inp.style.width=(_nw+4)+'px'; }catch(_){} }; _wfit(); setTimeout(_wfit,40); }   // [PDF METİN] en uzun satır kutuyu aşarsa (font min-boyut/metrik) kutuyu içeriğe genişlet -> token alt satıra kaymaz/taşmaz
      setTimeout(function(){ try{ inp.focus(); var rg=document.createRange(); rg.selectNodeContents(inp); var sl=getSelection(); sl.removeAllRanges(); sl.addRange(rg); }catch(_){} },0);
      var bitti=false, norm=function(s){ return (s||'').replace(/\s+/g,' ').trim(); };
      function commit(){ if(bitti) return; bitti=true; if(_mdInp===inp) _mdInp=null;
        var txt=(inp.textContent||'').replace(/ /g,' '); if(!tekSatir) txt=txt.replace(/\s+/g,' ').trim(); else txt=txt.replace(/\s+$/,'');
        if(inp.parentNode) inp.parentNode.removeChild(inp);
        if(hbar && hbar.parentNode) hbar.parentNode.removeChild(hbar);
        if(norm(txt)===norm(mevcut) && !hizaDokunuldu) return;
        itUndo();
        objs=objs.filter(function(o){ return o._md!==gid; });
        var _wo=_mdWhiteoutObj(g, rk, gid); _wo._mdTxt=txt; objs.push(_wo);   // [PDF METİN] gradient/görsel zemin -> piksel-yama; düz zemin -> kenar-örnekli düz dolgu
        function fin(){ try{ ciz(); }catch(_){} try{ _ckAutoKaydet(); }catch(_){} }
        if(!txt.trim()){ fin(); return; }
        var yaziFallback=function(){ objs.push({t:'yazi', x:g.x, y:g.y, metin:txt.trim(), boyut:g.fs, renk:rk.fg, kalin:kalinMi, arka:0, font:fb.split(',')[0].replace(/"/g,'')}); };
        var wf=null; try{ if(localStorage.getItem('x_md_webfont')!=='0') wf=_webFontCoz(g.rname, g.font); }catch(_){ wf=null; }   // [WEB FONT] PDF ailesi (ör. Inter Tight) eşleşirse yeni yazı TAM web fontla çizilir (subset+Arial karışımı YERİNE)
        if(g.lname || wf){
          var _mdRender=function(){
            if(wf && tekSatir){ try{ var _w=_kapakAgirlikBul(_kapakBaslikMetni(g), g.fs, g.w); if(_w) wf.weight=_w; }catch(_){} }   // [WEB FONT] PostScript adı hep "Regular" diyor (başlık aslında 600) -> gerçek ağırlığı orijinal genişlikten geri-kazan (tek-satır); çok-satır gövde=400
            var pr=tekSatir ? window.XPdfMetin.metinGorselUret(_mdSess,g.lname,txt.trim(),g.fs,rk.fg,fb,g.cf,wf)
                            : window.XPdfMetin.metinParGorselUret(_mdSess,g.lname,txt,g.fs,rk.fg,fb,g.colW,lhPt,g.cf,wf);
            pr.then(function(rr){ if(rr && rr.wpt>0){ objs.push({t:'gorsel', x:_mdHizaX(g, rr.wpt, curHiza), y:(g.y+g.fs)-rr.ascpt, w:rr.wpt, h:rr.hpt, b64:((rr.url||'').split(',')[1]||''), mime:'image/png', _md:gid}); } else { yaziFallback(); } fin(); });
          };
          if(wf){ _kapakFontYukle(txt).then(_mdRender, _mdRender); } else { _mdRender(); }   // [WEB FONT] önce Inter Tight FontFace yüklensin, sonra çiz
        } else { yaziFallback(); fin(); }
      }
      inp.__commit=commit;
      inp.addEventListener('blur', commit);
      inp.addEventListener('keydown', function(ev){ ev.stopPropagation(); if(ev.key==='Enter' && (tekSatir? !ev.shiftKey : (ev.ctrlKey||ev.metaKey))){ ev.preventDefault(); inp.blur(); } else if(ev.key==='Escape'){ bitti=true; if(_mdInp===inp) _mdInp=null; if(inp.parentNode) inp.parentNode.removeChild(inp); if(hbar && hbar.parentNode) hbar.parentNode.removeChild(hbar); } });
    }
    // ===== [KAPAK BAŞLIĞI] PDF kapak başlığını kolayca değiştir — orijinal font (Inter Tight, self-host tam woff2) + konum korunur; eski yazının zemini _mdZeminKur ile gradient'e kaynaşır. Gömülü subset font yeni harf (c,u,ş) içeremediğinden TAM Inter Tight şart (yoksa Metin Düzenle Arial'e düşüp karışık font yapıyordu). Bayrak x_kapak_basligi=0 -> buton gizli. =====
    var _kapakFF=null;
    function _kapakFontYukle(txt){
      if(!_kapakFF){
        try{
          var LAT='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
          var EXT='U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
          var f1=new FontFace('Inter Tight','url(/vendor/fonts/InterTight-latin.woff2)',{weight:'100 900',style:'normal',unicodeRange:LAT});
          var f2=new FontFace('Inter Tight','url(/vendor/fonts/InterTight-latinext.woff2)',{weight:'100 900',style:'normal',unicodeRange:EXT});
          document.fonts.add(f1); document.fonts.add(f2);
          _kapakFF=Promise.all([f1.load(), f2.load()]);
        }catch(e){ _kapakFF=Promise.resolve(); }
      }
      return _kapakFF.then(function(){ try{ return document.fonts.load('600 40px "Inter Tight"', txt||'Ağ'); }catch(e){} }).catch(function(){});
    }
    function _kapakBaslikMetni(g){ var s=(g&&g.str)||''; try{ s=s.replace(/([a-zçğıöşü])([A-ZÇĞİÖŞÜ])/g,'$1 $2'); }catch(e){} return s; }   // analiz birleşik satırda boşluğu düşürebiliyor (FonTartışması) -> camelCase sınırına boşluk (ön-dolgu; kullanıcı düzeltir)
    function _kapakBaslikGrp(){ if(!_mdSess||!_mdSess.grp||!_mdSess.grp.length) return null;   // kapak başlığı = sayfadaki EN BÜYÜK punto tek-satır grup (eşitlikte en geniş)
      var gs=_mdSess.grp, best=null;
      for(var i=0;i<gs.length;i++){ var g=gs[i]; if(g.tis && g.tis.length>1) continue;
        if(!best || g.fs>best.fs+0.5 || (Math.abs(g.fs-best.fs)<=0.5 && g.w>best.w)) best=g; }
      return best;
    }
    function _kapakAgirlikBul(disp, fsPt, origWpt){   // orijinal başlığın genişliğine en yakın Inter Tight ağırlığı (400..900) -> font ağırlığı otomatik eşleşir
      try{ if(!disp || !(origWpt>0)) return 700;
        var cx=document.createElement('canvas').getContext('2d'), best=700, bd=1e9, ws=[400,500,600,700,800,900], i;
        for(i=0;i<ws.length;i++){ cx.font=ws[i]+' '+Math.round(fsPt)+'px "Inter Tight",Arial,sans-serif'; var d=Math.abs(cx.measureText(disp).width-origWpt); if(d<bd){ bd=d; best=ws[i]; } }
        return best;
      }catch(e){ return 700; }
    }
    function _kapakMetinGorsel(txt, fsPt, weight, renk){   // yeni başlığı TAM Inter Tight ile tek-satır görsele çiz (metinGorselUret deseni; dpr=3) -> {url,wpt,hpt,ascpt}
      return _kapakFontYukle(txt).then(function(){
        try{
          var dpr=3, fsPx=Math.max(6, Math.round(fsPt*dpr)), pad=4;
          var mc=document.createElement('canvas'), cx=mc.getContext('2d');
          var fam=weight+' '+fsPx+'px "Inter Tight",Arial,Helvetica,sans-serif';
          cx.font=fam; var m=cx.measureText(txt);
          var asc=m.actualBoundingBoxAscent||fsPx*0.8, desc=m.actualBoundingBoxDescent||fsPx*0.25;
          var w=Math.ceil(m.width)+pad*2, h=Math.ceil(asc+desc)+pad*2; if(w<3||h<3) return null;
          mc.width=w; mc.height=h; cx.font=fam; cx.fillStyle=renk||'#ffffff'; cx.textBaseline='alphabetic';
          cx.fillText(txt, pad, pad+asc);
          return {url:mc.toDataURL('image/png'), wpt:w/dpr, hpt:h/dpr, ascpt:(asc+pad)/dpr};
        }catch(e){ return null; }
      });
    }
    function _kapakUygula(g, yeni){
      yeni=(yeni||'').replace(/\s+/g,' ').trim(); if(!yeni) return;
      var gid='md'+Math.round(g.x)+'_'+Math.round(g.y);
      var rk=window.XPdfMetin.boxRenkOrnekle(_mdCv, g, baseW), renk=(rk&&rk.fg)||'#ffffff';
      var disp=_kapakBaslikMetni(g), weight=_kapakAgirlikBul(disp, g.fs, g.w);
      itUndo();
      objs=objs.filter(function(o){ return o._md!==gid; });   // önceki kapak/metin düzenlemesini (aynı gid) kaldır -> yığılma yok
      var _wo=_mdWhiteoutObj(g, rk, gid); _wo._mdTxt=yeni; objs.push(_wo);   // eski başlığı gradient-yama ile ört
      try{ ciz(); }catch(_){}
      _kapakMetinGorsel(yeni, g.fs, weight, renk).then(function(rr){
        if(rr && rr.wpt>0){ var cx2=g.x+g.w/2, x=cx2-rr.wpt/2, y=(g.y+g.fs)-rr.ascpt;   // orijinal başlığın MERKEZİNE hizala (kapak başlıkları ortalı) + aynı taban çizgisi (metinduz deseni)
          objs.push({t:'gorsel', x:x, y:y, w:rr.wpt, h:rr.hpt, b64:((rr.url||'').split(',')[1]||''), mime:'image/png', _md:gid, _kapak:1}); }
        try{ ciz(); }catch(_){} try{ _ckAutoKaydet(); }catch(_){}
        try{ if(window.showToast) showToast('Kapak başlığı güncellendi.','success'); }catch(_){}
      });
    }
    function _kapakDialogAc(){
      var g=_kapakBaslikGrp();
      if(!g){ try{ if(window.showToast) showToast('Kapakta başlık bulunamadı.','error'); }catch(_){} return; }
      var gid='md'+Math.round(g.x)+'_'+Math.round(g.y), prev=null, i;
      for(i=0;i<objs.length;i++){ if(objs[i]._md===gid && objs[i]._mdTxt!=null){ prev=objs[i]; break; } }
      var mevcut=(prev!=null)?prev._mdTxt:_kapakBaslikMetni(g);
      var back=document.createElement('div'); back.className='ed-kapak-modal';
      back.style.cssText='position:fixed;inset:0;z-index:2147483600;background:rgba(8,12,18,0.55);display:flex;align-items:center;justify-content:center;';
      var panel=document.createElement('div');
      panel.style.cssText='background:#17202b;color:#e7e9ea;border:1px solid #2c3a4a;border-radius:14px;padding:18px;width:min(430px,92vw);box-shadow:0 18px 50px rgba(0,0,0,0.5);font:14px -apple-system,Segoe UI,Arial;';
      var bas=document.createElement('div'); bas.textContent='Kapak Başlığını Değiştir'; bas.style.cssText='font-weight:700;font-size:16px;margin-bottom:4px;';
      var not=document.createElement('div'); not.textContent='Orijinal font (Inter Tight) ve konum korunur; zemin kaynaşır.'; not.style.cssText='font-size:12px;opacity:0.72;margin-bottom:13px;';
      var inp=document.createElement('input'); inp.type='text'; inp.value=mevcut;
      inp.style.cssText='width:100%;box-sizing:border-box;padding:10px 12px;border-radius:9px;border:1px solid #38475a;background:#0f161e;color:#fff;font-size:15px;outline:none;';
      var row=document.createElement('div'); row.style.cssText='display:flex;gap:8px;justify-content:flex-end;margin-top:14px;';
      var bIptal=document.createElement('button'); bIptal.type='button'; bIptal.textContent='İptal'; bIptal.style.cssText='padding:8px 14px;border-radius:8px;border:1px solid #38475a;background:transparent;color:#cdd6df;cursor:pointer;font-size:14px;';
      var bUyg=document.createElement('button'); bUyg.type='button'; bUyg.textContent='Uygula'; bUyg.style.cssText='padding:8px 16px;border-radius:8px;border:1px solid #1d9bf0;background:#1d9bf0;color:#fff;cursor:pointer;font-weight:600;font-size:14px;';
      row.appendChild(bIptal); row.appendChild(bUyg);
      panel.appendChild(bas); panel.appendChild(not); panel.appendChild(inp); panel.appendChild(row); back.appendChild(panel); ov.appendChild(back);
      function kapat(){ try{ back.remove(); }catch(_){} }
      function uygula(){ var v=inp.value; kapat(); _kapakUygula(g, v); }
      bIptal.addEventListener('click', kapat);
      bUyg.addEventListener('click', uygula);
      back.addEventListener('mousedown', function(e){ if(e.target===back) kapat(); });
      inp.addEventListener('keydown', function(e){ e.stopPropagation(); if(e.key==='Enter'){ e.preventDefault(); uygula(); } else if(e.key==='Escape'){ e.preventDefault(); kapat(); } });
      setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(_){} }, 10);
    }
    function _kapakBaslikAc(){
      if(!_pdf) return;
      if(_mdSess){ _kapakDialogAc(); return; }
      if(_mdHata){ try{ if(window.showToast) showToast('PDF içeriği çözülemedi.','error'); }catch(_){} return; }
      try{ if(!_mdYuk) _mdYukle(); }catch(_){}
      try{ if(window.showToast) showToast('PDF içeriği hazırlanıyor…'); }catch(_){}
      var t0=Date.now(), iv=setInterval(function(){
        if(_mdSess){ clearInterval(iv); _kapakDialogAc(); }
        else if(_mdHata || (Date.now()-t0)>12000){ clearInterval(iv); try{ if(window.showToast) showToast('PDF içeriği çözülemedi.','error'); }catch(_){} }
      }, 200);
    }
    // ===== [PDF VURGU] metin satırına hizalı fosforlu vurgu (sürükle-seç) =====
    function _hlLineAt(pt){   // pt'nin düştüğü metin SATIRI indeksi (y-bandı; yoksa en yakın)
      if(!_mdSess||!_mdSess.txt) return -1;
      var L=_mdSess.txt, best=-1, bestD=Infinity, i;
      for(i=0;i<L.length;i++){ var ln=L[i], top=ln.y, bot=ln.y+ln.h;
        if(pt.y>=top-2 && pt.y<=bot+2){ if(pt.x>=ln.x-30 && pt.x<=ln.x+ln.w+30) return i; var dx=Math.min(Math.abs(pt.x-ln.x), Math.abs(pt.x-(ln.x+ln.w))); if(dx<bestD){ bestD=dx; best=i; } } }
      if(best>=0) return best;
      for(i=0;i<L.length;i++){ var ln2=L[i], cy=ln2.y+ln2.h/2, d=Math.abs(pt.y-cy); if(d<bestD){ bestD=d; best=i; } }
      return best;
    }
    function _hlRects(s, e){   // s,e = obj-noktalar -> satır-hizalı vurgu dikdörtgenleri (metin seçimi: ilk/orta/son satır)
      if(!_mdSess||!_mdSess.txt) return [];
      var L=_mdSess.txt, si=_hlLineAt(s), ei=_hlLineAt(e); if(si<0||ei<0) return [];
      var sx=s.x, ex=e.x;
      if(si>ei || (si===ei && sx>ex)){ var t=si; si=ei; ei=t; t=sx; sx=ex; ex=t; }   // okuma sırasına (üst->alt, sol->sağ) çevir
      var colL=Math.min(L[si].x, L[ei].x), colR=Math.max(L[si].x+L[si].w, L[ei].x+L[ei].w);   // çok-sütun: ara satır sütun-dışıysa atla
      var rects=[], k;
      for(k=si;k<=ei;k++){ var ln=L[k], lL=ln.x, lR=ln.x+ln.w, xL, xR;
        if(k===si && k===ei){ xL=Math.min(sx,ex); xR=Math.max(sx,ex); }
        else if(k===si){ xL=sx; xR=lR; }
        else if(k===ei){ xL=lL; xR=ex; }
        else { if(lR<colL-6 || lL>colR+6) continue; xL=lL; xR=lR; }
        xL=Math.max(lL, Math.min(xL, lR)); xR=Math.max(lL, Math.min(xR, lR));
        if(xR-xL>1){ rects.push({x:xL, y:ln.y+ln.h*0.08, w:xR-xL, h:ln.h*0.86, lineY:ln.y}); }
      }
      return rects;
    }
    function _vurguCommit(rects){   // vurgu dikdörtgenleri -> obje (tek katman: aynı satır+aynı renk örtüşen vurgularla birleş)
      if(!rects||!rects.length) return;
      itUndo();
      for(var i=0;i<rects.length;i++){ var r=rects[i], x0=r.x, x1=r.x+r.w, y0=r.y, y1=r.y+r.h, ly=r.lineY;
        objs=objs.filter(function(o){
          if(o._hl && o.dolgu===_vurguRenk && Math.abs((o._hlY==null?o.y:o._hlY)-ly)<2){ var ox0=o.x, ox1=o.x+o.w;
            if(ox1>=x0-2 && ox0<=x1+2){ x0=Math.min(x0,ox0); x1=Math.max(x1,ox1); y0=Math.min(y0,o.y); y1=Math.max(y1,o.y+o.h); return false; } }   // örtüşen -> birleştir (eskiyi kaldır)
          return true;
        });
        objs.push({t:'dikdortgen', x:x0, y:y0, w:x1-x0, h:y1-y0, dolgu:_vurguRenk, dolguA:0.35, stil:'yok', kal:0, renk:_vurguRenk, _hl:true, _hlY:ly});
      }
      ciz(); try{ _ckAutoKaydet(); }catch(_){}
    }
    // [PDF VURGU] Hafif DOM önizleme: sürükleme sırasında canvas YENİDEN ÇİZİLMEZ (uzun sayfada 36MP drawImage gecikmesi olmaz);
    // vurgu dikdörtgenleri fixed konumlu <i> öğeleri olarak gösterilir; bırakınca gerçek objeye çevrilir (tek ciz).
    // [PDF VURGU İMLEÇ] fosforlu kalem ucu SVG imleç ("+" yerine); kalem ucu rengi = o anki vurgu rengi. Hotspot = uç (5,24).
    function _vurguImlec(){
      var c=(/^#[0-9a-fA-F]{6}$/.test(_vurguRenk)?_vurguRenk:'#ffe100');
      var svg="<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'><g stroke='#2b3540' stroke-width='1.4' stroke-linejoin='round'><path d='M21.5 4.5 L24.5 7.5 L12.5 19.5 L9.5 16.5 Z' fill='"+c+"'/><path d='M9.5 16.5 L12.5 19.5 L10 21 L8 19 Z' fill='#b4942c'/><path d='M8 19 L10 21 L5 24.5 Z' fill='#4a5a66'/></g></svg>";
      return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 5 24, crosshair';
    }
    function _imlecVarsayilan(){ return tool==='sec'?'default':(tool==='vurgula'?_vurguImlec():'crosshair'); }
    // [PDF METİN DÜZENLE] hover vurgusu = HAFİF DOM kutusu (ciz() YOK -> uzun sayfada 1-2sn gecikme giderilir; _hlPrev deseni).
    function _mdHoverGoster(g, tip){ if(!g){ _mdHoverGizle(); return; }
      if(!_mdHoverEl){ _mdHoverEl=document.createElement('div'); _mdHoverEl.className='ed-gd-mdhover'; ov.appendChild(_mdHoverEl); }
      var r=cv.getBoundingClientRect(), s=_mdHoverEl.style, _y=(tip==='img');   // [PDF DÜZENLE] görsel=yeşil, metin=mavi
      s.borderColor=_y?'rgba(14,124,102,0.95)':'rgba(29,155,240,0.95)'; s.background=_y?'rgba(14,124,102,0.14)':'rgba(29,155,240,0.14)';
      s.left=(r.left+S(g.x))+'px'; s.top=(r.top+S(g.y))+'px'; s.width=Math.max(1,S(g.w))+'px'; s.height=Math.max(1,S(g.h))+'px'; }
    function _mdHoverGizle(){ if(_mdHoverEl){ try{ _mdHoverEl.parentNode&&_mdHoverEl.parentNode.removeChild(_mdHoverEl); }catch(_){} _mdHoverEl=null; } }
    function _hlPrevBasla(){ if(_hlPrevEl) return; var el=document.createElement('div'); el.className='ed-gd-hlprev'; ov.appendChild(el); _hlPrevEl=el; }
    function _hlPrevGuncelle(){ if(!_hlPrevEl||!_hlDrag) return; var rects=_hlRects(_hlDrag.s, _hlDrag.e), r=cv.getBoundingClientRect(), html='', i;
      for(i=0;i<rects.length;i++){ var rc=rects[i]; html+='<i style="left:'+(r.left+S(rc.x))+'px;top:'+(r.top+S(rc.y))+'px;width:'+Math.max(1,S(rc.w))+'px;height:'+Math.max(1,S(rc.h))+'px;background:'+_vurguRenk+'"></i>'; }
      _hlPrevEl.innerHTML=html; }
    function _hlPrevBitir(){ if(_hlPrevEl){ try{ _hlPrevEl.parentNode&&_hlPrevEl.parentNode.removeChild(_hlPrevEl); }catch(_){} _hlPrevEl=null; } }
    // [PDF ZOOM NET] Yakınlaştırınca PDF sayfası sabit raster'dan büyütülüp bulanıklaşır. Çözüm: o anki GÖSTERİM
    // çözünürlüğünde (_cw×_dpr) pdf.js ile sayfayı YENİDEN render edip gösterim-tabanı yap (vektörden -> keskin).
    // Stored b64/koordinatlar DEĞİŞMEZ (_kaydetParca hâlâ `base` kullanır). Geçici görsel -> kalıcı bellek yok.
    function _pdfHiResPlan(){ if(!_pdf || !_pdfKey || !_pdfNo) return; if(_pdfHiTmr) clearTimeout(_pdfHiTmr); _pdfHiTmr=setTimeout(_pdfHiResUret, 150); }
    function _pdfHiResUret(){
      if(!_pdf || !_pdfKey || !_pdfNo || !window.pdfjsLib) return;
      var bytes=(window.__xReportPdfs||{})[_pdfKey]; if(!bytes) return;
      var needDev=Math.round(_cw*_dpr), storedW=(base&&base.naturalWidth)||baseW||1;
      if(needDev <= storedW*1.12){ if(_pdfHiBase){ _pdfHiBase=null; _pdfHiW=0; try{ ciz(); }catch(_){} } return; }   // zoom-out -> stored base yeter, hi-res'i bırak
      // hedef genişlik + güvenlik tavanları (canvas/bellek): alan ~24MP, tek-boyut ~10000px
      var asp=(baseH||1)/Math.max(1,baseW||1), tw=Math.min(needDev, 4200);
      if(tw*asp>10000) tw=Math.round(10000/asp);
      if(tw*(tw*asp)>24000000) tw=Math.round(Math.sqrt(24000000/asp)); tw=Math.max(1,Math.round(tw));
      if(_pdfHiBase && _pdfHiW>=tw*0.92) return;   // zaten yeterli hi-res (veya tavana ulaşıldı)
      if(_pdfHiBusy) return; _pdfHiBusy=true;
      window.__xReportPdfDocs=window.__xReportPdfDocs||{};
      var dp=window.__xReportPdfDocs[_pdfKey] || (window.__xReportPdfDocs[_pdfKey]=window.pdfjsLib.getDocument({data:(bytes instanceof Uint8Array?bytes:new Uint8Array(bytes)).slice()}).promise);
      dp.then(function(doc){ return doc.getPage(_pdfNo); }).then(function(page){
        var vp1=page.getViewport({scale:1}), sc=tw/vp1.width, vp=page.getViewport({scale:sc});
        var c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(vp.width)); c.height=Math.max(1,Math.ceil(vp.height));
        var cx=c.getContext('2d'); cx.fillStyle='#ffffff'; cx.fillRect(0,0,c.width,c.height);
        return page.render({canvasContext:cx, viewport:vp}).promise.then(function(){
          var im=new Image(); im.onload=function(){ _pdfHiBase=im; _pdfHiW=c.width; _pdfHiBusy=false; try{ c.width=c.height=1; }catch(_){} try{ ciz(); }catch(_){} _pdfHiResPlan(); };   // yüklenince göster + (daha çok zoom olduysa) tekrar planla
          im.onerror=function(){ _pdfHiBusy=false; }; im.src=c.toDataURL('image/jpeg',0.9);
        });
      }).catch(function(){ _pdfHiBusy=false; });
    }
    function _tumunuSec(){ if(!objs.length) return; secili=objs.slice(); tool='sec'; try{ _toolYansit(); }catch(_){} _selBtn(); ciz(); }
    function _kopyala(){ if(!secili.length) return; _pano=JSON.parse(JSON.stringify(secili)); }
    function _silSecili(){ if(!secili.length) return; itUndo(); objs=objs.filter(function(o){ return secili.indexOf(o)<0; }); secili=[]; _selBtn(); ciz(); }
    function _kes(){ if(!secili.length) return; _pano=JSON.parse(JSON.stringify(secili)); _silSecili(); }
    function _yapistir(){ if(!_pano||!_pano.length) return; itUndo(); var yeni=JSON.parse(JSON.stringify(_pano)); for(var i=0;i<yeni.length;i++){ _objShift(yeni[i], 24, 24); objs.push(yeni[i]); } secili=yeni.slice(); tool='sec'; try{ _toolYansit(); }catch(_){} _selBtn(); ciz(); }
    function _ckCtxKapat(){ if(_ckCtxEl){ try{ _ckCtxEl.remove(); }catch(_){} _ckCtxEl=null; try{ document.removeEventListener('mousedown', _ckCtxDis, true); document.removeEventListener('keydown', _ckCtxEsc, true); }catch(_){} } }
    function _ckCtxDis(e){ if(_ckCtxEl && !_ckCtxEl.contains(e.target)) _ckCtxKapat(); }
    function _ckCtxEsc(e){ if(e.key==='Escape'){ e.preventDefault(); _ckCtxKapat(); } }
    function _boyutInline(container, o){   // [BOYUT AÇIK] dikdörtgen/elips için menü içinde inline mm ölçü ayarı (Enter ile uygula + oran kilidi)
      var ppm=_ckPxPerMm(), k0=objKutu(o);
      var wrap=document.createElement('div'); wrap.className='ed-ck-boyut';
      wrap.innerHTML='<div class="ed-ck-boyut-bas">Boyut (mm)</div>'
        +'<div class="ed-ck-boyut-row">'
        +'<label>Genişlik<input type="number" class="ed-ck-bw" min="1" step="1" value="'+Math.round(k0.w/ppm)+'"></label>'
        +'<label>Yükseklik<input type="number" class="ed-ck-bh" min="1" step="1" value="'+Math.round(k0.h/ppm)+'"></label>'
        +'<button type="button" class="ed-ck-oran" title="En-boy oranını koru"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="9" width="10" height="7" rx="1.3"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/></svg></button>'
        +'</div>';
      container.appendChild(wrap);
      var wi=wrap.querySelector('.ed-ck-bw'), hi=wrap.querySelector('.ed-ck-bh'), kilit=wrap.querySelector('.ed-ck-oran');
      var _ar=(k0.h>0)?(k0.w/k0.h):1, _kilitli=false;
      kilit.addEventListener('click', function(){ _kilitli=!_kilitli; kilit.classList.toggle('aktif',_kilitli); if(_kilitli){ var wv0=parseFloat(wi.value), hv0=parseFloat(hi.value); if(wv0>0&&hv0>0) _ar=wv0/hv0; } });
      wi.addEventListener('input', function(){ if(_kilitli){ var wv0=parseFloat(wi.value); if(wv0>0) hi.value=Math.max(1,Math.round(wv0/_ar)); } });
      hi.addEventListener('input', function(){ if(_kilitli){ var hv0=parseFloat(hi.value); if(hv0>0) wi.value=Math.max(1,Math.round(hv0*_ar)); } });
      function _uygula(){ var wv=parseFloat(wi.value), hv=parseFloat(hi.value); if(!(wv>0)||!(hv>0)) return;
        var kk=objKutu(o), m2=_ckMarginEf();
        var nw=Math.max(5, Math.min(wv*ppm, baseW-m2.mx-kk.x)), nh=Math.max(5, Math.min(hv*ppm, _ckTotH()-m2.my-kk.y));   // [SINIRSIZ] dikey sınır = tüm içerik yüksekliği
        itUndo(); o.x=kk.x; o.y=kk.y; o.w=nw; o.h=nh; ciz();
        var k2=objKutu(o); wi.value=Math.round(k2.w/ppm); hi.value=Math.round(k2.h/ppm); }   // clamp sonrası değeri yansıt
      function _kd(e){ if(e.key==='Enter'){ e.preventDefault(); _uygula(); } else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); _ckCtxKapat(); } }
      wi.addEventListener('keydown',_kd); hi.addEventListener('keydown',_kd);
      wi.addEventListener('change',_uygula); hi.addEventListener('change',_uygula);
    }
    // [ÇİZİM SEÇİM DIŞA AKTAR 2026-11-19] Seçili öğe(ler)i PNG (2×, şeffaf) veya SVG (Illustrator/Canva düzenlenebilir)
    // olarak indir. Çıktı A4 DEĞİL: seçimin sınır-kutusu (döndürülmüş köşeler + çizgi/ok payı), orijinal ölçek. Bayrak x_ck_disaaktar.
    function _disaAktarAcik(){ try{ return localStorage.getItem('x_ck_disaaktar')!=='0'; }catch(_){ return true; } }
    function _dkCol(c){ c=String(c==null?'':c); if(!c) return '#000000'; return c.charAt(0)==='#'?c:('#'+c); }
    function _dkXml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function _secimKutu(list){
      var minx=1/0,miny=1/0,maxx=-1/0,maxy=-1/0, pad=2;
      list.forEach(function(o){
        var k=objKutu(o), a=(_donebilirMi(o)?_aciG(o):0), cx=k.x+k.w/2, cy=k.y+k.h/2;
        [[k.x,k.y],[k.x+k.w,k.y],[k.x,k.y+k.h],[k.x+k.w,k.y+k.h]].forEach(function(c){
          var p=a?_rotP(c[0],c[1],cx,cy,a):{x:c[0],y:c[1]};
          if(p.x<minx)minx=p.x; if(p.y<miny)miny=p.y; if(p.x>maxx)maxx=p.x; if(p.y>maxy)maxy=p.y;
        });
        var pp=(o.kal||0)/2; if(o.t==='ok' && !o.basliksiz) pp=Math.max(pp,(o.kal||1)*3.2); if(pp>pad) pad=pp;
      });
      if(!isFinite(minx)) return {x:0,y:0,w:1,h:1};
      return { x:minx-pad, y:miny-pad, w:Math.max(1,(maxx-minx)+2*pad), h:Math.max(1,(maxy-miny)+2*pad) };
    }
    function _secimPngBlob(list, bb, cb){
      var SC=2, c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(bb.w*SC)); c.height=Math.max(1,Math.round(bb.h*SC));
      var x=c.getContext('2d'); x.setTransform(1,0,0,1,-bb.x*SC,-bb.y*SC);   // şeffaf zemin (fill YOK); SC+translate ile 2× kırpılmış
      var _oE=_ekranMod,_os=scale,_oc=ctx; _ekranMod=false; scale=SC; ctx=x;   // gerçek renk + 2× + offscreen
      try{ for(var i=0;i<list.length;i++) cizObj(list[i]); }catch(e){}
      _ekranMod=_oE; scale=_os; ctx=_oc;
      try{ c.toBlob(function(b){ cb(b); }, 'image/png'); }catch(e){ cb(null); }
    }
    function _icMetinSvg(o){ try{
      var k=objKutu(o), pad=Math.max(6,(o.kal||3)*1.5), iw=k.w-2*pad, ih=k.h-2*pad; if(iw<10||ih<10) return '';
      var fs=_ckSekilMetinBoyut(o, baseW), _oc=ctx, c2=document.createElement('canvas').getContext('2d'); ctx=c2;
      ctx.font=(o.icKalin?'bold ':'')+fs+'px '+(o.icFont||'Arial'); var lines=_ckWrap(ctx, o.ic, iw); ctx=_oc;
      var lh=fs*1.28, total=lines.length*lh, cxm=k.x+k.w/2, sy=k.y+pad+Math.max(0,(ih-total)/2)+fs*0.82;
      var a=(_donebilirMi(o)?_aciG(o):0), tf=a?(' transform="rotate('+a.toFixed(2)+' '+(k.x+k.w/2).toFixed(2)+' '+(k.y+k.h/2).toFixed(2)+')"'):'';
      var sp=''; for(var li=0;li<lines.length;li++){ sp+='<tspan x="'+cxm.toFixed(2)+'" y="'+(sy+li*lh).toFixed(2)+'">'+_dkXml(lines[li])+'</tspan>'; }
      return '<text text-anchor="middle" font-family="'+_dkXml(o.icFont||'Arial')+'" font-size="'+fs+'" fill="'+_dkCol(o.icRenk||'#111827')+'"'+(o.icKalin?' font-weight="bold"':'')+tf+'>'+sp+'</text>';
    }catch(e){ return ''; } }
    function _objSvg(o){
      var a=(_donebilirMi(o)?_aciG(o):0), tf='';
      if(a){ var kk=objKutu(o); tf=' transform="rotate('+a.toFixed(2)+' '+(kk.x+kk.w/2).toFixed(2)+' '+(kk.y+kk.h/2).toFixed(2)+')"'; }
      function _d(stil,kal){ var dd=window._ckStilDash(stil,kal||1); return dd.length?(' stroke-dasharray="'+dd.map(function(n){return (+n).toFixed(2);}).join(',')+'"'):''; }
      if(o.t==='dikdortgen' || o.t==='elips'){
        var nl=((o.stil||'duz')==='yok');
        var x0=Math.min(o.x,o.x+o.w), y0=Math.min(o.y,o.y+o.h), w=Math.abs(o.w), h=Math.abs(o.h);
        var fill=o.dolgu?('fill="'+_dkCol(o.dolgu)+'" fill-opacity="'+(o.dolguA==null?1:o.dolguA)+'"'):'fill="none"';
        var stroke=nl?'stroke="none"':('stroke="'+_dkCol(o.renk)+'" stroke-width="'+(o.kal||1)+'"'+_d(o.stil,o.kal));
        var el=(o.t==='dikdortgen')
          ? '<rect x="'+x0.toFixed(2)+'" y="'+y0.toFixed(2)+'" width="'+w.toFixed(2)+'" height="'+h.toFixed(2)+'" '+fill+' '+stroke+tf+'/>'
          : '<ellipse cx="'+(x0+w/2).toFixed(2)+'" cy="'+(y0+h/2).toFixed(2)+'" rx="'+(w/2).toFixed(2)+'" ry="'+(h/2).toFixed(2)+'" '+fill+' '+stroke+tf+'/>';
        return el + ((o.ic && (''+o.ic).trim())?_icMetinSvg(o):'');
      }
      if(o.t==='ok'){
        if((o.stil||'duz')==='yok') return '';
        var ln='<line x1="'+o.x1.toFixed(2)+'" y1="'+o.y1.toFixed(2)+'" x2="'+o.x2.toFixed(2)+'" y2="'+o.y2.toFixed(2)+'" stroke="'+_dkCol(o.renk)+'" stroke-width="'+(o.kal||1)+'" stroke-linecap="round"'+_d(o.stil,o.kal)+'/>';
        if(o.basliksiz) return ln;
        var ang=Math.atan2(o.y2-o.y1,o.x2-o.x1), hl=Math.max((o.kal||1)*3.2,10);
        var p1=o.x2.toFixed(2)+','+o.y2.toFixed(2), p2=(o.x2-hl*Math.cos(ang-0.42)).toFixed(2)+','+(o.y2-hl*Math.sin(ang-0.42)).toFixed(2), p3=(o.x2-hl*Math.cos(ang+0.42)).toFixed(2)+','+(o.y2-hl*Math.sin(ang+0.42)).toFixed(2);
        return ln+'<path d="M'+p1+' L'+p2+' L'+p3+' Z" fill="'+_dkCol(o.renk)+'"/>';
      }
      if(o.t==='kalem'){
        var pts=o.nk||[]; if(!pts.length) return '';
        var d='M'+pts.map(function(p){return p.x.toFixed(2)+','+p.y.toFixed(2);}).join(' L');
        var op=(o.firca && o.firca!=='kalem' && o.firca!=='ince')?' stroke-opacity="0.5"':'';
        return '<path d="'+d+'" fill="none" stroke="'+_dkCol(o.renk)+'" stroke-width="'+(o.kal||2)+'" stroke-linecap="round" stroke-linejoin="round"'+op+tf+'/>';
      }
      if(o.t==='yazi'){
        var fs=o.boyut, mm=yaziMetrikPx(o,fs), baseY=o.y+mm.asc, out='';
        var _as=(typeof o.arka==='number')?o.arka:(o.arka?2:0);
        if(_as>0){ var pX=fs*0.14,pY=fs*0.1; out+='<rect x="'+(o.x-pX).toFixed(2)+'" y="'+(o.y-pY).toFixed(2)+'" width="'+(mm.w+pX*2).toFixed(2)+'" height="'+(mm.asc+mm.desc+pY*2).toFixed(2)+'" fill="rgba(0,0,0,'+(_as===1?0.38:0.82)+')"'+tf+'/>'; }
        out+='<text x="'+o.x.toFixed(2)+'" y="'+baseY.toFixed(2)+'" font-family="'+_dkXml(o.font||'Arial')+'" font-size="'+fs+'" fill="'+_dkCol(o.renk)+'"'+(o.kalin?' font-weight="bold"':'')+tf+'>'+_dkXml(o.metin||'')+'</text>';
        return out;
      }
      if(o.t==='gorsel'){
        return '<image x="'+o.x.toFixed(2)+'" y="'+o.y.toFixed(2)+'" width="'+o.w.toFixed(2)+'" height="'+o.h.toFixed(2)+'" preserveAspectRatio="none" href="data:'+(o.mime||'image/png')+';base64,'+(o.b64||'')+'"'+tf+'/>';
      }
      return '';
    }
    function _secimSvgStr(list, bb){
      var body=''; for(var i=0;i<list.length;i++){ body+=_objSvg(list[i]); }
      return '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+bb.w.toFixed(2)+'" height="'+bb.h.toFixed(2)+'" viewBox="'+bb.x.toFixed(2)+' '+bb.y.toFixed(2)+' '+bb.w.toFixed(2)+' '+bb.h.toFixed(2)+'">'+body+'</svg>';
    }
    function _disaDosyaAd(ext, n){ var b=((window.__xActiveReportName||'cizim')+'').replace(/[/:*?"<>|]+/g,'_').replace(/\s+/g,'_').slice(0,48)||'cizim'; return b+'-secim-'+n+'oge.'+ext; }
    function _disaIndir(blob, ad){ try{ var u=URL.createObjectURL(blob); var a=document.createElement('a'); a.href=u; a.download=ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ try{ URL.revokeObjectURL(u); }catch(_){} },1500); }catch(_){} }
    function _secimDisaAktar(fmt){
      if(!secili.length) return; var list=secili.slice(), bb=_secimKutu(list);
      if(fmt==='svg'){ try{ _disaIndir(new Blob([_secimSvgStr(list,bb)],{type:'image/svg+xml'}), _disaDosyaAd('svg', list.length)); }catch(e){} return; }
      // [VEKTÖR PDF] Mevcut SVG üreticisini (_secimSvgStr) pdfmake'in svg node'una ver -> GERÇEK VEKTÖR PDF
      // (raster DEĞİL; şekil/metin/ok/kalem öğeleri vektör kalır). Sayfa=seçim bbox'ı (A4 değil, orijinal ölçek).
      if(fmt==='pdf'){
        var svgStr; try{ svgStr=_secimSvgStr(list,bb); }catch(e){ return; }
        var _go=function(){ try{
          if(!(window.pdfMake && window.pdfMake.createPdf)) return;
          var dd={ pageSize:{ width:Math.max(1,bb.w), height:Math.max(1,bb.h) }, pageMargins:[0,0,0,0], content:[{ svg:svgStr, width:bb.w, height:bb.h }] };
          window.pdfMake.createPdf(dd).getBlob(function(b){ if(b) _disaIndir(b, _disaDosyaAd('pdf', list.length)); });
        }catch(e){} };
        if(window.pdfMake && window.pdfMake.vfs){ _go(); return; }
        var _ens=(typeof xPdfmakeYukle==='function')?xPdfmakeYukle:(window.xPdfmakeYukle||null);   // typeof: kapsamda yoksa throw etmez
        if(_ens){ try{ _ens().then(_go).catch(function(){}); }catch(e){} }
        return;
      }
      _secimPngBlob(list, bb, function(b){ if(b) _disaIndir(b, _disaDosyaAd('png', list.length)); });
    }
    function _ckCtxGoster(x,y){ _ckCtxKapat();
      var m=document.createElement('div'); m.className='ed-ck-ctx';
      var varSec=secili.length>0, tek=secili.length===1, varPano=!!(_pano&&_pano.length), varObj=objs.length>0;
      function _sep(){ var s=document.createElement('div'); s.className='ed-ck-sep'; m.appendChild(s); }
      // 1) ÜST SIRA: Kes/Kopyala/Yapıştır/Sil/Tümünü seç (ikon-only, title tooltip)
      var row=document.createElement('div'); row.className='ed-ck-ikonlar';
      var _C=(typeof _CLIP_SVG!=='undefined'?_CLIP_SVG:{});   // Rapor Editörü ile AYNI ikon seti
      function _ik(svg,tip,aktif,fn){ var b=document.createElement('button'); b.type='button'; b.innerHTML=svg; b.title=tip; b.disabled=!aktif; if(aktif) b.addEventListener('click', function(){ _ckCtxKapat(); try{ fn(); }catch(_){} }); row.appendChild(b); }
      _ik(_C.kes,'Kes (Ctrl+X)',varSec,_kes); _ik(_C.kopya,'Kopyala (Ctrl+C)',varSec,_kopyala); _ik(_C.yapistir,'Yapıştır (Ctrl+V)',varPano,_yapistir); _ik(_C.sil,'Sil (Del)',varSec,_silSecili); _ik(_C.tumsec,'Tümünü seç (Ctrl+A)',varObj,_tumunuSec);
      m.appendChild(row);
      if(tek){   // 2) ORTA: Öne getir / Arkaya gönder (yan yana; menüyü KAPATMAZ -> ardışık katman + boyut ayarı)
        _sep(); var kat=document.createElement('div'); kat.className='ed-ck-kat';
        var bO=document.createElement('button'); bO.type='button'; bO.innerHTML=_CK_CTX_SVG.one+'<span>Öne getir</span>'; bO.addEventListener('click', function(){ _katman('enone'); });
        var bA=document.createElement('button'); bA.type='button'; bA.innerHTML=_CK_CTX_SVG.arka+'<span>Arkaya gönder</span>'; bA.addEventListener('click', function(){ _katman('enarka'); });
        kat.appendChild(bO); kat.appendChild(bA); m.appendChild(kat);
        if(_cz && _boyutAcik() && (secili[0].t==='dikdortgen'||secili[0].t==='elips')){ _sep(); _boyutInline(m, secili[0]); }   // 3) ALT: açık Boyut (mm) ölçü ayarı
      }
      if(varSec && _cz && _disaAktarAcik()){   // [DIŞA AKTAR] seçimi PNG (2×) / SVG (Illustrator/Canva) olarak indir — çıktı seçimin sınır-kutusu kadar (A4 değil)
        _sep(); var _DLSVG='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v9"/><path d="M6.5 8.5L10 12l3.5-3.5"/><path d="M4 15.5h12"/></svg>';
        var da=document.createElement('div'); da.className='ed-ck-disa';
        var bP=document.createElement('button'); bP.type='button'; bP.title='Seçimi PNG olarak indir (2×, şeffaf)'; bP.innerHTML=_DLSVG+'<span>PNG</span>'; bP.addEventListener('click', function(){ _ckCtxKapat(); _secimDisaAktar('png'); });
        var bS=document.createElement('button'); bS.type='button'; bS.title='Seçimi SVG olarak indir (Illustrator / Canva düzenlenebilir)'; bS.innerHTML=_DLSVG+'<span>SVG</span>'; bS.addEventListener('click', function(){ _ckCtxKapat(); _secimDisaAktar('svg'); });
        var bPdf=document.createElement('button'); bPdf.type='button'; bPdf.title='Seçimi PDF olarak indir (vektörel, baskıya uygun; Illustrator/Canva/Office açar)'; bPdf.innerHTML=_DLSVG+'<span>PDF</span>'; bPdf.addEventListener('click', function(){ _ckCtxKapat(); _secimDisaAktar('pdf'); });
        da.appendChild(bP); da.appendChild(bS); da.appendChild(bPdf); m.appendChild(da);
      }
      ov.appendChild(m); _ckCtxEl=m;
      var mw=m.offsetWidth, mh=m.offsetHeight;
      var lx=Math.max(6, Math.min(x, window.innerWidth-mw-8)), ty=Math.max(6, Math.min(y, window.innerHeight-mh-8));
      m.style.left=lx+'px'; m.style.top=ty+'px';
      setTimeout(function(){ try{ document.addEventListener('mousedown', _ckCtxDis, true); document.addEventListener('keydown', _ckCtxEsc, true); }catch(_){} }, 0);
    }
    cv.addEventListener('contextmenu', function(e){ e.preventDefault(); e.stopPropagation();   // tarayıcı menüsü + rapor-editör rt-panel çizim/görsel tuvalinde YOK
      try{ var p=noktaSrc(e), hit=vurus(p); if(hit){ if(secili.indexOf(hit)<0){ secili=[hit]; tool='sec'; _toolYansit(); _selBtn(); ciz(); } } }catch(_){}   // sağ-tık altındaki öğe seçili değilse onu seç (menü ona uygulanır)
      _ckCtxGoster(e.clientX, e.clientY);
    });
    ov.querySelectorAll('.ed-gd-tool').forEach(function(b){ if(b.classList.contains('ed-gd-sekil-btn')) return; var dt=b.getAttribute('data-tool'); if(dt==null) return; b.addEventListener('click', function(){ _aracSec(dt); }); });
    // [MOBIL ŞERİT v2] Açılır menü yardımcıları: menü mobilde .ed-gd-box'a taşındığı (iOS fixed-kırpma fix) için wrap seçici yetmez -> .acik hem wrap'a hem MENÜYE eklenir; dışarı-kapat menüyü de hariç tutar (menü artık wrap dışında).
    function _ckMenuToggle(w, m){ var a=!w.classList.contains('acik'); if(w) w.classList.toggle('acik', a); if(m) m.classList.toggle('acik', a); return a; }
    function _ckMenuKapat(w, m){ if(w) w.classList.remove('acik'); if(m) m.classList.remove('acik'); }
    function _ckDisKapat(w, m, e, ekMuaf){ if(!w || !w.classList.contains('acik')) return; if(w.contains(e.target)) return; if(m && m.contains(e.target)) return; if(ekMuaf && ekMuaf(e)) return; _ckMenuKapat(w, m); }
    // [ŞEKİL] dropdown butonu: tıkla -> menü aç/kapa; opt seç -> o şekil aracı + buton ikonu güncelle
    (function(){ var sb=ov.querySelector('.ed-gd-sekil-btn'), sw=ov.querySelector('.ed-gd-sekil-wrap'), sm=ov.querySelector('.ed-gd-sekil-menu'); if(!sb||!sw) return;
      sb.addEventListener('click', function(e){ e.stopPropagation(); _ckMenuToggle(sw, sm); });
      ov.querySelectorAll('.ed-gd-sekil-opt').forEach(function(o){ o.addEventListener('click', function(e){ e.stopPropagation(); var t=o.getAttribute('data-tool'); _ckMenuKapat(sw, sm); var ic=ov.querySelector('.ed-gd-sekil-btn path'); if(ic) ic.setAttribute('d', _sekilIkon(t)); sb.setAttribute('data-sekil', t); _aracSec(t); }); });
      document.addEventListener('mousedown', function(e){ _ckDisKapat(sw, sm, e); }, true);
    })();
    // [MOBIL ŞERİT] "Daha fazla" (⋯) menüsü: mobilde görsel/çizgili/kareli/zoom buraya taşınır
    (function(){ var mb=ov.querySelector('.ed-gd-more-btn'), mw=ov.querySelector('.ed-gd-more-wrap'), mm=ov.querySelector('.ed-gd-more-menu'); if(!mb||!mw) return;
      mb.addEventListener('click', function(e){ e.stopPropagation(); _ckMenuToggle(mw, mm); });
      document.addEventListener('mousedown', function(e){ _ckDisKapat(mw, mm, e); }, true);
    })();
    // [FIRÇA] kalem dropdown (Şekil gibi): butona basınca kalem aracı aktif + fırça listesi açılır
    function _fircaYansit(){ var b=ov.querySelector('.ed-gd-kalem-btn'); if(b){ var ic=b.querySelector('path'); if(ic) ic.setAttribute('d', _fircaIkon(_firca)); } ov.querySelectorAll('.ed-gd-kalem-opt').forEach(function(o){ o.classList.toggle('aktif', o.getAttribute('data-tool')==='vurgula' ? tool==='vurgula' : (tool==='kalem' && o.getAttribute('data-firca')===_firca)); }); }
    (function(){ var fb=ov.querySelector('.ed-gd-kalem-btn'), fw=ov.querySelector('.ed-gd-kalem-wrap'), fm=ov.querySelector('.ed-gd-kalem-menu'); if(!fb||!fw) return;
      fb.addEventListener('click', function(e){ e.stopPropagation(); if(tool!=='kalem') _aracSec('kalem'); _ckMenuToggle(fw, fm); });   // kaleme tıkla -> kalem aktif + fırçalar açılır
      ov.querySelectorAll('.ed-gd-kalem-opt').forEach(function(o){ o.addEventListener('click', function(e){ e.stopPropagation(); _ckMenuKapat(fw, fm); var _dt=o.getAttribute('data-tool'); if(_dt){ _aracSec(_dt); return; }   // [PDF VURGU] dropdown'daki Vurgula -> fırça değil, vurgu aracı
        if(secili.length) itUndo(); _firca=o.getAttribute('data-firca'); if(tool!=='kalem') _aracSec('kalem'); _fircaYansit();
        if(secili.length){ secili.forEach(function(s){ if(s.t==='kalem'){ s.firca=_firca; if(_firca==='sprey' && s.seed==null) s.seed=Math.floor(Math.random()*1e9); } }); ciz(); } }); });
      document.addEventListener('mousedown', function(e){ _ckDisKapat(fw, fm, e); }, true);
    })();
    // [GERİ-AL] seçili öğede stil değişimi de geri alınır. Kaydırıcılar (renk/kalınlık): sürük BAŞINDA 1 kez snapshot (mousedown); değişim input'ta uygulanır (spam yok).
    (function(){ var _ri=ov.querySelector('.ed-gd-renk-inp'); if(_ri){ _ri.addEventListener('mousedown', function(){ if(tool!=='vurgula' && secili.length) itUndo(); }); _ri.addEventListener('input', function(){ if(tool==='vurgula'){ _vurguRenk=this.value; try{ cv.style.cursor=_vurguImlec(); }catch(_){} return; } renk=this.value; if(secili.length){ secili.forEach(function(s){ if(s.renk!=null) s.renk=renk; }); ciz(); } }); } })();   // [PDF VURGU] vurgu aracında renk = fosforlu rengi (_vurguRenk)
    function _stilBtnYansit(){ ov.querySelectorAll('.ed-gd-stil-opt').forEach(function(b){ b.classList.toggle('aktif', b.getAttribute('data-stil')===_stil); }); }
    function _dolguYansit(){   // [DOLGU] eşleşen renk örneğini vurgula + opaklık slider + "Dolgu yok" aktiflik
      var op=ov.querySelector('.ed-gd-dolgu-opak'), opv=ov.querySelector('.ed-gd-dolgu-opakv'), yb=ov.querySelector('.ed-gd-dolgu-yok');
      ov.querySelectorAll('.ed-gd-dolgu-renk').forEach(function(b){ b.classList.toggle('sec', !!_dolgu && b.getAttribute('data-c').toLowerCase()===(''+_dolgu).toLowerCase()); });
      if(op) op.value=Math.round(_dolguA*100); if(opv) opv.textContent=Math.round(_dolguA*100)+'%';
      if(yb) yb.classList.toggle('aktif', !_dolgu);
    }
    (function(){   // [KALINLIK/ÇİZGİ STİLİ PANELİ] slider + sayısal kutu + stil butonları + dropdown aç/kapa
      var _kl=ov.querySelector('.ed-gd-kal'), _kn=ov.querySelector('.ed-gd-kal-num');
      function _kalUygula(v, snap){ v=Math.max(1,Math.min(40,Math.round(v||1))); if(snap && secili.length) itUndo(); kalinlik=v; if(_kl) _kl.value=v; if(_kn) _kn.value=v; if(secili.length){ secili.forEach(function(s){ if(s.kal!=null) s.kal=kalinlik; }); ciz(); } }
      if(_kl){ _kl.addEventListener('mousedown', function(){ if(secili.length) itUndo(); }); _kl.addEventListener('input', function(){ _kalUygula(+this.value, false); }); }
      if(_kn){ _kn.addEventListener('change', function(){ _kalUygula(+this.value, true); }); _kn.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); _kalUygula(+this.value, true); try{ this.blur(); }catch(_){} } }); }
      var kb=ov.querySelector('.ed-gd-kal-btn'), kw=ov.querySelector('.ed-gd-kal-wrap'), km=ov.querySelector('.ed-gd-kal-menu');
      if(kb&&kw){ kb.addEventListener('click', function(e){ e.stopPropagation(); _ckMenuToggle(kw, km); }); document.addEventListener('mousedown', function(e){ _ckDisKapat(kw, km, e); }, true); }
      ov.querySelectorAll('.ed-gd-stil-opt').forEach(function(b){ b.addEventListener('click', function(e){ e.stopPropagation(); if(secili.length) itUndo(); _stil=b.getAttribute('data-stil'); _stilBtnYansit();
        if(secili.length){ secili.forEach(function(s){ if(s.t==='dikdortgen'||s.t==='elips'||s.t==='ok') s.stil=_stil; }); ciz(); } }); });
    })();
    (function(){   // [DOLGU PANELİ] tek buton dropdown: renk swatch (-> ana palet) + Dolgu yok + opaklık
      var db=ov.querySelector('.ed-gd-dolgu-btn'), dw=ov.querySelector('.ed-gd-dolgu-wrap'), dm=ov.querySelector('.ed-gd-dolgu-menu');
      function _dolguUygula(){ _dolguYansit(); if(secili.length){ secili.forEach(function(s){ if(s.t==='dikdortgen'||s.t==='elips'){ s.dolgu=_dolgu; s.dolguA=_dolguA; } }); ciz(); } }
      if(db&&dw){ db.addEventListener('click', function(e){ e.stopPropagation(); _ckMenuToggle(dw, dm); }); document.addEventListener('mousedown', function(e){ _ckDisKapat(dw, dm, e, function(ev){ return ev.target.closest && ev.target.closest('.xrp-pop'); }); }, true); }
      ov.querySelectorAll('.ed-gd-dolgu-renk').forEach(function(b){ b.addEventListener('click', function(e){ e.stopPropagation(); if(secili.length) itUndo(); _dolgu=b.getAttribute('data-c'); if(!(_dolguA>0)) _dolguA=1; _dolguUygula(); }); });   // hızlı renk örneği -> dolgu
      var pal=ov.querySelector('.ed-gd-dolgu-pal');
      if(pal){ pal.addEventListener('click', function(e){ e.stopPropagation(); if(window.xRenkPaletiAc){ window.xRenkPaletiAc(pal, _dolgu||'#ff0000', function(hex){ if(secili.length) itUndo(); _dolgu=hex; if(!(_dolguA>0)) _dolguA=1; _dolguUygula(); }); } }); }   // daha fazla renk -> ana palet
      var yb=ov.querySelector('.ed-gd-dolgu-yok');
      if(yb){ yb.addEventListener('click', function(e){ e.stopPropagation(); if(secili.length) itUndo(); _dolgu=null; _dolguUygula(); }); }
      var op=ov.querySelector('.ed-gd-dolgu-opak');
      if(op){ op.addEventListener('mousedown', function(){ if(secili.length) itUndo(); }); op.addEventListener('input', function(){ _dolguA=Math.max(0,Math.min(100,+this.value))/100; var opv=ov.querySelector('.ed-gd-dolgu-opakv'); if(opv) opv.textContent=Math.round(_dolguA*100)+'%'; if(secili.length){ secili.forEach(function(s){ if((s.t==='dikdortgen'||s.t==='elips') && s.dolgu) s.dolguA=_dolguA; }); ciz(); } }); }
    })();
    (function(){ var _yzb=ov.querySelector('.ed-gd-yzb'); if(_yzb){ _yzb.addEventListener('mousedown', function(){ if(secili.length) itUndo(); }); _yzb.addEventListener('input', function(){ yaziBoyut=+this.value; if(secili.length){ secili.forEach(function(s){ if(s.t==='yazi') s.boyut=yaziBoyut; }); ciz(); } }); }
      var _yzs=ov.querySelector('.ed-gd-yzsel'); if(_yzs) _yzs.addEventListener('change', function(){ if(secili.length) itUndo(); yaziBoyut=Math.max(4,Math.round((+this.value)*_ckPtPx)); if(secili.length){ secili.forEach(function(s){ if(s.t==='yazi') s.boyut=yaziBoyut; }); } ciz(); }); })();
    (function(){ var fsel=ov.querySelector('.ed-gd-font'); if(fsel) fsel.addEventListener('change', function(){ if(secili.length) itUndo(); yaziFont=this.value; if(secili.length){ secili.forEach(function(s){ if(s.t==='yazi') s.font=yaziFont; }); } ciz(); }); })();
    ov.querySelector('.ed-gd-arka').addEventListener('click', function(){ if(secili.length) itUndo(); yaziArkaSev=(yaziArkaSev+1)%3; _arkaBtnYansit(); if(secili.length){ secili.forEach(function(s){ if(s.t==='yazi') s.arka=yaziArkaSev; }); } ciz(); });   // 0 saydam -> 1 yarı -> 2 opak -> 0
    ov.querySelector('.ed-gd-geri').addEventListener('click', geriAl);
    ov.querySelector('.ed-gd-ileri').addEventListener('click', ileriAl);
    ov.querySelector('.ed-gd-sil').addEventListener('click', async function(){
      try{ if(ov.dataset && ov.dataset.ckOut) return; }catch(_){}   // geçişte olan overlay'de sil işlemi yok
      if(secili.length){ itUndo(); objs=objs.filter(function(o){ return secili.indexOf(o)<0; }); secili=[]; _selBtn(); ciz(); return; }   // seçili öge(ler) -> onları sil
      if(_ckPager && _ckSil){   // [PAGER] hiçbir şey seçili değil -> SAYFAYI sil
        var _dolu=(objs && objs.length>0);
        if(_dolu){   // [STILLI ONAY] native confirm YERINE panel popup dialogu (window.xConfirm); yoksa native yedek
          var _onay = window.xConfirm ? await window.xConfirm('Bu not sayfası silinsin mi? (Rapor editöründe Geri Al ile dönülebilir.)', { title:'Sayfayı sil', okText:'Sil', danger:true }) : (!window.confirm || window.confirm('Bu not sayfası silinsin mi?'));
          if(!_onay) return;
        }
        if(_ckLen>1){ _gecisBaslat(); try{ _ckSil(); }catch(_){} }   // komşu açılacak -> ÖRTÜŞME (eski overlay komşu bininceye kadar görünür, göz kırpma yok)
        else { kapat(); try{ _ckSil(); }catch(_){} }   // son/tek sayfa -> komşu yok -> kapat (rapor editörüne dön)
      }
    });
    (function(){ var _gdz=ov.querySelector('.ed-gd-gorseldz'); if(_gdz) _gdz.addEventListener('click', function(){ if(secili.length===1 && secili[0] && secili[0].t==='gorsel') _ckGorselDuzenle(secili[0]); }); })();   // [ÇİZİM GÖRSEL DÜZENLE] üst şerit Düzenle butonu
    ov.querySelector('.ed-gd-kirpuygula').addEventListener('click', kirpUygula);
    try{ var _vz=ov.querySelector('.ed-gd-vaz'); if(_vz) _vz.addEventListener('click', kapat); }catch(_){}   // [OTO-KAYIT] çizimde Vazgeç butonu yok (null güvenli)
    ov.querySelector('.ed-gd-kaydet').addEventListener('click', kaydet);   // çizimde = Onayla (aynı sınıf, aynı işlev: kaydet+kapat)
    if(_ckPager){   // [ÇİZİM PAGER] sol/sağ ok -> gezin (sağ son sayfada + = yeni sayfa); başlangıçta Kaydet soluk
      var _okSol=ov.querySelector('.ed-gd-ok-sol'); if(_okSol) _okSol.addEventListener('click', function(){ if(_ckIdx>0) _ckGecis('prev'); });   // [ÇİZİM KENAR] oklar artık YALNIZ gezinme (ekleme iki-buton kenar yığınına taşındı)
      var _okSag=ov.querySelector('.ed-gd-ok-sag'); if(_okSag) _okSag.addEventListener('click', function(){ if(_ckIdx<_ckLen-1) _ckGecis('next'); });
      // [ÇİZİM KENAR EKLE = SECTION GİBİ] tek yeşil "+" + menü (2 adım) YERİNE iki DOĞRUDAN buton (Bölüm mavi / Çizim yeşil, ana editör renkleri), bölüm full-screen ile birebir. Bölüm ekle -> ana editöre ATMAZ: yeni bölümü section full-screen'de açar (ÖRTÜŞME: çizim overlay altında uygula + çift-rAF kapat = flash yok).
      function _ckEkleBolum(taraf){
        var Bn=XE.belge.birimler||[], cur=(Bn[bi]&&Bn[bi].item)||null;
        var afterUid = (taraf==='sonra') ? ((cur&&cur.uid)||'') : ((bi>0 && Bn[bi-1] && Bn[bi-1].item)?(Bn[bi-1].item.uid||''):'');
        _ckCommit();
        (async function(){ var lk=null; try{ lk=await XE._bolumEkle(afterUid); }catch(_){}
          var done=false;
          if(lk){ var BB=XE.belge.birimler||[]; for(var i=0;i<BB.length;i++){ if(BB[i].item && BB[i].item.link===lk){
            try{ ov.dataset.ckOut='1'; ov.style.pointerEvents='none'; }catch(_){}
            try{ XE._tamEkranAc(i); }catch(_){}   // yeni bölümü section full-screen'de aç (çizim overlay ALTINDA = görünmez)
            requestAnimationFrame(function(){ requestAnimationFrame(function(){ try{ kapat(); }catch(_){} }); });   // ilk kare boyandıktan sonra çizim overlay'i kaldır
            done=true; break;
          } } }
          if(!done){ try{ kapat(); }catch(_){} }
        })();
      }
      function _ckMkEkle(cls, taraf){   // çizim editörü kenar ekleme yığını (bölüm full-screen .ed-tek-ekle ile aynı; CSS .ed-gd-ov içinde de geçerli)
        var d=document.createElement('div'); d.className='ed-tek-ekle '+cls+' yok';
        var bb=document.createElement('button'); bb.type='button'; bb.className='ekb'; bb.title='Bölüm ekle'; bb.setAttribute('aria-label','Bölüm ekle'); bb.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="4" y1="6" x2="16" y2="6"/><line x1="4" y1="10" x2="13" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/></svg>';
        var cc=document.createElement('button'); cc.type='button'; cc.className='ekc'; cc.title='Not ekle'; cc.setAttribute('aria-label','Not ekle'); cc.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M4 13l3.5-3 2.5 2 2.5-2 3 2.5"/></svg>';
        bb.addEventListener('click', function(){ _ckEkleBolum(taraf); });
        cc.addEventListener('click', function(){ _ckGecis(taraf==='sonra'?'add':'addBefore'); });   // çizim ekle -> çizim pager (editörde kalır)
        d.appendChild(bb); d.appendChild(cc); ov.appendChild(d); return d;
      }
      var _ckSolEkle=_ckMkEkle('ed-tek-ekle-sol','once'), _ckSagEkle=_ckMkEkle('ed-tek-ekle-sag','sonra');
      var _solEk=(_ckIdx<=0), _sagEk=(_ckIdx>=_ckLen-1);   // ilk öğe sol / son öğe sağ = ekleme kenarı -> ok GİZLE, yığın GÖSTER; ortada nav oku
      if(_okSol) _okSol.classList.toggle('yok', _solEk);
      if(_okSag) _okSag.classList.toggle('yok', _sagEk);
      _ckSolEkle.classList.toggle('yok', !_solEk); _ckSagEkle.classList.toggle('yok', !_sagEk);
      // [PAGER] oklar + ekleme yığınları YALNIZ fare sağ/sol KENARDA + dikey ortada belirir
      function _okKenar(e){ var r=ov.getBoundingClientRect(), mx=(e.clientX||0)-r.left, my=(e.clientY||0)-r.top, w=r.width||1, h=r.height||1, z=Math.max(80, Math.min(150, w*0.1)); var yOk=Math.abs(my-h/2) < h*0.32, solG=(yOk && mx<z), sagG=(yOk && mx>w-z); if(_okSol) _okSol.classList.toggle('gorunur', solG); if(_okSag) _okSag.classList.toggle('gorunur', sagG); _ckSolEkle.classList.toggle('gorunur', solG); _ckSagEkle.classList.toggle('gorunur', sagG); }
      function _okGizle(){ if(_okSol) _okSol.classList.remove('gorunur'); if(_okSag) _okSag.classList.remove('gorunur'); _ckSolEkle.classList.remove('gorunur'); _ckSagEkle.classList.remove('gorunur'); }
      ov.addEventListener('mousemove', _okKenar); ov.addEventListener('mouseleave', _okGizle);
      try{ if(XE._mx!=null) requestAnimationFrame(function(){ try{ _okKenar({clientX:XE._mx, clientY:XE._my}); }catch(_){} }); }catch(_){}   // [I] gezinme sonrası yeni overlay: fare hâlâ kenardaysa oklar/yığınlar mousemove beklemeden belirsin (tek basınca sönmesin)
      _ckKaydetBtnGuncelle();
    }
    // [ÇİZİM KAĞIDI] Görsel ekle + Çizgili toggle
    if(_cz){
      var _ckgBtn=ov.querySelector('.ed-gd-ckgorsel'); if(_ckgBtn) _ckgBtn.addEventListener('click', _ckGorselEkle);
      var _ckpBtn=ov.querySelector('.ed-gd-ckpdf'); if(_ckpBtn) _ckpBtn.addEventListener('click', function(){ if(_pdf && _yakFlag()){ _yakalaBaslat(); } else { _ckPdfEkle(); } });   // [PDF YAKALA] PDF sayfasında -> yerinde yakala+tepsi+yeni rapor; diğer not kağıdında eski "cihazdan PDF kırp -> bu kağıda görsel ekle"
      // [PDF YAKALA] tepsi artık GLOBAL modul (window.__xYak) tarafindan sayfa acilisinda IndexedDB'den geri yuklenir
      // [PDF GÖRSEL ÇERÇEVE] ayar butonları: Doldur/Sığdır, büyüt/küçült, sıfırla (tek seçili çerçeveli görsel üzerinde)
      function _cerAyar(fn){ var o=_cerSecili(); if(!o) return; itUndo(); try{ fn(o); }catch(_){} try{ _cerBake(o); }catch(_){} ciz(); try{ _ckAutoKaydet(); }catch(_){} try{ _metgrpUygula(); }catch(_){} }
      var _cdBtn=ov.querySelector('.ed-gd-cer-degistir'); if(_cdBtn) _cdBtn.addEventListener('click', function(){ var o=_cerSecili(); if(o) _cerDegistir(o); });
      var _cfBtn=ov.querySelector('.ed-gd-cer-fit'); if(_cfBtn) _cfBtn.addEventListener('click', function(){ _cerAyar(function(o){ o._fit=((o._fit||'cover')==='contain')?'cover':'contain'; }); });
      var _ckuBtn=ov.querySelector('.ed-gd-cer-kucult'); if(_ckuBtn) _ckuBtn.addEventListener('click', function(){ _cerAyar(function(o){ o._zoom=Math.max(0.2, (o._zoom||1)/1.15); }); });
      var _cbuBtn=ov.querySelector('.ed-gd-cer-buyut'); if(_cbuBtn) _cbuBtn.addEventListener('click', function(){ _cerAyar(function(o){ o._zoom=Math.min(8, (o._zoom||1)*1.15); }); });
      var _csfBtn=ov.querySelector('.ed-gd-cer-sifirla'); if(_csfBtn) _csfBtn.addEventListener('click', function(){ _cerAyar(function(o){ o._fit='cover'; o._zoom=1; o._ox=0.5; o._oy=0.5; }); });
      var _ckcBtn=ov.querySelector('.ed-gd-ckcizgili'); if(_ckcBtn) _ckcBtn.addEventListener('click', function(){ itUndo(); _cizgili=!_cizgili; if(_cizgili){ _kareli=false; var _kb=ov.querySelector('.ed-gd-ckkareli'); if(_kb) _kb.classList.remove('aktif'); } this.classList.toggle('aktif',_cizgili); ciz(); });   // [GERİ-AL] çizgili toggle da geri alınır; [KARELİ] çizgili açılınca kareli kapanır (karşılıklı dışlar)
      var _ckkBtn=ov.querySelector('.ed-gd-ckkareli'); if(_ckkBtn) _ckkBtn.addEventListener('click', function(){ itUndo(); _kareli=!_kareli; if(_kareli){ _cizgili=false; var _cb=ov.querySelector('.ed-gd-ckcizgili'); if(_cb) _cb.classList.remove('aktif'); } this.classList.toggle('aktif',_kareli); ciz(); });   // [KARELİ DEFTER] aç/kapa; kareli açılınca çizgili kapanır
      // [ÇİZİM YATAY] Yatay/Dikey toggle: tuvali 90° döndür (en<->boy swap + içerik KONUMLARINI 90° döndür; editörde
      // metin YATAY kalır -> doğal düzenleme). Çıktıda (Word) bu yatay düzlem 90° döndürülüp dikey sayfaya oturur.
      var _ckyBtn=ov.querySelector('.ed-gd-ckyatay'); if(_ckyBtn) _ckyBtn.addEventListener('click', function(){
        if(yaziInp.style.display!=='none') _yaziBitir();
        itUndo();
        objs=_dondurObjs90(objs, baseW, baseH, !_yatay);   // YÖN: Dikey->Yatay = CCW/saat-tersi (üst->sol, alt->sağ, sağ->üst, sol->alt = kullanıcı mantığı); Yatay->Dikey = CW/tersi (sol->üst). _yatay flip'ten ÖNCEKİ değer: dikeyken !false=true=CCW, yatayken !true=false=CW. Gidiş-dönüş kayıpsız (CCW+CW=kimlik). Metin glyph'i dönmez.
        var _nW=baseH, _nH=baseW; _yatay=!_yatay; this.classList.toggle('aktif',_yatay);
        var ni=new Image(); ni.onload=function(){ base=ni; baseW=_nW; baseH=_nH; _ckSayfaGuncelle(); secili=[]; _selBtn(); olcekle(); ciz(); _ckUyariGuncelle(); };   // [SINIRSIZ] yön değişince içerik sayfa sayısı (dolu+1) güncellenir
        ni.src='data:image/png;base64,'+_ckBosPng(_nW,_nH,false);   // yeni yönelimde boş beyaz taban
      });
    }
    // [ÇİZİM GÖRSEL YERLEŞTİR] b64+mime -> çizim kağıdına ortalı görsel objesi (cihazdan-sec + PDF ikisi de kullanır).
    function _ckGorselYerlestir(b64, m){
      try{
        var du='data:'+(m||'image/png')+';base64,'+b64;
        var im=new Image(); im.onload=function(){
          var w=Math.min(baseW*0.6, im.naturalWidth||baseW*0.6), h=w*((im.naturalHeight||1)/(im.naturalWidth||1));
          if(h>baseH*0.6){ h=baseH*0.6; w=h*((im.naturalWidth||1)/(im.naturalHeight||1)); }
          itUndo();
          var o={t:'gorsel', b64:b64, mime:(m||'image/png'), x:(baseW-w)/2, y:(baseH-h)/2, w:w, h:h};
          _imgC[(b64||'').slice(0,48)]=im; objs.push(o); secili=[o]; tool='sec'; _toolYansit(); _selBtn(); ciz();
        }; im.src=du;
      }catch(_){}
    }
    function _ckGorselEkle(){
      var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
      inp.onchange=function(){ var f=inp.files&&inp.files[0]; if(!f) return; var rd=new FileReader(); rd.onload=function(){ try{
        var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return; var b64=du.slice(ci+1); var m=(du.slice(5,ci).split(';')[0])||'image/png';
        _ckGorselYerlestir(b64, m);
      }catch(_){} }; rd.readAsDataURL(f); };
      inp.click();
    }
    // [ÇİZİM PDF'TEN YAKALA] cihazdan-görsel ikizi: PDF seç -> overlay (mode=gorsel) -> kırpılan görsel çizim kağıdına.
    function _ckPdfEkle(){ try{ if(XE && XE._pdfGorselSec){ XE._pdfGorselSec(function(b64,mime){ _ckGorselYerlestir(b64, mime); }); } }catch(_){} }
    function _ckGorselDuzenle(o){   // [ÇİZİM GÖRSEL DÜZENLE] çizim-gömülü görseli görsel düzenleyicide (kırp/yazı/ok/dikdörtgen/kalem) düzenle -> b64 geri yaz
      if(!o || o.t!=='gorsel' || !o.b64 || !_gorselDuzenleAcikMi()) return;
      var im=new Image();
      im.onload=function(){ try{
        _gdKur(bi, pp, im, o.mime||'image/png', { gorselKaydet:function(b64, mime, nw, nh){
          itUndo(); o.b64=b64; o.mime=mime||'image/png';
          if(nw>0 && nh>0 && o.w>0){ o.h=o.w*(nh/nw); }   // yeni (kırpılmış) görselin oranına göre yükseklik; genişlik korunur
          secili=[o]; _selBtn(); ciz();   // yeni b64 önbellekte yok -> cizObj yükler
        }});
      }catch(_){ try{ if(window.showToast) showToast('Düzenleyici açılamadı.','error'); }catch(_){} } };
      im.src='data:'+(o.mime||'image/png')+';base64,'+o.b64;
    }
    function itUndoYok(){}

    cv.addEventListener('pointerdown', pd);
    cv.addEventListener('pointermove', pm);
    cv.addEventListener('pointerup', pu);
    cv.addEventListener('pointercancel', pu);
    cv.addEventListener('dblclick', function(e){ var p=noktaSrc(e); var o=vurus(p);
      if(o && o.t==='yazi'){ secili=[o]; tool='sec'; _toolYansit(); _selBtn(); itUndo(); _yaziDuzenle(o,false); return; }   // yeniden düzenleme de geri-al'a dahil
      if(_cz && o && o.t==='gorsel'){ secili=[o]; tool='sec'; _toolYansit(); _selBtn(); _ckGorselDuzenle(o); }   // [ÇİZİM GÖRSEL DÜZENLE] çizim görseline çift-tık -> görsel düzenleyici
      if(_cz && o && (o.t==='dikdortgen'||o.t==='elips')){ secili=[o]; tool='sec'; _toolYansit(); _selBtn(); _ckSekilMetinDuzenle(o); }   // [ŞEKİL METNİ] geometrik şekle çift-tık -> şekil içine (sınır içinde) metin yaz
    });
    // [BOYUTLANDIR] eski "SEÇ + SAĞ TIK -> Boyut(mm)" ayrı contextmenu handler'ı KALDIRILDI (yeni sağ-tık menüsüyle ÇAKIŞIYORDU: ikisi birden açılıyordu). Boyut(mm) artık bağlam menüsünde bir öğe (dikdörtgen/elips).
    function _alanOdakli(){ var a=document.activeElement; return !!(a && (a===yaziInp || a.tagName==='INPUT' || a.tagName==='TEXTAREA' || a.isContentEditable)); }   // yazı girişi / Boyut inputları / konum inputları odaklı mı (klavye kısayolları onları EZMESİN)
    ov.addEventListener('keydown', function(e){
      if(_kirpMac() && tool==='kirp' && crop && !_alanOdakli()){   // [MAC KIRP] klavye: Enter=uygula, Esc=iptal, oklar=kutuyu itele (Shift=10px)
        if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); kirpUygula(); return; }
        if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(_yakalaMod && _ogeSecMod){ _ogeSecKapat(); try{ cv.style.cursor=_imlecVarsayilan(); }catch(_){} ciz(); return; }   /* [PDF YAKALA] Esc önce yalnız Öğe Seç'i iptal eder (yakala açık kalır) */ crop=null; tool='sec'; _yakalaMod=false; _ogeSecMod=false; _toolYansit(); _kirpBtnGoster(); ciz(); return; }   // [PDF YAKALA] Esc yakala modundan da cikar
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='ArrowUp'||e.key==='ArrowDown'){
          e.preventDefault(); e.stopPropagation();
          var _st=e.shiftKey?10:1, _dx=(e.key==='ArrowLeft'?-_st:(e.key==='ArrowRight'?_st:0)), _dy=(e.key==='ArrowUp'?-_st:(e.key==='ArrowDown'?_st:0));
          crop.x=Math.max(0,Math.min(crop.x+_dx, baseW-crop.w)); crop.y=Math.max(0,Math.min(crop.y+_dy, baseH-crop.h)); ciz(); return;
        }
      }
      if(e.key==='Escape'){ if(_ckCtxEl){ e.preventDefault(); e.stopPropagation(); _ckCtxKapat(); return; } if(_sekilTa){ e.preventDefault(); e.stopPropagation(); _ckSekilMetinKapat(); return; } if(yaziInp.style.display==='none'){ e.preventDefault(); kapat(); return; } }   // [SAĞ TIK/ŞEKİL METNİ] menü/metin açıksa Esc önce onu kapatır (editörü değil)
      if((e.key==='Delete'||e.key==='Backspace') && secili.length && !_alanOdakli()){ e.preventDefault(); itUndo(); objs=objs.filter(function(o){ return secili.indexOf(o)<0; }); secili=[]; _selBtn(); ciz(); return; }   // [BOYUT INPUT] input içinde Backspace öğeyi SİLMESİN
      if((e.key==='ArrowLeft'||e.key==='ArrowRight') && _ckPager && document.activeElement!==yaziInp && !secili.length){   // [L] sayfa dışı (öğe seçili DEĞİL, metin girişi DEĞİL) -> önceki/sonraki sayfaya geç (uçta pasif; sınır kontrollü)
        e.preventDefault(); e.stopPropagation();
        if(e.key==='ArrowLeft'){ if(_ckIdx>0) _ckGecis('prev'); } else { if(_ckIdx<_ckLen-1) _ckGecis('next'); }
        return; }
      if(e.ctrlKey||e.metaKey){ var _ae=document.activeElement;   // [KISAYOL] alan (yazı girişi / konum input / contenteditable) odaklıysa NATIVE kısayol (metin seç/kopyala) — yoksa çizim öğe işlemleri
        var _alan = _ae && (_ae===yaziInp || _ae.tagName==='INPUT' || _ae.tagName==='TEXTAREA' || _ae.isContentEditable);
        if(!_alan){ var k=(e.key||'').toLowerCase();   // stopPropagation: Ctrl+Z/Ctrl+C vb ANA editöre SIZMASIN (editör kendi geri/ileri + pano)
          if(k==='z' && !e.shiftKey){ e.preventDefault(); e.stopPropagation(); geriAl(); return; }
          if(k==='y' || (k==='z' && e.shiftKey)){ e.preventDefault(); e.stopPropagation(); ileriAl(); return; }
          if(k==='a'){ e.preventDefault(); e.stopPropagation(); _tumunuSec(); return; }   // [KISAYOL] tümünü seç
          if(k==='c'){ e.preventDefault(); e.stopPropagation(); _kopyala(); return; }   // [KISAYOL] kopyala (editör-içi pano)
          if(k==='x'){ e.preventDefault(); e.stopPropagation(); _kes(); return; }   // [KISAYOL] kes
          if(k==='v'){ e.preventDefault(); e.stopPropagation(); _yapistir(); return; }   // [KISAYOL] yapıştır (24px kaydırmalı)
        }
      }
    }, true);
    ov.tabIndex=-1; try{ ov.focus(); }catch(_){}   // klavye kısayolları için modal odaklı
    if(_cz){   // [ÇİZİM ZOOM] sağ-alt butonlar + fare tekeri
      var _zin=ov.querySelector('.ed-gd-zin'), _zout=ov.querySelector('.ed-gd-zout'), _zfit=ov.querySelector('.ed-gd-zfit');
      function _sarMerkez(){ var r=sar.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; }
      if(_zin) _zin.addEventListener('click', function(){ var c=_sarMerkez(); _setZoom(_zoomSonraki(zoom), c[0], c[1]); });   // [KADEME] bir üst durak (%100 garanti)
      if(_zout) _zout.addEventListener('click', function(){ var c=_sarMerkez(); _setZoom(_zoomOnceki(zoom), c[0], c[1]); });   // [KADEME] bir alt durak
      if(_zfit) _zfit.addEventListener('click', _fitDegis);
      // [ÇİZİM PAN/ZOOM] PC'de trackpad 2-parmak scroll (ctrl YOK) -> sar NATIVE kaydırma (pan). Zoom YALNIZ
      // pinch / Ctrl+tekerlek (ctrlKey) ile (+ sağ-alt zoom butonları). Bayrak x_ck_wheel_pan='0' -> eski (tekerlek=zoom).
      sar.addEventListener('wheel', function(e){
        var _panMod=true; try{ if(localStorage.getItem('x_ck_wheel_pan')==='0') _panMod=false; }catch(_){}
        if(!_panMod || e.ctrlKey){ e.preventDefault(); _setZoom(zoom*(e.deltaY<0?1.12:1/1.12), e.clientX, e.clientY); return; }
        // 2 parmak scroll / fare tekeri -> native pan (sar overflow:auto; deltaMode/momentum tarayıcıya bırakılır)
      }, {passive:false});
    }
    function _ckResize(){ try{ ciz(); }catch(_){} try{ _mobilCkDuzenle(); }catch(_){} }   // [iOS SAGLAM] resize/donmede canvas yeniden ciz + bar yerlesimini (.ed-gd-sag -> box ILK cocuk) tazele (x-dik acilistan sonra gelirse ya da yon degisirse de dogru)
    window.addEventListener('resize', _ckResize);
    window.addEventListener('orientationchange', _ckResize);

    function kapat(){ try{ _ckFlush(true); }catch(_){} try{ window.removeEventListener('pagehide', _ckUnload); document.removeEventListener('visibilitychange', _ckVis); }catch(_){} try{ window.removeEventListener('resize', _ckResize); window.removeEventListener('orientationchange', _ckResize); }catch(_){} try{ document.documentElement.classList.remove('x-ck-yaz'); }catch(_){}   /* [MOBIL FAZ4] kapanışta klavye-üstü şerit sınıfını temizle */ try{ ov.remove(); }catch(_){} }   // [OTO-KAYIT] kapanışta bekleyeni yaz + unload dinleyicilerini kaldır
    function _kaydetParca(auto){   // [ÇİZİM PAGER] render + parçaya yaz (KAPATMAZ). kaydet() + _ckCommit() + OTO-KAYIT bunu kullanır. auto=true -> onKaydet rapor-undo/yeniden-çizim ATLAR (sessiz oto-kayıt).
      if(yaziInp.style.display!=='none' && !auto) _yaziBitir();   // [YAZMA ALANI FIX] OTO-KAYIT'ta yazı alanını KAPATMA (kullanıcı yazarken 1sn sonra kapanıyordu); metin canlı o.metin'den çizilir -> rasterde zaten var
      var c=document.createElement('canvas'); c.width=baseW; c.height=baseH; var x=c.getContext('2d');
      if(!_cz || _pdf) x.drawImage(base,0,0,baseW,baseH);   // [ÇİZİM TEMA] çizimde zemin ŞEFFAF; görselde/[PDF MOTORU]PDF sayfasinda taban (sayfa) cizilir.
      var _os=scale, _oc=ctx; scale=1; ctx=x;   // objeleri NATIVE çözünürlükte çiz (scale=1); b64 ekran/tema-uyumlu renk.
      for(var i=0;i<objs.length;i++) cizObj(objs[i]);
      scale=_os; ctx=_oc;
      var _expC=c;
      if(_cz && !_pdf){ var m=_ckMarginEf(), cw=baseW-2*m.mx, ch=baseH-2*m.my;   // içerik-alanı kırp (şeffaf kalır); [PDF MOTORU] PDF sayfasinda KIRPMA YOK (tam sayfa)
        if(cw>10 && ch>10){ var c2=document.createElement('canvas'); c2.width=cw; c2.height=ch; var x2=c2.getContext('2d'); x2.drawImage(c, m.mx, m.my, cw, ch, 0, 0, cw, ch); _expC=c2; }
      }
      var du=_expC.toDataURL('image/png'), ci=du.indexOf(',');
      if(ci<0) return false;
      if(_cz && _onKaydet){ try{ _onKaydet(du.slice(ci+1), JSON.parse(JSON.stringify(objs)), _cizgili, _yatay, baseW, baseH, !!auto, _kareli, _ckContentPages()); }catch(_){} }   // [KARELİ] kareli 8. param; [SINIRSIZ] ckSayfa (içerik-sayfa, kırpılmış) 9. param
      else if(_gorselKaydet){ try{ _gorselKaydet(du.slice(ci+1), 'image/png', baseW, baseH); }catch(_){} }
      else { try{ XE._gorselParcaYaz(bi, pp, du.slice(ci+1), 'image/png'); }catch(_){} }
      return true;
    }
    function kaydet(){ _kaydetParca(); _ckDirty=false; try{ _ckKaydetBtnGuncelle(); }catch(_){} kapat(); }   // Kaydet = tüm değişiklikleri (gezinenler zaten commit'li) + mevcut sayfayı kaydet + KAPAT (dirty temizle -> kapat'ın oto-flush'ı tekrar kaydetmesin)
    function _ckCommit(){ if(_ckDirty){ _kaydetParca(); _ckDirty=false; _ckKaydetBtnGuncelle(); } }   // [ÇİZİM PAGER] gezinmeden önce mevcut sayfayı parçaya yaz
    // ===== [OTO-KAYIT] çizim kağıdı düzenlemeleri de (normal bölümler gibi) OTOMATİK kaydedilir -> sayfa yenileme/kapatmada KAYBOLMAZ =====
    var _ckAutoTmr=null;
    function _ckFlush(render){ if(_ckAutoTmr){ clearTimeout(_ckAutoTmr); _ckAutoTmr=null; } try{ if(_cz && _onKaydet && _ckDirty){ _kaydetParca(!render); _ckDirty=false; _ckKaydetBtnGuncelle(); } }catch(_){} }   // bekleyen oto-kaydı YAZ (render=true -> rapor editörü tazelenir [kapanış]; false -> sessiz, düzenleme sürüyor)
    function _ckAutoKaydet(){ if(!(_cz && _onKaydet && _ckPager)) return; if(_ckAutoTmr){ clearTimeout(_ckAutoTmr); } _ckAutoTmr=setTimeout(function(){ _ckAutoTmr=null; _ckFlush(false); }, 1000); }   // son düzenlemeden 1sn sonra sessiz oto-kayıt (parçaya yaz -> __xPoolDirty -> xOtoKayitPlanla -> IndexedDB)
    function _ckUnload(){ try{ _ckFlush(false); }catch(_){} }   // [KAYBOLMA] sayfa kapanırken/gizlenirken bekleyen çizimi parçaya YAZ (rapor unload-flush sonra IndexedDB'ye yazar)
    function _ckVis(){ if(document.visibilityState==='hidden') _ckUnload(); }
    try{ window.addEventListener('pagehide', _ckUnload); document.addEventListener('visibilitychange', _ckVis); }catch(_){}
    function _ckKaydetBtnGuncelle(){ if(!_ckPager) return; var b=ov.querySelector('.ed-gd-kaydet'); if(b) b.classList.toggle('ed-gd-soluk', !_ckDirty); }   // [ÇİZİM PAGER] kaydedilecek değişiklik yoksa Kaydet soluk
    function _gecisBaslat(){   // [PAGER GEÇİŞ = ÖRTÜŞME] eski overlay'i KAPATMA: etkisizleştir (pointer yok) + stash. Yeni overlay ÜSTÜNE (opak, z-5000, DOM'da sonra) binince _cizimKagidiAc eskiyi kaldırır -> BOŞ KARE yok, araç çubuğu kaybolmaz, SADECE içerik değişir (göz kırpma yok). İki overlay kısa süre üst üste (yeni opak -> eski görünmez).
      try{ var _p=XE._ckEski; if(_p){ XE._ckEski=null; try{ clearTimeout(_p.t); }catch(_){} try{ _p.kapat(); }catch(_){} } }catch(_){}   // bekleyen önceki eski (hızlı ardışık geçiş) -> hemen kapat
      try{ ov.style.pointerEvents='none'; ov.dataset.ckOut='1'; }catch(_){}   // geçiş boyunca eski overlay tıklanamaz + ckOut işareti (bu overlay YENİ geçiş başlatamaz -> çift overlay sızıntısı yok)
      var _e={ kapat: kapat, ov: ov, t: 0 };
      _e.t=setTimeout(function(){ if(XE._ckEski===_e){ XE._ckEski=null; try{ _e.kapat(); }catch(_){} } }, 6000);   // güvenlik: hedef açılmadıysa (hata) eski overlay takılı kalmasın
      XE._ckEski=_e;
    }
    function _ckGecis(tur){ try{ if(ov.dataset && ov.dataset.ckOut) return; }catch(_){}   // zaten geçişte olan (stash'lenmiş) overlay yeni geçiş başlatmasın
      if((tur==='prev'||tur==='next') && _ckHedef){ var _hd=_ckHedef(tur); if(_hd && _hd.tip==='bolum'){ _ckCommit();   // [TİTREME FIX] komşu BÖLÜM: ÖRTÜŞME -> odak modunu overlay ALTINDA uygula (opak overlay örter, görünmez), ilk kare boyandıktan sonra (çift-rAF) overlay'i kaldır = ana liste bir kare bile görünmez
          try{ ov.dataset.ckOut='1'; ov.style.pointerEvents='none'; }catch(_){}
          try{ XE._tamEkranAc(_hd.bi); }catch(_){}
          requestAnimationFrame(function(){ requestAnimationFrame(function(){ try{ kapat(); }catch(_){} }); });
          return; } }
      _ckCommit(); _gecisBaslat(); try{ if(_ckGit) _ckGit(tur); }catch(_){} }   // komşu ÇİZİM (veya +ekle): örtüşmeli geçiş (göz kırpma yok)

    // [M-a] konumlandır paneli olayları (aç/kapa + hizala + katman + alanlar)
    (function(){ var p=_konumPanel(), kb=ov.querySelector('.ed-gd-konum-btn'); if(!p) return;
      if(kb) kb.addEventListener('click', _konumPanelToggle);
      var kpt=p.querySelector('.ed-gd-konum-kapat'); if(kpt) kpt.addEventListener('click', function(){ _konumPanelAc(false); });
      Array.prototype.forEach.call(p.querySelectorAll('button[data-hiza]'),function(b){ b.addEventListener('click', function(){ _hizala(b.getAttribute('data-hiza')); }); });
      Array.prototype.forEach.call(p.querySelectorAll('button[data-kat]'),function(b){ b.addEventListener('click', function(){ _katman(b.getAttribute('data-kat')); }); });
      var oran=p.querySelector('.k-oran'); if(oran) oran.addEventListener('click', function(){ _oranKilit=!_oranKilit; oran.classList.toggle('aktif',_oranKilit); });
      function bind(sel,fn){ var el=p.querySelector(sel); if(!el) return; el.addEventListener('change',fn); el.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); fn(); try{el.blur();}catch(_){} } }); }
      bind('.k-x',_konumUygulaXY); bind('.k-y',_konumUygulaXY);
      bind('.k-w',function(){ _konumUygulaWH('w'); }); bind('.k-h',function(){ _konumUygulaWH('h'); });
      bind('.k-aci',_konumUygulaAci);
      // [KATMANLAR] sekme + filtre + liste (tık=seç, sürükle=sırala)
      Array.prototype.forEach.call(p.querySelectorAll('.ed-gd-ktab'),function(b){ b.addEventListener('click', function(){ _katmanTabSec(b.getAttribute('data-ktab')); }); });
      Array.prototype.forEach.call(p.querySelectorAll('.ed-gd-kfilt'),function(b){ b.addEventListener('click', function(){ _katFiltSec(b.getAttribute('data-kfilt')); }); });
      var _kl=p.querySelector('.ed-gd-kat-liste');
      if(_kl){ _kl.addEventListener('pointerdown', function(e){
        var row=(e.target&&e.target.closest)?e.target.closest('.ed-gd-kat-row'):null; if(!row || !row._kobj) return;
        var o=row._kobj, sx=e.clientX, sy=e.clientY, moved=false, canDrag=(_katFilt==='tum');
        function mv(ev){ if(!moved){ if(canDrag && (Math.abs(ev.clientY-sy)>4 || Math.abs(ev.clientX-sx)>4)){ moved=true; _katDrag={obj:o, tgt:null}; row.classList.add('suru'); } else { return; } } ev.preventDefault(); _katDragMove(ev.clientY); }
        function up(ev){ document.removeEventListener('pointermove',mv,true); document.removeEventListener('pointerup',up,true);
          if(moved){ try{ _katDragBitir(); }catch(_){ _katDrag=null; try{ _katmanRebuild(); }catch(e2){} } } else { _katRowSec(o); } }
        document.addEventListener('pointermove',mv,true); document.addEventListener('pointerup',up,true);
      }); }
    })();
    _ckSayfaGuncelle(); olcekle(); _toolYansit(); _selBtn(); ciz(); _ckUyariGuncelle();   // [SINIRSIZ] açılışta sayfa sayısı (dolu+1) + uyarı
  }

  // ===================== ÇİZİM KAĞIDI (rapor öğesi) =====================
  // A4 çizim sayfası. Raporda bir `gorsel` parça olarak GÖRSEL render edilir (parça.b64 = rasterlenmiş PNG -> editör/_ciz,
  // Word imageXmlRaw, PDF img.ed-img hepsi SIFIR ek kodla gösterir). Yanında vektör saklanır (parça.cizimObjeleri + cizgili)
  // -> "Düzenle" ile yeniden açılır. Çizim motoru = _gdKur'un opts.cizim dalı (boş A4 taban + çizgili + görsel-ekle + sakla).
  // [ÇİZİM KAĞIDI TEMA] Koyu temada A4 ekranı/galerisi KOYU (editör kartlarıyla senkron) ama ÇIKTI (kaydedilen
  // b64 ŞEFFAF -> Word/PDF beyaz sayfa) hep açık. Ekran zemini + çizgili/margin renkleri temaya uyar.
  function _ckKoyuMu(){ try{ return !document.body.classList.contains('light-theme'); }catch(_){ return false; } }
  function _ckZeminRenk(){ return _ckKoyuMu()?'#17212e':'#ffffff'; }   // ekran A4 zemini (editör .ed-card ile aynı)
  function _ckCizgiCiz(x, w, h){   // çizgili defter çizgileri — YALNIZ margin kutusu İÇİNDE (Word yazı alanı ile hizalı)
    var m=_ckMargin(w,h), x0=m.mx, x1=w-m.mx, y1=h-m.my;   // çizgiler kutunun sol/sağ kenarından başlar-biter, üst/alt margin içinde kalır
    var gap=Math.round(h/42); if(gap<8) gap=8;
    x.save(); x.strokeStyle=_ckKoyuMu()?'rgba(150,170,200,0.38)':'rgba(120,140,170,0.55)'; x.lineWidth=Math.max(1,Math.round(w/950));
    for(var y=m.my+gap; y<y1; y+=gap){ x.beginPath(); x.moveTo(x0,y); x.lineTo(x1,y); x.stroke(); }
    x.restore();
  }
  function _ckWrap(mctx, metin, maxW){   // [ŞEKİL METNİ] metni maxW (px, mctx.font ölçeği) içine kelime-sar + açık satır başı (\n) korunur
    var out=[], paras=String(metin==null?'':metin).split('\n');
    for(var pi=0;pi<paras.length;pi++){ var words=paras[pi].split(' '), cur='';
      for(var i=0;i<words.length;i++){ var test=cur?(cur+' '+words[i]):words[i]; if(cur && mctx.measureText(test).width>maxW){ out.push(cur); cur=words[i]; } else cur=test; }
      out.push(cur); }
    return out;
  }
  function _ckSekilMetinBoyut(o, cbW){ return (o && o.icBoyut) ? o.icBoyut : Math.max(16, Math.round((cbW||1240)/42)); }   // [ŞEKİL METNİ] varsayılan iç metin boyutu (src px)
  function _ckKareliCiz(x, w, h){   // [KARELİ DEFTER] margin kutusu İÇİNDE kareler: yatay + dikey çizgiler (çizgili ile aynı aralık -> gerçek kareler)
    var m=_ckMargin(w,h), x0=m.mx, x1=w-m.mx, y0=m.my, y1=h-m.my;
    var gap=Math.round(h/42); if(gap<8) gap=8;
    x.save(); x.strokeStyle=_ckKoyuMu()?'rgba(150,170,200,0.30)':'rgba(120,140,170,0.45)'; x.lineWidth=Math.max(1,Math.round(w/1050));   // grid daha yoğun -> biraz daha açık
    for(var y=y0+gap; y<y1; y+=gap){ x.beginPath(); x.moveTo(x0,y); x.lineTo(x1,y); x.stroke(); }   // yatay çizgiler
    for(var xx=x0+gap; xx<x1; xx+=gap){ x.beginPath(); x.moveTo(xx,y0); x.lineTo(xx,y1); x.stroke(); }   // dikey çizgiler
    x.restore();
  }
  // [ÇİZİM KAĞIDI] A4 kenar boşluğu (2.54cm) oranı — Word sayfası birebir (210x297mm). Hem ekran kılavuzu
  // hem KAYDET kırpması bu oranı kullanır -> kılavuz içine çizilen = Word içerik alanını TAM kaplar (WYSIWYG).
  // [ÇİZİM] Editör kutusu (çizim alanı + çizgili + margin kılavuzu) GENİŞ -> daha çok yerde çiz. Çıktıda ise
  // çizim STANDART A4 kenar boşluğuyla (2.54cm) ortalanır (_CK_CIKTI_IN). İki margin AYRI: editör-kutusu != çıktı-boşluğu.
  var _CK_MX=0.05, _CK_MY=0.035;   // editör kutusu kenar oranı (küçük = büyük çizim alanı)
  var _CK_CIKTI_IN=6.26;           // çıktı çizim genişliği (inch): A4 8.27 - 2*1.0 (2.54cm) -> standart kenar boşluğu
  function _ckMargin(w,h){ return { mx:Math.round(w*_CK_MX), my:Math.round(h*_CK_MY) }; }
  function _ckMarginCiz(x, w, h){   // Word-sayfası kenar boşluğu kılavuzu (YALNIZ ekran; çıktıya ASLA gömülmez)
    var m=_ckMargin(w,h);
    x.save(); x.setLineDash([Math.max(3,Math.round(w/120)), Math.max(2,Math.round(w/190))]);
    x.lineWidth=Math.max(1,Math.round(w/820)); x.strokeStyle=_ckKoyuMu()?'rgba(140,165,205,0.55)':'rgba(96,125,170,0.5)';
    x.strokeRect(m.mx, m.my, w-2*m.mx, h-2*m.my);
    x.restore();
  }
  function _ckBosPng(w, h, cizgili){
    var c=document.createElement('canvas'); c.width=w; c.height=h; var x=c.getContext('2d');
    x.fillStyle='#ffffff'; x.fillRect(0,0,w,h);
    if(cizgili) _ckCizgiCiz(x,w,h);
    var du=c.toDataURL('image/png'); return du.slice(du.indexOf(',')+1);
  }
  function _ckBosSeffaf(w, h){   // [ÇİZİM TEMA] boş (düzenlenmemiş) çizim b64 = ŞEFFAF -> kart/galeri/havuzda zemin temadan (koyu temada beyaz görünmez)
    var c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h));
    var du=c.toDataURL('image/png'); return du.slice(du.indexOf(',')+1);
  }
  // [ÇİZİM 9A] Çizim vektörlerini çıktı-primitiflerine çevir (Word DrawingML + PDF pdfmake ORTAK kullanır).
  // Koordinatlar İÇERİK ALANINA göre KESİRSEL (0..1). Kalem -> tek ŞEFFAF raster (hibrit). renk hep #RRGGBB (gerçek).
  // [FIRÇA] Kalem fırça motoru — EKRAN (cizObj) + ÇIKTI rasteri (xCkExportPrim) ORTAK kullanır.
  // nk: NATIVE noktalar; kal: native kalınlık; sc: ölçek (ekran=scale, raster=1); ox/oy: çıkarılacak offset (raster=mnx/mny).
  // Sprey SABİT TOHUMLU (seed) -> her render (editör/thumbnail/çıktı) BİREBİR aynı dokuyu üretir.
  function _fircaTohum(seed){ var s=(seed>>>0)||1; return function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
  function _fircaPoly(cx, nk, ox, oy, sc){ cx.beginPath(); for(var j=0;j<nk.length;j++){ var X=(nk[j].x-ox)*sc, Y=(nk[j].y-oy)*sc; if(j===0)cx.moveTo(X,Y); else cx.lineTo(X,Y);} cx.stroke(); }
  function _fircaCiz(cx, nk, firca, renk, kal, seed, sc, ox, oy, ekranKoyu){
    if(!nk || !nk.length) return; firca=firca||'normal'; ox=ox||0; oy=oy||0; sc=sc||1; kal=kal||3;
    cx.save(); cx.lineCap='round'; cx.lineJoin='round';
    if(firca==='sprey'){
      var rad=kal*2.4, dot=Math.max(0.5,kal*0.11), dens=Math.max(5,Math.round(kal*1.6)), rnd=_fircaTohum(seed||1);
      cx.fillStyle=renk; cx.globalAlpha=0.11;
      if(nk.length===1){ var c0=nk[0]; for(var q0=0;q0<dens*5;q0++){ var a0=rnd()*6.2832, r0=Math.sqrt(rnd())*rad; cx.beginPath(); cx.arc((c0.x+Math.cos(a0)*r0-ox)*sc,(c0.y+Math.sin(a0)*r0-oy)*sc,dot*sc,0,6.2832); cx.fill(); } }
      for(var i=1;i<nk.length;i++){ var dx=nk[i].x-nk[i-1].x, dy=nk[i].y-nk[i-1].y, d=Math.sqrt(dx*dx+dy*dy), st=Math.max(1,Math.round(d/2));
        for(var s2=0;s2<st;s2++){ var t=s2/st, bx=nk[i-1].x+dx*t, by=nk[i-1].y+dy*t;
          for(var q=0;q<dens;q++){ var a=rnd()*6.2832, rr=Math.sqrt(rnd())*rad; cx.beginPath(); cx.arc((bx+Math.cos(a)*rr-ox)*sc,(by+Math.sin(a)*rr-oy)*sc,dot*sc,0,6.2832); cx.fill(); } } }
    } else if(firca==='fosforlu'){
      // [FOSFORLU KOYU] Fosforlu 'multiply' (karartan) ile çalışır -> BEYAZ çıktıda doğru (highlighter karartır).
      // KOYU EKRANDA (editör/kart, _gostRenk ile renk açılsa bile) multiply karartıp fosforluyu GİZLİYOR -> ekranda
      // 'screen' (aydınlatan ikiz) kullan; ÇIKTI (beyaz, ekranKoyu yok) yine multiply.
      cx.globalAlpha=0.38; cx.globalCompositeOperation=(ekranKoyu?'screen':'multiply'); cx.strokeStyle=renk; cx.lineWidth=kal*2.6*sc; cx.lineCap='butt';
      if(nk.length===1){ cx.fillStyle=renk; cx.beginPath(); cx.arc((nk[0].x-ox)*sc,(nk[0].y-oy)*sc,kal*1.3*sc,0,6.2832); cx.fill(); }   // [FOSFORLU NOKTA] tek-nokta: butt-cap polyline HICBIR SEY cizmez -> fosforlu daire (nokta) ciz
      else _fircaPoly(cx,nk,ox,oy,sc);
    } else if(firca==='neon'){
      cx.strokeStyle=renk; cx.shadowColor=renk; cx.shadowBlur=kal*2.4*sc; cx.lineWidth=kal*0.85*sc; cx.globalAlpha=0.95;
      _fircaPoly(cx,nk,ox,oy,sc); _fircaPoly(cx,nk,ox,oy,sc);
    } else if(firca==='kaligrafi'){
      var ang=-0.7853981, hw=kal*1.25, dxs=Math.cos(ang)*hw*sc, dys=Math.sin(ang)*hw*sc; cx.fillStyle=renk;
      if(nk.length===1){ var p0=nk[0]; cx.beginPath(); cx.arc((p0.x-ox)*sc,(p0.y-oy)*sc,hw*0.5*sc,0,6.2832); cx.fill(); }
      for(var k=1;k<nk.length;k++){ var ax=(nk[k-1].x-ox)*sc, ay=(nk[k-1].y-oy)*sc, bx2=(nk[k].x-ox)*sc, by2=(nk[k].y-oy)*sc;
        cx.beginPath(); cx.moveTo(ax-dxs,ay-dys); cx.lineTo(ax+dxs,ay+dys); cx.lineTo(bx2+dxs,by2+dys); cx.lineTo(bx2-dxs,by2-dys); cx.closePath(); cx.fill(); }
    } else if(firca==='firca'){
      cx.strokeStyle=renk; cx.fillStyle=renk;
      if(nk.length===1){ var f0=nk[0]; cx.beginPath(); cx.arc((f0.x-ox)*sc,(f0.y-oy)*sc,kal*0.5*sc,0,6.2832); cx.fill(); }
      for(var m=1;m<nk.length;m++){ var ddx=nk[m].x-nk[m-1].x, ddy=nk[m].y-nk[m-1].y, dd=Math.sqrt(ddx*ddx+ddy*ddy), w=Math.max(kal*0.35, kal*(1-Math.min(0.7,dd/40)));
        cx.beginPath(); cx.lineWidth=w*sc; cx.moveTo((nk[m-1].x-ox)*sc,(nk[m-1].y-oy)*sc); cx.lineTo((nk[m].x-ox)*sc,(nk[m].y-oy)*sc); cx.stroke(); }
    } else {
      cx.strokeStyle=renk; cx.fillStyle=renk; cx.lineWidth=kal*sc;
      if(nk.length===1){ var n0=nk[0]; cx.beginPath(); cx.arc((n0.x-ox)*sc,(n0.y-oy)*sc,kal*0.5*sc,0,6.2832); cx.fill(); }
      else _fircaPoly(cx,nk,ox,oy,sc);
    }
    cx.restore();
  }
  window._fircaCiz=_fircaCiz;
  // [ŞEKİL TANIMA — Faz 1-2-3] Serbest kalem izini (nk) analiz eder; benziyorsa temiz şekil döndürür, değilse null.
  // KAPALI iz: dikdörtgen/kare (4 köşe+kenar bandı) | elips/çember (köşesiz+t≈1+tam tur). AÇIK iz: ok (gövde düz + uçta
  // başlık-kuyruğu -> {t:'ok'}) | düz çizgi (tüm iz düz -> {t:'ok', basliksiz:true}). SAF fonksiyon: renk/kal + undo ÇAĞRI (pu).
  window.xSekilTani = function(nk){
    try{
      if(!nk || nk.length<8) return null;
      var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9, i;
      for(i=0;i<nk.length;i++){ var p=nk[i]; if(p.x<minX)minX=p.x; if(p.x>maxX)maxX=p.x; if(p.y<minY)minY=p.y; if(p.y>maxY)maxY=p.y; }
      var w=maxX-minX, h=maxY-minY;
      var s=nk[0], e=nk[nk.length-1], _cap=(w+h)/2;
      var _kapali = _cap>0 && Math.hypot(e.x-s.x, e.y-s.y) <= 0.35*_cap;   // başlangıç≈bitiş -> kapalı şekil
      function _perpMax(a0,a1,fromI,toI){ var dx=a1.x-a0.x, dy=a1.y-a0.y, len=Math.hypot(dx,dy)||1, mx=0,k; for(k=fromI;k<=toI;k++){ var pd=Math.abs((nk[k].x-a0.x)*dy-(nk[k].y-a0.y)*dx)/len; if(pd>mx)mx=pd; } return mx; }   // a0-a1 doğrusuna max dik sapma
      if(!_kapali){
        // --- AÇIK İZ: DÜZ ÇİZGİ / OK (Faz 3) ---
        var _uzun=Math.hypot(e.x-s.x, e.y-s.y);
        if(_uzun<30) return null;                     // çok kısa
        var _L=0; for(i=1;i<nk.length;i++) _L+=Math.hypot(nk[i].x-nk[i-1].x, nk[i].y-nk[i-1].y);   // yol uzunluğu
        var _ti=0,_tmax=0; for(i=0;i<nk.length;i++){ var _dd=Math.hypot(nk[i].x-s.x, nk[i].y-s.y); if(_dd>_tmax){_tmax=_dd;_ti=i;} }   // başlangıçtan EN UZAK = ok ucu adayı
        var _T=nk[_ti], _kuyruk=nk.length-1-_ti, _kMax=0; for(i=_ti;i<nk.length;i++){ var _kd=Math.hypot(nk[i].x-_T.x, nk[i].y-_T.y); if(_kd>_kMax)_kMax=_kd; }   // uçtan sonraki kuyruk (ok başlığı barbs)
        // OK: gövde (s..uç) DÜZ + uçtan sonra anlamlı geri-dönen kuyruk (başlık) + aşırı kıvrılma yok
        if(_perpMax(s,_T,0,_ti)/(_tmax||1) < 0.12 && _kuyruk>=2 && _kMax>0.12*_tmax && _kMax<0.55*_tmax && _L<2.4*_tmax && _tmax>=35){
          return {t:'ok', x1:s.x, y1:s.y, x2:_T.x, y2:_T.y};
        }
        // DÜZ ÇİZGİ: tüm iz s-e doğrusuna yakın + yol ~ düz mesafe (kıvrılmıyor)
        if(_perpMax(s,e,0,nk.length-1)/_uzun < 0.08 && _L < 1.3*_uzun){
          return {t:'ok', x1:s.x, y1:s.y, x2:e.x, y2:e.y, basliksiz:true};
        }
        return null;
      }
      // --- KAPALI İZ: DİKDÖRTGEN/KARE + ELİPS/ÇEMBER ---
      if(w<18 || h<18) return null;                 // çok küçük
      if(w/h>6 || h/w>6) return null;               // çok ince kapalı -> belirsiz, eler
      var tol=Math.max(8, Math.min(w,h)*0.12);      // kenar bandı toleransı
      var kt=Math.max(10, Math.min(w,h)*0.18);      // köşe toleransı (daireyi eler: dairenin köşeye en yakını ~0.41r)
      var bandaYakin=0, kUst=0,kAlt=0,kSol=0,kSag=0;
      for(i=0;i<nk.length;i++){ var q=nk[i];
        var dUst=Math.abs(q.y-minY), dAlt=Math.abs(q.y-maxY), dSol=Math.abs(q.x-minX), dSag=Math.abs(q.x-maxX);
        if(Math.min(dUst,dAlt,dSol,dSag)<=tol){ bandaYakin++; if(dUst<=tol)kUst++; if(dAlt<=tol)kAlt++; if(dSol<=tol)kSol++; if(dSag<=tol)kSag++; }
      }
      function koseVar(cx0,cy0){ for(var k=0;k<nk.length;k++){ if(Math.hypot(nk[k].x-cx0,nk[k].y-cy0)<=kt) return true; } return false; }
      var dortKose = koseVar(minX,minY)&&koseVar(maxX,minY)&&koseVar(minX,maxY)&&koseVar(maxX,maxY);
      // --- DİKDÖRTGEN/KARE: noktalar kenar bandında (≥%78) + 4 kenar ziyareti + 4 köşe ---
      if(bandaYakin/nk.length>=0.78 && kUst>=2 && kAlt>=2 && kSol>=2 && kSag>=2 && dortKose){
        if(Math.abs(w-h) < 0.12*Math.max(w,h)){ var cx=minX+w/2, cy=minY+h/2, sq=(w+h)/2; return {t:'dikdortgen', x:cx-sq/2, y:cy-sq/2, w:sq, h:sq}; }   // kare -> tam kareye
        return {t:'dikdortgen', x:minX, y:minY, w:w, h:h};
      }
      // --- ELİPS/ÇEMBER (Faz2): KÖŞE YOK + noktalar elips sınırına oturur (t=norm.yarıçap ≈1, düşük sapma) + TAM TUR (≥7/8 sektör) ---
      var ecx=minX+w/2, ecy=minY+h/2, ea=w/2, eb=h/2;
      if(ea>0 && eb>0 && !dortKose){
        var eIyi=0, eTop=0, eSek={};
        for(i=0;i<nk.length;i++){ var pp=nk[i]; var ex=(pp.x-ecx)/ea, ey=(pp.y-ecy)/eb, et=Math.sqrt(ex*ex+ey*ey);
          eTop+=et; if(Math.abs(et-1)<=0.28) eIyi++;
          eSek[Math.floor((Math.atan2(pp.y-ecy, pp.x-ecx)+Math.PI)/0.7853981)]=1;   // 8 sektör (π/4): tam tur mu, yoksa yay mı
        }
        var eMean=eTop/nk.length, eSekS=0; for(var _sk in eSek) eSekS++;
        if(eIyi/nk.length>=0.80 && eMean>0.78 && eMean<1.22 && eSekS>=7){
          if(Math.abs(w-h) < 0.12*Math.max(w,h)){ var sq2=(w+h)/2; return {t:'elips', x:ecx-sq2/2, y:ecy-sq2/2, w:sq2, h:sq2}; }   // çember -> tam yuvarlak
          return {t:'elips', x:minX, y:minY, w:w, h:h};
        }
      }
      return null;
    }catch(_){ return null; }
  };
  window.xCkExportPrim = function(objs, cbW, cbH, noMargin, ekranKoyu){   // ekranKoyu=true (koyu tema önizleme): TÜM renkleri (prim + kalem) _renkAc gibi aç -> koyu A4 zeminde görünür (çıktıda/açık temada false)
    objs=objs||[]; cbW=cbW||1240; cbH=cbH||1754;
    var m=noMargin?{mx:0,my:0}:_ckMargin(cbW,cbH), cw=Math.max(1,cbW-2*m.mx), ch=Math.max(1,cbH-2*m.my);   // [SINIRSIZ] noMargin -> tam tuvale normalize (çok-sayfa dilimleme için)
    function FX(x){ return (x-m.mx)/cw; } function FY(y){ return (y-m.my)/ch; }
    // [ÖNİZLEME KOYU TEMA] _gr: ekranKoyu iken koyu renkleri açar (_gostRenk/_renkAc ile tutarlı; kalem dahil HER renk buradan geçer).
    function _koyuMu(c){ try{ var h=(''+c).replace('#',''); if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; var n=parseInt(h,16); return (0.299*((n>>16)&255)+0.587*((n>>8)&255)+0.114*(n&255))<70; }catch(_){ return false; } }
    function _renkAcH(c){ try{ var h=(''+c).replace('#',''); if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; var n=parseInt(h,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255; r=Math.round(r+(255-r)*0.82); g=Math.round(g+(255-g)*0.82); b=Math.round(b+(255-b)*0.82); function p2(v){ v=v.toString(16); return v.length<2?'0'+v:v; } return '#'+p2(r)+p2(g)+p2(b); }catch(_){ return '#e7e9ea'; } }
    function _gr(c){ return (ekranKoyu && c && _koyuMu(c)) ? _renkAcH(c) : c; }
    function HX(c){ c=_gr(c); var h=(''+(c||'#000000')).replace('#',''); if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; return /^[0-9a-fA-F]{6}$/.test(h)?h.toUpperCase():'000000'; }
    var prims=[], kalemler=[], _mc=null;
    for(var i=0;i<objs.length;i++){ var o=objs[i]; if(!o) continue;
      if(o.t==='dikdortgen'){ prims.push({t:'rect', x:FX(Math.min(o.x,o.x+o.w)), y:FY(Math.min(o.y,o.y+o.h)), w:Math.abs(o.w)/cw, h:Math.abs(o.h)/ch, renk:HX(o.renk), kal:o.kal/cw, stil:(o.stil||'duz'), dolgu:(o.dolgu?HX(o.dolgu):null), dolguA:(o.dolguA==null?1:o.dolguA), aci:(o.aci||0)}); }
      else if(o.t==='elips'){ prims.push({t:'ellipse', x:FX(Math.min(o.x,o.x+o.w)), y:FY(Math.min(o.y,o.y+o.h)), w:Math.abs(o.w)/cw, h:Math.abs(o.h)/ch, renk:HX(o.renk), kal:o.kal/cw, stil:(o.stil||'duz'), dolgu:(o.dolgu?HX(o.dolgu):null), dolguA:(o.dolguA==null?1:o.dolguA), aci:(o.aci||0)}); }
      else if(o.t==='ok'){ prims.push({t:'line', x1:FX(o.x1), y1:FY(o.y1), x2:FX(o.x2), y2:FY(o.y2), renk:HX(o.renk), kal:o.kal/cw, ok:!o.basliksiz, stil:(o.stil||'duz')}); }   // [ÇİZGİ] basliksiz -> ok:false (düz çizgi, Word/PDF başlıksız)
      else if(o.t==='yazi'){ if(!_mc){ try{ _mc=document.createElement('canvas').getContext('2d'); }catch(_){} } var tw=0; try{ _mc.font=(o.kalin?'bold ':'')+o.boyut+'px '+(o.font||'Arial'); tw=_mc.measureText(o.metin||' ').width; }catch(_){ tw=(o.metin||'').length*o.boyut*0.55; }
        prims.push({t:'text', x:FX(o.x-o.boyut*0.14), y:FY(o.y-o.boyut*0.1), w:(tw+o.boyut*0.3)/cw, h:(o.boyut*1.42)/ch, boyut:o.boyut/cw, renk:HX(o.renk), metin:o.metin||'', font:(o.font||'Arial'), kalin:!!o.kalin, arka:(typeof o.arka==='number'?o.arka:(o.arka?2:0)), aci:(o.aci||0)}); }
      else if(o.t==='gorsel'){ prims.push({t:'image', x:FX(o.x), y:FY(o.y), w:o.w/cw, h:o.h/ch, b64:o.b64, mime:o.mime||'image/png', aci:(o.aci||0)}); }
      else if(o.t==='kalem'){ var _ko=o; if(o.aci){ var _xs=o.nk.map(function(q){return q.x;}), _ys=o.nk.map(function(q){return q.y;}); var _kcx=(Math.min.apply(null,_xs)+Math.max.apply(null,_xs))/2, _kcy=(Math.min.apply(null,_ys)+Math.max.apply(null,_ys))/2; var _ka=o.aci*Math.PI/180, _kco=Math.cos(_ka), _ksi=Math.sin(_ka); _ko=JSON.parse(JSON.stringify(o)); _ko.nk=o.nk.map(function(q){ var dx=q.x-_kcx, dy=q.y-_kcy; return {x:_kcx+dx*_kco-dy*_ksi, y:_kcy+dx*_ksi+dy*_kco}; }); }   // [DÖNDÜR] kalem serbest açısını noktalara göm (raster döner)
        kalemler.push(_ko); }
      if((o.t==='dikdortgen'||o.t==='elips') && o.ic && (''+o.ic).trim()){   // [ŞEKİL METNİ] iç metni satırlara böl -> her satır bir text prim (Word/PDF yazı yolu birebir kullanır)
        if(!_mc){ try{ _mc=document.createElement('canvas').getContext('2d'); }catch(_){} }
        var _sk={x:Math.min(o.x,o.x+o.w), y:Math.min(o.y,o.y+o.h), w:Math.abs(o.w), h:Math.abs(o.h)};
        var _sp=Math.max(6,(o.kal||3)*1.5), _siw=_sk.w-2*_sp, _sih=_sk.h-2*_sp;
        if(_mc && _siw>8 && _sih>8){
          var _sfs=(o.icBoyut||Math.max(16,Math.round(cbW/42)));
          try{ _mc.font=(o.icKalin?'bold ':'')+_sfs+'px '+(o.icFont||'Arial'); }catch(_){}
          var _slines=_ckWrap(_mc, o.ic, _siw), _slh=_sfs*1.28, _stot=_slines.length*_slh;
          var _ssy=_sk.y+_sp+Math.max(0,(_sih-_stot)/2), _scx=_sk.x+_sk.w/2, _sicR=HX(o.icRenk||'#111827');
          var _scc={x:_sk.x+_sk.w/2, y:_sk.y+_sk.h/2}, _sa=(o.aci||0)*Math.PI/180, _sco=Math.cos(_sa), _ssi=Math.sin(_sa);
          for(var _sli=0;_sli<_slines.length;_sli++){ var _sln=_slines[_sli]; if(_sln==null) continue; var _slw=0; try{ _slw=_mc.measureText(_sln).width; }catch(_){ _slw=(''+_sln).length*_sfs*0.55; }
            var _slx=_scx-_slw/2, _sly=_ssy+_sli*_slh;
            if(o.aci){ var _mcx=_slx+_slw/2, _mcy=_sly+_sfs*0.5, _rdx=_mcx-_scc.x, _rdy=_mcy-_scc.y; _slx=(_scc.x+_rdx*_sco-_rdy*_ssi)-_slw/2; _sly=(_scc.y+_rdx*_ssi+_rdy*_sco)-_sfs*0.5; }
            prims.push({t:'text', x:FX(_slx-_sfs*0.14), y:FY(_sly-_sfs*0.1), w:(_slw+_sfs*0.3)/cw, h:(_sfs*1.42)/ch, boyut:_sfs/cw, renk:_sicR, metin:(''+_sln), font:(o.icFont||'Arial'), kalin:!!o.icKalin, arka:0, aci:(o.aci||0)});
          }
        }
      }
    }
    var penImg=null, penBox=null;
    if(kalemler.length){
      var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
      kalemler.forEach(function(k){ (k.nk||[]).forEach(function(p){ if(p.x<mnx)mnx=p.x; if(p.x>mxx)mxx=p.x; if(p.y<mny)mny=p.y; if(p.y>mxy)mxy=p.y; }); });
      if(mxx>mnx){ var pd=14;   // [FIRÇA] pay = fırçanın taşma yarıçapına göre (sprey/neon/fosforlu geniş) -> raster KIRPILMASIN
        kalemler.forEach(function(k){ var f=k.firca, mul=(f==='sprey'||f==='neon')?2.9:(f==='fosforlu'?1.7:1.5), e=(k.kal||3)*mul+8; if(e>pd)pd=e; });
        mnx-=pd; mny-=pd; mxx+=pd; mxy+=pd;
        var pw=Math.max(1,Math.round(mxx-mnx)), ph=Math.max(1,Math.round(mxy-mny));
        try{ var c=document.createElement('canvas'); c.width=pw; c.height=ph; var x=c.getContext('2d'); x.lineCap='round'; x.lineJoin='round';
          kalemler.forEach(function(k){ window._fircaCiz(x, k.nk||[], k.firca, _gr(k.renk), k.kal, k.seed, 1, mnx, mny); });   // [FIRÇA] çıktı rasteri (sc=1, offset=mnx/mny); [ÖNİZLEME KOYU TEMA] _gr ile koyu->açık
          var du=c.toDataURL('image/png'); penImg=du.slice(du.indexOf(',')+1);
          penBox={x:FX(mnx), y:FY(mny), w:(mxx-mnx)/cw, h:(mxy-mny)/ch};
        }catch(_){}
      }
    }
    return { prims:prims, cw:cw, ch:ch, aspect:cw/ch, penImg:penImg, penBox:penBox };
  };
  // [SINIRSIZ ÇOK-SAYFA] Çok-sayfa dikey çizimi (ckSayfa>1) her A4 bandı AYRI raster görüntü olarak döndür
  // (kullanıcı onayı: çok-sayfa = raster dilim; tek-sayfa vektör kalır). Tüm tuvali (cbW × pages*cbH) TEK rasterde
  // üretir (xCkRenderRot90 noTwist + noMargin prim = tam tuval), sonra pages EŞİT banda böler (her biri A4 oranı).
  // -> Promise<[b64,...]> (pages adet, üstten alta). Yatay çizim bu yoldan GEÇMEZ (yatay tek A4 kalır).
  window.xCkRenderPages = function(objs, cbW, cbH, pages, ekranKoyu){   // ekranKoyu=true (koyu tema önizleme): koyu renkleri AÇ (koyu A4 zeminde görünür); çıktıda/açık temada false (çıktı renkleri)
    return new Promise(function(resolve){
      try{
        pages=Math.max(1, pages|0); cbW=cbW||1240; cbH=cbH||1754;
        if(pages<=1 || !window.xCkExportPrim || !window.xCkRenderRot90){ resolve(null); return; }
        var er=window.xCkExportPrim(objs||[], cbW, pages*cbH, true, ekranKoyu);   // noMargin + ekranKoyu (TÜM renkler + kalem raster xCkExportPrim'de açılır) -> koyu A4 zeminde görünür
        if(!er){ resolve(null); return; }
        window.xCkRenderRot90(er, 1400, true).then(function(b64){      // noTwist -> döndürme yok; tam uzun raster
          if(!b64){ resolve(null); return; }
          var img=new Image();
          img.onload=function(){ try{
            var W=img.naturalWidth||1400, Hp=Math.max(1, Math.round((img.naturalHeight||1)/pages)), out=[];
            for(var p=0;p<pages;p++){
              var cc=document.createElement('canvas'); cc.width=W; cc.height=Hp; var xx=cc.getContext('2d');
              xx.drawImage(img, 0, p*Hp, W, Hp, 0, 0, W, Hp);   // p. bandı kes
              var du=cc.toDataURL('image/png'); out.push(du.slice(du.indexOf(',')+1));
            }
            resolve(out);
          }catch(_){ resolve(null); } };
          img.onerror=function(){ resolve(null); };
          img.src='data:image/png;base64,'+b64;
        }).catch(function(){ resolve(null); });
      }catch(e){ resolve(null); }
    });
  };
  // [ÇİZİM YATAY] Export sonucunu (er) 90° SAAT YÖNÜ döndür: yatay A4 içeriği dikey sayfaya BOZULMASIZ oturur
  // (A4 yatay 90° = A4 dikey, oran birebir). Kesirsel koordinat dönüşümü: (u,v) -> (1-v, u).
  //   • Dikdörtgen/elips/çizgi/ok: koordinat dönüşür, eksen-hizalı kalır (rot GEREKMEZ). Kalınlık oranı *asp.
  //   • Metin/görsel/kalem: ORİJİNAL koordinat korunur + rot bayrağı -> Word DrawingML rot="5400000" (90°) +
  //     MERKEZ konumlama (_ckWordGrupXml halleder; metin glyph'i yana döner = yatay düzlemin doğal sonucu).
  //   • aspect PORTRE olur (1/asp); kutu boyutlaması da buna göre (çağıran taraf ar'ı ters alır).
  window.xCkRotateEr90 = function(er){
    if(!er || !er.prims) return er;
    var asp = er.aspect || 1.4;   // yatay (>1)
    var out = { prims:[], cw:er.ch, ch:er.cw, aspect:(asp?1/asp:0.714), penImg:er.penImg, penBox:null, penRot:false, yatayRot:true };
    for(var i=0;i<er.prims.length;i++){ var p=er.prims[i];
      if(p.t==='rect' || p.t==='ellipse'){ out.prims.push({ t:p.t, x:1-(p.y+p.h), y:p.x, w:p.h, h:p.w, renk:p.renk, kal:(p.kal||0)*asp, stil:p.stil, dolgu:p.dolgu, dolguA:p.dolguA, aci:(p.aci||0) }); }   // [DÖNDÜR] serbest aci korunur (frame koordinat-swap üstüne renderer rot=aci ekler)
      else if(p.t==='line'){ out.prims.push({ t:'line', x1:1-p.y1, y1:p.x1, x2:1-p.y2, y2:p.x2, renk:p.renk, kal:(p.kal||0)*asp, ok:p.ok, stil:p.stil }); }
      else if(p.t==='text'){ var q=JSON.parse(JSON.stringify(p)); q.rot=true; out.prims.push(q); }   // orijinal koordinat + rot (Word merkez+90°)
      else if(p.t==='image'){ var q2=JSON.parse(JSON.stringify(p)); q2.rot=true; out.prims.push(q2); }
      else out.prims.push(p);
    }
    if(er.penImg && er.penBox){ out.penBox={ x:er.penBox.x, y:er.penBox.y, w:er.penBox.w, h:er.penBox.h }; out.penRot=true; }
    return out;
  };
  function _ckUid(){ try{ if(typeof generateUUID==='function') return 'ck-'+generateUUID(); }catch(_){} return 'ck-'+Date.now()+'-'+Math.floor(Math.random()*1e6); }
  XE._cizimKagidiEkle = async function(afterUid, explicitIdx){
    if(!_gorselDuzenleAcikMi()) return;
    // KALICILIK: çizim kağıdı MODERN manuel öğe (xmanual:// link) olmalı -> overlay'e yazılır (_ovSet), snapshot'ta yaşar.
    // Eski (link='') yol overlay DIŞI (persist etmez). Birleşme kapalıysa desteklenmez.
    if(!unifyOn()){ try{ if(window.showToast) showToast('Not kağıdı için havuz birleşmesi açık olmalı.','warning'); }catch(_){} return; }
    try{ XE._pushUndo(); }catch(_){}
    var cbW=1240, cbH=1754, uid=yeniManId(), link='xmanual://'+uid;
    var B=XE.belge.birimler||[], afterIndex=null;
    if(typeof explicitIdx==='number' && explicitIdx>=0){ afterIndex=explicitIdx; }   // [PAGER] doğrudan havuz konumu (addBefore = güncelin önü)
    else if(afterUid===''){ afterIndex=0; }
    else if(afterUid){ for(var i=0;i<B.length;i++){ if(B[i].item && B[i].item.uid===afterUid && B[i].item.index!=null){ afterIndex=B[i].item.index; break; } } }
    var _mm=_ckMargin(cbW,cbH), _bw=cbW-2*_mm.mx, _bh=cbH-2*_mm.my;   // boş b64 = kaydedilenle AYNI (içerik alanı, ŞEFFAF)
    var cizParca={ tur:'gorsel', b64:_ckBosSeffaf(_bw,_bh), mime:'image/png', cizimKagidi:true, cizimObjeleri:[], cizgili:false, kareli:false, cbW:cbW, cbH:cbH, ckSayfa:1 };
    try{ ovStore().byLink[ovKey(link)] = { parcalar:[cizParca], h2:'', grup:null }; }catch(_){}
    var body={ title:'', link:link, local:true }; if(afterIndex!=null) body.after_index=afterIndex;
    XE._dirty=true;
    try{ await fetch('/api/manual/add', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}); }catch(_){}
    try{ await XE.ac({}); }catch(_){}   // havuzdan + overlay'den yeniden kur -> çizim parçası belge'ye girer
    // ÇİZİM EDİTÖRÜNÜ OTOMATİK AÇMA (kullanıcı kararı): çizim kartı editörde belirsin, kullanıcı "Düzenle" ile açar.
    // Sadece yeni eklenen çizim kartına kaydır (link ile bul -> eklendiği görünsün).
    setTimeout(function(){ try{ var B2=XE.belge.birimler||[]; for(var j=0;j<B2.length;j++){ if(B2[j].item && B2[j].item.link===link){ var _kart=document.querySelector('#editor-root .ed-card[data-i="'+j+'"]'); if(_kart) _kart.scrollIntoView({block:'center', behavior:'smooth'}); break; } } }catch(_){} }, 80);
    return link;   // [PAGER] yeni çizim linkini döndür (EkleVeAc kullanır)
  };
  XE._cizimKagidiEkleVeAc = async function(afterUid, explicitIdx){   // [ÇİZİM PAGER] yeni çizim kağıdı ekle + AÇ (son sayfada sağ "+" / ilk sayfada sol "+")
    var _newLink=null; try{ _newLink=await XE._cizimKagidiEkle(afterUid||'', explicitIdx); }catch(_){}
    if(!_newLink) return;
    try{ var LL=XE._ckListe(); for(var i=0;i<LL.length;i++){ if(LL[i].link===_newLink){ XE._cizimKagidiAc(LL[i].bi, LL[i].pp); return; } } }catch(_){}
  };
  XE._ckListe = function(){   // [ÇİZİM PAGER] rapordaki TÜM çizim kağıtları, sırayla: [{bi,pp,link}]
    var B=XE.belge.birimler||[], L=[];
    for(var i=0;i<B.length;i++){ var it=B[i].item; if(it && it.parcalar){ for(var j=0;j<it.parcalar.length;j++){ if(it.parcalar[j] && it.parcalar[j].cizimKagidi){ L.push({bi:i, pp:j, link:it.link||null}); break; } } } }
    return L;
  };
  XE._cizimKagidiAc = function(bi, pp){
    if(!_gorselDuzenleAcikMi()) return;
    var b=(XE.belge.birimler||[])[bi]; if(!b||!b.item) return;
    var parca=(b.item.parcalar||[])[pp]; if(!parca || !parca.cizimKagidi) return;
    try{ window.__xCkCur={ link:(b.item.link||null), pp:pp, tur:'cizim' }; }catch(_){}   // [F5 GERİ-YÜKLE] açık çizim editörünün parçası (pagehide snapshot için)
    try{ window.__xSonDuzenlenenBi=bi; }catch(_){}   // [PAYLAŞ "BU SAYFA"] son düzenlenen birim
    var cbW=parca.cbW||1240, cbH=parca.cbH||1754;
    var _link=b.item.link||null, _uid=b.item.uid||((_link&&_link.indexOf('xmanual://')===0)?_link.slice(10):null);   // [PAGER] stabil kimlik (uid yoksa linkten)
    var _L=XE._ogeListe(), _idx=0; for(var _k=0;_k<_L.length;_k++){ if(_link?_L[_k].link===_link:(_L[_k].bi===bi&&_L[_k].pp===pp)){ _idx=_k; break; } }   // [BİRLEŞİK] konum = TÜM öğeler arasında (bölüm+çizim ayrımsız)
    function _ckGit(tur){   // [PAGER] commit+kapat SONRASI: hedef ÇİZİM'i aç / yeni ekle. (Bölüm hedefi _ckGecis'te ele alınır -> buraya düşmez.)
      var LL=XE._ogeListe(), ci=0; for(var _m=0;_m<LL.length;_m++){ if(_link?LL[_m].link===_link:(LL[_m].bi===bi&&LL[_m].pp===pp)){ ci=_m; break; } }
      if(tur==='prev' && ci>0){ var t=LL[ci-1]; if(t.cizim) XE._cizimKagidiAc(t.bi, t.pp); }
      else if(tur==='next' && ci<LL.length-1){ var t2=LL[ci+1]; if(t2.cizim) XE._cizimKagidiAc(t2.bi, t2.pp); }
      else if(tur==='add'){ try{ XE._cizimKagidiEkleVeAc(_uid); }catch(_){} }
      else if(tur==='addBefore'){   // [PAGER] ilk öğede sol "+": güncel çizimin HEMEN ÖNÜNE yeni çizim kağıdı ekle+aç
        var Bn=XE.belge.birimler||[], cb=(LL[ci]?LL[ci].bi:bi), cit=(Bn[cb]&&Bn[cb].item)||null;
        var _ai=(cit && cit.index!=null)?Math.max(0, cit.index-1):0;   // index 1-tabanlı ham havuz pozisyonu -> -1 = güncelin önü (0 = en baş)
        try{ XE._cizimKagidiEkleVeAc('', _ai); }catch(_){}
      }
    }
    function _ckHedef(tur){   // [BİRLEŞİK] prev/next hedefinin türü (bölüm/çizim/yok) -> _ckGecis buna göre dağıtır (bölüm: kapat+odak; çizim: örtüşme)
      var LL=XE._ogeListe(), ci=0; for(var _hh=0;_hh<LL.length;_hh++){ if(_link?LL[_hh].link===_link:(LL[_hh].bi===bi&&LL[_hh].pp===pp)){ ci=_hh; break; } }
      var ni=ci+(tur==='next'?1:-1); if(ni<0||ni>=LL.length) return {tip:'yok'};
      var t=LL[ni]; return { tip:(t.cizim?'cizim':'bolum'), bi:t.bi, pp:t.pp };
    }
    function _ckSil(){   // [BİRLEŞİK SİL] çizim öğesini SİL + UNIFIED komşuyu aç: komşu ÇİZİM -> _cizimKagidiAc; komşu BÖLÜM -> _tamEkranAc (örtüşme); komşu YOK -> kapat (ana editör). XE._sil = kart "× Sil" ile aynı yol.
      // [FIX] eskiden komşuyu YALNIZ _ckListe (çizim-only) ile buluyordu -> son çizim silinince komşu BÖLÜM varsa bulamayıp ANA EDİTÖRE atıyordu. Artık _ogeListe (bölüm+çizim birleşik).
      var UL=XE._ogeListe(), uci=-1; for(var _u=0;_u<UL.length;_u++){ if(_link?UL[_u].link===_link:(UL[_u].bi===bi&&UL[_u].pp===pp)){ uci=_u; break; } }
      var _nb=(uci>=0) ? ((uci<UL.length-1)?UL[uci+1]:(uci>0?UL[uci-1]:null)) : null;   // SİLMEDEN ÖNCE hedef: sonraki öğe, yoksa (son ise) önceki
      var _nbLink=_nb?_nb.link:null;
      var Bn=XE.belge.birimler||[], _cb=-1; for(var _p2=0;_p2<Bn.length;_p2++){ if(Bn[_p2].item && (_link?Bn[_p2].item.link===_link:_p2===bi)){ _cb=_p2; break; } }
      function _eskiKapat(){ try{ var _p=XE._ckEski; if(_p){ XE._ckEski=null; try{ clearTimeout(_p.t); }catch(_){} try{ _p.kapat(); }catch(_){} } }catch(_){} }   // bekleyen eski (örtüşen) overlay'i kaldır
      if(_cb<0){ _eskiKapat(); return; }
      (async function(){ try{ await XE._sil(_cb); }catch(_){}
        var _t=null;
        if(_nbLink){ try{ var UL2=XE._ogeListe(); for(var q=0;q<UL2.length;q++){ if(UL2[q].link===_nbLink){ _t=UL2[q]; break; } } }catch(_){} }
        if(_t && _t.cizim){ try{ XE._cizimKagidiAc(_t.bi, _t.pp); return; }catch(_){} }   // komşu ÇİZİM -> çizim editörü
        else if(_t){ try{ XE._tamEkranAc(_t.bi); requestAnimationFrame(function(){ requestAnimationFrame(_eskiKapat); }); return; }catch(_){} }   // komşu BÖLÜM -> tam-ekran; stash overlay çift-rAF sonra kapanır = örtüşme (göz kırpma yok)
        _eskiKapat();   // komşu yok -> ana editör
      })();
    }
    var im=new Image();
    im.onload=function(){ try{ _gdKur(bi, pp, im, 'image/png', {
      cizim:true, pdfSayfa:!!parca.pdfSayfa, pdfKaynakKey:parca.pdfKaynakKey||null, pdfSayfaNo:parca.pdfSayfaNo||null, cizgili:!!parca.cizgili, kareli:!!parca.kareli, yatay:!!parca.yatay, objs:(parca.cizimObjeleri||[]), cbW:cbW, cbH:cbH, ckSayfa:(parca.ckSayfa|0)||1,
      ckPager:true, ckIdx:_idx, ckLen:_L.length, ckGit:_ckGit, ckSil:_ckSil, ckHedef:_ckHedef,
      onKaydet:function(b64, objs2, cizgili2, yatay2, cbW2, cbH2, auto, kareli2, ckSayfa2){ if(!auto){ try{ XE._pushUndo(); }catch(_){} }   // [OTO-KAYIT] auto -> rapor undo yığınını KİRLETME; kareli2=8. param; [SINIRSIZ] ckSayfa2=9. param (içerik A4 sayfa sayısı)
        // Rebuild olmuş olabilir -> çizim parçasını link ile YENİDEN BUL (bayat referans kullanma).
        var _link=(b&&b.item&&b.item.link)||null, Bn=XE.belge.birimler||[], tgt=null, _bi2=bi;
        for(var _i=0;_i<Bn.length;_i++){ var _it=Bn[_i].item; if(_it && (_link?_it.link===_link:_i===bi) && _it.parcalar){ for(var _j=0;_j<_it.parcalar.length;_j++){ if(_it.parcalar[_j].cizimKagidi){ tgt=_it.parcalar[_j]; _bi2=_i; break; } } if(tgt) break; } }
        if(!tgt) tgt=parca;
        tgt.b64=b64; tgt.mime='image/png'; tgt.cizimObjeleri=objs2; tgt.cizgili=cizgili2; tgt.kareli=!!kareli2;
        tgt.yatay=!!yatay2; if(cbW2) tgt.cbW=cbW2; if(cbH2) tgt.cbH=cbH2; tgt.ckSayfa=Math.max(1,(ckSayfa2|0)||1);   // [YATAY] yönelim + yeni boyut sakla; [SINIRSIZ] ckSayfa (içerik A4 sayfa sayısı) sakla
        XE._dirty=true; try{ XE._ovSet(_bi2); }catch(_){}   // xmanual:// öğe -> overlay'e yazılır (snapshot'ta yaşar) + __xPoolDirty -> rapor oto-kaydı (IndexedDB)
        if(!auto){ try{ XE._ciz(); }catch(_){} }   // [OTO-KAYIT] auto -> rapor editörünü YENİDEN ÇİZME (overlay arkasında gizli; kapanışta/poll'de tazelenir) -> her tuşta re-render yok
        try{ if(window.xOtoKayitPlanla) window.xOtoKayitPlanla(); }catch(_){} }   // [OTO-KAYIT] IndexedDB kaydını planla (çizim değişikliği de aktif rapora yazılsın; sayfa yenileme/kapatmada kaybolmasın)
    }); }catch(e){ try{ if(window.showToast) showToast('Not kağıdı açılamadı.','error'); }catch(_){} }
      try{ var _pe=XE._ckEski; if(_pe){ XE._ckEski=null; try{ clearTimeout(_pe.t); }catch(_){} requestAnimationFrame(function(){ requestAnimationFrame(function(){ try{ _pe.kapat(); }catch(_){} }); }); } }catch(_){}   // [PAGER GEÇİŞ ÖRTÜŞME] yeni overlay boyandı -> ESKİ (örtüşen) overlay'i kaldır (çift rAF = yeni ilk kare garanti -> göz kırpma yok)
    };
    im.src=(parca.pdfSayfa && parca.b64) ? ('data:'+(parca.mime||'image/png')+';base64,'+parca.b64) : ('data:image/png;base64,'+_ckBosPng(cbW,cbH,false));   // [PDF MOTORU] PDF sayfasinda taban = render edilmis sayfa; yoksa beyaz A4 (cizgi DINAMIK _gdKur ciz)
  };

  // #2: Manuel bloğu sürükleyerek başka konuma taşı (afterUid güncelle).
  var _clDrag=null;
  XE._manuelTasi = function(uid, afterUid){
    var mc=manuelStore(), ent=null; for(var i=0;i<mc.length;i++){ if(mc[i].item.uid===uid){ ent=mc[i]; break; } }
    if(!ent || ent.afterUid===(afterUid||'')){ return; }   // [6] no-op: konum değişmiyorsa atla
    XE._pushUndo();
    ent.afterUid=afterUid||'';
    XE._dirty=true;
    XE._yenidenPlanla();
  };
  // #2: PC'den görsel seç -> base64 (manuel görsel bloğu için). Görsel yalnız panelde/snapshot'ta kalır.
  XE._gorselSec = function(cb){
    var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
    inp.addEventListener('change', function(){ var f=inp.files&&inp.files[0]; if(!f) return;
      var rd=new FileReader(); rd.onload=function(){ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return;
        var mime=(du.slice(5, (du.indexOf(';')>0?du.indexOf(';'):ci)))||'image/png'; try{ cb(du.slice(ci+1), mime); }catch(e){} };
      rd.readAsDataURL(f); });
    inp.click();
  };
  // [BİRLEŞİK] Cihazdan GÖRSEL veya PDF seç: görsel -> cb(b64,mime); PDF -> aynı kırpma akışı (GX_PDF_YAKALA mode=gorsel) -> kırpılan bölge cb'ye. "Cihazdan seç" artık PDF de kabul eder.
  XE._cihazSec = function(cb){
    var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*,application/pdf,.pdf';
    inp.addEventListener('change', function(){ var f=inp.files&&inp.files[0]; if(!f){ try{ inp.remove(); }catch(_){} return; }
      var _isPdf=(f.type==='application/pdf') || /\.pdf$/i.test(f.name||'');
      if(_isPdf){
        if(!window.pdfjsLib){ if(window.showToast) window.showToast('PDF motoru (pdf.js) yüklenmedi. Sayfayı yenileyin.','danger'); try{ inp.remove(); }catch(_){} return; }
        var fr=new FileReader();
        fr.onload=function(){ try{ var u8=new Uint8Array(fr.result), CH=0x8000, s=''; for(var i=0;i<u8.length;i+=CH){ s+=String.fromCharCode.apply(null,u8.subarray(i,i+CH)); } var _b64=btoa(s);
            try{ window.__xPdfSonB64=_b64; window.__xPdfSonAd=(f.name||'yerel.pdf'); window.__xPdfSonPage=1; window.__xPdfSonAltFrac=null; window.__xPdfSonAltPage=null; window.__xPdfSonFTop=null; window.__xPdfSonFLeft=null; }catch(_){}   // [PDF HAFIZA] yeni PDF -> oturum boyunca hatirla
            window.__xPdfGorselCb=cb;   // kırpılan bölge GX_PDF_GORSEL ile cb'ye gelir
            window.postMessage({ type:'GX_PDF_YAKALA', dataB64:_b64, src:(f.name||'yerel.pdf'), mode:'gorsel', basla:1 }, '*');
          }catch(_){ if(window.showToast) window.showToast('PDF okunamadı.','danger'); } try{ inp.remove(); }catch(_){} };
        fr.onerror=function(){ if(window.showToast) window.showToast('PDF okunamadı.','danger'); try{ inp.remove(); }catch(_){} };
        fr.readAsArrayBuffer(f);
      } else {
        var rd=new FileReader(); rd.onload=function(){ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0){ try{ inp.remove(); }catch(_){} return; } var mime=(du.slice(5,(du.indexOf(';')>0?du.indexOf(';'):ci)))||'image/png'; try{ cb(du.slice(ci+1), mime); }catch(_){} try{ inp.remove(); }catch(_){} };
        rd.readAsDataURL(f);
      }
    });
    document.body.appendChild(inp); inp.click();
  };
  // [PDF TEN YAKALA] Cihazdan-gorsel-sec ikizi: PDF dosyasi sec -> PDF overlay (pdf.js render + kirp, mode='gorsel')
  // -> kirpilan goruntu addToPool DEGIL, GX_PDF_GORSEL ile GERI gelir -> cb(b64, mime) (o bolumun gorseli olur).
  XE._pdfGorselSec = function(cb){
    try{
      if(!window.pdfjsLib){ if(window.showToast) window.showToast('PDF motoru (pdf.js) yuklenmedi. Sayfayi yenileyin.','danger'); return; }
      window.__xPdfGorselCb = cb;   // GX_PDF_GORSEL sonucu buna gider
      // [PDF HAFIZA] Oturumda daha once PDF secildiyse dosya SORMADAN dogrudan o PDF'i ac (KALDIGI SAYFADAN);
      // farkli PDF istenirse overlay icindeki "Baska PDF" butonu. Ilk kez -> dosya secici.
      if(window.__xPdfSonB64){
        window.postMessage({ type:'GX_PDF_YAKALA', dataB64: window.__xPdfSonB64, src: (window.__xPdfSonAd||'yerel.pdf'), mode:'gorsel', basla: (window.__xPdfSonPage||1) }, '*');
      } else if(typeof window.pdfDosyadanYakala==='function'){ window.pdfDosyadanYakala('gorsel'); }
      else if(window.showToast){ window.showToast('PDF yakalama kullanilamiyor.','danger'); }
    }catch(e){}
  };
  if(!window.__xPdfGorselDinleyici){ window.__xPdfGorselDinleyici=true;
    window.addEventListener('message', function(ev){
      if(ev.source!==window) return; var d=ev.data; if(!d||d.type!=='GX_PDF_GORSEL'||!d.image) return;
      var cb=window.__xPdfGorselCb; window.__xPdfGorselCb=null; if(typeof cb!=='function') return;
      try{ var du=String(d.image||''); var ci=du.indexOf(','); if(ci<0) return; var _s=du.indexOf(';'); var mime=(du.slice(5,(_s>0?_s:ci)))||'image/png'; cb(du.slice(ci+1), mime); }catch(e){}
    });
  }
  // #2: PANODAN görsel al (kopyalanan görsel) -> base64.
  // GÜVENLİ-OLMAYAN bağlamda (panel LAN IP'de http ile sunulur, localhost/https DEĞİL) navigator.clipboard
  // YOK -> ODAKLI YAPIŞTIRMA PENCERESİ aç: net bir hedef kutusu (contenteditable, otomatik odaklı);
  // kullanıcı "havaya" değil o kutuya Ctrl+V yapar (eski clipboardData API insecure context'te ÇALIŞIR).
  function _panoYapistirBekle(cb){
    var done=false;
    var ov=document.createElement('div'); ov.className='modal active'; ov.style.zIndex='3200';
    ov.innerHTML='<div class="modal-content" style="max-width:460px;">'
      +'<div class="modal-header"><h2 class="x-shead" style="margin:0;"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="1.5"/><circle cx="7.5" cy="8" r="1.3"/><path d="M4 14l4-3.5 3 2.5 3-2 2 2"/></svg>Panodan Görsel</h2><span class="close-btn" data-x="1">&times;</span></div>'
      +'<div class="modal-body">'
        +'<div class="x-pano-hedef" contenteditable="true" spellcheck="false" style="min-height:130px; border:2px dashed #9ab; border-radius:12px; display:flex; align-items:center; justify-content:center; text-align:center; color:#57606a; font-size:14px; padding:16px; outline:none; background:#f7fafd; cursor:text;">Görseli buraya <b style="margin:0 5px;">Ctrl+V</b> (⌘V) ile yapıştırın</div>'
      +'</div>'
      +'<div class="modal-footer" style="gap:10px;"><button type="button" class="btn btn-secondary" data-x="1" style="margin:0;">Vazgeç</button></div>'
      +'</div>';
    document.body.appendChild(ov);
    var hedef=ov.querySelector('.x-pano-hedef');
    function kapat(){ if(done) return; done=true; try{ ov.classList.remove('active'); ov.remove(); }catch(e){} }
    hedef.addEventListener('paste', function(e){
      var cd=e.clipboardData||(e.originalEvent&&e.originalEvent.clipboardData); if(!cd) return;
      var its=cd.items||[], i;
      for(i=0;i<its.length;i++){ var it=its[i];
        if(it && it.type && it.type.indexOf('image/')===0){ var blob=it.getAsFile(); if(!blob) continue;
          e.preventDefault();
          var rd=new FileReader(); rd.onload=function(){ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return; try{ cb(du.slice(ci+1), blob.type||'image/png'); }catch(_){} }; rd.readAsDataURL(blob);
          kapat(); return; }
      }
      e.preventDefault(); hedef.innerHTML='Panoda görsel yok. Önce bir görsel kopyalayıp tekrar <b>Ctrl+V</b> yapın.';   // metin değil -> uyar, pencere açık kalsın
    });
    ov.addEventListener('click', function(e){ if(e.target===ov || (e.target.getAttribute && e.target.getAttribute('data-x'))) kapat(); });
    ov.addEventListener('keydown', function(e){ if(e.key==='Escape') kapat(); });
    setTimeout(function(){ try{ hedef.focus(); }catch(e){} }, 50);
  }
  XE._panoGorsel = function(cb){
    if(navigator.clipboard && navigator.clipboard.read){
      navigator.clipboard.read().then(function(items){
        for(var i=0;i<items.length;i++){ var it=items[i], imgT=null;
          for(var t=0;t<it.types.length;t++){ if(it.types[t].indexOf('image/')===0){ imgT=it.types[t]; break; } }
          if(imgT){ (function(mt){ it.getType(mt).then(function(blob){ var rd=new FileReader(); rd.onload=function(){ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return; try{ cb(du.slice(ci+1), mt); }catch(e){} }; rd.readAsDataURL(blob); }); })(imgT); return; }
        }
        _panoYapistirBekle(cb);   // panoda görsel yok -> Ctrl+V yoluna düş
      }).catch(function(e){ _panoYapistirBekle(cb); });   // izin yok / insecure -> Ctrl+V yolu
    } else {
      _panoYapistirBekle(cb);
    }
  };

  function _metinKaydet(m){ try{ var bi=+m.getAttribute('data-i'), pk=+m.getAttribute('data-p'); var b=XE.belge.birimler[bi]; if(b&&b.item&&b.item.parcalar[pk]){ if(m.classList&&m.classList.contains('ed-link-edit')){ b.item.parcalar[pk].url=m.textContent; } else { b.item.parcalar[pk].metin=sanitizeMetin(m.innerHTML); } XE._ovSet(bi); } }catch(e){} }
  function _aktifMetin(){ var sel=window.getSelection(); if(!sel||!sel.anchorNode) return null; var el=sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentNode; return (el&&el.closest)?el.closest('.ed-metin'):null; }

  // ============== SAĞ-TIK BİÇİM PANELİ ==============
  // Araç çubuğu = GENEL stil (üst şerit). SAĞ TIK = o anki seçime özel.
  //  - Başlığa (içerik .ed-h2 / platform .ed-plat) sağ tık -> O BAŞLIĞIN tamamı için biçim (font/boyut/renk/
  //    B-I-U/hiza/Word düzeyi) -> item.h1_ov/h2_ov (XE._hOvSec). Diğer başlıkları ETKİLEMEZ.
  //  - Metinde (.ed-metin) bir kelime/cümle SEÇİP sağ tık -> yalnız o SEÇİME satır-içi biçim (font/renk/
  //    boyut/B-I-U) -> <span style> / <b><i><u> (Faz B). textRuns/textXml bunu docx run'larına çevirir.
  var _rtInfo=null;
  var _inlineBusy=false;   // satır-içi biçim uygulanırken metin input handler'ı undo'yu çift işlemesin
  function _rtEff(bi, rol, prop){
    var b=XE.belge.birimler[bi], o=stilOku(), pre=(rol==='h1')?'b1':'b';
    var ov=((rol==='h1')?(b&&b.h1ov):(b&&b.h2ov))||{};
    if(prop==='font') return (ov.font!=null?ov.font:o[pre+'_font'])||'';
    if(prop==='size') return (ov.size!=null?ov.size:o[pre+'_size'])||'';
    if(prop==='color'){ var c=(ov.color!=null?ov.color:o[pre+'_color'])||'#000000'; return /^#[0-9a-fA-F]{6}$/.test(c)?c:'#000000'; }
    if(prop==='align') return (ov.align!=null?ov.align:o[pre+'_align'])||'left';
    if(prop==='word'){ if(WORD_GECERLI_ED[ov.word]) return ov.word; var gw=o[pre+'_wordstyle']; return WORD_GECERLI_ED[gw]?gw:(rol==='h1'?'Heading1':'Heading2'); }   // tekil -> genel Stil -> OTOMATİK
    if(prop==='bold') return (ov.bold!=null?!!ov.bold:!!o[pre+'_bold']);
    if(prop==='italic') return (ov.italic!=null?!!ov.italic:!!o[pre+'_italic']);
    if(prop==='underline') return (ov.underline!=null?!!ov.underline:!!o[pre+'_underline']);
    if(prop==='strike') return (ov.strike!=null?!!ov.strike:!!o[pre+'_strike']);
    return '';
  }
  function _hizaBtnlar(cur){
    var defs=[['left','Sola',['M2 4h12','M2 8h8','M2 12h10']],['center','Ortaya',['M2 4h12','M4 8h8','M3 12h10']],['right','Sağa',['M2 4h12','M6 8h8','M4 12h10']],['both','İki yana',['M2 4h12','M2 8h12','M2 12h12']]];
    var s=''; for(var i=0;i<defs.length;i++){ var d=defs[i], paths=''; for(var j=0;j<d[2].length;j++) paths+='<path d="'+d[2][j]+'"/>';
      s+='<button type="button" class="rt-hb'+(cur===d[0]?' aktif':'')+'" data-v="'+d[0]+'" title="'+d[1]+'"><svg viewBox="0 0 16 16" width="14" height="14"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none">'+paths+'</g></svg></button>'; }
    return s;
  }
  // [KES/KOPYALA/YAPIŞTIR/SİL] Editöre özel pano işlemleri. Hedefler: metin/başlık/link alanları (hepsi contentEditable).
  // Yerler: "Seçili metin" menüsünün en üstü + editable sağ-tık menüsü (seçim olmasa da). İkon-only + tooltip.
  // İşlevi olmayan buton SİLİK (disabled): seçim yoksa Kes/Kopyala/Sil; pano okunamıyorsa Yapıştır (canlı IP+HTTP = güvensiz bağlam).
  // Bayrak x_kes_kopyala='0' -> davranış kapanır, tarayıcının yerel menüsü geri gelir.
  function clipAcik(){ try{ return localStorage.getItem('x_kes_kopyala')!=='0'; }catch(_){ return true; } }
  function _clipPasteVar(){ return !!(navigator.clipboard && navigator.clipboard.readText); }   // pano OKUMA yalnız güvenli bağlamda (localhost evet, IP+HTTP hayır)
  // [YAPIŞTIR BUTONU] Pano OKUMA yalnız GÜVENLİ bağlamda (HTTPS/localhost) çalışır. Eskiden panel HTTP-IP'de
  // sunulduğu için pano okunamıyordu -> buton GİZLENMİŞTİ. Artık domain (goruntux.rgmedya.tr) HTTPS ->
  // güvenli bağlamda buton OTOMATİK GÖSTERİLİR+aktif (metin/başlık/link alanlarında sağ-tık Yapıştır). Görsel
  // yapıştırma ayrı (.rt-gclip) ve zaten çalışıyor. Güvensiz bağlamda (eski IP+HTTP) gizli kalır. Zorla
  // gizlemek için localStorage x_yapistir_btn='0'.
  function _yapistirGoster(){ try{ if(localStorage.getItem('x_yapistir_btn')==='0') return false; }catch(_){} return _clipPasteVar(); }
  var _CLIP_SVG={
    kes:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.1"/><circle cx="6" cy="14" r="2.1"/><path d="M7.7 7.3L16 15.2"/><path d="M7.7 12.7L16 4.8"/></svg>',
    kopya:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="8.5" height="8.5" rx="1.6"/><path d="M12.5 7.5V5.5A1.5 1.5 0 0 0 11 4H5.5A1.5 1.5 0 0 0 4 5.5V11A1.5 1.5 0 0 0 5.5 12.5H7.5"/></svg>',
    yapistir:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 4.5H6A1.5 1.5 0 0 0 4.5 6V15A1.5 1.5 0 0 0 6 16.5H14A1.5 1.5 0 0 0 15.5 15V6A1.5 1.5 0 0 0 14 4.5H12.5"/><rect x="7" y="3" width="6" height="3" rx="1"/></svg>',
    sil:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6h11"/><path d="M8 6V4.6h4V6"/><path d="M6.2 6l.7 9.4A1 1 0 0 0 7.9 16.4h4.2a1 1 0 0 0 1-0.9L13.8 6"/></svg>',
    tumsec:'<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="13" height="13" rx="2.5" stroke-dasharray="2.6 2.4"/><path d="M6.8 10.2l2.2 2.2 4.3-4.6"/></svg>'
  };
  function _clipSatiri(hasSel, canPaste, hasContent){
    function bt(cls, aktif, tip, svg){ return '<button type="button" class="rt-ik rt-clip-'+cls+'"'+(aktif?'':' disabled')+' title="'+tip+'">'+svg+'</button>'; }
    return '<div class="rt-row rt-clip">'
      + bt('tumsec', hasContent, 'Tümünü seç (Ctrl+A)', _CLIP_SVG.tumsec)
      + bt('kes', hasSel, 'Kes (Ctrl+X)', _CLIP_SVG.kes)
      + bt('kopya', hasSel, 'Kopyala (Ctrl+C)', _CLIP_SVG.kopya)
      + (_yapistirGoster() ? bt('yapistir', canPaste, 'Yapıştır (Ctrl+V)', _CLIP_SVG.yapistir) : '')   /* ŞİMDİLİK GİZLİ (x_yapistir_btn='1' ile açılır); Ctrl+V ile yapıştırılır */
      + bt('sil', hasSel, 'Sil', _CLIP_SVG.sil)
      + '</div>';
  }
  function _clipBagla(p){
    function on(sel, fn){ var b=p.querySelector(sel); if(b) b.addEventListener('click', function(){ if(!b.disabled) fn(); }); }
    on('.rt-clip-tumsec', _clipTumSec); on('.rt-clip-kes', _clipKes); on('.rt-clip-kopya', _clipKopyala); on('.rt-clip-yapistir', _clipYapistir); on('.rt-clip-sil', _clipSil);
  }
  // [TÜMÜNÜ SEÇ] editable'ın tüm içeriğini seç (menü, delege dinleyiciyle her buton tıklamasında olduğu gibi kapanır).
  function _clipTumSec(){
    var el=_rtInfo&&_rtInfo.clipEl; if(!el) return;
    try{ el.focus(); var sel=window.getSelection(); var r=document.createRange(); r.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(r); }catch(e){}
  }
  // Pano işlemi yapılacak editable'a odaklan + kayıtlı aralığı geri yükle. _rtInfo.clipEl/clipRange handler'larda ayarlanır.
  function _clipGeri(){
    var el=_rtInfo&&_rtInfo.clipEl, rng=_rtInfo&&_rtInfo.clipRange; if(!el||!rng) return null;
    try{ try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} el.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); return {el:el,sel:sel}; }catch(e){ return null; }
  }
  // Editable türüne göre kaydet (metin=innerHTML; başlık/link=textContent) -> mevcut input handler yollarıyla aynı.
  // [PLACEHOLDER GERİ DÖN] Alanı GERÇEKTEN boşalt ki :empty:before placeholder dönsün. Tarayıcı boş contenteditable'da
  // stray <br> bırakır -> :empty bozulur. Hem input dinleyicisi hem sağ-tık Kes/Sil bunu çağırır (Kes/Sil _inlineBusy
  // ile input dinleyicisini atlar -> placeholder dönmüyordu).
  function _phDuzelt(el){ try{
    if(!el || !el.closest) return;
    var _f=el.closest('.ed-h2,.ed-h1,.ed-metin,.ed-link-edit');
    if(_f){ if(_f.textContent==='' && !_f.querySelector('img') && _f.innerHTML!==''){ _f.innerHTML=''; } return; }
    var _g=el.closest('.ed-img-pano');
    if(_g && !_g.querySelector('img')){ var _ph=_g.querySelector('.ed-img-ph'), _btn=_g.querySelector('.ed-img-pcsec');
      if(_ph && _ph.textContent!=='Görseli yapıştır (Ctrl+V)') _ph.textContent='Görseli yapıştır (Ctrl+V)';
      [].slice.call(_g.childNodes).forEach(function(n){ if(n!==_ph && n!==_btn) _g.removeChild(n); }); }
  }catch(_){} }
  function _editableKaydet(el){
    if(!el) return;
    if(el.classList.contains('ed-metin')){ _metinKaydet(el); return; }
    var bi=+el.getAttribute('data-i'); var b=XE.belge.birimler[bi]; if(!b||!b.item) return;
    if(el.classList.contains('ed-h2')){ b.item.h2_override=el.textContent; b.h2=el.textContent; XE._ovSet(bi); }
    else if(el.classList.contains('ed-plat')){ b.item.h1_override=el.textContent; b.h1=el.textContent; XE._ovSet(bi); }
    else if(el.classList.contains('ed-link-edit')){ var pk=+el.getAttribute('data-p'); if(b.item.parcalar[pk]){ b.item.parcalar[pk].url=el.textContent; XE._ovSet(bi); } }
  }
  function _clipKopyala(){ var r=_clipGeri(); if(!r) return; try{ document.execCommand('copy'); }catch(e){} _sagTikKapat(); }
  function _clipKes(){ var r=_clipGeri(); if(!r) return; XE._alanBlur(); XE._pushUndo(); _inlineBusy=true; try{ document.execCommand('cut'); }catch(e){} _inlineBusy=false; _editableKaydet(r.el); _phDuzelt(r.el); _sagTikKapat(); }   // [PLACEHOLDER] Kes sonrası boş alanda placeholder geri gelsin (_inlineBusy input dinleyicisini atladı)
  function _clipSil(){ var r=_clipGeri(); if(!r) return; XE._alanBlur(); XE._pushUndo(); _inlineBusy=true; try{ var rng=r.sel.getRangeAt(0); if(!rng.collapsed) rng.deleteContents(); }catch(e){} _inlineBusy=false; _editableKaydet(r.el); _phDuzelt(r.el); _sagTikKapat(); }   // [PLACEHOLDER] Sil sonrası da placeholder geri gelsin
  // [METİN YAPIŞTIR] Panoyu YALNIZCA doğrudan oku (navigator.clipboard.readText) -> POPUP ASLA YOK (kullanıcı net).
  // Güvenli bağlamda (localhost/https) çalışır (ilk çağrıda tarayıcı kendi iznini sorabilir). Güvensiz bağlamda
  // (IP+HTTP) API HİÇ yok -> buton SİLİK (_clipPasteVar); kullanıcı alana klavyeyle Ctrl+V yapar.
  function _clipYapistir(){
    var el=_rtInfo&&_rtInfo.clipEl, rng=_rtInfo&&_rtInfo.clipRange; if(!el||!rng) return;
    var elRef=el, rngRef=rng;   // _sagTikKapat _rtInfo'yu temizler -> önce yakala
    _sagTikKapat();
    if(!navigator.clipboard) return;   // güvensiz bağlam -> sessiz
    function _metniYapistir(txt){
      if(txt==null || txt==='') return;
      try{
        try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} elRef.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rngRef);
        XE._alanBlur(); XE._pushUndo(); _inlineBusy=true;
        try{ document.execCommand('insertText', false, txt); }catch(e){}   // düz metin ekle (biçim taşımadan)
        _inlineBusy=false; _editableKaydet(elRef);
      }catch(e){ _inlineBusy=false; }
    }
    function _metinOku(){ if(navigator.clipboard.readText) navigator.clipboard.readText().then(_metniYapistir).catch(function(){}); }
    // [GÖRSEL UYARISI] Ctrl+V ile AYNI: panoda GÖRSEL varsa metin alanına yapıştırılamaz -> aynı uyarı toast'ı, metin yapıştırma YOK.
    if(navigator.clipboard.read){
      navigator.clipboard.read().then(function(items){
        var hasImg=false;
        try{ for(var i=0;i<items.length;i++){ var tp=items[i].types||[]; for(var j=0;j<tp.length;j++){ if(String(tp[j]).indexOf('image/')===0){ hasImg=true; break; } } if(hasImg) break; } }catch(_){}
        if(hasImg){ try{ if(window.showToast) window.showToast('Görsel bu alana yapıştırılamaz — bir görsel kutusuna yapıştırın.','warning'); }catch(_){} return; }
        _metinOku();
      }).catch(function(){ _metinOku(); });   // read izni yok/hata -> metne düş (sessiz)
    } else { _metinOku(); }
  }
  // [GÖRSEL PANO] Görsel sağ-tık menüsü pano işlemleri (metin clip'ten AYRI — görsel execCommand'la kopyalanamaz).
  // Yapıştır: _panoGorsel (güvenli bağlamda doğrudan okur, değilse Ctrl+V modalı) -> HER yerde çalışır, asla silik DEĞİL.
  // Kopyala/Kes: clipboard.write (yalnız güvenli bağlam = localhost/https) gerektirir -> yoksa SİLİK. Görseli PNG'ye çevirip yazar.
  function _gorselKopyaVar(){ return !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem); }
  function _gorselPanoyaKopyala(b64, mime, done){
    try{
      var img=new Image();
      img.onload=function(){ try{
        var c=document.createElement('canvas'); c.width=img.naturalWidth||img.width; c.height=img.naturalHeight||img.height;
        c.getContext('2d').drawImage(img,0,0);
        c.toBlob(function(blob){ if(!blob || !_gorselKopyaVar()){ if(done) done(false); return; }
          try{ navigator.clipboard.write([new ClipboardItem({'image/png': blob})]).then(function(){ if(done) done(true); }).catch(function(){ if(done) done(false); }); }catch(e){ if(done) done(false); }
        }, 'image/png');
      }catch(e){ if(done) done(false); } };
      img.onerror=function(){ if(done) done(false); };
      img.src='data:'+(mime||'image/png')+';base64,'+b64;
    }catch(e){ if(done) done(false); }
  }
  function _gorselClipData(bi, pp){
    var b=XE.belge.birimler[bi]; if(!b||!b.item) return null;
    try{ var gm=edGorselHarita(b.item); var g=gm[pp]; if(g && g.b64) return {b64:g.b64, mime:g.mime||'image/png'}; }catch(_){}
    if(b.item.image_b64) return {b64:b.item.image_b64, mime:b.item.image_mime||'image/png'};
    return null;
  }
  // [İÇ GÖRSEL PANO 2026-11-10n] OS panosu güvensiz bağlamda (http IP; https/localhost DEĞİL) ENGELLİ ->
  // kopyala/yapıştır çalışmıyordu. Çözüm: editör-içi JS panosu (XE.__gorselPano) -> editör-içi kopyala->yapıştır
  // HER bağlamda güvenilir (OS panosuna bağımlı DEĞİL). OS panosuna YALNIZ GÜVENLİ bağlamda yazılır (proper image
  // dosyası). GÜVENSİZDE OS'a YAZILMAZ: eski execCommand yolu panoya text/html-img koyuyordu -> metin alanına SIZIYOR
  // (kullanıcı "metne görsel yapışmasın" dedi) + slot image-öğesi aradığından GÖRMÜYORDU. Artık yalnız iç pano.
  XE.__gorselPano=null;
  function _gorselKopyaUygula(bi, pp){
    var d=_gorselClipData(bi,pp); if(!d) return;
    XE.__gorselPano={b64:d.b64, mime:d.mime};                 // İÇ PANO (editör-içi yapıştırma için, her bağlamda)
    if(_gorselKopyaVar()) _gorselPanoyaKopyala(d.b64,d.mime,null);   // OS panosu YALNIZ güvenli bağlam (proper image)
  }
  function _gorselClipKopyala(bi, pp){ _gorselKopyaUygula(bi,pp); _sagTikKapat(); }
  // Kes = kopyala (iç pano + güvenli bağlamda OS) + görseli HER durumda sil.
  function _gorselClipKes(bi, pp){ _gorselKopyaUygula(bi,pp); _sagTikKapat(); XE._gorselSil(bi,pp); }
  function _gorselYapistirVar(){ return !!(navigator.clipboard && navigator.clipboard.read); }   // OS pano OKUMA yalnız güvenli bağlamda
  // [GÖRSEL YAPIŞTIR] Önce İÇ PANO (editör-içi kopyalanan görsel -> her bağlamda çalışır). Yoksa XE._panoGorsel:
  // güvenli bağlamda OS panosunu doğrudan okur, güvensizde "Ctrl+V hedef kutusu" modalı açar (insecure'de de çalışır).
  function _gorselClipYapistir(bi, pp){
    _sagTikKapat();
    if(XE.__gorselPano && XE.__gorselPano.b64){ try{ XE._gorselParcaYaz(bi,pp,XE.__gorselPano.b64,XE.__gorselPano.mime); }catch(_){} return; }
    try{ XE._panoGorsel(function(b64,mime){ try{ XE._gorselParcaYaz(bi,pp,b64,mime); }catch(_){} }); }catch(e){}
  }
  function _gorselClipSatiri(bos, canCopy){
    function bt(cls, aktif, tip, svg){ return '<button type="button" class="rt-ik rt-gclip-'+cls+'"'+(aktif?'':' disabled')+' title="'+tip+'">'+svg+'</button>'; }
    var s='<div class="rt-row rt-clip">';
    // [2026-11-10m] Kes + Kopyala HER ZAMAN aktif: kopya iç pano + (güvensizde) execCommand ile çalışır (eskiden
    // güvensiz bağlamda silikti -> "sadece kes çalışıyor"). Yapıştır: BOŞ slotta DAİMA (görsel ekleme alanı ->
    // bizim menü + çalışan yapıştır); dolu görselde yalnız _yapistirGoster() ile. Hepsi iç pano / Ctrl+V-modal ile her bağlamda çalışır.
    if(!bos){ s+=bt('kes', true, 'Kes (Ctrl+X)', _CLIP_SVG.kes)+bt('kopya', true, 'Kopyala (Ctrl+C)', _CLIP_SVG.kopya); }
    if(bos || _yapistirGoster()) s+=bt('yapistir', true, 'Yapıştır (Ctrl+V)', _CLIP_SVG.yapistir);
    return s+'</div>';
  }
  function _gorselClipBagla(p, bi, pp){
    var k=p.querySelector('.rt-gclip-kes'), c=p.querySelector('.rt-gclip-kopya'), y=p.querySelector('.rt-gclip-yapistir');
    if(k) k.addEventListener('click', function(){ if(!k.disabled) _gorselClipKes(bi,pp); });
    if(c) c.addEventListener('click', function(){ if(!c.disabled) _gorselClipKopyala(bi,pp); });
    if(y) y.addEventListener('click', function(){ if(!y.disabled) _gorselClipYapistir(bi,pp); });
  }
  function _sagTikGoster(info, x, y){
    _rtInfo=info;
    var p=document.getElementById('ed-rt-panel'); if(!p) return;
    var fontOpts=(document.getElementById('b_font')||{}).innerHTML||'';
    // [KES/KOPYALA] üst satır durumu: seçim var mı (Kes/Kopyala/Sil), pano okunur mu (Yapıştır)
    var _clipRng=info.clipRange||info.range||null;
    var _hasSel=!!(_clipRng && !_clipRng.collapsed && String(_clipRng).replace(/\s+/g,'').length>0);
    var _clipHasContent=!!(info.clipEl && info.clipEl.textContent && info.clipEl.textContent.replace(/\s+/g,'').length>0);
    var _clipHtml=clipAcik()?_clipSatiri(_hasSel, _clipPasteVar(), _clipHasContent):'';
    var h='';
    if(info.mode==='image'){
      var _bos=!!info.bos;                        // boş slot (.ed-img-pano) -> yalnız Yapıştır; hizalama yok
      // [GÖRSEL PANO] üst ikon satırı: dolu görselde Kes/Kopyala/Yapıştır, boş slotta yalnız Yapıştır
      if(clipAcik()) h+=_gorselClipSatiri(_bos, _gorselKopyaVar());
      // [GÖRSEL DÜZENLE 2026-11-10p] Dolu görselde "Düzenle" (kırp + yazı + ok/dikdörtgen/kalem). Boş slotta yok.
      if(!_bos && _gorselDuzenleAcikMi()) h+='<div class="rt-row"><button type="button" class="rt-reset rt-img-duzen"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:5px;"><path d="M7.5 4.5l-3 3M16 16l-.9-3.4-8.1-8.1-3 3 8.1 8.1L16 16z"/></svg>Düzenle (Kırp / Yazı)</button></div>';
      if(_bos){
        h+='<div class="rt-title">Görsel</div>';
        p.innerHTML=h;
      } else if(gorselHizaAcik()){
        // [GÖRSEL HİZA] bu görselin hizası (parça override -> genel). Sol/Orta/Sağ + tümüne uygula + genele dön.
        var _gb=XE.belge.birimler[info.bi], _gpc=(_gb&&_gb.item&&_gb.item.parcalar)||[], _gp=_gpc[info.pp]||{};
        var _go=stilOku(); var _gcur=gorselEfHiza(_gp.align,_go);
        var _gdefs=[['left','Sola'],['center','Ortaya'],['right','Sağa']];
        h+='<div class="rt-title">Görsel hizalama</div>';
        h+='<div class="rt-row rt-hiza">';
        for(var _gi=0;_gi<_gdefs.length;_gi++){ var _gv=_gdefs[_gi][0];
          var _paths=({left:['M2 4h12','M2 8h8','M2 12h10'],center:['M2 4h12','M4 8h8','M3 12h10'],right:['M2 4h12','M6 8h8','M4 12h10']})[_gv];
          var _ps=''; for(var _gj=0;_gj<_paths.length;_gj++) _ps+='<path d="'+_paths[_gj]+'"/>';
          h+='<button type="button" class="rt-hb rt-ghb'+(_gcur===_gv?' aktif':'')+'" data-v="'+_gv+'" title="'+_gdefs[_gi][1]+'"><svg viewBox="0 0 16 16" width="14" height="14"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none">'+_ps+'</g></svg></button>';
        }
        h+='</div>';
        h+='<div class="rt-row"><button type="button" class="rt-reset rt-img-tum">Tüm görsellere uygula</button></div>';
        // [GÖRSEL HİZA] override yoksa (zaten genel ayarda) "Genel ayara dön" PASİF -> dönülecek bir şey yok.
        var _hasOv=(_gp.align!=null);
        h+='<div class="rt-row"><button type="button" class="rt-reset rt-img-genel"'+(_hasOv?'':' disabled')+'>↺ Genel ayara dön</button></div>';
        p.innerHTML=h;
        p.querySelectorAll('.rt-ghb').forEach(function(b){ b.addEventListener('click', function(){ var v=b.getAttribute('data-v'); XE._gorselHiza(info.bi,info.pp,v); p.querySelectorAll('.rt-ghb').forEach(function(x){ x.classList.toggle('aktif',x===b); }); var _gb2=p.querySelector('.rt-img-genel'); if(_gb2) _gb2.disabled=false; }); });   // hiza seçilince override oluştu -> "Genel ayara dön" aktifleşir
        p.querySelector('.rt-img-tum').addEventListener('click', function(){ var _gp2=(XE.belge.birimler[info.bi].item.parcalar||[])[info.pp]||{}; XE._gorselHizaTum(gorselEfHiza(_gp2.align,stilOku())); _sagTikKapat(); });
        p.querySelector('.rt-img-genel').addEventListener('click', function(){ XE._gorselHiza(info.bi,info.pp,''); _sagTikKapat(); });
      } else {
        h+='<div class="rt-title">Görsel</div>';   // dolu görsel ama hizalama bayrağı kapalı -> yalnız pano satırı
        p.innerHTML=h;
      }
      if(clipAcik()) _gorselClipBagla(p, info.bi, info.pp);
      var _dz=p.querySelector('.rt-img-duzen'); if(_dz) _dz.addEventListener('click', function(){ _sagTikKapat(); XE._gorselDuzenleAc(info.bi, info.pp); });
    } else if(info.mode==='clip'){
      // [KES/KOPYALA] seçimsiz editable sağ-tık -> yalnız pano işlemleri satırı
      h+=_clipHtml;
      p.innerHTML=h;
      _clipBagla(p);
    } else if(info.mode==='heading'){
      var bi=info.bi, rol=info.rol;
      var adv=(rol==='h1')?'Platform Adı':'Başlık';
      h+=_clipHtml;
      h+='<div class="rt-title">'+adv+' — yalnız bu başlık</div>';
      h+='<label class="rt-row">Font <select class="rt-font">'+fontOpts+'</select></label>';
      h+='<div class="rt-row"><label>Boyut <span class="ed-szc"><input type="number" class="rt-size ed-szc-inp" min="6" max="96" value="'+esc(String(_rtEff(bi,rol,'size')))+'" style="width:52px"><button type="button" class="ed-szc-dd" tabindex="-1" aria-label="Boyut listesi">▾</button></span></label><label>Renk <input type="color" class="rt-color" value="'+_rtEff(bi,rol,'color')+'"></label></div>';
      h+='<div class="rt-row rt-biu"><button type="button" class="rt-tgl'+(_rtEff(bi,rol,'bold')?' aktif':'')+'" data-c="bold" title="Kalın"><b>B</b></button><button type="button" class="rt-tgl'+(_rtEff(bi,rol,'italic')?' aktif':'')+'" data-c="italic" title="Eğik"><i>I</i></button><button type="button" class="rt-tgl'+(_rtEff(bi,rol,'underline')?' aktif':'')+'" data-c="underline" title="Altı çizili"><u>U</u></button><button type="button" class="rt-tgl'+(_rtEff(bi,rol,'strike')?' aktif':'')+'" data-c="strike" title="Üstü çizili"><s>S</s></button></div>';
      h+='<div class="rt-row rt-hiza">'+_hizaBtnlar(_rtEff(bi,rol,'align'))+'</div>';
      h+='<label class="rt-row">Word düzeyi <select class="rt-word"><option value="Heading1">Başlık 1</option><option value="Heading2">Başlık 2</option><option value="Heading3">Başlık 3</option><option value="Heading4">Başlık 4</option><option value="Normal">Normal</option></select></label>';
      h+='<div class="rt-row"><button type="button" class="rt-reset">↺ Varsayılana döndür</button></div>';
      p.innerHTML=h;
      _clipBagla(p);
      var fs=p.querySelector('.rt-font'); if(fs) fs.value=_rtEff(bi,rol,'font');
      // Word düzeyi: bu başlığın efektif düzeyi (tekil override varsa o; yoksa genel/varsayılan). Değiştirince
      // bu başlığa özel olur; genele döndürmek için "Varsayılana döndür".
      var ws=p.querySelector('.rt-word'); if(ws) ws.value=_rtEff(bi,rol,'word');
      p.querySelector('.rt-font').addEventListener('change', function(){ XE._hOvSec(bi,rol,'font',this.value); });
      p.querySelector('.rt-size').addEventListener('change', function(){ XE._hOvSec(bi,rol,'size',this.value); });
      p.querySelector('.rt-color').addEventListener('input', function(){ XE._hOvSec(bi,rol,'color',this.value); });   // [RENK ANLIK] seçerken uygula
      p.querySelectorAll('.rt-tgl').forEach(function(b){ b.addEventListener('click', function(){ var c=b.getAttribute('data-c'); var nv=!_rtEff(bi,rol,c); XE._hOvSec(bi,rol,c,nv); b.classList.toggle('aktif',nv); }); });
      p.querySelectorAll('.rt-hb').forEach(function(b){ b.addEventListener('click', function(){ var v=b.getAttribute('data-v'); XE._hOvSec(bi,rol,'align',v); p.querySelectorAll('.rt-hb').forEach(function(x){ x.classList.toggle('aktif',x===b); }); }); });
      p.querySelector('.rt-word').addEventListener('change', function(){ XE._hOvSec(bi,rol,'word', this.value); });   // bu başlığa özel Word düzeyi
      p.querySelector('.rt-reset').addEventListener('click', function(){ XE._hOvSifirla(bi,rol); _sagTikKapat(); });
    } else {
      // satır-içi (metin seçimi)
      var an=info.range&&info.range.startContainer; var pe=an&&(an.nodeType===1?an:an.parentNode);
      var cs=pe?window.getComputedStyle(pe):null;
      var curFont=cs?(cs.fontFamily||'').split(',')[0].replace(/['"]/g,'').trim():'';
      var curSize=cs?Math.round(parseFloat(cs.fontSize)/1.3333):'';   // px->pt (kaba)
      var curColor=_gercekMetinRenk(pe);   // [RENK GERÇEK] koyu temada SİYAH metin ekranda AÇIK gösterilir (CSS) -> computed yanıltıcı. İNLINE (gerçek/çıktı) rengi oku; yoksa siyah.
      h+=_clipHtml;
      h+='<div class="rt-title">Seçili metin</div>';
      h+='<label class="rt-row">Font <select class="rt-font"><option value="">(değiştirme)</option>'+fontOpts+'</select></label>';
      h+='<div class="rt-row"><label>Boyut <span class="ed-szc"><input type="number" class="rt-size ed-szc-inp" min="6" max="96" value="'+esc(String(curSize))+'" style="width:52px"><button type="button" class="ed-szc-dd" tabindex="-1" aria-label="Boyut listesi">▾</button></span></label><label>Renk <input type="color" class="rt-color" value="'+curColor+'"></label></div>';
      h+='<div class="rt-row rt-biu"><button type="button" class="rt-tgl" data-c="bold" title="Kalın"><b>B</b></button><button type="button" class="rt-tgl" data-c="italic" title="Eğik"><i>I</i></button><button type="button" class="rt-tgl" data-c="underline" title="Altı çizili"><u>U</u></button><button type="button" class="rt-tgl" data-c="strikethrough" title="Üstü çizili"><s>S</s></button></div>';
      // [HARF DÜZENİ] Word'deki "Aa" -> seçili metnin büyük/küçük harf düzeni (biçimi korur). Bayrak x_harf_duzeni='0' gizler.
      var _harfAcik=true; try{ if(localStorage.getItem('x_harf_duzeni')==='0') _harfAcik=false; }catch(_){}
      if(_harfAcik){
        h+='<label class="rt-row">Harf <select class="rt-harf"><option value="">Aa (düzen)</option><option value="sentence">Tümce düzeni</option><option value="lower">küçük harf</option><option value="upper">BÜYÜK HARF</option><option value="title">Her Sözcüğü Büyük Harfle Başlat</option><option value="toggle">tOGGLE (ters çevir)</option></select></label>';
      }
      // [SATIR-İÇİ LİNK] seçim link içindeyse "Linki kaldır", değilse URL girişi (seçim URL ise ön-dolu) + "Link yap".
      // İSTİSNA: LINK ALANINDA (.ed-link-edit) linkleme satırı GÖSTERİLMEZ (orası zaten link).
      var _linkAlani=!!(info.metinEl && info.metinEl.classList && info.metinEl.classList.contains('ed-link-edit'));
      if(!_linkAlani){
        var _selTxt2=(info.range?String(info.range).trim():'');
        var _preUrl2=(/^\S+\.\S+/.test(_selTxt2) && !/\s/.test(_selTxt2)) ? _selTxt2 : '';
        var _lnkSvg='<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 11.5a3 3 0 0 0 4.24.17l2.3-2.3a3 3 0 0 0-4.24-4.24l-1.1 1.1"/><path d="M11.5 8.5a3 3 0 0 0-4.24-.17l-2.3 2.3a3 3 0 0 0 4.24 4.24l1.1-1.1"/></svg>';
        if(_linkIcinde(info.range)){
          h+='<div class="rt-row"><button type="button" class="rt-reset rt-linksil">'+_lnkSvg+' Linki kaldır</button></div>';
        } else {
          h+='<div class="rt-row rt-linkrow"><input type="text" class="rt-linkurl" placeholder="https://… link URL" value="'+esc(_preUrl2)+'"><button type="button" class="rt-linkyap" title="Seçimi link yap">'+_lnkSvg+'</button></div>';
        }
      }
      // [SEÇİMİ YENİ BÖLÜME TAŞI] / [BAŞLIK YAP] metin parçasında seçim varsa; ARA BAŞLIKTA seçim gerekmez (tüm başlık+altı taşınır)
      var _sybVar=false, _abasMi=false; try{ _abasMi=!!(info.metinEl && info.metinEl.classList && info.metinEl.classList.contains('ed-abas')); _sybVar=!!(info.metinEl && info.metinEl.classList && info.metinEl.classList.contains('ed-metin') && !info.metinEl.classList.contains('ed-link-edit') && !_abasMi && info.range && !info.range.collapsed && String(info.range).replace(/\s+/g,'').length>0); }catch(_){}
      var _ybSvg='<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:5px;"><path d="M3.5 5h13M3.5 10h7M3.5 15h8"/><path d="M14 8.5l3 3-3 3"/></svg>';
      if(_abasMi){ h+='<div class="rt-row"><button type="button" class="rt-reset rt-yenibolum">'+_ybSvg+'Başlığı yeni bölüme taşı</button></div>'; }   // ara başlık -> başlık+altı (sonraki başlığa kadar) yeni bölüme
      else if(_sybVar){ h+='<div class="rt-row"><button type="button" class="rt-reset rt-yenibolum">'+_ybSvg+'Seçimi yeni bölüme taşı</button></div>'; }
      if(_sybVar){ h+='<div class="rt-row"><button type="button" class="rt-reset rt-baslikyap"><svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:5px;"><path d="M4 4v12M4 10h7M11 4v12"/><path d="M14 8h4M16 8v8"/></svg>Seçimi başlık yap</button></div>'; }
      // [LİSTE/GİRİNTİ] yalnız NORMAL metin parçasında (ara başlık / link alanı hariç); seçim olmadan da imlecin satırına uygulanır
      var _listeAc=false; try{ _listeAc=!!(_listeOn() && info.metinEl && info.metinEl.classList && info.metinEl.classList.contains('ed-metin') && !info.metinEl.classList.contains('ed-abas') && !info.metinEl.classList.contains('ed-link-edit')); }catch(_){}
      if(_listeAc){
        var _svgUl='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="5.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="14.5" r="1.2" fill="currentColor" stroke="none"/><path d="M8 5.5h9M8 10h9M8 14.5h9"/></svg>';
        var _svgOl='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><text x="0.6" y="7.6" font-size="6.2" fill="currentColor" stroke="none">1.</text><text x="0.6" y="12.6" font-size="6.2" fill="currentColor" stroke="none">2.</text><text x="0.6" y="17.6" font-size="6.2" fill="currentColor" stroke="none">3.</text><path d="M8 5.5h9M8 10.5h9M8 15.5h9"/></svg>';
        var _svgIn='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h14M9 8h8M9 12h8M3 16h14"/><path d="M3 7l3.2 3-3.2 3z" fill="currentColor" stroke="none"/></svg>';
        var _svgOut='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h14M9 8h8M9 12h8M3 16h14"/><path d="M6.2 7L3 10l3.2 3z" fill="currentColor" stroke="none"/></svg>';
        h+='<div class="rt-title">Liste / Girinti</div>';
        h+='<div class="rt-row rt-liste"><button type="button" class="rt-hb rt-lb" data-lcmd="insertUnorderedList" data-tip="Madde işaretli liste">'+_svgUl+'</button><button type="button" class="rt-hb rt-lb" data-lcmd="insertOrderedList" data-tip="Numaralı liste">'+_svgOl+'</button><button type="button" class="rt-hb rt-lb" data-lcmd="indent" data-tip="Girintiyi artır">'+_svgIn+'</button><button type="button" class="rt-hb rt-lb" data-lcmd="outdent" data-tip="Girintiyi azalt">'+_svgOut+'</button></div>';
      }
      h+='<div class="rt-row"><button type="button" class="rt-reset rt-temizle">↺ Biçimi temizle</button></div>';
      p.innerHTML=h;
      _clipBagla(p);
      var fs2=p.querySelector('.rt-font'); if(fs2 && curFont){ for(var oi=0;oi<fs2.options.length;oi++){ if(fs2.options[oi].value===curFont){ fs2.selectedIndex=oi; break; } } }
      p.querySelector('.rt-temizle').addEventListener('click', function(){ _inlineTemizle(); _sagTikKapat(); });
      p.querySelectorAll('.rt-lb').forEach(function(b){ b.addEventListener('click', function(){ _listeGirintiUygula(b.getAttribute('data-lcmd')); }); });   // [LİSTE/GİRİNTİ]
      try{ _rtListeSenk(_rtInfo.range); }catch(_){}   // [LİSTE DURUMU] panel açılışında madde/numara vurgusunu kur
      var _ybBtn=p.querySelector('.rt-yenibolum'); if(_ybBtn){ _ybBtn.addEventListener('click', function(){ XE._secimiYeniBolum(); }); }   // info/el/rng _secimiYeniBolum başında senkron yakalanır -> oto-kapanma zarar vermez
      var _byBtn=p.querySelector('.rt-baslikyap'); if(_byBtn){ _byBtn.addEventListener('click', function(){ XE._secimiBaslikYap(); }); }
      p.querySelector('.rt-font').addEventListener('change', function(){ if(this.value) _inlineUygula('font',this.value); });
      p.querySelector('.rt-size').addEventListener('change', function(){ if(this.value) _inlineUygula('size',this.value); });
      p.querySelector('.rt-color').addEventListener('input', function(){ _inlineUygula('color',this.value); });   // [RENK ANLIK] seçerken uygula
      p.querySelectorAll('.rt-tgl').forEach(function(b){ b.addEventListener('click', function(){ _inlineUygula(b.getAttribute('data-c'),null); b.classList.toggle('aktif'); }); });
      // [HARF DÜZENİ] seçimden uygula, sonra seçimi '' yap ki aynı seçenek tekrar tetiklenebilsin + panel açık kalsın
      var _hf=p.querySelector('.rt-harf'); if(_hf){ _hf.addEventListener('change', function(){ if(this.value){ _inlineHarf(this.value); this.value=''; } }); }
      // [SATIR-İÇİ LİNK] handler'lar
      var _lkYap=p.querySelector('.rt-linkyap'), _lkInput=p.querySelector('.rt-linkurl'), _lkSil=p.querySelector('.rt-linksil');
      if(_lkYap && _lkInput){ _lkYap.addEventListener('click', function(){ _inlineLink(_lkInput.value); _sagTikKapat(); }); _lkInput.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); _inlineLink(_lkInput.value); _sagTikKapat(); } }); }
      if(_lkSil){ _lkSil.addEventListener('click', function(){ _inlineLinkKaldir(); _sagTikKapat(); }); }
    }
    // konumlandır (imleç yakınına, görünüm içine sıkıştır)
    p.style.display='block'; p.style.visibility='hidden'; p.style.left='0px'; p.style.top='0px';
    var pw=p.offsetWidth||240, ph=p.offsetHeight||200;
    var L=x+4; if(L+pw>window.innerWidth-6) L=window.innerWidth-pw-6; if(L<6) L=6;
    var T=y+4; if(T+ph>window.innerHeight-6) T=y-ph-4; if(T<6) T=6;
    p.style.left=L+'px'; p.style.top=T+'px'; p.style.visibility='visible';
  }
  function _sagTikKapat(){ var p=document.getElementById('ed-rt-panel'); if(p){ p.style.display='none'; p.innerHTML=''; } _rtInfo=null; }
  function _rgbToHex(c){ try{ var m=String(c).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i); if(!m) return /^#[0-9a-fA-F]{6}$/.test(c)?c:'#000000'; function h(n){ n=(parseInt(n,10)||0).toString(16); return n.length<2?'0'+n:n; } return '#'+h(m[1])+h(m[2])+h(m[3]); }catch(e){ return '#000000'; } }
  // [RENK GERÇEK] Metnin GERÇEK (çıktı) rengini bul: koyu temada SİYAH metin ekranda AÇIK gösterildiğinden (CSS override)
  // getComputedStyle YANILTICI. Bunun yerine seçimdeki öğeden yukarı doğru İNLİNE style.color ara (gerçek değer saklanır);
  // açıkça renk belirtilmemişse varsayılan ÇIKTI = SİYAH. Hem koyu hem açık temada doğru (inline renk tema-bağımsız).
  function _gercekMetinRenk(el){ try{ var n=el; while(n && n.nodeType===1){ if(n.classList && n.classList.contains('ed-root')) break; var ic=n.style && n.style.color; if(ic && String(ic).trim()){ return _rgbToHex(ic); } n=n.parentNode; } }catch(_){} return '#000000'; }
  function _spanSar(styleObj){
    var sel=window.getSelection(); if(!sel.rangeCount) return; var range=sel.getRangeAt(0); if(range.collapsed) return;
    var span=document.createElement('span'); for(var k in styleObj){ if(styleObj.hasOwnProperty(k)) span.style[k]=styleObj[k]; }
    try{ range.surroundContents(span); }
    catch(e){ try{ var frag=range.extractContents(); span.appendChild(frag); range.insertNode(span); }catch(_){ return; } }
    var nr=document.createRange(); nr.selectNodeContents(span); sel.removeAllRanges(); sel.addRange(nr);
  }
  // [LİSTE/GİRİNTİ] Seçili/imleç satırına madde (insertUnorderedList) / numara (insertOrderedList) / girinti (indent/outdent).
  // _inlineUygula akışıyla aynı: alanBlur + undo + focus/range geri yükle + execCommand + kaydet. Panel açık kalır (rt-lb
  // auto-kapanma istisnasında) -> girintiyi arka arkaya basabilmek için; _rtInfo.range her uygulamada güncellenir.
  // [LİSTE DURUMU] Seçili/imleçteki satırın madde (ul) mı numaralı (ol) mı olduğunu panel butonlarına yansıt.
  // Bayrak x_ed_liste_durum='0' -> sönük (butonlar aktif işaretlenmez). Varsayılan açık.
  function _listeDurumOn(){ try{ return localStorage.getItem('x_ed_liste_durum')!=='0'; }catch(e){ return true; } }
  // Bir düğümden yukarı .ed-metin sınırına kadar yürü; en yakın ul/ol -> 'ul'|'ol', yoksa null.
  function _listeDurumu(node){
    try{
      var n = node && (node.nodeType===1 ? node : node.parentNode);
      while(n && n.nodeType===1){
        if(n.classList && n.classList.contains('ed-metin')) break;
        var tg=(n.tagName||'').toLowerCase();
        if(tg==='ul') return 'ul';
        if(tg==='ol') return 'ol';
        n=n.parentNode;
      }
    }catch(_){}
    return null;
  }
  // Panel açıkken (inline) madde/numara butonlarının 'aktif' sınıfını mevcut aralığa göre güncelle.
  function _rtListeSenk(rng){
    try{
      if(!_listeDurumOn()) return;
      var p=document.getElementById('ed-rt-panel');
      if(!p || p.style.display!=='block') return;
      var lbs=p.querySelectorAll('.rt-lb'); if(!lbs.length) return;
      var r=rng;
      if(!r){   // aralık verilmediyse: canlı seçim (metinEl içindeyse) -> yoksa _rtInfo.range
        var sel=window.getSelection(); var mel=_rtInfo && _rtInfo.metinEl;
        if(sel && sel.rangeCount && mel && mel.contains(sel.anchorNode)) r=sel.getRangeAt(0);
        else r=_rtInfo && _rtInfo.range;
      }
      var durum = null;
      if(r){
        var _sc=r.startContainer, _so=r.startOffset, _bn=_sc;
        // [TÜMÜNÜ SEÇ] selectNodeContents/Ctrl+A -> startContainer = .ed-metin (element), offset=0 -> yukarı yürüyünce
        // hemen sınıra çarpıp null dönerdi. Element sınırındaysa önce o offsetteki çocuğa in, SONRA en derin ilk-çocuğa
        // kadar in: execCommand listeyi <div> ile sarabilir (.ed-metin>div>ol>li) -> yalnız 1 seviye inmek yetmez,
        // li metnine inip oradan yukarı yürüyünce ol/ul bulunur.
        if(_sc && _sc.nodeType===1){ _bn=_sc.childNodes[_so] || _sc.childNodes[_so-1] || _sc.childNodes[_sc.childNodes.length-1] || _sc; }
        var _g=0; while(_bn && _bn.nodeType===1 && _bn.firstChild && _g++<60){ _bn=_bn.firstChild; }
        durum = _listeDurumu(_bn);
      }
      lbs.forEach(function(b){
        var c=b.getAttribute('data-lcmd');
        if(c==='insertUnorderedList') b.classList.toggle('aktif', durum==='ul');
        else if(c==='insertOrderedList') b.classList.toggle('aktif', durum==='ol');
      });
    }catch(_){}
  }
  function _listeGirintiUygula(cmd){
    if(cmd!=='insertUnorderedList' && cmd!=='insertOrderedList' && cmd!=='indent' && cmd!=='outdent') return;
    var el=_rtInfo&&_rtInfo.metinEl, rng=_rtInfo&&_rtInfo.range; if(!el||!rng) return;
    if(!el.classList || !el.classList.contains('ed-metin') || el.classList.contains('ed-abas') || el.classList.contains('ed-link-edit')) return;
    XE._alanBlur(); XE._pushUndo(); _inlineBusy=true;
    try{ try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} el.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); }catch(e){ _inlineBusy=false; return; }
    var _css=(cmd==='indent'||cmd==='outdent');   // girinti -> margin-left (styleWithCSS); liste -> yapısal (false)
    try{ document.execCommand('styleWithCSS', false, _css); }catch(_){}
    try{ document.execCommand(cmd, false, null); }catch(_){}
    try{ document.execCommand('styleWithCSS', false, false); }catch(_){}
    _inlineBusy=false;
    try{ var ns=window.getSelection(); if(ns.rangeCount) _rtInfo.range=ns.getRangeAt(0).cloneRange(); }catch(_){}
    _metinKaydet(el);
    try{ _rtListeSenk(); }catch(_){}   // [LİSTE DURUMU] toggle sonrası buton vurgusunu güncelle
  }
  function _inlineUygula(prop, value){
    var el=_rtInfo&&_rtInfo.metinEl, rng=_rtInfo&&_rtInfo.range; if(!el||!rng) return;
    XE._alanBlur();      // odak-oturumunun bekleyen anlığını bırak (sıra karışmasın)
    XE._pushUndo();      // TEK net undo adımı (değişiklik öncesi) -> font/renk/boyut da geri alınabilir
    _inlineBusy=true;    // execCommand'ın tetiklediği input, _alanGiris'i ÇİFT işlemesin
    try{ try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} el.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); }catch(e){ _inlineBusy=false; return; }
    if(prop==='bold'||prop==='italic'||prop==='underline'||prop==='strikethrough'){
      try{ document.execCommand('styleWithCSS', false, false); }catch(_){}
      try{ document.execCommand(prop==='strikethrough'?'strikeThrough':prop, false, null); }catch(_){}
    } else if(prop==='color'){
      // [RENK ANLIK] execCommand foreColor -> renk seçicide ANLIK (input) uygulanınca tekrar tekrar İÇ İÇE span
      // oluşmaz (browser var olan rengi günceller; _spanSar her input'ta yeni span sarardı).
      try{ document.execCommand('styleWithCSS', false, true); }catch(_){}
      try{ document.execCommand('foreColor', false, value); }catch(_){}
    } else {
      var so={};
      if(prop==='font') so.fontFamily="'"+value+"', sans-serif";
      else if(prop==='size') so.fontSize=(parseInt(value,10)||12)+'pt';
      _spanSar(so);
    }
    _inlineBusy=false;
    try{ var ns=window.getSelection(); if(ns.rangeCount) _rtInfo.range=ns.getRangeAt(0).cloneRange(); }catch(_){}
    _metinKaydet(el);
  }
  // Seçili metnin satır-içi biçimini temizle (font/renk/boyut/B-I-U kaldırır -> metin varsayılanına döner).
  function _inlineTemizle(){
    var el=_rtInfo&&_rtInfo.metinEl, rng=_rtInfo&&_rtInfo.range; if(!el||!rng) return;
    XE._alanBlur(); XE._pushUndo(); _inlineBusy=true;
    try{ try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} el.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); }catch(e){ _inlineBusy=false; return; }
    try{ document.execCommand('styleWithCSS', false, false); }catch(_){}
    try{ document.execCommand('removeFormat', false, null); }catch(_){}
    // removeFormat bazı <span style>'leri bırakabilir -> seçimdeki biçim span'lerini elle aç.
    try{ _spanAc(el, sel.rangeCount?sel.getRangeAt(0):rng); }catch(_){}
    _inlineBusy=false;
    try{ var ns=window.getSelection(); if(ns.rangeCount) _rtInfo.range=ns.getRangeAt(0).cloneRange(); }catch(_){}
    _metinKaydet(el);
  }
  // [HARF DÜZENİ] Seçili metnin harf düzenini değiştir. Biçimi (link/renk/font span) KORUR:
  // seçimdeki metin düğümlerini (text node) topla -> tek metin gibi dönüştür (karakter sayısı sabit) -> aynı düğümlere geri yaz.
  function _inlineHarf(mode){
    var el=_rtInfo&&_rtInfo.metinEl, rng=_rtInfo&&_rtInfo.range; if(!el||!rng) return;
    XE._alanBlur(); XE._pushUndo(); _inlineBusy=true;
    try{ try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} el.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); }catch(e){ _inlineBusy=false; return; }
    try{
      var range=sel.getRangeAt(0); if(range.collapsed){ _inlineBusy=false; return; }
      var pieces=[], full='';
      var walker=document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
      var n;
      while(n=walker.nextNode()){
        if(!range.intersectsNode(n)) continue;
        var s=0, e=n.data.length;
        if(n===range.startContainer && range.startContainer.nodeType===3) s=range.startOffset;
        if(n===range.endContainer && range.endContainer.nodeType===3) e=range.endOffset;
        if(s>=e) continue;
        pieces.push({node:n,s:s,e:e,base:full.length}); full+=n.data.substring(s,e);
      }
      if(pieces.length){
        var out=_harfDonustur(full, mode);
        for(var i=0;i<pieces.length;i++){ var pc=pieces[i]; var seg=out.substr(pc.base, pc.e-pc.s); pc.node.data = pc.node.data.substring(0,pc.s)+seg+pc.node.data.substring(pc.e); }
        try{ var first=pieces[0], last=pieces[pieces.length-1]; var nr=document.createRange(); nr.setStart(first.node, first.s); nr.setEnd(last.node, last.e); sel.removeAllRanges(); sel.addRange(nr); }catch(_){}
      }
    }catch(e){}
    _inlineBusy=false;
    try{ var ns=window.getSelection(); if(ns.rangeCount) _rtInfo.range=ns.getRangeAt(0).cloneRange(); }catch(_){}
    _metinKaydet(el);
  }
  // [HARF DÜZENİ] Türkçe-duyarlı dönüşüm (i<->İ, ı<->I doğru). Karakter SAYISINI değiştirmez.
  function _harfDonustur(t, mode){
    function U(x){ try{ return x.toLocaleUpperCase('tr-TR'); }catch(_){ return x.toUpperCase(); } }
    function L(x){ try{ return x.toLocaleLowerCase('tr-TR'); }catch(_){ return x.toLowerCase(); } }
    function harfMi(c){ return U(c)!==L(c); }   // harf = büyük/küçük karşılığı farklı olan karakter
    if(mode==='upper') return U(t);
    if(mode==='lower') return L(t);
    if(mode==='toggle'){ var o=''; for(var i=0;i<t.length;i++){ var c=t.charAt(i), cu=U(c), cl=L(c); o+=(c===cu && c!==cl)?cl:cu; } return o; }
    // [BAŞLIK DÜZENİ] Yol 1: her sözcüğün yalnız İLK harfini büyüt, GERİSİNE DOKUNMA -> kısaltmalar (İBB) ve ekli
    // kısaltmalar (İBB'nin) korunur, eksik baş harfler tamamlanır. Bayrak x_baslik_harf_koru='0' -> eski (önce tümünü küçült).
    if(mode==='title'){ var _koru=true; try{ if(localStorage.getItem('x_baslik_harf_koru')==='0') _koru=false; }catch(_){}
      var src=_koru?t:L(t), r='', yeni=true; for(var j=0;j<src.length;j++){ var ch=src.charAt(j); if(/\s/.test(ch)){ r+=ch; yeni=true; } else if(yeni && harfMi(ch)){ r+=U(ch); yeni=false; } else { r+=ch; if(harfMi(ch)) yeni=false; } } return r; }
    if(mode==='sentence'){ var lw=L(t), s2='', cap=true; for(var k=0;k<lw.length;k++){ var d=lw.charAt(k); if(cap && harfMi(d)){ s2+=U(d); cap=false; } else { s2+=d; } if(/[.!?…]/.test(d)||/[\r\n]/.test(d)) cap=true; } return s2; }
    return t;
  }
  // [SATIR-İÇİ LİNK] Seçim bir <a> içinde mi? (Link kaldır seçeneğini göstermek için.)
  function _linkIcinde(range){ try{ var n=range&&range.commonAncestorContainer; n=(n&&n.nodeType===1)?n:(n&&n.parentNode); return !!(n&&n.closest&&n.closest('a')); }catch(e){ return false; } }
  // [SATIR-İÇİ LİNK] Seçimi YERİNDE <a href> ile sar (metnin akışında, taşımadan). _inlineUygula deseni.
  function _inlineLink(url){
    var el=_rtInfo&&_rtInfo.metinEl, rng=_rtInfo&&_rtInfo.range; if(!el||!rng) return;
    url=_temizUrl(url); if(!url) return;
    XE._alanBlur(); XE._pushUndo(); _inlineBusy=true;
    try{ try{ window.__edMenuRefocusTS=Date.now(); }catch(_){} el.focus({preventScroll:true}); var sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(rng); }catch(e){ _inlineBusy=false; return; }
    try{ var range=sel.getRangeAt(0); if(!range.collapsed){
      var a=document.createElement('a'); a.setAttribute('href', url);
      try{ range.surroundContents(a); }
      catch(e){ try{ var frag=range.extractContents(); a.appendChild(frag); range.insertNode(a); }catch(_){} }
      var nr=document.createRange(); nr.selectNodeContents(a); sel.removeAllRanges(); sel.addRange(nr);
    } }catch(e){}
    _inlineBusy=false;
    try{ var ns=window.getSelection(); if(ns.rangeCount) _rtInfo.range=ns.getRangeAt(0).cloneRange(); }catch(_){}
    _metinKaydet(el);
  }
  // [SATIR-İÇİ LİNK] Seçimle kesişen link(ler)i kaldır (düz metne çevir, yerinde).
  function _inlineLinkKaldir(){
    var el=_rtInfo&&_rtInfo.metinEl, rng=_rtInfo&&_rtInfo.range; if(!el||!rng) return;
    XE._alanBlur(); XE._pushUndo(); _inlineBusy=true;
    try{ var aList=el.querySelectorAll('a');
      for(var i=aList.length-1;i>=0;i--){ var a=aList[i]; if(rng.intersectsNode && !rng.intersectsNode(a)) continue; while(a.firstChild) a.parentNode.insertBefore(a.firstChild, a); a.parentNode.removeChild(a); }
    }catch(e){}
    _inlineBusy=false;
    _metinKaydet(el);
  }
  // [SEÇİMİ YENİ BÖLÜME TAŞI] Bir .ed-metin parçasının HTML'ini verilen aralıkta ÖNCESİ / SEÇİM / SONRASI olarak
  // böler (satır-içi biçim korunur; cloneContents DOM'u klonlar). range, menü açılırken alınan KLON -> DOM değişmediyse güvenli.
  function _metinBol(el, rng){
    var _selDiv=document.createElement('div'); try{ _selDiv.appendChild(rng.cloneContents()); }catch(_){}
    var _br=document.createRange(); _br.selectNodeContents(el); try{ _br.setEnd(rng.startContainer, rng.startOffset); }catch(_){}
    var _brDiv=document.createElement('div'); try{ _brDiv.appendChild(_br.cloneContents()); }catch(_){}
    var _ar=document.createRange(); _ar.selectNodeContents(el); try{ _ar.setStart(rng.endContainer, rng.endOffset); }catch(_){}
    var _arDiv=document.createElement('div'); try{ _arDiv.appendChild(_ar.cloneContents()); }catch(_){}
    return { before:_brDiv.innerHTML, sel:_selDiv.innerHTML, after:_arDiv.innerHTML };
  }
  // [SEÇİMİ YENİ BÖLÜME TAŞI] Seçili metni mevcut metin parçasından KESİP yeni bir bölüme taşır.
  // (b) Öncesi + sonrası mevcut bölümde BİRLEŞİR; seçim yeni bölüme (mevcut biriminden hemen SONRA) gider.
  // (a) 3 PARÇAYA BÖL: ÖNCESİ mevcut bölümde KALIR; SEÇİM yeni bir bölüme; SONRASI (varsa) başka bir yeni bölüme.
  XE._secimiYeniBolum = async function(){
    var info=_rtInfo; if(!info || info.mode!=='inline') return;
    var el=info.metinEl, rng=info.range; if(!el) return;
    if(!el.classList || !el.classList.contains('ed-metin') || el.classList.contains('ed-link-edit')) return;   // metin ya da ara başlık (ikisi de .ed-metin)
    var bi=+el.getAttribute('data-i'), pk=+el.getAttribute('data-p');
    var b=XE.belge.birimler[bi]; if(!b||!b.item||!b.item.parcalar||!b.item.parcalar[pk]) return;
    if(b.item.parcalar[pk].tur==='baslik'){ _sagTikKapat(); return XE._baslikBlokYeniBolume(bi, pk); }   // ARA BAŞLIK -> başlık+altını (sonraki başlığa kadar) yeni bölüme; metin-bölme DEĞİL
    if(b.item.parcalar[pk].tur!=='metin') return;
    if(!rng) return;
    var split=_metinBol(el, rng);
    function _duz(s){ return String(s).replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').trim(); }
    _sagTikKapat();
    if(!_duz(split.sel)){ return; }   // boş/anlamsız seçim -> işlem yok
    if(!b.item.uid) b.item.uid=((b.item.link||'oge'))+'#'+bi;   // konumlandırma kimliği (planlama da böyle atar)
    var uid=b.item.uid, _beforeVar=!!_duz(split.before), _afterVar=!!_duz(split.after);
    XE._pushUndo();
    // 1) ÖNCESİ varsa current'ta kalır; YOKSA (en üstte ayırma) SEÇİM current'ta kalır -> üstte BOŞ bölüm oluşMAZ.
    b.item.parcalar[pk].metin = sanitizeMetin(_beforeVar ? String(split.before) : String(split.sel));
    XE._ovSet(bi);
    // 2) Yeni bölümler currentUid'den SONRA eklenir -> son eklenen current'a en yakın olur.
    //    Önce B (sonrası), sonra A (seçim) => sıra: [current, A(seçim), B(sonrası)]. En altta ayırmada (sonrası boş) B YOK.
    var linkB=null; if(_afterVar){ try{ linkB=await XE._bolumEkle(uid); }catch(e){} }
    var linkA=null; if(_beforeVar){ try{ linkA=await XE._bolumEkle(uid); }catch(e){} }   // öncesi yoksa seçim current'ta kaldı -> A oluşturMA
    // 2b) Oluşturulamayan bölümlerin içeriği KAYBOLMASIN -> current'a geri-birleştir
    var _kayip=''; if(_afterVar && !linkB) _kayip=String(split.after)+_kayip; if(_beforeVar && !linkA) _kayip=String(split.sel)+_kayip;
    if(_kayip){ try{ b.item.parcalar[pk].metin = sanitizeMetin((b.item.parcalar[pk].metin||'')+_kayip); XE._ovSet(bi); }catch(e){} }
    // 3) overlay'leri gerçek içerikle doldur (şablon yerine)
    if(linkA){ try{ ovStore().byLink[ovKey(linkA)] = { parcalar:[{tur:'metin', id:yeniId(), metin:sanitizeMetin(String(split.sel))}], h2:'', grup:null }; }catch(e){} }
    if(linkB){ try{ ovStore().byLink[ovKey(linkB)] = { parcalar:[{tur:'metin', id:yeniId(), metin:sanitizeMetin(String(split.after))}], h2:'', grup:null }; }catch(e){} }
    // 4) yeniden-plan (overlay'den oku; ağ yok)
    try{ XE._yenidenPlanla(); }catch(e){}
    try{ if(window.showToast){ var _ms=(_beforeVar&&_afterVar)?'Seçim ve sonrası ayrı bölümlere taşındı.':(_beforeVar?'Seçim yeni bölüme taşındı.':(_afterVar?'Sonrası yeni bölüme taşındı.':'Seçim yerinde bırakıldı.')); window.showToast(_ms,'success'); } }catch(_){}
  };
  // [ARA BAŞLIK -> YENİ BÖLÜM] Bir 'baslik' parçasını VE altındaki içeriği (bir sonraki 'baslik'a KADAR) yeni bir bölüme taşır.
  // Ara başlık, yeni bölümün ANA başlığı (h2) olur. Başlık zaten bölümün EN BAŞINDAYSA (öncesinde içerik yoksa) işlem yapılmaz.
  XE._baslikBlokYeniBolume = async function(bi, pk){
    var b=XE.belge.birimler[bi]; if(!b||!b.item||!b.item.parcalar) return;
    var pc=b.item.parcalar; if(!pc[pk] || pc[pk].tur!=='baslik') return;
    var end=pc.length; for(var j=pk+1;j<pc.length;j++){ if(pc[j] && pc[j].tur==='baslik'){ end=j; break; } }   // blok sonu = sonraki ara başlık ya da son
    function _dolu(p){ if(!p) return false; if(p.tur==='metin'||p.tur==='baslik') return !!String(p.metin||'').replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').trim(); if(p.tur==='link') return !!String(p.url||'').trim(); if(p.tur==='gorsel') return true; return false; }
    // "öncesi" içerik var mı? (dolu ana başlık h2 VEYA pk öncesi dolu parça). Yoksa başlık zaten başta -> işlem yok.
    var oncesiVar=((b.item.h2_override!=null&&String(b.item.h2_override).trim()!=='')||(b.h2!=null&&String(b.h2).trim()!==''));
    if(!oncesiVar){ for(var q=0;q<pk;q++){ if(_dolu(pc[q])){ oncesiVar=true; break; } } }
    if(!oncesiVar){ try{ if(window.showToast) window.showToast('Bu başlık zaten bölümün başında.','info'); }catch(_){} return; }
    var basMetin=String(pc[pk].metin||'').replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').trim();
    var gh={}; try{ gh=edGorselHarita(b.item)||{}; }catch(_){}
    var altlar=[]; for(var r=pk+1;r<end;r++){ var _p=JSON.parse(JSON.stringify(pc[r])); if(_p && _p.tur==='gorsel' && !_p.b64){ var _g=gh[r]; if(_g && _g.b64){ _p.b64=_g.b64; _p.mime=_g.mime||_p.mime||'image/png'; } } altlar.push(_p); }   // görsel b64 satır-içi (yeni link XLocalImages'ı paylaşmaz)
    var blokTam=pc.slice(pk,end).map(function(p){ return JSON.parse(JSON.stringify(p)); });   // oluşturma hatasında geri-ekle
    if(!b.item.uid) b.item.uid=((b.item.link||'oge'))+'#'+bi;
    var uid=b.item.uid;
    XE._pushUndo();
    b.item.parcalar.splice(pk, end-pk);   // başlık + altını current'tan çıkar
    XE._ovSet(bi);
    var newLink=null; try{ newLink=await XE._bolumEkle(uid); }catch(e){}
    if(!newLink){ try{ Array.prototype.splice.apply(b.item.parcalar,[pk,0].concat(blokTam)); XE._ovSet(bi); }catch(e){} try{ if(window.showToast) window.showToast('Yeni bölüm oluşturulamadı.','warning'); }catch(_){} return; }
    try{ ovStore().byLink[ovKey(newLink)] = { parcalar: altlar, h2: basMetin, grup:null }; }catch(e){}   // başlık -> yeni bölümün ANA başlığı; altlar -> gövdesi
    try{ XE._yenidenPlanla(); }catch(e){}
    try{ if(window.showToast) window.showToast('Başlık ve altındaki içerik yeni bölüme taşındı.','success'); }catch(_){}
  };
  // [SEÇİMİ BAŞLIK YAP] Metin parçasında seçili kısmı AYNI bölüm içinde başlık parçasına çevirir:
  // metin parçası -> [öncesi metin] + [başlık (seçim)] + [sonrası metin] (boş olanlar atlanır). Çıktıda (PDF/Word) başlık olur.
  XE._secimiBaslikYap = function(){
    var info=_rtInfo; if(!info || info.mode!=='inline') return;
    var el=info.metinEl, rng=info.range; if(!el||!rng) return;
    if(!el.classList || !el.classList.contains('ed-metin') || el.classList.contains('ed-abas') || el.classList.contains('ed-link-edit')) return;   // yalnız NORMAL metin parçası (zaten başlık olanı tekrar bölme)
    var bi=+el.getAttribute('data-i'), pk=+el.getAttribute('data-p');
    var b=XE.belge.birimler[bi]; if(!b||!b.item||!b.item.parcalar||!b.item.parcalar[pk]||b.item.parcalar[pk].tur!=='metin') return;
    var split=_metinBol(el, rng);
    function _duz(s){ return String(s).replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').trim(); }
    _sagTikKapat();
    if(!_duz(split.sel)) return;
    XE._pushUndo();
    var yeni=[];
    if(_duz(split.before)) yeni.push({tur:'metin', id:yeniId(), metin:sanitizeMetin(String(split.before))});
    yeni.push({tur:'baslik', id:yeniId(), metin:sanitizeMetin(String(split.sel))});
    if(_duz(split.after)) yeni.push({tur:'metin', id:yeniId(), metin:sanitizeMetin(String(split.after))});
    Array.prototype.splice.apply(b.item.parcalar, [pk, 1].concat(yeni));   // parcalar[pk] -> yeni parçalar (yerinde)
    XE._ovSet(bi);
    try{ XE._ciz(); }catch(e){}
    try{ if(window.showToast) window.showToast('Seçim başlık yapıldı.','success'); }catch(_){}
  };
  // Verilen aralıkla kesişen, biçim taşıyan <span>'leri aç (içeriği koru). Basit ve güvenli temizleme.
  function _spanAc(root, range){
    var spans=root.querySelectorAll('span[style]');
    for(var i=spans.length-1;i>=0;i--){ var s=spans[i];
      if(range && range.intersectsNode && !range.intersectsNode(s)) continue;
      while(s.firstChild) s.parentNode.insertBefore(s.firstChild, s);
      s.parentNode.removeChild(s);
    }
  }
  function _sagTikKur(){
    if(document.getElementById('ed-rt-panel')) return;
    var p=document.createElement('div'); p.id='ed-rt-panel'; (document.body||document.documentElement).appendChild(p);
    p.addEventListener('mousedown', function(e){ e.stopPropagation(); });   // panel içine tıklama kapatmasın
    // [MENÜ KAPAT] Menüdeki herhangi bir BUTONA tıklayınca (kendi işlevi çalıştıktan sonra) menü kapanır.
    // setTimeout 0 -> butonun kendi handler'ı (hatta yeniden-çizen Tümünü seç) bitince kapat. Select/renk/input buton değil -> açık kalır.
    p.addEventListener('click', function(e){ if(e.target && e.target.closest && e.target.closest('button') && !e.target.closest('.ed-szc') && !e.target.closest('.rt-lb')){ setTimeout(_sagTikKapat, 0); } });   // [BOYUT COMBO] combo ▾ chevron bir <button> ama DROPDOWN tetiği -> menüyü KAPATMASIN (select/renk gibi; .ed-szc muaf)   // [LİSTE/GİRİNTİ] .rt-lb de muaf -> madde/numara/girinti art arda basılabilsin
    // [GÖRSEL YAPIŞTIRMA ENGELİ 2026-11-10o] Kullanıcı: metin/başlık/LİNK alanlarına görsel yapıştırmak MÜMKÜN OLMASIN
    // (görsel yalnız görsel kutusuna .ed-img-pano). Tek document-level CAPTURE dinleyici -> tüm editable'ları kapsar;
    // görsel kutusu HARİÇ. Metin YOK + (image öğesi VEYA text/html'de <img>) -> engelle. Metin varsa dokunma (alanın
    // kendi handler'ı metni işler). Bayrak x_metne_gorsel='1' -> engel kapanır (eski davranış).
    document.addEventListener('paste', function(e){
      try{
        if(localStorage.getItem('x_metne_gorsel')==='1') return;
        var modal=document.getElementById('editorModal'); if(!modal||!modal.classList.contains('active')) return;
        var t=e.target; if(!t||!t.closest) return;
        var ed=t.closest('.ed-metin,.ed-h2,.ed-plat,.ed-link-edit'); if(!ed) return;   // yalnız bu alanlar; görsel kutusu HARİÇ
        var cd=e.clipboardData||window.clipboardData; if(!cd) return;
        var txt=''; try{ txt=cd.getData('text/plain')||''; }catch(_){}
        if(txt) return;   // metin var -> görsel değil
        var hasImg=false; try{ var its=cd.items||[]; for(var j=0;j<its.length;j++){ if(its[j]&&its[j].type&&its[j].type.indexOf('image/')===0){ hasImg=true; break; } } }catch(_){}
        if(!hasImg){ try{ var _hi=cd.getData('text/html')||''; if(/<img[\s\/>]/i.test(_hi)) hasImg=true; }catch(_){} }
        if(hasImg){ e.preventDefault(); e.stopPropagation(); try{ if(window.showToast) window.showToast('Görsel bu alana yapıştırılamaz — bir görsel kutusuna yapıştırın.','warning'); }catch(_){} }
      }catch(_){}
    }, true);
    // [SAĞ-TIK SEÇİM KORU] Chrome, seçimin DIŞINA/kenarına sağ-tıklanınca seçimi ÇÖKERTİR (caret o noktaya atlar) ->
    // contextmenu anında seçim çökük görünür -> Kes 'disabled' (kullanıcı "bazen algılamıyor" dedi). Capture-fazı mousedown
    // (sağ tuş) tarayıcının bu caret-çökertmesinden ÖNCE çalışır -> o anki (çökük-olmayan) seçimi sakla; contextmenu
    // seçimi çökük bulursa buna düşer. Yalnız masaüstü; bayrak x_sag_secim_koru='0' -> kapalı.
    document.addEventListener('mousedown', function(e){
      try{
        if(e.button!==2) return;   // yalnız sağ tuş
        if(document.documentElement.classList.contains('x-mobile')) return;
        try{ if(localStorage.getItem('x_sag_secim_koru')==='0'){ window.__edSagSecim=null; return; } }catch(_){}
        var t=e.target; var edit=(t&&t.closest)?t.closest('.ed-metin,.ed-h2,.ed-plat,.ed-link-edit'):null;
        if(!edit){ window.__edSagSecim=null; return; }
        var sel=window.getSelection();
        if(sel && sel.rangeCount && !sel.isCollapsed && edit.contains(sel.anchorNode) && edit.contains(sel.focusNode) && String(sel).replace(/\s+/g,'').length>0){
          window.__edSagSecim={ el:edit, range:sel.getRangeAt(0).cloneRange(), ts:Date.now() };
        } else { window.__edSagSecim=null; }
      }catch(_){ }
    }, true);
    document.addEventListener('contextmenu', function(e){
      var modal=document.getElementById('editorModal'); if(!modal||!modal.classList.contains('active')) return;
      var t=e.target; if(!t||!t.closest) return;
      var h2=t.closest('.ed-h2'), plat=t.closest('.ed-plat'), metin=t.closest('.ed-metin'), gorsel=t.closest('.ed-img'), gorselBos=t.closest('.ed-img-pano'), linkEd=t.closest('.ed-link-edit');
      // [GÖRSEL PANO/HİZA] görsele (dolu .ed-img ya da boş .ed-img-pano) sağ-tık -> görsel menüsü:
      //   dolu -> Kes/Kopyala/Yapıştır (+ hizalama); boş -> Yapıştır (görsel ekleme alanı). (clip ya da hizalama bayrağı açıkken.)
      // [2026-11-10m] _bosSlotAtla KALDIRILDI: boş slotta artık DAİMA bizim menü (çalışan Yapıştır: iç pano / Ctrl+V-modal)
      // -> kullanıcı isteği "görsel ekleme alanında sağ tıkta bizim menü". Tarayıcının yerel menüsü artık çıkmaz.
      var gorselEl=gorsel||gorselBos;
      if(gorselEl && gorselEl.getAttribute('data-i')!=null && (clipAcik() || gorselHizaAcik())){ e.preventDefault(); _sagTikGoster({mode:'image', bi:+gorselEl.getAttribute('data-i'), pp:+gorselEl.getAttribute('data-p'), bos:!gorsel}, e.clientX, e.clientY); return; }
      // [KES/KOPYALA] editable (metin/başlık/link) sağ-tık -> editöre özel menü (seçim olmasa da). Mod: başlık/inline/clip.
      var edit=metin||h2||plat||linkEd;
      if(clipAcik() && edit){
        e.preventDefault();
        var sel=window.getSelection(), rng=null, hasSel=false;
        if(sel && sel.rangeCount && !sel.isCollapsed && edit.contains(sel.anchorNode) && edit.contains(sel.focusNode)){ rng=sel.getRangeAt(0).cloneRange(); hasSel=String(rng).replace(/\s+/g,'').length>0; }
        if((!rng || !hasSel) && window.__edSagSecim && window.__edSagSecim.el===edit && (Date.now()-window.__edSagSecim.ts)<1500){   // [SAĞ-TIK SEÇİM KORU] canlı seçim çökük -> sağ-tık ÖNCESİ yakalanan seçime düş (Kes aktif kalsın)
          try{ var _sr=window.__edSagSecim.range; if(_sr && !_sr.collapsed && edit.contains(_sr.startContainer) && edit.contains(_sr.endContainer) && String(_sr).replace(/\s+/g,'').length>0){ rng=_sr.cloneRange(); hasSel=true; } }catch(_){}
        }
        if(!rng){ try{ rng=document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null; }catch(_){} }   // seçimsiz -> tıklanan noktaya caret (yapıştırma hedefi)
        if(!rng){ rng=document.createRange(); rng.selectNodeContents(edit); rng.collapse(false); }
        var info={clipEl:edit, clipRange:rng};
        // Başlık biçim paneli yalnız x_h_ov açıkken; değilse başlıkta da yalnız pano satırı (clip modu).
        if(hOvAcik() && (h2||plat)){ info.mode='heading'; info.rol=h2?'h2':'h1'; info.bi=+(h2||plat).getAttribute('data-i'); }
        else if(metin || linkEd){ info.mode='inline'; info.metinEl=(metin||linkEd); info.range=rng.cloneRange(); }   // metin+link: seçim OLMASA da tam inline panel (başlık gibi)
        else { info.mode='clip'; }
        _sagTikGoster(info, e.clientX, e.clientY); return;
      }
      // [KES/KOPYALA KAPALI] -> eski davranış (başlık override paneli / seçili metin paneli; yerel menü kalanlarda).
      if(hOvAcik() && h2 && h2.getAttribute('data-i')!=null){ e.preventDefault(); _sagTikGoster({mode:'heading',rol:'h2',bi:+h2.getAttribute('data-i')}, e.clientX, e.clientY); }
      else if(hOvAcik() && plat && plat.getAttribute('data-i')!=null){ e.preventDefault(); _sagTikGoster({mode:'heading',rol:'h1',bi:+plat.getAttribute('data-i')}, e.clientX, e.clientY); }
      else if(metin){ var sel2=window.getSelection(); if(sel2 && !sel2.isCollapsed && sel2.rangeCount && metin.contains(sel2.anchorNode) && metin.contains(sel2.focusNode)){ e.preventDefault(); _sagTikGoster({mode:'inline',metinEl:metin,range:sel2.getRangeAt(0).cloneRange()}, e.clientX, e.clientY); } }
    });
    // [KEŞİF] Metin SEÇİLİNCE biçim/link panelini OTOMATİK göster (sağ-tık'a gerek yok; tarayıcıdan bağımsız).
    // Part 1 (font/renk/boyut) zaten sağ-tıkla vardı ama keşfi zordu -> seçimde auto. Bayrak x_secim_toolbar='0' kapatır.
    // [ÇOK-TIK DEBOUNCE] Çift-tık (kelime) auto-menüyü ANINDA açıyordu -> üçlü-tıkla paragraf seçimi bölünüyordu.
    // Çözüm: çok-tıkta (e.detail>=2) menüyü ~200ms geciktir; araya gelen mousedown (3. basış) pending'i iptal eder
    // (aşağıdaki mousedown handler) -> menü yalnız tık dizisi oturunca, o anki seçime (paragraf dahil) göre açılır.
    // Sürükle-seç (detail=1) ~anında (eski davranış korunur). Gecikme localStorage x_secim_cok_tik_ms (vars. 200);
    // '0' -> eski anlık davranış (fix kapalı). Zamanlayıcı _selMenuT mousedown ile paylaşılır.
    var _selMenuT=null;
    document.addEventListener('mouseup', function(e){
      try{ if(localStorage.getItem('x_secim_toolbar')==='0') return; }catch(_){}
      var modal=document.getElementById('editorModal'); if(!modal||!modal.classList.contains('active')) return;
      if(e.target && e.target.closest && (e.target.closest('#ed-rt-panel')||e.target.closest('.xrp-pop')||e.target.closest('.ed-szc-pop')||e.target.closest('.ed-renk-pop'))) return;   // [RENK PALETİ] palet (.xrp-pop masaüstü / .ed-renk-pop mobil) + [BOYUT COMBO] boyut popup üstünde mouseup -> toolbar yeniden-render etme
      var _ck=200; try{ var _v=localStorage.getItem('x_secim_cok_tik_ms'); if(_v!=null){ var _n=parseInt(_v,10); if(!isNaN(_n)) _ck=Math.max(0,_n); } }catch(_){}
      var _delay=((e.detail|0)>=2 && _ck>0)?_ck:10;   // çift/üçlü tık -> bekle (3. tık iptal etsin); sürükle-seç -> ~anında
      clearTimeout(_selMenuT);
      _selMenuT=setTimeout(function(){ try{
        var sel=window.getSelection(); if(!sel || sel.isCollapsed || !sel.rangeCount) return;
        if(String(sel).trim().length<1) return;
        var rng=sel.getRangeAt(0); var an=rng.commonAncestorContainer; var pe=(an.nodeType===1?an:an.parentNode);
        var metin=(pe&&pe.closest)?pe.closest('.ed-metin'):null;
        if(!metin || !metin.contains(sel.anchorNode) || !metin.contains(sel.focusNode)) return;
        var rect=rng.getBoundingClientRect();
        _sagTikGoster({mode:'inline',metinEl:metin,range:rng.cloneRange(),clipEl:metin,clipRange:rng.cloneRange()}, rect.left, rect.bottom);
      }catch(_){} }, _delay);
    });
    // [MOBİL SEÇİM] Dokunmatik seçimde `mouseup` GÜVENİLİR fire ETMEZ -> menü hiç çıkmıyordu. Dik-mobilde
    // `selectionchange` (debounce) ile aç. Başlık (.ed-h2/.ed-plat) da desteklenir (üstteki mouseup yalnız .ed-metin
    // idi). Masaüstü mouseup yolunda kalır (dik-mobil guard). Panel ZATEN açıksa yeniden açma (kullanıcı etkileşimi).
    var _mobSelTmr=null, _mobSelCollapsing=false;
    document.addEventListener('selectionchange', function(){
      try{ if(localStorage.getItem('x_secim_toolbar')==='0') return; }catch(_){}
      var de=document.documentElement; if(!(de.classList.contains('x-mobile')&&de.classList.contains('x-dik'))) return;
      if(_inlineBusy||_mobSelCollapsing) return;
      var modal=document.getElementById('editorModal'); if(!modal||!modal.classList.contains('active')) return;
      clearTimeout(_mobSelTmr);
      _mobSelTmr=setTimeout(function(){ try{
        if(_inlineBusy||_mobSelCollapsing) return;
        var pp=document.getElementById('ed-rt-panel'); if(pp && pp.style.display==='block') return;   // açıkken yeniden açma
        var sel=window.getSelection(); if(!sel || sel.isCollapsed || !sel.rangeCount) return;
        if(String(sel).trim().length<1) return;
        var rng=sel.getRangeAt(0); var an=rng.commonAncestorContainer; var pe=(an.nodeType===1?an:an.parentNode);
        var ed=(pe&&pe.closest)?pe.closest('.ed-metin,.ed-h2,.ed-plat'):null;
        if(!ed || !ed.contains(sel.anchorNode) || !ed.contains(sel.focusNode)) return;
        var rect=rng.getBoundingClientRect();
        var h2=ed.classList.contains('ed-h2'), plat=ed.classList.contains('ed-plat'), info;
        if(hOvAcik() && (h2||plat)){ info={mode:'heading', rol:h2?'h2':'h1', bi:+ed.getAttribute('data-i'), clipEl:ed, clipRange:rng.cloneRange()}; }
        else if(ed.classList.contains('ed-metin')){ info={mode:'inline', metinEl:ed, range:rng.cloneRange(), clipEl:ed, clipRange:rng.cloneRange()}; }
        else return;   // başlık ama override kapalı -> inline formatlanamaz
        _sagTikGoster(info, rect.left, rect.bottom);
        // [NATIVE SEÇİM MENÜSÜ GİZLE] Özel menü açıldıktan SONRA seçimi daralt -> iOS'un Kes/Kopyala/Yapıştır balonu
        // kaybolur (özel menü yeterli; biçim BAŞLIK'ta tüm-başlığa, INLINE'da klonlanmış range'e uygulanır -> canlı
        // seçime gerek yok). Bayrak x_native_sel_gizle='0' -> daraltma yok (native menü geri gelir).
        var _nsg=true; try{ _nsg=(localStorage.getItem('x_native_sel_gizle')!=='0'); }catch(e){} if(_nsg){ try{ _mobSelCollapsing=true; sel.collapseToEnd(); setTimeout(function(){ _mobSelCollapsing=false; }, 90); }catch(e){ _mobSelCollapsing=false; } }
      }catch(_){} }, 450);
    });
    // [LİSTE DURUMU CANLI] Panel AÇIKKEN (inline) imleç/seçim satır değiştirince madde/numara buton vurgusunu anlık güncelle.
    // Yalnız görsel (butonların 'aktif' sınıfı); _rtInfo.range'e DOKUNMAZ (uygulama hedefi değişmez). Debounce ~60ms.
    var _lstSenkT=null;
    document.addEventListener('selectionchange', function(){
      try{
        if(!_listeDurumOn()) return;
        if(_inlineBusy) return;
        var p=document.getElementById('ed-rt-panel'); if(!p || p.style.display!=='block') return;
        if(!(_rtInfo && _rtInfo.mode==='inline')) return;
        if(!p.querySelector('.rt-lb')) return;
        clearTimeout(_lstSenkT);
        _lstSenkT=setTimeout(function(){ try{ _rtListeSenk(); }catch(_){} }, 60);
      }catch(_){}
    });
    document.addEventListener('mousedown', function(e){ try{ clearTimeout(_selMenuT); }catch(_){}   // [ÇOK-TIK DEBOUNCE] in-progress çok-tıkta bekleyen auto-menüyü iptal et (3. basış kelime-menüsünü yutar; mouseup yeniden kuyruklar)
      var pp=document.getElementById('ed-rt-panel'); if(pp && pp.style.display==='block' && !(e.target.closest && (e.target.closest('#ed-rt-panel')||e.target.closest('.xrp-pop')||e.target.closest('.ed-szc-pop')||e.target.closest('.ed-renk-pop')))) _sagTikKapat(); });   // [RENK PALETİ] mobil palette .ed-renk-pop tıklaması rt-panel'i KAPATMASIN (yoksa _rtInfo=null -> inline renk uygulanmaz)   // [RENK PALETİ] palet (.xrp-pop) + [BOYUT COMBO] boyut popup (.ed-szc-pop) tıklaması rt-panel'i KAPATMASIN (gövdeye eklenen alt-popup'lar; yoksa seçim kaybolur)
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') _sagTikKapat(); });
    // [CTRL+A] Klavyeden tümünü seç -> editable içeriğini seç + seçim menüsünü aç (mouse-seçimi/sağ-tık gibi).
    document.addEventListener('keydown', function(e){
      if(!((e.ctrlKey||e.metaKey) && (e.key==='a'||e.key==='A'))) return;
      var modal=document.getElementById('editorModal'); if(!modal||!modal.classList.contains('active')) return;
      var ae=document.activeElement, el=(ae&&ae.closest)?ae.closest('.ed-metin,.ed-h2,.ed-plat,.ed-link-edit'):null;
      if(!el){ var s0=window.getSelection(); var an=s0&&s0.anchorNode; var pe=an&&(an.nodeType===1?an:an.parentNode); el=(pe&&pe.closest)?pe.closest('.ed-metin,.ed-h2,.ed-plat,.ed-link-edit'):null; }
      if(!el) return;
      e.preventDefault();   // içeriği editable'a kapsamlı seç (sayfanın tamamı değil)
      el.focus(); var sel=window.getSelection(); var r=document.createRange(); r.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(r);
      var rect=r.getBoundingClientRect();
      var h2=el.classList.contains('ed-h2'), plat=el.classList.contains('ed-plat'), info;
      if(hOvAcik() && (h2||plat)){ info={mode:'heading', rol:h2?'h2':'h1', bi:+el.getAttribute('data-i'), clipEl:el, clipRange:r.cloneRange()}; }
      else { info={mode:'inline', metinEl:el, range:r.cloneRange(), clipEl:el, clipRange:r.cloneRange()}; }
      _sagTikGoster(info, rect.left, rect.bottom);
    });
    window.addEventListener('scroll', function(e){ if(e.target && e.target.closest && (e.target.closest('.ed-szc-pop')||e.target.closest('.xrp-pop')||e.target.closest('.ed-renk-pop'))) return; _sagTikKapat(); }, true);   // [BOYUT COMBO] boyut popup (.ed-szc-pop) + palet İÇİNDE kaydırma rt-panel'i KAPATMASIN (yoksa alt-popup listesini kaydırınca/scrollIntoView menü kapanır)
    // [MENÜ KAPAT] Native içerik değişimi (klavye Ctrl+V / yazma / silme) seçimi bozar -> açık menüyü kapat
    // (kullanıcı: "Ctrl+V'den sonra metin yokken menü açık kalmasın"). Panelin kendi input'ları + bizim işlemler (_inlineBusy) hariç.
    document.addEventListener('input', function(e){
      if(_inlineBusy) return;
      var t=e.target; if(!t||!t.closest) return;
      if(t.closest('#ed-rt-panel')) return;
      if(t.closest('.ed-metin,.ed-h2,.ed-plat,.ed-link-edit')){ var pp=document.getElementById('ed-rt-panel'); if(pp && pp.style.display==='block') _sagTikKapat(); }
      // [PLACEHOLDER GERİ DÖN] contenteditable alan tamamen boşaldığında tarayıcı stray <br> bırakır -> :empty bozulur
      // -> placeholder (:empty:before) DÖNMEZ. Fix: _phDuzelt (metin/link/başlık innerHTML boşalt; görsel kutusu span geri).
      // Aynı yardımcı sağ-tık Kes/Sil'de de çağrılır (tek kaynak).
      _phDuzelt(t);
    });
  }

  // [TAŞIMA HEDEFLERİ] Bir öğeyi "başka bölüme taşı" (kalem menüsü) için geçerli hedef bölümler.
  // #2: ad = düzenlenmiş başlık (item.h2_override) öncelikli -> kalem menüsü güncel başlığı gösterir.
  // #1: BAŞLIKSIZ bölüm (etkin başlığı boş) hedef OLMAZ -> öğe başlıksız bölüm altına dahil edilemez.
  function hedeflerHesapla(B){
    B=B||[]; var hedefler=[], _hg={};
    for(var _bi=0;_bi<B.length;_bi++){ var _bb=B[_bi];
      if(_bb.manual && !edManual((_bb.item&&_bb.item.link)||'')) continue;
      var _tkey = (_bb.grup!=null) ? _bb.grup : ('__solo:'+((_bb.item&&_bb.item.uid)||_bi));
      if(_hg[_tkey]) continue; _hg[_tkey]=1;
      var _tad = (_bb.item && _bb.item.h2_override!=null && String(_bb.item.h2_override).trim()!=='') ? String(_bb.item.h2_override).trim()
               : (_bb.grupBaslik && String(_bb.grupBaslik).trim()) ? String(_bb.grupBaslik).trim()
               : (_bb.h2!=null && String(_bb.h2).trim()!=='') ? String(_bb.h2).trim()
               : '';
      if(!_tad) continue;   // #1: başlıksız bölüm hedef değildir
      hedefler.push({ key:_tkey, ad:_tad });
    }
    return hedefler;
  }
  // [TAŞIMA MENÜSÜ] Bir kartın (bi) "başka bölüme taşı" menü seçenekleri HTML'i — GÜNCEL hedeflerden kurulur.
  // Menü AÇILIRKEN yeniden kurulur -> sonradan adlandırılan/eklenen bölümler de gelir, gidenler düşer.
  function kumeMenuHtml(bi){
    var B=XE.belge.birimler||[], b=B[bi]; if(!b||!b.item) return '';
    var hedefler=hedeflerHesapla(B);
    var selfKey=(b.grup!=null)?b.grup:('__solo:'+((b.item&&b.item.uid)||bi));
    var km='';
    for(var j=0;j<hedefler.length;j++){ if(hedefler[j].key!==selfKey) km+='<button class="ed-kume-opt" data-i="'+bi+'" data-k="'+esc(hedefler[j].key)+'">'+esc(hedefler[j].ad)+'</button>'; }
    var grpN=0; if(b.grup!=null){ for(var g=0;g<B.length;g++){ if(B[g]&&B[g].grup===b.grup) grpN++; } }
    var ayir=(grpN>1)||!!(b.item&&b.item.group_override);
    if(ayir) km+='<button class="ed-kume-opt" data-i="'+bi+'" data-k="__yeni">➕ Kendi başlığı (ayır)</button>';
    return km;
  }
  XE._ciz = function(){
    var root=document.getElementById('editor-root'); if(!root) return;
    var B=XE.belge.birimler||[];
    // [ŞERİT GÖRÜNÜRLÜK] normal (çizim-dışı) bölüm yoksa biçim şeridini GİZLE (çizim-only/boş raporda gereksiz; bölüm eklenince çıkar)
    try{ var _srt=document.getElementById('editor-serit'); if(_srt){ var _normalVar=B.some(function(b){ return !(b.item && b.item.parcalar && b.item.parcalar.length===1 && b.item.parcalar[0] && b.item.parcalar[0].cizimKagidi); }); _srt.style.display=_normalVar?'':'none'; } }catch(_){}
    var o=stilOku(), c1=stilCss(o,'b1'), c2=stilCss(o,'b'), cm=stilCss(o,'m'), cl=stilCss(o,'l');
    // C (istediğin bölüme taşı): TÜM bölümler hedef olabilir — hem çok-üyeli kümeler hem de
    // tek-başına (standalone) öğeler. Okunur etiket; ham mc-/xmanual anahtarı ASLA gösterilmez.
    var hedefler=hedeflerHesapla(B);   // #1/#2: başlıksız hedef yok + düzenlenmiş başlık adı (ortak fonksiyon)
    // #2: bölümler-arası "+ Bölüm Ekle" zonu (hover'da çıkar) — boş bir bölüm ekler; içini sonra doldurursun.
    function _ez(after, hep){ var a=esc(after||''); return '<div class="ed-ekle-zon'+(hep?' hep':'')+'" data-after="'+a+'"><button class="ed-bolum-ekle" data-after="'+a+'" title="Buraya yeni bir BÖLÜM ekle (içine başlık/metin/görsel/link koyarsın)">'+(hep?'+ Bölüm Ekle':'+ Bölüm')+'</button><button class="ed-cizim-ekle" data-after="'+a+'" title="Buraya bir NOT KAĞIDI ekle — A4 not sayfası (çizim/metin/görsel/PDF); raporda ve çıktıda GÖRSEL olur">'+(hep?'+ Not Kağıdı':'+ Not')+'</button></div>'; }
    // #2: parça-ARASI ekleme — imleç gelince küçük bir "+" çıkar; tıklayınca o konuma eklenecek tür menüsü.
    function _pz(ci, pos, manual, bassiz){ return '<div class="ed-pz" data-i="'+ci+'" data-pos="'+pos+'"><span class="ed-pz-wrap"><button class="ed-pz-art" title="Buraya içerik ekle — başlık, metin, görsel veya link">+</button><span class="ed-pz-menu">'
      +((manual || (pos===0 && bassiz))?'<button class="ed-pe" data-i="'+ci+'" data-pos="'+pos+'" data-t="baslik">Başlık</button>':'')   // [BAŞLIK EKLE] başlık satırı yoksa (silinmiş/boş) ilk ekleme noktasında "Başlık" seçeneği -> metin/link gibi "+"-ile geri eklenir
      +'<button class="ed-pe" data-i="'+ci+'" data-pos="'+pos+'" data-t="metin">Metin</button>'
      // [ÇOKLU GÖRSEL] AÇIK: tek "Görsel" -> kutu açar (içinde Ctrl+V + 📁 PC-seç). KAPALI: eski Görsel+Pano.
      +(cokluGorselAcik()
         ? '<button class="ed-pe" data-i="'+ci+'" data-pos="'+pos+'" data-t="gorsel">Görsel</button>'
         : '<button class="ed-pe" data-i="'+ci+'" data-pos="'+pos+'" data-t="gorsel">Görsel</button><button class="ed-pe" data-i="'+ci+'" data-pos="'+pos+'" data-t="pano">📋 Pano</button>')
      +'<button class="ed-pe" data-i="'+ci+'" data-pos="'+pos+'" data-t="link">Link</button></span></span></div>'; }
    var h=['<div class="ed-root">'], i, k;
    if(!B.length){ h.push('<div class="ed-bos">Henüz içerik yok. Aşağıdaki <b>+ Bölüm Ekle</b> ile bir bölüm açıp içine başlık/metin/görsel/link ekleyerek rapor oluşturabilirsin.</div>'); }
    h.push(_ez('', !B.length));   // en üstteki ekleme zonu — havuz BOŞKEN daima görünür (hover gerekmez)
    for(i=0;i<B.length;i++){ var b=B[i];
      var _ckKart=!!(b.item&&b.item.parcalar&&b.item.parcalar.length===1&&b.item.parcalar[0]&&b.item.parcalar[0].cizimKagidi);   // [J] çizim kartı -> tam-ekran butonu GEREKSİZ ("Düzenle" zaten çizim editörünü açar); yalnız bölüm kartında
      if(b.h1) h.push('<div class="ed-plat" contenteditable="true" spellcheck="false" data-i="'+i+'" style="'+stilCssOv(o,'b1',b.h1ov)+'" title="Platform adını düzenle (tıkla-yaz). Tek bu başlığı ayrı biçimlemek için sağ tıkla.">'+esc(b.h1)+'</div>');
      h.push('<div class="ed-card'+(b.manual?' ed-card-man':'')+'" data-i="'+i+'">');
      // [BÖLÜM SIRALA] "✕ Sil"in hemen soluna: ▲ (yukarı) + düzenlenebilir SIRA NO (yaz+Enter) + ▼ (aşağı).
      // Silik (düşük opaklık), üstüne/kart-hover'da opak ("+" ekle butonu gibi). No = kartın 1-tabanlı sırası.
      h.push('<div class="ed-kart-ust"><button class="ed-tepsiye" data-i="'+i+'" title="Rafa gönder — tıkla: Kopyala (raporda kalır) ya da Taşı (silinir)" aria-label="Rafa gönder"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="8.5" height="8.5" rx="1.6"/><path d="M4 12.5V5.6A1.6 1.6 0 0 1 5.6 4h6.9"/></svg></button><span class="ed-sira" title="Bölümü taşı: ▲▼ ya da sıra no yaz (Enter)">'
        +'<button class="ed-sira-btn" data-i="'+i+'" data-yon="-1" title="Yukarı taşı"'+(i===0?' disabled':'')+'>&#9650;</button>'
        +'<input class="ed-sira-no" type="number" min="1" max="'+B.length+'" data-i="'+i+'" value="'+(i+1)+'" title="Sıra no yaz ve Enter">'
        +'<button class="ed-sira-btn" data-i="'+i+'" data-yon="1" title="Aşağı taşı"'+(i===B.length-1?' disabled':'')+'>&#9660;</button>'
        +'</span>'+(_ckKart?'':'<button class="ed-tam-btn" data-i="'+i+'" title="Tam ekranda düzenle"><svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H4v4"/><path d="M12 4h4v4"/><path d="M8 16H4v-4"/><path d="M12 16h4v-4"/></svg></button>')   // [J] tam-ekran butonu yalnız BÖLÜM kartında (çizimde yok)
        +'<button class="ed-del" data-i="'+i+'" title="Öğeyi sil" aria-label="Öğeyi sil"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6h11"/><path d="M8 6V4.5h4V6"/><path d="M6 6l.7 10h6.6L14 6"/><path d="M8.6 9v4M11.4 9v4"/></svg></button></div>');   // [SIL=COP KUTUSU] ✕ yerine cop kutusu ikonu (galeri _SVG_SIL ile ayni); stil galeri butonu gibi notr+hover-kirmizi; "Sil" tooltip (masaustu+mobil)
      if(b.manual) h.push('<div class="ed-kltut" draggable="true" data-uid="'+esc(b.item.uid||'')+'" title="Bu bloğu sürükleyerek başka konuma taşı"><svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" style="vertical-align:-2px"><circle cx="6" cy="4" r="1.35"/><circle cx="10" cy="4" r="1.35"/><circle cx="6" cy="8" r="1.35"/><circle cx="10" cy="8" r="1.35"/><circle cx="6" cy="12" r="1.35"/><circle cx="10" cy="12" r="1.35"/></svg> taşı</div>');
      // C (istediğin bölüme taşı): taşıma menüsü HER kartta (hover'da çıkar) — hedefte TÜM diğer
      // bölümler (kümeler + tek-başına öğeler) okunur adlarıyla. YALNIZ eski (link='') manuel bloklar
      // hariç (onlar ⠿ ile sürüklenir). Birleşik xmanual:// öğeler gerçek havuz öğesi -> menüde yer alır.
      // C (başka bölüme taşı): büyük açılır kutu YERİNE başlığın hemen SAĞINDA KALEM ikonu -> tıklayınca
      // hedef bölümler menüsü açılır ("+" menü deseni: ed-pz-wrap/.acik/ed-pz-menu yeniden kullanılır).
      var _kalemHtml='';
      if(!b.manual || edManual(b.item.link)){
        var _selfKey = (b.grup!=null) ? b.grup : ('__solo:'+((b.item&&b.item.uid)||i));
        var _diger=[]; for(var _ki=0;_ki<hedefler.length;_ki++){ if(hedefler[_ki].key!==_selfKey) _diger.push(hedefler[_ki]); }
        // "Ayır" anlamlı mı? = öğe grubunda BAŞKA üye var (tek grup kalsa bile içeriği ayırabilmeli) VEYA
        // elle taşınmış (group_override). Böylece _diger=0 olsa DA kalem görünür -> "Kendi başlığına ayır"a erişilir.
        var _grpN=0; if(b.grup!=null){ for(var _gn=0;_gn<B.length;_gn++){ if(B[_gn] && B[_gn].grup===b.grup) _grpN++; } }
        var _ayir=(_grpN>1) || !!(b.item && b.item.group_override);
        if(_diger.length>0 || _ayir){
          var _km='';
          for(var _kj=0;_kj<_diger.length;_kj++){ _km+='<button class="ed-kume-opt" data-i="'+i+'" data-k="'+esc(_diger[_kj].key)+'">'+esc(_diger[_kj].ad)+'</button>'; }
          if(_ayir) _km+='<button class="ed-kume-opt" data-i="'+i+'" data-k="__yeni">➕ Kendi başlığı (ayır)</button>';
          if(_km) _kalemHtml='<span class="ed-pz-wrap ed-kume-wrap"><button class="ed-kume-kalem" title="Bu öğeyi başka bölüme taşı / kendi başlığına ayır"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 2.5l-3 3"/><path d="M7 4L13.5 10.5V13H11L4.5 6.5z"/></svg></button><span class="ed-pz-menu ed-kume-menu">'+_km+'</span></span>';
        }
      }
      // Başlık (h2) inline-block -> text-align tek başına KONUMLANDIRMAZ. Blok SARMALAYICIYA hizalamayı koy
      // -> başlık gerçekten sola/ortaya/sağa gider (docx jc ile uyumlu). Kalem başlığın SAĞINDA; başlık
      // yoksa (devam öğesi) kalem küçük bir satırda kartın başında.
      // [ÇİZİM KAĞIDI] çizim-only birim: SADECE çizim görünür -> başlık (h2) + ekleme noktaları ("+") + taşıma kalemi YOK
      // (kart-üstü ▲▼/✕ Sil + "taşı" tutamacı kalır). Normal öğeler değişmez.
      var _ckBirim=(b.item&&b.item.parcalar&&b.item.parcalar.length===1&&b.item.parcalar[0]&&b.item.parcalar[0].cizimKagidi);
      if(!_ckBirim){
        if(b.h2!=null){
          // [BAŞLIK OVERRIDE] içerik başlığı: rol varsayılanı (b) + o başlığa özel override (b.h2ov).
          var _hc=stilCssOv(o,'b',b.h2ov), _ha=((hOvAcik()&&b.h2ov&&b.h2ov.align)||o.b_align);
          var _h2j=({left:'flex-start',center:'center',right:'flex-end',both:'flex-start'}[_ha]||'flex-start');
          var _bslSil='<button class="ed-metin-sil ed-baslik-sil" data-i="'+i+'" title="Bu başlığı sil" aria-label="Bu başlığı sil">&minus;</button>';   // [BAŞLIK SİL=KÖŞE] metin/link/görsel ile birebir: başlık satırına gelince KUTUSUNUN sağ-üst köşesinde hover-açılır "−" (boş başlıkta da görünür -> diğer içeriklerle tutarlı); tıklama başlığı boşaltır (başlıksız). Çöp kutusuyla çakışmaz (.ed-h2-box içinde)
          h.push('<div class="ed-h2-row"><span class="ed-kume-gutter">'+_kalemHtml+'</span><div class="ed-h2-sar" style="justify-content:'+_h2j+'"><span class="ed-h2-box"><div class="ed-h2" contenteditable="true" data-i="'+i+'" spellcheck="false" style="'+_hc+'">'+esc(b.h2)+'</div>'+_bslSil+'</span></div></div>'); }
        else if(_kalemHtml){ h.push('<div class="ed-h2-row"><span class="ed-kume-gutter">'+_kalemHtml+'</span></div>'); }
      }
      var pc=(b.item&&b.item.parcalar)||[];
      var _gm=edGorselHarita(b.item);   // [ÇOKLU GÖRSEL] parça-indeksi -> {b64,mime}
      if(!_ckBirim) h.push(_pz(i, 0, b.manual, (b.h2==null)));   // ilk parçadan ÖNCE ekleme noktası (çizimde yok); b.h2==null -> başlık satırı yok -> menüde "Başlık" ekle seçeneği
      for(k=0;k<pc.length;k++){ var p=pc[k];
        h.push('<div class="ed-parca'+(_ckBirim?' ed-parca-ck':'')+'" data-i="'+i+'" data-p="'+k+'">');
        if(!_ckBirim) h.push('<div class="ed-tut" draggable="true" data-i="'+i+'" data-p="'+k+'" title="Sürükleyerek taşı"><svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><circle cx="6" cy="4" r="1.35"/><circle cx="10" cy="4" r="1.35"/><circle cx="6" cy="8" r="1.35"/><circle cx="10" cy="8" r="1.35"/><circle cx="6" cy="12" r="1.35"/><circle cx="10" cy="12" r="1.35"/></svg></div>');   // çizimde parça-tutamacı yok
        h.push('<div class="ed-parca-ic">');
        if(p.tur==='gorsel'){ var _g=_gm[k];
          // [GÖRSEL HİZA] efektif hiza (parça override -> genel) -> margin ile editörde yansıt (sağ-tıkla değiştirilir).
          var _gAl=(_g?gorselEfHiza(_g.align,o):'left');
          var _gSty=(_gAl==='center')?'margin-left:auto;margin-right:auto':(_gAl==='right')?'margin-left:auto;margin-right:0':'';
          if(p.cizimKagidi){   // [ÇİZİM KAĞIDI] görsel + üstünde "Düzenle" overlay (tekrar açar)
            var _pdfTall=!!(p && p.pdfSayfa && p.cbW>0 && (p.cbH/p.cbW)>1.5);   // [PDF ÖNİZLEME] A4'ten uzun PDF sayfası -> kartta sadece ilk A4 kısmı (üst) göster (p=tam parça; _g sadece b64/mime)
            var _imgCk='<img class="ed-img ed-ck-img'+(_pdfTall?' ed-ck-pdftop':'')+'" data-i="'+i+'" data-p="'+k+'" src="data:'+(_g&&_g.mime||'image/png')+';base64,'+((_g&&_g.b64)||'')+'" alt=""'+(_gSty?(' style="'+_gSty+'"'):'')+'>';
            var _ckN=(p.ckSayfa|0)||1;   // [SINIRSIZ ROZET] çizim >1 sayfaya uzatılmışsa köşe rozeti (uzatıldığını anla)
            var _ckBadge=_ckN>1 ? '<span class="ed-ck-badge" title="Bu not '+_ckN+' A4 sayfasına uzatıldı — çıktı '+_ckN+' ayrı sayfa olur"><svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><rect x="2.3" y="4.6" width="8" height="9" rx="1.2"/><path d="M5.4 4.6V3.2a1.2 1.2 0 0 1 1.2-1.2h6a1.2 1.2 0 0 1 1.2 1.2v8a1.2 1.2 0 0 1-1.2 1.2h-1.6"/></svg>'+_ckN+' sayfa</span>' : '';
            h.push('<div class="ed-ck-sar"'+(_gAl==='center'?' style="margin-left:auto;margin-right:auto"':_gAl==='right'?' style="margin-left:auto;margin-right:0"':'')+'>'+_imgCk+_ckBadge+'<button class="ed-ck-duzenle" type="button" data-i="'+i+'" data-p="'+k+'" title="Not kağıdını düzenle"><svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><path d="M7.5 4.5l-3 3M16 16l-.9-3.4-8.1-8.1-3 3 8.1 8.1L16 16z"/></svg>Düzenle</button></div>');
          }
          else h.push((_g && _g.b64)
            ? ('<img class="ed-img" data-i="'+i+'" data-p="'+k+'" src="data:'+(_g.mime||'image/jpeg')+';base64,'+_g.b64+'" alt=""'+(_gSty?(' style="'+_gSty+'"'):'')+'>')
            : ('<div class="ed-img-pano" contenteditable="true" spellcheck="false" data-i="'+i+'" data-p="'+k+'" title="Panodaki görseli Ctrl+V ile buraya yapıştır"><button class="ed-img-pcsec" contenteditable="false" type="button" data-i="'+i+'" data-p="'+k+'" title="Cihazından görsel veya PDF seçin (PDF kırpılır)." aria-label="Cihazından görsel veya PDF seçin."><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 6.4a1.3 1.3 0 0 1 1.3-1.3h2.7l1.5 1.7h6.6a1.3 1.3 0 0 1 1.3 1.3v6a1.3 1.3 0 0 1-1.3 1.3H4.1a1.3 1.3 0 0 1-1.3-1.3z"/></svg></button><span class="ed-img-ph" contenteditable="false">Görseli yapıştır (Ctrl+V)</span></div>')); }   // [GÖRSEL SEÇ=LİNK AÇ GİBİ] mavi pill yerine ikon-only klasör butonu (sol başta, silik->hover opak); placeholder sağdan başlar
        else if(p.tur==='metin'){ h.push('<div class="ed-metin" contenteditable="true" data-i="'+i+'" data-p="'+k+'" spellcheck="false" style="'+cm+'">'+renderMetin(p.metin||'')+'</div>'); }
        else if(p.tur==='baslik'){ h.push('<div class="ed-metin ed-abas" contenteditable="true" data-i="'+i+'" data-p="'+k+'" spellcheck="false" style="'+cm+'" title="Ara başlık (metinden ayrılmış) — çıktıda başlık olarak basılır">'+renderMetin(p.metin||'')+'</div>'); }   // [ARA BAŞLIK] parça-içi başlık: .ed-metin -> _metinKaydet parcalar[pk].metin'e yazar (tur:baslik kalır); stil=cm (METİN boyutu; _stilCanliYansit zaten .ed-metin'i cm yapar), kalınlık .ed-abas CSS'ten; mavi sol-çizgi ana başlıkla ortak
        else if(p.tur==='link'){ var lk=linkGoster(b.item);
          // [SORUN 2] boş url -> item.link YALNIZ ASIL link parçasına düşsün (konumdan bağımsız: görsel üstüne
          // eklenen boş link asıl linki etkilemez, görünüm takası olmaz); sonradan eklenen ek link boş kalsın.
          var _asilK=_asilLinkIdx(b.item.parcalar);
          var shown=(p.url!=null && p.url!=='') ? p.url : ((yeniLinkBosAcik() && k!==_asilK) ? '' : lk);
          h.push('<div class="ed-link-wrap"><div class="ed-link ed-link-edit" contenteditable="true" data-i="'+i+'" data-p="'+k+'" spellcheck="false" style="'+cl+'">'+esc(shown)+'</div><button class="ed-link-ac" type="button" data-i="'+i+'" data-p="'+k+'" title="Linki yeni sekmede aç" aria-label="Linki yeni sekmede aç"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4h5v5"/><path d="M16 4l-7 7"/><path d="M14 11.5V15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4 15V8a1.5 1.5 0 0 1 1.5-1.5H9"/></svg></button></div>'); }   // [LİNK AÇ] buton linkin HEMEN YANINDA (satır-içi, uzunluğa göre)
        h.push('</div>');
        // [TÜR SEÇİCİ KALDIRILDI 13i] Parça başına "Metin/Link" <select>'i kullanıcı isteğiyle KALDIRILDI (hem
        // görsel kalabalık yapıyor hem iOS'ta klavye form-çubuğunu — ^ v ✓ — tetikliyordu). Metin/Link artık
        // YALNIZ "+" menüsünden eklenir (orada zaten Metin ve Link var). Bayrak x_parca_tur='1' -> eski seçici geri.
        if((p.tur==='metin' || p.tur==='link') && (function(){ try{ return localStorage.getItem('x_parca_tur')==='1'; }catch(e){ return false; } })()){
          var _byAcik=false; try{ _byAcik=(localStorage.getItem('x_baslik_yap')==='1'); }catch(e){}
          h.push('<select class="ed-tur" data-i="'+i+'" data-p="'+k+'" title="Bu parçanın türünü seç (Metin / Link)">'
            +'<option value="metin"'+(p.tur==='metin'?' selected':'')+'>Metin</option>'
            +'<option value="link"'+(p.tur==='link'?' selected':'')+'>Link</option>'
            +(_byAcik?'<option value="baslik">Başlık yap</option>':'')+'</select>');
        }
        if(p.tur==='metin' || p.tur==='link' || p.tur==='baslik'){ var _silTip=(p.tur==='link')?'Bu linki sil':(p.tur==='baslik'?'Bu başlığı sil':'Bu metni sil'); h.push('<button class="ed-metin-sil" data-i="'+i+'" data-p="'+k+'" title="'+_silTip+'" aria-label="'+_silTip+'">&minus;</button>'); }   // [SİL İPUCU] türüne göre: metin -> "Bu metni sil", link -> "Bu linki sil", baslik -> "Bu başlığı sil"
        else if(p.tur==='gorsel' && !_ckBirim) h.push('<button class="ed-metin-sil ed-gorsel-sil" data-i="'+i+'" data-p="'+k+'" title="Bu görseli sil">&minus;</button>');   // [ÇOKLU GÖRSEL] görseli editörden sil (çizimde kart-üstü ✕ Sil kullanılır)
        h.push('</div>');
        if(!_ckBirim) h.push(_pz(i, k+1, b.manual));   // bu parçadan SONRA ekleme noktası (çizimde yok)
      }
      h.push('</div>');
      if(b.cizgi) h.push('<hr class="ed-line">');   // ayraç çizgisi: docx ile aynı (A1/manuel sonrası yok)
      // [WEBSHOT TEK-BLOK] Aynı sayfanın webshot görselleri (grup anahtarı 'mc-ws:...') editörde TEK bölüm
      // gibi okunsun diye: aynı grubun ARDIŞIK üyeleri ARASINDA "+Bölüm" ekleme zonunu GİZLE (grup SINIRINDA
      // yine çıkar). YALNIZ webshot ('mc-ws:' öneki) -> sosyal gruplar (@handle/fb:/tt:/yt:) ve editör-manuel
      // (mc-<uid>) ETKİLENMEZ. Bayrak x_ws_grup_birlesik='0' -> eski davranış (her kart sonrası zon).
      var _wsBlok=true; try{ _wsBlok=(localStorage.getItem('x_ws_grup_birlesik')!=='0'); }catch(e){}
      var _grpWs=(b.grup!=null && String(b.grup).indexOf('mc-ws:')===0);
      var _sonrakiAyniWs=(_wsBlok && _grpWs && B[i+1] && B[i+1].grup===b.grup);
      if(!_sonrakiAyniWs) h.push(_ez(b.item.uid||''));   // bu karttan sonra ekleme zonu (webshot grup-içi HARİÇ)
    }
    h.push('</div>');
    root.innerHTML=h.join('');
    // [KÜÇÜLT BOŞSA İNAKTİF] Rapor boşken (hiç bölüm yok) − butonu disabled: küçültülecek havuz/içerik yok.
    try{ var _kcBtn=document.getElementById('ed-kucult'); if(_kcBtn){ var _edBos=!((XE.belge.birimler||[]).length); _kcBtn.disabled=_edBos; _kcBtn.title=_edBos?'Küçült — rapor boş (önce bir bölüm ekle)':'Küçült — yalnız editörü kapat, havuz açık kalır'; } }catch(_){}
    // [SADECE-LINK RAPORU] Biçim şeridindeki "Linkleri kopyala" butonu (Başlıksız yanında, _panelCiz basar).
    // _ciz butonu yalnız gösterip/gizleyebilir, OLUŞTURAMAZ -> yapı yine link-only AMA buton DOM'da yoksa (ör.
    // metin ekle→alana odak _panelCiz'i metin bağlamında butonsuz kurar; metni silince seçim değişmeden _ciz
    // çalışır) şeridi TAZELE ki buton geri gelsin (tıklamaya gerek kalmasın). Varsa yapıya göre canlı göster/gizle.
    try{ var _lkBtn=document.getElementById('ed-linkleri-kopyala');
      if(xLinkRaporMu()){ if(!_lkBtn){ if(typeof XE._panelCiz==='function') XE._panelCiz(XE._aktifGrup||'b'); } else { _lkBtn.style.display='inline-flex'; } }
      else if(_lkBtn){ _lkBtn.style.display='none'; }
    }catch(_){}
    // [scroll zıplamasını önle]: saklanan scroll varsa geri koy (re-render tepeye zıplamasın).
    if(_savedScroll!=null){ var _pb1=document.querySelector('#editorModal .preview-body'); if(_pb1){ try{ var _acSabit=true; try{ _acSabit=(localStorage.getItem('x_scroll_acilis_sabit')!=='0'); }catch(_e){} _pb1.scrollTop=(_acSabit && !XE.__raporKaydirildi)?0:_savedScroll; }catch(e){} } _savedScroll=null; }   // [ACILIS TEPE SABIT] kullanici kaydirmadiysa fresh-siz re-render-da da TEPEDE kalsin (poll acilis-top-u ezmesin); bayrak x_scroll_acilis_sabit=0 -> eski davranis
    // [RAPOR SCROLL HAFIZA] Rapor DEĞİŞTİYSE (farklı rapor açıldı / kapatılıp tekrar açıldı -> XE.kapat sonId'yi sıfırlar):
    // rapor DAİMA EN ÜSTTEN açılır (otomatik gidiş yok) + "Burada kalmıştınız" işareti gösterilir (tıkla->kayıtlı konum).
    // ⚠ _savedScroll (yukarıda 19988) ÖNCEKİ raporun scroll'unu taşıyabiliyor -> rapor değişiminde scrollTop'u ZORLA 0 yap
    // (onu ez). Aynı rapor re-render'ında (ekle/sil) bu dal çalışmaz -> _savedScroll meşru (scroll korunur).
    try{ var _rid=''; try{ _rid=(window.xAktifRaporId&&window.xAktifRaporId())||''; }catch(_){} if(_rid && _rid!==XE.__scrollSonId){ XE.__scrollSonId=_rid; XE.__scrollRestoring=true; try{ XE.__raporKaydirildi=false; }catch(_k){} try{ var _pbT=document.querySelector('#editorModal .preview-body'); if(_pbT) _pbT.scrollTop=0; }catch(_){} XE._rScrollRestore(_rid); } }catch(_){}

    root.querySelectorAll('.ed-h2').forEach(function(el){
      el.addEventListener('focus', function(){ var bi=+el.getAttribute('data-i'); XE._seritSekmeCtx('b',{kind:'h2',bi:bi}); XE._alanOdak(); });
      el.addEventListener('blur', function(){ XE._alanBlur(); });
      // [DÜZ-METİN YAPIŞTIR] Başlık alanında da metin alanıyla AYNI davranış (kullanıcı 4 Ara): Ctrl+V kaynağın
      // biçimini (font/renk/arka-bant) GETİRMESİN -> düz metin ekle. Başlık tek satır olduğundan satır sonları
      // boşluğa çevrilir. Görsel zaten document-düzeyi guard (~19724) ile engelli. Bayrak x_duz_yapistir='0' -> eski zengin.
      el.addEventListener('paste', function(e){
        try{
          if(localStorage.getItem('x_duz_yapistir')==='0') return;
          var cd=e.clipboardData||window.clipboardData; if(!cd||!cd.getData) return;
          var txt=cd.getData('text/plain');
          if(txt==null||txt===''){ var _h=cd.getData('text/html'); if(_h){ var _tmp=document.createElement('div'); _tmp.innerHTML=_h; txt=_tmp.innerText||_tmp.textContent||''; } }
          if(txt==null||txt==='') return;   // metin yok (görsel vb.) -> ortak guard halleder
          e.preventDefault();
          var _t=String(txt).replace(/\s*\r?\n\s*/g,' ');   // başlık tek satır -> satır sonlarını boşluğa indir
          document.execCommand('insertText', false, _t);
        }catch(_){}
      });
      el.addEventListener('input', function(){ XE._alanGiris(); var bi=+el.getAttribute('data-i'); var b=XE.belge.birimler[bi]; if(b&&b.item){ b.item.h2_override=el.textContent; b.h2=el.textContent; XE._ovSet(bi); } });
    });
    root.querySelectorAll('.ed-metin').forEach(function(el){
      el.addEventListener('focus', function(){ XE._seritSekmeCtx('m',{kind:'metin'}); XE._alanOdak(); });
      el.addEventListener('blur', function(){ XE._alanBlur(); });
      el.addEventListener('click', function(e){ var a=e.target&&e.target.closest?e.target.closest('a'):null; if(a){ e.preventDefault(); } });   // [SATIR-İÇİ LİNK] editörde link'e tıklayınca gezinme (düzenleme için)
      el.addEventListener('paste', function(e){
        try{
          var cd=e.clipboardData||window.clipboardData; if(!cd||!cd.getData) return;
          var txt=cd.getData('text/plain');
          if(txt==null||txt===''){ var _h=cd.getData('text/html'); if(_h){ var _tmp=document.createElement('div'); _tmp.innerHTML=_h; txt=_tmp.innerText||_tmp.textContent||''; } }
          if(txt==null||txt===''){
            // [GÖRSELİ METNE YAPIŞTIRMA YASAK] Kullanıcı kuralı: metin alanına görsel ASLA yapışmasın. Metin yoksa ve
            // panoda görsel (image ÖĞESİ VEYA text/html'de <img>) varsa YAPIŞTIRMAYI ENGELLE -> görsel kutusuna yapıştırılsın.
            // (html-img kontrolü eklendi: image öğesi olmayan html-img kopyaları da metne SIZIYORDU.)
            var hasImg=false; try{ var its=cd.items||[]; for(var j=0;j<its.length;j++){ if(its[j]&&its[j].type&&its[j].type.indexOf('image/')===0){ hasImg=true; break; } } }catch(_){}
            if(!hasImg){ try{ var _hi=cd.getData('text/html')||''; if(/<img[\s\/>]/i.test(_hi)) hasImg=true; }catch(_){} }
            if(hasImg){ e.preventDefault(); try{ if(window.showToast) window.showToast('Görsel metin alanına yapıştırılamaz — bir görsel kutusuna yapıştırın.','warning'); }catch(_){} }
            return;   // görselse engellendi; ne metin ne görselse varsayılan
          }
          // [DÜZ-METİN YAPIŞTIR] Normal Ctrl+V kaynağın font/renk/boyut/arka-plan biçimini getirip metni "bozuyordu"
          // (X'ten yapıştırınca arka bant vb.) -> VARSAYILAN "stili eşleştir": DÜZ METİN ekle, satır sonlarını koru.
          // Bayrak x_duz_yapistir='0' -> eski zengin yapıştırma. Biçimi SONRADAN seçip araç çubuğundan uygula.
          if(localStorage.getItem('x_duz_yapistir')==='0') return;
          e.preventDefault();
          var html=esc(String(txt)).replace(/\r\n?/g,'\n').replace(/\n/g,'<br>');
          document.execCommand('insertHTML', false, html);
        }catch(_){}
      });
      el.addEventListener('input', function(){ if(_inlineBusy) return;   // satır-içi biçim uygulaması kendi undo'sunu + kaydını yapar (çift işleme yok)
        XE._alanGiris(); var bi=+el.getAttribute('data-i'), pk=+el.getAttribute('data-p'); var b=XE.belge.birimler[bi]; if(b&&b.item&&b.item.parcalar[pk]){ b.item.parcalar[pk].metin=sanitizeMetin(el.innerHTML); XE._ovSet(bi); } });
    });
    root.querySelectorAll('.ed-link-edit').forEach(function(el){
      var _acBtn=(function(){ var pr=el.closest('.ed-parca'); return pr?pr.querySelector('.ed-link-ac'):null; })();
      function _acSenk(){ if(_acBtn){ var bos=!((el.textContent||'').trim()); _acBtn.classList.toggle('ed-link-bos', bos); var w=el.closest('.ed-link-wrap'); if(w) w.classList.toggle('ed-link-bos', bos); } }   // [LİNK AÇ] link BOŞSA buton gizli + wrap'a ed-link-bos (metin girintisi kalkar); DOLUYSA buton solda + metin sağından (CSS konum)
      _acSenk();   // başlangıç durumu
      el.addEventListener('focus', function(){ XE._seritSekmeCtx('l',{kind:'link'}); XE._alanOdak(); });
      el.addEventListener('blur', function(){ XE._alanBlur(); });
      el.addEventListener('input', function(){ XE._alanGiris(); var bi=+el.getAttribute('data-i'), pk=+el.getAttribute('data-p'); var b=XE.belge.birimler[bi]; if(b&&b.item&&b.item.parcalar[pk]){ b.item.parcalar[pk].url=el.textContent; XE._ovSet(bi); } _acSenk(); });
    });
    // #3: INLINE pano yapıştırma kutusu -> buraya Ctrl+V yapınca O PARÇANIN görseli dolar (popup yok).
    root.querySelectorAll('.ed-img-pano').forEach(function(el){
      el.addEventListener('paste', function(e){
        var cd=e.clipboardData||(e.originalEvent&&e.originalEvent.clipboardData); if(!cd) return;
        var its=cd.items||[], j;
        for(j=0;j<its.length;j++){ var it=its[j];
          if(it && it.type && it.type.indexOf('image/')===0){ var blob=it.getAsFile(); if(!blob) continue;
            e.preventDefault();
            var bi=+el.getAttribute('data-i'), pp=+el.getAttribute('data-p'); var b=XE.belge.birimler[bi]; if(!b||!b.item){ return; }
            var rd=new FileReader(); rd.onload=function(){ var du=String(rd.result||''); var ci=du.indexOf(','); if(ci<0) return;
              XE._gorselParcaYaz(bi, pp, du.slice(ci+1), blob.type||'image/png');
            }; rd.readAsDataURL(blob); return; }
        }
        // [İÇ PANO YEDEĞİ 2026-11-10n] OS panosunda image öğesi yok (güvensiz bağlamda editör-içi kopyalanan görsel
        // OS'a yazılamaz) -> editör-içi panodan (XE.__gorselPano) yapıştır. Böylece "kopyala -> slota Ctrl+V" çalışır.
        if(XE.__gorselPano && XE.__gorselPano.b64){ e.preventDefault(); var _bi=+el.getAttribute('data-i'), _pp=+el.getAttribute('data-p'); try{ XE._gorselParcaYaz(_bi, _pp, XE.__gorselPano.b64, XE.__gorselPano.mime); }catch(_){} return; }
        e.preventDefault(); el.innerHTML='Panoda görsel yok. Önce bir görsel kopyalayıp tekrar <b>Ctrl+V</b> yapın.';
      });
    });
    // [ÇOKLU GÖRSEL] Kutu içindeki "📁 Bilgisayardan seç" -> PC dosya seçici -> AYNI parçaya yazar.
    root.querySelectorAll('.ed-img-pcsec').forEach(function(el){
      el.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation();
        var bi=+el.getAttribute('data-i'), pp=+el.getAttribute('data-p');
        XE._cihazSec(function(b64,mime){ XE._gorselParcaYaz(bi, pp, b64, mime); });   // [BİRLEŞİK] görsel VEYA PDF (PDF -> kırpma akışı)
      });
    });
    // _panoBekle olan kartın (varsa o PARÇANIN) yapıştırma kutusunu odakla (kullanıcı hemen Ctrl+V yapabilsin).
    (function(){ var bek=-1, bekP=null, Bb=XE.belge.birimler||[]; for(var z=0;z<Bb.length;z++){ if(Bb[z].item && Bb[z].item._panoBekle){ bek=z; bekP=Bb[z].item._panoBekleP; break; } }
      if(bek>=0){ var pel=(bekP!=null && root.querySelector('.ed-card[data-i="'+bek+'"] .ed-img-pano[data-p="'+bekP+'"]')) || root.querySelector('.ed-card[data-i="'+bek+'"] .ed-img-pano'); if(pel){ pel.scrollIntoView({block:'center'}); try{ pel.focus(); }catch(e){} } } })();
    // [+ menüsü tıkla-kalıcı]: "+" tıklanınca menü açılır, DIŞARI tıklayana (ya da bir seçenek seçene)
    // kadar kalır. Hover'a bağlı değil (imleç kaçınca kapanmaz).
    root.querySelectorAll('.ed-pz-art').forEach(function(el){
      el.addEventListener('click', function(e){ e.stopPropagation(); var w=el.closest('.ed-pz-wrap'); if(!w) return;
        var acik=w.classList.contains('acik');
        root.querySelectorAll('.ed-pz-wrap.acik').forEach(function(x){ x.classList.remove('acik'); });   // diğer açık menüleri kapat
        if(!acik) w.classList.add('acik'); });
    });
    if(!window.__edPzOutside){ window.__edPzOutside=true; document.addEventListener('click', function(e){
      if(e.target && e.target.closest && e.target.closest('.ed-pz-wrap')) return;   // menü/+ içine tıklama -> dokunma
      var r=document.getElementById('editor-root'); if(r) r.querySelectorAll('.ed-pz-wrap.acik').forEach(function(x){ x.classList.remove('acik'); });
    }); }
    root.querySelectorAll('.ed-pe').forEach(function(el){
      el.addEventListener('click', function(){ var _w=el.closest('.ed-pz-wrap'); if(_w) _w.classList.remove('acik');   // seçince menüyü kapat
        var bi=+el.getAttribute('data-i'), tur=el.getAttribute('data-t'); var _ps=el.getAttribute('data-pos'); var pos=(_ps==null?null:+_ps);
        // [ÇOKLU GÖRSEL] AÇIK: "Görsel" -> boş görsel kutusu (parça) aç (Ctrl+V + 📁 PC-seç; üst üste yığılır).
        // KAPALI: eski -> "Görsel" PC dosya seçici, "📋 Pano" kutu.
        if(tur==='gorsel'){
          if(cokluGorselAcik()){ XE._parcaEkle(bi,'gorselSlot',null, pos); }
          else { XE._gorselSec(function(b64,mime){ XE._parcaEkle(bi,'gorsel',{b64:b64,mime:mime}, pos); }); }
        }
        else if(tur==='pano'){ XE._parcaEkle(bi,'panoSlot',null, pos); }   // #3: inline yapıştırma yuvası aç (popup yok)
        else { XE._parcaEkle(bi, tur, null, pos); } });
    });
    root.querySelectorAll('.ed-metin-sil').forEach(function(el){
      if(el.classList.contains('ed-gorsel-sil')||el.classList.contains('ed-baslik-sil')) return;   // görsel/başlık sil -> ayrı handler
      el.addEventListener('click', function(){ var bi=+el.getAttribute('data-i'), pk=+el.getAttribute('data-p'); var b=XE.belge.birimler[bi]; if(b&&b.item&&b.item.parcalar){ XE._pushUndo(); b.item.parcalar.splice(pk,1); XE._ovSet(bi); XE._ciz(); } });
    });
    root.querySelectorAll('.ed-link-ac').forEach(function(el){   // [LİNK AÇ] köşe "Aç" butonu -> aynı satırdaki .ed-link-edit URL'sini yeni sekmede aç (düzenleme bozulmaz)
      el.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); var pr=el.closest('.ed-parca'); var le=pr?pr.querySelector('.ed-link-edit'):null; _edLinkAc(le?(le.textContent||''):''); });
    });
    root.querySelectorAll('.ed-gorsel-sil').forEach(function(el){
      el.addEventListener('click', function(){ XE._gorselSil(+el.getAttribute('data-i'), +el.getAttribute('data-p')); });
    });
    root.querySelectorAll('.ed-baslik-sil').forEach(function(el){   // [BAŞLIK SİL] başlığı boşalt -> başlıksız (h2_override=''); yazdırılmaz; boş editable satır kalır (yeniden yazılabilir)
      el.addEventListener('click', function(){ var bi=+el.getAttribute('data-i'); var b=XE.belge.birimler[bi]; if(b){ XE._pushUndo(); if(b.item){ b.item.h2_sil=true; b.item.h2_override=''; } b.h2=null; XE._ovSet(bi); XE._ciz(); } });   // [BAŞLIK TEKLİ SİL] metin/link gibi: satırı TÜMÜYLE kaldır (b.h2=null -> başlık satırı render edilmez) + h2_sil işareti (kalıcı, overlay). Çıktıda h2_override='' zaten başlıksız. Geri eklemek için "+"->Başlık.
    });
    root.querySelectorAll('.ed-tur').forEach(function(el){
      el.addEventListener('change', function(){ XE._turDegistir(+el.getAttribute('data-i'), +el.getAttribute('data-p'), el.value); });
    });
    // Kalem ikonu: tıklayınca taşıma menüsünü aç/kapa. [#2] AÇARKEN hedef adlarını GÜNCEL başlıklarla tazele
    // (düzenlenen başlık menüde de görünsün); [#1] başlıksız olan hedefi menüden GİZLE (taşınamaz).
    root.querySelectorAll('.ed-kume-kalem').forEach(function(el){
      el.addEventListener('click', function(e){ e.stopPropagation(); var w=el.closest('.ed-pz-wrap'); if(!w) return;
        var acik=w.classList.contains('acik');
        root.querySelectorAll('.ed-pz-wrap.acik').forEach(function(x){ x.classList.remove('acik'); });
        if(!acik){
          // [#2b GECİKME FİX] menüyü AÇARKEN güncel hedeflerden TAM yeniden kur -> sonradan adlandırılan/eklenen
          // bölümler (ör. "Deneme") ANINDA gelir, başlıksız/giden düşer. Eski "yalnız mevcut opt'ları güncelle"
          // yolu yeni hedefi EKLEYEMİYORDU (gecikme: ancak başka bir işlem _ciz'i tetikleyince görünüyordu).
          try{ var card=el.closest('.ed-card'); var bi=card?+card.getAttribute('data-i'):-1; var menu=w.querySelector('.ed-kume-menu'); if(menu && bi>=0) menu.innerHTML=kumeMenuHtml(bi); }catch(_){}
          w.classList.add('acik');
        }
      });
    });
    // Menü seçeneği: öğeyi o bölüme taşı + menüyü kapat. DELEGASYON (menü açılışta yeniden kurulduğu için
    // seçenekler değişir -> tek tek bağlama yerine root'ta bir kez delege et; yeniden-kurulan opt'lar da çalışır).
    if(!window.__edKumeOptBound){ window.__edKumeOptBound=true;
      document.addEventListener('click', function(e){ var opt=e.target && e.target.closest && e.target.closest('.ed-kume-opt'); if(!opt) return;
        e.stopPropagation(); var w=opt.closest('.ed-pz-wrap'); if(w) w.classList.remove('acik');
        XE._kumeTasi(+opt.getAttribute('data-i'), opt.getAttribute('data-k'));
      });
    }
    // Platform başlığı: TIKLA-YAZ ile metni düzenlenebilir (h1_override) + şerit "Platform Adı" (b1) bağlamı.
    root.querySelectorAll('.ed-plat').forEach(function(el){
      el.addEventListener('focus', function(){ XE._seritSekmeCtx('b1',{kind:'plat', bi:+el.getAttribute('data-i')}); XE._alanOdak(); });
      el.addEventListener('blur', function(){ XE._alanBlur(); });
      el.addEventListener('input', function(){ XE._alanGiris(); var bi=+el.getAttribute('data-i'); var b=XE.belge.birimler[bi]; if(b&&b.item){ b.item.h1_override=el.textContent; b.h1=el.textContent; XE._ovSet(bi); } });
    });
    root.querySelectorAll('.ed-bolum-ekle').forEach(function(el){
      el.addEventListener('click', function(){ XE._bolumEkle(el.getAttribute('data-after')); });
    });
    // [ÇİZİM KAĞIDI] "+ Çizim" -> yeni çizim-kağıdı bölümü + editör; "Düzenle" -> çizim kağıdını yeniden aç.
    root.querySelectorAll('.ed-cizim-ekle').forEach(function(el){ el.addEventListener('click', function(){ XE._cizimKagidiEkle(el.getAttribute('data-after')); }); });
    root.querySelectorAll('.ed-ck-duzenle').forEach(function(el){ el.addEventListener('click', function(e){ e.stopPropagation(); e.preventDefault(); XE._cizimKagidiAc(+el.getAttribute('data-i'), +el.getAttribute('data-p')); }); });
    // #2: manuel blok küme-sürükleme -> ekleme zonuna bırakınca o konuma taşınır.
    root.querySelectorAll('.ed-kltut').forEach(function(el){
      el.addEventListener('dragstart', function(e){ _clDrag=el.getAttribute('data-uid'); try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','x'); }catch(_){} });
      el.addEventListener('dragend', function(){ _clDrag=null; root.querySelectorAll('.ed-ekle-zon.ed-drop').forEach(function(x){ x.classList.remove('ed-drop'); }); });
    });
    root.querySelectorAll('.ed-ekle-zon').forEach(function(z){
      z.addEventListener('dragover', function(e){ if(_clDrag==null) return; e.preventDefault(); z.classList.add('ed-drop'); });
      z.addEventListener('dragleave', function(){ z.classList.remove('ed-drop'); });
      z.addEventListener('drop', function(e){ if(_clDrag==null) return; e.preventDefault(); var u=_clDrag; _clDrag=null; XE._manuelTasi(u, z.getAttribute('data-after')); });
    });
    root.querySelectorAll('.ed-del').forEach(function(el){ el.addEventListener('click', function(){ XE._sil(+el.getAttribute('data-i')); }); });
    root.querySelectorAll('.ed-tepsiye').forEach(function(el){ el.addEventListener('click', function(e){ e.stopPropagation(); if(XE.__tepsiMenu){ XE._tepsiMenuKapat(); return; } XE._tepsiMenuAc(el, +el.getAttribute('data-i')); }); });   // [RAFA GÖNDER] tikla -> asagi acilir menu (Kopyala / Tasi); acikken tekrar tikla = kapat
    root.querySelectorAll('.ed-tam-btn').forEach(function(el){ el.addEventListener('click', function(e){ e.stopPropagation(); XE._tamEkranAc(+el.getAttribute('data-i')); }); });   // [TAM EKRAN ÖĞE] bölüm -> tek-öğe odak modu; çizim öğesi -> çizim editörü
    // [BÖLÜM SIRALA] ▲▼ -> bir yukarı/aşağı; sıra no (Enter/blur) -> o konuma taşı.
    root.querySelectorAll('.ed-sira-btn').forEach(function(el){
      el.addEventListener('click', function(){ if(el.hasAttribute('disabled')) return; var bi=+el.getAttribute('data-i'), yon=+el.getAttribute('data-yon'); XE._bolumTasiYap(bi, bi+yon); });
    });
    root.querySelectorAll('.ed-sira-no').forEach(function(el){
      function uygula(){ var bi=+el.getAttribute('data-i'); var no=parseInt(el.value,10); if(isNaN(no)) { el.value=bi+1; return; } XE._bolumTasiYap(bi, no-1); }
      el.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } });
      el.addEventListener('change', uygula);
    });

    // SÜRÜKLE-BIRAK: tutamaktan (⠿) sürükle, aynı kart içinde parçaları yeniden sırala.
    root.querySelectorAll('.ed-tut').forEach(function(el){
      el.addEventListener('dragstart', function(e){ _drag={i:+el.getAttribute('data-i'), p:+el.getAttribute('data-p')}; try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain','x'); }catch(_){} var pr=el.closest('.ed-parca'); if(pr) pr.classList.add('ed-suruk'); _dragY=e.clientY; if(!_dragRaf) _dragRaf=requestAnimationFrame(_autoScrollTick); });
      el.addEventListener('dragend', function(){ _drag=null; if(_dragRaf){ cancelAnimationFrame(_dragRaf); _dragRaf=0; } root.querySelectorAll('.ed-suruk,.ed-ust,.ed-alt').forEach(function(x){ x.classList.remove('ed-suruk','ed-ust','ed-alt'); }); });
    });
    root.querySelectorAll('.ed-parca').forEach(function(pr){
      pr.addEventListener('dragover', function(e){ if(!_drag) return; var ci=+pr.getAttribute('data-i'); if(ci!==_drag.i) return; e.preventDefault(); var r=pr.getBoundingClientRect(); var ust=e.clientY < r.top+r.height/2; pr.classList.toggle('ed-ust',ust); pr.classList.toggle('ed-alt',!ust); });
      pr.addEventListener('dragleave', function(){ pr.classList.remove('ed-ust','ed-alt'); });
      pr.addEventListener('drop', function(e){ if(!_drag) return; var ci=+pr.getAttribute('data-i'); if(ci!==_drag.i){ return; } e.preventDefault(); var pk=+pr.getAttribute('data-p'); var r=pr.getBoundingClientRect(); var ust=e.clientY < r.top+r.height/2; XE._parcaTasi(ci, _drag.p, pk+(ust?0:1)); });
    });
    try{ XE._tamEkranUygula(); }catch(_){}   // [TAM EKRAN ÖĞE] yeniden-çizim sonrası odak modunu (varsa) geri uygula
  };

  // ===================== TAM EKRAN ÖĞE (tek-öğe odak modu) =====================
  // [TAM EKRAN ÖĞE] Bölüm kartındaki ikon buton -> o bölümü TEK-ÖĞE tam ekran düzenle (diğer kartlar + ekleme zonları
  // gizlenir, odaklı kart ortalanır; mevcut üst şerit + satır-içi düzenleme AYNEN kullanılır -> aynı veriye yazar).
  // Çizim öğesinde çizim editörünü açar. Toggle (tekrar bas) + Esc ile çıkılır. Bayrak x_tam_ekran='0' -> buton gizli.
  // AŞAMA 1: odak + çıkış. Birleşik gezinme (bölüm+çizim) ve kenar "+ Bölüm/+ Çizim" SONRAKİ aşamada.
  function tamEkranAcik(){ try{ return localStorage.getItem('x_tam_ekran')!=='0'; }catch(_){ return true; } }
  function _tamIkon(aktif){ return aktif
    ? '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9h4V5"/><path d="M15 9h-4V5"/><path d="M5 11h4v4"/><path d="M15 11h-4v4"/></svg>'
    : '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H4v4"/><path d="M12 4h4v4"/><path d="M8 16H4v-4"/><path d="M12 16h4v-4"/></svg>'; }
  XE._tamBi = null; XE._tamLink = null;
  XE._mx=null; XE._my=null; try{ if(!window.__xMouseTrk){ window.__xMouseTrk=true; document.addEventListener('mousemove', function(e){ XE._mx=e.clientX; XE._my=e.clientY; }, true); } }catch(_){}   // [I] son fare konumu: tıklama->render sonrası kenar oklarını/yığınlarını yeniden belirt (fare oradaysa sönmesin)
  XE._ogeListe = function(){   // [BİRLEŞİK] rapordaki TÜM öğeler sırayla (bölüm + çizim, ayrımsız) -> tam ekran/çizim gezinmesi ortak
    var B=XE.belge.birimler||[], L=[];
    for(var i=0;i<B.length;i++){ var it=B[i].item; if(!it) continue; var _p=-1; if(it.parcalar){ for(var j=0;j<it.parcalar.length;j++){ if(it.parcalar[j]&&it.parcalar[j].cizimKagidi){ _p=j; break; } } } L.push({ bi:i, cizim:(_p>=0), pp:(_p>=0?_p:0), link:(it.link||null) }); }
    return L;
  };
  var _ekleMenuEl=null;
  function _ekleDisTik(e){ if(_ekleMenuEl && !(e.target.closest && e.target.closest('.ed-ekle-menu'))) _ekleMenuKapat(); }
  function _ekleMenuKapat(){ if(_ekleMenuEl && _ekleMenuEl.parentNode) _ekleMenuEl.parentNode.removeChild(_ekleMenuEl); _ekleMenuEl=null; try{ document.removeEventListener('mousedown', _ekleDisTik, true); window.removeEventListener('scroll', _ekleMenuKapat, true); }catch(_){} }
  XE._ekleMenuAc = function(x, y, cb){   // [EKLE MENÜSÜ] (x,y) yakınında "Bölüm/Çizim" seçimi (gövdeye fixed); cb.bolum()/cb.cizim() çağrılır. Tam ekran odağı + çizim editörü ORTAK.
    _ekleMenuKapat();
    var p=document.createElement('div'); p.className='ed-ekle-menu';
    p.innerHTML='<button type="button" data-t="bolum"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="4" y1="6" x2="16" y2="6"/><line x1="4" y1="10" x2="13" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/></svg> Bölüm</button>'
      +'<button type="button" data-t="cizim"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M4 13l3.5-3 2.5 2 2.5-2 3 2.5"/></svg> Not</button>';
    document.body.appendChild(p); _ekleMenuEl=p;
    var vw=window.innerWidth||800, vh=window.innerHeight||600, pw=p.offsetWidth, ph=p.offsetHeight;
    p.style.left=Math.round(Math.min(Math.max(6,x), vw-pw-6))+'px'; p.style.top=Math.round(Math.min(Math.max(6,y), vh-ph-6))+'px';
    p.addEventListener('mousedown', function(e){ var b=e.target.closest && e.target.closest('button'); if(!b) return; e.preventDefault(); e.stopPropagation(); var t=b.getAttribute('data-t'); _ekleMenuKapat(); try{ if(t==='bolum'){ if(cb.bolum) cb.bolum(); } else { if(cb.cizim) cb.cizim(); } }catch(_){} });
    setTimeout(function(){ try{ document.addEventListener('mousedown', _ekleDisTik, true); window.addEventListener('scroll', _ekleMenuKapat, true); }catch(_){} }, 0);
  };
  function _tamEkleMenu(anchor, taraf){   // [TAM EKRAN] kenar "+": taraf='once'(ilk öğenin ÖNÜ) | 'sonra'(son öğenin ARDI) -> Bölüm/Çizim menüsü
    if(XE._tamBi==null) return; var B=XE.belge.birimler||[], b=B[XE._tamBi]; if(!b||!b.item) return;
    var afterUid = (taraf==='sonra') ? (b.item.uid||'') : ((XE._tamBi>0 && B[XE._tamBi-1] && B[XE._tamBi-1].item)?(B[XE._tamBi-1].item.uid||''):'');
    var r=anchor.getBoundingClientRect();
    XE._ekleMenuAc(taraf==='sonra'?(r.left-130):(r.right+6), r.top, {
      bolum:function(){ XE._tamEkranKapat(); try{ XE._bolumEkle(afterUid); }catch(_){} },
      cizim:function(){ XE._tamEkranKapat(); try{ XE._cizimKagidiEkleVeAc(afterUid); }catch(_){} }
    });
  }
  function _tamEkle(taraf, tip){   // [TAM EKRAN KENAR EKLE] menüsüz DOĞRUDAN ekleme (tek tık): taraf='once'(başa)|'sonra'(ardına), tip='bolum'|'cizim'. Ekleme sonrası ODAKTA KAL (ana editöre atma / flash yok).
    if(XE._tamBi==null) return; var B=XE.belge.birimler||[], b=B[XE._tamBi]; if(!b||!b.item) return;
    var afterUid = (taraf==='sonra') ? (b.item.uid||'') : ((XE._tamBi>0 && B[XE._tamBi-1] && B[XE._tamBi-1].item)?(B[XE._tamBi-1].item.uid||''):'');
    if(tip==='bolum'){   // [G FIX] bölüm ekle -> odak modunu KAPATMA (XE._bolumEkle fresh DEĞİL -> _tamLink korunur, rebuild sırasında mevcut öğe odakta kalır), sonra YENİ bölüme odaklan
      (async function(){ var lk=null; try{ lk=await XE._bolumEkle(afterUid); }catch(_){}
        if(lk){ var BB=XE.belge.birimler||[]; for(var i=0;i<BB.length;i++){ if(BB[i].item && BB[i].item.link===lk){ try{ XE._tamEkranAc(i); }catch(_){} return; } } }
        try{ XE._tamEkranKapat(); }catch(_){} })();   // yeni bölüm bulunamazsa güvenli çıkış
      return;
    }
    // [H FIX] çizim ekle -> FLASH YOK: odak modunu kapatma, çizim overlay basınca (örtüşme, XE._ckEski) kaldır
    (async function(){ var lk=null; try{ lk=await XE._cizimKagidiEkle(afterUid); }catch(_){}
      if(!lk){ try{ XE._tamEkranKapat(); }catch(_){} return; }
      try{ var _ke={ kapat:function(){ try{ XE._tamEkranKapat(); }catch(_){} } }; _ke.t=setTimeout(function(){ if(XE._ckEski===_ke){ XE._ckEski=null; try{ _ke.kapat(); }catch(_){} } }, 6000); XE._ckEski=_ke; }catch(_){}
      try{ var LL=XE._ckListe(); for(var i=0;i<LL.length;i++){ if(LL[i].link===lk){ XE._cizimKagidiAc(LL[i].bi, LL[i].pp); return; } } }catch(_){}
      try{ XE._tamEkranKapat(); }catch(_){} })();
  }
  function _tamKaydetGuncelle(){ try{ var b=document.getElementById('ed-tam-kaydet'); if(b) b.classList.toggle('ed-gd-soluk', !XE._dirty); }catch(_){} }   // [TAM EKRAN KAYDET SOLUK] kaydedilecek değişiklik (XE._dirty) yoksa Kaydet soluk (çizim .ed-gd-soluk gibi)
  function _tamGit(yon){   // odak modunda birleşik listede prev(-1)/next(+1); _tamEkranAc hedefe göre dağıtır (çizim->editör, bölüm->odak)
    if(XE._tamBi==null) return; var L=XE._ogeListe(), ci=-1; for(var i=0;i<L.length;i++){ if(L[i].bi===XE._tamBi){ ci=i; break; } }
    if(ci<0) return; var ni=ci+yon; if(ni<0||ni>=L.length) return; try{ XE._tamEkranAc(L[ni].bi); }catch(_){}
  }
  function _tamOkKur(){   // odak modu birleşik gezinme okları (bir kez) — çizim pager'ı gibi kenar-sekmesi, fare kenar+dikey-orta
    var m=document.getElementById('editorModal'); if(!m || m.__tamOk) return; m.__tamOk=true;
    function mk(cls,lbl,d){ var b=document.createElement('button'); b.type='button'; b.className='ed-tek-ok '+cls; b.setAttribute('aria-label',lbl); b.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'; m.appendChild(b); return b; }
    var sol=mk('ed-tek-ok-sol','Önceki öğe','M15 5l-7 7 7 7'), sag=mk('ed-tek-ok-sag','Sonraki öğe','M9 5l7 7-7 7');
    m.__tamSol=sol; m.__tamSag=sag;
    // [TAM EKRAN KENAR EKLE] ilk öğe sol / son öğe sağ kenarda MENÜSÜZ doğrudan ekleme yığını: Bölüm (mavi) + Çizim (yeşil) ayrı butonlar (ana editör gibi, tek tık ekler)
    function mkEkle(cls, taraf){
      var d=document.createElement('div'); d.className='ed-tek-ekle '+cls+' yok';
      var bb=document.createElement('button'); bb.type='button'; bb.className='ekb'; bb.title='Bölüm ekle'; bb.setAttribute('aria-label','Bölüm ekle'); bb.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="4" y1="6" x2="16" y2="6"/><line x1="4" y1="10" x2="13" y2="10"/><line x1="4" y1="14" x2="16" y2="14"/></svg>';
      var cc=document.createElement('button'); cc.type='button'; cc.className='ekc'; cc.title='Not ekle'; cc.setAttribute('aria-label','Not ekle'); cc.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M4 13l3.5-3 2.5 2 2.5-2 3 2.5"/></svg>';
      bb.addEventListener('click', function(){ _tamEkle(taraf,'bolum'); });
      cc.addEventListener('click', function(){ _tamEkle(taraf,'cizim'); });
      d.appendChild(bb); d.appendChild(cc); m.appendChild(d); return d;
    }
    var solEkle=mkEkle('ed-tek-ekle-sol','once'), sagEkle=mkEkle('ed-tek-ekle-sag','sonra');
    m.__tamSolEkle=solEkle; m.__tamSagEkle=sagEkle;
    var sira=document.createElement('div'); sira.id='ed-tam-sira'; sira.title='Anlık sıra: kaçıncı bölüm/not (ana editör sıra numarası / toplam)'; m.appendChild(sira); m.__tamSira=sira;   // [N] sağ altta anlık sıra no
    // [KLAVYE FIX — BANT-PIN] Ayri OPAK tam-ekran backdrop'u BODY'ye ekle (modal disi -> fixed layout-viewport'a oturur). Modal klavye acilinca gorunur banda kuculunce, bant disindaki (iOS form-aksesuar + klavye arkasi) bolgeyi bu backdrop opak kapatir -> arka (ana editor/panel) gorunmez. Gorunurluk CSS kapisiyla (html.x-ed-yaz.x-ed-tam); JS'te goster/gizle gerekmez.
    try{ if(!document.getElementById('ed-tam-backdrop')){ var _bd=document.createElement('div'); _bd.id='ed-tam-backdrop'; (document.body||document.documentElement).appendChild(_bd); } }catch(_){}
    // [TAM EKRAN SAĞ ÜST = ÇİZİM] çizim editörünün sağ üst grubunun (.ed-gd-sag) aynısı: Geri / İleri / Sil (mini) + Vazgeç (gri X) + Kaydet (mavi disket, ico). Butonlar çizim .ed-gd-* sınıflarını kullanır → birebir görünüm. Geri=XE.geriAl, İleri=XE.ileriAl (GENEL undo/redo; _restore fresh değil → odak korunur), Sil=XE._sil(odaklı bölüm; _ciz sonu _tamEkranUygula komşuya odaklar ya da son öğeyse çıkar), Vazgeç/Kaydet=odaktan çık (bölüm oto-kaydedilir).
    var sagG=document.createElement('div'); sagG.id='ed-tam-sag';
    function _tmk(id,cls,lbl,ttl,svg){ var b=document.createElement('button'); b.type='button'; b.id=id; b.className=cls; b.setAttribute('aria-label',lbl); b.title=ttl; b.innerHTML=svg; sagG.appendChild(b); return b; }
    var geri=_tmk('ed-tam-geri','ed-gd-mini','Geri al','Geri al (Ctrl+Z)','<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5h7a4 4 0 1 1 0 8H8.5"/><path d="M7.5 4.5l-3 3 3 3"/></svg>');
    var ileri=_tmk('ed-tam-ileri','ed-gd-mini','İleri al','İleri al (Ctrl+Y)','<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 7.5h-7a4 4 0 1 0 0 8h3"/><path d="M12.5 4.5l3 3-3 3"/></svg>');
    var sil=_tmk('ed-tam-sil','ed-gd-mini','Bölümü sil','Bu bölümü sil','<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h12"/><path d="M8 6V4h4v2"/><path d="M6 6l.7 10a1 1 0 0 0 1 .95h4.6a1 1 0 0 0 1-.95L15 6"/><path d="M9 9.5v4M11 9.5v4"/></svg>');
    var kyd=_tmk('ed-tam-kaydet','ed-gd-btn ed-gd-ico ed-gd-kaydet ed-gd-onayla','Onayla','Onayla (bitir)','<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5l3.5 3.5 7.5-8.5"/></svg>');   // [OTO-KAYIT] Vazgeç (X) KALDIRILDI (bölüm oto-kaydedilir); Kaydet -> "Onayla" (tik) = odaktan çık
    m.appendChild(sagG);
    geri.addEventListener('click', function(){ try{ XE.geriAl(); }catch(_){} });
    ileri.addEventListener('click', function(){ try{ XE.ileriAl(); }catch(_){} });
    sil.addEventListener('click', function(){ if(XE._tamBi==null) return;   // [SİL] silmeden ÖNCE komşunun LINK'ini _tamLink'e koy -> silme+rebuild sonrası _tamEkranUygula komşuya odaklar (komşu çizimse F-fix editörü açar, odak modunda yanlış göstermez)
      try{ var L=XE._ogeListe(), ci=-1; for(var i=0;i<L.length;i++){ if(L[i].bi===XE._tamBi){ ci=i; break; } }
        var nb=(ci>=0)?((ci<L.length-1)?L[ci+1]:(ci>0?L[ci-1]:null)):null; XE._tamLink=(nb?nb.link:null); }catch(_){}
      try{ XE._sil(XE._tamBi); }catch(_){} });
    kyd.addEventListener('click', function(){ XE._tamEkranKapat(); });   // [OTO-KAYIT] Onayla = odaktan çık (oto-kaydedildi); eski ayrı Vazgeç (cik) kaldırıldı
    try{ var _pmc=m.querySelector('.preview-modal-content'); if(_pmc && _pmc.parentNode===m && _pmc.previousElementSibling!==sagG){ m.insertBefore(sagG, _pmc); } }catch(_){}   // [iOS AKIS] #ed-tam-sag'i modalin DOGRUDAN cocugu .preview-modal-content ONUNE al (DOM-ilk = order onurlanmasa bile UST; cizim fix mantigi). NOT: .preview-body degil (o pmc ICINDE, modalin dogrudan cocugu DEGIL). Desktop'ta #ed-tam-sag absolute -> DOM konumu gorunumu etkilemez
    try{ _geriBtnGuncelle(); }catch(_){}
    sol.addEventListener('click', function(){ _tamGit(-1); }); sag.addEventListener('click', function(){ _tamGit(1); });   // [TAM EKRAN] oklar artık YALNIZ gezinme (ekleme kenar yığınına taşındı)
    function _tamReveal(cx, cy){ if(!m.classList.contains('ed-tek-oge')) return; var r=m.getBoundingClientRect(), mx=(cx||0)-r.left, my=(cy||0)-r.top, w=r.width||1, h=r.height||1, z=Math.max(80,Math.min(160,w*0.09)); var yOk=Math.abs(my-h/2)<h*0.4, solG=(yOk&&mx<z), sagG=(yOk&&mx>w-z); sol.classList.toggle('gorunur', solG); solEkle.classList.toggle('gorunur', solG); sag.classList.toggle('gorunur', sagG); sagEkle.classList.toggle('gorunur', sagG); }
    m.__tamReveal=_tamReveal;   // [I] render sonrası (gezinme/ekleme) son fare konumuyla yeniden belirt
    m.addEventListener('mousemove', function(e){ _tamReveal(e.clientX, e.clientY); });
    m.addEventListener('mouseleave', function(){ [sol,sag,solEkle,sagEkle].forEach(function(el){ el.classList.remove('gorunur'); }); });
  }
  XE._tamEkranUygula = function(){
    var m=document.getElementById('editorModal'), root=document.getElementById('editor-root'); if(!m||!root) return;
    _tamOkKur();
    root.querySelectorAll('.ed-card.ed-tek').forEach(function(c){ c.classList.remove('ed-tek'); });
    root.querySelectorAll('.ed-tam-btn').forEach(function(b){ b.innerHTML=_tamIkon(false); b.title='Tam ekranda düzenle'; });
    // [LİNK-TABANLI ODAK] index değil LINK ile çöz: ekleme/silme sonrası index kayar -> _tamLink güncel index'i bulur (index-taban eski/kayan karta odaklanıyordu)
    if(XE._tamLink){ var _BB=XE.belge.birimler||[], _rb=-1; for(var _z=0;_z<_BB.length;_z++){ if(_BB[_z].item && _BB[_z].item.link===XE._tamLink){ _rb=_z; break; } } XE._tamBi=(_rb>=0?_rb:null); if(_rb<0) XE._tamLink=null; }
    if(XE._tamBi==null){ try{ document.documentElement.classList.remove('x-ed-tam'); }catch(_){} m.classList.remove('ed-tek-oge'); return; }
    var card=root.querySelector('.ed-card[data-i="'+XE._tamBi+'"]');
    if(!card){ XE._tamBi=null; XE._tamLink=null; try{ document.documentElement.classList.remove('x-ed-tam'); }catch(_){} m.classList.remove('ed-tek-oge'); return; }   // öğe gitti -> çık
    // [F FIX] odaklı öğe artık ÇİZİM (ör. bölüm silinince çizim komşusu buraya kaydı) -> odak modunda GÖSTERME (metin şeridi + çizim kartı = yanlış), çizim editörünü aç
    try{ var _fb=(XE.belge.birimler||[])[XE._tamBi], _fpp=-1; if(_fb&&_fb.item&&_fb.item.parcalar){ for(var _fq=0;_fq<_fb.item.parcalar.length;_fq++){ if(_fb.item.parcalar[_fq]&&_fb.item.parcalar[_fq].cizimKagidi){ _fpp=_fq; break; } } }
      if(_fpp>=0){ var _fbi=XE._tamBi; XE._tamBi=null; XE._tamLink=null; try{ document.documentElement.classList.remove('x-ed-tam'); }catch(_){} m.classList.remove('ed-tek-oge'); XE._cizimKagidiAc(_fbi,_fpp); return; } }catch(_){}
    card.classList.add('ed-tek'); m.classList.add('ed-tek-oge'); try{ document.documentElement.classList.add('x-ed-tam'); }catch(_){}   // [KLAVYE FIX] html.x-ed-tam = bolum tam-ekran AKTIF -> backdrop CSS kapisi (x-ed-yaz + x-ed-tam) bunu bekler
    var b=card.querySelector('.ed-tam-btn'); if(b){ b.innerHTML=_tamIkon(true); b.title='Tam ekrandan çık'; }
    try{ var L=XE._ogeListe(), ci=-1; for(var _i=0;_i<L.length;_i++){ if(L[_i].bi===XE._tamBi){ ci=_i; break; } }   // [BİRLEŞİK] ilk öğe sol / son öğe sağ kenar = EKLEME yığını (Bölüm/Çizim); ortada prev/next oku
      var _nav=function(el, prev){ if(!el) return; el.classList.remove('ekle'); el.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+(prev?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>'; };
      if(m.__tamSira){ m.__tamSira.textContent=(ci+1)+' / '+L.length; }   // [N] sağ-alt anlık sıra no = ana editör sıra numarası / toplam
      var solEk=(ci<=0), sagEk=(ci>=L.length-1);   // sol ilk öğede / sağ son öğede = ekleme kenarı (menüsüz Bölüm+Çizim), değilse gezinme oku
      if(m.__tamSol){ m.__tamSol.classList.toggle('yok', solEk); if(!solEk) _nav(m.__tamSol, true); }
      if(m.__tamSag){ m.__tamSag.classList.toggle('yok', sagEk); if(!sagEk) _nav(m.__tamSag, false); }
      if(m.__tamSolEkle){ m.__tamSolEkle.classList.toggle('yok', !solEk); }
      if(m.__tamSagEkle){ m.__tamSagEkle.classList.toggle('yok', !sagEk); }
    }catch(_){}
    try{ _tamKaydetGuncelle(); }catch(_){}   // [TAM EKRAN KAYDET SOLUK] odak uygulanınca Kaydet durumunu da güncelle
    try{ if(m.__tamReveal && XE._mx!=null) m.__tamReveal(XE._mx, XE._my); }catch(_){}   // [I] gezinme/ekleme render sonrası: fare hâlâ kenardaysa oklar/yığınlar sönük kalmasın
  };
  XE._tamEkranAc = function(bi){
    var B=XE.belge.birimler||[], b=B[bi]; if(!b||!b.item) return;
    var it=b.item, _pp=-1; if(it.parcalar){ for(var _j=0;_j<it.parcalar.length;_j++){ if(it.parcalar[_j]&&it.parcalar[_j].cizimKagidi){ _pp=_j; break; } } }
    if(_pp>=0){   // [TİTREME FIX] çizim öğesine geç: odak modunu HEMEN kapatma -> çizim overlay basınca (_cizimKagidiAc onload çift-rAF XE._ckEski.kapat) kaldır = ana liste bir kare bile görünmez (örtüşme, çizim↔çizim ile aynı mekanizma)
      try{ var _ke={ kapat:function(){ try{ XE._tamEkranKapat(); }catch(_){} } }; _ke.t=setTimeout(function(){ if(XE._ckEski===_ke){ XE._ckEski=null; try{ _ke.kapat(); }catch(_){} } }, 6000); XE._ckEski=_ke; }catch(_){}
      try{ XE._cizimKagidiAc(bi,_pp); }catch(_){ try{ XE._tamEkranKapat(); }catch(_){} }
      return;
    }
    if(XE._tamBi===bi){ XE._tamEkranKapat(); return; }                 // toggle -> çık
    XE._tamBi=bi; XE._tamLink=(it.link||null); XE._tamEkranUygula();   // [LİNK-TABANLI ODAK] odaklı öğe kimliği linkle tutulur (index kaysa da bulunur)
    try{ var pb=document.querySelector('#editorModal .preview-body'); if(pb) pb.scrollTop=0; }catch(_){}
  };
  XE._tamEkranKapat = function(){ var _git=XE._tamBi; XE._tamBi=null; XE._tamLink=null; XE._tamEkranUygula(); if(_git!=null){ try{ XE._bolumeGit(_git, true); }catch(_){ } } };   // [ÇIKINCA O BÖLÜME DÖN] oklarla gelinen bölüme kaydır (başa atma)
  try{ if(!window.__tamEscKur){ window.__tamEscKur=true; document.addEventListener('keydown', function(e){
    if(document.getElementById('ed-gd-ov')) return;   // çizim editörü açık -> onun kendi klavye handler'ı ele alır
    var _lbAcik=document.getElementById('ed-lightbox'); if(_lbAcik && _lbAcik.classList.contains('acik')) return;   // [LIGHTBOX] görsel önizleme açıksa ESC/oklar ONA ait -> tam ekranı kapatma (stopPropagation YOK -> event bubble'da lightbox handler'ına gider, resmi kapatır)
    if(XE._tamBi==null) return;                        // bölüm tam ekran değil
    if(e.key==='Escape'){ e.stopPropagation(); XE._tamEkranKapat(); return; }
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){   // [L] sayfa dışı (metin alanı DEĞİL) iken ok tuşlarıyla önceki/sonraki öğeye geç (uçta pasif; _tamGit sınır kontrollü)
      var ae=document.activeElement; if(ae && (ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.isContentEditable)) return;   // metin alanında ok normal çalışsın (navigasyon yapma)
      e.preventDefault(); if(e.key==='ArrowLeft') _tamGit(-1); else _tamGit(1);
    }
  }, true); } }catch(_){}

  // Parçayı 'from' konumundan 'to' konumuna taşı (aynı kart).
  XE._parcaTasi = function(i, from, to){
    var b=XE.belge.birimler[i]; if(!b||!b.item||!b.item.parcalar) return;
    var a=b.item.parcalar; if(from<0||from>=a.length) return;
    var t=to; if(from<t) t--; if(t<0) t=0; if(t>a.length-1) t=a.length-1;   // kaldırma SONRASI son indeks
    if(t===from){ return; }   // [6] no-op: aynı konuma bırakma -> undo adımı ekleme
    XE._pushUndo();
    var el=a.splice(from,1)[0];
    a.splice(t,0,el); XE._ovSet(i); XE._ciz();
  };

  // [TEPSİYE TAŞI] Bölümü (TÜM içeriğiyle: başlık/metin/link/görsel parçaları) Yakalama Tepsisine taşır + bölümü
  // rapordan siler. Tepsi öğesine 'oge' = bölümün TAM item kopyası (parcalar + görseller SATIR-İÇİ, override'lar)
  // konur; vitrin b64 = ilk görsel. XE._sil XLocalImages'ten sildiği için görselleri ÖNCE satır-içi al. Geri-commit
  // (drag-drop / Rapor Oluştur) 'oge' varsa bölümü overlay ile AYNEN kurar.
  // [TEPSİYE PUSH] it(bölüm item)'ten oge kurar (overlay'den parçalar + görseller satır-içi) + BOŞ değilse tepsiye
  // push eder. Döner: true=push edildi, false=boş (gönderilmez). dock-göster/sil çağırMAZ (çağıran yapar).
  XE._bolumTepsiyePush = function(it){
    if(!it) return false;
    var oge; try{ oge=JSON.parse(JSON.stringify(it)); }catch(_){ oge=null; } if(!oge) return false;
    var link=it.link||'';
    try{ var _ov=ovStore().byLink[ovKey(link)]; if(_ov){
      if(_ov.parcalar && _ov.parcalar.length) oge.parcalar=JSON.parse(JSON.stringify(_ov.parcalar));
      if(_ov.h2!=null) oge.h2_override=_ov.h2; if(_ov.h2sil) oge.h2_sil=1; if(_ov.grup!=null) oge.group_override=_ov.grup;
      if(_ov.h1over!=null) oge.h1_override=_ov.h1over; if(_ov.h1ov) oge.h1_ov=_ov.h1ov; if(_ov.h2ov) oge.h2_ov=_ov.h2ov;
    } }catch(_){}
    var prim=''; try{ if(window.XLocalImages && window.XLocalImages.getBase64 && link){ prim=window.XLocalImages.getBase64(link)||''; } }catch(_){}
    if(!prim) prim=it.image_b64||'';
    if(prim){ oge.image_b64=prim; oge.image_mime=it.image_mime||'image/png'; }
    var gh={}; try{ gh=edGorselHarita(it)||{}; }catch(_){}
    if(oge.parcalar){ for(var k=0;k<oge.parcalar.length;k++){ var p=oge.parcalar[k]; if(p && p.tur==='gorsel' && !p.b64){ var g=gh[k]; if(g && g.b64){ p.b64=g.b64; p.mime=g.mime||p.mime||'image/png'; } } } }
    var vb='', vm='image/png';
    if(oge.parcalar){ for(var k2=0;k2<oge.parcalar.length;k2++){ var pp=oge.parcalar[k2]; if(pp && pp.tur==='gorsel' && pp.b64){ vb=pp.b64; vm=pp.mime||'image/png'; break; } } }
    if(!vb && prim){ vb=prim; vm=oge.image_mime||'image/png'; }
    var _bosMu=true;
    if(oge.title && String(oge.title).trim()) _bosMu=false;
    if(_bosMu && oge.image_b64) _bosMu=false;
    if(_bosMu && oge.parcalar){ for(var _bi=0;_bi<oge.parcalar.length;_bi++){ var _bp=oge.parcalar[_bi]; if(!_bp) continue;
      if(_bp.tur==='gorsel' && _bp.b64){ _bosMu=false; break; }
      if(_bp.tur==='metin' && _bp.metin && String(_bp.metin).replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').trim()){ _bosMu=false; break; }
      if(_bp.tur==='link' && _bp.url && String(_bp.url).trim()){ _bosMu=false; break; }
      if(_bp.tur==='baslik' && _bp.metin && String(_bp.metin).trim()){ _bosMu=false; break; }
    } }
    if(_bosMu) return false;   // [BOŞ BÖLÜM] hiç içerik yok -> gönderilmez
    try{ window.__xPdfYakTepsi=window.__xPdfYakTepsi||[]; window.__xPdfYakTepsi.push({ b64:vb, mime:vm, title:(it.title!=null?String(it.title):''), link:link, sec:true, oge:oge }); }catch(_){}
    return true;
  };
  function _tepsiDockGoster(){ try{ if(window.__xYak && window.__xYak.ciz){ var dk=document.querySelector('.ed-yak-dock'); if(dk) dk.style.display='flex'; window.__xYak.ciz(); } }catch(_){} }
  XE._tepsiyeTasi = async function(bi){
    var B=XE.belge.birimler||[]; if(bi<0||bi>=B.length) return;
    var it=B[bi]&&B[bi].item;
    if(!XE._bolumTepsiyePush(it)){ try{ if(window.showToast) window.showToast('Boş bölüm Rafa gönderilemez.','warning'); }catch(_){} return; }
    _tepsiDockGoster();
    try{ await XE._sil(bi); }catch(_){}
    try{ if(window.showToast) window.showToast('Bölüm Taslak Rafına taşındı — içeriği korundu.','success'); }catch(_){}
  };
  // [RAFA KOPYALA] Taşıma ile AYNI motor (_bolumTepsiyePush derin-kopya yapar) ama _sil YOK -> bölüm raporda KALIR.
  XE._tepsiyeKopyala = async function(bi){
    var B=XE.belge.birimler||[]; if(bi<0||bi>=B.length) return;
    var it=B[bi]&&B[bi].item;
    if(!XE._bolumTepsiyePush(it)){ try{ if(window.showToast) window.showToast('Boş bölüm Rafa gönderilemez.','warning'); }catch(_){} return; }
    _tepsiDockGoster();
    try{ if(window.showToast) window.showToast('Bölüm Taslak Rafına kopyalandı — bölüm raporda kaldı.','success'); }catch(_){}
  };
  // [RAFA GÖNDER MENÜSÜ] ed-tepsiye butonuna tıkla -> asagi acilir menu: Kopyala (bolum raporda kalir) + Tasi (bolum silinir). YALNIZ SVG ikon + title (tooltip).
  XE._tepsiMenuKapat = function(){
    try{ if(XE.__tepsiMenu){ XE.__tepsiMenu.remove(); XE.__tepsiMenu=null; } }catch(_){}
    if(XE.__tepsiMenuDoc){ try{ document.removeEventListener('mousedown', XE.__tepsiMenuDoc, true); window.removeEventListener('scroll', XE.__tepsiMenuDoc, true); window.removeEventListener('resize', XE.__tepsiMenuDoc, true); }catch(_){} XE.__tepsiMenuDoc=null; }
    if(XE.__tepsiMenuKey){ try{ document.removeEventListener('keydown', XE.__tepsiMenuKey, true); }catch(_){} XE.__tepsiMenuKey=null; }
  };
  XE._tepsiMenuAc = function(btn, bi){
    XE._tepsiMenuKapat();
    var KOP='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="8.5" height="8.5" rx="1.6"/><rect x="4" y="4" width="8.5" height="8.5" rx="1.6"/></svg>';
    var TAS='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="8.5" height="8.5" rx="1.6"/><path d="M4 12.5V5.6A1.6 1.6 0 0 1 5.6 4h6.9"/></svg>';
    var m=document.createElement('div'); m.className='ed-tepsi-menu';
    m.innerHTML='<button class="ed-tepsi-opt" data-act="kopya" data-tip="Rafa kopyala — bölüm raporda KALIR, içeriği Taslak Rafına kopyalanır" aria-label="Rafa kopyala">'+KOP+'</button>'
      +'<button class="ed-tepsi-opt" data-act="tasi" data-tip="Rafa taşı — bölüm SİLİNİR, içeriği Taslak Rafına taşınır" aria-label="Rafa taşı">'+TAS+'</button>';
    document.body.appendChild(m); XE.__tepsiMenu=m;
    var r=btn.getBoundingClientRect(), vw=window.innerWidth||800, vh=window.innerHeight||600;
    m.style.left=Math.round(Math.max(6, Math.min(r.left, vw-m.offsetWidth-6)))+'px';
    var top=r.bottom+4; if(top+m.offsetHeight>vh-6) top=Math.max(6, r.top-m.offsetHeight-4);
    m.style.top=Math.round(top)+'px';
    m.addEventListener('mousedown', function(e){ var o=e.target.closest&&e.target.closest('.ed-tepsi-opt'); if(!o) return; e.preventDefault(); e.stopPropagation(); var act=o.getAttribute('data-act'); XE._tepsiMenuKapat(); if(act==='kopya'){ XE._tepsiyeKopyala(bi); } else { XE._tepsiyeTasi(bi); } });
    XE.__tepsiMenuDoc=function(e){ if(!XE.__tepsiMenu) return; if(e.type==='mousedown' && e.target.closest && (e.target.closest('.ed-tepsi-menu')||e.target.closest('.ed-tepsiye'))) return; XE._tepsiMenuKapat(); };
    XE.__tepsiMenuKey=function(e){ if(e.key==='Escape') XE._tepsiMenuKapat(); };
    setTimeout(function(){ try{ document.addEventListener('mousedown', XE.__tepsiMenuDoc, true); window.addEventListener('scroll', XE.__tepsiMenuDoc, true); window.addEventListener('resize', XE.__tepsiMenuDoc, true); document.addEventListener('keydown', XE.__tepsiMenuKey, true); }catch(_){} }, 0);
  };
  // [GALERİ] Birden çok bölümü (kart/küme) tepsiye taşı: boşları atla, dolu olanları push + _galSmoothSil ile sil (Geri Al'lı).
  XE._tepsiyeTasiCoklu = async function(units){
    if(!units || !units.length) return;
    var gonder=[]; for(var _gi=0;_gi<units.length;_gi++){ var u=units[_gi]; if(u && u.item && XE._bolumTepsiyePush(u.item)) gonder.push(u); }
    if(!gonder.length){ try{ if(window.showToast) window.showToast('Boş bölüm(ler) Rafa gönderilemez.','warning'); }catch(_){} return; }
    _tepsiDockGoster();
    try{ XE._galSmoothSil(gonder); }catch(_){}
    try{ if(window.showToast) window.showToast(gonder.length+' bölüm Taslak Rafına taşındı.','success'); }catch(_){}
  };
  try{ window.__xEdTepsiyeTasi = XE._tepsiyeTasi; }catch(_){}
  try{ window.__xEdTepsiyeTasiCoklu = XE._tepsiyeTasiCoklu; }catch(_){}
  XE._sil = async function(i){
    var B=XE.belge.birimler||[]; if(i<0||i>=B.length) return;
    XE._pushUndo();
    var it=B[i].item;
    XE._dirty=true;   // E1: silme de değişikliktir
    // [VERİ KAYBI FİX] Bu SON bölümse silmek raporu BOŞALTIR. XE._sil, deleteManualItem'ın remaining===0
    // açık-boşaltma onayını ATLIYORDU -> boş-ezme koruması boş kaydı engelleyip silmeyi GERİ ALIYORDU
    // (kullanıcı: tek bölümü sildim, galeride + aç-kapa'da GERİ GELDİ). Son bölümde onayı ver. (_sonOge yanlış
    // pozitifi zararsız: onay yalnız BOŞ build'e izin verir; içerik varsa boş build olmaz.)
    var _sonOge = (B.length === 1);
    function _bosaltOnay(){ if(_sonOge && window.xBosaltOnayVer){ try{ window.xBosaltOnayVer(); }catch(e){} } }
    if(it && it.manual){   // #2: manuel blok -> __xManualClusters'tan çıkar
      var mc=manuelStore(); for(var m=0;m<mc.length;m++){ if(mc[m].item.uid===it.uid){ mc.splice(m,1); break; } }
      _bosaltOnay();
      XE._yenidenPlanla(); return;
    }
    var idx=(it && it.index);
    if(idx!=null){
      // Havuz tabanlı öğe: SUNUCUDAN da sil (yoksa Kaydet/Önizle havuzu okuyunca öğe GERİ GELİR).
      _busy=true;   // [5] uçuştayken geri/ileri reddedilsin
      try{
        try{ await fetch('/api/manual/delete/'+idx, { method:'POST' }); }catch(e){}
        try{ if(window.XLocalImages && window.XLocalImages.remove && it.link){ window.XLocalImages.remove(it.link); } }catch(e){}
        _bosaltOnay();   // son havuz öğesi silindi -> boş kayda izin
        await XE.ac({});   // havuz yeniden indexlendi -> taze havuzdan kur (indexler güncel kalsın)
      } finally { _busy=false; }
      return;
    }
    // Havuz tabanlı değil (Word Düzenle dış öğeleri) -> yalnız bellekten çıkar.
    var kalan=[], j; for(j=0;j<B.length;j++){ if(j!==i && B[j].item) kalan.push(B[j].item); }
    _bosaltOnay();
    _busy=true; try{ await XE.ac({ items: kalan }); } finally { _busy=false; }
  };

  XE._kaydir = function(idx){
    var root=document.getElementById('editor-root'); if(!root) return;
    var B=XE.belge.birimler||[], hedef=-1, i;
    for(i=0;i<B.length;i++){ if(B[i].item && B[i].item.index===idx){ hedef=i; break; } }
    if(hedef<0) hedef=Math.max(0, Math.min(B.length-1, idx|0));
    // [BAŞLIK ÜST SINIR] bölümün BAŞLIĞI sticky şeridin HEMEN ALTINA gelsin (önceki bölüm görünmesin).
    // Platform başlığı (ed-plat) varsa ondan, yoksa kart (ed-card, başlığı içinde) üstünden hesapla.
    var card=root.querySelector('.ed-plat[data-i="'+hedef+'"]') || root.querySelector('.ed-card[data-i="'+hedef+'"]');
    if(!card) return;
    var pb=document.querySelector('#editorModal .preview-body');
    if(!pb){ card.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    var serit=document.querySelector('#editorModal .ed-serit');
    var seritH=serit?Math.round(serit.getBoundingClientRect().height):92;
    var cardTop=card.getBoundingClientRect().top, pbTop=pb.getBoundingClientRect().top;
    var hedefScroll=Math.max(0, Math.round(pb.scrollTop + (cardTop - pbTop) - seritH - 8));   // başlık şeridin hemen altında (8px nefes)
    pb.scrollTop=hedefScroll;   // ANLIK (smooth bu bağlamda güvenilmez -> kaydırmıyordu)
    try{ XE.__raporKaydirildi=true; }catch(_k){}   // [ACILIS TEPE SABIT] bolume-git = kasitli konum -> fresh-siz re-render tepeye indirmesin
  };

  // [PAYLAS ICERIK SECIMI] bir birimin kimligi (Paylas _paylasBirimListe ile BIREBIR: it.uid||it.link||'b'+i).
  XE._paylasUidOf = function(b, i){ var it = b && b.item; return (it && (it.uid || it.link)) || ('b' + i); };
  // window.__xPaylasFiltre = {uid:true} ise YALNIZ secili birimler; null/undefined ise HEPSI. YALNIZ Paylas uretimi sirasinda set edilir, finally ile temizlenir (_ciz/_yenidenPlanla etkilenmez).
  XE._filtreliBirimler = function(){ var B = (XE.belge.birimler||[]); var f = window.__xPaylasFiltre; if(!f) return B; return B.filter(function(b, i){ return !!f[XE._paylasUidOf(b, i)]; }); };
  // toItems: YALNIZ havuz öğeleri (manuel bloklar hariç -> onlar __birimler ile docx'e gider, gruplamaya girmez).
  XE.toItems = function(){ return XE._filtreliBirimler().map(function(b){ return b.item; }).filter(function(it){ return it && (!it.manual || edManual(it.link)); }); };   // B7: birleşik xmanual:// öğeler gerçek havuz öğesi -> gruplamaya girer; YALNIZ eski (link='') manuel bloklar hariç
  XE.toStyleOpts = function(){ return stilOku(); };
  // #2: docx üretiminde editörün GÖRÜNÜMÜNÜ birebir kullan (manuel bloklar + taşımalar dahil).
  XE.docxOpts = function(){ return Object.assign({}, XE.toStyleOpts(), { __birimler: XE._filtreliBirimler() }); };
  // [5/7/12]: Editör KAPALIYKEN panel Kaydet/İndir için taze birimler kur (canlı belge/DOM'a dokunMADAN):
  // havuz öğelerini planla + overlay (parcalar/h2/grup) geri yükle + eski __xManualClusters bloklarını enjekte et.
  // Böylece eski (link='') manuel bloklar docx'e GİRER (yoksa __birimler'siz plan onları atlar).
  XE.buildBirimler = async function(items, stil){
    var plan = await XE.planGetir(items||null, stil||stilOku());
    var B = (plan && plan.birimler) || [];
    B.forEach(function(b,i){ if(!b || !b.item) return;
      if(!b.item.uid) b.item.uid=((b.item.link||'oge'))+'#'+i;
      parcaKur(b.item);
      var ov=ovStore().byLink[ovKey(b.item.link)];
      if(ov){ if(ov.parcalar && ov.parcalar.length) b.item.parcalar=JSON.parse(JSON.stringify(ov.parcalar)); if(ov.h2!=null && b.h2!=null){ b.item.h2_override=ov.h2; b.h2=ov.h2; } if(ov.grup!=null){ b.item.group_override=ov.grup; } if(ov.h1over!=null){ b.item.h1_override=ov.h1over; if(b.h1!=null) b.h1=ov.h1over; } if(ov.h1ov){ b.item.h1_ov=ov.h1ov; b.h1ov=ov.h1ov; } if(ov.h2ov){ b.item.h2_ov=ov.h2ov; b.h2ov=ov.h2ov; } }
    });
    // XE._manuelEkle ile AYNI enjeksiyon (ama canlı belge yerine bu B dizisi üzerinde).
    var mc=manuelStore();
    mc.forEach(function(entry){ var it=entry.item;
      var birim={ h1:(it.h1_override!=null ? String(it.h1_override) : null), h2:String(it.h2_override!=null ? it.h2_override : ''), item:it, link:'', son:true, manual:true, grup:'m-'+it.uid, grupBaslik:(it.h2_override||'') };   // [MANUEL h1] h1_override -> ed-plat ana başlık (ör. link-raporu hesap başlığı)
      var pos=B.length;
      if(entry.afterUid===''){ pos=0; }
      else { for(var i=0;i<B.length;i++){ if(B[i].item && B[i].item.uid===entry.afterUid){ pos=i+1; break; } } }
      B.splice(pos, 0, birim);
    });
    return B;
  };

  XE.indir = async function(){
    try {
      if(!window.XLocalDocx) throw new Error('x-local-docx.js yüklü değil');
      var blob=await window.XLocalDocx.generateBlob(XE.docxOpts(), XE.toItems());
      var ad=(typeof window.xIndirmeDosyaAdi==='function') ? window.xIndirmeDosyaAdi() : 'GörüntüX.docx';
      var url=URL.createObjectURL(blob); var a=document.createElement('a');
      a.href=url; a.download=ad; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ try{ URL.revokeObjectURL(url); }catch(e){} }, 1500);
      if(typeof window.showToast==='function') window.showToast('Word indirildi: '+ad, 'success');
    } catch(e){ alert('İndirilemedi: '+(e&&e.message||e)); }
  };

  try { console.log('[XEditor] Faz 4c yüklendi (v'+XE.VERSION+').'); } catch(e){}
})();

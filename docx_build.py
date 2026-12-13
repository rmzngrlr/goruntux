# [GORUNTUX] Faz 2: Word/docx uretim yardimcilari (app.py'den cikarildi).
# Saf/durumsuz: app/request/paylasimli-durum kullanmaz. Tek yon import (app.py -> buraya).
import os
import re
import io
from PIL import Image as PILImage
import docx
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls
from docx.opc.constants import RELATIONSHIP_TYPE


# ----------------- DOCX FORMATTING HELPERS -----------------
def hex_to_rgb(hex_str):
    hex_str = hex_str.lstrip('#')
    return RGBColor(int(hex_str[0:2], 16), int(hex_str[2:4], 16), int(hex_str[4:6], 16))
def cizgi_ekle(paragraf):
    pPr = paragraf._p.get_or_add_pPr()
    pBdr = parse_xml(r'<w:pBdr %s><w:bottom w:val="single" w:sz="6" w:space="4" w:color="auto"/></w:pBdr>' % nsdecls('w'))
    pPr.append(pBdr)
def belgenin_fontunu_ayarla(doc_obj, font_name):
    style_normal = doc_obj.styles['Normal']
    style_normal.font.name = font_name
def baslik_formatla(metin):
    if not metin:
        return ""
    # We no longer aggressively add parentheses around @usernames
    metin = re.sub(r'\s+', ' ', metin).strip()
    return metin
def iter_paragraphs_with_hyperlinks(paragraph):
    text = ""
    for child in paragraph._p:
        if child.tag.endswith('r'):
            for t in child.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"):
                if t.text: text += t.text
        elif child.tag.endswith('hyperlink'):
            for t in child.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"):
                if t.text: text += t.text
    return text.strip()
def stili_uygula(run, font_name, size_pt, color_hex, bold=False, italic=False, underline=False):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.font.color.rgb = hex_to_rgb(color_hex)
    run.bold = bold
    run.italic = italic
    run.underline = underline
def link_ekle_hyperlink(paragraf, url, metin, font_name, size_pt, color_hex, underline=False):
    part = paragraf.part
    r_id = part.relate_to(url, RELATIONSHIP_TYPE.HYPERLINK, is_external=True)

    hyperlink = OxmlElement('w:hyperlink')
    hyperlink.set(qn('r:id'), r_id)

    new_run = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')

    c = OxmlElement('w:color')
    c.set(qn('w:val'), color_hex.lstrip('#'))
    rPr.append(c)

    sz = OxmlElement('w:sz')
    sz.set(qn('w:val'), str(size_pt * 2))
    rPr.append(sz)
    szCs = OxmlElement('w:szCs')
    szCs.set(qn('w:val'), str(size_pt * 2))
    rPr.append(szCs)

    rFonts = OxmlElement('w:rFonts')
    rFonts.set(qn('w:ascii'), font_name)
    rFonts.set(qn('w:hAnsi'), font_name)
    rPr.append(rFonts)

    if underline:
        u = OxmlElement('w:u')
        u.set(qn('w:val'), 'single')
        rPr.append(u)

    new_run.append(rPr)

    text_elem = OxmlElement('w:t')
    text_elem.text = metin
    new_run.append(text_elem)

    hyperlink.append(new_run)
    paragraf._p.append(hyperlink)
# --- .docx gorsel olculeri (kullanici karari 2026-07-17) ---
#
# !!! ARTIK JS IKIZI DEGIL - BILEREK AYRISTI (2026-07-17) !!!
# Word'un ASIL uretildigi yol TARAYICI (LOCAL_DOCX_JS). Orasi kullanici istegi uzerine
# SAYFA BAZLI boyutlamaya gecti: sayfalama Word'den devralindi, ayni sayfaya dusen
# gorsellere ORTAK genislik veriliyor (bkz. LOCAL_DOCX_JS ~4270 "SAYFA BAZLI YERLESIM").
# Bu Python yolu ayni seyi YAPAMAZ ve yapmasi da beklenmiyor:
#   - /api/upload/format ("Format Docx" sekmesi) MEVCUT bir .docx'i yeniden bicimlendirir;
#     havuz verisi/en-boy plani yoktur, sayfalamayi yeniden kurmasi ayri bir istir.
#   - /api/manual/generate yalnizca tarayici uretimi HATA VERIRSE devreye giren gorunmez
#     yedektir (xLocalGenEnabled hep true) -> nadir ve "calissin yeter" yolu.
#   - /api/extension/generate_single tek ogedir; eslestirilecek ikinci gorsel yoktur.
# Bu yuzden burasi GORSEL BAZLI basit kuralda birakildi. Iki yol ayni belgeyi ayni
# olcude uretmez; bu bilinen ve kabul edilen fark. Tarayici yolunu degistirirken buraya
# dokunmak GEREKMEZ - ama sunucu yolunun ciktisi "eski duzen" gorunur.
#
# KURAL: GENISLIK-ONCE. Genislik hedefe sabitlenir, yukseklik en-boy oranindan turer
# -> en-boy orani korunur, goruntu esnetilmez, piksel verisi hic islenmez (yalnizca
# Word'un cizim kutusu degisir).
# ONCEKI KURAL YUKSEKLIK-ONCE idi (yukseklik 3.8" herkese sabit, genislik oranla
# degisir): ayni sayfadaki gorsellerin genislikleri 3.8 kata kadar ayrisiyordu
# (olculdu: 524x1180 gonderi karti -> 1.69", 598x250 kisa metin -> 6.50").
#
# TAVAN NEDEN SART: sayfa A4 (11906x16838 twip) + kenar bosluklari (720/1080)
# -> 7.0" x 10.0" kullanilabilir alan. Orani 0.44 olan bir gonderi karti 6" genislikte
# 13.5" yuksek olur, hicbir sayfaya sigmaz. Tavana takilan gorselin genisligi hedeften
# sapar; istek bu yuzden "esit" degil "esit derecesinde yakin".
# 9.0" = 10.0" metin yuksekligi - ~1.0" baslik+link+aralik payi (baslik puntosu
# kullanici tarafindan ayarlanabildigi icin pay genis tutuldu).
#
# HEDEF GENISLIK NEDEN 6.0" (kullanici karari 2026-07-17, "sayfayi taşma olmadan
# doldurabildigimiz kadar dolduralim"): metin alani 7.0" genis; 5.0" hedefte sayfanin
# sag %33'u hep bos kaliyordu. Simulasyon (10 gonderilik temsili karisim) sunu gosterdi:
# hedefi buyutmek EK SAYFAYA MAL OLMUYOR (5.0"->10 sayfa, 7.0"->10 sayfa) cunku uzun
# kartlar zaten YUKSEKLIK tavanina dayali, genisletmek onlara yer ekletmiyor.
#   5.0" -> alan doluluğu %38, genislik farki 1.25x
#   6.0" -> %46, 1.50x   <- secilen orta yol
#   7.0" -> %52, 1.75x
# Doldurma ile genislik esitligi ZIT yonde: tavana dayanmis gorseli genisletmenin tek
# yolu uzatmak, sayfa buna izin vermiyor -> ikisi ayni anda maksimum olamaz.
# (Kenar bosluklarini daraltmak denendi: 0.75"->0.5" doluluğu %52.1 -> %51.9 YAPIYOR,
#  alan buyudukce payda da buyudugu icin ise yaramiyor -> kenar bosluklari degismedi.)
HEDEF_GORSEL_GENISLIK_INCH = 6.0
GORSEL_TAVAN_YUKSEKLIK_INCH = 9.0
def gorsel_ekle_ve_boyutlandir(doc_obj, gorsel_data):
    if not gorsel_data:
        return
    try:
        if isinstance(gorsel_data, str) and os.path.exists(gorsel_data):
            img = PILImage.open(gorsel_data)
            gorsel_input = gorsel_data
        else:
            gorsel_stream = io.BytesIO(gorsel_data)
            img = PILImage.open(gorsel_stream)
            gorsel_stream.seek(0)
            gorsel_input = gorsel_stream
            
        width, height = img.size
        aspect_ratio = width / height
        # GENISLIK-ONCE (bkz. yukaridaki sabitler; JS ikizi imageXml ile ayni kural).
        hedef_genislik_inch = HEDEF_GORSEL_GENISLIK_INCH
        hedef_yukseklik_inch = hedef_genislik_inch / aspect_ratio
        if hedef_yukseklik_inch > GORSEL_TAVAN_YUKSEKLIK_INCH:
            hedef_yukseklik_inch = GORSEL_TAVAN_YUKSEKLIK_INCH
            hedef_genislik_inch = hedef_yukseklik_inch * aspect_ratio
        p_img = doc_obj.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_img.paragraph_format.space_after = Pt(6)
        p_img.add_run().add_picture(gorsel_input, width=Inches(hedef_genislik_inch), height=Inches(hedef_yukseklik_inch))
    except Exception as e:
        print(f"[gorsel_ekle_ve_boyutlandir] Hata: {e}", flush=True)
        try:
            p_img = doc_obj.add_paragraph()
            p_img.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p_img.paragraph_format.space_after = Pt(6)
            if isinstance(gorsel_data, str) and os.path.exists(gorsel_data):
                # Yalnizca genislik verilir -> python-docx yuksekligi orandan hesaplar
                # (zaten genislik-once). Hedef genislige cekildi; tavan yok cunku bu
                # yol sadece olcu okunamadiginda calisan hata yedegi.
                p_img.add_run().add_picture(gorsel_data, width=Inches(HEDEF_GORSEL_GENISLIK_INCH))
            else:
                gorsel_stream = io.BytesIO(gorsel_data)
                p_img.add_run().add_picture(gorsel_stream, width=Inches(HEDEF_GORSEL_GENISLIK_INCH))
        except Exception as inner_e:
            print(f"[gorsel_ekle_ve_boyutlandir] Fallback hatası: {inner_e}", flush=True)

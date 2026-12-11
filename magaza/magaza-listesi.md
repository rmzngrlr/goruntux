# GörüntüX — Chrome Web Store Liste Metni (kopyala-yapıştır)

> Dashboard'daki alanlara bunları yapıştır. Köşeli parantezli yerleri kendine göre doldur.

---

## Ürün adı
```
GörüntüX
```

## Kısa özet (summary — en çok 132 karakter)
```
Sosyal medya gönderilerini (X, Instagram, Facebook, TikTok, YouTube) ekran görüntüsüyle tek tıkla Word raporuna dönüştürün.
```

## Kategori
**Üretkenlik (Productivity)**

## Dil
Türkçe

## Ayrıntılı açıklama
```
GörüntüX, sosyal medya gönderilerini hızlıca derleyip profesyonel bir Word raporuna dönüştürmenizi sağlar.

Nasıl çalışır:
• Beğendiğiniz gönderileri işaretleyin veya bir profilin akışını tarayın.
• GörüntüX her gönderinin ekran görüntüsünü otomatik alır.
• Sonuç, düzenlenebilir bir rapora dönüşür; Word veya PDF olarak indirin.

Desteklenen platformlar: X (Twitter), Instagram, Facebook, TikTok, YouTube.

Özellikler:
• Tek gönderi veya toplu (profil) yakalama
• Dahili rapor editörü (başlık, not, çizim, düzenleme)
• Word (.docx) ve PDF çıktısı
• Gönderi bağlantılarını koruyan temiz raporlar

GörüntüX yalnızca sizin yakalamayı seçtiğiniz herkese açık içerikleri işler. Üçüncü taraf izleyici veya reklam yoktur.
```

## Tek amaç beyanı (Single purpose)
```
GörüntüX'in tek amacı: kullanıcının seçtiği herkese açık sosyal medya gönderilerinin ekran görüntülerini alıp bunları tek bir Word/PDF raporunda derlemektir.
```

## Gizlilik politikası URL'si
```
https://goruntux.rgmedya.tr/gizlilik
```
> `magaza/gizlilik-politikasi.html` dosyasını bu adreste yayınla (aşağıdaki "Sunucu" notuna bak).

---

## İzin gerekçeleri (her izin için "neden" sorulur)

| İzin | Gerekçe (yapıştır) |
|---|---|
| `activeTab` | Kullanıcı yakalamayı başlattığında yalnızca o anki aktif sekmede çalışmak için. |
| `scripting` | Gönderi öğesini sayfada bulup ekran görüntüsü için hazırlamak üzere içerik betiği çalıştırmak için. |
| `tabs` | Toplu (profil) taramada gönderileri sırayla açıp yakalamak ve ilerlemeyi yönetmek için. |
| `storage` | Rapor taslaklarını, işlem kuyruğunu ve kullanıcı ayarlarını cihazda saklamak için. |
| `unlimitedStorage` | Raporlar çok sayıda yüksek çözünürlüklü ekran görüntüsü içerebildiğinden yerel depolama sınırına takılmamak için. |
| `contextMenus` | Sağ-tık menüsünden hızlı yakalama/rapora ekleme seçenekleri sunmak için. |
| `host_permissions: <all_urls>` | Desteklenen platformlar aynı anda birden çok alan adı kullanır (ör. x.com, twitter.com, fbcdn, cdninstagram) ve kullanıcı herhangi bir sayfadan da yakalama yapabildiğinden geniş erişim gerekir. Erişim yalnızca kullanıcı yakalama başlattığında kullanılır; arka planda sayfa içeriği toplanmaz. |

---

## Veri kullanımı beyanı (Data usage — sertifikasyon)

**Topladığınız veri türleri:**
- ☑ **Web sitesi içeriği** (kullanıcının yakaladığı gönderilerin ekran görüntüleri ve bağlantıları)

**Toplamadığınız (işaretleme):** kişisel bilgiler, finansal bilgi, kimlik doğrulama bilgisi, kişisel iletişim, konum, tarama geçmişi, sağlık.

**Üç zorunlu sertifikasyon — üçüne de EVET:**
- ☑ Verileri onaylanan kullanım dışında üçüncü taraflara **satmıyorum**.
- ☑ Verileri eklentinin **temel işlevi dışında** kullanmıyor/aktarmıyorum.
- ☑ Verileri kredi değerliliği / borç verme amacıyla kullanmıyor/aktarmıyorum.

> Not: Yakalanan içerik yalnızca raporu oluşturmak için operatörün **kendi sunucusuna** gider. Bunu beyanda "veri, uygulamanın işlevselliği için aktarılır" olarak belirt.

---

## Görseller (hazırlaman gereken)
- **Mağaza ikonu:** 128×128 (eklentideki `icon128.png` kullanılabilir).
- **Ekran görüntüsü:** en az 1 adet, **1280×800** (veya 640×400). Örn: bir raporun editör görünümü.
- (İsteğe bağlı) Küçük tanıtım görseli 440×280.

---

## Sunucu notu — gizlilik sayfasını yayınlama
`https://goruntux.rgmedya.tr/gizlilik` adresinin çalışması için `gizlilik-politikasi.html`'i sun:
- **Yol A (Flask route):** `app.py`'ye küçük bir route ekle (dosyayı döndürsün) → **docker rebuild** gerekir.
- **Yol B (statik):** Nginx/statik dizine koy (docker gerekmez).

---

## Yayın adımları (özet)
1. `bash magaza/paketle.sh` → temiz zip üret.
2. Gizlilik sayfasını `…/gizlilik` adresinde yayınla.
3. Chrome Web Store Developer Dashboard → **$5** geliştirici kaydı (tek sefer).
4. "Yeni öğe" → zip'i yükle.
5. Liste alanlarını yukarıdaki metinlerle doldur + görselleri ekle + gizlilik URL'si + izin gerekçeleri + veri beyanı.
6. **Görünürlük: "Unlisted" (listelenmemiş)** → yalnız linkle kurulur.
7. Gönder → inceleme (dakikalar–günler) → onay → link hazır.

Sonraki güncellemeler: `manifest.json` sürümünü artır → `paketle.sh` → aynı öğeye yükle → kullanıcılar otomatik güncellenir.
```

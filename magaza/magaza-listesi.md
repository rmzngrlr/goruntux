# GörüntüX — Chrome Web Store Doldurma Rehberi (gerçek dashboard'a göre)

> Zip yüklendi · Uzantı ID: `gdcenhpnjajbkndlpglmofcagfcgdokb` · Durum: Taslak
> Aşağıdakileri **sol menüdeki sekmelere** göre doldur. `*` = zorunlu.

---

## SEKME 1 — "Mağaza girişi"

**Paketteki başlık / Paketteki özet** → bunlar paketten (manifest) gelir, **düzenlenmez**. Dokunma.

### Açıklama\* (boş, 0/16.000 — doldur)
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

### Kategori\*
Şu an **"Geliştirici Araçları"** seçili → **"Üretkenlik"** olarak DEĞİŞTİR. (Yoksa "İş Araçları" / "Araçlar".) Bu bir geliştirici aracı değil.

### Dil\*
**Türkçe** seç.

### Mağaza simgesi\* (128×128)
`x-word/icon128.png` dosyasını yükle (eklentideki ikon).

### Ekran görüntüleri\* (en az 1 — ZORUNLU)
- Boyut: **1280×800** (veya 640×400), JPEG veya 24-bit PNG (alfa kanalsız).
- Öner: bir raporun **editör görünümü** (dolu, temsil edici bir ekran). İstersen 2-3 tane (yakalama + editör + çıktı).

### Tanıtım görselleri (opsiyonel — atlayabilirsin)
- Küçük tanıtım bloğu 440×280, Afiş 1400×560, Tanıtım videosu → hepsi isteğe bağlı, şimdilik boş bırakılabilir.

### Ek alanlar (URL'ler)
- **Ana sayfa URL'si:** `https://goruntux.rgmedya.tr`
- **Destek URL'si:** `https://goruntux.rgmedya.tr`  (ya da `mailto:rg.ramazangurler@gmail.com`)
- **Resmi URL:** boş bırak (Google Search Console ile site sahipliği doğrulaması ister; gerekmez).

### Yetişkinlere yönelik içerik
**Kapalı** bırak (varsayılan).

---

## SEKME 2 — "Gizlilik"  (izin gerekçeleri + veri beyanı burada)

### Tek amaç (Single purpose)
```
GörüntüX'in tek amacı: kullanıcının seçtiği herkese açık sosyal medya gönderilerinin ekran görüntülerini alıp bunları tek bir Word/PDF raporunda derlemektir.
```

### İzin gerekçeleri (HER İZİN AYRI BİR KUTU — tek tek yapıştır, satırları KARIŞTIRMA)

**activeTab:**
```
Kullanıcı yakalamayı başlattığında yalnızca o anki aktif sekmede çalışmak için.
```
**scripting:**
```
Gönderi öğesini sayfada bulup ekran görüntüsü için hazırlamak üzere içerik betiği çalıştırmak için.
```
**tabs:**
```
Toplu (profil) taramada gönderileri sırayla açıp yakalamak ve ilerlemeyi yönetmek için.
```
**storage:**
```
Rapor taslaklarını, işlem kuyruğunu ve kullanıcı ayarlarını cihazda saklamak için.
```
**unlimitedStorage:**
```
Raporlar çok sayıda yüksek çözünürlüklü ekran görüntüsü içerebildiğinden yerel depolama sınırına takılmamak için.
```
**contextMenus:**
```
Sağ-tık menüsünden hızlı yakalama ve rapora ekleme seçenekleri sunmak için.
```

### Ana makine izni gerekçesi (EN ALTTAKİ AYRI KUTU — `<all_urls>` için)
> ⚠ Bu, yukarıdaki izin kutularından FARKLI ve ayrıdır. Yukarıdaki `contextMenus` kutusuna bunu KARIŞTIRMA. `<all_urls>` için ayrılmış en alttaki kutuya yapıştır.
```
GörüntüX, sosyal medya gönderilerinin ekran görüntüsünü alır. Desteklenen platformlar tek bir alan adıyla sınırlı değildir; içerik ve medya birden çok alan adından gelir (ör. x.com, twitter.com, fbcdn.net, cdninstagram.com, ytimg.com). Ayrıca kullanıcı, bu platformların dışındaki herhangi bir web sayfasından da seçtiği bir alanın ekran görüntüsünü alabilir. Bu nedenle geniş ana makine erişimi gereklidir.

Erişim yalnızca kullanıcı bir yakalama işlemini kendisi başlattığında kullanılır. Eklenti arka planda sayfa içeriği okumaz, gezinmeyi izlemez veya veri toplamaz. Yakalanan görüntüler yalnızca kullanıcının raporunu oluşturmak için işlenir.
```
> Not: `<all_urls>` kullanıldığı için Google "ayrıntılı inceleme → yayın gecikebilir" uyarısı gösterir. Bu normaldir, engel değildir.

### Gizlilik politikası URL'si
```
https://goruntux.rgmedya.tr/gizlilik
```

### Veri kullanımı beyanı
- **Topladığı veri:** ☑ **Web sitesi içeriği** (kullanıcının yakaladığı gönderilerin ekran görüntüleri ve bağlantıları).
- **Toplamadığı:** kişisel bilgi, finansal bilgi, kimlik doğrulama, konum, tarama geçmişi, sağlık (işaretleme).
- **Üç sertifikasyon — üçüne de EVET:**
  - ☑ Verileri onaylanan kullanım dışında üçüncü taraflara satmıyorum.
  - ☑ Verileri eklentinin temel işlevi dışında kullanmıyor/aktarmıyorum.
  - ☑ Verileri kredi değerliliği / borç verme amacıyla kullanmıyorum.

---

## SEKME 3 — "Dağıtım"

- **Görünürlük:** **Listelenmemiş (Unlisted)** seç → yalnız linki olan kurar, aramada çıkmaz.
- **Bölgeler:** tümü (ya da yalnız Türkiye — tercihine göre).

---

## Son: "İnceleme için gönder"
Tüm zorunlu alanlar (★ Açıklama, Kategori, Dil, Simge, En az 1 ekran görüntüsü, Gizlilik sekmesi) dolunca sağ üstteki **"İnceleme için gönder"** butonu aktifleşir → gönder. "Neden gönderemiyorum?" linki eksik alanı söyler.

---

## Sonraki güncellemeler
`manifest.json` sürümünü artır → `bash magaza/paketle.sh` → **Paket** sekmesinden aynı öğeye yeni zip yükle → gönder → kullanıcılar otomatik güncellenir.

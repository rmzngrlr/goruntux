# Faz 5c — GörüntüX'i merkezî MySQL'e bağlama (DEPLOY)

Kod **hazır ve flag-korumalı**. `GX_MERKEZI_DB` **kapalıyken (varsayılan) GörüntüX hâlâ
yerel SQLite kullanır — sıfır davranış değişikliği.** Aşağıdaki adımlar bayrağı AÇMAK içindir.

> ÖN KOŞUL: **Faz 5a migrasyonu uygulanmış olmalı** (MySQL `cctv_db.users` dolu) — ✅ yapıldı.
> Panel (Faz 5b) zaten merkezî MySQL'de; GX de aynı `cctv_db.users`'a bağlanacak.

## Ne değişti (kod)
- `app.py`: MySQL şim katmanı (panel 5b ile **birebir**): `_MyConn`/`_MyRes`/`_sql_cevir`
  (`?`→`%s` + kolon-adı `pass_hash→password_hash`, `sec_q→security_question`,
  `sec_a_hash→security_answer_hash`), `_mysql_baglan` (+ idempotent `_merkezi_sema_garanti`),
  **çift-hash `_sifre_dogrula`** (werkzeug **+ bcrypt**; eski CY bcryptjs hash'leri çalışır).
  `_auth_db`/`_auth_db_init` bayrağa göre dallanır. Login + güvenlik-sorusu doğrulaması artık
  `_sifre_dogrula` kullanır. **`/api/x-video` (Kestirme) `xvid_key` araması da aynı şim üzerinden
  MySQL'e gider — ekstra kod yok.** Bayrak kapalıyken bu yolların HİÇBİRİ çalışmaz.
- `docker-compose.yml`: goruntux servisine `extra_hosts: host.docker.internal:host-gateway`.
- `Dockerfile`: `PyMySQL` + `bcrypt` eklendi.

## Ağ
Birincil yol = **host-gateway** (compose'a zaten eklendi). xserver 3306'yı host'a yayınladığı için
GX host üzerinden MySQL'e erişir; CY compose'una/xserver'a dokunmaya gerek yok. `.env`'de
`GX_MYSQL_HOST=host.docker.internal`.

## .env (goruntux) — ASLA commit edilmez
```
GX_MERKEZI_DB=1
GX_MYSQL_HOST=host.docker.internal
GX_MYSQL_PORT=3306
GX_MYSQL_USER=root
GX_MYSQL_PASSWORD=<CY .env DB_ROOT_PASSWORD ile aynı>
GX_MYSQL_DB=cctv_db
```
> İleride least-privilege hesap (root yerine) önerilir; şimdilik root çalışır.

## Deploy + geri alma
```bash
cd ~/goruntux && git pull && docker compose up -d --build
```
- Doğrula: `docker logs goruntux_sunucu 2>&1 | grep -i "MERKEZI DB" | tail -1` →
  `[goruntux] MERKEZI DB aktif: MySQL host.docker.internal:3306/cctv_db`.
- `goruntux.rgmedya.tr`'ye **rgurler** ile giriş çalışır (artık MySQL'den okuyor).
- **Kestirme testi:** Kestirme'si açık bir kullanıcıyla `/api/x-video?key=...` çalışmalı (xvid_key MySQL'den).
- **Geri alma:** `.env`'de `GX_MERKEZI_DB=0` + rebuild → anında yerel SQLite'a döner (yerel DB olduğu
  gibi duruyor). Yıkıcı adım yok.

## Notlar
- Panel (5b) ve GX (5c) **aynı `cctv_db.users`'ı paylaşır** → izinler/kilit/onay TEK kaynak. Admin
  `panel/admin`'den izin değiştirince GX canlı okur (ortak DB).
- Flip anında eski `gx_session` oturumları düşebilir (yerel SQLite'ta kalmıştı) → kullanıcı yeniden
  girer **veya** SSO çerezi (`GX_SSO_KABUL=1`) ile otomatik devam eder. Kullanıcılar GX'e zaten çoğunlukla
  panel SSO'suyla geliyor → etki minimal.
- Flag-ON yerelde doğrulanamaz (yerel MySQL yok) → deploy'da doğrulanır. **Yerelde geçti:** flag-OFF
  regresyon (uçtan uca import + kullanıcı oluştur/doğrula) + şim birim testleri (SQL çeviri, alias,
  çift-hash werkzeug/bcrypt $2a/$2b).

## Sonra
- **Faz 5d:** Canlı Yayın merkezî izin kolonlarını (`p_cy` vb.) okur = **gerçek** CY kapısı (doğrudan
  URL bloklanır).
- **D/E:** CY + GörüntüX ayar dişlileri → `panel/ayarlar`.

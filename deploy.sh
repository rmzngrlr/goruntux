#!/usr/bin/env bash
# deploy.sh - GoruntuX guncelle (cold-start fix).  KULLANIM:  git pull && ./deploy.sh
#
# Neden: Cloudflare Tunnel'den beri, `docker compose up -d --build` GX container'ini YENIDEN
# YARATINCA cloudflared eski origin'i kaybediyor (Docker embedded DNS "lookup goruntux ...
# server misbehaving" + ardindan "connect: connection refused"). Worker <1s'de hazir olsa bile
# cloudflared bozuk DNS/baglantiyi cache'leyip backoff yaptigindan ~25s boyunca 502 donuyor
# ("rebuild sonrasi acilmiyor"). Tunelden ONCE (dogrudan port) bu adim yoktu -> gecikme de yoktu.
#
# Fix: GX GERCEKTEN yeniden yaratildiysa, worker hazir olunca cloudflared'i yeniden baslat ->
# taze DNS cozumu + temiz baglanti -> hazir origin'e aninda baglanir (test: ~1s). Degismedi ise
# cloudflared'e DOKUNMAZ (gereksiz blip yok). Compose/app'e dokunmaz; gate yok; geri-alinabilir.
# Ilgili: [[gx-coldstart-cloudflared-dns]]
set -u
cd "$(dirname "$0")"

OLD=$(docker inspect -f '{{.Id}}' goruntux_sunucu 2>/dev/null || echo yok)
echo "[deploy] GX build + up..."
docker compose up -d --build goruntux
NEW=$(docker inspect -f '{{.Id}}' goruntux_sunucu 2>/dev/null || echo yok)

if [ "$OLD" = "$NEW" ]; then
  echo "[deploy] GX container degismedi -> cloudflared yenilemeye gerek yok. Bitti."
  exit 0
fi

echo "[deploy] worker hazir bekleniyor (tunelsiz)..."
ok=0
for i in $(seq 1 120); do
  if docker exec goruntux_sunucu python3 -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:3011/gizlilik',timeout=2)" >/dev/null 2>&1; then
    echo "[deploy] worker hazir (${i}. kontrol)."; ok=1; break
  fi
  sleep 0.5
done
[ "$ok" = 1 ] || echo "[deploy][uyari] worker ~60s'de hazir olmadi; yine de cloudflared yenileniyor."

echo "[deploy] cloudflared taze baglaniyor..."
docker compose restart cloudflared
echo "[deploy] bitti. Site birkac saniye icinde acilir."

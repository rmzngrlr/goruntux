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
#
# [GUVENLIK AGI 2 Oca 2027] Her iki dalda da deploy SONUNDA PUBLIC uctan (Cloudflare -> tunel ->
# origin) gercek erisim test edilir. "GX degismedi" dalinda bile site 502/524 olabilir (stale
# origin / kopmus tunel / bridge) -> o zaman cloudflared yine yenilenir ve dogrulanir. cloudflared
# restart yetmezse (muhtemel Docker bridge bozulmasi) operatore "down && up" onerisi basilir
# (otomatik YAPILMAZ: ag recreate agir/riskli, operator karari). Ilgili: [[gx-coldstart-cloudflared-dns]]
set -u
cd "$(dirname "$0")"

PUB_URL="https://goruntux.rgmedya.tr/gizlilik"   # public + auth'suz -> uctan-uca saglik probu
LAST_CODE="000"

pub_ok() {
  # Public uctan GERCEK erisim: 2xx/3xx = OK; diger/hata = bozuk. curl yoksa wget; ikisi de yoksa
  # kontrol edemeyiz -> deploy'u BLOKLAMA (OK say + not dus).
  local code="000"
  if command -v curl >/dev/null 2>&1; then
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 6 "$PUB_URL" 2>/dev/null || echo 000)
  elif command -v wget >/dev/null 2>&1; then
    if wget -q -T 6 -t 1 -O /dev/null "$PUB_URL" 2>/dev/null; then code="200"; else code="err"; fi
  else
    LAST_CODE="arac-yok"; return 0
  fi
  LAST_CODE="$code"
  case "$code" in 2*|3*) return 0 ;; *) return 1 ;; esac
}

pub_bekle() {
  # cloudflared restart sonrasi public'in toparlanmasini ~15s bekle (tunel yeniden kurulur).
  local i
  for i in $(seq 1 15); do
    if pub_ok; then echo "[deploy] public OK (HTTP $LAST_CODE)."; return 0; fi
    sleep 1
  done
  echo "[deploy] public HALA bozuk (son HTTP $LAST_CODE)."
  return 1
}

cf_tazele() {
  echo "[deploy] cloudflared taze baglaniyor..."
  docker compose restart cloudflared
}

bridge_uyar() {
  echo "[deploy][HATA] cloudflared yenilemesi public'i acmadi (son HTTP $LAST_CODE)."
  echo "              Muhtemel Docker bridge bozulmasi. Elle dene (ag yeniden kurulur):"
  echo "                  docker compose down && docker compose up -d"
}

OLD=$(docker inspect -f '{{.Id}}' goruntux_sunucu 2>/dev/null || echo yok)
echo "[deploy] GX build + up..."
docker compose up -d --build goruntux
NEW=$(docker inspect -f '{{.Id}}' goruntux_sunucu 2>/dev/null || echo yok)

if [ "$OLD" = "$NEW" ]; then
  echo "[deploy] GX container degismedi."
  # [GUVENLIK AGI] Degismese bile public gercekten acik mi? (stale origin / kopmus tunel olabilir.)
  if pub_ok; then
    echo "[deploy] public zaten OK (HTTP $LAST_CODE). Bitti."
    exit 0
  fi
  echo "[deploy][uyari] GX degismedi AMA public erisilemiyor (son HTTP $LAST_CODE) -> cloudflared yenileniyor."
  cf_tazele
  if pub_bekle; then echo "[deploy] bitti. Site acik."; exit 0; fi
  bridge_uyar
  exit 1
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

cf_tazele
# [GUVENLIK AGI] cloudflared restart'tan sonra public GERCEKTEN acildi mi? Degilse bir kez daha dene.
if pub_bekle; then
  echo "[deploy] bitti. Site acik."
  exit 0
fi
echo "[deploy][uyari] ilk denemede public acilmadi -> cloudflared bir kez daha yenileniyor."
cf_tazele
if pub_bekle; then
  echo "[deploy] bitti. Site acik (2. denemede)."
  exit 0
fi
bridge_uyar
exit 1

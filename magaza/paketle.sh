#!/usr/bin/env bash
# GörüntüX — Chrome Web Store için TEMIZ paket üretir.
# Yalnızca gerçek eklenti dosyalarını zipler (dev/artık dosya girmez).
# Kullanım:  bash magaza/paketle.sh
set -euo pipefail

KOK="$(cd "$(dirname "$0")/.." && pwd)"
EKLENTI="$KOK/x-word"
CIKTI_DIR="$KOK/magaza/paketler"
mkdir -p "$CIKTI_DIR"

# Manifest'ten sürümü oku (python3 ile güvenli JSON parse).
SURUM="$(python3 -c "import json,sys;print(json.load(open('$EKLENTI/manifest.json'))['version'])")"
ZIP="$CIKTI_DIR/goruntux-eklenti-v${SURUM}.zip"

# Pakete GIRECEK dosyalar (açıkça listelenir — kazara başka şey girmesin).
DOSYALAR=(
  manifest.json
  background.js
  bridge.js
  inject.js
  webshot.js
  widget.js
  icon16.png
  icon48.png
  icon128.png
)

# Eksik dosya kontrolü.
for d in "${DOSYALAR[@]}"; do
  [ -f "$EKLENTI/$d" ] || { echo "HATA: eksik dosya -> $d"; exit 1; }
done

rm -f "$ZIP"
( cd "$EKLENTI" && zip -q -X "$ZIP" "${DOSYALAR[@]}" )

echo "✅ Paket hazır: $ZIP"
echo "   Sürüm: $SURUM"
echo "   İçerik:"
unzip -l "$ZIP" | sed 's/^/     /'
echo ""
echo "➡ Bu zip'i Chrome Web Store Developer Dashboard'da 'Yeni öğe' olarak yükle."

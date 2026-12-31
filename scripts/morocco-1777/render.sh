#!/usr/bin/env bash
# Rendu final par segments de 6 s (reprenable : un segment déjà rendu n'est pas refait).
#   scripts/morocco-1777/render.sh <bundle> <dossier des segments>
# Navigateur : BROWSER=/chemin/chromium (facultatif) ; GL=angle sur une machine avec carte graphique.
set -euo pipefail
cd "$(dirname "$0")/../.."
BUNDLE=${1:?}; SEG=${2:?}; mkdir -p "$SEG" out/morocco-1777
TOTAL=$(node -p "Math.round(require('./src/morocco-1777/timing.json').duration*60)"); STEP=360
OPT=(--gl="${GL:-swangle}" --concurrency="${JOBS:-4}" --muted --jpeg-quality=95 --crf=17 --pixel-format=yuv420p --color-space=bt709 --timeout=120000 --log=error)
[ -n "${BROWSER:-}" ] && OPT+=(--browser-executable="$BROWSER" --chrome-mode=chrome-for-testing)
: > "$SEG/list.txt"
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); ((b>=TOTAL)) && b=$((TOTAL-1)); f=$(printf "%s/%05d.mp4" "$SEG" "$a"); echo "file '$f'" >> "$SEG/list.txt"
  [ -s "$f" ] && continue
  t=$(date +%s); npx remotion render "$BUNDLE" Morocco1777 "$SEG/tmp.mp4" --frames="$a-$b" "${OPT[@]}"; mv "$SEG/tmp.mp4" "$f"
  echo "$a-$b $(( $(date +%s)-t )) s" | tee -a "$SEG/temps.txt"
done
P=public/morocco-1777
ffmpeg -y -loglevel error -f concat -safe 0 -i "$SEG/list.txt" -i $P/voix.wav -i $P/bruitages.wav \
  -filter_complex "[1:a]aformat=channel_layouts=stereo,apad[v];[2:a][v]amix=inputs=2:duration=first:normalize=0,volume=5.5dB,alimiter=limit=0.84:level=false[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart out/morocco-1777/maroc-1777.mp4
echo TERMINÉ

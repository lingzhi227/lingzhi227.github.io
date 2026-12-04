#!/bin/zsh
# Render the share images with the local server running on port 8765: tools/previews/make.sh
cd "${0:h}/../.."
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; P=$(mktemp -d)
for n in home:assets/images/preview.png mimd:mimd-dataflow/preview.png gpu-wafer:gpu-wafer/preview.png; do
  "$C" --headless=new --user-data-dir=$P --no-first-run --hide-scrollbars --window-size=1200,630 --virtual-time-budget=6500 --screenshot="$PWD/${n#*:}" "http://localhost:8765/tools/previews/${n%%:*}.html" >/dev/null 2>&1
done
rm -r $P

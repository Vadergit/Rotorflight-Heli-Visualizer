#!/bin/bash
set -euo pipefail
DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
PAGE="$DIR/Rotorflight-Heli-Visualizer.html"
if [ -d "/Applications/Google Chrome.app" ]; then
  /usr/bin/open -a "Google Chrome" "$PAGE"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  /usr/bin/open -a "Microsoft Edge" "$PAGE"
else
  /usr/bin/open "$PAGE"
fi

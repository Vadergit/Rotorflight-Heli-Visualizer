#!/bin/bash
set -euo pipefail
DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
if ! /usr/bin/osascript -l JavaScript "$DIR/src/macos-assistant.js"; then
  echo "Patch-Assistent wurde beendet. Die Original-App wurde nicht verändert."
  read -r -p "Enter zum Schliessen..." || true
  exit 1
fi

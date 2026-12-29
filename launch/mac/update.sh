#!/bin/bash
# Updates the dashboard to the newest version straight from GitHub, restarts it, and checks that the new version is what's running.
# Never touches dashboard/data (your trades, reviews, framework, journal), sync/.env or sync/config.json.
main() {
  set -e
  local URL="${TRADING_ZIP:-https://codeload.github.com/angadr1203/Trading-/tar.gz/refs/heads/claude/elegant-mendel-rh948j}"
  local PORT=4848 PL="$HOME/Library/LaunchAgents/com.tradingos.server.plist" ROOT="" SRC BK P i f
  # the folder the dashboard really runs from
  [ -f "$PL" ] && ROOT="$(sed -n 's/.*<string>\(.*\)\/sync\/server\.mjs<\/string>.*/\1/p' "$PL" | head -1)"
  [ -f "$ROOT/sync/server.mjs" ] || ROOT="$HOME/Trading"
  [ -f "$ROOT/sync/server.mjs" ] || { echo "PROBLEM: no dashboard folder found at $ROOT. Send me this line."; exit 1; }
  echo "Dashboard folder: $ROOT"

  # a private download folder; only ever a folder this script just created, under its own name
  AR15_DL="$(mktemp -d "${TMPDIR:-/tmp}/ar15-update.XXXXXX")" || exit 1
  trap 'case "$AR15_DL" in */ar15-update.??????) rm -rf "$AR15_DL";; esac' EXIT
  echo "Downloading the newest version..."
  curl -fsSL "$URL" -o "$AR15_DL/new.tgz" || { echo "PROBLEM: the download failed. Nothing was changed."; exit 1; }
  tar -xzf "$AR15_DL/new.tgz" -C "$AR15_DL"
  SRC="$(dirname "$(dirname "$(find "$AR15_DL" -path '*/dashboard/framework.js' | head -1)")")"
  [ -f "$SRC/dashboard/studio.js" ] && [ -f "$SRC/sync/framework.mjs" ] || { echo "PROBLEM: the download is incomplete. Nothing was changed."; exit 1; }

  BK="$ROOT/backups/$(date +%Y-%m-%d-%H%M%S)"; mkdir -p "$BK/dashboard" "$BK/sync"
  cp "$ROOT"/dashboard/*.html "$ROOT"/dashboard/*.css "$ROOT"/dashboard/*.js "$BK/dashboard/"; cp "$ROOT"/sync/*.mjs "$BK/sync/"
  cp "$SRC"/dashboard/*.html "$SRC"/dashboard/*.css "$SRC"/dashboard/*.js "$ROOT/dashboard/"
  cp "$SRC"/sync/*.mjs "$ROOT/sync/"; mkdir -p "$ROOT/launch/mac"; cp "$SRC"/launch/mac/*.sh "$ROOT/launch/mac/"

  # stop an old copy of the dashboard server that may still hold the port
  for P in $(lsof -nP -tiTCP:$PORT -sTCP:LISTEN 2>/dev/null || true); do
    if ps -o command= -p "$P" | grep -q "sync/server.mjs"; then kill "$P" 2>/dev/null || true; fi
  done
  sleep 1
  launchctl kickstart -k "gui/$(id -u)/com.tradingos.server" 2>/dev/null || bash "$ROOT/launch/mac/install.sh"

  for i in $(seq 1 30); do curl -fs "http://localhost:$PORT/framework.js" -o "$AR15_DL/live.js" 2>/dev/null && break; sleep 0.5; done
  for f in framework.js studio.js index.html; do
    curl -fs "http://localhost:$PORT/$f" -o "$AR15_DL/live" 2>/dev/null && cmp -s "$AR15_DL/live" "$SRC/dashboard/$f" || { echo "PROBLEM: $f isn't the new version yet. Last server messages:"; tail -5 /tmp/tradingos-server.log 2>/dev/null; exit 1; }
  done
  echo "DONE. The new version is running, with My Trading Framework and Studio."
  bash "$ROOT/launch/mac/open-dashboard.sh" --force
}
main

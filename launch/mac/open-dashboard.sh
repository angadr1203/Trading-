#!/bin/bash
# Opens the dashboard once per weekday, the first time the Mac is awake after 5am.
# Run with --force to open it any time.
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
URL="http://localhost:4848"
STAMP="$HOME/Library/Application Support/TradingOS/opened-$(date +%F)"
DOW=$(date +%u)   # 1=Mon … 7=Sun
HOUR=$(date +%H)

if [ "$1" != "--force" ]; then
  [ "$DOW" -gt 5 ] && exit 0
  [ "$HOUR" -lt 5 ] && exit 0
  [ -f "$STAMP" ] && exit 0
  # only when someone is at the screen (not locked / asleep)
  if ioreg -n Root -d1 -a 2>/dev/null | grep -A1 "CGSSessionScreenIsLocked" | grep -q "true"; then exit 0; fi
fi

# make sure the local server is up
if ! curl -s -o /dev/null "$URL/api/status"; then
  NODE="$(command -v node || echo /opt/homebrew/bin/node)"
  nohup "$NODE" "$ROOT/sync/server.mjs" >/tmp/tradingos-server.log 2>&1 &
  for i in $(seq 1 30); do curl -s -o /dev/null "$URL/api/status" && break; sleep 0.5; done
fi

mkdir -p "$(dirname "$STAMP")"; touch "$STAMP"
find "$(dirname "$STAMP")" -name 'opened-*' -mtime +7 -delete 2>/dev/null

if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$URL" --start-maximized
elif [ -d "/Applications/Arc.app" ]; then
  open -a Arc "$URL"
else
  open "$URL"
fi

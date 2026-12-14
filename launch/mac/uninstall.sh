#!/bin/bash
for L in com.tradingos.server com.tradingos.open; do
  launchctl bootout "gui/$(id -u)/$L" 2>/dev/null || true
  rm -f "$HOME/Library/LaunchAgents/$L.plist"
done
echo "Removed."

#!/bin/bash
# Installs two LaunchAgents:
#   com.tradingos.server  – keeps the local dashboard server (and auto-sync) running
#   com.tradingos.open    – checks every 5 min; opens the dashboard once per weekday when you're at the Mac
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
case "$ROOT" in
  "$HOME/Documents"*|"$HOME/Desktop"*|"$HOME/Downloads"*)
    echo "macOS blocks background apps from reading Documents, Desktop and Downloads."
    echo "Move the folder to your home folder first, then run the installer from there:"
    echo "  mv \"$ROOT\" ~/Trading && bash ~/Trading/launch/mac/install.sh"
    exit 1;;
esac
NODE="$(command -v node)"; [ -z "$NODE" ] && { echo "Install Node.js 18+ first (https://nodejs.org or: brew install node)"; exit 1; }
LA="$HOME/Library/LaunchAgents"; mkdir -p "$LA"
chmod +x "$ROOT/launch/mac/open-dashboard.sh"

cat > "$LA/com.tradingos.server.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.tradingos.server</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$ROOT/sync/server.mjs</string></array>
  <key>WorkingDirectory</key><string>$ROOT/sync</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>/tmp/tradingos-server.log</string>
  <key>StandardErrorPath</key><string>/tmp/tradingos-server.log</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$(dirname "$NODE"):/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
</dict></plist>
PL

cat > "$LA/com.tradingos.open.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.tradingos.open</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$ROOT/launch/mac/open-dashboard.sh</string></array>
  <key>RunAtLoad</key><true/>
  <key>StartInterval</key><integer>300</integer>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$(dirname "$NODE"):/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
</dict></plist>
PL

for L in com.tradingos.server com.tradingos.open; do
  launchctl bootout "gui/$(id -u)/$L" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$LA/$L.plist"
done
echo "Installed. Dashboard: http://localhost:4848 — opens automatically Mon–Fri the first time you're at your Mac after 5am."
echo "Uninstall: bash \"$ROOT/launch/mac/uninstall.sh\""

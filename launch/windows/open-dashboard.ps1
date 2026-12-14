# Opens the dashboard once per weekday, the first time you log in / unlock after 5am.
# Run with -Force to open it any time.
param([switch]$Force)
$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$Url = "http://localhost:4848"
$StampDir = Join-Path $env:LOCALAPPDATA "TradingOS"
$Stamp = Join-Path $StampDir ("opened-" + (Get-Date -Format "yyyy-MM-dd"))
$now = Get-Date

if (-not $Force) {
  if ($now.DayOfWeek -eq 'Saturday' -or $now.DayOfWeek -eq 'Sunday') { exit }
  if ($now.Hour -lt 5) { exit }
  if (Test-Path $Stamp) { exit }
}

function Test-Server { try { Invoke-WebRequest "$Url/api/status" -UseBasicParsing -TimeoutSec 2 | Out-Null; $true } catch { $false } }
if (-not (Test-Server)) {
  $node = (Get-Command node -ErrorAction SilentlyContinue).Source
  if (-not $node) { $node = "C:\Program Files\nodejs\node.exe" }
  Start-Process -FilePath $node -ArgumentList "`"$Root\sync\server.mjs`"" -WorkingDirectory "$Root\sync" -WindowStyle Hidden
  for ($i = 0; $i -lt 30 -and -not (Test-Server); $i++) { Start-Sleep -Milliseconds 500 }
}

New-Item -ItemType Directory -Force -Path $StampDir | Out-Null
New-Item -ItemType File -Force -Path $Stamp | Out-Null
Get-ChildItem $StampDir -Filter "opened-*" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-7) } | Remove-Item -ErrorAction SilentlyContinue

$browsers = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$b = $browsers | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if ($b) { Start-Process $b -ArgumentList "--app=$Url", "--start-maximized" } else { Start-Process $Url }

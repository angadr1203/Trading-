# Registers two scheduled tasks for the current user:
#   TradingOS Server – starts the local dashboard server (auto-sync) at logon
#   TradingOS Open   – at logon, on unlock and every 10 min: opens the dashboard once per weekday
# Run in PowerShell:  powershell -ExecutionPolicy Bypass -File launch\windows\install.ps1
$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Host "Install Node.js 18+ first: https://nodejs.org"; exit 1 }
$user = "$env:USERDOMAIN\$env:USERNAME"

$srvAction = New-ScheduledTaskAction -Execute $node -Argument "`"$Root\sync\server.mjs`"" -WorkingDirectory "$Root\sync"
$srvSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName "TradingOS Server" -Action $srvAction -Trigger (New-ScheduledTaskTrigger -AtLogOn -User $user) -Settings $srvSettings -Force | Out-Null

$openAction = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$Root\launch\windows\open-dashboard.ps1`""
$logon = New-ScheduledTaskTrigger -AtLogOn -User $user
$every = New-ScheduledTaskTrigger -Once -At (Get-Date).Date.AddHours(5) -RepetitionInterval (New-TimeSpan -Minutes 10)
$cls = Get-CimClass -Namespace Root/Microsoft/Windows/TaskScheduler -ClassName MSFT_TaskSessionStateChangeTrigger
$unlock = New-CimInstance -CimClass $cls -ClientOnly
$unlock.StateChange = 8   # TASK_SESSION_UNLOCK
$unlock.Enabled = $true
$openSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
Register-ScheduledTask -TaskName "TradingOS Open" -Action $openAction -Trigger @($logon, $unlock, $every) -Settings $openSettings -Force | Out-Null

Start-ScheduledTask -TaskName "TradingOS Server"
Write-Host "Installed. Dashboard: http://localhost:4848 - opens automatically Mon-Fri the first time you log in or unlock after 5am."

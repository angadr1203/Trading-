Unregister-ScheduledTask -TaskName "TradingOS Server" -Confirm:$false -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName "TradingOS Open" -Confirm:$false -ErrorAction SilentlyContinue
Write-Host "Removed."

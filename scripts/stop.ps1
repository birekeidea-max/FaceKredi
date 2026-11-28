$ErrorActionPreference = 'SilentlyContinue'
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'backend[\\/]server.py' -and $_.CommandLine -match 'FaceKredi' -or ($_.CommandLine -match 'backend[\\/]server.py') } | ForEach-Object {
  Write-Host "Stopping PID $($_.ProcessId)"
  Stop-Process -Id $_.ProcessId -Force
}
Write-Host 'FaceKredi stop requested.'

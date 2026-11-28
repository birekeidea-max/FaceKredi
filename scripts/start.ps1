$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$py = 'C:\Users\IT IDEA BIREKE\AppData\Local\Python\pythoncore-3.14-64\python.exe'
if (-not (Test-Path $py)) { $py = 'python' }
$envFile = Join-Path $root '.env'
if (-not (Test-Path $envFile)) { Copy-Item (Join-Path $root '.env.example') $envFile }
Write-Host 'Starting FaceKredi backend...'
$proc = Start-Process -FilePath $py -ArgumentList 'backend/server.py' -WorkingDirectory $root -PassThru -WindowStyle Minimized
Start-Sleep -Seconds 2
Write-Host "FaceKredi running: http://127.0.0.1:8000 (pid $($proc.Id))"
try { Start-Process 'C:\Program Files\Google\Chrome\Application\chrome.exe' 'http://127.0.0.1:8000' } catch { Start-Process 'http://127.0.0.1:8000' }
try { Start-Process 'code' $root } catch { Write-Host 'VS Code non lance (commande code indisponible).' }

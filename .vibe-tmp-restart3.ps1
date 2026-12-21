$ErrorActionPreference = 'Stop'
$dir = "$env:LOCALAPPDATA\pzkko\activity"
$collector = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
  Where-Object { $_.CommandLine -like '*activity/windows/collector.mjs*--mode session*' }
if ($collector) {
  Write-Output ("Collector da fermare, PID: " + ($collector.ProcessId -join ', '))
  $collector | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Start-Sleep -Seconds 2
}
$lock = Join-Path $dir 'collector.lock'
if (Test-Path $lock) { Remove-Item $lock -Force }
& (Join-Path $dir 'avvia-activity.ps1')
Start-Sleep -Seconds 10
$nuovo = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
  Where-Object { $_.CommandLine -like '*activity/windows/collector.mjs*--mode session*' }
if ($nuovo) { Write-Output ("Collector attivo, PID: " + ($nuovo.ProcessId -join ', ')) }
else { Write-Output 'ERRORE: collector non attivo.' }
Write-Output '--- collector-err.log ---'
$err = Join-Path $dir 'logs\collector-err.log'
if (Test-Path $err) { Get-Content $err -Tail 5 }

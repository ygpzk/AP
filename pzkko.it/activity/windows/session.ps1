param([string]$Enabled = '', [switch]$Spotify)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
if ($Spotify) { . (Join-Path $PSScriptRoot 'spotify-local.ps1') -Timeline -Library }
$names = $Enabled.Split(',')
if ($names -match '^(presence|session|fullscreen)$') {
  try { Add-Type -Path (Join-Path $PSScriptRoot 'SessionNative.cs') } catch {}
}
if ($names -contains 'battery') { try { Add-Type -AssemblyName System.Windows.Forms } catch {} }

function Get-AudioType {
  $id = [Windows.Media.Devices.MediaDevice,Windows.Media.Devices,ContentType=WindowsRuntime]::GetDefaultAudioRenderId(0)
  if ($id -notmatch '\.({[0-9a-f-]{36}})') { return }
  $props = Get-ItemProperty -LiteralPath ("HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\MMDevices\Audio\Render\" + $Matches[1] + "\Properties")
  $driver = $props.'{b3f8fa53-0004-438e-9003-51a46e139bfc},2'
  $device = $props.'{b3f8fa53-0004-438e-9003-51a46e139bfc},6'
  $instance = $props.'{83da6326-97a6-4088-9453-a1923f573b29},3'
  if ("$driver $device $instance" -match 'Bluetooth|BTHENUM|BTHHF|BTHLE|BTHA2DP') { return 'bluetooth' }
  switch ($props.'{1da5d803-d492-4edd-8c23-e0c0ffee7f0e},0') {
    1 { return 'speakers' }
    3 { return 'headphones' }
    5 { return 'headphones' }
  }
}

function Get-Sensors {
  $data = [ordered]@{}
  if ($names -match '^(presence|session)$') {
    try { $data.away = [SessionNative]::Away() } catch {}
  }
  if ($names -contains 'fullscreen') {
    try { $data.fullscreen = [SessionNative]::Fullscreen() } catch {}
  }
  if ($names -contains 'controller') {
    try { $data.controller = [Windows.Gaming.Input.Gamepad,Windows.Gaming.Input,ContentType=WindowsRuntime]::Gamepads.Count -gt 0 } catch {}
  }
  if ($names -contains 'audio') {
    try { $data.audio = Get-AudioType } catch {}
  }
  if ($names -contains 'battery') {
    try {
      $power = [System.Windows.Forms.SystemInformation]::PowerStatus
      $flags = [int]$power.BatteryChargeStatus
      if (($flags -band 128) -eq 0 -and $power.BatteryLifePercent -ge 0 -and $power.BatteryLifePercent -le 1) {
        $data.battery = [int]($power.BatteryLifePercent * 100)
        $data.charging = ($flags -band 8) -ne 0
      }
    } catch {}
  }
  return $data
}

# Un processo per la sessione, una risposta JSON per richiesta. EOF chiude il worker.
while ($null -ne [Console]::ReadLine()) {
  $result = @{ sensors = Get-Sensors }
  if ($Spotify) {
    try { $result.spotify = Get-SpotifySample } catch {}
  }
  [Console]::WriteLine((ConvertTo-Json -Compress -Depth 4 -InputObject $result))
}

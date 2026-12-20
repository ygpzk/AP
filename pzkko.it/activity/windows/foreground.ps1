param([string]$IconDirectory)

# Restituisce solo identità e icona delle app aperte, con quella in primo piano
# per prima. Non legge né restituisce il titolo della finestra, il percorso
# completo o altri dati del documento aperto.
Add-Type -AssemblyName System.Drawing
Add-Type -Path (Join-Path $PSScriptRoot 'ForegroundNative.cs')

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$MaxApps = 10
$IconSize = 128

function Get-AppPath($process) {
  $path = $null
  try { $path = $process.MainModule.FileName } catch {}
  if (-not $path) { try { $path = $process.Path } catch {} }
  return $path
}

function Get-AppRecord($process, [bool]$hosted) {
  $path = Get-AppPath $process
  # v2 distingue i loghi 128×128 dai vecchi 32×32 già in cache.
  $identity = if ($path) { 'v2|' + $path } else { 'v2|' + $process.ProcessName }
  $name = $process.ProcessName
  if ($hosted -and $path) {
    try {
      $description = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($path).FileDescription
      if (-not [string]::IsNullOrWhiteSpace($description)) { $name = $description.Trim() }
    } catch {}
  }
  $slug = ($process.ProcessName -replace '[^a-zA-Z0-9-]', '-').ToLowerInvariant().Trim('-')
  if (-not $slug) { $slug = 'app' }
  $slug = $slug.Substring(0, [Math]::Min(48, $slug.Length))
  $hash = [System.Security.Cryptography.SHA256]::Create()
  try { $digest = $hash.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($identity)) } finally { $hash.Dispose() }
  $iconId = ([BitConverter]::ToString($digest)).Replace('-', '').Substring(0, 16).ToLowerInvariant()
  $icon = 'app'
  if ($path -and $IconDirectory) {
    try {
      $file = Join-Path $IconDirectory ($iconId + '.png')
      if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
        $handle = [ForegroundNative]::ExtractIcon($path, $IconSize)
        if ($handle -ne [IntPtr]::Zero) {
          try {
            [System.IO.Directory]::CreateDirectory($IconDirectory) | Out-Null
            $iconHandle = [System.Drawing.Icon]::FromHandle($handle)
            $bitmap = $iconHandle.ToBitmap()
            try { $bitmap.Save($file, [System.Drawing.Imaging.ImageFormat]::Png) } finally { $bitmap.Dispose(); $iconHandle.Dispose() }
          } finally { [ForegroundNative]::ReleaseIcon($handle) }
        }
      }
      if (Test-Path -LiteralPath $file -PathType Leaf) { $icon = $iconId }
    } catch { $icon = 'app' }
  }
  return [ordered]@{ id = $slug; name = $name; icon = $icon }
}

function Resolve-WindowProcess([IntPtr]$hWnd, [bool]$isForeground) {
  $processId = [uint32]0
  [ForegroundNative]::GetWindowThreadProcessId($hWnd, [ref]$processId) | Out-Null
  if ($processId -eq 0) { return $null }
  $process = Get-Process -Id ([int]$processId) -ErrorAction SilentlyContinue
  if (-not $process) { return $null }
  if ($process.ProcessName -ne 'ApplicationFrameHost') { return @{ process = $process; hosted = $false } }
  $hostedProcessId = [uint32]0
  $attempts = if ($isForeground) { 8 } else { 1 }
  for ($attempt = 0; $attempt -lt $attempts -and $hostedProcessId -eq 0; $attempt++) {
    $hostedProcessId = [ForegroundNative]::FindHostedProcessId($hWnd, $processId)
    if ($hostedProcessId -eq 0 -and $attempt -lt $attempts - 1) { Start-Sleep -Milliseconds 100 }
  }
  if ($hostedProcessId -eq 0) {
    if ($isForeground) { throw 'hosted-missing' }
    return $null
  }
  $hostedProcess = Get-Process -Id ([int]$hostedProcessId) -ErrorAction SilentlyContinue
  if (-not $hostedProcess) { return $null }
  return @{ process = $hostedProcess; hosted = $true }
}

try {
  $hwnd = [ForegroundNative]::GetForegroundWindow()
  if ($hwnd -eq [IntPtr]::Zero) { [Console]::WriteLine('null'); exit 0 }
  try {
    $foreground = Resolve-WindowProcess $hwnd $true
  } catch {
    # Errore transitorio: il collector conserva l'ultima app invece di pubblicare l'host.
    if ($_.Exception.Message -eq 'hosted-missing') { exit 3 }
    throw
  }
  if (-not $foreground) { [Console]::WriteLine('null'); exit 0 }
  $foregroundRecord = Get-AppRecord $foreground.process $foreground.hosted
  $apps = New-Object System.Collections.ArrayList
  [void]$apps.Add($foregroundRecord)
  $seen = New-Object 'System.Collections.Generic.HashSet[string]'
  [void]$seen.Add([string]$foregroundRecord.id)
  $recordCache = @{}
  $recordCache["$($foreground.process.Id)|$($foreground.hosted)"] = $foregroundRecord
  foreach ($candidate in [ForegroundNative]::VisibleAppWindows()) {
    if ($candidate -eq $hwnd) { continue }
    if ($apps.Count -ge $MaxApps) { break }
    $resolved = $null
    try { $resolved = Resolve-WindowProcess $candidate $false } catch { $resolved = $null }
    if (-not $resolved) { continue }
    $cacheKey = "$($resolved.process.Id)|$($resolved.hosted)"
    if ($recordCache.ContainsKey($cacheKey)) {
      $record = $recordCache[$cacheKey]
    } else {
      $record = $null
      try { $record = Get-AppRecord $resolved.process $resolved.hosted } catch { $record = $null }
      $recordCache[$cacheKey] = $record
    }
    if ($record -and $seen.Add([string]$record.id)) { [void]$apps.Add($record) }
  }
  $result = [ordered]@{
    id = $foregroundRecord.id
    name = $foregroundRecord.name
    icon = $foregroundRecord.icon
    apps = @($apps.ToArray())
  }
  [Console]::WriteLine((ConvertTo-Json -Compress -InputObject $result -Depth 5))
} catch {
  # Non stampare l'errore: potrebbe contenere il percorso dell'eseguibile.
  [Console]::WriteLine('null')
  exit 0
}

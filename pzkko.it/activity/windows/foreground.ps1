param([string]$IconDirectory)

# Restituisce solo identità dell'app e icona. Non legge né restituisce il titolo
# della finestra, il percorso completo o altri dati del documento aperto.
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type -Path (Join-Path $PSScriptRoot 'ForegroundNative.cs')

$ErrorActionPreference = 'Stop'
try {
  $hwnd = [ForegroundNative]::GetForegroundWindow()
  if ($hwnd -eq [IntPtr]::Zero) { [Console]::WriteLine('null'); exit 0 }
  $processId = [uint32]0
  [ForegroundNative]::GetWindowThreadProcessId($hwnd, [ref]$processId) | Out-Null
  if ($processId -eq 0) { [Console]::WriteLine('null'); exit 0 }
  $process = Get-Process -Id ([int]$processId) -ErrorAction Stop
  $hosted = $false
  if ($process.ProcessName -eq 'ApplicationFrameHost') {
    $hostProcessId = $processId
    $hostedProcessId = [uint32]0
    # Subito dopo il cambio app il CoreWindow può non essere ancora collegato.
    for ($attempt = 0; $attempt -lt 8 -and $hostedProcessId -eq 0; $attempt++) {
      $hostedProcessId = [ForegroundNative]::FindHostedProcessId($hwnd, $hostProcessId)
      if ($hostedProcessId -eq 0 -and $attempt -lt 7) { Start-Sleep -Milliseconds 100 }
    }
    # Errore transitorio: il collector conserva l'ultima app invece di pubblicare l'host.
    if ($hostedProcessId -eq 0) { exit 3 }
    $processId = $hostedProcessId
    $process = Get-Process -Id ([int]$processId) -ErrorAction Stop
    $hosted = $true
  }
  $path = $null
  try { $path = $process.MainModule.FileName } catch {}
  if (-not $path) { try { $path = $process.Path } catch {} }
  $identity = if ($path) { $path } else { $process.ProcessName }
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
  $digest = $hash.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($identity))
  $hash.Dispose()
  $iconId = ([BitConverter]::ToString($digest)).Replace('-', '').Substring(0, 16).ToLowerInvariant()
  $icon = 'app'
  if ($path -and $IconDirectory) {
    try {
      $iconHandle = [System.Drawing.Icon]::ExtractAssociatedIcon($path)
      if ($iconHandle) {
        [System.IO.Directory]::CreateDirectory($IconDirectory) | Out-Null
        $file = Join-Path $IconDirectory ($iconId + '.png')
        $bitmap = $iconHandle.ToBitmap()
        try { $bitmap.Save($file, [System.Drawing.Imaging.ImageFormat]::Png) } finally { $bitmap.Dispose() }
        $iconHandle.Dispose()
        $icon = $iconId
      }
    } catch { $icon = 'app' }
  }
  [Console]::WriteLine((ConvertTo-Json -Compress @{ id = $slug; name = $name; icon = $icon }))
} catch {
  # Non stampare l'errore: potrebbe contenere il percorso dell'eseguibile.
  [Console]::WriteLine('null')
  exit 0
}

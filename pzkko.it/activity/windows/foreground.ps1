param([string]$IconDirectory)

# Restituisce solo identità dell'app e icona. Non legge né restituisce il titolo
# della finestra, il percorso completo o altri dati del documento aperto.
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ForegroundNative {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
}
'@

$ErrorActionPreference = 'Stop'
try {
  $hwnd = [ForegroundNative]::GetForegroundWindow()
  if ($hwnd -eq [IntPtr]::Zero) { [Console]::WriteLine('null'); exit 0 }
  $processId = [uint32]0
  [ForegroundNative]::GetWindowThreadProcessId($hwnd, [ref]$processId) | Out-Null
  if ($processId -eq 0) { [Console]::WriteLine('null'); exit 0 }
  $process = Get-Process -Id $processId -ErrorAction Stop
  $path = $null
  try { $path = $process.MainModule.FileName } catch {}
  if (-not $path) { try { $path = $process.Path } catch {} }
  $identity = if ($path) { $path } else { $process.ProcessName }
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
  [Console]::WriteLine((ConvertTo-Json -Compress @{ id = $slug; name = $process.ProcessName; icon = $icon }))
} catch {
  # Non stampare l'errore: potrebbe contenere il percorso dell'eseguibile.
  [Console]::WriteLine('null')
  exit 0
}

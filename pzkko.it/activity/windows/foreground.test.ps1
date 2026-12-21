# Integration test Windows: tenere Impostazioni aperta. Non cambia la finestra attiva
# e non legge i titoli. Inietta l'handle solo in una copia temporanea del sensore.
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class ForegroundTestNative {
  public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] private static extern bool EnumWindows(EnumProc callback, IntPtr lParam);
  [DllImport("user32.dll")] private static extern bool EnumChildWindows(IntPtr hWnd, EnumProc callback, IntPtr lParam);
  [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr hWnd, StringBuilder className, int maxCount);
  [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr hWnd);
  private static uint Pid(IntPtr hWnd) { uint pid = 0; GetWindowThreadProcessId(hWnd, out pid); return pid; }
  private static string Class(IntPtr hWnd) { var name = new StringBuilder(256); GetClassName(hWnd, name, name.Capacity); return name.ToString(); }
  private static string ProcessName(uint pid) { try { return System.Diagnostics.Process.GetProcessById((int)pid).ProcessName; } catch { return ""; } }
  public static IntPtr FindSettingsFrame(out uint hostPid, out uint appPid) {
    IntPtr found = IntPtr.Zero;
    uint foundHost = 0, foundApp = 0;
    EnumProc topCallback = delegate(IntPtr hWnd, IntPtr lParam) {
      if (found != IntPtr.Zero) return false;
      uint currentHost = Pid(hWnd);
      if (Class(hWnd) != "ApplicationFrameWindow" || !IsWindowVisible(hWnd) || ProcessName(currentHost) != "ApplicationFrameHost") return true;
      EnumProc childCallback = delegate(IntPtr child, IntPtr childParam) {
        uint currentApp = Pid(child);
        if (Class(child) == "Windows.UI.Core.CoreWindow" && IsWindowVisible(child) && ProcessName(currentApp) == "SystemSettings") {
          found = hWnd; foundHost = currentHost; foundApp = currentApp; return false;
        }
        return true;
      };
      EnumChildWindows(hWnd, childCallback, IntPtr.Zero);
      return found == IntPtr.Zero;
    };
    EnumWindows(topCallback, IntPtr.Zero);
    GC.KeepAlive(topCallback);
    hostPid = foundHost; appPid = foundApp;
    return found;
  }
}
'@

$ErrorActionPreference = 'Stop'
$hostPid = [uint32]0
$appPid = [uint32]0
$frame = [ForegroundTestNative]::FindSettingsFrame([ref]$hostPid, [ref]$appPid)
if ($frame -eq [IntPtr]::Zero) { throw 'Apri Impostazioni e rilancia il test.' }

$root = if ($env:OPENCODE_TEMP) { $env:OPENCODE_TEMP } else { Join-Path ([IO.Path]::GetTempPath()) 'opencode' }
$work = Join-Path $root ('foreground-test-' + [guid]::NewGuid().ToString('N'))
$icons = Join-Path $work 'icons'
New-Item -ItemType Directory -Path $work -Force | Out-Null
try {
  $sourcePath = Join-Path $PSScriptRoot 'foreground.ps1'
  $nativePath = Join-Path $PSScriptRoot 'ForegroundNative.cs'
  Copy-Item -LiteralPath $nativePath -Destination (Join-Path $work 'ForegroundNative.cs')
  $source = [IO.File]::ReadAllText($sourcePath)
  $needle = '  $hwnd = [ForegroundNative]::GetForegroundWindow()'
  if (-not $source.Contains($needle)) { throw 'Punto di iniezione del test non trovato.' }
  $replacement = "  `$hwnd = New-Object System.IntPtr -ArgumentList ([long]$($frame.ToString()))"
  $testScript = Join-Path $work 'foreground.ps1'
  [IO.File]::WriteAllText($testScript, $source.Replace($needle, $replacement), [Text.Encoding]::UTF8)

  $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
  $json = & $powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $testScript -IconDirectory $icons
  if ($LASTEXITCODE -ne 0) { throw "Sensore non riuscito, codice $LASTEXITCODE." }
  if ($null -eq $json) { throw 'Sensore senza output.' }
  $app = $json | ConvertFrom-Json
  if ($null -eq $app) { throw "Sensore ha restituito null: $json" }
  $process = Get-Process -Id ([int]$appPid)
  $description = $process.MainModule.FileVersionInfo.FileDescription
  $expectedName = if ([string]::IsNullOrWhiteSpace($description)) { $process.ProcessName } else { $description.Trim() }

  if ($app.id -ne 'systemsettings') { throw "ID sbagliato: $($app.id)." }
  if ($app.name -ne $expectedName) { throw "Nome sbagliato: $($app.name); atteso: $expectedName." }
  if ($app.icon -notmatch '^[a-f0-9]{16}$') { throw "Icona non estratta: $($app.icon)." }
  if (-not (Test-Path -LiteralPath (Join-Path $icons ($app.icon + '.png')) -PathType Leaf)) { throw 'File icona mancante.' }
  Write-Output "OK: ApplicationFrameHost -> $($app.name) [$($app.id)], icona $($app.icon)."
} finally {
  Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}

param([string]$ProcessName = 'spotify')

# Legge lo stato di Spotify dal PC, senza la Web API e senza token: il titolo
# della sua finestra è «Artista - Brano» quando suona e «Spotify» quando è in
# pausa o fermo. Viene letta solo la finestra di Spotify: nessun altro titolo
# finestra attraversa questo script. Restituisce solo JSON con artista e brano,
# oppure "null" quando non c'è nulla in riproduzione.
Add-Type -Path (Join-Path $PSScriptRoot 'SpotifyWindowNative.cs')

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

try {
  # Spotify tiene attivi più processi (helper, crash handler, …): quello con la
  # finestra del brano non è necessariamente il primo. Si guardano tutti e si
  # preferisce un titolo di brano a uno che è solo il nome dell'app.
  $appTitle = $null
  $trackTitle = $null
  foreach ($process in @(Get-Process -Name $ProcessName -ErrorAction SilentlyContinue)) {
    $candidate = [SpotifyWindowNative]::FindTitle($process.Id)
    if ([string]::IsNullOrWhiteSpace($candidate)) { continue }
    $candidate = $candidate.Trim()
    if ($candidate -like 'Spotify*') {
      if (-not $appTitle) { $appTitle = $candidate }
    } else {
      $trackTitle = $candidate
      break
    }
  }
  $title = if ($trackTitle) { $trackTitle } else { $appTitle }
  if ([string]::IsNullOrWhiteSpace($title)) { [Console]::WriteLine('null'); exit 0 }
  # In pausa o fermo il titolo torna a essere solo il nome dell'app.
  if ($title -like 'Spotify*') { [Console]::WriteLine('null'); exit 0 }
  $parts = $title -split ' - ', 2
  $record = [ordered]@{
    artist = if ($parts.Count -gt 1) { $parts[0].Trim() } else { '' }
    title = if ($parts.Count -gt 1) { $parts[1].Trim() } else { $title }
  }
  [Console]::WriteLine((ConvertTo-Json -Compress -InputObject $record))
} catch {
  # Non stampare l'errore: potrebbe contenere dettagli del processo.
  [Console]::WriteLine('null')
  exit 0
}

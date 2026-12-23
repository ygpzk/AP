param([string]$ProcessName = 'spotify', [switch]$Timeline, [switch]$Library)

# Legge lo stato di Spotify dal PC, senza la Web API e senza token: il titolo
# della sua finestra è «Artista - Brano» quando suona e «Spotify» quando è in
# pausa o fermo. Viene letta solo la finestra di Spotify: nessun altro titolo
# finestra attraversa questo script. Restituisce solo JSON con artista e brano,
# oppure "null" quando non c'è nulla in riproduzione.
if ($Timeline) { . (Join-Path $PSScriptRoot 'riproduzione-spotify.ps1') }

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

function Get-SpotifySample {
  if ($Timeline) {
    $media = Get-SpotifyMedia
    if ($media) { return $media }
  }
  if (-not ('SpotifyWindowNative' -as [type])) { Add-Type -Path (Join-Path $PSScriptRoot 'finestra-spotify.cs') }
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
  if ([string]::IsNullOrWhiteSpace($title)) { return $null }
  # In pausa o fermo il titolo torna a essere solo il nome dell'app.
  if ($title -like 'Spotify*') { return $null }
  $parts = $title -split ' - ', 2
  $record = [ordered]@{
    artist = if ($parts.Count -gt 1) { $parts[0].Trim() } else { '' }
    title = if ($parts.Count -gt 1) { $parts[1].Trim() } else { $title }
  }
  return $record
}

if ($Library) { return }
try {
  [Console]::WriteLine((ConvertTo-Json -Compress -InputObject (Get-SpotifySample)))
} catch {
  # Non stampare l'errore: potrebbe contenere dettagli del processo.
  [Console]::WriteLine('null')
  exit 0
}

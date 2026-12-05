# Diretta OS: ricompila il gestore e crea DirettaOS-Setup.exe con tutto dentro.
# Uso: powershell -ExecutionPolicy Bypass -File installer\build.ps1 [-NoInstall]
param(
  [switch]$NoSetup,
  [switch]$NoSite,
  [switch]$NoInstall
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$repo = Split-Path $root -Parent
$site = Join-Path $repo 'pzkko.it'
$build = Join-Path $PSScriptRoot 'build'
$payload = Join-Path $build 'payload'
$app = Join-Path $payload 'app'
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (!(Test-Path $csc)) { throw "Compilatore C# non trovato: serve .NET Framework 4.x (c'e' in Windows 10/11)." }
$ico = Join-Path $PSScriptRoot 'DirettaOS.ico'
if (!(Test-Path $ico)) { throw 'Manca installer\DirettaOS.ico' }
if (!(Get-Command git -ErrorAction SilentlyContinue)) { throw 'Serve git: il pacchetto prende solo i file che il repository pubblica.' }
# (i percorsi passano a git e tornano indietro in UTF-8)
$OutputEncoding = New-Object System.Text.UTF8Encoding $false
try { [Console]::OutputEncoding = $OutputEncoding } catch { }

# Nel setup entra solo quello che il repository pubblica: i file che .gitignore non esclude, con lo stesso controllo
# di «git add» (git check-ignore, senza guardare cosa c'e' gia' nel repository). Cosi' quello che resta sul pc (le foto
# della casa nelle scene, pubblico\dedsec\, le copie di prova e i loro stati, i modelli) resta fuori anche dal setup,
# e il commit e il setup hanno gli stessi file. $rel sono percorsi dentro $base, con «/».
function Pubblicabili([string]$base, [string[]]$rel) {
  # (separati da NUL, -z: PowerShell chiude ogni riga con CR LF, e il CR finirebbe nel percorso)
  $uscita = (($rel -join "`0") + "`0") | & git -C $base check-ignore --no-index --stdin -z
  if ($LASTEXITCODE -gt 1) { throw "git check-ignore non riuscito in $base (codice $LASTEXITCODE)." }
  $esclusi = @((@($uscita) -join "`n").Split([char]0) | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  $via = @{}
  foreach ($e in $esclusi) { $via[$e] = $true }
  return @($rel | Where-Object { -not $via.ContainsKey($_) })
}
function Dentro([string]$base, [string]$dir) {
  return @(Get-ChildItem (Join-Path $base $dir) -File -Recurse -Force | ForEach-Object { $_.FullName.Substring($base.Length + 1).Replace('\', '/') })
}
function Copia([string]$base, [string[]]$rel, [string]$dest) {
  foreach ($r in $rel) {
    $to = Join-Path $dest $r.Replace('/', '\')
    New-Item -ItemType Directory -Force -Path (Split-Path $to -Parent) | Out-Null
    Copy-Item -LiteralPath (Join-Path $base $r.Replace('/', '\')) -Destination $to -Force
  }
}

Write-Host 'Diretta OS: compilo il gestore...' -ForegroundColor Green
# (si svuota: i file se ne vanno tutti, le cartelle quando si puo'. Una cartella aperta in un terminale o in Esplora
# risorse non si cancella, ma vuota non da' fastidio)
if (Test-Path $build) {
  Get-ChildItem $build -File -Recurse -Force | Remove-Item -Force
  Get-ChildItem $build -Directory -Recurse -Force | Sort-Object { $_.FullName.Length } -Descending |
    ForEach-Object { try { [System.IO.Directory]::Delete($_.FullName, $false) } catch { } }
}
New-Item -ItemType Directory -Force -Path $build, $payload, $app | Out-Null

$refs = @('/r:System.IO.Compression.dll', '/r:System.IO.Compression.FileSystem.dll', '/r:System.Web.Extensions.dll')
$src = @(Get-ChildItem (Join-Path $PSScriptRoot 'src') -Filter '*.cs' | ForEach-Object { $_.FullName })
& $csc /nologo /target:exe /optimize+ /codepage:65001 "/win32icon:$ico" "/out:$(Join-Path $build 'DirettaOS.exe')" @refs @src
if ($LASTEXITCODE -ne 0) { throw 'Compilazione del gestore non riuscita.' }
& (Join-Path $build 'DirettaOS.exe') version

Write-Host 'Diretta OS: preparo il pacchetto...' -ForegroundColor Green
Copy-Item (Join-Path $build 'DirettaOS.exe') (Join-Path $payload 'DirettaOS.exe') -Force

# il codice e le pagine del progetto (solo quello che il repository pubblica, vedi Pubblicabili).
# cam.mjs e le scene vecchie (vecchie.js, con la sua mappa e le foto della casa in scene\azienda\) restano nel
# repository, ma non li carica nessuno: nel setup non entrano.
$nonServono = @('cam.mjs', 'pubblico/scene/vecchie.js', 'pubblico/scene/dove-mappa.js', 'pubblico/scene/dove-osm.js', 'pubblico/scene/azienda/*')
function NonServe([string]$r) { foreach ($n in $nonServono) { if ($r -like $n) { return $true } } return $false }
$rel = @(Get-ChildItem $root -File -Force | Where-Object {
  $_.Extension -in @('.mjs', '.ps1', '.cmd', '.cs') -or $_.Name -in @('config.json', 'README.md', 'cornice.gif', 'giugnoh.gif')
} | ForEach-Object { $_.Name })
foreach ($d in @('pubblico', 'strumenti')) { $rel += Dentro $root $d }
$rel = @($rel | Where-Object { -not (NonServe $_) })
Copia $root (Pubblicabili $root $rel) $app
Copia $root (Pubblicabili $root @('GUIDA-INSTALLAZIONE.md')) $payload
if (!(Test-Path (Join-Path $payload 'GUIDA-INSTALLAZIONE.md'))) { throw 'Manca GUIDA-INSTALLAZIONE.md' }

# caratteri e oggetti veri del sito: servono alle pagine (il sito non c'e', sul PC)
if (!$NoSite) {
  # server.mjs cerca ../pzkko.it/public rispetto ad app\: va accanto ad app, non dentro
  $relSito = @(Dentro $site 'public\fonts') + @(Dentro $site 'public\art') + @('public/assets/config.js', 'public/assets/icons.js')
  Copia $site (Pubblicabili $site $relSito) (Join-Path $payload 'pzkko.it')
}

# la guardia: se un giorno .gitignore perde una riga, il setup non esce con le cose che restano sul pc
$vietati = @(Get-ChildItem $payload -File -Recurse -Force | Where-Object {
  $r = $_.FullName.Substring($payload.Length + 1).Replace('\', '/')
  ($r -like 'app/pubblico/scene/*/foto/*' -and $_.Name -notin @('chiocciola.webp', 'trattore.webp')) -or
  $r -like 'app/pubblico/dedsec/*' -or $r -like 'app/riferimenti*' -or $r -like 'app/foto/*' -or $r -like 'app/modelli/*' -or
  $_.Name -like '*-nuovo-localhost.cmd' -or $_.Name -like 'stato*.json' -or $_.Name -eq 'config.locale.json' -or
  $_.Extension -in @('.onnx', '.log', '.pfx') -or ($r -like 'app/*' -and (NonServe $r.Substring(4)))
})
if ($vietati.Count) { throw ("Nel pacchetto ci sono file che restano sul pc:`n" + (($vietati | ForEach-Object { $_.FullName }) -join "`n")) }

# le cartelle che l'installer crea vuote (qui restano vuote: i dati sono tuoi)
foreach ($d in @('riferimenti', 'foto', 'modelli', 'cache', 'cache\app', 'impara', 'copie')) {
  New-Item -ItemType Directory -Force -Path (Join-Path $app $d) | Out-Null
}
# (le cartelle vuote non entrano nello zip: l'installer le ricrea)

$leggimi = @'
DIRETTA OS: i primi passi

1. Doppio clic sull'icona Diretta OS (Desktop o menu Start)
2. Il server parte da solo e la regia si apre in una finestra sua
3. In Camo Studio o OBS: livello web 1920 x 1080 su http://localhost:2350/o/tutto

Tutti i comandi: DirettaOS.exe commands
La guida: GUIDA-INSTALLAZIONE.md
'@
Set-Content -Path (Join-Path $payload 'LEGGIMI.txt') -Value $leggimi -Encoding UTF8

$zip = Join-Path $build 'payload.zip'
if (Test-Path $zip) { Remove-Item $zip -Force }
$voci = Get-ChildItem $payload -Force | ForEach-Object { $_.FullName }
Compress-Archive -Path $voci -DestinationPath $zip -CompressionLevel Optimal
Write-Host ("Pacchetto: {0:N1} MB" -f ((Get-Item $zip).Length / 1MB)) -ForegroundColor Green

if ($NoSetup) {
  Write-Host 'Fatto (solo gestore e pacchetto, senza setup).' -ForegroundColor Green
  exit 0
}

Write-Host 'Diretta OS: compilo il setup con il pacchetto dentro...' -ForegroundColor Green
$setup = Join-Path $build 'DirettaOS-Setup.exe'
& $csc /nologo /target:exe /optimize+ /codepage:65001 "/win32icon:$ico" "/out:$setup" "/resource:$zip,payload.zip" @refs @src
if ($LASTEXITCODE -ne 0) { throw 'Compilazione del setup non riuscita.' }
& $setup version

$dest = Join-Path $site 'public\direttaos'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item $setup (Join-Path $dest 'DirettaOS-Setup.exe') -Force
Write-Host ("Setup: {0:N1} MB" -f ((Get-Item $setup).Length / 1MB)) -ForegroundColor Green
Write-Host ('Copiato in ' + (Join-Path $dest 'DirettaOS-Setup.exe')) -ForegroundColor Green

# ogni aggiornamento dell'app deve rimettere in onda il codice nuovo: se l'app è installata,
# la aggiorna e la riavvia subito (l'installer fa il resto: ferma la webcam con le buone e riparte).
$installata = Join-Path $env:LOCALAPPDATA 'Programs\Diretta OS\app\server.mjs'
if (!$NoInstall -and (Test-Path $installata)) {
  Write-Host 'Diretta OS: aggiorno l''installazione e riavvio...' -ForegroundColor Green
  & $setup install --silent
  if ($LASTEXITCODE -ne 0) { throw "Aggiornamento dell'installazione non riuscito (codice $LASTEXITCODE)." }
}

[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory = $true)][string]$ConfigPath,
    [string]$ServiceName = 'pzkko-activity',
    [string]$TaskName = 'pzkko-activity-session',
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Eseguire questo installer come Amministratore.'
}
if (-not (Test-Path -LiteralPath $ConfigPath -PathType Leaf)) { throw 'ConfigPath non esiste.' }
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$node = (Get-Command node.exe -ErrorAction Stop).Source
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $csc)) { $csc = 'C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe' }
$installDir = Join-Path $env:ProgramFiles 'pzkko-activity'
$stateDir = Join-Path $env:ProgramData 'pzkko\activity'
# il log dell'host servizio non sta qui: questa cartella è dell'utente (sotto),
# e un log scritto da SYSTEM in una cartella dell'utente si può dirottare
$logDir = Join-Path $env:ProgramData 'pzkko\logs'
$logFile = Join-Path $logDir 'service.log'
$config = Join-Path $env:ProgramData 'pzkko\activity-config.json'
$hostExe = Join-Path $installDir 'ActivityService.exe'
$script = Join-Path $root 'activity\windows\collector.mjs'
$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
$existingTask = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if (($existingService -or $existingTask -or (Test-Path -LiteralPath $config)) -and -not $Force) {
    throw ' Servizio, task o configurazione già presente: usare -Force solo dopo averli esaminati.'
}

New-Item -ItemType Directory -Path $installDir, $stateDir, $logDir, (Split-Path $config) -Force | Out-Null
& $csc -nologo -target:exe -out:$hostExe -reference:System.ServiceProcess.dll (Join-Path $PSScriptRoot 'servizio.cs')
if ($LASTEXITCODE -ne 0) { throw 'Compilazione dell’host servizio non riuscita.' }
Copy-Item -LiteralPath (Resolve-Path -LiteralPath $ConfigPath).Path -Destination $config -Force

# Configurazione in sola lettura per LOCAL SERVICE; stato e icone solo nella
# directory separata, scrivibile da servizio e sessione con permessi limitati.
icacls $config /inheritance:r /grant:r "$env:USERNAME:(R)" 'LOCAL SERVICE:(R)' 'SYSTEM:(F)' 'Administrators:(F)' | Out-Null
icacls $stateDir /inheritance:r /grant:r "$env:USERNAME:(M)" 'LOCAL SERVICE:(M)' 'SYSTEM:(F)' 'Administrators:(F)' | Out-Null

# Il log lo scrive solo l'host del servizio (SYSTEM): l'utente interattivo qui non
# entra, così non può sostituire service.log con un link a un file privilegiato.
# (Il servizio gira come LocalSystem: se cambia account, va aggiunto qui.)
icacls $logDir /inheritance:r /grant:r 'SYSTEM:(F)' 'Administrators:(F)' | Out-Null
if (-not (Test-Path -LiteralPath $logFile)) { New-Item -ItemType File -Path $logFile | Out-Null }
icacls $logFile /inheritance:r /grant:r 'SYSTEM:(F)' 'Administrators:(F)' | Out-Null

$binPath = '"' + $hostExe + '" "' + $node + '" "' + $script + '" "' + $config + '"'
if ($existingService) {
    & sc.exe stop $ServiceName | Out-Null
    & sc.exe delete $ServiceName | Out-Null
    # il vecchio service.log stava nella cartella dell'utente, dove si può sostituire
    # con un link: se ne resta uno, va tolto (il servizio nuovo non lo usa più)
    $vecchioLog = Join-Path $stateDir 'service.log'
    Start-Sleep -Seconds 2
    if (Test-Path -LiteralPath $vecchioLog) { Remove-Item -LiteralPath $vecchioLog -Force -ErrorAction SilentlyContinue }
}
if ($PSCmdlet.ShouldProcess($ServiceName, 'Creare e avviare il servizio')) {
    & sc.exe create $ServiceName binPath= $binPath start= auto | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Creazione del servizio non riuscita.' }
    & sc.exe failure $ServiceName reset= 86400 actions= restart/60000 | Out-Null
    & sc.exe start $ServiceName | Out-Null
}

$taskCommand = '"' + $node + '" "' + $script + '" --mode session --config "' + $config + '"'
if ($existingTask) { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false }
if ($PSCmdlet.ShouldProcess($TaskName, 'Registrare il componente della sessione al logon')) {
    & schtasks.exe /Create /TN $TaskName /TR $taskCommand /SC ONLOGON /RL LIMITED /F | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Registrazione del task non riuscita.' }
}
Write-Output 'Installato. Il servizio parte all’accensione; il componente utente parte al successivo logon.'

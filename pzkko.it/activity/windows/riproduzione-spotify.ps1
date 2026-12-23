# Windows PowerShell 5.1: proietta IAsyncOperation<T> in Task<T>. Solo lettura.
function Wait-Media($operation, [Type]$resultType) {
  if (-not $script:asMediaTask) {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:asMediaTask = [System.WindowsRuntimeSystemExtensions].GetMethods() |
      Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
      Select-Object -First 1
  }
  $task = $script:asMediaTask.MakeGenericMethod($resultType).Invoke($null, @($operation))
  if (-not $task.Wait(850)) { throw 'Timeout' }
  return $task.Result
}

function Get-SpotifyMedia {
  try {
    if (-not $script:mediaManager) {
      $managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
      $script:mediaManager = Wait-Media ($managerType::RequestAsync()) $managerType
    }
    $paused = $null
    foreach ($session in $script:mediaManager.GetSessions()) {
      # Identifica Spotify prima di leggere qualsiasi metadato.
      if ($session.SourceAppUserModelId -notmatch '^(Spotify(\.exe)?|SpotifyAB\.SpotifyMusic_[a-z0-9]+!Spotify)$') { continue }
      $status = [string]$session.GetPlaybackInfo().PlaybackStatus
      if ($status -notin 'Playing','Paused') { continue }
      $type = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType=WindowsRuntime]
      $meta = Wait-Media ($session.TryGetMediaPropertiesAsync()) $type
      if ([string]::IsNullOrWhiteSpace($meta.Title)) { continue }
      $sample = [ordered]@{
        title = $meta.Title
        artist = $meta.Artist
        album = $meta.AlbumTitle
        isPlaying = $status -eq 'Playing'
      }
      $line = $session.GetTimelineProperties()
      if ($line) {
        $length = [long]($line.EndTime - $line.StartTime).TotalMilliseconds
        $position = [long]($line.Position - $line.StartTime).TotalMilliseconds
        $age = [long]([DateTimeOffset]::UtcNow - $line.LastUpdatedTime).TotalMilliseconds
        if ($length -gt 0 -and $length -le 86400000) {
          $sample.durationMs = $length
          if ($position -ge 0 -and $position -le $length -and $age -ge -1000 -and ($age -le $length -or -not $sample.isPlaying)) {
            if ($sample.isPlaying) { $position += [Math]::Max([long]0, $age) }
            $sample.progressMs = [Math]::Min($position, $length)
          }
        }
      }
      if ($sample.isPlaying) { return $sample }
      $paused = $sample
    }
    return $paused
  } catch {
    $script:mediaManager = $null
    return $null
  }
}

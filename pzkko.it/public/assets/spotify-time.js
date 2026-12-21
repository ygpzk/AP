// Posizione del brano calcolata dal campione Spotify, non dall'orario di pubblicazione.
// Tra due campioni il browser avanza da solo; in pausa resta fermo.
export function elapsedPlayback(track, observedAt, now = Date.now()) {
  if (!track) return 0
  const progress = Number.isSafeInteger(track.progressMs) ? Math.max(0, track.progressMs) : 0
  const anchor = Number.isSafeInteger(observedAt) && observedAt > 0 ? observedAt : now
  const elapsed = track.isPlaying ? Math.max(0, now - anchor) : 0
  return Math.max(0, progress + elapsed)
}

export function spotifyPosition(track, observedAt, now = Date.now()) {
  if (!track || !Number.isSafeInteger(track.durationMs) || track.durationMs <= 0) return 0
  return Math.min(track.durationMs, elapsedPlayback(track, observedAt, now))
}

export function playbackClock(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const pad = (n) => String(n).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  return `${hours ? hours + ':' : ''}${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

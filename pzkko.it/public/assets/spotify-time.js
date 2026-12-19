// Posizione del brano calcolata dal campione Spotify, non dall'orario di pubblicazione.
// Tra due campioni il browser avanza da solo; in pausa resta fermo.
export function spotifyPosition(track, observedAt, now = Date.now()) {
  if (!track || !Number.isSafeInteger(track.durationMs) || track.durationMs <= 0) return 0
  const progress = Number.isSafeInteger(track.progressMs) ? Math.max(0, track.progressMs) : 0
  const anchor = Number.isSafeInteger(observedAt) ? observedAt : now
  const elapsed = track.isPlaying ? Math.max(0, now - anchor) : 0
  return Math.min(track.durationMs, Math.max(0, progress + elapsed))
}

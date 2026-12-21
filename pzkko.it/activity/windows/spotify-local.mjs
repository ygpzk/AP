import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCoverResolver } from './spotify-cover.mjs'

const SCRIPT = fileURLToPath(new URL('./spotify-local.ps1', import.meta.url))

const cleanText = (value, max) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : ''

const emptyPlayback = (observedAt) => ({
  isPlaying: false,
  title: '',
  artists: [],
  album: '',
  artworkUrl: '',
  spotifyUrl: '',
  deviceName: '',
  progressMs: 0,
  durationMs: 0,
  observedAt,
})

// La sessione multimediale di Spotify ha precedenza sul catalogo e sulla
// stima dall'istante del primo rilevamento della finestra.
export function createLocalSpotifyReader({ run = defaultRun, clock = Date.now, resolveCover = createCoverResolver(), coverRetryMs = 45_000 } = {}) {
  let lastKey = ''
  let artworkUrl = ''
  let durationMs = 0
  // Inizio del brano corrente: dal titolo della finestra non arriva un orologio,
  // ma il primo giro in cui il brano compare fa da inizio. Il sito fa avanzare
  // la barra da solo tra un campione e l'altro.
  let startedAt = 0, generation = 0, pausedAt = null
  let pending = false
  let retryAt = 0

  // La copertina (e la durata) si risolvono in background: il giro di lettura non
  // aspetta la rete. Se la ricerca fallisce si riprova finché il brano resta
  // lo stesso.
  const resolveTrackInfo = typeof resolveCover.track === 'function'
    ? (artist, title) => resolveCover.track(artist, title)
    : async (artist, title) => ({ url: await resolveCover(artist, title), durationMs: 0 })
  const resolve = (key, artist, title) => {
    const token = ++generation
    pending = true
    Promise.resolve()
      .then(() => resolveTrackInfo(artist, title))
      .then((info) => {
        if (lastKey !== key || token !== generation) return
        pending = false
        if (typeof info?.url === 'string' && info.url) artworkUrl = info.url
        if (Number.isSafeInteger(info?.durationMs) && info.durationMs > 0) durationMs = info.durationMs
        retryAt = artworkUrl && (durationMs || !resolveCover.track) ? 0 : clock() + coverRetryMs
      })
      .catch(() => {
        if (lastKey !== key || token !== generation) return
        pending = false
        retryAt = clock() + coverRetryMs
      })
  }

  return async function readLocalSpotify() {
    const value = await run()
    const observedAt = clock()
    // Il titolo intero serve alla ricerca della copertina; al contratto
    // pubblicato ne arrivano 120 caratteri.
    const fullTitle = cleanText(value?.title, 500)
    const title = fullTitle.slice(0, 120)
    const artist = cleanText(value?.artist, 60)
    if (!title) {
      lastKey = ''
      artworkUrl = ''
      durationMs = 0
      startedAt = 0
      pausedAt = null
      pending = false
      retryAt = 0
      return { updatedAt: observedAt, data: emptyPlayback(observedAt) }
    }
    const key = `${artist}|${fullTitle}`.toLowerCase()
    if (key !== lastKey) {
      lastKey = key
      artworkUrl = ''
      durationMs = 0
      startedAt = observedAt
      pausedAt = null
      retryAt = 0
      resolve(key, artist, fullTitle)
    } else if (!pending && retryAt > 0 && observedAt >= retryAt && (!artworkUrl || !value.durationMs)) {
      resolve(key, artist, fullTitle)
    }
    const isPlaying = value.isPlaying !== false
    const total = Number.isSafeInteger(value.durationMs) && value.durationMs > 0 ? value.durationMs : durationMs
    const measured = Number.isSafeInteger(value.progressMs) && value.progressMs >= 0
    if (measured) startedAt = observedAt - value.progressMs
    else if (isPlaying && pausedAt !== null) startedAt = observedAt - pausedAt
    pausedAt = isPlaying ? null : measured ? value.progressMs : pausedAt ?? Math.max(0, observedAt - startedAt)
    const progress = measured ? value.progressMs : pausedAt ?? 0
    return {
      updatedAt: observedAt,
      data: {
        isPlaying,
        title,
        artists: artist ? [artist] : [],
        album: cleanText(value.album, 100),
        artworkUrl,
        spotifyUrl: '',
        deviceName: '',
        progressMs: total ? Math.min(progress, total) : progress,
        durationMs: total,
        observedAt: measured || !isPlaying ? observedAt : startedAt,
      },
    }
  }
}

function defaultRun() {
  return new Promise((resolve, reject) => {
    const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const child = spawn(executable, [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', SCRIPT, '-Timeline',
    ], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
    let output = ''
    const timer = setTimeout(() => { child.kill(); reject(new Error('Lettura Spotify locale scaduta')) }, 4000)
    child.stdout.on('data', (chunk) => { output += chunk.toString('utf8') })
    child.on('error', () => { clearTimeout(timer); reject(new Error('PowerShell non disponibile')) })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) return reject(new Error('Lettura Spotify locale non riuscita'))
      try { resolve(JSON.parse(output.trim() || 'null')) } catch { reject(new Error('Risposta Spotify locale non valida')) }
    })
  })
}

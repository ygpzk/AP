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

/**
 * Legge Spotify dal PC (titolo della sua finestra), senza Web API né quota.
 * Dal titolo arrivano solo artista e brano: la copertina la risolve la ricerca
 * iTunes in background al cambio di brano (album, posizione e collegamento
 * restano vuoti e il sito mostra i segnaposto previsti). Il processo
 * PowerShell restituisce solo JSON; stderr non viene pubblicato.
 */
export function createLocalSpotifyReader({ run = defaultRun, clock = Date.now, resolveCover = createCoverResolver(), coverRetryMs = 45_000 } = {}) {
  let lastKey = ''
  let artworkUrl = ''
  let pending = false
  let retryAt = 0

  // La copertina si risolve in background: il giro di lettura non aspetta la
  // rete. Se la ricerca fallisce si riprova finché il brano resta lo stesso.
  const resolve = (key, artist, title) => {
    pending = true
    Promise.resolve()
      .then(() => resolveCover(artist, title))
      .then((url) => {
        if (lastKey !== key) return
        pending = false
        if (typeof url === 'string' && url) { artworkUrl = url; retryAt = 0 }
        else retryAt = clock() + coverRetryMs
      })
      .catch(() => {
        if (lastKey !== key) return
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
      pending = false
      retryAt = 0
      return { updatedAt: observedAt, data: emptyPlayback(observedAt) }
    }
    const key = `${artist}|${fullTitle}`.toLowerCase()
    if (key !== lastKey) {
      lastKey = key
      artworkUrl = ''
      retryAt = 0
      resolve(key, artist, fullTitle)
    } else if (!artworkUrl && !pending && retryAt > 0 && observedAt >= retryAt) {
      resolve(key, artist, fullTitle)
    }
    return {
      updatedAt: observedAt,
      data: {
        isPlaying: true,
        title,
        artists: artist ? [artist] : [],
        album: '',
        artworkUrl,
        spotifyUrl: '',
        deviceName: '',
        progressMs: 0,
        durationMs: 0,
        observedAt,
      },
    }
  }
}

function defaultRun() {
  return new Promise((resolve, reject) => {
    const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const child = spawn(executable, [
      '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', SCRIPT,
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

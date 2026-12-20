import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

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
 * Dal titolo arrivano solo artista e brano: copertina, album, posizione e
 * collegamento restano vuoti e il sito mostra i segnaposto previsti. Il
 * processo PowerShell restituisce solo JSON; stderr non viene pubblicato.
 */
export function createLocalSpotifyReader({ run = defaultRun, clock = Date.now } = {}) {
  return async function readLocalSpotify() {
    const value = await run()
    const observedAt = clock()
    if (!value || !cleanText(value.title, 120)) return { updatedAt: observedAt, data: emptyPlayback(observedAt) }
    const artist = cleanText(value.artist, 60)
    return {
      updatedAt: observedAt,
      data: {
        isPlaying: true,
        title: cleanText(value.title, 120),
        artists: artist ? [artist] : [],
        album: '',
        artworkUrl: '',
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

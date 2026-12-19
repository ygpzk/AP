import { spawn } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { readSpotifyPlayback, SpotifyPlaybackError, spotifyRateLimit } from './spotify.mjs'

// Register this URI in the Dashboard. PKCE allows an OS-assigned loopback port.
export const redirectUri = 'http://127.0.0.1:8000/callback'
const scope = 'user-read-playback-state'
const tokenUrl = 'https://accounts.spotify.com/api/token'

// DPAPI CurrentUser: both the interactive setup and the collector must run
// under the same Windows account. Secrets pass through anonymous pipes only.
function dpapi(value, decrypt) {
  const operation = decrypt
    ? '[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Unprotect($bytes,$null,"CurrentUser"))'
    : '[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect($bytes,$null,"CurrentUser"))'
  const command = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd()); [Console]::Write(${operation})`
  return new Promise((resolve, reject) => {
    const executable = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const child = spawn(executable, ['-NoProfile', '-NonInteractive', '-Command', command], {
      windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
    })
    let result = ''
    const fail = () => reject(new Error('Protezione token Windows non disponibile'))
    child.on('error', fail)
    child.stdin.on('error', fail)
    child.stdout.on('data', (chunk) => { result += chunk })
    child.on('close', (code) => code === 0 ? resolve(result) : fail())
    child.stdin.end(value)
  })
}

export function windowsSpotifyStore() {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) throw new Error('Windows richiesto')
  const directory = path.join(process.env.LOCALAPPDATA, 'pzkko', 'activity')
  const file = path.join(directory, 'spotify.dpapi')
  return {
    async load() {
      const encrypted = await readFile(file, 'utf8')
      return JSON.parse(Buffer.from(await dpapi(encrypted, true), 'base64').toString('utf8'))
    },
    async save(record) {
      const encrypted = await dpapi(Buffer.from(JSON.stringify(record)).toString('base64'), false)
      await mkdir(directory, { recursive: true })
      const temp = `${file}.${randomUUID()}.tmp`
      try {
        await writeFile(temp, encrypted, { flag: 'wx' })
        await rename(temp, file)
      } finally {
        await rm(temp, { force: true })
      }
    },
  }
}

async function exchange(parameters, fetchImpl, clock) {
  const response = await fetchImpl(tokenUrl, {
    method: 'POST', body: new URLSearchParams(parameters),
    redirect: 'error', signal: AbortSignal.timeout(15_000),
  })
  if (response.status === 429) throw spotifyRateLimit(response, clock())
  if (!response.ok) throw new SpotifyPlaybackError('Rinnovo o autorizzazione Spotify non riusciti', { status: response.status })
  const data = await response.json()
  if (!data.access_token || typeof data.access_token !== 'string' || !Number.isSafeInteger(data.expires_in) || data.expires_in <= 0) {
    throw new Error('Risposta OAuth Spotify incompleta')
  }
  return data
}

// Instantiate once per collector process, then await read() on each poll.
export function createSpotifyReader({ store = windowsSpotifyStore(), fetchImpl = globalThis.fetch, clock = Date.now } = {}) {
  let token
  let expiresAt = 0
  let retryAt = 0
  let pending

  async function refresh() {
    const { clientId, refreshToken } = await store.load()
    if (!clientId || !refreshToken) throw new Error('Configurazione Spotify incompleta')
    const data = await exchange({ grant_type: 'refresh_token', client_id: clientId, refresh_token: refreshToken }, fetchImpl, clock)
    if (data.refresh_token && data.refresh_token !== refreshToken) {
      await store.save({ clientId, refreshToken: data.refresh_token })
    }
    token = data.access_token
    expiresAt = clock() + data.expires_in * 1000
  }
  const playback = () => readSpotifyPlayback({ accessToken: token, clock, fetchImpl, signal: AbortSignal.timeout(15_000) })
  async function sample() {
    const remaining = retryAt - clock()
    if (remaining > 0) throw new SpotifyPlaybackError('Attesa Spotify', { status: 429, retryAfterMs: remaining })
    try {
      if (!token || clock() + 30_000 >= expiresAt) await refresh()
      try {
        return await playback()
      } catch (error) {
        if (error.status !== 401) throw error
        token = null
        await refresh()
        return await playback()
      }
    } catch (error) {
      if (error.status === 429) retryAt = clock() + error.retryAfterMs
      throw error
    }
  }
  return () => (pending ??= sample().finally(() => { pending = undefined }))
}

export async function authorizeSpotify({ clientId, store = windowsSpotifyStore(), announce = console.log, fetchImpl = globalThis.fetch }) {
  if (!/^[a-zA-Z0-9]{32}$/.test(clientId || '')) throw new Error('Impostare SPOTIFY_CLIENT_ID con il Client ID della propria app')
  const verifier = randomBytes(48).toString('base64url')
  const state = randomBytes(32).toString('base64url')
  const url = new URL('https://accounts.spotify.com/authorize')
  url.search = new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirectUri, scope, state,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  })
  const callback = new URL(redirectUri)
  const server = createServer()
  let timer
  let code
  try {
    code = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Consenso Spotify scaduto')), 300_000)
      server.on('error', () => reject(new Error('Callback Spotify locale non disponibile')))
      server.on('request', (req, res) => {
        const target = new URL(callback.origin)
        // Only origin-form GET requests sent to our exact loopback callback.
        if (req.method !== 'GET' || req.headers.host !== callback.host || !req.url.startsWith(`${callback.pathname}?`)) {
          res.writeHead(404).end()
          return
        }
        target.search = req.url.slice(callback.pathname.length)
        const query = target.searchParams
        if (query.get('state') !== state) {
          res.writeHead(400).end('Callback non valido.')
          return
        }
        const received = query.get('code')
        res.writeHead(200, { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'content-type': 'text/plain' })
          .end('Puoi chiudere questa finestra e tornare al terminale.')
        if (!received || query.has('error')) reject(new Error('Consenso Spotify non concesso'))
        else resolve(received)
      })
      server.listen(0, callback.hostname, () => {
        callback.port = String(server.address().port)
        url.searchParams.set('redirect_uri', callback.href)
        announce(url.href)
      })
    })
  } finally {
    clearTimeout(timer)
    server.close()
    server.closeAllConnections()
  }
  const data = await exchange({ grant_type: 'authorization_code', client_id: clientId, code, redirect_uri: callback.href, code_verifier: verifier }, fetchImpl, Date.now)
  if (!data.refresh_token) throw new Error('Refresh token Spotify mancante')
  await store.save({ clientId, refreshToken: data.refresh_token })
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    await authorizeSpotify({ clientId: process.env.SPOTIFY_CLIENT_ID, announce: (url) => console.log('Apri nel browser per autorizzare Spotify:\n' + url) })
    console.log('Autorizzazione Spotify salvata per questo utente Windows.')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

import { open, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { collectActivitySnapshot } from '../collector.mjs'
import { TTL } from '../contract.mjs'
import { readStarlinkDevices } from '../sources/starlink.mjs'
import { createSpotifyReader } from '../sources/spotify-oauth.mjs'
import { readForegroundApp } from './foreground.mjs'
import { createLocalSpotifyReader } from './spotify-local.mjs'
import { createCoverResolver } from './spotify-cover.mjs'
import { createConfiguredPublisher } from './publisher.mjs'
import { uploadActivityIcon } from './icons.mjs'
import { createSessionProbe, createSensorReader, selectedSensors } from './session.mjs'

const DEFAULT_POLL_MS = 1000
const DEFAULT_HEARTBEAT_MS = 10_000
const SEEK_TOLERANCE_MS = 1500
const SESSION_TTL_MS = 45_000
const LOCK_STALE_MS = 120_000

const delay = (ms, signal) => new Promise((resolve) => {
  if (signal?.aborted) return resolve()
  const timer = setTimeout(done, ms)
  function done() { clearTimeout(timer); signal?.removeEventListener('abort', done); resolve() }
  signal?.addEventListener('abort', done, { once: true })
})

const interval = (value, fallback, min, max) => {
  const number = Number(value)
  return value != null && Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback
}

function defaultStateDirectory() {
  if (process.platform === 'win32') return path.join(process.env.ProgramData || 'C:\\ProgramData', 'pzkko', 'activity')
  return path.join(os.tmpdir(), 'pzkko-activity')
}

function iconRelayUrl(publishUrl) {
  try {
    const url = new URL(publishUrl)
    const match = url.pathname.match(/^(.*\/)activity\/?$/)
    if (!match) return ''
    url.pathname = `${match[1]}activity-icon/`
    url.search = ''
    url.hash = ''
    url.username = ''
    url.password = ''
    return url.href
  } catch {
    return ''
  }
}

/** Legge una configurazione locale esplicita; non cerca credenziali in altri file. */
export async function loadConfig(env = process.env) {
  let file = {}
  if (env.ACTIVITY_CONFIG) file = JSON.parse(await readFile(env.ACTIVITY_CONFIG, 'utf8'))
  const config = { ...file }
  for (const key of ['routerHost', 'clientNames', 'publishUrl', 'remotePublishUrl', 'iconPublishUrl', 'remoteIconPublishUrl', 'writeToken', 'remoteWriteToken', 'stateDir', 'iconDirectory', 'supabaseUrl', 'supabasePublishableKey', 'supabaseSecretKey', 'spotifyPollMs', 'spotifyIdlePollMs', 'spotifySource']) {
    const envKey = `ACTIVITY_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`
    if (env[envKey] !== undefined) config[key] = env[envKey]
  }
  if (env.ACTIVITY_CLIENT_NAMES) config.clientNames = JSON.parse(env.ACTIVITY_CLIENT_NAMES)
  config.sensors = selectedSensors(env.ACTIVITY_SENSORS?.split(',').map(s => s.trim()) ?? config.sensors)
  config.supabaseUrl ||= env.SUPABASE_URL || ''
  config.supabaseSecretKey ||= env.SUPABASE_SECRET_KEY || ''
  if (typeof config.routerHost !== 'string' || !config.routerHost.trim()) throw new Error('ACTIVITY_ROUTER_HOST mancante')
  if (!config.clientNames || typeof config.clientNames !== 'object' || Array.isArray(config.clientNames)) throw new Error('Mappatura client Starlink mancante')
  if (typeof config.publishUrl !== 'string' || !config.publishUrl) throw new Error('ACTIVITY_PUBLISH_URL mancante')
  if (typeof config.writeToken !== 'string' || !config.writeToken) throw new Error('ACTIVITY_WRITE_TOKEN mancante')
  if (config.remotePublishUrl && (typeof config.remoteWriteToken !== 'string' || !config.remoteWriteToken)) throw new Error('ACTIVITY_REMOTE_WRITE_TOKEN mancante')
  config.iconPublishUrl ||= iconRelayUrl(config.publishUrl)
  if (config.remotePublishUrl) config.remoteIconPublishUrl ||= iconRelayUrl(config.remotePublishUrl)
  config.routerHost = config.routerHost.trim()
  config.stateDir = path.resolve(config.stateDir || defaultStateDirectory())
  config.iconDirectory = path.resolve(config.iconDirectory || path.join(config.stateDir, 'icons'))
  config.pollMs = Number.isFinite(config.pollMs) ? Math.max(1000, Math.min(15_000, config.pollMs)) : DEFAULT_POLL_MS
  config.heartbeatMs = Number.isFinite(config.heartbeatMs) ? Math.max(10_000, Math.min(120_000, config.heartbeatMs)) : DEFAULT_HEARTBEAT_MS
  // Spotify in development mode ha un quota giornaliero condiviso tra le app
  // dello stesso account: interrogarlo a ogni giro (1/s) lo esaurisce in poche
  // ore e poi risponde 429 per ore. Si legge a intervalli propri: sotto il TTL
  // della sezione finché c'è un brano caricato, più di rado senza musica.
  config.spotifyPollMs = interval(config.spotifyPollMs, 10_000, 5_000, TTL.spotify - 5_000)
  config.spotifyIdlePollMs = interval(config.spotifyIdlePollMs, 60_000, 30_000, 300_000)
  // «local» legge il titolo della finestra di Spotify dal PC, senza Web API né
  // quota; «web» usa la Web API con OAuth e rispetta il quota giornaliero.
  config.spotifySource = config.spotifySource === 'web' ? 'web' : 'local'
  return config
}

async function acquireLock(lockPath) {
  await mkdir(path.dirname(lockPath), { recursive: true })
  for (let attempt = 0; attempt < 120; attempt++) {
    let handle
    try {
      handle = await open(lockPath, 'wx')
      await handle.writeFile(JSON.stringify({ pid: process.pid, at: Date.now() }))
      return async () => { await handle.close(); await rm(lockPath, { force: true }) }
    } catch (error) {
      handle?.close().catch(() => {})
      if (error.code !== 'EEXIST') throw error
      try {
        const info = await stat(lockPath)
        if (Date.now() - info.mtimeMs > LOCK_STALE_MS) { await rm(lockPath, { force: true }); continue }
      } catch {}
      await delay(50)
    }
  }
  throw new Error('Blocco collector non disponibile')
}

async function readEnvelope(file) {
  try {
    const value = JSON.parse(await readFile(file, 'utf8'))
    return value?.state?.schema === 'pzkko.activity.v1' ? value : null
  } catch { return null }
}

async function writeEnvelope(file, value) {
  await mkdir(path.dirname(file), { recursive: true })
  const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    await writeFile(temporary, JSON.stringify(value), { flag: 'wx' })
    await rename(temporary, file)
  } finally { await rm(temporary, { force: true }) }
}

function fingerprint(snapshot) {
  const sections = {}
  for (const [key, section] of Object.entries(snapshot.sections)) {
    const data = section.data
    // Il timer avanza nei browser: non pubblicare ogni secondo solo perché
    // progressMs e observedAt cambiano. Titolo, pausa e gli altri dati contano.
    sections[key] = key === 'spotify' && data && typeof data === 'object'
      ? { ...data, progressMs: 0, observedAt: 0 }
      : data
  }
  return JSON.stringify(sections)
}

function timelineJump(previous, next) {
  const before = previous?.sections?.spotify
  const after = next?.sections?.spotify
  const a = before?.data, b = after?.data
  if (!a || !b) return false
  const aAt = Number.isSafeInteger(a.observedAt) ? a.observedAt : before.updatedAt
  const bAt = Number.isSafeInteger(b.observedAt) ? b.observedAt : after.updatedAt
  if (![a.progressMs, b.progressMs, aAt, bAt].every(Number.isSafeInteger)) return true
  const elapsed = a.isPlaying && b.isPlaying ? Math.max(0, bAt - aAt) : 0
  return Math.abs(b.progressMs - (a.progressMs + elapsed)) > SEEK_TOLERANCE_MS
}

async function sessionActive(file, now) {
  try {
    const value = JSON.parse(await readFile(file, 'utf8'))
    return Number.isSafeInteger(value.updatedAt) && now - value.updatedAt < SESSION_TTL_MS
  } catch { return false }
}

async function heartbeat(file, now) {
  await mkdir(path.dirname(file), { recursive: true })
  const temporary = `${file}.${process.pid}.tmp`
  try {
    await writeFile(temporary, JSON.stringify({ pid: process.pid, updatedAt: now }), { flag: 'wx' })
    await rename(temporary, file)
  } finally { await rm(temporary, { force: true }) }
}

/**
 * Una raccolta atomica. Il file di stato contiene solo snapshot pubblici;
 * configuración e token restano nella configurazione locale del collector.
 */
export async function collectOnce({
  mode = 'session',
  config,
  readDevices = readStarlinkDevices,
  readPc = async () => ({ updatedAt: Date.now(), data: { online: true } }),
  readApp = async () => ({ updatedAt: Date.now(), data: null }),
  readSpotify = async () => { throw new Error('Spotify non configurato') },
  readSensors,
  publish,
  now = Date.now,
  stateFile = path.join(config.stateDir, 'state.json'),
  lockFile = path.join(config.stateDir, 'collector.lock'),
  sessionFile = path.join(config.stateDir, 'session.json'),
} = {}) {
  if (!config?.stateDir) throw new TypeError('Configurazione collector richiesta')
  if (mode === 'service' && await sessionActive(sessionFile, now())) return { skipped: true }
  const release = await acquireLock(lockFile)
  try {
    if (mode === 'service' && await sessionActive(sessionFile, now())) return { skipped: true }
    const envelope = await readEnvelope(stateFile)
    const starlink = { host: config.routerHost, clientNames: config.clientNames }
    const readings = {
      pc: Promise.resolve().then(() => readPc(config)),
      devices: Promise.resolve().then(() => readDevices(starlink)),
    }
    if (mode === 'session') {
      readings.app = Promise.resolve().then(() => readApp(config))
      readings.spotify = Promise.resolve().then(() => readSpotify(config))
      if (readSensors) readings.sensors = Promise.resolve().then(readSensors)
    }
    const keys = Object.keys(readings)
    const results = await Promise.allSettled(keys.map((key) => readings[key]))
    const deviceResult = results[keys.indexOf('devices')]
    if (deviceResult.status === 'rejected') throw deviceResult.reason
    // Non ereditare sensori disattivati da uno snapshot precedente.
    const updates = { sensors: null }
    for (const key of ['pc', 'app', 'spotify', 'sensors']) {
      const index = keys.indexOf(key)
      if (index >= 0 && results[index].status === 'fulfilled') updates[key] = results[index].value
    }
    const snapshot = await collectActivitySnapshot({
      previous: envelope?.state || null,
      updates,
      starlink,
      readDevices: async () => deviceResult.value,
    })
    const nextFingerprint = fingerprint(snapshot)
    const changed = nextFingerprint !== envelope?.fingerprint || timelineJump(envelope?.state, snapshot)
    const due = !envelope?.publishedAt || now() - envelope.publishedAt >= config.heartbeatMs
    const shouldPublish = changed || due
    if (shouldPublish) {
      if (typeof publish !== 'function') throw new Error('Publisher non configurato')
      await publish(snapshot)
    }
    await writeEnvelope(stateFile, {
      state: snapshot,
      fingerprint: shouldPublish ? nextFingerprint : envelope?.fingerprint || null,
      publishedAt: shouldPublish ? now() : envelope?.publishedAt || 0,
    })
    return { snapshot, published: shouldPublish }
  } finally { await release() }
}

/**
 * Legge la finestra attiva e le app aperte, caricando i loghi reali di tutte le
 * app. In locale l'API legge la stessa cartella icone; verso Supabase o un relay
 * remoto i loghi vengono caricati una volta sola e ritentati dopo un errore.
 */
export function createSessionAppReader({
  config,
  uploaded = new Set(),
  iconRetryAt = new Map(),
  now = Date.now,
  readApp = readForegroundApp,
  uploadIcon = uploadActivityIcon,
} = {}) {
  // In locale l'API legge la stessa cartella icone; per il sito online i loghi
  // vanno nel relay remoto o direttamente in Supabase, una volta sola.
  const targets = []
  if (config.localIcons !== true) targets.push({ endpoint: config.iconPublishUrl, token: config.writeToken })
  if (config.remotePublishUrl && config.remoteIconPublishUrl && config.remoteWriteToken) {
    targets.push({ endpoint: config.remoteIconPublishUrl, token: config.remoteWriteToken })
  } else if (config.supabaseUrl && config.supabaseSecretKey) {
    targets.push({ supabaseUrl: config.supabaseUrl, secretKey: config.supabaseSecretKey })
  }
  let since = 0
  let foregroundKey = ''
  return async function readSessionApps() {
    const section = await readApp({ iconDirectory: config.iconDirectory })
    if (!section?.data) return section
    const entries = Array.isArray(section.data.apps) && section.data.apps.length
      ? section.data.apps.map((app) => ({ ...app }))
      : section.data.foreground ? [{ ...section.data.foreground }] : []
    for (const entry of entries) {
      const icon = entry.icon
      if (!/^[a-f0-9]{16}$/.test(icon || '') || uploaded.has(icon) || !targets.length) continue
      if ((iconRetryAt.get(icon) || 0) > now()) continue
      let complete = true
      for (const target of targets) {
        try {
          if (!(await uploadIcon({ id: icon, directory: config.iconDirectory, ...target }))) complete = false
        } catch { complete = false }
      }
      if (complete) {
        uploaded.add(icon)
        iconRetryAt.delete(icon)
      } else iconRetryAt.set(icon, now() + 30_000)
    }
    if (entries.length) {
      const first = entries[0]
      // Il tempo trascorso riparte solo quando cambia l'app in primo piano.
      const key = `${first.id || ''}|${first.name || ''}|${first.icon || ''}`
      if (key !== foregroundKey) {
        foregroundKey = key
        since = now()
      }
      section.data = {
        foreground: { id: first.id, name: first.name, icon: first.icon },
        since,
        apps: entries.map((entry, index) => ({
          id: entry.id,
          name: entry.name,
          icon: entry.icon,
          foreground: index === 0,
        })),
      }
    } else {
      foregroundKey = ''
      since = 0
    }
    return section
  }
}

/**
 * Spotify in development mode conta un quota giornaliero condiviso tra tutte
 * le app dello stesso account: leggerlo a ogni giro del collector (1/s) lo
 * esaurisce in poche ore e Spotify risponde 429 per ore. Il gate distanzia le
 * letture: sotto il TTL della sezione finché c'è un brano caricato, così il
 * sito lo mostra continuo, e più rado quando non suona nulla. Le letture
 * saltate rifiutano: collectOnce conserva la sezione precedente, che scade da
 * sé. Un 429 allunga l'attesa del retry-after richiesto e ogni errore diverso
 * viene loggato una volta, così resta traccia nel log del collector.
 */
export function createSpotifyGate({ readSpotify, config, now = Date.now, log = console.error }) {
  const playing = config.spotifyPollMs ?? 10_000
  const idle = config.spotifyIdlePollMs ?? 60_000
  let dueAt = 0
  let every = playing
  let lastError = ''
  return async function readSpotifyGated() {
    const at = now()
    if (at < dueAt) throw new Error('Lettura Spotify non ancora dovuta')
    dueAt = at + every
    try {
      const section = await readSpotify(config)
      every = section?.data?.title ? playing : idle
      dueAt = at + every
      lastError = ''
      return section
    } catch (error) {
      if (error?.status === 429 && Number.isFinite(error.retryAfterMs)) {
        dueAt = Math.max(dueAt, at + error.retryAfterMs)
      }
      if (error?.message && error.message !== lastError) {
        lastError = error.message
        log(`[spotify] ${error.message}`)
      }
      throw error
    }
  }
}

/** Loop dello stesso executable: --mode service oppure --mode session. */
export async function runCollector({
  mode = 'session',
  config,
  signal,
  readDevices = readStarlinkDevices,
  readApp,
  readSpotify,
  publish,
  now = Date.now,
} = {}) {
  if (!config) throw new TypeError('Configurazione collector richiesta')
  // La fonte web ha un quota giornaliero e passa dal gate; quella locale legge
  // il PC a ogni giro, come gli altri sensori della sessione.
  const web = config.spotifySource === 'web'
  const sensors = selectedSensors(config.sensors)
  const probe = createSessionProbe({ sensors, spotify: !web && !readSpotify, signal })
  const readSensors = sensors.length ? createSensorReader({ sensors, read: probe.read, now }) : null
  const reader = readSpotify ?? (web ? createSpotifyReader() : createLocalSpotifyReader({
    run: async () => {
      const sample = await probe.read()
      if (!('spotify' in sample)) throw new Error('Spotify non disponibile')
      return sample.spotify
    },
    resolveCover: createCoverResolver({ cacheFile: path.join(config.stateDir, 'spotify-covers.json') }),
  }))
  const spotify = mode === 'session'
    ? (web ? createSpotifyGate({ readSpotify: reader, config, now }) : reader)
    : readSpotify
  const app = mode === 'session' && !readApp
    ? createSessionAppReader({ config, now })
    : readApp
  const publisher = publish || createConfiguredPublisher(config)
  let failures = 0
  while (!signal?.aborted) {
    try {
      if (mode === 'session') await heartbeat(path.join(config.stateDir, 'session.json'), now())
      await collectOnce({ mode, config, readDevices, readApp: app, readSpotify: spotify, readSensors, publish: publisher, now })
      failures = 0
    } catch {
      failures++
      // Non pubblicare una risposta parziale dopo un errore del router. Il
      // heartbeat della sessione resta fresco finché il processo è vivo.
    }
    if (mode === 'session') await heartbeat(path.join(config.stateDir, 'session.json'), now()).catch(() => {})
    await delay(Math.min(config.pollMs * 2 ** Math.min(failures, 4), 30_000), signal)
  }
  probe.close()
  if (mode === 'session') await rm(path.join(config.stateDir, 'session.json'), { force: true }).catch(() => {})
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const mode = process.argv.includes('--mode') ? process.argv[process.argv.indexOf('--mode') + 1] : 'session'
  if (!['service', 'session'].includes(mode)) {
    console.error('Uso: node collector.mjs --mode service|session')
    process.exitCode = 1
  } else {
    const config = await loadConfig()
    const controller = new AbortController()
    const stop = () => controller.abort()
    process.on('SIGINT', stop)
    process.on('SIGTERM', stop)
    await runCollector({ mode, config, signal: controller.signal })
  }
}

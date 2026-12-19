import { open, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { collectActivitySnapshot } from '../collector.mjs'
import { readStarlinkDevices } from '../sources/starlink.mjs'
import { createSpotifyReader } from '../sources/spotify-oauth.mjs'
import { readForegroundApp } from './foreground.mjs'
import { createPublisher } from './publisher.mjs'
import { uploadActivityIcon } from './icons.mjs'

const DEFAULT_POLL_MS = 3000
const DEFAULT_HEARTBEAT_MS = 30_000
const SESSION_TTL_MS = 45_000
const LOCK_STALE_MS = 120_000

const delay = (ms, signal) => new Promise((resolve) => {
  if (signal?.aborted) return resolve()
  const timer = setTimeout(done, ms)
  function done() { clearTimeout(timer); signal?.removeEventListener('abort', done); resolve() }
  signal?.addEventListener('abort', done, { once: true })
})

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
  for (const key of ['routerHost', 'clientNames', 'publishUrl', 'iconPublishUrl', 'writeToken', 'stateDir', 'iconDirectory', 'supabaseUrl', 'supabaseSecretKey']) {
    const envKey = `ACTIVITY_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`
    if (env[envKey] !== undefined) config[key] = env[envKey]
  }
  if (env.ACTIVITY_CLIENT_NAMES) config.clientNames = JSON.parse(env.ACTIVITY_CLIENT_NAMES)
  config.supabaseUrl ||= env.SUPABASE_URL || ''
  config.supabaseSecretKey ||= env.SUPABASE_SECRET_KEY || ''
  if (typeof config.routerHost !== 'string' || !config.routerHost.trim()) throw new Error('ACTIVITY_ROUTER_HOST mancante')
  if (!config.clientNames || typeof config.clientNames !== 'object' || Array.isArray(config.clientNames)) throw new Error('Mappatura client Starlink mancante')
  if (typeof config.publishUrl !== 'string' || !config.publishUrl) throw new Error('ACTIVITY_PUBLISH_URL mancante')
  if (typeof config.writeToken !== 'string' || !config.writeToken) throw new Error('ACTIVITY_WRITE_TOKEN mancante')
  config.iconPublishUrl ||= iconRelayUrl(config.publishUrl)
  config.routerHost = config.routerHost.trim()
  config.stateDir = path.resolve(config.stateDir || defaultStateDirectory())
  config.iconDirectory = path.resolve(config.iconDirectory || path.join(config.stateDir, 'icons'))
  config.pollMs = Number.isFinite(config.pollMs) ? Math.max(1000, Math.min(15_000, config.pollMs)) : DEFAULT_POLL_MS
  config.heartbeatMs = Number.isFinite(config.heartbeatMs) ? Math.max(10_000, Math.min(120_000, config.heartbeatMs)) : DEFAULT_HEARTBEAT_MS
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
  for (const [key, section] of Object.entries(snapshot.sections)) sections[key] = section.data
  return JSON.stringify(sections)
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
    const updates = {}
    try { updates.pc = await readPc(config) } catch {}
    if (mode === 'session') {
      try { updates.app = await readApp(config) } catch {}
      try { updates.spotify = await readSpotify(config) } catch {}
    }
    const snapshot = await collectActivitySnapshot({
      previous: envelope?.state || null,
      updates,
      starlink: { host: config.routerHost, clientNames: config.clientNames },
      readDevices,
    })
    const nextFingerprint = fingerprint(snapshot)
    const changed = nextFingerprint !== envelope?.fingerprint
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
  const spotify = mode === 'session' && !readSpotify ? createSpotifyReader() : readSpotify
  const uploaded = new Set(), iconRetryAt = new Map()
  const localIcons = config.localIcons === true
  const app = mode === 'session' && !readApp
    ? async () => {
        const section = await readForegroundApp({ iconDirectory: config.iconDirectory })
        const icon = section.data?.foreground?.icon
        const retryAt = iconRetryAt.get(icon) || 0
        if (icon && icon !== 'app' && !uploaded.has(icon)) {
          // In modalità locale l'API legge la stessa cartella: nessun relay da chiamare.
          if (localIcons) { uploaded.add(icon); return section }
          if (retryAt > now()) section.data.foreground.icon = 'app'
          else {
            try {
              if (await uploadActivityIcon({
                id: icon,
                directory: config.iconDirectory,
                endpoint: config.iconPublishUrl,
                token: config.writeToken,
                supabaseUrl: config.supabaseUrl,
                secretKey: config.supabaseSecretKey,
              })) {
                uploaded.add(icon)
                iconRetryAt.delete(icon)
              } else section.data.foreground.icon = 'app'
            } catch {
              section.data.foreground.icon = 'app'
              iconRetryAt.set(icon, now() + 30_000)
            }
            if (section.data.foreground.icon === 'app') iconRetryAt.set(icon, now() + 30_000)
          }
        }
        return section
      }
    : readApp
  const publisher = publish || createPublisher({ endpoint: config.publishUrl, token: config.writeToken })
  let failures = 0
  while (!signal?.aborted) {
    try {
      if (mode === 'session') await heartbeat(path.join(config.stateDir, 'session.json'), now())
      await collectOnce({ mode, config, readDevices, readApp: app, readSpotify: spotify, publish: publisher, now })
      failures = 0
    } catch {
      failures++
      // Non pubblicare una risposta parziale dopo un errore del router. Il
      // heartbeat della sessione resta fresco finché il processo è vivo.
    }
    if (mode === 'session') await heartbeat(path.join(config.stateDir, 'session.json'), now()).catch(() => {})
    await delay(Math.min(config.pollMs * 2 ** Math.min(failures, 4), 30_000), signal)
  }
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

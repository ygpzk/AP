export const CONTRACT = 'pzkko.activity.v1'

const DEVICE_ORDER = ['iphone-16-pro', 'iphone-se-1', 'desktop', 'epson', 'lg']
const DEVICE_NAMES = {
  'iphone-16-pro': 'iPhone 16 Pro',
  'iphone-se-1': 'iPhone SE',
  desktop: 'PC',
  epson: 'Epson',
  lg: 'LG',
}
export const TTL = {
  pc: 90_000,
  location: 90_000,
  devices: 90_000,
  app: 20_000,
  spotify: 30_000,
  sensors: 30_000,
}
const MAX_OPEN_APPS = 10
const now = () => Date.now()
const clampText = (value, max = 80) =>
  typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)
    : ''

function cleanApp(value, fallbackId = null) {
  if (!value || typeof value !== 'object') return null
  const id = /^[a-z0-9-]{1,48}$/.test(value.id || '') ? value.id : fallbackId
  if (!id) return null
  return {
    id,
    name: clampText(value.name, 40),
    icon: /^[a-z0-9-]{1,48}$/.test(value.icon || '') ? value.icon : 'app',
  }
}

function cleanOpenApps(source, foreground) {
  if (!foreground) return []
  const apps = []
  const seen = new Set()
  const add = (entry, isForeground) => {
    if (apps.length >= MAX_OPEN_APPS) return
    const app = cleanApp(entry)
    if (!app || seen.has(app.id)) return
    seen.add(app.id)
    apps.push({ ...app, foreground: isForeground })
  }
  add(foreground, true)
  const list = Array.isArray(source?.apps) ? source.apps : []
  for (const entry of list) add(entry, false)
  return apps
}

function time(value, current) {
  return Number.isSafeInteger(value) && value > current - 86_400_000 && value < current + 30_000
    ? value
    : null
}

// Da quando è in primo piano l'app: può essere anche di giorni fa.
function sinceTime(value, current) {
  return Number.isSafeInteger(value) && value > 0 && value < current + 30_000 ? value : null
}

function publicSensors(raw, current) {
  const data = {}
  if (['active', 'away', 'back'].includes(raw?.presence)) data.presence = raw.presence
  if (['speakers', 'bluetooth', 'headphones'].includes(raw?.audio)) data.audio = raw.audio
  if (sinceTime(raw?.since, current)) data.since = raw.since
  for (const key of ['controller', 'fullscreen']) if (typeof raw?.[key] === 'boolean') data[key] = raw[key]
  if (Number.isInteger(raw?.battery) && raw.battery >= 0 && raw.battery <= 100) {
    data.battery = raw.battery
    if (typeof raw.charging === 'boolean') data.charging = raw.charging
  }
  return Object.keys(data).length ? data : null
}

function section(data, updatedAt, ttl, current) {
  const at = time(updatedAt, current) ?? 0
  return {
    updatedAt: at,
    expiresAt: at ? at + ttl : 0,
    fresh: Boolean(at && current < at + ttl),
    data,
  }
}

// Copertine: Spotify (i.scdn.co), Apple (is*.mzstatic.com) o Deezer
// (cdn-images.dzcdn.net), da cui il collector risolve l'immagine quando la
// fonte è il titolo della finestra.
const ARTWORK_HOST = /^is\d{1,2}(-ssl)?\.mzstatic\.com$/
const DEEZER_ARTWORK_HOST = /^([a-z]-)?cdns?-images\.dzcdn\.net$/
function artworkUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return null
    return url.hostname === 'i.scdn.co' || ARTWORK_HOST.test(url.hostname) || DEEZER_ARTWORK_HOST.test(url.hostname) ? url.href : null
  } catch {
    return null
  }
}

function spotifyUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      url.hostname === 'open.spotify.com' &&
      /^\/(track|episode)\/[A-Za-z0-9]+\/?$/.test(url.pathname)
      ? url.href
      : null
  } catch {
    return null
  }
}

/**
 * Validate and project the agent's complete snapshot onto the public contract.
 * IP addresses, MAC addresses, window titles, tokens, and unknown devices are
 * deliberately never copied to the returned object.
 */
export function cleanSnapshot(input, current = now()) {
  if (!input || input.schema !== CONTRACT || !input.sections || typeof input.sections !== 'object') {
    throw new TypeError('Contratto attività non valido')
  }

  const source = input.sections
  const deviceSource = source.devices?.data
  const rawConnected = Array.isArray(deviceSource?.connected)
    ? deviceSource.connected
    : Array.isArray(deviceSource?.items)
      ? deviceSource.items.filter((device) => device?.connected === true).map((device) => device.id)
      : []
  const hasDeviceSample = Array.isArray(deviceSource?.connected) ||
    (Array.isArray(deviceSource?.items) && deviceSource.items.some((device) => typeof device?.connected === 'boolean'))
  const connected = new Set(
    rawConnected.filter((id) => DEVICE_ORDER.includes(id)),
  )
  const devices = DEVICE_ORDER.map((id) => ({
    id,
    name: DEVICE_NAMES[id],
    connected: hasDeviceSample ? connected.has(id) : null,
  }))

  const deviceTime = hasDeviceSample ? time(source.devices?.updatedAt, current) : null
  const placeTime = deviceTime ?? time(source.location?.updatedAt, current)
  const previousPlace = ['ufficio', 'mondo'].includes(source.location?.data?.value)
    ? source.location.data.value
    : null
  const locationValue = deviceTime
    ? (connected.has('iphone-16-pro') ? 'ufficio' : 'mondo')
    : previousPlace

  const pcData = source.pc?.data
  const sensors = publicSensors(source.sensors?.data, current)
  const appSource = source.app?.data
  const appData = appSource?.foreground ?? appSource
  const foreground = cleanApp(appData, 'unknown')
  const appSince = sinceTime(appSource?.since ?? appData?.since, current)
  const spotifyData = source.spotify?.data
  const artists = Array.isArray(spotifyData?.artists)
    ? spotifyData.artists.map((artist) => clampText(artist, 60)).filter(Boolean).slice(0, 5)
    : []
  const artwork = artworkUrl(spotifyData?.artworkUrl)
  const spotifyLink = spotifyUrl(spotifyData?.spotifyUrl)
  const durationMs = Number.isSafeInteger(spotifyData?.durationMs)
    ? Math.max(0, Math.min(86_400_000, spotifyData.durationMs))
    : 0
  const progressMs = Number.isSafeInteger(spotifyData?.progressMs)
    ? Math.max(0, Math.min(durationMs || 86_400_000, spotifyData.progressMs))
    : 0

  return {
    schema: CONTRACT,
    revision: Number.isSafeInteger(input.revision) && input.revision >= 0 ? input.revision : 0,
    publishedAt: current,
    sections: {
      pc: section(
        { online: pcData?.online === true },
        source.pc?.updatedAt,
        TTL.pc,
        current,
      ),
      location: section({ value: locationValue }, placeTime, TTL.location, current),
      devices: section({ items: devices }, deviceTime, TTL.devices, current),
      ...(sensors ? { sensors: section(sensors, source.sensors.updatedAt, TTL.sensors, current) } : {}),
      app: section(
        foreground
          ? {
              ...foreground,
              ...(appSince ? { since: appSince } : {}),
              apps: cleanOpenApps(appSource, foreground),
            }
          : null,
        source.app?.updatedAt,
        TTL.app,
        current,
      ),
      spotify: section(
        spotifyData && typeof spotifyData === 'object'
          ? {
              isPlaying: spotifyData.isPlaying === true,
              title: clampText(spotifyData.title, 120),
              artists,
              album: clampText(spotifyData.album, 100),
              artworkUrl: artwork,
              spotifyUrl: spotifyLink,
              deviceName: clampText(spotifyData.deviceName, 60),
              progressMs,
              durationMs,
              observedAt: time(spotifyData.observedAt, current),
            }
          : null,
        source.spotify?.updatedAt,
        TTL.spotify,
        current,
      ),
    },
  }
}

export function snapshotIsFresh(snapshot, key, current = now()) {
  const value = snapshot?.sections?.[key]
  return Boolean(value && Number.isFinite(value.expiresAt) && current < value.expiresAt)
}

export const deviceIds = Object.freeze([...DEVICE_ORDER])

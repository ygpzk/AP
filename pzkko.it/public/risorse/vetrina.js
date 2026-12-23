import { ascoltaAttivita } from './attivita.js'
import { ICONS } from './icone.js'
import { appIconUrl } from './icone-messaggi.js'

let current = null, feedUnsubscribe = null
const listeners = new Set()

function iconUrl(id) {
  const icon = ICONS[id]
  if (!icon) return ''
  const inner = icon[1] ? `<path d="${icon[1]}"/>` : icon[3]
  const viewBox = icon[1] ? '0 0 24 24' : icon[2]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="#1b1916">${inner}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function project(snapshot) {
  if (!snapshot?.sections) return null
  const sections = snapshot.sections
  const now = Date.now()
  const fresh = (key) => Boolean(sections[key]?.fresh && sections[key].expiresAt > now)
  const data = (key) => fresh(key) ? sections[key].data : null
  const app = data('app')
  const spotify = data('spotify')
  const place = data('location')?.value
  const observedAt = Number.isSafeInteger(spotify?.observedAt) ? spotify.observedAt : sections.spotify?.updatedAt || 0
  const progressMs = spotify?.progressMs || 0
  const durationMs = spotify?.durationMs || 0
  const inizio = observedAt - progressMs
  const music = spotify?.title ? {
    titolo: spotify.title,
    artista: (spotify.artists || []).join(', '),
    album: spotify.album || '',
    img: spotify.artworkUrl || '',
    isPlaying: spotify.isPlaying === true,
    progressMs,
    durationMs,
    observedAt,
    inizio,
    fine: inizio + durationMs,
  } : null
  const apps = app
    ? (Array.isArray(app.apps) && app.apps.length ? app.apps : [{ ...app, foreground: true }])
        .map((entry) => ({ n: entry.name || entry.id || '', i: entry.icon, su: entry.foreground === true }))
    : []
  return {
    ok: true,
    luogo: place === 'ufficio' ? 'ufficio' : place === 'mondo' ? 'giro' : null,
    app: apps,
    musica: music,
    agg: fresh('pc') ? sections.pc.updatedAt : 0,
  }
}

function ricevuto(snapshot) {
  current = project(snapshot)
  for (const listener of listeners) {
    try { listener(current) } catch (error) { console.error('vetrina adapter:', error) }
  }
}

export const vetrina = () => current

export function ascolta(listener) {
  listeners.add(listener)
  listener(current)
  if (listeners.size === 1 && !feedUnsubscribe) feedUnsubscribe = ascoltaAttivita(ricevuto)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) {
      feedUnsubscribe?.()
      feedUnsubscribe = null
    }
  }
}

export const immagine = (id) => {
  if (typeof id !== 'string' || !id) return ''
  if (/^https?:\/\//.test(id) || id.startsWith('/')) return id
  if (iconUrl(id)) return iconUrl(id)
  if (/^[a-f0-9]{16}$/.test(id)) return `/api/activity-icon?icon=${id}`
  return appIconUrl(id)
}

export function distruggiVetrina() {
  feedUnsubscribe?.()
  feedUnsubscribe = null
  listeners.clear()
  current = null
}

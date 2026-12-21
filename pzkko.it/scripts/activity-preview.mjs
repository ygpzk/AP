// Solo server di sviluppo Windows. Nessun aggiornamento dello stato pubblicato:
// i campioni rimangono in memoria e si aggiungono soltanto alla risposta locale.
import { createSessionProbe, createSensorReader, selectedSensors, sensorNames } from '../activity/windows/session.mjs'
import { createLocalSpotifyReader } from '../activity/windows/spotify-local.mjs'
import { createCoverResolver } from '../activity/windows/spotify-cover.mjs'

export function isPreviewRequest(req) {
  return req.method === 'GET' &&
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || '') &&
    req.headers['sec-fetch-site'] === 'same-origin'
}

export function createPreview({ enabled = process.env.ACTIVITY_PREVIEW_SENSORS, web = false, cacheFile } = {}) {
  const sensors = selectedSensors(enabled?.split(',').map(s => s.trim()) ?? sensorNames)
  const probe = createSessionProbe({ sensors, spotify: !web })
  const readSensors = createSensorReader({ sensors, read: probe.read })
  const catalog = createCoverResolver({ cacheFile, readOnly: true })
  let base, pending, last, timer, measuredDuration
  const readSpotify = createLocalSpotifyReader({
    run: async () => {
      const sample = await probe.read()
      if (!('spotify' in sample)) throw new Error('Spotify non disponibile')
      measuredDuration = sample.spotify?.durationMs > 0
      return sample.spotify
    },
    resolveCover: {
      async track(artist, title) {
        if (base?.title === title && base.artists?.join(', ') === artist && base.artworkUrl) {
          return { url: base.artworkUrl, durationMs: base.durationMs }
        }
        // Con una durata misurata basta la copertina già presente su disco.
        return measuredDuration ? { url: await catalog(artist, title) } : catalog.track(artist, title)
      },
    },
  })
  return async state => {
    clearTimeout(timer)
    timer = setTimeout(() => { probe.close(); last = null }, 30000)
    timer.unref()
    base = state.sections?.spotify?.data
    if (!last || Date.now() - last.at > 850) {
      pending ??= Promise.allSettled([readSensors(), web ? null : readSpotify()])
        .then(([system, music]) => {
          last = { at: Date.now(), sensors: system.value, spotify: music.value }
        }).finally(() => { pending = null })
      await pending
    }
    const sections = { ...state.sections }
    if (last.sensors) sections.sensors = last.sensors
    if (last.spotify?.data?.title) {
      const sample = last.spotify.data
      const same = sample.title === base?.title && sample.artists.join(', ') === base.artists?.join(', ')
      const artworkUrl = sample.artworkUrl || (same && base.artworkUrl) || ''
      sections.spotify = { ...last.spotify, data: { ...sample, artworkUrl } }
    }
    return { ...state, sections }
  }
}

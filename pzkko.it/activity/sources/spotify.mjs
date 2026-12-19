const CURRENT_PLAYBACK_URL = 'https://api.spotify.com/v1/me/player?additional_types=track,episode'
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

export class SpotifyPlaybackError extends Error {
  constructor(message, { status = 0, retryAfterMs = 0 } = {}) {
    super(message)
    this.name = 'SpotifyPlaybackError'
    this.status = status
    this.retryAfterMs = retryAfterMs
  }
}

function artworkUrl(item) {
  for (const images of [item.album?.images, item.images, item.show?.images]) {
    if (!Array.isArray(images)) continue
    const best = images.filter((image) => typeof image?.url === 'string' && image.url)
      .sort((a, b) => (b.width || 0) - (a.width || 0))[0]
    if (best) return best.url
  }
  return ''
}

function playbackData(body, observedAt) {
  const item = body?.item
  if (body?.device?.is_private_session === true || !item || !['track', 'episode'].includes(item.type)) {
    return emptyPlayback(observedAt)
  }

  const artists = item.type === 'track'
    ? (Array.isArray(item.artists) ? item.artists : []).map((artist) => artist?.name).filter((name) => typeof name === 'string').slice(0, 5)
    : [item.show?.name].filter((name) => typeof name === 'string')

  return {
    isPlaying: body.is_playing === true,
    title: typeof item.name === 'string' ? item.name : '',
    artists,
    album: item.type === 'track'
      ? (typeof item.album?.name === 'string' ? item.album.name : '')
      : (typeof item.show?.name === 'string' ? item.show.name : ''),
    artworkUrl: artworkUrl(item),
    spotifyUrl: typeof item.external_urls?.spotify === 'string' ? item.external_urls.spotify : '',
    deviceName: typeof body.device?.name === 'string' ? body.device.name : '',
    progressMs: Number.isSafeInteger(body.progress_ms) ? Math.max(0, body.progress_ms) : 0,
    durationMs: Number.isSafeInteger(item.duration_ms) ? Math.max(0, item.duration_ms) : 0,
    observedAt,
  }
}

/**
 * Reads the current playback for the already-authorized Spotify account.
 *
 * This is a one-shot, read-only request. The caller owns OAuth and token
 * refresh; the access token is sent only in the Authorization header and is
 * never returned, logged, cached, or written to disk here.
 *
 * The returned object is the `sections.spotify` input section:
 * `{ updatedAt, data }`. Errors reject so callers can retain an older snapshot
 * until its independent TTL expires rather than fabricating a stopped track.
 */
export async function readSpotifyPlayback({
  accessToken,
  fetchImpl = globalThis.fetch,
  signal,
  clock = Date.now,
} = {}) {
  if (typeof accessToken !== 'string' || !accessToken.trim()) {
    throw new TypeError('token Spotify mancante')
  }
  if (typeof fetchImpl !== 'function') throw new TypeError('fetch Spotify non disponibile')

  let response
  try {
    response = await fetchImpl(CURRENT_PLAYBACK_URL, {
      method: 'GET',
      headers: {
        authorization: `Bearer ${accessToken}`,
        accept: 'application/json',
      },
      cache: 'no-store',
      redirect: 'error',
      signal,
    })
  } catch {
    throw new SpotifyPlaybackError('Spotify non raggiungibile')
  }

  const observedAt = clock()
  if (response.status === 204) {
    return { updatedAt: observedAt, data: emptyPlayback(observedAt) }
  }
  if (response.status === 429) {
    throw spotifyRateLimit(response, observedAt)
  }
  if (response.status === 401) {
    throw new SpotifyPlaybackError('Token Spotify scaduto o non valido', { status: 401 })
  }
  if (response.status === 403) {
    throw new SpotifyPlaybackError('Spotify non autorizza la lettura dello stato di riproduzione', { status: 403 })
  }
  if (!response.ok) {
    throw new SpotifyPlaybackError('Lettura Spotify non riuscita', { status: response.status })
  }

  let body
  try {
    body = await response.json()
  } catch {
    throw new SpotifyPlaybackError('Risposta Spotify non valida', { status: response.status })
  }
  const data = playbackData(body, observedAt)
  return { updatedAt: observedAt, data }
}

export function spotifyRateLimit(response, now) {
  const value = response.headers?.get?.('retry-after')?.trim() || ''
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now
  return new SpotifyPlaybackError('Spotify ha limitato le richieste', {
    status: 429, retryAfterMs: Number.isSafeInteger(delay) ? Math.max(1000, delay) : 5000,
  })
}

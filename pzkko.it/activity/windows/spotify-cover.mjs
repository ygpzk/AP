// Risolve la copertina di un brano da artista e titolo tramite la ricerca
// iTunes (nessuna chiave, nessun quota): serve quando la fonte è il titolo
// della finestra di Spotify, che non porta con sé l'immagine. Le URL restituite
// stanno solo su host mzstatic di Apple, come controlla il contratto.
const ENDPOINT = 'https://itunes.apple.com/search'
const ARTWORK_HOST = /^is\d{1,2}(-ssl)?\.mzstatic\.com$/

const normalize = (value) => String(value ?? '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)|\[.*?\]/g, ' ')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()

// La ricerca restituisce artworkUrl100: la stessa immagine esiste in taglia
// maggiore cambiando il suffisso della miniatura.
export function artworkFromItunes(item) {
  const raw = typeof item?.artworkUrl100 === 'string' ? item.artworkUrl100 : ''
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || !ARTWORK_HOST.test(url.hostname)) return ''
    url.pathname = url.pathname.replace(/\/\d+x\d+bb(?=\.)/, '/600x600bb')
    return url.href
  } catch {
    return ''
  }
}

// Quota di token condivisi tra titolo e artista: 1 se coincidono del tutto.
function overlap(want, got) {
  if (!want || !got) return 0
  if (want === got) return 1
  const wanted = new Set(want.split(' '))
  const given = new Set(got.split(' '))
  let shared = 0
  for (const token of wanted) if (given.has(token)) shared++
  const ratio = shared / wanted.size
  return got.includes(want) || want.includes(got) ? Math.max(ratio, 0.75) : ratio
}

export function bestArtwork(results, artist, title) {
  const wantArtist = normalize(artist)
  const wantTitle = normalize(title)
  let best = null
  let bestScore = 0
  for (const item of Array.isArray(results) ? results : []) {
    const score = overlap(wantTitle, normalize(item?.trackName)) * 2
      + overlap(wantArtist, normalize(item?.artistName))
    if (score > bestScore) { bestScore = score; best = item }
  }
  // Il titolo deve corrispondere almeno a metà: altrimenti meglio nessuna
  // copertina che quella di un brano sbagliato.
  if (!best || bestScore < 1.5) return ''
  return artworkFromItunes(best)
}

/**
 * Cache in memoria: una ricerca per brano, i negativi ricordati per poco.
 * Non rejecting mai: senza copertina il sito mostra il suo segnaposto.
 */
export function createCoverResolver({ fetchImpl = globalThis.fetch, clock = Date.now, limit = 200, negativeTtlMs = 600_000 } = {}) {
  const cache = new Map()
  return async function resolveCover(artist, title) {
    const key = `${normalize(artist)}|${normalize(title)}`
    if (!key.replace('|', '')) return ''
    const hit = cache.get(key)
    if (hit && (hit.url || clock() - hit.at < negativeTtlMs)) return hit.url
    let url = ''
    let cacheable = false
    try {
      const term = encodeURIComponent(`${artist} ${title}`.trim())
      const response = await fetchImpl(`${ENDPOINT}?term=${term}&entity=song&limit=5&country=IT`, {
        signal: AbortSignal.timeout(6000),
        cache: 'no-store',
        redirect: 'error',
      })
      if (response.ok) {
        const body = await response.json()
        url = bestArtwork(body?.results, artist, title)
        // Solo una ricerca completata va in cache: un errore di rete no,
        // altrimenti un intoppo temporaneo toglierebbe la copertina per dieci
        // minuti interi.
        cacheable = true
      }
    } catch {
      url = ''
    }
    if (cacheable) {
      if (cache.size >= limit) cache.clear()
      cache.set(key, { url, at: clock() })
    }
    return url
  }
}

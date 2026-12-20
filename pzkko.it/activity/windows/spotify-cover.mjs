// Risolve la copertina di un brano da artista e titolo tramite la ricerca
// iTunes (nessuna chiave, nessun quota): serve quando la fonte è il titolo
// della finestra di Spotify, che non porta con sé l'immagine. Le URL restituite
// stanno solo su host mzstatic di Apple, come controlla il contratto.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ENDPOINT = 'https://itunes.apple.com/search'
const DEEZER_ENDPOINT = 'https://api.deezer.com/search'
const ARTWORK_HOST = /^is\d{1,2}(-ssl)?\.mzstatic\.com$/
const DEEZER_ARTWORK_HOST = /^([a-z]-)?cdns?-images\.dzcdn\.net$/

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

function bestScored(results, artist, title, getTitle, getArtist) {
  const wantArtist = normalize(artist)
  const wantTitle = normalize(title)
  let best = null
  let bestScore = 0
  for (const item of Array.isArray(results) ? results : []) {
    const score = overlap(wantTitle, normalize(getTitle(item))) * 2
      + overlap(wantArtist, normalize(getArtist(item)))
    if (score > bestScore) { bestScore = score; best = item }
  }
  // Il titolo deve corrispondere almeno a metà: altrimenti meglio nessuna
  // copertina che quella di un brano sbagliato.
  return bestScore >= 1.5 ? best : null
}

export function bestArtwork(results, artist, title) {
  const best = bestScored(results, artist, title, (item) => item?.trackName, (item) => item?.artistName)
  return best ? artworkFromItunes(best) : ''
}

function artworkFromDeezer(item) {
  const raw = typeof item?.album?.cover_big === 'string' ? item.album.cover_big : ''
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || !DEEZER_ARTWORK_HOST.test(url.hostname)) return ''
    return url.href
  } catch {
    return ''
  }
}

export function bestDeezerArtwork(results, artist, title) {
  const best = bestScored(results, artist, title, (item) => item?.title, (item) => item?.artist?.name)
  return best ? artworkFromDeezer(best) : ''
}

/**
 * Cache in memoria (e su disco, se cacheFile è dato: le copertine risolte
 * sopravvivono ai riavvii del collector). Una ricerca per brano, i negativi
 * ricordati per poco; se la prima ricerca non trova niente si riprova con un
 * termine più corto. Non rejecting mai: senza copertina il sito mostra il suo
 * segnaposto.
 */
export function createCoverResolver({ fetchImpl = globalThis.fetch, clock = Date.now, limit = 200, negativeTtlMs = 600_000, cacheFile = '' } = {}) {
  const cache = new Map()
  let loaded = false
  let saveTimer = null

  const load = async () => {
    if (loaded || !cacheFile) return
    loaded = true
    try {
      const raw = JSON.parse(await readFile(cacheFile, 'utf8'))
      // Dal disco tornano solo le copertine trovate: i negativi hanno una vita
      // breve in memoria e non vale la pena persistere.
      for (const [key, entry] of Object.entries(raw || {})) {
        if (entry && typeof entry.url === 'string' && entry.url && Number.isSafeInteger(entry.at)) cache.set(key, entry)
      }
    } catch { /* cache assente o illeggibile: si riparte da zero */ }
  }

  const scheduleSave = () => {
    if (!cacheFile) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      saveTimer = null
      const raw = Object.fromEntries(cache)
      const temporary = `${cacheFile}.${process.pid}.tmp`
      mkdir(path.dirname(cacheFile), { recursive: true })
        .then(() => writeFile(temporary, JSON.stringify(raw), { flag: 'wx' }))
        .then(() => rename(temporary, cacheFile))
        .catch(() => rm(temporary, { force: true }).catch(() => {}))
    }, 1500)
    if (typeof saveTimer.unref === 'function') saveTimer.unref()
  }

  // Ritorna null se la risposta non è ok; lancia se la rete non risponde.
  const searchItunes = async (term) => {
    const response = await fetchImpl(`${ENDPOINT}?term=${encodeURIComponent(term)}&entity=song&limit=8&country=IT`, {
      signal: AbortSignal.timeout(6000),
      cache: 'no-store',
      redirect: 'error',
    })
    if (!response.ok) return null
    const body = await response.json()
    return Array.isArray(body?.results) ? body.results : []
  }

  const searchDeezer = async (term) => {
    const response = await fetchImpl(`${DEEZER_ENDPOINT}?q=${encodeURIComponent(term)}&limit=8`, {
      signal: AbortSignal.timeout(6000),
      cache: 'no-store',
      redirect: 'error',
    })
    if (!response.ok) return null
    const body = await response.json()
    return Array.isArray(body?.data) ? body.data : []
  }

  const attempt = async (fn) => {
    try { return await fn() } catch { return null }
  }

  return async function resolveCover(artist, title) {
    await load()
    const key = `${normalize(artist)}|${normalize(title)}`
    if (!key.replace('|', '')) return ''
    const hit = cache.get(key)
    if (hit && (hit.url || clock() - hit.at < negativeTtlMs)) return hit.url
    const full = `${artist} ${title}`.trim()
    let url = ''
    // Solo se ogni fonte provata ha risposto si mette in cache: un errore di
    // rete non deve togliere la copertina per dieci minuti interi.
    let complete = true
    // Prima iTunes col termine completo, poi uno più corto (artista + inizio
    // del titolo); se non trova niente, Deezer, che copre molto indie.
    const results = await attempt(() => searchItunes(full))
    if (results === null) complete = false
    else {
      url = bestArtwork(results, artist, title)
      if (!url) {
        const short = full.slice(0, 64).trim()
        if (short.length < full.length) {
          const again = await attempt(() => searchItunes(short))
          if (again === null) complete = false
          else url = bestArtwork(again, artist, title)
        }
      }
    }
    if (!url) {
      const dz = await attempt(() => searchDeezer(full))
      if (dz === null) complete = false
      else url = bestDeezerArtwork(dz, artist, title)
    }
    if (complete) {
      if (cache.size >= limit) cache.clear()
      cache.set(key, { url, at: clock() })
      scheduleSave()
    }
    return url
  }
}

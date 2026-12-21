import assert from 'node:assert/strict'
import test from 'node:test'
import { artworkFromItunes, bestArtwork, bestDeezerArtwork, createCoverResolver } from './spotify-cover.mjs'

const ITUNES_ITEM = {
  trackName: 'Mitomani (con Tutti Fenomeni)',
  artistName: 'Fulminacci',
  artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/Music113/ab/cd/100x100bb.jpg',
}

test('la copertina iTunes passa a 600x600 e solo su host mzstatic', () => {
  assert.equal(
    artworkFromItunes(ITUNES_ITEM),
    'https://is1-ssl.mzstatic.com/image/thumb/Music113/ab/cd/600x600bb.jpg',
  )
  assert.equal(artworkFromItunes({ artworkUrl100: 'https://example.com/cover.jpg' }), '')
  assert.equal(artworkFromItunes({ artworkUrl100: 'http://is1-ssl.mzstatic.com/x/100x100bb.jpg' }), '')
  assert.equal(artworkFromItunes({}), '')
})

test('il miglior risultato deve corrispondere al brano richiesto', () => {
  const results = [
    { trackName: 'Un altro brano', artistName: 'Qualcun altro', artworkUrl100: ITUNES_ITEM.artworkUrl100 },
    ITUNES_ITEM,
  ]
  assert.equal(bestArtwork(results, 'Fulminacci', 'Mitomani (con Tutti Fenomeni)'),
    'https://is1-ssl.mzstatic.com/image/thumb/Music113/ab/cd/600x600bb.jpg')
  // Titolo troppo diverso: meglio nessuna copertina che quella sbagliata.
  assert.equal(bestArtwork(results, 'Fulminacci', 'Brano inesistente'), '')
  assert.equal(bestArtwork([], 'Fulminacci', 'Mitomani'), '')
})

test('il resolver cerca una volta per brano e ricorda anche i negativi', async () => {
  let calls = 0
  let now = 1_000_000
  const fetchImpl = async (url) => {
    calls++
    assert.ok(url.startsWith('https://itunes.apple.com/search?'))
    assert.ok(url.includes('entity=song'))
    return { ok: true, json: async () => ({ results: [ITUNES_ITEM] }) }
  }
  const resolve = createCoverResolver({ fetchImpl, clock: () => now })
  const first = await resolve('Fulminacci', 'Mitomani (con Tutti Fenomeni)')
  assert.equal(first, 'https://is1-ssl.mzstatic.com/image/thumb/Music113/ab/cd/600x600bb.jpg')
  assert.equal(await resolve('Fulminacci', 'Mitomani (con Tutti Fenomeni)'), first)
  assert.equal(calls, 1, 'secondo giro servito dalla cache')

  const missing = createCoverResolver({
    fetchImpl: async () => { calls++; return { ok: true, json: async () => ({ results: [] }) } },
    clock: () => now,
  })
  assert.equal(await missing('X', 'Y'), '')
  assert.equal(await missing('X', 'Y'), '', 'negativo in cache')
  now += 600_001
  assert.equal(await missing('X', 'Y'), '', 'negativo scaduto: riprova')
})

test('un errore di rete non rifiuta: restituisce vuoto e non lo mette in cache', async () => {
  let calls = 0
  const resolve = createCoverResolver({
    fetchImpl: async () => { calls++; throw new Error('rete giù') },
  })
  assert.equal(await resolve('Fulminacci', 'Mitomani'), '')
  assert.equal(await resolve('Fulminacci', 'Mitomani'), '')
  assert.equal(calls, 4, 'errore di rete non cachato: si riprova (iTunes + Deezer)')
})

test('se la prima ricerca non trova il brano riprova con un termine più corto', async () => {
  const terms = []
  const resolve = createCoverResolver({
    fetchImpl: async (url) => {
      const term = new URL(url).searchParams.get('term')
      terms.push(term)
      // La query completa non trova nulla, quella corta sì.
      const results = term.length > 70 ? [] : [ITUNES_ITEM]
      return { ok: true, json: async () => ({ results }) }
    },
  })
  const url = await resolve('Fulminacci', 'Mitomani (con Tutti Fenomeni) e altri ospiti speciali e coro')
  assert.equal(url, 'https://is1-ssl.mzstatic.com/image/thumb/Music113/ab/cd/600x600bb.jpg')
  assert.equal(terms.length, 2)
  assert.ok(terms[1].length < terms[0].length)
})

test('la cache su disco sopravvive a un nuovo resolver', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const path = await import('node:path')
  const directory = await mkdtemp(path.join(tmpdir(), 'cover-cache-'))
  try {
    const cacheFile = path.join(directory, 'spotify-covers.json')
    const first = createCoverResolver({
      cacheFile,
      fetchImpl: async () => ({ ok: true, json: async () => ({ results: [ITUNES_ITEM] }) }),
    })
    assert.ok(await first('Fulminacci', 'Mitomani (con Tutti Fenomeni)'))
    await new Promise((resolve) => setTimeout(resolve, 1800)) // il salvataggio è differito
    // Un resolver nuovo, con la rete giù: la copertina arriva dal disco.
    const second = createCoverResolver({
      cacheFile,
      fetchImpl: async () => { throw new Error('rete giù') },
    })
    assert.equal(await second('Fulminacci', 'Mitomani (con Tutti Fenomeni)'),
      'https://is1-ssl.mzstatic.com/image/thumb/Music113/ab/cd/600x600bb.jpg')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

const DEEZER_ITEM = {
  title: 'Homecountry',
  artist: { name: 'Legan Lux' },
  album: { cover_big: 'https://cdn-images.dzcdn.net/images/cover/be45586b28babc5f13dd8933d0785704/500x500-000000-80-0-0.jpg' },
}

test('completa una vecchia copertina senza durata al primo ascolto, anche via Deezer', async () => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const path = await import('node:path')
  const dir = await mkdtemp(path.join(tmpdir(), 'cover-upgrade-'))
  try {
    const cacheFile = path.join(dir, 'cache.json')
    const url = artworkFromItunes(ITUNES_ITEM)
    await writeFile(cacheFile, JSON.stringify({ 'legan lux|homecountry': { url, at: Date.now() } }))
    let calls = 0
    const resolve = createCoverResolver({ cacheFile, fetchImpl: async () => {
      calls++
      return { ok: true, json: async () => ({ results: [], data: [{ ...DEEZER_ITEM, duration: 227 }] }) }
    } })
    for (let i = 0; i < 2; i++) assert.deepEqual(await resolve.track('Legan Lux', 'Homecountry'), { url, durationMs: 227000 })
    assert.equal(calls, 2)
    await new Promise(resolve => setTimeout(resolve, 1800))
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('Deezer copre i brani che iTunes non ha', async () => {
  assert.equal(bestDeezerArtwork([DEEZER_ITEM], 'Legan Lux', 'Homecountry'), DEEZER_ITEM.album.cover_big)
  assert.equal(bestDeezerArtwork([DEEZER_ITEM], 'Legan Lux', 'Brano inesistente'), '')
  // Host deezer falsi vengono rifiutati.
  assert.equal(bestDeezerArtwork([{ ...DEEZER_ITEM, album: { cover_big: 'https://cdn-images.dzcdn.net.evil.example/x.jpg' } }], 'Legan Lux', 'Homecountry'), '')
})

test('il resolver cade su Deezer quando iTunes non trova niente', async () => {
  const calls = []
  const resolve = createCoverResolver({
    fetchImpl: async (url) => {
      calls.push(url)
      if (url.includes('itunes.apple.com')) return { ok: true, json: async () => ({ results: [] }) }
      return { ok: true, json: async () => ({ data: [DEEZER_ITEM] }) }
    },
  })
  const url = await resolve('Legan Lux', 'Homecountry')
  assert.equal(url, DEEZER_ITEM.album.cover_big)
  assert.equal(calls.length, 2, 'una query iTunes e una Deezer')
  assert.ok(calls[1].includes('api.deezer.com'))
})

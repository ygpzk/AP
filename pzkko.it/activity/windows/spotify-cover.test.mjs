import assert from 'node:assert/strict'
import test from 'node:test'
import { artworkFromItunes, bestArtwork, createCoverResolver } from './spotify-cover.mjs'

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

test('un errore di rete non rifiuta: restituisce vuoto e non lo metti in cache', async () => {
  let calls = 0
  const resolve = createCoverResolver({
    fetchImpl: async () => { calls++; throw new Error('rete giù') },
  })
  assert.equal(await resolve('Fulminacci', 'Mitomani'), '')
  assert.equal(await resolve('Fulminacci', 'Mitomani'), '')
  assert.equal(calls, 2, 'errore di rete non cachato: si riprova')
})

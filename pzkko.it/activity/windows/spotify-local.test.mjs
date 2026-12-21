import assert from 'node:assert/strict'
import test from 'node:test'
import { createLocalSpotifyReader } from './spotify-local.mjs'
import { loadConfig } from './collector.mjs'

const aliases = {
  'iphone-16-pro': ['primary'], 'iphone-se-1': ['secondary'], desktop: ['desktop'],
  epson: ['printer'], lg: ['tv'],
}

function baseEnv() {
  return {
    ACTIVITY_ROUTER_HOST: 'router.local',
    ACTIVITY_CLIENT_NAMES: JSON.stringify(aliases),
    ACTIVITY_PUBLISH_URL: 'https://example.com/api/activity/',
    ACTIVITY_WRITE_TOKEN: 'local-test-token',
  }
}

test('la fonte Spotify predefinita è locale; «web» resta selezionabile', async () => {
  const local = await loadConfig(baseEnv())
  assert.equal(local.spotifySource, 'local')
  const web = await loadConfig({ ...baseEnv(), ACTIVITY_SPOTIFY_SOURCE: 'web' })
  assert.equal(web.spotifySource, 'web')
  const invalid = await loadConfig({ ...baseEnv(), ACTIVITY_SPOTIFY_SOURCE: 'altro' })
  assert.equal(invalid.spotifySource, 'local')
})

test('il reader locale mappa il brano e restituisce vuoto senza sessione', async () => {
  let now = 1_000_000
  const clock = () => now
  const playing = createLocalSpotifyReader({
    clock,
    run: async () => ({ artist: 'Fulminacci', title: 'Mitomani (con Tutti Fenomeni)' }),
  })
  const section = await playing()
  assert.equal(section.updatedAt, now)
  assert.deepEqual(section.data, {
    isPlaying: true,
    title: 'Mitomani (con Tutti Fenomeni)',
    artists: ['Fulminacci'],
    album: '',
    artworkUrl: '',
    spotifyUrl: '',
    deviceName: '',
    progressMs: 0,
    durationMs: 0,
    observedAt: now,
  })

  const idle = createLocalSpotifyReader({ clock, run: async () => null })
  now += 1000
  const empty = await idle()
  assert.equal(empty.data.isPlaying, false)
  assert.equal(empty.data.title, '')
  assert.deepEqual(empty.data.artists, [])
  assert.equal(empty.data.observedAt, now)

  const noArtist = createLocalSpotifyReader({ clock, run: async () => ({ artist: '', title: 'Brano' }) })
  assert.deepEqual((await noArtist()).data.artists, [])

  // Il testo di controllo non attraversa il confine verso il contratto.
  const dirty = createLocalSpotifyReader({
    clock,
    run: async () => ({ artist: 'Artista\u0000nascosto', title: '  Brano  ' }),
  })
  const cleaned = await dirty()
  assert.equal(cleaned.data.title, 'Brano')
  assert.equal(cleaned.data.artists[0].includes('\u0000'), false)
})

test('un errore del reader locale rifiuta e non fabrika uno stato', async () => {
  const reader = createLocalSpotifyReader({
    run: async () => { throw new Error('Lettura Spotify locale non riuscita') },
  })
  await assert.rejects(reader(), /non riuscita/)
})

test('Windows: posizione reale, pausa, seek, ripresa e durata hanno precedenza sul catalogo', async () => {
  let now = 1_000_000
  const sample = { title: 'A', artist: 'B', album: 'EP', durationMs: 200000, progressMs: 62000 }
  const reader = createLocalSpotifyReader({
    clock: () => now, run: async () => sample,
    resolveCover: { track: async () => ({ url: 'cover', durationMs: 190000 }) },
  })
  assert.equal((await reader()).data.progressMs, 62000)
  await new Promise(setImmediate)
  sample.isPlaying = false
  now += 1000
  assert.equal((await reader()).data.isPlaying, false)
  sample.progressMs = 80000
  assert.equal((await reader()).data.progressMs, 80000)
  now += 60000
  sample.isPlaying = true
  delete sample.progressMs
  const resumed = (await reader()).data
  assert.equal(now - resumed.observedAt, 80000)
  assert.equal(resumed.durationMs, 200000)
  assert.equal(resumed.album, 'EP')
})

test('la copertina arriva in background al cambio di brano e si azzera senza musica', async () => {
  let now = 1_000_000
  const clock = () => now
  let current = { artist: 'Fulminacci', title: 'Mitomani' }
  const requested = []
  const reader = createLocalSpotifyReader({
    clock,
    run: async () => current,
    resolveCover: async (artist, title) => {
      requested.push(`${artist}|${title}`)
      return 'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg'
    },
  })
  // Primo giro: il brano c'è, la copertina è ancora in arrivo.
  const first = await reader()
  assert.equal(first.data.artworkUrl, '')
  // La risoluzione in background completa: ai giri successivi la copertina c'è.
  await new Promise((resolve) => setImmediate(resolve))
  now += 1000
  const second = await reader()
  assert.equal(second.data.artworkUrl, 'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg')
  assert.deepEqual(requested, ['Fulminacci|Mitomani'], 'una sola ricerca per brano')
  now += 1000
  assert.equal((await reader()).data.artworkUrl, second.data.artworkUrl, 'nessuna nuova ricerca')

  // Cambio brano: la copertina riparte da vuoto e si risolve per il nuovo.
  current = { artist: 'Tutti Fenomeni', title: 'Mao' }
  now += 1000
  assert.equal((await reader()).data.artworkUrl, '')
  await new Promise((resolve) => setImmediate(resolve))
  now += 1000
  assert.equal((await reader()).data.artworkUrl, 'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg')
  assert.deepEqual(requested, ['Fulminacci|Mitomani', 'Tutti Fenomeni|Mao'])

  // Senza musica la copertina si azzera.
  current = null
  now += 1000
  const empty = await reader()
  assert.equal(empty.data.artworkUrl, '')
  assert.equal(empty.data.title, '')
})

test('se la copertina fallisce il reader riprova finché il brano resta lo stesso', async () => {
  let now = 1_000_000
  const clock = () => now
  let attempts = 0
  const reader = createLocalSpotifyReader({
    clock,
    coverRetryMs: 45_000,
    run: async () => ({ artist: 'Fulminacci', title: 'Mitomani' }),
    resolveCover: async () => {
      attempts++
      return attempts >= 2 ? 'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg' : ''
    },
  })
  assert.equal((await reader()).data.artworkUrl, '')
  await new Promise((resolve) => setImmediate(resolve))
  now += 1000
  assert.equal((await reader()).data.artworkUrl, '', 'primo tentativo vuoto')
  assert.equal(attempts, 1)
  // Prima del retry non si cerca di nuovo.
  now += 30_000
  await reader()
  assert.equal(attempts, 1)
  // Dopo il retry la copertina arriva.
  now += 20_000
  await reader()
  await new Promise((resolve) => setImmediate(resolve))
  now += 1000
  assert.equal((await reader()).data.artworkUrl, 'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg')
  assert.equal(attempts, 2)
})

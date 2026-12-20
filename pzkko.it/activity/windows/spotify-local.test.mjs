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

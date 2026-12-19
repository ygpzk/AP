import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { authorizeSpotify, createSpotifyReader, redirectUri } from './spotify-oauth.mjs'
import { readSpotifyPlayback, SpotifyPlaybackError } from './spotify.mjs'

function response(status, body, headers = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (name) => headers[name.toLowerCase()] ?? null },
    json: async () => body,
  }
}

test('proietta solo i campi Spotify previsti dal contratto', async () => {
  const calls = []
  const result = await readSpotifyPlayback({
    accessToken: 'token-only-for-test',
    clock: () => 1_800_000_000_000,
    fetchImpl: async (url, options) => {
      calls.push({ url, options })
      return response(200, {
        is_playing: true,
        progress_ms: 12_345,
        item: {
          type: 'track',
          name: 'Brano di prova',
          duration_ms: 180_000,
          external_urls: { spotify: 'https://open.spotify.com/track/abc123' },
          artists: [{ name: 'Artista' }],
          album: {
            name: 'Album',
            images: [
              { url: 'https://i.scdn.co/image/small', width: 64 },
              { url: 'https://i.scdn.co/image/large', width: 640 },
            ],
          },
        },
        device: { name: 'Telefono', id: 'device-id-must-not-leak' },
        context: { uri: 'spotify:playlist:private-context' },
      })
    },
  })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://api.spotify.com/v1/me/player?additional_types=track,episode')
  assert.equal(calls[0].options.method, 'GET')
  assert.equal(calls[0].options.headers.authorization, 'Bearer token-only-for-test')
  assert.deepEqual(result, {
    updatedAt: 1_800_000_000_000,
    data: {
      isPlaying: true,
      title: 'Brano di prova',
      artists: ['Artista'],
      album: 'Album',
      artworkUrl: 'https://i.scdn.co/image/large',
      spotifyUrl: 'https://open.spotify.com/track/abc123',
      deviceName: 'Telefono',
      progressMs: 12_345,
      durationMs: 180_000,
      observedAt: 1_800_000_000_000,
    },
  })
  assert.equal(JSON.stringify(result).includes('device-id-must-not-leak'), false)
  assert.equal(JSON.stringify(result).includes('private-context'), false)
})

test('tratta 204 come una lettura fresca senza riproduzione', async () => {
  const result = await readSpotifyPlayback({
    accessToken: 'token',
    clock: () => 1_800_000_000_000,
    fetchImpl: async () => response(204),
  })
  assert.equal(result.updatedAt, 1_800_000_000_000)
  assert.equal(result.data.isPlaying, false)
  assert.equal(result.data.title, '')
  assert.equal(result.data.observedAt, 1_800_000_000_000)
})

test('supporta episodi mostrando il nome del podcast', async () => {
  const result = await readSpotifyPlayback({
    accessToken: 'token',
    clock: () => 1_800_000_000_000,
    fetchImpl: async () => response(200, {
      is_playing: false,
      item: {
        type: 'episode',
        name: 'Episodio',
        duration_ms: 600_000,
        show: { name: 'Podcast', images: [{ url: 'https://i.scdn.co/image/podcast', width: 300 }] },
        external_urls: { spotify: 'https://open.spotify.com/episode/episode123' },
      },
      device: { name: 'Auto Bluetooth' },
    }),
  })
  assert.equal(result.data.title, 'Episodio')
  assert.deepEqual(result.data.artists, ['Podcast'])
  assert.equal(result.data.album, 'Podcast')
  assert.equal(result.data.artworkUrl, 'https://i.scdn.co/image/podcast')
  assert.equal(result.data.deviceName, 'Auto Bluetooth')
})

test('propaga 429 con Retry-After senza fare retry automatico', async () => {
  let calls = 0
  await assert.rejects(readSpotifyPlayback({
    accessToken: 'token',
    fetchImpl: async () => { calls++; return response(429, {}, { 'retry-after': '7' }) },
  }), (error) => {
    assert.ok(error instanceof SpotifyPlaybackError)
    assert.equal(error.status, 429)
    assert.equal(error.retryAfterMs, 7000)
    return true
  })
  assert.equal(calls, 1)
})

test('distingue autorizzazione mancante e risposta non raggiungibile', async () => {
  await assert.rejects(readSpotifyPlayback({
    accessToken: 'token',
    fetchImpl: async () => response(401, {}),
  }), (error) => error instanceof SpotifyPlaybackError && error.status === 401)

  await assert.rejects(readSpotifyPlayback({
    accessToken: 'token',
    fetchImpl: async () => { throw new Error('test network error') },
  }), /Spotify non raggiungibile/)
})

test('la sessione privata sostituisce ogni metadato con uno stato vuoto fresco', async () => {
  const read = (result) => readSpotifyPlayback({ accessToken: 'test', clock: () => 100, fetchImpl: async () => result })
  const privateSample = await read(response(200, {
    is_playing: true, device: { is_private_session: true, name: 'Privato' },
    item: { type: 'track', name: 'Segreto' },
  }))
  assert.deepEqual(privateSample, await read(response(204)))
})

test('il reader rinnova dopo riavvio, 401 e scadenza, conserva la rotazione e rispetta Retry-After', async () => {
  let now = 100_000
  let record = { clientId: 'app', refreshToken: 'refresh-1' }
  const store = { load: async () => record, save: async (value) => { record = value } }
  let refreshes = 0
  let reads = 0
  const options = { store, clock: () => now, fetchImpl: async (url, options) => {
    if (url === 'https://accounts.spotify.com/api/token') {
      refreshes++
      assert.equal(options.body.get('refresh_token'), refreshes === 1 ? 'refresh-1' : 'refresh-2')
      return response(200, {
        access_token: `access-${refreshes}`, expires_in: 3600,
        ...(refreshes === 1 ? { refresh_token: 'refresh-2' } : {}),
      })
    }
    assert.equal(options.headers.authorization, `Bearer access-${refreshes}`)
    reads++
    if (reads === 1) return response(401)
    if (reads === 3) return response(429, {}, { 'retry-after': '7200' })
    return response(204)
  } }
  const read = createSpotifyReader(options)
  await Promise.all([read(), read()])
  assert.equal(refreshes, 2)
  assert.equal(reads, 2)
  await assert.rejects(read(), (e) => e.retryAfterMs === 7_200_000)
  now += 60_000
  await assert.rejects(read(), (e) => e.retryAfterMs === 7_140_000)
  assert.equal(reads, 3)
  now += 7_140_000
  await read()
  await createSpotifyReader(options)()
  assert.equal(refreshes, 4)
  assert.deepEqual(record, { clientId: 'app', refreshToken: 'refresh-2' })
})

test('PKCE loopback: ignora state estraneo, scambia il codice con verifier, salva solo il refresh', async () => {
  const clientId = 'a'.repeat(32)
  let challenge
  let callbackRequest
  let actualRedirect
  let record
  const send = async (target) => {
    const url = new URL(target)
    assert.equal(url.origin, 'https://accounts.spotify.com')
    assert.equal(url.searchParams.get('scope'), 'user-read-playback-state')
    actualRedirect = url.searchParams.get('redirect_uri')
    const callback = new URL(actualRedirect)
    assert.ok(callback.port)
    const registered = new URL(redirectUri)
    registered.port = callback.port
    assert.equal(actualRedirect, registered.href)
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
    challenge = url.searchParams.get('code_challenge')
    callback.search = new URLSearchParams({ state: 'invalid', code: 'fake' })
    assert.equal((await fetch(callback)).status, 400)
    callback.searchParams.set('state', url.searchParams.get('state'))
    assert.equal((await fetch(callback)).status, 200)
  }
  await authorizeSpotify({
    clientId, announce: (url) => { callbackRequest = send(url) },
    store: { save: async (saved) => { record = saved } },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://accounts.spotify.com/api/token')
      assert.equal(options.body.get('code'), 'fake')
      assert.equal(options.body.get('redirect_uri'), actualRedirect)
      assert.equal(createHash('sha256').update(options.body.get('code_verifier')).digest('base64url'), challenge)
      return response(200, { access_token: 'fake', expires_in: 3600, refresh_token: 'offline' })
    },
  })
  await callbackRequest
  assert.deepEqual(record, { clientId, refreshToken: 'offline' })
})

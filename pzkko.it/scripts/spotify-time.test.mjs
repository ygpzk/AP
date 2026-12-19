import assert from 'node:assert/strict'
import test from 'node:test'
import { spotifyPosition } from '../public/assets/spotify-time.js'

const track = { isPlaying: true, progressMs: 12_000, durationMs: 180_000 }

test('il timer avanza dal campione Spotify, non dalla pubblicazione', () => {
  assert.equal(spotifyPosition(track, 1_000_000, 1_005_000), 17_000)
  assert.equal(spotifyPosition(track, 1_000_000, 1_010_000), 22_000)
})

test('in pausa il timer resta fermo anche tra due pubblicazioni', () => {
  assert.equal(spotifyPosition({ ...track, isPlaying: false }, 1_000_000, 1_010_000), 12_000)
})

test('non sottrae tempo per uno skew dell orologio e limita la posizione alla durata', () => {
  assert.equal(spotifyPosition(track, 1_010_000, 1_000_000), 12_000)
  assert.equal(spotifyPosition(track, 1_000_000, 1_200_000), 180_000)
  assert.equal(spotifyPosition({ ...track, progressMs: -5 }, 1_000_000, 1_000_000), 0)
})

test('senza una durata valida non mostra una posizione inventata', () => {
  assert.equal(spotifyPosition(null, 1_000_000, 1_000_000), 0)
  assert.equal(spotifyPosition({ ...track, durationMs: 0 }, 1_000_000, 1_000_000), 0)
})

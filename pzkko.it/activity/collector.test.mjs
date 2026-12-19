import test from 'node:test'
import assert from 'node:assert/strict'
import { CONTRACT } from './contract.mjs'
import { collectActivitySnapshot } from './collector.mjs'

const updatedAt = Date.now()
const localOptions = {
  host: 'router.local',
  clientNames: {
    'iphone-16-pro': ['primary-phone', 'primary-alias'],
    'iphone-se-1': ['secondary-phone', 'secondary-alias'],
    desktop: ['desktop-client'],
    epson: ['printer-client'],
    lg: ['television-client'],
  },
}

test('merges the Starlink getter section directly into the versioned public contract', async () => {
  let received
  const snapshot = await collectActivitySnapshot({
    previous: {
      schema: CONTRACT,
      revision: 8,
      sections: {
        pc: { updatedAt, data: { online: true } },
      },
    },
    starlink: localOptions,
    readDevices: async (options) => {
      received = options
      return {
        updatedAt,
        data: { connected: ['iphone-16-pro', 'iphone-se-1', 'desktop', 'epson', 'lg'] },
      }
    },
  })

  assert.deepEqual(received, localOptions)
  assert.equal(snapshot.revision, 9)
  assert.equal(snapshot.sections.location.data.value, 'ufficio')
  assert.deepEqual(
    snapshot.sections.devices.data.items.map(({ id, connected }) => ({ id, connected })),
    [
      { id: 'iphone-16-pro', connected: true },
      { id: 'iphone-se-1', connected: true },
      { id: 'desktop', connected: true },
      { id: 'epson', connected: true },
      { id: 'lg', connected: true },
    ],
  )
  const serialized = JSON.stringify(snapshot)
  for (const privateName of Object.values(localOptions.clientNames).flat()) {
    assert.equal(serialized.includes(privateName), false)
  }
  assert.equal(serialized.includes(localOptions.host), false)
})

test('preserves independent source sections when refreshing Starlink', async () => {
  const oldSpotifyAt = updatedAt - 1000
  const snapshot = await collectActivitySnapshot({
    previous: {
      schema: CONTRACT,
      revision: 2,
      sections: {
        spotify: {
          updatedAt: oldSpotifyAt,
          data: { title: 'A track', artists: ['An artist'], durationMs: 1000, progressMs: 100 },
        },
      },
    },
    starlink: localOptions,
    updates: { pc: { updatedAt, data: { online: true } } },
    readDevices: async () => ({
      updatedAt,
      data: { connected: ['iphone-se-1'] },
    }),
  })

  assert.equal(snapshot.sections.spotify.updatedAt, oldSpotifyAt)
  assert.equal(snapshot.sections.spotify.data.title, 'A track')
  assert.equal(snapshot.sections.location.data.value, 'mondo')
})

test('does not publish a fabricated empty network or location after router failure', async () => {
  await assert.rejects(
    collectActivitySnapshot({
      starlink: localOptions,
      readDevices: async () => { throw new Error('router unavailable') },
    }),
    /router unavailable/,
  )
})

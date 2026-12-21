import test from 'node:test'
import assert from 'node:assert/strict'
import { CONTRACT, cleanSnapshot, deviceIds, snapshotIsFresh } from './contract.mjs'

const instant = 1_800_000_000_000

function baseSnapshot() {
  return {
    schema: CONTRACT,
    revision: 3,
    sections: {
      pc: { updatedAt: instant, data: { online: true } },
      location: { updatedAt: instant },
      devices: {
        updatedAt: instant,
        data: { connected: ['iphone-16-pro', 'iphone-se-1', 'desktop', 'epson', 'lg', 'oppo', 'dvr'] },
      },
      app: {
        updatedAt: instant,
        data: {
          foreground: { id: 'editor', name: 'Editor', icon: 'vscode', windowTitle: 'private file.txt' },
          since: instant - 5000,
          apps: [
            { id: 'editor', name: 'Editor', icon: 'vscode', foreground: true, path: 'C:\\private\\editor.exe' },
            { id: 'chrome', name: 'chrome', icon: '0123456789abcdef', windowTitle: 'segreto' },
            { id: 'editor', name: 'Doppione', icon: 'app' },
            { id: 'bad id', name: 'Non valida', icon: 'app' },
          ],
        },
      },
      spotify: {
        updatedAt: instant,
        data: {
          isPlaying: true,
          title: 'Track',
          artists: ['Artist'],
          album: 'Album',
          artworkUrl: 'https://i.scdn.co/image/example',
          spotifyUrl: 'https://open.spotify.com/track/0123456789abcdef',
          deviceName: 'Alberto’s phone',
          progressMs: 1200,
          durationMs: 5000,
          observedAt: instant,
          accessToken: 'must-not-leak',
        },
      },
    },
  }
}

test('rejects unknown contract versions', () => {
  assert.throws(() => cleanSnapshot({ schema: 'old', sections: {} }, instant), /non valido/)
})

test('derives office only from the iPhone 16 Pro and whitelists public devices', () => {
  const result = cleanSnapshot(baseSnapshot(), instant)
  assert.equal(result.sections.location.data.value, 'ufficio')
  assert.deepEqual(result.sections.devices.data.items.map((device) => device.id), deviceIds)
  assert.equal(result.sections.devices.data.items.find((device) => device.id === 'iphone-se-1').connected, true)
  assert.equal(result.sections.devices.data.items.some((device) => device.id === 'oppo'), false)
  assert.equal(result.sections.devices.data.items.some((device) => device.id === 'dvr'), false)
})

test('the SE does not determine location when the 16 Pro is absent', () => {
  const input = baseSnapshot()
  input.sections.devices.data.connected = ['iphone-se-1', 'desktop']
  assert.equal(cleanSnapshot(input, instant).sections.location.data.value, 'mondo')
})

test('projects only approved foreground-app and Spotify fields', () => {
  const result = cleanSnapshot(baseSnapshot(), instant)
  assert.deepEqual(result.sections.app.data, {
    id: 'editor',
    name: 'Editor',
    icon: 'vscode',
    since: instant - 5000,
    apps: [
      { id: 'editor', name: 'Editor', icon: 'vscode', foreground: true },
      { id: 'chrome', name: 'chrome', icon: '0123456789abcdef', foreground: false },
    ],
  })
  assert.equal('windowTitle' in result.sections.app.data, false)
  assert.equal(JSON.stringify(result).includes('segreto'), false)
  assert.equal(JSON.stringify(result).includes('private'), false)
  assert.equal('accessToken' in result.sections.spotify.data, false)
  assert.equal(result.sections.spotify.data.spotifyUrl, 'https://open.spotify.com/track/0123456789abcdef')
  assert.equal(result.sections.spotify.data.artworkUrl, 'https://i.scdn.co/image/example')
})

test('legacy snapshots with only the foreground app list that single app', () => {
  const input = baseSnapshot()
  delete input.sections.app.data.apps
  const result = cleanSnapshot(input, instant)
  assert.deepEqual(result.sections.app.data, {
    id: 'editor',
    name: 'Editor',
    icon: 'vscode',
    since: instant - 5000,
    apps: [{ id: 'editor', name: 'Editor', icon: 'vscode', foreground: true }],
  })
})

test('drops a non-numeric or future since timestamp', () => {
  const input = baseSnapshot()
  input.sections.app.data.since = instant + 60_000
  assert.equal('since' in cleanSnapshot(input, instant).sections.app.data, false)
  input.sections.app.data.since = 'ieri'
  assert.equal('since' in cleanSnapshot(input, instant).sections.app.data, false)
  input.sections.app.data.since = instant - 3 * 86_400_000
  assert.equal(cleanSnapshot(input, instant).sections.app.data.since, instant - 3 * 86_400_000)
})

test('caps the open-app list and always puts the foreground app first', () => {
  const input = baseSnapshot()
  input.sections.app.data.apps = Array.from({ length: 20 }, (_, index) => ({
    id: `app-${index}`,
    name: `App ${index}`,
    icon: '0123456789abcdef',
  }))
  const apps = cleanSnapshot(input, instant).sections.app.data.apps
  assert.equal(apps.length, 10)
  assert.equal(apps[0].id, 'editor')
  assert.equal(apps[0].foreground, true)
  assert.equal(apps.filter((app) => app.foreground).length, 1)
  assert.equal(apps[1].id, 'app-0')
})

test('rejects non-Spotify artwork and links', () => {
  const input = baseSnapshot()
  input.sections.spotify.data.artworkUrl = 'https://example.com/image.jpg'
  input.sections.spotify.data.spotifyUrl = 'https://example.com/track'
  const result = cleanSnapshot(input, instant)
  assert.equal(result.sections.spotify.data.artworkUrl, null)
  assert.equal(result.sections.spotify.data.spotifyUrl, null)
})

test('accetta le copertine Apple mzstatic e rifiuta host simili', () => {
  const input = baseSnapshot()
  input.sections.spotify.data.artworkUrl = 'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg'
  assert.equal(cleanSnapshot(input, instant).sections.spotify.data.artworkUrl,
    'https://is1-ssl.mzstatic.com/image/thumb/Music/600x600bb.jpg')
  input.sections.spotify.data.artworkUrl = 'https://is1-ssl.mzstatic.com.evil.example/x.jpg'
  assert.equal(cleanSnapshot(input, instant).sections.spotify.data.artworkUrl, null)
  input.sections.spotify.data.artworkUrl = 'https://mzstatic.com/x.jpg'
  assert.equal(cleanSnapshot(input, instant).sections.spotify.data.artworkUrl, null)
  input.sections.spotify.data.artworkUrl = 'https://cdn-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg'
  assert.equal(cleanSnapshot(input, instant).sections.spotify.data.artworkUrl,
    'https://cdn-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg')
  input.sections.spotify.data.artworkUrl = 'https://cdn-images.dzcdn.net.evil.example/x.jpg'
  assert.equal(cleanSnapshot(input, instant).sections.spotify.data.artworkUrl, null)
})

test('expires sections independently', () => {
  const result = cleanSnapshot(baseSnapshot(), instant + 15_000)
  assert.equal(snapshotIsFresh(result, 'pc', instant + 15_000), true)
  assert.equal(snapshotIsFresh(result, 'app', instant + 25_000), false)
  assert.equal(snapshotIsFresh(result, 'spotify', instant + 15_000), true)
  assert.equal(snapshotIsFresh(result, 'spotify', instant + 31_000), false)
})

test('missing sections start stale instead of receiving a fabricated fresh timestamp', () => {
  const result = cleanSnapshot({ schema: CONTRACT, sections: {} }, instant)
  for (const key of ['pc', 'location', 'devices', 'app', 'spotify']) {
    assert.equal(result.sections[key].fresh, false)
    assert.equal(snapshotIsFresh(result, key, instant), false)
  }
  assert.equal(result.sections.location.data.value, null)
  assert.equal(result.sections.devices.data.items.find((device) => device.id === 'iphone-16-pro').connected, null)
})

test('a sanitized snapshot can safely cross the public API boundary again', () => {
  const first = cleanSnapshot(baseSnapshot(), instant)
  const second = cleanSnapshot(first, instant + 1000)
  assert.equal(second.sections.location.data.value, 'ufficio')
  assert.equal(second.sections.app.data.name, 'Editor')
  assert.equal(second.sections.spotify.data.title, 'Track')
  assert.equal(second.sections.devices.data.items.find((device) => device.id === 'iphone-16-pro').connected, true)
})

test('a failed or missing router sample does not turn an unknown location into world', () => {
  const input = {
    schema: CONTRACT,
    sections: {
      devices: { updatedAt: instant, data: { connected: ['iphone-16-pro'] } },
      location: { updatedAt: instant, data: { value: 'ufficio' } },
    },
  }
  const prior = cleanSnapshot(input, instant)
  const withoutNewSample = cleanSnapshot({
    schema: CONTRACT,
    sections: { location: prior.sections.location },
  }, instant + 1000)
  assert.equal(withoutNewSample.sections.location.data.value, 'ufficio')
  assert.equal(withoutNewSample.sections.devices.data.items.find((device) => device.id === 'iphone-16-pro').connected, null)

  const neverKnown = cleanSnapshot({ schema: CONTRACT, sections: {} }, instant)
  assert.equal(neverKnown.sections.location.data.value, null)
})

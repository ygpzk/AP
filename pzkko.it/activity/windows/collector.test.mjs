import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { collectOnce } from './collector.mjs'
import { readForegroundApp } from './foreground.mjs'

const root = process.env.OPENCODE_TEMP || path.join(os.tmpdir(), 'opencode')
await mkdir(root, { recursive: true })
const aliases = {
  'iphone-16-pro': ['primary'], 'iphone-se-1': ['secondary'], desktop: ['desktop'],
  epson: ['printer'], lg: ['tv'],
}

async function fixture(t) {
  const stateDir = await mkdtemp(path.join(root, 'activity-test-'))
  t.after(async () => { const { rm } = await import('node:fs/promises'); await rm(stateDir, { recursive: true, force: true }) })
  let now = Date.now()
  const config = { stateDir, routerHost: 'router.local', clientNames: aliases, heartbeatMs: 10_000 }
  const published = []
  const devices = async () => ({ updatedAt: now, data: { connected: ['iphone-16-pro', 'iphone-se-1', 'desktop', 'epson', 'lg'] } })
  const pc = async () => ({ updatedAt: now, data: { online: true } })
  const app = async () => ({ updatedAt: now, data: { foreground: { id: 'chrome', name: 'Chrome', icon: 'chrome' } } })
  const spotify = async () => ({ updatedAt: now, data: { isPlaying: true, title: 'Test', artists: ['Artist'], album: 'Album', durationMs: 1000, progressMs: 100, observedAt: now } })
  const publish = async (snapshot) => { published.push(snapshot) }
  return { stateDir, config, published, devices, pc, app, spotify, publish, now: () => now, advance: (ms) => { now += ms } }
}

test('sessione pubblica app e Spotify; servizio si mette in attesa', async (t) => {
  const f = await fixture(t)
  const first = await collectOnce({ mode: 'session', config: f.config, readDevices: f.devices, readPc: f.pc, readApp: f.app, readSpotify: f.spotify, publish: f.publish, now: f.now })
  assert.equal(first.published, true)
  assert.equal(first.snapshot.sections.location.data.value, 'ufficio')
  assert.equal(first.snapshot.sections.app.data.name, 'Chrome')
  assert.equal(f.published.length, 1)

  await writeFile(path.join(f.stateDir, 'session.json'), JSON.stringify({ updatedAt: f.now() }))
  const skipped = await collectOnce({ mode: 'service', config: f.config, readDevices: f.devices, readPc: f.pc, publish: f.publish, now: f.now })
  assert.equal(skipped.skipped, true)
  assert.equal(f.published.length, 1)
})

test('dopo la sessione il servizio conserva app e Spotify con timestamp indipendenti', async (t) => {
  const f = await fixture(t)
  await collectOnce({ mode: 'session', config: f.config, readDevices: f.devices, readPc: f.pc, readApp: f.app, readSpotify: f.spotify, publish: f.publish, now: f.now })
  await writeFile(path.join(f.stateDir, 'session.json'), JSON.stringify({ updatedAt: f.now() - 50_000 }))
  f.advance(11_000)
  const result = await collectOnce({ mode: 'service', config: f.config, readDevices: f.devices, readPc: f.pc, publish: f.publish, now: f.now })
  assert.equal(result.snapshot.sections.app.data.id, 'chrome')
  assert.equal(result.snapshot.sections.spotify.data.title, 'Test')
  assert.equal(result.snapshot.sections.pc.data.online, true)
})

test('router non raggiungibile non pubblica e non cancella lo stato precedente', async (t) => {
  const f = await fixture(t)
  await collectOnce({ mode: 'session', config: f.config, readDevices: f.devices, readPc: f.pc, readApp: f.app, readSpotify: f.spotify, publish: f.publish, now: f.now })
  const before = await readFile(path.join(f.stateDir, 'state.json'), 'utf8')
  await assert.rejects(collectOnce({
    mode: 'session', config: f.config,
    readDevices: async () => { throw new Error('router down') }, readPc: f.pc, readApp: f.app, readSpotify: f.spotify, publish: f.publish, now: f.now,
  }), /router down/)
  assert.equal(await readFile(path.join(f.stateDir, 'state.json'), 'utf8'), before)
  assert.equal(f.published.length, 1)
})

test('il sensore non propaga titolo, percorso o campi extra', async () => {
  const result = await readForegroundApp({
    run: async () => ({
      id: 'chrome',
      name: 'Chrome',
      icon: 'chrome',
      title: 'segreto',
      path: 'C:\\segreto\\chrome.exe',
      apps: [
        { id: 'chrome', name: 'Chrome', icon: 'chrome', title: 'segreto' },
        { id: 'editor', name: 'Editor', icon: '0123456789abcdef', path: 'C:\\segreto\\editor.exe', windowTitle: 'segreto' },
        { id: 'editor', name: 'Doppione', icon: 'app' },
        { id: 'bad id', name: 'Non valida', icon: 'app' },
      ],
    }),
  })
  assert.deepEqual(result.data, {
    foreground: { id: 'chrome', name: 'Chrome', icon: 'chrome' },
    apps: [
      { id: 'chrome', name: 'Chrome', icon: 'chrome', foreground: true },
      { id: 'editor', name: 'Editor', icon: '0123456789abcdef', foreground: false },
    ],
  })
  assert.equal(JSON.stringify(result).includes('segreto'), false)
})

test('il lettore delle app carica i loghi di tutte le app aperte una volta sola', async () => {
  const { createSessionAppReader } = await import('./collector.mjs')
  const directory = await mkdtemp(path.join(root, 'activity-apps-'))
  try {
    const uploaded = []
    let failing = true
    let currentApp = { id: 'chrome', name: 'chrome', icon: '0123456789abcdef' }
    const readApp = async () => ({
      updatedAt: 1,
      data: {
        foreground: currentApp,
        apps: [
          { ...currentApp, foreground: true },
          { id: 'editor', name: 'Editor', icon: 'fedcba9876543210', foreground: false },
          { id: 'altro', name: 'Altro', icon: 'app', foreground: false },
        ],
      },
    })
    let clock = 1000
    const reader = createSessionAppReader({
      config: {
        iconDirectory: directory,
        localIcons: true,
        supabaseUrl: 'https://example.supabase.co',
        supabaseSecretKey: 'secret',
      },
      readApp,
      now: () => clock,
      uploadIcon: async ({ id, supabaseUrl, secretKey, endpoint }) => {
        uploaded.push({ id, supabaseUrl, secretKey, endpoint })
        if (id === 'fedcba9876543210' && failing) return false
        return true
      },
    })
    const first = await reader()
    assert.deepEqual(uploaded.map((item) => item.id), ['0123456789abcdef', 'fedcba9876543210'])
    assert.equal(uploaded[0].supabaseUrl, 'https://example.supabase.co')
    assert.equal(uploaded[0].endpoint, undefined)
    // Un caricamento fallito conserva l'icona locale e viene ritentato dopo 30 secondi.
    assert.equal(first.data.foreground.icon, '0123456789abcdef')
    assert.equal(first.data.apps[1].icon, 'fedcba9876543210')
    uploaded.length = 0
    await reader()
    assert.deepEqual(uploaded.map((item) => item.id), [])
    failing = false
    clock += 30_000
    await reader()
    assert.deepEqual(uploaded.map((item) => item.id), ['fedcba9876543210'])
    uploaded.length = 0
    await reader()
    assert.deepEqual(uploaded.map((item) => item.id), [])
    // Il tempo in primo piano non riparte se l'app resta la stessa.
    assert.equal(first.data.since, 1000)
    assert.equal((await reader()).data.since, 1000)
    clock += 5000
    currentApp = { id: 'editor', name: 'Editor', icon: 'fedcba9876543210' }
    const switched = await reader()
    assert.equal(switched.data.since, 36_000)
    assert.equal(switched.data.foreground.id, 'editor')
    clock += 2000
    assert.equal((await reader()).data.since, 36_000)
  } finally {
    const { rm } = await import('node:fs/promises')
    await rm(directory, { recursive: true, force: true })
  }
})

test('legge PC, app, Spotify e dispositivi in parallelo', async (t) => {
  const f = await fixture(t)
  let active = 0, maximum = 0
  const source = async (value) => {
    active++
    maximum = Math.max(maximum, active)
    await new Promise((resolve) => setTimeout(resolve, 20))
    active--
    return value
  }
  await collectOnce({
    mode: 'session', config: f.config, publish: f.publish, now: f.now,
    readPc: () => source(f.pc()),
    readApp: () => source(f.app()),
    readSpotify: () => source(f.spotify()),
    readDevices: () => source(f.devices()),
  })
  assert.ok(maximum > 1)
})

test('una lettura Spotify saltata conserva la sezione precedente', async (t) => {
  const f = await fixture(t)
  await collectOnce({ mode: 'session', config: f.config, readDevices: f.devices, readPc: f.pc, readApp: f.app, readSpotify: f.spotify, publish: f.publish, now: f.now })
  f.advance(1000)
  const result = await collectOnce({
    mode: 'session', config: f.config, readDevices: f.devices, readPc: f.pc, readApp: f.app,
    readSpotify: async () => { throw new Error('Lettura Spotify non ancora dovuta') },
    publish: f.publish, now: f.now,
  })
  assert.equal(result.snapshot.sections.spotify.data.title, 'Test')
})

test('il gate Spotify distanzia le letture, rallenta senza musica e rispetta il retry-after', async () => {
  const { createSpotifyGate } = await import('./collector.mjs')
  let clock = 1_000_000
  const calls = []
  const errors = []
  let sample = { updatedAt: clock, data: { isPlaying: true, title: 'Brano', artists: ['Artista'], album: 'Album', durationMs: 1000, progressMs: 0, observedAt: clock } }
  let nextError = null
  const gate = createSpotifyGate({
    config: { spotifyPollMs: 10_000, spotifyIdlePollMs: 60_000 },
    now: () => clock,
    log: (message) => errors.push(message),
    readSpotify: async () => {
      calls.push(clock)
      if (nextError) { const error = nextError; nextError = null; throw error }
      return sample
    },
  })

  // Prima lettura subito, poi salta quelle non ancora dovute.
  await gate()
  assert.equal(calls.length, 1)
  await assert.rejects(gate(), /non ancora dovuta/)
  clock += 9_000
  await assert.rejects(gate(), /non ancora dovuta/)
  assert.equal(calls.length, 1)
  clock += 1_000
  await gate()
  assert.equal(calls.length, 2)

  // Senza brano caricato passa all'intervallo lento.
  sample = { updatedAt: clock, data: { isPlaying: false, title: '', artists: [], album: '', durationMs: 0, progressMs: 0, observedAt: clock } }
  clock += 10_000
  await gate()
  assert.equal(calls.length, 3)
  clock += 10_000
  await assert.rejects(gate(), /non ancora dovuta/)
  assert.equal(calls.length, 3)
  clock += 50_000
  await gate()
  assert.equal(calls.length, 4)

  // Un 429 allunga l'attesa del retry-after e viene loggato una volta sola.
  const limited = new Error('Spotify ha limitato le richieste')
  limited.status = 429
  limited.retryAfterMs = 120_000
  nextError = limited
  clock += 60_000
  await assert.rejects(gate(), /limitato/)
  assert.equal(calls.length, 5)
  assert.deepEqual(errors, ['[spotify] Spotify ha limitato le richieste'])
  clock += 60_000
  await assert.rejects(gate(), /non ancora dovuta/)
  assert.equal(calls.length, 5)
  clock += 60_000
  await gate()
  assert.equal(calls.length, 6)

  // Tornando un brano caricato si torna all'intervallo veloce.
  sample = { updatedAt: clock, data: { isPlaying: true, title: 'Altro brano', artists: [], album: '', durationMs: 1000, progressMs: 0, observedAt: clock } }
  clock += 60_000
  await gate()
  assert.equal(calls.length, 7)
  clock += 10_000
  await gate()
  assert.equal(calls.length, 8)
})

test('pubblica cambio brano e seek senza pubblicare ogni avanzamento del timer', async (t) => {
  const f = await fixture(t)
  const sample = { isPlaying: true, title: 'Primo', artists: ['Artista'], album: 'Album', durationMs: 180_000, progressMs: 0 }
  const readSpotify = async () => ({
    updatedAt: f.now(),
    data: { ...sample, observedAt: f.now() },
  })
  const collect = () => collectOnce({
    mode: 'session', config: f.config, readDevices: f.devices, readPc: f.pc,
    readApp: f.app, readSpotify, publish: f.publish, now: f.now,
  })

  await collect()
  assert.equal(f.published.length, 1)
  f.advance(1000)
  sample.progressMs = 1000
  await collect()
  assert.equal(f.published.length, 1)

  f.advance(1000)
  sample.title = 'Secondo'
  sample.progressMs = 0
  await collect()
  assert.equal(f.published.length, 2)
  assert.equal(f.published[1].sections.spotify.data.title, 'Secondo')

  f.advance(1000)
  sample.progressMs = 1000
  await collect()
  assert.equal(f.published.length, 2)
  f.advance(1000)
  sample.progressMs = 50_000
  await collect()
  assert.equal(f.published.length, 3)
  assert.equal(f.published[2].sections.spotify.data.progressMs, 50_000)
})

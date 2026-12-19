import assert from 'node:assert/strict'
import test from 'node:test'
import { createConfiguredPublisher, createPublisher, createSupabasePublisher } from './publisher.mjs'

test('il publisher invia lo snapshot al relay con il token locale', async () => {
  const snapshot = { schema: 'pzkko.activity.v1', sections: {} }
  let request
  const publish = createPublisher({
    endpoint: 'https://example.com/api/activity/',
    token: 'local-test-token',
    fetchImpl: async (url, options) => {
      request = { url: url.href, options }
      return { status: 204 }
    },
  })
  await publish(snapshot)
  assert.equal(request.url, 'https://example.com/api/activity/')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.headers.authorization, 'Bearer local-test-token')
  assert.deepEqual(JSON.parse(request.options.body), { state: snapshot })
})

test('il publisher rifiuta risposte non 204 ed endpoint non consentiti', async () => {
  const publish = createPublisher({
    endpoint: 'https://example.com/api/activity/',
    token: 'local-test-token',
    fetchImpl: async () => ({ status: 503 }),
  })
  await assert.rejects(publish({}), /503/)
  assert.throws(() => createPublisher({ endpoint: 'http://example.com/api/activity/', token: 'x' }), /HTTPS/)
})

test('il collector configurato pubblica lo stesso snapshot in locale e online', async () => {
  const calls = []
  const publish = createConfiguredPublisher({
    publishUrl: 'http://127.0.0.1:5081/api/activity/', writeToken: 'local-token',
    remotePublishUrl: 'https://pzkko.it/api/activity/', remoteWriteToken: 'remote-token',
  }, {
    fetchImpl: async (url, options) => {
      calls.push({ url: url.href, authorization: options.headers.authorization })
      return { status: 204 }
    },
  })
  const snapshot = { schema: 'pzkko.activity.v1', sections: {} }
  await publish(snapshot)
  await publish.idle()
  assert.deepEqual(calls, [
    { url: 'http://127.0.0.1:5081/api/activity/', authorization: 'Bearer local-token' },
    { url: 'https://pzkko.it/api/activity/', authorization: 'Bearer remote-token' },
  ])
})

test('un errore online non blocca il relay locale, un errore locale resta visibile', async () => {
  const errors = []
  const config = {
    publishUrl: 'http://127.0.0.1:5081/api/activity/', writeToken: 'local-token',
    remotePublishUrl: 'https://pzkko.it/api/activity/', remoteWriteToken: 'remote-token',
  }
  const remoteDown = createConfiguredPublisher(config, {
    fetchImpl: async (url) => ({ status: url.hostname === 'pzkko.it' ? 503 : 204 }),
    onError: (error) => errors.push(error.message),
  })
  await remoteDown({})
  await remoteDown.idle()
  assert.equal(errors.length, 1)

  const localDown = createConfiguredPublisher(config, {
    fetchImpl: async (url) => ({ status: url.hostname === 'pzkko.it' ? 204 : 503 }),
    onError: () => {},
  })
  await assert.rejects(localDown({}), /503/)
  await localDown.idle()
})

test('una risposta online lenta non blocca il ciclo locale e gli invii restano in ordine', async () => {
  let release, remoteCalls = 0
  const revisions = []
  const gate = new Promise((resolve) => { release = resolve })
  const publish = createConfiguredPublisher({
    publishUrl: 'http://127.0.0.1:5081/api/activity/', writeToken: 'local-token',
    remotePublishUrl: 'https://pzkko.it/api/activity/', remoteWriteToken: 'remote-token',
  }, {
    fetchImpl: async (url, options) => {
      if (url.hostname !== 'pzkko.it') return { status: 204 }
      remoteCalls++
      await gate
      revisions.push(JSON.parse(options.body).state.revision)
      return { status: 204 }
    },
  })
  await publish({ revision: 1 })
  await publish({ revision: 2 })
  assert.equal(remoteCalls, 1)
  let idle = false
  publish.idle().then(() => { idle = true })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(idle, false)
  release()
  await publish.idle()
  assert.equal(idle, true)
  assert.equal(remoteCalls, 2)
  assert.deepEqual(revisions, [1, 2])
})

test('il publisher Supabase aggiorna solo lo snapshot current con la secret key', async () => {
  let request
  const publish = createSupabasePublisher({
    supabaseUrl: 'https://example.supabase.co', secretKey: 'secret-test', now: () => 1_800_000_000_000,
    fetchImpl: async (url, options) => { request = { url: url.href, options }; return { status: 201 } },
  })
  const snapshot = { schema: 'pzkko.activity.v1', sections: {} }
  await publish(snapshot)
  assert.equal(request.url, 'https://example.supabase.co/rest/v1/activity_state?on_conflict=id')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.headers.apikey, 'secret-test')
  assert.equal(request.options.headers.authorization, 'Bearer secret-test')
  assert.equal(request.options.headers.prefer, 'resolution=merge-duplicates,return=minimal')
  assert.deepEqual(JSON.parse(request.options.body), {
    id: 'current', state: snapshot, updated_at: '2027-01-15T08:00:00.000Z',
  })
})

test('la configurazione usa Supabase diretto quando non c’è un relay HTTP remoto', async () => {
  const calls = []
  const publish = createConfiguredPublisher({
    publishUrl: 'http://127.0.0.1:5081/api/activity/', writeToken: 'local-token',
    supabaseUrl: 'https://example.supabase.co', supabaseSecretKey: 'secret-test',
  }, {
    fetchImpl: async (url) => { calls.push(url.href); return { status: 204 } },
  })
  await publish({})
  await publish.idle()
  assert.deepEqual(calls, [
    'http://127.0.0.1:5081/api/activity/',
    'https://example.supabase.co/rest/v1/activity_state?on_conflict=id',
  ])
  assert.throws(() => createSupabasePublisher({ supabaseUrl: 'https://example.com', secretKey: 'x' }), /SUPABASE_URL/)
})

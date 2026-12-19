import assert from 'node:assert/strict'
import test from 'node:test'
import { createPublisher } from './publisher.mjs'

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

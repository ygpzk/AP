import assert from 'node:assert/strict'
import test from 'node:test'
import handler from './activity-icon.mjs'

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])
const id = '0123456789abcdef'

function response() {
  return {
    headers: {}, statusCode: 0, body: undefined,
    setHeader(name, value) { this.headers[name] = value },
    end(body) { this.body = body },
  }
}

function localEnvironment(t) {
  const keys = ['ACTIVITY_WRITE_TOKEN', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_PUBLISHABLE_KEY']
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]))
  const previousFetch = globalThis.fetch
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
    if (previousFetch === undefined) delete globalThis.fetch
    else globalThis.fetch = previousFetch
  })
  process.env.ACTIVITY_WRITE_TOKEN = 'local-test-token'
  process.env.SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_SECRET_KEY = 'server-test-secret'
  process.env.SUPABASE_PUBLISHABLE_KEY = ''
}

test('il relay autenticato valida il PNG e scrive solo nell’tabella icone', async (t) => {
  localEnvironment(t)
  let request
  globalThis.fetch = async (url, options) => {
    request = { url: url.href, options }
    return { ok: true, status: 201 }
  }
  const body = { id, data: png.toString('base64'), content_type: 'image/png' }
  const res = response()
  await handler({
    method: 'POST',
    headers: { authorization: 'Bearer local-test-token', 'content-length': String(JSON.stringify(body).length) },
    body,
  }, res)
  assert.equal(res.statusCode, 204)
  assert.equal(request.url, 'https://example.supabase.co/rest/v1/activity_icons?on_conflict=id')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.headers.authorization, 'Bearer server-test-secret')
  const written = JSON.parse(request.options.body)
  assert.equal(written.id, id)
  assert.equal(written.content_type, 'image/png')
  assert.equal(Buffer.from(written.data, 'base64').equals(png), true)
})

test('un token errato non raggiunge Supabase', async (t) => {
  localEnvironment(t)
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('non previsto') }
  const res = response()
  await handler({
    method: 'POST',
    headers: { authorization: 'Bearer wrong-token' },
    body: { id, data: png.toString('base64'), content_type: 'image/png' },
  }, res)
  assert.equal(res.statusCode, 404)
  assert.equal(called, false)
})

test('il relay rifiuta payload non PNG prima della scrittura', async (t) => {
  localEnvironment(t)
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('non previsto') }
  const res = response()
  await handler({
    method: 'POST',
    headers: { authorization: 'Bearer local-test-token' },
    body: { id, data: 'bm90LWEtcG5n', content_type: 'image/png' },
  }, res)
  assert.equal(res.statusCode, 400)
  assert.equal(called, false)
})

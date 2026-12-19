import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { loadConfig } from './collector.mjs'
import { uploadActivityIcon } from './icons.mjs'

const root = process.env.OPENCODE_TEMP || path.join(os.tmpdir(), 'opencode')
await mkdir(root, { recursive: true })
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])
const aliases = {
  'iphone-16-pro': ['primary'], 'iphone-se-1': ['secondary'], desktop: ['desktop'],
  epson: ['printer'], lg: ['tv'],
}

test('il relay della configurazione deriva l’endpoint icona senza query o credenziali', async () => {
  const config = await loadConfig({
    ACTIVITY_ROUTER_HOST: 'router.local',
    ACTIVITY_CLIENT_NAMES: JSON.stringify(aliases),
    ACTIVITY_PUBLISH_URL: 'https://example.com/api/activity/?private=query',
    ACTIVITY_WRITE_TOKEN: 'local-test-token',
    ACTIVITY_STATE_DIR: root,
  })
  assert.equal(config.iconPublishUrl, 'https://example.com/api/activity-icon/')
  assert.equal(config.iconPublishUrl.includes('private'), false)
})

test('l’upload icona usa il relay autenticato e non espone il file locale', async (t) => {
  const directory = await mkdtemp(path.join(root, 'activity-icon-relay-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const id = '0123456789abcdef'
  await writeFile(path.join(directory, `${id}.png`), png)
  let request
  const result = await uploadActivityIcon({
    id,
    directory,
    endpoint: 'https://example.com/api/activity-icon/',
    token: 'local-test-token',
    fetchImpl: async (url, options) => {
      request = { url: url.href, options }
      return { status: 204 }
    },
  })
  assert.equal(result, true)
  assert.equal(request.url, 'https://example.com/api/activity-icon/')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.headers.authorization, 'Bearer local-test-token')
  const body = JSON.parse(request.options.body)
  assert.equal(body.id, id)
  assert.equal(body.content_type, 'image/png')
  assert.equal(Buffer.from(body.data, 'base64').equals(png), true)
  assert.equal(JSON.stringify(body).includes(directory), false)
})

test('non contatta il relay con URL o token non validi', async () => {
  let called = false
  const fetchImpl = async () => { called = true; throw new Error('non previsto') }
  assert.equal(await uploadActivityIcon({
    id: '0123456789abcdef', directory: 'x', endpoint: 'http://example.com/icon', token: 'x', fetchImpl,
  }), false)
  assert.equal(await uploadActivityIcon({
    id: '0123456789abcdef', directory: 'x', endpoint: 'https://example.com/icon', token: '', fetchImpl,
  }), false)
  assert.equal(called, false)
})

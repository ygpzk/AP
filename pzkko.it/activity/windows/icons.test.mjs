import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { uploadActivityIcon } from './icons.mjs'

const root = process.env.OPENCODE_TEMP || path.join(os.tmpdir(), 'opencode')
await mkdir(root, { recursive: true })
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])

test('upload icona usa solo ID, base64 PNG e credenziale locale', async (t) => {
  const directory = await mkdtemp(path.join(root, 'activity-icons-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const id = '0123456789abcdef'
  await writeFile(path.join(directory, `${id}.png`), png)
  let request
  const result = await uploadActivityIcon({
    id, directory, supabaseUrl: 'https://example.supabase.co', secretKey: 'test-secret',
    fetchImpl: async (url, options) => { request = { url: url.href, options }; return { ok: true, status: 201 } },
  })
  assert.equal(result, true)
  assert.equal(request.url, 'https://example.supabase.co/rest/v1/activity_icons?on_conflict=id')
  const body = JSON.parse(request.options.body)
  assert.equal(body.id, id)
  assert.equal(body.content_type, 'image/png')
  assert.equal(Buffer.from(body.data, 'base64').equals(png), true)
  assert.equal(request.options.headers.authorization, 'Bearer test-secret')
  assert.equal(JSON.stringify(body).includes(directory), false)
})

test('non contatta Supabase per ID o URL non ammessi', async () => {
  let called = false
  const fetchImpl = async () => { called = true; throw new Error('non previsto') }
  assert.equal(await uploadActivityIcon({ id: '../secret', directory: 'x', supabaseUrl: 'https://example.supabase.co', secretKey: 'x', fetchImpl }), false)
  assert.equal(await uploadActivityIcon({ id: '0123456789abcdef', directory: 'x', supabaseUrl: 'http://example.supabase.co', secretKey: 'x', fetchImpl }), false)
  assert.equal(called, false)
})

test('rifiuta file che non sono PNG', async (t) => {
  const directory = await mkdtemp(path.join(root, 'activity-icons-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const id = '0123456789abcdef'
  await writeFile(path.join(directory, `${id}.png`), 'not a png')
  await assert.rejects(uploadActivityIcon({ id, directory, supabaseUrl: 'https://example.supabase.co', secretKey: 'x' }), /Icona non valida/)
})

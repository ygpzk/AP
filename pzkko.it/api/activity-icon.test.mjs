import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import handler from './activity-icon.mjs'

const root = process.env.OPENCODE_TEMP || path.join(os.tmpdir(), 'opencode')
await mkdir(root, { recursive: true })
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])

function response() {
  return {
    headers: {}, statusCode: 0, body: undefined,
    setHeader(name, value) { this.headers[name] = value },
    end(body) { this.body = body },
  }
}

test('endpoint icon serve PNG locale e rifiuta path traversal', async (t) => {
  const directory = await mkdtemp(path.join(root, 'activity-icon-api-'))
  const previous = { icon: process.env.ACTIVITY_ICON_DIR, url: process.env.SUPABASE_URL, key: process.env.SUPABASE_PUBLISHABLE_KEY }
  t.after(async () => {
    await rm(directory, { recursive: true, force: true })
    for (const [key, value] of Object.entries({ ACTIVITY_ICON_DIR: previous.icon, SUPABASE_URL: previous.url, SUPABASE_PUBLISHABLE_KEY: previous.key })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value
    }
  })
  process.env.ACTIVITY_ICON_DIR = directory
  delete process.env.SUPABASE_URL
  delete process.env.SUPABASE_PUBLISHABLE_KEY
  const id = '0123456789abcdef'
  await writeFile(path.join(directory, `${id}.png`), png)
  const ok = response()
  await handler({ method: 'GET', url: `/?icon=${id}` }, ok)
  assert.equal(ok.statusCode, 200)
  assert.equal(ok.headers['Content-Type'], 'image/png')
  assert.equal(ok.body.equals(png), true)

  const bad = response()
  await handler({ method: 'GET', url: '/?icon=..%2Fsecret' }, bad)
  assert.equal(bad.statusCode, 400)
})

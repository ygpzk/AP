import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

const ENV = ['ACTIVITY_STATE_FILE', 'ACTIVITY_WRITE_TOKEN', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY']

function response() {
  return {
    statusCode: 0,
    headers: {},
    body: undefined,
    setHeader(name, value) { this.headers[name] = value },
    end(body) { this.body = body },
  }
}

test('modalità locale: lettura vuota, scrittura autenticata atomica e lettura dello snapshot', async (t) => {
  const saved = Object.fromEntries(ENV.map((key) => [key, process.env[key]]))
  const directory = await mkdtemp(path.join(os.tmpdir(), 'pzkko-activity-local-'))
  t.after(async () => {
    for (const key of ENV) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
    await rm(directory, { recursive: true, force: true })
  })

  const stateFile = path.join(directory, 'state.json')
  process.env.ACTIVITY_STATE_FILE = stateFile
  process.env.ACTIVITY_WRITE_TOKEN = 'local-test'
  process.env.SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_PUBLISHABLE_KEY = 'public-test'
  process.env.SUPABASE_SECRET_KEY = 'secret-test'
  const { default: handler } = await import(`./activity.mjs?local=${Date.now()}`)

  const call = async (method, body, token = 'local-test', url = '/api/activity/') => {
    const req = {
      method,
      url,
      headers: { authorization: `Bearer ${token}`, 'content-length': String(Buffer.byteLength(body || '')) },
      body,
    }
    const res = response()
    await handler(req, res)
    return res
  }

  const empty = await call('GET')
  assert.equal(empty.statusCode, 200)
  assert.deepEqual(JSON.parse(empty.body), { ok: true, state: null })

  const now = Date.now()
  const snapshot = {
    schema: 'pzkko.activity.v1',
    revision: 1,
    sections: {
      pc: { updatedAt: now, data: { online: true } },
      devices: { updatedAt: now, data: { connected: ['desktop'] } },
      app: { updatedAt: now, data: { foreground: { id: 'code', name: 'Code', icon: 'app' } } },
    },
  }
  const payload = JSON.stringify({ state: snapshot })
  const denied = await call('POST', payload, 'wrong')
  assert.equal(denied.statusCode, 404)

  const written = await call('POST', payload)
  assert.equal(written.statusCode, 204)
  assert.deepEqual(await readdir(directory), ['state.json'])

  const read = await call('GET')
  assert.equal(read.statusCode, 200)
  const value = JSON.parse(read.body)
  assert.equal(value.schema, 'pzkko.activity.v1')
  assert.equal(value.sections.pc.data.online, true)
  assert.equal(value.sections.app.data.name, 'Code')
  assert.equal(value.sections.devices.data.items.find((item) => item.id === 'desktop').connected, true)

  const config = await call('GET', undefined, 'local-test', '/api/activity/?config')
  assert.equal(config.statusCode, 200)
  assert.deepEqual(JSON.parse(config.body), { ok: true, url: 'https://example.supabase.co', key: 'public-test' })
})

import { timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { cleanSnapshot } from '../activity/contract.mjs'

const TABLE = 'activity_state'
const TOKEN = process.env.ACTIVITY_WRITE_TOKEN || ''
const SUPABASE_URL = process.env.SUPABASE_URL || ''
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || ''
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY || ''
const STATE_FILE = process.env.ACTIVITY_STATE_FILE || ''
const MAX_BODY = 32 * 1024

function json(res, status, value, cache = 'no-store') {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', cache)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.end(JSON.stringify(value))
}

function secretEquals(value, expected) {
  if (!value || !expected) return false
  const a = Buffer.from(value)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

function baseUrl() {
  try {
    const url = new URL(SUPABASE_URL)
    return url.protocol === 'https:' && url.hostname.endsWith('.supabase.co') ? url : null
  } catch {
    return null
  }
}

async function handleRead(res, url, preview) {
  const supabase = baseUrl()
  if (url.searchParams.has('config')) {
    if (STATE_FILE && preview) return json(res, 200, { ok: true, local: true })
    if (!supabase || !PUBLISHABLE_KEY) return json(res, 503, { ok: false })
    return json(res, 200, { ok: true, url: supabase.origin, key: PUBLISHABLE_KEY })
  }
  if (STATE_FILE) {
    try {
      const value = JSON.parse(await readFile(STATE_FILE, 'utf8'))
      const state = value?.state ?? value
      return json(res, 200, cleanSnapshot(preview ? await preview(state) : state))
    } catch (error) {
      if (error?.code === 'ENOENT') return json(res, 200, { ok: true, state: null })
      return json(res, 503, { ok: false })
    }
  }
  if (!supabase || !PUBLISHABLE_KEY) return json(res, 503, { ok: false })

  const response = await fetch(
    new URL(`/rest/v1/${TABLE}?id=eq.current&select=state`, supabase),
    {
      headers: {
        apikey: PUBLISHABLE_KEY,
        Authorization: `Bearer ${PUBLISHABLE_KEY}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4_000),
    },
  )
  if (!response.ok) return json(res, 503, { ok: false })
  const rows = await response.json()
  if (!rows[0]?.state) return json(res, 200, { ok: true, state: null })
  try {
    return json(res, 200, cleanSnapshot(rows[0].state))
  } catch {
    return json(res, 503, { ok: false })
  }
}

async function handleWrite(req, res) {
  const authorization = req.headers.authorization || ''
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!secretEquals(supplied, TOKEN)) return json(res, 404, { ok: false })

  const supabase = baseUrl()
  const length = Number(req.headers['content-length'] || 0)
  if (length > MAX_BODY) return json(res, 413, { ok: false })
  let body = req.body
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    if (Buffer.byteLength(body) > MAX_BODY) return json(res, 413, { ok: false })
    try { body = JSON.parse(body.toString()) } catch { return json(res, 400, { ok: false }) }
  }

  let state
  try {
    state = cleanSnapshot(body?.state)
  } catch {
    return json(res, 400, { ok: false })
  }

  if (STATE_FILE) {
    await mkdir(path.dirname(STATE_FILE), { recursive: true })
    const temporary = `${STATE_FILE}.${process.pid}.${Date.now()}.tmp`
    try {
      await writeFile(temporary, JSON.stringify(state), { flag: 'wx' })
      await rename(temporary, STATE_FILE)
    } finally {
      await rm(temporary, { force: true })
    }
    res.statusCode = 204
    res.setHeader('Cache-Control', 'no-store')
    res.end()
    return
  }
  if (!supabase || !SECRET_KEY) return json(res, 503, { ok: false })

  const response = await fetch(
    new URL(`/rest/v1/${TABLE}?on_conflict=id`, supabase),
    {
      method: 'POST',
      headers: {
        apikey: SECRET_KEY,
        Authorization: `Bearer ${SECRET_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ id: 'current', state, updated_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(5_000),
    },
  )
  if (!response.ok) return json(res, 503, { ok: false })
  res.statusCode = 204
  res.setHeader('Cache-Control', 'no-store')
  res.end()
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url || '/', 'https://pzkko.it')
    if (req.method === 'GET' || req.method === 'HEAD') return await handleRead(res, url, req.previewActivity)
    if (req.method === 'POST') return await handleWrite(req, res)
    res.setHeader('Allow', 'GET, HEAD, POST')
    return json(res, 405, { ok: false })
  } catch (error) {
    console.warn('activity API:', error?.name || 'error')
    return json(res, 503, { ok: false })
  }
}

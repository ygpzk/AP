import { timingSafeEqual } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const ID = /^[a-f0-9]{16}$/
const MAX_BYTES = 2 * 1024 * 1024
const MAX_BASE64 = Math.ceil(MAX_BYTES / 3) * 4
const MAX_BODY = MAX_BASE64 + 1024
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

function response(res, status, body, type = 'application/json; charset=utf-8', cache = 'no-store') {
  res.statusCode = status
  res.setHeader('Content-Type', type)
  res.setHeader('Cache-Control', cache)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; sandbox")
  res.end(body || undefined)
}

function validPng(buffer) {
  return buffer.length >= PNG.length && buffer.length <= MAX_BYTES && buffer.subarray(0, PNG.length).equals(PNG)
}

function decodePng(value) {
  if (typeof value !== 'string' || !value.length || value.length > MAX_BASE64 || !BASE64.test(value)) return null
  const buffer = Buffer.from(value, 'base64')
  return validPng(buffer) ? buffer : null
}

function secretEquals(value, expected) {
  if (!value || !expected) return false
  const a = Buffer.from(value)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

function supabaseUrl() {
  try {
    const url = new URL(process.env.SUPABASE_URL || '')
    return url.protocol === 'https:' && url.hostname.endsWith('.supabase.co') ? url : null
  } catch {
    return null
  }
}

async function fromSupabase(id) {
  const base = supabaseUrl()
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || ''
  if (!base || !key) return null
  const url = new URL(`/rest/v1/activity_icons?id=eq.${id}&select=data,content_type`, base)
  try {
    const result = await fetch(url, {
      headers: { apikey: key, authorization: `Bearer ${key}`, accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    })
    if (!result.ok) return null
    const rows = await result.json()
    const row = rows?.[0]
    if (row?.content_type !== 'image/png') return null
    return decodePng(row.data)
  } catch {
    return null
  }
}

async function fromLocal(id) {
  const root = process.env.ACTIVITY_ICON_DIR || path.join(process.env.ProgramData || os.tmpdir(), 'pzkko', 'activity', 'icons')
  const file = path.join(root, `${id}.png`)
  try {
    const info = await stat(file)
    if (!info.isFile() || info.size > MAX_BYTES) return null
    const buffer = await readFile(file)
    return validPng(buffer) ? buffer : null
  } catch {
    return null
  }
}

async function writeSupabase(req, res) {
  const authorization = req.headers?.authorization || ''
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!secretEquals(supplied, process.env.ACTIVITY_WRITE_TOKEN || '')) return response(res, 404, JSON.stringify({ ok: false }))

  const base = supabaseUrl()
  const secretKey = process.env.SUPABASE_SECRET_KEY || ''
  if (!base || !secretKey) return response(res, 503, JSON.stringify({ ok: false }))

  const length = Number(req.headers?.['content-length'] || 0)
  if (length > MAX_BODY) return response(res, 413, JSON.stringify({ ok: false }))
  let body = req.body
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    if (Buffer.byteLength(body) > MAX_BODY) return response(res, 413, JSON.stringify({ ok: false }))
    try { body = JSON.parse(body.toString()) } catch { return response(res, 400, JSON.stringify({ ok: false })) }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || JSON.stringify(body).length > MAX_BODY) {
    return response(res, 400, JSON.stringify({ ok: false }))
  }

  const id = body.id
  if (!ID.test(id || '') || body.content_type !== 'image/png') return response(res, 400, JSON.stringify({ ok: false }))
  const png = decodePng(body.data)
  if (!png) return response(res, 400, JSON.stringify({ ok: false }))

  const result = await fetch(new URL('/rest/v1/activity_icons?on_conflict=id', base), {
    method: 'POST',
    headers: {
      apikey: secretKey,
      authorization: `Bearer ${secretKey}`,
      'content-type': 'application/json',
      accept: 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ id, data: png.toString('base64'), content_type: 'image/png', updated_at: new Date().toISOString() }),
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  })
  if (!result.ok) return response(res, 503, JSON.stringify({ ok: false }))
  res.statusCode = 204
  res.setHeader('Cache-Control', 'no-store')
  res.end()
}

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') return await writeSupabase(req, res)
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD, POST')
      return response(res, 405, JSON.stringify({ ok: false }))
    }
    let id
    try { id = new URL(req.url || '/', 'http://localhost').searchParams.get('icon') || '' } catch { return response(res, 400, JSON.stringify({ ok: false })) }
    if (!ID.test(id)) return response(res, 400, JSON.stringify({ ok: false }))
    const buffer = await fromSupabase(id) || await fromLocal(id)
    if (!buffer) return response(res, 404, JSON.stringify({ ok: false }))
    return response(res, 200, req.method === 'HEAD' ? undefined : buffer, 'image/png', 'public, max-age=31536000, immutable')
  } catch {
    return response(res, 503, JSON.stringify({ ok: false }))
  }
}

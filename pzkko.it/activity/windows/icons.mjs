import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const ID = /^[a-f0-9]{16}$/
const MAX_BYTES = 2 * 1024 * 1024
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

async function readPng(directory, id) {
  if (typeof directory !== 'string' || !directory) throw new Error('Directory icone non valida')
  const file = path.join(directory, `${id}.png`)
  const info = await stat(file)
  if (!info.isFile() || info.size > MAX_BYTES) throw new Error('Icona non valida')
  const buffer = await readFile(file)
  if (buffer.length < PNG.length || !buffer.subarray(0, PNG.length).equals(PNG)) throw new Error('Icona non valida')
  return buffer
}

function validRelayUrl(value) {
  try {
    const url = new URL(value)
    const local = url.protocol === 'http:' && ['127.0.0.1', 'localhost', '::1'].includes(url.hostname)
    return url.protocol === 'https:' || local ? url : null
  } catch {
    return null
  }
}

/** Carica una sola icona PNG; non restituisce né registra il suo contenuto. */
export async function uploadActivityIcon({
  id,
  directory,
  supabaseUrl,
  secretKey,
  endpoint,
  token,
  fetchImpl = globalThis.fetch,
  now = Date.now,
} = {}) {
  if (!ID.test(id || '')) return false

  // Il relay mantiene la chiave di servizio Supabase sul server. L'upload
  // diretto resta disponibile per un collector standalone esplicitamente locale.
  if (endpoint || token) {
    if (typeof endpoint !== 'string' || typeof token !== 'string' || !endpoint || !token) return false
    const url = validRelayUrl(endpoint)
    if (!url) return false
    const buffer = await readPng(directory, id)
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({ id, data: buffer.toString('base64'), content_type: 'image/png' }),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    })
    if (response.status !== 204) throw new Error('Caricamento icona non riuscito')
    return true
  }

  if (typeof supabaseUrl !== 'string' || typeof secretKey !== 'string' || !supabaseUrl || !secretKey) return false
  let base
  try { base = new URL(supabaseUrl) } catch { return false }
  if (base.protocol !== 'https:' || !base.hostname.endsWith('.supabase.co')) return false
  const buffer = await readPng(directory, id)
  const url = new URL('/rest/v1/activity_icons?on_conflict=id', base)
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      apikey: secretKey,
      authorization: `Bearer ${secretKey}`,
      'content-type': 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ id, data: buffer.toString('base64'), content_type: 'image/png', updated_at: new Date(now()).toISOString() }),
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  })
  if (!response.ok) throw new Error('Caricamento icona non riuscito')
  return true
}

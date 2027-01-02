const listeners = new Set()
let snapshot = null, expiryTimer, pollTimer, heartbeat, joinTimer
let generation = 0, request, socket, pending = false
let nextConnection = 0, joined = false, previous = ''
let resuming = true, local = false
let stato = 'attesa', aggiornato = 0, inCorso = false, ultimoErrore = null
const FALLBACK_POLL_MS = 1800
const WATCHDOG_MS = 9000
const CACHE_KEY = 'pzkko-attivita-ultimo'
const CACHE_MAX_MS = 12 * 60 * 60 * 1000
const valido = (v) => !!(v && v.schema === 'pzkko.activity.v1' && v.sections && typeof v.sections === 'object')

function leggiCache() {
  try {
    const voce = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
    if (!voce || !valido(voce.v) || !Number.isFinite(voce.at)) return null
    if (Date.now() - voce.at > CACHE_MAX_MS) return null
    return voce
  } catch { return null }
}
function scriviCache() {
  if (!snapshot) return
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: aggiornato || Date.now(), v: snapshot })) } catch {}
}
const cache = leggiCache()
if (cache) {
  snapshot = cache.v
  aggiornato = cache.at
  stato = 'vecchio'
  previous = JSON.stringify(snapshot.sections)
  resuming = false
}

function visible() {
  return listeners.size > 0 && !document.hidden
}

const meta = () => ({ stato, aggiornato, inCorso, errore: ultimoErrore })

function notify(change = false) {
  clearTimeout(expiryTimer)
  let deadline = Infinity
  if (snapshot) {
    const now = Date.now()
    const sections = {}
    for (const [key, section] of Object.entries(snapshot.sections)) {
      const fresh = !!section?.fresh && section.expiresAt > now
      sections[key] = { ...section, fresh }
      if (fresh) deadline = Math.min(deadline, section.expiresAt)
    }
    snapshot = { ...snapshot, sections }
    if (stato === 'pronto' && !Object.values(sections).some((section) => section.fresh)) stato = 'vecchio'
  }
  const m = meta()
  for (const listener of listeners) {
    try { listener(snapshot, change, m) } catch (error) { console.error('activity view:', error) }
  }
  if (visible() && Number.isFinite(deadline)) expiryTimer = setTimeout(() => notify(), Math.max(0, deadline - Date.now()))
}

function schedule(delay) {
  clearTimeout(pollTimer)
  if (visible()) pollTimer = setTimeout(refresh, delay)
}

async function refresh(forza = false) {
  if (!visible()) return
  if (request) { pending = true; return }
  const controller = new AbortController()
  request = controller
  inCorso = true
  if (!snapshot) stato = 'attesa'
  if (!snapshot || forza) notify(false)
  const timeout = setTimeout(() => controller.abort(), 6000)
  let delay = joined ? WATCHDOG_MS : FALLBACK_POLL_MS
  try {
    const response = await fetch('/api/activity/', { signal: controller.signal, cache: 'no-store' })
    if (!response.ok) throw new Error('unavailable')
    const value = await response.json()
    if (request !== controller) return
    const valid = valido(value)
    if (!valid && !(value.ok && value.state === null)) throw new Error('invalid snapshot')
    const nuovo = valid ? value : null
    const signature = JSON.stringify(nuovo ? nuovo.sections : null)
    const diverso = signature !== previous || stato !== 'pronto'
    previous = signature
    const ora = Date.now()
    snapshot = nuovo
    aggiornato = ora
    if (nuovo) scriviCache()
    stato = 'pronto'
    ultimoErrore = null
    inCorso = false
    resuming = false
    notify(diverso)
    if (!local && !socket && Date.now() >= nextConnection) connect(generation)
  } catch (e) {
    if (request !== controller) return
    inCorso = false
    ultimoErrore = e?.name === 'AbortError' ? 'timeout' : 'rete'
    stato = snapshot ? 'vecchio' : 'errore'
    delay = 10000
    notify(false)
  } finally {
    clearTimeout(timeout)
    if (request === controller) {
      request = null
      schedule(pending ? 0 : delay)
      pending = false
    }
  }
}

export function riprovaAttivita() {
  clearTimeout(pollTimer)
  if (!visible()) { notify(); return }
  if (request) { pending = true; notify(false); return }
  refresh(true)
}

async function connect(run) {
  nextConnection = Date.now() + 60000
  try {
    const response = await fetch('/api/activity/?config', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!response.ok) return
    const config = await response.json()
    if (!visible() || generation !== run || socket || !config.ok) return
    if (config.local) { local = true; return }
    const url = new URL(config.url)
    if (url.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)) return
    const endpoint = new URL('/realtime/v1/websocket', url.origin)
    endpoint.protocol = 'wss:'
    endpoint.searchParams.set('apikey', config.key)
    endpoint.searchParams.set('vsn', '1.0.0')
    const ws = new WebSocket(endpoint)
    socket = ws
    let ref = 1
    const send = (topic, event, payload) => ws.send(JSON.stringify({ topic, event, payload, ref: String(ref++) }))
    const topic = 'realtime:activity-public'
    joinTimer = setTimeout(() => ws.close(), 8000)
    ws.onopen = () => {
      send(topic, 'phx_join', { config: { postgres_changes: [
        { event: '*', schema: 'public', table: 'activity_state', filter: 'id=eq.current' },
      ] } })
      heartbeat = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) send('phoenix', 'heartbeat', {})
      }, 25000)
    }
    ws.onmessage = ({ data }) => {
      if (socket !== ws) return
      let msg
      try { msg = JSON.parse(data) } catch { return }
      if (msg.topic !== topic) return
      if (msg.event === 'phx_reply' && msg.ref === '1') {
        if (msg.payload?.status !== 'ok') { ws.close(); return }
        clearTimeout(joinTimer)
        joined = true
        refresh()
      } else if (msg.event === 'postgres_changes') schedule(0)
      else if (['phx_error', 'phx_close'].includes(msg.event)) ws.close()
    }
    ws.onclose = () => {
      if (socket !== ws) return
      clearInterval(heartbeat)
      clearTimeout(joinTimer)
      socket = null
      joined = false
      schedule(0)
    }
  } catch {   }
}

function stop() {
  generation++
  clearTimeout(expiryTimer)
  clearTimeout(pollTimer)
  clearTimeout(joinTimer)
  clearInterval(heartbeat)
  request?.abort()
  request = null
  pending = false
  inCorso = false
  if (socket) {
    socket.onopen = socket.onmessage = socket.onclose = null
    socket.close()
    socket = null
  }
  nextConnection = 0
  resuming = true
  joined = false
}

document.addEventListener('visibilitychange', () => {
  if (!visible()) stop()
  else { notify(); refresh() }
})

export function ascoltaAttivita(listener) {
  listeners.add(listener)
  listener(snapshot, false, meta())
  if (listeners.size === 1) refresh()
  return () => {
    listeners.delete(listener)
    if (!listeners.size) stop()
  }
}

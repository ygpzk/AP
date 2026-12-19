// Una sola sottoscrizione per pagina. Anche se la rete cade, ogni sezione
// scade alla propria ora; un errore HTTP non è uno snapshot vuoto.
const listeners = new Set()
let snapshot = null, expiryTimer, pollTimer, heartbeat, joinTimer
let generation = 0, request, socket, pending = false
let nextConnection = 0
const FALLBACK_POLL_MS = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname) ? 1000 : 2000

function visible() {
  return listeners.size > 0 && !document.hidden
}

function notify() {
  clearTimeout(expiryTimer)
  let deadline = Infinity
  if (snapshot) {
    const now = Date.now()
    const sections = {}
    for (const [key, section] of Object.entries(snapshot.sections)) {
      const fresh = section.fresh && section.expiresAt > now
      sections[key] = { ...section, fresh }
      if (fresh) deadline = Math.min(deadline, section.expiresAt)
    }
    snapshot = { ...snapshot, sections }
  }
  for (const listener of listeners) {
    try { listener(snapshot) } catch (error) { console.error('activity view:', error) }
  }
  if (visible() && Number.isFinite(deadline)) expiryTimer = setTimeout(notify, Math.max(0, deadline - Date.now()))
}

function schedule(delay) {
  clearTimeout(pollTimer)
  if (visible()) pollTimer = setTimeout(refresh, delay)
}

async function refresh() {
  if (!visible()) return
  if (request) { pending = true; return }
  const controller = new AbortController()
  request = controller
  const timeout = setTimeout(() => controller.abort(), 6000)
  let delay = FALLBACK_POLL_MS
  try {
    const response = await fetch('/api/activity/', { signal: controller.signal, cache: 'no-store' })
    if (!response.ok) throw new Error('unavailable')
    const value = await response.json()
    if (request !== controller) return
    if (value.schema === 'pzkko.activity.v1' && value.sections) snapshot = value
    else if (value.ok && value.state === null) snapshot = null
    else throw new Error('invalid snapshot')
    notify()
    if (!socket && Date.now() >= nextConnection) connect(generation)
    // Il socket può restare connesso senza eventi: il polling breve non si ferma.
  } catch { delay = 10000 }
  finally {
    clearTimeout(timeout)
    if (request === controller) {
      request = null
      schedule(pending ? 0 : delay)
      pending = false
    }
  }
}

async function connect(run) {
  nextConnection = Date.now() + 60000
  try {
    const response = await fetch('/api/activity/?config', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!response.ok) return
    const config = await response.json()
    if (!visible() || generation !== run || socket || !config.ok) return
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
        refresh()
      } else if (msg.event === 'postgres_changes') schedule(30)
      else if (['phx_error', 'phx_close'].includes(msg.event)) ws.close()
    }
    ws.onclose = () => {
      if (socket !== ws) return
      clearInterval(heartbeat)
      clearTimeout(joinTimer)
      socket = null
      schedule(0)
    }
  } catch { /* Il polling resta attivo se il canale non è disponibile. */ }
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
  if (socket) {
    socket.onopen = socket.onmessage = socket.onclose = null
    socket.close()
    socket = null
  }
  nextConnection = 0
}

document.addEventListener('visibilitychange', () => {
  if (!visible()) stop()
  else { notify(); refresh() }
})

export function ascoltaAttivita(listener) {
  listeners.add(listener)
  if (listeners.size === 1) { notify(); refresh() }
  else listener(snapshot)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) stop()
  }
}

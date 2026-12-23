import * as pzk from './pzk.js'

const ascoltatori = new Map()
export function su(k, fn) {
  if (!ascoltatori.has(k)) ascoltatori.set(k, new Set())
  ascoltatori.get(k).add(fn)
  return () => ascoltatori.get(k).delete(fn)
}
const dire = (a) => { for (const f of ascoltatori.get(a.k) ?? []) { try { f(a) } catch {} } }
const dorme = () => document.hidden || document.documentElement.classList.contains('in-cornice')

let resto = 0
function conto(a) {
  if (pzk.dalCanale(a)) { clearTimeout(resto); resto = setTimeout(() => pzk.sincronizza(), 300) }
  dire({ ...a, k: 'conto' })
}

let diretto = null, attesa = 0, errori = 0
async function collega() {
  clearTimeout(attesa)
  if (diretto || !pzk.token() || dorme()) return
  const b = await pzk.biglietto()
  if (!b) { errori++; attesa = setTimeout(collega, Math.min(60_000, 1000 * 2 ** errori)); return }
  if (diretto || dorme() || !pzk.token()) return
  const es = (diretto = new EventSource(`${b.url}/v1/live?b=${encodeURIComponent(b.biglietto)}`))
  let aperto = false
  es.onopen = () => { aperto = true; errori = 0; pzk.sincronizza() }
  es.onmessage = (m) => { let a; try { a = JSON.parse(m.data) } catch { return } if (a.k === 'conto') conto(a); else dire(a) }
  es.onerror = () => {
    if (diretto !== es) return
    es.close(); diretto = null
    errori++
    attesa = setTimeout(collega, aperto ? 300 : Math.min(60_000, 1000 * 2 ** errori))
  }
}

function ferma() {
  clearTimeout(attesa)
  const d = diretto
  diretto = null
  try { d?.close() } catch {}
}

document.addEventListener('visibilitychange', () => { if (document.hidden) ferma(); else { errori = 0; collega() } })
document.addEventListener('pzkko-altrove', (e) => { if (e.detail) ferma(); else { errori = 0; collega() } })
addEventListener('pagehide', ferma)
let tokenDi = pzk.token()
pzk.osserva(() => { const t = pzk.token(); if (t === tokenDi) return; tokenDi = t; ferma(); errori = 0; if (t) collega() })
collega()

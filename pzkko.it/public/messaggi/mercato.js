import * as pzk from '../giochi/pzk.js'
import * as zaino from './zaino.js'
import { NEGOZIO, PER_ID } from './testi.js'

export const giornoDi = (ms = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms))

export function conSeme(seme) {
  let h = 1779033703 ^ seme.length
  for (let i = 0; i < seme.length; i++) { h = Math.imul(h ^ seme.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  let a = (h ^ (h >>> 16)) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export function offerte(giorno = giornoDi()) {
  const r = conSeme('offerte-' + giorno)
  const scelti = [], reparti = new Set()
  const pool = NEGOZIO.filter((x) => x.prezzo >= 5 && x.prezzo <= 5000 && x.tipo !== 'cassa')
  for (let tentativi = 0; scelti.length < 3 && tentativi < 60; tentativi++) {
    const x = pool[Math.floor(r() * pool.length)]
    if (scelti.includes(x) || (reparti.has(x.reparto) && tentativi < 40)) continue
    scelti.push(x); reparti.add(x.reparto)
  }
  return scelti.map((x, i) => ({ id: x.id, sconto: [0.2, 0.3, 0.4][i] }))
}
export const scontoDi = (id) => offerte().find((o) => o.id === id)?.sconto ?? 0
export const prezzoDi = (x) => Math.max(1, Math.round(x.prezzo * (1 - scontoDi(x.id))))

export async function ricompraPager() {
  const r = await pzk.fai('chat.compra', { id: 'pager' })
  if (!r.ok) return { ok: false, errore: r.errore ?? 'non è andata', manca: Math.max(0, prezzoDi(PER_ID.pager) - pzk.puliti()) }
  return { ok: true, tot: r.esito.tot, sconto: r.esito.sconto }
}
export async function compra(id, n = 1) {
  const x = PER_ID[id]
  if (!x?.prezzo) return { ok: false, errore: 'non lo vendo' }
  if (x.unico && zaino.ha(id)) return { ok: false, errore: 'ce l’hai già' }
  const r = await pzk.fai('chat.compra', { id, n: x.unico ? 1 : Math.max(1, Math.min(50, Math.floor(n) || 1)) })
  if (!r.ok) return { ok: false, errore: r.errore ?? 'non è andata' }
  return { ok: true, x, n: r.esito.n, tot: r.esito.tot, sconto: r.esito.sconto }
}

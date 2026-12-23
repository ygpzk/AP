import { fmt } from '../../giochi/pzk.js'
import * as L from '../../messaggi/lumaca.mjs'

export const fa = (t) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'adesso' : s < 3600 ? `${Math.floor(s / 60)} min fa` : s < 86400 ? `${Math.floor(s / 3600)} h fa` : `${Math.floor(s / 86400)} g fa` }

const CHIAVE_SEME = 'pzkko-lumaca-seme'
export function semeSessione() {
  try { let s = localStorage.getItem(CHIAVE_SEME); if (!s) { s = 's' + Math.random().toString(36).slice(2, 10); localStorage.setItem(CHIAVE_SEME, s) } return s } catch { return 'sessione' }
}
export const giornoBreve = (g) => new Date(`${g}T12:00:00Z`).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', ...(g.slice(0, 7) !== L.giornoDi().slice(0, 7) && { month: 'short' }), timeZone: 'UTC' })
const conSegno = (x, testo) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${testo}`
export const pctTesto = (p) => conSegno(p, `${Math.abs(p).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`)
export const pzkTesto = (n) => conSegno(n, `${fmt(Math.abs(n))} $pzk`)

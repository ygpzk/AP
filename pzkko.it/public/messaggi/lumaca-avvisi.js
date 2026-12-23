import { conto } from '../giochi/pzk.js'

const CHIAVE = 'pzkko-lumaca-visto'
const leggi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE) || '{}') ?? {} } catch { return {} } }

export function daVedere() {
  const c = conto()
  if (!c?.lumaca?.ultime?.length) return []
  const visto = leggi()[c.creato] ?? ''
  return c.lumaca.ultime.filter((v) => v.g > visto && v.pct !== 0)
}
export function visto() {
  const c = conto()
  if (!c?.lumaca?.g) return
  const t = leggi()
  t[c.creato] = c.lumaca.g
  try { localStorage.setItem(CHIAVE, JSON.stringify(t)) } catch {}
}

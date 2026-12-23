import * as zaino from './zaino.js'
import * as pzk from '../giochi/pzk.js'
import { MISSIONI, PER_ID } from './missioni-dati.js'
import { nomeDi } from './testi.js'

export function manca(m) {
  const r = []
  if (zaino.livello() < (m.liv ?? 1)) r.push(`livello ${m.liv}`)
  for (const o of m.richiede ?? []) if (!zaino.ha(o)) r.push(nomeDi(o))
  return r
}

export function elenco() {
  const q = zaino.missioniStato()
  return MISSIONI.map((m) => ({ ...m, stato: q.fatte[m.id] ? 'fatta' : q.attive[m.id] ? 'in corso' : manca(m).length ? 'bloccata' : 'pronta', manca: manca(m), fattaIl: q.fatte[m.id] ?? 0 }))
}
export const inCorso = () => elenco().filter((m) => m.stato === 'in corso')
export const pronte = () => elenco().filter((m) => m.stato === 'pronta').length

export function vista(id) {
  const m = PER_ID[id]
  const q = zaino.missioniStato()
  if (!m) return null
  if (q.fatte[id]) return { m, fatta: true, t: m.nodi[Object.keys(m.nodi).find((k) => m.nodi[k].fine)]?.t ?? '', scelte: [] }
  const a = q.attive[id]
  if (!a || !m.nodi[a.nodo]) return { m, nonIniziata: true, t: m.breve, manca: manca(m), scelte: [] }
  const nodo = m.nodi[a.nodo]
  const scelte = (nodo.scelte ?? []).map((s, i) => {
    if (s.se && !s.se.every((f) => a.flags.includes(f))) return null
    if (s.non && a.flags.includes(s.non)) return null
    let motivo = null
    if (s.richiede && !zaino.ha(s.richiede)) motivo = `ti serve ${nomeDi(s.richiede)}`
    else if (s.uno && !s.uno.some((o) => zaino.ha(o))) motivo = `ti serve del cibo (${s.uno.slice(0, 3).map(nomeDi).join(', ')}…)`
    else if (s.costo && pzk.puliti() < s.costo) motivo = `costa ${s.costo} $pzk`
    return { i, eti: s.eti, ok: !motivo, motivo, costo: s.costo ?? 0, azzardo: s.caso ? Math.round(s.caso.p * 100) : 0 }
  }).filter(Boolean)
  return { m, t: nodo.t, scelte, passi: a.passi ?? 0, flags: a.flags }
}

const errore = (d) => ({ ok: false, errore: d?.errore ?? 'la banca non risponde: riprova' })

export async function inizia(id) {
  const m = PER_ID[id]
  if (!m) return { ok: false, errore: 'non c’è questa missione' }
  const mm = manca(m)
  if (mm.length && !zaino.missioniStato().attive[id]) return { ok: false, errore: `ti manca: ${mm.join(', ')}` }
  const d = await pzk.fai('missioni.inizia', { id })
  return d?.ok ? { ok: true, gia: !!d.esito.gia } : errore(d)
}

export async function abbandona(id) {
  const d = await pzk.fai('missioni.abbandona', { id })
  return d?.ok ? { ok: true } : errore(d)
}

export async function scegli(id, i) {
  const m = PER_ID[id]
  const v = m && vista(id)?.scelte.find((x) => x.i === i)
  if (!v) return { ok: false, errore: 'scelta non valida' }
  if (!v.ok) return { ok: false, errore: v.motivo }
  const d = await pzk.fai('missioni.scegli', { id, i })
  if (!d?.ok) return errore(d)
  const esito = d.esito
  return { ok: true, vista: esito.fine ? { m, fatta: true, t: m.nodi[esito.nodo]?.t ?? '', scelte: [] } : vista(id), esito }
}

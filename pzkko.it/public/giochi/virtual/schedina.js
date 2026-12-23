import * as pzk from '../pzk.js'
import { PER_PUNTATA, fase, aperte as giocateAperte, indiceAdesso, partita, dallaBanca, orologio } from './partita.js'

export const GIOCO = 'virtual'
const mezzi = (n) => Math.round(n * 2) / 2
export const fmtQuota = (q) => q.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const vincitaDi = (b) => (b.pagata && Number.isFinite(b.torna) ? b.torna : mezzi(b.puntata * b.quota))

const tavolo = () => pzk.tavoloBanca(GIOCO)
export const S = {
  fiche: 5,
  limiti: { min: 1, giocata: 2000, partita: 10000 },
  get schedina() { const s = tavolo()?.schedina; return Array.isArray(s) ? s.filter((b) => PER_PUNTATA.has(b?.id)) : [] },
  get ultime() { const u = tavolo()?.ultime; return Array.isArray(u) && u.length ? u : null },
}
const ascolti = new Set()
export function ascolta(fn) { ascolti.add(fn); return () => ascolti.delete(fn) }
const avvisa = () => { for (const f of ascolti) { try { f() } catch (e) { console.error(e) } } }

export const diPartita = (indice) => S.schedina.filter((b) => b.indice === indice)
export const sulTavolo = (indice) => diPartita(indice).filter((b) => !b.pagata).reduce((a, b) => a + b.puntata, 0)
export const aperte = () => S.schedina.filter((b) => !b.pagata).reduce((a, b) => a + b.puntata, 0)

let inVolo = null, chiesto = 0
export function palinsesto() {
  if (inVolo) return inVolo
  const mandata = Date.now()
  chiesto = mandata
  inVolo = pzk.fai('virtual.palinsesto').then((d) => {
    if (d?.ok && d.esito) {
      orologio(d.esito.ora, mandata, Date.now())
      for (const v of d.esito.partite ?? []) dallaBanca(v)
      if (d.esito.limiti) S.limiti = d.esito.limiti
    }
    avvisa()
    return d
  }).finally(() => { inVolo = null })
  return inVolo
}
export function cronaca(indice) {
  const p = partita(indice)
  if (!p.cronaca && !inVolo && Date.now() - chiesto > 1500) palinsesto()
  return p
}

export async function punta(p, id, n) {
  if (!giocateAperte() || p.indice !== indiceAdesso()) return { ok: false, motivo: 'chiuse' }
  if (pzk.aSecco()) return pzk.ricarica() ? { ok: false, motivo: 'ricarica', ricaricato: true } : { ok: false, motivo: 'secco' }
  if (!pzk.punta(GIOCO, n)) return { ok: false, motivo: pzk.saldo() >= 1 ? 'nonbastano' : 'finiti' }
  const d = await pzk.fai('virtual.gioca', { indice: p.indice, id, n })
  pzk.ritira(GIOCO, n)
  avvisa()
  if (!d?.ok) return { ok: false, motivo: 'banca', errore: d?.errore ?? 'la banca non risponde' }
  return { ok: true, quota: d.esito.quota, puntata: d.esito.puntata }
}
export async function togli(indice) {
  const d = await pzk.fai('virtual.togli', { indice })
  avvisa()
  return d?.ok ? { ok: true, v: d.esito.v, id: d.esito.id } : { ok: false, errore: d?.errore ?? 'la banca non risponde' }
}

function conto(indice) {
  const mie = diPartita(indice).filter((b) => b.pagata)
  if (!mie.length) return null
  return { indice, casa: mie[0].casa, ospite: mie[0].ospite, risultato: mie[0].risultato, giocato: mie.reduce((a, b) => a + b.puntata, 0), torna: mie.reduce((a, b) => a + (b.esito === 'vinta' ? vincitaDi(b) : 0), 0) }
}
const dette = new Set()
export async function fine(indice) {
  if (dette.has(indice) || !diPartita(indice).length) return null
  dette.add(indice)
  for (let i = 0; i < 6; i++) {
    await palinsesto()
    if (!diPartita(indice).some((b) => !b.pagata)) return conto(indice)
    await new Promise((ok) => setTimeout(ok, 1500))
  }
  dette.delete(indice)
  return null
}
export async function riscuoti() {
  const prima = new Set(S.schedina.filter((b) => !b.pagata && b.indice < indiceAdesso()).map((b) => b.indice))
  if (!prima.size) return []
  await palinsesto()
  const out = []
  for (const i of prima) { const c = !dette.has(i) && !diPartita(i).some((b) => !b.pagata) ? conto(i) : null; if (c) { dette.add(i); out.push(c) } }
  return out
}

const chiaveViste = () => `pzkko-virtual-viste:${pzk.proprietario()}`
const visteFino = () => { try { return Number(localStorage.getItem(chiaveViste())) || 0 } catch { return 0 } }
export const daVedere = () => { const v = visteFino(); return S.schedina.filter((b) => b.pagata && b.esito === 'vinta' && b.indice > v) }
export function aperteInChiusura() {
  const f = fase()
  return f.fase === 'scommesse' && f.manca < 60_000 && diPartita(f.indice).some((b) => !b.pagata) ? 1 : 0
}
export function viste() {
  const max = Math.max(0, ...S.schedina.filter((b) => b.pagata).map((b) => b.indice))
  if (max > visteFino()) { try { localStorage.setItem(chiaveViste(), String(max)) } catch {} avvisa() }
}

let avviato = false
export function avvia() {
  if (avviato) return
  avviato = true
  try { for (const d of [localStorage, sessionStorage]) for (const k of Object.keys(d)) if (k === 'pzkko-virtual' || k.startsWith('pzkko-virtual:')) d.removeItem(k) } catch {}
  let prima = ''
  const guarda = () => {
    const t = JSON.stringify(tavolo() ?? null)
    if (t === prima) return
    prima = t
    avvisa()
    if (S.schedina.some((b) => !b.pagata && b.indice < indiceAdesso()) && !inVolo && Date.now() - chiesto > 3000) palinsesto()
  }
  pzk.osserva(guarda)
  pzk.alCambioConto(() => { prima = ''; guarda(); palinsesto() })
  guarda()
}

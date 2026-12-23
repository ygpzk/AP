const API = '/api/wallet/'
const CHIAVE_OSPITE = 'pzkko-ospite'
const CHIAVE_CONTO = 'pzkko-wallet'
export const INIZIALE = 1000
export const VALE_CAMBIO = 30 * 60 * 1000
export const BANCONOTE = { b500: 500, b100: 100, b25: 25, b10: 10 }

const mezzi = (n) => Math.round(n * 2) / 2
const tavoli = new Map()
const ascolti = new Set(), osservatori = new Set(), cambiaConto = new Set()
export const oggi = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const leggiJSON = (dep, k) => { try { return JSON.parse(dep.getItem(k) || 'null') } catch { return null } }
const scriviJSON = (dep, k, v) => { try { v === null ? dep.removeItem(k) : dep.setItem(k, JSON.stringify(v)) } catch {} }

let W = leggiConto()
let O = W ? null : leggiJSON(sessionStorage, CHIAVE_OSPITE)
let online = null
function leggiConto() {
  const w = leggiJSON(localStorage, CHIAVE_CONTO)
  return w && typeof w.token === 'string' && w.conto && Number.isFinite(w.conto.pzk) ? w : null
}
const attuale = () => (W ? W.conto : O?.conto) ?? null
const sulTavoli = () => [...tavoli.values()].reduce((a, b) => a + b, 0)
function avvisa() { const s = saldo(); for (const f of ascolti) { try { f(s) } catch (e) { console.error(e) } } for (const f of osservatori) { try { f() } catch (e) { console.error(e) } } }
const avvisaCambioConto = () => { for (const f of cambiaConto) { try { f() } catch (e) { console.error(e) } } }

export function saldo() { const c = attuale(); return c ? Math.max(0, mezzi(c.pzk - sulTavoli())) : 0 }
export const sulTavolo = (gioco) => (tavoli.get(gioco) ?? 0) + (attuale()?.tavoli?.[gioco]?.banco ?? 0)
export const proprietario = () => (W ? 'c:' + String(W.conto.nome ?? '').toLowerCase() : 's')
export function alCambioConto(fn) { cambiaConto.add(fn); return () => cambiaConto.delete(fn) }

export function punta(gioco, n) {
  n = mezzi(n)
  if (!(n > 0) || n > puliti() || inGalera()) return false
  tavoli.set(gioco, (tavoli.get(gioco) ?? 0) + n)
  avvisa()
  return true
}
export function ritira(gioco, n) {
  n = Math.min(mezzi(n), tavoli.get(gioco) ?? 0)
  if (!(n > 0)) return
  tavoli.set(gioco, (tavoli.get(gioco) ?? 0) - n)
  avvisa()
}
export function sgombra(gioco) { if (tavoli.delete(gioco)) avvisa() }
export const aSecco = () => saldo() < 1 && sulTavoli() === 0 && !Object.values(attuale()?.tavoli ?? {}).some((t) => t.banco > 0)
export const sporchi = () => (W ? Math.min(saldo(), W.conto.sporchi ?? 0) : 0)
export const puliti = () => Math.max(0, mezzi(saldo() - sporchi()))
export const galera = () => (W?.conto.galera > Date.now() ? W.conto.galera : 0)
export const inGalera = () => galera() > 0
export const lavaggio = () => W?.conto.lavaggio ?? null
const oraDi = (t) => new Date(t).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })
export const nonBasta = () => (inGalera() ? `sei in galera fino alle ${oraDi(galera())}` : sporchi() > 0 ? `puoi puntare solo i soldi puliti: ne hai ${fmt(puliti())} (gli altri ${fmt(sporchi())} sono sporchi: si lavano nella lavatrice, che si compra nel pzkstore del cercapersone)` : saldo() >= 1 ? `non ti bastano: hai ${fmt(saldo())} $pzk` : 'hai finito i $pzk')

export function ricarica() {
  if (!aSecco()) return false
  if (!W) { chiama({ a: 'ricarica' }); return true }
  if (W.conto.eur >= 0.01) { apriWallet('converti'); return false }
  if (W.conto.sussidio) return false
  azione({ a: 'sussidio' })
  return true
}
export const perche = () => (inGalera() ? `sei in galera fino alle ${oraDi(galera())}: si esce prima con la cauzione (app rapina)` : W && sporchi() > 0 && puliti() < 1 ? 'hai solo soldi sporchi: con pzk non si spendono. si lavano nella lavatrice, che si compra nel pzkstore del cercapersone (5.000 puliti, una volta; poi 2.000 a lavaggio): i puliti vengono dal lavoro, dalle quest, dalle sfide. o aspetti 96 giorni, e si puliscono da soli' : !W ? '' : W.conto.eur >= 0.01 ? `hai ${fmtEur(W.conto.eur)} EUR€ nel wallet: convertili in $pzk per giocare` : 'il sussidio è uno al giorno: torna domani, o fatti mandare $pzk da un amico')

export function ascolta(fn) { ascolti.add(fn); return () => ascolti.delete(fn) }
export function osserva(fn) { osservatori.add(fn); return () => osservatori.delete(fn) }

addEventListener('storage', (e) => {
  if (e.key !== CHIAVE_CONTO && e.key !== null) return
  const w = leggiConto()
  if (!!w !== !!W || (w && W && w.token !== W.token)) {
    tavoli.clear(); W = w
    if (!W) { O = leggiJSON(sessionStorage, CHIAVE_OSPITE); if (!O) sincronizza() }
    avvisa(); avvisaCambioConto(); return
  }
  if (w && W && (w.conto.agg ?? 0) > (W.conto.agg ?? 0)) { W = { ...W, ...w }; avvisa() }
})

export const FICHES = [1, 5, 25, 100, 500]
export function inFiches(importo) {
  const out = []
  for (const f of [...FICHES].reverse()) while (importo >= f) { out.push(f); importo -= f }
  return out
}
export const fmt = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1, useGrouping: 'always' })
export const fmtEur = (n) => n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })
export function fmtCorto(n) {
  const a = Math.abs(Number(n) || 0), meno = n < 0 ? '−' : ''
  if (a < 1000) return meno + fmt(a)
  const U = [['K', 1e3], ['M', 1e6], ['B', 1e9], ['T', 1e12]]
  let i = U.findLastIndex(([, v]) => a >= v)
  let x = Math.round((a / U[i][1]) * 10) / 10
  if (x >= 1000 && i < U.length - 1) { i++; x = Math.round((a / U[i][1]) * 10) / 10 }
  return meno + x.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + U[i][0]
}

export const conto = () => (W ? W.conto : null)
export const premi = () => W?.premi ?? []
export const zainoBanca = () => attuale()?.zaino ?? null
export const tavoloBanca = (gioco) => attuale()?.tavoli?.[gioco] ?? null
export const token = () => W?.token ?? null
export const ospite = () => !W
export const euro = () => W?.conto.eur ?? 0
export const tasso = () => W?.tasso ?? 1
export const sincronizzato = () => W?.t ?? 0
export const scaduto = () => !!W && Date.now() - W.t > VALE_CAMBIO
export const serverOnline = () => online

let inVolo = null
const primoBiglietto = () => (inVolo ??= manda({ a: 'ospite' }).finally(() => { inVolo = null }))
async function chiama(body, opz = {}) {
  if (!W && !O) {
    if (body.a === 'ospite') return primoBiglietto()
    if (body.a === 'fai') await primoBiglietto()
  }
  return manda(body, opz)
}
async function manda(body, { keepalive = false } = {}) {
  const dati = W ? { token: W.token, ...body } : { ospite: O?.biglietto ?? null, ...body }
  const chi = W?.token ?? 'ospite'
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati), keepalive, signal: AbortSignal.timeout?.(25_000) })
    const d = await r.json().catch(() => ({ ok: false, offline: true, errore: 'la banca non risponde' }))
    online = !d.offline
    if ((W?.token ?? 'ospite') !== chi) return d
    if (d.esci && W) esci()
    accogli(d)
    return d
  } catch (e) {
    online = false; avvisa()
    if (e?.name === 'TimeoutError') {
      if (body.a !== 'stato' && body.a !== 'ospite') sincronizza()
      return { ok: false, offline: true, errore: 'la banca non ha risposto: controlla il saldo' }
    }
    return { ok: false, offline: true, errore: 'niente rete: riprova' }
  }
}
function accogli(d) {
  if (!d?.conto) return
  if (!W && d.ospite) {
    if (O?.biglietto !== d.ospite) tavoli.clear()
    O = { biglietto: d.ospite, conto: d.conto }
    scriviJSON(sessionStorage, CHIAVE_OSPITE, O)
    return avvisa()
  }
  if (!W || d.conto.ospite) return
  if (Number.isFinite(d.tasso)) W.tasso = d.tasso
  if (Number.isFinite(d.t)) W.t = d.t
  if (Array.isArray(d.premi)) W.premi = d.premi
  if ((d.conto.agg ?? 0) >= (W.conto.agg ?? 0)) W.conto = d.conto
  scriviJSON(localStorage, CHIAVE_CONTO, W)
  avvisa()
}
export function dalCanale(s) {
  if (!W || !s || !Number.isFinite(s.pzk) || !((s.agg ?? 0) > (W.conto.agg ?? 0))) return false
  W.conto = { ...W.conto, pzk: s.pzk, eur: Number.isFinite(s.eur) ? s.eur : W.conto.eur, agg: s.agg }
  scriviJSON(localStorage, CHIAVE_CONTO, W)
  avvisa()
  return true
}

export const fai = (cosa, args = {}) => chiama({ a: 'fai', cosa, args })

export const codice = (email) => chiama({ a: 'codice', email })
export async function accedi(email, cod, nome) {
  const d = await chiama({ a: 'accedi', email, codice: cod, ...(nome != null && { nome }) })
  if (d.ok && d.token) prendi(d)
  return d
}
function prendi(d) {
  tavoli.clear()
  W = { token: d.token, conto: d.conto, tasso: d.tasso, t: d.t, ...(Array.isArray(d.premi) && { premi: d.premi }) }
  scriviJSON(localStorage, CHIAVE_CONTO, W)
  avvisa()
  avvisaCambioConto()
}
export async function esci() {
  if (!W) return
  tavoli.clear()
  W = null
  scriviJSON(localStorage, CHIAVE_CONTO, null)
  O = leggiJSON(sessionStorage, CHIAVE_OSPITE)
  avvisa()
  avvisaCambioConto()
  if (!O) chiama({ a: 'ospite' })
}
export const sincronizza = () => chiama(W ? { a: 'stato' } : { a: 'ospite' })
export async function biglietto() {
  if (!W) return null
  const d = await chiama({ a: 'biglietto' })
  return d.ok && d.url && d.biglietto ? { url: d.url, biglietto: d.biglietto } : null
}
async function azione(body) {
  if (!W) return { ok: false, errore: 'entra nel conto, prima (l’app account del cercapersone)' }
  return chiama(body)
}
export async function converti(da, quanto) {
  if (!W) return { ok: false, errore: 'entra nel conto, prima (l’app account del cercapersone)' }
  if (scaduto()) { const s = await sincronizza(); if (!s.ok) return s }
  let d = await azione({ a: 'converti', da, quanto, t: W.t })
  if (!d.ok && d.sincronizza) { await sincronizza(); d = await azione({ a: 'converti', da, quanto, t: W.t }) }
  return d
}
export const invia = (ind, quanto) => azione({ a: 'invia', ind, quanto })
export const cauzione = () => azione({ a: 'cauzione' })
export const lava = (quanto) => azione({ a: 'lava', quanto })
export const decifra = (tipo) => azione({ a: 'decifra', tipo })
export async function colpo(op, codice = '') {
  if (!W) return { ok: false, errore: 'serve il conto (app account)' }
  return chiama({ a: 'colpo', op, codice })
}
export const cambiaIndirizzo = (nuovo, key) => azione({ a: 'indirizzo', nuovo, ...(key && { key }) })
export async function chiE(ind) { try { return await (await fetch(`${API}?ind=${encodeURIComponent(ind)}`, { signal: AbortSignal.timeout?.(25_000) })).json() } catch { return { ok: false, errore: 'niente rete' } } }

export const trovate = () => attuale()?.trovati ?? []
export function trova(quale) {
  if (!Object.hasOwn(BANCONOTE, quale) || trovate().includes(quale)) return false
  chiama({ a: 'trova', quale })
  return true
}

export function apriWallet(sezione = null) {
  const scheda = { entra: 'conto', conto: 'conto', converti: 'cambio', cambio: 'cambio', invia: 'invia', altro: 'altro' }[sezione]
  if (scheda) return import('../telefono/telefono.js').then((t) => t.apri('account', { scheda }))
  document.dispatchEvent(new CustomEvent('pzkko-wallet', { detail: { sezione } }))
}

export function rigaEuro({ classe = 'pzk-eur' } = {}) {
  const a = document.createElement('a')
  a.href = '#wallet'
  a.className = classe
  a.title = 'si apre il cambio (l’app account del cercapersone): gli EUR€ si giocano solo convertiti in $pzk, al cambio di adesso'
  const aggiorna = () => { const e = euro(); a.hidden = !W || e < 0.01; if (!a.hidden) a.innerHTML = `hai anche <b>EUR€ ${fmtEur(e)}</b> nel wallet: convertili in $pzk` }
  a.addEventListener('click', (e) => { e.preventDefault(); apriWallet('converti') })
  osserva(aggiorna)
  aggiorna()
  return a
}

export const INSTAGRAM = 'https://www.instagram.com/pzkko/'
export const PREMIO_IG = 2000
export const seguo = () => W?.conto.seguo ?? null
export const premioPreso = () => seguo()?.stato === 'dato'
export const chiediPremio = (ig) => azione({ a: 'seguo', ig })
export function linkInstagram({ classe = 'pzk-ig', fatto } = {}) {
  const a = document.createElement('a')
  a.href = '#regalo'
  a.className = classe
  a.title = 'si apre il regalo: scrivi il tuo instagram, pzkko controlla e arrivano i $pzk'
  a.innerHTML = `seguimi su instagram: <b>+${fmt(PREMIO_IG)} $pzk</b>`
  let era = premioPreso()
  const aggiorna = () => { const st = seguo()?.stato; a.hidden = st === 'dato' || st === 'attesa'; if (!era && premioPreso()) { era = true; fatto?.() } }
  a.addEventListener('click', (e) => { e.preventDefault(); import('../accesso/accesso.js').then((m) => m.premio()) })
  osserva(aggiorna)
  aggiorna()
  return a
}

sincronizza()
document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizza() })

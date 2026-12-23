import * as pzk from '../giochi/pzk.js'
import * as zaino from './zaino.js'
import { PER_ID } from './testi.js'
import { prezzoDi } from './mercato.js'
import * as led from './led.js'

const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)')
const mezzi = (n) => Math.round(n * 2) / 2
export const fmt = pzk.fmt
export const pzkHtml = (n) => `<span class="pzk">${pzk.fmt(n)} $pzk</span>`
export const eurHtml = (n) => `<span class="eur">EUR€ ${pzk.fmtEur(n)}</span>`

const CREPE = '/art/chat-pager-crepe/crepe-piccola.webp'
let tasto = null

export function prepara(b) {
  if (tasto === b) return
  tasto = b
  import('../telefono/zero/muro.js').then((m) => m.veste(b)).catch((e) => console.warn('zero non vestito', e))
  led.collega(b.querySelector('.ct-led'))
  const crepe = new Image()
  Object.assign(crepe, { className: 'ct-crepe', src: CREPE, alt: '', draggable: false })
  aggiornaTasto()
  import('./tomodachi.js').then((m) => m.avvia(b)).catch((e) => console.warn('tomodachi non partito', e))
    .then(() => b.querySelector('.ct-lcd')?.append(crepe))
  zaino.ascolta(aggiornaTasto)
  pzk.osserva(aggiornaTasto)
  setInterval(aggiornaTasto, 30_000)
}
function aggiornaTasto() {
  if (!tasto) return
  tasto.classList.toggle('msg', zaino.manca('giornaliero') === 0 && !zaino.pagerRotto())
  tasto.classList.toggle('scassato', zaino.pagerRotto())
}

export function apri(comando = null) {
  const conComando = typeof comando === 'string' && comando.trim()
  const app = conComando || location.hash === '#chat' ? 'chat' : null
  return import('../telefono/telefono.js').then((t) => t.apri(app, { comando: conComando ? comando : null, da: tasto }))
}
export function chiudi() { return import('../telefono/telefono.js').then((t) => t.chiudi()) }

export const RITARDO_MS = 500, SCRITTURA_MS = 1000
export const dormi = (ms) => new Promise((r) => setTimeout(r, RIDOTTO.matches ? Math.min(ms, 150) : ms))

export async function chiedi(ctx, cosa, args = {}) {
  led.inizia()
  let r
  try { r = await pzk.fai(cosa, args) } catch { r = { ok: false, errore: 'niente rete: riprova' } } finally { led.finisci() }
  if (r?.ok && r.esito?.evento) ctx.__evento = r.esito.evento
  if (r?.ok && r.esito?.morte) ctx.__morte = r.esito.morte
  return r ?? { ok: false, errore: 'la banca non risponde' }
}
export function rifiuto(ctx, r, cmd = '') {
  if (r.manca > 0) { const s = ctx.dì({ colore: 'ambra', av: 'bot-pensa', t: ':clessidra: calma', d: `${cmd ? `«${cmd}» lo puoi rifare` : 'si può rifare'} fra <b>${durata(r.manca)}</b>.` }); ctx.tempo(s, Math.min(r.manca, 60_000)); return false }
  ctx.dì({ colore: 'rosso', av: 'bot-triste', d: r.errore ?? 'non è andata.' })
  return false
}
export const nome = () => pzk.conto()?.nome ?? 'tu'

export function analizza(riga) {
  let t = riga.trim().replace(/^\/+/, '').replace(/^pzk\s+/i, '').trim()
  const [nome, ...args] = t.split(/\s+/)
  return { nome: (nome ?? '').toLowerCase(), args, testo: args.join(' ') }
}
export function importo(s, max = pzk.saldo()) {
  if (s == null) return NaN
  s = String(s).toLowerCase().replace(/\$?pzk$/, '')
  if (['tutto', 'tutti', 'all', 'max'].includes(s)) return mezzi(max)
  if (['metà', 'meta', 'half'].includes(s)) return mezzi(max / 2)
  const m = /^(\d+(?:[.,]\d+)?)(k)?$/.exec(s)
  if (!m) return NaN
  let n = parseFloat(m[1].replace(',', '.'))
  if (m[2]) n *= 1000
  return mezzi(n)
}
export const caso = (a) => a[Math.floor(Math.random() * a.length)]
export const rnd = (n) => Math.floor(Math.random() * n)
export const tra = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
export function durata(ms) {
  const s = Math.ceil(ms / 1000)
  if (s < 60) return `${s} s`
  const m = Math.ceil(s / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60), r = m % 60
  if (h < 24) return r ? `${h} h ${r} min` : `${h} h`
  const g = Math.floor(h / 24)
  return `${g} g ${h % 24} h`
}

export const MORTE = { quota: 0.2, max: 5000 }
export function mostraMorte(dì, m) {
  if (m.cornetto) return dì({ colore: 'ambra', av: 'bot-occhiolino', t: ':cornetto: il cornetto ha fatto il suo', d: `${m.motivo}\nSaresti morto, ma il cornetto rosso si è crepato al posto tuo: i $pzk sono salvi. Ne hai ancora ${m.restano}.` })
  dì({ colore: 'rosso', av: 'bot-morto', t: ':teschio: sei morto', d: `${m.motivo}\nHai perso ${pzkHtml(m.persi)} (il ${MORTE.quota * 100} % dei $pzk liberi${m.max ? ', il massimo' : ''}). Gli EUR€ nel wallet non si toccano.\nE il :pager: cercapersone si è <b>scassato</b>: adesso fa solo <code>lavora</code> e <code>compra cercapersone</code> (${pzkHtml(prezzoPager())}).`, pie: 'un :cornetto: dal negozio ti avrebbe salvato', azioni: AZIONI_SCASSATO })
}
const prezzoPager = () => prezzoDi(PER_ID.pager)
const AZIONI_SCASSATO = [['lavora', ':rider: lavora', 'oro'], ['compra cercapersone', ':pager: compra il nuovo']]

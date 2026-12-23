import { Lcd, W, H } from './lcd.js'
import * as icone from './icone.js'
import { esiste } from './caratteri.js'
import * as impostazioni from './impostazioni.js'
import * as suoni from './suoni.js'
import * as pzk from '../../../giochi/pzk.js'
import * as zaino from '../../../messaggi/zaino.js'

export const lcd = new Lcd()
export const BARRA = 12
export const MARGINE = 6
export { W, H }

let viste = []
let APP = []
let tomodachi = null
let st = { ora: '', nome: '', pct: 100, carica: false, tacche: 3 }
let giro = 0, sporco = true, tic = 0
const ascoltiVista = new Set()
export const ascoltaVista = (fn) => { ascoltiVista.add(fn); return () => ascoltiVista.delete(fn) }

lcd.regola(impostazioni.leggi().luminosita); lcd.sfondo(impostazioni.leggi().sfondo)
impostazioni.ascolta((i) => { lcd.regola(i.luminosita); lcd.sfondo(i.sfondo); ridisegna() })

export function configura({ app, tomodachi: t } = {}) {
  if (app) APP = [...app.filter((a) => a.id !== 'impostazioni'), { id: 'impostazioni', nome: 'impostazioni', icona: 'impostazioni' }]
  if (t) tomodachi = t
  if (!viste.length) spingi(home_)
  ridisegna()
}
export function stato(s) { st = { ...st, ...s }; ridisegna() }
export const ridisegna = () => { sporco = true }
export const corrente = () => viste[viste.length - 1] ?? null

export function spingi(v) {
  corrente()?.esci?.()
  viste.push(v)
  v.entra?.()
  ridisegna()
  for (const f of ascoltiVista) f(v)
}
export function togli() {
  if (viste.length <= 1) return false
  const v = viste.pop()
  v.esci?.()
  v.tolta?.()
  corrente()?.entra?.()
  ridisegna()
  for (const f of ascoltiVista) f(corrente())
  return true
}
export function home() {
  if (viste.length <= 1) return ridisegna()
  const v = viste.pop()
  v.esci?.(); v.tolta?.()
  while (viste.length > 1) viste.pop().tolta?.()
  corrente()?.entra?.()
  ridisegna()
  for (const f of ascoltiVista) f(corrente())
}
const PRONTE = {
  chat: async () => (await import('./messaggi.js')).vista(),
  impostazioni: async () => impostazioni.vista(OS),
  profilo: async () => (await import('./profilo.js')).vista(OS),
  account: async () => (await import('./conto.js')).vista(OS),
  negozio: async () => (await import('./negozio.js')).vista(OS),
  pzkstore: async () => (await import('./emporio.js')).vista(OS),
  sfide: async () => (await import('./sfide.js')).vista(OS),
  quiz: async () => (await import('./domande.js')).vista(OS),
  missioni: async () => (await import('./missioni.js')).vista(OS),
  giocatori: async () => (await import('./giocatori.js')).vista(OS),
  zaino: async () => (await import('./zaino.js')).vista(OS),
  miniera: async () => (await import('./miniera.js')).vista(OS),
  foto: async () => (await import('./foto.js')).vista(OS),
  virtual: async () => (await import('./calcio.js')).vista(OS),
  banca: async () => (await import('./banca.js')).vista(OS),
  rapina: async () => (await import('./rapina.js')).vista(OS),
  lavatrice: async () => (await import('./lavatrice.js')).vista(OS),
  decifratore: async () => (await import('./decifratore.js')).vista(OS),
  conversioni: async () => (await import('./conversioni.js')).vista(OS),
  calcolatrice: async () => (await import('./calcolatrice.js')).vista(OS),
  compilatore: async () => (await import('./compilatore.js')).vista(OS),
  cucina: async () => (await import('./cucina.js')).vista(OS),
}
export const pronta = (id) => !!PRONTE[id]
let aprendo = null, richiesta = 0
const LIBERE = new Set(['account', 'impostazioni'])
let dopo = null
export const serveConto = () => !pzk.conto()
export function dopoAccesso() { const d = dopo; dopo = null; home(); if (d) apri(d) }
export async function apri(id, opz = {}) {
  const libera = !!opz.libera
  if (serveConto() && !LIBERE.has(id) && !libera) { dopo = id; id = 'account'; opz = {} }
  const a = APP.find((x) => x.id === id)
  if (corrente()?.app === id && opz.comando) { corrente().comando?.(opz.comando); return }
  if (!a || corrente()?.app === id || aprendo === id) return
  aprendo = id
  const mia = ++richiesta, sotto = corrente()
  try {
    let v
    try { v = PRONTE[id] ? await PRONTE[id]() : presto(a) }
    catch (e) {
      console.warn('pzk os: non si apre', id, e)
      if (mia === richiesta && corrente() === sotto) dialogo({ titolo: 'non si apre', testo: `${a.nome}: la rete non risponde. Riprova fra poco.`, icona: a.icona, tasti: ['ok'] })
      return
    }
    if (mia !== richiesta || corrente() !== sotto || corrente()?.app === id) return
    v.app ??= id
    v.libera = libera
    spingi(v)
    suoni.sigla(id)
    if (opz.comando) v.comando?.(opz.comando)
  } finally { if (aprendo === id) aprendo = null }
}
const OS = { get BARRA() { return BARRA }, get MARGINE() { return MARGINE }, togli, spingi, ridisegna, corrente, apri, zona, dialogo: (o) => dialogo(o), tastiera: (o) => tastiera(o), cifre: (o) => cifre(o), numero: (o) => numero(o), dopoAccesso, guida: () => guida(true), suoni }

export function tasto(nome) {
  suoni.bip(nome === 'indietro' ? 'pagerGiu' : 'pager')
  const v = corrente()
  const preso = v?.tasto?.(nome) ?? false
  ridisegna()
  return preso
}
export function carattere(ch) { corrente()?.carattere?.(ch); ridisegna() }
export function cancella() { corrente()?.cancella?.(); ridisegna() }
export function invio() { suoni.bip('pager'); const v = corrente(); if (v?.invio) v.invio(); else v?.tasto?.('ok'); ridisegna() }
export const scrivendo = () => !!corrente()?.scrivendo?.()

let zone = []
export function zona(x, y, w, h, fn) { zone.push({ x, y, w, h, fn, v: corrente() }) }
const trova = (x, y) => { for (let i = zone.length - 1; i >= 0; i--) { const z = zone[i]; if (z.v === corrente() && x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z } return null }
export const cliccabile = (x, y) => !!trova(x, y)
export function tocca(x, y) { const z = trova(x, y); if (!z) return false; suoni.bip('pager'); z.fn(); ridisegna(); return true }
export const elencoZone = () => zone.map(({ x, y, w, h }) => ({ x, y, w, h }))

export function avvia() {
  if (giro) return
  giro = setInterval(() => {
    tic++
    corrente()?.tic?.(tic)
    if (tic % 5 === 0) sporco = true
    if (!sporco) return
    sporco = false
    lcd.ritaglia(null)
    lcd.pulisci()
    zone = []
    corrente()?.disegna(lcd, tic)
    lcd.ritaglia(null)
    barra(lcd)
    if (spegni != null) barraSpegni(lcd, spegni)
    lcd.disegna()
  }, 100)
}

let spegni = null
export function spegnendo(k) {
  const v = k == null ? null : Math.max(0, Math.min(1, k))
  if (v === spegni) return
  spegni = v
  ridisegna()
}
function barraSpegni(l, k) {
  const w = 188, h = 50, x = Math.round(W / 2 - w / 2), y = Math.round((BARRA + H) / 2 - h / 2)
  l.riempi(x - 2, y - 2, w + 4, h + 4, 0)
  l.cornice(x, y, w, h)
  const t = 'tieni premuto: si spegne'
  l.testo(Math.round(W / 2 - Lcd.larghezza(t) / 2), y + 7, t)
  const N = 20, bx = x + 12, by = y + 20, bw = w - 24, bh = 12
  l.riquadro(bx, by, bw, bh)
  const pieni = Math.floor(k * N + 1e-6)
  for (let i = 0; i < pieni; i++) l.riempi(bx + 2 + i * 8, by + 2, 7, bh - 4)
  const s = k >= 1 ? 'ciao!' : `${Math.ceil(3 - k * 3)} s · lascia per restare`
  l.testo(Math.round(W / 2 - Lcd.larghezza(s) / 2), y + 38, s)
}
export function ferma() { clearInterval(giro); giro = 0 }

function barra(l) {
  if (corrente()?.senzaBarra) return
  l.riempi(0, 0, W, BARRA, 0)
  l.orizz(1, BARRA - 1, W - 2)
  l.testo(MARGINE + 2, 2, st.ora || '--:--')
  const t = st.tacche ?? 0
  for (let i = 0; i < 3; i++) { const h = 2 + i * 2; if (i < t) l.riempi(MARGINE + 38 + i * 3, 9 - h, 2, h); else l.px(MARGINE + 38 + i * 3, 8) }
  const nome = st.nome || 'sessione'
  l.testo(Math.round(W / 2 - Lcd.larghezza(nome) / 2), 2, nome)
  const pct = Math.max(0, Math.min(100, st.pct ?? 0))
  const testo = `${pct}%`
  const bx = W - MARGINE - 17
  l.testo(bx - 4 - Lcd.larghezza(testo), 2, testo)
  l.riquadro(bx, 2, 15, 7); l.vert(bx + 15, 4, 3)
  l.riempi(bx + 2, 4, Math.round((11 * pct) / 100), 3)
  if (st.carica) ['..##', '.##.', '####', '.##.', '##..'].forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') l.inverti(bx + 6 + i, 3 + j, 1, 1) }))
}

function chiocciolina(l, x0, y0, k) {
  const c = tomodachi
  if (!c?.width) return false
  try {
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data
    const cw = c.width / 32, ch = c.height / 16
    for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
      const o = ((Math.floor((y + 0.5) * ch)) * c.width + Math.floor((x + 0.5) * cw)) * 4
      if (d[o + 3] > 128) l.riempi(x0 + x * k, y0 + y * k, k, k)
    }
    return true
  } catch { return false }
}

export function saluta() {
  home()
  spingi({
    nome: 'ciao', senzaBarra: true,
    tic() { ridisegna() },
    tasto: () => true,
    disegna(l) {
      if (chiocciolina(l, 0, 0, 8)) return
      const s = 'ciao!', k = 7
      l.testo(Math.round(W / 2 - Lcd.larghezza(s, k) / 2), Math.round(H / 2 - (7 * k) / 2), s, { scala: k })
    },
  })
}

let dati = { saldo: 0, liv: 1, xp: 0, da: 0, a: 60, sfide: [], fatte: 0, giornaliero: false, quest: 0, lumaca: 0, aggiornato: 0 }
let leggendo = false, ancora = false
async function leggiDati() {
  if (leggendo) { ancora = true; return }
  leggendo = true
  try {
    const [sf, mi, lu] = await Promise.all([import('../../../messaggi/sfide.js'), import('../../../messaggi/missioni.js'), import('../../../messaggi/lumaca-avvisi.js')])
    const o = sf.oggi(), liv = zaino.livello()
    dati = { saldo: pzk.saldo(), liv, xp: zaino.xp(), da: zaino.xpPer(liv), a: zaino.xpPer(liv + 1), sfide: o.sfide, fatte: o.sfide.filter((x) => x.riscossa).length, giornaliero: zaino.manca('giornaliero') === 0, quest: mi.pronte(), lumaca: lu.daVedere().length, aggiornato: Date.now() }
  } catch (e) { try { dati = { ...dati, saldo: pzk.saldo(), liv: zaino.livello(), xp: zaino.xp() } } catch {} dati.aggiornato = Date.now() }
  finally { leggendo = false }
  ridisegna()
  if (ancora) { ancora = false; leggiDati() }
}
zaino.ascolta(() => leggiDati())
pzk.osserva(() => { leggiDati(); if (serveConto() && viste.some((v) => v.app && !LIBERE.has(v.app) && !v.libera)) home() })
function chiusa(l) {
  l.bitmap(icone.bitmap('lucchetto', 32), Math.round(W / 2 - 16), BARRA + 8)
  ;['serve il conto: un nome e quattro', 'cifre, un minuto. senza conto', 'il cercapersone resta chiuso.'].forEach((r, i) => l.testo(Math.round(W / 2 - Lcd.larghezza(r) / 2), BARRA + 46 + i * 10, r))
  const a = 'OK entra o crea il conto', xa = Math.round(W / 2 - Lcd.larghezza(a) / 2)
  l.riempi(xa - 4, H - 24, Lcd.larghezza(a) + 8, 12); l.testo(xa, H - 22, a, { inv: true })
  zona(xa - 4, H - 24, Lcd.larghezza(a) + 8, 12, () => apri('account'))
}
const home_ = {
  nome: 'home',
  entra() { leggiDati() },
  tic(t) { if (Date.now() - dati.aggiornato > 15_000) leggiDati() },
  disegna(l) {
    if (serveConto()) return chiusa(l)
    const x0 = MARGINE, y0 = BARRA + 2
    if (!chiocciolina(l, x0, y0, 4)) l.testo(x0 + 30, y0 + 28, 'pzk os', { scala: 2 })
    const xd = 142
    l.testo(xd, y0 + 1, 'saldo')
    const s = pzk.fmtCorto(dati.saldo)
    l.testo(xd, y0 + 10, s, { scala: 2 })
    l.testo(xd + Lcd.larghezza(s, 2) + 4, y0 + 17, '$pzk')
    const lx = `liv ${dati.liv} · ${dati.xp - dati.da}/${dati.a - dati.da} xp`
    l.testo(xd, y0 + 30, Lcd.larghezza(lx) <= W - MARGINE - xd ? lx : `liv ${dati.liv} · ${Math.round((100 * (dati.xp - dati.da)) / Math.max(1, dati.a - dati.da))}%`)
    l.riquadro(xd, y0 + 39, 100, 5); l.riempi(xd + 1, y0 + 40, Math.round(98 * Math.max(0, Math.min(1, (dati.xp - dati.da) / Math.max(1, dati.a - dati.da)))), 3)
    l.testo(xd, y0 + 48, `sfide ${dati.fatte}/3`)
    l.testo(xd, y0 + 57, dati.giornaliero ? 'premio pronto!' : 'premio preso ✓')
    const yb = y0 + 68
    l.cornice(x0, yb, W - 2 * MARGINE, 34)
    l.riempi(x0 + 6, yb - 3, Lcd.larghezza('da fare oggi') + 4, 7, 0); l.testo(x0 + 8, yb - 3, 'da fare oggi')
    const righe = []
    if (dati.giornaliero) righe.push('■ riscuoti il premio giornaliero')
    if (dati.lumaca) righe.push('■ la lumachina ha combinato qualcosa')
    if (dati.quest) righe.push(`■ ${dati.quest} quest pront${dati.quest === 1 ? 'a' : 'e'}`)
    for (const x of dati.sfide) if (!x.riscossa) righe.push(`${x.pronta ? '■' : '□'} ${x.testo} (${x.fatto}/${x.target})`)
    if (!righe.length) righe.push('tutto fatto: goditi la giornata')
    righe.slice(0, 3).forEach((r, i) => l.testo(x0 + 6, yb + 6 + i * 9, r.length > 38 ? r.slice(0, 37) + '…' : r))
    const s2 = 'OK menu · ↓ chat', xs = Math.round(W / 2 - Lcd.larghezza(s2) / 2)
    l.testo(xs, H - 9, s2)
    zona(xs - 3, H - 11, Lcd.larghezza('OK menu') + 6, 11, () => spingi(menu()))
    zona(xs + Lcd.larghezza('OK menu · ') - 3, H - 11, Lcd.larghezza('↓ chat') + 6, 11, () => apri('chat'))
  },
  tasto(n) {
    if (serveConto() && (n === 'ok' || n === 'giu')) { apri('account'); return true }
    if (n === 'ok') { spingi(menu()); return true }
    if (n === 'giu') { apri('chat'); return true }
    return false
  },
}

const RIGA = 20, VISIBILI = 5
const COSA = {
  chat: 'parla col bot: lavora, gioca', profilo: 'la tua faccia e i tuoi numeri', account: 'il conto: cambio e invii',
  negozio: 'cibo, attrezzi e roba', pzkstore: 'app nuove da installare', sfide: 'tre sfide al giorno',
  quiz: 'domande che pagano', missioni: 'storie a bivi con un premio', giocatori: 'classifiche e altri giocatori',
  zaino: 'quello che hai: usa e vendi', miniera: 'pc che minano $pzk per te', foto: 'le foto vere dei quiz',
  virtual: 'scommesse sul calcio finto', banca: 'il portafoglio e la borsa', rapina: 'il colpo alla cassa di pzk',
  lavatrice: 'lava i soldi sporchi', decifratore: 'apri i wallet trovati', conversioni: 'binario, esadecimale, basi',
  calcolatrice: 'i calcoli del geometra', compilatore: 'scrivi e prova codice C', cucina: 'le ricette del Mincio',
  impostazioni: 'luce, suoni, led, la guida',
}
function menu() {
  let selId = APP[0]?.id, da = 0
  const sel = () => Math.max(0, APP.findIndex((a) => a.id === selId))
  const scorri = () => { const s = sel(); da = Math.max(0, Math.min(da, s, APP.length - VISIBILI)); if (s >= da + VISIBILI) da = s - VISIBILI + 1 }
  return {
    nome: 'menu',
    disegna(l) {
      const n = APP.length, s = sel()
      const d = Math.max(0, Math.min(Math.max(da, s - VISIBILI + 1), s, n - VISIBILI))
      const y0 = BARRA + 3
      for (let i = 0; i < VISIBILI && d + i < n; i++) {
        const a = APP[d + i], y = y0 + i * RIGA, scelto = d + i === s
        if (scelto) l.riempi(MARGINE, y, W - 2 * MARGINE - 8, RIGA, 1)
        l.bitmap(icone.bitmap(a.icona, 16), MARGINE + 4, y + 2, { inv: scelto })
        l.testo(MARGINE + 26, y + 3, a.nome, { scala: 2, inv: scelto })
        zona(MARGINE, y, W - 2 * MARGINE - 8, RIGA, () => { selId = a.id; apri(a.id) })
        if (scelto && !pronta(a.id)) l.testo(W - MARGINE - 14 - Lcd.larghezza('presto'), y + 7, 'presto', { inv: true })
      }
      l.vert(W - MARGINE - 3, y0, VISIBILI * RIGA)
      const h = Math.max(6, Math.round((VISIBILI * RIGA * VISIBILI) / Math.max(n, VISIBILI)))
      l.riempi(W - MARGINE - 5, y0 + Math.round(((VISIBILI * RIGA - h) * s) / Math.max(1, n - 1)), 5, h)
      const cosa = COSA[APP[s]?.id] ?? 'OK apre'
      l.testo(Math.round(W / 2 - Lcd.larghezza(cosa) / 2), H - 9, cosa)
    },
    tasto(n) {
      if (!APP.length && n !== 'indietro') return false
      if (n === 'su') selId = APP[(sel() - 1 + APP.length) % APP.length].id
      else if (n === 'giu') selId = APP[(sel() + 1) % APP.length].id
      else if (n === 'ok') { apri(APP[sel()].id); return true }
      else if (n === 'indietro') { togli(); return true }
      else return false
      scorri()
      return true
    },
  }
}

function presto(a) {
  return {
    nome: 'presto', app: a.id,
    disegna(l) {
      l.cornice(MARGINE + 2, BARRA + 6, W - 2 * MARGINE - 4, H - BARRA - 14)
      l.bitmap(icone.bitmap(a.icona, 32), MARGINE + 14, BARRA + 16)
      l.testo(MARGINE + 56, BARRA + 18, a.nome, { scala: 2 })
      l.testo(MARGINE + 56, BARRA + 38, 'in arrivo su pzk os')
      l.testo(MARGINE + 56, BARRA + 48, 'per ora c’è la chat')
      const aiuto = 'OK o INDIETRO: torna'
      l.testo(Math.round(W / 2 - Lcd.larghezza(aiuto) / 2), H - 20, aiuto)
      zona(MARGINE + 2, BARRA + 6, W - 2 * MARGINE - 4, H - BARRA - 14, () => togli())
    },
    tasto(n) { if (n === 'indietro' || n === 'ok') { togli(); return true } return false },
  }
}

export function dialogo({ titolo = '', testo = '', icona = null, tasti = ['ok'] } = {}) {
  titolo = adatta(titolo, W - 2 * MARGINE - 16 - (icona ? 30 : 0), 2)
  return new Promise((risolvi) => {
    let sel = Math.min(1, tasti.length - 1)
    const v = {
      nome: 'dialogo',
      tolta: () => risolvi(null),
      disegna(l) {
        l.riempi(MARGINE, BARRA + 3, W - 2 * MARGINE, H - BARRA - 3 - MARGINE, 0)
        l.cornice(MARGINE, BARRA + 3, W - 2 * MARGINE, H - BARRA - 3 - MARGINE)
        let x = MARGINE + 8, y = BARRA + 9
        if (icona) { l.bitmap(icone.bitmap(icona, 24), x, y); x += 30 }
        if (titolo) { l.testo(x, y, titolo, { scala: 2 }); y += 18 } else y += 2
        const yb = H - MARGINE - 16
        const larghe = Math.floor((W - MARGINE - 8 - x) / 6), max = Math.max(1, Math.floor((yb - 2 - y) / 9)), righe = Lcd.acapo(testo, larghe)
        if (righe.length > max) { righe.length = max; righe[max - 1] = righe[max - 1].slice(0, larghe - 1).trimEnd() + '…' }
        for (const r of righe) { l.testo(x, y, r); y += 9 }
        tasti.forEach((t, i) => {
          const w = Lcd.larghezza(t) + 8, xb = i === 0 ? MARGINE + 8 : i === tasti.length - 1 ? W - MARGINE - 8 - w : Math.round(W / 2 - w / 2)
          if (i === sel) l.riempi(xb, yb, w, 11)
          else l.cornice(xb, yb, w, 11)
          l.testo(xb + 4, yb + 2, t, { inv: i === sel })
          zona(xb - 2, yb - 2, w + 4, 15, () => { sel = i; risolvi(tasti[i]); togli() })
        })
      },
      tasto(n) {
        if (n === 'sx') sel = Math.max(0, sel - 1)
        else if (n === 'dx') { if (tasti.length === 1) { risolvi(tasti[0]); togli() } else sel = Math.min(tasti.length - 1, sel + 1) }
        else if (n === 'ok') { risolvi(tasti[sel]); togli() }
        else if (n === 'indietro') { risolvi(null); togli() }
        return true
      },
    }
    spingi(v)
  })
}

const CHIAVE_GUIDA = 'pzkko-zero-guida'
export const guidaVista = () => { try { return localStorage.getItem(CHIAVE_GUIDA) === 'si' } catch { return false } }
function cerchio(l, cx, cy, r, pieno = false) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (pieno ? d <= r * r : d <= r * r && d > (r - 1) * (r - 1)) l.px(cx + x, cy + y) }
}
const TORNA = ['..#....', '.##....', '######.', '.##...#', '..#...#', '......#', '.#####.']
const PAGINE_GUIDA = [
  { titolo: 'i tasti', disegna(l) {
    const cx = 38, cy = 66
    cerchio(l, cx, cy, 20)
    l.testo(cx - 2, cy - 17, '▲'); l.testo(cx - 2, cy + 11, '▼'); l.testo(cx - 17, cy - 3, '◀'); l.testo(cx + 13, cy - 3, '▶')
    cerchio(l, cx, cy, 8, true); l.testo(cx - 5, cy - 3, 'OK', { inv: true })
    cerchio(l, 64, 94, 7)
    TORNA.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') l.px(61 + x, 91 + y) }))
    ;['la croce ← → ↑ ↓ sceglie', 'OK, in mezzo, preme', 'INDIETRO, il tondo, torna', '(tenuto tre secondi spegne)'].forEach((r, i) => l.testo(80, BARRA + 22 + i * 10, r))
    ;['dal computer: le frecce,', 'Invio è OK, Esc è INDIETRO,', 'e il clic sullo schermo.'].forEach((r, i) => l.testo(80, BARRA + 67 + i * 10, r))
  } },
  { titolo: 'come si usa', disegna(l) {
    ;["C'è sempre una cosa scelta: è", 'quella rovesciata, così:'].forEach((r, i) => l.testo(MARGINE + 4, BARRA + 22 + i * 10, r))
    const a = 'scelta', b = 'non scelta', wa = Lcd.larghezza(a) + 8, wb = Lcd.larghezza(b) + 8, x = Math.round(W / 2 - (wa + wb + 6) / 2), y = BARRA + 44
    l.riempi(x, y, wa, 11); l.testo(x + 4, y + 2, a, { inv: true }); l.cornice(x + wa + 6, y, wb, 11); l.testo(x + wa + 10, y + 2, b)
    ;['← → ↑ ↓ la cambiano, OK la preme.', "In fondo c'è sempre scritto cosa", 'fanno i tasti, come qui sotto.'].forEach((r, i) => l.testo(MARGINE + 4, BARRA + 62 + i * 10, r))
  } },
  { titolo: 'si comincia', disegna(l) {
    ;['1. crea il conto: un nome e un PIN', '   di 4 cifre. Hai 1.000 $pzk.', '2. nella home OK apre le app,', '   ↓ apre la chat.', '3. nella chat premi «riscuoti il', '   premio»: i $pzk del giorno.', 'La guida torna dalle impostazioni.'].forEach((r, i) => l.testo(MARGINE + 4, BARRA + 22 + i * 10 + (i > 1 ? 3 : 0) + (i > 3 ? 3 : 0) + (i > 5 ? 3 : 0), r))
  } },
]
export function guida(forza = false) {
  if (!forza && guidaVista()) return Promise.resolve()
  return new Promise((fine) => {
    let p = 0
    const chiudi = () => { try { localStorage.setItem(CHIAVE_GUIDA, 'si') } catch {} fine() }
    const v = {
      nome: 'guida',
      tolta: chiudi,
      disegna(l) {
        const pg = PAGINE_GUIDA[p]
        l.testo(MARGINE + 4, BARRA + 3, pg.titolo, { scala: 2 })
        PAGINE_GUIDA.forEach((_, i) => { const x = W - MARGINE - 8 - (PAGINE_GUIDA.length - 1 - i) * 8; if (i === p) l.riempi(x, BARRA + 7, 5, 5); else l.riquadro(x, BARRA + 7, 5, 5) })
        pg.disegna(l)
        const a = p < PAGINE_GUIDA.length - 1 ? 'OK avanti · INDIETRO salta' : 'OK comincia'
        const xa = Math.round(W / 2 - Lcd.larghezza(a) / 2)
        l.testo(xa, H - 9, a)
        zona(MARGINE, BARRA, W - 2 * MARGINE, H - BARRA, () => v.tasto('ok'))
        if (p < PAGINE_GUIDA.length - 1) zona(xa + Lcd.larghezza('OK avanti · ') - 3, H - 11, Lcd.larghezza('INDIETRO salta') + 6, 11, () => togli())
      },
      tasto(n) {
        if (n === 'ok' || n === 'dx') { if (p < PAGINE_GUIDA.length - 1) p++; else togli() }
        else if (n === 'sx') p = Math.max(0, p - 1)
        else if (n === 'indietro') togli()
        return true
      },
    }
    spingi(v)
  })
}

const adatta = (s, w, scala = 1) => { s = String(s); if (Lcd.larghezza(s, scala) <= w) return s; while (s.length > 1 && Lcd.larghezza(s + '…', scala) > w) s = s.slice(0, -1); return s + '…' }
let tastieraVera = null
export function conTastieraVera(fn) { const prima = tastieraVera; tastieraVera = fn; return prima }
const tocco = () => { try { return matchMedia('(pointer: coarse)').matches } catch { return false } }
const RIGHE = 5, COL = Math.floor((W - 2 * MARGINE - 16) / 6)

function scrivi({ testo = '', titolo = 'scrivi', nascosto = false, numeri = false, prendi }) {
  titolo = adatta(titolo, W - 2 * MARGINE - 4)
  return new Promise((risolvi) => {
    let s = String(testo), avviso = 0, perche = ''
    const fine = (r) => { tastieraVera?.(false); risolvi(r); togli() }
    const v = {
      nome: 'tastiera',
      entra() { if (tocco()) tastieraVera?.(true, { numeri }) },
      esci() { tastieraVera?.(false) },
      tolta: () => risolvi(null),
      tic(t) { if (avviso > 0 && --avviso === 0) return ridisegna(); if (t % 5 === 0) ridisegna() },
      disegna(l, t) {
        l.testo(MARGINE + 2, BARRA + 3, titolo)
        const alta = RIGHE * 9 + 5
        l.cornice(MARGINE, BARRA + 12, W - 2 * MARGINE, alta)
        const vero = nascosto ? '*'.repeat(s.length) : s
        const righe = []
        for (let i = 0; i < vero.length || i === 0; i += COL) righe.push(vero.slice(i, i + COL))
        if (vero.length && vero.length % COL === 0) righe.push('')
        const vis = righe.slice(-RIGHE)
        vis.forEach((r, i) => l.testo(MARGINE + 4, BARRA + 15 + i * 9, r))
        const ultima = vis[vis.length - 1]
        if (t % 10 < 5) l.riempi(MARGINE + 4 + Lcd.larghezza(ultima) + (ultima ? 2 : 0), BARRA + 14 + (vis.length - 1) * 9, 5, 9)
        const yd = BARRA + 12 + alta + 6
        const dove = tocco() ? 'tocca qui per scrivere' : 'scrivi con la tastiera del computer'
        l.testo(Math.round(W / 2 - Lcd.larghezza(dove) / 2), yd, dove)
        zona(MARGINE, BARRA + 12, W - 2 * MARGINE, alta + 18, () => tastieraVera?.(true, { numeri }))
        const a = avviso ? perche : s.length ? 'OK fatto · ⌫ cancella · INDIETRO annulla' : 'OK fatto · INDIETRO annulla', xa = Math.round(W / 2 - Lcd.larghezza(a) / 2)
        if (avviso) l.riempi(xa - 3, H - 11, Lcd.larghezza(a) + 6, 10)
        l.testo(xa, H - 9, a, { inv: !!avviso })
        if (!avviso) { const wo = Lcd.larghezza('OK fatto'); zona(xa - 3, H - 11, wo + 6, 11, () => fine(s)) }
      },
      tasto(n) {
        if (n === 'ok') fine(s)
        else if (n === 'indietro') fine(null)
        return true
      },
      carattere(ch) {
        const r = prendi(ch, s)
        if (r?.startsWith?.('!')) { perche = r.slice(1); avviso = 15 } else if (typeof r === 'string') s = r
      },
      cancella() { s = s.slice(0, -1) },
      scrivendo: () => s.length > 0,
      invio() { fine(s) },
    }
    spingi(v)
  })
}

export function tastiera({ testo = '', titolo = 'scrivi', nascosto = false, max = 500 } = {}) {
  return scrivi({ testo, titolo, nascosto, prendi: (ch, s) => (!esiste(ch) ? `!«${ch}» lo schermo non lo sa scrivere` : s.length >= max ? `!al massimo ${max} caratteri` : s + ch) })
}

export function numero({ testo = '', titolo = 'il numero', gradi = false, max = 24 } = {}) {
  return scrivi({ testo, titolo, numeri: !gradi, prendi: (ch, s) => {
    if (ch === '-') return s.startsWith('-') ? s.slice(1) : '-' + s
    if (gradi && (ch === 'g' || ch === 'G')) ch = '°'
    if (ch === '.') ch = ','
    if (!/^[0-9,]$/.test(ch) && !(gradi && /^[°'"]$/.test(ch))) return `!qui solo cifre${gradi ? ', virgola e ° \' "' : ' e la virgola'}`
    if (ch === ',' && /,[^°'"]*$/.test(s)) return '!la virgola c’è già'
    if (['°', "'", '"'].includes(ch) && s.includes(ch)) return `!il ${ch} c’è già`
    if (s.length >= max) return `!al massimo ${max} caratteri`
    return s + ch
  } })
}

export function cifre({ titolo = 'le cifre', n = 4, min = n, nascoste = false, testo = '', prima = '' } = {}) {
  titolo = adatta(titolo, W - 2 * MARGINE)
  return new Promise((risolvi) => {
    let s = String(testo).replace(/\D/g, '').slice(0, n), c = Math.min(s.length, n - 1), avviso = 0, chiaro = 0
    const LATO = n > 6 ? 18 : 24, x0 = Math.round(W / 2 - (n * LATO + Lcd.larghezza(prima, 2) + (prima ? 4 : 0)) / 2) + (prima ? Lcd.larghezza(prima, 2) + 4 : 0), y0 = BARRA + 34
    const metti = (d) => { if (c < s.length) s = s.slice(0, c) + d + s.slice(c + 1); else if (s.length < n) s += d; c = Math.min(c + 1, n - 1, s.length) }
    const gira = (k) => { chiaro = 15; const d = c < s.length ? Number(s[c]) : k > 0 ? -1 : 10; const nuova = String((d + k + 10) % 10); if (c < s.length) s = s.slice(0, c) + nuova + s.slice(c + 1); else if (s.length < n) s += nuova }
    const fatto = () => { if (s.length >= min) { risolvi(s); togli() } else avviso = 15 }
    const v = {
      nome: 'cifre',
      tolta: () => risolvi(null),
      tic() { if (avviso > 0) { avviso--; ridisegna() } if (chiaro > 0) { chiaro--; if (!chiaro) ridisegna() } },
      disegna(l, t) {
        l.testo(Math.round(W / 2 - Lcd.larghezza(titolo) / 2), BARRA + 6, titolo)
        if (prima) l.testo(x0 - Lcd.larghezza(prima, 2) - 4, y0 + (LATO - 14) / 2, prima, { scala: 2 })
        for (let k = 0; k < n; k++) {
          const x = x0 + k * LATO, on = k === c
          if (on) l.riempi(x, y0, LATO - 2, LATO); else l.cornice(x, y0, LATO - 2, LATO)
          const ch = k < s.length ? (nascoste && !(on && chiaro) ? '*' : s[k]) : on && t % 10 < 5 ? '_' : ''
          if (ch) l.testo(x + Math.round((LATO - 2 - Lcd.larghezza(ch, 2)) / 2), y0 + Math.round((LATO - 14) / 2), ch, { scala: 2, inv: on })
          zona(x, y0, LATO - 2, LATO, () => { c = Math.min(k, s.length, n - 1) })
        }
        const xc = x0 + c * LATO + Math.round((LATO - 2 - 5) / 2)
        l.testo(xc, y0 - 10, '↑'); zona(xc - 4, y0 - 12, 13, 11, () => gira(1))
        l.testo(xc, y0 + LATO + 3, '↓'); zona(xc - 4, y0 + LATO + 1, 13, 11, () => gira(-1))
        const a = avviso ? `servono almeno ${min} cifre` : s.length >= min ? '↑↓ cifra · ←→ sposta · OK fatto' : '↑↓ cifra · ←→ sposta · o scrivile'
        const xa = Math.round(W / 2 - Lcd.larghezza(a) / 2)
        if (avviso) l.riempi(xa - 3, H - 11, Lcd.larghezza(a) + 6, 10)
        l.testo(xa, H - 9, a, { inv: !!avviso })
        if (s.length >= min && !avviso) { const wo = Lcd.larghezza('OK fatto'); zona(xa + Lcd.larghezza(a) - wo - 3, H - 11, wo + 6, 11, fatto) }
      },
      tasto(k) {
        if (k === 'su') gira(1)
        else if (k === 'giu') gira(-1)
        else if (k === 'sx') { c = Math.max(0, c - 1); chiaro = 0 }
        else if (k === 'dx') { c = Math.min(c + 1, s.length, n - 1); chiaro = 0 }
        else if (k === 'ok') fatto()
        else if (k === 'indietro') { if (s) { s = s.slice(0, -1); c = Math.min(c, s.length) } else { risolvi(null); togli() } }
        else return false
        return true
      },
      carattere(ch) { if (/^[0-9]$/.test(ch)) { metti(ch); chiaro = 0 } },
      cancella() { s = s.slice(0, -1); c = Math.min(c, s.length) },
      scrivendo: () => s.length > 0,
      invio: () => fatto(),
    }
    spingi(v)
  })
}

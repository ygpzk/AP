import * as os from './sistema.js'
import { Lcd, W, H, esa } from './lcd.js'
import * as icone from './icone.js'
import * as zaino from '../../../messaggi/zaino.js'
import * as pzk from '../../../giochi/pzk.js'
import * as led from '../../../messaggi/led.js'
import * as missioni from '../../../messaggi/missioni.js'
import * as chat from '../../../messaggi/messaggi.js'
import { icona, conIcone } from '../../../messaggi/icone.js'
import { COMANDI, PER_NOME, CATEGORIE } from '../../../messaggi/comandi/indice.js'
import { eventoCasuale, salutoIniziale } from '../../../messaggi/comandi/eventi.js'
import { NEGOZIO, PER_ID, COLORI } from '../../../messaggi/testi.js'
import { prezzoDi } from '../../../messaggi/mercato.js'
import { calcola } from '../../../messaggi/predittivo.js'
import { txt, corto } from './pezzi.js'

const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)')
const { fmt, pzkHtml, eurHtml, nome, importo, caso, rnd, tra, durata, analizza, dormi } = chat
const BARRA = os.BARRA
const COL = 40
const X0 = 10

const SCURE = { rosso: esa('#cc0000'), verde: esa('#006600'), oro: esa('#996600'), ambra: esa('#993300'), blu: esa('#0033cc'), viola: esa('#6600cc'), grigio: esa('#666666') }
const CHIARE = { rosso: esa('#ff3333'), verde: esa('#33cc33'), oro: esa('#ffcc33'), ambra: esa('#ff9933'), blu: esa('#6699ff'), viola: esa('#cc66ff'), grigio: esa('#999999') }
const GIALLO = esa('#ffcc00'), BIANCO = esa('#ffffff'), NERO = esa('#000000'), DORSO = esa('#003399'), DORSO2 = esa('#3366cc')
const ARCOBALENO = ['rosso', 'ambra', 'oro', 'verde', 'blu', 'viola']
const TONI = new Map(COLORI.map(([n, h]) => [n, esa(h)]))
let tinte = SCURE, suScuro = false
const tintaDi = (nome) => tinte[nome === 'arcobaleno' ? 'oro' : nome] ?? 1
const SOLDI = String.raw`\d[\d.,]*(?:\s?(?:\$pzk|xp|EUR€|%))?`
const COL_SEGNO = new RegExp(String.raw`(^|[\s(:·•])([+−-])(${SOLDI})`, 'g')
const COL_PERSI = /\b(?:perso|persi|multa(?: di)?)\s+(\d[\d.,]*\s?\$pzk)/g
const COL_VINTI = /\b(?:vinto|vinti|incassi|incassato)\s+(\d[\d.,]*\s?\$pzk)/g
const COL_PAROLA = new RegExp(`^(.+) → (${COLORI.map(([n]) => n).join('|')})$`)
function coloriDi(s) {
  const c = new Array(s.length).fill(1), fasce = []
  const metti = (da, n, v) => c.fill(v, da, Math.min(s.length, da + n))
  for (const m of s.matchAll(COL_SEGNO)) if (m[2] === '+' || !m[3].endsWith('%')) metti(m.index + m[1].length, 1 + m[3].length, m[2] === '+' ? tinte.verde : tinte.rosso)
  for (const m of s.matchAll(COL_PERSI)) metti(m.index + m[0].length - m[1].length, m[1].length, tinte.rosso)
  for (const m of s.matchAll(/(\d[\d.,]*\s?\$pzk) di multa/g)) metti(m.index, m[1].length, tinte.rosso)
  for (const m of s.matchAll(COL_VINTI)) metti(m.index + m[0].length - m[1].length, m[1].length, tinte.verde)
  const rl = /^(\d{1,2}) (rosso|verde)$/.exec(s)
  if (rl) metti(0, s.length, tinte[rl[2]])
  for (const m of s.matchAll(/(?:10|[2-9AJQK])?[♥♦]/g)) metti(m.index, m[0].length, tinte.rosso)
  const p = COL_PAROLA.exec(s)
  if (p) fasce.push([0, p[1].length, TONI.get(p[2])])
  for (const m of s.matchAll(/⚠/g)) fasce.push([m.index, 1, GIALLO])
  for (const [da, n, v] of fasce) metti(da, n, v)
  return { c, fasce }
}
function scriviColori(l, x, y, s) {
  if (s.length !== [...s].length) return l.testo(x, y, s)
  const { c, fasce } = coloriDi(s)
  if (!suScuro) for (const [da, n] of fasce) l.riempi(x + da * 6 - 1, y - 1, n * 6 + 1, 9)
  for (let i = 0; i < s.length;) { let j = i + 1; while (j < s.length && c[j] === c[i]) j++; l.testo(x + i * 6, y, s.slice(i, j), { col: c[i] }); i = j }
}
const CARTE = /^(?:(?:10|[2-9AJQK])[♥♦♣♠]|■)(?: (?:(?:10|[2-9AJQK])[♥♦♣♠]|■))*$/
function carte(l, x, y, s) {
  for (const k of s.split(' ')) {
    const w = k === '■' ? 13 : Lcd.larghezza(k) + 6
    if (k === '■') { l.riempi(x + 1, y + 1, w - 2, 11, DORSO); for (let j = 0; j < 9; j++) for (let i = (j % 2); i < w - 4; i += 2) l.px(x + 2 + i, y + 2 + j, DORSO2) }
    else { l.riempi(x + 1, y + 1, w - 2, 11, BIANCO); l.testo(x + 3, y + 3, k, { col: /[♥♦]/.test(k) ? SCURE.rosso : NERO }) }
    l.cornice(x, y, w, 13)
    x += w + 3
  }
}
const BARRA_SFIDA = /^(■*)(□*)$/
function barraSfida(l, x, y, s) {
  const k = BARRA_SFIDA.exec(s)[1].length / 10
  l.cornice(x, y + 1, 62, 7)
  if (k > 0) l.riempi(x + 1, y + 2, Math.round(60 * k), 5, k >= 1 ? tinte.oro : tinte.verde)
}

let msgs = []
let scorri = 0
let riga = ''
let sugg = null, iSugg = -1
let cur = null
let curScheda = null
let scelte = []
let scelta = null
let aspettaTesto = null
let coda = Promise.resolve()
let salutato = false, ultimoGiorno = ''
const inCorso = new Map()
let nSchede = 0

export function pulisci(html) {
  return txt(String(html ?? '')
    .replace(/<span class="c-carta coperta"><\/span>/gi, ' ■ ').replace(/<span class="c-carta[^"]*">/gi, ' ')
    .replace(/<\/b>\s*<small[^>]*>/gi, '</b> · ').replace(/<\/small>\s*(?=<(small|span)\b)/gi, '</small> · ')
    .replace(/<\/span>\s*(?=<small\b)/gi, '</span> · ')
    .replace(/<div class="c-barra"><i style="width:(\d+)%"><\/i><\/div>/gi, (_, p) => { const k = Math.max(0, Math.min(10, Math.round(p / 10))); return `\n${'■'.repeat(k)}${'□'.repeat(10 - k)}` })
    .replace(/<s\b[^>]*>([^<]*)<\/s>\s*(<span class="c-v-sconto">[^<]*<\/span>)?/gi, '$1 → ')
    .replace(/<\/t[dh]>\s*<t[dh]\b[^>]*>/gi, ' · ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p[^>]*>/gi, '\n').replace(/<li[^>]*>/gi, '\n• ').replace(/<\/(div|p|tr|h\d)>/gi, '\n')
    .replace(/<code[^>]*>([^<]*)<\/code>/gi, '[$1]')
    .replace(/<img[^>]*alt="([^"]*)"[^>]*>/gi, '').replace(/<[^>]+>/g, '')
    .replace(/:([a-z0-9-]+):/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/^(?:· ?)+/gm, '').trim())
}
const iconaIn = (html) => /alt="([^"]+)"/.exec(String(html ?? ''))?.[1] ?? null

function aggiungi(m) {
  msgs.push(m)
  while (msgs.length > 120) msgs.shift()
  scorri = 0
  os.ridisegna()
  salvaPoi()
  return m
}
const invalida = (m) => { if (m) { m.righe = null } os.ridisegna(); salvaPoi() }

export function utente(testo) { return aggiungi({ tipo: 'tu', testo: String(testo) }) }
export function sistema(testo) { return aggiungi({ tipo: 'sistema', testo: pulisci(conIcone(testo)) }) }

export function scheda(e) {
  const m = { tipo: 'bot', e: { ...e }, av: e.av ?? 'bot', fatto: false, righe: null, rulli: rulliDa(e.html), n: ++nSchede }
  aggiungi(m)
  if (RIDOTTO.matches) { m.fatto = true; m.pronta = Promise.resolve() }
  else {
    m.pronta = coda = coda.then(async () => {
      if (m.fatto) return
      led.inizia()
      m.pensa = true; os.ridisegna()
      await new Promise((r) => { m.salta = r; setTimeout(r, chat.RITARDO_MS) })
      m.pensa = false; m.fatto = true; m.salta = null
      led.finisci()
      invalida(m)
    }).catch(() => {})
  }
  return maniglia(m)
}
function rulliDa(html) {
  if (!/c-rulli/.test(String(html ?? ''))) return null
  const nomi = [...String(html).matchAll(/alt="([^"]+)"/g)].map((m) => m[1]).slice(0, 3)
  while (nomi.length < 3) nomi.push('sette')
  return nomi.map((n) => ({ icona: n, gira: /gira/.test(html) }))
}
export function aggiorna(s, e) {
  const m = s.__msg
  if (!m.fatto) { m.fatto = true; m.pensa = false; m.salta?.() }
  if (e.av) m.av = e.av
  m.e = { ...e }
  m.azioniObj = null
  if (e.senzaTasti) m.scelte = (m.scelte ?? []).filter((x) => scelte.includes(x))
  m.rulli = rulliDa(e.html) ?? m.rulli
  invalida(m)
  return s
}
export function tempo(s, ms) {
  const m = s.__msg
  m.tempo = { da: Date.now(), ms, fermo: false }
  invalida(m)
  return () => { if (m.tempo) m.tempo.fermo = true; os.ridisegna() }
}
const VERSO = { sinistra: 'sx', destra: 'dx', dritto: 'su', centro: 'su', su: 'su', giù: 'giu', giu: 'giu' }
const FRECCIA = { sx: '←', dx: '→', su: '↑', giu: '↓' }
function direzioni(lista) {
  if (!lista.length || !lista.every((b) => VERSO[b.dataset.id])) return null
  const d = {}
  for (const b of lista) { const k = VERSO[b.dataset.id]; if (d[k]) return null; d[k] = b }
  return d
}
export async function scegli(s, bottoni, ms = 0, { griglia = null, onPremuto = null } = {}) {
  const m = s.__msg
  await m.pronta
  const lista = bottoni.map((b) => bottone(m, b))
  const dir = griglia ? null : direzioni(lista)
  if (dir) for (const [k, b] of Object.entries(dir)) b.eti = `${FRECCIA[k]} ${b.eti}`
  return new Promise((risolvi) => {
    const sc = { m, lista, griglia, sel: 0, onPremuto, timer: 0, risolvi, dir }
    m.scelte = [...(m.scelte ?? []).filter((x) => scelte.includes(x)), sc]
    scelte.push(sc)
    if (!scelta || scelta.m !== m) scelta = sc
    scorri = 0
    invalida(m)
    segui()
    sc.fine = (id, premuto) => {
      if (sc.finita) return
      sc.finita = true
      clearTimeout(sc.timer)
      for (const b of lista) { b.disabled = true; if (b === premuto) b.premuto = true }
      scelte = scelte.filter((x) => x !== sc)
      if (scelta === sc) scelta = scelte.findLast((x) => x.m === m) ?? scelte.at(-1) ?? null
      invalida(m)
      risolvi(id)
    }
    if (ms > 0) sc.timer = setTimeout(() => sc.fine(null, null), ms)
  })
}
function riordina() {
  let n = 0
  for (const sc of [...scelte]) if (!sc.lista.some((b) => !b.disabled)) { sc.fine(null, null); n++ }
  return n > 0
}
function annulla() { for (const sc of [...scelte]) { sc.m.annullata = true; sc.fine(null, null) } }
const manda = (cmd) => { annulla(); return esegui(cmd) }
function bottone(m, b) {
  const grezza = String(b.eti ?? b.id), ic = iconaIn(icona(grezza)) || iconaIn(conIcone(grezza)) || null
  const o = {
    dataset: { id: String(b.id) }, eti: accorcia(pulisci(conIcone(grezza)) || (ic ? ic.replaceAll('-', ' ') : '')), icona: ic, stile: b.stile ?? '', disabled: false, premuto: false, style: {},
    get innerHTML() { return o.eti },
    set innerHTML(v) { const i = iconaIn(v); if (i) { o.icona = i; o.eti = '' } else o.eti = accorcia(pulisci(v)); invalida(m) },
    classList: { add: (c) => { o[c] = true; invalida(m) }, remove: (c) => { o[c] = false; invalida(m) }, contains: (c) => !!o[c], toggle: (c, v) => { o[c] = v ?? !o[c]; invalida(m) } },
    querySelector: () => ({ style: {} }),
  }
  return o
}
function vivo(sc, verso) {
  const N = sc.lista.length
  for (let k = 0; k < N; k++) { sc.sel = (sc.sel + verso + N) % N; if (!sc.lista[sc.sel].disabled) return }
}
function premi(sc, b) {
  if (!b || b.disabled) return
  const riga = { querySelector: (sel) => { const id = /data-id="([^"]+)"/.exec(sel)?.[1]; return sc.lista.find((x) => x.dataset.id === id) ?? null }, querySelectorAll: () => sc.lista }
  if (sc.onPremuto) { const r = sc.onPremuto(b.dataset.id, b, riga); if (r === 'continua') { if (!sc.griglia && sc.lista[sc.sel]?.disabled) vivo(sc, 1); invalida(sc.m); return } if (r !== undefined) return sc.fine(r, b) }
  sc.fine(b.dataset.id, b)
}
export function scrivi(ms = 0, { segnaposto = 'scrivi qui…' } = {}) {
  return new Promise((risolvi) => {
    let timer = 0
    aspettaTesto = { segnaposto, risolvi: (t) => { clearTimeout(timer); aspettaTesto = null; os.ridisegna(); risolvi(t) } }
    const p = parola(segnaposto)
    if (p) { cur = 'p:' + p; curScheda = schedaAttiva() }
    if (ms > 0) timer = setTimeout(() => aspettaTesto?.risolvi(null), ms)
    os.ridisegna()
  })
}
export function smetti(s) {
  const m = s?.__msg
  for (const sc of [...scelte]) if (!m || sc.m === m) sc.fine(null, null)
  aspettaTesto?.risolvi(null)
}
export const caricaIcone = (nomi, lato = 16) => { for (const n of nomi) icone.bitmap(n, lato) }
export async function inVista(s, ms = 0) { await s.__msg.pronta; if (ms) await dormi(ms) }
export async function pensa(ms = 700) {
  led.colpo(ms)
  const m = aggiungi({ tipo: 'pensa' })
  await dormi(ms)
  msgs = msgs.filter((x) => x !== m); os.ridisegna()
}
const tastiDi = (m, sel = '') => (m.scelte ?? []).filter((sc) => (/c-bottoni/.test(sel) ? !sc.griglia : /c-griglia/.test(sel) ? !!sc.griglia : true)).flatMap((sc) => sc.lista)
function maniglia(m) {
  const s = {
    __msg: m, style: {}, classList: { add() {}, remove() {}, contains: () => false },
    get __pronta() { return m.pronta }, get __fatto() { return m.fatto },
    querySelector(sel) {
      if (sel === '.c-rulli') return { classList: { remove: () => { m.rulli?.forEach((r) => { r.gira = false }); invalida(m) }, add: () => {} } }
      if (sel === '.c-testo') return { set innerHTML(v) { m.e.d = v; invalida(m) }, get innerHTML() { return m.e.d ?? '' } }
      if (/^\[data-(?!id\b)[\w-]+\]$/.test(sel)) { const noop = () => {}; return { set innerHTML(v) { m.e.html = v; invalida(m) }, get innerHTML() { return m.e.html ?? '' }, set textContent(v) { m.e.html = String(v); invalida(m) }, get textContent() { return m.e.html ?? '' }, style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false } } }
      const id = /data-id="([^"]+)"/.exec(sel)?.[1]
      if (id) return tastiDi(m).findLast((b) => b.dataset.id === id) ?? null
      if (/button/.test(sel)) return tastiDi(m, sel)[0] ?? null
      return null
    },
    querySelectorAll(sel) {
      if (sel === '.c-rulli div') { m.rulli ??= rulliDa('<div class="c-rulli">'); return m.rulli.map((r) => ({ set innerHTML(v) { r.icona = iconaIn(v) ?? r.icona; r.gira = false; invalida(m) }, style: {}, querySelector: () => ({ style: {} }) })) }
      if (/button/.test(sel)) return tastiDi(m, sel)
      return []
    },
    appendChild() {},
  }
  return s
}

const RICOMPRA = /^(cercapersone|pager)$/i
const prezzoPager = () => prezzoDi(PER_ID.pager)
const AZIONI_SCASSATO = [['lavora', ':rider: lavora', 'oro'], ['compra cercapersone', ':pager: compra il nuovo']]
const passaDaRotto = (c, testo) => c?.nomi[0] === 'lavora' || (c?.nomi[0] === 'compra' && RICOMPRA.test(testo.trim()))
const passaPredittivo = (c, testo) => !zaino.pagerRotto() || (testo == null ? AZIONI_SCASSATO.some(([r]) => PER_NOME.get(analizza(r).nome) === c) : passaDaRotto(c, testo))
const soloScassato = () => scheda({ colore: 'rosso', av: 'bot-triste', t: ':pager: cercapersone scassato', d: `col vetro rotto funzionano solo due cose: <code>lavora</code> e <code>compra cercapersone</code> (${pzkHtml(prezzoPager())}).`, azioni: AZIONI_SCASSATO })

function apriApp(app, { app: dentro } = {}) {
  if (os.corrente() !== vistaUnica) return
  if (!app) return os.home()
  return os.apri(app, dentro ? { comando: dentro } : {})
}
function ctxDi(args, testo) {
  const mie = []
  const sua = (e) => { const s = scheda(e); mie.push(s.__msg); return s }
  const ctx = {
    __mie: mie, args, testo, zaino, pzk, dì: sua, scheda: sua, aggiorna, scegli, scrivi, smetti, caricaIcone, tempo, dormi, inVista, pensa, sistema, utente,
    nome, importo, caso, rnd, tra, durata, fmt, pzkHtml, eurHtml, icona, conIcone,
    esegui, apriWallet: (sez) => pzk.apriWallet(sez), apriApp, comandi: COMANDI, perNome: PER_NOME, categorie: CATEGORIE,
    fai: (cosa, a) => chat.chiedi(ctx, cosa, a), no: (r, cmd) => chat.rifiuto(ctx, r, cmd),
    morte: (m) => { ctx.__morteVista = true; chat.mostraMorte(sua, m) },
    saleDiLivello: (l) => l && scheda({ colore: 'oro', av: 'bot-ride', t: ':livello: livello ' + l + '!', d: `sei salito di livello: adesso le paghe valgono ×${zaino.moltiplicatore().toLocaleString('it-IT')}.` }),
  }
  return ctx
}
export async function esegui(riga, { muto = false, eti = null } = {}) {
  const { nome: n, args, testo } = analizza(riga)
  if (!n) return
  if (!muto) utente(eti ?? riga.replace(/^\/+/, ''))
  const c = PER_NOME.get(n)
  led.colpo(160)
  if (zaino.pagerRotto() && !passaDaRotto(c, testo)) return soloScassato()
  if (!c) {
    const x = NEGOZIO.find((o) => o.id === n || o.nome.toLowerCase() === n)
    if (x) { scheda({ colore: 'ambra', av: 'bot-pensa', t: `:${x.id}: «${n}» non è un comando`, d: `ma <b>${x.nome}</b> è nel negozio (${pzkHtml(x.prezzo)}). Cosa ne vuoi fare?`, azioni: [[`compra ${x.id}`, 'compra', 'oro'], [`usa ${x.id}`, 'usa'], [`info ${x.id}`, 'info']] }); return }
    scheda({ colore: 'rosso', av: 'bot-pensa', t: 'eh?', d: `«${n}» non lo conosco. Scrivi <code>aiuto</code> per l'elenco dei comandi.` }); return
  }
  const chiave = c.nomi[0]
  if (!muto && !eti) zaino.ricorda(riga)
  const prima = inCorso.get(chiave)
  if (prima?.mie.some((m) => m.annullata)) {
    await Promise.race([prima.fatto, new Promise((r) => setTimeout(r, 3000))])
    if (inCorso.get(chiave) === prima && !scelte.some((sc) => prima.mie.includes(sc.m))) inCorso.delete(chiave)
  }
  if (c.attesa) {
    const m = zaino.manca(chiave)
    if (m > 0) { const s = scheda({ colore: 'ambra', av: 'bot-pensa', t: ':clessidra: calma', d: `«${chiave}» lo puoi rifare fra <b>${durata(m)}</b>.${zaino.effetto('caffe') ? '' : ' Un caffè dal negozio dimezza le attese.'}` }); tempo(s, Math.min(m, 60_000)); return }
  }
  if (inCorso.has(chiave)) { scheda({ colore: 'ambra', av: 'bot-arrabbiato', d: `stai già facendo «${chiave}»: finisci quello.` }); return }
  const ctx = ctxDi(args, testo)
  let finito = null
  const io = { mie: ctx.__mie, fatto: new Promise((r) => { finito = r }) }
  inCorso.set(chiave, io)
  try {
    await c.fai(ctx)
    if (ctx.__morte && !ctx.__morteVista) ctx.morte(ctx.__morte)
    if (ctx.__evento) await eventoCasuale(ctx, ctx.__evento)
  } catch (e) {
    console.error('chat 8 bit:', e)
    for (const m of ctx.__mie) m.rulli?.forEach((r) => { r.gira = false })
    scheda({ colore: 'rosso', av: 'bot-arrabbiato', t: 'qualcosa si è rotto', d: `${e.message ?? e}` })
  } finally {
    if (inCorso.get(chiave) === io) inCorso.delete(chiave)
    finito()
    os.ridisegna()
  }
}
function invia() {
  const r = riga.trim()
  riga = ''; sugg = null; iSugg = -1
  if (!r) return
  if (aspettaTesto) { utente(r); aspettaTesto.risolvi(r); return }
  manda(r)
}
function azione(cmd, eti = null) {
  if (aspettaTesto) return
  if (/[<[]/.test(cmd) || /\s$/.test(cmd)) return scriviComando(cmd.replace(/\s*[<[].*$/, '').trimEnd() + ' ', eti)
  annulla()
  return esegui(cmd, { eti: eti || null })
}
function scriviComando(testo = '', titolo = null) {
  const att = aspettaTesto
  os.tastiera({ testo, titolo: titolo ?? (att ? 'la risposta' : 'scrivi un comando') }).then((t) => { if (t == null || !t.trim() || (att && aspettaTesto !== att)) return; if (att) { riga = t; invia() } else manda(t.trim()) })
}
function azioniHtml(html) {
  const s = String(html ?? ''), out = []
  for (const x of s.matchAll(/<(button|tr|li)\b[^>]*\bdata-cmd="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const [, tag, cmd, dentro] = x
    const prima = s.slice(0, x.index), b = [...prima.matchAll(/<b>([^<]*)<\/b>/gi)].at(-1), prezzo = b ? [...prima.slice(b.index).matchAll(/<span class="pzk">([^<]*)<\/span>/gi)].at(-1)?.[1] : null
    const detto = tag.toLowerCase() === 'button' ? `${pulisci(dentro)}${b ? ' ' + pulisci(b[1]) : ''}` : pulisci((/<b>([^<]*)<\/b>/i.exec(dentro) ?? /<td[^>]*>[^<]*<\/td>\s*<td[^>]*>([^<]*)/i.exec(dentro))?.[1] ?? dentro)
    out.push([cmd, prezzo ? `${detto} (${pulisci(prezzo)})` : detto, '', detto])
  }
  return out
}
function accorcia(s, n = 38) {
  if ([...s].length <= n) return s
  const m = /^(.*?)( \([^()]*\))$/.exec(s)
  return m && m[2].length < n - 10 ? corto(m[1], n - [...m[2]].length) + m[2] : corto(s, n)
}
const azioniDi = (m) => (m.azioniObj ??= [...azioniHtml(m.e?.html), ...(m.e?.azioni ?? [])].map(([cmd, eti, stile, detto]) => ({ dataset: { id: cmd }, eti: accorcia(pulisci(conIcone(eti ?? cmd))), detto: detto ?? pulisci(conIcone(eti ?? cmd)), stile, disabled: stile === 'spento', azione: true })))

let storiaDove = null, storiaAttesa = 0
const doveStoria = () => { const c = pzk.conto(); return c ? { dep: localStorage, k: `pzkko-zero-chat:${c.ind}` } : { dep: sessionStorage, k: 'pzkko-zero-chat' } }
function salva() {
  clearTimeout(storiaAttesa)
  if (!storiaDove) return
  const piatti = msgs.filter((m) => m.tipo !== 'pensa' && (m.tipo !== 'bot' || m.fatto)).slice(-80).map((m) => {
    if (m.tipo !== 'bot') return { tipo: m.tipo, testo: m.testo }
    const { t, d, html, campi, pie, colore, azioni, icone: ic, lato } = m.e
    return { tipo: 'bot', av: m.av, e: { t, d, html: m.rulli ? '' : html, campi, pie, colore, azioni, icone: ic, lato }, rulli: m.rulli?.map((r) => ({ icona: r.icona })) ?? null,
      scelte: m.scelte?.length ? m.scelte.map((sc) => ({ griglia: sc.griglia, lista: sc.lista.map((b) => ({ dataset: b.dataset, eti: b.eti, icona: b.icona, stile: b.stile, premuto: b.premuto, aperta: b.aperta, bum: b.bum, disabled: true })) })) : null }
  })
  try { storiaDove.dep.setItem(storiaDove.k, JSON.stringify({ giorno: ultimoGiorno, msgs: piatti })) } catch {}
}
const salvaPoi = () => { clearTimeout(storiaAttesa); storiaAttesa = setTimeout(salva, 800) }
function carica() {
  storiaDove = doveStoria()
  msgs = []
  try {
    const j = JSON.parse(storiaDove.dep.getItem(storiaDove.k) || 'null')
    ultimoGiorno = j?.giorno ?? ''
    for (const p of j?.msgs ?? []) {
      if (p.tipo !== 'bot') { msgs.push({ tipo: p.tipo, testo: p.testo }); continue }
      const m = { tipo: 'bot', e: p.e ?? {}, av: p.av ?? 'bot', fatto: true, vecchia: true, pronta: Promise.resolve(), righe: null, rulli: p.rulli?.map((r) => ({ icona: r.icona, gira: false })) ?? null }
      const ps = p.scelte ?? (p.bottoni ? [p.bottoni] : null)
      if (ps) m.scelte = ps.map((q) => ({ m, griglia: q.griglia, lista: q.lista.map((b) => Object.assign(bottone(m, { id: b.dataset.id, eti: b.eti, stile: b.stile }), { icona: b.icona, premuto: b.premuto, aperta: b.aperta, bum: b.bum, disabled: true })), sel: 0, fine() {} }))
      msgs.push(m)
    }
  } catch {}
  scorri = 0
}

function suggerisci() {
  iSugg = -1
  if (!riga.trim() || aspettaTesto || scelta) { sugg = null; return }
  let voci = []
  try { voci = calcola(riga, { passa: passaPredittivo, durata })?.voci?.slice(0, 6) ?? [] } catch {}
  sugg = []
  let x = 10
  for (const s of voci) { const w = Lcd.larghezza(txt(s.v)) + 4; if (x + w > W - 8) break; sugg.push(s); x += w + 4 }
  if (!sugg.length) sugg = null
  os.ridisegna()
}
function completa() {
  const r = calcola(riga, { passa: passaPredittivo, durata })
  const v = sugg?.[Math.max(0, iSugg)]
  if (!r || !v) return
  riga = `${r.prima}${v.v} `
  suggerisci()
}
const PRONTI = [['giornaliero', () => zaino.manca('giornaliero') === 0], ['missioni', () => missioni.pronte() > 0], ['lavora', () => zaino.manca('lavora') === 0], ['pesca', () => zaino.manca('pesca') === 0]]
function rapidi() {
  if (zaino.pagerRotto()) return AZIONI_SCASSATO.map(([r]) => r)
  const l = []
  for (const [c, pronto] of PRONTI) { try { if (pronto()) l.push(c) } catch {} }
  return [...new Set([...l, ...zaino.rapidi().slice(0, 4), 'saldo', 'negozio', 'aiuto'])].slice(0, 8)
}

function schedaAttiva() {
  if (aspettaTesto || scelta) return null
  const ub = msgs.findLast((m) => m.tipo === 'bot')
  return ub?.fatto && !ub.vecchia && !ub.scelte?.length && azioniDi(ub).some((b) => !b.disabled) ? ub : null
}
const parola = (seg) => (seg && /^[\p{L}\d]{2,16}$/u.test(seg) ? seg : null)
function tasti() {
  if (scelta || riga) return []
  const l = []
  if (aspettaTesto) {
    const p = parola(aspettaTesto.segnaposto)
    if (p) l.push({ k: 'p:' + p, eti: p, fila: true, fai: () => { const a = aspettaTesto; if (a) { utente(p); a.risolvi(p) } } })
  } else {
    const ua = schedaAttiva()
    if (ua) azioniDi(ua).forEach((b, i) => { if (!b.disabled) l.push({ k: `a:${i}:${b.dataset.id}`, eti: b.eti, b, m: ua, fai: () => azione(b.dataset.id, b.detto) }) })
    for (const c of rapidi()) l.push({ k: 'c:' + c, eti: c, fila: true, fai: () => manda(c) })
  }
  l.push({ k: 'scrivi', eti: 'scrivi…', fila: true, fai: () => scriviComando() })
  return l
}
function quale(l) {
  const ua = schedaAttiva()
  if (ua && ua !== curScheda) { const i = l.findIndex((t) => t.m === ua); if (i >= 0) return i }
  const i = l.findIndex((t) => t.k === cur)
  return i >= 0 ? i : l.length ? 0 : -1
}
function fissa(l) { const i = quale(l); curScheda = schedaAttiva(); cur = l[i]?.k ?? null; return i }
const Y_IN = H - 17
const fondo = () => Y_IN - (!scelta && !riga ? 14 : riga && sugg ? 11 : 1)
const maxScorri = () => Math.max(0, msgs.reduce((a, m) => a + altezza(m), 0) - (fondo() - BARRA - 1))
let selOra = null, attivaOra = null
function aiuto() {
  if (scelta?.dir) return `premi ${Object.keys(scelta.dir).map((k) => FRECCIA[k]).join(' ')} o fai clic`
  if (scelta) return scelta.griglia ? '← → ↑ ↓ scegli · OK premi' : aspettaTesto ? '← → scegli · OK premi · o scrivila' : '← → scegli · OK premi'
  if (aspettaTesto && !parola(aspettaTesto.segnaposto)) return 'scrivi e Invio, o OK tastiera'
  return scorri < maxScorri() ? '← → scegli · OK premi · ↑ leggi' : '← → scegli · OK premi'
}

let banda = [0, 0]
const zonaChat = (x, y, w, h, fn) => { const y0 = Math.max(y, banda[0]), y1 = Math.min(y + h, banda[1]); if (y1 > y0) os.zona(x, y0, w, y1 - y0, fn) }
function clicca(sc, b) {
  if (!b || b.disabled || !sc || !scelte.includes(sc)) return
  scelta = sc; sc.sel = sc.lista.indexOf(b); premi(sc, b); invalida(sc.m)
}
function puntini(l, x, y, w, h) {
  for (let i = 0; i < w; i += 2) { l.px(x + i, y); l.px(x + i, y + h - 1) }
  for (let j = 2; j < h - 1; j += 2) { l.px(x, y + j); l.px(x + w - 1, y + j) }
}
const largo = (b, sc) => Lcd.larghezza(b.eti || '?') + 8 + (sc && TONI.has(b.eti) ? 9 : 0)
const rigaTesto = (s, x) => (CARTE.test(s) ? { h: 15, d: (l, y) => carte(l, x, y, s) } : /^[■□]{10}$/.test(s) ? { h: 9, d: (l, y) => barraSfida(l, x, y, s) } : { h: 9, d: (l, y) => scriviColori(l, x, y, s) })
function impagina(m) {
  const R = []
  if (m.tipo === 'pensa') { R.push({ h: 12, d: (l, y, t) => { l.bitmap(icone.bitmap('bot-pensa', 16), 6, y - 2); l.testo(26, y + 1, '.'.repeat(1 + (Math.floor(t / 3) % 3))) } }); return R }
  if (m.tipo === 'sistema') { for (const r of Lcd.acapo(m.testo, 40)) R.push({ h: 9, d: (l, y) => scriviColori(l, Math.round(W / 2 - Lcd.larghezza(r) / 2), y, r) }); R.push({ h: 3, d() {} }); return R }
  if (m.tipo === 'tu') {
    const righe = Lcd.acapo(txt(m.testo), 36)
    const w = Math.max(...righe.map((r) => Lcd.larghezza(r))) + 10, h = righe.length * 9 + 5
    R.push({ h: h + 3, d: (l, y) => { const x = W - 6 - w; l.cornice(x, y, w, h); righe.forEach((r, i) => l.testo(x + 5, y + 3 + i * 9, r)) } })
    return R
  }
  const e = m.e
  if (m.pensa) { R.push({ h: 12, d: (l, y, t) => { l.bitmap(icone.bitmap('bot-pensa', 16), 6, y - 2); l.testo(26, y + 1, '.'.repeat(1 + (Math.floor(t / 3) % 3))) } }); return R }
  const testa = { h: 18, d: (l, y) => { l.bitmap(icone.bitmap(m.av, 16), X0 - 2, y) } }
  R.push(testa)
  const titolo = pulisci(conIcone(e.t ?? ''))
  if (titolo) { const righe = Lcd.acapo(titolo, 36); righe.forEach((r, i) => { if (i === 0) testa.d = ((d) => (l, y) => { d(l, y); scriviColori(l, X0 + 20, y + 1, r) })(testa.d); else R.push(rigaTesto(r, X0 + 20)) }) }
  else testa.h = 16
  const corpo = [pulisci(conIcone(e.d ?? '')), m.rulli ? '' : pulisci(conIcone(String(e.html ?? '').replace(/<button\b[^>]*\bdata-cmd[^>]*>[\s\S]*?<\/button>/gi, '')))].filter(Boolean).join('\n')
  for (const r of Lcd.acapo(corpo, COL)) if (r) R.push(rigaTesto(r, X0)); else R.push({ h: 4, d() {} })
  if (m.rulli) R.push({ h: 24, d: (l, y, t) => m.rulli.forEach((r, i) => { const x = X0 + i * 24; l.cornice(x, y, 22, 22); const nome = r.gira ? RULLI[(t + i * 2) % RULLI.length] : r.icona; l.bitmap(icone.bitmap(nome, 16), x + 3, y + 3) }) })
  if (e.icone?.length) { const nomi = [...e.icone], lato = e.lato === 32 ? 32 : 16, c = lato + 6; R.push({ h: c + 3, d: (l, y) => nomi.forEach((n, i) => { const x = X0 + i * (c + 2); l.cornice(x, y, c, c); l.bitmap(icone.bitmap(n, lato), x + 3, y + 3) }) }) }
  for (const [n, v] of e.campi ?? []) { const s = `${pulisci(conIcone(n))}: ${pulisci(conIcone(v))}`; for (const r of Lcd.acapo(s, COL)) R.push(rigaTesto(r, X0)) }
  if (e.pie) for (const r of Lcd.acapo('· ' + pulisci(conIcone(e.pie)), COL)) R.push(rigaTesto(r, X0))
  if (m.tempo) { const tm = m.tempo; R.push({ h: 6, d: (l, y) => { const k = tm.fermo ? 0 : Math.max(0, 1 - (Date.now() - tm.da) / tm.ms); l.riempi(X0, y + 1, Math.round(230 * k), 2, k > 0.5 ? tinte.verde : k > 0.2 ? tinte.ambra : tinte.rosso) } }) }
  for (const sc of m.scelte?.length ? m.scelte : [null]) {
    if (sc?.griglia) {
      const n = sc.griglia === 'g5' ? 5 : 3, lato = 18
      for (let r = 0; r < Math.ceil(sc.lista.length / n); r++) R.push({ h: lato + 1, sc, da: r * n, a: r * n + n - 1, d: (l, y) => { for (let c = 0; c < n; c++) { const b = sc.lista[r * n + c]; if (!b) continue; const x = X0 + c * (lato + 1), on = scelta === sc && sc.sel === r * n + c; if (on) l.riempi(x, y, lato, lato); else if (b.bum) l.cornice(x, y, lato, lato, tinte.rosso); else if (b.disabled) puntini(l, x, y, lato, lato); else l.cornice(x, y, lato, lato); if (b.icona) l.bitmap(icone.bitmap(b.icona, 16), x + 1, y + 1, { inv: on }); else l.testo(x + 6, y + 5, b.bum ? '*' : b.eti.slice(0, 1), { inv: on, col: b.bum ? tinte.rosso : 1 }); zonaChat(x, y, lato, lato, () => clicca(sc, b)) } } })
      R.push({ h: 2, d() {} })
      continue
    }
    const fila = sc ? sc.lista : azioniDi(m)
    if (!fila.length) continue
    const righe = []
    let r = [], w = 0
    for (const b of fila) { const bw = largo(b, sc); if (w + bw > 240 && r.length) { righe.push(r); r = []; w = 0 } r.push(b); w += bw + 3 }
    if (r.length) righe.push(r)
    for (const fr of righe) R.push({ h: 13, sc, az: sc ? null : fr, da: sc ? sc.lista.indexOf(fr[0]) : -1, a: sc ? sc.lista.indexOf(fr.at(-1)) : -1, d: (l, y) => {
      let x = X0
      const viva = !sc && attivaOra === m
      for (const b of fr) {
        const bw = largo(b, sc), tono = sc ? TONI.get(b.eti) : undefined, on = sc ? scelta === sc && sc.lista[sc.sel] === b : viva && selOra?.b === b
        const morta = sc ? b.disabled && !b.premuto : !viva || b.disabled
        if (on || b.premuto) l.riempi(x, y, bw, 11); else if (morta || b.usato) puntini(l, x, y, bw, 11); else l.cornice(x, y, bw, 11, tintaDi(b.stile))
        if (tono !== undefined) { l.riempi(x + 3, y + 2, 7, 7, NERO); l.riempi(x + 4, y + 3, 5, 5, tono) }
        l.testo(x + 4 + (tono !== undefined ? 9 : 0), y + 2, b.eti || '?', { inv: on || b.premuto })
        const bb = b
        if (sc) zonaChat(x, y, bw, 11, () => clicca(sc, bb))
        else if (!morta) zonaChat(x, y, bw, 11, () => { cur = null; curScheda = m; azione(bb.dataset.id, bb.detto) })
        x += bw + 3
      }
    } })
  }
  R.push({ h: 4, d() {} })
  return R
}
const RULLI = ['ciliegia', 'limone', 'sette', 'campana', 'diamante', 'chiocciola-oro', 'bar', 'trifoglio', 'anguria', 'uva', 'stella', 'dado']
const righeDi = (m) => (m.righe ??= impagina(m))
const altezza = (m) => righeDi(m).reduce((a, r) => a + r.h, 0)
function segui() {
  if (scelta) { const sc = scelta; return mostra(sc.m, (r) => r.sc === sc && sc.sel >= r.da && sc.sel <= r.a) }
  const l = tasti(), t = l[quale(l)]
  if (t?.b) mostra(t.m, (r) => r.az?.includes(t.b))
}
function dove(m, cerca) {
  const k = msgs.indexOf(m)
  if (k < 0) return null
  let su = 0, riga = null
  for (const r of righeDi(m)) { if (cerca(r)) { riga = r; break } su += r.h }
  if (!riga) return null
  let sotto = altezza(m) - su - riga.h
  for (let i = k + 1; i < msgs.length; i++) sotto += altezza(msgs[i])
  return { riga, sotto }
}
function mostra(m, cerca) {
  const p = dove(m, cerca)
  if (!p) return
  const alta = fondo() - (BARRA + 1) - 12
  scorri = Math.max(0, Math.min(p.sotto, Math.max(scorri, p.sotto + p.riga.h - alta)))
}
function siVede(m, cerca) {
  const p = dove(m, cerca)
  if (!p) return true
  const y = fondo() + scorri - p.sotto - p.riga.h
  return y >= BARRA + 1 && y + p.riga.h <= fondo()
}

export const adesso = () => {
  const u = msgs.findLast((m) => m.tipo === 'bot')
  return {
    scelta: scelta && { sel: scelta.sel, griglia: scelta.griglia ?? null, dir: scelta.dir ? Object.fromEntries(Object.entries(scelta.dir).map(([k, b]) => [b.dataset.id, k])) : null, tasti: scelta.lista.map((b) => ({ id: b.dataset.id, eti: b.eti, spento: !!b.disabled })) },
    scrivi: aspettaTesto?.segnaposto ?? null,
    scheda: u ? { t: pulisci(conIcone(u.e.t ?? '')), d: pulisci(conIcone(u.e.d ?? '')), pie: pulisci(conIcone(u.e.pie ?? '')), icone: u.e.icone ?? [], fatta: !!u.fatto } : null,
    schede: nSchede, occupata: inCorso.size > 0,
    ultime: msgs.filter((m) => m.tipo === 'bot' && m.n).slice(-4).map((m) => ({ n: m.n, t: pulisci(conIcone(m.e.t ?? '')) })),
  }
}

let vistaUnica = null
export function vista() {
  if (vistaUnica) return vistaUnica
  carica()
  pzk.osserva(() => { const d = doveStoria(); if (d.k !== storiaDove?.k) { salva(); carica(); os.ridisegna() } })
  const v = {
    nome: 'chat', app: 'chat',
    entra() {
      if (!salutato) { salutato = true; if (ultimoGiorno !== new Date().toDateString()) { ultimoGiorno = new Date().toDateString(); salutoIniziale(ctxDi([], '')) } }
      os.ridisegna()
    },
    comando(c) { if (typeof c === 'string' && c.trim()) manda(c) },
    tic(t) {
      let ancora = riordina()
      const ua = schedaAttiva()
      if (ua && ua !== curScheda && !riga) { fissa(tasti()); segui(); ancora = true }
      const ora = Date.now()
      for (const m of msgs) if (m.tempo && (m.tempo.fermo || ora - m.tempo.da >= m.tempo.ms)) { m.tempo = null; m.righe = null; ancora = true }
      if (ancora || msgs.some((m) => m.pensa || m.tipo === 'pensa' || m.rulli?.some((r) => r.gira) || m.tempo)) os.ridisegna()
    },
    disegna(l, t) {
      const lista = tasti()
      selOra = lista[quale(lista)] ?? null; attivaOra = schedaAttiva()
      suScuro = (l.tema?.inchiostro ?? [0, 0, 0]).reduce((a, b) => a + b, 0) > 384; tinte = suScuro ? CHIARE : SCURE
      const yIn = Y_IN, yTop = BARRA + 1, yFondo = fondo()
      l.ritaglia([0, yTop, W, yFondo - yTop])
      banda = [yTop, yFondo]
      let y = yFondo + scorri
      for (let i = msgs.length - 1; i >= 0 && y > yTop; i--) {
        const m = msgs[i], R = righeDi(m), h = R.reduce((a, r) => a + r.h, 0)
        y -= h
        if (y + h < yTop) break
        let yy = y
        for (const r of R) { if (yy + r.h > yTop && yy < yFondo) r.d(l, yy, t); yy += r.h }
        if (m.tipo === 'bot' && !m.pensa) {
          if (m.e?.colore === 'arcobaleno') for (let k = 0; k < h - 4; k += 4) l.riempi(6, y + k, 2, Math.min(4, h - 4 - k), tinte[ARCOBALENO[(k / 4) % ARCOBALENO.length]])
          else l.riempi(6, y, 2, h - 4, tintaDi(m.e?.colore))
        }
      }
      l.ritaglia(null)
      if (scorri > 0) { const s = `↓ ${Math.ceil(scorri / 16)}`, w = Lcd.larghezza(s) + 6, x = W - os.MARGINE - 4 - w; l.riempi(x - 1, yTop, w + 2, 12, 0); l.riempi(x, yTop + 1, w, 10); l.testo(x + 3, yTop + 2, s, { inv: true }); os.zona(x, yTop + 1, w, 10, () => { scorri = 0 }) }
      const fila = lista.filter((x) => x.fila)
      if (fila.length) {
        const pezzi = fila.map((x) => { const s = corto(txt(x.eti), 20); return { x, s, w: Lcd.larghezza(s) + 6 } })
        const tutti = 10 + pezzi.reduce((a, p) => a + p.w + 3, 0) <= W - 8, x0 = tutti ? 10 : 17, fine = tutti ? W - 8 : W - 15
        const iSel = fila.indexOf(selOra)
        let da = 0
        while (iSel > da && x0 + pezzi.slice(da, iSel + 1).reduce((a, p) => a + p.w + 3, 0) - 3 > fine) da++
        let x = x0, ultimo = da - 1
        for (let i = da; i < pezzi.length; i++) {
          const { x: tasto, s, w } = pezzi[i]
          if (x + w > fine) break
          ultimo = i
          const on = i === iSel
          if (on) l.riempi(x, yIn - 11, w, 10); else l.cornice(x, yIn - 11, w, 10)
          l.testo(x + 3, yIn - 10, s, { inv: on })
          os.zona(x, yIn - 11, w, 10, () => { cur = tasto.k; tasto.fai() })
          x += w + 3
        }
        if (da > 0) { l.testo(8, yIn - 10, '◀'); os.zona(7, yIn - 11, 9, 10, () => { cur = pezzi[da - 1].x.k }) }
        if (ultimo < pezzi.length - 1) { l.testo(W - 13, yIn - 10, '▶'); os.zona(W - 14, yIn - 11, 8, 10, () => { cur = pezzi[ultimo + 1].x.k }) }
      }
      if (riga && sugg) {
        let x = 10
        l.orizz(6, yIn - 12, W - 12)
        sugg.forEach((s, i) => { const w = Lcd.larghezza(txt(s.v)) + 4; if (i === iSugg) l.riempi(x - 1, yIn - 10, w, 9); l.testo(x + 1, yIn - 9, txt(s.v), { inv: i === iSugg }); os.zona(x - 1, yIn - 11, w, 11, () => { iSugg = i; completa() }); x += w + 4 })
      }
      l.orizz(6, yIn - 1, W - 12)
      if (riga) {
        const max = Math.floor((W - 26) / 6), vis = txt(riga.length > max ? riga.slice(-max) : riga)
        l.testo(9, yIn + 3, '›'); l.testo(16, yIn + 3, vis)
        if (t % 10 < 5) l.riempi(16 + Lcd.larghezza(vis) + 2, yIn + 2, 5, 9)
      } else { const a = aiuto(); l.testo(Math.round(W / 2 - Lcd.larghezza(a) / 2), yIn + 3, a) }
    },
    tasto(n) {
      riordina()
      if (scelta?.dir?.[n]) { const sc = scelta, b = sc.dir[n]; sc.sel = sc.lista.indexOf(b); premi(sc, b); invalida(sc.m); return true }
      if (n === 'ok' && riga && scelta) { invia(); return true }
      if (scelta) {
        const sc = scelta, cols = sc.griglia === 'g5' ? 5 : sc.griglia === 'g3' ? 3 : sc.lista.length, N = sc.lista.length
        const i = scelte.indexOf(sc), prima = scelte[i - 1], dopo = scelte[i + 1], r = Math.floor(sc.sel / cols), ultima = r >= Math.ceil(N / cols) - 1, selPrima = sc.sel
        if (n === 'sx') { if (sc.griglia) sc.sel = (sc.sel - 1 + N) % N; else vivo(sc, -1) }
        else if (n === 'dx') { if (sc.griglia) sc.sel = (sc.sel + 1) % N; else vivo(sc, 1) }
        else if (n === 'su') { if (sc.griglia && r > 0) sc.sel -= cols; else if (prima) scelta = prima; else if (sc.griglia) sc.sel = (sc.sel - cols + N) % N; else scorri = Math.min(scorri + 16, maxScorri()) }
        else if (n === 'giu') { if (sc.griglia && !ultima) sc.sel = Math.min(N - 1, sc.sel + cols); else if (dopo) scelta = dopo; else if (sc.griglia) sc.sel = (sc.sel + cols) % N; else scorri = Math.max(0, scorri - 16) }
        else if (n === 'ok') { if (siVede(sc.m, (r) => r.sc === sc && sc.sel >= r.da && sc.sel <= r.a)) premi(sc, sc.lista[sc.sel]); else segui() }
        else if (n === 'indietro') { if (riga) { riga = ''; sugg = null } else os.togli() }
        invalida(sc.m)
        if (scelta && scelta !== sc) invalida(scelta.m)
        if (scelta !== sc || sc.sel !== selPrima) segui()
        return true
      }
      if (n === 'su') { scorri = Math.min(scorri + 16, maxScorri()); return true }
      if (n === 'giu') { scorri = Math.max(0, scorri - 16); return true }
      if (riga) {
        if ((n === 'sx' || n === 'dx') && sugg) iSugg = iSugg < 0 ? (n === 'dx' ? 0 : sugg.length - 1) : (iSugg + (n === 'dx' ? 1 : -1) + sugg.length) % sugg.length
        else if (n === 'ok') { if (sugg && iSugg >= 0) completa(); else invia() }
        else if (n === 'indietro') { riga = ''; sugg = null; iSugg = -1 }
        return n === 'sx' || n === 'dx' || n === 'ok' || n === 'indietro'
      }
      const lista = tasti(), i = fissa(lista)
      if (n === 'sx' || n === 'dx') { if (lista.length) { cur = lista[(i + (n === 'dx' ? 1 : -1) + lista.length) % lista.length].k; scorri = 0; segui() } return true }
      if (n === 'ok') { const t = lista[i]; if (t?.b && !siVede(t.m, (r) => r.az?.includes(t.b))) segui(); else t?.fai(); return true }
      if (n === 'indietro') { os.togli(); return true }
      return false
    },
    carattere(ch) { if (ch.length === 1) { riga += ch; suggerisci() } },
    cancella() { riga = riga.slice(0, -1); suggerisci() },
    scrivendo: () => riga.length > 0,
    invio() { v.tasto('ok') },
    azione(cmd) { azione(cmd) },
  }
  vistaUnica = v
  return v
}

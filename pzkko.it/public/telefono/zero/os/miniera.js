import { Lcd, W, H, D, C, colore, sfondo } from './lcd.js'
import * as icone from './icone.js'
import { leggi as impostazioni } from './impostazioni.js'
import * as M from '../../../messaggi/miniera.js'
import * as P from '../../../messaggi/miniera-disegni.js'
import { fmt, fmtCorto } from '../../../giochi/pzk.js'
import { statsTesto, perOra, montatoDi } from '../../programmi/miniera.js'
import { txt, corto, destra, centro, elenco, muovi, pagine, striscia, impagina, scorrevole, bottoni } from './pezzi.js'

function aColori(t, mezzo = false) {
  const w = Math.floor(t.w / (mezzo ? 2 : 1)), h = Math.floor(t.h / (mezzo ? 2 : 1)), pw = w * D, ph = h * D, px = new Uint8Array(pw * ph)
  for (let Y = 0; Y < ph; Y++) for (let X = 0; X < pw; X++) {
    const c = t.pixel[Math.floor((Y * t.h) / ph) * t.w + Math.floor((X * t.w) / pw)]
    if (c >= 0) px[Y * pw + X] = colore((c >> 16) & 255, (c >> 8) & 255, c & 255)
  }
  return { w, h, d: D, px }
}
const cache = new Map()
const scena = (montati, mezzo) => { const k = `s:${mezzo}:${JSON.stringify(montati)}`; if (!cache.has(k)) cache.set(k, aColori(P.componi(montati), mezzo)); return cache.get(k) }
const disegno = (id, mezzo) => { const k = `p:${mezzo}:${id}`; if (!cache.has(k)) cache.set(k, aColori(P.componiPezzo(id), mezzo)); return cache.get(k) }
const nomeCat = (id) => M.CATEGORIE.find((k) => k.id === id)?.nome ?? id
const gradi = (c) => `${Math.round(c.temperatura ?? 0)} °C`

const TONI = { chiaro: { verde: colore(0, 102, 0), rosso: colore(153, 0, 0) }, scuro: { verde: colore(102, 255, 102), rosso: colore(255, 102, 102) } }
const toni = () => { const k = sfondo(impostazioni().sfondo).inchiostro; return TONI[0.299 * k[0] + 0.587 * k[1] + 0.114 * k[2] > 128 ? 'scuro' : 'chiaro'] }
function cartello(l, x, y) { l.riempi(x - 1, y - 1, 7, 9, C.nero); l.testo(x, y, '⚠', { col: C.giallo }) }
function misto(l, x, y, parti, n, o = {}) {
  const tutto = [...corto(parti.map((p) => p[0]).join(''), n)]
  let i = 0
  for (const [s, col] of parti) { const k = [...txt(s)].length, pezzo = tutto.slice(i, i + k).join(''); if (pezzo) l.testo(x + i * 6, y, pezzo, { ...o, col }); i += k }
}

function grande(os, montati = null, titolo = 'la tua postazione') {
  return {
    nome: 'miniera-grande', app: 'miniera', senzaBarra: true,
    disegna(l) {
      const b = scena(montati ?? M.stato().montati, false)
      l.bitmap(b, Math.round(W / 2 - b.w / 2), Math.round(H / 2 - b.h / 2))
      const fascia = (y, s) => { const w = Lcd.larghezza(s), x = Math.round(W / 2 - w / 2); l.riempi(x - 2, y - 1, w + 4, 9, 0); l.testo(x, y, s) }
      fascia(2, corto(titolo, 36))
      fascia(H - 9, 'OK o INDIETRO torna')
      os.zona(0, 0, W, H, () => os.togli())
    },
    tasto(k) { if (k === 'indietro' || k === 'ok' || k === 'su') { os.togli(); return true } return true },
  }
}

function schedaPezzo(os, id) {
  const p = M.pezzo(id)
  let scelto = 'compra', giu = 0, esito = null, attesa = null
  const dì = (ok, testo, dettagli = '') => {
    const s = txt(dettagli ? `${testo} · ${dettagli}` : testo)
    esito = { ok, testo: s, fino: Date.now() + 5000 }; if (!ok) os.suoni.bip('pagerGiu'); os.ridisegna()
    if ([...s].length > 35 && os.corrente() === v) os.dialogo({ titolo: ok ? txt(testo) : 'non si può', testo: txt(ok ? dettagli : testo), tasti: ['ok'] })
  }
  const banca = async (testo, f) => { attesa = testo; os.ridisegna(); try { return await f() } finally { attesa = null; os.ridisegna() } }
  const tasti = () => {
    const st = M.stato(), m = montatoDi(st.montati, p.cat), ho = st.posseduti?.[p.id] ?? 0, montato = m?.id === p.id
    const ci = montato ? { ok: true } : M.compatibile(p.cat, p.id, 1), multipla = M.CATEGORIE.find((k) => k.id === p.cat)?.multipla
    const altri = montato && multipla && ho > m.n, piu = altri && M.compatibile(p.cat, p.id, m.n + 1).ok
    const t = [{ eti: `compra ${fmt(p.prezzo)}`, fai: 'compra', k: 'compra' }]
    if (montato ? piu : ho && ci.ok) t.push({ eti: montato ? 'monta +1' : 'monta', fai: 'monta' })
    else if (altri) t.push({ eti: 'monta +1', fai: 'nonci' })
    else if (!montato && ho && !ci.ok) t.push({ eti: 'monta', fai: 'nonci' })
    if (montato) t.push({ eti: 'smonta', fai: 'smonta' })
    if (ho > (montato ? m.n : 0)) t.push({ eti: 'vendi', fai: 'vendi' })
    return t.map((x) => ({ ...x, k: x.k ?? x.eti }))
  }
  const indice = (T) => Math.max(0, T.findIndex((x) => x.k === scelto))
  const VIS = 4
  const leggibile = () => {
    const montato = montatoDi(M.stato().montati, p.cat)?.id === p.id, ci = montato ? { ok: true } : M.compatibile(p.cat, p.id, 1)
    return impagina([...(ci.ok ? [] : [{ testo: `non va: ${ci.errore}` }]), ...(p.descr ? [{ testo: p.descr }] : []), { testo: statsTesto(p) }])
  }
  let occupato = false
  async function premi(t) {
    if (!t || occupato) return
    occupato = true
    try { await fai(t) } finally { occupato = false }
  }
  async function fai(t) {
    const avvisi = (r) => (r.avvisi?.length ? `${r.avvisi.join('. ')}.` : '')
    if (t.fai === 'compra') {
      const ho = M.stato().posseduti?.[p.id] ?? 0, dove = { gpu: ['case', 'slotGpu'], ventole: ['case', 'slotVentole'], schermo: ['tavolo', 'posti'] }[p.cat]
      const tieni = dove ? Math.max(...M.catalogo(dove[0]).map((x) => x.stats[dove[1]] ?? 1)) : 1
      if (ho >= tieni) return dì(false, tieni === 1 ? 'ce l’hai già: di due non te ne fai niente' : `ne hai già ${fmt(ho)}: più di ${fmt(tieni)} non ne monti`)
      const ci = M.compatibile(p.cat, p.id, ho + 1)
      const s = await os.dialogo({ titolo: 'compri?', testo: `${p.nome} per ${fmt(p.prezzo)} $pzk.${ci.ok ? '' : ` Occhio: adesso non lo monti, ${ci.errore}.`}`, tasti: ['no', 'sì'] })
      if (s !== 'sì' || os.corrente() !== v) return
      const r = await banca('compro', () => M.compra(p.id)); if (os.corrente() !== v) return; if (!r.ok) return dì(false, r.errore ?? 'non si può'); os.suoni.sigla('miniera'); return dì(true, 'comprato', avvisi(r))
    }
    if (t.fai === 'monta') { const m = montatoDi(M.stato().montati, p.cat), r = await banca('monto', () => (m?.id === p.id ? M.monta(p.cat, p.id, m.n + 1) : M.monta(p.cat, p.id))); if (os.corrente() !== v) return; if (!r.ok) return dì(false, r.errore ?? 'non si può'); const n = montatoDi(M.stato().montati, p.cat)?.n ?? 1; return dì(true, `montato${n > 1 ? ` ×${n}` : ''}`, avvisi(r)) }
    if (t.fai === 'nonci') {
      const m = montatoDi(M.stato().montati, p.cat), montato = m?.id === p.id
      const ci = M.compatibile(p.cat, p.id, montato ? m.n + 1 : 1), q = M.perMontare(p.cat, p.id, montato ? m.n + 1 : 1), y = q && M.pezzo(q.id)
      if (ci.ok) return
      const dopo = y ? (q.ho ? ` Hai già ${y.nome}: monta prima quello.` : ` Ci sta con ${y.nome} (${fmt(y.prezzo)} $pzk).`) : ''
      const s = await os.dialogo({ titolo: 'non ci sta', testo: `${ci.errore}.${dopo}`, tasti: y ? ['no', `vai a ${nomeCat(q.cat)}`] : ['ok'] })
      if (y && s === `vai a ${nomeCat(q.cat)}` && os.corrente() === v) os.spingi(schedaPezzo(os, q.id))
      return
    }
    if (t.fai === 'smonta') { const r = await banca('smonto', () => M.smonta(p.cat)); if (os.corrente() !== v) return; return r.ok ? dì(true, 'smontato', avvisi(r)) : dì(false, r.errore ?? 'non si può') }
    if (t.fai === 'vendi') {
      const s = await os.dialogo({ titolo: 'vendi?', testo: `${p.nome}: te lo ripagano meno di quanto costa.`, tasti: ['no', 'vendi'] })
      if (s !== 'vendi' || os.corrente() !== v) return
      const r = await banca('vendo', () => M.vendi(p.id)); if (os.corrente() !== v) return; return r.ok ? dì(true, `venduto: +${fmt(r.reso ?? 0)} $pzk`) : dì(false, r.errore ?? 'non si può')
    }
  }
  const v = {
    nome: 'miniera-pezzo', app: 'miniera',
    entra() { v.via = [M.ascolta?.(() => os.ridisegna())] },
    esci() { v.via?.forEach((f) => f?.()) },
    tic() { if (attesa) os.ridisegna(); else if (esito && Date.now() >= esito.fino) { esito = null; os.ridisegna() } },
    disegna(l, t) {
      const st = M.stato(), m = montatoDi(st.montati, p.cat), ho = st.posseduti?.[p.id] ?? 0, montato = m?.id === p.id
      const b = disegno(p.id, false)
      l.bitmap(b, 8 + Math.round((38 - b.w) / 2), 13); l.riquadro(6, 12, 41, 41)
      l.testo(52, 14, corto(p.nome, 32))
      l.testo(52, 23, corto(`${nomeCat(p.cat)} · livello ${p.livello ?? 1}`, 32))
      misto(l, 52, 32, [[`${fmt(p.prezzo)} $pzk${ho ? ` · ne hai ${ho}` : ''}${montato ? ' · ' : ''}`, 1], [montato ? `montat${m.n > 1 ? `i ${m.n}` : 'o'}` : '', toni().verde]], 32)
      l.testo(52, 41, corto(statsTesto(p), 32))
      const righe = leggibile()
      scorrevole(l, righe, { y0: 57, vis: VIS, giu })
      const T = tasti()
      bottoni(l, os.zona, { etichette: T.map((x) => x.eti), sel: indice(T), y: 99, premi: (i) => { scelto = T[i].k; premi(T[i]) } })
      if (!striscia(l, { esito, attesa }, t)) centro(l, H - 9, `${T.length > 1 ? '←→ sceglie · ' : ''}OK preme${righe.length > VIS ? ' · ↑↓ legge' : ''}`)
    },
    tasto(k) {
      const T = tasti(), fondo = Math.max(0, leggibile().length - VIS), i = indice(T)
      if (k === 'sx') scelto = T[(i - 1 + T.length) % T.length].k
      else if (k === 'dx') scelto = T[(i + 1) % T.length].k
      else if (k === 'su') giu = Math.max(0, Math.min(giu, fondo) - 1)
      else if (k === 'giu') giu = Math.min(fondo, giu + 1)
      else if (k === 'ok') premi(T[i])
      else if (k === 'indietro') os.togli()
      else return false
      return true
    },
  }
  return v
}

function categoria(os, cat) {
  const st = { sel: 0, da: 0 }
  const voci = () => M.catalogo(cat)
  return {
    nome: 'miniera-categoria', app: 'miniera',
    entra() { this.via = [M.ascolta?.(() => os.ridisegna())] },
    esci() { this.via?.forEach((f) => f?.()) },
    disegna(l) {
      const k = M.CATEGORIE.find((x) => x.id === cat), m = montatoDi(M.stato().montati, cat)
      l.bitmap(icone.bitmap('app-miniera', 16), 8, 14); l.testo(28, 18, corto(`${nomeCat(cat)}${k?.obbligatoria ? '' : ' · facoltativo'}${k?.multipla ? ' · più d’uno' : ''}`, 36)); l.orizz(6, 31, W - 12)
      elenco(l, os.zona, {
        voci: voci(), stato: st, y0: 33, alta: 84, passo: 21,
        clic: (p) => os.spingi(schedaPezzo(os, p.id)),
        riga(l, p, x0, y, w, on) {
          const o = { inv: on }, ho = M.stato().posseduti?.[p.id] ?? 0, montato = m?.id === p.id
          const b = disegno(p.id, true)
          l.bitmap(b, x0 - 2, y + 1, o)
          const s = montato ? `montat${m.n > 1 ? `i ${m.n}` : 'o'}` : ho ? `ne hai ${ho}` : fmt(p.prezzo), avv = !montato && ho && !M.compatibile(cat, p.id, 1).ok
          const ws = Lcd.larghezza(s) + (avv ? 9 : 0)
          destra(l, x0 + w, y + 2, s, { ...o, col: montato ? toni().verde : 1 })
          if (avv) cartello(l, x0 + w - ws, y + 2)
          l.testo(x0 + 22, y + 2, corto(p.nome, Math.floor((w - 22 - ws - 6) / 6)), o)
          l.testo(x0 + 22, y + 11, corto(statsTesto(p), Math.floor((w - 22) / 6)), o)
        },
      })
      centro(l, H - 9, 'OK la scheda · ↑↓ sceglie')
    },
    tasto(k) { if (muovi(st, voci().length, k)) return true; if (k === 'ok') { const p = voci()[st.sel]; if (p) os.spingi(schedaPezzo(os, p.id)); return true } if (k === 'indietro') { os.togli(); return true } return false },
  }
}

function schedaPronto(os, id) {
  let esito = null
  const dì = (ok, testo) => {
    const s = txt(testo)
    esito = { ok, testo: s, fino: Date.now() + 5000 }; if (!ok) os.suoni.bip('pagerGiu'); os.ridisegna()
    if ([...s].length > 35 && os.corrente() === v) os.dialogo({ titolo: ok ? 'fatto' : 'non si può', testo: s, tasti: ['ok'] })
  }
  const pc = () => M.PRONTI.find((x) => x.id === id)
  const cambia = (p) => { const m = M.stato().montati; return M.CATEGORIE.filter((k) => JSON.stringify(montatoDi(m, k.id)) !== JSON.stringify(montatoDi(p.pezzi ?? {}, k.id))) }
  let occupato = false
  async function compra() {
    if (occupato) return
    const p = pc()
    if (!p.prezzo && !cambia(p).length) return dì(true, 'è già la tua postazione')
    const via = cambia(p).some((k) => montatoDi(M.stato().montati, k.id)) ? ' Quello che hai montato adesso si smonta (resta tuo).' : ''
    const s = await os.dialogo({ titolo: p.prezzo ? 'compri?' : 'monti?', testo: (p.prezzo ? `${p.nome}: compri i pezzi che non hai (${fmt(p.prezzo)} $pzk) e si monta tutto.` : `${p.nome}: hai già tutto, si monta.`) + via, tasti: ['no', 'sì'] })
    if (s !== 'sì' || os.corrente() !== v) return
    occupato = true; os.ridisegna()
    const r = await M.compraPronto(p.id).finally(() => { occupato = false; os.ridisegna() })
    if (os.corrente() !== v) return
    if (!r.ok) return dì(false, r.errore ?? 'non si può')
    os.suoni.sigla('miniera')
    dì(true, `${p.nome}: montato`)
  }
  const v = {
    nome: 'miniera-pronto', app: 'miniera',
    entra() { v.via = [M.ascolta?.(() => os.ridisegna())] },
    esci() { v.via?.forEach((f) => f?.()) },
    tic() { if (occupato) os.ridisegna(); else if (esito && Date.now() >= esito.fino) { esito = null; os.ridisegna() } },
    disegna(l, t) {
      const p = pc(), c = M.calcola(p.pezzi ?? {}), b = scena(p.pezzi ?? {}, true)
      l.bitmap(b, 8, 14); l.riquadro(7, 13, b.w + 2, b.h + 2)
      const x0 = 8 + b.w + 8, n = Math.floor((245 - x0) / 6)
      Lcd.acapo(txt(p.nome), n).slice(0, 2).forEach((r, i) => l.testo(x0, 15 + i * 9, r))
      const T = toni()
      l.testo(x0, 35, corto(c.completa ? perOra(c.perOra) : 'non completa', n), { col: c.completa ? 1 : T.rosso })
      l.testo(x0, 44, corto(p.prezzo ? `${fmt(p.prezzo)} $pzk` : 'ce l’hai già tutto', n), { col: p.prezzo ? 1 : T.verde })
      if (p.prezzo < p.listino) { const s = fmt(p.listino); l.testo(x0, 53, s); l.orizz(x0 - 1, 56, Lcd.larghezza(s) + 2, T.rosso) }
      const dr = Lcd.acapo(txt(p.descr ?? ''), 39)
      ;[dr[0] ?? '', dr.length > 2 ? corto(dr.slice(1).join(' '), 39) : dr[1] ?? ''].forEach((r, i) => l.testo(10, 80 + i * 9, r))
      bottoni(l, os.zona, { etichette: [p.prezzo ? 'compra e monta' : 'monta'], sel: 0, y: 99, premi: () => compra() })
      if (!striscia(l, { esito, attesa: occupato ? 'monto il PC' : null }, t)) centro(l, H - 9, 'OK preme · ↓ la guardi grande')
    },
    tasto(k) { if (k === 'ok') compra(); else if (k === 'indietro') os.togli(); else if (k === 'giu') { if (!occupato) os.spingi(grande(os, pc().pezzi ?? {}, pc().nome)) } else return false; return true },
  }
  return v
}

let ultima = 0
export function vista(os) {
  const stP = { sel: 0, da: 0 }, stR = { sel: 0, da: 0 }
  const incassa = async (x) => {
    const c = M.calcola(), mat = M.maturati()
    if (!c.completa && mat < 0.5) return x.dì(false, c.manca.length ? `mancano: ${c.manca.map(nomeCat).join(', ')}` : c.avvisi?.[0] ?? 'i pezzi non si incastrano')
    if (mat < 0.5) return x.dì(false, 'non c’è ancora niente da incassare')
    const r = await x.aspetta('incasso', () => M.incassa())
    if (!r || !x.qui()) return
    if (!r.ok) return x.dì(false, r.errore ?? 'non si può')
    os.suoni.sigla('moneta')
    x.dì(true, `incassati +${fmt(r.n)} $pzk`)
  }
  const pPostazione = {
    nome: 'la postazione', icona: 'app-miniera',
    aiuto: () => (M.calcola().completa || M.maturati() >= 0.5 ? 'OK incassa · ↓ la guardi · ←→ pagine' : '↓ la guardi · ←→ pagine'),
    ok: incassa,
    tic: (t) => t % 10 === 0 && M.calcola().completa,
    disegna(l, x) {
      const c = M.calcola(), mat = M.maturati(), cap = c.perOra * c.capienzaOre, k = c.completa && cap > 0 ? Math.min(1, mat / cap) : 0
      const b = scena(M.stato().montati, true)
      l.bitmap(b, 8, 34); l.riquadro(7, 33, b.w + 2, b.h + 2)
      x.zona(7, 33, b.w + 2, b.h + 2, () => os.spingi(grande(os)))
      const x0 = 8 + b.w + 8, n = Math.floor((245 - x0) / 6), T = toni()
      if (c.completa) {
        const piena = k >= 1, scotta = (c.temperatura ?? 0) > M.SOGLIA, resa = Math.round((c.efficienza ?? 0) * 100)
        l.testo(x0, 34, 'maturati')
        l.testo(x0, 43, corto(`${fmt(Math.floor(mat * 10) / 10)} $pzk`, n), { col: T.verde })
        l.riquadro(x0, 53, 245 - x0, 5); l.riempi(x0 + 1, 54, Math.round((243 - x0) * k), 3, piena ? T.rosso : T.verde)
        l.testo(x0, 61, corto(piena ? 'memoria piena!' : `memoria ${fmt(c.capienzaOre)} ore`, n), { col: piena ? T.rosso : 1 })
        l.testo(x0, 72, corto(perOra(c.perOra), n))
        misto(l, x0, 81, [[gradi(c), scotta ? T.rosso : 1], [` · hash ${fmtCorto(c.hash ?? 0)}`, 1]], n)
        misto(l, x0, 90, [[`resa ${resa} %`, resa < 100 ? T.rosso : 1], [` · × ${(Math.round((c.moltiplicatore ?? 1) * 100) / 100).toLocaleString('it-IT')}`, 1]], n)
      } else {
        const manca = c.manca.length > 0, R = Lcd.acapo(txt(manca ? c.manca.map(nomeCat).join(', ') : c.avvisi?.[0] ?? 'i pezzi non si incastrano'), n)
        l.testo(x0, 34, manca ? 'spenta: mancano' : 'spenta, perché:', { col: T.rosso })
        const resto = mat >= 0.5, max = resto ? 3 : 5
        ;[...R.slice(0, max - 1), ...(R.length > max ? [corto(R.slice(max - 1).join(' '), n)] : R.slice(max - 1, max))].forEach((r, i) => l.testo(x0, 44 + i * 9, r))
        if (resto) { l.testo(x0, 75, 'da incassare'); l.testo(x0, 84, corto(`${fmt(Math.floor(mat * 10) / 10)} $pzk`, n), { col: T.verde }) }
      }
      const avviso = c.completa || c.manca.length ? c.avvisi?.[0] : c.avvisi?.[1]
      if (avviso) { cartello(l, 10, 104); l.testo(19, 104, corto(avviso, 37)) }
    },
    tasto(k) { if (k === 'giu') { os.spingi(grande(os)); return true } return false },
  }
  const pPezzi = {
    nome: 'i pezzi', icona: 'impostazioni',
    aiuto: 'OK il negozio del pezzo · ↑↓ · ←→',
    ok: () => os.spingi(categoria(os, M.CATEGORIE[stP.sel].id)),
    disegna(l, x) {
      const mont = M.stato().montati
      elenco(l, x.zona, {
        voci: M.CATEGORIE, stato: stP, y0: 33, alta: 84, passo: 21,
        clic: (k) => os.spingi(categoria(os, k.id)),
        riga(l, k, x0, y, w, on) {
          const o = { inv: on }, m = montatoDi(mont, k.id), p = m && M.pezzo(m.id)
          if (p) l.bitmap(disegno(p.id, true), x0 - 2, y + 1, o); else l.riquadro(x0, y + 3, 15, 15, on ? 0 : 1)
          const s = m && m.n > 1 ? `×${m.n}` : ''
          if (s) destra(l, x0 + w, y + 2, s, o)
          l.testo(x0 + 22, y + 2, corto(`${k.nome}${k.obbligatoria ? '' : ' · facoltativo'}`, Math.floor((w - 22 - Lcd.larghezza(s) - 6) / 6)), o)
          l.testo(x0 + 22, y + 11, corto(p ? p.nome : k.obbligatoria ? 'manca!' : 'niente', Math.floor((w - 22) / 6)), { ...o, col: !p && k.obbligatoria ? toni().rosso : 1 })
        },
      })
    },
    tasto(k) { return muovi(stP, M.CATEGORIE.length, k) },
  }
  const pPronti = {
    nome: 'i pc pronti', icona: 'app-compilatore',
    aiuto: 'OK la scheda · ↑↓ · ←→ pagine',
    ok: () => os.spingi(schedaPronto(os, M.PRONTI[stR.sel].id)),
    disegna(l, x) {
      elenco(l, x.zona, {
        voci: M.PRONTI, stato: stR, y0: 33, alta: 84, passo: 21,
        clic: (p) => os.spingi(schedaPronto(os, p.id)),
        riga(l, p, x0, y, w, on) {
          const o = { inv: on }, c = M.calcola(p.pezzi ?? {})
          const s = p.prezzo ? fmt(p.prezzo) : 'ce l’hai'
          destra(l, x0 + w, y + 2, s, { ...o, col: p.prezzo ? 1 : toni().verde })
          l.testo(x0, y + 2, corto(p.nome, Math.floor((w - Lcd.larghezza(s) - 6) / 6)), o)
          l.testo(x0, y + 11, corto(c.completa ? perOra(c.perOra) : '', Math.floor(w / 6)), o)
        },
      })
    },
    tasto(k) { return muovi(stR, M.PRONTI.length, k) },
  }
  return pagine(os, {
    nome: 'miniera', app: 'miniera', iniziale: ultima,
    pagine: [pPostazione, pPezzi, pPronti],
    ascolta: [(f) => M.ascolta?.(f)],
    esci: (x) => { ultima = x.pag },
  })
}

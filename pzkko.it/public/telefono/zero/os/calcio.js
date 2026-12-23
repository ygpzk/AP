import { Lcd, W, H, C, colore, esa } from './lcd.js'
import * as pzk from '../../../giochi/pzk.js'
import { PUNTATE, PER_PUNTATA, fase, aperte as giocateAperte, adesso, partita, minuto, punteggioA, scriviRisultato, CHIUDE } from '../../../giochi/virtual/partita.js'
import { Schermo, LARG, ALT } from '../../../giochi/virtual/schermo.js'
import * as SC from '../../../giochi/virtual/schedina.js'
import { txt, corto, destra, centro, elenco, muovi, pagine } from './pezzi.js'

const fmt = pzk.fmt, q = SC.fmtQuota
const METEO = { sereno: 'sereno', nuvole: 'nuvoloso', pioggia: 'pioggia', nebbia: 'nebbia', neve: 'neve', vento: 'vento forte' }

const tinte = new Map()
const rgba = (col) => {
  const s = String(col).trim()
  let t = tinte.get(s)
  if (t) return t
  let r = 0, g = 0, b = 0, a = 1, m
  if ((m = /^#([0-9a-f]{3})$/i.exec(s))) [r, g, b] = [...m[1]].map((c) => parseInt(c + c, 16))
  else if ((m = /^#([0-9a-f]{6})$/i.exec(s))) [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16))
  else if ((m = /^rgba?\(([^)]+)\)$/i.exec(s))) { const v = m[1].split(',').map((x) => parseFloat(x)); [r, g, b] = v; a = v[3] ?? 1 }
  if (tinte.size > 4000) tinte.clear()
  tinte.set(s, (t = [r, g, b, a]))
  return t
}
const nulla = () => {}
const tela = (chi) => {
  let stile = null
  return {
    save: nulla, restore: nulla, set fillStyle(v) { stile = v }, set imageSmoothingEnabled(_) {},
    createRadialGradient: (xa, ya, r0, x, y, r1) => ({ x, y, r0, r1, fermate: [], addColorStop(o, c) { this.fermate.push([o, rgba(c)]) } }),
    fillRect: () => { if (stile?.fermate) chi().alone(stile) },
  }
}
class SchermoColori extends Schermo {
  constructor() {
    let io = null
    super({ getContext: () => tela(() => io) })
    io = this
    this.k = 1
    this.r = new Float32Array(LARG * ALT); this.g = new Float32Array(LARG * ALT); this.b = new Float32Array(LARG * ALT)
    this.indici = new Uint8Array(LARG * ALT)
  }
  px(x, y, col) { this.rett(x, y, 1, 1, col) }
  mescola(k, [r, g, b, a]) {
    if (a >= 1) { this.r[k] = r; this.g[k] = g; this.b[k] = b; return }
    this.r[k] += (r - this.r[k]) * a; this.g[k] += (g - this.g[k]) * a; this.b[k] += (b - this.b[k]) * a
  }
  rett(x, y, w, h, col) {
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(LARG, Math.round(x + w)), y1 = Math.min(ALT, Math.round(y + h))
    if (x1 <= x0 || y1 <= y0) return
    const c = rgba(col)
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.mescola(j * LARG + i, c)
  }
  alone({ x, y, r0, r1, fermate }) {
    if (!fermate.length) return
    for (let j = 0; j < ALT; j++) for (let i = 0; i < LARG; i++) {
      const u = Math.max(0, Math.min(1, (Math.hypot(i + 0.5 - x, j + 0.5 - y) - r0) / Math.max(1e-6, r1 - r0)))
      let n = 0
      while (n < fermate.length - 1 && fermate[n + 1][0] < u) n++
      const [oa, a] = fermate[n], [ob, b] = fermate[Math.min(n + 1, fermate.length - 1)], f = ob > oa ? Math.max(0, Math.min(1, (u - oa) / (ob - oa))) : 0
      this.mescola(j * LARG + i, a.map((v, z) => v + (b[z] - v) * f))
    }
  }
  tavolozza() {
    for (let k = 0; k < this.indici.length; k++) this.indici[k] = colore(this.r[k] | 0, this.g[k] | 0, this.b[k] | 0)
    return this.indici
  }
}
function disegnaSchermo(l, s, x0, y0, mezzo) {
  const k = mezzo ? 2 : 1
  l.bitmap({ w: LARG / k, h: ALT / k, d: k, px: s.tavolozza() }, x0, y0)
}

const disegnino = (w, h, fn) => {
  const px = new Uint8Array(w * 2 * h * 2)
  for (let j = 0; j < h * 2; j++) for (let i = 0; i < w * 2; i++) px[j * w * 2 + i] = fn(i, j, i + 0.5 - w, j + 0.5 - h)
  return { w, h, d: 2, px }
}
const FICHE = { 1: ['#eeeedd', '#3366cc'], 5: ['#cc0000', '#ffffff'], 25: ['#006633', '#ffffff'], 100: ['#222222', '#ffffff'], 500: ['#ffcc00', '#000000'] }
const fiche = new Map()
const ficheDi = (v) => {
  if (!fiche.has(v)) {
    const [fondo, segni] = (FICHE[v] ?? FICHE[1]).map(esa)
    fiche.set(v, disegnino(7, 7, (i, j, x, y) => {
      const r = Math.hypot(x, y), a = ((Math.atan2(y, x) / (Math.PI / 3)) % 1 + 1) % 1
      return r > 7 ? 0 : r > 6 ? 1 : (r > 4 && (a < 0.2 || a > 0.8)) || r < 1.8 ? segni : fondo
    }))
  }
  return fiche.get(v)
}
const SEGNI = {
  gol: disegnino(5, 5, (i, j, x, y) => { const r = Math.hypot(x, y); return r > 5 ? 0 : r > 4 ? 1 : r < 1.6 || (Math.abs(r - 3.2) < 0.6 && (i + 2 * j) % 5 === 0) ? C.nero : C.bianco }),
  giallo: disegnino(3, 5, (i, j) => (i === 0 || j === 0 || i === 5 || j === 9 ? 1 : C.giallo)),
  rosso: disegnino(3, 5, (i, j) => (i === 0 || j === 0 || i === 5 || j === 9 ? 1 : C.rosso)),
}
const BOLLINO = { vinta: [C.verde, C.nero], persa: [esa('#cc0000'), C.bianco] }

function campionato(os, avvisa) {
  const suona = (nome) => os.suoni.sigla(nome)
  const c = { corrente: fase(), P: null, voce: '', schermo: new SchermoColori(), ultimoT: performance.now(), evento: null, campo: false, segno: null, suona }
  c.P = partita(c.corrente.indice)
  c.cambiata = (f) => f.indice !== c.corrente.indice || f.fase !== c.corrente.fase || giocateAperte(f) !== giocateAperte(c.corrente)
  c.aggiorna = () => {
    const prima = c.corrente
    c.corrente = fase()
    if (prima.indice !== c.corrente.indice) {
      SC.fine(prima.indice).then((r) => { if (!r || os.corrente()?.app !== 'virtual') return; avvisa(r.torna > 0, r.torna > 0 ? `${r.casa}–${r.ospite} ${r.risultato}: +${fmt(r.torna)} $pzk` : `${r.casa}–${r.ospite} ${r.risultato}: niente, stavolta`); if (r.torna > 0) suona('virtual-vinta'); SC.viste() })
      c.P = partita(c.corrente.indice); c.voce = ''
    } else if (prima.fase !== c.corrente.fase && c.corrente.fase === 'partita') { suona('virtual-fischio'); c.voce = '' }
    if (prima.indice !== c.corrente.indice || prima.fase !== c.corrente.fase) SC.palinsesto()
  }
  c.t = () => (c.corrente.fase === 'partita' ? (c.P.cronaca ? (adesso() - c.P.inizio) / 1000 : 0) : -(c.corrente.manca / 1000))
  c.fotogramma = () => {
    const f = fase()
    if (c.cambiata(f)) c.aggiorna(); else c.corrente = f
    c.P = c.corrente.fase === 'partita' ? SC.cronaca(c.corrente.indice) : partita(c.corrente.indice)
    const now = performance.now(), P = c.P, t = c.t()
    c.campo = c.corrente.fase === 'partita' && !!P.cronaca
    c.schermo.disegna(P, { fase: c.campo ? 'partita' : 'scommesse', t, ridotto: false, dt: Math.min(0.5, (now - c.ultimoT) / 1000) })
    c.ultimoT = now
    const e = c.schermo.evento
    if (e !== c.evento) {
      c.evento = e
      if (e && c.corrente.fase === 'partita') {
        if (e.tipo === 'gol') { suona('virtual-gol'); c.voce = `GOL! ${e.chi.nome} (${P[e.squadra].sigla}) al ${e.minuto}` }
        else if (e.tipo === 'tiro' && e.esito === 'palo') { suona('virtual-palo'); c.voce = `palo di ${P[e.squadra].sigla} al ${e.minuto}!` }
        else if (e.tipo === 'rigore') c.voce = `rigore per ${P[e.squadra].sigla}: ${e.esito}`
        else if (e.tipo === 'rosso') c.voce = `espulso ${e.chi.nome} (${P[e.squadra].sigla})`
        else if (e.tipo === 'giallo') c.voce = `ammonito ${e.chi.nome} (${P[e.squadra].sigla})`
        else if (e.tipo === 'infortunio') c.voce = `${e.chi.nome} esce, entra ${e.entra.nome}`
        else if (e.tipo === 'sospesa') c.voce = `sospesa: ${e.causa}. ${scriviRisultato(P.risultato)}`
        else if (e.tipo === 'intervallo') { suona('virtual-fischio'); c.voce = 'intervallo' }
        else if (e.tipo === 'fine') { suona('virtual-fischio'); c.voce = `finale: ${scriviRisultato(P.risultato)}` }
        if (['gol', 'giallo', 'rosso'].includes(e.tipo)) c.segno = { voce: c.voce, tipo: e.tipo }
      }
    }
  }
  c.tabellone = () => {
    const P = c.P, t = c.t()
    if (c.corrente.fase === 'partita' && !P.cronaca) return { punti: '0-0', sotto: pzk.serverOnline() === false ? 'la banca non risponde' : c.corrente.t > 3 ? 'aspetto la banca' : 'si comincia' }
    if (c.corrente.fase === 'partita') {
      const pt = punteggioA(P, Math.max(0, t)), sosp = P.eventi.find((e) => e.tipo === 'sospesa' && e.t <= t)
      const mn = sosp ? 'sospesa' : minuto(t).scritta
      return { punti: sosp ? `${P.risultato.casa}-${P.risultato.ospite}` : `${pt.casa}-${pt.ospite}`, sotto: mn === 'INT' ? 'intervallo' : mn === 'FINE' ? 'finale' : `${mn} · ${Math.ceil(c.corrente.manca / 1000)}s` }
    }
    const s = Math.ceil(Math.max(0, c.corrente.manca - CHIUDE) / 1000)
    return { punti: 'vs', sotto: giocateAperte(c.corrente) ? `si chiude tra ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `chiuse · fischio tra ${Math.ceil(c.corrente.manca / 1000)}s` }
  }
  return c
}

function grande(os, c) {
  return {
    nome: 'virtual-grande', app: 'virtual', senzaBarra: true,
    tic() { c.fotogramma(); os.ridisegna() },
    disegna(l) { disegnaSchermo(l, c.schermo, Math.round(W / 2 - LARG / 2), Math.round(H / 2 - ALT / 2), false); os.zona(0, 0, W, H, () => os.togli()) },
    tasto(k) { if (k === 'indietro' || k === 'ok' || k === 'su') os.togli(); return true },
  }
}

let ultima = 0
export function vista(os) {
  let x0 = null, rinviato = null
  const avvisa = (ok, testo) => { if (x0 && os.corrente() !== v) rinviato = [ok, testo]; else x0?.dì(ok, testo) }
  const c = campionato(os, avvisa)
  SC.avvia()
  const stQ = { sel: 0, da: 0 }, stS = { sel: 0, da: 0 }
  const aperte = () => giocateAperte(c.corrente)
  const turno = (t) => { if (t % 5) return false; if (c.cambiata(fase())) { c.aggiorna(); return true } return false }
  const scadute = () => SC.riscuoti().then((pagate) => {
    if (os.corrente() !== v) return
    const vinte = SC.daVedere()
    if (vinte.length) { avvisa(true, `${vinte.length > 1 ? `${vinte.length} giocate vinte` : 'una giocata vinta'}: +${fmt(vinte.reduce((a, b) => a + SC.vincitaDi(b), 0))} $pzk`); c.suona('virtual-vinta') }
    else if (pagate.length) avvisa(false, `${pagate.length > 1 ? `${pagate.length} partite finite` : 'la partita è finita'}: niente, stavolta`)
    SC.viste()
  })
  const dì = (x, ok, testo) => {
    x.dì(ok, testo)
    if ([...txt(testo)].length > 35 && x.qui()) os.dialogo({ titolo: ok ? 'virtual' : 'non si può', testo: txt(testo), icona: 'app-virtual', tasti: ['ok'] })
  }
  const mie = (id) => SC.diPartita(c.corrente.indice).filter((b) => b.id === id && !b.pagata).reduce((a, b) => a + b.puntata, 0)
  async function punta(id, x) {
    c.fotogramma()
    if (!aperte()) return x.dì(false, c.corrente.fase === 'scommesse' ? 'giocate chiuse: sulla prossima' : 'in corso: si punta sulla prossima')
    const v = SC.S.fiche, r = await x.aspetta('la banca…', () => SC.punta(c.P, id, v))
    if (!r || !x.qui()) return
    if (r.ricaricato) return x.dì(true, pzk.proprietario() === 's' ? `altri ${fmt(pzk.INIZIALE)} $pzk finti: punta` : 'arriva il sussidio: punta')
    if (!r.ok) return dì(x, false, r.motivo === 'secco' ? pzk.perche() || 'hai finito i $pzk' : r.motivo === 'chiuse' ? 'giocate chiuse: sulla prossima' : r.motivo === 'banca' ? r.errore : pzk.nonBasta())
    c.suona('virtual-fiche')
    c.voce = `${PER_PUNTATA.get(id).nome} a ${q(r.quota)}: se va, ${fmt(Math.round(r.puntata * r.quota * 2) / 2)} $pzk`
    x.dì(true, `${fmt(v)} su ${PER_PUNTATA.get(id).nome} a ${q(r.quota)}`)
  }
  async function togli(x) {
    if (!aperte()) return x.dì(false, c.corrente.fase === 'scommesse' ? 'le giocate sono chiuse' : 'la partita è in corso')
    const t = await x.aspetta('la banca…', () => SC.togli(c.corrente.indice))
    if (!t || !x.qui()) return
    dì(x, t.ok, t.ok ? `tolta la fiche da ${fmt(t.v)}` : t.errore)
  }
  const pPartita = {
    nome: 'la partita', icona: 'app-virtual',
    aiuto: '↓ la guardi grande · ←→ pagine',
    tic: (t) => { c.fotogramma(); return true },
    disegna(l, x) {
      const P = c.P, tb = c.tabellone()
      disegnaSchermo(l, c.schermo, 8, 34, true, c.campo); l.riquadro(7, 33, LARG / 2 + 2, ALT / 2 + 2)
      x.zona(7, 33, LARG / 2 + 2, ALT / 2 + 2, () => os.spingi(grande(os, c)))
      const xd = 8 + LARG / 2 + 8, n = Math.floor((245 - xd) / 6)
      l.testo(xd, 34, corto(`${P.casa.sigla} - ${P.ospite.sigla}`, n))
      l.testo(xd, 45, tb.punti, { scala: 2 })
      l.testo(xd, 62, corto(tb.sotto, n))
      l.testo(xd, 72, corto(`${P.casa.citta}: ${METEO[P.meteo.tipo] ?? ''}, ${P.meteo.temp}°`, n))
      const vv = Lcd.acapo(txt(c.voce || `${P.casa.nome} contro ${P.ospite.nome}`), n)
      ;[vv[0], vv.length > 2 ? corto(vv.slice(1).join(' '), n) : vv[1]].forEach((r, i) => r && l.testo(xd, 84 + i * 9, r))
      const sg = c.segno?.voce === c.voce ? SEGNI[c.segno.tipo] : null
      if (sg) l.bitmap(sg, xd - sg.w - 1, 85)
      l.testo(10, 104, corto(`forze ${P.forze.casa}-${P.forze.ospite} · 1 ${q(P.quote['1'])}  X ${q(P.quote.X)}  2 ${q(P.quote['2'])}`, 39))
    },
    tasto(k) { if (k === 'giu') { os.spingi(grande(os, c)); return true } return false },
  }
  const vociQuote = () => [{ fiche: true }, ...PUNTATE.map((p) => ({ p })), { togli: true }]
  const giraFiche = (d) => { const F = pzk.FICHES, i = Math.max(0, F.indexOf(SC.S.fiche)); SC.S.fiche = F[(i + d + F.length) % F.length]; os.ridisegna() }
  const pQuote = {
    nome: 'le quote', icona: 'pzk',
    aiuto: () => (stQ.sel === 0 ? '←→ o OK cambia la fiche · ↑↓' : !aperte() ? (c.corrente.fase === 'scommesse' ? 'giocate chiuse: sulla prossima' : 'in corso: si punta sulla prossima') : vociQuote()[stQ.sel]?.togli ? 'OK toglie l’ultima · ↑↓ · ←→ pagine' : 'OK punta · ↑↓ · ←→ pagine'),
    ok: (x) => {
      const v = vociQuote()[stQ.sel]
      if (v.fiche) return giraFiche(1)
      if (v.togli) return togli(x)
      punta(v.p.id, x)
    },
    disegna(l, x) {
      const sul = SC.sulTavolo(c.corrente.indice)
      l.testo(10, 34, corto(`hai ${pzk.fmtCorto(pzk.saldo())} $pzk${sul ? ` · sulla partita ${fmt(sul)}` : ''}`, 39))
      elenco(l, x.zona, {
        voci: vociQuote(), stato: stQ, y0: 44, alta: 72, passo: 12,
        clic: () => pQuote.ok(x),
        riga(l, v, xx, y, w, on) {
          const o = { inv: on }
          if (v.fiche) {
            const s = on ? `◀ ${fmt(SC.S.fiche)} ▶` : fmt(SC.S.fiche), ws = Lcd.larghezza(s)
            l.testo(xx, y + 2, 'la fiche', o); destra(l, xx + w, y + 2, s, o)
            l.bitmap(ficheDi(SC.S.fiche), xx + w - ws - 10, y + 2, o)
            if (on) { x.zona(xx + w - ws - 2, y, 10, 11, () => giraFiche(-1)); x.zona(xx + w - 8, y, 10, 11, () => giraFiche(1)) }
            return
          }
          if (v.togli) { l.testo(xx, y + 2, 'togli l’ultima fiche', o); return }
          const m = mie(v.p.id), qq = q(partita(c.corrente.indice).quote[v.p.id])
          destra(l, xx + w, y + 2, qq, o)
          l.testo(xx, y + 2, corto(`${v.p.nome}${m ? ` · ${fmt(m)} sopra` : ''}`, 17), o)
          l.testo(xx + 108, y + 2, corto(v.p.dice, Math.floor((w - 108 - Lcd.larghezza(qq) - 6) / 6)), o)
        },
      })
    },
    tic: turno,
    tasto(k) {
      if ((k === 'sx' || k === 'dx') && stQ.sel === 0) { giraFiche(k === 'sx' ? -1 : 1); return true }
      return muovi(stQ, vociQuote().length, k)
    },
  }
  const pSchedina = {
    nome: 'la schedina', icona: 'app-quiz',
    aiuto: () => (SC.S.schedina.length ? '↑↓ scorre · ←→ pagine' : '←→ pagine'),
    disegna(l, x) {
      const L = [...SC.S.schedina].reverse().slice(0, 30)
      if (!L.length) { centro(l, 60, 'la schedina è vuota:'); centro(l, 70, 'punta dalle quote'); return }
      elenco(l, x.zona, {
        voci: L, stato: stS, y0: 33, alta: 84, passo: 20,
        riga(l, b, xx, y, w, on) {
          const o = { inv: on }, pu = PER_PUNTATA.get(b.id), qui = b.indice === c.corrente.indice, v = SC.vincitaDi(b)
          const esito = b.pagata ? (b.esito === 'vinta' ? `+${fmt(v)}` : 'persa') : qui && c.corrente.fase === 'partita' ? 'in corso' : `→ ${fmt(v)}`
          const bo = b.pagata ? BOLLINO[b.esito === 'vinta' ? 'vinta' : 'persa'] : null
          if (bo) { const we = Lcd.larghezza(esito); l.riempi(xx + w - we - 2, y + 1, we + 3, 9, bo[0]); destra(l, xx + w, y + 2, esito, { col: bo[1] }) } else destra(l, xx + w, y + 2, esito, o)
          l.testo(xx, y + 2, corto(`${b.casa}-${b.ospite}${b.risultato ? ` ${b.risultato}` : ''}`, Math.floor((w - Lcd.larghezza(esito) - 6) / 6)), o)
          l.testo(xx + 6, y + 11, corto(`${pu?.nome ?? b.id} @ ${q(b.quota)} · ${fmt(b.puntata)} $pzk`, Math.floor((w - 6) / 6)), o)
        },
      })
    },
    tic: turno,
    tasto(k) { return muovi(stS, Math.min(30, SC.S.schedina.length), k) },
  }
  const v = pagine(os, {
    nome: 'virtual', app: 'virtual', iniziale: ultima,
    pagine: [pPartita, pQuote, pSchedina],
    ascolta: [(f) => SC.ascolta(f), (f) => pzk.ascolta(f)],
    entra: (x) => { x0 = x; if (rinviato) { x.dì(...rinviato); rinviato = null } c.aggiorna(); SC.palinsesto(); scadute() },
    esci: (x) => { ultima = x.pag },
  })
  return v
}

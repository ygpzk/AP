import { Lcd, W, H, C, esa } from './lcd.js'
import * as icone from './icone.js'
import * as zaino from '../../../messaggi/zaino.js'
import * as missioni from '../../../messaggi/missioni.js'
import { PER_ID as OGGETTI, nomeDi } from '../../../messaggi/testi.js'
import { fmt } from '../../../giochi/pzk.js'
import { txt, corto, destra, centro, elenco, muovi, pagine, striscia } from './pezzi.js'

const STATI = { pronta: 'da fare', 'in corso': 'in corso', fatta: 'finita', bloccata: 'bloccata' }
const bm = (id, lato) => icone.bitmap(id, lato) ?? icone.bitmap('app-quest', lato)
const premioTesto = (p) => `+${fmt(p.pzk)} $pzk · +${p.xp} xp${p.oggetto ? ` · ${nomeDi(p.oggetto)}` : ''}`
const premioVero = (p) => ({ ...p, pzk: Math.round(p.pzk * zaino.moltiplicatore() * 2) / 2, xp: Math.round(p.xp * (1 + zaino.bonus('xp'))) })
const inVolo = new Set()
const VERDE = esa('#006633'), ROSSO = esa('#cc0000'), BLU = esa('#0066cc')
const STATO_COL = { 'in corso': BLU, fatta: VERDE, bloccata: ROSSO }
const bollino = (l, x, y, s, col) => { const w = Lcd.larghezza(s) + 4; l.riempi(x, y - 1, w, 9, col); l.testo(x + 2, y, s, { col: C.bianco }); return w }
const rischio = (l, x, y, p, inv) => { l.riquadro(x, y, 22, 7, inv ? 0 : 1); const k = Math.round(20 * p / 100); l.riempi(x + 1, y + 1, k, 5, C.verde); l.riempi(x + 1 + k, y + 1, 20 - k, 5, C.rosso); return 22 }

function storia(os, id, esitoPrima = null) {
  let tempo = 'testo', t0 = performance.now(), st = { sel: 0, da: 0 }, esito = null, vista = missioni.vista(id), finito = false
  let pagato = null
  const dì = (ok, testo) => { esito = { ok, testo: txt(testo), fino: Date.now() + 5000 }; if (!ok) os.suoni.bip('pagerGiu'); os.ridisegna() }
  const avviso = (e) => {
    if (!e) return
    const r = [e.speso ? `hai pagato ${e.speso} $pzk` : '', e.perso ? `hai perso ${e.perso} $pzk` : '', e.consumato ? `hai usato ${nomeDi(e.consumato)}` : '', e.caso === 'ko' ? 'non è andata bene…' : e.caso === 'ok' ? 'è andata!' : ''].filter(Boolean)
    if (r.length) dì(!(e.caso === 'ko' || e.perso), r.join(' · '))
  }
  avviso(esitoPrima)
  const righe = () => Lcd.acapo(txt(vista.t), 38)
  const scritto = () => Math.min(1, (performance.now() - t0) / 1000)
  const scelte = () => [...vista.scelte, { lascia: true }]
  let attesa = null
  const allaBanca = async (testo, fai) => {
    attesa = testo; inVolo.add(id); os.ridisegna()
    try { return await fai() } finally { attesa = null; inVolo.delete(id) }
  }
  const zona = (...a) => { if (!attesa) os.zona(...a) }
  const ancoraInVolo = () => inVolo.has(id) && (dì(false, 'la banca risponde ancora: aspetta'), true)
  async function scegli(s) {
    if (attesa || ancoraInVolo()) return
    if (s.lascia) {
      const r = await os.dialogo({ titolo: 'la lasci?', testo: 'la puoi ricominciare da capo; gli oggetti usati non tornano.', tasti: ['no', 'lascia'] })
      if (r !== 'lascia' || os.corrente() !== v || ancoraInVolo()) return
      const e = await allaBanca('la lascio', () => missioni.abbandona(id))
      if (os.corrente() !== v) return
      if (!e.ok) return dì(false, e.errore)
      os.togli()
      return
    }
    if (!s.ok) return dì(false, s.motivo)
    const r = await allaBanca('la banca decide', () => missioni.scegli(id, s.i))
    if (os.corrente() !== v) return
    if (!r.ok) return dì(false, r.errore)
    if (r.esito.fine) os.suoni.sigla('missioni')
    vista = r.vista; tempo = 'testo'; t0 = performance.now(); st = { sel: 0, da: 0 }; finito = false
    esito = null; avviso(r.esito)
    if (r.esito.fine) { pagato = r.esito.premio; dì(true, `quest finita${r.esito.livello ? ` · livello ${r.esito.livello}!` : ''} · ${premioTesto(pagato)}`) }
  }
  let via = null
  function segui() {
    if (attesa || vista.fatta) return
    const n = missioni.vista(id)
    if (!n) return
    if (n.nonIniziata) { if (os.corrente() === v) os.togli(); return }
    const altro = n.t !== vista.t || n.passi !== vista.passi
    vista = n
    if (altro) { tempo = 'testo'; t0 = performance.now(); st = { sel: 0, da: 0 }; finito = false }
    os.ridisegna()
  }
  const v = {
    nome: 'quest-storia', app: 'missioni',
    entra() { via = zaino.ascolta(segui); segui() },
    esci() { via?.(); via = null },
    tic(t) {
      let ancora = false
      if (tempo === 'testo' && !finito) { if (scritto() >= 1) finito = true; else if (t % 2 === 0) os.suoni.bip('cursore'); ancora = true }
      if (esito && Date.now() >= esito.fino) { esito = null; ancora = true }
      if (ancora || attesa) os.ridisegna()
    },
    disegna(l, t) {
      const m = vista.m
      l.bitmap(bm(m.icona, 16), 8, 13)
      destra(l, W - 8, 17, vista.fatta ? 'fine' : tempo === 'scelte' ? 'che fai?' : `passo ${(vista.passi ?? 0) + 1}`)
      l.testo(28, 17, corto(m.nome, 26))
      l.orizz(6, 31, W - 12)
      if (tempo === 'testo') {
        const R = righe(), tutto = R.join('\n').length, mostra = finito ? tutto : Math.round(tutto * scritto())
        let n = 0
        R.forEach((r, i) => { const vis = r.slice(0, Math.max(0, mostra - n)); n += r.length + 1; l.testo(10, 35 + i * 9, vis) })
        if (vista.fatta) {
          const y = Math.min(35 + R.length * 9 + 4, 92), p = pagato ?? premioVero(m.premio), soldi = `+${fmt(p.pzk)} $pzk · +${p.xp} xp`
          l.cornice(8, y, W - 16, 24)
          const bollini = (x, yt) => {
            const a = `+${fmt(p.pzk)} $pzk`, b = `+${p.xp} xp`
            if (x + Lcd.larghezza(a) + Lcd.larghezza(b) + 12 > W - 12) return void l.testo(x, yt, corto(soldi, Math.floor((W - 12 - x) / 6)))
            x += bollino(l, x, yt, a, VERDE) + 4; bollino(l, x, yt, b, BLU)
          }
          if (p.oggetto) { bollini(12 + l.testo(12, y + 4, 'il premio:') + 5, y + 4); l.testo(12, y + 14, corto(`+ ${nomeDi(p.oggetto)}`, 38)) }
          else { l.testo(12, y + 4, 'il premio'); bollini(12, y + 14) }
        }
      } else {
        elenco(l, zona, {
          voci: scelte(), stato: st, y0: 34, alta: 82, passo: 20,
          clic: (s) => scegli(s),
          riga(l, s, x0, y, w, on) {
            const o = { inv: on }
            if (s.lascia) { l.testo(x0, y + 6, 'lascia la quest', o); return }
            if (s.ok) l.testo(x0, y + 2, corto(s.eti, Math.floor(w / 6)), o)
            else { bollino(l, x0, y + 2, '×', ROSSO); l.testo(x0 + 12, y + 2, corto(s.eti, Math.floor((w - 12) / 6)), o) }
            const costo = s.costo ? `costa ${s.costo} $pzk` : '', caso = s.azzardo ? `${s.azzardo}% che vada bene` : ''
            const largo = (costo ? Lcd.larghezza(costo) + 4 + (caso ? 6 : 0) : 0) + (caso ? 25 + Lcd.larghezza(caso) : 0)
            if (s.ok && (costo || caso) && largo <= w - 6) {
              let x = x0 + 6
              if (costo) x += bollino(l, x, y + 11, costo, ROSSO) + 6
              if (caso) { x += rischio(l, x, y + 11, s.azzardo, on) + 3; l.testo(x, y + 11, caso, o) }
            } else {
              const sotto = !s.ok ? s.motivo : [costo, caso].filter(Boolean).join(' · ')
              if (sotto) l.testo(x0 + 6, y + 11, corto(sotto, Math.floor((w - 6) / 6)), o)
            }
          },
        })
      }
      if (tempo === 'testo') zona(6, 32, W - 12, H - 32, () => v.tasto('ok'))
      if (striscia(l, { esito, attesa }, t)) return
      const a = tempo === 'testo' && !finito ? 'OK fa vedere tutto' : vista.fatta ? 'OK torna alle quest' : tempo === 'scelte' ? 'OK sceglie · ↑↓ · INDIETRO rilegge' : 'OK le scelte · INDIETRO all’elenco'
      centro(l, H - 9, a)
    },
    tasto(k) {
      if (attesa) { if (k === 'indietro') os.togli(); return true }
      if (tempo === 'testo') {
        if (k === 'ok') { if (!finito) finito = true; else if (vista.fatta) os.togli(); else { tempo = 'scelte'; st.sel = 0 } }
        else if (k === 'indietro') os.togli()
        else return k === 'su' || k === 'giu' || k === 'sx' || k === 'dx'
        return true
      }
      if (muovi(st, scelte().length, k)) return true
      if (k === 'ok') { scegli(scelte()[st.sel]); return true }
      if (k === 'indietro') { tempo = 'testo'; return true }
      return k === 'sx' || k === 'dx'
    },
    invio() { v.tasto('ok') },
  }
  return v
}

export function vista(os) {
  const st = { sel: 0, da: 0 }
  async function apri(m, x) {
    if (m.stato === 'bloccata') {
      const daComprare = (m.richiede ?? []).filter((o) => !zaino.ha(o) && OGGETTI[o]?.prezzo)
      const r = await os.dialogo({ titolo: 'bloccata', icona: 'lucchetto', testo: `ti manca: ${m.manca.join(', ')}.`, tasti: daComprare.length ? ['ok', 'allo shop'] : ['ok'] })
      if (r === 'allo shop' && x.qui()) os.apri('negozio', { comando: daComprare[0] })
      return
    }
    if (m.stato === 'pronta' && m.consuma?.length) {
      const r = await os.dialogo({ titolo: 'cominci?', icona: m.icona, testo: `per cominciare usi: ${m.consuma.map(nomeDi).join(', ')}.`, tasti: ['no', 'comincia'] })
      if (r !== 'comincia' || !x.qui()) return
    }
    if (m.stato === 'pronta') { const r = await x.aspetta('comincio', () => missioni.inizia(m.id)); if (!r || !x.qui()) return; if (!r.ok) return x.dì(false, r.errore) }
    os.spingi(storia(os, m.id))
  }
  return pagine(os, {
    nome: 'missioni', app: 'missioni',
    ascolta: [(f) => zaino.ascolta(f)],
    pagine: [{
      nome: 'le side quest', icona: 'app-quest',
      aiuto: () => { const m = missioni.elenco()[st.sel]; return !m ? '' : m.stato === 'bloccata' ? 'OK cosa manca · ↑↓ sceglie' : m.stato === 'fatta' ? 'OK rileggi la fine · ↑↓' : m.stato === 'in corso' ? 'OK continua · ↑↓ sceglie' : 'OK comincia · ↑↓ sceglie' },
      ok: (x) => { const m = missioni.elenco()[st.sel]; if (m) apri(m, x) },
      disegna(l, x) {
        const el = missioni.elenco()
        const fatte = el.filter((m) => m.stato === 'fatta').length
        l.testo(10, 34, corto(`storie brevi a bivi · finite ${fatte} di ${el.length}`, 39))
        const k = Math.round((W - 20) * fatte / Math.max(1, el.length))
        for (let x = 10 + k; x < W - 10; x += 3) l.px(x, 43)
        l.riempi(10, 42, k, 2, C.verde)
        elenco(l, x.zona, {
          voci: el, stato: st, y0: 45, alta: 66, passo: 22,
          clic: (m) => apri(m, x),
          riga(l, m, x0, y, w, on) {
            const o = { inv: on }
            l.bitmap(bm(m.icona, 16), x0 - 2, y + 3, o)
            if (m.stato === 'bloccata' || m.stato === 'fatta') { const b = icone.bitmap(m.stato === 'fatta' ? 'stella' : 'lucchetto', 8); if (b) { l.riempi(x0 + 7, y + 12, 10, 10, on ? 1 : 0); l.bitmap(b, x0 + 8, y + 13, o) } }
            const s = STATI[m.stato], col = STATO_COL[m.stato]
            if (col) bollino(l, x0 + w - Lcd.larghezza(s) - 2, y + 2, s, col)
            else destra(l, x0 + w, y + 2, s, o)
            l.testo(x0 + 18, y + 2, corto(m.nome, Math.floor((w - 18 - Lcd.larghezza(s) - 8) / 6)), o)
            l.testo(x0 + 18, y + 11, corto(m.stato === 'bloccata' ? `ti manca: ${m.manca.join(', ')}` : m.breve, Math.floor((w - 18) / 6)), o)
          },
        })
      },
      tasto(k) { return muovi(st, missioni.elenco().length, k) },
    }],
  })
}

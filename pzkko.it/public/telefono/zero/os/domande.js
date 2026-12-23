import { Lcd, W, H, C, esa } from './lcd.js'
import * as icone from './icone.js'
import { foto as fotoBitmap } from './icone.js'
import * as zaino from '../../../messaggi/zaino.js'
import * as quiz from '../../../messaggi/domande.js'
import { fmt, fmtCorto } from '../../../giochi/pzk.js'
import { txt, corto, destra, centro, elenco, muovi, pagine, striscia, bottoni } from './pezzi.js'

const NOMI = ['', 'facile', 'media', 'difficile']
const LETTERE = 'ABCD'
const DOPO = { giusta: 2500, sbagliata: 4500 }
const PRIMA = 800
const VERDE = C.verde, ROSSO = esa('#cc0000'), SU_VERDE = C.nero, SU_ROSSO = C.bianco
function pallino(l, x, y, lato, giusta) {
  l.riquadro(x, y, lato, lato)
  l.riempi(x + 1, y + 1, lato - 2, lato - 2, giusta ? VERDE : ROSSO)
  if (!giusta) for (let k = 1; k < lato - 1; k++) { l.px(x + k, y + k, SU_ROSSO); l.px(x + lato - 1 - k, y + k, SU_ROSSO) }
}

function fine(os, p, ancora, argomenti) {
  let sel = 1, attesa = null, esito = null, suonata = false
  const perfetta = p.giuste === p.n
  const x = {
    get attesa() { return attesa },
    async aspetta(testo, fai) {
      if (attesa) return null
      attesa = testo; esito = null; os.ridisegna()
      try { return await fai() } finally { attesa = null; os.ridisegna() }
    },
    dì(ok, testo) { esito = { ok, testo: txt(testo), fino: Date.now() + 5000 }; if (!ok) os.suoni.bip('pagerGiu'); os.ridisegna() },
    qui: () => os.corrente() === v,
  }
  const premi = (i) => { if (attesa) return; if (i === 0) argomenti(); else ancora(x) }
  const v = {
    nome: 'quiz-fine', app: 'quiz',
    entra() { if (perfetta && !suonata) { suonata = true; os.suoni.sigla('sfide') } },
    tic() { const scaduto = esito && Date.now() >= esito.fino; if (scaduto) esito = null; if (attesa || scaduto) os.ridisegna() },
    disegna(l, t) {
      l.bitmap(icone.bitmap(perfetta ? 'bot-ride' : p.giuste >= p.n / 2 ? 'bot-ride' : 'bot-pensa', 32), 8, 16)
      l.testo(48, 17, `${p.giuste} su ${p.n}`, { scala: 2 })
      Lcd.acapo(perfetta ? (p.bonus ? 'perfetto: il bonus è tuo.' : 'perfetto! (stavolta niente bonus)') : p.giuste >= p.n / 2 ? 'non male: sapevi più di quanto sembri.' : 'si impara anche sbagliando.', 32).slice(0, 2).forEach((r, i) => l.testo(48, 36 + i * 9, corto(r, 32)))
      p.esiti.forEach((x, i) => pallino(l, Math.round(W / 2 - (p.esiti.length * 12) / 2) + i * 12, 54, 9, x))
      const preso = corto(`+${fmt(p.guadagnato)} $pzk · +${p.xp} xp`, 38)
      if (p.guadagnato > 0) { const wp = Lcd.larghezza(preso) + 8; l.riempi(Math.round(W / 2 - wp / 2), 68, wp, 10, VERDE); centro(l, 70, preso, { col: SU_VERDE }) }
      else centro(l, 70, preso)
      centro(l, 81, corto(`${quiz.restanti()} risposte pagate rimaste oggi`, 38))
      bottoni(l, os.zona, { etichette: ['argomenti', 'ancora'], sel, y: 99, premi: (i) => { if (attesa) return; sel = i; premi(i) } })
      if (!striscia(l, { esito, attesa }, t)) centro(l, H - 9, '←→ sceglie · OK preme')
    },
    tasto(k) {
      if (attesa) { if (k === 'indietro') argomenti(); return true }
      if (k === 'sx' || k === 'dx') sel = 1 - sel
      else if (k === 'ok') premi(sel)
      else if (k === 'indietro') argomenti()
      else return false
      return true
    },
  }
  return v
}

function partita(os, p, arg, torna) {
  let sel = 0, d = null, inizio = 0, risposto = null, scelta = null, pausa = 0, ultimoSec = 0, scorri = 0
  let banca = null
  let via = 0, viaDurata = 0
  let fermo = 0
  const resto = () => Math.max(0, quiz.TEMPO * 1000 - ((fermo || performance.now()) - inizio))
  const nuova = () => { d = p.d; sel = 0; risposto = null; scelta = null; inizio = performance.now(); ultimoSec = quiz.TEMPO; scorri = 0; via = 0; fermo = 0 }
  nuova()
  let manda = null
  function rispondi(i) {
    if (risposto || pausa || banca) return
    scelta = i; banca = 'controllo'; pausa = fermo = performance.now(); os.ridisegna()
    if (i !== null && fermo - inizio < PRIMA) { manda = i; return }
    return controlla(i)
  }
  async function controlla(i) {
    const r = await quiz.rispondi(p, i).catch(() => ({ errore: 'niente rete: riprova' }))
    banca = null; pausa = 0
    if (os.corrente() !== v) return
    if (r.errore) { os.togli(); os.suoni.bip('pagerGiu'); return os.dialogo({ titolo: 'quiz', testo: txt(r.errore), tasti: ['ok'] }) }
    p.esiti.push(r.giusta)
    if (r.bonus) p.bonus = r.bonus
    risposto = r
    viaDurata = r.giusta ? DOPO.giusta : DOPO.sbagliata; via = performance.now() + viaDurata
    if (r.giusta) os.suoni.sigla('moneta'); else os.suoni.bip('pagerGiu')
    os.ridisegna()
  }
  const avanti = async () => {
    if (!risposto || banca || os.corrente() !== v) return
    via = 0
    if (p.finita) { os.togli(); os.spingi(fine(os, p, (x) => parti(os, arg, torna, x, true), () => { os.togli() })); return }
    banca = 'prossima'; os.ridisegna()
    const a = await quiz.prossima(p).catch(() => ({ errore: 'niente rete: riprova' }))
    banca = null
    if (os.corrente() !== v) return
    if (a !== true) { os.togli(); os.suoni.bip('pagerGiu'); return os.dialogo({ titolo: 'quiz', testo: txt(a.errore), tasti: ['ok'] }) }
    nuova(); os.ridisegna()
  }
  async function lascia() {
    pausa = performance.now()
    const r = await os.dialogo({ titolo: 'lasci?', testo: 'la partita si perde: le risposte date restano contate.', tasti: ['no', 'lascia'] })
    if (r === 'lascia' && os.corrente() === v) { os.togli(); return }
    if (via) via += performance.now() - pausa
    pausa = 0
  }
  const v = {
    nome: 'quiz-domanda', app: 'quiz',
    tic(t) {
      if (banca) { if (manda !== null && performance.now() - inizio >= PRIMA) { const i = manda; manda = null; controlla(i) } return os.ridisegna() }
      if (pausa) return
      if (risposto) { if (!via) return; if (performance.now() >= via) return avanti(); return os.ridisegna() }
      const s = Math.ceil(resto() / 1000)
      if (s !== ultimoSec) { ultimoSec = s; if (s <= 3 && s > 0) os.suoni.bip('cursore') }
      if (resto() <= 0) return rispondi(null)
      if (t % 2 === 0) scorri++
      os.ridisegna()
    },
    disegna(l, t) {
      const n = p.n, img = d.img ? fotoBitmap(d.img, 96, 60, () => os.ridisegna()) : null
      l.testo(10, 14, `domanda ${Math.min(p.i + (risposto ? 0 : 1), n)}/${n}`)
      for (let i = 0; i < n; i++) {
        const xp = W - 12 - (n - i) * 9
        if (i < p.esiti.length) pallino(l, xp, 14, 7, p.esiti[i])
        else if (i === p.esiti.length && !risposto) { if (t % 10 < 6) l.riquadro(xp, 14, 7, 7) }
        else l.px(xp + 3, 17)
      }
      const k = resto() / (quiz.TEMPO * 1000)
      l.riquadro(10, 24, 208, 5); l.riempi(11, 25, Math.round(206 * k), 3, resto() > 3000 ? VERDE : ROSSO)
      destra(l, 245, 23, `${Math.ceil(resto() / 1000)}"`)
      l.testo(10, 32, `${NOMI[d.diff]} · ${quiz.PAGA[d.diff]} $pzk`)
      if (p.serie > 1 || (risposto?.serie ?? 0) > 1) destra(l, 245, 32, `serie ${risposto ? risposto.serie : p.serie}`)
      const xr = img ? 112 : 10, wr = (img ? 245 : 245) - xr
      if (img) {
        if (img === 'carico') { l.riquadro(10, 42, 96, 60); l.testo(34, 68, 'carico…') }
        else if (img === 'no') { l.riquadro(10, 42, 96, 60); ['la foto', 'non si vede:', 'tira a', 'indovinare'].forEach((r, i) => l.testo(16, 52 + i * 9, r)) }
        else { l.bitmap(img, 10 + Math.round((96 - img.w) / 2), 42 + Math.round((60 - img.h) / 2)); l.riquadro(9, 41, 98, 62) }
      }
      const testo = risposto
        ? (risposto.giusta ? (risposto.nota || d.q) : `era: ${d.risposte[risposto.indiceGiusto]}.${risposto.nota && risposto.nota !== `era ${d.risposte[risposto.indiceGiusto]}.` ? ` ${risposto.nota}` : ''}`)
        : d.q
      if (!img) {
        const nr = Math.floor(wr / 6), tutte = Lcd.acapo(txt(testo), nr), righe = tutte.slice(0, 3)
        if (tutte.length > 3) righe[2] = corto(righe[2] + '…', nr)
        righe.forEach((r, i) => l.testo(10, 42 + i * 9, r))
      }
      const y0 = img ? 54 : 70, passo = img ? 12 : 11
      d.risposte.forEach((r, i) => {
        const y = y0 + i * passo, on = !risposto && i === sel
        const segno = risposto ? (i === risposto.indiceGiusto ? '✓' : i === scelta ? 'x' : LETTERE[i]) : LETTERE[i]
        const giu = risposto && i === risposto.indiceGiusto, tua = risposto && !giu && i === scelta
        const fascia = on ? 1 : giu ? VERDE : tua ? ROSSO : 0, o = on ? { inv: true } : giu ? { col: SU_VERDE } : tua ? { col: SU_ROSSO } : {}
        if (fascia) l.riempi(xr - 4, y - 2, 245 - xr + 8, passo - 1, fascia)
        const spazio = Math.floor((245 - xr - 11) / 6), testoR = txt(r)
        let vis = testoR
        if (testoR.length > spazio) vis = on ? (testoR + '   ' + testoR).slice(scorri % (testoR.length + 3), scorri % (testoR.length + 3) + spazio) : corto(testoR, spazio)
        l.testo(xr, y, segno, o)
        l.testo(xr + 11, y, vis, o)
        if (!banca) os.zona(xr - 4, y - 2, 245 - xr + 8, passo - 1, () => { if (risposto) avanti(); else { sel = i; rispondi(i) } })
      })
      if (img) l.testo(xr, 42, corto(txt(testo), Math.floor((245 - xr) / 6)))
      if (banca) { striscia(l, { attesa: banca === 'prossima' ? 'la prossima…' : 'la banca controlla…' }, t); return }
      if (risposto) {
        const r = risposto, pezzi = r.giusta ? [`✓ ${r.pagato ? `+${fmt(r.premio)} $pzk` : 'giusto!'}`, `+${r.xp} xp`, r.serie > 1 && `serie ${r.serie}`, r.bonus && `perfetta +${fmt(r.bonus)}`] : [scelta === null ? '! tempo scaduto' : '! sbagliato']
        const riga = (...via) => [...pezzi.filter((x, i) => x && !via.includes(i)), `OK ${p.finita ? 'risultato' : 'avanti'}`].join(' · ')
        const s = [riga(), riga(2), riga(2, 1), riga(2, 1, 3)].find((x) => [...x].length <= 38) ?? riga(2, 1, 3)
        const fondo = r.giusta ? VERDE : ROSSO
        l.riempi(10, H - 11, W - 20, 10, fondo); centro(l, H - 9, corto(s, 38), { col: r.giusta ? SU_VERDE : SU_ROSSO })
        if (via) l.riempi(10, H - 13, Math.round((W - 20) * Math.max(0, Math.min(1, (via - performance.now()) / viaDurata))), 1, fondo)
        os.zona(10, H - 11, W - 20, 10, avanti)
      } else centro(l, H - 9, `↑↓ sceglie · OK risponde · o ${[...'abcd'].slice(0, d.risposte.length).join(' ')}`)
    },
    tasto(k) {
      if (banca) { if (k === 'indietro') os.togli(); return true }
      if (pausa) return true
      if (k === 'indietro') { if (risposto && p.finita) os.togli(); else lascia(); return true }
      if (risposto) { if (k === 'ok') avanti(); return true }
      const n = d.risposte.length
      if (k === 'su') { sel = (sel - 1 + n) % n; scorri = 0 }
      else if (k === 'giu') { sel = (sel + 1) % n; scorri = 0 }
      else if (k === 'ok') rispondi(sel)
      else return k === 'sx' || k === 'dx'
      return true
    },
    carattere(ch) {
      if (risposto || banca) return
      const i = 'abcd1234'.indexOf(ch.toLowerCase())
      if (i >= 0 && i % 4 < d.risposte.length) { sel = i % 4; rispondi(i % 4) }
    },
    invio() { if (risposto) avanti(); else rispondi(sel) },
  }
  return v
}

async function parti(os, arg, torna, x, sostituisci = false) {
  if (x.attesa) return
  const p = await x.aspetta('preparo le domande', async () => { const q = await quiz.nuova(arg || null).catch(() => ({ errore: 'niente rete: riprova' })); if (q.errore) return q; const a = await quiz.prossima(q).catch(() => ({ errore: 'niente rete: riprova' })); return a === true ? q : a })
  if (!p || !x.qui()) return
  if (p.errore) {
    if ([...txt(p.errore)].length > 35) { os.suoni.bip('pagerGiu'); return void os.dialogo({ titolo: 'quiz', testo: txt(p.errore), tasti: ['ok'] }) }
    x.dì(false, p.errore); return
  }
  if (sostituisci) os.togli()
  os.spingi(partita(os, Object.assign(p, { esiti: [] }), arg, torna))
}

export function vista(os) {
  const st = { sel: 0, da: 0 }
  const argomenti = () => [{ id: '', nome: 'di tutto un po’', icona: 'quiz' }, ...quiz.TUTTI_ARGOMENTI.map(([id, nome, icona]) => ({ id, nome, icona }))]
  let v = null
  const via = (a, x) => parti(os, a.id, () => {}, x)
  v = pagine(os, {
    nome: 'quiz', app: 'quiz',
    ascolta: [(f) => zaino.ascolta(f)],
    pagine: [{
      nome: 'quiz che pagano', icona: 'app-quiz', aiuto: 'OK parte · ↑↓ sceglie l’argomento',
      ok: (x) => via(argomenti()[st.sel], x),
      disegna(l, x) {
        const rest = quiz.restanti()
        l.testo(10, 34, corto(`${quiz.PER_PARTITA} domande, ${quiz.TEMPO}" l’una: da ${quiz.PAGA[1]} a ${quiz.PAGA[3]} $pzk`, 39))
        const rec = quiz.record(), giu = zaino.stat('quizGiusti') ?? 0
        const righe = [`pagate oggi ${rest} · record ${rec} · giuste ${fmt(giu)}`, `pagate oggi ${rest} · record ${rec} · giuste ${fmtCorto(giu)}`, `pagate ${rest} · record ${fmtCorto(rec)} · giuste ${fmtCorto(giu)}`]
        l.testo(10, 43, corto(rest ? righe.find((s) => [...s].length <= 39) ?? righe[2] : 'pagate finite: ti alleni, solo per gli xp', 39))
        elenco(l, x.zona, {
          voci: argomenti(), stato: st, y0: 54, alta: 63, passo: 12,
          clic: (a) => via(a, x),
          riga(l, a, x0, y, w, on) { l.testo(x0, y + 2, corto(a.nome, Math.floor((w - 12) / 6)), { inv: on }); destra(l, x0 + w, y + 2, '▶', { inv: on }) },
        })
      },
      tasto(k, x) {
        if (k === 'dx') { via(argomenti()[st.sel], x); return true }
        return muovi(st, argomenti().length, k)
      },
    }],
  })
  return v
}

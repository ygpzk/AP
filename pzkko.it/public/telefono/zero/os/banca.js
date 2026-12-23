import { Lcd, W, C, esa } from './lcd.js'
import * as pzk from '../../../giochi/pzk.js'
import { ricordo, ricorda } from '../../ricordi.js'
import { corto, destra, centro, puntini, pagine } from './pezzi.js'

const LED = esa('#46ff7d'), LED_SPENTO = esa('#006633'), AMBRA = esa('#ffb02e'), AMBRA_SPENTA = esa('#663300'), VETRO = C.nero
const SU = esa('#46ff7d'), GIU = esa('#ff3333'), AREA_SU = esa('#339933'), AREA_GIU = esa('#cc3333')
const OTTONE = esa('#cc9933'), VITE = esa('#663300')

const PERIODI = [['24h', '24 ore'], ['7g', '7 giorni'], ['30g', '30 giorni'], ['tutto', 'da sempre']]
const ROMA = { timeZone: 'Europe/Rome' }
const fmt = (x) => pzk.fmt(x ?? 0), eur = (x) => pzk.fmtEur(x ?? 0)
const fmtTasso = (x) => (Number.isFinite(x) ? x.toFixed(4) : '-')
const tassoCorto = (x) => (Number.isFinite(x) ? x.toFixed(Math.max(0, 5 - String(Math.trunc(Math.abs(x))).length)) : '-')
const variazione = (v) => (Number.isFinite(v) ? `${v >= 0 ? '▲' : '▼'} ${Math.abs(v * 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %` : '-')
function cartellino(l, xd, y, v) {
  const s = variazione(v), w = Lcd.larghezza(s)
  if (!Number.isFinite(v)) { destra(l, xd, y, s); return xd - w }
  l.riempi(xd - w - 2, y - 1, w + 4, 9, v >= 0 ? SU : GIU)
  l.testo(xd - w, y, s, { col: C.nero })
  return xd - w - 2
}

const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' }
function segmento(l, x, y, n, t, vert, acceso, [on, off]) {
  for (let r = 0; r < t; r++) {
    const smusso = Math.round(Math.abs(r - (t - 1) / 2))
    for (let i = smusso; i < n - smusso; i++) {
      const px = vert ? x + r : x + i, py = vert ? y + i : y + r
      if (acceso) l.px(px, py, on)
      else if (r === Math.floor(t / 2) && i % 2 === 0) l.px(px, py, off)
    }
  }
}
function cifra(l, x, y, ch, { w, h, t }, col) {
  const on = SEG[ch] ?? '', m = Math.floor((h - t) / 2), L = (s) => on.includes(s)
  segmento(l, x + 1, y, w - 2, t, false, L('a'), col)
  segmento(l, x + w - t, y + 1, m, t, true, L('b'), col)
  segmento(l, x + w - t, y + m + 1, h - m - 2, t, true, L('c'), col)
  segmento(l, x + 1, y + h - t, w - 2, t, false, L('d'), col)
  segmento(l, x, y + m + 1, h - m - 2, t, true, L('e'), col)
  segmento(l, x, y + 1, m, t, true, L('f'), col)
  segmento(l, x + 1, y + m, w - 2, t, false, L('g'), col)
}
const GRANDI = { w: 13, h: 23, t: 3, aria: 4 }, MEDIE = { w: 9, h: 15, t: 2, aria: 3 }, PICCOLE = { w: 7, h: 11, t: 2, aria: 2 }
const larghezza = (s, M) => [...s].reduce((a, c) => a + (c === '.' ? M.t + M.aria : M.w + M.aria), 0) - M.aria
function led(l, x1, y, s, misure, largo, col) {
  const M = misure.find((m) => larghezza(s, m) <= largo) ?? misure.at(-1)
  let x = x1 - larghezza(s, M), yy = y + Math.round((misure[0].h - M.h) / 2)
  for (const c of s) {
    if (c === '.') { l.riempi(x, yy + M.h - M.t, M.t, M.t, col[0]); x += M.t + M.aria; continue }
    cifra(l, x, yy, c, M, col); x += M.w + M.aria
  }
}
const perLed = (n) => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1) }
function vetrino(l, x, y, w, h) {
  l.riempi(x, y, w, h, VETRO)
  for (const [ax, ay] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) l.px(ax, ay, 0)
}

const borsa = {}
const chiedendo = {}
function chiedi(da) {
  return (chiedendo[da] ??= (async () => {
    try {
      const r = await fetch(`/api/borsa/?da=${da}`, { signal: AbortSignal.timeout?.(20000) })
      const d = await r.json().catch(() => ({ ok: false }))
      borsa[da] = { d: { ...d, da }, quando: Date.now() }
    } catch { borsa[da] = { d: { ok: false, da, rete: true }, quando: Date.now() } }
    finally { delete chiedendo[da] }
  })())
}
const vecchia = (da) => !borsa[da] || Date.now() - borsa[da].quando > 60000
const qualunque = (da) => borsa[da]?.d?.ok ? borsa[da].d : Object.values(borsa).map((b) => b.d).find((d) => d?.ok) ?? borsa[da]?.d

function quando(t, da) {
  const d = new Date(t)
  if (da === '24h') return d.toLocaleTimeString('it-IT', { ...ROMA, hour: '2-digit', minute: '2-digit' })
  if (da === '30g') return d.toLocaleString('it-IT', { ...ROMA, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '')
  if (da === 'tutto') return d.toLocaleDateString('it-IT', { ...ROMA, day: 'numeric', month: 'short', year: '2-digit' })
  return d.toLocaleString('it-IT', { ...ROMA, weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')
}

export function vista(os) {
  let periodo = Math.min(PERIODI.length - 1, Math.max(0, ricordo('wallet-borsa', { periodo: 0 }).periodo | 0))
  let prova = 0, mostra = null, cresce = 1, cursore = null
  const da = () => PERIODI[periodo][0]
  const aggiorna = () => { const p = da(), cera = borsa[p]?.d?.ok; if (vecchia(p)) chiedi(p).then(() => { if (!cera && p === da()) cresce = 0; if (os.corrente()?.app === 'banca') os.ridisegna() }) }
  const cambiaPeriodo = (d) => { periodo = (periodo + d + PERIODI.length) % PERIODI.length; ricorda('wallet-borsa', { periodo }); cursore = null; cresce = 0; aggiorna() }
  const punti = () => { const b = borsa[da()]?.d; return b?.ok ? b.punti ?? [] : [] }
  const premiGrafico = () => { const P = punti(); if (cursore !== null) { cursore = null; return } if (P.length > 1) { cresce = 1; cursore = P.length - 1 } }

  const portafoglio = {
    nome: 'il portafoglio', icona: 'app-banca', aiuto: 'OK conto, cambio e invii · ←→ pagine',
    ok: () => os.apri('account'),
    entra() { prova = 4; mostra = null },
    tic() {
      if (prova > 0) { prova--; return true }
      const s = pzk.saldo()
      if (mostra === null) { mostra = s; return false }
      if (mostra === s) return false
      const d = s - mostra
      mostra = Math.abs(d) < 0.6 ? s : mostra + d * 0.4
      if (mostra === s && d > 0) os.suoni.sigla('moneta')
      return true
    },
    disegna(l, x) {
      const c = pzk.conto(), s = pzk.saldo(), tav = Math.round((c?.pzk ?? s) - s)
      const v = prova > 0 ? perLed(s).replace(/\d/g, '8') : perLed(mostra ?? s)
      l.testo(10, 36, '$pzk')
      l.testo(10, 46, 'liberi')
      vetrino(l, 61, 33, 188, 27)
      led(l, 245, 35, v, [GRANDI, MEDIE, PICCOLE], 245 - 64, [LED, LED_SPENTO])
      const sotto = `≈ ${eur(s * pzk.tasso())} €`
      l.testo(10, 64, sotto)
      const altro = [c?.sporchi ? `sporchi ${pzk.fmtCorto(c.sporchi)}` : '', tav > 0 ? `sul tavolo ${pzk.fmtCorto(tav)}` : ''].filter(Boolean).join(' · ')
      if (altro) destra(l, 245, 64, corto(altro, 39 - [...sotto].length - 2))
      for (let xx = 10; xx < 246; xx += 3) l.px(xx, 75)
      l.testo(10, 82, 'EUR€')
      vetrino(l, 41, 77, 208, 19)
      led(l, 245, 79, prova > 0 ? '8888.88' : c ? eur(c.eur).replace(/\./g, '').replace(',', '.') : '----', [MEDIE, PICCOLE], 245 - 44, [AMBRA, AMBRA_SPENTA])
      const ind = c ? corto(c.ind, 30) : 'sessione', tw = Lcd.larghezza(ind) + 20, tx = Math.round(W / 2 - tw / 2)
      l.riempi(tx + 1, 100, tw - 2, 13, OTTONE)
      l.cornice(tx, 99, tw, 15)
      for (const [vx, vy] of [[tx + 3, 102], [tx + tw - 4, 102], [tx + 3, 110], [tx + tw - 4, 110]]) l.px(vx, vy, VITE)
      l.testo(tx + 10, 103, ind, { col: C.nero })
      x.zona(tx, 99, tw, 15, () => os.apri('account'))
    },
  }

  const grafico = {
    nome: 'la borsa', icona: 'pzk',
    ok: () => premiGrafico(),
    aiuto: () => (punti().length < 2 ? '↑↓ periodo · ←→ pagine' : cursore !== null ? '←→ muove · OK o INDIETRO esce' : 'OK cursore · ↑↓ periodo · ←→ pagine'),
    entra() { cursore = null; aggiorna() },
    tic(t) {
      if (t % 100 === 0) aggiorna()
      if (cresce < 1) { cresce = Math.min(1, cresce + 0.2); return true }
      return t % 5 === 0
    },
    disegna(l, x, t) {
      const b = borsa[da()]?.d, nome = PERIODI[periodo][1]
      const pw = Lcd.larghezza(nome) + 6
      l.riempi(245 - pw, 34, pw, 9); destra(l, 242, 35, nome, { inv: true })
      x.zona(245 - pw - 2, 32, pw + 4, 13, () => cambiaPeriodo(1))
      if (!b) { centro(l, 70, `mi collego alla borsa${'...'.slice(0, (Math.floor(t / 4) % 3) + 1)}`); return }
      if (!b.ok) {
        centro(l, 62, 'la borsa è chiusa')
        centro(l, 74, b.offline ? 'apre quando il server ha il suo archivio' : b.rete ? 'non c’è la rete: riprovo fra un minuto' : corto(b.errore ?? 'riprova più tardi', 38))
        return
      }
      const P = b.punti ?? []
      if (P.length < 2) {
        l.testo(10, 35, fmtTasso(b.tasso), { scala: 2 })
        centro(l, 70, 'la borsa è appena nata: 1 $pzk = 1 €')
        return
      }
      const k = cursore === null ? P.length - 1 : Math.max(0, Math.min(P.length - 1, cursore)), [tk, vk] = P[k]
      const grande = tassoCorto(cursore !== null ? vk : b.tasso), xe = Math.max(88, 10 + Lcd.larghezza(grande, 2) + 6)
      l.testo(10, 34, grande, { scala: 2 })
      l.testo(xe, 34, '€ per')
      l.testo(xe, 42, '$pzk')
      const vari = cursore !== null ? vk / P[0][1] - 1 : { '24h': b.var24, '7g': b.var7g, '30g': b.var30g, tutto: b.tasso / 1 - 1 }[da()] ?? b.tasso / P[0][1] - 1
      if (cursore !== null) destra(l, 245, 45, corto(quando(tk, da()), 20))
      else cartellino(l, 245, 45, vari)
      const X0 = 10, X1 = 245, Y0 = 55, Y1 = 104
      let lo = Infinity, hi = -Infinity
      for (const [, v] of P) { if (v < lo) lo = v; if (v > hi) hi = v }
      if (hi - lo < 1e-9) { hi += 1e-6; lo -= 1e-6 }
      const px = (i) => Math.round(X0 + ((X1 - X0) * i) / (P.length - 1)), py = (v) => Math.round(Y1 - ((Y1 - Y0) * (v - lo)) / (hi - lo))
      const fino = Math.max(1, Math.round((P.length - 1) * cresce))
      const ya = py(P[0][1])
      for (let xx = X0; xx <= X1; xx += 4) l.orizz(xx, ya, 2)
      let xp = px(0), yp = py(P[0][1])
      for (let i = 1; i <= fino; i++) {
        const xn = px(i), yn = py(P[i][1])
        for (let xx = xp; xx <= xn; xx++) {
          const yy = xn === xp ? yn : Math.round(yp + ((yn - yp) * (xx - xp)) / (xn - xp))
          if (yy + 2 < ya) l.vert(xx, yy + 2, ya - yy - 2, AREA_SU)
          else if (yy - 2 > ya) l.vert(xx, ya + 1, yy - ya - 2, AREA_GIU)
        }
        linea(l, xp, yp, xn, yn)
        xp = xn; yp = yn
      }
      l.orizz(X0, Y1 + 1, X1 - X0 + 1)
      if (cresce >= 1) {
        const cx = px(k), cy = py(vk)
        if (cursore !== null) { for (let y = Y0 - 1; y <= Y1; y += 2) l.px(cx, y); l.riempi(cx - 2, cy - 2, 5, 5, 0); l.riquadro(cx - 2, cy - 2, 5, 5) }
        else if (t % 10 < 5) l.riempi(cx - 1, cy - 1, 3, 3)
      }
      l.testo(10, 108, `min ${tassoCorto(lo)}`)
      destra(l, 245, 108, `max ${tassoCorto(hi)}`)
      const tempo = cursore !== null ? `${k + 1}/${P.length}` : corto(`da ${quando(P[0][0], da())}`, 16)
      centro(l, 108, tempo)
      x.zona(X0, Y0, X1 - X0, Y1 - Y0, premiGrafico)
    },
    tasto(k) {
      const P = punti()
      if (k === 'su') { cambiaPeriodo(-1); return true }
      if (k === 'giu') { cambiaPeriodo(1); return true }
      if (cursore !== null) {
        if (P.length < 2) cursore = null
        else cursore = Math.max(0, Math.min(P.length - 1, cursore))
      }
      if (cursore !== null) {
        if (k === 'sx') cursore = Math.max(0, cursore - Math.max(1, Math.round(P.length / 40)))
        else if (k === 'dx') cursore = Math.min(P.length - 1, cursore + Math.max(1, Math.round(P.length / 40)))
        else if (k === 'ok' || k === 'indietro') cursore = null
        else return false
        return true
      }
      if (k === 'ok') { premiGrafico(); return true }
      return false
    },
  }

  const numeri = {
    nome: 'i numeri della borsa', icona: 'pzk', aiuto: '←→ pagine',
    entra: aggiorna,
    tic(t) { if (t % 100 === 0) aggiorna() },
    disegna(l, x, t) {
      const d = qualunque(da())
      if (!d) { centro(l, 70, `mi collego alla borsa${'...'.slice(0, (Math.floor(t / 4) % 3) + 1)}`); return }
      if (!d.ok) { centro(l, 62, 'la borsa è chiusa'); centro(l, 74, d.offline ? 'apre quando il server ha il suo archivio' : d.rete ? 'non c’è la rete: riprovo fra un minuto' : corto(d.errore ?? 'riprova più tardi', 38)); return }
      const nata = d.nata ? new Date(d.nata).toLocaleDateString('it-IT', { ...ROMA, day: 'numeric', month: 'short', year: 'numeric' }) : ''
      const R = [
        ['1 $pzk', `${fmtTasso(d.tasso)} €`],
        ['1 €', `${Number.isFinite(d.inverso) ? d.inverso.toFixed(3) : '-'} $pzk`],
        ['in 24 ore', variazione(d.var24), d.var24],
        ['in 7 giorni', variazione(d.var7g), d.var7g],
        ['in 30 giorni', variazione(d.var30g), d.var30g],
        [nata ? `da sempre (dal ${nata})` : 'da sempre', variazione(d.tasso / 1 - 1), d.tasso / 1 - 1],
        ['i $pzk in giro', pzk.fmtCorto(d.cap?.pzk ?? 0)],
        ['valgono', `${pzk.fmtCorto(Math.round(d.cap?.valore ?? (d.cap?.pzk ?? 0) * d.tasso))} €`],
        ['i conti', fmt(d.cap?.conti ?? 0)],
      ]
      const Y = [34, 43, 52, 62, 72, 82, 91, 100, 109]
      R.forEach(([n, v, d], i) => {
        const nome = corto(n, 38 - [...v].length)
        if (d === undefined) return puntini(l, Y[i], nome, v)
        const xb = cartellino(l, 245, Y[i], d) - 3
        l.testo(10, Y[i], nome)
        for (let xx = 10 + Lcd.larghezza(nome) + 4; xx < xb; xx += 3) l.px(xx, Y[i] + 6)
      })
    },
  }

  return pagine(os, {
    nome: 'banca', app: 'banca',
    pagine: [portafoglio, grafico, numeri],
    ascolta: [(f) => pzk.osserva(f)],
    entra: aggiorna,
  })
}

function linea(l, x0, y0, x1, y1) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1
  let e = dx + dy
  for (;;) {
    l.px(x0, y0)
    if (x0 === x1 && y0 === y1) return
    const e2 = 2 * e
    if (e2 >= dy) { e += dy; x0 += sx }
    if (e2 <= dx) { e += dx; y0 += sy }
  }
}

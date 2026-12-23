import { Lcd, W, H } from './lcd.js'
import * as icone from './icone.js'
import { esiste as haGlifo } from './caratteri.js'

export const txt = (s) => [...String(s ?? '')].map((c) => (c === '\n' || haGlifo(c) ? c : '?')).join('')
export const corto = (s, n) => { const a = [...txt(s)]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join('') }
export const destra = (l, xd, y, s, o) => l.testo(xd - Lcd.larghezza(s, o?.scala ?? 1), y, s, o)
export const centro = (l, y, s, o) => l.testo(Math.round(W / 2 - Lcd.larghezza(s, o?.scala ?? 1) / 2), y, s, o)

export const sposta = (l, dx) => (!dx ? l : {
  px: (x, y, v) => l.px(x + dx, y, v), riempi: (x, y, w, h, v) => l.riempi(x + dx, y, w, h, v), riquadro: (x, y, w, h, v) => l.riquadro(x + dx, y, w, h, v),
  cornice: (x, y, w, h, v) => l.cornice(x + dx, y, w, h, v), orizz: (x, y, w, v) => l.orizz(x + dx, y, w, v), vert: (x, y, h, v) => l.vert(x + dx, y, h, v),
  testo: (x, y, s, o) => l.testo(x + dx, y, s, o), bitmap: (b, x, y, o) => l.bitmap(b, x + dx, y, o),
  pv: (X, Y, v) => l.pv(X + dx * 2, Y, v), rettangolo: (X, Y, w, h, v) => l.rettangolo(X + dx * 2, Y, w, h, v),
  inverti: (x, y, w, h) => l.inverti(x + dx, y, w, h), ritaglia: (r) => l.ritaglia(r ? [r[0] + dx, r[1], r[2], r[3]] : null),
  pieno: (x, y) => l.pieno(x + dx, y), get tema() { return l.tema },
})

export function testata(l, os, { icona, nome, n, pag, vai, va }) {
  if (n <= 1) { l.bitmap(icone.bitmap(icona, 16), 8, 14); l.testo(28, 18, nome); l.orizz(6, 31, W - 12); return }
  l.testo(7, 18, '◀'); os.zona(5, 14, 10, 16, () => vai(-1))
  l.bitmap(icone.bitmap(icona, 16), 16, 14)
  l.testo(36, 18, nome)
  const xp = W - 17 - n * 6
  for (let i = 0; i < n; i++) { const x = xp + i * 6; if (i === pag) l.riempi(x, 19, 4, 4); else l.riquadro(x, 19, 4, 4); os.zona(x - 1, 15, 6, 12, () => va(i)) }
  l.testo(W - 12, 18, '▶'); os.zona(W - 15, 14, 10, 16, () => vai(1))
  l.orizz(6, 31, W - 12)
}

export function striscia(l, { esito, attesa }, t) {
  if (attesa) {
    const s = `${['|', '/', '-', '\\'][t % 4]} ${corto(attesa, 34)}`
    l.riempi(10, H - 11, W - 20, 10); centro(l, H - 9, s, { inv: true })
    return true
  }
  if (esito && Date.now() < esito.fino) {
    const s = `${esito.ok ? '✓' : '!'} ${corto(esito.testo, 35)}`
    l.riempi(10, H - 11, W - 20, 10); centro(l, H - 9, s, { inv: true })
    return true
  }
  return false
}

export function puntini(l, y, nome, v, { x0 = 10, x1 = 245, inv = false } = {}) {
  const xa = x0 + Lcd.larghezza(nome) + 4, xb = x1 - Lcd.larghezza(v) - 4
  l.testo(x0, y, nome, { inv })
  for (let x = xa; x < xb; x += 3) l.px(x, y + 6, inv ? 0 : 1)
  destra(l, x1, y, v, { inv })
}

export function elenco(l, zona, { voci, stato, y0, alta, passo, riga, clic }) {
  const vis = Math.max(1, Math.floor(alta / passo)), n = voci.length
  if (stato.sel >= n) stato.sel = Math.max(0, n - 1)
  if (stato.sel < stato.da) stato.da = stato.sel
  if (stato.sel >= stato.da + vis) stato.da = stato.sel - vis + 1
  stato.da = Math.max(0, Math.min(stato.da, Math.max(0, n - vis)))
  const barra = n > vis, w = W - 12 - (barra ? 8 : 0)
  for (let i = 0; i < vis && stato.da + i < n; i++) {
    const k = stato.da + i, y = y0 + i * passo, on = k === stato.sel
    if (on) l.riempi(6, y, w, passo - 1)
    zona(6, y, w, passo - 1, () => { stato.sel = k; clic?.(voci[k], k) })
    riga(l, voci[k], 10, y, w - 8, on, k)
  }
  if (barra) {
    const h = Math.max(6, Math.round((alta * vis) / n))
    l.vert(W - 9, y0, alta - 1)
    l.riempi(W - 10, y0 + Math.round(((alta - 1 - h) * stato.sel) / Math.max(1, n - 1)), 3, h)
  }
  return vis
}
export function muovi(stato, n, k) {
  if (!n || (k !== 'su' && k !== 'giu')) return false
  stato.sel = (stato.sel + (k === 'su' ? -1 : 1) + n) % n
  return true
}

export function pagine(os, { nome, app, pagine: P, ascolta = [], entra: suEntra, esci: suEsci, iniziale = 0 }) {
  let pag = Math.min(iniziale, P.length - 1), scorre = 0, esito = null, attesa = null, via = []
  const x = {
    os,
    get pag() { return pag },
    get fermo() { return !scorre },
    vai(d) { pag = (pag + d + P.length) % P.length; scorre = Math.sign(d) * 70; P[pag].entra?.(x); os.ridisegna() },
    va(i) { if (i === pag) return; const d = i - pag; pag = i; scorre = Math.sign(d) * 70; P[pag].entra?.(x); os.ridisegna() },
    dì(ok, testo) { esito = { ok, testo: txt(testo), fino: Date.now() + 5000 }; if (!ok) os.suoni.bip('pagerGiu'); os.ridisegna() },
    async aspetta(testo, fai) {
      if (attesa) return null
      attesa = testo; esito = null; os.ridisegna()
      try { return await fai() } finally { attesa = null; os.ridisegna() }
    },
    get attesa() { return attesa },
    qui: () => os.corrente() === v,
    zona: (...a) => { if (!scorre && !attesa) os.zona(...a) },
  }
  const zonaFerma = { zona: (...a) => { if (!attesa) os.zona(...a) } }
  const v = {
    nome, app,
    entra() { via = ascolta.map((f) => f(() => os.ridisegna())); suEntra?.(x); P[pag].entra?.(x) },
    esci() { via.forEach((f) => f?.()); via = []; suEsci?.(x) },
    tic(t) {
      let ancora = !!attesa
      if (scorre) { scorre = Math.abs(scorre) < 4 ? 0 : Math.trunc(scorre * 0.45); ancora = true }
      if (esito && Date.now() >= esito.fino) { esito = null; ancora = true }
      if (P[pag].tic?.(t, x)) ancora = true
      if (ancora) os.ridisegna()
    },
    disegna(l, t) {
      const p = P[pag]
      testata(l, zonaFerma, { icona: p.icona, nome: p.nome, n: P.length, pag, vai: x.vai, va: x.va })
      l.ritaglia([os.MARGINE, 32, W - 2 * os.MARGINE, 86])
      p.disegna(sposta(l, scorre), x, t)
      l.ritaglia(null)
      if (striscia(l, { esito, attesa }, t)) return
      const a = (typeof p.aiuto === 'function' ? p.aiuto(x) : p.aiuto) ?? (P.length > 1 ? '←→ pagine' : '')
      if (!a) return
      const xa = Math.round(W / 2 - Lcd.larghezza(a) / 2)
      l.testo(xa, H - 9, a)
      if (p.ok && /^OK/.test(a)) os.zona(xa - 3, H - 11, Lcd.larghezza(a.split(' · ')[0]) + 6, 11, () => p.ok(x))
    },
    tasto(n) {
      if (attesa) { if (n === 'indietro') os.togli(); return true }
      const p = P[pag]
      if (p.tasto?.(n, x)) return true
      if (n === 'sx' && P.length > 1) x.vai(-1)
      else if (n === 'dx' && P.length > 1) x.vai(1)
      else if (n === 'ok' && p.ok) p.ok(x)
      else if (n === 'indietro') os.togli()
      else return false
      return true
    },
    carattere: (ch) => P[pag].carattere?.(ch, x),
    cancella: () => P[pag].cancella?.(x),
    scrivendo: () => !!P[pag].scrivendo?.(x),
    invio() { const p = P[pag]; if (p.invio) p.invio(x); else v.tasto('ok') },
  }
  x.vista = v
  return v
}

export const senzaHtml = (s) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
export function impagina(blocchi, n = 37) {
  const out = []
  for (const b of blocchi) {
    if (b.titolo) { if (out.length) out.push({ s: '' }); out.push({ s: corto(senzaHtml(b.titolo), n - 1), tipo: 'titolo' }); continue }
    if (b.barra !== undefined) { out.push({ s: '', tipo: 'barra', k: Math.max(0, Math.min(1, b.barra)) }); continue }
    const testa = b.punto !== undefined ? '• ' : b.passo !== undefined ? `${b.passo}. ` : ''
    const corpo = senzaHtml(b.punto ?? b.testo ?? '')
    Lcd.acapo(txt(corpo), n - testa.length).forEach((r, i) => out.push({ s: (i ? ' '.repeat(testa.length) : testa) + r }))
  }
  return out
}
export function scorrevole(l, righe, { y0, vis, giu, x0 = 10 }) {
  giu = Math.max(0, Math.min(giu, Math.max(0, righe.length - vis)))
  righe.slice(giu, giu + vis).forEach((r, i) => {
    const y = y0 + i * 9
    if (r.tipo === 'titolo') { l.riempi(x0 - 2, y - 1, W - 12 - (x0 - 8) - 10, 9); l.testo(x0, y, r.s, { inv: true }) }
    else if (r.tipo === 'barra') { const w = W - 12 - (x0 - 8) - 16; l.riquadro(x0, y + 1, w, 5); l.riempi(x0 + 1, y + 2, Math.round((w - 2) * r.k), 3) }
    else l.testo(x0, y, r.s)
  })
  if (giu > 0) l.testo(W - 14, y0, '↑')
  if (giu + vis < righe.length) l.testo(W - 14, y0 + (vis - 1) * 9, '↓')
  return giu
}

export function bottoni(l, zona, { etichette, sel, y = 99, premi }) {
  const ws = etichette.map((b) => Lcd.larghezza(b) + 8), tutta = ws.reduce((a, w) => a + w, 0) + (etichette.length - 1) * 4
  let x = Math.round(W / 2 - tutta / 2)
  etichette.forEach((b, i) => {
    const on = i === sel
    if (on) l.riempi(x, y, ws[i], 11); else l.cornice(x, y, ws[i], 11)
    l.testo(x + 4, y + 2, b, { inv: on })
    zona(x, y - 2, ws[i], 15, () => premi(i))
    x += ws[i] + 4
  })
}

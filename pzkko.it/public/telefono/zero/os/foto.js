import { Lcd, W, C } from './lcd.js'
import * as icone from './icone.js'
import { IMMAGINI, src, credito } from '../../../messaggi/immagini.js'
import { txt, corto, centro, pagine } from './pezzi.js'

const IDS = Object.keys(IMMAGINI)
const COL = 5, CW = 46, CH = 36, RIGHE = 2
let sel = 0

const GRIGIO = C.grigio
function posto(l, x, y, w, h, puntini) {
  for (let i = 0; i < w; i++) if (!puntini || i % 2 === 0) { l.px(x + i, y, GRIGIO); l.px(x + i, y + h - 1, GRIGIO) }
  for (let j = 1; j < h - 1; j++) if (!puntini || j % 2 === 0) { l.px(x, y + j, GRIGIO); l.px(x + w - 1, y + j, GRIGIO) }
}

function riquadro(l, os, id, x, y, w, h, piccola) {
  const b = icone.foto(src(id), w, h, () => os.ridisegna())
  if (b === 'carico' || b === 'no') {
    const s = b === 'carico' ? (piccola ? '' : 'carico…') : piccola ? '?' : 'la foto non si lascia vedere'
    if (piccola) posto(l, x + 1, y + 1, w - 2, h - 2, b === 'carico')
    else l.bitmap(icone.bitmap('app-foto', 32), x + Math.round(w / 2) - 16, y + Math.round(h / 2) - 24, { sbiadita: b === 'no' })
    if (s) l.testo(x + Math.round(w / 2 - Lcd.larghezza(s) / 2), y + Math.round(h / 2) + (piccola ? -3 : 12), s)
    return
  }
  l.bitmap(b, x + Math.round((w - b.w) / 2), y + Math.round((h - b.h) / 2))
}

function creditoCorto(id, n) {
  const p = txt(credito(id) ?? '').split(' · ')
  if (p.length < 2) return corto(p[0], n)
  const coda = ` · ${p[1]}`
  let s = p[0] + coda
  if ([...s].length > n) return [...coda].length > n - 8 ? corto(s, n) : corto(p[0], n - [...coda].length) + coda
  for (const q of p.slice(2)) { const t = `${s} · ${q}`; if ([...t].length > n) break; s = t }
  return s
}

function grande(os) {
  const qui = () => os.corrente() === g
  const g = {
    nome: 'foto-grande', app: 'foto', senzaBarra: true,
    entra() { this.via = [icone.ascolta(() => os.ridisegna())] },
    esci() { this.via?.forEach((f) => f()) },
    disegna(l) {
      const id = IDS[sel], x = IMMAGINI[id]
      riquadro(l, os, id, 14, 2, 228, 106, false)
      centro(l, 110, corto(`${sel + 1}/${IDS.length} · ${txt(x.cosa)}`, 38))
      centro(l, 119, creditoCorto(id, 34))
      os.zona(0, 0, W / 3, 108, () => { if (qui()) sel = (sel - 1 + IDS.length) % IDS.length })
      os.zona(W / 3, 0, W / 3, 108, () => { if (qui()) os.togli() })
      os.zona((2 * W) / 3, 0, W / 3, 108, () => { if (qui()) sel = (sel + 1) % IDS.length })
    },
    tasto(k) {
      if (k === 'sx' || k === 'su') sel = (sel - 1 + IDS.length) % IDS.length
      else if (k === 'dx' || k === 'giu') sel = (sel + 1) % IDS.length
      else if (k === 'ok' || k === 'indietro') os.togli()
      else return false
      return true
    },
  }
  return g
}

export function vista(os) {
  let da = 0
  const n = IDS.length, ultimaRiga = Math.floor((n - 1) / COL)
  const inVista = () => { const r = Math.floor(sel / COL); if (r < da) da = r; if (r >= da + RIGHE) da = r - RIGHE + 1 }
  const muovi = (k) => {
    const r = Math.floor(sel / COL)
    if (k === 'sx') sel = (sel - 1 + n) % n
    else if (k === 'dx') sel = (sel + 1) % n
    else if (k === 'su') sel = r > 0 ? sel - COL : Math.min(n - 1, ultimaRiga * COL + (sel % COL))
    else sel = r < ultimaRiga ? Math.min(n - 1, sel + COL) : sel % COL
    inVista()
  }
  return pagine(os, {
    nome: 'foto', app: 'foto',
    ascolta: [(f) => icone.ascolta(f)],
    pagine: [{
      nome: `le foto · ${IDS.length}`, icona: 'app-foto', aiuto: 'OK la guardi · le frecce scelgono',
      ok: (x) => { if (x.qui()) os.spingi(grande(os)) },
      entra: inVista,
      disegna(l, x) {
        const x0 = Math.round(W / 2 - (COL * CW) / 2)
        for (let i = 0; i < RIGHE * COL; i++) {
          const k = da * COL + i
          if (k >= IDS.length) break
          const cx = x0 + (i % COL) * CW, cy = 34 + Math.floor(i / COL) * CH, on = k === sel
          riquadro(l, os, IDS[k], cx + 2, cy + 2, CW - 4, CH - 4, true)
          if (on) { l.riquadro(cx, cy, CW, CH); l.riquadro(cx + 1, cy + 1, CW - 2, CH - 2); l.riquadro(cx + 2, cy + 2, CW - 4, CH - 4, 0) }
          x.zona(cx, cy, CW, CH, () => { if (!x.qui()) return; sel = k; os.spingi(grande(os)) })
        }
        const tot = Math.ceil(IDS.length / COL), alta = RIGHE * CH, h = Math.max(6, Math.round((alta * RIGHE) / tot))
        l.vert(W - 9, 34, alta); l.riempi(W - 10, 34 + Math.round(((alta - h) * da) / Math.max(1, tot - RIGHE)), 3, h)
        centro(l, 108, corto(`${sel + 1}/${IDS.length} · ${txt(IMMAGINI[IDS[sel]].cosa)}`, 38))
      },
      tasto(k) {
        if (k !== 'sx' && k !== 'dx' && k !== 'su' && k !== 'giu') return false
        muovi(k)
        return true
      },
    }],
  })
}

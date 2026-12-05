// Diretta OS, i muri: il rilevamento della prospettiva visto dalla pagina. Il lavoro pesante (grigio, Sobel, Hough,
// punti di fuga) sta nel worker e in muri-prospettiva-nucleo.js; qui c'è il ponte, la cache, e la geometria che serve
// a disegnare: il rettangolo trascinato, l'aggancio alle righe vere, il raddrizzamento con i punti di fuga.
import { analizzaPixels } from './muri-prospettiva-nucleo.js'
import { convesso, piano, porta } from './muri.js'

const LATO_MAX = 760 // la stanza si legge a 760 px di larghezza: le righe restano, il tempo no
const cache = new Map() // chiave → { promessa, analisi }
let worker = null, seq = 0
const attese = new Map()

function creaWorker() {
  if (worker) return worker
  try { worker = new Worker(new URL('/muri-prospettiva.worker.js', import.meta.url), { type: 'module' }) }
  catch { worker = null; return null }
  worker.onmessage = (e) => {
    const { id, ok, analisi, errore } = e.data || {}
    const a = attese.get(id)
    if (!a) return
    attese.delete(id)
    ok ? a.ok(analisi) : a.no(new Error(errore || 'analisi fallita'))
  }
  worker.onerror = (e) => {
    for (const a of attese.values()) a.no(new Error(e.message || 'worker fermo'))
    attese.clear()
    worker = null
  }
  return worker
}

// l'immagine della stanza → i pixel → il worker. `chiave` è la lente + l'ora della foto: la stessa stanza non si
// rilegge due volte. Se il worker non c'è (o si ferma) si fa tutto qui, una volta, e la pagina aspetta.
export async function analizzaFoto(img, { chiave = '', focaleAttesa = null } = {}) {
  if (chiave && cache.has(chiave)) return cache.get(chiave)
  const promessa = (async () => {
    if (!img || !img.naturalWidth) throw new Error('la foto della stanza non c’è')
    const w = Math.min(LATO_MAX, img.naturalWidth), h = Math.max(1, Math.round(img.naturalHeight * w / img.naturalWidth))
    const tela = document.createElement('canvas')
    tela.width = w; tela.height = h
    const g = tela.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0, w, h)
    const dati = g.getImageData(0, 0, w, h)
    const copia = new Uint8ClampedArray(dati.data) // (l'originale serve al ripiego)
    const wk = creaWorker()
    if (wk) {
      const id = ++seq
      try {
        const analisi = await new Promise((ok, no) => {
          attese.set(id, { ok, no })
          wk.postMessage({ id, rgba: dati.data, w, h, ow: img.naturalWidth, oh: img.naturalHeight }, [dati.data.buffer])
          setTimeout(() => { if (attese.delete(id)) no(new Error('il rilevamento non risponde')) }, 5000)
        })
        return { ...analisi, chiave, focaleAttesa, affidabile: !!(analisi.focale && focaleAttesa && Math.abs(analisi.focale - focaleAttesa) / focaleAttesa < 0.3) }
      } catch { /* si prova qui sotto, senza worker */ }
    }
    const a = analizzaPixels(copia, w, h, img.naturalWidth, img.naturalHeight)
    return { ...a, chiave, focaleAttesa, affidabile: !!(a.focale && focaleAttesa && Math.abs(a.focale - focaleAttesa) / focaleAttesa < 0.3) }
  })()
  if (chiave) cache.set(chiave, promessa)
  try { return await promessa } catch (e) { if (chiave) cache.delete(chiave); throw e }
}

export function scorda(chiave) { cache.delete(chiave) }

// ── geometria piana, in pixel dell'immagine 1920 × 1080 ──
const norma = (x, y) => Math.hypot(x, y) || 1
export const rettangolo = (a, b) => {
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1])
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
}
function linea(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = norma(dx, dy)
  const ux = dx / l, uy = dy / l
  return { x1: a[0], y1: a[1], x2: b[0], y2: b[1], ux, uy, len: l, a: -uy, b: ux, c: uy * a[0] - ux * a[1] }
}
export function intersezione(A, B) {
  const den = A.ux * B.uy - A.uy * B.ux
  if (Math.abs(den) < 0.02) return null // quasi parallele
  const t = ((B.x1 - A.x1) * B.uy - (B.y1 - A.y1) * B.ux) / den
  const x = A.x1 + A.ux * t, y = A.y1 + A.uy * t
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null
}
const distLinea = (p, L) => Math.abs(p[0] * L.a + p[1] * L.b + L.c)
const angoloFra = (A, B) => {
  const c = Math.abs(A.ux * B.uy - A.uy * B.ux)
  return Math.asin(Math.min(1, c)) * 180 / Math.PI
}

// quanto una riga può spiegare un lato: vicina lungo tutto il lato, quasi parallela, e abbastanza lunga
function candidato(lato, L, toll) {
  const al = angoloFra(lato, L)
  if (al > 11) return null
  if (L.len < Math.max(32, lato.len * 0.24)) return null
  const campioni = [0.08, 0.3, 0.5, 0.7, 0.92]
  let somma = 0
  for (const t of campioni) somma += distLinea([lato.x1 + lato.ux * lato.len * t, lato.y1 + lato.uy * lato.len * t], L)
  const medio = somma / campioni.length
  if (medio > toll) return null
  // quanto si sovrappongono, proiettati sulla stessa direzione
  const t0 = (L.x1 - lato.x1) * lato.ux + (L.y1 - lato.y1) * lato.uy
  const t1 = (L.x2 - lato.x1) * lato.ux + (L.y2 - lato.y1) * lato.uy
  const da = Math.min(t0, t1), a = Math.max(t0, t1)
  const sovrapp = Math.max(0, Math.min(a, lato.len) - Math.max(da, 0))
  const quota = sovrapp / Math.max(1, Math.min(lato.len, L.len))
  if (quota < 0.35) return null
  const punteggio = L.len * (1 - medio / toll) * (1 - al / 12) * (0.35 + 0.65 * Math.min(1, quota))
  return { L, medio, al, quota, punteggio }
}
function migliorRiga(lato, analisi, toll) {
  let meglio = null
  for (const l of analisi?.linee ?? []) {
    const L = linea([l.x1, l.y1], [l.x2, l.y2])
    const c = candidato(lato, L, toll)
    if (c && (!meglio || c.punteggio > meglio.punteggio)) meglio = c
  }
  return meglio
}
function lineaDaVp(vp, punto) {
  const dx = vp.x - punto[0], dy = vp.y - punto[1]
  if (Math.hypot(dx, dy) < 4) return null
  return linea(punto, [punto[0] + dx, punto[1] + dy])
}
function scegliFuga(analisi, verticale) {
  const ff = (analisi?.fughe ?? []).filter((f) => !!f.verticale === verticale)
  ff.sort((a, b) => (b.linee || 0) - (a.linee || 0))
  return ff[0] ?? null
}
const dentroQuadrilatero = (p, q) => {
  let s = 0
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length]
    const z = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    if (Math.abs(z) < 1e-9) continue
    if (s && Math.sign(z) !== s) return false
    s = Math.sign(z)
  }
  return true
}

// ── la prospettiva che c'è già: i muri segnati prima ──
// Ogni muro è un rettangolo vero visto dal telefono: i suoi lati orizzontali si incontrano nel punto di fuga
// orizzontale, quelli verticali in quello verticale. I muri paralleli hanno le stesse fughe: si raggruppano per
// orientamento e si tiene il muro più grande di ogni gruppo. Da lì si disegna un muro nuovo anche su una parete liscia,
// e si ricava la seconda direzione perpendicolare con la focale (le tre direzioni ortogonali hanno fughe ortogonali).
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unita = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const areaQuad = (q) => Math.abs(q.reduce((s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0)) / 2
function vpDelMuro(m, f) {
  const pi = piano(m, f)
  if (!pi) return null
  const P = (u, v) => { const q = porta(pi.H, u, v); return [q[0], q[1]] }
  const p00 = P(0, 0), p10 = P(1, 0), p01 = P(0, 1), p11 = P(1, 1)
  return { h: intersezione(linea(p00, p10), linea(p01, p11)), v: intersezione(linea(p00, p01), linea(p10, p11)), pi }
}
const valido = (vp) => vp && Number.isFinite(vp.x ?? vp[0]) && Number.isFinite(vp.y ?? vp[1]) && Math.abs(vp.x ?? vp[0]) < 40000 && Math.abs(vp.y ?? vp[1]) < 40000
function dedupVP(list, raggio = 260) {
  const out = []
  for (const p of list.sort((a, b) => (b.peso || 0) - (a.peso || 0))) {
    if (out.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < raggio)) continue
    out.push(p)
  }
  return out
}
function secondaFuga(H, V, f) {
  if (!H || !V || !(f > 0)) return null
  const cx = 960, cy = 540
  const a = [V.x - cx, V.y - cy], b = [H.x - cx, H.y - cy]
  const d = [a[0] - b[0], a[1] - b[1]], n = [-d[1], d[0]]
  const den = b[0] * n[0] + b[1] * n[1]
  if (Math.abs(den) < 1e-6) return null
  const kk = -(f * f) / den
  const x = cx + kk * n[0], y = cy + kk * n[1]
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 40000 || Math.abs(y) > 40000) return null
  return { x, y, peso: 0.1, derivata: true }
}
// `pareti` sono i muri già segnati; `f` la focale (M.f o quella della lente)
export function prospettivaDaMuri(pareti, f) {
  if (!Array.isArray(pareti) || !pareti.length || !(f > 0)) return null
  const gruppi = []
  for (const m of pareti) {
    const vp = vpDelMuro(m, f)
    if (!vp) continue
    const n = unita(cross(vp.pi.a, vp.pi.b)), area = areaQuad(m.punti)
    let g = gruppi.find((x) => Math.abs(dot(x.n, n)) > 0.965)
    if (!g) { g = { n, peso: 0, muro: m, area: 0 }; gruppi.push(g) }
    g.peso += area
    if (area > g.area) { g.area = area; g.muro = m; g.n = n }
  }
  const orizzontali = [], verticali = []
  for (const g of gruppi) {
    const vp = vpDelMuro(g.muro, f)
    if (!vp) continue
    if (valido(vp.h)) orizzontali.push({ x: vp.h[0], y: vp.h[1], peso: g.peso })
    if (valido(vp.v)) verticali.push({ x: vp.v[0], y: vp.v[1], peso: g.peso, verticale: true })
  }
  const H = dedupVP(orizzontali), V = dedupVP(verticali, 340)
  if (!H.length) return null
  const verticale = V[0] ?? null
  for (const h of H.slice()) {
    const h2 = secondaFuga(h, verticale, f)
    if (h2 && !H.some((q) => Math.hypot(q.x - h2.x, q.y - h2.y) < 260)) H.push(h2)
  }
  H.sort((a, b) => (b.peso || 0) - (a.peso || 0))
  let orizzonte = null
  if (H.length >= 2) {
    const [a, b] = H
    orizzonte = { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
  } else if (verticale) {
    // senza una seconda orizzontale non c'è un orizzonte vero: non lo inventiamo
  }
  return { orizzontali: H.slice(0, 3), verticale, focale: f, orizzonte, fonte: 'muri' }
}

// un rettangolo trascinato → il quadrilatero in prospettiva della direzione scelta (0 = la prima parete, 1 = l'altra)
export function quadDaProspettiva(punti, modello, indice = 0) {
  if (!modello || !Array.isArray(punti) || punti.length !== 4) return { punti, indice: 0 }
  const H = modello.orizzontali?.[indice] ?? modello.orizzontali?.[0], V = modello.verticale
  if (!H && !V) return { punti, indice: 0 }
  const lati = punti.map((p, i) => linea(p, punti[(i + 1) % 4]))
  const linee = lati.map((L, i) => {
    const vp = (i === 0 || i === 2) ? H : V
    if (!vp) return L
    const m = [punti[i][0] + (punti[(i + 1) % 4][0] - punti[i][0]) / 2, punti[i][1] + (punti[(i + 1) % 4][1] - punti[i][1]) / 2]
    return lineaDaVp(vp, m) ?? L
  })
  const nuovo = []
  for (let i = 0; i < 4; i++) {
    const p = intersezione(linee[(i + 3) % 4], linee[i])
    if (!p) return { punti, indice }
    nuovo.push(p)
  }
  if (!convesso(nuovo)) return { punti, indice }
  const centro = punti.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0])
  const raggio = Math.max(...punti.map((p) => Math.hypot(p[0] - centro[0], p[1] - centro[1])))
  if (nuovo.some((p) => Math.hypot(p[0] - centro[0], p[1] - centro[1]) > raggio * 3.4)) return { punti, indice }
  return { punti: nuovo, indice, H, V }
}
// la direzione che lascia il muro più vicino al rettangolo disegnato: così non devi scegliere a mano
export function quadMigliore(punti, modello) {
  if (!modello?.orizzontali?.length) return { punti, indice: 0, scarto: Infinity }
  let meglio = null
  for (let i = 0; i < modello.orizzontali.length; i++) {
    const q = quadDaProspettiva(punti, modello, i)
    if (q.punti === punti) continue
    const scarto = Math.max(...q.punti.map((p, j) => Math.hypot(p[0] - punti[j][0], p[1] - punti[j][1])))
    if (!meglio || scarto < meglio.scarto) meglio = { ...q, scarto }
  }
  return meglio ?? { punti, indice: 0, scarto: Infinity }
}

// Il rettangolo trascinato: ogni lato che ha una riga vera vicino ci si appoggia; gli altri restano quelli disegnati.
// Con meno di due lati agganciati non si tocca niente: un muro su una parete liscia è quello che hai disegnato.
export function agganciaQuad(punti, analisi, opz = {}) {
  const minimo = opz.minimoLati ?? 2
  if (!analisi || !Array.isArray(punti) || punti.length !== 4) return { punti, lati: [null, null, null, null], agganciati: 0, confidenza: 0 }
  const lati = punti.map((p, i) => linea(p, punti[(i + 1) % 4]))
  const dentro = (p) => p[0] >= 0 && p[0] <= 1920 && p[1] >= 0 && p[1] <= 1080 // (l'analisi è sempre della foto intera)
  const trovati = lati.map((L, i) => {
    // un lato che esce dall'inquadratura non ha righe da agganciare: la foto finisce prima
    const a = punti[i], b = punti[(i + 1) % 4]
    if (!dentro(a) || !dentro(b) || !dentro([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) return null
    const toll = Math.min(36, Math.max(12, L.len * 0.06))
    return migliorRiga(L, analisi, toll)
  })
  const agganciati = trovati.filter(Boolean).length
  if (agganciati < minimo) return { punti, lati: trovati, agganciati, confidenza: 0 }
  const linee = lati.map((L, i) => trovati[i]?.L ?? L)
  const nuovo = []
  for (let i = 0; i < 4; i++) {
    const p = intersezione(linee[(i + 3) % 4], linee[i])
    if (!p) return { punti, lati: trovati, agganciati: 0, confidenza: 0 }
    nuovo.push(p)
  }
  if (!nuovo.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])) || !convesso(nuovo)) return { punti, lati: trovati, agganciati: 0, confidenza: 0 }
  // non si allarga troppo: se un angolo scappa via, meglio il rettangolo disegnato
  const centro = punti.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0])
  const raggio = Math.max(...punti.map((p) => Math.hypot(p[0] - centro[0], p[1] - centro[1])))
  if (nuovo.some((p) => Math.hypot(p[0] - centro[0], p[1] - centro[1]) > raggio * 2.6)) return { punti, lati: trovati, agganciati: 0, confidenza: 0 }
  const confidenza = Math.min(1, trovati.reduce((s, t) => s + (t ? Math.min(1, t.punteggio / 260) : 0), 0) / 4)
  return { punti: nuovo, lati: trovati, agganciati, confidenza }
}

// «raddrizza»: i quattro lati passano per il punto di fuga giusto (le orizzontali per quello orizzontale, le verticali
// per quello verticale) e si incrociano. È la prospettiva della stanza, non quella disegnata a occhio.
export function raddrizzaQuad(punti, analisi, opz = {}) {
  if (!analisi || !Array.isArray(punti) || punti.length !== 4) return null
  const lati = punti.map((p, i) => linea(p, punti[(i + 1) % 4]))
  const fv = scegliFuga(analisi, true), fo = scegliFuga(analisi, false)
  const minimo = opz.minimoLinee ?? 5
  if (!fv || (fv.linee || 0) < minimo || (fv.errore ?? 99) > 7) return null // (senza una verticale vera non si raddrizza)
  if (!fo || (fo.linee || 0) < minimo || (fo.errore ?? 99) > 7) return null
  const linee = []
  for (let i = 0; i < 4; i++) {
    const verticale = i === 1 || i === 3
    const vp = verticale ? fv : fo
    const m = [punti[i][0] + (punti[(i + 1) % 4][0] - punti[i][0]) / 2, punti[i][1] + (punti[(i + 1) % 4][1] - punti[i][1]) / 2]
    const L = lineaDaVp(vp, m)
    // se la prospettiva girasse il lato di più di 18°, meglio non toccarlo
    if (!L || angoloFra(L, lati[i]) > 18) { linee.push(lati[i]); continue }
    linee.push(L)
  }
  const nuovo = []
  for (let i = 0; i < 4; i++) {
    const p = intersezione(linee[(i + 3) % 4], linee[i])
    if (!p) return null
    nuovo.push(p)
  }
  if (!convesso(nuovo)) return null
  const centro = punti.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0])
  const raggio = Math.max(...punti.map((p) => Math.hypot(p[0] - centro[0], p[1] - centro[1])))
  if (nuovo.some((p) => Math.hypot(p[0] - centro[0], p[1] - centro[1]) > raggio * 1.8)) return null
  return { punti: nuovo, focale: analisi.focale ?? null, fuga: fo ? 'orizzontale' : null }
}

// i punti dove due righe si incrociano o finiscono, vicini al mouse: servono al magnete dei quattro angoli
export function puntiVicini(analisi, x, y, raggio, massimo = 8) {
  if (!analisi?.linee?.length) return []
  const R = raggio, xx = x, yy = y
  const vicine = []
  for (const l of analisi.linee) {
    if (Math.min(l.x1, l.x2) - R <= xx && Math.max(l.x1, l.x2) + R >= xx && Math.min(l.y1, l.y2) - R <= yy && Math.max(l.y1, l.y2) + R >= yy) vicine.push(l)
  }
  const punti = []
  const aggiungi = (p) => {
    if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return
    const d = Math.hypot(p[0] - x, p[1] - y)
    if (d > R) return
    if (punti.some((q) => Math.hypot(q.x - p[0], q.y - p[1]) < 2.5)) return
    punti.push({ x: p[0], y: p[1], d })
  }
  for (const l of vicine) { aggiungi([l.x1, l.y1]); aggiungi([l.x2, l.y2]) }
  for (let i = 0; i < vicine.length; i++) {
    for (let j = i + 1; j < vicine.length; j++) {
      const A = linea([vicine[i].x1, vicine[i].y1], [vicine[i].x2, vicine[i].y2])
      const B = linea([vicine[j].x1, vicine[j].y1], [vicine[j].x2, vicine[j].y2])
      aggiungi(intersezione(A, B))
    }
  }
  punti.sort((a, b) => a.d - b.d)
  return punti.slice(0, massimo)
}

export function agganciaPunto(analisi, pt, raggio) {
  const p = puntiVicini(analisi, pt[0], pt[1], raggio, 1)[0]
  return p ? [p.x, p.y] : pt
}

export const dentro = dentroQuadrilatero

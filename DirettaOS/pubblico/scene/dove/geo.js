// «Dove vivo» · i mattoncini della geometria: si accumulano triangoli per materiale e alla fine si fa una mesh sola
// per materiale (poche chiamate di disegno). Coordinate del mondo: x est, y in alto, z nord (Babylon, mano sinistra).
// Un «telaio» porta le coordinate di un edificio (u lungo il lato lungo, v di traverso) nel mondo.
import { Mesh, VertexData, earcut } from '../lib/babylon/babylon.js'

export const RAD = Math.PI / 180
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

// ── quanto fine si disegna. 1 con la scheda video; senza (il WebGL lo fa il processore) si scende, e i cerchi hanno
// meno lati. dettaglio() si chiama prima di costruire ──
let FINE = 1
export const dettaglio = (k) => { FINE = k }
export const fine = () => FINE
// i lati di un cerchio di raggio r: tanti che la corda non si stacchi dall'arco più di «toll» (1,2 mm: a otto metri
// dalla camera è meno di un pixel). Così i cerchi e i mezzi cerchi sono lisci, mai a linea spezzata.
export function lati(r, min = 8, max = 96, toll = 0.0012) {
  const e = toll / FINE
  const n = e >= r ? min : Math.ceil(Math.PI / Math.acos(1 - e / r))
  return Math.max(Math.max(4, Math.round(min * Math.min(1, FINE))), Math.min(max, n))
}
// un arco liscio da a0 ad a1 (radianti) attorno a c, in 2D: i punti, estremi compresi
export function arcoPunti(c, r, a0, a1, n = null) {
  const k = n ?? Math.max(4, Math.ceil((lati(r, 16) * Math.abs(a1 - a0)) / (Math.PI * 2)))
  const out = []
  for (let i = 0; i <= k; i++) { const a = a0 + ((a1 - a0) * i) / k; out.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]) }
  return out
}
// una curva morbida (Catmull-Rom) per i punti dati, «per» campioni fra un punto e l'altro
export function curva(pts, per = 8) {
  const out = []
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t
      out.push(p1.map((_, j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)))
    }
  }
  out.push(pts.at(-1).slice())
  return out
}
// una spezzata con gli spigoli arrotondati (raggio r, archi lisci): per i pluviali, i tubi piegati
export function smussa(pts, r) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1]
    const u = norm(sub(a, b)), w = norm(sub(c, b))
    const la = Math.hypot(...sub(a, b)), lc = Math.hypot(...sub(c, b))
    const rr = Math.min(r, la * 0.45, lc * 0.45)
    const p = b.map((v, j) => v + u[j] * rr), q = b.map((v, j) => v + w[j] * rr)
    const ang = Math.acos(Math.max(-1, Math.min(1, punto(u, w))))
    const n = Math.max(2, Math.ceil(((Math.PI - ang) / Math.PI) * 24 * Math.min(1, FINE * 1.5)))
    for (let k = 0; k <= n; k++) { const t = k / n; out.push(p.map((v, j) => (1 - t) * (1 - t) * v + 2 * (1 - t) * t * b[j] + t * t * q[j])) }
  }
  out.push(pts.at(-1))
  return out
}
// i telai lungo una linea nello spazio (normale che non gira su se stessa): per tubi curvi e corpi
export function telai(sp, su0 = [0, 1, 0]) {
  const T = sp.map((p, i) => norm(sub(sp[Math.min(sp.length - 1, i + 1)], sp[Math.max(0, i - 1)])))
  let N = norm(sub(su0, T[0].map((v) => v * punto(su0, T[0]))))
  if (Math.hypot(...N) < 0.5 || !Number.isFinite(N[0])) N = norm(Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])
  const out = []
  for (let i = 0; i < sp.length; i++) {
    const t = T[i]
    N = norm(sub(N, t.map((v) => v * punto(N, t))))
    out.push({ p: sp[i], t, n: N, b: croce(t, N) })
  }
  return out
}

// il telaio di un edificio: centro (x, z) e angolo del lato lungo (da est verso nord)
export function telaio(cx, cz, ang) {
  const C = Math.cos(ang), S = Math.sin(ang)
  return {
    C, S, cx, cz, ang,
    p: (u, y, v) => [cx + u * C - v * S, y, cz + u * S + v * C], // un punto
    d: (du, dy, dv) => [du * C - dv * S, dy, du * S + dv * C], // una direzione
  }
}

export class Pezzi {
  constructor() { this.m = new Map() }
  di(mat) {
    let b = this.m.get(mat)
    if (!b) { b = { p: [], n: [], u: [], c: [], i: [], colori: false }; this.m.set(mat, b) }
    return b
  }
  // un triangolo con la normale voluta: l'ordine dei vertici si sistema da solo (in Babylon davanti = orario)
  tri(mat, a, b, c, n, ua = [0, 0], ub = [1, 0], uc = [1, 1], col = null) {
    const B = this.di(mat)
    if (punto(croce(sub(b, a), sub(c, a)), n) > 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub] }
    const k = B.p.length / 3
    B.p.push(...a, ...b, ...c)
    B.n.push(...n, ...n, ...n)
    B.u.push(...ua, ...ub, ...uc)
    if (col) { B.colori = true; B.c.push(...col, ...col, ...col) } else B.c.push(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1)
    B.i.push(k, k + 1, k + 2)
  }
  // un triangolo con una normale per vertice (le superfici curve lisce); il verso lo decide la loro somma
  triN(mat, a, b, c, na, nb, nc, ua = [0, 0], ub = [1, 0], uc = [1, 1], col = null) {
    const B = this.di(mat)
    const n = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]]
    if (punto(croce(sub(b, a), sub(c, a)), n) > 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [ub, uc] = [uc, ub] }
    const k = B.p.length / 3
    B.p.push(...a, ...b, ...c)
    B.n.push(...na, ...nb, ...nc)
    B.u.push(...ua, ...ub, ...uc)
    if (col) { B.colori = true; B.c.push(...col, ...col, ...col) } else B.c.push(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1)
    B.i.push(k, k + 1, k + 2)
  }
  quadN(mat, a, b, c, d, na, nb, nc, nd, uv = null, col = null) {
    uv = uv ?? [[0, 0], [1, 0], [1, 1], [0, 1]]
    this.triN(mat, a, b, c, na, nb, nc, uv[0], uv[1], uv[2], col)
    this.triN(mat, a, c, d, na, nc, nd, uv[0], uv[2], uv[3], col)
  }
  // ── una superficie liscia a griglia: righe di punti (i), tutte con le stesse colonne (j). giro: le colonne si chiudono
  // ad anello (tubi, corpi, superfici di rivoluzione). Le normali vengono dalla griglia (la somma delle facce attorno a
  // ogni punto): niente spigoli, niente linea spezzata. verso: un vettore verso cui guardano le normali; senza, guardano
  // via dal centro dei punti. col: un colore o una funzione (i, j) → [r, g, b, a] ──
  superficie(mat, R, { giro = false, verso = null, col = null, uv = null } = {}) {
    const nI = R.length, nJ = R[0].length, mJ = giro ? nJ : nJ - 1
    if (nI < 2 || nJ < 2) return
    const N = R.map((r) => r.map(() => [0, 0, 0]))
    for (let i = 0; i < nI - 1; i++) for (let j = 0; j < mJ; j++) {
      const j1 = (j + 1) % nJ
      const a = R[i][j], b = R[i + 1][j], c = R[i + 1][j1], d = R[i][j1]
      const f = croce(sub(c, a), sub(d, b))
      for (const q of [N[i][j], N[i + 1][j], N[i + 1][j1], N[i][j1]]) { q[0] += f[0]; q[1] += f[1]; q[2] += f[2] }
    }
    // i poli (una riga tutta nello stesso punto): una normale sola, la media
    for (let i = 0; i < nI; i++) {
      const r = R[i]
      let chiuso = true
      for (let j = 1; j < nJ && chiuso; j++) if (Math.abs(r[j][0] - r[0][0]) + Math.abs(r[j][1] - r[0][1]) + Math.abs(r[j][2] - r[0][2]) > 1e-7) chiuso = false
      if (!chiuso) continue
      const s = [0, 0, 0]
      for (const q of N[i]) { s[0] += q[0]; s[1] += q[1]; s[2] += q[2] }
      for (let j = 0; j < nJ; j++) N[i][j] = s.slice()
    }
    let s = 0
    if (verso) { for (const r of N) for (const q of r) s += punto(q, verso) }
    else {
      const c = [0, 0, 0]
      for (const r of R) for (const q of r) { c[0] += q[0]; c[1] += q[1]; c[2] += q[2] }
      c[0] /= nI * nJ; c[1] /= nI * nJ; c[2] /= nI * nJ
      for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) s += punto(N[i][j], sub(R[i][j], c))
    }
    const segno = s < 0 ? -1 : 1
    const B = this.di(mat)
    const base = B.p.length / 3, cols = giro ? nJ + 1 : nJ
    for (let i = 0; i < nI; i++) for (let jj = 0; jj < cols; jj++) {
      const j = jj % nJ
      const p = R[i][j], n = norm(N[i][j])
      B.p.push(p[0], p[1], p[2])
      B.n.push(n[0] * segno, n[1] * segno, n[2] * segno)
      const u = uv ? uv(i, jj) : [jj / mJ, i / (nI - 1)]
      B.u.push(u[0], u[1])
      const c = typeof col === 'function' ? col(i, j) : col
      if (c) { B.colori = true; B.c.push(c[0], c[1], c[2], c[3] ?? 1) } else B.c.push(1, 1, 1, 1)
    }
    for (let i = 0; i < nI - 1; i++) for (let j = 0; j < mJ; j++) {
      const a = base + i * cols + j, b = a + cols, c = b + 1, d = a + 1
      // (in Babylon davanti = orario: con le normali per i × j il giro giusto è a, c, b)
      if (segno > 0) B.i.push(a, c, b, a, d, c)
      else B.i.push(a, b, c, a, c, d)
    }
  }
  // una superficie di rivoluzione attorno a un asse verticale in (x, z): profilo [[raggio, y], ...] dal basso in su
  rivoluzione(mat, x, z, profilo, { n = null, y0 = 0, col = null, asse = null, verso = null } = {}) {
    const rMax = Math.max(...profilo.map((q) => q[0]))
    const k = n ?? lati(rMax, 12)
    const R = profilo.map(([r, y]) => { const riga = []; for (let j = 0; j < k; j++) { const a = (j / k) * Math.PI * 2; riga.push(asse ? asse(Math.cos(a) * r, y, Math.sin(a) * r) : [x + Math.cos(a) * r, y0 + y, z + Math.sin(a) * r]) } return riga })
    this.superficie(mat, R, { giro: true, col, verso })
  }
  // un corpo lungo una linea (Catmull-Rom liscia): sezioni ellittiche con i raggi raggi(t) → [rn, rb] (rn sulla normale,
  // rb di fianco). su: dove punta la normale all'inizio. Con raggio 0 agli estremi il corpo si chiude a punta o tondo.
  corpo(mat, pts, raggi, { per = 10, n = null, su = [0, 1, 0], col = null, uvM = null } = {}) {
    const sp = pts.length > 2 ? curva(pts, per) : pts
    const F = telai(sp, su)
    let L = 0
    const lung = [0]
    for (let i = 1; i < sp.length; i++) { L += Math.hypot(...sub(sp[i], sp[i - 1])); lung.push(L) }
    const rMax = Math.max(...lung.map((l) => Math.max(...raggi(l / (L || 1)))))
    const k = n ?? lati(rMax, 10)
    const R = F.map((f, i) => {
      const [rn, rb] = raggi(lung[i] / (L || 1))
      const riga = []
      for (let j = 0; j < k; j++) { const a = (j / k) * Math.PI * 2, c = Math.cos(a) * rn, s = Math.sin(a) * rb; riga.push([f.p[0] + f.n[0] * c + f.b[0] * s, f.p[1] + f.n[1] * c + f.b[1] * s, f.p[2] + f.n[2] * c + f.b[2] * s]) }
      return riga
    })
    this.superficie(mat, R, { giro: true, col: typeof col === 'function' ? (i) => col(lung[i] / (L || 1)) : col, uv: uvM ? (i, j) => [j / k, lung[i] / uvM] : null })
  }
  // un quadrilatero a, b, c, d in giro; uv opzionali, normale calcolata se manca
  quad(mat, a, b, c, d, n = null, uv = null, col = null) {
    n = n ?? norm(croce(sub(b, a), sub(d, a)))
    uv = uv ?? [[0, 0], [1, 0], [1, 1], [0, 1]]
    this.tri(mat, a, b, c, n, uv[0], uv[1], uv[2], col)
    this.tri(mat, a, c, d, n, uv[0], uv[2], uv[3], col)
  }
  // un poligono piano (anche concavo, anche con buchi): punti in 2D (s, t) e una funzione che li porta nel mondo
  piano(mat, contorno, buchi, a3d, n, uvDi = (s, t) => [s, t], col = null) {
    const flat = [], fori = []
    for (const q of contorno) flat.push(q[0], q[1])
    for (const h of buchi) { fori.push(flat.length / 2); for (const q of h) flat.push(q[0], q[1]) }
    const idx = earcut(flat, fori, 2)
    const P = [], U = []
    for (let i = 0; i < flat.length; i += 2) { P.push(a3d(flat[i], flat[i + 1])); U.push(uvDi(flat[i], flat[i + 1])) }
    for (let i = 0; i < idx.length; i += 3) this.tri(mat, P[idx[i]], P[idx[i + 1]], P[idx[i + 2]], n, U[idx[i]], U[idx[i + 1]], U[idx[i + 2]], col)
  }
  // una scatola nel telaio T: da u0 a u1, da y0 a y1, da v0 a v1; uv in metri; facce da saltare in «senza»
  scatola(mat, T, u0, u1, y0, y1, v0, v1, { senza = '', col = null, scala = 1 } = {}) {
    const P = (u, y, v) => T.p(u, y, v)
    const du = (u1 - u0) * scala, dy = (y1 - y0) * scala, dv = (v1 - v0) * scala
    if (!senza.includes('s')) this.quad(mat, P(u0, y1, v0), P(u1, y1, v0), P(u1, y1, v1), P(u0, y1, v1), [0, 1, 0], [[0, 0], [du, 0], [du, dv], [0, dv]], col)
    if (!senza.includes('g')) this.quad(mat, P(u0, y0, v0), P(u1, y0, v0), P(u1, y0, v1), P(u0, y0, v1), [0, -1, 0], [[0, 0], [du, 0], [du, dv], [0, dv]], col)
    if (!senza.includes('d')) this.quad(mat, P(u0, y0, v0), P(u1, y0, v0), P(u1, y1, v0), P(u0, y1, v0), T.d(0, 0, -1), [[0, 0], [du, 0], [du, dy], [0, dy]], col)
    if (!senza.includes('r')) this.quad(mat, P(u0, y0, v1), P(u1, y0, v1), P(u1, y1, v1), P(u0, y1, v1), T.d(0, 0, 1), [[0, 0], [du, 0], [du, dy], [0, dy]], col)
    if (!senza.includes('o')) this.quad(mat, P(u0, y0, v0), P(u0, y0, v1), P(u0, y1, v1), P(u0, y1, v0), T.d(-1, 0, 0), [[0, 0], [dv, 0], [dv, dy], [0, dy]], col)
    if (!senza.includes('e')) this.quad(mat, P(u1, y0, v0), P(u1, y0, v1), P(u1, y1, v1), P(u1, y1, v0), T.d(1, 0, 0), [[0, 0], [dv, 0], [dv, dy], [0, dy]], col)
  }
  // un tubo (tronchi, pluviali, ringhiere): da a a b, raggi ra → rb, n lati (senza: quanti ne servono per essere liscio)
  tubo(mat, a, b, ra, rb, nLati = null, { v0 = 0, v1 = 1, chiudi = false, col = null, min = 8 } = {}) {
    const lati_ = nLati ?? lati(Math.max(ra, rb), min)
    const ax = norm(sub(b, a))
    const ref = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const e1 = norm(croce(ax, ref)), e2 = croce(ax, e1)
    const anello = (c, r, k) => { const t = (k / lati_) * Math.PI * 2; const cs = Math.cos(t), sn = Math.sin(t); return { p: [c[0] + (e1[0] * cs + e2[0] * sn) * r, c[1] + (e1[1] * cs + e2[1] * sn) * r, c[2] + (e1[2] * cs + e2[2] * sn) * r], n: norm([e1[0] * cs + e2[0] * sn, e1[1] * cs + e2[1] * sn, e1[2] * cs + e2[2] * sn]) } }
    const B = this.di(mat)
    const base = B.p.length / 3
    for (let k = 0; k <= lati_; k++) {
      const p0 = anello(a, ra, k), p1 = anello(b, rb, k)
      B.p.push(...p0.p, ...p1.p); B.n.push(...p0.n, ...p1.n)
      B.u.push(k / lati_, v0, k / lati_, v1)
      const c = col ?? [1, 1, 1, 1]; if (col) B.colori = true
      B.c.push(...c, ...c)
    }
    for (let k = 0; k < lati_; k++) {
      const i0 = base + k * 2, i1 = i0 + 1, i2 = i0 + 2, i3 = i0 + 3
      // (in Babylon davanti = orario visto da fuori)
      B.i.push(i0, i1, i2, i1, i3, i2)
    }
    if (chiudi) { for (let k = 0; k < lati_; k++) { const q0 = anello(b, rb, k).p, q1 = anello(b, rb, k + 1).p; this.tri(mat, b, q0, q1, ax) } }
  }
  // tutte le mesh, una per materiale; materiali = { nome: materiale Babylon }. I vertici uguali (posto, normale, uv,
  // colore) si saldano: un quadrato sono 4 vertici, non 6, e la scheda video li calcola una volta sola (conta nei pezzi
  // copiati migliaia di volte, i coppi e gli alberi)
  mesh(scene, materiali, { ombre = null, ricevi = true, nome = 'pezzi' } = {}) {
    const out = []
    for (const [m, B] of this.m) {
      if (!B.i.length || !materiali[m]) continue
      const S = salda(B)
      const mesh = new Mesh(`${nome}-${m}`, scene)
      const vd = new VertexData()
      vd.positions = S.p; vd.normals = S.n; vd.uvs = S.u; vd.indices = S.i
      if (B.colori) vd.colors = S.c
      vd.applyToMesh(mesh, false)
      mesh.material = materiali[m]
      mesh.receiveShadows = ricevi
      mesh.isPickable = false
      mesh.freezeWorldMatrix()
      if (ombre) ombre(mesh, m)
      out.push(mesh)
    }
    return out
  }
}

// ── la saldatura: i vertici con gli stessi numeri (a meno di un decimo di millimetro) diventano uno ──
function salda(B) {
  const nv = B.p.length / 3, col = B.colori
  const P = new Float32Array(B.p.length), N = new Float32Array(B.n.length), U = new Float32Array(B.u.length), C = col ? new Float32Array(B.c.length) : null
  const Q = new Int32Array(nv * 12) // i numeri arrotondati di ogni vertice nuovo, per i confronti
  const mappa = new Map(), quale = new Uint32Array(nv), q = new Int32Array(12)
  let k = 0
  for (let v = 0; v < nv; v++) {
    for (let j = 0; j < 3; j++) { q[j] = Math.round(B.p[v * 3 + j] * 1e4); q[3 + j] = Math.round(B.n[v * 3 + j] * 1e3) }
    q[6] = Math.round(B.u[v * 2] * 1e4); q[7] = Math.round(B.u[v * 2 + 1] * 1e4)
    for (let j = 0; j < 4; j++) q[8 + j] = col ? Math.round(B.c[v * 4 + j] * 1e3) : 0
    let h = 0
    for (let j = 0; j < 12; j++) h = Math.imul(h ^ q[j], 0x9e3779b1) ^ (h >>> 15)
    let lista = mappa.get(h), trovato = -1
    if (lista) for (const w of lista) { let ok = true; for (let j = 0; j < 12 && ok; j++) ok = Q[w * 12 + j] === q[j]; if (ok) { trovato = w; break } }
    if (trovato < 0) {
      trovato = k++
      Q.set(q, trovato * 12)
      P.set(B.p.slice(v * 3, v * 3 + 3), trovato * 3); N.set(B.n.slice(v * 3, v * 3 + 3), trovato * 3); U.set(B.u.slice(v * 2, v * 2 + 2), trovato * 2)
      if (col) C.set(B.c.slice(v * 4, v * 4 + 4), trovato * 4)
      if (lista) lista.push(trovato); else mappa.set(h, [trovato])
    }
    quale[v] = trovato
  }
  const I = new Uint32Array(B.i.length)
  for (let i = 0; i < B.i.length; i++) I[i] = quale[B.i[i]]
  return { p: P.slice(0, k * 3), n: N.slice(0, k * 3), u: U.slice(0, k * 2), c: col ? C.slice(0, k * 4) : null, i: I }
}

// le aperture nei muri, in coordinate del muro (s lungo, y in alto)
export function rettangolo(s0, s1, y0, y1) { return [[s0, y0], [s1, y0], [s1, y1], [s0, y1]] }
// l'arco a tutto sesto: il mezzo cerchio ha tanti lati quanti ne servono a essere liscio (mai meno di 48)
export function arco(s0, s1, y0, yImposta, seg = null) {
  const r = (s1 - s0) / 2, c = (s0 + s1) / 2
  const n = seg ?? Math.max(Math.round(48 * Math.min(1, FINE * 1.5)), Math.ceil(lati(r, 16, 256) / 2))
  const out = [[s0, y0], [s1, y0], [s1, yImposta]]
  for (let k = 1; k < n; k++) { const a = (k / n) * Math.PI; out.push([c + Math.cos(a) * r, yImposta + Math.sin(a) * r]) }
  out.push([s0, yImposta])
  return out
}
// un contorno in 2D ristretto di d verso l'interno (spigoli a punta; sui tratti curvi resta liscio)
export function stringi(p, d) {
  let A = 0
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; A += p[i][0] * q[1] - q[0] * p[i][1] }
  const s = A > 0 ? 1 : -1
  return p.map((q, i) => {
    const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length]
    const l1 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, l2 = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1
    // (la normale verso l'interno di un giro antiorario è a sinistra)
    const n1 = [(-(q[1] - a[1]) / l1) * s, ((q[0] - a[0]) / l1) * s], n2 = [(-(b[1] - q[1]) / l2) * s, ((b[0] - q[0]) / l2) * s]
    let nx = n1[0] + n2[0], ny = n1[1] + n2[1]
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
    const c = Math.max(0.3, nx * n1[0] + ny * n1[1])
    return [q[0] + (nx * d) / c, q[1] + (ny * d) / c]
  })
}
// le facce di spessore lungo un contorno (sguinci, telai): da k0 a k1 in profondità, normali verso l'interno del
// contorno. Dove il contorno curva (meno di 30° fra un lato e l'altro) le normali si fondono: l'arco resta liscio.
export function sguinci(pz, P, d, c, k0, k1, mat, { fuori = false } = {}) {
  let A = 0
  for (let i = 0; i < c.length; i++) { const q = c[(i + 1) % c.length]; A += c[i][0] * q[1] - q[0] * c[i][1] }
  const s = (A > 0 ? 1 : -1) * (fuori ? -1 : 1)
  const N = c.map((p, k) => { const q = c[(k + 1) % c.length]; const es = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(es, ey) || 1; return [(-ey / el) * s, (es / el) * s] })
  const a3 = (n2) => norm([d[0] * n2[0], n2[1], d[2] * n2[0]])
  const liscio = (na, nb) => na[0] * nb[0] + na[1] * nb[1] > 0.866
  const prof = Math.abs(k1 - k0)
  for (let k = 0; k < c.length; k++) {
    const k2 = (k + 1) % c.length
    const p = c[k], q = c[k2]
    const ne = N[k], np = N[(k - 1 + c.length) % c.length], nq = N[k2]
    const na = liscio(np, ne) ? norm([...[np[0] + ne[0], np[1] + ne[1]], 0]).slice(0, 2) : ne
    const nb = liscio(ne, nq) ? norm([...[ne[0] + nq[0], ne[1] + nq[1]], 0]).slice(0, 2) : ne
    const lung = Math.hypot(q[0] - p[0], q[1] - p[1])
    pz.quadN(mat, P(p[0], p[1], k0), P(q[0], q[1], k0), P(q[0], q[1], k1), P(p[0], p[1], k1), a3(na), a3(nb), a3(nb), a3(na), [[0, 0], [lung, 0], [lung, prof], [0, prof]])
  }
}

// un muro con aperture. Il lato esterno sta sulla linea da A a B (punti [x, z] a terra), la normale «fuori» è a destra
// guardando da A verso B quando fuori = 1. profilo e aperture in (s, y). Le aperture devono stare dentro il profilo.
export function muro(pz, { A, B, fuori = 1, spessore = 0.3, profilo, aperture = [], mat, matDentro = mat, matSguincio = mat, y0 = 0 }) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1])
  const d = [(B[0] - A[0]) / L, 0, (B[1] - A[1]) / L]
  const n = [d[2] * fuori, 0, -d[0] * fuori] // a destra di A→B (x est, z nord: destra di nord è est)
  const P = (s, y, k = 0) => [A[0] + d[0] * s - n[0] * k, y0 + y, A[1] + d[2] * s - n[2] * k]
  const buchi = aperture.map((a) => a.contorno)
  pz.piano(mat, profilo, buchi, (s, y) => P(s, y), n, (s, y) => [s, y])
  pz.piano(matDentro, profilo, buchi, (s, y) => P(s, y, spessore), [-n[0], 0, -n[2]], (s, y) => [s, y])
  // gli sguinci delle aperture (lisci sugli archi)
  for (const a of aperture) sguinci(pz, P, d, a.contorno, 0, spessore, matSguincio)
  return { P, d, n, L }
}

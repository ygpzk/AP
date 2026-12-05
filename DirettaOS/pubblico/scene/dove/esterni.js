// «Dove vivo» · fuori casa: la fontana rialzata (il rettangolo col mezzo tondo, il bordo in cotto arrotondato, un getto
// solo in mezzo, l'airone grigio sull'angolo dentro e l'airone bianco sullo spigolo lontano), il pergolato con la vite,
// la rete lungo i campi (attorno ai fabbricati non ci sono reti), il cancello in fondo al viale, il Landini grigio con le
// ruote arancioni, i vasi di cotto.
import { Pezzi, norm, lati } from './geo.js'
import { viteSu } from './verde.js'
import { rng } from './tele.js'

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((v) => Math.pow(v, 2.2))
const senzaDup = (p) => (p.length > 1 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.05 ? p.slice(0, -1) : p)
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1] }; return a / 2 }
const dentroP = (p, poly) => { let d = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) d = !d } return d }
// un contorno spostato di d metri (fuori se d > 0), con gli spigoli a punta
function sposta(p, d) {
  const ccw = area(p) > 0 ? 1 : -1
  return p.map((q, i) => {
    const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length]
    const e1 = norm([q[0] - a[0], 0, q[1] - a[1]]), e2 = norm([b[0] - q[0], 0, b[1] - q[1]])
    const n1 = [e1[2] * ccw, -e1[0] * ccw], n2 = [e2[2] * ccw, -e2[0] * ccw]
    let nx = n1[0] + n2[0], ny = n1[1] + n2[1]
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
    const cos = Math.max(0.35, nx * n1[0] + ny * n1[1])
    return [q[0] + (nx * d) / cos, q[1] + (ny * d) / cos]
  })
}
// ── un profilo (o fuori dal contorno, y, normale [fuori, su]) tirato lungo un contorno chiuso: muri, bordi arrotondati.
// Lungo il contorno le normali si fondono dove gira poco (il mezzo tondo è liscio), restano vive sugli spigoli ──
function spazza(pz, mat, poly, prof, { col = null } = {}) {
  const ccw = area(poly) > 0 ? 1 : -1, n = poly.length
  const anelli = prof.map(([o]) => sposta(poly, o))
  const fuori = poly.map((q, i) => { const b = poly[(i + 1) % n]; const e = norm([b[0] - q[0], 0, b[1] - q[1]]); return [e[2] * ccw, -e[0] * ccw] })
  const liscio = (a, b) => a[0] * b[0] + a[1] * b[1] > 0.866
  const media = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l] }
  let s = 0
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n
    const fe = fuori[i], fp = fuori[(i - 1 + n) % n], fq = fuori[i2]
    const fa = liscio(fp, fe) ? media(fp, fe) : fe, fb = liscio(fe, fq) ? media(fe, fq) : fe
    const L = Math.hypot(poly[i2][0] - poly[i][0], poly[i2][1] - poly[i][1])
    for (let k = 0; k < prof.length - 1; k++) {
      const [, y0, m0] = prof[k], [, y1, m1] = prof[k + 1]
      const N = (f, m) => norm([f[0] * m[0], m[1], f[1] * m[0]])
      const a0 = anelli[k][i], b0 = anelli[k][i2], a1 = anelli[k + 1][i], b1 = anelli[k + 1][i2]
      pz.quadN(mat, [a0[0], y0, a0[1]], [b0[0], y0, b0[1]], [b1[0], y1, b1[1]], [a1[0], y1, a1[1]], N(fa, m0), N(fb, m0), N(fb, m1), N(fa, m1), [[s, y0], [s + L, y0], [s + L, y1], [s, y1]], col)
    }
    s += L
  }
}
// i punti di un cerchio (Kasa: minimi quadrati)
function cerchio(pts) {
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0
  for (const [x, y] of pts) { const z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sxz += x * z; syz += y * z; sz += z }
  const M = [[sxx, sxy, sx, sxz], [sxy, syy, sy, syz], [sx, sy, pts.length, sz]]
  for (let i = 0; i < 3; i++) { for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k < 4; k++) M[r][k] -= f * M[i][k] } }
  const cx = M[0][3] / M[0][0] / 2, cy = M[1][3] / M[1][1] / 2
  return { c: [cx, cy], r: Math.sqrt(M[2][3] / M[2][2] + cx * cx + cy * cy) }
}

// ── la fontana dal rilievo: un rettangolo (i quattro spigoli) e, su un lato lungo, un mezzo tondo vero. Il rilievo lo dà
// con sei punti (una linea spezzata): qui si ricava il cerchio che passa meglio per quei punti (raggio 2,56 m, centro sul
// lato) e lo si ridisegna liscio ──
export function contornoFontana(D) {
  const p = senzaDup(D.fonte.p)
  // il lato col tondo: fra due spigoli del rettangolo, quello coi punti che escono di più dalla retta
  let lato = null
  for (let i = 0; i < p.length; i++) for (let j = i + 3; j < p.length; j++) {
    const a = p[i], b = p[j], L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 6) continue
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]
    const fra = p.slice(i + 1, j)
    const fuori = fra.map((q) => (q[0] - a[0]) * -d[1] + (q[1] - a[1]) * d[0])
    // (il tondo parte e finisce sul lato, e tutto il resto sta dalla stessa parte: così le diagonali non valgono)
    if (Math.abs(fuori[0]) > 0.15 || Math.abs(fuori.at(-1)) > 0.15) continue
    const staccati = fuori.filter((v) => Math.abs(v) > 0.15)
    if (!staccati.length || !(staccati.every((v) => v > 0) || staccati.every((v) => v < 0))) continue
    const max = Math.max(...fuori.map(Math.abs))
    if (max > 1.2 && (!lato || max > lato.max)) lato = { i, j, a, b, L, d, fra, max, verso: Math.sign(staccati[0]) }
  }
  if (!lato) return { contorno: p, rettangolo: p, centroTondo: null }
  const { a, d, L, fra, verso } = lato
  const f = cerchio(fra)
  // il centro sul lato, il raggio dal cerchio
  const tc = Math.max(f.r, Math.min(L - f.r, (f.c[0] - a[0]) * d[0] + (f.c[1] - a[1]) * d[1]))
  const c = [a[0] + d[0] * tc, a[1] + d[1] * tc], R = f.r
  const nrm = [-d[1] * verso, d[0] * verso] // verso il fuori del tondo
  const segm = Math.max(96, Math.ceil(lati(R, 16, 512) / 2))
  const tondo = []
  for (let k = 0; k <= segm; k++) {
    const g = Math.PI * (k / segm)
    tondo.push([c[0] - d[0] * R * Math.cos(g) + nrm[0] * R * Math.sin(g), c[1] - d[1] * R * Math.cos(g) + nrm[1] * R * Math.sin(g)])
  }
  const contorno = [...p.slice(0, lato.i + 1), ...tondo, ...p.slice(lato.j)]
  const rettangolo = [...p.slice(0, lato.i + 1), ...p.slice(lato.j)]
  return { contorno, rettangolo, centroTondo: c, R, inizio: lato.i + 1, fine: lato.i + 1 + segm }
}

export function costruisciEsterni(D, T, sta) {
  const pz = new Pezzi()
  const r = rng(555)
  const getti = [], lanterne = []

  // ── la fontana: muretto di cemento alto 62 cm sopra lo zoccolo, bordo in cotto arrotondato, l'acqua azzurra ──
  const F = contornoFontana(D)
  const fonte = F.contorno
  {
    const h = 0.62, sporto = 0.06, dentro = -0.34, R = 0.03
    // lo zoccolo di cemento a terra (25 cm, 4 cm sopra il prato, col bordo tondo)
    const zoc = []
    for (let k = 0; k <= 6; k++) { const g = (k / 6) * (Math.PI / 2); zoc.push([0.25 - 0.02 + Math.sin(g) * 0.02, 0.02 + Math.cos(g) * 0.02, [Math.sin(g), Math.cos(g)]]) }
    zoc.push([0.25, -0.04, [1, 0]])
    pz.piano('cemento', sposta(fonte, 0.23), [fonte.slice().reverse()], (x, y) => [x, 0.04, y], [0, 1, 0], (x, y) => [x, y])
    spazza(pz, 'cemento', fonte, zoc)
    // il muretto
    spazza(pz, 'cemento', fonte, [[0, h, [1, 0]], [0, 0.03, [1, 0]]])
    // il bordo in cotto: sopra piatto, fuori il toro (un quarto di tondo), sotto lo sporto
    const toro = []
    for (let k = 0; k <= 8; k++) { const g = (k / 8) * (Math.PI / 2); toro.push([sporto - R + Math.sin(g) * R, h + 0.07 - R + Math.cos(g) * R, [Math.sin(g), Math.cos(g)]]) }
    toro.push([sporto, h, [1, 0]], [sporto, h, [0, -1]], [0, h, [0, -1]])
    spazza(pz, 'cotto', fonte, toro)
    pz.piano('cotto', sposta(fonte, sporto - R), [sposta(fonte, dentro + 0.02).reverse()], (x, y) => [x, h + 0.07, y], [0, 1, 0], (x, y) => [x, y])
    // dentro: lo spigolo tondo del cotto e le piastrelle fin sotto l'acqua
    const spigolo = []
    for (let k = 0; k <= 4; k++) { const g = (k / 4) * (Math.PI / 2); spigolo.push([dentro + 0.02 - Math.sin(g) * 0.02, h + 0.05 + Math.cos(g) * 0.02, [-Math.sin(g), Math.cos(g)]]) }
    spazza(pz, 'cotto', fonte, spigolo)
    spazza(pz, 'piastrelle', fonte, [[dentro, h + 0.05, [-1, 0]], [dentro, h - 0.25, [-1, 0]]])
    pz.piano('acquaPiscina', sposta(fonte, dentro), [], (x, y) => [x, h - 0.1, y], [0, 1, 0], (x, y) => [x / 3, y / 3])
    // un getto solo, in mezzo al rettangolo, con l'ugello d'ottone appena fuori dall'acqua
    const rt = F.rettangolo
    const c = [rt.reduce((s, q) => s + q[0], 0) / rt.length, rt.reduce((s, q) => s + q[1], 0) / rt.length]
    getti.push([c[0], h - 0.04, c[1]])
    pz.rivoluzione('ugello', c[0], c[1], [[0.035, -0.12], [0.035, 0.0], [0.03, 0.03], [0.018, 0.05], [0.012, 0.06], [0, 0.06]], { y0: h - 0.1 })
    // gli aironi: il grigio sull'angolo dentro, dove il tondo si stacca dal lato; il bianco sullo spigolo lontano
    const mezzo = sposta(fonte, (sporto + dentro) / 2)
    const pG = mezzo[F.inizio ?? 1]
    airone(pz, pG[0], h + 0.07, pG[1], Math.atan2(c[1] - pG[1], c[0] - pG[0]) + 0.5, 'grigio')
    // (lo spigolo del rettangolo più lontano dall'airone grigio: nelle foto, guardando da est, è quello in fondo a sinistra)
    let lontano = 0, dMax = -1
    fonte.forEach((q, i) => { if (F.centroTondo && i >= F.inizio && i <= F.fine) return; const dd = Math.hypot(q[0] - pG[0], q[1] - pG[1]); if (dd > dMax) { dMax = dd; lontano = i } })
    const pB = mezzo[lontano]
    airone(pz, pB[0], h + 0.07, pB[1], Math.atan2(c[1] - pB[1], c[0] - pB[0]) + Math.PI * 0.75, 'bianco')
  }

  // ── il pergolato con la vite, sul lato ovest dell'ala a due piani ──
  {
    const u0 = -20.6, u1 = -14.05, v0 = -2.2, v1 = 4.6, alto = 2.65 // (u1: il muro ovest dal CAD è a −14,00)
    const punti = []
    for (const u of [u0, (u0 + u1) / 2, u1 - 0.1]) for (const v of [v0, (v0 + v1) / 2, v1]) {
      if (u > u1 - 0.2 && Math.abs(v - (v0 + v1) / 2) < 0.1) continue
      pz.scatola('legno', T, u - 0.08, u + 0.08, 0, alto, v - 0.08, v + 0.08, { senza: 'g' })
    }
    for (const u of [u0, (u0 + u1) / 2, u1 - 0.1]) pz.scatola('legno', T, u - 0.09, u + 0.09, alto, alto + 0.2, v0 - 0.4, v1 + 0.4)
    for (let v = v0 - 0.2; v <= v1 + 0.21; v += 0.55) pz.scatola('legno', T, u0 - 0.45, u1 + 0.05, alto + 0.2, alto + 0.3, v - 0.04, v + 0.04)
    for (let u = u0 - 0.3; u < u1; u += 0.45) for (let v = v0 - 0.2; v < v1 + 0.3; v += 0.45) punti.push(T.p(u + r() * 0.3, alto + 0.3, v + r() * 0.3))
    // i tralci che salgono sui pali
    for (const v of [v0, v1]) pz.corpo('legno', [T.p(u0, 0, v + 0.1), T.p(u0 + 0.12, alto * 0.45, v + 0.16), T.p(u0 + 0.05, alto * 0.8, v + 0.1), T.p(u0 + 0.2, alto + 0.32, v + 0.15)], (t) => [0.05 - t * 0.025, 0.05 - t * 0.025])
    viteSu(pz, punti, sta, r)
    // un tavolo sotto
    pz.scatola('legno', T, -18.6, -16.4, 0.72, 0.78, 0.4, 1.4)
    for (const [u, v] of [[-18.5, 0.5], [-16.5, 0.5], [-18.5, 1.3], [-16.5, 1.3]]) pz.scatola('legno', T, u - 0.04, u + 0.04, 0, 0.72, v - 0.04, v + 0.04)
  }

  // ── le reti: pali grigi ogni 2,5 m e la maglia a rombi. Solo quelle lungo i campi: le linee del rilievo che girano
  // attorno a un fabbricato (casa, rimessa) non ci sono ──
  const fabbricati = Object.values(D.case).map((c) => c.centro)
  for (const linea of D.recinzioni) {
    if (linea.length > 2 && fabbricati.some((c) => dentroP(c, linea))) continue
    for (let i = 0; i < linea.length - 1; i++) {
      const a = linea[i], b = linea[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1])
      const n = Math.max(1, Math.round(L / 2.5))
      for (let k = 0; k <= n; k++) { const t = k / n; const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; pz.tubo('palo', [x, -0.1, y], [x, 1.72, y], 0.03, 0.03, null, { chiudi: true }) }
      const nn = norm([b[1] - a[1], 0, -(b[0] - a[0])])
      pz.quad('rete', [a[0], 0.05, a[1]], [b[0], 0.05, b[1]], [b[0], 1.65, b[1]], [a[0], 1.65, a[1]], nn, [[0, 0], [L / 0.8, 0], [L / 0.8, 1.6 / 0.8], [0, 1.6 / 0.8]])
      pz.tubo('palo', [a[0], 1.65, a[1]], [b[0], 1.65, b[1]], 0.018, 0.018)
    }
  }

  // ── il cancello in fondo al viale: pilastri di cemento col cappello, cancello scorrevole a lance ──
  {
    const A = [16.0, 28.1], B = [20.4, 28.5]
    const d = norm([B[0] - A[0], 0, B[1] - A[1]]), n = [d[2], 0, -d[0]]
    for (const p of [A, B]) {
      const P = (x, y, z) => [p[0] + d[0] * x + n[0] * z, y, p[1] + d[2] * x + n[2] * z]
      for (const [s, y0, y1] of [[0.24, 0, 2.15], [0.3, 2.15, 2.3]]) {
        const q = (x, y, z) => P(x * s, y, z * s)
        pz.quad('cemento', q(-1, y0, -1), q(1, y0, -1), q(1, y1, -1), q(-1, y1, -1), [-n[0], 0, -n[2]], [[0, 0], [0.5, 0], [0.5, y1 - y0], [0, y1 - y0]])
        pz.quad('cemento', q(-1, y0, 1), q(1, y0, 1), q(1, y1, 1), q(-1, y1, 1), n, [[0, 0], [0.5, 0], [0.5, y1 - y0], [0, y1 - y0]])
        pz.quad('cemento', q(-1, y0, -1), q(-1, y0, 1), q(-1, y1, 1), q(-1, y1, -1), [-d[0], 0, -d[2]], [[0, 0], [0.5, 0], [0.5, y1 - y0], [0, y1 - y0]])
        pz.quad('cemento', q(1, y0, -1), q(1, y0, 1), q(1, y1, 1), q(1, y1, -1), d, [[0, 0], [0.5, 0], [0.5, y1 - y0], [0, y1 - y0]])
        pz.quad('cemento', q(-1, y1, -1), q(1, y1, -1), q(1, y1, 1), q(-1, y1, 1), [0, 1, 0], [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]])
      }
    }
    const L = Math.hypot(B[0] - A[0], B[1] - A[1])
    const P = (s, y) => [A[0] + d[0] * s, y, A[1] + d[2] * s]
    for (const y of [0.12, 0.55, 1.55]) pz.tubo('cancello', P(0.25, y), P(L - 0.25, y), 0.03, 0.03)
    for (let s = 0.32; s < L - 0.25; s += 0.13) { pz.tubo('cancello', P(s, 0.1), P(s, 1.72), 0.013, 0.013); pz.tubo('cancello', P(s, 1.72), P(s, 1.84), 0.03, 0.002) }
  }

  // ── il Landini: grigio, ruote arancioni, davanti all'arco del capannone ──
  trattore(pz, T, 2.2, -16.4, -0.15)

  // ── i vasi di cotto (sul marciapiede e sotto il portico): tondi, col labbro, la terra dentro ──
  for (const [u, v] of [[-12.4, -3.05], [-10.7, -3.05], [-0.95, -2.95], [0.95, -2.95], [10.6, -3.0]]) {
    const p = T.p(u, 0, v)
    pz.rivoluzione('cotto', p[0], p[2], [[0, 0], [0.16, 0], [0.175, 0.012], [0.2, 0.15], [0.235, 0.38], [0.255, 0.46], [0.285, 0.48], [0.29, 0.51], [0.28, 0.54], [0.25, 0.545], [0.24, 0.52], [0.235, 0.5], [0, 0.5]], { y0: 0.05, col: (i) => (i >= 11 ? [0.12, 0.09, 0.07, 1] : [1, 1, 1, 1]) })
  }
  return { pz, getti, lanterne }
}

// ── gli aironi di metallo, come nelle foto: in piedi su una base tonda, il collo a S, il becco a pugnale, le ali chiuse.
// Il grigio (airone cenerino: ciuffo nero, collo chiaro, ali scure) e il bianco (airone bianco: più alto e sottile,
// becco giallo, zampe nere). Corpi lisci, tirati lungo curve, centinaia di poligoni l'uno ──
function airone(pz, x, y, z, ang, tipo) {
  const c = Math.cos(ang), s = Math.sin(ang)
  const P = ([a, h, b]) => [x + a * c - b * s, y + h, z + a * s + b * c]
  const bianco = tipo === 'bianco'
  const mat = bianco ? 'aironeBianco' : 'airone'
  const C = bianco
    ? { corpo: 0xf2f0ea, ali: 0xe6e4dc, collo: 0xf4f2ec, testa: 0xf4f2ec, becco: 0xd9ad2e, zampe: 0x242424, occhio: 0x1a1a1a, base: 0x4a4a48 }
    : { corpo: 0x8a9196, ali: 0x5f666c, collo: 0xb9bec1, testa: 0xd5d8d9, becco: 0xb49249, zampe: 0x55524c, occhio: 0x111111, ciuffo: 0x26292b, base: 0x3f4244 }
  const col = (h) => [...lin(h), 1]
  const k = bianco ? 1.08 : 1 // il bianco è più alto
  const H = (p) => [p[0], p[1] * k, p[2]]
  // la base: un disco tondo col bordo smussato
  pz.rivoluzione(mat, 0, 0, [[0, 0], [0.1, 0], [0.106, 0.004], [0.106, 0.012], [0.1, 0.017], [0, 0.017]], { asse: (a, h, b) => P([a, h, b]), col: col(C.base) })
  // le zampe: dal piede al ginocchio (all'indietro), su fino al corpo, con la coscia piumata
  for (const b of [-0.032, 0.032]) {
    const piede = [0.0, 0.017, b]
    pz.corpo(mat, [piede, [0.02, 0.13 * k, b * 0.95], H([0.012, 0.23, b * 0.9]), H([-0.012, 0.33, b * 0.75]), H([-0.03, 0.43, b * 0.55])].map(P),
      (t) => { const r = 0.0075 + Math.exp(-(((t - 0.52) / 0.06) ** 2)) * 0.003 + Math.max(0, (t - 0.62) / 0.38) * 0.017; return [r, r] }, { per: 6, col: col(C.zampe) })
    // le dita: tre avanti, una indietro
    for (const [g, l] of [[-0.5, 0.075], [0, 0.085], [0.5, 0.075], [Math.PI, 0.04]]) {
      const e = [piede[0] + Math.cos(g) * l, 0.019, piede[2] + Math.sin(g) * l * 0.8]
      const m = [(piede[0] + e[0]) / 2, 0.022, (piede[2] + e[2]) / 2]
      pz.corpo(mat, [piede, m, e].map(P), (t) => { const r = 0.006 * (1 - t * 0.85); return [r * 0.8, r] }, { per: 4, col: col(C.zampe) })
    }
  }
  // il corpo: dalla punta della coda (le ali chiuse) al petto, inclinato
  const forma = (t, rn, rb) => { const f = t < 0.55 ? Math.pow(Math.sin(((t / 0.55) * Math.PI) / 2), 0.7) : 1 - 0.52 * ((t - 0.55) / 0.45) ** 2; return [rn * f, rb * f] }
  const RB = bianco ? 0.86 : 1
  pz.corpo(mat, [[-0.25, 0.4, 0], [-0.13, 0.45, 0], [-0.01, 0.52, 0], [0.075, 0.6, 0]].map(H).map(P), (t) => forma(t, 0.086 * RB, 0.07 * RB), { per: 10, col: col(C.corpo) })
  // le ali chiuse sui fianchi, appena fuori dal corpo
  for (const sb of [-1, 1]) {
    pz.corpo(mat, [[0.07, 0.6, 0.042 * sb], [-0.02, 0.545, 0.062 * sb * RB], [-0.13, 0.47, 0.052 * sb * RB], [-0.27, 0.395, 0.014 * sb]].map(H).map(P),
      (t) => { const rn = 0.064 * RB * Math.min(1, 0.45 + t * 2.2) * Math.pow(1 - t, 0.8); return [rn, 0.016 * (1 - 0.7 * t) + 0.002] }, { per: 10, col: col(C.ali) })
  }
  // il collo a S: dal petto su, indietro, poi avanti fino alla testa
  const collo = bianco
    ? [[0.04, 0.565, 0], [0.085, 0.665, 0], [0.05, 0.775, 0], [0.065, 0.875, 0], [0.12, 0.93, 0]]
    : [[0.04, 0.56, 0], [0.09, 0.655, 0], [0.06, 0.74, 0], [0.08, 0.815, 0], [0.13, 0.86, 0]]
  pz.corpo(mat, collo.map(P), (t) => { const r = t < 0.25 ? 0.046 - (t / 0.25) * 0.016 : 0.03 - (t - 0.25) * 0.012; return [r * 1.08 * RB, r * RB] }, { per: 10, col: col(C.collo) })
  // la testa: un ellissoide, poi il becco lungo e appuntito
  const [hx, hy] = [collo.at(-1)[0], collo.at(-1)[1]]
  pz.corpo(mat, [[hx - 0.035, hy + 0.004, 0], [hx + 0.005, hy + 0.01, 0], [hx + 0.045, hy + 0.004, 0]].map(P), (t) => { const e = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); return [0.027 * e, 0.023 * e] }, { per: 8, col: col(C.testa) })
  const lb = bianco ? 0.17 : 0.155
  pz.corpo(mat, [[hx + 0.03, hy + 0.003, 0], [hx + 0.03 + lb * 0.5, hy - 0.004, 0], [hx + 0.03 + lb, hy - 0.012, 0]].map(P), (t) => { const r = Math.pow(1 - t, 0.85); return [0.0125 * r, 0.0095 * r] }, { per: 8, col: col(C.becco) })
  // gli occhi
  for (const sb of [-1, 1]) pz.corpo(mat, [[hx + 0.018, hy + 0.014, 0.0205 * sb], [hx + 0.024, hy + 0.014, 0.0215 * sb], [hx + 0.03, hy + 0.014, 0.0205 * sb]].map(P), (t) => { const e = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); return [0.0055 * e, 0.0055 * e] }, { per: 3, n: 12, col: col(C.occhio) })
  // il ciuffo nero del cenerino, che scende dalla nuca
  if (!bianco) pz.corpo(mat, [[hx - 0.02, hy + 0.02, 0], [hx - 0.07, hy + 0.012, 0], [hx - 0.13, hy - 0.006, 0]].map(P), (t) => { const r = 0.007 * (1 - t); return [r, r * 0.6] }, { per: 6, col: col(C.ciuffo) })
}

// ── il Landini: carrozzeria a scatole, ruote lisce (gomme tonde coi tasselli, cerchi arancioni col mozzo) ──
function trattore(pz, T, u, v, rot) {
  const c = Math.cos(rot), s = Math.sin(rot)
  const P = (a, h, b) => T.p(u + a * c - b * s, h, v + a * s + b * c)
  const box = (m, a0, a1, h0, h1, b0, b1) => {
    const q = (a, h, b) => P(a, h, b)
    const n = (x, y, z) => norm(T.d(x * c - z * s, y, x * s + z * c))
    pz.quad(m, q(a0, h1, b0), q(a1, h1, b0), q(a1, h1, b1), q(a0, h1, b1), [0, 1, 0])
    pz.quad(m, q(a0, h0, b0), q(a1, h0, b0), q(a1, h1, b0), q(a0, h1, b0), n(0, 0, -1))
    pz.quad(m, q(a0, h0, b1), q(a1, h0, b1), q(a1, h1, b1), q(a0, h1, b1), n(0, 0, 1))
    pz.quad(m, q(a0, h0, b0), q(a0, h0, b1), q(a0, h1, b1), q(a0, h1, b0), n(-1, 0, 0))
    pz.quad(m, q(a1, h0, b0), q(a1, h0, b1), q(a1, h1, b1), q(a1, h1, b0), n(1, 0, 0))
  }
  // muso a +a: cofano, radiatore, sedile dietro
  box('trattore', -0.4, 1.55, 0.55, 1.18, -0.34, 0.34)
  box('trattore', 1.5, 1.68, 0.5, 1.2, -0.36, 0.36)
  box('scuro', 1.68, 1.7, 0.6, 1.12, -0.3, 0.3)
  box('trattore', -1.0, -0.35, 0.45, 0.9, -0.42, 0.42)
  box('scuro', -0.95, -0.55, 1.05, 1.15, -0.25, 0.25)
  pz.tubo('scuro', P(-0.75, 0.9, 0), P(-0.75, 1.05, 0), 0.05, 0.05)
  pz.tubo('scuro', P(-0.2, 1.1, 0), P(-0.45, 1.45, 0), 0.02, 0.02)
  pz.tubo('scuro', P(-0.45, 1.45, -0.18), P(-0.45, 1.45, 0.18), 0.02, 0.02)
  pz.tubo('scuro', P(1.1, 1.18, 0.22), P(1.1, 1.85, 0.22), 0.04, 0.04, null, { chiudi: true })
  // le ruote: dietro grandi, davanti piccole
  for (const [a, b, rr, w] of [[-0.75, -0.66, 0.66, 0.34], [-0.75, 0.66, 0.66, 0.34], [1.2, -0.5, 0.4, 0.2], [1.2, 0.5, 0.4, 0.2]]) {
    const sg = Math.sign(b)
    // (asse della ruota: y del profilo lungo b, verso fuori; x e z girano attorno)
    const ax = (x, y, z) => P(a + x, rr + z, b + y * sg)
    const O = ax(0, 0, 0), dir = (x, y, z) => norm(sub3(ax(x, y, z), O))
    const n = lati(rr, 24, 160)
    // la gomma: il fianco, la spalla tonda, il battistrada, l'altra spalla, l'altro fianco
    const R2 = Math.min(0.07, w * 0.3), prof = [[rr * 0.63, -w / 2]]
    for (let k = 0; k <= 8; k++) { const t = (k / 8) * (Math.PI / 2); prof.push([rr - R2 + Math.sin(t) * R2, -w / 2 + R2 - Math.cos(t) * R2]) }
    for (let k = 0; k <= 8; k++) { const t = (k / 8) * (Math.PI / 2); prof.push([rr - R2 + Math.cos(t) * R2, w / 2 - R2 + Math.sin(t) * R2]) }
    prof.push([rr * 0.63, w / 2])
    pz.rivoluzione('gomma', 0, 0, prof, { n, asse: ax })
    // i tasselli a spina di pesce sul battistrada: blocchetti alti 3,5 cm, metà da una parte e metà dall'altra
    const nt = Math.round((rr * 2 * Math.PI) / 0.16), lw = 0.022 / rr
    for (let i = 0; i < nt; i++) {
      const g0 = (i / nt) * Math.PI * 2, lato = i % 2 ? 1 : -1
      const y0 = 0.02 * lato, y1 = (w / 2 - 0.03) * lato, g1 = g0 + (0.06 * lato) / rr
      const q = (R, gg, y) => ax(Math.cos(gg) * R, y, Math.sin(gg) * R)
      const R0 = rr - 0.01, R1 = rr + 0.035
      const rad = dir(Math.cos((g0 + g1) / 2), 0, Math.sin((g0 + g1) / 2))
      pz.quad('gomma', q(R1, g0 - lw, y0), q(R1, g1 - lw, y1), q(R1, g1 + lw, y1), q(R1, g0 + lw, y0), rad)
      for (const e of [-1, 1]) {
        const gm = (g0 + g1) / 2 + e * lw
        pz.quad('gomma', q(R0, g0 + e * lw, y0), q(R0, g1 + e * lw, y1), q(R1, g1 + e * lw, y1), q(R1, g0 + e * lw, y0), dir(-Math.sin(gm) * e, 0, Math.cos(gm) * e))
      }
      pz.quad('gomma', q(R0, g1 - lw, y1), q(R0, g1 + lw, y1), q(R1, g1 + lw, y1), q(R1, g1 - lw, y1), dir(0, lato, 0))
    }
    // il cerchio arancione: disco col bordo e il mozzo
    pz.rivoluzione('ruota', 0, 0, [[rr * 0.66, w / 2 - 0.06], [rr * 0.62, w / 2 - 0.03], [rr * 0.55, w / 2 - 0.035], [rr * 0.3, w / 2 - 0.01], [rr * 0.2, w / 2 + 0.01], [rr * 0.16, w / 2 + 0.05], [rr * 0.1, w / 2 + 0.06], [0, w / 2 + 0.06]], { n, asse: ax, verso: dir(0, 1, 0) })
  }
}

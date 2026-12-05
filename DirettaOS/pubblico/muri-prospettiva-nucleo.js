// Diretta OS, il rilevamento della prospettiva: le righe dritte della stanza e i punti di fuga, per disegnare un muro
// con un solo trascinamento. Vive in un worker (muri-prospettiva.worker.js): qui non c'è il DOM, solo pixel e numeri.
//
// La strada: grigio → sfocatura → Sobel → soppressione dei non-massimi → Hough sulle normali (le righe dritte) →
// segmenti veri → punti di fuga (dove si incontrano le righe della stessa direzione) → focale dai punti di fuga.
// Tutto su array tipizzati, una passata sola dove si può, e niente dipendenze.

export const VERSIONE = 1

const RAD = Math.PI / 180
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)

// ── le righe dritte ──
// Torna { larghezza, altezza, scalaX, scalaY, linee, fughe, orizzonte, focale, campo, qualita, tempo }.
// `linee` e `fughe` sono in pixel dell'immagine originale (1920 × 1080).
export function analizzaPixels(rgba, w, h, ow, oh, opz = {}) {
  const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now())
  const N = w * h
  const linee = [], fughe = []
  const cx = ow / 2, cy = oh / 2
  const out = { larghezza: w, altezza: h, scalaX: ow / w, scalaY: oh / h, linee, fughe, orizzonte: null, focale: null, campo: null, qualita: 0, tempo: 0 }
  if (!rgba || rgba.length < N * 4 || w < 32 || h < 32) return out

  // grigio (interi: 77 R + 150 G + 29 B ≈ 256)
  const grigio = new Uint8Array(N)
  for (let i = 0, p = 0; i < N; i++, p += 4) grigio[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8

  // sfocatura 3 × 3 separabile (1 2 1), su una riga di appoggio
  const tmp = new Uint16Array(N), sfoc = new Uint8Array(N)
  for (let y = 0; y < h; y++) {
    const r = y * w
    for (let x = 0; x < w; x++) {
      const i = r + x
      tmp[i] = x > 0 && x < w - 1 ? grigio[i - 1] + 2 * grigio[i] + grigio[i + 1] : grigio[i] << 1
    }
  }
  for (let y = 0; y < h; y++) {
    const r = y * w
    for (let x = 0; x < w; x++) {
      const i = r + x
      sfoc[i] = y > 0 && y < h - 1 ? (tmp[i - w] + 2 * tmp[i] + tmp[i + w]) >> 4 : tmp[i] >> 3
    }
  }

  // Sobel: gx, gy, modulo (0…~1442) e direzione del gradiente in mezzi gradi (0…179)
  const gx = new Int16Array(N), gy = new Int16Array(N)
  const mod = new Uint16Array(N), dir = new Uint8Array(N)
  const ist = new Uint32Array(512) // istogramma del modulo (÷ 4), per la soglia
  let maxMod = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) { mod[i] = 0; continue }
      const a = sfoc[i - w - 1], b = sfoc[i - w], c = sfoc[i - w + 1]
      const d = sfoc[i - 1], e = sfoc[i + 1]
      const f = sfoc[i + w - 1], g = sfoc[i + w], k = sfoc[i + w + 1]
      const vx = (c + 2 * e + k) - (a + 2 * d + f)
      const vy = (f + 2 * g + k) - (a + 2 * b + c)
      gx[i] = vx; gy[i] = vy
      const m = Math.abs(vx) + Math.abs(vy) // (approssima la radice: basta per ordinare e sogliare)
      mod[i] = m
      if (m > maxMod) maxMod = m
      if (m) {
        let a2 = Math.atan2(vy, vx) / RAD // −180…180
        if (a2 < 0) a2 += 180
        dir[i] = a2 | 0 // 0…179, un grado per passo
        ist[Math.min(511, m >> 2)]++
      }
    }
  }

  // soglia: il 12% dei pixel più forti (ma almeno 24), così una stanza scura o chiara si comporta uguale
  let totale = 0
  for (let i = 0; i < 512; i++) totale += ist[i]
  const bersaglio = Math.max(1, Math.round(totale * 0.88)), soglia = new Uint8Array(512)
  let acc = 0, taglio = 24
  for (let i = 0; i < 512; i++) {
    acc += ist[i]
    if (acc >= bersaglio) { taglio = Math.max(24, i * 4); break }
  }
  if (taglio > maxMod && maxMod > 0) taglio = Math.max(24, maxMod * 0.6)

  // non-massimi: tiene il pixel se è il più forte lungo la direzione del gradiente (4 direzioni)
  const edge = new Uint8Array(N)
  const bordo = Math.max(2, Math.round(w * 0.012)) // (la cornice nera della foto non è una riga della stanza)
  for (let y = bordo; y < h - bordo; y++) {
    for (let x = bordo; x < w - bordo; x++) {
      const i = y * w + x, m = mod[i]
      if (m < taglio) continue
      const a = dir[i]
      let n1, n2
      if (a < 23 || a >= 157) { n1 = mod[i - 1]; n2 = mod[i + 1] } // orizzontale
      else if (a < 45 || (a >= 135 && a < 157)) { n1 = mod[i - w - 1]; n2 = mod[i + w + 1] } // diagonale
      else if (a < 68 || (a >= 112 && a < 135)) { n1 = mod[i - w]; n2 = mod[i + w] } // verticale
      else { n1 = mod[i - w + 1]; n2 = mod[i + w - 1] } // l'altra diagonale
      if (m >= n1 && m > n2) edge[i] = 1
    }
  }

  // i pixel di bordo in una lista sola: Hough e segmenti ci passano sopra tante volte, e scandire tutta
  // l'immagine a ogni picco era il costo più grosso
  let ne = 0
  for (let i = 0; i < N; i++) if (edge[i]) ne++
  const EX = new Int16Array(ne), EY = new Int16Array(ne), EM = new Uint16Array(ne), ED = new Uint8Array(ne)
  for (let y = 1, q = 0; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x
    if (!edge[i]) continue
    EX[q] = x; EY[q] = y; EM[q] = mod[i]; ED[q] = dir[i]; q++
  }

  // Hough sulle normali: 90 angoli (2°) × rho a 2 px
  const RHO = 2, ANG = 90, rhoMax = Math.ceil(Math.hypot(w, h) / RHO) + 1, rhoN = rhoMax * 2 + 1
  const cosT = new Float32Array(ANG), sinT = new Float32Array(ANG)
  for (let b = 0; b < ANG; b++) { const a = b * 2 * RAD; cosT[b] = Math.cos(a); sinT[b] = Math.sin(a) }
  const hough = new Uint32Array(ANG * rhoN)
  for (let q = 0; q < ne; q++) {
    const x = EX[q], y = EY[q], b = ED[q] >> 1 // 0…89 (la normale alla riga)
    const r = x * cosT[b] + y * sinT[b]
    const ri = (r / RHO + rhoMax) | 0
    if (ri >= 0 && ri < rhoN) hough[b * rhoN + ri] += 1 + (EM[q] >> 6)
  }

  // picchi: un po' di smoothing fra angoli vicini, poi massimi locali
  const picchi = []
  for (let b = 0; b < ANG; b++) {
    const r0 = b * rhoN, rm = ((b + ANG - 1) % ANG) * rhoN, rp = ((b + 1) % ANG) * rhoN
    for (let ri = 1; ri < rhoN - 1; ri++) {
      const s = hough[rm + ri] + 2 * hough[r0 + ri] + hough[rp + ri]
      if (s < 18) continue
      if (s < hough[rm + ri - 1] + 2 * hough[r0 + ri - 1] + hough[rp + ri - 1]) continue
      if (s <= hough[rm + ri + 1] + 2 * hough[r0 + ri + 1] + hough[rp + ri + 1]) continue
      picchi.push({ b, ri, s })
    }
  }
  picchi.sort((a, b) => b.s - a.s)
  const presi = []
  for (const p of picchi) {
    if (presi.length >= 110) break
    const a = p.b * 2, r = (p.ri - rhoMax) * RHO
    let vicino = false
    for (const q of presi) {
      const da = Math.abs(a - q.a); const da2 = Math.min(da, 180 - da)
      if (da2 <= 4 && Math.abs(r - q.r) <= 7) { vicino = true; break }
    }
    if (!vicino) presi.push({ ...p, a, r })
  }

  // dai picchi ai segmenti veri: raccoglie i punti vicini alla riga, li ordina lungo la riga, taglia nei buchi
  const minLun = Math.max(18, w * 0.035), bucoMax = Math.max(7, w * 0.012), tol = 1.8
  const S = ow / w
  const visti = []
  for (const p of presi) {
    const ca = Math.cos(p.a * RAD), sa = Math.sin(p.a * RAD)
    const pts = []
    for (let q = 0; q < ne; q++) {
      const da = Math.abs(ED[q] - p.a); const dd = Math.min(da, 180 - da)
      if (dd > 12) continue
      if (Math.abs(EX[q] * ca + EY[q] * sa - p.r) > tol) continue
      pts.push({ t: -EX[q] * sa + EY[q] * ca, m: EM[q] })
    }
    if (pts.length < 8) continue
    pts.sort((u, v) => u.t - v.t)
    let inizio = 0
    for (let i = 1; i <= pts.length; i++) {
      if (i === pts.length || pts[i].t - pts[i - 1].t > bucoMax) {
        if (i - inizio >= 4) {
          const t0 = pts[inizio].t, t1 = pts[i - 1].t
          if (t1 - t0 >= minLun) {
            let sm = 0
            for (let k = inizio; k < i; k++) sm += pts[k].m
            const x1 = p.r * ca - t0 * sa, y1 = p.r * sa + t0 * ca
            const x2 = p.r * ca - t1 * sa, y2 = p.r * sa + t1 * ca
            const a1 = Math.atan2(y2 - y1, x2 - x1) / RAD
            // (niente doppioni: stessa riga, stesso pezzo)
            let doppio = false
            for (const v of visti) {
              const da2 = Math.abs(a1 - v.a); const d2 = Math.min(da2, 180 - da2)
              if (d2 < 2.2 && Math.abs(p.r - v.r) < 4 && Math.abs((t0 + t1) / 2 - v.t) < (t1 - t0) * 0.6 + 8) { doppio = true; break }
            }
            if (!doppio) {
              visti.push({ a: a1, r: p.r, t: (t0 + t1) / 2 })
              linee.push({ x1: x1 * ow / w, y1: y1 * oh / h, x2: x2 * ow / w, y2: y2 * oh / h, ang: a1, lun: (t1 - t0) * S, forza: sm / (i - inizio) })
            }
          }
        }
        inizio = i
      }
    }
  }
  linee.sort((a, b) => b.lun - a.lun)
  if (linee.length > 140) linee.length = 140

  // ── i punti di fuga ──
  // Le righe di una stessa direzione 3D si incontrano in un punto. Invece di fidarsi del primo incrocio, si prova ogni
  // coppia di segmenti lunghi, si contano le righe che passano davvero per quel punto (distanza piccola, peso lungo) e
  // si tiene il punto che ne spiega di più. Poi si tolgono le sue righe e si cerca la direzione dopo. Le verticali e le
  // orizzontali si cercano separatamente: così i mobili e il tavolo non rubano il posto ai muri.
  const lunghe = linee.filter((l) => l.lun >= Math.max(70, ow * 0.05)).slice(0, 80)
  if (lunghe.length >= 4) {
    const D = lunghe.map((l) => {
      const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len = Math.hypot(dx, dy) || 1
      return { x1: l.x1, y1: l.y1, ux: dx / len, uy: dy / len, len, ang: ((l.ang % 180) + 180) % 180 }
    })
    const distDa = (x, y, d) => Math.abs(-d.uy * (x - d.x1) + d.ux * (y - d.y1))
    const incrocia = (A, B) => {
      const den = A.ux * B.uy - A.uy * B.ux
      if (Math.abs(den) < 0.18) return null // meno di ~10°: incrocio troppo lontano/instabile
      const t = ((B.x1 - A.x1) * B.uy - (B.y1 - A.y1) * B.ux) / den
      const x = A.x1 + A.ux * t, y = A.y1 + A.uy * t
      return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null
    }
    // il punto che spiega più righe (peso = lunghezza × quanto ci passa vicino)
    const migliore = (pool, toll, minimo) => {
      if (pool.length < minimo) return null
      let meglio = null
      for (let i = 0; i < pool.length; i++) {
        for (let j = i + 1; j < pool.length; j++) {
          const p = incrocia(pool[i], pool[j])
          if (!p) continue
          if (Math.abs(p[0]) > ow * 14 || Math.abs(p[1]) > oh * 14) continue
          let n = 0, peso = 0
          for (const d of pool) {
            const q = distDa(p[0], p[1], d)
            if (q > toll) continue
            n++; peso += Math.min(d.len, 700) * (1 - q / toll)
          }
          if (n >= minimo && (!meglio || peso > meglio.peso)) meglio = { x: p[0], y: p[1], n, peso }
        }
      }
      if (!meglio) return null
      // raffina con i minimi quadrati pesati su tutte le righe che ci passano
      let { x, y } = meglio
      for (let giro = 0; giro < 3; giro++) {
        let A11 = 0, A12 = 0, A22 = 0, B1 = 0, B2 = 0, n = 0
        for (const d of pool) {
          const q = distDa(x, y, d)
          if (q > toll * 1.4) continue
          const a = -d.uy, b = d.ux, c = d.uy * d.x1 - d.ux * d.y1
          const w = d.len / (q + 3)
          A11 += w * a * a; A12 += w * a * b; A22 += w * b * b
          B1 -= w * a * c; B2 -= w * b * c
          n++
        }
        const det = A11 * A22 - A12 * A12
        if (n < 3 || Math.abs(det) < 1e-9) break
        x = (B1 * A22 - B2 * A12) / det
        y = (A11 * B2 - A12 * B1) / det
      }
      let n = 0, somma = 0, sommaL = 0, angV = 0, angH = 0
      for (const d of pool) {
        const q = distDa(x, y, d)
        if (q > toll) continue
        const w = d.len / (q + 3)
        n++; somma += q * w; sommaL += w
        const a2 = Math.atan2(d.uy, d.ux) / RAD
        angV += Math.cos(2 * a2 * RAD) * w; angH += Math.sin(2 * a2 * RAD) * w
      }
      if (n < minimo) return null
      const medio = ((Math.atan2(angH, angV) / 2 / RAD) + 180) % 180
      return { x, y, n, errore: sommaL ? somma / sommaL : 999, ang: medio, peso: meglio.peso }
    }
    const togli = (pool, vp, toll) => pool.filter((d) => distDa(vp.x, vp.y, d) > toll * 1.6)

    const toll = Math.max(12, ow * 0.009)
    const verticali = D.filter((d) => d.ang >= 62 && d.ang <= 118)
    const vv = migliore(verticali, toll, 3)
    if (vv) {
      fughe.push({ x: vv.x, y: vv.y, verticale: true, linee: vv.n, errore: +vv.errore.toFixed(1), forza: vv.peso })
    }
    // le due direzioni orizzontali: la prima, poi quella che resta
    let orizzontali = D.filter((d) => d.ang <= 45 || d.ang >= 135)
    for (let k = 0; k < 2 && orizzontali.length >= 4; k++) {
      const vp = migliore(orizzontali, toll, 4)
      if (!vp) break
      if (!fughe.some((f) => Math.hypot(f.x - vp.x, f.y - vp.y) < ow * 0.06)) {
        fughe.push({ x: vp.x, y: vp.y, verticale: false, linee: vp.n, errore: +vp.errore.toFixed(1), forza: vp.peso })
      }
      orizzontali = togli(orizzontali, vp, toll)
    }
  }

  // l'orizzonte: la riga per i due punti di fuga orizzontali più forti
  const oriz = fughe.filter((f) => !f.verticale).sort((a, b) => b.linee - a.linee)
  if (oriz.length >= 2) {
    const [a, b] = oriz
    out.orizzonte = { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
  }

  // la focale: due direzioni ortogonali hanno punti di fuga con (v1 − c)·(v2 − c) = −f²
  const fs = []
  for (let i = 0; i < fughe.length; i++) {
    for (let j = i + 1; j < fughe.length; j++) {
      const f2 = -((fughe[i].x - cx) * (fughe[j].x - cx) + (fughe[i].y - cy) * (fughe[j].y - cy))
      if (f2 > 250 ** 2 && f2 < 6000 ** 2) fs.push(Math.sqrt(f2))
    }
  }
  if (fs.length) {
    fs.sort((a, b) => a - b)
    out.focale = Math.round(fs[fs.length >> 1])
    out.campo = 2 * Math.atan((ow / 2) / out.focale) * 180 / Math.PI
  }

  const migliori = fughe.reduce((m, f) => Math.max(m, f.linee), 0)
  out.qualita = +clamp(0.45 * Math.min(1, linee.length / 34) + 0.55 * Math.min(1, migliori / 9), 0, 1).toFixed(2)
  out.tempo = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0))
  return out
}

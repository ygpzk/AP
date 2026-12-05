// 02 Quadro vivo. I cinque colori veri della copertina del brano diventano un quadro a olio che si dipinge da solo,
// pennellata per pennellata, mentre il brano va avanti: all'inizio la tela preparata e lo schizzo a carboncino, a
// metà le campiture, alla fine i tocchi di luce. Il soggetto (paesaggio, natura morta, ritratto, composizione,
// marina) lo sceglie il brano.
//
// Rifatta il 3.12.2026 nello stile del muro. Restano le cose vere: il quadro, la cornice dorata, la lampada e la
// tavolozza coi cinque colori. Sotto, la didascalia da museo coi dati del brano e basta: artista, titolo, album, i
// cinque colori, la durata e quanto è dipinto. Via il titolo inventato, la tecnica, il prezzo, il timbro, il cartello
// e il fumetto del custode: erano battute. Via anche «tocca l'opera», che serviva solo alla battuta, e i suoi suoni.
//
// La chiocciola è quella del regime standard (comuni.js), seduta sulla cornice: fa quello che pzkko sta facendo
// adesso (sceneDi), e se le cose vere sono più d'una le fa a turno. Anche il ritratto è lei: la sua immagine stampata
// letta punto per punto e ridipinta a pennellate coi colori della copertina, nella posa di adesso. Nel modulo non si
// disegna nessuna lumaca.
//
// Si ferma quando non si vede; con prefers-reduced-motion si dipinge tutto in un colpo, senza pennello e senza respiro.
import { esc, ferma, semi, caso, limita } from '../utils.js'
import { mascotte, sceneDi, posaDi, CARTELLA } from '../comuni.js'

const T = {
  it: {
    fonte: 'Spotify',
    senza: 'senza musica',
    nessuna: 'nessuna musica',
    figura: 'Il quadro vivo, in attesa dei colori.',
    etichetta: (titolo, autore) => `Quadro a olio «${titolo}»${autore ? `, ${autore}` : ''}, dipinto coi cinque colori della copertina.`,
    etichettaVuota: 'Quadro a olio senza musica: il ritratto della chiocciola, coi colori del muro.',
    avanza: (p) => `dipinto al ${p}%`,
    finito: 'finito',
  },
  en: {
    fonte: 'Spotify',
    senza: 'no music',
    nessuna: 'no music',
    figura: 'The living painting, waiting for its colours.',
    etichetta: (titolo, autore) => `Oil painting “${titolo}”${autore ? `, ${autore}` : ''}, painted in the five colours of the cover.`,
    etichettaVuota: 'Oil painting with no music: a portrait of the snail, in the colours of the wall.',
    avanza: (p) => `${p}% painted`,
    finito: 'finished',
  },
}
const DBG = new URLSearchParams(location.search) // DBG
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]

const SOGGETTI = ['paesaggio', 'natura', 'ritratto', 'astratto', 'marina']
// senza copertina il quadro si dipinge coi colori del muro: rosso, penna, giallo, carta, inchiostro
const MURO = ['#b3121f', '#1446a0', '#ffd400', '#f2eee3', '#161616']
const GIRO = 6000 // ogni quanto, se le scene vere sono più d'una, la chiocciola sulla cornice passa alla successiva

// ── il pittore: soggetti, pennellate, pennello ─────────────────────────────────────────────────────────────────
// un rumore liscio quanto basta per far variare i toni (niente librerie)
const rumore = (u, v, s) => 0.5 * Math.sin(u * 13.1 + s) * Math.sin(v * 9.7 + s * 1.7) + 0.5 * Math.sin((u + v * 0.7) * 7.3 + s * 2.3)
const tang = (dx, dy) => Math.atan2(dy, dx) + Math.PI / 2

/**
 * Il soggetto: campo(u, v, a) → [colore, angolo della pennellata, in primo piano?]. u, v in 0..1, a = larghezza/altezza;
 * S è la chiocciola letta da sagoma(), per il ritratto.
 */
function soggetto(tipo, P, rnd, S) {
  const s = rnd() * 20
  if (tipo === 'paesaggio') {
    const sole = { x: 0.62 + rnd() * 0.22, y: 0.2 + rnd() * 0.08, r: 0.12 }
    const f1 = rnd() * 6, f2 = rnd() * 6
    const giallo = P.su(P.chiaro, P.vivo)
    return (u, v, a) => {
      const n = rumore(u, v, s)
      const collina = 0.6 + 0.06 * Math.sin(u * 6 + f1) + 0.035 * Math.sin(u * 13 + f2)
      const strada = 0.55 - 0.09 * u
      const ds = Math.hypot((u - sole.x) * a, v - sole.y)
      if (Math.abs(v - strada) < 0.024) return [P.scuro, Math.atan2(-0.09, a)]
      if (v > strada && v < 0.9 && (u * 7 + 0.3) % 1 < 0.05) return [P.scuro, Math.PI / 2]
      if (ds < sole.r) return [giallo, tang((u - sole.x) * a, v - sole.y)]
      if (v < collina) {
        if (ds < sole.r * 1.7) return [P.chiaro, tang((u - sole.x) * a, v - sole.y)]
        return [v + 0.1 * n < 0.3 ? P.chiaro2 : P.chiaro, 0.12 * Math.sin(u * 5 + v * 3 + s)]
      }
      if (v < 0.86) return [v + 0.07 * n < 0.73 ? P.medio : P.scuro2, 0.25 * Math.cos(u * 6 + f1)]
      return [n > 0.15 ? P.scuro2 : P.scuro, -Math.PI / 2 + 0.45 * n]
    }
  }
  if (tipo === 'natura') {
    const tavolo = 0.66
    const muro = P.mix(P.scuro2, '#0d0a10', 0.3), muro2 = P.mix(P.medio, '#0d0a10', 0.35)
    const legno = P.mix(P.chiaro2, '#fff8ea', 0.15), legno2 = P.mix(P.medio, '#fff8ea', 0.1)
    const frutti = [
      { x: 0.44, y: 0.56, r: 0.15, c: P.vivo },
      { x: 0.6, y: 0.58, r: 0.12, c: P.contro },
      { x: 0.71, y: 0.62, r: 0.09, c: P.su(P.contro, P.chiaro) },
    ]
    return (u, v, a) => {
      const n = rumore(u, v, s)
      for (const f of frutti) {
        const dx = (u - f.x) * a, dy = v - f.y, d = Math.hypot(dx, dy)
        if (d < f.r) {
          // il bordo scuro, la luce in alto a sinistra: si capisce che è una mela anche da lontano
          if (d > f.r * 0.88) return [P.scuro, tang(dx, dy)]
          if (Math.hypot(dx + f.r * 0.35, dy + f.r * 0.38) < f.r * 0.28) return [P.chiaro, tang(dx, dy)]
          return [f.c, tang(dx, dy)]
        }
      }
      // il gambo della mela grande
      if (Math.abs((u - 0.445) * a) < 0.008 && v > 0.37 && v < 0.42) return [P.scuro, Math.PI / 2]
      const bx = u - 0.27
      if (v > 0.22 && v < tavolo + 0.02 && Math.abs(bx) < 0.045) return [Math.abs(bx + 0.025) < 0.008 ? P.chiaro : P.scuro, Math.PI / 2]
      if (v > 0.09 && v <= 0.22 && Math.abs(bx) < 0.016) return [P.scuro, Math.PI / 2]
      for (const f of frutti) {
        const dx = (u - f.x - 0.05) * a, dy = (v - (f.y + f.r * 0.92)) / 0.3
        if (v > tavolo && Math.hypot(dx, dy) < f.r) return [P.scuro, 0]
      }
      if (v > tavolo && v < tavolo + 0.03) return [P.scuro, 0]
      if (v > tavolo) return [n > 0.2 ? legno2 : legno, 0.06 * n]
      return [n > 0.5 ? muro2 : muro, 0.8 + 0.35 * n]
    }
  }
  if (tipo === 'ritratto' && S) {
    // La chiocciola del regime standard, in piedi in mezzo alla tela sul pavimento: alta l'84% della tela, larga
    // quanto vuole la sua immagine. Il colore dipende da che cosa c'è in quel punto dell'immagine (inchiostro, guscio,
    // corpo, luce, i pezzi blu), non dal colore che ha: così la dipingono i cinque colori della copertina.
    // chiara su fondo scuro, come i ritratti: il corpo col colore più chiaro, il guscio con quello che si stacca di
    // più sia dal corpo sia dal fondo (fra i colori della copertina, e il più vivo bruciato)
    const corpo = P.chiaro, luce1 = P.mix(P.chiaro, '#fffdf6', 0.55)
    const stacca = (c) => Math.min(P.dist(c, corpo), P.dist(c, P.scuro2))
    const guscio = [P.vivo, P.contro, P.medio, P.chiaro2, P.mix(P.vivo, '#0d0a10', 0.35)].reduce((m, c) => (stacca(c) > stacca(m) ? c : m))
    const tinte = [null, P.scuro, guscio, corpo, luce1, P.su(P.scuro2, P.contro)]
    const pavimento = P.mix(P.medio, P.scuro, 0.45)
    const alto = 0.84, piedi = 0.9
    const luce = (x, y) => S.luce[limita(y, 0, S.H - 1) * S.W + limita(x, 0, S.W - 1)]
    return (u, v, a) => {
      const n = rumore(u, v, s)
      const iu = (u - 0.5) / ((alto * S.W) / S.H / a) + 0.5, iv = (v - (piedi - alto)) / alto
      if (iu >= 0 && iu < 1 && iv >= 0 && iv < 1) {
        const x = (iu * S.W) | 0, y = (iv * S.H) | 0, k = S.tipo[y * S.W + x]
        if (k) {
          // la pennellata va lungo i contorni del disegno, di traverso a dove la luce cambia
          const gx = luce(x + 2, y) - luce(x - 2, y), gy = luce(x, y + 2) - luce(x, y - 2)
          return [tinte[k], Math.hypot(gx, gy) > 0.08 ? Math.atan2(gy, gx) + Math.PI / 2 : 0.2 * n, true]
        }
      }
      if (v > 0.88) return [pavimento, 0.12 * n]
      const rx = (u - 0.5) * a, ry = v - 0.42
      return [Math.hypot(rx, ry) + 0.06 * n < 0.62 ? P.scuro2 : P.scuro, 0.75 + 0.35 * n]
    }
  }
  if (tipo === 'astratto') {
    const fasce = [[0.07, 0.36, P.su(P.scuro, P.vivo)], [0.42, 0.66, P.chiaro], [0.72, 0.92, P.su(P.scuro, P.medio)]]
    return (u, v) => {
      const n = rumore(u, v, s)
      const m = 0.02 * n
      if (u > 0.07 + m && u < 0.93 - m) {
        for (const [a, b, c] of fasce) if (v > a + m && v < b - m) return [c, (u * 9 + v * 5) % 1 < 0.15 ? Math.PI / 2 : 0.08 * n]
      }
      return [n > 0.25 ? P.scuro2 : P.scuro, 0.1 * n]
    }
  }
  // marina
  const oriz = 0.5
  const sole = { x: 0.35 + rnd() * 0.35, y: 0.34, r: 0.1 }
  const giallo = P.su(P.chiaro, P.vivo), vela = P.su(P.chiaro2, P.chiaro)
  return (u, v, a) => {
    const n = rumore(u, v, s)
    const ds = Math.hypot((u - sole.x) * a, v - sole.y)
    // la barca
    const bu = u - 0.22
    if (v > 0.6 && v < 0.67 && bu > -0.1 + (v - 0.6) * 0.7 && bu < 0.14 - (v - 0.6) * 0.9) return [P.scuro, 0]
    if (Math.abs(bu - 0.01) < 0.005 && v > 0.24 && v <= 0.6) return [P.scuro, Math.PI / 2]
    if (v > 0.27 && v < 0.58 && bu > 0.02 && bu < 0.02 + (v - 0.27) * 0.38) return [vela, Math.PI / 2]
    if (v > 0.33 && v < 0.58 && bu < 0 && bu > -(v - 0.33) * 0.22) return [P.su(P.chiaro, P.contro), Math.PI / 2]
    if (ds < sole.r) return [giallo, tang((u - sole.x) * a, v - sole.y)]
    if (v < oriz) return [v + 0.08 * n < 0.22 ? P.chiaro2 : P.chiaro, 0.1 * Math.sin(u * 4 + s)]
    if (Math.abs(u - sole.x) * a < 0.05 + (v - oriz) * 0.25 && n > -0.3) return [giallo, 0]
    if (n > 0.62) return [P.chiaro, 0.05 * n]
    return [v + 0.06 * n < 0.72 ? P.medio : P.scuro2, 0.08 * Math.sin(u * 20 + s)]
  }
}

/** I cinque colori in ruoli da pittore: dal più scuro al più chiaro, più il più vivo (il primo della copertina). */
function ruoli(col, api) {
  const per = [...col].sort((x, y) => api.luminanza(x) - api.luminanza(y))
  const n = per.length
  const dist = (x, y) => { const a = api.rgbDi(x), b = api.rgbDi(y); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) }
  // come un pittore: gli stessi pigmenti, ma il più scuro con un po' di nero e il più chiaro con un po' di bianco
  const piatta = api.luminanza(per[n - 1]) - api.luminanza(per[0]) < 0.08
  const scuro = api.mescola(per[0], '#0d0a10', piatta ? 0.45 : 0.22)
  const chiaro = api.mescola(per[n - 1], '#fff8ea', piatta ? 0.45 : 0.22)
  const lontano = (c) => col.reduce((m, x) => (dist(x, c) > dist(m, c) ? x : m), col[0])
  /** il colore che si stacca da `sfondo`: quello preferito se si vede, se no il più lontano della copertina */
  const su = (sfondo, pref) => (dist(sfondo, pref) > 95 ? pref : lontano(sfondo))
  return { mix: api.mescola, dist, vivo: col[0], contro: lontano(col[0]), scuro, scuro2: per[Math.min(1, n - 1)], medio: per[Math.floor(n / 2)], chiaro2: per[Math.max(0, n - 2)], chiaro, su }
}

// gli strati del pittore: [quante, larghezza min, max (px su una tela alta 250), lunghezza min, max (in altezze), quota sui contorni]
const STRATI = [[95, 30, 46, 0.22, 0.42, 0], [240, 14, 24, 0.12, 0.24, 0.15], [430, 6, 11, 0.06, 0.13, 0.5], [190, 2.4, 4.6, 0.025, 0.06, 0.9]]

function pennellate(campo, rnd, a, api) {
  const out = []
  for (const [quante, w0, w1, l0, l1, bordi] of STRATI) {
    const strato = []
    for (let i = 0; i < quante; i++) {
      let u = rnd() * 1.08 - 0.04, v = rnd() * 1.08 - 0.04
      // gli ultimi strati ripassano i contorni: si cerca un punto dove il soggetto cambia colore
      if (rnd() < bordi) {
        for (let k = 0; k < 10; k++) {
          const cu = limita(u, 0, 1), cv = limita(v, 0, 1), c = campo(cu, cv, a)[0], e = 0.025
          if (campo(limita(cu + e / a, 0, 1), cv, a)[0] !== c || campo(cu, limita(cv + e, 0, 1), a)[0] !== c || campo(limita(cu - e / a, 0, 1), cv, a)[0] !== c || campo(cu, limita(cv - e, 0, 1), a)[0] !== c) break
          u = rnd(); v = rnd()
        }
      }
      const [c0, ang0, primo] = campo(limita(u, 0, 1), limita(v, 0, 1), a)
      const vicino = rnd() < 0.07
      const base = vicino ? campo(limita(u + (rnd() - 0.5) * 0.1, 0, 1), limita(v + (rnd() - 0.5) * 0.1, 0, 1), a)[0] : c0
      const tono = api.mescola(base, rnd() < 0.5 ? '#ffffff' : '#000000', rnd() * 0.13)
      const lung = l0 + rnd() * (l1 - l0)
      const passi = 6
      let x = u, y = v, ang = ang0 + (rnd() - 0.5) * 0.35
      if (rnd() < 0.5) ang += Math.PI
      const pts = [[x, y]]
      for (let k = 0; k < passi; k++) {
        const [, an] = campo(limita(x, 0, 1), limita(y, 0, 1), a)
        // la direzione segue il campo senza girarsi del tutto (una pennellata non torna indietro)
        let d = an - ang
        while (d > Math.PI / 2) d -= Math.PI
        while (d < -Math.PI / 2) d += Math.PI
        ang += d * 0.45
        x += (Math.cos(ang) * lung) / passi / a
        y += (Math.sin(ang) * lung) / passi
        pts.push([x, y])
      }
      const w = w0 + rnd() * (w1 - w0)
      strato.push({
        pts, w,
        setole: Math.round(limita(w / 2.4, 3, 12)),
        toni: [tono, api.mescola(tono, '#ffffff', 0.12), api.mescola(tono, '#000000', 0.14)],
        luce: api.mescola(tono, '#fffbe8', 0.5), ombra: api.mescola(tono, '#000000', 0.45),
        seme: (rnd() * 1e9) | 0,
        alfa: 0.82 + rnd() * 0.18,
        primo: primo ? 1 : 0,
      })
    }
    // la figura in primo piano (il ritratto) si dipinge dopo il fondo, strato per strato, come fa un pittore; per
    // gli altri soggetti l'ordine non cambia
    out.push(...strato.sort((x, y) => x.primo - y.primo))
  }
  return out
}

/** una pennellata a setole: tante righe parallele, sfrangiate in fondo, col filo di luce e d'ombra dell'impasto */
function traccia(ctx, s, w, h, frac = 1) {
  const pts = s.pts.map(([u, v]) => [u * w, v * h])
  const n = Math.max(2, Math.ceil(pts.length * frac))
  const pw = (s.w * h) / 250
  const norm = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    return [-dy / l, dx / l]
  })
  const r = caso(s.seme)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const riga = (off, fine, larg) => {
    ctx.beginPath()
    for (let i = 0; i < fine; i++) {
      // la pennellata si assottiglia ai capi
      const sm = i === 0 || i === pts.length - 1 ? 0.7 : 1
      const x = pts[i][0] + norm[i][0] * off * sm, y = pts[i][1] + norm[i][1] * off * sm
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
    }
    ctx.lineWidth = larg
    ctx.stroke()
  }
  for (let b = 0; b < s.setole; b++) {
    const off = (b / (s.setole - 1) - 0.5) * pw + (r() - 0.5) * pw * 0.12
    const fine = Math.max(2, Math.min(n, Math.round(pts.length * (0.7 + r() * 0.3) * frac + 0.5)))
    ctx.strokeStyle = s.toni[b % 3]
    ctx.globalAlpha = s.alfa * (0.7 + r() * 0.3)
    riga(off, fine, (pw / s.setole) * 1.9)
  }
  // l'impasto: un filo di luce da una parte, un filo d'ombra dall'altra
  ctx.globalAlpha = 0.42
  ctx.strokeStyle = s.luce
  riga(-pw * 0.34, n, Math.max(0.6, pw * 0.07))
  ctx.globalAlpha = 0.3
  ctx.strokeStyle = s.ombra
  riga(pw * 0.42, n, Math.max(0.6, pw * 0.06))
  ctx.globalAlpha = 1
}

/** il pennello in mano a nessuno: la punta sporca del colore, la ghiera, il manico rosso laccato */
function pennello(ctx, x, y, col, k, ondeggia) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.rotate(0.62 + ondeggia)
  ctx.fillStyle = 'rgba(0,0,0,.28)'
  ctx.beginPath(); ctx.ellipse(5, -40, 4, 34, 0.12, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#7a1a10'
  ctx.beginPath(); ctx.moveTo(-3.2, -24); ctx.lineTo(-2.1, -84); ctx.quadraticCurveTo(0, -88, 2.1, -84); ctx.lineTo(3.2, -24); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#c8331f'
  ctx.beginPath(); ctx.moveTo(-2.4, -24); ctx.lineTo(-1.5, -83); ctx.lineTo(0.6, -83); ctx.lineTo(0.9, -24); ctx.closePath(); ctx.fill()
  const g = ctx.createLinearGradient(-4, 0, 4, 0)
  g.addColorStop(0, '#6b6b6b'); g.addColorStop(0.35, '#f4f4f4'); g.addColorStop(1, '#8a8a8a')
  ctx.fillStyle = g
  ctx.fillRect(-4, -25, 8, 11)
  ctx.fillStyle = '#2b2118'
  ctx.beginPath(); ctx.moveTo(-4, -14); ctx.quadraticCurveTo(-4.5, -6, 0, 1); ctx.quadraticCurveTo(4.5, -6, 4, -14); ctx.closePath(); ctx.fill()
  ctx.fillStyle = col
  ctx.beginPath(); ctx.moveTo(-3.6, -8); ctx.quadraticCurveTo(-3.6, -3, 0, 1.5); ctx.quadraticCurveTo(3.6, -3, 3.6, -8); ctx.closePath(); ctx.fill()
  ctx.restore()
}

// ── la chiocciola da ritrarre: la sua immagine stampata (art/chiocciola/), letta una volta per posa ─────────────────
// Per ogni punto si tiene che cosa c'è (0 fuori, 1 inchiostro, 2 guscio, 3 corpo, 4 luce, 5 i pezzi blu) e quanto è
// chiaro: al pittore serve sapere dove cambia, non copiarne i colori.
const SAGOME = new Map()
function sagoma(scena) {
  if (!SAGOME.has(scena)) {
    SAGOME.set(scena, new Promise((ok) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        try {
          const H = 150, W = Math.max(1, Math.round((H * img.naturalWidth) / img.naturalHeight))
          const c = document.createElement('canvas')
          c.width = W
          c.height = H
          const x = c.getContext('2d', { willReadFrequently: true })
          x.drawImage(img, 0, 0, W, H)
          const d = x.getImageData(0, 0, W, H).data
          const tipo = new Uint8Array(W * H), luce = new Float32Array(W * H).fill(1)
          for (let i = 0; i < W * H; i++) {
            if (d[i * 4 + 3] < 128) continue
            const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = (r * 0.3 + g * 0.59 + b * 0.11) / 255
            luce[i] = l
            // il guscio è terracotta (poco verde rispetto al rosso), la luce quasi bianca, il resto è corpo color crema
            tipo[i] = l < 0.25 ? 1 : b > r + 18 ? 5 : g < r * 0.66 ? 2 : g > r * 0.9 && b > r * 0.75 ? 4 : 3
          }
          // il contorno a inchiostro non si dipinge: lo fa il carboncino, dove le masse cambiano. Ogni punto nero
          // prende la massa che ha più vicina (le pupille diventano occhi bianchi, il bordo diventa corpo o guscio)
          const masse = tipo.slice()
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              if (tipo[y * W + x] !== 1) continue
              const conta = [0, 0, 0, 0, 0, 0]
              for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) conta[tipo[limita(y + j, 0, H - 1) * W + limita(x + i, 0, W - 1)]]++
              let k = 1
              for (let q = 2; q <= 5; q++) if (conta[q] > (k === 1 ? 0 : conta[k])) k = q
              masse[y * W + x] = k
            }
          }
          ok({ W, H, tipo: masse, luce })
        } catch { ok(null) }
      }
      img.onerror = () => ok(null)
      img.src = `${CARTELLA}/${scena}.webp`
    }))
  }
  return SAGOME.get(scena)
}

export default {
  id: 'quadro',
  titolo: { it: 'Quadro vivo', en: 'Living painting' },
  testo: {
    it: 'I cinque colori della copertina del brano su Spotify diventano un quadro a olio, che si dipinge da solo mentre il brano suona.',
    en: 'The five colours of the Spotify track cover become an oil painting that paints itself while the track plays.',
  },
  tecnologie: ['Canvas 2D', 'Canvas color extraction', 'ResizeObserver'],
  monta(el, api) {
    const lang = api.lang
    const L = (k) => t(lang, k)
    el.innerHTML = `<div class="lab-quadro">
      <span class="lab-quadro__lampada" aria-hidden="true"><i></i></span>
      <canvas class="lab-quadro__tela" role="img" aria-label="${esc(L('figura'))}"></canvas>
      <span class="lab-quadro__vetro" aria-hidden="true"></span>
      <span class="lab-quadro__custode">${mascotte(posaDi(api.adesso()), lang, { classe: 'lab-quadro__lumaca' })}</span>
    </div>
    <div class="lab-quadro__pie">
      <div class="lab-quadro__targa">
        <b class="lab-quadro__autore" data-autore hidden></b>
        <cite class="lab-quadro__opera" data-titolo>—</cite>
        <span class="lab-quadro__album" data-album hidden></span>
        <span class="lab-quadro__colori" data-colori></span>
        <span class="lab-quadro__misure" data-misure hidden></span>
        <span class="lab-quadro__avanza"><span data-avanza>—</span><i class="lab-quadro__barra" aria-hidden="true"><i data-barra></i></i></span>
      </div>
      <span class="lab-quadro__tavolozza" aria-hidden="true"><span class="lab-quadro__palette" data-palette></span></span>
    </div>`

    const box = el.querySelector('.lab-quadro')
    const canvas = el.querySelector('canvas')
    const $ = (s) => el.querySelector(s)
    const titoloEl = $('[data-titolo]'), autoreEl = $('[data-autore]'), albumEl = $('[data-album]'), coloriEl = $('[data-colori]')
    const misureEl = $('[data-misure]'), avanzaEl = $('[data-avanza]'), barraEl = $('[data-barra]'), paletteEl = $('[data-palette]')
    const custode = $('.lab-quadro__lumaca')
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')

    let a = api.adesso()
    let scene = sceneDi(a)
    let colori = MURO
    let quadro = null // { seme, tipo, S, P, campo, tratti, a, w, h }
    const buf = document.createElement('canvas')
    let bctx = null, fatti = 0, frazione = 0, raf = 0, attivo = true, ultimo = 0, seq = 0, ultimaP = -1, giro = 0
    const inizio = performance.now()

    // ── la trama della tela (una volta sola) ──
    const trama = document.createElement('canvas')
    trama.width = trama.height = 6
    {
      const c = trama.getContext('2d')
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, 0, 6, 1); c.fillRect(0, 3, 6, 1)
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(2, 0, 1, 6); c.fillRect(5, 0, 1, 6)
    }
    let motivo = null

    function progresso() {
      if (DBG.get('qp')) return +DBG.get('qp') // DBG
      const tr = a.track
      const ora = Date.now()
      if (tr && tr.inizio && tr.fine && tr.fine > tr.inizio) return limita((ora - tr.inizio) / (tr.fine - tr.inizio), 0, 1)
      // senza brano (o senza tempi): il quadro si dipinge in un giro di tre minuti, poi resta finito 40 secondi
      const giro = (ora % 220000) / 180000
      return Math.min(1, giro)
    }
    const quante = (p) => (quadro ? Math.round(quadro.tratti.length * (0.05 + 0.95 * (1 - (1 - p) ** 1.6))) : 0)

    function dimensioni() {
      const w = Math.max(1, canvas.clientWidth || 320), h = Math.max(1, canvas.clientHeight || 240)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      return { w, h, dpr }
    }

    /** la tela preparata: imprimitura, trama, schizzo a carboncino trovato sui bordi del soggetto */
    function prepara() {
      const { w, h, dpr } = dimensioni()
      for (const c of [canvas, buf]) {
        if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
      }
      bctx = buf.getContext('2d')
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const asp = w / h
      if (quadro.a !== asp) {
        const r = caso(quadro.seme)
        quadro.campo = soggetto(quadro.tipo, quadro.P, caso(quadro.seme ^ 0x5bd1e995), quadro.S)
        quadro.tratti = pennellate(quadro.campo, r, asp, api)
        quadro.a = asp
      }
      quadro.w = w; quadro.h = h
      const P = quadro.P
      const fondo = api.mescola(P.medio, '#c9a46a', 0.55)
      bctx.globalCompositeOperation = 'source-over'
      bctx.fillStyle = fondo
      bctx.fillRect(0, 0, w, h)
      const sf = bctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.7)
      sf.addColorStop(0, 'rgba(255,248,225,.22)'); sf.addColorStop(1, 'rgba(60,40,10,.25)')
      bctx.fillStyle = sf
      bctx.fillRect(0, 0, w, h)
      // il carboncino: dove il soggetto cambia colore, un segno
      const passo = 5, r = caso(quadro.seme + 7)
      bctx.strokeStyle = 'rgba(30,22,16,.55)'
      bctx.lineWidth = 1.1
      bctx.lineCap = 'round'
      bctx.beginPath()
      for (let y = 0; y < h; y += passo) {
        for (let x = 0; x < w; x += passo) {
          const c = quadro.campo(x / w, y / h, asp)[0]
          const dx = quadro.campo(Math.min(1, (x + passo) / w), y / h, asp)[0]
          const dy = quadro.campo(x / w, Math.min(1, (y + passo) / h), asp)[0]
          if (c !== dx || c !== dy) {
            const j = () => (r() - 0.5) * 2.2
            bctx.moveTo(x + j(), y + j())
            bctx.lineTo(x + (c !== dy ? passo : 0) + j(), y + (c !== dx ? passo : 0) + j())
          }
        }
      }
      bctx.stroke()
      for (let i = 0; i < fatti; i++) traccia(bctx, quadro.tratti[i], w, h)
    }

    function disegna(ora) {
      if (!quadro || !bctx) return
      const { w, h } = quadro
      const ctx = canvas.getContext('2d')
      const { dpr } = dimensioni()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(buf, 0, 0, w, h)
      const tempo = (ora - inizio) / 1000
      const fermo = api.reduced()
      // la pennellata in corso, e il pennello che la fa
      if (!fermo && fatti < quadro.tratti.length && frazione > 0) {
        const s = quadro.tratti[fatti]
        traccia(ctx, s, w, h, frazione)
        const i = Math.min(s.pts.length - 1, Math.max(0, Math.ceil(s.pts.length * frazione) - 1))
        pennello(ctx, s.pts[i][0] * w, s.pts[i][1] * h, s.toni[0], h / 250, 0.06 * Math.sin(tempo * 7))
      } else if (!fermo && fatti > 0 && fatti < quadro.tratti.length) {
        const s = quadro.tratti[fatti - 1]
        const [u, v] = s.pts.at(-1)
        pennello(ctx, u * w, v * h - 4 - 3 * Math.abs(Math.sin(tempo * 2.2)), s.toni[0], h / 250, 0.1 * Math.sin(tempo * 1.4))
      }
      // la trama della tela che si vede sotto il colore
      motivo ||= ctx.createPattern(trama, 'repeat')
      ctx.globalAlpha = 0.09
      ctx.fillStyle = motivo
      ctx.fillRect(0, 0, w, h)
      ctx.globalAlpha = 1
      // la lampada da museo: un cono di luce calda che respira piano
      const respiro = fermo ? 0.5 : 0.5 + 0.5 * Math.sin(tempo * ((Math.PI * 2) / 5.2))
      const luce = ctx.createRadialGradient(w * 0.5, -h * 0.15, 0, w * 0.5, -h * 0.15, h * 1.15)
      luce.addColorStop(0, `rgba(255,236,190,${0.2 + 0.08 * respiro})`)
      luce.addColorStop(0.55, 'rgba(255,230,180,.05)')
      luce.addColorStop(1, 'rgba(255,230,180,0)')
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = luce
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
      const vign = ctx.createRadialGradient(w * 0.5, h * 0.42, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.75)
      vign.addColorStop(0, 'rgba(20,10,0,0)'); vign.addColorStop(1, 'rgba(20,10,0,.38)')
      ctx.fillStyle = vign
      ctx.fillRect(0, 0, w, h)
    }

    /** quante pennellate devono esserci adesso, e il pennello che le raggiunge */
    function avanza() {
      if (!quadro) return
      const voluti = quante(progresso())
      if (voluti < fatti) { fatti = 0; frazione = 0; prepara() } // giro nuovo (senza brano)
      const indietro = voluti - fatti
      if (indietro > 30) {
        // il «time-lapse» quando si apre a brano già iniziato: tante pennellate per volta
        const n = Math.ceil(indietro / 14)
        for (let i = 0; i < n; i++) traccia(bctx, quadro.tratti[fatti++], quadro.w, quadro.h)
        frazione = 0
      } else if (indietro > 0) {
        frazione += 0.09 + indietro * 0.03
        while (frazione >= 1 && fatti < voluti) { traccia(bctx, quadro.tratti[fatti++], quadro.w, quadro.h); frazione -= 1 }
        if (fatti >= voluti) frazione = 0
      }
      targa()
    }

    /** sulla didascalia: quanto è dipinto, in cifre e in una barra */
    function targa() {
      if (!quadro) return
      const p = quadro.tratti.length ? fatti / quadro.tratti.length : 0
      const finito = fatti >= quadro.tratti.length
      // 101 vuol dire «finito»: al 99,6% si legge già 100, ma il quadro non è ancora finito
      const pc = finito ? 101 : Math.min(99, Math.round(p * 100))
      if (pc === ultimaP) return
      ultimaP = pc
      avanzaEl.textContent = finito ? L('finito') : (T[lang] || T.en).avanza(pc)
      barraEl.style.transform = `scaleX(${p.toFixed(3)})`
    }

    function nuovoQuadro(tr, seme, tipo, S) {
      quadro = { seme, tipo, S, a: 0, P: ruoli(colori, api), tratti: [] }
      fatti = 0; frazione = 0; ultimaP = -1
      prepara()
      // a brano già iniziato si parte quasi al punto giusto: le ultime pennellate si vedono arrivare in time-lapse
      { const v = quante(progresso()) - (api.reduced() || DBG.get('qp') ? 0 : 36); while (fatti < v) traccia(bctx, quadro.tratti[fatti++], quadro.w, quadro.h) }
      const titolo = tr ? tr.titolo || '—' : L('nessuna')
      titoloEl.textContent = titolo
      autoreEl.textContent = tr?.artista || ''
      autoreEl.hidden = !tr?.artista
      albumEl.textContent = tr?.album || ''
      albumEl.hidden = !tr?.album
      const durata = tr && tr.inizio && tr.fine > tr.inizio ? ferma(tr.fine - tr.inizio) : ''
      misureEl.textContent = durata
      misureEl.hidden = !durata
      box.dataset.soggetto = tipo
      canvas.setAttribute('aria-label', tr ? (T[lang] || T.en).etichetta(titolo, tr.artista || '') : L('etichettaVuota'))
      targa()
      disegna(performance.now())
    }

    /** i cinque colori: spremuti sulla tavolozza, e scritti sulla didascalia al posto della tecnica */
    function swatches() {
      paletteEl.innerHTML = colori.map((c, i) => `<i style="background:${esc(c)};--i:${i}"></i>`).join('')
      coloriEl.innerHTML = colori.map((c) => `<span><i style="background:${esc(c)}" aria-hidden="true"></i>${esc(String(c).toUpperCase())}</span>`).join('')
    }

    async function colora(tr) {
      const mio = ++seq
      const seme = semi(tr ? `${tr.titolo}|${tr.artista}` : 'silenzio')
      let tipo = DBG.get('qsog') || (tr ? SOGGETTI[seme % SOGGETTI.length] : 'ritratto') // DBG
      const [p, S] = await Promise.all([api.palette(tr?.img, MURO), tipo === 'ritratto' ? sagoma(posaDi(a)) : null])
      if (mio !== seq) return
      // se l'immagine della chiocciola non arriva, niente ritratto: una composizione coi colori
      if (tipo === 'ritratto' && !S) tipo = 'astratto'
      colori = p
      swatches()
      api.stato(stato, tr ? L('fonte') : L('senza'), tr ? 'ok' : '')
      nuovoQuadro(tr, seme, tipo, S)
    }

    // ── la chiocciola sulla cornice: la scena vera di adesso, a turno se sono più d'una ──
    function veste() {
      const s = scene[Math.floor(Date.now() / GIRO) % scene.length]
      if (custode.dataset.scena === s) return
      custode.dataset.scena = s
      custode.src = `${CARTELLA}/${s}.webp`
    }
    // le pose che possono servire si scaldano subito, così il cambio non fa un lampo bianco
    const scalda = () => { for (const s of scene) { const i = new Image(); i.src = `${CARTELLA}/${s}.webp` } }

    function ciclo(ora) {
      raf = 0
      if (!attivo) return
      if (ora - ultimo >= 32) { ultimo = ora; avanza(); disegna(ora) }
      raf = requestAnimationFrame(ciclo)
    }
    function accendi() { if (!raf && !api.reduced() && attivo) raf = requestAnimationFrame(ciclo) }
    function spegni() { cancelAnimationFrame(raf); raf = 0 }

    // senza brano il soggetto è il ritratto della posa di adesso: se la posa cambia, si ricomincia il quadro
    const chiave = (y) => (y?.track ? `${y.track.titolo}|${y.track.artista}|${y.track.img}` : `posa:${posaDi(y)}`)
    const togli = api.onAdesso((x) => {
      const cambia = chiave(x) !== chiave(a)
      a = x
      scene = sceneDi(x)
      scalda()
      veste()
      if (cambia) colora(x.track)
      else if (api.reduced() && quadro) { const v = quante(progresso()); while (fatti < v) traccia(bctx, quadro.tratti[fatti++], quadro.w, quadro.h); targa(); disegna(performance.now()) }
    })

    let misura = ''
    const ro = new ResizeObserver(() => {
      const { w, h } = dimensioni()
      const m = `${Math.round(w)}x${Math.round(h)}`
      if (m === misura || !quadro) { misura = m; return }
      misura = m
      prepara()
      disegna(performance.now())
    })
    ro.observe(canvas)
    api.quandoVisibile(el, (v) => {
      attivo = v
      clearInterval(giro)
      giro = v ? setInterval(veste, 1000) : 0
      if (v) { veste(); accendi() } else spegni()
    })
    colora(a.track)
    accendi()
    return () => {
      togli(); spegni(); ro.disconnect(); clearInterval(giro)
    }
  },
}

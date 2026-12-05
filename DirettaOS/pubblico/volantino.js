// Diretta OS: il volantino. L'immagine caricata dalla regia (immagini.mjs) va in onda stampata sulla carta, da sola:
// - piena (una foto, uno screenshot, un RAW): un volantino. Il foglio ha la grana e le crespe di una carta vera (la
//   carta bianca di pzkko.it, /art/carta/bianco.webp), l'immagine ci è stampata sopra con l'inchiostro che si beve la
//   carta (moltiplica: dove l'immagine è chiara si vede il foglio), i colori un filo spenti, i neri che non sono neri e
//   un po' di retino. Poi la piega a metà, l'orecchia in un angolo, il nastro di carta (/art/nastro) e l'ombra.
// - trasparente (un PNG scontornato, un logo, un adesivo): un ritaglio. La carta segue la sagoma con un bordo bianco,
//   come tagliata con le forbici, e lo scotch la tiene su.
// Si disegna una volta sola, al doppio della grandezza (ingrandita dalla regia resta nitida), e poi sta ferma: in onda
// non costa niente. Le animate (GIF, APNG, WebP) restano vive: sotto la carta, sopra pieghe e nastro, in mezzo
// l'immagine che si muove (la sagoma del ritaglio è quella del primo fotogramma).
// Ogni immagine ha i suoi caso fissi (dal suo id): quanto è storta, dove sta il nastro, dove l'orecchia.
// I volantini sono quanti ne vuoi: «volantino» c'è sempre, gli altri (volantino2, volantino3…) nascono dalla regia, e
// ognuno è un pezzo a sé (immagini.mjs ha lo stesso controllo del nome).
export const VOLANTINO = /^volantino(?:[2-9]|[1-9]\d{1,5})?$/
export const VOLANTINO_NOMI = { volantino: 'Volantino' }
export const nomeVolantino = (p) => (p === 'volantino' ? 'Volantino' : `Volantino ${p.slice(9)}`)
// (sul muro a destra, sotto la punta della freccia di Adigeo e sopra i meme; con lo 0,5× la mensola è lì, quindi più piccolo)
export const VOLANTINO_POSTI = { '05': { volantino: [1440, 300, 0.7] }, '10': { volantino: [1340, 250, 1] } }
// quelli in più partono a scala, un po' più a sinistra e più giù del primo, così non si coprono del tutto (ogni sette
// si ricomincia)
export function postoVolantino(p, L) {
  const [x, y, s] = VOLANTINO_POSTI[L]?.volantino ?? VOLANTINO_POSTI['10'].volantino, n = +(p.slice(9) || 1)
  const k = n < 2 ? 0 : ((n - 2) % 7) + 1
  return [Math.round(x - 150 * k * s), Math.round(y + 60 * k * s), s]
}
// le carte, le stesse dei ritaglioCartai (pezzi.css, --carta-*); la bianca è un po' calda, come la carta da fotocopie
export const CARTE = { bianca: '#f8f5ee', crema: '#f4e9cf', gialla: '#ffe14d', azzurra: '#bfe1fb', rosa: '#ffc4dc', verde: '#c9eea0', lilla: '#dac8ff' }

const LUNGO = 520 // il lato lungo del foglio, in pixel del pezzo a scala 1
const Q = 2 // la tela è al doppio
const BORDO = 36 // attorno al foglio: lo spazio per l'ombra e per il nastro che sporge

const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild }
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c }
const carica = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(`non si apre: ${src}`)); i.src = src })
const arti = {}
const arte = (k) => (arti[k] ??= carica(`/art/${k}.webp`).catch(() => null))
// un generatore di numeri a caso che dà sempre gli stessi numeri per la stessa immagine
function casoDi(testo) {
  let a = 2166136261
  for (const c of String(testo)) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── la carta ──
// la grana: un rumore fermo, 256 × 256, che si ripete
let grana = null
function granaDi() {
  if (grana) return grana
  const c = tela(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256), R = casoDi('grana')
  for (let i = 0; i < d.data.length; i += 4) { const v = 206 + R() * 49; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0)
  return (grana = c)
}
// riempie (0, 0, w, h) di carta: il colore, le crespe del foglio vero, la grana, la luce che la attraversa
function carta(g, w, h, colore, crespe) {
  g.fillStyle = colore; g.fillRect(0, 0, w, h)
  g.save()
  g.globalCompositeOperation = 'multiply'
  if (crespe) {
    // (solo il mezzo del foglio: agli angoli c'è il suo nastro. Se il foglio è largo, la carta si gira)
    const sx = crespe.naturalWidth * 0.16, sy = crespe.naturalHeight * 0.14, sw = crespe.naturalWidth * 0.68, sh = crespe.naturalHeight * 0.72
    g.globalAlpha = 0.9
    if (w > h) { g.translate(w, 0); g.rotate(Math.PI / 2); g.drawImage(crespe, sx, sy, sw, sh, 0, 0, h, w); g.setTransform(1, 0, 0, 1, 0, 0) }
    else g.drawImage(crespe, sx, sy, sw, sh, 0, 0, w, h)
  }
  g.globalAlpha = 0.3
  g.fillStyle = g.createPattern(granaDi(), 'repeat')
  g.fillRect(0, 0, w, h)
  g.restore()
  const l = g.createLinearGradient(0, 0, w, h)
  l.addColorStop(0, 'rgba(255, 255, 255, .2)'); l.addColorStop(0.5, 'rgba(255, 255, 255, 0)'); l.addColorStop(1, 'rgba(70, 50, 20, .1)')
  g.fillStyle = l; g.fillRect(0, 0, w, h)
}

// ── la stampa: l'immagine come esce da una stampante su un foglio ──
// colori un filo spenti e caldi, un po' di retino a 45° (un punto per cella, grande quanto è scuro), i neri che non
// arrivano al nero (l'inchiostro su carta). Il bianco resta bianco: lì, moltiplicando, si vede la carta.
function stampa(src, sx, sy, sw, sh, w, h) {
  const c = tela(w, h), g = c.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height)
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width
  // (il retino è grigio, uguale sui tre colori, e largo più di tre pixel: più fitto, in webcam fa il moiré)
  const passo = 3.3 * Q, k = Math.SQRT1_2 / passo, retino = 0.09
  for (let i = 0, n = p.length; i < n; i += 4) {
    if (p[i + 3] === 0) continue
    let r = p[i], v = p[i + 1], b = p[i + 2]
    const l = 0.299 * r + 0.587 * v + 0.114 * b
    const x = (i >> 2) % W, y = ((i >> 2) - x) / W
    const u = (x + y) * k, q = (y - x) * k
    const du = u - Math.floor(u) - 0.5, dq = q - Math.floor(q) - 0.5
    const punto = du * du + dq * dq < (1 - l / 255) / Math.PI ? 0 : 255
    const d = (punto - l) * retino
    r = l + (r - l) * 0.84 + 4 + d; v = l + (v - l) * 0.84 + 1 + d; b = l + (b - l) * 0.84 - 6 + d
    p[i] = 16 + Math.min(255, Math.max(0, r)) * 0.937
    p[i + 1] = 16 + Math.min(255, Math.max(0, v)) * 0.937
    p[i + 2] = 16 + Math.min(255, Math.max(0, b)) * 0.937
  }
  g.putImageData(d, 0, 0)
  return c
}

// una piega dritta da (x0, y0) a (x1, y1): da una parte un filo di luce, dall'altra l'ombra che si apre
function piega(g, x0, y0, x1, y1, largo) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L
  const gr = g.createLinearGradient(x0 - nx * largo, y0 - ny * largo, x0 + nx * largo, y0 + ny * largo)
  gr.addColorStop(0, 'rgba(255, 255, 255, 0)'); gr.addColorStop(0.44, 'rgba(255, 255, 255, .26)')
  gr.addColorStop(0.5, 'rgba(50, 36, 20, .2)'); gr.addColorStop(0.6, 'rgba(50, 36, 20, .07)'); gr.addColorStop(1, 'rgba(50, 36, 20, 0)')
  const ex = dx / L * 4000, ey = dy / L * 4000
  g.fillStyle = gr
  g.beginPath()
  g.moveTo(x0 - ex - nx * largo, y0 - ey - ny * largo); g.lineTo(x1 + ex - nx * largo, y1 + ey - ny * largo)
  g.lineTo(x1 + ex + nx * largo, y1 + ey + ny * largo); g.lineTo(x0 - ex + nx * largo, y0 - ey + ny * largo)
  g.fill()
}

// un pezzo di nastro, centrato in (x, y), lungo «lungo», girato di «gradi»; specchio: girato da destra a sinistra
async function nastro(g, tipo, x, y, lungo, gradi, specchio = false) {
  const im = await arte(tipo)
  if (!im) return
  const alto = lungo * im.naturalHeight / im.naturalWidth
  g.save()
  g.translate(x, y); g.rotate(gradi * Math.PI / 180)
  if (specchio) g.scale(-1, 1)
  g.shadowColor = 'rgba(0, 0, 0, .24)'; g.shadowBlur = 3 * Q; g.shadowOffsetY = 1.5 * Q
  g.globalAlpha = 0.95
  g.drawImage(im, -lungo / 2, -alto / 2, lungo, alto)
  g.restore()
}

// ── il volantino: un foglio stampato ──
// vivo: l'immagine si muove (GIF…), quindi non si stampa qui: si lascia il suo posto («buco») fra la carta e il nastro
async function foglio(img, meta, colore, R, vivo) {
  const [bx, by, bw, bh] = meta.box ?? [0, 0, 1, 1]
  const nw = img.naturalWidth, nh = img.naturalHeight
  const sx = bx * nw, sy = by * nh, sw = Math.max(1, bw * nw), sh = Math.max(1, bh * nh), a = sw / sh
  const m = Math.round(LUNGO * 0.05)
  let W, H, iw, ih
  if (a >= 1) { W = LUNGO; iw = W - 2 * m; ih = Math.max(24, Math.round(iw / a)); H = ih + 2 * m }
  else { H = LUNGO; ih = H - 2 * m; iw = Math.max(24, Math.round(ih * a)); W = iw + 2 * m }
  const T = BORDO, X = (v) => v * Q
  const c = tela(X(W + 2 * T), X(H + 2 * T)), g = c.getContext('2d')
  const crespe = await arte('carta/bianco')
  // l'orecchia: un angolo di sotto piegato in avanti (dall'altra parte del nastro)
  const orecchia = Math.round(LUNGO * (0.055 + R() * 0.03)), destra = R() < 0.62
  const ox = destra ? W : 0, oy = H, sx2 = destra ? -1 : 1
  const forma = new Path2D()
  forma.moveTo(X(T), X(T)); forma.lineTo(X(T + W), X(T))
  if (destra) { forma.lineTo(X(T + W), X(T + H - orecchia)); forma.lineTo(X(T + W - orecchia), X(T + H)); forma.lineTo(X(T), X(T + H)) }
  else { forma.lineTo(X(T + W), X(T + H)); forma.lineTo(X(T + orecchia), X(T + H)); forma.lineTo(X(T), X(T + H - orecchia)) }
  forma.closePath()
  // l'ombra sul muro: una larga e morbida, una stretta dove la carta tocca
  g.save()
  g.fillStyle = colore
  g.shadowColor = 'rgba(0, 0, 0, .36)'; g.shadowBlur = X(15); g.shadowOffsetX = X(2); g.shadowOffsetY = X(7)
  g.fill(forma)
  g.shadowColor = 'rgba(0, 0, 0, .3)'; g.shadowBlur = X(2); g.shadowOffsetX = 0; g.shadowOffsetY = X(1)
  g.fill(forma)
  g.restore()
  // la carta e la stampa
  g.save()
  g.clip(forma)
  g.translate(X(T), X(T))
  carta(g, X(W), X(H), colore, crespe)
  if (!vivo) {
    g.globalCompositeOperation = 'multiply'
    g.drawImage(stampa(img, sx, sy, sw, sh, X(iw), X(ih)), X(m), X(m))
    g.globalCompositeOperation = 'source-over'
  }
  g.restore()
  // sopra l'immagine: le pieghe, l'orecchia, il nastro (per un'animata stanno su una tela loro, sopra)
  const s = vivo ? tela(c.width, c.height) : c, gs = s.getContext('2d')
  gs.save()
  gs.clip(forma)
  gs.translate(X(T), X(T))
  // piegato in due (e una volta su due anche in quattro): le pieghe non sono mai dritte del tutto
  const py = X(H * (0.46 + R() * 0.08)), storta = X((R() - 0.5) * 7)
  piega(gs, 0, py - storta, X(W), py + storta, X(10))
  if (R() < 0.5) { const px = X(W * (0.47 + R() * 0.06)), st2 = X((R() - 0.5) * 6); piega(gs, px - st2, 0, px + st2, X(H), X(9)) }
  // la carta si scurisce un filo sui bordi (è stata in mano, in tasca, al sole)
  const v = gs.createRadialGradient(X(W / 2), X(H / 2), X(Math.min(W, H) * 0.35), X(W / 2), X(H / 2), X(Math.hypot(W, H) * 0.56))
  v.addColorStop(0, 'rgba(80, 60, 30, 0)'); v.addColorStop(1, 'rgba(80, 60, 30, .13)')
  gs.fillStyle = v; gs.fillRect(0, 0, X(W), X(H))
  gs.restore()
  // l'orecchia: il triangolo dell'angolo, ribaltato sul foglio, col retro della carta un po' più scuro
  {
    const ax = X(T + ox + sx2 * orecchia), ay = X(T + oy), bxx = X(T + ox), byy = X(T + oy - orecchia), cx = X(T + ox + sx2 * orecchia), cy = X(T + oy - orecchia)
    gs.save()
    gs.beginPath(); gs.moveTo(ax, ay); gs.lineTo(bxx, byy); gs.lineTo(cx, cy); gs.closePath()
    gs.shadowColor = 'rgba(0, 0, 0, .3)'; gs.shadowBlur = X(4); gs.shadowOffsetX = X(-1.5 * sx2); gs.shadowOffsetY = X(-1.5)
    gs.fillStyle = colore; gs.fill()
    gs.shadowColor = 'transparent'
    const gr = gs.createLinearGradient((ax + bxx) / 2, (ay + byy) / 2, cx, cy)
    gr.addColorStop(0, 'rgba(255, 255, 255, .35)'); gr.addColorStop(1, 'rgba(60, 40, 20, .2)')
    gs.fillStyle = gr; gs.fill()
    gs.restore()
  }
  // il nastro: due pezzi di carta gommata agli angoli di sopra, uno solo in mezzo, oppure lo scotch in diagonale
  const tipo = R(), L = X(Math.min(132, Math.max(84, Math.min(W, H) * 0.42)))
  if (tipo < 0.45) {
    await nastro(gs, 'nastro/carta-gommata', X(T + 18), X(T + 12), L, -38 + R() * 8)
    await nastro(gs, 'nastro/carta-gommata', X(T + W - 18), X(T + 12), L, 38 - R() * 8)
  } else if (tipo < 0.75) {
    await nastro(gs, 'nastro/carta-gommata', X(T + W / 2 + (R() - 0.5) * W * 0.2), X(T + 3), L * 1.15, (R() - 0.5) * 9)
  } else {
    await nastro(gs, 'nastro/scotch-storto', X(T + 16), X(T + 14), L * 0.78, R() * 10 - 5)
    if (!destra) await nastro(gs, 'nastro/scotch-storto', X(T + W - 16), X(T + H - 14), L * 0.78, R() * 10 - 5)
    else await nastro(gs, 'nastro/scotch-storto', X(T + W - 16), X(T + 14), L * 0.78, R() * 10 - 5, true)
  }
  return { tele: vivo ? [c, s] : [c], w: W + 2 * T, h: H + 2 * T, buco: vivo ? { x: T + m, y: T + m, w: iw, h: ih, sx, sy, sw, sh } : null }
}

// la sagoma di un'animata: tutti i fotogrammi uno sopra l'altro (ImageDecoder di Chromium), così la carta sta sotto a
// tutto quello che prima o poi si disegna, non solo sotto al primo fotogramma. Senza ImageDecoder: null (vale il primo)
async function tuttiIFotogrammi(url, w, h) {
  if (!('ImageDecoder' in window)) return null
  const type = { gif: 'image/gif', png: 'image/png', webp: 'image/webp', avif: 'image/avif' }[url.split('.').pop()]
  try {
    if (!type || !(await ImageDecoder.isTypeSupported(type))) return null
    const dec = new ImageDecoder({ data: await (await fetch(url)).arrayBuffer(), type })
    await dec.tracks.ready
    const n = Math.min(dec.tracks.selectedTrack?.frameCount ?? 1, 200)
    const c = tela(w, h), g = c.getContext('2d')
    for (let i = 0; i < n; i++) { const { image } = await dec.decode({ frameIndex: i }); g.drawImage(image, 0, 0, w, h); image.close() }
    dec.close()
    return c
  } catch (e) { console.warn('volantino: i fotogrammi', e.message); return null }
}

// ── il ritaglio: la carta che segue la sagoma ──
async function ritaglio(img, meta, colore, R, vivo) {
  const [bx, by, bw, bh] = meta.box ?? [0, 0, 1, 1]
  const nw = img.naturalWidth, nh = img.naturalHeight
  // (un filo di margine attorno al disegno, per i bordi sfumati)
  const sx = Math.max(0, (bx - 0.004) * nw), sy = Math.max(0, (by - 0.004) * nh)
  const sw = Math.min(nw - sx, (bw + 0.008) * nw), sh = Math.min(nh - sy, (bh + 0.008) * nh), a = sw / sh
  const r = Math.round(LUNGO * (vivo ? 0.05 : 0.034)) // quanto bordo di carta attorno alla sagoma
  let iw, ih
  if (a >= 1) { iw = LUNGO - 2 * r; ih = Math.max(16, Math.round(iw / a)) } else { ih = LUNGO - 2 * r; iw = Math.max(16, Math.round(ih * a)) }
  const W = iw + 2 * r, H = ih + 2 * r, T = BORDO, X = (v) => v * Q
  const PW = X(W), PH = X(H)
  // la sagoma: dove l'immagine c'è davvero (l'alone quasi trasparente di un'ombra o di un bagliore non conta)
  const fonte = (vivo && await tuttiIFotogrammi(img.src, nw, nh)) || img
  const s = tela(PW, PH), gsa = s.getContext('2d', { willReadFrequently: true })
  gsa.drawImage(fonte, sx, sy, sw, sh, X(r), X(r), X(iw), X(ih))
  const ds = gsa.getImageData(0, 0, PW, PH), ps = ds.data
  for (let i = 0; i < ps.length; i += 4) { const al = Math.min(255, Math.max(0, (ps[i + 3] - 28) * 4)); ps[i] = ps[i + 1] = ps[i + 2] = 255; ps[i + 3] = al }
  gsa.putImageData(ds, 0, 0)
  // allargata di r tutto attorno: la sagoma disegnata in cerchio (a metà grandezza, poi ingrandita e ripassata netta)
  const mw = Math.ceil(PW / 2), mh = Math.ceil(PH / 2), rr = X(r) / 2
  const piccola = tela(mw, mh), gp = piccola.getContext('2d')
  gp.drawImage(s, 0, 0, mw, mh)
  const larga = tela(mw, mh), gl = larga.getContext('2d')
  gl.drawImage(piccola, 0, 0)
  for (const [raggio, quanti] of [[rr, 40], [rr * 0.66, 24], [rr * 0.33, 12]]) {
    for (let k = 0; k < quanti; k++) { const t = (k / quanti) * Math.PI * 2; gl.drawImage(piccola, Math.cos(t) * raggio, Math.sin(t) * raggio) }
  }
  const sagoma = tela(PW, PH), gg = sagoma.getContext('2d', { willReadFrequently: true })
  gg.imageSmoothingQuality = 'high'
  gg.drawImage(larga, 0, 0, PW, PH)
  const dm = gg.getImageData(0, 0, PW, PH), pm = dm.data
  for (let i = 3; i < pm.length; i += 4) pm[i] = Math.min(255, Math.max(0, (pm[i] - 96) * 4))
  gg.putImageData(dm, 0, 0)
  // la carta, tagliata come la sagoma
  const ritaglioCarta = tela(PW, PH), gf = ritaglioCarta.getContext('2d')
  carta(gf, PW, PH, colore, await arte('carta/bianco'))
  gf.globalCompositeOperation = 'destination-in'
  gf.drawImage(sagoma, 0, 0)
  // sul muro: l'ombra, la carta, l'immagine stampata
  const c = tela(X(W + 2 * T), X(H + 2 * T)), g = c.getContext('2d')
  g.save()
  g.shadowColor = 'rgba(0, 0, 0, .38)'; g.shadowBlur = X(13); g.shadowOffsetX = X(2); g.shadowOffsetY = X(6)
  g.drawImage(ritaglioCarta, X(T), X(T))
  g.shadowColor = 'rgba(0, 0, 0, .3)'; g.shadowBlur = X(2); g.shadowOffsetX = 0; g.shadowOffsetY = X(1)
  g.drawImage(ritaglioCarta, X(T), X(T))
  g.restore()
  g.drawImage(ritaglioCarta, X(T), X(T))
  if (!vivo) {
    g.globalCompositeOperation = 'multiply'
    g.drawImage(stampa(img, sx, sy, sw, sh, X(iw), X(ih)), X(T + r), X(T + r))
    g.globalCompositeOperation = 'source-over'
  }
  // lo scotch, dove la sagoma comincia in alto (cercando la colonna dove la carta arriva più su)
  const sopra = vivo ? tela(c.width, c.height) : c, gs = sopra.getContext('2d')
  let meglio = null
  for (let k = 0; k < 9; k++) {
    const fx = 0.3 + (k / 8) * 0.4 + (R() - 0.5) * 0.05, x = Math.round(PW * fx)
    let y = 0
    while (y < PH && pm[(y * PW + x) * 4 + 3] < 128) y++
    if (y < PH && (!meglio || y < meglio[1] - X(4))) meglio = [x, y]
  }
  if (meglio) await nastro(gs, R() < 0.5 ? 'nastro/scotch-storto' : 'nastro/carta-gommata', X(T) + meglio[0], X(T) + meglio[1] + X(5), X(Math.min(120, Math.max(70, Math.min(W, H) * 0.34))), (R() - 0.5) * 16, R() < 0.5)
  return { tele: vivo ? [c, sopra] : [c], w: W + 2 * T, h: H + 2 * T, buco: vivo ? { x: T + r, y: T + r, w: iw, h: ih, sx, sy, sw, sh } : null }
}

// ── il pezzo: uno per volantino ──
// (window.__volantino(p) dice cosa ha disegnato il volantino p, e in quanti millisecondi; senza p, il primo)
const FATTI = {}
window.__volantino = (p = 'volantino') => (FATTI[p] ? { ...FATTI[p] } : null)
export function creaVolantino(p = 'volantino', ricolloca = () => {}) {
  const el = $('<div class="volantino" data-tipo="vuoto"><div class="vo-foglio"></div></div>')
  const box = el.querySelector('.vo-foglio')
  let chiave = null, giro = 0
  const fatto = FATTI[p] = { tipo: 'vuoto', ms: 0, id: null }
  function svuota() { box.replaceChildren(); el.style.width = el.style.height = '0px'; el.dataset.tipo = 'vuoto' }
  svuota()
  async function disegna(v) {
    const mio = ++giro, t0 = performance.now()
    if (!v?.id || !v.file) { svuota(); Object.assign(fatto, { tipo: 'vuoto', id: null }); ricolloca(); return }
    let img
    try { img = await carica(`/immagini/${v.file}`); await img.decode?.().catch(() => {}) } catch (e) { console.warn('volantino:', e.message); return }
    if (mio !== giro) return
    const R = casoDi(v.id), colore = CARTE[v.carta] ?? CARTE.bianca, tipo = v.alfa ? 'ritaglio' : 'foglio'
    const storto = ((R() - 0.5) * 5).toFixed(2)
    const fatti = await (v.alfa ? ritaglio : foglio)(img, v, colore, R, !!v.animata)
    if (mio !== giro) return
    const pezzi = [fatti.tele[0]]
    if (fatti.buco) {
      // l'animata: l'immagine viva fra la carta e il nastro, tagliata come il disegno (box)
      const b = fatti.buco, vivo = document.createElement('div')
      vivo.className = 'vo-vivo'
      Object.assign(vivo.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` })
      const k = b.w / b.sw
      img.className = 'vo-gif'
      Object.assign(img.style, { width: `${img.naturalWidth * k}px`, height: `${img.naturalHeight * k}px`, left: `${-b.sx * k}px`, top: `${-b.sy * k}px` })
      vivo.append(img)
      pezzi.push(vivo, fatti.tele[1])
    }
    for (const c of fatti.tele) { c.className = 'vo-tela'; c.style.width = `${fatti.w}px`; c.style.height = `${fatti.h}px` }
    box.style.setProperty('--storto', `${storto}deg`)
    box.replaceChildren(...pezzi)
    el.style.width = `${fatti.w}px`; el.style.height = `${fatti.h}px`
    el.dataset.tipo = tipo
    Object.assign(fatto, { tipo, id: v.id, ms: Math.round(performance.now() - t0), animata: !!v.animata })
    ricolloca() // (è cambiata la grandezza: il pezzo si rimette a posto, anche su un muro)
  }
  return {
    el,
    // v: questo volantino nello stato (stato.volantini.pezzi[p]): l'immagine e la carta
    aggiorna(v) {
      const k = v?.id ? `${v.id}|${v.carta}|${v.file}` : ''
      if (k === chiave) return
      chiave = k
      disegna(v)
    },
    via() { giro++; delete FATTI[p] }, // (il volantino è stato tolto: un disegno a metà non serve più)
  }
}

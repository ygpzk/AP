// Diretta OS · le cornici per il video 16:9.
// Venti stili, tutti di pzkko: nastro di carta, nastro nero, scotch, puntine, graffette, carte, adesivi, tag, la lumaca,
// timbri, pennarello e il lime → viola. Sono disegnati sulla tela 1920 × 1080: il video resta sotto, la cornice sta sul
// bordo e negli angoli, e nella pagina dei pezzi sta sotto a tutti gli altri (pezzi.js).
// Lo stile 1 è il nastro di sempre (quattro tele col colore che gira, come cornice.gif); gli altri sono un collage delle
// immagini vere di pzkko.it (/art) e di CSS, fatto una volta sola quando lo stile cambia: poi sta fermo.
// Il catalogo è puro dati: lo leggono la pagina del pezzo, la regia, la galleria e il server.

export const CORNICE_STRISCE = [['cr-su', 0, 0, 1920, 16], ['cr-giu', 0, 1064, 1920, 16], ['cr-sx', 0, 16, 16, 1048], ['cr-dx', 1904, 16, 16, 1048]]
export const CORNICE_GIRO = 14

const W = 1920, H = 1080
const C = {
  lime: '#ccff00', viola: '#9d00ff', prugna: '#1d0a2e', rosso: '#d81e1e', penna: '#1446a0', verde: '#23864a',
  giallo: '#ffd21a', ink: '#161616', matita: '#5a544c', carta: '#fffdf6',
}

// ── i pezzi veri di pzkko.it/public/art, con le loro misure (larghezza × altezza) ──
const A = {
  'nastro/carta-gommata': [483, 183], 'nastro/nastro-nero': [468, 186], 'nastro/scotch-storto': [435, 417], 'nastro/puntina': [174, 201],
  'nastro/adesivo': [438, 441], 'nastro/resto-bianco': [429, 309], 'nastro/resto-giallo': [471, 267],
  'adesivi/concerto': [260, 280], 'adesivi/hello': [276, 216], 'adesivi/mn': [300, 218], 'adesivi/nutria': [266, 268],
  'adesivi/occhio': [246, 238], 'adesivi/pzkkonet': [310, 194], 'adesivi/strappato': [250, 272], 'adesivi/teschio': [242, 236],
  'adesivi/unimore': [282, 174],
  'chiocciola/striscia': [548, 518], 'chiocciola/dorme': [606, 528], 'chiocciola/parla': [571, 522],
  'tag/tag-arancio': [483, 390], 'tag/tag-azzurro': [450, 360], 'tag/tag-verde': [498, 360], 'tag/throwup-argento': [441, 375],
  'tag/stencil-chiocciola': [438, 315], 'tag/faccia': [261, 408], 'tag/scarabocchio': [429, 444],
  'penne/blu': [50, 642],
  logo: [364, 160],
}
const src = (nome) => (nome === 'logo' ? '/logo.svg' : `/art/${nome}.webp`)

// un numero a caso, ma sempre lo stesso per lo stesso seme: la cornice è uguale su ogni pagina
function caso(seme) { let s = seme; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 }
const t1 = (v) => Math.round(v * 10) / 10
const posto = (x, y, w, h, r = 0) => `left:${t1(x)}px;top:${t1(y)}px;width:${t1(w)}px;height:${t1(h)}px${r ? `;rotate:${t1(r)}deg` : ''}`
const qui = (x, y, w, h, r) => posto(x - w / 2, y - h / 2, w, h, r) // (dal centro)

// ── i mattoni del collage ──
// un'immagine di pzkko col centro in (x, y), larga w, girata di r gradi
function img(nome, x, y, w, r = 0, cls = '') {
  const [a, b] = A[nome]
  return `<img class="cp ${cls}" src="${src(nome)}" alt="" draggable="false" style="${qui(x, y, w, w * b / a, r)}">`
}
// un pezzo di nastro in CSS (carta, nero, lime, viola, scotch, pacco), coi denti alle due estremità come nei foglietti
const nastro = (x, y, w, h, r = 0, tipo = '') => `<i class="cp cp-nastro ${tipo}" style="${qui(x, y, w, h, r)}"></i>`
// i nastri tutto attorno al bordo, un po' storti e accavallati
function attorno(R, { w = 440, h = 40, d = 14, tipo = () => '', g = 1.3 } = {}) {
  let o = '', i = 0
  const fila = (len) => { const n = Math.ceil(len / (w * .84)); return Array.from({ length: n }, (_, k) => (len / n) * (k + .5)) }
  const storto = () => (R() - .5) * 2 * g
  for (const x of fila(W)) {
    o += nastro(x + (R() - .5) * 40, d + (R() - .5) * 5, w, h, storto(), tipo(i++))
    o += nastro(x + (R() - .5) * 40, H - d + (R() - .5) * 5, w, h, storto(), tipo(i++))
  }
  for (const y of fila(H)) {
    o += nastro(d + (R() - .5) * 5, y + (R() - .5) * 30, w, h, 90 + storto(), tipo(i++))
    o += nastro(W - d + (R() - .5) * 5, y + (R() - .5) * 30, w, h, 90 + storto(), tipo(i++))
  }
  return o
}
// una striscia di carta lungo un lato, strappata dalla parte del video
function banda(lato, s, cls, seme, j = 8, passo = 13) {
  const R = caso(seme), lungo = lato === 'su' || lato === 'giu' ? W : H, S = s + j
  const d = Array.from({ length: Math.ceil(lungo / passo) + 1 }, (_, i) => [Math.min(lungo, i * passo), s + (R() - .5) * j]).reverse()
  const L = {
    su: [posto(0, 0, W, S), [[0, 0], [W, 0], ...d]],
    giu: [posto(0, H - S, W, S), [[0, S], [W, S], ...d.map(([a, b]) => [a, S - b])]],
    sx: [posto(0, 0, S, H), [[0, 0], [0, H], ...d.map(([a, b]) => [b, a])]],
    dx: [posto(W - S, 0, S, H), [[S, 0], [S, H], ...d.map(([a, b]) => [S - b, a])]],
  }[lato]
  return `<i class="cp cp-banda ${cls}" style="${L[0]};clip-path:polygon(${L[1].map(([a, b]) => `${t1(a)}px ${t1(b)}px`).join(',')})"></i>`
}
const quattro = (s, cls, seme, j) => ['su', 'giu', 'sx', 'dx'].map((l, i) => banda(l, s, cls, seme + i * 7, j)).join('')
// l'ombra di un gruppo: una sola, sul gruppo intero (il clip-path dei pezzi la taglierebbe)
const ombra = (html, cls = '') => `<div class="cp-ombra ${cls}">${html}</div>`
// una scritta col centro in (x, y)
const scritta = (t, x, y, r, cls, st = '') => `<b class="cp cp-s ${cls}" style="left:${t1(x)}px;top:${t1(y)}px;rotate:${t1(r)}deg;${st}">${t}</b>`
// un timbro di gomma: rettangolo (o tondo con la scritta in giro), consumato
function timbro(t, x, y, r, colore, dim = 34) {
  return `<b class="cp cp-s cp-timbro" style="left:${t1(x)}px;top:${t1(y)}px;rotate:${r}deg;color:${colore};font-size:${dim}px">${t}</b>`
}
function timbroTondo(giro, centro, x, y, d, r, colore) {
  const id = `tt${Math.round(x)}${Math.round(y)}`
  return `<svg class="cp cp-timbro-tondo" viewBox="0 0 200 200" style="${qui(x, y, d, d, r)};color:${colore}"><defs><path id="${id}" d="M100 100m-70 0a70 70 0 1 1 140 0a70 70 0 1 1-140 0"/></defs>`
    + '<circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="100" cy="100" r="50" fill="none" stroke="currentColor" stroke-width="4"/>'
    + `<text font-size="24" font-weight="700" fill="currentColor"><textPath href="#${id}" textLength="432" lengthAdjust="spacing">${giro}</textPath></text>`
    + `<text x="100" y="116" text-anchor="middle" font-size="46" fill="currentColor">${centro}</text></svg>`
}
// un foglietto colorato, col nastro sopra e la scritta a mano
function foglietto(x, y, w, h, r, carta, t, cls, R) {
  return `<div class="cp cp-foglio ${carta}" style="${qui(x, y, w, h, r)}"><span class="${cls}">${t}</span></div>`
    + nastro(x + (R() - .5) * 20, y - h / 2 + 4, w * .58, 32, r + (R() - .5) * 8)
}
// la graffetta dritta (la prima delle due nell'immagine di pzkko), larga w
const graffetta = (x, y, w, r = 0) => `<i class="cp cp-graffetta" style="${qui(x, y, w, w * 32 / 353, r)};--k:${t1(w / 353 * 100) / 100}"></i>`
// le lettere ritagliate dai giornali, ognuna su un pezzo di carta diverso
function ritaglio(testo, x, y, R, dim = 46) {
  const carte = ['rc-bianco', 'rc-nero', 'rc-giallo', 'rc-giornale', 'rc-lime', 'rc-rosa', 'rc-viola', 'rc-azzurro']
  const font = ['cp-fa', 'cp-mac', 'cp-nord', 'cp-pd', 'cp-marker', 'cp-mono']
  let o = '', cx = x
  for (const c of testo) {
    if (c === ' ') { cx += dim * .45; continue }
    const k = dim * (.78 + R() * .42)
    o += `<b class="cp cp-s cp-ritaglio ${carte[Math.floor(R() * carte.length)]} ${font[Math.floor(R() * font.length)]}" style="left:${t1(cx)}px;top:${t1(y + (R() - .5) * 10)}px;rotate:${t1((R() - .5) * 16)}deg;font-size:${t1(k)}px">${c}</b>`
    cx += k * .82
  }
  return o
}
// ── il pennarello e la penna: righe a mano, che non chiudono mai perfette negli angoli ──
const mezzo = (a, b) => `${t1((a[0] + b[0]) / 2)} ${t1((a[1] + b[1]) / 2)}`
function liscio(p) {
  let d = `M${t1(p[0][0])} ${t1(p[0][1])}`
  for (let i = 1; i < p.length - 1; i++) d += ` Q${t1(p[i][0])} ${t1(p[i][1])} ${mezzo(p[i], p[i + 1])}`
  return d + ` L${t1(p.at(-1)[0])} ${t1(p.at(-1)[1])}`
}
function riga(x0, y0, x1, y1, R, j, passo = 120) {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / passo)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L
  return liscio(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, o = (i === 0 || i === n ? .4 : 1) * (R() - .5) * 2 * j
    return [x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]
  }))
}
function amano(ins, R, j, oltre = 18) {
  const a = ins, b = W - ins, c = H - ins, o = () => oltre * (.5 + R())
  return [riga(a - o(), a, b + o(), a + (R() - .5) * 6, R, j), riga(b, a - o(), b + (R() - .5) * 6, c + o(), R, j),
    riga(b + o(), c, a - o(), c + (R() - .5) * 6, R, j), riga(a, c + o(), a + (R() - .5) * 6, a - o(), R, j)].join(' ')
}
const svg = (corpo, cls = '') => `<svg class="cp cp-svg ${cls}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${corpo}</svg>`
const tratto = (d, colore, w, extra = '') => `<path d="${d}" fill="none" stroke="${colore}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
// una spirale a penna (lo scarabocchio di chi aspetta)
function spirale(cx, cy, r, giri, R) {
  const p = []
  for (let a = 0; a <= giri * Math.PI * 2; a += .35) { const k = r * a / (giri * Math.PI * 2); p.push([cx + Math.cos(a) * k + (R() - .5) * 2, cy + Math.sin(a) * k + (R() - .5) * 2]) }
  return liscio(p)
}
function stella(cx, cy, r, rot = 0) {
  const p = Array.from({ length: 6 }, (_, i) => { const a = rot + i * Math.PI * 4 / 5 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] })
  return `M${p.map(([x, y]) => `${t1(x)} ${t1(y)}`).join(' L')}`
}
const cuore = (x, y, s) => `M${x} ${y + s * .3}c${-s * .5} ${-s * .6} ${-s} ${-s * .1} ${-s * .5} ${s * .45}L${x} ${y + s * .9}l${s * .5} ${-s * .45}c${s * .5} ${-s * .55} 0 ${-s * 1.05} ${-s * .5} ${-s * .45}z`

// ── i 20 stili ──
const st = (n, nome, famiglia, cose, extra = {}) => ({ n, nome, famiglia, tipo: extra.tipo ?? nome.replace(/\s+/g, '-'), cose, ...extra })

export const CORNICI = [
  // 1-3: il nastro
  st(1, 'nastro', 'nastro', null, { tipo: 'nastro' }),
  st(2, 'carta gommata', 'nastro', () => {
    const R = caso(2)
    return attorno(R, { w: 430, h: 40, d: 13 })
      + img('nastro/carta-gommata', 44, 44, 230, -42) + img('nastro/carta-gommata', W - 44, 44, 230, 42)
      + img('nastro/carta-gommata', 44, H - 44, 230, 42) + img('nastro/carta-gommata', W - 44, H - 44, 230, -42)
      + timbro('pzk', 1690, 1066, -4, C.rosso, 20)
  }),
  st(3, 'nastro nero', 'nastro', () => {
    const R = caso(3)
    return attorno(R, { w: 470, h: 42, d: 14, tipo: () => 'nero' })
      + nastro(250, 24, 400, 52, -2, 'nero') + scritta('pzk · in diretta', 250, 25, -2, 'cp-marker', 'color:#f6f4f8;font-size:28px')
      + nastro(W - 230, H - 24, 330, 50, 1.6, 'nero') + scritta('pzkko ♥', W - 230, H - 25, 1.6, 'cp-marker', `color:${C.lime};font-size:30px`)
      + img('nastro/nastro-nero', 40, H - 40, 220, 40) + img('nastro/nastro-nero', W - 40, 40, 220, 40)
  }),

  // 4-6: attaccata al muro
  st(4, 'foto', 'attaccata', () => '<i class="cp cp-foto"></i>'
    + scritta('pzkko, in diretta ♥', W / 2, H - 23, -1, 'cp-mano', `color:${C.penna};font-size:42px`)
    + img('nastro/scotch-storto', 40, 40, 250, 4, 'cp-om') + img('nastro/scotch-storto', W - 40, 40, 250, 86, 'cp-om')
    + img('nastro/scotch-storto', 40, H - 40, 250, 94, 'cp-om') + img('nastro/scotch-storto', W - 40, H - 40, 250, -6, 'cp-om')),
  st(5, 'bacheca', 'attaccata', () => {
    const R = caso(5)
    return ombra(quattro(11, 'crema', 50, 7))
      + foglietto(W - 150, 140, 200, 170, 4, 'giallo', 'ciao<br>chat!', 'cp-marker', R)
      + img('nastro/puntina', 36, 34, 60, -8, 'cp-om') + img('nastro/puntina', W - 36, 32, 60, 6, 'cp-om')
      + img('nastro/puntina', 36, H - 36, 60, 10, 'cp-om') + img('nastro/puntina', W - 36, H - 36, 60, -4, 'cp-om')
      + img('nastro/puntina', W / 2, 24, 56, 2, 'cp-om') + img('nastro/puntina', W - 150, 72, 52, 0, 'cp-om')
  }),
  st(6, 'spillato', 'attaccata', () => {
    const R = caso(6)
    let g = ''
    for (let x = 160; x < W; x += 320) { g += graffetta(x + (R() - .5) * 40, 10, 86, (R() - .5) * 8); g += graffetta(x + (R() - .5) * 40, H - 10, 86, (R() - .5) * 8) }
    for (let y = 230; y < H - 100; y += 310) { g += graffetta(10, y + (R() - .5) * 40, 86, 90 + (R() - .5) * 8); g += graffetta(W - 10, y + (R() - .5) * 40, 86, 90 + (R() - .5) * 8) }
    return ombra(quattro(18, 'bianco', 60, 9)) + g
      + img('nastro/resto-giallo', 96, 70, 200, -14, 'cp-om') + img('nastro/resto-bianco', W - 100, 70, 190, 10, 'cp-om')
      + img('nastro/resto-giallo', W - 100, H - 62, 200, 170, 'cp-om')
  }),

  // 7-11: i segni
  st(7, 'lime viola', 'segni', () => '<i class="cp cp-pzkko"></i>'
    + img('logo', 170, H - 82, 230, -4, 'cp-om') + scritta('in diretta', W - 150, 58, 3, 'cp-app')
    + nastro(W - 150, 30, 120, 30, -6)),
  st(8, 'evidenzia', 'segni', () => {
    const R = caso(8)
    const ev = (x0, y0, x1, y1, w, c = C.lime) => tratto(riga(x0, y0, x1, y1, R, 2.5, 260), c, w, 'stroke-linecap="butt" stroke-opacity=".7"')
    return svg(ev(-30, 20, 1100, 27, 42) + ev(940, 25, W + 30, 18, 38) + ev(W - 21, -30, W - 26, 620, 40) + ev(W - 25, 520, W - 20, H + 30, 44)
      + ev(W + 30, H - 22, 820, H - 27, 40) + ev(980, H - 25, -30, H - 20, 44) + ev(22, H + 30, 25, 470, 42) + ev(24, 580, 19, -30, 38)
      + ev(1260, H - 58, W + 20, H - 52, 30, C.giallo) + ev(-20, 62, 330, 58, 26, C.giallo))
      + scritta('pzk!', 96, 34, -4, 'cp-marker', `color:${C.ink};font-size:44px`)
      + scritta('da non perdere', W - 300, H - 60, -2, 'cp-marker', `color:${C.ink};font-size:34px`)
  }),
  st(9, 'pennarello', 'segni', () => {
    const R = caso(9)
    return svg(tratto(amano(20, R, 5), C.ink, 7) + tratto(amano(34, R, 6), C.viola, 3.5, 'opacity=".9"')
      + tratto(stella(110, 112, 30, .2), C.ink, 5) + tratto(riga(70, H - 54, 260, H - 70, R, 3, 60), C.viola, 5)
      + tratto(`M${W - 290} 90 q40 -40 80 -6 t70 10`, C.ink, 5) + tratto(`M${W - 150} 94 l-16 -14 m16 14 l-20 6`, C.ink, 5))
      + scritta('pzk', 160, H - 100, -7, 'cp-marker cp-contorno', `color:${C.lime};font-size:66px`)
      + img('tag/faccia', W - 92, 150, 104, 8) + img('tag/scarabocchio', W - 120, H - 120, 190, -6)
  }),
  st(10, 'quaderno', 'segni', () => {
    const R = caso(10)
    return svg(tratto(amano(16, R, 4), C.penna, 5) + tratto(amano(24, R, 5), C.penna, 3, 'opacity=".75"')
      + tratto(spirale(W - 96, 100, 50, 4, R), C.penna, 3.6) + tratto(spirale(88, H - 130, 40, 3, R), C.penna, 3.6)
      + tratto(riga(70, 104, 500, 96, R, 2, 70), C.rosso, 5) + tratto(cuore(W - 320, 44, 32), C.rosso, 4)
      + tratto(stella(W - 240, H - 96, 22, .4), C.penna, 3.4) + tratto(stella(640, 60, 16, .1), C.penna, 3.2))
      + scritta('appunti del live', 284, 66, -2, 'cp-mano', `color:${C.penna};font-size:60px`)
      + scritta('pzkko ✎', W - 360, H - 64, -3, 'cp-mano', `color:${C.penna};font-size:58px`)
      + img('penne/blu', 620, H - 42, 34, 86, 'cp-om')
  }),
  st(11, 'timbri', 'segni', () => '<i class="cp cp-filo"></i>'
    + timbro('in onda', 190, 74, -7, C.rosso, 36) + timbro('pzk', W - 170, 96, 8, C.rosso, 64)
    + timbro('originale', W - 260, H - 70, -4, C.viola, 32) + timbroTondo('PZKKO ★ MANTOVA ★ IN DIRETTA ★ ', 'pzk', 150, H - 150, 210, -12, C.penna)),

  // 12-17: il collage
  st(12, 'adesivi', 'collage', () => [
    ['adesivi/hello', 250, 50, 150, 7], ['nastro/adesivo', 84, 86, 190, -14],
    ['adesivi/mn', W - 250, 42, 150, -5], ['adesivi/teschio', W - 76, 84, 150, 9],
    ['adesivi/occhio', 296, H - 40, 120, -12], ['adesivi/pzkkonet', 120, H - 72, 210, 6],
    ['adesivi/unimore', W - 420, H - 26, 150, -4], ['adesivi/concerto', W - 250, H - 50, 120, 10], ['adesivi/nutria', W - 84, H - 84, 150, -9],
    ['adesivi/strappato', 6, 540, 90, 5], ['adesivi/strappato', W - 4, 420, 80, -8],
  ].map((a) => img(...a, 'cp-om')).join('')),
  st(13, 'tag', 'collage', () => {
    const R = caso(13)
    return svg(`<filter id="cp-spray" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>`
      + tratto(amano(12, R, 4), C.viola, 24, 'opacity=".55" filter="url(#cp-spray)"') + tratto(amano(12, caso(31), 4), C.viola, 6, 'opacity=".9"'))
      + img('tag/stencil-chiocciola', W / 2, 30, 140, 0)
      + img('tag/tag-arancio', 190, 96, 330, -6) + img('tag/tag-azzurro', W - 190, 92, 300, 5)
      + img('tag/throwup-argento', 170, H - 104, 250, 4) + img('tag/tag-verde', W - 180, H - 96, 300, -4)
  }),
  st(14, 'lumaca', 'collage', () => {
    const R = caso(14), b = amano(12, R, 3)
    return svg(tratto(b, C.lime, 9, 'opacity=".6"') + tratto(b, '#fff', 2.2, 'opacity=".65" transform="translate(-2 -2)"'))
      + img('chiocciola/parla', 116, 112, 190, -4) + img('chiocciola/dorme', W - 120, 96, 200, 3)
      + `<div class="cp cp-strada" style="${posto(0, H - 150, 160, 150)}">${img('chiocciola/striscia', 80, 75, 150, 0)}</div>` // (striscia sulla sua bava)
  }, { anim: 'striscia' }),
  st(15, 'foglietti', 'collage', () => {
    const R = caso(15)
    return svg(tratto(amano(22, R, 3), C.matita, 2.6, 'stroke-dasharray="14 11" opacity=".85"'))
      + foglietto(118, 110, 190, 170, -5, 'giallo', 'ciao!', 'cp-marker', R)
      + foglietto(W - 122, 104, 190, 160, 4, 'azzurro', 'in<br>diretta', 'cp-mano', R)
      + foglietto(120, H - 106, 190, 160, 3, 'rosa', 'pzk ♥', 'cp-marker', R)
      + foglietto(W - 126, H - 110, 200, 170, -4, 'lime', 'resta<br>qui', 'cp-mano', R)
  }),
  st(16, 'ritagli', 'collage', () => {
    const R = caso(16)
    return ombra(banda('su', 24, 'giornale', 161, 12) + banda('giu', 28, 'giornale', 162, 12) + banda('sx', 16, 'giornale', 163, 10) + banda('dx', 16, 'giornale', 164, 10))
      + ritaglio('IN DIRETTA', 70, H - 44, R, 54) + ritaglio('PZK', W - 220, 44, R, 64)
  }),
  st(17, 'pacco', 'collage', () => ombra(quattro(30, 'kraft', 170, 9))
    + nastro(W / 2, 20, 620, 54, -.6, 'pacco') + nastro(W / 2, H - 20, 620, 54, .5, 'pacco')
    + scritta('↑↑ alto', W - 220, 18, 0, 'cp-stencil', 'font-size:24px') + scritta('↑↑ alto', 220, H - 18, 180, 'cp-stencil', 'font-size:24px')
    + img('tag/stencil-chiocciola', 120, 96, 180, -6)
    + `<div class="cp cp-etichetta" style="${qui(220, H - 92, 300, 112, -3)}"><small>mittente</small><b>PZKKO</b><span>46100 Mantova · in diretta</span><i></i></div>`
    + timbro('fragile', W - 200, H - 82, -8, C.rosso, 42)),

  // 18-20: la luce e il pzk
  st(18, 'neon', 'pzk', () => '<i class="cp cp-neon lime"></i><i class="cp cp-neon viola"></i>'
    + scritta('pzkko', W - 190, H - 92, -6, 'cp-neon-t') + scritta('live', W - 330, H - 128, -6, 'cp-neon-t lime cp-sfarfalla'), { anim: 'neon' }),
  st(19, 'in onda', 'pzk', () => svg(['M34 154V34H154', `M${W - 154} 34H${W - 34}V154`, `M34 ${H - 154}V${H - 34}H154`, `M${W - 154} ${H - 34}H${W - 34}V${H - 154}`]
    .map((d) => tratto(d, '#0b090e', 18, 'stroke-linecap="square"') + tratto(d, C.lime, 9, 'stroke-linecap="square"')).join(''))
    + '<b class="cp cp-rec"><i></i>in diretta</b>' + scritta('pzkko tv', W - 200, 82, 3, 'cp-app')
    + '<b class="cp cp-canale">ch 46 · mantova</b>' + img('logo', W - 170, H - 92, 170, -3, 'cp-om'), { anim: 'rec' }),
  st(20, 'pzk', 'pzk', () => {
    const R = caso(20)
    return attorno(R, { w: 400, h: 40, d: 13, tipo: (i) => ['lime', 'viola', ''][i % 3] })
      + img('nastro/adesivo', 92, 96, 190, -12, 'cp-om') + img('tag/tag-arancio', W - 200, 92, 300, 5)
      + img('adesivi/teschio', 104, H - 100, 150, -8, 'cp-om') + img('logo', W - 190, H - 96, 240, -4, 'cp-om')
      + img('chiocciola/striscia', 1320, H - 58, 110, 0) + timbro('pzk', 420, 48, -6, C.rosso, 30)
  }),
]

export const NOME_CORNICE = (n) => CORNICI.find((c) => c.n === n)?.nome ?? 'nastro'
export const STILE_CORNICE = (n) => {
  const k = Math.round(+n)
  return Number.isFinite(k) && k >= 1 && k <= CORNICI.length ? k : 1
}

// ── il markup comune: la tela del collage (gli stili 2-20); lo stile 1 ha le sue quattro tele ──
export const corniciHTML = () => '<div class="cp-tela"></div>'
export const corniceVecchiaHTML = () => `<i class="cr-carta su"></i><i class="cr-carta giu"></i><i class="cr-carta sx"></i><i class="cr-carta dx"></i>${CORNICE_STRISCE.map(([c, x, y, w, h]) => `<canvas class="${c}" width="${w}" height="${h}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></canvas>`).join('')}<i class="cr-scotch a"></i><i class="cr-scotch b"></i><i class="cr-scotch c"></i><i class="cr-scotch d"></i><i class="cr-alone"></i>`

// ── il nastro di sempre: ogni striscia prende il suo pezzo della stessa sfumatura conica attorno al centro ──
export function disegnaCorniceVecchia(radice, gradi) {
  if (!radice) return
  const tele = [...radice.querySelectorAll(':scope > canvas')].map((c, i) => ({ g: c.getContext('2d'), x: CORNICE_STRISCE[i][1], y: CORNICE_STRISCE[i][2], w: CORNICE_STRISCE[i][3], h: CORNICE_STRISCE[i][4] }))
  const a = (gradi - 90) * Math.PI / 180
  for (const { g, x, y, w, h } of tele) {
    if (!g) continue
    const s = g.createConicGradient(a, 960 - x, 540 - y)
    s.addColorStop(0, C.lime); s.addColorStop(.25, C.viola); s.addColorStop(.5, C.lime); s.addColorStop(.75, C.viola); s.addColorStop(1, C.lime)
    g.clearRect(0, 0, w, h)
    g.fillStyle = s
    g.fillRect(0, 0, w, h)
  }
}

// ── applica uno stile a un elemento .cornice: il collage si fa una volta per stile, poi si riusa ──
const fatte = new Map()
export function applicaCornice(el, n) {
  if (!el) return null
  const stile = CORNICI[STILE_CORNICE(n) - 1] ?? CORNICI[0]
  el.dataset.stile = String(stile.n)
  el.dataset.tipo = stile.tipo
  el.dataset.anim = stile.anim || ''
  const tela = el.querySelector('.cp-tela')
  if (tela) {
    if (!fatte.has(stile.n)) fatte.set(stile.n, stile.cose ? stile.cose() : '')
    tela.innerHTML = fatte.get(stile.n)
  }
  return stile
}

// PLOTTER (26.11): un plotter generativo. Il disegno nasce in un Web Worker (plotter.worker.js) da un seme, quindi
// può essere rifatto identico; qui si vede crescere tratto per tratto e si porta via in SVG. Quattro algoritmi:
// flusso (un campo di rumore), armoniche (pendoli), truchet (piastrelle) e rose.
//
//   apri()   apre il banco

import { creaFoglio, tela, ciclo, clamp, copia, it } from '/games/lab/lab.js'

const W = 1000, H = 700
const CARTA = '#f4efe1'
const ALGORITMI = [
  ['flusso', 'flusso', 'mille fili seguono un campo di rumore'],
  ['armoniche', 'armoniche', 'quattro pendoli per curva'],
  ['truchet', 'truchet', 'piastrelle con due archi'],
  ['rose', 'rose', 'rose di Grandi sovrapposte'],
]
// i segni delle quattro punte, serigrafati sulle chiavi
const SEGNI = {
  flusso: 'M2 6c4-3 8 3 12 0s8-3 12 0M2 11c4-3 8 3 12 0s8-3 12 0M2 16c4-3 8 3 12 0s8-3 12 0',
  armoniche: 'M13 3c7 0 9 8 0 8S4 19 13 19s7-8 0-8S6 3 13 3z',
  truchet: 'M3 2h20v18H3zM3 11a9 9 0 0 0 9-9M14 20a9 9 0 0 1 9-9',
  rose: 'M13 11C9 6 10 1.5 13 1.5S17 6 13 11C18 7 23.5 8 23.5 11S18 15 13 11C17 16 16 20.5 13 20.5S9 16 13 11C8 15 2.5 14 2.5 11S8 7 13 11z',
}
const PALETTE = {
  inchiostro: ['#161616', '#b3121f', '#1446a0', '#c98a00'],
  botanica: ['#14532d', '#65a30d', '#0e7490', '#161616'],
  sera: ['#5b21b6', '#c026d3', '#e8501c', '#7a1fa2'],
}
const S = { algo: 'flusso', seme: Math.floor(Math.random() * 99999) + 1, densita: 0.55, palette: 'inchiostro' }

let dlg = null, el = {}, telaSt = null, osservatore = null
let worker = null, risultato = null, progresso = 0, anim = null
let ultimaRichiesta = 0

function stato(testo) { if (el.stato) el.stato.textContent = testo }
function palette() { return PALETTE[S.palette] }

function disegna() {
  const ctx = telaSt?.ctx
  if (!ctx) return
  const w = telaSt.w, h = telaSt.h
  if (!w || !h) return
  ctx.fillStyle = '#dcd5c3'
  ctx.fillRect(0, 0, w, h)
  const s = Math.min(w / W, h / H)
  const ox = (w - W * s) / 2, oy = (h - H * s) / 2
  ctx.fillStyle = CARTA
  ctx.fillRect(ox, oy, W * s, H * s)
  // i segni di registro del foglio
  ctx.strokeStyle = 'rgba(22,22,22,.18)'
  ctx.lineWidth = 1
  for (const [cx, cy] of [[ox, oy], [ox + W * s, oy], [ox, oy + H * s], [ox + W * s, oy + H * s]]) {
    ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); ctx.stroke()
  }
  if (!risultato) return
  ctx.save()
  ctx.translate(ox, oy)
  ctx.scale(s, s)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const seg = risultato.segmenti
  const fine = Math.min(progresso, seg.length)
  let colore = -1
  for (let i = 0; i < fine; i++) {
    const g = seg[i]
    if (g[4] !== colore) {
      if (colore >= 0) ctx.stroke()
      colore = g[4]
      ctx.strokeStyle = palette()[colore] || '#161616'
      ctx.lineWidth = g[5]
      ctx.beginPath()
    }
    ctx.moveTo(g[0], g[1])
    ctx.lineTo(g[2], g[3])
  }
  if (colore >= 0) ctx.stroke()
  ctx.restore()
  // il cartellino del foglio, scritto a mano
  ctx.fillStyle = 'rgba(22,22,22,.55)'
  ctx.font = `${Math.max(11, Math.round(18 * s))}px "Permanent Marker","Comic Sans MS",cursive`
  ctx.fillText(`${S.algo}, seme ${S.seme}, ${Math.round(S.densita * 100)}%`, ox + 12, oy + H * s - 12)
  // la punta che traccia: il carrello attraversa il foglio all'altezza della penna, finché il disegno cresce
  if (fine > 0 && fine < seg.length) {
    const g = seg[fine - 1]
    const px = ox + g[2] * s, py = oy + g[3] * s
    const b = Math.max(8, 18 * s)
    ctx.fillStyle = 'rgba(40,38,34,.13)'
    ctx.fillRect(ox, py - b / 2, W * s, b)
    ctx.fillStyle = 'rgba(40,38,34,.4)'
    ctx.fillRect(ox, py - b / 2, W * s, 1.5)
    ctx.fillRect(ox, py + b / 2 - 1.5, W * s, 1.5)
    const p = penna(g[4])
    if (p.complete && p.naturalWidth) {
      const alta = Math.max(90, 200 * s), larga = alta * 60 / 492
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(0.34)
      ctx.drawImage(p, 0, 150, 60, 492, -larga / 2, -alta, larga, alta)
      ctx.restore()
    }
  }
}

// le penne vere (art/penne): nera, rossa e blu per l'inchiostro classico, la nera per le altre tavolozze
const PENNE = ['nera-aperta', 'rossa-aperta', 'blu']
const penne = {}
function penna(colore) {
  const nome = S.palette === 'inchiostro' ? (PENNE[colore] || PENNE[0]) : PENNE[0]
  if (!penne[nome]) { const i = new Image(); i.src = `/art/penne/${nome}.webp`; penne[nome] = i }
  return penne[nome]
}

function anima() {
  anim?.ferma()
  const totale = risultato?.segmenti.length || 0
  if (!totale) { stato('niente da disegnare'); return }
  let inizio = 0
  const durata = 1100
  anim = ciclo((t) => {
    if (!inizio) inizio = t
    const frazione = Math.min(1, (t - inizio) / durata)
    progresso = Math.floor(totale * frazione)
    disegna()
    if (frazione >= 1) {
      progresso = totale
      anim?.ferma(); anim = null
      stato(`${it(risultato.punti)} segmenti, pronto`)
    }
  })
}

function chiedi() {
  if (!('Worker' in window)) { stato('questo browser non ha i Web Worker'); return }
  stato('calcolo…')
  // la penna che sta ancora tracciando il disegno di prima si ferma: senza, il ciclo legge un risultato che non c'è più
  anim?.ferma(); anim = null
  progresso = 0
  risultato = null
  disegna()
  ultimaRichiesta++
  const mia = ultimaRichiesta
  worker?.terminate()
  worker = null
  try {
    worker = new Worker(new URL('./plotter.worker.js', import.meta.url), { type: 'module' })
  } catch (e) {
    stato('il worker non è partito'); console.error(e); return
  }
  worker.onmessage = (e) => {
    if (mia !== ultimaRichiesta) return
    if (e.data?.errore) { stato('errore nel disegno'); console.error(e.data.errore); return }
    risultato = e.data
    progresso = 0
    stato('disegno…')
    dlg.voce(`${e.data.paths.length} tracciati`)
    anima()
  }
  worker.onerror = (e) => { stato('errore nel worker'); console.error(e.message || e) }
  worker.postMessage({ algo: S.algo, seme: S.seme, densita: S.densita, larg: W, alt: H })
}

function svg() {
  if (!risultato) return ''
  const p = palette()
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="${CARTA}"/>
${risultato.paths.map((x) => `<path d="${x.d}" fill="none" stroke="${p[x.colore] || '#161616'}" stroke-width="${x.spessore}" stroke-linecap="round" stroke-linejoin="round"/>`).join('\n')}
</svg>`
}
async function salva() {
  if (!risultato) return
  const testo = svg()
  const blob = new Blob([testo], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `pzkko-plotter-${S.algo}-${S.seme}.svg`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
  dlg.voce('SVG salvato')
}
async function copiaSVG() {
  if (!risultato) return
  const ok = await copia(svg())
  dlg.voce(ok ? 'SVG copiato negli appunti' : 'non riesco a copiare l’SVG', !ok)
}

export async function apri() {
  if (!dlg) await costruisci()
  dlg.apri()
}

async function costruisci() {
  dlg = await creaFoglio({
    chiave: 'plotter',
    titolo: 'plotter',
    voce: 'un disegno per ogni seme',
    // il plotter da tavolo: la scocca color sabbia coi binari ai lati, il piano col foglio (il canvas, in proporzione col
    // foglio, così resta solo un filo di piano attorno) e il display davanti; a lato le quattro punte, il seme col dado,
    // la manopola della densità, i tre astucci d'inchiostro e le azioni sulla carta
    corpo: `<div class="pl-banco">
      <div class="pl-plotter">
        <div class="lab-scena pl-scena"><canvas data-tela aria-label="il disegno del plotter"></canvas></div>
        <div class="pl-fronte"><p class="pl-lcd"><b data-stato>pronto</b></p></div>
      </div>
      <div class="pl-comandi">
        <div class="pl-algo" role="group" aria-label="l'algoritmo">${ALGORITMI.map(([id, n]) => `<button type="button" class="lab-chiave pl-punta" data-algo="${id}" aria-pressed="${S.algo === id}"><svg viewBox="0 0 26 22" aria-hidden="true"><path d="${SEGNI[id]}"/></svg>${n}</button>`).join('')}</div>
        <p class="lab-solo-lettore" data-spiega>${ALGORITMI.find(([a]) => a === S.algo)[2]}</p>
        <div class="pl-regola">
          <label class="pl-seme"><span class="lab-seri">seme</span><input class="pl-input" type="number" inputmode="numeric" min="1" max="999999" step="1" data-seme value="${S.seme}" aria-label="il seme"></label>
          <button type="button" class="lab-chiave lab-chiave--senza pl-dado" data-dado aria-label="dado" title="dado"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.7"/><circle cx="16" cy="8" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="8" cy="16" r="1.7"/><circle cx="16" cy="16" r="1.7"/></svg></button>
          <label class="lab-manopola pl-manopola"><span class="lab-seri">densità</span><span class="lab-manopola__ghiera"><i></i><input class="lab-range" type="range" data-densita min="0.15" max="1" step="0.05" value="${S.densita}" aria-label="la densità"></span><b class="lab-valore" data-densita-val>${Math.round(S.densita * 100)}%</b></label>
        </div>
        <div class="pl-palette" role="group" aria-label="i colori">${Object.entries(PALETTE).map(([k, c]) => `<button type="button" class="lab-chiave pl-pal" data-palette="${k}" aria-pressed="${S.palette === k}" aria-label="${k}" title="${k}">${c.map((x) => `<i style="--c:${x}"></i>`).join('')}</button>`).join('')}</div>
        <div class="pl-azioni">
          <button type="button" class="lab-tasto--pieno" data-disegna>disegna</button><button type="button" class="lab-tasto" data-ferma>ferma</button>
          <button type="button" class="lab-tasto" data-svg>salva SVG</button><button type="button" class="lab-tasto" data-copia>copia SVG</button>
        </div>
      </div>
    </div>`,
  })
  const q = (s) => dlg.corpo.querySelector(s)
  el = { stato: q('[data-stato]') }
  const seme = q('[data-seme]'), dens = q('[data-densita]'), densVal = q('[data-densita-val]'), spiega = q('[data-spiega]')
  seme.addEventListener('input', () => { const n = Math.abs(parseInt(seme.value, 10)); S.seme = Number.isFinite(n) && n > 0 ? Math.min(999999, n) : 1 })
  dens.addEventListener('input', () => { S.densita = clamp(Number(dens.value), 0.15, 1); densVal.textContent = `${Math.round(S.densita * 100)}%` })
  dlg.corpo.addEventListener('click', (e) => {
    const algo = e.target.closest('[data-algo]')
    if (algo) {
      S.algo = algo.dataset.algo
      for (const b of dlg.corpo.querySelectorAll('[data-algo]')) b.setAttribute('aria-pressed', String(b === algo))
      spiega.textContent = ALGORITMI.find(([a]) => a === S.algo)[2]
      return chiedi()
    }
    const pal = e.target.closest('[data-palette]')
    if (pal) {
      S.palette = pal.dataset.palette
      for (const b of dlg.corpo.querySelectorAll('[data-palette]')) b.setAttribute('aria-pressed', String(b === pal))
      return disegna()
    }
    if (e.target.closest('[data-dado]')) { S.seme = Math.floor(Math.random() * 99999) + 1; seme.value = String(S.seme); return chiedi() }
    if (e.target.closest('[data-disegna]')) return chiedi()
    if (e.target.closest('[data-ferma]')) { anim?.ferma(); anim = null; stato('fermato'); return }
    if (e.target.closest('[data-svg]')) return salva()
    if (e.target.closest('[data-copia]')) return copiaSVG()
  })
  telaSt = tela(q('[data-tela]'))
  osservatore = new ResizeObserver(() => disegna())
  osservatore.observe(q('[data-tela]'))
  disegna()
  dlg.alChiudere(() => {
    anim?.ferma(); anim = null
    worker?.terminate(); worker = null
    osservatore?.disconnect(); osservatore = null
    telaSt?.ferma(); telaSt = null
    dlg?.dlg.remove(); dlg = null
  })
  chiedi()
}

// pzkko.it - la festa sul muro (20.12.2026).
//
// Quando Spotify suona, dentro le schede «adesso» cala un manifesto del muro:
// carta strappata, nastro, polaroid con vinile, titolo in Anton sull'evidenziatore,
// artista a pennarello, dettagli a macchina da scrivere e timbro live. Intorno,
// la saracinesca prende solo pennellate e scarabocchi nei colori di pzkko.
//
// Non è un overlay a tutto schermo e non ci sono topbar o luci neon. Il manifesto
// vive nella scheda compatta e in quella grande di Attività; ogni palco ha la sua
// tela per i coriandoli di carta. I colori estratti dalla copertina colorano soltanto
// l'etichetta del vinile e qualche accento, non la palette del muro.
//
// La coreografia WAAPI coordina 25 sistemi con uno startTime condiviso: foglio,
// nastri, polaroid, vinile, copertine, etichette, titoli, pennarelli, timbro,
// scarabocchi, didascalie, equalizzatore, canvas, pagina e muro. Al cambio il
// rotor continua a girare, accelera in uscita e rallenta all'arrivo del nuovo disco.
//
// Il dato è la vetrina di sempre (activity-feed.js -> vetrina.js). Senza musica
// non si monta niente; quando la musica si ferma si smonta tutto.

import { ascolta } from './vetrina.js'

const ATTESA_DROP = 500
const SCENA_INIZIALE = 6200
const SCENA_CAMBIO = 6800
const SEQ_INIZIO = 2600
const SEQ_CAMBIO = 3000
const DROP_INIZIO = 1500
const DROP_CAMBIO = 1800
const EASE = 'cubic-bezier(.2, .8, .2, 1)'
const EASE_SNAP = 'cubic-bezier(.2, .9, .25, 1)'
const MAX_SCHEGGE = 150

const el = (tag, cls, testo) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (testo != null) n.textContent = testo
  return n
}
const limita = (v, a, b) => Math.max(a, Math.min(b, v))

// ── i colori ────────────────────────────────────────────────────────────────

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > .5 ? d / (2 - max - min) : d / (max + min)
  let h
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return { h: h * 60, s, l }
}

function hslToRgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v] }
  const q = l < .5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const f = (t) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)]
}

function colore(h, s, l) {
  const [r, g, b] = hslToRgb(h, s, l)
  return { h, s, l, r, g, b, css: `rgb(${r}, ${g}, ${b})` }
}

function distanza(a, b) {
  let dh = Math.abs(a.h - b.h)
  if (dh > 180) dh = 360 - dh
  return dh + Math.abs(a.s - b.s) * 60 + Math.abs(a.l - b.l) * 40
}

function normalizza(scelti) {
  const base = scelti[0] || { h: 326, s: .8, l: .52 }
  const uno = colore(base.h, limita(Math.max(base.s, .62), 0, .94), limita(base.l, .36, .58))
  const due = colore(scelti[1]?.h ?? (base.h + 48) % 360, limita(Math.max(scelti[1]?.s ?? .6, .5), 0, .92), limita(scelti[1]?.l ?? .56, .42, .66))
  const tre = colore(scelti[2]?.h ?? (base.h + 96) % 360, limita(Math.max(scelti[2]?.s ?? .6, .58), 0, .95), limita(scelti[2]?.l ?? .6, .46, .7))
  const ink = colore(uno.h, limita(uno.s * .55, .2, .62), .82)
  const deep = colore(uno.h, limita(uno.s * .6, .25, .72), .07)
  return { uno, due, tre, ink, deep }
}

// Se la copertina non si lascia leggere (un'immagine senza CORS, un formato
// strano), si pesca una tavolozza dal titolo: sempre la stessa per lo stesso
// brano, così il sito non cambia colore a ogni aggiornamento.
const RIPIEGO = [
  [{ h: 326, s: .85, l: .54 }, { h: 45, s: .92, l: .58 }, { h: 188, s: .9, l: .55 }],
  [{ h: 268, s: .72, l: .55 }, { h: 340, s: .8, l: .6 }, { h: 190, s: .8, l: .55 }],
  [{ h: 18, s: .86, l: .55 }, { h: 48, s: .9, l: .6 }, { h: 150, s: .7, l: .5 }],
  [{ h: 200, s: .85, l: .52 }, { h: 280, s: .75, l: .6 }, { h: 330, s: .8, l: .58 }],
  [{ h: 150, s: .7, l: .48 }, { h: 50, s: .9, l: .58 }, { h: 210, s: .85, l: .55 }],
  [{ h: 0, s: .76, l: .55 }, { h: 30, s: .9, l: .6 }, { h: 220, s: .8, l: .55 }],
]
function ripiego(m) {
  let h = 2166136261
  for (const ch of `${m?.titolo || ''}${m?.artista || ''}`) {
    h ^= ch.codePointAt(0)
    h = Math.imul(h, 16777619)
  }
  return normalizza(RIPIEGO[(h >>> 0) % RIPIEGO.length])
}

function estrai(img) {
  const N = 40
  const c = document.createElement('canvas')
  c.width = c.height = N
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(img, 0, 0, N, N)
  const d = x.getImageData(0, 0, N, N).data
  const mappa = new Map()
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue
    const r = d[i], g = d[i + 1], b = d[i + 2]
    const { s, l } = rgbToHsl(r, g, b)
    if (l < .05 || l > .96) continue
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const e = mappa.get(k)
    if (e) { e.n++; e.r += r; e.g += g; e.b += b }
    else mappa.set(k, { n: 1, r, g, b })
  }
  const lista = []
  for (const e of mappa.values()) {
    const r = e.r / e.n, g = e.g / e.n, b = e.b / e.n
    const { h, s, l } = rgbToHsl(r, g, b)
    const peso = e.n * (.2 + s * 1.6) * (l > .08 && l < .92 ? 1 : .2)
    lista.push({ h, s, l, peso })
  }
  lista.sort((a, b) => b.peso - a.peso)
  const scelti = []
  for (const c of lista) {
    if (c.s < .15) continue
    if (scelti.every((s) => distanza(s, c) > 52)) scelti.push(c)
    if (scelti.length === 3) break
  }
  return normalizza(scelti.length ? scelti : [lista[0] || RIPIEGO[0][0]])
}

const cachePalette = new Map()
function paletteDa(url) {
  if (!url) return Promise.resolve(null)
  if (cachePalette.has(url)) return cachePalette.get(url)
  const p = new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.referrerPolicy = 'no-referrer'
    img.onload = () => {
      try { resolve(estrai(img)) } catch { resolve(null) }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
  cachePalette.set(url, p)
  return p
}

// ── lo stato ────────────────────────────────────────────────────────────────

let avviato = false
let ridotto = false
let testi = () => ({})
const calma = () => ridotto || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true

let stato = 'spento' // spento | acceso
let chiave = ''
let traccia = null
let copertina = ''
let palette = null
let paletteSeq = 0

let sfondo = null
const stadi = new Map() // root .adesso-live -> palco
let timerAccensione = 0, timerScena = 0, timerTrema = 0, timerResize = 0
let timerCoriandoli = 0, timerScoppio = 0, tokenCoriandoli = 0
let syncInCorso = false

let rAF = 0, ultimoPasso = 0, loopAttivo = false

// ── la tavolozza sulla pagina ──────────────────────────────────────────────

function applicaPalette(p) {
  palette = p
  const stile = document.documentElement.style
  // La tavolozza del muro resta quella di pzkko: dalla copertina arrivano solo
  // tre accenti, usati con parsimonia nell'etichetta e nei dettagli del disco.
  stile.setProperty('--fx-copertina-1', p.uno.css)
  stile.setProperty('--fx-copertina-2', p.due.css)
  stile.setProperty('--fx-copertina-3', p.tre.css)
}

function preparaPalette(m) {
  const seq = ++paletteSeq
  if (!palette) applicaPalette(ripiego(m))
  if (!m?.img) return
  paletteDa(m.img).then((p) => {
    if (!p || seq !== paletteSeq) return
    applicaPalette(p)
  })
}

// ── il fondo: il muro con pennellate e scarabocchi ─────────────────────────

function creaSfondo() {
  if (sfondo) return
  sfondo = el('div', 'festa-sfondo')
  sfondo.setAttribute('aria-hidden', 'true')
  sfondo.innerHTML = `
    <div class="festa__tinta"></div>
    <div class="festa__segni" aria-hidden="true">
      <i></i><i></i><i></i>
      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <g class="festa__tratto festa__tratto--rosso">
          <path d="M70 174c74-54 148-50 224 4m-25-22 28 24-34 14"/>
          <path d="m1032 112 10 25 27 2-21 18 7 27-23-14-24 12 8-26-20-19 27-1Z"/>
          <path d="M940 590c38-32 77-30 112 4m-18-19 21 21-27 11"/>
        </g>
        <g class="festa__tratto festa__tratto--blu">
          <path d="M112 650c-34-44 12-92 54-62 35 25 2 76-31 53-24-17-5-47 17-35"/>
          <path d="M770 706c86-26 172-24 258 5m-34-17 37 19-39 15"/>
          <path d="M1090 330v-74l42-12v70m-42-55 42-12"/>
        </g>
        <g class="festa__tratto festa__tratto--giallo">
          <path d="M280 92c58-18 116-17 174 2M302 112c45-12 90-11 135 1"/>
          <path d="m1080 710 8 18 20 2-16 13 5 20-17-11-18 9 6-19-15-14 20-1Z"/>
        </g>
      </svg>
    </div>
    <div class="festa__battito"></div>`
  document.body.prepend(sfondo)
}

function distruggiSfondo() {
  sfondo?.remove()
  sfondo = null
}

// ── i palchi dentro le schede «adesso» ─────────────────────────────────────

const visibile = (root) => root.isConnected && root.getClientRects().length > 0

function creaStadio(root) {
  if (stadi.has(root)) return stadi.get(root)
  root.classList.add('festa-radice')

  const palco = el('div', 'festa-palco')
  palco.setAttribute('aria-hidden', 'true')
  palco.innerHTML = `
    <div class="festa__scena"></div>
    <span class="festa__scotch" aria-hidden="true"></span>
    <svg class="festa__doodle festa__doodle--stella" viewBox="0 0 60 60" aria-hidden="true">
      <path d="m30 5 6 16 17 1-13 11 4 17-14-9-15 8 5-17L7 21l17-1Z"/>
      <path d="M30 17v25M18 29h24"/>
    </svg>
    <svg class="festa__doodle festa__doodle--freccia" viewBox="0 0 80 45" aria-hidden="true">
      <path d="M4 33c20-25 42-25 66-11M54 12l18 10-17 12"/>
      <path d="M12 40c18-12 36-13 54-5"/>
    </svg>
    <svg class="festa__doodle festa__doodle--giro" viewBox="0 0 55 55" aria-hidden="true">
      <path d="M46 29c0 15-13 23-25 17C8 39 7 24 17 17 26 10 41 15 40 26c-1 9-10 14-17 10-6-3-6-11-1-14 4-2 9 0 9 4"/>
    </svg>
    <div class="festa__centro">
      <div class="festa__testa">
        <span class="festa__kicker">pzkko · radio del muro</span>
        <span class="festa__timbro"><span></span><b>spotify</b></span>
      </div>
      <div class="festa__corpo">
        <div class="festa__poster">
          <span class="festa__vinile" aria-hidden="true"><span class="festa__vinile-gira"><i></i></span></span>
          <span class="festa__foto"><img class="festa__fronte" alt="" decoding="async"></span>
          <span class="festa__didascalia">lato a · pzkko</span>
          <span class="festa__nastro festa__nastro--a" aria-hidden="true"></span>
          <span class="festa__nastro festa__nastro--b" aria-hidden="true"></span>
        </div>
        <div class="festa__testo">
          <div class="festa__voce">adesso suona!</div>
          <div class="festa__titolo-box">
            <span class="festa__evidenzia" aria-hidden="true"></span>
            <div class="festa__vecchio" aria-hidden="true"></div>
            <div class="festa__titolo"></div>
          </div>
          <div class="festa__artista"></div>
          <div class="festa__sotto"></div>
          <div class="festa__eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
      </div>
      <div class="festa__piede"><span>pzkko · 33 giri</span><span class="festa__firma">pzk!</span></div>
    </div>
    <canvas class="festa__schegge" aria-hidden="true"></canvas>
    <div class="festa__lampo" aria-hidden="true"></div>`
  root.append(palco)

  const stage = {
    root,
    palco,
    centro: palco.querySelector('.festa__centro'),
    poster: palco.querySelector('.festa__poster'),
    vinile: palco.querySelector('.festa__vinile'),
    rotor: palco.querySelector('.festa__vinile-gira'),
    etichetta: palco.querySelector('.festa__vinile i'),
    fronte: palco.querySelector('.festa__fronte'),
    testoEl: palco.querySelector('.festa__testo'),
    timbro: palco.querySelector('.festa__timbro > span'),
    voceEl: palco.querySelector('.festa__voce'),
    titoloEl: palco.querySelector('.festa__titolo'),
    vecchioEl: palco.querySelector('.festa__vecchio'),
    artistaEl: palco.querySelector('.festa__artista'),
    sottoEl: palco.querySelector('.festa__sotto'),
    canvas: palco.querySelector('.festa__schegge'),
    lampo: palco.querySelector('.festa__lampo'),
    ctx: null,
    L: 0, H: 0, dpr: 1,
    schegge: [], anelli: [],
    copertina: null,
    scala: 7,
    mostrato: false,
    timerCoreografia: 0,
    timerDrop: 0,
    animations: [],
    vecchi: [],
    scambio: null,
  }
  stadi.set(root, stage)
  if (traccia) popolaStadio(stage, traccia)
  return stage
}

function sincronizza() {
  if (stato === 'spento') return
  creaSfondo()
  for (const [root, stage] of stadi) {
    if (!root.isConnected || !stage.palco.isConnected) {
      pulisciCoreografia(stage)
      stage.palco.remove()
      root.classList.remove('festa-radice')
      stadi.delete(root)
    }
  }
  for (const root of document.querySelectorAll('.adesso-live')) {
    if (!stadi.has(root)) creaStadio(root)
  }
  // una scheda appena aperta (l'Attività) deve entrare in scena subito
  if (document.documentElement.classList.contains('festa-scena') && traccia) {
    for (const stage of stadi.values()) {
      if (!stage.mostrato && visibile(stage.root)) {
        stage.mostrato = true
        popolaStadio(stage, traccia)
        apriStadio(stage, false)
        misuraPalco(stage)
      }
    }
  } else if (traccia && document.documentElement.classList.contains('festa-on')) {
    // la festa è già accesa e finita la scena: se compare un'altra scheda
    // «adesso» (si apre Attività), quella entra in scena da sola
    const freschi = new Set()
    for (const stage of stadi.values()) {
      if (!stage.mostrato && visibile(stage.root)) freschi.add(stage)
    }
    if (freschi.size) apriScene({ solo: freschi })
  }
}

function mettiCopertina(stage, url) {
  if (!stage) return
  if (url === stage.copertina) return
  stage.copertina = url || ''
  if (!url) {
    stage.fronte.hidden = true
    stage.fronte.removeAttribute('src')
    stage.poster.classList.add('is-vuota')
    return
  }
  stage.poster.classList.remove('is-vuota')
  stage.fronte.hidden = false
  stage.fronte.classList.remove('is-carica')
  stage.fronte.onload = () => stage.fronte.classList.add('is-carica')
  stage.fronte.onerror = () => {
    stage.fronte.hidden = true
    stage.poster.classList.add('is-vuota')
  }
  stage.fronte.src = url
}

function mettiTitolo(titoloEl, testo) {
  titoloEl.replaceChildren()
  const caratteri = [...testo].length
  const scala = caratteri <= 10 ? 7.4 : caratteri <= 16 ? 6.4 : caratteri <= 24 ? 5.2 : caratteri <= 34 ? 4.1 : caratteri <= 46 ? 3.2 : 2.5
  titoloEl.style.setProperty('--fx-scala', String(scala))
  let i = 0
  for (const parola of testo.split(/\s+/).filter(Boolean)) {
    const p = el('span', 'fx-parola')
    for (const ch of parola) {
      const n = i++
      const lettera = el('span', 'fx-lettera', ch)
      // Come una riga battuta a macchina: ordine leggibile, non lettere impazzite.
      lettera.style.setProperty('--d', `${Math.min(.42, n * .028).toFixed(3)}s`)
      lettera.style.setProperty('--r', `${((n % 5) - 2) * .7}deg`)
      p.appendChild(lettera)
    }
    titoloEl.appendChild(p)
  }
  return scala
}

function popolaStadio(stage, m, { vecchio = null } = {}) {
  if (!stage || !m) return
  if (vecchio?.titolo && vecchio.titolo !== m.titolo) {
    mettiTitolo(stage.vecchioEl, vecchio.titolo)
    stage.vecchioEl.classList.add('is-on')
  } else {
    stage.vecchioEl.textContent = ''
    stage.vecchioEl.classList.remove('is-on')
  }
  stage.scala = mettiTitolo(stage.titoloEl, m.titolo)
  const t = testi()
  stage.voceEl.textContent = t.festaVoce || t.listening || 'adesso suona!'
  stage.artistaEl.textContent = m.artista || ''
  stage.artistaEl.hidden = !m.artista
  stage.sottoEl.textContent = m.album || ''
  stage.sottoEl.hidden = !m.album
  mettiCopertina(stage, m.img)
  stage.palco.classList.toggle('is-suona', m.isPlaying === true)
  stage.timbro.textContent = t.live || 'live'
}

function pulisciVecchi(stage) {
  for (const el of stage.vecchi) el.remove()
  stage.vecchi.length = 0
  stage.scambio = null
  stage.vecchioEl.replaceChildren()
  stage.vecchioEl.classList.remove('is-on')
}

function pulisciCoreografia(stage) {
  clearTimeout(stage.timerCoreografia)
  clearTimeout(stage.timerDrop)
  for (const a of stage.animations) a.cancel()
  stage.animations.length = 0
  pulisciVecchi(stage)
  stage.palco.classList.remove('is-coreografia', 'is-cambio', 'is-inizio', 'is-pronto')
}

function regolaMovimento(stage, velocita) {
  for (const el of [stage.rotor, ...stage.palco.querySelectorAll('.festa__eq i')]) {
    for (const a of el.getAnimations()) a.playbackRate = velocita
  }
}

function finalizzaCoreografia(stage) {
  pulisciCoreografia(stage)
  stage.palco.classList.add('is-pronto')
  stage.palco.classList.toggle('is-suona', traccia?.isPlaying === true)
  stage.poster.classList.toggle('is-vuota', !traccia?.img)
  regolaMovimento(stage, 1)
}

function clonaRiga(stage, el) {
  if (!el || el.hidden) return null
  const clone = el.cloneNode(true)
  clone.classList.add('festa__clone')
  clone.style.left = `${el.offsetLeft}px`
  clone.style.top = `${el.offsetTop}px`
  clone.style.width = `${el.offsetWidth}px`
  clone.style.height = `${el.offsetHeight}px`
  stage.testoEl.append(clone)
  return clone
}

// Prima del cambio i due stati convivono: il vecchio esce, il nuovo è già
// caricato sotto. Così copertina ed etichetta non cambiano a metà dello schianto.
function preparaCambioStadio(stage, vecchio) {
  const vecchioHTML = stage.titoloEl.innerHTML
  const vecchiaScala = stage.titoloEl.style.getPropertyValue('--fx-scala')
  const righe = [clonaRiga(stage, stage.artistaEl), clonaRiga(stage, stage.sottoEl)].filter(Boolean)

  const copertina = stage.fronte.cloneNode(true)
  copertina.classList.add('festa__clone', 'festa__fronte--vecchia')
  copertina.style.inset = '0'
  stage.fronte.before(copertina)

  const etichetta = stage.etichetta.cloneNode(true)
  etichetta.classList.add('festa__etichetta--vecchia')
  etichetta.style.backgroundImage = getComputedStyle(stage.etichetta).backgroundImage
  stage.etichetta.after(etichetta)

  stage.vecchi.push(...righe, copertina, etichetta)
  stage.scambio = { righe, copertina, etichetta }
  popolaStadio(stage, traccia)
  stage.poster.classList.remove('is-vuota') // il segnaposto entra solo a cambio finito
  stage.vecchioEl.innerHTML = vecchioHTML
  stage.vecchioEl.style.setProperty('--fx-scala', vecchiaScala)
  stage.vecchioEl.classList.add('is-on')
}

// Una sola coreografia per ingresso e cambio. Tutti gli Animation condividono
// startTime: ritardi e stagger sono relativi allo stesso orologio, anche fra due
// schede. Sono 25 sistemi coordinati, più canvas, pagina e muro al drop.
function coreografia(stage, { iniziale = false, cambio = false, via = 0 } = {}) {
  const p = stage.palco
  const q = (s) => p.querySelector(s)
  const qa = (s) => [...p.querySelectorAll(s)]
  const T = cambio ? SEQ_CAMBIO : SEQ_INIZIO
  const D = cambio ? DROP_CAMBIO : DROP_INIZIO
  const start = via || document.timeline.currentTime + 60
  const x = getComputedStyle(stage.vinile).getPropertyValue('--fx-vinile-x').trim() || '16%'
  const vx = `${x} 0`
  const swap = stage.scambio
  const animations = stage.animations

  function A(target, frames, delay, duration, easing = EASE) {
    const els = typeof target === 'string' ? qa(target) : Array.isArray(target) ? target : [target]
    for (const el of els) {
      if (!el) continue
      // L'easing sta nel singolo tratto: applicarlo all'intera iterazione
      // distorcerebbe gli offset e farebbe arrivare il drop in anticipo.
      const tratti = frames.map((f, i) => i < frames.length - 1 ? { ...f, easing } : f)
      const a = el.animate(tratti, { delay, duration, easing: 'linear', fill: 'both' })
      a.startTime = start
      animations.push(a)
    }
  }
  function S(selector, frames, delay, step, duration, easing = EASE) {
    qa(selector).forEach((el, i) => A(el, frames, delay + Math.min(i * step, 420), duration, easing))
  }

  regolaMovimento(stage, cambio ? 3.4 : 1)

  // 1 · il foglio: anticipazione, caduta e assestamento.
  A(p, cambio ? [
    { translate: '0 0', rotate: '-.7deg', scale: '1', offset: 0 },
    { translate: '0 6px', rotate: '-1.5deg', scale: '.985', offset: .18 },
    { translate: '0 -4px', rotate: '.45deg', scale: '1.008', offset: .60 },
    { translate: '0 0', rotate: '-.7deg', scale: '1', offset: 1 },
  ] : [
    { opacity: 0, translate: '0 -34px', rotate: '-5deg', scale: '1.025', offset: 0 },
    { opacity: 1, translate: '0 4px', rotate: '1deg', scale: '1', offset: .55 },
    { translate: '0 -2px', rotate: '-1.2deg', scale: '1', offset: .78 },
    { opacity: 1, translate: '0 0', rotate: '-.7deg', scale: '1', offset: 1 },
  ], 0, T, EASE_SNAP)

  // 2 · il nastro in cima viene strappato e riattaccato.
  A(q('.festa__scotch'), cambio ? [
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: 0 },
    { opacity: 0, translate: '-12px -14px', rotate: '-14deg', scale: '1.15', offset: .20 },
    { opacity: 0, translate: '0 -18px', rotate: '8deg', scale: '1.35', offset: .44 },
    { opacity: 1, translate: '0 2px', rotate: '-4deg', scale: '.96', offset: .62 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: .78 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: 1 },
  ] : [
    { opacity: 0, translate: '0 -14px', rotate: '-12deg', scale: '1.5' },
    { opacity: 1, translate: '0 2px', rotate: '-2deg', scale: '.96', offset: .72 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1' },
  ], cambio ? 0 : 130, cambio ? T : 520, EASE_SNAP)

  // 3–4 · i due nastri della polaroid hanno tempi diversi ma lo stesso drop.
  const nastri = (prima, dopo, ritardo) => cambio ? [
    { opacity: .92, translate: '0 0', rotate: prima, scale: '1', offset: 0 },
    { opacity: 0, translate: '-14px -14px', rotate: dopo, scale: '1.15', offset: .20 + ritardo },
    { opacity: 0, translate: '0 -16px', rotate: dopo, scale: '1.25', offset: .44 },
    { opacity: .92, translate: '0 2px', rotate: prima, scale: '.96', offset: .64 + ritardo },
    { opacity: .92, translate: '0 0', rotate: prima, scale: '1', offset: .80 + ritardo },
    { opacity: .92, translate: '0 0', rotate: prima, scale: '1', offset: 1 },
  ] : [
    { opacity: 0, translate: '-18px -12px', rotate: dopo, scale: '1.2' },
    { opacity: .92, translate: '0 2px', rotate: prima, scale: '.96', offset: .75 },
    { opacity: .92, translate: '0 0', rotate: prima, scale: '1' },
  ]
  A(q('.festa__nastro--a'), nastri('-28deg', '-52deg', 0), cambio ? 0 : 260, cambio ? T : 430, EASE_SNAP)
  A(q('.festa__nastro--b'), nastri('24deg', '48deg', .04), cambio ? 0 : 380, cambio ? T : 430, EASE_SNAP)

  // 5 · la polaroid vecchia esce a destra, la nuova entra da sinistra.
  A(stage.poster, cambio ? [
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: 0 },
    { opacity: 1, translate: '8% -14px', rotate: '2deg', scale: '1.04', offset: .18 },
    { opacity: 0, translate: '85% -20px', rotate: '14deg', scale: '.92', offset: .34 },
    { opacity: 0, translate: '-85% 0', rotate: '-16deg', scale: '1.15', offset: .44 },
    { opacity: 1, translate: '3% 0', rotate: '-1deg', scale: '.96', offset: .60 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: .76 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: 1 },
  ] : [
    { opacity: 0, translate: '-90% 0', rotate: '-14deg', scale: '1.2', offset: 0 },
    { opacity: 0, translate: '-90% 0', rotate: '-14deg', scale: '1.2', offset: .12 },
    { opacity: 1, translate: '3% 0', rotate: '-1deg', scale: '.96', offset: .58 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: .78 },
    { opacity: 1, translate: '0 0', rotate: '-4deg', scale: '1', offset: 1 },
  ], 0, T, EASE_SNAP)

  // 6 · il vinile rientra e quello nuovo esce; 7 · il rotor non si ferma mai.
  A(stage.vinile, cambio ? [
    { opacity: 1, translate: vx, scale: '1', offset: 0 },
    { opacity: 1, translate: '-10% 0', scale: '.82', offset: .22 },
    { opacity: 0, translate: '-75% 0', scale: '.65', offset: .36 },
    { opacity: 0, translate: '65% 0', scale: '.7', offset: .44 },
    { opacity: 1, translate: '20% 0', scale: '1.06', offset: .60 },
    { opacity: 1, translate: vx, scale: '1', offset: .76 },
    { opacity: 1, translate: vx, scale: '1', offset: 1 },
  ] : [
    { opacity: 0, translate: '-75% 0', scale: '.6', offset: 0 },
    { opacity: 0, translate: '-75% 0', scale: '.6', offset: .18 },
    { opacity: 1, translate: '20% 0', scale: '1.06', offset: .58 },
    { opacity: 1, translate: vx, scale: '1', offset: .82 },
    { opacity: 1, translate: vx, scale: '1', offset: 1 },
  ], 0, T, EASE_SNAP)

  // 8 · la copertina nuova si scopre con una lama di carta, non con un fade.
  A(stage.fronte, cambio ? [
    { clipPath: 'inset(0 100% 0 0)', scale: '1.12', offset: 0 },
    { clipPath: 'inset(0 100% 0 0)', scale: '1.12', offset: .44 },
    { clipPath: 'inset(0 0 0 0)', scale: '1.02', offset: .68 },
    { clipPath: 'inset(0 0 0 0)', scale: '1', offset: .86 },
    { clipPath: 'inset(0 0 0 0)', scale: '1', offset: 1 },
  ] : [
    { clipPath: 'inset(0 100% 0 0)', scale: '1.12', offset: 0 },
    { clipPath: 'inset(0 100% 0 0)', scale: '1.12', offset: .20 },
    { clipPath: 'inset(0 0 0 0)', scale: '1.02', offset: .60 },
    { clipPath: 'inset(0 0 0 0)', scale: '1', offset: .80 },
    { clipPath: 'inset(0 0 0 0)', scale: '1', offset: 1 },
  ], 0, T, EASE)
  if (swap) A(swap.copertina, [
    { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1', offset: 0 },
    { opacity: 0, translate: '-18% 0', rotate: '-5deg', scale: '.92', offset: .34 },
    { opacity: 0, translate: '-18% 0', rotate: '-5deg', scale: '.92', offset: 1 },
  ], 0, T, EASE)

  // 9 · anche l'etichetta ha una vecchia e una nuova, crossfade nel punto nascosto.
  A(stage.etichetta, cambio ? [
    { opacity: 0, scale: '.65', offset: 0 },
    { opacity: 0, scale: '.65', offset: .44 },
    { opacity: 1, scale: '1.08', offset: .60 },
    { opacity: 1, scale: '1', offset: .76 },
    { opacity: 1, scale: '1', offset: 1 },
  ] : [
    { opacity: 0, scale: '.4', offset: 0 },
    { opacity: 0, scale: '.4', offset: .20 },
    { opacity: 1, scale: '1.08', offset: .60 },
    { opacity: 1, scale: '1', offset: .78 },
    { opacity: 1, scale: '1', offset: 1 },
  ], 0, T, EASE_SNAP)
  if (swap) A(swap.etichetta, [
    { opacity: 1, scale: '1', offset: 0 },
    { opacity: 0, scale: '.65', offset: .34 },
    { opacity: 0, scale: '.65', offset: 1 },
  ], 0, T, EASE)

  // 10–11 · vecchio titolo che salta via e nuovo titolo battuto lettera per lettera.
  A(stage.titoloEl, cambio ? [
    { opacity: 0, offset: 0 }, { opacity: 0, offset: .46 },
    { opacity: 1, offset: .58 }, { opacity: 1, offset: 1 },
  ] : [{ opacity: 0 }, { opacity: 1 }], cambio ? 0 : 120, cambio ? T : 240, EASE)
  if (cambio) {
    A(stage.vecchioEl, [
      { opacity: 1, translate: '0 0', rotate: '0deg', offset: 0 },
      { opacity: 1, translate: '0 -3px', rotate: '-1deg', offset: .16 },
      { opacity: 0, translate: '0 -14px', rotate: '-2deg', offset: .36 },
      { opacity: 0, translate: '0 -14px', rotate: '-2deg', offset: 1 },
    ], 0, T, EASE)
    S('.festa__vecchio .fx-lettera', [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(-.4em) rotate(10deg)' },
    ], 0, 14, 380, EASE)
  }
  S('.festa__titolo .fx-lettera', [
    { opacity: 0, transform: 'translateY(.18em) rotate(var(--r, 0deg))' },
    { opacity: 1, transform: 'none' },
  ], cambio ? D + 80 : 400, 26, 280, 'steps(2, end)')

  // 12 · l'evidenziatore cancellato e ripassato sul nuovo titolo.
  A(q('.festa__evidenzia'), cambio ? [
    { opacity: .72, scale: '1 1', rotate: '-1deg', offset: 0 },
    { opacity: 0, scale: '0 1', rotate: '-1deg', offset: .24 },
    { opacity: 0, scale: '0 1', rotate: '-1deg', offset: .44 },
    { opacity: .72, scale: '1 1', rotate: '-1deg', offset: .68 },
    { opacity: .72, scale: '1 1', rotate: '-1deg', offset: .84 },
    { opacity: .72, scale: '1 1', rotate: '-1deg', offset: 1 },
  ] : [
    { opacity: 0, scale: '0 1', rotate: '-1deg' },
    { opacity: .72, scale: '1 1', rotate: '-1deg' },
  ], cambio ? 0 : D - 180, cambio ? T : 520, EASE_SNAP)

  // 13 · voce a pennarello; 14 · artista; 15 · album a macchina.
  A(stage.voceEl, cambio ? [
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: 0 },
    { opacity: 0, clipPath: 'inset(0 0 0 100%)', translate: '-8px 0', offset: .18 },
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '0 0', offset: .44 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: .64 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: .80 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: 1 },
  ] : [
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '-8px 0' },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0' },
  ], cambio ? 0 : 180, cambio ? T : 480, 'steps(10, end)')

  A(stage.artistaEl, cambio ? [
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '-10px 0', offset: 0 },
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '-10px 0', offset: .46 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: .68 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: .84 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0', offset: 1 },
  ] : [
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', translate: '-10px 0' },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', translate: '0 0' },
  ], cambio ? 0 : D + 40, cambio ? T : 480, 'steps(9, end)')
  A(stage.sottoEl, cambio ? [
    { opacity: 0, translate: '0 5px', offset: 0 }, { opacity: 0, translate: '0 5px', offset: .48 },
    { opacity: 1, translate: '0 0', offset: .70 }, { opacity: 1, translate: '0 0', offset: .86 },
    { opacity: 1, translate: '0 0', offset: 1 },
  ] : [{ opacity: 0, translate: '0 5px' }, { opacity: 1, translate: '0 0' }], cambio ? 0 : D + 180, cambio ? T : 360, 'steps(6, end)')
  if (swap) swap.righe.forEach((el, i) => A(el, [
    { opacity: 1, translate: '0 0', offset: 0 },
    { opacity: 0, translate: '-14px 0', offset: 1 },
  ], i * 80, 420, EASE))

  // 16 · il timbro si solleva e ricade proprio sul drop.
  A(q('.festa__timbro'), cambio ? [
    { opacity: .86, scale: '1', rotate: '5deg', offset: 0 },
    { opacity: 0, scale: '1.25', rotate: '12deg', offset: .20 },
    { opacity: 0, scale: '1.9', rotate: '-10deg', offset: .44 },
    { opacity: .86, scale: '.92', rotate: '7deg', offset: .60 },
    { opacity: .86, scale: '1', rotate: '5deg', offset: .76 },
    { opacity: .86, scale: '1', rotate: '5deg', offset: 1 },
  ] : [
    { opacity: 0, scale: '1.9', rotate: '-10deg', offset: 0 },
    { opacity: .86, scale: '.92', rotate: '7deg', offset: .58 },
    { opacity: .86, scale: '1', rotate: '5deg', offset: 1 },
  ], cambio ? 0 : D - 209, cambio ? T : 360, EASE_SNAP)

  // 17–19 · stella, freccia e spirale escono e rientrano in sequenza.
  S('.festa__doodle', cambio ? [
    { opacity: .58, scale: '1', rotate: '0deg', offset: 0 },
    { opacity: 0, scale: '.55', rotate: '24deg', offset: .22 },
    { opacity: 0, scale: '1.65', rotate: '-8deg', offset: .44 },
    { opacity: .58, scale: '1', rotate: '0deg', offset: .68 },
    { opacity: .58, scale: '1', rotate: '0deg', offset: .84 },
    { opacity: .58, scale: '1', rotate: '0deg', offset: 1 },
  ] : [
    { opacity: 0, scale: '1.65' },
    { opacity: .58, scale: '1' },
  ], cambio ? 0 : D - 100, 90, cambio ? T - 180 : 360, EASE_SNAP)

  // 20 · didascalia; 21 · riga del piede; 22 · firma; 23 · kicker.
  A(q('.festa__didascalia'), cambio ? [
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 0 },
    { opacity: 0, clipPath: 'inset(0 0 0 100%)', offset: .22 },
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', offset: .5 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: .75 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 1 },
  ] : [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], cambio ? 0 : D - 200, cambio ? T : 400, 'steps(7, end)')
  A(q('.festa__piede'), cambio ? [
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 0 },
    { opacity: 0, clipPath: 'inset(0 0 0 100%)', offset: .25 },
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', offset: .5 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: .8 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 1 },
  ] : [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], cambio ? 0 : D - 100, cambio ? T : 500, EASE)
  A(q('.festa__firma'), cambio ? [
    { opacity: 1, clipPath: 'inset(0 0 0 0)', scale: '1', offset: 0 },
    { opacity: 0, clipPath: 'inset(0 0 0 100%)', scale: '.7', offset: .22 },
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', scale: '1.3', offset: .5 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', scale: '1', offset: .78 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', scale: '1', offset: 1 },
  ] : [{ opacity: 0, clipPath: 'inset(0 100% 0 0)', scale: '1.3' }, { opacity: 1, clipPath: 'inset(0 0 0 0)', scale: '1' }], cambio ? 0 : D + 120, cambio ? T : 420, EASE_SNAP)
  A(q('.festa__kicker'), cambio ? [
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 0 },
    { opacity: 0, clipPath: 'inset(0 0 0 100%)', offset: .18 },
    { opacity: 0, clipPath: 'inset(0 100% 0 0)', offset: .5 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: .72 },
    { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 1 },
  ] : [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], cambio ? 0 : 120, cambio ? T : 480, 'steps(8, end)')

  // 24 · lama gialla; 25 · equalizzatore e rotor cambiano velocità col drop.
  A(stage.lampo, [
    { opacity: 0, transform: 'translateX(-18%) scaleX(.35) rotate(-3deg)', offset: 0 },
    { opacity: .62, offset: .28 },
    { opacity: 0, transform: 'translateX(18%) scaleX(1.15) rotate(2deg)', offset: 1 },
  ], Math.max(0, D - 60), 620, 'ease-out')
  A(q('.festa__scena'), [
    { scale: '1', rotate: '0deg', offset: 0 },
    { scale: '1.006', rotate: '.25deg', offset: .45 },
    { scale: '1', rotate: '0deg', offset: 1 },
  ], Math.max(0, D - 160), 520, EASE)

  stage.timerDrop = setTimeout(() => regolaMovimento(stage, 1), Math.max(0, start + D - document.timeline.currentTime))
  stage.timerCoreografia = setTimeout(() => finalizzaCoreografia(stage), Math.max(0, start + T - document.timeline.currentTime) + 40)
  return { via: start, drop: D, total: T, iniziale }
}

function apriStadio(stage, iniziale, cambio = false, via = 0) {
  const p = stage.palco
  p.classList.add('is-on', 'is-coreografia')
  p.classList.toggle('is-cambio', cambio)
  p.classList.toggle('is-inizio', iniziale)
  p.classList.remove('is-pronto')
  p.classList.toggle('is-suona', traccia?.isPlaying === true)
  void p.offsetWidth
  if (calma()) {
    finalizzaCoreografia(stage)
    return null
  }
  return coreografia(stage, { iniziale, cambio, via })
}

function chiudiScena() {
  document.documentElement.classList.remove('festa-scena')
  clearTimeout(timerScoppio)
  fermaCoriandoli()
  for (const stage of stadi.values()) {
    pulisciCoreografia(stage)
    stage.palco.classList.remove('is-on', 'is-suona')
    stage.schegge.length = 0
    stage.anelli.length = 0
    pulisciCanvas(stage)
  }
  fermaCanvas()
}

function apriScene({ iniziale = false, vecchio = null, solo = null } = {}) {
  if (!traccia) return
  clearTimeout(timerScena)
  clearTimeout(timerScoppio)
  fermaCoriandoli()
  for (const stage of stadi.values()) pulisciCoreografia(stage)

  // Anche le due schede condividono questo istante: nessun ritardo fra loro.
  const via = document.timeline.currentTime + 80
  const aperti = []
  let tempo = null
  for (const stage of stadi.values()) {
    if (!visibile(stage.root)) continue
    if (solo && !solo.has(stage)) continue
    const cambio = Boolean(vecchio && stage.mostrato)
    if (cambio) preparaCambioStadio(stage, vecchio)
    else popolaStadio(stage, traccia)
    stage.mostrato = true
    const t = apriStadio(stage, iniziale, cambio, via)
    if (!tempo && t) tempo = t
    aperti.push(stage)
  }
  if (!aperti.length) return

  document.documentElement.classList.add('festa-scena')
  requestAnimationFrame(() => {
    for (const stage of aperti) misuraPalco(stage)
    if (!tempo || calma()) return
    if (vecchio) avviaCoriandoli(aperti)
    const forte = iniziale || !vecchio
    const attesa = Math.max(0, tempo.via + tempo.drop - document.timeline.currentTime)
    timerScoppio = setTimeout(() => {
      if (!document.documentElement.classList.contains('festa-scena')) return
      fermaCoriandoli()
      trema()
      for (const stage of aperti) {
        if (!stage.palco.classList.contains('is-on')) continue
        const c = centroPoster(stage)
        scoppio(stage, c.x, c.y, forte ? 100 : 76, forte)
      }
    }, attesa)
  })
  timerScena = setTimeout(chiudiScena, iniziale ? SCENA_INIZIALE : SCENA_CAMBIO)
}

function trema() {
  if (calma()) return
  const html = document.documentElement
  html.classList.remove('festa-trema')
  void html.offsetWidth
  html.classList.add('festa-trema')
  clearTimeout(timerTrema)
  timerTrema = setTimeout(() => html.classList.remove('festa-trema'), 760)

  // Le pennellate del muro pulsano sullo stesso colpo di canvas e pagina.
  const start = document.timeline.currentTime
  document.querySelectorAll('.festa__segni > i').forEach((el, i) => {
    for (const a of el.getAnimations()) if (!a.animationName) a.cancel()
    const a = el.animate([
      { scale: '1', offset: 0, easing: EASE_SNAP },
      { scale: '1.08', offset: .45, easing: EASE_SNAP },
      { scale: '1', offset: 1 },
    ], { duration: 520, delay: i * 55, easing: 'linear', fill: 'both' })
    a.startTime = start
  })
  const battito = document.querySelector('.festa__battito')
  if (battito) {
    for (const a of battito.getAnimations()) if (!a.animationName) a.cancel()
    const a = battito.animate([
      { scale: '1', offset: 0, easing: EASE },
      { scale: '1.045', offset: .45, easing: EASE },
      { scale: '1', offset: 1 },
    ], { duration: 620, easing: 'linear', fill: 'both' })
    a.startTime = start
  }
}

// ── i coriandoli di carta, dentro ogni palco ───────────────────────────────

// Niente colori neon estratti a caso: la festa usa gli inchiostri del muro.
const INCHIOSTRI = [
  { css: '#b3121f', r: 179, g: 18, b: 31 },
  { css: '#ffd400', r: 255, g: 212, b: 0 },
  { css: '#1446a0', r: 20, g: 70, b: 160 },
  { css: '#1f7a45', r: 31, g: 122, b: 69 },
  { css: '#1b1916', r: 27, g: 25, b: 22 },
]
const inchiostroCasuale = () => INCHIOSTRI[Math.floor(Math.random() * INCHIOSTRI.length)]
const FORME = [
  [[-.85, -.35], [.85, -.35], [.85, .35], [-.85, .35]], // ritaglio
  [[-.9, -.22], [.9, -.35], [.78, .3], [-.82, .4]], // nastro
  [[0, -1], [.26, -.36], [.95, -.31], [.43, .14], [.59, .81], [0, .45], [-.59, .81], [-.43, .14], [-.95, -.31], [-.26, -.36]], // stella
]
const formaCoriandolo = () => FORME[Math.floor(Math.random() * FORME.length)]

function misuraPalco(stage) {
  if (!stage?.palco) return
  const w = stage.palco.clientWidth
  const h = stage.palco.clientHeight
  if (w <= 0 || h <= 0) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  if (stage.L === w && stage.H === h && stage.dpr === dpr && stage.ctx) return
  stage.L = w
  stage.H = h
  stage.dpr = dpr
  stage.canvas.width = Math.round(w * dpr)
  stage.canvas.height = Math.round(h * dpr)
  stage.ctx = stage.canvas.getContext('2d')
  stage.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function pulisciCanvas(stage) {
  if (!stage?.ctx) return
  stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0)
  stage.ctx.clearRect(0, 0, stage.L, stage.H)
}

// posizione del disco senza contare le trasformazioni d'ingresso
function centroPoster(stage) {
  const c = stage.centro
  const p = stage.poster
  return {
    x: c.offsetLeft + p.offsetLeft + p.offsetWidth / 2,
    y: c.offsetTop + p.offsetTop + p.offsetHeight / 2,
    w: p.offsetWidth,
    h: p.offsetHeight,
  }
}

function scoppio(stage, x, y, n = 36, iniziale = false) {
  if (calma() || !stage?.ctx) return
  const k = Math.max(.45, Math.min(1, stage.L / 620))
  n = Math.min(n, iniziale ? 120 : 76)
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const v = ((iniziale ? 150 : 80) + Math.random() * (iniziale ? 650 : 360)) * k
    stage.schegge.push({
      x: x + (Math.random() * 2 - 1) * 7,
      y: y + (Math.random() * 2 - 1) * 7,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (iniziale ? 110 : 40) * k,
      g: 950 * Math.max(.6, k),
      rot: Math.random() * 6.28,
      vr: (Math.random() * 2 - 1) * 8,
      size: (3 + Math.random() * (iniziale ? 10 : 6)) * Math.max(.8, k),
      col: inchiostroCasuale(),
      vita: 0,
      ttl: .9 + Math.random() * 1.1,
      pts: formaCoriandolo(),
    })
  }
  if (stage.schegge.length > MAX_SCHEGGE) stage.schegge.splice(0, stage.schegge.length - MAX_SCHEGGE)
  stage.anelli.push({ x, y, r: 5, vr: 300 * k, vita: 0, ttl: .8, col: INCHIOSTRI[0] })
  avviaCanvas()
}

function stellaCadente(stage) {
  if (calma() || !stage) return
  const c = centroPoster(stage)
  const x1 = c.x + c.w * (.1 + Math.random() * .8)
  const y1 = c.y + c.h * (.15 + Math.random() * .7)
  const x0 = x1 + (Math.random() * 2 - 1) * Math.min(stage.L * .45, 320)
  const y0 = -24 - Math.random() * 80
  stage.schegge.push({
    tipo: 'stellaCadente', x0, y0, x1, y1, x: x0, y: y0,
    t: 0, dur: .5 + Math.random() * .45,
    rot: Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2,
    size: 3.5 + Math.random() * 5,
    col: inchiostroCasuale(),
    pts: formaCoriandolo(),
  })
  avviaCanvas()
}

function avviaCoriandoli(aperti) {
  fermaCoriandoli()
  const token = ++tokenCoriandoli
  let i = 0
  const totale = 16 + Math.max(0, aperti.length - 1) * 6
  const passo = () => {
    if (token !== tokenCoriandoli) return
    const vivi = aperti.filter((s) => s.palco.classList.contains('is-on'))
    if (!vivi.length) return
    stellaCadente(vivi[Math.floor(Math.random() * vivi.length)])
    i++
    if (i < totale) timerCoriandoli = setTimeout(passo, 55 + Math.random() * 90)
  }
  timerCoriandoli = setTimeout(passo, 150)
}

function fermaCoriandoli() {
  tokenCoriandoli++
  clearTimeout(timerCoriandoli)
}

function avviaCanvas() {
  if (calma() || loopAttivo) return
  loopAttivo = true
  ultimoPasso = performance.now()
  rAF = requestAnimationFrame(passo)
}

function fermaCanvas() {
  loopAttivo = false
  if (rAF) cancelAnimationFrame(rAF)
  rAF = 0
  for (const stage of stadi.values()) pulisciCanvas(stage)
}

function passo(now) {
  rAF = 0
  if (calma()) { loopAttivo = false; return }
  const dt = Math.min(.05, Math.max(.001, (now - ultimoPasso) / 1000))
  ultimoPasso = now
  let attivo = false

  for (const stage of stadi.values()) {
    if (!stage.ctx || !stage.L) continue
    const x = stage.ctx
    x.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0)
    x.clearRect(0, 0, stage.L, stage.H)
    if (!stage.schegge.length && !stage.anelli.length) continue
    attivo = true

    for (let i = stage.schegge.length - 1; i >= 0; i--) {
      const s = stage.schegge[i]
      if (s.tipo === 'stellaCadente') {
        s.t += dt / s.dur
        if (s.t >= 1) {
          stage.schegge.splice(i, 1)
          scoppio(stage, s.x1, s.y1, 6, false)
          stage.anelli.push({ x: s.x1, y: s.y1, r: 4, vr: 190, vita: 0, ttl: .55, col: s.col })
          continue
        }
        s.x = s.x0 + (s.x1 - s.x0) * s.t
        s.y = s.y0 + (s.y1 - s.y0) * s.t
      } else {
        s.vita += dt
        if (s.vita >= s.ttl) { stage.schegge.splice(i, 1); continue }
        s.vy += s.g * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.rot += s.vr * dt
      }
    }
    for (let i = stage.anelli.length - 1; i >= 0; i--) {
      const a = stage.anelli[i]
      a.vita += dt
      if (a.vita >= a.ttl) { stage.anelli.splice(i, 1); continue }
      a.r += a.vr * dt
    }

    // le scie a matita delle stelline
    x.lineCap = 'round'
    for (const s of stage.schegge) {
      if (s.tipo !== 'stellaCadente') continue
      const dx = s.x1 - s.x0, dy = s.y1 - s.y0
      const d = Math.hypot(dx, dy) || 1
      const coda = Math.min(150, 40 + d * .16)
      const tx = s.x - dx / d * coda, ty = s.y - dy / d * coda
      const g = x.createLinearGradient(tx, ty, s.x, s.y)
      g.addColorStop(0, `rgba(${s.col.r},${s.col.g},${s.col.b},0)`)
      g.addColorStop(1, `rgba(${s.col.r},${s.col.g},${s.col.b},.58)`)
      x.strokeStyle = g
      x.lineWidth = Math.max(1.1, s.size * .32)
      x.beginPath()
      x.moveTo(tx, ty)
      x.lineTo(s.x, s.y)
      x.stroke()
    }

    // ritagli e stelline: carta opaca con un filo d'inchiostro attorno
    for (const s of stage.schegge) {
      const alfa = s.tipo === 'stellaCadente' ? 1 : Math.max(0, 1 - s.vita / s.ttl)
      x.save()
      x.translate(s.x, s.y)
      x.rotate(s.rot)
      x.beginPath()
      const p = s.pts
      x.moveTo(p[0][0] * s.size, p[0][1] * s.size)
      for (let k = 1; k < p.length; k++) x.lineTo(p[k][0] * s.size, p[k][1] * s.size)
      x.closePath()
      x.globalAlpha = alfa * .94
      x.fillStyle = s.col.css
      x.fill()
      x.globalAlpha = alfa * .42
      x.strokeStyle = '#1b1916'
      x.lineWidth = .65
      x.stroke()
      x.restore()
    }

    // cerchi a mano libera, non anelli luminosi
    for (const a of stage.anelli) {
      x.globalAlpha = Math.max(0, 1 - a.vita / a.ttl) * .55
      x.strokeStyle = a.col.css
      x.lineWidth = 1.7
      x.setLineDash([5, 4])
      x.beginPath()
      x.arc(a.x, a.y, a.r, -.2, Math.PI * 1.86)
      x.stroke()
      x.setLineDash([])
    }
    x.globalAlpha = 1
  }

  if (attivo) rAF = requestAnimationFrame(passo)
  else loopAttivo = false
}

// ── il via, il cambio, la pausa ────────────────────────────────────────────

function accendi(m, k) {
  stato = 'acceso'
  chiave = k
  traccia = m
  copertina = m.img || ''
  creaSfondo()
  sincronizza()
  preparaPalette(m)
  clearTimeout(timerAccensione)
  timerAccensione = setTimeout(() => {
    if (stato !== 'acceso' || chiave !== k) return
    document.documentElement.classList.add('festa-on')
    apriScene({ iniziale: true })
  }, ATTESA_DROP)
}

function cambia(m, k) {
  const vecchio = traccia
  traccia = m
  chiave = k
  copertina = m.img || ''
  const acceso = document.documentElement.classList.contains('festa-on')
  if (!acceso) {
    preparaPalette(m)
    sincronizza()
    for (const stage of stadi.values()) popolaStadio(stage, m, { vecchio })
    clearTimeout(timerAccensione)
    timerAccensione = setTimeout(() => {
      if (stato !== 'acceso' || chiave !== k) return
      document.documentElement.classList.add('festa-on')
      apriScene({ iniziale: true })
    }, ATTESA_DROP)
    return
  }
  // La palette nuova arriva solo dopo aver clonato la vecchia etichetta.
  apriScene({ vecchio })
  preparaPalette(m)
  sincronizza()
}

function spegni() {
  stato = 'spento'
  chiave = ''
  traccia = null
  copertina = ''
  palette = null
  paletteSeq++ // una vecchia copertina che finisce di caricarsi non riaccende gli accenti
  const stile = document.documentElement.style
  stile.removeProperty('--fx-copertina-1')
  stile.removeProperty('--fx-copertina-2')
  stile.removeProperty('--fx-copertina-3')
  clearTimeout(timerAccensione)
  clearTimeout(timerScena)
  clearTimeout(timerScoppio)
  clearTimeout(timerTrema)
  fermaCoriandoli()
  fermaCanvas()
  document.documentElement.classList.remove('festa-on', 'festa-scena', 'festa-trema')
  for (const [root, stage] of stadi) {
    pulisciCoreografia(stage)
    stage.palco.remove()
    root.classList.remove('festa-radice')
  }
  stadi.clear()
  distruggiSfondo()
}

function ricevi(v) {
  const m = v?.musica
  if (!m?.titolo || !m.isPlaying) {
    if (stato !== 'spento') spegni()
    return
  }
  const k = `${m.titolo}\u0000${m.artista || ''}`
  if (stato === 'spento') {
    accendi(m, k)
    return
  }
  if (k !== chiave) {
    cambia(m, k)
    return
  }
  traccia = m
  sincronizza()
  const nuovaCopertina = m.img && m.img !== copertina
  if (nuovaCopertina) {
    copertina = m.img
    preparaPalette(m)
  }
  for (const stage of stadi.values()) {
    if (nuovaCopertina) mettiCopertina(stage, m.img)
  }
}

// ── avvio ──────────────────────────────────────────────────────────────────

export function avviaFesta(opzioni = {}) {
  if (avviato) return
  avviato = true
  ridotto = opzioni.reduced === true
  testi = typeof opzioni.testi === 'function' ? opzioni.testi : () => ({})
  if (ridotto) document.documentElement.classList.add('festa-ridotta')

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { fermaCanvas(); return }
    for (const stage of stadi.values()) {
      if (stage.schegge.length || stage.anelli.length) { avviaCanvas(); break }
    }
  })

  addEventListener('resize', () => {
    clearTimeout(timerResize)
    timerResize = setTimeout(() => {
      for (const stage of stadi.values()) {
        if (stage.palco.classList.contains('is-on')) misuraPalco(stage)
      }
    }, 160)
  }, { passive: true })

  // le schede «adesso» nascono dopo il primo giro del feed (e l'Attività solo
  // quando si apre): appena compaiono, il palco si monta da solo.
  const osservatore = new MutationObserver(() => {
    if (stato === 'spento' || syncInCorso) return
    syncInCorso = true
    requestAnimationFrame(() => {
      syncInCorso = false
      sincronizza()
    })
  })
  osservatore.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden'],
  })

  ascolta(ricevi)
}

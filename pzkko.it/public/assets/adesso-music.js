import { elapsedPlayback, playbackClock, spotifyPosition } from './spotify-time.js'
import { inScrollActive, quandoFerma } from './pausa-scroll.js'

export function seedOf(value) {
  let seed = 2166136261
  for (const ch of value) seed = Math.imul(seed ^ ch.codePointAt(0), 16777619)
  return seed >>> 0
}

// Una sola lettura dei pixel per immagine, anche con due schede a schermo.
const colors = new Map()
const rgb = channels => `rgb(${channels.join(' ')})`
export async function getPalette(url) {
  const swatches = await sampleColors(url)
  return swatches?.map(rgb) ?? null
}
function sampleColors(url) {
  const cached = colors.get(url)
  if (cached?.expires > Date.now()) return cached.promise
  const entry = { expires: Infinity }
  entry.promise = new Promise(resolve => {
    const fail = () => { entry.expires = Date.now() + 30000; resolve(null) }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onerror = fail
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = c.height = 28
        const ctx = c.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(img, 0, 0, 28, 28)
        const { data } = ctx.getImageData(0, 0, 28, 28)
        const buckets = new Map()
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 180) continue
          const r = data[i], g = data[i + 1], b = data[i + 2]
          const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
          const item = buckets.get(key) || { rgb: [r, g, b], score: 0 }
          const chroma = Math.max(r, g, b) - Math.min(r, g, b)
          item.score += 1 + chroma ** 2 / 240
          buckets.set(key, item)
        }
        const picked = []
        for (const { rgb } of [...buckets.values()].sort((a, b) => b.score - a.score)) {
          if (picked.every(p => p.reduce((d, channel, i) => d + Math.abs(channel - rgb[i]), 0) > 125)) picked.push(rgb)
          if (picked.length === 3) break
        }
        if (!picked.length) return fail()
        resolve(picked)
      } catch { fail() }
    }
    img.src = url
  })
  if (colors.size >= 64) colors.delete(colors.keys().next().value)
  colors.set(url, entry)
  return entry.promise
}

// Il verde è riservato al riposo. Se il negativo della dominante è verde,
// scegliamo il primo altro complementare della copertina. Per una copertina
// tutta magenta spostiamo il verde verso l'ambra o l'azzurro più vicino.
function paperColor(swatches) {
  const inverse = swatches.map(color => color.map(channel => 255 - channel))
  const match = inverse.find(([r, g, b]) => g <= Math.max(r, b))
  if (match) return match
  const [r, g, b] = inverse[0]
  return r >= b ? [g, Math.round((r + 2 * g) / 3), b] : [r, Math.round((b + 2 * g) / 3), g]
}

// Luminanza relativa: sceglie il verso della luce sulla carta e fornisce
// l'inchiostro di riserva ai browser senza contrast-color().
function paperInk(channels) {
  const [r, g, b] = channels.map(v => {
    const c = v / 255
    return c <= .04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b < .17913 ? 'white' : 'black'
}

const text = (e, s) => { if (e.textContent !== s) e.textContent = s }
const metadata = (e, s) => {
  if (e.textContent !== s) { e.textContent = s; e.title = s }
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const variants = ['vinyl', 'tape', 'concert', 'collage', 'stencil']
const stickers = ['sticker/sticker-19.png', 'adesivi/concerto.webp', 'sticker/sticker-02.png',
  'adesivi/teschio.webp', 'sticker/sticker-10.png', 'adesivi/occhio.webp', 'sticker/sticker-05.png']
const seenKey = 'pzkko.sticker.seen'
let latestKey = '', firstPlay = false
function remember(key) {
  if (key === latestKey) return firstPlay
  latestKey = key
  firstPlay = false
  try {
    const seen = JSON.parse(localStorage.getItem(seenKey) || '[]')
    if (Array.isArray(seen) && !seen.includes(key)) {
      firstPlay = true
      localStorage.setItem(seenKey, JSON.stringify([...seen.slice(-249), key]))
    }
  } catch { /* La pagina funziona anche senza storage. */ }
  return firstPlay
}

// Se entrambi i cartoncini sono visibili, il colpo principale va a quello
// grande; il laterale cambia disco con la stessa cadenza, senza doppio scoppio.
const candidates = new Set()
let queued = false
function celebrate(scene) {
  candidates.add(scene)
  if (queued) return
  queued = true
  queueMicrotask(async () => {
    queued = false
    const group = [...candidates]
    candidates.clear()
    try {
      const { festa } = await import('./festa.js')
      const live = group.filter(s => s.valid()).sort((a, b) => b.priority - a.priority)
      live.forEach((s, i) => s.attach(festa(s, i === 0)))
    } catch { /* La UI e il tempo sono già aggiornati. */ }
  })
}

export function createMusic(box, { brand, playing, paused, showCover, showDisc, view }) {
  const card = box.closest('.al-card')
  const $ = sel => box.querySelector(sel)
  let track, anchor, key = '', artwork = '', retry = 0, previousKey = ''
  let visible = !('IntersectionObserver' in window), disposed = false, version = 0, cancel
  let record, vinyl, label, cover, title, artist, album, output, state, time, total, progress, rail, sticker
  // La scomparsa della musica è ritardata di una dissolvenza: maschera il
  // ritardo del feed quando Spotify si chiude, invece di scattare via.
  let hideTimer = 0, hideToken = 0

  // ── il vinile: gira finché il brano suona, in pausa rallenta e si ferma ──
  // La foto del centro sta dentro il disco: ruota solidale con lui. Il giro è
  // guidato dalla velocità, non da un'animazione CSS: così la frenata in pausa
  // è una transizione vera (rallenta e si ferma) e il cambio brano non la tocca.
  let angolo = 0, velocita = 0, raf = 0, ultimoFrame = 0
  const GIRI = 360 / 1.8  // 33 giri al minuto: un giro ogni 1,8 secondi
  const SU = 0.5          // accelerazione: in regime in circa un secondo
  const GIU = 0.85        // frenata: rallenta dolcemente in circa tre secondi
  const FERMO = 3         // sotto i 3°/s il fermo non si vede
  const vuole = () => !!(vinyl && track?.isPlaying && visible && !document.hidden && !reduced.matches && !box.hidden)
  function frame(ora) {
    raf = 0
    if (!vinyl) return
    // col dito che scorre il vinile sta fermo: il loop rAF si riaccende a scroll finito
    // (pausa-scroll.js), come le miniature — durante lo scroll non deve disegnare niente
    if (inScrollActive()) return
    const dt = Math.min(0.1, Math.max(0, (ora - ultimoFrame) / 1000))
    ultimoFrame = ora
    const target = vuole() ? GIRI : 0
    velocita += (target - velocita) * (1 - Math.exp(-dt / (target > velocita ? SU : GIU)))
    if (!target && velocita < FERMO) velocita = 0
    if (velocita) angolo = (angolo + velocita * dt) % 360
    vinyl.style.rotate = `${angolo.toFixed(2)}deg`
    if (velocita || vuole()) raf = requestAnimationFrame(frame)
  }
  function avvia() {
    if (!raf && vinyl && !inScrollActive() && (vuole() || velocita)) { ultimoFrame = performance.now(); raf = requestAnimationFrame(frame) }
  }
  function ferma() { if (raf) cancelAnimationFrame(raf); raf = 0 }
  // a scroll finito il vinile riparte (se c'è ancora qualcosa da far girare)
  const sbloccaScroll = quandoFerma(() => avvia())

  function face(front) {
    record.classList.toggle('is-front', front)
    record.title = front ? showDisc : showCover
    record.setAttribute('aria-label', `${record.title} · ${track.title}`)
  }
  function mount() {
    box.innerHTML = `
      <div class="al-print" aria-hidden="true"></div>
      <button class="al-record" type="button" disabled>
        <span class="al-sleeve" aria-hidden="true">
          <img class="al-cover" decoding="async" alt="" hidden>
          <span class="al-vinyl">
            <span class="al-grooves"></span>
            <span class="al-label"><img alt="" decoding="async" hidden></span>
          </span>
          <span class="al-film"></span>
        </span>
      </button>
      <div class="al-info">
        <div class="al-playstate">${brand?.('spotify') || ''}<span></span></div>
        <h3 class="al-track"><a target="_blank" rel="noopener noreferrer"></a></h3>
        <span class="al-artists"></span>
        <span class="al-album"></span>
        <span class="al-output"></span>
      </div>
      <img class="al-sticker" alt="" decoding="async" aria-hidden="true">
      <div class="al-timeline">
        <span class="al-elapsed"></span>
        <span class="al-rail" hidden><progress class="al-progress"></progress></span>
        <span class="al-duration"></span>
      </div>`
    record = $('.al-record'); vinyl = $('.al-vinyl'); label = $('.al-label img'); cover = $('.al-cover')
    title = $('.al-track a'); artist = $('.al-artists'); album = $('.al-album'); output = $('.al-output')
    state = $('.al-playstate span'); sticker = $('.al-sticker')
    time = $('.al-elapsed'); total = $('.al-duration'); progress = $('.al-progress'); rail = $('.al-rail')
    record.onclick = () => face(!record.classList.contains('is-front'))
    record.addEventListener('keydown', e => { if (e.key === 'Escape') face(false) })
    sticker.onerror = () => { sticker.hidden = true }
  }

  function palette(values = []) {
    const hue = seedOf(key) % 360
    const fallbacks = [`hsl(${hue} 70% 48%)`, `hsl(${(hue + 55) % 360} 80% 58%)`, '#ffda45']
    fallbacks.forEach((fallback, i) => box.style.setProperty(`--cover-${i + 1}`, values[i] ? rgb(values[i]) : fallback))
    const paper = values.length ? paperColor(values) : null
    let opposite = (hue + 180) % 360
    if (opposite > 60 && opposite < 180) opposite = opposite < 120 ? 42 : 195
    card.style.setProperty('--al-complement', paper ? rgb(paper) : `hsl(${opposite} 78% 73%)`)
    card.dataset.ink = paper ? paperInk(paper) : 'black'
  }
  // Dissolvenza incrociata: il livello vecchio svanisce sopra quello nuovo.
  // Così il cambio copertina non lampeggia e non lascia la custodia vuota.
  function sfumata(img, url, cors) {
    if (cors) img.crossOrigin = 'anonymous'
    else img.removeAttribute('crossorigin')
    const prima = !img.hidden && !!img.getAttribute('src')
    if (!prima) { img.hidden = false; img.src = url; img.dataset.url = url; return }
    const vecchio = img.cloneNode(false) // fotografa la copertina che c'è
    img.after(vecchio)
    img.hidden = false
    img.src = url
    img.dataset.url = url
    const via = img.decode ? img.decode().catch(() => {}) : Promise.resolve()
    via.then(() => {
      const fine = () => vecchio.remove()
      if (vecchio.animate) vecchio.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out' }).finished.then(fine, fine)
      else setTimeout(fine, 340)
    })
  }
  function load(url) {
    // Anche a parità di titolo può cambiare o sparire la copertina.
    // La tinta provvisoria è già pronta mentre si carica quella nuova.
    palette()
    // stessa copertina già in vista: niente ricarica, niente lampo
    if (url && url === artwork && !cover.hidden && cover.dataset.url === url) return
    artwork = url
    retry = 0
    face(false)
    if (!url) {
      cover.hidden = label.hidden = true
      record.disabled = true
      cover.removeAttribute('src')
      label.removeAttribute('src')
      delete cover.dataset.url
      delete label.dataset.url
      return
    }
    const requested = key
    // se una copertina è già in vista resta su finché arriva quella nuova
    const visibile = !cover.hidden && !!cover.getAttribute('src')
    if (!visibile) { cover.hidden = label.hidden = true; record.disabled = true }
    let cors = true
    const pre = new Image()
    pre.onload = () => {
      if (disposed || artwork !== url || requested !== key) return
      record.disabled = false
      sfumata(cover, url, cors)
      sfumata(label, url, cors)
    }
    pre.onerror = () => {
      if (disposed || artwork !== url || requested !== key) return
      // senza CORS riprova una volta; poi riprova tra 30 s al prossimo aggiornamento
      if (cors) { cors = false; pre.removeAttribute('crossorigin'); pre.src = url }
      else retry = Date.now() + 30000
    }
    pre.crossOrigin = 'anonymous'
    pre.src = url
    sampleColors(url).then(p => {
      if (!disposed && artwork === url && requested === key && p) palette(p)
    })
  }
  function stop() {
    version++
    cancel?.()
    cancel = null
  }
  function hide() {
    if (document.hidden) { stop(); ferma() }
    else avvia()
  }
  document.addEventListener('visibilitychange', hide)
  const suMotion = () => { if (reduced.matches) ferma(); else avvia() }
  reduced.addEventListener?.('change', suMotion)
  function tick(now) {
    avvia()
    if (!track) return
    const known = track.durationMs > 0
    const ms = known ? spotifyPosition(track, anchor, now) : elapsedPlayback(track, anchor, now)
    text(time, playbackClock(ms))
    if (known) {
      if (progress.value !== ms || !rail.style.getPropertyValue('--position')) {
        progress.value = ms
        rail.style.setProperty('--position', `${ms / track.durationMs * 100}%`)
      }
      const label = `${time.textContent} / ${total.textContent}`
      if (progress.getAttribute('aria-valuetext') !== label) progress.setAttribute('aria-valuetext', label)
    }
  }

  function update(next, section, change) {
    if (!next) {
      if (track) {
        stop(); ferma(); velocita = 0
        // Dissolvenza in uscita: il foglio torna verde mentre la sezione svanisce.
        const token = ++hideToken
        box.classList.add('is-leaving')
        clearTimeout(hideTimer)
        hideTimer = setTimeout(() => {
          hideTimer = 0
          if (token === hideToken && !disposed) { box.hidden = true; box.classList.remove('is-leaving') }
        }, 400)
      }
      if (!section?.fresh) previousKey = ''
      track = null
      key = ''
      return
    }
    // La musica è tornata: annulla qualsiasi dissolvenza in sospeso.
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0 }
    hideToken++
    box.classList.remove('is-leaving')
    if (!record) mount()
    const nextKey = `${next.title}|${next.artists.join(',')}`
    const changed = key !== nextKey
    const animate = !!(change && changed && previousKey && previousKey !== nextKey && next.isPlaying && visible &&
      !document.hidden && !reduced.matches && box.animate)
    const outgoing = animate && track ? $('.al-sleeve').cloneNode(true) : null
    if (changed || !next.isPlaying) stop()
    track = next
    anchor = track.observedAt || section.updatedAt
    key = previousKey = nextKey
    box.hidden = false
    const seed = seedOf(key)
    if (changed) {
      box.dataset.variant = variants[seed % variants.length]
      box.style.setProperty('--tilt', `${(seed % 13) - 6}deg`)
      sticker.hidden = false
      sticker.src = `/art/${stickers[(seed >>> 7) % stickers.length]}`
      metadata(title, track.title)
      metadata(artist, track.artists.join(', '))
      box.classList.toggle('is-long', track.title.length > 32)
      progress.setAttribute('aria-label', `Spotify · ${track.title}`)
      const first = remember(key)
      if (animate) {
        const token = version
        celebrate({
          box, outgoing, seed, first, priority: view === 'full' ? 3 : view === 'board' ? 2 : 1,
          valid: () => !disposed && visible && !document.hidden && version === token && !reduced.matches && box.isConnected,
          attach: cleanup => { cancel = cleanup },
        })
      }
    }
    const url = track.artworkUrl || ''
    if (changed || artwork !== url || (retry && retry <= Date.now())) load(url)
    if (track.spotifyUrl && title.getAttribute('href') !== track.spotifyUrl) title.href = track.spotifyUrl
    else if (!track.spotifyUrl) title.removeAttribute('href')
    text(state, track.isPlaying ? playing : paused)
    metadata(album, track.album && track.album !== track.title ? track.album : '')
    metadata(output, track.deviceName || '')
    const status = track.isPlaying ? 'playing' : 'paused'
    if (box.dataset.state !== status) box.dataset.state = status
    const known = track.durationMs > 0
    rail.hidden = !known
    if (known && progress.max !== track.durationMs) {
      progress.max = track.durationMs
      rail.style.removeProperty('--position')
    }
    text(total, known ? playbackClock(track.durationMs) : '')
    tick(Date.now())
  }
  return {
    update, tick, running: () => !!track?.isPlaying,
    visibility(value) { visible = value; if (!value) { stop(); ferma() } else avvia() },
    destroy() {
      disposed = true
      clearTimeout(hideTimer); hideTimer = 0; hideToken++
      document.removeEventListener('visibilitychange', hide)
      reduced.removeEventListener?.('change', suMotion)
      sbloccaScroll()
      ferma()
      vinyl = null
      stop()
    },
  }
}

import { ascolta as ascoltaVetrina, vetrina, immagine } from '../vetrina.js'
import { palette, inchiostro, mescola, rgbDi, luminanza } from './colori.js'
import { caricaFoglio } from '../foglio.js'
import { esc } from './utilita.js'

// Metadati leggeri: le card compaiono subito, i moduli pesanti arrivano alla prima intersezione.
const ESPERIMENTI = [
  {"id":"pip","file":"pip.js","css":"pip.css","titolo":{"it":"Adesso, sempre","en":"Now, always"},"testo":{"it":"Il biglietto si stacca dal browser e resta sopra tutte le altre app.","en":"The ticket tears off the browser and stays above every other app."},"tecnologie":["Document Picture-in-Picture","Lanyard","Vetrina"]},
  {"id":"quadro","file":"quadro.js","css":"quadro.css","titolo":{"it":"Quadro vivo","en":"Living painting"},"testo":{"it":"I cinque colori della copertina del brano su Spotify diventano un quadro a olio, che si dipinge da solo mentre il brano suona.","en":"The five colours of the Spotify track cover become an oil painting that paints itself while the track plays."},"tecnologie":["Canvas 2D","Canvas color extraction","ResizeObserver"]},
  {"id":"diario","file":"diario.js","css":"diario.css","titolo":{"it":"Diario di bordo","en":"Ship’s log"},"testo":{"it":"Quello che succede mentre sei nello Studio diventa una riga di diario: online, offline, che brano, che app, dove. Resta nel tuo browser.","en":"What happens while you are in the Studio becomes a diary line: online, offline, which track, which apps, where. It stays in your browser."},"tecnologie":["IndexedDB","Lanyard","Vetrina"]},
  {"id":"radio","file":"radio.js","css":"radio.css","titolo":{"it":"Radio pzk","en":"Radio pzk"},"testo":{"it":"Il brano che sta suonando diventa un seme, e dal seme nascono tempo, scala e timbro di una radio in 8 bit, generata nota per nota nel browser. Senza musica il seme è lo stato del profilo.","en":"The track that is playing becomes a seed, and the seed gives the tempo, scale and timbre of an 8-bit radio, generated note by note in the browser. With no music the seed is the profile status."},"tecnologie":["Web Audio","Media Session","AnalyserNode"]},
  {"id":"cartolina","file":"cartolina.js","css":"cartolina.css","titolo":{"it":"Cartolina viva","en":"Living postcard"},"testo":{"it":"Una cartolina 1200 × 630 coi dati di adesso: stato, luogo, messaggio e brano. Si scarica in SVG o PNG, o si manda al telefono col foglio di condivisione.","en":"A 1200 × 630 postcard with the data of right now: status, place, message and track. Download it as SVG or PNG, or send it to a phone with the share sheet."},"tecnologie":["SVG","Canvas","Web Share"]},
  {"id":"costellazione","file":"costellazione.js","css":"costellazione.css","titolo":{"it":"Costellazione","en":"Constellation"},"testo":{"it":"Tutti i progetti in una mappa: le stelle vicine condividono una tecnologia, i fili lo dicono. Si trascina, si guarda e si apre.","en":"All projects on one map: nearby stars share a technology, the threads say which. Drag them, look around and open one."},"tecnologie":["Canvas 2D","Force layout","Pointer Events"]},
  {"id":"stanza","file":"stanza.js","css":"stanza.css","titolo":{"it":"La stanza","en":"The room"},"testo":{"it":"Una stanza in SVG che si accende coi dati veri: la lampada con lo stato, le casse con Spotify, lo schermo con le app aperte, la finestra e l’orologio con l’ora di Roma.","en":"An SVG room that lights up with real data: the lamp with the status, the speakers with Spotify, the screen with the open apps, the window and the clock with Rome time."},"tecnologie":["SVG","CSS animations","Lanyard"]},
  {"id":"sole","file":"sole.js","css":"sole.css","titolo":{"it":"Orologio solare","en":"Solar clock"},"testo":{"it":"Quanto è alto il sole adesso, quando sorge e quando tramonta a Mantova: calcolato con data, latitudine e longitudine. Il cielo si trascina per vedere un’altra ora di oggi.","en":"How high the sun is now, when it rises and sets in Mantova: calculated from date, latitude and longitude. Drag the sky to see another hour of today."},"tecnologie":["SVG","Astronomia NOAA","Intl.DateTimeFormat"]},
  {"id":"meteo","file":"meteo.js","css":"meteo.css","titolo":{"it":"Meteo vivo","en":"Live weather"},"testo":{"it":"Il meteo vero di Mantova, dalla finestra di casa: temperatura, vento, pioggia delle ultime dodici ore e visibilità.","en":"The real weather in Mantova, from the window at home: temperature, wind, rain over the last twelve hours and visibility."},"tecnologie":["Fetch","/api/meteo","Open-Meteo","Web Audio"]},
  {"id":"clip","file":"filmato.js","css":"filmato.css","titolo":{"it":"Clip viva","en":"Living clip"},"testo":{"it":"Sei secondi registrati dal canvas, senza registrare lo schermo: il brano, la chiocciola e le app aperte di adesso, in loop, 720 × 720 e senza audio. Il video resta nel browser finché non lo scarichi o lo mandi.","en":"Six seconds recorded from the canvas, without screen recording: the track, the snail and the open apps right now, looping, 720 × 720 and silent. The video stays in the browser until you download or send it."},"tecnologie":["Canvas","MediaRecorder","Web Share"]},
]

const TESTI = {
  it: {
    kicker: 'studio',
    titolo: 'dieci cose nuove, fatte davvero',
    testo: 'Niente mockup e niente video: ogni foglio usa quello che succede adesso sul profilo, o una tecnologia del browser che lavora qui.',
    nota: 'I dati del profilo sono gli stessi della pagina: Lanyard per la presenza, la vetrina per Spotify e le app aperte. Lo Studio non manda niente a nessuno.',
    attesa: 'Accendo lo studio…',
    coda: 'In coda',
    carico: "Carico l'esperimento…",
    caricoErrore: "L'esperimento non si è caricato.",
    erroreBreve: 'non caricato',
    riprova: 'Riprova',
    errore: 'Lo studio non si è acceso. Riprova a ricaricare.',
    tecnologie: 'Tecnologie',
    nonSupportato: 'non supportato',
    supportato: 'pronto',
    live: 'dal vivo',
    apri: 'Apri',
    chiudi: 'Chiudi',
    nessunaMusica: 'Nessuna musica in questo momento',
    offline: 'Offline',
    online: 'Online',
    inUfficio: 'in ufficio',
    inGiro: 'in giro per il mondo',
    ora: 'adesso',
    oggi: 'oggi',
    evento: 'evento',
    frontiera: 'Il secondo giro è la <b>Frontiera</b>: dieci tecnologie nuove — WebGL, crittografia, fotocamera, voce, file locali, IA e WebXR. <a href="/frontiera/" target="_blank" rel="noopener">Apri la Frontiera →</a>',
  },
  en: {
    kicker: 'studio',
    titolo: 'ten new things, actually built',
    testo: 'No mockups, no videos: every sheet uses what is happening on the profile right now, or a browser technology working here.',
    nota: 'Profile data is the same as the page: Lanyard for presence, the shop window for Spotify and open apps. The Studio sends nothing anywhere.',
    attesa: 'Waking the studio up…',
    coda: 'Queued',
    carico: 'Loading experiment…',
    caricoErrore: 'The experiment did not load.',
    erroreBreve: 'not loaded',
    riprova: 'Try again',
    errore: 'The studio did not start. Try reloading.',
    tecnologie: 'Technologies',
    nonSupportato: 'not supported',
    supportato: 'ready',
    live: 'live',
    apri: 'Open',
    chiudi: 'Close',
    nessunaMusica: 'Nothing playing right now',
    offline: 'Offline',
    online: 'Online',
    inUfficio: 'at the office',
    inGiro: 'somewhere in the world',
    ora: 'now',
    oggi: 'today',
    evento: 'event',
    frontiera: 'The second round is the <b>Frontier</b>: ten new technologies — WebGL, cryptography, camera, voice, local files, AI and WebXR. <a href="/frontiera/" target="_blank" rel="noopener">Open the Frontier →</a>',
  },
}
const tr = (lang, pair) => pair?.[lang] || pair?.en || pair?.it || ''


export function adesso(presence, v) {
  const p = presence || null
  const m = v || null
  const status = p?.discord_status || 'offline'
  const custom = (p?.activities || []).find((a) => a.type === 4) || null
  const gioco = (p?.activities || []).find((a) => [0, 1, 3, 5].includes(a.type)) || null
  return {
    p,
    v: m,
    status,
    online: status !== 'offline',
    custom,
    gioco,
    track: m?.musica || null,
    apps: Array.isArray(m?.app) ? m.app : [],
    luogo: m?.luogo || null,
    agg: m?.agg || null,
  }
}

function supporto() {
  return [
    ['Document PiP', 'documentPictureInPicture' in window],
    ['Web Audio', !!(window.AudioContext || window.webkitAudioContext)],
    ['IndexedDB', !!window.indexedDB],
    ['Canvas', !!document.createElement('canvas').getContext],
    ['MediaRecorder', !!window.MediaRecorder && !!HTMLCanvasElement.prototype.captureStream],
    ['Web Share', !!navigator.share],
    ['SVG', !!document.createElementNS],
  ]
}

export function monta(root, ctx = {}) {
  root.__labPulizia?.()
  const pulizie = []
  const lang = ctx.lang || 'it'
  const t = (pair) => tr(lang, pair)
  const tui = TESTI[lang] || TESTI.en
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  const ascoltatori = new Set()
  let ultimo = adesso(ctx.presence?.(), vetrina())
  const avvisa = () => {
    ultimo = adesso(ctx.presence?.(), vetrina())
    for (const f of ascoltatori) { try { f(ultimo) } catch (e) { console.error(e) } }
  }
  const togliPresence = ctx.onPresence?.(avvisa) || (() => {})
  const togliVetrina = ascoltaVetrina(avvisa)
  pulizie.push(togliPresence, togliVetrina)

  const api = {
    lang,
    t,
    reduced,
    adesso: () => ultimo,
    onAdesso(f) {
      ascoltatori.add(f)
      if (ultimo) { try { f(ultimo) } catch (e) { console.error(e) } }
      return () => ascoltatori.delete(f)
    },
    vetrina,
    immagine,
    palette,
    inchiostro,
    mescola,
    rgbDi,
    luminanza,
    open: (key) => { try { ctx.open?.(key) } catch (e) { console.error(e) } },
    toast: (msg) => { try { ctx.toast?.(msg) } catch {} },
    stato(el, testo, tono = '') {
      if (!el) return
      el.textContent = testo
      el.dataset.tono = tono
    },
    quandoVisibile(el, cb) {
      let dentro = true
      const io = new IntersectionObserver(([e]) => { dentro = !!e?.isIntersecting; cb(dentro && !document.hidden) }, { rootMargin: '80px' })
      io.observe(el)
      const vis = () => cb(dentro && !document.hidden)
      document.addEventListener('visibilitychange', vis)
      const fine = () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
      pulizie.push(fine)
      return fine
    },
    tema() {
      const s = getComputedStyle(root.querySelector('.lab') || document.documentElement)
      return { p: s.getPropertyValue('--p').trim() || '#ccff00', a: s.getPropertyValue('--a').trim() || '#9d00ff' }
    },
    scarica(blob, nome) {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = nome
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    },
  }

  let disegnato = false
  let risolviPronto, rifiutaPronto
  const pronto = new Promise((ok, no) => { risolviPronto = ok; rifiutaPronto = no })

  function scheletroCard() {
    return `<div class="lab__scheletro" aria-hidden="true" inert><span class="skeleton skeleton-line skeleton-line--breve"></span><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-box"></span></div>`
  }

  async function caricaEsperimento(card, e) {
    const corpo = card.querySelector('.lab__corpo')
    const statoEl = card.querySelector('.lab__stato')
    card.dataset.stato = 'carico'
    card.dataset.montato = ''
    statoEl.textContent = tui.carico
    statoEl.dataset.tono = 'attesa'
    try {
      const [modulo] = await Promise.all([
        import(`./esperimenti/${e.file}`),
        caricaFoglio(new URL(`./vignette/${e.css}`, import.meta.url)),
      ])
      if (root.__labPulizia !== spegni || !card.isConnected) return
      const exp = modulo.default || modulo
      corpo.replaceChildren()
      const fine = exp.monta(corpo, api)
      if (typeof fine === 'function') pulizie.push(fine)
      card.dataset.montato = '1'
      card.dataset.stato = 'pronto'
      if (statoEl.textContent === tui.coda || statoEl.textContent === tui.carico) {
        statoEl.textContent = tui.supportato
        statoEl.dataset.tono = 'ok'
      }
    } catch (err) {
      console.error(`lab ${e.id}:`, err)
      if (root.__labPulizia !== spegni || !card.isConnected) return
      card.dataset.montato = 'errore'
      card.dataset.stato = 'errore'
      statoEl.textContent = tui.erroreBreve
      statoEl.dataset.tono = 'no'
      corpo.innerHTML = `<div class="lab__errore-blocco"><p class="lab__errore" role="alert">${esc(tui.caricoErrore)}</p><button type="button" class="lab__riprova" data-lab-riprova>${esc(tui.riprova)}</button></div>`
      corpo.querySelector('[data-lab-riprova]')?.addEventListener('click', () => {
        if (root.__labPulizia !== spegni) return
        corpo.innerHTML = scheletroCard()
        caricaEsperimento(card, e)
      })
    }
  }

  function disegna() {
    if (disegnato) return
    disegnato = true
    const sup = supporto()
    root.innerHTML = `<div class="lab">
      <header class="lab__testa">
        <div class="lab__h"><h2 class="lab__titolo">${tui.kicker}</h2><p class="lab__voce">${tui.titolo}</p></div>
        <p class="lab__intro">${tui.testo}</p>
        <ul class="lab__api" aria-label="${tui.tecnologie}">${sup.map(([n, ok]) => `<li data-ok="${ok}"><i aria-hidden="true"></i>${n}<span class="sr"> ${ok ? tui.supportato : tui.nonSupportato}</span></li>`).join('')}</ul>
        <p class="lab__fine">${tui.nota}</p>
      </header>
      <div class="lab__grid" id="lab-grid">${ESPERIMENTI.map((e, i) => `<article class="lab__card" data-lab="${e.id}" data-stato="coda" data-n="${String(i + 1).padStart(2, '0')}">
        <header class="lab__capo"><span class="lab__n">${String(i + 1).padStart(2, '0')}</span><h3>${t(e.titolo)}</h3><span class="lab__stato" data-stato="${e.id}" data-tono="attesa">${tui.coda}</span></header>
        <p class="lab__descr">${t(e.testo)}</p>
        <div class="lab__corpo" id="lab-${e.id}">${scheletroCard()}</div>
        <footer class="lab__tech">${e.tecnologie.map((x) => `<span>${x}</span>`).join('')}</footer>
      </article>`).join('')}</div>
      <p class="lab__fine lab__frontiera">${tui.frontiera}</p>
    </div>`

    const griglia = root.querySelector('#lab-grid')
    const io = new IntersectionObserver((voci) => {
      for (const voce of voci) {
        if (!voce.isIntersecting) continue
        const card = voce.target
        io.unobserve(card)
        const e = ESPERIMENTI.find((x) => x.id === card.dataset.lab)
        if (e) caricaEsperimento(card, e)
      }
    }, { rootMargin: '420px' })
    for (const card of griglia.querySelectorAll('.lab__card')) io.observe(card)
    pulizie.push(() => io.disconnect())
    risolviPronto()
  }

  function spegni() {
    risolviPronto()
    for (const f of pulizie.splice(0)) { try { f() } catch {} }
    ascoltatori.clear()
    if (root.__labPulizia === spegni) root.__labPulizia = null
    root.innerHTML = ''
  }
  root.__labPulizia = spegni
  caricaFoglio('/risorse/studio/studio.css', { prima: true }).then(() => {
    if (root.__labPulizia === spegni) disegna()
  }).catch((err) => {
    console.error('studio: foglio base non caricato', err)
    if (root.__labPulizia === spegni) rifiutaPronto(err)
  })
  return { distruggi: spegni, pronto }
}

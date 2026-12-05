// 10 Clip viva. Sei secondi registrati dal canvas con MediaRecorder: si scaricano come WebM (o MP4, se il browser
// lo preferisce) e si possono mandare col foglio di condivisione. Niente server, niente ffmpeg.
//
// Rifatta il 3.12.2026 nello stile del muro. La videocamera da tasca e il ciak restano oggetti veri, accanto l'uno
// all'altro sul foglio; la clip girata esce come una polaroid. Quello che finisce nella clip è un foglio stampato a
// due inchiostri (presi dai colori della copertina; senza copertina il rosso e la penna del muro) che si anima in un
// giro di 6 s: la serranda si alza, il titolo cade parola per parola e l'evidenziatore ci passa sopra, il vinile
// gira con la copertina vera (o, senza musica, c'è l'icona del programma in primo piano), la chiocciola del regime
// standard fa la posa di adesso, il nastro in basso scorre coi dati veri, poi la serranda torna giù. Il primo
// fotogramma è uguale all'ultimo: la clip gira in loop senza scatti. Quando si registra, il giro riparte da zero.
//
// La chiocciola è la stessa immagine di comuni.js (public/art/chiocciola/<scena>.webp), disegnata con drawImage:
// nel modulo non se ne disegna un'altra. I caratteri sono i tre del muro più Fake Receipt per la data della
// videocamera, e il canvas li aspetta: col carattere di ripiego non si dipinge niente. Solo dati: niente battute,
// niente segni di diretta, niente scritte che spiegano.
import { esc, ferma, data as dataIt, ora, limita, caso } from '../utils.js'
import { rgbDi, luminanza, mescola } from '../colori.js'
import { posaDi, nomeStato, inPrimoPiano, spia, CARTELLA } from '../comuni.js'

const T = {
  it: {
    registra: 'registra 6 secondi',
    pronti: 'pronti…',
    registrando: 'registro…',
    no: 'MediaRecorder non disponibile',
    errore: 'non riesco a registrare',
    etichetta: 'Quello che finisce nella clip: il brano, la chiocciola e le app aperte di adesso, stampati a due inchiostri.',
    scarica: 'scarica la clip',
    condividi: 'condividi',
    ciakN: (n) => `ciak ${n}`,
    fatto: (n) => `ciak ${n}, 6 s`,
    beep: 'suoni della videocamera',
    ufficio: 'in ufficio',
    giro: 'in giro',
    ciak: { prod: 'prod.', scena: 'scena', ciak: 'ciak', data: 'data', muto: 'muto' },
  },
  en: {
    registra: 'record 6 seconds',
    pronti: 'get ready…',
    registrando: 'recording…',
    no: 'MediaRecorder not available',
    errore: 'cannot record',
    etichetta: 'What ends up in the clip: the track, the snail and the open apps right now, printed in two inks.',
    scarica: 'download the clip',
    condividi: 'share',
    ciakN: (n) => `take ${n}`,
    fatto: (n) => `take ${n}, 6 s`,
    beep: 'camcorder sounds',
    ufficio: 'at the office',
    giro: 'out and about',
    ciak: { prod: 'prod.', scena: 'scene', ciak: 'take', data: 'date', muto: 'MOS' },
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]

const MIME = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']

// ── la scena ──
const L = 6000          // il giro: sei secondi esatti
const BATTITO = 500     // 120 bpm, dodici battiti per giro
const LATO = 720
const CARTA = '#f2eee3'
const GIALLO = '#ffd400'
const ARANCIO = '#c96a00'
const RIPIEGO = ['#b3121f', '#1446a0'] // il rosso e la penna del muro, quando una copertina non c'è
const F = {
  fa: '"Anton", Impact, "Arial Narrow", sans-serif',
  mk: '"Permanent Marker", "Comic Sans MS", cursive',
  mac: '"Special Elite", "Courier New", monospace',
  rc: '"Fake Receipt", "Courier New", monospace',
}
const FONTI = ['400 100px "Anton"', '400 40px "Permanent Marker"', '400 20px "Special Elite"', '400 20px "Fake Receipt"']

const fra = (x, a, b) => limita((x - a) / (b - a), 0, 1)
const esce = (x) => 1 - (1 - x) ** 3
const dentroFuori = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const rimbalza = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2 }

function hslDi(hex) {
  const [r, g, b] = rgbDi(hex).map((v) => v / 255)
  const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2
  let h = 0, s = 0
  if (M !== m) {
    const d = M - m
    s = l > 0.5 ? d / (2 - M - m) : d / (M + m)
    h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4
    h *= 60
  }
  return [h, s, l]
}
function daHsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
}
const distanza = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) }

/** Due inchiostri da risograph dai colori della copertina: uno vivo (A) e uno scuro che gli stia contro (B). */
function inchiostri(cols) {
  const c = (cols || []).filter((x) => /^#[0-9a-f]{6}$/i.test(x)).map((x) => ({ x, h: hslDi(x) }))
  let A = null, meglio = -1
  for (const o of c) { const [, s, l] = o.h; const v = s * (1 - Math.abs(l - 0.5) * 1.3); if (v > meglio) { meglio = v; A = o } }
  if (!A || A.h[1] < 0.22) return RIPIEGO
  let B = null; meglio = -1
  for (const o of c) {
    if (o === A || o.h[1] < 0.15) continue
    const v = (distanza(o.h[0], A.h[0]) / 180) * 0.7 + o.h[1] * 0.3
    if (v > meglio) { meglio = v; B = o }
  }
  const ha = A.h[0]
  const giallo = ha > 40 && ha < 80
  const a = daHsl(ha, Math.max(0.74, A.h[1]), giallo ? 0.47 : 0.53)
  const hb = B && distanza(B.h[0], ha) > 50 ? B.h[0] : (ha + 180) % 360
  return [a, daHsl(hb, 0.62, 0.29)]
}

/** La carta: macchie larghe e qualche fibra. Si fa una volta sola. */
function cartaPronta() {
  const c = document.createElement('canvas'); c.width = c.height = LATO
  const x = c.getContext('2d')
  x.fillStyle = CARTA; x.fillRect(0, 0, LATO, LATO)
  const r = caso(77)
  for (let i = 0; i < 26; i++) {
    const px = r() * LATO, py = r() * LATO, rr = 60 + r() * 200
    const g = x.createRadialGradient(px, py, 0, px, py, rr)
    const scuro = r() > 0.5
    g.addColorStop(0, scuro ? 'rgba(120,90,40,.05)' : 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = g; x.fillRect(0, 0, LATO, LATO)
  }
  x.strokeStyle = 'rgba(90,70,40,.08)'; x.lineWidth = 1
  for (let i = 0; i < 160; i++) {
    const px = r() * LATO, py = r() * LATO, a = r() * Math.PI, l = 4 + r() * 12
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke()
  }
  const v = x.createRadialGradient(360, 360, 260, 360, 360, 560)
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(80,55,20,.16)')
  x.fillStyle = v; x.fillRect(0, 0, LATO, LATO)
  return c
}

/** La grana del risograph: buchi di carta nell'inchiostro e puntini scuri. Una tessera che si ripete. */
function granaPronta() {
  const n = 256
  const c = document.createElement('canvas'); c.width = c.height = n
  const x = c.getContext('2d')
  const img = x.createImageData(n, n), d = img.data
  const r = caso(1312)
  const [pr, pg, pb] = rgbDi(CARTA)
  for (let i = 0; i < d.length; i += 4) {
    const v = r()
    if (v < 0.075) { d[i] = pr; d[i + 1] = pg; d[i + 2] = pb; d[i + 3] = 90 + r() * 140 }
    else if (v > 0.985) { d[i] = 40; d[i + 1] = 30; d[i + 2] = 20; d[i + 3] = 40 + r() * 50 }
  }
  x.putImageData(img, 0, 0)
  return c
}

export default {
  id: 'clip',
  titolo: { it: 'Clip viva', en: 'Living clip' },
  testo: {
    it: 'Sei secondi registrati dal canvas, senza registrare lo schermo: il brano, la chiocciola e le app aperte di adesso, in loop, 720 × 720 e senza audio. Il video resta nel browser finché non lo scarichi o lo mandi.',
    en: 'Six seconds recorded from the canvas, without screen recording: the track, the snail and the open apps right now, looping, 720 × 720 and silent. The video stays in the browser until you download or send it.',
  },
  tecnologie: ['Canvas', 'MediaRecorder', 'Web Share'],
  monta(el, api) {
    const lang = api.lang
    const tx = (k) => t(lang, k)
    const supportato = !!window.MediaRecorder && !!HTMLCanvasElement.prototype.captureStream
    const cq = tx('ciak')
    const oggi = new Date()
    const dataCiak = `${String(oggi.getDate()).padStart(2, '0')}.${String(oggi.getMonth() + 1).padStart(2, '0')}.${String(oggi.getFullYear()).slice(2)}`
    el.innerHTML = `<div class="lab-clip__set">
      <div class="lab-clip" data-stato="stby">
        <span class="lab-clip__schermo"><canvas class="lab-clip__tela" width="720" height="720" role="img" aria-label="${esc(tx('etichetta'))}"></canvas><i class="lab-clip__vetro" aria-hidden="true"></i></span>
        <div class="lab-clip__velo" aria-hidden="true">
          <i class="lab-clip__ang lab-clip__ang--a"></i><i class="lab-clip__ang lab-clip__ang--b"></i><i class="lab-clip__ang lab-clip__ang--c"></i><i class="lab-clip__ang lab-clip__ang--d"></i>
          <span class="lab-clip__lcd"></span>
          <span class="lab-clip__sx"><span class="lab-clip__rec" data-rec hidden>rec</span><span class="lab-clip__stby" data-stby>stby</span><i class="lab-clip__mic"></i></span>
          <span class="lab-clip__dx" data-tempo>00:00:00:00</span>
          <span class="lab-clip__conto" data-conto hidden></span>
          <span class="lab-clip__barra"><i data-barra></i></span>
        </div>
        <b class="lab-clip__marca" aria-hidden="true">pzk</b>
        <button type="button" class="lab-clip__beep" data-beep aria-pressed="true" aria-label="${esc(tx('beep'))}" title="${esc(tx('beep'))}">beep</button>
        <span class="lab-clip__spia">${spia('offline', { tono: 'spento' })}</span>
      </div>
      <div class="lab-clip__lato">
        <div class="lab-clip__ciak" data-ciak data-stato="stby" aria-hidden="true">
          <span class="lab-clip__asta lab-clip__asta--su"></span><span class="lab-clip__asta"></span>
          <span class="lab-clip__lav">
            <span class="lab-clip__riga"><b>${esc(cq.prod)}</b><em data-prod>pzkko</em></span>
            <span class="lab-clip__griglia"><span><b>${esc(cq.scena)}</b><em>10</em></span><span><b>${esc(cq.ciak)}</b><em data-ciakn>1</em></span></span>
            <span class="lab-clip__riga"><b>${esc(cq.data)}</b><em>${dataCiak}</em><i class="lab-clip__mos">${esc(cq.muto)}</i></span>
          </span>
        </div>
        <figure class="lab-clip__foto" data-foto hidden>
          <video class="lab-clip__video" data-video controls loop muted playsinline></video>
          <figcaption class="lab-clip__didafoto" data-didafoto></figcaption>
        </figure>
      </div>
    </div>
    <div class="lab__azioni lab-clip__comandi">
      <button type="button" class="lab__bottone" data-registra ${supportato ? '' : 'disabled'}>${esc(tx('registra'))}</button>
      <button type="button" class="lab__bottone lab__bottone--fantasma" data-scarica hidden>${esc(tx('scarica'))}</button>
      <button type="button" class="lab__bottone lab__bottone--fantasma" data-condividi hidden>${esc(tx('condividi'))}</button>
    </div>`
    const scatola = el.querySelector('.lab-clip')
    const canvas = el.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const btn = el.querySelector('[data-registra]')
    const btnScarica = el.querySelector('[data-scarica]')
    const btnCondividi = el.querySelector('[data-condividi]')
    const video = el.querySelector('[data-video]')
    const foto = el.querySelector('[data-foto]')
    const didaFoto = el.querySelector('[data-didafoto]')
    const recLabel = el.querySelector('[data-rec]')
    const tempoLabel = el.querySelector('[data-tempo]')
    const contoLabel = el.querySelector('[data-conto]')
    const barra = el.querySelector('[data-barra]')
    const ciak = el.querySelector('[data-ciak]')
    const ciakN = el.querySelector('[data-ciakn]')
    const ciakProd = el.querySelector('[data-prod]')
    const btnBeep = el.querySelector('[data-beep]')
    const led = el.querySelector('.lab-clip__spia .st-spia')
    let nCiak = 1

    // ── i suoni della videocamera (29.11.2026): Web Audio sintetizzato, solo dopo un clic, volume basso. Escono dalle
    //    casse e basta: la clip si registra dal canvas (captureStream), quindi resta muta.
    let actx = null, uscita = null, rumoreBuf = null, motore = null, beepSi = true
    function audio() {
      if (!beepSi || !vivo) return null
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      if (!actx) {
        try {
          actx = new AC()
          const comp = actx.createDynamicsCompressor()
          comp.threshold.value = -16; comp.ratio.value = 4
          uscita = actx.createGain(); uscita.gain.value = 0.34
          uscita.connect(comp); comp.connect(actx.destination)
          rumoreBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate)
          const d = rumoreBuf.getChannelData(0), r = caso(909)
          for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1
        } catch { actx = null; return null }
      }
      if (actx.state === 'suspended') actx.resume().catch(() => {})
      return actx
    }
    /** un tono con l'inviluppo a scatto: attacco rapido, coda esponenziale */
    function tono(a, f, dur, { tipo = 'sine', vol = 0.3, da = 0, f2 = 0, filtro = 0 } = {}) {
      const t0 = a.currentTime + da
      const o = a.createOscillator(), g = a.createGain()
      o.type = tipo; o.frequency.setValueAtTime(f, t0)
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur)
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      let ultimo = o
      if (filtro) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filtro; o.connect(lp); ultimo = lp }
      ultimo.connect(g); g.connect(uscita)
      o.start(t0); o.stop(t0 + dur + 0.02)
    }
    /** un colpo di rumore filtrato: legno, plastica, molle */
    function colpo(a, dur, { da = 0, vol = 0.5, tipo = 'bandpass', f = 2000, q = 0.9 } = {}) {
      const t0 = a.currentTime + da
      const s = a.createBufferSource(); s.buffer = rumoreBuf
      const bp = a.createBiquadFilter(); bp.type = tipo; bp.frequency.value = f; bp.Q.value = q
      const g = a.createGain()
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      s.connect(bp); bp.connect(g); g.connect(uscita)
      s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02)
    }
    const suono = {
      // il bip del conto alla rovescia: due corti, l'ultimo più alto e più lungo
      conto(n) { const a = audio(); if (!a) return; tono(a, n === 1 ? 1760 : 1175, n === 1 ? 0.2 : 0.09, { tipo: 'square', vol: 0.09, filtro: 3200 }) },
      // il ciak: la stecca di legno che sbatte (tonfo, schiocco e l'eco corta della lavagna)
      ciak() {
        const a = audio(); if (!a) return
        tono(a, 210, 0.09, { f2: 70, vol: 0.55 })
        colpo(a, 0.05, { vol: 0.9, f: 2400, q: 0.7 })
        colpo(a, 0.035, { da: 0.018, vol: 0.35, f: 5200, q: 1.4 })
        colpo(a, 0.12, { da: 0.03, vol: 0.12, tipo: 'lowpass', f: 900, q: 0.5 })
      },
      // il doppio bip di quando parte il nastro
      rec() { const a = audio(); if (!a) return; tono(a, 2350, 0.055, { vol: 0.12, da: 0.14 }); tono(a, 2350, 0.055, { vol: 0.12, da: 0.24 }) },
      // il meccanismo che gira: ronzio del motore, fruscio del nastro e lo scatto della griffa (18 al secondo)
      motore(on) {
        if (!on) {
          if (motore && actx) { const t = actx.currentTime; motore.g.gain.cancelScheduledValues(t); motore.g.gain.setTargetAtTime(0.0001, t, 0.08); const m = motore; setTimeout(() => { try { m.nodi.forEach((x) => x.stop()) } catch {} }, 600) }
          motore = null; return
        }
        const a = audio(); if (!a || motore) return
        const t = a.currentTime
        const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.35); g.connect(uscita)
        const hum = a.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 96
        const hl = a.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = 340
        const hg = a.createGain(); hg.gain.value = 0.035
        const wow = a.createOscillator(); wow.frequency.value = 3.1; const wg = a.createGain(); wg.gain.value = 2.2
        wow.connect(wg); wg.connect(hum.frequency)
        hum.connect(hl); hl.connect(hg); hg.connect(g)
        const fr = a.createBufferSource(); fr.buffer = rumoreBuf; fr.loop = true
        const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1800; fl.Q.value = 0.6
        const fg = a.createGain(); fg.gain.value = 0.03
        fr.connect(fl); fl.connect(fg); fg.connect(g)
        const griffa = a.createOscillator(); griffa.type = 'sawtooth'; griffa.frequency.value = 18
        const gh = a.createBiquadFilter(); gh.type = 'highpass'; gh.frequency.value = 2600
        const gg = a.createGain(); gg.gain.value = 0.05
        griffa.connect(gh); gh.connect(gg); gg.connect(g)
        ;[hum, wow, fr, griffa].forEach((x) => x.start(t))
        motore = { g, nodi: [hum, wow, fr, griffa] }
      },
      // fine: l'otturatore che chiude («ka-chick») e il bip che scende
      fine() {
        const a = audio(); if (!a) return
        colpo(a, 0.03, { vol: 0.6, f: 3400, q: 1.1 })
        colpo(a, 0.045, { da: 0.075, vol: 0.45, f: 1600, q: 1 })
        tono(a, 1900, 0.08, { vol: 0.08, da: 0.2 }); tono(a, 1270, 0.14, { vol: 0.08, da: 0.3 })
      },
      clic() { const a = audio(); if (!a) return; colpo(a, 0.02, { vol: 0.35, f: 4200, q: 2 }) },
    }
    const suBeep = () => {
      beepSi = !beepSi
      btnBeep.setAttribute('aria-pressed', String(beepSi))
      if (!beepSi) suono.motore(false)
      else { suono.clic(); if (registrando) suono.motore(true) }
    }
    btnBeep.addEventListener('click', suBeep)

    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    let corrente = api.adesso()
    let colori = [api.tema().p, api.tema().a, '#5b2c7a', '#f5ffcc', '#2b1438']
    let inkA = RIPIEGO[0], inkB = RIPIEGO[1], inkTesto = RIPIEGO[0]
    let raf = 0, attivo = true, vivo = true, registratore = null, stream = null, blob = null, url = null
    let registrando = false, contando = false, seq = 0, fineTimer = 0, contoTimer = 0
    let origine = performance.now(), recInizio = 0, ultimoDisegno = 0, fontiPronti = false
    // le immagini che il canvas disegna: la copertina, l'icona del programma in primo piano, la chiocciola
    let copertina = null, chiaveCopertina = '', icona = null, chiaveIcona = '', lumaca = null, scenaLumaca = ''
    // per le foto di prova: ?clipt=2500 ferma il giro a quell'istante
    const provaT = (() => { const v = new URLSearchParams(location.search).get('clipt'); return v !== null && v !== '' && isFinite(+v) ? limita(+v, 0, L - 1) : null })()
    let lay = null
    const carta = cartaPronta()
    const grana = ctx.createPattern(granaPronta(), 'repeat')

    // ── i dati ──
    const nomeDi = (a) => a.p?.discord_user?.global_name || a.p?.discord_user?.username || 'pzkko'
    function carica(src, fatto) {
      const im = new Image()
      im.onload = () => { if (vivo) fatto(im) }
      im.onerror = () => {}
      im.src = src
    }
    async function colora(a) {
      const mio = ++seq
      // la chiocciola: la posa vera di adesso; quella vecchia resta finché la nuova non è arrivata
      const s = posaDi(a)
      if (s !== scenaLumaca) { scenaLumaca = s; carica(`${CARTELLA}/${s}.webp`, (im) => { if (scenaLumaca === s) { lumaca = im; ridisegna() } }) }
      // senza musica, l'icona del programma in primo piano prende il posto del vinile
      const su = inPrimoPiano(a)
      const ki = !a.track && a.online && su?.i ? su.i : ''
      if (ki !== chiaveIcona) { chiaveIcona = ki; icona = null; if (ki) carica(api.immagine(ki), (im) => { if (chiaveIcona === ki) { icona = im; ridisegna() } }) }
      const p = await api.palette(a.track?.img, colori)
      if (mio !== seq || !vivo) return
      colori = p
      ;[inkA, inkB] = a.track?.img ? inchiostri(p) : RIPIEGO
      inkTesto = luminanza(inkA) > 0.36 ? inkB : inkA
      const k = a.track?.img || ''
      if (k && k !== chiaveCopertina) { chiaveCopertina = k; carica(api.immagine(k), (im) => { if (chiaveCopertina === k) { copertina = im; ridisegna() } }) }
      else if (!k) { copertina = null; chiaveCopertina = '' }
      ridisegna()
    }

    function avvolgi(parole, largo) {
      const out = []
      let riga = []
      for (const p of parole) {
        const prova = [...riga, p].join(' ')
        if (riga.length && ctx.measureText(prova).width > largo) { out.push(riga); riga = [p] } else riga.push(p)
      }
      if (riga.length) out.push(riga)
      return out
    }
    function taglia(testo, largo) {
      let s = String(testo || '')
      if (ctx.measureText(s).width <= largo) return s
      while (s.length > 1 && ctx.measureText(s + '…').width > largo) s = s.slice(0, -1)
      return s.trimEnd() + '…'
    }

    /** Dove va ogni cosa: si rifà quando cambiano i dati, arrivano i font o arriva un'immagine. */
    function impagina() {
      const a = corrente
      const m = a.track
      const su = inPrimoPiano(a)
      const modo = m ? 'musica' : a.online ? 'muto' : 'off'
      const nome = nomeDi(a)
      const custom = a.custom?.state || ''
      const gioco = a.gioco?.name || ''
      // il titolo grande: il brano; senza musica il messaggio, o il programma in primo piano, o il nome
      const titolo = m ? (m.titolo || '…') : custom || (modo === 'muto' ? su?.n : '') || nome
      const seconda = m ? (m.artista || '') : [custom ? su?.n : '', gioco].filter((x) => x && x !== titolo)[0] || ''
      const terza = m?.album || ''
      // a destra in alto: il vinile con la copertina, o l'icona del programma; se non c'è niente, la chiocciola è più grande
      const quadro = modo === 'musica' ? 'vinile' : icona ? 'icona' : ''

      // in testata il nome, a meno che non sia già lui il titolo grande
      ctx.font = `400 30px ${F.fa}`
      const testa = titolo === nome ? '' : taglia(nome, 360)

      // il titolo: Anton, il più grande che ci sta in tre righe
      const largo = 404, alto = 214, cima = 104
      const parole = String(titolo).toLowerCase().split(/\s+/).filter(Boolean)
      let size = 40, righeT = null
      for (let s = 120; s >= 40; s -= 4) {
        ctx.font = `400 ${s}px ${F.fa}`
        const rr = avvolgi(parole, largo)
        if (rr.length <= 3 && rr.length * s * 0.93 <= alto && rr.every((r) => ctx.measureText(r.join(' ')).width <= largo)) { size = s; righeT = rr; break }
      }
      ctx.font = `400 ${size}px ${F.fa}`
      if (!righeT) {
        righeT = avvolgi(parole, largo).slice(0, 3)
        righeT = righeT.map((r) => r.map((p) => taglia(p, largo)))
        const ultima = righeT[righeT.length - 1]
        while (ultima.length > 1 && ctx.measureText(ultima.join(' ') + '…').width > largo) ultima.pop()
        if (righeT.flat().length < parole.length) ultima[ultima.length - 1] += '…'
      }
      const asc = ctx.measureText('hkl').actualBoundingBoxAscent || size * 0.8
      const lh = size * 0.93
      const spazio = ctx.measureText(' ').width
      const voci = []
      righeT.forEach((r, i) => {
        let x = 36
        const y = cima + asc + i * lh
        for (const p of r) { const w = ctx.measureText(p).width; voci.push({ s: p, x, y, w, i: voci.length }); x += w + spazio }
      })
      const fondoTitolo = cima + asc + (righeT.length - 1) * lh

      ctx.font = `400 32px ${F.mk}`
      let sizeArt = 32
      while (sizeArt > 20 && ctx.measureText(seconda).width > 410) { sizeArt -= 2; ctx.font = `400 ${sizeArt}px ${F.mk}` }
      const art = taglia(seconda, 410)
      const yArt = fondoTitolo + 44
      ctx.font = `400 17px ${F.mac}`
      const alb = taglia(terza, 400)
      const yAlb = yArt + 30
      const yNastro = Math.min(446, (alb ? yAlb : yArt) + 34)

      // il nastro che scorre in basso: i dati che non stanno già scritti in grande, a colori alterni
      const pezzi = []
      if (custom && custom !== titolo) pezzi.push(`«${custom}»`)
      if (gioco && gioco !== seconda) pezzi.push(gioco)
      const apps = (a.apps || []).map((x) => x?.n).filter(Boolean)
      if (apps.length) pezzi.push(apps.slice(0, 6).join(', '))
      if (a.luogo === 'ufficio') pezzi.push(t(lang, 'ufficio'))
      else if (a.luogo === 'giro') pezzi.push(t(lang, 'giro'))
      ctx.font = `400 21px ${F.mac}`
      const GAP = 54
      const voc = pezzi.map((s) => ({ s, w: ctx.measureText(s).width }))
      const wNastro = voc.reduce((n, v) => n + v.w + GAP, 0)
      const giri = wNastro ? Math.max(1, Math.round(640 / wNastro)) : 1

      lay = { modo, quadro, testa, voci, size, art, sizeArt, yArt, alb, yAlb, yNastro, nastro: voc, gap: GAP, wNastro, giri, stato: nomeStato(a.status, lang), dorme: a.status === 'offline' || !a.online }
    }

    // ── i pezzi della scena ──
    function inchiostro(fn) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; fn(); ctx.restore() }

    /** Un timbro a due filetti, appoggiato col bordo destro a `destra`. */
    function timbro(destra, y, rot, testo, colore, size, k = 1) {
      if (k <= 0) return
      ctx.save()
      ctx.font = `400 ${size}px ${F.fa}`
      try { ctx.letterSpacing = '2px' } catch {}
      const w = ctx.measureText(testo).width + 22, h = size + 14
      ctx.translate(destra - w / 2, y); ctx.rotate(rot)
      const s = 1 + (1 - esce(k)) * 0.7
      ctx.scale(s, s)
      ctx.globalAlpha = Math.min(1, k * 1.6)
      ctx.globalCompositeOperation = 'multiply'
      ctx.strokeStyle = colore; ctx.fillStyle = colore
      ctx.lineWidth = 3.2
      ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 6); ctx.stroke()
      ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 4); ctx.stroke()
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(testo, 0, 2)
      try { ctx.letterSpacing = '0px' } catch {}
      ctx.restore()
    }

    // la testata: il nome, due filetti, e il timbro con lo stato del profilo
    function testata(tl) {
      ctx.textBaseline = 'alphabetic'
      inchiostro(() => {
        if (lay.testa) {
          ctx.font = `400 30px ${F.fa}`
          ctx.fillStyle = inkA; ctx.fillText(lay.testa, 34, 50)
          ctx.fillStyle = inkB; ctx.fillText(lay.testa, 36, 52)
        }
        ctx.fillStyle = inkB
        ctx.fillRect(34, 62, 652, 2)
        ctx.fillRect(34, 66, 652, 1)
      })
      timbro(688, 36, -0.07, lay.stato.toUpperCase(), lay.dorme ? inkB : inkA, 21, fra(tl, 900, 1150))
    }

    function titolo(tl, pulse) {
      const n = lay.voci.length
      const inizioK = 2000, fineK = 5000, passo = (fineK - inizioK) / Math.max(1, n)
      const tutte = fra(tl, 700 + n * 110 + 420, 700 + n * 110 + 600)
      ctx.font = `400 ${lay.size}px ${F.fa}`
      ctx.textBaseline = 'alphabetic'
      const boll = (Math.floor(tl / 250) % 3) - 1 // il registro che balla un poco, quattro volte al secondo
      for (const v of lay.voci) {
        const k = fra(tl, 700 + v.i * 110, 700 + v.i * 110 + 440)
        if (k <= 0) continue
        const dy = (1 - rimbalza(k)) * -150
        const rot = (1 - k) * 0.35 * (v.i % 2 ? 1 : -1)
        const s = 1 + 0.022 * pulse * tutte
        ctx.save()
        ctx.translate(v.x + v.w / 2, v.y + dy)
        ctx.rotate(rot); ctx.scale(s, s)
        ctx.globalAlpha = Math.min(1, k * 2.5)
        // l'evidenziatore del muro passa sulle parole una alla volta, al tempo
        if (lay.modo === 'musica') {
          const ke = fra(tl, inizioK + v.i * passo, inizioK + v.i * passo + 160)
          if (ke > 0) {
            ctx.save(); ctx.globalCompositeOperation = 'multiply'
            ctx.fillStyle = GIALLO
            const hh = lay.size * 0.42
            ctx.beginPath()
            ctx.moveTo(-v.w / 2 - 6, -hh * 0.9)
            ctx.lineTo(-v.w / 2 - 6 + (v.w + 12) * ke, -hh * 0.95)
            ctx.lineTo(-v.w / 2 - 6 + (v.w + 12) * ke, hh * 0.2)
            ctx.lineTo(-v.w / 2 - 6, hh * 0.25)
            ctx.closePath(); ctx.fill(); ctx.restore()
          }
        }
        ctx.globalCompositeOperation = 'multiply'
        ctx.textAlign = 'center'
        ctx.fillStyle = inkA; ctx.fillText(v.s, -4 + boll, -3)
        ctx.fillStyle = inkB; ctx.fillText(v.s, 0, 0)
        ctx.restore()
      }
    }

    function didascalie(tl) {
      // la seconda riga a pennarello (l'artista, o il programma), scritta da sinistra a destra
      const k = fra(tl, 1250, 1850)
      if (k > 0 && lay.art) {
        ctx.save()
        ctx.font = `400 ${lay.sizeArt}px ${F.mk}`
        const w = ctx.measureText(lay.art).width
        ctx.beginPath(); ctx.rect(20, lay.yArt - lay.sizeArt * 1.2, 16 + (w + 20) * esce(k), lay.sizeArt * 1.8); ctx.clip()
        ctx.translate(36, lay.yArt); ctx.rotate(-0.025)
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = inkTesto; ctx.fillText(lay.art, 0, 0)
        // la sottolineatura scarabocchiata
        const ks = fra(tl, 1700, 2100)
        if (ks > 0) {
          ctx.strokeStyle = inkTesto; ctx.lineWidth = 3; ctx.lineCap = 'round'
          ctx.beginPath()
          const passi = 24
          for (let j = 0; j <= passi * ks; j++) {
            const px = (w * j) / passi, py = 9 + Math.sin(j * 1.7) * 2.2 + (j / passi) * 3
            j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
          }
          ctx.stroke()
        }
        ctx.restore()
      }
      const ka = fra(tl, 1700, 2000)
      if (ka > 0 && lay.alb) {
        ctx.save(); ctx.globalAlpha = ka; ctx.globalCompositeOperation = 'multiply'
        ctx.font = `400 17px ${F.mac}`; ctx.fillStyle = inkB
        ctx.fillText(lay.alb, 36, lay.yAlb)
        ctx.restore()
      }
      // il contanastro: dove siamo nel brano, quello vero
      const kn = fra(tl, 2000, 2300)
      const m = corrente.track
      if (kn > 0 && lay.modo === 'musica' && m?.inizio && m?.fine && m.fine > m.inizio) {
        ctx.save(); ctx.globalAlpha = kn; ctx.globalCompositeOperation = 'multiply'
        ctx.font = `400 16px ${F.mac}`; ctx.fillStyle = inkB; ctx.strokeStyle = inkB; ctx.textBaseline = 'alphabetic'
        const y = lay.yNastro
        const adesso = Date.now(), dur = m.fine - m.inizio
        const pc = limita((adesso - m.inizio) / dur, 0, 1)
        // il triangolo del «play» è disegnato: il carattere della macchina da scrivere non ce l'ha
        ctx.beginPath(); ctx.moveTo(37, y - 13); ctx.lineTo(49, y - 6.5); ctx.lineTo(37, y); ctx.closePath(); ctx.fill()
        ctx.fillText(ferma(Math.max(0, adesso - m.inizio)), 56, y)
        const x0 = 118, lw = 230
        ctx.lineWidth = 1.5; ctx.setLineDash([3, 4])
        ctx.beginPath(); ctx.moveTo(x0, y - 5); ctx.lineTo(x0 + lw, y - 5); ctx.stroke(); ctx.setLineDash([])
        ctx.fillStyle = inkA; ctx.fillRect(x0, y - 8, lw * pc, 6)
        ctx.fillStyle = inkB; ctx.beginPath(); ctx.arc(x0 + lw * pc, y - 5, 6, 0, Math.PI * 2); ctx.fill()
        ctx.fillText(ferma(dur), x0 + lw + 12, y)
        ctx.restore()
      }
    }

    // a destra in alto: il vinile con la copertina vera che gira (tre giri esatti per giro di clip)
    function vinile(tl) {
      const k = esce(fra(tl, 450, 1050))
      const cx = 590 + (1 - k) * 280, cy = 214, r = 128
      const ang = (tl / L) * Math.PI * 2 * 3
      ctx.save()
      ctx.globalCompositeOperation = 'multiply'
      ctx.translate(cx, cy)
      ctx.fillStyle = mescola(inkB, '#000000', 0.25)
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = 'rgba(242,238,227,.13)'; ctx.lineWidth = 1
      for (let rr = 56; rr < r - 3; rr += 5) { ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke() }
      // il riflesso sta fermo: è il disco che gira
      ctx.fillStyle = 'rgba(242,238,227,.16)'
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 4, -2.3, -1.75); ctx.closePath(); ctx.fill()
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 4, 0.85, 1.35); ctx.closePath(); ctx.fill()
      // l'etichetta: la copertina vera, che gira
      ctx.save(); ctx.rotate(ang)
      ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.clip()
      if (copertina) ctx.drawImage(copertina, -50, -50, 100, 100)
      else { ctx.fillStyle = inkA; ctx.fillRect(-50, -50, 100, 100) }
      ctx.restore()
      ctx.save(); ctx.rotate(ang)
      ctx.strokeStyle = 'rgba(242,238,227,.6)'; ctx.lineWidth = 3; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.arc(0, 0, 44, -0.4, 0.3); ctx.stroke()
      ctx.restore()
      ctx.fillStyle = CARTA; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill()
      // il braccio, appoggiato sul disco
      ctx.globalCompositeOperation = 'multiply'
      ctx.translate(112, -118); ctx.rotate(0.2)
      ctx.fillStyle = inkA; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = inkB; ctx.lineWidth = 6; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, 120); ctx.lineTo(-30, 162); ctx.stroke()
      ctx.fillStyle = inkB; ctx.save(); ctx.translate(-30, 162); ctx.rotate(0.55); ctx.fillRect(-9, -4, 18, 24); ctx.restore()
      ctx.restore()
    }

    // senza musica: l'icona del programma in primo piano, come un adesivo
    function adesivo(tl) {
      if (!icona) return
      const k = esce(fra(tl, 450, 1050))
      const cx = 590 + (1 - k) * 280, cy = 206, s = 188
      ctx.save()
      ctx.translate(cx, cy); ctx.rotate(0.05)
      ctx.fillStyle = 'rgba(40,30,10,.16)'; ctx.beginPath(); ctx.roundRect(-s / 2 + 5, -s / 2 + 8, s, s, 34); ctx.fill()
      ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 34); ctx.fill()
      ctx.strokeStyle = inkB; ctx.lineWidth = 3; ctx.stroke()
      const lato = 116, q = Math.min(lato / (icona.naturalWidth || lato), lato / (icona.naturalHeight || lato))
      const w = (icona.naturalWidth || lato) * q, h = (icona.naturalHeight || lato) * q
      ctx.drawImage(icona, -w / 2, -h / 2, w, h)
      ctx.restore()
    }

    // la chiocciola del regime standard, l'immagine vera: entra quando si alza la serranda e fa la posa di adesso
    function chiocciola(tl) {
      if (!lumaca?.naturalWidth) return
      const grande = !lay.quadro
      const maxH = grande ? 330 : 236, maxW = grande ? 300 : 250
      const q = Math.min(maxH / lumaca.naturalHeight, maxW / lumaca.naturalWidth)
      const w = lumaca.naturalWidth * q, h = lumaca.naturalHeight * q
      const k = esce(fra(tl, 600, 1400))
      const x = 584 + (1 - k) * 420
      const scena = scenaLumaca
      let dy = 0, rot = 0, sx = 1, sy = 1
      if (scena === 'balla') { const b = Math.sin((tl / BATTITO) * Math.PI); dy = -Math.abs(b) * 14; rot = b * 0.04 }
      else if (scena === 'dorme' || scena === 'guscio') { const r = Math.sin((tl / L) * Math.PI * 4); sy = 1 + r * 0.015; sx = 1 - r * 0.008 }
      else dy = -Math.abs(Math.sin((tl / L) * Math.PI * 6)) * 5
      ctx.save()
      ctx.translate(x, 631 + dy); ctx.rotate(rot); ctx.scale(sx, sy)
      ctx.drawImage(lumaca, -w / 2, -h, w, h)
      ctx.restore()
    }

    // il suolo dove sta la chiocciola: una riga e il tratteggio sotto
    function suolo() {
      inchiostro(() => {
        ctx.strokeStyle = inkB; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.moveTo(24, 630); ctx.lineTo(696, 630); ctx.stroke()
        ctx.lineWidth = 1.4
        for (let x = 30; x < 696; x += 13) { ctx.beginPath(); ctx.moveTo(x, 633); ctx.lineTo(x - 7, 640); ctx.stroke() }
      })
    }

    function nastro(tl) {
      if (lay.nastro.length) {
        const y0 = 646, h = 40
        ctx.save()
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = inkB; ctx.fillRect(0, y0, LATO, h)
        ctx.globalCompositeOperation = 'source-over'
        ctx.beginPath(); ctx.rect(0, y0, LATO, h); ctx.clip()
        ctx.font = `400 21px ${F.mac}`; ctx.textBaseline = 'middle'
        const passo = lay.wNastro
        let x = 24 - ((tl / L) * lay.giri * passo) % passo
        while (x < LATO) {
          for (const [i, v] of lay.nastro.entries()) {
            if (x + v.w > 0 && x < LATO) { ctx.fillStyle = i % 2 ? GIALLO : CARTA; ctx.fillText(v.s, x, y0 + h / 2 + 1) }
            x += v.w + lay.gap
          }
        }
        ctx.restore()
      }
      // sotto, a destra: da dove viene
      inchiostro(() => {
        ctx.font = `400 16px ${F.mac}`; ctx.fillStyle = inkB; ctx.textBaseline = 'alphabetic'
        ctx.textAlign = 'right'; ctx.fillText('pzkko.it', 684, 711); ctx.textAlign = 'left'
      })
    }

    function camera() {
      // la data impressa dalla videocamera, in arancio come una volta
      ctx.save()
      ctx.font = `400 19px ${F.rc}`; ctx.textBaseline = 'alphabetic'
      const testo = `${ora(Date.now(), lang)}  ${dataIt(Date.now(), lang).replace(/\./g, '').toUpperCase()}`
      ctx.fillStyle = 'rgba(22,22,22,.45)'
      ctx.fillText(testo, 38, 713)
      ctx.fillStyle = ARANCIO
      ctx.fillText(testo, 36, 711)
      ctx.restore()
    }

    function serranda(tl) {
      // chiusa a 0 e a 6 s: il loop si chiude qui, con la firma
      let giu
      if (tl < 200) giu = 1
      else if (tl < 820) giu = 1 - dentroFuori(fra(tl, 200, 820))
      else if (tl < 5300) giu = 0
      else if (tl < 5800) { const k = fra(tl, 5300, 5800); giu = k * k * k }
      else { const k = fra(tl, 5800, 6000); giu = 1 - Math.abs(Math.sin(k * Math.PI)) * 0.025 * (1 - k) }
      if (giu <= 0) return
      const fondo = giu * LATO
      ctx.save()
      ctx.translate(0, fondo - LATO)
      ctx.fillStyle = mescola(inkB, '#9b968c', 0.62); ctx.fillRect(0, 0, LATO, LATO)
      for (let y = 0; y < LATO; y += 24) {
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(0, y + 2, LATO, 5)
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(0, y + 21, LATO, 3)
      }
      ctx.fillStyle = 'rgba(70,40,10,.12)'
      for (let j = 0; j < 9; j++) { ctx.beginPath(); ctx.ellipse(60 + j * 80, 690 - (j % 3) * 20, 50, 14, 0, 0, Math.PI * 2); ctx.fill() }
      // la firma: pzkko.it a bomboletta
      ctx.save(); ctx.translate(360, 380); ctx.rotate(-0.09)
      ctx.font = `400 116px ${F.mk}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = 22; ctx.strokeText('pzkko.it', 0, 0)
      ctx.strokeStyle = '#161616'; ctx.lineWidth = 9; ctx.strokeText('pzkko.it', 0, 0)
      ctx.fillStyle = inkA; ctx.fillText('pzkko.it', 0, 0)
      for (const [dx, l] of [[-190, 46], [-82, 70], [12, 34], [130, 58], [210, 28]]) { ctx.fillRect(dx, 40, 5, l); ctx.beginPath(); ctx.arc(dx + 2.5, 40 + l, 4.5, 0, Math.PI * 2); ctx.fill() }
      ctx.restore()
      // la sbarra in fondo con la serratura
      ctx.fillStyle = '#2a2622'; ctx.fillRect(0, LATO - 22, LATO, 22)
      ctx.fillStyle = '#6b655c'; ctx.fillRect(330, LATO - 18, 60, 14)
      ctx.fillStyle = '#2a2622'; ctx.beginPath(); ctx.arc(360, LATO - 11, 4, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }

    function tempoGiro(adesso) {
      if (provaT !== null && !registrando) return provaT
      if (api.reduced() && !registrando) return 2900
      return ((adesso - origine) % L + L) % L
    }

    function dipingi(adesso) {
      ctx.save()
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1
      ctx.drawImage(carta, 0, 0)
      // finché i caratteri non sono arrivati resta il foglio bianco: niente scritte col carattere di ripiego
      if (!fontiPronti) { ctx.restore(); return }
      if (!lay) impagina()
      const tl = tempoGiro(adesso)
      const fb = (tl % BATTITO) / BATTITO
      const pulse = lay.modo === 'musica' ? (1 - fb) ** 3 : 0
      testata(tl)
      if (lay.quadro === 'vinile') vinile(tl)
      else if (lay.quadro === 'icona') adesivo(tl)
      titolo(tl, pulse)
      didascalie(tl)
      suolo()
      chiocciola(tl)
      nastro(tl)
      camera()
      // la grana: buchi nell'inchiostro, che «bolle» quattro volte al secondo
      const sc = Math.floor(tl / 250)
      ctx.save(); ctx.translate((sc * 97) % 256, (sc * 53) % 256)
      ctx.fillStyle = grana; ctx.fillRect(-256, -256, LATO + 256, LATO + 256)
      ctx.restore()
      serranda(tl)
      ctx.restore()
    }

    function ridisegna() { lay = null; if (!raf) dipingi(performance.now()) }

    function ciclo(adesso) {
      if (!vivo) return
      if (!attivo && !registrando) { raf = 0; return }
      if (registrando) {
        const el2 = Math.max(0, adesso - recInizio)
        const sec = Math.floor(el2 / 1000), ff = Math.floor((el2 % 1000) / (1000 / 30))
        tempoLabel.textContent = `00:00:${String(Math.min(6, sec)).padStart(2, '0')}:${String(ff).padStart(2, '0')}`
        barra.style.transform = `scaleX(${limita(el2 / L, 0, 1)})`
      }
      // il giro fermo (movimento ridotto) non si ridisegna a vuoto; altrimenti 30 fotogrammi al secondo bastano
      const fermo = api.reduced() && !registrando
      if (registrando || (!fermo && adesso - ultimoDisegno > 31)) { dipingi(adesso); ultimoDisegno = adesso }
      if (fermo) { dipingi(adesso); raf = 0; return }
      raf = requestAnimationFrame(ciclo)
    }
    function accendi() { if (!raf && vivo) raf = requestAnimationFrame(ciclo) }

    function mime() {
      if (!window.MediaRecorder) return ''
      return MIME.find((m) => MediaRecorder.isTypeSupported?.(m)) || ''
    }
    const pausa = (ms) => new Promise((r) => { contoTimer = window.setTimeout(r, ms) })
    // lo stato della videocamera: sul corpo, sul ciak e sulla spia (quella del regime standard)
    const LUCE = { stby: 'spento', conto: 'giallo', rec: 'rosso', fatto: 'verde' }
    function mostraStato(s) {
      scatola.dataset.stato = s
      ciak.dataset.stato = s
      if (led) led.dataset.tono = LUCE[s] || 'spento'
    }

    // i caratteri: il canvas li usa solo quando sono arrivati (e la registrazione li aspetta)
    const fonti = Promise.all(FONTI.map((f) => document.fonts?.load(f).catch(() => null)))
      .then(() => { if (vivo) { fontiPronti = true; ridisegna(); accendi() } })

    async function registra() {
      if (!supportato || registrando || contando) return
      try {
        // il conto alla rovescia, come la coda di una pellicola: 3, 2, 1
        contando = true
        btn.disabled = true
        btn.textContent = tx('pronti')
        mostraStato('conto')
        api.stato(stato, tx('ciakN')(nCiak), 'attesa')
        await fonti
        for (const n of [3, 2, 1]) {
          contoLabel.hidden = false
          contoLabel.textContent = String(n)
          contoLabel.style.animation = 'none'; void contoLabel.offsetWidth; contoLabel.style.animation = ''
          suono.conto(n)
          await pausa(620)
          if (!vivo) return
        }
        contoLabel.hidden = true
        contando = false
        registrando = true
        mostraStato('rec')
        // il ciak: numero della ripresa, la stecca che sbatte, il nastro che parte
        const questo = nCiak++
        ciakN.textContent = String(questo)
        ciak.dataset.batte = '0'; void ciak.offsetWidth; ciak.dataset.batte = '1'
        suono.ciak(); suono.rec(); suono.motore(true)
        recLabel.hidden = false
        btn.textContent = tx('registrando')
        api.stato(stato, 'rec', 'acceso')
        origine = performance.now() // la clip parte dal primo fotogramma del giro: il loop torna perfetto
        recInizio = origine
        dipingi(origine)
        accendi()
        stream = canvas.captureStream(30)
        const tipo = mime()
        const opzioni = { videoBitsPerSecond: 6_000_000 }
        if (tipo) opzioni.mimeType = tipo
        registratore = new MediaRecorder(stream, opzioni)
        const pezzi = []
        registratore.ondataavailable = (e) => { if (e.data?.size) pezzi.push(e.data) }
        registratore.onstop = () => {
          if (!vivo) return
          registrando = false
          suono.motore(false); suono.fine()
          recLabel.hidden = true
          mostraStato('fatto')
          btn.disabled = false
          btn.textContent = tx('registra')
          try { stream?.getTracks().forEach((x) => x.stop()) } catch {}
          stream = null
          const tipo2 = registratore?.mimeType || tipo || 'video/webm'
          blob = new Blob(pezzi, { type: tipo2 })
          if (url) URL.revokeObjectURL(url)
          url = URL.createObjectURL(blob)
          video.src = url
          foto.hidden = false
          // la didascalia della polaroid: cosa c'era e quando è stata girata
          const tr = corrente.track
          const quando = `${dataIt(Date.now(), lang)}, ${ora(Date.now(), lang)}`
          didaFoto.textContent = tr?.titolo ? `${tr.titolo}\n${quando}` : quando
          btnScarica.hidden = false
          btnCondividi.hidden = false
          api.stato(stato, tx('fatto')(questo), 'ok')
          tempoLabel.textContent = '00:00:06:00'
          barra.style.transform = ''
        }
        registratore.start(200)
        fineTimer = window.setTimeout(() => { try { registratore?.stop() } catch {} }, L)
      } catch (e) {
        console.error(e)
        suono.motore(false)
        registrando = false
        contando = false
        contoLabel.hidden = true
        mostraStato('stby')
        btn.disabled = false
        btn.textContent = tx('registra')
        recLabel.hidden = true
        api.stato(stato, tx('errore'), 'no')
      }
    }
    const nomeFile = () => `pzkko-clip.${blob?.type.includes('mp4') ? 'mp4' : 'webm'}`
    const suScarica = () => { if (blob) api.scarica(blob, nomeFile()) }
    const suCondividi = async () => {
      if (!blob) return
      const file = new File([blob], nomeFile(), { type: blob.type || 'video/webm' })
      try {
        if (navigator.canShare?.({ files: [file] }) && navigator.share) await navigator.share({ files: [file], title: 'pzkko', text: 'pzkko.it/#studio' })
        else api.scarica(blob, nomeFile())
      } catch (e) { if (e?.name !== 'AbortError') console.error(e) }
    }
    btn.addEventListener('click', registra)
    btnScarica.addEventListener('click', suScarica)
    btnCondividi.addEventListener('click', suCondividi)

    api.stato(stato, supportato ? tx('ciakN')(nCiak) : tx('no'), supportato ? '' : 'no')
    const togli = api.onAdesso((a) => { corrente = a; ciakProd.textContent = nomeDi(a); lay = null; colora(a); accendi() })
    api.quandoVisibile(el, (v) => { attivo = v; if (v) accendi(); if (!v && !registrando) { cancelAnimationFrame(raf); raf = 0 } })
    colora(corrente); accendi()
    return () => {
      vivo = false
      togli(); clearTimeout(fineTimer); clearTimeout(contoTimer); cancelAnimationFrame(raf); raf = 0
      btnBeep.removeEventListener('click', suBeep)
      btn.removeEventListener('click', registra)
      btnScarica.removeEventListener('click', suScarica)
      btnCondividi.removeEventListener('click', suCondividi)
      try { if (registratore?.state !== 'inactive') registratore?.stop() } catch {}
      try { stream?.getTracks().forEach((x) => x.stop()) } catch {}
      if (url) URL.revokeObjectURL(url)
      motore = null
      try { actx?.close() } catch {}
      actx = null
    }
  },
}

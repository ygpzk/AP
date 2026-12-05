// 04 Radio pzk. Il brano che sta suonando (o, senza musica, lo stato del profilo) diventa un seme, e dal seme
// nascono tempo, scala, tonica e timbro di una piccola radio in 8 bit, generata nota per nota con Web Audio.
// Media Session per i tasti del sistema, un AnalyserNode per le barre.
//
// Rifatta il 3.12.2026 nello stile del muro. L'oggetto resta un boombox vero (alluminio spazzolato, plastica
// goffrata, coni veri dietro la lamiera forata: le materie stanno in vignette/radio/), ma tutto quello che ha addosso
// adesso è un dato o un comando che funziona:
//   - il display a fosfori: i battiti al minuto, le barre dell'analizzatore, e onda, scala e tonica del seme;
//   - la scala della sintonia, che qui è il tempo: la lancetta sta sui battiti del seme;
//   - la cassetta, con l'etichetta scritta a mano: il brano da cui nasce il seme. Le bobine girano solo da accesa;
//   - il tasto a pianoforte accende e spegne; il cursore e la manopola sono lo stesso volume;
//   - gli altoparlanti pompano coi bassi veri dell'analizzatore, la spia è quella del regime standard.
// Sul manico la chiocciola del regime standard (comuni.js): balla quando la radio suona, dorme quando è spenta.
// Niente battute, niente tasti finti, niente targhette inventate.
import { esc, semi, limita, telaPronta } from '../utils.js'
import { mascotte, nomeStato, spia, CARTELLA } from '../comuni.js'

const T = {
  it: {
    accendi: 'accendi',
    spegni: 'spegni',
    volume: 'volume',
    spenta: 'spenta',
    no: 'Web Audio non disponibile',
    bpm: 'bpm',
    onde: { triangle: 'triangolare', square: 'quadra', sawtooth: 'a dente di sega', sine: 'sinusoidale' },
    scale: ['eolia', 'dorica', 'frigia', 'pentatonica maggiore', 'pentatonica minore'],
    suono: (onda, scala, hz) => `onda ${onda}, scala ${scala}, tonica ${hz} Hz`,
  },
  en: {
    accendi: 'turn on',
    spegni: 'turn off',
    volume: 'volume',
    spenta: 'off',
    no: 'Web Audio not available',
    bpm: 'bpm',
    onde: { triangle: 'triangle', square: 'square', sawtooth: 'sawtooth', sine: 'sine' },
    scale: ['aeolian', 'dorian', 'phrygian', 'major pentatonic', 'minor pentatonic'],
    suono: (onda, scala, hz) => `${onda} wave, ${scala} scale, root ${hz} Hz`,
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]
// le scale, nello stesso ordine dei nomi qua sopra: eolia, dorica, frigia, le due pentatoniche
const MODI = [[0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10]]
const TIPI = ['triangle', 'square', 'sawtooth', 'sine']

// i colori del display: i fosfori del muro (lo schermo è un oggetto, non cambia col tema)
const VFD = { acceso: '#ccff00', alto: '#ffd400', spento: 'rgba(204, 255, 0, .08)', picco: '#c96a00' }
// la scala della sintonia è quella del tempo: il seme dà da 74 a 108 battiti, la scala va da 70 a 110
const BPM_MIN = 70, BPM_MAX = 110
const posBpm = (b) => (b - BPM_MIN) / (BPM_MAX - BPM_MIN)

// ── i disegni ────────────────────────────────────────────────────────────────────────────────────────────────────
// le sfumature in comune (cromo, gomma, cono): un SVG vuoto con le defs, gli altri le richiamano per id
const svgDefs = (u) => `<svg class="lab-radio__defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="${u}cromo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".32" stop-color="#9da1a8"/><stop offset=".55" stop-color="#eef0f2"/><stop offset=".8" stop-color="#6d7178"/><stop offset="1" stop-color="#c9ccd1"/></linearGradient>
  <radialGradient id="${u}gomma" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="#121213"/><stop offset=".9" stop-color="#3b3c3f"/><stop offset="1" stop-color="#0b0b0c"/></radialGradient>
  <radialGradient id="${u}cupola" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#c9ccd1"/><stop offset=".7" stop-color="#5d6066"/><stop offset="1" stop-color="#2a2b2e"/></radialGradient>
  <linearGradient id="${u}vetro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity=".04"/><stop offset=".31" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".63" stop-color="#fff" stop-opacity=".07"/><stop offset=".72" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="${u}plastica" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d44"/><stop offset="1" stop-color="#1f2126"/></linearGradient>
  <linearGradient id="${u}lamiera" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a6e75"/><stop offset=".35" stop-color="#2f3136"/><stop offset=".7" stop-color="#1c1d20"/><stop offset="1" stop-color="#3a3c41"/></linearGradient>
  <pattern id="${u}esagoni" width="3.4" height="5.89" patternUnits="userSpaceOnUse"><rect width="3.4" height="5.89" fill="#fff"/><circle cx="1.7" cy="1.47" r="1.34" fill="#000"/><circle cx="0" cy="4.42" r="1.34" fill="#000"/><circle cx="3.4" cy="4.42" r="1.34" fill="#000"/></pattern>
  <mask id="${u}fori" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="url(#${u}esagoni)"/></mask>
  <clipPath id="${u}finestra"><rect x="44" y="47" width="72" height="18" rx="4"/></clipPath>
</defs></svg>`

// il cono vero (foto, scontornata a disco): gomma, carta pressata e cupola cromata; pompa insieme alla membrana
const CONO = new URL('../vignette/radio/cono.webp', import.meta.url).href

function svgCassa(u) {
  const viti = [[17.5, 17.5], [82.5, 17.5], [17.5, 82.5], [82.5, 82.5]]
  // la griglia: lamiera forata (fori esagonali sfalsati) davanti al cono, che si vede e pompa attraverso i fori
  return `<span class="lab-radio__cono" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false">
    <circle cx="50" cy="50" r="49.4" fill="url(#${u}cromo)" stroke="#202125" stroke-width=".8"/>
    <circle cx="50" cy="50" r="46.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".5"/>
    <circle cx="50" cy="50" r="45.4" fill="#0b0b0c" stroke="#3c3e43" stroke-width=".6"/>
    <g class="lab-radio__membrana" transform="translate(50 50)">
      <circle r="43.6" fill="url(#${u}gomma)"/>
      <image href="${CONO}" x="-43.6" y="-43.6" width="87.2" height="87.2" preserveAspectRatio="xMidYMid meet"/>
    </g>
    <circle cx="50" cy="50" r="44.2" fill="url(#${u}lamiera)" mask="url(#${u}fori)"/>
    <circle cx="50" cy="50" r="44.2" fill="none" stroke="#08090a" stroke-width="1.4"/>
    <circle cx="50" cy="50" r="43.2" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".6"/>
    <path d="M14 38 A37 37 0 0 1 38 13" stroke="#fff" stroke-opacity=".22" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    ${viti.map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 37 + 12})"><circle r="2.5" fill="url(#${u}cupola)" stroke="#1b1c1f" stroke-width=".5"/><path d="M-1.5 0 H1.5 M0 -1.5 V1.5" stroke="#1d1e21" stroke-width=".75" stroke-linecap="round"/></g>`).join('')}
  </svg></span>`
}

// La cassetta: la scocca è disegnata, l'etichetta no. La scritta a mano sta in HTML sopra la carta (vedi la CSS),
// perché un testo dentro l'SVG si rimpicciolisce con lui e su un telefono sarebbe finito sotto i 10 px.
function svgCassetta(u) {
  const denti = [0, 60, 120, 180, 240, 300].map((a) => `<rect x="-1" y="-6.6" width="2" height="2.6" fill="#f2eee3" transform="rotate(${a})"/>`).join('')
  const bobina = (x) => `<g transform="translate(${x} 56)"><g class="lab-radio__bobina"><circle r="6.6" fill="#f2eee3" stroke="#3a3a3a" stroke-width=".8"/><circle r="3.6" fill="#161616"/>${denti}</g></g>`
  return `<svg class="lab-radio__scocca" viewBox="0 0 160 104" aria-hidden="true" focusable="false">
    <rect x="1" y="1" width="158" height="102" rx="7" fill="#0f1012" stroke="#000"/>
    <rect x="7" y="7" width="146" height="90" rx="5" fill="url(#${u}plastica)" stroke="#08080a"/>
    ${[[13, 13], [147, 13], [13, 91], [147, 91], [80, 91]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#777b82" stroke="#111" stroke-width=".6"/>`).join('')}
    <rect x="16" y="10" width="128" height="61" rx="3" fill="#fffdf6"/>
    <rect x="16" y="10" width="128" height="5" fill="#b3121f"/>
    <path d="M23 30 H137 M23 43 H137" stroke="#1446a0" stroke-width=".6" opacity=".4"/>
    <rect x="44" y="47" width="72" height="18" rx="4" fill="#24170f" stroke="#111" stroke-width="1"/>
    <g clip-path="url(#${u}finestra)">
      <circle data-pacco="sx" cx="58" cy="56" r="17" fill="#3d2818"/>
      <circle data-pacco="dx" cx="102" cy="56" r="11" fill="#3d2818"/>
      <rect x="44" y="47" width="72" height="18" fill="url(#${u}vetro)"/>
    </g>
    ${bobina(58)}${bobina(102)}
    <path d="M40 97 L46 76 L114 76 L120 97 Z" fill="#2c2f35" stroke="#08080a"/>
    ${[56, 68, 80, 92, 104].map((x) => `<circle cx="${x}" cy="87" r="${x === 80 ? 2.6 : 2}" fill="#060607"/>`).join('')}
    <rect x="4" y="4" width="152" height="96" rx="6" fill="url(#${u}vetro)" stroke="rgba(255,255,255,.12)" stroke-width=".8"/>
  </svg>`
}

// i due simboli sul tasto a pianoforte, disegnati (i glifi ▶ e ■ cambiano da un carattere all'altro)
const ICONA = '<svg class="lab-radio__icona" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path class="lab-radio__icona-play" d="M2.5 1.2 L11 6 L2.5 10.8 Z"/><path class="lab-radio__icona-stop" d="M2 2 H10 V10 H2 Z"/></svg>'

export default {
  id: 'radio',
  titolo: { it: 'Radio pzk', en: 'Radio pzk' },
  testo: {
    it: 'Il brano che sta suonando diventa un seme, e dal seme nascono tempo, scala e timbro di una radio in 8 bit, generata nota per nota nel browser. Senza musica il seme è lo stato del profilo.',
    en: 'The track that is playing becomes a seed, and the seed gives the tempo, scale and timbre of an 8-bit radio, generated note by note in the browser. With no music the seed is the profile status.',
  },
  tecnologie: ['Web Audio', 'Media Session', 'AnalyserNode'],
  monta(el, api) {
    const lang = api.lang
    const supportato = !!(window.AudioContext || window.webkitAudioContext)
    const u = `lr${Math.random().toString(36).slice(2, 7)}-`
    const tacche = [70, 80, 90, 100, 110].map((b) => `<i style="left:${(posBpm(b) * 100).toFixed(2)}%">${b}</i>`).join('')
    el.innerHTML = `<div class="lab-radio" data-on="0" data-vis="1" role="group" aria-label="Radio pzk">
      ${svgDefs(u)}
      <div class="lab-radio__cielo" aria-hidden="true">
        <span class="lab-radio__antenna"><i></i></span>
        <span class="lab-radio__manico"><i></i></span>
        <span class="lab-radio__dj">${mascotte('dorme', lang, { classe: 'lab-radio__lumaca' })}</span>
      </div>
      <div class="lab-radio__cassa">
        <div class="lab-radio__controlli">
          <button type="button" class="lab-radio__play" data-play aria-pressed="false" ${supportato ? '' : 'disabled'}>${ICONA}<span data-etichetta>${esc(t(lang, 'accendi'))}</span></button>
          <label class="lab-radio__volume"><span class="lab-radio__serig">${esc(t(lang, 'volume'))}</span><input type="range" min="0" max="100" value="55" data-volume></label>
        </div>
        <div class="lab-radio__fronte">
          <div class="lab-radio__marca">
            <b class="lab-radio__logo" aria-hidden="true">pzk</b>
            ${spia('offline', { tono: 'spento' })}
          </div>
          <div class="lab-radio__vfd">
            <p class="lab-radio__tempo"><b data-bpm>—</b><small>${esc(t(lang, 'bpm'))}</small></p>
            <canvas class="lab-radio__barre" aria-hidden="true"></canvas>
            <p class="lab-radio__suono" data-suono>—</p>
          </div>
          <div class="lab-radio__sintonia" aria-hidden="true">
            <span class="lab-radio__scala">${tacche}<span class="lab-radio__ago"></span></span>
            <span class="lab-radio__unita">${esc(t(lang, 'bpm'))}</span>
          </div>
          <div class="lab-radio__giu">
            ${svgCassa(u)}
            <div class="lab-radio__centro">
              <div class="lab-radio__cassetta">${svgCassetta(u)}<p class="lab-radio__etichetta" data-cassetta>—</p></div>
              <span class="lab-radio__ghiera" aria-hidden="true"><span class="lab-radio__manopola" data-manopola></span></span>
            </div>
            ${svgCassa(u)}
          </div>
        </div>
        <span class="lab-radio__viti" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      </div>
    </div>`
    const radio = el.querySelector('.lab-radio')
    const canvas = el.querySelector('canvas')
    const bottone = el.querySelector('[data-play]')
    const scritta = bottone.querySelector('[data-etichetta]')
    const volume = el.querySelector('[data-volume]')
    const manopola = el.querySelector('[data-manopola]')
    const led = el.querySelector('.lab-radio__marca .st-spia')
    const lumaca = el.querySelector('.lab-radio__lumaca')
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    let ac = null, master = null, analizzatore = null, timer = 0, raf = 0, playing = false, vivo = true, visibile = true
    let passo = 0, prossimo = 0, seed = -1, bpm = 88, radice = 220, scala = MODI[0], timbro = 'triangle'
    let corrente = api.adesso()
    let volumeV = 55
    let coda = 0, ultimoDisegno = 0, bassiPrima = -1, dati = null, tSospendi = 0
    const picchi = new Float32Array(40)
    try { volumeV = Number(localStorage.getItem('pzkko-lab-radio') ?? 55) } catch {}
    if (!Number.isFinite(volumeV)) volumeV = 55
    volumeV = limita(volumeV, 0, 100)
    volume.value = volumeV
    radio.style.setProperty('--vol', String(volumeV / 100))

    // le due pose che servono si scaldano subito, così il cambio non fa un lampo vuoto
    for (const s of ['balla', 'dorme']) { const i = new Image(); i.src = `${CARTELLA}/${s}.webp` }

    // il timbro in testa alla scheda dice i battiti quando suona, e che è spenta quando non suona
    const timbra = () => {
      if (!supportato) api.stato(stato, t(lang, 'no'), 'no')
      else if (playing) api.stato(stato, `${bpm} ${t(lang, 'bpm')}`, 'ok')
      else api.stato(stato, t(lang, 'spenta'), '')
    }

    // la chiocciola sul manico e la spia: accese con la radio
    function veste() {
      const s = playing ? 'balla' : 'dorme'
      if (lumaca && lumaca.dataset.scena !== s) { lumaca.dataset.scena = s; lumaca.src = `${CARTELLA}/${s}.webp` }
      if (led) led.dataset.tono = playing ? 'verde' : 'spento'
    }

    function creaRumore() {
      const n = Math.floor(ac.sampleRate * 0.05)
      const b = ac.createBuffer(1, n, ac.sampleRate)
      const d = b.getChannelData(0)
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
      return b
    }
    let rumore = null

    // il seme e i suoi dati: tempo, tonica, scala, timbro; poi il display, la sintonia e l'etichetta della cassetta
    function imposta(x) {
      const chiave = x.track ? `${x.track.titolo}|${x.track.artista}` : `${x.status}|${x.luogo || ''}`
      const nuovo = semi(chiave)
      if (nuovo !== seed) {
        seed = nuovo
        bpm = 74 + (seed % 35)
        radice = 196 + (seed % 5) * 12
        scala = MODI[seed % MODI.length]
        timbro = TIPI[(seed >>> 3) % TIPI.length]
      }
      radio.style.setProperty('--battito', `${(60 / bpm).toFixed(3)}s`)
      radio.style.setProperty('--ago', posBpm(bpm).toFixed(4))
      el.querySelector('[data-bpm]').textContent = String(bpm)
      el.querySelector('[data-suono]').textContent = t(lang, 'suono')(t(lang, 'onde')[timbro], t(lang, 'scale')[MODI.indexOf(scala)], radice)
      // quanto nastro c'è sulle due bobine: cambia col seme, così ogni brano ha la sua cassetta
      const q = (seed % 1000) / 1000
      el.querySelector('[data-pacco="sx"]')?.setAttribute('r', (9 + q * 9).toFixed(1))
      el.querySelector('[data-pacco="dx"]')?.setAttribute('r', (18 - q * 9).toFixed(1))
      const fonte = x.track ? x.track.titolo : nomeStato(x.status, lang)
      const etichetta = el.querySelector('[data-cassetta]')
      etichetta.textContent = fonte
      etichetta.title = x.track?.artista ? `${x.track.titolo}, ${x.track.artista}` : fonte
      impostaMedia(x)
      timbra()
    }

    function impostaMedia(x) {
      if (!('mediaSession' in navigator) || !('MediaMetadata' in window)) return
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: x.track ? x.track.titolo : nomeStato(x.status, lang),
          artist: 'Radio pzk',
          album: 'pzkko.it',
          artwork: [{ src: new URL('/apple-touch-icon.png', location.href).href, sizes: '180x180', type: 'image/png' }],
        })
      } catch {}
    }

    function nota(n, quando, durata, guadagno, tipo = timbro) {
      const o = ac.createOscillator(), g = ac.createGain()
      o.type = tipo
      o.frequency.value = n
      g.gain.setValueAtTime(0.0001, quando)
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, guadagno), quando + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, quando + durata)
      o.connect(g).connect(master)
      o.start(quando)
      o.stop(quando + durata + 0.02)
    }
    function battito(quando, guadagno = 0.016) {
      if (!rumore) return
      const s = ac.createBufferSource(), g = ac.createGain(), hp = ac.createBiquadFilter()
      s.buffer = rumore; hp.type = 'highpass'; hp.frequency.value = 5000
      g.gain.setValueAtTime(guadagno, quando)
      g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.035)
      s.connect(hp).connect(g).connect(master)
      s.start(quando); s.stop(quando + 0.05)
    }
    const hash = (n) => {
      let x = (seed ^ Math.imul(n + 1, 2654435761)) >>> 0
      x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15
      return (x >>> 0) / 4294967296
    }
    function programma(p, quando) {
      const h = hash(p)
      if (p % 8 === 0) nota(radice / 2, quando, 0.55, 0.055, 'sine')
      if (p % 2 === 0 && h > 0.22) {
        const giro = (p >> 3) % 2
        const idx = (p + Math.floor(h * scala.length)) % scala.length
        const n = radice * 2 ** ((scala[idx] + giro * 12) / 12)
        nota(n, quando, 0.16 + h * 0.12, 0.035, timbro)
      }
      if (p % 4 === 2) battito(quando)
      if (p % 16 === 15 && h > 0.6) nota(radice * 2, quando, 0.3, 0.025, 'sine')
    }
    function tick() {
      if (!playing || !ac) return
      if (prossimo < ac.currentTime) prossimo = ac.currentTime + 0.05
      // a scheda nascosta il browser rallenta i timer a 1 s: si programma più avanti, così la radio non singhiozza
      const avanti = document.hidden ? 1.6 : 0.16
      while (prossimo < ac.currentTime + avanti) {
        programma(passo, prossimo)
        passo++
        prossimo += 60 / bpm / 2
      }
    }

    // le barre del display: colonne di segmenti, quelli spenti si vedono appena (come sul vetro vero), picco che cade
    function disegna() {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 70
      const c = telaPronta(canvas, w, h)
      c.clearRect(0, 0, w, h)
      const n = limita(Math.floor(w / 9), 12, 40)
      const pX = w / n, lx = Math.max(2, pX * 0.7)
      const righe = limita(Math.floor(h / 5), 8, 20)
      const pY = h / righe, ly = Math.max(1.5, pY * 0.62)
      const suona = !!(analizzatore && (playing || performance.now() < coda))
      if (suona) { if (!dati) dati = new Uint8Array(analizzatore.frequencyBinCount); analizzatore.getByteFrequencyData(dati) }
      let bassi = 0
      if (suona) bassi = ((dati[1] + dati[2] + dati[3] + dati[4]) / 4) / 255
      for (let i = 0; i < n; i++) {
        let v = 0
        if (suona) {
          // colonne in scala logaritmica: più spazio ai bassi e ai medi, dove sta la musica
          const a = 1 + Math.floor(95 * (i / n) ** 1.8), b = Math.max(a + 1, 1 + Math.floor(95 * ((i + 1) / n) ** 1.8))
          for (let k = a; k < b && k < dati.length; k++) v = Math.max(v, dati[k])
          v = Math.min(1, (v / 255) ** 1.3 * 1.18)
        }
        const livello = Math.round(v * righe)
        picchi[i] = suona ? Math.max(livello, picchi[i] - 0.22) : 0
        const x = i * pX + (pX - lx) / 2
        for (let r = 0; r < righe; r++) {
          const y = h - (r + 1) * pY + (pY - ly) / 2
          c.fillStyle = r < livello ? (r >= righe * 0.8 ? VFD.alto : VFD.acceso) : VFD.spento
          c.fillRect(x, y, lx, ly)
        }
        const p = Math.floor(picchi[i])
        if (suona && p > livello && p < righe) { c.fillStyle = VFD.picco; c.fillRect(x, h - (p + 1) * pY + (pY - ly) / 2, lx, ly) }
      }
      // gli altoparlanti pompano coi bassi veri (non con un'animazione finta)
      const bq = api.reduced() ? 0 : Math.round(bassi * 40) / 40
      if (bq !== bassiPrima) { bassiPrima = bq; radio.style.setProperty('--bassi', String(bq)) }
    }
    function ciclo(ora) {
      raf = 0
      if (!vivo || !visibile) return
      const lento = api.reduced()
      if (!lento || ora - ultimoDisegno > 240) { ultimoDisegno = ora; disegna() }
      if (playing || performance.now() < coda) raf = requestAnimationFrame(ciclo)
      else disegna()
    }
    function avvia() { if (!raf && vivo && visibile) raf = requestAnimationFrame(ciclo) }
    function cancellaRaf() { cancelAnimationFrame(raf); raf = 0 }

    function accendi() {
      if (!supportato) return
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext
        ac = new C()
        master = ac.createGain()
        analizzatore = ac.createAnalyser()
        analizzatore.fftSize = 256
        analizzatore.smoothingTimeConstant = 0.72
        master.connect(analizzatore)
        analizzatore.connect(ac.destination)
        master.gain.value = (volumeV / 100) ** 2 * 0.55
        rumore = creaRumore()
      }
      clearTimeout(tSospendi)
      ac.resume?.()
      master.gain.cancelScheduledValues(ac.currentTime)
      master.gain.setTargetAtTime(Math.max(0.0001, (volumeV / 100) ** 2 * 0.55), ac.currentTime, 0.02)
      playing = true
      passo = 0
      prossimo = ac.currentTime + 0.08
      clearInterval(timer)
      timer = setInterval(tick, 25)
      radio.dataset.on = '1'
      scritta.textContent = t(lang, 'spegni')
      bottone.setAttribute('aria-pressed', 'true')
      veste()
      timbra()
      impostaMedia(corrente)
      cancellaRaf(); avvia()
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'playing'
          navigator.mediaSession.setActionHandler('pause', spegni)
          navigator.mediaSession.setActionHandler('play', accendi)
        } catch {}
      }
    }
    function spegni() {
      playing = false
      clearInterval(timer)
      if (ac) {
        master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.03)
        // le barre cadono ancora un attimo, poi l'audio si sospende (il pc resta leggero)
        coda = performance.now() + 650
        clearTimeout(tSospendi)
        tSospendi = setTimeout(() => { if (!playing) { try { ac?.suspend?.() } catch {} } }, 900)
      }
      radio.dataset.on = '0'
      scritta.textContent = t(lang, 'accendi')
      bottone.setAttribute('aria-pressed', 'false')
      veste()
      timbra()
      if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = 'paused' } catch {} }
      avvia()
    }

    // ── i rumori dell'oggetto: il tasto a pianoforte, gli scatti della manopola, il fruscio della sintonia e il relè
    // che stacca. Tutto sintetizzato, solo dopo un gesto, piano. Contesto suo e pigro (la radio ha il suo, che si
    // sospende da spenta): dopo 4 s di silenzio si sospende, e si chiude con la scheda.
    let fx = null, fxOut = null, fxRumore = null, tFxDorme = 0, tacca = Math.floor(volumeV / 5)
    function fxCtx() {
      if (!supportato || !vivo) return null
      try {
        if (!fx) {
          const C = window.AudioContext || window.webkitAudioContext
          fx = new C()
          fxOut = fx.createGain()
          fxOut.connect(fx.destination)
          const n = Math.floor(fx.sampleRate * 1.2)
          fxRumore = fx.createBuffer(1, n, fx.sampleRate)
          const d = fxRumore.getChannelData(0)
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
        }
        if (fx.state === 'suspended') fx.resume?.()
      } catch { return null }
      // segue il volume, ma non sparisce del tutto né sale oltre una soglia educata
      fxOut.gain.value = 0.32 * (0.3 + 0.7 * volumeV / 100)
      clearTimeout(tFxDorme)
      tFxDorme = setTimeout(() => { try { fx?.suspend?.() } catch {} }, 4000)
      return fx
    }
    function fruscio(c, quando, durata, freq, q, g, tipo = 'bandpass', freqFine = 0) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain()
      s.buffer = fxRumore
      f.type = tipo; f.frequency.setValueAtTime(freq, quando); f.Q.value = q
      if (freqFine) f.frequency.exponentialRampToValueAtTime(freqFine, quando + durata)
      v.gain.setValueAtTime(0.0001, quando)
      v.gain.exponentialRampToValueAtTime(g, quando + Math.min(0.004, durata / 4))
      v.gain.exponentialRampToValueAtTime(0.0001, quando + durata)
      s.connect(f).connect(v).connect(fxOut)
      s.start(quando, Math.random() * 0.5); s.stop(quando + durata + 0.02)
      return f
    }
    function tono(c, quando, f0, f1, durata, g, tipo = 'sine') {
      const o = c.createOscillator(), v = c.createGain()
      o.type = tipo
      o.frequency.setValueAtTime(f0, quando)
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, quando + durata)
      v.gain.setValueAtTime(0.0001, quando)
      v.gain.exponentialRampToValueAtTime(g, quando + 0.004)
      v.gain.exponentialRampToValueAtTime(0.0001, quando + durata)
      o.connect(v).connect(fxOut)
      o.start(quando); o.stop(quando + durata + 0.02)
      return o
    }
    const SFX = {
      // il tasto a pianoforte: lo scatto della levetta, il colpo sul fondo, la molla che lo rimanda su
      tasto(aggancia = true) {
        const c = fxCtx(); if (!c) return
        const t0 = c.currentTime + 0.005
        fruscio(c, t0, 0.014, 4200, 1.4, 0.5)
        tono(c, t0 + 0.003, 190, 62, 0.08, 0.32, 'triangle')
        fruscio(c, t0 + 0.006, 0.05, 900, 3, 0.12, 'bandpass', 500)
        if (!aggancia) fruscio(c, t0 + 0.085, 0.02, 2600, 2, 0.18)
      },
      // lo scatto della manopola: un dentino di metallo
      scatto(forte = 1) {
        const c = fxCtx(); if (!c) return
        const t0 = c.currentTime + 0.002
        fruscio(c, t0, 0.009, 5600, 4, 0.22 * forte)
        tono(c, t0, 2900, 2100, 0.014, 0.035 * forte, 'square')
      },
      // la sintonia: il fruscio che passa tra le stazioni, il fischio che scende a zero, la portante che aggancia
      sintonia() {
        const c = fxCtx(); if (!c) return
        const t0 = c.currentTime + 0.01, d = api.reduced() ? 0.35 : 0.85
        fruscio(c, t0, d, 380, 1.1, 0.2, 'bandpass', 2400)
        const o = tono(c, t0 + 0.05, 2400, 90, d * 0.85, 0.028)
        const lfo = c.createOscillator(), lg = c.createGain()
        lfo.frequency.value = 7; lg.gain.value = 40
        lfo.connect(lg).connect(o.frequency); lfo.start(t0); lfo.stop(t0 + d)
        tono(c, t0 + d - 0.04, 1760, 1760, 0.06, 0.03, 'square')
        tono(c, t0 + d + 0.03, 2637, 2637, 0.08, 0.025, 'square')
      },
      // spento: il relè che stacca e l'altoparlante che si scarica
      spento() {
        const c = fxCtx(); if (!c) return
        const t0 = c.currentTime + 0.12
        fruscio(c, t0, 0.012, 3000, 2, 0.3)
        tono(c, t0 + 0.005, 120, 38, 0.18, 0.22)
        fruscio(c, t0 + 0.01, 0.25, 1800, 0.8, 0.05, 'lowpass', 120)
      },
    }

    const suPlay = () => {
      SFX.tasto(!playing)
      if (playing) { spegni(); SFX.spento() } else { accendi(); setTimeout(() => { if (playing) SFX.sintonia() }, 60) }
    }

    function impostaVolume(v) {
      volumeV = limita(Math.round(v), 0, 100)
      radio.style.setProperty('--vol', String(volumeV / 100))
      try { localStorage.setItem('pzkko-lab-radio', String(volumeV)) } catch {}
      // uno scatto ogni 5 tacche, come una manopola a dentini
      const tq = Math.floor(volumeV / 5)
      if (tq !== tacca) { tacca = tq; SFX.scatto(0.8) }
      if (ac && master) master.gain.setTargetAtTime(Math.max(0.0001, (volumeV / 100) ** 2 * 0.55), ac.currentTime, 0.02)
    }
    const suVolume = () => impostaVolume(Number(volume.value))
    // la manopola si gira trascinando (su/destra alza); la tastiera passa dal cursore, che è il controllo vero
    let presa = null
    const giu = (e) => { e.preventDefault(); try { manopola.setPointerCapture(e.pointerId) } catch {} presa = { x: e.clientX, y: e.clientY, v: volumeV } }
    const muovi = (e) => {
      if (!presa) return
      const v = limita(presa.v + ((presa.y - e.clientY) + (e.clientX - presa.x)) * 0.6, 0, 100)
      volume.value = String(Math.round(v))
      impostaVolume(v)
    }
    const su = () => { presa = null }

    bottone.addEventListener('click', suPlay)
    volume.addEventListener('input', suVolume)
    manopola.addEventListener('pointerdown', giu)
    manopola.addEventListener('pointermove', muovi)
    manopola.addEventListener('pointerup', su)
    manopola.addEventListener('pointercancel', su)

    const togli = api.onAdesso((x) => { corrente = x; imposta(x) })
    // fuori dallo schermo (o a scheda nascosta) si ferma tutto quello che si vede; l'audio, se acceso, continua
    const fineVis = api.quandoVisibile(radio, (v) => {
      visibile = v
      radio.dataset.vis = v ? '1' : '0'
      if (v) { if (!raf) { disegna(); if (playing) avvia() } } else cancellaRaf()
    })
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!raf && visibile) disegna() }) : null
    ro?.observe(canvas)
    imposta(corrente)
    veste()
    disegna()
    return () => {
      vivo = false
      togli(); clearInterval(timer); cancellaRaf(); fineVis?.(); ro?.disconnect()
      clearTimeout(tSospendi); clearTimeout(tFxDorme)
      bottone.removeEventListener('click', suPlay)
      volume.removeEventListener('input', suVolume)
      manopola.removeEventListener('pointerdown', giu)
      manopola.removeEventListener('pointermove', muovi)
      manopola.removeEventListener('pointerup', su)
      manopola.removeEventListener('pointercancel', su)
      if ('mediaSession' in navigator) {
        try { navigator.mediaSession.setActionHandler('play', null); navigator.mediaSession.setActionHandler('pause', null) } catch {}
      }
      try { ac?.close() } catch {}
      try { fx?.close() } catch {}
      fx = null; fxOut = null; fxRumore = null
      ac = null; master = null; analizzatore = null
    }
  },
}

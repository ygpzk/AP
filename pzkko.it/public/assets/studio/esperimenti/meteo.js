// 09 Meteo vivo. Il meteo vero di Mantova dalla funzione /api/meteo/ (Open-Meteo,
// in cache dieci minuti sul server): temperatura, vento, pioggia delle ultime ore
// e un disegno che cambia con il codice WMO.
//
// Rifatta il 2.12.2026 nello stile del muro. La finestra di casa sul lago di Mezzo
// resta la scena (Mantova controluce, cielo, pioggia, neve, nebbia, lampi), ma il
// resto è una sola cosa vera: il vetro con la chiocciola socchiusa sul davanzale e
// il foglio d'osservazione attaccato sotto, coi numeri di adesso. Niente giornale,
// niente etichette Dymo, niente battute: sul foglio vanno solo i dati.
//
// La chiocciola è quella del regime standard (comuni.js): la stessa mascotte del
// lumacotchi, qui stampata su un cartoncino e appoggiata al marmo. Cambia posa col
// tempo (dorme di notte, si chiude nel guscio col temporale) ma non ha una faccia
// disegnata a mano nel modulo.
//
// Le materie sono le solite (Replicate, gpt-image-2, webp in vignette/meteo/):
// il legno del telaio, il marmo del davanzale, la pietra e i mattoni della città
// e le onde del lago, in «overlay», così prendono il colore che il tempo dà alla
// sagoma e all'acqua.
//
// Con «ascolta fuori» il tempo si sente: suoni sintetizzati con Web Audio, solo
// dopo il clic, fermi quando la scheda non si vede.
import { esc, data } from '../utils.js'
import { mascotte, CARTELLA } from '../comuni.js'

const T = {
  it: {
    vento: 'vento',
    pioggia: 'pioggia 12 h',
    visibilita: 'visibilità',
    nonRisponde: 'il meteo non risponde',
    pronta: 'Open-Meteo',
    attesa: 'in attesa',
    adesso: 'adesso',
    gradi: '°C',
    kmh: 'km/h',
    mm: 'mm',
    m: 'm',
    km: 'km',
    rilevato: 'rilevato alle',
    osservazione: 'osservazione meteorologica',
    luogo: 'Mantova',
    aggiorna: 'aggiorna',
    aggiorno: 'aggiorno…',
    ascolta: 'ascolta fuori',
    zitto: 'spegni',
    segnale: 'segnale assente',
    figura: (cielo, gradi) => `La finestra di casa su Mantova: ${cielo}, ${gradi}.`,
    figuraGiu: 'La finestra di casa su Mantova: il meteo non risponde.',
    figuraAttesa: 'La finestra di casa su Mantova: in attesa del meteo.',
  },
  en: {
    vento: 'wind',
    pioggia: 'rain 12 h',
    visibilita: 'visibility',
    nonRisponde: 'the weather is not answering',
    pronta: 'Open-Meteo',
    attesa: 'waiting',
    adesso: 'now',
    gradi: '°C',
    kmh: 'km/h',
    mm: 'mm',
    m: 'm',
    km: 'km',
    rilevato: 'observed at',
    osservazione: 'weather observation',
    luogo: 'Mantova',
    aggiorna: 'refresh',
    aggiorno: 'refreshing…',
    ascolta: 'listen outside',
    zitto: 'turn off',
    segnale: 'no signal',
    figura: (cielo, gradi) => `The window at home over Mantova: ${cielo}, ${gradi}.`,
    figuraGiu: 'The window at home over Mantova: the weather is not answering.',
    figuraAttesa: 'The window at home over Mantova: waiting for the weather.',
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]

// le posizioni della mascotte: di notte dorme, col temporale e la neve si chiude
// nel guscio, con la pioggia balla (è una chiocciola), negli altri giorni striscia.
const posa = (f, notte) => (notte ? 'dorme' : f === 'giu' ? 'dorme' : f === 'temporale' || f === 'neve' ? 'guscio' : f === 'pioggia' ? 'balla' : 'striscia')


const CODICI = {
  0: ['sereno', 'clear'], 1: ['quasi sereno', 'mostly clear'], 2: ['poco nuvoloso', 'partly cloudy'], 3: ['nuvoloso', 'cloudy'],
  45: ['nebbia', 'fog'], 48: ['nebbia ghiacciata', 'freezing fog'],
  51: ['pioviggine', 'drizzle'], 53: ['pioviggine', 'drizzle'], 55: ['pioviggine forte', 'heavy drizzle'],
  56: ['pioviggine ghiacciata', 'freezing drizzle'], 57: ['pioviggine ghiacciata', 'freezing drizzle'],
  61: ['pioggia', 'rain'], 63: ['pioggia', 'rain'], 65: ['pioggia forte', 'heavy rain'],
  66: ['pioggia ghiacciata', 'freezing rain'], 67: ['pioggia ghiacciata', 'freezing rain'],
  71: ['neve', 'snow'], 73: ['neve', 'snow'], 75: ['neve forte', 'heavy snow'], 77: ['granelli di neve', 'snow grains'],
  80: ['rovesci', 'showers'], 81: ['rovesci', 'showers'], 82: ['rovesci forti', 'heavy showers'],
  85: ['rovesci di neve', 'snow showers'], 86: ['rovesci di neve', 'snow showers'],
  95: ['temporale', 'thunderstorm'], 96: ['temporale con grandine', 'thunderstorm with hail'], 99: ['temporale con grandine', 'thunderstorm with hail'],
}
const famiglia = (c) => (c === 0 || c === 1 ? 'sereno' : c === 2 ? 'poco' : c === 3 ? 'nuvoloso' : [45, 48].includes(c) ? 'nebbia' : [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(c) ? 'pioggia' : [71, 73, 75, 77, 85, 86].includes(c) ? 'neve' : [95, 96, 99].includes(c) ? 'temporale' : 'nuvoloso')
const etichetta = (c, lang) => (CODICI[c] ? CODICI[c][lang === 'it' ? 0 : 1] : '—')

// ── i disegni ─────────────────────────────────────────────────────────────────────────────────────────────────────
const f1 = (n) => Math.round(n * 10) / 10
// un generatore pseudo-casuale fisso: la scena è sempre la stessa a ogni montaggio (niente salti tra un rendering e l'altro)
const semi = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }

// il cielo: gradiente, sole con l'alone, luna con i crateri, stelle
function cielo() {
  const r = semi(11)
  const stelle = Array.from({ length: 46 }, (_, i) => {
    const x = f1(r() * 400), y = f1(r() * 120), s = f1(0.35 + r() * (i % 7 ? 0.6 : 1.2))
    return `<circle cx="${x}" cy="${y}" r="${s}" style="--d:${f1(r() * 5)}s"/>`
  }).join('')
  return `<svg class="lab-meteo__cielo" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="mt-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="lab-meteo__c1"/><stop offset=".62" class="lab-meteo__c2"/><stop offset=".72" class="lab-meteo__c3"/></linearGradient>
      <radialGradient id="mt-alone" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".18" stop-color="#fff3c4" stop-opacity=".55"/><stop offset=".45" stop-color="#ffe6a0" stop-opacity=".16"/><stop offset="1" stop-color="#ffe6a0" stop-opacity="0"/></radialGradient>
      <radialGradient id="mt-luna" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fbf7ea"/><stop offset=".7" stop-color="#e4dfcf"/><stop offset="1" stop-color="#c9c3b1"/></radialGradient>
      <radialGradient id="mt-alone-luna" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".4"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="400" height="250" fill="url(#mt-cielo)"/>
    <g class="lab-meteo__stelle" fill="#fff">${stelle}</g>
    <g class="lab-meteo__sole"><circle cx="300" cy="62" r="70" fill="url(#mt-alone)"/><circle cx="300" cy="62" r="13" fill="#fffdf2"/></g>
    <g class="lab-meteo__luna"><circle cx="304" cy="54" r="46" fill="url(#mt-alone-luna)"/><circle cx="304" cy="54" r="12.5" fill="url(#mt-luna)"/>
      <g fill="#b9b29e" opacity=".55"><circle cx="300" cy="50" r="2.6"/><circle cx="309" cy="58" r="1.8"/><circle cx="302.5" cy="60" r="1.2"/><circle cx="310" cy="48" r="1"/><ellipse cx="297" cy="56" rx="1.6" ry="1.1"/></g></g>
  </svg>`
}

// le nuvole: macchie sfocate, spostate da un rumore frattale (feTurbulence + feDisplacementMap), in tre strati
// (ombra sotto, corpo, luce sopra): da lontano sembrano cumuli veri. Si disegnano una volta e scorrono in un div.
function nubi() {
  const r = semi(7)
  const sbuffo = (cx, cy, w, h, n) => Array.from({ length: n }, () => {
    const x = f1(cx + (r() - 0.5) * w), y = f1(cy + (r() - 0.5) * h * 0.5), rx = f1(w * (0.16 + r() * 0.16)), ry = f1(h * (0.32 + r() * 0.22))
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`
  }).join('')
  const cumulo = (cx, cy, w, h, n) => `<g filter="url(#mt-nf2)" class="lab-meteo__n-ombra" transform="translate(4 9)">${sbuffo(cx, cy, w, h, n)}</g>
    <g filter="url(#mt-nf)" class="lab-meteo__n-corpo">${sbuffo(cx, cy, w, h, n)}</g>
    <g filter="url(#mt-nf3)" class="lab-meteo__n-luce" transform="translate(-6 -10)">${sbuffo(cx, cy - h * 0.12, w * 0.7, h * 0.6, Math.ceil(n * 0.6))}</g>`
  const coltre = Array.from({ length: 7 }, (_, i) => cumulo(40 + i * 95, 22 + (i % 2) * 18, 190, 80, 6)).join('')
  return `<svg viewBox="0 0 640 250" preserveAspectRatio="xMinYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <filter id="mt-nf" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".016" numOctaves="5" seed="3" result="n"/><feDisplacementMap in="b" in2="n" scale="62" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="mt-nf2" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="4" seed="9" result="n"/><feDisplacementMap in="b" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="mt-nf3" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="4" seed="5" result="n"/><feDisplacementMap in="b" in2="n" scale="40" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.4"/></filter>
    </defs>
    <g class="lab-meteo__poche">${cumulo(120, 70, 150, 54, 6)}${cumulo(430, 46, 120, 40, 5)}${cumulo(600, 84, 110, 34, 4)}</g>
    <g class="lab-meteo__coltre">${coltre}</g>
  </svg>`
}

// Mantova vista dal lago di Mezzo: il castello di San Giorgio, la torre della Gabbia, la cupola di Sant'Andrea col
// campanile, il palazzo Ducale; sotto il lago col riflesso, davanti le canne (girate col vento: data-verso).
function citta() {
  const r = semi(23)
  // la sagoma, da sinistra a destra (orizzonte a y=172)
  const merli = (x0, x1, y, w = 4) => { let d = ''; for (let x = x0; x < x1 - 1; x += w * 2) d += `h${w}v-3h${w}v3`; return `M${x0} ${y}${d}` }
  const sagoma = [
    'M-2 172V160h14v-4h10v6h12v-9h8v9h10',
    // il castello: quattro torri merlate e la cortina
    'V146h4v-12h16v12h3', `V146`, 'h42V134h16v12h2', 'V160h10v-6h12v6h8',
    // il duomo e la torre della Gabbia (con la gabbia)
    'V150h6v-14h8v14h12V156h6V102h3l1-4 1 4h3v54h4V146h14v10h6',
    // Sant'Andrea: tamburo, cupola, lanterna, croce; il campanile gotico
    'V140h6v-10h3v-4c0-16 12-26 22-28v-6h-2v-3h2v-5h2v5h2v3h-2v6c10 2 22 12 22 28v4h3v10h4V152h6v-46l5-10 5 10v46h6',
    // palazzo Ducale: la facciata lunga merlata e la torre
    'V148h8V128h10v20h46v-4h4v4h20v12h10v-6h16v6V172z',
  ].join('')
  const luccichii = Array.from({ length: 18 }, () => {
    const x = f1(r() * 380), y = f1(178 + r() * 66), l = f1(4 + r() * 16 * ((y - 170) / 70))
    return `<line x1="${x}" y1="${y}" x2="${f1(x + l)}" y2="${y}" style="--d:${f1(r() * 4)}s"/>`
  }).join('')
  // i tetti lontani (più chiari: c'è aria in mezzo) e la riva alberata davanti alle mura
  let tetti = 'M-2 172V164', xt = -2
  while (xt < 402) {
    const w = 5 + r() * 12, h = 158 - r() * 9
    tetti += `H${f1(xt)}V${f1(h)}${r() < 0.35 ? `l${f1(w / 2)} -3 ${f1(w / 2)} 3` : `h${f1(w)}`}`
    xt += w
  }
  tetti += 'V172z'
  const alberi = Array.from({ length: 46 }, () => `<ellipse cx="${f1(r() * 404 - 2)}" cy="${f1(169 + r() * 3)}" rx="${f1(5 + r() * 9)}" ry="${f1(2.5 + r() * 4)}"/>`).join('')
  const costoloni = [-2, -1, 0, 1, 2].map((k) => `<path d="M${260 + k * 3} 99Q${260 + k * 9} 106 ${260 + k * 10.5} 126"/>`).join('')
  const finestre = Array.from({ length: 34 }, () => {
    const x = f1(4 + r() * 392), y = f1(150 + r() * 18)
    return `<rect x="${x}" y="${y}" width="1.6" height="2.2"/>`
  }).join('')
  const merlature = [merli(56, 72, 134, 2.7), merli(117, 133, 134, 2.7), merli(75, 117, 146, 3), merli(331, 377, 148, 3)].join('')
  const canne = Array.from({ length: 26 }, (_, i) => {
    const x = f1(i * 4.6 + r() * 3), h = 26 + r() * 46, c = f1(x + 8 + r() * 10)
    return `<path d="M${x} 84Q${f1(x + 2)} ${f1(84 - h * 0.5)} ${c} ${f1(84 - h)}" style="--d:${f1(r() * 2)}s"/>${i % 3 ? '' : `<ellipse cx="${c}" cy="${f1(84 - h + 5)}" rx="1.5" ry="5" transform="rotate(${f1(18 + r() * 10)} ${c} ${f1(84 - h + 5)})"/>`}`
  }).join('')
  return `<svg class="lab-meteo__citta" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="mt-lago" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="lab-meteo__l1"/><stop offset="1" class="lab-meteo__l2"/></linearGradient>
      <linearGradient id="mt-foschia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="lab-meteo__c3" stop-opacity="0"/><stop offset="1" class="lab-meteo__c3"/></linearGradient>
      <path id="mt-sagoma" d="${sagoma}${merlature}"/>
      <filter id="mt-acqua" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .16" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
      <clipPath id="mt-dentro"><use href="#mt-sagoma"/></clipPath>
      <linearGradient id="mt-luce" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>
      <filter id="mt-chioma" x="-5%" y="-40%" width="110%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".25" numOctaves="2" seed="6" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
      <pattern id="mt-pietra-p" width="70" height="70" patternUnits="userSpaceOnUse"><image href="/assets/studio/vignette/meteo/pietra.webp" width="70" height="70" preserveAspectRatio="none"/></pattern>
      <clipPath id="mt-sotto"><rect y="172" width="400" height="80"/></clipPath>
    </defs>
    <g class="lab-meteo__sagome">
      <path d="${tetti}" class="lab-meteo__lontano"/>
      <use href="#mt-sagoma" class="lab-meteo__sagoma"/>
      <rect width="400" height="172" fill="url(#mt-pietra-p)" clip-path="url(#mt-dentro)" class="lab-meteo__pietra"/>
      <g clip-path="url(#mt-dentro)"><rect width="400" height="172" fill="url(#mt-luce)"/><g class="lab-meteo__costoloni">${costoloni}</g></g>
      <g class="lab-meteo__alberi" filter="url(#mt-chioma)">${alberi}</g>
      <g class="lab-meteo__luci">${finestre}</g>
      <rect y="120" width="400" height="53" fill="url(#mt-foschia)" class="lab-meteo__velo"/>
    </g>
    <rect y="172" width="400" height="80" fill="url(#mt-lago)"/>
    <image class="lab-meteo__onde" href="/assets/studio/vignette/meteo/acqua.webp" y="172" width="400" height="80" preserveAspectRatio="none"/>
    <g clip-path="url(#mt-sotto)" filter="url(#mt-acqua)" class="lab-meteo__riflesso-citta"><use href="#mt-sagoma" transform="translate(0 344) scale(1 -1)" class="lab-meteo__sagoma"/><g class="lab-meteo__luci" transform="translate(0 344) scale(1 -1)">${finestre}</g></g>
    <g class="lab-meteo__luccichii" stroke-linecap="round">${luccichii}</g>
    <g class="lab-meteo__cerchi" fill="none">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${f1(20 + r() * 360)}" cy="${f1(186 + r() * 56)}" rx="7" ry="1.6" style="--d:${f1((i * 0.37) % 1.8)}s"/>`).join('')}</g>
    <path class="lab-meteo__saetta" d="M214 -2l-7 30 6 2-12 34 5 1-9 29 3 1-6 22 4-23-4-1 9-28-5-1 11-33-6-2z"/>
    <svg x="-6" y="168" width="128" height="86" viewBox="0 0 120 86" class="lab-meteo__canne"><g data-verso><g class="lab-meteo__steli">${canne}</g></g></svg>
  </svg>`
}

// il termometro da finestra a ventosa (quadrante -10…40 °C, la lancetta segue --t)
function quadrante() {
  const tacche = Array.from({ length: 26 }, (_, i) => {
    const a = (-135 + i * (270 / 25)) * (Math.PI / 180), lunga = i % 5 === 0
    return `<line x1="${f1(30 + Math.sin(a) * 23)}" y1="${f1(30 - Math.cos(a) * 23)}" x2="${f1(30 + Math.sin(a) * (lunga ? 18.5 : 20.5))}" y2="${f1(30 - Math.cos(a) * (lunga ? 18.5 : 20.5))}" stroke-width="${lunga ? 1.1 : 0.6}"/>`
  }).join('')
  const numeri = [-10, 0, 10, 20, 30, 40].map((g, i) => {
    const a = (-135 + i * 54) * (Math.PI / 180)
    return `<text x="${f1(30 + Math.sin(a) * 13.6)}" y="${f1(30 - Math.cos(a) * 13.6 + 1.9)}">${g}</text>`
  }).join('')
  return `<svg class="lab-meteo__quadrante" viewBox="0 0 60 60" aria-hidden="true" focusable="false">
    <defs><radialGradient id="mt-ghiera" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d9dde2"/><stop offset="1" stop-color="#8b939c"/></radialGradient>
      <radialGradient id="mt-vetrino" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle cx="30" cy="30" r="29" fill="url(#mt-ghiera)"/>
    <circle cx="30" cy="30" r="25.6" fill="#fbfaf4" stroke="#7d848c" stroke-width=".6"/>
    <path d="M10.5 41A22 22 0 0 1 14 15" fill="none" stroke="#3f7fcc" stroke-width="2.2" opacity=".55"/>
    <path d="M46 15A22 22 0 0 1 49.5 41" fill="none" stroke="#d6402b" stroke-width="2.2" opacity=".55"/>
    <g stroke="#1b1b1b">${tacche}</g>
    <g class="lab-meteo__q-numeri">${numeri}</g>
    <text x="30" y="44.6" class="lab-meteo__q-unita">°C</text>
    <g class="lab-meteo__ago"><path d="M30 33.5L29.2 30 30 9.5 30.8 30z" fill="#c8141f"/><path d="M30 30v5" stroke="#1b1b1b" stroke-width="1.6" stroke-linecap="round"/></g>
    <circle cx="30" cy="30" r="2.3" fill="#2b2b2b"/><circle cx="29.4" cy="29.4" r=".7" fill="#9aa"/>
    <circle cx="30" cy="30" r="25.6" fill="url(#mt-vetrino)"/>
  </svg>`
}

function creaSuono() {
  let ctx = null, uscita = null, rosa = null, bruno = null, acceso = false
  let nodi = [], timer = []
  const ora = () => ctx.currentTime
  const rumore = (tipo) => {
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, ult = 0
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1
      if (tipo === 'bruno') { ult = (ult + 0.02 * w) / 1.02; x[i] = ult * 3.5; continue }
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898
      x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926
    }
    return b
  }
  const tieni = (...n) => { nodi.push(...n); return n[0] }
  const fonte = (buf) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3); return tieni(s) }
  const filtro = (tipo, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return tieni(b) }
  const guad = (v) => { const g = ctx.createGain(); g.gain.value = v; return tieni(g) }
  const catena = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1] }
  const lfo = (f, quanto, dove) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = guad(quanto); o.connect(g).connect(dove); o.start(); tieni(o) }
  const ogni = (min, max, f) => { const giro = () => { if (!acceso) return; if (ctx.state === 'running') f(); timer.push(setTimeout(giro, min + Math.random() * (max - min))) }; timer.push(setTimeout(giro, Math.random() * min)) }
  // un evento breve che si spegne da solo (non resta in «nodi»)
  const colpo = (buf, tipo, f, q, v, dur, att = 0.002) => {
    const s = ctx.createBufferSource(); s.buffer = buf; const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q
    const g = ctx.createGain(); const t = ora(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(b).connect(g).connect(uscita); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05)
  }
  const fischio = (f0, f1v, dur, v, quando = 0, tipo = 'sine') => {
    const o = ctx.createOscillator(); o.type = tipo; const g = ctx.createGain(); const t = ora() + quando
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1v, t + dur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(uscita); o.start(t); o.stop(t + dur + 0.05)
  }
  const vento = (forza) => {
    const v = Math.max(0.15, Math.min(1, forza))
    const bp = filtro('bandpass', 380 + v * 300, 1.1), g = guad(0.18 + v * 0.5)
    catena(fonte(rosa), bp, g, uscita)
    lfo(0.07 + v * 0.12, 0.12 + v * 0.3, g.gain); lfo(0.05, 120 + v * 260, bp.frequency)
  }
  const tuono = () => {
    const t = ora(), s = ctx.createBufferSource(); s.buffer = bruno
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(110, t + 2.5)
    const g = ctx.createGain(), dur = 4 + Math.random() * 2.5
    // il brontolio: tanti piccoli rimbalzi dentro l'inviluppo
    const curva = new Float32Array(64)
    for (let i = 0; i < 64; i++) { const k = i / 63; curva[i] = (k < 0.04 ? k / 0.04 : Math.exp(-(k - 0.04) * 3.2)) * (0.55 + Math.random() * 0.45) * 1.3 }
    g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(curva, t + 0.01, dur)
    s.connect(lp).connect(g).connect(uscita); s.start(t, Math.random() * 3); s.stop(t + dur + 0.1)
    colpo(rosa, 'highpass', 1800, 0.5, 0.35, 0.35, 0.004) // lo schiocco vicino
  }
  function scena(f, d, notte) {
    if (!ctx) return
    ferma()
    const t = Number.isFinite(d?.temperatura) ? d.temperatura : 12, v = Number.isFinite(d?.vento) ? d.vento / 35 : 0.2
    if (f === 'pioggia' || f === 'temporale') {
      const forte = f === 'temporale' ? 1 : Math.min(1, 0.45 + (Number.isFinite(d?.pioggia12) ? d.pioggia12 / 15 : 0.2))
      catena(fonte(rosa), filtro('highpass', 900, 0.5), filtro('lowpass', 7000, 0.4), guad(0.55 * forte), uscita) // lo scroscio
      catena(fonte(rosa), filtro('lowpass', 520, 0.6), guad(0.5 * forte), uscita) // il corpo
      ogni(30, 160 / forte, () => colpo(rosa, 'bandpass', 2400 + Math.random() * 4200, 4, 0.05 + Math.random() * 0.12, 0.03)) // gocce sul vetro
      ogni(700, 2600, () => fischio(900 + Math.random() * 500, 420, 0.12, 0.035)) // la gronda
      vento(v * 0.8)
      if (f === 'temporale') ogni(6500, 11000, () => { tuono(); if (Math.random() < 0.4) timer.push(setTimeout(() => acceso && tuono(), 1600)) })
    } else if (f === 'neve') {
      catena(fonte(rosa), filtro('lowpass', 260, 0.5), guad(0.32), uscita) // ovattato
      vento(v * 0.5)
      ogni(2500, 6000, () => colpo(rosa, 'bandpass', 900, 2, 0.04, 0.5, 0.08)) // un ramo che si scarica
    } else if (f === 'nebbia') {
      catena(fonte(bruno), filtro('lowpass', 180, 0.7), guad(0.45), uscita)
      ogni(1800, 5200, () => fischio(1400 + Math.random() * 600, 700, 0.09, 0.05)) // gocciola dal tetto
    } else if (f === 'giu') {
      let tic = 0
      ogni(1000, 1001, () => colpo(rosa, 'bandpass', (tic++ % 2) ? 2100 : 1500, 9, 0.22, 0.05)) // la sveglia in casa
    } else if (f !== 'attesa') {
      vento(v)
      if (!notte && t > 2) ogni(1400, 5200, () => { // uccelli: due-quattro cinguettii veloci
        const n = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 1600
        for (let i = 0; i < n; i++) fischio(base, base * (1.25 + Math.random() * 0.4), 0.07 + Math.random() * 0.05, 0.045, i * 0.12)
      })
      else if (notte && t > 13) ogni(380, 900, () => { for (let i = 0; i < 3; i++) fischio(4300, 4250, 0.035, 0.03, i * 0.055, 'triangle') }) // grilli
      else if (notte) ogni(5500, 12000, () => { fischio(400, 360, 0.42, 0.07); fischio(390, 330, 0.7, 0.06, 0.6) }) // la civetta
    }
  }
  function ferma() {
    for (const id of timer) clearTimeout(id)
    timer = []
    for (const n of nodi) { try { n.stop?.() } catch {} try { n.disconnect() } catch {} }
    nodi = []
  }
  return {
    get acceso() { return acceso },
    async accendi(f, d, notte) {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return false
        ctx = new AC()
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4
        uscita = ctx.createGain(); uscita.gain.value = 0
        uscita.connect(comp).connect(ctx.destination)
        rosa = rumore('rosa'); bruno = rumore('bruno')
      }
      acceso = true
      await ctx.resume().catch(() => {})
      uscita.gain.cancelScheduledValues(ora()); uscita.gain.setValueAtTime(uscita.gain.value, ora()); uscita.gain.linearRampToValueAtTime(0.32, ora() + 0.8)
      scena(f, d, notte)
      return true
    },
    spegni() {
      acceso = false
      if (!ctx) return
      uscita.gain.cancelScheduledValues(ora()); uscita.gain.setValueAtTime(uscita.gain.value, ora()); uscita.gain.linearRampToValueAtTime(0, ora() + 0.3)
      const c = ctx
      setTimeout(() => { if (!acceso) { ferma(); c.suspend().catch(() => {}) } }, 360)
    },
    cambia(f, d, notte) { if (acceso) scena(f, d, notte) },
    pausa(si) { if (!ctx || !acceso) return; if (si) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}) },
    chiudi() { acceso = false; ferma(); ctx?.close().catch(() => {}); ctx = null },
  }
}

// le gocce sul vetro: ferme (lenti che rovesciano il paesaggio) e qualcuna che scivola giù con la scia
function gocce() {
  const r = semi(31)
  const ferme = Array.from({ length: 44 }, () => {
    const s = f1(2.4 + Math.pow(r(), 2.2) * 9)
    return `<i style="--x:${f1(r() * 97)}%;--y:${f1(r() * 94)}%;--s:${s}px"></i>`
  }).join('')
  const corrono = Array.from({ length: 6 }, (_, i) => `<b style="--x:${f1(6 + i * 16 + r() * 8)}%;--y:${f1(r() * 30)}%;--s:${f1(5 + r() * 3)}px;--d:${f1(4 + r() * 5)}s;--r:${f1(r() * 6)}s"></b>`).join('')
  return ferme + corrono
}

export default {
  id: 'meteo',
  titolo: { it: 'Meteo vivo', en: 'Live weather' },
  testo: {
    it: 'Il meteo vero di Mantova, dalla finestra di casa: temperatura, vento, pioggia delle ultime dodici ore e visibilità.',
    en: 'The real weather in Mantova, from the window at home: temperature, wind, rain over the last twelve hours and visibility.',
  },
  tecnologie: ['Fetch', '/api/meteo', 'Open-Meteo', 'Web Audio'],

  monta(el, api) {
    const lang = api.lang
    el.innerHTML = `<div class="lab-meteo" data-meteo="attesa" data-giorno="1" data-temp="" style="--t:0;--v:0;--p:0;--sfoca:0px">
      <figure class="lab-meteo__oggetto">
        <div class="lab-meteo__finestra">
          <div class="lab-meteo__vetri">
            <div class="lab-meteo__scena" role="img" aria-label="${esc(t(lang, 'figuraAttesa'))}" data-scena>
              <div class="lab-meteo__fuori">
                ${cielo()}
                <div class="lab-meteo__nubi">${nubi()}</div>
                ${citta()}
                <div class="lab-meteo__strato lab-meteo__pioggia" data-f="pioggia temporale"><i></i><i></i></div>
                <div class="lab-meteo__strato lab-meteo__neve" data-f="neve"><i></i><i></i></div>
                <div class="lab-meteo__strato lab-meteo__nebbia" data-f="nebbia"><i></i><i></i><i></i></div>
                <div class="lab-meteo__strato lab-meteo__lampo" data-f="temporale"></div>
              </div>
              <div class="lab-meteo__strato lab-meteo__appannato" aria-hidden="true"><svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid meet" focusable="false"><path d="M62 52v40M62 54c16-6 22 14 0 16M84 54h18l-18 18h18M112 40v32M128 52l-15 10 15 10" class="lab-meteo__dito"/></svg></div>
              <div class="lab-meteo__strato lab-meteo__brina" aria-hidden="true"></div>
              <div class="lab-meteo__strato lab-meteo__gocce" data-f="pioggia temporale" aria-hidden="true">${gocce()}</div>
              <div class="lab-meteo__strato lab-meteo__riflesso" aria-hidden="true"></div>
            </div>
            <div class="lab-meteo__telaio" aria-hidden="true"><i class="lab-meteo__montante"></i><i class="lab-meteo__traverso lab-meteo__traverso--s"></i><i class="lab-meteo__traverso lab-meteo__traverso--d"></i><b class="lab-meteo__maniglia"></b></div>
            ${quadrante()}
          </div>
          <div class="lab-meteo__davanzale" aria-hidden="true">
            <span class="lab-meteo__lumachina">${mascotte('striscia', lang, { classe: 'lab-meteo__lumaca' })}</span>
          </div>
        </div>
        <div class="lab-meteo__foglio">
          <i class="lab-meteo__nastro lab-meteo__nastro--s" aria-hidden="true"></i>
          <i class="lab-meteo__nastro lab-meteo__nastro--d" aria-hidden="true"></i>
          <article class="lab-meteo__scheda" data-scheda aria-live="polite">
            <header class="lab-meteo__scheda-testa">
              <span class="lab-meteo__scheda-occhiello">${esc(t(lang, 'osservazione'))}</span>
              <span class="lab-meteo__scheda-luogo">${esc(t(lang, 'luogo'))}</span>
              <span class="lab-meteo__scheda-data" data-data>${esc(data(Date.now(), lang))}</span>
            </header>
            <div class="lab-meteo__scheda-riga">
              <p class="lab-meteo__scheda-gradi"><b data-gradi>—</b><small>${esc(t(lang, 'gradi'))}</small></p>
              <p class="lab-meteo__scheda-cielo" data-cielo>${esc(t(lang, 'attesa'))}</p>
              <svg class="lab-meteo__icona-stamp" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                <g data-icona="sereno"><circle cx="24" cy="24" r="8"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/></g>
                <g data-icona="poco"><circle cx="18" cy="18" r="6"/><path d="M18 5v4M5 18h4M9 9l3 3M27 9l-3 3"/><path d="M15 32h18a6 6 0 0 0 0-12 8 8 0 0 0-15-2 6 6 0 0 0-3 14z"/></g>
                <g data-icona="nuvoloso"><path d="M12 34h24a7 7 0 0 0 0-14 10 10 0 0 0-19-2 7 7 0 0 0-5 16z"/></g>
                <g data-icona="nebbia"><path d="M10 20h28M7 27h34M12 34h24"/></g>
                <g data-icona="pioggia"><path d="M12 28h24a7 7 0 0 0 0-14 10 10 0 0 0-19-2 7 7 0 0 0-5 16z"/><path d="M16 34l-2 6M24 34l-2 6M32 34l-2 6"/></g>
                <g data-icona="neve"><path d="M12 28h24a7 7 0 0 0 0-14 10 10 0 0 0-19-2 7 7 0 0 0-5 16z"/><path d="M16 34v8M12.5 36l7 4M12.5 40l7-4M32 34v8M28.5 36l7 4M28.5 40l7-4"/></g>
                <g data-icona="temporale"><path d="M12 28h24a7 7 0 0 0 0-14 10 10 0 0 0-19-2 7 7 0 0 0-5 16z"/><path d="M24 32l-5 8h6l-3 7"/></g>
              </svg>
            </div>
            <dl class="lab-meteo__scheda-dati">
              <div><dt>${esc(t(lang, 'vento'))}</dt><dd><b data-vento>—</b><small>${esc(t(lang, 'kmh'))}</small></dd></div>
              <div><dt>${esc(t(lang, 'pioggia'))}</dt><dd><b data-pioggia>—</b><small>${esc(t(lang, 'mm'))}</small></dd></div>
              <div><dt>${esc(t(lang, 'visibilita'))}</dt><dd><b data-visibilita>—</b><small data-vis-unita>${esc(t(lang, 'km'))}</small></dd></div>
            </dl>
            <footer class="lab-meteo__scheda-piede">
              <span data-rilevato>${esc(t(lang, 'attesa'))}</span>
              <span>${esc(t(lang, 'pronta'))}</span>
            </footer>
          </article>
        </div>
      </figure>
      <div class="lab__azioni lab-meteo__comandi">
        <button type="button" class="lab__bottone" data-aggiorna>${esc(t(lang, 'aggiorna'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma lab-meteo__ascolta" data-ascolta aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 6h3l4-3v10L5 10H2z" fill="currentColor"/><path d="M11 5.5c1.2 1.4 1.2 3.6 0 5M12.8 3.6c2.2 2.4 2.2 6.4 0 8.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" class="lab-meteo__onde"/></svg><span data-ascolta-testo>${esc(t(lang, 'ascolta'))}</span></button>
      </div>
    </div>`

    const box = el.querySelector('[data-meteo]')
    const $ = (s) => el.querySelector(s)
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    let ultimo = 0, inCorso = false, vivo = true, dati = null
    let stampaTimer = 0, salutaTimer = 0
    const suono = creaSuono()

    const numero = (n, cifre = 0) => n.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: cifre })

    // le pose che possono servire: si scaldano subito, così il cambio non fa un lampo bianco
    for (const s of ['striscia', 'balla', 'guscio', 'dorme']) {
      const img = new Image()
      img.src = `${CARTELLA}/${s}.webp`
    }

    function veste(f, notte) {
      const img = el.querySelector('.lab-meteo__lumaca')
      if (!img) return
      const s = posa(f, notte)
      if (img.dataset.scena === s) return
      img.dataset.scena = s
      img.src = `${CARTELLA}/${s}.webp`
    }

    function segna(scheda) {
      if (!scheda) return
      scheda.classList.remove('is-stampa')
      void scheda.offsetWidth
      scheda.classList.add('is-stampa')
      clearTimeout(stampaTimer)
      stampaTimer = setTimeout(() => scheda.classList.remove('is-stampa'), 700)
    }

    function disegna(d) {
      const f = famiglia(d.codice)
      const notte = d.giorno === 0
      box.dataset.meteo = f
      box.dataset.giorno = notte ? '0' : '1'

      const gradi = Number.isFinite(d.temperatura) ? Math.round(d.temperatura) : null
      $('[data-gradi]').textContent = gradi === null ? '—' : String(gradi)
      box.dataset.temp = gradi === null ? '' : gradi <= 0 ? 'gelo' : gradi <= 8 ? 'freddo' : ''
      box.style.setProperty('--t', String(gradi === null ? 0 : Math.max(0.02, Math.min(1, (gradi + 10) / 50))))

      const cielo = etichetta(d.codice, lang)
      $('[data-cielo]').textContent = cielo
      $('[data-data]').textContent = data(Date.now(), lang)

      const vento = Number.isFinite(d.vento) ? d.vento : null
      $('[data-vento]').textContent = vento === null ? '—' : numero(vento)
      box.style.setProperty('--v', String(Math.min(1, (vento ?? 0) / 35)))

      const pioggia = Number.isFinite(d.pioggia12) ? d.pioggia12 : null
      $('[data-pioggia]').textContent = pioggia === null ? '—' : numero(pioggia, 1)
      box.style.setProperty('--p', String(Math.min(1, (pioggia ?? 0) / 20)))

      const vis = Number.isFinite(d.visibilita) ? d.visibilita : null
      const km = vis === null ? null : vis / 1000
      if (km === null) {
        $('[data-visibilita]').textContent = '—'
        $('[data-vis-unita]').textContent = t(lang, 'km')
      } else if (km < 1) {
        $('[data-visibilita]').textContent = numero(Math.round(vis / 10) * 10)
        $('[data-vis-unita]').textContent = t(lang, 'm')
      } else {
        $('[data-visibilita]').textContent = numero(Math.round(km))
        $('[data-vis-unita]').textContent = t(lang, 'km')
      }
      box.style.setProperty('--sfoca', `${km === null ? 3.2 : km >= 15 ? 0 : km >= 5 ? 0.4 : km >= 1 ? 1.3 : 3.2}px`)

      const dir = Number.isFinite(d.direzione) ? ((d.direzione % 360) + 360) % 360 : null
      box.style.setProperty('--dx', String(dir !== null && dir > 0 && dir < 180 ? -1 : 1))

      const ora = typeof d.ora === 'string' && /T(\d\d:\d\d)/.exec(d.ora)
      $('[data-rilevato]').textContent = ora ? `${t(lang, 'rilevato')} ${ora[1]}` : t(lang, 'adesso')
      $('[data-scena]').setAttribute('aria-label', t(lang, 'figura')(cielo, gradi === null ? '—' : `${gradi}${t(lang, 'gradi')}`))

      veste(f, notte)
      segna($('[data-scheda]'))
      suono.cambia(f, d, notte)
    }

    function giu() {
      dati = null
      box.dataset.meteo = 'giu'
      box.dataset.giorno = '1'
      box.dataset.temp = ''
      box.style.setProperty('--t', '0')
      box.style.setProperty('--v', '0')
      box.style.setProperty('--p', '0')
      box.style.setProperty('--sfoca', '3.2px')
      box.style.setProperty('--dx', '1')
      for (const k of ['gradi', 'vento', 'pioggia', 'visibilita']) $(`[data-${k}]`).textContent = '—'
      $('[data-vis-unita]').textContent = t(lang, 'km')
      $('[data-cielo]').textContent = t(lang, 'segnale')
      $('[data-rilevato]').textContent = t(lang, 'segnale')
      $('[data-data]').textContent = data(Date.now(), lang)
      $('[data-scena]').setAttribute('aria-label', t(lang, 'figuraGiu'))
      veste('giu', false)
      suono.cambia('giu', null, false)
    }

    async function chiedi(forza = false) {
      if (!vivo || inCorso) return false
      if (!forza && Date.now() - ultimo < 9 * 60_000) return true
      inCorso = true
      try {
        const r = await fetch('/api/meteo/', { headers: { accept: 'application/json' }, cache: 'no-store' })
        if (!r.ok) throw new Error(`meteo ${r.status}`)
        const d = await r.json()
        if (!vivo) return false
        dati = d
        disegna(d)
        api.stato(stato, t(lang, 'pronta'), 'ok')
        ultimo = Date.now()
        return true
      } catch (e) {
        console.debug('meteo lab:', e)
        if (vivo) {
          giu()
          api.stato(stato, t(lang, 'nonRisponde'), 'no')
        }
        return false
      } finally {
        inCorso = false
      }
    }

    const bottone = $('[data-aggiorna]')
    const etichettaBottone = bottone.textContent
    const aggiorna = async () => {
      if (bottone.disabled) return
      bottone.disabled = true
      bottone.textContent = t(lang, 'aggiorno')
      const l = $('.lab-meteo__lumachina')
      l.classList.remove('is-saluta')
      void l.offsetWidth
      l.classList.add('is-saluta')
      clearTimeout(salutaTimer)
      salutaTimer = setTimeout(() => l.classList.remove('is-saluta'), 700)
      await chiedi(true)
      bottone.disabled = false
      bottone.textContent = etichettaBottone
    }
    bottone.addEventListener('click', aggiorna)

    const ascolta = $('[data-ascolta]')
    const ascoltaTesto = $('[data-ascolta-testo]')
    const premi = async () => {
      if (suono.acceso) suono.spegni()
      else {
        const acceso = await suono.accendi(box.dataset.meteo, dati, box.dataset.giorno === '0')
        if (!acceso) return
      }
      ascolta.setAttribute('aria-pressed', suono.acceso ? 'true' : 'false')
      ascoltaTesto.textContent = t(lang, suono.acceso ? 'zitto' : 'ascolta')
    }
    ascolta.addEventListener('click', premi)

    // le animazioni e l'audio si fermano quando la scheda non si vede
    const smetti = api.quandoVisibile(box, (si) => { box.dataset.fermo = si ? '0' : '1'; suono.pausa(!si) })

    api.stato(stato, t(lang, 'attesa'), 'attesa')
    chiedi(true)
    const timer = setInterval(() => { if (!document.hidden) chiedi() }, 10 * 60_000)
    const vis = () => { if (!document.hidden) chiedi() }
    document.addEventListener('visibilitychange', vis)

    return () => {
      vivo = false
      clearInterval(timer)
      clearTimeout(stampaTimer)
      clearTimeout(salutaTimer)
      document.removeEventListener('visibilitychange', vis)
      bottone.removeEventListener('click', aggiorna)
      ascolta.removeEventListener('click', premi)
      suono.chiudi()
      smetti?.()
    }
  },
}

// 09 · Meteo vivo. Il meteo vero di Mantova dalla funzione /api/meteo/ (Open-Meteo,
// in cache dieci minuti sul server): temperatura, vento, pioggia delle ultime ore
// e un disegno che cambia con il codice WMO. Se il ponte non risponde, lo dice.
// La grafica (29.11, rifatta «più vera»): la finestra di casa sul lago di Mezzo, con Mantova controluce (castello,
// torre della Gabbia, cupola di Sant'Andrea) e il cielo che cambia col codice: nuvole volumetriche (rumore frattale),
// pioggia e gocce sul vetro che rovesciano il paesaggio come lenti, neve, nebbia che si mangia la città, lampi.
// Sul vetro il termometro a ventosa, sul davanzale la chiocciola. Sotto, una stazione meteo a cristalli liquidi con le
// cifre a sette segmenti (quelle spente si vedono in filigrana, come sui display veri) e il nastro a matrice di punti;
// le note sono etichette Dymo; poi il ritaglio della «Gazzetta del Muro». Con «ascolta fuori» il tempo si sente:
// suoni sintetizzati con Web Audio, solo dopo il clic, fermi quando la scheda non si vede.
// Le materie vere (Replicate, gpt-image-2, poi webp in vignette/meteo/): pietra e mattoni della città e le increspature
// del lago sono texture grigie in «overlay», quindi prendono il colore che il tempo dà alla sagoma e all'acqua.
// Le battute sono battute; i numeri sono solo quelli di /api/meteo/.
import { esc } from '../utils.js'

const T = {
  it: {
    nota: 'Il meteo vero di Mantova, da Open-Meteo attraverso /api/meteo/. La funzione tiene la risposta in cache dieci minuti: il servizio non vede ogni visita. Le battute invece sono nostre.',
    vento: 'vento',
    pioggia: 'pioggia 12 h',
    neve: 'neve',
    visibilita: 'visibilità',
    adesso: 'adesso',
    nonRisponde: 'il meteo non risponde',
    pronta: 'Open-Meteo',
    attesa: 'guardo fuori…',
    gradi: '°C',
    kmh: 'km/h',
    mm: 'mm',
    m: 'm',
    rilevato: 'rilevato alle',
    diretta: 'in diretta',
    meteo: 'meteo',
    testata: 'La Gazzetta del Muro',
    sezione: 'il tempo · edizione di Mantova',
    chiedi: 'senti la chiocciola',
    sintonizzo: 'sintonizzo l’antenna…',
    segnale: 'segnale assente',
    torno: 'torno subito',
    calma: '(sono una chiocciola: con calma)',
    timbro: 'non pervenuto',
    postit: 'non toccate l’antenna!',
    da: 'da',
    lontano: '← Milano (lontano)',
    figura: (cielo, gradi) => `Il Telemuro col meteorologo-chiocciola davanti alla cartina, che indica Mantova: ${cielo}, ${gradi}.`,
    figuraGiu: 'Il Telemuro senza segnale, col monoscopio e un biglietto «torno subito»: il meteo non risponde.',
    figuraAttesa: 'Il Telemuro si sta sintonizzando.',
    bussola: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    ascolta: 'ascolta fuori',
    zitto: 'chiudi la finestra',
    stazione: 'stazione meteo',
    postitFinestra: 'la chiocciola è di guardia',
  },
  en: {
    nota: 'The real weather in Mantova, from Open-Meteo through /api/meteo/. The function caches the answer for ten minutes: the service does not see every visit. The jokes, though, are ours.',
    vento: 'wind',
    pioggia: 'rain 12 h',
    neve: 'snow',
    visibilita: 'visibility',
    adesso: 'now',
    nonRisponde: 'weather is not answering',
    pronta: 'Open-Meteo',
    attesa: 'looking outside…',
    gradi: '°C',
    kmh: 'km/h',
    mm: 'mm',
    m: 'm',
    rilevato: 'observed at',
    diretta: 'live',
    meteo: 'weather',
    testata: 'The Wall Gazette',
    sezione: 'weather · Mantova edition',
    chiedi: 'ask the snail',
    sintonizzo: 'tuning the antenna…',
    segnale: 'no signal',
    torno: 'back soon',
    calma: '(I’m a snail: give it time)',
    timbro: 'not received',
    postit: 'don’t touch the antenna!',
    da: 'from',
    lontano: '← Milan (far away)',
    figura: (cielo, gradi) => `The Telemuro TV with the snail weatherman in front of the map, pointing at Mantova: ${cielo}, ${gradi}.`,
    figuraGiu: 'The Telemuro TV with no signal, a test card and a «back soon» note: the weather is not answering.',
    figuraAttesa: 'The Telemuro TV is tuning in.',
    bussola: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    ascolta: 'listen outside',
    zitto: 'close the window',
    stazione: 'weather station',
    postitFinestra: 'snail on duty',
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]

// le battute, per famiglia del tempo (e la notte serena a parte)
const BATTUTE = {
  it: {
    sereno: [
      'Sereno. La chiocciola ha messo gli occhiali da sole: oggi esce dal guscio.',
      'Sole su Mantova: i lavori in corso procedono abbronzati.',
      'Neanche una nuvola. Se piove è il vicino che annaffia i gerani.',
    ],
    notte: [
      'Sereno di notte. Occhiali da sole lo stesso: è una questione di stile.',
      'Cielo pulito e stelle accese: la chiocciola fa il turno di notte.',
    ],
    poco: [
      'Un po’ di sole e un po’ di nuvole: il tempo non ha ancora deciso, come noi.',
      'Nuvole sparse. Il sole fa capolino come chi arriva tardi al lavoro.',
      'Variabile: porta ombrello e occhiali, e decidi in strada.',
    ],
    nuvoloso: [
      'Coperto. Grigio padano d’ordinanza: cinquanta sfumature, tutte uguali.',
      'Il cielo è un foglio di cartongesso. Lavori in corso anche lassù.',
      'Nuvoloso: perfetto per stare dentro e dire che fuori è brutto.',
    ],
    nebbia: [
      'Nebbia. Visibilità: zero, come sempre.',
      'La chiocciola è davanti alla cartina. Fidatevi: c’è.',
      'Nebbia padana: si taglia col coltello e si serve coi tortelli.',
    ],
    pioggia: [
      'Piove! La chiocciola è felicissima: per lei oggi è festa.',
      'Ombrello aperto, guscio lucido. Una lumaca non chiede altro.',
      'Pioggia su Mantova: i laghi fanno il pieno.',
    ],
    neve: [
      'Nevica. La chiocciola ha messo la sciarpa e chiama il guscio «igloo».',
      'Neve sul muro: i graffiti vanno in letargo.',
      'Fiocchi in arrivo. Scuole chiuse? No. Mi dispiace.',
    ],
    temporale: [
      'Temporale. Il meteorologo è rientrato nel guscio e non risponde.',
      'Tuoni e fulmini: staccate la spina del televisore, non la chiocciola.',
      'La chiocciola vi saluta da dentro il guscio. Linea allo studio.',
    ],
    giu: [
      'Il meteo non risponde. La chiocciola è uscita a guardare il cielo di persona: torna presto (è una chiocciola: presto per modo di dire).',
      'Segnale assente. Affacciatevi alla finestra: è gratis e funziona sempre.',
      'Il ponte col meteo è giù. Riprovo da solo fra qualche minuto.',
    ],
    attesa: ['Sintonizzo l’antenna. Un attimo, c’è la stagnola da sistemare.'],
  },
  en: {
    sereno: [
      'Clear skies. The snail put its sunglasses on: today it leaves the shell.',
      'Sun over Mantova: the roadworks are getting a tan.',
      'Not a cloud. If it rains, it’s the neighbour watering the geraniums.',
    ],
    notte: [
      'Clear night. Sunglasses anyway: it’s a matter of style.',
      'Clean sky, stars on: the snail is on the night shift.',
    ],
    poco: [
      'A bit of sun, a bit of cloud: the weather hasn’t decided yet, like us.',
      'Scattered clouds. The sun peeks in like someone late for work.',
      'Changeable: bring an umbrella and sunglasses, decide on the street.',
    ],
    nuvoloso: [
      'Overcast. Regulation Po valley grey: fifty shades, all the same.',
      'The sky is a sheet of plasterboard. Roadworks up there too.',
      'Cloudy: perfect for staying in and saying it’s ugly outside.',
    ],
    nebbia: [
      'Fog. Visibility: zero, as usual.',
      'The snail is in front of the map. Trust us: it is.',
      'Po valley fog: you cut it with a knife and serve it with tortelli.',
    ],
    pioggia: [
      'It’s raining! The snail is thrilled: for snails, today is a holiday.',
      'Umbrella open, shell shiny. A snail asks for nothing more.',
      'Rain over Mantova: the lakes are filling up.',
    ],
    neve: [
      'Snowing. The snail put its scarf on and calls its shell «the igloo».',
      'Snow on the wall: the graffiti go into hibernation.',
      'Flakes incoming. Schools closed? No. Sorry.',
    ],
    temporale: [
      'Thunderstorm. The weatherman went back into its shell and is not answering.',
      'Thunder and lightning: unplug the TV, not the snail.',
      'The snail greets you from inside its shell. Back to the studio.',
    ],
    giu: [
      'The weather is not answering. The snail went out to look at the sky in person: back soon (it’s a snail: «soon» is relative).',
      'No signal. Look out of the window: it’s free and it always works.',
      'The weather bridge is down. I’ll try again on my own in a few minutes.',
    ],
    attesa: ['Tuning the antenna. One moment, the tinfoil needs fixing.'],
  },
}

// la temperatura: una fascia e una frase
const FASCE = [
  [0, 'gelo', 'Sotto zero: anche il mercurio vorrebbe un caffè caldo.', 'Below zero: even the mercury wants a hot coffee.'],
  [8, 'freddo', 'Fa freddo: piumino, sciarpa e guscio ben chiuso.', 'Cold: puffer jacket, scarf and shell shut tight.'],
  [16, 'fresco', 'Fresco: la giacca sì, il piumino forse.', 'Cool: jacket yes, puffer maybe.'],
  [24, 'mite', 'Si sta bene. Sospetto.', 'It’s nice out. Suspicious.'],
  [30, 'caldo', 'Caldo: la chiocciola cerca ombra e un ghiacciolo.', 'Warm: the snail is looking for shade and an ice lolly.'],
  [Infinity, 'afa', 'Afa padana: si suda anche stando fermi. Soprattutto stando fermi.', 'Po valley swelter: you sweat standing still. Especially standing still.'],
]
const fascia = (gradi) => FASCE.find(([max]) => gradi < max)

const NOTE = {
  vento: [[5, 'calma piatta', 'flat calm'], [15, 'brezza', 'breeze'], [30, 'vento vero', 'proper wind'], [50, 'tenetevi il cappello', 'hold on to your hat'], [Infinity, 'chiudete le persiane', 'shut the shutters']],
  pioggia: [[0.05, 'asciutto', 'bone dry'], [2, 'due gocce', 'a few drops'], [10, 'bagnato', 'wet'], [25, 'secchiate', 'buckets'], [Infinity, 'trabocca!', 'overflowing!']],
  vis: [[1000, 'zero, come sempre', 'zero, as usual'], [5000, 'così così', 'so-so'], [15000, 'si vede bene', 'clear view'], [Infinity, 'si vedono le Alpi (quasi)', 'you can almost see the Alps']],
}
const nota = (tipo, v, lang) => { const r = NOTE[tipo].find(([max]) => v < max); return r ? r[lang === 'it' ? 1 : 2] : '' }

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

// la chiocciola sul davanzale (la mascotte del muro, qui in versione «vera»: guscio con le bande e la spirale)
function spirale(cx, cy, giri, r0, r1) {
  const n = 90
  let d = ''
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * giri * Math.PI * 2 + 2.4
    const rr = r0 + (r1 - r0) * (i / n)
    d += `${i ? 'L' : 'M'}${f1(cx + Math.cos(a) * rr)} ${f1(cy + Math.sin(a) * rr)}`
  }
  return d
}
function lumaca() {
  return `<svg class="lab-meteo__lumaca" viewBox="0 0 90 52" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="mt-guscio" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#e9b77a"/><stop offset=".55" stop-color="#a8632d"/><stop offset="1" stop-color="#5a2d12"/></radialGradient>
      <linearGradient id="mt-pelle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a68a"/><stop offset="1" stop-color="#7d6a52"/></linearGradient>
    </defs>
    <ellipse cx="44" cy="49.5" rx="40" ry="2.4" fill="rgba(0,0,0,.28)"/>
    <path d="M4 49c8-1 18-1 28-1" stroke="rgba(255,255,255,.5)" stroke-width="1.6" stroke-linecap="round" class="lab-meteo__bava"/>
    <g class="lab-meteo__testa">
      <path d="M14 49c2-5 14-6 30-6h18c4-6 5-14 9-18 4-3 9-1 9 5 0 8-4 13-6 19-1 2-3 2-6 2H16c-2 0-3-1-2-2z" fill="url(#mt-pelle)"/>
      <path d="M71 26C69 18 67 13 64 9M76 26C78 18 81 13 84 10" fill="none" stroke="#7d6a52" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="64" cy="9" r="2" fill="#2b2118"/><circle cx="84" cy="10" r="2" fill="#2b2118"/>
      <path d="M20 46c10-2 24-2 40-2" stroke="rgba(255,255,255,.28)" stroke-width="1"/>
    </g>
    <circle cx="36" cy="27" r="19" fill="url(#mt-guscio)"/>
    <path d="${spirale(36, 27, 2.5, 1.5, 17)}" fill="none" stroke="#4a210b" stroke-width="2" stroke-linecap="round" opacity=".75"/>
    <path d="${spirale(36, 27, 2.5, 1.5, 17)}" fill="none" stroke="#f3cf9c" stroke-width=".7" stroke-linecap="round" transform="translate(-.9 -.9)" opacity=".7"/>
    <ellipse cx="28" cy="15" rx="7" ry="3.4" fill="#fff" opacity=".35" transform="rotate(-28 28 15)"/>
  </svg>`
}

// ── la stazione meteo a cristalli liquidi: cifre a sette segmenti disegnate (con i segmenti spenti in filigrana,
// come sui display veri), pittogrammi, bussola a 16 settori, barre della pioggia. Tutto in SVG con viewBox fisso:
// i numeri non possono uscire dal riquadro.
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', L: 'def', o: 'cdeg', E: 'adefg', r: 'eg', n: 'ceg' }
function cifra(ch, dp, x, y, h, spente = true) {
  const s = h / 18, t = 2.3, g = 0.45, xl = 1, xr = 9, top = 1, mid = 9, bot = 17
  const H = (x0, x1, yy) => `${x0},${yy} ${x0 + t / 2},${yy - t / 2} ${x1 - t / 2},${yy - t / 2} ${x1},${yy} ${x1 - t / 2},${yy + t / 2} ${x0 + t / 2},${yy + t / 2}`
  const V = (xx, y0, y1) => `${xx},${y0} ${xx + t / 2},${y0 + t / 2} ${xx + t / 2},${y1 - t / 2} ${xx},${y1} ${xx - t / 2},${y1 - t / 2} ${xx - t / 2},${y0 + t / 2}`
  const P = { a: H(xl + g, xr - g, top), g: H(xl + g, xr - g, mid), d: H(xl + g, xr - g, bot), f: V(xl, top + g, mid - g), b: V(xr, top + g, mid - g), e: V(xl, mid + g, bot - g), c: V(xr, mid + g, bot - g) }
  const accesi = SEG[ch] ?? ''
  let o = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(3)}) skewX(-7)">`
  for (const k of 'abcdefg') if (accesi.includes(k)) o += `<polygon points="${P[k]}" class="on"/>`; else if (spente) o += `<polygon points="${P[k]}"/>`
  if (dp || spente) o += `<circle cx="10.6" cy="17" r="1.25" class="${dp ? 'on' : ''}"/>`
  return o + '</g>'
}
// scrive un numero allineato a destra su n celle (il punto decimale non occupa una cella, come sugli LCD)
function cifre(str, n, x, y, h) {
  const celle = []
  for (const ch of String(str)) { if (ch === '.' || ch === ',') { if (celle.length) celle[celle.length - 1].dp = true } else celle.push({ ch, dp: false }) }
  while (celle.length < n) celle.unshift({ ch: ' ', dp: false })
  const passo = h * 0.68
  return celle.slice(-n).map((c, i) => cifra(c.ch, c.dp, x + i * passo, y, h)).join('')
}

function stazioneSvg(lang) {
  const it = lang === 'it'
  const settori = Array.from({ length: 16 }, (_, i) => {
    const a0 = ((i * 22.5 - 9) * Math.PI) / 180, a1 = ((i * 22.5 + 9) * Math.PI) / 180, R = 15, r = 11
    const p = (a, rr) => `${f1(Math.sin(a) * rr)},${f1(-Math.cos(a) * rr)}`
    return `<polygon points="${p(a0, r)} ${p(a0, R)} ${p(a1, R)} ${p(a1, r)}" data-settore="${i}"/>`
  }).join('')
  const barre = Array.from({ length: 8 }, (_, i) => `<rect x="${i * 4.4}" y="${f1(16 - (i + 1) * 2)}" width="3.2" height="${f1((i + 1) * 2)}" data-barra="${i}"/>`).join('')
  const vis = Array.from({ length: 5 }, (_, i) => `<rect x="${i * 6}" y="0" width="4.6" height="9" data-vis="${i}"/>`).join('')
  const segnale = [0, 1, 2, 3].map((i) => `<rect x="${i * 3}" y="${8 - i * 2.4}" width="2" height="${f1(2 + i * 2.4)}"/>`).join('')
  return `<svg class="lab-meteo__lcd" viewBox="0 0 300 132" aria-hidden="true" focusable="false">
    <g class="lab-meteo__stampa">
      <text x="8" y="12">${it ? 'ESTERNO' : 'OUTDOOR'}</text><text x="72" y="12" class="lab-meteo__stampa-tondo">${it ? 'MANTOVA' : 'MANTUA'}</text>
      <g transform="translate(250 4)" class="lab-meteo__rcc">${segnale}<text x="14" y="8">RCC</text></g>
      <line x1="6" y1="78" x2="294" y2="78"/><line x1="102" y1="82" x2="102" y2="128"/><line x1="200" y1="82" x2="200" y2="128"/><line x1="186" y1="16" x2="186" y2="74"/>
      <text x="8" y="91">${it ? 'VENTO' : 'WIND'}</text><text x="108" y="91">${it ? 'PIOGGIA 12h' : 'RAIN 12h'}</text><text x="206" y="91">${it ? 'VISIBILITÀ' : 'VISIBILITY'}</text>
      <text x="40" y="126" class="lab-meteo__stampa-unita">km/h</text><text x="137" y="126" class="lab-meteo__stampa-unita">mm</text><text x="254" y="126" class="lab-meteo__stampa-unita" data-lcd-unita>km</text>
    </g>
    <g class="lab-meteo__seg" data-lcd-temp>${cifre('--.-', 3, 14, 20, 50)}</g>
    <g class="lab-meteo__seg lab-meteo__seg--meno" data-lcd-meno><polygon points="6,44 7,43 13,43 14,44 13,45 7,45"/></g>
    <text x="134" y="34" class="lab-meteo__lcd-gradi">°C</text>
    <g class="lab-meteo__seg" data-lcd-ora transform="translate(198 58)">${cifre('--', 2, 0, 0, 14)}<g class="lab-meteo__duepunti"><circle cx="21.5" cy="4" r="1.1"/><circle cx="21.5" cy="10" r="1.1"/></g>${cifre('--', 2, 25, 0, 14)}</g>
    <g class="lab-meteo__pitto" transform="translate(246 31) scale(.85)" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g data-lcd="sereno poco"><circle cx="-14" cy="-10" r="7"/>${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<line x1="${f1(-14 + Math.cos(a) * 10)}" y1="${f1(-10 + Math.sin(a) * 10)}" x2="${f1(-14 + Math.cos(a) * 13)}" y2="${f1(-10 + Math.sin(a) * 13)}"/>` }).join('')}</g>
      <path data-lcd="notte" d="M-12-21a10 10 0 1 0 9 14 8 8 0 1 1-9-14z"/>
      <path data-lcd="poco nuvoloso nebbia pioggia neve temporale" d="M-16 8h34a8 8 0 0 0 0-16 12 12 0 0 0-23-3 9 9 0 0 0-11 19z"/>
      <g data-lcd="pioggia temporale"><line x1="-10" y1="13" x2="-13" y2="20"/><line x1="0" y1="13" x2="-3" y2="20"/><line x1="10" y1="13" x2="7" y2="20"/></g>
      <g data-lcd="neve"><path d="M-8 12v8M-11.5 14l7 4M-11.5 18l7-4M8 12v8M4.5 14l7 4M4.5 18l7-4"/></g>
      <path data-lcd="temporale" d="M4 10l-6 8h5l-4 7"/>
      <g data-lcd="nebbia"><line x1="-18" y1="13" x2="20" y2="13"/><line x1="-14" y1="18" x2="24" y2="18"/></g>
    </g>
    <g class="lab-meteo__seg" data-lcd-vento>${cifre('--', 3, 8, 98, 22)}</g>
    <g class="lab-meteo__bussola" transform="translate(80 106)">${settori}<text x="0" y="-16.6">N</text></g>
    <g class="lab-meteo__seg" data-lcd-pioggia>${cifre('--.-', 3, 108, 98, 22)}</g>
    <g class="lab-meteo__barre" transform="translate(160 99)">${barre}</g>
    <g class="lab-meteo__seg" data-lcd-vis>${cifre('--', 3, 206, 98, 22)}</g>
    <g class="lab-meteo__visbarre" transform="translate(256 98)">${vis}</g>
  </svg>`
}

// ── i suoni: tutto sintetizzato con Web Audio, niente file. Pioggia = rumore rosa filtrato più le gocce sul
// davanzale; tuono = rumore bruno passa-basso con l'inviluppo lungo; vento = rumore passa-banda che sale e scende;
// neve = un fruscio ovattato; sereno = uccelli di giorno, grilli o civetta di notte; ponte giù = la sveglia in casa.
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
    it: 'Che tempo fa davvero a Mantova adesso: temperatura, vento, pioggia delle ultime dodici ore e un disegno che cambia col codice del tempo.',
    en: 'The actual weather in Mantova right now: temperature, wind, rain over the last twelve hours and a drawing that changes with the weather code.',
  },
  tecnologie: ['Fetch', '/api/meteo', 'Open-Meteo'],
  monta(el, api) {
    const lang = api.lang
    const L = lang === 'it' ? 'it' : 'en'
    el.innerHTML = `<div class="lab-meteo" data-meteo="attesa" data-giorno="1" data-temp="" style="--t:0;--v:0;--p:0;--sfoca:0px">
      <figure class="lab-meteo__icona" role="img" aria-label="${esc(t(lang, 'figuraAttesa'))}" data-icona>
        <div class="lab-meteo__finestra">
          <div class="lab-meteo__vetri">
            <div class="lab-meteo__fuori">
              ${cielo()}
              <div class="lab-meteo__nubi">${nubi()}</div>
              ${citta()}
              <div class="lab-meteo__strato lab-meteo__pioggia" data-f="pioggia temporale"><i></i><i></i></div>
              <div class="lab-meteo__strato lab-meteo__neve" data-f="neve"><i></i><i></i></div>
              <div class="lab-meteo__strato lab-meteo__nebbia" data-f="nebbia"><i></i><i></i><i></i></div>
              <div class="lab-meteo__strato lab-meteo__lampo" data-f="temporale"></div>
            </div>
            <div class="lab-meteo__persiane"><i></i><i></i></div>
            <div class="lab-meteo__strato lab-meteo__appannato"><svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><path d="M62 52v40M62 54c16-6 22 14 0 16M84 54h18l-18 18h18M112 40v32M128 52l-15 10 15 10" class="lab-meteo__dito"/></svg></div>
            <div class="lab-meteo__strato lab-meteo__brina"></div>
            <div class="lab-meteo__strato lab-meteo__gocce" data-f="pioggia temporale" aria-hidden="true">${gocce()}</div>
            <div class="lab-meteo__strato lab-meteo__riflesso"></div>
            <p class="lab-meteo__biglietto" data-f="giu"><b>${esc(t(lang, 'torno'))}</b><span>${esc(t(lang, 'calma'))}</span></p>
            <p class="lab-meteo__guardo" data-f="attesa"><span>${esc(t(lang, 'attesa'))}</span></p>
          </div>
          <div class="lab-meteo__telaio" aria-hidden="true"><i class="lab-meteo__montante"></i><i class="lab-meteo__traverso lab-meteo__traverso--s"></i><i class="lab-meteo__traverso lab-meteo__traverso--d"></i><b class="lab-meteo__maniglia"></b></div>
          ${quadrante()}
        </div>
        <div class="lab-meteo__davanzale">${lumaca()}<span class="lab-meteo__postit">${esc(t(lang, 'postitFinestra'))}</span></div>
      </figure>
      <div class="lab-meteo__comandi">
        <button type="button" class="lab__bottone lab__bottone--fantasma" data-chiedi>${esc(t(lang, 'chiedi'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma lab-meteo__ascolta" data-ascolta aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 6h3l4-3v10L5 10H2z" fill="currentColor"/><path d="M11 5.5c1.2 1.4 1.2 3.6 0 5M12.8 3.6c2.2 2.4 2.2 6.4 0 8.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" class="lab-meteo__onde"/></svg><span data-ascolta-testo>${esc(t(lang, 'ascolta'))}</span></button>
      </div>
      <div class="lab-meteo__numeri">
        <div class="lab-meteo__stazione">
          <div class="lab-meteo__marca" aria-hidden="true"><b>pzk</b><span>${esc(t(lang, 'stazione'))}</span><i></i></div>
          <div class="lab-meteo__schermo">${stazioneSvg(lang)}</div>
          <div class="lab-meteo__matrice" aria-hidden="true"><span class="lab-meteo__nastro"><span data-ticker>${esc(t(lang, 'sintonizzo'))}</span></span></div>
        </div>
        <div class="lab-meteo__etichette">
          <span class="lab-meteo__strumento" data-s="vento"><small>${esc(t(lang, 'vento'))}</small><b data-vento>—</b><em data-nota-vento></em></span>
          <span class="lab-meteo__strumento" data-s="pioggia"><small>${esc(t(lang, 'pioggia'))}</small><b data-pioggia>—</b><em data-nota-pioggia></em></span>
          <span class="lab-meteo__strumento" data-s="vis"><small>${esc(t(lang, 'visibilita'))}</small><b data-visibilita>—</b><em data-nota-vis></em></span>
        </div>
      </div>
      <div class="lab-meteo__testo">
        <div class="lab-meteo__articolo">
          <p class="lab-meteo__testata"><span>${esc(t(lang, 'testata'))}</span><i>${esc(t(lang, 'sezione'))}</i></p>
          <div class="lab-meteo__riga"><b data-gradi>—</b><span data-cielo>${esc(t(lang, 'attesa'))}</span></div>
          <small data-luogo>Mantova · ${esc(t(lang, 'adesso'))}</small>
          <p class="lab-meteo__battuta" data-battuta aria-live="polite">${esc(BATTUTE[L].attesa[0])}</p>
          <p class="lab-meteo__frase" data-frase></p>
          <span class="lab-meteo__timbro" data-f="giu" aria-hidden="true">${esc(t(lang, 'timbro'))}</span>
        </div>
      </div>
    </div>
    <p class="lab__nota">${esc(t(lang, 'nota'))}</p>`
    const box = el.querySelector('[data-meteo]')
    const $ = (s) => el.querySelector(s)
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    let ultimo = 0, inCorso = false, vivo = true, chiave = 'attesa', giro = Math.floor(Math.random() * 3), dati = null, annuisce = 0
    const suono = creaSuono()

    const numero = (n, cifre = 0) => n.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: cifre })
    const scegli = () => {
      const lista = BATTUTE[L][chiave] || BATTUTE[L].attesa
      return lista[giro % lista.length]
    }
    // il nastro del telegiornale: i dati veri e la battuta, ripetuti due volte per girare senza salti
    function nastro() {
      let testo
      if (chiave === 'giu') testo = `${t(lang, 'segnale')} · ${t(lang, 'nonRisponde')} · ${t(lang, 'torno')}`
      else if (!dati) testo = t(lang, 'sintonizzo')
      else testo = `Mantova ${$('[data-gradi]').textContent} · ${$('[data-cielo]').textContent} · ${t(lang, 'vento')} ${$('[data-vento]').textContent} · ${scegli()}`
      const tk = $('[data-ticker]')
      tk.textContent = `${testo}  ✦  ${testo}  ✦  `
      tk.style.animationDuration = `${Math.max(12, Math.round(testo.length * 0.22))}s`
    }
    function battuta() {
      $('[data-battuta]').textContent = scegli()
      nastro()
    }

    // la stazione LCD: legge i numeri veri (o li spegne a «--» se il ponte è giù, come fa un sensore perso)
    function stazione(d) {
      const ok = (n) => d && Number.isFinite(n)
      const g = ok(d?.temperatura) ? Math.round(d.temperatura * 10) / 10 : null
      $('[data-lcd-temp]').innerHTML = cifre(g === null ? '--.-' : Math.abs(g).toFixed(1), 3, 14, 20, 50)
      $('[data-lcd-meno]').dataset.on = g !== null && g < 0 ? '1' : '0'
      const hh = d && typeof d.ora === 'string' && /T(\d\d):(\d\d)/.exec(d.ora)
      $('[data-lcd-ora]').innerHTML = `${cifre(hh ? hh[1] : '--', 2, 0, 0, 14)}<g class="lab-meteo__duepunti"><circle cx="21.5" cy="4" r="1.1"/><circle cx="21.5" cy="10" r="1.1"/></g>${cifre(hh ? hh[2] : '--', 2, 25, 0, 14)}`
      $('[data-lcd-vento]').innerHTML = cifre(ok(d?.vento) ? String(Math.round(d.vento)) : '--', 3, 8, 98, 22)
      const settore = ok(d?.direzione) ? Math.round((((d.direzione % 360) + 360) % 360) / 22.5) % 16 : -1
      for (const s of el.querySelectorAll('[data-settore]')) s.classList.toggle('on', +s.dataset.settore === settore)
      $('[data-lcd-pioggia]').innerHTML = cifre(ok(d?.pioggia12) ? (Math.min(d.pioggia12, 99.9)).toFixed(1) : '--.-', 3, 108, 98, 22)
      const pb = ok(d?.pioggia12) ? Math.ceil(Math.min(1, d.pioggia12 / 20) * 8) : 0
      for (const b of el.querySelectorAll('[data-barra]')) b.classList.toggle('on', +b.dataset.barra < pb)
      const km = ok(d?.visibilita) ? d.visibilita / 1000 : null
      $('[data-lcd-vis]').innerHTML = cifre(km === null ? '--' : km < 1 ? String(Math.round(d.visibilita / 10) * 10) : String(Math.min(999, Math.round(km))), 3, 206, 98, 22)
      $('[data-lcd-unita]').textContent = km !== null && km < 1 ? 'm' : 'km'
      const vb = km === null ? 0 : km >= 20 ? 5 : km >= 10 ? 4 : km >= 4 ? 3 : km >= 1 ? 2 : 1
      for (const b of el.querySelectorAll('[data-vis]')) b.classList.toggle('on', +b.dataset.vis < vb)
      // la pioggia e la neve pendono col vento (verso dove va)
      const verso = ok(d?.direzione) && ((d.direzione % 360) + 360) % 360 > 0 && ((d.direzione % 360) + 360) % 360 < 180 ? -1 : 1
      box.style.setProperty('--dx', String(verso))
    }

    function disegna(d) {
      const f = famiglia(d.codice)
      const notte = d.giorno === 0
      chiave = f === 'sereno' && notte ? 'notte' : f
      box.dataset.meteo = f
      box.dataset.giorno = notte ? '0' : '1'
      const gradi = Number.isFinite(d.temperatura) ? `${Math.round(d.temperatura)}${t(lang, 'gradi')}` : '—'
      $('[data-gradi]').textContent = gradi
      $('[data-cielo]').textContent = etichetta(d.codice, lang)
      const ora = typeof d.ora === 'string' && /T(\d\d:\d\d)/.exec(d.ora)
      $('[data-luogo]').textContent = ora ? `Mantova · ${t(lang, 'rilevato')} ${ora[1]}` : `Mantova · ${t(lang, 'adesso')}`
      // il termometro e la frase sulla temperatura
      if (Number.isFinite(d.temperatura)) {
        const fa = fascia(d.temperatura)
        box.dataset.temp = fa[1]
        box.style.setProperty('--t', Math.max(0.02, Math.min(1, (d.temperatura + 10) / 50)).toFixed(3))
        $('[data-frase]').textContent = fa[L === 'it' ? 2 : 3]
      } else { box.dataset.temp = ''; box.style.setProperty('--t', '0'); $('[data-frase]').textContent = '' }
      // la manica a vento: si gonfia col vento vero e punta dove va il vento
      if (Number.isFinite(d.vento)) {
        const dir = Number.isFinite(d.direzione) ? t(lang, 'bussola')[Math.round((((d.direzione % 360) + 360) % 360) / 45) % 8] : ''
        box.style.setProperty('--v', Math.min(1, d.vento / 35).toFixed(3))
        box.style.setProperty('--fl', `${(2.6 - Math.min(1, d.vento / 35) * 2).toFixed(2)}s`)
        $('[data-vento]').textContent = `${Math.round(d.vento)} ${t(lang, 'kmh')}`
        $('[data-nota-vento]').textContent = dir ? `${t(lang, 'da')} ${dir} · ${nota('vento', d.vento, lang)}` : nota('vento', d.vento, lang)
        // il vento che viene da est soffia verso ovest: la manica si gira a sinistra
        const ovest = Number.isFinite(d.direzione) && ((d.direzione % 360) + 360) % 360 > 0 && ((d.direzione % 360) + 360) % 360 < 180
        el.querySelector('[data-verso]').setAttribute('transform', ovest ? 'translate(120 0) scale(-1 1)' : '')
      } else { box.style.setProperty('--v', '0'); $('[data-vento]').textContent = '—'; $('[data-nota-vento]').textContent = '' }
      // il pluviometro: 0–20 mm in scala, oltre trabocca
      if (Number.isFinite(d.pioggia12)) {
        box.style.setProperty('--p', Math.min(1, d.pioggia12 / 20).toFixed(3))
        box.dataset.trabocca = d.pioggia12 > 20 ? '1' : '0'
        $('[data-pioggia]').textContent = `${numero(d.pioggia12, 1)} ${t(lang, 'mm')}`
        $('[data-nota-pioggia]').textContent = nota('pioggia', d.pioggia12, lang)
      } else { box.style.setProperty('--p', '0'); $('[data-pioggia]').textContent = '—'; $('[data-nota-pioggia]').textContent = '' }
      // l'ottotipo si sfoca con la visibilità
      if (Number.isFinite(d.visibilita)) {
        const km = d.visibilita / 1000
        box.style.setProperty('--sfoca', `${(km >= 15 ? 0 : km >= 5 ? 0.4 : km >= 1 ? 1.3 : 3.2).toFixed(1)}px`)
        $('[data-visibilita]').textContent = km < 1 ? `${numero(Math.round(d.visibilita / 10) * 10)} ${t(lang, 'm')}` : `${numero(Math.round(km))} km`
        $('[data-nota-vis]').textContent = nota('vis', d.visibilita, lang)
      } else { box.style.setProperty('--sfoca', '0px'); $('[data-visibilita]').textContent = '—'; $('[data-nota-vis]').textContent = '' }
      $('[data-icona]').setAttribute('aria-label', t(lang, 'figura')(etichetta(d.codice, lang), gradi))
      battuta()
      stazione(d)
      suono.cambia(f, d, notte)
    }

    function giu() {
      chiave = 'giu'
      dati = null
      box.dataset.meteo = 'giu'
      box.dataset.temp = ''
      box.style.setProperty('--t', '0'); box.style.setProperty('--v', '0'); box.style.setProperty('--p', '0'); box.style.setProperty('--sfoca', '3.2px')
      for (const k of ['gradi', 'vento', 'pioggia', 'visibilita']) $(`[data-${k}]`).textContent = '—'
      for (const k of ['frase', 'nota-vento', 'nota-pioggia', 'nota-vis']) $(`[data-${k}]`).textContent = ''
      $('[data-cielo]').textContent = t(lang, 'nonRisponde')
      $('[data-luogo]').textContent = `Mantova · ${t(lang, 'adesso')}`
      $('[data-icona]').setAttribute('aria-label', t(lang, 'figuraGiu'))
      battuta()
      stazione(null)
      suono.cambia('giu', null, false)
    }

    async function chiedi(forza = false) {
      if (!vivo || inCorso) return
      if (!forza && Date.now() - ultimo < 9 * 60_000) return
      inCorso = true
      try {
        const r = await fetch('/api/meteo/', { headers: { accept: 'application/json' }, cache: 'no-store' })
        if (!r.ok) throw new Error(`meteo ${r.status}`)
        const d = await r.json()
        if (!vivo) return
        dati = d
        disegna(d)
        api.stato(stato, t(lang, 'pronta'), 'ok')
        ultimo = Date.now()
      } catch (e) {
        console.warn('meteo lab:', e)
        if (vivo) {
          giu()
          api.stato(stato, t(lang, 'nonRisponde'), 'no')
        }
      } finally {
        inCorso = false
      }
    }

    // «senti la chiocciola»: un'altra battuta, e la chiocciola annuisce
    const bottone = $('[data-chiedi]')
    const chiediBattuta = () => {
      giro++
      battuta()
      box.classList.remove('is-annuisce')
      void box.offsetWidth
      box.classList.add('is-annuisce')
      clearTimeout(annuisce)
      annuisce = setTimeout(() => box.classList.remove('is-annuisce'), 900)
    }
    bottone.addEventListener('click', chiediBattuta)
    // «ascolta fuori»: il suono del tempo vero, solo dopo il clic; un secondo clic lo spegne
    const ascolta = $('[data-ascolta]')
    const ascoltaTesto = $('[data-ascolta-testo]')
    const premi = async () => {
      if (suono.acceso) suono.spegni()
      else await suono.accendi(box.dataset.meteo, dati, box.dataset.giorno === '0')
      ascolta.setAttribute('aria-pressed', suono.acceso ? 'true' : 'false')
      ascoltaTesto.textContent = t(lang, suono.acceso ? 'zitto' : 'ascolta')
    }
    ascolta.addEventListener('click', premi)
    // le animazioni (e l'audio) si fermano quando la scheda non si vede
    const smetti = api.quandoVisibile(box, (si) => { box.dataset.fermo = si ? '0' : '1'; suono.pausa(!si) })

    chiedi(true)
    const timer = setInterval(() => { if (!document.hidden) chiedi() }, 10 * 60_000)
    const vis = () => { if (!document.hidden) chiedi() }
    document.addEventListener('visibilitychange', vis)
    return () => {
      vivo = false
      clearInterval(timer)
      clearTimeout(annuisce)
      document.removeEventListener('visibilitychange', vis)
      bottone.removeEventListener('click', chiediBattuta)
      ascolta.removeEventListener('click', premi)
      suono.chiudi()
      smetti?.()
    }
  },
}

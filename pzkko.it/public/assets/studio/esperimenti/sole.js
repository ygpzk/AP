// 08 · Orologio solare. Alba, tramonto, mezzogiorno e altezza del sole sopra
// Mantova, calcolati con la formula NOAA (sole-math.js): niente API, niente
// geolocalizzazione. Il disegno è un SVG che si ridisegna ogni minuto.
// La grafica (27.11): il panorama della pianura, una stampa attaccata al foglio. L'asse orizzontale è l'ora del
// giorno (il metro da sarta in basso, 00–24), quello verticale l'altezza vera del sole: la curva tratteggiata è il
// giro di oggi, calcolato punto per punto; sotto l'orizzonte il sole passa nella sezione del terreno e dorme lì
// (altezza negativa). Il cielo prende il colore dall'altezza, la luna ha la fase e la posizione calcolate (formula
// corta, circa un grado), il cartello stradale fa da gnomone con l'ombra vera, e la chiocciola tira il sole con
// una corda. Le battute sono battute; le ore e i gradi sono quelli calcolati.
// 29.11 (più vero): il cielo ha quattro bande per altezza del sole (zenit Rayleigh, foschia della bassa, ora d'oro,
// cintura di Venere e ombra della Terra nell'ora blu, crepuscolo nautico e astronomico), il bagliore attorno al sole,
// le nuvole accese dal lato del sole, stelle coi colori veri e la Via Lattea; il disco del sole è un disco (si arrossa e
// si schiaccia sull'orizzonte), Mantova vista dal lago si specchia nell'acqua, i campi cambiano col mese, la sezione
// ha gli strati veri (humus, sottosuolo, ghiaie del Po, falda). La scala delle altezze è incisa a sinistra.
// Il cielo si trascina (role=slider, frecce, Esc): si guarda un'altra ora di oggi e il metro si riavvolge su adesso.
// I suoni sono sintetizzati (Web Audio, solo dopo un gesto): tic del metro, campana a mezzogiorno vero, cinguettio
// all'alba, gufo nell'ora blu, grilli di notte, campanello per «un'altra».
import { esc } from '../utils.js'
import { calcola, LATITUDINE, LONGITUDINE } from './sole-math.js'

const T = {
  it: {
    titolo: 'La luce sopra Mantova',
    nota: 'Calcolata, non guardata fuori dalla finestra: alba, tramonto e altezza del sole con data, latitudine e longitudine. Si aggiorna ogni minuto. La luna è calcolata con una formula corta: circa un grado.',
    alba: 'alba',
    tramonto: 'tramonto',
    mezzogiorno: 'mezzogiorno',
    altezza: 'altezza',
    giorno: 'giorno',
    notte: 'notte',
    oraBlu: 'ora blu',
    oraOro: 'ora d’oro',
    sotto: 'sotto l’orizzonte',
    durata: 'durata del giorno',
    adesso: 'adesso',
    pronta: 'calcolato',
    andata: 'andata',
    ritorno: 'ritorno',
    validita: 'validità',
    quota: 'quota',
    altra: 'un’altra',
    battute: 'Battute del giorno',
    pianura: 'fig. 1 — la bassa in sezione. in basso il metro delle ore, in verticale l’altezza vera.',
    tana: 'il sole dorme qui',
    turno: 'di notte passa di qua',
    trascina: '↔ trascina il cielo per cambiare ora',
    cursore: 'L’ora del cielo: frecce per spostarla, Esc per tornare ad adesso, Invio per sentirla',
    anteprima: 'anteprima, lascia per tornare',
    f: {
      sale: 'salgo, salgo…',
      scende: 'scendo, scendo…',
      cima: (g) => `più su di ${g} oggi non vado`,
      oroM: 'foto adesso, poi lavoro',
      oroS: 'foto adesso, poi chiudo',
      bluM: 'altri cinque minuti…',
      bluS: 'buonanotte pianura',
      notte: 'zzz',
    },
    b: {
      tramonto: (s, c) => `il sole tramonta alle ${s}, la chiocciola alle ${c}.`,
      meno: (n) => `domani ${n} di luce in meno. reclamo già spedito.`,
      piu: (n) => `domani ${n} di luce in più: la primavera ha i lavori in corso.`,
      fermo: 'domani la stessa luce, secondo più secondo meno: è il solstizio, il sole fa la chiocciola.',
      mezzogiorno: (n) => `mezzogiorno vero alle ${n}. quello dei campanili è un accordo fra amici.`,
      dorme: (a) => `il sole dorme sotto i campi. sveglia alle ${a}, chiocciola permettendo.`,
      sotto: (g) => `adesso è ${g} sotto l’orizzonte: più giù della cantina.`,
      blu: 'ora blu: la chiocciola accende i fari.',
      oro: 'ora d’oro: tutti fotografi, anche la chiocciola.',
      ombra: (k) => `il cartello fa un’ombra lunga ${k} volte lui. si sente importante.`,
      nebbia: 'nebbia o no, il sole c’è: l’ha detto la matematica, non la finestra.',
      lunaSu: (p) => `luna al ${p} e in crescita, come la lista dei lavori in corso.`,
      lunaGiu: (p) => `luna al ${p} e in calo, come la batteria alle due di notte.`,
      giorno: (d) => `${d} di luce oggi. la chiocciola ne usa tre per uscire dal guscio.`,
    },
  },
  en: {
    titolo: 'The light over Mantova',
    nota: 'Calculated, not looked at out of the window: sunrise, sunset and sun height from date, latitude and longitude. It updates every minute. The moon uses a short formula: about one degree off.',
    alba: 'sunrise',
    tramonto: 'sunset',
    mezzogiorno: 'solar noon',
    altezza: 'height',
    giorno: 'day',
    notte: 'night',
    oraBlu: 'blue hour',
    oraOro: 'golden hour',
    sotto: 'below the horizon',
    durata: 'day length',
    adesso: 'now',
    pronta: 'calculated',
    andata: 'outbound',
    ritorno: 'return',
    validita: 'valid for',
    quota: 'altitude',
    altra: 'another one',
    battute: 'Jokes of the day',
    pianura: 'fig. 1 — the po valley, cross-section. hours on the tape measure, real height going up.',
    tana: 'the sun sleeps here',
    turno: 'night shift goes this way',
    trascina: '↔ drag the sky to change the time',
    cursore: 'Time of the sky: arrows to move it, Esc to go back to now, Enter to hear it',
    anteprima: 'preview, let go to return',
    f: {
      sale: 'going up, going up…',
      scende: 'going down, going down…',
      cima: (g) => `today I don’t go higher than ${g}`,
      oroM: 'photos now, then work',
      oroS: 'photos now, then I close',
      bluM: 'five more minutes…',
      bluS: 'good night, plain',
      notte: 'zzz',
    },
    b: {
      tramonto: (s, c) => `the sun sets at ${s}, the snail at ${c}.`,
      meno: (n) => `tomorrow ${n} less light. complaint already filed.`,
      piu: (n) => `tomorrow ${n} more light: spring is under construction.`,
      fermo: 'tomorrow the same light, give or take a second: it’s the solstice, the sun does the snail.',
      mezzogiorno: (n) => `true noon at ${n}. the church bells just agreed on another one.`,
      dorme: (a) => `the sun sleeps under the fields. alarm at ${a}, snail permitting.`,
      sotto: (g) => `right now it’s ${g} below the horizon: deeper than the cellar.`,
      blu: 'blue hour: the snail turns its headlights on.',
      oro: 'golden hour: everyone’s a photographer, the snail too.',
      ombra: (k) => `the sign casts a shadow ${k} times its height. it feels important.`,
      nebbia: 'fog or no fog, the sun is there: maths said so, not the window.',
      lunaSu: (p) => `moon at ${p} and growing, like the to-do list.`,
      lunaGiu: (p) => `moon at ${p} and shrinking, like a phone battery at 2 am.`,
      giorno: (d) => `${d} of light today. the snail needs three just to leave the shell.`,
    },
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]
const ora = (d) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
const durata = (ms) => `${Math.floor(ms / 3600000)}h ${String(Math.round((ms % 3600000) / 60000)).padStart(2, '0')}m`
const num = (lang, n, cifre = 1) => n.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB', { minimumFractionDigits: cifre, maximumFractionDigits: cifre })

// ── il tempo a Roma e un po' di astronomia in più (luna, azimut) ─────────────────────────────────────────────────
const fmtRoma = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
function minutiRoma(d) {
  const p = Object.fromEntries(fmtRoma.formatToParts(d).map((x) => [x.type, x.value]))
  return (+p.hour % 24) * 60 + +p.minute + +p.second / 60
}
const RAD = Math.PI / 180
const giro = (a) => ((a % 360) + 360) % 360
// sole e luna in coordinate locali (formule corte dell'Almanacco: sole ~0,01°, luna ~1°)
function cielo(data) {
  const d = data.getTime() / 864e5 + 2440587.5 - 2451545
  const eps = (23.439 - 0.00000036 * d) * RAD
  const lat = LATITUDINE * RAD
  const lst = giro(280.46061837 + 360.98564736629 * d + LONGITUDINE)
  const locale = (lon, bet) => {
    const l = lon * RAD, b = bet * RAD
    const dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l))
    const ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l)) / RAD
    const h = giro(lst - ra) * RAD
    const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h)) / RAD
    const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) / RAD // da sud, + verso ovest
    return { ra, alt, az }
  }
  const g = giro(357.529 + 0.98560028 * d) * RAD
  const ls = giro(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD
  const lm = giro(L + 6.289 * Math.sin(M)), bm = 5.128 * Math.sin(F)
  const sole = locale(ls, 0)
  const luna = locale(lm, bm)
  luna.alt -= 0.95 * Math.cos(luna.alt * RAD) // la parallasse: la luna vista da qui, non dal centro della Terra
  const el = Math.acos(Math.cos(bm * RAD) * Math.cos((lm - ls) * RAD))
  luna.luce = (1 - Math.cos(el)) / 2
  luna.cresce = giro(lm - ls) < 180
  return { sole, luna }
}

// ── colori ───────────────────────────────────────────────────────────────────────────────────────────────────────
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); k = Math.max(0, Math.min(1, k)); return hex(A.map((v, i) => v + (B[i] - v) * k)) }
const liscio = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const campana = (x, c, l) => Math.exp(-(((x - c) / l) ** 2))
// il cielo per altezza del sole (12.11 rifatto il 29.11 su foto vere della bassa): [gradi, zenit, mezzo, basso, orizzonte].
// Di giorno lo zenit è blu Rayleigh e l'orizzonte biancastro (la foschia della pianura); all'ora d'oro l'orizzonte
// scalda; nell'ora blu lo zenit è indaco e l'orizzonte rosa-arancio; poi il crepuscolo nautico e astronomico.
const CIELO = [
  [-90, '#02040c', '#040817', '#070c20', '#0a1028'],
  [-18, '#040818', '#081029', '#0d1636', '#141d42'],
  [-12, '#081131', '#101c47', '#1b2958', '#2a3563'],
  [-8, '#0f1c4a', '#1f3170', '#3b3f7c', '#6a4f80'],
  [-5, '#1a2c66', '#34498c', '#7a6a9e', '#c27a7e'],
  [-2, '#24397a', '#4f62a0', '#b88aa0', '#f09a6e'],
  [0, '#2c4888', '#6077ad', '#d6a3a0', '#ffb070'],
  [3, '#3a5fa0', '#7f98c4', '#e8c3b0', '#ffd29a'],
  [8, '#3f6fb4', '#86abd8', '#d9dfe4', '#f4e2c4'],
  [20, '#3570bf', '#79a8dc', '#bcd6ec', '#e3ebef'],
  [45, '#2a66bb', '#6b9fd8', '#aaccec', '#d8e6f0'],
  [90, '#2160b8', '#6399d4', '#a2c6ea', '#d2e3ef'],
]
function coloriCielo(alt, sera, lunaLuce) {
  let i = 0
  while (i < CIELO.length - 2 && alt > CIELO[i + 1][0]) i++
  const a = CIELO[i], b = CIELO[i + 1]
  const k = Math.max(0, Math.min(1, (alt - a[0]) / (b[0] - a[0])))
  let [z, m, s, o] = [1, 2, 3, 4].map((j) => mix(a[j], b[j], k))
  // la sera ha più polvere in aria: orizzonte più rosso, il basso più rosa
  const crep = campana(alt, -1, 6)
  if (sera) { o = mix(o, '#ff6a3d', 0.2 * crep); s = mix(s, '#e0849c', 0.14 * crep) }
  // la luna piena schiarisce la notte
  if (lunaLuce > 0) { const n = (1 - liscio(-14, -4, alt)) * lunaLuce * 0.32; z = mix(z, '#1b2a58', n); m = mix(m, '#26386c', n); s = mix(s, '#33457a', n) }
  return [z, m, s, o]
}
// il colore del disco: bianco in alto, giallo, arancio e rosso man mano che la luce attraversa più aria
const coloreSole = (alt) => alt > 30 ? '#fffaf0' : alt > 15 ? mix('#fff1cf', '#fffaf0', (alt - 15) / 15)
  : alt > 6 ? mix('#ffd994', '#fff1cf', (alt - 6) / 9) : alt > 1.5 ? mix('#ffa452', '#ffd994', (alt - 1.5) / 4.5) : mix('#ff5a2a', '#ffa452', Math.max(0, (alt + 1) / 2.5))
// i campi cambiano col mese: [lontano, medio, vicino, solchi] — inverno arato e grano appena nato, primavera verde,
// estate grano maturo e mais, autunno stoppie e terra rovesciata
const STAGIONI = {
  inverno: ['#8d8f6a', '#9c8a62', '#6f7a48', '#806a4c', '#8a8250'],
  primavera: ['#7fa052', '#9bb860', '#5f8f3c', '#8fae55', '#6d9a44'],
  estate: ['#c9ad5c', '#7f9a44', '#d8b965', '#6a8c3a', '#c4a252'],
  autunno: ['#97834f', '#7d6a48', '#8c9450', '#6e5a40', '#a08a56'],
}
const stagione = (doy) => doy < 60 || doy > 334 ? 'inverno' : doy < 152 ? 'primavera' : doy < 244 ? 'estate' : 'autunno'

// ── la geometria del panorama (viewBox 640 × 420) ───────────────────────────────────────────────────────────────
const W = 640, ORIZ = 246, TERRA = 326, FONDO = 388, METRO = 396
const X = (min) => 24 + (min / 1440) * 592
const Y = (alt) => alt >= 0 ? ORIZ - 196 * (Math.min(alt, 75) / 75) ** 0.72 // su: compressa in alto, così d'inverno si vede
  : alt > -4 ? ORIZ + (TERRA + 4 - ORIZ) * (-alt / 4) // dietro i campi: si tuffa
    : TERRA + 4 + (FONDO - TERRA - 14) * Math.min(1, (-alt - 4) / 71)
const f1 = (n) => n.toFixed(1)
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
// 29.11 (foto): texture vere generate a parte, in /assets/studio/vignette/sole/ — la sezione del terreno, i solchi
// dei campi (grigi: il colore lo dà ancora il mese, la foto mette solo il rilievo) e i pioppi scontornati, usati come
// maschera di luminanza (bianco = albero) così il colore resta quello calcolato dall'ora. Il cielo resta calcolato.
const FOTO = '/assets/studio/vignette/sole/'
const PIOPPI = [1536, 412] // pioppi.webp: alberi bianchi su nero, il piede sul bordo basso
// pezzi: [x, piede, larghezza, specchiato, da, a] — da/a ritagliano la striscia in orizzontale (pixel della foto)
function filare(id, pezzi) {
  const [PW, PH] = PIOPPI
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${TERRA}">${pezzi.map(([x, piede, w, spec, da = 0, a = PW]) => {
    const h = w * PH / (a - da)
    return `<g transform="translate(${f1(spec ? x + w : x)} ${f1(piede - h)})${spec ? ' scale(-1 1)' : ''}"><svg width="${f1(w)}" height="${f1(h)}" viewBox="${da} 0 ${a - da} ${PH}" preserveAspectRatio="none" overflow="hidden"><image href="${FOTO}pioppi.webp" width="${PW}" height="${PH}"/></svg></g>`
  }).join('')}</mask>`
}

// la chiocciola (in piedi a sinistra, origine sotto il piede): di giorno col casco, di notte col berretto
function chiocciola(notte) {
  const giri = []
  for (let a = 0; a <= 4.4 * Math.PI; a += 0.25) { const r = 1.2 + a * 1.25; giri.push(`${f1(28 + Math.cos(a) * r)} ${f1(-21 + Math.sin(a) * r)}`) }
  const occhi = notte
    ? '<path d="M57 -40l5 1M70 -41l-4 2" class="s-tratto"/>'
    : '<g class="s-antenne"><path d="M61 -33Q58 -42 59 -50M68 -33Q72 -41 73 -49" class="s-tratto"/><circle cx="59" cy="-51" r="3.4" class="s-occhio"/><circle cx="73" cy="-50" r="3.4" class="s-occhio"/><circle cx="60" cy="-51" r="1.4" fill="#1d3f55"/><circle cx="74" cy="-50" r="1.4" fill="#1d3f55"/></g>'
  const testa = notte
    ? '<path d="M54 -33Q58 -48 72 -40l-2 3Q62 -40 57 -32Z" fill="#c7322f"/><circle cx="76" cy="-38" r="3.2" fill="#fffdf6"/>'
    : '<path d="M56 -33Q64 -46 76 -34Z" fill="#ffd400" stroke="#1d3f55" stroke-width="1.6"/><path d="M53 -33H79" stroke="#1d3f55" stroke-width="2.2" stroke-linecap="round"/><path d="M62 -40h8" stroke="#1d3f55" stroke-width="1.4"/>'
  return `<path d="M-6 1C-4 -6 14 -6 36 -7C46 -8 51 -16 54 -25C56 -32 62 -34 68 -32C75 -30 76 -24 73 -18C70 -10 67 -3 63 -1C59 1 50 2 44 2H-4Z" class="s-corpo"/>
    <path d="M60 -19q5 4 10 0" class="s-tratto"/>${occhi}
    <circle cx="28" cy="-21" r="20" class="s-guscio"/><circle cx="28" cy="-21" r="20" fill="url(#sole-guscio)"/><path d="M${giri.join('L')}" class="s-spira"/>
    <path d="M12 -30q6 -8 14 -10" stroke="#fff6" stroke-width="2.4" fill="none" stroke-linecap="round"/>${testa}`
}

// Mantova vista dal lago (stilizzata, non una mappa): il castello di San Giorgio coi quattro torrioni, il palazzo,
// il campanile di Santa Barbara col tempietto, il Duomo, la cupola di Sant'Andrea con la lanterna, la torre
// dell'Orologio (le lancette segnano l'ora vera), la torre della Gabbia. Tutto in un solo tracciato, così si
// colora e si specchia nel lago in un colpo.
const O = ORIZ
const MANTOVA = [
  // la riva e le mura basse
  `M384 ${O}V${O - 7}h18v-3h6v3h30v-4h4v4h96v-5h40v5h66V${O}Z`,
  // il castello: corpo merlato e quattro torri
  `M404 ${O - 6}V${O - 30}h62V${O - 6}Z`,
  `M400 ${O - 30}V${O - 44}h12V${O - 30}ZM458 ${O - 30}V${O - 44}h12V${O - 30}Z`,
  `M399 ${O - 44}h14v-4h-2v2h-2v-2h-2v2h-2v-2h-2v2h-2v-2h-2zM457 ${O - 44}h14v-4h-2v2h-2v-2h-2v2h-2v-2h-2v2h-2v-2h-2z`,
  `M412 ${O - 30}v-3h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v2h3v-2h2v3z`,
  // il palazzo ducale
  `M466 ${O - 6}V${O - 24}h36V${O - 6}Z`, `M466 ${O - 24}l4 -5h28l4 5z`,
  // Santa Barbara: fusto sottile, cella, tempietto
  `M488 ${O - 29}V${O - 66}h7V${O - 29}Z`, `M487 ${O - 66}h9v-6h-9z`, `M488.5 ${O - 72}q3 -9 6 0z`, `M491 ${O - 81}h1v-4h-1z`,
  // il Duomo e il suo campanile
  `M502 ${O - 6}V${O - 26}l12 -7 12 7V${O - 6}Z`, `M528 ${O - 6}V${O - 52}h9V${O - 6}Z`, `M527 ${O - 52}l5.5 -7 5.5 7z`,
  // Sant'Andrea: navata, tamburo, cupola, lanterna, croce
  `M540 ${O - 6}V${O - 30}l14 -8 14 8V${O - 6}Z`, `M546 ${O - 38}V${O - 52}h22V${O - 38}Z`,
  `M544 ${O - 52}Q545 ${O - 76} 557 ${O - 77}Q569 ${O - 76} 570 ${O - 52}Z`, `M553 ${O - 77}v-8h8v8z`, `M556 ${O - 85}q1 -5 2 0z`, `M556.6 ${O - 92}h.8v-6h-.8zM555 ${O - 95}h4v.8h-4z`,
  // la torre dell'Orologio (col quadrante) e la torre della Gabbia
  `M576 ${O - 6}V${O - 50}h12V${O - 6}Z`, `M575 ${O - 50}l7 -6 7 6z`, `M581.6 ${O - 56}h.8v-5h-.8z`,
  `M598 ${O - 6}V${O - 58}h10V${O - 6}Z`, `M596 ${O - 58}h14v-3h-14z`, `M600 ${O - 61}v-6h6v6z`,
  // case basse verso il lago di sotto
  `M610 ${O - 6}V${O - 16}l6 -4 6 4v-2h12V${O - 6}Z`,
].join('')

// la cascina: casa padronale col coppo, fienile col portico, il pioppo di fianco
const cascina = (x, y) => `M${x} ${y}V${y - 9}l9 -5 9 5V${y}Z M${x + 18} ${y}V${y - 7}h18V${y}Z M${x + 17} ${y - 7}l2 -4h16l2 4z`

function disegnaSVG(s) {
  const { lang, c, cl, adesso, giornata, sera } = s
  const alt = c.altezza
  const lunaSu = cl.luna.alt > 0 ? cl.luna.luce : 0
  const [zenit, mezzo, basso, orizzonte] = coloriCielo(alt, sera, lunaSu)
  const luce = liscio(-9, 7, alt) // 0 notte, 1 giorno
  const piena = liscio(2, 25, alt) // la luce piena di mezza giornata
  const oro = campana(alt, 3, 6) * (alt > -4 ? 1 : 0) // l'ora d'oro, al massimo verso 3°
  const rosa = campana(alt, -2.5, 3.2) // la cintura di Venere: col sole poco sotto l'orizzonte
  const buio = 1 - liscio(-14, -3, alt) // 1 = stelle piene
  const sx = X(adesso), sy = Y(alt)
  const giorno = alt > -0.833
  const col = coloreSole(alt)
  // la luce che prende la terra: notte azzurrina (luna), giorno neutro, ora d'oro calda
  const tinta = (gg, nn) => mix(mix(mix(nn, gg, luce), '#ffae5c', oro * 0.24), '#ffffff', piena * 0.04)
  // la foschia della pianura: ciò che è lontano prende il colore dell'orizzonte
  const lontano = (colore, k) => mix(colore, orizzonte, k)
  const curva = giornata.map(([m, a]) => `${f1(X(m))} ${f1(Y(a))}`).join('L')
  const camp = STAGIONI[stagione(c.giorno)]

  // le stelle: posti fissi, colori veri (azzurre, bianche, gialline, arancio), più fitte in alto
  const r = rnd(808)
  let stelle = ''
  if (buio > 0.02) {
    const tinte = ['#cfdcff', '#f4f6ff', '#fff8ec', '#ffe6c4', '#ffd0a8']
    for (let i = 0; i < 150; i++) {
      const x = r() * W, y = (r() ** 1.5) * (ORIZ - 22), g = r(), tc = tinte[Math.floor(r() * tinte.length)]
      const estinzione = 1 - liscio(ORIZ - 70, ORIZ - 10, y) * 0.8 // vicino all'orizzonte se ne vedono meno
      stelle += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${g > 0.96 ? 1.5 : g > 0.8 ? 1 : g > 0.45 ? 0.7 : 0.45}" fill="${tc}" opacity="${f1((0.25 + g * 0.75) * buio * estinzione)}"/>`
    }
  }
  const brilli = buio > 0.4 ? [[96, 40], [212, 74], [402, 30], [560, 92], [300, 120], [610, 28]].map(([x, y], i) =>
    `<path d="M${x} ${y - 5}l.8 4.2 4.2.8-4.2.8-.8 4.2-.8-4.2-4.2-.8 4.2-.8z" class="lab-sole__brillo" style="--i:${i}"/>`).join('') : ''

  // la luna: fase e posto calcolati; mari e terminatore sfumato
  let luna = ''
  const L = cl.luna
  if (L.alt > -1) {
    const mx = X(((adesso + (cl.sole.ra - L.ra) * 4) % 1440 + 1440) % 1440)
    const my = Math.min(Y(Math.max(L.alt, 0.5)), ORIZ - 6)
    const R = 9, rx = Math.abs(1 - 2 * L.luce) * R
    const lato = `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${f1(rx)} ${R} 0 0 ${L.luce > 0.5 ? 1 : 0} 0 ${-R}Z`
    const chiara = mix('#e9e4d2', '#fbf6e4', 1 - luce)
    luna = `<g transform="translate(${f1(mx)} ${f1(my)})" opacity="${f1(0.45 + 0.55 * (1 - luce))}">
      <circle r="${R * 4.5}" fill="url(#sole-alone-luna)" opacity="${f1(L.luce * (1 - luce))}"/>
      <circle r="${R}" fill="${mix('#2a3358', '#9fb3dc', luce)}" opacity=".35"/>
      <g transform="scale(${L.cresce ? 1 : -1} 1)"><path d="${lato}" fill="${chiara}"/></g>
      <g fill="#a9a48f" opacity=".42"><ellipse cx="-2.6" cy="-3" rx="2.6" ry="2"/><ellipse cx="2.4" cy="-1" rx="2" ry="1.6"/><ellipse cx="1" cy="3.6" rx="1.6" ry="1.2"/><ellipse cx="-4.2" cy="1.8" rx="1.2" ry="1.6"/></g>
      <circle r="${R}" fill="url(#sole-lembo)"/></g>`
  }

  // il sole: un disco vero, bianco in alto e rosso giù, schiacciato dalla rifrazione sull'orizzonte, con l'alone
  const schiaccia = alt < 2 ? f1(0.86 + Math.max(0, alt) * 0.07) : '1'
  const soleDi = giorno || alt > -3 ? `<g transform="translate(${f1(sx)} ${f1(Math.min(sy, ORIZ + 4))})" class="lab-sole__astro">
      <circle r="150" fill="url(#sole-bagliore)"/>
      <circle r="46" fill="url(#sole-alone)"/>
      <g class="lab-sole__raggi" opacity="${f1(0.18 + 0.3 * piena)}">${Array.from({ length: 8 }, (_, i) => `<path d="M0 -12L1.2 -${i % 2 ? 30 : 44}L0 -${i % 2 ? 34 : 52}L-1.2 -${i % 2 ? 30 : 44}Z" transform="rotate(${i * 45 + 22})" fill="url(#sole-raggio)"/>`).join('')}</g>
      <g transform="scale(1 ${schiaccia})"><circle r="8.4" fill="${col}"/><circle r="8.4" fill="url(#sole-disco)"/></g></g>` : ''

  // sotto terra: la tana, il berretto, gli zeta (il sole dorme qui: è una sezione, non una foto)
  const ty = Math.min(Math.max(sy, TERRA + 18), FONDO - 18)
  const soleNotte = giorno ? '' : `<g transform="translate(${f1(sx)} ${f1(ty)})">
      <ellipse rx="27" ry="16" fill="#1a110b"/><ellipse rx="27" ry="16" fill="url(#sole-tana)"/>
      <path d="M-24 10q24 9 48 0v5h-48z" fill="#e9dcc0" opacity=".85"/>
      <circle r="11" fill="#f39a3d"/><circle r="11" fill="url(#sole-disco)"/>
      <path d="M-6 0q2.5 2 5 0M1.5 0q2.5 2 5 0" class="s-tratto-scuro"/><path d="M-2 5q2 1.4 4 0" class="s-tratto-scuro"/>
      <path d="M-12 -4Q-10 -17 4 -15Q14 -13 21 -2L17 0Q11 -8 3 -8Q-6 -8 -9 -2Z" fill="#c7322f"/><circle cx="21" cy="-1" r="3.4" fill="#fffdf6"/>
      <g class="lab-sole__zeta" font-family="Permanent Marker, cursive" fill="#fffdf6"><text x="14" y="-18" font-size="11">z</text><text x="21" y="-26" font-size="14">z</text><text x="29" y="-36" font-size="17">Z</text></g></g>`

  // il cartello «lavori in corso» fa da gnomone: ombra lunga altezza / tan(altezza), girata dall'azimut
  const GX = 300, GY = 304, GH = 50
  let ombra = ''
  if (alt > 0.4) {
    const lung = Math.min(230, GH / Math.tan(alt * RAD))
    const az = cl.sole.az * RAD
    const dx = -Math.sin(az) * lung, dy = Math.min(14, Math.cos(az) * lung * 0.16)
    const op = Math.min(0.42, 0.12 + alt / 60)
    ombra = `<g opacity="${f1(op)}" fill="#1a1408" filter="url(#sole-morbido)"><path d="M${GX - 1.6} ${GY}L${f1(GX + dx * 0.72 - 1)} ${f1(GY + dy * 0.72)}L${f1(GX + dx * 0.72 + 1)} ${f1(GY + dy * 0.72)}L${GX + 1.6} ${GY}Z"/>
      <path d="M${f1(GX + dx * 0.72)} ${f1(GY + dy * 0.72)}l${f1(dx * 0.28 - 7)} ${f1(dy * 0.28)}l14 0z"/></g>`
  }
  const luceCartello = mix('#2b3550', '#fffdf6', luce)
  const cartello = `${ombra}<g transform="translate(${GX} ${GY})">
      <rect x="-1.6" y="-${GH - 10}" width="3.2" height="${GH - 10}" fill="${tinta('#9a9da2', '#2a3040')}"/><rect x="-1.6" y="-${GH - 10}" width="1.1" height="${GH - 10}" fill="#fff" opacity="${f1(0.35 * luce)}"/>
      <path d="M0 -${GH + 12}L14 -${GH - 13}H-14Z" fill="${luceCartello}" stroke="#c4121f" stroke-width="3.2" stroke-linejoin="round"/>
      <g transform="translate(-7 -${GH - 19}) scale(.17)" fill="#161616"><path d="M-6 1C-4 -6 14 -6 36 -7C46 -8 51 -16 54 -25C56 -32 62 -34 68 -32C75 -30 76 -24 73 -18C70 -10 67 -3 63 -1C59 1 50 2 44 2H-4Z"/><circle cx="28" cy="-21" r="20"/><path d="M61 -33Q58 -42 59 -50M68 -33Q72 -41 73 -49" stroke="#161616" stroke-width="5" fill="none"/></g></g>`

  // la città: un solo tracciato, colorato con la foschia e specchiato nel lago
  const citta = lontano(tinta('#6e5a52', '#0b1020'), 0.16 + 0.1 * piena)
  const lato = sx > 500 ? 1 : 0 // il lato illuminato delle torri guarda il sole
  const finestre = (1 - luce) > 0.2 ? [[409, O - 22], [419, O - 14], [433, O - 22], [447, O - 14], [459, O - 22], [471, O - 15], [480, O - 15], [491, O - 40], [507, O - 14], [516, O - 14], [531, O - 36], [548, O - 16], [562, O - 16], [580, O - 30], [602, O - 40], [616, O - 11], [626, O - 11]]
    .map(([x, y], i) => `<rect x="${x}" y="${y}" width="2.2" height="3" fill="#ffcf7a" opacity="${f1((1 - luce) * (i % 3 ? 0.9 : 0.5))}"/>`).join('') : ''
  const lancette = (() => { const h = (adesso / 60) % 12, m = adesso % 60; return `<path d="M582 ${O - 40}l${f1(Math.sin(h / 6 * Math.PI) * 2.2)} ${f1(-Math.cos(h / 6 * Math.PI) * 2.2)}M582 ${O - 40}l${f1(Math.sin(m / 30 * Math.PI) * 3.2)} ${f1(-Math.cos(m / 30 * Math.PI) * 3.2)}" stroke="#1b1b1b" stroke-width=".8" stroke-linecap="round"/>` })()
  const bordiLuce = luce > 0.3 ? `<path d="M${lato ? 466 : 404} ${O - 30}v24M${lato ? 495 : 488} ${O - 66}v37M${lato ? 568 : 546} ${O - 52}v14M${lato ? 588 : 576} ${O - 50}v44M${lato ? 608 : 598} ${O - 58}v52" stroke="${mix('#ffffff', col, 0.6)}" stroke-width="1.1" opacity="${f1(0.22 * luce + 0.25 * oro)}"/>` : ''
  const skyline = `<path id="sole-mantova" d="${MANTOVA}" fill="${citta}"/>${bordiLuce}
    <circle cx="582" cy="${O - 40}" r="3.8" fill="${mix('#efe6cf', '#3a3f58', 1 - luce)}" stroke="${mix('#8a7a5a', '#141828', 1 - luce)}" stroke-width=".6"/>${lancette}${finestre}`

  // i pioppi: tre file a distanze diverse, sempre più velate (la lontana disegnata, le altre due dalla foto), la cascina
  const r2 = rnd(31)
  let fila3 = ''
  for (let x = 6; x < 390; x += 5 + r2() * 7) { const h = 5 + r2() * 6; fila3 += `<ellipse cx="${f1(x)}" cy="${f1(ORIZ - h * 0.7)}" rx="${f1(1.6 + r2() * 1.6)}" ry="${f1(h)}"/>` }
  const filari = filare('sole-fila2', [[8, ORIZ + 1, 56, 0], [62, ORIZ + 1, 58, 1, 0, 1200], [178, ORIZ + 1, 60, 1], [334, ORIZ + 1, 46, 0, 200, 1536]])
    + filare('sole-vicini', [[238, 262, 86, 0, 960, 1536]])
  const cieloLago = mix(basso, orizzonte, 0.5)

  // i campi: bande in prospettiva, più chiare e velate verso l'orizzonte, i solchi verso il punto di fuga
  const bande = [ORIZ + 10, 262, 270, 281, 294, TERRA].map((y, i, a) => i < a.length - 1
    ? `<rect x="0" y="${y}" width="${W}" height="${a[i + 1] - y + 0.5}" fill="${lontano(tinta(camp[i], mix('#141b2c', camp[i], 0.12)), 0.34 - i * 0.07)}"/>` : '').join('')
  let solchi = ''
  for (let x = -600; x <= 1240; x += 26) solchi += `M${f1(330 + (x - 330) * 0.04)} ${ORIZ + 10}L${x} 330`
  const strada = `M318 ${ORIZ + 10}L326 ${ORIZ + 10}L392 330H322Z`
  // i ciuffi d'erba sul ciglio
  const r4 = rnd(5)
  let ciuffi = ''
  for (let x = 2; x < W; x += 4 + r4() * 6) { const h = 3 + r4() * 6; ciuffi += `M${f1(x)} ${TERRA + 1}l${f1(-1 + r4() * 2)} -${f1(h)}M${f1(x + 1.5)} ${TERRA + 1}l${f1(1 + r4())} -${f1(h * 0.7)}` }

  // la sezione del terreno: humus, sottosuolo, ghiaie e sabbie del Po, argilla (foto terreno.webp), la falda in fondo
  const radici = [130, 160, 190, 222, 236].map((x, i) => `M${x} ${TERRA + 2}q${i % 2 ? 6 : -5} 12 ${i % 2 ? -2 : 3} 22M${x} ${TERRA + 9}q8 4 12 12M${x + 1} ${TERRA + 16}q-6 3 -9 9`).join('')

  // la corda: dalla bocca della chiocciola al sole (di giorno) o giù nel buco fino alla tana (di notte)
  const CX = 58, CY = 302, bx = CX + 73 * 1.05, by = CY - 22 * 1.05
  const corda = giorno
    ? `M${f1(bx)} ${f1(by)}Q${f1((bx + sx) / 2)} ${f1(Math.max(by, sy) + 26)} ${f1(sx - 10)} ${f1(sy + 12)}`
    : `M${f1(bx)} ${f1(by)}Q${f1(bx + 12)} ${f1(by + 4)} ${f1(bx + 16)} ${TERRA - 6}L${f1(bx + 16)} ${TERRA + 2}Q${f1(bx + 16)} ${f1(ty - 4)} ${f1(sx - (sx > bx ? 12 : -12))} ${f1(ty)}`

  // la scala delle altezze sul bordo sinistro, incisa come su un quadrante: i gradi veri (la scala non è lineare)
  let scala = ''
  for (const g of [0, 5, 10, 15, 20, 30, 40, 50, 60, 70]) {
    const y = Y(g), lunga = g % 10 === 0
    scala += `<path d="M0 ${f1(y)}h${lunga ? 9 : 5}"/>`
    if (lunga && g > 0) scala += `<text x="11" y="${f1(y + 3)}">${g}°</text>`
  }
  const inkScala = luce > 0.55 ? 'rgba(20,30,55,.6)' : 'rgba(235,240,255,.62)'

  // il metro da sarta: l'ora del giorno, le bandierine di alba, mezzogiorno vero e tramonto, l'ago di adesso
  let tacche = '', fini = '', numeri = ''
  for (let h = 0; h <= 24; h++) {
    const x = X(h * 60)
    tacche += `M${f1(x)} ${METRO - 8}v${h % 6 ? 8 : 11}`
    if (h % 3 === 0) numeri += `<text x="${f1(x)}" y="${METRO + 19}"${h % 6 ? '' : ' class="lab-sole__metro-rosso"'}>${String(h).padStart(2, '0')}</text>`
    if (h < 24) { tacche += `M${f1(X(h * 60 + 30))} ${METRO - 8}v5.5`; for (const q of [10, 20, 40, 50]) fini += `M${f1(X(h * 60 + q))} ${METRO - 8}v3` }
  }
  const bandierina = (m, colore) => `<g transform="translate(${f1(X(m))} ${METRO - 8})"><path d="M0 0V-12" stroke="#161616" stroke-width="1.2"/><path d="M0 -12h9l-3 3 3 3H0z" fill="${colore}"/></g>`
  const ago = `<g class="lab-sole__ago" transform="translate(${f1(sx)} ${METRO - 8})"><path d="M0 -4V30" stroke="#c4121f" stroke-width="2"/><path d="M-5 -9h10l-5 6z" fill="#c4121f"/></g>`
  const scritta = (x, y, testo, rot, cls = '') => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" class="lab-sole__mano ${cls}">${esc(testo)}</text>`

  return `<svg viewBox="0 0 ${W} 420" width="100%" role="img" aria-label="${esc(t(lang, 'titolo'))}">
    <defs>
      <linearGradient id="sole-cielo" x1="0" y1="0" x2="0" y2="${ORIZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${zenit}"/><stop offset=".5" stop-color="${mezzo}"/><stop offset=".84" stop-color="${basso}"/><stop offset="1" stop-color="${orizzonte}"/></linearGradient>
      <radialGradient id="sole-bagliore"><stop offset="0" stop-color="${mix(col, '#ffffff', 0.4)}" stop-opacity="${f1(0.55 * luce + 0.25 * oro)}"/><stop offset=".18" stop-color="${col}" stop-opacity="${f1(0.22 * luce + 0.2 * oro)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
      <radialGradient id="sole-alone"><stop offset=".12" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".3" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
      <radialGradient id="sole-disco" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".25"/><stop offset=".92" stop-color="#b8420a" stop-opacity=".18"/><stop offset="1" stop-color="#7a2a05" stop-opacity=".35"/></radialGradient>
      <linearGradient id="sole-raggio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
      <radialGradient id="sole-alone-luna"><stop offset=".2" stop-color="#e8ecff" stop-opacity=".4"/><stop offset="1" stop-color="#e8ecff" stop-opacity="0"/></radialGradient>
      <radialGradient id="sole-lembo"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>
      <radialGradient id="sole-tana" cx=".5" cy=".45"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
      <radialGradient id="sole-guscio" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1000" stop-opacity=".3"/></radialGradient>
      <radialGradient id="sole-crepuscolo" cx="${f1(sx)}" cy="${ORIZ}" r="330" gradientUnits="userSpaceOnUse" gradientTransform="translate(${f1(sx)} ${ORIZ}) scale(1 .42) translate(${f1(-sx)} ${-ORIZ})"><stop offset="0" stop-color="${mix('#ffb36b', '#ff7a4a', sera ? 0.6 : 0.2)}" stop-opacity="${f1(Math.max(oro, rosa) * 0.75)}"/><stop offset=".45" stop-color="#ff9a7a" stop-opacity="${f1(Math.max(oro, rosa) * 0.22)}"/><stop offset="1" stop-color="#ff9a7a" stop-opacity="0"/></radialGradient>
      <linearGradient id="sole-venere" x1="0" y1="${ORIZ - 52}" x2="0" y2="${ORIZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e6a2b6" stop-opacity="0"/><stop offset=".45" stop-color="#e6a2b6" stop-opacity=".55"/><stop offset=".72" stop-color="#9a86b0" stop-opacity=".35"/><stop offset="1" stop-color="#3d4a80" stop-opacity=".7"/></linearGradient>
      <linearGradient id="sole-venere-lato" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="${sx < W / 2 ? 0.05 : 1}"/><stop offset="1" stop-color="#fff" stop-opacity="${sx < W / 2 ? 1 : 0.05}"/></linearGradient>
      <mask id="sole-venere-m"><rect width="${W}" height="${ORIZ}" fill="url(#sole-venere-lato)"/></mask>
      <linearGradient id="sole-foschia" x1="0" y1="${ORIZ - 70}" x2="0" y2="${ORIZ + 12}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${orizzonte}" stop-opacity="0"/><stop offset=".75" stop-color="${orizzonte}" stop-opacity="${f1(0.25 + 0.3 * luce)}"/><stop offset="1" stop-color="${orizzonte}" stop-opacity="${f1(0.4 + 0.4 * luce)}"/></linearGradient>
      <linearGradient id="sole-lago" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(cieloLago, '#000000', 0.08)}"/><stop offset="1" stop-color="${mix(mezzo, '#000000', 0.28)}"/></linearGradient>
      <linearGradient id="sole-terra" x1="0" y1="${TERRA}" x2="0" y2="${FONDO}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2e2016"/><stop offset=".16" stop-color="#3a2819"/><stop offset=".2" stop-color="#6b4a2e"/><stop offset=".44" stop-color="#7a5836"/><stop offset=".48" stop-color="#8f7d61"/><stop offset=".8" stop-color="#857258"/><stop offset=".84" stop-color="#5d5048"/><stop offset="1" stop-color="#4a3f3a"/></linearGradient>
      <linearGradient id="sole-falda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f7f95" stop-opacity="0"/><stop offset="1" stop-color="#5f7f95" stop-opacity=".45"/></linearGradient>
      <linearGradient id="sole-nastro" x1="0" y1="${METRO - 8}" x2="0" y2="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6dc5a"/><stop offset=".12" stop-color="#f1d34a"/><stop offset=".85" stop-color="#e8c83c"/><stop offset="1" stop-color="#cfae25"/></linearGradient>
      <linearGradient id="sole-puntale" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8a84"/><stop offset=".35" stop-color="#e6e6e0"/><stop offset=".6" stop-color="#b0b0a8"/><stop offset="1" stop-color="#77776f"/></linearGradient>
      <pattern id="sole-grana-terra" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="2" r=".55" fill="#000" opacity=".25"/><circle cx="5" cy="5.5" r=".45" fill="#fff" opacity=".12"/><circle cx="4.5" cy="1" r=".35" fill="#000" opacity=".2"/></pattern>
      <filter id="sole-nuvola" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="4"/></filter>
      <filter id="sole-morbido" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".9"/></filter>
      <clipPath id="sole-su"><rect width="${W}" height="${ORIZ}"/></clipPath>
      <clipPath id="sole-giu"><rect y="${TERRA + 3}" width="${W}" height="${FONDO - TERRA - 3}"/></clipPath>
      <clipPath id="sole-campi"><rect y="${ORIZ + 10}" width="${W}" height="${TERRA - ORIZ - 10}"/></clipPath>
      ${filari}
      <clipPath id="sole-acqua"><rect y="${ORIZ}" width="${W}" height="10.5"/></clipPath>
    </defs>
    <rect width="${W}" height="${ORIZ + 2}" fill="url(#sole-cielo)"/>
    ${rosa > 0.03 ? `<rect y="${ORIZ - 52}" width="${W}" height="54" fill="url(#sole-venere)" mask="url(#sole-venere-m)" opacity="${f1(rosa)}"/>` : ''}
    <rect width="${W}" height="${ORIZ + 2}" fill="url(#sole-crepuscolo)"/>
    ${buio > 0.35 ? `<g opacity="${f1(buio * (1 - lunaSu * 0.6))}"><path d="M-40 30Q200 120 380 70T700 150" stroke="#b9c3f0" stroke-opacity=".07" stroke-width="70" fill="none" filter="url(#sole-nuvola)"/><path d="M-40 40Q200 118 380 74T700 146" stroke="#e2dcff" stroke-opacity=".12" stroke-width="20" fill="none" filter="url(#sole-nuvola)"/><path d="M60 92Q220 128 380 82" stroke="#05060d" stroke-opacity=".16" stroke-width="4" fill="none" filter="url(#sole-morbido)"/></g>` : ''}
    <g>${stelle}</g><g fill="#fffdf6">${brilli}</g>
    ${luna}
    ${nuvole(alt, luce, oro, rosa, sx)}
    <path d="M${curva}" clip-path="url(#sole-su)" class="lab-sole__curva" stroke="${luce > 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(255,240,200,.42)'}"/>
    <g class="lab-sole__scala" stroke="${inkScala}" fill="${inkScala}" stroke-width="1">${scala}</g>
    <rect y="${ORIZ - 70}" width="${W}" height="82" fill="url(#sole-foschia)"/>
    ${soleDi}
    ${luce > 0.6 ? `<g class="lab-sole__uccelli" fill="none" stroke="${mix('#1f2433', basso, 0.25)}" stroke-width="1.1" stroke-linecap="round"><path d="M150 70q3.5 -3.5 7 0q3.5 -3.5 7 0"/><path d="M172 80q3 -2.6 5.5 0q3 -2.6 5.5 0"/><path d="M138 84q2.6 -2.4 5 0q2.6 -2.4 5 0"/></g>` : ''}
    <g fill="${lontano(tinta('#56704a', '#0e1526'), 0.62)}">${fila3}</g>
    <path d="${cascina(132, ORIZ + 1)}" fill="${lontano(tinta('#8a6b58', '#0e1526'), 0.42)}"/>
    <rect width="${W}" height="${ORIZ + 2}" fill="${lontano(tinta('#4a6340', '#0d1424'), 0.4)}" mask="url(#sole-fila2)"/>
    ${giorno ? `<g transform="translate(${f1(sx - 10)} ${f1(sy + 12)})" fill="#c4121f"><path d="M0 0l-6 -4v8zM0 0l6 -4v8z"/><circle r="1.8"/></g>` : ''}
    ${skyline}
    ${(giorno || alt > -2) && alt < 8 ? `<g transform="translate(${f1(sx)} ${f1(Math.min(sy, ORIZ + 4))})" style="mix-blend-mode:screen" opacity="${f1(0.75 * liscio(8, 1, alt) * liscio(-2, 0, alt))}"><circle r="34" fill="url(#sole-alone)"/><circle r="5.5" fill="${col}"/></g>` : ''}
    <rect y="${ORIZ}" width="${W}" height="10.5" fill="url(#sole-lago)"/>
    <g clip-path="url(#sole-acqua)" opacity=".32"><use href="#sole-mantova" transform="translate(0 ${2 * ORIZ}) scale(1 -1)"/></g>
    <path d="M0 ${ORIZ + 3.5}H${W}M0 ${ORIZ + 6.5}H${W}M0 ${ORIZ + 9}H${W}" stroke="${mix(orizzonte, '#ffffff', 0.4)}" stroke-width=".5" stroke-dasharray="14 9 30 6 8 12" opacity="${f1(0.18 + 0.2 * luce)}"/>
    ${giorno && alt < 40 ? `<g fill="${mix(col, '#ffffff', 0.3)}" opacity="${f1(0.3 + oro * 0.5)}">${[0, 1, 2, 3].map((i) => `<rect x="${f1(sx - 11 + i * 2 + (i % 2) * 5)}" y="${f1(ORIZ + 1.5 + i * 2.3)}" width="${16 - i * 3}" height="1" rx=".5"/>`).join('')}</g>` : ''}
    <path d="M0 ${ORIZ + 0.5}H${W}" stroke="rgba(255,255,255,.22)" stroke-width=".7"/>
    ${bande}
    <image href="${FOTO}campi.webp" x="0" y="${ORIZ + 10}" width="${W}" height="${TERRA - ORIZ - 10}" preserveAspectRatio="none" style="mix-blend-mode:soft-light" opacity="${f1(0.18 + 0.67 * luce)}"/>
    <path d="${solchi}" stroke="${luce > 0.4 ? 'rgba(40,30,10,.18)' : 'rgba(150,170,220,.06)'}" stroke-width=".9" fill="none" clip-path="url(#sole-campi)"/>
    <rect y="${ORIZ + 10}" width="${W}" height="20" fill="${orizzonte}" opacity="${f1(0.12 + 0.1 * luce)}"/>
    <path d="${strada}" fill="${tinta('#cdbf98', '#232b40')}"/><path d="M322 ${ORIZ + 10}L326 ${ORIZ + 10}" stroke="#fff" opacity=".3"/>
    <rect y="190" width="${W}" height="73" fill="${tinta('#2f4a2a', '#0a0f1c')}" mask="url(#sole-vicini)"/>
    ${cartello}
    <path d="M0 ${TERRA - 4}Q160 ${TERRA - 8} 320 ${TERRA - 4}T${W} ${TERRA - 4}V${TERRA + 4}H0Z" fill="${tinta(camp[4], '#151d2c')}"/>
    <path d="${ciuffi}" stroke="${tinta(mix(camp[4], '#2f4a1a', 0.45), '#101826')}" stroke-width="1" stroke-linecap="round" fill="none"/>
    <rect y="${TERRA + 3}" width="${W}" height="${FONDO - TERRA - 3}" fill="url(#sole-terra)"/>
    <image href="${FOTO}terreno.webp" x="0" y="${TERRA + 3}" width="${W}" height="${FONDO - TERRA - 3}" preserveAspectRatio="none" opacity=".92"/>
    <rect y="${TERRA + 3}" width="${W}" height="${FONDO - TERRA - 3}" fill="#070a14" opacity="${f1(0.38 * (1 - luce))}"/>
    <rect y="${FONDO - 22}" width="${W}" height="22" fill="url(#sole-falda)"/>
    <path d="M0 ${TERRA + 15}q80 -3 160 1t160 -1 160 2 160 -2M0 ${TERRA + 32}q90 4 180 -1t180 2 160 -2 120 1M0 ${FONDO - 12}q100 -3 200 1t220 -1 220 1" stroke="#1e140c" stroke-width=".8" fill="none" opacity=".45"/>
    <path d="${radici}" stroke="#24170d" stroke-width="1.1" fill="none" opacity=".75"/>
    <path d="M${curva}" clip-path="url(#sole-giu)" class="lab-sole__curva lab-sole__curva--giu"/>
    <g class="lab-sole__lombrico"><path d="M560 ${TERRA + 40}q6 -6 12 0t12 0 10 -2" stroke="#c97a70" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M566 ${TERRA + 38}v3M572 ${TERRA + 40}v3M578 ${TERRA + 38}v3" stroke="#a65a52" stroke-width=".7"/><circle cx="595" cy="${TERRA + 37}" r=".9" fill="#161616"/></g>
    ${soleNotte}
    ${giorno ? scritta(30, TERRA + 27, t(lang, 'turno') + ' →', -2) : `<text x="${f1(sx < 230 ? sx + 30 : sx - 30)}" y="${f1(sx < 230 ? ty + 5 : ty + 18)}" text-anchor="${sx < 230 ? 'start' : 'end'}" class="lab-sole__mano lab-sole__mano--chiara">${sx < 230 ? '← ' : ''}${esc(t(lang, 'tana'))}${sx < 230 ? '' : ' →'}</text>`}
    ${giorno ? '' : `<ellipse cx="${f1(bx + 16)}" cy="${TERRA - 5}" rx="7" ry="2.4" fill="#05070d"/>`}
    <path d="${corda}" class="lab-sole__corda"/>
    <g transform="translate(${CX} ${CY}) scale(1.05)" class="lab-sole__lumaca${giorno ? '' : ' lab-sole__lumaca--dorme'}">${chiocciola(!giorno)}${giorno ? '<g class="lab-sole__fatica" stroke="#fffdf6" stroke-width="1.6" stroke-linecap="round"><path d="M-12 -30l-6 -3M-13 -22h-7M-12 -14l-6 3"/></g><path d="M84 -50q2 4 0 6q-2 -2 0 -6z" fill="#8fd3ff" class="lab-sole__goccia"/>' : ''}</g>
    <rect y="${METRO - 9}" width="${W}" height="${420 - METRO + 9}" fill="url(#sole-nastro)"/>
    <path d="M0 ${METRO - 8.5}H${W}" stroke="#a8861a" stroke-width="1"/><path d="M0 ${METRO - 7.6}H${W}" stroke="#fff6c4" stroke-width=".6" opacity=".8"/>
    <path d="${fini}" stroke="#161616" stroke-width=".6"/>
    <path d="${tacche}" stroke="#161616" stroke-width="1"/>
    <g class="lab-sole__metro">${numeri}</g>
    <rect x="${W - 15}" y="${METRO - 9}" width="15" height="${420 - METRO + 9}" fill="url(#sole-puntale)"/><circle cx="${W - 7.5}" cy="${METRO + 3}" r="1.3" fill="#55554f"/><circle cx="${W - 7.5}" cy="${METRO + 15}" r="1.3" fill="#55554f"/>
    <text x="4" y="${METRO + 19}" class="lab-sole__metro-h">h</text>
    ${bandierina(minutiRoma(c.sorge), '#ff8fa3')}${bandierina(minutiRoma(c.mezzogiorno), '#ffd400')}${bandierina(minutiRoma(c.tramonta), '#ff8a3a')}
    ${ago}
  </svg>`
}

// le nuvole: tre veli di altostrato, accesi dal sole che c'è (bianchi, d'oro, rosa sotto, grigi di notte)
function nuvole(alt, luce, oro, rosa, sx) {
  const sopra = alt > 8 ? '#ffffff' : alt > -1 ? mix('#ffc98e', '#ffffff', (alt + 1) / 9) : alt > -8 ? mix('#5b4f7a', '#ff9e86', (alt + 8) / 7) : '#141c36'
  const sotto = alt > 8 ? '#dfe5ee' : alt > -1 ? '#f08a6a' : alt > -8 ? mix('#3a3560', '#d9707e', (alt + 8) / 7) : '#0c1226'
  const op = alt > -8 ? 0.55 + 0.15 * Math.max(oro, rosa) : 0.5
  const veli = [[110, 116, 130, 7], [300, 150, 170, 6], [520, 96, 110, 5], [440, 176, 90, 4]]
  const rv = rnd(19)
  return `<g opacity="${f1(op)}">${veli.map(([x, y, rx, ry], i) => {
    const vicino = Math.abs(x - sx) < 160 ? 1 : 0
    let fiocchi = ''
    for (let k = 0; k < 5; k++) {
      const dx = (rv() - 0.5) * rx * 1.4, dy = (rv() - 0.5) * ry * 1.2, rr = rx * (0.25 + rv() * 0.3)
      fiocchi += `<ellipse cx="${f1(x + dx)}" cy="${f1(y + dy)}" rx="${f1(rr)}" ry="${f1(ry * (0.5 + rv() * 0.6))}" fill="${sotto}" opacity="${f1(0.4 + 0.08 * i)}"/><ellipse cx="${f1(x + dx + (sx > x ? 6 : -6))}" cy="${f1(y + dy - ry * 0.45)}" rx="${f1(rr * 0.75)}" ry="${f1(ry * 0.35)}" fill="${sopra}" opacity="${f1(0.4 + 0.35 * vicino * luce)}"/>`
    }
    return `<g filter="url(#sole-nuvola)">${fiocchi}</g>`
}).join('')}</g>`
}


export default {
  id: 'sole',
  titolo: { it: 'Orologio solare', en: 'Solar clock' },
  testo: {
    it: 'Quanto è alto il sole in questo momento, quando sorge e quando tramonta: un orologio astronomico calcolato per Mantova, senza guardare fuori.',
    en: 'How high the sun is right now, when it rises and sets: an astronomical clock calculated for Mantova, without looking outside.',
  },
  tecnologie: ['SVG', 'Astronomia NOAA', 'Intl.DateTimeFormat'],
  monta(el, api) {
    const lang = api.lang
    const L = T[lang] || T.en
    el.innerHTML = `<div class="lab-sole">
        <div class="lab-sole__foto">
          <div data-svg></div>
          <div class="lab-sole__nebbia" aria-hidden="true"><i></i><i></i></div>
          <i class="lab-sole__cometa" aria-hidden="true"></i>
          <p class="lab-sole__fumetto" aria-hidden="true" hidden></p>
          <p class="lab-sole__ora" aria-hidden="true"><span>${esc(t(lang, 'trascina'))}</span></p>
          <div class="lab-sole__cursore" role="slider" tabindex="0" aria-label="${esc(t(lang, 'cursore'))}" aria-valuemin="0" aria-valuemax="1439" aria-valuenow="0"></div>
        </div>
        <p class="lab-sole__didascalia" aria-hidden="true">${esc(t(lang, 'pianura'))}</p>
      </div>
      <div class="lab-sole__numeri">
        <span data-k="alba"><i aria-hidden="true">${esc(t(lang, 'andata'))}</i><b data-alba>—</b><em>${esc(t(lang, 'alba'))}</em></span>
        <span data-k="tramonto"><i aria-hidden="true">${esc(t(lang, 'ritorno'))}</i><b data-tramonto>—</b><em>${esc(t(lang, 'tramonto'))}</em></span>
        <span data-k="durata"><i aria-hidden="true">${esc(t(lang, 'validita'))}</i><b data-durata>—</b><em>${esc(t(lang, 'durata'))}</em></span>
        <span data-k="altezza"><i aria-hidden="true">${esc(t(lang, 'quota'))}</i><b data-altezza>—</b><em>${esc(t(lang, 'altezza'))}</em></span>
      </div>
      <aside class="lab-sole__postit" aria-label="${esc(t(lang, 'battute'))}">
        <p class="lab-sole__battuta" aria-live="polite"></p>
        <button type="button" class="lab__bottone lab__bottone--fantasma lab-sole__altra">${esc(t(lang, 'altra'))} ↻</button>
      </aside>
      <p class="lab__nota">${esc(t(lang, 'nota'))}</p>`
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    const foto = el.querySelector('.lab-sole')
    const tela = el.querySelector('.lab-sole__foto')
    const fumetto = el.querySelector('.lab-sole__fumetto')
    const battuta = el.querySelector('.lab-sole__battuta')
    const etichetta = el.querySelector('.lab-sole__ora span')
    const cursore = el.querySelector('.lab-sole__cursore')
    let battute = [], quale = 0, giornataDi = '', giornata = []
    // l'anteprima: null = adesso; altrimenti i minuti di oggi (ora di Roma) che si stanno guardando col metro
    let anteprima = null, faseDi = '', minutoDi = -1

    // ── i suoni: Web Audio sintetizzato, solo dopo un gesto, volume moderato ──
    let ac = null, uscita = null
    const audio = () => {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext
        if (!C) return null
        ac = new C()
        const comp = ac.createDynamicsCompressor()
        uscita = ac.createGain(); uscita.gain.value = 0.2
        uscita.connect(comp); comp.connect(ac.destination)
      }
      if (ac.state === 'suspended') ac.resume()
      return ac
    }
    const rumore = (() => { let b = null; return (a) => { if (b) return b; b = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b } })()
    // il tic del metro: un clic di plastica, più secco sull'ora piena
    const tic = (forte) => {
      const a = audio(); if (!a) return
      const t0 = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
      s.buffer = rumore(a); f.type = 'bandpass'; f.frequency.value = forte ? 1900 : 3400; f.Q.value = 6
      g.gain.setValueAtTime(forte ? 0.9 : 0.45, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + (forte ? 0.05 : 0.025))
      s.connect(f); f.connect(g); g.connect(uscita); s.start(t0, Math.random() * 0.4, 0.06)
    }
    // un tono con inviluppo (per uccelli, campane, gufo)
    const tono = (tipo, f0, f1, t0, dur, vol, curva = 'exp') => {
      const a = ac, o = a.createOscillator(), g = a.createGain()
      o.type = tipo; o.frequency.setValueAtTime(f0, t0)
      if (f1 !== f0) curva === 'exp' ? o.frequency.exponentialRampToValueAtTime(f1, t0 + dur) : o.frequency.linearRampToValueAtTime(f1, t0 + dur)
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      o.connect(g); g.connect(uscita); o.start(t0); o.stop(t0 + dur + 0.02)
      return o
    }
    // il cinguettio dell'alba: frasi di fischi in salita e in discesa, come un pettirosso
    const cinguetta = () => {
      const a = audio(); if (!a) return
      let t0 = a.currentTime + 0.02
      for (let frase = 0; frase < 2; frase++) {
        const n = 3 + Math.floor(Math.random() * 3)
        for (let i = 0; i < n; i++) {
          const base = 2600 + Math.random() * 1800
          tono('sine', base, base * (Math.random() > 0.5 ? 1.5 : 0.7), t0, 0.06 + Math.random() * 0.05, 0.35)
          t0 += 0.08 + Math.random() * 0.06
        }
        t0 += 0.22
      }
    }
    // i grilli: un ronzio a 4,6 kHz modulato a scatti, tre volte
    const grilli = () => {
      const a = audio(); if (!a) return
      const t0 = a.currentTime + 0.02
      for (let k = 0; k < 2; k++) {
        const fr = 4500 + k * 260
        for (let i = 0; i < 4; i++) {
          const ts = t0 + i * 0.42 + k * 0.19
          for (let p = 0; p < 3; p++) tono('sine', fr, fr, ts + p * 0.045, 0.035, 0.14)
        }
      }
    }
    // la campana: parziali inarmoniche di una campana di bronzo (hum, prima, terza minore, quinta, ottava)
    const campanaSuono = (f = 392, vol = 0.32, dur = 2.4) => {
      const a = audio(); if (!a) return
      const t0 = a.currentTime + 0.01
      ;[[0.5, 0.5], [1, 1], [1.183, 0.55], [1.506, 0.4], [2, 0.5], [2.514, 0.22], [3.011, 0.15]].forEach(([k, v]) => tono('sine', f * k, f * k, t0, dur * (1.2 - k * 0.2 + 0.4), vol * v))
    }
    // il gufo dell'ora blu: due «uu» con un po' di vibrato
    const gufo = () => {
      const a = audio(); if (!a) return
      const t0 = a.currentTime + 0.02
      tono('triangle', 410, 380, t0, 0.32, 0.3, 'lin'); tono('triangle', 400, 360, t0 + 0.55, 0.5, 0.26, 'lin')
    }
    // il metro che si riavvolge: un fruscio che sale
    const riavvolgi = () => {
      const a = audio(); if (!a) return
      const t0 = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
      s.buffer = rumore(a); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(700, t0); f.frequency.exponentialRampToValueAtTime(2600, t0 + 0.38)
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42)
      s.connect(f); f.connect(g); g.connect(uscita); s.start(t0, 0, 0.45)
      setTimeout(() => tic(true), 430)
    }
    const ambiente = (fase) => fase === 'notte' ? grilli() : fase === 'blu' ? gufo() : cinguetta()

    const quando = () => {
      if (anteprima == null) return new Date()
      const ora0 = new Date()
      return new Date(ora0.getTime() + (anteprima - minutiRoma(ora0)) * 60000)
    }

    const disegna = () => {
      const c = calcola(quando())
      const adesso = minutiRoma(c.adesso)
      // il giro di oggi, ricalcolato solo quando cambia il giorno
      const chiave = ora(c.sorge) + c.giorno
      if (chiave !== giornataDi) {
        const mezzanotte = c.adesso.getTime() - adesso * 60000
        giornata = []
        for (let m = 0; m <= 1440; m += 12) giornata.push([m, calcola(new Date(mezzanotte + m * 60000)).altezza])
        giornataDi = chiave
      }
      const cl = cielo(c.adesso)
      const mezzo = minutiRoma(c.mezzogiorno)
      const sera = adesso > mezzo
      const alt = c.altezza
      el.querySelector('[data-svg]').innerHTML = disegnaSVG({ lang, c, cl, adesso, giornata, sera })
      el.querySelector('[data-alba]').textContent = ora(c.sorge)
      el.querySelector('[data-tramonto]').textContent = ora(c.tramonta)
      el.querySelector('[data-durata]').textContent = durata(c.durata)
      el.querySelector('[data-altezza]').textContent = `${num(lang, alt)}°`
      const fase = alt < -6 ? 'notte' : alt < -0.833 ? 'blu' : alt < 6 ? 'oro' : 'giorno'
      foto.dataset.fase = fase
      foto.dataset.anteprima = anteprima == null ? '0' : '1'
      api.stato(stato, { notte: t(lang, 'notte'), blu: t(lang, 'oraBlu'), oro: t(lang, 'oraOro'), giorno: t(lang, 'giorno') }[fase], fase === 'notte' ? '' : 'ok')
      // il cursore: dice l'ora che si guarda
      const hhmm = ora(c.adesso)
      cursore.setAttribute('aria-valuenow', String(Math.round(adesso)))
      cursore.setAttribute('aria-valuetext', `${hhmm} · ${num(lang, alt)}°`)
      etichetta.textContent = anteprima == null ? t(lang, 'trascina') : `${hhmm} · ${t(lang, 'anteprima')}`
      // la nebbia: più fitta di notte e all'alba (novembre in pianura), quasi niente a mezzogiorno
      foto.style.setProperty('--sole-nebbia', (0.22 + 0.2 * (1 - liscio(-6, 14, alt))).toFixed(2))
      // il fumetto del sole
      const cima = calcola(c.mezzogiorno).altezza
      const f = L.f
      const testo = fase === 'notte' ? f.notte : fase === 'blu' ? (sera ? f.bluS : f.bluM) : fase === 'oro' ? (sera ? f.oroS : f.oroM)
        : Math.abs(adesso - mezzo) < 40 ? f.cima(`${num(lang, cima, 0)}°`) : sera ? f.scende : f.sale
      const x = 24 + (adesso / 1440) * 592
      const giorno = alt > -0.833
      const y = giorno ? Y(alt) : Math.max(Y(alt), TERRA + 16)
      fumetto.hidden = fase === 'notte'
      fumetto.textContent = testo
      const pc = (x / W) * 100
      const lato = x > W * 0.56 ? 'sx' : 'dx'
      fumetto.style.left = `${pc.toFixed(2)}%`
      fumetto.style.top = `${((Math.max(y, 60) / 420) * 100).toFixed(2)}%`
      // il fumetto non esce mai dalla foto: la larghezza massima è lo spazio che resta da quel lato
      fumetto.style.maxWidth = `calc(${(lato === 'dx' ? 100 - pc : pc).toFixed(1)}% - 34px)`
      fumetto.dataset.lato = lato
      fumetto.dataset.giu = giorno ? '0' : '1'
      // i suoni del cielo che cambia mentre si trascina il metro
      if (anteprima != null) {
        const m = Math.round(adesso)
        if (minutoDi >= 0 && m !== minutoDi) {
          const da = Math.min(m, minutoDi), a = Math.max(m, minutoDi)
          const passa = (k) => da < k && k <= a
          const quarti = Math.floor(a / 15) - Math.floor(da / 15)
          if (passa(Math.round(mezzo))) campanaSuono(392, 0.3)
          else if (quarti > 0) tic(Math.floor(a / 60) !== Math.floor(da / 60))
          if (faseDi && fase !== faseDi) {
            if (fase === 'notte') grilli()
            else if (fase === 'blu' && faseDi === 'notte') gufo()
            else if ((fase === 'oro' && faseDi === 'blu') || (fase === 'giorno' && faseDi === 'oro')) cinguetta()
          }
        }
        minutoDi = m
      } else minutoDi = -1
      faseDi = fase
      if (anteprima != null) return // le battute parlano di adesso, non dell'anteprima
      // le battute: prima quella che c'entra con adesso
      const B = L.b
      const domani = calcola(new Date(c.adesso.getTime() + 864e5)).durata
      const diff = Math.round((domani - c.durata) / 60000)
      const minuti = (n) => lang === 'it' ? `${n} ${n === 1 ? 'minuto' : 'minuti'}` : `${n} ${n === 1 ? 'minute' : 'minutes'}`
      const pct = `${Math.round(cl.luna.luce * 100)}%`
      const lista = []
      if (fase === 'notte') lista.push(B.dorme(ora(calcola(new Date(c.adesso.getTime() + (sera ? 864e5 : 0))).sorge)), B.sotto(`${num(lang, -alt)}°`))
      if (fase === 'blu') lista.push(B.blu)
      if (fase === 'oro') lista.push(B.oro)
      if (fase === 'giorno' && alt > 0.4) lista.push(B.ombra(num(lang, 1 / Math.tan(alt * RAD))))
      lista.push(B.tramonto(ora(c.tramonta), ora(new Date(c.tramonta.getTime() - 60000))))
      lista.push(diff <= -1 ? B.meno(minuti(-diff)) : diff >= 1 ? B.piu(minuti(diff)) : B.fermo)
      if (cl.luna.alt > 0) lista.push(cl.luna.cresce ? B.lunaSu(pct) : B.lunaGiu(pct))
      lista.push(B.mezzogiorno(ora(c.mezzogiorno)), B.giorno(durata(c.durata)), B.nebbia)
      if (lista.join() !== battute.join()) { battute = lista; quale = 0; battuta.textContent = battute[0] }
    }
    const altra = () => {
      if (!battute.length) return
      campanaSuono(1318, 0.16, 1.1) // il campanello da banco
      quale = (quale + 1) % battute.length
      battuta.textContent = battute[quale]
      battuta.classList.remove('lab-sole__battuta--nuova')
      void battuta.offsetWidth
      battuta.classList.add('lab-sole__battuta--nuova')
    }

    // ── il metro si trascina: si guarda il cielo di un'altra ora di oggi, poi si torna ad adesso ──
    let quadro = 0, ritorno = 0, presa = null
    const ridisegna = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; disegna() }) }
    const minutoDa = (ev) => {
      const r = tela.getBoundingClientRect()
      const vx = ((ev.clientX - r.left) / r.width) * W
      return Math.max(0, Math.min(1439, ((vx - 24) / 592) * 1440))
    }
    const torna = () => {
      cancelAnimationFrame(ritorno)
      if (anteprima == null) return
      riavvolgi()
      const da = anteprima, a = minutiRoma(new Date()), t0 = performance.now(), dur = api.reduced?.() ? 0 : 520
      const passo = (ts) => {
        const k = dur ? Math.min(1, (ts - t0) / dur) : 1
        const e = 1 - (1 - k) ** 3
        anteprima = da + (a - da) * e
        minutoDi = Math.round(anteprima) // niente tic durante il riavvolgimento
        if (k < 1) { disegna(); ritorno = requestAnimationFrame(passo) } else { anteprima = null; disegna() }
      }
      ritorno = requestAnimationFrame(passo)
    }
    const giu = (ev) => {
      if (ev.button > 0) return
      cancelAnimationFrame(ritorno)
      audio()
      presa = { id: ev.pointerId, x: ev.clientX, mosso: false }
      cursore.setPointerCapture?.(ev.pointerId)
    }
    const muovi = (ev) => {
      if (!presa || ev.pointerId !== presa.id) return
      if (!presa.mosso && Math.abs(ev.clientX - presa.x) < 6) return
      presa.mosso = true
      anteprima = minutoDa(ev)
      ridisegna()
    }
    const su = (ev) => {
      if (!presa || ev.pointerId !== presa.id) return
      const era = presa
      presa = null
      if (era.mosso) torna()
      else ambiente(foto.dataset.fase) // un tocco senza trascinare: il suono dell'ora che c'è
    }
    const tasto = (ev) => {
      const passi = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 60, PageDown: -60 }
      if (ev.key in passi) {
        ev.preventDefault(); cancelAnimationFrame(ritorno); audio()
        const base = anteprima ?? minutiRoma(new Date())
        anteprima = Math.max(0, Math.min(1439, base + passi[ev.key]))
        disegna()
      } else if (ev.key === 'Home' || ev.key === 'Escape') {
        if (anteprima != null) { ev.preventDefault(); torna() }
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault(); ambiente(foto.dataset.fase)
      }
    }
    const via = () => { if (anteprima != null && !presa) torna() }
    cursore.addEventListener('pointerdown', giu)
    cursore.addEventListener('pointermove', muovi)
    cursore.addEventListener('pointerup', su)
    cursore.addEventListener('pointercancel', su)
    cursore.addEventListener('keydown', tasto)
    cursore.addEventListener('blur', via)

    const bottone = el.querySelector('.lab-sole__altra')
    bottone.addEventListener('click', altra)
    disegna()
    const timer = setInterval(() => { if (!document.hidden && anteprima == null) disegna() }, 60_000)
    const vis = () => { if (!document.hidden && anteprima == null) disegna() }
    document.addEventListener('visibilitychange', vis)
    // le animazioni CSS si fermano quando il foglio non si vede
    const smetti = api.quandoVisibile?.(foto, (si) => { foto.dataset.fermo = si ? '0' : '1' })
    return () => {
      clearInterval(timer)
      cancelAnimationFrame(quadro); cancelAnimationFrame(ritorno)
      document.removeEventListener('visibilitychange', vis)
      bottone.removeEventListener('click', altra)
      cursore.removeEventListener('pointerdown', giu)
      cursore.removeEventListener('pointermove', muovi)
      cursore.removeEventListener('pointerup', su)
      cursore.removeEventListener('pointercancel', su)
      cursore.removeEventListener('keydown', tasto)
      cursore.removeEventListener('blur', via)
      smetti?.()
      if (ac) { try { ac.close() } catch {} ac = null }
    }
  },
}

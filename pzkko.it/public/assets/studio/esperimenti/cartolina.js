// 05 Cartolina viva, rifatta il 3.12.2026 nello stile del muro.
//
// Una cartolina illustrata 1200 × 630 costruita adesso coi dati veri di api.adesso(). È impaginata come una
// cartolina vera: a sinistra il lato della figura («Saluti da PZKKO» a lettere grandi, dentro la copertina del
// brano, la chiocciola sul muretto e il nastro con lo stato), a destra il retro con la sua intestazione stampata,
// il francobollo dentellato con l'avatar, il timbro postale con la data e l'ora vere, la riga che divide il
// messaggio dall'indirizzo, il messaggio scritto a mano e le righe dell'indirizzo, vuote per chi la spedisce.
//
// Nel messaggio vanno solo dati: luogo e data, il messaggio di stato, il gioco, il brano con l'artista, la firma.
// Niente battute, niente prezzi o indirizzi inventati, niente «dal vivo».
//
// La chiocciola è quella del regime standard (comuni.js): le pose stampate in /art/chiocciola/, scelte da
// sceneDi() coi dati veri; se le scene vere sono più d'una, nell'anteprima girano. Nello SVG sta come <image>.
//
// Si scarica in SVG o PNG e si condivide col foglio di condivisione. Il PNG si fa da un canvas che disegna lo SVG
// come immagine: lì dentro i font e le immagini della pagina non arrivano, quindi lo SVG «da file» porta con sé i
// suoi @font-face (i woff2 del sito come data URL) e tutte le immagini come data URL: avatar, copertina, chiocciola,
// cartoncino. Così il PNG è uguale a quello che si vede.
import { esc, ferma, ora as oraIt, notte, semi, caso } from '../utils.js'
import { mescola, luminanza } from '../colori.js'
import { sceneDi, nomeStato, tonoStato, CARTELLA } from '../comuni.js'

const T = {
  it: {
    formato: '1200 × 630',
    preparo: 'preparo…',
    scaricata: 'scaricata',
    condivisa: 'condivisa',
    errore: 'non riuscita',
    svg: 'Scarica SVG',
    png: 'Scarica PNG',
    condividi: 'Condividi',
    ufficio: 'in ufficio',
    giro: 'in giro',
    saluti: 'Saluti da',
    cartolina: 'CARTOLINA POSTALE',
    luogoTimbro: { ufficio: 'UFFICIO', giro: 'IN GIRO' },
    mesi: ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'],
    etichetta: (s) => `Cartolina: ${s}`,
  },
  en: {
    formato: '1200 × 630',
    preparo: 'preparing…',
    scaricata: 'downloaded',
    condivisa: 'shared',
    errore: 'failed',
    svg: 'Download SVG',
    png: 'Download PNG',
    condividi: 'Share',
    ufficio: 'at the office',
    giro: 'out and about',
    saluti: 'Greetings from',
    cartolina: 'POST CARD',
    luogoTimbro: { ufficio: 'OFFICE', giro: 'ON THE ROAD' },
    mesi: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
    etichetta: (s) => `Postcard: ${s}`,
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]

// ── i font del muro: in pagina li dà /games/pzk-stile.css, nel file vanno dentro come data URL ──────────────────────
const FONTI = [
  ['Anton', '/fonts/anton.woff2'],
  ['Special Elite', '/fonts/special-elite.woff2'],
  ['Permanent Marker', '/fonts/permanent-marker.woff2'],
]
const F = {
  fa: 'Anton, Impact, \'Arial Narrow\', sans-serif',
  mac: '\'Special Elite\', \'Courier New\', monospace',
  marker: '\'Permanent Marker\', \'Comic Sans MS\', cursive',
}
// il cartoncino vero (fibre, macchie d'umido, bordi bruniti): un webp fatto una volta, dentro lo SVG come data URL
const CARTONCINO = '/assets/studio/vignette/cartolina/carta.webp'
// i colori del muro (pzk-stile.css); la carta del cartoncino resta la sua
const INK = '#161616', ROSSO = '#b3121f', PENNA = '#1446a0', GIALLO = '#ffd400', ARANCIO = '#c96a00'
const FOGLIETTO = '#fffdf6', POSTIT = '#fff1a1', NASTRO = '#eadeb6', CARTA = '#f1e6cd'
// senza musica la figura prende i colori del muro invece di quelli di una copertina
const MURO = [ARANCIO, PENNA, GIALLO, POSTIT, INK]
// le spie, come quelle di comuni.css (.st-spia), disegnate dentro lo SVG
const SPIE = {
  verde: ['#9cf2b8', '#23864a', '#0d4425'],
  giallo: ['#ffe59a', '#c96a00', '#6b3500'],
  rosso: ['#ff9ba1', '#b3121f', '#5d0810'],
  spento: ['#cfcabd', '#8e887c', '#5d584f'],
}
const GIRO = 6000 // ogni quanto, se le scene vere sono più d'una, la chiocciola cambia posa nell'anteprima

const suCarta = (fondo) => (luminanza(fondo) > 0.45 ? INK : FOGLIETTO)

const cacheImg = new Map()
async function dataUrl(url, tipo = 'image/png') {
  if (!url) return null
  if (cacheImg.has(url)) return cacheImg.get(url)
  const p = (async () => {
    const r = await fetch(url, { cache: 'force-cache' })
    if (!r.ok) throw new Error(`${r.status}`)
    const b = await r.blob()
    return await new Promise((res, rej) => {
      const fr = new FileReader()
      fr.onload = () => res(String(fr.result))
      fr.onerror = () => rej(fr.error)
      fr.readAsDataURL(b.type && b.type !== 'application/octet-stream' ? b : new Blob([b], { type: tipo }))
    })
  })().catch(() => null)
  cacheImg.set(url, p)
  if (cacheImg.size > 24) cacheImg.delete(cacheImg.keys().next().value)
  return p
}

// le misure dei testi servono coi font veri: si aspetta che la pagina li abbia (al massimo due secondi e mezzo)
let fontiPagina = null, fontiFatti = false
const fontiInPagina = () => (fontiPagina ||= (async () => {
  if (!document.fonts) return
  await Promise.race([
    Promise.all(FONTI.map(([fam]) => document.fonts.load(`30px "${fam}"`).catch(() => null))),
    new Promise((r) => setTimeout(r, 2500)),
  ])
})().catch(() => {}))

let fontiFile = null
const fontiPerFile = () => (fontiFile ||= Promise.all(FONTI.map(async ([fam, url]) => {
  const d = await dataUrl(url, 'font/woff2')
  return d ? `@font-face{font-family:"${fam}";src:url(${d}) format("woff2");font-display:block}` : ''
})).then((a) => a.join('')))

// la grana della carta: un quadratino di rumore fatto una volta, come PNG (vale in pagina e nel file)
let grana = ''
function granaCarta() {
  if (grana) return grana
  try {
    const n = 140, c = document.createElement('canvas')
    c.width = c.height = n
    const x = c.getContext('2d'), img = x.createImageData(n, n), r = caso(semi('carta'))
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r()
      const scuro = v < 0.5
      img.data[i] = scuro ? 70 : 255; img.data[i + 1] = scuro ? 50 : 250; img.data[i + 2] = scuro ? 25 : 235
      img.data[i + 3] = Math.round((scuro ? v * 2 : (v - 0.5) * 2) ** 3 * 60)
    }
    x.putImageData(img, 0, 0)
    grana = c.toDataURL('image/png')
  } catch { grana = '' }
  return grana
}

// le misure dei testi, coi font veri quando ci sono
let tela = null
const ctxFont = (font) => { tela ||= document.createElement('canvas').getContext('2d'); tela.font = font; return tela }
const larga = (testo, font) => ctxFont(font).measureText(testo).width
const taglia = (testo, font, max) => {
  const s = String(testo || '')
  if (larga(s, font) <= max) return s
  let a = s
  while (a.length > 1 && larga(`${a}…`, font) > max) a = a.slice(0, -1)
  return `${a.trimEnd()}…`
}
/** A capo con le misure vere; se le righe non bastano, l'ultima si taglia coi puntini. */
function fitta(testo, font, max, n) {
  const parole = String(testo || '').split(/\s+/).filter(Boolean)
  const out = []
  let riga = ''
  for (const p of parole) {
    const prova = riga ? `${riga} ${p}` : p
    if (!riga || larga(prova, font) <= max) riga = prova
    else { out.push(riga); riga = p }
  }
  if (riga) out.push(riga)
  const giuste = out.map((r) => taglia(r, font, max))
  if (giuste.length <= n) return giuste
  const resto = out.slice(n - 1).join(' ')
  return [...giuste.slice(0, n - 1), taglia(`${resto}`, font, max).replace(/…?$/, '…')]
}
/** Un testo che non deve uscire dal suo spazio: se è più largo di `max`, si stringe (textLength) invece di sbordare. */
const stringi = (testo, font, max) => (larga(String(testo || ''), font) > max ? `textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '')

const luogo = (a, lang) => (a.luogo === 'ufficio' ? t(lang, 'ufficio') : a.luogo === 'giro' ? t(lang, 'giro') : '')
const nomeDi = (a) => a.p?.discord_user?.global_name || a.p?.discord_user?.username || 'pzkko'
const maiuscola = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** Data e ora di Roma, nei pezzi che servono al timbro e al messaggio. */
function quandoDi(quando, lang) {
  const pz = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', day: '2-digit', month: 'numeric', year: 'numeric' })
    .formatToParts(quando).map((p) => [p.type, p.value]))
  return {
    timbro: `${pz.day} ${t(lang, 'mesi')[+pz.month - 1]} ${pz.year}`,
    scritta: `${+pz.day}${lang === 'it' ? '.' : '/'}${pz.month}${lang === 'it' ? '.' : '/'}${pz.year}`,
    anno: pz.year,
    ora: oraIt(quando, lang),
  }
}

/** Il tempo del brano scritto sulla polaroid: passato / totale. */
const tempoBrano = (m, adesso) => (m?.inizio && m?.fine && m.fine > m.inizio
  ? `${ferma(Math.min(m.fine - m.inizio, Math.max(0, adesso - m.inizio)))} / ${ferma(m.fine - m.inizio)}`
  : '')

/** I colori della figura dai cinque della copertina (o dal muro, senza musica); di notte il cielo si scurisce. */
function tinte(colori, conMusica, sera) {
  const base = conMusica && colori.length ? colori : MURO
  const ord = [...base].sort((x, y) => luminanza(x) - luminanza(y))
  let scuro = ord[0], chiaro = ord[ord.length - 1]
  if (luminanza(scuro) > 0.08) scuro = mescola(scuro, INK, 0.55)
  if (luminanza(chiaro) < 0.45) chiaro = mescola(chiaro, FOGLIETTO, 0.6)
  const vivo = base[0], vivo2 = base[1] || base[0]
  return {
    scuro, chiaro, vivo,
    cieloSu: sera ? mescola(scuro, PENNA, 0.3) : mescola(chiaro, FOGLIETTO, 0.25),
    cieloGiu: sera ? mescola(vivo, scuro, 0.5) : mescola(vivo, chiaro, 0.3),
    franco: mescola(vivo, '#ffffff', 0.12),
    palazzi: mescola(scuro, vivo2, 0.18),
  }
}

// ── i pezzi disegnati ──────────────────────────────────────────────────────────────────────────────────────────────
// la nota musicale, disegnata (non è una scritta): sta davanti al titolo del brano
const nota = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="7" ry="5.2" transform="rotate(-20)" fill="${PENNA}"/><path d="M6 -2 V-30 Q 14 -26 18 -18" fill="none" stroke="${PENNA}" stroke-width="3" stroke-linecap="round"/></g>`

/** I palazzi di periferia dietro le lettere, con le finestre accese se pzkko c'è. */
function periferia(x0, x1, base, colore, accese, sera) {
  const r = caso(semi('periferia'))
  let x = x0 - 6, out = ''
  while (x < x1) {
    const w = 34 + Math.floor(r() * 42), h = 50 + Math.floor(r() * 74)
    out += `<rect x="${x}" y="${base - h}" width="${w}" height="${h + 2}" fill="${colore}"/>`
    if (r() < 0.45) out += `<path d="M${x + w * 0.6} ${base - h} v-${12 + Math.floor(r() * 14)} m-6 4 h12" stroke="${colore}" stroke-width="2.4" fill="none"/>`
    for (let fy = base - h + 10; fy < base - 10; fy += 14) {
      for (let fx = x + 6; fx < x + w - 8; fx += 11) {
        const on = r() < (accese ? (sera ? 0.5 : 0.3) : 0.05)
        out += `<rect x="${fx}" y="${fy}" width="5" height="7" fill="${on ? GIALLO : '#000'}" opacity="${on ? 0.95 : 0.22}"/>`
      }
    }
    x += w + Math.floor(r() * 4)
  }
  return out
}

const nuvola = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${FOGLIETTO}" opacity=".92"><circle cx="0" cy="0" r="18"/><circle cx="22" cy="-10" r="24"/><circle cx="48" cy="-2" r="19"/><rect x="-6" y="-2" width="60" height="18" rx="9"/></g>`

/**
 * La cartolina intera. `d` sono i dati già pronti: `mascotte` è l'immagine della posa (un indirizzo nell'anteprima,
 * un data URL nel file). `perFile` = lo SVG che si scarica, coi font dentro.
 */
function svg(d, perFile = false) {
  const { a, lang, c, avatar, arte, fontiCss, posa, mascotte } = d
  const quando = new Date()
  const q = quandoDi(quando, lang)
  // il bordo del cartoncino: angoli arrotondati e consumati (ognuno a modo suo), una piega sull'angolo in basso a destra
  const sagoma = 'M15 0 H1188 Q1200 0 1200 11 V614 Q1200 630 1185 630 H10 Q0 630 0 619 V318 l1.4 -3 l-1.4 -3 V15 Q0 0 15 0 Z'
  const m = a.track
  const lg = luogo(a, lang)
  const stato = nomeStato(a.status, lang)
  const nome = nomeDi(a)
  const sera = notte()
  const id = (n) => `cart-${n}`
  const P = { x: 28, y: 28, w: 636, h: 574 }

  // ── il lato della figura ──
  const rays = Array.from({ length: 22 }, (_, i) => {
    const a0 = (i / 22) * Math.PI * 2, a1 = a0 + Math.PI / 22, R = 900, cx = 346, cy = 560
    return i % 2 ? '' : `<path d="M${cx} ${cy} L${(cx + R * Math.cos(a0)).toFixed(0)} ${(cy + R * Math.sin(a0)).toFixed(0)} L${(cx + R * Math.cos(a1)).toFixed(0)} ${(cy + R * Math.sin(a1)).toFixed(0)} Z"/>`
  }).join('')
  const astro = sera
    ? `<g><circle cx="574" cy="112" r="34" fill="${POSTIT}"/><circle cx="590" cy="100" r="30" fill="${c.cieloSu}"/>${[[470, 70], [520, 150], [612, 176], [430, 128], [640, 66]].map(([x, y], i) => `<path d="M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6} Z" fill="${FOGLIETTO}" opacity="${0.6 + (i % 3) * 0.15}"/>`).join('')}</g>`
    : `<g><circle cx="578" cy="114" r="62" fill="${GIALLO}" opacity=".3"/><circle cx="578" cy="114" r="42" fill="${GIALLO}" stroke="${ARANCIO}" stroke-width="3"/></g>`
  const W = 552, X = 56, BASE = 392, FS = 236
  const saluti = t(lang, 'saluti')
  const fsSal = Math.max(40, Math.min(60, Math.floor(60 * 420 / (larga(saluti, `60px ${F.marker}`) || 420))))
  const lettere = (extra) => `<text x="${X}" y="${BASE}" font-family="${F.fa}" font-size="${FS}" textLength="${W}" lengthAdjust="spacingAndGlyphs" ${extra}>PZKKO</text>`
  const estruso = Array.from({ length: 9 }, (_, i) => `<g transform="translate(${(9 - i) * 1.4} ${(9 - i) * 1.6})">${lettere(`fill="${c.scuro}" stroke="${c.scuro}" stroke-width="10" stroke-linejoin="round"`)}</g>`).join('')
  const dentro = m && arte
    ? `<pattern id="${id('dentro')}" patternUnits="userSpaceOnUse" x="${X}" y="${BASE - 380}" width="${W}" height="${W}"><image href="${arte}" width="${W}" height="${W}" preserveAspectRatio="xMidYMid slice"/></pattern>`
    : `<pattern id="${id('dentro')}" patternUnits="userSpaceOnUse" x="${X}" y="${BASE - 210}" width="84" height="84"><rect width="84" height="84" fill="#8c8a86"/>${avatar ? `<image href="${avatar}" width="84" height="84"/>` : `<path d="M0 8 H64 M0 24 H64 M0 40 H64 M0 56 H64" stroke="#6d6b68" stroke-width="3"/>`}</pattern>`

  // il nastro con lo stato e il luogo, e la spia dello stato
  const fNastro = `28px ${F.fa}`
  const testoNastro = `${stato}${lg ? `, ${lg}` : ''}`.toUpperCase()
  let tw = larga(testoNastro, fNastro) || testoNastro.length * 13
  const maxNastro = 360
  const tl = tw > maxNastro ? maxNastro : 0
  if (tl) tw = maxNastro
  const NW = Math.max(250, tw + 76), NCX = 262, NCY = 398, NL = NCX - NW / 2, NR = NCX + NW / 2
  const rossoScuro = mescola(ROSSO, INK, 0.35), rossoOmbra = mescola(ROSSO, INK, 0.65)
  const nastro = `<g>
    <path d="M${NL - 38} ${NCY - 10} H${NL + 12} V${NCY + 34} H${NL - 38} L${NL - 22} ${NCY + 12} Z" fill="${rossoScuro}"/>
    <path d="M${NR + 38} ${NCY - 10} H${NR - 12} V${NCY + 34} H${NR + 38} L${NR + 22} ${NCY + 12} Z" fill="${rossoScuro}"/>
    <path d="M${NL} ${NCY + 23} L${NL + 12} ${NCY + 34} V${NCY + 23} Z M${NR} ${NCY + 23} L${NR - 12} ${NCY + 34} V${NCY + 23} Z" fill="${rossoOmbra}"/>
    <rect x="${NL}" y="${NCY - 23}" width="${NW}" height="46" fill="${ROSSO}"/>
    <path d="M${NL} ${NCY - 17} H${NR} M${NL} ${NCY + 17} H${NR}" stroke="${FOGLIETTO}" stroke-opacity=".45" stroke-width="1.4" stroke-dasharray="6 5"/>
    <circle cx="${NCX - tw / 2 - 12}" cy="${NCY}" r="10.5" fill="${FOGLIETTO}"/>
    <circle cx="${NCX - tw / 2 - 12}" cy="${NCY}" r="8" fill="url(#${id('spia')})" stroke="${INK}" stroke-opacity=".3" stroke-width="1"/>
    <text x="${NCX + 10}" y="${NCY + 11}" text-anchor="middle" font-family="${F.fa}" font-size="28" fill="${FOGLIETTO}" letter-spacing=".5" ${tl ? `textLength="${tl - 20}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(testoNastro)}</text>
  </g>`
  const [s1, s2, s3] = SPIE[tonoStato(a.status)] || SPIE.spento
  const spia = `<radialGradient id="${id('spia')}" cx=".34" cy=".28" r=".75"><stop offset="0" stop-color="${s1}"/><stop offset=".58" stop-color="${s2}"/><stop offset="1" stop-color="${s3}"/></radialGradient>`

  // la chiocciola del regime standard, seduta sul muretto
  const chiocciola = mascotte
    ? `<image class="cart-mascotte" href="${mascotte}" x="34" y="418" width="204" height="138" preserveAspectRatio="xMidYMax meet" data-scena="${esc(posa)}"/>`
    : ''

  // la polaroid attaccata: la copertina del brano, col tempo scritto a mano (solo se c'è un brano)
  const tempo = tempoBrano(m, +quando)
  const polaroid = m ? `<g transform="translate(474 372) rotate(7)">
    <g filter="url(#${id('ombra')})"><rect width="178" height="216" fill="${FOGLIETTO}"/></g>
    <rect x="10" y="10" width="158" height="158" fill="${c.scuro}"/>
    ${arte ? `<image href="${arte}" x="10" y="10" width="158" height="158" preserveAspectRatio="xMidYMid slice"/>` : ''}
    <rect x="10" y="10" width="158" height="158" fill="url(#${id('lucida')})"/>
    ${tempo ? `<text x="89" y="202" text-anchor="middle" font-family="${F.marker}" font-size="22" fill="${PENNA}" data-tempo="1" ${stringi(tempo, `22px ${F.marker}`, 150)}>${esc(tempo)}</text>` : ''}
    <rect x="-18" y="-10" width="62" height="22" transform="rotate(-32 12 0)" fill="${NASTRO}" fill-opacity=".85"/>
    <rect x="140" y="-12" width="62" height="22" transform="rotate(28 170 0)" fill="${NASTRO}" fill-opacity=".85"/>
  </g>` : ''

  const fronte = `<g>
    <rect x="18" y="18" width="656" height="594" rx="5" fill="${FOGLIETTO}" opacity=".78"/>
    <g clip-path="url(#${id('pannello')})">
      <rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="url(#${id('cielo')})"/>
      <g fill="#ffffff" opacity=".13">${rays}</g>
      ${astro}
      ${nuvola(84, 206, 1.1)}${nuvola(420, 168, 0.8)}
      <g>${periferia(P.x, P.x + P.w, 548, c.palazzi, a.online, sera)}</g>
      <rect x="${P.x}" y="546" width="${P.w}" height="60" fill="#cfc4ae"/>
      <g stroke="#9c917c" stroke-width="1.4">${Array.from({ length: 8 }, (_, i) => `<path d="M${P.x} ${552 + i * 7} H${P.x + P.w}"/>`).join('')}</g>
      <rect x="${P.x}" y="544" width="${P.w}" height="5" fill="#8f846f"/>
      <rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="url(#${id('lino')})"/>
      <g transform="translate(-3 4)" opacity=".35"><g transform="rotate(-6 66 112)"><text x="66" y="112" font-family="${F.marker}" font-size="${fsSal}" fill="${c.scuro}">${esc(saluti)}</text></g></g>
      <g transform="rotate(-6 66 112)"><text x="66" y="112" font-family="${F.marker}" font-size="${fsSal}" fill="${FOGLIETTO}" stroke="${c.scuro}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(saluti)}</text></g>
      <g transform="rotate(-3 332 300)">
        ${estruso}
        ${lettere(`fill="url(#${id('dentro')})" stroke="${FOGLIETTO}" stroke-width="13" stroke-linejoin="round" paint-order="stroke"`)}
        ${m && arte ? lettere(`fill="${c.chiaro}" opacity=".22"`) : lettere(`fill="${c.vivo}" opacity=".22"`)}
        ${lettere(`fill="url(#${id('lucido')})"`)}
        ${lettere(`fill="none" stroke="${c.scuro}" stroke-width="3" stroke-opacity=".75"`)}
      </g>
      ${nastro}
      ${chiocciola}
      <rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="url(#${id('retino')})" pointer-events="none"/>
      ${d.carta ? `<image href="${d.carta}" x="0" y="0" width="1200" height="630" preserveAspectRatio="none" opacity=".42" style="mix-blend-mode:multiply" pointer-events="none"/>` : ''}
    </g>
    <rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" rx="3" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="1.5"/>
  </g>`

  // ── il retro ──
  const R0 = 708, DIV = 966
  // il messaggio, scritto a mano nella metà di sinistra: luogo e data in testa, poi solo i dati
  const fMsg = `21px ${F.marker}`, lMsg = DIV - R0 - 18
  const msg = []
  msg.push({ t: lg ? `${maiuscola(lg)}, ${q.scritta}` : q.scritta, testa: true })
  const custom = a.custom?.state ? String(a.custom.state) : ''
  if (custom) for (const r of fitta(`«${custom}»`, fMsg, lMsg, 3)) msg.push({ t: r })
  const gioco = a.gioco?.name ? (a.gioco.details ? `${a.gioco.name}, ${a.gioco.details}` : a.gioco.name) : ''
  if (gioco) for (const r of fitta(gioco, fMsg, lMsg, 2)) msg.push({ t: r })
  if (m) {
    fitta(m.titolo, fMsg, lMsg - 26, 2).forEach((r, i) => msg.push({ t: r, brano: true, primo: i === 0 }))
    if (m.artista) for (const r of fitta(m.artista, fMsg, lMsg, 2)) msg.push({ t: r })
  }
  const passo = 30, Y0 = 268
  let y = Y0
  const posti = msg.map((r) => { const p = y; y += passo + (r.testa ? 10 : 0); return p })
  const evid = msg.map((r, i) => (r.brano ? `<rect x="${R0 + 22}" y="${posti[i] - 21}" width="${Math.min(lMsg - 18, larga(r.t, fMsg) + 10)}" height="22" rx="3" fill="${GIALLO}" opacity=".5" transform="skewX(-8)" transform-origin="${R0 + 26} ${posti[i]}"/>` : '')).join('')
  const righeMsg = msg.map((r, i) => `${r.primo ? nota(R0 + 6, posti[i] - 2, 0.62) : ''}<text x="${r.brano ? R0 + 26 : R0}" y="${posti[i]}" font-family="${F.marker}" font-size="21" fill="${PENNA}" ${r.testa ? `data-quando="1" ${stringi(r.t, fMsg, lMsg)}` : ''}>${esc(r.t)}</text>`).join('')
  // la firma: il nome vero, in rosso, in fondo a destra del messaggio
  const yFirma = Math.min(594, Math.max(520, y + 26))
  const fFirma = `30px ${F.marker}`
  const firma = `<text x="${DIV - 18}" y="${yFirma}" text-anchor="end" font-family="${F.marker}" font-size="30" fill="${ROSSO}" transform="rotate(-4 ${DIV - 18} ${yFirma})" ${stringi(nome, fFirma, lMsg - 20)}>${esc(nome)}</text>`

  // il francobollo dentellato, con l'avatar
  const FX = 1034, FY = 30, FW = 132, FH = 164
  const buchi = []
  for (let x = 6; x < FW; x += 12) buchi.push([x, 0], [x, FH])
  for (let yy = 6; yy < FH; yy += 12) buchi.push([0, yy], [FW, yy])
  const tintaF = c.franco, inkF = suCarta(tintaF)
  const nomeF = nome.toUpperCase()
  // la carta del francobollo, coi denti veri: i buchi della perforatrice sono trasparenti (si vede il cartoncino sotto)
  const mascheraF = `<mask id="${id('denti')}" maskUnits="userSpaceOnUse" x="-8" y="-8" width="${FW + 16}" height="${FH + 16}">
    <rect x="-8" y="-8" width="${FW + 16}" height="${FH + 16}" fill="#000"/><rect width="${FW}" height="${FH}" fill="#fff"/>
    <g fill="#000">${buchi.map(([x, yy]) => `<circle cx="${x}" cy="${yy}" r="4.2"/>`).join('')}</g></mask>`
  // la casella stampata per il francobollo, un po' storta rispetto a dove l'hanno incollato
  const casella = `<rect x="${FX - 8}" y="${FY - 6}" width="${FW + 14}" height="${FH + 12}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1" stroke-dasharray="2.5 2.5"/>`
  const ritratto = avatar || mascotte
  const francobollo = `<g transform="translate(${FX} ${FY}) rotate(3 66 82)"><g class="cart-francobollo">
    <g filter="url(#${id('ombretta')})"><g mask="url(#${id('denti')})">
      <rect width="${FW}" height="${FH}" fill="#fbf6e8"/>
      <rect width="${FW}" height="${FH}" fill="url(#${id('gomma')})"/>
    </g></g>
    <rect x="10" y="10" width="${FW - 20}" height="${FH - 20}" fill="${tintaF}"/>
    <rect x="10" y="10" width="${FW - 20}" height="${FH - 20}" fill="url(#${id('incisa')})"/>
    <rect x="14.5" y="14.5" width="${FW - 29}" height="${FH - 29}" fill="none" stroke="${inkF}" stroke-opacity=".55" stroke-width="1"/>
    <text x="${FW / 2}" y="36" text-anchor="middle" font-family="${F.fa}" font-size="18" fill="${inkF}" letter-spacing="1.5" ${stringi(nomeF, `18px ${F.fa}`, 96)}>${esc(nomeF)}</text>
    <circle cx="${FW / 2}" cy="82" r="36" fill="${inkF}" fill-opacity=".35"/>
    <circle cx="${FW / 2}" cy="82" r="34" fill="${FOGLIETTO}"/>
    ${ritratto ? `<image href="${ritratto}" x="${FW / 2 - 32}" y="50" width="64" height="64" preserveAspectRatio="xMidYMid ${avatar ? 'slice' : 'meet'}" clip-path="url(#${id('tondo')})"${avatar ? ' style="filter:saturate(.75) contrast(1.05)"' : ''}/>` : ''}
    <circle cx="${FW / 2}" cy="82" r="34" fill="url(#${id('incisa')})" opacity=".6"/>
    <circle cx="${FW / 2}" cy="82" r="34" fill="none" stroke="${inkF}" stroke-width="2"/>
    <text x="${FW / 2}" y="${FH - 22}" text-anchor="middle" font-family="${F.fa}" font-size="22" fill="${inkF}" letter-spacing="1">${esc(q.anno)}</text>
    <rect width="${FW}" height="${FH}" fill="url(#${id('lucida')})" mask="url(#${id('denti')})" opacity=".55"/>
  </g></g>`

  // il timbro postale: sopra il nome, sotto il luogo, in mezzo la data e l'ora vere
  const onde = Array.from({ length: 5 }, (_, i) => {
    const yy = 140 + i * 13
    let p = `M742 ${yy}`
    for (let x = 742; x < 930; x += 24) p += ' q 6 -7 12 0 t 12 0'
    return `<path d="${p}"/>`
  }).join('')
  const sotto = (t(lang, 'luogoTimbro') || {})[a.luogo] || ''
  const timbro = `<g filter="url(#${id('inchiostro')})"><g opacity=".8" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round">${onde}</g></g>
  <g transform="translate(1002 172) rotate(-14)">
    <g opacity=".84">
      <g filter="url(#${id('inchiostro')})">
      <circle r="58" fill="none" stroke="${INK}" stroke-width="3.2"/>
      <circle r="39" fill="none" stroke="${INK}" stroke-width="2"/>
      <path id="${id('arco-su')}" d="M-43 0 A43 43 0 0 1 43 0" fill="none"/>
      <path id="${id('arco-giu')}" d="M-52 0 A52 52 0 0 0 52 0" fill="none"/>
      <text font-family="${F.fa}" font-size="14" fill="${INK}" letter-spacing="2" text-anchor="middle"><textPath href="#${id('arco-su')}" startOffset="50%" ${stringi(nomeF, `14px ${F.fa}`, 118)}>${esc(nomeF)}</textPath></text>
      ${sotto ? `<text font-family="${F.fa}" font-size="14" fill="${INK}" letter-spacing="2" text-anchor="middle"><textPath href="#${id('arco-giu')}" startOffset="50%" ${stringi(sotto, `14px ${F.fa}`, 130)}>${esc(sotto)}</textPath></text>` : ''}
      <path d="M-34 -27 H34 M-34 7 H34" stroke="${INK}" stroke-width="1.6"/>
      <text y="-4" text-anchor="middle" font-family="${F.fa}" font-size="20" fill="${INK}" letter-spacing=".5" textLength="66" lengthAdjust="spacingAndGlyphs" data-data-timbro="1">${esc(q.timbro)}</text>
      <text y="26" text-anchor="middle" font-family="${F.fa}" font-size="18" fill="${INK}" letter-spacing="1.5" data-ora-timbro="1">${esc(q.ora)}</text>
      </g>
    </g>
  </g>`

  // l'indirizzo: le righe stampate e le caselle del CAP, vuote, per chi la spedisce
  const capX = DIV + 18, capY = 524, capW = 22
  const indirizzo = `<g stroke="${INK}" stroke-opacity=".38" stroke-width="1.1">${[410, 452, 494].map((yy) => `<path d="M${DIV + 18} ${yy} H1172"/>`).join('')}
      ${Array.from({ length: 5 }, (_, i) => `<rect x="${capX + i * capW}" y="${capY}" width="${capW}" height="26" fill="none"/>`).join('')}
      <path d="M${capX + 5 * capW + 12} ${capY + 26} H1172"/></g>`

  const retro = `<g>
    <text x="${R0}" y="64" font-family="${F.mac}" font-size="26" fill="${INK}" letter-spacing="2.5" ${stringi(t(lang, 'cartolina'), `26px ${F.mac}`, 296)}>${esc(t(lang, 'cartolina'))}</text>
    <path d="M${R0} 78 H1004 M${R0} 82 H1004" stroke="${INK}" stroke-width="1.2" opacity=".7"/>
    ${casella}
    ${francobollo}
    ${timbro}
    <path d="M${DIV} 250 V600" stroke="${INK}" stroke-opacity=".42" stroke-width="1.4"/>
    ${evid}
    ${righeMsg}
    ${firma}
    ${indirizzo}
  </g>`

  // la riga dell'editore, in piedi fra la figura e il retro, come sulle cartoline vere
  const bordo = `<text transform="translate(691 315) rotate(-90)" text-anchor="middle" font-family="${F.mac}" font-size="14" fill="${INK}" opacity=".55" letter-spacing="1">pzkko.it/#studio</text>`

  const desc = [nome, stato, lg, custom ? `«${custom}»` : '', m ? `${m.titolo}${m.artista ? `, ${m.artista}` : ''}` : ''].filter(Boolean).join(', ')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" text-rendering="geometricPrecision" font-weight="400" font-style="normal" letter-spacing="0" word-spacing="0" style="text-transform:none;font-variant:normal;font-kerning:normal" role="img"${perFile ? '' : ' class="lab-cartolina__svg"'} aria-label="${esc(t(lang, 'etichetta')(desc))}">
    ${perFile ? `<title>${esc(desc)}</title>` : ''}
    ${perFile && fontiCss ? `<style>${fontiCss}</style>` : ''}
    <defs>
      <linearGradient id="${id('cielo')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cieloSu}"/><stop offset=".85" stop-color="${c.cieloGiu}"/></linearGradient>
      <linearGradient id="${id('lucido')}" x1="0" y1="${BASE - 180}" x2="0" y2="${BASE}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity=".08"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
      <linearGradient id="${id('lucida')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="${id('vignetta')}" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#5a3c14" stop-opacity="0"/><stop offset="1" stop-color="#5a3c14" stop-opacity=".22"/></radialGradient>
      ${spia}
      ${dentro}
      <pattern id="${id('lino')}" patternUnits="userSpaceOnUse" width="4" height="4"><path d="M0 0 H4" stroke="#fff" stroke-opacity=".09"/><path d="M0 0 V4" stroke="#000" stroke-opacity=".05"/></pattern>
      ${d.grana ? `<pattern id="${id('grana')}" patternUnits="userSpaceOnUse" width="140" height="140"><image href="${d.grana}" width="140" height="140"/></pattern>` : ''}
      <clipPath id="${id('pannello')}"><rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" rx="3"/></clipPath>
      <clipPath id="${id('tondo')}" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>
      <filter id="${id('ombra')}" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="2" dy="7" stdDeviation="6" flood-color="#2a1a08" flood-opacity=".45"/></filter>
      <clipPath id="${id('sagoma')}"><path d="${sagoma}"/></clipPath>
      <radialGradient id="${id('consumo')}"><stop offset="0" stop-color="#fffaf0" stop-opacity=".75"/><stop offset=".55" stop-color="#fffaf0" stop-opacity=".25"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id('gomma')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#b9a77a" stop-opacity=".25"/></linearGradient>
      <pattern id="${id('incisa')}" patternUnits="userSpaceOnUse" width="3" height="3"><path d="M0 .6 H3" stroke="#000" stroke-opacity=".13" stroke-width=".7"/></pattern>
      <pattern id="${id('retino')}" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(15)"><circle cx="1.25" cy="1.25" r=".9" fill="#1b1020" fill-opacity=".07"/><circle cx="3.75" cy="3.75" r=".6" fill="#fff" fill-opacity=".08"/></pattern>
      ${mascheraF}
      <filter id="${id('inchiostro')}" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3" result="t"/>
        <feDisplacementMap in="SourceGraphic" in2="t" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="12" result="m"/>
        <feColorMatrix in="m" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.2" result="ma"/>
        <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="5" result="g"/>
        <feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 0 0 3.35" result="ga"/>
        <feComposite in="ma" in2="ga" operator="in" result="mm"/>
        <feComposite in="d" in2="mm" operator="in"/>
      </filter>
      <filter id="${id('ombretta')}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1" dy="2" stdDeviation="2" flood-color="#2a1a08" flood-opacity=".35"/></filter>
    </defs>
    <g clip-path="url(#${id('sagoma')})">
    <rect width="1200" height="630" fill="${CARTA}"/>
    ${d.carta ? `<image href="${d.carta}" width="1200" height="630" preserveAspectRatio="none"/><rect width="1200" height="630" fill="#fbf1d8" opacity=".3"/>` : ''}
    ${fronte}
    ${bordo}
    ${retro}
    <g aria-hidden="true">${polaroid}</g>
    ${d.grana ? `<rect width="1200" height="630" fill="url(#${id('grana')})" opacity=".55" pointer-events="none"/>` : ''}
    <rect width="1200" height="630" fill="url(#${id('vignetta')})" opacity=".55" pointer-events="none"/>
    <g pointer-events="none">
      ${[[0, 0, 30], [1200, 0, 22], [0, 630, 24], [1200, 630, 34]].map(([x, yy, r]) => `<circle cx="${x}" cy="${yy}" r="${r}" fill="url(#${id('consumo')})"/>`).join('')}
      <path d="M1138 630 L1200 572" stroke="#fffaf0" stroke-opacity=".55" stroke-width="1.6"/>
      <path d="M1140 630 L1200 574" stroke="#4a3412" stroke-opacity=".16" stroke-width="1" transform="translate(1.6 1.4)"/>
      <path d="M1158 630 L1200 591 V630 Z" fill="#5a3c14" fill-opacity=".07"/>
      <path d="${sagoma}" fill="none" stroke="#fffaf0" stroke-opacity=".5" stroke-width="3"/>
      <path d="${sagoma}" fill="none" stroke="#3a2a10" stroke-opacity=".28" stroke-width="1"/>
    </g>
    </g>
  </svg>`
}

export default {
  id: 'cartolina',
  titolo: { it: 'Cartolina viva', en: 'Living postcard' },
  testo: {
    it: 'Una cartolina 1200 × 630 coi dati di adesso: stato, luogo, messaggio e brano. Si scarica in SVG o PNG, o si manda al telefono col foglio di condivisione.',
    en: 'A 1200 × 630 postcard with the data of right now: status, place, message and track. Download it as SVG or PNG, or send it to a phone with the share sheet.',
  },
  tecnologie: ['SVG', 'Canvas', 'Web Share'],
  monta(el, api) {
    const lang = api.lang
    el.innerHTML = `<div class="lab-cartolina" data-ante></div>
      <div class="lab__azioni">
        <button type="button" class="lab__bottone" data-svg>${esc(t(lang, 'svg'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma" data-png>${esc(t(lang, 'png'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma" data-share>${esc(t(lang, 'condividi'))}</button>
      </div>`
    const ante = el.querySelector('[data-ante]')
    const statoEl = el.closest('.lab__card')?.querySelector('.lab__stato')
    let corrente = api.adesso(), dati = null, timer = 0, seq = 0, vivo = true, battito = 0
    let scene = sceneDi(corrente)

    // la posa di adesso: se le scene vere sono più d'una girano, una ogni sei secondi
    const posaAdesso = () => scene[Math.floor(Date.now() / GIRO) % scene.length]

    async function costruisci(a) {
      const mio = ++seq
      scene = sceneDi(a)
      const colori = a.track?.img ? await api.palette(a.track.img, MURO) : []
      const fonti = fontiInPagina()
      const [avatar, arte, carta] = await Promise.all([
        dataUrl('/me.png', 'image/png'),
        a.track?.img ? dataUrl(api.immagine(a.track.img), 'image/png') : null,
        dataUrl(CARTONCINO, 'image/webp'),
      ])
      if (!vivo || mio !== seq) return
      const posa = posaAdesso()
      dati = { a, lang, c: tinte(colori, !!a.track, notte()), avatar, arte, carta, grana: granaCarta(), posa, mascotte: `${CARTELLA}/${posa}.webp` }
      ante.innerHTML = svg(dati)
      // le misure dei testi cambiano coi font veri: appena ci sono, si ridisegna una volta
      if (!fontiFatti) fonti.then(() => { fontiFatti = true; if (vivo && mio === seq && dati) ante.innerHTML = svg(dati) })
      api.stato(statoEl, t(lang, 'formato'), 'ok')
      // si preparano già i font e le pose del file, così «Condividi» parte subito
      fontiPerFile()
      for (const s of scene) dataUrl(`${CARTELLA}/${s}.webp`, 'image/webp')
    }

    // ogni secondo, mentre si vede: la posa che gira, il tempo del brano sulla polaroid, l'ora sul timbro
    function batti() {
      if (!dati) return
      const s = posaAdesso()
      const img = ante.querySelector('.cart-mascotte')
      if (img && s !== dati.posa) {
        dati = { ...dati, posa: s, mascotte: `${CARTELLA}/${s}.webp` }
        img.setAttribute('href', dati.mascotte)
        img.setAttribute('data-scena', s)
      }
      const adesso = Date.now()
      const tempo = ante.querySelector('[data-tempo]')
      const scritta = tempoBrano(dati.a.track, adesso)
      if (tempo && scritta && tempo.textContent !== scritta) tempo.textContent = scritta
      const q = quandoDi(new Date(adesso), lang)
      const ora = ante.querySelector('[data-ora-timbro]')
      if (ora && ora.textContent !== q.ora) {
        ora.textContent = q.ora
        const giorno = ante.querySelector('[data-data-timbro]')
        if (giorno) giorno.textContent = q.timbro
      }
    }
    const togliVista = api.quandoVisibile(ante, (si) => {
      clearInterval(battito)
      battito = si ? setInterval(batti, 1000) : 0
    })

    // il file: la posa che si vede adesso e tutte le immagini come data URL, i font dentro
    async function perFile() {
      if (!dati) return ''
      const [fontiCss, mascotte] = await Promise.all([
        fontiPerFile().catch(() => ''),
        dataUrl(`${CARTELLA}/${dati.posa}.webp`, 'image/webp'),
      ])
      return svg({ ...dati, fontiCss, mascotte }, true)
    }

    async function png() {
      const testo = await perFile()
      if (!testo) throw new Error('vuota')
      const url = URL.createObjectURL(new Blob([testo], { type: 'image/svg+xml' }))
      try {
        const img = new Image()
        await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('svg')); img.src = url })
        try { await img.decode() } catch {}
        // i font in data URL dentro l'immagine: un attimo perché siano pronti prima di disegnare
        await new Promise((r) => setTimeout(r, 120))
        const c = document.createElement('canvas')
        c.width = 1200; c.height = 630
        const x = c.getContext('2d')
        x.drawImage(img, 0, 0, 1200, 630)
        return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    }

    const scaricaSvg = async () => {
      if (!dati) return
      try {
        api.stato(statoEl, t(lang, 'preparo'), 'attesa')
        api.scarica(new Blob([await perFile()], { type: 'image/svg+xml' }), 'pzkko-cartolina.svg')
        api.stato(statoEl, t(lang, 'scaricata'), 'ok')
      } catch (e) { console.error(e); api.stato(statoEl, t(lang, 'errore'), 'no') }
    }
    const scaricaPng = async () => {
      if (!dati) return
      try {
        api.stato(statoEl, t(lang, 'preparo'), 'attesa')
        api.scarica(await png(), 'pzkko-cartolina.png')
        api.stato(statoEl, t(lang, 'scaricata'), 'ok')
      } catch (e) { console.error(e); api.stato(statoEl, t(lang, 'errore'), 'no') }
    }
    // condividi: col foglio di condivisione del sistema se c'è, se no il PNG si scarica
    const condividi = async () => {
      if (!dati) return
      try {
        api.stato(statoEl, t(lang, 'preparo'), 'attesa')
        const b = await png()
        const file = new File([b], 'pzkko-cartolina.png', { type: 'image/png' })
        if (navigator.canShare?.({ files: [file] }) && navigator.share) {
          await navigator.share({ files: [file], title: 'pzkko', text: 'pzkko.it/#studio' })
          api.stato(statoEl, t(lang, 'condivisa'), 'ok')
        } else {
          api.scarica(b, 'pzkko-cartolina.png')
          api.stato(statoEl, t(lang, 'scaricata'), 'ok')
        }
      } catch (e) {
        if (e?.name !== 'AbortError') console.error(e)
        api.stato(statoEl, t(lang, 'formato'), 'ok')
      }
    }
    const bSvg = el.querySelector('[data-svg]'), bPng = el.querySelector('[data-png]'), bShare = el.querySelector('[data-share]')
    bSvg.addEventListener('click', scaricaSvg)
    bPng.addEventListener('click', scaricaPng)
    bShare.addEventListener('click', condividi)

    const togli = api.onAdesso((a) => {
      corrente = a
      clearTimeout(timer)
      timer = setTimeout(() => { if (vivo) costruisci(corrente) }, 700)
    })
    costruisci(corrente)
    return () => {
      vivo = false
      clearTimeout(timer)
      clearInterval(battito)
      togli(); togliVista?.()
      bSvg.removeEventListener('click', scaricaSvg)
      bPng.removeEventListener('click', scaricaPng)
      bShare.removeEventListener('click', condividi)
    }
  },
}

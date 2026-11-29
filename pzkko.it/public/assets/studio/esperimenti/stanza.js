// 07 · La stanza. La cameretta-studio della chiocciola, disegnata in SVG, che si accende con quello che succede:
// lampada (e lucine) se è online, casse se c'è Spotify, schermo con le app aperte, finestra e orologio con l'ora
// vera di Roma. La chiocciola lavora alla scrivania, balla con la musica, è in pausa o dorme nel letto.
// I disegni sono qui, i manifesti e l'adesivo vengono da /art/. Niente servizi esterni.
import { esc, notte } from '../utils.js'

// le foto della stanza (Replicate, poi webp): il fondo in prospettiva, la vista dalla finestra, legno, tappeto, pianta
const A = '/assets/studio/vignette/stanza/'

const T = {
  it: {
    nota: 'La lampada segue lo stato, le casse seguono Spotify, lo schermo conta le app aperte, la finestra e l’orologio seguono l’ora di Roma. È uno specchio, non una webcam.',
    pronta: 'specchio',
    online: 'online',
    offline: 'offline',
    musica: 'Spotify',
    apps: (n) => `${n} app`,
    giorno: 'giorno',
    notte: 'notte',
    spenta: 'stanza spenta',
    bussa: 'Bussa alla porta',
    senzaBug: 'giorni senza bug',
    nonDisturbare: 'non disturbare',
    lavori: 'lavori in corso',
    pizza: 'pizza',
    battute: {
      musica: 'lavora a tempo di musica (soprattutto a tempo)',
      lavora: 'lavora. o finge benissimo.',
      troppe: 'più finestre aperte che idee',
      idle: 'pausa caffè. la terza.',
      dnd: 'non disturbare: sta facendo un sito',
      notteMusica: 'dorme con Spotify acceso: le casse fanno il turno per lui',
      dormePc: 'lui dorme. il pc no.',
      dorme: 'dorme come un sasso. un sasso col guscio.',
      pisolino: 'pisolino strategico, non disturbare',
    },
    risposte: {
      letto: ['zzz… cinque minuti…', 'non c’è nessuno, ripassate domani', 'sto sognando un sito senza bug', 'mmh? è già lunedì?'],
      musica: ['non ti sento, ho le cuffie!', 'questa è la mia canzone!!', 'alza! no, abbassa. no, alza.', 'sto lavorando. col bacino.'],
      lavora: ['sto facendo un sito, torna dopo', 'chi è? se è il cliente non ci sono', 'un attimo che salvo… Ctrl+S Ctrl+S Ctrl+S', 'funziona sul mio pc, giuro'],
      idle: ['sono in pausa. da un po’.', 'il caffè non si beve da solo', 'torno subito (forse)'],
      dnd: ['c’è scritto sul cartello.', 'NON. DISTURBARE.', 'sto deployando, non respirare'],
    },
  },
  en: {
    nota: 'The lamp follows the status, the speakers follow Spotify, the screen counts open apps, the window and the clock follow Rome time. It is a mirror, not a webcam.',
    pronta: 'mirror',
    online: 'online',
    offline: 'offline',
    musica: 'Spotify',
    apps: (n) => `${n} apps`,
    giorno: 'day',
    notte: 'night',
    spenta: 'room off',
    bussa: 'Knock on the door',
    senzaBug: 'days without bugs',
    nonDisturbare: 'do not disturb',
    lavori: 'work in progress',
    pizza: 'pizza',
    battute: {
      musica: 'working to the beat (mostly the beat)',
      lavora: 'working. or faking it really well.',
      troppe: 'more open windows than ideas',
      idle: 'coffee break. the third one.',
      dnd: 'do not disturb: building a website',
      notteMusica: 'asleep with Spotify on: the speakers are covering his shift',
      dormePc: 'he’s asleep. the pc isn’t.',
      dorme: 'sleeping like a rock. a rock with a shell.',
      pisolino: 'strategic nap, do not disturb',
    },
    risposte: {
      letto: ['zzz… five more minutes…', 'nobody’s home, come back tomorrow', 'dreaming of a site with no bugs', 'hm? is it monday already?'],
      musica: ['can’t hear you, headphones on!', 'this is my song!!', 'turn it up! no, down. no, up.', 'i am working. with my hips.'],
      lavora: ['making a website, come back later', 'who is it? if it’s the client, i’m out', 'hold on, saving… Ctrl+S Ctrl+S Ctrl+S', 'it works on my machine, i swear'],
      idle: ['on a break. for a while.', 'the coffee won’t drink itself', 'back soon (maybe)'],
      dnd: ['it says so on the sign.', 'DO. NOT. DISTURB.', 'deploying, don’t even breathe'],
    },
  },
}
const t = (lang, k, ...a) => {
  const v = (T[lang] || T.en)[k] ?? T.en[k]
  return typeof v === 'function' ? v(...a) : v
}

// l'ora di Roma, per l'orologio sul muro
function oraRoma() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date())
  return { h: Number(p.find((x) => x.type === 'hour')?.value || 0) % 24, m: Number(p.find((x) => x.type === 'minute')?.value || 0) }
}

// punti su una curva di secondo grado (le lucine)
const quad = (a, b, c, s) => [(1 - s) ** 2 * a[0] + 2 * (1 - s) * s * b[0] + s * s * c[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * b[1] + s * s * c[1]]

// ── la chiocciola: di profilo, guarda a destra, il piede a y=0 ──
const BAVA = '#a9d3bd', RIGA = '#1e4a5c', GUSCIO = '#f0763a'
function lumaca(dorme) {
  const antenne = dorme
    ? 'M33 -36C30 -44 23 -49 16 -47M40 -36C41 -46 36 -53 29 -54'
    : 'M33 -37C31 -47 28 -55 27 -62M40 -37C41 -47 44 -54 46 -60'
  const occhi = dorme
    ? `<path class="stz-occhi stz-occhi--chiusi" d="M12 -48q4 3 8 0M25 -55q4 3 8 0" fill="none" stroke="${RIGA}" stroke-width="1.8" stroke-linecap="round"/>`
    : `<g class="stz-occhi stz-occhi--aperti">
        <circle cx="27" cy="-63" r="5.4" fill="#fff" stroke="${RIGA}" stroke-width="1.8"/><circle cx="46" cy="-61" r="5.4" fill="#fff" stroke="${RIGA}" stroke-width="1.8"/>
        <g class="stz-pupille"><circle cx="29" cy="-64.5" r="2.4" fill="#161616"/><circle cx="48" cy="-62.5" r="2.4" fill="#161616"/><circle cx="29.8" cy="-65.4" r=".8" fill="#fff"/><circle cx="48.8" cy="-63.4" r=".8" fill="#fff"/></g>
        <g class="stz-palpebre" fill="${BAVA}" stroke="${RIGA}" stroke-width="1.6"><path d="M21.6 -63a5.4 5.4 0 0 1 10.8 0z"/><path d="M40.6 -61a5.4 5.4 0 0 1 10.8 0z"/></g>
      </g>
      <path class="stz-occhi stz-occhi--felici" d="M23 -62q4 -5 8 0M42 -60q4 -5 8 0" fill="none" stroke="${RIGA}" stroke-width="2" stroke-linecap="round"/>`
  const cappello = dorme
    ? `<g class="stz-cappello"><path d="M22 -58l14 -2l-4 -12q-8 -2 -14 8z" fill="#1446a0" stroke="${RIGA}" stroke-width="1.4"/><path d="M21 -58l16 -2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="-62" r="3" fill="#fff" stroke="${RIGA}" stroke-width="1.2"/></g>`
    : ''
  const cuffie = dorme
    ? `<g class="stz-cuffie"><path d="M24 -38C20 -52 40 -58 46 -44" fill="none" stroke="#161616" stroke-width="3" stroke-linecap="round"/><rect x="20" y="-42" width="7" height="10" rx="2.5" fill="#b3121f" stroke="#161616" stroke-width="1.2"/></g>`
    : `<g class="stz-cuffie"><path d="M25 -42C24 -60 50 -60 49 -40" fill="none" stroke="#161616" stroke-width="3.2" stroke-linecap="round"/><rect x="20.5" y="-46" width="8" height="12" rx="3" fill="#b3121f" stroke="#161616" stroke-width="1.2"/><rect x="45.5" y="-44" width="8" height="12" rx="3" fill="#b3121f" stroke="#161616" stroke-width="1.2"/></g>`
  return `<g class="stz-lumaca__corpo">
      <ellipse cx="0" cy="1.5" rx="48" ry="4" fill="#000" opacity=".2"/>
      <path d="M-50 0C-48 -5 -32 -9 -8 -9L19 -11C21 -27 24 -39 34 -41C46 -43 51 -31 49 -19C48 -9 47 -3 45 0Z" fill="${BAVA}" stroke="${RIGA}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-42 -3C-20 -6 12 -6 42 -4" fill="none" stroke="#e4f4ea" stroke-width="2" stroke-linecap="round" opacity=".9"/>
      <g fill="${RIGA}" opacity=".35"><circle cx="-34" cy="-5" r="1.2"/><circle cx="24" cy="-24" r="1.3"/><circle cx="30" cy="-14" r="1"/><circle cx="-20" cy="-6" r="1"/></g>
      <g class="stz-guscio">
        <circle cx="-6" cy="-28" r="22" fill="${GUSCIO}" stroke="${RIGA}" stroke-width="2.2"/>
        <path d="M-6 -28a3 3 0 0 1 6 0a6 6 0 0 1 -12 0a9 9 0 0 1 18 0a12 12 0 0 1 -24 0a15 15 0 0 1 30 0a18 18 0 0 1 -36 0" fill="none" stroke="${RIGA}" stroke-width="2" stroke-linecap="round"/>
        <path d="M-22 -40a20 20 0 0 1 18 -9" fill="none" stroke="#ffd9b8" stroke-width="3" stroke-linecap="round" opacity=".8"/>
        <g fill="#7a2a10" opacity=".25"><circle cx="-18" cy="-18" r="1.4"/><circle cx="8" cy="-16" r="1.2"/><circle cx="4" cy="-42" r="1.2"/><circle cx="-20" cy="-30" r="1"/></g>
      </g>
      <g class="stz-antenne"><path d="${antenne}" fill="none" stroke="${RIGA}" stroke-width="5.4" stroke-linecap="round"/><path d="${antenne}" fill="none" stroke="${BAVA}" stroke-width="2.6" stroke-linecap="round"/></g>
      ${occhi}
      <path d="M38 -25q4 4 8 0" fill="none" stroke="${RIGA}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="35" cy="-22" r="3" fill="#f39a7c" opacity=".55"/>
      ${cappello}${cuffie}
    </g>`
}

// un testo che rischia di non stare nel suo cartello si stringe (stima grossolana: n caratteri × corpo × k)
const adatta = (testo, max, corpo, k) => (String(testo).length * corpo * k > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '')
// una frase di due righe per i cartelli: la prima parola sopra, il resto sotto
const dueRighe = (frase) => { const p = String(frase).split(' '); return [p[0], p.slice(1).join(' ')] }

// ── la stanza ──
function disegno(lang) {
  const [dnd1, dnd2] = dueRighe(t(lang, 'nonDisturbare'))
  const [lav1, lav2] = dueRighe(t(lang, 'lavori'))
  const VP = [320, 150]
  // le lucine sul muro di fondo
  const tratti = [[[104, 34], [176, 60], [248, 36]], [[248, 36], [320, 60], [392, 36]], [[392, 36], [464, 60], [536, 34]]]
  const colori = ['#ffd400', '#ff5a4f', '#7fe0ff', '#ccff00']
  let k = 0
  const lucine = tratti.flatMap(([a, b, c]) => [0.12, 0.3, 0.5, 0.7, 0.88].map((s) => {
    const [x, y] = quad(a, b, c, s)
    const col = colori[k % colori.length], d = (k++ * 0.37) % 2.4
    return { x: x.toFixed(1), y: (y + 3).toFixed(1), col, d: d.toFixed(2) }
  }))
  // le sei finestre sullo schermo
  const tinte = ['#b3121f', '#1446a0', '#23864a', '#c96a00', '#7a3fb0', '#161616']
  const finestre = [0, 1, 2, 3, 4, 5].map((i) => {
    const x = 388 + (i % 3) * 29, y = 158 + Math.floor(i / 3) * 23
    return `<g class="stz-app" data-n="${i}" style="--d:${(i * 0.09).toFixed(2)}s">
      <rect data-app="${i}" x="${x}" y="${y}" width="26" height="19" rx="1.5" fill="#f6f2e8" stroke="${tinte[i]}" stroke-width="1"/>
      <rect class="stz-app__barra" x="${x}" y="${y}" width="26" height="4" rx="1.5" fill="${tinte[i]}"/>
      <g class="stz-app__dentro" stroke="${tinte[i]}" stroke-width="1.2" stroke-linecap="round" opacity=".55">
        <path d="M${x + 3} ${y + 8}h${12 + (i * 5) % 8}M${x + 3} ${y + 11.5}h${16 - (i * 3) % 7}M${x + 3} ${y + 15}h${8 + (i * 7) % 9}"/>
      </g>
      <circle cx="${x + 22.5}" cy="${y + 2}" r=".9" fill="#fff"/>
    </g>`
  }).join('')
  const nota = (x, y, dx, d, col, s = 1) => `<use href="#stz-nota" x="${x}" y="${y}" width="${12 * s}" height="${16 * s}" style="--dx:${dx}px;--d:${d}s;color:${col}"/>`

  return `<svg class="lab-stanza__svg" viewBox="0 0 640 440" role="img" aria-label="${esc(t(lang, 'nota'))}">
    <defs>
      <symbol id="stz-nota" viewBox="0 0 12 16"><path d="M7 1.5v10.8" stroke="#161616" stroke-width="3.4" stroke-linecap="round"/><ellipse cx="4.4" cy="12.6" rx="3.6" ry="2.7" transform="rotate(-22 4.4 12.6)" fill="#161616"/><path d="M7 1.5c2 1.6 4.5 2.6 3.8 6" fill="none" stroke="#161616" stroke-width="3.2" stroke-linecap="round"/><path d="M7 1.5v10.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="4.4" cy="12.6" rx="2.6" ry="1.8" transform="rotate(-22 4.4 12.6)" fill="currentColor"/><path d="M7 1.5c2 1.6 4.5 2.6 3.8 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></symbol>
      <linearGradient id="stz-zoccolo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6eedb"/><stop offset=".7" stop-color="#e2d5b6"/><stop offset="1" stop-color="#b8a67f"/></linearGradient>
      <linearGradient id="stz-telaio" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efe6d2"/><stop offset="1" stop-color="#cdbf9f"/></linearGradient>
      <linearGradient id="stz-vetro-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
      <linearGradient id="stz-ottone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1d488"/><stop offset=".5" stop-color="#b38a3a"/><stop offset="1" stop-color="#6d5220"/></linearGradient>
      <linearGradient id="stz-tenda" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="9" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#c9552a"/><stop offset=".35" stop-color="#ec7a45"/><stop offset=".6" stop-color="#d9643a"/><stop offset="1" stop-color="#a9431e"/></linearGradient>
      <pattern id="stz-tela" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0 .5h2M.5 0v2" stroke="#5a2a12" stroke-width=".35" opacity=".5"/></pattern>
      <linearGradient id="stz-marmo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f1ea"/><stop offset="1" stop-color="#cfc8b8"/></linearGradient>
      <pattern id="stz-legno-p" width="160" height="107" patternUnits="userSpaceOnUse"><image href="${A}legno.webp" width="160" height="107" preserveAspectRatio="none"/></pattern>
      <linearGradient id="stz-ombra-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
      <linearGradient id="stz-ombra-o" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".4" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="stz-plastica" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a42"/><stop offset=".08" stop-color="#26262c"/><stop offset="1" stop-color="#131316"/></linearGradient>
      <linearGradient id="stz-pelle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e0a12"/><stop offset=".35" stop-color="#c41a28"/><stop offset=".7" stop-color="#a3121e"/><stop offset="1" stop-color="#5a070e"/></linearGradient>
      <linearGradient id="stz-coperta-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5cc0"/><stop offset="1" stop-color="#0f2f72"/></linearGradient>
      <linearGradient id="stz-lenzuolo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf6ea"/><stop offset="1" stop-color="#d9ceb6"/></linearGradient>
      <radialGradient id="stz-led-g"><stop offset="0" class="stz-led-stop" stop-opacity=".5"/><stop offset=".6" class="stz-led-stop" stop-opacity=".15"/><stop offset="1" class="stz-led-stop" stop-opacity="0"/></radialGradient>
      <radialGradient id="stz-contatto"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <radialGradient id="stz-cono-schermo" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#9fe8ff" stop-opacity=".35"/><stop offset="1" stop-color="#9fe8ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="stz-schermo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d5a6e"/><stop offset="1" stop-color="#0d2633"/></linearGradient>
      <linearGradient id="stz-cono-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></linearGradient>
      <linearGradient id="stz-raggio-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>
      <linearGradient id="stz-luna-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8c8ff" stop-opacity=".22"/><stop offset="1" stop-color="#b8c8ff" stop-opacity="0"/></linearGradient>
      <radialGradient id="stz-lume"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".55"/><stop offset=".55" stop-color="#ffb347" stop-opacity=".18"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
      <radialGradient id="stz-blu"><stop offset="0" stop-color="#8fe6ff" stop-opacity=".5"/><stop offset="1" stop-color="#8fe6ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="stz-buco"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <clipPath id="stz-vetro"><rect x="134" y="60" width="104" height="102"/></clipPath>
      <clipPath id="stz-display"><rect x="385" y="154" width="90" height="56" rx="2"/></clipPath>
      <mask id="stz-maschera" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="440">
        <rect width="640" height="440" fill="#fff"/>
        <rect x="134" y="60" width="104" height="102" fill="#000"/>
        <ellipse class="stz-m-luna" cx="170" cy="250" rx="120" ry="70" fill="url(#stz-buco)" opacity=".42"/>
        <rect class="stz-m-schermo" x="385" y="154" width="90" height="56" fill="#000"/>
        <ellipse class="stz-m-lampada" cx="470" cy="236" rx="200" ry="130" fill="url(#stz-buco)"/>
        <ellipse class="stz-m-riverbero" cx="316" cy="258" rx="74" ry="62" fill="url(#stz-buco)" opacity=".55"/>
        <rect x="516" y="241" width="27" height="9" fill="#000" opacity=".85"/>
        <ellipse class="stz-m-led" cx="430" cy="176" rx="120" ry="46" fill="url(#stz-buco)" opacity=".5"/>
        <g class="stz-m-rgb"><rect x="316" y="268" width="24" height="50" fill="#000" opacity=".8"/><ellipse cx="427" cy="252" rx="48" ry="9" fill="url(#stz-buco)" opacity=".6"/><circle cx="435.2" cy="147" r="2" fill="#000"/></g>
        <g class="stz-m-lucine">${lucine.map((l) => `<circle cx="${l.x}" cy="${l.y}" r="10" fill="url(#stz-buco)"/>`).join('')}</g>
      </mask>
    </defs>

    <!-- soffitto, pareti e parquet: una foto vera (intonaco e rovere), messa in prospettiva una volta per tutte -->
    <image class="stz-fondo" href="${A}fondo.webp" width="640" height="440" preserveAspectRatio="none"/>
    <g class="stz-ragno" transform="translate(640 0) scale(-1 1)" fill="none" stroke="#8a7550" stroke-width=".7" opacity=".7"><path d="M100 26L100 62M100 26L136 26M100 26L128 52M100 26L118 58M100 26L132 38"/><path d="M100 38q6 0 8 -4q4 2 8 -2M100 48q10 0 14 -6q8 2 12 -6q4 0 8 -6M100 56q12 -2 20 -10q8 -2 10 -10"/></g>
    <g transform="translate(640 0) scale(-1 1)"><g class="stz-ragnetto"><path d="M122 28V47" stroke="#3b3326" stroke-width=".6"/><g class="stz-ragnetto__corpo"><circle cx="122" cy="49" r="2.4" fill="#161616"/><path d="M119 47l-3 -2M119 49h-4M119 51l-3 2M125 47l3 -2M125 49h4M125 51l3 2" stroke="#161616" stroke-width=".7"/></g></g></g>
    <!-- una crepa e l'alone dove c'era un quadro -->
    <g opacity=".45"><rect x="452" y="40" width="34" height="26" fill="#fff6dc" opacity=".35"/><path d="M520 120l-8 14l4 10l-6 12" fill="none" stroke="#6b5233" stroke-width=".8"/></g>
    <!-- il battiscopa -->
    <rect x="100" y="264" width="440" height="8" fill="url(#stz-zoccolo)"/><path d="M100 264H540" stroke="#fffaf0" stroke-width=".8" opacity=".8"/><path d="M100 272H540" stroke="#4b2f1c" stroke-width="1.4" opacity=".55"/>
    <polygon points="0,320 100,264 100,272 0,328" fill="#cdbd98"/><polygon points="640,320 540,264 540,272 640,328" fill="#d6c6a1"/>

    <!-- le lucine: il filo (le lampadine sono più giù, sopra il buio) -->
    <path d="M104 34Q176 60 248 36Q320 60 392 36Q464 60 536 34" fill="none" stroke="#3b3326" stroke-width="1.2"/>
    ${lucine.map((l) => `<rect x="${(+l.x - 1.6).toFixed(1)}" y="${(+l.y - 4.5).toFixed(1)}" width="3.2" height="3" fill="#3b3326"/>`).join('')}

    <!-- la finestra col cielo vero di Roma -->
    <g class="lab-stanza__finestra" data-suono="finestra">
      <!-- lo sguancio del muro e il telaio bianco, con l'ombra dentro -->
      <rect x="124" y="50" width="124" height="122" rx="1.5" fill="#d9c9a6"/>
      <rect x="128" y="54" width="116" height="114" fill="url(#stz-telaio)" stroke="#a8936a" stroke-width=".8"/>
      <g clip-path="url(#stz-vetro)">
        <!-- fuori: i tetti veri, di giorno e di notte -->
        <g class="lab-stanza__giorno"><image href="${A}giorno.webp" x="128" y="50" width="120" height="120" preserveAspectRatio="xMidYMid slice"/></g>
        <g class="lab-stanza__notte"><image href="${A}notte.webp" x="128" y="50" width="120" height="120" preserveAspectRatio="xMidYMid slice"/>
          <circle cx="174" cy="64" r="14" fill="#f3f0d8" opacity=".07"/></g>
        <g class="stz-evento stz-evento--piccione"><path d="M0 0q4 -5 8 0q4 -5 8 0" fill="none" stroke="#2b2b2b" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="1.5" r="1.8" fill="#2b2b2b"/></g>
        <g class="stz-evento stz-evento--stella"><path d="M0 0l-26 10" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="0" cy="0" r="1.8" fill="#fff"/></g>
        <!-- il vetro: un riflesso obliquo e un po' di polvere -->
        <polygon points="134,60 168,60 134,112" fill="#fff" opacity=".1"/><polygon points="196,60 214,60 196,90" fill="#fff" opacity=".07"/>
        <rect x="134" y="60" width="104" height="102" fill="url(#stz-vetro-g)"/>
      </g>
      <!-- montanti e traversi, con lo spessore -->
      <path d="M186 60V162M134 110H238" stroke="#b9ab90" stroke-width="5.2"/>
      <path d="M186 60V162M134 110H238" stroke="#f9f5ea" stroke-width="3.6"/>
      <path d="M134 60H238V162H134Z" fill="none" stroke="#fbf8f0" stroke-width="3"/>
      <path d="M135.5 61.5H236.5" stroke="#8f7d5c" stroke-width="1" opacity=".5"/>
      <circle cx="189" cy="112" r="1.6" fill="#c8c2b4" stroke="#7a7364" stroke-width=".5"/>
      <!-- tende di lino e bastone -->
      <path d="M112 46H260" stroke="url(#stz-ottone)" stroke-width="3.2" stroke-linecap="round"/><circle cx="112" cy="46" r="3.6" fill="#8a6a2a"/><circle cx="260" cy="46" r="3.6" fill="#8a6a2a"/>
      <g fill="#7a5a22">${[118, 126, 134, 142, 230, 238, 246, 254].map((x) => `<circle cx="${x}" cy="46.5" r="1.6"/>`).join('')}</g>
      <path d="M116 46h26c-4 30 4 62 -4 100c-3 14 -6 24 -4 32h-20c-2 -40 -2 -90 2 -132z" fill="url(#stz-tenda)"/>
      <path d="M256 46h-24c4 30 -4 62 4 100c3 14 6 24 4 32h18c2 -40 2 -90 -2 -132z" fill="url(#stz-tenda)"/>
      <path d="M116 46h26c-4 30 4 62 -4 100c-3 14 -6 24 -4 32h-20c-2 -40 -2 -90 2 -132zM256 46h-24c4 30 -4 62 4 100c3 14 6 24 4 32h18c2 -40 2 -90 -2 -132z" fill="url(#stz-tela)" opacity=".5"/>
      <path d="M137 52c-2 40 2 80 -6 124M252 52c2 40 -2 80 4 124" stroke="#7a2c10" stroke-width="2.4" fill="none" opacity=".25"/>
      <!-- davanzale di marmo col cactus -->
      <path d="M122 168h128l3 3v4h-134v-4z" fill="url(#stz-marmo)"/><path d="M119 175h134" stroke="#8f8574" stroke-width="1"/><path d="M122 168h128" stroke="#fff" stroke-width=".8"/>
      <ellipse cx="186" cy="178" rx="64" ry="3" fill="#000" opacity=".12"/>
      <g transform="translate(222 168)"><path d="M-7 0l1 -9h12l1 9z" fill="#c96a00"/><path d="M-3 -9v-12a3 3 0 0 1 6 0v12" fill="#4f9a5c" stroke="#2c5e36" stroke-width="1"/><path d="M3 -15h3v-4a1.5 1.5 0 0 1 3 0v5a2 2 0 0 1 -2 2h-4" fill="#4f9a5c" stroke="#2c5e36" stroke-width="1"/><circle cx="0" cy="-22" r="1.6" fill="#ff5a4f"/></g>
      <g transform="translate(150 168)"><rect x="-6" y="-10" width="12" height="10" rx="1" fill="#fffdf6" stroke="#8a7550" stroke-width=".8"/><path d="M-3 -6h6M-3 -3h4" stroke="#8a7550" stroke-width=".8"/></g>
    </g>

    <!-- il manifesto del concerto e le scritte -->
    <g transform="rotate(-3 282 92)">
      <rect x="259" y="60" width="48" height="66" fill="#000" opacity=".18" transform="translate(1.5 2)"/>
      <image href="/art/manifesti1/concerto.webp" x="258" y="58" width="48" height="66" preserveAspectRatio="none"/>
      <path d="M258 58h48v66h-48z" fill="url(#stz-ombra-o)" opacity=".35"/>
      <rect x="270" y="54" width="22" height="7" fill="#eadeb6" opacity=".85" transform="rotate(4 281 57)"/>
    </g>
    <g class="stz-cartello-bug" transform="rotate(2 280 196)">
      <path d="M281 174l-22 4M281 174l22 4" stroke="#6b5233" stroke-width=".5" opacity=".7"/>
      <rect x="255" y="177.5" width="54" height="36" fill="#000" opacity=".2"/>
      <rect x="254" y="176" width="54" height="36" fill="#fffdf6" stroke="#2a2a2a" stroke-width=".8"/>
      <rect x="254" y="176" width="54" height="9" fill="#1d1d1d"/>
      <text x="281" y="182.9" text-anchor="middle" class="stz-t stz-t--cartello" font-size="5.6" fill="#fffdf6"${adatta(t(lang, 'senzaBug'), 50, 5.6, 0.48)}>${esc(t(lang, 'senzaBug').toUpperCase())}</text>
      <text x="281" y="208" text-anchor="middle" class="stz-t stz-t--marker" font-size="19" fill="#b3121f">0</text>
      <circle cx="281" cy="174" r="1.8" fill="#9a9a9a" stroke="#555" stroke-width=".5"/>
    </g>
    <!-- sul muro di sinistra: il manifesto della sagra e la tag -->
    <image href="/art/manifesti1/sagra.webp" width="1" height="1" preserveAspectRatio="none" transform="matrix(44 10 0 62 28 70)"/>
    <path d="M44 70l12 4" stroke="#eadeb6" stroke-width="6" opacity=".85"/>
    <g transform="matrix(.82 .2 0 1 14 214)" class="stz-tag">
      <text x="0" y="0" class="stz-t stz-t--marker" font-size="28" fill="#b3121f" opacity=".88" transform="rotate(-8)">pzk</text>
      <path d="M8 2v9M30 -2v13M50 -6v7" stroke="#b3121f" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    </g>

    <!-- la mensola di rovere, coi libri, la coppa e il vinile -->
    <g class="stz-mensola">
      <path d="M338 126H482l-10 3H348Z" fill="#000" opacity=".22"/>
      <path d="M340 118H480l4 6H336Z" fill="url(#stz-legno-p)"/><path d="M340 118H480l4 6H336Z" fill="url(#stz-ombra-v)"/>
      <path d="M340 118H480" stroke="#e2b98a" stroke-width=".8"/>
      <path d="M350 124l6 10M470 124l-6 10" stroke="#2c2c30" stroke-width="2"/>
      <g><rect x="344" y="90" width="7" height="28" fill="#1446a0"/><rect x="351" y="94" width="6" height="24" fill="#c96a00"/><rect x="357" y="88" width="8" height="30" fill="#23864a"/><rect x="365" y="96" width="5" height="22" fill="#f4efe2"/>
        <rect x="370" y="92" width="7" height="26" fill="#b3121f" transform="rotate(12 373 118)"/>
        <path d="M344 90h33v28h-33z" fill="url(#stz-ombra-o)" opacity=".6"/>
        <path d="M346 96h5M358 94h7M346 112h5M352 100h4M358 112h7" stroke="#fff" stroke-width=".7" opacity=".55"/>
        <path d="M347.5 102v8M361 100v10" stroke="#e6c040" stroke-width=".9" opacity=".8"/></g>
      <g transform="translate(398 118)"><path d="M-6 0h12l-2 -4h-8z" fill="#3a2614"/><path d="M-5 -4h10v-2h-10z" fill="url(#stz-ottone)"/><path d="M-6 -20h12c0 8 -3 12 -6 14c-3 -2 -6 -6 -6 -14z" fill="url(#stz-ottone)"/><path d="M-6 -17c-4 0 -4 6 1 6M6 -17c4 0 4 6 -1 6" fill="none" stroke="#c8a24a" stroke-width="1.4"/><path d="M-3.5 -18c0 5 1 8 2 9" stroke="#fff6cc" stroke-width="1" opacity=".7"/><text x="0" y="-11" text-anchor="middle" class="stz-t stz-t--fa" font-size="6" fill="#5a4008">1°</text></g>
      <g transform="translate(440 118) rotate(-6)"><rect x="-14" y="-28" width="28" height="28" fill="#161616"/><circle cx="0" cy="-14" r="11" fill="#1a1a1a"/><circle cx="0" cy="-14" r="9" fill="none" stroke="#333" stroke-width=".4"/><circle cx="0" cy="-14" r="6.5" fill="none" stroke="#333" stroke-width=".4"/><path d="M-8 -20a10 10 0 0 1 6 -4" stroke="#fff" stroke-width=".8" opacity=".3" fill="none"/><circle cx="0" cy="-14" r="3.6" fill="#b3121f"/><circle cx="0" cy="-14" r=".6" fill="#ddd"/></g>
      <g transform="translate(468 118)"><path d="M-6 0l1 -8h10l1 8z" fill="#b4602a"/><path d="M-6 0l1 -8h3l-1 8z" fill="#000" opacity=".2"/><path d="M0 -8c-6 6 -8 18 -10 30M2 -8c4 8 4 16 8 26M0 -8c-1 8 -2 20 -3 34" fill="none" stroke="#3f7a4a" stroke-width="1"/>
        <g fill="#4f9a5c"><ellipse cx="-8" cy="8" rx="3" ry="1.8" transform="rotate(-30 -8 8)"/><ellipse cx="-10" cy="18" rx="3" ry="1.8" transform="rotate(20 -10 18)" fill="#3f8a4c"/><ellipse cx="6" cy="6" rx="3" ry="1.8" transform="rotate(30 6 6)"/><ellipse cx="9" cy="15" rx="3" ry="1.8" fill="#3f8a4c"/><ellipse cx="-2" cy="22" rx="3" ry="1.8" transform="rotate(-40 -2 22)"/><ellipse cx="-4" cy="-4" rx="3" ry="2" transform="rotate(-50 -4 -4)" fill="#5fae6c"/><ellipse cx="4" cy="-5" rx="3" ry="2" transform="rotate(40 4 -5)" fill="#5fae6c"/></g></g>
    </g>
    <!-- l'orologio da muro, con l'ora vera di Roma -->
    <g class="lab-stanza__orologio" data-suono="orologio" transform="translate(508 76)">
      <circle r="18" cx="1.4" cy="2" fill="#000" opacity=".22"/>
      <circle r="17.5" fill="url(#stz-plastica)"/>
      <circle r="15" fill="#fbf8ef"/>
      <circle r="15" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2"/>
      <g stroke="#161616">${Array.from({ length: 60 }, (_, i) => `<path d="M0 -13.6v${i % 5 ? 0.9 : i % 15 ? 2.2 : 3.2}" stroke-width="${i % 5 ? 0.35 : 1}" transform="rotate(${i * 6})"/>`).join('')}</g>
      <text y="6.6" text-anchor="middle" class="stz-t stz-t--mono" font-size="2.6" fill="#5a544c">ROMA</text>
      <path data-ore d="M0 2V-8" stroke="#161616" stroke-width="2.2" stroke-linecap="round"/>
      <path data-minuti d="M0 3V-12" stroke="#161616" stroke-width="1.3" stroke-linecap="round"/>
      <circle r="1.5" fill="#b3121f"/>
      <path d="M-10 -9a14 14 0 0 1 12 -5" stroke="#fff" stroke-width="2" opacity=".5" fill="none" stroke-linecap="round"/>
    </g>

    <!-- il letto sotto la finestra -->
    <g class="stz-letto">
      <ellipse cx="120" cy="322" rx="120" ry="10" fill="url(#stz-contatto)"/>
      <path d="M104 252V222q0 -10 10 -10h112q10 0 10 10V252Z" fill="url(#stz-legno-p)"/>
      <path d="M104 252V222q0 -10 10 -10h112q10 0 10 10V252Z" fill="url(#stz-ombra-v)" stroke="#3a2614" stroke-width="1.2"/>
      <path d="M114 220h112" stroke="#d9a878" stroke-width="2" stroke-linecap="round" opacity=".7"/>
      <polygon points="236,250 202,288 202,322 236,276" fill="#4b2f1c"/>
      <polygon points="104,248 236,248 202,288 18,288" fill="url(#stz-lenzuolo)"/>
      <polygon points="18,288 202,288 202,322 18,322" fill="url(#stz-legno-p)"/>
      <polygon points="18,288 202,288 202,322 18,322" fill="url(#stz-ombra-v)"/>
      <path d="M18 288h184" stroke="#3a2614" stroke-width="1.2"/>
      <path d="M116 260c-4 -10 2 -14 12 -14h40c10 0 14 4 10 14c-2 4 -60 4 -62 0z" fill="url(#stz-lenzuolo)" stroke="#b9a988" stroke-width=".8"/>
      <path d="M128 252c10 2 30 2 44 -1" stroke="#c8bb9c" stroke-width="1" fill="none"/>
    </g>
    <g transform="translate(178 268) scale(-.92 .92)"><g class="stz-lumaca stz-lumaca--letto">${lumaca(true)}</g></g>
    <g class="stz-coperta">
      <path d="M70 263C96 262 118 259 140 259C168 258 196 252 226 260L238 255V281L204 321C150 324 70 324 15 321V291Z" fill="url(#stz-coperta-g)"/>
      <path d="M70 263C96 262 118 259 140 259C168 258 196 252 226 260L238 255V281L204 321C150 324 70 324 15 321V291Z" fill="url(#stz-tela)" opacity=".35"/>
      <path d="M204 321V291L238 255V281Z" fill="#071a40" opacity=".5"/>
      <path d="M15 291L70 263M15 291H204L238 255" fill="none" stroke="#0a2458" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M52 272H216M35 281H210M15 302H204M15 312H204" fill="none" stroke="#f0763a" stroke-width="2.4" opacity=".8"/>
      <path d="M70 263C96 262 118 259 140 259C168 258 196 252 226 260" fill="none" stroke="#f3ead6" stroke-width="6" stroke-linecap="round"/>
      <path d="M90 300c6 4 16 6 24 4M150 306c8 3 18 3 26 0M60 286c10 3 20 3 30 0" fill="none" stroke="#06183d" stroke-width="1.6" opacity=".6"/>
      <path d="M100 296c6 3 12 4 18 3M160 302c6 2 12 2 18 0" fill="none" stroke="#6f9ae6" stroke-width="1" opacity=".45"/>
    </g>
    <!-- il calzino perso -->
    <path d="M226 334l10 -2l2 8q8 0 10 6l-14 2q-4 -6 -6 -10z" fill="#f4efe2" stroke="#3a3a3a" stroke-width=".7"/><path d="M226 334l10 -2l.6 3l-10 2z" fill="#b3121f"/>

    <!-- la scrivania di rovere -->
    <g class="stz-scrivania">
      <ellipse cx="450" cy="314" rx="170" ry="9" fill="url(#stz-contatto)" opacity=".8"/>
      <rect x="302" y="232" width="6" height="40" fill="#2c2c30"/>
      <polygon points="300,232 536,232 604,258 294,258" fill="url(#stz-legno-p)"/>
      <polygon points="300,232 536,232 604,258 294,258" fill="url(#stz-ombra-v)" opacity=".7"/>
      <path d="M300 232H536" stroke="#e6bf92" stroke-width="1"/>
      <rect x="294" y="258" width="310" height="10" fill="url(#stz-legno-p)"/>
      <rect x="294" y="258" width="310" height="10" fill="#000" opacity=".28"/>
      <path d="M294 258.4H604" stroke="#f0cfa6" stroke-width=".8" opacity=".8"/>
      <rect x="296" y="268" width="8" height="44" fill="#2c2c30"/><rect x="296" y="268" width="2" height="44" fill="#55555f"/>
      <rect x="520" y="268" width="80" height="44" fill="url(#stz-legno-p)"/>
      <rect x="520" y="268" width="80" height="44" fill="url(#stz-ombra-o)" stroke="#3a2614" stroke-width=".8"/>
      <path d="M520 282.5H600M520 296.5H600" stroke="#2e1d10" stroke-width="1"/><path d="M520 283.5H600M520 297.5H600" stroke="#e2b98a" stroke-width=".5" opacity=".6"/>
      <g fill="#c9c9cf" stroke="#55555f" stroke-width=".5"><rect x="552" y="273" width="16" height="3" rx="1.5"/><rect x="552" y="287" width="16" height="3" rx="1.5"/><rect x="552" y="301" width="16" height="3" rx="1.5"/></g>
      <image href="/art/adesivi/pzkkonet.webp" x="524" y="280" width="30" height="18" transform="rotate(-6 539 289)"/>
    </g>
    <!-- il case del pc sotto la scrivania, col vetro e le ventole rgb -->
    <g class="stz-pc" data-suono="pc">
      <ellipse cx="330" cy="321" rx="22" ry="3.4" fill="url(#stz-contatto)"/>
      <rect x="314" y="266" width="32" height="54" rx="1.5" fill="url(#stz-plastica)"/>
      <rect x="317" y="269" width="22" height="48" rx="1" fill="#0b0b10" stroke="#3a3a44" stroke-width=".6"/>
      <g class="stz-rgb" fill="none" stroke-width="1.4">
        <circle cx="328" cy="279" r="6" stroke="#ff2bd6"/><circle cx="328" cy="295" r="6" stroke="#2bd9ff"/>
        <path d="M318 312h20" stroke="#ccff00"/>
      </g>
      <g stroke="#2a2a33" stroke-width=".8"><path d="M323 279h10M328 274v10M323 295h10M328 290v10"/></g>
      <path d="M318 270l8 0l-8 16z" fill="#fff" opacity=".08"/>
      <circle cx="343" cy="270" r=".9" class="stz-pc-led" fill="#4dff88"/>
      <path d="M340 274v40" stroke="#000" stroke-width=".6" opacity=".6"/>
    </g>
    <!-- i cavi e la ciabatta -->
    <g fill="none" stroke="#1f1f24" stroke-width="1.8" stroke-linecap="round">
      <path d="M430 268c-4 20 10 26 2 40c-6 10 8 14 24 14"/><path d="M500 268c6 14 -12 18 -4 30c6 8 -6 18 -30 24"/><path d="M346 300c20 4 30 6 56 2c10 -2 30 16 60 18"/>
      <path d="M470 268c-2 6 6 8 2 14c-3 4 3 6 0 10" stroke="#e8e4da" stroke-width="1.2"/>
    </g>
    <rect x="452" y="318" width="52" height="9" rx="2" fill="#f4efe2" stroke="#3a3a3a" stroke-width=".8"/><path d="M453 325.6h50" stroke="#000" stroke-width="1" opacity=".15"/><circle cx="498" cy="322.5" r="2" fill="#ff5a4f" class="stz-ciabatta"/>
    <g fill="#1d1d22"><rect x="458" y="315" width="6" height="6" rx="1"/><rect x="470" y="315" width="6" height="6" rx="1"/><rect x="482" y="315" width="6" height="6" rx="1"/></g>

    <!-- carte, tazza, tappetino, tastiera meccanica, mouse, sveglia digitale -->
    <g class="stz-carte"><polygon points="306,240 334,236 340,252 310,256" fill="#fffdf6" stroke="#c9b48a" stroke-width=".6"/><polygon points="310,238 336,240 336,254 308,252" fill="#f3ead6" stroke="#c9b48a" stroke-width=".6"/><path d="M314 244h16M314 247h12M314 250h18" stroke="#8a7550" stroke-width=".6"/><circle cx="326" cy="246" r="5" fill="none" stroke="#7a4a20" stroke-width=".9" opacity=".4"/></g>
    <g class="stz-tazza" data-suono="tazza" transform="translate(342 236)">
      <ellipse cx="7" cy="15.4" rx="8" ry="1.6" fill="#000" opacity=".3"/>
      <path d="M0 0h12v12a3 3 0 0 1 -3 3h-6a3 3 0 0 1 -3 -3z" fill="#b3121f"/><path d="M0 0h12v12a3 3 0 0 1 -3 3h-6a3 3 0 0 1 -3 -3z" fill="url(#stz-ombra-o)"/>
      <path d="M12 3h2a3 3 0 0 1 0 6h-2" fill="none" stroke="#8a0d17" stroke-width="1.6"/>
      <ellipse cx="6" cy="0" rx="6" ry="1.6" fill="#f4efe2"/><ellipse cx="6" cy=".3" rx="5" ry="1.2" fill="#3b2010"/>
      <path d="M2 2v9" stroke="#fff" stroke-width="1" opacity=".35" stroke-linecap="round"/>
      <text x="6" y="10" text-anchor="middle" class="stz-t stz-t--fa" font-size="5" fill="#fff">pzk</text>
      <g class="stz-vapore" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"><path d="M3 -3c-3 -4 3 -6 0 -10"/><path d="M8 -3c-3 -4 3 -6 0 -10"/></g>
    </g>
    <polygon points="380,241 520,241 526,258 372,258" fill="#17171c"/><path d="M380 241.5H520" stroke="#3a3a44" stroke-width=".6"/>
    <g class="stz-tastiera" data-suono="tastiera">
      <polygon points="390,243 464,243 470,256 384,256" fill="#2a2a30"/>
      <polygon points="384,256 470,256 470,257.6 384,257.6" fill="#0d0d10"/>
      <g class="stz-rgb-tasti"><polygon points="384,256 470,256 472,258.6 382,258.6" fill="#ff2bd6" opacity=".5"/></g>
      <g fill="#e9e4d8">${Array.from({ length: 4 }, (_, r) => Array.from({ length: 14 - (r === 3 ? 6 : 0) }, (_, c) => {
        const y = 244.4 + r * 2.9, w = 4.2 + r * 0.12, x0 = 390.6 - r * 1.35
        if (r === 3) return c === 3 ? `<rect x="${(x0 + 3 * (w + 0.7)).toFixed(2)}" y="${y.toFixed(2)}" width="${(w * 6).toFixed(2)}" height="2.2" rx=".4"/>` : c < 3 || c > 3 ? `<rect x="${(x0 + (c < 3 ? c : c + 6) * (w + 0.7)).toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="2.2" rx=".4" fill="#c9c3b4"/>` : ''
        return `<rect x="${(x0 + c * (w + 0.7)).toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="2.2" rx=".4"${(r + c) % 7 === 0 ? ' fill="#b3121f"' : ''}/>`
      }).join('')).join('')}</g>
    </g>
    <g class="stz-mouse"><path d="M488 250c0 -4 8 -4 8 0v4c0 3 -8 3 -8 0z" fill="#e9e4d8" stroke="#2a2a30" stroke-width=".6"/><path d="M492 246.2v3" stroke="#2a2a30" stroke-width=".5"/><path d="M489.4 249c.4 -1.6 1.4 -2 2 -2" stroke="#fff" stroke-width=".6" fill="none"/></g>
    <g class="stz-sveglia" data-suono="sveglia">
      <ellipse cx="530" cy="252.6" rx="16" ry="1.6" fill="#000" opacity=".35"/>
      <rect x="514" y="239" width="31" height="13" rx="2.4" fill="url(#stz-plastica)"/>
      <rect x="516.4" y="241.2" width="26.2" height="8.6" rx="1" fill="#120606"/>
      <text class="stz-t stz-t--mono lab-stanza__sveglia" data-sveglia x="529.5" y="248.3" text-anchor="middle" font-size="6.6" fill="#ff3b2f" textLength="22" lengthAdjust="spacingAndGlyphs">00:00</text>
    </g>

    <!-- il monitor con le finestre delle app e la webcam -->
    <g class="lab-stanza__monitor" data-suono="schermo">
      <path d="M420 244h20l3 2h-26z" fill="#000" opacity=".4"/>
      <path d="M414 242h32l2 3h-36z" fill="url(#stz-plastica)"/>
      <path d="M426 214h8l2 28h-12z" fill="url(#stz-plastica)"/><path d="M427 216v24" stroke="#55555f" stroke-width=".6"/>
      <rect x="380" y="149" width="100" height="66" rx="3" fill="url(#stz-plastica)"/>
      <rect x="380.5" y="149.5" width="99" height="65" rx="3" fill="none" stroke="#4a4a54" stroke-width=".6"/>
      <rect x="385" y="154" width="90" height="56" rx="1" fill="#060608"/>
      <g class="lab-stanza__display" clip-path="url(#stz-display)">
        <rect x="385" y="154" width="90" height="56" fill="url(#stz-schermo)"/>
        <g transform="translate(430 196) scale(.3)" opacity=".3"><circle cx="-6" cy="-28" r="22" fill="none" stroke="#ccff00" stroke-width="5"/><path d="M-50 0H45" stroke="#ccff00" stroke-width="5"/></g>
        <g class="lab-stanza__apps">${finestre}</g>
        <rect x="385" y="205" width="90" height="5" fill="#0d1b22" opacity=".92"/>
        <rect class="stz-cursore" x="389" y="206.5" width="4" height="2" fill="#ccff00"/>
        <polygon points="385,154 430,154 385,186" fill="#fff" opacity=".05"/>
      </g>
      <g class="stz-spento"><path d="M392 160l20 -4M392 168l10 -2" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".1"/><circle cx="472" cy="212.4" r="1" fill="#ff9a2a"/></g>
      <circle cx="430" cy="212.4" r=".7" fill="#7a7a84"/>
      <!-- la webcam sopra il monitor -->
      <g class="stz-webcam"><rect x="422" y="144" width="16" height="6" rx="3" fill="#1b1b20"/><circle cx="430" cy="147" r="1.9" fill="#05070c" stroke="#3a3a44" stroke-width=".5"/><circle cx="430.5" cy="146.5" r=".5" fill="#7fb4ff"/><circle class="stz-webcam-led" cx="435.2" cy="147" r=".55" fill="#ff3030"/></g>
      <g transform="rotate(-7 383 151)"><rect x="377" y="145" width="13" height="13" fill="#ffd400"/><path d="M377 145h13v3h-13z" fill="#000" opacity=".06"/><text x="383.5" y="153.4" text-anchor="middle" class="stz-t stz-t--mano" font-size="4.4" fill="#1446a0">todo</text></g>
      <g class="stz-badge" transform="rotate(-8 482 152)"><circle cx="482" cy="152" r="8.5" fill="#b3121f" stroke="#fffdf6" stroke-width="1.6"/><text class="lab-stanza__piu" x="482" y="155.6" text-anchor="middle" font-size="9.5"></text></g>
      <g transform="rotate(-8 382 202)"><rect x="376" y="196" width="12" height="12" fill="#ccff00"/><text x="382" y="203.6" text-anchor="middle" class="stz-t stz-t--mano" font-size="4" fill="#161616">deploy!</text></g>
    </g>
    <!-- le casse da studio, frontale nero e fianchi in noce -->
    <g class="lab-stanza__cassa" data-suono="casse">
      ${[[350, 362.5, ''], [486, 498.5, ' stz-cassa--2']].map(([x, c, k]) => `<g class="stz-cassa${k}">
        <rect x="${x + 1}" y="243.4" width="25" height="2" rx="1" fill="#000" opacity=".4"/>
        <rect x="${x}" y="186" width="25" height="58" rx="2.4" fill="url(#stz-plastica)"/>
        <rect x="${x}" y="186" width="25" height="58" rx="2.4" fill="none" stroke="#4a4a54" stroke-width=".6"/>
        <circle cx="${c}" cy="199" r="5" fill="#0d0d10" stroke="#55555f" stroke-width=".6"/><circle cx="${c}" cy="199" r="2.2" fill="#c9c9cf"/><circle cx="${c - 0.7}" cy="198.3" r=".6" fill="#fff"/>
        <g class="stz-woofer"><circle cx="${c}" cy="224" r="9.5" fill="#1a1a1f" stroke="#55555f" stroke-width=".8"/><circle cx="${c}" cy="224" r="7.2" fill="#2a2a32"/><circle cx="${c}" cy="224" r="3" fill="#3a3a44"/><path d="M${c - 5} ${219}a7 7 0 0 1 6 -2" stroke="#fff" stroke-width=".7" opacity=".25" fill="none"/></g>
        <circle cx="${c}" cy="239" r=".8" class="stz-cassa-led" fill="#4dff88"/>
      </g>`).join('')}
    </g>
    <!-- la lampada da tavolo, rossa, a bracci -->
    <g class="lab-stanza__lampada" data-suono="lampada">
      <ellipse cx="561" cy="254" rx="16" ry="3" fill="#000" opacity=".35"/>
      <ellipse cx="560" cy="252" rx="14" ry="4" fill="url(#stz-plastica)"/><ellipse cx="560" cy="250.8" rx="11" ry="2.4" fill="#2e2e34"/>
      <path d="M560 250L574 198L540 168" fill="none" stroke="#1c1c20" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M560 250L574 198L540 168" fill="none" stroke="#6a6a74" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.8 -.4)"/>
      <path d="M566 226l8 -2M570 212l8 -2" stroke="#8a8a94" stroke-width="1"/><circle cx="574" cy="198" r="3" fill="#b3121f" stroke="#5a070e" stroke-width=".6"/><circle cx="560" cy="250" r="2" fill="#b3121f"/>
      <path d="M534 158L550 166L540 190Q526 192 516 182Z" fill="url(#stz-pelle)" stroke="#3a0408" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M536 162L546 167" stroke="#ff8a8a" stroke-width="1.2" opacity=".6" stroke-linecap="round"/>
      <ellipse class="stz-lampadina" cx="528" cy="186" rx="7" ry="3.5" fill="#6b6459" transform="rotate(25 528 186)"/>
    </g>

    <!-- la sedia da gamer e la chiocciola al lavoro -->
    <g class="stz-sedia-dietro">
      <ellipse cx="270" cy="363" rx="52" ry="9" fill="url(#stz-contatto)"/>
      <path d="M268 312v42" stroke="#26262c" stroke-width="7"/><path d="M266 312v42" stroke="#55555f" stroke-width="1.2"/>
      <g stroke="#1d1d22" stroke-width="4" stroke-linecap="round"><path d="M268 352l-30 6M268 352l30 6M268 352l-14 12M268 352l14 12"/></g>
      <g fill="#0d0d10"><circle cx="236" cy="360" r="3.4"/><circle cx="300" cy="360" r="3.4"/><circle cx="253" cy="366" r="3.4"/><circle cx="283" cy="366" r="3.4"/></g>
      <path d="M218 304V236q0 -12 12 -12h6q12 0 12 12V304Z" fill="url(#stz-pelle)" stroke="#2a0306" stroke-width="1.2"/>
      <path d="M213 300V246q0 -8 6 -10V302ZM253 300V246q0 -8 -6 -10V302Z" fill="#1d1d22"/>
      <path d="M233 228v74" stroke="#1d1d22" stroke-width="4"/><path d="M233 228v74" stroke="#f4efe2" stroke-width="1.6"/>
      <path d="M222 252h22M222 276h22" stroke="#3a0408" stroke-width=".8" stroke-dasharray="1.4 1"/>
      <rect x="224" y="230" width="18" height="9" rx="4" fill="#1d1d22"/><rect x="226.5" y="232.6" width="13" height="3.6" rx="1.8" fill="#b3121f" opacity=".8"/>
      <g class="stz-cartello" transform="rotate(6 232 240)"><path d="M232 236l-26 16h16z" fill="none" stroke="#3a3a3a" stroke-width=".6"/><rect x="190.8" y="253.2" width="48" height="22" rx="2" fill="#000" opacity=".25"/><rect x="190" y="252" width="48" height="22" rx="2" fill="#fffdf6" stroke="#2a2a2a" stroke-width=".8"/><text x="214" y="261.4" text-anchor="middle" class="stz-t stz-t--cartello" font-size="6.6" fill="#b3121f"${adatta(dnd1, 42, 6.6, 0.48)}>${esc(dnd1.toUpperCase())}</text><text x="214" y="270.4" text-anchor="middle" class="stz-t stz-t--cartello" font-size="6.6" fill="#b3121f"${adatta(dnd2, 42, 6.6, 0.48)}>${esc(dnd2.toUpperCase())}</text></g>
      <path d="M226 306q42 -6 82 0v8q-40 6 -82 0z" fill="#6e0a12" stroke="#2a0306" stroke-width="1"/><path d="M230 307q38 -5 74 0" stroke="#d23a46" stroke-width=".8" fill="none" opacity=".7"/>
    </g>
    <g class="lab-stanza__riverbero"><ellipse cx="318" cy="256" rx="50" ry="42" fill="url(#stz-blu)"/></g>
    <g transform="translate(266 306)"><g class="stz-lumaca stz-lumaca--sedia">${lumaca(false)}</g></g>
    <g class="stz-codice" font-size="8">
      <text x="400" y="240" class="stz-t stz-t--mono" fill="#1446a0" style="--d:0s">&lt;/&gt;</text>
      <text x="432" y="232" class="stz-t stz-t--mono" fill="#23864a" style="--d:.8s">{ }</text>
      <text x="420" y="222" class="stz-t stz-t--mono" fill="#b3121f" style="--d:1.6s">;</text>
    </g>
    <g class="stz-pausa" fill="#fffdf6" stroke="#161616" stroke-width="1"><circle cx="306" cy="230" r="3"/><circle cx="314" cy="222" r="4"/><circle cx="324" cy="212" r="5"/></g>

    <!-- il tappeto di lana (foto), il cartone della pizza, il cestino, la pallina di carta -->
    <g class="stz-tappeto"><ellipse cx="331" cy="396" rx="150" ry="28" fill="url(#stz-contatto)" opacity=".6"/><image href="${A}tappeto.webp" x="170" y="352" width="322" height="80" preserveAspectRatio="none"/></g>
    <g class="stz-pizza" transform="translate(96 384)">
      <ellipse cx="36" cy="24" rx="40" ry="6" fill="url(#stz-contatto)"/>
      <polygon points="0,10 56,4 72,22 14,30" fill="#d9bf8c" stroke="#8f6f42" stroke-width=".8"/>
      <polygon points="0,10 56,4 50,-14 -6,-8" fill="#ead6a8" stroke="#8f6f42" stroke-width=".8"/>
      <polygon points="0,10 56,4 50,-14 -6,-8" fill="url(#stz-ombra-v)" opacity=".5"/>
      <text x="22" y="0" text-anchor="middle" class="stz-t stz-t--pizza" font-size="9" fill="#b3121f" transform="rotate(-6 22 -1)"${adatta(t(lang, 'pizza'), 40, 9, 0.62)}>${esc(t(lang, 'pizza'))}</text>
      <ellipse cx="42" cy="18" rx="5" ry="2.6" fill="#a86a1a" opacity=".35"/><ellipse cx="22" cy="-6" rx="3" ry="1.6" fill="#a86a1a" opacity=".25"/>
    </g>
    <g class="stz-cestino">
      <ellipse cx="592" cy="402" rx="20" ry="4" fill="url(#stz-contatto)"/>
      <path d="M570 352h40l-5 50h-30z" fill="#3a3a42"/>
      <path d="M570 352h40l-5 50h-30z" fill="url(#stz-ombra-o)"/>
      <g stroke="#1d1d22" stroke-width=".6" opacity=".9">${Array.from({ length: 9 }, (_, i) => `<path d="M${572 + i * 4.5} 354L${576.5 + i * 3.4} 400"/>`).join('')}<path d="M571 364h38M572 376h36M573 388h34"/></g>
      <ellipse cx="590" cy="352" rx="20" ry="5" fill="#1d1d22"/><ellipse cx="590" cy="352" rx="20" ry="5" fill="none" stroke="#6a6a74" stroke-width="1"/>
      <g fill="#f4efe2" stroke="#8a7550" stroke-width=".6"><circle cx="584" cy="348" r="5"/><circle cx="595" cy="346" r="4.5"/></g>
    </g>
    <circle cx="548" cy="412" r="6" fill="#f4efe2" stroke="#8a7550" stroke-width=".7"/><path d="M545 409l4 3l-2 3M550 408l1 5" stroke="#8a7550" stroke-width=".5" fill="none"/><ellipse cx="550" cy="418" rx="6" ry="1.4" fill="#000" opacity=".25"/>

    <!-- la porta sul muro di destra, col cartello -->
    <g class="stz-porta" data-suono="porta">
      <polygon points="589,86 640,74 640,332 589,304" fill="#efe6d2"/>
      <polygon points="592,88 640,77 640,329 592,302" fill="url(#stz-legno-p)"/>
      <polygon points="592,88 640,77 640,329 592,302" fill="url(#stz-ombra-o)" opacity=".9"/>
      <polygon points="598,104 634,96 634,180 598,184" fill="#000" opacity=".08" stroke="#2e1d10" stroke-width="1"/>
      <polygon points="598,200 634,198 634,300 598,284" fill="#000" opacity=".08" stroke="#2e1d10" stroke-width="1"/>
      <path d="M599 105l34 -8M599 201l34 -2" stroke="#e2b98a" stroke-width=".6" opacity=".6"/>
      <path d="M598 196h8" stroke="url(#stz-ottone)" stroke-width="2.4" stroke-linecap="round"/><circle cx="600" cy="196" r="2.4" fill="url(#stz-ottone)"/><circle cx="601" cy="204" r="1.2" fill="#3a2a10"/>
      <g transform="matrix(.9 -.12 0 1 586 210)"><path d="M14 -10l-10 12h22z" fill="none" stroke="#3a3a3a" stroke-width=".6"/><rect x="1" y="1.4" width="30" height="24" rx="2" fill="#000" opacity=".25"/><rect x="0" y="0" width="30" height="24" rx="2" fill="#ffd400" stroke="#161616" stroke-width=".8"/><path d="M0 19h30v3h-30z" fill="#161616" opacity=".85"/><text x="15" y="9.4" text-anchor="middle" class="stz-t stz-t--cartello" font-size="5.6"${adatta(lav1, 26, 5.6, 0.48)}>${esc(lav1.toUpperCase())}</text><text x="15" y="16.4" text-anchor="middle" class="stz-t stz-t--cartello" font-size="5.6"${adatta(lav2, 26, 5.6, 0.48)}>${esc(lav2.toUpperCase())}</text></g>
    </g>
    <image href="/art/manifesti2/gatto.webp" width="1" height="1" preserveAspectRatio="none" transform="matrix(32 -12 0 70 550 70)"/>
    <!-- la monstera davanti, a cornice (foto scontornata) -->
    <g class="stz-pianta"><image href="${A}pianta.webp" x="-34" y="294" width="118" height="177" preserveAspectRatio="xMidYMid meet"/></g>

    <!-- il buio, con i buchi dove c'è luce -->
    <rect class="lab-stanza__buio" width="640" height="440" mask="url(#stz-maschera)"/>
    <!-- le luci, sopra il buio -->
    <!-- la striscia led dietro la scrivania e il bagliore dello schermo sul muro: quando è online -->
    <g class="lab-stanza__led"><ellipse cx="430" cy="176" rx="132" ry="52" fill="url(#stz-led-g)"/></g>
    <g class="lab-stanza__bagliore"><ellipse cx="430" cy="236" rx="70" ry="22" fill="url(#stz-cono-schermo)"/></g>
    <g class="lab-stanza__rgb"><circle cx="328" cy="279" r="11" fill="#ff2bd6" opacity=".22"/><circle cx="328" cy="295" r="11" fill="#2bd9ff" opacity=".2"/><ellipse cx="427" cy="258" rx="46" ry="4" fill="#ff2bd6" opacity=".25"/><ellipse cx="529" cy="246" rx="16" ry="7" fill="#ff3b2f" opacity=".16"/></g>
    <g class="lab-stanza__raggio"><polygon points="134,162 238,162 330,360 150,380" fill="url(#stz-raggio-g)"/></g>
    <g class="lab-stanza__luna"><polygon points="134,162 238,162 250,300 70,320" fill="url(#stz-luna-g)"/></g>
    <polygon class="lab-stanza__cono" points="516,184 540,190 590,260 430,260" fill="url(#stz-cono-g)"/>
    <g class="lab-stanza__alone"><ellipse cx="510" cy="232" rx="170" ry="110" fill="url(#stz-lume)"/><circle cx="528" cy="186" r="12" fill="#fff6c8" opacity=".9"/></g>
    <g class="lab-stanza__lucine">${lucine.map((l) => `<g style="--d:${l.d}s"><circle cx="${l.x}" cy="${l.y}" r="7" fill="${l.col}" opacity=".25"/><circle cx="${l.x}" cy="${l.y}" r="2.6" fill="${l.col}"/></g>`).join('')}</g>
    <g class="lab-stanza__onde">
      <g fill="none" stroke="#ccff00" stroke-width="2" stroke-linecap="round" class="stz-archi">
        <path d="M344 206q-8 12 0 24"/><path d="M338 200q-12 18 0 36"/><path d="M517 206q8 12 0 24"/><path d="M523 200q12 18 0 36"/>
      </g>
      <g class="stz-note">
        ${nota(338, 176, -30, 0, '#ccff00')}${nota(352, 170, -14, 0.9, '#ffd400', 0.85)}${nota(330, 186, -40, 1.8, '#fffdf6', 0.8)}
        ${nota(504, 172, 26, 0.45, '#ccff00')}${nota(492, 166, 12, 1.35, '#ffd400', 0.85)}${nota(512, 184, 36, 2.25, '#fffdf6', 0.8)}
      </g>
    </g>
    <g class="stz-zzz">
      <text x="128" y="218" class="stz-t stz-t--marker" font-size="16" fill="#fffdf6" stroke="#161616" stroke-width=".8" style="--d:0s">z</text>
      <text x="140" y="204" class="stz-t stz-t--marker" font-size="12" fill="#fffdf6" stroke="#161616" stroke-width=".8" style="--d:1.1s">z</text>
      <text x="150" y="192" class="stz-t stz-t--marker" font-size="9" fill="#fffdf6" stroke="#161616" stroke-width=".8" style="--d:2.2s">z</text>
    </g>
  </svg>`
}

// ── i suoni della stanza: tutti sintetizzati qui con Web Audio, niente file ──
// L'AudioContext nasce al primo clic (mai prima di un gesto) e si chiude quando la scheda smonta.
// Volume moderato: un compressore e un master basso, così nessun suono salta fuori dalle casse.
function suoni() {
  let ctx = null, master = null, rumore = null
  function apri() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    try { ctx = new AC() } catch { return null }
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 4
    master = ctx.createGain(); master.gain.value = 0.3
    master.connect(comp); comp.connect(ctx.destination)
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = rumore.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    return ctx
  }
  // uscita con panorama (se c'è)
  function uscita(nodo, pan = 0) {
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); nodo.connect(p); p.connect(master) } else nodo.connect(master)
  }
  function inviluppo(g, t, a, picco, dec, tenuta = 0) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(picco, t + a)
    if (tenuta) g.gain.setValueAtTime(picco, t + a + tenuta)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + tenuta + dec)
  }
  // un colpo di rumore filtrato (clic, tasti, rullante, piatti)
  function soffio(t, { f = 2000, q = 1, tipo = 'bandpass', picco = 0.4, a = 0.002, dec = 0.03, tenuta = 0, pan = 0 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = rumore; s.loop = true
    const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q
    const g = ctx.createGain(); inviluppo(g, t, a, picco, dec, tenuta)
    s.connect(fl); fl.connect(g); uscita(g, pan)
    s.start(t, Math.random() * 0.8); s.stop(t + a + tenuta + dec + 0.05)
  }
  // un tono con la sua discesa (legno, cassa, beep, campanellino)
  function tono(t, { f = 440, f2 = 0, tipo = 'sine', picco = 0.25, a = 0.003, dec = 0.2, tenuta = 0, pan = 0, filtro = 0 } = {}) {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t)
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + tenuta + dec)
    const g = ctx.createGain(); inviluppo(g, t, a, picco, dec, tenuta)
    if (filtro) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filtro; o.connect(fl); fl.connect(g) } else o.connect(g)
    uscita(g, pan)
    o.start(t); o.stop(t + a + tenuta + dec + 0.05)
  }
  const r = (a, b) => a + Math.random() * (b - a)

  const SUONI = {
    // l'interruttore a bilanciere della lampada: due scatti di plastica e un tonfo
    lampada(t) {
      soffio(t, { f: 3600, q: 2.2, picco: 0.55, dec: 0.012, pan: 0.6 })
      tono(t, { f: 210, f2: 90, picco: 0.22, dec: 0.05, pan: 0.6 })
      soffio(t + 0.065, { f: 2500, q: 3, picco: 0.3, dec: 0.01, pan: 0.6 })
      tono(t + 0.08, { f: 100, tipo: 'sawtooth', filtro: 260, picco: 0.035, a: 0.02, dec: 0.5, pan: 0.6 })
    },
    // toc toc toc sul legno, poi la chiocciola fa «mh?»
    bussa(t) {
      for (const [k, dt] of [[1, 0], [0.85, 0.19], [1.05, 0.36]]) {
        tono(t + dt, { f: 165 * k, f2: 70, picco: 0.5, dec: 0.12, pan: 0.8 })
        soffio(t + dt, { f: 950 * k, q: 0.9, picco: 0.32, dec: 0.05, pan: 0.8 })
      }
      tono(t + 0.72, { f: 520, f2: 880, tipo: 'triangle', picco: 0.09, a: 0.03, dec: 0.2, pan: -0.2 })
    },
    // tastiera meccanica: clic acuto, clack del tasto, «thock» di fondo corsa, ogni tanto la barra
    tastiera(t) {
      let x = t
      for (let i = 0; i < 16; i++) {
        const barra = i % 6 === 5, pan = r(-0.15, 0.25)
        soffio(x, { f: barra ? 1400 : r(3600, 5200), q: 1.4, picco: barra ? 0.25 : 0.32, dec: 0.009, pan })
        soffio(x + 0.004, { f: barra ? 700 : r(1600, 2200), q: 2, picco: 0.2, dec: barra ? 0.04 : 0.02, pan })
        tono(x + 0.006, { f: barra ? 150 : r(240, 320), picco: 0.12, dec: 0.03, pan })
        x += r(0.055, 0.13) + (i % 5 === 4 ? 0.12 : 0)
      }
    },
    // il case: ventole che salgono, il disco che cerca, il beep dell'avvio
    pc(t) {
      soffio(t, { f: 320, q: 0.6, tipo: 'lowpass', picco: 0.16, a: 0.5, tenuta: 1.4, dec: 0.8, pan: -0.3 })
      soffio(t, { f: 1800, q: 4, picco: 0.025, a: 0.7, tenuta: 1.2, dec: 0.8, pan: -0.3 })
      tono(t, { f: 118, picco: 0.035, a: 0.4, tenuta: 1.5, dec: 0.7, pan: -0.3 })
      for (let i = 0; i < 6; i++) soffio(t + 0.4 + r(0, 1.6), { f: 5200, q: 7, picco: 0.08, dec: 0.006, pan: -0.3 })
      tono(t + 0.25, { f: 1000, tipo: 'square', filtro: 2400, picco: 0.035, dec: 0.08, pan: -0.3 })
    },
    // lo schermo: il ronzio del monitor e un accordo d'accensione
    schermo(t) {
      soffio(t, { f: 260, q: 0.7, tipo: 'lowpass', picco: 0.08, a: 0.3, tenuta: 0.8, dec: 0.6 })
      const accordo = [523.25, 659.25, 783.99, 1046.5]
      accordo.forEach((f, i) => tono(t + 0.08 + i * 0.07, { f, tipo: 'triangle', picco: 0.06, a: 0.01, dec: 0.9 - i * 0.12, pan: 0.1 }))
    },
    // le casse: con Spotify un giro di batteria a 112 bpm, se no il «tum» di quando si accendono
    casse(t, stato) {
      if (stato.musica) {
        const s = 60 / 112 / 4
        for (let i = 0; i < 32; i++) {
          const x = t + i * s
          if (i % 8 === 0 || i % 16 === 10) tono(x, { f: 150, f2: 42, picco: 0.6, dec: 0.2 })
          if (i % 8 === 4) { soffio(x, { f: 1900, q: 0.7, picco: 0.3, dec: 0.12 }); tono(x, { f: 200, f2: 160, picco: 0.12, dec: 0.07 }) }
          if (i % 2 === 0) soffio(x, { f: 8200, tipo: 'highpass', picco: i % 4 === 2 ? 0.1 : 0.05, dec: 0.025, pan: 0.3 })
          if (i % 4 === 0) tono(x, { f: [55, 55, 65.41, 49][Math.floor(i / 8) % 4], tipo: 'sawtooth', filtro: 380, picco: 0.12, dec: s * 3.2 })
        }
      } else {
        tono(t, { f: 62, f2: 40, picco: 0.4, dec: 0.12 })
        soffio(t, { f: 380, tipo: 'lowpass', picco: 0.18, dec: 0.08 })
        for (let i = 0; i < 5; i++) soffio(t + 0.15 + r(0, 0.5), { f: 6000, q: 3, picco: 0.04, dec: 0.004 })
      }
    },
    // la finestra: la città lontana, un motorino; di giorno i passeri, di notte i grilli
    finestra(t, stato) {
      soffio(t, { f: 480, q: 0.5, tipo: 'lowpass', picco: stato.notte ? 0.05 : 0.08, a: 0.6, tenuta: 1.6, dec: 1, pan: -0.5 })
      tono(t + 0.4, { f: 95, f2: 150, tipo: 'sawtooth', filtro: 700, picco: 0.025, a: 0.5, tenuta: 0.6, dec: 0.9, pan: -0.7 })
      if (stato.notte) {
        for (let g = 0; g < 5; g++) for (let i = 0; i < 4; i++) tono(t + 0.2 + g * 0.48 + i * 0.034, { f: 4650, picco: 0.035, a: 0.004, dec: 0.022, pan: -0.4 })
      } else {
        for (let i = 0; i < 7; i++) {
          const x = t + 0.15 + i * r(0.16, 0.34), f = r(2800, 3600)
          tono(x, { f, f2: f * 1.35, picco: 0.05, a: 0.006, dec: 0.05, pan: -0.5 })
          tono(x + 0.07, { f: f * 1.25, f2: f * 0.85, picco: 0.04, a: 0.006, dec: 0.06, pan: -0.5 })
        }
      }
    },
    // tic tac dell'orologio da muro
    orologio(t) { for (let i = 0; i < 4; i++) soffio(t + i * 0.5, { f: i % 2 ? 2300 : 3100, q: 6, picco: 0.28, dec: 0.016, pan: 0.6 }) },
    // il cucchiaino contro la tazza
    tazza(t) {
      for (const [f, p, d] of [[2620, 0.1, 0.5], [3930, 0.05, 0.35], [5310, 0.03, 0.2]]) {
        tono(t, { f, picco: p, dec: d, pan: -0.3 })
        tono(t + 0.16, { f: f * 1.01, picco: p * 0.6, dec: d * 0.8, pan: -0.3 })
      }
    },
    // la sveglia digitale: bip bip bip, due volte
    sveglia(t) { for (let g = 0; g < 2; g++) for (let i = 0; i < 3; i++) tono(t + g * 0.55 + i * 0.11, { f: 2050, tipo: 'square', filtro: 3500, picco: 0.045, a: 0.004, dec: 0.06, pan: 0.5 }) },
  }

  return {
    pronto: () => !!ctx && ctx.state === 'running',
    suona(nome, stato = {}) {
      const f = SUONI[nome]
      if (!f || !apri()) return
      try { f(ctx.currentTime + 0.02, stato) } catch { /* un suono che non parte non rompe la stanza */ }
    },
    chiudi() { if (ctx) { ctx.close().catch(() => {}); ctx = null } },
  }
}

function battuta(lang, a, n, buio) {
  const b = (T[lang] || T.en).battute
  if (!a.online) {
    if (a.track) return b.notteMusica
    if (n) return b.dormePc
    return buio ? b.dorme : b.pisolino
  }
  if (a.status === 'dnd') return b.dnd
  if (a.status === 'idle') return b.idle
  if (a.track) return b.musica
  if (n > 6) return b.troppe
  return b.lavora
}

export default {
  id: 'stanza',
  titolo: { it: 'La stanza', en: 'The room' },
  testo: {
    it: 'Una stanza in SVG che si accende con i dati veri: lampada, casse, schermo, finestra. Ci abita una chiocciola che lavora, balla o dorme, a seconda.',
    en: 'An SVG room that lights up with real data: lamp, speakers, screen, window. A snail lives here: it works, dances or sleeps, depending.',
  },
  tecnologie: ['SVG', 'CSS animations', 'Lanyard'],
  monta(el, api) {
    const lang = api.lang
    el.innerHTML = `<div class="lab-stanza" data-online="false" data-music="false" data-notte="false" data-stato="offline" data-schermo="off" data-ferma="false">
      <div class="lab-stanza__foto">
        ${disegno(lang)}
        <p class="lab-stanza__fumetto" role="status" aria-live="polite" data-fumetto></p>
      </div>
      <p class="lab-stanza__didascalia" data-didascalia>—</p>
    </div>
    <div class="lab-stanza__sotto">
      <button type="button" class="lab__bottone lab__bottone--fantasma lab-stanza__bussa" data-bussa>✊ ${esc(t(lang, 'bussa'))}</button>
      <p class="lab-stanza__battuta" data-battuta></p>
    </div>
    <p class="lab__nota">${esc(t(lang, 'nota'))}</p>`
    const box = el.querySelector('.lab-stanza')
    const dida = el.querySelector('[data-didascalia]')
    const post = el.querySelector('[data-battuta]')
    const fumetto = el.querySelector('[data-fumetto]')
    const piu = el.querySelector('.lab-stanza__piu')
    const lancetteO = el.querySelector('[data-ore]')
    const lancetteM = el.querySelector('[data-minuti]')
    const sveglia = el.querySelector('[data-sveglia]')
    const audio = suoni()
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    let corrente = api.adesso()
    let visibile = true, tFumetto = 0, tSalto = 0, tEvento = 0, tTocco = 0, giro = 0, eraOnline = null

    function aggiorna(a) {
      corrente = a
      const n = a.apps.length
      const buio = notte()
      box.dataset.online = String(a.online)
      box.dataset.music = String(!!a.track)
      box.dataset.notte = String(buio)
      box.dataset.stato = a.online ? (a.status || 'online') : 'offline'
      box.dataset.schermo = n > 0 || a.online ? 'on' : 'off'
      for (const r of box.querySelectorAll('[data-app]')) {
        const acceso = Number(r.dataset.app) < n
        r.closest('.stz-app')?.setAttribute('data-on', String(acceso))
      }
      piu.textContent = n > 6 ? `+${n - 6}` : ''
      box.dataset.troppe = String(n > 6)
      const { h, m } = oraRoma()
      lancetteO.setAttribute('transform', `rotate(${(h % 12) * 30 + m * 0.5})`)
      lancetteM.setAttribute('transform', `rotate(${m * 6})`)
      sveglia.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      // la lampada scatta da sola quando cambia lo stato (solo se l'audio è già stato acceso da un clic)
      if (eraOnline !== null && eraOnline !== a.online && visibile && audio.pronto()) audio.suona('lampada')
      eraOnline = a.online
      const pezzi = [a.online ? t(lang, 'online') : t(lang, 'offline')]
      if (a.track) pezzi.push(`${t(lang, 'musica')} · ${a.track.titolo}`)
      if (n) pezzi.push(t(lang, 'apps', n))
      pezzi.push(buio ? t(lang, 'notte') : t(lang, 'giorno'))
      dida.textContent = pezzi.join(' · ')
      post.textContent = battuta(lang, a, n, buio)
      api.stato(stato, a.online ? t(lang, 'pronta') : t(lang, 'spenta'), a.online ? 'ok' : '')
    }

    // bussare: la chiocciola risponde secondo quello che sta facendo
    function bussa() {
      const a = corrente || {}
      const r = (T[lang] || T.en).risposte
      const lista = !a.online ? r.letto : a.status === 'dnd' ? r.dnd : a.status === 'idle' ? r.idle : a.track ? r.musica : r.lavora
      const frase = lista[giro++ % lista.length]
      audio.suona('bussa')
      fumetto.textContent = frase
      box.dataset.fumetto = a.online ? 'sedia' : 'letto'
      box.dataset.salto = 'false'
      void box.offsetWidth
      box.dataset.salto = 'true'
      clearTimeout(tFumetto); clearTimeout(tSalto)
      tSalto = setTimeout(() => { box.dataset.salto = 'false' }, 900)
      tFumetto = setTimeout(() => { delete box.dataset.fumetto; fumetto.textContent = '' }, 3200)
    }
    const bottone = el.querySelector('[data-bussa]')
    bottone.addEventListener('click', bussa)
    const lumache = [...box.querySelectorAll('.stz-lumaca')]

    // gli oggetti si toccano: ognuno ha il suo suono (la porta bussa davvero), e un lampo per dire «preso»
    function tocca(ev) {
      const og = ev.target.closest?.('[data-suono]')
      if (!og || !box.contains(og)) return
      const nome = og.dataset.suono
      if (nome === 'porta') { bussa(); return }
      audio.suona(nome, { musica: box.dataset.music === 'true', notte: box.dataset.notte === 'true' })
      for (const x of box.querySelectorAll('.stz-toccato')) x.classList.remove('stz-toccato')
      void og.getBoundingClientRect()
      og.classList.add('stz-toccato')
      if (nome === 'lampada') box.dataset.scatto = 'true'
      clearTimeout(tTocco)
      tTocco = setTimeout(() => { og.classList.remove('stz-toccato'); delete box.dataset.scatto }, 650)
    }
    box.addEventListener('click', tocca)
    for (const l of lumache) l.addEventListener('click', bussa)

    // ogni tanto, se si vede, passa qualcosa davanti alla finestra (un piccione o una stella cadente)
    const finestra = box.querySelector('.lab-stanza__finestra')
    function evento() {
      if (!visibile || api.reduced() || box.dataset.evento) return
      box.dataset.evento = box.dataset.notte === 'true' ? 'stella' : 'piccione'
      clearTimeout(tEvento)
      tEvento = setTimeout(() => { delete box.dataset.evento }, 2600)
    }
    finestra.addEventListener('pointerenter', evento)
    const fineVisibile = api.quandoVisibile(box, (si) => { visibile = si; box.dataset.ferma = String(!si) })

    const togli = api.onAdesso(aggiorna)
    aggiorna(corrente)
    const timer = setInterval(() => { if (!document.hidden) aggiorna(corrente) }, 60_000)
    const timerEvento = setInterval(evento, 37_000)
    return () => {
      togli(); clearInterval(timer); clearInterval(timerEvento)
      clearTimeout(tFumetto); clearTimeout(tSalto); clearTimeout(tEvento); clearTimeout(tTocco)
      box.removeEventListener('click', tocca)
      audio.chiudi()
      bottone.removeEventListener('click', bussa)
      for (const l of lumache) l.removeEventListener('click', bussa)
      finestra.removeEventListener('pointerenter', evento)
      fineVisibile?.()
    }
  },
}

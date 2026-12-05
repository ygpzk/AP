// Diretta OS · il livello DedSec dentro la diretta: HUD, profiler (ESP) e i filtri.
// Gli spunti vengono tutti dall'apertura di Watch Dogs 2: il ctOS 2.0 che si accende e profila la città, il profilo
// col crimine previsto all'82 % (il #28134A27 di Marcus, «ascolta rap old school»), DedSec che dirotta tutto e lo
// cancella (lasciando il 42 % di rischio residuo), la NetHack View, la maschera a LED con le emoji, il blackout, le
// chiamate intercettate, le finestre d'errore a cascata, il teschio a pixel.
// Non legge lo schermo: disegna sopra la webcam con un canvas 1920 × 1080 e il CSS, e si attacca alla faccia che vede
// occhio.mjs. I comandi arrivano dalla regia (stato.dedsec) o dall'indirizzo per provarlo:
// /o/dedsec?sempre=1&effetto=intro&hud=1&esp=1 (in prova la faccia è finta e si muove da sola, e l'intro gira in tondo).
import { ogniGiro } from '/giro.js'
import { DEDSEC_CASO, DEDSEC_NOMI, dedsecEffetto } from '/dedsec-dati.js'

const W = 1920, H = 1080
const LIME = '#ccff00', CIANO = '#05d9e8', ROSA = '#ff2bd6', GIALLO = '#ffe600', ROSSO = '#ff3d4a', VIOLA = '#9d00ff', BIANCO = '#ffffff'
const NEON = [ROSA, CIANO, LIME, GIALLO, VIOLA, BIANCO]
const MONO = '"gg mono", "Courier New", monospace', SANS = '"gg sans", "Segoe UI", sans-serif'
const PROFILO = '28134A27' // il numero del profilo di Marcus
const CHI = 'PZKKO'
const INTRO_DURA = 16 // secondi: boot, profilazione, dirottamento, cancellazione, fine
const CASO_OGNI = 5200 // «a caso» cambia filtro ogni tanto

// ── piccoli attrezzi ──
const fr = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) } // a caso, ma sempre uguale per n
const caso = (a, b) => a + Math.random() * (b - a)
const pesca = (l) => l[Math.floor(Math.random() * l.length)]
const tra = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const liscio = (x) => x * x * (3 - 2 * x)
const dentroA = (a, b, x) => Math.min(b, Math.max(a, x))
const migliaia = (n) => Math.round(n).toLocaleString('it-IT')
const due = (n) => String(n).padStart(2, '0')
const sporca = (s, p) => s.replace(/[^ ]/g, (c) => (Math.random() < p ? pesca('#$%&@!?<>/\\01X'.split('')) : c))
const scrivi = (e, t) => { if (e.textContent !== t) e.textContent = t }
const quad = (x0, y0, x1, y1, x2, y2, s) => { const u = 1 - s; return [u * u * x0 + 2 * u * s * x1 + s * s * x2, u * u * y0 + 2 * u * s * y1 + s * s * y2] }
// un rettangolo arrotondato (dove roundRect non c'è, uno dritto)
const tondo = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h) }

// il teschio a pixel, 16 × 16
const TESCHIO = [
  '.....######.....',
  '...##########...',
  '..############..',
  '.##############.',
  '.##############.',
  '.##....##....##.',
  '.#.....##.....#.',
  '.#.....##.....#.',
  '.##...####...##.',
  '.######..######.',
  '..#####..#####..',
  '...##########...',
  '...#.#.##.#.#...',
  '...##########...',
  '....########....',
  '.....######.....',
]
function teschio(c, x0, y0, cella, colore, alfa = 1) {
  if (alfa <= 0) return
  const g = cella > 6 ? 1 : 0
  c.globalAlpha = alfa; c.fillStyle = colore; c.beginPath()
  for (let r = 0; r < 16; r++) for (let k = 0; k < 16; k++) if (TESCHIO[r][k] === '#') c.rect(x0 + k * cella, y0 + r * cella, cella - g, cella - g)
  c.fill(); c.globalAlpha = 1
}

// la maschera a LED: un occhio è 9 × 7 lucine
const LED = {
  gt: ['##.......', '.###.....', '...###...', '.....###.', '...###...', '.###.....', '##.......'],
  su: ['.........', '....#....', '...###...', '..##.##..', '.##...##.', '##.....##', '.........'],
  x: ['##.....##', '.##...##.', '..##.##..', '...###...', '..##.##..', '.##...##.', '##.....##'],
  cuore: ['.##...##.', '####.####', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  soldi: ['....#....', '.#######.', '##..#....', '.######..', '....#..##', '.#######.', '....#....'],
  boh: ['..#####..', '.##...##.', '......##.', '....###..', '...##....', '.........', '...##....'],
  o: ['..#####..', '.##...##.', '##.....##', '##.....##', '##.....##', '.##...##.', '..#####..'],
  bang: ['...###...', '...###...', '...###...', '...###...', '.........', '...###...', '...###...'],
  guarda: ['..#####..', '.#.....#.', '#..##...#', '#..##...#', '#.......#', '.#.....#.', '..#####..'],
  chiuso: ['.........', '.........', '.........', '#########', '.........', '.........', '.........'],
}
LED.lt = LED.gt.map((r) => [...r].reverse().join(''))
const FACCE = [['gt', 'lt', LIME], ['su', 'su', CIANO], ['x', 'x', ROSSO], ['cuore', 'cuore', ROSA], ['soldi', 'soldi', GIALLO],
  ['boh', 'boh', CIANO], ['o', 'o', BIANCO], ['bang', 'bang', ROSSO], ['guarda', 'guarda', LIME], ['x', 'cuore', ROSA]]
// le scritte che scorrono sulla maschera, con un carattere 5 × 7
const FONT5 = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'], 0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
}
const SCRITTE_LED = ['HACK THE PLANET', 'DEDSEC', 'PZK', 'LOL', '404']

// le finestre d'errore del takeover
const ERRORI = [
  ['ctOS 2.0', 'Errore critico 0xDED5EC: il profilo è scappato'],
  ['Blume.exe', 'Blume.exe ha smesso di funzionare'],
  ['crime_prediction', 'Previsione: 82 %. Precisione: lol'],
  ['citizen_db', `Impossibile trovare ${CHI}. Hai provato a spegnere e riaccendere?`],
  ['DEDSEC', 'HELLO_WORLD'],
  ['ctOS 2.0', 'Accesso root concesso a: chiunque'],
  ['Sicurezza', 'La tua webcam è condivisa con 2.198.416 dispositivi'],
  ['Nudle Maps', 'Posizione attuale: dentro il frigo'],
  ['ctOS 2.0', 'Backdoor installata. Grazie per aver scelto Blume'],
  ['emotion_analysis', 'Emozione rilevata: fame'],
  ['Aggiornamenti', 'Installazione di virus.exe: 1 di 47'],
  ['ctOS 2.0', 'Sei stato hackerato :)'],
  ['Antivirus', 'Minaccia trovata: tu'],
]
const SCRITTE_TAKEOVER = ['SYSTEM COMPROMISED', '0xDED5EC', 'HELLO_WORLD', 'ctOS 2.0 // OWNED', 'DO NOT TRUST THE FEED', 'PZK WAS HERE']

// la chiamata intercettata (le parole in maiuscolo accendono «KEYWORD»)
const CHIAMATA = [
  'ma sei in diretta adesso?',
  'no no, sto solo sistemando la webcam',
  'chi ha finito la RED BULL',
  'mi senti? sembri dentro il frigo',
  'dimmi la PASSWORD del wifi',
  'spegni che ti vedono tutti',
  'secondo me BLUME ci ascolta',
  'ultima partita e poi a letto, giuro',
  'perché hai un teschio in faccia',
  'aspetta, mi è arrivata una notifica di CTOS',
  "pronto? pronto? c'è un'eco strana",
  "ti richiamo, c'è qualcuno sulla linea",
]

// l'intro: le righe del boot e i cittadini profilati (inventati)
const LOG = [
  '> blume.ctos kernel 2.0.4 ............ OK',
  '> mount /citizens .................... OK',
  '> 2.198.416 devices linked',
  '> crime_prediction.algo .............. ONLINE',
  '> emotion_analysis ................... ONLINE',
  '> CAM 02 // stream acquired',
  '> profiling citizens_',
]
const NOMI_C = ['GIULIA R.', 'MARCO T.', 'SARA B.', 'LUCA F.', 'ANNA M.', 'PAOLO V.', 'MARTA G.', 'DAVIDE C.', 'ELENA P.', 'MATTEO S.', 'CHIARA L.', 'ANDREA N.', 'FEDERICA D.', 'SIMONE Z.']
const LAVORI = ['BARISTA', 'INFLUENCER', 'RIDER', 'DENTISTA', 'STUDENTE', 'NOTAIO', 'DJ', 'INGEGNERE', 'CASSIERA', 'YOUTUBER', 'IDRAULICO', 'AVVOCATO', 'PANETTIERE', 'PRETE']

// il profiler (ESP): le note che girano sulla scheda
const NOTE = [
  () => 'Ascolta rap old school',
  (s) => `Red Bull oggi: ${s?.redbull?.n ?? '?'}`,
  (s) => `Dice che va a letto alle ${s?.letto ?? '02:35'}`,
  () => 'Ha 38 schede aperte',
  () => 'Sospettato di camperare',
  () => '«Ultima partita», da 3 ore',
  () => 'Password: ********',
  () => 'Profili cancellati: 1',
]

// la NetHack View: i dispositivi attorno
const TIPI = ['cam', 'tel', 'auto', 'wifi', 'tv', 'cassa', 'luce', 'drone']
const ETICHETTE = { cam: 'CAM', tel: 'PHONE', auto: 'CAR', wifi: 'ROUTER', tv: 'SMART_TV', cassa: 'SPEAKER', luce: 'BULB', drone: 'DRONE' }

const HTML = `<div class="dedsec" data-hud="1" data-esp="0" data-effetto="off" data-fase="">
  <div class="ds-velo"></div>
  <canvas class="ds-tela" width="${W}" height="${H}"></canvas>
  <div class="ds-finestre"></div>
  <div class="ds-intro">
    <div class="ds-boot">
      <div class="ds-ctos"><b>ct<span>OS</span></b><i>2.0</i></div>
      <small>CENTRAL OPERATING SYSTEM</small>
      <em>BLUME CORPORATION · SAN FRANCISCO BAY AREA</em>
      <div class="ds-carica"><i data-i-barra></i></div>
    </div>
    <pre class="ds-log" data-i-log></pre>
    <div class="ds-conta"><b data-i-conta>0</b><small>CITIZENS PROFILED</small></div>
    <div class="ds-ip" data-i-scheda data-stato="">
      <header><b>ct<span>OS</span> 2.0</b><span>PROFILER</span><em>#${PROFILO}</em></header>
      <dl>
        <dt>NAME</dt><dd data-k>${CHI}</dd>
        <dt>OCCUPATION</dt><dd data-k>STREAMER (UNVERIFIED)</dd>
        <dt>INCOME</dt><dd data-k>0,00 € / RED BULL</dd>
        <dt>NOTE</dt><dd data-k>LISTENS TO OLD SCHOOL RAP</dd>
      </dl>
      <div class="ds-ip-crimine"><span data-i-etichetta>CRIME PREDICTION</span><i><u data-i-crimine></u></i><b data-i-pct>0%</b></div>
      <p class="ds-ip-stato" data-i-stato>ANALYZING…</p>
      <div class="ds-ip-timbro" data-i-timbro>PREDICTED OFFENDER</div>
    </div>
    <div class="ds-titolo" data-i-titolo>HELLO_WORLD</div>
    <div class="ds-fine" data-i-fine><b>PZK <span>×</span> DEDSEC</b><small>BACKDOOR INSTALLED // ctOS 2.0 OWNED</small><em>WELCOME TO DEDSEC, ${CHI}</em></div>
  </div>
  <div class="ds-ic" data-ic data-lato="sx">
    <header><i></i>CALL INTERCEPTED</header>
    <dl><dt>FROM</dt><dd>+39 3•• ••• ••42</dd><dt>TO</dt><dd>BLUME SECURITY</dd><dt>TIME</dt><dd data-ic-t>00:00</dd><dt>CRYPTO</dt><dd class="no">NONE</dd></dl>
    <div class="ds-ic-righe" data-ic-righe></div>
  </div>
  <div class="ds-hud">
    <i class="ds-angolo a"></i><i class="ds-angolo b"></i><i class="ds-angolo c"></i><i class="ds-angolo d"></i>
    <div class="ds-marca">
      <span class="ds-teschio" aria-hidden="true"></span>
      <b>PZK<span>//</span>ARTS</b>
      <small>DEDSEC CELL_07</small>
      <em>CAM 02 // SOHO</em>
    </div>
    <div class="ds-orologio">
      <b data-ora>--:--:--</b>
      <small data-data>--</small>
      <span class="ds-rec"><i></i>REC</span>
      <em>NODE 07</em>
    </div>
    <div class="ds-fascia" data-fascia>PASSIVE / ESP</div>
    <div class="ds-tracking">
      <b>HUMAN TRACKING // ESP</b>
      <span class="ds-barra"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <small>98.7% // LINK STABLE</small>
    </div>
    <div class="ds-firma">
      <b>PZK x DEDSEC</b>
      <small>DO NOT TRUST THE FEED</small>
      <em>SEC ${PROFILO.slice(0, 4)} :: ${PROFILO.slice(4)}</em>
      <i class="ds-barcode"></i>
    </div>
    <div class="ds-scan"></div>
  </div>
  <div class="ds-esp">
    <div class="ds-target" data-target data-vivo="0" data-lato="dx">
      <i class="br a"></i><i class="br b"></i><i class="br c"></i><i class="br d"></i>
      <b data-target-n>SUBJECT 5C8A</b>
      <span data-target-s>LOCKED</span>
      <em data-target-c>98.4%</em>
      <u></u>
      <div class="ds-scheda">
        <header><b>ct<span>OS</span></b><span>PROFILER</span><em>#${PROFILO}</em></header>
        <h3>${CHI}</h3>
        <p>STREAMER · 0,00 €/h</p>
        <p class="nota" data-sc-nota>Ascolta rap old school</p>
        <div class="ds-crimine"><span>CRIME PREDICTION</span><i><u data-sc-barra></u></i><b data-sc-pct>82%</b></div>
      </div>
    </div>
  </div>
</div>`

export function creaDedsec(Q = new URLSearchParams()) {
  const t = document.createElement('template')
  t.innerHTML = HTML.trim()
  const el = t.content.firstElementChild
  const $ = (s) => el.querySelector(s)
  // il teschio dell'HUD è quello vero (pubblico/dedsec/skull.png), che resta sul pc e non è nel setup: se manca,
  // la maschera è il teschio a pixel qui sopra
  const provaTeschio = new Image()
  provaTeschio.onerror = () => {
    const c = document.createElement('canvas')
    c.width = c.height = 96
    teschio(c.getContext('2d'), 0, 0, 6, '#000')
    const m = `url("${c.toDataURL()}")`, te = $('.ds-teschio')
    te.style.webkitMaskImage = m; te.style.maskImage = m
  }
  provaTeschio.src = '/dedsec/skull.png'
  const tela = $('.ds-tela'), ctx = tela.getContext('2d')
  const velo = $('.ds-velo'), fascia = $('[data-fascia]'), oraEl = $('[data-ora]'), dataEl = $('[data-data]')
  const target = $('[data-target]'), targetN = $('[data-target-n]'), targetS = $('[data-target-s]'), targetC = $('[data-target-c]')
  const scheda = { nota: $('[data-sc-nota]'), barra: $('[data-sc-barra]'), pct: $('[data-sc-pct]') }
  const finestreEl = $('.ds-finestre')
  const I = {
    log: $('[data-i-log]'), barra: $('[data-i-barra]'), conta: $('[data-i-conta]'), scheda: $('[data-i-scheda]'),
    k: [...el.querySelectorAll('[data-k]')], etichetta: $('[data-i-etichetta]'), crimine: $('[data-i-crimine]'), pct: $('[data-i-pct]'),
    stato: $('[data-i-stato]'), timbro: $('[data-i-timbro]'), titolo: $('[data-i-titolo]'), fine: $('[data-i-fine]'),
  }
  for (const k of I.k) k.dataset.v = k.textContent
  const IC = { el: $('[data-ic]'), t: $('[data-ic-t]'), righe: $('[data-ic-righe]') }

  const PROVA = Q.has('sempre') || Q.has('prova')
  const fisso = {
    effetto: Q.has('effetto') ? dedsecEffetto(Q.get('effetto')) : null,
    hud: Q.has('hud') ? Q.get('hud') !== '0' : null,
    esp: Q.has('esp') ? Q.get('esp') !== '0' : null,
  }
  let S = { effetto: 'off', hud: false, esp: false, da: 0 }
  let ultimoStato = null
  let O = null, occhioAlle = 0, F = null // F: la faccia, lisciata, in pixel della tela 1920 × 1080
  let effettoOra = 'off', effettoDa = 0, sceltoOra = null, daVisto = null, casoDa = 0
  let ultimoOrologio = 0, ultimoDisegno = 0, pulita = true
  let voceV = 0, voceAlle = -1e9, voceS = 0

  // ── i comandi ──
  let statoVisto = false
  function aggiorna(s) {
    const primoStato = !!s && !statoVisto // (il primo stato del server, appena aperta la pagina)
    if (s) { ultimoStato = s; statoVisto = true }
    const D = s?.dedsec ?? {}
    S = {
      effetto: fisso.effetto ?? dedsecEffetto(D.effetto ?? (PROVA ? 'intro' : 'off')),
      hud: fisso.hud ?? (s ? !!D.hud : PROVA),
      esp: fisso.esp ?? (s ? !!D.esp : PROVA),
      da: fisso.effetto ? 0 : (D.da ?? 0),
    }
    el.dataset.hud = S.hud ? '1' : '0'
    el.dataset.esp = S.esp ? '1' : '0'
    // un comando nuovo, o lo stesso ridato dalla regia («da» cambia): si riparte da capo
    const nuovo = S.effetto !== sceltoOra, ancora = !!s && !primoStato && S.da !== daVisto
    daVisto = S.da
    if (nuovo || ancora) {
      sceltoOra = S.effetto
      const ora = performance.now()
      if (S.effetto === 'random') { casoDa = ora; cambia(pesca(DEDSEC_CASO.filter((e) => e !== effettoOra)), ora) }
      else {
        cambia(S.effetto, ora)
        // (una pagina che si riapre con l'intro scelta da un pezzo non la rifà: l'intro parte quando la comandi)
        if (S.effetto === 'intro' && primoStato && Date.now() - S.da > 20000) effettoDa = ora - (INTRO_DURA + 1) * 1000
      }
    }
    fasciaScrivi()
  }

  function occhio(o) {
    if (!o) return
    O = o; occhioAlle = Date.now()
  }

  // il livello del microfono (0…1), 25 volte al secondo: muove la bocca della maschera e l'onda dell'intercettazione
  function voce(v) {
    voceV = Math.max(0, Math.min(1, +v || 0)); voceAlle = performance.now()
  }
  // senza microfono (o in prova) la voce la inventa: sillabe a caso
  function voceOra(ora, dt) {
    const v = ora - voceAlle < 1500 ? voceV : Math.max(0, Math.sin(ora / 130) * Math.sin(ora / 470 + 1)) * .9
    voceS = Math.max(v, voceS - dt * 2.2)
    return voceS
  }

  function fasciaScrivi() {
    scrivi(fascia, `${(DEDSEC_NOMI[effettoOra] ?? 'spento').toUpperCase()} // ${S.esp ? 'PROFILER' : 'HUD'}`)
  }

  function cambia(eff, ora) {
    effettoOra = eff; effettoDa = ora
    el.dataset.effetto = eff
    el.dataset.fase = ''
    el.classList.remove('ds-scossa', 'ds-rotola')
    velo.style.opacity = ''
    finestreVia()
    colonne = null
    for (const m of mosh) m.clearRect(0, 0, 960, 540)
    ic.cur = null; ic.pausa = 0; IC.righe.replaceChildren()
    I.scheda.dataset.stato = ''; I.scheda.classList.remove('timbrata'); I.titolo.classList.remove('su'); I.fine.style.opacity = '0'
    led.prossimo = 0
    fasciaScrivi()
  }

  // ── la faccia: quella vera dell'occhio, o una finta che si muove (in prova) ──
  function faccia(ora) {
    const t = O?.testa
    const fresca = t && t.da !== 'persa' && Date.now() - occhioAlle < 3200
    let v = null
    if (fresca) v = { x: t.x, y: t.y, w: t.w, h: t.h, vera: true, da: t.da }
    else if (PROVA) { const k = ora / 1000; v = { x: 900 + Math.sin(k * .5) * 260 - 120, y: 360 + Math.sin(k * .9) * 40, w: 240, h: 300, vera: false, da: 'simulata' } }
    if (!v) { F = null; return }
    if (!F) { F = v; return }
    const a = .3
    F.x += (v.x - F.x) * a; F.y += (v.y - F.y) * a; F.w += (v.w - F.w) * a; F.h += (v.h - F.h) * a
    F.vera = v.vera; F.da = v.da
  }

  function aggiornaOrologio(now) {
    if (now - ultimoOrologio < 500) return
    ultimoOrologio = now
    const d = new Date()
    scrivi(oraEl, `${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())}`)
    scrivi(dataEl, d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }))
  }

  // ── il profiler (ESP): il riquadro sulla faccia e la scheda del ctOS accanto ──
  let notaI = -1, notaDa = -1e9
  function profiler(ora) {
    if (!S.esp) return
    if (!F) { target.dataset.vivo = '0'; return }
    target.dataset.vivo = '1'
    const x = F.x - 14, y = F.y - 14, w = F.w + 28, h = F.h + 28
    target.style.left = `${Math.round(x)}px`; target.style.top = `${Math.round(y)}px`
    target.style.width = `${Math.round(w)}px`; target.style.height = `${Math.round(h)}px`
    const lato = x + w + 450 > W ? 'sx' : 'dx'
    if (target.dataset.lato !== lato) target.dataset.lato = lato
    scrivi(targetN, `SUBJECT ${(Math.abs(Math.round(x * 7 + y * 13)) % 65536).toString(16).toUpperCase().padStart(4, '0')}`)
    scrivi(targetS, F.vera ? (F.da === 'coasting' ? 'COASTING' : 'LOCKED') : 'SIMULATED')
    scrivi(targetC, `${(F.vera ? 92 + (Math.abs(Math.round(x + y)) % 70) / 10 : 88.4).toFixed(1)}%`)
    if (ora - notaDa > 3600) { notaDa = ora; notaI = (notaI + 1) % NOTE.length; scrivi(scheda.nota, NOTE[notaI](ultimoStato)) }
    const pc = `${82 + Math.round(Math.sin(ora / 900) * 3)}%`
    scrivi(scheda.pct, pc)
    if (scheda.barra.style.width !== pc) scheda.barra.style.width = pc
  }

  // ── disegnini comuni ──
  function angoli(x, y, w, h, l, col, lw) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath()
    ctx.moveTo(x, y + l); ctx.lineTo(x, y); ctx.lineTo(x + l, y)
    ctx.moveTo(x + w - l, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + l)
    ctx.moveTo(x + w, y + h - l); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - l, y + h)
    ctx.moveTo(x + l, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - l)
    ctx.stroke()
  }
  function cerchio(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2) }
  function testoRgb(s, x, y, sp) {
    ctx.fillStyle = ROSA; ctx.fillText(s, x - sp, y)
    ctx.fillStyle = CIANO; ctx.fillText(s, x + sp, y)
    ctx.fillStyle = BIANCO; ctx.fillText(s, x, y)
  }
  // strappi di colore: fasce, macroblocchi, colate di pixel (forza 0…1.5)
  function strappi(forza) {
    const n = Math.round(3 + forza * 12)
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = caso(.2, .45 + forza * .35)
      ctx.fillStyle = pesca(NEON)
      const piena = Math.random() < .5
      ctx.fillRect(piena ? 0 : Math.random() * W * .7, Math.random() * H, piena ? W : caso(80, 900), caso(3, 20 + forza * 110))
    }
    const cx = Math.random() * W, cy = Math.random() * H
    for (let i = 0, m = Math.round(forza * 36); i < m; i++) {
      ctx.globalAlpha = caso(.35, .9); ctx.fillStyle = pesca(NEON)
      ctx.fillRect(Math.floor((cx + caso(-320, 320)) / 32) * 32, Math.floor((cy + caso(-180, 180)) / 32) * 32, 32, 32)
    }
    for (let i = 0, m = Math.round(forza * 14); i < m; i++) {
      const x = Math.random() * W, y = Math.random() * H * .75, h = caso(60, 380)
      const g = ctx.createLinearGradient(0, y, 0, y + h)
      g.addColorStop(0, pesca(NEON)); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalAlpha = .6; ctx.fillStyle = g; ctx.fillRect(x, y, caso(2, 12), h)
    }
    ctx.globalAlpha = 1
  }
  // l'HUD e le finestre che saltano
  function scossa(si) {
    el.classList.toggle('ds-scossa', si)
    if (!si) return
    el.style.setProperty('--gx', `${Math.round(caso(-26, 26))}px`)
    el.style.setProperty('--gy', `${Math.round(caso(-12, 12))}px`)
    el.style.setProperty('--gh', `${Math.round(caso(0, 360))}deg`)
  }

  // ── le finestre d'errore, a cascata ──
  let finN = 0, finX = 0, finY = 0, finDx = 0, finDy = 0, finUltima = 0
  function finestreVia() { finestreEl.replaceChildren(); finN = 0 }
  function finestraNuova() {
    if (finN >= 16) { finestreVia(); return } // (tutte via di colpo, poi si ricomincia da un altro angolo)
    if (finN === 0) {
      const [x, y] = pesca([[110, 170], [1350, 170], [110, 560], [1350, 560]])
      finX = x; finY = y; finDx = x < 960 ? 36 : -36; finDy = y < 540 ? 30 : -30
    }
    const [titolo, testo] = pesca(ERRORI)
    const f = document.createElement('div')
    f.className = 'ds-fin'
    f.style.left = `${finX}px`; f.style.top = `${finY}px`
    f.style.setProperty('--c', pesca([ROSA, CIANO, LIME, GIALLO]))
    f.innerHTML = '<b><span></span><i>×</i></b><p></p><span class="ds-ok">OK</span>'
    f.querySelector('b span').textContent = titolo
    f.querySelector('p').textContent = testo
    finestreEl.append(f)
    finN++; finX += finDx; finY += finDy
  }

  // ══ i filtri ══

  // ── INTRO: il ctOS 2.0 che si accende, profila, ti trova; DedSec che lo dirotta e cancella il profilo ──
  let TAGS = null
  const tags = () => TAGS ??= Array.from({ length: 26 }, (_, i) => ({
    x: 140 + fr(i * 3.1) * 1380, y: 190 + fr(i * 7.7) * 700, s: 50 + fr(i * 1.3) * 60, a: 2.9 + i * .075,
    nome: NOMI_C[i % NOMI_C.length], lavoro: `${LAVORI[(i * 5) % LAVORI.length]} · ${migliaia(800 + fr(i * 9.1) * 90000)} €`,
    rischio: Math.round(fr(i * 4.4) ** 2.2 * 97),
  }))
  function intro(te, dt, ora) {
    if (te > INTRO_DURA) {
      if (PROVA && fisso.effetto === 'intro' && te > INTRO_DURA + 2) { cambia('intro', ora); return } // (in prova gira in tondo)
      if (el.dataset.fase !== 'finita') { el.dataset.fase = 'finita'; finestreVia(); el.classList.remove('ds-scossa'); I.scheda.dataset.stato = '' }
      return
    }
    const fase = te < 2.8 ? 'boot' : te < 7 ? 'profila' : te < 10.6 ? 'dirotta' : te < 13.4 ? 'cancella' : 'fine'
    if (el.dataset.fase !== fase) { el.dataset.fase = fase; faseEntra(fase) }
    if (fase === 'boot') introBoot(te)
    else if (fase === 'profila') introProfila(te)
    else if (fase === 'dirotta') introDirotta(te, ora)
    else if (fase === 'cancella') pioggia(te, dt, { alfa: .5, teschio: false })
    else introFine(te)
    if (fase !== 'boot' && fase !== 'fine') introScheda(te, fase)
  }
  function faseEntra(fase) {
    if (fase === 'boot') {
      for (const k of I.k) k.textContent = k.dataset.v
      I.scheda.dataset.stato = ''; I.scheda.classList.remove('timbrata')
      I.timbro.textContent = 'PREDICTED OFFENDER'; I.etichetta.textContent = 'CRIME PREDICTION'
      I.log.textContent = ''; I.fine.style.opacity = '0'
    } else if (fase === 'dirotta') {
      I.scheda.dataset.stato = 'rotta'; I.scheda.classList.remove('timbrata'); finestreVia(); finUltima = 0
    } else if (fase === 'cancella') {
      finestreVia(); el.classList.remove('ds-scossa'); I.titolo.classList.remove('su')
      for (const k of I.k) k.textContent = k.dataset.v
      I.scheda.dataset.stato = 'cancella'; I.timbro.textContent = 'WIPED'
    } else if (fase === 'fine') {
      I.scheda.dataset.stato = ''
    }
  }
  function introBoot(te) {
    const p = tra(0, 2.4, te), cx = 960, cy = 540
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(cx, cy, 330, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * liscio(p)); ctx.stroke()
    ctx.strokeStyle = 'rgba(5,217,232,.6)'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(cx, cy, 362, te * 2, te * 2 + 1.3); ctx.stroke()
    ctx.beginPath(); ctx.arc(cx, cy, 300, -te * 3, -te * 3 + .8); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath()
    for (let i = 0; i < 90 * p; i++) {
      const a = i / 90 * Math.PI * 2 - Math.PI / 2, r2 = i % 5 ? 384 : 398
      ctx.moveTo(cx + Math.cos(a) * 374, cy + Math.sin(a) * 374); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
    }
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(0, cy + Math.sin(te * 2.6) * 420, W, 2)
    ctx.fillRect(cx + Math.sin(te * 1.9) * 860, 0, 2, H)
    if (te < .3) { ctx.fillStyle = `rgba(255,255,255,${.95 * (1 - te / .3)})`; ctx.fillRect(0, 0, W, H) } // il lampo bianco dell'accensione
    const n = Math.max(0, Math.min(LOG.length, Math.floor((te - .25) / .3) + 1))
    scrivi(I.log, LOG.slice(0, n).join('\n'))
    I.barra.style.width = `${Math.round(liscio(p) * 100)}%`
  }
  function introProfila(te) {
    const conv = liscio(tra(5.0, 5.8, te))
    const fc = F ? [F.x + F.w / 2, F.y + F.h / 2] : [1240, 470]
    ctx.font = `700 15px ${MONO}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    if (te > 4.4) { // le linee verso il soggetto
      ctx.strokeStyle = `rgba(255,255,255,${.3 * (1 - conv)})`; ctx.lineWidth = 1; ctx.beginPath()
      for (const g of tags()) { ctx.moveTo(g.x, g.y); ctx.lineTo(fc[0], fc[1]) }
      ctx.stroke()
    }
    for (const g of tags()) {
      const a = tra(g.a, g.a + .15, te) * (1 - conv)
      if (a <= 0) continue
      const x = g.x + (fc[0] - g.x) * conv, y = g.y + (fc[1] - g.y) * conv, s = g.s * (1 - conv * .7), rosso = g.rischio > 60
      ctx.globalAlpha = a
      angoli(x - s / 2, y - s / 2, s, s, 12, rosso ? ROSSO : BIANCO, 2)
      if (conv < .05) {
        const lx = x + s / 2 + 10, ly = y - s / 2
        ctx.fillStyle = 'rgba(248,249,251,.94)'; ctx.fillRect(lx, ly, 212, 62)
        ctx.fillStyle = rosso ? ROSSO : CIANO; ctx.fillRect(lx, ly, 4, 62)
        ctx.fillStyle = '#101318'; ctx.fillText(g.nome, lx + 12, ly + 6)
        ctx.fillStyle = '#5a6470'; ctx.fillText(g.lavoro, lx + 12, ly + 24)
        ctx.fillStyle = rosso ? ROSSO : '#101318'; ctx.fillText(`CRIME ${due(g.rischio)}%`, lx + 12, ly + 42)
      }
    }
    ctx.globalAlpha = 1
    if (te > 5.4 && F) { // il soggetto agganciato
      const k = liscio(tra(5.4, 5.9, te)), pad = 26 + (1 - k) * 220
      angoli(F.x - pad, F.y - pad, F.w + pad * 2, F.h + pad * 2, 34, BIANCO, 4)
      ctx.font = `700 17px ${MONO}`; ctx.fillStyle = BIANCO; ctx.textBaseline = 'bottom'
      ctx.fillText(te > 5.9 ? 'SUBJECT ACQUIRED' : 'MATCHING…', F.x - pad, F.y - pad - 8)
    }
    ctx.fillStyle = 'rgba(5,217,232,.22)'; ctx.fillRect(0, ((te - 2.8) / 1.3 % 1) * H, W, 3)
    scrivi(I.conta, migliaia(2198416 * tra(2.8, 5.6, te) ** 3))
  }
  function introDirotta(te, ora) {
    const k = te - 7
    strappi(k < .5 ? 1.4 : .5 + .5 * Math.random())
    if (k < .2) { ctx.globalAlpha = .75; ctx.fillStyle = pesca([ROSA, CIANO, BIANCO]); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1 }
    if (Math.floor(ora / 85) % 4 !== 0) { // il teschio gigante, coi canali sfasati
      const c = 40, x0 = 960 - 8 * c, y0 = 460 - 8 * c, j = caso(-6, 6)
      teschio(ctx, x0 - 11 + j, y0, c, ROSA, .6); teschio(ctx, x0 + 11 + j, y0, c, CIANO, .6); teschio(ctx, x0 + j, y0, c, BIANCO, .92)
    }
    if (ora - finUltima > 150) { finUltima = ora; finestraNuova() }
    I.titolo.classList.toggle('su', te > 8.3)
    scossa(Math.random() < .45)
  }
  function introScheda(te, fase) {
    const fx = F ? F.x : 1100, fy = F ? F.y : 300, fw = F ? F.w : 240
    const x = fx + fw / 2 > W / 2 ? fx - 46 - 580 : fx + fw + 46
    I.scheda.style.left = `${Math.round(dentroA(30, W - 610, x))}px`
    I.scheda.style.top = `${Math.round(dentroA(150, H - 540, fy - 40))}px`
    if (fase === 'profila') {
      I.scheda.dataset.stato = te > 5.6 ? 'profila' : ''
      const pc = Math.round(82 * liscio(tra(5.9, 6.7, te)))
      scrivi(I.pct, `${pc}%`); I.crimine.style.width = `${pc}%`
      scrivi(I.stato, te < 6.7 ? 'ANALYZING…' : 'MATCH: HIGH-PROFILE SUSPECT')
      I.scheda.classList.toggle('timbrata', te > 6.7)
    } else if (fase === 'dirotta') {
      const p = .1 + tra(7, 10, te) * .75
      for (const k of I.k) k.textContent = sporca(k.dataset.v, p)
      scrivi(I.stato, sporca('UNAUTHORIZED ACCESS // DEDSEC', .3))
      const pc = Math.floor(Math.random() * 100)
      scrivi(I.pct, `${pc}%`); I.crimine.style.width = `${pc}%`
    } else if (fase === 'cancella') {
      const p = tra(10.8, 12.3, te)
      I.k.forEach((k, i) => scrivi(k, p > (i + 1) / (I.k.length + 1) ? '[DELETED]' : k.dataset.v))
      scrivi(I.stato, p < 1 ? `DELETING PROFILE #${PROFILO}… ${Math.round(p * 100)}%` : 'PROFILE NOT FOUND // 404')
      const pc = te < 12.3 ? Math.round(82 * (1 - p)) : te < 12.9 ? 0 : 42 // e il ctOS che ti dà comunque il 42 %
      scrivi(I.etichetta, te < 12.9 ? 'CRIME PREDICTION' : 'RESIDUAL RISK')
      scrivi(I.pct, `${pc}%`); I.crimine.style.width = `${pc}%`
      I.scheda.classList.toggle('timbrata', te > 12.4)
    }
  }
  function introFine(te) {
    const a = tra(13.4, 13.9, te) * (1 - tra(15.2, 15.9, te))
    teschio(ctx, 960 - 8 * 22, 350, 22, LIME, a)
    if (Math.random() < .12) strappi(.3)
    I.fine.style.opacity = a.toFixed(2)
  }

  // ── NETHACK: la vista hacker, tutto quello che si può bucare collegato a te ──
  // 22 dispositivi su una griglia 6 × 4 smossa (le due caselle in mezzo restano vuote): sparsi, mai uno sopra l'altro
  let NODI = null
  const nodi = () => NODI ??= Array.from({ length: 24 }, (_, i) => [i % 6, Math.floor(i / 6), i])
    .filter(([c, r]) => !(r === 1 && c === 2) && !(r === 2 && c === 3))
    .map(([c, r, i]) => {
      const tipo = TIPI[(i * 3) % TIPI.length]
      return {
        x: 170 + c * 316 + (fr(i * 3.3) - .5) * 120, y: 200 + r * 225 + (fr(i * 7.1) - .5) * 90, tipo,
        nome: `${ETICHETTE[tipo]}_${((fr(i * 5.5) * 4096) | 0).toString(16).toUpperCase().padStart(3, '0')}`, fase: fr(i * 8.8),
      }
    })
  function icona(tipo, x, y, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath()
    if (tipo === 'cam') { ctx.rect(x - 11, y - 6, 15, 12); ctx.moveTo(x + 4, y - 3); ctx.lineTo(x + 11, y - 7); ctx.lineTo(x + 11, y + 7); ctx.lineTo(x + 4, y + 3) }
    else if (tipo === 'tel') { ctx.rect(x - 7, y - 12, 14, 24); ctx.moveTo(x - 2, y + 8); ctx.lineTo(x + 2, y + 8) }
    else if (tipo === 'auto') {
      ctx.moveTo(x - 13, y + 5); ctx.lineTo(x - 13, y - 1); ctx.lineTo(x - 7, y - 8); ctx.lineTo(x + 7, y - 8); ctx.lineTo(x + 13, y - 1); ctx.lineTo(x + 13, y + 5); ctx.closePath()
      ctx.moveTo(x - 4, y + 8); ctx.arc(x - 7, y + 8, 3, 0, Math.PI * 2); ctx.moveTo(x + 10, y + 8); ctx.arc(x + 7, y + 8, 3, 0, Math.PI * 2)
    } else if (tipo === 'wifi') { for (const r of [5, 10, 15]) { ctx.moveTo(x + Math.cos(-2.4) * r, y + 7 + Math.sin(-2.4) * r); ctx.arc(x, y + 7, r, -2.4, -.74) } }
    else if (tipo === 'tv') { ctx.rect(x - 13, y - 9, 26, 16); ctx.moveTo(x - 6, y + 11); ctx.lineTo(x + 6, y + 11) }
    else if (tipo === 'cassa') { ctx.rect(x - 8, y - 12, 16, 24); ctx.moveTo(x + 5, y + 4); ctx.arc(x, y + 4, 5, 0, Math.PI * 2); ctx.moveTo(x + 2, y - 6); ctx.arc(x, y - 6, 2, 0, Math.PI * 2) }
    else if (tipo === 'luce') { ctx.moveTo(x + 7, y - 4); ctx.arc(x, y - 4, 7, 0, Math.PI * 2); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x + 4, y + 6); ctx.moveTo(x - 3, y + 10); ctx.lineTo(x + 3, y + 10) }
    else {
      ctx.moveTo(x - 10, y - 10); ctx.lineTo(x + 10, y + 10); ctx.moveTo(x + 10, y - 10); ctx.lineTo(x - 10, y + 10)
      for (const [a, b] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { ctx.moveTo(x + a + 5, y + b); ctx.arc(x + a, y + b, 5, 0, Math.PI * 2) }
    }
    ctx.stroke()
  }
  // la sagoma di chi è davanti: la testa e le spalle
  function sagoma() {
    const cx = F.x + F.w / 2, collo = F.y + F.h * 1.12, spalle = F.y + F.h * 1.5
    ctx.beginPath()
    ctx.ellipse(cx, F.y + F.h * .5, F.w * .62, F.h * .66, 0, 0, Math.PI * 2)
    for (const s of [-1, 1]) {
      ctx.moveTo(cx + s * F.w * .28, F.y + F.h * 1.08); ctx.lineTo(cx + s * F.w * .3, collo)
      ctx.quadraticCurveTo(cx + s * F.w * 1.4, spalle, cx + s * F.w * 1.6, H + 10)
    }
  }
  function nethack(te) {
    const fc = F ? [F.x + F.w / 2, F.y + F.h * .55] : [960, 520]
    // il pavimento a griglia che viene incontro
    const oriz = 610
    ctx.strokeStyle = 'rgba(5,217,232,.24)'; ctx.lineWidth = 1.5; ctx.beginPath()
    for (let i = -16; i <= 16; i++) { ctx.moveTo(960 + i * 26, oriz); ctx.lineTo(960 + i * 300, H) }
    const sc = (te * .9) % 1
    for (let z = 1; z < 16; z++) { const zz = z - sc; if (zz <= .25) continue; const y = oriz + 470 / zz; if (y > H) continue; ctx.moveTo(0, y); ctx.lineTo(W, y) }
    ctx.stroke()
    // l'impulso radar che parte da te
    for (let k = 0; k < 2; k++) {
      const p = ((te + k * 1.2) / 2.4) % 1
      ctx.strokeStyle = `rgba(5,217,232,${(.55 * (1 - p)).toFixed(3)})`; ctx.lineWidth = 3
      cerchio(fc[0], fc[1], 40 + p * 1500); ctx.stroke()
    }
    // i collegamenti, coi pacchetti che corrono
    const N = nodi(), colpo = Math.floor(te / .7), chi = Math.floor(fr(colpo) * N.length), ct = (te % .7) / .7
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -te * 80
    N.forEach((n, i) => {
      n.mx = (n.x + fc[0]) / 2 + (n.y - fc[1]) * .18; n.my = (n.y + fc[1]) / 2 - (n.x - fc[0]) * .18
      ctx.strokeStyle = i === chi ? GIALLO : 'rgba(5,217,232,.42)'; ctx.lineWidth = i === chi ? 3 : 1.5
      ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.quadraticCurveTo(n.mx, n.my, fc[0], fc[1]); ctx.stroke()
    })
    ctx.setLineDash([])
    N.forEach((n, i) => {
      const [px, py] = quad(n.x, n.y, n.mx, n.my, fc[0], fc[1], (te * .5 + n.fase) % 1)
      ctx.fillStyle = i % 3 ? CIANO : LIME; ctx.fillRect(px - 4, py - 4, 8, 8)
    })
    // i dispositivi
    ctx.font = `700 14px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
    N.forEach((n, i) => {
      const col = i === chi ? GIALLO : CIANO
      ctx.fillStyle = 'rgba(2,10,18,.88)'; cerchio(n.x, n.y, 26); ctx.fill()
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke()
      icona(n.tipo, n.x, n.y, col)
      ctx.fillStyle = col; ctx.fillText(n.nome, n.x, n.y + 33)
      if (i === chi) {
        ctx.strokeStyle = `rgba(255,230,0,${(1 - ct).toFixed(3)})`; ctx.lineWidth = 3; cerchio(n.x, n.y, 26 + ct * 80); ctx.stroke()
        ctx.font = `800 18px ${SANS}`; ctx.fillStyle = GIALLO; ctx.fillText('HACKED', n.x, n.y - 58)
        ctx.font = `700 14px ${MONO}`
      }
    })
    // tu, contornato
    if (F) {
      sagoma(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 16; ctx.stroke()
      ctx.strokeStyle = BIANCO; ctx.lineWidth = 3; ctx.stroke()
      ctx.font = `800 22px ${SANS}`; ctx.fillStyle = BIANCO; ctx.textBaseline = 'bottom'
      ctx.fillText(`SUBJECT // ${CHI}`, F.x + F.w / 2, F.y - F.h * .2 - 26)
      ctx.font = `700 15px ${MONO}`; ctx.fillStyle = ROSSO
      ctx.fillText('THREAT 82% // FULLY HACKABLE', F.x + F.w / 2, F.y - F.h * .2 - 4)
    }
    ctx.font = `800 26px ${SANS}`; ctx.fillStyle = CIANO; ctx.textBaseline = 'middle'
    ctx.fillText(`NETHACK // ${N.length} DEVICES IN RANGE`, 960, 1010)
  }

  // ── MASCHERA: occhiali a LED con le emoji, sulla faccia (o su tutto lo schermo se la faccia non c'è) ──
  const led = { faccia: FACCE[0], prossimo: 0, cambioDa: 0, n: 0, scritta: null, scrittaDa: 0 }
  function maschera(te, ora, dt) {
    if (ora > led.prossimo) {
      led.n++
      if (led.n % 5 === 0) { led.scritta = pesca(SCRITTE_LED); led.scrittaDa = ora; led.prossimo = ora + ((led.scritta.length * 6 + 21) / 14) * 1000 }
      else { led.scritta = null; led.faccia = pesca(FACCE.filter((f) => f !== led.faccia)); led.cambioDa = ora; led.prossimo = ora + caso(1100, 2300) }
    }
    const chiuso = !led.scritta && ora - led.cambioDa < 120 // (sbatte gli occhi a ogni cambio)
    const suFaccia = !!F
    const cella = suFaccia ? Math.max(9, F.w * 1.5 / 21) : 64
    const cx = suFaccia ? F.x + F.w / 2 : 960, cy = suFaccia ? F.y + F.h * .42 : 430
    const gw = 21 * cella, gh = 7 * cella, x0 = cx - gw / 2, y0 = cy - gh / 2
    const colore = led.scritta ? ROSA : led.faccia[2]
    // la montatura, con le borchie
    ctx.fillStyle = 'rgba(7,7,10,.95)'; ctx.strokeStyle = '#30303a'; ctx.lineWidth = Math.max(2, cella * .3)
    for (const p of [0, 1]) {
      tondo(ctx, x0 + p * 12 * cella - cella * .7, y0 - cella * .7, 10.4 * cella, gh + 1.4 * cella, cella * 1.5)
      ctx.fill(); ctx.stroke()
    }
    ctx.fillRect(x0 + 9.6 * cella, cy - cella * .9, 1.8 * cella, 1.8 * cella)
    ctx.fillStyle = '#a3a3b2'; ctx.beginPath()
    for (let i = 0; i < 7; i++) {
      const bx = x0 + (1.1 + i * 3.15) * cella, by = y0 - cella * .7
      ctx.moveTo(bx - cella * .45, by); ctx.lineTo(bx, by - cella * 1.1); ctx.lineTo(bx + cella * .45, by)
    }
    ctx.fill()
    // le lucine
    const acceso = (p, r, c) => {
      if (chiuso) return LED.chiuso[r][c] === '#'
      if (led.scritta) {
        const tc = p * 12 + c + Math.floor((ora - led.scrittaDa) / 1000 * 14) - 21
        if (tc < 0) return false
        const ch = led.scritta[Math.floor(tc / 6)], w = tc % 6
        return !!ch && w < 5 && (FONT5[ch] ?? FONT5[' '])[r][w] === '#'
      }
      return LED[led.faccia[p]][r][c] === '#'
    }
    const r0 = cella * .34, su = []
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath()
    for (let p = 0; p < 2; p++) for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
      const x = x0 + (p * 12 + c + .5) * cella, y = y0 + (r + .5) * cella
      if (acceso(p, r, c)) su.push(x, y)
      else { ctx.moveTo(x + r0 * .8, y); ctx.arc(x, y, r0 * .8, 0, Math.PI * 2) }
    }
    ctx.fill()
    const punti = (rag, dx = 0) => { ctx.beginPath(); for (let i = 0; i < su.length; i += 2) { ctx.moveTo(su[i] + dx + rag, su[i + 1] + dx); ctx.arc(su[i] + dx, su[i + 1] + dx, rag, 0, Math.PI * 2) } ctx.fill() }
    ctx.fillStyle = colore; ctx.globalAlpha = .26; punti(r0 * 2.1)
    ctx.globalAlpha = 1; punti(r0)
    ctx.fillStyle = 'rgba(255,255,255,.8)'; punti(r0 * .35, -r0 * .3)
    // il modulatore di voce sulla bocca: si muove quando parli
    const v = voceOra(ora, dt)
    const my = suFaccia ? F.y + F.h * .86 : y0 + gh + cella * 3, mw = suFaccia ? F.w * .9 : 13 * cella, mc = mw / 13
    ctx.fillStyle = 'rgba(7,7,10,.94)'; tondo(ctx, cx - mw / 2 - mc * .6, my - mc * 2.6, mw + mc * 1.2, mc * 5.2, mc); ctx.fill()
    ctx.strokeStyle = '#30303a'; ctx.lineWidth = Math.max(2, mc * .25); ctx.stroke()
    const salto = Math.floor(ora / 90)
    for (let i = 0; i < 13; i++) {
      const alt = Math.round(Math.min(4, v * 5 * (.45 + fr(i * 3.3 + salto) * .75) * (1 - Math.abs(i - 6) / 9)))
      for (let j = 0; j < 4; j++) {
        const on = Math.abs(j - 1.5) < alt / 2
        ctx.fillStyle = on ? colore : 'rgba(255,255,255,.07)'
        cerchio(cx - mw / 2 + (i + .5) * mc, my - mc * 1.5 + j * mc, mc * .32); ctx.fill()
      }
    }
    if (!suFaccia) {
      ctx.font = `700 18px ${MONO}`; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      ctx.fillText('NO FACE FOUND // MASK ON THE WHOLE STREAM', 960, my + mc * 3.4)
    }
  }

  // ── PIOGGIA: colonne di dati che girano attorno a te e ogni tanto fanno un teschio gigante ──
  const GL = '0101011001ABCDEF#$%&@<>^X', GW = 24, GH = 28, COLS = 80, RIGHE = 39
  let atlante = null, colonne = null
  document.fonts?.ready?.then(() => { atlante = null }) // (rifatto quando arriva il carattere vero)
  function atlanteFai() {
    const c = document.createElement('canvas')
    c.width = GL.length * GW; c.height = 5 * GH
    const x = c.getContext('2d')
    x.font = `700 22px ${MONO}`; x.textBaseline = 'top'; x.textAlign = 'center'
    ;[LIME, CIANO, ROSA, BIANCO, GIALLO].forEach((col, j) => { x.fillStyle = col; for (let i = 0; i < GL.length; i++) x.fillText(GL[i], i * GW + GW / 2, j * GH + 3) })
    atlante = c
  }
  const goccia = (i, ovunque) => ({ i, y: ovunque ? Math.random() * H : -Math.random() * 400, v: caso(380, 1100), len: 6 + ((Math.random() * 18) | 0), c: Math.random() < .5 ? 0 : Math.random() < .7 ? 1 : 2, s: (Math.random() * 100) | 0 })
  // quanto dentro la sagoma (testa o spalle): sotto 1 è dentro, attorno a 1 è il bordo
  function dentro(x, y) {
    if (!F) return 9
    const cx = F.x + F.w / 2
    const a = ((x - cx) / (F.w * .7)) ** 2 + ((y - (F.y + F.h * .5)) / (F.h * .72)) ** 2
    const b = ((x - cx) / (F.w * 1.5)) ** 2 + ((y - (F.y + F.h * 2.05)) / (F.h * 1.05)) ** 2
    return Math.min(a, b)
  }
  function pioggia(te, dt, opz = {}) {
    if (!atlante) atlanteFai()
    if (!colonne) colonne = Array.from({ length: COLS }, (_, i) => goccia(i, true))
    const ciclo = te % 7.5, alfa = opz.alfa ?? 1
    const forma = opz.teschio === false ? 0 : liscio(tra(3.4, 4.2, ciclo)) * (1 - liscio(tra(6.2, 6.9, ciclo)))
    const c0 = !F ? 24 : F.x + F.w / 2 > W / 2 ? 4 : 44, r0 = 3 // (il teschio dalla parte dove non sei)
    const nelTeschio = (col, row) => {
      const sc = Math.floor((col - c0) / 2), sr = Math.floor((row - r0) / 2)
      return sc >= 0 && sc < 16 && sr >= 0 && sr < 16 && TESCHIO[sr][sc] === '#'
    }
    for (const g of colonne) {
      g.y += g.v * dt
      if (g.y - g.len * GH > H) Object.assign(g, goccia(g.i, false))
      const testa = Math.floor(g.y / GH), x = g.i * GW
      for (let k = 0; k < g.len; k++) {
        const row = testa - k
        if (row < 0 || row >= RIGHE || (forma > .05 && nelTeschio(g.i, row))) continue
        const y = row * GH
        let a = (1 - k / g.len) ** 1.4, col = k === 0 ? 3 : g.c
        const d = dentro(x + GW / 2, y + GH / 2)
        if (d < 1) continue // la pioggia ti gira attorno
        if (d < 1.45) { col = 3; a = Math.min(1, a + .55) } // e ti disegna il contorno
        ctx.globalAlpha = a * alfa * (1 - forma * .65)
        const gi = (row * 7 + g.s + (Math.random() < .05 ? 1 : 0)) % GL.length
        ctx.drawImage(atlante, gi * GW, col * GH, GW, GH, x, y, GW, GH)
      }
    }
    if (forma > .05) {
      // i pixel del teschio pieni, poi i caratteri sopra: così si legge anche da un riquadro piccolo di Discord
      ctx.globalAlpha = alfa * .34 * forma; ctx.fillStyle = ROSA; ctx.beginPath()
      for (let sr = 0; sr < 16; sr++) for (let sc = 0; sc < 16; sc++) if (TESCHIO[sr][sc] === '#') ctx.rect((c0 + sc * 2) * GW, (r0 + sr * 2) * GH, 2 * GW - 2, 2 * GH - 2)
      ctx.fill()
      for (let sr = 0; sr < 16; sr++) for (let sc = 0; sc < 16; sc++) {
        if (TESCHIO[sr][sc] !== '#') continue
        for (let q = 0; q < 4; q++) {
          const col = c0 + sc * 2 + (q & 1), row = r0 + sr * 2 + (q >> 1)
          if (fr(col * 31 + row * 17) > forma) continue // (si compone a pezzi)
          ctx.globalAlpha = alfa * (.65 + Math.random() * .35)
          ctx.drawImage(atlante, ((Math.random() * GL.length) | 0) * GW, (Math.random() < .2 ? 3 : 2) * GH, GW, GH, col * GW, row * GH, GW, GH)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  // ── BLACKOUT: il ctOS che salta, tutto nero, il teschio nel rumore, le luci che provano a tornare ──
  const rum = document.createElement('canvas')
  rum.width = 320; rum.height = 180
  const rctx = rum.getContext('2d')
  let rdati = null, lampoFino = 0
  function blackout(te, ora) {
    rdati ??= rctx.createImageData(320, 180)
    const d = rdati.data, pulsa = .5 + .5 * Math.sin(te * 3), sx0 = 104, sy0 = 14
    for (let y = 0, i = 0; y < 180; y++) {
      const riga = Math.random() < .04 ? 90 : 0
      const sr = Math.floor((y - sy0) / 7)
      for (let x = 0; x < 320; x++, i += 4) {
        let v = Math.random() * 255
        if (sr >= 0 && sr < 16 && x >= sx0 && x < sx0 + 112 && TESCHIO[sr][Math.floor((x - sx0) / 7)] === '#') v = v * .4 + 150 * pulsa + 60
        v = Math.min(255, v + riga)
        d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255
      }
    }
    rctx.putImageData(rdati, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.globalAlpha = .28; ctx.drawImage(rum, 0, 0, W, H); ctx.globalAlpha = 1
    ctx.imageSmoothingEnabled = true
    for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, fr(Math.floor(ora / 120) + i * 9) * H, W, 3 + fr(i + Math.floor(ora / 120)) * 16) }
    // le luci che tornano per un attimo
    if (ora > lampoFino && Math.random() < .035) lampoFino = ora + caso(50, 150)
    velo.style.opacity = ora < lampoFino ? '.22' : ''
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    if (Math.random() > .08) { ctx.font = `800 130px ${SANS}`; testoRgb('BLACKOUT', 960 + (Math.random() < .15 ? caso(-16, 16) : 0), 850, 6) }
    ctx.font = `700 22px ${MONO}`; ctx.fillStyle = 'rgba(255,255,255,.78)'
    ctx.fillText('ctOS NODE 07 OFFLINE  //  2.198.416 DEVICES DISCONNECTED', 960, 935)
    if (Math.floor(te * 2) % 2) { ctx.fillStyle = LIME; ctx.fillText('DEDSEC WAS HERE', 960, 972) }
  }

  // ── VHS: la cassetta della Blume dirottata: tracking, barra che rotola, OSD, barre colorate ──
  const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC']
  function osd(s, x, y) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(s, x + 3, y + 3); ctx.fillStyle = '#f4f4f4'; ctx.fillText(s, x, y) }
  function barre() {
    const w = W / 7
    ;['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i * w, 0, w + 1, H * .67) })
    ;['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i * w, H * .67, w + 1, H * .08) })
    ctx.fillStyle = '#101010'; ctx.fillRect(0, H * .75, W, H * .25)
    ctx.fillStyle = BIANCO; ctx.font = `800 54px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('BLUME BROADCAST // PLEASE STAND BY', 960, H * .87)
  }
  function vhs(te) {
    if (te % 11.3 > 10.9) { barre(); return } // ogni tanto la trasmissione salta
    const hum = ((te * 200) % (H + 300)) - 150
    const g = ctx.createLinearGradient(0, hum, 0, hum + 150)
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,240,200,.11)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g; ctx.fillRect(0, hum, W, 150)
    const ty = H * (.7 + .18 * Math.sin(te * .7)) + Math.sin(te * 13) * 6, th = 48 + Math.sin(te * 2.3) * 22
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, ty, W, th)
    ctx.fillStyle = 'rgba(255,255,255,.75)'
    for (let i = 0; i < 170; i++) ctx.fillRect(Math.random() * W, ty + Math.random() * th, caso(4, 60), caso(1, 3))
    ctx.fillStyle = 'rgba(255,40,60,.22)'; ctx.fillRect(0, 0, 14, H)
    ctx.fillStyle = 'rgba(0,220,255,.22)'; ctx.fillRect(W - 14, 0, 14, H)
    ctx.fillStyle = 'rgba(255,255,255,.35)'
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * W, H - 16 + Math.random() * 14, caso(10, 120), 2)
    ctx.font = `700 46px ${MONO}`; ctx.textBaseline = 'top'
    ctx.textAlign = 'left'; osd(Math.floor(te * 1.5) % 2 ? 'PLAY ▶' : 'PLAY', 110, 200); osd('SP', 110, 254)
    ctx.textAlign = 'right'; osd('CH 03', W - 110, 200)
    const d = new Date(), h = d.getHours()
    ctx.textAlign = 'left'
    osd(`${h < 12 ? 'AM' : 'PM'} ${due(h % 12 || 12)}:${due(d.getMinutes())}`, 110, H - 236)
    osd(`${MESI[d.getMonth()]}. ${due(d.getDate())} ${d.getFullYear()}`, 110, H - 182)
    // la barra nera che rotola
    const r = (te % 9.5) - 8.8
    if (r > 0) {
      const y = H - (r / .7) * (H + 120)
      ctx.fillStyle = '#000'; ctx.fillRect(0, y, W, 90)
      ctx.fillStyle = 'rgba(255,255,255,.6)'
      for (let i = 0; i < 30; i++) ctx.fillRect(Math.random() * W, y + Math.random() * 90, caso(10, 80), 2)
    }
    el.classList.toggle('ds-rotola', r > 0)
  }

  // ── TAKEOVER: DedSec che entra in tutto: fasce, macroblocchi, scritte sfasate, finestre d'errore a cascata ──
  const tk = { fino: 0, prossimo: 0, testo: '', y: 540, corpo: 130 }
  function takeover(te, ora) {
    if (ora > tk.prossimo) { tk.fino = ora + caso(140, 560); tk.prossimo = tk.fino + caso(150, 700); tk.testo = pesca(SCRITTE_TAKEOVER); tk.y = caso(300, 800); tk.corpo = pesca([90, 130, 170]) }
    const colpo = ora < tk.fino
    strappi(colpo ? 1.15 : .35)
    if (colpo) {
      ctx.font = `800 ${tk.corpo}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.globalAlpha = .9; testoRgb(tk.testo, 960 + caso(-30, 30), tk.y, 9); ctx.globalAlpha = 1
    }
    scossa(colpo && Math.random() < .7)
    if (ora - finUltima > 260) { finUltima = ora; finestraNuova() }
  }

  // ── DATAMOSH: i blocchi che colano e la faccia che si scioglie (lavora a metà, 960 × 540) ──
  const mosh = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 960; c.height = 540; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x })
  let moshPulita = 0, moshTeschio = -1
  function datamosh(te, ora) {
    const [a, b] = mosh
    if (ora - moshPulita > 5200) { moshPulita = ora; a.clearRect(0, 0, 960, 540); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, W, H) } // (il fotogramma chiave che ripulisce)
    b.clearRect(0, 0, 960, 540); b.globalAlpha = .972
    for (let by = 0; by < 10; by++) for (let bx = 0; bx < 16; bx++) {
      const vx = Math.sin(bx * .7 + te * 1.3 + by * .2) * 5 + Math.sin(te * .4) * 3
      const vy = 2.5 + Math.cos(by * .55 + te * .9 + bx * .3) * 4
      b.drawImage(a.canvas, bx * 60, by * 54, 60, 54, Math.round(bx * 60 + vx), Math.round(by * 54 + vy), 60, 54)
    }
    b.globalAlpha = 1
    for (let i = 0; i < 16; i++) { // i pixel che si staccano dal bordo della faccia
      let x, y
      if (F) { const an = Math.random() * Math.PI * 2; x = (F.x + F.w / 2 + Math.cos(an) * F.w * .62) / 2; y = (F.y + F.h * .5 + Math.sin(an) * F.h * .66) / 2 }
      else { x = Math.random() * 960; y = Math.random() * 540 }
      const s = caso(3, 12)
      b.fillStyle = pesca(NEON); b.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, s, s)
    }
    if (Math.random() < .25) { b.globalAlpha = .7; b.fillStyle = pesca(NEON); b.fillRect(Math.random() * 960, Math.random() * 540, caso(20, 200), caso(3, 12)); b.globalAlpha = 1 }
    if (Math.floor(te / 1.4) !== moshTeschio) { moshTeschio = Math.floor(te / 1.4); teschio(b, caso(40, 820), caso(30, 420), 6, pesca([ROSA, CIANO, LIME])) }
    mosh.reverse()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(b.canvas, 0, 0, W, H)
    ctx.imageSmoothingEnabled = true
  }

  // ── INTERCETTAZIONE: la chiamata ascoltata, la trascrizione, l'onda, la triangolazione su di te ──
  const ic = { cur: null, pausa: 0, chi: 0, ultima: '' }
  function intercetta(te, ora, dt) {
    const lato = F && F.x + F.w / 2 < W / 2 ? 'dx' : 'sx'
    if (IC.el.dataset.lato !== lato) IC.el.dataset.lato = lato
    scrivi(IC.t, `${due(Math.floor(te / 60))}:${due(Math.floor(te % 60))}`)
    if (!ic.cur) {
      if (ora > ic.pausa) {
        const testo = pesca(CHIAMATA.filter((x) => x !== ic.ultima)), r = document.createElement('p')
        ic.ultima = testo; r.dataset.chi = ic.chi ? 'B' : 'A'; ic.chi ^= 1
        IC.righe.append(r)
        while (IC.righe.childElementCount > 6) IC.righe.firstElementChild.remove()
        ic.cur = { el: r, testo, pos: 0 }
      }
    } else {
      ic.cur.pos += dt * 30
      const n = Math.floor(ic.cur.pos)
      scrivi(ic.cur.el, ic.cur.testo.slice(0, n) + (n < ic.cur.testo.length ? '▌' : ''))
      if (n >= ic.cur.testo.length) { if (/[A-Z]{3,}/.test(ic.cur.testo)) ic.cur.el.classList.add('flag'); ic.cur = null; ic.pausa = ora + caso(500, 1300) }
    }
    // l'onda: la voce vera se c'è il microfono, se no chi parla nella chiamata
    const v = ora - voceAlle < 1500 ? voceOra(ora, dt) : ic.cur ? .45 + .55 * Math.abs(Math.sin(ora / 90)) : .05
    const amp = 18 + 150 * v, y0 = 820
    for (const [col, k, ph] of [[LIME, 1, 0], [CIANO, .7, 1.3], [ROSA, .45, 2.6]]) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.globalAlpha = .85; ctx.beginPath()
      for (let x = 100; x <= 1820; x += 8) {
        const u = (x - 100) / 1720, y = y0 + Math.sin(u * Math.PI) * amp * k * (Math.sin(x * .021 + te * 9 + ph) * .6 + Math.sin(x * .057 - te * 13 + ph) * .3 + (Math.random() - .5) * .35)
        if (x === 100) ctx.moveTo(x, y); else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(5,217,232,.5)'
    for (let i = 0; i < 64; i++) { const h = 6 + v * 90 * fr(i * 2.7 + Math.floor(ora / 70)); ctx.fillRect(100 + i * 27, 960 - h, 18, h) }
    if (!F) return
    // la triangolazione
    const cx = F.x + F.w / 2, cy = F.y + F.h / 2, torri = [[260, 300], [1660, 300], [1480, 700]]
    ctx.setLineDash([6, 10]); ctx.lineDashOffset = -te * 60; ctx.strokeStyle = 'rgba(255,43,214,.65)'; ctx.lineWidth = 2
    ctx.beginPath(); for (const [x, y] of torri) { ctx.moveTo(x, y); ctx.lineTo(cx, cy) } ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = ROSA; ctx.lineWidth = 2.5; ctx.beginPath()
    for (const [x, y] of torri) { ctx.moveTo(x, y - 18); ctx.lineTo(x - 12, y + 16); ctx.moveTo(x, y - 18); ctx.lineTo(x + 12, y + 16); ctx.moveTo(x - 7, y + 4); ctx.lineTo(x + 7, y + 4) }
    ctx.stroke()
    const p = (te % 3) / 3
    for (let k = 0; k < 3; k++) {
      const q = (p + k / 3) % 1
      ctx.strokeStyle = `rgba(255,43,214,${(.7 * q).toFixed(3)})`; ctx.lineWidth = 3
      cerchio(cx, cy, (1 - q) * 420 + F.w * .7); ctx.stroke()
    }
    const ct = te % 6, m = Math.max(3, Math.round(400 * (1 - ct / 4)))
    ctx.font = `800 22px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = ct > 4 ? ROSA : BIANCO
    ctx.fillText(ct > 4 ? 'LOCATION LOCKED ±3 m' : `TRIANGULATING ±${m} m`, cx, F.y - F.h * .25)
  }

  // ── DUMP ESADECIMALE: la memoria del ctOS che scorre, DE AD 5E C0, il profilo cancellato riga per riga ──
  let cw = 0
  function hexdump(te) {
    ctx.font = `600 20px ${MONO}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    if (!cw) cw = ctx.measureText('0').width || 12
    const LH = 26, scorre = te * 230, primo = Math.floor(scorre / LH), off = scorre % LH
    const ciclo = te % 7, onda = liscio(tra(.4, 4.6, ciclo)) * (H + 160) - 80
    const forma = liscio(tra(1.4, 2.2, ciclo)) * (1 - liscio(tra(4.4, 5, ciclo)))
    const lato = F && F.x + F.w / 2 < W / 2 ? 1 : 0, skTop = 130
    if (onda > -40 && onda < H + 40) { ctx.fillStyle = 'rgba(255,43,214,.18)'; ctx.fillRect(0, onda - 18, W, 36) }
    for (let r = 0; r < 43; r++) {
      const idx = primo + r, y = r * LH - off + 6
      for (const L of [0, 1]) {
        const x0 = L ? 990 : 50, base = (idx * 2 + L) * 16
        const via = y < onda - 18, filo = Math.abs(y + 10 - onda) < 20
        const firma = !via && fr(idx * 3.7 + L) < .07
        const addr = ((0x28134a27 + base) >>> 0).toString(16).toUpperCase().padStart(8, '0')
        const byte = []
        let asc = ''
        for (let j = 0; j < 16; j++) {
          const b = via ? 0 : firma && j < 4 ? [0xde, 0xad, 0x5e, 0xc0][j] : (fr(base + j) * 256) | 0
          byte.push(b.toString(16).toUpperCase().padStart(2, '0'))
          asc += b > 32 && b < 127 ? String.fromCharCode(b) : '.'
        }
        ctx.fillStyle = filo ? BIANCO : via ? 'rgba(255,61,74,.45)' : 'rgba(5,217,232,.55)'; ctx.fillText(addr, x0, y)
        ctx.fillStyle = filo ? BIANCO : via ? 'rgba(255,61,74,.4)' : 'rgba(255,255,255,.55)'; ctx.fillText(byte.join(' '), x0 + 10 * cw, y)
        ctx.fillStyle = filo ? BIANCO : via ? 'rgba(255,61,74,.3)' : 'rgba(204,255,0,.5)'; ctx.fillText(asc, x0 + 59 * cw, y)
        if (firma) { ctx.fillStyle = ROSA; ctx.fillText(byte.slice(0, 4).join(' '), x0 + 10 * cw, y) }
        if (forma > .02 && L === lato) { // il teschio fatto di DE AD 5E C0
          const sr = Math.floor((y - skTop) / (LH * 2))
          if (sr >= 0 && sr < 16) for (let sc = 0; sc < 16; sc++) {
            if (TESCHIO[sr][sc] !== '#' || fr(sr * 16 + sc) > forma) continue
            const bx = x0 + 10 * cw + sc * 3 * cw
            ctx.fillStyle = 'rgba(5,7,10,.92)'; ctx.fillRect(bx - 2, y - 2, cw * 2 + 4, LH - 2)
            ctx.fillStyle = (sr + sc) % 5 ? ROSA : BIANCO; ctx.fillText(['DE', 'AD', '5E', 'C0'][(sc + sr * 3) % 4], bx, y)
          }
        }
      }
    }
    if (ciclo > 4.6 && ciclo < 5.9) {
      const s = `PROFILE #${PROFILO} :: WIPED`
      ctx.font = `800 64px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const tw = ctx.measureText(s).width + 90
      ctx.fillStyle = 'rgba(5,7,10,.94)'; ctx.fillRect(960 - tw / 2, 476, tw, 128)
      ctx.strokeStyle = ROSA; ctx.lineWidth = 4; ctx.strokeRect(960 - tw / 2, 476, tw, 128)
      testoRgb(s, 960, 541, Math.random() < .3 ? 6 : 2)
    }
  }

  // ══ il giro ══
  function disegna(ora, dt) {
    const eff = effettoOra, te = (ora - effettoDa) / 1000
    if (eff === 'off' || (eff === 'intro' && el.dataset.fase === 'finita' && !PROVA)) { if (!pulita) { ctx.clearRect(0, 0, W, H); pulita = true } return }
    ctx.clearRect(0, 0, W, H); pulita = false
    ctx.save()
    try {
      if (eff === 'intro') intro(te, dt, ora)
      else if (eff === 'nethack') nethack(te)
      else if (eff === 'wrench') maschera(te, ora, dt)
      else if (eff === 'rain') pioggia(te, dt)
      else if (eff === 'hex') hexdump(te)
      else if (eff === 'static') blackout(te, ora)
      else if (eff === 'pal') vhs(te)
      else if (eff === 'glitch') takeover(te, ora)
      else if (eff === 'mamosh') datamosh(te, ora)
      else if (eff === 'intercept') intercetta(te, ora, dt)
    } finally { ctx.restore() }
  }

  aggiorna(null)
  ogniGiro((dt, t, ora) => {
    const su = PROVA || el.closest('.pezzo')?.classList.contains('su')
    if (!su) return
    aggiornaOrologio(ora)
    faccia(ora)
    profiler(ora)
    if (S.effetto === 'random' && ora - casoDa > CASO_OGNI) { casoDa = ora; cambia(pesca(DEDSEC_CASO.filter((e) => e !== effettoOra)), ora) }
    if (ora - ultimoDisegno < 33) return
    const dtD = Math.min(.1, (ora - ultimoDisegno) / 1000)
    ultimoDisegno = ora
    disegna(ora, dtD)
  })

  // (per provarlo da fuori: /o/dedsec?sempre=1&effetto=intro… e window.__dedsec)
  window.__dedsec = { el, aggiorna, occhio, voce, stato: () => S, effetto: () => effettoOra, faccia: () => F, disegna: () => disegna(performance.now(), .033) }
  return { el, aggiorna, occhio, voce }
}

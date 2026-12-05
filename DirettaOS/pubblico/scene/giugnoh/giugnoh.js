// Diretta OS · «Azienda di Giugnoh» in stile 100% PZK.
// Un terminale PZK//FARM che visita da solo l’azienda di famiglia: uplink, origine, produzioni, raccolto, cascina, fine.
// Tutto quello che si vede è una funzione del playhead x (0→1, il giro del visitatore), del puntatore e dell’orologio:
// la stessa x e lo stesso t danno lo stesso fotogramma in regia, in onda e nella prova.
// Niente animazioni CSS infinite e niente requestAnimationFrame: solo giro(). La pioggia di dati è un canvas, disegnato
// a 12 fotogrammi al secondo; il resto sono transform/opacity scritti solo quando cambiano.

const T = 96 // secondi di un giro intero

// ── piccoli attrezzi ──
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const caso = (n) => { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q) }
const mix = (a, b, k) => a + (b - a) * k
const due = (n) => String(n).padStart(2, '0')

// ── il giro dell’autopilota: la x si muove a scatti morbidi, si ferma, riparte ──
const AUTO = [
  [0, 0], [3.6, 0.001], [5.4, 0.11], [8.2, 0.15], [16.5, 0.19], [28.5, 0.30],
  [31.0, 0.345], [42.5, 0.48], [45.0, 0.51], [49.0, 0.545], [51.0, 0.552],
  [53.0, 0.578], [55.5, 0.596], [58.0, 0.61], [61.0, 0.635], [71.0, 0.70],
  [74.0, 0.72], [83.0, 0.835], [85.0, 0.87], [92.0, 0.96], [96.0, 1],
]
function xAuto(t) {
  t = ((t % T) + T) % T
  for (let i = 1; i < AUTO.length; i++) {
    const [t1, x1] = AUTO[i]
    const [t0, x0] = AUTO[i - 1]
    if (t <= t1) return x0 + (x1 - x0) * ss(t0, t1, t)
  }
  return 1
}
function xFase(x) { // la x è sempre crescente: si può tornare indietro dal punto giusto del giro
  x = clamp(x)
  if (x <= 0) return 0
  if (x >= 1) return T
  let a = 0, b = T
  for (let i = 0; i < 42; i++) { const m = (a + b) / 2; if (xAuto(m) < x) a = m; else b = m }
  return (a + b) / 2
}

// ── le sei schermate: quando una è ferma, l’altra entra ──
const TAPPE = [
  [0, 0], [0.11, 0], [0.15, 1], [0.30, 1], [0.345, 2], [0.48, 2],
  [0.51, 3], [0.635, 3], [0.675, 4], [0.835, 4], [0.87, 5], [1, 5],
]
function syDi(x) {
  for (let i = 1; i < TAPPE.length; i++) {
    const [x1, y1] = TAPPE[i]
    const [x0, y0] = TAPPE[i - 1]
    if (x <= x1) return y0 + (y1 - y0) * ss(x0, x1, x)
  }
  return 5
}

// ── il raccolto: la scheda che si apre e si chiude ──
const CARD = { x: 780, y: 280, w: 760, h: 500 }
function detDi(x) {
  if (x <= 0.545) return 0
  if (x < 0.552) return ss(0.545, 0.552, x)
  if (x <= 0.596) return 1
  return 1 - ss(0.596, 0.608, x)
}
const dentroDi = (x) => clamp((x - 0.552) / (0.596 - 0.552))

// ── i prodotti (numeri e stagioni letti sul sito della cascina) ──
const MESI = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D']
const PRODOTTI = [
  { n: '01', nome: 'Latte', sotto: 'FILIERA GRANA PADANO DOP', testo: 'Tutto l’anno, ogni giorno.', mesi: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], label: 'CONFERIMENTO', foto: 'cascina' },
  { n: '02', nome: 'Fieno', sotto: 'ERBA MEDICA · TRE TAGLI', testo: 'Da maggio a settembre. In rotoballe.', mesi: [4, 5, 6, 7, 8], label: 'TAGLI', foto: 'fieno' },
  { n: '03', nome: 'Mais', sotto: 'PIENO CAMPO', testo: 'Semina in primavera, raccolta da settembre a novembre.', mesi: [8, 9, 10], label: 'RACCOLTA', foto: 'mais' },
  { n: '04', nome: 'Frumento', sotto: 'PIENO CAMPO', testo: 'Semina in autunno, trebbiatura a giugno.', mesi: [5], label: 'TREBBIATURA', foto: 'frumento' },
  { n: '05', nome: 'Legna', sotto: 'PIOPPO · ROBINIA · CILIEGIO', testo: 'Da ardere. Da ottobre a marzo.', mesi: [9, 10, 11, 0, 1, 2], label: 'VENDITA', foto: 'legna' },
  { n: '06', nome: 'Fiori', sotto: 'DAL GIARDINO', testo: 'Da aprile a settembre. Quantità limitate.', mesi: [3, 4, 5, 6, 7, 8], label: 'FIORITURA', foto: 'fiori' },
]
const xProdotto = (i) => 0.345 + ((i + 0.5) / 6) * 0.135

// ── il raccolto: quattro capitoli ──
const SLIDES = [
  { num: 'I', giorno: '24', mese: 'SET', ora: '16:00', tit: 'Lo sfalcio.', testo: 'Il trattore entra nel campo, l’erba resta a terra in strisce parallele.', foto: 'rac-1', did: 'il campo, appena falciato', target: 'CAMPO NORD / TRATTORE' },
  { num: 'II', giorno: '25', mese: 'SET', ora: 'IL SOLE', tit: 'Due giorni.', testo: 'L’erba asciuga in campo. Se piove, si ricomincia.', foto: 'rac-2', did: 'le andane, la sera del 26', target: 'ANDANE / CAMPO NORD' },
  { num: 'III', giorno: '26', mese: 'SET', ora: '18:56', tit: 'La rotoballa.', testo: 'Le andane diventano rotoballe, una dietro l’altra.', foto: 'rac-3', did: 'l’ultimo giro lungo i platani', target: 'ROTOBALLE / FILARE' },
  { num: 'IV', giorno: '26', mese: 'SET', ora: '19:01', tit: 'Il tramonto.', testo: 'Il sole va giù dietro i campi. La fontana tiene ancora l’azzurro.', foto: 'rac-4', did: 'la fontana, gli aironi', target: 'FONTANA / AIRONE' },
]

// ── il perimetro della cascina: quattro cam ──
const CAM = [
  { n: 'CAM 01', nome: 'FONTANA', sotto: 'AIRONE / SUBJECT', foto: 'casc-fontana' },
  { n: 'CAM 02', nome: 'VIALE', sotto: 'PLATANI / NORD', foto: 'casc-viale' },
  { n: 'CAM 03', nome: 'GIARDINO', sotto: 'GELSI / EST', foto: 'casc-gelsi' },
  { n: 'CAM 04', nome: 'TETTO', sotto: '30 PANNELLI / SUD', foto: 'casc-solare' },
]

const NODI = ['00 UPLINK', '01 STORIA', '02 PRODOTTI', '03 RACCOLTO', '04 CASCINA', '05 FINE']

// ── le scritte grosse: poche parole, si leggono con gli occhi ──
const FRASI = [
  [0.000, 'uplink alla cascina'],
  [0.075, 'una famiglia, una terra'],
  [0.120, 'sessantatré biolche'],
  [0.160, 'dal duemilasette'],
  [0.215, 'sedici ettari'],
  [0.260, 'due persone, tanti campi'],
  [0.305, 'si passa alle produzioni'],
  [0.350, 'latte ogni giorno'],
  [0.380, 'fieno, tre tagli'],
  [0.410, 'mais e frumento'],
  [0.440, 'legna e fiori'],
  [0.475, 'dentro il raccolto'],
  [0.515, 'tre giorni di settembre'],
  [0.548, 'lo sfalcio'],
  [0.570, 'la rotoballa'],
  [0.596, 'il sole va giù'],
  [0.640, 'perimetro cascina'],
  [0.685, 'la fontana, gli aironi'],
  [0.725, 'il viale dei platani'],
  [0.765, 'trenta pannelli'],
  [0.805, 'sessanta per cento'],
  [0.845, 'il fieno è a posto'],
  [0.915, 'a domani'],
]

// ── il puntatore dell’autopilota: dove va, cosa guarda (x, nx, ny) ──
const PUNTI = [
  [0.000, 0.70, 0.50], [0.060, 0.78, 0.56], [0.100, 0.82, 0.40], [0.150, 0.35, 0.80],
  [0.200, 0.50, 0.60], [0.260, 0.75, 0.55], [0.300, 0.60, 0.60], [0.350, 0.32, 0.45],
  [0.400, 0.45, 0.55], [0.450, 0.70, 0.50], [0.480, 0.55, 0.55], [0.510, 0.62, 0.35],
  [0.550, 0.50, 0.55], [0.580, 0.40, 0.45], [0.620, 0.65, 0.55], [0.670, 0.55, 0.50],
  [0.700, 0.25, 0.60], [0.750, 0.78, 0.30], [0.800, 0.78, 0.62], [0.840, 0.40, 0.72],
  [0.870, 0.50, 0.50], [0.940, 0.56, 0.58], [1.000, 0.50, 0.50],
]
function puntoAuto(x, t) {
  let i = 1
  while (i < PUNTI.length - 1 && x > PUNTI[i][0]) i++
  const [x1, a1, b1] = PUNTI[i]
  const [x0, a0, b0] = PUNTI[i - 1]
  const k = ss(x0, x1, x)
  return [
    mix(a0, a1, k) + Math.sin(t * 0.47 + 1.3) * 0.004,
    mix(b0, b1, k) + Math.sin(t * 0.39 + 2.1) * 0.005,
  ]
}

// ── i ping dell’autopilota: quando la x passa di lì parte un’onda ──
const PING = [0.150, 0.345, 0.510, 0.675, 0.870]

// ── il marchio: un ID fisso rende la prova sempre uguale ──
const SEC_ID = 'SEC 07A1 :: C63F'

function target(n, s, c, cls = '') {
  return `<div class="gz-target ${cls}" aria-hidden="true">
    <i class="gz-ang a"></i><i class="gz-ang b"></i><i class="gz-ang c"></i><i class="gz-ang d"></i>
    <b>${n}</b><span>${s}</span><em>${c}</em><u></u>
  </div>`
}

function htmlProdotti() {
  return PRODOTTI.map((p, i) => `<button class="gz-riga" data-vai="${xProdotto(i).toFixed(4)}" data-hot data-prod="${i}">
      <span class="gz-riga-n">${p.n}</span>
      <span class="gz-riga-nome"><b>${p.nome}</b><small>${p.sotto}</small></span>
      <span class="gz-mesi">${MESI.map((m, j) => `<b class="${p.mesi.includes(j) ? 'gz-on' : ''}">${m}</b>`).join('')}</span>
      <span class="gz-riga-stato">${p.label}</span>
      <i class="gz-riga-barra"></i>
    </button>`).join('')
}

function htmlLog() {
  return SLIDES.map((s, i) => `<div class="gz-log-riga" data-log="${i}">
      <span class="gz-log-n">${s.num}</span>
      <span class="gz-log-tit"><b>${s.tit}</b><small>${s.did}</small></span>
      <span class="gz-log-ora">${s.giorno} ${s.mese}<small>${s.ora}</small></span>
    </div>`).join('')
}

function htmlSlides() {
  return SLIDES.map((s, i) => `<article class="gz-slide" data-slide="${i}">
      <div class="gz-slide-foto gz-foto"><img data-foto="${s.foto}" data-solo="dentro" data-i="${i}" alt=""></div>
      <div class="gz-slide-velo"></div>
      <div class="gz-slide-testo">
        <p class="gz-eyebrow"><i></i> FRAME ${due(i + 1)} / RACCOLTO</p>
        <div class="gz-slide-riga">
          <span class="gz-slide-data">${s.giorno}<small>${s.mese}</small></span>
          <span class="gz-slide-ora">${s.ora}</span>
        </div>
        <h3>${s.tit}</h3>
        <p>${s.testo}</p>
        <span class="gz-slide-did">${s.did}</span>
      </div>
      <div class="gz-slide-osd">
        <b>${s.num}</b><span>OPERAZIONE SFALCIO</span><em>24—27 SET</em>
      </div>
      ${target(s.target, i >= 2 ? 'LOCKED' : 'TRACKING', `${(94.2 + i * 1.3).toFixed(1)}%`, 'gz-target-slide')}
      <span class="gz-slide-tc">00:0${i + 2}:14 / REC</span>
    </article>`).join('')
}

function htmlCAM() {
  return CAM.map((c, i) => `<figure class="gz-cam" data-cam="${i}" data-hot>
      <div class="gz-cam-foto gz-foto"><img data-foto="${c.foto}" data-sez="4" alt=""></div>
      <div class="gz-cam-velo"></div>
      <figcaption class="gz-cam-tag"><b>${c.n}</b><span>${c.nome}</span><small>${c.sotto}</small></figcaption>
      <span class="gz-cam-live"><i></i>LIVE</span>
      <span class="gz-cam-tc">00:0${i + 1}:12</span>
      <span class="gz-cam-scan"></span>
      ${i === 0 ? target('SUBJECT / AIRONE', 'LOCKED', '99.2%', 'gz-cam-target') : ''}
    </figure>`).join('')
}

function htmlNodi() {
  return NODI.map((n, i) => `<span class="gz-nodo" data-nodo="${i}"><b>${n.slice(0, 2)}</b>${n.slice(3)}</span>`).join('')
}

export function crea(ctx) {
  // il foglio di stile della scena, una volta sola
  if (!document.querySelector('link[href="/scene/giugnoh/giugnoh.css"]')) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = '/scene/giugnoh/giugnoh.css'
    document.head.append(link)
  }

  const el = document.createElement('div')
  el.className = 'gz'
  el.dataset.sez = '0'
  el.innerHTML = `
    <canvas class="gz-pioggia" width="480" height="270" aria-hidden="true"></canvas>
    <div class="gz-grana" aria-hidden="true"></div>
    <div class="gz-scan" data-scan aria-hidden="true"></div>

    <div class="gz-mondo" data-mondo>
      <section class="gz-sez gz-s0" data-i="0">
        <div class="gz-s0-foto gz-foto"><img data-foto="eroe" data-sez="0" alt=""></div>
        <div class="gz-s0-velo"></div>
        <div class="gz-s0-testo gz-entra" data-entra="0">
          <p class="gz-eyebrow"><i></i> PZK//FARM · UPLINK 07</p>
          <h1 class="gz-s0-titolo" data-titolo-eroe>AZIENDA<br><span class="gz-s0-di">DI</span> <span class="gz-s0-nome">GIUGNOH</span></h1>
          <p class="gz-s0-sotto">Una famiglia. Una terra.<br><b>Sessantatré biolche</b> di pianura.</p>
        </div>
        <div class="gz-boot gz-entra" data-entra="0">
          <img class="gz-boot-mark" src="/scene/giugnoh/pzk.png" alt="" aria-hidden="true">
          <p><span>&gt; HANDSHAKE</span><i>OK</i></p>
          <p><span>&gt; GRID 63 BIOLCHE</span><i>LOCKED</i></p>
          <p><span>&gt; UPLINK 07</span><i>STABLE</i></p>
          <span class="gz-boot-barra"><i data-boot-barra></i></span>
        </div>
        <button class="gz-cta gz-entra" data-vai="0.552" data-hot data-entra="0"><span>APRI IL RACCOLTO</span><b>→</b></button>
        <div class="gz-s0-inset gz-entra" data-entra="0">
          <div class="gz-s0-inset-foto gz-foto"><img data-foto="cascina" data-sez="0" alt=""></div>
          <div class="gz-s0-inset-velo"></div>
          <span class="gz-s0-inset-tag">CAM 07 // CASCINA</span>
          <span class="gz-s0-inset-tc">REC · 00:00:0<span data-tc>0</span></span>
          ${target('CASCINA / SECTOR A', 'LOCKED', '98.4%')}
        </div>
      </section>

      <section class="gz-sez gz-s1" data-i="1">
        <div class="gz-s1-anno" data-anno aria-hidden="true">2007</div>
        <div class="gz-s1-testo gz-entra" data-entra="1">
          <p class="gz-eyebrow"><i></i> NODE 01 // ORIGINE</p>
          <h2 class="gz-title">Una famiglia,<br>una terra.<br><em>Dal 2007.</em></h2>
          <p class="gz-body gz-s1-para">Sessantatré biolche <b>tra l’acqua e i campi</b>, in pianura. Mais, frumento ed erba medica; e il latte che ogni giorno va al caseificio della filiera del <b>Grana&nbsp;Padano&nbsp;DOP</b>.</p>
        </div>
        <div class="gz-s1-foto gz-foto gz-entra" data-entra="1">
          <img data-foto="cascina" data-sez="1" alt="">
          <div class="gz-s1-foto-velo"></div>
          <span class="gz-s1-foto-tag">ARCHIVIO // FRAME 2007</span>
          <span class="gz-s1-foto-tc">SIG. 07 / 2026</span>
          ${target('CASCINA / SECTOR A', 'ARCHIVED', '2007')}
        </div>
        <div class="gz-s1-numeri gz-entra" data-entra="1">
          <div class="gz-num"><b data-conta="63">63</b><span>BIOLCHE</span><small>superficie</small></div>
          <div class="gz-num"><b data-conta="16">16</b><span>ETTARI CIRCA</span><small>coltivati</small></div>
          <div class="gz-num"><b data-conta="2">02</b><span>OPERATORI</span><small>in famiglia</small></div>
        </div>
        <div class="gz-s1-mappa gz-entra" data-entra="1">
          <div class="gz-s1-mappa-testa"><span>FIELD GRID</span><b>R-07 / C-63</b></div>
          <svg viewBox="0 0 800 90" preserveAspectRatio="none" aria-hidden="true">
            <g fill="rgba(204,255,0,.07)" stroke="rgba(204,255,0,.55)" stroke-width="1.4">
              <path d="M0 18 H210 V80 H0 Z"/><path d="M222 18 H380 V52 H222 Z"/>
              <path d="M222 62 H380 V80 H222 Z"/><path d="M392 18 H540 V80 H392 Z"/>
              <path d="M552 18 H650 V44 H552 Z"/><path d="M552 54 H650 V80 H552 Z"/>
              <path d="M662 18 H800 V80 H662 Z"/>
            </g>
            <path d="M0 49 H800" fill="none" stroke="rgba(5,217,232,.55)" stroke-dasharray="3 5"/>
            <g fill="#ccff00" font-family="gg mono" font-size="9" letter-spacing="1.5">
              <text x="8" y="30">A</text><text x="230" y="30">B</text><text x="400" y="30">C</text>
              <text x="560" y="30">D</text><text x="670" y="30">CASCINA</text>
            </g>
          </svg>
          <img class="gz-s1-trattore" src="/scene/giugnoh/foto/trattore.webp" alt="" aria-hidden="true">
          <span class="gz-s1-mappa-pie">LOTTO A · B · C · D — 63 BIOLCHE</span>
        </div>
      </section>

      <section class="gz-sez gz-s2" data-i="2">
        <div class="gz-s2-testa gz-entra" data-entra="2">
          <p class="gz-eyebrow"><i></i> NODE 02 // PRODUZIONI</p>
          <h2 class="gz-title">Sei produzioni.<br><em>Un anno intero.</em></h2>
          <p class="gz-body gz-s2-para">Latte, fieno, mais, frumento, legna, fiori. <b>Ogni cosa ha la sua stagione.</b></p>
        </div>
        <div class="gz-s2-vista gz-entra" data-entra="2">
          ${PRODOTTI.map((p, i) => `<div class="gz-prod-foto" data-prod-foto="${i}"><img data-foto="${p.foto}" data-sez="2" alt=""></div>`).join('')}
          <div class="gz-s2-vista-velo"></div>
          <span class="gz-s2-vista-tag"><i></i> LIVE PREVIEW</span>
          <div class="gz-s2-vista-piede"><b data-prod-nome>LATTE</b><span data-prod-sotto>FILIERA GRANA PADANO DOP</span></div>
          ${target('PRODOTTO / ASSET', 'LOCKED', '99.1%')}
        </div>
        <div class="gz-lista gz-entra" data-entra="2">
          <div class="gz-lista-testa"><span>ASSET // STAGIONE</span><b data-prod-conta>01 / 06</b></div>
          ${htmlProdotti()}
        </div>
        <p class="gz-s2-nota gz-entra" data-entra="2">Fieno, legna e fiori si ritirano in cascina, su appuntamento.</p>
      </section>

      <section class="gz-sez gz-s3" data-i="3">
        <div class="gz-s3-fotos">
          ${SLIDES.map((s, i) => `<div class="gz-s3-foto gz-foto" data-cap="${i}"><img data-foto="${s.foto}" data-sez="3" alt=""></div>`).join('')}
        </div>
        <div class="gz-s3-velo"></div>
        <div class="gz-s3-testo gz-entra" data-entra="3">
          <p class="gz-eyebrow"><i></i> NODE 03 // OPERAZIONE</p>
          <h2 class="gz-title">Tre giorni<br>di settembre.</h2>
          <p class="gz-body">L’ultimo taglio dell’erba medica: lo sfalcio, due giorni di sole, la rotopressa lungo il filare dei platani.</p>
          <p class="gz-s3-data"><b>24—27</b> SETTEMBRE · 04 FRAMES</p>
          <button class="gz-cta gz-cta-2" data-vai="0.552" data-hot><span>DENTRO IL RACCOLTO</span><b>→</b></button>
        </div>
        <div class="gz-s3-log gz-entra" data-entra="3">
          <div class="gz-log-testa"><span>MISSION LOG // SFALCIO</span><b data-log-conta>01 / 04</b></div>
          ${htmlLog()}
          <div class="gz-log-progress"><i data-log-barra></i></div>
        </div>
        <div class="gz-s3-target gz-entra" data-entra="3">
          ${target('CAMPO NORD / TRATTORE', 'TRACKING', '96.8%')}
        </div>
        <span class="gz-s3-etichetta gz-entra" data-entra="3">DRONE FEED // 24—27 SET</span>
      </section>

      <section class="gz-sez gz-s4" data-i="4">
        <div class="gz-s4-testo gz-entra" data-entra="4">
          <p class="gz-eyebrow"><i></i> NODE 04 // PERIMETRO</p>
          <h2 class="gz-title">La casa,<br>il giardino,<br>l’acqua.</h2>
          <p class="gz-body">I platani lungo il viale, i gelsi del giardino, <b>la fontana con gli aironi</b>. E sul capannone trenta pannelli.</p>
        </div>
        <div class="gz-s4-gauge gz-entra" data-entra="4">
          <div class="gz-gauge-testa"><span>ENERGIA // TETTO</span><b>30 PANNELLI</b></div>
          <div class="gz-gauge-n">60<span>%</span></div>
          <div class="gz-gauge-barra"><i data-gauge></i></div>
          <div class="gz-gauge-sotto"><span>FOTOVOLTAICO</span><b>~60% DEL FABBISOGNO</b></div>
        </div>
        <div class="gz-muro gz-entra" data-entra="4">${htmlCAM()}</div>
        <div class="gz-s4-nota gz-entra" data-entra="4"><span data-cam-nome>CAM 01 // FONTANA</span><b>PERIMETRO CASCINA · LINK STABLE</b></div>
      </section>

      <section class="gz-sez gz-s5" data-i="5">
        <div class="gz-s5-foto gz-foto"><img data-foto="rac-3" data-sez="5" alt=""></div>
        <div class="gz-s5-velo"></div>
        <img class="gz-s5-mark" src="/logo.svg" alt="" aria-hidden="true">
        <div class="gz-s5-testo gz-entra" data-entra="5">
          <p class="gz-eyebrow"><i></i> NODE 05 // FINE UPLINK</p>
          <h2 class="gz-s5-titolo">Il fieno<br><em>è a posto.</em></h2>
          <p class="gz-s5-sotto">E si ricomincia.</p>
          <div class="gz-s5-marchio"><span>AZIENDA</span><b>DI GIUGNOH</b></div>
          <p class="gz-s5-nota">DAL 2007 · IN PIANURA · PZK//FARM</p>
          <p class="gz-s5-prompt">&gt; a domani<span class="gz-s5-cursore" data-cursore>▮</span></p>
        </div>
        <img class="gz-s5-snail" src="/scene/giugnoh/foto/chiocciola.webp" alt="" aria-hidden="true">
      </section>
    </div>

    <div class="gz-velo-dentro" data-velo></div>

    <div class="gz-dentro" data-dentro>
      <div class="gz-dentro-fondo"></div>
      <div class="gz-dentro-testa">
        <span>OPERAZIONE // RACCOLTO</span><b>24 — 27 SETTEMBRE</b><i>04 FRAMES / LOOP</i>
        <button class="gz-dentro-chiudi" data-vai="0.61" data-hot>[ ESCI ]</button>
      </div>
      <div class="gz-dentro-filo"><div class="gz-dentro-nastro" data-nastro>${htmlSlides()}</div></div>
      <div class="gz-dentro-piede">
        <span class="gz-dentro-barra"><i data-barra-dentro></i></span>
        <span class="gz-dentro-conta" data-conta-dentro>01 / 04</span>
        <span class="gz-dentro-hint">ROTELLA / FRECCE</span>
      </div>
    </div>

    <div class="gz-hud" data-hud>
      <i class="gz-corn a"></i><i class="gz-corn b"></i><i class="gz-corn c"></i><i class="gz-corn d"></i>
      <div class="gz-marca">
        <img src="/logo.svg" alt="PZK">
        <div><b>PZK//FARM</b><small>DIVISIONE 07 · UPLINK</small></div>
      </div>
      <div class="gz-bricio"><i></i> AZIENDA DI GIUGNOH <b>// NODE 07</b></div>
      <div class="gz-orologio"><b data-ora>--:--:--</b><small data-data>--</small><span class="gz-rec"><i></i>REC</span><em>NODE 07</em></div>
      <div class="gz-meteo" data-meteo>METEO // --</div>
      <div class="gz-piede">
        <div class="gz-uplink">
          <b>UPLINK STABLE</b>
          <span class="gz-barra" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <small data-link>98.7% // LINK STABLE</small>
        </div>
        <div class="gz-firma">
          <b>PZK x GIUGNOH</b><small>DO NOT TRUST THE FEED</small><em>${SEC_ID}</em><i class="gz-barcode" aria-hidden="true"></i>
        </div>
      </div>
      <div class="gz-filo" aria-hidden="true"><i data-filo></i></div>
      <div class="gz-nodi">${htmlNodi()}</div>
    </div>

    <div class="gz-scritte" data-scritte>
      <span class="gz-prompt" aria-hidden="true">&gt;</span>
      <div class="gz-frase" data-frase></div>
      <i class="gz-cursore" data-cursore2 aria-hidden="true"></i>
    </div>

    <div class="gz-puntatore" data-puntatore>
      <span class="gz-mirino" aria-hidden="true"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></span>
      <span class="gz-punto" aria-hidden="true"></span>
      <span class="gz-coord" data-coord>X 1240 / Y 0480</span>
    </div>
    <div class="gz-onde" data-onde aria-hidden="true"><i class="gz-onda"></i><i class="gz-onda"></i><i class="gz-onda"></i><i class="gz-onda"></i></div>
    <div class="gz-taglio" data-taglio aria-hidden="true"></div>
    <div class="gz-sipario" data-sipario aria-hidden="true"></div>
  `

  // ── i riferimenti ──
  const $ = (s) => el.querySelector(s)
  const $$ = (s) => [...el.querySelectorAll(s)]
  const mondo = $('[data-mondo]')
  const scan = $('[data-scan]')
  const scritte = $('[data-scritte]')
  const fraseEl = $('[data-frase]')
  const cursore2 = $('[data-cursore2]')
  const taglio = $('[data-taglio]')
  const sipario = $('[data-sipario]')
  const puntatore = $('[data-puntatore]')
  const coord = $('[data-coord]')
  const onde = $$('.gz-onda')
  const velo = $('[data-velo]')
  const dentro = $('[data-dentro]')
  const nastro = $('[data-nastro]')
  const barraDentro = $('[data-barra-dentro]')
  const contaDentro = $('[data-conta-dentro]')
  const filo = $('[data-filo]')
  const nodi = $$('[data-nodo]')
  const oraEl = $('[data-ora]')
  const dataEl = $('[data-data]')
  const meteoEl = $('[data-meteo]')
  const linkEl = $('[data-link]')
  const tcEl = $('[data-tc]')
  const cursore5 = $('[data-cursore]')
  const titoloEroe = $('[data-titolo-eroe]')
  const anno = $('[data-anno]')
  const bootBarra = $('[data-boot-barra]')
  const gauge = $('[data-gauge]')
  const prodNome = $('[data-prod-nome]')
  const prodSotto = $('[data-prod-sotto]')
  const prodConta = $('[data-prod-conta]')
  const logConta = $('[data-log-conta]')
  const logBarra = $('[data-log-barra]')
  const camNome = $('[data-cam-nome]')
  const entraEls = $$('[data-entra]')
  const righe = $$('[data-prod]')
  const fotoProd = $$('[data-prod-foto]')
  const righeBarra = $$('.gz-riga-barra')
  const caps = $$('[data-cap]')
  const logRighe = $$('[data-log]')
  const cams = $$('[data-cam]')
  const numeri = $$('[data-conta]')
  const hot = $$('[data-hot]')
  const tela = $('.gz-pioggia')
  const pctx = tela.getContext('2d')
  const heroImg = $('.gz-s0-foto img')
  const heroInset = $('.gz-s0-inset')
  const heroInsetImg = $('.gz-s0-inset img')
  const storiaImg = $('.gz-s1-foto img')
  const prodVista = $('.gz-s2-vista')
  const racTesto = $('.gz-s3-testo')
  const racLog = $('.gz-s3-log')
  const racTarget = $('.gz-s3-target')
  const racEtichetta = $('.gz-s3-etichetta')
  const finaleImg = $('.gz-s5-foto img')
  const finaleTesto = $('.gz-s5-testo')
  const finaleSnail = $('.gz-s5-snail')

  // ── scritture di stile solo quando cambiano: ogni scrittura costa ──
  const cache = new WeakMap()
  function metti(e, k, v) {
    let c = cache.get(e)
    if (!c) cache.set(e, c = {})
    if (c[k] === v) return
    c[k] = v
    e.style[k] = v
  }
  const tr = (e, v) => metti(e, 'transform', v)
  const op = (e, v) => metti(e, 'opacity', v)
  const testo = (e, v) => { if (e && e.textContent !== v) e.textContent = v }

  // ── le foto: si caricano solo quelle della schermata che si vede ──
  const IMG = $$('img[data-foto]')
  const FILE = (n) => `/scene/giugnoh/foto/${n}.webp`
  // (le foto dell’azienda restano sul pc, non sono nel setup: senza, la cornice resta vuota, senza l’icona rotta)
  for (const im of IMG) im.addEventListener('error', () => { if (im.getAttribute('src')) { im.style.visibility = 'hidden'; im.dataset.manca = '1' } })
  let sezFoto = -1
  function carica(im) {
    if (im.dataset.caricata || im.dataset.manca) return
    im.dataset.caricata = '1'
    im.src = FILE(im.dataset.foto)
    const pronta = () => im.classList.add('gz-pronta')
    im.decode?.().then(pronta).catch(pronta) ?? (im.onload = pronta)
  }
  function scarica(im) {
    if (!im.dataset.caricata) return
    delete im.dataset.caricata
    im.classList.remove('gz-pronta')
    im.removeAttribute('src')
  }
  function curaFoto(sy) {
    const s = Math.round(sy)
    if (s === sezFoto) return
    sezFoto = s
    const vicine = new Set([s, Math.max(0, s - 1), Math.min(5, s + 1)])
    if (sy > 4.4) vicine.add(0)
    for (const im of IMG) {
      if (im.dataset.solo) continue
      const sez = +im.dataset.sez
      if (vicine.has(sez)) carica(im)
      else scarica(im)
    }
  }
  const IMMAGINI_DENTRO = $$('img[data-solo="dentro"]')
  let centroDentro = -1
  function curaDentro(attivo, centro) {
    if (!attivo) {
      if (centroDentro >= 0) { for (const im of IMMAGINI_DENTRO) scarica(im); centroDentro = -1 }
      return
    }
    if (centro === centroDentro) return
    centroDentro = centro
    for (const im of IMMAGINI_DENTRO) {
      const i = +im.dataset.i
      if (Math.abs(i - centro) <= 1) carica(im)
      else scarica(im)
    }
  }

  // ── lo stato: playhead, puntatore, autopilota / manuale ──
  let acceso = false
  let tOra = 0
  let x = 0
  let xv = 0
  let manuale = false
  let manualeFino = 0
  let autoDa = 0
  let autoFase = 0
  let faseTour = 0
  let ultimoInvio = -99
  let timerInvio = 0
  let primaVolta = true
  let meteo = null
  let ultimaOra = ''
  let fraseI = -1
  let fraseT = -99
  let primaFrase = true
  let parole = []
  let ultimaDentro = -1
  let ultimaSez = -1
  let ultimoProd = -1
  let ultimaCap = -1
  let ultimaCam = -1
  let ultimoComando = null
  let ultimaGx = -1
  let ultimoLink = -99
  const fatto = PING.map(() => false)
  const pnt = { x: 0.70, y: 0.50, tx: 0.70, ty: 0.50 }
  const ondeStato = onde.map(() => -99)
  const ondeDove = onde.map(() => ({ x: 0, y: 0 }))
  let indiceOnda = 0

  // (le posizioni fisse delle cose che si possono toccare: si misurano una volta)
  const centri = new Map()
  function pos(e) {
    let px = 0, py = 0, n = e
    while (n && n !== el) { px += n.offsetLeft; py += n.offsetTop; n = n.offsetParent }
    return { x: px, y: py }
  }
  function misura() {
    centri.clear()
    for (const e of hot) {
      const p = pos(e)
      const sez = e.closest('.gz-sez')?.dataset.i
      centri.set(e, { x: p.x, y: p.y, sez: sez == null ? -1 : +sez })
    }
  }

  // ── l’orologio e il meteo ──
  let ultimoOrologio = -1
  function aggiornaOra(t) {
    if (t - ultimoOrologio < 0.3) return
    ultimoOrologio = t
    let d
    try { d = ctx.ora() } catch { d = new Date() }
    if (!(d instanceof Date) || isNaN(d)) d = new Date()
    const s = `${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())}`
    if (s !== ultimaOra) { ultimaOra = s; testo(oraEl, s) }
    testo(dataEl, `${due(d.getDate())}.${due(d.getMonth() + 1)}.${d.getFullYear()}`)
  }
  function aggiornaMeteo() {
    const m = meteo
    if (m && m.gradi != null) testo(meteoEl, `METEO // ${Math.round(m.gradi)}° ${String(m.testo ?? '').toUpperCase()}`.trim())
    else testo(meteoEl, 'METEO // --')
  }

  // ── l’invio alle altre pagine: { x, px, py, t, f? } ──
  function pubblica(finale = false) {
    if (typeof ctx.manda !== 'function') return
    const t = tOra
    if (!finale && t - ultimoInvio < 0.085) return
    ultimoInvio = t
    manualeFino = t + 8
    try { ctx.manda({ x: +xv.toFixed(5), px: +pnt.tx.toFixed(3), py: +pnt.ty.toFixed(3), t: +t.toFixed(2), ...(finale ? { f: 1 } : {}) }) } catch {}
  }
  function inviaDopo() {
    clearTimeout(timerInvio)
    timerInvio = setTimeout(() => pubblica(true), 240)
  }
  function tocca(t) {
    manuale = true
    tOra = t
    manualeFino = t + 8
    if (!el.classList.contains('gz-manuale')) el.classList.add('gz-manuale')
    pubblica(false)
    inviaDopo()
  }
  function vai(a, t) {
    xv = clamp(a)
    tocca(t)
  }
  function riparti(t) {
    manuale = false
    el.classList.remove('gz-manuale')
    x = xv
    autoDa = manualeFino || t
    autoFase = xFase(x)
    tOra = t
  }

  // ── il puntatore: un mirino PZK, uguale in ogni pagina ──
  function disegnaPuntatore(dt, t) {
    let tx, ty
    if (manuale) { tx = pnt.tx; ty = pnt.ty }
    else { [tx, ty] = puntoAuto(x, t) }
    const k = 1 - Math.exp(-dt / (manuale ? 0.08 : 0.13))
    pnt.x += (tx - pnt.x) * k
    pnt.y += (ty - pnt.y) * k
    tr(puntatore, `translate3d(${(pnt.x * 1920).toFixed(1)}px, ${(pnt.y * 1080).toFixed(1)}px, 0)`)
    op(puntatore, acceso ? '1' : '0')
    testo(coord, `X ${String(Math.round(pnt.x * 1920)).padStart(4, '0')} / Y ${String(Math.round(pnt.y * 1080)).padStart(4, '0')}`)
  }

  function onda(t, px, py) {
    const i = indiceOnda++ % onde.length
    ondeStato[i] = t
    ondeDove[i] = { x: px, y: py }
    tr(onde[i], `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(.35)`)
    op(onde[i], '.9')
  }
  function disegnaOnde(t) {
    for (let i = 0; i < onde.length; i++) {
      const k = (t - ondeStato[i]) / 0.62
      if (k < 0 || k > 1) { op(onde[i], '0'); continue }
      tr(onde[i], `translate3d(${ondeDove[i].x.toFixed(1)}px, ${ondeDove[i].y.toFixed(1)}px, 0) scale(${(0.35 + k * 2.4).toFixed(3)})`)
      op(onde[i], (0.9 * (1 - k)).toFixed(3))
    }
  }

  // ── le scritte ──
  function costruisciFrase(i, t) {
    const testoFrase = FRASI[i][1]
    fraseEl.innerHTML = testoFrase.split(' ').map((w, j) => `<span class="gz-w${j === 0 ? ' gz-attivo' : ''}" data-w="${j}" data-on="${j === 0 ? '1' : '0'}">${w}</span>`).join('')
    parole = [...fraseEl.querySelectorAll('.gz-w')]
    fraseT = (primaFrase || manuale) ? t - 1 : t
    primaFrase = false
    fraseI = i
  }
  function disegnaScritte(xv2, t) {
    let i = 0
    while (i < FRASI.length - 1 && xv2 >= FRASI[i + 1][0]) i++
    if (i !== fraseI) costruisciFrase(i, t)
    const a = FRASI[i][0]
    const b = FRASI[i + 1]?.[0] ?? 1
    const p = clamp((xv2 - a) / (b - a))
    const n = parole.length
    const attivo = Math.min(n - 1, Math.floor(p * n))
    const ent = ss(0, 0.18, t - fraseT)
    for (let j = 0; j < n; j++) {
      const w = parole[j]
      const loc = p * n - j
      const pop = j === attivo ? 1 + 0.08 * Math.exp(-Math.max(0, loc) * 6) : 1
      const ty = (1 - ent) * 26 - (j === attivo ? 4 : 0)
      tr(w, `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${pop.toFixed(3)})`)
      op(w, ent.toFixed(2))
      const era = w.dataset.on === '1'
      if ((j === attivo) !== era) { w.dataset.on = j === attivo ? '1' : '0'; w.classList.toggle('gz-attivo', j === attivo) }
    }
    // il cursore a blocco lampeggia con l’orologio della scena
    op(cursore2, (Math.floor(t * 2.2) % 2) ? '0' : '1')
  }

  // ── il disegno di un fotogramma ──
  function disegna(dt, t) {
    // prima l’autopilota o il comando manuale
    if (!manuale) {
      faseTour = autoFase + (t - autoDa)
      faseTour = ((faseTour % T) + T) % T
      x = xAuto(faseTour)
    } else {
      x += (xv - x) * (1 - Math.exp(-dt / 0.09))
      if (Math.abs(xv - x) < 0.00002) x = xv
      if (t >= manualeFino) riparti(t)
      faseTour = null
    }
    tOra = t
    const sy = syDi(x)
    const det = detDi(x)
    const di = dentroDi(x)
    const sez = Math.round(sy)

    // il mondo che scorre
    tr(mondo, `translate3d(0, ${(-sy * 1080).toFixed(2)}px, 0)`)
    if (sez !== ultimaSez) {
      ultimaSez = sez
      el.dataset.sez = String(sez)
      for (let i = 0; i < nodi.length; i++) nodi[i].dataset.on = i === sez ? '1' : '0'
    }

    // l’entrata delle schermate: il testo sale, la foto si accende
    for (const e of entraEls) {
      const i = +e.dataset.entra
      const k = ss(i - 0.45, i - 0.08, sy)
      op(e, k.toFixed(3))
      if (e.tagName !== 'BUTTON') tr(e, `translate3d(0, ${((1 - k) * 24).toFixed(1)}px, 0)`)
    }

    curaFoto(sy)

    // la barra del giro
    tr(filo, `scaleX(${x.toFixed(4)})`)

    // ── 00 · uplink ──
    const ph = clamp(x / 0.10)
    tr(heroImg, `translate3d(${((pnt.x - 0.5) * -20).toFixed(1)}px, ${(-8 * ph + (pnt.y - 0.5) * -12).toFixed(1)}px, 0) scale(${(1.03 + ph * 0.05 + Math.sin(t * 0.11) * 0.004).toFixed(4)})`)
    tr(heroInset, `translate3d(${((pnt.x - 0.5) * 16).toFixed(1)}px, ${(-4 + Math.sin(t * 0.6) * 3 - (pnt.y - 0.5) * 10).toFixed(1)}px, 0)`)
    tr(heroInsetImg, `translate3d(${((pnt.x - 0.5) * -12).toFixed(1)}px, ${((pnt.y - 0.5) * -10).toFixed(1)}px, 0) scale(${(1.06 + Math.sin(t * 0.18) * 0.008).toFixed(4)})`)
    const g = Math.max(0, Math.sin(t * 2.7) * Math.sin(t * 0.63) - 0.84) * 42
    if (g !== ultimaGx) { ultimaGx = g; el.style.setProperty('--gx', `${g.toFixed(1)}px`) }
    metti(bootBarra, 'transform', `scaleX(${clamp(x / 0.045).toFixed(4)})`)
    testo(tcEl, String(Math.floor(t) % 10))

    // ── 01 · origine ──
    const ps = clamp((x - 0.15) / 0.10)
    tr(anno, `translate3d(${(ps * -36 + (pnt.x - 0.5) * -8).toFixed(1)}px, ${((pnt.y - 0.5) * -6).toFixed(1)}px, 0)`)
    tr(storiaImg, `translate3d(${((pnt.x - 0.5) * -18).toFixed(1)}px, ${(-10 * ps + (pnt.y - 0.5) * -10).toFixed(1)}px, 0) scale(${(1.04 + ps * 0.03).toFixed(4)})`)
    const numK = ss(0, 0.12, ps)
    for (const b of numeri) {
      const n = +b.dataset.conta
      testo(b, n < 10 ? due(Math.round(n * numK)) : String(Math.round(n * numK)))
    }

    // ── 02 · produzioni ──
    const pp = clamp((x - 0.345) / (0.48 - 0.345))
    const attivo = Math.min(5, Math.floor(pp * 6.0001))
    if (attivo !== ultimoProd) {
      ultimoProd = attivo
      for (let i = 0; i < righe.length; i++) righe[i].dataset.attivo = i === attivo ? '1' : '0'
      for (let i = 0; i < fotoProd.length; i++) fotoProd[i].classList.toggle('gz-vis', i === attivo)
      const p = PRODOTTI[attivo]
      testo(prodNome, p.nome.toUpperCase())
      testo(prodSotto, p.sotto)
      testo(prodConta, `${due(attivo + 1)} / 06`)
    }
    for (let i = 0; i < fotoProd.length; i++) {
      tr(fotoProd[i].firstElementChild, `translate3d(${((pnt.x - 0.5) * -12 + i * 0.4).toFixed(1)}px, ${((pnt.y - 0.5) * -10).toFixed(1)}px, 0) scale(${(1.04 + pp * 0.05).toFixed(4)})`)
    }
    for (let i = 0; i < righeBarra.length; i++) {
      const frac = i === attivo ? (pp * 6) % 1 : 0
      tr(righeBarra[i], `scaleX(${clamp(frac).toFixed(4)})`)
    }
    tr(prodVista, `translate3d(0, ${(Math.sin(t * 0.55) * 3).toFixed(1)}px, 0)`)

    // ── 03 · raccolto ──
    const pr = clamp((x - 0.48) / 0.135)
    const cap = Math.min(3, Math.floor(pr * 4.0001))
    if (cap !== ultimaCap) {
      ultimaCap = cap
      for (let i = 0; i < caps.length; i++) caps[i].classList.toggle('gz-vis', i === cap)
      for (let i = 0; i < logRighe.length; i++) logRighe[i].dataset.attivo = i === cap ? '1' : '0'
      testo(logConta, `${due(cap + 1)} / 04`)
      testo($('.gz-s3-target b'), `CAMPO NORD / ${cap === 3 ? 'TRAMONTO' : 'TRATTORE'}`)
    }
    for (const c of caps) {
      const im = c.firstElementChild
      tr(im, `translate3d(${((pnt.x - 0.5) * -22).toFixed(1)}px, ${(-pr * 20 + (pnt.y - 0.5) * -8).toFixed(1)}px, 0) scale(${(1.06 + pr * 0.05).toFixed(4)})`)
    }
    tr(logBarra, `scaleX(${pr.toFixed(4)})`)
    const sparisce = ss(0.02, 0.45, det)
    const visRac = (1 - sparisce) * ss(2.55, 2.92, sy)
    op(racTesto, visRac.toFixed(3))
    op(racLog, visRac.toFixed(3))
    op(racTarget, visRac.toFixed(3))
    op(racEtichetta, visRac.toFixed(3))

    // ── 04 · cascina ──
    const pc = clamp((x - 0.675) / (0.835 - 0.675))
    const cam = Math.min(3, Math.floor(pc * 4.0001))
    if (cam !== ultimaCam) {
      ultimaCam = cam
      for (let i = 0; i < cams.length; i++) cams[i].dataset.attiva = i === cam ? '1' : '0'
      testo(camNome, `${CAM[cam].n} // ${CAM[cam].nome}`)
    }
    for (let i = 0; i < cams.length; i++) {
      const c = cams[i]
      const dx = (i % 2 ? 1 : -1) * ((pnt.x - 0.5) * 10)
      const dy = (i > 1 ? 1 : -1) * ((pnt.y - 0.5) * 8)
      tr(c, `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${i === cam ? 1.015 : 1})`)
    }
    metti(gauge, 'transform', `scaleX(${(0.6 * ss(0.675, 0.74, x)).toFixed(4)})`)

    // ── 05 · fine ──
    const pf = clamp((x - 0.87) / 0.13)
    tr(finaleImg, `translate3d(0, ${(-pf * 14).toFixed(1)}px, 0) scale(${(1.03 + pf * 0.05).toFixed(4)})`)
    tr(finaleTesto, `translate3d(0, ${((1 - pf) * 10).toFixed(1)}px, 0)`)
    tr(finaleSnail, `translate3d(0, ${(Math.sin(t * 0.9) * 5).toFixed(1)}px, 0) rotate(${(-6 + Math.sin(t * 0.7) * 2).toFixed(1)}deg)`)
    op(cursore5, (Math.floor(t * 2.2) % 2) ? '0' : '1')

    // ── la scheda del raccolto che si apre ──
    const dent = det > 0.001
    el.classList.toggle('gz-dentro-aperto', dent)
    op(dentro, dent ? '1' : '0')
    metti(dentro, 'visibility', dent ? 'visible' : 'hidden')
    const k = ss(0, 1, det)
    const scala = (CARD.w / 1920) + (1 - CARD.w / 1920) * k
    const tx = CARD.x * (1 - k)
    const ty = CARD.y * (1 - k)
    tr(dentro, `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scala.toFixed(4)})`)
    op(velo, dent ? (0.74 * k).toFixed(2) : '0')
    op(scritte, dent ? '0' : '1')

    // dentro: il nastro dei quattro capitoli
    const N = SLIDES.length
    const u = di * (N - 1)
    const i0 = Math.min(N - 2, Math.floor(u))
    const f0 = u - i0
    const pan = i0 + ss(0.16, 0.84, f0)
    tr(nastro, `translate3d(${(-pan * 1920).toFixed(1)}px, 0, 0)`)
    const idx = Math.round(pan)
    if (dent && idx !== ultimaDentro) {
      ultimaDentro = idx
      testo(contaDentro, `${due(idx + 1)} / 04`)
    }
    tr(barraDentro, `scaleX(${(pan / (N - 1)).toFixed(4)})`)
    curaDentro(dent, idx)

    // ── le scritte, il dito, le onde ──
    disegnaScritte(x, t)
    disegnaPuntatore(dt, t)

    for (let i = 0; i < PING.length; i++) {
      const c = PING[i]
      if (primaVolta) fatto[i] = x > c
      else if (!fatto[i] && x >= c && x < c + 0.02) { fatto[i] = true; onda(t, pnt.x * 1920, pnt.y * 1080) }
      else if (fatto[i] && x < c - 0.003) fatto[i] = false
    }
    primaVolta = false
    disegnaOnde(t)

    // ── il taglio di segnale tra una schermata e l’altra ──
    const dist = Math.abs(sy - Math.round(sy))
    const kTaglio = clamp(1 - Math.abs(dist - 0.5) / 0.11)
    op(taglio, (kTaglio * 0.72).toFixed(3))
    metti(taglio, 'visibility', kTaglio > 0.01 ? 'visible' : 'hidden')

    // ── la barra di scansione e il sipario del giro ──
    tr(scan, `translate3d(0, ${(((t * 18) % 1200) - 140).toFixed(1)}px, 0)`)
    let kSip = 0
    if (!manuale && faseTour != null) {
      if (faseTour > T - 1.0) kSip = ss(0, 1, (faseTour - (T - 1.0)) / 1.0)
      else if (faseTour < 0.55) kSip = 1 - ss(0, 0.55, faseTour)
    }
    tr(sipario, `scaleY(${kSip.toFixed(4)})`)
    op(puntatore, kSip > 0.02 ? '0' : (acceso ? '1' : '0'))

    // ── i numeri piccoli del HUD ──
    aggiornaOra(t)
    if (t - ultimoLink > 0.35) {
      ultimoLink = t
      testo(linkEl, `${(98.4 + Math.sin(t * 0.7) * 0.7).toFixed(1)}% // LINK STABLE`)
    }

    // ── la pioggia di dati, a 12 fps ──
    disegnaPioggia(t)

    // ── il puntatore sopra le cose che si possono toccare ──
    aggiornaSopra(sy)
  }

  // ── la pioggia di dati: deterministica, senza Math.random ──
  const GOCCE = Array.from({ length: 44 }, (_, i) => ({
    x: 4 + i * 10.8,
    y: caso(i * 3.1) * 300,
    v: 10 + caso(i * 5.7) * 26,
    len: 3 + Math.floor(caso(i * 7.3) * 6),
  }))
  let ultimaPioggia = -99
  function disegnaPioggia(t) {
    if (t - ultimaPioggia < 0.08) return
    ultimaPioggia = t
    const leggero = document.documentElement.classList.contains('niente-gpu') || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (leggero) {
      if (tela.dataset.spenta === '1') return
      tela.dataset.spenta = '1'
      pctx.clearRect(0, 0, 480, 270)
      return
    }
    tela.dataset.spenta = '0'
    pctx.clearRect(0, 0, 480, 270)
    pctx.font = '5px "gg mono", monospace'
    pctx.textBaseline = 'top'
    const passo = Math.floor(t * 2.6)
    for (let i = 0; i < GOCCE.length; i++) {
      const g = GOCCE[i]
      const y0 = ((g.y + t * g.v) % 300) - 30
      for (let j = 0; j < g.len; j++) {
        const y = y0 - j * 7
        if (y < -8 || y > 272) continue
        const n = passo + i * 13 + j * 7
        const acceso = caso(n) > 0.84
        pctx.fillStyle = acceso ? 'rgba(204,255,0,.85)' : 'rgba(5,217,232,.38)'
        const token = caso(n + 4) > 0.5 ? (caso(n + 9) > 0.5 ? '1' : '0') : (caso(n + 15) > 0.5 ? '1' : '0')
        pctx.fillText(token, g.x, y)
      }
    }
    pctx.fillStyle = 'rgba(204,255,0,.16)'
    pctx.fillRect(0, 0, 480, 1)
    pctx.fillRect(0, 268, 480, 1)
  }

  // ── quello che arriva dalle altre pagine ──
  function comando(v) {
    if (!v || typeof v !== 'object' || !Number.isFinite(+v.x)) return
    ultimoComando = v
    const t = tOra || ctx.tempo()
    const tf = Number.isFinite(+v.t) ? +v.t : t
    const dtCom = t - tf
    xv = clamp(+v.x)
    if (Number.isFinite(+v.px)) pnt.tx = clamp(+v.px)
    if (Number.isFinite(+v.py)) pnt.ty = clamp(+v.py)
    if (dtCom >= 8 || dtCom < -1) {
      manuale = false
      el.classList.remove('gz-manuale')
      manualeFino = 0
      if (dtCom >= 8) {
        autoDa = tf + 8
        autoFase = xFase(xv)
        x = xAuto(autoFase + (t - autoDa))
      } else {
        autoDa = t
        autoFase = xFase(xv)
        x = xv
      }
    } else {
      manuale = true
      manualeFino = tf + 8
      el.classList.add('gz-manuale')
      if (primaVolta) { x = xv; pnt.x = pnt.tx; pnt.y = pnt.ty }
    }
  }

  // ── il giro, chiamato da fuori (≤60 volte al secondo) ──
  function giro(dt) {
    if (!acceso) return
    const t = ctx.tempo()
    if (!Number.isFinite(t)) return
    tOra = t
    if (manuale && t >= manualeFino) riparti(t)
    disegna(Math.min(0.1, dt || 1 / 60), t)
  }

  function mostra(su) {
    if (su) {
      acceso = true
      el.classList.remove('gz-manuale', 'gz-dentro-aperto')
      manuale = false
      manualeFino = 0
      x = xv = 0
      autoDa = 0
      autoFase = 0
      pnt.x = pnt.tx = 0.70
      pnt.y = pnt.ty = 0.50
      primaVolta = true
      sezFoto = -1
      centroDentro = -1
      fraseI = -1
      fraseT = -99
      primaFrase = true
      ultimaDentro = -1
      ultimaSez = -1
      ultimoProd = -1
      ultimaCap = -1
      ultimaCam = -1
      ultimoOrologio = -1
      ultimaPioggia = -99
      ultimoLink = -99
      for (let i = 0; i < fatto.length; i++) fatto[i] = false
      for (const im of $$('img[data-foto]')) scarica(im)
      misura()
      aggiornaMeteo()
      const t = ctx.tempo()
      tOra = Number.isFinite(t) ? t : 0
      if (ultimoComando) comando(ultimoComando)
      if (!manuale) {
        const x0 = xAuto(tOra)
        const [tx0, ty0] = puntoAuto(x0, tOra)
        pnt.x = pnt.tx = tx0
        pnt.y = pnt.ty = ty0
      }
      disegna(1 / 60, tOra)
      // (i caratteri possono arrivare dopo il primo disegno: le misure si rifanno quando ci sono)
      try { document.fonts?.ready?.then(() => { if (acceso) misura() }) } catch {}
    } else {
      acceso = false
      clearTimeout(timerInvio)
      op(puntatore, '0')
      op(dentro, '0')
      metti(dentro, 'visibility', 'hidden')
      for (const im of $$('img[data-foto]')) scarica(im)
      sezFoto = -1
      centroDentro = -1
    }
  }

  function aggiorna(s) {
    meteo = s?.meteo ?? null
    aggiornaMeteo()
  }

  // ── le porte della scena: mouse, rotella, tasti, clic ──
  let trascino = null
  let pntInizio = null
  function evento(e) {
    const r = el.getBoundingClientRect()
    if (!r.width) return
    pnt.tx = clamp((e.clientX - r.left) / r.width)
    pnt.ty = clamp((e.clientY - r.top) / r.height)
  }
  el.addEventListener('pointermove', (e) => {
    evento(e)
    if (!acceso) return
    if (trascino) {
      const dy = trascino.y0 - e.clientY
      xv = clamp(trascino.x0 + dy * 0.00017)
      if (Math.abs(dy) > 5) trascino.mosso = true
      tocca(ctx.tempo())
      return
    }
    if (!manuale) {
      if (!pntInizio) pntInizio = { x: e.clientX, y: e.clientY }
      if (Math.hypot(e.clientX - pntInizio.x, e.clientY - pntInizio.y) < 3) return
      xv = x
    }
    tocca(ctx.tempo())
  }, { passive: true })
  el.addEventListener('pointerleave', () => { if (!trascino) pntInizio = null }, { passive: true })
  el.addEventListener('pointerdown', (e) => {
    if (!acceso) return
    evento(e)
    const vaiA = e.target.closest?.('[data-vai]')
    if (vaiA) return
    try { el.setPointerCapture(e.pointerId) } catch {}
    trascino = { y0: e.clientY, x0: xv, mosso: false }
    tocca(ctx.tempo())
  }, { passive: true })
  el.addEventListener('pointerup', (e) => {
    if (!acceso) return
    evento(e)
    const era = trascino
    trascino = null
    const vaiA = e.target.closest?.('[data-vai]')
    if (vaiA && !era?.mosso) {
      const t = ctx.tempo()
      if (vaiA.classList.contains('gz-dentro-chiudi')) {
        vai(+vaiA.dataset.vai, t)
        onda(t, pnt.tx * 1920, pnt.ty * 1080)
        inviaDopo()
        return
      }
      vai(+vaiA.dataset.vai, t)
      onda(t, pnt.tx * 1920, pnt.ty * 1080)
      inviaDopo()
      return
    }
    if (detDi(x) > 0.02 && !era?.mosso) {
      // (dentro la scheda il clic non chiude: si esce dal tasto [ ESCI ] o con Enter)
      return
    }
    if (era?.mosso) inviaDopo()
  }, { passive: true })
  el.addEventListener('pointercancel', () => { trascino = null })
  el.addEventListener('wheel', (e) => {
    if (!acceso) return
    e.preventDefault()
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 1080 : 1)
    xv = clamp(xv + dy * 0.00019)
    tocca(ctx.tempo())
    inviaDopo()
  }, { passive: false })
  function tasto(e) {
    if (!acceso || e.ctrlKey || e.metaKey || e.altKey) return
    const a = document.activeElement
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return
    const t = ctx.tempo()
    let d = 0
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') d = 0.035
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') d = -0.035
    else if (e.key === 'ArrowRight') d = 0.02
    else if (e.key === 'ArrowLeft') d = -0.02
    else if (e.key === 'Home') { e.preventDefault(); vai(0, t); inviaDopo(); return }
    else if (e.key === 'End') { e.preventDefault(); vai(0.985, t); inviaDopo(); return }
    else if (e.key === 'Enter' && detDi(x) > 0.02) { e.preventDefault(); vai(0.61, t); inviaDopo(); return }
    if (!d) return
    e.preventDefault()
    xv = clamp(xv + d)
    tocca(t)
    inviaDopo()
  }
  window.addEventListener('keydown', tasto)

  // ── il puntatore sopra le cose che si possono toccare ──
  let ultimoSopra = false
  function aggiornaSopra(sy) {
    let sopra = false
    for (const [e, c] of centri) {
      const dy = (c.y - sy * 1080) - pnt.y * 1080
      const dx = c.x - pnt.x * 1920
      const vicino = Math.hypot(dx, dy) < 70
      if (e.dataset.sopra !== (vicino ? '1' : '0')) e.dataset.sopra = vicino ? '1' : '0'
      if (vicino) sopra = true
    }
    if (sopra !== ultimoSopra) {
      ultimoSopra = sopra
      puntatore.dataset.sopra = sopra ? '1' : '0'
    }
  }

  // (le misure definitive: prima che il primo giro disegni)
  misura()
  const t0 = ctx.tempo()
  tOra = Number.isFinite(t0) ? t0 : 0
  aggiornaOra(tOra)
  aggiornaMeteo()

  return { el, mostra, giro, aggiorna, comando }
}

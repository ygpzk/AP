import { catture } from './catture.js'

export const categories = [
  { key: 'tecnico', label: 'Tecnico' },
  { key: 'web', label: 'Web' },
  { key: 'grafica', label: 'Grafica' },
  { key: '3d', label: '3D' },
  { key: 'cad', label: 'CAD' },
]

export const areas = {
  tecnico: { label: 'Progetti tecnici', short: 'Tecnico', href: '/portfolio/tecnico/' },
  web: { label: 'Progetti web', short: 'Web', href: '/portfolio/web/' },
}



const shot = (file, width, height, alt, caption) => {
  const c = catture[file]
  return { src: `/media/web/${file}${c ? `?v=${c.v}` : ''}`, width: c?.w ?? width, height: c?.h ?? height, alt, caption }
}
const strisce = (prefisso, alt) =>
  Object.keys(catture)
    .filter((f) => f.startsWith(`${prefisso}-`) && /-\d+\.webp$/.test(f))
    .sort()
    .map((f, i) => shot(f, 0, 0, i ? '' : alt))

export const showSheets = true

const sheet = (slug, n, { title, alt, note, w = 1200, h, scale = null, unit = null, paper = 'A3', from = 'DWG', full = null, pdf, dwg = null, box = null, darken = false }) => ({
  id: `${slug}-${n}`,
  n,
  title,
  alt,
  note,
  scale,
  unit,
  paper,
  from,
  dwg: dwg ? `/media/tavole/${slug}/${dwg}` : null,
  box,
  darken,
  src: dwg ? `/media/tavole/${slug}/${dwg}` : full || `/media/tavole/${slug}/${n}.svg`,
  thumb: `/media/tavole/${slug}/${n}.webp`,
  mini: `/media/tavole/${slug}/${n}-mini.webp`,
  pdf: pdf === undefined ? `/media/tavole/${slug}/${n}.pdf` : pdf,
  width: w,
  height: box ? Math.round((w * (box[3] - box[1])) / (box[2] - box[0])) : h,
})

const drawnCover = (slug, alt) => ({ src: `/media/progetti/${slug}/copertina.webp`, width: 1920, height: 1280, alt })

const drawnView = (slug, n, alt, caption) => ({
  src: `/media/progetti/${slug}/vista-${n}.webp`,
  full: `/media/progetti/${slug}/vista-${n}-grande.webp`,
  width: 1600,
  height: 900,
  alt,
  caption,
  ai: true,
})

const TETTOIE = 'tettoie-legno-lamellare'

const STRADA = 'progetto-stradale'
const stradaDwg = (box) => ({ dwg: 'progetto-stradale.dwg', box, darken: true, unit: 'm' })
const stradaSheets = [
  sheet(STRADA, '01', {
    title: 'Studio del tracciato',
    ...stradaDwg([2270, 380, 4130, 1650]),
    alt: 'Quattro planimetrie sulla stessa carta a curve di livello: due tracciolini con i cerchi del compasso e due poligonali d’asse tra partenza e arrivo',
    note: 'Due tracciolini a pendenza costante del 5,3% da un estremo all’altro, con il compasso aperto a 37,74 m tra una curva di livello e l’altra, e le due poligonali d’asse che ne ricavo: una a quattro vertici di 968 m e una a due vertici di 892 m.',
  }),
  sheet(STRADA, '02', {
    title: 'Costruzione dei raccordi',
    ...stradaDwg([4570, 380, 5430, 1000]),
    alt: 'Poligonale d’asse a quattro vertici con i cerchi di raggio 80 m costruiti sui vertici',
    note: 'Il tracciato definitivo segue il secondo tracciolino: cinque rettifili, quattro vertici e su ogni vertice il cerchio di raggio 80 m che raccorda i due lati.',
  }),
  sheet(STRADA, '03', {
    title: 'Curve circolari',
    ...stradaDwg([5582, 380, 6442, 1000]),
    alt: 'Asse stradale con i quattro raccordi circolari di raggio 80 m e le lunghezze di rettifili e archi',
    note: 'Quattro curve di raggio 80 m con deviazioni di 67,1°, 67,6°, 67,0° e 10,3°: 296 m di archi sui 934 m dell’asse, con rettifili e archi quotati uno per uno.',
  }),
  sheet(STRADA, '04', {
    title: 'Picchettamento',
    ...stradaDwg([6582, 378, 7442, 998]),
    alt: 'Asse stradale con i 28 picchetti numerati e le tracce delle sezioni trasversali',
    note: '28 picchetti numerati dalla partenza all’arrivo, dove l’asse incrocia le curve di livello e nei punti notevoli del tracciato, con le tracce delle sezioni trasversali.',
  }),
  sheet(STRADA, '05', {
    title: 'Planimetria di progetto',
    ...stradaDwg([7582, 380, 8442, 1000]),
    alt: 'Planimetria della strada di progetto larga 10 metri, con le tracce delle sezioni e il corso d’acqua nel fondovalle',
    note: 'La strada finita sulla carta: piattaforma di 10 m, le tracce delle 28 sezioni e il corso d’acqua attraversato nel fondovalle.',
  }),
  sheet(STRADA, '06', {
    title: 'Profilo longitudinale',
    h: 848,
    from: 'PDF',
    alt: 'Profilo longitudinale con la linea del terreno, le tre livellette di progetto e la tabella di picchetti, distanze e quote',
    note: 'Terreno e progetto lungo i 934 m dell’asse, con le altezze esagerate dieci volte: tre livellette (−6,52%, 0%, +4,45%), quote del terreno e di progetto, distanze parziali e progressive dei 28 picchetti.',
  }),
  sheet(STRADA, '07', {
    title: 'Sezioni trasversali',
    h: 848,
    from: 'PDF',
    alt: 'Tavola con le 28 sezioni trasversali, lo sterro campito in rosso e il riporto in giallo',
    note: 'Le 28 sezioni, una per picchetto: piattaforma di 10 m, cunetta di 0,90 × 0,30 m dal lato in scavo, scarpate con pendenza 2 su 3. In rosso lo sterro, in giallo il riporto.',
  }),
  sheet(STRADA, '08', {
    title: 'Calcolo dei volumi',
    h: 848,
    from: 'Excel',
    alt: 'Tabella di calcolo dei volumi di sterro e riporto per i 27 tronchi, con i totali e la legenda dei colori',
    note: 'Il foglio Excel: aree di sterro e riporto delle sezioni, volume di ogni tronco con il metodo delle sezioni ragguagliate, totali e saldo.',
  }),
]

const CANTIERE = 'layout-cantiere'
const cantiereSheets = [
  sheet(CANTIERE, '01', {
    title: 'Inquadramento',
    h: 1697,
    from: 'PDF',
    alt: 'Planimetria del lotto con l’area di cantiere recintata, gli accessi dalla strada, la legenda dei simboli e la tabella delle dotazioni',
    note: 'Il lotto intero con l’area di cantiere, gli accessi dalla strada, la legenda dei simboli e la dotazione del cantiere. Il nome della strada è stato tolto.',
  }),
  sheet(CANTIERE, '02', {
    title: 'Layout di cantiere',
    h: 1697,
    from: 'PDF',
    alt: 'Layout di cantiere con l’edificio, il raggio d’azione dell’autogru, depositi, baracche, parcheggio e percorso dei mezzi',
    note: 'L’area recintata in dettaglio: il raggio d’azione dell’autogru, le baracche, i depositi, le postazioni fisse, i servizi e il percorso dei mezzi.',
  }),
  sheet(CANTIERE, '03', {
    title: 'Pianta piano terra',
    h: 848,
    from: 'PDF',
    alt: 'Pianta del piano terra con magazzino, portico, uffici e servizi, cucina, lavanderia e ingresso',
    note: 'L’edificio da costruire: il magazzino al centro con il portico, a sinistra ingresso, cucina e lavanderia, a destra uffici, servizi e WC.',
  }),
  sheet(CANTIERE, '04', {
    title: 'Pianta piano primo',
    h: 848,
    from: 'PDF',
    alt: 'Pianta del piano primo con due camere, bagno, disimpegno e magazzino',
    note: 'Al piano primo due camere, un bagno e il disimpegno sull’ala di sinistra, e il magazzino sopra quello del piano terra.',
  }),
]

const BAR = 'bar-caffetteria-esame-di-stato'
const barBox = (n) => [2296.2 + 50 * (n - 1), 2014.13, 2338.22 + 50 * (n - 1), 2043.85]
const barSheet = (n, o) => sheet(BAR, n, { scale: '1:100', dwg: 'bar-caffetteria.dwg', box: barBox(Number(n)), ...o })
const barSheets = [
  barSheet('01', {
    title: 'Planimetria generale',
    scale: '1:500',
    alt: 'Planimetria generale a colori del parco con il bar-caffetteria, l’orto, i percorsi e le alberature',
    note: 'Il parco intorno al bar: percorsi pedonali dal disegno organico, prati e alberature, l’orto didattico e le strutture leggere, con il commento al progetto del verde.',
  }),
  barSheet('02', {
    title: 'Prospetti',
    alt: 'Prospetti nord, est, ovest e sud del bar con le quote di livello e i gazebo',
    note: 'I quattro prospetti con le quote di livello da 0,00 a 3,50 m, le travi lignee a vista in copertura e i gazebo in legno accanto all’edificio.',
  }),
  barSheet('03', {
    title: 'Pianta delle coperture',
    alt: 'Pianta delle coperture quotata, 13,90 per 14,40 metri',
    note: 'La copertura del blocco principale, 13,90 × 14,40 m, con le travi lignee sul bordo e le coperture delle tre strutture esterne.',
  }),
  barSheet('04', {
    title: 'Pianta e prospetti ribaltati',
    alt: 'Pianta del bar con i quattro prospetti ribaltati sui lati',
    note: 'La pianta con i quattro prospetti ribaltati sui lati, per leggere insieme la distribuzione interna e le aperture.',
  }),
  barSheet('05', {
    title: 'Pianta arredata',
    alt: 'Pianta arredata con il bancone, i tavoli, la cucina, i servizi igienici e i gazebo',
    note: 'La sala bar con il bancone e i tavoli, la cucina, il laboratorio, i due blocchi di servizi e le tre strutture esterne arredate.',
  }),
  barSheet('06', {
    title: 'Pianta quotata',
    alt: 'Pianta quotata del bar con le misure interne ed esterne',
    note: 'Le quote di pianta: ingombri esterni, spessori dei muri, aperture e dimensioni delle strutture esterne, 4,20 × 2,70 m.',
  }),
  barSheet('07', {
    title: 'Quadro funzionale e superfici',
    alt: 'Pianta con le schede dei locali, il quadro delle superfici e le verifiche dei rapporti aeroilluminanti',
    note: 'Destinazioni d’uso, superfici e verifica del rapporto aeroilluminante di 1/8, locale per locale: la sala bar ha 24,26 m² di aperture contro i 13,4 richiesti.',
  }),
  barSheet('08', {
    title: 'Sezione A-A',
    alt: 'Pianta con la traccia della sezione e la sezione A-A del bar',
    note: 'La traccia in pianta e la sezione A-A, con la nota sui vuoti chiusi ricavati nella copertura.',
  }),
]

export const projects = [
  {
    slug: TETTOIE,
    code: 'AP-24-001',
    title: 'Tettoie in legno lamellare',
    subtitle: 'Tre anni in un ufficio tecnico che costruisce in legno',
    area: 'tecnico',
    categories: ['tecnico', '3d', 'cad'],
    types: ['Modellazione 3D', 'CAD', 'Strutture in legno'],
    client: 'Caem Group S.p.A. — percorso PCTO',
    sector: 'Industria del legno',
    year: 2026,
    period: '2023 — 2026',
    services: ['Modellazione 3D', 'Supporto ai preventivi', 'Archiviazione tecnica'],
    technologies: ['AutoCAD 3D', 'cadwork', 'Excel'],
    summary: 'I miei tre PCTO nel reparto legno di Caem Group: ho modellato tettoie in lamellare e X-LAM, seguito i preventivi e rimesso in ordine l’archivio tecnico.',
    description:
      'Il primo posto dove ho visto un progetto diventare un pezzo di legno. In tre anni di PCTO ho affiancato i tecnici del reparto legno: magazzino, modelli 3D, preventivi e distinte di taglio.',
    goal: 'Imparare come funziona un ufficio tecnico, dal disegno al preventivo alla documentazione, e intanto rendermi utile modellando le strutture più semplici da solo.',
    problem:
      'Una tettoia sembra banale finché non bisogna far tornare pendenza, interassi, sezioni commerciali e nodi. Ogni incongruenza del modello si paga in officina, dove il legno viene tagliato una volta sola.',
    strategy:
      'Modellavo per solidi, con le sezioni vere del lamellare. Partivo sempre dai fili fissi del cliente e controllavo il modello sulle viste quotate prima di passarlo ai tecnici, che lo importavano in cadwork.',
    development: [
      { title: 'Prima sessione', text: 'Prime settimane: affiancamento, modellazioni in AutoCAD e visite al magazzino per capire travi, travetti e lavorazioni.' },
      { title: 'Seconda sessione', text: 'Più autonomia nel disegno 3D delle tettoie e supporto quotidiano all’ufficio tecnico.' },
      { title: 'Terza sessione', text: 'Il giro completo: modello 3D, preventivi seguiti in diretta con il cliente, archiviazione della documentazione.' },
    ],
    result: 'Qui ho imparato a tenere in ordine un lavoro: modelli puliti, nomi di file che si capiscono, documenti che si ritrovano. Vale ancora adesso, anche quando il progetto è un sito.',
    metrics: [
      { value: '3', label: 'Sessioni di tirocinio' },
      { value: '72 — 80 h', label: 'Per sessione' },
      { value: 'GL24h', label: 'Lamellare e X-LAM' },
    ],
    cover: drawnCover(TETTOIE, 'Illustrazione in assonometria: una tettoia in legno lamellare a falda unica addossata a una casa, con i pilastri, le travi e i travetti color miele e la copertura in lamiera minio posata solo in parte, sopra un’auto e un tavolo da giardino'),
    images: [
      drawnView(TETTOIE, '01', 'Illustrazione in esploso assonometrico di una tettoia in legno lamellare: plinti, pilastri, travi principali, travetti, tavolato e lamiera sollevati uno sopra l’altro, con le piastre e le staffe d’acciaio in minio', 'La tettoia in esploso'),
      drawnView(TETTOIE, '02', 'Illustrazione dell’interno del magazzino di un’azienda del legno: cataste di travi lamellari e pannelli X-LAM, una macchina a controllo numerico sul fondo, un tirocinante e un tecnico che misurano la testa di una trave, un carrello elevatore minio', 'In magazzino, tra travi e pannelli'),
      drawnView(TETTOIE, '03', 'Illustrazione di una tettoia in legno lamellare addossata a una casa, vista dal giardino: pilastri e travetti color miele, il bordo della copertura in minio, sotto un’auto e un tavolo con le sedie', 'La tettoia finita'),
    ],
    featured: false,
  },
  {
    slug: STRADA,
    code: 'AP-26-T01',
    title: 'Una strada tra due punti',
    subtitle: 'Dal tracciolino ai metri cubi di scavo',
    area: 'tecnico',
    categories: ['tecnico', 'cad'],
    types: ['Progetto stradale', 'Topografia', 'Planimetrie', 'Profili', 'Sezioni', 'Computo'],
    client: 'Esercitazione di topografia — classe 5ª BT',
    sector: 'Infrastrutture stradali',
    year: 2026,
    services: ['Tracciolini a pendenza costante', 'Poligonale d’asse e curve circolari', 'Picchettamento', 'Profilo longitudinale e livellette', 'Sezioni trasversali', 'Calcolo dei movimenti di terra'],
    technologies: ['AutoCAD LT', 'Excel'],
    summary: 'Una strada di 934 m tra due punti di una carta a curve di livello: due tracciolini al 5,3%, quattro curve da 80 m, 28 picchetti, profilo, sezioni e 23.447 m³ di scavo.',
    description:
      'Un progetto stradale completo: collegare la partenza a quota 300 con l’arrivo a quota 286, su una carta con curve di livello ogni 2 metri e un corso d’acqua nel fondovalle. Dal primo tracciato al conto della terra da muovere.',
    goal: 'Tracciare una strada che scenda nel fondovalle e risalga dall’altra parte con pendenze regolari, e arrivare a sapere quanta terra scavare e quanta riportare.',
    problem:
      'Tra partenza e arrivo ci sono 31 metri da scendere e 17 da risalire, con il fondovalle a 269 e il corso d’acqua da attraversare. La linea più breve non si può fare: la strada deve seguire il terreno, e ogni scelta in pianta cambia profilo, sezioni e volumi.',
    strategy:
      'Ho seguito il metodo in ordine. Prima i tracciolini, spezzate a pendenza costante del 5,3% con il compasso aperto a 37,74 m tra una curva di livello e l’altra. Poi le poligonali d’asse, le curve, i picchetti, e alla fine profilo, sezioni e volumi. Ho confrontato due ipotesi e ho sviluppato la seconda.',
    development: [
      { title: 'Tracciato', text: 'Due tracciolini da un estremo all’altro e due poligonali d’asse, una a quattro vertici di 968 m e una a due vertici di 892 m. Quella definitiva segue il secondo tracciolino con quattro vertici.' },
      { title: 'Curve', text: 'Quattro curve circolari di raggio 80 m, con deviazioni di 67,1°, 67,6°, 67,0° e 10,3°: 296 m di archi sui 934 m dell’asse, picchettato in 28 punti dalla partenza all’arrivo.' },
      { title: 'Profilo', text: 'Altezze esagerate dieci volte e tre livellette: −6,52% per 475,75 m fino al fondovalle, un tratto in piano di 76,16 m e +4,45% per 382,06 m fino a B. Lo scavo più profondo, 5,22 m, è al picchetto 26.' },
      { title: 'Volumi', text: '28 sezioni con piattaforma di 10 m, aree di sterro e riporto misurate in AutoCAD e un foglio Excel che calcola i volumi con le sezioni ragguagliate: 23.447 m³ di scavo e 569 m³ di riporto.' },
    ],
    result: 'Otto tavole e un foglio di calcolo che si tengono insieme: la strada scende e risale per 934 m, e il bilancio delle terre chiude con 22.878 m³ di scavo in più, da portare via.',
    metrics: [
      { value: '934 m', label: 'Lunghezza dell’asse' },
      { value: '28', label: 'Picchetti e sezioni' },
      { value: '23.447 m³', label: 'Volume di sterro' },
    ],
    sheets: stradaSheets,
    cover: drawnCover(STRADA, 'Illustrazione in assonometria: un blocco di collina a curve di livello con la strada di progetto in minio che scende nel fondovalle, attraversa il corso d’acqua e risale; sul fronte del blocco, il profilo longitudinale'),
    images: [
      drawnView(STRADA, '01', 'Illustrazione a volo d’uccello della strada finita: scende il versante con lunghi rettifili e curve, attraversa il torrente nel fondovalle su un piccolo ponte e risale il pendio opposto, con la linea di mezzeria in minio', 'La strada nella valle'),
      drawnView(STRADA, '02', 'Illustrazione in assonometria di una fetta di collina tagliata di traverso alla strada: la piattaforma di 10 metri incassata nel pendio, la cunetta dal lato a monte, la scarpata a valle, con lo scavo in minio e il riporto in giallo sulla faccia tagliata', 'Sterro e riporto in una sezione'),
      drawnView(STRADA, '03', 'Illustrazione di un versante erboso: un topografo di spalle alla stazione totale sul treppiede e una fila di picchetti con la testa minio che scende a valle seguendo le curve della futura strada, oltre il torrente e su per il pendio opposto', 'Il picchettamento dell’asse'),
    ],
    featured: true,
  },
  {
    slug: BAR,
    code: 'AP-26-T03',
    title: 'Bar-caffetteria in un’area verde',
    subtitle: '«Officina del gusto e orto della salute»: il tema d’esame in otto tavole',
    area: 'tecnico',
    categories: ['tecnico', 'cad'],
    types: ['Progettazione', 'Planimetrie', 'Prospetti', 'Sezioni', 'Verifiche igienico-sanitarie', 'CAD'],
    client: 'Esame di Stato 2026 — Progettazione, Costruzioni e Impianti',
    sector: 'Ristorazione e verde pubblico',
    year: 2026,
    services: ['Planimetria generale del parco', 'Piante, prospetti e sezione', 'Quadro delle superfici', 'Verifica dei rapporti aeroilluminanti', 'Strutture leggere in legno'],
    technologies: ['AutoCAD LT'],
    summary: 'Il tema d’esame di Progettazione, Costruzioni e Impianti: un bar-caffetteria di 161 m² in un parco con orto didattico, due gazebo e una struttura per l’orto, in otto tavole A3 con superfici e verifiche aeroilluminanti.',
    description:
      'Il primo quesito della seconda parte chiedeva un bar-caffetteria dentro un parco pensato per scoprire il mondo agricolo, «Officina del gusto e orto della salute». Ho disegnato il parco in scala 1:500 e l’edificio in scala 1:100, dalla pianta arredata alla sezione, con il quadro delle superfici scritto direttamente sulle tavole.',
    goal: 'Un locale aperto sul verde, con i servizi per il pubblico e per il personale separati, e i conti delle superfici e dell’illuminazione naturale che tornano locale per locale.',
    problem:
      'Un programma fitto per un edificio di un piano: sala per il pubblico, bancone, cucina, laboratorio, due blocchi di servizi, strutture esterne e il parco intorno. La sala e i locali di lavoro dovevano rispettare il rapporto aeroilluminante di 1/8, e i servizi senza finestre andavano risolti con l’aerazione meccanica.',
    strategy:
      'Ho tenuto l’edificio compatto, 13,90 × 14,40 m con struttura portante in cemento armato, e l’ho aperto verso il parco con ampie vetrate. Le travi lignee a vista in copertura non portano nulla: fanno da schermatura solare e disegnano il prospetto. Fuori, tre strutture leggere in legno di 4,20 × 2,70 m con telo in PVC, reversibili e senza impermeabilizzare il suolo.',
    development: [
      { title: 'Parco', text: 'Planimetria in scala 1:500 con percorsi pedonali dal disegno organico, prati e alberature irregolari, l’orto didattico collegato al bar e il commento al progetto del verde.' },
      { title: 'Edificio', text: 'Pianta arredata, pianta quotata, pianta delle coperture, quattro prospetti e la sezione A-A in scala 1:100, con le quote di livello da 0,00 a 3,50 m.' },
      { title: 'Verifiche', text: 'Una scheda per locale e il riepilogo delle superfici: 161,24 m² interni, 34,02 m² di strutture esterne, 195,26 m² in tutto. Sala bar e laboratorio superano il rapporto aeroilluminante di 1/8.' },
    ],
    result: 'Otto tavole A3 con cartiglio, scale e quadro delle superfici. La sala bar, 107 m², ha 24,26 m² di superfici aeroilluminanti: quasi il doppio dei 13,4 richiesti.',
    metrics: [
      { value: '161,24 m²', label: 'Superficie interna' },
      { value: '8', label: 'Tavole A3' },
      { value: '24,26 m²', label: 'Aperture della sala bar' },
    ],
    sheets: barSheets,
    cover: drawnCover(BAR, 'Illustrazione in assonometria del parco: il bar-caffetteria a un piano con le travi di legno a vista, la terrazza con gli ombrelloni tra i due gazebo, la piazza a quadrifoglio con la fontana, gli alberi e l’orto didattico'),
    images: [
      drawnView(BAR, '01', 'Illustrazione del bar-caffetteria visto dal prato: l’edificio a un piano verde oliva e grigio con le grandi vetrate e le travi di legno a vista, la terrazza con gli ombrelloni minio tra i due gazebo, le persone ai tavoli e l’orto a lato', 'Il bar visto dal parco'),
      drawnView(BAR, '02', 'Illustrazione dell’interno della sala bar: il lungo bancone con il fronte minio e gli sgabelli, i tavolini, la parete di vetrate aperta sul parco con i gazebo e le teste delle travi di legno fuori', 'Dentro la sala bar'),
      drawnView(BAR, '03', 'Illustrazione in assonometria del bar senza tetto, con i muri tagliati a metà altezza: la sala con il bancone minio e i tavoli, la cucina, il laboratorio, i due blocchi di servizi, e fuori la terrazza con i gazebo', 'La pianta arredata, in volume'),
    ],
    featured: true,
  },
  {
    slug: CANTIERE,
    code: 'AP-26-T02',
    title: 'Layout di cantiere',
    subtitle: 'Gru, baracche e depositi per un edificio a elementi prefabbricati',
    area: 'tecnico',
    categories: ['tecnico', 'cad'],
    types: ['Cantiere', 'Sicurezza', 'Planimetrie', 'CAD'],
    client: 'Esercitazione — classe 5ª BT',
    sector: 'Organizzazione del cantiere',
    year: 2026,
    services: ['Layout di cantiere', 'Legenda dei simboli', 'Dotazione del cantiere', 'Piante dell’edificio'],
    technologies: ['AutoCAD LT'],
    summary: 'Il layout di cantiere per un edificio a elementi prefabbricati: recinzione, due accessi, autogru, due baracche, depositi e postazioni fisse, con una legenda di 24 simboli e le piante dell’edificio.',
    description:
      'Un edificio con magazzino, portico, uffici e abitazione, montato con pilastri, travi, solai e pannelli prefabbricati. Qui il progetto è il cantiere: dove entrano i camion con gli elementi, dove lavora la gru, dove si appoggiano pilastri e pannelli in attesa del montaggio, dove stanno uffici, servizi e depositi.',
    goal: 'Organizzare l’area perché mezzi pesanti, gru e persone non si intralcino, e perché ogni zona del cantiere si riconosca a colpo d’occhio sulla tavola.',
    problem:
      'Gli elementi prefabbricati arrivano con trasporti eccezionali e li solleva un’autogru: servono un accesso carrabile adatto, una viabilità interna che regga i mezzi e un’area di deposito raggiungibile dalla gru, oltre a uffici, servizi e depositi per chi ci lavora.',
    strategy:
      'Ho diviso l’area in zone con una funzione sola e un simbolo per ciascuna: 24 voci di legenda, dalla recinzione al quadro principale. Accanto alla legenda la dotazione del cantiere è scritta per esteso, così la tavola si legge anche senza conoscere i simboli.',
    development: [
      { title: 'Inquadramento', text: 'Il lotto intero, la strada, i due accessi, uno carrabile e uno pedonale, e la recinzione alta 2 m intorno all’area di cantiere.' },
      { title: 'Layout', text: 'L’autogru con il suo raggio d’azione; la baracca A per l’ufficio di cantiere e la direzione lavori, con WC e pronto soccorso; la baracca B per l’impresa e la guardiola; depositi, postazioni per malta e ferro, parcheggio e percorso dei mezzi.' },
      { title: 'Edificio', text: 'Le piante del piano terra e del piano primo: magazzino con portico, uffici e servizi, cucina, lavanderia, due camere e un bagno.' },
    ],
    result: 'Quattro tavole A3. Il cantiere si capisce anche senza leggere la legenda: un accesso per i mezzi, uno per le persone, un posto per ogni materiale e la gru al centro.',
    metrics: [
      { value: '24', label: 'Voci di legenda' },
      { value: '2', label: 'Accessi, carrabile e pedonale' },
      { value: '2,00 m', label: 'Altezza della recinzione' },
    ],
    sheets: cantiereSheets,
    cover: drawnCover(CANTIERE, 'Illustrazione in assonometria del cantiere: l’edificio prefabbricato in montaggio, l’autogru in minio con il suo raggio d’azione, la recinzione, le baracche, i depositi e i mezzi'),
    images: [
      drawnView(CANTIERE, '01', 'Illustrazione dentro il cantiere: l’autogru minio solleva un pannello prefabbricato di calcestruzzo guidato da due operai con il gilet ad alta visibilità, accanto a pilastri e travi già montati', 'Il montaggio con l’autogru'),
      drawnView(CANTIERE, '02', 'Illustrazione dell’ingresso carrabile del cantiere: un autoarticolato con una lunga trave prefabbricata passa dal cancello aperto nella recinzione; dentro le baracche, il bagno chimico, i bancali e, davanti all’edificio in costruzione, l’autogru minio che solleva una trave', 'L’arrivo di una trave'),
      drawnView(CANTIERE, '03', 'Illustrazione in assonometria dell’edificio finito sul suo lotto: il magazzino alto al centro con il portico minio sul fronte, l’ala a due piani con l’abitazione, l’ala degli uffici, il piazzale, i parcheggi e gli alberi giovani', 'L’edificio finito'),
    ],
    featured: false,
  },
  {
    slug: 'cascina-fontana',
    code: 'AP-26-W02',
    title: 'Cascina Fontana',
    subtitle: 'Sessantatré biolche, un’azienda di famiglia',
    area: 'web',
    categories: ['web'],
    types: ['Sito web', 'UI/UX', 'Sviluppo frontend', 'Responsive'],
    client: 'Progetto di famiglia',
    sector: 'Agricoltura',
    year: 2026,
    services: ['Architettura dei contenuti', 'Testi', 'Fotografia', 'Web design', 'Sviluppo frontend'],
    technologies: ['Vite', 'HTML', 'CSS', 'JavaScript', 'AVIF/WebP', 'Vercel'],
    summary: 'Il sito dell’azienda agricola di famiglia: cinque pagine in HTML, CSS e JavaScript, nove foto scattate da me e nessun servizio di terzi.',
    description:
      'Cascina Fontana è l’azienda agricola della mia famiglia, avviata nel 2007. Porta il latte alla filiera del Grana Padano DOP, coltiva mais, frumento ed erba medica su sessantatré biolche e vende fieno, legna da ardere e fiori direttamente in cascina, su appuntamento.',
    goal: 'Far sapere a chi cerca fieno, legna o fiori in zona cosa produce la cascina e in quale mese, e portarlo a una telefonata.',
    problem:
      'Un’azienda senza punto vendita e senza orari fissi, che non vuole pubblicare l’indirizzo perché la cascina è anche casa. La versione precedente, un’app React in quattro lingue con il tema che cambiava con le ore, pesava più di quanto servisse a cinque pagine e raccontava origini che nessun documento conferma.',
    strategy:
      'Ho tenuto solo le cose documentate. L’unica azione del sito è la telefonata: un numero, una PEC, nessuna mappa e nessun modulo. Ogni prodotto ha il calendario dei dodici mesi, così la stagione si legge prima di chiamare. Sotto ci sono cinque file HTML, senza framework e senza dipendenze a runtime.',
    development: [
      { title: 'Contenuti', text: 'Con mio padre ho riscritto la storia a partire dal 2007, senza secoli né leggende, e ho riunito le novità nella pagina Prodotti: sei schede con stagionalità, disponibilità e calendario dei mesi.' },
      { title: 'Immagini', text: 'Ho fotografato la cascina e ogni foto esce in quattro larghezze AVIF e WebP, con srcset calcolati sullo spazio che occupa. Il video dell’hero, montato con le stesse foto, parte solo su schermi grandi, con una rete veloce e senza riduzione del movimento.' },
      { title: 'Codice', text: 'Vite con HTML, CSS e JavaScript vanilla: testata e piè di pagina in partial inseriti in build, design token in un file solo, caratteri serviti dal sito. Nessun cookie e nessuna richiesta a server di terzi.' },
    ],
    result: 'La versione attuale è online su cascinafontana.xyz da settembre 2026: cinque pagine leggere che dicono cosa c’è in cascina e quando. I vecchi indirizzi portano ancora alla pagina giusta.',
    metrics: [
      { value: '0', label: 'Dipendenze a runtime' },
      { value: '0', label: 'Cookie e servizi terzi' },
      { value: '221', label: 'Righe di JavaScript' },
    ],
    web: {
      url: 'https://www.cascinafontana.xyz',
      domain: 'cascinafontana.xyz',
      desktop: shot('cascina-schermo.webp', 1200, 750, 'Home page di cascinafontana.xyz su desktop'),
      desktopTall: shot('cascina-schermo-intera.webp', 1200, 2833, 'Home page di cascinafontana.xyz, pagina intera'),
      tablet: shot('cascina-tavoletta.webp', 720, 1036, 'Home page di cascinafontana.xyz su tablet'),
      mobile: shot('cascina-telefono.webp', 600, 1298, 'Home page di cascinafontana.xyz su smartphone'),
      mobileTall: shot('cascina-telefono-intera.webp', 600, 4000, 'Home page di cascinafontana.xyz su smartphone, pagina intera'),
      palette: ['#F3EFE5', '#1B1E19', '#1D2F23', '#B2532C', '#8C9B85'],
    },
    cover: shot('cascina-schermo.webp', 1200, 750, 'Home page di cascinafontana.xyz'),
    images: [
      shot('cascina-prodotti-schermo.webp', 1200, 750, 'La pagina Prodotti di cascinafontana.xyz: la fascia scura del latte e la scheda dell’erba medica, con i mesi dei tagli in terracotta sul calendario', 'Prodotti — desktop 1440 px'),
      shot('cascina-galleria-tavoletta.webp', 720, 960, 'La galleria di cascinafontana.xyz con la lightbox aperta sulla fotografia del viale dei platani', 'Galleria, lightbox — tablet 820 px'),
      shot('cascina-contatti-telefono.webp', 600, 1298, 'La pagina Contatti di cascinafontana.xyz su smartphone: il numero di telefono e la PEC, senza indirizzo né modulo', 'Contatti — smartphone 390 px'),
    ],
    featured: true,
  },
  {
    slug: 'albertopecchini-it',
    code: 'AP-26-W03',
    title: 'Alberto Pecchini',
    subtitle: 'Il sito che stai guardando',
    area: 'web',
    categories: ['web', 'grafica'],
    types: ['Sito web', 'UI/UX', 'Sviluppo frontend', 'Identità visiva'],
    client: 'Progetto personale',
    sector: 'Studio professionale',
    year: 2026,
    services: ['Identità visiva', 'Web design', 'Sviluppo frontend', 'Illustrazioni tecniche generate', 'SEO tecnica'],
    technologies: ['Vite', 'JavaScript', 'CSS', 'SVG', 'HTML statico'],
    summary: 'Un portfolio statico senza framework: le pagine nascono dai dati, le tavole tecniche sono disegnate dal codice, niente tracciamento.',
    description:
      'Volevo un sito che mostrasse tutte e tre le cose che faccio, senza sembrare tre siti incollati insieme.',
    goal: 'Presentare lavori tecnici, web e grafici con un linguaggio unico, veloce da caricare e facile da aggiornare: aggiungere un progetto deve voler dire scrivere dei dati, non del markup.',
    problem: 'Il rischio era fare tre siti in uno. E un portfolio tecnico, senza fotografie patinate, può sembrare vuoto.',
    strategy:
      'Ho preso il linguaggio delle tavole: squadrature, cartigli, quote, codici progetto. Le illustrazioni (piante, sezioni, nuvole di punti) sono SVG che il codice genera durante la build, lo stesso che impagina il sito.',
    development: [
      { title: 'Sistema', text: 'Token di design per colori, tipografia, spazi e movimento; tre famiglie di caratteri ospitate localmente.' },
      { title: 'Generatore', text: 'Un plugin Vite trasforma dati e template in pagine HTML statiche, sitemap e dati strutturati.' },
      { title: 'Interazioni', text: 'Filtri reali, lightbox, confronto prima/dopo, transizioni di pagina: JavaScript scritto a mano, senza librerie.' },
    ],
    result: 'Pagine statiche leggere, usabili da tastiera, senza cookie di profilazione. Per aggiungere un progetto basta modificare un file.',
    metrics: [
      { value: '0', label: 'Framework a runtime' },
      { value: '0', label: 'Cookie di tracciamento' },
      { value: '1', label: 'File per aggiungere un progetto' },
    ],
    web: {
      url: 'https://www.albertopecchini.it',
      domain: 'albertopecchini.it',
      name: 'Alberto Pecchini',
      desktop: shot('ap-schermo.webp', 1200, 750, 'Home page di Alberto Pecchini su desktop'),
      desktopTall: shot('ap-schermo-intera.webp', 1200, 2833, 'Home page di Alberto Pecchini, pagina intera'),
      tablet: shot('ap-tavoletta.webp', 720, 1036, 'Home page di Alberto Pecchini su tablet'),
      mobile: shot('ap-telefono.webp', 600, 1298, 'Home page di Alberto Pecchini su smartphone'),
      mobileTall: shot('ap-telefono-intera.webp', 600, 4000, 'Home page di Alberto Pecchini su smartphone, pagina intera'),
      palette: ['#F8F6F0', '#F1EDE1', '#0A0A0A', '#525252', '#007ACC'],
    },
    iphone: {
      lead: 'La home di Alberto Pecchini su iPhone, pagina intera: dal nome con il terminale alberto.sh fino al piè di pagina, sotto l’isola dinamica e la barra di Safari.',
      pages: strisce('ap-iphone', 'Home page di Alberto Pecchini su iPhone, pagina intera: nome e terminale alberto.sh, l’idea, le quattro aree, i siti online, metodo, numeri, studio, ultimi lavori e piè di pagina'),
    },
    cover: shot('ap-schermo.webp', 1200, 750, 'Home page di Alberto Pecchini'),
    images: [
      shot('ap-schermo.webp', 1200, 750, 'Home page di Alberto Pecchini su desktop', 'Home — desktop 1440 px'),
      shot('ap-tavoletta.webp', 720, 1036, 'Home page di Alberto Pecchini su tablet', 'Home — tablet 820 px'),
      shot('ap-telefono.webp', 600, 1298, 'Home page di Alberto Pecchini su smartphone', 'Home — smartphone 390 px'),
    ],
    featured: false,
  },
  {
    slug: 'dario-donelli',
    code: 'AP-26-W04',
    title: 'Ing. Dario Donelli',
    subtitle: 'L’archivio di uno studio tecnico, composto come la sua targa',
    area: 'web',
    categories: ['web'],
    types: ['Sito web', 'Archivio dei lavori', 'UI/UX', 'Identità visiva', 'Sviluppo frontend'],
    client: 'Ing. Dario Donelli',
    sector: 'Ingegneria e progettazione edilizia',
    year: 2026,
    services: ['Architettura dei contenuti', 'Web design', 'Sviluppo frontend', 'Schede dei lavori', 'Oscuramento dei dati personali', 'Dominio e pubblicazione'],
    technologies: ['React', 'Vite', 'Prerender', 'PDF.js', 'Vercel'],
    summary:
      'Il sito dello studio tecnico dell’Ing. Dario Donelli, in bianco e nero come la targa dello studio: undici lavori in apertura e l’archivio di tutti i 34 lavori dal 2010 al 2023, ognuno con la sua pagina, le tavole originali e le fotografie.',
    description:
      'Dario Donelli è ingegnere edile-architetto, iscritto all’Ordine dal 2010. Segue di persona ogni incarico, dal progetto alle strutture fino alla chiusura del cantiere, per privati e opere civili in provincia.',
    goal: 'Far capire in pochi secondi, a chi deve costruire, ristrutturare o mettere in sicurezza un edificio, chi è lo studio, cosa fa e come contattarlo.',
    problem:
      'Uno studio di una persona sola, con sedici anni di lavori sparsi in cartelle di tavole e fotografie. Il rischio era un sito generico, uguale a quello di qualsiasi studio tecnico, o riempito di referenze non verificabili; e le tavole vere, con i cartigli pieni di indirizzi, codici fiscali e firme, non si potevano pubblicare così com’erano.',
    strategy:
      'Ho preso come riferimento la targa sull’ingresso dello studio: incisione nera su metallo chiaro, filetti sottili, nessun colore. Da lì vengono il bianco e nero e il nome in maiuscolo. Al posto delle referenze ci sono i lavori veri: dall’elenco consegnato dallo studio e dai cartigli delle tavole, 34 schede con anno, categoria, committente e prestazione, senza un dato che i materiali non contengano.',
    development: [
      { title: 'Apertura', text: 'La prima schermata dice l’essenziale: il nome, il marchio, le due righe della targa e un carosello di undici lavori, da sfogliare con le frecce, con il mouse sull’immagine o con il dito; telefono, email e indirizzo stanno nel menu a tutto schermo. I lavori in apertura non li sceglie il gusto ma un punteggio: numero di fotografie, anno, presenza del prima e dopo.' },
      { title: 'Archivio', text: 'I 34 lavori stanno nelle tre categorie dell’elenco dello studio (Strutture, Edilizia, Agricoltura), con un filtro che resta nell’indirizzo. Ogni lavoro ha una pagina sua, già pronta sul server: la scheda, il racconto e il visualizzatore, con le tavole PDF originali che si ingrandiscono restando nitide e una striscia di miniature per passare da una tavola o da una foto all’altra; tornando indietro si ritrova la riga da cui si era partiti.' },
      { title: 'Riservatezza', text: 'Ogni cartiglio è stato misurato a mano: indirizzi, codici fiscali, partite IVA, telefoni, dati catastali, timbri e firme sono sfumati dentro il PDF, non solo coperti sullo schermo. Dalle fotografie sono spariti targhe, numeri civici e volti, e con loro i metadati del telefono. Dei committenti privati resta il cognome.' },
    ],
    result:
      'Il sito è online sul suo dominio, dariodonelli.com: una pagina principale e 34 schede dei lavori, generate in anticipo, con le tavole originali al posto delle fotografie dei fogli. La sezione BIM è dichiarata in preparazione, senza promettere ciò che lo studio non fa ancora.',
    metrics: [
      { value: '34', label: 'Lavori in archivio' },
      { value: '3', label: 'Categorie' },
      { value: '11', label: 'Lavori in apertura' },
    ],
    web: {
      url: 'https://www.dariodonelli.com',
      domain: 'dariodonelli.com',
      desktop: shot('dd-schermo.webp', 1200, 750, 'Home page di dariodonelli.com su desktop'),
      desktopTall: shot('dd-schermo-intera.webp', 1200, 2833, 'Home page di dariodonelli.com, pagina intera'),
      tablet: shot('dd-tavoletta.webp', 720, 1036, 'Home page di dariodonelli.com su tablet'),
      mobile: shot('dd-telefono.webp', 600, 1298, 'Home page di dariodonelli.com su smartphone'),
      mobileTall: shot('dd-telefono-intera.webp', 600, 4000, 'Home page di dariodonelli.com su smartphone, pagina intera'),
      palette: ['#FFFFFF', '#000000', '#666666', '#F6F6F6', '#E2E2E2'],
    },
    cover: shot('dd-schermo.webp', 1200, 750, 'Home page di dariodonelli.com'),
    images: [
      shot('dd-schermo.webp', 1200, 750, 'Home page di dariodonelli.com su desktop', 'Home — desktop 1440 px'),
      shot('dd-tavoletta.webp', 720, 1036, 'Home page di dariodonelli.com su tablet', 'Home — tablet 820 px'),
      shot('dd-telefono.webp', 600, 1298, 'Home page di dariodonelli.com su smartphone', 'Home — smartphone 390 px'),
    ],
    featured: true,
  },
  {
    slug: 'pzkko-it',
    code: 'AP-26-W05',
    title: 'pzkko',
    subtitle: 'Il mio profilo di Discord, diventato una sala giochi',
    area: 'web',
    categories: ['web'],
    types: ['Sito web', 'Direzione artistica', 'Sviluppo frontend', 'Giochi nel browser'],
    client: 'Progetto personale',
    sector: 'Giochi, programmi e community',
    year: 2026,
    services: ['Direzione artistica', 'UI/UX', 'Sviluppo frontend', 'Giochi in 3D', 'Server e API', 'Sicurezza web'],
    technologies: ['HTML', 'CSS', 'JavaScript', 'Tailwind CSS', 'three.js', 'Node.js', 'Lanyard', 'Vercel'],
    summary:
      'Il sito delle cose che faccio per divertimento, vestito come il mio profilo di Discord e aggiornato dal vivo: 22 progetti che si aprono dentro la pagina, una chat con 53 comandi e una banca di monete finte che gira sul mio computer.',
    description:
      'pzkko è il nome che uso in rete, da «Pekko», il mio soprannome. pzkko.it raccoglie i giochini, i programmi che mi sono serviti e le prove con Claude Code: tutto quello che sul sito dello studio non starebbe. Dal 17 novembre 2026 non è più un muro di volantini ma il mio profilo di Discord, rifatto pezzo per pezzo e collegato a quello vero.',
    goal: 'Un indirizzo solo per provare le mie cose senza scaricare niente: aprire un gioco o un programma in due clic, sul computer come sul telefono, e ritrovare monete e progressi dappertutto.',
    problem:
      'In un mese i progetti erano diventati più di venti, sparsi fra il muro, un cercapersone in 3D e pagine a parte: per arrivare a un gioco bisognava sapere dove cercarlo. E un sito con conti, monete e chat doveva essere sicuro come uno vero, senza password da custodire.',
    strategy:
      'Ho preso la pagina che i miei amici aprono tutti i giorni, il profilo di Discord, e l’ho rifatta con i suoi pezzi veri: i caratteri gg sans e gg mono, la cornice «Crystals», l’effetto «Dreamy», il tema dal verde lime al viola calcolato come lo calcola il client. Avatar, stato, banner e musica arrivano dal vivo; a sinistra la scheda, a destra Bacheca, Community, Progetti, Chat, Attività e Social. Quello che si apre sopra, invece, è un foglio del vecchio muro: carta col nastro, titoli in Anton, la voce in Permanent Marker.',
    development: [
      { title: 'Progetti', text: '22 progetti in tre famiglie, giochi, siti e programmi, ognuno con la sua scheda, le catture vere e un filmato che parte al passaggio del mouse. Girano tutti dentro la pagina: il cercapersone PZK Zero in 3D, i tavoli del casinò, Parole, Trivia, Angoli, pzkmaps, la calcolatrice e il compilatore C. Una tessera timbra le app provate e un volantino propone la prossima.' },
      { title: 'Chat e banca', text: 'La scheda Chat è un canale di Discord col bot pzk: 53 comandi, gli stessi soldi e lo stesso zaino del cercapersone e dei tavoli. Il conto si apre con l’email e un codice di sei cifre, senza password né PIN; monete e partite stanno su un server che gira sul mio computer, raggiunto da funzioni di Vercel firmate. A computer spento si gioca coi 1.000 $pzk della sessione.' },
      { title: 'Dal vivo', text: 'Lo stato di Discord arriva da Lanyard; dal computer arrivano Spotify e le app aperte, su un canale diretto che non aspetta la cache. In bacheca i profili social, con storie ed evidenze, sono HTML del sito e non un riquadro incorniciato; la scheda Community mostra i numeri pubblici di due server. I testi sono in nove lingue, e sette si scaricano solo se le scegli.' },
    ],
    funFact: {
      lead: 'Prima del profilo, pzkko.it era un muro che esiste davvero: la saracinesca di un ingresso della Coin in via Rizzoli, a Bologna, a un centinaio di metri dalle Due Torri, fotografata domenica 22 settembre 2024 alle 12:28, la prima volta che ci andavo.',
      text: 'Lamiera grigia, graffiti, più di venti volantini e sopra l’insegna con le lettere a scatola. Dal 7 ottobre al 13 novembre 2026 la home è stata quella saracinesca ridisegnata: un volantino per ogni sito, i tagliandi da strappare, l’insegna al neon che si accendeva al tramonto. Il muro non è sparito: è diventato uno dei progetti, «Il Muro», e la sua carta col nastro veste tutti i popup del sito nuovo.',
      photo: {
        src: '/media/web/pzk-bologna.webp',
        small: '/media/web/pzk-bologna-m.webp',
        live: '/media/web/pzk-bologna.mp4',
        w: 1080,
        h: 1440,
        alt: 'La saracinesca di un ingresso della Coin in via Rizzoli a Bologna: lamiera grigia coperta di graffiti e di volantini, sopra l’insegna «coin» con le lettere a scatola.',
      },
      caption: 'Bologna, via Rizzoli · 22.09.2024, 12:28 · iPhone 16 Pro, Live Photo',
      link: { href: 'https://pzkko.it/serranda/', label: 'Il muro su pzkko.it' },
    },
    tools: {
      lead: 'Fra i progetti ci sono anche i programmi che ho fatto per me e che regalo.',
      items: [
        {
          name: 'pzk$meeting',
          text: 'Mentre la lezione va su Teams registra audio e schermo, trascrive la voce con Whisper in sincrono con la lavagna e legge le formule; a lezione finita impagina gli appunti per argomento in un PDF. Gratis, per Windows, tutto sul computer.',
          download: { href: 'https://pzkko.it/tools/lezioni/lezioni.zip', name: 'pzk$meeting.zip', label: 'Scarica pzk$meeting.zip', meta: 'zip · 0,9 MB · Windows' },
          page: { href: 'https://pzkko.it/tools/lezioni/', label: 'La pagina su pzkko.it' },
        },
        {
          name: 'Diretta OS',
          text: 'La regia delle sovrimpressioni per le dirette: sopra la webcam una tela trasparente con cornice, nome che segue la testa, meteo, scene «torno subito» e pezzi da appendere ai muri in prospettiva, comandata da un pannello solo. Il nuovo installatore è in preparazione; la guida è online.',
          page: { href: 'https://pzkko.it/direttaos/', label: 'La guida su pzkko.it' },
        },
      ],
    },
    result:
      'pzkko.it è online dal 7 ottobre 2026 e nella forma di oggi dal 17 novembre: HTML, CSS e JavaScript scritti a mano, Tailwind per lo stile, nessun framework. Ogni script in linea passa la Content-Security-Policy solo con la sua impronta, e la build si ferma se nei file pubblici finiscono un segreto, una chiave o un percorso del computer.',
    metrics: [
      { value: '22', label: 'Progetti che girano nella pagina' },
      { value: '53', label: 'Comandi del bot in chat' },
      { value: '0', label: 'Password da ricordare' },
    ],
    web: {
      url: 'https://pzkko.it',
      domain: 'pzkko.it',
      desktop: shot('pzk-schermo.webp', 1200, 750, 'Home page di pzkko.it su desktop: la scheda del profilo di Discord a sinistra, la bacheca a destra'),
      tablet: shot('pzk-tavoletta.webp', 720, 1036, 'Home page di pzkko.it su tablet'),
      mobile: shot('pzk-telefono.webp', 600, 1298, 'Home page di pzkko.it su smartphone'),
      palette: ['#CCFF00', '#9D00FF', '#4F0080', '#EFE9F4', '#2E3035'],
    },
    cover: shot('pzk-schermo.webp', 1200, 750, 'Home page di pzkko.it'),
    images: [
      shot('pzk-progetti-schermo.webp', 1200, 750, 'La scheda Progetti di pzkko.it: i filtri per giochi, siti e programmi e le schede di PZK Zero, del Casinò $pzk, del Muro e di Synesthesia', 'Progetti — desktop 1440 px'),
      shot('pzk-messaggi-tavoletta.webp', 720, 960, 'La scheda Chat di pzkko.it: il canale #pzk-bot con i tavoli in alto, il messaggio di benvenuto del bot e i comandi rapidi', 'Chat — tablet 820 px'),
      shot('pzk-casino-telefono.webp', 600, 1298, 'La scheda del Casinò $pzk aperta su smartphone: un foglio col nastro, la galleria della roulette e i tasti dei giochi', 'Casinò $pzk — smartphone 390 px'),
    ],
    featured: false,
  },
  {
    slug: 'bettercallpekko-it',
    code: 'AP-26-W06',
    title: 'Better Call Pekko',
    subtitle: 'L’assistenza informatica, come se fosse il 2008',
    area: 'web',
    categories: ['web', 'grafica'],
    types: ['Sito web', 'Parodia', 'Direzione artistica', 'Sviluppo frontend'],
    client: 'Progetto personale',
    sector: 'Assistenza informatica, per ridere',
    year: 2026,
    services: ['Concept e testi', 'Direzione artistica', 'Banner animati', 'Sviluppo frontend', 'Database e API'],
    technologies: ['HTML', 'CSS', 'JavaScript', 'Vite', 'GIF', 'Claude Design', 'Vercel'],
    summary:
      'La parodia di un sito americano di assistenza informatica di fine anni Duemila, in inglese da forum: popup, GIF, Impact in 3D e Pekko in giacca gialla alla maniera di Saul Goodman. Ma contatore, forum, guestbook e like erano veri. Online su bettercallpekko.it dal 28 settembre al 13 novembre 2026.',
    description:
      'Better Call Pekko è il mio lato «tecnico del computer», raccontato come lo racconterebbe l’avvocato più famoso della TV: virus, stampanti che non stampano, foto doppie, Windows da reinstallare. Il sito serio dice le stesse cose in italiano e in ordine; questo le grida in maiuscolo, con un computer che esplode sullo sfondo.',
    goal: 'Far ridere chi lo apre e intanto fargli sapere che sistemo computer e faccio siti, con servizi, prezzi e i miei siti veri dentro la pagina.',
    problem:
      'Un sito che imita il 2008 rischia di essere soltanto brutto. Doveva sembrare fatto in un pomeriggio del 2006 ed essere fatto bene: leggibile, veloce, e con dentro cose che funzionano davvero.',
    strategy:
      'Ho rifatto i siti dei negozi di computer americani di quegli anni: pagina larga 960 pixel, menu a bottoni, il popup «WAIT!!!» all’arrivo, colonne di pubblicità finte, contavisite e webring. I testi sono in inglese da forum, in minuscolo, con «u» e «4» al posto delle parole; i titoli in Impact. Anche sul telefono la pagina si vede intera e rimpicciolita, come un sito di allora sul primo iPhone.',
    development: [
      { title: 'Pubblicità', text: 'Ogni banner, dalla testata alle e-card, è disegnato in vettoriale con caratteri veri, in codice o con Claude Design, e poi cotto in GIF e JPEG come allora. Le foto di Pekko negli abiti sgargianti vengono da una sola fototessera e dall’IA, ritagliate a mano; le aziende inventate, dall’assicurazione delle tartarughe al fish & chips della RAM, riempiono le colonne.' },
      { title: 'Cose vere', text: 'Contavisite, persone online, like, sondaggio, record del gioco «Punch the virus», forum, guestbook, shoutbox ed e-card da mandare agli amici scrivevano in un database vero, con un campo trappola contro lo spam e niente link nei messaggi. La webcam dell’ufficio usa quella di chi guarda, coi filtri del 2009, e l’immagine non lascia il computer.' },
      { title: 'Siti veri', text: 'In mezzo alla parodia c’è «Pekko makes websites»: i miei siti veri dentro un browser finto, «Pekko Explorer 6», con le catture aggiornate e i numeri presi dalle schede di questo portfolio. Il codice Konami, ↑ ↑ ↓ ↓ ← → ← → B A, fa ballare Pekko.' },
    ],
    result:
      'Better Call Pekko usciva dallo stesso codice di questo sito, con una variabile di build e un progetto Vercel a parte. Il 13 novembre 2026 l’ho chiuso: codice, immagini e database stanno in archivio. Le catture qui sono dell’ultima versione, rifatta in locale coi dati di prova; il numero e il paese, rimasti stampati dentro qualche banner, sono sfumati.',
    metrics: [
      { value: '960', label: 'Pixel di larghezza, come nel 2008' },
      { value: '160', label: 'Immagini, banner e GIF' },
      { value: '9', label: 'Funzioni vere dietro la parodia' },
    ],
    web: {
      domain: 'bettercallpekko.it',
      chiuso: '13 novembre 2026',
      desktop: shot('bcp-schermo.webp', 1200, 750, 'Home page di Better Call Pekko su desktop: la testata con l’esplosione e Pekko in giacca gialla, il menu a bottoni, le colonne di pubblicità finte'),
      tablet: shot('bcp-tavoletta.webp', 720, 1036, 'Home page di Better Call Pekko su tablet, larga 960 pixel e rimpicciolita'),
      mobile: shot('bcp-telefono.webp', 600, 1298, 'Home page di Better Call Pekko su smartphone, intera e rimpicciolita come un sito del 2008'),
      palette: ['#EAE41F', '#E21212', '#FFE600', '#0D2560', '#7A0000'],
    },
    cover: shot('bcp-schermo.webp', 1200, 750, 'Home page di Better Call Pekko'),
    images: [
      shot('bcp-finestra-schermo.webp', 1200, 750, 'Better Call Pekko all’arrivo: la finestra «WAIT!!!» con Pekko che indica, i tasti «YES, HELP ME!» e «CALL NOW»', 'Il popup all’arrivo — desktop 1440 px'),
      shot('bcp-ospiti-tavoletta.webp', 720, 960, 'La sezione Testimonials di Better Call Pekko: il guestbook, il sondaggio, il gioco «Punch the virus» e le pubblicità finte', 'Testimonials — tablet 820 px'),
      shot('bcp-telecamera-telefono.webp', 600, 1298, 'La webcam dell’ufficio con la shoutbox, il forum, l’angolo dei cellulari e i coupon di Better Call Pekko su smartphone', 'Webcam, forum e coupon — smartphone 390 px'),
    ],
    featured: false,
  },


]

export const byArea = (area) => projects.filter((p) => p.area === area)
export const featured = () => projects.filter((p) => p.featured)
export const years = () => [...new Set(projects.map((p) => p.year))].sort((a, b) => b - a)
export const sectors = () => [...new Set(projects.map((p) => p.sector))].sort((a, b) => a.localeCompare(b, 'it'))
export const technologies = () => [...new Set(projects.flatMap((p) => p.technologies))].sort((a, b) => a.localeCompare(b, 'it'))
export const types = (list = projects) => [...new Set(list.flatMap((p) => p.types))].sort((a, b) => a.localeCompare(b, 'it'))
export const withSheets = () => projects.filter((p) => p.sheets?.length)

export const nextOf = (slug) => {
  const i = projects.findIndex((p) => p.slug === slug)
  return projects[(i + 1) % projects.length]
}

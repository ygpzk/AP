import { site } from '../dati/sito.js'
import { projects, areas } from '../dati/progetti.js'
import { layout, personLd, serviceLd, breadcrumbLd, abs } from './struttura.js'
import { homePage } from './pagine/inizio.js'
import { portfolioPage, tecnicoPage, webPage } from './pagine/lavori.js'
import { caseStudyPage, caseStudyLd } from './pagine/scheda.js'
import { serviziPage, metodoPage, studioPage, profiloPage } from './pagine/informazioni.js'
import { contattiPage } from './pagine/contatti.js'
import { privacyPage, cookiePage, creditiPage, notFoundPage } from './pagine/note-legali.js'
import { stilePage } from './pagine/stile.js'
import { aragostaPage } from './pagine/aragosta.js'
import { tempoPage, tempoRotte } from './pagine/tempo.js'
import { tavolePage, sheetCount, hasSheets } from './pagine/tavole.js'
import { emailPage } from './pagine/posta.js'
import { wrapped5btPage } from './pagine/riepilogo-5bt.js'
import { informaticaPage, informaticaLd } from './pagine/informatica.js'
import { informatica } from '../dati/informatica.js'
import { sicurezzaPage, sicurezzaLd } from './pagine/sicurezza.js'
import { sicurezza } from '../dati/sicurezza.js'
import { unimore, materiaPath, bloccoPath, esercizioPath } from '../dati/unimore.js'
import { unimorePage, materiaPage, bloccoPage, esercizioPage } from './pagine/unimore.js'

const websiteLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': abs('/#website'),
  url: site.url,
  name: site.name,
  description: site.description,
  inLanguage: 'it-IT',
  publisher: { '@id': abs('/#person') },
})

const crumbs = (...items) => breadcrumbLd([{ label: 'Home', href: '/' }, ...items])

export const routes = [
  {
    path: '/',
    priority: 1,
    title: `${site.name} — Rilievi, siti web e grafica`,
    description: site.description,
    render: homePage,
    jsonld: () => [websiteLd(), personLd(), serviceLd()],
  },
  {
    path: '/portfolio/',
    priority: 0.9,
    title: 'Portfolio — i lavori',
    description: `${projects.length} progetti tra rilievi, pratiche, modelli 3D, siti web e identità visive. Puoi filtrarli per categoria, anno, settore, tecnologia e tipologia.`,
    render: portfolioPage,
    jsonld: () => [crumbs({ label: 'Portfolio', href: '/portfolio/' })],
  },
  {
    path: '/portfolio/tecnico/',
    priority: 0.8,
    title: 'Progetti tecnici — rilievi, CAD, pratiche edilizie',
    description: 'Rilievi, progetti, pratiche edilizie e catastali, modelli 3D e BIM, cantieri. Ogni scheda riporta committente, strumenti e risultato.',
    render: tecnicoPage,
    jsonld: () => [crumbs({ label: 'Portfolio', href: '/portfolio/' }, { label: 'Tecnico', href: '/portfolio/tecnico/' })],
  },
  {
    path: '/portfolio/web/',
    priority: 0.8,
    title: 'Progetti web — siti e interfacce',
    description: 'Siti web progettati e sviluppati da me: cosa serviva, come l’ho fatto, con quali strumenti e com’è andata. Con le schermate su computer, tablet e telefono.',
    render: webPage,
    headerTheme: 'ink',
    jsonld: () => [crumbs({ label: 'Portfolio', href: '/portfolio/' }, { label: 'Web', href: '/portfolio/web/' })],
  },
  ...(hasSheets()
    ? [
        {
          path: '/portfolio/tavole/',
          priority: 0.7,
          title: 'Tavole — i disegni da vicino',
          description: `${sheetCount()} tavole dei miei progetti tecnici, dal DWG allo schermo: progetto stradale, esame di Stato, layout di cantiere. Ingrandisci, spostati sul foglio, scarica il PDF.`,
          render: tavolePage,
          pageClass: 'page--tavole',
          noFooter: true,
          jsonld: () => [crumbs({ label: 'Portfolio', href: '/portfolio/' }, { label: 'Tavole', href: '/portfolio/tavole/' })],
        },
      ]
    : []),
  ...projects.map((p) => ({
    path: `/portfolio/${p.slug}/`,
    priority: p.featured ? 0.7 : 0.6,
    ogType: 'article',
    title: `${p.title} — ${p.subtitle}`,
    description: p.summary,
    render: () => caseStudyPage(p),
    jsonld: () => [caseStudyLd(p, abs), crumbs({ label: 'Portfolio', href: '/portfolio/' }, { label: areas[p.area].short, href: areas[p.area].href }, { label: p.title, href: `/portfolio/${p.slug}/` })],
  })),
  {
    path: '/servizi/',
    priority: 0.9,
    title: 'Servizi — tecnico, web, grafica e informatica',
    description: 'Rilievi, CAD, catasto, pratiche edilizie, 3D e BIM; siti web e frontend; loghi, branding e stampati; assistenza informatica. Per ogni servizio, cosa faccio e cosa consegno.',
    render: serviziPage,
    jsonld: () => [crumbs({ label: 'Servizi', href: '/servizi/' }), serviceLd()],
  },
  {
    path: informatica.path,
    priority: 0.8,
    title: informatica.title,
    description: informatica.description,
    render: informaticaPage,
    hideCta: true,
    jsonld: () => [crumbs({ label: 'Servizi', href: '/servizi/' }, { label: 'Informatica', href: informatica.path }), ...informaticaLd()],
  },
  {
    path: sicurezza.path,
    priority: 0.7,
    title: sicurezza.title,
    description: sicurezza.description,
    render: sicurezzaPage,
    jsonld: () => [crumbs({ label: 'Sicurezza', href: sicurezza.path }), ...sicurezzaLd()],
  },
  {
    path: '/studio/',
    priority: 0.8,
    title: 'Studio — chi sono e come lavoro',
    description: 'Alberto Pecchini: formazione tecnica, tre anni in un ufficio di strutture in legno, siti web e grafica. Come lavoro, cosa ho fatto e con quali strumenti.',
    render: studioPage,
    jsonld: () => [crumbs({ label: 'Studio', href: '/studio/' }), personLd()],
  },
  {
    path: '/cv/',
    priority: 0.5,
    title: 'Curriculum vitae',
    description: 'Curriculum di Alberto Pecchini: formazione, esperienze, competenze tecniche, web e grafiche. La versione stampabile si apre da /cv/?print.',
    render: profiloPage,
    jsonld: () => [crumbs({ label: 'Studio', href: '/studio/' }, { label: 'Curriculum', href: '/cv/' })],
  },
  {
    path: '/studio/profilo/',
    canonical: '/cv/',
    priority: 0.3,
    title: 'Profilo e curriculum',
    description: 'Curriculum di Alberto Pecchini: formazione, esperienze, competenze tecniche, web e grafiche. Versione stampabile.',
    render: profiloPage,
    jsonld: () => [crumbs({ label: 'Studio', href: '/studio/' }, { label: 'Profilo', href: '/studio/profilo/' })],
  },
  {
    path: '/metodo/',
    priority: 0.7,
    title: 'Metodo — come lavoro, passo per passo',
    description: 'Ascolto, analisi, progettazione, sviluppo, revisione, consegna, assistenza: cosa succede in ogni fase, cosa ricevi e in quanto tempo.',
    render: metodoPage,
    jsonld: () => [crumbs({ label: 'Metodo', href: '/metodo/' })],
  },
  {
    path: '/contatti/',
    priority: 0.9,
    title: 'Contatti — scrivimi cosa ti serve',
    description: 'Scrivimi per un rilievo, una pratica, un sito web, un logo o un computer da sistemare. Rispondo entro un giorno lavorativo.',
    render: contattiPage,
    hideCta: true,
    head: site.form.turnstileSiteKey ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>' : '',
    jsonld: () => [crumbs({ label: 'Contatti', href: '/contatti/' }), serviceLd()],
  },
  {
    path: '/stile/',
    priority: 0.4,
    title: 'Stile — come è fatto questo sito',
    description: 'Colore, tipografia, forma, movimento, componenti e mascotte del sito di Alberto Pecchini, in sei tavole su un piano navigabile: ingrandisci e spostati come su un tavolo da disegno.',
    render: stilePage,
    pageClass: 'page--stile',
    noFooter: true,
    jsonld: () => [crumbs({ label: 'Stile', href: '/stile/' })],
  },
  {
    path: '/aragosta/',
    priority: 0.3,
    title: 'L’aragosta e l’inchiostro',
    description: 'L’apertura della home di Alberto Pecchini com’era fino al 2 novembre 2026, su un foglio da disegno navigabile: il nome a tutta larghezza e l’aragosta di fiume che lo riempie d’inchiostro.',
    render: aragostaPage,
    pageClass: 'page--stile',
    noFooter: true,
    jsonld: () => [crumbs({ label: 'L’aragosta', href: '/aragosta/' })],
  },
  {
    path: '/tempo/',
    priority: 0.5,
    title: 'La macchina del tempo — i miei siti, giorno per giorno',
    description: 'Tutte le versioni dei siti di Alberto Pecchini, una per giorno di lavoro, ricostruite dal codice e fotografate: la pagina di quel giorno, l’istogramma dei commit, i numeri del giorno.',
    render: tempoPage,
    pageClass: 'page--tempo',
    jsonld: () => [crumbs({ label: 'La macchina del tempo', href: '/tempo/' })],
  },
  ...tempoRotte().map((r) => ({ ...r, pageClass: 'page--tempo', noindex: true, sitemap: false })),
  {
    path: '/email/',
    title: 'Compositore email',
    description: 'Strumento privato per scrivere, controllare, migliorare con l’IA e copiare le email di Alberto Pecchini.',
    render: emailPage,
    pageClass: 'page--email',
    noindex: true,
    noFooter: true,
    hideCta: true,
  },
  {
    path: '/wrapped5BT/',
    title: 'Wrapped 5BT',
    description: 'Wrapped 5BT — quasi quattro anni della chat di classe, dal 2022 al 2026, raccontati con i numeri.',
    render: wrapped5btPage,
    pageClass: 'page--wrapped5bt',
    noindex: true,
    sitemap: false,
    noFooter: true,
    hideCta: true,
  },
  { path: unimore.path, title: unimore.title, description: unimore.description, render: unimorePage, noindex: true, sitemap: false, hideCta: true },
  ...unimore.materie.flatMap((m) => [
    { path: materiaPath(m), title: `${m.title} — Unimore`, description: m.lead, render: () => materiaPage(m), noindex: true, sitemap: false, hideCta: true },
    ...m.blocchi.flatMap((b) => [
      { path: bloccoPath(m, b), title: `${b.title} — ${m.title}`, description: b.lead, render: () => bloccoPage(m, b), noindex: true, sitemap: false, hideCta: true },
      ...b.esercizi.map((e) => ({ path: esercizioPath(m, b, e), title: `${e.title} · ${b.title} — ${m.title}`, description: b.lead, render: () => esercizioPage(m, b, e), noindex: true, sitemap: false, hideCta: true })),
    ]),
  ]),
  { path: '/privacy/', priority: 0.2, title: 'Informativa sulla privacy', description: 'Come tratto i dati di chi visita il sito o mi manda una richiesta.', render: privacyPage, hideCta: true },
  { path: '/cookie/', priority: 0.2, title: 'Cookie policy', description: 'Questo sito non usa cookie di profilazione. Ecco cosa salva nel browser e perché.', render: cookiePage, hideCta: true },
  { path: '/crediti/', priority: 0.2, title: 'Crediti e fonti delle immagini', description: 'Da dove vengono le immagini: disegni e foto miei, illustrazioni generate con gpt-image-2, mockup della Figma Community.', render: creditiPage, hideCta: true },
  {
    path: '/404/',
    file: '404.html',
    is404: true,
    title: 'Pagina non trovata (404)',
    description: 'La pagina che cercavi non c’è o è stata spostata. Torna alla home o apri il portfolio di Alberto Pecchini.',
    render: notFoundPage,
    headerTheme: 'ink',
    noindex: true,
    hideCta: true,
  },
]


const normalize = (pathname) => {
  let p = pathname.replace(/index\.html$/, '')
  if (!p.endsWith('/') && !p.endsWith('.html')) p += '/'
  return p
}

export function renderRoute(pathname, { assets }) {
  const wanted = normalize(pathname)
  const route = routes.find((r) => r.path === wanted) || routes.find((r) => r.is404)
  const status = route.is404 ? 404 : 200
  if (route.standalone) return { html: route.render({ route, assets }), status }
  const page = layout({
    route,
    title: route.title,
    description: route.description,
    body: route.render(),
    assets,
    jsonld: route.jsonld ? route.jsonld() : [],
    headerTheme: route.headerTheme,
    noindex: route.noindex,
    hideCta: route.hideCta,
    head: route.head,
    pageClass: route.pageClass || (route.is404 ? 'page--404' : route.path === '/' ? 'page--home' : undefined),
  })
  return { html: page, status }
}

export function renderSitemap() {
  const today = new Date().toISOString().slice(0, 10)
  const urls = routes
    .filter((r) => !r.noindex && r.sitemap !== false)
    .map((r) => `  <url><loc>${abs(r.path)}</loc><lastmod>${today}</lastmod><priority>${r.priority ?? 0.5}</priority></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export const renderRobots = () => `User-agent: *\nAllow: /\nDisallow: /404.html\n\nSitemap: ${abs('/sitemap.xml')}\n`


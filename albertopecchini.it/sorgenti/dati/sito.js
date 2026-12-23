import { areas, showSheets } from './progetti.js'

export const site = {
  url: 'https://www.albertopecchini.it',
  lang: 'it',
  locale: 'it_IT',

  name: 'Alberto Pecchini',
  firstName: 'Alberto',
  lastName: 'Pecchini',
  monogram: 'AP',
  title: 'Diplomato geometra',
  roles: [
    { key: 'tecnico', label: 'Rilievo e disegno tecnico', note: 'rilievi, CAD, 3D' },
    { key: 'web', label: 'Siti web', note: 'progettazione e sviluppo' },
    { key: 'grafica', label: 'Grafica', note: 'loghi e stampati' },
  ],
  claim: 'Disegno, scrivo e sistemo.',
  tagline: 'Case, siti e marchi. E computer, quando serve.',
  description:
    'Alberto Pecchini, diplomato geometra. Faccio rilievi e disegno edifici, scrivo siti web senza temi pronti, disegno loghi e, quando serve, sistemo computer. Seguo io il lavoro, dal sopralluogo alla pubblicazione.',
  activeSince: 2023,
  edition: 'Portfolio 2026 — Ed. 01',

  location: {
    country: 'IT',
    area: 'In tutta Italia, anche da remoto',
  },

  contact: {
    email: 'pzkko@yahoo.com',
    phone: null,
    hours: 'Su appuntamento',
    reply: 'Rispondo entro un giorno lavorativo.',
  },

  legal: {
    piva: null,
    albo: null,
    note: 'Diplomato geometra — non iscritto all’albo',
    owner: 'Alberto Pecchini',
    updated: '2026-10-07',
  },

  social: [],

  availability: {
    open: true,
    label: 'Posso prendere nuovi lavori',
    from: '',
  },

  form: {
    endpoint: '/api/contatti',
    turnstileSiteKey: '',
    subject: 'Richiesta dal sito — ',
    projectTypes: [
      'Rilievo o disegno',
      'Pratica edilizia o catastale',
      'Modello 3D o rendering',
      'Sito web o landing page',
      'Logo o identità visiva',
      'Grafica e stampa',
      'Assistenza informatica',
      'Più cose insieme',
      'Altro',
    ],
    budgets: ['Da definire insieme', 'Fino a 1.000 €', '1.000 — 3.000 €', '3.000 — 6.000 €', 'Oltre 6.000 €'],
  },

}

export const nav = [
  {
    label: 'Portfolio',
    href: '/portfolio/',
    children: [
      { label: 'Tutti i progetti', href: '/portfolio/', note: 'Tutti, con i filtri' },
      ...[
        { key: 'tecnico', label: 'Progetti tecnici', href: '/portfolio/tecnico/', note: 'Rilievi, CAD, pratiche' },
        { key: 'web', label: 'Progetti web', href: '/portfolio/web/', note: 'Siti e interfacce' },
      ].filter((c) => areas[c.key]),
      ...(showSheets ? [{ label: 'Tavole', href: '/portfolio/tavole/', note: 'I disegni, da ingrandire' }] : []),
    ],
  },
  { label: 'Servizi', href: '/servizi/' },
  { label: 'Studio', href: '/studio/' },
  { label: 'Metodo', href: '/metodo/' },
  { label: 'Contatti', href: '/contatti/' },
]

export const cta = { label: 'Parliamone', href: '/contatti/' }

export const closing = {
  title: 'Scrivimi, rispondo io.',
  accent: ['io.'],
  label: 'Scrivimi due righe',
  labelCompact: 'Mandami una email',
  note: `Due righe bastano: cosa ti serve e per quando. ${site.contact.reply}`,
}

export const stats = [
  { key: 'projects', value: null, suffix: '+', label: 'Progetti', note: 'tra tecnico, web e grafica' },
  { key: 'clients', value: 12, suffix: '', label: 'Clienti', note: 'privati, aziende e qualche ente' },
  { key: 'sites', value: null, suffix: '', label: 'Siti online', note: 'fatti da zero, ancora su' },
  { key: 'years', value: null, suffix: '', label: 'Anni di attività', note: 'dal primo tirocinio in ufficio tecnico' },
]



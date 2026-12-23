import { loadSenderProfiles } from '../../strumenti/posta/sorgenti/mittenti.js'
import { getFooter, resolveFooterLogo } from '../../strumenti/posta/sorgenti/firme.js'
import { renderFooterText } from '../../strumenti/posta/sorgenti/firma-html.js'
import { privacyOf } from '../../strumenti/posta/sorgenti/informativa.js'
import { loadEmailTheme } from '../../strumenti/posta/sorgenti/tema.js'
import { iconDataUri } from '../../strumenti/posta/sorgenti/immagini.js'
import { BUTTON_VARIANTS } from '../../strumenti/posta/sorgenti/formattazione.js'
import { GENERATOR_VERSION } from '../../strumenti/posta/sorgenti/percorsi.js'
import { STILI, resolveStyle } from '../../strumenti/posta/sorgenti/stili.js'


const KINDS = {
  gmail: {
    order: 0,
    kind: 'scuola',
    kindLabel: 'Scuola',
    webmail: 'gmail',
    intro: 'Sono Alberto Pecchini, studente al primo anno di Costruzioni e gestione del territorio (L-P01) all’Università di Modena e Reggio Emilia, matricola 223824, iscritto anche all’Università di San Marino per il doppio titolo.',
    tips: [
      'Nell’oggetto metti corso e matricola: «… — L-P01, matricola 223824». La segreteria smista a colpo d’occhio.',
      'Ai docenti si dà del Lei; ai colleghi del voi, con gli indirizzi in Ccn e senza «a presto».',
      'Alla prof.ssa Giacomoni si risponde a chiara@unirsm.sm, non all’indirizzo pubblico.',
      'Una richiesta per email: se sono due cose diverse, meglio due email.',
    ],
  },
  yahoo: {
    order: 1,
    kind: 'personale',
    kindLabel: 'Personale',
    webmail: 'yahoo',
    intro: 'Sono Alberto Pecchini.',
    tips: [
      'Tono libero, ma oggetto chiaro: chi legge decide in due secondi se aprire.',
      'Da qui partono le email a privati e conoscenti.',
    ],
  },
  proton: {
    order: 2,
    kind: 'societa',
    kindLabel: 'Società',
    webmail: 'proton',
    intro: 'Sono Primo Pecchini, della Società Agricola Cascina Fontana S.S.',
    tips: [
      'Ragione sociale sempre per esteso: Società Agricola Cascina Fontana S.S.',
      'Questa è la casella ordinaria: per le comunicazioni che devono avere valore legale si usa la PEC cascinafontana@pec.it.',
      'Lo stile di Primo è breve: «Bonjour Mme …», «ns», congedo «Cdt». Si ritocca la punteggiatura, non il tono.',
    ],
  },
}

export const senders = loadSenderProfiles()
  .profiles.filter((p) => KINDS[p.key])
  .map((p) => {
    const { order, ...kind } = KINDS[p.key]
    const intera = getFooter(p.footerId)
    const footer = intera && JSON.parse(JSON.stringify(intera, (k, v) => (Array.isArray(v) ? v.filter((x) => !(x && typeof x === 'object' && (x.type === 'phone' || /^tel:/.test(x.href || '')))) : v)))
    return {
      key: p.key,
      label: p.label,
      provider: p.provider,
      email: p.email,
      footerId: p.footerId,
      style: resolveStyle(p.style),
      styleLabel: STILI[resolveStyle(p.style)].label,
      name: footer?.name || 'Alberto Pecchini',
      footer,
      logo: resolveFooterLogo(footer),
      signature: footer ? renderFooterText(footer) : p.email,
      privacy: privacyOf(p),
      ...kind,
      order,
    }
  })
  .sort((a, b) => a.order - b.order)


export const emailTheme = loadEmailTheme()

export const emailAssets = Object.fromEntries(
  Object.values(BUTTON_VARIANTS)
    .map((v) => v.icon)
    .filter(Boolean)
    .map((file) => [file, iconDataUri(file)]),
)


export const tones = [
  { key: 'professionale', label: 'Professionale', greeting: 'Gentile', greetingPlain: 'Buongiorno,', closing: 'Cordiali saluti,', formal: true },
  { key: 'formale', label: 'Formale', greeting: 'Gentile', greetingPlain: 'Buongiorno,', closing: 'Cordiali saluti,', formal: true },
  { key: 'cordiale', label: 'Cordiale', greeting: 'Ciao', greetingPlain: 'Buongiorno,', closing: 'Un caro saluto,', formal: false },
  { key: 'informale', label: 'Informale', greeting: 'Ciao', greetingPlain: 'Ciao,', closing: 'A presto,', formal: false },
  { key: 'diretto', label: 'Diretto', greeting: 'Gentile', greetingPlain: 'Buongiorno,', closing: 'Grazie,', formal: true },
]


export const contactGroups = {
  universita: 'Università',
  lavoro: 'Lavoro',
  personale: 'Personale',
  me: 'I miei indirizzi',
}

export const contacts = [
  {
    id: 'lanzoni',
    name: 'Prof. Luca Lanzoni',
    email: 'luca.lanzoni@unimore.it',
    role: 'Presidente del corso di laurea L-P01 · UNIMORE',
    group: 'universita',
    salutation: 'Gentile Prof. Lanzoni',
  },
  {
    id: 'ceccoli',
    name: 'Dott. Francesco Ceccoli',
    email: 'francesco.ceccoli@unirsm.sm',
    role: 'Tecnologo UNIRSM · Teams, aule e credenziali',
    group: 'universita',
    salutation: 'Gentile Dott. Ceccoli',
  },
  {
    id: 'giacomoni',
    name: 'Prof.ssa Chiara Giacomoni',
    email: 'chiara@unirsm.sm',
    role: 'Analisi matematica e geometria · UNIRSM',
    group: 'universita',
    salutation: 'Gentile Professoressa Giacomoni',
    note: 'Risponde da questo indirizzo; quello pubblico è c.giacomoni@unirsm.sm.',
  },
  {
    id: 'venturini',
    name: 'Prof.ssa Marta Venturini',
    email: 'm.venturini2@unirsm.sm',
    role: 'Docente UNIRSM',
    group: 'universita',
    salutation: 'Gentile Professoressa Venturini',
    note: 'Da aggiungere solo con un motivo preciso.',
  },
  {
    id: 'segreteria-ingegneria',
    name: 'Segreteria Studenti Ingegneria',
    email: 'segrstud.ingegneria@unimore.it',
    role: 'Segreteria studenti · Dipartimento di Ingegneria «Enzo Ferrari»',
    group: 'universita',
    salutation: 'Spett.le Segreteria Studenti',
  },
  {
    id: 'segreteria-unirsm',
    name: 'Segreteria Studenti UNIRSM',
    email: 'segreteriastudenti@unirsm.sm',
    role: 'Segreteria studenti UNIRSM · doppio titolo UNIMORE–UNIRSM',
    group: 'universita',
    salutation: 'Gentile Segreteria studenti',
  },
  {
    id: 'me-unimore',
    name: 'Alberto Pecchini — ateneo',
    email: '398893@studenti.unimore.it',
    role: 'Il mio indirizzo di ateneo: in Ccn per tenere copia',
    group: 'me',
  },
  {
    id: 'me-unirsm',
    name: 'Alberto Pecchini — UNIRSM',
    email: 'a.pecchini1@studio.unirsm.sm',
    role: 'Il mio indirizzo UNIRSM, per il doppio titolo',
    group: 'me',
  },
  {
    id: 'me-yahoo',
    name: 'Alberto Pecchini — personale',
    email: 'pzkko@yahoo.com',
    role: 'Il mio indirizzo personale',
    group: 'me',
  },
  {
    id: 'me-proton',
    name: 'Cascina Fontana — società',
    email: 'pecchini@protonmail.com',
    role: 'La casella della società (firma Primo Pecchini)',
    group: 'me',
  },
]

export const emailData = {
  senders,
  tones,
  contacts,
  contactGroups,
  theme: emailTheme,
  assets: emailAssets,
  generatorVersion: GENERATOR_VERSION,
}

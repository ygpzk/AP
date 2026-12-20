// Icone della chat canonical: nessun disegno nuovo e nessun glyph generato.
// `src` e `esiste` vengono dalla fonte unica public/chat/icone.js.
import { esiste, src } from '../chat/icone.js'

const asset = (name) => esiste(name) ? src(name) : ''
const imageUrl = (url) => `<img class="pixel-icon" src="${url}" alt="" aria-hidden="true" draggable="false">`

// Foto reali dei prodotti, PNG RGBA 32×32 con sfondo trasparente.
// Autori, licenze e URL originali: activity/device-image-sources.json.
const DEVICE = Object.freeze({
  'phone-pro': '/art/dispositivi/iphone-16-pro.png',
  'phone-se': '/art/dispositivi/iphone-se.png',
  desktop: '/art/dispositivi/pc.png',
  printer: '/art/dispositivi/epson.png',
  tv: '/art/dispositivi/lg.png',
})
const deviceImageUrl = (url) => `<img class="pixel-icon device-photo" src="${url}" alt="" aria-hidden="true" draggable="false" width="40" height="40">`

export function deviceIcon(kind) {
  return deviceImageUrl(DEVICE[kind] || DEVICE.desktop)
}

// Chiavi dei progetti del sito e dei loro equivalenti nel cercapersone.
const APP = Object.freeze({
  zero: 'zero',
  giochini: 'roulette',
  serranda: 'neon',
  synesthesia: 'app-profilo',
  matricios: 'pzkkonet',
  direttaos: 'app-pzkstore',
  lezioni: 'app-quest',
  parole: 'app-chat',
  trivia: 'quiz',
  angoli: 'livello',
  pzkmaps: 'citofono',
  virtual: 'app-virtual',
  miniera: 'mina',
  borsa: 'app-banca',
  conversioni: 'app-conversioni',
  calcolatrice: 'app-calcolatrice',
  compilatore: 'app-compilatore',
  cucina: 'app-cucina',
  rapina: 'app-rapina',
  synth: 'fulmine',
  batteria: 'xp',
  theremin: 'cuffie',
  spettro: 'fuoco',
  specchio: 'app-foto',
  sabbia: 'farina',
  plotter: 'penne-bic',
  livella: 'orologio',
  dettatura: 'si',
  tavolozza: 'ciao-px',
  wrapped: 'app-zaino',
  email: 'petizione',
  pulizia: 'cartaccia',
})

// Nomi dei processi Windows più comuni: restano icone reali, non segnaposto.
const PROCESS = Object.freeze({
  code: 'app-compilatore',
  vscode: 'app-compilatore',
  'visual-studio-code': 'app-compilatore',
  notepad: 'manuale-landini',
  explorer: 'zaino',
  powershell: 'tombino',
  cmd: 'tombino',
  chrome: 'app-home',
  chromium: 'app-home',
  firefox: 'app-foto',
  msedge: 'app-shop',
})

// Solo asset già presenti in #chat per le app non presenti nella mappa.
const FALLBACK = Object.freeze([
  'app-home', 'app-shop', 'app-sfide', 'app-giocatori', 'app-quiz',
  'app-account', 'app-lavatrice', 'app-decifratore', 'zaino', 'chiavetta',
  'wallet-pzk', 'portafoglio', 'eastpak', 'bonsai', 'stufa', 'pzk-kola',
])

function hash(value) {
  let result = 2166136261
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619)
  return result >>> 0
}

export function appIconUrl(id = 'app') {
  const key = String(id || 'app').toLowerCase()
  const name = PROCESS[key] || APP[key] || FALLBACK[hash(key) % FALLBACK.length]
  return asset(name) || asset('app-home')
}

export function appIconMarkup(id = 'app') {
  return imageUrl(appIconUrl(id))
}

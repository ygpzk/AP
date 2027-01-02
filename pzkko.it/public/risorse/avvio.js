import { CONFIG, COLLECTIBLES, GAMES, NAME_FONTS, SOCIALS, PERSONAL_SOCIALS, PROJECTS, TOOLS, LANGS } from './impostazioni.js'
import { I18N, LINGUE, caricaLingua } from './lingue.js'
import { ICONS } from './icone.js'
import { MEDIA } from './immagini.js'
import { mountFrame, mountParallax, mountEffect } from './effetti.js'
import { inScrollActive, quandoFerma } from './pausa-scorrimento.js'
import * as chiSono from './chisono.js'
import { monta as montaAdesso } from './adesso-dal-vivo.js'
import { provare } from './provare.js'
import { avvia as avviaMiniature } from './miniature/indice.js'
import { creaStato, MIN_VISIBILE_MS } from './stato-ui.js'
import { installaFallbackImmagini } from './media-fallback.js'
avviaMiniature()
installaFallbackImmagini()

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const store = {
  get: (k) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch {} },
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches
const wide = matchMedia('(min-width: 900px)')
const conn = navigator.connection
const heavy = !reduced && !conn?.saveData && !/(^|-)[23]g$/.test(conn?.effectiveType || '')
const ID = CONFIG.discordId
const CDN = 'https://cdn.discordapp.com'

const svg = (d, { s = 18, fill = false, w = 2 } = {}) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" ${fill ? 'fill="currentColor"' : `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`} aria-hidden="true">${d}</svg>`
const I = {
  chat: svg('<path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.6 1.3 4.9 3.4 6.5L4.6 21.4a.6.6 0 0 0 .8.7l3.9-1.6c.9.2 1.8.3 2.7.3 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/>', { fill: true }),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.100l1.700-1.700"/>'),
  dots: svg('<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>', { fill: true }),
  globe: svg('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>', { s: 16 }),
  ext: svg('<path d="M7 17 17 7M9 7h8v8"/>', { s: 14, w: 2.2 }),
  sun: svg('<circle cx="12" cy="12" r="4.5"/><path d="M12 1.500v2.500M12 20v2.500M4.600 4.600l1.800 1.800M17.600 17.600l1.800 1.800M1.500 12H4M20 12h2.500M4.600 19.400l1.800-1.800M17.600 6.400l1.800-1.800"/>', { s: 16 }),
  moon: svg('<path d="M20.700 14.600A8.600 8.600 0 0 1 9.400 3.300a9 9 0 1 0 11.300 11.300z"/>', { s: 16, fill: true }),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', { w: 2.4 }),
  left: svg('<path d="m15 6-6 6 6 6"/>', { s: 20, w: 2.4 }),
  right: svg('<path d="m9 6 6 6-6 6"/>', { s: 20, w: 2.4 }),
  check: svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>', { s: 16, w: 2.6 }),
  ok: svg('<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.400 14.200-4-4 1.500-1.500 2.500 2.500 5.400-5.400 1.500 1.500z"/>', { s: 14, fill: true }),
  play: svg('<path d="M7 4.500v15l13-7.500z"/>', { s: 12, fill: true }),
  image: svg('<rect x="3" y="4" width="18" height="16" rx="2.500"/><circle cx="9" cy="10" r="1.800"/><path d="m4 18 5.500-5 4 3.500 2.500-2 4 3.500"/>', { s: 12 }),
  star: svg('<path d="m12 2.500 2.900 6.200 6.800.800-5 4.700 1.300 6.700L12 17.600l-6 3.300 1.300-6.700-5-4.700 6.800-.800z"/>', { s: 14, fill: true }),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.600-3.600"/>', { s: 16, w: 2.4 }),
  desktop: svg('<path d="M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/>', { s: 14, fill: true }),
  web: svg('<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c3 3.200 3 15.800 0 19M12 2.500c-3 3.200-3 15.800 0 19"/>', { s: 14 }),
  mobile: svg('<path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 17a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM7 4v13h10V4z"/>', { s: 14, fill: true }),
  game: svg('<path d="M6 7h12a5 5 0 0 1 4.900 6.020l-.800 4A3.200 3.200 0 0 1 16.400 18.600L14.600 16H9.400l-1.800 2.600a3.200 3.200 0 0 1-5.700-1.580l-.800-4A5 5 0 0 1 6 7zm1 3v1.500H5.500v1.500H7v1.500h1.500V13H10v-1.500H8.500V10H7zm9.500 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm-2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>', { s: 14, fill: true }),
  down: svg('<path d="M12 4v11m0 0-4.500-4.500M12 15l4.500-4.500M5 20h14"/>', { s: 16, w: 2.2 }),
  tool: svg('<path d="M14.700 6.300a4 4 0 0 0-5.200 5.200L3 18l3 3 6.500-6.500a4 4 0 0 0 5.200-5.200l-2.600 2.600-2.100-.500-.500-2.100z"/>', { s: 14 }),
}
I.site = I.web

const hex2rgb = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const rgb2hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t)
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrasto = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
function brandColors(hex, o = {}) {
  const c = hex2rgb(hex), l = lum(c)
  const light = o.light ? `#${o.light}` : l > 0.55 ? rgb2hex(mix(c, [0, 0, 0], 0.32)) : `#${hex}`
  const dark = o.dark ? `#${o.dark}` : l < 0.07 ? '#ffffff' : l < 0.16 ? rgb2hex(mix(c, [255, 255, 255], 0.3)) : `#${hex}`
  return [light, dark]
}
function brand(key, o = {}) {
  const ic = ICONS[key]
  if (!ic) return ''
  const [l, d] = brandColors(ic[0], o)
  const inner = ic[1] ? `<path d="${ic[1]}"/>` : ic[3]
  return `<svg class="bi" style="--icl:${l};--icd:${d}" viewBox="${ic[1] ? '0 0 24 24' : ic[2]}" fill="currentColor" aria-hidden="true">${inner}</svg>`
}
const SOCIAL_PIXEL = new Set(['discord', 'instagram', 'x', 'threads', 'twitch', 'kick', 'steam', 'spotify', 'reddit', 'snapchat', 'github', 'tiktok', 'youtube', 'pinterest', 'soundcloud', 'telegram'])
function socialIcon(s) {
  return SOCIAL_PIXEL.has(s.icon)
    ? `<img class="social-pixel" src="/art/social-pixel/${esc(s.icon)}.png" width="48" height="48" alt="" draggable="false">`
    : brand(s.icon, s)
}

const LANG_KEY = 'pzkko-lang', THEME_KEY = 'pzkko-theme'
const detectLang = () => {
  const saved = store.get(LANG_KEY)
  if (saved && LINGUE.includes(saved)) return saved
  for (const l of navigator.languages || [navigator.language]) { const c = String(l).slice(0, 2).toLowerCase(); if (LINGUE.includes(c)) return c }
  return 'en'
}
let lang = detectLang()
if (!I18N[lang]) await caricaLingua(lang).catch(() => {})
if (!I18N[lang]) lang = 'en'
let theme = window.pzkkoTema?.adesso() || (store.get(THEME_KEY) === 'dark' ? 'dark' : 'light')
const profile = structuredClone(CONFIG.profile)
const fisso = (k) => Array.isArray(profile.fisso) && profile.fisso.includes(k)
const collectibles = structuredClone(COLLECTIBLES)
let presence = null
const liveListeners = new Set()
const t = () => I18N[lang]
const ui = () => t().ui
const VUOTO_PROGETTO = { card: '', full: '', role: '', features: [] }
const projText = (key) => t().projects?.[key] || I18N.en.projects?.[key] || VUOTO_PROGETTO
const locale = () => (LANGS.find((l) => l.code === lang) || LANGS[0]).locale
const cap = (s) => (s && (s[lang] || s.en || s.it)) || ''
const username = () => profile.username
const STUDIO_LABEL = { it: 'Studio', en: 'Studio', es: 'Estudio', fr: 'Studio', de: 'Studio', pt: 'Estúdio', ru: 'Студия', ja: 'スタジオ', zh: '工作室' }
const tabLabel = (k) => ui().tabs[k] || (k === 'studio' ? STUDIO_LABEL[lang] || 'Studio' : k)

const rgb2hsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
const hsl2rgb = ([h, s, l]) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}
const rgb2lab = (c) => {
  const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  const f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116)
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const lab2rgb = ([L, A, B]) => {
  const y = (L + 16) / 116, x = A / 500 + y, z = y - B / 200
  const f = (v) => (v ** 3 > 0.008856 ? v ** 3 : (v - 16 / 116) / 7.787)
  const X = f(x) * 0.95047, Y = f(y), Z = f(z) * 1.08883
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255)
}
function themeVars(p, a, dark) {
  const P = hex2rgb(p), A = hex2rgb(a)
  const ring = dark ? mix(P, [0, 0, 0], 0.6) : mix(P, [255, 255, 255], 0.8)
  let [hi, lo] = lum(P) > lum(A) ? [P, A] : [A, P]
  if (!rgb2hsl(lo)[0]) lo = hi
  const base = rgb2hsl(dark ? hi : lo)
  const purple = base[0] >= 200 && base[0] <= 300
  const tint = hsl2rgb([base[0], 1, purple ? (dark ? 0.8 : 0.25) : dark ? 0.95 : 0.15])
  const mid = rgb2hsl(lab2rgb(mix(rgb2lab(P), rgb2lab(A), 0.5)).map((v) => Math.max(0, Math.min(255, v))))
  const modal = hsl2rgb([mid[0], Math.min(mid[1], 0.5), dark ? Math.min(mid[2], 0.1) : Math.max(mid[2], 0.86)])
  const isMine = p.toLowerCase() === '#ccff00'
  const ph = rgb2hsl(P)
  const btn = isMine ? hex2rgb(dark ? '#5c7a52' : '#79966f') : hsl2rgb([ph[0], Math.min(ph[1], 0.24), dark ? 0.4 : 0.46])
  const btnText = contrasto(btn, [255, 255, 255]) >= 4.5 ? '#ffffff' : '#000000'
  return { ring: rgb2hex(ring), tint: rgb2hex(tint), modal: rgb2hex(modal), btn: rgb2hex(btn), btnText }
}
function applyTheme() {
  const root = document.documentElement
  root.dataset.theme = theme
  const [p, a] = profile.theme
  const v = themeVars(p, a, theme === 'dark')
  root.style.setProperty('--p', p)
  root.style.setProperty('--a', a)
  root.style.setProperty('--ring', v.ring)
  root.style.setProperty('--tint', v.tint)
  root.style.setProperty('--modal-bg', v.modal)
  root.style.setProperty('--btn', v.btn)
  root.style.setProperty('--btn-text', v.btnText)
  $('meta[name=theme-color]')?.setAttribute('content', v.ring)
  const b = $('#theme-btn')
  b.innerHTML = theme === 'dark' ? I.sun : I.moon
  b.setAttribute('aria-label', theme === 'dark' ? ui().theme.light : ui().theme.dark)
  b.title = b.getAttribute('aria-label')
}

const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}` }
const sinceDate = () => new Date(Number((BigInt(ID) >> 22n) + 1420070400000n))
const STATUS_COLOR = { online: '#23a55a', idle: '#f0b232', dnd: '#f23f43', offline: '#80848e' }
function statusSvg(st) {
  const ring = 'var(--ring)'
  return `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="${ring}"/><circle cx="15" cy="15" r="10" fill="${STATUS_COLOR[st] ?? STATUS_COLOR.offline}"/>${st === 'idle' ? `<circle cx="10.5" cy="10.5" r="6.5" fill="${ring}"/>` : ''}${st === 'dnd' ? `<rect x="8.5" y="13" width="13" height="4" rx="2" fill="${ring}"/>` : ''}${st === 'offline' ? `<circle cx="15" cy="15" r="4.5" fill="${ring}"/>` : ''}</svg>`
}
const CARICAMENTO = {
  it: {
    apro: 'Apro…', riprova: 'Riprova',
    erroreApri: 'Non si è aperto: controlla la connessione e riprova.',
    caricoChat: 'Carico la chat…', erroreChat: 'La chat non si è caricata. Controlla la connessione e riprova.',
    caricoStudio: 'Accendo lo studio…', erroreStudio: 'Lo studio non si è acceso. Controlla la connessione e riprova.',
    caricoWidget: 'Carico i widget di Discord…', erroreWidget: 'I widget di Discord non si sono caricati.',
    caricoRiquadro: 'Carico il riquadro…', erroreRiquadro: 'Il riquadro non si è caricato.',
    caricoLingua: 'Carico la lingua…', linguaErrore: 'Non riesco a caricare questa lingua.',
    nessunRisultato: (q) => `Nessun risultato per «${q}»`, svuota: 'Svuota',
    risultati: (n) => (n === 1 ? '1 risultato' : `${n} risultati`),
    riproduci: 'Riproduci', caricoApp: 'Carico la pagina…', aproPortafoglio: 'Apro il portafoglio…',
  },
  en: {
    apro: 'Opening…', riprova: 'Try again',
    erroreApri: 'It did not open: check your connection and try again.',
    caricoChat: 'Loading chat…', erroreChat: 'Chat did not load. Check your connection and try again.',
    caricoStudio: 'Waking the studio up…', erroreStudio: 'The studio did not start. Check your connection and try again.',
    caricoWidget: 'Loading Discord widgets…', erroreWidget: 'Discord widgets did not load.',
    caricoRiquadro: 'Loading this card…', erroreRiquadro: 'This card did not load.',
    caricoLingua: 'Loading language…', linguaErrore: 'I could not load this language.',
    nessunRisultato: (q) => `No results for “${q}”`, svuota: 'Clear',
    risultati: (n) => (n === 1 ? '1 result' : `${n} results`),
    riproduci: 'Play', caricoApp: 'Loading page…', aproPortafoglio: 'Opening wallet…',
  },
}
const car = () => CARICAMENTO[lang] || CARICAMENTO.en

let toastTimer, toastAzione = null
function nascondiToast() {
  const el = $('#toast')
  el?.classList.remove('is-on', 'is-errore')
  toastAzione = null
}
function toast(msg, { errore = false, azione = null, durata = null } = {}) {
  const el = $('#toast')
  if (!el) return
  el.innerHTML = `<b aria-hidden="true">${errore ? '!' : '✓'}</b><span>${esc(msg)}</span>${azione ? `<button type="button" class="toast__azione" data-toast-azione>${esc(azione.etichetta)}</button>` : ''}`
  el.classList.toggle('is-errore', errore)
  toastAzione = azione?.onClick || null
  el.classList.add('is-on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(nascondiToast, durata ?? (errore ? (azione ? 9000 : 3200) : 1700))
}
function toastErrore(msg, riprova, etichetta = car().riprova) {
  toast(msg, { errore: true, azione: typeof riprova === 'function' ? { etichetta, onClick: riprova } : null })
}
$('#toast')?.addEventListener('click', (e) => {
  if (!e.target.closest('[data-toast-azione]')) return
  const f = toastAzione
  nascondiToast()
  f?.()
})

// Anteprima minima solo se l'apertura supera ~150 ms; il pulsante resta subito "Apro…".
let attesaVoloEl = null, attesaVoloTimer = 0
function fermaAttesaVolo() {
  clearTimeout(attesaVoloTimer)
  attesaVoloEl?.classList.remove('is-on')
}
function mostraAttesaVolo(testo) {
  clearTimeout(attesaVoloTimer)
  attesaVoloTimer = setTimeout(() => {
    if (!attesaVoloEl) {
      attesaVoloEl = document.createElement('div')
      attesaVoloEl.id = 'attesa-volo'
      attesaVoloEl.className = 'attesa-volo'
      attesaVoloEl.setAttribute('role', 'status')
      attesaVoloEl.setAttribute('aria-live', 'polite')
      document.body.append(attesaVoloEl)
    }
    attesaVoloEl.textContent = testo
    attesaVoloEl.classList.add('is-on')
  }, MIN_VISIBILE_MS)
}
function segnaAzione(trigger, testo = car().apro) {
  const bersaglio = trigger instanceof Element ? trigger : null
  const controllo = bersaglio?.closest?.('button, a, [role="button"]') || null
  const nodo = controllo || bersaglio
  let salvato = null
  if (nodo) {
    salvato = {
      html: controllo ? controllo.innerHTML : null,
      busy: nodo.getAttribute('aria-busy'),
      disabilitato: controllo && 'disabled' in controllo ? controllo.disabled : null,
      attesa: nodo.classList.contains('is-attesa'),
    }
    nodo.classList.add('is-attesa')
    nodo.setAttribute('aria-busy', 'true')
    if (controllo) {
      if ('disabled' in controllo) controllo.disabled = true
      controllo.innerHTML = `<span class="loading-status is-attesa" role="status" aria-live="polite">${esc(testo)}</span>`
    }
  }
  mostraAttesaVolo(testo)
  let finito = false
  return {
    fine() {
      if (finito) return
      finito = true
      fermaAttesaVolo()
      if (!nodo?.isConnected || !salvato) return
      nodo.classList.toggle('is-attesa', salvato.attesa)
      if (salvato.busy == null) nodo.removeAttribute('aria-busy')
      else nodo.setAttribute('aria-busy', salvato.busy)
      if (controllo) {
        controllo.innerHTML = salvato.html
        if ('disabled' in controllo) controllo.disabled = salvato.disabilitato
      }
    },
  }
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text) } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text })
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch {} ta.remove()
  }
  toast(ui().copied)
}
function assetUrl(act, key) {
  const a = act.assets?.[key]
  if (!a) return null
  if (a.startsWith('mp:')) return `https://media.discordapp.net/${a.slice(3)}`
  if (a.startsWith('spotify:')) return `https://i.scdn.co/image/${a.slice(8)}`
  if (act.application_id && /^\d+$/.test(a)) return `${CDN}/app-assets/${act.application_id}/${a}.png`
  return null
}
const swap = (fn) => {
  if (!document.startViewTransition || reduced) { fn(); return null }
  const tr = document.startViewTransition(fn)
  tr.finished?.catch(() => {})
  tr.ready?.catch(() => {})
  return tr
}
const emojiHtml = (e, size = 32) => (e ? (e.id && /^\d+$/.test(e.id) ? `<img src="${CDN}/emojis/${e.id}.${e.animated ? 'gif' : 'png'}?size=${size}" alt="${esc(e.name)}">` : esc(e.name)) : '')

const shown = {}
let badgesOpen = false, badgeSeq = 0, badgeAnimations = []
function setImg(el, key, url) {
  if (shown[key] === url) return false
  shown[key] = url
  el.src = url
  return true
}
function renderBanner() {
  const h = profile.banner, banner = $('#banner'), amb = $('#ambient')
  banner.parentElement.style.background = profile.bannerColor || '#110f10'
  if (fisso('banner') && profile.bannerSrc) {
    banner.hidden = false
    if (shown.bannerHash === profile.bannerSrc) return
    shown.bannerHash = profile.bannerSrc
    banner.src = profile.bannerSrc
    amb.onload = () => amb.classList.add('is-on')
    amb.src = profile.bannerSrc.replace(/\.webp$/, '-300.webp')
    return
  }
  if (!h || !/^[a-z0-9_]+$/i.test(h)) { banner.hidden = true; amb.classList.remove('is-on'); shown.bannerHash = null; return }
  banner.hidden = false
  if (shown.bannerHash === h) return
  shown.bannerHash = h
  const base = `${CDN}/banners/${ID}/${h}.webp`
  banner.src = `${base}?size=600`
  if (h.startsWith('a_') && heavy) {
    const anim = `${base}?size=${wide.matches ? 480 : 300}&animated=true`
    const pre = new Image()
    pre.onload = () => { if (shown.bannerHash === h) banner.src = anim }
    const go = () => { pre.src = anim }
    if (document.readyState === 'complete') setTimeout(go, 600); else addEventListener('load', () => setTimeout(go, 600), { once: true })
  }
  amb.onload = () => amb.classList.add('is-on')
  amb.src = `${base}?size=300`
}
function renderAvatar() {
  const u = presence?.discord_user
  const av = u?.avatar ?? profile.avatar
  const ok = av && /^[a-z0-9_]+$/i.test(av)
  const mio = fisso('avatar') && profile.avatarSrc
  const url = mio || (ok ? `${CDN}/avatars/${ID}/${av}.webp?size=256${av.startsWith('a_') && heavy ? '&animated=true' : ''}` : '/ritratto.png')
  setImg($('#avatar'), 'avatar', url)
  if (mio) setFavicon(mio.replace(/\.webp$/, '-64.png'))
  else if (u && ok) setFavicon(`${CDN}/avatars/${ID}/${av}.png?size=64`)
  const deco = u && !fisso('decoration') ? u.avatar_decoration_data?.asset : profile.decoration
  const el = $('#deco')
  if (!deco || !/^[a-z0-9_]+$/i.test(deco)) { el.hidden = true; shown.deco = null; return }
  if (shown.deco === deco) return
  shown.deco = deco
  el.hidden = false
  el.src = `${CDN}/avatar-decoration-presets/${deco}.png?size=240&passthrough=false`
  if (deco.startsWith('a_') && heavy) {
    const anim = `${CDN}/avatar-decoration-presets/${deco}.webp?size=160&animated=true`
    const pre = new Image()
    pre.onload = () => { if (shown.deco === deco) el.src = anim }
    setTimeout(() => { pre.src = anim }, 1500)
  }
}
function renderName() {
  const u = presence?.discord_user, el = $('#dname')
  el.textContent = profile.displayName
  const st = u?.display_name_styles ?? profile.nameStyle
  const f = NAME_FONTS[st?.font_id]
  if (f) {
    el.dataset.font = f[0]
    el.style.setProperty('--dn-font', `"${f[0]}"`)
    el.style.setProperty('--dn-weight', f[1])
    el.style.setProperty('--dn-space', f[2])
  } else delete el.dataset.font
  const c = (st?.colors || []).map((n) => '#' + Number(n).toString(16).padStart(6, '0'))
  const s = el.style
  s.color = s.backgroundImage = s.textShadow = s.webkitBackgroundClip = s.backgroundClip = ''
  if (c.length) {
    if (st.effect_id === 2 && c[1]) { s.backgroundImage = `linear-gradient(90deg, ${c[0]}, ${c[1]})`; s.webkitBackgroundClip = s.backgroundClip = 'text'; s.color = 'transparent' }
    else {
      s.color = c[0]
      if (st.effect_id === 3) s.textShadow = `0 0 6px ${c[0]}, 0 0 14px ${c[1] || c[0]}`
      else if (st.effect_id === 4 || st.effect_id === 5) s.textShadow = `2px 2px 0 ${c[1] || 'rgba(0,0,0,.35)'}`
      else if (st.effect_id === 6) s.textShadow = `0 0 12px ${c[1] || c[0]}`
    }
  }
  return f
}
const CONN = {
  domain: (c) => ({ url: `https://${c.name}`, icon: null }),
  github: (c) => ({ url: `https://github.com/${c.name}`, icon: 'github' }),
  steam: (c) => ({ url: `https://steamcommunity.com/profiles/${c.id}`, icon: 'steam' }),
  twitch: (c) => ({ url: `https://www.twitch.tv/${c.name}`, icon: 'twitch' }),
  youtube: (c) => ({ url: `https://www.youtube.com/channel/${c.id}`, icon: 'youtube' }),
  twitter: (c) => ({ url: `https://x.com/${c.name}`, icon: 'x' }),
  reddit: (c) => ({ url: `https://www.reddit.com/user/${c.name}`, icon: 'reddit' }),
  spotify: (c) => ({ url: `https://open.spotify.com/user/${c.id}`, icon: 'spotify' }),
  tiktok: (c) => ({ url: `https://www.tiktok.com/@${c.name}`, icon: 'tiktok' }),
  instagram: (c) => ({ url: `https://www.instagram.com/${c.name}`, icon: 'instagram' }),
}
function renderCard() {
  const u = presence?.discord_user
  const p = profile
  renderBanner()
  renderAvatar()
  renderName()
  const st = presence?.discord_status || 'offline'
  $('#status').innerHTML = statusSvg(st)
  $('#status').title = t().status[st]
  $('#avatar-box').setAttribute('aria-label', `${p.displayName}, ${t().status[st]}`)
  const custom = presence?.activities?.find((x) => x.type === 4)
  const bubble = $('#bubble')
  if (custom && (custom.state || custom.emoji)) {
    const emo = emojiHtml(custom.emoji)
    $('.bubble__text', bubble).innerHTML = `${emo}${emo && custom.state ? ' ' : ''}${esc(custom.state ?? '')}`
    bubble.hidden = false
  } else bubble.hidden = true
  $('#uname').textContent = p.username
  const pr = $('#pron')
  if (pr) { pr.textContent = p.pronouns || ''; pr.hidden = !p.pronouns }
  const g = u?.primary_guild?.identity_enabled ? { tag: u.primary_guild.tag, id: u.primary_guild.identity_guild_id, badge: u.primary_guild.badge } : (u ? null : p.guild)
  const gt = $('#gtag')
  if (g?.tag) { gt.innerHTML = `${g.badge && /^[a-z0-9_]+$/i.test(g.badge) && /^\d+$/.test(g.id) ? `<img src="${CDN}/clan-badges/${g.id}/${g.badge}.png?size=32" alt="">` : ''}${esc(g.tag)}`; gt.hidden = false } else gt.hidden = true
  const badges = p.badges.filter((b) => /^[a-z0-9_]+$/i.test(b.icon || ''))
  const badgeHtml = (b) => {
    const img = `<img src="${CDN}/badge-icons/${b.icon}.png" alt="${esc(b.description)}" width="22" height="22" draggable="false">`
    return b.link && /^https:\/\//.test(b.link) ? `<a href="${esc(b.link)}" target="_blank" rel="noopener noreferrer" title="${esc(b.description)}">${img}</a>` : `<span tabindex="0" role="img" aria-label="${esc(b.description)}" title="${esc(b.description)}">${img}</span>`
  }
  const altriBadge = badges.slice(6), piuBadge = cap({ it: 'Mostra altri badge', en: 'Show more badges' }), menoBadge = cap({ it: 'Nascondi altri badge', en: 'Show fewer badges' })
  if (!altriBadge.length) badgesOpen = false
  const toggleTesto = `+${altriBadge.length}`, toggleTitolo = badgesOpen ? menoBadge : piuBadge
  const istruzioniBadge = cap({ it: 'Altri badge. Premi Esc o clicca fuori per chiudere', en: 'More badges. Press Escape or click outside to close' })
  $('#badges').innerHTML = badges.slice(0, 6).map(badgeHtml).join('') + (altriBadge.length ? `<button type="button" class="badges__more" data-badges-more data-more="${esc(piuBadge)}" data-less="${esc(menoBadge)}" aria-expanded="${badgesOpen}" aria-controls="badges-rest" title="${esc(toggleTitolo)}" ${badgesOpen ? 'hidden' : ''}>${toggleTesto}</button><span class="badges__rest" id="badges-rest" role="group" aria-label="${esc(istruzioniBadge)}" ${badgesOpen ? '' : 'hidden'}>${altriBadge.map(badgeHtml).join('')}</span>` : '')
  $('#badges').hidden = !badges.length
  $('#since').textContent = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(sinceDate())
  $('#social-icons').innerHTML = [...SOCIALS, ...PERSONAL_SOCIALS].filter((s) => s.key !== 'discord').map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer me" title="${esc(`${s.name} · ${s.handle}`)}" aria-label="${esc(`${s.name} ${s.handle}`)}">${socialIcon(s)}</a>`).join('')
  renderCardActivity()
}
function chiudiBadge(riportaFocus = false) {
  if (!badgesOpen) return
  const b = $('[data-badges-more]'), rest = $('#badges-rest')
  if (!b || !rest) { badgesOpen = false; return }
  const seq = ++badgeSeq
  badgesOpen = false
  badgeAnimations.forEach((a) => a.cancel())
  badgeAnimations = []
  b.setAttribute('aria-expanded', 'false')
  b.title = b.dataset.more
  const finito = () => {
    if (seq !== badgeSeq || badgesOpen) return
    badgeAnimations.forEach((a) => a.cancel())
    badgeAnimations = []
    rest.hidden = true
    b.hidden = false
    b.textContent = `+${rest.children.length}`
    if (riportaFocus) b.focus({ preventScroll: true })
  }
  if (reduced || typeof rest.animate !== 'function') { finito(); return }
  badgeAnimations = [...rest.children].map((el, i) => el.animate([
    { opacity: 1, transform: 'translateY(0) scale(1)' },
    { opacity: 0, transform: 'translateY(-4px) scale(.8)' },
  ], { duration: 180, delay: i * 30, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' }))
  Promise.allSettled(badgeAnimations.map((a) => a.finished)).then(finito)
}
$('#badges').addEventListener('click', (e) => {
  const b = e.target.closest('[data-badges-more]'), rest = $('#badges-rest')
  if (!b || !rest || badgesOpen) return
  const seq = ++badgeSeq
  badgesOpen = true
  badgeAnimations.forEach((a) => a.cancel())
  badgeAnimations = []
  b.setAttribute('aria-expanded', 'true')
  b.title = b.dataset.less
  b.hidden = true
  rest.hidden = false
  const items = [...rest.children]
  if (!reduced && typeof rest.animate === 'function') {
    badgeAnimations = items.map((el, i) => el.animate([
      { opacity: 0, transform: 'translateY(-6px) scale(.72)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 260, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
  }
  requestAnimationFrame(() => {
    if (seq === badgeSeq && badgesOpen) rest.querySelector('a, [tabindex]')?.focus({ preventScroll: true })
  })
})
document.addEventListener('pointerdown', (e) => {
  if (badgesOpen && !e.target.closest('#badges')) chiudiBadge(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && badgesOpen) { e.preventDefault(); chiudiBadge(true) }
})
$('#bubble').addEventListener('click', (e) => e.currentTarget.classList.toggle('is-open'))

let faviconSet = ''
function setFavicon(url) {
  if (faviconSet === url) return
  faviconSet = url
  for (const l of $$('link[rel~="icon"]')) l.remove()
  const l = document.createElement('link')
  l.rel = 'icon'
  l.type = 'image/png'
  l.href = url
  document.head.appendChild(l)
}

const VTX = {
  it: { app: 'Aperte sul PC', su: 'in primo piano', luogo: { ufficio: 'in ufficio', giro: 'in giro per il mondo' } },
  en: { app: 'Open on my PC', su: 'in the foreground', luogo: { ufficio: 'at the office', giro: 'somewhere in the world' } },
  es: { app: 'Abiertas en el PC', su: 'en primer plano', luogo: { ufficio: 'en la oficina', giro: 'por el mundo' } },
  fr: { app: 'Ouvertes sur le PC', su: 'au premier plan', luogo: { ufficio: 'au bureau', giro: 'quelque part dans le monde' } },
  de: { app: 'Offen am PC', su: 'im Vordergrund', luogo: { ufficio: 'im Büro', giro: 'irgendwo auf der Welt' } },
  pt: { app: 'Abertas no PC', su: 'em primeiro plano', luogo: { ufficio: 'no escritório', giro: 'pelo mundo fora' } },
  ru: { app: 'Открыто на ПК', su: 'на переднем плане', luogo: { ufficio: 'в офисе', giro: 'где-то в мире' } },
  ja: { app: 'PCで開いているアプリ', su: '最前面', luogo: { ufficio: 'オフィスにいます', giro: '世界のどこか' } },
  zh: { app: '电脑上打开的应用', su: '在最前面', luogo: { ufficio: '在办公室', giro: '在世界某处' } },
}
const vtx = () => VTX[lang] || VTX.en
function activityOptions(view) {
  return {
    lang,
    brand,
    view, assetUrl,
    presence: () => presence,
    onPresence: (fn) => { liveListeners.add(fn); return () => liveListeners.delete(fn) },
    testi: () => ({ status: t().status, act: ui().act }),
  }
}
let cardActivityHost = null, cardActivityLang = '', stopCardActivity = null
function renderCardActivity() {
  const root = $('#card-activity')
  if (!root) return
  if (cardActivityHost !== root || cardActivityLang !== lang) {
    stopCardActivity?.()
    stopCardActivity = null
    cardActivityHost = root
    cardActivityLang = lang
    stopCardActivity = montaAdesso(root, activityOptions('compact'))
  }
}

const rolesHtml = (list) => `<div class="roles">${list.map(([name, ic]) => `<span class="role">${ICONS[ic] ? brand(ic) : `<i style="--c:${esc(ic || 'var(--muted)')}"></i>`}${esc(name)}</span>`).join('')}</div>`
const archived = (p) => !p.url && !p.code && !p.download && !p.play
function mediaHtml(p, { eager = false, chips = true, video = true } = {}) {
  const m = MEDIA[p.key], n = m?.shots.length || 0
  const [c1, c2, font, pat] = p.art || ['#9d00ff', '#2a0047', 'Pricedown', 'punti']
  const ink = lum(hex2rgb(c1)) > 0.45 ? '#141414' : '#ffffff'
  return `<span class="art" data-mini="${esc(p.key)}" data-pat="${esc(pat)}" style="--c1:${esc(c1)};--c2:${esc(c2)};--ink:${ink};--af:'${esc(font)}';--fs:${Math.min(11.5, 104 / Math.max(...p.title.split(' ').map((w) => w.length))).toFixed(1)}cqw">
      <span class="art__title">${esc(p.title)}</span>
      ${m ? `<span class="art__shot"><img src="${esc(m.cover)}" alt="" width="1280" height="720" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false">${m.video && video ? `<video muted loop playsinline preload="none" disableremoteplayback data-src="${esc(m.video.src)}" aria-hidden="true" tabindex="-1"></video>` : ''}</span>` : ''}
    </span>
    ${chips ? `<span class="chip chip--tl">${I[p.kind] || ''}${esc(ui().kind[p.kind] || '')}</span>${m && (m.video || n) ? `<span class="chip chip--br">${m.video ? `${I.play}${clock(m.video.seconds * 1000)}` : ''}${m.video && n ? ' · ' : ''}${n ? `${I.image}${n}` : ''}</span>` : ''}` : ''}`
}
function playHtml(p, all = false) {
  if (!p.play) return ''
  const u = ui(), verb = p.kind === 'game' ? u.play : u.open
  const one = ([label, href], i) => `<button type="button" class="btn ${i === 0 ? 'btn--msg' : 'btn--ghost'}" data-app="${esc(href)}" data-app-title="${esc(label)}">${i === 0 || !all ? I.play.replace('width="12" height="12"', 'width="14" height="14"') : ''}${esc(all && p.play.length > 1 ? label : verb)}</button>`
  return (all ? p.play : p.play.slice(0, 1)).map(one).join('')
}
function linksHtml(p, primary = false) {
  const u = ui()
  return `${p.url ? `<a class="btn ${primary && !p.play ? 'btn--msg' : 'btn--ghost'}" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(u.open)} ${I.ext}</a>` : ''}${p.download ? `<a class="btn ${primary && !p.url && !p.play ? 'btn--msg' : 'btn--ghost'}" href="${esc(p.download)}" rel="noopener noreferrer">${I.down}${esc(u.download)}</a>` : ''}${p.code ? `<a class="btn btn--ghost" href="${esc(p.code)}" target="_blank" rel="noopener noreferrer">${brand('github', { dark: 'ffffff' }).replace('<svg ', '<svg width="16" height="16" ')}${esc(u.code)}</a>` : ''}`
}
const SPOT = {
  it: { titolo: 'da provare', voce: 'girano tutte qui dentro, senza scaricare niente', tessera: (a, b) => `la tua tessera: ${a} su ${b}`, piena: 'tessera piena: le hai provate tutte!', provata: 'provata', nuovo: 'nuovo', dopo: 'ti è piaciuto? prova anche', mai: 'non l’hai ancora provato', giorno: 'l’app del giorno', cose: 'cos’è', altre: 'prova anche', subito: 'Gioca subito', chiudi: 'Chiudi', annuncio: 'Annuncio', indietro: 'indietro', avanti: 'avanti', appNova: 'nuova app', cambia: 'cambia app (frecce o trascina)', notaMai: 'mai aperta', notaPreferita: 'la tua preferita', notaOggi: 'l’ultima volta oggi', notaIeri: 'l’ultima volta ieri', notaUna: 'provata una volta', notaVolte: (n) => `provata ${n} volte` },
  en: { titolo: 'try these', voce: 'they all run right here, nothing to download', tessera: (a, b) => `your card: ${a} of ${b}`, piena: 'card full: you tried them all!', provata: 'tried', nuovo: 'new', dopo: 'liked it? try this next', mai: 'you haven’t tried this yet', giorno: 'app of the day', cose: 'what is it', altre: 'try also', subito: 'Play now', chiudi: 'Close', annuncio: 'Ad', indietro: 'back', avanti: 'next', appNova: 'new app', cambia: 'switch app (arrows or swipe)', notaMai: 'never opened', notaPreferita: 'your favourite', notaOggi: 'last time today', notaIeri: 'last time yesterday', notaUna: 'tried once', notaVolte: (n) => `tried ${n} times` },
}
const spot = () => SPOT[lang] || SPOT.en
const PROVATE_KEY = 'pzkko-provate'
const APPS = PROJECTS.filter((p) => p.play?.length && p.key !== 'direttaos')
const provate = () => { try { const v = JSON.parse(store.get(PROVATE_KEY) || '[]'); return new Set(Array.isArray(v) ? v : []) } catch { return new Set() } }
const provata = (p, s = provate()) => (p.play || []).some(([, h]) => s.has(h))
const isNew = (p) => !!p.nuovo && Date.now() - Date.parse(p.nuovo) < 21 * 864e5
const appDi = (target) => APPS.filter((p) => p.play.some(([, h]) => h === target)).map((p) => p.key)
const APP_STATS_KEY = 'pzkko-app-stats'
function statApp(p) {
  let st = {}
  try { st = JSON.parse(store.get(APP_STATS_KEY) || '{}') || {} } catch {}
  let n = 0, at = 0, ms = 0
  for (const [, h] of p.play || []) { const e = st[h]; if (e) { n += e.n || 0; at = Math.max(at, e.at || 0); ms += e.ms || 0 } }
  return { n, at, ms }
}
function notaUso(n, giorni) {
  const u = spot()
  if (n === 0) return u.notaMai
  if (n >= 5) return u.notaPreferita
  if (giorni === 0) return u.notaOggi
  if (giorni === 1) return u.notaIeri
  if (n === 1) return u.notaUna
  return u.notaVolte(n)
}
function segna(target) {
  provare.aperta(target)
  const s = provate()
  if (s.has(target)) return
  s.add(target)
  store.set(PROVATE_KEY, JSON.stringify([...s].slice(-80)))
}
const seme = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
function daProvare(n = 4, tranne = []) {
  const s = provate(), giorno = Math.floor(Date.now() / 864e5)
  const peso = (p) => (provata(p, s) ? 3 : isNew(p) ? 0 : 1) * 2 ** 32 + seme(`${p.key}${giorno}`)
  return APPS.filter((p) => !tranne.includes(p.key)).sort((a, b) => peso(a) - peso(b)).slice(0, n)
}
const verbo = (p) => (p.kind === 'game' ? ui().play : ui().open)
function lancia(target, titolo = '', trigger = null) { if (target.startsWith('qui:')) return openHere(target.slice(4), { trigger }); return openApp(target, titolo, trigger) }
const stampHtml = (p, s) => (provata(p, s) ? `<span class="timbro timbro--fatto">${esc(spot().provata)} ✓</span>` : isNew(p) ? `<span class="timbro timbro--nuovo">${esc(spot().nuovo)}</span>` : '')
function flyerHtml(p, i = 0, { s = provate(), cls = '' } = {}) {
  const [label, href] = p.play[0]
  const { n, at } = statApp(p)
  const prov = provata(p, s)
  const uso = isNew(p) && !prov ? 'nuova' : prov ? 'provata' : 'mai'
  const giorni = at ? Math.floor((Date.now() - at) / 864e5) : 999
  const nota = notaUso(n, giorni)
  return `<article class="fly ${cls}" data-app="${p.key}" data-genere="${p.kind}" data-uso="${uso}" data-volte="${n}" style="--r:${[-1.6, 1.2, -.6, 1.8, -1.1][i % 5]}deg">
      <i class="pz-nastro" aria-hidden="true"></i>
      <button type="button" class="fly__foto media" data-open="${p.key}" aria-label="${esc(`${spot().cose}: ${p.title}`)}">${mediaHtml(p, { chips: false, video: false })}</button>
      ${stampHtml(p, s)}
      <h3 class="fly__t">${esc(p.title)}</h3>
      ${nota ? `<p class="fly__nota">${esc(nota)}</p>` : ''}
      <p class="fly__d">${esc(projText(p.key).card)}</p>
      <div class="fly__tasti"><button type="button" class="pz-tasto" data-app="${esc(href)}" data-app-title="${esc(label)}">${esc(verbo(p))}</button><button type="button" class="pz-link" data-open="${p.key}">${esc(spot().cose)}</button></div>
    </article>`
}
function tesseraHtml(s = provate()) {
  const n = APPS.filter((p) => provata(p, s)).length
  return `<div class="tessera" role="img" aria-label="${esc(spot().tessera(n, APPS.length))}" data-stato="${n === APPS.length ? 'piena' : 'incompleta'}" data-pieni="${n}" data-totale="${APPS.length}">
      <span class="tessera__t">${esc(n === APPS.length ? spot().piena : spot().tessera(n, APPS.length))}</span>
      <span class="tessera__buchi">${APPS.map((p) => `<i class="${provata(p, s) ? 'on' : ''}" data-app="${p.key}" title="${esc(p.title)}"></i>`).join('')}</span>
    </div>`
}

let vol = null, volZitto = 0
const VOL_GIORNO = 'pzkko-vol-giorno'
const occupato = () => !!(document.querySelector('dialog[open]') || modal || qs || appWin || openMenu)
function volantino(motivo = 'giorno', tranne = []) {
  if (volZitto >= 2 || activeTab === 'chat' || occupato()) return false
  const s = provate()
  const p = provare.scegli(tranne) || daProvare(1, tranne)[0]
  if (!p) return false
  togliVolantino(true)
  const k = motivo === 'dopo' ? spot().dopo : provata(p, s) ? spot().giorno : spot().mai
  const el = document.createElement('aside')
  el.className = 'vol'
  el.setAttribute('aria-label', `${spot().annuncio}: ${p.title}`)
  el.innerHTML = `<button type="button" class="pz-x vol__x" data-x aria-label="${esc(spot().chiudi)}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8l18 17M25 7L8 25"/></svg></button>
    <p class="vol__voce">${esc(k)}</p>
    ${flyerHtml(p, 0, { s, cls: 'fly--vol' })}`
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-x]')) { volZitto++; togliVolantino(); return }
    if (e.target.closest('[data-app],[data-open]')) togliVolantino()
  })
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { volZitto++; togliVolantino() } })
  document.body.appendChild(el)
  vol = el
  requestAnimationFrame(() => el.classList.add('is-on'))
  return true
}
function togliVolantino(subito = false) {
  const el = vol
  vol = null
  if (!el) return
  if (subito) return el.remove()
  el.classList.remove('is-on')
  setTimeout(() => el.remove(), 260)
}
function volantinoDelGiorno() {
  try { if (sessionStorage.getItem(VOL_GIORNO)) return } catch {}
  if (navigator.webdriver && !new URLSearchParams(location.search).has('volantino')) return
  let tentativi = 0
  const prova = () => {
    if (document.hidden || !volantino('giorno')) { if (++tentativi < 12) setTimeout(prova, 15000); return }
    try { sessionStorage.setItem(VOL_GIORNO, '1') } catch {}
  }
  setTimeout(prova, new URLSearchParams(location.search).has('volantino') ? 1500 : 40000)
}
function dopoChiusura(prima, tranne, target) {
  requestAnimationFrame(() => {
    const d = $$('dialog[open]').find((x) => !prima.includes(x))
    d?.addEventListener('close', () => {
      provare.chiusa(target)
      provare.reagisci(target, 'chiusa')
      setTimeout(() => { if (!occupato()) volantino('dopo', tranne) }, 600)
    }, { once: true })
  })
}

let autoIO = null
function playMedia(el) {
  const v = $('video', el)
  if (!v || reduced) return
  if (!v.src) v.src = v.dataset.src
  v.play().then(() => el.classList.add('is-playing')).catch(() => {})
}
function stopMedia(el) {
  const v = $('video', el)
  if (!v) return
  el.classList.remove('is-playing')
  v.pause()
}
function wireMedia(root) {
  for (const el of $$('.media', root)) {
    if (!$('video', el)) continue
    if (canHover) {
      el.addEventListener('pointerenter', () => playMedia(el))
      el.addEventListener('pointerleave', () => { if (!el.dataset.auto) stopMedia(el) })
      el.addEventListener('focus', () => playMedia(el))
      el.addEventListener('blur', () => { if (!el.dataset.auto) stopMedia(el) })
      if (el.dataset.auto && heavy) (autoIO ??= makeAutoIO()).observe(el)
    } else if (heavy) (autoIO ??= makeAutoIO()).observe(el)
  }
}
const autoVisibili = new Set()
const makeAutoIO = () => new IntersectionObserver((es) => {
  for (const e of es) {
    if (e.isIntersecting) autoVisibili.add(e.target)
    else autoVisibili.delete(e.target)
    if (e.isIntersecting && !modal && !inScrollActive()) playMedia(e.target)
    else stopMedia(e.target)
  }
}, { threshold: 0.7 })
quandoFerma(() => { if (!modal) for (const el of autoVisibili) if (el.isConnected) playMedia(el) })

const TABS = ['board', 'projects', 'chat', 'activity', 'social', 'studio']
const SLUG = { board: 'bacheca', projects: 'progetti', chat: 'chat', activity: 'attivita', social: 'social', studio: 'studio' }
let activeTab = 'board', filter = 'all', toolFilter = null
let discordWidgets = null
function renderTabs() {
  $('#tabs').innerHTML = TABS.map((k) => `<button class="tab" role="tab" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${k === activeTab}" tabindex="${k === activeTab ? 0 : -1}" data-tab="${k}">${esc(tabLabel(k))}${k === 'projects' ? `<span class="tab__n">${PROJECTS.length}</span>` : ''}</button>`).join('') + '<span class="tabs__ink" aria-hidden="true"></span>'
  moveInk()
}
function moveInk() {
  const tab = $(`#tab-${activeTab}`), ink = $('.tabs__ink')
  if (!tab || !ink) return
  ink.style.width = `${tab.offsetWidth}px`
  ink.style.transform = `translateX(${tab.offsetLeft}px)`
  const strip = tab.parentElement
  if (strip && strip.scrollWidth > strip.clientWidth + 1) {
    const r = tab.getBoundingClientRect(), sr = strip.getBoundingClientRect()
    if (r.left < sr.left || r.right > sr.right) strip.scrollTo({ left: strip.scrollLeft + (r.left - sr.left) - (sr.width - r.width) / 2, behavior: reduced ? 'auto' : 'smooth' })
  }
}
function showTab(k, { focus = false, url = true } = {}) {
  if (!TABS.includes(k)) return
  const changed = k !== activeTab
  const go = () => {
    if (k !== 'activity') chiudiActivity()
    if (k !== 'board') { stopBoardActivity?.(); stopBoardActivity = null }
    activeTab = k
    for (const b of $$('.tab')) { const on = b.dataset.tab === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1 }
    moveInk()
    for (const p of $$('.tabpanel')) p.hidden = p.id !== `panel-${k}`
    if (k === 'chat') togliVolantino(true)
    renderPanel()
  }
  if (changed) swap(go); else go()
  if (focus) $(`#tab-${k}`)?.focus({ preventScroll: true })
  if (changed && $('#bar').classList.contains('is-stuck')) {
    const panel = $('#panel')
    if (panel.scrollTop) panel.scrollTop = 0
    else panel.scrollIntoView({ block: 'start', behavior: 'auto' })
  }
  if (url) {
    const hash = `#${SLUG[k]}`
    if (location.hash !== hash && !(k === 'board' && !location.hash)) history.replaceState(null, '', hash)
  }
}
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { toolFilter = null; showTab(b.dataset.tab) } })
$('#tabs').addEventListener('keydown', (e) => {
  const i = TABS.indexOf(activeTab)
  if (e.key === 'ArrowRight') { e.preventDefault(); showTab(TABS[(i + 1) % TABS.length], { focus: true }) }
  if (e.key === 'ArrowLeft') { e.preventDefault(); showTab(TABS[(i - 1 + TABS.length) % TABS.length], { focus: true }) }
  if (e.key === 'Home') { e.preventDefault(); showTab(TABS[0], { focus: true }) }
  if (e.key === 'End') { e.preventDefault(); showTab(TABS.at(-1), { focus: true }) }
})

let stopBoardActivity = null
function montaRiquadro(host, percorso, monta, errore) {
  if (!host?.isConnected) return
  host.setAttribute('aria-busy', 'true')
  const seq = (host.__caricoSeq = (host.__caricoSeq || 0) + 1)
  import(percorso).then((mod) => {
    if (!host.isConnected || host.__caricoSeq !== seq) return
    host.removeAttribute('aria-busy')
    monta(mod)
  }).catch((e) => {
    console.error(e)
    if (!host.isConnected || host.__caricoSeq !== seq) return
    host.removeAttribute('aria-busy')
    host.innerHTML = `<p class="loading-status is-errore" role="alert">${esc(errore)}</p><button type="button" class="loading-status__azione" data-riprova-riquadro>${esc(car().riprova)}</button>`
    const b = $('[data-riprova-riquadro]', host)
    b?.addEventListener('click', () => {
      host.innerHTML = `<p class="loading-status is-attesa" role="status" aria-live="polite">${esc(car().caricoRiquadro)}</p>`
      montaRiquadro(host, percorso, monta, errore)
    })
    b?.focus({ preventScroll: true })
  })
}
function renderBoard() {
  const u = ui()
  const feat = PROJECTS.find((p) => p.featured && MEDIA[p.key]) || PROJECTS.find((p) => MEDIA[p.key]) || PROJECTS[0], tx = projText(feat.key)
  const others = PROJECTS.filter((p) => p !== feat)
  const root = $('#panel-board')
  discordWidgets?.distruggi()
  discordWidgets = null
  root.innerHTML = `<div class="grid2">
    <section class="span2 rise" style="--i:0" id="discord-widgets" aria-label="Discord"></section>
    <article class="hero span2 rise">
      ${feat.key === 'zero' ? '<div class="hero__media hero__zero" data-zero-slot></div>' : `<button type="button" class="hero__media media" data-open="${feat.key}" data-auto="1" aria-label="${esc(`${u.details}: ${feat.title}`)}">${mediaHtml(feat, { eager: true })}</button>`}
      <div class="hero__body">
        <div class="widget__h" style="margin:0">${I.star}<span>${esc(u.featured)}</span></div>
        <h2 class="hero__title">${esc(feat.title)}</h2>
        <p>${esc(tx.card)}</p>
        ${rolesHtml(feat.tags)}
        <div class="hero__actions">${playHtml(feat)}<button type="button" class="btn ${feat.play ? 'btn--ghost' : 'btn--msg'}" data-open="${feat.key}">${esc(u.details)}</button>${linksHtml(feat)}</div>
      </div>
    </article>
    <section class="annunci span2 rise" style="--i:1" id="annunci" aria-label="${esc(spot().titolo)}"></section>
    <section class="span2 rise" style="--i:2" id="ig-card" aria-label="Instagram"></section>
    <section class="span2 rise" style="--i:3" id="tt-card" aria-label="TikTok"></section>
    <div class="widget rise" style="--i:1" id="now-widget"></div>
    <section class="chi rise" style="--i:2" id="chi-sono" aria-label="${esc(u.aboutTitle)}"></section>
    <div class="widget span2 rise" style="--i:3">
      <div class="widget__h"><span>${esc(u.others)}</span><button type="button" class="link" data-goto="projects">${esc(u.seeAll)} →</button></div>
      <div class="strip">${others.map((p) => `<button type="button" class="mini" data-open="${p.key}"><span class="mini__thumb media">${mediaHtml(p, { chips: false, video: false })}</span><span><b>${esc(p.title)}</b><span class="sub">${esc(u.kind[p.kind] || '')}</span></span></button>`).join('')}</div>
    </div>
    <section class="st span2 rise" style="--i:4" id="tools-card" aria-label="${esc(u.tools)}"></section>
  </div>`
  $('[data-zero-slot]', root)?.append(zeroButton())
  wireMedia(root)
  const dw = $('#discord-widgets', root)
  if (dw) {
    dw.innerHTML = `<p class="loading-status is-attesa" role="status" aria-live="polite">${esc(car().caricoWidget)}</p>`
    montaRiquadro(dw, './riquadri-discord.js', (m) => {
      discordWidgets = m.monta(dw, { widgets: () => profile.widgets, lang: () => lang, api: CONFIG.gamesApi, fallback: GAMES, store, esc })
    }, car().erroreWidget)
  }
  provare.monta($('#annunci', root), { APPS, provate, provata, isNew, appDi, seme, flyerHtml, tesseraHtml, spot, esc, reduced, canHover, heavy, occupato, attivo: () => activeTab === 'board', I })
  const nw = $('#now-widget', root)
  stopBoardActivity?.()
  stopBoardActivity = montaAdesso(nw, activityOptions('board'))
  const ig = $('#ig-card', root)
  if (ig) montaRiquadro(ig, './instagram.js', (m) => m.monta(ig, { lang }), car().erroreRiquadro)
  const chi = $('#chi-sono', root)
  if (chi) chiSono.monta(chi, { lang, titolo: u.aboutTitle, bio: u.aboutText, stati: t().status, stato: presence?.discord_status })
  const tt = $('#tt-card', root)
  if (tt) montaRiquadro(tt, './tiktok.js', (m) => m.monta(tt, { lang }), car().erroreRiquadro)
  const st = $('#tools-card', root)
  if (st) import('./strumenti.js').then((m) => { if (st.isConnected) m.monta(st, { lang, titolo: u.tools, brand, luogo: (l) => vtx().luogo[l] || '', vai: (k) => { toolFilter = k; filter = 'all'; showTab('projects', { focus: true }) } }) })
    .catch((e) => {
      console.error(e)
      if (!st.isConnected) return
      st.innerHTML = `<div class="widget"><div class="widget__h"><span>${esc(u.tools)}</span></div>${rolesHtml(TOOLS)}<p class="loading-status is-errore" role="alert">${esc(car().erroreRiquadro)}</p><button type="button" class="loading-status__azione" data-riprova-board>${esc(car().riprova)}</button></div>`
      $('[data-riprova-board]', st)?.addEventListener('click', () => renderBoard())
    })
}
function projectCard(p, i, s = provate()) {
  const u = ui(), tx = projText(p.key)
  return `<article class="pcard rise" style="--i:${Math.min(i, 8)}">
    <button type="button" class="pcard__cover media" data-open="${p.key}" aria-label="${esc(`${u.details}: ${p.title}`)}">${mediaHtml(p, { eager: i < 2 })}</button>${stampHtml(p, s)}
    <div class="pcard__body">
      <h3 class="pcard__title">${esc(p.title)}${archived(p) ? `<span class="tag">${esc(u.archived)}</span>` : ''}</h3>
      <p class="pcard__desc">${esc(tx.card)}</p>
      ${rolesHtml(p.tags)}
      <div class="pcard__actions">${playHtml(p)}<button type="button" class="btn ${p.play ? 'btn--ghost' : 'btn--msg'}" data-open="${p.key}">${esc(u.details)}</button>${linksHtml(p)}</div>
    </div></article>`
}
function renderProjects() {
  const u = ui(), root = $('#panel-projects')
  const kinds = ['all', ...new Set(PROJECTS.map((p) => p.kind))]
  const tool = toolFilter && TOOLS.find((x) => x[1] === toolFilter)
  const list = PROJECTS.filter((p) => (filter === 'all' || p.kind === filter) && (!tool || p.tags.some((x) => x[1] === tool[1])))
  root.innerHTML = `<div class="filters" role="group" aria-label="${esc(u.tabs.projects)}">${kinds.map((k) => `<button type="button" class="filter" data-filter="${k}" aria-pressed="${k === filter}">${esc(u.filters[k])}<b>${k === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.kind === k).length}</b></button>`).join('')}${tool ? `<button type="button" class="filter filter--tool" data-tool-off aria-pressed="true" aria-label="${esc(`${tool[0]}: ${u.close}`)}">${brand(tool[1])}${esc(tool[0])}<b aria-hidden="true">✕</b></button>` : ''}<span class="filters__note">${I.image}${esc(u.real)}</span></div>
    <div class="grid2" id="pgrid">${list.map((p, i) => projectCard(p, i)).join('')}</div>`
  wireMedia(root)
}
function renderCollection() {
  const u = ui(), rows = []
  const eff = collectibles[profile.effectSku], frame = collectibles[profile.frameSku], deco = collectibles[profile.decorationSku]
  const decoAsset = presence?.discord_user && !fisso('decoration') ? presence.discord_user.avatar_decoration_data?.asset : profile.decoration
  if (profile.effectSku && eff) rows.push([eff.thumb?.startsWith(`${CDN}/`) ? `<img src="${esc(eff.thumb)}" alt="" loading="lazy">` : '', eff.name, u.colEffect, ''])
  const front = frame?.layers?.find((l) => l.order === 'front')
  if (profile.frameSku && frame && front) rows.push([`<img src="${CDN}/media/v1/collectibles-shop/${profile.frameSku}/${front.id}/static?format=webp" alt="" loading="lazy" style="object-fit:cover;object-position:50% 12%;scale:1.6">`, frame.name, u.colFrame, ''])
  if (decoAsset && /^[a-z0-9_]+$/i.test(decoAsset)) rows.push([`<img src="${CDN}/avatar-decoration-presets/${decoAsset}.png?size=96&passthrough=false" alt="" loading="lazy">`, deco?.name || '—', u.colDeco, ''])
  const st = presence?.discord_user?.display_name_styles ?? profile.nameStyle, f = NAME_FONTS[st?.font_id]
  if (f) rows.push([`<span style="font-family:'${f[0]}',var(--font-sans);font-weight:${f[1]}">Aa</span>`, f[0], u.colFont, ' col__img--name'])
  if (!rows.length) return ''
  return `<div class="widget span2 rise" style="--i:2"><div class="widget__h"><span>${esc(u.collection)}</span></div><div class="grid2 col">${rows.map(([img, name, sub, cls]) => `<div class="col__row"><span class="col__img${cls}">${img}</span><span style="min-width:0"><b>${esc(name)}</b><span class="sub">${esc(sub)}</span></span></div>`).join('')}</div></div>`
}
let activityHost = null, activityLang = '', stopActivity = null
function chiudiActivity() {
  stopActivity?.()
  stopActivity = null
  activityHost = null
}
function renderActivity() {
  const panel = $('#panel-activity')
  if (!activityHost || activityLang !== lang) {
    chiudiActivity()
    panel.innerHTML = '<div class="adesso-live"></div><div class="activity-extra"></div>'
    const host = activityHost = panel.firstElementChild
    activityLang = lang
    stopActivity = montaAdesso(host, activityOptions('full'))
  }
  const u = ui()
  const custom = presence?.activities?.find((x) => x.type === 4)
  panel.lastElementChild.innerHTML = `<div class="grid2">
    ${custom && (custom.state || custom.emoji) ? `<div class="widget span2 rise" style="--i:1"><div class="widget__h"><span>${esc(u.customStatus)}</span></div><p class="quote">${emojiHtml(custom.emoji, 48)}${custom.emoji && custom.state ? ' ' : ''}${esc(custom.state ?? '')}</p></div>` : ''}
    ${renderCollection()}
  </div>`
}
function renderSocial() {
  const u = ui()
  const verified = new Set(profile.connections.filter((c) => c.verified).map((c) => `${(CONN[c.type]?.(c).icon) || c.type}:${String(c.name).toLowerCase()}`))
  const row = (s, i) => {
    const ok = s.key === 'discord' || verified.has(`${s.icon}:${s.handle.toLowerCase()}`)
    return `<a class="srow rise" style="--i:${Math.min(i + 1, 10)};--c:#${ICONS[s.icon]?.[0] || '888'}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer me"><span class="srow__ico${SOCIAL_PIXEL.has(s.icon) ? ' srow__ico--pixel' : ''}">${socialIcon(s)}</span><span class="srow__txt"><span class="srow__name">${esc(s.name)}${ok ? `<span class="conn__ok" title="${esc(u.verified)}">${I.ok}<span class="sr">${esc(u.verified)}</span></span>` : ''}</span><span class="srow__handle">${esc(s.handle)}</span></span><span class="srow__go">${I.ext}</span></a>`
  }
  const personale = PERSONAL_SOCIALS.map(row).join('')
  $('#panel-social').innerHTML = `<div class="sgrid sgrid--pzkko">${SOCIALS.map(row).join('')}</div>
    ${personale ? `<p class="sgrid__title">${esc(cap({ it: 'Personale', en: 'Personal' }))}</p><div class="sgrid sgrid--personale">${personale}</div>` : ''}`
}
let chatMounted = false, chatSeq = 0
function scheletroChat() {
  return `<div class="dc dc--attesa" aria-hidden="true" inert><div class="dc__scheletro"><span class="skeleton skeleton-line skeleton-line--breve"></span><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line skeleton-line--media"></span><div class="dc__scheletro-righe"><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i></div></div></div>`
}
function erroreChat(root) {
  root.removeAttribute('aria-busy')
  root.innerHTML = `<div class="widget dc-errore"><p class="lab__errore" role="alert">${esc(car().erroreChat)}</p><button type="button" class="loading-status__azione" data-riprova-chat>${esc(car().riprova)}</button></div>`
  const b = $('[data-riprova-chat]', root)
  b?.addEventListener('click', () => { chatMounted = false; renderChat() })
  b?.focus({ preventScroll: true })
}
function renderChat() {
  if (chatMounted) return
  chatMounted = true
  const seq = ++chatSeq
  const root = $('#panel-chat')
  if (!root) { chatMounted = false; return }
  root.setAttribute('aria-busy', 'true')
  root.innerHTML = `<p class="loading-status dc__stato is-attesa" role="status" aria-live="polite">${esc(car().caricoChat)}</p>${scheletroChat()}`
  import('./conversazione.js').then((m) => {
    if (seq !== chatSeq || !root.isConnected) return
    m.monta(root, { qui: openHere })
    root.setAttribute('aria-busy', 'false')
  }).catch((e) => {
    console.error(e)
    if (seq !== chatSeq) return
    chatMounted = false
    erroreChat(root)
  })
}
let studioMounted = false, studioLang = null, studioMod = null, studioSeq = 0
function scheletroStudio() {
  return `<div class="lab lab--scheletro" aria-hidden="true" inert>
    <header class="lab__testa">
      <div class="lab__h"><span class="skeleton skeleton-line skeleton-line--breve"></span><span class="skeleton skeleton-line skeleton-line--media"></span></div>
      <span class="skeleton skeleton-line skeleton-line--media"></span>
      <span class="skeleton skeleton-line"></span>
    </header>
    <div class="lab__grid">${Array.from({ length: 4 }, () => `<div class="lab__card lab__card--scheletro"><span class="skeleton skeleton-line skeleton-line--breve"></span><span class="skeleton skeleton-line skeleton-line--media"></span><span class="skeleton skeleton-box"></span></div>`).join('')}</div>
  </div>`
}
function erroreStudio(root, seq) {
  studioMounted = false
  studioLang = null
  studioMod = null
  root.removeAttribute('aria-busy')
  root.innerHTML = `<div class="widget lab__errore-blocco"><p class="lab__errore" role="alert">${esc(car().erroreStudio)}</p><button type="button" class="lab__riprova loading-status__azione" data-riprova-studio>${esc(car().riprova)}</button></div>`
  const b = $('[data-riprova-studio]', root)
  b?.addEventListener('click', () => { if (seq === studioSeq) renderStudio(true) })
  b?.focus({ preventScroll: true })
}
function renderStudio(riprova = false) {
  if (studioMounted && studioLang === lang && !riprova) return
  const root = $('#panel-studio')
  if (!root) return
  const seq = ++studioSeq
  try { studioMod?.distruggi?.() } catch {}
  studioMod = null
  studioMounted = true
  studioLang = lang
  root.setAttribute('aria-busy', 'true')
  root.innerHTML = `<p class="loading-status studio__stato is-attesa" role="status" aria-live="polite">${esc(car().caricoStudio)}</p>${scheletroStudio()}`
  import('./studio/indice.js').then((m) => {
    if (seq !== studioSeq) return
    const istanza = m.monta(root, {
      lang,
      presence: () => presence,
      onPresence: (f) => {
        liveListeners.add(f)
        if (presence) f(presence)
        return () => liveListeners.delete(f)
      },
      open: (key) => openProject(key),
      toast,
    })
    studioMod = istanza
    return Promise.resolve(istanza?.pronto)
  }).then(() => {
    if (seq !== studioSeq) return
    root.setAttribute('aria-busy', 'false')
  }).catch((e) => {
    console.error(e)
    if (seq !== studioSeq) return
    try { studioMod?.distruggi?.() } catch {}
    erroreStudio(root, seq)
  })
}
function renderPanel() {
  if (activeTab === 'board') renderBoard()
  else if (activeTab === 'projects') renderProjects()
  else if (activeTab === 'chat') renderChat()
  else if (activeTab === 'activity') renderActivity()
  else if (activeTab === 'studio') renderStudio()
  else renderSocial()
}
document.addEventListener('click', (e) => {
  const ap = e.target.closest('[data-app]')
  if (ap && !ap.closest('dialog')) { lancia(ap.dataset.app, ap.dataset.appTitle, ap); return }
  const o = e.target.closest('[data-open]')
  if (o) { openProject(o.dataset.open, { from: o.classList.contains('media') ? o : o.closest('.pcard, .hero')?.querySelector('.media') }); return }
  const g = e.target.closest('[data-goto]')
  if (g) { toolFilter = null; showTab(g.dataset.goto, { focus: true }); return }
  const f = e.target.closest('[data-filter]')
  if (f && f.dataset.filter !== filter) { filter = f.dataset.filter; swap(renderProjects); return }
  if (e.target.closest('[data-tool-off]')) { toolFilter = null; swap(renderProjects) }
})
document.addEventListener('pzkko-apri', (e) => {
  const a = e.detail?.app
  if (typeof a !== 'string' || !/^(qui:[a-z:]+|\/[a-z])/.test(a)) return
  e.preventDefault()
  const origine = e.detail?.origine instanceof Element ? e.detail.origine : (e.target instanceof Element ? e.target : null)
  lancia(a, e.detail?.titolo || '', origine)
})

let modal = null
function openProject(key, { from = null, push = true } = {}) {
  const p = PROJECTS.find((x) => x.key === key)
  if (!p || modal?.key === key) return
  if (modal) closeProject({ instant: true, pop: false })
  closeMenus()
  closeSearch()
  const u = ui(), tx = projText(key), m = MEDIA[key]
  const slides = m ? [...(m.video ? [{ video: m.video, img: m.video.poster || m.cover }] : []), ...m.shots.map((s) => ({ img: s.src, w: s.w, h: s.h, cap: s }))] : []
  if (m && !slides.length) slides.push({ img: m.cover, w: 1280, h: 720 })
  const root = document.createElement('div')
  root.className = 'pv'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'pv-title')
  const altre = daProvare(3, [key])
  root.innerHTML = `<div class="pv__bg" data-close></div>
    <div class="pv__panel" tabindex="-1">
      <div class="pv__top">
        <button type="button" class="pz-ico" data-share aria-label="${esc(u.copyLink)}" title="${esc(u.copyLink)}">${I.link.replace('width="18" height="18"', 'width="20" height="20"')}</button>
        <button type="button" class="pz-x" data-close aria-label="${esc(u.close)}" title="${esc(u.close)}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8l18 17M25 7L8 25"/></svg></button>
      </div>
      ${slides.length ? `<div class="pv__stage">
        <div class="pv__strip" data-strip tabindex="0" aria-label="${esc(`${slides.length} ${u.shots}`)}">${slides.map((s, i) => `<div class="pv__slide" style="--img:url('${esc(s.img)}')">${s.video
          ? `<video src="${esc(s.video.src)}" poster="${esc(s.img)}" muted loop playsinline ${reduced ? 'controls' : 'autoplay'} disableremoteplayback></video><button type="button" class="pv__play" data-video-play hidden>${I.play.replace('width="12" height="12"', 'width="16" height="16"')} ${esc(car().riproduci)}</button>`
          : `<img src="${esc(s.img)}" alt="${esc(cap(s.cap) || `${p.title} ${i + 1}`)}" ${s.w ? `width="${s.w}" height="${s.h}"` : ''} ${i > 1 ? 'loading="lazy"' : ''} decoding="async" draggable="false">`}</div>`).join('')}</div>
        ${slides.length > 1 ? `<button type="button" class="pv__nav pv__nav--prev" data-step="-1" aria-label="${esc(u.prev)}">${I.left}</button><button type="button" class="pv__nav pv__nav--next" data-step="1" aria-label="${esc(u.next)}">${I.right}</button>` : ''}
        <div class="pv__cap" data-cap></div>
      </div>
      ${slides.length > 1 ? `<div class="pv__thumbs" data-thumbs>${slides.map((s, i) => `<button type="button" class="pv__thumb" data-go="${i}" aria-label="${i + 1}" aria-current="${i === 0}"><img src="${esc(s.video ? s.img : s.img)}" alt="" loading="lazy" decoding="async">${s.video ? `<span class="play">${I.play.replace('width="12" height="12"', 'width="18" height="18"')}</span>` : ''}</button>`).join('')}</div>` : ''}` : ''}
      <div class="pv__body">
        <div class="pv__head">
          <div style="min-width:0;flex:1 1 280px"><span class="pv__kind">${esc(u.kind[p.kind] || '')}${archived(p) ? ` · ${esc(u.archived)}` : ''}</span>${stampHtml(p)}<h2 class="pv__title" id="pv-title">${esc(p.title)}</h2>${rolesHtml(p.tags)}</div>
          ${p.url || p.code || p.download || p.play ? `<div class="pv__links">${playHtml(p, true)}${linksHtml(p, true)}</div>` : ''}
        </div>
        <section class="pv__sez"><h3>${esc(u.overview)}</h3><p>${esc(tx.full)}</p></section>
        <div class="grid2">
          <section class="pv__sez"><h3>${esc(u.features)}</h3><ul class="feat">${tx.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
          <section class="pv__sez"><h3>${esc(u.role)}</h3><p>${esc(tx.role)}</p></section>
        </div>
        ${slides.length ? `<p class="fine">${I.image}${esc(u.real)}</p>` : ''}
        ${altre.length ? `<section class="pv__altre"><h3>${esc(spot().altre)}</h3><div class="pv__fila">${altre.map((x, i) => flyerHtml(x, i + 1)).join('')}</div></section>` : ''}
      </div>
    </div>`
  const strip = $('[data-strip]', root), capEl = $('[data-cap]', root)
  let index = -1
  const setIndex = (i) => {
    i = Math.max(0, Math.min(slides.length - 1, i))
    if (i === index) return
    index = i
    for (const d of $$('[data-go]', root)) {
      const on = +d.dataset.go === i
      d.setAttribute('aria-current', on)
      if (on && d.parentElement) {
        const fila = d.parentElement, r = d.getBoundingClientRect(), fr = fila.getBoundingClientRect()
        if (fila.scrollWidth > fila.clientWidth + 1) fila.scrollTo({ left: fila.scrollLeft + (r.left - fr.left) - (fr.width - r.width) / 2, behavior: reduced ? 'auto' : 'smooth' })
      }
    }
    const s = slides[i]
    if (capEl) capEl.innerHTML = `<b>${i + 1} / ${slides.length}</b>${esc(s.video ? u.video : cap(s.cap))}`
    const prev = $('.pv__nav--prev', root), next = $('.pv__nav--next', root)
    if (prev) { prev.disabled = i === 0; next.disabled = i === slides.length - 1 }
    const v = $('video', root), play = $('[data-video-play]', root)
    if (play) play.hidden = true
    if (v && !reduced) {
      if (slides[i].video) {
        const prova = v.play()
        if (prova?.catch) prova.catch(() => { if (index === i && play) play.hidden = false })
      } else v.pause()
    }
  }
  const go = (i) => strip?.scrollTo({ left: Math.max(0, Math.min(slides.length - 1, i)) * strip.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
  strip?.addEventListener('scroll', () => setIndex(Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth))), { passive: true })
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeProject()
    if (e.target.closest('[data-share]')) return copy(`${location.origin}/#${SLUG.projects}/${key}`)
    const d = e.target.closest('[data-go]')
    if (d) return go(+d.dataset.go)
    const s = e.target.closest('[data-step]')
    if (s) return go(index + +s.dataset.step)
    const play = e.target.closest('[data-video-play]')
    if (play) {
      const v = $('video', root)
      v?.play().then(() => { play.hidden = true }).catch(() => {})
      return
    }
    const v = e.target.closest('video')
    if (v && !v.controls) {
      if (v.paused) { const b = $('[data-video-play]', root); v.play().then(() => { if (b) b.hidden = true }).catch(() => {}) }
      else { v.pause(); const b = $('[data-video-play]', root); if (b) b.hidden = false }
    }
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeProject() }
    else if (e.key === 'ArrowRight' && slides.length > 1) { e.preventDefault(); go(index + 1) }
    else if (e.key === 'ArrowLeft' && slides.length > 1) { e.preventDefault(); go(index - 1) }
    else if (e.key === 'Tab') {
      const f = $$('a[href],button:not([disabled]),[data-strip]', root)
      const panel = $('.pv__panel', root)
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === panel)) { e.preventDefault(); f.at(-1).focus() }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() }
    }
  })
  const pushed = push && location.hash !== `#${SLUG.projects}/${key}`
  if (pushed) history.pushState({ pv: key }, '', `#${SLUG.projects}/${key}`)
  modal = { root, key, last: document.activeElement, pushed }
  for (const el of $$('.media.is-playing')) stopMedia(el)
  const mount = () => {
    document.body.appendChild(root)
    document.documentElement.style.overflow = 'hidden'
    setIndex(0)
    $('.pv__panel', root).focus({ preventScroll: true })
  }
  const stage = $('.pv__stage', root)
  const fromOk = from && stage && from.getBoundingClientRect().bottom > 0 && from.getBoundingClientRect().top < innerHeight
  if (document.startViewTransition && !reduced && fromOk) {
    from.style.viewTransitionName = 'pv-media'
    const tr = document.startViewTransition(() => { from.style.viewTransitionName = ''; root.classList.add('is-on'); stage.style.viewTransitionName = 'pv-media'; mount() })
    if (tr.finished) tr.finished.catch(() => {}).finally(() => { stage.style.viewTransitionName = '' })
    tr.ready?.catch(() => {})
  } else {
    mount()
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-on')))
  }
  $('.pv__panel', root).focus({ preventScroll: true })
}
function closeProject({ instant = false, pop = true } = {}) {
  if (!modal) return
  const { root, last, pushed } = modal
  modal = null
  root.classList.remove('is-on')
  $('video', root)?.pause()
  const done = () => { root.remove(); if (!modal) document.documentElement.style.overflow = '' }
  if (instant) done(); else setTimeout(done, 240)
  if (pop) {
    if (pushed) history.back()
    else if (location.hash.includes('/')) history.replaceState(null, '', `#${SLUG[activeTab]}`)
  }
  last?.focus?.({ preventScroll: true })
}

const TAVOLI = ['roulette', 'blackjack', 'mine', 'dado', 'moneta', 'virtual', 'parole', 'trivia', 'angoli', 'pzkmaps', 'calcolatrice',
  'synth', 'batteria', 'theremin', 'spettro', 'specchio', 'sabbia', 'plotter', 'livella', 'dettatura', 'tavolozza']
let zeroBtn = null
function zeroButton() {
  if (zeroBtn) return zeroBtn
  const b = zeroBtn = document.createElement('button')
  b.type = 'button'
  b.className = 'chat-tasto zero'
  b.setAttribute('aria-label', 'PZK Zero')
  b.innerHTML = '<img src="/art/zero/zero-piccolo.webp" alt="" width="1344" height="776" decoding="async" draggable="false"><span class="ct-lcd" aria-hidden="true"></span><span class="ct-led" aria-hidden="true"></span>'
  b.addEventListener('click', () => openHere('zero', { trigger: b }))
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 600))
  idle(() => {
    import('/messaggi/messaggi.js').then((c) => c.prepara(b)).catch((e) => console.warn('cercapersone non acceso', e))
    if (!navigator.connection?.saveData && matchMedia('(hover: hover) and (min-width: 900px)').matches) setTimeout(() => idle(() => { fetch('/art/zero/zero.glb', { priority: 'low' }).catch(() => {}); import('/telefono/zero/zero.js').catch(() => {}) }), 2500)
  }, { timeout: 2500 })
  return b
}
function openHere(what, { app = null, comando = null, trigger = null } = {}) {
  closeMenus(); closeSearch(); togliVolantino(true)
  for (const el of $$('.media.is-playing')) stopMedia(el)
  const target = `qui:${what}`, prima = $$('dialog[open]'), tranne = appDi(target)
  segna(target)
  if (what === 'chat') { if (modal) closeProject(); showTab('chat', { focus: true }); return Promise.resolve() }
  const azione = segnaAzione(trigger, car().apro)
  const fallito = (e) => {
    console.error(e)
    azione.fine()
    toastErrore(car().erroreApri, () => openHere(what, { app, comando }))
  }
  const riuscito = () => { azione.fine(); return dopoChiusura(prima, tranne, target) }
  if (TAVOLI.includes(what)) return import(`/giochi/${what}/gioco.js`).then((m) => m.apri()).then(riuscito).catch(fallito)
  if (what === 'app' || what.startsWith('app:')) return import('/telefono/schermo.js').then((m) => m.apri(what.slice(4) || app)).then(riuscito).catch(fallito)
  const da = zeroBtn?.isConnected && activeTab === 'board' && !modal ? zeroBtn : null
  return import('/telefono/telefono.js').then((t) => t.apri(app, { ...(da && { da }), ...(comando && { comando }) })).then(riuscito).catch(fallito)
}

let appWin = null
function openApp(href, title = '', trigger = null) {
  if (!/^\/[a-z]/.test(href) || appWin) return
  closeMenus(); closeSearch(); togliVolantino(true)
  const azione = segnaAzione(trigger, car().apro)
  segna(href)
  for (const el of $$('.media.is-playing')) stopMedia(el)
  $('.pv video')?.pause()
  const u = ui(), box = document.createElement('div')
  box.className = 'app'
  box.setAttribute('role', 'dialog')
  box.setAttribute('aria-modal', 'true')
  box.setAttribute('aria-label', title)
  box.setAttribute('aria-busy', 'true')
  const permessi = /^\/frontiera(?:\/|$)/.test(href)
    ? 'fullscreen; autoplay; gamepad; clipboard-write; camera; microphone; midi; xr-spatial-tracking'
    : 'fullscreen; autoplay; gamepad; clipboard-write'
  box.innerHTML = `<div class="app__bar"><i class="pz-nastro" aria-hidden="true"></i><b>${esc(title)}</b><span class="app__sub">pzkko.it${esc(href.split('?')[0])}</span>
      <a class="pz-ico" href="${esc(href)}" target="_blank" rel="noopener noreferrer" title="${esc(u.open)}" aria-label="${esc(u.open)}">${I.ext.replace('width="14" height="14"', 'width="20" height="20"')}</a>
      <button type="button" class="pz-x" data-close title="${esc(u.close)}" aria-label="${esc(u.close)}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8l18 17M25 7L8 25"/></svg></button></div>
    <p class="app__carico loading-status is-attesa" role="status" aria-live="polite">${esc(car().caricoApp)}</p>
    <iframe class="app__frame" src="${esc(href)}" title="${esc(title)}" allow="${permessi}"></iframe>`
  const iframe = $('iframe', box), carico = $('.app__carico', box)
  const statoCarico = creaStato(carico, { occupato: box })
  let pronto = false, scaduto = 0, fuocoRiprova = 0
  const pulisci = () => { clearTimeout(scaduto); scaduto = 0; clearTimeout(fuocoRiprova); fuocoRiprova = 0 }
  const riprovaCarico = () => {
    if (appWin?.box !== box) return
    pronto = false
    pulisci()
    statoCarico.attesa(car().caricoApp)
    scaduto = setTimeout(segnaErrore, 15000)
    iframe.src = href
    iframe.focus()
  }
  const segnaPronto = () => {
    if (appWin?.box !== box || pronto) return
    pronto = true
    pulisci()
    statoCarico.pronto('')
  }
  const segnaErrore = () => {
    if (appWin?.box !== box || pronto) return
    pulisci()
    statoCarico.errore(car().erroreApri, { azione: { etichetta: car().riprova, onClick: riprovaCarico } })
    fuocoRiprova = setTimeout(() => {
      if (appWin?.box === box && !pronto) $('.loading-status__azione', carico)?.focus({ preventScroll: true })
    }, MIN_VISIBILE_MS + 30)
  }
  statoCarico.attesa(car().caricoApp)
  iframe.addEventListener('load', segnaPronto)
  iframe.addEventListener('error', segnaErrore)
  scaduto = setTimeout(segnaErrore, 15000)
  box.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeApp() })
  history.pushState({ app: href }, '')
  document.body.appendChild(box)
  document.documentElement.style.overflow = 'hidden'
  appWin = { box, last: document.activeElement, href, annulla: pulisci }
  azione.fine()
  requestAnimationFrame(() => box.classList.add('is-on'))
  iframe.focus()
}
function closeApp({ pop = true } = {}) {
  if (!appWin) return
  const { box, last, href, annulla } = appWin
  annulla?.()
  appWin = null
  box.classList.remove('is-on')
  setTimeout(() => { box.parentNode?.removeChild(box); if (!modal && !appWin) document.documentElement.style.overflow = '' }, 200)
  if (pop) history.back()
  last?.focus?.({ preventScroll: true })
  window.dispatchEvent(new Event('pzkko-app-chiusa'))
  provare.chiusa(href)
  provare.reagisci(href, 'chiusa')
  setTimeout(() => { if (!occupato()) volantino('dopo', appDi(href)) }, 700)
}

function parseHash() {
  const [a, b] = decodeURIComponent(location.hash.slice(1)).split('/')
  const tab = Object.entries(SLUG).find(([, s]) => s === a)?.[0] || null
  return { tab, proj: tab === 'projects' && PROJECTS.some((p) => p.key === b) ? b : null }
}
function route() {
  if (appWin) { closeApp({ pop: false }); return }
  const { tab, proj } = parseHash()
  if (tab && tab !== activeTab) showTab(tab, { url: false })
  if (proj) openProject(proj, { push: false })
  else if (modal) closeProject({ pop: false })
}
addEventListener('hashchange', route)
addEventListener('popstate', route)

let openMenu = null
function riposizionaMenu(el, btn) {
  if (!el || !btn) return
  const r = btn.getBoundingClientRect()
  el.style.top = `${Math.max(8, Math.min(r.bottom + 8, innerHeight - el.offsetHeight - 8))}px`
  el.style.left = `${Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.right - el.offsetWidth))}px`
}
function closeMenus() { if (openMenu) { const m = openMenu; openMenu = null; m.el.classList.add('is-hidden'); m.btn.setAttribute('aria-expanded', 'false'); setTimeout(() => m.el.remove(), 130) } }
function showMenu(btn, html, onPick, { onAzione, restaAperto = false } = {}) {
  if (openMenu?.btn === btn) { closeMenus(); return }
  closeMenus()
  const el = document.createElement('div')
  el.className = 'menu is-hidden'
  el.setAttribute('role', 'menu')
  el.innerHTML = html
  document.body.appendChild(el)
  riposizionaMenu(el, btn)
  btn.setAttribute('aria-expanded', 'true')
  openMenu = { el, btn }
  requestAnimationFrame(() => el.classList.remove('is-hidden'))
  $$('[role=menuitem]', el)[0]?.focus({ preventScroll: true })
  let inCorso = false
  el.addEventListener('click', async (e) => {
    const az = e.target.closest('[data-menu-azione]')
    if (az) { if (!inCorso) onAzione?.(az.dataset.menuAzione, el, btn, az); return }
    const it = e.target.closest('[role=menuitem]')
    if (!it || inCorso || it.getAttribute('aria-disabled') === 'true') return
    if (!restaAperto) {
      if (openMenu?.el === el) closeMenus()
      btn.focus({ preventScroll: true })
      try {
        const esito = onPick(it.dataset.v, { item: it, menu: el, btn })
        if (esito && typeof esito.catch === 'function') esito.catch((err) => console.error(err))
      } catch (err) { console.error(err) }
      return
    }
    inCorso = true
    let esito
    try { esito = await onPick(it.dataset.v, { item: it, menu: el, btn }) } finally { inCorso = false }
    if (esito !== false) { if (openMenu?.el === el) closeMenus(); btn.focus({ preventScroll: true }) }
  })
  el.addEventListener('keydown', (e) => {
    const items = $$('[role=menuitem]', el)
    const i = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown' && i >= 0) { e.preventDefault(); items[(i + 1) % items.length].focus() }
    else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus() }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); if (openMenu?.el === el) closeMenus(); btn.focus() }
  })
}
document.addEventListener('pointerdown', (e) => { if (openMenu && !openMenu.el.contains(e.target) && !openMenu.btn.contains(e.target)) closeMenus() })
addEventListener('resize', closeMenus)
addEventListener('scroll', closeMenus, { passive: true })

const flag = (f) => `/risorse/bandiere/${f}.png`
let langSeq = 0, langInCorso = false
const vociLingua = (selezionata = lang) => LANGS.map((l) => `<button role="menuitem" tabindex="-1" data-v="${l.code}" ${l.code === selezionata ? 'aria-selected="true"' : ''}><img src="${flag(l.flag)}" alt="" width="20" height="15"><span>${esc(l.name)}</span>${l.code === selezionata ? `<span class="check">${I.check}</span>` : ''}</button>`).join('')
const aggiornaMenuLingua = (el, errore = '') => {
  el.innerHTML = vociLingua() + (errore ? `<div class="menu__stato" role="alert"><span>${esc(errore)}</span><button type="button" class="loading-status__azione" data-menu-azione="riprova-lingua">${esc(car().riprova)}</button></div>` : '')
  el.removeAttribute('aria-busy')
  if (openMenu?.el === el) riposizionaMenu(el, openMenu.btn)
}
const segnaLinguaInCorso = (item, menu) => {
  for (const b of $$('[role=menuitem]', menu)) b.setAttribute('aria-disabled', 'true')
  item.setAttribute('aria-selected', 'true')
  item.setAttribute('aria-busy', 'true')
  const check = item.querySelector('.check')
  if (check) { check.className = 'check--attesa'; check.textContent = '' }
  menu.setAttribute('aria-busy', 'true')
  let st = menu.querySelector('.menu__stato')
  if (!st) { st = document.createElement('p'); st.className = 'menu__stato'; menu.append(st) }
  st.className = 'menu__stato loading-status is-attesa'
  st.setAttribute('role', 'status')
  st.setAttribute('aria-live', 'polite')
  st.textContent = car().caricoLingua
  st.hidden = false
  if (openMenu?.el === menu) riposizionaMenu(menu, openMenu.btn)
}
const setLang = async (v, { item = null, menu = null } = {}) => {
  if (!LINGUE.includes(v) || v === lang) return true
  if (langInCorso) return false
  langInCorso = true
  const seq = ++langSeq
  let riuscito = false
  if (item && menu) segnaLinguaInCorso(item, menu)
  else mostraAttesaVolo(car().caricoLingua)
  try {
    await caricaLingua(v)
    if (seq !== langSeq) return false
    lang = v
    store.set(LANG_KEY, v)
    applyLang()
    loadCollectibles()
    riuscito = true
    return true
  } catch (e) {
    console.error(e)
    if (seq !== langSeq) return false
    if (menu?.isConnected) {
      menu.dataset.linguaFallita = v
      aggiornaMenuLingua(menu, car().linguaErrore)
      $('[data-menu-azione="riprova-lingua"]', menu)?.focus({ preventScroll: true })
    } else {
      toastErrore(car().linguaErrore, () => setLang(v))
    }
    return false
  } finally {
    langInCorso = false
    if (!riuscito && (!menu || !item)) fermaAttesaVolo()
    if (riuscito && menu) menu.removeAttribute('aria-busy')
  }
}
const toggleTheme = () => { theme = theme === 'dark' ? 'light' : 'dark'; if (window.pzkkoTema) window.pzkkoTema.scegli(theme); else store.set(THEME_KEY, theme); swap(applyTheme) }
window.pzkkoTema?.segui((t) => { theme = t; swap(applyTheme) })
$('#lang-btn').addEventListener('click', (e) => showMenu(e.currentTarget, vociLingua(), setLang, {
  restaAperto: true,
  onAzione: async (azione, menu, btn) => {
    if (azione !== 'riprova-lingua') return
    const v = menu.dataset.linguaFallita
    if (!v) return
    const esito = await setLang(v, { item: $(`[role=menuitem][data-v="${v}"]`, menu), menu, btn })
    if (esito === true) {
      if (openMenu?.el === menu) closeMenus()
      btn.focus({ preventScroll: true })
    }
  },
}))
$('#more-btn').addEventListener('click', (e) => showMenu(e.currentTarget, `
  <button role="menuitem" tabindex="-1" data-v="user">${I.copy}${esc(ui().copyUser)}</button>
  <button role="menuitem" tabindex="-1" data-v="id">${I.copy}${esc(ui().copyId)}</button><hr>
  <button role="menuitem" tabindex="-1" data-v="open">${I.chat}${esc(ui().openDiscord)}</button>`, (v) => {
  if (v === 'user') copy(username())
  else if (v === 'id') copy(ID)
  else window.open(`https://discord.com/users/${ID}`, '_blank', 'noopener,noreferrer')
}))
$('#copy-btn').addEventListener('click', () => copy(username()))
$('#theme-btn').addEventListener('click', toggleTheme)

let qs = null
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
let indiceRicerca = null, indiceChiave = ''
function chiaveRicerca() {
  const s = provate()
  return [lang, theme, account() ? 1 : 0, [...s].sort().join(','), APPS.length, PROJECTS.length, presence ? 1 : 0].join('|')
}
function indice() {
  const k = chiaveRicerca()
  if (!indiceRicerca || indiceChiave !== k) {
    indiceChiave = k
    indiceRicerca = searchItems().map((it) => ({
      ...it,
      _cerca: norm(`${it.label} ${it.sub || ''} ${it.words || ''} ${it.group}`),
      _etichetta: norm(it.label),
    }))
  }
  return indiceRicerca
}
function preparaRicerca() {
  if (indiceRicerca) return
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 500))
  idle(() => { if (!document.hidden) { try { indice() } catch {} } }, { timeout: 3000 })
}
function searchItems() {
  const u = ui(), s = provate(), primi = daProvare(5).map((p) => p.key)
  const gioca = APPS.flatMap((p) => p.play.map(([label, href], i) => ({ group: spot().subito, label, sub: label === p.title ? verbo(p) : p.title, words: `${p.title} ${p.tags.map((x) => x[0]).join(' ')}`, ico: MEDIA[p.key] ? `<img src="${esc(MEDIA[p.key].cover)}" alt="">` : I[p.kind], play: true, top: i === 0 && primi.includes(p.key), giro: primi.includes(p.key) ? primi.indexOf(p.key) : 99, fresh: isNew(p) || !provata(p, s), run: () => lancia(href, label) })))
  gioca.sort((a, b) => b.top - a.top || a.giro - b.giro)
  return [
    ...gioca,
    ...TABS.map((k) => ({ group: u.pages, label: tabLabel(k), ico: k === 'chat' ? I.chat.replace('width="18" height="18"', 'width="15" height="15"') : I.search, run: () => showTab(k) })),
    ...PROJECTS.map((p) => ({ group: u.tabs.projects, label: p.title, sub: u.kind[p.kind], words: `${p.tags.map((x) => x[0]).join(' ')} ${projText(p.key).card}`, ico: MEDIA[p.key] ? `<img src="${esc(MEDIA[p.key].cover)}" alt="">` : I[p.kind], run: () => { showTab('projects'); openProject(p.key) } })),
    ...[...SOCIALS, ...PERSONAL_SOCIALS].map((s) => ({ group: u.tabs.social, label: s.name, sub: s.handle, ico: socialIcon(s), run: () => window.open(s.url, '_blank', 'noopener,noreferrer') })),
    { group: u.actions, label: theme === 'dark' ? u.theme.light : u.theme.dark, ico: theme === 'dark' ? I.sun : I.moon, run: toggleTheme },
    { group: u.actions, label: u.copyUser, sub: username(), ico: I.copy, run: () => copy(username()) },
    ...(account() ? [] : [{ group: u.actions, label: acc().join, sub: acc().sub, ico: I_ACC, run: () => access('accedi') }]),
    { group: u.actions, label: acc().news, ico: I_ACC, run: () => access('novita') },
    { group: u.actions, label: acc().gift, sub: 'Instagram', ico: I_ACC, run: () => access('premio') },
    ...LANGS.filter((l) => l.code !== lang).map((l) => ({ group: u.language, label: l.name, sub: l.code.toUpperCase(), ico: `<img src="${flag(l.flag)}" alt="">`, run: () => setLang(l.code) })),
  ]
}
function openSearch() {
  if (qs) return
  closeMenus()
  const u = ui(), items = indice()
  const root = document.createElement('div')
  root.className = 'qs'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', u.search)
  root.innerHTML = `<div class="qs__bg" data-close></div><div class="qs__panel">
    <p class="qs__hint">${esc(u.searchHint)}</p>
    <input class="qs__input" type="text" role="combobox" aria-expanded="true" aria-controls="qs-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(u.searchPh)}" aria-label="${esc(u.search)}">
    <ul class="qs__list" id="qs-list" role="listbox"></ul>
    <p class="sr" data-conta role="status" aria-live="polite"></p>
    <div class="qs__foot"><span><kbd>↑</kbd> <kbd>↓</kbd> ${esc(u.kNav)}</span><span><kbd>↵</kbd> ${esc(u.kOpen)}</span><span><kbd>esc</kbd> ${esc(u.kClose)}</span><span class="qs__foot-conta" data-conta-vis aria-hidden="true"></span></div></div>`
  const input = $('input', root), list = $('ul', root), conta = $('[data-conta]', root), contaVis = $('[data-conta-vis]', root)
  let found = [], sel = 0, debounce = 0
  const draw = () => {
    const testo = input.value.trim()
    const q = norm(testo)
    if (!q) found = items.filter((it) => it.group !== u.language && it.group !== u.tabs.social && (!it.play || it.top))
    else {
      found = items.filter((it) => it._cerca.includes(q))
      const rank = (it) => (it._etichetta.startsWith(q) ? 0 : it._etichetta.includes(q) ? 1 : 2)
      const rango = new Map()
      for (const it of found) { const r = rank(it), g = rango.get(it.group); if (g == null || r < g) rango.set(it.group, r) }
      const groups = [...rango.keys()].sort((g1, g2) => rango.get(g1) - rango.get(g2))
      found = groups.flatMap((g) => found.filter((it) => it.group === g).sort((x, y) => rank(x) - rank(y)))
    }
    sel = Math.min(sel, Math.max(0, found.length - 1))
    let group = ''
    list.innerHTML = found.length
      ? found.map((it, i) => `${it.group !== group ? `<li class="qs__group" role="presentation">${esc(group = it.group)}</li>` : ''}<li role="presentation"><button type="button" class="qs__item" role="option" id="qs-${i}" data-i="${i}" data-etichetta="${esc(it.label)}" aria-selected="${i === sel}" tabindex="-1"><span class="ico">${it.ico || ''}</span><span>${esc(it.label)}</span>${it.play && it.fresh ? `<span class="qs__nuovo" title="${esc(spot().mai)}" aria-hidden="true">★</span>` : ''}${it.sub ? `<span class="sub${it.play ? ' sub--play' : ''}">${it.play ? '▶ ' : ''}${esc(it.sub)}</span>` : ''}</button></li>`).join('')
      : `<li class="qs__empty" role="presentation"><span>${esc(car().nessunRisultato(testo))}</span><button type="button" class="qs__svuota" data-svuota>${esc(car().svuota)}</button></li>`
    input.setAttribute('aria-activedescendant', found.length ? `qs-${sel}` : '')
    const messaggio = q ? car().risultati(found.length) : ''
    if (conta.textContent !== messaggio) conta.textContent = messaggio
    contaVis.textContent = messaggio
  }
  const flush = () => {
    clearTimeout(debounce)
    debounce = 0
    sel = 0
    draw()
  }
  const mark = (i) => { sel = (i + found.length) % Math.max(1, found.length); for (const b of $$('.qs__item', list)) b.setAttribute('aria-selected', +b.dataset.i === sel); $(`#qs-${sel}`, list)?.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', `qs-${sel}`) }
  const run = (i) => { const it = found[i]; if (!it) return; closeSearch(); it.run() }
  input.addEventListener('input', () => {
    clearTimeout(debounce)
    debounce = setTimeout(() => {
      debounce = 0
      sel = 0
      draw()
    }, 60)
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeSearch() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); mark(sel + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(sel - 1) }
    else if (e.key === 'Enter') { e.preventDefault(); if (debounce) flush(); run(sel) }
    else if (e.key === 'Tab') e.preventDefault()
  })
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeSearch()
    if (e.target.closest('[data-svuota]')) { input.value = ''; flush(); input.focus({ preventScroll: true }); return }
    const b = e.target.closest('.qs__item')
    if (!b) return
    if (debounce) {
      const etichetta = b.dataset.etichetta
      flush()
      run(found.findIndex((it) => it.label === etichetta))
    } else run(+b.dataset.i)
  })
  list.addEventListener('pointermove', (e) => { const b = e.target.closest('.qs__item'); if (b && +b.dataset.i !== sel) mark(+b.dataset.i) })
  document.body.appendChild(root)
  qs = { root, last: document.activeElement }
  draw()
  requestAnimationFrame(() => root.classList.add('is-on'))
  input.focus({ preventScroll: true })
}

function closeSearch() {
  if (!qs) return
  const { root, last } = qs
  qs = null
  root.classList.remove('is-on')
  setTimeout(() => root.remove(), 170)
  last?.focus?.({ preventScroll: true })
}
$('#search-btn').addEventListener('click', openSearch)
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); qs ? closeSearch() : openSearch() }
  else if (e.key === '/' && !typing && !modal && !qs && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openSearch() }
})

function applyLang() {
  const u = ui(), l = LANGS.find((x) => x.code === lang) || LANGS[0]
  document.documentElement.lang = lang
  renderAcc()
  $('#lang-flag').src = flag(l.flag)
  $('#lang-code').textContent = l.code.toUpperCase()
  $('#lang-btn').setAttribute('aria-label', u.language); $('#lang-btn').title = u.language
  $('#search-btn').setAttribute('aria-label', u.search); $('#search-btn').title = `${u.search} (Ctrl K)`
  $('#skip').textContent = u.skip
  $('#msg-label').textContent = u.message
  $('#copy-btn').innerHTML = I.copy; $('#copy-btn').setAttribute('aria-label', u.copyUser); $('#copy-btn').title = u.copyUser
  $('#more-btn').innerHTML = I.dots; $('#more-btn').setAttribute('aria-label', u.more); $('#more-btn').title = u.more
  $('#h-since').textContent = u.memberSince
  $('#h-socials').textContent = u.otherSocials
  applyTheme()
  renderCard()
  renderTabs()
  renderPanel()
  preparaRicerca()
  if (modal) { const k = modal.key; closeProject({ instant: true, pop: false }); openProject(k, { push: false }) }
}

function onPresence(d) {
  if (!d || !d.discord_user) return
  presence = d
  renderCard()
  chiSono.presenza(d.discord_status)
  if (activeTab === 'activity') renderActivity()
  for (const f of liveListeners) { try { f(d) } catch (e) { console.error(e) } }
}
function connectLanyard() {
  let ws, beat, retry = 0, polling = null
  const poll = async () => { try { const j = await (await fetch(`https://api.lanyard.rest/v1/users/${ID}`, { cache: 'no-store' })).json(); if (j?.success) onPresence(j.data) } catch {} }
  poll()
  const open = () => {
    try { ws = new WebSocket('wss://api.lanyard.rest/socket') } catch { polling ??= setInterval(poll, 60000); return }
    ws.addEventListener('message', (e) => {
      let m; try { m = JSON.parse(e.data) } catch { return }
      if (m.op === 1) {
        clearInterval(beat)
        beat = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ op: 3 })), m.d?.heartbeat_interval ?? 30000)
        ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: ID } }))
        retry = 0
        if (polling) { clearInterval(polling); polling = null }
      } else if (m.op === 0 && (m.t === 'INIT_STATE' || m.t === 'PRESENCE_UPDATE')) onPresence(m.d)
    })
    ws.addEventListener('close', () => { clearInterval(beat); polling ??= setInterval(poll, 60000); setTimeout(open, Math.min(30000, 3000 * 2 ** retry++)) })
    ws.addEventListener('error', () => { try { ws.close() } catch {} })
  }
  open()
}

async function loadProfile() {
  try {
    const r = await fetch(`${CONFIG.profileApi}${ID}`, { cache: 'no-store' })
    if (!r.ok) return
    const d = await r.json()
    const u = d.user || {}, up = d.user_profile || {}
    if (!fisso('theme') && Array.isArray(up.theme_colors) && up.theme_colors.length === 2) profile.theme = up.theme_colors.map((c) => '#' + Number(c).toString(16).padStart(6, '0'))
    if (!fisso('banner')) {
      if ('banner' in u) profile.banner = u.banner
      if (/^#[0-9a-f]{6}$/i.test(u.banner_color || '')) profile.bannerColor = u.banner_color
    }
    if (u.display_name_styles) profile.nameStyle = u.display_name_styles
    if (!fisso('avatar') && typeof u.avatar === 'string') profile.avatar = u.avatar
    if (u.primary_guild) profile.guild = u.primary_guild.identity_enabled ? { tag: u.primary_guild.tag, id: u.primary_guild.identity_guild_id, badge: u.primary_guild.badge } : null
    if (Array.isArray(d.badges)) profile.badges = d.badges.map((b) => ({ id: b.id, icon: b.icon, description: b.description, link: b.link }))
    if (Array.isArray(d.widgets)) profile.widgets = d.widgets
    const sku = (v) => (/^\d+$/.test(String(v ?? '')) ? String(v) : null)
    if ('profile_effect' in up && !fisso('effect')) profile.effectSku = sku(up.profile_effect?.sku_id)
    if (Array.isArray(up.collectibles)) profile.frameSku = sku(up.collectibles.find((c) => c.type === 3)?.sku_id)
    if ('avatar_decoration_data' in u && !fisso('decoration')) {
      profile.decoration = u.avatar_decoration_data?.asset || null
      profile.decorationSku = sku(u.avatar_decoration_data?.sku_id)
    }
    applyTheme()
    renderCard()
    if (activeTab === 'social') renderSocial()
    discordWidgets?.aggiorna()
    await loadCollectibles()
  } catch {}
}
async function loadCollectibles() {
  await Promise.all([profile.effectSku, profile.frameSku, profile.decorationSku].filter(Boolean).map(loadCollectible))
  mountFx()
  if (activeTab === 'activity') renderActivity()
}
const DISCORD_LOCALE = { it: 'it', en: 'en-US', es: 'es-ES', fr: 'fr', de: 'de', pt: 'pt-BR', ru: 'ru', ja: 'ja', zh: 'zh-CN' }
async function loadCollectible(sku) {
  const key = `pzkko-col-${sku}-${lang}`
  try {
    const c = JSON.parse(store.get(key) || 'null')
    if (c && Date.now() - c.at < 864e5) { collectibles[sku] = c.v; return }
  } catch {}
  try {
    const r = await fetch(`${CONFIG.collectiblesApi}${sku}`, { headers: { 'X-Discord-Locale': DISCORD_LOCALE[lang] || 'en-US' } })
    if (!r.ok) return
    const d = await r.json(), it = d.items?.[0] || {}
    let v = null
    if (d.type === 1 && Array.isArray(it.effects)) v = { name: d.name, type: 1, thumb: it.thumbnailPreviewSrc, still: it.reducedMotionSrc, width: it.effects[0]?.width, height: it.effects[0]?.height, layers: it.effects.map((e) => ({ src: e.src, loop: !!e.loop, duration: +e.duration || 0, start: +e.start || 0, loopDelay: +e.loopDelay || 0 })) }
    else if (d.type === 3 && Array.isArray(it.layers)) v = { name: d.name, type: 3, inner: +it.inner_width || 0, top: +it.overflow_top || 0, bottom: +it.overflow_bottom || 0, side: +it.overflow_horizontal || 0, layers: it.layers.filter((l) => l.type === 'staple' && l.anchor === 'top').map((l) => ({ id: String(l.id), order: l.order })) }
    else if (d.type === 0) v = { name: d.name, type: 0 }
    if (!v) return
    collectibles[sku] = v
    store.set(key, JSON.stringify({ at: Date.now(), v }))
  } catch {}
}
let effect = null, fxKey = ''
function mountFx() {
  const card = $('#card')
  const frame = profile.frameSku ? collectibles[profile.frameSku] : null
  mountFrame(card, profile.frameSku, frame?.type === 3 ? frame : null)
  const eff = profile.effectSku ? collectibles[profile.effectSku] : null
  const key = `${profile.effectSku}|${eff?.layers?.length || 0}`
  if (key !== fxKey) {
    fxKey = key
    effect?.stop()
    const start = () => { effect = mountEffect($('#fx'), eff?.type === 1 ? eff : null, { intro: wide.matches, heavy }) }
    if (document.readyState === 'complete') start(); else addEventListener('load', () => setTimeout(start, 300), { once: true })
  }
  placeCard()
}
$('#avatar-box').addEventListener('click', () => effect?.replay())

function placeCard() {
  const card = $('#card'), shell = $('.shell')
  const top = parseFloat(getComputedStyle(shell).marginTop) || 0
  const h = card.offsetHeight
  card.style.setProperty('--card-top', `${Math.round(h + top + 20 > innerHeight ? Math.min(top, innerHeight - h - 20) : top)}px`)
}
const barEl = $('#bar'), panelEl = $('#panel')
const sentinella = document.createElement('div')
sentinella.className = 'bar-sentinel'
sentinella.setAttribute('aria-hidden', 'true')
panelEl.insertBefore(sentinella, panelEl.firstChild)
function aggiornaStuck() {
  const rootTop = wide.matches ? panelEl.getBoundingClientRect().top : 0
  barEl.classList.toggle('is-stuck', sentinella.getBoundingClientRect().top < rootTop - 1)
}
let ioBar = null
function observaBar() {
  ioBar?.disconnect()
  ioBar = new IntersectionObserver(aggiornaStuck, { root: wide.matches ? panelEl : null })
  ioBar.observe(sentinella)
}
observaBar()
wide.addEventListener?.('change', observaBar)
quandoFerma(aggiornaStuck)
aggiornaStuck()
addEventListener('resize', () => { placeCard(); moveInk(); aggiornaStuck() })
new ResizeObserver(() => { placeCard(); aggiornaStuck() }).observe($('#card'))
document.fonts?.ready.then(() => { moveInk(); aggiornaStuck() })

const ACC = {
  it: { join: 'Entra in pzkko.it', sub: '1.000 $pzk di benvenuto', wallet: 'Portafoglio', news: 'Novità', gift: 'Regalo: +2.000 $pzk', giftWait: 'Regalo: pzkko controlla', gifts: (n) => `Regali da decidere (${n})`, out: 'Esci dal conto', bye: 'Uscito dal conto' },
  en: { join: 'Join pzkko.it', sub: '1,000 $pzk to start', wallet: 'Wallet', news: 'What’s new', gift: 'Gift: +2,000 $pzk', giftWait: 'Gift: pzkko is checking', gifts: (n) => `Gifts to decide (${n})`, out: 'Log out', bye: 'Logged out' },
}
const acc = () => ACC[lang] || ACC.en
const I_ACC = svg('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>', { s: 16, w: 2.4 })
const I_WALLET = svg('<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 13.500h2"/>', { s: 16, w: 2.4 })
let pzkMod = null
let portafoglio = null
const apriPortafoglio = (sezione, trigger = null) => {
  const azione = segnaAzione(trigger, car().aproPortafoglio)
  return (portafoglio ??= import('/portafoglio/portafoglio.js').catch((e) => { portafoglio = null; throw e }))
    .then((m) => m.apri(sezione))
    .then((esito) => { azione.fine(); return esito })
    .catch((e) => {
      console.error(e)
      portafoglio = null
      azione.fine()
      toastErrore(car().erroreApri, () => apriPortafoglio(sezione))
    })
}
document.addEventListener('pzkko-wallet', (e) => apriPortafoglio(e.detail?.sezione, e.detail?.origine))
const account = () => { if (pzkMod) return pzkMod.conto(); try { return JSON.parse(localStorage.getItem('pzkko-wallet') || 'null')?.conto ?? null } catch { return null } }
const premiDaDecidere = () => { if (pzkMod) return pzkMod.premi(); try { return JSON.parse(localStorage.getItem('pzkko-wallet') || 'null')?.premi ?? [] } catch { return [] } }
const access = (what, ...a) => {
  const conAttesa = what !== 'arrivo'
  if (conAttesa) mostraAttesaVolo(car().apro)
  const fine = () => { if (conAttesa) fermaAttesaVolo() }
  return import('/accesso/accesso.js')
    .then((m) => { fine(); return m[what](...a) })
    .catch((e) => {
      console.error(e)
      fine()
      toastErrore(car().erroreApri, () => access(what, ...a))
    })
}
function renderAcc() {
  const b = $('#acc-btn'), c = account()
  if (!b) return
  const regali = c ? premiDaDecidere().length : 0
  b.classList.toggle('btn--join', !c); b.classList.toggle('btn--ghost', !!c)
  b.setAttribute('aria-haspopup', c ? 'menu' : 'dialog')
  b.innerHTML = c
    ? `<i class="acc__dot"></i><span class="acc__name">${esc(c.nome)}</span>${regali ? `<i class="acc__badge" title="${esc(acc().gifts(regali))}">${regali}</i>` : ''}<span class="acc__pzk">$pzk ${Number(c.pzk || 0).toLocaleString(locale(), { maximumFractionDigits: 1 })}</span>`
    : `${I_ACC}<span>${esc(acc().join)}</span><small>${esc(acc().sub)}</small>`
}
$('#acc-btn').addEventListener('click', (e) => {
  const c = account()
  if (!c) {
    const azione = segnaAzione(e.currentTarget, car().apro)
    import('/accesso/accesso.js').then((m) => { azione.fine(); return m.accedi() }).catch((err) => {
      console.error(err)
      azione.fine()
      toastErrore(car().erroreApri, () => $('#acc-btn')?.click())
    })
    return
  }
  const st = c.seguo?.stato, regali = premiDaDecidere().length
  showMenu(e.currentTarget, `
    <button role="menuitem" tabindex="-1" data-v="portafoglio">${I_WALLET}${esc(acc().wallet)}</button>
    <button role="menuitem" tabindex="-1" data-v="novita">${I.search}${esc(acc().news)}</button>
    ${regali ? `<button role="menuitem" tabindex="-1" data-v="premi">${I_ACC}${esc(acc().gifts(regali))}</button>` : ''}
    ${st === 'dato' ? '' : `<button role="menuitem" tabindex="-1" data-v="premio">${I_ACC}${esc(st === 'attesa' ? acc().giftWait : acc().gift)}</button>`}<hr>
    <button role="menuitem" tabindex="-1" data-v="esci">${I.copy}${esc(acc().out)}</button>`, async (v, ctx) => {
    if (v === 'portafoglio') return apriPortafoglio(null, ctx?.item || ctx?.btn)
    if (v !== 'esci') return access(v)
    let p = pzkMod
    if (!p) {
      mostraAttesaVolo(car().apro)
      p = await import('/giochi/pzk.js').catch((err) => { console.error(err); toastErrore(car().erroreApri, () => $('#acc-btn')?.click()); return null })
      fermaAttesaVolo()
    }
    if (!p) return false
    try {
      await p.esci(); renderAcc(); toast(acc().bye)
    } catch (err) {
      console.error(err)
      toastErrore(car().erroreApri, () => $('#acc-btn')?.click())
    }
  })
})
addEventListener('storage', (e) => { if (e.key === 'pzkko-wallet' || e.key === null) renderAcc() })
document.addEventListener('pzkko-accesso', renderAcc)
function mountAccess() {
  const go = () => import('/giochi/pzk.js').then((p) => {
    pzkMod = p; p.osserva(renderAcc); p.alCambioConto(renderAcc); renderAcc()
    if (new URLSearchParams(location.search).has('premio') || (!modal && !qs && !first.proj)) access('arrivo')
  }).catch(() => {})
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 300))
  if (document.readyState === 'complete') setTimeout(idle, 700); else addEventListener('load', () => setTimeout(idle, 700), { once: true })
}

$('#msg').href = `https://discord.com/users/${ID}`
$('#avatar').addEventListener('error', (e) => { if (!e.currentTarget.src.endsWith('/ritratto.png')) { shown.avatar = '/ritratto.png'; e.currentTarget.src = '/ritratto.png' } })
$('#banner').addEventListener('error', (e) => { e.currentTarget.hidden = true })
$('#deco').addEventListener('error', (e) => { e.currentTarget.hidden = true })
if (location.hash === '#community') history.replaceState(null, '', `${location.pathname}${location.search}#bacheca`)
const first = parseHash()
if (first.tab && TABS.includes(first.tab)) activeTab = first.tab
for (const p of $$('.tabpanel')) p.hidden = p.id !== `panel-${activeTab}`
applyLang()
mountParallax($('#card'))
mountFx()
connectLanyard()
loadProfile()
setInterval(loadProfile, 10 * 60 * 1000)
if (first.proj) openProject(first.proj, { push: false })
mountAccess()
volantinoDelGiorno()

export { onPresence }

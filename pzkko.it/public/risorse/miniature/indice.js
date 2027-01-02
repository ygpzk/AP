import * as kit from './strumenti.js'
import { MEDIA } from '../immagini.js'
import { inScrollActive, quandoFerma } from '../pausa-scorrimento.js'
import { caricaFoglio } from '../foglio.js'

const moduli = {'email': 'posta', 'plotter': 'tracciatore', 'pzkmaps': 'mappe', 'synth': 'sintetizzatore', 'trivia': 'domande', 'virtual': 'calcio', 'wrapped': 'riepilogo'}
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches
const PASSO = 1000 / 60
const vive = new Map()
let raf = 0, ultimo = 0, fisso = null, avviato = false

const cssUrl = new URL('./miniature.css', import.meta.url).href

const vista = new IntersectionObserver((voci) => {
  for (const v of voci) {
    const voce = vive.get(v.target)
    if (!voce) continue
    voce.visibile = v.isIntersecting
    if (voce.visibile) parti()
  }
}, { rootMargin: '120px' })

const misura = new ResizeObserver((voci) => {
  for (const v of voci) {
    const voce = vive.get(v.target)
    if (voce) dimensiona(voce)
  }
})

function dimensiona(voce) {
  const r = voce.el.getBoundingClientRect()
  const w = Math.round(r.width), h = Math.round(r.height)
  if (!w || !h) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  if (w === voce.m.w && h === voce.m.h && dpr === voce.m.dpr) return
  voce.m.w = w
  voce.m.h = h
  voce.m.dpr = dpr
  voce.cv.width = Math.round(w * dpr)
  voce.cv.height = Math.round(h * dpr)
  try { voce.api?.ridimensiona?.(w, h) } catch (e) { rotto(voce, e) }
  if (voce.api && voce.fermo) appenaFerma(() => { if (vive.has(voce.el)) disegnaFermo(voce) })
  else if (voce.api) disegna(voce, 0)
}

function disegna(voce, dt) {
  const { g, m } = voce
  g.setTransform(m.dpr, 0, 0, m.dpr, 0, 0)
  try { voce.api.frame(m.t, dt) } catch (e) { rotto(voce, e) }
}

function disegnaFermo(voce) {
  const T = voce.tempo ?? voce.api.fermo ?? 2.5
  voce.m.su = voce.el.closest('[data-mini-su]') ? 1 : 0
  const passi = Math.min(60 * 30, Math.round(T * 60))
  voce.m.t = 0
  for (let i = 0; i < passi; i++) {
    voce.m.t = i / 60
    if (i < passi - 1) { voce.g.setTransform(voce.m.dpr, 0, 0, voce.m.dpr, 0, 0); try { voce.api.frame(voce.m.t, 1 / 60) } catch (e) { return rotto(voce, e) } }
  }
  voce.m.t = T
  disegna(voce, 1 / 60)
}

function rotto(voce, e) {
  console.warn(`[miniature] ${voce.m.chiave}:`, e)
  chiudi(voce)
}

function chiudi(voce) {
  vive.delete(voce.el)
  vista.unobserve(voce.el)
  misura.unobserve(voce.el)
  try { voce.api?.chiudi?.() } catch {}
  voce.cv.remove()
  voce.el.classList.remove('is-vivo', 'art--senza-titolo', 'art--con-cattura')
}

function giro(ora) {
  raf = 0
  if (document.hidden || ridotto || inScrollActive()) return
  let attive = 0
  for (const voce of vive.values()) if (voce.visibile && voce.api && !voce.fermo) attive++
  if (!attive) return
  raf = requestAnimationFrame(giro)
  if (ora - ultimo < PASSO - 1.5) return
  const dt = Math.min(0.05, ultimo ? (ora - ultimo) / 1000 : PASSO / 1000)
  ultimo = ora
  for (const voce of [...vive.values()]) {
    if (!voce.el.isConnected) { chiudi(voce); continue }
    if (!voce.visibile || !voce.api || voce.fermo) continue
    const m = voce.m
    m.su += ((voce.sopra ? 1 : 0) - m.su) * Math.min(1, dt * 7)
    if (Math.abs(m.su - (voce.sopra ? 1 : 0)) < 0.002) m.su = voce.sopra ? 1 : 0
    m.t += dt
    disegna(voce, dt)
  }
}
function parti() {
  if (raf || ridotto || document.hidden || inScrollActive()) return
  ultimo = 0
  raf = requestAnimationFrame(giro)
}

function appenaFerma(fn) {
  if (!inScrollActive()) return fn()
  const via = quandoFerma(() => { via(); fn() })
}

async function monta(el) {
  if (vive.has(el) || el.dataset.miniFatto) return
  const chiave = el.dataset.mini
  if (!chiave || !/^[a-z0-9-]+$/.test(chiave)) return
  el.dataset.miniFatto = '1'
  let crea
  try { [, crea] = await Promise.all([caricaFoglio(cssUrl), import(`./${moduli[chiave] ?? chiave}.js`).then((m) => m.default)]) } catch { return }
  if (typeof crea !== 'function' || !el.isConnected) return
  const cs = getComputedStyle(el)
  const cv = document.createElement('canvas')
  cv.className = 'art__vivo'
  cv.setAttribute('aria-hidden', 'true')
  const g = cv.getContext('2d')
  const cover = MEDIA[chiave]?.cover || null
  const m = {
    chiave, cv, g, w: 0, h: 0, dpr: 1, t: 0, su: 0, kit,
    titolo: el.querySelector('.art__title')?.textContent || '',
    c1: cs.getPropertyValue('--c1').trim() || '#9d00ff',
    c2: cs.getPropertyValue('--c2').trim() || '#2a0047',
    ink: cs.getPropertyValue('--ink').trim() || '#ffffff',
    font: (cs.getPropertyValue('--af').trim() || 'Pricedown').replace(/['"]/g, ''),
    cattura: cover,
    ridotto,
    fermo: false,
  }
  const tempo = el.dataset.miniT != null && Number.isFinite(+el.dataset.miniT) ? +el.dataset.miniT : fisso
  const voce = { el, cv, g, m, api: null, visibile: false, sopra: false, tempo, fermo: ridotto || tempo != null }
  m.fermo = voce.fermo
  if (el.closest('[data-mini-su]')) voce.sopra = true
  vive.set(el, voce)
  el.prepend(cv)
  const tasto = el.closest('.media, button, a') || el
  const su = () => { voce.sopra = true; parti() }
  const giu = () => { voce.sopra = false }
  tasto.addEventListener('pointerenter', su)
  tasto.addEventListener('pointerleave', giu)
  tasto.addEventListener('focusin', su)
  tasto.addEventListener('focusout', giu)
  dimensiona(voce)
  misura.observe(el)
  vista.observe(el)
  try { voce.api = await crea(m) } catch (e) { return rotto(voce, e) }
  if (!voce.api || typeof voce.api.frame !== 'function' || !vive.has(el)) return chiudi(voce)
  el.classList.add('is-vivo')
  if (voce.api.titolo === false) el.classList.add('art--senza-titolo')
  if (voce.api.cattura === true) el.classList.add('art--con-cattura')
  else el.querySelector('.art__shot video')?.remove()
  dimensiona(voce)
  if (voce.fermo) appenaFerma(() => { if (vive.has(el)) disegnaFermo(voce) })
  else { disegna(voce, 0); parti() }
  el.dispatchEvent(new CustomEvent('mini:pronta', { bubbles: true }))
}

const vicino = new IntersectionObserver((voci) => {
  for (const v of voci) if (v.isIntersecting) {
    vicino.unobserve(v.target)
    appenaFerma(() => monta(v.target))
  }
}, { rootMargin: '400px' })
const prenota = (el) => { if (!el.dataset.miniFatto) vicino.observe(el) }
function cerca(root = document) {
  for (const el of root.querySelectorAll?.('.art[data-mini]') || []) prenota(el)
}

export function avvia(opz = {}) {
  if (avviato) return
  avviato = true
  if (opz.fisso != null && Number.isFinite(+opz.fisso)) fisso = +opz.fisso
  cerca()
  new MutationObserver((cambi) => {
    for (const c of cambi) for (const n of c.addedNodes) if (n.nodeType === 1) {
      if (n.matches?.('.art[data-mini]')) prenota(n)
      else cerca(n)
    }
    for (const voce of [...vive.values()]) if (!voce.el.isConnected) chiudi(voce)
  }).observe(document.body, { childList: true, subtree: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) parti() })
  quandoFerma(() => parti())
}

export const elenco = () => [...vive.values()].map((v) => ({ chiave: v.m.chiave, visibile: v.visibile, w: v.m.w, h: v.m.h }))

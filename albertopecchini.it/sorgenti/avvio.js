import { initHeader, initMenu, initProgress, initTransitions, initActions } from './interfaccia/navigazione.js'
import { initReveal, initCounters, initParallax, initCursor, initMagnetic, initHoverPreview, initScrollPreview } from './interfaccia/movimento.js'
import { initHero, initCarousel, initMethod, initSpy, initSectionIndicator } from './interfaccia/sezioni.js'
import { initFilters } from './interfaccia/filtri.js'
import { initLightbox, initCopy } from './interfaccia/comandi.js'
import { initForm } from './interfaccia/modulo.js'
import { initPebbles } from './interfaccia/sasso.js'
import { initMascots } from './interfaccia/mascotte.js'
import { initPuppets } from './interfaccia/burattino.js'
import { initLume, initSpot } from './interfaccia/lume.js'

const onDemand = (selector, name, load) =>
  Object.defineProperty(
    () => {
      if (!document.querySelector(selector)) return
      load()
        .then((m) => m[name]())
        .catch((error) => console.error(`[site] ${name}:`, error))
    },
    'name',
    { value: name },
  )

const initCanvas = onDemand('[data-canvas]', 'initCanvas', () => import('./interfaccia/tela.js'))
const initViewer = onDemand('[data-viewer]', 'initViewer', () => import('./interfaccia/visore.js'))
const initEmail = onDemand('[data-email]', 'initEmail', () => import('./interfaccia/posta.js'))
const initInk = onDemand('[data-ink]', 'initInk', () => import('./interfaccia/inchiostro.js'))
const initJelly = onDemand('[data-jelly]', 'initJelly', () => import('./interfaccia/gelatina.js'))
const initWrapped = onDemand('[data-wrapped]', 'initWrapped', () => import('./interfaccia/riepilogo.js'))
const initLive = onDemand('[data-live]', 'initLive', () => import('./interfaccia/dal-vivo.js'))
const initTempo = onDemand('[data-tempo]', 'initTempo', () => import('./interfaccia/tempo.js'))

const modules = [
  initTransitions,
  initHeader,
  initMenu,
  initProgress,
  initActions,
  initFilters,
  initReveal,
  initCounters,
  initHero,
  initCarousel,
  initMethod,
  initSpy,
  initSectionIndicator,
  initLightbox,
  initCopy,
  initForm,
  initPebbles,
  initMascots,
  initPuppets,
  initCanvas,
  initViewer,
  initEmail,
  initInk,
  initJelly,
  initWrapped,
  initLive,
  initTempo,
  initParallax,
  initLume,
  initSpot,
  initMagnetic,
  initCursor,
  initHoverPreview,
  initScrollPreview,
]

for (const init of modules) {
  try {
    init()
  } catch (error) {
    console.error(`[site] ${init.name}:`, error)
  }
}

document.documentElement.classList.add('is-ready')

import { $, $$, clamp, reducedMotion, finePointer, announce } from './utilita.js'

export function initWrapped() {
  const stage = $('[data-wrapped-stage]')
  const scorrimento = $('[data-wrapped-scorrimento]')
  if (!stage || !scorrimento) return

  const slides = $$('[data-wslide]', scorrimento)
  const barra = $('[data-wrapped-barra]', stage)
  const contatore = $('[data-wrapped-contatore]', stage)
  const prima = $('[data-wrapped-prima]', stage)
  const dopo = $('[data-wrapped-dopo]', stage)
  const totale = slides.length
  if (!totale) return

  let corrente = -1
  let puntata = null

  const indice = () => clamp(Math.round(scorrimento.scrollTop / scorrimento.clientHeight), 0, totale - 1)

  const aggiorna = () => {
    const i = indice()
    if (i === puntata) puntata = null
    if (i === corrente) return
    const primaVolta = corrente === -1
    corrente = i
    slides.forEach((slide, j) => slide.classList.toggle('is-attiva', j === i))
    $$('.wslide__metodo[open]', scorrimento).forEach((d) => {
      if (!slides[i].contains(d)) d.open = false
    })
    if (barra) barra.style.setProperty('--avanzamento', String((i + 1) / totale))
    if (contatore) contatore.textContent = `${String(i + 1).padStart(2, '0')}/${String(totale).padStart(2, '0')}`
    if (!primaVolta) announce(`Slide ${i + 1} di ${totale}`)
  }

  const base = () => puntata ?? corrente

  const vai = (i) => {
    const dove = clamp(i, 0, totale - 1)
    puntata = dove
    scorrimento.scrollTo({ top: dove * scorrimento.clientHeight, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }

  let inCoda = false
  scorrimento.addEventListener(
    'scroll',
    () => {
      if (inCoda) return
      inCoda = true
      requestAnimationFrame(() => {
        inCoda = false
        aggiorna()
      })
    },
    { passive: true },
  )

  scorrimento.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const aperto = $('.wslide__metodo[open]', scorrimento)
    if (e.key === 'Escape' && aperto) {
      aperto.open = false
      aperto.querySelector('summary')?.focus()
      return
    }
    if (e.key === ' ' && e.target.closest('a, button, summary')) return
    const mosse = {
      ArrowDown: base() + 1,
      PageDown: base() + 1,
      ' ': e.shiftKey ? base() - 1 : base() + 1,
      ArrowUp: base() - 1,
      PageUp: base() - 1,
      Home: 0,
      End: totale - 1,
    }
    if (!(e.key in mosse)) return
    e.preventDefault()
    vai(mosse[e.key])
  })

  prima?.addEventListener('click', () => {
    scorrimento.focus({ preventScroll: true })
    vai(base() - 1)
  })
  dopo?.addEventListener('click', () => {
    scorrimento.focus({ preventScroll: true })
    vai(base() + 1)
  })

  let tocco = null
  scorrimento.addEventListener('pointerdown', (e) => {
    tocco = { x: e.clientX, y: e.clientY }
  })
  scorrimento.addEventListener('pointerup', (e) => {
    const inizio = tocco
    tocco = null
    if (!inizio || finePointer()) return
    if (Math.hypot(e.clientX - inizio.x, e.clientY - inizio.y) > 8) return
    if (e.target.closest('a, button, summary, .wslide__metodo[open]')) return
    const quota = (e.clientY - stage.getBoundingClientRect().top) / stage.clientHeight
    vai(quota < 0.35 ? base() - 1 : base() + 1)
  })

  stage.classList.add('is-pronto')
  aggiorna()
}

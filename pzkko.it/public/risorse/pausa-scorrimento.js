const conScrollend = 'onscrollend' in window
let inScroll = false
let timer = 0
const ascoltatori = new Set()

function fine() {
  clearTimeout(timer)
  if (!inScroll) return
  inScroll = false
  for (const fn of [...ascoltatori]) { try { fn() } catch {} }
}

addEventListener('scroll', () => {
  inScroll = true
  if (!conScrollend) { clearTimeout(timer); timer = setTimeout(fine, 200) }
}, { passive: true, capture: true })
if (conScrollend) addEventListener('scrollend', fine, { passive: true })

export const inScrollActive = () => inScroll
export function quandoFerma(fn) { ascoltatori.add(fn); return () => ascoltatori.delete(fn) }

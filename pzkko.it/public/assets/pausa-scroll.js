// pausa-scroll.js — «l'utente sta scorrendo?», per i loop che disegnano fotogramma per fotogramma.
// Mentre si scorre i loop si fermano: lo scroll resta fluido anche sui telefoni lenti e le
// animazioni ripartono quando il dito (o la rotella) si ferma. La fine dello scroll la dà
// l'evento `scrollend` (Chrome 114+, Firefox 109+, Safari 26.2+); dove manca (Safari vecchio)
// ci pensa un timer: 200 ms dopo l'ultimo evento di scroll.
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
  // senza scrollend il timer è l'unica uscita: gli eventi radi (rotella a scatti,
  // PagGiù, trascinamento della barra) non devono far ripartire i loop a metà scroll
  if (!conScrollend) { clearTimeout(timer); timer = setTimeout(fine, 200) }
}, { passive: true, capture: true })
if (conScrollend) addEventListener('scrollend', fine, { passive: true })

/** true mentre l'utente sta scorrendo la pagina (o un riquadro che scorre) */
export const inScrollActive = () => inScroll
/** chiama fn quando lo scroll si ferma; restituisce come smettere di ascoltarla */
export function quandoFerma(fn) { ascoltatori.add(fn); return () => ascoltatori.delete(fn) }

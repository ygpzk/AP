const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)')
const leds = new Set()
let lavori = 0, finoA = 0, timer = 0

export function collega(el) { if (el) leds.add(el) }
export function inizia() { lavori++; batti() }
export function finisci() { lavori = Math.max(0, lavori - 1); finoA = Math.max(finoA, Date.now() + 90) }
export function colpo(ms = 220) { finoA = Math.max(finoA, Date.now() + ms); batti() }
export async function mentre(promessa) { inizia(); try { return await promessa } finally { finisci() } }

function batti() {
  if (timer || !leds.size) return
  const giro = () => {
    const attivo = lavori > 0 || Date.now() < finoA
    if (!attivo) { timer = 0; for (const l of leds) l.classList.remove('lavora'); return }
    const acceso = RIDOTTO.matches ? true : Math.random() < 0.5
    for (const l of leds) l.classList.toggle('lavora', acceso)
    timer = setTimeout(giro, RIDOTTO.matches ? 200 : 18 + Math.random() * 60)
  }
  giro()
}

if (!window.__pzkkoLedFetch) {
  window.__pzkkoLedFetch = true
  const originale = window.fetch.bind(window)
  window.fetch = (...a) => { inizia(); return originale(...a).finally(finisci) }
}

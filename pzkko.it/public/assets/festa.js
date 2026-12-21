// Importato al primo cambio reale. Ogni scena possiede tutti i suoi nodi e le
// sue animazioni: anche un secondo skip durante lo strappo le elimina subito.
import { inScrollActive } from './pausa-scroll.js'

const ease = 'cubic-bezier(.16,.78,.26,1)'
const spring = 'cubic-bezier(.2,.95,.32,1.24)'
const piece = cls => Object.assign(document.createElement('span'), { className: cls })
const motion = matchMedia('(prefers-reduced-motion: reduce)')

export function festa({ box, outgoing, seed, first }, primary) {
  if (motion.matches || document.hidden || !box.animate) return
  const lean = !primary || inScrollActive() || navigator.connection?.saveData ||
    (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2
  const anims = []
  const layer = piece('fx-burst')
  layer.setAttribute('aria-hidden', 'true')
  const record = box.querySelector('.al-record')
  const sleeve = record.querySelector('.al-sleeve')
  const sticker = box.querySelector('.al-sticker')
  const start = document.timeline.currentTime
  const speed = lean ? .63 : 1
  const direction = seed % 2 ? 1 : -1
  let end
  function run(el, frames, delay, duration, easing = ease) {
    const a = el.animate(frames, { duration: duration * speed, delay: delay * speed, easing, fill: 'backwards' })
    if (start != null) a.startTime = start
    anims.push(a)
  }
  function clear() {
    clearTimeout(end)
    for (const a of anims) a.cancel()
    anims.length = 0
    motion.removeEventListener('change', clear)
    outgoing?.remove()
    layer.remove()
  }
  motion.addEventListener('change', clear)
  end = setTimeout(clear, 2450 * speed)
  box.append(layer)

  // La busta rimane 1:1; la pellicola si solleva insieme al vecchio disco.
  if (outgoing) {
    outgoing.classList.add('fx-out')
    record.append(outgoing)
    run(outgoing, [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-3%)', opacity: .95, offset: .48 },
      { transform: 'translateY(-10%)', opacity: 0 },
    ], 0, 435, 'ease-in')
  }
  const stroke = piece('fx-stroke')
  layer.append(stroke)
  run(stroke, [
    { transform: `translateX(${-104 * direction}%)`, opacity: .7 },
    { transform: 'translateX(0)', opacity: .63, offset: .58 },
    { transform: `translateX(${103 * direction}%)`, opacity: 0 },
  ], 210, 650, 'cubic-bezier(.53,.04,.22,.93)')
  run(sleeve, [
    { transform: 'translateY(6%)', opacity: 0 },
    { transform: 'translateY(0)', opacity: 1 },
  ], 310, 540, spring)
  // Solchi e centro sono solidali: lo strappo gira tutto il disco, non solo
  // l'etichetta (il giro continuo sta sul vinile, questo si somma sopra).
  run(sleeve.querySelector('.al-vinyl'), [{ transform: 'rotate(-195deg)' }, { transform: 'rotate(0)' }], 410, 940)
  run(sleeve.querySelector('.al-film'), [{ opacity: 0 }, { opacity: 1 }], 745, 330)
  run(box.querySelector('.al-track'), [
    { transform: 'scale(1.04) translateY(-4px)', opacity: .35 },
    { transform: 'scale(.98)', opacity: 1, offset: .68 },
    { transform: 'scale(1)', opacity: 1 },
  ], 630, 400)
  run(box.querySelector('.al-artists'), [
    { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' },
  ], 875, 390)
  run(sticker, [
    { transform: 'scale(1.7) rotate(-17deg)', opacity: 0 },
    { transform: 'scale(.9) rotate(4deg)', opacity: 1, offset: .65 },
    { transform: 'scale(1)', opacity: 1 },
  ], 1100, 460, spring)
  if (!primary) return clear
  if (first) {
    const star = piece('fx-star')
    layer.append(star)
    run(star, [
      { opacity: 0, transform: 'rotate(-20deg) scale(.5)' },
      { opacity: 1, transform: 'rotate(9deg) scale(1.1)', offset: .38 },
      { opacity: 0, transform: 'rotate(26deg) scale(1.3)' },
    ], 1070, 1110)
  }
  // Ritagli di carta, confinati alla custodia e al bordo superiore.
  const count = lean ? 5 : first ? 24 : 15
  for (let i = 0; i < count; i++) {
    const scrap = piece('fx-scrap')
    const angle = (i / count * 2 + (seed % 23) * .016) * Math.PI
    const distance = 46 + ((i * 43 + seed) % 70)
    const x = Math.cos(angle) * distance, y = Math.sin(angle) * distance * .7
    layer.append(scrap)
    run(scrap, [
      { opacity: 0, transform: 'translate(0,0) rotate(0) scale(.2)' },
      { opacity: .98, offset: .18 },
      { opacity: .9, transform: `translate(${x * .85}px,${y - 10}px) rotate(${180 + i * 7}deg)`, offset: .64 },
      { opacity: 0, transform: `translate(${x}px,${y + 22}px) rotate(${320 + i * 9}deg) scale(.65)` },
    ], 1390 + i % 4 * 39, 670 + i % 5 * 55, 'ease-out')
  }
  return clear
}

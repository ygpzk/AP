import { $, $$, onScroll, reducedMotion } from './utilita.js'

const PUPIL = 0.46
const ROOM = 1 - PUPIL - 0.06
const NEAR = 7

export function initMascots() {
  const els = $$('[data-mascot]')
  if (!els.length) return

  const mascots = els.map((el) => ({
    el,
    eyes: $$('.masc__eye', el).map((eye) => ({ eye, pupil: $('.masc__pupil', eye) })),
    nose: $('.masc__nose', el),
    visible: true,
    cross: false,
    wander: 0,
  }))

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const m = mascots.find((x) => x.el === e.target)
          if (m) m.visible = e.isIntersecting
        }
      },
      { rootMargin: '15%' },
    )
    mascots.forEach((m) => io.observe(m.el))
  }

  let px = null
  let py = null
  let last = 0
  let raf = null

  const box = (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rx: r.width / 2, ry: r.height / 2 }
  }

  const aim = (m, tx, ty, full = false) =>
    m.eyes.map(({ eye, pupil }) => {
      const b = box(eye)
      if (!b.rx) return null
      const dx = tx - b.x
      const dy = ty - b.y
      const d = Math.hypot(dx, dy) || 1
      const k = full ? 1 : Math.min(1, d / (b.rx * NEAR))
      return [pupil, ((dx / d) * b.rx * ROOM * k).toFixed(1), ((dy / d) * b.ry * ROOM * k).toFixed(1)]
    })

  const apply = (moves) =>
    moves.forEach((move) => {
      if (!move) return
      move[0].style.setProperty('--px', `${move[1]}px`)
      move[0].style.setProperty('--py', `${move[2]}px`)
    })

  const look = (m, tx, ty, full) => apply(aim(m, tx, ty, full))

  const onNose = (m) => {
    if (!m.nose || px === null) return false
    const b = box(m.nose)
    if (!b.rx) return false
    return ((px - b.x) / b.rx) ** 2 + ((py - b.y) / b.ry) ** 2 <= 1
  }

  const setCross = (m, cross) => {
    if (cross === m.cross) return
    m.cross = cross
    m.el.classList.toggle('is-cross', cross)
  }

  const update = () => {
    raf = null
    const moves = []
    const crosses = []
    for (const m of mascots) {
      if (!m.visible) continue
      const cross = onNose(m)
      crosses.push([m, cross])
      if (cross) {
        const b = box(m.nose)
        moves.push(...aim(m, b.x, b.y, true))
      } else if (px !== null) {
        moves.push(...aim(m, px, py))
      }
    }
    crosses.forEach(([m, cross]) => setCross(m, cross))
    apply(moves)
  }
  const schedule = () => {
    raf ??= requestAnimationFrame(update)
  }

  const track = (e) => {
    px = e.clientX
    py = e.clientY
    last = performance.now()
    mascots.forEach((m) => m.el.classList.remove('is-idle'))
    schedule()
  }
  addEventListener('pointermove', track, { passive: true })
  addEventListener('pointerdown', track, { passive: true })

  addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse') return
      const at = last
      setTimeout(() => {
        if (last !== at) return
        px = py = null
        mascots.forEach((m) => setCross(m, false))
      }, 1500)
    },
    { passive: true },
  )

  onScroll(() => px !== null && schedule())

  if (reducedMotion()) return

  setInterval(() => {
    const now = performance.now()
    if (px !== null && now - last < 3500) return
    for (const m of mascots) {
      if (!m.visible || m.cross) continue
      m.el.classList.add('is-idle')
      if (now < m.wander) continue
      m.wander = now + 1400 + Math.random() * 2600
      const b = box(m.el)
      look(m, b.x + (Math.random() * 2 - 1) * innerWidth * 0.5, b.y + (Math.random() * 2 - 1) * innerHeight * 0.4)
    }
  }, 600)

  for (const m of mascots) {
    const eyes = m.eyes.map((e) => e.eye)
    const shut = (ms) => {
      eyes.forEach((e) => e.classList.add('is-blink'))
      setTimeout(() => eyes.forEach((e) => e.classList.remove('is-blink')), ms)
    }
    const blink = () => {
      if (m.visible && !document.hidden) {
        shut(130)
        if (Math.random() < 0.25) setTimeout(() => shut(130), 260)
      }
      setTimeout(blink, 2600 + Math.random() * 4200)
    }
    setTimeout(blink, 1200 + Math.random() * 2500)
  }
}

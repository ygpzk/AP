import { $, $$, clamp, reducedMotion } from './utilita.js'

const DEG = Math.PI / 180
const PUPIL = 0.46
const ROOM = 1 - PUPIL - 0.06
const NEAR = 7
const IDLE = 3500
const BOW = 1500

const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180
const rand = (a, b) => a + Math.random() * (b - a)
const center = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }
}

const writes = []
const put = (el, prop, value) => writes.push(el, prop, value)
const flush = () => {
  for (let i = 0; i < writes.length; i += 3) writes[i].style.setProperty(writes[i + 1], writes[i + 2])
  writes.length = 0
}

export function initPuppets() {
  const roots = $$('[data-puppet]')
  if (!roots.length) return

  const still = reducedMotion()
  const pointer = { x: 0, y: 0, t: -Infinity }
  const active = (now) => now - pointer.t < IDLE
  const puppets = roots.map(build)


  let raf = null
  let then = 0
  const frame = (now) => {
    const dt = then ? Math.min(0.05, (now - then) / 1000) : 1 / 60
    then = now
    let any = false
    for (const P of puppets) {
      if (!P.visible) continue
      any = true
      measure(P)
    }
    for (const P of puppets) if (P.visible) step(P, dt, now)
    flush()
    raf = any ? requestAnimationFrame(frame) : ((then = 0), null)
  }
  const wake = () => {
    raf ??= requestAnimationFrame(frame)
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const P = puppets.find((p) => p.root === e.target)
          if (P) P.visible = e.isIntersecting
        }
        wake()
      },
      { rootMargin: '15%' },
    )
    puppets.forEach((P) => io.observe(P.root))
  } else {
    puppets.forEach((P) => (P.visible = true))
    wake()
  }

  const track = (e) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.t = performance.now()
  }
  addEventListener('pointermove', track, { passive: true })
  addEventListener('pointerdown', track, { passive: true })
  addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'mouse') return
      const at = pointer.t
      setTimeout(() => {
        if (pointer.t === at) pointer.t = -Infinity
      }, 1500)
    },
    { passive: true },
  )


  function build(root) {
    const rig = JSON.parse(root.dataset.rig)
    const P = { name: root.dataset.puppet, root, stage: $('.pup__stage', root), visible: false, parts: [], byId: {}, eyes: [], dragging: null }
    P.parts = $$('[data-part]', root).map((el) => {
      const id = el.dataset.part
      const cfg = rig[id] || null
      return { id, el, cfg, img: $(':scope > .pup__img', el), pin: $(':scope > .pup__pin', el), parent: null, rest: cfg?.rest || 0, a: 0, v: 0, pose: 0, abs: 0, h: 0, hv: 0, hg: 0, S: 1, shown: null }
    })
    const byEl = new Map(P.parts.map((p) => [p.el, p]))
    const byImg = new Map(P.parts.map((p) => [p.img, p]))
    for (const p of P.parts) {
      p.parent = byEl.get(p.el.parentElement.closest('[data-part]')) || null
      P.byId[p.id] = p
      for (const eye of $$(':scope > .masc__eye', p.el)) P.eyes.push({ eye, pupil: $('.masc__pupil', eye), part: p, tx: 0, ty: 0, next: 0 })
    }
    P.off = { x: 0, y: 0, r: 0, lx: 0, ly: 0, vx: 0, vy: 0 }
    P.gaze = { x: 0, y: 0, next: 0, el: root.dataset.gaze ? $(root.dataset.gaze) : null }
    P.until = {}
    P.scene = root.dataset.scene ? JSON.parse(root.dataset.scene) : {}
    P.lift = { x: 0, y: 0, vx: 0, vy: 0, held: false, air: false, landed: 0 }
    P.behave = BEHAVE[P.name] || (() => {})
    P.poke = POKE[P.name] || (() => {})

    const carry = $('[data-carry]', root)
    if (carry) {
      P.carry = { el: carry, part: byEl.get(carry.closest('[data-part]')), a: 0, v: 0, shown: '' }
      const path = $('[data-path]', carry)
      if (path) path.textContent = shortPath(location.pathname)
    }
    const wrapper = root.closest('[data-flee]')
    if (wrapper) P.flee = { wrap: wrapper, arena: wrapper.parentElement, x: null, y: 0, vx: 0, hop: null, calm: 0, next: performance.now() + rand(3000, 6000), shown: '' }

    root.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || P.dragging) return
      const hit = pick(P, byImg, e.clientX, e.clientY)
      const grabbable = Boolean(hit?.cfg?.drag || (hit && !hit.parent && P.scene.lift))
      root.classList.toggle('is-grab', grabbable)
      root.classList.toggle('is-poke', Boolean(hit && !grabbable))
    })
    root.addEventListener('pointerleave', () => root.classList.remove('is-grab', 'is-poke'))
    root.addEventListener('animationend', (e) => {
      const hit = e.animationName === 'pup-drop' && byEl.get(e.target)
      if (hit) {
        wake()
        P.poke(P, hit, performance.now(), pointer)
      }
    })
    root.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || P.dragging) return
      const hit = pick(P, byImg, e.clientX, e.clientY) || (P.carry && e.target.closest?.('[data-carry]') ? P.carry.part : null)
      if (!hit) return
      e.preventDefault()
      track(e)
      if (hit.cfg?.drag) grab(P, hit, e)
      else if (!hit.parent && P.scene.lift && e.pointerType !== 'touch') lift(P, hit, e)
      else P.poke(P, hit, performance.now(), pointer)
    })

    const ms = P.scene.blink || 130
    const blink = () => {
      if (P.visible && !document.hidden && !still && !P.sleepy) {
        shut(P.eyes, ms)
        if (Math.random() < 0.25) setTimeout(() => shut(P.eyes, ms), ms * 2)
      }
      setTimeout(blink, rand(2600, 6800))
    }
    setTimeout(blink, rand(1200, 3700))
    return P
  }


  function grab(P, part, e) {
    const pv = center(part.pin)
    const angle = (ev) => Math.atan2(ev.clientY - pv.y, ev.clientX - pv.x) / DEG
    const d = { part, off: part.a - angle(e), x: e.clientX, y: e.clientY, moved: false, t: performance.now() }
    P.dragging = d
    P.root.classList.add('is-grabbing')
    wake()

    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      track(ev)
      if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 4) d.moved = true
      Object.assign(pv, center(part.pin))
      const { min, max } = part.cfg
      let a = part.a + wrap(angle(ev) + d.off - part.a)
      if (a > max) a = max + Math.min(22, (a - max) * 0.3)
      if (a < min) a = min - Math.min(22, (min - a) * 0.3)
      const now = performance.now()
      const dt = Math.max(8, now - d.t) / 1000
      part.v = part.v * 0.4 + ((a - part.a) / dt) * 0.6
      part.a = a
      d.t = now
    }
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      P.dragging = null
      P.root.classList.remove('is-grabbing')
      if (!d.moved) {
        part.v += part.cfg.max > -part.cfg.min ? 260 : -260
        P.poke(P, part, performance.now(), pointer)
      }
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
  }


  function lift(P, part, e) {
    const L = P.lift
    const d = { part, lift: true, x: e.clientX, y: e.clientY, ox: L.x, oy: L.y, moved: false, t: performance.now() }
    P.dragging = d
    P.root.classList.add('is-grabbing')
    wake()

    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      track(ev)
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 4) {
        d.moved = L.held = true
        L.air = false
      }
      if (!d.moved) return
      const { width: w, height: h } = P.root.getBoundingClientRect()
      const x = clamp(d.ox + ev.clientX - d.x, -0.3 * w, 0.3 * w)
      const y = clamp(d.oy + ev.clientY - d.y, -0.7 * h, 0)
      const now = performance.now()
      const dt = Math.max(8, now - d.t) / 1000
      L.vx = L.vx * 0.5 + ((x - L.x) / dt) * 0.5
      L.vy = L.vy * 0.5 + ((y - L.y) / dt) * 0.5
      L.x = x
      L.y = y
      d.t = now
    }
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      P.dragging = null
      P.root.classList.remove('is-grabbing')
      L.held = false
      if (d.moved) {
        const h = P.root.getBoundingClientRect().height || 1
        L.vy = clamp(L.vy, -0.6 * h, 0.6 * h)
        L.air = true
      } else if (ev.type === 'pointerup') P.poke(P, part, performance.now(), pointer)
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
  }


  function flee(P, { now, dt, on, still }) {
    const F = P.flee
    const { box: A, me } = F
    if (!A.width) return
    if (F.x === null) {
      F.x = me.left - A.left
      F.wrap.classList.add('is-free')
    }
    const min = me.width * 0.08
    const max = Math.max(min, A.width - me.width)
    const { ala, coda, zampa, zampa2 } = P.byId
    const x0 = F.x
    if (F.hop) {
      const u = Math.min(1, (now - F.hop.t0) / F.hop.dur)
      const e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2
      F.x = F.hop.from + (F.hop.to - F.hop.from) * e
      F.y = -F.hop.h * 4 * u * (1 - u)
      const lift = Math.sin(Math.PI * u)
      ala.pose = -50 * lift
      coda.pose = -16 * lift
      zampa.pose = zampa2.pose = 20 * lift
      if (u >= 1) {
        F.hop = null
        F.y = 0
        F.calm = now + 260
        ala.pose = coda.pose = zampa.pose = zampa2.pose = 0
        P.off.vy += 160
        coda.v -= 240
      }
    } else if (!still) {
      F.x = clamp(F.x, min, max)
      const cx = me.left + me.width / 2
      const cy = me.top + me.height / 2
      const near = on && Math.abs(pointer.x - cx) < me.width * 0.9 && Math.abs(pointer.y - cy) < me.height * 0.9
      const chased = near || P.until.scappa > now
      if (now > F.calm && (chased || now > F.next)) {
        let dir = chased ? (pointer.x < cx ? 1 : -1) : Math.random() < 0.5 ? 1 : -1
        let to = clamp(F.x + dir * (chased ? rand(0.3, 0.45) * A.width : rand(0.5, 1.1) * me.width), min, max)
        let over = false
        if (Math.abs(to - F.x) < me.width * 0.7) {
          dir = -dir
          to = clamp(F.x + dir * rand(0.45, 0.6) * A.width, min, max)
          over = chased
        }
        const d = Math.abs(to - F.x)
        if (d > 8) F.hop = { from: F.x, to, t0: now, dur: clamp(360 + d * 0.45, 380, 760), h: me.height * (over ? 0.62 : clamp(d / A.width, 0.12, 0.3) + 0.08) }
        P.until.scappa = 0
        F.next = now + rand(4500, 9000)
      }
    }
    F.vx = dt ? (F.x - x0) / dt : 0
    const t = `translate(${F.x.toFixed(1)}px, ${F.y.toFixed(1)}px)`
    if (t !== F.shown) put(F.wrap, 'transform', (F.shown = t))
  }


  function measure(P) {
    for (const p of P.parts) {
      const hide = p.cfg?.hide
      p.abs = p.parent ? p.parent.abs + p.rest + p.a + (hide?.r || 0) * p.h : P.off.r
      p.S = (p.parent ? p.parent.S : 1) * (hide ? 1 - (1 - (hide.s ?? 1)) * p.h : 1)
      if (p.cfg) p.pv = center(p.pin)
    }
    for (const e of P.eyes) {
      e.c = center(e.eye)
      e.rx = e.eye.offsetWidth / 2
      e.ry = e.eye.offsetHeight / 2
    }
    P.box = center(P.root)
    if (P.flee) {
      P.flee.box = P.flee.arena.getBoundingClientRect()
      P.flee.me = P.flee.wrap.getBoundingClientRect()
    }
    if (P.gaze.el) P.gaze.c = center(P.gaze.el)
  }

  function step(P, dt, now) {
    const on = active(now) || Boolean(P.dragging)
    const t = now / 1000
    const box = P.box

    if (!on && P.gaze.el) {
      const c = P.gaze.c
      if (now > P.gaze.next) P.gaze = { ...P.gaze, next: now + rand(1200, 2600), jx: still ? 0 : rand(-6, 6), jy: still ? 0 : rand(-4, 4) }
      P.gaze.x = c.x + (P.gaze.jx || 0)
      P.gaze.y = c.y + (P.gaze.jy || 0)
    } else if (!on && now > P.gaze.next) {
      P.gaze.next = still ? Infinity : now + rand(1400, 4000)
      P.gaze.x = box.x + (still ? 0 : rand(-0.5, 0.5) * innerWidth)
      P.gaze.y = box.y + (still ? 0.2 : rand(-0.4, 0.3)) * innerHeight
    }
    const target = on ? pointer : P.stare || P.gaze
    P.root.classList.toggle('is-idle', !on)

    for (const p of P.parts) {
      if (!p.cfg) continue
      p.goal = 0
      p.hk = 0
      if (p.cfg.look) {
        const phi = Math.atan2(target.y - p.pv.y, target.x - p.pv.x) / DEG
        const want = wrap(phi - (p.parent.abs + p.rest) - p.cfg.dir)
        p.goal = clamp(want * p.cfg.look, p.cfg.min, p.cfg.max)
      }
    }
    P.behave(P, { now, t, dt, on, target, box, still })
    if (P.flee) flee(P, { now, dt, on, still })
    for (const p of P.parts) if (p.cfg) p.goal = clamp(p.goal + p.pose, p.cfg.min - 15, p.cfg.max + 15)

    for (const p of P.parts) {
      if (!p.cfg || P.dragging?.part === p) continue
      const k = p.cfg.k
      const c = 2 * Math.sqrt(k) * (still ? 1 : p.cfg.damp)
      p.v += (k * (p.goal - p.a) - c * p.v) * dt
      p.a += p.v * dt
    }

    for (const p of P.parts) {
      const hide = p.cfg?.hide
      if (!hide || hide.manual) continue
      if (still) {
        p.h = p.hg
        continue
      }
      const going = p.hg > p.h
      const k = p.hk || (going ? 340 : 34)
      p.hv += (k * (p.hg - p.h) - 2 * Math.sqrt(k) * (going ? 0.95 : 0.85) * p.hv) * dt
      p.h = clamp(p.h + p.hv * dt, -(hide.out ?? 0.04), 1.02)
    }

    const L = P.lift
    if (!L.held && (L.air || L.y < 0)) {
      if (still) (L.y = 0), (L.air = false)
      else {
        L.vy += 9 * box.h * dt
        L.y += L.vy * dt
        if (L.y >= 0) {
          L.y = 0
          L.thud = now
          L.hit = L.vy / box.h
          if (L.vy > 1.1 * box.h) L.vy *= -0.3
          else (L.vy = 0), (L.air = false)
        }
      }
    }
    L.walking = !L.held && !L.air && Math.abs(L.x) > 1
    if (L.walking) L.x = still ? 0 : L.x * Math.exp(-1.3 * dt)

    const o = P.off
    o.vx += (-160 * o.lx - 14 * o.vx) * dt
    o.vy += (-160 * o.ly - 14 * o.vy) * dt
    o.lx += o.vx * dt
    o.ly += o.vy * dt
    const sx = (o.x + o.lx + L.x).toFixed(2)
    const sy = (o.y + o.ly + L.y).toFixed(2)
    const stage = `translate(${sx}px, ${sy}px) rotate(${o.r.toFixed(2)}deg)`
    if (stage !== P.shown) put(P.stage, 'transform', (P.shown = stage))

    if (P.carry) {
      const C = P.carry
      const want = clamp(-C.part.abs - (P.flee?.vx || 0) * 0.035, -40, 40)
      if (still) C.a = want
      else {
        C.v += (38 * (want - C.a) - 2.2 * C.v) * dt
        C.a += C.v * dt
      }
      const r = `rotate(${C.a.toFixed(2)}deg)`
      if (r !== C.shown) put(C.el, 'transform', (C.shown = r))
    }

    for (const p of P.parts) {
      if (!p.cfg) continue
      const hide = p.cfg.hide
      const h = hide && Math.abs(p.h) > 0.002 ? p.h : 0
      let t = `rotate(${(p.rest + p.a + (h && (hide.r || 0) * h)).toFixed(2)}deg)`
      if (h) {
        const move = `translate(${((hide.x || 0) * h).toFixed(2)}%, ${((hide.y || 0) * h).toFixed(2)}%)`
        const scale = `scale(${(1 - (1 - (hide.s ?? 1)) * h).toFixed(3)})`
        t = hide.own ? `${t} ${move} ${scale}` : `${move} ${t} ${scale}`
      }
      if (t !== p.shown) put(p.el, 'transform', (p.shown = t))
    }

    for (const e of P.eyes) {
      if (!on && !P.stare && now > e.next) {
        e.next = still ? Infinity : now + rand(900, 3200)
        const spread = still ? 0 : P.gaze.el ? 0.015 : Math.random() < 0.3 ? 0.35 : 0.08
        e.tx = target.x + rand(-1, 1) * innerWidth * spread
        e.ty = target.y + rand(-1, 1) * innerHeight * spread
      }
      const [gx, gy] = on || P.stare ? [target.x, target.y] : [e.tx, e.ty]
      const dx = gx - e.c.x
      const dy = gy - e.c.y
      const d = Math.hypot(dx, dy) || 1
      const a = -e.part.abs * DEG
      const [lx, ly] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]
      const k = Math.min(1, d / (e.rx * NEAR))
      put(e.pupil, '--px', `${((lx / d) * e.rx * ROOM * k).toFixed(1)}px`)
      put(e.pupil, '--py', `${((ly / d) * e.ry * ROOM * k).toFixed(1)}px`)
    }
  }
}


function shortPath(path) {
  let p = path
  try {
    p = decodeURIComponent(path)
  } catch {}
  return p.length > 19 ? `…${p.slice(-18)}` : p
}


function mask(part) {
  if (part.mask !== undefined) return part.mask
  const img = part.img
  if (!img.complete || !img.naturalWidth) return null
  try {
    const w = 64
    const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, w, h)
    part.mask = { w, h, data: ctx.getImageData(0, 0, w, h).data }
  } catch {
    part.mask = null
  }
  return part.mask
}

function solid(part, x, y) {
  const m = mask(part)
  if (!m) return true
  const pv = center(part.pin)
  const a = -part.abs * DEG
  const s = part.S || 1
  const [dx, dy] = [(x - pv.x) / s, (y - pv.y) / s]
  const u = part.pin.offsetLeft + dx * Math.cos(a) - dy * Math.sin(a)
  const v = part.pin.offsetTop + dx * Math.sin(a) + dy * Math.cos(a)
  const mx = Math.floor((u / part.el.offsetWidth) * m.w)
  const my = Math.floor((v / part.el.offsetHeight) * m.h)
  if (mx < 0 || my < 0 || mx >= m.w || my >= m.h) return false
  return m.data[(my * m.w + mx) * 4 + 3] > 60
}

function pick(P, byImg, x, y) {
  for (const el of document.elementsFromPoint(x, y)) {
    const part = byImg.get(el)
    if (part && solid(part, x, y)) return part
  }
  return null
}

function shut(eyes, ms) {
  eyes.forEach((e) => e.eye.classList.add('is-blink'))
  setTimeout(() => eyes.forEach((e) => e.eye.classList.remove('is-blink')), ms)
}


const BEHAVE = {
  lumaca(P, { now, t, still }) {
    const { peduncolo: a, peduncolo2: b, guscio } = P.byId
    if (!still) {
      a.pose = Math.sin(t * 1.1) * 4
      b.pose = Math.sin(t * 0.87 + 1.7) * 4
      if (guscio) guscio.pose = Math.sin(t * 0.6) * 0.8
    }
    for (const p of [a, b]) p.hg = p.until > now ? p.depth : 0
  },

  airone(P, { now, t, still }) {
    const { collo, testa, zampaAlzata } = P.byId
    const bow = P.until.bow > now ? Math.sin(((P.until.bow - now) / BOW) * Math.PI) : 0
    collo.pose = (still ? 0 : Math.sin(t * 0.8) * 2) + bow * 42
    testa.pose = bow * -22
    zampaAlzata.pose = still ? 0 : Math.sin(t * 1.3) * 5
  },

  gazza(P, { now, on, target, still }) {
    const { testa, coda } = P.byId
    const key = center(testa.img)
    const near = on && Math.hypot(target.x - key.x, target.y - key.y) < key.w * 1.1
    P.root.classList.toggle('is-sly', near || P.until.sly > now)
    if (near) {
      testa.goal = testa.goal > 0 ? testa.cfg.min : testa.cfg.max
      if (!P.until.hid || P.until.hid < now) (coda.v -= 320), (P.until.hid = now + 1600)
    }
    if (!P.head || now > P.head.next || near !== P.head.near) P.head = { goal: testa.goal, next: now + rand(160, 420), near }
    testa.goal = P.head.goal
    if (!still && now > (P.until.flick || 0)) {
      P.until.flick = now + rand(2500, 6500)
      coda.v -= rand(180, 320)
    }
  },

  vespa(P, { now, t, on, target, box, still }) {
    const angry = (on && Math.hypot(target.x - box.x, target.y - box.y) < box.w * 0.9) || P.until.angry > now
    P.root.classList.toggle('is-angry', angry)
    if (still) return
    const o = P.off
    o.x = Math.sin(t * 1.7) * 5 + Math.sin(t * 0.63) * 9 + (angry ? rand(-1.5, 1.5) : 0)
    o.y = Math.sin(t * 2.3) * 6 + (angry ? rand(-1.5, 1.5) : 0)
    o.r = Math.sin(t * 1.1) * 3
    if (now > (P.until.twitch || 0)) {
      P.until.twitch = now + rand(700, 2600)
      P.byId[Math.random() < 0.5 ? 'antenna' : 'antenna2'].v += rand(-240, 240)
    }
  },
}

const POKE = {
  lumaca(P, part, now) {
    const { peduncolo: a, peduncolo2: b, guscio } = P.byId
    const hit = part === a || part === b ? part : null
    for (const p of [a, b]) {
      const full = !hit || p === hit
      p.depth = full ? 1 : 0.5
      p.until = now + (full ? rand(1400, 2100) : rand(700, 1100))
    }
    if (!hit && guscio) guscio.v += 90
  },

  airone(P, part, now) {
    if (P.until.bow > now) return
    P.until.bow = now + BOW
  },

  gazza(P, part, now) {
    const eye = P.eyes[1] || P.eyes[0]
    shut([eye], 420)
    P.until.sly = now + 900
    P.off.vy -= 260
    P.byId.coda.v -= 360
    if (P.flee) P.until.scappa = now + 250
  },

  vespa(P, part, now, pointer) {
    P.until.angry = now + 2200
    const box = center(P.root)
    const { x, y } = pointer
    const d = Math.hypot(x - box.x, y - box.y) || 1
    P.off.vx += ((x - box.x) / d) * 420
    P.off.vy += ((y - box.y) / d) * 420
    P.byId.addome.v += 500
  },
}

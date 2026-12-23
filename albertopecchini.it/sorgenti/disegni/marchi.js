import { svg, n, nextId } from './strumenti.js'

const SANS = "var(--font-sans)"
const MONO = "var(--font-mono)"

const BRANDS = {
  tavolato: {
    name: 'Tavolato',
    tagline: 'STRUTTURE IN LEGNO',
    mark: 'rings',
    font: { family: SANS, weight: 700, stretch: 122, spacing: '-0.01em', upper: true },
    palette: [
      { name: 'Resina', hex: '#1E2A23' },
      { name: 'Abete', hex: '#C9A36B' },
      { name: 'Segatura', hex: '#EDE6D8' },
      { name: 'Muschio', hex: '#6F8168' },
      { name: 'Blu', hex: '#D9582B' },
    ],
  },
}


const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

function T(x, y, str, { fill = '#000', size = 16, family = SANS, weight = 400, anchor = 'start', stretch, spacing, italic, opacity, rotate } = {}) {
  const style = [`font-family:${family}`, stretch && `font-stretch:${stretch}%`, italic && 'font-style:italic'].filter(Boolean).join(';')
  return `<text x="${n(x)}" y="${n(y)}" fill="${fill}" font-size="${size}" font-weight="${weight}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${spacing ? ` letter-spacing="${spacing}"` : ''}${opacity ? ` opacity="${opacity}"` : ''}${rotate ? ` transform="rotate(${rotate} ${n(x)} ${n(y)})"` : ''} style="${style}">${esc(str)}</text>`
}
const Rc = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${extra}/>`
const Ln = (x1, y1, x2, y2, stroke, sw = 1, extra = '') => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${stroke}" stroke-width="${sw}" fill="none"${extra}/>`
const shadowDef = (id) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="14"/></filter>`

function wordmark(b, x, y, size, fill, anchor = 'start') {
  const f = b.font
  return T(x, y, f.upper ? b.name.toUpperCase() : b.name, { fill, size, family: f.family, weight: f.weight, stretch: f.stretch, spacing: f.spacing, anchor })
}

function mark(kind, cx, cy, s, fg, bg = 'none', guides = false) {
  const h = s / 2
  const sw = s * 0.075
  let o = ''
  if (kind === 'rings') {
    const id = nextId('m')
    o += `<clipPath id="${id}"><rect x="${n(cx - h)}" y="${n(cy - h)}" width="${n(s)}" height="${n(s)}"/></clipPath><g clip-path="url(#${id})" fill="none" stroke="${fg}" stroke-width="${n(sw)}">`
    for (let i = 1; i <= 5; i++) o += `<circle cx="${n(cx - h)}" cy="${n(cy + h)}" r="${n((s / 5) * i * 1.06 - sw / 2)}"/>`
    o += '</g>'
  }
  if (guides) {
    const g = 'rgba(255,255,255,.55)'
    o += `<g fill="none" stroke="${guides === true ? g : guides}" stroke-width="1" stroke-dasharray="4 4">`
    o += `<rect x="${n(cx - h)}" y="${n(cy - h)}" width="${n(s)}" height="${n(s)}"/><circle cx="${n(cx)}" cy="${n(cy)}" r="${n(h)}"/>`
    o += `<path d="M${n(cx - h * 1.5)} ${n(cy)}H${n(cx + h * 1.5)}M${n(cx)} ${n(cy - h * 1.5)}V${n(cy + h * 1.5)}M${n(cx - h * 1.3)} ${n(cy - h * 1.3)}L${n(cx + h * 1.3)} ${n(cy + h * 1.3)}"/></g>`
  }
  return o
}

const out = (w, h, label, body, defs = '') => {
  const id = nextId('f')
  return svg({ w, h, tone: 'bare', bg: false, label, defs: shadowDef(id) + defs, body: body.replaceAll('url(#SHADOW)', `url(#${id})`) })
}
const get = (key) => BRANDS[key] || BRANDS.tavolato


export function brandmark({ w = 1200, h = 900, brand = 'tavolato', construction = false, invert = false, label } = {}) {
  const b = get(brand)
  const [c0, c1, c2] = b.palette.map((p) => p.hex)
  const bg = invert ? c2 : c0
  const fg = invert ? c0 : c2
  const s = h * 0.3
  let o = Rc(0, 0, w, h, bg)
  if (construction) {
    const step = s / 5
    let grid = ''
    for (let x = (w / 2) % step; x < w; x += step) grid += `M${n(x)} 0V${h}`
    for (let y = (h * 0.42) % step; y < h; y += step) grid += `M0 ${n(y)}H${w}`
    o += `<path d="${grid}" stroke="${fg}" stroke-width="1" opacity=".13" fill="none"/>`
  }
  o += mark(b.mark, w / 2, h * 0.42, s, construction ? fg : c1, bg, construction ? fg : false)
  o += wordmark(b, w / 2, h * 0.42 + s * 0.5 + h * 0.13, h * 0.082, fg, 'middle')
  o += T(w / 2, h * 0.42 + s * 0.5 + h * 0.185, b.tagline, { fill: fg, size: h * 0.0185, family: MONO, anchor: 'middle', spacing: '.22em', opacity: 0.75 })
  if (construction) {
    const x = w / 2 + s / 2 + 34
    o += Ln(x, h * 0.42 - s / 2, x, h * 0.42 + s / 2, fg, 1) + Ln(x - 6, h * 0.42 - s / 2, x + 6, h * 0.42 - s / 2, fg, 1) + Ln(x - 6, h * 0.42 + s / 2, x + 6, h * 0.42 + s / 2, fg, 1)
    o += T(x + 14, h * 0.42 + 4, '5x', { fill: fg, size: 13, family: MONO })
    o += T(40, h - 40, 'COSTRUZIONE DEL MARCHIO · MODULO x = 1/5', { fill: fg, size: 12, family: MONO, spacing: '.1em', opacity: 0.7 })
    o += T(w - 40, h - 40, 'AREA DI RISPETTO ≥ 1x', { fill: fg, size: 12, family: MONO, spacing: '.1em', anchor: 'end', opacity: 0.7 })
  }
  return out(w, h, label || `Marchio ${b.name}${construction ? ' con griglia di costruzione' : ''}`, o)
}

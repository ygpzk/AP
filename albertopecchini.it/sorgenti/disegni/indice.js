import { floorplan } from './pianta.js'
import { webpage } from './siti.js'
import { sicurezza } from './sicurezza.js'
import { brandmark } from './marchi.js'

const REGISTRY = { floorplan, brandmark, webpage, sicurezza }
const SHEETS = new Set(['floorplan'])

export const isSheet = (spec) => Boolean(spec?.art) && (spec.fit ? spec.fit === 'contain' : SHEETS.has(spec.art) && !spec.bare)

export function renderArt(spec = {}) {
  const make = REGISTRY[spec.art]
  if (!make) throw new Error(`Tavola sconosciuta: "${spec.art}". Disponibili: ${Object.keys(REGISTRY).join(', ')}`)
  const { art, alt, ratio, fit, ...options } = spec
  if (ratio && !options.w) {
    const [rw, rh] = String(ratio).split('/').map(Number)
    options.w = 1200
    options.h = Math.round((1200 * rh) / rw)
  }
  const svg = make({ label: alt, ...options })
  const contain = fit ? fit === 'contain' : SHEETS.has(art) && !options.bare
  return contain ? svg.replace('class="art ', 'class="art art--sheet ').replace('preserveAspectRatio="xMidYMid slice"', 'preserveAspectRatio="xMidYMid meet"') : svg
}

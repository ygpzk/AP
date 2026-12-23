import { leggi } from './mvt.js'
import { PAESI, RAGGIO_KM } from './paesi.js'

const FONTE = 'https://tiles.openfreemap.org/planet'
const Z = 14, N = 2 ** Z
const GRANDI = new Set(['trunk', 'primary', 'secondary'])
const PICCOLE = new Set(['tertiary', 'minor'])
const SOLO_GRANDI = new Set('RW UG KE GH SN NG TN BW LS SZ KG KZ MN BD KH LK IN BO EC GT DO PA JO PE CO PH ID'.split(' '))
const CHIAVE = 'pzkmaps-visti', TIENE = 1500, VICINO_M = 150
const RAD = Math.PI / 180

export const metri = (a, b) => {
  const dLat = (b.lat - a.lat) * RAD, dLng = (b.lng - a.lng) * RAD
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2
  return 2 * 6371008 * Math.asin(Math.min(1, Math.sqrt(h)))
}
export function nelDisco(lat, lng, km) {
  const r = km * Math.sqrt(Math.random()), t = Math.random() * 2 * Math.PI
  return { lat: lat + (r * Math.cos(t)) / 111.32, lng: lng + (r * Math.sin(t)) / (111.32 * Math.cos(lat * RAD)) }
}

let visti = null
function carica() {
  if (visti) return visti
  try { visti = JSON.parse(globalThis.localStorage?.getItem(CHIAVE) || '[]') } catch { visti = [] }
  if (!Array.isArray(visti)) visti = []
  return visti
}
const giaVisto = (p) => carica().some(([la, ln]) => Math.abs(la - p.lat) < 0.003 && metri({ lat: la, lng: ln }, p) < VICINO_M)
export function visto(p) {
  carica().push([+p.lat.toFixed(5), +p.lng.toFixed(5)])
  if (visti.length > TIENE) visti.splice(0, visti.length - TIENE)
  try { globalThis.localStorage?.setItem(CHIAVE, JSON.stringify(visti)) } catch {}
}
export const quantiVisti = () => carica().length

let modello = null
async function indirizzo() {
  if (!modello) modello = fetch(FONTE, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).then((j) => j.tiles[0]).catch((e) => { modello = null; throw e })
  return modello
}
const tessere = new Map()
const buona = (t) => t.surface === 'paved' && t.brunnel !== 'tunnel' && !t.ramp && t.access !== 'no' && (GRANDI.has(t.class) || PICCOLE.has(t.class))
async function strade(x, y) {
  const k = `${x}/${y}`
  if (tessere.has(k)) return tessere.get(k)
  const u = (await indirizzo()).replace('{z}', Z).replace('{x}', x).replace('{y}', y)
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) })
  const tratti = []
  if (r.ok) {
    const strato = leggi(await r.arrayBuffer(), 'transportation')
    const E = strato?.estensione ?? 4096
    for (const f of strato?.feat ?? []) {
      if (!buona(f.tag)) continue
      const g = GRANDI.has(f.tag.class) ? 1 : 0
      for (const l of f.linee) for (let i = 1; i < l.length; i++) {
        const [ax, ay] = l[i - 1], [bx, by] = l[i]
        if (Math.min(ax, bx) < 0 || Math.min(ay, by) < 0 || Math.max(ax, bx) > E || Math.max(ay, by) > E) continue
        const lung = Math.hypot(bx - ax, by - ay)
        if (lung > 0) tratti.push([ax / E, ay / E, bx / E, by / E, lung, g])
      }
    }
  } else if (r.status !== 404 && r.status !== 204) throw new Error(`tessera ${r.status}`)
  if (tessere.size > 60) tessere.delete(tessere.keys().next().value)
  tessere.set(k, tratti)
  return tratti
}
const tx = (lng) => Math.floor(((lng + 180) / 360) * N)
const ty = (lat) => Math.floor(((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * N)
const aLng = (x) => (x / N) * 360 - 180
const aLat = (y) => Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) / RAD

export async function suStrada(lat, lng, { dentro = null, soloGrandi = false } = {}) {
  const x = tx(lng), y = ty(lat)
  let tratti = await strade(x, y)
  if (soloGrandi) tratti = tratti.filter((t) => t[5])
  if (!tratti.length) return null
  const tot = tratti.reduce((s, t) => s + t[4], 0)
  for (let giro = 0; giro < 12; giro++) {
    let q = Math.random() * tot, t = tratti[0]
    for (const c of tratti) { t = c; q -= c[4]; if (q <= 0) break }
    const f = Math.random()
    const p = { lat: aLat(y + t[1] + (t[3] - t[1]) * f), lng: aLng(x + t[0] + (t[2] - t[0]) * f) }
    if (dentro && !dentro(p)) continue
    if (giaVisto(p)) continue
    const a = { lat: aLat(y + t[1]), lng: aLng(x + t[0]) }, b = { lat: aLat(y + t[3]), lng: aLng(x + t[2]) }
    let dir = Math.atan2((b.lng - a.lng) * Math.cos(p.lat * RAD), b.lat - a.lat) / RAD
    if (Math.random() < 0.5) dir += 180
    p.dir = Math.round((dir + 360) % 360)
    return p
  }
  return null
}

const pesi = Object.entries(PAESI).map(([c, zone]) => [c, 1 + zone.length / 4])
function pescaPaese(evita) {
  let lista = pesi.filter(([c]) => !evita.includes(c))
  if (!lista.length) lista = pesi
  let q = Math.random() * lista.reduce((s, [, p]) => s + p, 0)
  for (const [c, p] of lista) { q -= p; if (q <= 0) return c }
  return lista[0][0]
}
async function doveSta(p) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${p.lat.toFixed(5)}&longitude=${p.lng.toFixed(5)}&localityLanguage=it`, { signal: AbortSignal.timeout(3500) })
    const j = await r.json()
    if (!j?.countryCode) return null
    return { paese: j.countryCode, dove: [j.city || j.locality, j.principalSubdivision].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') }
  } catch { return null }
}
export async function puntoMondo({ evita = [], solo = null } = {}) {
  let errori = 0
  for (let volta = 0; volta < 8; volta++) {
    const paese = solo ?? pescaPaese(evita)
    const zone = PAESI[paese], soloGrandi = SOLO_GRANDI.has(paese)
    for (let giro = 0; giro < 40; giro++) {
      const [lat, lng, km = 30] = zone[Math.floor(Math.random() * zone.length)]
      try {
        const qui = nelDisco(lat, lng, km)
        const p = await suStrada(qui.lat, qui.lng, { soloGrandi })
        if (!p) continue
        const d = await doveSta(p)
        if (d && d.paese !== paese) continue
        p.paese = paese
        p.dove = d?.dove ?? ''
        p.giri = giro + 1
        return p
      } catch (e) { if (++errori > 8) throw e }
    }
  }
  throw new Error('nessun punto')
}

export async function puntoZona(zona) {
  const dentro = (p) => metri(zona, p) <= RAGGIO_KM * 1000
  let errori = 0
  for (let giro = 0; giro < 80; giro++) {
    try {
      const qui = nelDisco(zona.lat, zona.lng, RAGGIO_KM)
      const p = await suStrada(qui.lat, qui.lng, { dentro })
      if (p) return p
    } catch (e) { if (++errori > 8) throw e }
  }
  throw new Error('nessun punto')
}

export const vista = (p) => `https://www.google.com/maps/embed?origin=mfe&pb=!6m7!1m6!2m2!1d${p.lat.toFixed(6)}!2d${p.lng.toFixed(6)}!3f${p.dir ?? 0}!4f0!5f1`

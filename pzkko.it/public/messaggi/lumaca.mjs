import { EVENTI } from './lumaca-dati.mjs'

export { EVENTI }
export const RECUPERO = 30
export const TIENI = 14
const P_NEUTRA = 0.3, P_GRAVE = 0.005, MEMORIA = 0.7, PASSATO = 24
const INCLINA = 0.012
const PER_ID = new Map(EVENTI.map((e) => [e.id, e]))
export const evento = (id) => PER_ID.get(id) ?? null

function cyrb53(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677) }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}
const dado = (seme, g, cosa) => (cyrb53(`${seme}|${g}|${cosa}`) % 1e9) / 1e9
const normale = (seme, g) => Math.sqrt(-2 * Math.log(1 - dado(seme, g, 'n1'))) * Math.cos(2 * Math.PI * dado(seme, g, 'n2'))
function ripartizione(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2)
  const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2)
  return 0.5 * (1 + Math.sign(x) * e)
}

export const giornoDi = (ms = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms))
export const giornoPiu = (g, n) => new Date(Date.UTC(+g.slice(0, 4), +g.slice(5, 7) - 1, +g.slice(8, 10) + n)).toISOString().slice(0, 10)

export function salute(seme, g) {
  let x = normale(seme, giornoPiu(g, -PASSATO))
  for (let i = PASSATO - 1; i >= 0; i--) x = MEMORIA * x + Math.sqrt(1 - MEMORIA * MEMORIA) * normale(seme, giornoPiu(g, -i))
  return Math.min(99.9, Math.max(0.1, Math.round(1000 * ripartizione(x)) / 10))
}
export function umore(h) {
  return h < 8 ? 'a pezzi' : h < 20 ? 'malconcia' : h < 35 ? 'giù di guscio' : h < 50 ? 'così così' : h < 65 ? 'discreta' : h < 80 ? 'in forma' : h < 92 ? 'pimpante' : 'euforica'
}

export function giornata(seme, g) {
  const h = salute(seme, g)
  const ug = dado(seme, g, 'grave')
  if (ug < 2 * P_GRAVE) {
    const gravi = EVENTI.filter((e) => e.grave && Math.sign(e.pct) === (ug < P_GRAVE ? -1 : 1))
    if (gravi.length) return { g, salute: h, umore: umore(h), evento: gravi[Math.floor(dado(seme, g, 'quale') * gravi.length)] }
  }
  const pNeg = 0.1 + 0.5 * (1 - h / 100) - INCLINA, pPos = 1 - P_NEUTRA - pNeg
  const u = dado(seme, g, 'categoria')
  const segno = u < pNeg ? -1 : u < pNeg + pPos ? 1 : 0
  const della = EVENTI.filter((e) => !e.grave && Math.sign(e.pct) === segno)
  const qui = della.filter((e) => e.salute[0] <= h && h <= e.salute[1])
  const scelta = qui.length ? qui : della
  return { g, salute: h, umore: umore(h), evento: scelta[Math.floor(dado(seme, g, 'evento') * scelta.length)] }
}

const mezzi = (n) => Math.round(n * 2) / 2
export function effetto(pzk, ev) {
  const d = mezzi((pzk * ev.pct) / 100)
  return Math.max(-pzk, d)
}

export function daVivere(ultimo, oggi) {
  if (!ultimo) return [oggi]
  let g = giornoPiu(ultimo, 1)
  const primo = giornoPiu(oggi, -(RECUPERO - 1))
  if (g < primo) g = primo
  const out = []
  for (; g <= oggi; g = giornoPiu(g, 1)) out.push(g)
  return out
}

export function vivi(c, oggi, nota) {
  const giorni = daVivere(c.lumaca?.g, oggi)
  if (!giorni.length) return null
  const seme = String(c.creato)
  const l = (c.lumaca ??= { g: null, ultime: [] })
  let delta = 0
  const nuove = []
  for (const g of giorni) {
    const gi = giornata(seme, g), ev = gi.evento
    const prima = c.pzk, n = effetto(prima, ev)
    c.pzk = mezzi(prima + n)
    delta += n
    const voce = { g, ev: ev.id, pct: ev.pct, s: gi.salute, n, prima }
    l.ultime.push(voce)
    nuove.push(voce)
    if (ev.pct !== 0) nota?.(voce, ev)
  }
  l.g = oggi
  if (l.ultime.length > TIENI) l.ultime.splice(0, l.ultime.length - TIENI)
  return { delta: mezzi(delta), nuove }
}

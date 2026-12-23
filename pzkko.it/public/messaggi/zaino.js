import * as pzk from '../giochi/pzk.js'
import { PER_ID } from './testi.js'

const CHIAVE_RAPIDI = 'pzkko-chat-rapidi'

export const vuoto = () => ({ v: 1, t: 0, xp: 0, mestiere: null, turni: 0, oggetti: {}, attese: {}, effetti: {}, serie: {}, stat: {}, rapidi: [] })
export const livelloDi = (xp) => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 60))
export const xpPer = (l) => 60 * (l - 1) ** 2

const VUOTO = vuoto()
const Z = () => pzk.zainoBanca() ?? VUOTO
const ascolti = new Set()
let ultimo = null
pzk.osserva(() => { const z = Z(); if (z === ultimo) return; ultimo = z; for (const f of ascolti) { try { f(z) } catch (e) { console.error(e) } } })

export const stato = () => Z()
export const ascolta = (fn) => { ascolti.add(fn); return () => ascolti.delete(fn) }
export const sincronizza = () => pzk.sincronizza()
export const allineato = () => (pzk.zainoBanca() ? Promise.resolve(true) : pzk.sincronizza().then(() => !!pzk.zainoBanca()))
export const xp = () => Z().xp
export const livello = () => livelloDi(Z().xp)
export const mestiere = () => Z().mestiere
export const turni = () => Z().turni ?? 0
export const moltiplicatore = () => Math.round((1 + 0.02 * (livello() - 1) + bonus('paga')) * 100) / 100

export function bonus(k) {
  const z = Z()
  let s = 0
  for (const id of Object.keys(z.effetti ?? {})) if (effetto(id)) s += PER_ID[id]?.bonus?.[k] ?? 0
  for (const id of Object.keys(z.oggetti ?? {})) if (z.oggetti[id] > 0 && PER_ID[id]?.tipo === 'tieni') s += PER_ID[id].bonus?.[k] ?? 0
  return s
}
export const bonusTutti = () => Object.fromEntries(['paga', 'xp', 'attese', 'vendita', 'morte', 'sfide'].map((k) => [k, bonus(k)]).filter(([, v]) => v))

export const ha = (id) => (Z().oggetti?.[id] ?? 0) > 0
export const quanti = (id) => Z().oggetti?.[id] ?? 0
export const oggetti = () => Object.entries(Z().oggetti ?? {}).filter(([, n]) => n > 0)

export const manca = (cmd) => Math.max(0, (Z().attese?.[cmd] ?? 0) - Date.now())
export const attese = () => Object.entries(Z().attese ?? {}).filter(([, t]) => t > Date.now()).sort((a, b) => a[1] - b[1])
export const effetto = (id) => (Z().effetti?.[id] ?? 0) > Date.now()
export const effetti = () => Object.entries(Z().effetti ?? {}).filter(([, t]) => t > Date.now())

export const pagerRotto = () => !!Z().pagerRotto

export const sfideStato = () => Z().sfide ?? null
export const missioniStato = () => Z().quest ?? { attive: {}, fatte: {} }
export const quizStato = () => Z().quiz ?? { g: '', pagati: 0, serie: 0, migliore: 0 }
export const minieraStato = () => Z().miniera ?? { posseduti: {}, montati: {}, dal: 0, acc: 0 }
export const cucinaStato = () => Z().cucina ?? { g: '', pagate: 0, piatti: [], record: {} }
export const installata = (id) => (Number(Z().app?.[id]) || 0) > 0
export const installataIl = (id) => Math.max(0, Number(Z().app?.[id]) || 0)
export const decisa = (id) => !!Number(Z().app?.[id])
export const REGALO = Date.UTC(2026, 9, 28, 23)

export const serie = (id) => Z().serie?.[id] ?? { ultimo: 0, n: 0 }

export const stat = (k) => Z().stat?.[k] ?? 0
export const GIOCHI = ['roulette', 'blackjack', 'mine', 'dado', 'moneta', 'virtual']
export const giochi = () => Z().giochi ?? {}

export const profilo = () => ({ av: null, col: 'verde', cor: 'nastro', mot: '', ...(Z().profilo ?? {}) })

export const MAX_RAPIDI = 8
const leggiRapidi = () => { try { const r = JSON.parse(localStorage.getItem(CHIAVE_RAPIDI) || '[]'); return Array.isArray(r) ? r.filter((x) => typeof x === 'string') : [] } catch { return [] } }
const scriviRapidi = (r) => { try { localStorage.setItem(CHIAVE_RAPIDI, JSON.stringify(r)) } catch {} for (const f of ascolti) f(Z()) }
export const rapidi = () => leggiRapidi()
export function ricorda(riga) {
  riga = riga.trim().replace(/^\/+/, '').replace(/^pzk\s+/i, '').replace(/\s+/g, ' ')
  if (riga) scriviRapidi([riga, ...leggiRapidi().filter((r) => r !== riga)].slice(0, MAX_RAPIDI))
}
export function scorda(riga) { scriviRapidi(leggiRapidi().filter((r) => r !== riga)) }

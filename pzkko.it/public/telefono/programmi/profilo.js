import * as zaino from '../../messaggi/zaino.js'
import * as pzk from '../../giochi/pzk.js'
import { nomeDi } from '../../messaggi/testi.js'
import { esiste } from '../../messaggi/icone.js'

export const COLORI = { verde: '#46ff7d', giallo: '#ffd400', rosso: '#ff5a4a', arancio: '#ff9a3c', rosa: '#ff7ac8', viola: '#b47cff', blu: '#4aa8ff', bianco: '#e9efe6' }
export const CORNICI = [['nastro', 'nastro'], ['oro', 'oro'], ['neon', 'neon'], ['pixel', 'pixel'], ['nessuna', 'niente']]
export const RARITA = {
  comune: { nome: 'comune', colore: '#b9c4b4', prezzo: 250 },
  'non-comune': { nome: 'non comune', colore: '#46ff7d', prezzo: 600 },
  raro: { nome: 'raro', colore: '#4aa8ff', prezzo: 1500 },
  epico: { nome: 'epico', colore: '#b47cff', prezzo: 4000 },
  leggendario: { nome: 'leggendario', colore: '#ffd400', prezzo: 12000 },
}
const GRATIS = new Set(['bot', 'bot-occhiolino', 'bot-ride', 'nutria', 'piccione'])
const raro = (id) => (zaino.stato().rari ?? []).includes(id)
const AVATAR = [
  ...['bot', 'bot-occhiolino', 'bot-ride', 'nutria', 'piccione', 'bot-pensa', 'rana', 'zanzara', 'riccio', 'zucca', 'tortelli'].map((id) => [id, 'comune']),
  ...['volpe', 'cinghiale', 'cervo', 'luccio', 'siluro', 'peluche', 'av-piccione', 'av-zucca', 'av-rana'].map((id) => [id, 'non-comune']),
  ...['av-nutria', 'av-carpa', 'av-zanzara', 'av-gatto', 'av-tortello', 'av-pager'].map((id) => [id, 'raro']),
  ...['av-virgilio', 'av-gonzaga', 'av-nonna'].map((id) => [id, 'epico']),
  ['bot-ricco', 'leggendario', () => (zaino.livello() >= 10 ? null : 'arriva al livello 10')],
  ['carpa-oro', 'leggendario', () => (raro('carpa-oro') ? null : 'pesca la carpa d’oro')],
  ['drago', 'leggendario', () => (raro('drago') ? null : 'caccia il drago')],
  ['tesoro', 'leggendario', () => (raro('tesoro') ? null : 'scava il tesoro')],
].filter(([id]) => esiste(id))
const PER_AV = Object.fromEntries(AVATAR.map(([id, r, s]) => [id, { r, s }]))
export const rarita = (id) => RARITA[PER_AV[id]?.r] ?? null
const bloccato = (id) => PER_AV[id]?.s?.() ?? null
const prezzo = (id) => (GRATIS.has(id) ? 0 : rarita(id)?.prezzo ?? 0)
const mio = (id) => GRATIS.has(id) || (zaino.profilo().avs ?? []).includes(id)
export const facce = () => AVATAR.map(([id]) => ({ id, rarita: rarita(id), prezzo: prezzo(id), mia: mio(id), bloccata: mio(id) ? null : bloccato(id) }))
export const faccia = (av, mest) => (av && esiste(av) ? av : mest && esiste(mest) ? mest : 'bot')

export const nomeAv = (id) => (id.startsWith('av-') ? id.slice(3) : nomeDi(id))
export async function compraFaccia(id) {
  const b = bloccato(id)
  if (b) return { ok: false, errore: `prima va sbloccata: ${b}`, bloccata: true }
  const d = await pzk.fai('profilo.compraFaccia', { id })
  return d?.ok ? { ok: true } : { ok: false, errore: d?.errore ?? 'la banca non risponde: riprova', bloccata: !!d?.bloccata }
}
export async function salva(cambia) {
  const d = await pzk.fai('profilo.salva', cambia)
  return d?.ok ? { ok: true } : { ok: false, errore: d?.errore ?? 'la banca non risponde: riprova' }
}

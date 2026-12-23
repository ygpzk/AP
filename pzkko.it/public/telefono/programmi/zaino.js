import * as zaino from '../../messaggi/zaino.js'
import * as pzk from '../../giochi/pzk.js'
import { PER_ID, PESCI, ANIMALI, REPERTI, UFFICIO, nomeDi } from '../../messaggi/testi.js'

const VENDIBILI = new Set([...PESCI, ...ANIMALI, ...REPERTI, ...UFFICIO.filter((x) => x.vale > 0)].map((x) => x.id))
export const FILTRI = [['tutto', 'tutto'], ['usa', 'da usare'], ['tieni', 'da tenere'], ['attrezzo', 'attrezzi'], ['cassa', 'casse'], ['vendi', 'da vendere']]
export const tipoDi = (id) => (VENDIBILI.has(id) ? 'vendi' : PER_ID[id]?.tipo ?? 'tieni')
export const resto = (ms) => { const m = Math.ceil(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min` }

export function azioniDi(id, x) {
  const t = tipoDi(id), b = []
  if (t === 'usa' && x.effetto) b.push({ eti: 'usa', usa: id })
  if (id === 'gratta') b.push({ eti: 'gratta', chat: 'gratta' })
  if (t === 'cassa') b.push({ eti: 'apri', chat: `apri ${id}` })
  if (t === 'vendi') b.push({ eti: 'vendi', chat: `vendi ${id} ${zaino.quanti(id)}` }, { eti: 'vendi tutto', chat: 'vendi tutto', nero: true })
  if ((id === 'wallet-pzk' || id === 'chiavetta') && zaino.installata('decifratore')) b.push({ eti: 'decifra', app: 'decifratore' })
  if (x.prezzo) b.push({ eti: x.unico ? 'allo shop' : 'compra ancora', shop: true, nero: true })
  return b
}
export async function usa(id) {
  const x = PER_ID[id]
  if (!x?.effetto || !zaino.ha(x.id)) return null
  const r = await pzk.fai('chat.usa', { id: x.id })
  return r.ok ? x : { errore: r.errore ?? 'non si può usare: riprova' }
}
export const nomeCorto = (id) => { const x = PER_ID[id]; return x?.nome ? x.nome.replace(/^(un’|un |una |uno |il |la |l’)/i, '') : nomeDi(id) }

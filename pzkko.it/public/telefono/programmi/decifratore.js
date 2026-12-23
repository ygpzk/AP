import * as pzk from '../../giochi/pzk.js'
import * as zaino from '../../messaggi/zaino.js'

export const DOMANDE = {
  cesare: (c) => ({ testo: 'ogni lettera è spostata di uno in avanti (A→B). Cosa c’era scritto?', codice: c }),
  binario: (c) => ({ testo: 'il pin è in binario: quanto fa in decimale? Da destra le cifre valgono 1, 2, 4, 8.', codice: c }),
  sequenza: (c) => ({ testo: 'la chiave è una sequenza: qual è il numero dopo?', codice: `${c} · ?` }),
  specchio: (c) => ({ testo: 'la password è scritta al contrario: qual è?', codice: c }),
}
export const DENTRO = { wallet: [150, 1500], chiavetta: [400, 4000] }
export const TIPI = { 'wallet-pzk': ['wallet', 'wallet pzk cifrato'], chiavetta: ['chiavetta', 'chiavetta usb'] }
export const pezzi = () => Object.keys(TIPI).map((id) => [id, zaino.quanti(id)]).filter(([, n]) => n > 0)
export const decifratiOggi = () => pzk.conto()?.decifrati ?? 0
const nonRisponde = (d) => ({ ok: false, errore: d?.errore ?? 'la banca non risponde: riprova' })

export async function apri(id) {
  const d = await pzk.fai('decifratore.apri', { tipo: TIPI[id][0] })
  return d?.ok ? { ok: true, v: d.esito } : nonRisponde(d)
}
export async function risolvi(risposta) {
  const d = await pzk.fai('decifratore.risolvi', { risposta })
  return d?.ok ? { ok: true, e: d.esito } : nonRisponde(d)
}

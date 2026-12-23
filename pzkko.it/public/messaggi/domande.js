import * as zaino from './zaino.js'
import * as pzk from '../giochi/pzk.js'
import { giornoDi } from './mercato.js'
import { ARGOMENTI } from './dati-domande.js'
import { ARGOMENTI_NUOVI } from './altre-domande.js'

export const PER_PARTITA = 8
export const TEMPO = 15
export const PAGATE_AL_GIORNO = 40
export const PAGA = [0, 20, 40, 80]
export const BONUS_PERFETTA = 100

export const TUTTI_ARGOMENTI = [...ARGOMENTI, ...ARGOMENTI_NUOVI, ['foto', 'foto', 'quiz'], ['giocatori', 'giocatori', 'trofeo'], ['vario', 'a caso', 'dado']]

const prendi = (p, v) => { if (v) Object.assign(p, { arg: v.arg, n: v.n, i: v.i, giuste: v.giuste, serie: v.serie, guadagnato: v.guadagnato, xp: v.xp, pagate: v.pagate }); return p }

export async function nuova(arg = null) {
  const r = await pzk.fai('quiz.nuova', { arg: arg || null })
  if (!r?.ok) return { errore: r?.errore ?? 'la banca non risponde: riprova' }
  return prendi({ d: null, finita: false, bonus: 0 }, r.esito.partita)
}

export async function prossima(p) {
  const r = await pzk.fai('quiz.prossima')
  if (!r?.ok || !r.esito.partita?.d) return { errore: r?.errore ?? 'la banca non risponde: riprova' }
  prendi(p, r.esito.partita)
  p.d = r.esito.partita.d
  return true
}

export function restanti() {
  const q = zaino.quizStato()
  return q.g === giornoDi() ? Math.max(0, PAGATE_AL_GIORNO - (q.pagati ?? 0)) : PAGATE_AL_GIORNO
}

export async function rispondi(p, scelta) {
  const r = await pzk.fai('quiz.rispondi', { i: scelta === null || scelta === undefined ? null : Number(scelta) })
  if (!r?.ok) return { errore: r?.errore ?? 'la banca non risponde: riprova' }
  const e = r.esito
  prendi(p, e.partita)
  p.finita = !!e.finita
  if (e.bonus) p.bonus = e.bonus
  return e
}

export const record = () => zaino.quizStato().migliore ?? 0

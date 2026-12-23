import * as zaino from './zaino.js'
import * as pzk from '../giochi/pzk.js'
import { giornoDi } from './mercato.js'

const g = (n) => n.toLocaleString('it-IT')
export const MODELLI = [
  { id: 'pesca', stat: 'pescati', icona: 'canna', obiettivi: [3, 6, 10], testo: (n) => `pesca ${n} ${n === 1 ? 'pesce' : 'pesci'} nel Mincio` },
  { id: 'caccia', stat: 'cacciati', icona: 'fionda', obiettivi: [2, 5, 8], testo: (n) => `caccia ${n} bestie` },
  { id: 'scava', stat: 'scavati', icona: 'pala', obiettivi: [2, 5, 8], testo: (n) => `scava ${n} volte` },
  { id: 'comandi', stat: 'comandi', icona: 'telefono', obiettivi: [8, 16, 30], testo: (n) => `scrivi ${n} comandi al bot` },
  { id: 'guadagna', stat: 'guadagnati', icona: 'pzk', obiettivi: [200, 600, 1500], testo: (n) => `guadagna ${g(n)} $pzk` },
  { id: 'vinci', stat: 'vinti', icona: 'sette', obiettivi: [60, 250, 800], testo: (n) => `vinci ${g(n)} $pzk ai giochi` },
  { id: 'compra', stat: 'acquisti', icona: 'sacco', obiettivi: [1, 2, 4], testo: (n) => `compra ${n} ${n === 1 ? 'pezzo' : 'pezzi'} allo shop` },
  { id: 'quiz', stat: 'quizGiusti', icona: 'quiz', obiettivi: [2, 5, 8], testo: (n) => `rispondi giusto a ${n} domande dei quiz` },
  { id: 'lavora', stat: 'turniLavoro', icona: 'rider', obiettivi: [1, 2, 4], testo: (n) => `fai ${n} ${n === 1 ? 'turno' : 'turni'} di lavoro` },
  { id: 'missione', stat: 'passiMissione', icona: 'chiave-vecchia', obiettivi: [1, 3, 5], testo: (n) => `fai ${n} ${n === 1 ? 'passo' : 'passi'} in una side quest` },
]
const PER_MODELLO = Object.fromEntries(MODELLI.map((m) => [m.id, m]))
export const PREMI = [{ pzk: 150, xp: 15 }, { pzk: 320, xp: 35 }, { pzk: 650, xp: 70 }]
export const NOMI_DIFF = ['facile', 'media', 'difficile']
export const BONUS_GIORNO = { pzk: 500, cassa: 'cassa-comune' }
const SERIE_MAX = 7

const ieri = (giorno) => giornoDi(new Date(`${giorno}T12:00:00+01:00`).getTime() - 24 * 3600_000)

let chiesto = ''
function prepara(oggi) {
  const chi = `${pzk.conto()?.ind ?? 'ospite'}|${oggi}`
  if (chiesto === chi) return
  if (pzk.ospite() && pzk.zainoBanca() === null) return
  chiesto = chi
  pzk.fai('sfide.oggi').then((d) => { if (!d?.ok) chiesto = '' }).catch(() => { chiesto = '' })
}

export function oggi() {
  const giorno = giornoDi(), s = zaino.sfideStato()
  if (s?.g !== giorno || !Array.isArray(s.sfide)) {
    prepara(giorno)
    const n = s?.serie && (s.serie.ultimo === giorno || s.serie.ultimo === ieri(giorno)) ? s.serie.n : 0
    return { giorno, sfide: [], tutte: false, bonusPronto: false, bonusRiscosso: false, serie: n, serieOggi: false, bonusGiorno: Math.round(BONUS_GIORNO.pzk * (1 + 0.1 * (Math.min(SERIE_MAX, n + 1) - 1))) }
  }
  const bonusSfide = 1 + zaino.bonus('sfide')
  const lista = s.sfide.filter((x) => PER_MODELLO[x.id]).map((x) => {
    const m = PER_MODELLO[x.id]
    const fatto = Math.max(0, zaino.stat(m.stat) - (s.base?.[m.stat] ?? 0))
    const riscossa = s.riscosse.includes(x.id)
    return { id: x.id, diff: x.diff, nome: NOMI_DIFF[x.diff], icona: m.icona, testo: m.testo(x.target), target: x.target, fatto: Math.min(fatto, x.target), pronta: !riscossa && fatto >= x.target, riscossa,
      premio: { pzk: Math.round(PREMI[x.diff].pzk * bonusSfide * zaino.moltiplicatore() * 2) / 2, xp: PREMI[x.diff].xp } }
  })
  const tutte = lista.length > 0 && lista.every((x) => x.riscossa)
  return { giorno: s.g, sfide: lista, tutte, bonusPronto: tutte && !s.bonus, bonusRiscosso: s.bonus, serie: s.serie.ultimo === s.g || s.serie.ultimo === ieri(s.g) ? s.serie.n : 0, serieOggi: s.serie.ultimo === s.g,
    bonusGiorno: Math.round(BONUS_GIORNO.pzk * (1 + 0.1 * (Math.min(SERIE_MAX, (s.serie.ultimo === ieri(s.g) ? s.serie.n : 0) + 1) - 1))) }
}

const esito = (d) => (d?.ok ? { ok: true, ...d.esito } : { ok: false, errore: d?.errore ?? 'la banca non risponde: riprova' })
export const riscuoti = (id) => pzk.fai('sfide.riscuoti', { id }).then(esito)
export const riscuotiBonus = () => pzk.fai('sfide.bonus').then(esito)

export const daRiscuotere = () => { const o = oggi(); return o.sfide.filter((x) => x.pronta).length + (o.bonusPronto ? 1 : 0) }
export const rimaste = () => { const o = oggi(); return o.sfide.length ? o.sfide.filter((x) => !x.riscossa).length : 3 }

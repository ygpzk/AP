import * as pzk from '../../giochi/pzk.js'
import * as zaino from '../../messaggi/zaino.js'

const fmt = (n) => pzk.fmt(n)
const ora = (t) => new Date(t).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })
const pezziCifrati = () => zaino.quanti('wallet-pzk') + zaino.quanti('chiavetta')

export const CATALOGO = [
  {
    id: 'lavatrice', nome: 'Lavatrice', f: true, icona: 'app-lavatrice', prezzo: 5000, genere: 'i soldi', versione: '2', del: '29.10.2026',
    novita: 'arriva nel pzkstore, rifatta: quanti sporchi e quanti puliti hai, quanto costa e come sarai dopo il lavaggio, il conto alla rovescia con l’ora in cui sono pronti, la storia dei lavaggi, cosa succede in galera. Prima era nella home di tutti: chi aveva soldi sporchi, un lavaggio in corso o l’aveva già usata se la tiene, regalata.',
    breve: 'i soldi sporchi delle rapine diventano puliti: fino a 50.000 in dieci minuti.',
    cosa: [
      'Il bottino delle rapine è <b>sporco</b>: si vede nel saldo, ma con pzk non si spende (né giochi, né shop, né app), non si manda e non si cambia in EUR€. Da solo si pulisce dopo 96 giorni.',
      'La lavatrice lo pulisce adesso: scegli quanti sporchi lavare (al più 50.000 alla volta), paghi la commissione e dopo dieci minuti sono puliti. La commissione è fissa, <b>2.000 $pzk puliti a lavaggio</b>, e va alla cassa di pzk: conviene lavarne il più possibile.',
    ],
    punti: ['fino a 50.000 a lavaggio', '10 minuti', '2.000 puliti di commissione', 'un lavaggio alla volta', 'in galera non parte'],
    come: [
      'la compri qui, una volta sola: <b>5.000 $pzk puliti</b> (in chat: «installa lavatrice»)',
      'la apri dalla home del cercapersone, nella pagina dei soldi',
      'scegli quanti sporchi lavare e paghi <b>2.000 puliti</b> di commissione',
      'dopo dieci minuti sono puliti: «ritira», o si puliscono da soli la prossima volta che usi il conto',
    ],
    serve: 'soldi sporchi da lavare (vengono dalle rapine alla cassa di pzk: l’app rapina, almeno in due) e 2.000 puliti a ogni lavaggio, per la commissione.',
    utile: () => zaino.decisa('lavatrice') && (pzk.sporchi() > 0 || !!pzk.lavaggio()),
    perche: () => `ti serve: hai ${fmt(pzk.sporchi())} $pzk sporchi da lavare`,
  },
  {
    id: 'decifratore', nome: 'Decifratore', icona: 'app-decifratore', prezzo: 1500, genere: 'i soldi', versione: '1', del: '26.10.2026',
    novita: 'dal 29.10 si compra anche qui; «installa decifratore» in chat va ancora, allo stesso prezzo.',
    breve: 'apre i wallet pzk e le chiavette usb che lo spazzino trova nei cestini.',
    cosa: [
      'Lo <b>spazzino di uffici</b> (in chat: «lavora come spazzino») vede passare sul nastro wallet pzk cifrati e chiavette usb: se li tieni finiscono nello zaino, ma chiusi.',
      'Il decifratore li apre con tre giochini facili (la parola spostata di una lettera, il numero in binario, la sequenza, la parola allo specchio; due errori perdonati). Dentro ci sono i $pzk dei portafogli smarriti: soldi <b>puliti</b>, perché erano destinati a sparire.',
    ],
    punti: ['tre giochini a pezzo', 'due errori perdonati', 'soldi puliti', 'tre al giorno'],
    come: [
      'lo compri qui, una volta sola: <b>1.500 $pzk puliti</b> (o in chat: «installa decifratore»)',
      'fai lo spazzino di uffici e tieni i wallet e le chiavette che passano sul nastro',
      'apri il decifratore dalla home, nella pagina dei soldi, e risolvi i tre giochini',
    ],
    serve: 'wallet pzk o chiavette usb nello zaino: li trova lo spazzino di uffici, un lavoro rischioso (in chat: «lavora come spazzino»).',
    utile: () => pezziCifrati() > 0,
    perche: () => `ti serve: hai ${pezziCifrati()} ${pezziCifrati() === 1 ? 'pezzo cifrato' : 'pezzi cifrati'} nello zaino`,
  },
]
export const PER_ID = Object.fromEntries(CATALOGO.map((x) => [x.id, x]))

export const daComprare = () => (pzk.conto() ? CATALOGO.filter((x) => !zaino.installata(x.id) && x.utile()).length : 0)
export const regalata = (id) => zaino.installataIl(id) === zaino.REGALO

function ostacolo(x) {
  if (!pzk.conto()) return { errore: 'il pzkstore vuole il conto: crealo o entra nell’app account del cercapersone' }
  if (pzk.inGalera()) return { errore: `in galera il pzkstore non vende: sei dentro fino alle ${ora(pzk.galera())} (si esce prima con la cauzione, nell’app rapina)` }
  if (x.prezzo > pzk.puliti()) return { errore: `costa ${fmt(x.prezzo)} $pzk puliti e ne hai ${fmt(pzk.puliti())}${pzk.sporchi() > 0 ? ` (i soldi sporchi non valgono: ne hai ${fmt(pzk.sporchi())})` : ''}`, manca: x.prezzo - pzk.puliti() }
  return null
}
export async function compra(id) {
  const x = PER_ID[id]
  if (!x) return { ok: false, errore: 'nel pzkstore non c’è' }
  if (zaino.installata(id)) return { ok: false, errore: `${x.nome.toLowerCase()} ce l’hai già: è nella home, nella pagina dei soldi` }
  const no = ostacolo(x)
  if (no) return { ok: false, ...no }
  const d = await pzk.fai('pzkstore.compra', { id })
  return d?.ok ? { ok: true, x, tot: d.esito.tot } : { ok: false, errore: d?.errore ?? 'la banca non risponde: riprova', ...(d?.manca && { manca: d.manca }) }
}
export async function togli(id) {
  const x = PER_ID[id]
  if (!x || !zaino.installata(id)) return { ok: false, errore: 'non è installata nel cercapersone' }
  if (id === 'lavatrice' && pzk.lavaggio()) return { ok: false, errore: 'la lavatrice ha un lavaggio dentro: la togli quando l’hai ritirato' }
  const d = await pzk.fai('pzkstore.togli', { id })
  return d?.ok ? { ok: true, x } : { ok: false, errore: d?.errore ?? 'la banca non risponde: riprova' }
}

import { SOLDI } from './soldi.js'
import { ATTIVITA } from './attivita.js'
import { LAVORO } from './lavoro.js'
import { GIOCHI } from './giochi.js'
import { NEGOZIO } from './negozio.js'
import { APP } from './programmi.js'
import { GIOCATORI } from './giocatori.js'
import { SVAGO } from './svago.js'

export const CATEGORIE = [
  ['soldi', 'i soldi', ':pzk:'],
  ['attività', 'le attività', ':canna:'],
  ['lavoro', 'il lavoro', ':rider:'],
  ['giochi', 'i giochi', ':carte:'],
  ['negozio', 'lo zaino e il negozio', ':zaino:'],
  ['app', 'telefono, sfide e side quest', ':telefono:'],
  ['giocatori', 'i giocatori', ':trofeo:'],
]
export const COMANDI = [...SOLDI, ...ATTIVITA, ...LAVORO, ...GIOCHI, ...NEGOZIO, ...APP, ...GIOCATORI, ...SVAGO]
export const PER_NOME = new Map(COMANDI.flatMap((c) => c.nomi.map((n) => [n, c])))

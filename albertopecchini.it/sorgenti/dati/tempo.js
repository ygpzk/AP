import ap from './tempo/ap.js'
import cascina from './tempo/cascina.js'

export const siti = [ap, cascina].filter((s) => s.versioni.length)

export const versioni = ap.versioni
export const aggiornato = siti.map((s) => s.aggiornato).sort().at(-1)

import * as impostazioni from './impostazioni.js'

let ui = null
const modulo = () => (ui ??= import('../../../suono/interfaccia.js').catch(() => { ui = null; return null }))
const zitto = () => !impostazioni.leggi().suoni

export function bip(tipo = 'pager') {
  if (zitto()) return
  modulo().then((m) => m?.tasto(tipo, true))
}
export function sigla(nome) {
  if (zitto() || !nome) return
  modulo().then((m) => m?.musichetta(nome, true))
}

const CHIAVE = 'pzkko-ricordi'
let R = (() => { try { return JSON.parse(localStorage.getItem(CHIAVE) || '{}') ?? {} } catch { return {} } })()
let attesa = 0
const scriviOra = () => { clearTimeout(attesa); try { localStorage.setItem(CHIAVE, JSON.stringify(R)) } catch {} }
const salva = () => { clearTimeout(attesa); attesa = setTimeout(scriviOra, 300) }
addEventListener('pagehide', scriviOra)
document.addEventListener('visibilitychange', () => { if (document.hidden) scriviOra() })

export const ricordo = (nome, predefinito = {}) => ({ ...predefinito, ...(R[nome]?.scelte ?? {}) })
export function ricorda(nome, scelte) { (R[nome] ??= {}).scelte = scelte; salva() }

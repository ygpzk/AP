// Diretta OS, la regia: quello che tutte le parti hanno in comune.
// Lo stato del server sta in R.stato (arriva dal flusso, in regia.js), il pezzo scelto in R.scelto. Le parti non si
// chiamano fra loro: si parlano con dici() e quando(). Gli avvisi che girano:
//   stato    è arrivato lo stato dal server
//   conti    come va l'occhio (acceso, fotogrammi al secondo, la testa)
//   scelto   è cambiato il pezzo scelto
//   mosso    un gesto sul monitor ha cambiato posto, grandezza o giro di un pezzo
//   regola   sono cambiate le regolazioni di un pezzo
//   filo     il collegamento col server si è aperto o chiuso
import { PEZZI, NOMI, POSTI, VIA, volantiniDi } from '/pezzi.js'
import { VOLANTINO, nomeVolantino } from '/volantino.js'

// (i volantini in più, volantino2, volantino3…, non stanno in PEZZI: li dice lo stato, volantiniDi(stato))
export { PEZZI, NOMI, POSTI, VIA, VOLANTINO, volantiniDi }
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const pulito = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const virgola = (x, n = 1) => x.toFixed(n).replace('.', ',')
export const copia = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)))
export const due = (n) => String(n).padStart(2, '0')
export const uguali = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
export const LENTI = { '05': '0,5×', 10: '1,0×' }
export const nome = (p) => NOMI[p] ?? (VOLANTINO.test(p ?? '') ? nomeVolantino(p) : p)

// da quanto tempo: adesso, 12′ fa, 3 h fa, poi la data
export function fa(t) {
  if (!t) return ''
  const m = Math.round((Date.now() - t) / 60000)
  return m < 1 ? 'adesso' : m < 60 ? `${m}′ fa` : m < 1440 ? `${Math.floor(m / 60)} h fa` : new Date(t).toLocaleDateString('it-IT')
}

// ── il server ──
export const fai = (a) => fetch('/api/azione', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) })
export const faiJ = (a) => fai(a).then((r) => r.json()).catch(() => ({ ok: false }))

// ── quello che tutti leggono ──
export const R = { stato: null, conti: { acceso: false }, scelto: null, collegato: false }
export const L = () => R.stato?.lente ?? '10'

const ascolti = new Map()
export function quando(avviso, fn) {
  if (!ascolti.has(avviso)) ascolti.set(avviso, [])
  ascolti.get(avviso).push(fn)
}
export function dici(avviso, ...a) {
  for (const fn of ascolti.get(avviso) ?? []) fn(...a)
}

// il pezzo scelto: il suo foglio va a destra, la sua riga si segna. La cornice si lascia cliccandola di nuovo
export function scegli(p) {
  if (p === 'cornice' && R.scelto === p) p = null
  R.scelto = p ?? null
  dici('scelto', R.scelto)
}

// un tasto che chiede conferma senza finestre del browser: il primo clic lo fa diventare rosso («sicuro?»), il
// secondo entro tre secondi fa la cosa
export function sicuro(tasto, fn) {
  let fra = null
  const testo = tasto.textContent
  const torna = () => { clearTimeout(fra); fra = null; tasto.textContent = testo; tasto.classList.remove('sicuro') }
  tasto.addEventListener('click', () => {
    if (fra) { torna(); fn(); return }
    tasto.textContent = 'sicuro?'; tasto.classList.add('sicuro')
    fra = setTimeout(torna, 3000)
  })
}

// le leve si premono anche da tastiera, e i tasti «copia» copiano l'indirizzo che portano
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-copia]')
  if (!t?.dataset.copia) return
  navigator.clipboard.writeText(t.dataset.copia).then(() => {
    t.textContent = 'copiato'; t.classList.add('fatto')
    setTimeout(() => { t.textContent = 'copia'; t.classList.remove('fatto') }, 1400)
  })
})

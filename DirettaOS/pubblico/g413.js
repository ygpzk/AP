// La Logitech G413 SE in stile PZK: non è più la foto del prodotto, è un disegno a china su carta,
// con i tasti neri, il filo giallo attorno e i tasti premuti che si accendono di fosforo.
// Un file solo, senza dipendenze:
//
//   import { creaG413, daBrowser } from './g413.js'
//   const tastiera = creaG413()            // tastiera.el va in pagina, tastiera.aggiorna([codici]) accende i tasti
//   document.body.append(tastiera.el)
//   daBrowser(tastiera.aggiorna)           // segue i tasti premuti nella pagina, oppure passa tu i codici
//
// I codici sono quelli virtuali di Windows (VK): 65 = A, 160 = Shift sinistro, 13 = Invio…
// La disposizione è quella italiana (ò à dopo la L, ù sopra l'Invio, < sulla metà destra dello Shift sinistro).
// Il colore dei tasti premuti è la variabile CSS --acceso.

const W = 1294, H = 440
const U = 56.67                                  // un tasto, in unità del disegno
const RIGA = [162, 220.5, 279, 337.5, 396]       // il centro delle cinque righe
const ALTO = 46
const L = (s) => [...s].map((c) => [c.charCodeAt(0), 1])

function tasti() {
  const t = []
  const metti = (k, cx, cy, w = 1, h = ALTO) => t.push([k, cx - (w * U - 10) / 2, cy - h / 2, w * U - 10, h])
  const riga = (x0, y, voci) => { let x = x0; for (const v of voci) { if (typeof v === 'number') { x += v * U; continue } metti(v[0], x + v[1] * U / 2, y, v[1]); x += v[1] * U } }
  // la fila dei tasti funzione, a gruppi
  for (const [k, cx] of [[27, 38], [112, 147], [113, 204], [114, 262], [115, 319], [116, 406], [117, 463], [118, 521], [119, 579], [120, 666], [121, 724], [122, 781], [123, 839], [44, 910], [145, 966], [19, 1023]]) metti(k, cx, 98)
  // il blocco principale
  riga(12, RIGA[0], [[220, 1], ...L('1234567890'), [219, 1], [221, 1], [8, 2]])
  riga(12, RIGA[1], [[9, 1.5], ...L('QWERTYUIOP'), [186, 1], [187, 1], [191, 1.5]])
  riga(12, RIGA[2], [[20, 1.75], ...L('ASDFGHJKL'), [192, 1], [222, 1], [13, 2.25]])
  riga(12, RIGA[3], [[160, 2.25], ...L('ZXCVBNM'), [188, 1], [190, 1], [189, 1], [161, 2.75]])
  riga(12, RIGA[3], [1.25, [226, 1]])
  riga(12, RIGA[4], [[162, 1.25], [91, 1.25], [164, 1.25], [32, 6.25], [165, 1.25], 1.25, [93, 1.25], [163, 1.25]])
  // ins, canc e le frecce
  riga(882, RIGA[0], [[45, 1], [36, 1], [33, 1]])
  riga(882, RIGA[1], [[46, 1], [35, 1], [34, 1]])
  riga(882, RIGA[3], [1, [38, 1]])
  riga(882, RIGA[4], [[37, 1], [40, 1], [39, 1]])
  // il tastierino
  riga(1065, RIGA[0], [[144, 1], [111, 1], [106, 1], [109, 1]])
  riga(1065, RIGA[1], [[103, 1], [104, 1], [105, 1]])
  riga(1065, RIGA[2], [[100, 1], [101, 1], [102, 1]])
  riga(1065, RIGA[3], [[97, 1], [98, 1], [99, 1]])
  riga(1065, RIGA[4], [[96, 2], [110, 1]])
  metti(107, 1065 + 3.5 * U, (RIGA[1] + RIGA[2]) / 2, 1, ALTO + 58.5)
  metti(13, 1065 + 3.5 * U, (RIGA[3] + RIGA[4]) / 2, 1, ALTO + 58.5)
  return t
}

// le scritte sui tasti: le lettere e i numeri da soli, il resto a mano
const SEGNI = {
  8: '⌫', 9: '⇥', 13: '↵', 16: 'MAIUSC', 17: 'CTRL', 18: 'ALT', 19: 'PAUSA', 20: 'BLOCCO', 27: 'ESC', 32: '',
  33: 'PG↑', 34: 'PG↓', 35: 'FINE', 36: 'HOME', 37: '←', 38: '↑', 39: '→', 40: '↓', 44: 'STAMPA', 45: 'INS', 46: 'CANC',
  91: 'WIN', 93: 'MENU', 96: '0', 97: '1', 98: '2', 99: '3', 100: '4', 101: '5', 102: '6', 103: '7', 104: '8', 105: '9',
  106: '*', 107: '+', 109: '-', 110: '.', 111: '/', 144: 'NUM', 145: 'BLOC SCORR',
  160: 'MAIUSC', 161: 'MAIUSC', 162: 'CTRL', 163: 'CTRL', 164: 'ALT', 165: 'ALT',
  186: 'ò', 187: 'à', 188: '<', 189: '-', 190: '>', 191: 'ù', 192: "'", 219: 'è', 221: 'ì', 222: 'à', 226: '\\',
}
function etichetta(k) {
  if (k >= 112 && k <= 123) return `F${k - 111}`
  if (k >= 48 && k <= 57) return String.fromCharCode(k)
  if (k >= 65 && k <= 90) return String.fromCharCode(k)
  return SEGNI[k] ?? ''
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** Crea la tastiera. `el` va in pagina, `aggiorna(codici)` accende i tasti premuti. `resta`: per quanti millisecondi un
 *  tasto rilasciato rimane acceso (un colpo veloce, sennò, in video non si vede). */
export function creaG413({ resta = 110 } = {}) {
  const el = document.createElement('div')
  el.className = 'g413'
  el.style.cssText = `position:relative;aspect-ratio:${W}/${H};`
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:100%;overflow:visible" role="img" aria-label="tastiera Logitech G413 SE, stile PZK">
<style>
  @font-face { font-family: "PZK Anton"; src: url(/fonts/anton.woff2) format("woff2"); }
  @font-face { font-family: "PZK Marker"; src: url(/fonts/permanent-marker.woff2) format("woff2"); }
  .g413 .nota { fill: #161616; font: 400 27px/1 "PZK Marker", "Comic Sans MS", cursive; text-anchor: start; }
  .g413 .nota-filo { fill: none; stroke: #b3121f; stroke-width: 3; stroke-linecap: round; }
  .g413 .telaio { fill: #0b090e; }
  .g413 .oro { fill: none; stroke: #ffd400; stroke-width: 5; }
  .g413 .piastra { fill: #141018; }
  .g413 .ombra { fill: #000; opacity: .5; }
  .g413 .faccia { fill: #1b1916; stroke: #3a333f; stroke-width: 1.4; transition: fill .06s, stroke .06s; }
  .g413 text.tasto { fill: #f2eee3; font: 400 17px/1 "PZK Anton", "Segoe UI Symbol", sans-serif; text-anchor: middle; dominant-baseline: central; pointer-events: none; }
  .g413 text.tasto.lungo { font-size: 12px; letter-spacing: -.2px; }
  .g413 .tasto.giu .faccia { fill: var(--acceso, #ccff00); stroke: #0b090e; filter: drop-shadow(0 0 10px var(--acceso, #ccff00)); }
  .g413 .tasto.giu .ombra { fill: var(--acceso, #ccff00); opacity: .35; }
  .g413 .tasto.giu text.tasto { fill: #0b090e; }
</style>
<text class="nota" x="12" y="34">logitech g413 se</text>
<path class="nota-filo" d="M12 45 C 78 41 148 47 212 43"/>
<rect class="oro" x="1" y="55" width="1292" height="378" rx="20"/>
<rect class="telaio" x="4" y="58" width="1286" height="372" rx="17"/>
<rect class="piastra" x="12" y="66" width="1270" height="356" rx="12"/>
${tasti().map(([k, x, y, w, h]) => {
    const t = esc(etichetta(k))
    if (!t) return `<g class="tasto" data-k="${k}"><rect class="ombra" x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="7"/><rect class="faccia" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="7"/></g>`
    return `<g class="tasto" data-k="${k}"><rect class="ombra" x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="7"/><rect class="faccia" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="7"/><text class="tasto${t.length > 2 ? ' lungo' : ''}" x="${(x + w / 2).toFixed(1)}" y="${(y + h / 2).toFixed(1)}">${t}</text></g>`
  }).join('')}
</svg>`
  const per = new Map()
  for (const g of el.querySelectorAll('[data-k]')) { const k = +g.dataset.k; per.set(k, [...(per.get(k) ?? []), g]) }
  let giu = new Set()
  const spegni = new Map()
  function aggiorna(codici = []) {
    const ora = new Set(codici)
    for (const k of ora) if (per.has(k)) { clearTimeout(spegni.get(k)); for (const g of per.get(k)) g.classList.add('giu') }
    for (const k of giu) if (!ora.has(k) && per.has(k)) spegni.set(k, setTimeout(() => { for (const g of per.get(k)) g.classList.remove('giu') }, resta))
    giu = ora
  }
  return { el, aggiorna }
}

/** Segue i tasti premuti nella pagina (solo a finestra in primo piano) e chiama `dai(codici)`. Restituisce `ferma()`. */
export function daBrowser(dai) {
  const giu = new Set()
  const LATO = { ShiftLeft: 160, ShiftRight: 161, ControlLeft: 162, ControlRight: 163, AltLeft: 164, AltRight: 165 }
  const su = (e) => { giu.delete(LATO[e.code] ?? e.keyCode); dai([...giu]) }
  const premi = (e) => { giu.add(LATO[e.code] ?? e.keyCode); dai([...giu]) }
  const via = () => { giu.clear(); dai([]) }
  addEventListener('keydown', premi); addEventListener('keyup', su); addEventListener('blur', via)
  return () => { removeEventListener('keydown', premi); removeEventListener('keyup', su); removeEventListener('blur', via) }
}

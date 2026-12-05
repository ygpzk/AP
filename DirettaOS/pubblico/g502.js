// Il Logitech G502 HERO in stile PZK: disegnato a china, corpo nero, filo giallo e i tasti che si accendono
// di fosforo quando li premi (sinistro, destro, rotella, i due laterali). Un file solo, senza dipendenze:
//
//   import { creaG502, daBrowser } from './g502.js'
//   const mouse = creaG502()               // mouse.el va in pagina, mouse.aggiorna([codici]) accende i tasti
//   document.body.append(mouse.el)
//   daBrowser(mouse.aggiorna)              // segue i clic nella pagina, oppure passa tu i codici
//
// I codici sono quelli virtuali di Windows: 1 sinistro, 2 destro, 4 rotella, 5 laterale indietro, 6 laterale avanti.
// I tasti dei DPI (G7, G8), il G9 e il cecchino non mandano codici a Windows: restano disegnati e spenti.
// Il colore dei tasti premuti è la variabile CSS --acceso.

const W = 552, H = 1000

// il profilo del mouse, vista dall'alto
const CORPO = 'M300 52C342 52 380 70 406 108C434 148 450 200 458 260C468 330 474 410 478 490C482 570 480 650 470 720C462 786 444 848 414 900C390 942 350 966 300 968C250 966 210 942 186 900C156 848 138 786 130 720C104 704 80 672 70 634C58 590 58 548 68 512C76 480 94 452 120 438C126 434 130 424 126 410C118 360 122 330 142 260C150 200 166 148 194 108C220 70 258 52 300 52Z'

// le zone dei tasti principali, in unità del disegno
const ZONE = [
  [1, 'M300 72C260 74 228 92 206 128C184 164 170 210 166 260L160 360C156 450 158 530 166 600L300 620Z'],
  [2, 'M300 72C340 74 372 92 394 128C416 164 430 210 434 260L440 360C444 450 442 530 434 600L300 620Z'],
]
const INDIETRO = 'M70 450C96 446 124 456 132 478L140 506C146 530 126 546 102 538L66 520C50 512 48 490 58 472Z'
const AVANTI = 'M66 548C92 544 120 556 128 580L136 612C142 638 120 654 96 644L60 626C44 618 42 594 52 574Z'

/** Crea il mouse. `el` va in pagina, `aggiorna(codici)` accende i tasti premuti; `resta` come nella tastiera. */
export function creaG502({ resta = 110 } = {}) {
  const el = document.createElement('div')
  el.className = 'g502'
  el.style.cssText = `position:relative;aspect-ratio:${W}/${H};`
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:100%;overflow:visible" role="img" aria-label="mouse Logitech G502 HERO, stile PZK">
<style>
  @font-face { font-family: "PZK Marker"; src: url(/fonts/permanent-marker.woff2) format("woff2"); }
  .g502 .ombra { fill: #000; opacity: .26; }
  .g502 .oro { fill: none; stroke: #ffd400; stroke-width: 13; }
  .g502 .corpo { fill: #0b090e; stroke: #f2eee3; stroke-width: 4; }
  .g502 .bottone { fill: #1b1916; stroke: #f2eee3; stroke-width: 3; transition: fill .06s; }
  .g502 .bottone.giu { fill: var(--acceso, #ccff00); filter: drop-shadow(0 0 9px var(--acceso, #ccff00)); }
  .g502 .rotella .fondo { fill: #0b090e; stroke: #f2eee3; stroke-width: 3; transition: fill .06s; }
  .g502 .rotella .riga { fill: none; stroke: #f2eee3; stroke-width: 3; stroke-linecap: round; }
  .g502 .rotella.giu .fondo { fill: var(--acceso, #ccff00); filter: drop-shadow(0 0 9px var(--acceso, #ccff00)); }
  .g502 .rotella.giu .riga { stroke: #0b090e; }
  .g502 .segno { font: 400 40px/1 "PZK Marker", "Comic Sans MS", cursive; fill: rgba(242, 238, 227, .8); text-anchor: middle; }
  .g502 .dpi { fill: #1b1916; stroke: #f2eee3; stroke-width: 2; }
  .g502 .dpi-punto { fill: #f2eee3; }
  .g502 .glifo { fill: none; stroke: #f2eee3; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .g502 .bottone.giu .glifo { stroke: #0b090e; }
</style>
<path class="ombra" d="${CORPO}" transform="translate(6 10)"/>
<path class="oro" d="${CORPO}"/>
<path class="corpo" d="${CORPO}"/>
<rect class="dpi" x="216" y="150" width="32" height="62" rx="15"/>
<rect class="dpi" x="216" y="222" width="32" height="62" rx="15"/>
<circle class="dpi-punto" cx="232" cy="170" r="5"/><circle class="dpi-punto" cx="232" cy="242" r="5"/>
${ZONE.map(([k, p]) => `<path class="bottone" data-k="${k}" d="${p}"/>`).join('')}
<g class="bottone" data-k="6"><path d="${INDIETRO}"/><path class="glifo" d="M101 486l-9 8 9 8"/></g>
<g class="bottone" data-k="5"><path d="${AVANTI}"/><path class="glifo" d="M95 583l9 8-9 8"/></g>
<path d="M300 82L300 620" fill="none" stroke="#f2eee3" stroke-width="2"/>
<g class="rotella" data-k="4">
  <rect class="fondo" x="274" y="220" width="52" height="190" rx="20"/>
  <path class="riga" d="M286 252H314M286 282H314M286 312H314M286 342H314M286 372H314"/>
</g>
<text class="segno" x="300" y="800" transform="rotate(-4 300 800)">g502</text>
<path d="M240 830C280 824 328 836 362 828" fill="none" stroke="#b3121f" stroke-width="5" stroke-linecap="round" opacity=".85"/>
</svg>`
  const per = new Map([...el.querySelectorAll('[data-k]')].map((g) => [+g.dataset.k, g]))
  let giu = new Set()
  const spegni = new Map()
  function aggiorna(codici = []) {
    const ora = new Set(codici)
    for (const k of ora) if (per.has(k)) { clearTimeout(spegni.get(k)); per.get(k).classList.add('giu') }
    for (const k of giu) if (!ora.has(k) && per.has(k)) spegni.set(k, setTimeout(() => per.get(k).classList.remove('giu'), resta))
    giu = ora
  }
  return { el, aggiorna }
}

/** Segue i clic nella pagina e chiama `dai(codici)`. Restituisce `ferma()`. */
export function daBrowser(dai) {
  const CODICE = [1, 4, 2, 5, 6], giu = new Set()
  const premi = (e) => { giu.add(CODICE[e.button]); dai([...giu]) }
  const su = (e) => { giu.delete(CODICE[e.button]); dai([...giu]) }
  addEventListener('mousedown', premi); addEventListener('mouseup', su)
  return () => { removeEventListener('mousedown', premi); removeEventListener('mouseup', su) }
}

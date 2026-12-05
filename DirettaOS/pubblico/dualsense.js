// Il DualSense in stile PZK: corpo di carta, china nera, tasti neri e i quattro simboli colorati.
// Le levette si spostano davvero dove le spingi; L2 e R2, che di fronte non si vedono, sono due linguette
// di carta sopra il controller che si riempiono quanto li premi. Un file solo, senza dipendenze:
//
//   import { creaDualSense, daBrowser } from './dualsense.js'
//   const pad = creaDualSense()            // pad.el va in pagina, pad.aggiorna(lettura) lo muove
//   document.body.append(pad.el)
//   daBrowser(pad.aggiorna)                // legge il controller dal browser (Gamepad API), oppure passa le tue letture
//
// Una lettura è { b, s, a }:
//   b  stringa di 0 e 1, un carattere per tasto: □ ✕ ○ △ L1 R1 L2 R2 create options L3 R3 PS touchpad mute
//   s  la croce: 0 ferma, poi 1 su, 2 su-destra, 3 destra, 4 giù-destra, 5 giù, 6 giù-sinistra, 7 sinistra, 8 su-sinistra
//   a  sei assi da 0 a 1: levetta sinistra x, y · levetta destra x · L2 · R2 · levetta destra y   (le levette ferme stanno a 0,5)
// È l'ordine in cui Windows dà il DualSense e il DualShock 4 via cavo o Bluetooth (Windows.Gaming.Input).
// Il colore dei tasti premuti è la variabile CSS --acceso.

const W = 1000, H = 340, SOPRA = 46
const LEVE = [[365, 185, 0, 1, 10], [635, 185, 2, 5, 11]] // centro x, y · asse x, asse y · tasto (L3, R3)
const R_LEVA = 50, CORSA = 16, FERMA = 0.14
const CORPO = 'M292 24H708C750 24 786 40 816 72C852 110 872 158 884 212C894 254 900 288 888 310C878 328 856 334 832 324C804 312 782 290 760 266C738 246 712 240 676 238H324C288 240 262 246 240 270C218 292 196 312 168 324C144 334 122 328 112 310C100 288 106 254 116 212C128 158 148 110 184 72C214 40 250 24 292 24Z'

/** Crea il controller. `el` va in pagina, `aggiorna({ b, s, a })` lo muove. */
export function creaDualSense() {
  const el = document.createElement('div')
  el.className = 'dualsense'
  el.style.cssText = `position:relative;aspect-ratio:${W}/${H + SOPRA};`
  el.innerHTML = `<svg viewBox="0 ${-SOPRA} ${W} ${H + SOPRA}" style="display:block;width:100%;height:100%;overflow:visible" role="img" aria-label="DualSense, stile PZK">
<style>
  @font-face { font-family: "PZK Anton"; src: url(/fonts/anton.woff2) format("woff2"); }
  @font-face { font-family: "PZK Marker"; src: url(/fonts/permanent-marker.woff2) format("woff2"); }
  .dualsense .ombra { fill: #000; opacity: .22; }
  .dualsense .corpo { fill: url(#pzk-carta-ds); stroke: #161616; stroke-width: 7; }
  .dualsense .t .fondo { transition: fill .06s; }
  .dualsense .t.giu .fondo { fill: var(--acceso, #ccff00); filter: drop-shadow(0 0 9px var(--acceso, #ccff00)); }
  .dualsense .t.giu .glifo { stroke: #0b090e; }
  .dualsense .t.giu text { fill: #0b090e; }
  .dualsense .glifo { fill: none; stroke: #f2eee3; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
  .dualsense .scritta { font: 400 21px/1 "PZK Anton", Impact, sans-serif; fill: #f2eee3; text-anchor: middle; dominant-baseline: central; }
  .dualsense .touch { font: 400 40px/1 "PZK Marker", "Comic Sans MS", cursive; fill: #161616; text-anchor: middle; }
  .dualsense .leva .anello { fill: none; stroke: var(--acceso, #ccff00); stroke-width: 5; opacity: 0; transition: opacity .09s; }
  .dualsense .leva.mossa .anello { opacity: .55; }
  .dualsense .leva.giu .anello { opacity: 1; filter: drop-shadow(0 0 9px var(--acceso, #ccff00)); }
  .dualsense .grilletto { fill: #f2eee3; stroke: #161616; stroke-width: 3; }
  .dualsense .pieno { fill: var(--acceso, #ccff00); }
  .dualsense .targhetta text { font: 400 19px/1 "PZK Marker", "Comic Sans MS", cursive; fill: #161616; text-anchor: middle; dominant-baseline: central; }
  .dualsense .vite { fill: #161616; opacity: .26; }
</style>
<defs>
  <linearGradient id="pzk-carta-ds" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fffdf6"/><stop offset=".62" stop-color="#f4efe3"/><stop offset="1" stop-color="#e9e1cf"/>
  </linearGradient>
</defs>

<!-- L2 e R2: due linguette di carta sopra il corpo -->
<g class="targhetta" transform="rotate(-1.2 225 -27)">
  <rect class="grilletto" x="150" y="-42" width="150" height="28" rx="8"/>
  <rect class="pieno" data-asse="3" data-da="154" data-largo="142" x="154" y="-38" width="0" height="20" rx="6"/>
  <text x="225" y="-27">L2</text>
</g>
<g class="targhetta" transform="rotate(1.2 775 -27)">
  <rect class="grilletto" x="700" y="-42" width="150" height="28" rx="8"/>
  <rect class="pieno" data-asse="4" data-da="846" data-largo="-142" x="846" y="-38" width="0" height="20" rx="6"/>
  <text x="775" y="-27">R2</text>
</g>

<path class="ombra" d="${CORPO}" transform="translate(6 10)"/>
<path class="corpo" d="${CORPO}"/>

<!-- L1 e R1 -->
<g class="t" data-b="4"><path class="fondo" d="M150 36C166 14 196 6 236 6H292V30C250 34 200 38 150 42Z" fill="#161616"/><text class="scritta" x="234" y="25">L1</text></g>
<g class="t" data-b="5"><path class="fondo" d="M850 36C834 14 804 6 764 6H708V30C750 34 800 38 850 42Z" fill="#161616"/><text class="scritta" x="766" y="25">R1</text></g>

<!-- create e options -->
<g class="t" data-b="8"><rect class="fondo" x="326" y="58" width="20" height="42" rx="10" fill="#161616" transform="rotate(-8 336 79)"/></g>
<g class="t" data-b="9"><rect class="fondo" x="654" y="58" width="20" height="42" rx="10" fill="#161616" transform="rotate(8 664 79)"/></g>

<!-- il touchpad: un pezzo di carta col timbro pzk -->
<g class="t" data-b="13">
  <rect class="fondo" x="365" y="48" width="270" height="92" rx="9" fill="#e8deca" stroke="#161616" stroke-width="4" transform="rotate(-.8 500 94)"/>
  <text class="touch" x="500" y="101" transform="rotate(-4 500 101)">pzk</text>
</g>
<rect x="349" y="42" width="42" height="15" rx="1" fill="#eadfb8" stroke="#161616" stroke-width="1.4" opacity=".95" transform="rotate(-16 370 49)"/>
<rect x="608" y="132" width="42" height="15" rx="1" fill="#eadfb8" stroke="#161616" stroke-width="1.4" opacity=".95" transform="rotate(-16 629 139)"/>

<!-- la croce -->
<g class="t" data-croce="1,2,8"><rect class="fondo" x="178" y="128" width="44" height="60" rx="7" fill="#161616"/><path class="glifo" d="M189 148l11-10 11 10"/></g>
<g class="t" data-croce="4,5,6"><rect class="fondo" x="178" y="188" width="44" height="60" rx="7" fill="#161616"/><path class="glifo" d="M189 228l11 10 11-10"/></g>
<g class="t" data-croce="6,7,8"><rect class="fondo" x="140" y="166" width="60" height="44" rx="7" fill="#161616"/><path class="glifo" d="M162 177l-10 11 10 11"/></g>
<g class="t" data-croce="2,3,4"><rect class="fondo" x="200" y="166" width="60" height="44" rx="7" fill="#161616"/><path class="glifo" d="M238 177l10 11-10 11"/></g>

<!-- i quattro simboli -->
<g class="t" data-b="3"><circle class="fondo" cx="800" cy="154" r="27" fill="#23864a" stroke="#161616" stroke-width="4"/><path class="glifo" d="M800 140l13 24h-26z"/></g>
<g class="t" data-b="2"><circle class="fondo" cx="844" cy="196" r="27" fill="#b3121f" stroke="#161616" stroke-width="4"/><circle class="glifo" cx="844" cy="196" r="11"/></g>
<g class="t" data-b="1"><circle class="fondo" cx="800" cy="238" r="27" fill="#1446a0" stroke="#161616" stroke-width="4"/><path class="glifo" d="M790 228l20 20m0-20l-20 20"/></g>
<g class="t" data-b="0"><circle class="fondo" cx="756" cy="196" r="27" fill="#c96a00" stroke="#161616" stroke-width="4"/><rect class="glifo" x="744" y="184" width="24" height="24" rx="3"/></g>

<!-- le levette: sotto il pozzetto fermo, sopra il fungo che si sposta -->
${LEVE.map(([x, y, ax, ay, b], i) => `<circle cx="${x}" cy="${y}" r="${R_LEVA}" fill="#161616" stroke="#f2eee3" stroke-width="3"/>
<circle cx="${x}" cy="${y}" r="${R_LEVA - 11}" fill="#0b090e" opacity=".7"/>
<g class="leva" data-leva="${ax},${ay}" data-b="${b}">
  <circle cx="${x}" cy="${y}" r="34" fill="#1b1916" stroke="#f2eee3" stroke-width="3"/>
  <circle class="anello" cx="${x}" cy="${y}" r="37"/>
  <circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#f2eee3" stroke-width="2" opacity=".55"/>
  <circle cx="${x}" cy="${y}" r="4" fill="#f2eee3" opacity=".7"/>
</g>`).join('\n')}

<!-- PS e muto, fra le levette -->
<g class="t" data-b="12"><circle class="fondo" cx="500" cy="205" r="17" fill="#161616"/><text class="scritta" x="500" y="206" style="font-size:13px">PS</text></g>
<g class="t" data-b="14"><rect class="fondo" x="477" y="229" width="46" height="12" rx="6" fill="#161616"/><path d="M491 235h18" stroke="#f2eee3" stroke-width="2" stroke-linecap="round"/></g>

<!-- qualche vite e un filo di china, per farlo sembrare disegnato -->
<circle class="vite" cx="318" cy="275" r="3"/><circle class="vite" cx="682" cy="275" r="3"/>
<circle class="vite" cx="220" cy="54" r="3"/><circle class="vite" cx="780" cy="54" r="3"/>
<path d="M330 305C390 316 610 316 670 305" fill="none" stroke="#161616" stroke-width="2" opacity=".16"/>
</svg>`
  const tasti = [...el.querySelectorAll('[data-b]')].map((g) => [g, +g.dataset.b])
  const croce = [...el.querySelectorAll('[data-croce]')].map((g) => [g, g.dataset.croce.split(',').map(Number)])
  const grilletti = [...el.querySelectorAll('[data-asse]')].map((r) => [r, +r.dataset.asse, +r.dataset.da, +r.dataset.largo])
  const leve = [...el.querySelectorAll('[data-leva]')].map((g) => [g, ...g.dataset.leva.split(',').map(Number)])
  function aggiorna({ b = '', s = 0, a = [] } = {}) {
    for (const [g, i] of tasti) g.classList.toggle('giu', b[i] === '1')
    for (const [g, quando] of croce) g.classList.toggle('giu', quando.includes(s))
    for (const [r, i, da, largo] of grilletti) {
      const v = Math.max(0, Math.min(1, a[i] ?? 0)), w = Math.abs(largo) * v
      r.setAttribute('width', w); r.setAttribute('x', largo < 0 ? da - w : da)
    }
    for (const [g, ix, iy] of leve) {
      let x = ((a[ix] ?? .5) - .5) * 2, y = ((a[iy] ?? .5) - .5) * 2
      const quanto = Math.hypot(x, y)
      if (quanto < FERMA) x = y = 0
      else if (quanto > 1) { x /= quanto; y /= quanto }
      g.setAttribute('transform', `translate(${(x * CORSA).toFixed(1)} ${(y * CORSA).toFixed(1)})`)
      g.classList.toggle('mossa', quanto >= FERMA)
    }
  }
  aggiorna()
  return { el, aggiorna }
}

/** Legge il primo controller dal browser (Gamepad API, mappatura standard) e chiama `dai(lettura)` a ogni fotogramma.
 *  Il browser dà il controller solo alla finestra in primo piano, e solo dopo che hai premuto un tasto. Restituisce `ferma()`. */
export function daBrowser(dai) {
  let vivo = true
  const giro = () => {
    if (!vivo) return
    const p = [...(navigator.getGamepads?.() ?? [])].find(Boolean)
    if (p) {
      const B = (i) => (p.buttons[i]?.pressed ? '1' : '0'), V = (i) => p.buttons[i]?.value ?? 0
      const su = p.buttons[12]?.pressed, giu = p.buttons[13]?.pressed, sx = p.buttons[14]?.pressed, dx = p.buttons[15]?.pressed
      const s = su ? (dx ? 2 : sx ? 8 : 1) : giu ? (dx ? 4 : sx ? 6 : 5) : dx ? 3 : sx ? 7 : 0
      dai({ b: [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17, 18].map(B).join(''), s, a: [p.axes[0] / 2 + .5, p.axes[1] / 2 + .5, p.axes[2] / 2 + .5, V(6), V(7), p.axes[3] / 2 + .5] })
    }
    requestAnimationFrame(giro)
  }
  giro()
  return () => { vivo = false }
}

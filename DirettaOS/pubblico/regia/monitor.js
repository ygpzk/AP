// Diretta OS, la regia: il monitor. I pezzi si toccano qui.
// Dentro c'è la stessa pagina che va in Camo (/o/tutto), a 15 fotogrammi: è piccola e serve a prendere i pezzi. Sopra
// ci sono i contorni veri dei pezzi (anche di quelli appesi ai muri, in prospettiva) e lo strato che sente il mouse.
// Un gesto vale subito nella pagina del monitor (window.__posto, __muri, __regola: pezzi.js), e quando finisce va al
// server, che lo rimanda a tutte le pagine. Ogni gesto si può annullare.
import { $, $$, R, L, nome, pulito, copia, uguali, fai, faiJ, quando, dici, scegli } from './nucleo.js'
import { SCENE } from '/scene-nomi.js'
import { fDi, piano, sulPiano, matrice, scalaIn, angoli, dentro, distanza, porta, MAI_SUL_MURO } from '/muri.js'
import { pulisci as regPulisci } from '/regola.js'

const ant = $('#anteprima'), cornice = ant.querySelector('iframe'), mano = $('#mano'), svg = $('#sagome')
export const win = () => cornice.contentWindow

// quello che il monitor ricorda: le forme dei pezzi accesi, quello che ho in mano, quello sotto il mouse, i muri che
// sto toccando (Mloc: durante un gesto valgono quelli, non quelli del server)
const S = { tutte: [], presa: null, sopra: null, dentro: false, Mloc: null, attesaMuri: null, scala: 1, fondo: 'vivo', disegnoDa: null, modo: null }
export const forma = (p) => S.tutte.find((x) => x.nome === p)

// ── lo sfondo: dal vivo (l'uscita di Camo, coi pezzi già dentro) o la foto della stanza (i pezzi si vedono nitidi) ──
export function fondo(f) {
  S.fondo = f
  for (const b of $$('#ant-fondo button')) b.setAttribute('aria-pressed', b.dataset.fondo === f)
  cornice.src = f === 'vivo' ? '/o/tutto?sfondo=vivo&fps=15' : '/o/tutto?sfondo&fps=15'
}
$('#ant-fondo').addEventListener('click', (e) => { const b = e.target.closest('[data-fondo]'); if (b) fondo(b.dataset.fondo) })

function adatta() {
  S.scala = ant.clientWidth / 1920 || 1
  cornice.style.transform = `scale(${S.scala})`
  zonaMostra()
  sagome()
}
new ResizeObserver(adatta).observe(ant)

const punto = (e) => { const r = ant.getBoundingClientRect(); return [(e.clientX - r.left) / S.scala, (e.clientY - r.top) / S.scala] }
const lontano = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const leggiPosto = (t) => { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([\d.]+)\)/.exec(t ?? ''); return m ? m.slice(1).map(Number) : null }
const posto = (p, a, fermo) => { try { win().__posto(p, ...a, fermo) } catch {} }

// ── i muri della lente in onda ──
const VUOTI = () => ({ pareti: [], pezzi: {} })
export const muriOra = () => S.Mloc ?? R.stato?.muri?.[L()] ?? VUOTI()
export const pianoDi = (M, m) => piano(m, fDi(M, L()))
const muriCopia = () => copia(R.stato?.muri?.[L()] ?? VUOTI())
// la pagina del monitor prende subito i muri che sto toccando, senza aspettare il server
const spingi = (tiene) => { try { win()?.__muri?.(L(), S.Mloc, tiene) } catch {} }

// ── le forme: com'è ogni pezzo acceso nell'immagine. I quattro angoli, il centro, quanto è ingrandito, e se sta in
// aria o su un muro ──
export function forme() {
  let P = {}
  try { P = win()?.__pezzi?.() ?? {} } catch {}
  const M = muriOra()
  S.tutte = []
  for (const [p, v] of Object.entries(P)) {
    if (!v.su || v.nascosto || SCENE.includes(p)) continue // (le scene non si spostano: coprono tutto lo schermo)
    const q = M.pezzi?.[p], m = q && M.pareti.find((x) => x.id === q.muro), pi = m && pianoDi(M, m)
    if (pi) {
      const G = matrice(pi, q, v.w, v.h), c = porta(G, v.w / 2, v.h / 2)
      S.tutte.push({ nome: p, w: v.w, h: v.h, muro: m, pi, q, G, angoli: angoli(G, v.w, v.h), centro: [c[0], c[1]], scala: scalaIn(G, v.w / 2, v.h / 2) })
      continue
    }
    const b = v.box, a = leggiPosto(v.posto)
    if (!b.width) continue
    const c = [(b.left + b.right) / 2, (b.top + b.bottom) / 2], s = a?.[2] ?? b.width / (v.w || 1)
    // (girato dalla regia: il contorno vero attorno al centro, non il rettangolo dritto che lo contiene)
    let ang = [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]]
    if (v.giro && a) {
      const g = v.giro * Math.PI / 180, co = Math.cos(g), si = Math.sin(g), hw = v.w * s / 2, hh = v.h * s / 2
      ang = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [c[0] + x * co - y * si, c[1] + x * si + y * co])
    }
    S.tutte.push({ nome: p, w: v.w, h: v.h, aria: a, segue: v.segue, giro: v.giro || 0, angoli: ang, centro: c, scala: s })
  }
  return S.tutte
}
const area = (a) => Math.abs((a[2][0] - a[0][0]) * (a[3][1] - a[1][1]) - (a[3][0] - a[1][0]) * (a[2][1] - a[0][1])) / 2
// il pezzo sotto un punto: se sono più d'uno, il più piccolo
function sotto(pt) {
  let meglio = null
  for (const f of S.tutte) if (dentro(f.angoli, pt[0], pt[1]) && (!meglio || area(f.angoli) < area(meglio.angoli))) meglio = f
  return meglio
}
// l'angolo del pezzo scelto sotto il mouse, per tirarlo
function angoloSotto(pt) {
  const f = forma(R.scelto)
  if (!f || f.nome === 'cornice' || f.nome === 'dedsec') return null
  const i = f.angoli.findIndex((a) => lontano(a, pt) < 11 / S.scala)
  return i < 0 ? null : { f, i }
}

// ── il disegno sopra il monitor: i contorni, il nome, le puntine agli angoli di quello scelto ──
export function sagome() {
  const k = 1 / S.scala, out = []
  const punti = (f) => f.angoli.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  for (const f of S.tutte) {
    const cl = S.presa?.nome === f.nome ? 'scelto tiene' : f.nome === R.scelto ? 'scelto' : f.nome === S.sopra?.nome ? 'sopra' : S.dentro ? '' : null
    if (cl === null) continue
    if (cl) out.push(`<polygon class="sotto" points="${punti(f)}" vector-effect="non-scaling-stroke"/>`)
    out.push(`<polygon class="${cl}" points="${punti(f)}" vector-effect="non-scaling-stroke"/>`)
    const cima = f.angoli.reduce((a, b) => (b[1] < a[1] ? b : a)), forte = cl !== ''
    const scritta = `${nome(f.nome)}${forte && f.muro ? `, appeso a ${f.muro.nome || 'un muro'}` : ''}`
    out.push(`<text class="${forte ? '' : 'tenue'}" x="${Math.max(4 * k, cima[0]).toFixed(1)}" y="${Math.max(18 * k, cima[1] - 8 * k).toFixed(1)}" font-size="${((forte ? 15 : 12) * k).toFixed(1)}" stroke-width="${(4 * k).toFixed(1)}">${pulito(scritta)}</text>`)
  }
  const f = forma(R.scelto)
  if (f && !S.presa && f.nome !== 'cornice' && f.nome !== 'dedsec') out.push(`<g class="mani">${f.angoli.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5.5 * k).toFixed(1)}" vector-effect="non-scaling-stroke"/>`).join('')}</g>`)
  svg.innerHTML = out.join('')
}
const firma = (f) => (f ? f.angoli.flat().map(Math.round).join() + (f.muro?.id ?? '') : '')
let firmaScelto = ''
// le forme e il disegno insieme; se il pezzo scelto è cambiato, lo dice al suo foglio
export function rifai(avvisa = false) {
  forme(); sagome()
  const ora = firma(forma(R.scelto))
  if (avvisa || ora !== firmaScelto) { firmaScelto = ora; dici('mosso') }
}
// (Giugnoh e la puff si muovono da soli, le bestioline del meteo anche: i contorni si rifanno ogni tanto)
setInterval(() => { if (!S.presa && !document.hidden && (S.dentro || R.scelto)) rifai() }, 300)
cornice.addEventListener('load', () => setTimeout(rifai, 600))

// ── la riga sotto il monitor: come si fa, o cosa è appena successo ──
const AIUTO = '<b>clic</b> lo scegli, <b>trascina</b> lo sposti, <b>rotella</b> la grandezza, <b>shift e rotella</b> lo giri, <b>doppio clic</b> torna al suo posto'
const SCENE_AIUTO = {
  dovevivo: 'la mappa si gira da qui: <b>Gioca</b> ti fa camminare (WASD + mouse, <b>Shift</b> corri, <b>G</b> esci); <b>trascina</b> la sposti, <b>rotella</b> lo zoom, <b>tasto destro</b> la ruoti',
  azienda: 'il sito si scorre da qui: <b>rotella</b> su e giù, <b>clic</b> entri ed esci',
  surf: 'la scena copre tutto lo schermo: si toglie dallo schedario',
}
let aiutoFisso = null, aiutoTempo = null, aiutoTempoFra = null, aiutoScena = null
// (con una scena in onda il mouse è suo: la riga dice come si usa, prima di ogni altro avviso che resta)
export function aiuto(h) { $('#aiuto').innerHTML = aiutoTempo ?? aiutoScena ?? aiutoFisso ?? h ?? AIUTO }
// un avviso che resta qualche secondo, qualunque cosa passi sotto il mouse
export function avviso(html, ms = 5000) {
  aiutoTempo = html
  clearTimeout(aiutoTempoFra)
  aiutoTempoFra = setTimeout(() => { aiutoTempo = null; aiuto() }, ms)
  aiuto()
}
// un avviso che resta finché non lo togli (la foto della stanza vecchia)
export function aiutoResta(html) { aiutoFisso = html; aiuto() }

// ── il muro sotto un punto: prima quello dove sta già, poi il più vicino al telefono ──
function muroSotto(M, [x, y], ora) {
  const qui = M.pareti.filter((m) => dentro(m.punti, x, y) && pianoDi(M, m))
  if (!qui.length) return null
  return qui.find((m) => m.id === ora) ?? qui.map((m) => { const pi = pianoDi(M, m), [u, v] = sulPiano(pi, x, y); return [m, distanza(pi, { u, v })] }).sort((a, b) => a[1] - b[1])[0][0]
}
// un pezzo appeso a un muro col centro in c, grande sullo schermo quanto «scr» (pixel della webcam per pixel del pezzo)
export function appendi(M, m, c, scr, w, h, r = 0) {
  const pi = pianoDi(M, m)
  if (!pi) return null
  let [u, v] = sulPiano(pi, c[0], c[1])
  if (![u, v].every(Number.isFinite)) [u, v] = [0.5, 0.5]
  u = Math.min(3.9, Math.max(-2.9, u)); v = Math.min(3.9, Math.max(-2.9, v))
  const q = { muro: m.id, u, v, s: 1, r }
  q.s = Math.min(50, Math.max(0.05, scr / (scalaIn(matrice(pi, q, w, h), w / 2, h / 2) || 1)))
  return q
}

// ── annulla: ogni gesto ricorda com'erano i pezzi che tocca (il posto in aria, il posto sul muro, le regolazioni) ──
const storia = []
export const fotoDi = (p, Lx = L()) => ({ p, aria: copia(R.stato.posti?.[Lx]?.[p] ?? null), q: copia(R.stato.muri?.[Lx]?.pezzi?.[p] ?? null), reg: copia(R.stato.regola?.[p] ?? null) })
export function ricorda(voci, Lx = L()) {
  storia.push({ L: Lx, voci })
  if (storia.length > 60) storia.shift()
  $('#annulla').disabled = false
}
export async function mandaMuro(p, q, Lx = L()) {
  S.attesaMuri = { p, q: q ?? null, L: Lx, dopo: Date.now() }
  const r = await faiJ({ tipo: 'muroPezzo', lente: Lx, pezzo: p, q: q ?? null })
  if (r.ok) return
  // (un server di prima non conosce «muroPezzo»: gli mando tutti i muri della lente, come fa la pagina dei muri)
  const M = copia(R.stato.muri[Lx])
  if (q) M.pezzi[p] = q; else delete M.pezzi[p]
  await faiJ({ tipo: 'muri', lente: Lx, dati: M })
}
export const mandaAria = (p, a, Lx = L()) => fai(a ? { tipo: 'posto', pezzo: p, lente: Lx, x: a[0], y: a[1], s: a[2] } : { tipo: 'posto', pezzo: p, lente: Lx, via: true })
export async function annulla() {
  const u = storia.pop()
  $('#annulla').disabled = !storia.length
  if (!u) return
  for (const { p, aria, q, reg } of u.voci) {
    if (reg !== undefined && !uguali(R.stato.regola?.[p], reg)) regolaManda(p, reg)
    if (!uguali(R.stato.muri?.[u.L]?.pezzi?.[p], q)) await mandaMuro(p, q, u.L)
    if (!uguali(R.stato.posti?.[u.L]?.[p], aria)) await mandaAria(p, aria, u.L)
  }
  try { win()?.__muri?.(u.L, null) } catch {}
  avviso('annullato', 2500)
}
$('#annulla').addEventListener('click', annulla)
// un gesto finito (rotella, frecce, cursore): si ricorda com'era e si manda al server
async function chiudiGesto(g, Lx = L()) {
  if (g?.reg) { ricorda([g.prima], Lx); regolaManda(g.nome, regDi(g.nome)) }
  if (!g?.esito) { S.Mloc = null; return }
  if (!g.reg) ricorda([g.prima], Lx)
  if (g.esito.q) await mandaMuro(g.nome, g.esito.q, Lx)
  else { posto(g.nome, g.esito.aria, true); mandaAria(g.nome, g.esito.aria, Lx) }
  S.Mloc = null
}

// ── le regolazioni (regola.js): quella che sto provando adesso, con un cursore in mano, vale prima che il server la
// rimandi. Al server al massimo sei volte al secondo mentre il cursore si muove, così segue anche il dal vivo ──
const regLoc = {}
let regFra = null, regUltimo = 0
export const regDi = (p) => (p in regLoc ? regLoc[p] : R.stato?.regola?.[p]) ?? null
export const giro180 = (g) => { g = ((g + 180) % 360 + 360) % 360 - 180; return g === -180 ? 180 : g }
export function regolaProva(p, v) {
  regLoc[p] = regPulisci(v)
  try { win()?.__regola?.(p, regLoc[p]) } catch {}
  clearTimeout(regFra)
  regFra = setTimeout(() => { regUltimo = Date.now(); if (p in regLoc) fai({ tipo: 'regola', pezzo: p, v: regLoc[p] }) }, Math.max(0, 160 - (Date.now() - regUltimo)))
  dici('regola', p)
}
// il valore definitivo: vale da subito qui, e va al server, che lo rimanda a tutte le pagine
export function regolaManda(p, v) {
  clearTimeout(regFra); regFra = null
  v = regPulisci(v)
  delete regLoc[p]
  if (R.stato) { R.stato.regola ??= {}; if (v) R.stato.regola[p] = v; else delete R.stato.regola[p] }
  try { win()?.__regola?.(p, v) } catch {}
  faiJ({ tipo: 'regola', pezzo: p, v }).then((r) => {
    if (r.ok) return
    // (un server acceso prima dell'aggiornamento non conosce «regola»: non la salva e non la manda in onda)
    if (R.stato?.regola) delete R.stato.regola[p]
    try { win()?.__regola?.(p, undefined) } catch {}
    dici('regola', p); rifai(true)
    avviso('<b>non salvato</b>: il server acceso è di prima dell’aggiornamento. riavvialo con <b>riavvia.cmd</b>, poi ricarica il livello web in camo', 9000)
  })
  dici('regola', p)
  setTimeout(() => rifai(true), 60)
}
export const regolaSubito = (p, v) => { ricorda([fotoDi(p)]); regolaManda(p, v) }
// dal server: le regolazioni di un pezzo sono cambiate (anche da un'altra regia aperta)
export function regolaArriva({ p, v }) {
  if (!R.stato) return
  R.stato.regola ??= {}
  if (v) R.stato.regola[p] = v; else delete R.stato.regola[p]
  if (!(p in regLoc)) { dici('regola', p); if (p === R.scelto) rifai(true) }
}

// ── la zona della puff: si disegna sul monitor (un rettangolo), oppure si clicca la puff per insegnarne il colore ──
const CHIEDE = { disegna: 'trascina un rettangolo dove appoggi la puff', insegna: 'clicca la puff' }
export function zonaModo(quale) {
  S.modo = S.modo === quale ? null : quale
  ant.classList.toggle('disegna', S.modo === 'disegna')
  ant.classList.toggle('insegna', S.modo === 'insegna')
  $('#chiede').hidden = !S.modo
  $('#chiede').textContent = CHIEDE[S.modo] ?? ''
  if (S.modo && S.fondo !== 'vivo') fondo('vivo')
}
const rett = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]
function zonaMostra(z = R.stato?.puff?.zona?.[L()]) {
  const d = $('#zona')
  if (!z || (R.scelto !== 'puff' && !S.disegnoDa)) { d.style.display = 'none'; return }
  Object.assign(d.style, { display: 'block', left: `${z[0] * S.scala}px`, top: `${z[1] * S.scala}px`, width: `${z[2] * S.scala}px`, height: `${z[3] * S.scala}px` })
}

// ── i gesti col mouse ──
mano.addEventListener('pointerenter', () => { S.dentro = true; rifai() })
mano.addEventListener('pointerleave', () => { S.dentro = false; if (!S.presa) { S.sopra = null; mano.className = 'mano'; aiuto(); sagome() } })
let ultimoPunto = null
mano.addEventListener('pointermove', (e) => {
  const pt = ultimoPunto = punto(e)
  if (S.disegnoDa) { zonaMostra(rett(S.disegnoDa, pt)); return }
  if (S.modo) return
  if (!S.presa) {
    const a = angoloSotto(pt), h = a ? a.f : sotto(pt)
    if (h?.nome !== S.sopra?.nome) { S.sopra = h; sagome() }
    mano.className = `mano${a ? (a.i % 2 ? ' angolo2' : ' angolo') : h ? ' sopra' : ''}`
    aiuto(a ? 'tira l’angolo: la grandezza cambia dal centro'
      : !h ? null
        : h.muro ? `<b>${pulito(nome(h.nome))}</b> è appeso a ${pulito(h.muro.nome || 'un muro')}: trascinalo e resta sul muro, con <kbd>alt</kbd> lo stacchi, <kbd>shift</kbd> e rotella lo giri`
          : h.nome === 'cornice' ? '<b>la cornice</b> gira attorno a tutto lo schermo, non si sposta'
            : h.nome === 'dedsec' ? '<b>il livello DedSec</b> sta a tutto schermo: i comandi sono nel suo foglio, a destra'
              : `<b>${pulito(nome(h.nome))}</b>: trascina, rotella per la grandezza, <kbd>shift</kbd> e rotella per girarlo, <kbd>alt</kbd> e trascina per appenderlo a un muro`)
    return
  }
  const P = S.presa
  P.mosso = P.mosso || lontano(pt, P.da) > 3 / S.scala
  if (!P.mosso) return
  if (P.tipo === 'angolo') tiraAngolo(pt); else trascina(pt, e.altKey)
  rifai(true)
})
mano.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !R.stato) return
  const pt = punto(e)
  if (S.modo === 'disegna') { S.disegnoDa = pt; try { mano.setPointerCapture(e.pointerId) } catch {} zonaMostra([...pt, 0, 0]); return }
  if (S.modo === 'insegna') {
    zonaModo('insegna')
    faiJ({ tipo: 'puffQui', x: pt[0], y: pt[1] }).then((r) => { if (!r.ok) dici('puff-no') })
    return
  }
  forme()
  const a = angoloSotto(pt), f = a ? a.f : sotto(pt)
  if (!f || f.nome === 'cornice' || f.nome === 'dedsec') { scegli(f?.nome ?? null); return }
  scegli(f.nome)
  S.Mloc = muriCopia()
  S.presa = { tipo: a ? 'angolo' : 'sposta', nome: f.nome, da: pt, off: [f.centro[0] - pt[0], f.centro[1] - pt[1]], f0: f, w: f.w, h: f.h, scala: f.scala, eraSulMuro: !!f.muro, aria: f.aria, prima: fotoDi(f.nome), mosso: false }
  try { mano.setPointerCapture(e.pointerId) } catch {}
  mano.classList.add('tiene')
})
// trascinare: chi è sul muro resta sul muro (anche passando su un altro), chi è in aria resta in aria; con Alt cambia
function trascina(pt, alt) {
  const P = S.presa, p = P.nome, c = [pt[0] + P.off[0], pt[1] + P.off[1]], M = S.Mloc
  const vuoleMuro = MAI_SUL_MURO.includes(p) ? false : P.eraSulMuro !== alt
  const q0 = M.pezzi[p]
  const m = vuoleMuro ? (muroSotto(M, c, q0?.muro) ?? (q0 && !alt ? M.pareti.find((x) => x.id === q0.muro) : null)) : null
  if (m) {
    const pi = pianoDi(M, m)
    let q
    if (q0) { const [u, v] = sulPiano(pi, c[0], c[1]); q = { ...q0, muro: m.id, u: Math.min(3.9, Math.max(-2.9, u)), v: Math.min(3.9, Math.max(-2.9, v)) } } // (da un muro all'altro tiene la grandezza vera)
    else q = appendi(M, m, c, P.scala, P.w, P.h) // (dall'aria: tiene la grandezza che aveva sullo schermo)
    if (q) { M.pezzi[p] = q; P.esito = { q }; P.scala = scalaIn(matrice(pi, q, P.w, P.h), P.w / 2, P.h / 2); spingi(p); return }
  }
  // in aria
  if (M.pezzi[p]) { delete M.pezzi[p]; spingi(p) }
  const s = Math.min(3, Math.max(0.2, P.aria && !P.eraSulMuro ? P.aria[2] : P.scala))
  P.scala = s
  const a = P.aria && !P.eraSulMuro && !alt ? [P.aria[0] + pt[0] - P.da[0], P.aria[1] + pt[1] - P.da[1], s] : [c[0] - P.w * s / 2, c[1] - P.h * s / 2, s]
  P.esito = { aria: a.map((x, i) => (i < 2 ? Math.round(x) : x)) }
  posto(p, a, false)
}
// tirare un angolo: la grandezza cambia di quanto ci si allontana dal centro
function tiraAngolo(pt) {
  const P = S.presa, f = P.f0, k = lontano(pt, f.centro) / Math.max(1, lontano(P.da, f.centro))
  if (f.muro) {
    const q = { ...S.Mloc.pezzi[P.nome], s: Math.min(50, Math.max(0.05, f.q.s * k)) }
    S.Mloc.pezzi[P.nome] = q; P.esito = { q }; spingi(P.nome)
  } else if (f.aria) {
    const s = Math.min(3, Math.max(0.2, f.aria[2] * k)), a = [Math.round(f.centro[0] - f.w * s / 2), Math.round(f.centro[1] - f.h * s / 2), +s.toFixed(3)]
    P.esito = { aria: a }
    posto(P.nome, a, false)
  }
}
async function lascia() {
  if (S.disegnoDa) {
    const [x, y, w, h] = rett(S.disegnoDa, ultimoPunto ?? S.disegnoDa)
    S.disegnoDa = null
    zonaModo('disegna')
    if (w >= 20 && h >= 20) fai({ tipo: 'puffZona', lente: L(), x, y, w, h }); else zonaMostra()
    return
  }
  const P = S.presa
  S.presa = null; mano.classList.remove('tiene')
  if (!P) return
  if (!P.mosso || !P.esito) { S.Mloc = null; rifai(); return }
  ricorda([P.prima])
  if (P.esito.q) await mandaMuro(P.nome, P.esito.q)
  else {
    posto(P.nome, P.esito.aria, true)
    if (P.eraSulMuro) await mandaMuro(P.nome, null)
    mandaAria(P.nome, P.esito.aria)
  }
  S.Mloc = null
  rifai(true)
}
mano.addEventListener('pointerup', lascia)
mano.addEventListener('pointercancel', lascia)

// la rotella: la grandezza; con Shift lo gira (sul muro, il giro sul muro; in aria, attorno al suo centro)
let rotFra = null, rot = null
mano.addEventListener('wheel', (e) => {
  if (S.presa || !R.stato) return
  const pt = punto(e), f = rot?.f ?? sotto(pt), d = e.deltaY || e.deltaX
  if (!f || !d || f.nome === 'cornice' || f.nome === 'dedsec') return
  e.preventDefault()
  if (!rot || rot.nome !== f.nome) rot = { nome: f.nome, f, prima: fotoDi(f.nome), Lx: L() }
  if (R.scelto !== f.nome) scegli(f.nome)
  if (f.muro) {
    S.Mloc ??= muriCopia()
    const q = S.Mloc.pezzi[f.nome]
    if (e.shiftKey) q.r = Math.max(-180, Math.min(180, (q.r || 0) + (d < 0 ? 2.5 : -2.5)))
    else q.s = Math.min(50, Math.max(0.05, q.s * (d < 0 ? 1.05 : 1 / 1.05)))
    rot.esito = { q: { ...q } }; spingi()
  } else if (e.shiftKey) {
    const v = { ...(regDi(f.nome) ?? {}) }
    v.r = giro180(Math.round((v.r || 0) + (d < 0 ? 2 : -2)))
    rot.reg = true
    regolaProva(f.nome, v)
  } else if (f.aria) {
    const s0 = rot.esito?.aria?.[2] ?? f.aria[2], s = Math.min(3, Math.max(0.2, s0 * (d < 0 ? 1.05 : 1 / 1.05)))
    const a = [Math.round(f.centro[0] - f.w * s / 2), Math.round(f.centro[1] - f.h * s / 2), +s.toFixed(3)]
    rot.esito = { aria: a }
    posto(f.nome, a, false)
  }
  rifai(true)
  clearTimeout(rotFra)
  rotFra = setTimeout(() => { const r = rot; rot = null; chiudiGesto(r, r?.Lx) }, 350)
}, { passive: false })
// doppio clic: al suo posto (un pezzo appeso resta appeso: si stacca dal suo foglio)
mano.addEventListener('dblclick', (e) => {
  const f = sotto(punto(e))
  if (!f || f.nome === 'cornice' || f.nome === 'dedsec') return
  if (f.muro) { aiuto(`<b>${pulito(nome(f.nome))}</b> è appeso a un muro: per staccarlo scegli «in aria» nel suo foglio, o trascinalo con <kbd>alt</kbd>`); return }
  ricorda([fotoDi(f.nome)]); mandaAria(f.nome, null)
})
// la tastiera: le frecce spostano il pezzo scelto, Esc lo lascia, Ctrl+Z annulla
let frecceFra = null, frecce = null
document.addEventListener('keydown', (e) => {
  if (e.target?.matches?.('input, select, textarea') || document.querySelector('dialog[open]')) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); annulla(); return }
  if (e.key === 'Escape') { scegli(null); return }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (!dir || !R.scelto || !R.stato) return
  const f = forma(R.scelto)
  if (!f || f.nome === 'cornice' || f.nome === 'dedsec') return
  e.preventDefault()
  const n = e.shiftKey ? 10 : 1
  if (!frecce || frecce.nome !== f.nome) frecce = { nome: f.nome, prima: fotoDi(f.nome), Lx: L() }
  if (f.muro) {
    S.Mloc ??= muriCopia()
    const q = S.Mloc.pezzi[f.nome], pi = pianoDi(S.Mloc, S.Mloc.pareti.find((x) => x.id === q.muro)), c = porta(pi.H, q.u, q.v)
    const [u, v] = sulPiano(pi, c[0] + dir[0] * n, c[1] + dir[1] * n)
    Object.assign(q, { u, v }); frecce.esito = { q: { ...q } }; spingi()
  } else if (f.aria) {
    const a0 = frecce.esito?.aria ?? f.aria, a = [a0[0] + dir[0] * n, a0[1] + dir[1] * n, a0[2]]
    frecce.esito = { aria: a }
    posto(f.nome, a, false)
  }
  rifai(true)
  clearTimeout(frecceFra)
  frecceFra = setTimeout(() => { const r = frecce; frecce = null; chiudiGesto(r, r?.Lx) }, 500)
})

// ── i cursori del foglio (grandezza e giro): mentre li muovi il monitor segue, quando li lasci va al server ──
// la grandezza sulla barra: in aria la scala (0,2 … 3), sul muro i millimetri di muro per pixel (0,05 … 50), a logaritmo
export const daBarra = (v, a, b) => a * (b / a) ** (v / 1000)
export const aBarra = (s, a, b) => Math.round(1000 * Math.log(s / a) / Math.log(b / a))
let barra = null
export const barraInMano = () => barra?.nome ?? null
export function barraMuovi(tipo, valore) {
  const p = R.scelto
  if (!p || !R.stato) return
  forme()
  const f = forma(p)
  if (!barra || barra.nome !== p) barra = { nome: p, prima: fotoDi(p), f0: f }
  const M = S.Mloc ??= muriCopia(), q = M.pezzi[p]
  if (q) {
    if (tipo === 'gr') q.s = +daBarra(valore, 0.05, 50).toFixed(3); else q.r = valore
    barra.esito = { q: { ...q } }; spingi()
  } else if (tipo === 'gira') {
    barra.reg = true
    regolaProva(p, { ...(regDi(p) ?? {}), r: valore })
  } else if (f?.aria && tipo === 'gr') {
    const g = barra.f0 ?? f, s = +daBarra(valore, 0.2, 3).toFixed(3)
    const a = [Math.round(g.centro[0] - g.w * s / 2), Math.round(g.centro[1] - g.h * s / 2), s]
    barra.esito = { aria: a }
    posto(p, a, false)
  }
  rifai(true)
}
export async function barraLascia() {
  const b = barra
  barra = null
  await chiudiGesto(b)
  dici('mosso')
}
// X e Y scritti a mano: l'angolo in alto a sinistra del pezzo, in pixel dello schermo da 1920 × 1080
export function mettiXY(p, a) { posto(p, a, true); mandaAria(p, a) }

// ── tutti al loro posto, per la lente in onda (in aria; quelli appesi restano appesi) ──
export function tuttiAPosto() {
  if (!R.stato) return
  const ps = Object.keys(R.stato.posti?.[L()] ?? {})
  if (!ps.length) return avviso('sono già tutti al loro posto', 3000)
  ricorda(ps.map((p) => fotoDi(p)))
  for (const p of ps) mandaAria(p, null)
}

// ── la grandezza giusta di ogni pezzo in onda (1 = un pixel del pezzo per pixel della webcam): nella webcam di Discord
// l'immagine si vede a un terzo, e così le scritte restano leggibili senza coprire mezza stanza. Si tocca solo chi è
// fuori misura di più di un quarto. Chi rimpicciolisce resta col centro dov'è; chi cresce cresce solo finché non esce
// dallo schermo e non finisce sopra un vicino (se serve si sposta un po' verso l'interno). Sul muro cambia la
// grandezza vera, in aria la scala ──
export const GIUSTA = { meteo: .82, redbull: .85, conto: .9, social: 1.05, spie: .8, tasti: .8, meme: .95, adv: .95, app: .8, adigeo: 1, esterna: .85, quadro: .72, cpu: .72, gpu: .72, ram: .72, ssd: .72, hdd: .72, temp: .72, wifi: .72, legna: 1, pipi: 1, bere: 1, mangiare: 1, sistemo: 1 }
const scatola = (a) => { const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
const sopraPosto = (A, B) => Math.max(0, Math.min(A[2], B[2]) - Math.max(A[0], B[0])) * Math.max(0, Math.min(A[3], B[3]) - Math.max(A[1], B[1]))
function grandezzaGiusta(f, altre) {
  const g = GIUSTA[f.nome]
  if (!g || f.segue || f.nome === 'puff' || f.nome === 'nome' || !(f.muro || f.aria)) return null
  const voluto = g / (f.scala || 1)
  if (voluto > 0.8 && voluto < 1.25) return null // (già giusto, più o meno)
  const B0 = scatola(f.angoli), cx = (B0[0] + B0[2]) / 2, cy = (B0[1] + B0[3]) / 2, M = 14
  const prova = (k) => {
    let B = [cx + (B0[0] - cx) * k, cy + (B0[1] - cy) * k, cx + (B0[2] - cx) * k, cy + (B0[3] - cy) * k]
    // dentro lo schermo: se esce da un lato si sposta verso l'interno (se è più grande dello schermo, non va)
    if (B[2] - B[0] > 1920 - 2 * M || B[3] - B[1] > 1080 - 2 * M) return null
    const dx = Math.max(0, M - B[0]) - Math.max(0, B[2] - (1920 - M)), dy = Math.max(0, M - B[1]) - Math.max(0, B[3] - (1080 - M))
    B = [B[0] + dx, B[1] + dy, B[2] + dx, B[3] + dy]
    // e non sopra i vicini più di quanto già non fosse
    for (const [n, A] of altre) if (n !== f.nome && sopraPosto(A, B) > sopraPosto(A, B0) + 400) return null
    return { k, dx, dy, B }
  }
  let r = voluto < 1 ? prova(voluto) ?? { k: voluto, dx: 0, dy: 0, B: null } : null
  if (!r) {
    let lo = 1, hi = voluto, meglio = null
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, x = prova(m); if (x) { meglio = x; lo = m } else hi = m }
    r = prova(voluto) ?? meglio
  }
  if (!r || Math.abs(r.k - 1) < 0.06) return null
  altre.set(f.nome, r.B ?? B0)
  if (f.muro) {
    const q = { ...f.q, s: +Math.min(50, Math.max(0.05, f.q.s * r.k)).toFixed(3) }
    if (r.dx || r.dy) { const [u, v] = sulPiano(f.pi, f.centro[0] + r.dx, f.centro[1] + r.dy); if ([u, v].every(Number.isFinite)) Object.assign(q, { u: +u.toFixed(4), v: +v.toFixed(4) }) }
    return { q }
  }
  const s = Math.min(3, Math.max(0.2, f.aria[2] * r.k))
  return { aria: [Math.round(f.centro[0] + r.dx - f.w * s / 2), Math.round(f.centro[1] + r.dy - f.h * s / 2), +s.toFixed(3)] }
}
export async function grandezzeGiuste(soloUno) {
  if (!R.stato) return
  forme()
  const altre = new Map(S.tutte.map((f) => [f.nome, scatola(f.angoli)]))
  // (prima chi rimpicciolisce: fa posto a chi cresce)
  const ordine = [...S.tutte].filter((f) => !soloUno || f.nome === soloUno).sort((a, b) => (GIUSTA[a.nome] ?? 1) / (a.scala || 1) - (GIUSTA[b.nome] ?? 1) / (b.scala || 1))
  const fatte = []
  for (const f of ordine) { const x = grandezzaGiusta(f, altre); if (x) fatte.push([f, x]) }
  if (!fatte.length) return avviso(soloUno ? `<b>${pulito(nome(soloUno))}</b> è già della grandezza giusta, o non c’è posto per farlo crescere` : 'sono già tutti della grandezza giusta', 4000)
  ricorda(fatte.map(([f]) => fotoDi(f.nome)))
  for (const [f, x] of fatte) { if (x.q) await mandaMuro(f.nome, x.q); else await mandaAria(f.nome, x.aria) }
  avviso(`grandezza giusta a <b>${fatte.map(([f]) => pulito(nome(f.nome))).join(', ')}</b>. con <b>annulla</b> tornano com’erano`, 6000)
}

// ── quello che arriva ──
let scenaInOnda = null
quando('stato', (s) => {
  // una scena in onda: il monitor passa il mouse a lei (la mappa si gira da lì) e la riga sotto dice come
  const inScena = SCENE.find((p) => s.attivi[p]) ?? null
  if (inScena !== scenaInOnda) { scenaInOnda = inScena; ant.classList.toggle('in-scena', !!inScena); aiutoScena = inScena ? SCENE_AIUTO[inScena] ?? null : null; aiuto() }
  $('#libera').hidden = !s.camLibera
  if (!S.disegnoDa) zonaMostra()
  // i muri che ho appena mandato sono arrivati: il monitor torna a seguire il server
  const A = S.attesaMuri
  if (A && Date.now() > A.dopo && uguali(s.muri?.[A.L]?.pezzi?.[A.p], A.q)) {
    S.attesaMuri = null
    setTimeout(() => { if (!S.presa) try { win()?.__muri?.(A.L, null) } catch {} }, 350)
  }
  rifai(true)
})
quando('scelto', () => { zonaMostra(); rifai(true) })
$('#libera').addEventListener('click', (e) => { if (e.target.closest('[data-cam]')) fai({ tipo: 'cam', libera: false }) })

fondo('vivo')
adatta()
aiuto()

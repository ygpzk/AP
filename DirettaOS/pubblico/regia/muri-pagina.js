// Diretta OS, la pagina dei muri (/muri.html), riscritta intorno al rilevamento della prospettiva.
// Un muro nuovo si disegna con un trascinamento: il rettangolo si appoggia alle righe dritte della stanza (muri-prospettiva.js).
// In alternativa si cliccano quattro angoli, col magnete su righe e angoli. La tela è un canvas: muri, griglia, fughe e
// orizzonte si ridisegnano solo quando serve, senza ricostruire l'SVG a ogni pixel di mouse.
// Tutto quello che cambi vale subito nella pagina dei pezzi che sta sotto (window.__muri, __posto: pezzi.js) e va al
// server quando lasci. Lo stile è quello della regia: /regia/regia.css, più /regia/muri.css per quello che è solo qui.
import { $, $$, PEZZI, LENTI, nome, pulito, virgola, copia, fa, faiJ, volantiniDi } from './nucleo.js'
import { C, F_LENTE, COLORI, MAI_SUL_MURO, fDi, gradi, daGradi, omografia, porta, ordina, convesso, dentro, piano, sulPiano, matrice, scalaIn, angoli, distanza, stimaF, propaga } from '/muri.js'
import { analizzaFoto, scorda, rettangolo, agganciaQuad, raddrizzaQuad, puntiVicini, agganciaPunto, prospettivaDaMuri, quadMigliore, quadDaProspettiva } from '/muri-prospettiva.js'

// (con i volantini in più, che nascono e se ne vanno dalla regia: subito dopo il primo)
const sulMuro = () => PEZZI.flatMap((p) => (p === 'volantino' ? [p, ...volantiniDi(stato)] : [p])).filter((p) => !MAI_SUL_MURO.includes(p))
const di = (t) => (t ? fa(t) : 'mai')
const INK = '#161616', CARTA = '#fffdf6', GIALLO = '#ffd400', ROSSO = '#b3121f', CIANO = '#05d9e8'

let stato = null, L = null, M = null, sel = null
let modo = null                 // null | 'drago' | 'mano'
let disegno = null              // i punti del muro a quattro angoli
let trascina = null             // { p0, p1, mosso, anteprima, alt }
let presa = null, sopra = null, mouse = null
let prima = null                // com'erano i muri all'inizio di un gesto (per «annulla»)
const storia = []
let mioFino = 0                 // finché il server non ha rimandato i muri che ho appena mandato, valgono i miei
let vista = 'foto', spenti = false
let aggancia = true, vediLinee = true, vediMuri = true

// la foto della stanza e la sua prospettiva
let foto = null, fotoSrc = '', analisi = null, chiaveAnalisi = ''
let caricando = false, scattando = false

// ── la tela ──
const tela = $('#tela'), pagina = $('#pagina'), canvas = $('#disegno'), mano = $('#mano')
const g = canvas.getContext('2d', { alpha: true })
let scalaX = 1, scalaY = 1, k = 1, dpr = 1, raf = 0
const chiediDisegno = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; rendi() }) }
function adatta() {
  const r = tela.getBoundingClientRect()
  if (!r.width || !r.height) return
  scalaX = r.width / 1920
  scalaY = r.height / 1080
  dpr = window.devicePixelRatio || 1
  canvas.width = Math.max(1, Math.round(r.width * dpr))
  canvas.height = Math.max(1, Math.round(r.height * dpr))
  k = 1 / Math.max(0.0001, Math.min(scalaX, scalaY))
  try { pagina.style.transform = `scale(${scalaX}, ${scalaY})` } catch {}
  chiediDisegno()
}
new ResizeObserver(adatta).observe(tela)
const win = () => pagina.contentWindow
const punto = (e) => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left) / scalaX, (e.clientY - r.top) / scalaY] }
const lontano = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const R = () => 13 * k // quanto vicino a un angolo (in pixel della tela) per prenderlo
const f = () => fDi(M, L)
const pianoDi = (m) => piano(m, f())
const colore = (m) => COLORI[Math.max(0, M.pareti.indexOf(m)) % COLORI.length]
// la prospettiva che si ricava dalle pareti già segnate (non dalla foto): si rifà solo quando cambia un muro o la focale
let modello = null, firmaModello = ''
function modelloMuri() {
  if (!M?.pareti?.length) return null
  let s = `${f()}|`
  for (const m of M.pareti) s += `${m.id}:${m.d}:${m.punti.flat().map((n) => n.toFixed(1)).join(',')};`
  if (s === firmaModello) return modello
  firmaModello = s
  modello = prospettivaDaMuri(M.pareti, f())
  return modello
}

// ── la pagina dei pezzi, sotto ──
function pagineSu() {
  const q = new URLSearchParams({ lente: L })
  q.set('sfondo', vista === 'vivo' ? 'vivo' : '')
  if (spenti) q.set('sempre', '')
  pagina.src = `/o/tutto?${q.toString().replace(/=(&|$)/g, '$1')}`
}
pagina.addEventListener('load', () => setTimeout(() => { spingi(); chiediDisegno() }, 60))
function spingi(tiene = null) { try { win()?.__muri?.(L, M, tiene) } catch {} }

// ── i pezzi: dove sono e cosa c'è sotto il mouse ──
const posto = (t) => { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([\d.]+)\)/.exec(t ?? ''); return m ? m.slice(1).map(Number) : null }
function pezzi() { try { return win()?.__pezzi?.() ?? {} } catch { return {} } }
function comeSta(p, v) {
  const q = M.pezzi[p], m = q && M.pareti.find((x) => x.id === q.muro), pi = m && pianoDi(m)
  if (pi) {
    const G = matrice(pi, q, v.w, v.h), c = porta(G, v.w / 2, v.h / 2)
    return { muro: m, pi, G, q, centro: [c[0], c[1]], scala: scalaIn(G, v.w / 2, v.h / 2), angoli: angoli(G, v.w, v.h) }
  }
  const a = posto(v.posto)
  if (!a) return null
  return { centro: [a[0] + v.w * a[2] / 2, a[1] + v.h * a[2] / 2], scala: a[2], aria: a, angoli: [[a[0], a[1]], [a[0] + v.w * a[2], a[1]], [a[0] + v.w * a[2], a[1] + v.h * a[2]], [a[0], a[1] + v.h * a[2]]] }
}
function pezzoSotto([x, y]) {
  let meglio = null
  for (const [p, v] of Object.entries(pezzi())) {
    if (!v.su || MAI_SUL_MURO.includes(p)) continue
    const c = comeSta(p, v)
    if (!c) continue
    const a = c.angoli, area = Math.abs((a[2][0] - a[0][0]) * (a[3][1] - a[1][1]) - (a[3][0] - a[1][0]) * (a[2][1] - a[0][1])) / 2
    const qui = c.muro ? dentro(a, x, y) : x >= v.box.left && x <= v.box.right && y >= v.box.top && y <= v.box.bottom
    if (qui && (!meglio || area < meglio.area)) meglio = { nome: p, w: v.w, h: v.h, area, ...c }
  }
  return meglio
}
function muroSotto([x, y], ora) {
  const qui = M.pareti.filter((m) => dentro(m.punti, x, y) && pianoDi(m))
  if (!qui.length) return null
  return qui.find((m) => m.id === ora) ?? qui.map((m) => { const pi = pianoDi(m), [u, v] = sulPiano(pi, x, y); return [m, distanza(pi, { u, v })] }).sort((a, b) => a[1] - b[1])[0][0]
}
const manigliaLato = (pi, kk) => porta(pi.H, ...[[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]][kk])

// cosa c'è sotto il mouse: un angolo, la maniglia di un lato, un pezzo, un muro
function colpisci(pt) {
  const ordine = [...M.pareti].sort((a, b) => (b.id === sel) - (a.id === sel))
  if (vediMuri) {
    for (const m of ordine) for (let i = 0; i < 4; i++) if (lontano(m.punti[i], pt) < R()) return { tipo: 'vertice', m, i }
    for (const m of ordine) { const pi = pianoDi(m); if (pi) for (let kk = 0; kk < 4; kk++) if (lontano(manigliaLato(pi, kk), pt) < R()) return { tipo: 'lato', m, k: kk } }
  }
  const pz = pezzoSotto(pt)
  if (pz) return { tipo: 'pezzo', ...pz }
  if (vediMuri) for (const m of ordine) if (dentro(m.punti, ...pt)) return { tipo: 'muro', m }
  return null
}
// l'angolo di un altro muro lì vicino: ci si attacca
function agganciaAngolo(pt, salta = []) {
  if (presa?.alt) return pt
  let meglio = null
  for (const m of M.pareti) m.punti.forEach((p, i) => { if (!salta.some(([mm, j]) => mm === m && j === i) && lontano(p, pt) < R() && (!meglio || lontano(p, pt) < lontano(meglio, pt))) meglio = p })
  return meglio ? [...meglio] : pt
}
// il magnete dei quattro angoli: prima gli angoli veri dei muri, poi gli incroci delle righe della stanza
function agganciaMagnete(pt) {
  const muro = agganciaAngolo(pt)
  if (muro !== pt) return muro
  if (!aggancia || !analisi) return pt
  return agganciaPunto(analisi, pt, Math.max(18, 22 * k))
}
// ── la prospettiva della stanza ──
async function caricaFoto() {
  if (!stato || !L) return null
  const src = `/rif/${L}.jpg?v=${stato.foto?.[L] ?? 0}`
  if (foto && fotoSrc === src && foto.complete) return foto
  return new Promise((ok) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => { foto = img; fotoSrc = src; ok(img) }
    img.onerror = () => { foto = null; fotoSrc = ''; ok(null) }
    img.src = src
  })
}
function mostraProspettiva() {
  if (!M) return
  const mod = modelloMuri(), n = analisi?.linee.length ?? 0, vf = analisi?.fughe.length ?? 0
  if (mod) {
    $('#prosp-stato').textContent = `${mod.orizzontali.length} direzioni · dalla stanza`
    $('#prosp-stato').dataset.tono = mod.verticale ? 'ok' : 'attesa'
    const parti = [`dalle pareti già segnate: <b>${mod.orizzontali.length}</b> ${mod.orizzontali.length === 1 ? 'direzione' : 'direzioni'}${mod.verticale ? ' e la verticale' : ' (manca la verticale)'}`]
    if (analisi) parti.push(`dalla foto: ${n} righe, ${vf} fughe`)
    if (analisi?.focale) parti.push(`obiettivo dalla stanza: <b>${Math.round(analisi.campo)}°</b>${analisi.affidabile ? '' : ' <b>(poco affidabile)</b>'}`)
    $('#prosp-dice').innerHTML = parti.join('. ') + '.'
    $('#usa-focale').disabled = !analisi?.focale
    aggiornaTasti()
    return
  }
  if (analisi) {
    const buona = n >= 12 && vf >= 1
    $('#prosp-stato').textContent = buona ? `${n} righe · ${vf} fughe` : (n ? `${n} righe · poche fughe` : 'poche righe')
    $('#prosp-stato').dataset.tono = buona ? 'ok' : 'no'
    const parti = []
    if (analisi.focale) parti.push(`obiettivo dalla stanza: <b>${Math.round(analisi.campo)}°</b> (${analisi.focale} px)${analisi.affidabile ? '' : ', contro il telefono: <b>poco affidabile</b>'}`)
    else parti.push('obiettivo: non si ricava da questa stanza')
    if (analisi.orizzonte) parti.push('orizzonte trovato')
    if (!buona) parti.push('<b>poche righe dritte</b>: il trascinamento resta libero, il magnete prende quello che c’è')
    $('#prosp-dice').innerHTML = parti.join('. ') + '.'
    $('#usa-focale').disabled = !analisi.focale
    $('#usa-focale').title = analisi.affidabile ? '' : 'la stima dalla stanza è lontana dall’obiettivo del telefono'
  } else if (!caricando) {
    $('#prosp-stato').textContent = 'da leggere'
    $('#prosp-stato').dataset.tono = 'no'
    $('#prosp-dice').textContent = 'la stanza si legge da sola: righe dritte, punti di fuga, orizzonte.'
    $('#usa-focale').disabled = true
  }
  aggiornaTasti()
}
async function caricaProspettiva(forza = false) {
  if (!stato || !L) return
  const chiave = `${L}:${stato.foto?.[L] ?? 0}`
  if (!forza && chiave === chiaveAnalisi && analisi) return
  chiaveAnalisi = chiave
  analisi = null
  caricando = true
  $('#prosp-stato').textContent = 'leggo…'
  $('#prosp-stato').dataset.tono = 'attesa'
  $('#prosp-dice').textContent = 'guardo le righe della stanza: ci vuole un attimo.'
  $('#usa-focale').disabled = true
  aggiornaTasti()
  const img = await caricaFoto()
  let a = null
  if (img) { try { a = await analizzaFoto(img, { chiave, focaleAttesa: F_LENTE[L] }) } catch (e) { a = null } }
  caricando = false
  if (chiave !== chiaveAnalisi) return // (nel frattempo è cambiata la lente o la foto)
  analisi = a
  if (!analisi) {
    $('#prosp-dice').innerHTML = 'la foto della stanza non c’è o non si legge: la prospettiva viene dalle pareti che segni.'
    mostraProspettiva(); chiediDisegno(); return
  }
  mostraProspettiva()
  chiediDisegno()
}

// ── il disegno sopra la tela ──
function traccia(pts) {
  g.beginPath()
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
  g.closePath()
}
function testo(t, x, y, px, riempimento = CARTA, contorno = INK) {
  g.font = `${Math.max(7, px) * k}px Anton, Impact, "Arial Narrow", sans-serif`
  g.textBaseline = 'alphabetic'
  g.lineJoin = 'round'
  g.lineWidth = Math.max(2, 4 * k)
  g.strokeStyle = contorno
  g.strokeText(t, x, y)
  g.fillStyle = riempimento
  g.fillText(t, x, y)
}
const tondo = (x, y, r, fill, stroke, lw = 1.6) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.lineWidth = lw * k; g.strokeStyle = stroke; g.stroke() }

function bordoVerso(vp) {
  const cx = 960, cy = 540, dx = vp.x - cx, dy = vp.y - cy
  if (!dx && !dy) return null
  const limiti = [[24, 24], [1920 - 24, 24], [1920 - 24, 1080 - 24], [24, 1080 - 24]]
  let t = Infinity
  for (const [bx, by] of limiti) {
    const tx = dx ? (bx - cx) / dx : Infinity, ty = dy ? (by - cy) / dy : Infinity
    const q = Math.min(tx, ty)
    if (q > 0) t = Math.min(t, q)
  }
  return Number.isFinite(t) ? [cx + dx * t, cy + dy * t] : null
}
function freccia(x, y, dx, dy, colore) {
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = 9 * k
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(x - ux * s - uy * s * 0.6, y - uy * s + ux * s * 0.6)
  g.lineTo(x - ux * s + uy * s * 0.6, y - uy * s - ux * s * 0.6)
  g.closePath()
  g.fillStyle = colore; g.fill()
}

function disegnaProspettiva() {
  if (!vediLinee) return
  g.save()
  g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip()
  if (analisi) {
  // le righe dritte: una passata sola
  g.beginPath()
  for (const l of analisi.linee) { g.moveTo(l.x1, l.y1); g.lineTo(l.x2, l.y2) }
  g.lineWidth = Math.max(0.5, 0.8 * k)
  g.strokeStyle = 'rgba(5, 217, 232, .24)'
  g.stroke()
  // le righe un po' più lunghe si vedono meglio
  g.beginPath()
  for (const l of analisi.linee) if (l.lun > 150) { g.moveTo(l.x1, l.y1); g.lineTo(l.x2, l.y2) }
  g.lineWidth = Math.max(0.8, 1.15 * k)
  g.strokeStyle = 'rgba(5, 217, 232, .40)'
  g.stroke()
  // l'orizzonte
  if (analisi.orizzonte) {
    const { x1, y1, x2, y2 } = analisi.orizzonte, dx = x2 - x1, dy = y2 - y1
    g.beginPath(); g.moveTo(x1 - dx * 40, y1 - dy * 40); g.lineTo(x2 + dx * 40, y2 + dy * 40)
    g.setLineDash([5 * k, 5 * k]); g.lineWidth = Math.max(0.8, 1.1 * k); g.strokeStyle = 'rgba(5, 217, 232, .55)'; g.stroke(); g.setLineDash([])
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    if (mx > 0 && mx < 1920 && my > 0 && my < 1080) testo('orizzonte', mx + 6 * k, my - 6 * k, 11, CIANO)
  }
  // i punti di fuga: dentro si vedono, fuori una freccia sul bordo
  for (const vp of analisi.fughe) {
    if (vp.x > -20 && vp.x < 1940 && vp.y > -20 && vp.y < 1100) {
      tondo(vp.x, vp.y, 5 * k, 'rgba(5,217,232,.15)', CIANO, 1.4)
      g.beginPath(); g.moveTo(vp.x - 9 * k, vp.y); g.lineTo(vp.x + 9 * k, vp.y); g.moveTo(vp.x, vp.y - 9 * k); g.lineTo(vp.x, vp.y + 9 * k)
      g.lineWidth = Math.max(0.7, 1.1 * k); g.strokeStyle = CIANO; g.stroke()
      testo(`fuga ${vp.verticale ? 'verticale' : 'orizzontale'}`, vp.x + 10 * k, vp.y - 8 * k, 11, CIANO)
    } else {
      const b = bordoVerso(vp)
      if (b) {
        freccia(b[0], b[1], vp.x - b[0], vp.y - b[1], 'rgba(5,217,232,.8)')
        testo('fuga', b[0] + 8 * k, b[1] + 4 * k, 11, CIANO)
      }
    }
  }
  }
  // la prospettiva delle pareti già segnate: le fughe che usa il trascinamento
  const mod = modelloMuri()
  if (mod) {
    if (mod.orizzonte) {
      const { x1, y1, x2, y2 } = mod.orizzonte, dx = x2 - x1, dy = y2 - y1
      g.beginPath(); g.moveTo(x1 - dx * 40, y1 - dy * 40); g.lineTo(x2 + dx * 40, y2 + dy * 40)
      g.setLineDash([2 * k, 6 * k]); g.lineWidth = Math.max(0.8, 1.3 * k); g.strokeStyle = 'rgba(255,212,0,.55)'; g.stroke(); g.setLineDash([])
    }
    const fuga = (vp, etichetta) => {
      if (!vp) return
      if (vp.x > -20 && vp.x < 1940 && vp.y > -20 && vp.y < 1100) {
        tondo(vp.x, vp.y, 6 * k, 'rgba(255,212,0,.16)', GIALLO, 1.6)
        g.beginPath(); g.moveTo(vp.x - 10 * k, vp.y); g.lineTo(vp.x + 10 * k, vp.y); g.moveTo(vp.x, vp.y - 10 * k); g.lineTo(vp.x, vp.y + 10 * k)
        g.lineWidth = Math.max(0.7, 1.2 * k); g.strokeStyle = GIALLO; g.stroke()
        testo(etichetta, vp.x + 11 * k, vp.y - 9 * k, 11, GIALLO)
      } else {
        const b = bordoVerso(vp)
        if (b) {
          freccia(b[0], b[1], vp.x - b[0], vp.y - b[1], 'rgba(255,212,0,.9)')
          testo(etichetta, b[0] + 8 * k, b[1] + 4 * k, 11, GIALLO)
        }
      }
    }
    mod.orizzontali.forEach((vp, i) => fuga(vp, `parete ${i + 1}`))
    fuga(mod.verticale, 'verticale')
  }
  // il magnete sotto il mouse, mentre si disegna
  if (analisi && modo && mouse) {
    const vicini = puntiVicini(analisi, mouse[0], mouse[1], Math.max(18, 26 * k), 10)
    for (const p of vicini) {
      const r = Math.max(2.4, 3.2 * k)
      g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fillStyle = p.d < 12 ? GIALLO : 'rgba(255,212,0,.55)'; g.fill()
    }
    if (vicini[0] && vicini[0].d < 14 * k) tondo(vicini[0].x, vicini[0].y, 8 * k, 'rgba(255,212,0,.12)', GIALLO, 2)
  }
  g.restore()
}

function disegnaGriglia(pi, coloreMuro, alpha = 0.42) {
  g.save()
  g.beginPath()
  g.moveTo(...porta(pi.H, 0, 0).slice(0, 2))
  g.lineTo(...porta(pi.H, 1, 0).slice(0, 2))
  g.lineTo(...porta(pi.H, 1, 1).slice(0, 2))
  g.lineTo(...porta(pi.H, 0, 1).slice(0, 2))
  g.closePath()
  g.clip()
  g.beginPath()
  for (let i = 1; i < 10; i++) { const a = porta(pi.H, i / 10, 0), b = porta(pi.H, i / 10, 1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]) }
  for (let j = 1; j < 8; j++) { const a = porta(pi.H, 0, j / 8), b = porta(pi.H, 1, j / 8); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]) }
  g.lineWidth = Math.max(0.45, 0.75 * k); g.strokeStyle = coloreMuro; g.globalAlpha = alpha; g.stroke()
  g.restore()
}

function disegnaMuri() {
  if (!M || !vediMuri) return
  const disegnando = modo !== null
  for (const m of M.pareti) {
    const pi = pianoDi(m), sc = m.id === sel, c = colore(m)
    const dim = disegnando && !sc
    g.save()
    g.globalAlpha = dim ? 0.28 : 1
    g.beginPath()
    m.punti.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))
    g.closePath()
    g.fillStyle = c; g.globalAlpha = (dim ? 0.28 : 1) * (sc ? 0.22 : 0.13); g.fill()
    g.globalAlpha = dim ? 0.28 : 1
    if (pi) disegnaGriglia(pi, c, sc ? 0.55 : 0.38)
    g.beginPath()
    m.punti.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))
    g.closePath()
    g.lineWidth = (sc ? 2.6 : 1.5) * k
    g.strokeStyle = pi ? c : ROSSO
    g.stroke()
    // gli angoli
    for (const p of m.punti) tondo(p[0], p[1], (sc ? 6 : 4.5) * k, sc ? c : CARTA, sc ? INK : c, sc ? 1.5 : 1.2)
    // le maniglie dei lati, sul muro scelto o se c'è un muro solo
    if (pi && (sc || M.pareti.length === 1)) for (let kk = 0; kk < 4; kk++) {
      const [x, y] = manigliaLato(pi, kk), lato = 5 * k
      g.fillStyle = INK; g.fillRect(x - lato / 2, y - lato / 2, lato, lato)
      g.lineWidth = 1.2 * k; g.strokeStyle = c; g.strokeRect(x - lato / 2, y - lato / 2, lato, lato)
    }
    // il cartello
    const t = pi ? `${m.nome || 'muro'}, a ${virgola(m.d)} m, ${virgola(pi.largo)} x ${virgola(pi.alto)} m` : `${m.nome || 'muro'}, gli angoli si incrociano`
    const [lx, ly] = pi ? porta(pi.H, 0.03, 0.04) : m.punti[0]
    testo(t.toLowerCase(), lx, ly + 17 * k, 14)
    g.restore()
  }
}

function disegnaPezzoInMano() {
  const pz = presa?.tipo === 'pezzo' ? presa.ora : sopra?.tipo === 'pezzo' ? sopra : null
  if (!pz?.angoli) return
  g.beginPath()
  pz.angoli.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))
  g.closePath()
  g.setLineDash([6 * k, 4 * k]); g.lineWidth = 1.8 * k; g.strokeStyle = GIALLO; g.stroke(); g.setLineDash([])
  const cima = pz.angoli.reduce((a, b) => (b[1] < a[1] ? b : a))
  const t = pz.muro ? [nome(pz.nome), `su ${pz.muro.nome || 'un muro'}`, `${Math.round(pz.w * pz.q.s / 10)} x ${Math.round(pz.h * pz.q.s / 10)} cm`, `a ${virgola(distanza(pz.pi, pz.q))} m`, pz.q.r ? `${virgola(pz.q.r, 0)}°` : ''].filter(Boolean).join(', ') : `${nome(pz.nome)}, in aria`
  testo(t.toLowerCase(), cima[0], cima[1] - 8 * k, 15, GIALLO)
}

function disegnaBozza() {
  if (trascina) {
    const T = trascina
    const raw = rettangolo(T.p0, T.p1)
    const a = T.anteprima
    if (!T.mosso) return
    // il rettangolo vero, tratteggiato
    g.beginPath(); raw.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath()
    g.fillStyle = 'rgba(179,18,31,.10)'; g.fill()
    g.setLineDash([6 * k, 4 * k]); g.lineWidth = 1.4 * k; g.strokeStyle = ROSSO; g.stroke(); g.setLineDash([])
    // le righe che hanno preso il lato
    if (a?.lati) for (const t of a.lati) {
      if (!t?.L) continue
      g.beginPath(); g.moveTo(t.L.x1, t.L.y1); g.lineTo(t.L.x2, t.L.y2)
      g.lineWidth = 2.2 * k; g.strokeStyle = 'rgba(255,212,0,.9)'; g.stroke()
    }
    const q = a?.punti ?? raw
    g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath()
    g.fillStyle = 'rgba(255,212,0,.15)'; g.fill()
    g.lineWidth = 2.4 * k; g.strokeStyle = GIALLO; g.stroke()
    for (const p of q) tondo(p[0], p[1], 5.5 * k, GIALLO, INK, 1.4)
    const cima = q.reduce((x, y) => (y[1] < x[1] ? y : x))
    const come = a?.prospettiva === 'stanza' ? `prospettiva dalla stanza · parete ${(a.indice ?? 0) + 1}/${a.direzioni || 1}`
      : a?.agganciati ? `${a.agganciati} lati agganciati` : 'libero'
    testo(`nuovo muro · ${come} · tab cambia parete`, cima[0] + 8 * k, cima[1] - 10 * k, 14, GIALLO)
    return
  }
  if (disegno) {
    const prossimo = mouse ? agganciaMagnete(mouse) : null
    const pts = [...disegno, ...(prossimo ? [prossimo] : [])]
    if (pts.length > 1) {
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath()
      g.fillStyle = 'rgba(255,212,0,.13)'; g.fill()
      g.lineWidth = 2 * k; g.strokeStyle = GIALLO; g.stroke()
    }
    for (const p of disegno) tondo(p[0], p[1], 5 * k, CARTA, GIALLO, 1.5)
    if (prossimo) tondo(prossimo[0], prossimo[1], 6 * k, GIALLO, INK, 1.5)
    // con quattro punti la griglia in prospettiva del muro che stai per fare
    if (pts.length === 4) {
      const ord = ordina(pts)
      if (convesso(ord)) {
        const pi = piano({ punti: ord, d: 3 }, f())
        if (pi) disegnaGriglia(pi, GIALLO, 0.5)
      }
    }
  }
}

function rendi() {
  if (!canvas.width || !canvas.height) return
  g.setTransform(dpr * scalaX, 0, 0, dpr * scalaY, 0, 0)
  g.clearRect(0, 0, 1920, 1080)
  if (!M) return
  disegnaProspettiva()
  disegnaMuri()
  disegnaPezzoInMano()
  disegnaBozza()
}

// ── mandare i muri al server ──
function inizio() { prima = JSON.stringify(M) }
function manda(forza = false) {
  const ora = JSON.stringify(M)
  if (prima !== null && prima !== ora) { storia.push({ L, M: prima }); if (storia.length > 80) storia.shift() }
  prima = null
  if (stato) M.foto = stato.foto?.[L] ?? 0
  mioFino = Date.now() + 2500
  faiJ({ tipo: 'muri', lente: L, dati: M }).then((r) => { if (!r.ok) dice('<b>il server non ha preso i muri</b>: è acceso?') })
  pannello(forza)
}
function annulla() {
  const u = storia.pop()
  if (!u) return dice('niente da annullare')
  const m = JSON.parse(u.M)
  faiJ({ tipo: 'muri', lente: u.L, dati: m })
  if (u.L === L) { M = m; mioFino = Date.now() + 2500; if (!M.pareti.some((x) => x.id === sel)) sel = null; spingi(); chiediDisegno(); pannello() }
  dice('annullato')
}
const dice = (h) => { $('#dice').innerHTML = h }
function riallinea() { propaga(M.pareti, f(), M.ancora ?? M.pareti[0]?.id) }

// ── i gesti sulla tela ──
function muoviSopra(pt) {
  if (!M) return
  sopra = colpisci(pt)
  mano.style.cursor = !sopra ? 'default' : sopra.tipo === 'pezzo' ? 'grab' : sopra.tipo === 'muro' ? 'move' : 'pointer'
  dice(!sopra ? '' : sopra.tipo === 'vertice' ? `un angolo di <b>${pulito(sopra.m.nome)}</b>: trascinalo`
    : sopra.tipo === 'lato' ? `un lato di <b>${pulito(sopra.m.nome)}</b>: trascinalo per allungare il muro`
      : sopra.tipo === 'muro' ? `<b>${pulito(sopra.m.nome)}</b>: trascinalo per spostarlo, con <kbd>shift</kbd> sposti tutti i muri`
        : sopra.muro ? `<b>${pulito(nome(sopra.nome))}</b> è sul muro: trascina, rotella per la grandezza, <kbd>shift</kbd> e rotella per girarlo, doppio clic per staccarlo`
          : `<b>${pulito(nome(sopra.nome))}</b> è in aria: trascinalo su un muro per appenderlo`)
}

mano.addEventListener('pointermove', (e) => {
  const pt = punto(e)
  mouse = pt
  if (!M) return
  if (trascina) {
    trascina.p1 = pt
    trascina.mosso = trascina.mosso || lontano(pt, trascina.p0) > 4
    if (trascina.mosso) trascina.anteprima = anteprimaMuro(trascina, e.altKey)
    chiediDisegno(); return
  }
  if (modo === 'mano' && disegno) { chiediDisegno(); return }
  if (!presa) { muoviSopra(pt); chiediDisegno(); return }
  presa.mosso = presa.mosso || lontano(pt, presa.da) > 2 / scalaX
  if (!presa.mosso) return
  const P = presa
  if (P.tipo === 'vertice') {
    const vero = agganciaAngolo(pt, P.legati)
    const vecchi = P.legati.map(([m, i]) => m.punti[i])
    for (const [m, i] of P.legati) m.punti[i] = [...vero]
    if (!P.legati.every(([m]) => convesso(m.punti))) P.legati.forEach(([m, i], n) => { m.punti[i] = vecchi[n] })
    riallinea()
  } else if (P.tipo === 'lato') {
    const [u, v] = sulPiano(P.pi0, ...pt), H = P.pi0.H, kk = P.k, q = P.punti0.map((p) => [...p, 1])
    const n = kk === 0 ? [porta(H, 0, Math.min(v, 0.95)), porta(H, 1, Math.min(v, 0.95)), q[2], q[3]]
      : kk === 1 ? [q[0], porta(H, Math.max(u, 0.05), 0), porta(H, Math.max(u, 0.05), 1), q[3]]
        : kk === 2 ? [q[0], q[1], porta(H, 1, Math.max(v, 0.05)), porta(H, 0, Math.max(v, 0.05))]
          : [porta(H, Math.min(u, 0.95), 0), q[1], q[2], porta(H, Math.min(u, 0.95), 1)]
    if (n.every((p) => p[2] > 0) && convesso(n.map((p) => [p[0], p[1]]))) {
      const m = P.m
      m.punti = n.map((p) => [p[0], p[1]])
      const c = porta(omografia(m.punti), 0.5, 0.5), [uc, vc] = sulPiano(P.pi0, c[0], c[1])
      m.d = Math.min(100, Math.max(0.1, distanza(P.pi0, { u: uc, v: vc })))
      const pi = pianoDi(m)
      if (pi) for (const [p, q0] of Object.entries(P.pezzi0)) { const im = porta(P.pi0.H, q0.u, q0.v), [uu, vv] = sulPiano(pi, im[0], im[1]); M.pezzi[p] = { ...q0, u: uu, v: vv } }
    }
  } else if (P.tipo === 'muro') {
    const dx = pt[0] - P.da[0], dy = pt[1] - P.da[1]
    P.muri.forEach((m, n) => { m.punti = P.punti0[n].map(([x, y]) => [x + dx, y + dy]) })
  } else if (P.tipo === 'pezzo') {
    trascinaPezzo(pt, e.altKey)
    chiediDisegno(); return
  }
  spingi(); chiediDisegno()
})

function trascinaPezzo(pt, aria) {
  const P = presa, p = P.nome, c = [pt[0] + P.off[0], pt[1] + P.off[1]]
  const m = !aria && muroSotto(c, M.pezzi[p]?.muro)
  if (m) {
    const pi = pianoDi(m), [u, v] = sulPiano(pi, c[0], c[1])
    let q = M.pezzi[p]
    if (q) q = { ...q, muro: m.id, u, v }
    else {
      q = { muro: m.id, u, v, s: 1, r: 0 }
      q.s = Math.min(50, Math.max(0.05, P.scala / (scalaIn(matrice(pi, q, P.w, P.h), P.w / 2, P.h / 2) || 1)))
    }
    M.pezzi[p] = q
    const G = matrice(pi, q, P.w, P.h)
    P.scala = scalaIn(G, P.w / 2, P.h / 2); P.aria = null
    P.ora = { nome: p, w: P.w, h: P.h, muro: m, pi, q, angoli: angoli(G, P.w, P.h) }
    spingi(p)
  } else {
    if (M.pezzi[p]) { delete M.pezzi[p]; spingi(p) }
    const s = Math.min(3, Math.max(0.2, P.scala))
    P.scala = s
    P.aria = [c[0] - P.w * s / 2, c[1] - P.h * s / 2, s]
    try { win().__posto(p, ...P.aria, false) } catch {}
    const [x, y] = P.aria
    P.ora = { nome: p, w: P.w, h: P.h, angoli: [[x, y], [x + P.w * s, y], [x + P.w * s, y + P.h * s], [x, y + P.h * s]] }
  }
}

mano.addEventListener('pointerdown', (e) => {
  if (!M || e.button !== 0) return
  const pt = punto(e)
  try { mano.setPointerCapture(e.pointerId) } catch {}
  if (modo === 'drago') {
    trascina = { p0: pt, p1: pt, mosso: false, anteprima: null, alt: e.altKey, direz: null }
    chiediDisegno(); return
  }
  if (modo === 'mano') {
    if (!disegno) disegno = []
    disegno.push(agganciaMagnete(pt))
    if (disegno.length === 4) creaMano()
    chiediDisegno(); return
  }
  const h = colpisci(pt)
  inizio()
  if (!h) { sel = null; presa = null; pannello(); chiediDisegno(); return }
  if (h.tipo === 'vertice') {
    sel = h.m.id
    const legati = e.altKey ? [[h.m, h.i]] : M.pareti.flatMap((m) => m.punti.map((p, i) => [m, i]).filter(([, i]) => lontano(m.punti[i], h.m.punti[h.i]) < 2))
    presa = { tipo: 'vertice', legati, da: pt, alt: e.altKey }
  } else if (h.tipo === 'lato') {
    sel = h.m.id
    const pezzi0 = Object.fromEntries(Object.entries(M.pezzi).filter(([, q]) => q.muro === h.m.id).map(([p, q]) => [p, { ...q }]))
    presa = { tipo: 'lato', m: h.m, k: h.k, pi0: pianoDi(h.m), punti0: h.m.punti.map((p) => [...p]), pezzi0, da: pt }
  } else if (h.tipo === 'muro') {
    sel = h.m.id
    const muri = e.shiftKey ? M.pareti : [h.m]
    presa = { tipo: 'muro', muri, punti0: muri.map((m) => m.punti.map((p) => [...p])), da: pt }
  } else if (h.tipo === 'pezzo') {
    if (h.muro) sel = h.muro.id
    presa = { tipo: 'pezzo', nome: h.nome, w: h.w, h: h.h, off: [h.centro[0] - pt[0], h.centro[1] - pt[1]], scala: h.scala, da: pt, eraSulMuro: !!h.muro, ora: h }
    mano.style.cursor = 'grabbing'
  }
  pannello(); chiediDisegno()
})
const lascia = () => {
  const P = presa
  presa = null
  if (!P) return
  if (P.tipo === 'pezzo') {
    mano.style.cursor = 'grab'
    if (!P.mosso) { spingi(); chiediDisegno(); return }
    if (P.aria) {
      try { win().__posto(P.nome, ...P.aria, true) } catch {}
      faiJ({ tipo: 'posto', pezzo: P.nome, lente: L, x: P.aria[0], y: P.aria[1], s: P.aria[2] })
    }
    spingi()
    if (M.pezzi[P.nome] || P.eraSulMuro) manda(); else prima = null
    chiediDisegno(); return
  }
  if (P.mosso) { riallinea(); spingi(); manda() } else prima = null
  chiediDisegno()
}
mano.addEventListener('pointerup', (e) => {
  if (trascina) {
    const T = trascina
    trascina = null
    if (T.mosso) {
      const q = T.anteprima?.punti ?? rettangolo(T.p0, T.p1)
      nuovoMuro(q)
    } else dice('trascina un rettangolo sul muro: le righe dritte lo agganciano.')
    chiediDisegno(); return
  }
  lascia()
})
mano.addEventListener('pointercancel', () => { trascina = null; lascia(); chiediDisegno() })
mano.addEventListener('pointerleave', () => { if (!presa && !trascina) { sopra = null; mouse = null; chiediDisegno() } })

// la rotella: grandezza e giro dei pezzi; con Shift o Ctrl sopra un muro, tutti i muri insieme
let rotFra = null, rotPezzoAria = null
mano.addEventListener('wheel', (e) => {
  if (!M || presa || modo) return
  const pt = punto(e), h = colpisci(pt), d = e.deltaY || e.deltaX
  if (!d) return
  if (h?.tipo === 'pezzo') {
    e.preventDefault()
    if (prima === null) inizio()
    if (h.muro) {
      const q = M.pezzi[h.nome]
      if (e.shiftKey) q.r = Math.max(-180, Math.min(180, (q.r || 0) + (d < 0 ? 2.5 : -2.5)))
      else q.s = Math.min(50, Math.max(0.05, q.s * (d < 0 ? 1.05 : 1 / 1.05)))
      spingi()
    } else {
      const s = h.aria[2], n = Math.min(3, Math.max(0.2, s * (d < 0 ? 1.05 : 1 / 1.05)))
      const nx = h.centro[0] - h.w * n / 2, ny = h.centro[1] - h.h * n / 2
      try { win().__posto(h.nome, nx, ny, n, false) } catch {}
      rotPezzoAria = [h.nome, nx, ny, n]
    }
  } else if (h && (e.shiftKey || e.ctrlKey) && M.pareti.length) {
    e.preventDefault()
    if (prima === null) inizio()
    const kk = e.shiftKey ? (d < 0 ? 1.015 : 1 / 1.015) : 1, a = e.ctrlKey ? (d < 0 ? 0.3 : -0.3) * Math.PI / 180 : 0
    const co = Math.cos(a) * kk, si = Math.sin(a) * kk
    for (const m of M.pareti) m.punti = m.punti.map(([x, y]) => [pt[0] + (x - pt[0]) * co - (y - pt[1]) * si, pt[1] + (x - pt[0]) * si + (y - pt[1]) * co])
    riallinea(); spingi()
  } else return
  sopra = colpisci(pt); chiediDisegno()
  clearTimeout(rotFra)
  rotFra = setTimeout(() => {
    if (rotPezzoAria) {
      const [p, x, y, s] = rotPezzoAria
      rotPezzoAria = null
      try { win().__posto(p, x, y, s, true) } catch {}
      faiJ({ tipo: 'posto', pezzo: p, lente: L, x, y, s })
      prima = null
      return
    }
    manda()
  }, 350)
}, { passive: false })

// doppio clic su un pezzo appeso: torna in aria, al suo posto
mano.addEventListener('dblclick', (e) => {
  if (modo) return
  const h = colpisci(punto(e))
  if (h?.tipo !== 'pezzo' || !h.muro) return
  inizio(); delete M.pezzi[h.nome]; spingi(); manda(); chiediDisegno()
})

function smettiDisegno() {
  modo = null; disegno = null; trascina = null
  $('#nuovo').setAttribute('aria-pressed', 'false')
  $('#nuovo-mano').setAttribute('aria-pressed', 'false')
  tela.classList.remove('nascondi')
  mano.style.cursor = 'default'
  chiediDisegno()
}
function iniziaDisegno(manoMode) {
  smettiDisegno()
  modo = manoMode ? 'mano' : 'drago'
  if (manoMode) disegno = []
  $('#nuovo').setAttribute('aria-pressed', String(!manoMode))
  $('#nuovo-mano').setAttribute('aria-pressed', String(manoMode))
  tela.classList.add('nascondi')
  mano.style.cursor = 'crosshair'
  dice(manoMode ? 'clicca i <b>quattro angoli</b> del muro. il magnete prende le righe e gli angoli degli altri muri. <kbd>esc</kbd> annulla' : 'trascina un <b>rettangolo</b> sul muro. le righe dritte lo agganciano; <kbd>alt</kbd> lo lascia libero. <kbd>esc</kbd> annulla')
  chiediDisegno()
}
document.addEventListener('keydown', (e) => {
  if (e.target?.matches?.('input, select, textarea')) return
  if (e.key === 'Escape') { if (modo) smettiDisegno(); else sel = null; chiediDisegno(); pannello() }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); togliMuro(sel) }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); annulla() }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r') { e.preventDefault(); raddrizzaScelto() }
  else if (e.key === 'Tab' && trascina) {
    const n = modelloMuri()?.orizzontali?.length ?? 0
    if (n > 1) {
      e.preventDefault()
      const T = trascina
      T.direz = ((T.anteprima?.indice ?? 0) + 1) % n
      T.anteprima = anteprimaMuro(T, false)
      dice(`parete <b>${T.direz + 1} di ${n}</b> · tab per l’altra`)
      chiediDisegno()
    }
  }
})

// ── i muri: nuovo, togli, copia ──
$('#nuovo').addEventListener('click', () => { if (modo === 'drago') smettiDisegno(); else iniziaDisegno(false) })
$('#nuovo-mano').addEventListener('click', () => { if (modo === 'mano') smettiDisegno(); else iniziaDisegno(true) })
$('#aggancia').addEventListener('change', (e) => { aggancia = e.target.checked; if (trascina?.mosso) trascina.anteprima = anteprimaMuro(trascina, false); chiediDisegno() })
$('#vedi-linee').addEventListener('change', (e) => { vediLinee = e.target.checked; chiediDisegno() })
$('#vedi-muri').addEventListener('change', (e) => { vediMuri = e.target.checked; tela.classList.toggle('via-muri', !vediMuri); chiediDisegno() })

function anteprimaMuro(T, alt) {
  const raw = rettangolo(T.p0, T.p1)
  if (!aggancia || alt) return { punti: raw, agganciati: 0, lati: [null, null, null, null], raw, prospettiva: null, indice: 0, direzioni: 0 }
  const mod = modelloMuri()
  const pre = mod ? (T.direz == null ? quadMigliore(raw, mod) : quadDaProspettiva(raw, mod, T.direz)) : { punti: raw, indice: 0 }
  const ag = analisi ? agganciaQuad(pre.punti, analisi, { minimoLati: 2 }) : null
  return {
    punti: ag && ag.agganciati >= 2 ? ag.punti : pre.punti,
    raw,
    agganciati: ag?.agganciati ?? 0,
    lati: ag?.lati ?? [null, null, null, null],
    prospettiva: mod ? 'stanza' : (analisi ? 'foto' : null),
    indice: pre.indice ?? 0,
    direzioni: mod?.orizzontali?.length ?? 0,
  }
}
function nuovoMuro(punti) {
  if (!M) return false
  const q = punti.map((p) => [p[0], p[1]])
  if (!convesso(ordina(q))) { dice('<b>il muro si incrocia</b>: riprova, cliccalo tutt’intorno'); return false }
  inizio()
  const ord = ordina(q)
  let n = M.pareti.length + 1
  while (M.pareti.some((m) => m.nome === `muro ${n}`)) n++
  const ds = M.pareti.map((m) => m.d).filter((d) => d > 0).sort((a, b) => a - b)
  const m = { id: Math.random().toString(36).slice(2, 9), nome: `muro ${n}`, punti: ord, d: ds.length ? ds[ds.length >> 1] : 3, corpo: true }
  M.pareti.push(m)
  if (!M.ancora) M.ancora = M.pareti[0].id
  riallinea()
  sel = m.id
  smettiDisegno()
  spingi(); manda(); chiediDisegno()
  dice(`<b>${pulito(m.nome)}</b> fatto: trascina gli angoli per sistemarlo, poi scrivi a quanti metri è`)
  return true
}
function creaMano() {
  if (!disegno || disegno.length < 4) return
  const ok = nuovoMuro(ordina(disegno))
  disegno = ok ? null : []
}
function togliMuro(id) {
  inizio()
  M.pareti = M.pareti.filter((m) => m.id !== id)
  for (const [p, q] of Object.entries(M.pezzi)) if (q.muro === id) delete M.pezzi[p]
  if (M.ancora === id) M.ancora = M.pareti[0]?.id ?? null
  if (sel === id) sel = null
  spingi(); manda(true); chiediDisegno()
}
function raddrizzaScelto() {
  const m = M?.pareti.find((x) => x.id === sel)
  if (!m) return dice('scegli un muro da raddrizzare')
  const mod = modelloMuri()
  if (!mod && !analisi?.fughe?.length) return dice('<b>la stanza non ha fughe</b>: non c’è una prospettiva da usare')
  const qm = mod ? quadMigliore(m.punti, mod) : null
  const r = qm && Number.isFinite(qm.scarto) ? { punti: qm.punti } : raddrizzaQuad(m.punti, analisi)
  if (!r) return dice('<b>non ci riesco</b>: le fughe di questo muro non sono abbastanza chiare, sistema gli angoli a mano')
  const pi0 = pianoDi(m)
  if (!pi0) return dice('<b>questo muro si incrocia</b>: sistema gli angoli prima di raddrizzarlo')
  inizio()
  const c0 = porta(pi0.H, 0.5, 0.5)
  const [u0, v0] = sulPiano(pi0, c0[0], c0[1]), dist0 = distanza(pi0, { u: u0, v: v0 })
  m.punti = r.punti
  m.d = Math.max(0.1, m.d)
  const piA = pianoDi(m), [ua, va] = sulPiano(piA, c0[0], c0[1]), distA = distanza(piA, { u: ua, v: va })
  if (distA > 0.001) m.d = Math.min(100, Math.max(0.1, m.d * dist0 / distA))
  const pi1 = pianoDi(m)
  if (pi1) for (const q of Object.values(M.pezzi)) {
    if (q.muro !== m.id) continue
    const im = porta(pi0.H, q.u, q.v), [u, v] = sulPiano(pi1, im[0], im[1])
    if (Number.isFinite(u) && Number.isFinite(v)) { q.u = u; q.v = v }
  }
  riallinea(); spingi(); manda(); chiediDisegno()
  dice(`<b>${pulito(m.nome)}</b> raddrizzato sulla prospettiva della stanza`)
}
// copia dall'altra lente
let copiaFra = null
const copiaTorna = () => { clearTimeout(copiaFra); copiaFra = null; $('#copia').textContent = 'copia dall’altra lente' }
$('#copia').addEventListener('click', () => {
  const altra = L === '05' ? '10' : '05', A = stato?.muri?.[altra]
  if (!A?.pareti?.length) return dice(`la ${LENTI[altra]} non ha muri da copiare`)
  if (M.pareti.length && !copiaFra) {
    $('#copia').textContent = 'sicuro?'
    copiaFra = setTimeout(copiaTorna, 3000)
    return dice(`i muri della ${LENTI[altra]} prendono il posto di quelli della ${LENTI[L]}: premi ancora per farlo`)
  }
  copiaTorna()
  inizio()
  const kk = f() / fDi(A, altra)
  M.pareti = copia(A.pareti).map((m) => ({ ...m, punti: m.punti.map(([x, y]) => [C[0] + (x - C[0]) * kk, C[1] + (y - C[1]) * kk]) }))
  M.ancora = A.ancora
  for (const [p, q] of Object.entries(M.pezzi)) if (!M.pareti.some((m) => m.id === q.muro)) delete M.pezzi[p]
  spingi(); manda(); chiediDisegno()
  dice('copiati: le due lenti non sono proprio allineate, sistema gli angoli')
})
$('#annulla').addEventListener('click', annulla)

// ── il foglio a sinistra ──
function aggiornaTasti() {
  const m = M?.pareti.find((x) => x.id === sel)
  $('#raddrizza').disabled = !m || (!modelloMuri()?.orizzontali?.length && !analisi?.fughe?.length)
}
function pannello(forza = false) {
  if (!M || !stato) return
  const attivo = document.activeElement
  if (!forza && attivo && /^(INPUT|SELECT|TEXTAREA)$/.test(attivo.tagName) && attivo.closest('#muri, #pezzi')) return
  $('#muri-lente').textContent = `della ${LENTI[L]}`
  for (const b of $$('#lenti button')) b.setAttribute('aria-pressed', String(b.dataset.lente === L))
  $('#muri').innerHTML = M.pareti.length ? M.pareti.map((m) => {
    const pi = pianoDi(m)
    return `<div class="muro-r${m.id === sel ? ' scelto' : ''}" data-id="${m.id}" style="--c:${colore(m)}"><i class="pallino"></i><input class="campo nome" type="text" maxlength="30" value="${pulito(m.nome)}" aria-label="Il nome del muro"><button class="tasto via">togli</button>
      <div class="misure"><label>a <input class="campo d" type="number" min="0.3" max="40" step="0.1" value="${m.d.toFixed(2)}"> m</label>${pi ? `<label>alto <input class="campo alto" type="number" min="0.1" max="40" step="0.05" value="${pi.alto.toFixed(2)}"> m</label><span>largo ${virgola(pi.largo, 2)} m</span>` : '<span class="rotto">gli angoli si incrociano</span>'}<label class="spunta"><input class="corpo" type="checkbox" ${m.corpo !== false ? 'checked' : ''}>dietro di me</label></div></div>`
  }).join('') : '<p class="nota">nessun muro per questa lente: premi <b>nuovo muro</b> e trascina un rettangolo, oppure <b>4 angoli</b></p>'
  const fv = f()
  $('#fov').value = gradi(fv).toFixed(1); $('#fov-n').textContent = `${Math.round(gradi(fv))}°`
  $('#luce').value = Math.round(M.luce * 100); $('#luce-n').textContent = `${Math.round(M.luce * 100)}%`
  $('#sfoca').value = Math.round(M.sfoca * 100); $('#sfoca-n').textContent = `${Math.round(M.sfoca * 100)}%`
  const opz = M.pareti.map((m) => `<option value="${m.id}">${pulito(m.nome)}</option>`).join(''), tutti = pezzi()
  $('#pezzi').innerHTML = sulMuro().map((p) => {
    const q = M.pezzi[p], v = tutti[p], su = !!stato.attivi[p]
    const misura = q && v ? `, ${Math.round(v.w * q.s / 10)} × ${Math.round(v.h * q.s / 10)} cm` : ''
    const corpo = q ? `<label class="spunta"><input class="corpo-p" type="checkbox" data-corpo="${p}" ${q.corpo !== false ? 'checked' : ''}>si toglie se passo davanti</label>` : ''
    return `<div class="pz-r${su ? ' su' : ''}"><div><b>${pulito(nome(p))}</b><small>${su ? 'in onda' : 'spento'}${misura}</small></div><select class="campo" data-pezzo="${p}" aria-label="Dove sta ${pulito(nome(p))}"><option value="">in aria</option>${opz}</select>${corpo}</div>`
  }).join('')
  for (const s of $$('#pezzi select')) s.value = M.pezzi[s.dataset.pezzo]?.muro ?? ''
  mostraProspettiva()
  fotoDice()
}
function fotoDice() {
  if (!stato) return
  const t = stato.foto?.[L], inOnda = stato.lente === L
  $('#foto-dice').innerHTML = `quella della ${LENTI[L]} è di <b>${di(t)}</b>${inOnda ? '' : `, ma in onda c’è la ${LENTI[stato.lente]}`}`
  if (!scattando) $('#scatta').disabled = !inOnda
  $('#scatta').title = inOnda ? '' : `si scatta la lente in onda: adesso è la ${LENTI[stato.lente]}`
  $('#foto-cambiata').hidden = !stato.fotoCambiata?.[L]
  const nuova = M?.pareti.length && t && M.foto && t > M.foto + 60000
  $('#foto-nuova').hidden = !nuova
  if (nuova) $('#foto-nuova').innerHTML = `la foto della stanza è più nuova dei muri (${di(t)}). se hai cambiato inquadratura riporta i muri sulle pareti: <kbd>shift</kbd> e trascina li sposta tutti insieme, <kbd>shift</kbd> e rotella li ingrandisce, <kbd>ctrl</kbd> e rotella li gira, poi gli angoli uno per uno. i pezzi appesi li seguono`
}
setInterval(fotoDice, 30000)

$('#muri').addEventListener('pointerdown', (e) => {
  const r = e.target.closest('.muro-r')
  if (r && e.target.closest('.via')) {
    e.preventDefault()
    const attivo = document.activeElement
    if (attivo && attivo !== document.body && typeof attivo.blur === 'function') attivo.blur()
    togliMuro(r.dataset.id)
  }
})
$('#muri').addEventListener('click', (e) => {
  const r = e.target.closest('.muro-r')
  if (!r) return
  if (e.target.closest('.via')) { if (r.isConnected) togliMuro(r.dataset.id) }
  else if (sel !== r.dataset.id) { sel = r.dataset.id; chiediDisegno(); for (const x of $$('.muro-r')) x.classList.toggle('scelto', x === r); pannello() }
})
$('#muri').addEventListener('change', (e) => {
  const r = e.target.closest('.muro-r'), m = r && M.pareti.find((x) => x.id === r.dataset.id)
  if (!m) return
  inizio()
  if (e.target.matches('.nome')) m.nome = e.target.value.trim().slice(0, 30) || m.nome
  else if (e.target.matches('input.corpo')) m.corpo = e.target.checked
  else if (e.target.matches('.d, .alto')) {
    const v = parseFloat(String(e.target.value).replace(',', '.'))
    if (!(v > 0)) return pannello()
    const pi = pianoDi(m)
    m.d = Math.min(100, Math.max(0.1, e.target.matches('.d') ? v : m.d * v / (pi?.alto || v)))
    M.ancora = m.id
    riallinea()
  }
  e.target.blur()
  spingi(); manda(); chiediDisegno()
})
$('#pezzi').addEventListener('change', (e) => {
  const cb = e.target.closest('input.corpo-p')
  if (cb) {
    const p = cb.dataset.corpo, q = M.pezzi[p]
    if (!q) return
    inizio(); q.corpo = cb.checked; manda()
    dice(q.corpo ? `<b>${pulito(nome(p))}</b> si toglie quando ci passi davanti` : `<b>${pulito(nome(p))}</b> resta sempre davanti`)
    return
  }
  const s = e.target.closest('select[data-pezzo]')
  if (!s) return
  const p = s.dataset.pezzo, id = s.value
  inizio()
  if (!id) delete M.pezzi[p]
  else {
    const m = M.pareti.find((x) => x.id === id), pi = m && pianoDi(m), v = pezzi()[p]
    if (!pi || !v) return pannello()
    const c = comeSta(p, v)
    const [u, vv] = c && dentro(m.punti, ...c.centro) ? sulPiano(pi, ...c.centro) : [0.5, 0.5]
    const q = { muro: id, u, v: vv, s: 1, r: M.pezzi[p]?.r ?? 0, corpo: M.pezzi[p]?.corpo !== false }
    q.s = M.pezzi[p]?.s ?? Math.min(50, Math.max(0.05, (c?.scala ?? 1) / (scalaIn(matrice(pi, q, v.w, v.h), v.w / 2, v.h / 2) || 1)))
    M.pezzi[p] = q
  }
  s.blur()
  spingi(); manda(); chiediDisegno()
})

// l'obiettivo e il realismo: si vede mentre muovi, si manda quando lasci
const numeri = () => { $('#fov-n').textContent = `${Math.round(gradi(f()))}°`; $('#luce-n').textContent = `${Math.round(M.luce * 100)}%`; $('#sfoca-n').textContent = `${Math.round(M.sfoca * 100)}%` }
const cursore = (id, metti) => {
  $(id).addEventListener('input', (e) => { if (!M) return; if (prima === null) inizio(); metti(+e.target.value); riallinea(); spingi(); chiediDisegno(); numeri(); mostraProspettiva() })
  $(id).addEventListener('change', () => M && manda())
}
cursore('#fov', (v) => { M.f = Math.round(daGradi(v)) })
cursore('#luce', (v) => { M.luce = v / 100 })
cursore('#sfoca', (v) => { M.sfoca = v / 100 })
$('#stima').addEventListener('click', () => {
  const s = stimaF(M.pareti)
  if (!s) { $('#stima-dice').innerHTML = '<b>non ci riesco</b>: serve un muro visto di sbieco, coi lati in alto e in basso che convergono e anche quelli in verticale, col telefono un po’ inclinato'; return }
  inizio(); M.f = Math.round(s.f); riallinea(); spingi(); manda(); chiediDisegno()
  $('#stima-dice').innerHTML = `dai muri: <b>${Math.round(gradi(s.f))}°</b> di campo visivo (${s.n === 1 ? 'un muro' : `${s.n} muri`}). il telefono dice ${Math.round(gradi(F_LENTE[L]))}°`
})
$('#fov-via').addEventListener('click', () => { inizio(); M.f = null; riallinea(); spingi(); manda(); chiediDisegno(); $('#stima-dice').textContent = `quello del telefono: ${Math.round(gradi(F_LENTE[L]))}°` })
$('#usa-focale').addEventListener('click', () => {
  if (!analisi?.focale) return
  inizio(); M.f = analisi.focale; riallinea(); spingi(); manda(); chiediDisegno()
  dice(`obiettivo dalla stanza: <b>${Math.round(analisi.campo)}°</b>`)
})
$('#raddrizza').addEventListener('click', raddrizzaScelto)
$('#prosp-rilancia').addEventListener('click', () => { if (chiaveAnalisi) scorda(chiaveAnalisi); chiaveAnalisi = ''; caricaProspettiva(true) })

// la foto della stanza: quella nuova prende il posto della vecchia
$('#scatta').addEventListener('click', async () => {
  const b = $('#scatta')
  b.disabled = true; scattando = true
  $('#foto-dice').textContent = 'scatto, i pezzi spariscono un attimo'
  let r = null
  try { r = await (await fetch('/api/foto', { method: 'POST' })).json() } catch {}
  scattando = false; b.disabled = false
  if (r?.ok) { foto = null; fotoSrc = ''; chiaveAnalisi = ''; fotoDice(); caricaProspettiva(true) }
  else $('#foto-dice').innerHTML = `non è riuscita: <b>${pulito(r?.dice ?? 'il server non risponde')}</b>`
})

// ── le scelte in alto ──
$('#lenti').addEventListener('click', (e) => { const b = e.target.closest('[data-lente]'); if (b && stato && b.dataset.lente !== L) scegliLente(b.dataset.lente) })
function scegliLente(l) {
  L = l; M = copia(stato.muri?.[L] ?? { pareti: [], pezzi: {}, luce: 0.6, sfoca: 0.25 }); sel = null; disegno = null; trascina = null; modo = null; prima = null
  foto = null; fotoSrc = ''; analisi = null; chiaveAnalisi = ''
  if (vista === 'vivo' && stato.lente !== L) scegliVista('foto', false)
  pagineSu(); pannello(); adatta(); caricaProspettiva()
}
$('#vista').addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (b) scegliVista(b.dataset.vista, true) })
function scegliVista(v, ricarica) {
  if (v === 'vivo' && stato && stato.lente !== L) { dice(`dal vivo c’è la lente in onda, la ${LENTI[stato.lente]}: per vederla scegli i suoi muri`); return }
  vista = v
  for (const b of $$('#vista button')) b.setAttribute('aria-pressed', String(b.dataset.vista === v))
  if (ricarica) pagineSu()
}
$('#spenti').addEventListener('change', (e) => { spenti = e.target.checked; pagineSu() })

// il foglietto delle istruzioni resta aperto o chiuso come l'hai lasciato
for (const d of $$('details[data-sez]')) {
  const kk = `regia-sez-${d.dataset.sez}`
  try { const v = localStorage.getItem(kk); if (v != null) d.open = v === '1' } catch {}
  d.addEventListener('toggle', () => { try { localStorage.setItem(kk, d.open ? '1' : '0') } catch {} })
}

// ── il filo col server (solo con la scheda in vista: il browser tiene al massimo sei collegamenti per sito) ──
let filo = null
const timbro = (su) => { $('#filo').dataset.tono = su ? 'ok' : 'no'; $('#filo').textContent = su ? 'server acceso' : 'server staccato' }
function collega() {
  if (filo || document.hidden) return
  filo = new EventSource('/api/flusso')
  filo.addEventListener('stato', (e) => {
    stato = JSON.parse(e.data)
    if (!L) { L = stato.lente; M = copia(stato.muri?.[L]); pagineSu(); adatta(); caricaProspettiva() }
    else if (!presa && prima === null && Date.now() > mioFino) { M = copia(stato.muri?.[L]); if (!M.pareti.some((m) => m.id === sel)) sel = null; spingi() }
    pannello(); chiediDisegno(); caricaProspettiva()
  })
  filo.onopen = () => timbro(true)
  filo.onerror = () => timbro(false)
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) return collega(); filo?.close(); filo = null })
collega()
adatta()
Promise.all(['16px Anton', '16px "Special Elite"'].map((f) => document.fonts.load(f))).then(() => chiediDisegno()).catch(() => {})
// (gancio per le prove automatiche della pagina: non serve al lavoro normale)
window.__muriProva = {
  get M() { return M }, get analisi() { return analisi }, get modo() { return modo },
  nuovoMuro, raddrizzaScelto, caricaProspettiva, iniziaDisegno, smettiDisegno, aggancia,
  agganciaQuad, rettangolo, puntiVicini, raddrizzaQuad,
}

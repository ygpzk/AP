// Diretta OS: la copertura dei muri «dietro di me». Non si guarda più il colore dell'anello attorno a un
// pezzo: si segmenta la persona con PP-HumanSeg Mobile (persone.cs, 192 × 192, Apache 2.0) e si nasconde
// il pezzo quando la sagoma gli passa davanti. Il modello gira su GPU (DirectX) in circa 10 ms, o su CPU
// in circa 130 ms; una foto alla volta, la più nuova vince.
//
// Perché è meglio del confronto di colore:
//   · vede la persona intera, non solo il bordo del riquadro: una mano o il busto al centro di un pezzo
//     grande non scappano più;
//   · i pezzi in sovrimpressione (la tv, un meme, la vista esterna) vengono riempiti prima di segmentare:
//     le persone disegnate dentro un pezzo non contano (foto di inizio se c'è, altrimenti colore del bordo);
//   · la faccia (quella che segue già Giugnoh) dice chi sei tu: il modello non si attacca a un poster;
//   · la sagoma viene chiusa con un inviluppo convesso e con la capsula testa-busto, così un pezzo coperto
//     a metà resta coperto anche nel buco centrale;
//   · la velocità della sagoma la porta avanti di 0,25 s: la webcam arriva un attimo dopo il movimento.
//
// La foto di inizio serve solo a riempire i pezzi e a scartare le persone ferme sullo sfondo (un poster,
// una foto sul muro): se manca, la segmentazione funziona lo stesso. Il pezzo sparisce per intero (classe
// .coperto), come prima: non si buca il livello con la maschera.

import path from 'node:path'
import fs from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'
import { W, H } from './lettore.mjs'

const S = 1920 / W // dalla tela 1920 × 1080 alla foto 640 × 360
const S192 = 1920 / 192 // dalla tela 1920 × 1080 alla maschera 192 × 192
const MW = 192, MH = 192, MN = MW * MH // la maschera di PP-HumanSeg
const RECORD = 4 + MN // numero del fotogramma + maschera
const SOGLIA = 140 // (0…255: persona sopra il 55%)
const AREA_MIN = 70 // (sotto questa misura è rumore del modello, non una persona)
const OGNI = 85 // al massimo una foto ogni 85 ms (la GPU ne fa una in 10 ms)
const ATTESA = 1500 // se il modello non risponde, si riprova con la foto dopo
const TENERE = 620 // per quanto una sagoma persa vale ancora (ms)
const SU = 140, GIU = 760 // isteresi: si nasconde dopo due letture, torna dopo un attimo pulito

// ── geometria: inviluppo convesso e rettangoli ──
function inviluppo(punti) {
  if (punti.length < 3) return null
  punti.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const basso = []
  for (const p of punti) {
    while (basso.length >= 2 && cross(basso[basso.length - 2], basso[basso.length - 1], p) <= 0) basso.pop()
    basso.push(p)
  }
  const alto = []
  for (let i = punti.length - 1; i >= 0; i--) {
    const p = punti[i]
    while (alto.length >= 2 && cross(alto[alto.length - 2], alto[alto.length - 1], p) <= 0) alto.pop()
    alto.push(p)
  }
  basso.pop(); alto.pop()
  const g = basso.concat(alto)
  return g.length >= 3 ? g : null
}
function dentroPoligono(p, poly) {
  let segno = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    if (Math.abs(c) < 1e-6) continue
    const s = c > 0 ? 1 : -1
    if (!segno) segno = s
    else if (s !== segno) return false
  }
  return true
}
const traTaglia = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b)
  return (o1 > 0) !== (o2 > 0) && (o3 > 0) !== (o4 > 0)
}
// il rettangolo [x0, y0, x1, y1] tocca il poligono convesso?
function tocca(poly, r) {
  if (!poly || !poly.length) return false
  const [x0, y0, x1, y1] = r
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity
  for (const p of poly) { if (p[0] < minx) minx = p[0]; if (p[0] > maxx) maxx = p[0]; if (p[1] < miny) miny = p[1]; if (p[1] > maxy) maxy = p[1] }
  if (maxx < x0 || minx > x1 || maxy < y0 || miny > y1) return false
  for (const p of poly) if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) return true
  if (dentroPoligono([x0, y0], poly) || dentroPoligono([x1, y0], poly) || dentroPoligono([x0, y1], poly) || dentroPoligono([x1, y1], poly)) return true
  const spigoli = [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    for (const [c, d] of spigoli) if (traTaglia(a, b, c, d)) return true
  }
  return false
}

// ── la capsula testa-busto: quando la faccia si vede ma il corpo è dietro un pezzo ──
// La faccia arriva in 640 × 360. La testa è un ovale appena più grande, il busto un trapezio dal mento
// in giù. Serve solo a chiudere la sagoma dove il modello non può vedere (il pezzo è disegnato sopra).
function capsula(f) {
  const fx = f.x * MW / W, fy = f.y * MH / H, fw = f.w * MW / W, fh = f.h * MH / H
  if (!(fw > 3) || !(fh > 3)) return []
  const cx = fx + fw / 2, cy = fy + fh / 2
  const rx = fw * 0.62, ry = fh * 0.82, hx = cx, hy = cy + fh * 0.04
  const punti = []
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2
    punti.push([hx + Math.cos(a) * rx, hy + Math.sin(a) * ry])
  }
  const top = fy + fh * 1.04, bot = Math.min(MH - 1, fy + fh * 4.5)
  if (bot > top) {
    const sopra = fw * 0.68, sotto = fw * 0.56
    punti.push([cx - sopra, top], [cx + sopra, top], [cx + sotto, bot], [cx - sotto, bot])
  }
  return punti
}

// ── il modello: un .exe C# compilato una volta con csc, come i volti ──
function compilaAiutante(cs, exe, log) {
  try {
    const vecchio = fs.existsSync(exe) ? fs.statSync(exe).mtimeMs : 0
    if (!vecchio || fs.statSync(cs).mtimeMs > vecchio) {
      const CSC = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe'
      const FW = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319'
      fs.mkdirSync(path.dirname(exe), { recursive: true })
      const r = spawnSync(CSC, ['/nologo', '/target:exe', '/platform:x64', '/optimize+', `/out:${exe}`,
        `/reference:${FW}\\System.Runtime.dll`, `/reference:${FW}\\System.Runtime.WindowsRuntime.dll`, `/reference:${FW}\\System.Runtime.InteropServices.WindowsRuntime.dll`,
        '/reference:C:\\Windows\\System32\\WinMetadata\\Windows.AI.winmd', '/reference:C:\\Windows\\System32\\WinMetadata\\Windows.Foundation.winmd', cs], { stdio: 'ignore', windowsHide: true })
      if (r.status === 0 && fs.existsSync(exe)) log('copertura: aiutante delle persone compilato')
      else log(`copertura: aiutante non compilato (csc ${r.status})`)
    }
    return fs.existsSync(exe) ? exe : null
  } catch (e) {
    log('copertura: aiutante non compilato (', e.message, ')')
    return null
  }
}

export function creaCopertura({ qui, log, riferimento, riquadri = () => [], serve = () => false }) {
  const modello = path.join(qui, 'modelli', 'persone', 'pphumanseg-192.onnx')
  const cs = path.join(qui, 'persone.cs')
  const exe = path.join(qui, 'cache', 'persone.exe')
  let processo = null, pronto = false, dove = null, rotto = false, ultimoTentativo = 0, avvio = 0
  let buf = Buffer.alloc(0), inVolo = false, seq = 1, inviata = 0, lavoro = null, scadenza = null, ultimoUso = 0, ultimoInvio = 0
  let ultimaAnalisi = 0, ultimaSagoma = null, traccia = null
  let ultimi = { componenti: 0, area: 0, ms: 0, device: null }
  const stato = new Map() // pezzo → { on, suDa, giuDa }
  const coperti = []

  function fermaProcesso() {
    clearTimeout(scadenza); scadenza = null
    try { processo?.kill() } catch {}
    processo = null; pronto = false; dove = null; buf = Buffer.alloc(0); inVolo = false; lavoro = null
  }
  function avvia() {
    if (processo || rotto || Date.now() - ultimoTentativo < 15000) return
    ultimoTentativo = Date.now()
    if (!fs.existsSync(modello)) {
      rotto = true
      log('copertura: manca modelli/persone/pphumanseg-192.onnx, i pezzi restano davanti')
      return
    }
    const aiutante = compilaAiutante(cs, exe, log)
    if (!aiutante) { rotto = true; return }
    try {
      processo = spawn(aiutante, [modello], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true })
      log('copertura: modello delle persone avviato')
    } catch (e) { log('copertura:', e.message); rotto = true; return }
    avvio = Date.now(); buf = Buffer.alloc(0); inVolo = false
    processo.stdout.on('data', (pezzo) => {
      buf = buf.length ? Buffer.concat([buf, pezzo]) : pezzo
      if (!pronto) {
        const a = buf.indexOf(0x0a)
        if (a < 0) { if (buf.length > 300) buf = Buffer.alloc(0); return }
        const riga = buf.subarray(0, a).toString('utf8').replace(/\r$/, '').trim()
        buf = buf.subarray(a + 1)
        if (riga.startsWith('PRONTO')) {
          pronto = true; dove = riga.split(/\s+/)[1] || '?'; ultimi.device = dove
          log(`copertura: il modello delle persone è pronto (${dove})`)
        } else if (riga.startsWith('NO')) {
          rotto = true; log('copertura: niente persone,', riga.slice(2).trim()); fermaProcesso(); return
        }
      }
      while (buf.length >= RECORD) {
        const numero = buf.readUInt32LE(0)
        const maschera = buf.subarray(4, RECORD)
        buf = buf.subarray(RECORD)
        const l = lavoro
        lavoro = null; inVolo = false; clearTimeout(scadenza); scadenza = null
        if (l && numero === l.seq) analizza(l, maschera)
      }
      if (buf.length > RECORD * 8) buf = Buffer.alloc(0)
    })
    processo.stdin.on('error', () => {})
    processo.on('error', () => {})
    processo.on('close', () => {
      const era = pronto
      processo = null; pronto = false; inVolo = false; lavoro = null; buf = Buffer.alloc(0)
      clearTimeout(scadenza); scadenza = null
      if (era) log('copertura: il modello delle persone si è chiuso')
    })
    // se non risponde all'avvio, non si tiene un processo appeso per sempre
    setTimeout(() => {
      if (processo && !pronto && Date.now() - avvio > 20000) { rotto = true; log('copertura: il modello non risponde'); fermaProcesso() }
    }, 21000)
  }

  // riempie i pezzi prima di segmentare: dentro un meme o una tv non c'è una persona vera. Se c'è la foto di
  // inizio (stanza vuota) si usa quella; se no, il colore medio del bordo del riquadro: piatta, non sembra una persona.
  function coloreBordo(frame, x0, y0, x1, y1) {
    const b = 4
    let r = 0, g = 0, b2 = 0, n = 0
    const guarda = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return
      const i = (y * W + x) * 3
      r += frame[i]; g += frame[i + 1]; b2 += frame[i + 2]; n++
    }
    for (let x = Math.max(0, x0 - b); x < Math.min(W, x1 + b); x += 3) {
      for (let y = Math.max(0, y0 - b); y < Math.min(H, y0); y++) guarda(x, y)
      for (let y = Math.max(0, y1); y < Math.min(H, y1 + b); y++) guarda(x, y)
    }
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y += 3) {
      for (let x = Math.max(0, x0 - b); x < Math.min(W, x0); x++) guarda(x, y)
      for (let x = Math.max(0, x1); x < Math.min(W, x1 + b); x++) guarda(x, y)
    }
    return n ? [r / n, g / n, b2 / n] : [128, 128, 128]
  }
  function pulisci(frame, boxes, rif) {
    const usaRif = !!(rif?.rgb && rif.w === W && rif.h === H && rif.rgb.length === W * H * 3)
    for (const q of boxes) {
      const x0 = Math.max(0, Math.min(W, Math.floor(q[0] / S)))
      const y0 = Math.max(0, Math.min(H, Math.floor(q[1] / S)))
      const x1 = Math.max(0, Math.min(W, Math.ceil((q[0] + q[2]) / S)))
      const y1 = Math.max(0, Math.min(H, Math.ceil((q[1] + q[3]) / S)))
      if (x1 <= x0 || y1 <= y0) continue
      if (usaRif) {
        for (let y = y0; y < y1; y++) {
          const a = (y * W + x0) * 3, b = (y * W + x1) * 3
          rif.rgb.copy(frame, a, a, b)
        }
      } else {
        const [r, g, b] = coloreBordo(frame, x0, y0, x1, y1)
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const i = (y * W + x) * 3
          frame[i] = r; frame[i + 1] = g; frame[i + 2] = b
        }
      }
    }
    return frame
  }

  // una regione (640 × 360) è cambiata rispetto alla foto di inizio? Serve alla faccia: un poster non deve contare.
  function diversoRegione(frame, rif, x, y, w, h) {
    if (!rif?.rgb || rif.rgb.length !== W * H * 3) return true
    let n = 0, somma = 0, forti = 0
    const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y))
    const x1 = Math.min(W, Math.ceil(x + w)), y1 = Math.min(H, Math.ceil(y + h))
    for (let yy = y0; yy < y1; yy += 4) for (let xx = x0; xx < x1; xx += 4) {
      const i = (yy * W + xx) * 3
      const d = Math.abs(frame[i] - rif.rgb[i]) + Math.abs(frame[i + 1] - rif.rgb[i + 1]) + Math.abs(frame[i + 2] - rif.rgb[i + 2])
      somma += d; n++; if (d > 48) forti++
    }
    return n > 0 && (somma / n > 16 || forti / n > 0.2)
  }

  // la maschera del modello: componenti, sagoma, inviluppo, poi i pezzi coperti
  function analizza(l, maschera) {
    const t0 = performance.now()
    const ora = Date.now()
    ultimaAnalisi = ora
    const rif = l.rif
    const comps = []
    const visto = new Uint8Array(MN)
    const pila = new Int32Array(MN)
    for (let i = 0; i < MN; i++) {
      if (visto[i] || maschera[i] < SOGLIA) continue
      let cima = 0; pila[cima++] = i; visto[i] = 1
      let area = 0, x0 = MW, y0 = MH, x1 = 0, y1 = 0, sx = 0, sy = 0
      let somma = 0, forti = 0, campioni = 0
      const bordo = []
      while (cima) {
        const p = pila[--cima], x = p % MW, y = (p / MW) | 0
        area++; sx += x; sy += y
        if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y
        if (x === 0 || y === 0 || x === MW - 1 || y === MH - 1 || maschera[p - 1] < SOGLIA || maschera[p + 1] < SOGLIA || maschera[p - MW] < SOGLIA || maschera[p + MW] < SOGLIA) bordo.push([x, y])
        if ((area & 7) === 0 && rif?.rgb && rif.rgb.length === W * H * 3) {
          const fx = Math.min(W - 1, (x * W / MW) | 0), fy = Math.min(H - 1, (y * H / MH) | 0)
          const j = (fy * W + fx) * 3
          const d = Math.abs(l.frame[j] - rif.rgb[j]) + Math.abs(l.frame[j + 1] - rif.rgb[j + 1]) + Math.abs(l.frame[j + 2] - rif.rgb[j + 2])
          somma += d; campioni++; if (d > 48) forti++
        }
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue
          const xx = x + dx, yy = y + dy
          if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue
          const q = yy * MW + xx
          if (!visto[q] && maschera[q] >= SOGLIA) { visto[q] = 1; pila[cima++] = q }
        }
      }
      if (area >= AREA_MIN) comps.push({ area, x0, y0, x1, y1, cx: sx / area, cy: sy / area, bordo, diverso: !rif?.rgb || (campioni > 0 && (somma / campioni > 16 || forti / campioni > 0.2)) })
    }
    // la faccia dice chi sei tu: vale solo fuori dai pezzi (dentro un meme è disegnata) e solo se è cambiata
    // rispetto alla foto di inizio (un poster con una faccia non deve nascondere niente).
    const f = l.faccia
    const faccia = f && f.w >= 10 && f.w < 400 && f.h >= 10 ? { x: f.x * MW / W, y: f.y * MH / H, w: f.w * MW / W, h: f.h * MH / H } : null
    const facciaVera = !!(faccia && diversoRegione(l.frame, rif, f.x, f.y, f.w, f.h))
    const buoni = comps.filter((c) => c.diverso)
    const punti = []
    let bx0 = MW, by0 = MH, bx1 = 0, by1 = 0
    for (const c of buoni) {
      for (const p of c.bordo) punti.push(p)
      if (c.x0 < bx0) bx0 = c.x0; if (c.y0 < by0) by0 = c.y0; if (c.x1 > bx1) bx1 = c.x1; if (c.y1 > by1) by1 = c.y1
    }
    if (facciaVera) for (const p of capsula(faccia)) punti.push(p)
    let poly = inviluppo(punti)
    if (!poly && buoni.length) {
      // (nessun bordo utile: il rettangolo della persona basta)
      poly = [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]]
    }
    // la velocità: la sagoma va portata avanti di un quarto di secondo, la webcam è un attimo indietro
    if (buoni.length) {
      const ncx = (bx0 + bx1) / 2, ncy = (by0 + by1) / 2
      if (traccia && ora > traccia.t && ora - traccia.t < 600) {
        const dt = (ora - traccia.t) / 1000
        traccia.vx = traccia.vx * 0.55 + (ncx - traccia.cx) / dt * 0.45
        traccia.vy = traccia.vy * 0.55 + (ncy - traccia.cy) / dt * 0.45
      } else traccia = { cx: ncx, cy: ncy, vx: 0, vy: 0, t: ora }
      traccia.cx = ncx; traccia.cy = ncy; traccia.t = ora
      const k = 0.25
      const dx = Math.max(-14, Math.min(14, (traccia.vx || 0) * k))
      const dy = Math.max(-14, Math.min(14, (traccia.vy || 0) * k))
      if (dx || dy) poly = poly.map(([x, y]) => [x + dx, y + dy])
      ultimaSagoma = { poly, t: ora }
    } else if (ultimaSagoma && ora - ultimaSagoma.t < TENERE) {
      poly = ultimaSagoma.poly.map(([x, y]) => [x + (traccia?.vx || 0) * 0.1, y + (traccia?.vy || 0) * 0.1])
      traccia = null
    } else {
      poly = null; traccia = null
    }
    if (facciaVera && !buoni.length) {
      // (faccia vista, corpo nascosto dal pezzo: la capsula basta)
      poly = inviluppo(capsula(faccia))
      if (poly) ultimaSagoma = { poly, t: ora }
    }
    // un solo rettangolo per pezzo (se più pagine lo disegnano, vale l'unione)
    const box = new Map()
    for (const q of l.boxes) {
      if (!Array.isArray(q) || q.length < 5 || !serve(q[4])) continue
      const x0 = Math.max(0, q[0] / S192), y0 = Math.max(0, q[1] / S192)
      const x1 = Math.min(MW, (q[0] + q[2]) / S192), y1 = Math.min(MH, (q[1] + q[3]) / S192)
      if (x1 <= x0 || y1 <= y0) continue
      const b = box.get(q[4])
      if (!b) box.set(q[4], [x0, y0, x1, y1])
      else { b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0); b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], y1) }
    }
    const adesso = Date.now()
    for (const [p, b] of box) {
      const copre = !!poly && tocca(poly, [b[0] - 1.5, b[1] - 1.5, b[2] + 1.5, b[3] + 1.5])
      const s = stato.get(p) ?? { on: false, suDa: 0, giuDa: 0 }
      if (copre) {
        s.giuDa = 0
        if (!s.suDa) s.suDa = adesso
        if (!s.on && adesso - s.suDa >= SU) s.on = true
      } else {
        s.suDa = 0
        if (!s.giuDa) s.giuDa = adesso
        if (s.on && adesso - s.giuDa >= GIU) s.on = false
      }
      stato.set(p, s)
    }
    for (const [p, s] of stato) if (!box.has(p)) {
      s.suDa = 0
      if (!s.giuDa) s.giuDa = adesso
      if (s.on && adesso - s.giuDa >= 600) { s.on = false; s.giuDa = 0 }
    }
    ultimi = { componenti: comps.length, area: buoni.reduce((n, c) => n + c.area, 0), ms: Math.round(performance.now() - t0), device: dove, persone: buoni.length }
  }

  // una foto al massimo ogni OGNI ms; se il modello è occupato, la nuova si butta (non si accoda)
  function guarda(frame, faccia = null) {
    if (!serve()) {
      for (const s of stato.values()) s.on = false
      if (processo && Date.now() - ultimoUso > 15000) fermaProcesso()
      return
    }
    ultimoUso = Date.now()
    if (!processo) { avvia(); return }
    if (!pronto || inVolo || Date.now() - ultimoInvio < OGNI) return
    const rr = (riquadri() || []).filter((q) => Array.isArray(q) && q.length >= 5)
    const r0 = riferimento()
    const rif = r0?.chiave && r0?.rgb ? r0 : null
    const frame2 = Buffer.from(frame) // (il lettore riusa il suo buffer: il processo deve avere il suo)
    pulisci(frame2, rr, rif)
    const testa = Buffer.allocUnsafe(4)
    testa.writeUInt32LE(seq, 0)
    lavoro = { seq, frame: frame2, boxes: rr, rif, faccia }
    inviata = seq; seq = (seq + 1) >>> 0
    inVolo = true; ultimoInvio = Date.now(); ultimaAnalisi = ultimoInvio
    try { processo.stdin.write(testa); processo.stdin.write(frame2) } catch { inVolo = false; lavoro = null; return }
    clearTimeout(scadenza)
    scadenza = setTimeout(() => { inVolo = false; lavoro = null; scadenza = null }, ATTESA)
  }

  function elenco() {
    if (Date.now() - ultimaAnalisi > 1600) for (const s of stato.values()) s.on = false
    coperti.length = 0
    for (const [p, s] of stato) if (s.on) coperti.push(p)
    return coperti
  }

  process.on('exit', () => { try { processo?.kill() } catch {} })

  return {
    guarda,
    coperti: elenco,
    spegni: () => { for (const s of stato.values()) s.on = false; for (const p of stato.keys()) stato.delete(p); ultimaSagoma = null; traccia = null; if (processo && Date.now() - ultimoUso > 15000) fermaProcesso() },
    conti: () => ({ pronto, dove, inVolo, ...ultimi }),
    chiudi: () => { fermaProcesso(); stato.clear(); ultimaSagoma = null; traccia = null },
  }
}

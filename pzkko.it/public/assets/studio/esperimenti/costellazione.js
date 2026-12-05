// 06 Costellazione. I progetti del sito come stelle su una carta del cielo: due progetti si tengono per mano quando
// condividono una tecnologia. I gruppi piccoli diventano costellazioni col nome della tecnologia che li tiene
// insieme, JavaScript è così grande che diventa una nebbia di luce, chi non condivide niente è un pianeta. Si
// trascinano, si esplorano con le frecce e si aprono con un clic o con Invio. Canvas 2D, senza librerie; la fisica si
// assesta prima di disegnare e poi si muove solo quando qualcuno tira una stella.
//
// Rifatta il 3.12.2026 nello stile del muro. La carta resta una stampa blu di Prussia con la foto vera della Via
// Lattea sotto, ma l'inchiostro è quello del muro (la carta, il rosso, il giallo dell'evidenziatore) e le scritte
// sono i tre caratteri del muro, disegnate solo quando i caratteri sono arrivati. Sulla carta restano solo dati: i
// nomi dei progetti, i nomi delle tecnologie e il titolo nel cartiglio. Niente nomi latini, niente coordinate e
// scala inventate, niente timbro dell'osservatorio, niente astronoma: sotto la carta c'è la scheda della stella
// guardata per ultima (o quella di tutta la carta) e accanto la chiocciola del regime standard, che fa quello che
// pzkko sta facendo davvero (comuni.js, sceneDi).
import { PROJECTS } from '../../config.js'
import { esc, semi, caso } from '../utils.js'
import { mescola, luminanza, rgbDi } from '../colori.js'
import { mascotte, sceneDi, CARTELLA } from '../comuni.js'

const T = {
  it: {
    etichetta: 'Carta del cielo dei progetti: ogni stella è un progetto, ogni filo una tecnologia in comune. Frecce per spostarti tra le stelle, Invio per aprire.',
    fili: (n, m) => `${n} progetti, ${m} fili`,
    nFili: (n) => (n === 1 ? '1 filo' : `${n} fili`),
    cartiglio: 'carta del cielo',
    solo: 'nessuna tecnologia in comune',
    sr: (n, k, c, f) => `${n}, ${k}. ${c}. ${f}. Invio per aprire.`,
    progetti: (n) => `${n} progetti`,
    filo: 'fili',
    costellazioni: 'costellazioni',
    senzaFili: 'senza fili',
    tipo: 'tipo',
    tecnologie: 'tecnologie',
    apri: 'apri il progetto',
  },
  en: {
    etichetta: 'Star chart of the projects: every star is a project, every thread a shared technology. Arrows move between stars, Enter opens one.',
    fili: (n, m) => `${n} projects, ${m} threads`,
    nFili: (n) => (n === 1 ? '1 thread' : `${n} threads`),
    cartiglio: 'star chart',
    solo: 'no shared technology',
    sr: (n, k, c, f) => `${n}, ${k}. ${c}. ${f}. Press Enter to open.`,
    progetti: (n) => `${n} projects`,
    filo: 'threads',
    costellazioni: 'constellations',
    senzaFili: 'no threads',
    tipo: 'kind',
    tecnologie: 'technologies',
    apri: 'open the project',
  },
}
const t = (lang, k, ...a) => {
  const v = (T[lang] || T.en)[k] ?? T.en[k]
  return typeof v === 'function' ? v(...a) : v
}
const KIND = { it: { game: 'gioco', tool: 'programma', site: 'sito' }, en: { game: 'game', tool: 'tool', site: 'site' } }
const kind = (lang, k) => (KIND[lang] || KIND.en)[k] || k

const GRAV = 2.5, MOLLA = 2.6 // la fisica: quanto tira il centro, quanto tirano i fili
const NEBULOSA = 9 // un gruppo più grande di così non è una costellazione: è una nebbia di luce

// gli inchiostri: il blu di Prussia è la lastra della stampa; sopra, la carta, il rosso e il giallo del muro
const INK = { fondo1: '#16264a', fondo2: '#0a1228', notte: '#080e20', carta: '#f2eee3', foglietto: '#fffdf6', rosso: '#b3121f', giallo: '#ffd400', ink: '#161616' }
// i caratteri del muro: Anton per i titoli e i nomi delle costellazioni, Special Elite per le stelle e i cartellini
const F = { fa: 'Anton, Impact, "Arial Narrow", sans-serif', mac: '"Special Elite", "Courier New", monospace' }
// i colori veri delle stelle di sfondo, per classe spettrale (O-B azzurre, A bianche, G gialle, K arancio, M rosse),
// con quanto sono frequenti in un cielo a occhio nudo: è il cielo della foto, non un inchiostro
const SPETTRO = [['#9db4ff', 0.07], ['#c4d3ff', 0.15], ['#f4f6ff', 0.3], ['#fff2e0', 0.22], ['#ffdcae', 0.16], ['#ffc07a', 0.1]]
const tinta = (u) => { let s = 0; for (const [col, p] of SPETTRO) { s += p; if (u < s) return col } return '#ffb46a' }
const BORDO = 14.5 // la cornice graduata
// una scala pentatonica (la minore) su due ottave e mezza: le stelle alte suonano acute
const NOTE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27].map((s) => 220 * 2 ** (s / 12))
const rgba = (hex, a) => { const [r, g, b] = rgbDi(hex); return `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${a})` }
const limita = (n, a, b) => Math.max(a, Math.min(b, n))

export default {
  id: 'costellazione',
  titolo: { it: 'Costellazione', en: 'Constellation' },
  testo: {
    it: 'Tutti i progetti in una mappa: le stelle vicine condividono una tecnologia, i fili lo dicono. Si trascina, si guarda e si apre.',
    en: 'All projects on one map: nearby stars share a technology, the threads say which. Drag them, look around and open one.',
  },
  tecnologie: ['Canvas 2D', 'Force layout', 'Pointer Events'],
  monta(el, api) {
    const lang = api.lang
    let scene = sceneDi(api.adesso())
    el.innerHTML = `<div class="lab-cost">
      <div class="lab-cost__carta">
        <canvas class="lab-cost__tela" tabindex="0" role="application" aria-label="${esc(t(lang, 'etichetta'))}"></canvas>
        <span class="lab-cost__meteora" aria-hidden="true"></span>
      </div>
      <div class="lab-cost__piede">
        <div class="lab-cost__foglio">
          <i class="lab-cost__nastro" aria-hidden="true"></i>
          <article class="lab-cost__scheda" data-scheda></article>
        </div>
        <span class="lab-cost__chiocciola">${mascotte(scene[0], lang, { classe: 'lab-cost__lumaca' })}</span>
      </div>
      <span class="sr" aria-live="polite"></span>
    </div>`
    const canvas = el.querySelector('canvas')
    const carta = el.querySelector('.lab-cost__carta')
    const voce = el.querySelector('.lab-cost .sr')
    const scheda = el.querySelector('[data-scheda]')
    const lumaca = el.querySelector('.lab-cost__lumaca')
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    const ridotto = !!api.reduced?.()

    // ── i dati: stelle, fili, costellazioni ──
    const vivido = (hex) => {
      const l = luminanza(hex)
      return l < 0.2 ? mescola(hex, '#ffffff', 0.6) : l < 0.4 ? mescola(hex, '#ffffff', 0.32) : hex
    }
    const nodi = PROJECTS.map((p) => {
      const colore = p.art?.[0] || '#9d00ff'
      return { key: p.key, titolo: p.title, kind: p.kind, tag: (p.tags || []).map(([x]) => x), colore, vista: vivido(colore), featured: !!p.featured,
        x: 0, y: 0, luce: 0, grado: 0, cost: [], via: false, posto: 0 }
    })
    const perKey = new Map(nodi.map((n) => [n.key, n]))
    const per = new Map()
    for (const p of PROJECTS) for (const [tag] of p.tags || []) {
      if (!per.has(tag)) per.set(tag, [])
      if (!per.get(tag).includes(p.key)) per.get(tag).push(p.key)
    }
    const archi = []
    for (const [tag, lista] of per) {
      if (lista.length < 2) continue
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
        const a = perKey.get(lista[i]), b = perKey.get(lista[j])
        if (!a || !b) continue
        const già = archi.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))
        const w = 1 / (lista.length - 1)
        if (già) { già.peso += w; già.tag.push(tag) } else archi.push({ a, b, peso: w, tag: [tag] })
      }
    }
    for (const e of archi) { e.a.grado++; e.b.grado++ }
    // i gruppi: le tecnologie con gli stessi progetti stanno insieme (HTML e CSS, C# e Windows) e il gruppo prende il
    // nome di tutte e due
    const gruppiMap = new Map()
    for (const [tag, lista] of per) {
      if (lista.length < 2) continue
      const chiave = [...lista].sort().join('|')
      if (!gruppiMap.has(chiave)) gruppiMap.set(chiave, { membri: lista.map((k) => perKey.get(k)).filter(Boolean), tag: [] })
      gruppiMap.get(chiave).tag.push(tag)
    }
    let gruppi = [...gruppiMap.values()]
    const dentro = (a, b) => a.membri.length < b.membri.length && a.membri.every((n) => b.membri.includes(n))
    gruppi = gruppi.filter((g) => !gruppi.some((h) => h !== g && h.membri.length <= 4 && dentro(g, h)))
    for (const g of gruppi) {
      g.nebula = g.membri.length > NEBULOSA
      g.nome = g.tag.join(', ')
      for (const n of g.membri) { if (g.nebula) n.via = true; else n.cost.push(g) }
    }
    for (const n of nodi) {
      n.cost.sort((a, b) => a.membri.length - b.membri.length)
      n.pianeta = n.grado === 0
      n.r = n.pianeta ? 4.6 : 2.4 + Math.sqrt(n.grado) * 0.75 + (n.featured ? 1.4 : 0)
    }
    const costellazioni = gruppi.filter((g) => !g.nebula)
    const via = gruppi.find((g) => g.nebula)
    // i fili delle costellazioni: l'albero più corto che tocca tutte le stelle del gruppo, come nelle carte vere
    const albero = (membri) => {
      const fuori = membri.slice(1), dentroA = [membri[0]], lati = []
      while (fuori.length) {
        let m = null
        for (const a of dentroA) for (const b of fuori) {
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (!m || d < m.d) m = { a, b, d }
        }
        lati.push(m); dentroA.push(m.b); fuori.splice(fuori.indexOf(m.b), 1)
      }
      return lati
    }

    // ── la fisica: un force layout alla Fruchterman–Reingold, che si raffredda ──
    let W = 480, H = 400, dpr = 1
    const ostacoli = () => {
      const sm = W < 380
      return {
        cart: { x: 18, y: 18, w: sm ? 126 : 166, h: sm ? 32 : 38 },
        rosa: { x: W - (sm ? 40 : 52), y: H - (sm ? 40 : 52), r: sm ? 22 : 30 },
      }
    }
    function passo(temp, fermo = null) {
      // equilibrio: la gravità (lineare, un po' più forte in verticale perché la carta è larga) tiene il disco di stelle
      // dentro la carta; la repulsione k²/d le distanzia; le molle d²/k tengono vicine le costellazioni. Tutto per 0.1,
      // così un passo non supera mai la metà della distanza dall'equilibrio.
      const k = Math.sqrt((W * H) / nodi.length) * 0.9
      const c = { x: W / 2, y: H / 2 + 4 }
      const gx = 0.1 * GRAV * (H / W), gy = 0.1 * GRAV * 1.3 * (W / H)
      for (const n of nodi) { n.dx = (c.x - n.x) * gx; n.dy = (c.y - n.y) * gy }
      for (let i = 0; i < nodi.length; i++) for (let j = i + 1; j < nodi.length; j++) {
        const a = nodi[i], b = nodi[j]
        let dx = a.x - b.x, dy = a.y - b.y
        let d = Math.hypot(dx, dy)
        if (d < 0.5) { dx = 0.4 + i * 0.01; dy = 0.3; d = 0.5 }
        const f = (0.1 * k * k) / d / d
        a.dx += dx * f; a.dy += dy * f; b.dx -= dx * f; b.dy -= dy * f
      }
      for (const e of archi) {
        const dx = e.a.x - e.b.x, dy = e.a.y - e.b.y
        const d = Math.max(0.5, Math.hypot(dx, dy))
        const f = 0.1 * MOLLA * (d / k) * Math.min(1.6, e.peso)
        e.a.dx -= dx * f; e.a.dy -= dy * f; e.b.dx += dx * f; e.b.dy += dy * f
      }
      const o = ostacoli()
      let massimo = 0
      for (const n of nodi) {
        if (n === fermo) continue
        const l = Math.hypot(n.dx, n.dy)
        if (l > 0) { const s = Math.min(l, temp) / l; n.x += n.dx * s; n.y += n.dy * s; massimo = Math.max(massimo, Math.min(l, temp)) }
        n.x = limita(n.x, 26, W - 26); n.y = limita(n.y, 24, H - 22)
        // fuori dal cartiglio e dalla rosa dei venti
        const q = o.cart
        if (n.x < q.x + q.w + 10 && n.y < q.y + q.h + 10) {
          if (q.x + q.w + 10 - n.x < q.y + q.h + 10 - n.y) n.x = q.x + q.w + 10; else n.y = q.y + q.h + 10
        }
        const dr = Math.hypot(n.x - o.rosa.x, n.y - o.rosa.y), min = o.rosa.r + 14
        if (dr < min) { const u = dr || 1; n.x = o.rosa.x + ((n.x - o.rosa.x) / u) * min; n.y = o.rosa.y + ((n.y - o.rosa.y) / u) * min }
      }
      return massimo
    }
    function assesta(giri, da, a) {
      for (let i = 0; i < giri; i++) passo(da + (a - da) * (i / giri))
    }
    // la stessa misura dà sempre la stessa carta: il seme è fisso e si riparte da capo
    function semina() {
      const rnd = caso(semi('pzkko, carta del cielo'))
      for (const n of nodi) { n.x = W * (0.2 + rnd() * 0.6); n.y = H * (0.2 + rnd() * 0.6) }
      const k = Math.sqrt((W * H) / nodi.length)
      assesta(420, k * 1.2, 0.4)
    }

    // ── i caratteri: le scritte si disegnano solo quando Anton e Special Elite sono arrivati, mai in un ripiego ──
    let caratteri = !document.fonts?.load

    // ── il fondo della carta: si disegna una volta per misura ──
    const fondo = document.createElement('canvas')
    // la fotografia vera della Via Lattea, sotto l'incisione: arriva dal sito (img-src self) e, quando c'è, la carta si
    // rifà; finché non arriva (o se manca) resta la Via Lattea disegnata qui sotto
    const foto = new Image()
    foto.decoding = 'async'
    foto.onload = () => { if (vivo && !primaVolta) { rifaiFondo(); disegna() } }
    foto.src = '/assets/studio/vignette/costellazione/cielo.webp'
    function rifaiFondo() {
      fondo.width = Math.round(W * dpr); fondo.height = Math.round(H * dpr)
      const c = fondo.getContext('2d')
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      const sm = W < 380
      const g = c.createRadialGradient(W * 0.45, H * 0.4, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.75)
      g.addColorStop(0, INK.fondo1); g.addColorStop(1, INK.fondo2)
      c.fillStyle = g; c.fillRect(0, 0, W, H)

      const conFoto = foto.complete && foto.naturalWidth > 0
      if (conFoto) {
        // la foto a tutta carta (cover), poi velata di blu di Prussia: è una stampa, non uno schermo
        const sc = Math.max(W / foto.naturalWidth, H / foto.naturalHeight)
        const fw = foto.naturalWidth * sc, fh = foto.naturalHeight * sc
        c.save()
        c.globalAlpha = 0.92; c.drawImage(foto, (W - fw) / 2, (H - fh) / 2, fw, fh)
        c.globalAlpha = 0.24; c.globalCompositeOperation = 'color'; c.fillStyle = INK.fondo1; c.fillRect(0, 0, W, H)
        c.globalAlpha = 0.16; c.globalCompositeOperation = 'source-over'; c.fillStyle = INK.fondo2; c.fillRect(0, 0, W, H)
        c.restore()
      } else {
        // la Via Lattea senza foto: una fascia storta di nubi chiare e di stelline fittissime, con la fenditura di polvere
        const rv = caso(semi(`via, ${Math.round(W)}, ${Math.round(H)}`))
        const gauss = () => (rv() + rv() + rv() + rv() - 2) / 2
        const asse = (x) => H * 0.1 + (x / W) * H * 0.72 + Math.sin((x / W) * 3.4 + 0.5) * H * 0.05
        const larga = Math.min(W, H) * 0.2
        c.save(); c.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 130; i++) {
          const x = rv() * W, y = asse(x) + gauss() * larga * 0.8, r = larga * (0.16 + rv() * 0.5)
          const m = c.createRadialGradient(x, y, 0, x, y, r)
          m.addColorStop(0, rv() < 0.3 ? 'rgba(225, 195, 165, .045)' : 'rgba(150, 172, 240, .05)')
          m.addColorStop(1, 'rgba(150, 172, 240, 0)')
          c.fillStyle = m; c.fillRect(x - r, y - r, r * 2, r * 2)
        }
        for (let i = 0, fitte = Math.round((W * H) / 40); i < fitte; i++) {
          const x = rv() * W, y = asse(x) + gauss() * larga * 0.75
          c.globalAlpha = 0.06 + rv() * rv() * 0.5
          c.fillStyle = rv() < 0.28 ? '#ffe2c0' : '#dfe6ff'
          const s = rv() < 0.9 ? 0.6 : 1.1
          c.fillRect(x, y, s, s)
        }
        c.restore()
        for (let i = 0; i < 90; i++) {
          const x = rv() * W, y = asse(x) + H * 0.015 + Math.sin(x * 0.035) * 5 + gauss() * larga * 0.16, r = larga * (0.05 + rv() * 0.15)
          const m = c.createRadialGradient(x, y, 0, x, y, r)
          m.addColorStop(0, 'rgba(4, 8, 20, .26)'); m.addColorStop(1, 'rgba(4, 8, 20, 0)')
          c.fillStyle = m; c.fillRect(x - r, y - r, r * 2, r * 2)
        }
      }

      // le macchie di umido: la stampa è vecchia
      const r2 = caso(semi(`macchie${Math.round(W)}`))
      for (let i = 0; i < 7; i++) {
        const x = r2() * W, y = r2() * H, r = 30 + r2() * 70
        const m = c.createRadialGradient(x, y, 0, x, y, r)
        m.addColorStop(0, 'rgba(150, 120, 60, .07)'); m.addColorStop(0.7, 'rgba(150, 120, 60, .03)'); m.addColorStop(1, 'rgba(150, 120, 60, 0)')
        c.fillStyle = m; c.fillRect(x - r, y - r, r * 2, r * 2)
      }

      // il reticolo inciso: archi e raggi dal polo, fuori dalla carta, senza numeri (sarebbero coordinate inventate)
      const px = W * 0.56, py = -H * 0.85
      c.lineWidth = 0.7
      for (let i = 0, R = H * 0.95; R < H * 2.2; i++, R += H * 0.19) {
        c.strokeStyle = rgba(INK.carta, i === 5 ? 0.26 : 0.11)
        c.setLineDash(i === 5 ? [6, 3, 1, 3] : [])
        c.beginPath(); c.arc(px, py, R, 0, Math.PI); c.stroke()
      }
      c.setLineDash([])
      for (let k = -14; k <= 14; k++) {
        const a = Math.PI / 2 + (k * Math.PI) / 24
        if (a < 0.4 || a > 2.75) continue
        c.strokeStyle = rgba(INK.carta, k % 2 ? 0.05 : 0.1)
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * H * 3, py + Math.sin(a) * H * 3); c.stroke()
      }

      // il campo di stelle: tante deboli, poche luminose, ognuna col colore della sua classe
      const r3 = caso(semi('polvere'))
      for (let i = 0, nS = Math.round((W * H) / (conFoto ? 1100 : 520)); i < nS; i++) {
        const x = r3() * W, y = r3() * H, m = r3() ** 4, col = tinta(r3())
        const r = 0.28 + m * 1.5
        if (m > 0.3) {
          const a = c.createRadialGradient(x, y, 0, x, y, r * 5)
          a.addColorStop(0, rgba(col, 0.28 * m)); a.addColorStop(1, rgba(col, 0))
          c.fillStyle = a; c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10)
        }
        c.globalAlpha = 0.3 + m * 0.7; c.fillStyle = col
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
        if (m > 0.55) {
          c.globalAlpha = 0.3; c.strokeStyle = col; c.lineWidth = 0.5
          c.beginPath(); c.moveTo(x - r * 5, y); c.lineTo(x + r * 5, y); c.moveTo(x, y - r * 5); c.lineTo(x, y + r * 5); c.stroke()
        }
      }
      c.globalAlpha = 1
      // la grana della carta e la vignettatura della stampa
      const gr = caso(semi('grana'))
      for (let i = 0; i < (W * H) / 70; i++) {
        c.fillStyle = gr() < 0.5 ? 'rgba(255, 245, 220, .035)' : 'rgba(0, 0, 0, .07)'
        c.fillRect(gr() * W, gr() * H, 1, 1)
      }
      const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.58)
      vg.addColorStop(0, 'rgba(2, 5, 16, 0)'); vg.addColorStop(1, 'rgba(2, 5, 16, .42)')
      c.fillStyle = vg; c.fillRect(0, 0, W, H)

      // la cornice: il filetto esterno, la fascia a blocchi e il filetto interno
      const o = ostacoli()
      c.fillStyle = 'rgba(5, 9, 24, .94)'
      c.fillRect(0, 0, W, BORDO); c.fillRect(0, H - BORDO, W, BORDO); c.fillRect(0, 0, BORDO, H); c.fillRect(W - BORDO, 0, BORDO, H)
      c.strokeStyle = rgba(INK.carta, 0.85); c.lineWidth = 1
      c.strokeRect(1.5, 1.5, W - 3, H - 3)
      c.strokeRect(BORDO, BORDO, W - BORDO * 2, H - BORDO * 2)
      c.strokeStyle = rgba(INK.carta, 0.5); c.lineWidth = 0.6
      c.strokeRect(BORDO - 3, BORDO - 3, W - (BORDO - 3) * 2, H - (BORDO - 3) * 2)
      c.fillStyle = rgba(INK.carta, 0.7)
      const tacca = 12, a0 = BORDO - 3
      for (let x = a0, i = 0; x < W - a0; x += tacca, i++) {
        if (i % 2) { const w = Math.min(tacca, W - a0 - x); c.fillRect(x, a0, w, 3); c.fillRect(x, H - BORDO, w, 3) }
      }
      for (let y = a0, i = 0; y < H - a0; y += tacca, i++) {
        if (i % 2) { const h = Math.min(tacca, H - a0 - y); c.fillRect(a0, y, 3, h); c.fillRect(W - BORDO, y, 3, h) }
      }

      // il cartiglio col titolo, come sulle carte vere
      const q = o.cart
      c.fillStyle = 'rgba(6, 11, 28, .9)'; c.fillRect(q.x, q.y, q.w, q.h)
      c.strokeStyle = rgba(INK.carta, 0.9); c.lineWidth = 1.2
      c.strokeRect(q.x + 0.5, q.y + 0.5, q.w - 1, q.h - 1)
      c.lineWidth = 0.6; c.strokeRect(q.x + 3.5, q.y + 3.5, q.w - 7, q.h - 7)
      c.fillStyle = INK.carta
      for (const [cx, cy] of [[q.x + 3.5, q.y + 3.5], [q.x + q.w - 3.5, q.y + 3.5], [q.x + 3.5, q.y + q.h - 3.5], [q.x + q.w - 3.5, q.y + q.h - 3.5]]) {
        c.beginPath(); c.moveTo(cx, cy - 3); c.lineTo(cx + 1, cy - 1); c.lineTo(cx + 3, cy); c.lineTo(cx + 1, cy + 1)
        c.lineTo(cx, cy + 3); c.lineTo(cx - 1, cy + 1); c.lineTo(cx - 3, cy); c.lineTo(cx - 1, cy - 1); c.closePath(); c.fill()
      }
      if (caratteri) {
        const testo = t(lang, 'cartiglio').toUpperCase()
        let s = sm ? 15 : 18
        const spazio = (px2) => { if ('letterSpacing' in c) c.letterSpacing = `${px2}px` }
        spazio(sm ? 1.5 : 2)
        c.font = `400 ${s}px ${F.fa}`
        while (s > 11 && c.measureText(testo).width > q.w - 18) { s -= 0.5; c.font = `400 ${s}px ${F.fa}` }
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK.carta
        c.fillText(testo, q.x + q.w / 2 + (sm ? 0.75 : 1), q.y + q.h / 2 + 1)
        spazio(0)
        c.textAlign = 'left'; c.textBaseline = 'alphabetic'
      }
      // la rosa dei venti
      rosa(c, o.rosa.x, o.rosa.y, o.rosa.r)
    }
    function rosa(c, x, y, r) {
      c.save(); c.translate(x, y)
      c.strokeStyle = rgba(INK.carta, 0.55); c.lineWidth = 0.8
      c.beginPath(); c.arc(0, 0, r * 0.98, 0, Math.PI * 2); c.stroke()
      c.beginPath(); c.arc(0, 0, r * 0.82, 0, Math.PI * 2); c.stroke()
      for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); c.lineTo(Math.cos(a) * r * (i % 4 ? 0.9 : 0.98), Math.sin(a) * r * (i % 4 ? 0.9 : 0.98)); c.stroke() }
      const punta = (a, l, larga) => {
        for (const lato of [-1, 1]) {
          c.beginPath(); c.moveTo(0, 0)
          c.lineTo(Math.cos(a) * l, Math.sin(a) * l)
          c.lineTo(Math.cos(a + lato * Math.PI / 2) * larga, Math.sin(a + lato * Math.PI / 2) * larga)
          c.closePath()
          c.fillStyle = lato < 0 ? INK.carta : rgba(INK.carta, 0.32); c.fill()
        }
      }
      for (let i = 0; i < 4; i++) punta(Math.PI / 4 + (i * Math.PI) / 2, r * 0.55, r * 0.11)
      for (let i = 0; i < 4; i++) punta(-Math.PI / 2 + (i * Math.PI) / 2, r * 0.86, r * 0.16)
      c.beginPath(); c.moveTo(0, -r * 0.86); c.lineTo(r * 0.16, 0); c.lineTo(-r * 0.16, 0); c.closePath(); c.fillStyle = INK.rosso; c.fill()
      c.beginPath(); c.arc(0, 0, r * 0.08, 0, Math.PI * 2); c.fillStyle = INK.foglietto; c.fill()
      if (caratteri) {
        c.fillStyle = INK.carta; c.font = `400 ${Math.max(10, Math.round(r * 0.42))}px ${F.fa}`; c.textAlign = 'center'
        c.fillText('N', 0, -r * 1.04); c.textAlign = 'left'
      }
      c.restore()
    }

    // ── il disegno ──
    let sopra = null, scelto = null, trascino = null, partenza = null, mosso = false, tocco = null
    let raf = 0, attivo = false, vivo = true, moto = 0
    const fuoco = () => trascino || sopra || scelto

    function stella(c, n, a) {
      const r = n.r * (1 + n.luce * 0.45)
      c.globalAlpha = a
      // l'alone: forte al centro e poi giù in fretta, come la luce vera che si sparge nell'atmosfera
      const R = r * 6 + n.luce * 16
      const alone = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, R)
      alone.addColorStop(0, rgba(n.vista, 0.6 + n.luce * 0.3)); alone.addColorStop(0.12, rgba(n.vista, 0.3 + n.luce * 0.2))
      alone.addColorStop(0.38, rgba(n.vista, 0.07 + n.luce * 0.1)); alone.addColorStop(1, rgba(n.vista, 0))
      c.fillStyle = alone; c.beginPath(); c.arc(n.x, n.y, R, 0, Math.PI * 2); c.fill()
      if (n.pianeta) {
        // un pianeta: palla illuminata da sinistra, il terminatore e l'anello, metà dietro e metà davanti
        c.strokeStyle = rgba(mescola(n.vista, '#ffffff', 0.4), 0.9); c.lineWidth = 1.2
        c.beginPath(); c.ellipse(n.x, n.y, r * 2.3, r * 0.7, -0.35, Math.PI, Math.PI * 2); c.stroke()
        const g = c.createRadialGradient(n.x - r * 0.4, n.y - r * 0.4, r * 0.15, n.x, n.y, r * 1.15)
        g.addColorStop(0, mescola(n.vista, '#ffffff', 0.6)); g.addColorStop(0.6, n.vista); g.addColorStop(1, mescola(n.colore, '#050914', 0.6))
        c.fillStyle = g; c.beginPath(); c.arc(n.x, n.y, r * 1.1, 0, Math.PI * 2); c.fill()
        c.strokeStyle = rgba('#ffffff', 0.18); c.lineWidth = 0.6
        c.beginPath(); c.ellipse(n.x, n.y - r * 0.3, r * 0.95, r * 0.18, 0, 0, Math.PI * 2); c.stroke()
        c.strokeStyle = rgba(mescola(n.vista, '#ffffff', 0.4), 0.9); c.lineWidth = 1.2
        c.beginPath(); c.ellipse(n.x, n.y, r * 2.3, r * 0.7, -0.35, 0, Math.PI); c.stroke()
      } else {
        // una stella: le punte di diffrazione (aghi sottili che sfumano, più lunghi per le più luminose) e il disco
        // incandescente, bianco al centro e del suo colore sul bordo
        const L = r * (3.4 + Math.min(2.4, n.grado * 0.14) + n.luce * 2.2)
        const w = Math.max(0.55, r * 0.2)
        const luce = mescola(n.vista, '#ffffff', 0.6)
        const ago = (ang, l, s, al) => {
          c.save(); c.translate(n.x, n.y); c.rotate(ang)
          const lg = c.createLinearGradient(-l, 0, l, 0)
          lg.addColorStop(0, rgba(luce, 0)); lg.addColorStop(0.5, rgba(luce, al)); lg.addColorStop(1, rgba(luce, 0))
          c.fillStyle = lg
          c.beginPath(); c.moveTo(-l, 0); c.lineTo(0, -s); c.lineTo(l, 0); c.lineTo(0, s); c.closePath(); c.fill()
          c.restore()
        }
        ago(0, L, w, 0.95); ago(Math.PI / 2, L, w, 0.95)
        if (n.featured || n.grado >= 8 || n.luce > 0.05) { ago(Math.PI / 4, L * 0.5, w * 0.8, 0.5); ago(-Math.PI / 4, L * 0.5, w * 0.8, 0.5) }
        const d = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 1.2)
        d.addColorStop(0, '#ffffff'); d.addColorStop(0.32, '#fffdf6'); d.addColorStop(0.55, mescola(n.vista, '#ffffff', 0.45))
        d.addColorStop(0.85, n.vista); d.addColorStop(1, rgba(n.vista, 0))
        c.fillStyle = d; c.beginPath(); c.arc(n.x, n.y, r * 1.2, 0, Math.PI * 2); c.fill()
      }
      // la stella scelta da tastiera: il mirino, a inchiostro di carta
      if (n === scelto) {
        c.globalAlpha = 1; c.strokeStyle = INK.foglietto; c.lineWidth = 1.4
        const m = r + 9
        c.beginPath(); c.arc(n.x, n.y, m, 0, Math.PI * 2); c.stroke()
        c.beginPath()
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(n.x + ux * (m - 4), n.y + uy * (m - 4)); c.lineTo(n.x + ux * (m + 5), n.y + uy * (m + 5)) }
        c.stroke()
      }
      c.globalAlpha = 1
    }

    function disegna() {
      const c = canvas.getContext('2d')
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, W, H)
      c.drawImage(fondo, 0, 0, W, H)
      const f = fuoco()
      const vicini = new Set(f ? [f] : [])
      if (f) for (const e of archi) { if (e.a === f) vicini.add(e.b); if (e.b === f) vicini.add(e.a) }
      const spento = (n) => (f && !vicini.has(n) ? 0.38 : 1)

      // la nebbia di JavaScript: una luce diffusa dove stanno le sue stelle
      if (via) {
        c.save(); c.globalCompositeOperation = 'lighter'
        const k = Math.sqrt((W * H) / nodi.length)
        for (const n of via.membri) {
          const a = f && f.via ? 1.6 : 1
          const g = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, k * 1.05)
          g.addColorStop(0, `rgba(170, 190, 255, ${0.075 * a})`); g.addColorStop(0.6, `rgba(150, 140, 230, ${0.03 * a})`); g.addColorStop(1, 'rgba(150, 140, 230, 0)')
          c.fillStyle = g; c.beginPath(); c.arc(n.x, n.y, k * 1.05, 0, Math.PI * 2); c.fill()
        }
        c.restore()
      }
      // dove sta ogni costellazione (serve a mettere il nome senza coprire le stelle)
      for (const g of costellazioni) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
        for (const n of g.membri) { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x); y1 = Math.max(y1, n.y) }
        g.box = { x0, y0, x1, y1 }
      }
      // i fili delle costellazioni: l'albero più corto, a inchiostro di carta
      c.lineCap = 'round'
      for (const g of costellazioni) {
        const acceso = f && f.cost.includes(g)
        c.strokeStyle = acceso ? rgba(INK.carta, 0.95) : rgba(INK.carta, f ? 0.18 : 0.62)
        c.lineWidth = acceso ? 1.8 : 1.2
        c.beginPath()
        for (const l of albero(g.membri)) { c.moveTo(l.a.x, l.a.y); c.lineTo(l.b.x, l.b.y) }
        c.stroke()
      }
      // il filo rosso: tutte le tecnologie in comune con la stella sotto il mouse. Il rosso del muro sul blu di Prussia
      // si perderebbe: corre dentro un filo di carta, come le strade sulle carte stampate
      const cartellini = []
      if (f) {
        for (const e of archi) {
          if (e.a !== f && e.b !== f) continue
          const solo = e.tag.every((x) => via && via.tag.includes(x))
          if (solo) {
            c.strokeStyle = rgba(INK.carta, 0.34); c.lineWidth = 0.9; c.setLineDash([2, 3])
            c.beginPath(); c.moveTo(e.a.x, e.a.y); c.lineTo(e.b.x, e.b.y); c.stroke()
            c.setLineDash([])
            continue
          }
          c.strokeStyle = rgba(INK.carta, 0.72); c.lineWidth = 3.6
          c.beginPath(); c.moveTo(e.a.x, e.a.y); c.lineTo(e.b.x, e.b.y); c.stroke()
          c.strokeStyle = INK.rosso; c.lineWidth = 1.6
          c.beginPath(); c.moveTo(e.a.x, e.a.y); c.lineTo(e.b.x, e.b.y); c.stroke()
          const tag = e.tag.filter((x) => !(via && via.tag.includes(x)))
          cartellini.push({ x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2, testo: tag.slice(0, 2).join(', ') })
        }
      }
      // le stelle
      for (const n of nodi) stella(c, n, spento(n))

      // ── le scritte, senza sovrapposizioni (e solo coi caratteri veri) ──
      if (!caratteri) return
      const o = ostacoli()
      const occupati = [
        { x: o.cart.x, y: o.cart.y, w: o.cart.w + 4, h: o.cart.h + 4 },
        { x: o.rosa.x - o.rosa.r - 4, y: o.rosa.y - o.rosa.r - 14, w: o.rosa.r * 2 + 8, h: o.rosa.r * 2 + 18 },
      ]
      const tocca = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
      const libero = (r, stelle = true) => {
        const m = BORDO + 3
        if (r.x < m || r.y < m || r.x + r.w > W - m || r.y + r.h > H - m) return false
        if (occupati.some((q) => tocca(r, q))) return false
        if (stelle) for (const n of nodi) {
          const cx = limita(n.x, r.x, r.x + r.w), cy = limita(n.y, r.y, r.y + r.h)
          if (Math.hypot(n.x - cx, n.y - cy) < n.r + 2.5) return false
        }
        return true
      }
      const spaziatura = (px) => { if ('letterSpacing' in c) c.letterSpacing = `${px}px` }
      // il contorno blu di Prussia tiene leggibile la scritta sopra la foto
      const scritta = (testo, x, y, font, colore, alpha) => {
        c.font = font; c.globalAlpha = alpha
        c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = 'rgba(8, 14, 32, .92)'
        c.strokeText(testo, x, y); c.fillStyle = colore; c.fillText(testo, x, y)
        c.globalAlpha = 1
      }
      let rettoFuoco = null
      const fontStella = (forte) => `400 ${forte ? 13 : W < 380 ? 10 : 11}px ${F.mac}`
      const etichettaStella = (n, forza) => {
        const forte = n === f
        c.font = fontStella(forte)
        const w = c.measureText(n.titolo).width, h = forte ? 13 : 11
        const d = n.r + (forte ? 8 : 5)
        const posti = [
          [n.x + d, n.y + h / 2 - 1], [n.x - d - w, n.y + h / 2 - 1], [n.x - w / 2, n.y - d], [n.x - w / 2, n.y + d + h],
          [n.x + d - 2, n.y - d + 2], [n.x + d - 2, n.y + d + h - 2], [n.x - d - w + 2, n.y - d + 2], [n.x - d - w + 2, n.y + d + h - 2],
        ]
        const ordine = [n.posto, ...posti.keys()].filter((v, i, a) => a.indexOf(v) === i)
        let scelta = ordine.find((i) => libero({ x: posti[i][0] - 2, y: posti[i][1] - h, w: w + 4, h: h + 3 }))
        if (scelta == null && forza) scelta = ordine.find((i) => posti[i][0] > BORDO + 3 && posti[i][0] + w < W - BORDO - 3) ?? 0
        if (scelta == null) return
        n.posto = scelta
        const [x, y] = posti[scelta]
        occupati.push({ x: x - 2, y: y - h, w: w + 4, h: h + 3 })
        if (forte) {
          // la stella accesa: il nome a inchiostro nero sull'evidenziatore giallo, come sul muro
          rettoFuoco = { x: x - 3, y: y - h, w: w + 6, h: h + 4 }
          c.fillStyle = INK.giallo; c.fillRect(x - 4, y - h + 1, w + 8, h + 3)
          c.font = fontStella(true); c.fillStyle = INK.ink; c.fillText(n.titolo, x, y)
          return
        }
        scritta(n.titolo, x, y, fontStella(false), INK.carta, 0.92 * spento(n))
      }
      const nomeCostellazione = (g) => {
        const acceso = f && (g.nebula ? f.via : f.cost.includes(g))
        let bx, by
        if (g.nebula) {
          bx = g.membri.reduce((s, n) => s + n.x, 0) / g.membri.length
          by = g.membri.reduce((s, n) => s + n.y, 0) / g.membri.length
        } else { bx = (g.box.x0 + g.box.x1) / 2; by = (g.box.y0 + g.box.y1) / 2 }
        const testo = g.nome.toUpperCase()
        const fN = `400 ${W < 380 ? 12 : 13}px ${F.fa}`
        c.font = fN; spaziatura(1.4)
        const w = c.measureText(testo).width, h = 16
        const sotto = g.nebula ? 0 : (g.box.y1 - g.box.y0) / 2 + 14
        const sopraY = g.nebula ? 0 : (g.box.y1 - g.box.y0) / 2 + 12
        const posti = [[bx - w / 2, by + sotto + 8], [bx - w / 2, by - sopraY], [bx - w / 2, by + 6], [bx + 14, by + 6], [bx - w - 14, by + 6],
          [bx - w / 2, by + sotto + 26], [bx - w / 2, by - sopraY - 18]]
        const scelta = posti.find(([x, y]) => libero({ x: x - 2, y: y - 13, w: w + 4, h }))
        if (!scelta) { spaziatura(0); return }
        const [x, y] = scelta
        occupati.push({ x: x - 2, y: y - 13, w: w + 4, h })
        c.save(); c.translate(x + w / 2, y); c.rotate(-0.035)
        c.textAlign = 'center'
        scritta(testo, 0, 0, fN, acceso ? INK.giallo : INK.carta, acceso ? 1 : f ? 0.45 : 0.86)
        c.restore(); spaziatura(0); c.globalAlpha = 1
      }
      // l'ordine conta: prima la stella accesa, poi le costellazioni, poi le stelle più luminose
      if (f) etichettaStella(f, true)
      for (const g of [...costellazioni].sort((a, b) => b.membri.length - a.membri.length)) nomeCostellazione(g)
      if (via) nomeCostellazione(via)
      for (const n of [...nodi].sort((a, b) => (b.featured - a.featured) || (b.grado - a.grado))) if (n !== f) etichettaStella(n, n.featured)
      // i cartellini delle tecnologie sui fili rossi: carta, filo rosso, scritta rossa
      if (cartellini.length) {
        c.font = `400 10px ${F.mac}`
        const largo = W - BORDO * 2 - 12, messi = []
        for (const q of cartellini) {
          // il cartellino resta sempre dentro la cornice: si sposta, e se è troppo lungo si accorcia coi puntini
          let testo = q.testo
          while (testo.length > 3 && c.measureText(testo).width + 10 > largo) testo = `${testo.slice(0, -2)}…`
          const w = c.measureText(testo).width + 10
          const x = limita(q.x, BORDO + 4 + w / 2, W - BORDO - 4 - w / 2)
          // due cartellini non si coprono: si prova un po' sopra e un po' sotto, se no quel filo resta senza
          const y = [0, -16, 16, -32, 32].map((d) => limita(q.y + d, BORDO + 12, H - BORDO - 11))
            .find((yy) => !messi.some((m) => Math.abs(m.x - x) < (m.w + w) / 2 + 2 && Math.abs(m.y - yy) < 15)
              && !(rettoFuoco && tocca({ x: x - w / 2, y: yy - 8, w, h: 15 }, rettoFuoco)))
          // la stessa tecnologia scritta due volte a un passo di distanza è rumore: basta una
          if (y == null || messi.some((m) => m.testo === testo && Math.hypot(m.x - x, m.y - y) < 90)) continue
          messi.push({ x, y, w, testo })
          c.fillStyle = INK.foglietto; c.fillRect(x - w / 2, y - 8, w, 15)
          c.strokeStyle = INK.rosso; c.lineWidth = 1; c.strokeRect(x - w / 2 + 0.5, y - 7.5, w - 1, 14)
          c.fillStyle = INK.rosso; c.textAlign = 'center'; c.fillText(testo, x, y + 3.5); c.textAlign = 'left'
        }
      }
    }

    // ── il ciclo: gira solo se qualcosa si muove (trascinamento, alone che si accende) ──
    function giro() {
      raf = 0
      if (!vivo || !attivo) return
      let ancora = false
      if (moto > 0 || trascino) {
        const m = passo(trascino ? 4 : 2.6, trascino)
        moto--
        if (trascino || m > 0.08) ancora = true
        else moto = 0
      }
      const f = fuoco()
      for (const n of nodi) {
        const meta = n === f ? 1 : 0
        if (ridotto) { n.luce = meta; continue }
        n.luce += (meta - n.luce) * 0.22
        if (Math.abs(meta - n.luce) > 0.01) ancora = true
        else n.luce = meta
      }
      disegna()
      if (ancora) sveglia()
    }
    function sveglia() { if (!raf && vivo && attivo) raf = requestAnimationFrame(giro) }

    // ── la misura: il canvas segue il foglio ──
    let primaVolta = true, spostata = false
    function misura() {
      const r = canvas.getBoundingClientRect()
      const nW = Math.max(240, r.width), nH = Math.max(280, r.height)
      const nD = Math.min(2, window.devicePixelRatio || 1)
      if (!primaVolta && Math.abs(nW - W) < 0.5 && Math.abs(nH - H) < 0.5 && nD === dpr) return
      const vW = W, vH = H
      W = nW; H = nH; dpr = nD
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      // finché nessuno ha tirato una stella, una misura nuova rifà la carta da capo (sempre uguale per quella misura);
      // dopo, le stelle si spostano in proporzione, così il lavoro di chi le ha trascinate resta
      if (primaVolta || !spostata) { semina(); primaVolta = false } else {
        for (const n of nodi) { n.x *= W / vW; n.y *= H / vH }
        assesta(90, Math.sqrt((W * H) / nodi.length) * 0.3, 0.3)
      }
      rifaiFondo(); disegna()
    }

    // ── la scheda sotto la carta: la stella guardata per ultima, o tutta la carta ──
    const nomeCost = (n) => (n.pianeta ? t(lang, 'solo') : [...n.cost.map((g) => g.nome), n.via ? via?.nome : null].filter(Boolean).slice(0, 3).join(', '))
    const quante = (tag) => per.get(tag)?.length || 0
    const campo = (etichetta, valore) => `<div><dt>${esc(etichetta)}</dt><dd>${esc(valore)}</dd></div>`
    let ultima = undefined
    function scrivi(n) {
      if (n === ultima) return
      ultima = n
      if (!n) {
        const comuni = [...per].filter(([, l]) => l.length > 1).sort((a, b) => b[1].length - a[1].length).slice(0, 6)
        scheda.dataset.vista = 'carta'
      delete scheda.dataset.key
        scheda.innerHTML = `<header class="lab-cost__testa"><span class="lab-cost__occhiello">${esc(t(lang, 'cartiglio'))}</span></header>
          <p class="lab-cost__nome" data-nome>${esc(t(lang, 'progetti', nodi.length))}</p>
          <dl class="lab-cost__dati">
            ${campo(t(lang, 'filo'), archi.length)}
            ${campo(t(lang, 'costellazioni'), costellazioni.length + (via ? 1 : 0))}
            ${campo(t(lang, 'senzaFili'), nodi.filter((x) => x.pianeta).length)}
            <div class="lab-cost__tech"><dt>${esc(t(lang, 'tecnologie'))}</dt><dd>${esc(comuni.map(([tag, l]) => `${tag} ×${l.length}`).join(', '))}</dd></div>
          </dl>`
        return
      }
      scheda.dataset.vista = 'stella'
      scheda.dataset.key = n.key
      scheda.innerHTML = `<header class="lab-cost__testa"><span class="lab-cost__occhiello">${esc(kind(lang, n.kind))}</span></header>
        <p class="lab-cost__nome" data-nome>${esc(n.titolo)}</p>
        <dl class="lab-cost__dati">
          ${campo(t(lang, 'filo'), n.grado)}
          ${campo(t(lang, 'costellazioni'), n.pianeta ? '—' : n.cost.length + (n.via ? 1 : 0))}
          <div class="lab-cost__tech"><dt>${esc(t(lang, 'tecnologie'))}</dt><dd>${esc(n.tag.map((x) => (quante(x) > 1 ? `${x} ×${quante(x)}` : x)).join(', '))}</dd></div>
        </dl>
        <div class="lab-cost__azioni"><button type="button" class="lab__bottone" data-apri>${esc(t(lang, 'apri'))}</button></div>`
    }
    scheda.addEventListener('click', (e) => {
      if (!e.target.closest('[data-apri]') || !ultima) return
      suonaApri(ultima)
      api.open(ultima.key)
    })

    const annuncia = (n) => { voce.textContent = n ? t(lang, 'sr', n.titolo, kind(lang, n.kind), nomeCost(n), t(lang, 'nFili', n.grado)) : '' }
    // la scheda tiene l'ultima stella guardata: col mouse si deve poter scendere fino al suo tasto senza perderla
    const accendi = (n) => {
      if (n) scrivi(n)
      sveglia()
      disegna()
    }

    // ── la chiocciola: quella del regime standard, nella posa di quello che pzkko sta facendo ──
    let turno = 0, visibile = true
    const posa = () => {
      const s = scene[turno % scene.length]
      if (lumaca.dataset.scena === s) return
      lumaca.dataset.scena = s
      lumaca.src = `${CARTELLA}/${s}.webp`
    }
    const scalda = () => { for (const s of scene) { const i = new Image(); i.src = `${CARTELLA}/${s}.webp` } }
    scalda()
    const togliAdesso = api.onAdesso((a) => {
      const nuove = sceneDi(a)
      if (nuove.join() === scene.join()) return
      scene = nuove; turno = 0; scalda(); posa()
    })
    // se le cose vere sono più d'una le fa a turno
    const timerTurno = setInterval(() => { if (visibile && scene.length > 1) { turno++; posa() } }, 6000)

    // ── i suoni: tutto sintetizzato con Web Audio, niente file. Il contesto nasce solo al primo gesto (clic, dito o
    // tasto sulla scheda), il volume è basso e un'eco filtrata dà lo spazio. Ogni stella ha la sua nota: più è alta
    // sulla carta, più è acuta.
    let ac = null, uscita = null, bordone = null, ultimoDing = 0
    function audio() {
      if (ac) return ac.state === 'closed' ? null : ac
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      try { ac = new AC() } catch { ac = null; return null }
      const comp = ac.createDynamicsCompressor()
      comp.threshold.value = -18; comp.ratio.value = 4
      comp.connect(ac.destination)
      uscita = ac.createGain(); uscita.gain.value = 0.2
      uscita.connect(comp)
      // l'eco dello spazio: un ritardo che si ripete, sempre più buio
      const eco = ac.createDelay(1), ritorno = ac.createGain(), buio = ac.createBiquadFilter(), umido = ac.createGain()
      eco.delayTime.value = 0.27; ritorno.gain.value = 0.42; buio.type = 'lowpass'; buio.frequency.value = 2400; umido.gain.value = 0.5
      uscita.connect(eco); eco.connect(buio); buio.connect(ritorno); ritorno.connect(eco); buio.connect(umido); umido.connect(comp)
      return ac
    }
    const sblocca = (e) => { if (!e.isTrusted || (!ac && !navigator.userActivation?.isActive && navigator.userActivation)) return; const a = audio(); if (a && a.state === 'suspended') a.resume().catch(() => {}) }
    const pronto = () => ac && ac.state === 'running' && uscita
    const notaDi = (n) => NOTE[limita(Math.round((1 - n.y / H) * (NOTE.length - 1)), 0, NOTE.length - 1)]
    // una campanella di vetro: parziali inarmonici come un bicchiere colpito, che si spengono in fretta
    function campanella(freq, quando = 0, forza = 1) {
      if (!pronto()) return
      const t0 = ac.currentTime + quando
      for (const [mult, vol, dur] of [[1, 0.5, 1.4], [2.76, 0.18, 0.7], [5.4, 0.08, 0.35], [8.93, 0.03, 0.18]]) {
        const o = ac.createOscillator(), g = ac.createGain()
        o.type = 'sine'; o.frequency.value = freq * mult; o.detune.value = (Math.random() - 0.5) * 8
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * forza * 0.5, t0 + 0.004)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
        o.connect(g); g.connect(uscita); o.start(t0); o.stop(t0 + dur + 0.05)
      }
    }
    // lo scintillio: una manciata di note altissime a caso dalla scala, come polvere che cade
    function scintilla(quante2 = 6, forza = 0.5) {
      for (let i = 0; i < quante2; i++) campanella(NOTE[6 + Math.floor(Math.random() * 6)] * 2, i * 0.045 + Math.random() * 0.02, forza * (1 - i / (quante2 + 2)))
    }
    const ding = (n, forza = 0.6) => {
      const ora = performance.now()
      if (!n || ora - ultimoDing < 55) return
      ultimoDing = ora
      campanella(notaDi(n), 0, n.pianeta ? forza * 0.7 : forza)
      if (n.pianeta && pronto()) campanella(notaDi(n) * 0.5, 0.06, forza * 0.5)
    }
    // il bordone spaziale: tre denti di sega stonati sotto un filtro che segue la stella trascinata
    function bordoneSu(n) {
      if (!pronto() || bordone) return
      const t0 = ac.currentTime, g = ac.createGain(), filtro = ac.createBiquadFilter()
      filtro.type = 'lowpass'; filtro.Q.value = 6; filtro.frequency.value = 500
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.09, t0 + 0.35)
      filtro.connect(g); g.connect(uscita)
      const base = notaDi(n) / 2
      const osc = [-9, 0, 7, 1200].map((d, i) => {
        const o = ac.createOscillator(); o.type = i === 3 ? 'triangle' : 'sawtooth'; o.frequency.value = base; o.detune.value = d
        o.connect(filtro); o.start(t0); return o
      })
      bordone = { g, filtro, osc }
    }
    function bordoneMuovi(n) {
      if (!bordone || !pronto()) return
      const t0 = ac.currentTime
      bordone.filtro.frequency.setTargetAtTime(300 + (n.x / W) * 2600, t0, 0.06)
      for (const o of bordone.osc) o.frequency.setTargetAtTime(notaDi(n) / 2, t0, 0.12)
    }
    function bordoneGiu() {
      if (!bordone) return
      const b = bordone
      bordone = null
      if (!ac || ac.state === 'closed') return
      const t0 = ac.currentTime
      b.g.gain.cancelScheduledValues(t0); b.g.gain.setValueAtTime(b.g.gain.value, t0); b.g.gain.linearRampToValueAtTime(0, t0 + 0.5)
      for (const o of b.osc) o.stop(t0 + 0.55)
    }
    // aprire un progetto: un arpeggio che sale e la polvere di stelle
    function suonaApri(n) {
      const i0 = NOTE.indexOf(notaDi(n))
      for (let k = 0; k < 4; k++) campanella(NOTE[Math.min(NOTE.length - 1, i0 + k * 2)] || 880, k * 0.07, 0.7)
      scintilla(7, 0.4)
    }
    el.addEventListener('pointerdown', sblocca, true)
    el.addEventListener('keydown', sblocca, true)

    // ── il mouse, il dito e la tastiera ──
    const punto = (e) => {
      const r = canvas.getBoundingClientRect()
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
    }
    const trova = (p) => {
      let m = null, md = Infinity
      for (const n of nodi) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < n.r + 14 && d < md) { m = n; md = d } }
      return m
    }
    canvas.addEventListener('pointermove', (e) => {
      const p = punto(e)
      if (trascino) {
        trascino.x = limita(p.x, 20, W - 20); trascino.y = limita(p.y, 20, H - 20)
        if (Math.hypot(p.x - partenza.x, p.y - partenza.y) > 4) { mosso = true; spostata = true }
        moto = 200; sveglia(); bordoneMuovi(trascino)
        return
      }
      if (e.pointerType === 'touch') return
      const n = trova(p)
      if (n !== sopra) { sopra = n; canvas.style.cursor = n ? 'pointer' : 'grab'; accendi(n || scelto); ding(n, 0.45) }
    })
    canvas.addEventListener('pointerleave', () => { if (!trascino && sopra) { sopra = null; accendi(scelto) } })
    canvas.addEventListener('pointerdown', (e) => {
      const p = punto(e), n = trova(p)
      if (!n) return
      trascino = n; partenza = p; mosso = false
      try { canvas.setPointerCapture?.(e.pointerId) } catch {}
      canvas.style.cursor = 'grabbing'
      ding(n, 0.7); bordoneSu(n)
      sveglia()
    })
    canvas.addEventListener('pointerup', (e) => {
      const n = trascino
      trascino = null
      try { canvas.releasePointerCapture?.(e.pointerId) } catch {}
      canvas.style.cursor = n ? 'pointer' : 'grab'
      bordoneGiu()
      if (n && !mosso) {
        // col dito il primo tocco accende la stella e la scrive nella scheda, il secondo apre
        if (e.pointerType === 'touch' && tocco !== n) { tocco = n; sopra = n; accendi(n); return }
        tocco = null
        suonaApri(n)
        api.open(n.key)
      } else if (n) { moto = 200; accendi(sopra || scelto); campanella(notaDi(n), 0, 0.7); scintilla(4, 0.3) }
      sveglia()
    })
    canvas.addEventListener('pointercancel', () => { trascino = null; moto = 200; bordoneGiu(); sveglia() })
    const DIREZIONI = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }
    function versoDi(da, [ux, uy]) {
      let m = null, ms = Infinity
      for (const n of nodi) {
        if (n === da) continue
        const dx = n.x - da.x, dy = n.y - da.y
        const avanti = dx * ux + dy * uy
        if (avanti <= 3) continue
        const punteggio = avanti + Math.abs(dx * uy - dy * ux) * 2.2
        if (punteggio < ms) { m = n; ms = punteggio }
      }
      return m
    }
    canvas.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Escape', 'Home', 'End'].includes(e.key)) return
      e.preventDefault()
      if (e.key === 'Enter' || e.key === ' ') { if (scelto) { suonaApri(scelto); api.open(scelto.key) } return }
      if (e.key === 'Escape') { scelto = null; sopra = null; scrivi(null); accendi(null); annuncia(null); return }
      const i = scelto ? nodi.indexOf(scelto) : -1
      let n
      if (e.key === 'Home') n = nodi[0]
      else if (e.key === 'End') n = nodi[nodi.length - 1]
      else if (!scelto) n = nodi[0]
      else {
        // si va alla stella più vicina in quella direzione; se non ce n'è, alla prossima della lista
        n = versoDi(scelto, DIREZIONI[e.key])
        if (!n) n = nodi[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + nodi.length) % nodi.length]
      }
      scelto = n; sopra = null
      accendi(n); annuncia(n); ding(n, 0.5)
    })
    canvas.addEventListener('focus', () => { if (!scelto) scelto = nodi.find((n) => n.featured) || nodi[0]; accendi(scelto); annuncia(scelto) })
    canvas.addEventListener('blur', () => { scelto = null; sopra = null; tocco = null; accendi(null) })

    const ro = new ResizeObserver(() => misura())
    ro.observe(canvas)
    api.quandoVisibile(el, (v) => {
      attivo = v
      visibile = v
      carta.dataset.fermo = v ? '0' : '1'
      if (v) sveglia(); else { cancelAnimationFrame(raf); raf = 0 }
    })
    api.stato(stato, t(lang, 'fili', nodi.length, archi.length), 'ok')
    scrivi(null)
    misura()
    // le scritte della carta aspettano i loro caratteri: quando ci sono, si ridisegna tutto
    if (!caratteri) {
      Promise.all(['400 18px Anton', '400 11px "Special Elite"'].map((f) => document.fonts.load(f).catch(() => {})))
        .then(() => { caratteri = true; if (vivo) { rifaiFondo(); disegna() } })
    }

    return () => {
      vivo = false; cancelAnimationFrame(raf); raf = 0
      ro.disconnect()
      clearInterval(timerTurno)
      togliAdesso?.()
      el.removeEventListener('pointerdown', sblocca, true)
      el.removeEventListener('keydown', sblocca, true)
      bordoneGiu()
      if (ac && ac.state !== 'closed') ac.close().catch(() => {})
      ac = null; uscita = null
    }
  },
}

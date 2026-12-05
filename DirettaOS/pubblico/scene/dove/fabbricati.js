// «Dove vivo» · i fabbricati come poligoni 3D, con le misure del CAD («intanto disegnamo solo i fabbricati come poligoni
// 3d dandoti le misure su cad»), a tinta unita e con tanti poligoni: i coppi veri sui tetti e i colmi a mezzo tondo, gli
// archi lisci, i mattoni a corsi sugli spigoli, i telai delle finestre, le porte e le persiane a doghe, le grondaie a
// mezzo tondo e i pluviali, il marciapiede in cemento attorno a tutto, i pannelli fotovoltaici (dieci per tre).
//
// La fonte è la pianta dei fabbricati in CAD (la copia in DXF è riferimenti/lotto/pulita.dxf). È in centimetri
// e ha tre tavole: il piano terra della casa, il piano primo (disegnato 44,36 m più a destra) e la rimessa agricola con la
// sezione del tetto. Qui sotto i numeri sono quelli del CAD, così si controllano a colpo d'occhio: U() e V() li portano
// nel telaio della casa (u lungo il lato lungo, v di traverso, in metri, origine al centro del corpo centrale col portico).
//
// Il CAD dà le piante, i pilastri, le finestre e le porte; non dà le altezze della casa: quelle (e gli archi del portico)
// vengono dal modello letto dalle foto e stanno tutte in ALTEZZE. La rimessa invece ha la sua sezione: gronde, colmo e
// pendenza sono quelli del CAD. Grondaie, pluviali, doghe e mattoni a corsi vengono dalle foto.
//
// I coppi sono un pezzo solo (un coppo per un corso) copiato migliaia di volte (thin instances): una chiamata di disegno
// per tutti i tetti, due misure di dettaglio (da vicino e da lontano). Senza scheda video i tetti restano lisci.
import { Pezzi, telaio, muro, arco, rettangolo, RAD, norm, croce, sub, punto, lati, stringi, sguinci, smussa } from './geo.js'

export const ANGOLO = 0.33117 // il lato lungo, da est verso nord (dal rilievo: 18,97°)

// ── dal CAD (centimetri) al telaio della casa (metri) ──
const XC = 12858, YC = 16561 // il centro del corpo centrale, portico compreso: (12058 + 13658) / 2, (15721 + 17401) / 2
const U = (x) => (x - XC) / 100
const V = (y) => (y - YC) / 100
const P1 = 4436 // la tavola del piano primo sta 44,36 m più a destra: x del piano primo − P1 = x del piano terra
// la rimessa ha la sua tavola: centro (20736, 17036). Nel lotto sta dove la mette il rilievo, col centro a v = −24,965
const UR = (x) => (x - 20736) / 100
const VR = (y) => (y - 17036) / 100 - 24.965

// ── quello che il CAD non dice: le altezze della casa (lette dalle foto) ──
export const ALTEZZE = {
  grondaCentro: 6.5, // corpo centrale col portico
  grondaOvest: 5.9, // ala ovest, due piani
  grondaEst: 3.6, // ala est, un piano
  pendenza: 18, // gradi, i tetti della casa
  solaio: 3.1, // il pavimento del piano primo
  imposta: 3.6, // dove partono gli archi del portico
  finestraPT: [0.95, 2.35], // davanzale e architrave delle finestre del piano terra
  finestraP1: [4.05, 5.35],
  porta: 2.4,
}
// la rimessa, dalla sezione del CAD: pavimento 16574, colmo (sotto) 17082 → 5,08 m; falde al 27,94 % (15,6°); il colmo
// sta a 3,70 m dal muro verso la casa (gronda 4,05 m) e a 6,30 m da quello verso i campi (gronda 3,32 m)
const RIMESSA = { colmo: 5.08, tan: 0.2794, dalNord: 3.7 }
// il marciapiede in cemento attorno ai fabbricati: largo 1,20 m (almeno un metro, come nelle foto), alto 5 cm
export const MARCIAPIEDE = { largo: 1.2, alto: 0.05 }

// le sagome a terra (x est, y nord): servono al terreno (l'ombra sotto i muri) e a non piantare alberi dentro
const CA = Math.cos(ANGOLO), SA = Math.sin(ANGOLO)
const xy = ([u, v]) => [+(u * CA - v * SA).toFixed(2), +(u * SA + v * CA).toFixed(2)]
const IMPRONTE_UV = {
  casa: [
    [U(11458), V(16296)], [U(12058), V(16296)], [U(12058), V(15721)], [U(13658), V(15721)], [U(13658), V(16296)],
    [U(14258), V(16296)], [U(14258), V(17296)], [U(13658), V(17296)], [U(13658), V(17401)], [U(12058), V(17401)],
    [U(12058), V(17296)], [U(11458), V(17296)],
  ],
  capannone: [[UR(19936), VR(16536)], [UR(21536), VR(16536)], [UR(21536), VR(17536)], [UR(19936), VR(17536)]],
}
export const IMPRONTE = { casa: IMPRONTE_UV.casa.map(xy), capannone: IMPRONTE_UV.capannone.map(xy) }

// ── i coppi: un coppo (mezza ellisse sopra il canale) per un corso, alto 1,8 cm sul davanti dove poggia sul corso sotto ──
export const COPPO = { P: 0.21, C: 0.4, A: 0.068, t: 0.018, largo: 0.44 }
export function moduloCoppi(seg) {
  const { P, C, A, t, largo } = COPPO
  const pz = new Pezzi()
  const R = largo * P
  // le colonne: il canale, la mezza ellisse del coppo ad angoli uguali (così i fianchi sono lisci quanto la cima), il canale
  const col = [{ x: 0, h: 0, n: [0, 1] }]
  for (let k = 0; k <= seg; k++) { const a = Math.PI * (1 - k / seg); col.push({ x: P / 2 + Math.cos(a) * R, h: Math.sin(a) * A, n: [A * Math.cos(a), R * Math.sin(a)] }) }
  col.push({ x: P, h: 0, n: [0, 1] })
  const n3 = (n) => norm([n[0], n[1], (n[1] * t) / C])
  for (let j = 0; j < col.length - 1; j++) {
    const a = col[j], b = col[j + 1]
    // (fra il canale e il fianco del coppo lo spigolo resta vivo: il canale ha la sua normale)
    const na = j === 0 ? [0, 1] : a.n, nb = j === col.length - 2 ? [0, 1] : b.n
    pz.quadN('pTetto', [a.x, a.h + t, 0], [b.x, b.h + t, 0], [b.x, b.h, C], [a.x, a.h, C], n3(na), n3(nb), n3(nb), n3(na), [[a.x, 0], [b.x, 0], [b.x, C], [a.x, C]])
    // il davanti del corso: la testa del coppo, mezza ellisse piena
    pz.quad('pTetto', [a.x, 0, 0], [b.x, 0, 0], [b.x, b.h + t, 0], [a.x, a.h + t, 0], [0, 0, -1])
  }
  return pz
}
// il coppo del colmo: un tronco di cono a mezzo tondo (un po' più di mezzo), lungo 40 cm, con le due teste chiuse
export const COLMO = { L: 0.4, r0: 0.135, r1: 0.155, alza: 0.045, da: -12, a: 192 }
export function moduloColmo() {
  const { L, r0, r1, alza, da, a } = COLMO
  const pz = new Pezzi()
  const n = Math.max(10, Math.round((lati(r1, 16) * (a - da)) / 360))
  const anello = (r, z) => { const out = []; for (let k = 0; k <= n; k++) { const g = (da + ((a - da) * k) / n) * RAD; out.push([Math.cos(g) * r, alza + Math.sin(g) * r, z]) } return out }
  pz.superficie('pColmo', [anello(r1, 0), anello(r0, L)], { verso: [0, 1, 0] })
  for (const [r, z, nz] of [[r1, 0, -1], [r0, L, 1]]) {
    const c2 = anello(r, z).map((q) => [q[0], q[1]])
    pz.piano('pColmo', c2, [], (x, y) => [x, y, z], [0, 0, nz])
  }
  return pz
}

// coppi: i coppi veri sui tetti; ricco: i mattoni a corsi, le doghe, i davanzali a mattoni, i giunti del marciapiede.
// Senza scheda video tutti e due spenti: blocchi semplici, come i fabbricati di prima
export function costruisciFabbricati({ coppi: conCoppi = true, ricco = true } = {}) {
  const T = telaio(0, 0, ANGOLO)
  const pz = new Pezzi()
  const luci = [] // dove la sera c'è una lanterna: { p: [x, y, z] }
  const istanzeCoppi = [], istanzeColmi = [] // [matrice 16, colore 4]
  const gronde = [] // le grondaie, per i pluviali
  const A = ALTEZZE, TAN = Math.tan(A.pendenza * RAD)
  let seme = 11
  const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 }
  const SU = [0, 1, 0]

  // un'apertura fra due coordinate del telaio (u sui lati d e r, v sui lati o ed e)
  // tipo: finestra · porta · portone · lunetta (finestra ad arco) · arco (vano aperto ad arco) · vano (aperto)
  const ap = (t0, t1, y0, y1, tipo = 'finestra', extra = {}) => ({ t0: Math.min(t0, t1), t1: Math.max(t0, t1), y0, y1, tipo, ...extra })
  const fPT = (t0, t1, extra) => ap(t0, t1, A.finestraPT[0], A.finestraPT[1], 'finestra', extra)
  const fP1 = (t0, t1, extra) => ap(t0, t1, A.finestraP1[0], A.finestraP1[1], 'finestra', extra)
  const porta = (t0, t1, extra) => ap(t0, t1, 0, A.porta, 'porta', extra)

  // ── un blocco nel telaio di un muro: da s0 a s1, da y0 a y1, da k0 a k1 in profondità (k < 0 sta fuori dal muro).
  // salta: le facce da non fare (f davanti, r dietro, s sopra, g sotto, a e b i fianchi) ──
  function blocco(mat, { P, n, d }, s0, s1, y0, y1, k0, k1, { salta = 'r', col = null } = {}) {
    const ka = Math.min(k0, k1), kb = Math.max(k0, k1), nd = [-n[0], 0, -n[2]], md = [-d[0], 0, -d[2]]
    if (!salta.includes('f')) pz.quad(mat, P(s0, y0, ka), P(s1, y0, ka), P(s1, y1, ka), P(s0, y1, ka), n, null, col)
    if (!salta.includes('r')) pz.quad(mat, P(s0, y0, kb), P(s1, y0, kb), P(s1, y1, kb), P(s0, y1, kb), nd, null, col)
    if (!salta.includes('s')) pz.quad(mat, P(s0, y1, ka), P(s1, y1, ka), P(s1, y1, kb), P(s0, y1, kb), SU, null, col)
    if (!salta.includes('g')) pz.quad(mat, P(s0, y0, ka), P(s1, y0, ka), P(s1, y0, kb), P(s0, y0, kb), [0, -1, 0], null, col)
    if (!salta.includes('a')) pz.quad(mat, P(s0, y0, ka), P(s0, y1, ka), P(s0, y1, kb), P(s0, y0, kb), md, null, col)
    if (!salta.includes('b')) pz.quad(mat, P(s1, y0, ka), P(s1, y1, ka), P(s1, y1, kb), P(s1, y0, kb), d, null, col)
  }
  // ── le doghe verticali (porte e persiane, come nelle foto): assi larghe ~10 cm divise da un solco a V ──
  function doghe(mat, m, s0, s1, y0, y1, k, { larga = 0.1, solco = 0.009, fondo = 0.006 } = {}) {
    const { P, n, d } = m
    if (!ricco) { pz.quad(mat, P(s0, y0, k), P(s1, y0, k), P(s1, y1, k), P(s0, y1, k), n); return }
    const nd = Math.max(1, Math.round((s1 - s0) / larga)), w = (s1 - s0) / nd
    const nA = norm([n[0] * solco / 2 + d[0] * fondo, 0, n[2] * solco / 2 + d[2] * fondo]), nB = norm([n[0] * solco / 2 - d[0] * fondo, 0, n[2] * solco / 2 - d[2] * fondo])
    for (let i = 0; i < nd; i++) {
      const a = s0 + i * w + (i ? solco / 2 : 0), b = s0 + (i + 1) * w - (i < nd - 1 ? solco / 2 : 0)
      pz.quad(mat, P(a, y0, k), P(b, y0, k), P(b, y1, k), P(a, y1, k), n)
      if (i < nd - 1) {
        const m0 = b + solco / 2, c = b + solco
        pz.quad(mat, P(b, y0, k), P(m0, y0, k + fondo), P(m0, y1, k + fondo), P(b, y1, k), nA)
        pz.quad(mat, P(m0, y0, k + fondo), P(c, y0, k), P(c, y1, k), P(m0, y1, k + fondo), nB)
      }
    }
  }
  // un'anta a doghe con lo spessore: davanti in k, dietro in k + sp
  function anta(mat, m, s0, s1, y0, y1, k, sp, opz = {}) {
    doghe(mat, m, s0, s1, y0, y1, k, opz)
    blocco(mat, m, s0, s1, y0, y1, k, k + sp, { salta: 'fr' })
  }

  // ── un muro dritto. lato: d (la faccia esterna guarda verso −v), r (+v), o (−u), e (+u); fisso = la u o la v della
  // faccia esterna; da → a = dove comincia e finisce (u per d e r, v per o ed e); cima(t) = l'altezza in cima, colmo = la
  // t dove la cima fa la punta (i timpani) ──
  function parete({ lato, fisso, da, a, sp = 0.3, cima, colmo = null, aperture = [], persiane = false }) {
    const lungo = lato === 'd' || lato === 'r'
    // (A e B a terra, con «fuori» a destra andando da A a B)
    const tA = lato === 'd' || lato === 'e' ? da : a, tB = tA === da ? a : da
    const pt = (t) => { const p = lungo ? T.p(t, 0, fisso) : T.p(fisso, 0, t); return [p[0], p[2]] }
    const s = (t) => Math.abs(t - tA)
    const L = Math.abs(a - da)
    const alto = typeof cima === 'function' ? cima : () => cima
    const cime = [tB, ...(colmo !== null && colmo > Math.min(da, a) && colmo < Math.max(da, a) ? [colmo] : []), tA]
    const profilo = [[0, -0.3], [L, -0.3], ...cime.map((t) => [s(t), alto(t)])]
    const aps = aperture.map((x) => {
      const s0 = Math.min(s(x.t0), s(x.t1)), s1 = Math.max(s(x.t0), s(x.t1))
      const tondo = x.tipo === 'lunetta' || x.tipo === 'arco'
      return { a: x, s0, s1, contorno: tondo ? arco(s0, s1, x.y0, x.y1) : rettangolo(s0, s1, x.y0, x.y1) }
    })
    const m = muro(pz, { A: pt(tA), B: pt(tB), fuori: 1, spessore: sp, profilo, aperture: aps, mat: 'pMuro', matDentro: 'pDentro', matSguincio: 'pMuro' })
    for (const x of aps) riempi(m, x, sp, persiane)
    return m
  }

  // ── dentro un'apertura: il telaio, il vetro (la sera alcuni si accendono) col montante, le porte a doghe, il davanzale
  // in mattoni a coltello, le persiane a doghe aperte contro il muro ──
  function riempi(m, { a, s0, s1, contorno }, sp, persiane) {
    if (a.tipo === 'arco' || a.tipo === 'vano') return
    const { P, n, d } = m
    const TEL = 0.065, kT = Math.min(0.1, sp * 0.35), kV = kT + 0.045
    const dentro = stringi(contorno, TEL)
    // il telaio: la cornice davanti, il suo spessore verso il vetro
    pz.piano('pPorta', contorno, [dentro], (s, y) => P(s, y, kT), n)
    sguinci(pz, P, d, dentro, kT, kV + 0.02, 'pPorta')
    const xs = dentro.map((q) => q[0]), ys = dentro.map((q) => q[1])
    const i0 = Math.min(...xs), i1 = Math.max(...xs), j0 = Math.min(...ys), j1 = Math.max(...ys)
    if (a.tipo === 'porta' || a.tipo === 'portone') {
      // una o due ante a doghe verticali, con la traversa all'altezza della maniglia
      const nAnte = i1 - i0 > 1.15 ? 2 : 1, w = (i1 - i0) / nAnte
      for (let k = 0; k < nAnte; k++) {
        const sa = i0 + k * w + (k ? 0.004 : 0), sb = i0 + (k + 1) * w - (k < nAnte - 1 ? 0.004 : 0)
        doghe('pPorta', m, sa, sb, j0, j1, kT + 0.02, { larga: a.tipo === 'portone' ? 0.13 : 0.1 })
        const yt = Math.min(j1 - 0.3, 1.05)
        blocco('pPorta', m, sa + 0.02, sb - 0.02, yt, yt + 0.12, kT + 0.004, kT + 0.02, { salta: 'r' })
      }
      return
    }
    const accesa = a.accesa ?? caso() < 0.5
    pz.piano(accesa ? 'vetroAcceso' : 'vetro', dentro, [], (s, y) => P(s, y, kV), n)
    // il montante in mezzo: due ante
    if (i1 - i0 > 0.7) blocco('pPorta', m, (i0 + i1) / 2 - 0.035, (i0 + i1) / 2 + 0.035, j0, j1, kT + 0.01, kV, { salta: 'r' })
    if (a.y0 > 0.3) {
      // il davanzale: mattoni a coltello (un corso di teste da 6,5 cm), sporge di 6 cm
      const sa = s0 - 0.06, sb = s1 + 0.06, nM = ricco ? Math.max(2, Math.round((sb - sa) / 0.065)) : 1, w = (sb - sa) / nM
      for (let k = 0; k < nM; k++) {
        const v = 0.85 + caso() * 0.25
        blocco('pDavanzale', m, sa + k * w + 0.004, sa + (k + 1) * w - 0.004, a.y0 - 0.075, a.y0, -0.06, sp * 0.5, { salta: 'r', col: [v, v * (0.96 + caso() * 0.06), v * (0.93 + caso() * 0.1), 1] })
      }
      blocco('pMalta', m, sa, sb, a.y0 - 0.075, a.y0 - 0.002, -0.054, sp * 0.5, { salta: 'rsg' })
    }
    if (persiane && a.tipo === 'finestra') {
      // le persiane aperte contro il muro: ante a doghe da 3,5 cm, due per finestra
      const w = (s1 - s0) / 2
      for (const [p0, p1] of [[s0 - w, s0 - 0.01], [s1 + 0.01, s1 + w]]) anta('pPersiana', m, p0, p1, a.y0 + 0.01, a.y1 - 0.01, -0.045, 0.035, { larga: 0.09 })
    }
  }

  // ── i mattoni a corsi (pilastri e spigoli): ogni corso è alto 6,5 cm, malta chiara rientrata di 7 mm sotto, giunti
  // verticali sfalsati di mezzo mattone; il colore cambia un poco da un mattone all'altro. fasce: altezze dove due
  // corsi sporgono di 3,5 cm (la cornice al solaio) ──
  const CORSO = 0.065, MALTA = 0.011, RIENTRO = 0.007, MATTONE = 0.25
  function pilastro(u0, u1, v0, v1, y1, { fasce = [] } = {}) {
    u0 -= 0.02; u1 += 0.02; v0 -= 0.02; v1 += 0.02 // (2 cm fuori dal muro, così non si pesta con l'intonaco)
    if (!ricco) { pz.scatola('pMattone', T, u0, u1, 0, y1, v0, v1, { senza: 'g' }); return }
    // le quattro facce di un rettangolo allargato di e: [da, a, fuori], in giro
    const facce = (e) => [
      [[u0 - e, v0 - e], [u1 + e, v0 - e], [0, -1]], [[u1 + e, v0 - e], [u1 + e, v1 + e], [1, 0]],
      [[u1 + e, v1 + e], [u0 - e, v1 + e], [0, 1]], [[u0 - e, v1 + e], [u0 - e, v0 - e], [-1, 0]],
    ]
    // lo scalino orizzontale fra due rettangoli (e > e2), a quota y, che guarda in su o in giù
    const scalino = (e, e2, y, nn) => { const A = facce(e), B = facce(e2); for (let f = 0; f < 4; f++) pz.quad('pMattone', T.p(A[f][0][0], y, A[f][0][1]), T.p(A[f][1][0], y, A[f][1][1]), T.p(B[f][1][0], y, B[f][1][1]), T.p(B[f][0][0], y, B[f][0][1]), nn, null, [0.82, 0.8, 0.78, 1]) }
    const sporge = (y) => (fasce.some((f) => y >= f - 0.001 && y < f + 2 * CORSO - 0.001) ? 0.035 : 0)
    const nCorsi = Math.ceil((y1 - 0.004) / CORSO)
    for (let c = 0; c < nCorsi; c++) {
      const y = c * CORSO, ultimo = c === nCorsi - 1
      const ym = ultimo ? y1 : y + CORSO - MALTA, yt = ultimo ? y1 : y + CORSO
      const e = sporge(y), eSu = ultimo ? e : sporge(y + CORSO), eM = Math.min(e, eSu) - RIENTRO
      const sfasa = (c % 2) * MATTONE / 2
      for (const [p, q, [du, dv]] of facce(e)) {
        const nn = T.d(du, 0, dv), L = Math.hypot(q[0] - p[0], q[1] - p[1])
        const at = (t, yy) => T.p(p[0] + ((q[0] - p[0]) * t) / L, yy, p[1] + ((q[1] - p[1]) * t) / L)
        // i mattoni del corso, coi giunti verticali (malta, a filo)
        let t = 0, passo = MATTONE - sfasa || MATTONE
        while (t < L - 0.001) {
          const t1 = Math.min(L, t + passo), tg = t1 < L ? t1 - 0.01 : t1
          const v = 0.8 + caso() * 0.32
          pz.quad('pMattone', at(t, y), at(tg, y), at(tg, ym), at(t, ym), nn, null, [v, v * (0.95 + caso() * 0.08), v * (0.9 + caso() * 0.14), 1])
          if (t1 < L) pz.quad('pMalta', at(tg, y), at(t1, y), at(t1, ym), at(tg, ym), nn)
          t = t1; passo = MATTONE
        }
      }
      if (ultimo) break
      // la malta orizzontale, rientrata, con lo scalino sopra il mattone e quello sotto il mattone dopo
      for (const [p, q, [du, dv]] of facce(eM)) pz.quad('pMalta', T.p(p[0], ym, p[1]), T.p(q[0], ym, q[1]), T.p(q[0], yt, q[1]), T.p(p[0], yt, p[1]), T.d(du, 0, dv))
      scalino(e, eM, ym, SU)
      scalino(eSu, eM, yt, [0, -1, 0])
    }
    const top = facce(sporge(y1 - 0.01))
    pz.quad('pMattone', T.p(top[0][0][0], y1, top[0][0][1]), T.p(top[1][0][0], y1, top[1][0][1]), T.p(top[2][0][0], y1, top[2][0][1]), T.p(top[3][0][0], y1, top[3][0][1]), SU)
  }

  // ── la matrice di un coppo (righe: asse x, asse y, asse z, posto; come le vuole Babylon) ──
  const matrice = (X, Y, Z, O) => [X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, O[0], O[1], O[2], 1]
  const tinta = () => { const v = 0.8 + caso() * 0.34; return [v * (1.02 + caso() * 0.06), v * (0.96 + caso() * 0.06), v * (0.9 + caso() * 0.1), 1] }

  // ── un tetto a due falde col colmo lungo u: dalla u0 alla u1, gronde sopra le facce v0 e v1, colmo in vc a quota yc
  // (il sotto del tetto). Sporgenze: og0 e og1 sui timpani, ov0 e ov1 in gronda. Sopra la tavola (sp) i coppi a corsi,
  // il colmo a mezzo tondo, sotto la gronda la grondaia. evita(u, s, falda): niente coppi lì (sotto i pannelli) ──
  function tetto({ u0, u1, v0, v1, vc, yc, tan, og0 = 0.4, og1 = 0.4, ov0 = 0.55, ov1 = 0.55, sp = 0.22, muri = [v0, v1], evita = null }) {
    const y = (v) => yc - Math.abs(v - vc) * tan
    const U0 = u0 - og0, U1 = u1 + og1, pend = Math.atan(tan)
    const uDir = T.d(1, 0, 0)
    for (const [ve, segno, vMuro, falda] of [[v0 - ov0, -1, muri[0], 0], [v1 + ov1, 1, muri[1], 1]]) {
      const su = norm(T.d(0, Math.cos(pend), segno * Math.sin(pend)))
      // (con i coppi sopra, la tavola resta sotto di un centimetro: si vede solo dove i coppi non arrivano)
      const sotto = conCoppi ? 0.01 : 0
      pz.quad('pTetto', T.p(U0, y(ve) + sp - sotto, ve), T.p(U1, y(ve) + sp - sotto, ve), T.p(U1, yc + sp - sotto, vc), T.p(U0, yc + sp - sotto, vc), su)
      pz.quad('pSotto', T.p(U0, y(ve), ve), T.p(U1, y(ve), ve), T.p(U1, yc, vc), T.p(U0, yc, vc), [-su[0], -su[1], -su[2]])
      // i bordi: lungo la gronda e sulle due teste
      pz.quad('pFascia', T.p(U0, y(ve), ve), T.p(U1, y(ve), ve), T.p(U1, y(ve) + sp, ve), T.p(U0, y(ve) + sp, ve), T.d(0, 0, segno))
      for (const [u, verso] of [[U0, -1], [U1, 1]]) pz.quad('pFascia', T.p(u, y(ve), ve), T.p(u, yc, vc), T.p(u, yc + sp, vc), T.p(u, y(ve) + sp, ve), T.d(verso, 0, 0))
      // i coppi: corsi dalla gronda al colmo, coppi da un timpano all'altro
      if (conCoppi) {
        const basso = T.p(0, y(ve) + sp, ve), alto = T.p(0, yc + sp, vc)
        const Ls = Math.hypot(...sub(alto, basso)), Z = norm(sub(alto, basso))
        const X = croce(su, Z), dritto = punto(X, uDir) > 0
        const nU = Math.max(1, Math.round((U1 - U0) / COPPO.P)), nS = Math.max(1, Math.ceil(Ls / COPPO.C))
        const sx = (U1 - U0) / nU / COPPO.P, sz = Ls / nS / COPPO.C
        const Xs = X.map((v) => v * sx), Zs = Z.map((v) => v * sz)
        for (let i = 0; i < nS; i++) for (let k = 0; k < nU; k++) {
          const s = (i * Ls) / nS, u = U0 + (dritto ? k : k + 1) * (U1 - U0) / nU
          if (evita && evita(U0 + (k + 0.5) * (U1 - U0) / nU, s + Ls / nS / 2, falda)) continue
          const o = T.p(u, y(ve) + sp, ve)
          istanzeCoppi.push([matrice(Xs, su, Zs, [o[0] + Z[0] * s, o[1] + Z[1] * s, o[2] + Z[2] * s]), tinta()])
        }
      }
      // la grondaia a mezzo tondo sotto il bordo, con le due teste chiuse
      grondaia(U0, U1, ve, y(ve), segno, vMuro, u0, u1)
    }
    // il colmo: coppi a mezzo tondo da un timpano all'altro (senza coppi: una trave tonda liscia)
    if (conCoppi) {
      const nC = Math.max(1, Math.ceil((U1 - U0) / COLMO.L)), sz = (U1 - U0) / nC / COLMO.L
      const Z = uDir, X = croce(SU, Z)
      for (let i = 0; i < nC; i++) { const o = T.p(U0 + (i * (U1 - U0)) / nC, yc + sp, vc); istanzeColmi.push([matrice(X, SU, Z.map((v) => v * sz), o), tinta()]) }
    } else pz.tubo('pColmo', T.p(U0, yc + sp + 0.02, vc), T.p(U1, yc + sp + 0.02, vc), 0.12, 0.12, null, { chiudi: true })
    return y
  }

  // ── la grondaia: mezzo tondo da 7,5 cm di raggio, lamiera da 4 mm, appesa sotto il bordo della falda ──
  function grondaia(U0, U1, ve, yE, segno, vMuro, uA, uB) {
    const r = 0.075, ri = r - 0.004, oc = 0.03, hc = -0.02
    const nA = Math.ceil(lati(r, 16) / 2)
    const prof = []
    for (let k = 0; k <= nA; k++) { const g = Math.PI + (Math.PI * k) / nA; prof.push([oc + Math.cos(g) * r, hc + Math.sin(g) * r]) }
    for (let k = nA; k >= 0; k--) { const g = Math.PI + (Math.PI * k) / nA; prof.push([oc + Math.cos(g) * ri, hc + Math.sin(g) * ri]) }
    const punto3 = (u, [o, h]) => T.p(u, yE + h, ve + segno * o)
    pz.superficie('gronda', [prof.map((q) => punto3(U0, q)), prof.map((q) => punto3(U1, q))], { giro: true })
    const mezzo = []
    for (let k = 0; k <= nA; k++) { const g = Math.PI + (Math.PI * k) / nA; mezzo.push([oc + Math.cos(g) * r, hc + Math.sin(g) * r]) }
    for (const [u, verso] of [[U0, -1], [U1, 1]]) pz.piano('gronda', mezzo, [], (o, h) => punto3(u, [o, h]), T.d(verso, 0, 0))
    gronde.push({ ve, yFondo: yE + hc - r, segno, vMuro, uA, uB, oc })
  }
  // ── un pluviale: Ø 8 cm, dal fondo della grondaia scende, piega verso il muro, corre giù a 6 cm dal muro e finisce
  // con la scarpa. Le pieghe sono archi lisci, le fascette ogni due metri ──
  function pluviale(g, u) {
    const out = (o) => g.vMuro + g.segno * o
    const pts = smussa([
      T.p(u, g.yFondo + 0.03, g.ve + g.segno * g.oc), T.p(u, g.yFondo - 0.16, g.ve + g.segno * g.oc),
      T.p(u, g.yFondo - 0.5, out(0.07)), T.p(u, 0.34, out(0.07)), T.p(u, 0.1, out(0.26)),
    ], 0.14)
    pz.corpo('gronda', pts, () => [0.04, 0.04], { per: 1 })
    for (let y = g.yFondo - 0.9; y > 0.6; y -= 2) pz.tubo('gronda', T.p(u, y, out(0.07)), T.p(u, y + 0.025, out(0.07)), 0.046, 0.046, null, { chiudi: true })
  }

  // ═══════════════ LA CASA ═══════════════
  // corpo centrale: u da U(12058) a U(13658) (16,00 m), v da V(15721) (il fronte del portico) a V(17401) (17,80 m)
  const cu0 = U(12058), cu1 = U(13658), cv0 = V(15721), cv1 = V(17401), cvc = (cv0 + cv1) / 2
  const cyc = A.grondaCentro + ((cv1 - cv0) / 2) * TAN
  const yC = tetto({ u0: cu0, u1: cu1, v0: cv0, v1: cv1, vc: cvc, yc: cyc, tan: TAN, ov0: 0.6, ov1: 0.6 })
  // il fronte del portico: tre arcate fra i quattro pilastri da 50 × 50 (12068, 12583, 13083, 13598)
  parete({
    lato: 'd', fisso: cv0, da: cu0, a: cu1, sp: 0.5, cima: A.grondaCentro,
    aperture: [ap(U(12118), U(12583), 0, A.imposta, 'arco'), ap(U(12633), U(13083), 0, A.imposta, 'arco'), ap(U(13133), U(13598), 0, A.imposta, 'arco')],
  })
  for (const [x0, x1] of [[12058, 12118], [12583, 12633], [13083, 13133], [13598, 13658]]) pilastro(U(x0), U(x1), cv0, V(15771), A.imposta)
  // i fianchi: timpani pieni fino al colmo; sotto il portico l'arco laterale, dal pilastro (15771) alla spalla (16181)
  for (const [lato, fisso] of [['o', cu0], ['e', cu1]]) {
    parete({ lato, fisso, da: cv0, a: cv1, sp: 0.4, cima: yC, colmo: cvc, aperture: [ap(V(15771), V(16181), 0, A.imposta, 'arco')] })
  }
  // le spalle in fondo agli archi laterali (70 cm, fino al tetto) con il pilastro in mattoni fino all'imposta
  for (const [x0, x1] of [[12058, 12128], [13588, 13658]]) {
    const ua = U(x0) + (x0 === 12058 ? 0.01 : 0), ub = U(x1) - (x0 === 12058 ? 0 : 0.01)
    pz.scatola('pMuro', T, ua, ub, 0, yC(V(16181)), V(16181) + 0.01, V(16341), { senza: 'g' })
    pilastro(U(x0), U(x1), V(16181), V(16181) + 0.5, A.imposta)
  }
  // la facciata sotto il portico (16341): finestra, portone, finestra al piano terra; sopra, il piano primo è aperto
  // sul portico (nel CAD lì non c'è muro)
  parete({
    lato: 'd', fisso: V(16341), da: U(12128), a: U(13588), sp: 0.3, cima: A.solaio - 0.25,
    aperture: [ap(U(12208), U(12508), 1.0, 2.5), ap(U(12704), U(13012), 0, 2.6, 'portone'), ap(U(13208), U(13508), 1.0, 2.5)],
  })
  pz.scatola('pSolaio', T, cu0 + 0.4, cu1 - 0.4, A.solaio - 0.25, A.solaio, V(16341) - 0.02, cv1 - 0.3)
  luci.push({ p: T.p(0, 2.72, V(16341) - 0.22) })
  // il pavimento del portico, in cotto: arriva fino al filo dei pilastri (copre le soglie degli archi), a filo col
  // marciapiede
  pz.scatola('pCotto', T, cu0 + 0.01, cu1 - 0.01, 0, MARCIAPIEDE.alto, cv0 + 0.01, V(16341), { senza: 'g' })
  // il retro (17401): finestra, portone da 4,08 m, finestra; sopra tre finestre da 3 m
  parete({
    lato: 'r', fisso: cv1, da: cu0, a: cu1, sp: 0.3, cima: A.grondaCentro, persiane: false,
    aperture: [
      ap(U(12208), U(12508), 1.0, 2.6), ap(U(12654), U(13062), 0, 3.0, 'portone'), ap(U(13208), U(13508), 1.0, 2.6),
      ap(U(16644 - P1), U(16944 - P1), 4.2, 5.5), ap(U(17144 - P1), U(17444 - P1), 4.2, 5.5), ap(U(17644 - P1), U(17944 - P1), 4.2, 5.5),
    ],
  })
  // gli spigoli del retro in mattoni (i pilastri 12068 e 13598, a tutta altezza)
  for (const [x0, x1] of [[12058, 12118], [13598, 13658]]) pilastro(U(x0), U(x1), V(17341), cv1, A.grondaCentro - 0.05)
  for (const g of gronde.splice(0)) for (const u of [g.uA + 0.3, g.uB - 0.3]) pluviale(g, u)

  // l'ala ovest: u da U(11458) a U(12058) (6,00 m), v da V(16296) a V(17296) (10,00 m), due piani
  {
    const u0 = U(11458), u1 = cu0, v0 = V(16296), v1 = V(17296), vc = (v0 + v1) / 2, h = A.grondaOvest
    const y = tetto({ u0, u1, v0, v1, vc, yc: h + ((v1 - v0) / 2) * TAN, tan: TAN, og1: 0 })
    parete({
      lato: 'd', fisso: v0, da: u0, a: u1, sp: 0.4, cima: h, persiane: true,
      aperture: [fPT(U(11578), U(11698)), porta(U(11810), U(11938)), fP1(U(16014 - P1), U(16134 - P1)), fP1(U(16254 - P1), U(16374 - P1))],
    })
    parete({
      lato: 'o', fisso: u0, da: v0, a: v1, sp: 0.4, cima: y, colmo: vc, persiane: true,
      aperture: [fPT(V(16746), V(16846)), porta(V(17016), V(17126)), fP1(V(16746), V(16846))],
    })
    parete({
      lato: 'r', fisso: v1, da: u0, a: u1, sp: 0.4, cima: h, persiane: true,
      aperture: [fPT(U(11818), U(11938)), fP1(U(16014 - P1), U(16134 - P1)), fP1(U(16254 - P1), U(16374 - P1))],
    })
    // gli spigoli in mattoni (le foto) sui pilastri del CAD (11488), con la cornice al solaio
    for (const [va, vb] of [[v0, v0 + 0.5], [v1 - 0.5, v1]]) pilastro(u0, u0 + 0.5, va, vb, h - 0.04, { fasce: [A.solaio - 0.1] })
    luci.push({ p: T.p((U(11810) + U(11938)) / 2 - 0.95, 2.65, v0 - 0.22) })
    for (const g of gronde.splice(0)) for (const u of [g.uA + 0.25, g.uB - 0.3]) pluviale(g, u)
  }

  // l'ala est: u da U(13658) a U(14258), v da V(16296) a V(17296), un piano
  {
    const u0 = cu1, u1 = U(14258), v0 = V(16296), v1 = V(17296), vc = (v0 + v1) / 2, h = A.grondaEst
    const y = tetto({ u0, u1, v0, v1, vc, yc: h + ((v1 - v0) / 2) * TAN, tan: TAN, og0: 0 })
    parete({ lato: 'd', fisso: v0, da: u0, a: u1, sp: 0.4, cima: h, persiane: true, aperture: [porta(U(13778), U(13906)), fPT(U(14018), U(14138))] })
    parete({ lato: 'e', fisso: u1, da: v0, a: v1, sp: 0.4, cima: y, colmo: vc, persiane: true, aperture: [fPT(V(16746), V(16846)), porta(V(17021), V(17121))] })
    parete({ lato: 'r', fisso: v1, da: u0, a: u1, sp: 0.4, cima: h, persiane: true, aperture: [fPT(U(13778), U(13898))] })
    luci.push({ p: T.p((U(13778) + U(13906)) / 2 + 0.95, 2.65, v0 - 0.22) })
    for (const g of gronde.splice(0)) for (const u of [g.uA + 0.3, g.uB - 0.25]) pluviale(g, u)
  }

  // ═══════════════ LA RIMESSA AGRICOLA ═══════════════
  // pianta: u da UR(19936) a UR(21536) (16,00 m), v da VR(16536) (verso i campi) a VR(17536) (verso la casa), muri da 20
  {
    const u0 = UR(19936), u1 = UR(21536), v0 = VR(16536), v1 = VR(17536)
    const vc = v1 - RIMESSA.dalNord
    const pend = Math.atan(RIMESSA.tan), cs = Math.cos(pend), sn = Math.sin(pend)
    // i pannelli fotovoltaici sulla falda verso i campi: dieci per tre, in verticale (1,00 × 1,65 m), al centro della
    // falda e a un metro dalla gronda, come nella foto dai campi
    const PV = { n: 10, file: 3, w: 1.0, h: 1.65, gap: 0.02, daGronda: 1.0 }
    const largoPV = PV.n * PV.w + (PV.n - 1) * PV.gap, altoPV = PV.file * PV.h + (PV.file - 1) * PV.gap
    const uPV = (u0 + u1) / 2 - largoPV / 2
    const sotto = (u, s, falda) => falda === 0 && u > uPV - 0.05 && u < uPV + largoPV + 0.05 && s > PV.daGronda - 0.1 && s < PV.daGronda + altoPV + 0.25
    const y = tetto({ u0, u1, v0, v1, vc, yc: RIMESSA.colmo, tan: RIMESSA.tan, og0: 0.3, og1: 0.3, ov0: 0.5, ov1: 0.6, sp: 0.21, evita: sotto })
    // le finestre ad arco: i vuoti da 1,50 m nei muri del CAD
    const lunetta = (t0, t1) => ap(t0, t1, 1.6, 2.4, 'lunetta', { accesa: false })
    parete({ lato: 'd', fisso: v0, da: u0, a: u1, sp: 0.2, cima: y(v0), aperture: [lunetta(UR(20154), UR(20304)), lunetta(UR(20661), UR(20811)), lunetta(UR(21168), UR(21318))] })
    for (const [lato, fisso] of [['o', u0], ['e', u1]]) {
      parete({ lato, fisso, da: v0, a: v1, sp: 0.2, cima: y, colmo: vc, aperture: [lunetta(VR(16766), VR(16916)), ap(VR(17146), VR(17446), 0, 2.8, 'vano')] })
    }
    // verso la casa è aperta: quattro pilastri da 40 × 40 e la trave sopra
    parete({
      lato: 'r', fisso: v1, da: u0, a: u1, sp: 0.4, cima: y(v1),
      aperture: [ap(UR(19996), UR(20463), 0, 3.45, 'vano'), ap(UR(20503), UR(20969), 0, 3.45, 'vano'), ap(UR(21009), UR(21476), 0, 3.45, 'vano')],
    })
    // il pavimento: a filo col marciapiede, fin sotto i vani (copre le soglie)
    pz.scatola('pDentro', T, u0 + 0.01, u1 - 0.01, 0, MARCIAPIEDE.alto, v0 + 0.01, v1 - 0.01, { senza: 'g' })
    // i pannelli: vetro coi telai di alluminio, 12 cm sopra la tavola (sopra i coppi), sui loro binari
    const ve = v0 - 0.5, yE = y(ve) + 0.21
    const su = norm(T.d(0, cs, -sn))
    const S = (u, s, h) => T.p(u, yE + s * sn + h * cs, ve + s * cs - h * sn)
    const H0 = 0.12, SPV = 0.04, BORDO = 0.03
    for (let f = 0; f < PV.file; f++) for (let k = 0; k < PV.n; k++) {
      const uA = uPV + k * (PV.w + PV.gap), uB = uA + PV.w
      const sA = PV.daGronda + f * (PV.h + PV.gap), sB = sA + PV.h
      const h1 = H0 + SPV
      // il vetro con le celle, dentro il telaio
      pz.quad('pannello', S(uA + BORDO, sA + BORDO, h1 - 0.004), S(uB - BORDO, sA + BORDO, h1 - 0.004), S(uB - BORDO, sB - BORDO, h1 - 0.004), S(uA + BORDO, sB - BORDO, h1 - 0.004), su, [[0, 1], [1, 1], [1, 0], [0, 0]])
      // il telaio: le quattro cornici sopra, il fianco tutto attorno
      const cornice = [[[uA, sA], [uB, sA], [uB - BORDO, sA + BORDO], [uA + BORDO, sA + BORDO]], [[uB, sA], [uB, sB], [uB - BORDO, sB - BORDO], [uB - BORDO, sA + BORDO]], [[uB, sB], [uA, sB], [uA + BORDO, sB - BORDO], [uB - BORDO, sB - BORDO]], [[uA, sB], [uA, sA], [uA + BORDO, sA + BORDO], [uA + BORDO, sB - BORDO]]]
      for (const c of cornice) pz.quad('telaioChiaro', S(c[0][0], c[0][1], h1), S(c[1][0], c[1][1], h1), S(c[2][0], c[2][1], h1), S(c[3][0], c[3][1], h1), su)
      const fianchi = [[[uA, sA], [uB, sA], norm(T.d(0, -sn, -cs))], [[uB, sA], [uB, sB], T.d(1, 0, 0)], [[uB, sB], [uA, sB], norm(T.d(0, sn, cs))], [[uA, sB], [uA, sA], T.d(-1, 0, 0)]]
      for (const [p, q, nn] of fianchi) pz.quad('telaioChiaro', S(p[0], p[1], H0), S(q[0], q[1], H0), S(q[0], q[1], h1), S(p[0], p[1], h1), nn)
    }
    // i binari sotto le file, da un capo all'altro
    const giuFalda = norm(T.d(0, -sn, -cs))
    for (let f = 0; f < PV.file; f++) for (const ds of [0.35, PV.h - 0.35]) {
      const s0 = PV.daGronda + f * (PV.h + PV.gap) + ds, ua = uPV - 0.1, ub = uPV + largoPV + 0.1
      pz.quad('telaioChiaro', S(ua, s0 - 0.02, 0), S(ub, s0 - 0.02, 0), S(ub, s0 - 0.02, H0), S(ua, s0 - 0.02, H0), giuFalda)
      pz.quad('telaioChiaro', S(ua, s0 + 0.02, 0), S(ub, s0 + 0.02, 0), S(ub, s0 + 0.02, H0), S(ua, s0 + 0.02, H0), giuFalda.map((v) => -v))
    }
    for (const g of gronde.splice(0)) for (const u of [g.uA + 0.25, g.uB - 0.25]) pluviale(g, u)
  }

  // ═══════════════ IL MARCIAPIEDE ═══════════════
  // attorno a tutti e due i fabbricati: lastre di cemento larghe 1,20 m e lunghe circa due metri, coi giunti, alte 5 cm,
  // col bordo fuori arrotondato (un quarto di tondo liscio da 3 cm)
  for (const imp of Object.values(IMPRONTE_UV)) marciapiede(pz, imp.map(([u, v]) => { const p = T.p(u, 0, v); return [p[0], p[2]] }), ricco)

  return { pz, T, luci, coppi: istanzeCoppi, colmi: istanzeColmi }
}

// ── il marciapiede lungo un contorno (x, z): lastre con i giunti, bordo arrotondato ──
const area2 = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1] }; return a / 2 }
function allarga(p, d) {
  const s = area2(p) > 0 ? 1 : -1
  return p.map((q, i) => {
    const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length]
    const l1 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, l2 = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1
    const n1 = [((q[1] - a[1]) / l1) * s, (-(q[0] - a[0]) / l1) * s], n2 = [((b[1] - q[1]) / l2) * s, (-(b[0] - q[0]) / l2) * s]
    let nx = n1[0] + n2[0], ny = n1[1] + n2[1]
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
    const c = Math.max(0.4, nx * n1[0] + ny * n1[1])
    return [q[0] + (nx * d) / c, q[1] + (ny * d) / c]
  })
}
function marciapiede(pz, impronta, giunti = true) {
  const { largo, alto } = MARCIAPIEDE
  const R = 0.03, GIUNTO = 0.008, PASSO = 2.0, FONDO = -0.06
  const s = area2(impronta) > 0 ? 1 : -1
  // il profilo del bordo: [di quanto fuori dal muro, altezza, normale (fuori, su)]
  const prof = []
  const nT = Math.max(4, Math.round(lati(R, 16) / 4))
  for (let k = 0; k <= nT; k++) { const a = (k / nT) * (Math.PI / 2); prof.push([largo - R + Math.sin(a) * R, alto - R + Math.cos(a) * R, [Math.sin(a), Math.cos(a)]]) }
  prof.push([largo, FONDO, [1, 0]])
  const anelli = prof.map(([o]) => allarga(impronta, o))
  const pieno = allarga(impronta, largo - R)
  const P3 = (q, y) => [q[0], y, q[1]]
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  for (let i = 0; i < impronta.length; i++) {
    const i2 = (i + 1) % impronta.length
    const a = impronta[i], b = impronta[i2]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    const fuori = [((b[1] - a[1]) / L) * s, 0, (-(b[0] - a[0]) / L) * s], lungo = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L]
    const nL = giunti ? Math.max(1, Math.round(L / PASSO)) : 1
    for (let k = 0; k < nL; k++) {
      const t0 = k / nL + (k ? GIUNTO / 2 / L : 0), t1 = (k + 1) / nL - (k < nL - 1 ? GIUNTO / 2 / L : 0)
      const uv = (q) => [q[0], q[1]]
      // il piano
      const qa = lerp(a, b, t0), qb = lerp(a, b, t1), pa = lerp(pieno[i], pieno[i2], t0), pb = lerp(pieno[i], pieno[i2], t1)
      pz.quad('cemento', P3(qa, alto), P3(qb, alto), P3(pb, alto), P3(pa, alto), [0, 1, 0], [uv(qa), uv(qb), uv(pb), uv(pa)])
      // il bordo: il quarto di tondo e il fianco
      for (let r = 0; r < prof.length - 1; r++) {
        const A0 = lerp(anelli[r][i], anelli[r][i2], t0), A1 = lerp(anelli[r][i], anelli[r][i2], t1)
        const B0 = lerp(anelli[r + 1][i], anelli[r + 1][i2], t0), B1 = lerp(anelli[r + 1][i], anelli[r + 1][i2], t1)
        const nA = prof[r][2], nB = prof[r + 1][2]
        const na = norm([fuori[0] * nA[0], nA[1], fuori[2] * nA[0]]), nb = norm([fuori[0] * nB[0], nB[1], fuori[2] * nB[0]])
        pz.quadN('cemento', P3(A0, prof[r][1]), P3(A1, prof[r][1]), P3(B1, prof[r + 1][1]), P3(B0, prof[r + 1][1]), na, na, nb, nb, [[0, 0], [L * (t1 - t0), 0], [L * (t1 - t0), 0.05], [0, 0.05]])
      }
      // le teste delle lastre sui giunti
      for (const [t, verso] of [[t0, -1], [t1, 1]]) {
        if ((verso < 0 && k === 0) || (verso > 0 && k === nL - 1)) continue
        const sez = [P3(lerp(a, b, t), FONDO), P3(lerp(a, b, t), alto), P3(lerp(pieno[i], pieno[i2], t), alto), ...prof.map(([, h], r) => P3(lerp(anelli[r][i], anelli[r][i2], t), h))]
        const nn = lungo.map((v) => v * verso)
        for (let j = 1; j < sez.length - 1; j++) pz.tri('cemento', sez[0], sez[j], sez[j + 1], nn)
      }
    }
  }
}

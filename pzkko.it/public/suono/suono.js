import { strumenti, caso, scegli } from './voci.js'

const root = document.documentElement
const luce = (k, d = 0) => {
  const l = window.pzkkoPagina?.luci
  const v = l && k in l ? Number(l[k]) : parseFloat(root.style.getPropertyValue('--' + k))
  return Number.isFinite(v) ? v : d
}
const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const liscia = (x) => { x = limita(x); return x * x * (3 - 2 * x) }
const ROMA = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short', month: 'numeric', day: 'numeric', hourCycle: 'h23' })
const mantova = (ms) => {
  const p = {}
  for (const x of ROMA.formatToParts(new Date(ms))) p[x.type] = x.value
  return { ora: (+p.hour % 24) + +p.minute / 60 + +p.second / 3600, mese: +p.month, giorno: +p.day, domenica: p.weekday === 'Sun' }
}
const TRAFFICO = [0.12, 0.08, 0.06, 0.06, 0.1, 0.25, 0.5, 0.9, 1, 0.85, 0.75, 0.8, 0.85, 0.65, 0.7, 0.8, 0.85, 0.95, 1, 0.9, 0.65, 0.5, 0.35, 0.2]
const CLIMA = [2.5, 4.5, 9, 13.5, 18.5, 22.5, 25, 24.5, 20, 14, 8, 3.5]

export function accendi(c) {
  const P = window.pzkkoSuono, pagina = () => window.pzkkoPagina
  const V = strumenti(c), { filtro, guadagno, fila } = V
  const telefono = matchMedia('(max-width:899px)').matches, W = telefono ? 0.95 : 2.048

  const uscita = guadagno(0), comp = c.createDynamicsCompressor(), ovatta = filtro('lowpass', 18000, 0.5)
  for (const [k, v] of Object.entries({ threshold: -14, knee: 10, ratio: 4, attack: 0.008, release: 0.3 })) comp[k].value = v
  fila(ovatta, comp, uscita, c.destination)
  const mix = guadagno(1), mandata = guadagno(1)
  mix.connect(ovatta)
  fila(mandata, V.eco(), guadagno(0.55), ovatta)

  const L = { x: W / 2, y: 1.5, z: 2.6 }
  const parete = document.querySelector('.parete'), base = { y: 0, w: 1, h: 1 }
  const rileggi = () => {
    if (!parete || root.classList.contains('scena3d')) return
    const r = parete.getBoundingClientRect()
    base.y = r.top + scrollY; base.w = r.width || 1; base.h = r.height || 1
  }
  rileggi()
  addEventListener('resize', rileggi)
  const fin = { y: scrollY, w: innerWidth, h: innerHeight }
  addEventListener('scroll', () => { fin.y = scrollY }, { passive: true })
  addEventListener('resize', () => { fin.y = scrollY; fin.w = innerWidth; fin.h = innerHeight })
  const altezza = () => base.h / (base.w / W)
  const ascolta = () => {
    const h = altezza()
    L.x = W / 2; L.y = limita(h - (fin.y + fin.h / 2 - base.y) / (base.w / W), 0.4, h + 0.6); L.z = 2.6
  }
  const posti = () => {
    const h = altezza()
    return {
      h,
      insegna: [W / 2, h + 0.45, 0.25],
      split: [W * 0.8, h + 3.2, 0.4], pluviale: [-0.5, 0.2, 0.15],
      strada: 4.4,
    }
  }
  const dove = posti()
  const meteo = () => {
    return { pioggia: 0, neve: 0, nebbia: 0, bagnato: window.pzkkoScelte?.meteo === 'vero' ? 0.4 : 0.15, vento: 0.3, dati: null }
  }

  const punto = ({ eco = 0.15, vetro = false } = {}) => {
    const v = { ing: guadagno(1), g: guadagno(0), f: filtro('lowpass', vetro ? 3000 : 18000), p: c.createStereoPanner(), vetro, ultimo: null }
    v.e = guadagno(eco)
    fila(v.ing, v.g, v.f, v.p, mix); fila(v.ing, v.e, mandata)
    return v
  }
  const metti = (v, x, y, z, { ref = 1, ruolo = 1, max = 1.5, subito = false } = {}) => {
    const dx = x - L.x, d = Math.max(0.05, Math.hypot(dx, y - L.y, z - L.z))
    const g = Math.min(max, (ref / d) ** ruolo), pan = limita(dx / (d + 0.4), -0.92, 0.92), lp = (v.vetro ? 3000 : 18000) / (1 + d / 30)
    if (subito) { v.g.gain.value = g; v.p.pan.value = pan; v.f.frequency.value = lp; return d }
    const u = v.ultimo
    if (u && Math.abs(u[0] - g) <= 0.003 * g + 1e-5 && Math.abs(u[1] - pan) < 0.01) return d
    v.ultimo = [g, pan]
    const t = c.currentTime
    v.g.gain.setTargetAtTime(g, t, 0.05); v.p.pan.setTargetAtTime(pan, t, 0.05); v.f.frequency.setTargetAtTime(lp, t, 0.1)
    return d
  }
  const stacca = (nodi, vita) => setTimeout(() => { for (const n of nodi) n.disconnect() }, vita * 1000)
  const da = (x, y, z, opz = {}) => { const v = punto(opz); metti(v, x, y, z, { ...opz, subito: true }); stacca([v.p, v.e], opz.vita ?? 30); return v.ing }
  const lontano = (lato = 0, { eco = 0.7, lp = 2200, a = 1, vita = 30 } = {}) => {
    const g = guadagno(a), p = c.createStereoPanner(), e = guadagno(eco)
    p.pan.value = lato; fila(g, filtro('lowpass', lp), p, mix); fila(g, e, mandata)
    if (vita) stacca([p, e], vita)
    return g
  }
  let px = 0.5
  addEventListener('pointermove', (e) => { px = e.clientX / innerWidth }, { passive: true })
  const qui = (a = 1) => { const g = guadagno(a), p = c.createStereoPanner(), e = guadagno(0.06); p.pan.value = limita(px * 1.4 - 0.7, -0.7, 0.7); fila(g, p, mix); fila(g, e, mandata); stacca([p, e], 5); return g }

  const strato = (buf, dest, { rate = 1 } = {}, ...filtri) => { const g = guadagno(0), s = V.fonte(buf, c.currentTime, { rate }); fila(s, ...filtri, g, dest); return { g: g.gain, s } }
  const citta = strato(V.R.marrone, mix, {}, filtro('lowpass', 320), filtro('highpass', 30)).g
  const sibilo = strato(V.R.rosa, mix, {}, filtro('bandpass', 1300, 0.5)).g
  const vSplit = punto({ eco: 0.1 }), split = V.split(vSplit.ing)
  const vNeon = punto({ eco: 0.05 }), neon = V.ronzio(vNeon.ing)
  split.g.setTargetAtTime(0.12, c.currentTime, 2)

  let fPrima = 1
  const insegna = (t) => {
    const ins = luce('insegna'), f = ins > 0 ? luce('f-insegna', 1) : 0
    neon.ronza.setTargetAtTime(ins > 0 ? 0.06 * (0.55 + 0.45 * f) : 0, t, 0.03)
    neon.sfrigola.setTargetAtTime(ins > 0 ? 0.01 * f + (f > 0.05 && f < 0.85 ? 0.025 : 0) : 0, t, 0.015)
    if (ins > 0 && Math.abs(f - fPrima) > 0.3) V.scintilla(vNeon.ing, t + Math.random() * 0.02)
    fPrima = f
    metti(vNeon, ...dove.insegna, { ref: 1.2 })
  }

  const libero = window.requestIdleCallback ?? ((f) => setTimeout(f, 60))
  const tamponi = {}
  let pioggia = null
  const creaPioggia = () => {
    const p = { fonti: [], pieno: 0, zero: 0 }
    const metti_ = (nome, buf, dest, opz, ...filtri) => { const s = strato(buf, dest, opz, ...filtri); p[nome] = s.g; p.fonti.push(s.s) }
    metti_('velo', V.R.rosa, mix, {}, filtro('highpass', 500), filtro('lowpass', 8000))
    libero(() => { if (pioggia === p) metti_('rada', (tamponi.rada ??= V.lamiera(70, 3.7)), mix) })
    libero(() => { if (pioggia === p) metti_('fitta', (tamponi.fitta ??= V.lamiera(260, 4.3)), mix) })
    libero(() => {
      if (pioggia !== p) return
      const b = (tamponi.pozze ??= V.pozze(90, 4.1))
      metti_('pozze', b, mix)
      p.tubo = punto({ eco: 0.1 })
      metti_('gorgoglia', b, p.tubo.ing, { rate: 0.38 }, filtro('lowpass', 1300))
    })
    return p
  }
  const piove = (m, t, dt) => {
    const k = m.pioggia
    if (k > 0.01 && !pioggia) pioggia = creaPioggia()
    if (!pioggia) return
    const p = pioggia
    p.velo.setTargetAtTime(0.09 * k ** 0.8, t, 0.5)
    p.rada?.setTargetAtTime(0.3 * liscia(k * 3), t, 0.5)
    p.fitta?.setTargetAtTime(0.3 * liscia((k - 0.3) / 0.7), t, 0.5)
    p.pozze?.setTargetAtTime(0.2 * k * m.bagnato, t, 0.5)
    p.pieno += (k - p.pieno) * (1 - Math.exp(-dt / (k > p.pieno ? 20 : 60)))
    if (p.tubo) { p.gorgoglia.setTargetAtTime(0.5 * liscia(p.pieno * 2.5), t, 0.5); metti(p.tubo, ...dove.pluviale, { ref: 0.8 }) }
    if (k < 0.005 && p.pieno < 0.01) { if ((p.zero += dt) > 20) { for (const s of p.fonti) s.stop(); pioggia = null } } else p.zero = 0
  }

  let vento = null
  const tira = (m, t, dt) => {
    const k = limita((m.vento - 0.8) / 4)
    if (k > 0.02 && !vento) {
      const r = strato(V.R.rosa, mix, {}, filtro('lowpass', 420)), bp = filtro('bandpass', 1000, 6), f = strato(V.R.rosa, mix, {}, bp)
      vento = { rombo: r.g, fischio: f.g, bp: bp.frequency, fonti: [r.s, f.s], fasi: [caso(0, 9), caso(0, 9), caso(0, 9)], zero: 0 }
    }
    if (!vento) return
    const fa = vento.fasi, raffica = limita(0.6 + 0.25 * Math.sin(t * 0.13 + fa[0]) + 0.15 * Math.sin(t * 0.37 + fa[1]) + 0.1 * Math.sin(t * 0.91 + fa[2]), 0, 1.2)
    vento.rombo.setTargetAtTime(0.2 * k * raffica, t, 0.3)
    vento.fischio.setTargetAtTime(0.05 * Math.max(0, k - 0.35) * raffica ** 2, t, 0.3)
    vento.bp.setTargetAtTime(800 + 500 * raffica, t, 0.4)
    if (k > 0.3 && raffica > 0.95 && Math.random() < dt * 0.5 * k) V.sbatte(da(W / 2 + caso(-0.6, 0.6), caso(0.3, dove.h - 0.3), 0.02, { ref: 1.2, eco: 0.2 }), t + 0.02, { a: 0.18 * k })
    if (k <= 0.02) { if ((vento.zero += dt) > 10) { for (const s of vento.fonti) s.stop(); vento = null } } else vento.zero = 0
  }

  const tuoni = lontano(0.15, { eco: 0.6, lp: 12000, vita: 0 })
  const lampo = ({ vicino = caso(0.1, 1) } = {}) => {
    const km = 0.2 + 2.3 * (1 - vicino), s = c.createBufferSource()
    s.buffer = V.tuono(vicino); s.playbackRate.value = caso(0.85, 1.12)
    fila(s, guadagno(0.35 + 0.65 * vicino), tuoni); s.start(c.currentTime + ((km * 1000) / 343) * caso(0.9, 1.1))
  }

  const torre = lontano(-0.35, { eco: 0.9, lp: 2600, a: 0.4, vita: 0 })
  const ORE = 165, MEZZA = 247, CONCERTO = [220, 262, 330]
  if (window.OfflineAudioContext) for (const f of [ORE, MEZZA, ...CONCERTO]) V.campana(f, f === ORE ? 10 : 7)
  let campaneFino = 0
  const ore = (h) => {
    if (!window.OfflineAudioContext) return
    const t = Math.max(c.currentTime + 0.4, campaneFino), n = h % 12 || 12
    for (let i = 0; i < n; i++) V.rintocco(torre, t + i * 2.6, ORE, { a: 0.9, sec: 10 })
    campaneFino = t + n * 2.6 + 3
    if (h === 12) concerto(campaneFino, 40)
  }
  const mezza = () => { if (!window.OfflineAudioContext || c.currentTime < campaneFino) return; V.rintocco(torre, c.currentTime + 0.4, MEZZA, { a: 0.6, sec: 7 }); campaneFino = c.currentTime + 4 }
  const concerto = (t, dur) => {
    if (!window.OfflineAudioContext) return
    CONCERTO.forEach((f, i) => {
      const per = [1.9, 2.25, 2.6][i] * caso(0.97, 1.03)
      for (let u = t + i * 0.4; u < t + dur; u += per * caso(0.98, 1.02)) V.rintocco(torre, u, f, { a: 0.55 * (0.4 + 0.6 * liscia((u - t) / 5) * liscia((t + dur - u) / 6)), sec: 7 })
    })
    campaneFino = t + dur + 4
  }

  const difronte = (opz = {}) => da(caso(-5, W + 5), caso(3, 9), caso(10, 15), { ref: 5, eco: 0.35, ...opz })
  const sopra = (opz = {}) => da(caso(-1, W + 1), dove.h + caso(1, 2.5), 0.4, { ref: 2, eco: 0.2, ...opz })
  const stato = { traffico: 0.5 }
  const ripeti = (n, a, b, fa) => { let u = c.currentTime + 0.05; for (let i = 0; i < n; i++) u += fa(u) + caso(a, b); return u - c.currentTime }
  const suona = {
    passeri: () => V.passeri(Math.random() < 0.5 ? sopra() : difronte(), c.currentTime + 0.05),
    tortora: () => V.tortora(difronte({ ref: 7 }), c.currentTime + 0.05),
    piccioni: () => V.piccioni(sopra(), c.currentTime + 0.05),
    cornacchia: () => V.cornacchia(difronte({ ref: 9 }), c.currentTime + 0.05),
    rondoni: () => V.rondoni(lontano(0, { eco: 0.3, lp: 14000, a: 0.8 }), c.currentTime + 0.05),
    merlo: () => { const out = difronte({ ref: 7, vita: 90 }); return ripeti(Math.round(caso(3, 8)), 2, 5, (u) => V.merlo(out, u)) },
    civetta: () => { const out = difronte({ ref: 6, vita: 90 }); return ripeti(Math.round(caso(4, 9)), 3, 7, (u) => V.civetta(out, u)) },
    allocco: () => V.allocco(difronte({ ref: 8 }), c.currentTime + 0.05),
    motorino: () => V.motorino(lontano(0, { eco: 0.5, lp: 2600, a: 0.9 }), c.currentTime + 0.05),
    clacson: () => V.clacson(lontano(caso(-0.7, 0.7), { eco: 0.6, lp: 3000, a: 0.7 }), c.currentTime + 0.05),
    tapparella: () => V.tapparella(difronte({ ref: 5, eco: 0.4 }), c.currentTime + 0.05),
    onda: () => { const d = caso(2, 5); V.soffio(lontano(caso(-0.8, 0.8), { eco: 0.4, lp: 1600 }), c.currentTime, { a: 0.05 * stato.traffico, att: d * 0.45, tau: d * 0.2, tipo: 'rosa', filtri: [filtro('bandpass', caso(450, 900), 0.6)] }); return d },
  }
  const fino = {}
  const capita = (k) => { if ((fino[k] ?? 0) > c.currentTime) return; fino[k] = c.currentTime + (suona[k]() ?? 2) + 0.5 }

  let grilli = null, cicale = null, rifacendo = false
  const insetti = (t, kG, kC, T) => {
    const periodo = limita(60 / Math.max(20, 7 * T - 30), 0.28, 1.5)
    if (kG > 0.01 && !rifacendo && (!grilli || Math.abs(grilli.periodo / periodo - 1) > 0.12)) {
      const vecchi = grilli
      rifacendo = true
      libero(() => {
        rifacendo = false
        const s = strato(V.grilli(periodo), mix, {}, filtro('highpass', 3000))
        grilli = { ...s, periodo }
        if (vecchi) { vecchi.g.setTargetAtTime(0, c.currentTime, 1.5); vecchi.s.stop(c.currentTime + 8) }
      })
    }
    if (grilli) { grilli.g.setTargetAtTime(0.09 * kG, t, 3); if (kG <= 0.01 && grilli.g.value < 0.001) { grilli.s.stop(); grilli = null } }
    if (kC > 0.01 && !cicale) { cicale = 'arriva'; libero(() => { cicale = strato(V.cicale(), mix, {}) }) }
    if (cicale?.g) { cicale.g.setTargetAtTime(0.05 * kC, t, 4); if (kC <= 0.01 && cicale.g.value < 0.001) { cicale.s.stop(); cicale = null } }
  }

  let oraPrima = null, msPrima = 0
  const orario = () => {
    const ms = pagina()?.orologio?.adesso?.() ?? Date.now(), o = mantova(ms), sole = pagina()?.sole?.(ms), m = meteo(), t = c.currentTime
    const alba = sole ? mantova(sole.alba).ora : 7, tramonto = sole ? mantova(sole.tramonto).ora : 18.5
    const T = m.dati?.temperatura ?? CLIMA[o.mese - 1] + 5 * Math.cos(((o.ora - 15) / 24) * Math.PI * 2)
    const h0 = Math.floor(o.ora), u = o.ora - h0
    const tr = stato.traffico = (TRAFFICO[h0] * (1 - u) + TRAFFICO[(h0 + 1) % 24] * u) * (o.domenica ? 0.6 : 1)
    citta.setTargetAtTime(0.11 * (0.25 + 0.75 * tr) * (1 - 0.5 * m.neve) * (1 - 0.25 * m.nebbia), t, 2)
    sibilo.setTargetAtTime(0.03 * tr * m.bagnato * (1 - m.neve), t, 2)
    if (oraPrima !== null) {
      const passo = (o.ora - oraPrima + 24) % 24
      if (passo > 0 && passo < 0.25) {
        if (h0 !== Math.floor(oraPrima)) { if (h0 >= 7 && h0 <= 22) ore(h0) }
        else if (oraPrima % 1 < 0.5 && u >= 0.5 && h0 >= 7 && h0 < 22) mezza()
        if (sole && msPrima < sole.tramonto && ms >= sole.tramonto) concerto(Math.max(t + 1, campaneFino), 25)
      }
    }
    oraPrima = o.ora; msPrima = ms
    const giorno = o.ora > alba - 0.3 && o.ora < tramonto + 0.4, all = Math.abs(o.ora - (alba + 0.4)) < 1, sera = Math.abs(o.ora - tramonto) < 0.6
    const quiete = 1 - limita(Math.max(m.pioggia * 1.5, m.neve, m.nebbia * 0.6))
    const rondoni = (o.mese === 4 && o.giorno > 20) || (o.mese >= 5 && o.mese <= 7) || (o.mese === 8 && o.giorno < 10)
    const notte = !giorno ? 1 - m.pioggia : 0
    const volte = {
      passeri: giorno ? (all ? 9 : sera ? 7 : 3) * quiete : 0,
      tortora: giorno ? (o.mese >= 3 && o.mese <= 10 ? 1.2 : 0.4) * quiete : 0,
      piccioni: giorno ? 0.8 * quiete : 0,
      cornacchia: giorno ? 0.5 * quiete : 0,
      rondoni: rondoni && (all || (o.ora > tramonto - 2.5 && o.ora < tramonto + 0.3)) ? 2.5 * quiete : 0,
      merlo: o.mese >= 2 && o.mese <= 7 && (all || sera) ? 1.5 * quiete : 0,
      civetta: 0.15 * notte, allocco: (o.mese >= 9 || o.mese <= 2 ? 0.2 : 0.07) * notte,
      motorino: 0.9 * tr * (1 - 0.6 * m.pioggia) * (1 - 0.8 * m.neve),
      clacson: 0.6 * Math.max(0, tr - 0.6),
      tapparella: (o.ora > 6.8 && o.ora < 9) || (o.ora > 19.3 && o.ora < 23.5) ? 0.5 : 0,
      onda: 6 * tr,
    }
    for (const [k, v] of Object.entries(volte)) if (v > 0 && Math.random() < v / 60) capita(k)
    if (m.bagnato > 0.6 && m.pioggia < 0.05 && Math.random() < 0.3) V.gronda(da(caso(0.1, W - 0.1), 0.01, caso(0.3, 0.6), { ref: 0.6, eco: 0.15 }), t + Math.random())
    const estate = (o.mese >= 5 && o.mese <= 9) || (o.mese === 10 && o.giorno < 20)
    const kG = estate && (o.ora > tramonto + 0.4 || o.ora < alba - 0.2) && T > 12 ? liscia((T - 12) / 6) * (1 - m.pioggia) * (1 - m.neve) : 0
    const kC = ((o.mese === 6 && o.giorno > 15) || o.mese === 7 || o.mese === 8) && o.ora > 10 && o.ora < 19.5 && T > 23 ? liscia((T - 23) / 4) * (1 - limita(m.pioggia * 3)) : 0
    insetti(t, kG, kC, T)
    if (!root.classList.contains('scena3d')) rileggi()
  }

  const auto = (d) => {
    const ora = c.currentTime, t0 = ora + 0.03 + (d.tra ?? 0) / 1000, dur = d.durata / 1000, verso = d.verso
    const v = 33 / dur, x0 = verso > 0 ? -15.5 : 17.5, zS = dove.strada, PRIMA = 3.2, DOPO = 4.5, frena = d.frena ? dur + 0.25 : Infinity
    const inizio = Math.max(ora + 0.02, t0 - PRIMA), T = t0 + dur + DOPO - inizio
    if (T < 0.5) return
    const n = Math.ceil(T * 40), dop = new Float32Array(n), vol = new Float32Array(n), lato = new Float32Array(n), aria = new Float32Array(n)
    const x = (tau) => x0 + verso * v * (tau < frena ? tau : frena + (tau - frena) * 0.55)
    const r = (tau) => Math.max(0.8, Math.hypot(x(tau) - L.x, 0.5 - L.y, zS - L.z))
    for (let i = 0; i < n; i++) {
      const tau = inizio - t0 + (i / (n - 1)) * T, ri = r(tau)
      dop[i] = 343 / (343 + (r(tau + 0.02) - ri) / 0.02)
      vol[i] = Math.min(1, (2.2 / ri) ** 1.15) * liscia((i / (n - 1)) * T / 1.2) * liscia((dur + DOPO - tau) / 2)
      lato[i] = limita((x(tau) - L.x) / (ri + 0.5), -0.95, 0.95)
      aria[i] = 16000 / (1 + ri / 12)
    }
    const g = guadagno(0), lp = filtro('lowpass', 16000), p = c.createStereoPanner(), ing = guadagno(0.45)
    fila(ing, g, lp, p, mix); fila(g, guadagno(0.18), mandata)
    g.gain.setValueCurveAtTime(vol, inizio, T); lp.frequency.setValueCurveAtTime(aria, inizio, T); p.pan.setValueCurveAtTime(lato, inizio, T)
    V.auto(ing, inizio, T, dop, { bagnato: meteo().bagnato, neon: d.neon })
    stacca([p, g], T + (inizio - ora) + 3)
    if (d.frena && Math.random() < 0.45) V.stridio(ing, t0 + dur + 0.3)
  }
  let ferma = null
  const fermaAuto = () => {
    const x = pagina()?.regola?.ferma ?? null
    if (x !== null && !ferma) { const v = punto({ eco: 0.15 }); ferma = { v, m: V.minimo(v.ing) } }
    if (!ferma) return
    if (x === null) { ferma.m.ferma(c.currentTime); ferma = null; return }
    metti(ferma.v, -10 + 22 * x, 0.4, dove.strada, { ref: 1.6, max: 1 })
  }

  const ronza = (zanzara) => {
    const v = punto({ eco: 0.02 }), o = c.createOscillator(), l = c.createOscillator(), a = guadagno(0), f0 = zanzara ? caso(560, 650) : caso(185, 225)
    o.type = 'sawtooth'; o.frequency.value = f0; l.frequency.value = caso(5, 9)
    fila(l, guadagno(f0 * 0.015), o.frequency)
    fila(o, zanzara ? filtro('highpass', 450) : filtro('bandpass', 420, 0.9), a, v.ing)
    o.start(); l.start()
    return { v, o, a: a.gain, f0, px: null, acceso: false, forte: zanzara ? 0.22 : 0.3 }
  }
  const vola = (r, si, t) => { if (si !== r.acceso) { r.a.setTargetAtTime(si ? r.forte : 0, t, si ? 0.05 : 0.08); r.acceso = si } }
  const mosche2d = []
  const bestie2d = (t) => {
    const ms = pagina()?.mosche
    if (!ms) return
    ms.forEach((m, i) => {
      const si = m.stato === 'vola'
      let r = mosche2d[i]
      if (!r) { if (!si) return; r = mosche2d[i] = ronza(false) }
      vola(r, si, t)
      if (si) { r.v.g.gain.setTargetAtTime(0.12, t, 0.05); r.v.p.pan.setTargetAtTime(limita((m.x / fin.w) * 2 - 1, -0.9, 0.9), t, 0.05) }
    })
  }

  let tFruscio = 0
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || !P.acceso) return
    const el = e.target.closest?.('.vol, .man')
    if (!el || el.contains(e.relatedTarget) || performance.now() - tFruscio < 140) return
    tFruscio = performance.now()
    V.fruscio(qui(), c.currentTime + 0.005)
  }, { passive: true })
  let dito = 'mouse'
  const mano = (e) => {
    const el = e.target
    if (!P.acceso || e.pzkkoTocco || !el?.closest?.('.parete') || el.closest('.tagliandi, .penna, #petizione')) return
    px = e.clientX / innerWidth
    const foglio = el.closest('.vol, .man')
    if (foglio) return V.carta(qui(0.9), c.currentTime + 0.003, { tipo: foglio.dataset.suono || (foglio.classList.contains('c-lucido') ? 'lucida' : '') })
    if (el.closest('a, button')) return
    const r = el.closest('.parete').getBoundingClientRect(), m = (limita((r.bottom - e.clientY) / Math.max(1, r.height)) * altezza())
    V.bussa(qui(0.85), c.currentTime + 0.003, { alto: limita(m / 3) })
  }
  document.addEventListener('pointerdown', (e) => { dito = e.pointerType; if (e.pointerType === 'mouse' && e.button === 0) mano(e) }, { passive: true })
  document.addEventListener('click', (e) => { if (dito !== 'mouse') mano(e) })

  const STRUMENTI = { citofono: 'citofono', vetro: 'vetro', telaio: 'telaio', maniglione: 'maniglione', lucchetto: 'lucchetto', portachiavi: 'portachiavi', lattina: 'lattina',
    'carta-bagnata': 'cartaBagnata', banconota: 'cartaBagnata', pacchetto: 'pacchetto', cartone: 'cartone', grissini: 'grissini', pozza: 'pozza', pietra: 'pietra', neve: 'neve', chiusino: 'chiusino', muro: 'muro' }
  const tocco = (d) => { const fa = V[STRUMENTI[d.cosa]]; if (fa) fa(da(d.x, d.y, d.z, { ref: 2.4, eco: 0.14, vita: 4 }), c.currentTime + 0.004) }
  let squilla = null
  const campanello = (d) => {
    const t = c.currentTime + 0.004
    if (d.premuto) {
      if (squilla) return
      const fuori = da(d.x, d.y, d.z, { ref: 2.4, eco: 0.1, vita: 8 }), dentro = da(d.x - 0.5, 1.7, -1.4, { ref: 2.4, eco: 0.5, vetro: true, vita: 8 })
      squilla = { s: V.campanello(fuori, dentro, t), t, d }
    } else if (squilla) {
      const q = squilla
      squilla = null
      q.s.lascia(Math.max(t, q.t + 0.25))
      if (Math.random() < 0.35) setTimeout(() => V.risponde(da(q.d.x, q.d.y, q.d.z, { ref: 2.4, eco: 0.1, vita: 6 }), c.currentTime + 0.01), caso(1400, 2600))
    }
  }

  const centro = guadagno(1)
  centro.connect(mix)
  const prove = {
    ...Object.fromEntries(Object.keys(suona).map((k) => [k, () => suona[k]()])),
    campane: () => ore(Math.floor(mantova(pagina()?.orologio?.adesso?.() ?? Date.now()).ora)),
    mezzogiorno: () => concerto(Math.max(c.currentTime + 0.3, campaneFino), 30),
    tuono: () => lampo({ vicino: caso(0.6, 1) }),
    bussa: () => V.bussa(qui(0.85), c.currentTime + 0.01, { alto: Math.random() }),
    campanello: () => { const d = { x: W + 1, y: 1.4, z: 0.05 }; campanello({ ...d, premuto: true }); setTimeout(() => campanello({ ...d, premuto: false }), 1300) },
    ...Object.fromEntries(Object.entries(STRUMENTI).map(([k, v]) => [k, () => V[v](qui(0.9), c.currentTime + 0.01)])),
    cartello: () => V.cartello(qui(0.9), c.currentTime + 0.01),
    legno: () => V.legno(qui(0.9), c.currentTime + 0.01),
    carta: () => V.carta(qui(0.9), c.currentTime + 0.01, { tipo: scegli(['', 'lucida', 'cartoncino', 'scontrino']) }),
    penna: () => V.penna(qui(0.9), c.currentTime + 0.01, { durata: 1.6, n: 12 }),
    fischietto: () => V.fischietto(centro, c.currentTime + 0.01, { colpi: 2 }),
    boato: () => V.boato(centro, c.currentTime + 0.01),
    uuuh: () => V.uuuh(centro, c.currentTime + 0.01),
  }
  const senti = (nome, d = {}) => {
    if (nome === 'auto') auto(d)
    else if (nome === 'goccia') V.goccia(da(d.x ?? (d.u ?? 0.6) * W, d.cima ? dove.h : 0.01, d.z ?? 0.03, { ref: 0.5, eco: 0.12 }), c.currentTime + 0.01, { a: 0.3 })
    else if (nome === 'lampo') lampo(d)
    else if (nome === 'strappo') V.strappo(qui(), c.currentTime + 0.005)
    else if (nome === 'scoppio') V.splat(centro, c.currentTime + Math.max(0, (d.tra ?? 0) / 1000))
    else if (nome === 'tocco') tocco(d)
    else if (nome === 'campanello') campanello(d)
    else if (nome === 'penna') V.penna(qui(0.9), c.currentTime + 0.005, d)
    else if (nome === 'penne') V.penne(qui(0.7), c.currentTime + 0.005, d)
    else if (nome === 'tappo') V.tappo(qui(), c.currentTime + 0.005, d)
    else if (nome === 'foglio') V.foglio(qui(), c.currentTime + 0.005, d)
    else if (nome === 'attacca') V.attacca(qui(), c.currentTime + 0.005, d)
    else if (nome === 'virtual-fischio') V.fischietto(centro, c.currentTime + 0.005, { colpi: d.colpi ?? 1 })
    else if (nome === 'virtual-gol') { V.fischietto(centro, c.currentTime + 0.005); V.boato(centro, c.currentTime + 0.1) }
    else if (nome === 'virtual-palo') V.uuuh(centro, c.currentTime + 0.005)
    else if (nome === 'virtual-fiche') V.fiche(qui(), c.currentTime + 0.005)
    else if (nome === 'virtual-vinta') V.vinta(centro, c.currentTime + 0.005)
    else if (nome === 'prova') prove[d.nome]?.()
  }
  const adesso = performance.now()
  for (const [nome, d, quando] of P.coda.splice(0)) {
    const eta = adesso - quando
    if (nome === 'auto') { if (eta < (d.tra ?? 0) + d.durata) senti(nome, { ...d, tra: (d.tra ?? 0) - eta }) }
    else if (eta < 500 || nome === 'prova') senti(nome, d)
  }
  P.evento = senti

  let modale = () => false
  try { document.querySelector(':modal'); modale = () => !!document.querySelector('dialog:modal') } catch { modale = () => !!document.querySelector('dialog[open]:not(.rg)') }
  let ultimo = performance.now(), lento = 0, avvio = true
  setTimeout(() => { avvio = false }, 5000)
  const giro = (now = performance.now()) => {
    setTimeout(giro, 33)
    if (now - ultimo < 32) return
    const dt = Math.min(0.2, (now - ultimo) / 1000), t = c.currentTime
    ultimo = now
    const su = P.acceso && !P.altrove
    uscita.gain.setTargetAtTime(su ? P.volume * (modale() ? 0.4 : 1) : 0, t, su ? (avvio ? 1.3 : 0.25) : 0.1)
    if (!su || c.state !== 'running') return
    ascolta()
    const m = meteo()
    ovatta.frequency.setTargetAtTime(16500 * (1 - 0.85 * m.nebbia) * (1 - 0.88 * m.neve) + 1500, t, 1)
    insegna(t)
    metti(vSplit, ...dove.split, { ref: 2.5 })
    piove(m, t, dt)
    tira(m, t, dt)
    bestie2d(t)
    fermaAuto()
    if (now - lento > 1000) { lento = now; orario() }
  }
  setTimeout(giro, 33)
  P.uscita = uscita
  return { senti }
}

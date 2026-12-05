// I suoni della regia: sintetizzati dal vivo, niente file (come quelli del sito).
// Due strade: l'interfaccia (tasti, scelte, cursori) e le scene (i «torno subito», le scene a schermo intero, i pezzi).
// Ognuna ha il suo volume, salvato in localStorage; tutto esce dal Chromium della regia e Camo lo mixa col Yeti.
const CHIAVE = 'diretta-suoni'
const PRED = { ui: .35, scene: .7, board: .8 }
const lim = (x, d) => Number.isFinite(+x) ? Math.min(1, Math.max(0, +x)) : d

let conf = leggi()
let ctx = null, uiGain = null, sceneGain = null, rumoreBuf = null

export function leggi() {
  try {
    const s = JSON.parse(localStorage.getItem(CHIAVE) || '{}')
    return { ui: lim(s.ui, PRED.ui), scene: lim(s.scene, PRED.scene), board: lim(s.board, PRED.board) }
  } catch { return { ...PRED } }
}

export function salva(c) {
  conf = { ...conf, ...c }
  conf.ui = lim(conf.ui, PRED.ui); conf.scene = lim(conf.scene, PRED.scene); conf.board = lim(conf.board, PRED.board)
  try { localStorage.setItem(CHIAVE, JSON.stringify(conf)) } catch {}
  if (uiGain) uiGain.gain.value = conf.ui
  if (sceneGain) sceneGain.gain.value = conf.scene
  return conf
}

export const valore = () => ({ ...conf })

function contesto(gesto = false) {
  if (document.hidden) return null
  if (!ctx) {
    if (!gesto) return null
    const AC = window.AudioContext ?? window.webkitAudioContext
    if (!AC) return null
    try { ctx = new AC({ latencyHint: 'interactive' }) } catch { return null }
    uiGain = ctx.createGain(); uiGain.gain.value = conf.ui; uiGain.connect(ctx.destination)
    sceneGain = ctx.createGain(); sceneGain.gain.value = conf.scene; sceneGain.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function sblocca() { contesto(true) }

// ── gli strumenti ──
function tono(c, out, t, f, d, { onda = 'sine', vol = .06, a = .004, fino = null } = {}) {
  const o = c.createOscillator(), g = c.createGain()
  o.type = onda
  o.frequency.setValueAtTime(f, t)
  if (fino) o.frequency.exponentialRampToValueAtTime(fino, t + d)
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d)
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .03)
}

function rumore(c, out, t, d, { f = 1400, q = 1, vol = .05, tipo = 'bandpass', fino = null } = {}) {
  if (!rumoreBuf || rumoreBuf.sampleRate !== c.sampleRate) {
    rumoreBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const x = rumoreBuf.getChannelData(0)
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1
  }
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain()
  s.buffer = rumoreBuf; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q
  if (fino) fl.frequency.exponentialRampToValueAtTime(fino, t + d)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d)
  s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + d + .03)
}

const crepitio = (c, out, t, n = 16, dur = .8) => {
  for (let i = 0; i < n; i++) rumore(c, out, t + Math.random() * dur, .02 + Math.random() * .03, { f: 1800 + Math.random() * 2600, q: 2.5, vol: .015 + Math.random() * .035 })
}

const gocce = (c, out, t, n = 9) => {
  for (let i = 0; i < n; i++) tono(c, out, t + .1 + Math.random() * .9, 1300 + Math.random() * 900, .07, { onda: 'sine', vol: .015 + Math.random() * .015, fino: 550 })
}

// ── l'interfaccia: colpetti corti, mai forti ──
export const ui = {
  tap() {
    const c = contesto(true); if (!c) return
    tono(c, uiGain, c.currentTime + .005, 1450 + Math.random() * 260, .035, { onda: 'triangle', vol: .045 })
  },
  toggle(on) {
    const c = contesto(true); if (!c) return
    const t = c.currentTime + .005
    if (on) { tono(c, uiGain, t, 880, .055, { onda: 'sine', vol: .05 }); tono(c, uiGain, t + .05, 1320, .1, { onda: 'sine', vol: .038 }) }
    else { tono(c, uiGain, t, 660, .055, { onda: 'sine', vol: .038 }); tono(c, uiGain, t + .04, 440, .09, { onda: 'sine', vol: .03 }) }
  },
  pick() {
    const c = contesto(true); if (!c) return
    tono(c, uiGain, c.currentTime + .005, 1200, .03, { onda: 'sine', vol: .028 })
  },
  drop() {
    const c = contesto(true); if (!c) return
    tono(c, uiGain, c.currentTime + .005, 720, .05, { onda: 'sine', vol: .022, fino: 500 })
  },
  slider() {
    const c = contesto(true); if (!c) return
    tono(c, uiGain, c.currentTime + .003, 1750 + Math.random() * 300, .018, { onda: 'sine', vol: .018 })
  },
  errore() {
    const c = contesto(true); if (!c) return
    tono(c, uiGain, c.currentTime + .005, 190, .13, { onda: 'triangle', vol: .05, fino: 140 })
  }
}

// ── le scene: ognuna ha il suo effetto, corto e riconoscibile ──
export const scena = {
  accendi(nome) {
    const c = contesto(); if (!c) return
    const t = c.currentTime + .01, o = sceneGain
    if (/^volantino\d+$/.test(nome)) nome = 'volantino' // (i volantini in più suonano come il primo)
    switch (nome) {
      case 'legna': // la stufa: un colpo di legno e il crepitio
        tono(c, o, t, 95, .18, { onda: 'triangle', vol: .11, fino: 55 }); crepitio(c, o, t + .02); break
      case 'pipi': // l'acqua che cade
        rumore(c, o, t, 1.2, { f: 2600, q: .7, vol: .035, tipo: 'highpass' }); gocce(c, o, t); break
      case 'bere': // tre sorsate
        for (let i = 0; i < 3; i++) tono(c, o, t + i * .22, 230, .16, { onda: 'sine', vol: .075, fino: 95 }); break
      case 'mangiare': // croccante
        for (let i = 0; i < 8; i++) rumore(c, o, t + i * .1, .05, { f: 1200 + Math.random() * 1800, q: 3, vol: .04 }); break
      case 'lattina': case 'redbull': // la linguetta e la frizzina
        tono(c, o, t, 1800, .04, { onda: 'square', vol: .05 }); rumore(c, o, t + .01, .65, { f: 4500, q: .8, vol: .028, tipo: 'highpass' }); break
      case 'telefono': // il trillo
        for (let i = 0; i < 2; i++) { const tt = t + i * .5; tono(c, o, tt, 440, .18, { onda: 'sine', vol: .045 }); tono(c, o, tt, 480, .18, { onda: 'sine', vol: .045 }) } break
      case 'spacco': // l'ascia
        rumore(c, o, t, .08, { f: 800, q: .8, vol: .09 }); tono(c, o, t, 120, .16, { onda: 'triangle', vol: .09, fino: 60 }); rumore(c, o, t + .05, .12, { f: 2200, q: 1, vol: .04 }); break
      case 'sistemo': // tre colpi di roba spostata
        for (let i = 0; i < 3; i++) tono(c, o, t + i * .18, 140 + i * 20, .1, { onda: 'triangle', vol: .07, fino: 70 }); break
      case 'riavvio': // il pc che scende e riparte
        tono(c, o, t, 880, .6, { onda: 'sine', vol: .07, fino: 220 }); tono(c, o, t + .68, 220, .5, { onda: 'sine', vol: .07, fino: 880 }); break
      case 'dovevivo': // vento e un campanello lontano
        rumore(c, o, t, 1.4, { f: 600, q: .5, vol: .035, tipo: 'lowpass' }); tono(c, o, t + .3, 1046, .5, { onda: 'sine', vol: .035 }); tono(c, o, t + .45, 1318, .5, { onda: 'sine', vol: .028 }); break
      case 'azienda': // lo scatto della macchina fotografica
        rumore(c, o, t, .04, { f: 3500, q: 1, vol: .07 }); rumore(c, o, t + .08, .03, { f: 2500, q: 1, vol: .05 }); break
      case 'surf': // l'onda che arriva
        rumore(c, o, t, 1.7, { f: 900, q: .4, vol: .022, tipo: 'lowpass', fino: 300 }); break
      case 'bandiera': // la stoffa
        rumore(c, o, t, .35, { f: 1200, q: .7, vol: .045 }); break
      case 'meme': // il pop
        tono(c, o, t, 400, .12, { onda: 'sine', vol: .07, fino: 900 }); break
      case 'adv': // il fruscio che passa
        rumore(c, o, t, .35, { f: 400, q: .6, vol: .045, fino: 2500 }); break
      case 'conto': // tic e tac
        tono(c, o, t, 1600, .04, { onda: 'square', vol: .035 }); tono(c, o, t + .18, 1200, .04, { onda: 'square', vol: .035 }); break
      case 'puff': // la svapata
        rumore(c, o, t, .55, { f: 700, q: .4, vol: .035, tipo: 'lowpass' }); break
      case 'spie': // il sonar
        tono(c, o, t, 1400, .25, { onda: 'sine', vol: .045, fino: 900 }); break
      case 'meteo': // due note
        tono(c, o, t, 880, .3, { onda: 'sine', vol: .035 }); tono(c, o, t + .12, 1174, .4, { onda: 'sine', vol: .03 }); break
      case 'social': // la notifica
        tono(c, o, t, 1046, .1, { onda: 'sine', vol: .045 }); tono(c, o, t + .1, 1318, .2, { onda: 'sine', vol: .04 }); break
      case 'tasti': // il tasto
        rumore(c, o, t, .03, { f: 3000, q: 2, vol: .055 }); break
      case 'esterna': // il collegamento
        tono(c, o, t, 700, .12, { onda: 'sine', vol: .04, fino: 1400 }); break
      case 'volantino': // il foglio che si attacca: carta e nastro
      case 'muri': // la carta
        rumore(c, o, t, .3, { f: 2000, q: .8, vol: .035 }); break
      case 'tv': // l'accensione
        tono(c, o, t, 120, .06, { onda: 'square', vol: .045 }); tono(c, o, t + .05, 60, .4, { onda: 'sine', vol: .025 }); break
      case 'podcast': // la sigla
        tono(c, o, t, 523, .12, { onda: 'triangle', vol: .045 }); tono(c, o, t + .1, 659, .12, { onda: 'triangle', vol: .045 }); tono(c, o, t + .2, 784, .25, { onda: 'triangle', vol: .05 }); break
      case 'cornice': // il luccichio
        tono(c, o, t, 2000, .08, { onda: 'sine', vol: .025 }); tono(c, o, t + .05, 2600, .08, { onda: 'sine', vol: .022 }); break
      case 'nome': // il nome che salta
        tono(c, o, t, 600, .1, { onda: 'sine', vol: .045, fino: 900 }); break
      case 'cavi': // la spina che entra
        rumore(c, o, t, .05, { f: 1800, q: 1.5, vol: .05 }); tono(c, o, t + .01, 130, .1, { onda: 'triangle', vol: .05, fino: 70 }); break
      case 'adigeo': // il dinosauro
        tono(c, o, t, 150, .35, { onda: 'triangle', vol: .06, fino: 80 }); rumore(c, o, t + .02, .3, { f: 500, q: .6, vol: .02, tipo: 'lowpass' }); break
      default: // un pezzo qualunque: due note morbide
        tono(c, o, t, 880, .12, { onda: 'sine', vol: .035 }); tono(c, o, t + .08, 1320, .18, { onda: 'sine', vol: .03 })
    }
  },
  spegni() {
    const c = contesto(); if (!c) return
    tono(c, sceneGain, c.currentTime + .01, 620, .09, { onda: 'sine', vol: .022, fino: 420 })
  },
  batch(on) {
    const c = contesto(); if (!c) return
    const t = c.currentTime + .01
    if (on) { tono(c, sceneGain, t, 523, .12, { onda: 'triangle', vol: .035 }); tono(c, sceneGain, t + .1, 784, .25, { onda: 'triangle', vol: .04 }) }
    else tono(c, sceneGain, t, 520, .16, { onda: 'sine', vol: .025, fino: 350 })
  }
}

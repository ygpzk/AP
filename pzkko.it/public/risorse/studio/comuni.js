import { esc } from './utilita.js'
import { rgbDi } from './colori.js'

export const CARTELLA = '/art/chiocciola'

export const SCENE = {
  striscia: { it: 'la chiocciola striscia', en: 'the snail crawling' },
  balla: { it: 'la chiocciola balla', en: 'the snail dancing' },
  lavora: { it: 'la chiocciola lavora al computer', en: 'the snail working at a computer' },
  parla: { it: 'la chiocciola parla', en: 'the snail talking' },
  gioca: { it: 'la chiocciola gioca', en: 'the snail playing' },
  mangia: { it: 'la chiocciola mangia', en: 'the snail eating' },
  auto: { it: 'la chiocciola guida', en: 'the snail driving' },
  guscio: { it: 'la chiocciola chiusa nel guscio', en: 'the snail shut in its shell' },
  dorme: { it: 'la chiocciola dorme', en: 'the snail asleep' },
}

const MODI = [
  ['codice', /visual studio|vs ?code|\bcursor\b|terminal|powershell|prompt dei comandi|notepad\+\+|sublime|intellij|pycharm|webstorm|android studio|github|\bgit\b|claude/i],
  ['chat', /discord|whatsapp|telegram|\bteams\b|slack|signal|messenger/i],
  ['crea', /\bcamo\b|\bobs\b|premiere|davinci|capcut|clipchamp|audacity/i],
  ['disegno', /figma|autocad|photoshop|illustrator|blender|\bgimp\b|inkscape|paint|canva|lightroom/i],
  ['musica', /spotify|apple music|itunes|\bvlc\b|foobar|tidal|deezer/i],
  ['web', /chrom|\bedge\b|firefox|opera|brave|safari|vivaldi/i],
  ['file', /esplora|explorer|\bfile\b|7-zip|winrar/i],
  ['gioco', /steam|epic games|minecraft|roblox|fortnite|valorant|league of legends|\bgta\b|rockstar|riot|battle\.net|xbox|rocket league|counter-strike/i],
]
export const modoDi = (nome) => MODI.find(([, re]) => re.test(String(nome || '')))?.[0] || 'altro'

export const inPrimoPiano = (a) => (a?.apps || []).find((x) => x.su) || null

export function sceneDi(a) {
  if (!a || !STATI[a.status] || a.status === 'offline') return ['dorme']
  if (a.status === 'dnd') return ['guscio']
  const su = inPrimoPiano(a)
  const modo = su ? modoDi(su.n) : ''
  const attivita = a.gioco ? modoDi(a.gioco.name) : ''
  const gioca = (a.gioco && ['gioco', 'altro'].includes(attivita)) || modo === 'gioco'
  const scene = []
  if (a.status === 'idle') scene.push('mangia')
  if (a.luogo === 'giro') scene.push('auto')
  if (gioca) scene.push('gioca')
  if (modo === 'chat') scene.push('parla')
  if (a.track) scene.push('balla')
  if ((su && !['gioco', 'chat', 'musica'].includes(modo)) || (a.gioco && !gioca)) scene.push('lavora')
  return scene.length ? scene : ['striscia']
}
export const posaDi = (a) => sceneDi(a)[0]

export function mascotte(scena, lang = 'it', { classe = '', parlante = false } = {}) {
  const s = SCENE[scena] ? scena : 'dorme'
  const alt = parlante ? esc(SCENE[s][lang] || SCENE[s].it) : ''
  return `<img class="st-mascotte${classe ? ` ${classe}` : ''}" src="${CARTELLA}/${s}.webp" width="760" height="620"`
    + ` alt="${alt}"${parlante ? '' : ' aria-hidden="true"'} loading="lazy" decoding="async" data-scena="${esc(s)}">`
}

export function pixel(scena) {
  return `<i class="st-pixel" data-scena="${esc(SCENE[scena] ? scena : 'dorme')}" aria-hidden="true"></i>`
}

export function lumaca(classe = '') {
  return `<span class="st-lumaca${classe ? ` ${classe}` : ''}" aria-hidden="true">`
    + `<img src="${CARTELLA}/lumaca-corpo.webp" width="460" height="498" alt="" loading="lazy" decoding="async"><i></i></span>`
}

export function sfumatura(colori) {
  const c = [...new Set((colori || []).filter(Boolean))]
  if (c.length < 2) return ''
  const dista = (x, y) => Math.hypot(...rgbDi(x).map((v, i) => v - rgbDi(y)[i]))
  const vicino = (x, primo, lontano) => Math.min(dista(x, primo), dista(x, lontano))
  const primo = c[0]
  const lontano = c.slice(1).reduce((m, x) => (dista(primo, x) > dista(primo, m) ? x : m))
  const resto = c.filter((x) => x !== primo && x !== lontano)
  const mezzo = resto.length ? resto.reduce((m, x) => (vicino(x, primo, lontano) > vicino(m, primo, lontano) ? x : m)) : primo
  return `linear-gradient(135deg, ${primo} 6%, ${mezzo} 50%, ${lontano} 94%)`
}

export const STATI = {
  online: { tono: 'verde', it: 'sveglia', en: 'awake' },
  idle: { tono: 'giallo', it: 'in pausa', en: 'on a break' },
  dnd: { tono: 'rosso', it: 'non disturbare', en: 'do not disturb' },
  offline: { tono: 'spento', it: 'dorme', en: 'asleep' },
}
export const nomeStato = (s, lang = 'it') => (STATI[s] || STATI.offline)[lang] || (STATI[s] || STATI.offline).it
export const tonoStato = (s) => (STATI[s] || STATI.offline).tono

export function spia(stato, { tono = '' } = {}) {
  return `<i class="st-spia" data-tono="${esc(tono || tonoStato(stato))}" aria-hidden="true"></i>`
}

const C39 = (() => {
  const barre = ['10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010', '00110']
  const gruppi = [['1234567890', '0100'], ['ABCDEFGHIJ', '0010'], ['KLMNOPQRST', '0001'], ['UVWXYZ-. *', '1000']]
  const t = {}
  for (const [lettere, spazi] of gruppi) {
    [...lettere].forEach((c, i) => {
      let p = ''
      for (let k = 0; k < 5; k++) p += barre[i][k] + (k < 4 ? spazi[k] : '')
      t[c] = p
    })
  }
  return t
})()

export const testo39 = (s) => String(s || '').toUpperCase().normalize('NFD').replace(/[^A-Z0-9 .-]/g, '').slice(0, 20)

export function barre39(testo) {
  const barre = []
  let x = 0
  for (const c of `*${testo39(testo)}*`) {
    const p = C39[c]
    for (let i = 0; i < 9; i++) {
      const w = p[i] === '1' ? 3 : 1
      if (i % 2 === 0) barre.push([x, w])
      x += w
    }
    x += 1
  }
  return { barre, moduli: x - 1 }
}

export function codice39(testo, { verticale = false, classe = '' } = {}) {
  const { barre, moduli } = barre39(testo)
  const tacche = barre.map(([x, w]) => (verticale ? `<rect x="0" y="${x}" width="1" height="${w}"/>` : `<rect x="${x}" y="0" width="${w}" height="1"/>`)).join('')
  return `<svg class="st-barre${classe ? ` ${classe}` : ''}" viewBox="0 0 ${verticale ? `1 ${moduli}` : `${moduli} 1`}" preserveAspectRatio="none"`
    + ` shape-rendering="crispEdges" role="img" aria-label="${esc(testo39(testo))}" data-testo="${esc(testo39(testo))}" style="--st-moduli:${moduli}">${tacche}</svg>`
}

export function suoni() {
  let ac = null, uscita = null, rumore = null, spento = false, muto = false
  const pronto = () => {
    if (spento || muto) return null
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      ac = new AC()
      const comp = ac.createDynamicsCompressor()
      comp.threshold.value = -18
      comp.ratio.value = 4
      uscita = ac.createGain()
      uscita.gain.value = 0.3
      uscita.connect(comp).connect(ac.destination)
      rumore = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
      const d = rumore.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {})
    return ac
  }
  const bip = (f, t0, dur, vol = 0.16, fine = f) => {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter()
    o.type = 'square'
    o.frequency.setValueAtTime(f, t0)
    if (fine !== f) o.frequency.exponentialRampToValueAtTime(fine, t0 + dur)
    lp.type = 'lowpass'
    lp.frequency.value = 4200
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(vol, t0 + 0.004)
    g.gain.setValueAtTime(vol, t0 + dur - 0.012)
    g.gain.linearRampToValueAtTime(0, t0 + dur)
    o.connect(lp).connect(g).connect(uscita)
    o.start(t0)
    o.stop(t0 + dur + 0.02)
  }
  const soffio = (t0, dur, { tipo = 'bandpass', f = 2000, f2 = f, q = 1, vol = 0.3, attacco = 0.01, grana = 0 } = {}) => {
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain()
    s.buffer = rumore
    s.playbackRate.value = 0.8 + Math.random() * 0.4
    bp.type = tipo
    bp.Q.value = q
    bp.frequency.setValueAtTime(f, t0)
    bp.frequency.exponentialRampToValueAtTime(f2, t0 + dur)
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(vol, t0 + attacco)
    if (grana) for (let x = t0 + attacco; x < t0 + dur - 0.02; x += 0.012 + Math.random() * 0.02) g.gain.setValueAtTime(vol * (0.25 + Math.random() * (Math.random() < grana ? 1 : 0.45)), x)
    g.gain.linearRampToValueAtTime(0, t0 + dur)
    s.connect(bp).connect(g).connect(uscita)
    s.start(t0, Math.random() * 0.3)
    s.stop(t0 + dur + 0.05)
  }
  const tonfo = (t0, f = 150, vol = 0.35) => {
    const o = ac.createOscillator(), g = ac.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(f, t0)
    o.frequency.exponentialRampToValueAtTime(f * 0.4, t0 + 0.12)
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14)
    o.connect(g).connect(uscita)
    o.start(t0)
    o.stop(t0 + 0.16)
  }
  const suona = (cosa) => {
    try {
      if (!pronto()) return
      const t0 = ac.currentTime + 0.01
      if (cosa === 'bip') { bip(2093, t0, 0.06); bip(2637, t0 + 0.085, 0.06) }
      else if (cosa === 'tasto') bip(2637, t0, 0.035, 0.11)
      else if (cosa === 'no') { bip(392, t0, 0.13, 0.13); bip(330, t0 + 0.17, 0.2, 0.13) }
      else if (cosa === 'dorme') { bip(1046, t0, 0.22, 0.06, 523); bip(784, t0 + 0.3, 0.3, 0.04, 392) }
      else if (cosa === 'acceso') { bip(1568, t0, 0.05, 0.12); bip(2093, t0 + 0.07, 0.09, 0.12) }
      else if (cosa === 'strappo') {
        soffio(t0, 0.42, { f: 3200, f2: 1800, q: 0.9, vol: 0.5, grana: 0.35 })
        soffio(t0 + 0.02, 0.38, { tipo: 'highpass', f: 5000, q: 0.5, vol: 0.12, grana: 0.6 })
        soffio(t0 + 0.38, 0.5, { f: 500, f2: 2400, q: 1.4, vol: 0.16, attacco: 0.2 })
        bip(1568, t0 + 0.45, 0.05, 0.07)
        bip(2093, t0 + 0.52, 0.07, 0.07)
      } else if (cosa === 'scotch') {
        soffio(t0, 0.2, { tipo: 'bandpass', f: 1400, f2: 2600, q: 2.5, vol: 0.32, grana: 0.9 })
        tonfo(t0 + 0.24, 170, 0.4)
        soffio(t0 + 0.24, 0.06, { tipo: 'lowpass', f: 900, q: 0.7, vol: 0.25, attacco: 0.003 })
      }
    } catch {}
  }
  return {
    suona,
    attivo: () => !!ac && !muto,
    muto: () => muto,
    silenzia(si) { muto = !!si; if (ac) { try { uscita.gain.value = muto ? 0 : 0.3 } catch {} } },
    chiudi() { spento = true; try { ac?.close() } catch {} ac = null },
  }
}

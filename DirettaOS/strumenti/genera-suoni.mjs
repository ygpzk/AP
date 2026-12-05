// I suoni di prova della scheda «suoni»: chiptune senza file esterni, come quelli del sito.
// Si lanciano da qui: node strumenti/genera-suoni.mjs (scrive in pubblico/suoni).
import fs from 'node:fs'
import path from 'node:path'

const SR = 44100
const OUT = path.resolve('pubblico/suoni')
fs.mkdirSync(OUT, { recursive: true })

const nota = (freq, dur, { onda = 'sine', vol = .3, attacco = .005, coda = .08 } = {}) => {
  const n = Math.round(SR * dur), out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const env = Math.min(1, t / attacco) * Math.min(1, Math.max(0, dur - t) / coda)
    const fase = 2 * Math.PI * freq * t
    const s = onda === 'square' ? (Math.sin(fase) >= 0 ? 1 : -1)
      : onda === 'triangle' ? 2 / Math.PI * Math.asin(Math.sin(fase))
        : Math.sin(fase)
    out[i] = s * vol * env
  }
  return out
}

const somma = (dur, parti) => {
  const out = new Float32Array(Math.round(SR * dur))
  for (const [quando, dati] of parti) {
    const da = Math.round(quando * SR)
    for (let i = 0; i < dati.length && da + i < out.length; i++) out[da + i] += dati[i]
  }
  return out
}

const seme = (s) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }

function campana(freq, dur = 1.3) {
  const n = Math.round(SR * dur), out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const env = Math.exp(-3.2 * t / dur) * Math.min(1, t / .004)
    out[i] = (Math.sin(2 * Math.PI * freq * t) + .5 * Math.sin(2 * Math.PI * freq * 2.01 * t) + .25 * Math.sin(2 * Math.PI * freq * 3.02 * t)) * .28 * env
  }
  return out
}

function applausi(dur = 1.8) {
  const n = Math.round(SR * dur), out = new Float32Array(n), r = seme(42)
  for (let c = 0; c < 90; c++) {
    const da = Math.floor(r() * SR * (dur - .12)), len = Math.floor(SR * (.02 + r() * .05)), amp = .1 + r() * .22
    for (let i = 0; i < len; i++) out[da + i] += (r() * 2 - 1) * amp * Math.exp(-i / (len * .35))
  }
  return out
}

function scrivi(nome, dati) {
  let picco = 0
  for (const x of dati) picco = Math.max(picco, Math.abs(x))
  const g = picco > .98 ? .98 / picco : 1
  const n = dati.length, buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, dati[i] * g)) * 32767), 44 + i * 2)
  fs.writeFileSync(path.join(OUT, nome), buf)
  console.log(nome, `${(n / SR).toFixed(2)} s`)
}

scrivi('successo.wav', somma(1.05, [
  [0, nota(523.25, .18, { onda: 'triangle', vol: .3 })],
  [.1, nota(659.25, .18, { onda: 'triangle', vol: .3 })],
  [.2, nota(783.99, .18, { onda: 'triangle', vol: .3 })],
  [.3, nota(1046.5, .62, { onda: 'triangle', vol: .32, coda: .4 })],
]))

scrivi('errore.wav', somma(.75, [
  [0, nota(220, .2, { onda: 'square', vol: .18 })],
  [.18, nota(185, .2, { onda: 'square', vol: .18 })],
  [.36, nota(146.83, .35, { onda: 'square', vol: .18, coda: .2 })],
]))

scrivi('campanella.wav', campana(880))

scrivi('campanella2.wav', somma(1.5, [
  [0, campana(880)],
  [.62, campana(1174.66, .85)],
]))

scrivi('applausi.wav', applausi())

scrivi('fanfara.wav', somma(1.9, [
  [0, nota(523.25, .22, { onda: 'square', vol: .16 })],
  [.18, nota(659.25, .22, { onda: 'square', vol: .16 })],
  [.36, nota(783.99, .22, { onda: 'square', vol: .16 })],
  [.54, nota(1046.5, .3, { onda: 'square', vol: .16 })],
  [.84, nota(783.99, .2, { onda: 'square', vol: .14 })],
  [1.02, nota(1046.5, .8, { onda: 'square', vol: .18, coda: .5 })],
  [1.02, nota(523.25, .8, { onda: 'triangle', vol: .18, coda: .5 })],
  [1.02, nota(659.25, .8, { onda: 'triangle', vol: .14, coda: .5 })],
]))

scrivi('bip.wav', nota(1000, .09, { onda: 'sine', vol: .3, coda: .05 }))

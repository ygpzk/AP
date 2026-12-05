// Lo spettro (games/spettro/): l'analizzatore del microfono. Il microfono di Edge è sempre quello finto dello strumento:
// qui gli si dà da ascoltare un suono fatto apposta (un giro di quattro accordi arpeggiati con cassa, rullante e
// charleston, poi una nota sola, poi un fruscio), scritto in un WAV nella cartella temporanea. Tutto il resto è l'app
// vera: la FFT, le barre, i picchi, la nota, i decibel e l'accordo letto dalla croma.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const SR = 48000
const GIRO = 9.6, NOTA = 2.0, FRUSCIO = 1.6, LUNGO = GIRO + NOTA + FRUSCIO // i tre pezzi del suono, in secondi

/** Il suono per il microfono finto: PCM a 16 bit, 48 kHz, mono. Gira in tondo (Edge lo ripete da capo). */
function suono() {
  const n = Math.round(LUNGO * SR), x = new Float32Array(n)
  const hz = (m) => 440 * 2 ** ((m - 69) / 12)
  let seme = 20261128
  const caso = () => ((seme = (seme * 1664525 + 1013904223) >>> 0) / 2147483648) - 1
  const metti = (t0, dura, fn) => {
    const i0 = Math.round(t0 * SR), i1 = Math.min(n, Math.round((t0 + dura) * SR))
    for (let i = i0; i < i1; i++) x[i] += fn((i - i0) / SR)
  }
  const P = 2 * Math.PI
  // una corda pizzicata: otto armoniche, le alte si spengono prima
  const pizzico = (t0, midi, amp) => {
    const f = hz(midi)
    metti(t0, 1.3, (t) => { let s = 0; for (let k = 1; k <= 8; k++) s += Math.sin(P * f * k * t) / k * Math.exp(-t * (1.6 + k * 0.8)); return amp * s * Math.min(1, t / 0.004) })
  }
  const basso = (t0, midi, dura, amp) => {
    const f = hz(midi)
    metti(t0, dura, (t) => { let s = 0; for (let k = 1; k <= 5; k++) s += Math.sin(P * f * k * t) / k; return amp * s * Math.min(1, t / 0.01) * Math.min(1, (dura - t) / 0.08) })
  }
  const cassa = (t0) => metti(t0, 0.3, (t) => 0.17 * Math.sin(P * (45 * t + (150 - 45) * 0.045 * (1 - Math.exp(-t / 0.045)))) * Math.exp(-t / 0.09))
  const rullante = (t0) => { let y = 0; metti(t0, 0.2, (t) => { y += 0.45 * (caso() - y); return (0.1 * y + 0.03 * Math.sin(P * 185 * t)) * Math.exp(-t / 0.05) }) }
  const charleston = (t0, amp, coda) => { let prima = 0; metti(t0, coda * 5, (t) => { const r = caso(), d = r - prima; prima = r; return amp * d * Math.exp(-t / coda) }) }
  const canto = (t0, midi, dura) => {
    const f = hz(midi)
    metti(t0, dura, (t) => 0.05 * (Math.sin(P * f * t + 0.6 * Math.sin(P * 5.5 * t)) + 0.3 * Math.sin(2 * P * f * t)) * Math.min(1, t / 0.02) * Math.min(1, (dura - t) / 0.06))
  }

  // ── il giro: do maggiore, la minore, fa maggiore, sol maggiore (2,4 secondi l'uno, crome da 0,3) ──
  const ACCORDI = [
    { basso: 48, note: [60, 64, 67, 72], canto: [79, 76, 72, 76] },
    { basso: 45, note: [57, 60, 64, 69], canto: [81, 76, 72, 76] },
    { basso: 41, note: [53, 57, 60, 65], canto: [77, 72, 69, 72] },
    { basso: 43, note: [55, 59, 62, 67], canto: [79, 74, 71, 74] },
  ]
  const ARPEGGIO = [0, 1, 2, 3, 2, 1, 2, 3]
  ACCORDI.forEach((a, c) => {
    const t0 = c * 2.4
    basso(t0, a.basso, 2.36, 0.05)
    ARPEGGIO.forEach((k, i) => pizzico(t0 + i * 0.3, a.note[k], 0.085))
    for (let b = 0; b < 4; b++) {
      cassa(t0 + b * 0.6)
      if (b % 2) rullante(t0 + b * 0.6)
      canto(t0 + b * 0.6, a.canto[b], 0.56)
      charleston(t0 + b * 0.6, 0.03, 0.03)
      charleston(t0 + b * 0.6 + 0.3, 0.05, b === 3 ? 0.09 : 0.035)
    }
  })
  // sull'ultimo accordo una nota che sale da 500 Hz a 9 kHz: un picco che attraversa lo schermo
  metti(7.2, 2.4, (t) => { const f0 = 500, k = Math.log(9000 / f0) / 2.4; return 0.08 * Math.sin(P * f0 * (Math.exp(k * t) - 1) / k) * Math.min(1, t / 0.05) * Math.min(1, (2.4 - t) / 0.1) })

  // ── una nota sola: un la a 440 Hz con due armoniche leggere ──
  metti(GIRO + 0.1, NOTA - 0.2, (t) => (0.12 * Math.sin(P * 440 * t) + 0.02 * Math.sin(P * 1320 * t) + 0.012 * Math.sin(P * 2200 * t)) * Math.min(1, t / 0.06) * Math.min(1, (NOTA - 0.2 - t) / 0.06))

  // ── un fruscio che cresce e cala: tutte le barre insieme ──
  { let y = 0; metti(GIRO + NOTA, FRUSCIO, (t) => { const r = caso(); y += 0.2 * (r - y); return (0.55 * y + 0.12 * r) * Math.sin(Math.PI * t / FRUSCIO) ** 2 }) }

  let picco = 0
  for (let i = 0; i < n; i++) picco = Math.max(picco, Math.abs(x[i]))
  const scala = picco > 0.9 ? 0.9 / picco : 1
  const wav = Buffer.alloc(44 + n * 2)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVE', 8); wav.write('fmt ', 12)
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24)
  wav.writeUInt32LE(SR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] * scala)) * 32767), 44 + i * 2)
  return wav
}

export default {
  vista: { w: 1280 },
  note: 'Catture vere dello spettro (games/spettro/) in funzione il 5.12.2026, da ospite. Il microfono è quello finto del browser: ascolta un suono preparato apposta (quattro accordi arpeggiati con la batteria, una nota sola, un fruscio). Barre, picchi, nota, decibel e accordo li calcola l’app dal vivo.',
  async prepara({ cartella }) {
    const file = join(cartella, 'spettro-microfono.wav')
    writeFileSync(file, suono())
    return { microfono: file }
  },
  async scena(p) {
    await p.apri('qui:spettro')
    const D = 'dialog[open][data-app="spettro"]'
    await p.finche(`document.querySelector('${D} [data-mic]')`)
    await p.clic(`${D} [data-mic]`, { dopo: 100 })
    await p.finche(`document.querySelector('${D} [data-stato]').textContent === 'ascolto'`)
    // Nei primi secondi col microfono acceso la ripresa a volte dà due o tre fotogrammi al secondo, dopo una sessantina:
    // si lascia girare il suono e si riprende dal giro dopo. Per sapere dove comincia ci si aggancia a quello che l'app
    // legge: la nota sola (la4 fermo per più di 0,8 s, gli arpeggi durano 0,3 s) e poi il fruscio, che arriva a 11,6 s
    await p.dormi(4000)
    await p.js(`new Promise((fatto) => {
      const nota = () => document.querySelector('${D} [data-nota2]').textContent
      let da = 0, sentita = false
      const guarda = () => {
        if (nota() === 'la4') { da ||= performance.now(); if (performance.now() - da > 800) sentita = true }
        else if (sentita) return fatto(true)
        else da = 0
        requestAnimationFrame(guarda)
      }
      guarda()
    })`)
    const t0 = Date.now() + Math.round((LUNGO - GIRO - NOTA) * 1000) - 100
    const fino = async (ms) => { const resta = ms - (Date.now() - t0); if (resta > 0) await p.dormi(resta) }
    await fino(0)
    // 0–7,2 s il giro di quattro accordi; 7,2–9,6 il picco che sale; 9,6–11,6 una nota sola; 11,6–13,2 il fruscio.
    // Il filmato prende i quattro accordi e quasi tutto il picco che sale
    await p.film(async () => { await fino(9000) })
    await fino(9100)
    await p.foto(1, { it: 'Le barre seguono il giro di accordi e l’app scrive la nota più forte', en: 'The bars follow the chord progression and the app writes the strongest note' })
    await fino(10200)
    await p.foto(2, { it: 'Una nota sola: l’app scrive «la» e la frequenza', en: 'A single note: the app writes “la” and its frequency' })
    await fino(12000)
    await p.foto(3, { it: 'Il fruscio accende tutte le frequenze insieme', en: 'Noise lights every frequency at once' })
  },
}

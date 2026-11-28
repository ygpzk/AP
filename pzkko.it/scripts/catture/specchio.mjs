// Specchio (games/specchio/): lo shader WebGL sulla webcam, usato davvero. La fotocamera è quella FINTA di Edge (mai
// quella vera): le si dà un filmato fatto qui con ffmpeg dai disegni del sito — la chiocciola a matita su un foglio
// che dondola davanti alla serranda, con la ruota della roulette accanto. Nessuna persona, nessuna stanza.
import { join } from 'node:path'

export default {
  vista: { w: 1280 },
  note: 'Catture vere dello Specchio (games/specchio/) in funzione il 28.11.2026, da ospite. La camera è quella finta di Edge: guarda un filmato fatto con i disegni del sito (la chiocciola, la ruota, la serranda), non una persona; gli effetti sono quelli veri dello shader, scelti coi loro tasti.',
  async prepara({ ff, cartella, radice }) {
    const arte = (f) => join(radice, 'public', 'art', f)
    const camera = join(cartella, 'specchio-camera.mjpeg')
    const T = 10 // secondi: tutti i movimenti hanno periodi che dividono 10, così il filmato gira in tondo senza scatti
    ff([
      '-loop', '1', '-t', String(T), '-i', arte('muro.webp'),
      '-loop', '1', '-t', String(T), '-i', arte('arte3/chiocciola.webp'),
      '-loop', '1', '-t', String(T), '-i', arte('arte2/ruota.webp'),
      '-f', 'lavfi', '-t', String(T), '-i', 'color=c=0xf2eee3:s=560x700:r=30',
      '-filter_complex', [
        `[0]fps=30,scale=2000:-2,crop=1280:720:x='360+300*sin(2*PI*t/10)':y='100+80*cos(2*PI*t/10)'[fondo]`,
        `[1]fps=30,scale=500:-2[ch]`,
        `[3][ch]overlay=(W-w)/2:(H-h)/2,format=rgba,rotate=a='0.10*sin(2*PI*t/5)':c=none:ow=760:oh=860[foglio]`,
        `[2]fps=30,scale=380:-2,format=rgba,rotate=a='0.30*sin(2*PI*t/2.5)':c=none:ow=520:oh=520[ruota]`,
        `[fondo][ruota]overlay=x='40+40*sin(2*PI*t/5)':y='120+70*cos(2*PI*t/5)'[a]`,
        `[a][foglio]overlay=x='430+130*sin(2*PI*t/10)':y='-70+30*sin(2*PI*t/5)',format=yuvj420p[v]`,
      ].join(';'),
      '-map', '[v]', '-t', String(T), '-r', '30', '-c:v', 'mjpeg', '-q:v', '4', '-f', 'mjpeg', camera,
    ])
    return { camera }
  },
  async scena(p) {
    await p.apri('qui:specchio')
    await p.finche(`document.querySelector('dialog[open] [data-camera]')`)
    const D = 'dialog[open] '
    // la mano a orologio: porta il mouse fin lì in ms veri (i passi di p.muovi cambiano durata col carico del pc)
    let qui = [p.w / 2, p.h / 2]
    const vai = async (x, y, ms) => {
      const [x0, y0] = qui, t0 = Date.now()
      for (;;) {
        const k = Math.min(1, (Date.now() - t0) / ms), m = k * k * (3 - 2 * k)
        await p.muovi(x0 + (x - x0) * m, y0 + (y - y0) * m, 0)
        if (k >= 1) break
        await p.dormi(6)
      }
      qui = [x, y]
    }
    const premi = async (sel, ms = 300, dopo = 120) => { await vai(...await p.punto(D + sel), ms); await p.giu(); await p.dormi(60); await p.su(); await p.dormi(dopo) }
    const effetto = (n, ms, dopo) => premi(`[data-eff="${n}"]`, ms, dopo)
    const NORMALE = 0, CALEIDOSCOPIO = 1, PIXEL = 2, CRT = 3, TERMICO = 4, CONTORNI = 5
    const tela = await p.js(`(() => { const r = document.querySelector('dialog[open] .sc-scena').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)

    await premi('[data-camera]', 300, 300)
    await p.finche(`/in diretta/.test(document.querySelector('dialog[open] [data-stato]').textContent)`)
    await p.dormi(1500)
    await vai(tela[0] + 100, tela[1] + 40, 250)

    await p.film(async () => {
      const t0 = Date.now()
      await p.dormi(500)
      await effetto(CALEIDOSCOPIO, 420, 0)
      await vai(tela[0], tela[1], 380)
      await p.dormi(850)
      await effetto(PIXEL, 330, 500)
      await effetto(CRT, 220, 550)
      await effetto(TERMICO, 220, 0)
      await vai(tela[0] - 80, tela[1] + 30, 380)
      await p.dormi(550)
      await effetto(CONTORNI, 330, 0)
      await vai(tela[0] + 100, tela[1] + 40, 380)
      // il filmato dura sempre nove secondi circa, qualunque sia il carico del pc
      await p.dormi(Math.max(700, 8200 - (Date.now() - t0)))
    })

    const fuori = () => vai(tela[0] + 80, tela[1] + 260, 200)
    await effetto(CALEIDOSCOPIO); await fuori(); await p.dormi(700)
    await p.foto(1, { it: 'Caleidoscopio: il piano piegato in sei spicchi', en: 'Kaleidoscope: the plane folded into six wedges' })
    await effetto(TERMICO); await fuori(); await p.dormi(900)
    await p.foto(2, { it: 'Termico: la luminanza diventa una scala di calore', en: 'Thermal: luminance becomes a heat scale' })
    await effetto(CONTORNI); await fuori(); await p.dormi(900)
    await p.foto(3, { it: 'Contorni: un filtro di Sobel su ogni fotogramma', en: 'Edges: a Sobel filter on every frame' })
    void NORMALE
  },
}

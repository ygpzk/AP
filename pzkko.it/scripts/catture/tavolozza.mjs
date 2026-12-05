// La Tavolozza (games/tavolozza/): il banco di colore in OKLCH. Si usa davvero: il cursore «ruota» trascinato col mouse,
// le armonie, «a caso», un esadecimale battuto nel suo campo, il daltonismo simulato.
const D = 'dialog[open][data-app="tavolozza"]'

export default {
  vista: { w: 1280 },
  note: 'Catture vere della Tavolozza (games/tavolozza/) in funzione il 5.12.2026, da ospite: i colori escono dal cursore trascinato, dai tasti delle armonie, da «a caso» e da esadecimali battuti nel campo.',
  async scena(p) {
    // il mouse a tempo: p.muovi conta i passi, e col pc carico un secondo ne dura tre. Qui il tratto dura i ms chiesti
    // qualunque sia il passo (gli eventi sono gli stessi, veri, via p.cdp).
    let giu = false
    const scivola = async (x, y, ms) => {
      const [x0, y0] = await p.js('[window.__mx ?? innerWidth / 2, window.__my ?? innerHeight / 2]')
      const t0 = Date.now()
      for (;;) {
        const k = Math.min(1, (Date.now() - t0) / Math.max(1, ms)), m = k * k * (3 - 2 * k)
        await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x - x0) * m, y: y0 + (y - y0) * m, buttons: giu ? 1 : 0, button: giu ? 'left' : 'none' })
        if (k >= 1) break
      }
      await p.muovi(x, y, 0)
    }
    const premi = async (dove, ms = 300, dopo = 300) => {
      const [x, y] = typeof dove === 'string' ? await p.punto(dove) : dove
      await scivola(x, y, ms); await p.giu(); await p.dormi(50); await p.su(); await p.dormi(dopo)
    }
    const tira = async (punti, ms) => {
      await scivola(punti[0][0], punti[0][1], 280); giu = true; await p.giu(); await p.dormi(40)
      for (const [x, y] of punti.slice(1)) await scivola(x, y, ms)
      giu = false; await p.su()
    }
    await p.js(`addEventListener('mousemove', (e) => { window.__mx = e.clientX; window.__my = e.clientY }, true)`)

    await p.apri('qui:tavolozza')
    await p.finche(`document.querySelector('${D} .tv-sw')`)
    await p.dormi(600)

    // il punto del cursore per un certo valore (il pomello sta dentro la corsa, largo circa 16 px)
    const sul = async (sel, v) => p.js(`(() => { const e = document.querySelector('${D} ${sel}'), b = e.getBoundingClientRect(), k = (${v} - +e.min) / (+e.max - +e.min); return [b.left + 8 + k * (b.width - 16), b.top + b.height / 2] })()`)
    // un esadecimale battuto davvero nel campo (prima si svuota coi tasti)
    const batti = async (hex, ritmo = 60) => {
      await premi(await p.punto(`${D} [data-hex]`, { dx: 0.92 }), 250, 120)
      for (let i = 0; i < 9; i++) await p.tasto('Backspace', { tieni: 20, dopo: 25 })
      await p.scrivi(hex, ritmo)
    }
    const via = async () => { await scivola(p.w - 24, p.h - 16, 150); await p.dormi(350) }

    await p.film(async () => {
      // i tempi sono stretti: col pc carico ogni gesto dura di più, e il filmato deve restare sotto gli undici secondi
      await p.dormi(200)
      // la ruota: tutto il giro dei colori, avanti e indietro
      await tira([await sul('[data-ruota]', 0), await sul('[data-ruota]', 160), await sul('[data-ruota]', -130), await sul('[data-ruota]', 64)], 650)
      await premi(`${D} [data-armonia="triade"]`, 300, 320)
      await premi(`${D} [data-armonia="tetrade"]`, 200, 320)
      await premi(`${D} [data-armonia="complementare"]`, 200, 320)
      await premi(`${D} [data-caso]`, 380, 350)
      await premi(`${D} [data-caso]`, 0, 350)
      await premi(`${D} .tv-sw:nth-child(3)`, 320, 450)
    })

    // 1, una triade da un blu battuto a mano
    await tira([await sul('[data-ruota]', 64), await sul('[data-ruota]', 0)], 300)
    await batti('#1446a0')
    await premi(`${D} [data-armonia="triade"]`)
    await premi(`${D} .tv-sw:nth-child(2)`, 300, 500)
    await via()
    await p.foto(1, { it: 'Una triade da un blu battuto a mano: cinque colori coi codici OKLCH e il contrasto WCAG', en: 'A triad from a hand-typed blue: five colours with OKLCH codes and WCAG contrast' })

    // 2, una tetrade come la vede chi ha la deuteranopia
    await batti('#e8501c')
    await premi(`${D} [data-armonia="tetrade"]`)
    await premi(`${D} [data-dalto="deuteranopia"]`, 300, 300)
    await premi(`${D} .tv-sw:nth-child(4)`, 300, 500)
    await via()
    await p.foto(2, { it: 'Una tetrade vista con la deuteranopia simulata', en: 'A tetrad seen through simulated deuteranopia' })

    // 3, monocroma, con la cromia abbassata
    await premi(`${D} [data-dalto="normale"]`)
    await batti('#23864a')
    await premi(`${D} [data-armonia="mono"]`)
    await tira([await sul('[data-cromia]', 1), await sul('[data-cromia]', 0.62)], 500)
    await premi(`${D} [data-copia-css]`, 300, 500)
    await via()
    await p.foto(3, { it: 'Monocroma su un verde con la cromia abbassata, e le variabili CSS copiate', en: 'Monochrome on a green with chroma lowered, and the CSS variables copied' })
  },
}

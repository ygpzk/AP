// pzk$meeting (tools/lezioni/): la pagina vera, scorsa piano. Il foglio grande che racconta cos’è, gli appunti di
// esempio attaccati col nastro, la barra sempre in primo piano e in fondo le formule, i limiti e la privacy.
export default {
  vista: { w: 1280 },
  url: '/tools/lezioni/',
  attesa: 2000,
  note: 'Catture vere di pzk$meeting (/tools/lezioni/) in funzione il 28.11.2026: la pagina vera scorsa a mano, coi suoi fogli e le sue immagini. Nessuna app da avviare: è la pagina di presentazione dello strumento.',
  async scena(p) {
    const alto = (sel) => p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; return e.getBoundingClientRect().top + scrollY })()`)
    const centro = (sel) => p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`)
    const max = await p.js('document.scrollingElement.scrollHeight - innerHeight')
    const testa = await alto('.testa')
    const stampa = await alto('.stampa')
    const barra = await alto('.vol.c-kraft')
    const limiti = await alto('.vol.c-lucido')

    // 1 · gli appunti di esempio: il risultato dello strumento, con le formule e il grafico
    await p.scorri(Math.max(0, stampa - 30), 500)
    await p.finche(`(() => { const i = document.querySelector('.stampa img'); return i && i.complete && i.naturalWidth > 0 })()`, { timeout: 6000 })
    await p.dormi(600)
    await p.foto(1, { it: 'Gli appunti di esempio: formule, grafici e il detto a voce', en: 'A sample of the notes: formulas, graphs and what was said' })

    // il filmato parte dal foglio grande, poi scende piano fra i fogli
    await p.scorri(Math.max(0, testa + 20), 500)
    await p.dormi(500)
    await p.muovi(p.w - 30, p.h - 20, 120)
    await p.film(async () => {
      await p.dormi(350)
      await p.scorri(Math.min(max, testa + 520), 2000)
      await p.dormi(250)
      const c = await centro('.vol.c-crema')               // «cosa fa»: il foglio si solleva sotto il puntatore
      if (c) { await p.muovi(c[0], c[1], 350); await p.dormi(350) }
      await p.scorri(Math.min(max, testa + 1100), 2000)
      await p.dormi(250)
      await p.scorri(Math.max(0, max - 80), 2200)
      await p.dormi(350)
    })

    // 2 · la barra sempre in primo piano, col file grezzo accanto
    await p.scorri(Math.max(0, barra - 100), 600)
    await p.finche(`(() => { const i = document.querySelector('.vol.c-kraft img'); return i && i.complete && i.naturalWidth > 0 })()`, { timeout: 6000 })
    await p.dormi(500)
    await p.foto(2, { it: 'La barra attaccata al bordo dello schermo, sempre in primo piano', en: 'The bar stuck to the screen edge, always on top' })

    // 3 · le formule, i limiti raccontati onestamente, la privacy
    await p.scorri(Math.max(0, limiti - 100), 600)
    await p.dormi(500)
    await p.foto(3, { it: 'I limiti raccontati onestamente e la privacy', en: 'The honestly stated limits and privacy' })
  },
}

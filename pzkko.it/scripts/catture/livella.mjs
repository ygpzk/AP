// Livella (games/livella/): la bolla che segue i sensori di movimento. Qui il telefono non c'è: l'inclinazione arriva
// dai sensori emulati del browser (DeviceOrientation, p.orientamento), cambiata a piccoli passi come una mano che
// appoggia il telefono su un piano; i tasti («accendi i sensori», «calibra qui») sono premuti davvero.
export default {
  vista: { w: 1280 }, // la cassetta è alta: a 1280 ci sta tutta, dalla livella ai tasti
  note: 'Catture vere della Livella (games/livella/) in funzione il 5.12.2026, da ospite. Non c\'è un telefono: l\'inclinazione arriva dai sensori emulati del browser (DeviceOrientation), mossa a piccoli passi; bolla, numeri e scritte sono quelli che l\'app calcola. La bussola resta ferma perché il browser qui non dà il nord.',
  async scena(p) {
    await p.apri('qui:livella')
    await p.finche(`document.querySelector('dialog[open] [data-sensori]')`)
    const D = 'dialog[open] '
    // la mano a orologio: porta il mouse fin lì in ms veri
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

    // il telefono finto: una posa (beta = avanti/indietro, gamma = destra/sinistra) che cambia nel tempo, col tremolio
    // piccolo dei sensori veri. `posa` è la funzione del momento; un ciclo la manda al browser ogni 25 ms.
    const morbido = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k) }
    let posa = () => [-12, -16], tremolio = 1, vivo = true
    const inizio = Date.now()
    const sensori = (async () => {
      while (vivo) {
        const t = (Date.now() - inizio) / 1000
        const [b, g] = posa()
        try { await p.orientamento(30 + 4 * Math.sin(t / 3), b + tremolio * (0.22 * Math.sin(t * 13) + 0.14 * Math.sin(t * 7.3)), g + tremolio * (0.22 * Math.cos(t * 11) + 0.14 * Math.sin(t * 5.1))) } catch {}
        await p.dormi(25)
      }
    })()
    // passa da una posa all'altra in `ms`, morbido
    const inclina = (b1, g1, ms) => new Promise((fatto) => {
      const [b0, g0] = posa(), t0 = Date.now()
      posa = () => { const k = morbido((Date.now() - t0) / ms); return [b0 + (b1 - b0) * k, g0 + (g1 - g0) * k] }
      setTimeout(fatto, ms)
    })

    await premi('[data-sensori]', 300, 300)
    await p.finche(`document.querySelector('dialog[open] [data-sensori]').getAttribute('aria-pressed') === 'true'`)
    const tasto = await p.punto(D + '[data-calibra]')
    await vai(tasto[0] + 150, tasto[1] - 60, 250)
    await p.dormi(500)

    await p.film(async () => {
      const t0 = Date.now()
      await p.dormi(400)
      // il telefono viene appoggiato: la bolla gira in tondo sempre più stretta e si ferma al centro
      const s0 = Date.now(), giro = 3800, a0 = Math.atan2(-12, -16)
      posa = () => { const u = Math.min(1, (Date.now() - s0) / giro), r = 20 * (1 - morbido(u)), a = a0 + Math.PI * 2 * 1.6 * u; return [r * Math.sin(a), r * Math.cos(a)] }
      await p.dormi(giro + 700)
      // inclinato a destra, e lo zero si mette lì: «calibra qui»
      const via = inclina(8, 21, 1100)
      await vai(tasto[0] + 40, tasto[1] - 14, 800)
      await via
      await p.dormi(250)
      await premi('[data-calibra]', 300, 350)
      // si rimette in piano: adesso la bolla scappa dall'altra parte
      await inclina(-3, 2, 1300)
      await p.dormi(Math.max(250, 8200 - (Date.now() - t0)))
    })

    // le tre foto: in bolla, tutta a destra, in avanti (lo zero è quello della calibrazione: 8° e 21°)
    tremolio = 0.3
    await vai(tasto[0] + 240, tasto[1] + 10, 250)
    await inclina(8.1, 20.9, 700); await p.dormi(500)
    await p.foto(1, { it: 'In bolla: la bolla è al centro e la scritta diventa verde', en: 'Level: the bubble sits in the centre and the label turns green' })
    await inclina(11, 45, 800); await p.dormi(500)
    await p.foto(2, { it: 'Piano inclinato di ventiquattro gradi: la bolla si sposta a destra', en: 'A twenty-four degree slope: the bubble moves right' })
    await inclina(27, 21.5, 800); await p.dormi(500)
    await p.foto(3, { it: 'Inclinato in avanti: la bolla scende e i numeri dicono di quanto', en: 'Tilted forward: the bubble drops and the numbers say by how much' })
    vivo = false
    await sensori
  },
}

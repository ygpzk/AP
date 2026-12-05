// Plotter (games/plotter/): il plotter generativo usato davvero. Si preme un algoritmo e il Web Worker calcola il
// disegno, che si vede crescere tratto per tratto; si scrive un seme, si cambia l'inchiostro, si tira il dado.
export default {
  vista: { w: 1280 },
  note: 'Catture vere del Plotter (games/plotter/) in funzione il 5.12.2026, da ospite: algoritmi, seme, densità e inchiostro scelti coi loro comandi, i disegni li ha tracciati il suo Web Worker.',
  async scena(p) {
    // Il disegno che cresce si ridisegna intero a ogni fotogramma: a piena scala la GPU del browser senza finestra resta
    // indietro (anche 7 secondi per un clic mentre crescono le armoniche) e il filmato va a scatti. Il filmato quindi si
    // gira a scala 1 (esce comunque a 1280×720), e le foto a piena scala, col plotter chiuso e riaperto: il canvas prende
    // la scala quando nasce.
    const scala = (s) => p.cdp('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: s, mobile: false })
    await scala(1)
    await p.apri('qui:plotter')
    await p.finche(`document.querySelector('dialog[open] [data-tela]')`)
    const D = 'dialog[open] '
    const pronto = () => p.finche(`/pronto/.test(document.querySelector('dialog[open] [data-stato]').textContent)`)
    await pronto()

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
    const premi = async (sel, ms = 300, dopo = 120, o) => { await vai(...await p.punto(D + sel, o), ms); await p.giu(); await p.dormi(60); await p.su(); await p.dormi(dopo) }
    // il seme si scrive davvero: clic nel campo, Ctrl+A (seleziona il numero che c'è) e poi i tasti
    const seme = async (n) => {
      await premi('[data-seme]', 250, 60, { dx: 0.3 })
      const a = { key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 }
      await p.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...a, commands: ['selectAll'] })
      await p.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...a })
      await p.dormi(60)
      await p.scrivi(String(n), 60)
    }
    const algo = (a, ms, dopo) => premi(`[data-algo="${a}"]`, ms, dopo)
    const inchiostro = (c, ms, dopo) => premi(`[data-palette="${c}"]`, ms, dopo)
    const tela = await p.js(`(() => { const r = document.querySelector('dialog[open] .pl-scena').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)

    // prima del filmato: il flusso fitto, con un seme scelto
    await premi('[data-densita]', 250, 150, { dx: 0.99 })
    await seme(2026)
    await premi('[data-disegna]', 250, 200)
    await pronto()
    await vai(tela[0] + 120, tela[1] + 60, 250)
    await p.dormi(300)

    await p.film(async () => {
      const t0 = Date.now()
      await p.dormi(300)
      await algo('armoniche', 450, 0)
      await vai(tela[0], tela[1] - 40, 500)
      await p.dormi(500)
      await inchiostro('sera', 400, 100)
      await algo('rose', 400, 0)
      await vai(tela[0] - 60, tela[1] + 50, 500)
      await p.dormi(500)
      await inchiostro('botanica', 400, 100)
      // il dado: un seme nuovo, e la rosa si ridisegna (il flusso fitto, 160.000 tratti, anche a scala 1 darebbe cinque
      // fotogrammi al secondo mentre cresce: resta nel primo fotogramma, già disegnato)
      await premi('[data-dado]', 450, 0)
      await vai(tela[0] + 120, tela[1] + 60, 500)
      // il filmato dura sempre nove secondi circa, qualunque sia il carico del pc
      await p.dormi(Math.max(900, 8300 - (Date.now() - t0)))
    })

    // si chiude il plotter col suo tasto, si torna alla scala di cattura.mjs e si riapre: riparte dall'ultimo disegno
    await premi('[data-chiudi]', 300, 300)
    await p.finche(`!document.querySelector('dialog[data-app="plotter"]')`)
    await scala(Math.max(1.5, 1920 / p.w))
    await p.apri('qui:plotter')
    await p.finche(`document.querySelector('dialog[open] [data-tela]')`)
    await pronto()

    // le tre foto: tre algoritmi, tre inchiostri, semi scritti a mano
    const fuori = () => vai(tela[0] + 60, tela[1] + 250, 200)
    await seme(7)
    await algo('armoniche')
    await pronto(); await fuori(); await p.dormi(300)
    await p.foto(1, { it: 'Armoniche: quattro pendoli per ogni curva', en: 'Harmonics: four pendulums for each curve' })
    await inchiostro('sera')
    await seme(1998)
    await algo('rose')
    await pronto(); await fuori(); await p.dormi(300)
    await p.foto(2, { it: 'Rose di Grandi sovrapposte, con l\'inchiostro della sera', en: 'Overlapping Grandi roses in the evening ink' })
    await inchiostro('inchiostro')
    await premi('[data-densita]', 250, 150, { dx: 0.01 })
    await seme(42)
    await algo('truchet')
    await pronto(); await fuori(); await p.dormi(300)
    await p.foto(3, { it: 'Truchet: piastrelle grandi con due archi ciascuna', en: 'Truchet: large tiles with two arcs each' })
  },
}

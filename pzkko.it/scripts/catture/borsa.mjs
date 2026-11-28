// La Borsa $pzk (telefono/schermo.js + zero/os/banca.js, la seconda pagina), da ospite: il cambio PZK/EUR€ vero di
// api/borsa.mjs. Si cambia periodo (la linea si ridisegna da sinistra), si accende il cursore e lo si porta lungo le 24 ore,
// poi i numeri e il portafoglio coi led.
export default {
  vista: { w: 1120 },
  note: 'Catture vere della Borsa $pzk (pzk os, app singola) in funzione il 28.11.2026, da ospite: il cambio è quello vero della banca in quel momento, il portafoglio ha i 1.000 $pzk finti della sessione.',
  async scena(p) {
    const aperta = `document.querySelector('dialog.sch[open] .sch__lcd')`
    // un punto dell'lcd (256 × 128) → un punto della pagina
    const lcd = async (x, y) => { const r = await p.js(`(() => { const b = ${aperta}.getBoundingClientRect(); return [b.left, b.top, b.width, b.height] })()`); return [r[0] + (x / 256) * r[2], r[1] + (y / 128) * r[3]] }
    const tocca = async (x, y, o) => p.clic(await lcd(x, y), o)
    const DESTRA = [246, 22] // la freccia ▶ della testata

    await p.apri('qui:app:borsa')
    await p.finche(aperta)
    // la banca deve aver dato all'ospite i suoi 1.000 $pzk (se è in pausa la ripresa si ferma qui: niente portafoglio a zero)
    await p.js(`import('/games/pzk.js').then((z) => { window.__pzk = z; return true })`)
    await p.finche(`window.__pzk.saldo() >= 1000`, { timeout: 30000 })
    await p.dormi(2500)                                        // le 24 ore arrivano dalla banca
    await p.tasto('ArrowDown'); await p.dormi(2000)            // 7 giorni
    await p.tasto('ArrowDown'); await p.dormi(2500)            // 30 giorni: da qui parte il filmato
    await p.muovi(...(await lcd(150, 46)), 300)

    await p.film(async () => {
      await p.dormi(500)
      await p.tasto('ArrowUp'); await p.dormi(1000)            // 7 giorni: la linea si ridisegna
      await p.tasto('ArrowUp'); await p.dormi(900)             // 24 ore
      await tocca(236, 78, { ms: 450, dopo: 350 })             // il clic sul grafico accende il cursore
      for (let i = 0; i < 21; i++) await p.tasto('ArrowLeft', { tieni: 20, dopo: 25 })
      await p.dormi(250)
      for (let i = 0; i < 6; i++) await p.tasto('ArrowRight', { tieni: 20, dopo: 25 })
      await p.dormi(450)
      await p.tasto('Enter'); await p.dormi(150)               // via il cursore
      await tocca(...DESTRA, { ms: 400, dopo: 800 })           // i numeri
      await tocca(...DESTRA, { ms: 150, dopo: 1200 })          // il portafoglio: la prova dei segmenti
    })

    // 1 · il cursore sulle 24 ore
    await p.tasto('ArrowRight'); await p.dormi(1200)
    await p.tasto('Enter'); await p.dormi(300)
    for (let i = 0; i < 24; i++) await p.tasto('ArrowLeft', { tieni: 25, dopo: 35 })
    await p.muovi(...(await lcd(128, 122)), 200)
    await p.dormi(500)
    await p.foto(1, { it: 'Il cursore sulle 24 ore: il cambio di quel momento', en: 'The cursor on the 24 hours: the rate at that moment' })
    await p.tasto('Enter'); await p.dormi(200)
    // 2 · i numeri
    await p.tasto('ArrowRight'); await p.dormi(1200)
    await p.foto(2, { it: 'I numeri della borsa: le variazioni e i $pzk in giro', en: 'The exchange figures: the changes and the $pzk in circulation' })
    // 3 · il portafoglio
    await p.tasto('ArrowRight'); await p.dormi(1500)
    await p.foto(3, { it: 'Il portafoglio: i $pzk della sessione sui led', en: 'The wallet: the session’s $pzk on the LEDs' })
  },
}

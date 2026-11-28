// La calcolatrice in stile Discord (games/calcolatrice/): conti veri battuti sui suoi tasti, la scientifica coi seni
// in gon (i centesimali dei topografi), gli angoli che cambiano il risultato mentre scrivi, la cronologia.
export default {
  vista: { w: 1120 },
  note: 'Catture vere della calcolatrice (games/calcolatrice/) in funzione il 28.11.2026, da ospite: i conti sono battuti davvero sui suoi tasti e dalla tastiera, i risultati sono i suoi.',
  async scena(p) {
    await p.apri('qui:calcolatrice')
    await p.finche(`document.querySelector('dialog.ca[open] [data-k="7"]')`)
    const k = (t, o = {}) => p.clic(`dialog.ca[open] [data-k="${t}"]`, { ms: 70, tieni: 50, dopo: 120, ...o })
    const scheda = (s, dopo = 550) => p.clic(`dialog.ca[open] [data-scheda="${s}"]`, { ms: 90, dopo })
    const modo = (m, dopo = 520) => p.clic(`dialog.ca[open] [data-m="${m}"]`, { ms: 80, dopo })

    // il primo fotogramma: la scientifica (il riquadro largo, le funzioni a sinistra) con un conto appena fatto
    await scheda('sci', 400)
    await p.scrivi('128*45', 60)
    await p.tasto('Enter')
    await p.muovi(930, 600, 200)
    await p.film(async () => {
      await p.dormi(300)
      for (const t of ['×', 'sin(', '5', '0']) await k(t) // un'operazione dopo l'uguale riparte da ANS
      await p.dormi(350)
      await modo('deg') // lo stesso seno in gradi e in radianti: il risultato sotto cambia
      await modo('rad')
      await modo('gon', 380)
      await k('#=', { dopo: 850 })
      await scheda('storia', 850)
      await p.clic('dialog.ca[open] [data-st="0"]', { ms: 90, dopo: 1100 }) // un clic rimette il conto
    })

    // 1 — la base: una somma con le parentesi, dopo l'uguale
    await scheda('base', 300)
    await p.tasto('Delete')
    await p.scrivi('(1250+380)*3', 50)
    await p.tasto('Enter')
    await p.muovi(900, 500, 150)
    await p.dormi(500)
    await p.foto(1, { it: 'La base: il conto sopra, il risultato in grande', en: 'Basic mode: the sum above, the result in large type' })

    // 2 — la scientifica: il teorema dei seni in gon, col risultato che si vede mentre scrivi
    await scheda('sci', 500)
    await p.scrivi('125,4*sin(66,6)/sin(48,2', 50)
    await p.muovi(900, 500, 150)
    await p.dormi(400)
    await p.foto(2, { it: 'La scientifica: seni in gon, e sotto il risultato mentre scrivi', en: 'Scientific mode: sines in gon, with the result showing as you type' })

    // 3 — la cronologia: qualche altro conto, poi la lista
    await p.tasto('Enter')
    for (const t of ['√(', '3', '^2', '+', '4', '^2', '#=']) await k(t, { ms: 40, dopo: 60 })
    for (const t of ['2', '^', '1', '0', '#=']) await k(t, { ms: 40, dopo: 60 })
    await scheda('storia', 500)
    await p.muovi(900, 500, 150)
    await p.dormi(300)
    await p.foto(3, { it: 'La cronologia: gli ultimi risultati, un clic rimette il conto', en: 'History: the latest results, one click brings a sum back' })
  },
}

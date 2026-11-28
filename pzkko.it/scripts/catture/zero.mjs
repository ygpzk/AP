// PZK Zero: il cercapersone 3D (telefono/zero/zero.js) con pzk os sotto il vetro (telefono/zero/os/os.js). Da ospite,
// come vuole il contratto: senza conto pzk os resta chiuso sulla porta dell'accesso (LIBERE in os.js), quindi non si
// possono mostrare la home coi saldi e il menu delle app — quelle vogliono un conto, e non se ne crea uno. Quello che un
// ospite vede davvero è la guida del primo accesso, il riquadro dell'account e le app libere: qui la calcolatrice, aperta
// con os.apri(..., { libera: true }) come fanno le app singole (telefono/schermo.js).
// Il filmato è un montaggio a tagli netti di due riprese vere: la guida (pagine ← →, OK, INDIETRO) e la calcolatrice
// battuta sulla tastiera vera, col risultato in grande. I tasti 3D si abbassano davvero; niente stati finti.
export default {
  vista: { w: 1120 },
  note: 'Catture vere del PZK Zero (telefono/zero/zero.js + pzk os) in funzione il 28.11.2026, da ospite. Senza conto il cercapersone resta chiuso sulla porta dell’accesso (il menu e la home coi saldi non si aprono da ospite): il filmato mostra la guida al primo accesso, il riquadro dell’accesso e la calcolatrice, aperta con os.apri libera come le app singole. Nessun conto e nessun dato inventato.',
  async scena(p) {
    const aperto = `document.querySelector('dialog.tel[open] .z-tela')`
    // un punto dell'lcd 256 × 128 proiettato sul vetro del 3D (zero.js lo sa: rig.puntoLcd)
    const lcd = async (x, y) => {
      const q = await p.js(`window.pzkkoZero?.puntoLcd(${x}, ${y})`)
      if (!q) throw new Error('l’lcd del cercapersone non è ancora proiettato')
      return [q.x, q.y]
    }

    await p.apri('qui:zero')
    await p.finche(aperto)
    await p.js(`import('/telefono/zero/os/os.js').then((o) => { window.__zos = o; return true })`)
    // il modello arriva, poi la guida del primo accesso (pzkko-zero-guida non c'è: profilo nuovo)
    await p.finche(`window.__zos?.corrente()?.nome === 'guida'`, { timeout: 30000 })
    await p.dormi(900)
    await p.muovi(...(await lcd(150, 64)), 300)

    // 1 · la prima pagina della guida: la croce, OK, INDIETRO disegnati come sul cercapersone
    await p.foto(1, { it: 'La guida al primo accesso: la croce, OK e INDIETRO, anche dalla tastiera', en: 'The first-run guide: the cross, OK and BACK, from the keyboard too' })

    // alla seconda pagina (quella scelta / non scelta): da qui parte il filmato
    await p.tasto('Enter'); await p.dormi(800)

    await p.film(async () => {
      await p.dormi(600)
      await p.tasto('Enter'); await p.dormi(850)                        // terza pagina: si comincia
      await p.tasto('Enter')                                            // chiude la guida: si apre l'account
      await p.finche(`window.__zos?.corrente()?.nome === 'account'`, { timeout: 8000 })
      await p.dormi(900)
      await p.tasto('Escape'); await p.dormi(600)                       // INDIETRO: la home chiusa, da ospite
    })

    // 2 · il riquadro dell'accesso (la home chiusa, OK lo riapre)
    await p.tasto('Enter')
    await p.finche(`window.__zos?.corrente()?.nome === 'account'`, { timeout: 8000 })
    await p.dormi(700)
    await p.muovi(...(await lcd(150, 64)), 250)
    await p.foto(2, { it: 'Da ospite il cercapersone chiede il conto: si entra con un codice via email', en: 'As a guest the pager asks for an account: you get in with a code by email' })

    // ── 3 · la calcolatrice (un'app libera, aperta come le app singole) ──
    await p.tasto('Escape'); await p.dormi(400)
    await p.js(`import('/telefono/zero/os/os.js').then((o) => o.apri('calcolatrice', { libera: true })).then(() => true)`)
    await p.finche(`window.__zos?.corrente()?.nome === 'calcolatrice'`, { timeout: 10000 })
    await p.dormi(700)
    await p.muovi(...(await lcd(128, 64)), 300)

    await p.film(async () => {
      await p.dormi(300)
      await p.scrivi('1250*1250', 85)                                   // la tastiera vera: espressione e risultato mentre scrivi
      await p.dormi(500)
      await p.tasto('Enter')                                            // = : il risultato, un attimo in verde
      await p.dormi(800)
      await p.tasto('Escape')                                           // torna al calcolo: il risultato in grande e gli ultimi
      await p.dormi(900)
      await p.muovi(...(await lcd(150, 60)), 700)                       // (il cercapersone s'inclina appena col mouse)
    })

    await p.foto(3, { it: 'La calcolatrice: 1250 × 1250 = 1.562.500, con la cronologia', en: 'The calculator: 1250 × 1250 = 1,562,500, with the history' })
  },
}

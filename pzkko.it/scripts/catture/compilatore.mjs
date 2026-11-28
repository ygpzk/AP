// Codice C (telefono/schermo.js + zero/os/compilatore.js, l'app piatta): l'editor colorato, il menu di OK, gli esempi e
// l'esecuzione vera. Il codice esce dal sito: GCC 14.2 su Compiler Explorer, se non risponde Wandbox (app/compilatore.js).
// La scena non inventa niente: carica l'esempio «fattoriale» (input 10), lo esegue davvero e aspetta la risposta del
// compilatore; se la rete non risponde l'app scrive il suo errore vero e il filmato riprende quello.
// Le foto sono tre stati diversi: l'editor (l'esempio «ciao» del primo avvio), il menu e l'output.
const PUNTO = `(() => { const b = document.querySelector('dialog.sch[open] .sch__lcd').getBoundingClientRect(); return [b.left, b.top, b.width, b.height] })()`
export default {
  vista: { w: 1120 },
  note: 'Catture vere di Codice C (pzk os, app singola) in funzione il 28.11.2026, da ospite: l’esempio «fattoriale» è compilato ed eseguito davvero da GCC 14.2 su Compiler Explorer (o Wandbox) e l’output è il suo; se la rete non risponde l’app mostra il suo errore vero e la scena riprende quello. Nessun dato personale nel codice.',
  async scena(p) {
    const aperta = `document.querySelector('dialog.sch[open] .sch__lcd')`
    const lcd = async (x, y) => { const r = await p.js(PUNTO); return [r[0] + (x / 256) * r[2], r[1] + (y / 128) * r[3]] }

    await p.apri('qui:app:compilatore')
    await p.finche(aperta)
    await p.js(`import('/telefono/zero/os/os.js').then((o) => { window.__zos = o; return true })`)
    await p.js(`import('/telefono/app/compilatore.js').then((m) => { window.__comp = m; return true })`)
    await p.finche(`window.__zos?.corrente()?.nome === 'compilatore'`, { timeout: 20000 })
    await p.dormi(800)

    // 1 · l'editor col primo esempio: il codice C colorato e i numeri di riga
    await p.foto(1, { it: 'L’editor: il codice C colorato, coi numeri di riga', en: 'The editor: syntax-coloured C code with line numbers' })

    // il compilatore esterno si guarda da fuori (solo per sapere quando ha finito: alla pagina non cambia niente)
    await p.js(`(() => {
      if (window.__reteComp) return true
      const orig = window.fetch.bind(window)
      const st = window.__reteComp = { fatte: 0, dentro: 0, ultima: 0, risposta: false }
      window.fetch = async (...a) => {
        if (!/godbolt\\.org|wandbox\\.org/.test(String(a[0] ?? ''))) return orig(...a)
        st.dentro++
        try { const r = await orig(...a); if (r.ok) st.risposta = true; return r }
        finally { st.dentro--; st.fatte++; st.ultima = Date.now() }
      }
      return true
    })()`)

    // ── carica l'esempio «fattoriale» (il primo fotogramma del filmato sarà diverso dalla foto 1) ──
    await p.clic('dialog.sch[open] .sch__ok', { ms: 350, dopo: 500 })
    await p.finche(`window.__zos?.corrente()?.nome === 'compilatore-lista'`, { timeout: 5000 })
    for (let i = 0; i < 6; i++) { await p.tasto('ArrowDown', { dopo: 150 }) }   // esegui, scrivi qui, a capo, cancella, input, ultimo output, esempi
    await p.tasto('Enter'); await p.dormi(600)                                 // gli esempi
    for (let i = 0; i < 2; i++) { await p.tasto('ArrowDown', { dopo: 150 }) }   // ciao, somma, fattoriale
    await p.tasto('Enter'); await p.dormi(500)                                 // «sostituisco…?» (il sì è già scelto)
    await p.tasto('Enter'); await p.dormi(600)
    await p.finche(`window.__comp?.S?.codice?.includes('fatt')`, { timeout: 8000 })
    await p.finche(`window.__zos?.corrente()?.nome === 'compilatore'`, { timeout: 8000 })
    await p.dormi(3200)                                                        // via la striscia «caricato: …»

    // ── il filmato, primo pezzo: l'editor, il cursore, il menu e l'esecuzione ──
    await p.muovi(...(await lcd(128, 70)), 250)
    await p.film(async () => {
      await p.dormi(500)
      for (let i = 0; i < 3; i++) { await p.tasto('ArrowDown'); await p.dormi(220) }
      for (let i = 0; i < 2; i++) { await p.tasto('ArrowRight'); await p.dormi(180) }
      await p.clic('dialog.sch[open] .sch__ok', { ms: 400, dopo: 600 })        // OK: il menu
      await p.dormi(900)
      await p.clic('dialog.sch[open] .sch__ok', { ms: 200, dopo: 300 })        // «esegui»
      await p.dormi(1200)                                                      // la rotellina, i punti che corrono
    })

    // il compilatore vero può metterci: si aspetta che l'ultima richiesta sia chiusa da almeno un secondo
    await p.finche(`window.__reteComp.fatte > 0 && window.__reteComp.dentro === 0 && Date.now() - window.__reteComp.ultima > 1200`, { timeout: 85000, passo: 400 })
    const rete = await p.js(`({ ...window.__reteComp })`)
    await p.dormi(500)

    // ── secondo pezzo: l'output vero (col risultato, o con l'errore di rete) ──
    await p.muovi(...(await lcd(170, 62)), 300)
    await p.film(async () => {
      await p.dormi(500)
      const giu = rete.risposta ? 4 : 2
      for (let i = 0; i < giu; i++) { await p.tasto('ArrowDown'); await p.dormi(480) }
      await p.muovi(...(await lcd(120, 55)), 800)
    })
    // 3 · l'output (il risultato, o l'errore vero se i compilatori non rispondono)
    await p.foto(3, { it: 'L’output vero del compilatore: il risultato o l’errore', en: 'The compiler’s real output: the result or the error' })

    // 2 · il menu, con «l'ultimo output» che dice com'è andata
    await p.tasto('Escape'); await p.dormi(400)
    await p.clic('dialog.sch[open] .sch__ok', { ms: 300, dopo: 700 })
    await p.muovi(...(await lcd(120, 72)), 250)
    await p.foto(2, { it: 'Il menu di codice C: esegui, l’input, gli esempi, l’ultimo output', en: 'The C menu: run, input, examples, the last output' })
  },
}

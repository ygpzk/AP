// La Cucina del Mincio (telefono/schermo.js + zero/os/cucina.js, l'app piatta): le ricette del Mincio coi sei minigiochi
// a 8 bit e la nonna che commenta. Qui si gioca davvero il taglia: OK quando il coltello è sulle righe tratteggiate (le
// righe e il voto li dà la banca, cucina.apri/passo: si leggono dalla risposta per premere al momento giusto).
// ATTENZIONE (28.11): da ospite la finestra si chiude appena la banca paga il passo (os.osserva riporta alla home perché
// la vista della ricetta non è marcata «libera»). Quindi si riprende il primo passo e due tagli, senza chiuderlo: niente
// piatti o voti inventati. Se un giorno la vista viene marcata libera, il commento in testa spiega come proseguire.
const PUNTO = `(() => { const b = document.querySelector('dialog.sch[open] .sch__lcd').getBoundingClientRect(); return [b.left, b.top, b.width, b.height] })()`
const PER = 1000 / 0.66 // il coltello: da 0 a 1 in 1,515 s, poi torna (app/cucina.js, coltello)
export default {
  vista: { w: 1120 },
  note: 'Catture vere della Cucina del Mincio (pzk os, app singola) in funzione il 28.11.2026, da ospite: la ricetta, i numeri dei passi e il voto sono quelli della banca (cucina.apri e cucina.passo); il taglia è giocato davvero coi tasti e i clic sullo schermo. Da ospite la banca chiude la finestra appena paga il passo, quindi si vedono la presentazione e due tagli del primo minigioco, non il piatto finito. I $pzk sono quelli finti della sessione.',
  async scena(p) {
    const aperta = `document.querySelector('dialog.sch[open] .sch__lcd')`
    const lcd = async (x, y) => { const r = await p.js(PUNTO); return [r[0] + (x / 256) * r[2], r[1] + (y / 128) * r[3]] }
    const tocca = async (x, y, o) => p.clic(await lcd(x, y), o)
    /** Il primo istante (ms della pagina) ≥ dopo in cui il coltello è su x. */
    const prossimo = (t0, x, dopo) => {
      const periodo = 2 * PER
      let meglio = Infinity
      const k0 = Math.max(0, Math.floor((dopo - t0) / periodo) - 1)
      for (let k = k0; k <= k0 + 3; k++) for (const giu of [false, true]) {
        const t = t0 + (2 * k + (giu ? 2 - x : x)) * PER
        if (t >= dopo + 100 && t < meglio) meglio = t
      }
      return meglio
    }
    const attendi = async (t) => { const ora = await p.js('Date.now()'); await p.dormi(Math.max(0, t - ora - 12)) }

    await p.apri('qui:app:cucina')
    await p.finche(aperta)
    await p.js(`import('/telefono/zero/os/os.js').then((o) => { window.__zos = o; return true })`)
    await p.finche(`window.__zos?.corrente()?.nome === 'cucina'`, { timeout: 20000 })
    await p.dormi(900)

    // 1 · la scelta della ricetta, con la nonna
    await p.foto(1, { it: 'Le ricette del Mincio: tortelli, risotto, sbrisolona e luccio', en: 'The Mincio recipes: tortelli, risotto, sbrisolona and pike' })

    // la banca: si guardano le risposte (i numeri dei passi e la fine) senza cambiarle
    await p.js(`(() => {
      if (window.__bankCucina) return true
      const orig = window.fetch.bind(window)
      const st = window.__bankCucina = { apri: null, passi: [] }
      window.fetch = async (...a) => {
        const r = await orig(...a)
        try {
          const b = String(a[1]?.body ?? '')
          if (b.includes('"cucina.apri"')) { const j = await r.clone().json(); if (j?.esito?.par) st.apri = j.esito.par }
          else if (b.includes('"cucina.passo"')) st.passi.push(await r.clone().json())
        } catch {}
        return r
      }
      return true
    })()`)

    await p.tasto('Enter') // apre i tortelli di zucca (la prima ricetta)
    await p.finche(`window.__zos?.corrente()?.nome === 'cucina-ricetta'`, { timeout: 25000 })
    await p.dormi(900) // la nonna e l'intro disegnate
    const par = await p.js('window.__bankCucina?.apri')
    if (!par?.[0]?.righe) throw new Error('la banca non ha dato le righe del taglia')

    // ── il filmato: la presentazione del passo e il taglia giocato davvero (due tagli, senza chiudere il passo) ──
    await p.muovi(...(await lcd(128, 70)), 250)
    await p.film(async () => {
      await p.dormi(300)
      // 2 · la presentazione del passo, con la nonna e le istruzioni
      await p.foto(2, { it: 'La presentazione del passo: la nonna spiega il taglia e la riga da prendere', en: 'The step intro: grandma explains the cutting and the dashed line' })
      await p.dormi(1100)
      await p.tasto('Enter', { tieni: 15, dopo: 5 }) // «OK via!»: parte il taglia
      const t0 = (await p.js('Date.now()')) - 28
      await p.dormi(1000) // il coltello va avanti e indietro sul tagliere
      let dopo = (await p.js('Date.now()')) - 20
      const restano = [...par[0].righe]
      for (let n = 0; n < 2; n++) { // due tagli: il passo resta aperto, così la banca non chiude la finestra
        await p.dormi(1800) // il coltello continua a girare: il taglio arriva dopo, non subito
        dopo = (await p.js('Date.now()')) - 20
        let meglio = null
        for (const x of restano) { const t = prossimo(t0, x, dopo + 120); if (!meglio || t < meglio.t) meglio = { x, t } }
        let t = meglio.t
        if (t > t0 + 8000) t = Math.max(dopo + 100, t0 + 8000) // (il tempo del taglia è 12 s: non si aspetta oltre)
        await attendi(t)
        await p.tasto('Enter', { dopo: 120 }) // OK sulla riga tratteggiata
        restano.splice(restano.indexOf(meglio.x), 1)
        dopo = t + 120
      }
      await p.dormi(500) // le due righe tagliate, l'ultima ancora da prendere
      // 3 · il taglia a metà: due righe tagliate, resta l'ultima
      await p.foto(3, { it: 'Il taglia a metà: due righe tagliate, resta l’ultima da prendere', en: 'Halfway through the cut: two lines done, the last one left' })
      await p.dormi(150)
    })
  },
}

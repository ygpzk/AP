// Il synth (games/synth/): suonato davvero dalla tastiera del computer (a w s e d f t g y h u j k), coi cursori del
// filtro tirati col mouse e il cambio d'onda. L'audio è muto ma gli oscillatori girano: l'oscilloscopio mostra l'onda
// vera.
export default {
  vista: { w: 1280 },
  note: 'Catture vere del synth (games/synth/) in funzione il 28.11.2026, da ospite: note suonate dalla tastiera del computer, filtro, ottava e onde cambiati col mouse. L’audio del pc è muto, l’oscilloscopio mostra l’onda vera.',
  async scena(p) {
    await p.apri('qui:synth')
    await p.finche(`document.querySelector('dialog[open][data-app="synth"] [data-midi="60"]')`)
    const D = 'dialog[open][data-app="synth"]'
    // un tasto tenuto giù / lasciato (eventi veri di tastiera, senza ripetizione)
    const ev = (k) => ({ key: k, code: `Key${k.toUpperCase()}`, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0) })
    const giu = (...ks) => Promise.all(ks.map((k) => p.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...ev(k) })))
    const su = (...ks) => Promise.all(ks.map((k) => p.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...ev(k) })))
    // dove sta il pomello di un cursore per un certo valore (0…1 della corsa)
    const pomello = async (id, fr) => {
      const r = await p.js(`(() => { const e = document.querySelector('${D} [data-s="${id}"]'); e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left, b.top + b.height / 2, b.width, (e.value - e.min) / (e.max - e.min)] })()`)
      const x = (f) => r[0] + 8 + (r[2] - 16) * f
      return { ora: [x(r[3]), r[1]], a: [x(fr), r[1]] }
    }
    // tira un cursore col mouse fino a un punto della corsa; se il trascinamento non ha preso, lo rifà
    const cursore = async (id, fr, ms = 300) => {
      for (let giro = 0; giro < 4; giro++) {
        const c = await pomello(id, fr)
        if (Math.abs(c.ora[0] - c.a[0]) < 4) return
        await p.trascina([c.ora, c.a], ms)
        await p.dormi(80)
      }
    }

    // prima del filmato: un accordo già tenuto, così il primo fotogramma ha l'onda sullo schermo
    await p.clic(`${D} [data-onda="sawtooth"]`, { dopo: 150 })
    await p.muovi(905, 330, 200)
    await giu('a', 'd', 'g')
    await p.dormi(450)

    await p.film(async () => {
      await p.dormi(450)
      // una frase suonata sui tasti, legata: la nota nuova parte prima che la vecchia si spenga
      const frase = ['a', 'd', 'g', 'k', 'j', 'g', 'h', 'f', 'd', 's']
      await giu(frase[0]); await su('d', 'g'); await p.dormi(150)
      for (let i = 1; i < frase.length; i++) { await giu(frase[i]); await p.dormi(25); await su(frase[i - 1]); await p.dormi(150) }
      await su(frase.at(-1))
      // il filtro si chiude e si riapre con l'accordo tenuto: l'onda si arrotonda e poi torna a graffiare
      await giu('a', 'd', 'g', 'k')
      const t = await pomello('taglio', 0.02)
      const t2 = await pomello('taglio', 0.55)
      await p.trascina([t.ora, t.a, t2.a], 380)
      await p.clic(`${D} [data-onda="square"]`, { ms: 200, dopo: 700 })
      await p.clic(`${D} [data-onda="triangle"]`, { ms: 120, dopo: 700 })
      await p.clic(`${D} [data-onda="sine"]`, { ms: 120, dopo: 800 })
    })
    await su('a', 'd', 'g', 'k')

    // 1 — l'onda quadra di una nota sola
    await cursore('ottava', 0.25)
    await cursore('taglio', 0.75)
    await cursore('detune', 0)
    await p.clic(`${D} [data-onda="square"]`, { dopo: 200 })
    await giu('a')
    await p.dormi(400)
    await p.foto(1, { it: 'Una nota sola con l’onda quadra: l’oscilloscopio la disegna', en: 'A single note on the square wave, drawn by the oscilloscope' })
    await su('a')

    // 2 — un accordo di sinusoidi, un'ottava più su
    await cursore('ottava', 0.75)
    await cursore('detune', 0.25)
    await p.clic(`${D} [data-onda="sine"]`, { dopo: 200 })
    await giu('a', 'd', 'g', 'j')
    await p.dormi(600)
    await p.foto(2, { it: 'Un accordo di quattro note con l’onda sinusoidale', en: 'A four-note chord on the sine wave' })
    await su('a', 'd', 'g', 'j')

    // 3 — l'onda triangolare, due ottave più giù e col sostegno al massimo: poche creste, grandi
    await cursore('ottava', 0)
    await cursore('sostegno', 1)
    await p.clic(`${D} [data-onda="triangle"]`, { dopo: 200 })
    await giu('a', 'd', 'g', 'k')
    await p.dormi(260)
    await p.foto(3, { it: 'L’onda triangolare due ottave più giù, con un accordo tenuto', en: 'The triangle wave two octaves down, holding a chord' })
    await su('a', 'd', 'g', 'k')
  },
}

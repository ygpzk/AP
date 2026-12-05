// Il theremin (games/theremin/): si suona tenendo premuto il puntatore sul campo e muovendolo (a destra = più acuto,
// in alto = più forte). Il puntatore fa dei giri veri sul campo; il filmato ha due pezzi, con due scale. L'ultima foto
// è coi sensori di movimento del telefono, che qui li dà lo strumento (p.orientamento). L'audio è muto.
export default {
  vista: { w: 1280 },
  freccia: false, // il campo ha già il suo punto luminoso: la freccia del mouse sopra non serve
  note: 'Catture vere del theremin (games/theremin/) in funzione il 5.12.2026, da ospite: il puntatore tenuto premuto e mosso sul campo, scala e timbro cambiati coi loro tasti; nella terza foto suonano i sensori di movimento, con l’inclinazione del telefono simulata dal browser. L’audio del pc è muto.',
  async scena(p) {
    await p.apri('qui:theremin')
    const D = 'dialog[open][data-app="theremin"]'
    await p.finche(`document.querySelector('${D} [data-scena] canvas')`)
    await p.dormi(400)
    const R = await p.js(`(() => { const b = document.querySelector('${D} [data-scena]').getBoundingClientRect(); return [b.left, b.top, b.width, b.height] })()`)
    // u = quanto a destra (la nota), v = quanto in alto (il volume): 0…1 del campo
    const px = (u, v) => [R[0] + R[2] * u, R[1] + R[3] * (1 - v)]
    // tiene il puntatore in movimento lungo una curva (eventi veri del mouse, col tasto giù), finché non lo si ferma
    const guida = (curva) => {
      let vivo = true, ultimo = px(...curva(0))
      const t0 = Date.now()
      const giro = (async () => {
        while (vivo) {
          ultimo = px(...curva((Date.now() - t0) / 1000))
          await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: ultimo[0], y: ultimo[1], buttons: 1, button: 'left' })
          await p.dormi(8)
        }
      })()
      return { async ferma() { vivo = false; await giro; await p.muovi(ultimo[0], ultimo[1], 1) } }
    }
    const premi = async (curva) => { await p.muovi(...px(...curva(0)), 250); await p.giu(); return guida(curva) }
    // un otto largo su tutto il campo, e una spirale che si stringe al centro e si riapre
    const otto = (t) => [0.5 - 0.41 * Math.cos(t * 2.9), 0.52 + 0.34 * Math.sin(t * 5.8 + 0.5)]
    const spirale = (t) => { const r = 0.07 + 0.34 * Math.abs(Math.cos(t * 1.1)); return [0.5 + r * Math.cos(t * 6), 0.5 + 0.9 * r * Math.sin(t * 6)] }

    // un clic su un tasto toglie dal campo la cornice gialla del fuoco da tastiera
    await p.clic(`${D} [data-scala="pentatonica"]`, { dopo: 150 })

    // il filmato, primo pezzo: la pentatonica, col puntatore già in volo quando parte
    let g = await premi(otto)
    await p.dormi(600)
    await p.film(async () => { await p.dormi(4300) })
    await g.ferma(); await p.su()
    // secondo pezzo: la scala cromatica (le righe delle note si infittiscono) e una spirale
    await p.clic(`${D} [data-scala="cromatica"]`, { dopo: 120 })
    g = await premi(spirale)
    await p.dormi(500)
    await p.film(async () => { await p.dormi(4000) })
    await g.ferma(); await p.su()

    // 1 — la pentatonica: una nota acuta a tutto volume
    await p.clic(`${D} [data-scala="pentatonica"]`, { dopo: 200 })
    g = await premi((t) => [0.74 + 0.13 * Math.sin(t * 2.2), 0.83 + 0.09 * Math.cos(t * 2.2)])
    await p.dormi(2300)
    await g.ferma() // il tasto resta giù: la foto prende il punto con la sua scia ancora accesa
    await p.foto(1, { it: 'Una nota acuta e forte, con la scia sul campo', en: 'A high, loud note, with its trail on the field' })
    await p.su()

    // 2 — la scala cromatica col dente di sega: una nota grave, piano
    await p.clic(`${D} [data-scala="cromatica"]`, { dopo: 150 })
    await p.clic(`${D} [data-onda="sawtooth"]`, { dopo: 150 })
    g = await premi((t) => [0.24 + 0.12 * Math.cos(t * 2.4), 0.24 + 0.1 * Math.sin(t * 2.4)])
    await p.dormi(2300)
    await g.ferma()
    await p.foto(2, { it: 'La scala cromatica col dente di sega: una nota grave, suonata piano', en: 'The chromatic scale on the sawtooth: a low note, played softly' })
    await p.su()

    // 3 — i sensori di movimento: il telefono inclinato sceglie la nota e il volume (scala blues). Il tasto dei sensori
    // c'è solo dove si tocca (pointer:coarse): qui il browser fa da telefono, col tocco emulato
    await p.clic(`${D} [data-scala="blues"]`, { dopo: 150 })
    await p.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    await p.finche(`getComputedStyle(document.querySelector('${D} .th-sensori')).display !== 'none'`)
    await p.clic(`${D} [data-sensori]`, { dopo: 300 })
    await p.finche(`/accesi/.test(document.querySelector('${D} [data-sensori-stato]').textContent)`)
    for (let i = 0; i <= 40; i++) { await p.orientamento(0, 30 + i * 0.6, -28 + i * 1.1); await p.dormi(25) }
    await p.foto(3, { it: 'Coi sensori di movimento: inclinando il telefono si sceglie la nota', en: 'With the motion sensors: tilting the phone picks the note' })
  },
}

// Dettatura (games/dettatura/, il banco del laboratorio): il foglio a righe che si riempie. Nel browser senza finestra il
// riconoscimento vocale non dà testo: la scena spegne l’API (come in un browser senza Web Speech), così resta il
// fallback vero dell’app, il foglio a mano. Il testo è battuto con tasti veri; la rilettura usa la voce del sistema
// (l’audio del pc è muto, ma lo stato e il tasto sono quelli dell’app).
export default {
  vista: { w: 1280 }, // a 1280 il registratore e il quaderno stanno affiancati, senza scorrere
  freccia: false,   // si scrive e si preme: la freccia ferma sopra il foglio sporcherebbe la ripresa
  url: '/?tema=dark',
  attesa: 1200,
  prima: `try {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true })
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true })
    localStorage.setItem('pzkko-novita', '999')
  } catch {}`,
  note: 'Catture vere di Dettatura (games/dettatura/) in funzione il 5.12.2026, da ospite: il riconoscimento vocale è spento per la ripresa (nel browser senza finestra non dà testo), quindi si vede il fallback vero dell’app, il foglio a mano, col testo battuto con tasti veri. La rilettura usa la voce del sistema; l’audio del pc è muto.',
  async scena(p) {
    const D = 'dialog[open][data-app="dettatura"] '
    const apri = async () => {
      await p.apri('qui:dettatura')
      await p.finche(`document.querySelector('dialog[open][data-app="dettatura"] [data-manuale]')`)
      await p.dormi(800)
    }
    await apri()

    // il primo fotogramma ha già il foglio con una frase: il filmato continua a scrivere, non parte dal vuoto
    await p.clic(D + '[data-manuale]', { ms: 300, dopo: 150 })
    await p.scrivi('La dettatura trasforma la voce in testo. Il foglio resta sul computer.', 18)
    await p.dormi(400)

    await p.film(async () => {
      await p.dormi(250)
      await p.scrivi(' Se il browser non ascolta, si scrive a mano, una parola dopo l\'altra.', 40)
      await p.dormi(200)
      await p.clic(D + '[data-leggi]', { ms: 300, dopo: 800 })   // il tasto diventa «ferma la voce», lo stato «lettura…»
    })

    // 1, il testo scritto: il foglio pieno, la riga dopo riga. Prima la voce si ferma col suo tasto (torna «leggi»)
    await p.clic(D + '[data-leggi]', { ms: 300, dopo: 300 })
    await p.dormi(300)
    await p.muovi(p.w - 40, 90, 200)
    await p.foto(1, { it: 'Il testo scritto a mano nel foglio della dettatura', en: 'Text typed by hand on the dictation sheet' })

    // 2, il fallback: si chiude e si riapre l’app, il foglio torna vuoto col suo messaggio vero
    await p.clic(D + '[data-chiudi]', { ms: 250, dopo: 400 })
    await p.finche(`!document.querySelector('dialog[data-app="dettatura"]')`)
    await apri()
    // la velocità della voce, mossa davvero col tasto: la foto delle impostazioni non è uguale a quella del testo
    await p.clic(D + '[data-velocita]', { ms: 250, dopo: 150 })
    await p.tasto('ArrowRight', { tieni: 20, dopo: 80 })
    await p.clic(D + '[data-manuale]', { ms: 250, dopo: 300 })
    await p.foto(2, { it: 'Senza riconoscimento vocale resta il foglio a mano: il fallback dell’app', en: 'With no speech recognition the hand-written sheet remains: the app’s fallback' })

    // 3, la voce del sistema e la lettura: un’altra frase, poi «leggi»
    await p.scrivi('Le parole restano nel foglio.', 22)
    await p.dormi(250)
    await p.clic(D + '[data-leggi]', { ms: 300, dopo: 250 })
    await p.foto(3, { it: 'La voce del sistema, la velocità e il tasto per leggere ad alta voce', en: 'The system voice, the speed and the button to read aloud' })
  },
}

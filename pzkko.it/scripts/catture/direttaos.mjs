// Diretta OS: la regia vera, un «torno subito» a tutto schermo e la tv di Giugnoh's Cast.
// Non gira dentro il sito: prima va accesa una copia di prova SENZA webcam accanto a quella vera, con lo stato copiato e
// una cartella vuota al posto delle foto della stanza (nell'anteprima della regia resta il fondo neutro):
//   cd ../DirettaOS && mkdir rif-catture && cp stato.json stato-catture.json
//   DIRETTA_PORTA=2356 DIRETTA_STATO=stato-catture.json DIRETTA_RIF=rif-catture node server.mjs --senza-camo --senza-sensori --senza-tv --senza-vista --senza-occhio
// Mai la regia vera sulla 2350 (aprirla accende l'occhio sulla webcam). Alla fine la copia si spegne con le buone:
//   curl -X POST -H "Content-Type: application/json" -d '{"tipo":"spegniti"}' http://127.0.0.1:2356/api/azione
// e si tolgono stato-catture.json e rif-catture.
const D = process.env.DIRETTA_PROVA || 'http://127.0.0.1:2356'
export default {
  url: false, server: false,
  note: 'Catture vere di Diretta OS in funzione il 28.11.2026, su una copia di prova senza webcam: nella regia l’anteprima è su fondo neutro. Il filmato sono tre riprese vere attaccate: la regia, un «torno subito» e la tv del podcast.',
  async scena(p) {
    const azione = (a) => p.js(`fetch('/api/azione', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(a))} }).then((r) => r.json())`)
    const vista = (w, scala) => p.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: w * 9 / 16, deviceScaleFactor: scala, mobile: false })
    await p.cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 14, g: 14, b: 18, a: 255 } })

    // ── la regia: i pezzi accesi, uno scelto e spostato a mano sul monitor ──
    await vista(1440, 4 / 3)
    await p.vai(D + '/', 3000)
    for (const n of ['legna', 'telefono', 'argomento', 'fine']) await azione({ tipo: 'pezzo', nome: n, su: false })
    await azione({ tipo: 'tutti', su: true })
    await azione({ tipo: 'podcast', specchio: false })
    await azione({ tipo: 'podcast', cosa: 'chiudi' })
    await azione({ tipo: 'podcast', puntata: 1 })
    await azione({ tipo: 'podcast', cosa: 'inizia' })
    await p.dormi(5000)
    // il pezzo dei follower sul monitor, e dove lo porto: dov'è lo dice la pagina dei pezzi che sta dentro il monitor
    // (così la scena non dipende da com'è impaginata la regia). Lo porto verso il centro del monitor: il pezzo sta
    // spesso in un angolo, e portato verso il bordo uscirebbe dal monitor
    const [A, B] = await p.js(`(() => { const a = document.getElementById('anteprima'), r = a.getBoundingClientRect(), k = a.clientWidth / 1920, b = a.querySelector('iframe').contentWindow.__pezzi().social.box, x = r.left + (b.left + b.width / 2) * k, y = r.top + (b.top + b.height / 2) * k; return [[Math.round(x), Math.round(y)], [Math.round(x + (x < r.left + r.width / 2 ? 72 : -72)), Math.round(y + (y < r.top + r.height / 2 ? 56 : -56))]] })()`)
    await p.film(async () => {
      await p.dormi(300)
      await p.clic('[data-scegli="meteo"]', { ms: 450, dopo: 700 })
      await p.muovi(A[0], A[1], 500); await p.giu(); await p.dormi(120)
      await p.muovi(B[0], B[1], 800); await p.dormi(150); await p.su()
      await p.dormi(600)
    })
    await p.trascina([B, A], 400) // (rimesso dov'era)
    await p.dormi(600)

    // ── quello che va in onda: tutti i pezzi, e poi un «torno subito» a tutto schermo ──
    await vista(1920, 1)
    await p.vai(D + '/o/tutto', 5000)
    await p.foto(1, { it: 'Quello che va in onda sopra la webcam: il nome, il meteo, i follower, le spie e la bandiera sul muro', en: 'What goes on air over the webcam: the name, the weather, the followers, the status lights and the flag on the wall' })
    await azione({ tipo: 'pezzo', nome: 'legna', su: true })
    await p.dormi(4500)
    await p.film(async () => { await p.dormi(2200) })
    await azione({ tipo: 'pezzo', nome: 'legna', su: false })
    await p.dormi(2500)
    await azione({ tipo: 'pezzo', nome: 'telefono', su: true })
    await p.dormi(6000)
    await p.foto(2, { it: '«Torno subito»: al telefono, in pixel art', en: '“Back in a minute”: on the phone, in pixel art' })
    await azione({ tipo: 'pezzo', nome: 'telefono', su: false })

    // ── la tv di Giugnoh's Cast: l'argomento estratto a caso ──
    await p.vai(D + '/tv', 3500)
    await p.film(async () => {
      await p.dormi(300)
      await azione({ tipo: 'podcast', cosa: 'argomento' })
      await p.dormi(3300)
    })
    await p.dormi(2500)
    await p.foto(3, { it: 'La tv di Giugnoh’s Cast, con l’argomento estratto a caso', en: 'The Giugnoh’s Cast TV, with the randomly drawn topic' })
  },
}

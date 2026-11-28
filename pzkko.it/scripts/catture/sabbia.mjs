// Sabbia (games/sabbia/): l'automa cellulare usato davvero. Si scelgono i materiali coi loro tasti e si disegna col
// puntatore: la sabbia cade e affonda, l'olio galleggia, il fuoco lo accende, la pioggia spegne, il vulcano erutta.
// Nota sui tempi: con la simulazione che gira i passi di p.muovi durano da una a tre volte i ms chiesti (dipende dal
// carico del pc), quindi qui la mano si muove a orologio: «vai» porta il mouse in un tempo vero.
export default {
  vista: { w: 1280 },
  note: 'Catture vere di Sabbia (games/sabbia/) in funzione il 28.11.2026, da ospite: materiali scelti coi loro tasti e disegnati col puntatore, la fisica è quella dell\'automa.',
  async scena(p) {
    await p.apri('qui:sabbia')
    await p.finche(`document.querySelector('dialog[open] [data-scena] canvas')`)
    await p.dormi(900)
    // dalla griglia del mondo (180 × 110) ai punti dello schermo, come fa l'app in posizione()
    const R = await p.js(`(() => { const r = document.querySelector('dialog[open] [data-scena]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()`)
    const s = Math.min(R[2] / 180, R[3] / 110), ox = (R[2] - 180 * s) / 2, oy = (R[3] - 110 * s) / 2
    const g = (x, y) => [R[0] + ox + (x + 0.5) * s, R[1] + oy + (y + 0.5) * s]
    // la mano a orologio: porta il mouse fin lì in ms veri, un passo per volta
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
    const premi = async (sel, ms = 260, dopo = 120) => { await vai(...await p.punto(sel), ms); await p.giu(); await p.dormi(60); await p.su(); await p.dormi(dopo) }
    // un tratto disegnato: va al primo punto, preme, passa dagli altri, lascia
    const riga = async (punti, ms = 260, arrivo = 220) => {
      await vai(...g(...punti[0]), arrivo); await p.giu()
      for (const pt of punti.slice(1)) await vai(...g(...pt), ms)
      await p.su()
    }
    const mat = (id, ms, dopo) => premi(`dialog[open] [data-mat="${id}"]`, ms, dopo)
    const fuori = () => vai(R[0] + R[2] + 60, R[1] + 200, 150) // via dalla scena: sparisce il cerchio del pennello
    const SABBIA = 1, ACQUA = 2, PIETRA = 3, FUOCO = 4, OLIO = 5

    // prima del filmato: due mensole di pietra e l'olio versato sulla pozza
    await mat(PIETRA)
    await riga([[34, 50], [70, 58]])
    await riga([[150, 44], [112, 54]])
    await mat(OLIO)
    await riga([[8, 66], [84, 68], [10, 72], [82, 76]], 350)
    await p.dormi(1800)
    await mat(SABBIA)
    await vai(...g(60, 30), 200)

    await p.film(async () => {
      const t0 = Date.now()
      await p.dormi(250)
      // la sabbia: una tenda che cade sulle mensole e nella pozza
      await riga([[14, 14], [166, 9], [40, 20]], 650, 250)
      // l'acqua, dall'alto a destra
      await p.tasto('2', { dopo: 30 })
      await riga([[166, 24], [118, 18], [160, 30]], 380, 300)
      // il fuoco sull'olio della pozza
      await mat(FUOCO, 480, 90)
      await riga([[8, 80], [78, 84], [10, 89]], 430, 380)
      await vai(...g(60, 60), 300)
      await p.dormi(300)
      // e la pioggia che lo spegne
      await premi('dialog[open] [data-pioggia]', 500, 150)
      await vai(...g(110, 34), 450)
      // il filmato dura sempre 9 secondi e qualcosa, qualunque sia il carico del pc
      await p.dormi(Math.max(700, 8500 - (Date.now() - t0)))
    })
    await fuori()
    await p.foto(1, { it: 'Dopo l\'incendio piove: l\'acqua scende sulle dune e riempie la pozza', en: 'After the fire it rains: water runs down the dunes and fills the pool' })

    // un mondo nuovo: una clessidra di pietra, la sabbia che passa dal collo, acqua e olio ai lati
    await p.dormi(3200)
    await premi('dialog[open] [data-pulisci]', 250, 300)
    await mat(PIETRA)
    await riga([[38, 8], [84, 58], [38, 108]], 420)
    await riga([[142, 8], [96, 58], [142, 108]], 420)
    await mat(ACQUA)
    for (let i = 0; i < 4; i++) await riga([[8, 60], [26, 64], [10, 70], [24, 76]], 150)
    await mat(OLIO)
    for (let i = 0; i < 2; i++) await riga([[8, 40], [24, 44], [10, 48]], 150)
    await mat(ACQUA)
    for (let i = 0; i < 4; i++) await riga([[172, 60], [154, 64], [170, 70], [156, 76]], 150)
    await mat(SABBIA)
    for (let i = 0; i < 2; i++) await riga([[56, 6], [124, 8], [60, 14], [120, 18], [70, 24], [110, 28]], 200)
    await fuori()
    await p.dormi(2600)
    await p.foto(2, { it: 'Una clessidra di pietra: la sabbia passa dal collo', en: 'A stone hourglass: the sand runs through the neck' })

    // un cono di pietra con la sabbia sui fianchi, e il vulcano che si sveglia
    await premi('dialog[open] [data-pulisci]', 250, 300)
    await mat(PIETRA)
    await riga([[40, 106], [80, 58]], 350)
    await riga([[140, 106], [100, 58]], 350)
    await mat(SABBIA)
    for (let i = 0; i < 3; i++) await riga([[10, 40], [56, 44], [12, 48]], 170)
    for (let i = 0; i < 3; i++) await riga([[170, 40], [124, 44], [168, 48]], 170)
    await p.dormi(1200)
    await premi('dialog[open] [data-vulcano]', 250, 200)
    await p.dormi(2200)
    await premi('dialog[open] [data-vulcano]', 100, 100)
    await fuori()
    await p.dormi(2000)
    await p.foto(3, { it: 'Il vulcano si è svegliato: il fuoco sale dal cratere e diventa fumo', en: 'The volcano is awake: fire rises from the crater and turns to smoke' })
  },
}

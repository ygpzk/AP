// La batteria (games/batteria/): la drum machine a sedici passi. Prima si disegna un giro a mano (la prima foto), poi il
// filmato: il giro «base» che già suona, dei passi accesi col mouse mentre gira, i giri pronti. L'audio è muto, il
// trasporto è quello vero.
export default {
  vista: { w: 1280 }, // la macchina è alta: a 1280 ci stanno tutte e sei le file della pista
  note: 'Catture vere della batteria (games/batteria/) in funzione il 5.12.2026, da ospite: passi accesi a uno a uno col mouse, giri pronti e cursori veri, il passo che suona si accende. L’audio del pc è muto.',
  async scena(p) {
    await p.apri('qui:batteria')
    const D = 'dialog[open][data-app="batteria"]'
    await p.finche(`document.querySelector('${D} [data-play]')`)
    // dove la mano riposa fra un gesto e l'altro: la lamiera fra la manopola dei battiti e quella dello swing
    const riposo = await p.punto(`${D} .bt-manopole`, { dx: 0.34, dy: 0.5 })
    // accende un passo con un clic vero; se il clic non ha preso (il passo è rimasto spento) lo rifà
    const pad = async (str, passo, o = {}) => {
      const sel = `${D} [data-str="${str}"][data-passo="${passo}"]`
      for (let giro = 0; giro < 3; giro++) {
        if (await p.js(`document.querySelector('${sel}').classList.contains('is-on')`)) return
        await p.clic(sel, { ms: 170, dopo: 110, ...o })
      }
    }
    const cursore = async (id, fr, ms = 300) => {
      for (let giro = 0; giro < 4; giro++) {
        const r = await p.js(`(() => { const e = document.querySelector('${D} [data-s="${id}"]'); const b = e.getBoundingClientRect(); return [b.left, b.top + b.height / 2, b.width, (e.value - e.min) / (e.max - e.min)] })()`)
        const x = (f) => r[0] + 8 + (r[2] - 16) * f
        if (Math.abs(x(r[3]) - x(fr)) < 4) return
        await p.trascina([[x(r[3]), r[1]], [x(fr), r[1]]], ms)
        await p.dormi(80)
      }
    }

    // la foto si scatta appena dopo il cambio di passo, così il passo che suona è acceso per bene
    const alPasso = async () => {
      const c = await p.js(`document.querySelector('${D} [data-contatore]').textContent`)
      await p.finche(`document.querySelector('${D} [data-contatore]').textContent !== ${JSON.stringify(c)}`, { passo: 8 })
    }

    // 1 — prima di tutto un giro disegnato a mano, passo per passo, che sale e scende
    await p.clic(`${D} [data-pulisci]`, { dopo: 200 })
    const file = ['tom', 'clap', 'aperto', 'hat', 'rullante', 'cassa']
    const onda = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5]
    for (let i = 0; i < 16; i++) await pad(file[onda[i]], i, { ms: 120, dopo: 60 })
    for (const i of [0, 4, 8, 12]) await pad('cassa', i, { ms: 120, dopo: 60 })
    await p.clic(`${D} [data-play]`, { dopo: 100 })
    await p.muovi(...riposo, 150)
    await p.dormi(1100)
    await alPasso()
    await p.foto(1, { it: 'Un giro disegnato a mano: ogni passo si accende con un clic', en: 'A hand-drawn pattern: every step lights up with a click' })
    await p.clic(`${D} [data-play]`, { dopo: 200 })

    // il filmato: il giro «base» suona già quando parte
    await p.clic(`${D} [data-preset="base"]`, { dopo: 200 })
    await p.clic(`${D} [data-play]`, { dopo: 200 })
    await p.muovi(...riposo, 200)
    await p.dormi(300)

    const t0 = Date.now()
    const fino = async (ms) => { const manca = ms - (Date.now() - t0); if (manca > 0) await p.dormi(manca) }
    await p.film(async () => {
      await p.dormi(500)
      // si aggiungono dei colpi mentre gira: il clap sul due e sul quattro, il charleston sui tempi forti
      await pad('clap', 4)
      await pad('clap', 12)
      await pad('hat', 0)
      await pad('hat', 4)
      await pad('hat', 8)
      await pad('hat', 12)
      await fino(4200)
      // i giri pronti: tutto il disegno cambia in un colpo
      await p.clic(`${D} [data-preset="break"]`, { ms: 260, dopo: 100 })
      await fino(6000)
      await p.clic(`${D} [data-preset="house"]`, { ms: 120, dopo: 100 })
      await fino(7700)
    })

    // 2 — il giro «break», fitto di charleston, più svelto e con lo swing
    await p.clic(`${D} [data-preset="break"]`, { dopo: 200 })
    await cursore('bpm', 0.5)
    await cursore('swing', 0.55)
    await p.muovi(...riposo, 150)
    await p.dormi(700)
    await alPasso()
    await p.foto(2, { it: 'Il giro «break» con lo swing: il passo che suona si accende', en: 'The “break” pattern with swing: the playing step lights up' })

    // 3 — fermo, sul giro «house»: i sei pezzi e i giri pronti
    await p.clic(`${D} [data-play]`, { dopo: 200 })
    await p.clic(`${D} [data-preset="house"]`, { dopo: 200 })
    await p.clic(`${D} [data-ascolta="clap"]`, { dopo: 300 })
    await p.foto(3, { it: 'Il giro «house» pronto a partire, coi sei pezzi tutti sintetizzati', en: 'The “house” pattern ready to go, with all six synthesized pieces' })
  },
}

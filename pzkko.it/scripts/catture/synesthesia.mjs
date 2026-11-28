// Synesthesia (synesthesia-five-omega.vercel.app): il sito esterno vero, scorso piano. L’arrivo nero con la statua e il
// marchio, la scritta che si compone, il manifesto «Ciò che si sente ma non si tocca», la griglia dei capi (la card sotto
// il puntatore passa al retro) e i materiali. È l’unico indirizzo esterno: non si va da nessun’altra parte.
export default {
  vista: { w: 1280 },
  url: 'https://synesthesia-five-omega.vercel.app/',
  attesa: 3500,
  // l’intro col marchio si salta (una volta per sessione): la pagina si vede subito, senza il velo nero
  prima: `try { sessionStorage.setItem('syn-intro', '1') } catch {}`,
  note: 'Catture vere di Synesthesia (synesthesia-five-omega.vercel.app) in funzione il 28.11.2026: il sito esterno vero, scorso a mano, con il puntatore che apre una card dei capi. Il sito è in anteprima e sta in rete: se l’indirizzo non risponde, la scena non parte.',
  async scena(p) {
    await p.finche('document.querySelector(".hero")', { timeout: 30000 })
    await p.js('Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]).then(() => true)')
    await p.dormi(700)
    const alto = (sel) => p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; return e.getBoundingClientRect().top + scrollY })()`)
    const centro = (sel) => p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })()`)
    const hero = await p.js('document.querySelector(".hero").offsetHeight')
    const specchio = await alto('#specchio')
    const nome = await alto('#nome')
    const capi = await alto('#capi')
    const materiali = await alto('#materiali')
    await p.muovi(p.w - 30, p.h - 20, 120)

    // il filmato: dall’arrivo al manifesto (le lettere salgono quando entrano), poi alla griglia dei capi
    await p.film(async () => {
      await p.dormi(200)
      await p.scorri(hero - 100, 1300)                    // il nastro scorre, l’arrivo si muove in parallasse
      await p.dormi(200)
      await p.scorri(specchio - 40, 800)                  // lo specchio barocco entra una volta sola
      await p.dormi(300)
      await p.scorri(nome - 80, 1600)                     // il titolo si compone lettera per lettera
      await p.dormi(700)
      await p.scorri(capi - 80, 1900)
      await p.dormi(250)
      const c = await centro('.pgrid .card:first-child')
      await p.muovi(c[0], c[1], 400)                      // la card passa al retro, il tasto sale
      await p.dormi(700)
      await p.muovi(c[0] + 60, c[1] + 25, 300)            // (un filo di movimento, senza uscire dalla card)
      await p.dormi(200)
    })

    // 1 · il manifesto del nome
    await p.scorri(Math.max(0, nome - 80), 600)
    await p.dormi(700)
    await p.foto(1, { it: '«Ciò che si sente ma non si tocca»: la sezione del nome', en: '“What you feel but cannot touch”: the name section' })

    // 2 · la griglia dei capi, con la prima card sotto il puntatore
    await p.scorri(Math.max(0, capi - 80), 600)
    await p.dormi(300)
    const c = await centro('.pgrid .card:first-child')
    await p.muovi(c[0], c[1], 350)
    await p.dormi(1300)
    await p.foto(2, { it: 'La griglia dei capi: la card sotto il puntatore e il suo tasto', en: 'The garment grid: the card under the cursor and its button' })

    // 3 · materiali e lavaggi: i quattro processi, coi video che partono in vista
    await p.scorri(Math.max(0, materiali - 40), 800)
    await p.dormi(1300)
    await p.foto(3, { it: 'Materiali e lavaggi: tintura, lavaggio, taglio e cucitura', en: 'Materials and washes: dyeing, washing, cutting and sewing' })
  },
}

// La Miniera (telefono/schermo.js + zero/os/miniera.js), da ospite. Prima del filmato si compra davvero il PC pronto più
// piccolo (il muletto da ufficio, 808 dei 1.000 $pzk finti della sessione): la banca lo monta e la postazione mina. Mentre
// matura il primo mezzo $pzk (due minuti scarsi) si scattano le foto; il filmato comincia con l'incasso vero.
// (Da ospite, appena la banca cambia il saldo con una scheda aperta la finestra si chiude da sola: la si riapre.)
// (p.finche vuole un'espressione che risponde subito: i moduli veri dell'app si tengono a portata di mano, solo per leggere)
const MODULI = `Promise.all([import('/telefono/zero/os/os.js'), import('/games/pzk.js'), import('/chat/miniera.js')]).then(([o, z, m]) => { window.__c = { o, z, m }; return true })`
export default {
  vista: { w: 1120 },
  note: 'Catture vere della Miniera (pzk os, app singola) in funzione il 28.11.2026, da ospite: il muletto da ufficio è comprato e montato davvero coi $pzk finti della sessione e l’incasso è quello della banca; gli altri PC sono le schede del negozio, guardate senza comprare.',
  async scena(p) {
    const aperta = `document.querySelector('dialog.sch[open] .sch__lcd')`
    const finoA = (nome, o) => p.finche(`window.__c?.o.corrente()?.nome === ${JSON.stringify(nome)}`, o)
    // un punto dell'lcd (256 × 128) → un punto della pagina
    const lcd = async (x, y) => { const r = await p.js(`(() => { const b = ${aperta}.getBoundingClientRect(); return [b.left, b.top, b.width, b.height] })()`); return [r[0] + (x / 256) * r[2], r[1] + (y / 128) * r[3]] }
    const tocca = async (x, y, o) => p.clic(await lcd(x, y), o)
    const apri = async () => { await p.apri('qui:app:miniera'); await p.finche(aperta); await p.js(MODULI); await finoA('miniera'); await p.dormi(700) }
    const pagina = (i) => tocca(223 + i * 6, 21, { dopo: 900 }) // i pallini della testata: 0 la postazione, 1 i pezzi, 2 i pc pronti
    const tasti = async (...k) => { for (const t of k) { await p.tasto(t); await p.dormi(180) } }

    // ── prima: il muletto, comprato e montato davvero ──
    await apri()
    await pagina(2)
    await p.tasto('Enter'); await finoA('miniera-pronto'); await p.dormi(500)
    await tocca(128, 104, { dopo: 400 }); await finoA('dialogo'); await p.dormi(400)       // «compra e monta»
    await tocca(232, 111, { dopo: 400 })                                                    // «sì»
    await p.finche(`__c.z.saldo() < 1000`, { timeout: 40000 })
    await p.dormi(1500)
    // se la finestra si è chiusa (da ospite succede), via il volantino «prova anche» e si riapre
    if (!(await p.js(`!!${aperta}`))) {
      try { await p.finche(`document.querySelector('.vol.is-on .vol__x')`, { timeout: 2500 }); await p.clic('.vol .vol__x', { dopo: 500 }) } catch {}
      await apri()
    } else { await p.tasto('Escape'); await p.dormi(400) }

    // ── le foto, mentre la postazione matura ──
    // 1 · un altro PC pronto a schermo intero
    await pagina(2)
    await tasti('ArrowDown', 'Enter'); await finoA('miniera-pronto'); await p.dormi(400)
    await p.tasto('ArrowDown'); await finoA('miniera-grande'); await p.dormi(700)
    await p.foto(1, { it: 'Il gaming della cameretta, uno dei PC pronti, a schermo intero', en: 'The bedroom gaming rig, one of the ready-made PCs, full screen' })
    await tasti('Escape', 'Escape', 'ArrowUp'); await p.dormi(300)
    // 2 · i pezzi montati
    await pagina(1)
    await tasti('ArrowDown', 'ArrowDown'); await p.dormi(400)
    await p.foto(2, { it: 'I pezzi del muletto, uno per posto', en: 'The parts of the starter PC, one per slot' })
    // 3 · il negozio delle schede video: la scheda della più grossa
    await tasti('ArrowDown', 'ArrowDown', 'Enter'); await finoA('miniera-categoria'); await p.dormi(300)
    await tasti('ArrowUp', 'Enter'); await finoA('miniera-pezzo'); await p.dormi(700)
    await p.foto(3, { it: 'La lumaca rtx 4090 nel negozio dei pezzi: nella scatola da scarpe non ci sta', en: 'The snail rtx 4090 in the parts shop: it won’t fit in the shoebox case' })
    await tasti('Escape', 'Escape'); await p.dormi(300)

    // ── il filmato: l'incasso, la postazione grande, e la centrale della lumaca ──
    await pagina(0)
    await p.muovi(...(await lcd(170, 100)), 300)
    await p.finche(`__c.m.maturati() >= 0.56`, { timeout: 200000, passo: 1000 })
    await p.film(async () => {
      await p.dormi(600)
      await tocca(52, 122, { ms: 450, dopo: 200 })             // «OK incassa»
      await p.finche(`__c.z.saldo() > 192.4`, { timeout: 15000 })
      await p.dormi(900)
      await tocca(62, 66, { ms: 450, dopo: 200 })              // la scena → a schermo intero
      await p.dormi(1100)
      await p.tasto('Escape'); await p.dormi(350)
      await tocca(10, 22, { ms: 400, dopo: 700 })              // ◀: in tondo, i pc pronti
      await p.tasto('ArrowUp'); await p.dormi(500)             // in tondo: l'ultimo, la centrale della lumaca
      await p.tasto('Enter'); await finoA('miniera-pronto'); await p.dormi(1000)
      await p.tasto('ArrowDown'); await p.dormi(200)           // la guardi grande
      await p.muovi(...(await lcd(150, 60)), 1100)
      await p.dormi(150)
    })
  },
}

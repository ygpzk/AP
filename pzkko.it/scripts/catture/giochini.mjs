// Il Casinò $pzk: i cinque tavoli (roulette, blackjack, mine, dado, testa o croce) giocati davvero, da ospite, coi
// 1.000 $pzk finti della banca. Il filmato è un montaggio a tagli netti, un pezzo per tavolo, ognuno nel suo momento più
// bello; le tre foto sono tre tavoli diversi (e diversi dal primo fotogramma, che è la roulette).
// I fogli dei tavoli sono 960 × 720 (800 × 600 ingranditi del 20 %): con la finestra a 1280 il tasto in fondo resta
// tagliato, e sotto i 641 px d'altezza passano alla veste del telefono. Per questo la finestra è 1360 × 765.
// Gli esiti li tira la banca: le didascalie si scrivono da quello che il tavolo dice davvero (la voce, l'annuncio).
// La banca risponde quando risponde (col pc carico anche dopo un secondo): per tagliare i pezzi al momento giusto la
// scena conta le risposte di /api/wallet/ (un PerformanceObserver: guarda e basta, non tocca niente del gioco).
export default {
  vista: { w: 1360 },
  note: 'Catture vere dei cinque tavoli (roulette, blackjack, mine, dado, testa o croce) giocati in locale il 28.11.2026, da ospite, coi 1.000 $pzk finti della banca: una giocata per tavolo, puntate, esito e pagamento sono quelli veri. film.mp4 è un montaggio a tagli netti di cinque riprese: la pallina della roulette (a ×3) che cade nella casella, le carte del blackjack, le gemme delle mine, i dadi sotto la campana, la moneta che vola.',
  prima: `window.__banca = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name.endsWith('/api/wallet/')) window.__banca++ }).observe({ type: 'resource' }) } catch {}`,
  async scena(p) {
    const tempi = {}
    const pronto = (g) => p.finche(`document.querySelector('dialog.${g}[open]') && !document.querySelector('dialog.${g} .${g}-carica')`, { timeout: 45000 })
    const testo = (sel) => p.js(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ''`)
    const c = (sel, o = {}) => p.clic(sel, { ms: 60, tieni: 50, dopo: 160, ...o })
    const fiche = (g, v) => c(`dialog.${g} .${g}-scegli [data-v="${v}"]`)
    const sopra = async (sel) => p.muovi(...(await p.punto(sel)), 100)
    const premi = async () => { await p.giu(); await p.dormi(50); await p.su() }
    const siPunta = (g) => p.finche(`document.querySelector('dialog.${g} .${g}-scegli button:not(:disabled)')`, { timeout: 30000 })
    // le risposte della banca arrivate finora, e l'attesa della prossima
    const banca = () => p.js('window.__banca')
    const risposta = (n) => p.finche(`window.__banca > ${n}`, { timeout: 30000, passo: 30 })
    // la coda di un pezzo del filmato: più corta se il pezzo è già lungo
    const coda = (da, pezzo, min, max) => p.dormi(Math.max(min, Math.min(max, pezzo - (Date.now() - da))))
    const chiudi = async (g) => {
      await c(`dialog.${g}[open] .${g}-chiudi`)
      await p.finche(`!document.querySelector('dialog.${g}[open]')`)
      await p.dormi(350)
    }
    let n, da

    // ── 1. la roulette: le fiches sul tavolo, la pallina (a ×3) che cade nella casella, il numero ──
    await p.apri('qui:roulette'); await pronto('rl'); await p.dormi(900)
    await fiche('rl', 25)
    await c('dialog.rl .rl-zona[data-id="semplice:rosso"]')
    await c('dialog.rl .rl-zona[data-id="dozzina:13-14-15-16-17-18-19-20-21-22-23-24"]')
    await c('dialog.rl .rl-zona[data-id="colonna:3-6-9-12-15-18-21-24-27-30-33-36"]')
    await fiche('rl', 5)
    for (const id of ['pieno:17', 'pieno:8', 'pieno:23', 'cavallo:26-29', 'pieno:0']) await c(`dialog.rl .rl-zona[data-id="${id}"]`)
    await c('dialog.rl .rl-veloce') // ×3: la pallina corre tre volte più in fretta
    await sopra('dialog.rl .rl-gira')
    await p.dormi(500)
    n = await banca(); da = Date.now()
    await premi()
    await risposta(n)
    tempi.rouletteBanca = Date.now() - da; da = Date.now()
    // la pallina è già caduta: si riprende il numero e il pagamento (il primo fotogramma del filmato è il risultato)
    await p.finche(`document.querySelector('dialog.rl .rl-annuncio.si')`, { timeout: 30000, passo: 50 })
    tempi.rouletteGiro = Date.now() - da
    await p.dormi(400)
    await p.film(async () => { await p.dormi(1400) })
    tempi.roulette = await testo('dialog.rl .rl-voce')
    await siPunta('rl')
    await p.dormi(400)
    await chiudi('rl')

    // ── 2. il blackjack: tre caselle, le carte che escono dal sabot ──
    await p.apri('qui:blackjack'); await pronto('bj'); await p.dormi(900)
    await fiche('bj', 25)
    for (const k of [0, 1, 2]) await c(`dialog.bj .bj-zona[data-posto="b${k}"]`)
    await sopra('dialog.bj .bj-dai')
    await p.dormi(500)
    da = Date.now()
    await premi()
    await p.finche(`/brucio/.test(document.querySelector('dialog.bj .bj-voce').textContent)`, { timeout: 30000, passo: 40 })
    tempi.blackjackBrucio = Date.now() - da
    await p.dormi(900)
    await p.film(async () => { await p.dormi(1200) }) // le carte volano dal sabot alle caselle
    await p.finche(`!document.querySelector('dialog.bj .bj-azioni').hidden || !document.querySelector('dialog.bj .bj-chiede').hidden || !document.querySelector('dialog.bj').classList.contains('chiuso')`, { timeout: 30000, passo: 60 })
    await p.muovi(1250, 730, 100)
    await p.dormi(500)
    await p.foto(1, { it: 'Blackjack: tre caselle servite contro il banco, le carte sono in 3D', en: 'Blackjack: three boxes dealt against the dealer, the cards are 3D' })
    // la mano si finisce: «no» all'assicurazione, «stai» su ogni casella, e il banco gioca
    for (let i = 0; i < 14; i++) {
      const cosa = await p.js(`(() => { const d = document.querySelector('dialog.bj'); return !d.querySelector('.bj-chiede').hidden ? 'chiede' : !d.querySelector('.bj-azioni').hidden ? 'azioni' : d.classList.contains('chiuso') ? 'aspetta' : 'fine' })()`)
      if (cosa === 'fine') break
      if (cosa === 'chiede') await c('dialog.bj .bj-chiede [data-si="0"]')
      else if (cosa === 'azioni') await c('dialog.bj .bj-azioni [data-a="stai"]')
      await p.dormi(900)
    }
    await siPunta('bj')
    tempi.blackjack = await testo('dialog.bj .bj-voce')
    await chiudi('bj')

    // ── 3. le mine: le tessere girate una dopo l'altra (ogni tessera la scopre la banca) ──
    await p.apri('qui:mine'); await pronto('mn'); await p.dormi(900)
    await fiche('mn', 25) // qui toccare la fiche la punta
    await p.dormi(400)
    await c('dialog.mn .mn-gioca')
    await p.finche(`document.querySelector('dialog.mn .mn-gioca.incassa')`, { timeout: 30000 })
    await p.dormi(700)
    let gemme = 0, scoppio = false
    const tessera = async (i) => {
      const prima = await testo('dialog.mn .mn-voce')
      await c(`dialog.mn .mn-zona[data-i="${i}"]`, { ms: 45, tieni: 40, dopo: 0 })
      await p.finche(`document.querySelector('dialog.mn .mn-voce').textContent !== ${JSON.stringify(prima)}`, { timeout: 20000, passo: 40 })
      scoppio = await p.js(`!document.querySelector('dialog.mn .mn-gioca.incassa')`)
      if (!scoppio) gemme++
    }
    const TESSERE = [6, 12, 18]
    await sopra('dialog.mn .mn-zona[data-i="11"]')
    await p.film(async () => {
      const t = Date.now()
      while (gemme < TESSERE.length && !scoppio && (gemme === 0 || Date.now() - t < 1350)) { await tessera(TESSERE[gemme]); await p.dormi(110) }
      tempi.mineFilm = `${gemme} gemme in ${Date.now() - t} ms`
      await p.dormi(scoppio ? 700 : 280)
    })
    while (gemme < TESSERE.length && !scoppio) { await tessera(TESSERE[gemme]); await p.dormi(300) } // per la foto: tre gemme
    await p.muovi(1250, 730, 100)
    await p.dormi(800)
    const incasso = (await testo('dialog.mn .mn-gioca')).replace(/[^\d,.]/g, '')
    tempi.mine = scoppio ? 'mina' : `incassa ${incasso}`
    if (scoppio) await p.foto(2, { it: 'Mine: la mina scoppia davvero, il banco si prende la puntata', en: 'Mines: the mine really goes off, the house takes the bet' })
    else await p.foto(2, { it: `Mine: tre gemme trovate, incassare ${incasso} $pzk o andare avanti`, en: `Mines: three gems found, cash out ${incasso.replace(',', '.')} $pzk or keep going` })
    if (!scoppio) { await c('dialog.mn .mn-gioca'); await p.dormi(1800) }
    await p.finche(`!document.querySelector('dialog.mn .mn-gioca.incassa') && document.querySelector('dialog.mn .mn-scegli button:not(:disabled)')`, { timeout: 30000 })
    await chiudi('mn')

    // ── 4. il dado (sic bo): la campana si scuote, i tre dadi si fermano ──
    await p.apri('qui:dado'); await pronto('dd'); await p.dormi(900)
    await fiche('dd', 25)
    await c('dialog.dd .dd-zona[data-id="grande"]')
    await c('dialog.dd .dd-zona[data-id="dispari"]')
    await fiche('dd', 5)
    for (const id of ['totale:11', 'totale:10', 'singolo:4', 'singolo:1', 'coppia:6', 'triple']) await c(`dialog.dd .dd-zona[data-id="${id}"]`)
    await sopra('dialog.dd .dd-scuoti')
    await p.dormi(600)
    n = await banca(); da = Date.now()
    await premi()
    await risposta(n)
    tempi.dadoBanca = Date.now() - da; da = Date.now()
    await p.dormi(900)
    await p.film(async () => {
      const t = Date.now()
      await p.finche(`document.querySelector('dialog.dd .dd-annuncio.si')`, { timeout: 30000, passo: 50 })
      tempi.dadoColpo = Date.now() - da
      await coda(t, 950, 280, 380)
    })
    tempi.dado = await testo('dialog.dd .dd-voce')
    await siPunta('dd')
    await p.dormi(400)
    await chiudi('dd')

    // ── 5. testa o croce: la moneta d'ottone vola, cade nel piatto e si ferma ──
    await p.apri('qui:moneta'); await pronto('mo'); await p.dormi(900)
    await fiche('mo', 25)
    await c('dialog.mo [data-lato="testa"]')
    await c('dialog.mo [data-lato="testa"]')
    await sopra('dialog.mo .mo-lancia')
    await p.dormi(600)
    n = await banca(); da = Date.now()
    await premi()
    await risposta(n)
    tempi.monetaBanca = Date.now() - da; da = Date.now()
    await p.film(async () => {
      const t = Date.now()
      await p.finche(`document.querySelector('dialog.mo .mo-annuncio.si')`, { timeout: 30000, passo: 50 })
      tempi.monetaVolo = Date.now() - da
      await coda(t, 2400, 300, 450)
    })
    // la foto: con la vincita si aspetta «lascia o raddoppia», se no il momento dell'annuncio (il mouse resta dov'è)
    await p.finche(`!document.querySelector('dialog.mo .mo-lascia').hidden`, { timeout: 2600, passo: 100 }).catch(() => {})
    await p.dormi(350)
    tempi.moneta = await testo('dialog.mo .mo-voce')
    const faccia = (await testo('dialog.mo .mo-annuncio')).trim()
    const raddoppio = await p.js(`!document.querySelector('dialog.mo .mo-lascia').hidden`)
    if (faccia === 'testa') await p.foto(3, raddoppio
      ? { it: 'Testa o croce: è uscita testa, lascia o raddoppia', en: 'Heads or tails: it came up heads, take it or double' }
      : { it: 'Testa o croce: è uscita testa, la puntata era su testa', en: 'Heads or tails: it came up heads, the bet was on heads' })
    else await p.foto(3, { it: 'Testa o croce: è uscita croce, il banco si prende tutto', en: 'Heads or tails: it came up tails, the house takes it all' })
    if (raddoppio) { await c('dialog.mo .mo-lascia'); await p.dormi(1500) }
    await siPunta('mo')
    await chiudi('mo')
    console.log('tempi', JSON.stringify(tempi))
  },
}

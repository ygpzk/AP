// Parole (games/parole/): indovina la parola italiana in sei tentativi, coi $pzk sopra. Partite vere contro la banca:
// la parola la tiene lei e qui non si sa. La scena gioca come un giocatore bravo: a ogni tentativo guarda i colori usciti
// sulla griglia, tiene le parole comuni ancora possibili e batte coi tasti veri quella che le divide meglio.
// Le parole comuni e il dizionario sono quelli della banca sul pc (C:\pzkko-server\banca\dati\parole-dati.mjs): senza quel
// file la scena non parte. L'esito cambia a ogni giro: le didascalie si scrivono da quello che è successo davvero.
const D = 'dialog.fg.pa[open]'
const ORD = ['', 'primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto']
const ORD_EN = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth']

/** I colori di un tentativo contro una parola (la stessa regola della banca: prima le verdi, poi le gialle contate). */
function colori(prova, segreta) {
  const n = segreta.length, out = Array(n).fill('n'), resto = {}
  for (let i = 0; i < n; i++) { if (prova[i] === segreta[i]) out[i] = 'g'; else resto[segreta[i]] = (resto[segreta[i]] ?? 0) + 1 }
  for (let i = 0; i < n; i++) if (out[i] !== 'g' && resto[prova[i]] > 0) { out[i] = 'c'; resto[prova[i]]-- }
  return out.join('')
}
/** Fra le parole comuni, quella che divide meglio le possibili (a parità, una che può essere la soluzione). */
function migliore(possibili, comuni, usate) {
  if (possibili.length <= 2) return possibili[0]
  let meglio = null, voto = Infinity
  for (const w of comuni) {
    if (usate.has(w)) continue
    const gruppi = new Map()
    for (const s of possibili) { const c = colori(w, s); gruppi.set(c, (gruppi.get(c) ?? 0) + 1) }
    let v = 0
    for (const n of gruppi.values()) v += n * n
    v = v / possibili.length - (possibili.includes(w) ? 0.6 : 0)
    if (v < voto) { voto = v; meglio = w }
  }
  return meglio
}

export default {
  vista: { w: 1280 },
  freccia: false, // si gioca dalla tastiera
  note: 'Catture vere di Parole (games/parole/) in funzione il 28.11.2026, da ospite con 1.000 $pzk finti: due partite vere contro la banca (la parola segreta la tiene lei), giocate dalla tastiera guardando i colori usciti.',
  async scena(p) {
    const { SOLUZIONI, DIZIONARIO } = await import('file:///C:/pzkko-server/banca/dati/parole-dati.mjs')

    await p.apri('qui:parole')
    await p.finche(`document.querySelector('${D} [data-gioca]')`)
    await p.finche(`/\\d/.test(document.querySelector('${D} [data-saldo]')?.textContent || '')`)
    await p.dormi(500)

    const fatte = () => p.js(`[...document.querySelectorAll('${D} .pa-riga')].map((r) => [...r.querySelectorAll('.pa-c')]).filter((c) => c.some((x) => /\\b[gcn]\\b/.test(x.className.replace('pa-c', '')))).map((c) => [c.map((x) => x.textContent).join('').toLowerCase(), c.map((x) => x.classList.contains('g') ? 'g' : x.classList.contains('c') ? 'c' : 'n').join('')])`)
    const stato = () => p.js(`(() => { const q = (s) => document.querySelector('${D} ' + s); return { voce: q('.fg-voce').textContent, tasto: q('[data-gioca]').textContent, saldo: q('[data-saldo]').textContent, paga: q('.pa-paga li.ora b')?.textContent || '' } })()`)
    // batte una parola a tempo (ms per lettera) e manda; aspetta che la banca risponda e che le caselle si girino
    const prova = async (parola, passo = 150, attesa = 300) => {
      const prima = (await fatte()).length, t0 = Date.now()
      for (let i = 0; i < parola.length; i++) {
        const manca = t0 + i * passo - Date.now()
        if (manca > 0) await p.dormi(manca)
        await p.tasto(parola[i], { tieni: 30, dopo: 0 })
      }
      await p.dormi(attesa)
      await p.tasto('Enter', { dopo: 0 })
      await p.finche(`[...document.querySelectorAll('${D} .pa-riga')].filter((r) => r.querySelector('.pa-c.g, .pa-c.c, .pa-c.n')).length > ${prima}`, { timeout: 12000, passo: 50 })
      await p.dormi(parola.length * 110 + 480) // il giro delle caselle
    }
    /** Una partita: `prima` tentativi subito, poi `dentro(giocaIlResto)` decide come si continua. Torna com'è finita. */
    const partita = async (lettere, puntata) => {
      const comuni = SOLUZIONI[lettere]
      if (!comuni.every((w) => DIZIONARIO[lettere].has(w))) throw new Error('le parole comuni non stanno tutte nel dizionario')
      await p.clic(`${D} [data-lettere="${lettere}"]`, { dopo: 250 })
      await p.clic(`${D} [data-n="${puntata}"]`, { dopo: 350 })
      await p.clic(`${D} [data-gioca]`, { dopo: 200 })
      await p.finche(`document.querySelector('${D} .pa-riga.attiva')`, { timeout: 12000 })
      await p.dormi(400)
      const usate = new Set()
      let possibili = [...comuni]
      const aggiorna = async () => {
        const righe = await fatte()
        possibili = comuni.filter((s) => righe.every(([w, c]) => colori(w, s) === c))
        for (const [w] of righe) usate.add(w)
        return righe
      }
      const finita = async () => (await stato()).tasto.trim() !== 'prova'
      const prossima = () => { const w = migliore(possibili, comuni, usate); if (!w) throw new Error('nessuna parola possibile: i dati della banca sono cambiati?'); return w }
      return { aggiorna, finita, prossima, quante: () => possibili.length }
    }

    // ── prima partita: cinque lettere, 100 $pzk. Il primo tentativo fuori dal filmato, poi si filma fino alla presa ──
    const a = await partita(5, 100)
    await prova(a.prossima())
    await a.aggiorna()
    await p.dormi(500)
    let presaNelFilm = false
    const T = 9300
    await p.film(async () => {
      const t0 = Date.now()
      await p.dormi(450)
      for (let k = 0; k < 4; k++) {
        const n = a.quante(), attesi = n <= 1 ? 1 : n === 2 ? 1.5 : n <= 8 ? 2 : 2.6
        const fetta = Math.max(2500, Math.min(4300, (T - (Date.now() - t0) - 900) / attesi))
        const passo = Math.round((fetta - 2100) / 5 * 0.62 + 95), attesa = Math.round((fetta - 2100) * 0.2 + 220)
        await prova(a.prossima(), passo, attesa)
        await a.aggiorna()
        if (await a.finita()) { presaNelFilm = true; break }
        await p.dormi(Math.round((fetta - 2100) * 0.18 + 200))
        if (Date.now() - t0 > T - 2600) break
      }
      await p.dormi(900)
    })
    for (let i = 0; i < 6 && !(await a.finita()); i++) { await prova(a.prossima()); await a.aggiorna() }
    await p.dormi(500)
    {
      const righe = await a.aggiorna(), s = await stato(), presa = /^presa/.test(s.voce), n = righe.length
      console.error(`  [parole] 5 lettere: ${righe.map((r) => r.join('/')).join(' ')} · ${s.voce} · nel filmato: ${presaNelFilm}`)
      if (presa) await p.foto(1, { it: `Presa al ${ORD[n]}: la banca paga ${s.paga}`, en: `Got it on the ${ORD_EN[n]} try: the bank pays ${s.paga}` })
      else await p.foto(1, { it: 'Sei tentativi e niente: la banca scopre la parola', en: 'Six tries and no luck: the bank reveals the word' })
    }

    // ── seconda partita: sei lettere, 500 $pzk. La foto a metà, col secondo tentativo scritto e non ancora mandato ──
    const b = await partita(6, 500)
    await prova(b.prossima()); await b.aggiorna()
    if (await b.finita()) throw new Error('sei lettere prese al primo colpo: rifai il giro, manca la foto a metà partita')
    {
      const w = b.prossima()
      await p.scrivi(w, 90)
      await p.dormi(350)
      await p.foto(2, { it: 'Sei lettere e 500 $pzk sul tavolo: il primo tentativo coi suoi colori, il secondo già scritto', en: 'Six letters and 500 $pzk on the table: the first try with its colours, the second already typed' })
      await p.tasto('Enter', { dopo: 0 })
      await p.finche(`[...document.querySelectorAll('${D} .pa-riga')].filter((r) => r.querySelector('.pa-c.g, .pa-c.c, .pa-c.n')).length > 1`, { timeout: 12000, passo: 50 })
      await p.dormi(1200)
      await b.aggiorna()
    }
    for (let i = 0; i < 6 && !(await b.finita()); i++) { await prova(b.prossima()); await b.aggiorna() }
    await p.dormi(600)
    {
      const righe = await b.aggiorna(), s = await stato(), presa = /^presa/.test(s.voce), n = righe.length
      console.error(`  [parole] 6 lettere: ${righe.map((r) => r.join('/')).join(' ')} · ${s.voce}`)
      if (presa) await p.foto(3, { it: `La stessa partita finita: sei lettere prese al ${ORD[n]}, la puntata torna ${s.paga}`, en: `The same game finished: six letters got on the ${ORD_EN[n]} try, the stake comes back ${s.paga}` })
      else await p.foto(3, { it: 'La stessa partita finita: stavolta vince la banca, e scopre la parola', en: 'The same game finished: this time the bank wins, and reveals the word' })
    }
  },
}

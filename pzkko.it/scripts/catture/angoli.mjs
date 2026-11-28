// Angoli (games/angoli/): quanto è largo l'angolo, in gradi centesimali. Una partita vera da un minuto, giocata dalla
// tastiera: la scena «guarda» la figura (legge la seconda semiretta dell'SVG, come l'occhio) e batte i numeri coi tasti
// veri; ogni tanto sbaglia apposta il primo colpo, per far uscire gli indizi «più grande / più piccolo».
const D = 'dialog.fg.an[open]'

export default {
  vista: { w: 1280 },
  freccia: false, // si gioca dalla tastiera
  note: 'Catture vere di Angoli (games/angoli/) in funzione il 28.11.2026: una partita da un minuto al passo 10g giocata coi tasti veri; l’ampiezza è misurata sulla figura disegnata dal gioco.',
  async scena(p) {
    await p.apri('qui:angoli')
    await p.finche(`document.querySelector('${D} [data-gioca]')`)
    await p.dormi(500)
    const passo = 10
    await p.clic(`${D} [data-passo="${passo}"]`, { dopo: 400 })

    // l'angolo sulla figura: la direzione della seconda semiretta (la prima è a 0), arrotondata al passo
    const guarda = () => p.js(`(() => { const d = document.querySelector('${D} .an-semi.s2')?.getAttribute('d') || '', m = /L([-\\d.]+) ([-\\d.]+)/.exec(d); if (!m) return 0; let g = Math.atan2(+m[2] - 200, +m[1] - 200) * 200 / Math.PI; if (g <= 0.5) g += 400; return Math.round(g / ${passo}) * ${passo} })()`)
    const nuovo = () => p.finche(`document.querySelector('${D} .an-quanto')?.textContent === '?' && !document.querySelector('${D} .an-scritto').classList.contains('preso')`, { timeout: 8000, passo: 60 })
    const resta = () => p.js(`parseFloat((document.querySelector('${D} [data-tempo]')?.textContent || '0').replace(',', '.'))`)
    const inGioco = () => p.js(`!document.querySelector('${D} .an-gioco').hidden`)
    const batti = async (n, ritmo = 110) => { await p.scrivi(String(n), ritmo); await p.dormi(120); await p.tasto('Enter', { dopo: 60 }) }
    // uno sbagliato che resta fra 10 e 390 e non è quello giusto
    const vicino = (g, di) => Math.min(390, Math.max(10, g + di)) === g ? g - di : Math.min(390, Math.max(10, g + di))

    await p.clic(`${D} [data-gioca]`, { dopo: 200 })
    await nuovo()
    await p.dormi(900)
    // il primo, fuori dal filmato: al primo colpo
    await batti(await guarda())
    await nuovo()
    await p.dormi(800) // la figura nuova si è disegnata: da qui parte il filmato

    await p.film(async () => {
      await p.dormi(450)
      await batti(await guarda()) // due di fila
      await nuovo(); await p.dormi(750)
      await batti(await guarda()) // tre di fila: il primo timbro
      await nuovo(); await p.dormi(700)
      const g = await guarda()
      await batti(vicino(g, -30)) // sbagliato apposta: esce l'indizio
      await p.dormi(650)
      await batti(g)
      await p.dormi(650)
    })

    // 1 · due indizi e la risposta scritta, prima dell'invio
    await nuovo(); await p.dormi(700)
    {
      const g = await guarda()
      await batti(vicino(g, -40)); await p.dormi(450)
      await batti(vicino(g, 30)); await p.dormi(450)
      await p.scrivi(String(g), 110)
      await p.dormi(250)
      await p.foto(1, { it: 'Due tentativi sbagliati e i loro indizi: più grande, più piccolo', en: 'Two wrong tries and their hints: bigger, smaller' })
      await p.tasto('Enter')
    }
    // poi di fila al primo colpo finché c'è tempo: arrivano i timbri
    for (let i = 0; i < 40; i++) {
      try { await nuovo() } catch { break }
      if (!(await inGioco()) || (await resta()) < 2.2) break
      await p.dormi(1500)
      await batti(await guarda(), 130)
    }
    await p.finche(`!document.querySelector('${D} .an-fine').hidden`, { timeout: 70000 })
    await p.dormi(600)
    const fine = await p.js(`(() => { const q = (s) => document.querySelector('${D} ' + s); return { punti: q('[data-totale]').textContent, presi: q('[data-presi]').textContent, fila: q('[data-filamax]').textContent, timbri: document.querySelectorAll('${D} .an-timbri li.preso').length } })()`)
    const timbri = fine.timbri === 0 ? '' : fine.timbri === 4 ? ' e tutti e quattro i timbri' : fine.timbri === 1 ? ' e un timbro' : ` e ${['', '', 'due', 'tre'][fine.timbri]} timbri`
    const stamps = fine.timbri === 0 ? '' : fine.timbri === 4 ? ' and all four stamps' : fine.timbri === 1 ? ' and one stamp' : ` and ${['', '', 'two', 'three'][fine.timbri]} stamps`
    await p.foto(2, { it: `La pagella dopo un minuto: ${fine.punti} punti, ${fine.presi} angoli presi${timbri}`, en: `The report card after one minute: ${fine.punti.replace(/\./g, ',')} points, ${fine.presi} angles caught${stamps}` })

    // 3 · la scelta del passo, con un angolo d'esempio e il record appena fatto
    await p.clic(`${D} [data-cambia]`, { dopo: 500 })
    await p.clic(`${D} [data-passo="${passo}"]`, { dopo: 300 })
    await p.muovi(p.w - 30, p.h - 20, 150)
    await p.dormi(900)
    await p.foto(3, { it: 'Le regole e i cinque passi, dal novizio al maestro, con un angolo d’esempio', en: 'The rules and the five steps, novice to master, with a sample angle' })
  },
}

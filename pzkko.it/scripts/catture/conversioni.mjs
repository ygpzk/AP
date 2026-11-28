// I Convertitori (telefono/schermo.js + zero/os/conversioni.js, «bin·hex»): tutto dalla tastiera vera, come si usa.
// Si scrive un numero, i risultati si riscrivono nelle quattro basi; il complemento a 2 su 16 bit; e «come si fa», i
// passaggi che si scrivono a scuola.
export default {
  vista: { w: 1120 },
  freccia: false, // (si usa solo la tastiera: la freccia del mouse resterebbe ferma in mezzo allo schermo)
  note: 'Catture vere dei Convertitori (pzk os, app singola) in funzione il 28.11.2026, da ospite: i numeri sono battuti davvero sulla tastiera.',
  async scena(p) {
    const aperta = `document.querySelector('dialog.sch[open] .sch__lcd')`
    const tasti = async (k, n = 1, ritmo = 150) => { for (let i = 0; i < n; i++) { await p.tasto(k, { dopo: ritmo }) } }

    await p.apri('qui:app:conversioni')
    await p.finche(aperta)
    await p.js(`import('/telefono/zero/os/os.js').then((o) => { window.__os = o; return true })`)
    await p.finche(`window.__os.corrente()?.nome === 'conversioni'`)
    await p.dormi(1200)
    await p.muovi(p.w - 30, p.h - 20, 100) // (il mouse in un angolo, fuori dalla finestra)

    await p.film(async () => {
      await p.dormi(600)
      await tasti('Backspace', 2, 160)                         // via il 42
      await p.scrivi('-2026', 170)                             // i risultati si riscrivono a ogni cifra
      await p.dormi(500)
      await tasti('ArrowDown', 2, 170)                         // la riga dei bit
      await p.tasto('ArrowRight'); await p.dormi(450)          // 8 bit: non ci sta
      await p.tasto('ArrowRight'); await p.dormi(900)          // 16 bit: il complemento a 2
      await tasti('ArrowUp', 3, 170)                           // in tondo: «come si fa verso»
      await p.dormi(250)
      await p.tasto('Enter'); await p.dormi(800)               // i passaggi verso il binario
      await tasti('ArrowDown', 9, 150)                         // le divisioni, fino al risultato
      await p.dormi(600)
      await p.tasto('ArrowRight'); await p.dormi(700)          // verso l'ottale
      await p.tasto('ArrowRight'); await p.dormi(700)          // verso l'esadecimale
    })

    // 1 · un esadecimale su 16 bit
    await p.tasto('Escape'); await p.dormi(400)
    await p.tasto('ArrowDown'); await p.dormi(200)             // (in tondo: la riga del numero; Backspace lì cancella)
    await tasti('Backspace', 5, 120)
    await p.scrivi('0xCAFE', 120)
    await tasti('ArrowDown', 7, 120)                           // la riga «16 bit»
    await p.dormi(700)
    await p.foto(1, { it: '0xCAFE nelle quattro basi e su 16 bit, col bit del segno in rosso', en: '0xCAFE in the four bases and on 16 bits, with the sign bit in red' })
    // 2 · come si fa verso il decimale
    await tasti('ArrowDown', 3, 120)                           // «come si fa verso»
    await p.tasto('ArrowRight'); await p.dormi(200)            // dall'esadecimale, in tondo, al decimale
    await p.tasto('Enter'); await p.dormi(800)
    await p.foto(2, { it: 'Come si fa verso il decimale: ogni cifra per la sua potenza di 16', en: 'How to get to decimal: each digit times its power of 16' })
    // 3 · il complemento a 2 su 64 bit, intero
    await p.tasto('Escape'); await p.dormi(400)
    await p.tasto('ArrowDown'); await p.dormi(200)
    await tasti('Backspace', 6, 120)
    await p.scrivi('-2026', 120)
    await tasti('ArrowDown', 2, 120)
    await tasti('ArrowRight', 2, 200)                          // 32, 64 bit
    await tasti('ArrowDown', 5, 120)                           // la riga «64 bit»
    await p.tasto('Enter'); await p.dormi(800)
    await p.foto(3, { it: '−2026 in complemento a 2 su 64 bit', en: '−2026 in two’s complement on 64 bits' })
  },
}

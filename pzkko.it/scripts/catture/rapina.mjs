// Rapina (telefono/zero/os/rapina.js, app singola «qui:app:rapina»): il colpo alla cassa di pzk, la cassaforte, il
// codice di quattro lettere, la cella.
//
// PERCHÉ QUESTA SCENA NON RIPRENDE (letto il codice, 28.11.2026):
// - telefono/schermo.js apre le app singole, ma la rapina NON è nell'elenco OSPITE: da ospite il tasto apre prima
//   l'accesso del sito (accesso/accesso.js: email + codice che arriva per posta) e, se non si entra, la finestra si
//   chiude senza aprire l'app. Il filmato non può cominciare.
// - Anche entrando in un conto, il colpo passa da games/pzk.js → /api/wallet (banca): serve un conto con almeno 48 ore
//   di vita, un colpo al giorno, e il via vuole almeno due membri. La banca risponde «da solo no: serve almeno un
//   complice». Non ci sono complici da inventare: la scena non li finge.
// - Quindi non esistono, da ospite e da soli, né il bottino, né la multa, né la quota: sono tutti dentro il colpo che
//   non parte.
//
// La scena si ferma appena vede il cancello del conto, con un errore che dice perché: niente conto finto, niente
// biglietto finto, niente secondo giocatore inventato. Se un giorno la rapina si potrà provare da ospite (o se
// l'operatore autorizza un conto di prova con un complice vero), la sequenza da riprendere è quella dell'app:
// cassa → «organizza un colpo» → codice di quattro lettere → banda 1/4 → «via!» → cassaforte che si scassina → esito
// (quota sporca a testa, oppure multa e cella). Le didascalie si scriveranno da quello che la banca dirà davvero.
export default {
  vista: { w: 1280 },
  note: 'Nessuna cattura: la Rapina, da ospite, non si apre (telefono/schermo.js chiede prima il conto); anche col conto il colpo vuole almeno due membri e un conto di 48 ore. Non sono stati inventati né un conto né un complice.',
  async scena(p) {
    await p.apri('qui:app:rapina', 1200)
    // la finestra dell'app, oppure il cancello dell'accesso: si aspetta che uno dei due sia davvero in pagina
    try {
      await p.finche(`!!(document.querySelector('dialog.sch[open] .sch__lcd') || document.querySelector('dialog.ax[open]'))`, { timeout: 12000, passo: 200 })
    } catch {}
    const stato = await p.js(`(() => ({
      app: !!document.querySelector('dialog.sch[open] .sch__lcd'),
      accesso: !!document.querySelector('dialog.ax[open]'),
      conto: !!document.querySelector('dialog.ax[open] [data-accetta]'),
    }))()`)
    if (stato.app) {
      throw new Error('rapina: l’app si è aperta, ma da solo il colpo non parte: la banca vuole almeno due membri («da solo no: serve almeno un complice»). Non invento un complice né un esito: servono due conti veri e un conto di almeno 48 ore.')
    }
    if (stato.accesso) {
      throw new Error('rapina: da ospite l’app non si apre. telefono/schermo.js non mette la rapina fra le app OSPITE: apre accesso/accesso.js (email + codice per posta) e, senza conto, chiude la finestra. Il colpo poi vuole un conto di 48 ore e almeno due membri. Non fingo né il conto né il complice: film e foto non si possono fare.')
    }
    throw new Error('rapina: dopo l’apertura non c’è né l’app né il cancello del conto: la pagina non ha risposto come previsto, guarda errore.png')
  },
}

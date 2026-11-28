# Le catture della scheda del progetto (28.11.2026)

Richiesta di pzkko: «rifai tutte le immagini per ogni progetto quando entro premendo la miniatura — falla animata 1
e 3 statiche».

Quando si preme la miniatura di un progetto si apre la sua scheda (`openProject` in `app.js`). In cima c'è la
galleria: per **ogni** progetto di `PROJECTS` (sono 32) ci vanno **un filmato e tre foto**, tutti e quattro catture
vere dell'app in funzione, tutti 16:9.

| file in `public/media/p/<chiave>/` | cos'è |
|---|---|
| `film.mp4` | il filmato, 1280×720, 30 fps, 7–11 secondi, senza audio, gira in tondo |
| `film.webp` | il primo fotogramma del filmato (si vede prima che parta e nella striscia delle anteprime) |
| `f1.webp` `f2.webp` `f3.webp` | le tre foto, 1600×900 |
| `meta.json` | `video`, `shots` (con le didascalie `it` / `en`) e `notes` |
| `cover.webp` | **non si tocca** se c'è già (la usa la miniatura viva); se manca la crea lo strumento da una foto |

I file vecchi (`01.webp`…, `loop.mp4`, `os-*.webp`) restano dove sono: alcuni li usano le miniature vive.

## Lo strumento

```
node scripts/cattura.mjs <chiave> --prova    # scrive in %TEMP%\catture-prova\<chiave>\ (stampa i percorsi), non tocca il sito
node scripts/cattura.mjs <chiave>            # scrive in public/media/p/<chiave>/ e aggiorna meta.json
```

Accende il sito in locale (`scripts/dev.mjs`: i file veri, la banca vera da ospite con 1.000 $pzk finti), apre Edge
senza finestra con la scheda video vera (WebGL funziona), fotocamera e microfono **finti**, audio muto, e fa girare
la scena `scripts/catture/<chiave>.mjs`. Scrive sempre anche
`%TEMP%\catture-prova\<chiave>\film-provini.jpg`: dodici fotogrammi del filmato in
un'immagine sola, per guardarlo senza aprirlo. Se la scena si rompe scrive `errore.png` (com'era la pagina).

## La scena

```js
// scripts/catture/<chiave>.mjs
export default {
  vista: { w: 1120 },          // larghezza della finestra: 960, 1120 o 1280 (l'altezza è sempre 16:9). Più piccola = app più grande
  url: '/?tema=dark',          // di base. Un'altra pagina del sito ('/serranda/') o un indirizzo intero; false = niente
  fondo: 'muro',               // di base: dietro all'app c'è solo il muro. 'sito' lascia profilo e bacheca (vedi le regole)
  attesa: 2500,                // ms dopo il caricamento
  note: 'Catture vere di … in funzione il 28.11.2026, da ospite.',
  // prima: 'localStorage.setItem(…)',   // codice che gira in ogni pagina prima dei suoi script
  // async prepara({ ff, cartella }) { … return { camera: '…y4m|mjpeg', microfono: '….wav' } },  // materiale finto, PRIMA di Edge
  async scena(p) {
    await p.apri('qui:synth')                        // l'app come dal suo tasto («play» in config.js)
    await p.finche(`document.querySelector('dialog[open] …')`)
    await p.film(async () => {                       // registra mentre usi l'app
      await p.clic('dialog[open] .tasto')
      await p.trascina([[300, 400], [600, 380], [800, 420]], 600)
      await p.scrivi('ciao'); await p.tasto('Enter')
      await p.dormi(800)
    })
    await p.foto(1, { it: 'Didascalia', en: 'Caption' })
    // … cambia schermata …
    await p.foto(2, { it: '…', en: '…' })
    await p.foto(3, { it: '…', en: '…' })
  },
}
```

Gli attrezzi di `p`: `apri(app)`, `vai(url)`, `js(codice)` (gira nella pagina, aspetta le promesse, torna il valore),
`finche(espressione)`, `dormi(ms)`, `punto(selettore)` → `[x, y]`, `muovi(x, y, ms)`, `clic(selettore | [x, y])`,
`giu()` / `su()`, `trascina([[x, y], …], msPerTratto)`, `rotella(dy)`, `scorri(y, ms, selettore?)`, `tasto('Enter')`,
`scrivi('testo', ritmo)`, `orientamento(alpha, beta, gamma)` (i sensori del telefono), `freccia(si)`, `film(fn)` (più
chiamate = più pezzi attaccati a taglio netto), `foto(n, { it, en })`, `nota(testo)`, `cdp(metodo, parametri)` (il
protocollo di Chrome, per tutto il resto), `w`, `h`, `base`.

Clic, tasti e trascinamenti sono eventi **veri** del browser (non `element.click()`): l'app reagisce come con una
persona. Nel filmato si vede la freccia del mouse (`freccia: false` nella scena la toglie).

## Le regole

1. **Vere.** L'app si usa davvero: si preme, si scrive, si gioca, e si riprende quello che succede. Niente disegni,
   niente stati finti iniettati, niente montaggi di immagini. Prima di scrivere la scena **leggi il codice dell'app**
   per sapere cosa sa fare e come si comanda. Se un'app non può girare qui, dillo: non inventare.
2. **Il filmato** racconta in 7–11 secondi la cosa più bella che l'app fa: movimento continuo (mai più di un secondo
   fermo), un momento «wow» (una vincita, un'esplosione, un disegno che si compie). Il primo fotogramma è quello che
   si vede a filmato fermo: quando parte la registrazione l'app è già aperta e già bella.
3. **Le tre foto** sono tre momenti o schermate **diversi** fra loro e diversi dal primo fotogramma del filmato: si
   devono distinguere anche piccole, nella striscia delle anteprime. Niente schermate vuote o di caricamento.
4. **L'inquadratura.** L'app deve riempire il fotogramma: scegli `vista.w` di conseguenza e controlla che niente
   resti tagliato fuori.
5. **Le didascalie** (`it` e `en`) dicono in una riga cosa si vede, come quelle che c'erano: «Presa al terzo: la
   banca paga ×4». Maiuscola solo all'inizio, niente punto in fondo.
6. **Niente dati personali**: nessun nome vero, email, telefono, indirizzo, il paese o la zona dove vive (né sulla
   mappa), nessuna faccia di amici, nessun accesso con un conto (si resta ospiti), niente scritto di personale nei
   campi. Di base il profilo e la bacheca dietro all'app sono nascosti apposta (hanno l'attività dal vivo e le foto
   degli amici del podcast): se usi `fondo: 'sito'` nascondi tu quei pezzi.
7. **File tuoi soltanto**: `scripts/catture/<chiave>.mjs` e, tramite lo strumento, i file della tabella sopra. Non
   toccare il codice delle app, `app.js`, `media.js`, `cattura.mjs`, e non lanciare `npm run media` (si fa una volta
   sola alla fine). Non cancellare i file vecchi. Se allo strumento manca qualcosa fallo nella scena con `p.cdp` /
   `p.js` e segnalalo.
8. **La banca è quella vera**: da ospite, poche giocate. Niente cicli di centinaia di puntate.
9. **Il pc resta leggero**: una ripresa alla volta, e controlla che non restino processi di Edge tuoi.

## Come si lavora

1. Leggi il codice dell'app (`play` in `config.js` dice come si apre; i testi sono in `i18n.js` sotto `projects`).
2. Scrivi la scena e provala: `node scripts/cattura.mjs <chiave> --prova`.
3. **Guarda** `film-provini.jpg` e le tre foto (sono immagini: aprile). Chiediti: è bello? si capisce cos'è l'app?
   l'inquadratura è piena? le tre foto sono diverse? Correggi e riprova finché la risposta è sì.
4. Ripresa definitiva senza `--prova`, e riguarda i file veri (`public/media/p/<chiave>/f1.webp`…): i giochi col caso
   danno un esito diverso a ogni giro, e la didascalia deve dire quello che si vede davvero.

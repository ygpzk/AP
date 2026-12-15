# albertopecchini.it

Portfolio di Alberto Pecchini — diplomato geometra, web designer, graphic designer. Rivalta sul Mincio (MN).

Sito **statico, senza framework**: le pagine HTML sono generate in fase di build da dati e template scritti in JavaScript; nel browser gira solo il JavaScript scritto a mano per le interazioni. Nessun cookie di tracciamento, nessuna dipendenza a runtime, font ospitati localmente.

Online su <https://www.albertopecchini.it> (albertopecchini.it rimanda a www).

## Avvio rapido

Richiede **Node 20.19 o superiore** (in produzione gira su Node 24) e npm.

```bash
npm install
npm run dev       # sviluppo su http://localhost:5173
npm run build     # genera dist/: pagine, sitemap.xml, robots.txt, 404.html
npm run preview   # serve dist/ in locale, come farebbe l'hosting
npm run check     # controllo di riservatezza su dist/
```

In sviluppo la pagina si ricarica da sola quando cambiano dati, template o tavole.

## Com'è fatto

```
src/data/*.js  ──►  src/templates/*.js  ──►  HTML
 (contenuti)         (funzioni che             │
                      restituiscono            ├─ dev:   reso al volo dal plugin a ogni richiesta
                      stringhe HTML)           └─ build: scritto in dist/<rotta>/index.html
```

- **`plugins/site-pages.js`** è un plugin Vite. In sviluppo intercetta le richieste HTML, carica `src/templates/routes.js` con `ssrLoadModule` e rende la pagina; in build scrive ogni rotta in `dist/`, aggiunge `404.html`, `sitemap.xml`, `robots.txt` e le miniature SVG, poi elimina il manifest di Vite. Passa l'HTML a **`plugins/responsive-images.js`**, che aggiunge `srcset`/`sizes` e scrive le versioni ridotte delle immagini (in `node_modules/.cache/ap-varianti/`).
- **I template** sono moduli ESM puri: nessun import di CSS o immagini. `src/templates/html.js` fornisce `html`, `esc` e `attrs`.
- **Vite** si occupa di `src/main.js`, `src/style.css` e dei fogli delle pagine speciali (`stile.css`, `viewer.css`, `email.css`, `aragosta.css`, `tempo.css`, `wrapped5bt.css`): finiscono in `dist/assets/` con hash nel nome.
- **`tools/privacy.mjs`** ripulisce `dist/` dai file non pubblici e controlla che non restino dati personali (social, numeri, indirizzi, luoghi). Se trova qualcosa la build si ferma.
- **`tools/catture/`** rifà gli screenshot dei siti in portfolio quando cambiano; lo richiama `.github/workflows/catture.yml`.
- **`tools/email-generator/`** contiene i moduli puri e i dati (mittenti, firme, loghi) usati dal compositore `/email/` e dal generatore da riga di comando.

## Struttura delle cartelle

```
albertopecchini.it/
├─ plugins/
│  ├─ site-pages.js        plugin Vite: rende le pagine in dev, le scrive in build
│  ├─ responsive-images.js in build: srcset, sizes e versioni ridotte delle immagini di /media/
│  └─ api-dev.js           in dev: serve le funzioni di api/
├─ api/
│  ├─ contatti.js          funzione serverless del modulo contatti (Resend + CallMeBot)
│  └─ email-ai.js          assistente IA del compositore email
├─ tools/
│  ├─ privacy.mjs          pulizia e controllo di riservatezza di dist/
│  ├─ catture/             catture dei siti nei progetti web (workflow GitHub Actions)
│  └─ email-generator/     generatore di email HTML e dati del compositore /email/
├─ public/                 servito così com'è alla radice del sito
│  ├─ favicon, og.png, site.webmanifest, .well-known/
│  ├─ live/euro/           pagina /live/euro/
│  ├─ media/               immagini: aragosta, figurine, mascotte, mockup, passioni, progetti,
│  │                       servizi, studio, tavole, tempo, web
│  └─ tempo/               copie statiche dei siti per la macchina del tempo (/tempo/)
├─ src/
│  ├─ data/                CONTENUTI: site.js, projects.js, services.js, informatica.js, method.js,
│  │                       studio.js, stack.js, tempo-libero.js, stile.js, sicurezza.js, unimore.js,
│  │                       figurine.js, mascotte.js, burattini*.js, aragosta*.js, wrapped.js, rubrica.js,
│  │                       catture.js, tempo.js e tempo/{ap,cascina}.js
│  ├─ templates/           routes.js, layout.js, html.js, components/, pages/
│  ├─ art/                 generatori SVG delle tavole segnaposto
│  ├─ client/              JavaScript del browser, un modulo per ambito
│  ├─ dwg/                 lettore di file DWG nel browser
│  ├─ gpu/                 dati per il visualizzatore WebGL 2
│  ├─ styles/              token, base, componenti, layout, pagine, fogli speciali
│  ├─ assets/email/        loghi e icone delle email
│  ├─ main.js              entry JavaScript
│  └─ style.css            entry CSS
├─ vite.config.js
├─ vercel.json             URL puliti, cache, intestazioni di sicurezza
└─ package.json
```

## Pagine generate

| Percorso | Pagina |
| --- | --- |
| `/` | Home: hero, servizi, siti in evidenza, metodo, studio, ultimi lavori |
| `/portfolio/`, `/portfolio/tecnico/`, `/portfolio/web/` | Indice con filtri e aree pubblicate |
| `/portfolio/<slug>/` | Case study dei progetti in `src/data/projects.js` |
| `/portfolio/tavole/` | Visualizzatore delle tavole vere (con `showSheets = true`) |
| `/servizi/`, `/servizi/informatica/`, `/metodo/` | Servizi, assistenza informatica, fasi del metodo |
| `/studio/`, `/cv/`, `/studio/profilo/` | Chi sono, curriculum stampabile, vecchio indirizzo del curriculum |
| `/contatti/` | Modulo di contatto, recapiti, area operativa |
| `/stile/`, `/aragosta/` | Sistema visivo e hero con l'aragosta su tavola navigabile |
| `/tempo/` | Macchina del tempo: versioni di albertopecchini.it e cascinafontana.xyz |
| `/wrapped5BT/` | Wrapped 5BT (fuori da menu, sitemap e indici) |
| `/email/` | Compositore email, strumento privato con chiave |
| `/unimore/` | Materie, blocchi ed esercizi (fuori da motori e sitemap) |
| `/privacy/`, `/cookie/`, `/crediti/`, `404.html` | Note legali, crediti, pagina non trovata |

Le rotte sono definite in `src/templates/routes.js`: ogni voce ha percorso, `title`, `description`, funzione di rendering e dati strutturati. Sitemap e robots derivano dalla stessa tabella.

## Dove si mettono le mani

| Voglio… | Apro… |
| --- | --- |
| cambiare nome, titolo, contatti, social, disponibilità, dati legali | `src/data/site.js` |
| aggiungere, togliere o modificare un progetto | `src/data/projects.js` |
| modificare servizi, pacchetti, FAQ | `src/data/services.js` |
| modificare l'assistenza informatica | `src/data/informatica.js` |
| modificare metodo, biografia, curriculum | `src/data/method.js`, `src/data/studio.js` |
| cambiare title e description di una pagina | `src/templates/routes.js` |
| cambiare colori, caratteri, spazi, raggi, animazioni | `src/styles/tokens.css` |
| rivedere privacy e cookie policy | `src/templates/pages/legal.js` |
| cambiare la struttura di una pagina | `src/templates/pages/*.js` |
| cambiare header, footer, `<head>` | `src/templates/layout.js` |

## Progetti e immagini

- In `src/data/projects.js` ci sono i progetti pubblicati, quelli dimostrativi (`showSamples: false`) e i nascosti (`NASCOSTI`).
- `showSheets = true` mostra le tavole vere in `public/media/tavole/<slug>/` (`NN.svg`, `NN.webp`, `NN-mini.webp`, `NN.pdf`, più eventuali `NN.dwg`).
- Le immagini dei progetti stanno in `public/media/progetti/`, gli screenshot dei siti in `public/media/web/` (manifesto `src/data/catture.js`, rigenerato da `tools/catture/catture.mjs`).
- Le tavole segnaposto sono SVG generati in build da `src/art/`.
- I font vengono da `@fontsource` in `node_modules` (vedi `src/styles/fonts.css`).

## Modulo contatti

`api/contatti.js` gira su Vercel (runtime Node). Variabili d'ambiente attese: `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO`, `CALLMEBOT_PHONE`, `CALLMEBOT_APIKEY`, `TURNSTILE_SECRET_KEY`. La chiave pubblica Turnstile è in `site.form.turnstileSiteKey` (`src/data/site.js`).

## Build e pubblicazione

`npm run build` produce in `dist/` le pagine, `404.html`, `sitemap.xml`, `robots.txt`, `assets/` (JS, CSS, font con hash), `art/<slug>.svg`, i file di `public/` e le versioni ridotte delle immagini.

Il progetto Vercel `albertopecchini.it` è collegato al repository GitHub con Root Directory `albertopecchini.it`, framework Vite, Node 24: ogni push su `main` produce un deploy di produzione, gli altri rami un'anteprima. `vercel.json` imposta URL puliti con barra finale, cache, intestazioni di sicurezza e CSP.

## Generatore di email e compositore online

`tools/email-generator/` trasforma appunti e file in un'email HTML autosufficiente, pronta da incollare in Yahoo, Proton o Gmail. Legge `src/styles/tokens.css` e ne ricava colori, tipografia e spazi.

```bash
npm run email:new preventivo-studio
npm run email 2026-09-18-preventivo-studio.md
```

Gli account mittente sono in `tools/email-generator/config/sender-profiles.json`, le firme in `tools/email-generator/profiles/footers.json`; istruzioni complete in [`tools/email-generator/README.md`](tools/email-generator/README.md).

La pagina `/email/` è il compositore online: usa gli stessi moduli (`src/data/rubrica.js`, `src/client/email.js`) e `api/email-ai.js` per l'assistente IA.

## Convenzioni

- Testi, commenti e nomi sono in italiano.
- Niente dati personali in chiaro nei file pubblicati: il controllo è in `tools/privacy.mjs`.
- `vercel.json`, `package.json` e `src/data/*.js` sono le fonti uniche per hosting, comandi e contenuti.

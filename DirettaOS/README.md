# Diretta OS

La regia delle sovrimpressioni per le dirette: i pezzi stanno in pagine web trasparenti da
1920 × 1080 (livelli web di Camo Studio, o sorgenti browser di OBS) e si accendono da un
pannello sul pc. Colori e caratteri di pzkko.it (il lime e il viola del podcast, `#ccff00 → #9d00ff`, il giallo e il
rosso del tema del profilo, `#ffd21a → #d81e1e`; gg sans, ABC Ginto Nord, Anton, Pricedown), oggetti presi da
`pzkko.it/public/art`. I widget sono foglietti colorati col nastro, uno per carta: follower azzurro, Red Bull arancio,
spie lilla, Adigeo verde, tasti rosa, meteo e pubblicità gialli, meme lime, «a letto fra» prugna coi numeri lime, il
nome con la pillola rossa «in diretta»; i pezzi del pc hanno ognuno la sua carta e il resoconto è lilla. Quello che
non è di carta (la puff, i «torno subito», il podcast) galleggia sopra la webcam con un contorno scuro che lo fa
leggere sul muro bianco come sulla tv.

## Installazione (Windows 10/11)

Scarica **`DirettaOS-Setup.exe`** dal pulsante della pagina <https://pzkko.it/direttaos/>, che lo prende dalle
release di GitHub (il link diretto all'ultima versione è
<https://github.com/ygpzk/AP/releases/latest/download/DirettaOS-Setup.exe>), e aprilo: copia tutto
nella tua cartella (`%LOCALAPPDATA%\Programs\Diretta OS`), crea le scorciatoie, la voce
in *App e funzionalità* e, se vuoi, l’avvio con Windows. Non serve l’amministratore.
Node.js 20+ è obbligatorio, ffmpeg è consigliato (legge la webcam: l'occhio, il monitor dal vivo, la foto della
stanza; la lente la dice Camo).

Il setup lascia anche **`DirettaOS.exe`**, il gestore con tutti i comandi:

```bat
DirettaOS.exe                 :: menu
DirettaOS.exe start           :: avvia il server in background
DirettaOS.exe open            :: apre la regia
DirettaOS.exe stop            :: chiude anche la webcam, con le buone
DirettaOS.exe restart         :: riavvio a mano (l'installer lo fa da solo)
DirettaOS.exe status          :: stato e pezzi accesi
DirettaOS.exe commands        :: tutti i comandi e gli indirizzi
DirettaOS.exe doctor          :: diagnostica
```

La guida completa, passo per passo, è in **`GUIDA-INSTALLAZIONE.md`** (e sul sito,
<https://pzkko.it/direttaos/>). Il codice dell’installer è in `installer/` e si ricompila
con `powershell -ExecutionPolicy Bypass -File installer\build.ps1`: il setup esce in `installer\build\` (con una
copia in `pzkko.it\public\direttaos\`, che resta sul pc) e, se l’app è installata, la aggiorna e la riavvia subito
con i file nuovi (`-NoInstall` per compilare soltanto). Nel setup entrano solo i file che il repository pubblica
(`build.ps1` li filtra con `.gitignore`), tranne quelli che non carica nessuno: `cam.mjs` e
`pubblico/scene/vecchie.js` con `dove-mappa.js`, `dove-osm.js` e le foto di `pubblico/scene/azienda/`. Un aggiornamento
sovrascrive solo i file del pacchetto e non cancella niente: quello che sta solo sul pc (le foto delle scene,
`pubblico/dedsec/`) resta. Il setup si pubblica a mano come release di GitHub, con il tag `direttaos-v<versione>`
(la versione è `Versione` in `installer/src/Shell.cs`): è quello che scarica il pulsante del sito.

## Come si usa

1. Il server **parte da solo all'accensione**, senza finestre: l'installer lo mette nell'avvio di Windows
   (`DirettaOS.exe autostart on|off`) e un guardiano lo rifà partire se si ferma; quello che scrive finisce in
   `diretta.log`. L'icona **Diretta OS** apre la regia, <http://localhost:2350/> (e accende il server, se è spento).
   Dalla cartella del repository, senza installare, lo fa `avvia.cmd`: accende il server con `servizio.cmd` (che lo
   rifà partire tre secondi dopo se si ferma; se c'è un'attività pianificata «Diretta OS», lancia quella) e apre la
   regia.
   L'installer, dopo un aggiornamento, **riavvia da solo** il server (anche con `--silent`); in più il server si
   accorge quando cambia un file del programma nella sua cartella (`server.mjs`, `/pubblico`, config) e si riavvia.
   La regia già aperta riceve il segnale e mostra il banner PZK **«FILE CAMBIATI»**: blocca tutto finché non premi
   **AGGIORNA ORA**, che ricarica la finestra. Le pagine dei pezzi (anche il livello web di Camo) si ricaricano da
   sole, senza banner. Per un riavvio manuale: **`DirettaOS.exe restart`** (dal repository, **`riavvia.cmd`**). Una
   copia di prova che non deve riavviarsi da sola
   si avvia con `--senza-riavvio`.
2. In Camo Studio aggiungi un livello web a tutto schermo (1920 × 1080) con
   `http://localhost:2350/o/tutto` (la pagina va a 60 fotogrammi al secondo, come la webcam che vede Discord;
   `?fps=30`, `?gpu=0` o il tasto **risparmio GPU** in regia sono la modalità risparmio). Oppure un livello per pezzo,
   anche tutti insieme: ogni pagina disegna solo il suo pezzo, sempre allo stesso posto.
3. **La regia** è l'anteprima grande, e i pezzi si toccano lì appena la apri (vedi «La regia»).
   In Camo tieni **un livello web solo**: ogni livello in più (anche invisibile, con l'opacità a zero) è un browser
   intero che gira e mangia memoria.

### Chromium per la regia locale

Chromium si installa per l'utente con `winget install --id Hibbiki.Chromium --exact`. Se c'è, la regia si apre lì, in
una finestra sua e con un profilo suo (non tocca il Chromium normale):

- l'app installata usa Chromium, altrimenti Edge, altrimenti il browser di default (profilo in `cache\finestra`);
- dal repository, `avvia.cmd` usa Chromium se c'è, altrimenti il browser di default;
- `chromium-diretta.cmd` (profilo `cache/chromium-profilo`) e `chromium-diretta-senza-gpu.cmd` (con `--disable-gpu`,
  profilo `cache/chromium-profilo-senza-gpu`) aprono la regia in Chromium, con o senza GPU.

Il livello web dentro Camo resta WebView2: Chromium non può sostituirlo. Il tasto **risparmio GPU** in regia resta il
modo per alleggerire anche quel livello.

## La regia

<http://localhost:2350/>, a colori nello stile di pzkko.it: la serranda del sito dipinta col tema del profilo (giallo
`#ffd21a` in alto, rosso `#d81e1e` in basso), i fogli bianchi col nastro, la striscia prugna e lime della scheda del
podcast, i tasti lime col bordo nero, le pillole degli stati, la cartella con una linguetta di un colore per cassetto e
i foglietti colorati del pezzo scelto (posto giallo, regolazioni azzurro, comandi verde, link arancio). Lo stile è in
`pubblico/regia/regia.css`; la pagina dei muri usa lo stesso. **Tre colonne** sul muro (l'impaginazione è in
`pubblico/regia.html`, il resto nei moduli di `pubblico/regia/`, che `regia.js` carica tutti):

1. **Il foglio dei pezzi** (a sinistra): una riga per pezzo, con la spia, il nome e la **leva** che lo manda in onda;
   sotto il nome, se è appeso a un muro, se è ritoccato o se torna quando torni. In cima quanti sono in onda, «cerca
   un pezzo», **tutti** e **nessuno**; poi i gruppi **in rete** (la vista esterna, con «collega un pc»), **il pc** e
   **giugnoh's cast**. In fondo i timbri del server, dell'occhio e di Camo, **libera la cam**, **risparmio gpu** e
   **ottimizza il pc**.
2. **In mezzo**: la **striscia** col titolo (la chiocciola, la voce a pennarello, «a letto fra», le Red Bull col +1, i
   link ai **muri** e alla **tv**, e il tasto giallo delle **impostazioni**); il **monitor**, dove i pezzi si toccano,
   con lo sfondo **dal vivo** (l'uscita di Camo) o **foto** (la foto della stanza), la **lente** (auto, 0,5x, 1,0x) e
   **annulla**; sotto, lo **schedario**, una linguetta alla volta: **torno subito**, **scene**, **giugnoh's cast**,
   **sulla tv** e **suoni**. La spia sulla linguetta dice che lì c'è qualcosa acceso.
3. **Il foglio del pezzo scelto** (a destra): il nome con la sua leva, «lascialo» (Esc) e quattro foglietti:
   - **posto**: il muro (o in aria) e, se è appeso, «si toglie se passo davanti»; **x** e **y** in pixel,
     **grandezza**, **giro** (−180…180°; doppio clic: dritto), **specchia**, **capovolgi**, **−90° / +90°**, «al suo
     posto», «grandezza giusta»; «dritto», nel titolo, toglie il giro.
   - **regolazioni**, come il pannello di Camo: ogni parametro ha la leva (spento, il cursore resta dov'è) e il cursore
     (doppio clic: neutro). **Opacità, luminosità, contrasto, saturazione, vividezza, tinta, temperatura, gamma,
     nitidezza, sfocatura**, più un **filtro** (monocromatico, seppia, negativo) e un **effetto** (ombra portata,
     bagliore lime o viola). «togli» le spegne tutte (giro e specchio restano).
   - **comandi**: quello che è solo suo (l'ora del letto, i follower, la zona della puff, il catalogo delle bandiere,
     gli argomenti del podcast, i volantini…).
   - **link per camo**: il suo indirizzo `/o/…` da copiare.
   Senza un pezzo scelto: «grandezze giuste», «tutti al loro posto» e l'elenco dei gesti sul monitor.

Le **impostazioni** sono a schede: **lente** (cosa dice Camo, e la lente forzata o insegnata a mano), **foto della
stanza** («scatta adesso»), **muri** («apri i muri»), **link** (gli indirizzi per Camo e le GIF) e **la tv del
podcast**.

Su un **monitor verticale** (da 700 × 1000 in su, più alto che largo) la regia si gira: in cima, a tutta larghezza, la
striscia, il monitor e lo schedario; sotto, uno accanto all'altro, il foglio dei pezzi e quello del pezzo scelto, che
scorrono da soli. La pagina dei muri fa lo stesso: la tela in cima, sotto le regolazioni su due colonne. Su uno schermo
stretto (un telefono) tutto va in fila e la pagina scorre.

I **nomi** in regia sono quelli dei pezzi (`NOMI` in `pubblico/pezzi.js`), gli stessi di quando sono in onda.

- **Clic** su un pezzo nel monitor (o sul nome nel foglio dei pezzi): lo scegli. Clic sul vuoto o Esc: nessuno.
  Passando col mouse sul monitor si vedono i contorni di tutti, anche di quelli nascosti nel dal vivo.
- **Trascina** per spostarlo. Un pezzo **appeso a un muro resta sul muro**, in prospettiva (passando sopra un altro
  muro ci si appende tenendo la sua grandezza vera); con **Alt** lo stacchi, e uno libero con Alt si appende al muro
  sotto. **Rotella**: grandezza; **Shift + rotella**: giro (sul muro, quello sul muro; libero, attorno al suo
  centro); gli **angoli** dello scelto si tirano; le **frecce** lo spostano di un pixel (Shift: dieci); **doppio
  clic**: torna al suo posto. **Ctrl+Z** (o «annulla») rimette com'era l'ultimo gesto, regolazioni comprese.
  Posto, grandezza e muro valgono per la lente in onda (0,5× e 1,0× hanno i loro); giro libero, specchio e
  regolazioni sono del pezzo, uguali per le due lenti.
- **Le regolazioni, come sono fatte** (`pubblico/regola.js`, `stato.regola`): rotazione e specchio stanno nelle
  proprietà CSS `rotate` e `scale` del pezzo, opacità e filtro in due variabili (`--op`, `--reg`). Luminosità,
  contrasto, saturazione, tinta e sfocatura sono filtri CSS (li compone la scheda video); gamma, nitidezza,
  temperatura e vividezza passano da un filtro SVG creato solo per chi li usa (la vividezza è una saturazione dolce,
  non quella di Camo). Niente acceso = niente filtro, niente costo. Mentre muovi un cursore la regia manda al server
  al massimo sei valori al secondo, e alle pagine arriva solo quello (evento `regola`), non tutto lo stato. Col
  **risparmio gpu** i filtri in onda non si applicano (restano opacità, giro e specchio).
- **Grandezze giuste** porta i pezzi in onda troppo grandi o troppo piccoli a una grandezza che si legge in una
  webcam dentro Discord (`GIUSTA` in `pubblico/regia/monitor.js`; «grandezza giusta» fa lo stesso col pezzo scelto):
  chi rimpicciolisce resta dov'è, chi cresce cresce solo finché non esce dallo schermo e non finisce sopra un vicino.
  Si annulla come gli altri gesti.
- **Libera la cam**: Diretta OS smette di leggere la webcam «Camo» (l'occhio, il monitor dal vivo, la foto della
  stanza), così in Camo si può cambiare profilo. Finché è libera Giugnoh non segue la testa e sul monitor c'è l'avviso
  con «riprendila». Non resta: a ogni riavvio la webcam si legge di nuovo.
- **Risparmio gpu**: toglie ombre, filtri, bagliori e livelli dalla pagina, ferma le animazioni CSS e porta il giro a
  **30 fps**; il fuoco WebGL passa al fuoco a pixel. Resta acceso anche dopo un riavvio. Le pagine già aperte lo
  prendono subito; per applicarlo al livello dentro Camo va ricaricato il livello web.
- **Ottimizza il pc**: il tasto da premere quando lagga. Fa posto alla diretta senza cambiare niente di quello che va
  in onda (vedi «Quando lagga: ottimizza il pc»); «ripristina», accanto, rimette tutto com'era.
- Il monitor è la stessa pagina di Camo, ma a 15 fotogrammi; nel dal vivo i pezzi sono nascosti e fermi (sono già
  nell'immagine di Camo), si vede solo quello che stai trascinando: per vedere bene giro e regolazioni mentre li
  cambi, passa a **foto**. Se l'immagine di Camo si ferma resta l'ultima, e un cartellino in basso sul monitor
  dice da quanto e perché (Camo chiuso, telefono staccato, o il pc che lagga); dopo otto secondi senza immagini il
  monitor torna alla foto della stanza coi pezzi.

| Pagina | Cosa mostra |
| --- | --- |
| `/o/tutto` | tutti i pezzi in una pagina sola (la più leggera) |
| `/o/cornice` | una delle **20 cornici** per il video 16:9; `?stile=1…20` la sceglie, lo stile 1 è il nastro di sempre (`cornice.gif` è la stessa cosa come immagine) |
| `/o/dedsec` | il livello **DedSec**: HUD, profiler (ESP) e i filtri presi dall'apertura di Watch Dogs 2 (intro ctOS, NetHack, maschera LED, rain, static, PAL, glitch, mamosh, intercept, hex), comandati dalla regia |
| `/cornici` | la galleria delle 20 cornici, ognuna attorno a un video 16:9 (fuori dal conteggio dei pezzi) |
| `/o/nome` | «Giugnoh» in Pricedown, il carattere del nome su Discord, **sopra la tua testa** (la segue, vedi «L'occhio»; spento «segue la testa», sta al suo posto): otto numeri in fila (onda, rimbalzo, arcobaleno, capriole, gelatina, glitch, viaggio, battito) che cambiano anche colore; `giugnoh.gif` è la stessa cosa come immagine |
| `/o/spie` | microfono, cuffie, webcam iPhone: tre lampade sul foglietto lilla, verdi e accese se vanno, rosse e lampeggianti se no, col perché su un'etichetta gialla (muto, staccato, volume 0, camo chiuso…). In alto «tutto ok» o quante non vanno; quando una smette di andare la lampada salta e il foglietto dà una scossa. Attorno al microfono una pista a puntini e un anello verde che segue la voce, con le onde quando alzi la voce |
| `/o/conto` | il conto alla rovescia verso l'ora di andare a letto (02:35, si cambia dalla regia) |
| `/o/meteo` | il tempo di adesso, da Open-Meteo, su un post-it giallo scritto a matita blu: timbro del tempo, gradi, città, minima/massima, percepiti, umidità e vento. Quando i dati cambiano, la gomma cancella le vecchie scritte e la matita blu riscrive le nuove; tre animali dei tuoi adesivi camminano sul nastro giallo sotto il foglio, reagiscono al tempo e parlano coi fumetti di carta |
| `/o/tasti` | la G413 SE col G502, oppure il DualSense, disegnati a china in stile PZK: quello che stai usando, coi tasti premuti che si accendono di fosforo |
| `/o/meme` | i 40 meme di pzkko (`pubblico/meme.js`), mescolati, coi simbolini che saltano fuori, 9 s l'uno |
| `/o/adv` | i progetti di pzkko.it (`adv` in `config.json`), mescolati, 9 s l'uno; sta sotto ai meme, così si possono tenere accesi tutti e due |
| `/o/adigeo` | «lui è Adigeo», con la freccia disegnata sul dinosauro (la punta cambia con la lente: `FRECCIA` in `pezzi.js`) |
| `/o/redbull` | le Red Bull bevute oggi, accanto alla lattina, con l'ultima di quanto tempo fa |
| `/o/social` | i follower: ci sono tutti i social di pzkko.it (`SOCIALS` in `pzkko.it/public/assets/config.js`, con le sue icone). In regia accendi quelli da mettere in onda e scrivi i numeri (senza accesso non li danno); Twitch si aggiorna anche da solo, ogni dieci minuti |
| `/o/puff` | il cartellino che segue la puff: gusto, batteria, quale pod (1–4), scritti dalla regia |
| `/o/bandiera` | una bandiera di stoffa appesa al muro dietro con lo scotch, con la luce vera della stanza: la scegli dal catalogo nella sua scheda (vedi «La bandiera») |
| `/o/cavi` | la zona cavi: una macchia scura e sfocata presa dalla foto della stanza, da mettere dietro ai monitor (vedi «La zona cavi») |
| `/o/esterna` | la webcam di un portatile sulla stessa wifi, dentro una finestra (vedi «La vista esterna») |
| `/o/volantino` | un'immagine qualsiasi caricata dalla regia, stampata su un foglio di carta, o ritagliata nella carta se è trasparente (vedi «I volantini») |
| `/o/volantino2`, `/o/volantino3`… | gli altri volantini, quanti ne vuoi: nascono dalla regia e in `/o/tutto` compaiono da soli (vedi «I volantini») |
| `/o/dovevivo` | «Dove vivo»: la casa in 3D (Babylon.js), dalle misure del CAD, con il sole, la luna, la stagione e il meteo veri, senza indirizzi (vedi «Dove vivo in 3D») |
| `/o/azienda` | «Azienda di Giugnoh»: un terminale **PZK//FARM** che visita da solo l’azienda di famiglia — uplink, origine, produzioni, raccolto, perimetro, fine. HUD, pioggia di dati, mirino e scheda del raccolto. Il nome vero e il link non compaiono mai |
| `/o/surf` | «Surf con lei»: il tramonto, l’onda, il longboard e noi due; il medaglione delle espressioni cambia ogni quattro secondi |
| `/o/legna`, `/o/pipi`, `/o/bere`, `/o/mangiare`, `/o/sistemo` | «torno subito»: le scritte in alto col tempo che passa, e sotto una scena dal vivo che copre tutta la webcam (vedi «Le scene dei torno subito») |

`/o/tasti?solo=pad` tiene sempre il controller, `?solo=tastiera` sempre la tastiera.
`/dualsense.html` è il DualSense da solo, grande.

## I suoni della regia

La linguetta **suoni** dello schedario è una soundboard: legge i file audio in `pubblico/suoni/` e ne fa un tasto per
ognuno (il nome del file, senza estensione, è l'etichetta; `_` e `-` diventano spazi). Formati: `mp3`, `wav`, `ogg`,
`m4a`, `flac`, `opus`. Basta mettere un file nella cartella e riaprire la linguetta: l'elenco si rilegge da solo.
L'audio esce dal Chromium della regia; i tre volumi sono nella scheda, «ferma i file» li interrompe.

Per farlo arrivare a Discord **senza cavi virtuali** si usa il mixer audio di Camo Studio (2.8 o più recente):

1. In Camo Studio apri **Audio** e premi **+**. Aggiungi il **Yeti** fra i microfoni e, come sorgente, l'**applicazione**
   `Chromium` (quella con la regia aperta). Se Chromium non compare, premi prima un suono dalla regia e riapri il menù:
   l'applicazione entra nell'elenco quando ha una sessione audio. Su Windows 10 l'applicazione non c'è: resta
   **System Audio**, ma prende anche l'audio della chiamata.
2. Nel **Master** tieni alti il Yeti e i suoni; il mix esce dal microfono virtuale **Camo**.
3. In Discord: **Impostazioni utente → Voce e video → Dispositivo di input = `Microfono (Camo)`**. Il Yeti non va
   scelto direttamente in Discord, altrimenti i suoni non passano.
4. Dalla regia apri **suoni** e premi un tasto: Camo mixa la voce del Yeti e il suono, Discord sente tutti e due.

I suoni di prova (`successo`, `errore`, `campanella`, `applausi`, `fanfara`, `bip`) sono generati da
`strumenti/genera-suoni.mjs`: `node strumenti/genera-suoni.mjs`. Sostituiscili con i tuoi.

La regia suona anche da sola, senza file: `pubblico/regia/audio.js` sintetizza i colpetti dell'interfaccia (tasti, leve,
cursori, scelta di un pezzo) e un effetto per ogni pezzo quando va in onda (la legna che crepita, l'acqua, le sorsate,
il trillo, l'ascia, le tre note del podcast…). I pezzi senza un effetto loro prendono due note morbide. I tre volumi
nella linguetta — **interfaccia**, **scene**, **suoni** (i file) — restano nel browser. Metti `interfaccia` a 0 se i bip
non li vuoi nella chiamata.

## Le 20 cornici e i comandi DedSec

### Le cornici

La cornice ha **venti stili** per il video in **16:9**, tutti sulla tela 1920 × 1080 e tutti di pzkko: sono fatti con le
immagini vere di `pzkko.it/public/art` (nastro di carta, nastro nero, scotch, puntine, graffette, carte, adesivi, tag,
la lumaca) e coi caratteri e i colori del sito (lime → viola, Permanent Marker, Caveat, Anton). La cornice sta sul bordo
e negli angoli, e in `/o/tutto` sta **sotto a tutti i pezzi**: ogni pezzo che arriva sul bordo la copre.

| Stili | Cosa sono |
| --- | --- |
| 1–3 | il nastro: quello di sempre (lime/viola che gira, `cornice.gif`), di carta gommata, nero con le scritte a pennarello |
| 4–6 | attaccata al muro: la foto con lo scotch, la bacheca con le puntine, il bordo spillato con le graffette |
| 7–11 | i segni: lime → viola col logo, evidenziatore, pennarello, penna blu sul quaderno, timbri di gomma |
| 12–17 | il collage: adesivi, tag, la lumaca che striscia sul bordo, foglietti colorati, ritagli di giornale, il pacco |
| 18–20 | neon, in onda (REC e angoli lime), pzk (tutto insieme) |

- In regia scegli **Cornice** nel foglio dei pezzi: il suo foglio ha lo **stile** (1…20), **prima**, **dopo**, **a caso** e il
  link alla galleria. Con la cornice scelta, `[` e `]` cambiano stile.
- `/o/cornice?stile=12` prova uno stile senza toccare la diretta; `/o/tutto?stile=12` fa lo stesso su tutti i pezzi.
  La scelta vera sta in `stato.cornice.stile` (in `stato.json`) e la usano anche le pagine di Camo; uno stile salvato
  fuori da 1…20 torna al nastro.
- `/cornici` è la galleria: tutte e 20 attorno a un video 16:9, con «prova». Le animazioni partono ferme: `riprendi le
  animazioni` le accende.
- Il collage di uno stile si costruisce una volta sola, quando lo scegli, e poi sta fermo. Si muovono solo tre cose
  piccole: la lumaca (14), il neon che sfarfalla (18) e il REC (19); il **risparmio GPU** le ferma con ombre e filtri.
- Lo stile 1 usa le quattro tele sottili di sempre e si ferma con `?fase=0…1`; `strumenti/cornice-gif.mjs` chiede
  `&stile=1`, così la GIF è sempre il nastro e non lo stile scelto.

### I comandi DedSec

Il pezzo **DedSec** (nel foglio dei pezzi, si accende come gli altri; `/o/dedsec`) è un livello a tutto schermo sopra i pezzi e sopra
la cornice. Non legge lo schermo: disegna quello che serve con canvas e CSS, quindi il video sotto resta quello di Camo.
I nomi sono gli stessi del **PZK//ARTS x DEDSEC** (il progetto Python in `pzkcode/arts`), ma qui sono comandi della regia.
Gli effetti prendono tutto dall'apertura di **Watch Dogs 2**: il ctOS 2.0 che profila la città, il profilo di Marcus
(#28134A27, crimine previsto all'82 %, «ascolta rap old school», 42 % di rischio residuo dopo la cancellazione), DedSec
che dirotta tutto, la NetHack View, la maschera a LED con le emoji. Quasi tutti si attaccano alla faccia che vede
`occhio.mjs`: con DedSec acceso e un filtro (o l'ESP) l'occhio cerca la testa anche senza Giugnoh. Senza faccia ognuno
ha il suo ripiego (la maschera, per esempio, prende tutto lo schermo).

| Comando | Cosa fa |
| --- | --- |
| **HUD** | marca PZK//ARTS + teschio, orologio, REC, barre del segnale, angoli, barcode; resta acceso anche col filtro spento |
| **ESP** | il profiler: riquadro sulla testa e la scheda bianca del ctOS accanto (PZKKO, crimine previsto, una nota che gira: Red Bull di oggi, l'ora di andare a letto…) |
| **intro ctOS** | la sequenza d'apertura, 16 secondi: boot del ctOS 2.0, 2.198.416 cittadini profilati, la tua scheda col timbro PREDICTED OFFENDER, DedSec che dirotta (teschio gigante, finestre d'errore, HELLO_WORLD), il profilo cancellato riga per riga, BACKDOOR INSTALLED. Poi si spegne da sola; ridarla la rifà da capo |
| **NetHack** | tutto schermo scuro, pavimento a griglia, 22 dispositivi collegati a te con i pacchetti che corrono, impulsi radar, uno «HACKED» ogni 0,7 s |
| **maschera LED** | occhiali a LED con le emoji (> <, X X, cuori, $ $, ?), scritte che scorrono (HACK THE PLANET), il modulatore di voce sulla bocca che va col microfono |
| **rain** | pioggia di dati che ti gira attorno e ti disegna il contorno; ogni 7,5 s si raccoglie in un teschio gigante dalla parte dove non sei |
| **hex** | dump esadecimale a tutto schermo: un'onda che azzera la memoria, un teschio fatto di DE AD 5E C0, «PROFILE WIPED» |
| **static** | blackout: tutto nero, rumore col teschio dentro, le luci che provano a tornare per un attimo |
| **PAL** | la VHS della Blume dirottata: scanline, tracking, barra che rotola, OSD PLAY / CH 03 / data, ogni tanto le barre colorate |
| **glitch** | takeover: fasce e macroblocchi neon, scritte coi canali sfasati, l'HUD che salta, finestre d'errore a cascata |
| **mamosh** | datamosh: i blocchi colano e i pixel si staccano dal bordo della tua faccia |
| **intercept** | chiamata intercettata: trascrizione che si scrive, KEYWORD, l'onda della voce, triangolazione sulla testa |
| **a caso** | pesca un filtro (non l'intro) ogni ~5 secondi finché non lo fermi |
| **spento** | pulisce il canvas; HUD ed ESP restano come li hai lasciati |

I tasti della regia sono quelli del DedSec più tre: **C** intro ctOS, **N** NetHack, **W** maschera LED, **H** HUD,
**E** ESP, **R** rain, **S** static, **P** PAL, **G** glitch, **M** mamosh, **I** intercept, **X** hex, **F** a caso,
**O** spento. Valgono da soli (con la regia in primo piano) o con **Ctrl+Alt**; non scattano mentre scrivi in un campo o
con una finestra aperta. Gli stessi comandi sono i tasti del foglio **DedSec** in regia, che mostrano anche lo stato
(`stato.dedsec`: effetto, HUD, ESP e `da`, l'ora dell'ultimo comando: è quello che fa ripartire un filtro ridato).

Il teschio è l'artwork reale del progetto `arts` (`pubblico/dedsec/skull.png`), usato come fan art; DedSec e Watch Dogs
sono marchi di Ubisoft, e per questo `pubblico/dedsec/` resta sul pc e non sta né nel repository né nel setup (senza,
l'HUD usa il teschio a pixel di `dedsec.js`). Per una copia di prova: `DIRETTA_PORTA=2351 DIRETTA_STATO=stato-prova.json node server.mjs
--senza-camo --senza-occhio --senza-sensori --senza-tv`, poi `/cornici`, `/o/cornice?stile=20&sempre=1&sfondo=1&lente=05`
e `/o/dedsec?sempre=1&effetto=intro&hud=1&esp=1&sfondo=1&lente=05` (in prova la faccia è finta e si muove da sola, e
l'intro gira in tondo).

## Leggera: 60 fotogrammi al secondo, non 164

Il monitor va a 164 Hz, e il browser (anche quello dentro Camo) ridisegnerebbe tutto 164 volte al secondo, mentre Camo
ne manda in onda al massimo 60 e il device che Discord vede da Camo è 1080p60: il livello web sta a 60, non a 164.

- **Un giro solo** (`pubblico/giro.js`) per tutto quello che si muove a mano (Giugnoh, l'anello del microfono, le
  bestioline, chi segue, i pezzi del pc, la cornice), a **60 al secondo** (`?fps=30` o il tasto **risparmio GPU** in regia;
  `?fps=15` è l'anteprima della regia, che è piccola e serve solo a prendere i pezzi). Prima misura chi deve misurare,
  poi scrive chi deve scrivere: il browser rifà l'impaginazione una volta per giro, non dopo ogni scrittura.
- **Le animazioni CSS infinite** (i pezzi che galleggiano, le tacche che girano, i pallini che pulsano) le mette in pausa
  e le fa avanzare lui, a ogni giro: anche una sola terrebbe tutta la pagina a 164 fotogrammi.
- Le ombre (`filter: drop-shadow`) stanno solo sulle cose ferme, che si disegnano una volta; quello che si muove sta in
  un livello suo, e i bagliori sono tratti larghi e trasparenti. Lo stile 1 della cornice sono quattro tele sottili, non
  uno schermo intero ridisegnato a ogni fotogramma; gli altri 19 stili sono collage fermi e non hanno un canvas da pulire. La barra
  dei meme si riempie con `transform`, non con `width`.
- **Giugnoh** non ha ombre per lettera rifatte a ogni fotogramma: il contorno è un `-webkit-text-stroke` fermo,
  disegnato una volta dalla scheda video; si animano solo il colore e un bagliore.
- **`will-change`** ce l'ha solo il pezzo in onda, non tutti i trenta (ognuno terrebbe un livello della scheda video).
- **Risparmio GPU** (tasto in regia): toglie ombre, filtri, bagliori e animazioni CSS, porta il giro a **30 fps** e
  spegne il fuoco WebGL (usa quello a pixel). È la via più veloce per abbassare la scheda video senza cambiare la
  risoluzione: la webcam resta 1080p, cala la fluidità. Resta acceso anche dopo un riavvio; per Camo va ricaricato il
  livello web.

Misurato su `/o/tutto` con lo stesso stato (Edge, RTX 3060 Ti, monitor a 164 Hz), col giro solo e a 60 contro il
disegno libero a 164: il processo della scheda video **62%** di un core invece di 128%, **~265 MB** invece di ~380; nessun
fotogramma fermo sopra i 25 ms (a 164 si arriva a 164 ms). Il pezzo più pesante, l'SSD, 12% + 12% invece di 49% + 74%.
La regia aperta: la scheda video 64% invece di 136%, la sua memoria 369 MB invece di 655.

### Quando lagga: ottimizza il pc

Il tasto **ottimizza il pc**, in fondo al foglio dei pezzi, fa posto alla diretta in due o tre secondi, senza toccare
quello che va in onda. Lo fanno `ottimizza.mjs` (quello che riguarda Diretta OS) e `ottimizza.cs`, un aiutante C#
compilato da solo in `cache/ottimizza.exe` che gira una volta ed esce:

- **la diretta in testa**: Camo Studio (col suo livello web, che è un WebView2 suo figlio), Discord e OBS passano a
  priorità «sopra il normale» e restano sui core veloci del processore; il server di Diretta OS e i suoi aiutanti
  restano sui core veloci;
- **il resto in efficienza**, come il tasto di Gestione attività: quello che pesa e non va in onda (almeno il 3% di un
  core o 300 MB) passa a priorità «sotto il normale» con EcoQoS, cioè sui core piccoli. Non tocca la finestra in primo
  piano, i giochi e quello che sta a tutto schermo, la regia, Windows, i programmi dell'audio e delle periferiche (il
  microfono passa anche da lì);
- **la RAM**: se ne resta libera meno di un quarto, svuota la memoria di lavoro dei programmi in sottofondo;
- **gli avanzi**: chiude i Chromium senza finestra accesi da più di dieci minuti (gli scatti delle pagine rimasti appesi)
  e gli aiutanti di Diretta OS rimasti senza il loro server; spegne le **copie di prova** di Diretta OS con l'azione
  `spegniti` sulla loro porta, e solo se dopo otto secondi sono ancora accese le chiude di forza, mai se leggono la webcam
  di Camo. Lo fa solo il server principale: una copia (`DIRETTA_PORTA`, `DIRETTA_STATO`) non spegne mai le altre;
- **l'ffmpeg del lettore**: se supera 700 MB in RAM o 1,2 GB di memoria sua si richiude con le buone, e si riapre da solo
  se serve.

La regia scrive sotto il tasto cosa ha fatto (la RAM libera prima e dopo, chi è in testa, i programmi più pesanti messi in
efficienza, cosa ha chiuso) e lo stesso finisce in `diretta.log`. **Ripristina** rimette priorità ed EcoQoS com'erano,
solo ai processi cambiati dal tasto (`cache/ottimizza.txt`, con pid e ora di nascita: un pid riusato non si tocca); quello
che è stato chiuso resta chiuso. Programmi in più da trattare come diretta: `"ottimizza": { "diretta": ["voicemeeter"] }`
in `config.json`. Per provarlo senza toccare niente: `DIRETTA_OTTIMIZZA_PROVA=1` (il tasto dice cosa farebbe), oppure
`cache\ottimizza.exe prova <pid del server> <cartella> <file> 1`.

### Quanto pesa

Misurato sul PC acceso, con la webcam a 60 fps:

| Chi | Quanto |
| --- | --- |
| `ffmpeg` del lettore, per l'occhio (senza l'anteprima della regia) | **10–15%** di un core, 112 MB |
| `volti.exe` (C# + Windows ML) | **3–4%**, **50–65 MB** (niente PowerShell né Add-Type) |
| `node server.mjs` | **4–5%**, 80 MB |
| `macchina.exe` (cpu, ram, dischi, app) | **~22–25 MB** (i componenti veri stanno in `macchina-info.ps1`, che poi esce) |
| `sensori.exe` (tasti, audio, controller) | **~30 MB**, ~0,8% di un core |
| livello web in Camo (la pagina) | a 60 (Discord legge 60), col contorno di Giugnoh fermo e i pezzi spenti senza livelli; `?fps=30` se vuoi risparmiare |
| **totale backend** (senza Camo) | **~22% di un core, ~310 MB** |

Perché pesa così poco:

1. **L'occhio legge a 640 × 360**, chiede i volti **4 volte al secondo** (e la puff 5), e fra una richiesta e l'altra
   la testa la segue l'immagine. Il lettore ne tiene 10 al secondo anche quando Camo manda 60 fotogrammi, e il modello
   non gira a vuoto quando la faccia non c'è. I volti girano in un `.exe` C# con Windows ML
   (`volti.cs` → `cache/volti.exe`), non in PowerShell: metà memoria e niente Add-Type a ogni avvio.
2. **La pagina va a 60**, il massimo che Discord legge; il contorno di Giugnoh è fermo e i pezzi spenti non tengono un
   livello della scheda video (vedi sotto). `?fps=30` è per quando vuoi risparmiare.
3. **Le misure del pc sono rade**: `macchina.exe` e `nvidia-smi` misurano **2** volte al secondo, lo speedtest scarica
   **15 MB ogni cinque minuti**; la foto della stanza, se non riesce, riprova fra mezz'ora. La webcam si apre e si
   chiude poco, che è anche il modo per non rischiare il driver di Camo.
4. **I moduli WMI non restano appesi.** `Get-CimInstance`, `Get-PhysicalDisk` e `Get-NetAdapter` costano ~150 MB: li
   usa `macchina-info.ps1` una volta sola e poi esce, mentre il giro è un `.exe` C# (`macchina.cs` →
   `cache/macchina.exe`) da ~22 MB.

Quello che resta da fare per rifarlo meglio: con Camo non si può leggere la webcam a 720p (espone solo 1920 × 1080;
ffmpeg a 1280 × 720 non si apre). L'alternativa è Media Foundation o un'altra virtual cam, invece di decodificare
1080p per farci un 640 × 360. Poi: far scendere la pagina a 15 fps quando niente si muove, per tornare a 60 solo durante
le animazioni; e, se serve altro margine, spostare l'inferenza dei volti su DirectML/GPU. I tre aiutanti (volti, macchina,
sensori) sono `.exe` C# da ~56, ~25 e ~30 MB; nessun PowerShell resta acceso. Il grosso del costo è però Camo stesso
(circa 740 MB e un terzo di un core per la sua pipeline), che Diretta OS non può tagliare.

### I pezzi spenti fuori dal disegno

`/o/tutto` monta tutti i pezzi. Se quelli spenti restassero trasparenti ma dipinti, il browser terrebbe **366 livelli**
della scheda video (168 MB di texture), 300 dei quali di pezzi non in onda (il quadro hardware, i titoli di coda, «Dove
vivo», surf, azienda…). In più ogni pezzo che ruota mosso dal giro (le lettere di Giugnoh, le icone delle app, la corona
di tacche) fa ricostruire al browser l'albero dei livelli a ogni fotogramma: un `transform` che cambia di rotazione, e
non solo di posto o di scala, non passa dalla via veloce. Da soli costano poco; con 366 livelli sono circa 2 ms a
fotogramma, il 13% di un core.

Per questo un pezzo spento esce dal disegno: `visibility: hidden` su `.aria`, un secondo e mezzo dopo lo spegnimento
(quando l'uscita è finita), e torna subito all'accensione. Lo stesso per la cornice e per lo sfondo dei «torno subito».
Le misure restano quelle (`visibility` non tocca l'impaginazione), quindi posti, muri e regia lavorano uguale. La
copertura dei muri è una maschera di persona in memoria (`copertura.mjs`): niente maschere da disegnare sulla tela.

Misurato su `/o/tutto` con nome, tasti, follower, Red Bull, app e wifi in onda (Chromium senza finestra, RTX 3060 Ti):

| | Spenti dipinti | Spenti fuori dal disegno |
| --- | --- | --- |
| livelli della scheda video | 366 | **63** |
| texture | 168 MB | **26 MB** |
| filo principale della pagina | 31% di un core | **16%** |
| di cui ricostruire i livelli | 13,6% | **2,1%** |

Per chi aggiunge pezzi: dentro un pezzo niente `visibility: visible` (lo farebbe disegnare anche da spento), e un
`will-change` messo su un pezzo vale solo finché è in onda.

### Discord: il massimo che legge

Dal log di Discord (`%APPDATA%\discord\logs\discord_media_rCURRENT.log`) la webcam «Camo» risulta così:

- `camera_default_max_width: 1920`, `camera_default_max_height: 1080`;
- `camera_default_all_sample_formats: ["YUY2"]` (4:2:2, non un formato compresso);
- in `%APPDATA%\Reincubate\Camo\Presets\DEFAULT.config`: `DesiredResolution` 1920 × 1080 e `DesiredFPS` 60.

Quindi il massimo che Discord può leggere da questa webcam è **1080p**, non 4K; e Camo sta già chiedendo 1080p60. Nelle
chiamate normali Discord non ha un selettore di risoluzione o fotogrammi per la webcam: negozia da solo e può trasmettere
più basso (spesso 720p, 1080p quando account, canale e rete lo permettono). Camo consiglia comunque di dare in pasto il
segnale più alto possibile: l'encoding parte da lì e la resa migliore anche se l'app trasmette a 720p.

- Il livello web resta **1920 × 1080 a 60 fps**, come il device che vede Discord; `?fps=30` è solo la modalità risparmio.
  All'avvio `diretta.log` scrive il profilo di Camo (`camo: Camo Studio … acceso, profilo …, 1920 × 1080 a 60`): se lì
  vedi altro, il profilo di Camo è sceso.
- Il 4K non serve: Discord non lo legge dalla webcam e Camo lo sconsiglia per le videochiamate.
- In un server, la qualità video del canale può essere alzata dal proprietario; in DM non c'è un selettore per la webcam.
- **Misurato** sui log WebRTC di Discord (`discord-webrtc_*`, nella stessa cartella, circa un'ora di
  chiamate): da Camo arrivano **60,0 fotogrammi al secondo a 1920 × 1080**, fissi (un solo calo in un'ora). È Discord
  che per la webcam imposta il codificatore a **1280 × 720, 30 fps al massimo, 2,5 Mbit/s** (NVENC), mentre lo schermo
  condiviso dallo stesso account va a 1440p o 1080p a 60 fps, fino a 9 Mbit/s. Le discese (896 × 504, 20 fps) le decide
  il suo controllo di qualità: nel log non c'è mai una riduzione per carico del pc (`cpu:0`). Quindi alleggerire
  Diretta OS non alza quello che Discord manda della webcam: dentro Discord, 1080p a 60 passa solo dalla condivisione
  schermo (Go Live) di una finestra che mostra la webcam.
- **Lo specchio è solo nella tua anteprima di Discord.** Discord specchia la preview locale, ma manda agli altri il
  segnale dritto: la cornice, le scritte e il livello web restano leggibili per chi guarda. Non specchiare Camo per
  «raddrizzare» quello che vedi tu: agli altri arriverebbe tutto al contrario. Per controllare l'uscita vera usa il
  monitor **dal vivo** della regia, `/api/cam.jpg`, oppure guarda da un secondo account o dispositivo.

## Resoconto del mio PC e pezzi singoli: app aperte, cpu, gpu, ram, dischi, temperatura, wi-fi

Otto pezzi a sé più il **resoconto** `/o/quadro`, ognuno col suo link, fatti per stare bene da soli (insieme vanno
sistemati a mano dalla regia). Si accendono uno per uno: «tutti» della regia non li tocca, e all'inizio sono spenti. Ognuno ha il suo colore, il **nome vero
del componente** (al massimo 20 caratteri) e solo la percentuale; non stanno mai fermi: l'anello si riempie e ci corre
sopra una scintilla, la tacca bianca è il picco degli ultimi secondi, sotto scorre la storia degli ultimi 12 secondi, e il
disegno del componente si muove con quello che fa. Sopra il 90% (85° per la temperatura) l'anello pulsa e il numero trema. Ogni componente è un foglietto PZK: carta col nastro, timbro, adesivo del componente, numero in Anton e storia su carta a quadretti.

| Pagina | Cosa mostra |
| --- | --- |
| `/o/quadro` | «Resoconto del mio PC»: otto schede automatiche e manuali con la macchina e le foto prodotto, processore, scheda video, RAM/SSD/cache, schermi/casse/TV/PC secondario, software e driver con le date, sensori live e colori. Include assorbimento stimato, ore di accensione e cache; i numeri arrivano solo quando è acceso |
| `/o/app` | le icone vere dei programmi aperti (quelli della barra delle applicazioni), in un **rettangolo fisso** di 720 × 132: più app, icone più piccole, stesso spazio. Quella in primo piano ha l'alone lime e il pallino verde di Discord, quelle ridotte a icona sono più spente. Un gioco di Steam prende la sua parte a sinistra col **logo vero** (dalla cache di Steam), «IN GIOCO» e da quanto ci giochi. `?w=400&h=300` cambia il rettangolo |
| `/o/cpu` | l'uso del processore come in Gestione attività; nel chip i 20 thread, ognuno acceso quanto lavora |
| `/o/gpu` | l'uso della scheda video (nvidia-smi), con la ventola che gira più forte col carico |
| `/o/ram` | la memoria usata; i due banchi si riempiono come bicchieri |
| `/o/ssd` | l'attività dell'SSD (la «percentuale di attività» di Gestione attività); le celle si accendono e i bit corrono |
| `/o/hdd` | l'attività del disco a piatti; il piatto gira sempre, la testina cerca quando lavora |
| `/o/temp` | la temperatura del processore (la zona termica di Windows, si legge senza amministratore), in °C; `?di=gpu` quella della scheda video |
| `/o/wifi` | la velocità del wi-fi in Mbps: uno speedtest ogni cinque minuti (Cloudflare/Hetzner/OVH, solo download, al massimo 2 s o 15 MB); il numero in mezzo è finto, oscilla attorno all'ultima misura e scivola piano verso la nuova |

I nomi li trova da solo (`Intel Core i7-12700F`, `GeForce RTX 3060 Ti`, `Micron DDR4 16 GB`, `Intel 670p 512 GB`,
`WD Elements 4 TB`, `Realtek RTL8822CE`); per cambiarli, in `config.json`: `"pc": { "nomi": { "ram": "…" } }`. Sempre
lì, sotto `pc`: `ssd` e `hdd` (il numero del disco da mostrare), `nascoste` (app da non mostrare, espressioni regolari
sul nome o sul percorso) e `giochi` (eseguibili da trattare come giochi, oltre a quelli di Steam, Epic, Riot, Battle.net…).

Si misura solo quello che serve: `macchina.exe` (cpu, ram, dischi, temperatura, app) parte quando uno di quei pezzi è
acceso **e** una pagina lo mostra, e si spegne 15 secondi dopo; lo stesso per nvidia-smi e per lo speedtest. Misura due
volte al secondo, così costa poco. I componenti veri li legge `macchina-info.ps1` una volta sola in un
processo che poi esce (i moduli CIM/Storage/NetAdapter sono grandi: ~150 MB che non restano appesi). Le icone le salva
una volta sola in `cache/app/` (resta sul pc); delle finestre non legge i titoli, solo il programma.

## Le scene

In regia le scene stanno nella linguetta **scene** dello schedario, con lo stesso nome che hanno in onda e nel loro
indirizzo: `/o/dovevivo`, `/o/azienda`, `/o/surf`. Si accendono **una alla volta**, così non si pestano; ognuna ha il
suo posto per la lente 0,5× e per la 1,0× e si sposta come tutti gli altri pezzi. Il **Resoconto del mio PC** sta
invece nel gruppo **il pc** del foglio dei pezzi e si accende da solo, come gli altri pezzi del pc; è grande anche lui,
quindi **scene e resoconto si escludono**: accendere uno spegne l'altro.

- **Dove vivo**: la casa in 3D con **Babylon.js**, i fabbricati dalle misure del CAD, la fontana, il giardino e la
  campagna, con la luce, la stagione e il meteo veri (vedi «Dove vivo in 3D», qui sotto).
- **Azienda di Giugnoh**: in **stile 100% PZK**. È un terminale **PZK//FARM**
  che si visita da solo in sei schermate — uplink, origine, produzioni, raccolto, perimetro della cascina, fine —
  con HUD lime/viola, pioggia di dati, mirino, target e la scheda del raccolto. I numeri sono quelli veri
  (63 biolche, 16 ettari, 2 operatori, sei produzioni, 24–27 settembre, 30 pannelli ≈ 60%), le foto sono quelle
  dell’azienda; il nome vero dell’azienda e il link **non compaiono mai**. Vedi «Azienda di Giugnoh, 100% PZK»,
  qui sotto.
- **Surf con lei**: l’illustrazione al tramonto è di Claude Code (con Replicate); lo zoom lento, la schiuma, gli
  spruzzi, il cuore e il medaglione in basso a destra, che alterna le espressioni illustrate di Alberto e di lei (anche
  quelle fatte con Replicate), sono di OpenCode. Sono illustrazioni, non foto ritoccate, e nessuna foto di lei passa da Replicate.
- **Resoconto del mio PC** (`/o/quadro`): una tavola a **otto schede automatiche e manuali** (8 s l'una, con
  pallini, frecce e pausa) che racconta tutto il PC: la macchina con le foto prodotto, il processore, la scheda
  video, RAM/SSD/cache, gli schermi, le casse, la TV e il PC secondario (`Pavillion`), i software e i driver con le
  date, i sensori di adesso (CPU, GPU, RAM, SSD, temperatura, ventola, VRAM, rete) e la palette dei colori.
  In più: assorbimento stimato in W/A/€-ora, ore di accensione, cache shader NVIDIA, cache del browser e di
  Windows, processi in memoria e numero di driver firmati. I dati arrivano da `macchina-info.ps1` (una volta sola)
  e da `macchina.mjs` (live, 4 volte al secondo); le foto sono in `pubblico/scene/pc/`.

File: `pubblico/scene.js` (disegno e animazione), `pubblico/scene.css`, `pubblico/scene-nomi.js` (nomi e posti),
`pubblico/scene/dove-osm.js` (solo geometrie OSM: nessun nome, indirizzo o operatore), `riferimenti/osm/mappa.osm`
(l’estratto OSM grezzo da cui sono nate le geometrie), `pubblico/scene/dove/` (la casa in 3D, vedi sotto),
`pubblico/scene/giugnoh/` (la scena PZK dell’azienda: codice, foglio, foto e marchio), `pubblico/scene/` (surf,
gli otto ritratti delle espressioni, `trattore.webp` e `ufficio.webp` fatti con Replicate),
`riferimenti/claude-lavoro/` (brief, scelte, revisione e originali di Claude). Il resoconto del PC sta in
`pubblico/pc.js` (`creaQuadro`), le foto in `pubblico/scene/pc/`, il componente vero in `macchina-info.ps1`
(`report`) e i sensori live in `macchina.mjs`; il server lo aggiunge a `PEZZI` e a `DA_SOLI`.

### Azienda di Giugnoh, 100% PZK

La scena è un terminale **PZK//FARM** a 1920 × 1080, opaco, con lo stesso
contratto delle altre scene (`crea(ctx) → { el, mostra, giro, aggiorna, comando }`). Sei schermate in un giro di 96
secondi: **00 UPLINK** (titolo, log di boot, cascina nel mirino), **01 ORIGINE** (63 biolche, 16 ettari, 2 operatori,
2007, mappa dei lotti), **02 PRODUZIONI** (sei prodotti con la stagione mese per mese e l’anteprima live),
**03 RACCOLTO** (24–27 settembre, quattro frame e mission log; la scheda si apre a tutto schermo), **04 CASCINA**
(quattro cam, fontana, viale, gelsi, tetto con 30 pannelli ≈ 60%), **05 FINE** («Il fieno è a posto»). Il resto è
HUD: marchio PZK, orologio e meteo veri, REC, barcode, nodi, pioggia di dati, scanline, mirino e target.

- Codice: `pubblico/scene/giugnoh/giugnoh.js`; foglio: `giugnoh.css`; foto e marchio: `giugnoh/foto/` e
  `giugnoh/pzk.png`. Le foto dell’azienda (senza numero civico né marca della macchina) restano sul pc: nel
  repository e nel setup ci sono solo i due adesivi di `giugnoh/foto/`, la chiocciola e il trattore. Senza le foto le
  cornici restano vuote e scure (lo stesso nella scena `sito`).
- Caricamento: `pubblico/scene.js` e `pubblico/scene/prova.html` puntano a `/scene/giugnoh/giugnoh.js`.
- Prova: `/scene/prova.html?scena=azienda&t=2&fermo&ora=22:30&data=2026-12-03`; cambiare `t` per le sei schermate.
- Dati e privacy: solo i numeri già approvati; nome vero e link dell’azienda non compaiono.

## Dove vivo in 3D

La scena è disegnata con **Babylon.js 9.37** (Apache-2.0): un pacchetto su misura di 2,2 MB in
`pubblico/scene/lib/babylon/babylon.js`, fatto con esbuild prendendo solo i pezzi che servono (niente WebGPU), più
earcut (ISC) per i muri con le aperture.

- **I fabbricati, dalle misure del CAD**: `fabbricati.js` costruisce casa e rimessa come poligoni a tinta unita, con
  le misure della pianta dei fabbricati in CAD (copia in `riferimenti/lotto/pulita.dxf`, in centimetri). Nel file i
  numeri sono quelli del CAD, portati nel telaio da `U()` e `V()`: corpo centrale 16,00 × 17,80 m col portico (tre
  arcate fra i pilastri 50 × 50, un arco per lato fino alle spalle da 70 cm), facciata sotto il portico con
  finestra–portone–finestra e sopra il piano primo aperto (nel CAD lì non c'è muro), retro con portone da 4,08 m e tre
  finestre da 3 m sopra; ali da 6,00 × 10,00 m (ovest due piani, est uno) con le finestre e le porte del CAD; rimessa
  16,00 × 10,00 m aperta verso la casa fra quattro pilastri 40 × 40, tre lunette verso i campi, tetto dalla sezione del
  CAD (colmo 5,08 m a 3,70 m dal lato casa, gronde 4,05 e 3,32 m, falde al 27,94 %). Le sagome a terra (`IMPRONTE`)
  servono anche al terreno e agli alberi. Le altezze della casa, che il CAD non ha, stanno in `ALTEZZE` (gronde
  6,5 / 5,9 / 3,6 m, solaio 3,1 m, falde a 18°).
- **Tanti poligoni, lisci**: sui tetti i **coppi veri** (la mezza ellisse del coppo e lo scalino di ogni corso, con la
  tinta che cambia da coppo a coppo) e il **colmo** a mezzo tondo; gli **archi** e le lunette a 48 lati e più, con gli
  sguinci lisci; gli spigoli e i pilastri in **mattoni a corsi** (malta chiara rientrata, giunti sfalsati, la cornice
  al solaio sull'ala ovest) e i davanzali in mattoni a coltello; i **telai** delle finestre col montante, le porte e le
  **persiane a doghe verticali** verde scuro, come nelle foto; le **grondaie** a mezzo tondo e i **pluviali** con le
  pieghe tonde e le fascette. Attorno a tutti e due i fabbricati c'è il **marciapiede** in cemento, largo 1,20 m, a
  lastre coi giunti e col bordo arrotondato; il pavimento del portico e quello della rimessa sono a filo. Sulla falda
  della rimessa verso i campi i **pannelli fotovoltaici** sono **30, dieci per tre**, in verticale (1,00 × 1,65 m), coi
  telai di alluminio sui binari. Ogni cerchio e mezzo cerchio ha tanti lati quanti ne servono perché la corda non si
  stacchi dall'arco più di 1,2 mm (`lati()` in `geo.js`): mai una linea spezzata.
- **Fuori**: la **fontana** rialzata è il rettangolo del rilievo col **mezzo tondo** su un lato lungo (raggio 2,56 m: il
  rilievo lo dà con sei punti, `contornoFontana()` trova il cerchio che ci passa meglio e lo ridisegna liscio), il
  bordo in cotto col toro, le piastrelle, lo zoccolo di cemento; in mezzo al rettangolo c'è **un getto solo**, una
  colonna d'acqua di circa 45 cm che esce dall'ugello d'ottone e ricade. Gli **aironi** sono due statue, come nelle
  foto: il **grigio** (ciuffo nero, collo chiaro, ali scure) sull'angolo dentro, dove il tondo si stacca dal lato, e il
  **bianco** (più alto, becco giallo, zampe nere) sullo spigolo lontano; corpi lisci tirati lungo curve, collo a S,
  becco a pugnale, ali chiuse, zampe con le dita, base tonda. **Attorno ai fabbricati non ci sono reti**: c'è solo
  quella lungo i campi. Poi il pergolato con la vite, il **cancello** a lance in fondo al viale, il **Landini** grigio
  (gomme tonde coi tasselli, cerchi arancioni col mozzo), i vasi di cotto.
- **Il verde, con la stagione vera**: platani del viale (corteccia chiara a chiazze), gelsi capitozzati a file sul
  prato, pioppi cipressini lungo i campi, alberelli a filari nel bosco nuovo, siepi lungo il viale e i campi. Rami veri e foglie
  a ciuffi: quante ne restano e di che colore dipende dal giorno dell'anno (a fine novembre i platani sono gialli e
  mezzi spogli, i pioppi quasi nudi, le siepi verdi; d'inverno solo rami). Le foglie cadute stanno sul prato. Entro
  90 m dalla casa gli alberi hanno il tronco tondo e i rami curvi senza giunture; più in là c'è la versione leggera,
  che a quella distanza si vede uguale.
- **La luce vera**: il sole e la luna (con la fase) per l'ora vera, ombre morbide, occlusione ambientale, cielo con le
  nuvole che vanno col vento e si chiudono col coperto, stelle, foschia della bassa. Il **meteo** del server accende
  pioggia, neve, nebbia e lampi. La sera si accendono le finestre e le lanterne accanto alle porte, con la pozza di luce
  sul marciapiede.
- **Il terreno**: una mappa dipinta in canvas (prato rasato a strisce, ghiaia del cortile e del viale, campi arati a
  novembre, strade bianche, fossi con l'acqua che specchia il cielo) e oltre la campagna fino a 3 km, a campi lunghi,
  con i filari lontani. Nessun dato geografico: tutto è in metri locali, la latitudine generica sta in `luce.js`.
- **Comandi e regia**: trascina = sposta, destro o Ctrl = ruota, rotella = zoom, doppio clic = vola lì, frecce, `N` o
  la bussola = nord in alto. La camera si scambia con la regia come `{ c: [x, y, distanza, rotta, inclinazione] }`; si
  scende fino a 6° e si vede l'orizzonte. Dopo 20 s fermi parte la visita guidata (portico, fontana, pergolato, retro,
  viale, capannone, dall'alto).
- **Gioca** (in regia e nella prova, mai in onda): il tasto mette la scena in prima persona. `WASD` o le frecce
  camminano, il mouse guarda (un clic prende il puntatore, `Esc` lo libera, un altro clic lo riprende), `Shift` corre,
  `G` esce e torna all'orbita. I muri della casa, delle due ali, della rimessa e la fontana fermano i passi; il portico
  resta camminabile. La camera di gioco viaggia con lo stesso comando delle orbite, con distanza 0:
  `{ c: [x, y, 0, rotta, inclinazione] }`, così Camo e la regia vedono la stessa camminata. La visita guidata non parte
  mentre si gioca.
- **Il peso**: i poligoni costano poco perché si fanno una volta e si copiano. I 7 324 coppi e i 116 coppi del colmo
  sono un pezzo solo copiato con le matrici (thin instances: una chiamata di disegno per tutti i tetti), in due misure:
  entro ~60 m dalla camera la mezza ellisse ha 10 lati, più in là 4. Gli alberi uguali sono copie dello stesso
  modello. I vertici uguali si saldano quando si fanno le mesh (un quadrato sono 4 vertici, non 6; un coppo 74 invece
  di 144). Le ombre si calcolano solo quando il sole si sposta (ogni 20 s) e l'occlusione usa 12 campioni. In prova
  (Chromium senza finestra, RTX 3060 Ti): circa un milione di triangoli, 2,5–2,7 ms a fotogramma con ombre, occlusione,
  bagliore e MSAA; la prima accensione dipinge le texture e costruisce tutto in circa 2,5 s (la tela compare quando è
  pronta). Spenta da un minuto, la scena butta via il contesto WebGL e libera la scheda video. Con «risparmio GPU»
  (`niente-gpu`) niente ombre, niente occlusione, niente MSAA e coppi più semplici. Senza WebGL resta la pianta del
  lotto in SVG; alla riaccensione si riprova, al massimo una volta ogni 15 s.
- **Senza GPU**: la regia aperta con `chromium-diretta-senza-gpu.cmd` fa disegnare il WebGL al Microsoft Basic
  Render Driver, cioè al processore. La scena se ne accorge (chiede a una tela minuscola chi disegna) e:
  - nel monitor **dal vivo** con l'immagine di Camo sotto (non nera: con Camo chiuso la sua camera manda fotogrammi neri)
    non disegna niente: si vede la mappa di Camo, che la disegna con la scheda video, e questa pagina fa da
    **telecomando** (il mouse funziona uguale, la camera si manda anche mentre trascini, la bussola è cliccabile dove
    sta nell'immagine). In alto c'è la scritta «Questa finestra è senza GPU: vedi la mappa di Camo, la guidi da qui»;
  - senza l'immagine di Camo (chiuso, cam libera, sfondo «foto») la disegna **piccola**: 960 × 540, senza
    ombre, occlusione, bagliore e vignetta, con i tetti lisci, pilastri, porte e persiane a blocchi, i cerchi con meno
    lati e solo gli alberi leggeri (circa 490 000 triangoli, quasi tutti di rami).
  Per provarlo: `?gl=software` nella prova fa finta di non avere la GPU.

File, tutti in `pubblico/scene/dove/`: `dove.js` (il modulo della scena: motore, materiali, luci, resa, comandi,
visita, i coppi copiati), `luce.js` (sole, luna, stagione, tavolozza), `tele.js` (le texture dipinte in canvas),
`geo.js` (muri con aperture, archi e sguinci lisci, superfici lisce a griglia, corpi lungo una curva, superfici di
rivoluzione, tubi, la saldatura dei vertici), `fabbricati.js` (casa e rimessa dal CAD, coppi, mattoni, grondaie,
marciapiede, pannelli), `edifici.js` (casa e capannone dalle foto, con le texture dipinte: non è nell'import),
`esterni.js` (fontana e aironi, pergolato, rete lungo i campi, cancello, trattore, vasi), `verde.js` (alberi e
siepi), `terra.js` (terreno vicino e lontano), `cielo.js` (la cupola), `dati.js` (il rilievo).
**Per provarla**: `/scene/prova.html?scena=dovevivo&vista=portico&ora=17:30&meteo=pioggia&tour=0` (viste: `tre`,
`alto`, `portico`, `casa`, `retro`, `fontana`, `pergolato`, `capannone`, `viale`, `campi`, `orizzonte`; `tour=1` fa
partire subito la visita; `nogl` mostra il ripiego). Il pacchetto si rifà con esbuild da un elenco di import di
`@babylonjs/core` (vedi la riga in cima a `babylon.js`).

## La vista esterna: la webcam di un portatile, in wifi

La **vista esterna** è la webcam di un altro pc della stessa rete dentro una finestra della diretta: serve,
per esempio, per mettere un portatile alla finestra dell’ufficio e avere quella vista dentro Camo, senza cavi.
Un portatile alla volta, solo video (niente microfono), niente cloud: i fotogrammi passano dal wifi al pc e
restano in memoria, l’ultimo soltanto.

### Collegarla

1. In regia, nel foglio dei pezzi, **in rete → collega un pc**. Compare solo l’indirizzo: **non c’è nessun codice**.
2. Sul portatile apri quell’indirizzo (`https://…:2371`, lo stesso della rete del pc; se il nome del pc non si
   apre, nella scheda c’è anche l’indirizzo IP). La prima volta il browser dice che la connessione non è privata:
   è il certificato fatto in casa dal pc, non un sito. **Avanzate → Procedi** (in Firefox: **Accetta il rischio
   e continua**), una volta.
3. Consenti la fotocamera. La pagina **si collega da sola**: niente codice, niente pulsanti da premere. La
   finestra si accende da sola in Camo (`/o/esterna`, dentro `/o/tutto`).
4. Dalla scheda della vista esterna puoi **spegnere/accendere**, **specchiare**, **adattare tutta** l’inquadratura,
   rinominare il portatile o **staccarlo**. Si sposta e si ingrandisce come tutti gli altri pezzi.

Sul portatile la pagina è un piccolo studio: **solo l’inquadratura e una barra di icone**, nessuna
scritta. L’ingranaggio apre le **regolazioni**, con dentro tutto quello che serve: obiettivo e cambio webcam,
messa a fuoco (automatica, continua o manuale), sfondo (nessuno, sfocato, scuro, nero), riflettori, ritocco,
filtri ed effetti, inquadratura con zoom e formato (16:9, 4:3, 1:1, 9:16), esposizione con velocità otturatore
e ISO, bilanciamento del bianco con temperatura e tinta, livello flash, luminosità, tinta, saturazione,
vividezza, contrasto, gamma e nitidezza. In più: specchia, griglia, schermo intero, torcia (se la webcam ce
l’ha), rotazione, salvataggio di un fotogramma e **fluidità** (30 fps di partenza, poi 25, 24, 20, 15, 10 o 5)
con **qualità** alta, media o bassa. Se colleghi una **seconda webcam**, l’elenco si aggiorna da solo e la
scegli da «Obiettivo»; la scelta resta anche dopo un ricaricamento.

Il collegamento **non scade** e non si stacca da solo: se il portatile si addormenta o perde la wifi,
la regia tiene l’ultimo fotogramma nell’anteprima e il collegamento resta aperto; quando i fotogrammi
tornano, la vista torna in onda da sola. Anche lo schermo del portatile resta acceso (se il browser lo
permette), così non va in blocco dopo dieci minuti. Se la regia preme **stacca**, quel portatile non rientra
da solo per cinque minuti: sulla sua pagina compare **Ricollega**. Chiudendo la scheda, il posto resta libero
per un altro portatile dopo un minuto.

### Come è fatta

- `esterna.mjs`: il server della pagina del portatile (porta **2371** di tutte le reti) e il flusso MJPEG per
  Camo. La porta si cambia in `config.json` → `esterna.porta`, o con `DIRETTA_VISTA_PORTA`; `--senza-vista`
  non la apre.
- `vista.html`, `vista.css`, `vista.js`: la pagina del portatile (collegamento automatico, anteprima,
  regolazioni della webcam). È servita **solo** da quel server: non è la regia e non può comandare niente.
- `pubblico/esterna.js`, `pubblico/esterna.css`: il pezzo `/o/esterna`, con i suoi stati (in attesa, in diretta,
  segnale perso). La finestra sta sotto agli altri pezzi, quindi le scritte e Giugnoh restano davanti.
- `pubblico/sorveglianza.js`, `pubblico/sorveglianza.css`: la scritta da telecamera di sicurezza sopra la finestra
  (data e ora in alto a sinistra, «● REC» / «SEGNALE PERSO» / «NO VIDEO» in alto a destra, «CAM 02 ESTERNO» in
  basso a destra). Prende il posto del «LIVE» e della pillola dello stato; il cartellino della luce scende in basso
  a sinistra. Un timer ogni mezzo secondo, fermo quando il pezzo è spento. Il nome si cambia in `pezzi.js`
  (`sorveglianza(creaEsterna(), { cam: 'CAM 02', dove: 'ESTERNO' })`).
- `cache/vista.pfx` e `cache/vista-cert.json`: il certificato HTTPS, fatto una volta con PowerShell. Quando
  cambia la rete, riavvia Diretta OS: il certificato si rifà con i nuovi indirizzi (e il browser chiede di
  nuovo «Procedi»). Non va nel repository.
- **L’aspetto**: la regia e i muri hanno i colori di pzkko.it (vedi «La regia»). La pagina del portatile
  (`vista.css`) è scura, prugna e viola come la scheda del podcast: il lime segna quello che è acceso, i tasti
  grandi sono quelli lime col bordo nero del sito.

### Il radar e la luce della stanza

La finestra della vista esterna è una webcam al fosforo: verde radar, con la trama, le righe di scansione e il
fascio che gira. Il verde non è fisso: la tinta si scalda con la luce calda e diventa verde-acqua con quella
fredda, e la luminosità segue il fotogramma. `esterna.js` legge la webcam in piccolo (48 × 27) una volta ogni
1,6 s e ricava il colore delle superfici illuminate, quanta luce c'è e da che parte arriva. Con quella misura
tinge i widget (pillola, LIVE, cartellino, nome) e sposta i loro riflessi e le ombre, come `bandiera.js` fa
con il muro dietro di sé; la stessa lettura compare nella finestra della vista esterna in regia («la luce della
scena: ...»).
La lettura è solo in memoria e non tocca il flusso: i fotogrammi restano 15 fps (5 da ferma).

### Se non va

| Cosa | Cosa guardare |
| --- | --- |
| La pagina del portatile non si apre | porta 2371 libera? pc e portatile sulla stessa rete? Windows Firewall: consenti Node.js sulle reti private |
| Il browser non fa accendere la webcam | l’indirizzo deve cominciare con `https://`; la prima volta «Avanzate → Procedi»; poi permesso Fotocamera |
| «La webcam è occupata» | Zoom, Teams, Discord o un’altra app la stanno usando: chiudila e riprova |
| La webcam sfarfalla sotto le luci | la pagina la chiede a 25/30 fps proprio per questo; se resta, allontanala dalle luci a LED o usa la webcam del telefono |
| La finestra dice «segnale perso» | il portatile ha chiuso la scheda, è andato in standby o ha perso la wifi; la pagina continua a riprovare da sola: quando torna, la vista torna con lei. Se hai premuto «stacca» in regia, sulla pagina del portatile c’è «Ricollega» |
| Il nome del pc non si risolve | usa l’indirizzo IP che compare sotto quello principale nella scheda |
| La porta è già in uso | cambia `esterna.porta` in `config.json` (e riavvia), oppure chiudi chi la occupa |

La webcam del portatile viaggia **a 30 fotogrammi al secondo di partenza** (si sceglie fra 30, 25, 24, 20, 15,
10 e 5 nella pagina), a **960 px di larghezza** di partenza (qualità alta 1280, media 960, bassa 640), in JPEG
dentro un flusso MJPEG: niente file su disco, niente registrazioni. La webcam viene chiesta a **30 fps** e il
portatile tiene lo schermo acceso (se il browser lo permette). Nella regia e nella scheda le foto
dell’anteprima si caricano su **due strati** e si scambiano solo quando la nuova è pronta: la finestra non
lampeggia a ogni aggiornamento. Il token nel cookie e il fatto che ci sia un solo portatile alla volta
tengono la pagina separata dalla regia: da lì non si possono leggere la webcam del pc né comandare i pezzi.

## Giugnoh's Cast: il podcast, in diretta e sulla tv

Nello schedario della regia, sotto il monitor, c'è la linguetta **giugnoh's cast**: «inizia puntata», «argomento a caso», «fine puntata»
(poi «chiudi»). Il numero della puntata cresce da solo a ogni inizio (si corregge nella scheda dell'argomento). Tutto sta
in `podcast.mjs` (lo stato `podcast`, salvato: la puntata resta in onda anche se il server riparte).

| Pagina | Cosa mostra |
| --- | --- |
| `/o/argomento` | l'argomento a caso, su un foglio col nastro: «giugnoh's cast» in Anton con l'evidenziatore e la puntata col timbro rosso, il rullo a macchina che gira forte e frena sotto la riga gialla, con le frecce a pennarello che scattano a ogni voce, lo scatto sulla voce scelta (cade grande in Anton, l'evidenziatore ci passa sopra, il foglio sobbalza, volano i pezzetti di carta), poi l'argomento col tempo che ci stai sopra |
| `/o/fine` | la fine puntata: la saracinesca di pzkko cade davanti a tutto lo schermo e risale, e dietro c'è il foglio dei saluti: «giugnoh's cast» timbrato lettera per lettera, i saluti a pennarello, quanto è durata, quanti argomenti e la puntata, gli argomenti a macchina che scorrono come i titoli di coda, la chiocciola che balla; sta al centro |
| `/tv` | **solo per la tv, 4K** (sotto) |

Tutto in stile pzk, come il sito (`pubblico/cast.css`, `pubblico/tv.css`): la carta col nastro agli angoli
(`art/roulette/carta.webp`), Anton per i titoli, il pennarello rosso per la voce, la macchina da scrivere per il resto,
l'evidenziatore giallo, il timbro, la chiocciola di `art/chiocciola` e solo i colori del muro (la carta, la china, il
giallo e il rosso del tema). Carta, caratteri e chiocciola arrivano da `pzkko.it/public`.

- L'estrazione la fa il server: mai un argomento già fatto nella puntata; rifatto entro 15 secondi, quello di prima torna
  nel cappello. Il server manda il rullo e l'ora, e ogni pagina calcola da lì dov'è (`pubblico/cast.js`): Camo, la regia
  e la tv vedono lo stesso rullo nello stesso istante, anche ricaricate a metà.
- Gli argomenti si scrivono nella scheda dell'argomento, uno per riga («salva»); «rimetti quelli di partenza» torna ai
  48 di `PRIMI` in `podcast.mjs`.
- I due pezzi si accendono dai tasti del podcast («tutti» non li tocca). Accendere «Argomento a caso» dal foglio dei pezzi ne
  estrae uno; accendere «Fine puntata» chiude la puntata.

**La tv.** È un altro apparecchio in rete, e il server delle sovrimpressioni ascolta solo su questo pc: per lei c'è un
secondo server sulla porta **2360** di tutte le reti del pc (`podcast.tvPorta` in `config.json` per cambiarla), che
serve solo la pagina della tv, i caratteri e le immagini del sito e il flusso del podcast (`/api/tv`), in sola lettura: niente
regia, niente azioni, niente webcam né foto della stanza. Il canale è **`http://<ip del pc>:2360/`** (oppure `/canale`,
che porta a `/tv`). Gli indirizzi sono in **impostazioni → la tv del podcast**; il timbro «tv» nella linguetta del
podcast diventa verde quando la tv è collegata. La prima volta, OK sul telecomando per lo schermo intero.
- **La porta è aperta solo in rete locale**: la regola del firewall «Diretta OS TV (porta 2360)» lascia passare
  `LocalSubnet`; si rifà con `strumenti/firewall-tv.ps1` (serve l'UAC). Il Wi-Fi di casa è spesso classificato «Pubblico»,
  e senza quella regola il browser della tv non arriva al pc.
- **Trova la tv e apri il canale da solo**: in **impostazioni → La tv del podcast** ci sono «trova la tv» e «apri il
  canale sulla tv». `tv.mjs` cerca la TV con Google Cast/eureka (nome e IP), poi usa il protocollo LG webOS (SSAP) per
  far aprire `/tv` nel browser. La chiave di accoppiamento resta in `cache/tv-lg-key.json`.
- Se compare «La TV non lascia comandare il browser», sul televisore va acceso **Impostazioni → Rete → LG Connect Apps**
  (una volta sola). Senza, la TV si fa trovare ma risponde `404` a tutti i comandi. Dopo il tentativo la regia riprova
  da sola ogni 20 secondi per dieci minuti: appena accendi l'opzione, il canale si apre senza premere altro.
- **Se la TV va in standby da sola**, non è l’Energy Saving: sono i timer della TV. Spegni
  **Impostazioni → Tutte le impostazioni → Generale → Sistema → Data e ora → Timer**:
  **Timer di spegnimento** (Power Off Timer), **Sleep Timer** e **Spegnimento automatico dopo 4 ore**
  (e, se c’è, **Spegnimento senza segnale**). La pagina `/tv` chiede anche la **Screen Wake Lock** al browser della TV:
  se il browser la supporta, la tv non si spegne per inattività mentre il canale è in onda; un timer impostato sul
  televisore resta però più forte.
- 4K vero: la pagina è disegnata su 3840 × 2160 e misurata in rem, che si ricalcolano sullo schermo, così il browser
  della tv usa i pixel veri del pannello. Scura di fondo: è il muro del sito di notte, la saracinesca col giallo e il
  rosso del tema sotto un velo nero all'80 % come il tema scuro di pzkko.it (la tv si vede in webcam e una tv chiara
  cambia la foto della stanza); sopra, i fogli.
- Il cartello ON AIR appeso al nastro (di cartone a podcast spento, rosso in onda; quando cambia, dondola), il foglietto
  dell'ora con la puntata e il tempo in onda, il foglio con la chiocciola e «giugnoh's cast» (la chiocciola dorme a
  podcast spento, parla in onda, balla alla fine, e si alza con la voce), le strisce gialle e rosse che ballano con la
  voce del microfono, la chiocciola che attraversa lo schermo, il nastro di carta in basso con la puntata e gli
  argomenti; lo stesso rullo e la stessa fine della diretta, in grande. JavaScript «vecchio» (`tv.js`, niente moduli
  né `?.`) e CSS senza `inset` né `rotate` da solo: il browser delle tv è spesso indietro.
- **Dritta in diretta** (impostazioni): Camo specchia la webcam, quindi la tv in diretta si legge al contrario; acceso,
  la pagina si gira e in diretta si legge dritta.
- **Sulla tv non si tocca niente**: cosa fa vedere si sceglie in regia, dalla linguetta **sulla tv** dello schedario.
  Sette schermate, a tutto schermo e quasi senza bordi, che si danno il cambio con una dissolvenza: **Podcast** (la
  puntata com'è sopra), **Logo** (il foglio con la chiocciola che parla e «giugnoh's cast»), **Ora** (le cifre in
  Anton su due cartoncini, i due punti a pennarello, il giorno sul nastro), **Giugnoh** (il nome a lettere ritagliate,
  ognuna su un pezzo di carta coi colori del muro, che ondeggiano), **Chi parla** (sul foglio, «sta parlando» a
  pennarello e il nome gigante con l'evidenziatore, che batte con la voce del microfono; i nomi restano in una lista,
  uno nuovo si scrive e Invio, «togli» lo leva), **Testo** (quello che scrivi va sulla tv mentre lo scrivi, a pennarello
  sul foglio, grande quanto ci sta, anche su più righe) e **Meteo** (Mantova in grande sul foglio: l'adesivo del tempo a
  china, i gradi, il tempo, minima, massima, percepiti e vento, con la pioggia, la neve o le stelle che cadono sul muro
  dietro). Quando la puntata parte, esce un argomento o finisce, la tv torna da sola al
  podcast. La schermata scelta resta anche dopo un riavvio (`stato.podcast.schermo`).
- **Si aggiorna da sola**: quando il server riparte o cambiano `tv.html`, `tv.css`, `tv.js` o `cast.js`, la tv si ricarica
  da sola (il server le manda una «versione»; `podcast.mjs` la controlla ogni 3 secondi).

## Non si pestano e non coprono chi è in webcam

Ogni pezzo ha un posto per ciascuna lente (`POSTI` in `pubblico/pezzi.js`), scelto sulle due
foto in `riferimenti/` (`05.jpg` e `10.jpg`): tutto sta sui bordi. Le scritte dei «torno subito» stanno in alto, fra
il meteo e le spie, e si danno il cambio. I posti spostati dalla regia
vincono su questi. Accensioni, spegnimenti e cambio di lente sono
dissolvenze e spostamenti morbidi.

## Le scene dei «torno subito»

Ogni tasto «torno subito» copre tutta la webcam con una scena dal vivo, sotto ai pezzi (`pubblico/via/`), e **spegne
da solo tutti gli altri link** (anche i pezzi del pc): resta la scena con la scritta grande al centro.
Quelli che erano accesi il server se li ricorda (`viaPrima` nello stato, salvato: anche se il server riparte a metà) e
**li riaccende quando torni**. Passare da un «torno subito» all'altro non riaccende niente; un pezzo che tocchi a mano
mentre sei via resta come l'hai messo tu; «spegni tutti» mentre sei via vuol dire che al ritorno non torna niente.
Finché sei via l'occhio si spegne e il sensore a immagine della lente non vota (la webcam fa vedere la scena, non la
stanza).

**La scritta al centro** (`scritta.js`) è viva, nello stile di pzkko.it: lettera per lettera, ognuna col suo passo, e
segue quello che succede nella scena in quel momento (la scena lo dice a ogni fotogramma).
- In alto «Giugnoh» col contorno, come il pezzo del nome, e la pillola rossa «torno subito» col pallino che batte.
- Il titolo è in Anton minuscolo, ogni lettera ritagliata e un filo storta, col contorno d'inchiostro e l'ombra piena del
  colore della scena (viola sotto il lime, rosso scuro sotto il fuoco, penna blu sotto l'acqua e la Red Bull). I colori
  sono quelli del sito: lime e viola, giallo e rosso, la penna blu, le carte colorate.
- Sotto, la riga che racconta cosa sta succedendo è a pennarello (Permanent Marker) sull'evidenziatore della scena:
  quando cambia si scrive da sinistra; se cambiano solo i numeri (i metri, i minuti, la percentuale) si aggiornano e basta.
- Il «via da» è un timbro rosso sulla carta, a doppio filo: i secondi battono, a ogni minuto il timbro sbatte di nuovo.
- Quando nella scena succede qualcosa un **timbro** sbatte su un angolo del titolo (una volta a destra in alto, una a
  sinistra in basso), coi tratti di pennarello attorno e il titolo che prende il colpo; dopo un paio di secondi si stacca
  e cade. Rosso di norma, verde quando qualcosa è fatto, viola al telefono.
- Le cose che volano hanno il contorno d'inchiostro come gli oggetti di pzkko: coriandoli di carta, stelline a quattro
  punte, bolle, archi della voce a pennarello.
- Entrano a onda, ognuna a modo suo; quando torni si strappano dal muro: si staccano storte e cadono girando, a onda da
  sinistra, insieme a «Giugnoh», alla riga e al timbro, prima che la scena sparisca.

Scena per scena:
- stufa: dal rosso al giallo del tema fino alla carta, con l'ombra rosso scuro; entrano timbrate dal centro verso i
  lati, sfarfallano, le scintille salgono; quando cade un ciocco la scritta sobbalza, si accende, schizzano scintille e
  sbatte il timbro «+1 ciocco» («dentro il ciocco!», «ciocco n. 2 dentro!», «crepita…», «fuori 4°, qui si sta bene»);
- pipì: lime e giallo con l'ombra viola, sull'evidenziatore lime; arrivano di corsa da sinistra, saltellano
  («scappa!!»), si guardano attorno («nessuno guarda?»), poi ondeggiano rilassate («psssss…», «ahhh…» con la scritta
  che si abbassa), «fatto!» con le stelline e il timbro verde; sul ceppo respirano, di notte le lucciole lime ci girano
  attorno e accendono le lettere, di giorno cadono le foglie della stagione, con la pioggia le gocce schizzano sulle lettere;
- bere / mangiare: azzurro con l'ombra blu (bere), arancio e giallo con l'ombra rossa (mangiare); cadono dall'alto e si
  attaccano come adesivi; camminano a passi con l'omino («verso casa, 28 m»), il frigo le illumina di freddo («meh,
  niente»), «ho trovato i tortelli di zucca!» coi coriandoli e il timbro «trovato!», il microonde le fa vibrare (timbro
  «ding!»), a tavola masticano con le briciole (o ondeggiano come un bicchiere, con le bollicine) e il vapore se è caldo;
- postazione: l'RGB del pc nei colori di pzkko (lime, giallo, arancio, rosa, lilla, azzurro) che gira, più veloce sul pc
  e sulle luci; camminando le lettere si stortano, nel lavoro tornano dritte una a una con lo scatto e i pixel, e il
  timbro verde dice cosa è a posto («ok!», «dritta!», «rgb!»); pendono coi cavi, si battono come la tastiera, «mi
  vedete?» le storce;
- Red Bull: argento e azzurro con l'ombra blu, sull'evidenziatore giallo; i timbri «presa!», «psst!» e «carico!»; dopo
  il sorso alla scritta spuntano le ali (bianche, sbattono, cadono le piume), si alza e resta su, carica, tremolando e
  lampeggiando di giallo; «è la numero 3 di oggi»;
- telefono: lime con l'ombra viola, sull'evidenziatore lilla; squilla (vibrano a scatti, timbro «drin!»), poi quando
  parla saltano come un equalizzatore con gli archi della voce, quando ascolta stanno quiete e annuiscono a ogni «mh
  mh», quando ride si piegano (timbro «ahah!»); «in chiamata da 3:12»;
- legna: legno chiaro con l'ombra marrone, sull'evidenziatore arancio; mentre alza l'ascia si tirano su in tensione, al
  colpo la scritta si spacca a metà (sinistra a sinistra, destra a destra), lampeggia di giallo e si richiude, con le
  schegge e il timbro «toc!» o «crac!» («bloccata!» quando l'ascia resta piantata); «ciocchi spaccati: 7»;
- riavvio: lime con l'ombra viola; si spegne con lo schermo (si schiaccia in una riga bianca), si riscrive a macchina
  col cursore nel BIOS, si riempie di lime con la percentuale dell'aggiornamento (e al 99% freme; finito, il timbro
  verde «1 di 3»), salta a ogni tasto della password (timbro «ok!»), va in pezzi col glitch in rosso, lime, lilla e
  bianco e col timbro «errore».
Sta al centro dello schermo; se la sposti dalla regia resta dove la metti (doppio clic: torna al centro). Le lettere si
costruiscono solo quando il tasto si accende e si smontano quando sono cadute: spente non costano niente. I titoli
stanno in `scritta.js` (`TITOLI`), e da lì li prende `pezzi.js`.

- **Legna nella stufa** (`fuoco.js`): il fuoco vero dal vetro di una stufa di ghisa, calcolato dalla scheda video
  (WebGL): fiamme, ciocchi con le crepe accese, brace, scintille. Al primo secondo cade dentro un ciocco nuovo e la
  fiamma si alza; poi uno ogni 50 secondi. Senza WebGL c'è un fuoco a pixel più semplice.
- **Pipì** (`bosco.js`): l'omino arriva di corsa nel bosco, controlla che nessuno guardi, la fa contro l'albero grande
  (si vede appena), poi si siede sul ceppo a guardare il cielo e le lucciole lime.
- **Qualcosa da mangiare / da bere** (`casa.js`), tutto in due minuti: esce dall'ufficio, fa i 50 metri fino a casa
  (1,4 m al secondo, con i metri che mancano sopra la testa) tra i pioppi, il campanile, la barchessa, l'orto e il
  trattore; dentro cerca nel frigo, nel pensile, nello sportello in basso, trova qualcosa e si siede a mangiare o a
  bere. Quello che trova è un oggetto vero di pzkko, secondo l'ora (il cornetto la mattina, i tortelli a pranzo e a
  cena, la sbrisolona a merenda, il ramen di notte; da bere pzk-kola, estathé o una lattina), e va nel microonde se va
  scaldato. Dopo i due minuti resta lì a mangiare.
- **Sistemo la postazione** (`postazione.js`): la stanza in pixel art (il mobile con la TV e il casco, il cono col
  peluche, l'orologio dorato, la cassetta verde, il microfono bianco) con la scrivania in mezzo, il PC da gaming e i due
  schermi. L'omino ci gira attorno senza fermarsi: schermi storti, cavi sotto la scrivania, i colori del PC e delle luci,
  la sedia, «mi vedete?» con la scena che si storce. Sullo schermo di destra c'è la scena stessa, piccola.
- **Una Red Bull** (`casa.js`, la stessa strada fino a casa): in cucina sa dov'è. Dritto al frigo (la fila di lattine
  blu), la lattina di pzkko con l'ala, «PSST!», un sorso lungo a testa in su, «CARICO!» e gli spuntano le ali (si alza
  da terra); poi al tavolo. **Quando torni il contatore «Red Bull di oggi» fa +1 da solo** (se sei stato via almeno 8
  secondi: un tasto premuto per sbaglio non conta).
- **Al telefono** (`telefono.js`): l'aia davanti a casa (la porta verde, la tettoia, la panchina, la bici, il gatto nero
  sullo scalino, i pioppi e il campanile). Esce col telefono che squilla, «PRONTO?», poi avanti e indietro sulla ghiaia
  parlando e ascoltando, si ferma a gesticolare, si siede sulla panchina, ride, annuisce; le battute sono scelte col
  seme. Di sera le finestre e il lampione accesi e il telefono che gli illumina la faccia; col freddo il fiato; con la
  pioggia cammina sotto la tettoia.
- **Spacco la legna** (`spacco.js`): la barchessa coi pilastri di mattoni e i due archi (la legna vecchia, la catasta che
  cresce), il ceppo davanti, la campagna a destra. Un ciocco alla volta: lo prende dal mucchio, lo mette sul ceppo, alza
  l'ascia… «TOC!», le metà volano, le schegge restano per terra, le metà finiscono sulla catasta. Ogni tanto l'ascia
  resta piantata («BLOCCATA!» e lo sbatte di nuovo), ogni tanto «PFF»; pioggia e neve cadono fuori, non sotto il portico.
- **Riavvio il pc** (`riavvio.js`): lo schermo del pc, a pixel, come un vecchio monitor. Si spegne, il BIOS di pzkko
  (conta la memoria), la lumaca di pzkko con la rotellina, l'aggiornamento che corre, rallenta, salta e si pianta al 99%,
  il login con il cielo di adesso, l'ora vera e la tua faccia a pixel, il desktop che apre le app… poi «:(» e si riavvia
  di nuovo (e l'aggiornamento dopo è «2 di 3», poi «3 di 3», poi «4 di 3»). Le cose dello schermo stanno sopra e sotto
  la scritta, non dietro.

Le scene fuori hanno **il cielo di adesso**: il sole e la luna sopra Mantova calcolati per l'ora vera (con la fase
della luna), le stelle di notte, il tramonto; **il tempo che fa** (pioggia, neve, nebbia, nuvole, dal meteo o dalla
prova del meteo in regia); **la stagione** (le foglie d'autunno che cadono, i rami nudi d'inverno) e, quando fa freddo,
il fiato e il fumo del camino. L'omino sei tu in pixel art (capelli castani, maglione grigio scuro con la zip, jeans,
scarpe bianche: `omino.js`), con il contorno scuro come gli oggetti di pzkko; le scene a pixel si disegnano a 480 × 270
(dentro casa e in postazione a 240 × 135) e il browser le ingrandisce senza sfumare. I fumetti sono foglietti di pzkko
col bordo d'inchiostro: crema quando parla, gialli con l'inchiostro rosso quando esclama («TOC!», «DING!»), lilla quando
chiede, rosa col cuore. Il nome di quello che trova in cucina è a pennarello sull'evidenziatore giallo. Il tempo della
scena parte da quando premi il tasto, e le cose a caso hanno quel momento come seme: regia e Camo, anche ricaricati a
metà, vedono la stessa scena. **Per provarle** senza essere via: `/via/prova.html?scena=bosco&ora=22:30&meteo=nebbia&gradi=4&t=20`
(`scena` = `fuoco`, `bosco`, `casa-mangiare`, `casa-bere`, `casa-redbull`, `telefono`, `spacco`, `postazione`, `riavvio`; `fermo` la tiene ferma; `foglio=12&passo=4`
fa vedere 12 momenti insieme; `scritta` mette sopra la scritta al centro, come in onda, e `torna=8` la fa cadere dopo 8
secondi).

## La webcam «Camo»: una lettura alla volta, chiusa con le buone

Il driver di Camo, **`camodriver.sys`** (4.70.1.13063), manda il PC in **schermata blu** (0x50
PAGE_FAULT_IN_NONPAGED_AREA, sempre allo stesso punto, +0x2813): scrive oltre la fine di un suo blocco di memoria quando
la sua webcam viene aperta da un secondo programma mentre altri la leggono, o chiusa di colpo e riaperta subito. Per
questo la webcam la apre solo **il lettore** (`lettore.mjs`):
- **un solo ffmpeg di Diretta OS**, che dalla stessa apertura dà a tutti quello che serve: i fotogrammi 640 × 360 per
  l'occhio e l'anteprima 1280 × 720 per il monitor dal vivo e la foto della stanza. La lente non apre la webcam: la
  dice Camo nei suoi file (`camo.mjs`, vedi «I sensori»);
- si accende solo se qualcuno lo vuole (l'occhio, il monitor dal vivo, una foto della stanza) e resta acceso ancora
  20 secondi dopo: chiudere e riaprire la regia non apre e chiude la webcam ogni volta;
- si chiude **con le buone**: «q» a ffmpeg, che chiude la webcam ed esce da solo. Di forza solo se dopo 5 secondi è
  ancora lì;
- fra una chiusura e la riapertura passano **almeno 3 secondi** (8 dopo l'accensione del server);
- `riavvia.cmd` prima chiede al server di chiudersi da solo (azione `spegniti`: chiude la webcam con le buone, poi esce);
  solo se dopo 12 secondi è ancora acceso lo chiude di forza.
**Nelle prove non si apre mai la webcam vera**: `--senza-camo` la lascia stare (anche l'occhio), con
`DIRETTA_OCCHIO_PROVA=<video>` l'occhio e la foto leggono il video. Se cambi profilo in Camo, prima «libera la cam».

## L'occhio: Giugnoh sopra la testa, la puff

`occhio.mjs` legge la webcam virtuale «Camo» 10 volte al secondo a **640 × 360**, **solo quando serve**: Giugnoh acceso
con «segue la testa», la puff accesa e già insegnata, o l'anteprima dal vivo aperta in regia. Spento tutto, si spegne.
Per non perdere tempo: il lettore prende una foto ogni tre (o ogni sei, se Camo manda 60), il buffer della webcam
è piccolo (se resta indietro butta le foto vecchie invece di accodarle), e manda alle pagine anche l'ora della foto.
Le foto si diradano con il filtro `select` di ffmpeg, che ne prende una solo se dall'ultima presa è passato abbastanza
tempo, e mai con `fps`: quando Camo si ferma qualche secondo e riparte, `fps` rifà in un colpo tutti i fotogrammi del buco,
copiati. Su un video con due minuti di buco fa 3720 JPEG e 1240 foto dell'occhio per 120 vere, con 6 GB di memoria; in
diretta, con `fps`, l'ffmpeg del lettore arriva a 10 GB e finisce la RAM del pc. Con `select` le stesse prove fanno
120 + 40 foto e 290 MB.
Il modello dei volti gira **quattro volte al secondo**, non a ogni foto: in mezzo la testa la segue l'immagine
(`seguiTesta`), che costa quasi niente. L'anteprima della regia riceve un JPEG 1280 × 720 fino a 30 volte al secondo
(`lettore.mjs`): si vede nel monitor, non va in onda.

- **La testa.** `volti.cs` fa girare Ultra-Light Face Detector (`modelli/volti-rfb-320.onnx`) con Windows ML, che c'è
  già in Windows 10: vede la faccia anche girata, inclinata o che guarda giù sulla tastiera (il riconoscimento dei volti
  di Windows vede solo quelle dritte). È un piccolo `.exe` compilato una volta con `csc` in `cache/volti.exe`; `volti.ps1`
  resta solo come ripiego se `csc` non c'è. Guarda un ritaglio attorno a dov'era la testa; se l'ha persa, la foto intera. Se
  per un attimo non la trova segue il pezzo d'immagine dell'ultima volta, ma non si attacca mai a un pezzo di muro.
  Giugnoh si centra sopra le cuffie; se lo trascini (o lo ingrandisci) mentre segue, resta lì rispetto alla testa.
- **Senza ritardo.** Quando ti muovi, i pezzi che seguono vanno dove sei adesso, non dove eri nella foto: la velocità per
  il tempo passato dalla foto, più 80 ms per Camo (`ANTICIPO` in `pubblico/pezzi.js`). Poi ci arrivano morbidi: svelti
  quando sono lontani, piano quando sono vicini (così da fermo non tremano). Sotto i 60 px al secondo non vanno avanti:
  è il tremolio del riconoscimento. Senza l'anticipo resterebbero indietro di circa 0,3 s; se ti fermi di colpo vanno
  un filo oltre e tornano (con meno `ANTICIPO` meno oltre, ma più ritardo).
- **La puff.** In regia «disegna la zona della puff» e un rettangolo sull'anteprima dal vivo, **solo sul pezzo di
  tavolo dove la appoggi** (una zona per lente): l'occhio cerca solo lì, e il colore lo prende da solo da quello che
  c'è dentro (mette da parte il colore del tavolo, poi prende la macchia piena che sta da sola). Fuori dalla zona
  hanno dell'azzurro anche la tastiera accesa, la luce del microfono e la felpa illuminata dal monitor: per questo la
  zona deve essere stretta. Il quadratino in regia è il colore imparato. «O cliccala» lo insegna col clic, come
  ripiego. Se la prendi in mano il cartellino resta dov'era, più tenue; quando non ce l'hai, spegni il pezzo «Puff».
  Il cartellino sta dalla parte della puff lontana dalla testa, e mai sopra la faccia.
- **La copertura.** Quando un pezzo acceso è appeso a un muro «dietro di me», l'occhio segmenta la persona con
  **PP-HumanSeg Mobile** (`copertura.mjs`, `persone.cs`, 192 × 192, Apache 2.0): se la sagoma tocca il riquadro, il
  pezzo si nasconde per un attimo, come se ci fosse passato davanti. Vede persona, mani e busto interi, non solo il
  bordo del riquadro; i pezzi in sovrimpressione vengono riempiti prima di segmentare, così una persona dentro una tv o
  un meme non conta. Ogni pezzo ha la sua casella in regia e nei muri per restare sempre davanti.
  Dettagli in «Il passaggio davanti ai muri».
- **La maschera.** Le pagine di Camo dicono al server ogni due secondi dove stanno disegnando: lì l'occhio non cerca e
  non impara (le nostre scritte lime, il «?» azzurro di un'immagine). Senza, imparerebbe il lime della scritta accanto
  alla puff e inseguirebbe «Adigeo».
- L'immagine di Camo **ha già sopra le sovrimpressioni**: per questo l'anteprima dal vivo della regia nasconde i pezzi
  (li vedi nell'immagine; si vede solo quello che stai trascinando, e intanto i loro movimenti sono fermi, così la regia
  resta leggera, e così le scene dei «torno subito»).
- **L'anteprima dal vivo** chiede la foto dopo l'ultima che ha (`/api/cam.jpg?dopo=n`): il server, che le foto le tiene
  in memoria, gliela manda appena c'è, e lei la richiede subito. Niente domande a vuoto, niente file su disco. Se le foto
  non arrivano tiene l'ultima e la regia lo dice con un cartellino (`window.__vivo` nella pagina del monitor); dopo otto
  secondi torna alla foto della stanza.
- Costo: ffmpeg più il modello, pochi ms per foto; la regia scrive quante foto al secondo fa e quanto ci mette.
- **La testa**: il modello dei volti prende per faccia anche il logo di Discord fra le app appese sulla tv. Per questo
  i volti dentro un pezzo in sovrimpressione non valgono, ogni due secondi l'occhio riguarda tutta la foto (la faccia
  più grande sei tu), e una faccia piccola e lontana non ti sostituisce nell'attimo in cui guardi giù.

## La foto della stanza, senza i pezzi

Lo sfondo «foto» del monitor, la pagina dei muri, la luce sui muri e la copertura usano una foto della
stanza per lente (`riferimenti/05.jpg` e `10.jpg`): un fotogramma vero di «Camo», l'anteprima 1280 × 720 del lettore
riportata a 1920 × 1080 da `foto.mjs`. L'inquadratura cambia ogni giorno, quindi:

- **«scatta adesso»** (in regia, impostazioni → foto della stanza, o nei muri) fa la foto da capo per la lente in
  onda e **cancella quella di prima**.
  Nell'immagine di Camo ci sono i pezzi: per questo, mentre scatta, il server dice a tutte le pagine di non disegnare
  niente (evento `nascondi`) e i pezzi spariscono per un secondo o due, **anche in diretta**; se il server tacesse,
  tornano da soli dopo 12 secondi. Non controlla che somigli alla foto vecchia: la lente è quella in onda (se Camo
  dice quella sbagliata, forzala in regia prima di scattare). In più, quando la fai tu, ne tiene una copia
  `05-inizio.jpg` / `10-inizio.jpg`: se l'hai scattata con la stanza vuota, la copertura dei muri la usa come
  riferimento per riempire i pezzi e scartare le persone ferme sullo sfondo; il rinnovo automatico non la cambia.
  Non è obbligatoria: senza, la copertura segmenta lo stesso e riempie i pezzi col colore del bordo.
- **Da sola, ogni mezz'ora**, la rifà solo se l'inquadratura è ancora quella (somiglia alla sua foto almeno 0,7 e più
  che all'altra lente): lì dove ci sono i pezzi tiene la foto di prima, sfumata, così in diretta non sparisce niente. Se
  l'inquadratura è cambiata non la fa, e la regia (e i muri) dicono di scattarla.

Non la fa quando sei via o con Camo senza telefono; da sola, nemmeno con la lente cambiata da meno di un minuto.

I due modelli non stanno nel repository né nel setup: li scarica `DirettaOS.exe extra`, dai loro indirizzi.

Il modello dei volti è `version-RFB-320.onnx` di
<https://github.com/Linzaer/Ultra-Light-Fast-Generic-Face-Detector-1MB> (licenza MIT), in `models/onnx/`, salvato come
`modelli/volti-rfb-320.onnx`. Senza, Giugnoh resta al suo posto e la puff funziona lo stesso.

Il modello delle persone è **PP-HumanSeg Mobile** (PaddleSeg / OpenCV Zoo, Apache 2.0,
<https://github.com/PaddlePaddle/PaddleSeg/tree/release/2.10/contrib/PP-HumanSeg>), scaricato da
<https://huggingface.co/opencv/human_segmentation_pphumanseg/resolve/main/human_segmentation_pphumanseg_2023mar.onnx> e
salvato come `modelli/persone/pphumanseg-192.onnx` (ingresso e uscita in `modelli/persone/LEGGIMI.md`): 192 × 192,
due classi (fondo, persona), 6,2 MB, mIoU 91,64%. Lo fa girare `persone.cs` con Windows ML (DirectX, circa 10 ms a
fotogramma; se la GPU non c'è, CPU, circa 130 ms). Senza, i muri «dietro di me» restano normali e i pezzi non si
tolgono.

## I muri: i pezzi appesi alle pareti, in prospettiva

<http://localhost:2350/muri.html> (dalla regia: «muri» nella striscia in cima, o impostazioni → muri → «apri i muri»). Ha lo
stesso aspetto della regia: i comandi nella colonna a sinistra, la tela grande a destra, in alto la lente, foto / dal
vivo, «annulla», «nuovo muro» e «4 angoli». I pezzi già appesi si spostano anche
direttamente dall'anteprima della regia; qui si segnano le pareti. Sulla foto della stanza di una lente si segnano le
pareti e ci si appendono i pezzi: in onda, nei soliti link di Camo, quei pezzi stanno sul muro come se ci fossero
attaccati (la tela resta 1920 × 1080 trasparente, cambia solo il transform del pezzo).

- **Un muro nuovo** si disegna con un trascinamento: premi «nuovo muro» e trascina un rettangolo sul muro. La prospettiva
  della stanza (le fughe delle pareti già segnate, o le righe dritte della foto) completa il quadrilatero mentre lo
  disegni; <kbd>tab</kbd> cambia la parete, <kbd>alt</kbd> lascia il rettangolo libero. Dopo, gli angoli si trascinano
  come sempre. «4 angoli» fa il disegno a mano: il magnete prende gli spigoli delle righe e gli angoli degli altri muri.
- **La prospettiva della stanza** si legge dalle pareti già segnate (`pubblico/muri-prospettiva.js`): ogni muro dà il
  punto di fuga orizzontale e quello verticale, i muri paralleli si raggruppano, e la focale ricava la direzione
  perpendicolare. Dalla foto arrivano anche righe e punti di fuga (`pubblico/muri-prospettiva-nucleo.js`, in un worker):
  si vedono in ciano, quelli delle pareti in giallo. «raddrizza il muro» (Ctrl+R) rimette il muro scelto sulla sua
  prospettiva; «usa l'obiettivo» prende il campo visivo stimato dalla foto.
- Dal campo visivo della lente (`F_LENTE` in `pubblico/muri.js`: 0,5× ≈ 106°, 1,0× ≈ 67°; si corregge a mano, con «stima
  dai muri» o con la foto) e dai 4 punti si ricava com'è girato il muro rispetto al telefono. Manca solo quanto è
  lontano: si scrive la distanza (o l'altezza vera del muro). Due muri con un angolo nello stesso punto si attaccano, e
  la distanza dell'altro la calcola da solo.
- **Un pezzo sul muro** ha una grandezza vera (millimetri di muro per pixel del pezzo): più piccolo dove il muro scappa
  via, più grande dove è vicino; portato su un muro più vicino diventa più grande. Si trascina da un muro all'altro, la
  rotella lo ingrandisce, Shift + rotella lo gira sul muro, doppio clic lo stacca (torna al suo posto in aria). Prende la
  **luce** della stanza (più scuro dove il muro è in ombra nella foto, «luce della stanza») e un filo di **sfocatura**
  quando è lontano («sfocatura lontano»).
- I muri sono per lente (`stato.json` → `muri`), e i pezzi appesi li seguono: dopo aver cambiato inquadratura, scatta la
  foto e riporta i muri sulle pareti (Shift + trascina li sposta tutti, Shift + rotella li ingrandisce, Ctrl + rotella li
  gira, poi gli angoli uno per uno). La pagina lo ricorda quando la foto è più nuova dei muri. Ctrl+Z annulla.
- Non va sui muri: la cornice e la puff. Giugnoh sul muro smette di seguire la testa.
- **«dietro di me»**: ogni muro ha la sua casella nella pagina dei muri (accesa di partenza), e ogni pezzo appeso ha la
  sua («si toglie se passo davanti»). Quello che ci è appeso si nasconde quando la sagoma di una persona gli passa
  davanti: la trova PP-HumanSeg Mobile (vedi «Il passaggio davanti ai muri»). Spegni la casella sul muro (o sul
  singolo pezzo) per lasciarlo sempre davanti.

## Il passaggio davanti ai muri

La casella **«dietro di me»** di un muro mette i pezzi che ci sono appesi nello strato sotto agli altri (`.strato-muri`
in `pubblico/pezzi.js`): la finestra della vista esterna sulla tv, il meteo, la bandiera, i pezzi del pc. Quando una
persona passa davanti a un pezzo — tu, una mano, un braccio — il pezzo si nasconde per un attimo e sotto si vede la
webcam vera. La sagoma la trova **PP-HumanSeg Mobile** (`copertura.mjs` → `persone.cs`), non il colore del bordo.

- **La sagoma.** `copertura.mjs` manda al modello un fotogramma 640 × 360 alla volta (al massimo uno ogni 85 ms) e
  riceve una maschera 192 × 192: 0 fondo, 255 persona. Con DirectX una foto costa circa 10 ms; se la GPU non c'è,
  la CPU ne costa circa 130 e l'occhio salta qualche fotogramma invece di accodarlo. Il modello parte solo quando
  c'è un pezzo acceso appeso a un muro «dietro di me», nella lente in onda, e si spegne dopo 15 secondi che non serve.
- **Cosa conta.** Il modello trova le macchie di persona, non i singoli pixel del bordo: una mano o il busto al centro
  di un pezzo grande non scappano. Le macchie si chiudono in un inviluppo convesso, così un pezzo coperto a metà
  (testa sopra, gambe sotto) resta coperto anche nel buco centrale. La sagoma viene portata avanti di 0,25 s con la
  velocità: la webcam arriva un attimo dopo il movimento.
- **I pezzi in sovrimpressione non sono persone.** Prima di segmentare, i riquadri dei pezzi vengono riempiti: con la
  foto di inizio se l'hai scattata con la stanza vuota, altrimenti col colore medio del bordo. Dentro una tv, un meme o
  la vista esterna non c'è una persona vera da inseguire. Se c'è la foto di inizio, una persona ferma sullo sfondo
  (un poster, una foto appesa) viene scartata perché non è cambiata rispetto a quella; la faccia vera, se c'è, passa
  lo stesso.
- **La faccia.** Se Giugnoh segue già la testa, la faccia è quella; se no, l'occhio la cerca due volte al secondo
  apposta per la copertura. Una faccia dentro un pezzo in sovrimpressione non vale (è disegnata). La faccia serve a
  dire quale sagoma è la tua e a chiudere il busto quando il modello vede solo la testa sopra un pezzo.
- **La casella sul pezzo.** Oltre alla casella del muro, ogni pezzo appeso ha la sua: **«si toglie se passo davanti»**
  (nei muri e, in regia, nel foglietto **posto** del pezzo scelto). Toglila su quello che vuoi sempre davanti — per
  esempio i follower o una finestra che non deve sparire. Spenta sul muro, nessuno dei suoi pezzi si toglie.
- **Si accende da solo** solo quando serve: un pezzo acceso appeso a un muro con «dietro di me», nella lente in onda.
  Se spegni il pezzo, o togli la casella, l'occhio non guarda più. Costa una maschera per fotogramma, non un anello di
  pixel per ogni pezzo: con la GPU è quasi gratis, con la CPU si sente.
- **Se l'occhio tace** (webcam libera, «torno subito», server appena riavviato), la pagina rimette davanti tutti i pezzi
  dopo 1,8 secondi: meglio un pezzo davanti che uno nascosto per sbaglio. La copertura è per la lente in onda: cambiando
  lente riparte con l'altra.
- **Non è un ritaglio perfetto**, ma non lascia aloni: o il pezzo c'è tutto, o sparisce tutto. Se una persona resta
  completamente dietro un pezzo molto grande, senza testa né mani fuori, il modello non può vederla: in quel caso togli
  la spunta al pezzo (o usa un muro più stretto). Le persone ferme sullo sfondo (un poster) vengono scartate solo se hai
  la foto di inizio fatta con la stanza vuota: senza, possono contare. Se l'hai fatta con qualcosa davanti a un pezzo,
  rifalla da impostazioni → foto della stanza («scatta adesso»).
- `persone.cs` si compila da solo in `cache/persone.exe`, e si ricompila quando cambia il sorgente.

## La bandiera: stoffa vera, appesa al muro dietro

Il pezzo «Bandiera» è una bandiera attaccata al muro con quattro pezzetti di scotch di carta. Clic su «Bandiera» nella
regia: nella scheda c'è il **catalogo**, con la ricerca: tutte le bandiere del mondo (i 193 stati dell'ONU, Vaticano,
Palestina, Kosovo e Taiwan, più Inghilterra, Scozia, Galles e l'Unione Europea), per continente, e fra le «altre» la
nostra «Tecnologia», Pace, Arcobaleno, Pirati e A scacchi; la prima è la Cina. Clic su una e cambia subito, appesa
dov'è. Si sposta come gli altri pezzi sui muri (trascina, rotella, Shift + rotella).

- **Il disegno**: quello vero, con le proporzioni ufficiali (`pubblico/bandiere/disegno/<id>.png`, da Wikipedia, dominio
  pubblico, preso da flagcdn.com), con la miniatura per la regia in `pubblico/bandiere/mini/`. Li scarica, con l'elenco
  `pubblico/bandiere/catalogo.js`, `python strumenti/bandiere.py scarica`; la «Tecnologia» la disegna
  `strumenti/bandiera-tecnologia.py`. `pubblico/bandiere.js` è il catalogo che usano il pezzo, la regia e il server.
- **La stoffa**: se c'è la foto di una bandiera vera di stoffa (`pubblico/bandiere/stoffa/<id>.webp`, fatta con
  Replicate partendo dal disegno da `strumenti/bandiere.py genera`, col token solo nell'ambiente), la stoffa è quella
  della foto. Se no la fa il pezzo: il disegno sopra la trama di
  `pubblico/tessuto-4k.jpg`, una tela da 4096 × 4096 che si ripete senza giunte (fili che passano sopra e sotto,
  ingrossamenti, peluria; la rifà `strumenti/tessuto.mjs`). Le **pieghe leggere** sono quelle di quando stava piegata
  (in piedi a un quarto, metà e tre quarti, di traverso a un terzo e due terzi, monte e valle alternati), più le grinze
  tirate dallo scotch agli angoli, l'orlo cucito e i bordi che fra uno scotch e l'altro calano di qualche millimetro.
- **La luce** la studia sulla foto della stanza della lente in onda (`pubblico/bandiera.js`): prende i punti del muro
  dove è appesa, butta via quelli che non sono muro (la tv, il cono, chi è seduto) e cerca il punto luce che spiega
  com'è chiaro il muro (più chiaro vicino alla lampada, più scuro lontano). Da lì: **quanta luce e di che colore** in ogni
  punto della bandiera (quella del muro proprio lì dietro, così una striscia bianca viene del colore caldo del muro
  accanto), **da che parte** si illuminano le pieghe (e il lucido della stoffa), e da che parte cade l'ombrina sul muro.
  Nella scheda c'è scritto cosa ha trovato. Se cambi le luci della stanza, rifai la foto («scatta adesso»).
- **Leggera**: è una tela ferma, disegnata una volta; si ridisegna solo quando la sposti, la cambi o cambia la foto, a
  pezzetti (al massimo 8 volte al secondo mentre la trascini), così gli altri pezzi non saltano fotogrammi. La trama 4K
  si scarica e si ricampiona alla grandezza che ha in onda: in memoria resta solo quella.
- In aria (staccata dal muro) è una bandiera piatta, senza scotch e senza la luce della stanza.

## La zona cavi: un blur scuro dietro ai monitor

Il pezzo **«Zona cavi»** (`pubblico/cavi.js`) copre la zona dei cavi dietro ai monitor con una macchia scura e sfocata.
Non è un rettangolo nero: prende dalla foto della stanza la parte che ha sotto, la ridisegna con
`blur(12px) brightness(.26)` e un velo nero, e sfuma i bordi con una maschera ellittica. Così i cavi si vedono come
un'ombra e il colore di muro, legno e luce attorno resta quello vero.

- Si accende dalla regia come gli altri pezzi, si trascina e si ingrandisce con la rotella. Di partenza sta in basso a
  sinistra (la zona dei cavi delle due lenti), ma si sposta dove serve. Non va sui muri (`MAI_SUL_MURO`): è un ritocco
  2D dell'inquadratura, non una cosa appesa alla parete. Si aggiorna da solo quando cambia la foto della stanza o la
  lente.

## I volantini: qualsiasi immagine, stampata su carta

Un **volantino** (`pubblico/volantino.js`) manda in onda un'immagine caricata dalla regia, e la mette sulla carta da
solo. I volantini sono quanti ne vuoi: **«Volantino»** (`/o/volantino`) c'è sempre, gli altri (**«Volantino 2»**,
**«Volantino 3»**…, `/o/volantino2`, `/o/volantino3`…) nascono dalla regia. Ognuno è un pezzo vero, con la sua riga e
la sua leva nella lista, il suo posto, la sua grandezza, le sue regolazioni, la sua carta e il suo muro. In `/o/tutto`
compaiono e spariscono da soli, senza toccare Camo; il più nuovo sta sopra. Un volantino:

- **piena** (una foto, uno screenshot, un RAW) diventa un **volantino**: il foglio con le crespe e la grana della carta
  vera di pzkko.it (`art/carta/bianco.webp`), l'immagine stampata sopra a moltiplica (dove è chiara si vede la carta),
  i colori un filo spenti, i neri d'inchiostro, un retino leggero, la piega a metà (a volte in quattro), un'orecchia in
  un angolo, il nastro di carta gommata o lo scotch (`art/nastro/`) e l'ombra sul muro;
- **trasparente** (un PNG scontornato, un logo, un adesivo, un SVG) diventa un **ritaglio**: la carta segue la sagoma
  con un bordo bianco, come tagliata con le forbici, e il nastro la tiene dove la sagoma arriva più in alto.

Ogni immagine ha i suoi casi fissi, presi dall'immagine stessa: quanto è storta, dove va il nastro, dove l'orecchia. Il
foglio si disegna una volta sola, al doppio della grandezza, e poi sta fermo: in onda costa quanto un'immagine. Le
animate (GIF, APNG, WebP, AVIF) restano vive: l'immagine si muove fra la carta e il nastro, e il ritaglio segue tutti i
fotogrammi insieme. Si sposta, si ingrandisce e si appende ai muri come gli altri pezzi.

**Caricare.** Nel foglio di un volantino, in regia: il tasto verde «+ aggiungi altre immagini» apre la scelta dei
file, oppure si trascina un file sul riquadro (o in un punto qualsiasi della regia, anche sul monitor), lo si sceglie
cliccando il riquadro, o lo si incolla con <kbd>ctrl</kbd>+<kbd>v</kbd> (uno screenshot). Se ne possono dare tanti
insieme. Ogni immagine va su un volantino vuoto (prima quello scelto, se è
vuoto), e se non ce n'è uno vuoto ne nasce uno nuovo: cinque file trascinati insieme fanno cinque volantini. Il foglio
passa al volantino dove è andata l'ultima. Un volantino nuovo nasce spento, come tutti i pezzi: va in onda con la sua
leva. Parte un po' più a sinistra e più in basso di quello prima, così non si coprono del tutto.

**Il foglio.** Tutti i volantini hanno lo stesso foglio, che lavora su quello scelto. In cima c'è la fila dei volantini:
un numero per ognuno (più chiaro se è vuoto, col pallino verde se è in onda) per passare dall'uno all'altro, e
**+ nuovo** per farne uno vuoto, sulla stessa carta di quello scelto. Sotto c'è la galleria, una sola per tutti: le stampe
col cartellino «volantino» o «ritaglio», la scacchiera sotto le trasparenti, e in rosso su quali altri volantini sta
già un'immagine. Un clic la mette sul volantino scelto, la × premuta due volte la cancella (e i volantini che l'avevano
restano vuoti). **Carta** sceglie il foglio (bianca, crema, gialla, azzurra, rosa, verde, lilla: le carte dei
foglietti); **togli l'immagine** lascia vuoto il volantino; **togli questo volantino**, premuto due volte, lo toglie
con la sua riga, la leva, il posto, il muro e le regolazioni. «Volantino» non si toglie: si svuota soltanto.

**I formati.** Il server (`immagini.mjs`) riconosce il file dai primi byte, non dal nome, e lo apre così:

| Cosa | Come |
| --- | --- |
| RAW delle fotocamere (CR2, CR3, CRW, NEF, NRW, ARW, DNG, RAF, ORF, RW2, PEF, SRW, 3FR, IIQ, X3F…) | il JPEG grande che la fotocamera ci mette dentro, girato come dice il RAW; se è sotto i 1600 pixel, lo sviluppa Windows (Raw Image Extension) |
| JPEG, PNG, GIF, BMP, TIFF, ICO, JPEG XR, DDS, WebP, AVIF, HEIF | i codec di Windows (WIC), con `immagini.cs` compilato in `cache/immagini.exe`: gira la foto come dice l'EXIF e la porta in sRGB |
| HEIC dell'iPhone | prima ffmpeg (a Windows serve anche «HEVC Video Extensions», che spesso manca), poi Windows |
| PSD, JPEG XL, JPEG 2000, EXR, HDR, TGA, QOI, PCX, SGI, PNM, DPX… | ffmpeg, quando Windows non ce la fa |
| SVG | lo trasforma in PNG (2048 pixel) la regia, prima di mandarlo |

Esce un JPEG, o un PNG se c'è la trasparenza, di al massimo 2048 pixel di lato; le animate restano il file che sono.
La trasparenza si guarda su una copia di 320 pixel: è trasparente se almeno lo 0,3% dei punti non è pieno (bastano gli
angoli tondi di un'icona), e il vuoto attorno al disegno si taglia. Un PDF, un video, un file di GIMP o un file che
nessuno sa aprire non si prendono, e la regia dice perché. Fino a 400 MB a file e 300 immagini; la stessa immagine
caricata due volte resta una.

Le immagini stanno in `immagini/`, con l'elenco in `immagini/indice.json`, e non vanno nel repository: sono foto tue.
`POST /api/immagine?nome=…&pezzo=…` (il file nel corpo; `pezzo` è il volantino vuoto da riempire per primo) ne carica
una e risponde su quale volantino è andata, `GET /api/immagini` dà l'elenco, `/immagini/<id>.<ext>` è l'immagine
pronta. I volantini stanno nello stato in `volantini.pezzi` (pezzo → immagine e carta) e in `stato.json` sotto
`volantino.pezzi`. Le azioni della regia sono `{ tipo: 'volantino', pezzo, scegli | carta | togli }`,
`{ tipo: 'volantino', nuovo: true, pezzo }` (risponde col nome del volantino nuovo) e `{ tipo: 'volantino', via }`
(cancella un'immagine). Una copia di prova usa un'altra cartella con `DIRETTA_IMMAGINI=…`. Nella pagina dei pezzi
`window.__volantino('volantino3')` dice cosa ha disegnato quel volantino e in quanti millisecondi (senza nome, il primo).

## I sensori

- **Lente (0,5× o 1,0×).** È la fotocamera che Camo Studio ha scelto sul telefono, letta dai suoi file
  (`camo.mjs`, nella cartella `%APPDATA%\Reincubate\Camo`: `Presets\DEFAULT.config`, `camo.config`, la scena, il
  registro): `…built-in_video:5` è il grandangolo (0,5×), `…built-in_video:0` la principale (1,0×). Niente ffmpeg e
  niente immagini da indovinare: i file si rileggono quando Camo li cambia. Dagli stessi file arrivano il profilo in
  onda, lo specchio, lo zoom, la scena col livello web, il telefono collegato e chi legge la webcam. Dalla regia
  (impostazioni → lente) si può forzare la lente, o insegnare quale è una fotocamera che la regola non conosce;
  «dimentica» torna a quello che dice Camo. `node camo.mjs` stampa quello che legge; `node
  strumenti/collaudo-camo.mjs` lo prova sulle righe vere del registro, senza Camo.
- **Tasti, mouse e controller** (`sensori.cs` → `cache/sensori.exe`; `sensori.ps1` è il ripiego). I tasti arrivano da Windows anche a finestra
  non in primo piano; il controller da `Windows.Gaming.Input` (DualSense e DualShock 4, via
  cavo o Bluetooth); la rotella del mouse da un gancio di Windows (`W`). Passano alle pagine
  solo col pezzo «tasti» acceso. Con «tutti i tasti»
  spento passano solo quelli da gioco: quello che scrivi non arriva a nessuna pagina.
- **Spie.** Microfono: il dispositivo che contiene `mic` di `config.json` è attivo e non in
  muto su Windows; il livello arriva 25 volte al secondo (`V` in `sensori.cs`) e si muove
  solo quando un programma usa il microfono, cioè Discord in chiamata. Cuffie: l'uscita che contiene `cuffie` è
  attiva, non in muto e col volume sopra zero. iPhone: collegato a Camo (lo dice il registro di Camo; se lì non c'è
  scritto, vale il cavo visto da Windows), Camo Studio aperto e immagine non nera. Il muto di Discord non si può leggere da qui. Ogni spia che non va
  porta il perché (`perche` in `stato.spie`): microfono «muto» o «staccato», cuffie «mute»,
  «staccate» o «volume 0», iPhone «camo chiuso», «staccato» o «tutto nero»; finché i sensori
  non mandano l'audio, microfono e cuffie dicono «non si sa». La regia scrive lo stesso perché
  sotto la spia, prima del nome del dispositivo.

## Tastiera, mouse e controller: disegnati, vivi

`pubblico/g413.js`, `g502.js` e `dualsense.js` sono tre file senza dipendenze: disegnano in SVG,
in stile PZK, la G413 SE, il G502 HERO e il DualSense (a china, coi tasti neri) e
accendono di fosforo i tasti premuti nel punto esatto (`creaG413()`, `creaG502()`,
`creaDualSense()`). Le levette del controller si spostano dove le spingi; L2 e R2, che di fronte non
si vedono, sono due linguette di carta sopra il controller che si riempiono quanto li premi. Ognuno
ha anche `daBrowser()`, per usarli in una pagina qualsiasi leggendo tasti, clic e controller dal
browser. La forma dei dati è scritta in testa a ogni file. La disposizione della tastiera è quella
italiana (vedi in testa a `g413.js`).

Le foto ufficiali di Logitech e Sony non servono alle pagine. `DirettaOS.exe extra` le scarica lo
stesso in `foto/`, che non va nel repository:

| File | Da dove viene | Ritaglio |
| --- | --- | --- |
| `tastiera.png` 1294 × 440 | `resource.logitechg.com/w_1400,c_limit,q_auto,f_png/d_transparent.gif/content/dam/gaming/en/products/g413-se/g413-se-gallery-4.png` | `crop=1294:440:46:283` |
| `mouse.png` 552 × 1066 | `resource.logitechg.com/w_1400,c_limit,q_auto,f_png/d_transparent.gif/content/dam/gaming/en/non-braid/hyjal-g502-hero/2025/g502-hero-mouse-top-angle-gallery-1.png` | `crop=552:1066:420:31` |
| `pad.png` 836 × 574 | `gmedia.playstation.com/is/image/SIEPDC/DualsenseController-White01-16x9-01-28feb26$en?wid=1400&fmt=png-alpha` | `crop=836:574:283:116` |

## File

- `server.mjs`: il server (solo `127.0.0.1`, rifiuta le richieste di altri siti), lo stato,
  i sensori, il meteo.
- `pubblico/regola.js`: le regolazioni di ogni sorgente (rotazione, specchio, opacità, luminosità, contrasto…): l'elenco
  dei parametri, il controllo di quello che si salva (`stato.regola`) e il filtro CSS/SVG che ne esce. Lo usano la
  regia, `pezzi.js` e il server.
- `pubblico/cornici.js` + `cornici.css`: le 20 cornici (catalogo, collage, il nastro dello stile 1); `cornici.html`:
  la galleria `/cornici`; `pubblico/regia/cornici.js`: il menu dello stile in regia.
- `pubblico/dedsec.js` + `dedsec.css` + `dedsec-dati.js`: il livello DedSec (HUD, profiler, i dieci filtri su un canvas
  1920 × 1080 attaccati alla faccia dell'occhio; il teschio a pixel e le emoji della maschera sono disegnati lì);
  `pubblico/regia/dedsec.js`: i tasti e i comandi in regia; `pubblico/dedsec/skull.png`: il teschio vero del progetto
  `arts`, quello dell'HUD (resta sul pc).
- `sensori.cs` (compilato in `cache/sensori.exe`), `sensori.ps1` (ripiego): tasti, controller, audio, iPhone.
- `macchina.mjs`, `macchina.cs` (compilato in `cache/macchina.exe`), `macchina.ps1` (ripiego), `macchina-info.ps1`, `pubblico/pc.js`, `pubblico/pc.css`: i pezzi del pc (vedi sopra). Le pagine li
  chiedono con `/api/flusso?pc`; in `?prova` le app si passano a mano: `import('/pc.js').then((m) => m.appArriva([…]))`.
- `tv.mjs` (trova la TV in rete e le apre il canale), `podcast.mjs`, `pubblico/cast.js` (i tempi, uguali per tutti), `cast-pezzi.js` + `cast.css` (i due pezzi della
  diretta), `tv.html` + `tv.css` + `tv.js` (la tv): Giugnoh's Cast. `--senza-tv` non apre la porta della tv,
  `DIRETTA_TV_PORTA` la cambia (per le copie di prova).
- `lettore.mjs`: l'unico ffmpeg che apre la webcam «Camo», chiuso con «q» (vedi «La webcam «Camo»»); `camo.mjs`:
  quello che Camo Studio scrive nei suoi file (la lente, il profilo, la scena, il telefono, chi legge la webcam), con
  `strumenti/collaudo-camo.mjs` che lo prova senza Camo. `cam.mjs` non lo usa nessuno e non entra nel setup.
- `esterna.mjs`, `pubblico/vista.html`, `vista.css`, `vista.js`: la vista esterna (la pagina HTTPS del portatile,
  il collegamento automatico, le regolazioni e i fotogrammi); `pubblico/esterna.js`, `esterna.css`: il pezzo
  `/o/esterna` (vedi «La vista esterna»).
- `occhio.mjs`, `copertura.mjs`, `persone.cs` (compilato in `cache/persone.exe`), `volti.cs` (compilato in
  `cache/volti.exe`), `volti.ps1` (ripiego), `modelli/`: l'occhio sulla webcam (la testa, la puff e la copertura dei
  muri «dietro di me», vedi sopra). Per provarlo senza Camo: `DIRETTA_OCCHIO_PROVA=un-video.mp4` al posto della
  webcam; `--senza-occhio` lo tiene spento. `persone.cs` e `modelli/persone/pphumanseg-192.onnx` sono PP-HumanSeg
  Mobile (Apache 2.0).
- `foto.mjs`: la foto della stanza senza i pezzi (vedi sopra). Una copia di prova deve usare foto sue,
  `DIRETTA_RIF=una-cartella`, se no rifà quelle vere.
- `pubblico/giro.js`: il giro di disegno a 60 al secondo (`?fps=30` per risparmiare) e il freno delle animazioni CSS (vedi «Leggera»).
- `pubblico/bandiere.js` (il catalogo), `pubblico/bandiere/` (l'elenco, i disegni e le miniature, scritti da
  `strumenti/bandiere.py`; la «Tecnologia» da `strumenti/bandiera-tecnologia.py`), `pubblico/bandiera.js` (la stoffa,
  le pieghe, lo studio della luce), `pubblico/tessuto-4k.jpg` e `strumenti/tessuto.mjs` (la trama): la bandiera appesa
  (vedi «La bandiera»).
- `pubblico/cavi.js`: la zona cavi, la macchia scura e sfocata presa dalla foto della stanza (vedi «La zona cavi»).
- `immagini.mjs` e `immagini.cs` (compilato in `cache/immagini.exe`): le immagini caricate, aperte coi codec di Windows
  o con ffmpeg, e i volantini che ci sono; `pubblico/volantino.js`: il foglio e il ritaglio; `pubblico/regia/volantino.js`
  + `volantino.css`: la fila dei volantini, il tasto «+ aggiungi altre immagini», il riquadro, la galleria e la carta in regia (vedi «I volantini»).
- `pubblico/`: `regia.html` (il pannello), `pezzo.html` + `pezzi.js` + `pezzi.css` (i pezzi), `muri.html` + `muri.js`
  (i muri: la pagina, e la prospettiva che usano i pezzi e il server), `muri-prospettiva.js` (la prospettiva dalle
  pareti, l'aggancio alle righe, il quadrilatero), `muri-prospettiva-nucleo.js` + `muri-prospettiva.worker.js` (righe e
  punti di fuga dalla foto), `regia/muri-pagina.js` + `regia/muri.css` (la tela e i comandi). `regia/audio.js` +
  `regia/suoni.js` + `regia/suoni.css`: i suoni sintetizzati (interfaccia e scene), la soundboard e i tre volumi.
- `pubblico/via/`: le scene dei «torno subito» (vedi sopra): `via.js` le accende, `pixel.js` (pennelli, scritta a
  pixel, cielo, luce, tempo), `natura.js`, `omino.js`, una per scena, `scritta.js` (la scritta viva al centro: legge
  quello che ogni scena dice di sé da `disegna`), `prova.html` per guardarle.
- `strumenti/firewall-tv.ps1`: apre la porta 2360 solo in rete locale (serve l'UAC).
- `strumenti/cornice-gif.mjs` e `giugnoh-gif.mjs`: rifanno `cornice.gif` e `giugnoh.gif` dalle
  pagine vere (server acceso, Edge o Chromium, ffmpeg).
- `avvia.cmd`, `servizio.cmd` (il server che riparte da solo) e `riavvia.cmd`: Diretta OS dalla cartella del
  repository, senza installare; quello che scrive il server va in `diretta.log`.
- `chromium-diretta.cmd` e `chromium-diretta-senza-gpu.cmd`: la regia in Chromium, col profilo suo, con o senza GPU.
- Per provare una copia accanto a quella accesa: `DIRETTA_PORTA=2351 DIRETTA_STATO=stato-prova.json
  DIRETTA_VISTA_PORTA=2372 node server.mjs --senza-camo --senza-sensori --senza-tv` (con `DIRETTA_OCCHIO_PROVA` anche `DIRETTA_RIF`); le pagine con `?prova` accettano tasti, livelli e
  fumetti finti da `window.__prova`. `--senza-vista` invece non apre affatto la pagina del portatile.
- `config.json`: porta, ora del letto, nomi dei dispositivi, pubblicità. `config.locale.json`
  (non va nel repository) lo corregge sul pc: lì sta il punto vero del meteo.
- `riferimenti/`, `immagini/`, `foto/`, `modelli/` (tranne `modelli/persone/LEGGIMI.md`), `stato.json` e gli
  `stato-*.json` delle copie di prova, le foto della casa in
  `pubblico/scene/*/foto/` e `pubblico/dedsec/` restano sul pc (vedi `.gitignore`), e quindi anche fuori dal setup.

Servono Node 20 o più e .NET Framework 4.8 (il `csc` di Windows, per compilare gli aiutanti `.exe`); PowerShell resta
solo come ripiego, e ffmpeg serve per il sensore a immagine, per la GIF e per le immagini che Windows non apre (HEIC,
PSD, JPEG XL…).

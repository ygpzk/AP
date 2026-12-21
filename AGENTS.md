# Istruzioni per gli agenti

Il repository è **pubblico**. Contiene siti e programmi, non documenti.

## Chiedi sempre

Prima di ogni azione che scrive qualcosa fuori dal pc (commit, push, rami, pull request, issue, release, deploy, impostazioni di GitHub o Vercel) **chiedi e aspetta il sì**. Leggere e indagare non richiede permesso.

## GitHub

1. **Niente pull request, rami o push per una richiesta veloce.** Un'immagine, un PDF, un preventivo, un meme, una prova, una domanda: il risultato si consegna nella conversazione. Vale sempre, e a maggior ragione quando la richiesta arriva dal telefono o da una sessione nel cloud.
2. Una pull request si apre **solo** se l'utente la chiede con queste parole. «Fammi X» non è una richiesta di pull request.
3. Se l'unico modo per consegnare un file è pubblicarlo nel repository, **fermati e dillo**: non pubblicarlo.
4. Nel repository entrano solo i sorgenti dei progetti elencati nel README. Mai documenti personali, foto, preventivi, dati sanitari, dati di terzi, materiale di prova.
5. Un solo autore: i commit portano l'identità git dell'utente. Niente righe `Co-Authored-By`, niente autore «Claude», niente firme «Generated with» in commit, pull request e issue.
6. Non creare rami `claude/*`. Si lavora su `main`, dopo il sì.

## README

Il README descrive **com'è il repository adesso**: sempre al presente, senza storia, senza date di ciò che è cambiato, senza «prima», «ancora», «è stato».

## Archivio

L'archivio personale non sta nel repository. La mappa e le regole di salvataggio sono in un file locale (`*.local.md`, ignorato da git): **leggilo prima di cercare o salvare qualcosa**; se manca, chiedi all'utente invece di indovinare.

Gli stili grafici (palette, caratteri, impaginazione, voce) sono in `D:\a\claude\04 Grafica\Stili\`: leggi `Stili\00 LEGGIMI.md` e il `00 LEGGIMI.md` dello stile scelto prima di creare grafica o documenti. Per i documenti della famiglia e della società si usa lo stile Allianz B&W; per i preventivi della società, lo stile Cascina Fontana.

### Prima di salvare

1. Leggi il file che stai per salvare: non esportare alla cieca.
2. Rileggi la tabella «Dove salvare» della mappa, anche se pensi di ricordarla.
3. Nome del file: `AAAA-MM-GG - TIPO - Controparte - Oggetto.ext`.
4. Se il contesto non basta, chiedi: non salvare nella radice del disco e non inventare una nuova area.

### Dopo aver salvato

1. Verifica che il file esista nel percorso giusto.
2. Apri Esplora risorse con il file selezionato: `explorer.exe /select,"<percorso completo>"`.
3. Nel messaggio finale dai un link cliccabile: `[Apri il file](file:///<percorso>)`, con gli spazi come `%20`.

Non copiare file dall'archivio nel repository.

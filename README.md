<div align="center">

# AP

**Due siti e cinque programmi, in un repository solo.**

[![Build](https://github.com/ygpzk/AP/actions/workflows/build.yml/badge.svg)](https://github.com/ygpzk/AP/actions/workflows/build.yml)
[![Catture dei siti](https://github.com/ygpzk/AP/actions/workflows/catture.yml/badge.svg)](https://github.com/ygpzk/AP/actions/workflows/catture.yml)
![Ultimo commit](https://img.shields.io/github/last-commit/ygpzk/AP?label=ultimo%20commit)
![Peso](https://img.shields.io/github/repo-size/ygpzk/AP?label=peso)

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A5%2020.19-5FA04E?logo=nodedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-2%20progetti-000000?logo=vercel&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4)

[albertopecchini.it](https://www.albertopecchini.it) · [pzkko.it](https://pzkko.it)

</div>

---

## Indice

- [Cosa c'è](#cosa-cè)
- [Mappa](#mappa)
- [Avvio rapido](#avvio-rapido)
- [Comandi](#comandi)
- [Pubblicazione](#pubblicazione)
- [Automazioni](#automazioni)
- [Regole del repository](#regole-del-repository)

## Cosa c'è

### Siti

| Progetto | Cos'è | Tecnologia | Online | Guida |
|---|---|---|---|---|
| **albertopecchini.it** | Il portfolio: sito statico senza framework, generato da dati e template | Vite 8, JavaScript, CSS | [www.albertopecchini.it](https://www.albertopecchini.it) | [README](albertopecchini.it/README.md) |
| **pzkko.it** | Il profilo Discord dal vivo: bacheca, progetti, attività, social, community, giochi, Studio e Frontiera | JavaScript, Tailwind CSS 4, funzioni `api/` | [pzkko.it](https://pzkko.it) | [README](pzkko.it/README.md) |

### Programmi per Windows

| Programma | Cosa fa | Tecnologia | Guida |
|---|---|---|---|
| **Diretta OS** | La regia delle sovrimpressioni per le dirette: livelli web 1920 × 1080 accesi da un pannello sul pc | Node.js, C#, PowerShell | [README](DirettaOS/README.md) |
| **Lezioni OS** | Registra la lezione, la trascrive mentre va, pulisce la lavagna e la mette in galleria | Node.js, Python | [README](LezioniOS/README.md) |
| **Posta OS** | Da appunti disordinati a un'email HTML autosufficiente, dal terminale | C# | [LEGGIMI](PostaOS/LEGGIMI.txt) |
| **Pulizia OS** | Esamina la cartella di un progetto e riferisce cosa si può togliere, senza toccare niente | C# | [LEGGIMI](PuliziaOS/LEGGIMI.txt) |
| **Matrici OS** | Terminale didattico sulle matrici: lezioni ed esercizi in un solo `.exe` | C# | [LEGGIMI](MatriciOS/LEGGIMI.txt) |

> [!NOTE]
> Ogni cartella ha la sua guida completa. Questo README dice solo dove sono le cose e come si avviano.

## Mappa

```text
AP/
├─ albertopecchini.it/   portfolio
│  ├─ src/               dati, template, stili, JavaScript del browser
│  ├─ public/            immagini, tavole, catture
│  ├─ plugins/           plugin Vite: pagine e immagini adattive
│  ├─ api/               funzioni: contatti, email
│  └─ tools/             catture, generatore di email, immagini di anteprima
├─ pzkko.it/             profilo dal vivo
│  ├─ public/            pagine, giochi, app, media, caratteri
│  ├─ api/               funzioni: stato, community, voti, portafoglio, meteo
│  ├─ scripts/           controllo di sicurezza, CSP, catture
│  └─ src/               Tailwind CSS
├─ DirettaOS/            regia della diretta, scene, installer
├─ LezioniOS/            regia delle lezioni e motore di trascrizione
├─ PostaOS/              generatore di email da terminale
├─ PuliziaOS/            pulizia dei progetti
├─ MatriciOS/            lezioni ed esercizi sulle matrici
├─ .github/workflows/    build.yml, catture.yml
├─ AGENTS.md             regole per gli agenti
└─ package.json          scorciatoie per i comandi dalla radice
```

## Avvio rapido

> [!IMPORTANT]
> Serve **Node.js 20.19 o superiore**.

```bash
git clone https://github.com/ygpzk/AP.git
cd AP
```

<details open>
<summary><b>Portfolio</b> · <code>http://localhost:5173</code></summary>

```bash
cd albertopecchini.it
npm install
npm run dev
```

</details>

<details>
<summary><b>pzkko.it</b> · <code>http://localhost:5080</code></summary>

```bash
cd pzkko.it
npm install
npm run serve
```

</details>

<details>
<summary><b>Diretta OS e Lezioni OS</b></summary>

Da dentro la cartella del programma:

```bat
avvia.cmd
```

Apre la regia nel browser e accende il server se è spento. Lezioni OS risponde su `http://localhost:2380`.

</details>

<details>
<summary><b>Posta OS, Pulizia OS, Matrici OS</b></summary>

Doppio clic sul file `.exe` nella cartella: non c'è niente da installare. `build.bat` ricompila il programma dai sorgenti in `src/`.

</details>

## Comandi

Dalla radice, senza cambiare cartella:

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Portfolio in sviluppo |
| `npm run build` | Costruisce il portfolio in `albertopecchini.it/dist/` |
| `npm run preview` | Anteprima della build del portfolio |
| `npm run email` | Generatore di email (`email:new`, `email:list`, `email:profiles`, `email:theme`) |
| `npm run pzkko:serve` | pzkko.it in locale con le funzioni di `api/` |
| `npm run pzkko:build` | Controllo di sicurezza e CSS di pzkko.it |
| `npm run pzkko:check` | Solo il controllo di sicurezza (CSP, segreti) |

Dentro `albertopecchini.it/`, `npm run check` esegue il controllo di riservatezza su `dist/`.

## Pubblicazione

Due progetti Vercel leggono lo stesso repository, ognuno dalla sua cartella.

| Progetto Vercel | Cartella | Sito | Ramo di produzione |
|---|---|---|---|
| `albertopecchini.it` | `albertopecchini.it/` | <https://www.albertopecchini.it> | `main` |
| `pzkko.it` | `pzkko.it/` | <https://pzkko.it> | `albertopecchini.it` |

```mermaid
flowchart LR
    pc([pc]) -- push --> main[(main)]
    main -- produzione --> ap[www.albertopecchini.it]
    main -. anteprima .-> pv[anteprima di pzkko.it]
    main -- cherry-pick --> ramo[(ramo albertopecchini.it)]
    ramo -- produzione --> pz[pzkko.it]
    bot{{GitHub Actions}} -- catture --> main
```

> [!WARNING]
> Una modifica a `pzkko.it/` che sta solo su `main` è un'anteprima. Va in produzione quando lo stesso commit arriva sul ramo `albertopecchini.it`.

```bash
git pull --rebase                 # main riceve anche i commit delle catture
git push origin main
git switch albertopecchini.it
git cherry-pick <commit>
git push origin albertopecchini.it
git switch main
```

## Automazioni

| Workflow | Quando parte | Cosa fa |
|---|---|---|
| [`build.yml`](.github/workflows/build.yml) | A ogni push che tocca `albertopecchini.it/` | Costruisce il portfolio e segnala se la build non riesce |
| [`catture.yml`](.github/workflows/catture.yml) | Ogni ora, al minuto 17 | Controlla i siti in portfolio e, se uno cambia, salva su `main` le catture nuove |

Il funzionamento delle catture è in [albertopecchini.it/tools/catture](albertopecchini.it/tools/catture/README.md).

## Regole del repository

- Qui stanno solo i sorgenti dei siti e dei programmi elencati sopra.
- Documenti, foto, dati personali e file di prova restano fuori.
- Un solo autore: [@ygpzk](https://github.com/ygpzk).
- Le regole per gli agenti sono in [AGENTS.md](AGENTS.md).

> [!CAUTION]
> Il repository è pubblico: tutto quello che entra in un commit, in un ramo o in una pull request è visibile a chiunque.

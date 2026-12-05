// Il collaudo delle vignette dello Studio (1.12.2026).
// Uso: node scripts/studio-collaudo.mjs [--solo pip] [--q "stato=dnd"] [--vedi]
//
// pzkko: «tutto quello che inserisci è vero, tutto può essere interagibile, tutto funziona, tutto va testato
// al 100%». Quindi non basta guardare una foto: questo accende /studio-prova/ col browser vero, preme i tasti
// uno per uno e controlla che succeda davvero quello che deve succedere.
//
// Cosa guarda, per ogni vignetta chiesta:
//   - niente errori in console e niente eccezioni mentre si monta;
//   - tutte le immagini arrivate davvero (niente riquadri rotti);
//   - ogni tasto ha un nome che un lettore di schermo sa leggere;
//   - nessun «·» nel testo che si vede (pzkko: «vuol dire fatto da AI»);
//   - i controlli fanno quello che dicono di fare (le prove specifiche stanno in PROVE).
// Esce con 1 se qualcosa non va, così si può mettere in una catena di controlli.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const radice = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d }
const solo = arg('solo', 'pip')
const extra = arg('q', 'stato=online')
const vedi = process.argv.includes('--vedi')
const porta = 5200 + Math.floor(Math.random() * 700)
const portaDev = 9200 + Math.floor(Math.random() * 700)

const browser = [process.env.STUDIO_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  join(process.env.LOCALAPPDATA || 'C:/', 'Chromium/Application/chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].filter(Boolean).find(existsSync)
if (!browser) throw new Error('nessun browser trovato: imposta STUDIO_BROWSER')

const dormi = (ms) => new Promise((r) => setTimeout(r, ms))

function collega(url, suMessaggio) {
  return new Promise((ok, ko) => {
    const ws = new WebSocket(url)
    const attese = new Map()
    let n = 0
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data)
      if (m.method) { suMessaggio?.(m); return }
      const a = attese.get(m.id)
      if (!a) return
      attese.delete(m.id)
      m.error ? a.ko(new Error(m.error.message)) : a.ok(m.result)
    })
    ws.addEventListener('error', () => ko(new Error('il browser non risponde')))
    ws.addEventListener('open', () => ok({
      manda: (method, params = {}) => new Promise((ok2, ko2) => { attese.set(++n, { ok: ok2, ko: ko2 }); ws.send(JSON.stringify({ id: n, method, params })) }),
      chiudi: () => { try { ws.close() } catch {} },
    }))
  })
}

// ── le prove ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Ognuna è un pezzo di codice che gira DENTRO la pagina e torna { ok, dice }. `attesa` sono i millisecondi da
// aspettare prima di rileggere (serve ai tasti, che fanno partire animazioni e timer).
const COMUNI = [
  {
    nome: 'le immagini sono arrivate tutte',
    codice: (id) => `(() => {
      const c = document.querySelector('.lab__card[data-lab="${id}"]')
      const rotte = [...c.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src'))
      const attesa = [...c.querySelectorAll('img')].filter((i) => !i.complete).map((i) => i.getAttribute('src'))
      return { ok: rotte.length === 0 && attesa.length === 0, dice: rotte.length ? 'rotte: ' + rotte.join(', ') : attesa.length ? 'non ancora arrivate: ' + attesa.join(', ') : c.querySelectorAll('img').length + ' immagini' }
    })()`,
  },
  {
    nome: 'ogni tasto ha un nome leggibile',
    codice: (id) => `(() => {
      const c = document.querySelector('.lab__card[data-lab="${id}"]')
      const muti = [...c.querySelectorAll('button')].filter((b) => !(b.textContent.trim() || b.getAttribute('aria-label') || b.querySelector('.sr')?.textContent.trim()))
      return { ok: muti.length === 0, dice: muti.length ? muti.length + ' tasti senza nome' : c.querySelectorAll('button').length + ' tasti' }
    })()`,
  },
  {
    nome: 'nessun « · » nel testo che si vede',
    codice: (id) => `(() => {
      const c = document.querySelector('.lab__card[data-lab="${id}"]')
      const colpevoli = []
      const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
      for (let n = giro.nextNode(); n; n = giro.nextNode()) {
        if (!n.nodeValue.includes('\\u00b7')) continue
        if (n.parentElement.closest('[aria-hidden="true"], .sr')) { colpevoli.push('(nascosto) ' + n.nodeValue.trim()); continue }
        colpevoli.push(n.nodeValue.trim())
      }
      for (const el of c.querySelectorAll('*')) {
        for (const p of ['::before', '::after']) {
          const v = getComputedStyle(el, p).content
          if (v && v.includes('\\u00b7')) colpevoli.push(el.className + p + ' ' + v)
        }
      }
      return { ok: colpevoli.length === 0, dice: colpevoli.length ? colpevoli.slice(0, 4).join(' | ') : 'pulito' }
    })()`,
  },
]

const PROVE = {
  pip: [
    {
      nome: 'la carta d’imbarco è montata, una sola, coi suoi pezzi',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="pip"]')
        const pezzi = ['.lab-pip__fascia', '.lab-pip__campi', '.lab-pip__coso', '.lab-pip__tagliando', '.lab-pip__condizioni', '.st-barre']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        const n = c.querySelectorAll('.lab-pip').length
        return { ok: n === 1 && mancano.length === 0, dice: mancano.length ? 'mancano ' + mancano.join(', ') : n + ' carta, ' + c.querySelectorAll('.lab-pip__campo').length + ' campi' }
      })()`,
    },
    {
      nome: 'niente «dal vivo», niente battute, niente scritte sotto i 10 px',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="pip"]')
        const testo = c.innerText.toLowerCase()
        const vietate = ['dal vivo', 'live', 'letto alle', 'a passo di lumaca', 'lumacotchi', 'si stacca davvero', 'fa da cassa'].filter((x) => testo.includes(x))
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, [aria-hidden="true"]')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: vietate.length === 0 && piccole.length === 0, dice: vietate.length ? 'ci sono ancora: ' + vietate.join(', ') : piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : 'solo dati, e nessuna scritta sotto i 10 px' }
      })()`,
    },
    {
      nome: 'lo schermo a pixel misura 138 × 102 e sta dentro il vetro',
      codice: `(() => {
        const v = document.querySelector('.lab-pip__vetro').getBoundingClientRect()
        const p = document.querySelector('.lab-pip .st-pixel').getBoundingClientRect()
        const ok = Math.round(p.width) === 138 && Math.round(p.height) === 102 && p.left >= v.left - 1 && p.right <= v.right + 1 && p.top >= v.top - 1 && p.bottom <= v.bottom + 1
        return { ok, dice: 'pixel ' + Math.round(p.width) + '×' + Math.round(p.height) + ' nel vetro ' + v.width.toFixed(1) + '×' + v.height.toFixed(1) }
      })()`,
    },
    {
      nome: 'la scena sul vetro è una di quelle vere di adesso',
      codice: `(() => {
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), gioco = q.get('gioco') === '1', giro = q.get('luogo') === 'giro'
        // le stesse regole di comuni.js, riscritte qui a mano: se una delle due cambia senza l'altra, la prova lo dice
        let attese
        if (stato === 'offline') attese = ['dorme']
        else if (stato === 'dnd') attese = ['guscio']
        else {
          attese = []
          if (stato === 'idle') attese.push('mangia')
          if (giro) attese.push('auto')
          if (gioco) attese.push('gioca')
          if (musica) attese.push('balla')
          if (app >= 3) attese.push('lavora')      // la terza app finta è l'editor di codice, ed è quella in primo piano
          if (!attese.length) attese = ['striscia']
        }
        const s = document.querySelector('.lab-pip .st-pixel').dataset.scena
        return { ok: attese.includes(s), dice: 'sul vetro «' + s + '», vere adesso: ' + attese.join(', ') }
      })()`,
    },
    {
      nome: 'l’animazione va a 10 fotogrammi al secondo',
      codice: `new Promise((fatto) => {
        const px = document.querySelector('.lab-pip .st-pixel')
        let prima = getComputedStyle(px).backgroundPosition, cambi = 0
        const t0 = performance.now()
        const guarda = () => {
          const ora = getComputedStyle(px).backgroundPosition
          if (ora !== prima) { cambi++; prima = ora }
          if (performance.now() - t0 < 2000) requestAnimationFrame(guarda)
          else fatto({ ok: cambi >= 18 && cambi <= 22, dice: cambi + ' scatti in 2 secondi (' + px.dataset.scena + ')' })
        }
        requestAnimationFrame(guarda)
      })`,
    },
    {
      nome: 'i tasti sporgono, e non hanno aloni né cerchi attorno',
      codice: `(() => {
        const male = []
        for (const b of document.querySelectorAll('.lab-pip__tasto')) {
          const s = getComputedStyle(b), i = getComputedStyle(b.querySelector('img'))
          if (s.boxShadow !== 'none') male.push(b.dataset.tasto + ' ha un alone: ' + s.boxShadow)
          if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) male.push(b.dataset.tasto + ' ha un contorno')
          if (!i.filter.includes('drop-shadow')) male.push(b.dataset.tasto + ' non ha la sua ombra')
          if (!b.querySelector('img').naturalWidth) male.push(b.dataset.tasto + ' non ha la sua immagine')
        }
        return { ok: male.length === 0, dice: male.length ? male.join(' | ') : 'tre tasti di gomma, ognuno con la sua ombra e basta' }
      })()`,
    },
    {
      nome: 'premuto, il tasto scende nella sua sede e poi torna su',
      // il tasto resta giù 150 millesimi: si misura da dentro la pagina, fotogramma per fotogramma, mentre succede
      prima: `(() => {
        window.__corsa = { giu: 0, su: false }
        const t0 = performance.now()
        // si preme B, che non stacca finestre e non nasconde chiocciole: qui interessa solo la corsa del tasto
        const tasto = document.querySelector('.lab-pip__tasto[data-tasto="b"]')
        const img2 = tasto.querySelector('img')
        const guarda2 = () => {
          const y = parseFloat((getComputedStyle(img2).translate.split(' ')[1]) || '0') || 0
          if (tasto.dataset.giu === '1') window.__corsa.giu = Math.max(window.__corsa.giu, y)
          else if (window.__corsa.giu > 0 && y < 0.3) window.__corsa.su = true
          if (performance.now() - t0 < 1200) requestAnimationFrame(guarda2)
        }
        requestAnimationFrame(guarda2)
        tasto.click()
      })()`,
      attesa: 2500,
      codice: `(() => {
        const c = window.__corsa
        return { ok: c.giu >= 2 && c.su, dice: c.giu ? 'sceso di ' + c.giu.toFixed(1) + ' px' + (c.su ? ', poi tornato su' : ', non è ancora tornato') : 'non l’ho visto scendere' }
      })()`,
      // B ha cambiato il cicalino: lo si rimette com'era, le prove dopo lo vogliono acceso
      dopo: `document.querySelector('.lab-pip__tasto[data-tasto="b"]').click()`,
    },
    {
      nome: 'il tasto A chiama la chiocciola: si chiude nel guscio e poi torna',
      prima: `(() => { window.__vera = document.querySelector('.lab-pip .st-pixel').dataset.scena; window.__nascosta = false; document.querySelector('.lab-pip__tasto[data-tasto="a"]').click() })()`,
      attesa: 4000,
      codice: `(() => {
        const q = new URLSearchParams(location.search), stato = q.get('stato') || 'online'
        const s = document.querySelector('.lab-pip .st-pixel').dataset.scena
        // se dorme o non vuole essere disturbata non esce dal guscio: basta che non cambi scena
        if (stato === 'offline' || stato === 'dnd') return { ok: s === window.__vera, dice: 'resta «' + s + '» (non esce)' }
        if (s === 'guscio') window.__nascosta = true
        return { ok: window.__nascosta && s !== 'guscio', dice: window.__nascosta ? (s !== 'guscio' ? 'si è nascosta, poi è tornata a «' + s + '»' : 'è nel guscio') : 'non si è nascosta' }
      })()`,
    },
    {
      nome: 'il tasto B spegne il cicalino: compare l’altoparlante barrato sul vetro',
      prima: `document.querySelector('.lab-pip__tasto[data-tasto="b"]').click()`,
      attesa: 2000,
      codice: `(() => {
        const coso = document.querySelector('.lab-pip__coso'), icona = document.querySelector('.lab-pip__muto'), fuori = document.querySelector('[data-suono]')
        const vista = getComputedStyle(icona).display !== 'none'
        return { ok: coso.dataset.muto === '1' && vista && fuori.getAttribute('aria-pressed') === 'false', dice: 'muto ' + coso.dataset.muto + ', icona ' + (vista ? 'accesa' : 'spenta') + ', tasto «cicalino» ' + fuori.getAttribute('aria-pressed') }
      })()`,
    },
    {
      nome: 'il tasto «cicalino» lo riaccende, e l’icona sparisce',
      prima: `document.querySelector('[data-suono]').click()`,
      attesa: 2000,
      codice: `(() => {
        const coso = document.querySelector('.lab-pip__coso'), icona = document.querySelector('.lab-pip__muto'), fuori = document.querySelector('[data-suono]')
        const vista = getComputedStyle(icona).display !== 'none'
        return { ok: coso.dataset.muto === '0' && !vista && fuori.getAttribute('aria-pressed') === 'true', dice: 'muto ' + coso.dataset.muto + ', icona ' + (vista ? 'accesa' : 'spenta') }
      })()`,
    },
    {
      nome: 'il guscio della chiocciolina prende i colori della copertina, sfumati',
      attesa: 5000,
      codice: `(() => {
        const l = document.querySelector('.lab-pip .st-lumaca')
        if (!l) return { ok: true, dice: 'adesso non c’è né un brano né un programma in primo piano: niente chiocciolina' }
        const g = l.style.getPropertyValue('--st-guscio')
        const colori = (g.match(/#[0-9a-f]{6}/gi) || []).map((x) => x.toLowerCase())
        const st = getComputedStyle(l.querySelector('i'))
        const maschera = st.webkitMaskImage || st.maskImage
        return { ok: g.startsWith('linear-gradient') && colori.length === 3 && new Set(colori).size >= 2 && /lumaca-guscio/.test(maschera), dice: g ? colori.join(' → ') + ' da «' + l.closest('[data-tinta]').dataset.tinta + '»' : 'nessun colore ancora' }
      })()`,
    },
    {
      nome: 'il codice a barre è un Code 39 vero e dice chi è e in che stato sta',
      codice: `(async () => {
        const svg = document.querySelector('.lab-pip .lab-pip__barre-o')
        const atteso = svg.dataset.testo
        // 1) si rilegge barra per barra con una tabella scritta a mano dallo standard, diversa da quella del sito
        const NOTE = { P: 'nnwnwnnwn', Z: 'nwwnwnnnn', K: 'wnnnnnnww', O: 'wnnnwnnwn', '-': 'nwnnnnwnw', N: 'nnnnwnnww', L: 'nnwnnnnww', I: 'nnwnnwwnn', E: 'wnnnwwnnn', D: 'nnnnwwnnw', F: 'nnwnwwnnn', '*': 'nwnnwnwnn' }
        const barre = [...svg.querySelectorAll('rect')].map((r) => [+r.getAttribute('x'), +r.getAttribute('width')])
        let letto = ''
        for (let i = 0; i + 5 <= barre.length; i += 5) {
          const g = barre.slice(i, i + 5)
          let p = ''
          g.forEach(([x, w], k) => { p += w === 3 ? 'w' : 'n'; if (k < 4) p += (g[k + 1][0] - (x + w)) === 3 ? 'w' : 'n' })
          letto += Object.keys(NOTE).find((k) => NOTE[k] === p) || '?'
        }
        const tabella = letto === '*' + atteso + '*'
        // 2) e se il browser ha un lettore di codici a barre, glielo si fa leggere davvero
        let lettore = 'questo browser non ha un lettore di codici a barre'
        try {
          if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('code_39')) {
            const tela = document.createElement('canvas')
            tela.width = barre.at(-1)[0] * 4 + 120
            tela.height = 120
            const x = tela.getContext('2d')
            x.fillStyle = '#fff'; x.fillRect(0, 0, tela.width, tela.height); x.fillStyle = '#000'
            for (const [bx, bw] of barre) x.fillRect(40 + bx * 4, 10, bw * 4, 100)
            const r = await new BarcodeDetector({ formats: ['code_39'] }).detect(tela)
            lettore = r[0] ? 'il lettore del browser legge «' + r[0].rawValue + '»' : 'il lettore del browser non lo legge'
            if (!r[0] || r[0].rawValue !== atteso) return { ok: false, dice: lettore + ', doveva essere «' + atteso + '»' }
          }
        } catch (e) { lettore = 'lettore del browser non disponibile' }
        return { ok: tabella && /^[A-Z0-9 .-]+-(ON|IDLE|DND|OFF)$/.test(atteso), dice: 'riletto «' + letto + '»; ' + lettore }
      })()`,
    },
    {
      nome: 'le barre del codice cadono su pixel interi',
      codice: `(() => {
        const svg = [...document.querySelectorAll('.lab-pip .st-barre')].find((x) => getComputedStyle(x).display !== 'none')
        const r = svg.getBoundingClientRect(), n = +svg.style.getPropertyValue('--st-moduli')
        const lungo = Math.max(r.width, r.height), passo = lungo / n
        return { ok: Math.abs(passo - Math.round(passo)) < 0.02 && passo >= 1, dice: n + ' moduli in ' + lungo.toFixed(1) + ' px: ' + passo.toFixed(2) + ' px a modulo' }
      })()`,
    },
    {
      nome: 'i nomi delle app stanno in riga, non una lettera sotto l’altra',
      codice: `(() => {
        const nomi = [...document.querySelectorAll('.lab-pip__nome')]
        if (!nomi.length) return { ok: true, dice: 'nessuna app aperta adesso' }
        const storti = nomi.filter((n) => { const r = n.getBoundingClientRect(); return n.textContent.length > 3 && r.height > r.width })
        const piu = nomi.reduce((m, n) => (n.textContent.length > m.textContent.length ? n : m))
        const r = piu.getBoundingClientRect()
        return { ok: storti.length === 0, dice: storti.length ? storti.length + ' in verticale' : '«' + piu.textContent + '» misura ' + Math.round(r.width) + '×' + Math.round(r.height) }
      })()`,
    },
    {
      nome: 'la barra del brano avanza da sola',
      prima: `window.__barra = document.querySelector('.lab-pip__barra')?.style.getPropertyValue('--fatto')`,
      attesa: 4000,
      codice: `(() => {
        const b = document.querySelector('.lab-pip__barra')
        if (!b) return { ok: true, dice: 'non c’è musica adesso, niente da misurare' }
        const ora = b.style.getPropertyValue('--fatto')
        return { ok: Number(ora) > Number(window.__barra || 0), dice: window.__barra + ' → ' + ora }
      })()`,
    },
    {
      nome: 'la carta non si rifà da capo da sola',
      prima: `window.__nodo = document.querySelector('.lab-pip'); window.__nodo.dataset.segno = 'x'`,
      attesa: 3600,
      sempre: true,
      codice: `(() => {
        const ora = document.querySelector('.lab-pip')
        const stesso = ora === window.__nodo && ora.dataset.segno === 'x'
        return { ok: stesso, dice: stesso ? 'stesso nodo dopo 3 secondi e mezzo' : 'rifatta da capo mentre nessuno glielo chiedeva' }
      })()`,
    },
    {
      nome: 'il tasto «stacca» dice la verità sul supporto del browser',
      codice: `(() => {
        const b = document.querySelector('[data-apri]'), c = document.querySelector('.lab-pip__tasto[data-tasto="c"]')
        const puo = 'documentPictureInPicture' in window
        const timbro = document.querySelector('.lab__card[data-lab="pip"] .lab__stato')
        return { ok: b.disabled === !puo && c.disabled === !puo, dice: (puo ? 'il browser può' : 'il browser non può') + ', i due tasti sono ' + (b.disabled ? 'spenti' : 'accesi') + ', il timbro dice «' + timbro.textContent.trim() + '»' }
      })()`,
    },
    {
      // due clic di fila apposta: apri() è asincrona, e senza una guardia il secondo clic chiamava
      // requestWindow() una seconda volta mentre la prima era per strada
      nome: 'la finestra si stacca davvero, e due clic di fila non ne aprono due',
      gesto: true,
      prima: `(() => { const b = document.querySelector('[data-apri]'); b.click(); b.click() })()`,
      attesa: 6000,
      codice: `(() => {
        if (!('documentPictureInPicture' in window)) return { ok: true, dice: 'questo browser non la fa, saltata' }
        const f = documentPictureInPicture.window
        if (!f) return { ok: false, dice: 'la finestra non si è aperta' }
        const dentro = f.document.querySelector('.lab-pip__finestra .lab-pip')
        const px = f.document.querySelector('.st-pixel')
        const banco = document.querySelector('.lab-pip__banco')
        const timbro = document.querySelector('.lab__card[data-lab="pip"] .lab__stato')
        const animata = !!px && f.getComputedStyle(px).animationName !== 'none' && f.getComputedStyle(px).backgroundImage.includes('.png')
        return {
          ok: !!dentro && animata && banco.dataset.staccato === '1' && timbro.dataset.tono === 'acceso',
          dice: 'nella finestra c’è la carta, la chiocciola ' + (animata ? 'si muove («' + px.dataset.scena + '»)' : 'NON si muove') + ', il posto è ' + banco.dataset.staccato + ', il timbro dice «' + timbro.textContent.trim() + '»',
        }
      })()`,
    },
    {
      nome: 'anche nella finestra staccata i tasti funzionano, e le due copie restano uguali',
      attesa: 3000,
      prima: `(() => { const f = documentPictureInPicture.window; if (f) f.document.querySelector('.lab-pip__tasto[data-tasto="b"]').click() })()`,
      codice: `(() => {
        const f = documentPictureInPicture?.window
        if (!f) return { ok: true, dice: 'niente finestra, saltata' }
        const la = f.document.querySelector('.lab-pip__coso').dataset.muto, qua = document.querySelector('.lab-pip__coso').dataset.muto
        const fuori = document.querySelector('[data-suono]').getAttribute('aria-pressed')
        return { ok: la === '1' && qua === '1' && fuori === 'false', dice: 'premuto B di là: muto di là ' + la + ', di qua ' + qua + ', tasto «cicalino» ' + fuori }
      })()`,
      dopo: `document.querySelector('[data-suono]').click()`,
    },
    {
      nome: 'richiudendola, la carta torna al suo posto col nastro',
      gesto: true,
      prima: `document.querySelector('[data-apri]').click()`,
      attesa: 5000,
      codice: `(() => {
        const banco = document.querySelector('.lab-pip__banco')
        const timbro = document.querySelector('.lab__card[data-lab="pip"] .lab__stato')
        const tasto = document.querySelector('[data-apri]')
        return {
          ok: banco.dataset.staccato === '0' && Number(banco.dataset.scotch) >= 1 && !documentPictureInPicture.window,
          dice: 'il posto è ' + banco.dataset.staccato + ', pezzi di scotch ' + banco.dataset.scotch + ', il timbro dice «' + timbro.textContent.trim() + '», il tasto dice «' + tasto.textContent.trim() + '»',
        }
      })()`,
    },
  ],
  meteo: [
    {
      nome: 'la finestra e il foglio sono montati, coi numeri veri',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="meteo"]')
        const pezzi = ['.lab-meteo__finestra', '.lab-meteo__scheda', '.lab-meteo__lumaca', '.lab-meteo__quadrante']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        const gradi = c.querySelector('[data-gradi]').textContent.trim()
        const cielo = c.querySelector('[data-cielo]').textContent.trim()
        const vento = c.querySelector('[data-vento]').textContent.trim()
        const pioggia = c.querySelector('[data-pioggia]').textContent.trim()
        const vis = c.querySelector('[data-visibilita]').textContent.trim()
        const giu = new URLSearchParams(location.search).get('meteo') === 'giu'
        const ok = c.querySelectorAll('.lab-meteo').length === 1 && mancano.length === 0 && (giu ? [gradi, vento, pioggia, vis].every((v) => v === '—') : [gradi, vento, pioggia, vis].every((v) => v !== '—'))
        return { ok, dice: mancano.length ? 'mancano: ' + mancano.join(', ') : gradi + '°C ' + cielo + ', vento ' + vento + ', pioggia ' + pioggia + ', visibilità ' + vis }
      })()`,
    },
    {
      nome: 'la finestra è della famiglia giusta, col suo cielo e le sue gocce',
      codice: `(() => {
        const q = new URLSearchParams(location.search)
        const caso = q.get('meteo') || '2'
        const c = document.querySelector('.lab__card[data-lab="meteo"] .lab-meteo')
        const famiglie = { 0: 'sereno', 1: 'sereno', 2: 'poco', 3: 'nuvoloso', 45: 'nebbia', 61: 'pioggia', 71: 'neve', 95: 'temporale' }
        const attesa = caso === 'giu' ? 'giu' : famiglie[caso] || 'poco'
        const gocce = getComputedStyle(document.querySelector('.lab-meteo__gocce')).display
        const notte = q.get('giorno') === '0' ? '0' : '1'
        const ok = c.dataset.meteo === attesa && c.dataset.giorno === notte && (attesa === 'pioggia' || attesa === 'temporale' ? gocce !== 'none' : gocce === 'none')
        return { ok, dice: 'data-meteo=' + c.dataset.meteo + ', giorno=' + c.dataset.giorno + ', gocce=' + gocce }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard, non una disegnata nel modulo',
      codice: `(() => {
        const img = document.querySelector('.lab-meteo__lumaca')
        const standard = img.classList.contains('st-mascotte') && /art\\/chiocciola\\//.test(img.getAttribute('src'))
        const q = new URLSearchParams(location.search)
        const posa = img.dataset.scena
        const attesa = q.get('meteo') === 'giu' ? 'dorme' : q.get('giorno') === '0' ? 'dorme' : q.get('meteo') === '61' ? 'balla' : q.get('meteo') === '71' || q.get('meteo') === '95' ? 'guscio' : 'striscia'
        return { ok: standard && posa === attesa, dice: 'mascotte standard: ' + standard + ', posa «' + posa + '» (attesa «' + attesa + '»)' }
      })()`,
    },
    {
      nome: 'il foglio è leggibile: niente scritte sotto i 10 px e niente «·»',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="meteo"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, [aria-hidden="true"]')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: piccole.length === 0, dice: piccole.length ? piccole.slice(0, 4).join(' | ') : 'solo dati, tutte le scritte da 10 px in su' }
      })()`,
    },
    {
      nome: 'solo dati: niente giornale, niente battute, niente etichette',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="meteo"]')
        const testo = c.innerText.toLowerCase()
        const vietate = ['gazzetta', 'battuta', 'torno subito', 'post-it', 'dymo', 'telemuro'].filter((x) => testo.includes(x))
        return { ok: vietate.length === 0, dice: vietate.length ? 'restano: ' + vietate.join(', ') : 'solo osservazione, numeri e fonti' }
      })()`,
    },
    {
      nome: '«aggiorna» richiede davvero il meteo un’altra volta',
      prima: `window.__meteoFetch = 0; window.__meteoFetchVero = window.fetch; window.fetch = (...a) => { if (String(a[0]).includes('/api/meteo/')) window.__meteoFetch++; return window.__meteoFetchVero(...a) }; window.__meteoClic = setInterval(() => { const b = document.querySelector('[data-aggiorna]'); if (b && !b.disabled) b.click() }, 500)`,
      attesa: 3000,
      codice: `(() => {
        const b = document.querySelector('[data-aggiorna]')
        return new Promise((ok) => {
          const inizio = Date.now()
          const guarda = () => {
            const testo = b.textContent.trim()
            if (!b.disabled && testo !== 'aggiorno…' && window.__meteoFetch >= 1) {
              clearInterval(window.__meteoClic)
              return ok({ ok: true, dice: window.__meteoFetch + ' richiesta/e, il tasto è tornato «' + testo + '»' })
            }
            if (Date.now() - inizio > 2500) {
              clearInterval(window.__meteoClic)
              return ok({ ok: false, dice: 'richieste ' + window.__meteoFetch + ', il tasto dice «' + testo + '», disabled ' + b.disabled })
            }
            setTimeout(guarda, 120)
          }
          guarda()
        })
      })()`,
    },
    {
      nome: '«ascolta fuori» parte solo dopo il clic e si spegne',
      gesto: true,
      prima: `document.querySelector('[data-ascolta]').click()`,
      attesa: 1600,
      codice: `(() => {
        if (!(window.AudioContext || window.webkitAudioContext)) return { ok: true, dice: 'Web Audio non c’è, saltata' }
        const b = document.querySelector('[data-ascolta]')
        const acceso = b.getAttribute('aria-pressed') === 'true'
        const testo = b.textContent.trim()
        return { ok: acceso && /spegni|turn off/i.test(testo), dice: 'aria-pressed=' + acceso + ', il tasto dice «' + testo + '»' }
      })()`,
      dopo: `document.querySelector('[data-ascolta]').click()`,
    },
    {
      nome: 'quando il ponte è giù il foglio lo dice, senza numeri inventati',
      attesa: 1200,
      codice: `(() => {
        if (new URLSearchParams(location.search).get('meteo') !== 'giu') return { ok: true, dice: 'questa prova si fa con ?meteo=giu, saltata' }
        const c = document.querySelector('.lab__card[data-lab="meteo"] .lab-meteo')
        const timbro = document.querySelector('.lab__card[data-lab="meteo"] .lab__stato')
        const cielo = document.querySelector('[data-cielo]').textContent.trim()
        const valori = ['gradi', 'vento', 'pioggia', 'visibilita'].map((k) => document.querySelector('[data-' + k + ']').textContent.trim())
        return { ok: c.dataset.meteo === 'giu' && timbro.dataset.tono === 'no' && cielo === 'segnale assente' && valori.every((v) => v === '—'), dice: 'messo «' + cielo + '», valori ' + valori.join(' ') + ', timbro «' + timbro.textContent.trim() + '»' }
      })()`,
    },
  ],
  cartolina: [
    {
      nome: 'la cartolina è montata, una sola, coi pezzi di una cartolina vera',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="cartolina"]')
        const svg = c.querySelectorAll('svg.lab-cartolina__svg')
        const pezzi = ['.cart-francobollo', '.cart-mascotte', '[data-quando]', '[data-data-timbro]', '[data-ora-timbro]']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        return { ok: svg.length === 1 && mancano.length === 0, dice: mancano.length ? 'mancano ' + mancano.join(', ') : svg.length + ' cartolina, francobollo, timbro, messaggio e chiocciola' }
      })()`,
    },
    {
      nome: 'il timbro postale ha la data e l’ora vere di Roma',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="cartolina"]')
        const giorno = c.querySelector('[data-data-timbro]').textContent.trim(), ora = c.querySelector('[data-ora-timbro]').textContent.trim()
        const adesso = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', day: '2-digit', year: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, x.value]))
        const ok = ora === adesso && giorno.startsWith(p.day + ' ') && giorno.endsWith(p.year)
        return { ok, dice: 'sul timbro «' + giorno + ', ' + ora + '», a Roma sono le ' + adesso }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard, nella posa dei dati veri',
      codice: `(async () => {
        const c = document.querySelector('.lab__card[data-lab="cartolina"]')
        const img = c.querySelector('image.cart-mascotte')
        const href = img.getAttribute('href') || ''
        const standard = /^\\/art\\/chiocciola\\/[a-z]+\\.webp$/.test(href) && href.includes(img.dataset.scena)
        const arriva = standard ? (await fetch(href)).ok : false
        // nessuna chiocciola disegnata a mano nel modulo
        const disegnate = c.querySelectorAll('.cart-chiocciola, .cart-antenne, .cart-occhi, .cart-corpo').length
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), gioco = q.get('gioco') === '1', giro = q.get('luogo') === 'giro'
        // le stesse regole di sceneDi() in comuni.js, riscritte a mano
        let attese
        if (stato === 'offline') attese = ['dorme']
        else if (stato === 'dnd') attese = ['guscio']
        else {
          attese = []
          if (stato === 'idle') attese.push('mangia')
          if (giro) attese.push('auto')
          if (gioco) attese.push('gioca')
          if (musica) attese.push('balla')
          if (app >= 3) attese.push('lavora')
          if (!attese.length) attese = ['striscia']
        }
        return { ok: standard && arriva && !disegnate && attese.includes(img.dataset.scena), dice: '«' + href + '» ' + (arriva ? 'arriva' : 'NON arriva') + ', posa «' + img.dataset.scena + '», vere adesso: ' + attese.join(', ') + (disegnate ? ', e ci sono ancora ' + disegnate + ' pezzi disegnati' : '') }
      })()`,
    },
    {
      nome: 'se le scene vere sono più d’una, la chiocciola cambia posa da sola',
      prima: `window.__posa = document.querySelector('.lab__card[data-lab="cartolina"] .cart-mascotte').dataset.scena; window.__pose = new Set([window.__posa])`,
      attesa: 7500,
      codice: `(() => {
        const s = document.querySelector('.lab__card[data-lab="cartolina"] .cart-mascotte').dataset.scena
        window.__pose.add(s)
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5)
        const piu = !['offline', 'dnd'].includes(stato) && musica && app >= 3
        if (!piu) return { ok: window.__pose.size === 1, dice: 'una scena sola, resta «' + s + '»' }
        return { ok: window.__pose.size >= 2, dice: 'pose viste: ' + [...window.__pose].join(', ') }
      })()`,
    },
    {
      nome: 'niente scritte sotto i 10 px, nemmeno dentro lo SVG',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="cartolina"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, title')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: piccole.length === 0, dice: piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : 'tutte da 10 px in su' }
      })()`,
    },
    {
      nome: 'solo dati: niente battute, niente prezzi e indirizzi finti, niente «·»',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="cartolina"]')
        const svg = c.querySelector('svg.lab-cartolina__svg')
        const testo = (c.textContent + ' ' + svg.getAttribute('aria-label')).toLowerCase()
        const vietate = ['leccato', 'prioritaria', 'con calma', '€', 'chi sta guardando', 'dal vivo', 'vietato', '00404', 'internet', 'posta lenta', 'cari tutti', 'baci dal muro', 'foto di repertorio', 'timbrat', 'in cuffia', 'si sente il frigo', 'tocca la chiocciola', '\\u00b7'].filter((x) => testo.includes(x))
        const scherzi = c.querySelectorAll('[data-timbro], [data-chiocciola], .cart-fumetto, .cart-gomma').length
        return { ok: vietate.length === 0 && scherzi === 0, dice: vietate.length ? 'ci sono ancora: ' + vietate.join(', ') : scherzi ? scherzi + ' scherzi cliccabili rimasti' : 'solo dati' }
      })()`,
    },
    {
      nome: '«Scarica SVG» scarica uno SVG intero: i tre font e tutte le immagini dentro',
      prima: `(() => {
        window.__blob = []
        if (!window.__crea) { window.__crea = URL.createObjectURL; URL.createObjectURL = (b) => { window.__blob.push(b); return window.__crea(b) } }
        if (!window.__clic) { window.__clic = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__scaricato = this.download; return } return window.__clic.call(this) } }
        window.__scaricato = ''
        document.querySelector('.lab__card[data-lab="cartolina"] [data-svg]').click()
      })()`,
      attesa: 8000,
      codice: `(async () => {
        const b = window.__blob.filter((x) => x.type === 'image/svg+xml').at(-1)
        if (!b || window.__scaricato !== 'pzkko-cartolina.svg') return { ok: false, dice: 'niente ancora (' + window.__scaricato + ')' }
        const s = await b.text()
        const font = (s.match(/@font-face\\{font-family:"(Anton|Special Elite|Permanent Marker)";src:url\\(data:/g) || []).length
        const fuori = [...s.matchAll(/href="([^"]*)"/g)].map((m) => m[1]).filter((h) => !h.startsWith('data:') && !h.startsWith('#'))
        const chiocciola = /<image class="cart-mascotte" href="data:image\\/webp/.test(s)
        const altri = /Shrikhand|Caveat|Oswald|Cartolina (Saluti|Penna|Datario)/.test(s)
        const timbro = document.querySelector('.lab__card[data-lab="cartolina"] .lab__stato').textContent.trim()
        // lo SVG da file è XML: un attributo senza valore lo rompe, e il PNG non si fa più
        const rotto = new DOMParser().parseFromString(s, 'image/svg+xml').querySelector('parsererror')
        if (rotto) return { ok: false, dice: 'lo SVG non è XML valido: ' + rotto.textContent.slice(0, 120) }
        return { ok: font === 3 && !fuori.length && chiocciola && !altri && !s.includes('\\u00b7') && /width="1200" height="630"/.test(s), dice: Math.round(b.size / 1024) + ' kB, ' + font + ' font dentro, ' + (fuori.length ? 'immagini fuori: ' + fuori.slice(0, 3).join(' ') : 'tutte le immagini dentro') + ', chiocciola ' + (chiocciola ? 'dentro' : 'MANCA') + ', il timbro dice «' + timbro + '»' }
      })()`,
    },
    {
      nome: '«Scarica PNG» fa un PNG 1200 × 630 disegnato davvero',
      salva: 'png',
      prima: `(() => { window.__blob = []; window.__scaricato = ''; document.querySelector('.lab__card[data-lab="cartolina"] [data-png]').click() })()`,
      attesa: 10000,
      codice: `(async () => {
        const b = window.__blob.filter((x) => x.type === 'image/png').at(-1)
        if (!b || window.__scaricato !== 'pzkko-cartolina.png') return { ok: false, dice: 'niente ancora (' + window.__scaricato + ')' }
        const im = await createImageBitmap(b)
        const tela = new OffscreenCanvas(im.width, im.height), x = tela.getContext('2d')
        x.drawImage(im, 0, 0)
        // la chiocciola sul muretto: dentro il suo riquadro devono esserci i colori del guscio, non il cielo e basta
        const d = x.getImageData(40, 430, 190, 120).data
        let arancio = 0
        for (let i = 0; i < d.length; i += 4) if (d[i] > 170 && d[i + 1] > 70 && d[i + 1] < 150 && d[i + 2] < 80) arancio++
        const fr = new FileReader(), file = await new Promise((r) => { fr.onload = () => r(fr.result); fr.readAsDataURL(b) })
        return { ok: im.width === 1200 && im.height === 630 && arancio > 300, dice: im.width + '×' + im.height + ', ' + Math.round(b.size / 1024) + ' kB, ' + arancio + ' pixel arancio dove sta la chiocciola', file }
      })()`,
    },
    {
      nome: '«Condividi» passa il PNG al foglio di condivisione, e senza foglio lo scarica',
      prima: `(() => {
        window.__blob = []; window.__scaricato = ''; window.__condiviso = null
        Object.defineProperty(navigator, 'canShare', { value: (d) => !!d?.files?.length, configurable: true })
        Object.defineProperty(navigator, 'share', { value: async (d) => { window.__condiviso = d }, configurable: true })
        document.querySelector('.lab__card[data-lab="cartolina"] [data-share]').click()
      })()`,
      attesa: 10000,
      codice: `(async () => {
        const d = window.__condiviso
        if (!d) return { ok: false, dice: 'il foglio non è stato chiamato' }
        const f = d.files?.[0]
        const timbro = document.querySelector('.lab__card[data-lab="cartolina"] .lab__stato').textContent.trim()
        if (!(f && f.type === 'image/png' && f.name === 'pzkko-cartolina.png' && f.size > 10000 && ['condivisa', 'shared'].includes(timbro))) return { ok: false, dice: 'file ' + (f ? f.name + ' ' + f.type + ' ' + f.size : 'nessuno') + ', timbro «' + timbro + '»' }
        // e senza foglio di condivisione: lo scarica
        if (!window.__senza) {
          window.__senza = true
          Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true })
          document.querySelector('.lab__card[data-lab="cartolina"] [data-share]').click()
        }
        await new Promise((r) => setTimeout(r, 6000))
        return { ok: window.__scaricato === 'pzkko-cartolina.png', dice: 'condiviso ' + f.name + ' (' + Math.round(f.size / 1024) + ' kB); senza foglio: ' + (window.__scaricato ? 'scaricato ' + window.__scaricato : 'NON scaricato') }
      })()`,
    },
    {
      nome: 'il tempo del brano sulla polaroid avanza da solo',
      prima: `window.__tempo = document.querySelector('.lab__card[data-lab="cartolina"] [data-tempo]')?.textContent`,
      attesa: 3500,
      codice: `(() => {
        const t = document.querySelector('.lab__card[data-lab="cartolina"] [data-tempo]')
        if (!t) return { ok: new URLSearchParams(location.search).get('musica') === '0', dice: 'niente brano, niente polaroid' }
        return { ok: t.textContent !== window.__tempo, dice: window.__tempo + ' → ' + t.textContent }
      })()`,
    },
  ],
  stanza: [
    {
      nome: 'la stanza è montata, una sola, con la chiocciola standard e nessuna disegnata a mano',
      codice: `(async () => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const n = c.querySelectorAll('.lab-stanza').length
        const pose = [...c.querySelectorAll('image.stz-mascotte')]
        const standard = pose.length === 2 && pose.every((i) => /^\\/art\\/chiocciola\\/[a-z]+\\.webp$/.test(i.getAttribute('href')))
        const arrivano = (await Promise.all(pose.map((i) => fetch(i.getAttribute('href')).then((r) => r.ok)))).every(Boolean)
        const disegnate = c.querySelectorAll('.stz-lumaca, .stz-antenne, .stz-guscio, .stz-occhi, .stz-cuffie, .stz-zzz').length
        return { ok: n === 1 && standard && arrivano && !disegnate, dice: n + ' stanza, ' + pose.map((i) => i.getAttribute('href')).join(' e ') + (arrivano ? ' (arrivano)' : ' (NON arrivano)') + (disegnate ? ', e ' + disegnate + ' pezzi di lumaca disegnata' : '') }
      })()`,
    },
    {
      nome: 'la chiocciola sta dove dicono i dati: sulla sedia, nella posa vera, o nel letto se dorme',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const vista = [...c.querySelectorAll('image.stz-mascotte')].filter((i) => getComputedStyle(i).display !== 'none')
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), gioco = q.get('gioco') === '1', giro = q.get('luogo') === 'giro'
        // le stesse regole di sceneDi() in comuni.js, riscritte a mano
        let attese
        if (stato === 'offline') attese = ['dorme']
        else if (stato === 'dnd') attese = ['guscio']
        else {
          attese = []
          if (stato === 'idle') attese.push('mangia')
          if (giro) attese.push('auto')
          if (gioco) attese.push('gioca')
          if (musica) attese.push('balla')
          if (app >= 3) attese.push('lavora')
          if (!attese.length) attese = ['striscia']
        }
        if (vista.length !== 1) return { ok: false, dice: vista.length + ' chiocciole visibili' }
        const v = vista[0], dove = v.classList.contains('stz-mascotte--letto') ? 'letto' : 'sedia'
        const ok = (stato === 'offline' ? dove === 'letto' : dove === 'sedia') && attese.includes(v.dataset.scena) && v.getAttribute('href').endsWith('/' + v.dataset.scena + '.webp')
        return { ok, dice: (dove === 'letto' ? 'nel letto' : 'sulla sedia') + ', posa «' + v.dataset.scena + '», vere adesso: ' + attese.join(', ') }
      })()`,
    },
    {
      nome: 'se le scene vere sono più d’una, sulla sedia girano da sole',
      prima: `window.__pose = new Set([document.querySelector('.lab__card[data-lab="stanza"] .stz-mascotte--sedia').dataset.scena])`,
      attesa: 7500,
      codice: `(() => {
        const s = document.querySelector('.lab__card[data-lab="stanza"] .stz-mascotte--sedia').dataset.scena
        window.__pose.add(s)
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5)
        const piu = !['offline', 'dnd'].includes(stato) && musica && app >= 3
        if (!piu) return { ok: window.__pose.size === 1, dice: 'una scena sola, resta «' + s + '»' }
        return { ok: window.__pose.size >= 2, dice: 'pose viste: ' + [...window.__pose].join(', ') }
      })()`,
    },
    {
      nome: 'la luce segue i dati: lampada con lo stato, casse con Spotify, una finestra per app',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]'), box = c.querySelector('.lab-stanza')
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5)
        const lampada = +getComputedStyle(c.querySelector('.lab-stanza__alone')).opacity
        const onde = +getComputedStyle(c.querySelector('.lab-stanza__onde')).opacity
        const accese = c.querySelectorAll('.stz-app[data-on="true"]').length
        const bollino = getComputedStyle(c.querySelector('.stz-badge')).display !== 'none' ? c.querySelector('.lab-stanza__piu').textContent : ''
        const ok = box.dataset.online === String(stato !== 'offline') && (stato !== 'offline' ? lampada > 0 : lampada === 0)
          && (musica ? onde > 0 : onde === 0) && accese === Math.min(app, 6) && bollino === (app > 6 ? '+' + (app - 6) : '')
        return { ok, dice: 'lampada ' + lampada.toFixed(2) + ', casse ' + onde.toFixed(2) + ', ' + accese + ' finestre accese' + (bollino ? ', bollino ' + bollino : '') }
      })()`,
    },
    {
      nome: 'l’orologio e la sveglia dicono l’ora di Roma',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]))
        const h = +p.hour % 24, m = +p.minute
        const sveglia = c.querySelector('[data-sveglia]').textContent
        const minuti = c.querySelector('[data-minuti]').getAttribute('transform')
        const ok = sveglia === String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') && minuti === 'rotate(' + m * 6 + ')'
        return { ok, dice: 'la sveglia dice ' + sveglia + ', la lancetta dei minuti ' + minuti + ', a Roma sono le ' + p.hour + ':' + p.minute }
      })()`,
    },
    {
      nome: 'didascalia e timbro sono solo dati, separati da virgole',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), en = q.get('lang') === 'en'
        const nomi = en ? { online: 'awake', idle: 'on a break', dnd: 'do not disturb', offline: 'asleep' } : { online: 'sveglia', idle: 'in pausa', dnd: 'non disturbare', offline: 'dorme' }
        const attesa = [nomi[stato], musica ? 'Notti magiche in tangenziale' : '', app ? app + (en ? ' apps' : ' app') : ''].filter(Boolean).join(', ')
        const dida = c.querySelector('[data-didascalia]').textContent, timbro = c.querySelector('.lab__stato').textContent.trim()
        return { ok: dida === attesa && timbro === nomi[stato], dice: '«' + dida + '», timbro «' + timbro + '»' }
      })()`,
    },
    {
      nome: 'niente scritte sotto i 10 px, nemmeno dentro lo SVG',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, title')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: piccole.length === 0, dice: piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : 'tutte da 10 px in su' }
      })()`,
    },
    {
      nome: 'solo i caratteri del muro: niente Cascadia, Oswald, Patrick Hand, Shrikhand',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const strani = new Set()
        for (const el of c.querySelectorAll('.lab-stanza text, .lab-stanza p')) {
          const f = getComputedStyle(el).fontFamily
          if (!/Anton|Special Elite|Permanent Marker/.test(f) || /stz |Cascadia|Oswald|Patrick|Shrikhand/i.test(f)) strani.add(f)
        }
        return { ok: strani.size === 0, dice: strani.size ? [...strani].join(' | ') : 'Anton per le cifre, Permanent Marker per la didascalia' }
      })()`,
    },
    {
      nome: 'niente battute, niente manifesti finti, niente tasti per ridere',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="stanza"]')
        const testo = (c.textContent + ' ' + c.querySelector('.lab-stanza__svg').getAttribute('aria-label')).toLowerCase()
        const vietate = ['senza bug', 'lavori in corso', 'pizza', 'cercasi', 'sagra', 'concerto', 'webcam', 'soprattutto a tempo', 'bussa', 'todo', 'deploy', 'specchio', 'caffè', 'pisolino', '\\u00b7'].filter((x) => testo.includes(x))
        const finti = [...c.querySelectorAll('image')].map((i) => i.getAttribute('href')).filter((h) => /manifesti|adesivi/.test(h))
        const tasti = c.querySelectorAll('button, [data-suono], .lab-stanza__fumetto, .lab-stanza__battuta, [data-bussa]').length
        return { ok: !vietate.length && !finti.length && !tasti, dice: vietate.length ? 'ci sono ancora: ' + vietate.join(', ') : finti.length ? 'manifesti: ' + finti.join(', ') : tasti ? tasti + ' tasti o fumetti rimasti' : 'solo la stanza e i suoi dati' }
      })()`,
    },
  ],
  costellazione: [
    {
      nome: 'la carta e la scheda sono montate, coi numeri veri',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="costellazione"]')
        const pezzi = ['.lab-cost__tela', '.lab-cost__scheda', '.lab-cost__lumaca']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        const vecchi = ['.lab-cost__astronoma', '.lab-cost__postit', '.lab-cost__timbro', '.lab-cost__tip', 'svg.lab-cost__lumaca'].filter((q) => c.querySelector(q))
        const timbro = c.querySelector('.lab__stato').textContent.trim()
        const m = /^(\\d+) (progetti|projects), (\\d+) (fili|threads)$/.exec(timbro)
        const scheda = c.querySelector('[data-scheda]')
        const nome = scheda.querySelector('[data-nome]')?.textContent.trim() || ''
        const ok = !mancano.length && !vecchi.length && !!m && +m[1] > 0 && +m[3] > 0 && scheda.dataset.vista === 'carta' && nome === m[1] + ' ' + m[2]
        return { ok, dice: mancano.length ? 'mancano: ' + mancano.join(', ') : vecchi.length ? 'restano: ' + vecchi.join(', ') : 'timbro «' + timbro + '», scheda «' + nome + '» (' + scheda.dataset.vista + ')' }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard e fa quello che fa pzkko',
      codice: `(() => {
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), gioco = q.get('gioco') === '1', giro = q.get('luogo') === 'giro'
        // le stesse regole di comuni.js (sceneDi), riscritte a mano come nella prova della 01
        let attese
        if (stato === 'offline') attese = ['dorme']
        else if (stato === 'dnd') attese = ['guscio']
        else {
          attese = []
          if (stato === 'idle') attese.push('mangia')
          if (giro) attese.push('auto')
          if (gioco) attese.push('gioca')
          if (musica) attese.push('balla')
          if (app >= 3) attese.push('lavora')
          if (!attese.length) attese = ['striscia']
        }
        const img = document.querySelector('.lab__card[data-lab="costellazione"] .lab-cost__lumaca')
        const standard = img.classList.contains('st-mascotte') && /\\/art\\/chiocciola\\//.test(img.getAttribute('src'))
        const posa = img.dataset.scena
        return { ok: standard && attese.includes(posa) && img.getAttribute('src').endsWith('/' + posa + '.webp'), dice: 'mascotte standard: ' + standard + ', posa «' + posa + '» (vere adesso: ' + attese.join(', ') + ')' }
      })()`,
    },
    {
      nome: 'niente scritte sotto i 10 px nella scheda',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="costellazione"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, [aria-hidden="true"]')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: piccole.length === 0, dice: piccole.length ? piccole.slice(0, 4).join(' | ') : 'tutte le scritte da 10 px in su' }
      })()`,
    },
    {
      // la carta è un canvas: si ascolta fillText e strokeText mentre si ridisegna tutto (fondo compreso)
      nome: 'le scritte della carta sono nei caratteri del muro, da 10 px in su, e sono dati',
      prima: `(() => {
        window.__costScritte = []
        const P = CanvasRenderingContext2D.prototype
        window.__costVeri = { f: P.fillText, s: P.strokeText }
        P.fillText = function (t, ...a) { window.__costScritte.push([String(t), this.font]); return window.__costVeri.f.call(this, t, ...a) }
        P.strokeText = function (t, ...a) { window.__costScritte.push([String(t), this.font]); return window.__costVeri.s.call(this, t, ...a) }
        const tela = document.querySelector('.lab-cost__tela')
        tela.style.maxHeight = '430px'
        setTimeout(() => tela.dispatchEvent(new FocusEvent('focus')), 300)
      })()`,
      attesa: 2500,
      codice: `(() => {
        const s = window.__costScritte || []
        const testi = s.map(([t]) => t)
        const fuori = s.filter(([, f]) => !/(Anton|Special Elite)/.test(f) || parseFloat(/(\\d+(\\.\\d+)?)px/.exec(f)?.[1] || 0) < 10)
        const vietate = ['astronoma', 'oroscopo', 'notte insonne', 'osservatorio', 'equinozio', 'eclittica', 'maior', 'voltaica', 'salvadanaio', 'mmxxvi', '\\u00b7'].filter((v) => testi.some((t) => t.toLowerCase().includes(v)))
        const cartiglio = testi.includes('CARTA DEL CIELO') || testi.includes('STAR CHART')
        const ok = s.length > 20 && cartiglio && !fuori.length && !vietate.length
        return { ok, dice: s.length + ' scritte' + (cartiglio ? ', cartiglio sì' : ', manca il cartiglio') + (fuori.length ? ', fuori regola: ' + fuori.slice(0, 3).map(([t, f]) => t + ' (' + f + ')').join(' | ') : '') + (vietate.length ? ', vietate: ' + vietate.join(', ') : '') }
      })()`,
      dopo: `(() => { const P = CanvasRenderingContext2D.prototype; P.fillText = window.__costVeri.f; P.strokeText = window.__costVeri.s; document.querySelector('.lab-cost__tela').style.maxHeight = '' })()`,
    },
    {
      nome: 'solo dati: niente astronoma, niente battute, niente nomi latini',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="costellazione"]')
        const testo = c.innerText.toLowerCase()
        const vietate = ['astronoma', 'oroscopo', 'battuta', 'notte insonne', 'osservatorio', 'cinque euro', 'clic o invio', 'passa sopra per il nome'].filter((x) => testo.includes(x))
        return { ok: vietate.length === 0, dice: vietate.length ? 'restano: ' + vietate.join(', ') : 'scheda e carta, solo dati' }
      })()`,
    },
    {
      nome: 'la tastiera accende una stella e la scheda la scrive, le frecce passano alla prossima',
      prima: `(() => {
        const tela = document.querySelector('.lab-cost__tela')
        tela.dispatchEvent(new FocusEvent('focus'))
        window.__costPrima = document.querySelector('[data-scheda]').dataset.key
        tela.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
      })()`,
      attesa: 800,
      codice: `(() => {
        const scheda = document.querySelector('[data-scheda]')
        const nome = scheda.querySelector('[data-nome]')?.textContent.trim() || ''
        const voce = document.querySelector('.lab-cost .sr').textContent
        const ok = scheda.dataset.vista === 'stella' && !!window.__costPrima && !!scheda.dataset.key && scheda.dataset.key !== window.__costPrima && voce.startsWith(nome + ',') && !!scheda.querySelector('[data-apri]')
        return { ok, dice: 'prima «' + window.__costPrima + '», dopo la freccia «' + scheda.dataset.key + '» (' + nome + '), la voce dice «' + voce.slice(0, 40) + '…»' }
      })()`,
    },
    {
      nome: '«apri il progetto» apre la stella della scheda',
      prima: `(() => {
        window.__costAperti = []
        window.__costLog = console.log
        console.log = (...a) => { if (a[0] === 'open') window.__costAperti.push(a[1]); return window.__costLog(...a) }
        document.querySelector('[data-scheda] [data-apri]').click()
      })()`,
      attesa: 600,
      codice: `(() => {
        const key = document.querySelector('[data-scheda]').dataset.key
        return { ok: window.__costAperti.length === 1 && window.__costAperti[0] === key, dice: 'aperti: ' + (window.__costAperti.join(', ') || 'niente') + ' (scheda: ' + key + ')' }
      })()`,
      dopo: `console.log = window.__costLog`,
    },
    {
      nome: 'Esc spegne la stella e la scheda torna a tutta la carta',
      prima: `document.querySelector('.lab-cost__tela').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))`,
      attesa: 600,
      codice: `(() => {
        const scheda = document.querySelector('[data-scheda]')
        return { ok: scheda.dataset.vista === 'carta' && !scheda.dataset.key && !scheda.querySelector('[data-apri]'), dice: 'scheda: ' + scheda.dataset.vista + ', tasto apri: ' + !!scheda.querySelector('[data-apri]') }
      })()`,
    },
    {
      // la carta è un canvas: si guarda il pixel dove la stella viene portata, prima (cielo) e durante (il disco bianco)
      nome: 'una stella si trascina dove va il mouse, senza aprire niente',
      prima: `(() => {
        window.__costAperti = []
        window.__costLog = console.log
        console.log = (...a) => { if (a[0] === 'open') window.__costAperti.push(a[1]); return window.__costLog(...a) }
      })()`,
      codice: `(async () => {
        const c = document.querySelector('.lab-cost__tela'), r = c.getBoundingClientRect(), scheda = document.querySelector('[data-scheda]')
        const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1, isPrimary: true, bubbles: true, button: 0, buttons: t === 'pointerup' ? 0 : 1 }))
        const quadro = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))
        const luce = (X, Y) => {
          const k = c.width / r.width, d = c.getContext('2d').getImageData(Math.round((X - r.left) * k) - 2, Math.round((Y - r.top) * k) - 2, 5, 5).data
          let m = 0
          for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i] + d[i + 1] + d[i + 2])
          return m
        }
        const cerca = (x0, y0, x1, y1) => {
          for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) { ev('pointermove', x, y); if (c.style.cursor === 'pointer') return [x, y, scheda.dataset.key] }
          return null
        }
        const p = cerca(r.left + r.width * 0.3, r.top + r.height * 0.3, r.left + r.width * 0.7, r.top + r.height * 0.7)
        if (!p) return { ok: false, dice: 'nessuna stella sotto il mouse' }
        const [x, y, key] = p
        // un posto di cielo vuoto lì vicino, dove portarla
        let meta = null
        for (const [dx, dy] of [[70, 50], [-70, 50], [70, -50], [-70, -50], [90, 0], [-90, 0], [0, 70], [0, -70]]) {
          const X = x + dx, Y = y + dy
          if (X < r.left + 30 || X > r.right - 30 || Y < r.top + 30 || Y > r.bottom - 30) continue
          ev('pointermove', X, Y)
          if (c.style.cursor !== 'pointer' && luce(X, Y) < 600) { meta = [X, Y]; break }
        }
        if (!meta) return { ok: false, dice: 'nessun posto vuoto vicino a «' + key + '»' }
        ev('pointermove', x, y)
        const prima = luce(meta[0], meta[1])
        ev('pointerdown', x, y)
        for (let k = 1; k <= 12; k++) ev('pointermove', x + (meta[0] - x) * k / 12, y + (meta[1] - y) * k / 12)
        await quadro()
        const durante = luce(meta[0], meta[1])
        ev('pointerup', meta[0], meta[1])
        await new Promise((f) => setTimeout(f, 300))
        console.log = window.__costLog
        return { ok: prima < 600 && durante >= 690 && window.__costAperti.length === 0, dice: '«' + key + '» portata nel cielo vuoto: luce prima ' + prima + ', durante ' + durante + ', aperti: ' + window.__costAperti.length }
      })()`,
    },
  ],
  sole: [
    {
      nome: 'la stampa e i quattro biglietti sono montati, coi numeri calcolati',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="sole"]')
        const pezzi = ['.lab-sole__foto svg', '.lab-sole__cursore[role="slider"]', '.lab-sole__lumaca']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        const v = (k) => c.querySelector('[data-' + k + ']')?.textContent.trim() || ''
        const forme = { alba: /^\\d\\d:\\d\\d$/, tramonto: /^\\d\\d:\\d\\d$/, durata: /^\\d+h \\d\\dm$/, altezza: /^-?\\d+[,.]\\d°$/ }
        const storti = Object.entries(forme).filter(([k, re]) => !re.test(v(k))).map(([k]) => k + '=«' + v(k) + '»')
        const tagliandi = ['alba', 'tramonto', 'durata', 'altezza'].map((k) => v(k + '-tagliando'))
        const vuoti = tagliandi.filter((x) => !x || x === '—')
        const ok = !mancano.length && c.querySelectorAll('.lab-sole__biglietto').length === 4 && !storti.length && !vuoti.length
        return { ok, dice: mancano.length ? 'mancano: ' + mancano.join(', ') : storti.length ? 'storti: ' + storti.join(', ') : ['alba', 'tramonto', 'durata', 'altezza'].map(v).join(' | ') + ' / ' + tagliandi.join(' | ') }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard e dorme col sole sotto l’orizzonte',
      codice: `(() => {
        const img = document.querySelector('.lab__card[data-lab="sole"] .lab-sole__lumaca')
        const standard = img.classList.contains('st-mascotte') && /\\/art\\/chiocciola\\//.test(img.getAttribute('src'))
        const alt = parseFloat(document.querySelector('[data-altezza]').textContent.replace(',', '.').replace('−', '-'))
        const attesa = alt > -0.833 ? 'striscia' : 'dorme'
        const disegnate = document.querySelectorAll('.lab-sole svg .s-guscio, .lab-sole__corda, .lab-sole__lombrico, .lab-sole__fumetto').length
        return { ok: standard && img.dataset.scena === attesa && img.getAttribute('src').endsWith('/' + attesa + '.webp') && !disegnate, dice: 'mascotte standard: ' + standard + ', sole a ' + alt + '°, posa «' + img.dataset.scena + '» (attesa «' + attesa + '»), pezzi disegnati rimasti: ' + disegnate }
      })()`,
    },
    {
      nome: 'niente scritte sotto i 10 px, e nella stampa solo Anton',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="sole"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        const svg = [...c.querySelectorAll('.lab-sole svg text')]
        const altri = svg.filter((t) => !/^"?Anton/.test(getComputedStyle(t).fontFamily)).map((t) => t.textContent + ' (' + getComputedStyle(t).fontFamily.split(',')[0] + ')')
        return { ok: !piccole.length && !altri.length && svg.length > 0, dice: (piccole.length ? piccole.slice(0, 4).join(' | ') : 'tutte da 10 px in su') + ', ' + svg.length + ' scritte nella stampa' + (altri.length ? ', fuori carattere: ' + altri.slice(0, 3).join(' | ') : ', tutte in Anton') }
      })()`,
    },
    {
      nome: 'solo dati: niente battute, niente fumetto, niente biglietti per scherzo',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="sole"]')
        const testo = c.innerText.toLowerCase()
        const vietate = ['dorme qui', 'battut', 'andata', 'ritorno', 'validità', 'quota', 'fig. 1', 'trascina il cielo per', 'permettendo', 'zzz', 'salgo', 'di notte passa'].filter((x) => testo.includes(x))
        const pezzi = ['.lab-sole__postit', '.lab-sole__altra', '.lab-sole__fumetto', '.lab-sole__didascalia', '.lab__nota'].filter((q) => c.querySelector(q))
        const tasti = c.querySelectorAll('button').length
        return { ok: !vietate.length && !pezzi.length && tasti === 0, dice: vietate.length ? 'restano: ' + vietate.join(', ') : pezzi.length ? 'restano i pezzi: ' + pezzi.join(', ') : 'solo i numeri, ' + tasti + ' tasti (il cielo stesso è il comando)' }
      })()`,
    },
    {
      nome: 'il timbro dice com’è il cielo adesso',
      codice: `(() => {
        const alt = parseFloat(document.querySelector('[data-altezza]').textContent.replace(',', '.'))
        const en = document.documentElement.lang === 'en'
        const attesa = alt < -6 ? (en ? 'night' : 'notte') : alt < -0.833 ? (en ? 'blue hour' : 'ora blu') : alt < 6 ? (en ? 'golden hour' : 'ora d’oro') : (en ? 'day' : 'giorno')
        const timbro = document.querySelector('.lab__card[data-lab="sole"] .lab__stato')
        return { ok: timbro.textContent.trim() === attesa && !timbro.textContent.includes('\\u00b7'), dice: 'timbro «' + timbro.textContent.trim() + '», sole a ' + alt + '° (atteso «' + attesa + '»)' }
      })()`,
    },
    {
      nome: 'le frecce spostano l’ora del cielo e il cartellino la scrive',
      prima: `(() => {
        const c = document.querySelector('.lab-sole__cursore')
        window.__solePrima = { ora: +c.getAttribute('aria-valuenow'), alt: document.querySelector('[data-altezza]').textContent }
        for (let i = 0; i < 24; i++) c.dispatchEvent(new KeyboardEvent('keydown', { key: window.__solePrima.ora < 720 ? 'ArrowRight' : 'ArrowLeft', bubbles: true, cancelable: true }))
      })()`,
      attesa: 800,
      codice: `(() => {
        const c = document.querySelector('.lab-sole__cursore'), chip = document.querySelector('.lab-sole__ora')
        const ora = +c.getAttribute('aria-valuenow'), alt = document.querySelector('[data-altezza]').textContent
        const spostata = Math.abs(Math.abs(ora - window.__solePrima.ora) - 360) <= 2
        const scritta = !chip.hidden && chip.textContent.trim() === c.getAttribute('aria-valuetext').split(',')[0]
        const ok = document.querySelector('.lab-sole').dataset.anteprima === '1' && spostata && scritta && alt !== window.__solePrima.alt
        return { ok, dice: 'da ' + window.__solePrima.ora + ' a ' + ora + ' minuti, altezza da ' + window.__solePrima.alt + ' a ' + alt + ', cartellino «' + chip.textContent.trim() + '»' + (chip.hidden ? ' (nascosto)' : '') }
      })()`,
    },
    {
      nome: 'Esc riavvolge il metro su adesso e il cartellino sparisce',
      prima: `document.querySelector('.lab-sole__cursore').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))`,
      attesa: 2000,
      codice: `(() => {
        const c = document.querySelector('.lab-sole__cursore'), chip = document.querySelector('.lab-sole__ora')
        const d = new Date(), adesso = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(d) * 60 + d.getMinutes()
        const ora = +c.getAttribute('aria-valuenow')
        const ok = document.querySelector('.lab-sole').dataset.anteprima === '0' && chip.hidden && Math.abs(ora - adesso) <= 2
        return { ok, dice: 'anteprima ' + document.querySelector('.lab-sole').dataset.anteprima + ', il metro segna ' + ora + ' (adesso ' + adesso + '), cartellino ' + (chip.hidden ? 'nascosto' : 'visibile') }
      })()`,
    },
    {
      nome: 'trascinare il cielo cambia l’ora, lasciarlo la riporta ad adesso',
      codice: `(async () => {
        const c = document.querySelector('.lab-sole__cursore'), r = c.getBoundingClientRect(), foto = document.querySelector('.lab-sole')
        const ev = (t, x) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: r.top + r.height * 0.3, pointerType: 'mouse', pointerId: 1, isPrimary: true, bubbles: true, button: 0 }))
        const prima = +c.getAttribute('aria-valuenow')
        const x0 = r.left + r.width * (prima < 720 ? 0.2 : 0.8), x1 = r.left + r.width * (prima < 720 ? 0.75 : 0.25)
        ev('pointerdown', x0)
        for (let k = 1; k <= 10; k++) ev('pointermove', x0 + (x1 - x0) * k / 10)
        await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))
        const durante = +c.getAttribute('aria-valuenow'), anteprima = foto.dataset.anteprima
        ev('pointerup', x1)
        await new Promise((f) => setTimeout(f, 1200))
        const dopo = +c.getAttribute('aria-valuenow')
        const ok = anteprima === '1' && Math.abs(durante - prima) > 200 && Math.abs(dopo - prima) <= 2 && foto.dataset.anteprima === '0'
        return { ok, dice: 'adesso ' + prima + ', trascinando ' + durante + ' (anteprima ' + anteprima + '), lasciato ' + dopo }
      })()`,
    },
  ],
  radio: [
    {
      nome: 'il boombox è montato, uno solo, coi suoi pezzi',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const pezzi = ['.lab-radio__cielo', '.lab-radio__play', '.lab-radio__volume input', '.lab-radio__vfd canvas', '.lab-radio__sintonia', '.lab-radio__cassetta', '.lab-radio__manopola', '.st-spia']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        const n = c.querySelectorAll('.lab-radio').length
        return { ok: n === 1 && mancano.length === 0, dice: mancano.length ? 'mancano ' + mancano.join(', ') : n + ' radio, ' + c.querySelectorAll('button').length + ' tasto, ' + c.querySelectorAll('input').length + ' cursore' }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard, e da spenta dorme',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const img = c.querySelector('.lab-radio__cielo img.st-mascotte')
        const standard = !!img && /\\/art\\/chiocciola\\/dorme\\.webp$/.test(img.getAttribute('src')) && img.dataset.scena === 'dorme'
        // la lumaca disegnata a mano nel modulo (svg con testa, occhi, cuffie) non c'è più
        const disegnate = c.querySelectorAll('.lab-radio__testa, .lab-radio__occhiali, .lab-radio__zzz, .lab-radio__dj svg').length
        return { ok: standard && disegnate === 0 && c.querySelectorAll('.st-mascotte').length === 1, dice: img ? 'mascotte «' + img.dataset.scena + '» da ' + img.getAttribute('src') + (disegnate ? ', ma restano ' + disegnate + ' pezzi disegnati' : '') : 'nessuna mascotte' }
      })()`,
    },
    {
      nome: 'nessuna scritta sotto i 10 px, nemmeno quelle stampate sull’oggetto',
      // anche le aria-hidden: sono scritte che si vedono (la scala della sintonia, le sigle)
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          const p = n.parentElement
          if (!n.nodeValue.trim() || p.closest('.sr') || !p.getClientRects().length) continue
          const px = parseFloat(getComputedStyle(p).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        // e niente testo dentro gli SVG, che si rimpicciolisce con loro
        const svg = c.querySelectorAll('.lab-radio svg text').length
        return { ok: piccole.length === 0 && svg === 0, dice: piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : svg ? svg + ' scritte dentro gli SVG' : 'tutte da 10 px in su, nessuna dentro gli SVG' }
      })()`,
    },
    {
      nome: 'niente battute, niente targhette inventate, niente «in onda»',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const testo = (c.innerText + ' ' + c.textContent).toLowerCase()
        const vietate = ['nessuno ha chiesto', 'nobody asked', 'condominio', 'house rules', 'spotify', 'ascoltatori', 'listeners', 'full logic', 'pzk-888', '2-way', 'premi qui', 'press here', 'in onda', 'on air', 'dal vivo', 'generated live', 'mixtape', 'c-60', '88.8', 'battuta', 'kHz']
          .filter((x) => testo.includes(x.toLowerCase()))
        if (/\\bnoi\\b/.test(testo)) vietate.push('noi')
        const finti = c.querySelectorAll('[data-k], [data-dj], [data-fumetto], .lab-radio__postit, .lab-radio__timbro, .lab-radio__motto, .lab-radio__targhe, .lab__nota').length
        return { ok: vietate.length === 0 && finti === 0, dice: vietate.length ? 'restano: ' + vietate.join(', ') : finti ? finti + ' pezzi finti ancora montati' : 'solo dati e comandi veri' }
      })()`,
    },
    {
      nome: 'il display, la sintonia e la cassetta dicono il seme vero',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const radio = c.querySelector('.lab-radio')
        const bpm = Number(c.querySelector('[data-bpm]').textContent)
        const suono = c.querySelector('[data-suono]').textContent.trim()
        const ago = Number(radio.style.getPropertyValue('--ago'))
        const etichetta = c.querySelector('[data-cassetta]').textContent.trim()
        const prova = window.__studioProva
        const m = prova?.VETRINA?.musica
        const attesa = m ? m.titolo : null
        const ok = Number.isInteger(bpm) && bpm >= 74 && bpm <= 108
          && Math.abs(ago - (bpm - 70) / 40) < 0.001
          && /^(onda .+, scala .+, tonica \\d+ Hz|.+ wave, .+ scale, root \\d+ Hz)$/.test(suono)
          && (attesa === null ? etichetta.length > 0 : etichetta === attesa)
        return { ok, dice: bpm + ' bpm, lancetta a ' + ago.toFixed(3) + ', «' + suono + '», cassetta «' + etichetta + '»' }
      })()`,
    },
    {
      nome: 'il tasto accende: la chiocciola balla, la spia si accende, le barre si muovono, il timbro dice i battiti',
      gesto: true,
      prima: `document.querySelector('.lab__card[data-lab="radio"] [data-play]').click()`,
      attesa: 4000,
      codice: `(() => {
        if (!(window.AudioContext || window.webkitAudioContext)) return { ok: true, dice: 'Web Audio non c’è, saltata' }
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const b = c.querySelector('[data-play]'), radio = c.querySelector('.lab-radio')
        const img = c.querySelector('.lab-radio__cielo .st-mascotte'), spia = c.querySelector('.lab-radio__marca .st-spia')
        const timbro = c.querySelector('.lab__stato').textContent.trim()
        const tela = c.querySelector('.lab-radio__barre'), x = tela.getContext('2d')
        const px = x.getImageData(0, 0, tela.width, tela.height).data
        let accesi = 0
        for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200 && px[i + 1] > 200) accesi++
        const giu = getComputedStyle(b).transform !== 'none'
        const ok = b.getAttribute('aria-pressed') === 'true' && radio.dataset.on === '1' && img.dataset.scena === 'balla' && /balla\\.webp$/.test(img.getAttribute('src'))
          && spia.dataset.tono === 'verde' && accesi > 20 && /\\d+ bpm/.test(timbro) && giu && /spegni|turn off/.test(b.textContent)
        return { ok, dice: 'tasto ' + b.getAttribute('aria-pressed') + (giu ? ' (agganciato giù)' : '') + ', chiocciola «' + img.dataset.scena + '», spia ' + spia.dataset.tono + ', ' + accesi + ' pixel accesi sulle barre, timbro «' + timbro + '»' }
      })()`,
    },
    {
      nome: 'gli altoparlanti pompano coi bassi veri dell’analizzatore',
      attesa: 3000,
      codice: `(() => {
        const radio = document.querySelector('.lab__card[data-lab="radio"] .lab-radio')
        if (radio.dataset.on !== '1') return { ok: false, dice: 'la radio non è accesa' }
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { ok: true, dice: 'movimento ridotto: i coni stanno fermi apposta' }
        window.__bassi = window.__bassi || new Set()
        window.__bassi.add(radio.style.getPropertyValue('--bassi'))
        return { ok: [...window.__bassi].some((v) => Number(v) > 0), dice: 'valori visti: ' + [...window.__bassi].join(', ') }
      })()`,
    },
    {
      nome: 'il tasto spegne: la chiocciola torna a dormire e la spia si spegne',
      gesto: true,
      prima: `document.querySelector('.lab__card[data-lab="radio"] [data-play]').click()`,
      attesa: 2000,
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const b = c.querySelector('[data-play]'), radio = c.querySelector('.lab-radio')
        const img = c.querySelector('.lab-radio__cielo .st-mascotte'), spia = c.querySelector('.lab-radio__marca .st-spia')
        const timbro = c.querySelector('.lab__stato').textContent.trim()
        const ok = b.getAttribute('aria-pressed') === 'false' && radio.dataset.on === '0' && img.dataset.scena === 'dorme' && spia.dataset.tono === 'spento' && /spenta|off/.test(timbro)
        return { ok, dice: 'tasto ' + b.getAttribute('aria-pressed') + ', chiocciola «' + img.dataset.scena + '», spia ' + spia.dataset.tono + ', timbro «' + timbro + '»' }
      })()`,
    },
    {
      nome: 'il cursore del volume gira la manopola e se lo ricorda',
      prima: `(() => { const v = document.querySelector('.lab__card[data-lab="radio"] [data-volume]'); v.value = '20'; v.dispatchEvent(new Event('input', { bubbles: true })) })()`,
      attesa: 1000,
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="radio"]')
        const radio = c.querySelector('.lab-radio')
        const giro = getComputedStyle(c.querySelector('.lab-radio__manopola'), '::after').rotate
        let memoria = null
        try { memoria = localStorage.getItem('pzkko-lab-radio') } catch {}
        const ok = radio.style.getPropertyValue('--vol') === '0.2' && memoria === '20' && parseFloat(giro) === -81
        return { ok, dice: '--vol ' + radio.style.getPropertyValue('--vol') + ', memoria ' + memoria + ', segno della manopola a ' + giro }
      })()`,
      dopo: `(() => { const v = document.querySelector('.lab__card[data-lab="radio"] [data-volume]'); v.value = '55'; v.dispatchEvent(new Event('input', { bubbles: true })) })()`,
    },
    {
      nome: 'il tasto a pianoforte sporge, senza aloni attorno',
      codice: `(() => {
        const b = document.querySelector('.lab__card[data-lab="radio"] [data-play]')
        const s = getComputedStyle(b)
        // lo spessore del tasto è un'ombra piena sotto (offset verticale, niente sfocatura); niente contorni a riposo
        const spessore = /rgb\\([^)]*\\) 0px [1-9][\\d.]*px 0px/.test(s.boxShadow)
        const alone = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
        return { ok: spessore && !alone, dice: (spessore ? 'sporge' : 'non sporge') + ', ' + (alone ? 'ha un contorno' : 'niente contorni') }
      })()`,
    },
  ],
  clip: [
    {
      nome: 'la videocamera e il ciak sono montati, coi loro pezzi',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="clip"]')
        const pezzi = ['.lab-clip canvas.lab-clip__tela', '.lab-clip__velo', '[data-beep]', '.lab-clip__spia .st-spia', '.lab-clip__ciak', '[data-ciakn]', '[data-registra]']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        const tela = c.querySelector('canvas')
        return { ok: mancano.length === 0 && tela.width === 720 && tela.height === 720 && c.querySelectorAll('.lab-clip').length === 1, dice: mancano.length ? 'mancano ' + mancano.join(', ') : 'tela ' + tela.width + '×' + tela.height + ', ciak ' + c.querySelector('[data-ciakn]').textContent }
      })()`,
    },
    {
      nome: 'la chiocciola della clip è quella standard, con la posa vera di adesso',
      // si guarda quale immagine è arrivata e che sulla tela, dove sta la chiocciola, ci sia la terracotta del guscio
      attesa: 7000,
      codice: `(() => {
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', idle = stato === 'idle'
        const attesa = stato === 'offline' ? 'dorme' : stato === 'dnd' ? 'guscio' : idle ? 'mangia' : q.get('luogo') === 'giro' ? 'auto' : musica ? 'balla' : 'lavora'
        const arrivata = performance.getEntriesByType('resource').some((e) => e.name.includes('/art/chiocciola/' + attesa + '.webp'))
        const tela = document.querySelector('.lab-clip__tela'), x = tela.getContext('2d')
        const px = x.getImageData(440, 300, 280, 332).data
        let guscio = 0
        for (let i = 0; i < px.length; i += 4) if (px[i] > 170 && px[i + 1] > 70 && px[i + 1] < 140 && px[i + 2] < 70) guscio++
        return { ok: arrivata && guscio > 800, dice: 'posa attesa «' + attesa + '», ' + (arrivata ? 'immagine arrivata' : 'immagine NON chiesta') + ', ' + guscio + ' punti di terracotta sulla tela' }
      })()`,
    },
    {
      nome: 'sulla tela solo i caratteri del muro, già arrivati, e nessuna battuta né «·»',
      // per un giro intero si ascolta tutto quello che la tela scrive, col carattere che usa
      prima: `(() => {
        const P = CanvasRenderingContext2D.prototype
        window.__scritte = []
        window.__fillText = P.fillText; window.__strokeText = P.strokeText
        const spia = (orig) => function (testo, ...r) { if (this.canvas.classList?.contains('lab-clip__tela')) window.__scritte.push([String(testo), this.font]); return orig.call(this, testo, ...r) }
        P.fillText = spia(window.__fillText); P.strokeText = spia(window.__strokeText)
        setTimeout(() => { P.fillText = window.__fillText; P.strokeText = window.__strokeText; window.__ascoltato = true }, 6500)
      })()`,
      attesa: 8000,
      codice: `(() => {
        if (!window.__ascoltato) return { ok: false, dice: 'sto ancora ascoltando' }
        // il primo carattere della pila è quello che si voleva (Chrome toglie le virgolette ai nomi di una parola)
        const MURO = ['Anton', 'Permanent Marker', 'Special Elite', 'Fake Receipt']
        const primo = (f) => f.replace(/^.*?\\d+(?:\\.\\d+)?px\\s+/, '').split(',')[0].replace(/["']/g, '').trim()
        const fuori = [], vietate = [], scarse = new Set()
        const parole = ['in diretta', 'on air', 'in onda', 'replica', 'rerun', 'pzkko tv', 'canale', 'karaoke', 'multa', 'fined', 'autovelox', 'km/h', 'torno subito', 'back soon', 'sigla', 'lato a', 'canticchia', 'zzz', 'silenzio in sala', 'si lavora']
        for (const [s, f] of window.__scritte) {
          if (!MURO.includes(primo(f))) fuori.push(f)
          else if (!document.fonts.check(f)) scarse.add(f)
          const l = s.toLowerCase()
          if (s.includes('\\u00b7')) vietate.push(s)
          for (const p of parole) if (l.includes(p)) vietate.push(s)
        }
        const n = window.__scritte.length, uniche = new Set(window.__scritte.map(([s]) => s)).size
        return { ok: n > 50 && !fuori.length && !vietate.length && !scarse.size, dice: fuori.length ? 'caratteri fuori dal muro: ' + [...new Set(fuori)].slice(0, 3).join(' | ') : vietate.length ? 'scritte vietate: ' + [...new Set(vietate)].slice(0, 3).join(' | ') : scarse.size ? 'dipinte prima che il carattere arrivasse: ' + [...scarse].join(' | ') : n + ' scritte in un giro (' + uniche + ' diverse), tutte coi caratteri del muro' }
      })()`,
    },
    {
      nome: 'nessuna scritta sotto i 10 px, nemmeno sul corpo della videocamera e sul ciak',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="clip"]')
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          const p = n.parentElement
          if (!n.nodeValue.trim() || p.closest('.sr') || !p.getClientRects().length) continue
          const px = parseFloat(getComputedStyle(p).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: piccole.length === 0, dice: piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : 'tutte da 10 px in su' }
      })()`,
    },
    {
      nome: 'fuori dalla tela niente battute, niente spiegazioni, niente sigle inventate',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="clip"]')
        const testo = (c.innerText + ' ' + c.textContent).toLowerCase()
        const vietate = ['tocca lo schermo', 'tap the screen', 'risponde', 'pzkko tv', 'rullo', 'a·07', '30p', 'hd 720', 'canticchiala', 'hum the tune', 'replica', 'in diretta', 'girata alle', 'shot at'].filter((x) => testo.includes(x))
        const pezzi = c.querySelectorAll('.lab-clip__dida, .lab-clip__fmt, .lab-clip__batt, .lab-clip__sp, .lab__nota').length
        return { ok: vietate.length === 0 && pezzi === 0, dice: vietate.length ? 'restano: ' + vietate.join(', ') : pezzi ? pezzi + ' pezzi tolti ancora montati' : 'solo oggetti e dati' }
      })()`,
    },
    {
      nome: 'toccare lo schermo non fa niente: non è un tasto',
      codice: `(() => {
        const tela = document.querySelector('.lab-clip__tela')
        return { ok: getComputedStyle(tela).cursor !== 'pointer' && !tela.onclick, dice: 'cursore «' + getComputedStyle(tela).cursor + '»' }
      })()`,
    },
    {
      nome: 'il tasto BEEP spegne e riaccende i suoni, e scende quando si preme',
      prima: `(() => {
        const b = document.querySelector('[data-beep]')
        b.click(); window.__beep1 = b.getAttribute('aria-pressed')
        b.click(); window.__beep2 = b.getAttribute('aria-pressed')
      })()`,
      codice: `(() => {
        const b = document.querySelector('[data-beep]')
        const spento = window.__beep1 === 'false', acceso = window.__beep2 === 'true'
        const s = getComputedStyle(b)
        const sporge = /rgb\\([^)]*\\) 0px [1-9][\\d.]*px 0px/.test(s.boxShadow)
        return { ok: spento && acceso && sporge, dice: 'spento ' + spento + ', riacceso ' + acceso + ', ' + (sporge ? 'sporge dal corpo' : 'non sporge') }
      })()`,
    },
    {
      nome: 'registra: conto alla rovescia, poi REC, il ciak sbatte, la spia è rossa',
      gesto: true,
      prima: `document.querySelector('[data-registra]').click()`,
      attesa: 5000,
      codice: `(() => {
        if (!window.MediaRecorder) return { ok: true, dice: 'MediaRecorder non c’è, saltata' }
        const c = document.querySelector('.lab__card[data-lab="clip"]')
        const cam = c.querySelector('.lab-clip'), ciak = c.querySelector('.lab-clip__ciak'), spia = c.querySelector('.lab-clip__spia .st-spia')
        const rec = c.querySelector('[data-rec]'), timbro = c.querySelector('.lab__stato')
        const ok = cam.dataset.stato === 'rec' && ciak.dataset.stato === 'rec' && ciak.dataset.batte === '1' && !rec.hidden && spia.dataset.tono === 'rosso' && timbro.dataset.tono === 'acceso'
        return { ok, dice: 'videocamera «' + cam.dataset.stato + '», ciak «' + ciak.dataset.stato + '», spia ' + spia.dataset.tono + ', timbro «' + timbro.textContent.trim() + '»' }
      })()`,
    },
    {
      nome: 'dopo sei secondi esce la polaroid col video vero, 720 × 720, e i tasti per scaricarla e mandarla',
      attesa: 12000,
      codice: `(() => {
        if (!window.MediaRecorder) return { ok: true, dice: 'MediaRecorder non c’è, saltata' }
        const c = document.querySelector('.lab__card[data-lab="clip"]')
        const foto = c.querySelector('[data-foto]'), v = c.querySelector('[data-video]'), timbro = c.querySelector('.lab__stato')
        const spia = c.querySelector('.lab-clip__spia .st-spia')
        const tasti = !c.querySelector('[data-scarica]').hidden && !c.querySelector('[data-condividi]').hidden
        const dida = c.querySelector('[data-didafoto]').textContent
        const ok = !foto.hidden && v.src.startsWith('blob:') && v.videoWidth === 720 && v.videoHeight === 720 && tasti && spia.dataset.tono === 'verde' && timbro.dataset.tono === 'ok' && !dida.includes('\\u00b7')
        return { ok, dice: 'polaroid ' + (foto.hidden ? 'nascosta' : 'fuori') + ', video ' + v.videoWidth + '×' + v.videoHeight + ', tasti ' + (tasti ? 'accesi' : 'spenti') + ', timbro «' + timbro.textContent.trim() + '», didascalia «' + dida.replace(/\\n/g, ' / ') + '»' }
      })()`,
    },
    {
      nome: '«scarica la clip» scarica davvero il file del video',
      prima: `(() => {
        window.__clicVero = HTMLAnchorElement.prototype.click
        HTMLAnchorElement.prototype.click = function () { if (this.download) window.__scaricato = { nome: this.download, href: this.href } ; else return window.__clicVero.call(this) }
        document.querySelector('[data-scarica]').click()
        HTMLAnchorElement.prototype.click = window.__clicVero
      })()`,
      attesa: 1000,
      codice: `(() => {
        const s = window.__scaricato
        return { ok: !!s && /^pzkko-clip\\.(webm|mp4)$/.test(s.nome) && s.href.startsWith('blob:'), dice: s ? s.nome + ' da ' + s.href.slice(0, 20) + '…' : 'non ha scaricato niente' }
      })()`,
    },
    {
      nome: '«condividi» manda il file al foglio di condivisione',
      prima: `(() => {
        window.__condiviso = null
        Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
        Object.defineProperty(navigator, 'share', { value: async (d) => { window.__condiviso = d }, configurable: true })
        document.querySelector('[data-condividi]').click()
      })()`,
      attesa: 1500,
      codice: `(() => {
        const d = window.__condiviso, f = d?.files?.[0]
        return { ok: !!f && /^pzkko-clip\\.(webm|mp4)$/.test(f.name) && /^video\\//.test(f.type) && f.size > 1000, dice: f ? f.name + ', ' + f.type + ', ' + Math.round(f.size / 1024) + ' kB' : 'niente condiviso' }
      })()`,
      dopo: `(() => { delete navigator.canShare; delete navigator.share })()`,
    },
  ],
  quadro: [
    {
      nome: 'la cornice, il quadro e la didascalia sono montati, coi dati veri del brano',
      attesa: 3000,
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="quadro"]')
        const pezzi = ['.lab-quadro', '.lab-quadro__tela', '.lab-quadro__targa', '.lab-quadro__tavolozza', '.lab-quadro__custode']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        if (mancano.length) return { ok: false, dice: 'mancano ' + mancano.join(', ') }
        const m = window.__studioProva.VETRINA.musica
        const testo = (q) => { const e = c.querySelector(q); return e && !e.hidden ? e.textContent.trim() : '' }
        const titolo = testo('[data-titolo]'), autore = testo('[data-autore]'), album = testo('[data-album]'), durata = testo('[data-misure]')
        const fermo = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
        const ok = m
          ? titolo === m.titolo && autore === m.artista && album === m.album && durata === fermo(m.fine - m.inizio)
          : titolo === (document.documentElement.lang === 'en' ? 'no music' : 'nessuna musica') && !autore && !album && !durata
        return { ok, dice: '«' + titolo + '», ' + (autore || 'senza artista') + ', ' + (album || 'senza album') + ', ' + (durata || 'senza durata') }
      })()`,
    },
    {
      nome: 'i colori della didascalia sono gli stessi della tavolozza, e sono codici veri',
      attesa: 3000,
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="quadro"]')
        const scritti = [...c.querySelectorAll('.lab-quadro__colori span')].map((s) => s.textContent.trim().toLowerCase())
        const hex = (x) => '#' + x.match(/\\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('')
        const spremuti = [...c.querySelectorAll('.lab-quadro__palette i')].map((i) => hex(getComputedStyle(i).backgroundColor))
        const ok = scritti.length >= 4 && scritti.length <= 5 && scritti.every((s) => /^#[0-9a-f]{6}$/.test(s)) && scritti.join() === spremuti.join()
        return { ok, dice: scritti.join(' ') + (ok ? '' : ' contro ' + spremuti.join(' ')) }
      })()`,
    },
    {
      nome: 'senza musica il quadro si dipinge coi colori del muro, e lo dice',
      codice: `(() => {
        if (new URLSearchParams(location.search).get('musica') !== '0') return { ok: true, dice: 'c’è un brano, questa prova si fa con ?musica=0' }
        const c = document.querySelector('.lab__card[data-lab="quadro"]')
        const colori = [...c.querySelectorAll('.lab-quadro__colori span')].map((s) => s.textContent.trim()).join(' ')
        const timbro = c.querySelector('.lab__stato').textContent.trim()
        const soggetto = c.querySelector('.lab-quadro').dataset.soggetto
        const ok = colori === '#B3121F #1446A0 #FFD400 #F2EEE3 #161616' && timbro === (document.documentElement.lang === 'en' ? 'no music' : 'senza musica') && soggetto === 'ritratto'
        return { ok, dice: colori + ', timbro «' + timbro + '», soggetto ' + soggetto }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard, seduta sulla cornice, e fa una scena vera di adesso',
      codice: `(() => {
        const img = document.querySelector('.lab-quadro__custode img')
        const standard = !!img && img.classList.contains('st-mascotte') && /\\/art\\/chiocciola\\/[a-z]+\\.webp$/.test(img.getAttribute('src'))
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), gioco = q.get('gioco') === '1', giro = q.get('luogo') === 'giro'
        // le stesse regole di sceneDi() in comuni.js, riscritte a mano come nella prova di pip
        let attese
        if (stato === 'offline') attese = ['dorme']
        else if (stato === 'dnd') attese = ['guscio']
        else {
          attese = []
          if (stato === 'idle') attese.push('mangia')
          if (giro) attese.push('auto')
          if (gioco) attese.push('gioca')
          if (musica) attese.push('balla')
          if (app >= 3) attese.push('lavora')
          if (!attese.length) attese = ['striscia']
        }
        const s = img?.dataset.scena
        return { ok: standard && attese.includes(s) && img.getAttribute('src').endsWith('/' + s + '.webp'), dice: 'mascotte standard: ' + standard + ', scena «' + s + '», vere adesso: ' + attese.join(', ') }
      })()`,
    },
    {
      nome: 'se le scene vere sono più d’una, la chiocciola le fa a turno',
      prima: `(() => { window.__quadroScene = new Set(); window.__quadroGuarda = setInterval(() => { const i = document.querySelector('.lab-quadro__custode img'); if (i) window.__quadroScene.add(i.dataset.scena) }, 200) })()`,
      attesa: 8000,
      codice: `(() => {
        const q = new URLSearchParams(location.search)
        const piu = !['offline', 'dnd'].includes(q.get('stato') || 'online') && q.get('musica') !== '0' && +(q.get('app') ?? 5) >= 3
        const viste = [...window.__quadroScene]
        return { ok: piu ? viste.length >= 2 : viste.length === 1, dice: (piu ? 'due scene vere' : 'una scena vera') + ', viste: ' + viste.join(', ') }
      })()`,
      dopo: `clearInterval(window.__quadroGuarda)`,
    },
    {
      nome: 'nel modulo non si disegna nessuna lumaca, e non restano tasti, fumetti, timbri o cartelli',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="quadro"]')
        const svg = c.querySelectorAll('svg').length, tasti = c.querySelectorAll('button').length
        const resti = c.querySelectorAll('.lab-quadro__fumetto, .lab-quadro__timbro, .lab-quadro__vietato, .lab-quadro__placca, .lab-quadro__prezzo').length
        return { ok: svg === 0 && tasti === 0 && resti === 0, dice: svg + ' disegni SVG, ' + tasti + ' tasti, ' + resti + ' fra fumetto, timbro, cartello, placca e prezzo' }
      })()`,
    },
    {
      nome: 'solo dati: niente prezzi, titoli inventati, timbri o cartelli, e niente scritte sotto i 10 px',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="quadro"]')
        const testo = c.innerText.toLowerCase()
        const vietate = ['dal vivo', 'live', 'trattabili', '€', 'vietato', 'collezione', 'scuola del muro', 'attribuito', 'tocca', 'custode', 'ritratto della chiocciola con', 'olio su', 'battute', 'capolavoro'].filter((x) => testo.includes(x))
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, [aria-hidden="true"]')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: vietate.length === 0 && piccole.length === 0, dice: vietate.length ? 'ci sono ancora: ' + vietate.join(', ') : piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : 'solo dati, e nessuna scritta sotto i 10 px' }
      })()`,
    },
    {
      nome: 'il quadro si dipinge da solo mentre il brano va avanti',
      prima: `window.__quadroPrima = document.querySelector('[data-avanza]').textContent.trim()`,
      attesa: 8000,
      codice: `(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { ok: true, dice: 'movimento ridotto: si dipinge tutto in un colpo' }
        const ora = document.querySelector('[data-avanza]').textContent.trim()
        const n = (s) => (s === 'finito' ? 101 : +(s.match(/\\d+/) || [-1])[0])
        return { ok: n(ora) > n(window.__quadroPrima), dice: window.__quadroPrima + ' → ' + ora }
      })()`,
    },
  ],
  diario: [
    {
      nome: 'il registro è aperto, coi suoi pezzi, e il conteggio sta una volta sola',
      attesa: 3000,
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="diario"]')
        const pezzi = ['.lab-diario__quaderno', '.lab-diario__modulo', '.lab-diario__colonne', '[data-lista]', '[data-esporta]', '[data-svuota]', '.lab-diario__lumaca']
        const mancano = pezzi.filter((q) => !c.querySelector(q))
        if (mancano.length) return { ok: false, dice: 'mancano ' + mancano.join(', ') }
        const righe = c.querySelectorAll('.lab-diario__riga').length
        const timbro = c.querySelector('.lab__stato').textContent.trim()
        const en = document.documentElement.lang === 'en'
        const atteso = righe + ' ' + (righe === 1 ? (en ? 'event' : 'evento') : (en ? 'events' : 'eventi'))
        const doppioni = c.querySelectorAll('[data-conteggio], .lab-diario__conta').length
        return { ok: righe >= 1 && timbro === atteso && doppioni === 0, dice: righe + ' righe, il timbro dice «' + timbro + '»' + (doppioni ? ', e c’è ancora il cartellino' : '') }
      })()`,
    },
    {
      nome: 'la chiocciola è quella standard e fa una scena vera di adesso',
      codice: `(() => {
        const img = document.querySelector('.lab-diario__lumaca')
        const standard = !!img && img.classList.contains('st-mascotte') && /\\/art\\/chiocciola\\/[a-z]+\\.webp$/.test(img.getAttribute('src'))
        const q = new URLSearchParams(location.search)
        const stato = q.get('stato') || 'online', musica = q.get('musica') !== '0', app = +(q.get('app') ?? 5), gioco = q.get('gioco') === '1', giro = q.get('luogo') === 'giro'
        // le stesse regole di sceneDi() in comuni.js, riscritte a mano come nella prova di pip
        let attese
        if (stato === 'offline') attese = ['dorme']
        else if (stato === 'dnd') attese = ['guscio']
        else {
          attese = []
          if (stato === 'idle') attese.push('mangia')
          if (giro) attese.push('auto')
          if (gioco) attese.push('gioca')
          if (musica) attese.push('balla')
          if (app >= 3) attese.push('lavora')
          if (!attese.length) attese = ['striscia']
        }
        const s = img?.dataset.scena
        return { ok: standard && attese.includes(s) && img.getAttribute('src').endsWith('/' + s + '.webp'), dice: 'mascotte standard: ' + standard + ', scena «' + s + '», vere adesso: ' + attese.join(', ') }
      })()`,
    },
    {
      nome: 'se le scene vere sono più d’una, la chiocciola le fa a turno',
      prima: `(() => { window.__diarioScene = new Set(); window.__diarioGuarda = setInterval(() => { const i = document.querySelector('.lab-diario__lumaca'); if (i) window.__diarioScene.add(i.dataset.scena) }, 200) })()`,
      attesa: 8000,
      codice: `(() => {
        const q = new URLSearchParams(location.search)
        const piu = !['offline', 'dnd'].includes(q.get('stato') || 'online') && q.get('musica') !== '0' && +(q.get('app') ?? 5) >= 3
        const viste = [...window.__diarioScene]
        return { ok: piu ? viste.length >= 2 : viste.length === 1, dice: (piu ? 'due scene vere' : 'una scena vera') + ', viste: ' + viste.join(', ') }
      })()`,
      dopo: `clearInterval(window.__diarioGuarda)`,
    },
    {
      nome: 'nel modulo non si disegna nessuna lumaca, e non restano fumetti né scarabocchi',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="diario"]')
        const resti = c.querySelectorAll('[data-chiocciola], [data-fumetto], .lab-diario__fumetto, .lab-diario__barca, .lab-diario__allarme, [class^="cl-"], [class*=" cl-"]').length
        // gli unici SVG sono il foglio dei timbri e un timbro per riga
        const svg = c.querySelectorAll('svg').length, timbri = c.querySelectorAll('.lab-diario__riga i svg').length
        return { ok: resti === 0 && svg === timbri + 1, dice: resti + ' resti della chiocciola disegnata, ' + svg + ' SVG per ' + timbri + ' timbri' }
      })()`,
    },
    {
      nome: 'solo dati: niente nave, niente battute, niente scritte sotto i 10 px',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="diario"]')
        const testo = c.innerText.toLowerCase()
        const vietate = ['dal vivo', 'live', 'solo in questo browser', 's.s.', 'chiocciola', 'mare calmo', 'inchiostro pieno', 'capitano', 'ciurma', 'bottiglia', 'fuori bordo', 'a tempo di musica', 'solletico', 'nave', 'porto', 'timone', 'strappa!'].filter((x) => testo.includes(x))
        const piccole = []
        const giro = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
        for (let n = giro.nextNode(); n; n = giro.nextNode()) {
          if (!n.nodeValue.trim() || n.parentElement.closest('.sr, [aria-hidden="true"]')) continue
          const px = parseFloat(getComputedStyle(n.parentElement).fontSize)
          if (px < 10) piccole.push(Math.round(px * 10) / 10 + 'px «' + n.nodeValue.trim().slice(0, 18) + '»')
        }
        return { ok: vietate.length === 0 && piccole.length === 0, dice: vietate.length ? 'ci sono ancora: ' + vietate.join(', ') : piccole.length ? 'troppo piccole: ' + piccole.slice(0, 4).join(' | ') : 'solo dati, e nessuna scritta sotto i 10 px' }
      })()`,
    },
    {
      nome: 'si scrive coi caratteri del muro: pennarello a mano, macchina per i campi, Anton per il titolo',
      codice: `(() => {
        const c = document.querySelector('.lab__card[data-lab="diario"]')
        const f = (q) => getComputedStyle(c.querySelector(q)).fontFamily
        const giusti = f('.lab-diario__riga span').includes('Permanent Marker') && f('.lab-diario__riga time').includes('Permanent Marker')
          && f('.lab-diario__campo small').includes('Special Elite') && f('.lab-diario__campo em').includes('Permanent Marker') && f('.lab-diario__intestazione').includes('Anton')
        // si guarda solo chi scrive qualcosa: il primo carattere della pila deve essere uno dei tre del muro
        const conTesto = [...c.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()))
          .map((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g, '').trim()).filter((x) => !['Anton', 'Special Elite', 'Permanent Marker', 'Fake Receipt'].includes(x))
        return { ok: giusti && conTesto.length === 0, dice: !giusti ? 'i caratteri del registro non sono quelli del muro' : conTesto.length ? 'scritte in ' + [...new Set(conTesto)].join(', ') : 'tutto in Anton, Special Elite e Permanent Marker' }
      })()`,
    },
    {
      nome: 'quando cambia qualcosa, si scrive una riga nuova col dato vero, anche in IndexedDB',
      prima: `(() => {
        window.__diarioRighe = document.querySelectorAll('.lab-diario__riga').length
        window.__studioProva.VETRINA.luogo = 'giro'
        document.dispatchEvent(new Event('visibilitychange'))
      })()`,
      attesa: 6000,
      codice: `(async () => {
        const prima = document.querySelector('.lab-diario__riga')
        const righe = document.querySelectorAll('.lab-diario__riga').length
        const nelDb = await new Promise((ok) => {
          const r = indexedDB.open('pzkko-lab', 1)
          r.onsuccess = () => { const q = r.result.transaction('diario').objectStore('diario').getAll(); q.onsuccess = () => { ok(q.result); r.result.close() } }
          r.onerror = () => ok([])
        })
        const ultima = nelDb.sort((a, b) => a.ts - b.ts).at(-1)
        const ok = righe === window.__diarioRighe + 1 && prima.dataset.tipo === 'luogo' && /in giro|out and about/.test(prima.querySelector('mark')?.textContent || '') && ultima?.tipo === 'luogo' && ultima?.d === 'giro'
        return { ok, dice: window.__diarioRighe + ' → ' + righe + ' righe, in cima «' + prima.textContent.trim() + '», in IndexedDB l’ultima è ' + JSON.stringify(ultima && { tipo: ultima.tipo, d: ultima.d }) }
      })()`,
      dopo: `(() => { window.__studioProva.VETRINA.luogo = 'ufficio'; document.dispatchEvent(new Event('visibilitychange')) })()`,
    },
    {
      nome: '«esporta» scarica davvero il registro in JSON',
      prima: `(() => {
        window.__diarioFile = null
        window.__diarioBlob = null
        window.__diarioCrea = URL.createObjectURL
        URL.createObjectURL = (b) => { window.__diarioBlob = b; return window.__diarioCrea.call(URL, b) }
        window.__diarioClic = HTMLAnchorElement.prototype.click
        HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__diarioFile = this.download; return } return window.__diarioClic.call(this) }
        // le righe che ci sono al momento del clic: una riga nuova può arrivare mentre si controlla
        window.__diarioRigheClic = document.querySelectorAll('.lab-diario__riga').length
        document.querySelector('[data-esporta]').click()
      })()`,
      attesa: 2000,
      codice: `(async () => {
        if (!window.__diarioBlob) return { ok: false, dice: 'niente file' }
        const dati = JSON.parse(await window.__diarioBlob.text())
        const righe = window.__diarioRigheClic
        const ok = window.__diarioFile === 'pzkko-diario.json' && Array.isArray(dati) && dati.length === righe && dati.every((e) => e.ts && e.tipo)
        return { ok, dice: (window.__diarioFile || 'senza nome') + ': ' + dati.length + ' eventi per ' + righe + ' righe' }
      })()`,
      dopo: `(() => { URL.createObjectURL = window.__diarioCrea; HTMLAnchorElement.prototype.click = window.__diarioClic })()`,
    },
    {
      nome: '«svuota» al primo colpo chiede conferma, e dopo tre secondi si rimette a posto da solo',
      prima: `(() => {
        const b = document.querySelector('[data-svuota]')
        b.click()
        const a = document.querySelector('[data-avviso]')
        window.__diarioArmato = { testo: b.textContent.trim(), on: b.dataset.on, avviso: !a.hidden }
      })()`,
      attesa: 3700,
      sempre: true,
      codice: `(() => {
        const b = document.querySelector('[data-svuota]'), a = document.querySelector('[data-avviso]'), x = window.__diarioArmato
        const righe = document.querySelectorAll('.lab-diario__riga').length
        const armato = /conferma|confirm/.test(x.testo) && x.on === '1' && x.avviso
        const disarmato = /svuota|clear/.test(b.textContent.trim()) && !b.dataset.on && a.hidden
        return { ok: armato && disarmato && righe > 1, dice: 'armato «' + x.testo + '» con l’avviso ' + (x.avviso ? 'visibile' : 'nascosto') + ', poi «' + b.textContent.trim() + '», righe ancora ' + righe }
      })()`,
    },
    {
      nome: '«svuota» premuto due volte cancella tutto e riapre il registro con una riga sola',
      prima: `(() => { const b = document.querySelector('[data-svuota]'); b.click(); b.click() })()`,
      attesa: 5000,
      codice: `(async () => {
        const righe = [...document.querySelectorAll('.lab-diario__riga')]
        const timbro = document.querySelector('.lab__card[data-lab="diario"] .lab__stato').textContent.trim()
        const nelDb = await new Promise((ok) => {
          const r = indexedDB.open('pzkko-lab', 1)
          r.onsuccess = () => { const q = r.result.transaction('diario').objectStore('diario').count(); q.onsuccess = () => { ok(q.result); r.result.close() } }
          r.onerror = () => ok(-1)
        })
        const ok = righe.length === 1 && righe[0].dataset.tipo === 'inizio' && /^1 (evento|event)$/.test(timbro) && nelDb === 1 && !document.querySelector('.lab-diario__brandello')
        return { ok, dice: righe.length + ' riga («' + (righe[0]?.textContent.trim() || '') + '»), timbro «' + timbro + '», in IndexedDB ' + nelDb }
      })()`,
    },
  ],
}

// ── il giro ───────────────────────────────────────────────────────────────────────────────────────────────────────
const server = spawn(process.execPath, [join(radice, 'scripts/preview.mjs'), String(porta)], { stdio: 'ignore' })
const profilo = mkdtempSync(join(tmpdir(), 'studio-collaudo-'))
let cane = null
let brutte = 0
try {
  const qs = new URLSearchParams(extra)
  qs.set('solo', solo)
  qs.set('w', '700')
  const url = `http://127.0.0.1:${porta}/studio-prova/?${qs}`

  cane = spawn(browser, [...(vedi ? [] : ['--headless=new']), '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--autoplay-policy=user-gesture-required', '--force-device-scale-factor=1',
    `--user-data-dir=${profilo}`, '--window-size=1120,1200', `--remote-debugging-port=${portaDev}`, 'about:blank'], { stdio: 'ignore' })

  let bersaglio = null
  for (let i = 0; i < 80 && !bersaglio; i++) {
    await dormi(150)
    try { bersaglio = (await (await fetch(`http://127.0.0.1:${portaDev}/json/list`)).json()).find((t) => t.type === 'page') } catch {}
  }
  if (!bersaglio) throw new Error('il browser non ha aperto la porta di servizio')

  const lamenti = []
  const b = await collega(bersaglio.webSocketDebuggerUrl, (m) => {
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
      lamenti.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ')}`)
    }
    if (m.method === 'Runtime.exceptionThrown') {
      lamenti.push(`eccezione: ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`)
    }
  })
  await b.manda('Page.enable')
  await b.manda('Runtime.enable')
  await b.manda('Emulation.setDeviceMetricsOverride', { width: 1120, height: 1200, deviceScaleFactor: 1, mobile: false })
  await b.manda('Page.navigate', { url })

  // `gesto` serve a quello che il browser concede solo dopo un clic vero (aprire la finestra staccata, far partire
  // l'audio): CDP sa fingere il gesto, ed è l'unico modo di collaudare davvero quel pezzo.
  const guarda = async (codice, gesto = false) => {
    const r = await b.manda('Runtime.evaluate', { expression: codice, returnByValue: true, awaitPromise: true, userGesture: gesto })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }

  let montato = false
  for (let i = 0; i < 200 && !montato; i++) {
    await dormi(150)
    try { montato = await guarda(`!!document.querySelector('.lab__card[data-lab="${solo}"][data-montato="1"]')`) } catch {}
  }
  if (!montato) throw new Error(`la vignetta «${solo}» non si è montata`)
  await dormi(900)

  console.log(`\n  collaudo di «${solo}»  (${extra})\n`)
  const prove = [...COMUNI.map((p) => ({ ...p, codice: p.codice(solo) })), ...(PROVE[solo] || [])]
  for (const prova of prove) {
    let esito
    try {
      if (prova.prima) await guarda(prova.prima, prova.gesto)
      // `attesa` non è un sonno ma un limite: si richiede finché non va bene, e si molla quando scade. Così la
      // prova non passa «a volte», e quando qualcosa è davvero rotto non ci si mette comunque un'eternità.
      if (prova.sempre) {
        // `sempre` è per le prove che devono guardare DOPO tutto il tempo, non appena va bene: «questa cosa non
        // deve succedere per tre secondi». Qui richiedere subito darebbe sempre ragione.
        await dormi(prova.attesa || 0)
        esito = await guarda(prova.codice)
      } else {
        const scadenza = Date.now() + (prova.attesa || 0)
        do {
          esito = await guarda(prova.codice)
          if (esito?.ok) break
          if (Date.now() >= scadenza) break
          await dormi(120)
        } while (true)
      }
      if (prova.dopo) await guarda(prova.dopo, prova.gesto)
    } catch (e) {
      esito = { ok: false, dice: String(e.message).split('\n')[0] }
    }
    if (!esito?.ok) brutte++
    console.log(`  ${esito?.ok ? 'ok  ' : 'NO  '}${prova.nome}\n      ${esito?.dice ?? 'nessuna risposta'}`)
  }

  if (lamenti.length) {
    brutte += lamenti.length
    console.log(`\n  il browser si è lamentato ${lamenti.length} volte:`)
    for (const l of lamenti.slice(0, 10)) console.log(`      ${l}`)
  }
  console.log(`\n  ${brutte === 0 ? 'tutto a posto' : brutte + ' cose da sistemare'}\n`)
  b.chiudi()
} finally {
  try { cane?.kill() } catch {}
  server.kill()
  try { rmSync(profilo, { recursive: true, force: true }) } catch {}
}
process.exit(brutte === 0 ? 0 : 1)

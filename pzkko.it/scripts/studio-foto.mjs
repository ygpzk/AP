// Le foto delle vignette dello Studio, per vederle senza aprire il browser (27.11.2026; rifatto l'1.12.2026).
// Uso: node scripts/studio-foto.mjs --solo radio [--q "stato=offline&musica=0&tema=dark"] [--w 560] [--h 1100]
//                                   [--attesa 2500] [--out foto.png] [--tutta]
// Accende /studio-prova/ (il guscio vero dello Studio con dati finti, vedi public/studio-prova/prova.js) con
// preview.mjs (le stesse intestazioni e CSP di Vercel) su una porta sua, e la fotografa senza finestra.
//
// 1.12.2026: non si usa più `--screenshot` col tempo virtuale. Quel modo fotografava prima che le vignette fossero
// montate (lo Studio le monta con un IntersectionObserver, che col tempo virtuale non scatta) e le foto uscivano col
// solo «accendo lo studio…». Adesso si parla col browser via DevTools: si aspetta che le schede chieste dicano
// `data-montato="1"`, si lascia passare un po' di tempo vero per le animazioni, poi si scatta.
// Va bene Edge, Chromium o Chrome; si può imporre con la variabile d'ambiente STUDIO_BROWSER.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, existsSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const radice = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d }
const ha = (n) => process.argv.includes(`--${n}`)
const solo = arg('solo', '')
const extra = arg('q', '')
const w = +arg('w', 560)
const h = +arg('h', 1100)
const attesa = +arg('attesa', 2500)
const tutta = ha('tutta')
const out = resolve(arg('out', join(tmpdir(), `studio-${solo.replace(/,/g, '-') || 'tutto'}.png`)))
const porta = 5200 + Math.floor(Math.random() * 700)
const portaDev = 9200 + Math.floor(Math.random() * 700)

const browser = [process.env.STUDIO_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  join(process.env.LOCALAPPDATA || 'C:/', 'Chromium/Application/chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].filter(Boolean).find(existsSync)
if (!browser) throw new Error('nessun browser trovato (Edge, Chromium o Chrome): imposta STUDIO_BROWSER')

const dormi = (ms) => new Promise((r) => setTimeout(r, ms))

/** Una conversazione col browser: si manda un comando e si aspetta la risposta con lo stesso numero. */
function collega(url) {
  return new Promise((ok, ko) => {
    const ws = new WebSocket(url)
    const attese = new Map()
    let n = 0
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data)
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

const server = spawn(process.execPath, [join(radice, 'scripts/preview.mjs'), String(porta)], { stdio: 'ignore' })
const profilo = mkdtempSync(join(tmpdir(), 'studio-browser-'))
let cane = null
try {
  const qs = new URLSearchParams(extra)
  if (solo) qs.set('solo', solo)
  qs.set('w', String(w))
  const W = solo ? Math.min(7800, 36 + 60 + solo.split(',').length * (w + 40)) : 1280
  const url = `http://127.0.0.1:${porta}/studio-prova/?${qs}`

  cane = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=user-gesture-required', '--force-device-scale-factor=1',
    `--user-data-dir=${profilo}`, `--window-size=${Math.ceil(W)},${Math.ceil(h)}`, `--remote-debugging-port=${portaDev}`,
    'about:blank'], { stdio: 'ignore' })

  // il browser apre la porta dopo un istante: si aspetta che risponda
  let bersaglio = null
  for (let i = 0; i < 80 && !bersaglio; i++) {
    await dormi(150)
    try {
      const r = await fetch(`http://127.0.0.1:${portaDev}/json/list`)
      const lista = await r.json()
      bersaglio = lista.find((t) => t.type === 'page')
    } catch {}
  }
  if (!bersaglio) throw new Error('il browser non ha aperto la porta di servizio')

  const b = await collega(bersaglio.webSocketDebuggerUrl)
  await b.manda('Page.enable')
  await b.manda('Runtime.enable')
  await b.manda('Emulation.setDeviceMetricsOverride', { width: Math.ceil(W), height: Math.ceil(h), deviceScaleFactor: 1, mobile: false })
  await b.manda('Page.navigate', { url })

  // si aspetta che le schede chieste siano montate davvero (data-montato="1"), non solo che la pagina sia caricata
  const chieste = solo ? solo.split(',').filter(Boolean) : null
  const prova = chieste
    ? `[${chieste.map((x) => `'${x}'`).join(',')}].every((id) => document.querySelector('.lab__card[data-lab="' + id + '"][data-montato="1"]'))`
    : `document.querySelectorAll('.lab__card[data-montato="1"]').length >= 1`
  let montato = false
  for (let i = 0; i < 200 && !montato; i++) {
    await dormi(150)
    try {
      const r = await b.manda('Runtime.evaluate', { expression: prova, returnByValue: true })
      montato = r?.result?.value === true
    } catch {}
  }
  if (!montato) throw new Error('le vignette non si sono montate: guarda la console della pagina')

  // un po' di tempo vero perché le animazioni si mettano in posa e le immagini arrivino
  await dormi(attesa)

  const scatto = await b.manda('Page.captureScreenshot', { format: 'png', captureBeyondViewport: tutta, fromSurface: true })
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, Buffer.from(scatto.data, 'base64'))
  b.chiudi()
  console.log(out)
} finally {
  try { cane?.kill() } catch {}
  server.kill()
  try { rmSync(profilo, { recursive: true, force: true }) } catch {}
}

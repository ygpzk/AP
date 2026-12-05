// Le catture vere di un progetto per la sua scheda: UN filmato e TRE foto (28.11.2026).
// Accende il sito in locale (dev.mjs: i file veri e la banca vera, da ospite), apre Edge senza finestra con un profilo
// temporaneo e fa girare la scena scritta in scripts/catture/<chiave>.mjs: quella usa l'app davvero (clic, tasti,
// trascinamenti) mentre il filmato registra, e scatta tre foto.
//
// Uso:  node scripts/cattura.mjs <chiave> --prova           → scrive in una cartella di prova (la stampa) e non tocca il sito
//       node scripts/cattura.mjs <chiave>                   → scrive in public/media/p/<chiave>/ e aggiorna meta.json
// Poi (una volta sola, alla fine): npm run media
// Il browser: Edge, Chromium o Chrome, il primo che c'è; si può imporre con la variabile d'ambiente STUDIO_BROWSER
// (la stessa di studio-foto.mjs).
//
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve, basename } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const radice = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d }
const flag = (n) => process.argv.includes(`--${n}`)
const chiave = process.argv[2]
if (!chiave || chiave.startsWith('--')) { console.error('uso: node scripts/cattura.mjs <chiave> [--prova] [--out cartella]'); process.exit(2) }
const prova = flag('prova')
const scenaFile = resolve(arg('scena', join(radice, 'scripts', 'catture', `${chiave}.mjs`)))
const scena = (await import(pathToFileURL(scenaFile))).default
const dest = prova ? resolve(arg('out', join(tmpdir(), 'catture-prova', chiave))) : join(radice, 'public', 'media', 'p', chiave)
mkdirSync(dest, { recursive: true })

const edge = [process.env.STUDIO_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  join(process.env.LOCALAPPDATA || 'C:/', 'Chromium/Application/chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].filter(Boolean).find(existsSync)
if (!edge) throw new Error('nessun browser trovato (Edge, Chromium o Chrome): imposta STUDIO_BROWSER')
const ffmpeg = (() => { try { return execFileSync('where', ['ffmpeg'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim() } catch { return 'ffmpeg' } })()
const ff = (args) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'], timeout: 180000 })

const dormi = (ms) => new Promise((r) => setTimeout(r, ms))
// la finestra è sempre 16:9 (1280×720 di base; più piccola = l'app più grande nell'inquadratura). Il filmato esce
// sempre a 1280×720 e le foto a 1600×900: la scala dei pixel si regola da sola.
const W = scena.vista?.w || 1280, H = scena.vista?.h || Math.round(W * 9 / 16), SCALA = scena.vista?.scala || Math.max(1.5, 1920 / W)
const FW = 1280, FH = 720
const porta = 5900 + Math.floor(Math.random() * 900)
const portaCdp = 9900 + Math.floor(Math.random() * 900)
const base = `http://127.0.0.1:${porta}`

// il materiale che serve PRIMA di aprire Edge (il filmato per la fotocamera finta, il suono per il microfono finto): la scena
// lo prepara qui (di solito con ffmpeg, in una cartella temporanea) e restituisce { camera, microfono } coi percorsi
const materiale = join(tmpdir(), 'catture-materiale')
mkdirSync(materiale, { recursive: true })
const pronto = (await scena.prepara?.({ ff, ffmpeg, cartella: materiale, radice })) || {}
const camera = pronto.camera || scena.camera, microfono = pronto.microfono || scena.microfono

// il sito in locale, con la banca vera (da ospite: mille $pzk finti a testa)
const server = scena.server === false ? null : spawn(process.execPath, [join(radice, 'scripts/dev.mjs'), String(porta)], { stdio: 'ignore' })
const profilo = mkdtempSync(join(tmpdir(), 'cattura-edge-'))
const lavoro = mkdtempSync(join(tmpdir(), 'cattura-film-'))
// la fotocamera e il microfono sono SEMPRE quelli finti di Edge (mai quelli veri del pc), e l'audio non esce dalle casse
const argomenti = [
  '--headless=new', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--lang=it-IT',
  '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
  '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
  `--user-data-dir=${profilo}`, `--remote-debugging-port=${portaCdp}`, `--window-size=${W},${H}`,
  ...(camera ? [`--use-file-for-fake-video-capture=${resolve(radice, camera)}`] : []),
  ...(microfono ? [`--use-file-for-fake-audio-capture=${resolve(radice, microfono)}`] : []),
  ...(scena.edge || []), 'about:blank',
]
const browser = spawn(edge, argomenti, { stdio: 'ignore' })

let ws, seq = 0
const attese = new Map(), errori = []
let segmento = null // i fotogrammi del pezzo di filmato che si sta registrando
const segmenti = [], foto = []
let note = scena.note || ''
const mouse = { x: W / 2, y: H / 2 }

function manda(method, params = {}) {
  return new Promise((ok, ko) => {
    const id = ++seq
    attese.set(id, { ok, ko })
    ws.send(JSON.stringify({ id, method, params }))
    setTimeout(() => { if (attese.delete(id)) ko(new Error(`timeout su ${method}`)) }, 45000)
  })
}
async function bersaglio() {
  const fine = Date.now() + 25000
  while (Date.now() < fine) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${portaCdp}/json/list`)).json()
      const pagina = lista.find((t) => t.type === 'page')
      if (pagina?.webSocketDebuggerUrl) return pagina.webSocketDebuggerUrl
    } catch {}
    await dormi(200)
  }
  throw new Error('Edge non risponde su CDP')
}

// i tasti: nome o carattere → evento vero di tastiera
const SPECIALI = { Enter: [13, 'Enter', '\r'], Backspace: [8, 'Backspace'], Tab: [9, 'Tab'], Escape: [27, 'Escape'], ' ': [32, 'Space', ' '], ArrowLeft: [37, 'ArrowLeft'], ArrowUp: [38, 'ArrowUp'], ArrowRight: [39, 'ArrowRight'], ArrowDown: [40, 'ArrowDown'], Delete: [46, 'Delete'], Shift: [16, 'ShiftLeft'], Control: [17, 'ControlLeft'] }
function evTasto(k) {
  if (SPECIALI[k]) { const [vk, code, text] = SPECIALI[k]; return { key: k, code, windowsVirtualKeyCode: vk, ...(text && { text }) } }
  if (/^[a-z]$/i.test(k)) return { key: k, code: `Key${k.toUpperCase()}`, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0), text: k }
  if (/^\d$/.test(k)) return { key: k, code: `Digit${k}`, windowsVirtualKeyCode: 48 + +k, text: k }
  return { key: k, text: k }
}
const morbido = (t) => t * t * (3 - 2 * t)

// ─── gli attrezzi della scena ────────────────────────────────────────────────
const p = {
  base, chiave, w: W, h: H, dormi, aspetta: dormi,
  cdp: manda,
  /** Esegue codice nella pagina (anche asincrono: `return await …` non serve, basta un'espressione o una promessa). */
  async js(codice) {
    const r = await manda('Runtime.evaluate', { expression: codice, awaitPromise: true, returnByValue: true, userGesture: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result?.value
  },
  /** Apre un indirizzo (del sito in locale se comincia con /) e aspetta che sia carico. */
  async vai(url, attesa = 1200) {
    await manda('Page.navigate', { url: url.startsWith('/') ? base + url : url })
    const fine = Date.now() + 30000
    while (Date.now() < fine) { await dormi(150); try { if (await p.js('document.readyState') === 'complete') break } catch {} }
    await dormi(attesa)
  },
  /** Apre un'app del sito come fa il suo tasto: p.apri('qui:synth'), p.apri('qui:app:miniera'). */
  async apri(app, attesa = 1500) {
    await p.js(`document.dispatchEvent(new CustomEvent('pzkko-apri', { detail: { app: ${JSON.stringify(app)} }, cancelable: true }))`)
    await dormi(attesa)
  },
  /** Aspetta finché l'espressione diventa vera nella pagina. */
  async finche(espr, { timeout = 15000, passo = 150 } = {}) {
    const fine = Date.now() + timeout
    while (Date.now() < fine) { try { if (await p.js(`!!(${espr})`)) return true } catch {} await dormi(passo) }
    throw new Error(`non è mai successo: ${espr}`)
  },
  /** Il centro di un elemento (selettore CSS; cerca anche dentro i dialoghi e gli shadow root aperti no). */
  async punto(sel, { dx = 0.5, dy = 0.5 } = {}) {
    const r = await p.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); const b = e.getBoundingClientRect(); return [b.left + b.width * ${dx}, b.top + b.height * ${dy}] })()`)
    if (!r) throw new Error(`non trovo ${sel}`)
    return r
  },
  /** Muove il mouse fin lì, morbido (ms = quanto ci mette). */
  async muovi(x, y, ms = 350) {
    // a tempo vero: su una pagina pesante ogni evento del mouse ci mette di più, e il movimento dura lo stesso `ms`
    const x0 = mouse.x, y0 = mouse.y, t0 = Date.now()
    for (;;) {
      const k = ms > 0 ? Math.min(1, (Date.now() - t0) / ms) : 1
      mouse.x = x0 + (x - x0) * morbido(k); mouse.y = y0 + (y - y0) * morbido(k)
      await manda('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse.x, y: mouse.y, buttons: mouse.giu ? 1 : 0, button: mouse.giu ? 'left' : 'none' })
      if (k >= 1) break
      await dormi(12)
    }
  },
  async giu() { mouse.giu = true; await manda('Input.dispatchMouseEvent', { type: 'mousePressed', x: mouse.x, y: mouse.y, button: 'left', buttons: 1, clickCount: 1 }) },
  async su() { mouse.giu = false; await manda('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mouse.x, y: mouse.y, button: 'left', buttons: 0, clickCount: 1 }) },
  /** Clic vero: p.clic('.tasto') oppure p.clic([x, y]). */
  async clic(dove, { ms = 350, tieni = 60, dopo = 250 } = {}) {
    const [x, y] = typeof dove === 'string' ? await p.punto(dove) : dove
    await p.muovi(x, y, ms); await p.giu(); await dormi(tieni); await p.su(); await dormi(dopo)
  },
  /** Trascina per una serie di punti: p.trascina([[x1,y1],[x2,y2],…], msPerTratto). */
  async trascina(punti, ms = 500) {
    await p.muovi(punti[0][0], punti[0][1], 300); await p.giu(); await dormi(60)
    for (const [x, y] of punti.slice(1)) await p.muovi(x, y, ms)
    await p.su()
  },
  async rotella(dy, x = mouse.x, y = mouse.y) { await manda('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy }) },
  /** Fa scorrere la pagina (o un elemento) fin lì, piano come una mano: p.scorri(900, 1800) o p.scorri(900, 1800, '.lista'). */
  async scorri(y, ms = 1500, sel = null) {
    await p.js(`new Promise((fine) => { const e = ${sel ? `document.querySelector(${JSON.stringify(sel)})` : 'document.scrollingElement'}; const y0 = e.scrollTop, t0 = performance.now(); const passo = (t) => { const k = Math.min(1, (t - t0) / ${ms}); e.scrollTop = y0 + (${y} - y0) * (k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(passo) : fine(true) }; requestAnimationFrame(passo) })`)
  },
  /** Un tasto vero: 'a', '7', 'Enter', 'Backspace', 'ArrowLeft', ' '… */
  async tasto(k, { tieni = 40, dopo = 90 } = {}) {
    const e = evTasto(k)
    await manda('Input.dispatchKeyEvent', { type: e.text ? 'keyDown' : 'rawKeyDown', ...e })
    await dormi(tieni)
    await manda('Input.dispatchKeyEvent', { type: 'keyUp', ...e, text: undefined })
    await dormi(dopo)
  },
  /** Scrive un testo un tasto alla volta (ritmo = ms fra i tasti). */
  async scrivi(testo, ritmo = 90) { for (const c of testo) await p.tasto(c === '\n' ? 'Enter' : c, { dopo: ritmo }) },
  /** L'inclinazione finta del telefono (per i sensori): gradi. */
  async orientamento(alpha, beta, gamma) { await manda('DeviceOrientation.setDeviceOrientationOverride', { alpha, beta, gamma }) },
  /** La freccia del mouse nel filmato (di base c'è; p.freccia(false) la toglie). */
  async freccia(si = true) { await p.js(`window.__freccia && window.__freccia(${si ? 1 : 0})`) },
  /** Registra il filmato mentre gira fn. Si può chiamare più volte: i pezzi si attaccano uno dopo l'altro a taglio netto. */
  async film(fn) {
    if (segmento) throw new Error('il filmato sta già registrando')
    await p.freccia(scena.freccia !== false)
    segmento = []
    await manda('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: FW, maxHeight: FH, everyNthFrame: 1 })
    await dormi(120)
    try { await fn() } finally {
      await dormi(80)
      await manda('Page.stopScreencast')
      const fatto = segmento
      segmento = null
      if (fatto.length) segmenti.push({ fotogrammi: fatto, fine: Date.now() / 1000 })
      await p.freccia(false)
    }
  },
  /** Scatta una delle tre foto: p.foto(1, { it: 'didascalia', en: 'caption' }). */
  async foto(n, didascalia = {}) {
    await p.freccia(false)
    await dormi(60)
    const s = await manda('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    const file = join(lavoro, `foto-${n}.png`)
    writeFileSync(file, Buffer.from(s.data, 'base64'))
    foto[n - 1] = { file, it: didascalia.it || '', en: didascalia.en || '' }
  },
  /** La riga «notes» di meta.json: come e quando sono state fatte le catture. */
  nota(t) { note = t },
}

// la freccia del mouse (lo screencast non la disegna): un popover nello strato più alto, sopra anche i <dialog>
const FRECCIA = `(() => {
  if (window.top !== window) return
  let el = null, vista = false, n = -1, x = ${W / 2}, y = ${H / 2}
  const crea = () => {
    el = document.createElement('div')
    el.setAttribute('popover', 'manual'); el.setAttribute('aria-hidden', 'true'); el.id = '__freccia'
    const s = el.style
    s.position = 'fixed'; s.inset = 'auto'; s.left = '0'; s.top = '0'; s.margin = '0'; s.padding = '0'; s.border = '0'; s.background = 'none'
    s.width = '22px'; s.height = '30px'; s.pointerEvents = 'none'; s.overflow = 'visible'; s.zIndex = '2147483647'
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), d = document.createElementNS(ns, 'path')
    svg.setAttribute('viewBox', '0 0 22 30'); svg.setAttribute('width', '22'); svg.setAttribute('height', '30')
    d.setAttribute('d', 'M2 1.5v22.2l5.6-5.1 3.9 9 3.5-1.5-3.9-8.9h7.6z'); d.setAttribute('fill', '#fff'); d.setAttribute('stroke', '#111'); d.setAttribute('stroke-width', '1.6'); d.setAttribute('stroke-linejoin', 'round')
    svg.appendChild(d); el.appendChild(svg)
    ;(document.body || document.documentElement).appendChild(el)
  }
  const metti = () => { if (el) el.style.transform = 'translate(' + (x - 2) + 'px,' + (y - 1.5) + 'px)' }
  const sopra = () => { try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover() } catch {} }
  addEventListener('mousemove', (e) => {
    x = e.clientX; y = e.clientY
    if (!vista || !el) return
    const a = document.querySelectorAll('dialog[open], [popover]:popover-open').length
    if (a !== n) { n = a; sopra() }
    metti()
  }, true)
  window.__freccia = (si) => {
    vista = !!si
    if (si) { if (!el || !el.isConnected) crea(); n = -1; sopra(); metti() }
    else if (el) { try { el.hidePopover() } catch {} }
  }
})()`

let esito = 1
try {
  await dormi(600)
  ws = new WebSocket(await bersaglio())
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko })
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data)
    if (d.id && attese.has(d.id)) { const { ok, ko } = attese.get(d.id); attese.delete(d.id); d.error ? ko(new Error(d.error.message)) : ok(d.result); return }
    if (d.method === 'Page.screencastFrame') {
      if (segmento) segmento.push({ t: d.params.metadata.timestamp, dati: d.params.data })
      ws.send(JSON.stringify({ id: ++seq, method: 'Page.screencastFrameAck', params: { sessionId: d.params.sessionId } }))
    } else if (d.method === 'Runtime.exceptionThrown') errori.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errori.push((d.params.args || []).map((a) => a.value ?? a.description ?? a.type).join(' '))
  }
  await manda('Runtime.enable')
  await manda('Page.enable')
  await manda('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALA, mobile: !!scena.vista?.mobile })
  if (scena.vista?.mobile) await manda('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  if (scena.tema) await manda('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scena.tema }] })
  // niente invito né volantino del giorno sopra le app; il resto del sito è quello vero
  await manda('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('pzkko-invito', String(Date.now())); sessionStorage.setItem('pzkko-vol-giorno', '1') } catch {}\n${scena.prima || ''}\n${FRECCIA}` })

  // di base il sito col tema scuro, e dietro all'app solo il muro: il profilo e la bacheca (attività dal vivo, foto degli
  // amici del podcast) restano fuori dalle catture. `fondo: 'sito'` nella scena li lascia.
  if (scena.url !== false) await p.vai(scena.url || '/?tema=dark', scena.attesa ?? 2500)
  if (scena.url !== false && scena.fondo !== 'sito') await p.js(`(() => { const m = document.querySelector('main.shell'); if (m) m.style.visibility = 'hidden' })()`)
  await scena.scena(p)

  // ── il filmato: i fotogrammi veri coi loro tempi → mp4 a 30 fps ──
  const out = { chiave, cartella: dest, film: null, foto: [], errori: [...new Set(errori)].slice(0, 12) }
  if (segmenti.length) {
    let i = 0, righe = 'ffconcat version 1.0\n', secondi = 0, ultimo = ''
    for (const s of segmenti) {
      s.fotogrammi.forEach((f, k) => {
        const nome = `f${String(++i).padStart(5, '0')}.jpg`
        writeFileSync(join(lavoro, nome), Buffer.from(f.dati, 'base64'))
        const dura = Math.max(1 / 60, Math.min(1.5, (k + 1 < s.fotogrammi.length ? s.fotogrammi[k + 1].t : Math.max(f.t + 1 / 30, s.fine)) - f.t))
        righe += `file '${nome}'\nduration ${dura.toFixed(4)}\n`
        secondi += dura; ultimo = nome
      })
    }
    righe += `file '${ultimo}'\n`
    writeFileSync(join(lavoro, 'lista.txt'), righe)
    const film = join(dest, 'film.mp4')
    const codifica = (crf) => ff(['-f', 'concat', '-safe', '0', '-i', join(lavoro, 'lista.txt'), '-vf', `fps=30,scale=${FW}:${FH}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-profile:v', 'high', '-crf', String(crf), '-preset', 'slow', '-movflags', '+faststart', '-an', film])
    let crf = scena.crf || 25
    codifica(crf)
    while (statSync(film).size > (scena.pesoMax || 1400000) && crf < 34) codifica(crf += 2)
    ff(['-i', join(lavoro, 'f00001.jpg'), '-vf', `scale=${FW}:${FH}:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', join(dest, 'film.webp')])
    const provini = join(tmpdir(), 'catture-prova', chiave, 'film-provini.jpg')
    mkdirSync(dirname(provini), { recursive: true })
    // il foglio dei provini: dodici fotogrammi in fila, per guardare il filmato con una sola immagine
    ff(['-i', film, '-vf', `fps=${(12 / Math.max(0.5, secondi)).toFixed(4)},scale=426:240,tile=4x3`, '-frames:v', '1', '-q:v', '3', provini])
    out.film = { file: film, secondi: +secondi.toFixed(1), fotogrammi: i, fps: +(i / secondi).toFixed(1), peso: statSync(film).size, crf, provini }
  }
  const scatti = []
  for (let n = 0; n < foto.length; n++) {
    if (!foto[n]) continue
    const nome = `f${n + 1}.webp`
    ff(['-i', foto[n].file, '-vf', 'scale=1600:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '86', join(dest, nome)])
    scatti.push({ file: nome, w: 1600, h: Math.round(1600 * H / W / 2) * 2, it: foto[n].it, en: foto[n].en })
    out.foto.push(join(dest, nome))
  }
  // la copertina: solo se il progetto non l'ha (quella che c'è la usa già la miniatura viva, e non si tocca)
  if (!prova && !existsSync(join(dest, 'cover.webp')) && foto[(scena.copertina || 1) - 1]) ff(['-i', foto[(scena.copertina || 1) - 1].file, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libwebp', '-quality', '84', join(dest, 'cover.webp')])
  const metaFile = join(dest, 'meta.json')
  const meta = existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')) : { key: chiave, cover: { w: 1280, h: 720 } }
  if (out.film) meta.video = { file: 'film.mp4', poster: 'film.webp', w: FW, h: FH, seconds: out.film.secondi }
  meta.shots = scatti
  if (note) meta.notes = note
  writeFileSync(metaFile, JSON.stringify(meta, null, 1) + '\n')
  console.log(JSON.stringify(out, null, 1))
  esito = out.film && scatti.length === 3 ? 0 : 3
  if (esito) console.error(`ATTENZIONE: servono un filmato e tre foto (filmato: ${out.film ? 'sì' : 'no'}, foto: ${scatti.length})`)
} catch (e) {
  console.error('ERRORE', e?.stack || e)
  // una foto di com'era la pagina quando si è rotto, per capire
  try { const s = await manda('Page.captureScreenshot', { format: 'png' }); const f = join(prova ? dest : lavoro, 'errore.png'); writeFileSync(f, Buffer.from(s.data, 'base64')); if (prova) console.error('foto dell\'errore:', f) } catch {}
  if (errori.length) console.error('console:', [...new Set(errori)].slice(0, 12))
} finally {
  try { await Promise.race([manda('Browser.close'), dormi(3000)]) } catch {}
  try { ws?.close() } catch {}
  await dormi(500)
  try { execFileSync('taskkill', ['/F', '/T', '/PID', String(browser.pid)], { stdio: 'ignore' }) } catch {}
  // il browser lascia vivi dei figli: si chiudono quelli col nostro profilo, e solo quelli
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='${basename(edge)}'" | Where-Object { $_.CommandLine -like '*${profilo.split(/[\\/]/).pop()}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore', timeout: 30000 })
  } catch {}
  server?.kill()
  await dormi(600)
  try { rmSync(profilo, { recursive: true, force: true }) } catch {}
  try { rmSync(lavoro, { recursive: true, force: true }) } catch {}
}
process.exit(esito)

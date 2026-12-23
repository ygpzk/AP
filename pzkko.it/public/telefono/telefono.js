import * as pzk from '../giochi/pzk.js'
import * as zaino from '../messaggi/zaino.js'
import * as tomodachi from '../messaggi/tomodachi.js'
import * as led from '../messaggi/led.js'
import { musichetta } from '../suono/interfaccia.js'
import { ricordo, ricorda } from './ricordi.js'

const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)')
const PIENO = matchMedia('(max-width:700px),(max-height:520px)')
const sorgenteLcd = () => origine?.querySelector('.ct-lcd canvas') ?? document.querySelector('.chat-tasto .ct-lcd canvas')

export const APP = [
  { id: 'chat', nome: 'chat', icona: 'app-chat', badge: () => (zaino.manca('giornaliero') === 0 ? 1 : 0) },
  { id: 'profilo', nome: 'profilo', icona: 'app-profilo' },
  { id: 'account', nome: 'account', icona: 'app-account' },
  { id: 'negozio', nome: 'shop', icona: 'app-shop' },
  { id: 'pzkstore', nome: 'pzkstore', icona: 'app-pzkstore', badge: () => (pzk.conto() ? import('./programmi/emporio.js').then((m) => m.daComprare()) : 0) },
  { id: 'sfide', nome: 'sfide', icona: 'app-sfide', badge: () => import('../messaggi/sfide.js').then((m) => m.daRiscuotere()) },
  { id: 'quiz', nome: 'quiz', icona: 'app-quiz' },
  { id: 'missioni', nome: 'quest', icona: 'app-quest', badge: () => import('../messaggi/missioni.js').then((m) => m.pronte()) },
  { id: 'giocatori', nome: 'giocatori', icona: 'app-giocatori', badge: () => import('../messaggi/lumaca-avvisi.js').then((m) => m.daVedere().length) },
  { id: 'zaino', nome: 'zaino', icona: 'app-zaino' },
  { id: 'miniera', nome: 'miniera', icona: 'app-miniera', badge: () => import('../messaggi/miniera.js').then((m) => (m.piena?.() ? 1 : 0)).catch(() => 0) },
  { id: 'foto', nome: 'foto', icona: 'app-foto' },
  { id: 'virtual', nome: 'virtual', icona: 'app-virtual', badge: () => import('../giochi/virtual/schedina.js').then((m) => { m.avvia(); return m.daVedere().length + m.aperteInChiusura() }) },
  { id: 'banca', nome: 'banca', icona: 'app-banca', azione: () => pzk.apriWallet() },
  { id: 'rapina', nome: 'rapina', icona: 'app-rapina', badge: () => (pzk.inGalera() ? 1 : 0) },
  { id: 'lavatrice', nome: 'lavatrice', icona: 'app-lavatrice', store: true, se: () => zaino.installata('lavatrice'), badge: () => (zaino.installata('lavatrice') && pzk.lavaggio()?.fino <= Date.now() ? 1 : 0) },
  { id: 'decifratore', nome: 'decifra', icona: 'app-decifratore', store: true, se: () => zaino.installata('decifratore'), badge: () => (zaino.installata('decifratore') ? zaino.quanti('wallet-pzk') + zaino.quanti('chiavetta') : 0) },
  { id: 'conversioni', nome: 'bin·hex', icona: 'app-conversioni' },
  { id: 'calcolatrice', nome: 'calcoli', icona: 'app-calcolatrice' },
  { id: 'compilatore', nome: 'codice C', icona: 'app-compilatore' },
  { id: 'cucina', nome: 'cucina', icona: 'app-cucina' },
]

let dlg = null, ledEl = null
let zero = null
let os = null
let orologio = 0
let dentro = false
let giro = 0
let chiudendo = null, sveglia = null
let chiudiDopo = false
let origine = null

const ora = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
const aspetta = (ms) => new Promise((ok) => { const t = setTimeout(ok, ms); sveglia = () => { clearTimeout(t); ok() } })
const visibile = (r) => r && r.width > 4 && r.height > 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth

let css = null
const stile = () => (css ??= new Promise((ok) => {
  const c = document.querySelector('link[data-zero]')
  if (c?.sheet) return ok()
  const l = c ?? Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/telefono/zero/zero.css' })
  l.setAttribute('data-zero', '')
  l.addEventListener('load', ok, { once: true }); l.addEventListener('error', ok, { once: true })
  if (!c) document.head.appendChild(l)
}))

async function costruisci() {
  if (dlg) return
  dlg = document.createElement('dialog')
  dlg.className = 'tel zero'
  dlg.setAttribute('aria-label', 'il cercapersone dei $pzk')
  dlg.innerHTML = `<div class="t-corpo" tabindex="-1"><i class="t-led" aria-hidden="true"></i></div>
    <nav class="t-nav" aria-label="i tasti"><button type="button" data-t="indietro">indietro</button><button type="button" data-t="chiudi">chiudi</button></nav>`
  document.body.appendChild(dlg)
  ledEl = dlg.querySelector('.t-led')
  led.collega(ledEl)
  const [m, o] = await Promise.all([import('./zero/zero.js'), import('./zero/os/sistema.js')])
  os = o
  zero = m.crea({ dlg, ledEl })
  const appOs = () => APP.filter((a) => !a.se || a.se()).map((a) => ({ id: a.id, nome: a.nome, icona: a.icona }))
  os.configura({ app: appOs(), tomodachi: sorgenteLcd() })
  let ultimeApp = appOs().map((a) => a.id).join()
  zaino.ascolta(() => {
    const ids = appOs().map((a) => a.id).join()
    if (ids !== ultimeApp) { ultimeApp = ids; os.configura({ app: appOs() }) }
    if (dlg.open) { aggiornaStato(); aggiornaLed() }
  })
  pzk.osserva(() => { if (dlg.open) aggiornaLed() })
  os.ascoltaVista((v) => { if (dentro) ricorda('cercapersone', { app: v?.app ?? null }) })
  zero.onTasto = (nome, verso) => { if (!dentro || chiudendo) return; if (nome === 'lcd') { if (os.tocca(verso.x, verso.y)) led.colpo(40); return } led.colpo(60); if (nome === 'spegni') chiudi(); else os.tasto(nome === 'croce' ? verso : nome) }
  zero.cliccabile = (x, y) => dentro && !chiudendo && os.cliccabile(x, y)
  zero.onFuori = () => chiudi()
  zero.onTenuta = (si) => barraSpegni(si)

  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (chiudendo || !dentro || !os.tasto('indietro')) chiudi() })
  dlg.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]')
    if (t?.dataset.t === 'chiudi') chiudi()
    else if (t?.dataset.t === 'indietro') indietro()
  })
  tastiera()
  tastieraTelefono()
  for (const ev of ['online', 'offline']) addEventListener(ev, () => { if (dlg.open) misuraPing() })
  navigator.connection?.addEventListener?.('change', () => { if (dlg.open) aggiornaStato() })
  navigator.getBattery?.().then((b) => {
    pila = b
    for (const ev of ['levelchange', 'chargingchange']) b.addEventListener(ev, () => { if (dlg.open) aggiornaStato() })
    if (dlg.open) aggiornaStato()
  }).catch(() => {})
  dlg.addEventListener('close', () => { if (chiudendo || !dentro) return; dentro = false; chiudiDopo = false; barraSpegni(false); giro++; clearInterval(orologio); clearInterval(timerPing); if (origine) origine.style.visibility = ''; dlg.classList.remove('fermo', 'zoom', 'zoom-nascosto', 'zoom-sfondo'); zero.cavo(false); zero.ferma(); os.home() })
  new ResizeObserver(adatta).observe(dlg)
  PIENO.addEventListener('change', adatta)
  adatta()
}
function adatta() {
  dlg.classList.toggle('pieno', PIENO.matches)
  if (dlg.open && dentro && !dlg.classList.contains('zoom')) zero.misura()
}

let tenutaIndietro = 0, spentoDaIndietro = false
function tieniIndietro() {
  if (tenutaIndietro) return
  spentoDaIndietro = false
  zero.premi('indietro', null, { tieni: true })
  barraSpegni(true)
  tenutaIndietro = setTimeout(() => { tenutaIndietro = 0; spentoDaIndietro = true; zero.lascia('indietro'); chiudi() }, 3000)
}
function lasciaIndietro() {
  zero.lascia('indietro')
  if (!tenutaIndietro) return
  barraSpegni(false)
  clearTimeout(tenutaIndietro); tenutaIndietro = 0
  if (!spentoDaIndietro) { led.colpo(60); os.tasto('indietro') }
}
let barraT = 0
function barraSpegni(si) {
  clearInterval(barraT); barraT = 0
  if (!si || !dentro || chiudendo) { os?.spegnendo(null); return }
  const t0 = performance.now()
  barraT = setInterval(() => {
    const ms = performance.now() - t0
    if (ms < 250) return
    os.spegnendo(ms / 3000)
    if (ms >= 3000) { clearInterval(barraT); barraT = 0 }
  }, 50)
}
function tastieraTelefono() {
  const campo = document.createElement('input')
  campo.className = 't-scrivi'
  Object.assign(campo, { type: 'text', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' })
  campo.setAttribute('autocapitalize', 'off'); campo.setAttribute('aria-label', 'scrivi')
  campo.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px'
  dlg.appendChild(campo)
  campo.addEventListener('beforeinput', (e) => {
    e.preventDefault()
    if (!dentro) return
    if (e.inputType === 'deleteContentBackward') os.cancella()
    else if (e.inputType === 'insertLineBreak') os.invio()
    else if (e.data) for (const ch of e.data) os.carattere(ch)
  })
  campo.addEventListener('input', () => { if (campo.value) { for (const ch of campo.value) os.carattere(ch); campo.value = '' } })
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); os.invio() }
    else if (e.key === 'Escape') { e.preventDefault(); os.tasto('indietro') }
  })
  os.conTastieraVera((si, { numeri = false } = {}) => {
    if (si) { campo.inputMode = numeri ? 'decimal' : 'text'; campo.focus({ preventScroll: true }) }
    else if (document.activeElement === campo) { campo.blur(); dlg.querySelector('.t-corpo')?.focus({ preventScroll: true }) }
  })
}
function tastiera() {
  dlg.addEventListener('keydown', (e) => {
    const ctrlInvio = e.key === 'Enter' && (e.ctrlKey || e.metaKey)
    if (!dentro || e.altKey || ((e.ctrlKey || e.metaKey) && !ctrlInvio) || e.target.closest?.('input, textarea, select, [contenteditable]')) return
    const v = { ArrowRight: 'dx', ArrowLeft: 'sx', ArrowUp: 'su', ArrowDown: 'giu' }[e.key]
    if (v) { e.preventDefault(); zero.premi('croce', v, { tieni: true }); led.colpo(40); os.tasto(v) }
    else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) { zero.premi('ok', null, { tieni: true }); led.colpo(40); if (ctrlInvio) os.tasto('ok'); else os.invio() } }
    else if (e.key === 'Backspace') { e.preventDefault(); if (os.scrivendo()) os.cancella(); else if (!e.repeat) tieniIndietro() }
    else if (e.key === 'Tab') { e.preventDefault(); os.tasto('dx') }
    else if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat && !chiudendo) { if (!os.tasto('indietro')) chiudi() } }
    else if (e.key.length === 1) { e.preventDefault(); os.carattere(e.key) }
  })
  dlg.addEventListener('keyup', (e) => {
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
    if (e.key === 'Backspace') lasciaIndietro()
    else if (e.key.startsWith('Arrow')) zero.lascia('croce')
    else if (e.key === 'Enter') zero.lascia('ok')
  })
}

let ping = null, pila = null, timerPing = 0
async function misuraPing() {
  if (!navigator.onLine) { ping = null; return aggiornaStato() }
  const t0 = performance.now()
  try { await fetch(`/favicon.png?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store' }); ping = Math.round(performance.now() - t0) } catch { ping = null }
  if (dlg?.open) aggiornaStato()
}
function tacche() {
  const c = navigator.connection
  if (!navigator.onLine || c?.type === 'none') return 0
  const ms = ping ?? (c?.rtt || null)
  return ms == null ? 2 : ms <= 80 ? 3 : ms <= 250 ? 2 : 1
}
const batteriaVera = () => (pila ? { pct: Math.round(pila.level * 100), carica: pila.charging } : batteria())

function oraMantova() {
  const o = window.pzkkoOrologio, ms = o?.perGioco?.() ?? o?.adesso?.() ?? Date.now()
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date(ms))
  return (Number(p.find((x) => x.type === 'hour').value) % 24) + Number(p.find((x) => x.type === 'minute').value) / 60
}
function batteria() {
  const h = oraMantova()
  if (h >= 7 && h < 19) return { pct: Math.round(100 - 98 * ((h - 7) / 12)), carica: false }
  return { pct: Math.round(2 + 98 * ((h >= 19 ? h - 19 : h + 5) / 12)), carica: true }
}

function aggiornaStato() {
  const b = batteriaVera()
  dlg.classList.toggle('carica', b.carica)
  os.stato({ ora: ora(), nome: pzk.conto()?.nome ?? '', pct: b.pct, carica: b.carica, tacche: tacche() })
}
async function aggiornaLed() {
  const n = await Promise.all(APP.map((a) => (a.badge ? Promise.resolve().then(a.badge).catch(() => 0) : 0)))
  ledEl?.classList.toggle('on', n.some((x) => Number(x) > 0))
}

async function ingrandisci(prepara) {
  const r0 = origine?.getBoundingClientRect()
  const volo = !RIDOTTO.matches && visibile(r0)
  dlg.classList.add('fermo', 'zoom', 'zoom-nascosto')
  dlg.showModal(); dlg.querySelector('.t-corpo').focus({ preventScroll: true })
  zero.riprendi(); os.avvia()
  os.configura({ tomodachi: sorgenteLcd() })
  os.home()
  zero.luce(1)
  if (volo) {
    await zero.muro(origine)
    origine.style.visibility = 'hidden'
    requestAnimationFrame(() => dlg.classList.add('zoom-sfondo'))
  }
  await zero.apri({ ms: volo ? 420 : 0 })
  if (dlg.classList.contains('carica') && !PIENO.matches) zero.cavo(true)
  musichetta('accendi')
  led.colpo(400)
  await zero.luce(0.2, 130)
  await prepara()
  dlg.classList.remove('zoom-nascosto', 'zoom', 'zoom-sfondo')
  await zero.luce(1, 270)
  Promise.resolve(os.guidaVista() ? null : os.guida()).then(() => { if (dentro && !pzk.conto()) os.apri('account') })
}
async function rimpicciolisci() {
  const r0 = origine?.getBoundingClientRect()
  if (RIDOTTO.matches || !visibile(r0)) return false
  dlg.classList.add('zoom', 'zoom-nascosto')
  await zero.chiudi(origine, { ms: 400 })
  origine.style.visibility = ''
  dlg.close()
  dlg.classList.remove('zoom', 'zoom-nascosto')
  zero.cavo(false); zero.ferma()
  return true
}
export async function apri(app = null, opz = {}) {
  await stile()
  await costruisci()
  if (chiudendo) return
  if (dlg.open) { if (app) await vai(app, opz); else home(); return }
  if (opz.da) origine = opz.da
  const mio = ++giro
  dentro = true; chiudiDopo = false
  dlg.classList.remove('chiude')
  aggiornaStato()
  aggiornaLed()
  misuraPing()
  const ultima = ricordo('cercapersone', { app: null }).app
  const a = app ?? (ultima && APP.some((x) => x.id === ultima) && (!zaino.pagerRotto() || ultima === 'chat') ? ultima : null)
  await ingrandisci(async () => { if (a) await vai(a, { ...opz, muto: true }); else home() })
  if (mio !== giro) return
  if (chiudiDopo) { chiudiDopo = false; chiudi(); return }
  clearInterval(orologio); clearInterval(timerPing)
  orologio = setInterval(() => { if (dlg.open) aggiornaStato() }, 15_000)
  timerPing = setInterval(() => { if (dlg.open && !document.hidden) misuraPing() }, 30_000)
}
export async function chiudi() {
  if (!dlg?.open) return
  if (chiudendo) { sveglia?.(); return chiudendo }
  if (dlg.classList.contains('zoom')) { chiudiDopo = true; return }
  chiudendo = (async () => {
    giro++
    clearInterval(orologio); clearInterval(timerPing)
    clearTimeout(tenutaIndietro); tenutaIndietro = 0
    barraSpegni(false)
    const acceso = dentro
    dentro = false
    if (acceso) {
      led.colpo(400); musichetta('spegni')
      tomodachi.saluta?.(1600)
      os.saluta()
      zero.luce(1)
      await aspetta(1000)
      sveglia = null
      await zero.luce(0, 180)
    }
    os.home()
    if (await rimpicciolisci()) zero.luce(1, 220)
    else {
      zero.luce(1)
      if (origine) origine.style.visibility = ''
      if (!RIDOTTO.matches) {
        dlg.classList.add('chiude')
        await new Promise((ok) => dlg.addEventListener('animationend', ok, { once: true }))
        dlg.classList.remove('chiude')
      }
      dlg.close()
      zero.ferma()
    }
    dlg.classList.remove('fermo')
  })()
  try { await chiudendo } finally { chiudendo = null }
}
export function home() { os?.home() }
export function indietro() {
  if (dentro && !chiudendo) { led.colpo(60); os.tasto('indietro') }
}
export async function vai(id, opz = {}) {
  const a = APP.find((x) => x.id === id)
  if (!a || !os) return
  if (a.azione && !os.pronta(id)) { a.azione(); return }
  led.colpo(140)
  if (a.store && a.se && !a.se()) { await os.apri('pzkstore', { comando: id }); return }
  await os.apri(id)
  if (id === 'chat' && opz.comando && pzk.conto()) (await import('./zero/os/messaggi.js')).vista().comando(opz.comando)
}
export const aperto = () => !!dlg?.open

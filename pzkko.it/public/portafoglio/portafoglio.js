// IL PORTAFOGLIO (29.11): il wallet dei $pzk rifatto come un pezzo del muro di pzkko: un foglio di carta
// spillato alla saracinesca, il saldo scritto grande come un tabellone a led e, sopra il foglio, una moneta
// da 1 $pzk vera in 3D (three.js, lo stesso motore della roulette e di testa o croce) che gira e si può
// trascinare. Dentro ci sono i dati del conto: nome, indirizzo, quando è nato, l'email, gli EUR€, il cambio,
// la borsa e le ultime mosse.
//
// Si apre dal tasto del wallet in home (serranda/index.html, #wallet-muro), da #wallet o con l'evento
// pzkko-wallet di games/pzk.js. Il modulo si carica da solo appena la pagina è tranquilla, ma three.js e la
// moneta arrivano solo al primo clic: il muro resta leggero. I soldi restano quelli di games/pzk.js, e le
// conversioni/gli invii si fanno nell'app Account del cercapersone (pzk.apriWallet).
import * as pzk from '../games/pzk.js'
import { banner } from '../wallet/banner.js'
import { descriviMossa } from '../telefono/app/account.js'

const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)')
const fmt = pzk.fmt
const fmtEur = pzk.fmtEur
const q = (r, s) => r.querySelector(s)
const qa = (r, s) => [...r.querySelectorAll(s)]
const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e }
const valida = (t) => t && !Number.isNaN(new Date(t).getTime())
const data = (t, corto = false) => valida(t)
  ? new Date(t).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: corto ? '2-digit' : 'long', year: corto ? undefined : 'numeric' })
  : '—'
const ora = (t) => valida(t) ? new Date(t).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }) : '--:--'

// ── il tasto del wallet in home: il pannello a led (wallet/banner.js) ────────────────────────────────────
// la batteria del banner: dalle 7 alle 19 si scarica da 100 % a 2 %, poi si carica fino alle 7. È la stessa
// del vecchio wallet (wallet/wallet.js), ma qui non serve tutta la parte del portafoglio di pelle.
const oraMantova = () => {
  const o = window.pzkkoOrologio
  const ms = o?.perGioco?.() ?? o?.adesso?.() ?? Date.now()
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date(ms))
  return Number(p.find((x) => x.type === 'hour').value) % 24 + Number(p.find((x) => x.type === 'minute').value) / 60
}
const batteria = () => {
  const h = oraMantova()
  if (h >= 7 && h < 19) return { pct: Math.round(100 - 98 * ((h - 7) / 12)), carica: false }
  const da = (h >= 19 ? h - 19 : h + 5) / 12
  return { pct: Math.round(2 + 98 * da), carica: true }
}
export function prepara(bottone) { banner(bottone, { batteria }); caricaCSS() }

// ── lo stato della pagina ────────────────────────────────────────────────────────────────────────────────
let dlg = null, S = null, aperto = false, ultimoFuoco = null
let cssPronta = null, scenaMoneta = null, monetaInCorso = false, borsaDati = null, borsaQuando = 0, timer = 0, timerVoce = 0, timerChiudi = 0
let mostrato = null, animaSaldo = 0

function caricaCSS() {
  if (cssPronta) return cssPronta
  cssPronta = new Promise((ok) => {
    if (document.querySelector('link[href="/portafoglio/portafoglio.css"]')) return ok()
    const l = document.createElement('link')
    l.rel = 'stylesheet'; l.href = '/portafoglio/portafoglio.css'; l.onload = l.onerror = ok
    document.head.appendChild(l)
  })
  return cssPronta
}

function voce(testo, male = false) {
  if (!S?.voce) return
  S.voce.textContent = testo
  S.voce.classList.toggle('male', male)
  S.voce.classList.add('si')
  clearTimeout(timerVoce)
  timerVoce = setTimeout(() => S.voce.classList.remove('si'), 4200)
}

function statoBanca() {
  const o = pzk.serverOnline()
  if (o === true) return ['online', 'banca online']
  if (o === false) return ['giu', 'banca in pausa']
  return ['attesa', 'mi collego…']
}

// ── il foglio: la costruzione una volta sola ─────────────────────────────────────────────────────────────
function costruisci() {
  dlg = el('dialog', 'pf')
  dlg.setAttribute('aria-labelledby', 'pf-titolo')
  dlg.innerHTML = `
    <div class="pf-sfondo" aria-hidden="true"></div>
    <div class="pf-foglio" tabindex="-1">
      <span class="pf-nastro pf-nastro--1" aria-hidden="true"></span>
      <span class="pf-nastro pf-nastro--2" aria-hidden="true"></span>
      <span class="pf-nastro pf-nastro--3" aria-hidden="true"></span>
      <header class="pf-testa">
        <p class="pf-marchio"><b>pzkko</b><span>.it</span></p>
        <div class="pf-titolo-blocco">
          <h2 class="pf-titolo" id="pf-titolo">il portafoglio<span class="pf-punto" aria-hidden="true">*</span></h2>
          <p class="pf-sottotitolo">i soldi finti, contati bene</p>
        </div>
        <div class="pf-testa-dx">
          <p class="pf-banca" data-banca><i aria-hidden="true"></i><span data-banca-testo>mi collego…</span></p>
          <button class="pf-chiudi" type="button" aria-label="chiudi il portafoglio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
        </div>
      </header>

      <main class="pf-dentro">
        <section class="pf-eroe" aria-labelledby="pf-saldo-eti">
          <div class="pf-saldo-blocco">
            <div class="pf-pannello">
              <p class="pf-occhiello" id="pf-saldo-eti"><i class="pf-led" aria-hidden="true"></i> saldo disponibile</p>
              <p class="pf-cifra" data-cifra><strong data-saldo>0</strong><span class="pf-unita">$pzk</span></p>
              <p class="pf-euro" data-euro>≈ 0,00 EUR€</p>
              <p class="pf-sotto" data-sotto>sessione · i soldi non si salvano</p>
            </div>
            <div class="pf-azioni" data-azioni>
              <button class="pf-tasto pf-tasto--forte" type="button" data-fai="conto">entra nel conto</button>
              <button class="pf-tasto" type="button" data-fai="converti" hidden>cambia</button>
              <button class="pf-tasto" type="button" data-fai="invia" hidden>invia</button>
              <button class="pf-tasto pf-tasto--icona" type="button" data-fai="sincronizza" aria-label="sincronizza il conto" title="sincronizza"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg></button>
            </div>
            <p class="pf-nota">i $pzk sono finti: non valgono niente, nemmeno la moneta.</p>
          </div>

          <div class="pf-scena">
            <div class="pf-moneta-finta" aria-hidden="true"><span>pzk$</span></div>
            <canvas class="pf-moneta3d" aria-hidden="true"></canvas>
            <p class="pf-trascina">trascina la moneta</p>
            <p class="pf-borsa-riga" data-borsa-riga>1 $pzk = — €</p>
          </div>
        </section>

        <section class="pf-schede" aria-label="i dati del conto">
          <article class="pf-scheda pf-identita">
            <header><h3>la carta del conto</h3><span class="pf-timbro">banca pzk</span></header>
            <dl class="pf-righe">
              <div><dt>nome</dt><dd data-nome>ospite</dd></div>
              <div><dt>indirizzo</dt><dd><button class="pf-copia" type="button" data-fai="copia" data-copia disabled><span data-ind>sessione</span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="1"/><path d="M16 8V5H5v11h3"/></svg></button></dd></div>
              <div><dt>nato il</dt><dd data-nato>—</dd></div>
              <div><dt>email</dt><dd data-email>—</dd></div>
            </dl>
            <p class="pf-nota-carta" data-nota-conto>entra per salvare i $pzk su ogni dispositivo.</p>
          </article>

          <article class="pf-scheda pf-cassa">
            <header><h3>la cassa</h3><span class="pf-segno">EUR€</span></header>
            <p class="pf-grosso" data-eur-cassa>0,00 <small>EUR€</small></p>
            <dl class="pf-righe">
              <div><dt>puliti</dt><dd data-puliti>0 $pzk</dd></div>
              <div><dt>sporchi</dt><dd data-sporchi>0 $pzk</dd></div>
              <div><dt>sul tavolo</dt><dd data-tavolo>0 $pzk</dd></div>
              <div><dt>invii</dt><dd data-invii>non ancora</dd></div>
            </dl>
          </article>

          <article class="pf-scheda pf-borsa">
            <header><h3>la borsa</h3><span class="pf-var" data-var>—</span></header>
            <p class="pf-cambio"><b data-tasso>1,0000</b><span>€ per $pzk</span></p>
            <svg class="pf-grafico" data-grafico viewBox="0 0 220 56" role="img" aria-label="andamento del cambio nelle ultime 24 ore"></svg>
            <p class="pf-minmax" data-minmax>min <b>—</b> · max <b>—</b></p>
          </article>
        </section>

        <section class="pf-mosse" aria-labelledby="pf-mosse-titolo">
          <header class="pf-mosse-testa">
            <h3 id="pf-mosse-titolo">ultime mosse</h3>
            <span>l'estratto conto</span>
          </header>
          <ol class="pf-mosse-lista" data-mosse></ol>
        </section>
      </main>

      <footer class="pf-piede">
        <span class="pf-serie">serie <b>PZK-2026</b> · pzkko.it · i soldi sono finti</span>
        <span class="pf-codice" aria-hidden="true"></span>
        <span class="pf-voce" role="status" aria-live="polite"></span>
      </footer>
    </div>`
  document.body.appendChild(dlg)
  S = {
    corpo: q(dlg, '.pf-foglio'), banca: q(dlg, '[data-banca]'), bancaTesto: q(dlg, '[data-banca-testo]'),
    cifra: q(dlg, '[data-cifra]'), saldo: q(dlg, '[data-saldo]'), euro: q(dlg, '[data-euro]'), euroCassa: q(dlg, '[data-eur-cassa]'), sotto: q(dlg, '[data-sotto]'),
    nome: q(dlg, '[data-nome]'), ind: q(dlg, '[data-ind]'), nato: q(dlg, '[data-nato]'), email: q(dlg, '[data-email]'), notaConto: q(dlg, '[data-nota-conto]'),
    puliti: q(dlg, '[data-puliti]'), sporchi: q(dlg, '[data-sporchi]'), tavolo: q(dlg, '[data-tavolo]'), invii: q(dlg, '[data-invii]'),
    tasso: q(dlg, '[data-tasso]'), var: q(dlg, '[data-var]'), grafico: q(dlg, '[data-grafico]'), minmax: q(dlg, '[data-minmax]'), borsaRiga: q(dlg, '[data-borsa-riga]'),
    mosse: q(dlg, '[data-mosse]'), voce: q(dlg, '.pf-voce'), copia: q(dlg, '[data-copia]'), azioni: qa(dlg, '[data-azioni] [data-fai]'),
    chiudi: q(dlg, '.pf-chiudi'), moneta: q(dlg, '.pf-moneta3d'), scena: q(dlg, '.pf-scena'),
  }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); chiudi() })
  dlg.addEventListener('click', (e) => { if (!e.target.closest('.pf-foglio')) chiudi() })
  S.chiudi.addEventListener('click', chiudi)
  for (const b of qa(dlg, '[data-fai]')) b.addEventListener('click', () => fai(b.dataset.fai))
  pzk.osserva(() => render())
  document.fonts?.ready.then(() => { if (dlg?.open) misuraCifra() }).catch(() => {})
  addEventListener('resize', () => { if (dlg.open) { disegnaBorsa(); misuraCifra(); scenaMoneta?.misura() } })
  RIDOTTO.addEventListener?.('change', () => { if (!scenaMoneta) return; scenaMoneta.ferma(); if (aperto) scenaMoneta.avvia() })
}

// ── il numero grande: conta su, come un tabellone vero ───────────────────────────────────────────────────
function mostraSaldo(n) {
  if (!S) return
  const a = Number(n) || 0
  if (mostrato == null || RIDOTTO.matches || !aperto) { mostrato = a; S.saldo.textContent = fmt(a); return misuraCifra() }
  const da = mostrato
  mostrato = a
  cancelAnimationFrame(animaSaldo)
  const t0 = performance.now(), dur = 520
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / dur), m = 1 - (1 - k) ** 3
    S.saldo.textContent = fmt(da + (a - da) * m)
    if (k < 1) animaSaldo = requestAnimationFrame(passo)
    else { S.saldo.textContent = fmt(a); misuraCifra() }
  }
  animaSaldo = requestAnimationFrame(passo)
}
function misuraCifra() {
  if (!S) return
  const n = S.saldo.textContent.length
  S.cifra.classList.toggle('lungo', n > 8)
  S.cifra.classList.toggle('xlungo', n > 11)
  S.cifra.style.removeProperty('font-size')
  requestAnimationFrame(() => {
    if (!S || !S.cifra.isConnected) return
    const dentro = S.cifra.clientWidth
    const usato = S.cifra.scrollWidth
    if (dentro > 20 && usato > dentro) {
      const fs = parseFloat(getComputedStyle(S.cifra).fontSize)
      S.cifra.style.fontSize = `${Math.max(20, Math.floor((fs * dentro) / usato * .97))}px`
    }
  })
}

function render() {
  if (!dlg || !S) return
  const c = pzk.conto(), s = pzk.saldo(), e = pzk.euro(), t = pzk.tasso()
  const tav = c ? Math.max(0, Math.round(((c.pzk ?? s) - s) * 2) / 2) : 0
  mostraSaldo(s)
  S.euro.textContent = c ? `≈ ${fmtEur(s * t)} EUR€` : '≈ — EUR€ · sessione'
  S.euroCassa.innerHTML = `${fmtEur(e)} <small>EUR€</small>`
  const quando = pzk.sincronizzato()
  S.sotto.textContent = c ? (pzk.scaduto() ? 'il cambio è vecchio: sincronizza' : quando ? `sincronizzato alle ${ora(quando)}` : 'da sincronizzare') : 'sessione · i soldi non si salvano'
  const [st, txt] = statoBanca()
  S.banca.className = `pf-banca ${st}`
  S.bancaTesto.textContent = txt
  S.nome.textContent = c?.nome ?? 'ospite'
  S.ind.textContent = c?.ind ?? 'sessione'
  S.copia.disabled = !c
  S.nato.textContent = c?.creato ? data(c.creato) : '—'
  S.email.textContent = c?.email ?? '—'
  S.notaConto.textContent = !c ? 'entra per salvare i $pzk su ogni dispositivo.' : c.indCambiato ? 'l’indirizzo l’hai scelto tu: non si cambia più.' : 'l’indirizzo si può cambiare una volta sola.'
  S.puliti.textContent = `${fmt(pzk.puliti())} $pzk`
  S.sporchi.textContent = `${fmt(pzk.sporchi())} $pzk`
  S.tavolo.textContent = `${fmt(tav)} $pzk`
  S.sporchi.classList.toggle('acceso', pzk.sporchi() > 0)
  S.tavolo.classList.toggle('acceso', tav > 0)
  S.invii.textContent = !c ? 'serve il conto' : c.invii ? 'aperti' : valida(c.inviiDa) ? `dal ${data(c.inviiDa, true)}` : 'non ancora'
  const mostraConto = !c
  for (const b of S.azioni) {
    if (b.dataset.fai === 'conto') b.hidden = !mostraConto
    if (b.dataset.fai === 'converti' || b.dataset.fai === 'invia') b.hidden = mostraConto
  }
  posaMosse(c)
  disegnaBorsa()
}

function posaMosse(c) {
  if (!S) return
  S.mosse.replaceChildren()
  const mosse = [...(c?.mosse ?? [])].slice(-6).reverse()
  if (!c) {
    const li = el('li', 'pf-vuoto')
    li.append(el('b', null, 'da ospite non c’è un estratto conto.'), el('span', null, 'entra nel conto: le mosse restano lì.'))
    S.mosse.append(li)
    return
  }
  if (!mosse.length) { const li = el('li', 'pf-vuoto'); li.textContent = 'niente ancora: la prima mossa compare qui.'; S.mosse.append(li); return }
  for (const m of mosse) {
    const d = descriviMossa(m)
    const li = el('li', 'pf-mossa')
    li.append(el('span', 'pf-quando', d.quando), el('span', 'pf-cosa', d.cosa))
    const n = el('span', `pf-quanto ${d.segno}`, d.n || '')
    li.append(n)
    S.mosse.append(li)
  }
}

// ── il conto / le azioni ────────────────────────────────────────────────────────────────────────────────
async function fai(cosa) {
  if (cosa === 'copia') {
    const c = pzk.conto()
    if (!c) return
    try { await navigator.clipboard.writeText(c.ind); voce('indirizzo copiato') } catch { voce('non riesco a copiare: è ' + c.ind, true) }
    return
  }
  if (cosa === 'sincronizza') {
    voce('sincronizzo…')
    const d = await pzk.sincronizza()
    if (d?.ok) { voce('conto sincronizzato'); borsa(true) } else voce(d?.errore ?? 'la banca non risponde', true)
    render()
    return
  }
  if (['conto', 'converti', 'invia'].includes(cosa)) {
    chiudi()
    setTimeout(() => pzk.apriWallet(cosa), 160)
  }
}

// ── la borsa: il cambio e la linea delle 24 ore ──────────────────────────────────────────────────────────
async function borsa(forza = false) {
  if (!S) return
  if (!forza && borsaDati && Date.now() - borsaQuando < 60000) return disegnaBorsa()
  try {
    const r = await fetch('/api/borsa/?da=24h', { signal: AbortSignal.timeout?.(12000) })
    borsaDati = await r.json()
  } catch { borsaDati = { ok: false, offline: true } }
  borsaQuando = Date.now()
  disegnaBorsa()
}
function disegnaBorsa() {
  if (!S) return
  const d = borsaDati
  const t = Number.isFinite(d?.tasso) ? d.tasso : pzk.conto() ? pzk.tasso() : null
  S.tasso.textContent = t == null ? '—' : t.toFixed(4).replace('.', ',')
  const v = Number.isFinite(d?.var24) ? d.var24 : null
  if (v == null) { S.var.textContent = d == null ? '…' : d && !d.ok ? 'chiusa' : '—'; S.var.className = 'pf-var' }
  else { S.var.textContent = `${v >= 0 ? '▲' : '▼'} ${Math.abs(v * 100).toFixed(2).replace('.', ',')} %`; S.var.className = `pf-var ${v >= 0 ? 'su' : 'giu'}` }
  S.borsaRiga.innerHTML = t == null ? '1 $pzk = <b>—</b> €' : `1 $pzk = <b>${t.toFixed(4).replace('.', ',')}</b> €${v == null ? '' : ` <i class="${v >= 0 ? 'su' : 'giu'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v * 100).toFixed(2).replace('.', ',')} %</i>`}`
  const pts = d?.ok ? d.punti : null
  if (!pts || pts.length < 2) {
    S.grafico.innerHTML = `<path d="M4 40 C 50 36, 90 44, 120 38 S 180 30, 216 34" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 5" opacity=".38"/><text x="110" y="20" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">${d == null ? 'mi collego…' : 'borsa chiusa'}</text>`
    S.minmax.innerHTML = 'min <b>—</b> · max <b>—</b>'
    return
  }
  let lo = Infinity, hi = -Infinity
  for (const [, x] of pts) { if (x < lo) lo = x; if (x > hi) hi = x }
  const m = (hi - lo) * .12 || hi * .02 || .02
  lo -= m; hi += m
  const X = (i) => 4 + (i / (pts.length - 1)) * 212
  const Y = (x) => 50 - ((x - lo) / (hi - lo)) * 44
  let linea = '', area = `M4 54 L${X(0).toFixed(1)} ${Y(pts[0][1]).toFixed(1)}`
  pts.forEach(([, x], i) => { const p = `${X(i).toFixed(1)} ${Y(x).toFixed(1)}`; linea += `${i ? ' L' : 'M'}${p}`; area += ` L${p}` })
  area += ' L216 54 Z'
  const su = pts[pts.length - 1][1] >= pts[0][1]
  S.grafico.innerHTML = `<defs><linearGradient id="pf-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${su ? '#2eb85c' : '#c2181b'}" stop-opacity=".28"/><stop offset="1" stop-color="${su ? '#2eb85c' : '#c2181b'}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#pf-grad)"/><path d="${linea}" fill="none" stroke="${su ? '#2eb85c' : '#c2181b'}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(pts.length - 1).toFixed(1)}" cy="${Y(pts[pts.length - 1][1]).toFixed(1)}" r="3.2" fill="${su ? '#2eb85c' : '#c2181b'}" stroke="#fff" stroke-width="1.2"/>`
  S.minmax.innerHTML = `min <b>${lo.toFixed(4)}</b> · max <b>${hi.toFixed(4)}</b>`
  const cap = d.cap
  if (cap?.pzk != null) S.minmax.innerHTML += ` · cap <b>${fmt(cap.pzk)}</b>`
}

// ── la moneta in 3D (three.js, caricato solo al primo clic) ──────────────────────────────────────────────
let threeP = null
const three = () => (threeP ??= import('../games/roulette/lib/three.js'))

async function avviaMoneta() {
  if (!S?.moneta || monetaInCorso) return
  monetaInCorso = true
  try {
    const THREE = await three()
    await Promise.race([
      Promise.all([
        document.fonts.load('400 120px "Bungee"'),
        document.fonts.load('400 210px "Alfa Slab One"'),
        document.fonts.load('400 70px "Anton"'),
        document.fonts.load('400 60px "Permanent Marker"'),
      ]).catch(() => {}),
      new Promise((ok) => setTimeout(ok, 1800)),
    ])
    if (!aperto || scenaMoneta) return // l'hanno chiuso mentre arrivava three.js
    scenaMoneta = moneta3D(THREE, S.moneta)
    scenaMoneta.avvia()
  } catch (e) {
    console.warn('moneta 3D non disponibile', e)
    dlg.classList.add('pf--finta')
  } finally {
    monetaInCorso = false
  }
}

function moneta3D(THREE, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.12
  const scena = new THREE.Scene()
  scena.environment = ambiente(THREE, renderer)
  scena.environmentIntensity = 1.15
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60)
  camera.position.set(0, .18, 4.35)
  camera.lookAt(0, 0, 0)

  const sole = new THREE.DirectionalLight(0xfff2d6, 2.4)
  sole.position.set(-2.2, 3.2, 3.6)
  scena.add(sole)
  const taglio = new THREE.DirectionalLight(0x9fe9ff, 1.5)
  taglio.position.set(3.2, 1.4, -2.2)
  scena.add(taglio)
  const calda = new THREE.DirectionalLight(0xffd7a0, .7)
  calda.position.set(-2.8, -1.8, 1.8)
  scena.add(calda)
  scena.add(new THREE.HemisphereLight(0xfff8ee, 0x2a1d12, .35))

  const gruppo = new THREE.Group()
  gruppo.rotation.x = -.08
  scena.add(gruppo)

  const front = faccia(THREE, 'fronte')
  const back = faccia(THREE, 'retro')
  const geoFaccia = new THREE.CircleGeometry(.982, 160)
  const matFaccia = (tex, bump) => new THREE.MeshPhysicalMaterial({
    map: tex, bumpMap: bump, bumpScale: .045, color: 0xffffff, metalness: .58, roughness: .38,
    clearcoat: .24, clearcoatRoughness: .3, envMapIntensity: .85,
  })
  const fronte = new THREE.Mesh(geoFaccia, matFaccia(front.colore, front.rilievo))
  fronte.position.z = .052
  const retro = new THREE.Mesh(geoFaccia, matFaccia(back.colore, back.rilievo))
  retro.position.z = -.052
  retro.rotation.y = Math.PI
  gruppo.add(fronte, retro)

  const fianco = costa(THREE)
  gruppo.add(fianco)

  const toro = new THREE.TorusGeometry(.982, .018, 12, 180)
  const matBordo = new THREE.MeshPhysicalMaterial({ color: 0xd9b46a, metalness: 1, roughness: .26, envMapIntensity: 1.3 })
  const bordo1 = new THREE.Mesh(toro, matBordo); bordo1.position.z = .05
  const bordo2 = new THREE.Mesh(toro, matBordo); bordo2.position.z = -.05
  gruppo.add(bordo1, bordo2)

  let raf = 0, ultimo = 0, extra = 0, trascina = null, visibile = false
  let t0 = performance.now()
  const BASE = .38, AMP = .36, PERIODO = 9.5
  const auto = (t) => BASE + Math.sin(((t - t0) / 1000) * (Math.PI * 2 / PERIODO)) * AMP + extra
  const misura = () => {
    const w = Math.max(2, canvas.clientWidth), h = Math.max(2, canvas.clientHeight)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.render(scena, camera)
  }
  const ciclo = (t) => {
    if (!visibile) return
    ultimo = t
    gruppo.rotation.y = auto(t)
    gruppo.rotation.x = -.08 + Math.sin(t * .0005) * .028
    gruppo.position.y = Math.sin(t * .0008) * .016
    renderer.render(scena, camera)
    raf = requestAnimationFrame(ciclo)
  }
  const avvia = () => {
    if (visibile) return
    visibile = true
    extra = 0
    if (!ultimo) t0 = performance.now()
    gruppo.rotation.y = RIDOTTO.matches ? .52 : auto(performance.now())
    misura()
    if (RIDOTTO.matches) { renderer.render(scena, camera); return }
    ultimo = 0
    raf = requestAnimationFrame(ciclo)
  }
  const ferma = () => { visibile = false; cancelAnimationFrame(raf) }
  canvas.addEventListener('pointerdown', (e) => {
    if (RIDOTTO.matches) return
    canvas.setPointerCapture?.(e.pointerId)
    trascina = { x: e.clientX, y: e.clientY, extra, y0: gruppo.rotation.x }
    canvas.style.cursor = 'grabbing'
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!trascina) return
    extra = trascina.extra + (e.clientX - trascina.x) * .012
    gruppo.rotation.y = auto(performance.now())
    gruppo.rotation.x = Math.max(-.42, Math.min(.42, trascina.y0 + (e.clientY - trascina.y) * .004))
    renderer.render(scena, camera)
  })
  const lascia = () => {
    if (!trascina) return
    trascina = null
    canvas.style.cursor = 'grab'
  }
  canvas.addEventListener('pointerup', lascia)
  canvas.addEventListener('pointercancel', lascia)
  new ResizeObserver(() => misura()).observe(canvas)
  return { avvia, ferma, misura }
}

function ambiente(THREE, renderer) {
  const st = new THREE.Scene()
  st.background = new THREE.Color(0x1d1710)
  const luce = (w, h, x, y, z, k, col = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m)
  }
  luce(4, 4, .5, 4.2, .5, 1.9, 0xfff4e4)
  luce(2.2, 1.3, -.8, 2.2, 3.4, 1.7, 0xffe6bc)
  luce(1.4, 5, -5, 2.2, -.4, 4.4, 0xeaf5ff)
  luce(1.1, 2.4, 3.8, .4, 2.4, 1.4, 0xffe6b4)
  luce(1.3, 1.8, 3.4, .8, -2.6, 1.6, 0xffc7b8)
  luce(10, 10, 0, -3.4, 0, .08, 0xb99a72)
  const pm = new THREE.PMREMGenerator(renderer)
  const t = pm.fromScene(st, .03).texture
  pm.dispose()
  return t
}

// ── le facce della moneta: si disegnano su una tela (oro, incisione, scritta) ────────────────────────────
function tela(px = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = px
  return [c, c.getContext('2d')]
}
function stella(g, x, y, r, colore) {
  g.save(); g.fillStyle = colore; g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * .42 : r
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr
    i ? g.lineTo(px, py) : g.moveTo(px, py)
  }
  g.closePath(); g.fill(); g.restore()
}
function arco(g, testo, raggio, centro, verso, font, colore, spaziatura = .08) {
  g.save(); g.font = font; g.fillStyle = colore; g.textAlign = 'center'; g.textBaseline = 'middle'
  const larghezze = [...testo].map((ch) => g.measureText(ch).width + spaziatura * 18)
  const tot = larghezze.reduce((a, b) => a + b, 0) / raggio
  let a = centro - verso * tot / 2
  ;[...testo].forEach((ch, i) => {
    const passo = larghezze[i] / raggio
    const ang = a + verso * passo / 2
    g.save(); g.translate(512 + Math.cos(ang) * raggio, 512 + Math.sin(ang) * raggio)
    g.rotate(ang + (verso > 0 ? Math.PI / 2 : -Math.PI / 2))
    g.fillText(ch, 0, 0); g.restore()
    a += verso * passo
  })
  g.restore()
}
function faccia(THREE, lato) {
  const [c, g] = tela(1024)
  const oro = g.createRadialGradient(390, 330, 40, 512, 512, 560)
  oro.addColorStop(0, '#ffe6a1'); oro.addColorStop(.38, '#e6bf6d'); oro.addColorStop(.72, '#c99a44'); oro.addColorStop(1, '#91682b')
  g.fillStyle = oro; g.fillRect(0, 0, 1024, 1024)
  // le righe della brunitura, appena visibili
  g.save(); g.globalAlpha = .12; g.strokeStyle = '#6f4e1d'; g.lineWidth = 2
  for (let i = 0; i < 120; i++) { g.beginPath(); g.arc(512, 512, 300 + Math.random() * 190, Math.random() * 6.28, Math.random() * 6.28); g.stroke() }
  g.restore()
  const ink = '#2b1b06', ink2 = '#4a300c', rosso = '#b3121f'
  g.strokeStyle = ink; g.lineWidth = 16; g.beginPath(); g.arc(512, 512, 492, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = 'rgba(255,244,190,.75)'; g.lineWidth = 5; g.beginPath(); g.arc(512, 512, 480, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = ink2; g.lineWidth = 3; g.beginPath(); g.arc(512, 512, 404, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = 'rgba(72,46,10,.45)'; g.lineWidth = 2; g.setLineDash([4, 9]); g.beginPath(); g.arc(512, 512, 430, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
  const fontArco = '400 40px "Anton", "Arial Narrow", sans-serif'
  if (lato === 'fronte') {
    arco(g, 'PZKKO.IT', 442, -Math.PI / 2, 1, fontArco, ink, .28)
    arco(g, 'NON VALE NULLA', 442, Math.PI / 2, -1, fontArco, ink, .28)
    arco(g, 'UNA MONETA DI NIENTE', 388, -Math.PI / 2, 1, '400 23px "Anton", sans-serif', 'rgba(43,27,6,.72)', .18)
    stella(g, 190, 512, 20, rosso); stella(g, 834, 512, 20, rosso)
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '400 210px "Alfa Slab One", "Anton", serif'
    let misura = g.measureText('pzk$').width
    const scala = Math.min(1.35, 560 / misura)
    g.translate(512, 512); g.scale(scala, scala)
    g.fillStyle = 'rgba(255,241,177,.7)'; g.fillText('pzk$', 7, 10)
    g.fillStyle = ink; g.fillText('pzk$', 0, 0)
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,243,190,.34)'; g.strokeText('pzk$', 0, 0)
    g.restore()
    g.font = '400 28px "Anton", sans-serif'; g.fillStyle = 'rgba(43,27,6,.8)'; g.textAlign = 'center'
    g.fillText('SOLO PER GIOCARE · 2026', 512, 664)
    // il bollino della banca
    g.save(); g.translate(512, 330); g.rotate(-.04); g.strokeStyle = 'rgba(179,18,31,.7)'; g.lineWidth = 4
    g.beginPath(); g.arc(0, 0, 52, 0, Math.PI * 2); g.stroke()
    g.font = '400 17px "Anton", sans-serif'; g.fillStyle = 'rgba(179,18,31,.8)'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('BANCA', 0, -13); g.fillText('PZK', 0, 9); g.restore()
  } else {
    arco(g, 'UNA MONETA DI NIENTE', 442, -Math.PI / 2, 1, fontArco, ink, .28)
    arco(g, 'SOLO PER GIOCARE', 442, Math.PI / 2, -1, fontArco, ink, .28)
    // la lumachina di pzkko: la spirale del guscio, il corpo e le antenne
    g.save(); g.translate(512, 490); g.strokeStyle = ink; g.lineWidth = 24; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath()
    for (let i = 0; i <= 360; i++) { const a = (i / 360) * Math.PI * 5.6, r = 5 + a * 7.6; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.stroke()
    g.beginPath(); g.moveTo(-4, 152); g.bezierCurveTo(-92, 176, -172, 128, -176, 72); g.bezierCurveTo(-178, 38, -150, 26, -118, 42); g.stroke()
    g.beginPath(); g.moveTo(-150, 36); g.lineTo(-184, -12); g.moveTo(-128, 28); g.lineTo(-126, -28); g.stroke()
    g.beginPath(); g.arc(-186, -18, 7, 0, Math.PI * 2); g.arc(-126, -34, 7, 0, Math.PI * 2); g.fillStyle = ink; g.fill()
    g.restore()
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '400 66px "Permanent Marker", cursive'; g.fillStyle = ink; g.fillText('pzkko', 512, 736)
    g.font = '400 46px "Bungee", "Anton", sans-serif'; g.fillStyle = 'rgba(43,27,6,.86)'; g.fillText('1 $PZK', 512, 812)
    stella(g, 512, 250, 15, rosso)
    g.restore()
  }
  // il rilievo: la stessa incisione in grigio, per il bump map (le scritte scure sono incassate)
  const [b, bg] = tela(1024)
  bg.filter = 'grayscale(1) contrast(1.08)'
  bg.drawImage(c, 0, 0)
  bg.filter = 'none'
  const colore = new THREE.CanvasTexture(c)
  colore.colorSpace = THREE.SRGBColorSpace
  colore.anisotropy = 8
  const rilievo = new THREE.CanvasTexture(b)
  rilievo.anisotropy = 8
  return { colore, rilievo }
}
function costa(THREE) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, '#8a6125'); grad.addColorStop(.22, '#f3d487'); grad.addColorStop(.5, '#c79b49'); grad.addColorStop(.78, '#f0ce7a'); grad.addColorStop(1, '#7e5720')
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 128)
  for (let x = 0; x < 1024; x += 7) {
    g.fillStyle = x % 14 ? 'rgba(58,36,7,.42)' : 'rgba(255,244,190,.26)'
    g.fillRect(x, 0, 2, 128)
  }
  g.fillStyle = 'rgba(255,248,210,.16)'; g.fillRect(0, 18, 1024, 8)
  g.fillStyle = 'rgba(58,36,7,.22)'; g.fillRect(0, 98, 1024, 5)
  const geo = new THREE.CylinderGeometry(1, 1, .1, 256, 1, true)
  geo.rotateX(Math.PI / 2)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.anisotropy = 8
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: tex, bumpScale: .018, color: 0xd9b46a, metalness: 1, roughness: .3, envMapIntensity: 1.2 })
  return new THREE.Mesh(geo, mat)
}

// ── apri / chiudi ───────────────────────────────────────────────────────────────────────────────────────
export async function apri(sezione = null) {
  // le vecchie sezioni del wallet (conto, cambio, invia) restano nell'app Account del cercapersone
  if ({ entra: 1, conto: 1, converti: 1, cambio: 1, invia: 1, altro: 1 }[sezione]) return pzk.apriWallet(sezione)
  await caricaCSS()
  if (!dlg) costruisci()
  clearTimeout(timerChiudi)
  const gia = dlg.open
  dlg.classList.remove('chiude')
  dlg.classList.remove('pf--finta')
  if (!gia) {
    ultimoFuoco = document.activeElement
    dlg.showModal()
    dlg.scrollTop = 0
    S.corpo.focus({ preventScroll: true })
  }
  aperto = true
  if (!gia && mostrato == null) mostrato = 0
  render()
  if (!scenaMoneta) avviaMoneta()
  else scenaMoneta.avvia()
  pzk.sincronizza().catch(() => {})
  borsa()
  clearInterval(timer)
  timer = setInterval(() => { if (dlg.open) render() }, 30000)
}
export function chiudi() {
  if (!dlg?.open) return
  aperto = false
  clearInterval(timer)
  cancelAnimationFrame(animaSaldo)
  scenaMoneta?.ferma()
  dlg.classList.add('chiude')
  timerChiudi = setTimeout(() => {
    if (!dlg?.open) return
    dlg.close()
    dlg.classList.remove('chiude')
    ultimoFuoco?.focus?.({ preventScroll: true })
  }, RIDOTTO.matches ? 0 : 180)
}

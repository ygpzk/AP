const QUI = new URL('.', import.meta.url).href
const ART = '/art/'
const fmt = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('it-IT')
const limita = (x, a, b) => Math.min(b, Math.max(a, x))
const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e }

const pagina = () => window.pzkkoPagina

const ROMA = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
const minuto = (ms) => { const [h, m, s] = ROMA.format(new Date(ms)).split(':').map(Number); return h * 60 + m + s / 60 }
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`
const adesso = () => pagina().orologio.adesso()
const vai = (m) => { const o = pagina().orologio, t = o.adesso(); o.imposta(t + (m - minuto(t)) * 60000); pagina().aggiorna() }
const sole = () => { const s = pagina().sole(adesso()); return { alba: minuto(s.alba), tramonto: minuto(s.tramonto) } }


let dlg, voceEl, corpo, schede, conta, controlli = [], giro = 0, scheda = 'grafica', conSuono = false
const SCHEDE = [['grafica', 'avvio'], ['ora', 'ora e sera'], ['strada', 'strada'], ['suono', 'suono']]
const rotella = () => document.querySelector('.rotella')

export async function apri() {
  if (!dlg) await costruisci()
  if (dlg.open) return chiudi()
  dlg.classList.remove('chiude', 'giu')
  dlg.show()
  rotella()?.setAttribute('aria-expanded', 'true')
  if (!document.activeElement?.closest?.('.rotella')) document.activeElement?.blur?.()
  if (!conSuono && window.pzkkoSuono) riempiSuono()
  rileggi(true)
  avviaConta()
}

function chiudi() {
  if (!dlg?.open || dlg.classList.contains('chiude')) return
  rotella()?.setAttribute('aria-expanded', 'false')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { dlg.close(); return }
  dlg.classList.add('chiude')
  dlg.addEventListener('animationend', () => { dlg.classList.remove('chiude'); dlg.close() }, { once: true })
}

const voce = (t) => { if (voceEl) voceEl.textContent = t }

async function costruisci() {
  await new Promise((ok) => {
    const l = document.createElement('link')
    l.rel = 'stylesheet'; l.href = QUI + 'regia.css'
    l.onload = ok; l.onerror = ok
    document.head.appendChild(l)
  })
  try { scheda = localStorage.getItem('pzkko-regia-scheda') || scheda } catch {}
  if (!SCHEDE.some(([k]) => k === scheda)) scheda = 'grafica'
  dlg = document.createElement('dialog')
  dlg.className = 'rg'
  dlg.setAttribute('aria-labelledby', 'rg-titolo')
  dlg.innerHTML = `
    <img class="rg-nastro rg-n1" src="${ART}nastro/carta-gommata.webp" alt="" width="483" height="183">
    <img class="rg-nastro rg-n2" src="${ART}nastro/carta-gommata.webp" alt="" width="483" height="183">
    <div class="rg-dentro">
      <header class="rg-testa">
        <h2 id="rg-titolo">regia</h2>
        <p class="rg-voce" aria-live="polite">scegli e guarda</p>
        <button class="rg-tondo rg-abbassa" type="button" aria-label="abbassa la regia"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 15c4 4 7 7 11 11 4-4 8-8 11-11"/></svg></button>
        <button class="rg-tondo rg-chiudi" type="button" aria-label="chiudi la regia"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 10c7 6 14 13 22 21M30 8c-6 8-13 15-21 23"/></svg></button>
      </header>
      <div class="rg-schede" role="tablist" aria-label="le parti della regia"></div>
      <div class="rg-corpo"></div>
      <footer class="rg-piede"><ul class="rg-conta" aria-label="come va la scena"></ul><button class="rg-piccolo rg-rimetti" type="button">rimetti tutto</button></footer>
    </div>`
  document.body.appendChild(dlg)
  voceEl = dlg.querySelector('.rg-voce')
  conta = dlg.querySelector('.rg-conta')
  corpo = dlg.querySelector('.rg-corpo')
  schede = dlg.querySelector('.rg-schede')
  dlg.querySelector('.rg-chiudi').addEventListener('click', chiudi)
  dlg.querySelector('.rg-abbassa').addEventListener('click', () => dlg.classList.toggle('giu'))
  dlg.querySelector('.rg-rimetti').addEventListener('click', rimetti)
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg.open) chiudi() })

  for (const [k, t] of SCHEDE) {
    const b = el('button', 'rg-scheda', t)
    b.type = 'button'; b.id = `rg-s-${k}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', `rg-p-${k}`); b.dataset.k = k
    b.addEventListener('click', () => mostra(k))
    b.addEventListener('keydown', (e) => {
      const i = SCHEDE.findIndex(([x]) => x === k), j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: SCHEDE.length - 1 }[e.key]
      if (j === undefined) return
      e.preventDefault()
      const n = SCHEDE[(j + SCHEDE.length) % SCHEDE.length][0]
      mostra(n); schede.querySelector(`[data-k="${n}"]`).focus()
    })
    schede.appendChild(b)
    const p = el('div', 'rg-pagina')
    p.id = `rg-p-${k}`; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = -1
    corpo.appendChild(p)
  }
  riempi()
  mostra(scheda)
  setInterval(() => { if (dlg.open) rileggi() }, 500)
}

function mostra(k) {
  scheda = k
  try { localStorage.setItem('pzkko-regia-scheda', k) } catch {}
  for (const b of schede.children) { const s = b.dataset.k === k; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1 }
  for (const p of corpo.children) p.hidden = p.id !== `rg-p-${k}`
  corpo.scrollTop = 0
  rileggi(true)
}

let inCostruzione = null
const pag = (k) => corpo.querySelector(`#rg-p-${k}`)
const metti = (k, figli) => { inCostruzione = pag(k); controlli = controlli.filter((c) => c.pagina !== inCostruzione); inCostruzione.replaceChildren(...figli()); inCostruzione = null }
function riempi() {
  metti('grafica', comeParte)
  metti('ora', paginaOra)
  metti('strada', paginaStrada)
  riempiSuono()
}
const riempiSuono = () => { conSuono = !!window.pzkkoSuono; metti('suono', paginaSuono) }

const comeParte = () => {
  const P = pagina(), C = () => P.scelte ?? {}
  return [
    titolo('come parte', 25),
    caselle('ora', [['sempre giorno', 'giorno'], ['vera (con la notte)', 'vera']], () => C().ora ?? 'vera', (v) => P.scegli?.('ora', v)),
    caselle('meteo', [['sempre sole', 'sole'], ['vero', 'vero']], () => C().meteo ?? 'vero', (v) => P.scegli?.('meteo', v)),
    nota('Le scelte restano salvate in questo dispositivo.'),
  ]
}

const registra = (c) => { c.pagina = inCostruzione; controlli.push(c); return c }
function rileggi(tutti = false) {
  for (const c of controlli) {
    if (c.pagina?.hidden || (!tutti && !c.vivo)) continue
    let v
    try { v = c.leggi() } catch { continue }
    const k = JSON.stringify(v) ?? 'undefined'
    if (k !== c.mostrato) { c.mostrato = k; c.mette(v) }
  }
}
const riga = (nome, ...dentro) => {
  const r = el('div', 'rg-riga')
  const n = el('span', 'rg-nome', nome), b = el('b', 'rg-val')
  n.appendChild(b)
  r.append(n, ...dentro)
  return { r, val: b }
}
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function caselle(nome, valori, leggi, scrivi, { vivo = false } = {}) {
  const g = el('div', 'rg-caselle')
  g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', nome)
  const { r, val } = riga(nome, g)
  const bottoni = valori.map(([t, v]) => {
    const b = el('button', 'rg-casella', t)
    b.type = 'button'; b.setAttribute('role', 'radio')
    b.addEventListener('click', () => { scrivi(v); voce(`${nome}: ${t}`); rileggi(true) })
    g.appendChild(b)
    return b
  })
  g.addEventListener('keydown', (e) => {
    const i = bottoni.indexOf(document.activeElement), d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (i < 0 || !d) return
    e.preventDefault()
    const j = (i + d + bottoni.length) % bottoni.length
    bottoni[j].focus(); bottoni[j].click()
  })
  registra({ vivo, leggi, mette: (v) => {
    const i = valori.findIndex(([, x]) => uguali(x, v))
    bottoni.forEach((b, j) => { b.setAttribute('aria-checked', String(j === i)); b.tabIndex = j === Math.max(0, i) ? 0 : -1 })
    val.textContent = i >= 0 ? '' : 'su misura'
  } })
  return r
}
function cursore(nome, def, fiche = 25) {
  const { min, max, log, passo } = def
  const norm = (v) => (log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min))
  const denorm = (k) => { let v = log ? min * (max / min) ** k : min + k * (max - min); if (passo) v = Math.round(v / passo) * passo; return v }
  const box = el('div', 'rg-cursore')
  const auto = def.auto ? el('button', 'rg-casella rg-auto', def.autoNome ?? 'auto') : null
  const pista = el('div', 'rg-pista')
  const input = el('input')
  input.type = 'range'; input.min = 0; input.max = 1000; input.step = 1
  input.setAttribute('aria-label', nome)
  pista.style.setProperty('--fiche', `url(${ART}fiches/f${fiche}.webp)`)
  const sotto = el('div', 'rg-tacche'), segni = el('div', 'rg-segni')
  sotto.setAttribute('aria-hidden', 'true'); segni.setAttribute('aria-hidden', 'true')
  for (const [v, t] of def.tacche ?? []) { const s = el('span', null, t); s.style.left = `${limita(norm(v), 0, 1) * 100}%`; sotto.appendChild(s) }
  pista.append(input, sotto, segni)
  if (auto) {
    auto.type = 'button'
    auto.addEventListener('click', () => {
      const v = def.leggi() === null ? def.autoValore?.() ?? denorm(Number(input.value) / 1000) : null
      def.scrivi(v); voce(`${nome}: ${v === null ? def.autoTesto?.() ?? 'auto' : def.testo(v)}`); rileggi(true)
    })
    box.appendChild(auto)
  }
  box.appendChild(pista)
  const { r, val } = riga(nome, box)
  let presa = false
  input.addEventListener('input', () => { presa = true; const v = denorm(Number(input.value) / 1000); def.scrivi(v); voce(`${nome}: ${def.testo(v)}`); mostraV(v) })
  input.addEventListener('change', () => { presa = false; rileggi(true) })
  const mostraV = (v) => {
    const k = limita(norm(v === null ? def.autoValore?.() ?? min : v), 0, 1)
    if (!presa) input.value = String(Math.round(k * 1000))
    pista.style.setProperty('--k', k.toFixed(4))
    pista.classList.toggle('in-auto', v === null)
    auto?.setAttribute('aria-pressed', String(v === null))
    const t = v === null ? def.autoTesto?.() ?? 'auto' : def.testo(v)
    val.textContent = t
    input.setAttribute('aria-valuetext', t)
  }
  registra({ vivo: def.vivo, leggi: () => (def.leggi() === null && def.autoValore ? { auto: def.autoValore() } : def.leggi()), mette: (x) => {
    mostraV(x?.auto !== undefined ? null : x)
    if (def.segni) {
      const s = def.segni(), k = JSON.stringify(s.map(([x]) => Math.round(x)))
      if (k !== segni.dataset.k) { segni.dataset.k = k; segni.replaceChildren(...s.map(([x, t]) => { const e = el('span', null, t); e.style.left = `${limita(norm(x), 0, 1) * 100}%`; return e })) }
    }
  } })
  return r
}
const tasti = (lista) => {
  const d = el('div', 'rg-tasti')
  for (const [t, fa, grosso] of lista) {
    const b = el('button', grosso ? 'rg-gira' : 'rg-piccolo', t)
    b.type = 'button'
    b.addEventListener('click', () => { fa(); voce(t); rileggi(true) })
    d.appendChild(b)
  }
  return d
}
const nota = (t) => el('p', 'rg-nota', t)
const notaViva = (testo) => { const p = nota(''); registra({ vivo: true, leggi: testo, mette: (t) => { p.textContent = t } }); return p }
const titolo = (t, fiche) => { const h = el('h3', 'rg-titolo'); h.innerHTML = `<img src="${ART}fiches/f${fiche}.webp" alt="" width="170" height="174">`; h.append(t); return h }

const si = [['sì', true], ['no', false]]
function paginaOra() {
  const P = pagina()
  const tre = (spenta, accesa) => [['auto', null], [spenta, 0], [accesa, 1]]
  return [
    titolo('il tempo', 500),
    notaViva(() => (P.scelte?.ora === 'vera' ? 'si parte all\'ora vera di mantova, con la sera e la notte' : 'si parte sempre a mezzogiorno, fermi') + ': si sceglie in cima alla scheda «grafica». qui si prova, e ricaricando torna com\'era.'),
    cursore('ora', { min: 0, max: 1439, passo: 1, vivo: true, leggi: () => Math.floor(minuto(adesso())), scrivi: vai, testo: hhmm,
      tacche: [0, 6, 12, 18, 24].map((h) => [Math.min(1439, h * 60), String(h)]), segni: () => { const s = sole(); return [[s.alba, 'alba'], [s.tramonto, 'tramonto']] } }, 500),
    caselle('velocità', [['ferma', 0], ['x1', 1], ['x10', 10], ['x60', 60], ['x600', 600]], () => (P.orologio.fermo ? 0 : P.orologio.veloce),
      (v) => { P.orologio.fermo = v === 0; if (v) P.orologio.veloce = v; P.aggiorna() }),
    tasti([
      ['alba', () => vai(sole().alba - 15)], ['mezzogiorno', () => vai(12 * 60)], ['tramonto', () => vai(sole().tramonto - 5)],
      ['sera', () => vai(sole().tramonto + 55)], ['mezzanotte', () => vai(0)], ['adesso', () => { P.orologio.imposta(Date.now()); P.aggiorna() }],
    ]),
    titolo('la sera', 100),
    cursore('buio', { min: 0, max: 1, auto: true, vivo: true, leggi: () => P.forza.notte, scrivi: (v) => { P.forza.notte = v; P.aggiorna() },
      testo: (v) => fmt(v), autoValore: () => P.luci.notte, autoTesto: () => `auto · ${fmt(P.luci.notte)}`, tacche: [[0, 'giorno'], [1, 'notte']] }, 100),
    caselle('insegna', tre('spenta', 'accesa'), () => P.forza.insegna, (v) => { P.forza.insegna = v; P.aggiorna() }),
    caselle('lampioni', tre('spenti', 'accesi'), () => P.forza.lampioni, (v) => { P.forza.lampioni = v; P.aggiorna() }),
    caselle('sfarfallio', si, () => P.regola.sfarfallio, (v) => { P.regola.sfarfallio = v }),
    nota('auto = col tramonto di mantova: il buio da 40 minuti prima, l\'insegna al tramonto, i lampioni 12 minuti dopo.'),
  ]
}

function paginaStrada() {
  const P = pagina()
  const fuori = [
    titolo('le auto', 5),
    tasti([['passa un\'auto', () => P.passaAuto(), true]]),
    cursore('ogni', { min: 5, max: 180, log: true, passo: 1, leggi: () => P.regola.ogni, scrivi: (v) => { P.regola.ogni = v }, testo: (v) => `${v} s`,
      tacche: [[5, '5 s'], [15, '15'], [60, '1 min'], [180, '3 min']] }, 5),
    caselle('fari', [['a caso', null], ['alogeni', 0], ['led', 1], ['xeno', 2]], () => P.regola.fari, (v) => { P.regola.fari = v }),
    caselle('neon sotto', [['a caso', null], ['sì', true], ['no', false]], () => P.regola.neon, (v) => { P.regola.neon = v }),
    cursore('ferma', { min: -0.2, max: 1.2, auto: true, autoNome: 'passa', leggi: () => P.regola.ferma, scrivi: (v) => P.fermaAuto(v),
      testo: (v) => `ferma a ${fmt(v)}`, autoValore: () => 0.5, autoTesto: () => 'passa e va', tacche: [[0, 'sinistra'], [0.5, 'davanti'], [1, 'destra']] }, 5),
    nota('di notte, coi lampioni accesi, ne passa una ogni 20–90 secondi; «passa un\'auto» la fa passare anche di giorno.'),
  ]
  return fuori
}

const musicaDi = () => { try { return window.parent !== window ? window.parent.pzkkoSuono ?? null : null } catch { return null } }
function paginaSuono() {
  const U = window.pzkkoSuono
  if (!U) return [titolo('il suono', 25), nota('i suoni della strada non ci sono ancora: partono al primo tocco o tasto sulla pagina.')]
  const prova = (lista) => tasti(lista.map(([t, n]) => [t, () => U.prova(n)]))
  return [
    titolo('il suono', 25),
    caselle('suono', si, () => U.acceso, (v) => U.accendi(v, true), { vivo: true }),
    cursore('la strada', { min: 0, max: 1, leggi: () => U.volume, scrivi: (v) => { U.volume = v }, testo: (v) => `${Math.round(v * 100)}%`, tacche: [[0, 'zitta'], [1, 'forte']] }, 25),
    cursore('la musica', { min: 0, max: 1, leggi: () => (musicaDi() ?? U).musica ?? 0.3, scrivi: (v) => { (musicaDi() ?? U).musica = v }, testo: (v) => `${Math.round(v * 100)}%`, tacche: [[0, 'zitta'], [1, 'forte']] }, 25),
    nota('tutto sintetizzato. da provare:'),
    prova([['le campane', 'campane'], ['mezzogiorno', 'mezzogiorno'], ['un tuono', 'tuono'], ['bussa', 'bussa']]),
    prova([['campanello', 'campanello'], ['vetro', 'vetro'], ['maniglione', 'maniglione'], ['lattina', 'lattina'], ['pozza', 'pozza'], ['chiusino', 'chiusino'], ['cartello', 'cartello'], ['asse delle zucche', 'legno'], ['carta', 'carta'], ['la biro', 'penna']]),
    prova([['passeri', 'passeri'], ['tortora', 'tortora'], ['piccioni', 'piccioni'], ['cornacchia', 'cornacchia'], ['rondoni', 'rondoni'], ['merlo', 'merlo'], ['civetta', 'civetta'], ['allocco', 'allocco']]),
    prova([['motorino', 'motorino'], ['clacson', 'clacson'], ['tapparella', 'tapparella']]),
    prova([['fischietto', 'fischietto'], ['boato del gol', 'boato'], ['uuuh del palo', 'uuuh']]),
  ]
}

function rimetti() {
  const P = pagina()
  for (const k in P.forza) P.forza[k] = null
  if (P.rimettiOra) P.rimettiOra()
  else { P.orologio.fermo = false; P.orologio.veloce = 1; P.orologio.imposta(Date.now()) }
  Object.assign(P.regola, { ogni: 55, fari: null, neon: null, sfarfallio: true })
  P.fermaAuto(null)
  if (window.pzkkoSuono) Object.assign(window.pzkkoSuono, { volume: 0.2, musica: 0.3 })
  if (musicaDi()) musicaDi().musica = 0.3
  P.aggiorna()
  rileggi(true)
  voce('Impostazioni ripristinate. Le preferenze di avvio restano salvate.')
}

function avviaConta() {
  if (giro) return
  const voci = Array.from({ length: 3 }, () => conta.appendChild(el('li')))
  let n = 0, t0 = performance.now()
  const scrivi = (li, t, c = '') => { if (li.textContent !== t) li.textContent = t; if (li.className !== c) li.className = c; li.hidden = !t }
  const passo = (now) => {
    if (!dlg.open) { giro = 0; conta.replaceChildren(); return }
    giro = requestAnimationFrame(passo)
    n++
    if (now - t0 < 500) return
    const P = pagina()
    const fps = Math.round((n * 1000) / (now - t0))
    n = 0; t0 = now
    scrivi(voci[0], `${fps} fps`, fps < 40 ? 'rosso' : 'verde')
    scrivi(voci[1], hhmm(minuto(adesso())) + (P.orologio.fermo ? ' ferma' : P.orologio.veloce > 1 ? ` x${P.orologio.veloce}` : ''))
    scrivi(voci[2], `buio ${fmt(P.luci.notte)}`)
  }
  giro = requestAnimationFrame(passo)
}

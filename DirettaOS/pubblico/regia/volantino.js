// Diretta OS, la regia: i volantini. Le immagini da mandare in onda stampate sulla carta (pubblico/volantino.js).
// I volantini sono quanti ne vuoi: «volantino» c'è sempre, gli altri (volantino2, volantino3…) nascono quando carichi
// un'immagine e non ce n'è uno vuoto, o col «+ nuovo». Ognuno è un pezzo a sé (la sua riga, la sua leva, il suo posto,
// la sua carta, il suo muro); tutti hanno questo stesso foglio, che lavora sul volantino scelto.
// Le immagini si caricano in quattro modi: col tasto «+ aggiungi altre immagini», trascinandole sulla regia (in un punto
// qualsiasi, anche sul monitor), dal riquadro nel foglio, o incollandole (ctrl+v, per uno screenshot). Qualsiasi formato: le apre il server (immagini.mjs),
// e dice se sono trasparenti. L'SVG no: il server non lo sa disegnare, quindi qui diventa un PNG prima di partire.
// Sotto, la galleria (una sola, per tutti i volantini): clic per metterla sul volantino scelto, la × per cancellarla
// (due volte, come i tasti che non tornano indietro). Ogni volantino va in onda con la sua leva, come tutti i pezzi:
// caricare non accende niente.
import { $, R, nome, pulito, fai, faiJ, quando, scegli, sicuro, VOLANTINO } from './nucleo.js'
import { CARTE } from '/volantino.js'

const mb = (n) => `${(n / 1048576).toFixed(n < 10485760 ? 1 : 0).replace('.', ',')} MB`
$('#vo-carte').innerHTML = Object.entries(CARTE).map(([k, c]) => `<button class="casella vo-carta" data-vo-carta="${k}" style="--c:${c}" aria-pressed="false">${k}</button>`).join('')

// il volantino su cui lavora il foglio: quello scelto in regia (se non è un volantino, il primo)
const mio = () => (VOLANTINO.test(R.scelto ?? '') ? R.scelto : 'volantino')
const volantini = () => R.stato?.volantini?.pezzi ?? {}
const corto = (p) => nome(p).toLowerCase()

// ── quello che dice ──
let zitto = null
function dice(testo, tono = '') {
  const d = $('#vo-dice')
  d.hidden = !testo; d.textContent = testo ?? ''; d.dataset.tono = tono
  clearTimeout(zitto)
  if (tono === 'ok') zitto = setTimeout(() => { d.hidden = true }, 9000)
}

// ── caricare ──
// l'SVG diventa un PNG di 2048 pixel di lato (il disegno lo fa il browser, che lo sa fare; niente script, è un'immagine)
async function svgInPng(f) {
  const url = URL.createObjectURL(f)
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('l’SVG non si apre')); i.src = url })
    let w = img.naturalWidth || 1024, h = img.naturalHeight || 1024
    const k = 2048 / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k)
    const c = document.createElement('canvas'); c.width = w; c.height = h
    c.getContext('2d').drawImage(img, 0, 0, w, h)
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('l’SVG non si disegna'))), 'image/png'))
  } finally { URL.revokeObjectURL(url) }
}
// Ogni immagine va su un volantino vuoto (prima quello scelto, se è vuoto), o il server ne fa uno nuovo; il foglio
// segue il volantino dove è andata, così si vede subito com'è venuta
let coda = Promise.resolve(), inCoda = 0
export function carica(files) {
  const lista = [...(files ?? [])]
  if (!lista.length) return
  if (!VOLANTINO.test(R.scelto ?? '')) scegli('volantino') // (il foglio dei volantini si apre: lì si vede com'è andata)
  for (const f of lista) { inCoda++; coda = coda.then(() => una(f)).finally(() => { inCoda-- }) }
}
async function una(f) {
  let corpo = f, nome = f.name || `incollata-${new Date().toLocaleTimeString('it-IT').replace(/:/g, '-')}.png`
  const altre = inCoda > 1 ? ` (ne restano ${inCoda - 1})` : ''
  dice(`apro «${nome}», ${mb(f.size)}${altre}…`, 'attesa')
  try {
    if (/svg/i.test(f.type) || /\.svg$/i.test(nome)) { corpo = await svgInPng(f); nome = `${nome.replace(/\.svg$/i, '')}.png` }
    const p = mio(), vuoto = !volantini()[p]?.id
    const r = await fetch(`/api/immagine?nome=${encodeURIComponent(nome)}${vuoto ? `&pezzo=${p}` : ''}`, { method: 'POST', body: corpo })
    const j = await r.json().catch(() => ({ ok: false, dice: `il server ha risposto ${r.status}` }))
    if (j.ok) {
      const x = j.immagine
      dice(`«${x.nome}», ${x.formato} ${x.ow} × ${x.oh}: ${j.dice}${altre}`, 'ok')
      if (j.pezzo && j.pezzo !== R.scelto) scegli(j.pezzo)
    } else dice(`«${nome}» non va: ${j.dice}`, 'no')
  } catch (e) { dice(`«${nome}» non va: ${e.message}`, 'no') }
  galleria(true)
}
// «+ aggiungi altre immagini» e il riquadro aprono la stessa scelta dei file, tanti insieme: nessuna prende il posto di
// un'immagine che c'è già, ognuna va su un volantino vuoto o su uno nuovo
$('#vo-aggiungi').addEventListener('click', () => $('#vo-file').click())
$('#vo-cade').addEventListener('click', () => $('#vo-file').click())
$('#vo-file').addEventListener('change', (e) => { carica(e.target.files); e.target.value = '' })

// trascinare un file sulla regia, in un punto qualsiasi: sopra a tutto compare il foglio dove lasciarlo
const cala = document.createElement('div')
cala.className = 'vo-cala'; cala.hidden = true
cala.innerHTML = '<div><b>lascia qui</b><span>ogni immagine diventa un volantino, stampata su carta</span></div>'
document.body.append(cala)
let sopra = 0
const conFile = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files')
document.addEventListener('dragenter', (e) => { if (!conFile(e)) return; sopra++; cala.hidden = false })
document.addEventListener('dragleave', (e) => { if (!conFile(e)) return; if (--sopra <= 0) { sopra = 0; cala.hidden = true } })
document.addEventListener('dragover', (e) => { if (!conFile(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy' })
document.addEventListener('drop', (e) => {
  if (!conFile(e)) return
  e.preventDefault() // (se no il browser apre il file al posto della regia)
  sopra = 0; cala.hidden = true
  carica(e.dataTransfer.files)
})
// incollare un'immagine (uno screenshot, un'immagine copiata da un sito), se non si sta scrivendo in un campo
document.addEventListener('paste', (e) => {
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
  const files = [...(e.clipboardData?.files ?? [])]
  if (!files.length) return
  e.preventDefault()
  carica(files)
})

// ── la fila dei volantini: uno per casella (il numero; il pallino se è in onda), quello scelto segnato, e «+ nuovo» ──
// (si riscrive solo quello che è cambiato: lo stato arriva spesso, e riscrivere toglie il fuoco e il passaggio del mouse)
function scriviSe(el, html) { if (el.__html !== html) { el.__html = html; el.innerHTML = html } }
function fila() {
  const p = mio(), tutti = volantini(), attivi = R.stato?.attivi ?? {}
  scriviSe($('#vo-tutti'), Object.entries(tutti).map(([q, v]) => {
    const n = q === 'volantino' ? '1' : q.slice(9)
    const titolo = `${nome(q)}${v.id ? `: ${v.nome}` : ', vuoto'}${attivi[q] ? ', in onda' : ''}`
    return `<button class="casella vo-n${attivi[q] ? ' su' : ''}${v.id ? '' : ' vuoto'}" type="button" data-scegli="${q}" aria-pressed="${q === p}" title="${pulito(titolo)}">${n}</button>`
  }).join('') + '<button class="casella vo-nuovo" type="button" data-vo-nuovo title="un volantino nuovo, vuoto: poi scegli la sua immagine nella galleria">+ nuovo</button>')
}
$('#vo-tutti').addEventListener('click', (e) => {
  if (!e.target.closest('[data-vo-nuovo]')) return // (le caselle dei volantini le sceglie regia.js: data-scegli)
  faiJ({ tipo: 'volantino', nuovo: true, pezzo: mio() }).then((r) => {
    if (!r.pezzo) return dice('il volantino nuovo non è venuto', 'no')
    scegli(r.pezzo)
    dice(`${corto(r.pezzo)}: scegli la sua immagine nella galleria, o caricane una`, 'ok')
  })
})

// ── la galleria ──
let elenco = [], giro = -1, chiede = null
async function galleria(subito = false) {
  const g = R.stato?.volantini?.giro ?? 0
  if (!subito && g === giro) return
  giro = g
  try { elenco = (await (await fetch('/api/immagini', { cache: 'no-store' })).json()).lista ?? [] } catch { return }
  disegna()
}
function disegna() {
  const p = mio(), tutti = volantini(), v = tutti[p] ?? {}
  // (sotto ogni immagine, su quali altri volantini sta già)
  const dove = (id) => Object.entries(tutti).filter(([q, x]) => q !== p && x.id === id).map(([q]) => corto(q))
  scriviSe($('#vo-galleria'), elenco.length
    ? elenco.map((x) => {
      const chi = [x.formato, `${x.ow} × ${x.oh}`, x.alfa ? 'trasparente' : 'piena', x.animata && 'animata'].filter(Boolean).join(', ')
      const anche = dove(x.id)
      return `<figure class="vo-una${x.alfa ? ' alfa' : ''}" data-vo="${x.id}" aria-current="${x.id === v.id}">
        <button class="vo-scegli" type="button" data-vo-scegli="${x.id}" title="${pulito(`${x.nome}\n${chi}\n${x.via}`)}"><img src="/immagini/${x.file}" alt="" loading="lazy" decoding="async"></button>
        <figcaption><b>${pulito(x.nome)}</b><small>${pulito(chi)}</small>${anche.length ? `<small class="vo-anche">anche sul ${pulito(anche.join(', '))}</small>` : ''}<i class="vo-cosa">${x.alfa ? 'ritaglio' : 'volantino'}</i></figcaption>
        <button class="vo-via" type="button" data-vo-via="${x.id}" aria-label="Cancella ${pulito(x.nome)}" title="cancella">×</button>
      </figure>`
    }).join('')
    : '<p class="nota vo-niente">ancora nessuna immagine</p>')
  $('#vo-togli').disabled = !v.id
  $('#vo-butta').hidden = p === 'volantino' // (il primo resta sempre: si svuota soltanto)
  for (const b of document.querySelectorAll('[data-vo-carta]')) b.setAttribute('aria-pressed', b.dataset.voCarta === (v.carta ?? 'bianca'))
  fila()
}
$('#vo-galleria').addEventListener('click', (e) => {
  const s = e.target.closest('[data-vo-scegli]'), via = e.target.closest('[data-vo-via]')
  if (s) { fai({ tipo: 'volantino', pezzo: mio(), scegli: s.dataset.voScegli }); return }
  if (!via) return
  // la × chiede «sicuro?» e cancella solo al secondo clic, entro tre secondi
  if (chiede?.b === via) { clearTimeout(chiede.fra); chiede = null; fai({ tipo: 'volantino', via: via.dataset.voVia }); return }
  if (chiede) { clearTimeout(chiede.fra); chiede.b.classList.remove('sicuro'); chiede.b.textContent = '×' }
  via.classList.add('sicuro'); via.textContent = 'sicuro?'
  chiede = { b: via, fra: setTimeout(() => { via.classList.remove('sicuro'); via.textContent = '×'; chiede = null }, 3000) }
})
$('#vo-carte').addEventListener('click', (e) => { const b = e.target.closest('[data-vo-carta]'); if (b) fai({ tipo: 'volantino', pezzo: mio(), carta: b.dataset.voCarta }) })
$('#vo-togli').addEventListener('click', () => fai({ tipo: 'volantino', pezzo: mio(), scegli: null }))
// togliere un volantino (non il primo): se ne vanno la sua riga, la leva, il posto e il muro. Due clic, come la ×
sicuro($('#vo-butta'), () => {
  const p = mio()
  if (p === 'volantino') return
  fai({ tipo: 'volantino', pezzo: p, togli: true })
  scegli('volantino')
})

// (il volantino scelto c'era e non c'è più, tolto da un'altra regia: si torna al primo. Uno appena nato può arrivare
//  qui prima dello stato che lo contiene: quello non si conta)
let cerano = new Set()
quando('stato', (s) => {
  if (!s.volantini) return
  const ora = Object.keys(s.volantini.pezzi), sparito = VOLANTINO.test(R.scelto ?? '') && cerano.has(R.scelto) && !ora.includes(R.scelto)
  cerano = new Set(ora)
  if (sparito) { scegli('volantino'); return }
  if (s.volantini.giro !== giro) galleria()
  else if (VOLANTINO.test(R.scelto ?? '')) disegna()
})
quando('scelto', (p) => { if (VOLANTINO.test(p ?? '')) galleria(true) })

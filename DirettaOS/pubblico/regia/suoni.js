// La scheda «suoni»: i file in pubblico/suoni, uno per tasto, più i suoni dell'interfaccia e delle scene.
// Suonano nella regia (Chromium). In Camo basta aggiungere l'audio dell'applicazione «Chromium» alle sorgenti audio
// e il mix arriva a Discord dal microfono virtuale «Camo», insieme al Yeti. Nessun cavo virtuale.
import { $, pulito, quando } from './nucleo.js'
import { VIA } from '/pezzi.js'
import { SCENE } from '/scene-nomi.js'
import { leggi, salva, sblocca, ui, scena } from './audio.js'

const lista = $('#suoni-lista')
const cerca = $('#suoni-cerca')
const ferma = $('#suoni-ferma')
const volume = $('#suoni-volume')
const volumeN = $('#suoni-volume-n')
const uiVol = $('#suoni-ui')
const uiVolN = $('#suoni-ui-n')
const scenaVol = $('#suoni-scene')
const scenaVolN = $('#suoni-scene-n')
const dice = $('#suoni-dice')
const CONF = leggi()
const SCENE_SUONI = new Set([...VIA, ...SCENE])
let tutti = [], attivi = new Set(), caricato = false
let prima = null, ultimoUi = 0, ultimoSlider = 0, ultimaScena = 0

const bello = (s) => s.replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase())
const aggiornaFerma = () => { ferma.disabled = attivi.size === 0 }

// ── i volumi: interfaccia, scene, soundboard ──
function volumi() {
  uiVol.value = Math.round(CONF.ui * 100)
  scenaVol.value = Math.round(CONF.scene * 100)
  volume.value = Math.round(CONF.board * 100)
  uiVolN.textContent = `${uiVol.value}%`
  scenaVolN.textContent = `${scenaVol.value}%`
  volumeN.textContent = `${volume.value}%`
}

uiVol.addEventListener('input', () => { uiVolN.textContent = `${uiVol.value}%`; salva({ ui: uiVol.value / 100 }) })
scenaVol.addEventListener('input', () => { scenaVolN.textContent = `${scenaVol.value}%`; salva({ scene: scenaVol.value / 100 }) })
volume.addEventListener('input', () => {
  volumeN.textContent = `${volume.value}%`
  salva({ board: volume.value / 100 })
  for (const a of attivi) a.volume = volume.value / 100
})
uiVol.addEventListener('change', () => { sblocca(); ui.tap() })
scenaVol.addEventListener('change', () => { sblocca(); scena.accendi('meteo') })

// ── i suoni dell'interfaccia: un colpetto per ogni tasto, una nota per le leve ──
document.addEventListener('click', (e) => {
  const b = e.target.closest('button, a, [role="switch"]')
  if (!b || b.disabled || b.closest('#suoni')) return
  const ora = Date.now()
  if (ora - ultimoUi < 30) return
  ultimoUi = ora
  sblocca()
  const d = b.dataset
  // i comandi che hanno un suono loro: podcast, tv, letto, Red Bull, puff, lente, foto
  if (d.cast) return scena.accendi('podcast')
  if (d.tv) return scena.accendi('tv')
  if (d.letto) return scena.accendi('conto')
  if (d.rb) return scena.accendi(+d.rb === 1 ? 'redbull' : 'conto')
  if (d.pod) return scena.accendi('puff')
  if (d.meteo !== undefined) return scena.accendi('meteo')
  if (d.modo || d.impara) return scena.accendi('azienda')
  if (d.fotoOra) return scena.accendi('azienda')
  const premuto = b.getAttribute('aria-pressed'), scelto = b.getAttribute('aria-checked')
  if (premuto !== null) ui.toggle(premuto !== 'true')
  else if (scelto !== null) ui.toggle(scelto !== 'true')
  else ui.tap()
})

// i cursori: un tic mentre si muovono, non a ogni pixel
document.addEventListener('input', (e) => {
  if (!e.target.matches('input[type="range"]') || e.target.closest('#suoni')) return
  const ora = Date.now()
  if (ora - ultimoSlider < 70) return
  ultimoSlider = ora
  sblocca(); ui.slider()
})

// scegliere un pezzo sul monitor: un colpo di matita; lasciarlo: un colpo più basso
quando('scelto', (p) => { sblocca(); if (p) ui.pick(); else ui.drop() })

// ── le scene: quando un pezzo va in onda o si spegne ──
quando('stato', (s) => {
  if (!s?.attivi) return
  const ora = s.attivi
  if (!prima) { prima = { ...ora }; return }
  const cambiati = Object.keys(ora).filter((k) => !!ora[k] !== !!prima[k])
  prima = { ...ora }
  if (!cambiati.length) return
  const accesi = cambiati.filter((k) => ora[k])
  // una scena o un «torno subito»: parte il suo effetto, e basta (gli altri pezzi che si spengono insieme non suonano)
  const scenaOra = accesi.find((k) => SCENE_SUONI.has(k))
  if (scenaOra) {
    if (Date.now() - ultimaScena < 250) return
    ultimaScena = Date.now(); scena.accendi(scenaOra); return
  }
  // tanti pezzi in un colpo (tutti/nessuno): una nota sola
  if (cambiati.length > 3) { scena.batch(accesi.length > 0); return }
  if (accesi.length) { scena.accendi(accesi[0]); return }
  scena.spegni(cambiati[0])
})

// ── la soundboard: i file in pubblico/suoni ──
function mostra() {
  const q = cerca.value.trim().toLowerCase()
  const visibili = tutti.filter((s) => !q || s.nome.toLowerCase().includes(q))
  lista.innerHTML = visibili.length
    ? visibili.map((s) => `<button class="tasto" type="button" data-file="${pulito(s.file)}" title="${pulito(bello(s.nome))}">${pulito(bello(s.nome))}</button>`).join('')
    : `<p class="suoni-vuoto">nessun suono${q ? ` per «${pulito(q)}»` : ''}. Metti i file in <code>pubblico/suoni</code>.</p>`
}

function suona(file) {
  const a = new Audio(`/suoni/${encodeURIComponent(file)}`)
  a.volume = (+volume.value || 0) / 100
  attivi.add(a)
  aggiornaFerma()
  const togli = () => { attivi.delete(a); aggiornaFerma() }
  a.addEventListener('ended', togli, { once: true })
  a.addEventListener('error', () => { dice.textContent = `non riesco a suonare ${file}`; togli() }, { once: true })
  a.play().catch(() => { dice.textContent = 'il browser ha bloccato l’audio: riprova col clic'; togli() })
  dice.textContent = `suona ${bello(file.replace(/\.[^.]+$/, ''))}`
}

async function carica(forza = false) {
  if (caricato && !forza) return
  caricato = true
  try {
    const r = await fetch('/api/suoni', { cache: 'no-store' })
    if (!r.ok) throw new Error(r.status)
    const j = await r.json()
    tutti = Array.isArray(j.suoni) ? j.suoni : []
    mostra()
    dice.textContent = tutti.length ? `${tutti.length} suoni, in pubblico/suoni` : 'nessun suono: metti i file in pubblico/suoni'
  } catch {
    tutti = []
    mostra()
    dice.textContent = 'non riesco a leggere l’elenco: il server è acceso?'
  }
}

lista.addEventListener('click', (e) => {
  const b = e.target.closest('[data-file]')
  if (b) suona(b.dataset.file)
})

cerca.addEventListener('input', mostra)

ferma.addEventListener('click', () => {
  for (const a of attivi) { a.pause(); a.currentTime = 0 }
  attivi.clear()
  aggiornaFerma()
  dice.textContent = 'fermi'
})

// la scheda si rilegge quando la apri: un file nuovo compare senza ricaricare la regia
$('[data-dock="suoni"]')?.addEventListener('click', () => carica(true))

volumi()
carica()

// Diretta OS, la regia · i comandi del livello DedSec.
// Gli stessi nomi del PZK//ARTS x DEDSEC (HUD, ESP, rain, static, PAL, glitch, mamosh, intercept, hex, a caso, spento)
// più i tre dall'apertura di Watch Dogs 2: intro ctOS, NetHack, maschera LED.
// I tasti sono quelli del DedSec (H E R S P G M I X F O) più C N W, da soli o con Ctrl+Alt; il pezzo resta a tutto
// schermo. Ridare lo stesso filtro lo fa ripartire da capo (l'intro, soprattutto).
import { $, $$, R, fai, quando } from './nucleo.js'
import { DEDSEC_NOMI } from '/dedsec-dati.js'

const TASTI = { c: 'intro', n: 'nethack', w: 'wrench', h: 'hud', e: 'esp', r: 'rain', s: 'static', p: 'pal', g: 'glitch', m: 'mamosh', i: 'intercept', x: 'hex', f: 'random', o: 'off' }

function comando(v) {
  if (v === 'hud') fai({ tipo: 'dedsec', toggle: 'hud' })
  else if (v === 'esp') fai({ tipo: 'dedsec', toggle: 'esp' })
  else if (v === 'random') fai({ tipo: 'dedsec', caso: true })
  else fai({ tipo: 'dedsec', effetto: v })
}

document.addEventListener('click', (e) => {
  const h = e.target.closest('[data-ds-hud]')
  if (h) { fai({ tipo: 'dedsec', hud: !R.stato?.dedsec?.hud }); return }
  const s = e.target.closest('[data-ds-esp]')
  if (s) { fai({ tipo: 'dedsec', esp: !R.stato?.dedsec?.esp }); return }
  const b = e.target.closest('[data-ds]')
  if (b) comando(b.dataset.ds)
})

function mostra() {
  const d = R.stato?.dedsec ?? {}
  $('#ds-hud')?.setAttribute('aria-pressed', d.hud ? 'true' : 'false')
  $('#ds-esp')?.setAttribute('aria-pressed', d.esp ? 'true' : 'false')
  for (const b of $$('#ds-effetti [data-ds]')) b.setAttribute('aria-pressed', b.dataset.ds === d.effetto ? 'true' : 'false')
  const dice = `${DEDSEC_NOMI[d.effetto] ?? 'spento'} · HUD ${d.hud ? 'acceso' : 'spento'} · ESP ${d.esp ? 'acceso' : 'spento'}`
  if ($('#ds-dice') && $('#ds-dice').textContent !== dice) $('#ds-dice').textContent = dice
}

quando('stato', mostra)

document.addEventListener('keydown', (e) => {
  if (e.target?.matches?.('input, select, textarea') || document.querySelector('dialog[open]')) return
  const k = e.key.toLowerCase()
  const v = TASTI[k]
  if (!v) return
  // con un modificatore solo Ctrl+Alt vale; altrimenti il tasto da solo (la regia deve avere il fuoco)
  if ((e.ctrlKey || e.altKey || e.metaKey) && !(e.ctrlKey && e.altKey)) return
  e.preventDefault()
  comando(v)
})

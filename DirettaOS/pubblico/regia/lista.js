// Diretta OS, la regia: il foglio dei pezzi, a sinistra.
// Una riga per pezzo: la spia, il nome (evidenziato se è in onda), sotto dove sta appeso e se è ritoccato, e la leva
// che lo manda in onda. Clic sul nome: lo sceglie, e il suo foglio va a destra. In fondo come stanno il server e
// l'occhio, la webcam da lasciare a Camo e il risparmio della scheda video.
// (le scene e i «torno subito» non stanno qui: sono tasti, nello schedario sotto il monitor)
import { $, $$, R, L, VIA, nome, pulito, fai, quando, volantiniDi } from './nucleo.js'
import { PC } from '/pc.js'
import { CAST } from '/cast-pezzi.js'

const ONDA = ['cornice', 'dedsec', 'nome', 'spie', 'conto', 'meteo', 'tasti', 'social', 'meme', 'adv', 'adigeo', 'redbull', 'puff', 'bandiera', 'cavi', 'volantino']
const riga = (p) => `<div class="riga" data-riga="${p}"><button class="riga-nome" data-scegli="${p}"><i class="spia"></i><b>${pulito(nome(p))}</b><small></small></button><button class="leva" role="switch" aria-checked="false" data-pezzo="${p}" aria-label="${pulito(nome(p))} in onda"><i></i></button></div>`
// i volantini in più (volantino2, volantino3…) vengono subito dopo il primo: le righe si rifanno quando ne nasce uno
// o se ne va uno
let volantiniPrima = null
function ondaDisegna(altri = []) {
  const k = altri.join(',')
  if (k === volantiniPrima) return
  volantiniPrima = k
  $('#pz-onda').innerHTML = ONDA.flatMap((p) => (p === 'volantino' ? [p, ...altri] : [p])).map(riga).join('')
  if ($('#cerca').value) $('#cerca').dispatchEvent(new Event('input')) // (se stai cercando, la ricerca vale anche per le nuove)
}
ondaDisegna()
$('#pz-rete').innerHTML = riga('esterna')
$('#pz-pc').innerHTML = PC.map(riga).join('')
$('#pz-cast').innerHTML = CAST.map(riga).join('')

// ── cerca: restano le righe col nome che scrivi ──
$('#cerca').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase()
  let visti = 0
  for (const r of $$('#lista-corpo [data-riga]')) { r.hidden = !!q && !nome(r.dataset.riga).toLowerCase().includes(q); if (!r.hidden) visti++ }
  for (const b of $$('#lista-corpo .righe')) {
    const vuota = !!q && !b.querySelector('.riga:not([hidden])')
    b.hidden = vuota
    if (b.previousElementSibling?.matches('h3')) b.previousElementSibling.hidden = vuota
  }
  $('#cerca-vuoto').hidden = visti > 0
})
$('#cerca').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; e.target.dispatchEvent(new Event('input')) } })

// ── le righe seguono lo stato ──
function righe() {
  const s = R.stato
  if (!s) return
  const M = s.muri?.[L()]
  for (const r of $$('#lista-corpo [data-riga]')) {
    const p = r.dataset.riga, su = !!s.attivi[p]
    r.classList.toggle('su', su)
    r.classList.toggle('scelto', p === R.scelto)
    r.querySelector('.leva').setAttribute('aria-checked', su)
    r.querySelector('.spia').dataset.tono = su ? 'verde' : ''
    const q = M?.pezzi?.[p], m = q && M.pareti.find((x) => x.id === q.muro)
    const sotto = [m && `appeso a ${m.nome || 'un muro'}`, s.regola?.[p] && 'ritoccato', s.viaPrima?.includes(p) && 'torna quando torni', p === 'esterna' && rete(s)]
    r.querySelector('small').textContent = sotto.filter(Boolean).join(', ')
  }
  const n = Object.entries(s.attivi).filter(([p, su]) => su && !VIA.includes(p)).length
  $('#conta-onda').textContent = n ? `${n} in onda` : 'tutto spento'
}
// la vista esterna: se il portatile c'è, e se manda
function rete(s) {
  const v = s.esterna ?? {}
  if (v.collegata) return v.segnale === 'persa' ? 'segnale perso' : s.attivi.esterna ? '' : 'collegata'
  return v.https !== false ? 'aspetta il portatile' : ''
}
quando('stato', (s) => {
  ondaDisegna(volantiniDi(s))
  righe()
  $('#apri-vista').textContent = s.esterna?.collegata ? 'gestisci' : 'collega un pc'
  $('#cam').textContent = s.camLibera ? 'riprendi la cam' : 'libera la cam'
  $('#cam').setAttribute('aria-pressed', !!s.camLibera)
  $('#gpu').setAttribute('aria-pressed', !!s.gpuLeggero)
  occhio()
})
quando('regola', righe)
quando('scelto', (p) => {
  for (const r of $$('#lista-corpo [data-riga]')) r.classList.toggle('scelto', r.dataset.riga === p)
  if (p) $(`#lista-corpo [data-riga="${p}"]`)?.scrollIntoView({ block: 'nearest' })
})

// ── in fondo: il server, l'occhio, la webcam, la scheda video ──
quando('filo', (su) => {
  $('#filo').dataset.tono = su ? 'ok' : 'no'
  $('#filo').textContent = su ? 'server acceso' : 'server staccato'
})
function occhio() {
  const o = R.conti, t = $('#occhio-timbro')
  t.dataset.tono = R.stato?.camLibera ? 'attesa' : !o.acceso ? '' : o.testa === 'volto' || o.testa === 'segue' ? 'ok' : 'attesa'
  t.textContent = R.stato?.camLibera ? 'cam libera' : !o.acceso ? 'occhio spento' : o.cerca === false ? 'occhio, solo monitor' : `occhio ${o.fps ?? 0} al secondo`
  t.title = o.acceso && o.cerca !== false ? `${o.ms ?? 0} millisecondi per foto` : ''
}
quando('conti', occhio)
// la webcam «Camo»: libera (nessuno di qui la legge, e in Camo si può cambiare profilo) o ripresa
$('#cam').addEventListener('click', () => R.stato && fai({ tipo: 'cam', libera: !R.stato.camLibera }))
$('#gpu').addEventListener('click', () => R.stato && fai({ tipo: 'gpuLeggero', su: !R.stato.gpuLeggero }))

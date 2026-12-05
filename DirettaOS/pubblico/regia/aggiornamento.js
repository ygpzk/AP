// Diretta OS, la regia: il banner che obbliga a ricaricare quando il server ha già i file nuovi.
// Il server scrive aggiornamento.json prima di riavviarsi (file cambiato o setup installato). La regia lo riceve
// nello «stato» e resta bloccata finché non preme AGGIORNA ORA: quel tasto dice al server che il banner è stato
// visto, poi ricarica la pagina. Anche una regia aperta dopo l'aggiornamento lo mostra una volta: è l'unico modo
// per essere sicuri che stia guardando i file nuovi. Il segnale sparisce quando premi il tasto.
import { $, quando, fai } from './nucleo.js'

const el = $('#aggiornamento')
const file = $('#agg-file')
const quandoEl = $('#agg-quando')
let mostrato = false

function apri(agg) {
  if (mostrato) return
  mostrato = true
  file.textContent = agg.file ? String(agg.file) : 'file dell’app'
  const t = +agg.quando || 0
  quandoEl.textContent = t ? new Date(t).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''
  el.hidden = false
  document.body.classList.add('aggiornamento-aperto')
  $('#agg-fai').focus()
}

function visto() {
  return fai({ tipo: 'aggiornamentoVisto' }).catch(() => {})
}

quando('stato', (s) => {
  const agg = s?.aggiornamento
  if (agg) apri(agg)
})

$('#agg-fai').addEventListener('click', async () => {
  const b = $('#agg-fai')
  b.disabled = true
  b.textContent = 'AGGIORNO…'
  await visto()
  location.reload()
})

// il banner non si chiude: né con Esc né cliccando fuori. Si va avanti solo con AGGIORNA ORA.
document.addEventListener('keydown', (e) => {
  if (el.hidden || e.key !== 'Escape') return
  e.preventDefault()
  e.stopPropagation()
}, true)

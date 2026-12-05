// Diretta OS, la regia: il modulo che accende tutto.
// Le parti stanno ognuna nel suo file e si parlano con gli avvisi di nucleo.js:
//   monitor.js   il monitor, i gesti sui pezzi, annulla, le regolazioni che vanno e vengono dal server
//   lista.js     il foglio dei pezzi, a sinistra
//   scheda.js    il foglio del pezzo scelto, a destra
//   banco.js     la striscia in cima e lo schedario sotto il monitor (torno subito, scene, podcast, tv)
//   finestre.js  la vista esterna e le impostazioni
// Qui restano i clic dei tasti che dicono cosa fanno con un attributo, e il filo col server.
import { R, fai, faiJ, dici, scegli, volantiniDi } from './nucleo.js'
import { regolaArriva } from './monitor.js'
import './lista.js'
import './scheda.js'
import './cornici.js'
import './dedsec.js'
import './banco.js'
import './suoni.js'
import './ottimizza.js'
import './volantino.js' // i volantini: caricare (anche trascinando sulla regia), la galleria, la carta, nuovi e tolti
import './aggiornamento.js' // il banner obbligatorio quando il server ha già i file nuovi
import { fotoOra } from './finestre.js'

// ── i clic ──
document.addEventListener('click', (e) => {
  const camo = e.target.closest('[data-camo-mostra]')
  if (camo) {
    camo.disabled = true
    faiJ({ tipo: 'camoMostra' }).then((r) => {
      camo.textContent = r.ok ? 'fatto, riapri la scena in camo' : 'non riesco: aprilo a mano in camo'
      setTimeout(() => { camo.disabled = false }, 4000)
    })
    return
  }
  const t = e.target.closest('[data-pezzo], [data-tutti], [data-modo], [data-impara], [data-foto-ora], [data-letto], [data-rb], [data-meteo], [data-pod], [data-scegli], [data-vai], [data-cast], #tutti-tasti, #segue')
  if (!t) return
  const d = t.dataset
  if (d.cast) fai({ tipo: 'podcast', cosa: d.cast })
  else if (d.scegli) scegli(d.scegli)
  else if (d.vai) scegli(d.vai)
  // (la finestra «in attesa» si può accendere anche senza portatile: è il posto dove poi arriva la webcam.
  //  Per collegarlo c'è «collega un pc» nella sua scheda e nella riga «in rete»)
  else if (d.pezzo) fai({ tipo: 'pezzo', nome: d.pezzo })
  else if (d.tutti) fai({ tipo: 'tutti', su: d.tutti === '1' })
  else if (d.modo) fai({ tipo: 'lente', modo: d.modo })
  else if (d.impara) fai({ tipo: 'impara', lente: d.impara })
  else if (d.fotoOra) fotoOra()
  else if (d.letto) fai({ tipo: 'lettoSposta', min: +d.letto })
  else if (d.rb) fai({ tipo: 'redbull', d: +d.rb })
  else if (d.meteo !== undefined) fai({ tipo: 'meteoProva', cosa: d.meteo || null })
  else if (d.pod) fai({ tipo: 'puff', pod: +d.pod })
  else if (t.id === 'segue') fai({ tipo: 'segue', su: !R.stato?.segue })
  else if (t.id === 'tutti-tasti') fai({ tipo: 'tastiTutti', su: !R.stato?.tastiTutti })
})

// ── il filo col server ──
// Resta aperto solo con la scheda in vista: il browser tiene al massimo sei collegamenti per sito, e ogni regia ne usa
// due (lei e la pagina del monitor). Quando torni sulla scheda si ricollega e il server rimanda tutto.
let filo = null
function collega() {
  if (filo || document.hidden) return
  filo = new EventSource('/api/flusso')
  // (volantiniDi: i volantini in più hanno il loro nome e il posto di partenza prima che le parti leggano lo stato)
  filo.addEventListener('stato', (e) => { R.stato = JSON.parse(e.data); volantiniDi(R.stato); dici('stato', R.stato) })
  filo.addEventListener('conti', (e) => { R.conti = JSON.parse(e.data); dici('conti', R.conti) })
  filo.addEventListener('regola', (e) => regolaArriva(JSON.parse(e.data)))
  filo.addEventListener('picco', (e) => dici('picco', JSON.parse(e.data).mic))
  filo.onopen = () => { R.collegato = true; dici('filo', true) }
  filo.onerror = () => { R.collegato = false; dici('filo', false) }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) return collega(); filo?.close(); filo = null })
collega()

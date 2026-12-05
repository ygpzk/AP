// Diretta OS, la regia: il tasto «ottimizza il pc» (in fondo al foglio dei pezzi) e il cartellino dell'anteprima ferma.
// Il tasto chiede al server di fare posto alla diretta (ottimizza.mjs): Camo e Discord in testa, quello che pesa in
// sottofondo in efficienza, la RAM liberata, le copie di prova e i Chromium appesi chiusi. Quello che va in onda non
// cambia. «ripristina» rimette priorità e core com'erano.
// Il cartellino sta sul monitor dal vivo quando l'immagine di Camo non arriva o va a scatti, e dice perché.
import { $, R, quando } from './nucleo.js'
import { win, avviso } from './monitor.js'

const tasto = $('#ottimizza'), torna = $('#ottimizza-torna'), dice = $('#ottimizza-dice')
const TESTO = tasto.textContent

async function chiedi(ripristina) {
  try { return await (await fetch(`/api/ottimizza${ripristina ? '?ripristina' : ''}`, { method: 'POST' })).json() }
  catch { return { ok: false, dice: 'il server non risponde' } }
}
tasto.addEventListener('click', async () => {
  tasto.disabled = true; tasto.textContent = 'ottimizzo…'
  dice.hidden = false; dice.textContent = 'faccio posto alla diretta, qualche secondo'
  const r = await chiedi(false)
  tasto.disabled = false; tasto.textContent = TESTO
  dice.innerHTML = r.ok ? r.dice : `non ci riesco: ${r.dice ?? ''}`.replace(/</g, '&lt;')
  if (r.ok) { torna.hidden = !!r.prova; avviso(`<b>ottimizzato</b>: ${r.dice}`, 9000) }
})
torna.addEventListener('click', async () => {
  torna.disabled = true
  const r = await chiedi(true)
  torna.disabled = false
  dice.hidden = false; dice.textContent = r.dice ?? ''
  if (r.ok) torna.hidden = true
})
// (dopo un riavvio della regia: c'è ancora qualcosa da rimettere?)
fetch('/api/ottimizza').then((r) => r.json()).then((s) => { if (s.attivo) torna.hidden = false }).catch(() => {})

// ── il cartellino dell'anteprima: l'immagine di Camo è ferma, non arriva o va a scatti ──
const cartellino = $('#vivo-fermo')
let senza = 0, scatti = 0, detto = ''
function perche() {
  const c = R.stato?.camo
  if (c?.aperto === false) return 'camo studio è chiuso'
  if (c?.telefono?.collegato === false) return 'il telefono è staccato da camo'
  return 'camo non manda immagini: guarda il telefono, o se il pc lagga premi <b>ottimizza il pc</b>'
}
function guarda() {
  let v = null
  try { v = win()?.__vivo?.() ?? null } catch {}
  // (solo col monitor dal vivo, la webcam presa e la regia in vista)
  if (!v || R.stato?.camLibera || document.hidden) { senza = scatti = 0; return mostra('') }
  const ferma = v.alle ? Date.now() - v.alle : null
  senza = ferma === null ? senza + 1 : 0
  scatti = ferma !== null && ferma < 2500 && v.fps > 0 && v.fps < 12 ? scatti + 1 : 0
  // (dopo otto secondi senza immagini il monitor torna alla foto della stanza coi pezzi: pezzi.js)
  if (ferma !== null && ferma >= 8000) return mostra(`<b>l’immagine dal vivo non arriva da ${Math.round(ferma / 1000)} s</b>, sotto c’è la foto della stanza: ${perche()}`)
  if (ferma !== null && ferma >= 2500) return mostra(`<b>immagine ferma da ${Math.round(ferma / 1000)} s</b>: ${perche()}`)
  if (senza > 5) return mostra(`<b>l’immagine dal vivo non arriva</b>, sotto c’è la foto della stanza: ${perche()}`)
  if (scatti > 3) return mostra(`<b>l’anteprima va a scatti</b>, ${v.fps} al secondo: se lagga anche la diretta premi <b>ottimizza il pc</b>`)
  mostra('')
}
function mostra(html) {
  if (html === detto) return
  detto = html
  cartellino.hidden = !html
  cartellino.innerHTML = html
}
setInterval(guarda, 1000)
quando('stato', () => { if (detto) guarda() })

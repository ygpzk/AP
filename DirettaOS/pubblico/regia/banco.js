// Diretta OS, la regia: la striscia in cima e lo schedario sotto il monitor.
// La striscia: la chiocciola (fa quello che stai facendo tu), la voce a pennarello (da quanto sei via, la puntata, la
// lente), il conto alla rovescia del letto e le Red Bull di oggi.
// Lo schedario, una scheda alla volta: i «torno subito», le scene a schermo intero, Giugnoh's Cast e quello che fa
// vedere la tv. La spia sulla linguetta dice che lì c'è qualcosa acceso.
import { $, $$, R, VIA, LENTI, nome, pulito, due, fai, faiJ, quando, dici, sicuro } from './nucleo.js'
import { SCENE } from '/scene-nomi.js'
import '/cast.js' // i tempi del podcast, uguali per la diretta, la regia e la tv (window.Cast)

const Cast = window.Cast
const CORTI = { legna: 'legna nella stufa', pipi: 'pipì', bere: 'da bere', mangiare: 'da mangiare', lattina: 'una red bull', telefono: 'al telefono', spacco: 'spacco la legna', sistemo: 'sistemo la postazione', riavvio: 'riavvio il pc' }
const SCHERMI_TV = [['podcast', 'podcast'], ['logo', 'logo'], ['ora', 'ora'], ['nome', 'giugnoh'], ['parla', 'chi parla'], ['testo', 'testo'], ['meteo', 'meteo']]

// (i «torno subito» sono quelli di pezzi.js, nell'ordine suo: se ne arrivano di nuovi, compaiono da soli)
$('#via').innerHTML = VIA.map((p) => `<button class="tasto" data-pezzo="${p}" aria-pressed="false">${pulito(CORTI[p] ?? nome(p).toLowerCase())}</button>`).join('')
$('#scene-dock').innerHTML = SCENE.map((p) => `<button class="tasto" data-pezzo="${p}" aria-pressed="false">${pulito(nome(p).toLowerCase())}</button>`).join('')
$('#tv-schermi').innerHTML = SCHERMI_TV.map(([k, n]) => `<button class="casella" data-tv="${k}" aria-pressed="false">${n}</button>`).join('')

// ── le schede: resta quella dell'ultima volta ──
const SCHEDE = ['via', 'scene', 'podcast', 'tv', 'suoni']
function scheda(k) {
  if (!SCHEDE.includes(k)) k = 'via'
  for (const b of $$('[data-dock]')) b.setAttribute('aria-selected', b.dataset.dock === k)
  for (const d of $$('[data-dock-p]')) d.hidden = d.dataset.dockP !== k
  try { localStorage.setItem('regia-dock', k) } catch {}
}
$('.linguette').addEventListener('click', (e) => { const b = e.target.closest('[data-dock]'); if (b) scheda(b.dataset.dock) })
let prima = 'via'
try { prima = localStorage.getItem('regia-dock') || 'via' } catch {}
scheda(prima)
const spia = (k, tono) => { $(`[data-dock="${k}"] .spia`).dataset.tono = tono || '' }

// ── la tv: quale schermata fa vedere (sulla tv non si tocca niente) ──
const tvFai = (x) => fai({ tipo: 'podcast', ...x })
$('#tv-schermi').addEventListener('click', (e) => { const b = e.target.closest('[data-tv]'); if (b) tvFai({ schermo: b.dataset.tv }) })
// il testo: mentre scrivi va sulla tv, un attimo dopo che hai smesso
let tvTestoFra = null
$('#tv-testo').addEventListener('input', (e) => { clearTimeout(tvTestoFra); tvTestoFra = setTimeout(() => tvFai({ schermo: 'testo', testo: e.target.value }), 350) })
$('#tv-testo').addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(tvTestoFra); tvFai({ schermo: 'testo', testo: e.target.value }) } })
// chi parla: un clic su un nome; uno nuovo si scrive e Invio (resta nella lista)
$('#tv-nomi').addEventListener('click', (e) => { const b = e.target.closest('[data-nome]'); if (b) tvFai({ schermo: 'parla', parla: b.dataset.nome }) })
$('#tv-nuovo').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) { tvFai({ schermo: 'parla', parla: e.target.value.trim() }); e.target.value = '' } })
$('#tv-togli').addEventListener('click', () => { const S = R.stato?.podcast?.schermo; if (S) tvFai({ nomi: S.nomi.filter((n) => n !== S.parla) }) })
function tvMostra() {
  const S = R.stato?.podcast?.schermo
  if (!S) return
  for (const b of $$('#tv-schermi [data-tv]')) b.setAttribute('aria-pressed', b.dataset.tv === S.s)
  $('#tv-piu-testo').hidden = S.s !== 'testo'
  $('#tv-piu-parla').hidden = S.s !== 'parla'
  if (document.activeElement !== $('#tv-testo')) $('#tv-testo').value = S.testo ?? ''
  const nomi = S.nomi.map((n) => `<button class="casella" data-nome="${pulito(n)}" aria-pressed="${n === S.parla}">${pulito(n)}</button>`).join('')
  if ($('#tv-nomi').dataset.c !== nomi) { $('#tv-nomi').innerHTML = nomi; $('#tv-nomi').dataset.c = nomi }
  $('#tv-togli').hidden = !S.parla
}

// ── Giugnoh's Cast: la puntata e gli argomenti ──
$('#cast-lista').addEventListener('input', () => { $('#cast-salva').disabled = false })
$('#cast-salva').addEventListener('click', async () => {
  const l = $('#cast-lista').value.split('\n').map((x) => x.trim()).filter(Boolean)
  const r = await faiJ({ tipo: 'podcast', argomenti: l })
  if (r.ok) { $('#cast-salva').disabled = true; $('#cast-lista').dataset.c = '' }
})
sicuro($('#cast-primi'), () => { $('#cast-lista').dataset.c = ''; fai({ tipo: 'podcast', argomenti: 'primi' }).then(() => { $('#cast-salva').disabled = true }) })
$('#cast-n').addEventListener('change', (e) => e.target.value !== '' && fai({ tipo: 'podcast', puntata: +e.target.value }))
$('#cast-tv').addEventListener('click', () => dici('impostazioni', 'tv'))
function castMostra() {
  const p = R.stato?.podcast
  if (!p) return
  const fase = Cast.fase(p), ora = Date.now(), a = p.argomento
  $('#cast-inizia').hidden = fase === 'onda'
  $('#cast-inizia').textContent = fase === 'finita' ? 'nuova puntata' : 'inizia puntata'
  $('#cast-fine').hidden = fase === 'finita'
  $('#cast-fine').disabled = fase !== 'onda'
  $('#cast-chiudi').hidden = fase !== 'finita'
  const dice = fase === 'onda' ? `<b>in onda</b> la puntata ${p.puntata} da ${Cast.tempo((ora - p.inizio) / 1000)}${a ? `, argomento ${a.n}: ${pulito(a.testo)}` : ', ancora nessun argomento'}`
    : fase === 'finita' ? `la puntata ${p.puntata} è finita: ${Cast.tempo((p.fine - p.inizio) / 1000)}, ${p.scaletta.length} argomenti. i saluti sono in onda`
      : `spento, la prossima è la ${p.puntata + 1}`
  if ($('#cast-dice').innerHTML !== dice) { $('#cast-dice').innerHTML = dice; $('#cast-ora').innerHTML = dice }
  const tv = R.stato.tv ?? {}
  $('#cast-tv').dataset.tono = tv.guarda > 0 ? 'ok' : ''
  $('#cast-tv').textContent = tv.guarda > 0 ? 'tv collegata' : 'tv staccata'
  // nel foglio dell'argomento e in quello della fine
  if (document.activeElement !== $('#cast-n')) $('#cast-n').value = p.puntata
  const chiave = JSON.stringify(p.argomenti)
  if ($('#cast-lista').dataset.c !== chiave && $('#cast-salva').disabled) { $('#cast-lista').value = p.argomenti.join('\n'); $('#cast-lista').dataset.c = chiave }
  const fatti = new Set(p.scaletta.map((x) => x.testo))
  $('#cast-quanti').textContent = `(${p.argomenti.length}, ${p.argomenti.filter((x) => !fatti.has(x)).length} ancora da fare)`
  $('#fine-dice').textContent = fase === 'finita' ? `puntata ${p.puntata}: ${Cast.tempo((p.fine - p.inizio) / 1000)} in onda, ${p.scaletta.length} argomenti`
    : fase === 'onda' ? 'accesa chiude la puntata: le strisce passano davanti a tutto, poi i saluti e i titoli di coda, anche sulla tv'
      : 'nessuna puntata in onda'
  spia('podcast', fase === 'onda' ? 'rosso' : '')
  spia('tv', tv.guarda > 0 ? 'verde' : '')
}

// ── il conto alla rovescia del letto, nella striscia e nel suo foglio ──
function lettoConta() {
  const st = R.stato
  if (!st) return
  const [h, m] = st.letto.split(':').map(Number), ora = new Date(), meta = new Date(ora)
  meta.setHours(h, m, 0, 0)
  let s = (meta - ora) / 1000
  if (s < -6 * 3600) s += 86400
  if (s > 18 * 3600) s -= 86400
  const tardi = s <= 0, a = Math.floor(Math.abs(s)), t = `${Math.floor(a / 3600)}:${due(Math.floor(a / 60) % 60)}:${due(a % 60)}`
  $('#letto-dice').textContent = tardi ? 'in ritardo di' : 'mancano'
  $('#letto-conta').textContent = t
  $('#letto-conta').classList.toggle('tardi', tardi)
  $('#v-letto').textContent = tardi ? `−${t}` : t
  $('#v-letto').classList.toggle('tardi', tardi)
}
setInterval(lettoConta, 500)

// ── la voce e la chiocciola: dicono cosa sta succedendo, coi dati veri ──
function voce() {
  const s = R.stato
  if (!R.collegato || !s) return 'il server non risponde'
  const via = VIA.find((p) => s.attivi[p])
  if (via && s.via) return `sei via da ${Cast.tempo((Date.now() - s.via.da) / 1000)}, ${CORTI[via] ?? nome(via).toLowerCase()}`
  const sc = SCENE.find((p) => s.attivi[p])
  const puntata = s.podcast && Cast.fase(s.podcast) === 'onda' ? `puntata ${s.podcast.puntata} da ${Cast.tempo((Date.now() - s.podcast.inizio) / 1000)}` : ''
  if (sc || puntata) return [sc && `in onda ${nome(sc).toLowerCase()}`, puntata].filter(Boolean).join(', ')
  // (Camo deve dare 1920 × 1080 a 60: si dice solo quando è sceso)
  const camo = s.sensori?.camo
  return [`lente ${LENTI[s.lente] ?? ''}`, camo && camo !== '1920×1080 60 fps' && `camo a ${camo}`].filter(Boolean).join(', ')
}
// la stessa chiocciola del sito, nelle sue nove scene: quella di adesso la decide lo stato
function scena() {
  const s = R.stato
  if (!R.collegato || !s) return 'dorme'
  if (s.camLibera) return 'guscio'
  const via = VIA.find((p) => s.attivi[p])
  if (via) return ['bere', 'mangiare', 'lattina'].includes(via) ? 'mangia' : via === 'telefono' ? 'parla' : 'auto'
  if (s.podcast && Cast.fase(s.podcast) === 'onda') return 'parla'
  if (s.sensori?.pad) return 'gioca'
  return Object.values(s.attivi).some(Boolean) ? 'lavora' : 'striscia'
}
const grande = $('#lumaca-grande')
grande.addEventListener('error', () => { grande.hidden = true })
function ogniSecondo() {
  const v = voce()
  if ($('#voce').textContent !== v) $('#voce').textContent = v
  const sc = scena()
  if ($('#mascotte').dataset.scena !== sc) $('#mascotte').dataset.scena = sc
  const foto = `/art/chiocciola/${sc}.webp`
  if (grande.getAttribute('src') !== foto) { grande.hidden = false; grande.src = foto }
  castMostra()
}
setInterval(ogniSecondo, 1000)

quando('stato', (s) => {
  for (const b of $$('#via button, #scene-dock button')) b.setAttribute('aria-pressed', !!s.attivi[b.dataset.pezzo])
  for (const b of $$('[data-modo]')) b.setAttribute('aria-pressed', b.dataset.modo === s.lenteModo)
  $('#rb-n').textContent = $('#v-rb').textContent = s.redbull?.n ?? 0
  spia('via', VIA.some((p) => s.attivi[p]) ? 'rosso' : '')
  spia('scene', SCENE.some((p) => s.attivi[p]) ? 'rosso' : '')
  lettoConta(); tvMostra(); ogniSecondo()
})
quando('filo', ogniSecondo)

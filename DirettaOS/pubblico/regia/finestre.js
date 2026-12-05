// Diretta OS, la regia: le due finestre, fogli attaccati sopra a tutto.
// La vista esterna: la webcam di un altro pc in wifi. Il portatile si collega da solo appena apre il link, poi è un
// pezzo come gli altri. Le impostazioni: la lente, la foto della stanza, i muri, i link per Camo, la tv del podcast.
import { $, $$, R, L, PEZZI, LENTI, nome, pulito, fa, fai, quando, sicuro } from './nucleo.js'
import { win, aiutoResta, avviso } from './monitor.js'
import { camoRighe, camoAvviso } from './camo.js'

// ══ la vista esterna ══
const dx = $('#dx')
// due strati: la foto nuova si carica dietro e si mostra solo quando è pronta, così la finestra non lampeggia
const anta = [$('#dx-anta-img'), $('#dx-anta-img2')]
let antaSu = 0
function antaFoto() {
  if (!R.stato?.esterna?.ultimo || !dx.open) return
  const i = antaSu ^ 1, img = anta[i], url = `/api/esterna/anteprima.jpg?t=${Date.now()}`
  img.dataset.url = url
  img.onload = () => {
    if (img.dataset.url !== url) return
    img.classList.add('su'); img.removeAttribute('aria-hidden')
    anta[i ^ 1].classList.remove('su'); anta[i ^ 1].setAttribute('aria-hidden', 'true')
    antaSu = i
    $('#dx-anta-vuoto').hidden = true
  }
  img.onerror = () => { if (!anta.some((x) => x.classList.contains('su'))) $('#dx-anta-vuoto').hidden = false }
  img.src = url
}
function antaPulisci() {
  for (const img of anta) { img.removeAttribute('src'); img.removeAttribute('data-url'); img.classList.remove('su') }
  antaSu = 0
  $('#dx-anta-vuoto').hidden = false
}
export function apriVista() {
  if (!dx.open) dx.showModal()
  vistaMostra()
}
$('#apri-vista').addEventListener('click', apriVista)
$('#dx-apri').addEventListener('click', apriVista)
$('#dx-gestisci').addEventListener('click', apriVista)
$('#dx-chiudi').addEventListener('click', () => dx.close())
dx.addEventListener('click', (e) => { if (e.target === dx) dx.close() })
dx.addEventListener('close', antaPulisci)
$('#dx-stacca').addEventListener('click', () => fai({ tipo: 'esterna', cosa: 'stacca' }))
sicuro($('#dx-cambia'), () => fai({ tipo: 'esterna', cosa: 'stacca' })) // (staccato questo, l'indirizzo si apre sul pc nuovo)
$('#dx-onda').addEventListener('click', () => R.stato && fai({ tipo: 'pezzo', nome: 'esterna' }))
$('#dx-specchia').addEventListener('click', () => R.stato && fai({ tipo: 'esterna', specchia: !R.stato.esterna?.specchia }))
$('#dx-adatta').addEventListener('click', () => R.stato && fai({ tipo: 'esterna', adatta: !R.stato.esterna?.adatta }))
let nomeFra = null
$('#dx-nome').addEventListener('input', (e) => { clearTimeout(nomeFra); nomeFra = setTimeout(() => fai({ tipo: 'esterna', nome: e.target.value }), 450) })
$('#dx-nome').addEventListener('change', (e) => { clearTimeout(nomeFra); fai({ tipo: 'esterna', nome: e.target.value }) })
$('#dx-nome').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur() } })
const minuti = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
function vistaMostra() {
  const s = R.stato
  if (!s) return
  const v = s.esterna ?? {}, collegata = !!v.collegata, persa = v.segnale === 'persa', inOnda = !!s.attivi.esterna
  const vista = v.https === false ? 'rotto' : collegata ? 'collegata' : 'attesa'
  for (const x of $$('[data-dx-vista]')) x.hidden = x.dataset.dxVista !== vista
  const chip = $('#dx-chip')
  chip.dataset.tono = vista === 'rotto' ? 'no' : vista === 'attesa' || persa ? 'attesa' : inOnda ? 'acceso' : 'ok'
  const dice = vista === 'rotto' ? 'non si apre' : vista === 'attesa' ? 'in attesa' : persa ? 'segnale perso' : inOnda ? 'in onda' : 'collegata'
  if (chip.textContent !== dice) chip.textContent = dice
  $('#dx-sottotitolo').textContent = vista === 'collegata' ? `${v.nome ?? 'portatile'}, ${v.ip ?? 'rete di casa'}` : vista === 'rotto' ? 'la pagina del portatile non si apre' : 'la webcam di un altro pc, in wifi'
  // nel foglio del pezzo
  $('#dx-apri').hidden = collegata
  $('#dx-gestisci').hidden = !collegata
  $('#dx-dice-scheda').innerHTML = !collegata ? 'la webcam di un portatile sulla stessa wifi, dentro una finestra. apri l’indirizzo sul portatile e si collega da solo'
    : persa ? `<b>segnale perso</b> da ${pulito(v.nome || 'portatile')}. la finestra tiene l’ultimo fotogramma e aspetta che torni`
      : `collegato <b>${pulito(v.nome || 'portatile')}</b>, ${inOnda ? 'in onda' : 'pronto ma spento'}`

  if (vista === 'attesa' || vista === 'rotto') {
    $('#dx-principale').textContent = v.principale ?? '—'
    $('#dx-copia-principale').dataset.copia = v.principale ?? ''
    $('#dx-copia-principale').disabled = !v.principale
    // (l'indirizzo principale è l'IP: più veloce, niente nome da risolvere. Il nome del pc resta come ripiego)
    const alt = v.nomeUrl ? { url: v.nomeUrl } : (v.indirizzi ?? [])[1] ?? null
    $('#dx-altri').hidden = !alt
    if (alt) {
      const html = `se l'IP non si apre, il nome del pc: <code>${pulito(alt.url)}</code> <button class="tasto" data-copia="${pulito(alt.url)}">copia</button>`
      if ($('#dx-altri').dataset.c !== html) { $('#dx-altri').innerHTML = html; $('#dx-altri').dataset.c = html }
    }
    $('#dx-rete-nome').textContent = v.rete || 'nessuna rete'
    const quanti = (v.indirizzi ?? []).length
    $('#dx-rete-dice').textContent = quanti ? `${quanti} ${quanti === 1 ? 'indirizzo' : 'indirizzi'}, porta ${v.porta}` : 'collega il pc a una rete wifi'
    $('#dx-rotto-dice').textContent = v.motivo === 'spenta' ? 'la vista esterna è spenta all’avvio (--senza-vista)'
      : v.motivo === 'rete' || !(v.indirizzi ?? []).length ? 'il pc non è collegato a una rete: senza wifi il portatile non può raggiungerlo'
        : v.motivo === 'cert' ? 'non sono riuscito a fare il certificato https, che serve per la webcam'
          : `la porta ${v.porta} non è aperta: forse la usa un altro programma`
  }
  if (vista === 'collegata') {
    const cornice = $('#dx-anta')
    cornice.classList.toggle('persa', persa)
    cornice.classList.toggle('specchia', !!v.specchia)
    cornice.classList.toggle('adatta', !!v.adatta)
    if (document.activeElement !== $('#dx-nome')) $('#dx-nome').value = v.nome ?? 'portatile'
    $('#dx-ip').textContent = v.ip ?? '—'
    $('#dx-formato').textContent = v.w && v.h ? `${v.w} × ${v.h}, ${v.fps ?? 0} al secondo` : '—'
    const eta = v.ultimo ? Date.now() - v.ultimo : null
    $('#dx-ultimo').textContent = eta == null ? '—' : eta < 2500 ? 'adesso' : `${Math.round(eta / 1000)} s fa`
    $('#dx-da').textContent = v.da ? `da ${minuti(Math.max(0, Date.now() - v.da))}` : '—'
    $('#dx-onda').setAttribute('aria-checked', inOnda)
    $('#dx-specchia').setAttribute('aria-checked', !!v.specchia)
    $('#dx-adatta').setAttribute('aria-checked', !!v.adatta)
    $('#dx-dice').textContent = persa ? 'il collegamento non si chiude da solo: quando il portatile torna, la vista torna con lui'
      : !v.ultimo ? 'il portatile è collegato ma la webcam non manda ancora niente: guarda il permesso della fotocamera sul portatile'
        : inOnda ? 'la finestra è in onda: sta dentro /o/tutto, e da sola in /o/esterna'
          : 'la finestra è pronta ma spenta'
    // la luce che la finestra ha trovato nella webcam (la studia esterna.js, come bandiera.js fa col muro)
    let SL = null
    try { SL = win()?.__esternaLuce?.() } catch {}
    $('#dx-luce-dice').textContent = !v.ultimo || persa || !SL ? '' : `la luce della scena: ${SL.tinta}, arriva ${SL.verso}, ${SL.esposizione}`
    const banner = $('#dx-banner')
    banner.hidden = !(persa || !v.ultimo)
    banner.textContent = persa ? 'segnale perso. la finestra tiene l’ultimo fotogramma: il portatile può dormire o cambiare rete, quando riprende torna da sola'
      : !v.ultimo ? 'la webcam parte da sola appena il browser del portatile dà il permesso' : ''
    if (v.ultimo && !anta.some((x) => x.classList.contains('su')) && dx.open) antaFoto()
    if (!v.ultimo) antaPulisci()
  }
}
setInterval(() => { if (!document.hidden && R.stato && dx.open) vistaMostra() }, 1000)
setInterval(() => { const v = R.stato?.esterna; if (dx.open && !document.hidden && v?.collegata && v.ultimo) antaFoto() }, 1300)

// ══ le impostazioni ══
const imp = $('#imp')
function pagina(k) {
  for (const b of $$('[data-imp]')) b.setAttribute('aria-pressed', b.dataset.imp === k)
  for (const x of $$('[data-imp-p]')) x.hidden = x.dataset.impP !== k
  $('#imp-corpo').scrollTop = 0
}
export function impostazioni(pag) {
  fotoDice()
  if (pag) pagina(pag)
  if (!imp.open) imp.showModal()
}
$('#apri-imp').addEventListener('click', () => impostazioni())
$('#chiudi-imp').addEventListener('click', () => imp.close())
imp.addEventListener('click', (e) => { if (e.target === imp) imp.close() })
$('#imp-schede').addEventListener('click', (e) => { const b = e.target.closest('[data-imp]'); if (b) pagina(b.dataset.imp) })
quando('impostazioni', impostazioni)
$('#imp-ver').textContent = location.host

// ── i link per Camo: uno con tutti i pezzi, e uno per pezzo ──
const qui = location.origin
$('#link').innerHTML = [['tutto', 'tutti i pezzi insieme'], ...PEZZI.map((p) => [p, nome(p).toLowerCase()])].map(([p, n]) => `<div class="link-r"><span>${pulito(n)}</span><code>${qui}/o/${p}</code><button class="tasto" data-copia="${qui}/o/${p}">copia</button></div>`).join('')
$('#gif').textContent = `${qui}/giugnoh.gif, ${qui}/cornice.gif`

// ── la foto della stanza della lente in onda: di quando è, e «scatta adesso» ──
let scattando = false
function fotoDice() {
  const s = R.stato
  if (!s || scattando) return
  const t = s.foto?.[L()]
  $('#foto-dice').innerHTML = `la foto della ${LENTI[L()]} è di <b>${t ? fa(t) : 'mai'}</b>${s.fotoCambiata?.[L()] ? ', l’inquadratura è cambiata: scattala di nuovo' : ''}`
}
setInterval(fotoDice, 30000)
const scatta = () => fetch('/api/foto', { method: 'POST' }).then((r) => r.json()).catch(() => null)
$('#foto-scatta').addEventListener('click', async () => {
  const b = $('#foto-scatta')
  b.disabled = true; scattando = true
  $('#foto-dice').textContent = 'scatto'
  const r = await scatta()
  b.disabled = false; scattando = false
  if (r?.ok) fotoDice(); else $('#foto-dice').innerHTML = `non è riuscita: <b>${pulito(r?.dice ?? 'il server non risponde')}</b>`
})
// lo stesso scatto dalla riga sotto il monitor, senza aprire le impostazioni
export async function fotoOra() {
  avviso('scatto la foto della stanza, per un attimo i pezzi spariscono', 15000)
  const r = await scatta()
  avviso(r?.ok ? 'foto fatta: muri, luce e copertura usano quella nuova' :`la foto non è riuscita: <b>${pulito(r?.dice ?? 'il server non risponde')}</b>`)
}

// ── la tv del podcast: gli indirizzi da aprire sulla tv, trovarla, aprirle il canale ──
$('#tv-specchio').addEventListener('click', () => R.stato && fai({ tipo: 'podcast', specchio: !R.stato.podcast?.specchio }))
$('#tv-cerca').addEventListener('click', () => fai({ tipo: 'tvCerca' }))
$('#tv-apri').addEventListener('click', () => fai({ tipo: 'tvApri', canale: 'tv' }))
function tvMostra(s) {
  const tv = s.tv ?? {}
  const righe = (tv.indirizzi ?? []).map(({ rete, url }) => `<div class="link-r"><span>${pulito(rete)}</span><code>${pulito(url)}</code><button class="tasto" data-copia="${pulito(url)}">copia</button></div>`).join('') || '<p class="nota">il pc non è collegato a una rete</p>'
  if ($('#tv-link').dataset.c !== righe) { $('#tv-link').innerHTML = righe; $('#tv-link').dataset.c = righe }
  $('#tv-dice').innerHTML = !tv.acceso ? `<b>la porta ${tv.porta ?? ''} per la tv non è aperta</b>: la pagina c’è solo su questo pc. il motivo è in diretta.log`
    : tv.guarda > 0 ? `<b>la tv è collegata</b> (${tv.guarda})` : 'nessuna tv collegata adesso'
  $('#tv-trova-dice').innerHTML = tv.cercando ? 'cerco la tv sulla rete'
    : tv.errore ? `<b>${pulito(tv.errore)}</b>`
      : tv.nome ? `tv trovata: <b>${pulito(tv.nome)}</b>${tv.ip ? `, ${pulito(tv.ip)}` : ''}${tv.aperta ? ', canale aperto' : ''}`
        : '«trova la tv» la cerca sulla wifi, poi le apre il canale nel browser'
  $('#tv-cerca').disabled = !!tv.cercando
  $('#tv-apri').disabled = !!tv.cercando
  $('#tv-specchio').setAttribute('aria-checked', !!s.podcast?.specchio)
}

// ── quello che arriva ──
quando('stato', (s) => {
  const vecchia = !!s.fotoCambiata?.[s.lente]
  $('#lente-dice').textContent = `adesso la ${LENTI[s.lente] ?? 'non si sa'}`
  // la lente la dice Camo, dai suoi file (camo.js): niente più immagine da confrontare con le foto
  $('#lente-sensori').innerHTML = camoRighe(s)
  // la riga sotto il monitor: se in Camo i pezzi non possono andare in onda lo dice; se no, se la foto della stanza
  // della lente in uso è vecchia (muri, luce e copertura lavorano su quella) offre di rifarla
  aiutoResta(camoAvviso(s) ?? (vecchia ? `<b>la foto della ${LENTI[s.lente] ?? 'lente'} è vecchia</b>: muri, luce e copertura usano quella <button class="tasto" data-foto-ora="1">scatta adesso</button>` : null))
  fotoDice()
  tvMostra(s)
  vistaMostra()
})

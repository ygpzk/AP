// Diretta OS, la regia: il foglio del pezzo scelto, a destra.
// Quattro foglietti: il posto (muro, x e y, grandezza, giro, specchio), le regolazioni (regola.js: la leva accende il
// parametro, il cursore lo regola), i comandi che sono solo suoi (stanno parcheggiati in #parcheggio e vengono qui
// quando lo scegli) e il suo link per Camo. Senza un pezzo scelto resta quello che vale per tutti.
import { $, $$, R, L, POSTI, VOLANTINO, nome, pulito, virgola, fa, LENTI, fai, quando, scegli } from './nucleo.js'
import { win, forma, forme, muriOra, pianoDi, appendi, ricorda, fotoDi, mandaMuro, mandaAria, regDi, regolaProva, regolaManda, regolaSubito, giro180, zonaModo, barraMuovi, barraLascia, barraInMano, aBarra, mettiXY, grandezzeGiuste, tuttiAPosto, GIUSTA } from './monitor.js'
import { ICONS } from '/assets/icons.js'
import { dentro, distanza, porta, MAI_SUL_MURO } from '/muri.js'
import { BANDIERE, GRUPPI, miniUrl } from '/bandiere.js'
import { CAVI_DEFAULTS } from '/cavi.js'
import { REGOLE, FILTRI, EFFETTI, acceso as regAcceso, vale as regVale } from '/regola.js'

// ── quello che si costruisce una volta ──
$('#reg-righe').innerHTML = REGOLE.map((g) => `<div class="reg" data-reg="${g.k}"><label for="reg-${g.k}">${g.nome.toLowerCase()}</label><input type="range" id="reg-${g.k}" min="${g.min}" max="${g.max}" step="${g.passo}" value="${g.zero}" title="doppio clic: come prima"><b></b><button class="leva" role="switch" aria-checked="false" aria-label="${g.nome}"><i></i></button></div>`).join('')
$('#reg-filtro').innerHTML = FILTRI.map(([k, n]) => `<option value="${k}">${n.toLowerCase()}</option>`).join('')
$('#reg-effetto').innerHTML = EFFETTI.map(([k, n]) => `<option value="${k}">${n.toLowerCase()}</option>`).join('')
$('#meteo-prova').innerHTML = [['', 'vero'], ['sole', 'sole'], ['luna', 'notte'], ['nuvole', 'nuvole'], ['pioggia', 'pioggia'], ['temporale', 'temporale'], ['neve', 'neve'], ['nebbia', 'nebbia'], ['vento', 'vento']].map(([k, n]) => `<button class="casella" data-meteo="${k}">${n}</button>`).join('')
$('#pf-pod').innerHTML = [1, 2, 3, 4].map((n) => `<button class="casella" data-pod="${n}">${n}</button>`).join('')
// tutte le bandiere del mondo, per continente; «cerca una bandiera» lascia quelle col nome che scrivi
const GRUPPO_DI = new Map(BANDIERE.map((b) => [b.id, b.gruppo]))
$('#bandiere').innerHTML = GRUPPI.map(([g, titolo]) => `<h4 data-gruppo="${g}">${titolo}</h4>${BANDIERE.filter((b) => b.gruppo === g).map((b) => `<button data-bandiera="${b.id}" data-nome="${pulito(b.nome.toLowerCase())}" aria-pressed="false" title="${pulito(b.nome)}"><img src="${miniUrl(b)}" alt="" loading="lazy" decoding="async"><span>${pulito(b.nome)}</span></button>`).join('')}`).join('')
$('#bandiere-cerca').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase(), visti = new Set()
  for (const b of $$('#bandiere [data-bandiera]')) {
    b.hidden = !!q && !b.dataset.nome.includes(q) && b.dataset.bandiera !== q
    if (!b.hidden) visti.add(GRUPPO_DI.get(b.dataset.bandiera))
  }
  for (const h of $$('#bandiere h4')) h.hidden = !visti.has(h.dataset.gruppo)
})
$('#bandiere-cerca').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.target.value = ''; e.target.dispatchEvent(new Event('input')) }
  if (e.key === 'Enter') $('#bandiere [data-bandiera]:not([hidden])')?.click() // (Invio: la prima che resta)
})
const SPIE = [['mic', 'microfono'], ['cuffie', 'cuffie'], ['iphone', 'webcam dell’iphone']]
$('#spie').innerHTML = SPIE.map(([k, n]) => `<div data-spia="${k}"><i class="spia"></i><span>${n}</span><small></small>${k === 'mic' ? '<div class="mic-barra"><b id="mic-barra"></b></div>' : ''}</div>`).join('')

// i foglietti restano aperti o chiusi come li hai lasciati
for (const d of $$('details[data-sez]')) {
  const k = `regia-sez-${d.dataset.sez}`
  try { const v = localStorage.getItem(k); if (v != null) d.open = v === '1' } catch {}
  d.addEventListener('toggle', () => { try { localStorage.setItem(k, d.open ? '1' : '0') } catch {} })
}

// ── il pezzo scelto: i suoi comandi vengono qui, quelli di prima tornano al parcheggio ──
let suoQui = null
quando('scelto', (p) => {
  if (suoQui) { $('#parcheggio').append(suoQui); suoQui = null }
  $('#scheda-vuota').hidden = !!p
  $('#scheda').hidden = !p
  if (p) {
    $('#sc-nome').textContent = nome(p)
    $('#sc-url').textContent = `${location.origin}/o/${p}`
    $('#sc-url-copia').dataset.copia = `${location.origin}/o/${p}`
    const suo = $(`#parcheggio [data-suo="${VOLANTINO.test(p) ? 'volantino' : p}"]`) // (tutti i volantini hanno lo stesso foglio)
    if (suo) { $('#sc-suo').append(suo); suoQui = suo }
    $('#sc-par').hidden = !suo
    // (dopo che i comandi sono stati spostati: se si azzera prima, il browser riancora lo scorrimento e la scheda
    //  resta giù, col solo blocco «comandi» in vista)
    requestAnimationFrame(() => { $('#scorri').scrollTop = 0 })
  }
  forme()
  aggiorna()
  if (p === 'bandiera') bandieraMostra()
  if (p === 'cavi') caviMostra(R.stato?.cavi)
})
$('#sc-indietro').addEventListener('click', () => scegli(null))
$('#sc-acceso').addEventListener('click', () => R.scelto && fai({ tipo: 'pezzo', nome: R.scelto }))
// la navetta del foglio: apre la sezione e la porta in cima, senza cercarla scorrendo
const SEZIONI = { posto: '#sc-pos', reg: '#sc-reg', suo: '#sc-par', link: '#scheda details[data-sez="link"]' }
$('#sc-nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sez-vai]')
  if (!b) return
  const d = $(SEZIONI[b.dataset.sezVai])
  if (!d || d.hidden) return
  d.open = true
  d.scrollIntoView({ block: 'start', behavior: 'smooth' })
})
function navAggiorna() {
  for (const b of $$('#sc-nav [data-sez-vai]')) {
    const d = $(SEZIONI[b.dataset.sezVai])
    b.hidden = !d || d.hidden
  }
}
$('#grandezze').addEventListener('click', () => grandezzeGiuste())
$('#tutti-posto').addEventListener('click', tuttiAPosto)

// ── il posto: dove sta, quant'è grande, com'è girato ──
function aggiorna() {
  const p = R.scelto, s = R.stato
  if (!p || !s) return
  const su = !!s.attivi[p], f = forma(p)
  $('#sc-acceso').setAttribute('aria-checked', su)
  $('#sc-stato').textContent = su ? 'in onda' : 'spento'
  $('#sc-torna').hidden = !s.viaPrima?.includes(p)
  regolaMostra()
  $('#sc-pos').hidden = p === 'cornice' || p === 'dedsec'
  navAggiorna()
  if (p === 'cornice' || p === 'dedsec') return
  const M = muriOra(), q = M.pezzi?.[p], m = q && M.pareti.find((x) => x.id === q.muro)
  const lato = (a, b) => Math.round(Math.hypot(f.angoli[b][0] - f.angoli[a][0], f.angoli[b][1] - f.angoli[a][1]))
  const misura = f ? `${lato(0, 1)} × ${lato(0, 3)} px sullo schermo` : su ? '' : 'acceso si misura'
  const dove = m ? [`appeso a <b>${pulito(m.nome || 'un muro')}</b>`, f && `${Math.round(f.w * q.s / 10)} × ${Math.round(f.h * q.s / 10)} cm`, f && `a ${virgola(distanza(pianoDi(M, m) ?? { X: () => [0, 0, 0] }, q))} m`]
    : [f?.segue ? `<b>segue ${p === 'puff' ? 'la puff' : 'la testa'}</b>` : '<b>in aria</b>']
  $('#sc-dove').innerHTML = [...dove, misura].filter(Boolean).join(', ')
  // il muro
  const sel = $('#sc-muro'), voci = `<option value="">in aria</option>${(M.pareti ?? []).map((x) => `<option value="${x.id}">${pulito(x.nome || 'muro')}</option>`).join('')}`
  if (sel.dataset.voci !== voci) { sel.innerHTML = voci; sel.dataset.voci = voci }
  if (document.activeElement !== sel) sel.value = m ? m.id : ''
  $('#sc-muro-r').hidden = MAI_SUL_MURO.includes(p) || !(M.pareti ?? []).length
  // può restare davanti anche se qualcosa gli passa davanti: una casella per pezzo (il muro ha la sua, nella pagina dei muri)
  const puoCorpo = !!m && !MAI_SUL_MURO.includes(p) && m.corpo !== false
  $('#sc-corpo-r').hidden = !puoCorpo
  if (puoCorpo && document.activeElement !== $('#sc-corpo')) $('#sc-corpo').checked = q.corpo !== false
  // la grandezza
  if (barraInMano() !== p) {
    if (m) $('#sc-gr').value = aBarra(q.s, 0.05, 50)
    else $('#sc-gr').value = aBarra(s.posti?.[L()]?.[p]?.[2] ?? f?.aria?.[2] ?? (POSTI[L()]?.[p]?.[2] ?? 1), 0.2, 3)
  }
  $('#sc-gr-n').textContent = f ? `${Math.round(f.scala * 100)}%` : ''
  // il giro: su un muro è quello sul muro (q.r), in aria è la regolazione «r», attorno al centro
  const giro = m ? q.r || 0 : regDi(p)?.r || 0
  if (!barraInMano()) { $('#sc-gira').value = giro; $('#sc-gira-n').textContent = `${virgola(giro, 1)}°` }
  // x e y: solo per un pezzo in aria e fermo (sul muro conta il punto sul muro; chi segue lo porta l'occhio)
  const xy = !m && !f?.segue && (s.posti?.[L()]?.[p] ?? f?.aria ?? POSTI[L()]?.[p])
  $('#sc-xy-r').hidden = !xy
  if (xy) {
    if (document.activeElement !== $('#sc-x')) $('#sc-x').value = Math.round(xy[0])
    if (document.activeElement !== $('#sc-y')) $('#sc-y').value = Math.round(xy[1])
  }
  $('#sc-giusta').hidden = !GIUSTA[p]
}
quando('mosso', aggiorna)

$('#sc-gr').addEventListener('input', (e) => barraMuovi('gr', +e.target.value))
$('#sc-gr').addEventListener('change', barraLascia)
$('#sc-gira').addEventListener('input', (e) => { $('#sc-gira-n').textContent = `${virgola(+e.target.value, 1)}°`; barraMuovi('gira', +e.target.value) })
$('#sc-gira').addEventListener('change', barraLascia)
$('#sc-gira').addEventListener('dblclick', (e) => { e.target.value = 0; $('#sc-gira-n').textContent = '0,0°'; barraMuovi('gira', 0); barraLascia() })
// appeso a un muro, o in aria: resta dove sta adesso sullo schermo, grande uguale
$('#sc-muro').addEventListener('change', async () => {
  const p = R.scelto
  forme()
  const f = forma(p), id = $('#sc-muro').value, M = muriOra()
  if (!f) return
  ricorda([fotoDi(p)])
  if (!id) {
    const s = Math.min(3, Math.max(0.2, f.scala)), a = [Math.round(f.centro[0] - f.w * s / 2), Math.round(f.centro[1] - f.h * s / 2), +s.toFixed(3)]
    await mandaMuro(p, null); mandaAria(p, a)
    return
  }
  const m = M.pareti.find((x) => x.id === id)
  // (sul muro scelto: nel punto dove sta, se ci cade dentro; se no, in mezzo al muro)
  const c = dentro(m.punti, ...f.centro) ? f.centro : porta(pianoDi(M, m)?.H ?? [1, 0, 0, 0, 1, 0, 0, 0, 1], 0.5, 0.5)
  const q = appendi(M, m, c, f.scala, f.w, f.h, f.q?.r ?? 0)
  if (q) { q.corpo = f.q?.corpo !== false; await mandaMuro(p, q) }
})
$('#sc-corpo').addEventListener('change', async () => {
  const p = R.scelto, q = p && R.stato?.muri?.[L()]?.pezzi?.[p]
  if (!q) return
  ricorda([fotoDi(p)])
  await mandaMuro(p, { ...q, corpo: $('#sc-corpo').checked })
})
$('#sc-posto').addEventListener('click', async () => {
  const p = R.scelto
  if (!p) return
  ricorda([fotoDi(p)])
  if (R.stato.muri?.[L()]?.pezzi?.[p]) await mandaMuro(p, null)
  mandaAria(p, null)
})
$('#sc-giusta').addEventListener('click', () => R.scelto && grandezzeGiuste(R.scelto))
for (const id of ['sc-x', 'sc-y']) $(`#${id}`).addEventListener('change', () => {
  const p = R.scelto
  if (!p || !R.stato) return
  forme()
  const a0 = R.stato.posti?.[L()]?.[p] ?? forma(p)?.aria ?? POSTI[L()]?.[p], x = +$('#sc-x').value, y = +$('#sc-y').value
  if (!a0 || ![x, y].every(Number.isFinite)) return
  ricorda([fotoDi(p)])
  mettiXY(p, [Math.round(x), Math.round(y), a0[2]])
})
// specchio, un quarto di giro, dritto. Su un muro il giro è quello sul muro
const sulMuroOra = (p) => R.stato?.muri?.[L()]?.pezzi?.[p]
async function ruota(p, fn) {
  const q = sulMuroOra(p)
  if (q) { ricorda([fotoDi(p)]); await mandaMuro(p, { ...q, r: giro180(fn(q.r || 0)) }); return }
  const v = { ...(regDi(p) ?? {}) }
  v.r = giro180(fn(v.r || 0))
  regolaSubito(p, v)
}
const specchia = (k) => { const p = R.scelto; if (!p) return; const v = { ...(regDi(p) ?? {}) }; v[k] = !v[k]; regolaSubito(p, v) }
$('#tr-fx').addEventListener('click', () => specchia('fx'))
$('#tr-fy').addEventListener('click', () => specchia('fy'))
$('#tr-meno').addEventListener('click', () => R.scelto && ruota(R.scelto, (g) => g - 90))
$('#tr-piu').addEventListener('click', () => R.scelto && ruota(R.scelto, (g) => g + 90))
$('#tr-azzera').addEventListener('click', async (e) => {
  e.preventDefault() // (sta nel titolo del foglietto: non deve chiuderlo)
  const p = R.scelto
  if (!p) return
  const q = sulMuroOra(p), v = { ...(regDi(p) ?? {}) }
  ricorda([fotoDi(p)])
  if (q?.r) await mandaMuro(p, { ...q, r: 0 })
  delete v.fx; delete v.fy; if (!q) delete v.r
  regolaManda(p, v)
})

// ── le regolazioni: come il pannello di Camo ──
const fmtReg = (g, v) => (g.k === 'gamma' ? virgola(v, 2) : `${g.zero === 0 && g.min < 0 && v > 0 ? '+' : ''}${g.passo < 1 ? virgola(v, 1) : v}${g.u === '°' ? '°' : g.u ? ` ${g.u}` : ''}`).replace('-', '−')
let regGesto = null
function regolaMostra() {
  const p = R.scelto
  if (!p) return
  const v = regDi(p)
  for (const g of REGOLE) {
    const r = $(`#reg-righe [data-reg="${g.k}"]`), su = regAcceso(v, g.k), n = Number.isFinite(v?.[g.k]) ? v[g.k] : g.zero
    r.classList.toggle('su', su)
    r.querySelector('.leva').setAttribute('aria-checked', su)
    r.querySelector('b').textContent = fmtReg(g, n)
    if (!regGesto) r.querySelector('input').value = n
  }
  if (document.activeElement !== $('#reg-filtro')) $('#reg-filtro').value = v?.filtro ?? ''
  if (document.activeElement !== $('#reg-effetto')) $('#reg-effetto').value = v?.effetto ?? ''
  $('#tr-fx').setAttribute('aria-pressed', !!v?.fx)
  $('#tr-fy').setAttribute('aria-pressed', !!v?.fy)
  $('#reg-nota').textContent = R.stato?.gpuLeggero ? 'col risparmio gpu acceso, in onda i filtri non si applicano: restano opacità, giro e specchio'
    : ['viv', 'temp', 'gamma', 'nit'].some((k) => regVale(v, k)) ? 'vividezza, temperatura, gamma e nitidezza chiedono un po’ più di scheda video' : ''
  $('#reg-nota').hidden = !$('#reg-nota').textContent
}
quando('regola', (p) => { if (p === R.scelto) regolaMostra() })
// il cursore: muoverlo accende il parametro; quando lo lasci il gesto finisce, e si può annullare
$('#reg-righe').addEventListener('input', (e) => {
  const r = e.target.closest('[data-reg]'), p = R.scelto
  if (!r || !p) return
  if (!regGesto || regGesto.p !== p) regGesto = { p, prima: fotoDi(p) }
  const k = r.dataset.reg, v = { ...(regDi(p) ?? {}) }
  v[k] = +e.target.value; v.si = [...new Set([...(v.si ?? []), k])]
  regolaProva(p, v)
})
$('#reg-righe').addEventListener('change', (e) => {
  if (!e.target.matches('input[type=range]') || !regGesto) return
  const g = regGesto
  regGesto = null
  ricorda([g.prima]); regolaManda(g.p, regDi(g.p))
})
// la leva: acceso o spento (spento, il cursore resta dov'è); doppio clic sul cursore: torna com'era
$('#reg-righe').addEventListener('click', (e) => {
  const r = e.target.closest('.leva')?.closest('[data-reg]'), p = R.scelto
  if (!r || !p) return
  const k = r.dataset.reg, v = { ...(regDi(p) ?? {}) }, su = regAcceso(v, k)
  if (!Number.isFinite(v[k])) v[k] = REGOLE.find((g) => g.k === k).zero
  v.si = su ? (v.si ?? []).filter((x) => x !== k) : [...(v.si ?? []), k]
  regolaSubito(p, v)
})
$('#reg-righe').addEventListener('dblclick', (e) => {
  const r = e.target.matches('input[type=range]') && e.target.closest('[data-reg]'), p = R.scelto
  if (!r || !p) return
  const k = r.dataset.reg, v = { ...(regDi(p) ?? {}) }
  v[k] = REGOLE.find((g) => g.k === k).zero
  regGesto = null
  regolaSubito(p, v)
})
for (const [id, k] of [['reg-filtro', 'filtro'], ['reg-effetto', 'effetto']]) $(`#${id}`).addEventListener('change', (e) => { if (R.scelto) regolaSubito(R.scelto, { ...(regDi(R.scelto) ?? {}), [k]: e.target.value }) })
$('#reg-azzera').addEventListener('click', (e) => {
  e.preventDefault()
  const p = R.scelto, v = regDi(p)
  if (p && v) regolaSubito(p, { r: v.r, fx: v.fx, fy: v.fy }) // (giro e specchio restano: hanno il loro tasto)
})

// ── i comandi che sono solo di un pezzo ──
// la puff
let gustoFra = null
$('#pf-gusto').addEventListener('input', (e) => { clearTimeout(gustoFra); gustoFra = setTimeout(() => fai({ tipo: 'puff', gusto: e.target.value }), 400) })
$('#pf-batt').addEventListener('input', (e) => { $('#pf-batt-n').textContent = `${e.target.value}%` })
$('#pf-batt').addEventListener('change', (e) => fai({ tipo: 'puff', batteria: +e.target.value }))
$('#pf-insegna').addEventListener('click', () => zonaModo('insegna'))
$('#pf-zona').addEventListener('click', () => zonaModo('disegna'))
$('#pf-zona-via').addEventListener('click', () => R.stato && fai({ tipo: 'puffZona', lente: L(), via: true }))
quando('puff-no', () => { $('#pf-dice').textContent = 'lì non vedo niente di colorato: riprova, clicca proprio sulla puff' })
// l'ora del letto
$('#letto').addEventListener('change', (e) => fai({ tipo: 'letto', ora: e.target.value }))
// la bandiera: il catalogo, e da dove le arriva la luce (la studia la pagina del monitor, bandiera.js)
$('#bandiere').addEventListener('click', (e) => { const b = e.target.closest('[data-bandiera]'); if (b) fai({ tipo: 'bandiera', id: b.dataset.bandiera }) })
function bandieraMostra() {
  for (const b of $$('#bandiere [data-bandiera]')) b.setAttribute('aria-pressed', b.dataset.bandiera === R.stato?.bandiera)
  let S = null
  try { S = win()?.__bandieraLuce?.() } catch {}
  const muro = R.stato?.muri?.[L()]?.pezzi?.bandiera
  const stoffa = S?.foto === true ? 'la stoffa è una foto. ' : S?.foto === false ? 'la foto di questa non c’è ancora: la stoffa la fa il pezzo. ' : ''
  $('#bandiera-luce').innerHTML = stoffa + (!muro ? 'in aria è una bandiera piatta. appesa a un muro, con <kbd>alt</kbd> e trascina, prende la luce della stanza'
    : !S?.verso ? 'studio la luce'
      : `la luce arriva <b>${S.verso[0] > 0.2 ? 'da destra' : S.verso[0] < -0.2 ? 'da sinistra' : 'di fronte'}${S.verso[1] < -0.2 ? ', dall’alto' : S.verso[1] > 0.2 ? ', dal basso' : ''}</b>, ${S.kd > 0.6 ? 'diretta' : 'morbida'}, ${S.colore[0] / S.colore[2] > 1.35 ? 'calda' : S.colore[0] / S.colore[2] < 0.9 ? 'fredda' : 'neutra'}${S.luce ? `, la lampada a ${virgola(S.luce.h)} m dal muro` : ''}. se cambi le luci, rifai la foto della stanza`)
}
setInterval(() => { if (R.scelto === 'bandiera' && !document.hidden) bandieraMostra() }, 1500) // (lo studio arriva un attimo dopo)
// la zona cavi: cosa copre, la forma, la sfocatura, il buio, il velo e i bordi (server: caviPuliti in pubblico/cavi.js)
let caviFra = null
function caviEtichette() {
  // la sfocatura c'è solo quando la macchia è la foto: sul nero e sul prugna non fa niente
  const foto = $('#cv-modo').value === 'foto'
  $('#cv-sfoca').disabled = !foto
  $('#cv-sfoca-n').textContent = foto ? `${$('#cv-sfoca').value} px` : 'solo foto'
  $('#cv-buio-n').textContent = `${$('#cv-buio').value}%`
  $('#cv-velo-n').textContent = `${$('#cv-velo').value}%`
  $('#cv-bordo-n').textContent = `${$('#cv-bordo').value}%`
  $('#cv-dice').textContent = {
    foto: 'la foto è quella della stanza della lente in onda. si sposta e si ingrandisce come gli altri pezzi.',
    nero: 'una macchia nera piena, senza la foto sotto. si sposta e si ingrandisce come gli altri pezzi.',
    pzk: 'il prugna di pzkko, con un alone lime e uno viola. si sposta e si ingrandisce come gli altri pezzi.',
  }[$('#cv-modo').value] ?? ''
}
function caviValori() {
  return {
    modo: $('#cv-modo').value || 'foto',
    forma: $('#cv-forma').value || 'ellisse',
    sfoca: +$('#cv-sfoca').value,
    buio: +$('#cv-buio').value,
    velo: +$('#cv-velo').value,
    bordo: +$('#cv-bordo').value,
  }
}
function caviManda() {
  clearTimeout(caviFra)
  caviFra = setTimeout(() => fai({ tipo: 'cavi', v: caviValori() }), 50)
}
for (const id of ['cv-sfoca', 'cv-buio', 'cv-velo', 'cv-bordo']) $(`#${id}`).addEventListener('input', () => { caviEtichette(); caviManda() })
for (const id of ['cv-modo', 'cv-forma']) $(`#${id}`).addEventListener('change', () => { caviEtichette(); caviManda() })
$('#cv-reset').addEventListener('click', () => { caviMostra(CAVI_DEFAULTS); fai({ tipo: 'cavi', v: CAVI_DEFAULTS }) })
function caviMostra(v) {
  const c = { ...CAVI_DEFAULTS, ...(v ?? {}) }
  if (document.activeElement !== $('#cv-modo')) $('#cv-modo').value = c.modo
  if (document.activeElement !== $('#cv-forma')) $('#cv-forma').value = c.forma
  for (const [id, k] of [['cv-sfoca', 'sfoca'], ['cv-buio', 'buio'], ['cv-velo', 'velo'], ['cv-bordo', 'bordo']]) {
    if (document.activeElement !== $(`#${id}`)) $(`#${id}`).value = c[k]
  }
  caviEtichette()
}

// i follower: una riga per social, con la leva che lo manda in onda e il numero da scrivere
const marchio = (ic) => { const [col, d] = ICONS[ic] ?? []; return d ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#${['ffffff', 'fff'].includes(String(col).toLowerCase()) ? '161616' : col}" d="${d}"/></svg>` : '<i></i>' }
function socialRighe(s) {
  const box = $('#social')
  // la firma cambia quando il server aggiunge o toglie una rete: la scheda si rifà da sola, senza ricaricare la regia
  const firma = (s.reti ?? []).map((r) => r.rete).join('|')
  if ((box.dataset.firma ?? '') === firma || !firma) return
  box.dataset.firma = firma
  box.innerHTML = s.reti.map(({ rete, nome: chi, etichetta, icona }) => `<div class="so-r"><button class="leva" role="switch" aria-checked="false" data-rete="${rete}" aria-label="${pulito(etichetta)} in onda"><i></i></button>${marchio(icona)}<span><b>${pulito(etichetta)}</b><small>@${pulito(chi)} <span data-alle="${rete}"></span></small></span><input class="campo" type="number" min="0" step="1" data-rete="${rete}" placeholder="follower" aria-label="I follower di ${pulito(etichetta)}"></div>`).join('')
  for (const i of $$('input', box)) i.addEventListener('change', () => fai({ tipo: 'social', rete: i.dataset.rete, n: i.value === '' ? null : +i.value }))
  for (const l of $$('.leva', box)) l.addEventListener('click', () => fai({ tipo: 'socialSi', rete: l.dataset.rete, si: l.getAttribute('aria-checked') !== 'true' }))
}

// ── l'occhio, detto nei fogli di Giugnoh e della puff ──
function occhioDice() {
  const o = R.conti, s = R.stato
  $('#occhio-dice').innerHTML = !o.acceso ? 'l’occhio è spento: si accende da solo quando serve'
    : o.cerca === false ? 'l’occhio è acceso solo per il monitor dal vivo'
      : `l’occhio guarda ${o.fps ?? 0} volte al secondo, la testa <b>${{ volto: 'la vede', segue: 'la segue', persa: 'l’ha persa, resta dov’era' }[o.testa] ?? 'non l’ha ancora trovata'}</b>${o.volti === false ? ', il modello dei volti non c’è' : ''}`
  if (!s) return
  const pf = s.puff ?? {}, zona = pf.zona?.[L()]
  const colore = pf.colore ? `<span class="tinta" style="background:hsl(${pf.colore.h} 85% 50%)"></span>` : ''
  const vede = !pf.colore ? 'colore non ancora imparato' : o.puff ? 'la vede' : o.acceso ? (zona ? 'non è nella zona' : 'non la vede') : 'pronta, l’occhio è spento'
  $('#pf-dice').innerHTML = `${colore}${vede}, ${zona ? `zona della ${LENTI[L()]}` : `nessuna zona per la ${LENTI[L()]}: cerca in tutta l’immagine`}`
}
quando('conti', occhioDice)

// ── lo stato dal server: i numeri e le leve dei comandi ──
quando('stato', (s) => {
  $('#segue').setAttribute('aria-checked', !!s.segue)
  $('#tutti-tasti').setAttribute('aria-checked', !!s.tastiTutti)
  $('#avviso-tasti').hidden = !s.tastiTutti
  $('#tasti-dice').textContent = s.tastiTutti ? 'acceso, anche quello che scrivi' : 'spento, solo i tasti da gioco'
  for (const b of $$('#meteo-prova button')) b.setAttribute('aria-pressed', (b.dataset.meteo || null) === s.meteoProva)
  const pf = s.puff ?? {}
  if (document.activeElement !== $('#pf-gusto')) $('#pf-gusto').value = pf.gusto ?? ''
  if (document.activeElement !== $('#pf-batt')) { $('#pf-batt').value = pf.batteria ?? 100; $('#pf-batt-n').textContent = `${pf.batteria ?? 100}%` }
  for (const b of $$('#pf-pod button')) b.setAttribute('aria-pressed', +b.dataset.pod === pf.pod)
  $('#pf-zona-via').hidden = !pf.zona?.[L()]
  occhioDice()
  socialRighe(s)
  for (const { rete } of s.reti ?? []) {
    const v = s.social?.[rete], i = $(`#social input[data-rete="${rete}"]`)
    if (i && document.activeElement !== i) i.value = v?.n ?? ''
    $(`#social .leva[data-rete="${rete}"]`)?.setAttribute('aria-checked', !!s.socialSi?.[rete])
    const a = $(`#social [data-alle="${rete}"]`)
    if (a) a.textContent = v?.alle ? (v.auto ? `da solo, ${fa(v.alle)}` : fa(v.alle)) : 'senza numero'
  }
  if (document.activeElement !== $('#letto')) $('#letto').value = s.letto
  for (const [k] of SPIE) {
    const r = $(`#spie [data-spia="${k}"]`), v = s.spie[k]
    r.querySelector('.spia').dataset.tono = v.ok ? 'verde' : 'rosso'
    // (verde: il nome del dispositivo; rossa: prima il perché, come sull'etichetta della spia in onda)
    const nome = v.nome || (k === 'iphone' ? 'collegato, camo aperto' : 'non trovato')
    r.querySelector('small').textContent = v.ok ? nome : [v.perche || 'non va', v.nome].filter(Boolean).join(' · ')
  }
  if (R.scelto === 'bandiera') bandieraMostra()
  else for (const b of $$('#bandiere [data-bandiera]')) b.setAttribute('aria-pressed', b.dataset.bandiera === s.bandiera)
  if (R.scelto === 'cavi') caviMostra(s.cavi)
})
quando('picco', (mic) => { const b = document.getElementById('mic-barra'); if (b) b.style.width = `${Math.min(100, mic * 300)}%` })

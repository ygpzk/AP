import { COMANDI, PER_NOME } from './comandi/indice.js'
import * as testi from './testi.js'
import * as oggetti from './oggetti.js'
import * as quiz from './domande.js'
import * as db from './archivio.js'
import * as mercato from './mercato.js'
import { esiste, src } from './icone.js'
import * as zaino from './zaino.js'
import { fmt } from '../giochi/pzk.js'

const MAX = 200
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const ico = (n) => (n && esiste(n) ? `<img class="emo" src="${src(n)}" alt="" loading="lazy" draggable="false">` : '<i class="emo"></i>')
let catalogo = []
const caricaCatalogo = () => import('../telefono/programmi/emporio.js').then((m) => { catalogo = m.CATALOGO ?? [] }).catch(() => {})

function scelteUso(nome, i) {
  const uso = PER_NOME.get(nome)?.uso ?? ''
  const spezza = (s, sep) => {
    const pezzi = []
    let prof = 0, cur = ''
    for (const ch of s) {
      if (ch === sep && !prof) { pezzi.push(cur.trim()); cur = ''; continue }
      if (ch === '[' || ch === '<') prof++
      if (ch === ']' || ch === '>') prof--
      cur += ch
    }
    pezzi.push(cur.trim())
    return pezzi.filter(Boolean)
  }
  const posto = spezza(uso, ' ').slice(1)[i]
  if (!posto) return []
  return spezza(/^[[<].*[\]>]$/.test(posto) ? posto.slice(1, -1) : posto, '|')
}
const parole = (scelte) => scelte.map((s) => { const [v, ...resto] = s.split(/\s+/); return /^[a-zà-ù]{2,}$/i.test(v) ? { v, d: resto.join(' '), segue: resto.length > 0 } : null }).filter(Boolean)
const numeri = (d) => { const m = /^(\d+)-(\d+)$/.exec(d ?? ''); return m && m[2] - m[1] <= 9 ? Array.from({ length: m[2] - m[1] + 1 }, (_, k) => ({ v: String(+m[1] + k) })) : [] }
function esempiBreve(nome) {
  const b = PER_NOME.get(nome)?.breve ?? '', da = b.indexOf(`${nome} 50 `)
  if (da < 0) return []
  return b.slice(da + nome.length + 4).split(/\s*[·,]\s*/).map((pezzo) => { const [v, ...resto] = pezzo.trim().split(/\s+/); return /^[a-zà-ù]{2,}$/i.test(v) ? { v, d: resto.length ? `es. ${pezzo.trim()}` : '', segue: resto.length > 0 } : null }).filter(Boolean)
}
const nomeDi = (id) => testi.nomeDi?.(id) ?? id
const metriche = () => Object.entries(db.METRICHE ?? {}).map(([id, [nome, , icona]]) => ({ v: id, d: nome, nome, ico: icona }))
const app = () => catalogo.map((x) => ({ v: x.id, nome: x.nome, ico: x.icona, spento: zaino.installata(x.id), d: zaino.installata(x.id) ? 'ce l’hai già' : `${x.prezzo ? `${fmt(x.prezzo)} $pzk` : 'gratis'} · ${x.breve ?? ''}` }))

const ARGOMENTI = {
  aiuto: (a) => (a.length ? [] : COMANDI.filter((c) => !c.nascosto && PER_NOME.get(c.nomi[0]) === c).map((c) => ({ v: c.nomi[0], d: c.breve, ico: c.icona }))),
  lavora: (a) => (!a.length ? parole(scelteUso('lavora', 0))
    : a.length === 1 && (a[0] === 'come' || a[0] === 'assumi') ? testi.MESTIERI.map((m) => ({ v: m.id, nome: m.nome, ico: m.id, spento: m.liv > zaino.livello(),
      d: `${m.nome} · liv. ${m.liv} · ${fmt(m.paga)} $pzk${m.rischio ? ` · galera ${Math.round(m.rischio * 100)} %` : ''}${zaino.mestiere() === m.id ? ' · (tu)' : ''}` })) : []),
  installa: (a) => (a.length ? [] : app()),
  pzkstore: (a) => (a.length ? [] : app()),
  sfide: (a) => (a.length ? [] : parole(scelteUso('sfide', 0))),
  quiz: (a) => (a.length ? [] : quiz.TUTTI_ARGOMENTI.map(([id, nome, icona]) => ({ v: id, d: nome, nome, ico: icona }))),
  negozio: (a) => (a.length ? [] : [{ v: 'offerte', d: 'offerte del giorno', ico: 'regalo' }, ...oggetti.REPARTI.map(([id, nome, icona]) => ({ v: id, d: nome, nome, ico: icona }))]),
  compra: (a) => (a.length ? [] : testi.NEGOZIO.map((x) => ({ v: x.id, nome: x.nome, ico: x.id, spento: !!x.unico && zaino.ha(x.id), d: `${x.nome} · ${fmt(mercato.prezzoDi(x))} $pzk` }))),
  vendi: (a) => {
    if (a.length) return []
    const vendibili = new Set([...testi.PESCI, ...testi.ANIMALI, ...testi.REPERTI, ...testi.UFFICIO.filter((x) => x.vale > 0)].map((x) => x.id))
    return [{ v: 'tutto', d: 'pesci, bestie e reperti' }, ...zaino.oggetti().filter(([id]) => vendibili.has(id))
      .map(([id, n]) => ({ v: id, nome: nomeDi(id), ico: id, d: `${nomeDi(id)}${n > 1 ? ` × ${n}` : ''} · vale ${fmt(testi.PER_ID[id].vale)}` }))]
  },
  usa: (a) => (a.length ? [] : zaino.oggetti().map(([id, n]) => [testi.PER_ID[id], n]).filter(([x]) => x && testi.NEGOZIO.includes(x) && (x.tipo === 'usa' || x.tipo === 'cassa'))
    .map(([x, n]) => ({ v: x.id, nome: x.nome, ico: x.id, d: `${x.nome}${n > 1 ? ` × ${n}` : ''}` }))),
  info: (a) => (a.length ? [] : Object.values(testi.PER_ID).map((x) => ({ v: x.id, nome: x.nome, ico: x.id, d: nomeDi(x.id) }))),
  apri: (a) => (a.length ? [] : testi.NEGOZIO.filter((x) => x.tipo === 'cassa').map((x) => ({ v: x.id.replace(/^cassa-/, ''), nome: x.nome, ico: x.id, spento: !zaino.ha(x.id), d: `${x.nome} · ne hai ${zaino.quanti(x.id)}` }))),
  classifica: (a) => (a.length ? [] : metriche()),
  rivale: (a) => (a.length ? [] : metriche()),
  moneta: (a) => (a.length === 1 ? parole(scelteUso('moneta', 1)).map((x) => ({ ...x, ico: x.v })) : []),
  roulette: (a) => (a.length === 1 ? parole(scelteUso('roulette', 1)) : a.length === 2 ? numeri(parole(scelteUso('roulette', 1)).find((x) => x.v === a[1])?.d) : []),
  dado: (a) => (a.length === 1 ? esempiBreve('dado') : []),
}

function comandi(q, passa, durata) {
  const recenti = zaino.rapidi().map((r) => PER_NOME.get(r.trim().split(/\s+/)[0].toLowerCase())?.nomi[0])
  const voci = []
  for (const [ordine, c] of COMANDI.entries()) {
    if (c.nascosto || !passa(c, null)) continue
    let meglio = null
    for (const n of c.nomi) {
      if (PER_NOME.get(n) !== c) continue
      const vero = n === c.nomi[0], r = n.startsWith(q) ? (vero ? 0 : 1) : n.includes(q) ? (vero ? 2 : 3) : -1
      if (r >= 0 && (!meglio || r < meglio.r)) meglio = { r, n }
    }
    if (!meglio) continue
    const attesa = c.attesa ? zaino.manca(c.nomi[0]) : 0
    const r = recenti.indexOf(c.nomi[0])
    voci.push({ v: meglio.n, d: c.breve, ico: c.icona, alias: meglio.n !== c.nomi[0] && PER_NOME.get(c.nomi[0]) === c ? c.nomi[0] : null,
      tag: attesa > 0 && durata ? `fra ${durata(attesa)}` : '', r: meglio.r, recente: r < 0 ? 99 : r, dove: meglio.n.indexOf(q), ordine })
  }
  return voci.sort((a, b) => a.r - b.r || a.recente - b.recente || a.dove - b.dove || a.ordine - b.ordine)
}
function filtra(voci, q) {
  if (!q) return voci
  const r = (x) => (x.v.startsWith(q) ? 0 : x.v.includes(q) ? 1 : (x.nome ?? '').toLowerCase().includes(q) ? 2 : -1)
  return voci.map((x, i) => ({ x, r: r(x), i })).filter((o) => o.r >= 0).sort((a, b) => a.r - b.r || a.i - b.i).map((o) => o.x)
}
export function calcola(testo, { passa = () => true, durata = null } = {}) {
  const [, , resto] = /^(\s*(?:\/+\s*|pzk\s+)?)([\s\S]*)$/i.exec(testo)
  const parti = resto.split(/\s+/)
  const q = parti.pop().toLowerCase()
  const prima = testo.slice(0, testo.length - q.length)
  if (!parti.length) return q ? { prima, q, voci: comandi(q, passa, durata).slice(0, MAX) } : null
  const c = PER_NOME.get(parti[0].toLowerCase())
  const fonte = c && !c.nascosto && ARGOMENTI[c.nomi[0]]
  if (!fonte) return null
  const fatti = parti.slice(1).map((p) => p.toLowerCase())
  let tutte = []
  try { tutte = fonte(fatti) } catch (e) { console.warn('predittivo:', c.nomi[0], e) }
  return { prima, q, voci: filtra(tutte, q).filter((x) => passa(c, [...fatti, x.v].join(' '))).slice(0, MAX) }
}

function segna(v, q) {
  const i = q ? v.toLowerCase().indexOf(q) : -1
  return i < 0 ? esc(v) : `${esc(v.slice(0, i))}<mark>${esc(v.slice(i, i + q.length))}</mark>${esc(v.slice(i + q.length))}`
}
function riga(x) {
  const d = x.d ?? '', v = x.v.toLowerCase(), dm = d.toLowerCase()
  return dm === v ? '' : dm.startsWith(`${v} · `) ? d.slice(v.length + 3) : d
}

export function collega(input, scatola, { spento = () => false, passa = () => true, durata = null, spazio = null } = {}) {
  const ul = scatola.querySelector('[role="listbox"]')
  let voci = [], prima = '', q = '', scelta = 0
  let mosso = false
  let giro = null

  const aperto = () => !scatola.hidden && voci.length > 0
  function chiudi() {
    scatola.hidden = true
    voci = []; giro = null; mosso = false
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  function disegna() {
    ul.innerHTML = voci.map((x, i) => `<li role="option" id="c-sugg-${i}" data-i="${i}" aria-selected="false"${x.spento ? ' class="spento"' : ''}>${ico(x.ico)}<b>${segna(x.v, q)}</b>${x.alias ? `<small>= ${esc(x.alias)}</small>` : ''}${riga(x) ? `<span>${esc(riga(x))}</span>` : ''}${x.tag ? `<em>${esc(x.tag)}</em>` : ''}</li>`).join('')
    scatola.hidden = false
    input.setAttribute('aria-expanded', 'true')
    const alta = ul.firstElementChild?.offsetHeight || 30
    ul.style.maxHeight = `${Math.round(Math.max(alta * 2.5, Math.min(alta * 5.5, (spazio?.() ?? 1000) * 0.5)))}px`
    ul.scrollTop = 0
    evidenzia(0)
  }
  function evidenzia(i) {
    scelta = ((i % voci.length) + voci.length) % voci.length
    for (const li of ul.children) { const si = Number(li.dataset.i) === scelta; li.classList.toggle('scelta', si); li.setAttribute('aria-selected', si ? 'true' : 'false') }
    input.setAttribute('aria-activedescendant', `c-sugg-${scelta}`)
    const li = ul.children[scelta]
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight
  }
  function apri() {
    giro = null; mosso = false
    const r = spento() ? null : calcola(input.value, { passa, durata })
    if (!r?.voci.length) return chiudi()
    ;({ prima, q, voci } = r)
    disegna()
  }
  function metti(i, { tab = false } = {}) {
    const x = voci[i]
    if (tab && voci.length > 1) {
      input.value = prima + x.v
      input.setSelectionRange(input.value.length, input.value.length)
      giro = i; mosso = false
      evidenzia(i)
      return
    }
    input.value = prima + x.v + ' '
    input.setSelectionRange(input.value.length, input.value.length)
    apri()
  }
  function tasto(e) {
    if (!aperto() || e.isComposing) return false
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      evidenzia(scelta + (e.key === 'ArrowDown' ? 1 : -1))
      mosso = true
      return true
    }
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      if (giro !== null && giro === scelta) evidenzia(scelta + (e.shiftKey ? -1 : 1))
      else if (giro === null && voci[scelta].v === q) { metti(scelta); return true }
      metti(scelta, { tab: true })
      return true
    }
    if (e.key === 'Enter' && giro !== scelta && (mosso || !voci.some((x) => x.v === q))) {
      const x = voci[scelta]
      if (x.segue) { e.preventDefault(); metti(scelta); return true }
      input.value = prima + x.v
      chiudi()
      return false
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      chiudi()
      return true
    }
    return false
  }

  caricaCatalogo().then(() => { if (document.activeElement === input && input.value.trim()) apri() })
  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-autocomplete', 'list')
  input.setAttribute('aria-controls', ul.id)
  input.setAttribute('aria-expanded', 'false')
  input.addEventListener('input', apri)
  input.addEventListener('focus', () => { if (input.value.trim()) apri() })
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) chiudi() }, 150))
  scatola.addEventListener('mousedown', (e) => e.preventDefault())
  ul.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-i]')
    if (!li || !aperto()) return
    metti(Number(li.dataset.i))
    input.focus({ preventScroll: true })
  })
  return { tasto, apri, chiudi }
}

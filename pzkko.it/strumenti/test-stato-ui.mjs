import { test } from 'node:test'
import assert from 'node:assert/strict'

const { MIN_VISIBILE_MS, creaMacchinaStato, creaStato, statoIn } = await import('../public/risorse/stato-ui.js')

function orologioFinto() {
  let ora = 0, seq = 0
  const timer = new Map()
  return {
    adesso: () => ora,
    pianifica: (fn, ms) => { const id = ++seq; timer.set(id, { fn, quando: ora + ms }); return id },
    annulla: (id) => { timer.delete(id) },
    avanza: (ms) => {
      ora += ms
      for (const [id, t] of [...timer.entries()].sort((a, b) => a[1].quando - b[1].quando)) {
        if (t.quando <= ora) { timer.delete(id); t.fn() }
      }
    },
    pending: () => timer.size,
  }
}

test('la macchina mostra subito attesa e tiene lo stato almeno 150 ms', () => {
  const c = orologioFinto()
  const visti = []
  const m = creaMacchinaStato({ ...c })
  m.ascolta((s) => visti.push(s.stato))
  m.attesa('Apro…')
  assert.equal(m.stato, 'attesa')
  assert.deepEqual(visti, ['attesa'])
  c.avanza(40)
  m.pronto('Fatto')
  assert.equal(m.stato, 'attesa', 'non deve lampeggiare prima di 150 ms')
  c.avanza(MIN_VISIBILE_MS - 41)
  assert.equal(m.stato, 'attesa')
  c.avanza(1)
  assert.equal(m.stato, 'pronto')
  assert.deepEqual(visti, ['attesa', 'pronto'])
})

test('risposta istantanea: lo stato finale arriva dopo il minimo, senza timer residui', () => {
  const c = orologioFinto()
  const m = creaMacchinaStato({ ...c })
  m.attesa('Salvo…')
  m.errore('Non è andata: riprova')
  assert.equal(m.stato, 'attesa')
  c.avanza(MIN_VISIBILE_MS)
  assert.equal(m.stato, 'errore')
  assert.equal(m.testo, 'Non è andata: riprova')
  assert.equal(c.pending(), 0)
})

test('una nuova attesa annulla lo stato finale programmato', () => {
  const c = orologioFinto()
  const m = creaMacchinaStato({ ...c })
  m.attesa('Primo')
  m.pronto('')
  c.avanza(100)
  m.attesa('Secondo')
  assert.equal(m.stato, 'attesa')
  assert.equal(c.pending(), 0)
  c.avanza(200)
  assert.equal(m.stato, 'attesa')
  assert.equal(m.testo, 'Secondo')
})

test('senza attesa precedente lo stato pronto è immediato', () => {
  const c = orologioFinto()
  const m = creaMacchinaStato({ ...c })
  m.pronto('ok')
  assert.equal(m.stato, 'pronto')
  assert.equal(c.pending(), 0)
})

function elementoFinto() {
  const attributi = new Map()
  const classi = new Set()
  const ascoltatori = new Map()
  const el = {
    dataset: {}, hidden: false, textContent: '', children: [], _classi: classi, _attributi: attributi,
    classList: {
      add: (...c) => c.forEach((x) => classi.add(x)),
      remove: (...c) => c.forEach((x) => classi.delete(x)),
      toggle: (x, on) => { if (on == null ? !classi.has(x) : on) classi.add(x); else classi.delete(x) },
      contains: (x) => classi.has(x),
    },
    setAttribute: (k, v) => attributi.set(k, String(v)),
    getAttribute: (k) => attributi.get(k) ?? null,
    hasAttribute: (k) => attributi.has(k),
    addEventListener: (tipo, fn) => { ascoltatori.set(tipo, fn) },
    replaceChildren: (...nodi) => { el.children = nodi; el.textContent = nodi.map((n) => n.textContent ?? '').join('') },
    append: (nodo) => { el.children.push(nodo) },
    querySelector: () => el.children.find((n) => n.className?.includes('loading-status')) ?? null,
    _fuoco: (tipo, e) => ascoltatori.get(tipo)?.(e),
  }
  return el
}

globalThis.document = {
  createElement: (tag) => Object.assign(elementoFinto(), { tagName: tag.toUpperCase() }),
  createTextNode: (testo) => ({ textContent: testo }),
}

test('creaStato gestisce aria-busy, ruolo, testo ed errore con Riprova', () => {
  const c = orologioFinto()
  const el = elementoFinto()
  const contenitore = elementoFinto()
  const s = creaStato(el, { occupato: contenitore, ...c })
  assert.equal(el.getAttribute('role'), 'status')
  assert.equal(el.getAttribute('aria-live'), 'polite')
  assert.equal(el.classList.contains('loading-status'), true)
  s.attesa('Carico…')
  assert.equal(contenitore.getAttribute('aria-busy'), 'true')
  assert.equal(el.dataset.stato, 'attesa')
  assert.equal(el.textContent, 'Carico…')
  s.errore('Non si è aperto.', { azione: { etichetta: 'Riprova', onClick: () => { chiamato = true } } })
  assert.equal(contenitore.getAttribute('aria-busy'), 'true', 'busy resta finché l\'attesa è visibile')
  let chiamato = false
  c.avanza(150)
  assert.equal(contenitore.getAttribute('aria-busy'), 'false')
  assert.equal(el.dataset.stato, 'errore')
  assert.equal(el.hidden, false)
  assert.equal(el.children.length, 2)
  assert.equal(el.children[1].textContent, 'Riprova')
  el._fuoco('click', { target: { closest: (sel) => sel === '.loading-status__azione' ? el.children[1] : null } })
  assert.equal(chiamato, true)
})

test('statoIn riusa lo stesso elemento di stato', () => {
  const contenitore = elementoFinto()
  contenitore.children = []
  const primo = statoIn(contenitore)
  const secondo = statoIn(contenitore)
  assert.equal(primo.el, secondo.el)
  assert.equal(contenitore.children.length, 1)
  assert.equal(secondo.el.getAttribute('role'), 'status')
})

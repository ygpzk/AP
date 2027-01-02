// Stato locale condiviso per attese, errori e recupero.
// Regola: ogni azione dell'utente riceve subito uno stato visibile e annunciabile.
// La durata minima (150 ms) serve solo a evitare lampi quando la risposta è istantanea.

export const MIN_VISIBILE_MS = 150

// Macchina a stati pura, testabile senza DOM.
export function creaMacchinaStato({
  minMs = MIN_VISIBILE_MS,
  adesso = () => Date.now(),
  pianifica = (fn, ms) => setTimeout(fn, ms),
  annulla = (id) => clearTimeout(id),
} = {}) {
  let stato = 'pronto'
  let inizio = 0
  let timer = null
  let ultimo = { stato: 'pronto', testo: '' }

  const applica = (nuovo) => {
    stato = nuovo.stato
    inizio = adesso()
    ultimo = nuovo
    for (const ascolta of ascoltatori) ascolta(nuovo)
  }
  const ascoltatori = new Set()

  const cambia = (nuovoStato, testo, extra = {}) => {
    const nuovo = { stato: nuovoStato, testo: String(testo ?? ''), extra }
    if (timer != null) { annulla(timer); timer = null }
    if (nuovoStato === 'attesa') { applica(nuovo); return }
    const trascorso = adesso() - inizio
    const resto = stato === 'attesa' ? Math.max(0, minMs - trascorso) : 0
    if (resto > 0) {
      // Lo stato "attesa" resta visibile almeno minMs; poi vince l'ultimo stato chiesto.
      const programmato = nuovo
      timer = pianifica(() => { timer = null; applica(programmato) }, resto)
    } else applica(nuovo)
  }

  return {
    attesa: (testo, extra) => cambia('attesa', testo, extra),
    pronto: (testo = '', extra) => cambia('pronto', testo, extra),
    errore: (testo, extra) => cambia('errore', testo, extra),
    ascolta(fn) { ascoltatori.add(fn); return () => ascoltatori.delete(fn) },
    get stato() { return stato },
    get testo() { return ultimo.testo },
    get inAttesa() { return stato === 'attesa' || timer != null },
  }
}

function elenco(valore) {
  const v = typeof valore === 'function' ? valore() : valore
  if (!v) return []
  return Array.isArray(v) ? v.filter(Boolean) : [v]
}

// Controllore DOM: un elemento di stato (role=status) + eventuali contenitori aria-busy.
export function creaStato(el, { occupato = null, minMs = MIN_VISIBILE_MS, ...opzioni } = {}) {
  if (!el) throw new Error('stato-ui: manca l\'elemento di stato')
  el.classList.add('loading-status')
  if (!el.hasAttribute('role')) el.setAttribute('role', 'status')
  if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite')

  let azioneCorrente = null
  const macchina = creaMacchinaStato({ minMs, ...opzioni })

  const applicaBusy = (busy) => {
    for (const nodo of elenco(occupato)) {
      if (busy) nodo.setAttribute('aria-busy', 'true')
      else nodo.setAttribute('aria-busy', 'false')
    }
  }

  const disegna = ({ stato, testo, extra }) => {
    azioneCorrente = null
    el.dataset.stato = stato
    el.classList.toggle('is-attesa', stato === 'attesa')
    el.classList.toggle('is-errore', stato === 'errore')
    el.classList.toggle('is-pronto', stato === 'pronto')
    applicaBusy(stato === 'attesa')
    if (stato === 'errore' && extra?.azione?.etichetta && typeof extra.azione.onClick === 'function') {
      const bottone = document.createElement('button')
      bottone.type = 'button'
      bottone.className = 'loading-status__azione'
      bottone.textContent = extra.azione.etichetta
      azioneCorrente = extra.azione.onClick
      el.replaceChildren(document.createTextNode(`${testo} `), bottone)
      el.hidden = false
      return
    }
    el.textContent = testo
    el.hidden = stato === 'pronto' && !testo
    if (stato === 'attesa' && extra?.anteprima) el.dataset.anteprima = '1'
    else delete el.dataset.anteprima
  }

  el.addEventListener('click', (e) => {
    const b = e.target?.closest?.('.loading-status__azione')
    if (b && azioneCorrente) { const f = azioneCorrente; azioneCorrente = null; f() }
  })
  macchina.ascolta(disegna)
  el.hidden = true
  el.dataset.stato = 'pronto'

  return {
    el,
    attesa: (testo, extra) => macchina.attesa(testo, extra),
    pronto: (testo = '', extra) => macchina.pronto(testo, extra),
    errore: (testo, extra) => macchina.errore(testo, extra),
    get stato() { return macchina.stato },
    get inAttesa() { return macchina.inAttesa },
  }
}

// Crea (una volta) un elemento di stato dentro un contenitore e lo restituisce.
export function statoIn(contenitore, classe = 'loading-status', { occupato = null, ...opzioni } = {}) {
  let el = contenitore.querySelector(`:scope > .${classe.split(' ')[0]}`)
  if (!el) {
    el = document.createElement('p')
    el.className = classe
    contenitore.append(el)
  }
  return creaStato(el, { occupato: occupato ?? contenitore, ...opzioni })
}

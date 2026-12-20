import { accedi } from './accesso.js'

const pulsanti = [...document.querySelectorAll('[data-entra]')]
for (const button of pulsanti) {
  button.addEventListener('click', async () => {
    button.setAttribute('aria-busy', 'true')
    await accedi()
    button.removeAttribute('aria-busy')
    button.focus({ preventScroll: true })
  })
}

if (new URLSearchParams(location.search).get('entra') === '1') pulsanti[0]?.click()

const stato = document.querySelector('#stato-email')
async function controllaServizio() {
  if (!stato) return
  try {
    const r = await fetch('/api/wallet/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ a: 'stato-email' }),
      signal: AbortSignal.timeout(12_000),
    })
    const d = await r.json()
    if (!r.ok || !d.ok) throw new Error('servizio non disponibile')
    stato.className = `pagina-stato ${d.test ? 'test' : d.configurato ? 'ok' : 'off'}`
    stato.textContent = d.test
      ? 'modalità prova locale: nessuna email reale inviata'
      : d.configurato
        ? 'servizio email pronto: ricevi il codice nella tua posta'
        : 'configurazione email richiesta: il codice non può ancora essere inviato'
  } catch {
    stato.className = 'pagina-stato off'
    stato.textContent = 'servizio non raggiungibile: riprova fra poco'
  }
}
controllaServizio()

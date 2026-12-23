(function () {
  var INIZIO = Date.parse('2026-11-06T14:00:00+01:00')
  var FINE = Date.parse('2026-11-08T14:00:00+01:00')
  var CHIAVE = 'pzkko-lavori'
  window.pzkkoManutenzione = { INIZIO: INIZIO, FINE: FINE }
  var ora = Date.now()
  if (ora < INIZIO || ora >= FINE) return
  if (/^\/manutenzione(\/|$)/.test(location.pathname)) return
  try {
    if (/[?&]lavori\b/.test(location.search)) localStorage.setItem(CHIAVE, String(FINE))
    if (localStorage.getItem(CHIAVE) === String(FINE)) return
  } catch (e) {}
  var casa = /^(localhost$|127\.|192\.168\.|10\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)|\.ts\.net$/.test(location.hostname)
  var macchina = navigator.webdriver || /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|preview|lighthouse/i.test(navigator.userAgent)
  if (casa || macchina) return
  location.replace('/manutenzione/')
})()

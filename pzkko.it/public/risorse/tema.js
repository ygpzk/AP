(function () {
  var LAT = 45.1564, LON = 10.7914, R = Math.PI / 180, MIN = 60000, GIORNO = 86400000, CHIAVE = 'pzkko-theme'
  var q = new URLSearchParams(location.search)

  function evento(ms, tramonto) {
    var g0 = Math.floor(ms / GIORNO) * GIORNO, t = g0 + 12 * 3600000
    for (var i = 0; i < 3; i++) {
      var T = (t / GIORNO + 2440587.5 - 2451545) / 36525
      var L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360
      var M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
      var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
      var C = Math.sin(M * R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * R) * 0.000289
      var om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * R)
      var eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * R)
      var decl = Math.asin(Math.sin(eps * R) * Math.sin(lam * R))
      var y = Math.pow(Math.tan((eps / 2) * R), 2)
      var eq = (4 / R) * (y * Math.sin(2 * L0 * R) - 2 * e * Math.sin(M * R) + 4 * e * y * Math.sin(M * R) * Math.cos(2 * L0 * R) - 0.5 * y * y * Math.sin(4 * L0 * R) - 1.25 * e * e * Math.sin(2 * M * R))
      var ha = Math.acos(Math.max(-1, Math.min(1, Math.cos(90.833 * R) / (Math.cos(LAT * R) * Math.cos(decl)) - Math.tan(LAT * R) * Math.tan(decl)))) / R
      t = g0 + (720 - 4 * LON - eq + (tramonto ? ha * 4 : -ha * 4)) * MIN
    }
    return t
  }

  var prova = /^(\d{1,2}):(\d{2})$/.exec(q.get('ora') || ''), fermo = null
  if (prova) {
    try {
      var roma = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Rome' }))
      fermo = new Date(roma.getFullYear(), roma.getMonth(), roma.getDate(), +prova[1], +prova[2]).getTime() + (Date.now() - roma.getTime())
    } catch (e) {}
  }
  function ora() { return fermo || Date.now() }

  function sole(ms) {
    var alba = evento(ms, false), tramonto = evento(ms, true)
    return { alba: alba, tramonto: tramonto, notte: ms < alba || ms >= tramonto, prossimo: ms < alba ? alba : ms < tramonto ? tramonto : evento(ms + GIORNO, false) }
  }

  function leggi() { try { return localStorage.getItem(CHIAVE) } catch (e) { return null } }
  function scrivi(v) { try { v == null ? localStorage.removeItem(CHIAVE) : localStorage.setItem(CHIAVE, v) } catch (e) {} }

  var forzato = q.get('tema') === 'dark' || q.get('tema') === 'light' ? q.get('tema') : null
  function adesso() {
    if (forzato) return forzato
    var adess = ora(), s = sole(adess), v = leggi(), m = /^(dark|light)@(\d+)$/.exec(v || '')
    if (m && +m[2] > adess) return m[1]
    if (v) scrivi(null)
    return s.notte ? 'dark' : 'light'
  }

  var corrente = adesso(), timer = 0, chi = []
  document.documentElement.dataset.theme = corrente

  function controlla() {
    var t = adesso()
    if (t !== corrente) { corrente = t; for (var i = 0; i < chi.length; i++) try { chi[i](t) } catch (e) {} }
    clearTimeout(timer)
    var s = sole(ora())
    timer = setTimeout(controlla, Math.max(1000, Math.min(s.prossimo - ora() + 1000, 3600000)))
  }

  window.pzkkoTema = {
    adesso: adesso,
    sole: function () { return sole(ora()) },
    scegli: function (t) {
      if (t !== 'dark' && t !== 'light') return
      corrente = t
      if (!forzato) scrivi(t + '@' + Math.round(sole(ora()).prossimo))
    },
    segui: function (fn) {
      chi.push(fn)
      if (chi.length === 1) {
        controlla()
        document.addEventListener('visibilitychange', function () { if (!document.hidden) controlla() })
      }
    },
  }
})()

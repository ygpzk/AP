const chiave = (u) => u.pathname.replace(/\/?$/, '/') + u.search
const stessa = (u) => u.origin === location.origin
const vale = (u) => stessa(u) && !/^\/(api|tools)\//.test(u.pathname) && !/\.(?!html?$)\w{2,5}$/.test(u.pathname) && (!!f || chiave(u) !== chiave(location))

export const fuori = (() => {
  if (window.parent === window) return null
  try { return window.parent.pzkkoCornice ?? null } catch { return null }
})()

let f = null, casa = null, sincro = 0, verso = null
const unirl = (url) => new URL(url, location.href)

export function vai(url) {
  const u = unirl(url)
  if (fuori) {
    if (!stessa(u)) window.top.location.href = u.href
    else if (fuori.casa(u.href)) fuori.chiudi()
    else { fuori.verso?.(u.href); location.href = u.href }
  } else if (window.pzkkoCornice?.apre(u)) apri(u.href)
  else location.href = u.href
}

function dorme(si) {
  document.documentElement.classList.toggle('in-cornice', si)
  if (window.pzkkoSuono) window.pzkkoSuono.altrove = si
  document.dispatchEvent(new CustomEvent('pzkko-altrove', { detail: si }))
}
function apri(url, storia = true) {
  if (f && window.pzkkoCornice.casa(url)) return chiudi()
  if (f) { if (verso !== url) { verso = url; f.src = url } return }
  verso = url
  casa = { url: location.href, titolo: document.title }
  f = document.createElement('iframe')
  f.className = 'cornice'
  f.allow = 'autoplay; fullscreen; clipboard-read; clipboard-write; web-share'
  f.style.background = getComputedStyle(document.documentElement).backgroundColor
  f.addEventListener('load', caricata)
  f.src = url
  document.body.append(f)
  if (storia) history.pushState({ pzkkoCornice: 1 }, '', url)
}
function caricata() {
  let w
  try { w = f.contentWindow; if (w.location.origin !== location.origin) throw 0 } catch { const u = verso; chiudi(false); if (u) location.href = u; return }
  if (w.location.href === 'about:blank') return
  allinea()
  if (!document.documentElement.classList.contains('in-cornice')) dorme(true)
  try { w.focus() } catch {}
  clearInterval(sincro)
  sincro = setInterval(allinea, 1000)
}
function allinea() {
  try {
    const w = f?.contentWindow
    if (!w || w.location.href === 'about:blank') return
    if (w.location.href !== location.href) history.replaceState(history.state, '', w.location.href)
    if (w.document.title && w.document.title !== document.title) document.title = w.document.title
  } catch {}
}
function chiudi(storia = true) {
  if (!f) return
  clearInterval(sincro)
  f.remove(); f = null
  dorme(false)
  document.title = casa.titolo
  if (storia) history.pushState(null, '', casa.url)
}

export function avviaCornice({ suona, abbassa }) {
  if (fuori || window.pzkkoCornice) return
  const s = document.createElement('style')
  s.textContent = 'iframe.cornice{position:fixed;inset:0;width:100%;height:100%;border:0;margin:0;z-index:2147483647;visibility:hidden}'
    + '.in-cornice iframe.cornice{visibility:visible}.in-cornice body{overflow:hidden}'
    + '.in-cornice body>:not(iframe.cornice){visibility:hidden!important;pointer-events:none!important}'
  document.head.append(s)
  window.pzkkoCornice = {
    apre: (u) => suona() && vale(u),
    casa: (url) => !!casa && chiave(unirl(url)) === chiave(unirl(casa.url)),
    chiudi: () => chiudi(),
    verso: (url) => { verso = url },
    abbassa,
  }
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target.closest?.('a[href]')
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
    const u = unirl(a.href)
    if (!window.pzkkoCornice.apre(u)) return
    e.preventDefault()
    apri(u.href)
  })
  addEventListener('popstate', (e) => {
    if (e.state?.pzkkoCornice) { if (!f) apri(location.href, false) }
    else if (f) chiudi(false)
  })
}

if (fuori) {
  document.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target.closest?.('a[href]')
    if (!a || a.hasAttribute('download')) return
    const u = unirl(a.href)
    if (!stessa(u)) { if (!a.target || a.target === '_self') a.target = '_top'; return }
    if (!a.target && !e.defaultPrevented && fuori.casa(u.href) && !u.hash) { e.preventDefault(); fuori.chiudi() }
    else if (!a.target || a.target === '_self') fuori.verso?.(u.href)
  })
}

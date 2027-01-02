// Un solo caricamento condiviso, anche quando più componenti chiedono lo stesso CSS.
const caricamenti = new Map()

export function caricaFoglio(percorso, { prima = false } = {}) {
  const url = new URL(percorso, document.baseURI).href
  if (caricamenti.has(url)) return caricamenti.get(url)
  const promessa = new Promise((ok, no) => {
    let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => l.href === url)
    if (link?.sheet) return ok()
    const nuovo = !link
    if (nuovo) {
      link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = url
    }
    link.addEventListener('load', () => ok(), { once: true })
    link.addEventListener('error', () => {
      link.remove()
      caricamenti.delete(url)
      no(new Error(`Impossibile caricare il foglio ${url}`))
    }, { once: true })
    if (nuovo) {
      if (prima) document.head.prepend(link)
      else document.head.append(link)
    }
  })
  caricamenti.set(url, promessa)
  return promessa
}

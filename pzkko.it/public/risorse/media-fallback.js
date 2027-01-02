// Fallback condiviso per immagini rotte: non rimuove il blocco,
// mostra un riquadro con iniziali/icona e testo alternativo.
const ESCLUDI = '#card, .card, #toast, .menu, .ambient'

function iniziali(testo) {
  const parole = String(testo || '').trim().split(/\s+/).filter(Boolean)
  if (!parole.length) return '?'
  if (parole.length === 1) return parole[0].slice(0, 2).toUpperCase()
  return (parole[0][0] + parole[1][0]).toUpperCase()
}

export function gestisciErroreImmagine(img) {
  if (!img || String(img.tagName).toUpperCase() !== 'IMG') return false
  if (img.dataset.fallbackFatto || img.closest?.(ESCLUDI) || img.closest?.('[data-no-fallback]')) return false
  if (!img.getAttribute?.('src')) return false
  img.dataset.fallbackFatto = '1'
  const alt = (img.getAttribute('alt') || img.getAttribute('title') || '').trim()
  const nome = alt || 'Immagine non disponibile'
  const wrap = img.closest?.('.pv__slide') || img.parentElement
  const fb = document.createElement('span')
  fb.className = 'media-fallback'
  fb.setAttribute('role', 'img')
  fb.setAttribute('aria-label', nome)
  const origine = img.closest?.('[style*="--c1"]') || wrap
  const c1 = origine?.style?.getPropertyValue('--c1')?.trim()
  const c2 = origine?.style?.getPropertyValue('--c2')?.trim()
  if (c1) fb.style.setProperty('--fb-c1', c1)
  if (c2) fb.style.setProperty('--fb-c2', c2)
  const b = document.createElement('b')
  b.setAttribute('aria-hidden', 'true')
  b.textContent = iniziali(nome)
  const small = document.createElement('small')
  small.textContent = nome
  fb.append(b, small)
  img.hidden = true
  img.classList.add('is-rotta')
  img.insertAdjacentElement('afterend', fb)
  wrap?.classList.add('is-immagine-rotta')
  wrap?.setAttribute('data-media-rotto', '1')
  return true
}

export function installaFallbackImmagini(doc = document) {
  doc.addEventListener('error', (e) => {
    const img = e.target
    if (img && String(img.tagName).toUpperCase() === 'IMG') gestisciErroreImmagine(img)
  }, true)
}

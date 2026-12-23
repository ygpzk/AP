const CSS = new URL('./laboratorio.css', import.meta.url).href

function caricaCss() {
  if (document.querySelector('link[data-lab-css]')) return
  const l = document.createElement('link')
  l.rel = 'stylesheet'
  l.href = CSS
  l.dataset.labCss = ''
  document.head.appendChild(l)
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

export function creaDialogo({ id, titolo, tech, voce = '', corpo = '', larga = false, onChiudi = null }) {
  caricaCss()
  const dlg = document.createElement('dialog')
  dlg.className = `lab-dlg${larga ? ' lab-dlg--larga' : ''}`
  dlg.dataset.lab = id
  dlg.setAttribute('aria-labelledby', `lab-t-${id}`)
  dlg.innerHTML = `
    <div class="lab-dentro">
      <header class="lab-testa">
        <div class="lab-titoli">
          <p class="lab-occhiello"><span class="lab-luce"></span> frontiera <span class="lab-tech">${esc(tech)}</span></p>
          <div class="lab-titolo-riga">
            <h2 class="lab-titolo" id="lab-t-${id}">${esc(titolo)}</h2>
            <span class="lab-stato" role="status" aria-live="polite"></span>
          </div>
          ${voce ? `<p class="lab-descrizione">${esc(voce)}</p>` : ''}
        </div>
        <button type="button" class="lab-chiudi" data-chiudi aria-label="chiudi">
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8l18 17M25 7L8 25"/></svg>
        </button>
      </header>
      <div class="lab-corpo">${corpo}</div>
      <footer class="lab-piede">
        <span class="lab-firma">pzkko.it · frontiera</span>
      </footer>
    </div>`

  document.body.appendChild(dlg)

  const stato = dlg.querySelector('.lab-stato')
  const pulizie = []
  let chiuso = false

  const api = {
    dlg,
    corpo: dlg.querySelector('.lab-corpo'),
    stato,
    apri() {
      if (!dlg.open) dlg.showModal()
      requestAnimationFrame(() => {
        const primo = dlg.querySelector('[data-focus]') || dlg.querySelector('.lab-chiudi')
        primo?.focus?.({ preventScroll: true })
      })
    },
    nota(testo, tipo = '') {
      stato.textContent = testo
      if (tipo) stato.dataset.tipo = tipo
      else delete stato.dataset.tipo
    },
    suPulizia(fn) {
      if (typeof fn === 'function') pulizie.push(fn)
    },
    chiudi() {
      if (!dlg.open || chiuso) return
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return dlg.close()
      dlg.classList.add('lab-chiude')
      setTimeout(() => {
        dlg.classList.remove('lab-chiude')
        if (dlg.open) dlg.close()
      }, 170)
    },
    distruggi() {
      if (dlg.open) dlg.close()
      else if (!chiuso) {
        chiuso = true
        for (const f of pulizie.splice(0)) {
          try { f() } catch (e) { console.error(e) }
        }
        dlg.remove()
        window.dispatchEvent(new CustomEvent('pzkko-lab-chiuso', { detail: { id } }))
        onChiudi?.()
      }
    },
  }

  dlg.addEventListener('cancel', (e) => {
    e.preventDefault()
    api.chiudi()
  })
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('[data-chiudi]')) api.chiudi()
  })
  dlg.addEventListener('close', () => {
    if (chiuso) return
    chiuso = true
    for (const f of pulizie.splice(0)) {
      try { f() } catch (e) { console.error(e) }
    }
    dlg.remove()
    window.dispatchEvent(new CustomEvent('pzkko-lab-chiuso', { detail: { id } }))
    onChiudi?.()
  })

  return api
}

export function scarica(blob, nome) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export async function copia(testo) {
  try {
    await navigator.clipboard.writeText(testo)
    return true
  } catch {
    try {
      const t = document.createElement('textarea')
      t.value = testo
      t.setAttribute('readonly', '')
      t.style.position = 'fixed'
      t.style.opacity = '0'
      document.body.appendChild(t)
      t.select()
      const ok = document.execCommand('copy')
      t.remove()
      return ok
    } catch {
      return false
    }
  }
}

export function byte(n) {
  if (!Number.isFinite(n) || n < 0) return '—'
  if (n < 1024) return `${n} B`
  const u = ['KB', 'MB', 'GB', 'TB']
  let i = -1
  do { n /= 1024; i++ } while (n >= 1024 && i < u.length - 1)
  return `${n.toFixed(n >= 10 ? 0 : 1)} ${u[i]}`
}

export function quando(ms) {
  try {
    return new Date(ms).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  } catch {
    return '—'
  }
}

export function caso(n) {
  if (!Number.isInteger(n) || n <= 0) return 0
  const max = Math.floor(0xffffffff / n) * n
  const a = new Uint32Array(1)
  do { crypto.getRandomValues(a) } while (a[0] >= max)
  return a[0] % n
}

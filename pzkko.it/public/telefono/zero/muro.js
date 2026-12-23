import dati from './muro-dati.js'

export const FOTO = '/art/zero/zero-piccolo.webp'
export const GLB = '/art/zero/zero.glb'

export function omografia(w, h, [p0, p1, p2, p3]) {
  const sx = p0[0] - p1[0] + p2[0] - p3[0], sy = p0[1] - p1[1] + p2[1] - p3[1]
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1]
  const det = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / det, hh = (dx1 * sy - sx * dy1) / det
  const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + hh * p3[0], c = p0[0]
  const d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + hh * p3[1], f = p0[1]
  const H = [a / w, b / h, c, d / w, e / h, f, g / w, hh / h, 1]
  return `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, H[8]].map((v) => v.toFixed(6)).join(',')})`
}

export function veste(tasto) {
  if (tasto.dataset.vestito) return
  tasto.dataset.vestito = '1'
  tasto.classList.add('zero')
  if (!document.querySelector('link[data-zero]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/telefono/zero/zero.css'; l.setAttribute('data-zero', ''); document.head.appendChild(l) }
  const img = tasto.querySelector('img:not(.attacco)')
  if (img) { img.src = FOTO; img.width = dati.w; img.height = dati.h }
  const attacco = tasto.querySelector('img.attacco')
  if (attacco) attacco.src = '/art/zero/attacco.svg'
  const lcd = tasto.querySelector('.ct-lcd'), led = tasto.querySelector('.ct-led')
  lcd?.querySelectorAll('[class*="crt-"]').forEach((e) => e.remove())
  if (led) {
    const r = dati.led.r
    Object.assign(led.style, { left: `${(dati.led.x - r) * 100}%`, top: `${(dati.led.y - (r * dati.w) / dati.h) * 100}%`, width: `${2 * r * 100}%`, height: 'auto', aspectRatio: '1' })
  }
  if (lcd) {
    const xs = dati.lcd.map((p) => p[0]), ys = dati.lcd.map((p) => p[1])
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    Object.assign(lcd.style, { left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%`, transformOrigin: '0 0' })
    const metti = () => {
      const W = tasto.offsetWidth, H = tasto.offsetHeight
      if (!W) return
      const w = (x1 - x0) * W, h = (y1 - y0) * H
      lcd.style.transform = omografia(w, h, dati.lcd.map(([x, y]) => [(x - x0) * W, (y - y0) * H]))
    }
    metti()
    new ResizeObserver(metti).observe(tasto)
  }
  tasto.classList.add('vestito')
  const scalda = () => { fetch(GLB, { priority: 'low' }).catch(() => {}); import('./zero.js').catch(() => {}) }
  for (const e of ['pointerenter', 'pointerdown', 'touchstart', 'focus']) tasto.addEventListener(e, scalda, { once: true, passive: true })
  ;(window.requestIdleCallback ?? setTimeout)(() => {
    import('./os/sistema.js').then((os) => vivo(tasto, os)).catch((e) => console.warn('pzk os non acceso sul muro', e))
  }, { timeout: 6000 })
}

function vivo(tasto, os) {
  const lcd = tasto.querySelector('.ct-lcd')
  if (!lcd || lcd.querySelector('.ct-os')) return
  const cv = document.createElement('canvas')
  cv.className = 'ct-os'
  lcd.appendChild(cv)
  tasto.classList.add('os')
  const g = cv.getContext('2d', { alpha: false })
  const mezzo = document.createElement('canvas')
  mezzo.width = 512; mezzo.height = 256
  const gm = mezzo.getContext('2d', { alpha: false })
  const misura = () => { const d = devicePixelRatio || 1, w = Math.max(1, Math.round(lcd.clientWidth * d)), h = Math.max(1, Math.round(lcd.clientHeight * d)); if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; return true } return false }
  const disegna = () => { gm.imageSmoothingEnabled = false; gm.drawImage(os.lcd.canvas, 0, 0, 512, 256); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(mezzo, 0, 0, cv.width, cv.height) }
  misura()
  os.lcd.ascolta(disegna)
  new ResizeObserver(() => { if (misura()) disegna() }).observe(lcd)
  const chiocciolina = () => lcd.querySelector('canvas:not(.ct-os)')
  os.configura({ tomodachi: chiocciolina() })
  const ora = () => { os.stato({ ora: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) }); if (!chiocciolina()) return; os.configura({ tomodachi: chiocciolina() }) }
  ora(); setInterval(ora, 15_000)
  new MutationObserver(() => { const t = chiocciolina(); if (t) os.configura({ tomodachi: t }) }).observe(lcd, { childList: true })
  import('../../giochi/pzk.js').then((pzk) => { const n = () => os.stato({ nome: pzk.conto()?.nome ?? '' }); n(); pzk.osserva(n) }).catch(() => {})
  import('./os/impostazioni.js').then((imp) => { const led = tasto.querySelector('.ct-led'); const metti = (i) => { if (led) led.style.display = i.led ? '' : 'none' }; metti(imp.leggi()); imp.ascolta(metti) }).catch(() => {})
  os.avvia()
  disegna()
}

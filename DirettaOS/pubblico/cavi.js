// Diretta OS · «Zona cavi»: un pezzo che copre i cavi dietro ai monitor con una macchia scura e sfocata.
// Non è un rettangolo nero: prende dalla foto della stanza (la foto di inizio, la stessa dei muri) la parte che ha
// sotto e la ridisegna sfocata e molto più scura, con i bordi morbidi. Così il cavo sparisce ma il colore del muro,
// del legno e della luce attorno restano quelli veri. Si sposta e si ingrandisce come gli altri pezzi; sta fuori dai
// muri (MAI_SUL_MURO) perché è un ritocco 2D dell'inquadratura, non una cosa appesa alla parete.
//
// Dal 2.12.2026 è modificabile dalla regia (scheda del pezzo → «Zona cavi»): cosa copre (la foto, il nero, il prugna
// di pzkko), la forma (ellisse, banda, piena), la sfocatura, quanto è buia, quanto velo nero e quanto sono morbidi i
// bordi. I valori stanno in stato.cavi (CAVI_DEFAULTS) e il server li controlla con caviPuliti().
export const CAVI_NOMI = { cavi: 'Zona cavi' }
export const CAVI_POSTI = { '05': { cavi: [0, 760, 1] }, '10': { cavi: [0, 760, 1] } }

// i valori di partenza: gli stessi di prima, quando c'erano solo la foto, la sfocatura e il velo
export const CAVI_DEFAULTS = { modo: 'foto', forma: 'ellisse', sfoca: 12, buio: 74, velo: 42, bordo: 55 }
const MODI = new Set(['foto', 'nero', 'pzk'])
const FORME = new Set(['ellisse', 'banda', 'piena'])

// i valori che arrivano dal server (o dalla regia): sempre dentro i limiti, mai rotti
export function caviPuliti(v) {
  const num = (x, a, b, d) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d)
  if (!v || typeof v !== 'object') return { ...CAVI_DEFAULTS }
  return {
    modo: MODI.has(v.modo) ? v.modo : CAVI_DEFAULTS.modo,
    forma: FORME.has(v.forma) ? v.forma : CAVI_DEFAULTS.forma,
    sfoca: Math.round(num(v.sfoca, 0, 40, CAVI_DEFAULTS.sfoca)),
    buio: Math.round(num(v.buio, 0, 100, CAVI_DEFAULTS.buio)),
    velo: Math.round(num(v.velo, 0, 100, CAVI_DEFAULTS.velo)),
    bordo: Math.round(num(v.bordo, 0, 100, CAVI_DEFAULTS.bordo)),
  }
}

const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild }

export function creaCavi() {
  const el = $(`<div class="cavi"><canvas width="480" height="280"></canvas></div>`)
  const tela = el.querySelector('canvas')
  const g = tela.getContext('2d')
  let L = '', v = -1, img = null, pronta = false, chiesto = false, disegnata = ''
  let opzioni = { ...CAVI_DEFAULTS }, chiave = JSON.stringify(opzioni)

  function carica(s) {
    // le opzioni: cambiano solo quando le tocchi in regia (il resto dello stato non ci interessa)
    const c = caviPuliti(s?.cavi), k = JSON.stringify(c)
    if (k !== chiave) { chiave = k; opzioni = c; chiedi(true) }
    // la foto della stanza: cambia quando cambi lente o quando ne è stata scattata una nuova
    const l = s?.lente ?? '10', f = s?.foto?.[l] ?? 0
    if (l === L && f === v) return
    L = l; v = f; img = null; pronta = false
    if (!f) { chiedi(true); return } // (non c'è ancora una foto: si disegna la macchia di ripiego)
    const im = new Image()
    im.onload = () => { if (L === l && v === f) { img = im; pronta = true; disegna(true) } }
    im.onerror = () => { pronta = false; chiedi(true) }
    im.src = `/rif/${l}.jpg?v=${f}`
  }

  // la macchia, dentro la tela: la foto sfocata e scurita, oppure il nero, oppure il prugna di pzkko
  function fondo(w, h, b) {
    // (se un disegno si è fermato a metà, il contesto torna pulito: niente trasformazioni o maschere rimaste addosso)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.filter = 'none'
    g.clearRect(0, 0, w, h)
    try {
      if (opzioni.modo === 'foto' && pronta && img) {
        // il ritaglio della foto della stanza sotto al pezzo, con un margine: se il pezzo è al bordo non tira dentro il vuoto
        const pad = 14
        const sx = Math.max(0, Math.min(img.naturalWidth - 2, b.left - pad))
        const sy = Math.max(0, Math.min(img.naturalHeight - 2, b.top - pad))
        const sw = Math.max(2, Math.min(img.naturalWidth - sx, b.width + pad * 2))
        const sh = Math.max(2, Math.min(img.naturalHeight - sy, b.height + pad * 2))
        const sfoca = Math.max(0, opzioni.sfoca * w / Math.max(1, b.width)) // (la tela è più piccola: la sfocatura si misura sullo schermo)
        const luce = Math.max(0, 1 - opzioni.buio / 100)
        g.save()
        g.filter = `blur(${sfoca.toFixed(1)}px) brightness(${luce.toFixed(2)}) saturate(.55) contrast(.95)`
        g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
        g.restore()
      } else if (opzioni.modo === 'pzk') {
        const s = g.createLinearGradient(0, 0, w, h)
        s.addColorStop(0, '#160a20'); s.addColorStop(.55, '#231035'); s.addColorStop(1, '#3a1055')
        g.fillStyle = s; g.fillRect(0, 0, w, h)
        // due aloni appena accesi: lime in alto a sinistra, viola in basso a destra
        const alone = (x, y, r, col) => {
          const a = g.createRadialGradient(x, y, 0, x, y, r)
          a.addColorStop(0, col); a.addColorStop(1, 'rgba(0,0,0,0)')
          g.fillStyle = a; g.fillRect(0, 0, w, h)
        }
        alone(w * .2, h * .2, w * .55, 'rgba(204,255,0,.10)')
        alone(w * .82, h * .84, w * .5, 'rgba(157,0,255,.16)')
        // il buio si sente anche qui, ma meno: la macchia deve restare una macchia
        g.fillStyle = `rgba(3,3,6,${(opzioni.buio / 100 * .55).toFixed(3)})`
        g.fillRect(0, 0, w, h)
      } else {
        g.fillStyle = '#050408'
        g.fillRect(0, 0, w, h)
      }
      // il velo nero in più: i cavi restano un'ombra, non un disegno
      if (opzioni.velo > 0) {
        g.fillStyle = `rgba(3,3,6,${(opzioni.velo / 100).toFixed(3)})`
        g.fillRect(0, 0, w, h)
      }
      maschera(w, h)
    } catch { /* (foto a metà o canvas chiuso: si riprova al prossimo giro) */ }
  }

  // la forma: i bordi morbidi si fanno qui, non nel CSS, così si possono regolare
  function maschera(w, h) {
    const b = Math.min(100, Math.max(0, opzioni.bordo)) / 100
    g.save()
    g.globalCompositeOperation = 'destination-in'
    if (opzioni.forma === 'ellisse') {
      const dentro = 1 - b * .7 // (bordo 0: taglio netto; bordo 100: sfuma da subito)
      g.translate(w / 2, h / 2)
      g.scale(w / 2, h / 2)
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      s.addColorStop(0, 'rgba(0,0,0,1)')
      s.addColorStop(Math.min(.99, Math.max(.05, dentro)), 'rgba(0,0,0,1)')
      s.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = s
      g.fillRect(-1, -1, 2, 2)
    } else if (opzioni.forma === 'banda') {
      const fade = Math.max(.001, Math.min(.45, b * .45))
      const s = g.createLinearGradient(0, 0, 0, h)
      s.addColorStop(0, 'rgba(0,0,0,0)')
      s.addColorStop(fade, 'rgba(0,0,0,1)')
      s.addColorStop(1 - fade, 'rgba(0,0,0,1)')
      s.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = s; g.fillRect(0, 0, w, h)
      // anche i due capi della banda sfumano un poco
      const l = g.createLinearGradient(0, 0, w, 0)
      const c = Math.max(.001, Math.min(.12, b * .12))
      l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(c, 'rgba(0,0,0,1)')
      l.addColorStop(1 - c, 'rgba(0,0,0,1)'); l.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = l; g.fillRect(0, 0, w, h)
    } else {
      // piena: un filo di morbidezza sui quattro lati, quanto basta a non vedere il taglio
      const c = Math.max(.001, Math.min(.06, b * .06))
      const o = g.createLinearGradient(0, 0, 0, h)
      o.addColorStop(0, 'rgba(0,0,0,0)'); o.addColorStop(c, 'rgba(0,0,0,1)')
      o.addColorStop(1 - c, 'rgba(0,0,0,1)'); o.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = o; g.fillRect(0, 0, w, h)
      const v = g.createLinearGradient(0, 0, w, 0)
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(c, 'rgba(0,0,0,1)')
      v.addColorStop(1 - c, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = v; g.fillRect(0, 0, w, h)
    }
    g.restore()
  }

  function disegna(forza = false) {
    chiesto = false
    const b = el.getBoundingClientRect()
    if (b.width < 2 || b.height < 2) return
    const k = `${Math.round(b.left)}:${Math.round(b.top)}:${Math.round(b.width)}:${Math.round(b.height)}:${chiave}`
    if (!forza && k === disegnata) return
    disegnata = k
    // la tela è più piccola del pezzo (è tutto sfocato): 640 px bastano e non pesa
    const w = Math.max(2, Math.min(640, Math.round(b.width / 2)))
    const h = Math.max(2, Math.round(w * b.height / Math.max(1, b.width)))
    if (tela.width !== w) tela.width = w
    if (tela.height !== h) tela.height = h
    fondo(w, h, b)
  }

  let forzaProssimo = false
  function chiedi(forza = false) {
    if (forza) { disegnata = ''; forzaProssimo = true }
    if (chiesto) return
    chiesto = true
    requestAnimationFrame(() => { const f = forzaProssimo; forzaProssimo = false; disegna(f) })
  }

  // le entrate/uscite dei pezzi hanno una transizione: quando finisce, il riquadro vero è un altro
  el.addEventListener('transitionend', () => chiedi())

  return {
    el,
    aggiorna(s) { carica(s); chiedi(); setTimeout(() => chiedi(), 800) },
    muovi() { chiedi() }, // (mentre lo trascini in regia o cambia la lente)
    disegna: () => disegna(true),
  }
}

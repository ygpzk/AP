// Diretta OS, il rilevamento della prospettiva: il worker. Riceve i pixel della stanza (già piccoli) e restituisce
// righe e punti di fuga; la pagina resta liscia mentre la stanza si legge.
import { analizzaPixels } from './muri-prospettiva-nucleo.js'

self.onmessage = (e) => {
  const { id, rgba, w, h, ow, oh, opzioni } = e.data || {}
  try {
    const analisi = analizzaPixels(new Uint8ClampedArray(rgba), w, h, ow, oh, opzioni)
    self.postMessage({ id, ok: true, analisi })
  } catch (err) {
    self.postMessage({ id, ok: false, errore: String(err?.message ?? err) })
  }
}

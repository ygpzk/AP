// Diretta OS · i comandi del livello DedSec, uguali per la regia, il pezzo e il server.
// I sette del PZK//ARTS x DEDSEC (rain, static, PAL, glitch, mamosh, intercept, hex) più i tre presi dall'apertura di
// Watch Dogs 2: l'intro del ctOS 2.0 dirottata, la NetHack View e la maschera a LED. Poi HUD e ESP (il profiler).
export const DEDSEC_EFFETTI = ['off', 'intro', 'nethack', 'wrench', 'rain', 'static', 'pal', 'glitch', 'mamosh', 'intercept', 'hex', 'random']
export const DEDSEC_NOMI = {
  off: 'spento',
  intro: 'intro ctOS',
  nethack: 'NetHack',
  wrench: 'maschera LED',
  rain: 'pioggia di dati',
  static: 'blackout',
  pal: 'VHS dirottato',
  glitch: 'takeover',
  mamosh: 'datamosh',
  intercept: 'intercettazione',
  hex: 'dump esadecimale',
  random: 'a caso',
}
// «a caso» pesca fra questi (l'intro no: è una sequenza di 16 secondi che va vista dall'inizio)
export const DEDSEC_CASO = ['nethack', 'wrench', 'rain', 'static', 'pal', 'glitch', 'mamosh', 'intercept', 'hex']
export const dedsecEffetto = (v) => (DEDSEC_EFFETTI.includes(v) ? v : 'off')

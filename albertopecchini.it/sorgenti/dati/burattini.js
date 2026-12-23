import { pezzi } from './burattini-pezzi.js'

export const burattini = {
  lumaca: {
    alt: 'La chiocciola gigante africana, burattino del sito',
    parti: {
      corpo: {},
      peduncolo: { parent: 'corpo', at: [548, 52], z: -1, rest: -14, min: -20, max: 16, look: 0.3, tip: [66.8, 73.3], drag: true, k: 55, damp: 0.4, hide: { s: 0.06 } },
      peduncolo2: { parent: 'corpo', at: [606, 58], z: -1, rest: 16, min: -16, max: 20, look: 0.3, tip: [72.3, 69.5], drag: true, k: 55, damp: 0.4, hide: { s: 0.06 } },
      guscio: { parent: 'corpo', at: [285, 335], pin: [365, 554.5], z: 1, min: -5, max: 5, drag: true, k: 160 },
      stazione: { parent: 'corpo', at: [655, 488], z: 2, min: -9, max: 9, drag: true, k: 120 },
    },
  },
  airone: {
    alt: "L'airone elegante, burattino del sito",
    parti: {
      corpo: {},
      zampa: { parent: 'corpo', at: [292, 440], z: -1, min: -8, max: 8, drag: true, k: 160 },
      zampaAlzata: { parent: 'corpo', at: [322, 432], z: -1, min: -40, max: 35, drag: true, k: 70 },
      collo: { parent: 'corpo', at: [372, 238], z: 1, min: -14, max: 22, look: 0.25, tip: [105, 40], drag: true, k: 45, damp: 0.75 },
      testa: { parent: 'collo', at: [108, 42], z: 1, min: -30, max: 30, look: 0.7, tip: [318, 200], drag: true, k: 60, damp: 0.7, skin: '#e7e3da' },
      ala: { parent: 'corpo', at: [345, 262], z: 2, min: -8, max: 75, drag: true, k: 55 },
    },
  },
  gazza: {
    alt: 'La gazza furbissima, burattino del sito',
    parti: {
      corpo: {},
      coda: { parent: 'corpo', at: [300, 225], z: -1, min: -18, max: 28, drag: true, k: 110 },
      zampa: { parent: 'corpo', at: [150, 300], z: -1, min: -25, max: 25, drag: true, k: 180 },
      zampa2: { parent: 'corpo', at: [215, 305], z: -1, min: -25, max: 25, drag: true, k: 180 },
      testa: { parent: 'corpo', at: [95, 60], z: 1, min: -28, max: 22, look: 0.55, tip: [35, 176], drag: true, k: 260, skin: '#2f3440' },
      ala: { parent: 'corpo', at: [120, 110], z: 2, min: -55, max: 12, drag: true, k: 120 },
    },
  },
  vespa: {
    alt: 'La vespa cattiva ma precisa, burattino del sito',
    parti: {
      corpo: {},
      addome: { parent: 'corpo', at: [400, 110], z: -1, min: -38, max: 42, look: 0.95, tip: [345, 270], drag: true, k: 220 },
      ala2: { parent: 'corpo', at: [345, 50], z: 1, min: -30, max: 30, drag: true, k: 90 },
      ala: { parent: 'corpo', at: [330, 40], z: 2, min: -30, max: 30, drag: true, k: 90 },
      testa: { parent: 'corpo', at: [235, 95], z: 3, min: -15, max: 15, look: 0.25, tip: [0, 136], drag: true, k: 160, skin: '#f0cb2c' },
      antenna: { parent: 'testa', at: [130, 30], z: -1, rest: 49, min: -30, max: 30, drag: true, k: 70 },
      antenna2: { parent: 'testa', at: [190, 25], z: -1, rest: -47, min: -30, max: 30, drag: true, k: 70 },
    },
  },
}

export function burattino(nome) {
  const rig = burattini[nome]
  const img = pezzi[nome]?.pezzi
  if (!rig || !img) return null
  const parti = Object.entries(rig.parti).map(([id, p]) => {
    const i = img[p.img || id]
    const s = p.scala || 1
    const sc = (v) => (v ? v.map((n, k) => (k < 4 ? n * s : n)) : v)
    const eyes = i.eyes.map((e) => ({ x: e.x * s, y: e.y * s, rx: e.rx * s, ry: e.ry * s, skin: p.skin || e.skin }))
    return { id, ...p, w: i.w * s, h: i.h * s, pin: p.parent ? sc(p.pin || i.pin) : [0, 0], tip: sc(p.tip), mouth: sc(p.mouth), eyes, rest: p.rest || 0, z: p.z || 0 }
  })
  return { nome, alt: rig.alt, scena: rig.scena, parti }
}

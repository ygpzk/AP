import { pezzi } from './aragosta-pezzi.js'

export const aragosta = {
  alt: 'L’aragosta di fiume rossa con l’annaffiatoio azzurro',
  ground: 284,
  pivot: [250, 284],
  parti: {
    corpo: {},
    antenna2: { parent: 'corpo', at: [150, 62], scale: 0.8, flip: true },
    antenna: { parent: 'corpo', at: [118, 70], scale: 0.84, flip: true },
    coda: { parent: 'corpo', at: [362, 124], scale: 0.9 },
    chela: { parent: 'corpo', at: [90, 158], scale: 0.93 },
    annaffiatoio: { parent: 'chela', at: [60, 110], pin: [190, 60], scale: 0.7 },
    chela2: { parent: 'corpo', at: [205, 200], scale: 0.78 },
  },
  ordine: ['antenna2', 'antenna', 'coda', 'chela', 'chela2', 'corpo', 'annaffiatoio', 'presa'],
  presa: { pezzo: 'chela', clip: [0, 0, 118, 156] },
  spout: { tip: [21, 131], dir: [-0.72, -0.69] },
  pose: {
    dorme: { y: 0, r: 1.5, coda: 7, chela: 8, annaffiatoio: -9.5, chela2: 0, antenna: 12, antenna2: 9, lid: 1 },
    sveglia: { y: 0, r: -2, coda: -5, chela: 16, annaffiatoio: -14, chela2: 6, antenna: -4, antenna2: -7, lid: 0 },
    versa: { y: 0, r: -4, coda: 0, chela: 24, annaffiatoio: -75, chela2: 3, antenna: -2, antenna2: -5, lid: 0.1 },
    guarda: { y: 0, r: -4, coda: 2, chela: 21, annaffiatoio: -17, chela2: 2, antenna: 2, antenna2: -2, lid: 0 },
  },
  pezzi,
}

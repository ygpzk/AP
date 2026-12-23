const n = (x) => Number(x) || 0
const mezzi = (x) => Math.round(x * 2) / 2

export function conti(libro = {}) {
  const g = Object.values(libro?.g ?? {}), somma = (i) => g.reduce((s, x) => s + n(x?.[i]), 0)
  const v = (k) => n(libro?.[k])
  const giochi = somma(3) - somma(2), lavoro = v('lav') + v('pre')
  return {
    mani: somma(0), vinte: somma(1), puntato: mezzi(somma(2)), tornato: mezzi(somma(3)), giochi: mezzi(giochi),
    lavoro: mezzi(lavoro), vendite: v('ven'), spese: v('spe'), lumaca: v('lum'), morti: v('mor'), rapine: v('rap'),
    guadagnati: mezzi(giochi + lavoro + v('ven') - v('spe') + v('lum') - v('mor') + v('rap')),
    ricevuti: n(libro?.inv?.[0]), inviati: n(libro?.inv?.[1]), perGioco: libro?.g ?? {},
  }
}

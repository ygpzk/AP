const totali = (t) => Object.fromEntries([4, 5, 6, 7, 8, 9, 10].flatMap((n, i) => [[n, t[i]], [21 - n, t[i]]]))

export const REGOLE = {
  macao: {
    id: 'macao', nome: 'macao', pariDispari: true,
    totali: totali([50, 18, 14, 12, 8, 6, 6]), coppia: 8, tripla: 150, triple: 24, combinazione: 5, singolo: [1, 2, 3],
  },
  atlantic: {
    id: 'atlantic', nome: 'atlantic city', pariDispari: false,
    totali: totali([60, 30, 17, 12, 8, 6, 6]), coppia: 10, tripla: 180, triple: 30, combinazione: 5, singolo: [1, 2, 3],
  },
}

export const COMBINAZIONI = []
for (let a = 1; a <= 6; a++) for (let b = a + 1; b <= 6; b++) COMBINAZIONI.push([a, b])

export function puntate(R) {
  const p = []
  const add = (id, tipo, nome, paga, extra = {}) => p.push({ id, tipo, nome, paga, ...extra })
  add('piccolo', 'piccolo', 'piccolo, da 4 a 10', 1)
  add('grande', 'grande', 'grande, da 11 a 17', 1)
  if (R.pariDispari) { add('pari', 'pari', 'pari', 1); add('dispari', 'dispari', 'dispari', 1) }
  for (let n = 4; n <= 17; n++) add(`totale:${n}`, 'totale', `totale ${n}`, R.totali[n], { n })
  for (let n = 1; n <= 6; n++) add(`coppia:${n}`, 'coppia', `coppia di ${n}`, R.coppia, { n })
  for (let n = 1; n <= 6; n++) add(`tripla:${n}`, 'tripla', `tripla di ${n}`, R.tripla, { n })
  add('triple', 'triple', 'qualsiasi tripla', R.triple)
  for (const [a, b] of COMBINAZIONI) add(`combinazione:${a}-${b}`, 'combinazione', `combinazione ${a} e ${b}`, R.combinazione, { a, b })
  for (let n = 1; n <= 6; n++) add(`singolo:${n}`, 'singolo', `il ${n}`, R.singolo, { n })
  return p
}

export const PUNTATE = Object.fromEntries(Object.keys(REGOLE).map((k) => [k, puntate(REGOLE[k])]))
export const PER_ID = Object.fromEntries(Object.keys(REGOLE).map((k) => [k, new Map(PUNTATE[k].map((p) => [p.id, p]))]))

export function rende(p, dadi, R) {
  const [a, b, c] = dadi
  const tot = a + b + c, tripla = a === b && b === c
  const quanti = (n) => (a === n) + (b === n) + (c === n)
  switch (p.tipo) {
    case 'piccolo': return !tripla && tot <= 10 ? 2 : 0
    case 'grande': return !tripla && tot >= 11 ? 2 : 0
    case 'pari': return !tripla && tot % 2 === 0 ? 2 : 0
    case 'dispari': return !tripla && tot % 2 === 1 ? 2 : 0
    case 'totale': return tot === p.n ? R.totali[p.n] + 1 : 0
    case 'coppia': return quanti(p.n) >= 2 ? R.coppia + 1 : 0
    case 'tripla': return tripla && a === p.n ? R.tripla + 1 : 0
    case 'triple': return tripla ? R.triple + 1 : 0
    case 'combinazione': return quanti(p.a) && quanti(p.b) ? R.combinazione + 1 : 0
    case 'singolo': { const k = quanti(p.n); return k ? R.singolo[k - 1] + 1 : 0 }
  }
  throw new Error(`puntata sconosciuta: ${p.id}`)
}

export function esito(giocate, dadi, R) {
  const per = PER_ID[R.id]
  let torna = 0, puntato = 0
  const vinte = [], perse = []
  for (const [id, importo] of giocate) {
    if (!(importo > 0)) continue
    const p = per.get(id)
    if (!p) throw new Error(`puntata sconosciuta: ${id}`)
    puntato += importo
    const k = rende(p, dadi, R)
    if (k) { torna += importo * k; vinte.push({ id, torna: importo * k }) } else perse.push(id)
  }
  return { torna, puntato, netto: torna - puntato, vinte, perse }
}

export function leggi(dadi) {
  const tot = dadi[0] + dadi[1] + dadi[2]
  const tripla = dadi[0] === dadi[1] && dadi[1] === dadi[2]
  return { tot, tripla, nome: tripla ? `tripla di ${dadi[0]}` : tot <= 10 ? 'piccolo' : 'grande', pari: tot % 2 === 0 }
}

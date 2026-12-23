export const LATO = 5
export const CASELLE = LATO * LATO
export const MINE = { min: 1, max: 24, prima: 3 }
export const LIMITI = { min: 1, max: 1000 }
export const MASSIMO = 1_000_000
export const BANCO = 1

export function binomiale(n, k) {
  if (k < 0 || k > n) return 0
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return r
}

export function centesimi(m, k) {
  if (!(k >= 1 && k <= CASELLE - m)) return 0
  const a = (100 - BANCO) * binomiale(CASELLE, k), b = binomiale(CASELLE - m, k)
  return (a - (a % b)) / b
}

export function vincita(puntata, m, k) {
  const c = Math.round(puntata * 2) * centesimi(m, k)
  return Math.min(MASSIMO, (c - (c % 100)) / 200)
}

export const scriviMolt = (c) => `×${(c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const nomeCasella = (i) => `${'abcde'[i % LATO]}${Math.floor(i / LATO) + 1}`

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])
const ror = (x, n) => (x >>> n) | (x << (32 - n))
export function sha256(m) {
  const n = ((m.length + 9 + 63) >> 6) << 6
  const b = new Uint8Array(n)
  b.set(m)
  b[m.length] = 0x80
  const dv = new DataView(b.buffer)
  dv.setUint32(n - 4, m.length * 8)
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2]
      w[i] = w[i - 16] + (ror(x, 7) ^ ror(x, 18) ^ (x >>> 3)) + w[i - 7] + (ror(y, 17) ^ ror(y, 19) ^ (y >>> 10))
    }
    let [a, bb, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0
    }
    H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h
  }
  const out = new Uint8Array(32), dvo = new DataView(out.buffer)
  for (let i = 0; i < 8; i++) dvo.setUint32(i * 4, H[i])
  return out
}
const unisci = (a, b) => { const c = new Uint8Array(a.length + b.length); c.set(a); c.set(b, a.length); return c }
export function hmac(chiave, msg) {
  const k = new Uint8Array(64)
  k.set(chiave.length > 64 ? sha256(chiave) : chiave)
  return sha256(unisci(k.map((x) => x ^ 0x5c), sha256(unisci(k.map((x) => x ^ 0x36), msg))))
}

const utf8 = new TextEncoder()
const esa = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')

export function nuovoSeme(byte = 32) {
  const a = new Uint8Array(byte)
  crypto.getRandomValues(a)
  return esa(a)
}

export const impronta = (seme) => esa(sha256(utf8.encode(seme)))

export function numeri(semeBanco, semeGiocatore, giro, quanti) {
  const chiave = utf8.encode(semeBanco), out = []
  for (let cursore = 0; out.length < quanti; cursore++) {
    const b = hmac(chiave, utf8.encode(`${semeGiocatore}:${giro}:${cursore}`))
    for (let i = 0; i + 4 <= b.length && out.length < quanti; i += 4) out.push(b[i] / 256 + b[i + 1] / 256 ** 2 + b[i + 2] / 256 ** 3 + b[i + 3] / 256 ** 4)
  }
  return out
}

export function posaMine(semeBanco, semeGiocatore, giro, m) {
  const f = numeri(semeBanco, semeGiocatore, giro, CASELLE - 1)
  const libere = Array.from({ length: CASELLE }, (_, i) => i)
  return f.map((x, i) => libere.splice(Math.floor(x * (CASELLE - i)), 1)[0]).slice(0, m)
}

export class ErroreGioco extends Error {}

export class Partita {
  #mine
  constructor({ puntata, m, mine, semeBanco, semeGiocatore, giro, impronta }) {
    this.puntata = puntata
    this.m = m
    this.#mine = new Set(mine)
    this.semeBanco = semeBanco
    this.semeGiocatore = semeGiocatore
    this.giro = giro
    this.impronta = impronta
    this.scoperte = []
    this.esito = null
  }

  static nuova({ puntata, m, semeGiocatore, giro, semeBanco = nuovoSeme() }) {
    if (!Number.isInteger(m) || m < MINE.min || m > MINE.max) throw new ErroreGioco(`le mine vanno da ${MINE.min} a ${MINE.max}`)
    if (!(puntata >= LIMITI.min) || puntata > LIMITI.max || Math.round(puntata * 2) !== puntata * 2) throw new ErroreGioco(`si punta da ${LIMITI.min} a ${LIMITI.max} $pzk`)
    return new Partita({ puntata, m, mine: posaMine(semeBanco, semeGiocatore, giro, m), semeBanco, semeGiocatore, giro, impronta: impronta(semeBanco) })
  }

  get k() { return this.scoperte.length }
  get finita() { return this.esito !== null }
  get vincita() { return this.k ? vincita(this.puntata, this.m, this.k) : 0 }
  get centesimi() { return centesimi(this.m, this.k) }
  get coperte() { const s = new Set(this.scoperte); if (this.esito === 'mina') s.add(this.ultima); return Array.from({ length: CASELLE }, (_, i) => i).filter((i) => !s.has(i)) }
  mine() { if (!this.finita) throw new ErroreGioco('le mine si vedono a giro finito'); return [...this.#mine] }

  scopri(i) {
    if (this.finita) throw new ErroreGioco('il giro è finito')
    if (!Number.isInteger(i) || i < 0 || i >= CASELLE) throw new ErroreGioco('questa casella non c’è')
    if (this.scoperte.includes(i)) throw new ErroreGioco('questa casella è già scoperta')
    this.ultima = i
    if (this.#mine.has(i)) {
      this.esito = 'mina'
      return [{ t: 'mina', i }, this.#conto()]
    }
    this.scoperte.push(i)
    const ev = [{ t: 'gemma', i, k: this.k, centesimi: this.centesimi, vincita: this.vincita }]
    if (this.k === CASELLE - this.m || this.vincita >= MASSIMO) { this.esito = 'incassa'; ev.push(this.#conto()) }
    return ev
  }

  incassa() {
    if (this.finita) throw new ErroreGioco('il giro è finito')
    if (!this.k) throw new ErroreGioco('trova almeno una gemma, prima')
    this.esito = 'incassa'
    return [this.#conto()]
  }

  aCaso(rnd = Math.random) {
    const c = this.coperte
    return c[Math.floor(rnd() * c.length)]
  }

  #conto() {
    const torna = this.esito === 'incassa' ? this.vincita : 0
    return { t: 'fine', esito: this.esito, k: this.k, centesimi: this.esito === 'incassa' ? this.centesimi : 0, giocato: this.puntata, torna, mine: [...this.#mine] }
  }
}

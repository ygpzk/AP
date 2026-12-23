export class BitReader {
  constructor(buf, bitPos = 0) {
    this.buf = buf
    this.pos = bitPos
    this.end = buf.length * 8
    this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    this.scratch = new DataView(new ArrayBuffer(8))
  }

  clone(bitPos = this.pos) {
    const r = new BitReader(this.buf, bitPos)
    r.end = this.end
    return r
  }

  get byte() {
    return this.pos >>> 3
  }

  seek(bitPos) {
    this.pos = bitPos
  }

  align() {
    this.pos = (this.pos + 7) & ~7
  }

  B() {
    const p = this.pos
    if (p >= this.end) throw new RangeError('DWG: lettura oltre la fine')
    this.pos = p + 1
    return (this.buf[p >>> 3] >> (7 - (p & 7))) & 1
  }

  BB() {
    const a = this.B()
    return (a << 1) | this.B()
  }

  bits3() {
    return (this.BB() << 1) | this.B()
  }

  RC() {
    const p = this.pos
    if (p + 8 > this.end) throw new RangeError('DWG: lettura oltre la fine')
    this.pos = p + 8
    const i = p >>> 3
    const s = p & 7
    if (s === 0) return this.buf[i]
    return ((this.buf[i] << s) | (this.buf[i + 1] >> (8 - s))) & 0xff
  }

  RS() {
    const a = this.RC()
    return a | (this.RC() << 8)
  }

  RSbe() {
    const a = this.RC()
    return (a << 8) | this.RC()
  }

  RL() {
    const a = this.RS()
    return (a | (this.RS() << 16)) >>> 0
  }

  RLL() {
    const lo = this.RL()
    const hi = this.RL()
    return hi * 4294967296 + lo
  }

  RD() {
    const s = this.scratch
    for (let i = 0; i < 8; i++) s.setUint8(i, this.RC())
    return s.getFloat64(0, true)
  }

  BS() {
    switch (this.BB()) {
      case 0:
        return this.RS()
      case 1:
        return this.RC()
      case 2:
        return 0
      default:
        return 256
    }
  }

  BL() {
    switch (this.BB()) {
      case 0:
        return this.RL()
      case 1:
        return this.RC()
      case 2:
        return 0
      default:
        return 0
    }
  }

  BLL() {
    const n = this.bits3()
    let v = 0
    for (let i = 0; i < n; i++) v = v * 256 + this.RC()
    return v
  }

  BD() {
    switch (this.BB()) {
      case 0:
        return this.RD()
      case 1:
        return 1
      case 2:
        return 0
      default:
        return 0
    }
  }

  DD(def) {
    const code = this.BB()
    if (code === 0) return def
    if (code === 3) return this.RD()
    const s = this.scratch
    s.setFloat64(0, def, true)
    if (code === 2) {
      s.setUint8(4, this.RC())
      s.setUint8(5, this.RC())
    }
    s.setUint8(0, this.RC())
    s.setUint8(1, this.RC())
    s.setUint8(2, this.RC())
    s.setUint8(3, this.RC())
    return s.getFloat64(0, true)
  }

  MC() {
    let v = 0
    let shift = 0
    for (let i = 0; i < 5; i++) {
      const b = this.RC()
      if (b & 0x80) {
        v += (b & 0x7f) * 2 ** shift
        shift += 7
      } else {
        v += (b & 0x3f) * 2 ** shift
        return b & 0x40 ? -v : v
      }
    }
    return v
  }

  UMC() {
    let v = 0
    let shift = 0
    for (let i = 0; i < 5; i++) {
      const b = this.RC()
      v += (b & 0x7f) * 2 ** shift
      if (!(b & 0x80)) return v
      shift += 7
    }
    return v
  }

  MS() {
    let v = 0
    let shift = 0
    for (let i = 0; i < 3; i++) {
      const w = this.RS()
      v += (w & 0x7fff) * 2 ** shift
      if (!(w & 0x8000)) return v
      shift += 15
    }
    return v
  }

  H() {
    const b = this.RC()
    const code = b >> 4
    const n = b & 0x0f
    let v = 0
    for (let i = 0; i < n; i++) v = v * 256 + this.RC()
    return { code, value: v }
  }

  TU() {
    const n = this.BS()
    let out = ''
    for (let i = 0; i < n; i++) {
      const c = this.RS()
      if (c === 0) continue
      out += String.fromCharCode(c)
    }
    return out
  }

  TV() {
    const n = this.BS()
    let out = ''
    for (let i = 0; i < n; i++) {
      const c = this.RC()
      if (c === 0) continue
      out += String.fromCharCode(c)
    }
    return out
  }

  BE() {
    if (this.B()) return [0, 0, 1]
    return [this.BD(), this.BD(), this.BD()]
  }

  BT() {
    if (this.B()) return 0
    return this.BD()
  }

  P2RD() {
    return [this.RD(), this.RD()]
  }

  P3BD() {
    return [this.BD(), this.BD(), this.BD()]
  }

  P2DD(def) {
    return [this.DD(def[0]), this.DD(def[1])]
  }

  P3DD(def) {
    return [this.DD(def[0]), this.DD(def[1]), this.DD(def[2])]
  }
}

export function resolveHandle(h, own) {
  switch (h.code) {
    case 6:
      return own + 1
    case 8:
      return own - 1
    case 10:
      return own + h.value
    case 12:
      return own - h.value
    default:
      return h.value
  }
}

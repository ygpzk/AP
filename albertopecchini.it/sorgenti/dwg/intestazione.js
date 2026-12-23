import { BitReader } from './lettura.js'

const MAGIC = 412148564080.0

const DEFAULTS = { ltscale: 1, pdmode: 0, pdsize: 0, celtscale: 1 }

export function readHeaderVars(data, version) {
  const out = { ...DEFAULTS }
  try {
    const r = new BitReader(data, 16 * 8)
    let found = -1
    for (let p = 20 * 8; p < 64 * 8; p++) {
      r.seek(p)
      if (r.RD() === MAGIC) {
        found = p
        break
      }
    }
    if (found < 0) return out
    r.seek(found - 2)
    for (let i = 0; i < 4; i++) r.BD()
    r.BL()
    r.BL()
    if (version < 2000) r.BS()
    const nB = version < 2000 ? 11 : 9
    for (let i = 0; i < nB; i++) r.B()
    if (version >= 2004) r.B()
    for (let i = 0; i < 4; i++) r.B()
    if (version < 2000) {
      r.B()
      r.B()
    }
    r.B()
    r.B()
    if (version < 2000) r.B()
    r.B()
    r.B()
    r.B()
    if (version < 2000) r.B()
    r.B()
    r.B()
    r.BS()
    if (version < 2000) r.BS()
    r.BS()
    r.BS()
    r.BS()
    r.BS()
    r.BS()
    if (version < 2000) r.BS()
    r.BS()
    if (version < 2000) r.BS()
    out.pdmode = r.BS()
    if (version < 2000) r.BS()
    if (version >= 2004) {
      r.BL()
      r.BL()
      r.BL()
    }
    for (let i = 0; i < 5; i++) r.BS()
    for (let i = 0; i < 14; i++) r.BS()
    out.ltscale = r.BD()
    r.BD()
    r.BD()
    r.BD()
    r.BD()
    r.BD()
    r.BD()
    out.pdsize = r.BD()
    r.BD()
    for (let i = 0; i < 5; i++) r.BD()
    for (let i = 0; i < 4; i++) r.BD()
    r.BD()
    r.BD()
    out.celtscale = r.BD()
    if (!(out.ltscale > 0 && out.ltscale < 1e6)) out.ltscale = 1
    if (!(out.celtscale > 0 && out.celtscale < 1e6)) out.celtscale = 1
    if (!Number.isFinite(out.pdsize)) out.pdsize = 0
    if (!(out.pdmode >= 0 && out.pdmode < 128)) out.pdmode = 0
  } catch {
    return { ...DEFAULTS }
  }
  return out
}

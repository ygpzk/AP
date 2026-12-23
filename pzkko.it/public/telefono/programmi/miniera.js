import { fmt, fmtCorto } from '../../giochi/pzk.js'

const pct = (x) => `${x > 0 ? '+' : ''}${(Math.round(x * 1000) / 10).toLocaleString('it-IT')} %`
export const perOra = (n) => `${fmtCorto(Math.round(n * 10) / 10)} $pzk/ora`
export const montatoDi = (m, cat) => { const v = m[cat]; return v ? (typeof v === 'string' ? { id: v, n: 1 } : v) : null }

export function statsTesto(p) {
  const s = p.stats ?? {}
  const pz = (x) => pct(x / 100 > 1 ? x / 100 : x)
  switch (p.cat) {
    case 'tavolo': return `${s.posti === 1 ? 'uno schermo' : `${s.posti} schermi`} · case fino a «${s.caseMax}» · comfort ${pz(s.comfort ?? 0)}`
    case 'sedia': return `comfort ${pz(s.comfort ?? 0)}`
    case 'case': return `${s.slotGpu === 1 ? 'una gpu' : `${s.slotGpu} gpu`} (fino a ${s.gpuMax}) · ${s.slotVentole === 1 ? 'una ventola' : `${s.slotVentole} ventole`} · ${fmt(s.raffreddamento ?? 0)} W`
    case 'cpu': case 'gpu': return `hash ${fmtCorto(s.hash ?? 0)} · ${fmt(s.calore ?? 0)} W`
    case 'ventole': return `${fmt(s.raffreddamento ?? 0)} W l’una`
    case 'memoria': return `tiene ${fmt(s.ore ?? 0)} ore · ${pz(s.bonus ?? 0)}`
    case 'schermo': return `${pz(s.bonus ?? 0)} per schermo`
    default: return `${pz(s.bonus ?? 0)}`
  }
}

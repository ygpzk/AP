import * as pzk from '../../giochi/pzk.js'

export const MAX = 50000, COSTO = 2000, DURATA = 10 * 60_000
export const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
export const ora = (t) => new Date(t).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })
export const quando = (t) => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const pct = (a, b) => `${(Math.round((1000 * a) / b) / 10).toLocaleString('it-IT')} %`

export function stato() {
  const sp = pzk.sporchi(), pu = pzk.puliti(), lav = pzk.lavaggio(), gira = !!lav && lav.fino > Date.now()
  return { sp, pu, lav, gira, pronto: !!lav && !gira, dentro: pzk.inGalera(), max: Math.min(MAX, sp), pulizia: pzk.conto()?.pulizia ?? null }
}
export function dopo(q, sp, pu) {
  const restano = sp - q
  return { restano, ancora: Math.ceil(restano / MAX), puliti: pu - COSTO + q, guadagno: q - COSTO, commissione: pct(COSTO, q) }
}
export const STORIA = { rapina: ['rapina alla cassa', 'sporchi in più', ''], lavatrice: ['commissione della lavatrice', 'puliti', 'meno'], lavati: ['lavaggio finito', 'ora puliti', 'piu'], puliti: ['puliti dal tempo (96 giorni)', 'ora puliti', 'piu'] }
export const storia = (c) => (c?.mosse ?? []).filter((x) => STORIA[x.tipo]).reverse()

export const lava = (q) => pzk.lava(q)
export async function ritira() {
  const n = pzk.lavaggio()?.n ?? 0
  const d = await pzk.sincronizza()
  return d.ok ? { ok: true, n } : { ok: false, errore: d.errore }
}

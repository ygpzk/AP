export const DOVE = { pesca: ['chat', 'pesca'], caccia: ['chat', 'caccia'], scava: ['chat', 'scava'], comandi: ['chat', 'aiuto'], guadagna: ['chat', 'lavora'], vinci: ['chat', 'slot 20'], compra: ['negozio'], quiz: ['quiz'], lavora: ['chat', 'lavora'], missione: ['missioni'] }

export function aMezzanotte() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(new Date())
  const v = (t) => Number(p.find((x) => x.type === t).value)
  const s = 86400 - ((v('hour') % 24) * 3600 + v('minute') * 60 + v('second'))
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`
}

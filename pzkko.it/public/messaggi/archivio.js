import * as pzk from '../giochi/pzk.js'

const API = '/api/giocatori/'
const cache = new Map()
let versione = null

async function leggi(q, ttl = 10_000) {
  const v = pzk.conto()?.agg ?? 0
  if (v !== versione) { cache.clear(); versione = v }
  const c = cache.get(q)
  if (c && Date.now() - c.t < ttl) return c.d
  try {
    const d = await (await fetch(`${API}?${q}${v ? `&v=${v}` : ''}`, { signal: AbortSignal.timeout?.(25_000) })).json()
    if (d?.ok) cache.set(q, { t: Date.now(), d })
    return d ?? { ok: false }
  } catch { return { ok: false, errore: 'il server non risponde' } }
}

export const METRICHE = {
  pzk: ['$pzk liberi', 'pzk', 'pzk'], xp: ['esperienza', 'xp', 'xp'], liv: ['livello', 'livello', 'livello'], guadagnati: ['guadagnati in tutto', 'pzk', 'banconota'], vinti: ['vinti ai giochi', 'pzk', 'sette'],
  pescati: ['pescati', 'n', 'canna'], cacciati: ['cacciati', 'n', 'fionda'], scavati: ['scavati', 'n', 'pala'], morti: ['morti', 'n', 'teschio'], comandi: ['comandi scritti', 'n', 'telefono'],
  quiz: ['risposte giuste ai quiz', 'n', 'quiz'], sfide: ['sfide fatte', 'n', 'fulmine'], missioni: ['side quest fatte', 'n', 'chiave-vecchia'], serie: ['serie di giorni', 'n', 'fuoco'], acquisti: ['pezzi comprati', 'n', 'sacco'],
  vecchiaia: ['giorni di vita', 'n', 'clessidra'], eur: ['EUR€', 'eur', 'eur'], persi: ['persi ai giochi', 'pzk', 'no'],
  giri: ['mani ai giochi', 'n', 'carte'],
}
export const postoTesto = (x) => `${x.pos}°${x.pari ? ' pari' : ''}`
export const valoreHtml = (metrica, v) => { const t = METRICHE[metrica]?.[1]; const n = t === 'eur' ? Number(v).toLocaleString('it-IT') : pzk.fmtCorto(Number(v)); return t === 'pzk' ? `<span class="pzk">${n} $pzk</span>` : t === 'eur' ? `<span class="eur">EUR€ ${n}</span>` : n }

export const top = (metrica, n = 10) => leggi(`top=${encodeURIComponent(metrica)}&n=${n}`)
export const cerca = (testo) => leggi(`cerca=${encodeURIComponent(testo)}`)
export const profilo = (ind) => leggi(`ind=${encodeURIComponent(ind)}`)
export const statistiche = () => leggi('stats=1')
export const notizie = () => leggi('notizie=1')

export async function io(vicini = null) {
  const token = pzk.token()
  if (!token) return { ok: false, errore: 'serve un conto: crealo nell’app account' }
  try {
    const d = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, ...(vicini && { vicini }) }), signal: AbortSignal.timeout?.(25_000) })).json()
    return d ?? { ok: false }
  } catch { return { ok: false, errore: 'il server non risponde' } }
}
export const dimentica = () => cache.clear()

export function testoNotizia(n) {
  const chi = `<b>${n.nome}</b>`
  const D = n.dato
  switch (n.tipo) {
    case 'livello': return { icona: 'livello', html: `${chi} è salito al livello <b>${D}</b>` }
    case 'leggenda': return { icona: D, html: `${chi} ha preso <b>${{ 'carpa-oro': 'la carpa d’oro dei Gonzaga', drago: 'il drago del Mincio', tesoro: 'il tesoro dei Gonzaga' }[D] ?? D}</b>` }
    case 'vincita': return { icona: 'sette', html: `${chi} ha vinto <span class="pzk">${pzk.fmt(Number(D))} $pzk</span> ai giochi` }
    case 'mestiere': return { icona: D, html: `${chi} ora fa il mestiere: <b>${D}</b>` }
    case 'sfide': return { icona: 'fulmine', html: `${chi} ha fatto <b>${D}</b> sfide giornaliere` }
    case 'missione': return { icona: 'chiave-vecchia', html: `${chi} ha finito la side quest numero <b>${D}</b>` }
    case 'quiz': return { icona: 'quiz', html: `${chi} ha azzeccato <b>${D}</b> domande di fila ai quiz` }
    case 'serie': return { icona: 'fuoco', html: `${chi} è a <b>${D}</b> giorni di fila` }
    case 'nuovo': return { icona: 'bot-ride', html: `${chi} è arrivato in banca` }
    case 'rapina': return { icona: 'lucchettone', html: `${chi} e la sua banda (${D?.n ?? 2}) hanno rapinato la cassa di pzk: <span class="pzk">${pzk.fmt(Number(D?.bottino ?? 0))} $pzk</span> sporchi` }
    case 'retata': return { icona: 'sirena', html: `${chi} e la sua banda (${D?.n ?? 2}) presi con le mani nella cassa: sei ore di galera` }
    case 'lumaca': {
      const p = Number(D?.pct) || 0, titolo = String(D?.titolo ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
      return { icona: p < 0 ? 'bot-triste' : 'bot-ricco', html: `la lumachina di ${chi}: <b>${titolo}</b> (${p < 0 ? '−' : '+'}${Math.abs(p).toLocaleString('it-IT', { maximumFractionDigits: 2 })} % dei $pzk)` }
    }
    default: return { icona: 'bot', html: `${chi}: ${n.tipo}` }
  }
}

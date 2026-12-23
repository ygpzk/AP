import { COLORI, UFFICIO } from './testi.js'
import { FOGLI_CHAT } from './icone.js'

export const normalizza = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[’']/g, '\'').replace(/\s+/g, ' ').trim()
function mescola(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
export const aspetta = (ms) => new Promise((r) => setTimeout(r, ms))
const nomeDi = (id) => String(id).replaceAll('-', ' ')
const secondi = (ms) => Math.round(ms / 1000)

export function prepara(ctx) {
  ctx.caricaIcone?.(['chat-attrezzi', 'chat-pesci', 'chat-animali', 'chat-slot'].flatMap((f) => FOGLI_CHAT[f]), 32)
  ctx.caricaIcone?.([...FOGLI_CHAT['chat-slot'], ...FOGLI_CHAT['chat-ufficio']], 16)
}

async function componi(ctx, s, e, pezzi, ms, { fino = pezzi.length, conferma = false, riusa = false, cancella = true, scritta = false, come = (v) => v.join(' ') } = {}) {
  const messi = []
  const valori = () => messi.map((i) => pezzi[i].v)
  const vista = () => ({ ...e, d: `${e.d}\n› <b>${come(valori()) || '…'}</b>` })
  const idDi = (i) => pezzi[i].id ?? `p${i}`
  ctx.aggiorna(s, vista())
  const ferma = ctx.tempo(s, ms)
  const tasti = [...pezzi.map((p, i) => ({ id: idDi(i), eti: p.eti ?? String(p.v), stile: 'nero' })), ...(cancella ? [{ id: 'via', eti: '⌫' }] : []), ...(conferma ? [{ id: 'fatto', eti: '✓' }] : [])]
  const premuti = ctx.scegli(s, tasti, ms, { onPremuto(id, b, riga) {
    if (id === 'fatto') return messi.length ? { v: valori() } : 'continua'
    if (id === 'via') {
      const i = messi.pop()
      const t = i !== undefined && !riusa ? riga.querySelector(`[data-id="${idDi(i)}"]`) : null
      if (t) { t.disabled = false; t.classList.remove('usato') }
    } else {
      messi.push(pezzi.findIndex((_, i) => idDi(i) === id))
      if (!riusa) { b.disabled = true; b.classList.add('usato') }
    }
    ctx.aggiorna(s, vista())
    return !conferma && messi.length >= fino ? { v: valori() } : 'continua'
  } })
  const scritto = scritta ? ctx.scrivi(ms, { segnaposto: 'o scrivila' }).then((t) => (t == null ? null : { t })) : new Promise(() => {})
  const r = await Promise.race([premuti, scritto])
  ferma()
  ctx.smetti(s)
  return r == null ? null : r.t ?? r.v
}
async function testo(ctx, s, e, pezzi, ms, unisci, opz = {}) {
  const r = await componi(ctx, s, e, pezzi.map((v) => ({ v })), ms, { scritta: true, come: (v) => v.join(unisci), ...opz })
  return Array.isArray(r) ? r.join(unisci) : r
}

export const MINIGIOCHI = {
  async riscrivi(ctx, p) {
    const e = { colore: 'blu', t: 'riscrivi la frase', d: `rimetti in fila le parole, in ${secondi(p.ms)} secondi:\n<b>${p.frase}</b>` }
    const s = ctx.dì(e)
    await ctx.inVista(s)
    return testo(ctx, s, e, mescola(p.frase.split(' ')), p.ms, ' ')
  },
  async anagramma(ctx, p) {
    const e = { colore: 'blu', t: 'anagramma', d: `che parola è <b>${p.lettere}</b>? premi le lettere nell’ordine giusto. ${secondi(p.ms)} secondi.` }
    const s = ctx.dì(e)
    await ctx.inVista(s)
    return testo(ctx, s, e, [...p.lettere], p.ms, '')
  },
  async memoria(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: 'memoria', d: `ricorda queste cinque, nell’ordine (${secondi(p.mostra)} secondi):\n<b>${p.parole.join(' · ')}</b>` })
    await ctx.inVista(s)
    await aspetta(p.mostra)
    return testo(ctx, s, { colore: 'blu', t: 'memoria', d: `adesso premile nell’ordine di prima. ${secondi(p.ms)} secondi.` }, mescola(p.parole), p.ms, ' ')
  },
  async colori(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: 'i colori', d: `ricorda il colore di ogni parola (${secondi(p.mostra)} secondi):\n${p.parole.map((w, i) => `<b>${w}</b> → ${p.colori[i][0]}`).join('\n')}` })
    await ctx.inVista(s)
    await aspetta(p.mostra)
    ctx.aggiorna(s, { colore: 'blu', t: 'i colori', d: `di che colore era <b>${p.parole[p.k]}</b>?` })
    const ferma = ctx.tempo(s, p.ms)
    const r = await ctx.scegli(s, mescola(COLORI).map(([n]) => ({ id: n, eti: n, stile: 'nero' })), p.ms)
    ferma()
    return r
  },
  async icona(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: 'occhio', d: `guarda bene, ${secondi(p.mostra)} secondi: <b>${nomeDi(p.giusta)}</b>`, icone: [p.giusta], lato: 32 })
    await ctx.inVista(s)
    await aspetta(p.mostra)
    ctx.aggiorna(s, { colore: 'blu', t: 'occhio', d: 'qual era?' })
    const ferma = ctx.tempo(s, p.ms)
    const r = await ctx.scegli(s, p.scelte.map((i) => ({ id: i, eti: nomeDi(i), stile: 'nero' })), p.ms)
    ferma()
    return r
  },
  async calcio(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: 'rigore', d: 'dove tiri? Il portiere si butta da una parte.' })
    const ferma = ctx.tempo(s, p.ms)
    const r = await ctx.scegli(s, ['sinistra', 'centro', 'destra'].map((d) => ({ id: d, eti: d, stile: 'nero' })), p.ms)
    ferma()
    return r
  },
  async contrario(ctx, p) {
    const e = { colore: 'blu', t: 'al contrario', d: `questa parola è scritta al contrario: <b>${p.rovescia}</b>. Premi le lettere dall’ultima alla prima. ${secondi(p.ms)} secondi.` }
    const s = ctx.dì(e)
    await ctx.inVista(s)
    return testo(ctx, s, e, [...p.rovescia], p.ms, '')
  },
  async veloce(ctx, p) {
    const s = ctx.dì({ colore: 'blu', av: 'bot-pensa', t: 'pronti…', d: 'appena compare la parola, premila (o riscrivila).' })
    await ctx.inVista(s)
    await aspetta(p.ritardo)
    ctx.aggiorna(s, { colore: 'ambra', av: 'bot-arrabbiato', t: 'VIA!', d: `<b>${p.parola}</b>` })
    const ferma = ctx.tempo(s, p.ms)
    const r = await ctx.scrivi(p.ms, { segnaposto: p.parola })
    ferma()
    return r
  },
  async conti(ctx, p) {
    const e = { colore: 'blu', t: 'conti', d: `quanto fa <b>${p.testo}</b>? premi le cifre, poi ✓. ${secondi(p.ms)} secondi.` }
    const s = ctx.dì(e)
    await ctx.inVista(s)
    return testo(ctx, s, e, [...'0123456789-'], p.ms, '', { riusa: true, conferma: true })
  },
  async ordine(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: 'l’ordinazione', d: `il cliente vuole, in quest’ordine (${secondi(p.mostra)} secondi):\n<b>${p.seq.map(nomeDi).join(' → ')}</b>`, icone: p.seq })
    await ctx.inVista(s)
    await aspetta(p.mostra)
    return componi(ctx, s, { colore: 'blu', t: 'l’ordinazione', d: `premi le ${p.seq.length} cose nello stesso ordine.` }, p.voci.map((v) => ({ v, eti: nomeDi(v) })), p.ms, { fino: p.seq.length, come: (v) => v.map(nomeDi).join(' → ') })
  },
  async strada(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: 'la consegna', d: `la strada, ${secondi(p.mostra)} secondi:\n<b>${p.seq.join(' → ')}</b>` })
    await ctx.inVista(s)
    await aspetta(p.mostra)
    return componi(ctx, s, { colore: 'blu', t: 'la consegna', d: `rifai le ${p.seq.length} svolte, in ordine.` }, ['sinistra', 'dritto', 'destra'].map((v) => ({ v, id: v })), p.ms, { fino: p.seq.length, riusa: true, cancella: false, come: (v) => v.join(' → ') })
  },
  async quiz(ctx, p) {
    const s = ctx.dì({ colore: 'blu', t: `:quiz: quiz ${['', 'facile', 'medio', 'difficile'][p.diff]}`, d: p.domanda })
    const ferma = ctx.tempo(s, p.ms)
    const r = await ctx.scegli(s, p.risposte.map((x) => ({ id: x, eti: x, stile: 'nero' })), p.ms)
    ferma()
    return r
  },
  async nastro(ctx, p) {
    const MAX = p.max, N = p.n, FINESTRA = p.finestra
    const PASSO = 900
    const tasche = []
    const titolo = ':sacco: il nastro dei cestini'
    const inTasca = () => `in tasca ${tasche.length}/${MAX}${tasche.length ? ': ' + tasche.map((x) => nomeDi(x.id)).join(', ') : ''}`
    const s = ctx.dì({ colore: 'blu', t: titolo, d: `passano ${N} cose, un secondo l’una: → la tieni, ← la butti. In tasca ne stanno ${MAX}.` })
    await ctx.inVista(s)
    await aspetta(1500)
    const manda = async (i, tieni) => { for (let k = 0; ; k++) { const r = await ctx.fai('chat.nastro', { i, tieni }); if (r.ok || !r.presto || k >= 5) return r; await aspetta(150) } }
    let r = await ctx.fai('chat.nastro', {})
    while (r.ok && !r.esito.fine) {
      const { i, id } = r.esito, da = Date.now()
      const x = UFFICIO.find((y) => y.id === id) ?? { id, nome: id, vale: 0 }
      const pieno = tasche.length >= MAX
      const nome = x.nome.replace(/^(un’|un |una |uno |delle |degli |dei )/i, '')
      ctx.aggiorna(s, { colore: x.sospetto ? 'ambra' : 'blu', t: `${titolo} · ${i + 1}/${N}`, d: `<b>${nome}</b> · ${x.sospetto ? '⚠ roba che scotta' : `vale ${x.vale}`}${pieno ? ' · tasche piene' : ''}`, icone: [x.id], pie: inTasca(), senzaTasti: true })
      const ferma = ctx.tempo(s, FINESTRA)
      const v = pieno ? (await aspetta(FINESTRA), null) : await ctx.scegli(s, [{ id: 'sinistra', eti: 'butta', stile: 'nero' }, { id: 'destra', eti: 'tieni' }], FINESTRA)
      ferma()
      const manca = PASSO - (Date.now() - da)
      if (manca > 0) await aspetta(manca)
      r = await manda(i, v === 'destra')
      if (r.ok && r.esito.tenuto) tasche.push(x)
    }
    ctx.aggiorna(s, { colore: 'blu', t: titolo, d: r.ok ? 'il nastro è finito.' : 'il nastro si è fermato.', icone: tasche.map((x) => x.id), pie: inTasca(), senzaTasti: true })
    return r
  },
}

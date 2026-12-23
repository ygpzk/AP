import * as zaino from '../zaino.js'

export function salutoIniziale(ctx) {
  const pronto = zaino.manca('giornaliero') === 0
  ctx.dì({ av: 'bot-occhiolino', t: 'ciao, sono pzk', d: `la chiocciola della banca. Qui si parla a comandi: ← → scelgono un tasto, OK lo preme, oppure scrivi tu.${pronto ? `\n:regalo: Hai il premio del giorno da riscuotere.` : ''}${ctx.pzk.conto() ? '' : '\nSei nella sessione: i $pzk e lo zaino non si salvano. Entra nel wallet per tenerli.'}`,
    azioni: [...(pronto ? [['giornaliero', ':regalo: riscuoti il premio', 'oro']] : []), ['aiuto', ':quiz: cosa posso fare?']] })
}

const EVENTI = {
  async banconota(ctx, v) {
    const s = ctx.dì({ colore: 'oro', av: 'bot-occhiolino', t: ':banconota: una banconota vola dalla finestra!', d: `scrivi <b>${v.parola}</b> prima che se la porti il vento.` })
    const ferma = ctx.tempo(s, v.ms)
    await ctx.inVista(s)
    const r = await ctx.scrivi(v.ms, { segnaposto: v.parola })
    ferma()
    const e = await risposta(ctx, r)
    if (e?.ok) ctx.aggiorna(s, { colore: 'oro', av: 'bot-ride', t: ':banconota: presa!', d: `${ctx.pzkHtml(e.n)} in tasca.` })
    else ctx.aggiorna(s, { colore: 'grigio', av: 'bot-triste', t: ':banconota: volata via', d: r === null || r.trim().toUpperCase() === v.parola ? 'troppo lento.' : `dovevi scrivere ${v.parola}.` })
  },
  async quiz(ctx, v) {
    const s = ctx.dì({ colore: 'blu', av: 'bot-pensa', t: ':quiz: quiz lampo', d: v.domanda })
    const ferma = ctx.tempo(s, v.ms)
    const r = await ctx.scegli(s, v.risposte.map((x) => ({ id: x, eti: x, stile: 'nero' })), v.ms)
    ferma()
    const e = await risposta(ctx, r)
    if (e?.ok) ctx.aggiorna(s, { colore: 'oro', av: 'bot-ride', t: ':quiz: giusto!', d: `${v.domanda}\n<b>${e.giusta}</b>: ${ctx.pzkHtml(e.n)}.` })
    else ctx.aggiorna(s, { colore: 'grigio', av: 'bot-triste', t: ':quiz: no', d: e ? `era <b>${e.giusta}</b>.` : 'niente.' })
  },
  async moneta(ctx, v) {
    const s = ctx.dì({ colore: 'ambra', av: 'bot-occhiolino', t: ':testa: ti sfido', d: 'testa o croce, gratis: se indovini ti do qualcosa.' })
    const r = await ctx.scegli(s, [{ id: 'testa', eti: ':testa: testa' }, { id: 'croce', eti: ':croce: croce' }], v.ms)
    if (!r) { await risposta(ctx, null); return ctx.aggiorna(s, { colore: 'grigio', av: 'bot-triste', d: 'niente? Peggio per te.' }) }
    const e = await risposta(ctx, r)
    if (!e?.uscito) return ctx.aggiorna(s, { colore: 'grigio', av: 'bot-triste', d: 'troppo tardi: la moneta è rotolata via.' })
    if (e.ok) ctx.aggiorna(s, { colore: 'oro', av: 'bot-ride', t: `:${e.uscito}: ${e.uscito}!`, d: `indovinato: ${ctx.pzkHtml(e.n)}.` })
    else ctx.aggiorna(s, { colore: 'grigio', av: 'bot-ride', t: `:${e.uscito}: ${e.uscito}`, d: 'niente, ma non ti è costato niente.' })
  },
  async nutria(ctx, v) {
    const s = ctx.dì({ colore: 'rosso', av: 'bot-arrabbiato', t: ':nutria: una nutria!', d: `ti sta rubando :${v.id}: dallo zaino. Scrivi <b>SCIÒ</b>!` })
    const ferma = ctx.tempo(s, v.ms)
    await ctx.inVista(s)
    const r = await ctx.scrivi(v.ms, { segnaposto: 'SCIÒ' })
    ferma()
    const e = await risposta(ctx, r)
    if (e?.ok) ctx.aggiorna(s, { av: 'bot-ride', t: ':nutria: scappata', d: 'la nutria molla tutto e si tuffa nel Mincio.' })
    else ctx.aggiorna(s, { colore: 'rosso', av: 'bot-triste', t: ':nutria: fregato', d: `la nutria si è portata via :${v.id}: ${v.nome ?? v.id}.` })
  },
  async verofalso(ctx, v) {
    const s = ctx.dì({ colore: 'blu', av: 'bot-pensa', t: ':quiz: vero o falso?', d: v.testo })
    const ferma = ctx.tempo(s, v.ms)
    const scelta = await ctx.scegli(s, [{ id: 'vero', eti: 'vero', stile: 'nero' }, { id: 'falso', eti: 'falso', stile: 'nero' }], v.ms)
    ferma()
    const e = await risposta(ctx, scelta)
    const nota = e?.nota ? `\n<small>${e.nota}</small>` : ''
    if (e?.ok) ctx.aggiorna(s, { colore: 'oro', av: 'bot-ride', t: ':quiz: giusto!', d: `${v.testo}\n<b>${e.giusta}</b>: ${ctx.pzkHtml(e.n)}.${nota}` })
    else ctx.aggiorna(s, { colore: 'grigio', av: 'bot-triste', t: ':quiz: no', d: e ? `era <b>${e.giusta}</b>.${nota}` : 'niente.' })
  },
}
async function risposta(ctx, r) {
  const x = await ctx.fai('chat.evento', { risposta: r ?? null })
  return x.ok ? x.esito : null
}

export async function eventoCasuale(ctx, ev) {
  if (!ev || !EVENTI[ev.tipo]) return
  await ctx.dormi(500)
  const a = await ctx.fai('chat.evento', {})
  if (!a.ok) return
  await EVENTI[a.esito.tipo]?.(ctx, a.esito)
}

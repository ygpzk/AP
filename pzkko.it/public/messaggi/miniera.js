import * as pzk from '../giochi/pzk.js'
import * as zaino from './zaino.js'
import { CATEGORIE, PEZZI, PER_ID, PRONTI as PRONTI_DATI, PRONTO_PER_ID } from './miniera-dati.mjs'

export { CATEGORIE }
export const COSTANTE = 0.25
export const SOGLIA = 80
const CALDO = 75
const AMBIENTE = 30, GRADI = 45, MASSIMA = 110
const CALO = 0.02, EFF_MIN = 0.4
const DISSIPATORE = { stock: 0, torre: 25, liquido: 60 }
const SENZA_CASE = 60
const FORME = ['mini', 'medio', 'grande', 'aperto']
const LUNGHE = ['corta', 'media', 'lunga']
const PLURALE = { corta: 'corte', media: 'medie', lunga: 'lunghe' }
const AMMESSE = { corta: 'solo schede corte', media: 'schede corte o medie', lunga: 'schede di tutte le lunghezze' }
const ORA = 3_600_000
const PER_CAT = Object.fromEntries(CATEGORIE.map((k) => [k.id, k]))
const fmt = (n) => pzk.fmt(n)
const quante = (n, uno, tanti) => (n === 1 ? uno : tanti.replace('#', fmt(n)))

export const catalogo = (cat) => (cat ? PEZZI.filter((x) => x.cat === cat).sort((a, b) => a.livello - b.livello || a.prezzo - b.prezzo) : PEZZI)
export const pezzo = (id) => PER_ID[id] ?? null

function posto(montati, cat) {
  const v = montati?.[cat]
  const id = typeof v === 'string' ? v : v?.id
  const x = PER_ID[id]
  if (!x || x.cat !== cat) return null
  return { id, x, n: PER_CAT[cat].multipla ? Math.max(1, Math.floor(typeof v === 'object' ? v.n : 1) || 1) : 1 }
}
const scritto = (cat, id, n) => (PER_CAT[cat].multipla ? { id, n } : id)
const postiSchermi = (m) => posto(m, 'tavolo')?.x.stats.posti ?? 1

function leggi() {
  const s = zaino.minieraStato()
  return { posseduti: { ...(s.posseduti ?? {}) }, montati: { ...(s.montati ?? {}) }, dal: Number(s.dal) || 0, acc: Number(s.acc) || 0 }
}
export const stato = () => leggi()
export function ascolta(fn) {
  let prima = JSON.stringify(zaino.minieraStato())
  return zaino.ascolta(() => {
    const ora = JSON.stringify(zaino.minieraStato())
    if (ora === prima) return
    prima = ora
    fn(leggi())
  })
}

function incastri(m, cat = null) {
  const out = []
  const t = posto(m, 'tavolo'), c = posto(m, 'case'), g = posto(m, 'gpu'), v = posto(m, 'ventole'), sc = posto(m, 'schermo')
  if (t && c && FORME.indexOf(c.x.vista.forma) > FORME.indexOf(t.x.stats.caseMax)) {
    out.push(cat === 'tavolo'
      ? `su questo tavolo il tuo case non ci sta: è ${c.x.vista.forma}, e qui ci sta al massimo un case ${t.x.stats.caseMax}. Prima monta un case più piccolo`
      : `un case ${c.x.vista.forma} su questo tavolo non ci sta: regge al massimo un case ${t.x.stats.caseMax}`)
  }
  if (g) {
    const l = g.x.vista.lunghezza
    if (!c) out.push('prima il case: le schede video vanno dentro')
    else if (LUNGHE.indexOf(l) > LUNGHE.indexOf(c.x.stats.gpuMax)) {
      out.push(cat === 'case'
        ? `in questo case le tue schede video non ci stanno: sono ${PLURALE[l]}, e lì dentro ${AMMESSE[c.x.stats.gpuMax]}. Prima smontale`
        : `la ${g.x.nome} è ${l}: in un case ${c.x.vista.forma} non ci sta (lì dentro ${AMMESSE[c.x.stats.gpuMax]})`)
    } else if (g.n > c.x.stats.slotGpu) out.push(quante(c.x.stats.slotGpu, 'in questo case ci sta una scheda video sola', `in questo case ci stanno # schede video, non ${fmt(g.n)}`))
  }
  if (v) {
    if (!c) out.push('prima il case: le ventole vanno dentro')
    else if (v.n > c.x.stats.slotVentole) out.push(quante(c.x.stats.slotVentole, 'in questo case ci sta una ventola sola', `in questo case ci stanno # ventole, non ${fmt(v.n)}`))
  }
  if (sc && sc.n > postiSchermi(m)) out.push(!t ? 'senza tavolo ci sta uno schermo solo, per terra' : quante(t.x.stats.posti, 'su questo tavolo ci sta uno schermo solo', `su questo tavolo ci stanno # schermi, non ${fmt(sc.n)}`))
  return out
}
function adatta(m) {
  const out = []
  const c = posto(m, 'case')
  for (const [cat, max, cosa] of [['gpu', c?.x.stats.slotGpu ?? 0, 'schede video'], ['ventole', c?.x.stats.slotVentole ?? 0, 'ventole'], ['schermo', postiSchermi(m), 'schermi']]) {
    const p = posto(m, cat)
    if (!p || p.n <= max) continue
    if (max <= 0) { delete m[cat]; out.push(`${cosa}: smontate, senza case non stanno da nessuna parte`) }
    else { m[cat] = { id: p.id, n: max }; out.push(`${cosa}: ne restano montat${cat === 'schermo' ? 'i' : 'e'} ${fmt(max)} su ${fmt(p.n)}, di più non ce ne stanno`) }
  }
  return out
}
export function compatibile(cat, id, n = 1) {
  const x = PER_ID[id]
  if (!x || x.cat !== cat || !PER_CAT[cat]) return { ok: false, errore: 'questo pezzo non va lì' }
  const m = { ...leggi().montati, [cat]: scritto(cat, id, Math.max(1, Math.floor(n) || 1)) }
  if (cat === 'case' || cat === 'tavolo') adatta(m)
  const e = incastri(m, cat)
  return e.length ? { ok: false, errore: e[0] } : { ok: true }
}

export function calcola(montati = leggi().montati) {
  const p = (cat) => posto(montati, cat)
  const manca = CATEGORIE.filter((k) => k.obbligatoria && !p(k.id)).map((k) => k.id)
  const problemi = incastri(montati)
  const cpu = p('cpu'), gpu = p('gpu'), kase = p('case'), vent = p('ventole'), mem = p('memoria'), sch = p('schermo')
  const nG = gpu?.n ?? 0, nV = vent?.n ?? 0, nS = sch?.n ?? 0
  const hash = (cpu?.x.stats.hash ?? 0) + nG * (gpu?.x.stats.hash ?? 0)
  const calore = (cpu?.x.stats.calore ?? 0) + nG * (gpu?.x.stats.calore ?? 0)
  const raffreddamento = (kase ? kase.x.stats.raffreddamento : SENZA_CASE) + nV * (vent?.x.stats.raffreddamento ?? 0) + (DISSIPATORE[cpu?.x.vista.dissipatore] ?? 0)
  const temperatura = calore > 0 ? Math.round(Math.min(MASSIMA, AMBIENTE + (GRADI * calore) / Math.max(1, raffreddamento)) * 10) / 10 : AMBIENTE
  const efficienza = temperatura <= SOGLIA ? 1 : Math.round(Math.max(EFF_MIN, 1 - (temperatura - SOGLIA) * CALO) * 100) / 100
  const b = (cat, k = 'bonus') => p(cat)?.x.stats[k] ?? 0
  const moltiplicatore = Math.round((1 + b('sedia', 'comfort')) * (1 + b('tavolo', 'comfort')) * (1 + b('ram')) * (1 + b('memoria')) * (1 + b('led'))
    * (1 + nS * b('schermo')) * (1 + b('tastiera')) * (1 + b('mouse')) * 10000) / 10000
  const completa = !manca.length && !problemi.length
  const perOra = completa ? Math.round(hash * COSTANTE * efficienza * moltiplicatore * 100) / 100 : 0
  const capienzaOre = mem?.x.stats.ore ?? 0
  const avvisi = [...problemi]
  const t = fmt(Math.round(temperatura))
  if (temperatura >= 100) avvisi.push(`${t} °C: sta cuocendo e lavora al ${Math.round(efficienza * 100)} %. Servono ventole, subito, o un case più arieggiato`)
  else if (temperatura > SOGLIA) avvisi.push(`troppo caldo, ${t} °C: il PC rallenta e lavora al ${Math.round(efficienza * 100)} %. Più ventole, ventole migliori o un case più arieggiato`)
  else if (temperatura >= CALDO && cpu) avvisi.push(`scalda un po’ (${t} °C): niente di grave, ma sopra gli ${SOGLIA} °C rallenta`)
  if (completa && !gpu) avvisi.push('senza scheda video mina solo il processore: anche una piccola fa la differenza (con una ventola, se il case è stretto)')
  if (vent && kase && nV < kase.x.stats.slotVentole && temperatura > SOGLIA) avvisi.push(`nel case ci stanno ancora ${quante(kase.x.stats.slotVentole - nV, 'una ventola', '# ventole')}`)
  return { completa, manca, hash, calore, raffreddamento, temperatura, efficienza, moltiplicatore, perOra, capienzaOre, avvisi }
}

function maturatiDi(s, ora = Date.now()) {
  const c = calcola(s.montati)
  if (!c.completa || !(c.perOra > 0) || !s.dal) return s.acc
  const ore = Math.max(0, ora - s.dal) / ORA
  return s.acc + Math.min(c.perOra * ore, Math.max(0, c.perOra * c.capienzaOre - s.acc))
}
export const maturati = (ora = Date.now()) => maturatiDi(leggi(), ora)
export function piena(ora = Date.now()) {
  const s = leggi(), c = calcola(s.montati)
  return c.completa && c.perOra > 0 && maturatiDi(s, ora) >= c.perOra * c.capienzaOre - 1e-6
}

export function perMontare(cat, id, n = 1) {
  n = Math.max(1, Math.floor(n) || 1)
  if (!PER_ID[id] || compatibile(cat, id, n).ok) return null
  const s = leggi()
  let meglio = null
  for (const c of ['case', 'tavolo', 'gpu', 'ventole', 'schermo']) {
    if (c === cat) continue
    for (const y of catalogo(c)) {
      const m = { ...s.montati, [c]: scritto(c, y.id, 1), [cat]: scritto(cat, id, n) }
      if (c === 'case' || c === 'tavolo') adatta(m)
      if (incastri(m, cat).length || !(posto(m, cat)?.n >= n)) continue
      const ho = (s.posseduti[y.id] ?? 0) > 0, costo = ho ? 0 : y.prezzo
      if (!meglio || costo < meglio.costo) meglio = { cat: c, id: y.id, ho, costo }
    }
  }
  return meglio && { cat: meglio.cat, id: meglio.id, ho: meglio.ho }
}

async function fai(cosa, args = {}) {
  const d = await pzk.fai(cosa, args)
  return d?.ok ? { ok: true, ...d.esito } : { ok: false, errore: d?.errore ?? 'la banca non risponde: riprova', ...(d?.manca && { manca: d.manca }) }
}
export const incassa = () => fai('miniera.incassa').then((r) => (r.ok ? r : { ...r, n: 0 }))

export const compra = (id, n = 1) => fai('miniera.compra', { id, n }).then((r) => (r.ok ? { ...r, x: PER_ID[id] } : r))
export const vendi = (id, n = 1) => fai('miniera.vendi', { id, n }).then((r) => (r.ok ? r : { ...r, reso: 0 }))
export const monta = (cat, id, n) => fai('miniera.monta', { cat, id, ...(n != null && { n }) })
export const smonta = (cat) => fai('miniera.smonta', { cat })

export function prezzoPronto(id, s = leggi()) {
  const p = PRONTO_PER_ID[id]
  if (!p) return null
  const serve = {}
  for (const k of CATEGORIE) { const q = posto(p.pezzi, k.id); if (q) serve[q.id] = (serve[q.id] ?? 0) + q.n }
  const tutto = Object.entries(serve).reduce((a, [i, n]) => a + PER_ID[i].prezzo * n, 0)
  const mancanti = Object.entries(serve).map(([i, n]) => ({ id: i, n: Math.max(0, n - (s.posseduti[i] ?? 0)) })).filter((q) => q.n > 0)
  const pieno = mancanti.reduce((a, q) => a + PER_ID[q.id].prezzo * q.n, 0)
  return { tot: Math.round(pieno * (1 - p.sconto)), pieno, listino: Math.round(tutto * (1 - p.sconto)), mancanti }
}
export const PRONTI = PRONTI_DATI.map((p) => ({ ...p, listino: prezzoPronto(p.id, { posseduti: {} }).listino, get prezzo() { return prezzoPronto(p.id).tot } }))

export const compraPronto = (id) => fai('miniera.compraPronto', { id })

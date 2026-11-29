// I voti del podcast (29.11.2026, pzkko: «crea un database nel server che memorizza quanti voti; crea la possibilità di
// mettere anche mezza stella»). Le stelle vanno da mezza a cinque, a passi di mezza. Il browser tiene il proprio voto e
// l'attesa delle sei ore (podcast.js), il conteggio vero è qui, uguale per tutti: `pzkko/voti.json` sul server dei dati
// di pzkko (C:\pzkko-server, dietro il tunnel: _server.mjs). Il server non sa chi ha votato: tiene per ogni mezzo punto
// quanti voti, il totale e la somma, e nient'altro.
//
//   GET  /api/voti/              { ok, podcast: { media, voti, conteggi } }
//   POST /api/voti/ { voto: 4.5 } aggiunge un voto e risponde col riepilogo nuovo.
//
// Come firme.mjs: si riscrive solo se l'ETag è ancora quello, così due voti nello stesso istante non si cancellano. Senza
// il server la funzione dice «in pausa»; il browser tiene il voto da parte e lo manda alla visita dopo. Il limite per IP
// è in memoria (3 in un'ora, 12 al giorno) e l'IP non si salva.
import { createHash } from 'node:crypto'
import { archivioServer, intestazioniJson, ipDi, origineAmmessa, serverGiu, serverOpzioni, troppeRichieste } from './_server.mjs'

const PATH = 'pzkko/voti.json'
const MAX_BODY = 512
const SEZIONE = 'podcast'
const PASSI = Array.from({ length: 10 }, (_, i) => (i + 1) / 2) // 0,5 … 5
const ORA = 3_600_000, GIORNO = 24 * ORA
const intero = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)

const vuoto = () => ({ v: 1, [SEZIONE]: { conteggi: Object.fromEntries(PASSI.map((n) => [n, 0])), totale: 0, somma: 0, aggiornato: 0 } })

// ── il file: i conteggi per mezzo punto, il totale e la somma (i numeri si ricontano sempre da zero) ──────────────
function pulito(db) {
  const p = db && typeof db === 'object' && db[SEZIONE] && typeof db[SEZIONE] === 'object' ? db[SEZIONE] : {}
  const conteggi = Object.fromEntries(PASSI.map((n) => [n, intero(p.conteggi?.[n])]))
  const totale = PASSI.reduce((s, n) => s + conteggi[n], 0)
  const somma = PASSI.reduce((s, n) => s + n * conteggi[n], 0)
  return {
    ...(db && typeof db === 'object' && !Array.isArray(db) ? db : {}),
    v: 1,
    [SEZIONE]: { conteggi, totale, somma, aggiornato: Number.isFinite(p.aggiornato) ? Math.round(p.aggiornato) : 0 },
  }
}

/** Quello che vede il browser: la media a un decimale, quanti voti e come sono distribuiti. */
function pubblico(db) {
  const p = pulito(db)[SEZIONE]
  return {
    [SEZIONE]: {
      media: p.totale ? Math.round((p.somma / p.totale) * 10) / 10 : 0,
      voti: p.totale,
      conteggi: p.conteggi,
    },
  }
}

// ── l'archivio: il server di pzkko, oppure la memoria (in locale), oppure niente ───────────────────────────────
const memoria = (globalThis.__pzkkoVoti ??= { db: null, etag: 0 })
const inMemoria = () => ({
  async read() { return { db: structuredClone(memoria.db ?? vuoto()), etag: String(memoria.etag) } },
  async write(db, etag) { if (etag !== String(memoria.etag)) return false; memoria.db = structuredClone(db); memoria.etag++; return true },
})

async function backend() {
  if (process.env.VOTI_STORE !== 'memory') {
    const srv = serverOpzioni()
    if (srv) return serverGiu() ? null : archivioServer(PATH, vuoto, srv)
  }
  if (process.env.VOTI_STORE === 'memory' || !process.env.VERCEL) return inMemoria()
  return null
}

/** Legge, applica `cambia` e riscrive; se qualcuno ha scritto nel frattempo, riprova coi dati nuovi. */
async function aggiorna(store, cambia) {
  for (let i = 0; i < 9; i++) {
    const { db, etag } = await store.read()
    const esito = cambia(db)
    if (esito?.errore) return { db, ...esito }
    if (await store.write(db, etag)) return { db, ...esito }
    await new Promise((r) => setTimeout(r, (80 + Math.random() * 220) * (1 + i / 2)))
  }
  throw Object.assign(new Error('troppi voti insieme'), { occupato: true })
}

// ── il limite di frequenza (in memoria, per istanza; l'IP non si salva da nessuna parte) ────────────────────────
const visti = (globalThis.__pzkkoVotiIp ??= new Map())
const chiaveIp = (ip) => createHash('sha256').update(String(ip)).digest('base64url').slice(0, 22)
function troppe(ip, now) {
  const k = chiaveIp(ip)
  const v = (visti.get(k) ?? []).filter((t) => now - t < GIORNO)
  visti.set(k, v)
  if (visti.size > 5000) for (const x of [...visti.keys()].slice(0, 1000)) visti.delete(x)
  return v.filter((t) => now - t < ORA).length >= 3 || v.length >= 12
}
function segna(ip, now) {
  const k = chiaveIp(ip)
  visti.get(k)?.push(now) ?? visti.set(k, [now])
}

const json = (res, status, body, cache = 'no-store') => {
  res.statusCode = status
  intestazioniJson(res, cache)
  res.end(JSON.stringify(body))
}

async function leggi(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (req.body.length > MAX_BODY) throw new Error('corpo troppo grande')
      return JSON.parse(req.body)
    }
    if (JSON.stringify(req.body).length > MAX_BODY) throw new Error('corpo troppo grande')
    return req.body
  }
  const parti = []
  let n = 0
  for await (const p of req) { n += p.length; if (n > MAX_BODY) throw new Error('corpo troppo grande'); parti.push(p) }
  return JSON.parse(Buffer.concat(parti).toString('utf8') || '{}')
}

const valido = (n) => Number.isFinite(n) && n >= 0.5 && n <= 5 && Number.isInteger(n * 2)

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, HEAD, POST')
    return json(res, 405, { ok: false, errore: 'solo GET e POST' })
  }
  if (req.method === 'POST' && !origineAmmessa(req)) return json(res, 403, { ok: false, errore: 'origine non ammessa' })
  const ip = ipDi(req)
  if (troppeRichieste(`voti:${ip}`, req.method === 'POST' ? 30 : 180)) {
    return json(res, 429, { ok: false, errore: 'troppe richieste: aspetta un momento' })
  }
  if (req.method === 'POST' && !/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) {
    return json(res, 415, { ok: false, errore: 'serve application/json' })
  }
  try {
    const store = await backend()
    if (!store) return json(res, 503, { ok: false, offline: true, errore: 'i voti sono in pausa: riprova più tardi' }, 'public, s-maxage=5')
    if (req.method === 'GET' || req.method === 'HEAD') {
      const { db } = await store.read()
      return json(res, 200, { ok: true, ...pubblico(db) }, 'public, max-age=0, s-maxage=20, stale-while-revalidate=300')
    }

    let body
    try { body = await leggi(req) } catch { return json(res, 400, { ok: false, errore: 'richiesta sbagliata' }) }
    const voto = body?.voto
    if (!valido(voto)) return json(res, 400, { ok: false, errore: 'il voto va da mezza a cinque stelle, a metà stella' })
    const now = Date.now()
    if (troppe(ip, now)) return json(res, 429, { ok: false, errore: 'hai già votato da poco: riprova più tardi' })

    const r = await aggiorna(store, (db) => {
      const q = pulito(db)
      q[SEZIONE].conteggi[voto] += 1
      q[SEZIONE].totale += 1
      q[SEZIONE].somma += voto
      q[SEZIONE].aggiornato = now
      Object.assign(db, q)
    })
    segna(ip, now)
    return json(res, 200, { ok: true, ...pubblico(r.db) })
  } catch (e) {
    if (e.occupato) return json(res, 503, { ok: false, errore: 'troppi voti insieme: riprova' })
    console.error('voti:', e)
    return json(res, 500, { ok: false, errore: 'qualcosa non va: riprova' })
  }
}

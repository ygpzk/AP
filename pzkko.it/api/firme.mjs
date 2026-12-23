import { createHash, timingSafeEqual } from 'node:crypto'
import { archivioServer, intestazioniJson, ipDi, origineAmmessa, serverGiu, serverOpzioni, troppeRichieste } from './_server.mjs'

const PATH = process.env.FIRME_BLOB_PATH || 'pzkko/firme.json'
const MAX_BODY = 2 * 1024
const CAP = 5000
const MOSTRA = 300
const PENNE = ['blu', 'nera', 'rossa']
const MINUTO = 60 * 1000, GIORNO = 24 * 60 * MINUTO
const chiaveIp = (ip) => createHash('sha256').update(String(ip)).digest('base64url').slice(0, 22)
const stessaChiave = (a, b) => {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''))
  return x.length === y.length && timingSafeEqual(x, y)
}

const json = (res, status, body, cache = 'no-store') => {
  res.statusCode = status
  intestazioniJson(res, cache)
  res.end(JSON.stringify(body))
}

const memoria = (globalThis.__pzkkoFirme ??= { db: null, etag: 0 })
const vuoto = () => ({ firme: [] })

async function backend() {
  const srv = process.env.FIRME_STORE !== 'memory' && serverOpzioni()
  if (srv) return serverGiu() ? null : archivioServer(PATH, vuoto, srv)
  if (process.env.FIRME_STORE === 'memory' || !process.env.VERCEL) {
    return {
      async read() { return { db: structuredClone(memoria.db ?? vuoto()), etag: String(memoria.etag) } },
      async write(db, etag) { if (etag !== String(memoria.etag)) return false; memoria.db = db; memoria.etag++; return true },
    }
  }
  return null
}

async function aggiorna(store, cambia) {
  for (let i = 0; i < 9; i++) {
    const { db, etag } = await store.read()
    const esito = cambia(db)
    if (esito?.errore) return { db, ...esito }
    if (await store.write(db, etag)) return { db, ...esito }
    await new Promise((r) => setTimeout(r, (80 + Math.random() * 220) * (1 + i / 2)))
  }
  throw Object.assign(new Error('troppe firme insieme'), { occupato: true })
}

const pubblico = (db) => ({ totale: db.firme.length, firme: db.firme.slice(-MOSTRA).map(({ id, n, t, c }) => ({ id, n, t, c })) })

const pulisci = (s) => String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()
const FORMA = /^[\p{L}\p{M}][\p{L}\p{M}\p{N} .'’-]*$/u
const LINK = /(https?|www|\.(com|it|net|org|io|xyz|ly|me|tk|ru|info)\b|@|\/)/i
const PEZZI = ['cazz', 'stronz', 'puttan', 'vaffanc', 'fanculo', 'coglion', 'pompin', 'bocchin', 'mignott', 'zoccol', 'ricchion', 'froci', 'porcodio', 'diocane', 'dioporco', 'diomaiale', 'porcamadonna', 'madonnaputtana', 'troiad', 'nigger', 'nigga', 'faggot', 'fuck', 'cunt', 'bitch', 'whore', 'pedofil', 'hitler', 'heilhit']
const INTERE = ['culo', 'figa', 'fica', 'troia', 'troie', 'merda', 'cesso', 'shit', 'dick', 'cock', 'sex', 'porn', 'porno', 'nazi', 'kkk', 'pene', 'tette']
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', $: 's', '€': 'e' }
const brutto = (nome) => {
  const base = nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[013457 8$€]/g, (c) => LEET[c] ?? c)
  const tutto = base.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1')
  const parole = base.split(/[^a-z]+/).filter(Boolean)
  return PEZZI.some((p) => tutto.includes(p.replace(/(.)\1+/g, '$1'))) || parole.some((p) => INTERE.includes(p) || INTERE.includes(p.replace(/(.)\1+/g, '$1')))
}
const chiave = (nome) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

function valida(nome) {
  if (nome.length < 2) return 'scrivi il tuo nome'
  if ([...nome].length > 32) return 'il nome è troppo lungo (al massimo 32 lettere)'
  if (LINK.test(nome)) return 'solo il nome, niente link'
  if (!FORMA.test(nome)) return 'solo lettere: niente simboli né emoji'
  if ((nome.match(/\p{N}/gu) ?? []).length > 4) return 'niente numeri di telefono'
  if (brutto(nome)) return 'questo sul foglio non lo scrivo'
  return null
}

const visti = (globalThis.__pzkkoFirmeIp ??= new Map())
function troppe(ip, now) {
  const k = chiaveIp(ip)
  const v = (visti.get(k) ?? []).filter((t) => now - t < GIORNO)
  visti.set(k, v)
  if (visti.size > 5000) for (const x of [...visti.keys()].slice(0, 1000)) visti.delete(x)
  return v.filter((t) => now - t < 10 * MINUTO).length >= 2 || v.length >= 6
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

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, HEAD, POST')
    return json(res, 405, { ok: false, errore: 'solo GET e POST' })
  }
  if (req.method === 'POST' && !origineAmmessa(req)) return json(res, 403, { ok: false, errore: 'origine non ammessa' })
  const ip = ipDi(req)
  if (req.method === 'POST' && troppeRichieste(`firme:${ip}`, 30)) {
    return json(res, 429, { ok: false, errore: 'troppe richieste: aspetta un momento' })
  }
  if (req.method === 'POST' && !/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) {
    return json(res, 415, { ok: false, errore: 'serve application/json' })
  }
  try {
    const store = await backend()
    if (!store) return json(res, 503, { ok: false, offline: true, errore: 'la petizione è in pausa: riprova più tardi' }, 'public, s-maxage=30')
    if (req.method === 'GET' || req.method === 'HEAD') {
      const { db } = await store.read()
      return json(res, 200, { ok: true, ...pubblico(db) }, 'public, max-age=0, s-maxage=20, stale-while-revalidate=300')
    }

    let body
    try { body = await leggi(req) } catch { return json(res, 400, { ok: false, errore: 'richiesta sbagliata' }) }
    if (!body || typeof body !== 'object') return json(res, 400, { ok: false, errore: 'richiesta sbagliata' })
    const now = Date.now()

    if (body.a === 'via') {
      const k = process.env.FIRME_ADMIN_KEY
      if (!k || !stessaChiave(body.key, k)) return json(res, 403, { ok: false, errore: 'no' })
      if (typeof body.id !== 'string' || !/^[a-z0-9]{1,40}$/.test(body.id)) return json(res, 400, { ok: false, errore: 'richiesta sbagliata' })
      const r = await aggiorna(store, (db) => {
        const i = db.firme.findIndex((f) => f.id === body.id)
        if (i < 0) return { errore: 'non c’è' }
        db.firme.splice(i, 1)
      })
      return json(res, r.errore ? 404 : 200, { ok: !r.errore, errore: r.errore, ...pubblico(r.db) })
    }
    if (body.a !== 'firma') return json(res, 400, { ok: false, errore: 'richiesta sbagliata' })

    if (body.sito) return json(res, 200, { ok: true, ...pubblico((await store.read()).db) })
    if (typeof body.aperto !== 'number' || !Number.isFinite(body.aperto) || now - body.aperto < 2500 || body.aperto > now + 60_000) {
      return json(res, 429, { ok: false, errore: 'con calma: leggi il foglio, prima' })
    }

    const nome = pulisci(body.nome), errore = valida(nome)
    if (errore) return json(res, 400, { ok: false, errore })
    const c = Math.max(0, PENNE.indexOf(body.penna))
    if (troppe(ip, now)) return json(res, 429, { ok: false, errore: 'hai già firmato: una firma basta' })

    const r = await aggiorna(store, (db) => {
      if (db.firme.length >= CAP) return { errore: 'il foglio è pieno' }
      const k = chiave(nome)
      if (db.firme.some((f) => now - f.t < GIORNO && chiave(f.n) === k)) return { errore: 'questo nome ha già firmato oggi' }
      if (db.firme.filter((f) => now - f.t < 60 * MINUTO).length >= 120) return { errore: 'troppe firme tutte insieme: riprova fra un po’' }
      const firma = { id: now.toString(36) + Math.random().toString(36).slice(2, 6), n: nome, t: now, c }
      db.firme.push(firma)
      return { firma }
    })
    if (r.errore) return json(res, 409, { ok: false, errore: r.errore, ...pubblico(r.db) })
    visti.get(chiaveIp(ip))?.push(now) ?? visti.set(chiaveIp(ip), [now])
    return json(res, 200, { ok: true, firma: r.firma, ...pubblico(r.db) })
  } catch (e) {
    if (e.occupato) return json(res, 503, { ok: false, errore: 'troppe firme insieme: riprova' })
    console.error('firme:', e)
    return json(res, 500, { ok: false, errore: 'qualcosa non va: riprova' })
  }
}

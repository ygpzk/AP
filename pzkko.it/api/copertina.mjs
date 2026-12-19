// /api/copertina?id=<applicationId>: nome e copertina nativa del gioco dalla pagina
// pubblica discord.com/game. Serve aggirare il CORS della pagina, non un account:
// non ci sono token, cookie o dati del profilo. La risposta contiene solo dati
// pubblici del gioco e resta in cache 24 ore; se la pagina non responde si usa
// l'hash dell'application RPC come riserva.

import { intestazioniJson, ipDi, origineAmmessa, troppeRichieste } from './_server.mjs'

const RPC = 'https://discord.com/api/v9/oauth2/applications/'
const UA = 'pzkko.it copertine (dati pubblici dei giochi)'
const TTL = 24 * 60 * 60 * 1000
const cache = (globalThis.__pzkkoCopertine ??= new Map())
const inVolo = (globalThis.__pzkkoCopertineVolo ??= new Map())

const json = (res, status, body, cacheControl = 'no-store') => {
  res.statusCode = status
  intestazioniJson(res, cacheControl)
  res.end(JSON.stringify(body))
}
const hash = (v) => (typeof v === 'string' && /^[a-z0-9]+$/i.test(v) ? v : '')
const slug = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

function urlNativa(html) {
  const match = html.match(/<img src="([^"]+)"[^>]*alt="[^"]* cover art"/i) || html.match(/<img[^>]*alt="[^"]* cover art"[^>]*src="([^"]+)"/i)
  if (!match) return ''
  try {
    const url = new URL(match[1].replace(/&amp;/g, '&'))
    if (url.protocol !== 'https:' || !/^(?:images-ext-\d+\.discordapp\.net|media\.discordapp\.net)$/.test(url.hostname)) return ''
    url.hostname = 'media.discordapp.net'
    url.search = '?size=1024&keep_aspect_ratio=true&format=webp'
    return url.href
  } catch {
    return ''
  }
}

function urlOriginale(url) {
  const marker = '/https/images.igdb.com/'
  const i = url.indexOf(marker)
  if (i < 0) return ''
  const path = url.slice(i + marker.length).split('?')[0].replace('/t_cover_big/', '/t_original/')
  return path.startsWith('igdb/image/upload/t_original/') ? `https://images.igdb.com/${path}` : ''
}

async function leggi(id) {
  const r = await fetch(`${RPC}${id}/rpc`, { headers: { accept: 'application/json', 'user-agent': UA }, signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw new Error(`RPC ${r.status}`)
  const d = await r.json()
  if (typeof d.name !== 'string' || !d.name.trim()) throw new Error('nome assente')
  const dettagli = {
    name: d.name.trim().slice(0, 120),
    icon: hash(d.icon),
    cover: hash(d.cover_image),
    splash: hash(d.splash),
  }
  let url = '', native = false
  try {
    const pagina = await fetch(`https://discord.com/game/${slug(dettagli.name)}-${id}`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(10000) })
    if (pagina.ok) {
      url = urlNativa(await pagina.text())
      native = Boolean(url)
    }
  } catch {}
  if (!url) {
    const immagine = dettagli.cover || dettagli.splash || dettagli.icon
    if (immagine) url = `https://cdn.discordapp.com/app-icons/${id}/${immagine}.png?size=1024`
  }
  return { ...dettagli, url, original: urlOriginale(url), native, at: Date.now() }
}

async function aggiorna(id) {
  const precedente = cache.get(id)
  try {
    const valore = await leggi(id)
    cache.set(id, valore)
    return { valore, errore: false }
  } catch (e) {
    if (precedente) return { valore: precedente, errore: true }
    throw e
  }
}

const pubblico = ({ at, ...v }) => v

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return json(res, 405, { errore: 'solo GET' })
  }
  if (!origineAmmessa(req)) return json(res, 403, { errore: 'origine non ammessa' })
  if (troppeRichieste(`copertina:${ipDi(req)}`, 120, 60_000)) return json(res, 429, { errore: 'troppe richieste' })
  const id = String(req.query?.id ?? new URL(req.url || '/', 'http://x').searchParams.get('id') ?? '')
  if (!/^\d{5,25}$/.test(id)) return json(res, 400, { errore: 'ID gioco non valido' })

  const adesso = Date.now(), precedente = cache.get(id)
  if (precedente && adesso - precedente.at < TTL) {
    const cacheControl = precedente.native ? 'public, s-maxage=86400, stale-while-revalidate=3600' : 'public, s-maxage=3600, stale-while-revalidate=900'
    if (req.method === 'HEAD') { res.statusCode = 200; intestazioniJson(res, cacheControl); return res.end() }
    return json(res, 200, pubblico(precedente), cacheControl)
  }

  try {
    let volo = inVolo.get(id)
    if (!volo) { volo = aggiorna(id); inVolo.set(id, volo) }
    const { valore, errore } = await volo
    inVolo.delete(id)
    const cacheControl = errore ? 'public, s-maxage=60, stale-while-revalidate=300' : valore.native ? 'public, s-maxage=86400, stale-while-revalidate=3600' : 'public, s-maxage=3600, stale-while-revalidate=900'
    if (req.method === 'HEAD') { res.statusCode = 200; intestazioniJson(res, cacheControl); return res.end() }
    return json(res, 200, { ...pubblico(valore), ...(errore ? { avviso: 'copia precedente' } : {}) }, cacheControl)
  } catch {
    inVolo.delete(id)
    return json(res, 502, { errore: 'Discord non risponde: riprova fra poco' }, 'public, s-maxage=60')
  }
}

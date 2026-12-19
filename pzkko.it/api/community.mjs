// Community è offline. L'endpoint resta solo per rispondere ai vecchi indirizzi
// con 410 Gone: non legge inviti, non contatta Discord e non espone alcun dato.

import { intestazioniJson } from './_server.mjs'

export default function handler(req, res) {
  const metodoValido = req.method === 'GET' || req.method === 'HEAD'
  res.statusCode = metodoValido ? 410 : 405
  if (!metodoValido) res.setHeader('Allow', 'GET, HEAD')
  intestazioniJson(res, 'no-store')
  if (req.method === 'HEAD') return res.end()
  res.end(JSON.stringify(metodoValido
    ? { ok: false, offline: true, errore: 'Community offline' }
    : { ok: false, errore: 'solo GET e HEAD' }))
}

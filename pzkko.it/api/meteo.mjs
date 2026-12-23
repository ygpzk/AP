const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast?latitude=45.1564&longitude=10.7914' +
  '&current=temperature_2m,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,snow_depth' +
  '&hourly=precipitation&past_hours=12&forecast_hours=1&timezone=Europe%2FRome'

import { intestazioniJson } from './_server.mjs'

const json = (res, status, body, cache) => {
  res.statusCode = status
  intestazioniJson(res, cache)
  res.end(JSON.stringify(body))
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('Allow', 'GET, HEAD'); return json(res, 405, { errore: 'solo GET' }, 'no-store') }
  try {
    const r = await fetch(OPEN_METEO, { signal: AbortSignal.timeout(6000) })
    if (!r.ok) throw new Error(`Open-Meteo ${r.status}`)
    const d = await r.json(), c = d.current ?? {}
    const ore = d.hourly?.precipitation ?? []
    json(res, 200, {
      codice: c.weather_code,
      nuvole: c.cloud_cover,
      pioggia: (c.rain ?? 0) + (c.showers ?? 0),
      neve: c.snowfall ?? 0,
      manto: c.snow_depth ?? 0,
      visibilita: c.visibility,
      vento: c.wind_speed_10m,
      direzione: c.wind_direction_10m,
      temperatura: c.temperature_2m,
      giorno: c.is_day,
      pioggia12: Math.round(ore.reduce((a, b) => a + (b || 0), 0) * 10) / 10,
      ora: c.time,
    }, 'public, s-maxage=600, stale-while-revalidate=1800')
  } catch {
    json(res, 502, { errore: 'il meteo non risponde: riprova fra poco' }, 'public, s-maxage=60')
  }
}

export function createPublisher({
  endpoint = process.env.ACTIVITY_PUBLISH_URL,
  token = process.env.ACTIVITY_WRITE_TOKEN,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof endpoint !== 'string' || !endpoint) throw new Error('ACTIVITY_PUBLISH_URL mancante')
  if (typeof token !== 'string' || !token) throw new Error('ACTIVITY_WRITE_TOKEN mancante')
  let url
  try { url = new URL(endpoint) } catch { throw new Error('ACTIVITY_PUBLISH_URL non valido') }
  if (url.protocol !== 'https:' && url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    throw new Error('ACTIVITY_PUBLISH_URL deve essere HTTPS')
  }

  return async function publish(snapshot) {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({ state: snapshot }),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    })
    if (response.status !== 204) throw new Error(`Pubblicazione attività non riuscita (${response.status})`)
  }
}

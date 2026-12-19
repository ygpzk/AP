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

/** Pubblica direttamente nello snapshot condiviso Supabase, senza esporre la secret key ai browser. */
export function createSupabasePublisher({
  supabaseUrl,
  secretKey,
  fetchImpl = globalThis.fetch,
  now = Date.now,
} = {}) {
  let endpoint
  try {
    const base = new URL(supabaseUrl)
    if (base.protocol !== 'https:' || !base.hostname.endsWith('.supabase.co')) throw new Error('host non consentito')
    endpoint = new URL('/rest/v1/activity_state?on_conflict=id', base)
  } catch {
    throw new Error('SUPABASE_URL non valido')
  }
  if (typeof secretKey !== 'string' || !secretKey) throw new Error('SUPABASE_SECRET_KEY mancante')
  return async function publishDirect(snapshot) {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        apikey: secretKey,
        authorization: `Bearer ${secretKey}`,
        'content-type': 'application/json',
        prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ id: 'current', state: snapshot, updated_at: new Date(now()).toISOString() }),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    })
    if (response.status < 200 || response.status >= 300) throw new Error(`Pubblicazione Supabase non riuscita (${response.status})`)
  }
}

/** Mantiene il relay locale e pubblica lo stesso snapshot anche online. */
export function createConfiguredPublisher(config, {
  fetchImpl = globalThis.fetch,
  now = Date.now,
  onError = (error) => console.error('Pubblicazione attività online non riuscita:', error.message),
} = {}) {
  const local = createPublisher({ endpoint: config.publishUrl, token: config.writeToken, fetchImpl })
  const remote = config.remotePublishUrl
    ? createPublisher({ endpoint: config.remotePublishUrl, token: config.remoteWriteToken, fetchImpl })
    : config.supabaseUrl && config.supabaseSecretKey
      ? createSupabasePublisher({ supabaseUrl: config.supabaseUrl, secretKey: config.supabaseSecretKey, fetchImpl, now })
      : null
  if (!remote) return local
  let queue = Promise.resolve()
  async function publishEverywhere(snapshot) {
    const localResult = local(snapshot)
    queue = queue.then(() => remote(snapshot)).catch((error) => { onError(error) })
    await localResult
  }
  publishEverywhere.idle = () => queue
  return publishEverywhere
}

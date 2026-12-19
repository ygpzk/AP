import assert from 'node:assert/strict'
import test from 'node:test'

let sequence = 0
async function loadFeed(snapshot, t) {
  const previousDocument = globalThis.document, previousFetch = globalThis.fetch
  const listeners = new Map()
  globalThis.document = { hidden: false, addEventListener: (name, fn) => listeners.set(name, fn) }
  const calls = []
  globalThis.fetch = async (url) => {
    calls.push(String(url))
    if (String(url).includes('config')) return new Response('{}', { status: 503 })
    return new Response(JSON.stringify(snapshot), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument
    if (previousFetch === undefined) delete globalThis.fetch; else globalThis.fetch = previousFetch
  })
  const module = await import(`../public/assets/activity-feed.js?test=${++sequence}`)
  return { ...module, calls }
}

function snapshot(expiresAt) {
  return { schema: 'pzkko.activity.v1', sections: { pc: { updatedAt: Date.now(), expiresAt, fresh: true, data: { online: true } } } }
}

test('feed condiviso riceve lo snapshot e si disiscrive senza timer residui', async (t) => {
  const feed = await loadFeed(snapshot(Date.now() + 60_000), t)
  const values = []
  const unsubscribe = feed.ascoltaAttivita((value) => values.push(value))
  await new Promise((resolve) => setTimeout(resolve, 30))
  unsubscribe()
  assert.equal(values.at(-1)?.sections.pc.data.online, true)
  assert.equal(feed.calls.filter((url) => url === '/api/activity/').length, 1)
})

test('le sezioni scadono senza inventare un nuovo timestamp', async (t) => {
  const feed = await loadFeed(snapshot(Date.now() + 20), t)
  const values = []
  const unsubscribe = feed.ascoltaAttivita((value) => values.push(value))
  await new Promise((resolve) => setTimeout(resolve, 60))
  unsubscribe()
  assert.equal(values.at(-1)?.sections.pc.fresh, false)
  assert.equal(values.at(-1)?.sections.pc.expiresAt > 0, true)
})

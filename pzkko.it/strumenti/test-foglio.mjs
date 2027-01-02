import { test } from 'node:test'
import assert from 'node:assert/strict'

const links = []
globalThis.document = {
  baseURI: 'https://example.invalid/',
  querySelectorAll: () => links,
  createElement: () => {
    const link = new EventTarget()
    link.remove = () => { const i = links.indexOf(link); if (i >= 0) links.splice(i, 1) }
    return link
  },
  head: { append: (link) => links.push(link) },
}
const { caricaFoglio } = await import('../public/risorse/foglio.js')

test('attende il CSS e condivide le richieste concorrenti', async () => {
  const prima = caricaFoglio('/prova.css')
  const seconda = caricaFoglio('/prova.css')
  assert.equal(prima, seconda)
  let pronto = false
  prima.then(() => { pronto = true })
  await Promise.resolve()
  assert.equal(pronto, false)
  assert.equal(links.length, 1)
  links[0].dispatchEvent(new Event('load'))
  await prima
  assert.equal(pronto, true)
})

test('un errore non mostra contenuto e permette un nuovo tentativo', async () => {
  const prima = caricaFoglio('/errore.css')
  links.at(-1).dispatchEvent(new Event('error'))
  await assert.rejects(prima)
  const seconda = caricaFoglio('/errore.css')
  links.at(-1).dispatchEvent(new Event('load'))
  await seconda
})

import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { appIconMarkup, appIconUrl, deviceIcon } from '../public/assets/chat-icons.js'

const PROJECTS = [
  'zero', 'giochini', 'serranda', 'synesthesia', 'matricios', 'direttaos',
  'lezioni', 'parole', 'trivia', 'angoli', 'pzkmaps', 'virtual', 'miniera',
  'borsa', 'conversioni', 'calcolatrice', 'compilatore', 'cucina', 'rapina',
  'synth', 'batteria', 'theremin', 'spettro', 'specchio', 'sabbia', 'plotter',
  'livella', 'dettatura', 'tavolozza', 'wrapped', 'email', 'pulizia',
]

function urlOf(markup) {
  return markup.match(/src="([^"]+)"/)?.[1] || ''
}

function exists(url) {
  return existsSync(join(process.cwd(), 'public', url.replace(/^\/+/, '')))
}

test('i cinque dispositivi usano cinque asset pixel distinti di #chat', () => {
  const urls = ['phone-pro', 'phone-se', 'desktop', 'printer', 'tv'].map((kind) => urlOf(deviceIcon(kind)))
  assert.equal(new Set(urls).size, 5)
  for (const url of urls) {
    assert.match(url, /^\/art\/chat-/)
    assert.equal(exists(url), true, url)
  }
})

test('le app del sito hanno icone canonical esistenti e senza duplicati', () => {
  const urls = PROJECTS.map(appIconUrl)
  assert.equal(new Set(urls).size, PROJECTS.length)
  for (const url of urls) assert.equal(exists(url), true, url)
})

test('anche una app sconosciuta usa un asset reale, non un glyph disegnato', () => {
  const url = appIconUrl('app-sconosciuta')
  assert.match(url, /^\/art\/chat-/)
  assert.equal(exists(url), true)
  const markup = appIconMarkup('app-sconosciuta')
  assert.equal(markup.includes('<svg'), false)
  assert.equal(markup.includes('alt=""'), true)
  assert.equal(markup.includes('aria-hidden="true"'), true)
})

import { copyFileSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const dir = join(root, 'media', 'p')
const motore = fileURLToPath(import.meta.resolve('@dimforge/rapier3d-compat'))
copyFileSync(motore, join(root, 'giochi', 'roulette', 'librerie', 'rapier.mjs'))
const v = (file) => createHash('md5').update(readFileSync(file)).digest('hex').slice(0, 8)
const url = (key, file) => `/media/p/${key}/${file}?v=${v(join(dir, key, file))}`

const out = {}
for (const key of existsSync(dir) ? readdirSync(dir).sort() : []) {
  const metaFile = join(dir, key, 'dati.json')
  if (!existsSync(metaFile)) continue
  const meta = JSON.parse(readFileSync(metaFile, 'utf8'))
  const has = (f) => f && existsSync(join(dir, key, f))
  if (!has('copertina.webp')) continue
  out[key] = {
    cover: url(key, 'copertina.webp'),
    video: meta.video && has(meta.video.file) ? { src: url(key, meta.video.file), ...(has(meta.video.poster) && { poster: url(key, meta.video.poster) }), w: meta.video.w, h: meta.video.h, seconds: meta.video.seconds } : null,
    shots: (meta.shots || []).filter((s) => has(s.file)).map((s) => ({ src: url(key, s.file), w: s.w, h: s.h, it: s.it || '', en: s.en || '' })),
  }
}
const body = `export const MEDIA = ${JSON.stringify(out, null, 1)}\n`
writeFileSync(join(root, 'risorse', 'immagini.js'), body)
console.log(`immagini.js: ${Object.keys(out).length} progetti (${Object.keys(out).join(', ') || 'nessuno'})`)

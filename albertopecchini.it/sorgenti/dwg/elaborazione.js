import { parseDwg } from './disegno.js'
import { buildScene } from './scena.js'
import { drawScene } from './disegna.js'
import { packDwg, transferOf } from '../gpu/prepara-dwg.js'
import { packSvg } from '../gpu/prepara-svg.js'

const scenes = new Map()
const canDraw = typeof OffscreenCanvas !== 'undefined'
const keyOf = (url, darken) => `${url}|${darken ? 1 : 0}`

async function load(url, darken, say) {
  say('scarico')
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const buf = new Uint8Array(await res.arrayBuffer())
  say('leggo')
  const dwg = parseDwg(buf)
  say('preparo')
  const scene = buildScene(dwg, { darken: !!darken })
  return { scene, info: { version: dwg.version, layers: dwg.layers.size, blocks: dwg.blocks.size, entities: scene.stats.entities, stats: scene.stats } }
}

function sceneOf(url, darken, say) {
  const key = keyOf(url, darken)
  let p = scenes.get(key)
  if (!p) {
    p = load(url, darken, say)
    scenes.set(key, p)
    p.catch(() => scenes.delete(key))
  }
  return p
}

self.onmessage = async (ev) => {
  const { id, type } = ev.data
  const say = (progress) => self.postMessage({ id, progress })
  try {
    if (type === 'gpu') {
      const { kind, url, darken, focus, maxScale, maxPx } = ev.data
      const t0 = performance.now()
      let gpu
      if (kind === 'svg') {
        say('scarico')
        const res = await fetch(url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const text = await res.text()
        say('preparo')
        gpu = packSvg(text, { maxPx })
      } else {
        const { scene } = await sceneOf(url, darken, say)
        gpu = packDwg(scene, { focus, maxScale })
        if (!gpu.texts) throw new Error('testi non disponibili nel worker')
      }
      gpu.ms = Math.round(performance.now() - t0)
      self.postMessage({ id, gpu }, transferOf(gpu))
      return
    }
    if (type === 'load') {
      const { url, darken, keep } = ev.data
      const { scene, info } = await sceneOf(url, darken, say)
      if (keep && canDraw) {
        self.postMessage({ id, info })
        return
      }
      self.postMessage({ id, info, scene })
      return
    }
    if (type === 'render') {
      const { url, darken, view, w, h, pxPerMm, clip } = ev.data
      const p = scenes.get(keyOf(url, darken))
      if (!p) throw new Error('DWG non caricato')
      const { scene } = await p
      const canvas = new OffscreenCanvas(w, h)
      const ctx = canvas.getContext('2d')
      drawScene(ctx, scene, { view, px: [0, 0, w, h], pxPerMm, clip })
      const bitmap = canvas.transferToImageBitmap()
      self.postMessage({ id, bitmap }, [bitmap])
      return
    }
    if (type === 'release') {
      self.postMessage({ id })
      return
    }
    throw new Error(`messaggio sconosciuto: ${type}`)
  } catch (err) {
    self.postMessage({ id, error: err && err.message ? err.message : String(err) })
  }
}

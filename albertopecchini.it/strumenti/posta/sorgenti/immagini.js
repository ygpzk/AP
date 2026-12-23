import fs from 'node:fs'
import path from 'node:path'
import { paths } from './percorsi.js'

const iconCache = new Map()

export function iconDataUri(file) {
  if (!file) return ''
  if (!iconCache.has(file)) {
    const full = path.resolve(paths.root, file)
    iconCache.set(file, fs.existsSync(full) ? `data:image/png;base64,${fs.readFileSync(full).toString('base64')}` : '')
  }
  return iconCache.get(file)
}

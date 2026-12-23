import fs from 'node:fs'
import path from 'node:path'
import { paths } from './percorsi.js'
export function loadFooters() {
  return JSON.parse(fs.readFileSync(paths.footersJson, 'utf8'))
}

export function getFooter(footerId, data = loadFooters()) {
  const entry = data.footers?.[footerId]
  if (!entry) return null
  const version = entry.versions?.find((v) => v.id === entry.current) ?? entry.versions?.at(-1)
  return version ?? null
}

export function resolveFooterLogo(footer) {
  const logo = footer?.logo
  if (!logo?.file) return null

  const file = path.resolve(paths.root, logo.file)
  if (!fs.existsSync(file)) return null

  const ext = path.extname(file).toLowerCase()
  const mime = ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : null
  if (!mime) return null

  const base64 = fs.readFileSync(file).toString('base64')
  return {
    src: `data:${mime};base64,${base64}`,
    alt: logo.alt ?? '',
    width: Number(logo.width) || 180,
    padding: Number(logo.padding) || 12,
    placement: ['side', 'identity'].includes(logo.placement) ? logo.placement : 'top',
    frame: logo.frame !== false,
    href: /^https:\/\//.test(logo.href ?? '') ? logo.href : null,
    bytes: base64.length,
  }
}


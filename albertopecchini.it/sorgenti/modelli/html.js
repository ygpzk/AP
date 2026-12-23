const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c])

export function html(strings, ...values) {
  let out = ''
  strings.forEach((chunk, i) => {
    out += chunk
    if (i < values.length) out += flatten(values[i])
  })
  return out
}

function flatten(value) {
  if (value === null || value === undefined || value === false || value === true) return ''
  if (Array.isArray(value)) return value.map(flatten).join('')
  return String(value)
}

export function attrs(map = {}) {
  return Object.entries(map)
    .filter(([, v]) => v !== null && v !== undefined && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join('')
}

export const cx = (...parts) => parts.flat().filter(Boolean).join(' ')

export const pad = (n, len = 2) => String(n).padStart(len, '0')

export const jsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c')

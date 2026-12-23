import { readdirSync, readFileSync, statSync, rmSync, existsSync } from 'node:fs'
import { join, relative, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const VIA = [
  'media/mappa',
  'assistenza',
  'contatti/assistenza',
  'media/progetti/museo-mestieri-del-fiume',
  'media/tavole/museo-mestieri-del-fiume',
  'media/web/rivalta-*',
  'media/studio/fototessera*',
  'media/studio/curioso-*',
  'tempo/rivaltasulmincio.it',
  'media/tempo/rivalta',
  'media/tempo/*/*-d.webp',
  'media/tempo/*/*-m.webp',
]

const comeRe = (v) => new RegExp(`^${v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}(?:/.*)?$`)

const TESTO = new Set(['.html', '.js', '.mjs', '.json', '.xml', '.txt', '.webmanifest', '.css', '.svg', '.md', '.vcf', '.ics'])

export const REGOLE = [
  ['social', /(?:instagram\.com|tiktok\.com|(?:^|[^a-z])x\.com\/[a-z]|twitter\.com\/(?!intent|share)|youtube\.com\/@|youtu\.be|snapchat\.com|t\.me\/(?!share)|telegram\.me|pinterest\.[a-z]+\/|twitch\.tv\/|threads\.net|reddit\.com\/(?:user|u)\/|linkedin\.com\/in\/|facebook\.com\/(?!sharer|dialog|tr\b)[a-z0-9.]+|github\.com\/(?:ygpzk|albertoxpecchini))/i],
  ['social', /@albertoxpecchini|yungpzkko/i],
  ['numeri', /wa\.me\/\d|api\.whatsapp\.com\/send\?phone|tel:\+?\d/i],
  ['numeri', /351[\s.\-]?035[\s.\-]?5506|3510355506|447340995142|7340[\s.]?995[\s.]?142/],
  ['indirizzi', /belvedere|\b46040\b|(?<![\d.])45[.,]22\d{2}|(?<![\d.])10[.,]67\d{2}|45°\s?1[34]|10°\s?4[01]|openstreetmap\.org\/\?mlat|google\.[a-z.]+\/maps|maps\.app\.goo|tail6c90b3|desktop-inpvhr2/i],
  ['luoghi', /rivalta|mincio|mantova|mantovan|\(MN\)|rodigo|goito|curtatone|castellucchio|porto mantovano/i],
]

const EMAIL_TEMPO = new Set([
  'pzkko@yahoo.com',
  'info@prolocorivalta.mn.it',
  'cascinafontana@pec.it',
  'segreteria@comune.rodigo.mn.it',
  'info@cascinafontana.xyz',
  'nome@email.it',
  'la-tua-email@dominio.it',
  'tua@email.it',
  'tua.email@esempio.it',
])
const TELEFONI_TEMPO = new Set([
  '3398995680', '393398995680',
  '3510220302', '393510220302',
  '0000000000', '39000000000',
])
const SOCIAL_TEMPO = /@albertoxpecchini|yungpzkko|(?:instagram|tiktok|threads|x|twitter|linkedin|github|facebook)\.com\/(?:@|in\/)?(?:albertoxpecchini|ygpzk)/gi
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
const TEL_LINK = /(?:wa\.me\/|tel:)(\+?\d[\d\s.-]*)/gi

export async function ripulisci(dist) {
  const regole = VIA.map(comeRe)
  const giro = (dir) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n)
      const rel = relative(dist, p).split(sep).join('/')
      if (regole.some((re) => re.test(rel))) rmSync(p, { recursive: true, force: true })
      else if (statSync(p).isDirectory()) giro(p)
    }
  }
  if (existsSync(dist)) giro(dist)

  const risorse = join(dist, 'media/tempo/risorse')
  const tempo = join(dist, 'tempo')
  if (existsSync(risorse) && existsSync(tempo)) {
    const usate = new Set()
    const leggi = (dir) => {
      for (const n of readdirSync(dir)) {
        const p = join(dir, n)
        if (statSync(p).isDirectory()) leggi(p)
        else if (n.endsWith('.html')) for (const m of readFileSync(p, 'utf8').matchAll(/\/media\/tempo\/risorse\/([\w.-]+)/g)) usate.add(m[1])
      }
    }
    leggi(tempo)
    for (const n of readdirSync(risorse)) if (!usate.has(n)) rmSync(join(risorse, n), { force: true })
  }
}

export function trova(dist) {
  const trovati = []
  const giro = (dir) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n)
      const s = statSync(p)
      if (s.isDirectory()) giro(p)
      else if (TESTO.has(extname(n).toLowerCase()) && s.size < 20 << 20) {
        readFileSync(p, 'utf8').split('\n').forEach((r, i) => {
          for (const [tipo, re] of REGOLE) {
            const m = r.match(re)
            if (m) trovati.push({ tipo, file: relative(dist, p).replace(/\\/g, '/'), riga: i + 1, pezzo: r.slice(Math.max(0, m.index - 50), m.index + 70).trim() })
          }
        })
      }
    }
  }
  giro(dist)
  return trovati
}

export function trovaTempo(dist) {
  const trovati = []
  const base = join(dist, 'tempo')
  if (!existsSync(base)) return trovati

  const file = (p) => {
    const rel = relative(dist, p).replace(/\\/g, '/')
    readFileSync(p, 'utf8').split('\n').forEach((r, i) => {
      const aggiungi = (tipo, pezzo) => trovati.push({ tipo, file: rel, riga: i + 1, pezzo: pezzo.slice(0, 140) })
      for (const m of r.matchAll(SOCIAL_TEMPO)) aggiungi('tempo/social', m[0])
      for (const m of r.matchAll(EMAIL)) if (!EMAIL_TEMPO.has(m[0].toLowerCase())) aggiungi('tempo/email', m[0])
      for (const m of r.matchAll(TEL_LINK)) {
        const numero = m[1].replace(/\D/g, '')
        if (!TELEFONI_TEMPO.has(numero)) aggiungi('tempo/numeri', m[0])
      }
    })
  }

  const pagina = (dir) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n)
      const s = statSync(p)
      if (s.isDirectory()) pagina(p)
      else if (TESTO.has(extname(n).toLowerCase()) && s.size < 20 << 20) file(p)
    }
  }
  const giro = (dir) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n)
      const s = statSync(p)
      if (s.isDirectory()) (n === 'pagina' ? pagina : giro)(p)
    }
  }
  giro(base)
  return trovati
}

export function controlla(dist, { tutto = false } = {}) {
  const trovati = [...trova(dist), ...trovaTempo(dist)]
  if (!trovati.length) { console.log(`privacy: ${relative(process.cwd(), dist) || dist}/ pulita (niente social, numeri, indirizzi, luoghi; tempo: niente dati personali nelle pagine di allora)`); return true }
  const perTipo = {}
  for (const t of trovati) (perTipo[t.tipo] ||= []).push(t)
  for (const [tipo, l] of Object.entries(perTipo)) {
    console.log(`\n== ${tipo}: ${l.length}`)
    const file = {}
    for (const t of l) (file[t.file] ||= []).push(t)
    for (const [f, ts] of Object.entries(file)) {
      console.log(`  ${f} (${ts.length})`)
      for (const t of ts.slice(0, tutto ? 99 : 2)) console.log(`     ${t.riga}: …${t.pezzo.slice(0, 140)}…`)
    }
  }
  console.log(`\nprivacy: ${trovati.length} dati personali in dist/`)
  return false
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(controlla(resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || 'dist'), { tutto: process.argv.includes('--tutto') }) ? 0 : 1)
}

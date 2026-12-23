export const EMAIL_PUBBLICA = 'pzkko@yahoo.com'

export const REGOLE_TESTO = [
  ['indirizzo', String.raw`\b(?:[Vv]ia|[Vv]iale|[Ss]trada|[Pp]iazza|[Vv]icolo|[Cc]orso|[Ll]ocalità|[Ll]oc\.)\s+(?:[A-ZÀ-Ý][\wÀ-ÿ'’]+\s+){0,3}[A-ZÀ-Ý][\wÀ-ÿ'’]+,?\s*(?:n\.?\s*|n°\s*)?\d{1,4}[A-Za-z]?\b`, 'g'],
  ['telefono', String.raw`(?<![\w/])(?:\+|00)?\s?(?:39[\s.\-]?)?3\d{2}[\s.\-]?\d{2,3}[\s.\-]?\d{2}[\s.\-]?\d{2,3}(?![\w])`, 'g'],
  ['telefono', String.raw`(?<![\w/])(?:\+|00)?\s?(?:39[\s.\-]?)?0\d{2,3}[\s.\-]?\d{5,7}(?![\w])`, 'g'],
  ['telefono', String.raw`(?<![\w/])(?:\+|00)?\s?44[\s.\-]?7\d{3}[\s.\-]?\d{3}[\s.\-]?\d{3}(?![\w])`, 'g'],
  ['email', String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`, 'g'],
  ['coordinate', String.raw`\b\d{1,2}\s?°\s?\d{1,2}(?:\s?[′'’]\s?(?:\d{1,2}(?:[.,]\d+)?\s?[″"”]\s?)?)?\s?[NSEOW]?\b`, 'gi'],
  ['coordinate', String.raw`(?<![\d.,])4[45][.,]\d{4,}(?:\s?[NSns])?\b|(?<![\d.,])10[.,]6\d{3,}(?:\s?[EOeo])?\b`, 'g'],
  ['cap', String.raw`\b46\d{3}\b`, 'g'],
  ['luogo', String.raw`rivalta(?:\s*sul\s*mincio)?(?:\s*\(MN\))?|(?:sul\s+)?mincio|porto\s+mantovano|mantovan[aoei]|mantova|rodigo|goito|curtatone|castellucchio|marmirolo|ostiglia|\(MN\)|\bMN\b(?=\W|$)`, 'gi'],
  ['social', String.raw`@?albertoxpecchini|yungpzkko|@?ygpzk\b|alberto-h7y3h`, 'gi'],
  ['server', String.raw`[\w-]*\.?tail[0-9a-f]{6,}\.ts\.net|desktop-inpvhr2|tail6c90b3`, 'gi'],
  ['nascita', String.raw`\b28\s?[/.\-]\s?0?6\s?[/.\-]\s?(?:20)?06\b|\b28\s+giugno\s+2006\b`, 'gi'],
  ['fiscale', String.raw`\b(?:IT\s?)?\d{11}\b|\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b`, 'g'],
  ['persona', String.raw`\bGinger\b|\bMiMa\b`, 'g'],
]

const regole = REGOLE_TESTO.map(([tipo, s, f]) => [tipo, new RegExp(s, f)])

const daTogliere = (tipo, m) => !(tipo === 'email' && m.toLowerCase() === EMAIL_PUBBLICA)

export function oscura(testo, sost = () => '▮▮▮') {
  const s = String(testo ?? '')
  const pezzi = []
  for (const [tipo, re] of regole) {
    re.lastIndex = 0
    for (let m; (m = re.exec(s)); ) {
      if (!m[0]) { re.lastIndex++; continue }
      if (daTogliere(tipo, m[0])) pezzi.push({ da: m.index, a: m.index + m[0].length, tipo })
    }
  }
  if (!pezzi.length) return s
  pezzi.sort((x, y) => x.da - y.da || y.a - x.a)
  let out = ''
  let qui = 0
  for (const p of pezzi) {
    if (p.da < qui) continue
    out += s.slice(qui, p.da) + sost(s.slice(p.da, p.a), p.tipo)
    qui = p.a
  }
  return out + s.slice(qui)
}

export const daOscurare = (testo) => oscura(testo, () => '\u0000') !== String(testo ?? '')

import { markdownToText } from './formattazione.js'

const GREETING_RE = /^(gentile|gentilissim|egregi|spettabile|buongiorno|buonasera|bonjour|salve|ciao|caro|cara)\b/i
const CLOSING_RE = /(cordiali saluti|distinti saluti|cordialmente|a presto|ci sentiamo|grazie e (?:a presto|buona)|un saluto|buon lavoro|resto a disposizione|in attesa di|\bcdt\b)/i

const CLOSINGS = {
  formale: 'Cordiali saluti,',
  professionale: 'Cordiali saluti,',
  cordiale: 'Un caro saluto,',
  informale: 'A presto,',
  diretto: 'Grazie,',
}

export function hasGreeting(text) {
  const first = String(text ?? '').trim().split(/\n/)[0] ?? ''
  return GREETING_RE.test(first.trim())
}

export function hasClosing(text) {
  const tail = String(text ?? '').trim().split(/\n/).slice(-6).join(' ').replace(/\s+/g, ' ')
  return CLOSING_RE.test(tail)
}

export function buildGreeting({ recipientName, tone }) {
  if (recipientName) {
    const formal = tone === 'informale' || tone === 'cordiale' ? 'Ciao' : 'Gentile'
    return `${formal} ${recipientName},`
  }
  if (tone === 'informale') return 'Ciao,'
  return 'Buongiorno,'
}

export function buildClosing(tone) {
  return CLOSINGS[tone] ?? CLOSINGS.professionale
}

export function recipientNameFrom(to) {
  const first = (to ?? [])[0]
  if (!first) return ''
  const match = /^\s*"?([^"<]+?)"?\s*<[^>]+>\s*$/.exec(String(first))
  if (!match) return ''
  const name = match[1].trim()
  return name && !name.includes('@') ? name : ''
}

export function composeBody({ rawBody, tone, to, signOff = true, senderName = '' }) {
  const notes = []
  const material = String(rawBody ?? '').trim()

  if (!material) {
    return { markdown: '', notes: ['Materiale grezzo assente: il corpo dell’email è vuoto.'] }
  }

  const parts = []
  const recipientName = recipientNameFrom(to)

  if (!hasGreeting(material)) {
    parts.push(buildGreeting({ recipientName, tone }))
    parts.push('')
    if (!recipientName) {
      notes.push(
        'Il destinatario non è indicato nella forma «Nome Cognome <indirizzo>»: il saluto è impersonale («Buongiorno,»). Per personalizzarlo, scrivere il nome nel campo `to`.',
      )
    }
  }

  parts.push(material)

  if (signOff && !hasClosing(material)) {
    parts.push('')
    parts.push(senderName ? `${buildClosing(tone)}  \n${senderName}` : buildClosing(tone))
  }

  return { markdown: parts.join('\n').replace(/\n{3,}/g, '\n\n').trim(), notes }
}

export function buildPreheader(markdown, limit = 140) {
  const text = markdownToText(markdown)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !GREETING_RE.test(line))
    .join(' ')
  if (!text) return ''
  if (text.length <= limit) return text
  return `${text.slice(0, limit - 1).replace(/\s+\S*$/, '')}…`
}

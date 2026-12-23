import { escapeHtml } from './utilita.js'

const SIZE = 13

export function privacyOf(profile) {
  const holder = profile?.privacy?.holder
  return holder ? { holder, email: profile.privacy.email || profile.email } : null
}

function sections({ holder, email }) {
  return [
    {
      title: 'Informativa Privacy',
      text: `«I vostri dati di contatto sono trattati e tutelati da ${holder} nel rispetto della normativa vigente sulla protezione dei dati personali (Reg. UE 2016/679). Per richiedere informazioni, variazioni o la cancellazione dei vostri dati potete scrivere a ${email}.»`,
    },
    {
      title: 'Avviso di Riservatezza',
      text: '«Il contenuto di questa e-mail e degli eventuali allegati, è strettamente confidenziale e destinato alla/e persona/e a cui è indirizzato. Se avete ricevuto per errore questa e-mail, vi preghiamo di segnalarcelo immediatamente e di cancellarla dal vostro computer. È fatto divieto di copiare e divulgare il contenuto di questa e-mail. Ogni utilizzo abusivo delle informazioni qui contenute da parte di persone terze o comunque non indicate nella presente e-mail, potrà essere perseguito ai sensi di legge.»',
    },
  ]
}

export function renderInformativaHtml(theme, privacy) {
  if (!privacy) return ''
  const c = theme.color
  const base = `font-family:${theme.font.sans};font-size:${SIZE}px;line-height:1.5;color:${c.graphite};text-align:left;`
  const address = escapeHtml(privacy.email)
  const mail = `<a href="mailto:${address}" style="color:${c.graphite};text-decoration:underline;">${address}</a>`
  return sections(privacy)
    .map(
      ({ title, text }, i) =>
        `<p style="margin:${i ? 12 : 0}px 0 0;${base}font-weight:700;">${escapeHtml(title)}</p>` +
        `<p style="margin:2px 0 0;${base}">${escapeHtml(text).replace(address, mail)}</p>`,
    )
    .join('')
}

export function renderInformativaText(privacy) {
  if (!privacy) return ''
  return sections(privacy)
    .map(({ title, text }) => `${title}\n${text}`)
    .join('\n\n')
}

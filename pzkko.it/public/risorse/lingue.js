import it from './lingue/it.js'
import en from './lingue/en.js'

export const I18N = { it, en }
export const LINGUE = ['it', 'en', 'es', 'fr', 'de', 'pt', 'ru', 'ja', 'zh']

export async function caricaLingua(code) {
  if (!LINGUE.includes(code)) return null
  if (!I18N[code]) {
    const modulo = await import(`./lingue/${code}.js`)
    I18N[code] = modulo.default
  }
  return I18N[code]
}

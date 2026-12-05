// Diretta OS: il catalogo delle bandiere (il pezzo «bandiera», pubblico/bandiera.js). Tutte le bandiere del mondo:
// i 193 stati dell'ONU, Vaticano, Palestina, Kosovo e Taiwan, più Inghilterra, Scozia, Galles, l'Unione Europea, la
// pace, l'arcobaleno, i pirati e quella a scacchi. L'elenco lo scrive strumenti/bandiere.py (bandiere/catalogo.js),
// insieme alle immagini. In più ci sono le nostre, disegnate in casa (strumenti/bandiera-tecnologia.py): la
// «Tecnologia», con i colori e i pixel di pzkko.it, in cima al gruppo «altre».
//   bandiere/disegno/<id>.png   il disegno vero, con le proporzioni ufficiali (Wikipedia, dominio pubblico)
//   bandiere/stoffa/<id>.webp   la foto della stessa bandiera di stoffa, fatta con Replicate partendo dal disegno
//   bandiere/mini/<id>.webp     la miniatura per la regia
// Il pezzo usa la foto se c'è, se no il disegno e la stoffa la fa lui. La prima è la Cina. Lo usano il pezzo, la regia
// e il server (per sapere quali ci sono).
import { CATALOGO, GRUPPI } from './bandiere/catalogo.js'

export { GRUPPI }
// le nostre, fuori dal catalogo generato: una bandiera nostra in cima al gruppo «altre»
const NOSTRE = [
  { id: 'tecnologia', nome: 'Tecnologia', gruppo: 'altre', r: 1.5 },
]
const ALTRE = CATALOGO.filter((b) => b.gruppo === 'altre')
export const BANDIERE = [...CATALOGO.filter((b) => b.gruppo !== 'altre'), ...NOSTRE, ...ALTRE]
export const PRIMA = 'cn'

// i nomi del catalogo di prima (stato.json li ha ancora): valgono come il codice nuovo
const VECCHI = {
  cina: 'cn', italia: 'it', usa: 'us', giappone: 'jp', uk: 'gb', corea: 'kr', francia: 'fr', germania: 'de', spagna: 'es',
  russia: 'ru', ucraina: 'ua', india: 'in', vietnam: 'vn', svizzera: 'ch', svezia: 'se', norvegia: 'no', danimarca: 'dk',
  finlandia: 'fi', grecia: 'gr', turchia: 'tr', olanda: 'nl', belgio: 'be', irlanda: 'ie', austria: 'at', polonia: 'pl',
  inghilterra: 'gb-eng', scozia: 'gb-sct', galles: 'gb-wls', giamaica: 'jm', cuba: 'cu', cile: 'cl', ue: 'eu',
  albania: 'al', andorra: 'ad', armenia: 'am', azerbaigian: 'az', bielorussia: 'by', bosnia: 'ba', bulgaria: 'bg',
  cipro: 'cy', croazia: 'hr', cechia: 'cz', estonia: 'ee', georgia: 'ge', ungheria: 'hu', islanda: 'is', kosovo: 'xk',
  lettonia: 'lv', liechtenstein: 'li', lituania: 'lt', lussemburgo: 'lu', malta: 'mt', moldavia: 'md', monaco: 'mc',
  montenegro: 'me', portogallo: 'pt', romania: 'ro', serbia: 'rs', slovacchia: 'sk', slovenia: 'si', vaticano: 'va',
}
const PER_ID = new Map(BANDIERE.map((b) => [b.id, b]))
// il codice vero di una bandiera (anche dal nome di prima), o null se non c'è
export const bandieraId = (id) => (PER_ID.has(VECCHI[id] ?? id) ? VECCHI[id] ?? id : null)
export const bandieraDi = (id) => PER_ID.get(bandieraId(id)) ?? PER_ID.get(PRIMA)
export const disegnoUrl = (b) => `/bandiere/disegno/${b.id}.png`
export const stoffaUrl = (b) => `/bandiere/stoffa/${b.id}.webp`
export const miniUrl = (b) => `/bandiere/mini/${b.id}.webp`

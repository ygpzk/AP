import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const radice = join(dirname(fileURLToPath(import.meta.url)), '..')
const errori = []
const leggi = (rel) => readFileSync(join(radice, rel), 'utf8')

// File dell'audit UX: ogni apertura di UI e ogni fetch primario deve avere un catch visibile.
const FILE_CONTROLLATI = [
  'public/risorse/avvio.js',
  'public/risorse/attivita.js',
  'public/risorse/adesso-dal-vivo.js',
  'public/risorse/riquadri-discord.js',
  'public/risorse/studio/indice.js',
  'public/portafoglio/portafoglio.js',
  'public/petizione/petizione.js',
]

const inCommento = (src, idx) => {
  const inizioRiga = src.lastIndexOf('\n', idx) + 1
  const prima = src.slice(inizioRiga, idx).trim()
  return prima.startsWith('//') || prima.startsWith('*') || prima.startsWith('/*')
}

for (const rel of FILE_CONTROLLATI) {
  const src = leggi(rel)
  for (const tipo of ['import', 'fetch']) {
    const re = new RegExp(`\\b${tipo}\\s*\\(`, 'g')
    let m
    while ((m = re.exec(src))) {
      if (inCommento(src, m.index)) continue
      const finestra = src.slice(m.index, m.index + 2600)
      const haCatch = /\.catch\s*\(|\bcatch\s*(?:\([^)]*\))?\s*\{/.test(finestra)
      if (!haCatch) {
        const riga = src.slice(0, m.index).split('\n').length
        errori.push(`${rel}:${riga}: ${tipo}() senza un catch visibile entro lo stesso blocco`)
      }
    }
  }
}

const deve = (rel, re, messaggio) => {
  if (!re.test(leggi(rel))) errori.push(`${rel}: ${messaggio}`)
}
const nonDeve = (rel, re, messaggio) => {
  if (re.test(leggi(rel))) errori.push(`${rel}: ${messaggio}`)
}

// Contratti di attesa e recupero sui punti dell'audit.
deve('public/risorse/avvio.js', /function openHere[\s\S]{0,800}segnaAzione\(/, 'openHere deve mostrare subito lo stato di attesa sul controllo')
deve('public/risorse/avvio.js', /function openApp[\s\S]{0,800}segnaAzione\(/, 'openApp deve mostrare subito lo stato di attesa sul controllo')
deve('public/risorse/avvio.js', /addEventListener\('pzkko-apri'[\s\S]{0,400}lancia\(a,[^\n]*origine\)/, 'pzkko-apri deve passare l\'origine a lancia per lo stato di attesa')
deve('public/risorse/avvio.js', /function renderChat[\s\S]{0,900}aria-busy[\s\S]{0,1600}catch/, 'la chat deve avere aria-busy, scheletro e catch con Riprova')
deve('public/risorse/avvio.js', /function renderStudio[\s\S]{0,900}aria-busy[\s\S]{0,1600}catch/, 'lo studio deve avere aria-busy, scheletro e catch con Riprova')
deve('public/risorse/avvio.js', /const setLang = async[\s\S]{0,900}segnaLinguaInCorso[\s\S]{0,1400}aggiornaMenuLingua\(menu, car\(\)\.linguaErrore\)/, 'setLang deve mostrare attesa e errore con Riprova nel menu')
deve('public/risorse/avvio.js', /nessunRisultato/, 'la ricerca deve mostrare il messaggio con la query')
deve('public/risorse/avvio.js', /data-conta role="status" aria-live="polite"/, 'la ricerca deve annunciare il conteggio dei risultati')
deve('public/risorse/avvio.js', /function mostraAttesaVolo[\s\S]{0,500}MIN_VISIBILE_MS/, 'l\'anteprima minima deve comparire solo dopo ~150 ms')
deve('public/risorse/avvio.js', /function segnaAzione[\s\S]{0,1600}mostraAttesaVolo\(/, 'segnaAzione deve usare l\'anteprima minima ritardata')
deve('public/risorse/attivita.js', /export function riprovaAttivita/, 'il widget Adesso deve esportare un tentativo immediato')
deve('public/risorse/attivita.js', /localStorage/, 'il widget Adesso deve conservare l\'ultimo stato noto in locale')
deve('public/risorse/adesso-dal-vivo.js', /riprovaAttivita/, 'il widget Adesso deve avere un pulsante Riprova')
deve('public/risorse/riquadri-discord.js', /aria-busy/, 'i widget Discord devono segnare il contenitore come occupato')
deve('public/risorse/riquadri-discord.js', /data-dw-retry/, 'i widget Discord devono avere Riprova per i dettagli mancanti')
deve('public/risorse/studio/indice.js', /import\(`\.\/esperimenti\/\$\{e\.file\}`\)/, 'lo Studio deve importare gli esperimenti alla prima intersezione')
deve('public/risorse/studio/indice.js', /data-lab-riprova/, 'lo Studio deve avere un Riprova locale per scheda')
deve('public/portafoglio/portafoglio.js', /is-3d/, 'il portafoglio deve mostrare la moneta statica e poi passare al 3D')
nonDeve('public/portafoglio/portafoglio.js', /setTimeout\([^)]*1800\)/, 'il portafoglio non deve avere attese artificiali da 1800 ms')
nonDeve('public/petizione/petizione.js', /2600\s*-/, 'la petizione non deve ritardare la richiesta al server')
nonDeve('public/petizione/petizione.js', /setTimeout\([^)]*chiudi\(\)[^)]*,\s*1900\)/, 'la petizione non deve chiudersi da sola con un timer')
deve('public/petizione/petizione.js', /Invio…[\s\S]{0,200}aria-busy/, 'la petizione deve mostrare Invio… e aria-busy durante l\'invio')

if (errori.length) {
  console.error(`\n✗ controllo attese: ${errori.length} problema${errori.length === 1 ? '' : 'i'}\n`)
  for (const e of errori) console.error(`  - ${e}`)
  console.error('')
  process.exit(1)
}
console.log('✓ controllo attese: import e fetch hanno un catch visibile, gli stati di attesa e recupero ci sono')

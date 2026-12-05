// Diretta OS: le immagini caricate dalla regia, per il pezzo «volantino» (pubblico/volantino.js).
// Arriva un file qualsiasi (POST /api/immagine?nome=…): si riconosce dai primi byte, non dal nome, e si apre con quello
// che c'è sul pc, in quest'ordine:
//   1. i RAW delle fotocamere (CR2, CR3, NEF, ARW, DNG, RAF, ORF, RW2, PEF…): prima il JPEG grande che la fotocamera
//      ci mette dentro (è già sviluppato come lo vedi sul display, e si apre in un attimo), girato come dice il RAW;
//   2. i codec di Windows (immagini.cs → cache/immagini.exe, WIC): JPEG, PNG, GIF, BMP, TIFF, ICO, JPEG XR, DDS e
//      quelli dello Store (HEIF, AVIF, WebP, RAW). Gira la foto come dice l'EXIF e la porta in sRGB;
//   3. ffmpeg: PSD, JPEG XL, JPEG 2000, EXR, HDR, TGA, QOI, PCX, SGI, PNM, DPX, e l'HEIC quando a Windows manca il
//      codec HEVC (succede spesso: l'estensione HEIF da sola non basta).
// Quello che esce è un JPEG (o un PNG, se c'è la trasparenza) di al massimo 2048 pixel di lato: in onda si disegna una
// volta sola su un foglio di carta, non serve di più. Le immagini animate (GIF, APNG, WebP, AVIF) restano quelle che
// sono, perché in onda si devono muovere. L'SVG lo fa diventare PNG la regia, prima di mandarlo.
// Poi si guarda la trasparenza su una copia piccola: quanti punti non sono pieni, dove sta il disegno. Se ce n'è, il
// volantino diventa un ritaglio di carta che segue la sagoma; se no è un foglio stampato.
// Tutto resta in immagini/ (fuori dal repository: sono foto tue), con l'elenco in immagini/indice.json.
// I volantini sono quanti ne vuoi: «volantino» c'è sempre, gli altri (volantino2, volantino3…) nascono quando carichi
// un'immagine e non ce n'è uno vuoto, o col tasto «nuovo volantino». Ognuno è un pezzo vero, con la sua immagine, la
// sua carta, il suo posto e la sua leva; la galleria delle immagini è una sola, in comune.

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'

export const LATO = 2048 // il lato lungo dell'immagine che va in onda
const MASSIMO = 400 * 1024 * 1024 // un file più grande non si prende (un RAW medio è 25-60 MB)
const QUANTE = 300 // oltre, prima se ne cancella qualcuna
export const CARTE = ['bianca', 'crema', 'gialla', 'azzurra', 'rosa', 'verde', 'lilla']
const ANIMATE = { gif: 'image/gif', png: 'image/png', webp: 'image/webp', avif: 'image/avif' }
const TIPI = { jpg: 'image/jpeg', ...ANIMATE }
const RAW = new Set(['cr2', 'cr3', 'crw', 'nef', 'nrw', 'arw', 'srf', 'sr2', 'dng', 'raf', 'orf', 'rw2', 'rwl', 'pef', 'ptx', 'srw', '3fr', 'fff', 'erf', 'kdc', 'dcr', 'dcs', 'k25', 'mef', 'mos', 'mrw', 'iiq', 'x3f', 'gpr', 'raw', 'cap', 'eip', 'bay', 'ari'])

// ── i volantini: i nomi dei pezzi (lo stesso controllo è in pubblico/volantino.js) ──
export const VOLANTINO = /^volantino(?:[2-9]|[1-9]\d{1,5})?$/
const numero = (p) => +(p.slice(9) || 1)
// quali volantini c'erano, da stato.json, prima che il server parta (servono per sapere quali pezzi esistono).
// Prima ce n'era uno solo, salvato come { id, carta }: diventa «volantino»
export function volantiniSalvati(salvato) {
  const pz = salvato?.volantino?.pezzi
  const altri = pz && typeof pz === 'object' ? Object.keys(pz).filter((p) => p !== 'volantino' && VOLANTINO.test(p)) : []
  return ['volantino', ...altri.sort((a, b) => numero(a) - numero(b))]
}

// ── che cosa è: dai primi byte (il nome conta solo dove il formato non ha una firma, come il TGA) ──
const ascii = (b, i, n) => b.toString('latin1', i, i + n)
export function riconosci(b, nome = '') {
  const est = path.extname(nome).slice(1).toLowerCase()
  const r = (formato, o = {}) => ({ formato, raw: false, animata: false, ...o })
  if (b.length < 12) return r('vuoto', { no: 'il file è vuoto' })
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return r('JPEG')
  if (b.readUInt32BE(0) === 0x89504e47) return r('PNG', { animata: pngAnimata(b), est: 'png' })
  if (ascii(b, 0, 4) === 'GIF8') return r('GIF', { animata: gifFotogrammi(b) > 1, est: 'gif' })
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return r('WebP', { animata: ascii(b, 12, 4) === 'VP8X' && !!(b[20] & 0x02), est: 'webp' })
  if (ascii(b, 4, 4) === 'ftyp') {
    const marche = new Set([ascii(b, 8, 4)])
    const fine = Math.min(b.length, b.readUInt32BE(0))
    for (let i = 16; i + 4 <= fine; i += 4) marche.add(ascii(b, i, 4))
    if (marche.has('crx ')) return r('Canon CR3', { raw: true })
    if (marche.has('avis')) return r('AVIF', { animata: true, est: 'avif' })
    if (marche.has('avif')) return r('AVIF')
    if (['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx'].some((m) => marche.has(m))) return r('HEIC')
    if (marche.has('mif1') || marche.has('msf1')) return r('HEIF')
    if (marche.has('jxl ')) return r('JPEG XL')
    if (['jp2 ', 'jpx ', 'jpm '].some((m) => marche.has(m))) return r('JPEG 2000')
    return r('video', { no: 'è un video, non un’immagine' })
  }
  if (b.readUInt32BE(0) === 0x0000000c && ascii(b, 4, 4) === 'JXL ') return r('JPEG XL')
  if (b.readUInt32BE(0) === 0x0000000c && ascii(b, 4, 4) === 'jP  ') return r('JPEG 2000')
  if (b[0] === 0xff && b[1] === 0x0a) return r('JPEG XL')
  if (b.readUInt32BE(0) === 0xff4fff51) return r('JPEG 2000')
  const tiff = ascii(b, 0, 4)
  if (tiff === 'II*\0' || tiff === 'MM\0*') {
    if (ascii(b, 8, 2) === 'CR') return r('Canon CR2', { raw: true })
    const t = tiffTag(b, 0, [0xc612, 0x010f])
    if (t[0xc612] != null) return r('DNG', { raw: true })
    if (RAW.has(est)) return r(`RAW ${est.toUpperCase()}`, { raw: true })
    return r('TIFF')
  }
  if (['IIRO', 'IIRS', 'MMOR'].includes(tiff)) return r('Olympus ORF', { raw: true })
  if (tiff === 'IIU\0') return r('Panasonic RW2', { raw: true })
  if (ascii(b, 0, 15) === 'FUJIFILMCCD-RAW') return r('Fujifilm RAF', { raw: true })
  if (tiff === 'FOVb') return r('Sigma X3F', { raw: true })
  if (ascii(b, 0, 4) === '\0MRM') return r('Minolta MRW', { raw: true })
  if (ascii(b, 6, 8) === 'HEAPCCDR') return r('Canon CRW', { raw: true })
  if (ascii(b, 0, 2) === 'BM') return r('BMP')
  if (b.readUInt32BE(0) === 0x00000100) return r('ICO')
  if (b.readUInt32BE(0) === 0x00000200) return r('CUR')
  if (ascii(b, 0, 4) === '8BPS') return r(b[5] === 2 ? 'PSB' : 'PSD')
  if (ascii(b, 0, 4) === 'DDS ') return r('DDS')
  if (b[0] === 0x49 && b[1] === 0x49 && b[2] === 0xbc) return r('JPEG XR')
  if (ascii(b, 0, 4) === 'qoif') return r('QOI')
  if (b.readUInt32BE(0) === 0x762f3101) return r('EXR')
  if (/^#\?(RADIANCE|RGBE)/.test(ascii(b, 0, 10))) return r('HDR')
  if (ascii(b, 0, 4) === 'SDPX' || ascii(b, 0, 4) === 'XPDS') return r('DPX')
  if (b.readUInt32BE(0) === 0x59a66a95) return r('Sun raster')
  if (b[0] === 0x01 && b[1] === 0xda) return r('SGI')
  if (ascii(b, 0, 9) === 'SIMPLE  =') return r('FITS')
  if (ascii(b, 0, 4) === 'FORM' && ['ILBM', 'PBM '].includes(ascii(b, 8, 4))) return r('IFF')
  if (/^P[1-7]\s/.test(ascii(b, 0, 3))) return r('PNM')
  if (b[0] === 0x0a && b[2] === 0x01 && b[1] <= 5) return r('PCX')
  if (ascii(b, 0, 4) === '%PDF') return r('PDF', { no: 'è un PDF: esportane una pagina come immagine' })
  if (ascii(b, 0, 8) === 'gimp xcf') return r('XCF', { no: 'è un file di GIMP: esportalo come PNG' })
  const testo = ascii(b, 0, Math.min(b.length, 1024)).replace(/^\uFEFF|^ï»¿/, '').trimStart()
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(testo)) return r('SVG', { no: 'un SVG lo trasforma la regia: caricalo da lì' })
  if (['tga', 'icb', 'vda', 'vst'].includes(est)) return r('TGA')
  if (RAW.has(est)) return r(`RAW ${est.toUpperCase()}`, { raw: true })
  return r(est ? est.toUpperCase() : 'sconosciuto', { ignoto: true })
}

// APNG: il blocco acTL arriva prima dei dati dell'immagine
function pngAnimata(b) {
  for (let i = 8; i + 8 <= b.length;) {
    const n = b.readUInt32BE(i), t = ascii(b, i + 4, 4)
    if (t === 'acTL') return true
    if (t === 'IDAT' || t === 'IEND') return false
    i += 12 + n
  }
  return false
}
// quanti fotogrammi ha una GIF (si contano i blocchi immagine, saltando i dati)
function gifFotogrammi(b) {
  let i = 13, n = 0
  if (b[10] & 0x80) i += 3 * (1 << ((b[10] & 7) + 1))
  const salta = () => { while (i < b.length && b[i]) i += b[i] + 1; i++ }
  while (i < b.length) {
    const c = b[i]
    if (c === 0x3b) break
    if (c === 0x21) { i += 2; salta(); continue }
    if (c !== 0x2c) break
    if (++n > 1) return n
    const f = b[i + 9]; i += 10
    if (f & 0x80) i += 3 * (1 << ((f & 7) + 1))
    i++; salta()
  }
  return n
}
// i valori di alcuni tag del primo IFD di un TIFF che comincia a «base» (anche dentro un altro file)
function tiffTag(b, base, voglio) {
  const out = {}
  try {
    const le = ascii(b, base, 2) === 'II', u16 = (i) => (le ? b.readUInt16LE(i) : b.readUInt16BE(i)), u32 = (i) => (le ? b.readUInt32LE(i) : b.readUInt32BE(i))
    const ifd = base + u32(base + 4), n = u16(ifd)
    if (n > 1000) return out
    for (let k = 0; k < n; k++) {
      const e = ifd + 2 + k * 12, tag = u16(e)
      if (voglio.includes(tag)) out[tag] = u16(e + 2) === 3 ? u16(e + 8) : u32(e + 8)
    }
  } catch {}
  return out
}

// ── il JPEG dentro un RAW: tutti i JPEG del file, e si tiene il più grande che un browser sa aprire ──
// (quello dei dati del sensore è un JPEG «lossless», SOF3: quello no). Se ha l'EXIF suo, il verso lo dice lui; se no
// lo dice il RAW (il tag Orientation del primo IFD; nel CR3 sta nel blocco CMT1).
function jpegA(b, i) {
  let p = i + 2, w = 0, h = 0, sof = 0, exif = false
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) return null
    const m = b[p + 1]
    if (m === 0xff) { p++; continue }
    if (m === 0xd9) return { w, h, sof, exif, da: i, fine: p + 2 }
    if ((m >= 0xd0 && m <= 0xd7) || m === 0x01) { p += 2; continue }
    const n = b.readUInt16BE(p + 2)
    if (n < 2) return null
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { sof = m; h = b.readUInt16BE(p + 5); w = b.readUInt16BE(p + 7) }
    if (m === 0xe1 && ascii(b, p + 4, 4) === 'Exif') exif = true
    p += 2 + n
    if (m === 0xda) { // i dati compressi: fino al primo segno che non è un riempitivo o un RST
      for (;;) {
        p = b.indexOf(0xff, p)
        if (p < 0 || p + 1 >= b.length) return null
        const x = b[p + 1]
        if (x === 0 || (x >= 0xd0 && x <= 0xd7)) { p += 2; continue }
        break
      }
    }
  }
  return null
}
export function anteprimaRaw(b) {
  const SOI = Buffer.from([0xff, 0xd8, 0xff])
  let meglio = null, i = b.indexOf(SOI), giri = 0
  while (i >= 0 && giri++ < 4000) {
    const j = jpegA(b, i)
    if (j && [0xc0, 0xc1, 0xc2].includes(j.sof) && j.w >= 160 && j.h >= 120) {
      if (!meglio || j.w * j.h > meglio.w * meglio.h) meglio = j
      i = b.indexOf(SOI, j.fine)
    } else i = b.indexOf(SOI, i + 1)
  }
  if (!meglio) return null
  let verso = 0
  if (!meglio.exif) {
    const t = ascii(b, 0, 4)
    let base = t === 'II*\0' || t === 'MM\0*' || ['IIRO', 'IIRS', 'MMOR', 'IIU\0'].includes(t) ? 0 : -1
    if (base < 0) { const c = b.indexOf('CMT1'); if (c > 0 && c < 1 << 20) base = c + 4 }
    if (base >= 0) verso = tiffTag(b, base, [0x0112])[0x0112] ?? 0
  }
  return { jpg: b.subarray(meglio.da, meglio.fine), w: meglio.w, h: meglio.h, verso: verso >= 1 && verso <= 8 ? verso : 0 }
}

// ── la trasparenza, sulla copia piccola in RGBA ──
// alfa: c'è trasparenza vera (almeno lo 0,3% dei punti non è pieno: bastano gli angoli tondi di un'icona);
// box: dove sta il disegno (alfa sopra 10), da 0 a 1, per tagliare il vuoto attorno; vuota: non c'è niente.
export function studia(px, w, h) {
  let vuoti = 0, x0 = w, y0 = h, x1 = -1, y1 = -1, bordo = 0, nb = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = px[(y * w + x) * 4 + 3]
    if (a < 250) vuoti++
    if (a > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { nb++; if (a < 128) bordo++ }
  }
  const trasparenti = vuoti / (w * h)
  if (x1 < 0) return { vuota: true, alfa: true, trasparenti: 1, bordo: 1, box: [0, 0, 1, 1] }
  const alfa = trasparenti >= 0.003
  const box = alfa ? [x0 / w, y0 / h, (x1 + 1 - x0) / w, (y1 + 1 - y0) / h].map((v) => +v.toFixed(4)) : [0, 0, 1, 1]
  return { vuota: false, alfa, trasparenti: +trasparenti.toFixed(4), bordo: +(bordo / nb).toFixed(3), box }
}

// ── gli attrezzi: l'aiutante C# e ffmpeg ──
function esegui(cmd, args, ms = 120000) {
  return new Promise((ok) => {
    let p
    try { p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }) } catch { ok({ c: -1, out: Buffer.alloc(0), err: '' }); return }
    const out = [], err = []
    const fra = setTimeout(() => { try { p.kill() } catch {} }, ms)
    p.stdout.on('data', (d) => out.push(d))
    p.stderr.on('data', (d) => { if (err.length < 40) err.push(d) })
    p.on('error', () => {})
    p.on('close', (c) => { clearTimeout(fra); ok({ c, out: Buffer.concat(out), err: Buffer.concat(err).toString('utf8') }) })
  })
}
// le misure di un PNG, dall'intestazione
const pngMisure = (f) => { try { const b = fs.readFileSync(f).subarray(16, 24); return [b.readUInt32BE(0), b.readUInt32BE(4)] } catch { return null } }

// nuovoPezzo(p) e toltoPezzo(p): il server sa che è nato o se n'è andato un volantino (la leva, i posti, i muri)
export function creaImmagini({ qui, log, stato, salvato, diStato, salva, nuovoPezzo = () => {}, toltoPezzo = () => {} }) {
  const DIR = path.resolve(qui, process.env.DIRETTA_IMMAGINI ?? 'immagini')
  const INDICE = path.join(DIR, 'indice.json')
  fs.mkdirSync(DIR, { recursive: true })
  let lista = []
  try { lista = JSON.parse(fs.readFileSync(INDICE, 'utf8')).filter((x) => x?.id && fs.existsSync(path.join(DIR, x.file))) } catch {}
  // i volantini, in ordine: pezzo → { id dell'immagine o null, carta }
  const sv = salvato.volantino ?? {}, prima = sv.pezzi && typeof sv.pezzi === 'object' ? sv.pezzi : { volantino: sv }
  const fogli = new Map(volantiniSalvati(salvato).map((p) => {
    const v = prima[p] ?? {}
    return [p, { id: lista.some((x) => x.id === v.id) ? v.id : null, carta: CARTE.includes(v.carta) ? v.carta : 'bianca' }]
  }))
  let giro = 0
  delete stato.volantino
  function pubblica() {
    const pezzi = {}
    for (const [p, f] of fogli) {
      const x = lista.find((y) => y.id === f.id) ?? null
      pezzi[p] = { id: x?.id ?? null, file: x?.file ?? null, w: x?.w ?? 0, h: x?.h ?? 0, alfa: !!x?.alfa, box: x?.box ?? [0, 0, 1, 1], animata: !!x?.animata, nome: x?.nome ?? '', formato: x?.formato ?? '', carta: f.carta }
    }
    stato.volantini = { pezzi, quante: lista.length, giro }
  }
  pubblica()
  // un volantino nuovo: il primo numero libero, in fila con gli altri
  function nuovoFoglio(id = null, carta = 'bianca') {
    let n = 2
    while (fogli.has(`volantino${n}`)) n++
    const p = `volantino${n}`
    fogli.set(p, { id, carta })
    const ordinati = [...fogli].sort(([a], [b]) => numero(a) - numero(b))
    fogli.clear(); for (const [q, f] of ordinati) fogli.set(q, f)
    nuovoPezzo(p)
    return p
  }
  // dove va un'immagine appena caricata: sul volantino chiesto se è vuoto, se no sul primo vuoto, se no su uno nuovo
  function metti(id, chiesto) {
    const p = fogli.get(chiesto)?.id === null ? chiesto : [...fogli].find(([, f]) => !f.id)?.[0]
    if (!p) return nuovoFoglio(id)
    fogli.get(p).id = id
    return p
  }
  const nomeDi = (p) => (p === 'volantino' ? 'volantino' : `volantino ${p.slice(9)}`)
  function scriviIndice() {
    const t = `${INDICE}.nuovo`
    try { fs.writeFileSync(t, JSON.stringify(lista, null, 1)); fs.renameSync(t, INDICE) } catch (e) { log('immagini: indice non scritto,', e.message) }
  }
  const cambiato = () => { giro++; pubblica(); diStato(); salva() }

  // l'aiutante dei codec di Windows: compilato una volta (e di nuovo quando immagini.cs cambia)
  let exe
  function aiutante() {
    if (exe !== undefined) return exe
    const cs = path.join(qui, 'immagini.cs'), out = path.join(qui, 'cache', 'immagini.exe'), FW = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319'
    try {
      const vecchio = fs.existsSync(out) ? fs.statSync(out).mtimeMs : 0
      if (fs.existsSync(cs) && (!vecchio || fs.statSync(cs).mtimeMs > vecchio)) {
        fs.mkdirSync(path.dirname(out), { recursive: true })
        const r = spawnSync(`${FW}\\csc.exe`, ['/nologo', '/target:exe', '/platform:x64', '/optimize+', `/out:${out}`,
          `/reference:${FW}\\System.Runtime.dll`, `/reference:${FW}\\System.Runtime.WindowsRuntime.dll`, `/reference:${FW}\\System.Runtime.InteropServices.WindowsRuntime.dll`,
          '/reference:C:\\Windows\\System32\\WinMetadata\\Windows.Foundation.winmd', '/reference:C:\\Windows\\System32\\WinMetadata\\Windows.Graphics.winmd',
          '/reference:C:\\Windows\\System32\\WinMetadata\\Windows.Storage.winmd', cs], { stdio: 'ignore', windowsHide: true })
        log(r.status === 0 ? 'immagini: aiutante dei codec di Windows compilato' : `immagini: aiutante non compilato (csc ${r.status}), resta ffmpeg`)
      }
      exe = fs.existsSync(out) ? out : null
    } catch (e) { log('immagini: aiutante non compilato,', e.message); exe = null }
    return exe
  }

  // i codec di Windows: { w, h, ext, mini } oppure { no }
  async function conWindows(entrata, uscita, verso = 0) {
    const x = aiutante()
    if (!x) return { no: 'aiutante di Windows non compilato' }
    const r = await esegui(x, [entrata, uscita, String(LATO), ...(verso ? [String(verso)] : [])])
    let j = null
    try { j = JSON.parse(r.out.toString('utf8').trim().split(/\r?\n/).pop()) } catch {}
    if (!j?.ok) return { no: j?.dice ?? `immagini.exe è uscito con ${r.c}` }
    let mini = null
    try { mini = fs.readFileSync(`${uscita}.rgba`); fs.unlinkSync(`${uscita}.rgba`) } catch {}
    if (!mini || mini.length !== j.mw * j.mh * 4) return { no: 'la copia piccola non è venuta' }
    return { w: j.w, h: j.h, ow: j.ow, oh: j.oh, ext: j.ext, mini, mw: j.mw, mh: j.mh, fotogrammi: j.fotogrammi, via: j.codec || 'Windows' }
  }
  // ffmpeg: prima un PNG grande (con l'alfa), poi la copia piccola per studiarla; se non c'è trasparenza diventa JPEG
  async function conFfmpeg(entrata, uscita, formato) {
    const png = `${uscita}.png`, prima = formato === 'EXR' ? ['-apply_trc', 'iec61966_2_1'] : []
    const r = await esegui('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...prima, '-i', entrata, '-frames:v', '1',
      '-vf', `scale='min(${LATO},iw)':'min(${LATO},ih)':force_original_aspect_ratio=decrease`, '-pix_fmt', 'rgba', png])
    const m = r.c === 0 && pngMisure(png)
    if (!m) { try { fs.unlinkSync(png) } catch {} return { no: r.c === -1 ? 'ffmpeg non c’è' : (r.err.trim().split(/\r?\n/).pop() || 'ffmpeg non la apre') } }
    const [w, h] = m, k = Math.min(1, 320 / Math.max(w, h)), mw = Math.max(1, Math.round(w * k)), mh = Math.max(1, Math.round(h * k))
    const p = await esegui('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', png, '-vf', `scale=${mw}:${mh}:flags=area`, '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'])
    if (p.out.length !== mw * mh * 4) return { no: 'ffmpeg: la copia piccola non è venuta' }
    let ext = 'png'
    if (!studia(p.out, mw, mh).alfa) {
      const j = await esegui('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', png, '-q:v', '2', `${uscita}.jpg`])
      if (j.c === 0 && fs.existsSync(`${uscita}.jpg`)) { ext = 'jpg'; try { fs.unlinkSync(png) } catch {} }
    }
    return { w, h, ow: w, oh: h, ext, mini: p.out, mw, mh, fotogrammi: 1, via: 'ffmpeg' }
  }

  // ── una immagine nuova: la si apre, la si studia, va in cima all'elenco e su un volantino (vuoto, o nuovo) ──
  async function nuova(tmp, nome, chiesto) {
    const dati = fs.readFileSync(tmp)
    const id = crypto.createHash('sha1').update(dati).digest('hex').slice(0, 16)
    const gia = lista.find((x) => x.id === id)
    if (gia) {
      const dove = [...fogli].find(([, f]) => f.id === id)?.[0]
      if (dove) return { ok: true, immagine: gia, pezzo: dove, dice: `c’era già: è sul ${nomeDi(dove)}` }
      const p = metti(id, chiesto); cambiato()
      return { ok: true, immagine: gia, pezzo: p, dice: `c’era già: va sul ${nomeDi(p)}` }
    }
    if (lista.length >= QUANTE) return { ok: false, dice: `ce ne sono già ${QUANTE}: cancellane qualcuna` }
    const f = riconosci(dati, nome)
    if (f.no) return { ok: false, dice: f.no }
    const uscita = path.join(DIR, id)
    let r = { no: 'nessuno la sa aprire' }, prove = []
    // 1. il RAW: il JPEG che c'è dentro, se è grande abbastanza
    if (f.raw) {
      const a = anteprimaRaw(dati)
      if (a && Math.max(a.w, a.h) >= 1600) {
        const j = `${uscita}.anteprima.jpg`
        fs.writeFileSync(j, a.jpg)
        r = await conWindows(j, uscita, a.verso)
        if (r.no) { prove.push(`anteprima: ${r.no}`); r = await conFfmpeg(j, uscita, 'JPEG') }
        try { fs.unlinkSync(j) } catch {}
        if (!r.no) r.via = `JPEG dentro il ${f.formato} (${a.w} × ${a.h})`
        else prove.push(`anteprima: ${r.no}`)
      } else prove.push(a ? `l’anteprima dentro è piccola (${a.w} × ${a.h})` : 'dentro non c’è un JPEG')
      // (se l'anteprima è piccola, Windows sviluppa il RAW intero; se nemmeno lui ci riesce, va bene anche la piccola)
      if (r.no) {
        r = await conWindows(tmp, uscita)
        if (r.no) prove.push(`Windows: ${r.no}`)
      }
      if (r.no && a) {
        const j = `${uscita}.anteprima.jpg`
        fs.writeFileSync(j, a.jpg)
        r = await conWindows(j, uscita, a.verso)
        try { fs.unlinkSync(j) } catch {}
      }
    }
    // 2. i codec di Windows, 3. ffmpeg (all'HEIC di solito manca il codec HEVC di Windows: prima ffmpeg, che è più svelto)
    if (!f.raw) {
      const ordine = /HEIC|HEIF/.test(f.formato) ? [conFfmpeg, conWindows] : [conWindows, conFfmpeg]
      for (const via of ordine) {
        r = via === conFfmpeg ? await conFfmpeg(tmp, uscita, f.formato) : await conWindows(tmp, uscita)
        if (!r.no) break
        prove.push(`${via === conFfmpeg ? 'ffmpeg' : 'Windows'}: ${r.no}`)
      }
    }
    if (r.no) {
      log(`immagini: «${nome}» (${f.formato}) non si apre:`, prove.join('; '))
      const motivo = /HEIC|HEIF/.test(f.formato) ? 'serve ffmpeg, o l’estensione «HEVC Video Extensions» dallo Store'
        : f.raw ? 'Windows non ha l’estensione «Raw Image Extension» e dentro non c’è un JPEG'
        : f.ignoto ? 'il formato non lo conosce nessuno' : 'né Windows né ffmpeg la sanno aprire'
      return { ok: false, dice: `${f.formato}: ${motivo}` }
    }
    const s = studia(r.mini, r.mw, r.mh), animata = !!(f.animata && ANIMATE[f.est])
    // (un'animata può cominciare vuota, con una dissolvenza: vale come trasparente, la sagoma la fa il volantino)
    if (s.vuota && !animata) { for (const e of ['png', 'jpg']) try { fs.unlinkSync(`${uscita}.${e}`) } catch {} return { ok: false, dice: 'è tutta trasparente: non c’è niente da stampare' } }
    // le animate restano come sono (il browser le sa muovere): il fotogramma aperto serviva solo a studiarle
    let file = `${id}.${r.ext}`
    if (animata) {
      try { fs.unlinkSync(`${uscita}.${r.ext}`) } catch {}
      file = `${id}.${f.est}`
      fs.copyFileSync(tmp, path.join(DIR, file))
    }
    // (di un'animata si è studiato solo il primo fotogramma: il disegno può andare dappertutto, quindi non si taglia)
    if (animata) s.box = [0, 0, 1, 1]
    const x = {
      id, nome: String(nome || 'immagine').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').slice(0, 90) || 'immagine', formato: f.formato, file,
      w: r.w, h: r.h, ow: r.ow, oh: r.oh, alfa: s.alfa, trasparenti: s.trasparenti, box: s.box,
      animata, byte: dati.length, via: r.via, alle: Date.now(),
    }
    lista.unshift(x)
    const p = metti(id, chiesto)
    scriviIndice(); cambiato()
    log(`immagini: «${x.nome}» ${x.formato} ${x.ow} × ${x.oh} (${x.via}), ${x.alfa ? `trasparente (${Math.round(x.trasparenti * 100)}% dei punti non pieni)` : 'piena'}${x.animata ? ', animata' : ''}, sul ${nomeDi(p)}`)
    return { ok: true, immagine: x, pezzo: p, dice: `${x.alfa ? 'trasparente: diventa un ritaglio di carta' : 'piena: diventa un volantino stampato'}, sul ${nomeDi(p)}` }
  }

  // le immagini si aprono una alla volta (un RAW sviluppato da Windows tiene occupato un core per qualche secondo)
  let coda = Promise.resolve()
  function ricevi(req, res, u) {
    const rispondi = (code, j) => { if (!res.headersSent) res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(j)) }
    const nome = (u.searchParams.get('nome') ?? '').slice(0, 200), chiesto = u.searchParams.get('pezzo') ?? ''
    const tmp = path.join(DIR, `arriva-${process.pid}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${path.extname(nome).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6)}`)
    const lungo = +req.headers['content-length'] || 0
    if (lungo > MASSIMO) { rispondi(413, { ok: false, dice: `è troppo grande (più di ${MASSIMO / 1048576} MB)` }); req.resume(); return }
    const out = fs.createWriteStream(tmp)
    let n = 0, rotto = false
    const butta = () => { try { fs.unlinkSync(tmp) } catch {} }
    req.on('data', (d) => {
      n += d.length
      if (n > MASSIMO && !rotto) { rotto = true; out.destroy(); butta(); rispondi(413, { ok: false, dice: 'è troppo grande' }); req.destroy() }
    })
    req.on('aborted', () => { rotto = true; out.destroy(); butta() })
    req.pipe(out)
    out.on('error', () => { if (!rotto) { rotto = true; butta(); rispondi(500, { ok: false, dice: 'non riesco a scriverla sul disco' }) } })
    out.on('finish', () => {
      if (rotto) return
      if (!n) { butta(); rispondi(400, { ok: false, dice: 'il file è vuoto' }); return }
      coda = coda.then(() => nuova(tmp, nome, chiesto)).catch((e) => ({ ok: false, dice: e.message })).then((r) => { butta(); rispondi(r.ok ? 200 : 415, r) })
    })
  }

  return {
    // POST /api/immagine (il file), GET /api/immagini (l'elenco), GET /immagini/<file> (l'immagine pronta)
    servi(req, res, p, u) {
      if (p === '/api/immagine' && req.method === 'POST') { ricevi(req, res, u); return true }
      if (p === '/api/immagini') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ lista, volantini: Object.fromEntries(fogli), carte: CARTE }))
        return true
      }
      const m = /^\/immagini\/([0-9a-f]{16}\.(jpg|png|gif|webp|avif))$/.exec(p)
      if (m) {
        fs.readFile(path.join(DIR, m[1]), (e, d) => {
          if (e) res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('non c’è')
          else res.writeHead(200, { 'Content-Type': TIPI[m[2]], 'Cache-Control': 'max-age=31536000, immutable' }).end(d) // (il nome è il contenuto: non cambia mai)
        })
        return true
      }
      return false
    },
    // dalla regia: un volantino nuovo (vuoto, o con un'immagine della galleria), quale immagine va su un volantino, su
    // che carta, un volantino da togliere, un'immagine da cancellare. Il volantino nuovo torna indietro: { pezzo }
    azione(a) {
      const c = (id) => typeof id === 'string' && lista.some((x) => x.id === id)
      let fatto = true
      if (a.nuovo === true) {
        if (a.scegli != null && !c(a.scegli)) return false
        const da = fogli.get(a.pezzo)
        fatto = { pezzo: nuovoFoglio(a.scegli ?? null, da?.carta ?? 'bianca') }
      } else if (typeof a.via === 'string') {
        const x = lista.find((y) => y.id === a.via)
        if (!x) return false
        try { fs.unlinkSync(path.join(DIR, x.file)) } catch {}
        lista = lista.filter((y) => y !== x)
        for (const f of fogli.values()) if (f.id === x.id) f.id = null // (i volantini che l'avevano restano vuoti)
        scriviIndice()
        log(`immagini: «${x.nome}» cancellata`)
      } else {
        const p = a.pezzo ?? 'volantino', f = fogli.get(p)
        if (!f) return false
        if (a.togli === true) {
          // «volantino» resta sempre (è il primo, e il suo link può stare in Camo): si svuota soltanto
          if (p === 'volantino') f.id = null
          else { fogli.delete(p); toltoPezzo(p); log(`immagini: ${nomeDi(p)} tolto`) }
        } else if (a.scegli === null || c(a.scegli)) f.id = a.scegli
        else if (CARTE.includes(a.carta)) f.carta = a.carta
        else return false
      }
      cambiato()
      return fatto
    },
    // i volantini che ci sono, in ordine («volantino» per primo)
    pezzi: () => [...fogli.keys()],
    ha: (p) => fogli.has(p),
    salvaDati: () => ({ pezzi: Object.fromEntries([...fogli].map(([p, f]) => [p, { id: f.id, carta: f.carta }])) }),
    // all'avvio: i file arrivati a metà (il server si è chiuso mentre li riceveva) si buttano, se hanno più di un'ora
    pulisci() {
      try {
        for (const f of fs.readdirSync(DIR)) {
          const q = path.join(DIR, f)
          if (/^arriva-|\.anteprima\.jpg$|\.rgba$|\.nuovo$/.test(f) && Date.now() - fs.statSync(q).mtimeMs > 3600e3) fs.unlinkSync(q)
        }
      } catch {}
    },
  }
}

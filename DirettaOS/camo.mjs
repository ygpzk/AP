// Diretta OS · Camo Studio: i dati nativi.
//
// Camo Studio non ha porte né API, ma quello che serve lo scrive da solo nella sua cartella
// (%APPDATA%\Reincubate\Camo). Qui si legge quello, e basta: niente ffmpeg, niente webcam, niente immagini da
// indovinare.
//   camo.config                    il profilo che manda in onda (1920 × 1080 a 60) e la scena attuale
//   Presets\DEFAULT.config         per ogni telefono: la fotocamera scelta (la lente), specchio, zoom, pan, fuoco,
//                                  esposizione, bianco
//   Overlays\<scena>.camoscene     la scena: uno zip con dentro un json. I suoi livelli: quello web (il nostro
//                                  /o/tutto, e se è nascosto), la webcam con zoom, sfondo e ritocco
//   Logs\camo_studio<giorno>.log   acceso o chiuso, la versione, il telefono che si collega e si stacca, e chi sta
//                                  leggendo la webcam virtuale (Discord)
//   Audio\default.cas              il volume e il muto del mixer
// I file si leggono solo quando cambiano (li segnala Windows), un attimo dopo l'ultima scrittura: Camo li salva a
// raffica mentre muovi un cursore, e un file aperto da un altro in quel momento è un salvataggio che gli fallisce.
// Il registro si legge dalla coda, ogni due secondi, solo le righe nuove.
//
// Per guardarli a mano: `node camo.mjs` li stampa una volta; `node camo.mjs --segui` anche quando cambiano.
// DIRETTA_CAMO_DATI=<cartella> fa leggere un'altra cartella (per le prove).

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

export const CARTELLA = process.env.DIRETTA_CAMO_DATI || path.join(process.env.APPDATA ?? '', 'Reincubate', 'Camo')

// ── la lente: la fotocamera che Camo ha scelto sul telefono ──
// Le due ottiche dell'iPhone hanno un nome fisso: …built-in_video:5 è il grandangolo (0,5×), …built-in_video:0 la
// principale (1,0×). Per le fotocamere che la regola non conosce vale quello che hai insegnato dalla regia (impara),
// e se no lo zoom scritto nel nome.
export const lenteNota = (id) => typeof id !== 'string' ? null : /built-in_video:5(\D|$)/.test(id) ? '05' : /built-in_video:0(\D|$)/.test(id) ? '10' : null
export function lenteDi(id, impara = {}) {
  if (typeof id !== 'string' || !id) return null
  const nota = lenteNota(id)
  if (nota) return nota
  if (impara?.[id] === '05' || impara?.[id] === '10') return impara[id]
  return +(/zoom=([\d.]+)/.exec(id)?.[1] ?? 1) < 1 ? '05' : '10'
}

// ── la scena: il primo .json dentro lo zip ──
// (il resto sono le miniature e le immagini; la tabella in fondo allo zip dice dove sta ogni file)
export function jsonDaZip(buf) {
  const fine = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  if (fine < 0 || fine + 22 > buf.length) return null
  const quanti = buf.readUInt16LE(fine + 10)
  let p = buf.readUInt32LE(fine + 16)
  for (let i = 0; i < quanti && p + 46 <= buf.length && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const metodo = buf.readUInt16LE(p + 10), lungo = buf.readUInt32LE(p + 20)
    const nomeL = buf.readUInt16LE(p + 28), extraL = buf.readUInt16LE(p + 30), notaL = buf.readUInt16LE(p + 32), dove = buf.readUInt32LE(p + 42)
    if (/\.json$/i.test(buf.toString('utf8', p + 46, p + 46 + nomeL)) && dove + 30 <= buf.length) {
      const da = dove + 30 + buf.readUInt16LE(dove + 26) + buf.readUInt16LE(dove + 28)
      const dati = buf.subarray(da, da + lungo)
      const testo = metodo === 0 ? dati : metodo === 8 ? zlib.inflateRawSync(dati) : null
      return testo ? JSON.parse(testo.toString('utf8').replace(/^\uFEFF/, '')) : null
    }
    p += 46 + nomeL + extraL + notaL
  }
  return null
}

// ── il file della scena: leggerlo e riscriverlo senza dipendenze ──
// Un .camoscene è uno zip normale. Per rimettere in onda il livello web basta cambiare un booleano nel JSON, ma per
// riscriverlo serve un lettore/scrittore di zip: qui c'è il minimo (le voci si riscrivono non compresse, il JSON
// compresso si sgonfia per leggerlo). Camo accetta lo stesso file: è lo zip di sempre, con dentro i byte nuovi.
const CRC32 = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
  return t
})()
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC32[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
export function leggiZip(buf) {
  const fine = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  if (fine < 0 || fine + 22 > buf.length) return null
  const quanti = buf.readUInt16LE(fine + 10)
  let p = buf.readUInt32LE(fine + 16)
  const voci = []
  for (let i = 0; i < quanti && p + 46 <= buf.length && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const metodo = buf.readUInt16LE(p + 10), comp = buf.readUInt32LE(p + 20), nomeL = buf.readUInt16LE(p + 28)
    const extraL = buf.readUInt16LE(p + 30), notaL = buf.readUInt16LE(p + 32), dove = buf.readUInt32LE(p + 42)
    const nome = buf.toString('utf8', p + 46, p + 46 + nomeL)
    const da = dove + 30 + buf.readUInt16LE(dove + 26) + buf.readUInt16LE(dove + 28)
    const grezzi = buf.subarray(da, da + comp)
    // (si tiene il contenuto vero, non i byte compressi: riscrivendo lo zip le voci restano leggibili)
    let dati = grezzi
    if (metodo === 8) { try { dati = zlib.inflateRawSync(grezzi) } catch { dati = grezzi } }
    voci.push({ nome, metodo: metodo === 8 ? 0 : metodo, dati })
    p += 46 + nomeL + extraL + notaL
  }
  return voci
}
export function scriviZip(voci) {
  const pezzi = [], centrale = []
  let dove = 0
  for (const v of voci) {
    const nome = Buffer.from(v.nome, 'utf8')
    const dati = Buffer.from(v.dati)
    const crc = crc32(dati)
    const locale = Buffer.alloc(30)
    locale.writeUInt32LE(0x04034b50, 0); locale.writeUInt16LE(20, 4); locale.writeUInt16LE(0, 6); locale.writeUInt16LE(0, 8)
    locale.writeUInt16LE(0x0021, 10); locale.writeUInt16LE(0, 12); locale.writeUInt32LE(crc, 14)
    locale.writeUInt32LE(dati.length, 18); locale.writeUInt32LE(dati.length, 22); locale.writeUInt16LE(nome.length, 26); locale.writeUInt16LE(0, 28)
    pezzi.push(locale, nome, dati)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0, 8); c.writeUInt16LE(0, 10)
    c.writeUInt16LE(0x0021, 12); c.writeUInt16LE(0, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(dati.length, 20); c.writeUInt32LE(dati.length, 24)
    c.writeUInt16LE(nome.length, 28); c.writeUInt32LE(dove, 42)
    centrale.push(c, nome)
    dove += locale.length + nome.length + dati.length
  }
  const c = Buffer.concat(centrale), fine = Buffer.alloc(22)
  fine.writeUInt32LE(0x06054b50, 0); fine.writeUInt16LE(voci.length, 8); fine.writeUInt16LE(voci.length, 10)
  fine.writeUInt32LE(c.length, 12); fine.writeUInt32LE(dove, 16)
  return Buffer.concat([...pezzi, c, fine])
}
// il livello web di Diretta OS nella scena di Camo (quello che porta a questa porta), da rimettere in onda
export function mostraLivello({ cartella = CARTELLA, porta = 2350 } = {}) {
  let conf, file
  try {
    conf = JSON.parse((fs.readFileSync(path.join(cartella, 'camo.config'), 'utf8') ?? '').replace(/^\uFEFF/, ''))
    const id = conf?.currentSceneId
    if (typeof id !== 'string' || !/^[\w-]+$/.test(id)) return { ok: false, dice: 'nessuna scena aperta in camo' }
    file = path.join(cartella, 'Overlays', `${id}.camoscene`)
  } catch (e) { return { ok: false, dice: `camo.config non si legge (${e.message})` } }
  let voci
  try { voci = leggiZip(fs.readFileSync(file)) } catch (e) { return { ok: false, dice: `la scena non si legge (${e.message})` } }
  if (!voci?.length) return { ok: false, dice: 'la scena non ha file dentro' }
  let cambiato = false, trovato = false
  for (const v of voci) {
    if (!/\.json$/i.test(v.nome)) continue
    let j
    try {
      const testo = v.metodo === 0 ? v.dati : v.metodo === 8 ? zlib.inflateRawSync(v.dati) : null
      j = testo && JSON.parse(testo.toString('utf8').replace(/^\uFEFF/, ''))
    } catch { continue }
    for (const e of Array.isArray(j?.elements) ? j.elements : []) {
      const w = e?.type?.web?._0
      if (!w || typeof w.url !== 'string') continue
      let u
      try { u = new URL(w.url) } catch { continue }
      if (!['localhost', '127.0.0.1'].includes(u.hostname) || +u.port !== +porta || !u.pathname.startsWith('/o/')) continue
      trovato = true
      if (e.settings?.isHidden) { e.settings.isHidden = false; cambiato = true }
    }
    v.dati = Buffer.from(JSON.stringify(j), 'utf8')
    v.metodo = 0
  }
  if (!trovato) return { ok: false, dice: 'in questa scena non c’è il livello web di diretta os' }
  if (!cambiato) return { ok: true, cambiato: false, file }
  const nuovo = `${file}.nuovo`
  try {
    fs.writeFileSync(nuovo, scriviZip(voci))
    fs.renameSync(nuovo, file)
  } catch (e) {
    try { fs.unlinkSync(nuovo) } catch {}
    return { ok: false, dice: `non riesco a scrivere la scena (${e.message})` }
  }
  return { ok: true, cambiato: true, file }
}

// i livelli che servono: quelli web e le webcam, con il loro posto nella tela (da 0 a 1)
export function leggiScena(j) {
  if (!j || typeof j !== 'object') return null
  const web = [], camere = []
  for (const e of Array.isArray(j.elements) ? j.elements : []) {
    const s = e?.settings ?? {}
    const posto = { x: +s.xPosition || 0, y: +s.yPosition || 0, w: +s.width || 0, h: +s.height || 0, nascosto: !!s.isHidden, opacita: Number.isFinite(s.opacity) ? s.opacity : 1 }
    const w = e?.type?.web?._0, f = e?.type?.feed?._0
    if (w && typeof w.url === 'string') web.push({ url: w.url, ...posto })
    if (f) camere.push({ id: typeof f.deviceID === 'string' ? f.deviceID : null, nome: typeof f.deviceName === 'string' ? f.deviceName : null, predefinita: !!f.defaultDevice, conf: f.deviceConfiguration ?? {}, ...posto })
  }
  return { id: String(j.id ?? ''), nome: String(j.name ?? '').slice(0, 60), web, camere }
}

// ── il registro: una riga → cosa è successo ──
// [+1261202@01:41:57][ERR] [SessionObserver] Starting new session streaming to 'Discord', PID=24780, Version=1.0.9270
//  fuso, anno mese giorno, ora (quella del pc), il livello (scrive tutto come ERR), chi parla, cosa dice
const RIGA = /^\[[+-]\d{1,2}?(\d\d)(\d\d)(\d\d)@(\d\d):(\d\d):(\d\d)\]\[\w+\] \[([^\]]+)\] (.*)$/
export function rigaLog(riga) {
  const m = RIGA.exec(riga.endsWith('\r') ? riga.slice(0, -1) : riga) // (le righe finiscono alla Windows)
  return m ? { t: new Date(2000 + +m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(), chi: m[7], dice: m[8] } : null
}
// Chi legge la webcam virtuale. Camo ne segue uno solo, il primo che l'ha aperta («la sessione»): chi si aggiunge
// dopo non lo scrive. Quando il primo smette e un altro sta ancora leggendo, scrive «Connected to different app»: la
// sessione passa a quello. (Visto sul registro vero del 2 dicembre 2026: Discord che smette mentre l'occhio guarda dà
// «Connected to different app 'ffmpeg.exe' … ending previous session (Discord)»; l'occhio che si accende mentre
// Discord legge non dà niente.)
// Quindi: se la sessione è di Discord, Discord sta leggendo, ed è certo. Se la sessione è del nostro lettore (ffmpeg),
// perché ha aperto per primo, Camo non dice se intanto legge anche qualcun altro: non si sa finché il lettore non chiude.
const NOSTRO = /^ffmpeg(\.exe)?$/i
export function creaRegistro() {
  const R = { aperto: null, avviato: 0, versione: null, gpu: null, sessione: null, usb: null, cavo: null, wifi: null }
  const azzera = () => { R.sessione = null; R.usb = R.cavo = R.wifi = null }
  const entra = (app, pid, versione, t) => {
    const stesso = R.sessione && R.sessione.grezzo === app && R.sessione.pid === pid
    R.sessione = { app: app.replace(/\.exe$/i, ''), grezzo: app, pid, versione: versione || null, da: stesso ? R.sessione.da : t, nostro: NOSTRO.test(app) }
  }
  R.riga = (riga) => {
    const r = rigaLog(riga)
    if (!r) return false
    const { t, chi, dice } = r
    let x
    if (chi === 'ApplicationMain') {
      if (dice.startsWith('Process started at')) { R.aperto = true; R.avviato = t; azzera() }
      else if ((x = /^App version: Camo Studio ([\d.]+)/.exec(dice))) R.versione = x[1].split('.').slice(0, 3).join('.')
      else if (dice.startsWith('Application exiting')) { R.aperto = false; azzera() }
      else return false
    } else if (chi === 'VideoPipeline') {
      if ((x = /^Using hw acceleration device: (.+)$/.exec(dice))) R.gpu = x[1].trim()
      else return false
    } else if (chi === 'SessionObserver') {
      if ((x = /^Starting new session streaming to '([^']*)', PID=(\d+), Version=(.*)$/.exec(dice))) entra(x[1], +x[2], x[3].trim(), t)
      else if ((x = /^Connected to different app '([^']*)', PID=(\d+), Version=([^,]*), ending previous session/.exec(dice))) entra(x[1], +x[2], x[3].trim(), t)
      else if ((x = /^Reconnected to same app \('([^']*)', PID=(\d+), Version=([^)]*)\)/.exec(dice))) entra(x[1], +x[2], x[3].trim(), t)
      // (dopo un passaggio la fine è di quello di prima, e la sessione è già dell'altro: non la tocca)
      else if ((x = /^Ending '([^']*)' session after/.exec(dice))) { if (R.sessione?.grezzo === x[1]) R.sessione = null }
      else return false
    } else if (chi === 'iOSConnection' || chi === 'WirelessConnection' || chi === 'PhoneDevice') {
      const filo = chi === 'WirelessConnection' ? 'wifi' : 'cavo'
      if ((x = /^iOS get_device_list returned (-?\d+) devices/.exec(dice))) R.usb = Math.max(0, +x[1])
      else if (/^Using protocol version \d+/.test(dice)) R[filo] = true
      else if (/Disconnected, app closed or device unplugged/.test(dice)) R[filo] = false
      else if (chi === 'PhoneDevice' && /Got Bye/.test(dice)) { if (R.cavo) R.cavo = false; if (R.wifi) R.wifi = false }
      else return false
    } else return false
    return true
  }
  return R
}

// ── tutto insieme: quello che la regia e i pezzi vogliono sapere, già in ordine ──
const tondo = (v, d, n = 3) => (Number.isFinite(+v) ? +(+v).toFixed(n) : d)
const pari = (a, b) => Math.abs(a - b) < 0.01
export function componi({ config, preset, scena, audio, registro, processo = null, porta = 2350 }) {
  const P = preset?.devicesSettings && typeof preset.devicesSettings === 'object' ? preset.devicesSettings : {}
  const aperto = processo ?? registro?.aperto ?? null
  const vivo = aperto !== false

  const prof = config?.SelectedProfile
  const profilo = prof?.Resolution?.Width ? { nome: String(prof.Name ?? ''), w: prof.Resolution.Width, h: prof.Resolution.Height, fps: prof.FrameRate?.Value ?? null } : null

  // il livello web di Diretta OS dentro la scena: c'è? si vede? è a tutto schermo?
  const nostro = (u) => { try { const l = new URL(u); return ['localhost', '127.0.0.1'].includes(l.hostname) && +l.port === +porta && l.pathname.startsWith('/o/') ? l : null } catch { return null } }
  const nostri = (scena?.web ?? []).map((w) => ({ ...w, l: nostro(w.url) })).filter((w) => w.l)
  const scelto = nostri.find((w) => !w.nascosto) ?? nostri[0] ?? null
  const livello = scelto ? {
    url: scelto.url, pagina: scelto.l.pathname.slice(3), fps: +scelto.l.searchParams.get('fps') || null,
    nascosto: nostri.every((w) => w.nascosto), pieno: pari(scelto.x, 0) && pari(scelto.y, 0) && pari(scelto.w, 1) && pari(scelto.h, 1),
    opacita: tondo(scelto.opacita, 1, 2), quanti: nostri.length,
  } : null

  // il telefono: quello della webcam della scena; se la scena prende «quello di adesso», l'ultimo che Camo ha usato
  const feed = scena?.camere.find((f) => !f.nascosto) ?? scena?.camere[0] ?? null
  let id = feed && !feed.predefinita && feed.id && P[feed.id] ? feed.id : null
  if (!id && typeof config?.lastDeviceId === 'string' && P[config.lastDeviceId]) id = config.lastDeviceId
  if (!id) id = Object.entries(P).filter(([, v]) => v?.CameraID).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length)[0]?.[0] ?? null
  const d = id ? P[id] : null, conf = feed?.conf ?? {}
  const android = config?.androidDeviceNamesMap?.[id]
  const collegato = !vivo || !registro ? null : registro.cavo || registro.wifi ? true : registro.cavo === false || registro.wifi === false ? false : null
  const telefono = id ? {
    id, nome: (feed?.id === id && feed.nome) || android || 'telefono',
    tipo: /avfoundation/i.test(d?.CameraID ?? '') ? 'iphone' : android ? 'android' : 'altro',
    collegato, via: collegato ? (registro.cavo ? 'cavo' : 'wifi') : null,
  } : null

  // la fotocamera: quello che Camo ha scritto per quel telefono. I valori { v, e } sono un cursore e la sua leva:
  // con la leva spenta decide il telefono (null qui)
  const leva = (o, n = 0) => (o && o.e === true && Number.isFinite(o.v) ? tondo(o.v, null, n) : null)
  // (l'ottica è quella del nome della fotocamera: 0,5 il grandangolo, 1 la principale, per lo zoom scritto lì, che
  //  sull'iPhone è il tasto 2×)
  const ottica = (c) => tondo((lenteNota(c) === '05' ? 0.5 : 1) * +(/zoom=([\d.]+)/.exec(c ?? '')?.[1] ?? 1), 1, 2)
  const camera = d ? {
    id: typeof d.CameraID === 'string' ? d.CameraID : null, ottica: ottica(d.CameraID),
    specchio: !!d.MirrorVideo,
    zoom: tondo(conf.zoom ?? d.Scale, 1), pan: [tondo(conf.panX ?? d.PanOrigin?.X, 0), tondo(conf.panY ?? d.PanOrigin?.Y, 0)], giro: tondo(d.Rotation, 0, 1),
    w: d.DesiredResolution?.Width ?? null, h: d.DesiredResolution?.Height ?? null, fps: d.DesiredFPS ?? null,
    fuoco: d.AutoFocus === false ? 'a mano' : 'auto',
    bianco: leva(d.WhiteBalanceTemperature), iso: d.HardwareExposure?.e === true && Number.isFinite(d.HardwareExposureISO) ? Math.round(d.HardwareExposureISO) : null,
    torcia: d.DimmableFlash?.e === true ? tondo(d.DimmableFlash.v, 0, 2) : d.Flash ? 1 : 0,
    sfondo: typeof conf.backgroundMode === 'string' ? conf.backgroundMode : 'off', ritocco: !!conf.retouch,
  } : null

  // in onda: chi legge la webcam. app null = la tiene il nostro lettore, e Camo non dice se c'è anche qualcun altro
  const ses = vivo ? registro?.sessione : null
  return {
    ok: !!(config || preset),
    aperto, versione: registro?.versione ?? null,
    profilo,
    scena: scena ? { id: scena.id, nome: scena.nome } : null,
    livello,
    telefono, camera,
    onda: ses ? { app: ses.nostro ? null : ses.app, da: ses.da, certo: !ses.nostro } : null,
    audio: audio && Number.isFinite(audio.MasterGain) ? { volume: tondo(audio.MasterGain, 1, 2), muto: !!audio.IsMasterMuted } : null,
  }
}

// ── acceso: guarda i file e avvisa quando qualcosa cambia ──
// cambia(dati)  riceve tutto, ogni volta che una cosa è diversa da prima
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms))
export function creaCamo({ cartella = CARTELLA, porta = 2350, log = () => {}, cambia = () => {} } = {}) {
  const F = { config: path.join(cartella, 'camo.config'), preset: path.join(cartella, 'Presets', 'DEFAULT.config'), audio: path.join(cartella, 'Audio', 'default.cas') }
  const DIR = { scene: path.join(cartella, 'Overlays'), log: path.join(cartella, 'Logs') }
  const grezzi = { config: null, preset: null, audio: null, scena: null }
  const visti = { config: 0, preset: 0, audio: 0, scena: 0 } // quando Camo li ha scritti l'ultima volta che li ho letti
  const registro = creaRegistro()
  let processo = null, chiuso = false, pronto = false, scenaFile = null
  let ultimi = null, chiave = ''
  const guardie = [], orologi = []

  // un file aperto una volta sola: quando è stato scritto e cosa c'è dentro
  async function apri(f, testo) {
    let fh
    try {
      fh = await fs.promises.open(f, 'r')
      const st = await fh.stat()
      return { dati: await fh.readFile(testo ? 'utf8' : undefined), alle: st.mtimeMs }
    } finally { await fh?.close().catch(() => {}) }
  }
  // (se Camo lo sta scrivendo proprio adesso è a metà o non si apre: fra un attimo è intero. Se non c'è, non c'è)
  async function carica(cosa) {
    for (let giro = 0; giro < 4 && !chiuso; giro++) {
      try {
        if (cosa === 'scena') {
          if (!scenaFile) { grezzi.scena = null; visti.scena = 0; break }
          const { dati, alle } = await apri(scenaFile, false)
          grezzi.scena = leggiScena(jsonDaZip(dati)); visti.scena = alle
        } else {
          const { dati, alle } = await apri(F[cosa], true)
          grezzi[cosa] = JSON.parse(dati.replace(/^\uFEFF/, '')); visti[cosa] = alle
        }
        break
      } catch (e) {
        if (e.code === 'ENOENT') { grezzi[cosa] = null; visti[cosa] = 0; break }
        await pausa(300)
      }
    }
    // la scena è quella che dice camo.config: se è cambiata si legge l'altra
    if (cosa === 'config') {
      const id = grezzi.config?.currentSceneId
      const f = typeof id === 'string' && /^[\w-]+$/.test(id) ? path.join(DIR.scene, `${id}.camoscene`) : null
      if (f !== scenaFile) { scenaFile = f; await carica('scena') }
    }
  }
  // una lettura alla volta per file, 350 ms dopo l'ultima scrittura
  const fra = new Map(), inCorso = new Set(), daRifare = new Set()
  function fraPoco(cosa, ms = 350) {
    if (chiuso) return
    clearTimeout(fra.get(cosa))
    fra.set(cosa, setTimeout(async () => {
      fra.delete(cosa)
      if (inCorso.has(cosa)) { daRifare.add(cosa); return }
      inCorso.add(cosa)
      try { await carica(cosa) } finally { inCorso.delete(cosa) }
      pubblica()
      if (daRifare.delete(cosa)) fraPoco(cosa)
    }, ms))
  }
  function guarda(dir, quale) {
    try {
      const w = fs.watch(dir, { persistent: false }, (_, nome) => { const c = quale(String(nome ?? '').toLowerCase()); if (c) fraPoco(c) })
      w.on('error', () => {})
      guardie.push(w)
    } catch {} // (la cartella non c'è: ci pensa il giro lento)
  }
  // il giro lento, ogni 15 secondi: se Windows non ha avvisato (o Camo è stato installato dopo), ce ne si accorge qui
  async function ripassa() {
    for (const cosa of ['config', 'preset', 'audio', 'scena']) {
      const f = cosa === 'scena' ? scenaFile : F[cosa]
      if (!f) continue
      const alle = await fs.promises.stat(f).then((s) => s.mtimeMs, () => 0)
      if (alle !== visti[cosa]) fraPoco(cosa, 0)
    }
    if (!guardie.length && fs.existsSync(cartella)) sorveglia()
  }
  function sorveglia() {
    guarda(cartella, (n) => (n === 'camo.config' ? 'config' : null))
    guarda(path.dirname(F.preset), (n) => (n === 'default.config' ? 'preset' : null))
    guarda(path.dirname(F.audio), (n) => (n === 'default.cas' ? 'audio' : null))
    guarda(DIR.scene, (n) => (scenaFile && n === path.basename(scenaFile).toLowerCase() ? 'scena' : null))
  }

  // ── il registro: la coda del file di oggi, solo le righe nuove ──
  let logNome = null, logPos = 0, logLegge = false
  async function mangia(f, da) {
    let fh
    try {
      fh = await fs.promises.open(f, 'r')
      const { size } = await fh.stat()
      if (size < da) da = 0 // (ricominciato da capo)
      if (size === da) return da
      const p = Math.max(da, size - (4 << 20)) // (di un file enorme basta la fine)
      const buf = Buffer.allocUnsafe(size - p)
      const { bytesRead } = await fh.read(buf, 0, buf.length, p)
      const fine = buf.lastIndexOf(10, bytesRead - 1) // fino all'ultima riga intera: il resto la prossima volta
      if (fine < 0) return bytesRead > (1 << 20) ? p + bytesRead : da
      for (const r of buf.toString('utf8', 0, fine).split(/\r?\n/)) registro.riga(r)
      return p + fine + 1
    } catch { return da } finally { await fh?.close().catch(() => {}) }
  }
  async function logGiro() {
    if (logLegge || chiuso) return
    logLegge = true
    try {
      const nomi = (await fs.promises.readdir(DIR.log)).filter((n) => /^camo_studio\d{8}\.log$/.test(n)).sort()
      const ultimo = nomi.at(-1)
      if (ultimo) {
        if (ultimo !== logNome) {
          // (la prima volta anche il file di prima: Camo può essere acceso da ieri)
          if (logNome === null && nomi.length > 1) await mangia(path.join(DIR.log, nomi.at(-2)), 0)
          logNome = ultimo; logPos = 0
        }
        logPos = await mangia(path.join(DIR.log, logNome), logPos)
      }
    } catch {} finally { logLegge = false }
    // chi aveva la sessione ma il suo processo non c'è più, non legge più niente (Camo chiuso male, registro fermo)
    const p = registro.sessione
    if (p?.pid) { try { process.kill(p.pid, 0) } catch (e) { if (e.code === 'ESRCH') registro.sessione = null } }
    pubblica()
  }

  const dati = () => componi({ ...grezzi, registro, processo, porta })
  // nel diario di Diretta OS, in parole: solo quello che è cambiato
  function racconta(a, b) {
    const dice = []
    const formato = (p) => (p ? `${p.nome ? p.nome + ', ' : ''}${p.w} × ${p.h} a ${p.fps ?? '?'}` : 'non letto')
    if (!a) dice.push(b.ok ? `Camo Studio ${b.versione ?? ''} ${b.aperto === false ? 'chiuso' : b.aperto ? 'acceso' : ''}`.replace(/\s+/g, ' ').trim() + `, profilo ${formato(b.profilo)}` : `la cartella di Camo Studio non c’è (${cartella})`)
    else {
      if (a.aperto !== b.aperto && b.aperto !== null) dice.push(b.aperto ? 'Camo Studio acceso' : 'Camo Studio chiuso')
      if (JSON.stringify(a.profilo) !== JSON.stringify(b.profilo)) dice.push(`profilo ${formato(b.profilo)}`)
    }
    if (a?.scena?.id !== b.scena?.id && b.scena) dice.push(`scena «${b.scena.nome}»`)
    const liv = (l, s) => (!s ? null : !l ? 'in questa scena il livello web di Diretta OS non c’è' : l.nascosto ? 'il livello web è nascosto: i pezzi non vanno in onda' : `il livello web è in onda (/o/${l.pagina}${l.pieno ? '' : ', non a tutto schermo'})`)
    if (liv(a?.livello, a?.scena) !== liv(b.livello, b.scena) && b.scena) dice.push(liv(b.livello, b.scena))
    const tel = (t) => (!t || t.collegato === null ? null : `${t.nome} ${t.collegato ? `collegato${t.via === 'wifi' ? ' in wifi' : ''}` : 'staccato'}`)
    if (tel(a?.telefono) !== tel(b.telefono) && tel(b.telefono)) dice.push(tel(b.telefono))
    const onda = (o) => (!o ? 'nessuno legge la webcam' : o.app ? `la webcam la legge ${o.app}` : 'la webcam la tiene il lettore di Diretta OS (Camo non dice se la legge anche qualcun altro)')
    if (onda(a?.onda) !== onda(b.onda) && (a || b.onda)) dice.push(onda(b.onda))
    if (a && a.camera?.specchio !== b.camera?.specchio && b.camera) dice.push(b.camera.specchio ? 'webcam specchiata' : 'webcam dritta')
    if (dice.length) log('camo:', dice.join(' · '))
  }
  function pubblica() {
    if (chiuso || !pronto) return
    const d = dati(), k = JSON.stringify(d)
    if (k === chiave) return
    racconta(ultimi, d)
    chiave = k; ultimi = d
    try { cambia(d) } catch (e) { log('camo:', e.message) }
  }

  return {
    dati: () => ultimi ?? dati(),
    // la prima lettura di tutto, poi si resta a guardare
    async avvia() {
      await Promise.all([carica('config'), carica('preset'), carica('audio'), logGiro()])
      if (chiuso) return
      pronto = true
      sorveglia()
      orologi.push(setInterval(logGiro, 2000), setInterval(ripassa, 15000))
      for (const o of orologi) o.unref?.()
      pubblica()
    },
    // CamoStudio.exe c'è o no: lo dice chi guarda i processi (i sensori del pc). Vale più del registro, che dopo un
    // crash resta fermo su «acceso»
    processo(su) { if (su !== processo) { processo = su; pubblica() } },
    chiudi() {
      chiuso = true
      for (const w of guardie) try { w.close() } catch {}
      for (const o of orologi) clearInterval(o)
      for (const t of fra.values()) clearTimeout(t)
    },
  }
}

// ── a mano: `node camo.mjs` stampa quello che Camo dice adesso ──
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const segui = process.argv.includes('--segui')
  const ora = () => new Date().toTimeString().slice(0, 8)
  const c = creaCamo({ log: (...a) => console.log(ora(), ...a), cambia: (d) => { console.log(JSON.stringify(d, null, 2)); if (!segui) process.exit(0) } })
  c.avvia().then(() => { if (segui) setInterval(() => {}, 60000); else setTimeout(() => process.exit(1), 3000) })
}

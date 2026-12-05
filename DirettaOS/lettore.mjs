// Diretta OS · il lettore: l'unico ffmpeg che apre la webcam «Camo», e solo quando serve.
//
// Camo i pixel li dà soltanto dalla sua webcam virtuale, e il suo driver (camodriver.sys) è quello che il 21 novembre
// 2026 ha mandato il PC in schermata blu (0x50 PAGE_FAULT_IN_NONPAGED_AREA, sempre a +0x2813) quando la webcam veniva
// aperta da un secondo programma di Diretta OS, o chiusa di colpo e riaperta subito. Quindi:
// - un processo solo. Non c'è più un ffmpeg per la lente (la lente la dice Camo: camo.mjs), uno per l'occhio e uno per
//   la foto della stanza che si danno il turno: ce n'è uno, e dà a tutti quello che serve dalla stessa apertura;
// - si accende solo se qualcuno lo vuole (l'occhio, l'anteprima dal vivo della regia, una foto della stanza) e resta
//   acceso ancora 20 secondi dopo: un'anteprima chiusa e riaperta non tocca la webcam;
// - si chiude con le buone: «q» su stdin, come premere q nella finestra di ffmpeg (chiude la webcam ed esce da solo).
//   Di forza solo se dopo 5 secondi è ancora lì;
// - fra una chiusura e la riapertura passano almeno 3 secondi, e 8 dall'accensione del server.
//
// Dalla stessa apertura escono due cose:
//   i fotogrammi   640 × 360, grezzi, 10 al secondo: l'occhio ci cerca la testa, la puff e chi passa davanti ai muri
//   l'anteprima    1280 × 720, JPEG, 30 al secondo: il monitor «dal vivo» della regia, e anche la foto della stanza
// L'anteprima è 720p30 di proposito: il monitor è grande, 640 × 360 a 5 fotogrammi si vedeva impastato. Il 1080p60
// resta quello che Camo manda in onda; qui si scala una volta sola, in ffmpeg, e il browser non decodifica più di così.
// La foto della stanza prende lo stesso JPEG 720p e lo riporta a 1920 × 1080 con foto.mjs: un ramo in meno nell'ffmpeg
// (prima c'era anche un 1080p ogni due secondi) vuol dire meno memoria e meno lavoro mentre Camo e Discord leggono.
//
// I fotogrammi si diradano con select, mai con fps. Il filtro fps fa un flusso costante: quando Camo si ferma qualche
// secondo e riparte (il telefono che singhiozza, il pc che lagga) rifà in un colpo tutti i fotogrammi del buco, copiati.
// Provato con ffmpeg 9 su un video con due minuti di buco: 3720 JPEG e 1240 fotogrammi dell'occhio per 120 veri, 6 GB
// di memoria e mezzo minuto di lavoro; in diretta l'ffmpeg del lettore arrivava a 10 GB, la RAM finiva e il monitor
// andava a raffiche e poi si fermava. select prende un fotogramma solo se dall'ultimo preso è passato abbastanza (o se
// il tempo è tornato indietro): i buchi restano buchi, e con select le stesse prove fanno 120 + 40 fotogrammi e 290 MB.
const dirada = (fps, quota) => `select=isnan(prev_selected_t)+gte(t-prev_selected_t\\,${(quota / fps).toFixed(4)})+lt(t\\,prev_selected_t)`

import { spawn } from 'node:child_process'

export const W = 640, H = 360 // i fotogrammi dell'occhio (un terzo della tela)
export const FW = 1920, FH = 1080 // la tela della regia (la foto 720p viene riportata qui da foto.mjs)
const PW = 1280, PH = 720 // l'anteprima del monitor
const PFPS = 30
const FPS = 10
// (con DIRETTA_ANTEPRIMA_FPS=60 l'anteprima va a 60: utile solo su un pc che regge 720p60 decodificato dal browser)
const ANTEPRIMA_FPS = Math.min(60, Math.max(15, +process.env.DIRETTA_ANTEPRIMA_FPS || PFPS))
const PAUSA = 3000, ALL_AVVIO = 8000, RESTA = 20000, RIPROVA = 15000

// chiude un ffmpeg con le buone; si risolve quando è chiuso
export function chiudiBene(p, ms = 5000) {
  return new Promise((ok) => {
    if (!p || p.exitCode !== null || p.signalCode) return ok()
    const fra = setTimeout(() => { try { p.kill() } catch {} }, ms)
    p.once('close', () => { clearTimeout(fra); ok() })
    try { p.stdin.write('q') } catch { try { p.kill() } catch {} }
  })
}

// Le foto JPEG che ffmpeg manda una dopo l'altra (mjpeg): ognuna va da FFD8 a FFD9. Dentro i dati compressi un FF è
// sempre seguito da 00 o da un RSTn, quindi il primo FF seguito da altro, dopo l'inizio della scansione, è la fine.
// Risponde null (ne serve ancora), { salta: n } (n byte da buttare) o { fine: n } (una foto intera, lunga n).
const SOI = Buffer.from([0xff, 0xd8])
export function tagliaJpeg(b) {
  if (b.length < 4) return null
  if (b[0] !== 0xff || b[1] !== 0xd8) { const k = b.indexOf(SOI, 1); return { salta: k > 0 ? k : b.length - 1 } }
  let i = 2
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return { salta: 2 } // (non è un JPEG come si deve: si va avanti a cercare il prossimo)
    const m = b[i + 1]
    if (m === 0xff) { i++; continue }
    if (m === 0xd9) return { fine: i + 2 }
    const lungo = b.readUInt16BE(i + 2)
    if (m !== 0xda) { i += 2 + lungo; continue }
    for (let j = i + 2 + lungo; j + 1 < b.length; j++) {
      if (b[j] !== 0xff) continue
      const n = b[j + 1]
      if (n === 0x00 || (n >= 0xd0 && n <= 0xd7)) { j++; continue }
      if (n === 0xd9) return { fine: j + 2 }
    }
    return null
  }
  return null
}
// un flusso di JPEG a pezzi → una chiamata per ogni foto intera
function fotoDa(flusso, arriva) {
  let resto = Buffer.alloc(0)
  flusso.on('data', (pezzo) => {
    resto = resto.length ? Buffer.concat([resto, pezzo]) : pezzo
    for (;;) {
      const r = tagliaJpeg(resto)
      if (!r) break
      if (r.salta) { resto = resto.subarray(r.salta); continue }
      arriva(Buffer.from(resto.subarray(0, r.fine))); resto = resto.subarray(r.fine)
    }
    if (resto.length > 8 << 20) resto = Buffer.alloc(0)
  })
  flusso.on('error', () => {})
}

// webcam    il nome della webcam virtuale («Camo»)
// prova     (per provarlo senza Camo) un video o una foto da leggere al posto della webcam, in giro
// mai       la webcam vera non si tocca (--senza-camo senza un video di prova): non si accende mai
// libera()  la webcam va lasciata a Camo (dalla regia, o il server si sta chiudendo): si chiude e non si riapre
// vuole()   qualcuno vuole i fotogrammi adesso (lo chiede da sé una volta al secondo)
export function creaLettore({ webcam = 'Camo', prova = null, mai = false, log = () => {}, libera = () => false, vuole = () => false } = {}) {
  const FOTO = W * H * 3
  let ff = null, chiude = null, finito = false
  let partito = 0, volutoAlle = 0, nonPrima = Date.now() + (prova ? 0 : ALL_AVVIO)
  const perFoto = new Set(), perStato = new Set()
  // l'anteprima: l'ultima, in memoria; chi aspetta la prossima (il monitor della regia) la riceve appena c'è
  let jpgUltima = null, jpgN = 0
  const attese = new Set()
  const jpgOra = () => (ff && jpgUltima && Date.now() - jpgUltima.t < 3000 ? jpgUltima : null)
  // l'intera: chi ne ha chiesta una la riceve alla prima che arriva dopo il momento che ha detto
  const richieste = new Set()
  const fermo = () => mai || finito || libera()
  const rispondi = (v) => { for (const r of [...richieste]) r.ok(v) }

  function avvia() {
    partito = Date.now()
    // Senza attese: niente buffer in ingresso, il buffer della webcam piccolo (se ffmpeg resta indietro butta le foto
    // vecchie invece di accodarle). Camo espone solo la sua misura (chiedergliene un'altra lo fa fallire): si prende
    // quella e si scala qui.
    const ingresso = prova ? ['-stream_loop', '-1', '-re', '-i', prova] : ['-f', 'dshow', '-rtbufsize', '8M', '-fflags', 'nobuffer', '-i', `video=${webcam}`]
    // (due rami dallo stesso fotogramma: l'occhio resta leggero, l'anteprima è 720p e serve anche alla foto della stanza)
    // (l'occhio vuole 0,9 dell'intervallo: a 30 o 60 fotogrammi in ingresso ne prende 10, anche se arrivano un po'
    // storti. L'anteprima 0,75: a 30 in ingresso li prende tutti, a 60 uno sì e uno no)
    const grafo = `[0:v]split=2[e][p];[e]${dirada(FPS, 0.9)},scale=${W}:${H}:flags=fast_bilinear[g];[p]${dirada(ANTEPRIMA_FPS, 0.75)},scale=${PW}:${PH}:flags=fast_bilinear[q]`
    const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...ingresso, '-filter_complex', grafo,
      '-map', '[g]', '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-flush_packets', '1', 'pipe:1',
      '-map', '[q]', '-fps_mode', 'passthrough', '-c:v', 'mjpeg', '-q:v', '7', '-f', 'mjpeg', '-flush_packets', '1', 'pipe:3'], { stdio: ['pipe', 'pipe', 'pipe', 'pipe'], windowsHide: true })
    ff = p
    p.stdin.on('error', () => {}) // (stdin serve per chiuderlo con le buone: «q»)
    // quello che ffmpeg dice quando qualcosa non va (-loglevel error: di norma niente): l'ultima riga finisce nel diario
    // se si ferma da solo
    let dice = ''
    p.stderr.setEncoding('utf8')
    p.stderr.on('data', (t) => { dice = (dice + t).slice(-600) })
    p.stderr.on('error', () => {})
    log(`lettore: acceso (${prova ? 'il video di prova' : `la webcam «${webcam}»`}, un ffmpeg solo)`)
    for (const fn of perStato) try { fn(true) } catch {}
    // ogni fotogramma nel suo buffer, riempito man mano che arrivano i pezzi (niente Buffer.concat su 700 kB a ogni pezzo)
    let cur = Buffer.allocUnsafe(FOTO), pieno = 0
    p.stdout.on('data', (pezzo) => {
      let da = 0
      while (da < pezzo.length) {
        const n = Math.min(FOTO - pieno, pezzo.length - da)
        pezzo.copy(cur, pieno, da, da + n); pieno += n; da += n
        if (pieno === FOTO) {
          const f = cur, quando = Date.now()
          cur = Buffer.allocUnsafe(FOTO); pieno = 0
          for (const fn of perFoto) try { fn(f, quando) } catch (e) { log('lettore:', e.message) }
        }
      }
    })
    fotoDa(p.stdio[3], (buf) => {
      jpgUltima = { buf, n: ++jpgN, t: Date.now() }
      for (const a of [...attese]) if (jpgUltima.n > a.dopo) a.ok(jpgUltima)
      // (la foto della stanza usa lo stesso JPEG 720p: foto.mjs lo riporta a 1920 × 1080)
      for (const r of [...richieste]) if (jpgUltima.t > r.dopo) r.ok(buf)
    })
    p.on('error', () => {})
    p.on('close', () => {
      if (ff !== p) return
      ff = null; jpgUltima = null
      for (const a of [...attese]) a.ok(null)
      rispondi(null)
      // se si è chiuso subito (Camo spento, webcam occupata) si riprova fra 15 secondi, non a ogni giro
      const daSolo = !chiude, subito = daSolo && Date.now() - partito < 5000
      const perche = dice.trim().split(/\r?\n/).filter(Boolean).at(-1)?.slice(0, 200)
      nonPrima = Date.now() + (subito ? RIPROVA : PAUSA)
      log(subito ? `lettore: la webcam «${webcam}» non si apre, riprovo fra 15 secondi${perche ? ` (${perche})` : ''}`
        : daSolo ? `lettore: ffmpeg si è fermato da solo${perche ? ` (${perche})` : ''}` : 'lettore: spento')
      for (const fn of perStato) try { fn(false) } catch {}
    })
  }
  function spegni() {
    if (ff && !chiude) { const p = ff; chiude = chiudiBene(p).then(() => { chiude = null }) }
    return chiude ?? Promise.resolve()
  }
  // si accende se serve; si spegne subito se va lasciata libera, se no quando non serve più da 20 secondi
  function guarda() {
    const ora = Date.now(), ferma = fermo()
    if (ferma) rispondi(null)
    const serve = !ferma && (richieste.size > 0 || vuole())
    if (serve) volutoAlle = ora
    if (ff) { if (ferma || (ora - volutoAlle > RESTA && ora - partito > RESTA)) spegni() }
    else if (serve && !chiude && ora >= nonPrima) avvia()
  }
  const giro = setInterval(guarda, 1000)
  process.on('exit', () => { clearInterval(giro); try { ff?.stdin.write('q') } catch {} })

  return {
    acceso: () => !!ff,
    pid: () => ff?.pid ?? null,
    // da quanti ms la webcam non manda niente, col lettore acceso (0 se manda, o se si è appena acceso)
    fermoDa: () => (ff && Date.now() - partito > 5000 ? Date.now() - Math.max(jpgUltima?.t ?? 0, partito) : 0),
    // il tasto «ottimizza»: un ffmpeg cresciuto troppo si richiude con le buone; se serve ancora si riapre da solo, dopo la
    // solita pausa
    riavvia: () => { log('lettore: lo richiudo con le buone, si riapre da solo se serve'); return spegni() },
    guarda, // (subito, senza aspettare il prossimo secondo: «libera la cam», una foto chiesta adesso)
    // ogni fotogramma 640 × 360 (rgb24) e quando è arrivato; il lettore che si accende e si spegne
    suFoto(fn) { perFoto.add(fn) },
    suStato(fn) { perStato.add(fn) },
    // l'ultima anteprima ({ buf, n, t }), o null se il lettore è spento o fermo
    jpg: jpgOra,
    // la prima anteprima più nuova della numero «dopo»: subito se c'è già, se no appena arriva (al massimo ms), se no null
    aspetta: (dopo, ms) => new Promise((ok) => {
      const j = jpgOra()
      if (j && j.n > dopo) return ok(j)
      const a = { dopo, ok: (v) => { clearTimeout(a.fra); attese.delete(a); ok(v) } }
      a.fra = setTimeout(() => a.ok(jpgOra()), ms)
      attese.add(a)
    }),
    // un fotogramma (JPEG 1280 × 720) arrivato dopo «dopo»: se il lettore è spento si accende per il tempo
    // che serve. null se la webcam non si apre, va lasciata libera o non arriva niente entro ms
    intera: ({ dopo = Date.now(), ms = 20000 } = {}) => new Promise((ok) => {
      if (fermo()) return ok(null)
      const già = jpgOra()
      if (già && già.t > dopo) return ok(già.buf)
      const r = { dopo, ok: (v) => { clearTimeout(r.fra); richieste.delete(r); ok(v) } }
      r.fra = setTimeout(() => r.ok(null), ms)
      richieste.add(r)
      guarda()
    }),
    // il server si chiude: la webcam con le buone, e non si riaccende più
    chiudi() { finito = true; clearInterval(giro); rispondi(null); return spegni() },
  }
}

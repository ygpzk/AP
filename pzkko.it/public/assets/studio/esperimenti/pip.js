// 01 «adesso, sempre» — il biglietto che si stacca dal browser e resta sopra tutte le altre app
// (Document Picture-in-Picture, Chrome ed Edge dalla 116 in su).
//
// Rifatta l'1.12.2026 due volte. La seconda dopo che pzkko l'ha guardata dal vero e ha detto, in breve: troppe
// scritte piccole e inutili, basta battute, togli tutto quello che dice «dal vivo» (si sa già), la lumaca ha la
// faccia sbagliata, i tasti non si vedono premere, e il biglietto fallo come una carta d'imbarco vera.
// Quindi adesso:
//   - è una CARTA D'IMBARCO: fascia, campi con l'etichetta sopra e il valore sotto, tagliando a destra oltre la
//     perforazione, codice a barre vero (Code 39, si legge: dice chi è e in che stato sta), condizioni in fondo;
//   - le scritte sono solo dati: passeggero, stato, luogo, data, messaggio. Niente battute, niente orari di
//     lettura, niente legende;
//   - sul vetro del lumacotchi la chiocciola è A PIXEL, animata a 10 fotogrammi al secondo, e fa quello che
//     pzkko sta facendo davvero: balla se c'è una canzone, lavora al computer, parla se è su una chat, gioca,
//     mangia se è in pausa, guida se è in giro, sta nel guscio col non disturbare, dorme se è offline. Se le cose
//     vere sono due (lavora con la musica) le fa a turno;
//   - i tre tasti sono pezzi di gomma veri, staccati dalla scocca: sporgono, e premuti scendono nella loro sede.
//     A chiama la chiocciola (si nasconde nel guscio e torna), B il cicalino, C stacca la finestra;
//   - la chiocciolina sulla barra del brano ha il guscio del colore della copertina, sfumato; senza musica prende
//     il colore dell'icona del programma in primo piano.
// Il biglietto (.lab-pip) è lo stesso nella pagina e nella finestra staccata: un pezzo di codice solo.
import { esc, ferma, data } from '../utils.js'
import { pixel, lumaca, sfumatura, sceneDi, inPrimoPiano, nomeStato, tonoStato, spia, suoni, codice39, testo39, CARTELLA } from '../comuni.js'
import { immagine as immagineVetrina } from '../../vetrina.js'

const T = {
  it: {
    stacca: 'stacca la finestra',
    riattacca: 'riattacca la finestra',
    attivita: 'vai ad attività',
    cicalino: 'cicalino',
    pronto: 'pronto',
    no: 'il browser non ce la fa',
    staccata: 'staccata',
    guasto: 'non si apre',
    supporto: 'Serve Chrome o Edge dalla 116 in su.',
    carta: 'carta d’imbarco',
    passeggero: 'passeggero',
    stato: 'stato',
    luogo: 'luogo',
    data: 'data',
    messaggio: 'messaggio',
    cosaFa: 'attività',
    alComputer: 'al computer',
    ufficio: 'ufficio',
    giro: 'in giro',
    condizioni: 'Biglietto valido sempre. Non cedibile. La direzione non risponde dei ritardi della chiocciola.',
    staccato: 'staccato',
    tastoA: 'chiama la chiocciola',
    suonoSi: 'spegni il cicalino',
    suonoNo: 'accendi il cicalino',
    tastoC: 'stacca o riattacca la finestra',
  },
  en: {
    stacca: 'tear the window off',
    riattacca: 'put the window back',
    attivita: 'go to activity',
    cicalino: 'buzzer',
    pronto: 'ready',
    no: 'this browser cannot',
    staccata: 'torn off',
    guasto: 'it will not open',
    supporto: 'Needs Chrome or Edge 116 or newer.',
    carta: 'boarding pass',
    passeggero: 'passenger',
    stato: 'status',
    luogo: 'place',
    data: 'date',
    messaggio: 'message',
    cosaFa: 'activity',
    alComputer: 'at the computer',
    ufficio: 'office',
    giro: 'out and about',
    condizioni: 'Ticket valid forever. Non-transferable. Management is not liable for snail delays.',
    staccato: 'torn off',
    tastoA: 'call the snail',
    suonoSi: 'turn the buzzer off',
    suonoNo: 'turn the buzzer on',
    tastoC: 'tear the window off, or put it back',
  },
}
const t = (lang, k) => (T[lang] || T.en)[k] ?? T.en[k]

// Dove stanno il vetro e i tre tasti sull'immagine della scocca, in percentuale: vengono da
// art/chiocciola/lumacotchi.vetro.json e lumacotchi.tasti.json (li scrivono immagini.py e lumacotchi-tasti.py).
const VETRO = { x: 20.385, y: 39.986, w: 60.702, h: 28.242 }
const TASTO = { y: 78.026, w: 13.817, h: 8.79 }
const TASTI = [['a', 19.706], ['b', 43.148], ['c', 66.478]]

const SIGLE = { online: 'ON', idle: 'IDLE', dnd: 'DND', offline: 'OFF' }
const GIRO = 6000 // ogni quanto, se le scene vere sono più d'una, sul vetro si passa alla successiva
const TERRACOTTA = ['#e8853a', '#c96a00', '#8f3d00', '#e8853a'] // il guscio quando una copertina non c'è

// Le icone e le copertine passer dalla stessa risoluzione di vetrina.js: gli id esadecimali vanno su
// /api/activity-icon?icon= (il ponte /api/vetrina/?img= può essere giù), gli URL https restano quelli.
const immagine = (id) => esc(immagineVetrina(id))
const campo = (etichetta, valore, classe = '') => `<div class="lab-pip__campo${classe ? ` ${classe}` : ''}"><small>${esc(etichetta)}</small>${valore}</div>`

/** Il lumacotchi: la scocca, il vetro vivo nel buco dello schermo, e i tre tasti di gomma sopra le loro sedi. */
function coso(scena, lang, puoStaccare) {
  const tasti = TASTI.map(([id, x]) => {
    const nome = id === 'a' ? t(lang, 'tastoA') : id === 'b' ? t(lang, 'suonoSi') : t(lang, 'tastoC')
    // su un browser che non sa staccare la finestra il tasto C resta fermo: non deve promettere quello che non fa
    const fermo = id === 'c' && !puoStaccare
    return `<button type="button" class="lab-pip__tasto" data-tasto="${id}"${fermo ? ' disabled' : ''} title="${esc(fermo ? t(lang, 'no') : nome)}"`
      + ` style="left:${x}%;top:${TASTO.y}%;width:${TASTO.w}%;height:${TASTO.h}%">`
      + `<img src="${CARTELLA}/lumacotchi-tasto-${id}.webp" width="118" height="118" alt="" draggable="false">`
      + `<span class="sr">${esc(fermo ? `${nome} (${t(lang, 'no')})` : nome)}</span></button>`
  }).join('')
  return `<div class="lab-pip__coso" data-muto="0">
    <img class="lab-pip__scocca" src="${CARTELLA}/lumacotchi-scocca.webp" width="883" height="1388" alt="" aria-hidden="true" decoding="async">
    <div class="lab-pip__vetro" style="left:${VETRO.x}%;top:${VETRO.y}%;width:${VETRO.w}%;height:${VETRO.h}%">
      <span class="lab-pip__scena">${pixel(scena)}</span>
      <i class="lab-pip__muto" aria-hidden="true"></i>
      <span class="lab-pip__riflesso" aria-hidden="true"></span>
    </div>
    ${tasti}
  </div>`
}

/** La carta d'imbarco intera: la stessa nella pagina e nella finestra staccata. */
function biglietto(a, lang, puoStaccare) {
  const m = a.track
  const su = inPrimoPiano(a)
  const nome = a.p?.discord_user?.global_name || a.p?.discord_user?.username || 'pzkko'
  const stato = nomeStato(a.status, lang)
  const luogo = a.luogo === 'ufficio' ? t(lang, 'ufficio') : a.luogo === 'giro' ? t(lang, 'giro') : ''

  // quello che sta succedendo: il brano, con la barra e la chiocciolina che ci cammina sopra; se non c'è musica,
  // il programma in primo piano. `data-tinta` è l'immagine da cui si prende il colore del guscio.
  let ora = ''
  if (m) {
    ora = `<div class="lab-pip__ora" data-tinta="${esc(m.img || '')}">
      <div class="lab-pip__arte">${m.img ? `<img src="${immagine(m.img)}" alt="" loading="lazy">` : ''}</div>
      <div class="lab-pip__brano"><b title="${esc(m.titolo)}">${esc(m.titolo)}</b><span title="${esc(m.artista)}">${esc(m.artista)}</span></div>
      ${m.inizio && m.fine
        ? `<div class="lab-pip__barra" data-inizio="${m.inizio}" data-fine="${m.fine}"><span data-passato>0:00</span><i><b></b>${lumaca('lab-pip__lumachina')}</i><span>${ferma(m.fine - m.inizio)}</span></div>`
        : lumaca('lab-pip__lumachina lab-pip__lumachina--ferma')}
    </div>`
  } else if (su) {
    ora = `<div class="lab-pip__ora lab-pip__ora--app" data-tinta="${esc(su.i || '')}">
      <div class="lab-pip__arte lab-pip__arte--icona">${su.i ? `<img src="${immagine(su.i)}" alt="" loading="lazy">` : `<b aria-hidden="true">${esc(su.n.slice(0, 1))}</b>`}</div>
      <div class="lab-pip__brano"><b title="${esc(su.n)}">${esc(su.n)}</b></div>
      ${lumaca('lab-pip__lumachina lab-pip__lumachina--ferma')}
    </div>`
  }
  // l'attività dedicata: il gioco Discord se c'è, altrimenti il programma in primo piano sul pc.
  // È il campo «attività»: dice cosa sta facendo pzkko adesso, in una riga sola.
  const attivita = a.gioco?.name || su?.n || ''
  const apps = a.apps.length
    ? `<ul class="lab-pip__apps">${a.apps.slice(0, 8).map((x) => `<li${x.su ? ' data-su="1"' : ''}>${x.i
        ? `<img src="${immagine(x.i)}" alt="" loading="lazy">`
        : `<b aria-hidden="true">${esc(x.n.slice(0, 1))}</b>`}<span class="sr">${esc(x.n)}</span><span class="lab-pip__nome" aria-hidden="true">${esc(x.n)}</span></li>`).join('')}</ul>`
    : ''
  // il codice a barre dice chi è e in che stato sta, con le sigle corte dei biglietti: così a due pixel per
  // modulo sta tutto nel tagliando e si legge con un lettore vero
  const codice = `${testo39(nome).slice(0, 8) || 'PZKKO'}-${SIGLE[a.status] || SIGLE.offline}`

  return `<div class="lab-pip" data-stato="${esc(a.status)}">
    <header class="lab-pip__fascia">
      <img class="lab-pip__logo" src="${CARTELLA}/striscia.webp" width="760" height="620" alt="" aria-hidden="true" decoding="async">
      <b>${esc(t(lang, 'carta'))}</b>
    </header>
    <div class="lab-pip__principale">
      <div class="lab-pip__corpo">
        <div class="lab-pip__campi">
          ${campo(t(lang, 'passeggero'), `<b class="lab-pip__grosso">${esc(nome)}</b>`)}
          ${campo(t(lang, 'data'), `<b class="lab-pip__stampa">${esc(data(Date.now(), lang).replace(/\./g, '').toUpperCase())}</b>`)}
          ${campo(t(lang, 'stato'), `<b class="lab-pip__grosso" data-tono="${esc(tonoStato(a.status))}">${spia(a.status)}${esc(stato)}</b>`)}
          ${luogo ? campo(t(lang, 'luogo'), `<b class="lab-pip__grosso">${esc(luogo)}</b>`) : ''}
        </div>
        <div class="lab-pip__oggetto">${coso(sceneDi(a)[0], lang, puoStaccare)}</div>
        <div class="lab-pip__resto">
          ${a.custom?.state ? campo(t(lang, 'messaggio'), `<p class="lab-pip__messaggio">${esc(a.custom.state)}</p>`) : ''}
          ${attivita ? campo(t(lang, 'cosaFa'), `<b class="lab-pip__medio">${esc(attivita)}</b>${a.gioco?.details ? `<p class="lab-pip__messaggio">${esc(a.gioco.details)}</p>` : ''}`) : ''}
          ${ora}
          ${apps}
        </div>
      </div>
      <p class="lab-pip__condizioni">${esc(t(lang, 'condizioni'))}</p>
    </div>
    <aside class="lab-pip__tagliando">
      <div class="lab-pip__doppione">
        ${campo(t(lang, 'passeggero'), `<b class="lab-pip__medio">${esc(nome)}</b>`)}
        ${campo(t(lang, 'stato'), `<b class="lab-pip__medio">${esc(stato)}</b>`)}
      </div>
      <div class="lab-pip__barre">${codice39(codice, { classe: 'lab-pip__barre-o' })}${codice39(codice, { verticale: true, classe: 'lab-pip__barre-v' })}<small>${esc(codice)}</small></div>
    </aside>
  </div>`
}

export default {
  id: 'pip',
  titolo: { it: 'Adesso, sempre', en: 'Now, always' },
  testo: {
    it: 'Il biglietto si stacca dal browser e resta sopra tutte le altre app.',
    en: 'The ticket tears off the browser and stays above every other app.',
  },
  tecnologie: ['Document Picture-in-Picture', 'Lanyard', 'Vetrina'],

  monta(el, api) {
    const lang = api.lang
    const supportato = 'documentPictureInPicture' in window
    const audio = suoni()
    let finestra = null, host = null, battitoPip = 0, battito = 0, visibile = false
    let corrente = api.adesso(), scene = sceneDi(corrente), ultimoHtml = '', scotch = 0
    let timerStacco = 0, timerReazione = 0, muto = false
    // `reazione`: la scena che la chiocciola fa per un momento quando la si chiama, al posto di quella vera
    let reazione = null
    // `tinta`: l'ultima sfumatura calcolata e l'immagine da cui viene, per non ricalcolarla a ogni ridisegno
    let tinta = { id: '', g: '' }
    // `apre` copre il tempo fra il clic e la finestra che esiste davvero: senza, due clic veloci chiamavano
    // requestWindow() due volte. `vivo` dice se la vignetta è ancora montata, per quello che torna da un await.
    let apre = false, vivo = true, temaOcchio = null

    // la nota sul browser si mostra SOLO a chi ne ha bisogno
    el.innerHTML = `${supportato ? '' : `<p class="lab__nota">${esc(t(lang, 'supporto'))}</p>`}
      <div class="lab-pip__banco" data-banco data-staccato="0" data-scotch="0">
        <div class="lab-pip__scotch" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="lab-pip__posto" data-biglietto></div>
        <div class="lab-pip__fantasma" aria-hidden="true"><b>${esc(t(lang, 'staccato'))}</b></div>
      </div>
      <div class="lab__azioni">
        <button type="button" class="lab__bottone" data-apri ${supportato ? '' : 'disabled'}>${esc(t(lang, 'stacca'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma" data-att>${esc(t(lang, 'attivita'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma" data-suono aria-pressed="true">${esc(t(lang, 'cicalino'))}</button>
      </div>`

    const banco = el.querySelector('[data-banco]')
    const posto = el.querySelector('[data-biglietto]')
    const bottone = el.querySelector('[data-apri]')
    const bottoneSuono = el.querySelector('[data-suono]')
    const timbro = el.closest('.lab__card')?.querySelector('.lab__stato')
    const copie = () => [posto, host].filter(Boolean)

    api.stato(timbro, supportato ? t(lang, 'pronto') : t(lang, 'no'), supportato ? 'ok' : 'no')

    // ── quello che vive nel DOM e non nei dati: la scena sul vetro, il cicalino, il colore del guscio ───────────
    // Il biglietto si ridisegna da capo quando i dati cambiano, quindi tutto questo va rimesso subito dopo.
    const scenaAdesso = () => {
      const ora = Date.now()
      if (reazione && ora < reazione.fino) return reazione.scena
      return scene[Math.floor(ora / GIRO) % scene.length]
    }
    function sistema(dove) {
      const px = dove?.querySelector('.st-pixel')
      if (!px) return
      const s = scenaAdesso()
      if (px.dataset.scena !== s) px.dataset.scena = s
      dove.querySelector('.lab-pip__coso').dataset.muto = muto ? '1' : '0'
      const b = dove.querySelector('[data-tasto="b"]')
      if (b) { b.title = muto ? t(lang, 'suonoNo') : t(lang, 'suonoSi'); b.querySelector('.sr').textContent = b.title }
      for (const g of dove.querySelectorAll('.st-lumaca')) tinta.g ? g.style.setProperty('--st-guscio', tinta.g) : g.style.removeProperty('--st-guscio')
    }

    // Il colore del guscio: i colori veri della copertina del brano, o dell'icona del programma in primo piano.
    function colora() {
      const id = corrente.track?.img || (corrente.track ? '' : inPrimoPiano(corrente)?.i) || ''
      if (id === tinta.id) return
      if (!id) { tinta = { id: '', g: '' }; for (const d of copie()) sistema(d); return }
      api.palette(id, TERRACOTTA).then((colori) => {
        if (!vivo) return
        const adesso = corrente.track?.img || (corrente.track ? '' : inPrimoPiano(corrente)?.i) || ''
        if (adesso !== id) return
        tinta = { id, g: sfumatura(colori) }
        for (const d of copie()) sistema(d)
      }).catch(() => {})
    }

    // ── il battito: la barra del brano e il giro delle scene, una volta al secondo ──────────────────────────────
    function batti(dove) {
      if (!dove) return
      const adesso = Date.now()
      for (const barra of dove.querySelectorAll('.lab-pip__barra')) {
        const inizio = Number(barra.dataset.inizio), fine = Number(barra.dataset.fine)
        const totale = Math.max(1, fine - inizio), fatto = Math.min(totale, Math.max(0, adesso - inizio))
        const passa = barra.querySelector('[data-passato]')
        if (passa) passa.textContent = ferma(fatto)
        barra.style.setProperty('--fatto', (fatto / totale).toFixed(4))
      }
      sistema(dove)
    }

    // Se un'immagine non arriva non si lascia il buco: si segna, e il foglio disegna il ripiego.
    function occhioAlleImmagini(dove) {
      for (const img of dove?.querySelectorAll('img') || []) {
        const giu = () => {
          img.dataset.giu = '1'
          img.closest('.lab-pip__coso, .lab-pip__arte, .lab-pip__apps li, .st-lumaca, .lab-pip__tasto')?.setAttribute('data-senza', '1')
        }
        if (img.complete && img.naturalWidth === 0) giu()
        else img.addEventListener('error', giu, { once: true })
      }
    }

    const disegna = (a) => {
      corrente = a
      scene = sceneDi(a)
      const html = biglietto(a, lang, supportato)
      if (html !== ultimoHtml) {
        ultimoHtml = html
        for (const dove of copie()) {
          // chi stava col fuoco su un tasto deve ritrovarcelo: il ridisegno butta via i nodi
          const fuoco = dove.ownerDocument.activeElement?.closest?.('[data-tasto]')?.dataset.tasto
          dove.innerHTML = html
          occhioAlleImmagini(dove)
          if (fuoco) dove.querySelector(`[data-tasto="${fuoco}"]`)?.focus({ preventScroll: true })
        }
      }
      for (const dove of copie()) batti(dove)
      colora()
    }

    const vaPagina = () => {
      clearInterval(battito)
      battito = visibile ? setInterval(() => batti(posto), 1000) : 0
      if (visibile) batti(posto)
    }
    api.quandoVisibile(el, (si) => { visibile = si; vaPagina() })

    // ── A: si chiama la chiocciola. Niente parole: si nasconde nel guscio e dopo un attimo torna fuori ──────────
    function scossa() {
      for (const d of copie()) {
        const c = d.querySelector('.lab-pip__coso')
        if (!c) continue
        c.dataset.scossa = ''
        void c.offsetWidth
        c.dataset.scossa = '1'
        setTimeout(() => c.removeAttribute('data-scossa'), 500)
      }
    }
    function chiama() {
      const vera = scene[0]
      // se dorme o non vuole essere disturbata non esce: trema appena, e il cicalino dice di no
      if (vera === 'dorme' || vera === 'guscio') { audio.suona(vera === 'dorme' ? 'dorme' : 'no'); scossa(); return }
      audio.suona('bip')
      reazione = { scena: 'guscio', fino: Date.now() + 1500 }
      for (const d of copie()) sistema(d)
      clearTimeout(timerReazione)
      timerReazione = setTimeout(() => { reazione = null; for (const d of copie()) sistema(d) }, 1520)
    }

    // ── B: il cicalino. `zitto` è per la chiamata di partenza: mettere a posto i tasti non deve far nascere
    //    l'AudioContext, o il browser si lamenta di un audio avviato senza un gesto ────────────────────────────
    function cicalino(nuovo, zitto = false) {
      muto = nuovo === undefined ? !muto : !nuovo
      audio.silenzia(muto)
      bottoneSuono.setAttribute('aria-pressed', String(!muto))
      for (const d of copie()) sistema(d)
      if (!muto && !zitto) audio.suona('acceso')
    }

    // i tre tasti dell'oggetto, e il vetro: funzionano nella pagina e nella finestra staccata
    function sui(e) {
      const tasto = e.target.closest?.('[data-tasto]')
      if (!tasto && !e.target.closest?.('.lab-pip__vetro')) return
      if (tasto) {
        if (tasto.disabled) return
        // il tasto resta giù un attimo anche se il clic è stato un colpetto, o è arrivato dalla tastiera
        tasto.dataset.giu = '1'
        setTimeout(() => tasto.removeAttribute('data-giu'), 150)
      }
      const quale = tasto?.dataset.tasto
      if (quale === 'b') cicalino()
      else if (quale === 'c') { finestra ? chiudi() : apri() }
      else chiama()
    }
    banco.addEventListener('click', sui)

    // ── il biglietto che si stacca e torna ─────────────────────────────────────────────────────────────────────
    function stacca(si) {
      clearTimeout(timerStacco)
      if (si) { banco.dataset.staccato = '1'; return }
      scotch = Math.min(3, scotch + 1)
      if (audio.attivo()) setTimeout(() => audio.suona('scotch'), 360)
      banco.dataset.staccato = 'torna'
      banco.dataset.scotch = String(scotch)
      timerStacco = setTimeout(() => { banco.dataset.staccato = '0' }, 900)
    }

    async function apri() {
      if (!supportato || finestra || apre) return
      apre = true
      bottone.disabled = true
      audio.suona('strappo')
      try {
        const f = await documentPictureInPicture.requestWindow({ width: 380, height: 680 })
        const doc = f.document
        doc.documentElement.lang = lang
        doc.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'
        const stile = doc.createElement('style')
        stile.textContent = 'html,body{margin:0;min-height:100%;background:#8e8e8a url(/art/muro.webp) 0 0/900px auto;color:#161616;'
          + 'font-family:"Special Elite","Courier New",monospace}body{padding:22px 14px 18px;box-sizing:border-box}'
          + '.lab-pip{margin:0 auto;max-width:440px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
        const link = doc.createElement('link')
        link.rel = 'stylesheet'
        link.href = new URL('/assets/site.css', location.href).href
        const studio = doc.createElement('link')
        studio.rel = 'stylesheet'
        studio.href = new URL('/assets/studio/studio.css', location.href).href
        doc.head.append(link, studio, stile)
        // la vignetta può essere stata smontata mentre la finestra arrivava: non la aspetta più nessuno
        if (!vivo) { try { f.close() } catch {} return }
        finestra = f

        // se il tema del sito cambia mentre la finestra è aperta, la finestra lo segue
        temaOcchio?.disconnect()
        temaOcchio = new MutationObserver(() => {
          if (finestra === f) doc.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'
        })
        temaOcchio.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

        host = doc.createElement('div')
        host.className = 'lab-pip__finestra'
        doc.body.append(host)
        doc.title = 'pzkko'
        host.innerHTML = ultimoHtml || biglietto(corrente, lang, supportato)
        host.addEventListener('click', sui)
        occhioAlleImmagini(host)
        // il battito sta nella finestra: lì il documento è sempre visibile, anche se la scheda del browser no
        battitoPip = f.setInterval(() => batti(host), 1000)
        batti(host)
        stacca(true)
        bottone.textContent = t(lang, 'riattacca')
        bottone.dataset.on = '1'
        api.stato(timbro, t(lang, 'staccata'), 'acceso')
        // l'ascoltatore guarda LA SUA finestra: il pagehide di una finestra vecchia che arriva in ritardo non
        // deve azzerare lo stato di quella nuova
        f.addEventListener('pagehide', () => {
          if (finestra !== f) return
          finestra = null
          host = null
          temaOcchio?.disconnect()
          temaOcchio = null
          bottone.textContent = t(lang, 'stacca')
          bottone.dataset.on = ''
          stacca(false)
          api.stato(timbro, t(lang, 'pronto'), 'ok')
        })
      } catch (e) {
        console.error(e)
        finestra = null
        host = null
        api.stato(timbro, t(lang, 'guasto'), 'no')
      } finally {
        apre = false
        bottone.disabled = false
      }
    }

    function chiudi() {
      temaOcchio?.disconnect()
      temaOcchio = null
      if (!finestra) return
      const f = finestra
      finestra = null
      host = null
      try { f.clearInterval(battitoPip) } catch {}
      try { f.close() } catch {}
      bottone.textContent = t(lang, 'stacca')
      bottone.dataset.on = ''
      stacca(false)
      api.stato(timbro, t(lang, 'pronto'), 'ok')
    }

    bottone.addEventListener('click', () => (finestra ? chiudi() : apri()))
    bottoneSuono.addEventListener('click', () => cicalino())
    el.querySelector('[data-att]').addEventListener('click', () => { location.hash = '#attivita' })

    const togli = api.onAdesso(disegna)
    disegna(api.adesso())
    cicalino(true, true)

    return () => {
      vivo = false
      togli()
      chiudi()
      clearInterval(battito)
      clearTimeout(timerStacco)
      clearTimeout(timerReazione)
      audio.chiudi()
      banco.removeEventListener('click', sui)
    }
  },
}

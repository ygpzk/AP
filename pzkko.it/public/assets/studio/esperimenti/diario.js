// 03 Diario di bordo. Quello che succede mentre sei qui finisce in IndexedDB,
// nel tuo browser e basta: stato, brano, apps, luogo, gioco. Si può esportare o
// cancellare. Nessuna riga parte verso un server. Il record in IndexedDB resta
// { ts, tipo, d }, il DB resta `pzkko-lab` → `diario`.
//
// Rifatta il 3.12.2026 nello stile del muro. Resta il registro a spirale con la
// copertina rigida, le righe e il margine rosso, un timbro di gomma per tipo. Ogni
// riga adesso dice solo il dato, scritto a pennarello: niente nave, niente ciurma,
// niente motti. L'intestazione è un modulo stampato coi campi veri (da quando, che
// pagina); il conteggio sta una volta sola, nel timbro della scheda.
//
// In fondo alla pagina c'è la chiocciola del regime standard (comuni.js): fa quello
// che pzkko sta facendo (sceneDi), a turno se le cose vere sono più d'una, e fa un
// saltino quando scrive una riga nuova. Niente fumetti e niente solletico.
//
// «Svuota» va premuto due volte entro tre secondi; il secondo colpo strappa la
// pagina. I suoni sono il cicalino comune dello Studio, solo dopo un clic.
import { esc, ora, semi } from '../utils.js'
import { mascotte, sceneDi, posaDi, nomeStato, suoni, CARTELLA } from '../comuni.js'

const DB = 'pzkko-lab'
const STORE = 'diario'
const MAX = 300
const GIRO = 6000 // ogni quanto, se le scene vere sono più d'una, la chiocciola passa alla successiva

const m = (s) => `<mark>${esc(s)}</mark>`
const lista = (xs, e) => (xs.length > 1 ? `${xs.slice(0, -1).map(m).join(', ')} ${e} ${m(xs[xs.length - 1])}` : m(xs[0]))

const T = {
  it: {
    // una riga per tipo: il dato vero, evidenziato, e le parole che servono a leggerlo
    righe: {
      inizio: () => 'registro aperto',
      stato: (s) => `stato: ${m(nomeStato(s, 'it'))}`,
      musica: (d) => `ascolta ${m(`«${d.titolo}»`)}${d.artista ? ` di ${m(d.artista)}` : ''}`,
      musicaNo: () => 'musica spenta',
      app: (d) => `app aperte: ${lista(d, 'e')}`,
      appNo: () => 'nessuna app aperta',
      ufficio: () => `luogo: ${m('ufficio')}`,
      giro: () => `luogo: ${m('in giro')}`,
      gioco: (d) => `gioca a ${m(d)}`,
      giocoNo: () => 'gioco chiuso',
      custom: (d) => `messaggio: ${m(`«${d}»`)}`,
      customNo: () => 'messaggio tolto',
    },
    vuoto: 'pagina vuota',
    eventi: (n) => `${n} ${n === 1 ? 'evento' : 'eventi'}`,
    svuota: 'svuota',
    sicuro: 'conferma',
    avviso: 'Premi «conferma» entro tre secondi per cancellare tutte le righe.',
    strappate: 'Righe cancellate.',
    esporta: 'esporta',
    esportato: 'Scaricato pzkko-diario.json.',
    attendi: 'apro il registro…',
    errore: 'Il browser non apre IndexedDB (succede con la navigazione privata).',
    erroreStato: 'IndexedDB chiuso',
    oggi: 'oggi',
    ieri: 'ieri',
    modulo: { titolo: 'registro', dal: 'dal', pag: 'pag.' },
    colonne: { ora: 'ora', tipo: 'tipo', note: 'annotazioni' },
  },
  en: {
    righe: {
      inizio: () => 'log opened',
      stato: (s) => `status: ${m(nomeStato(s, 'en'))}`,
      musica: (d) => `listening to ${m(`“${d.titolo}”`)}${d.artista ? ` by ${m(d.artista)}` : ''}`,
      musicaNo: () => 'music off',
      app: (d) => `open apps: ${lista(d, 'and')}`,
      appNo: () => 'no apps open',
      ufficio: () => `place: ${m('office')}`,
      giro: () => `place: ${m('out and about')}`,
      gioco: (d) => `playing ${m(d)}`,
      giocoNo: () => 'game closed',
      custom: (d) => `message: ${m(`“${d}”`)}`,
      customNo: () => 'message removed',
    },
    vuoto: 'empty page',
    eventi: (n) => `${n} ${n === 1 ? 'event' : 'events'}`,
    svuota: 'clear',
    sicuro: 'confirm',
    avviso: 'Press “confirm” within three seconds to delete every line.',
    strappate: 'Lines deleted.',
    esporta: 'export',
    esportato: 'Downloaded pzkko-diario.json.',
    attendi: 'opening the log…',
    errore: 'The browser will not open IndexedDB (it happens in private browsing).',
    erroreStato: 'IndexedDB closed',
    oggi: 'today',
    ieri: 'yesterday',
    modulo: { titolo: 'log', dal: 'since', pag: 'page' },
    colonne: { ora: 'time', tipo: 'type', note: 'remarks' },
  },
}
const L = (lang) => T[lang] || T.en
const t = (lang, k, ...a) => {
  const v = L(lang)[k] ?? T.en[k]
  return typeof v === 'function' ? v(...a) : v
}

// ── i timbri di gomma, uno per tipo (e per stato): disegnati una volta, usati con <use> ──
const ANELLO = '<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="11.6" stroke-width=".8"/>'
const SIMBOLI = {
  inizio: '<path d="M10 8.4h9.4l3 3V24H10zM19.4 8.4v3h3M12.8 14.6h6.6M12.8 17.6h6.6M12.8 20.6h4"/>',
  online: '<circle cx="16" cy="16" r="3.4"/><path d="M16 7.6v2.6M16 21.8v2.6M7.6 16h2.6M21.8 16h2.6M10 10l1.9 1.9M20.1 20.1L22 22M22 10l-1.9 1.9M11.9 20.1L10 22"/>',
  idle: '<path d="M19.5 8.6a7.8 7.8 0 1 0 4.6 12.6 6.2 6.2 0 0 1-4.6-12.6z"/><path d="M21.5 10.5h3l-3 3h3" stroke-width="1"/>',
  dnd: '<circle cx="16" cy="16" r="7.2"/><path d="M11.6 16h8.8" stroke-width="2.6"/>',
  offline: '<circle cx="14" cy="18" r="6"/><path d="M14 18a1.3 1.3 0 1 1 1.4 1.3 2.8 2.8 0 1 1-2.9-2.9M7.5 24.2h13"/><path d="M19.5 8.5h3.4l-3.4 3.6h3.4M23.5 12.6h2.2l-2.2 2.4h2.2" stroke-width="1"/>',
  musica: '<path d="M12.6 21.6V10.4l9.4-2v11.2M12.6 13.6l9.4-2"/><ellipse cx="10.6" cy="21.8" rx="2.2" ry="1.7"/><ellipse cx="20" cy="19.8" rx="2.2" ry="1.7"/>',
  app: '<rect x="7.6" y="9.4" width="16.8" height="13.2" rx="1.2"/><path d="M7.6 12.8h16.8M10.4 16h6M10.4 19h9"/><circle cx="9.8" cy="11.1" r=".5" fill="currentColor"/><circle cx="11.6" cy="11.1" r=".5" fill="currentColor"/>',
  ufficio: '<path d="M10 24.2V9.2h12v15M8 24.2h16M13 12.2h2M17 12.2h2M13 15.4h2M17 15.4h2M13 18.6h2M17 18.6h2M15 24.2v-3h2v3"/>',
  giro: '<circle cx="16" cy="16" r="7.4"/><path d="M16 10.2l2.2 5.8-2.2 5.8-2.2-5.8z" fill="currentColor" fill-opacity=".35"/><path d="M16 7v1.6M16 23.4V25M7 16h1.6M23.4 16H25"/>',
  gioco: '<path d="M10.6 11.6h10.8c2.6 0 4 2.4 4.4 6.4.3 2.6-.8 4-2.2 4-1.6 0-2.4-2.4-4.2-2.4h-6.8c-1.8 0-2.6 2.4-4.2 2.4-1.4 0-2.5-1.4-2.2-4 .4-4 1.8-6.4 4.4-6.4z"/><path d="M11.4 14.4v3.4M9.7 16.1h3.4"/><circle cx="19.8" cy="15" r=".9" fill="currentColor"/><circle cx="21.8" cy="17.2" r=".9" fill="currentColor"/>',
  custom: '<path d="M10.4 25V7.4M10.4 8.6h12.2l-3.2 4 3.2 4H10.4"/>',
}
const DEFS = `<svg class="lab-diario__defs" aria-hidden="true" focusable="false" width="0" height="0"><defs>
  <filter id="lab-diario-gomma" x="-15%" y="-15%" width="130%" height="130%">
    <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.8 0 0 0 1.75" result="b"/>
    <feComposite in="d" in2="b" operator="in"/>
  </filter>
  ${Object.entries(SIMBOLI).map(([k, v]) => `<symbol id="lab-diario-i-${k}" viewBox="0 0 32 32"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ANELLO}${v}</g></symbol>`).join('')}
</defs></svg>`

// la macchia di caffè e la macchia della stilografica vicino al numero di pagina: foto vere di caffè e inchiostro su
// carta (vignette/diario/caffe.webp, inchiostro.webp), scontornate
const CAFFE = '<span class="lab-diario__caffe" aria-hidden="true"></span>'
const INCHIOSTRO = '<span class="lab-diario__inchiostro" aria-hidden="true"></span>'

const chiaveGiorno = (ts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ts)
const nomeGiorno = (ts, lang) => new Intl.DateTimeFormat(lang === 'it' ? 'it-IT' : 'en-GB', { timeZone: 'Europe/Rome', weekday: 'long', day: 'numeric', month: 'long' }).format(ts)
const breve = (ts, lang) => new Intl.DateTimeFormat(lang === 'it' ? 'it-IT' : 'en-GB', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', year: 'numeric' }).format(ts).replace(/\./g, '')

function apri() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => {
      const db = r.result
      if (!db.objectStoreNames.contains(STORE)) {
        const s = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true })
        s.createIndex('ts', 'ts')
      }
    }
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error || new Error('IndexedDB'))
    r.onblocked = () => rej(new Error('IndexedDB bloccato'))
  })
}
const store = (db, modo = 'readonly') => db.transaction(STORE, modo).objectStore(STORE)

function aggiungi(db, ev) {
  return new Promise((res, rej) => {
    const r = store(db, 'readwrite').add(ev)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
function leggi(db, n = 80) {
  return new Promise((res, rej) => {
    const out = []
    const cur = store(db).index('ts').openCursor(null, 'prev')
    cur.onsuccess = () => {
      const c = cur.result
      if (!c || out.length >= n) return res(out.reverse())
      out.push(c.value)
      c.continue()
    }
    cur.onerror = () => rej(cur.error)
  })
}
function svuota(db) {
  return new Promise((res, rej) => {
    const r = store(db, 'readwrite').clear()
    r.onsuccess = () => res()
    r.onerror = () => rej(r.error)
  })
}
async function pota(db) {
  const n = await new Promise((res, rej) => {
    const r = store(db).count()
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
  if (n <= MAX) return
  await new Promise((res, rej) => {
    let via = n - MAX
    const cur = store(db, 'readwrite').index('ts').openCursor()
    cur.onsuccess = () => {
      const c = cur.result
      if (!c || via-- <= 0) return res()
      c.delete()
      c.continue()
    }
    cur.onerror = () => rej(cur.error)
  })
}

export default {
  id: 'diario',
  titolo: { it: 'Diario di bordo', en: 'Ship’s log' },
  testo: {
    it: 'Quello che succede mentre sei nello Studio diventa una riga di diario: online, offline, che brano, che app, dove. Resta nel tuo browser.',
    en: 'What happens while you are in the Studio becomes a diary line: online, offline, which track, which apps, where. It stays in your browser.',
  },
  tecnologie: ['IndexedDB', 'Lanyard', 'Vetrina'],
  monta(el, api) {
    const lang = api.lang
    const tx = L(lang)
    const R = tx.righe
    el.innerHTML = `<div class="lab-diario__quaderno" data-quaderno>
        ${DEFS}
        <div class="lab-diario__copertina" aria-hidden="true"></div>
        <div class="lab-diario__carta" aria-hidden="true"></div>
        <div class="lab-diario__spirale" aria-hidden="true"></div>
        <div class="lab-diario__segnalibro" aria-hidden="true"></div>
        ${CAFFE}
        <header class="lab-diario__modulo">
          <b class="lab-diario__intestazione">${esc(tx.modulo.titolo)}</b>
          <span class="lab-diario__campo"><small>${esc(tx.modulo.dal)}</small><em data-dal>—</em></span>
          <span class="lab-diario__campo lab-diario__campo--pag"><small>${esc(tx.modulo.pag)}</small><em data-pagina>1</em>${INCHIOSTRO}</span>
        </header>
        <div class="lab-diario__colonne" aria-hidden="true"><span>${esc(tx.colonne.ora)}</span><span>${esc(tx.colonne.tipo)}</span><span>${esc(tx.colonne.note)}</span></div>
        <div class="lab-diario__pagina">
          <ol class="lab-diario" data-lista><li class="lab-diario__vuoto lab-diario__vuoto--attesa">${esc(t(lang, 'attendi'))}</li></ol>
        </div>
        <div class="lab-diario__piede">
          <span class="lab-diario__lumachina">${mascotte(posaDi(api.adesso()), lang, { classe: 'lab-diario__lumaca' })}</span>
        </div>
      </div>
      <p class="lab-diario__avviso" data-avviso role="status" hidden><span data-avviso-testo></span><span class="lab-diario__conto" aria-hidden="true"><i></i></span></p>
      <div class="lab__azioni lab-diario__comandi">
        <button type="button" class="lab__bottone lab__bottone--fantasma lab-diario__esporta" data-esporta>${esc(t(lang, 'esporta'))}</button>
        <button type="button" class="lab__bottone lab__bottone--fantasma lab-diario__svuota" data-svuota>${esc(t(lang, 'svuota'))}</button>
        <span class="sr" data-voce role="status"></span>
      </div>`
    const lista = el.querySelector('[data-lista]')
    const quaderno = el.querySelector('[data-quaderno]')
    const pagina = el.querySelector('[data-pagina]')
    const dal = el.querySelector('[data-dal]')
    const avviso = el.querySelector('[data-avviso]')
    const avvisoTesto = el.querySelector('[data-avviso-testo]')
    const voce = el.querySelector('[data-voce]')
    const lumachina = el.querySelector('.lab-diario__lumachina')
    const lumaca = el.querySelector('.lab-diario__lumaca')
    const stato = el.closest('.lab__card')?.querySelector('.lab__stato')
    const btnSvuota = el.querySelector('[data-svuota]')
    const btnEsporta = el.querySelector('[data-esporta]')
    let db = null, eventi = [], snap = null, timer = 0, armato = 0, vivo = true, strappo = 0, salto = 0, giro = 0
    let scene = sceneDi(api.adesso())
    const timers = new Set()
    const cicalino = suoni()
    const dopo = (ms, f) => { const k = setTimeout(() => { timers.delete(k); if (vivo) f() }, ms); timers.add(k); return k }

    // la riga (HTML: i dati veri sono già passati da esc dentro m())
    const testo = (e) => {
      const d = e.d
      switch (e.tipo) {
        case 'inizio': return R.inizio()
        case 'stato': return R.stato(d?.stato || 'offline')
        case 'musica': return d && d.titolo ? R.musica(d) : R.musicaNo()
        case 'app': return Array.isArray(d) && d.length ? R.app(d) : R.appNo()
        case 'luogo': return d === 'ufficio' ? R.ufficio() : R.giro()
        case 'gioco': return d ? R.gioco(d) : R.giocoNo()
        case 'custom': return d ? R.custom(d) : R.customNo()
        default: return ''
      }
    }
    // quale timbro, e se è «spento» (barrato)
    const timbro = (e) => {
      const d = e.d
      switch (e.tipo) {
        case 'stato': return [SIMBOLI[d?.stato] ? d.stato : 'offline', d?.stato || 'offline', false]
        case 'luogo': return [d === 'ufficio' ? 'ufficio' : 'giro', d === 'ufficio' ? 'ufficio' : 'giro', false]
        case 'musica': return ['musica', d ? 'si' : 'no', !d]
        case 'app': return ['app', Array.isArray(d) && d.length ? 'si' : 'no', !(Array.isArray(d) && d.length)]
        case 'gioco': case 'custom': return [e.tipo, d ? 'si' : 'no', !d]
        case 'inizio': return ['inizio', 'si', false]
        default: return ['custom', 'si', false]
      }
    }
    // ogni timbro è battuto un po' storto, sempre allo stesso modo per la stessa riga
    const storto = (ts) => (semi(String(ts)) % 17) - 8
    const riga = (e, nuova, ultima) => {
      const [sim, v, spento] = timbro(e)
      return `<li class="lab-diario__riga${nuova ? ' is-nuova' : ''}${ultima ? ' is-ultima' : ''}" data-tipo="${esc(e.tipo)}" data-v="${esc(v)}" style="--g:${storto(e.ts)}deg">`
        + `<time datetime="${new Date(e.ts).toISOString()}">${esc(ora(e.ts, lang))}</time>`
        + `<i aria-hidden="true"><svg viewBox="0 0 32 32" focusable="false"><use href="#lab-diario-i-${sim}"/>${spento ? '<path class="lab-diario__x" d="M6.5 25.5L25.5 6.5"/>' : ''}</svg></i>`
        + `<span>${testo(e)}</span></li>`
    }
    const disegna = (nuovoId = null) => {
      pagina.textContent = String(Math.max(1, Math.ceil(eventi.length / 12)))
      dal.textContent = eventi.length ? breve(eventi[0].ts, lang) : '—'
      if (!eventi.length) { lista.innerHTML = `<li class="lab-diario__vuoto">${esc(t(lang, 'vuoto'))}</li>`; return }
      const oggiK = chiaveGiorno(Date.now()), ieriK = chiaveGiorno(Date.now() - 86_400_000)
      let giorno = '', html = ''
      eventi.slice().reverse().forEach((e, i) => {
        const k = chiaveGiorno(e.ts)
        if (k !== giorno) {
          giorno = k
          const pre = k === oggiK ? `${t(lang, 'oggi')}, ` : k === ieriK ? `${t(lang, 'ieri')}, ` : ''
          html += `<li class="lab-diario__giorno">${esc(pre + nomeGiorno(e.ts, lang))}</li>`
        }
        html += riga(e, e.id != null && e.id === nuovoId, i === 0)
      })
      lista.innerHTML = html
    }

    // ── la chiocciola: la scena vera di adesso, a turno; e un saltino quando scrive una riga ──
    function veste() {
      const s = scene[Math.floor(Date.now() / GIRO) % scene.length]
      if (lumaca.dataset.scena === s) return
      lumaca.dataset.scena = s
      lumaca.src = `${CARTELLA}/${s}.webp`
    }
    // le pose che possono servire si scaldano subito, così il cambio non fa un lampo bianco
    const scalda = () => { for (const s of scene) { const i = new Image(); i.src = `${CARTELLA}/${s}.webp` } }
    const salta = () => {
      lumachina.classList.remove('is-salta'); void lumachina.offsetWidth; lumachina.classList.add('is-salta')
      clearTimeout(salto); timers.delete(salto)
      salto = dopo(700, () => lumachina.classList.remove('is-salta'))
    }
    // una frase breve per chi usa un lettore di schermo, dopo un'azione
    const di = (s) => { voce.textContent = ''; dopo(60, () => { voce.textContent = s }) }

    const scrivi = async (tipo, d) => {
      if (!db) return
      const ev = { ts: Date.now(), tipo, d }
      try {
        ev.id = await aggiungi(db, ev)
        if (!vivo) return
        eventi.push(ev)
        if (eventi.length > MAX) eventi = eventi.slice(-MAX)
        disegna(ev.id)
        salta()
        api.stato(stato, t(lang, 'eventi', eventi.length), 'ok')
        pota(db).catch(() => {})
      } catch (e) { console.warn('diario:', e) }
    }
    const istantanea = (x) => ({
      stato: x.online ? x.status : 'offline',
      musica: x.track && x.track.titolo ? `${x.track.titolo}|${x.track.artista}` : '',
      app: (x.apps || []).map((y) => y.n).filter(Boolean).sort().join('|'),
      luogo: x.luogo || '',
      gioco: x.gioco?.name || '',
      custom: x.custom?.state || '',
    })
    const confronta = (x) => {
      const adesso = istantanea(x)
      if (!snap) { snap = adesso; return }
      if (adesso.stato !== snap.stato) { scrivi('stato', { stato: adesso.stato }); snap.stato = adesso.stato }
      if (adesso.musica !== snap.musica) {
        const [titolo, artista] = adesso.musica ? adesso.musica.split('|') : ['', '']
        scrivi('musica', adesso.musica ? { titolo, artista } : null); snap.musica = adesso.musica
      }
      if (adesso.app !== snap.app) {
        scrivi('app', adesso.app ? adesso.app.split('|') : []); snap.app = adesso.app
      }
      if (adesso.luogo !== snap.luogo) { scrivi('luogo', adesso.luogo); snap.luogo = adesso.luogo }
      if (adesso.gioco !== snap.gioco) { scrivi('gioco', adesso.gioco || null); snap.gioco = adesso.gioco }
      if (adesso.custom !== snap.custom) { scrivi('custom', adesso.custom || null); snap.custom = adesso.custom }
    }

    apri().then(async (d) => {
      db = d
      eventi = await leggi(db)
      if (!eventi.length) {
        const ev = { ts: Date.now(), tipo: 'inizio', d: {} }
        ev.id = await aggiungi(db, ev)
        eventi = [ev]
      }
      if (!vivo) return
      quaderno.dataset.aperto = '1'
      disegna()
      api.stato(stato, t(lang, 'eventi', eventi.length), 'ok')
      snap = istantanea(api.adesso())
    }).catch((e) => {
      console.warn(e)
      if (!vivo) return
      quaderno.dataset.chiuso = '1'
      lista.innerHTML = `<li class="lab-diario__vuoto lab-diario__vuoto--errore">${esc(t(lang, 'errore'))}</li>`
      api.stato(stato, t(lang, 'erroreStato'), 'no')
      btnSvuota.disabled = true
      btnEsporta.disabled = true
    })

    const togli = api.onAdesso((x) => {
      scene = sceneDi(x)
      scalda()
      veste()
      if (!db) return
      clearTimeout(timer)
      timer = setTimeout(() => { if (vivo) confronta(x) }, 500)
    })
    // le animazioni si fermano, e la chiocciola smette di cambiare scena, quando il foglio non si vede
    const togliVis = api.quandoVisibile(quaderno, (si) => {
      quaderno.dataset.fermo = si ? '' : '1'
      clearInterval(giro)
      giro = si ? setInterval(veste, 1000) : 0
      if (si) veste()
    })

    // ── svuota: il primo colpo arma, il secondo entro tre secondi strappa ──
    const disarma = () => {
      clearTimeout(armato); armato = 0
      btnSvuota.textContent = t(lang, 'svuota')
      btnSvuota.dataset.on = ''
      quaderno.dataset.armato = ''
      avviso.hidden = true
    }
    btnSvuota.addEventListener('click', async () => {
      if (!db || strappo) return
      if (!armato) {
        armato = setTimeout(() => { if (vivo) disarma() }, 3000)
        btnSvuota.textContent = t(lang, 'sicuro')
        btnSvuota.dataset.on = '1'
        quaderno.dataset.armato = '1'
        avvisoTesto.textContent = tx.avviso
        avviso.hidden = false
        cicalino.suona('tasto')
        return
      }
      disarma()
      cicalino.suona('strappo')
      // lo strappo: la pagina vola via, i brandelli cadono, poi pagina nuova
      const lento = !api.reduced()
      if (lento) {
        quaderno.dataset.strappo = '1'
        const pezzi = Array.from({ length: 9 }, (_, i) => `<i class="lab-diario__brandello" aria-hidden="true" style="--x:${12 + i * 10}%;--dx:${(i % 3 - 1) * 30 + (i * 7) % 13}px;--r:${(i * 47) % 160 - 80}deg;--t:${(i % 4) * 60}ms"></i>`).join('')
        quaderno.insertAdjacentHTML('beforeend', pezzi)
      }
      strappo = dopo(lento ? 700 : 0, async () => {
        try { await svuota(db) } catch (e) { console.warn('diario:', e) }
        if (!vivo) return
        eventi = []
        quaderno.dataset.strappo = lento ? 'nuova' : ''
        await scrivi('inizio', {})
        if (!eventi.length) disegna()
        di(tx.strappate)
        dopo(900, () => { quaderno.dataset.strappo = ''; strappo = 0; for (const p of quaderno.querySelectorAll('.lab-diario__brandello')) p.remove() })
        if (!lento) strappo = 0
      })
    })
    btnEsporta.addEventListener('click', () => {
      const b = new Blob([JSON.stringify(eventi, null, 2)], { type: 'application/json' })
      api.scarica(b, 'pzkko-diario.json')
      cicalino.suona('bip')
      di(tx.esportato)
    })

    return () => {
      vivo = false
      clearTimeout(timer); clearTimeout(armato); clearInterval(giro)
      for (const k of timers) clearTimeout(k)
      timers.clear()
      togli(); togliVis()
      cicalino.chiudi()
      try { db?.close() } catch {}
    }
  },
}

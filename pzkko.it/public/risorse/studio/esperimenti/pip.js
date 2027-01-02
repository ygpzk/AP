import { esc, ferma, data } from '../utilita.js'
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

const VETRO = { x: 20.385, y: 39.986, w: 60.702, h: 28.242 }
const TASTO = { y: 78.026, w: 13.817, h: 8.79 }
const TASTI = [['a', 19.706], ['b', 43.148], ['c', 66.478]]

const SIGLE = { online: 'ON', idle: 'IDLE', dnd: 'DND', offline: 'OFF' }
const GIRO = 6000
const TERRACOTTA = ['#e8853a', '#c96a00', '#8f3d00', '#e8853a']

const immagine = (id) => esc(immagineVetrina(id))
const campo = (etichetta, valore, classe = '') => `<div class="lab-pip__campo${classe ? ` ${classe}` : ''}"><small>${esc(etichetta)}</small>${valore}</div>`

// Discord può essere offline anche mentre la vetrina segnala attività reale.
export function sceneLumacotchi(a) {
  if (a?.status === 'offline' && (inPrimoPiano(a) || a.track?.isPlaying)) {
    return sceneDi({ ...a, status: 'online', track: a.track?.isPlaying ? a.track : null })
  }
  return sceneDi(a)
}

function coso(scena, lang, puoStaccare) {
  const tasti = TASTI.map(([id, x]) => {
    const nome = id === 'a' ? t(lang, 'tastoA') : id === 'b' ? t(lang, 'suonoSi') : t(lang, 'tastoC')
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

function biglietto(a, lang, puoStaccare) {
  const m = a.track
  const su = inPrimoPiano(a)
  const nome = a.p?.discord_user?.global_name || a.p?.discord_user?.username || 'pzkko'
  const stato = a.status === 'offline' ? 'Discord offline' : nomeStato(a.status, lang)
  const luogo = a.luogo === 'ufficio' ? t(lang, 'ufficio') : a.luogo === 'giro' ? t(lang, 'giro') : ''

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
  const attivita = a.gioco?.name || su?.n || ''
  const apps = a.apps.length
    ? `<ul class="lab-pip__apps">${a.apps.slice(0, 8).map((x) => `<li${x.su ? ' data-su="1"' : ''}>${x.i
        ? `<img src="${immagine(x.i)}" alt="" loading="lazy">`
        : `<b aria-hidden="true">${esc(x.n.slice(0, 1))}</b>`}<span class="sr">${esc(x.n)}</span><span class="lab-pip__nome" aria-hidden="true">${esc(x.n)}</span></li>`).join('')}</ul>`
    : ''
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
        <div class="lab-pip__oggetto">${coso(sceneLumacotchi(a)[0], lang, puoStaccare)}</div>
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
    let corrente = api.adesso(), scene = sceneLumacotchi(corrente), ultimoHtml = '', scotch = 0
    let timerStacco = 0, timerReazione = 0, muto = false
    let reazione = null, movimentoVoluto = false
    let tinta = { id: '', g: '' }
    let apre = false, vivo = true, temaOcchio = null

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
      const coso = dove.querySelector('.lab-pip__coso')
      coso.dataset.muto = muto ? '1' : '0'
      coso.dataset.movimento = movimentoVoluto ? '1' : '0'
      const b = dove.querySelector('[data-tasto="b"]')
      if (b) { b.title = muto ? t(lang, 'suonoNo') : t(lang, 'suonoSi'); b.querySelector('.sr').textContent = b.title }
      for (const g of dove.querySelectorAll('.st-lumaca')) tinta.g ? g.style.setProperty('--st-guscio', tinta.g) : g.style.removeProperty('--st-guscio')
    }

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
      scene = sceneLumacotchi(a)
      const html = biglietto(a, lang, supportato)
      if (html !== ultimoHtml) {
        ultimoHtml = html
        for (const dove of copie()) {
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
      movimentoVoluto = true
      const vera = scene[0]
      audio.suona('bip')
      reazione = { scena: vera === 'dorme' || vera === 'guscio' ? 'striscia' : 'guscio', fino: Date.now() + 4000 }
      scossa()
      for (const d of copie()) sistema(d)
      clearTimeout(timerReazione)
      timerReazione = setTimeout(() => { reazione = null; for (const d of copie()) sistema(d) }, 4020)
    }

    function cicalino(nuovo, zitto = false) {
      muto = nuovo === undefined ? !muto : !nuovo
      audio.silenzia(muto)
      bottoneSuono.setAttribute('aria-pressed', String(!muto))
      for (const d of copie()) sistema(d)
      if (!muto && !zitto) audio.suona('acceso')
    }

    function sui(e) {
      const tasto = e.target.closest?.('[data-tasto]')
      if (!tasto && !e.target.closest?.('.lab-pip__vetro')) return
      if (tasto) {
        if (tasto.disabled) return
        tasto.dataset.giu = '1'
        setTimeout(() => tasto.removeAttribute('data-giu'), 150)
      }
      const quale = tasto?.dataset.tasto
      if (quale === 'b') cicalino()
      else if (quale === 'c') { finestra ? chiudi() : apri() }
      else chiama()
    }
    banco.addEventListener('click', sui)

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
        link.href = new URL('/risorse/sito.css', location.href).href
        const studio = doc.createElement('link')
        studio.rel = 'stylesheet'
        studio.href = new URL('/risorse/studio/studio.css', location.href).href
        doc.head.append(link, studio, stile)
        if (!vivo) { try { f.close() } catch {} return }
        finestra = f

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
        battitoPip = f.setInterval(() => batti(host), 1000)
        batti(host)
        stacca(true)
        bottone.textContent = t(lang, 'riattacca')
        bottone.dataset.on = '1'
        api.stato(timbro, t(lang, 'staccata'), 'acceso')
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

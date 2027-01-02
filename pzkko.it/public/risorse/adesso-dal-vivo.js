import { ascoltaAttivita, riprovaAttivita } from './attivita.js'
import { deviceIcon } from './icone-messaggi.js'
import { ICONS } from './icone.js'
import { createMusic, getPalette, seedOf } from './adesso-musica.js'
import { playbackClock } from './tempo-spotify.js'
import { inScrollActive } from './pausa-scorrimento.js'

const labels = {
  it: ['adesso', 'In ufficio', 'In giro', 'PC acceso', 'PC spento', 'App aperte', 'Dispositivi', 'Connesso', 'Non connesso', 'In ascolto', 'In pausa', 'Nessuna attività', 'Al PC', 'Assente', 'Tornato', 'Sessione', 'Cuffie', 'Casse', 'Controller', 'Schermo intero', 'In carica', 'Batteria', 'Mostra copertina', 'Mostra vinile'],
  en: ['right now', 'At the office', 'Out', 'PC on', 'PC off', 'Open apps', 'Devices', 'Connected', 'Disconnected', 'Playing', 'Paused', 'No activity', 'At PC', 'Away', 'Back', 'Session', 'Headphones', 'Speakers', 'Controller', 'Full screen', 'Charging', 'Battery', 'Show cover', 'Show vinyl'],
  es: ['ahora', 'En la oficina', 'Fuera', 'PC encendido', 'PC apagado', 'Apps abiertas', 'Dispositivos', 'Conectado', 'Desconectado', 'Escuchando', 'En pausa', 'Sin actividad', 'En el PC', 'Ausente', 'De vuelta', 'Sesión', 'Auriculares', 'Altavoces', 'Mando', 'Pantalla completa', 'Cargando', 'Batería', 'Ver portada', 'Ver vinilo'],
  fr: ['maintenant', 'Au bureau', 'Dehors', 'PC allumé', 'PC éteint', 'Applis ouvertes', 'Appareils', 'Connecté', 'Déconnecté', 'En écoute', 'En pause', 'Aucune activité', 'Sur PC', 'Absent', 'De retour', 'Session', 'Casque', 'Enceintes', 'Manette', 'Plein écran', 'En charge', 'Batterie', 'Voir la pochette', 'Voir le vinyle'],
  de: ['jetzt', 'Im Büro', 'Unterwegs', 'PC an', 'PC aus', 'Offene Apps', 'Geräte', 'Verbunden', 'Getrennt', 'Läuft', 'Pausiert', 'Keine Aktivität', 'Am PC', 'Abwesend', 'Zurück', 'Sitzung', 'Kopfhörer', 'Lautsprecher', 'Controller', 'Vollbild', 'Lädt', 'Akku', 'Cover zeigen', 'Schallplatte zeigen'],
  pt: ['agora', 'No escritório', 'Fora', 'PC ligado', 'PC desligado', 'Apps abertos', 'Dispositivos', 'Conectado', 'Desconectado', 'Tocando', 'Em pausa', 'Sem atividade', 'No PC', 'Ausente', 'De volta', 'Sessão', 'Fones', 'Alto-falantes', 'Controle', 'Tela cheia', 'Carregando', 'Bateria', 'Mostrar capa', 'Mostrar vinil'],
  ru: ['сейчас', 'В офисе', 'В пути', 'ПК включён', 'ПК выключен', 'Приложения', 'Устройства', 'Подключено', 'Отключено', 'Слушаю', 'Пауза', 'Нет активности', 'За ПК', 'Отошёл', 'Вернулся', 'Сеанс', 'Наушники', 'Колонки', 'Геймпад', 'На весь экран', 'Заряжается', 'Батарея', 'Показать обложку', 'Показать винил'],
  ja: ['いま', 'オフィス', '外出中', 'PC オン', 'PC オフ', '起動中のアプリ', 'デバイス', '接続済み', '未接続', '再生中', '一時停止', 'アクティビティなし', 'PC 使用中', '離席中', '戻りました', 'セッション', 'ヘッドホン', 'スピーカー', 'コントローラー', '全画面', '充電中', 'バッテリー', 'ジャケットを表示', 'レコードを表示'],
  zh: ['此刻', '在办公室', '在外', '电脑已开机', '电脑已关机', '已打开的应用', '设备', '已连接', '未连接', '正在播放', '已暂停', '暂无活动', '使用电脑', '离开', '已返回', '会话', '耳机', '音箱', '手柄', '全屏', '充电中', '电池', '显示封面', '显示唱片'],
}

const STATO = {
  it: { carico: 'Carico adesso…', aggiorno: 'Aggiorno…', vecchio: (h) => `Aggiornato alle ${h}`, errore: 'Adesso non è raggiungibile.', riprova: 'Riprova', musica: 'Controllo cosa suona…' },
  en: { carico: 'Loading right now…', aggiorno: 'Refreshing…', vecchio: (h) => `Updated at ${h}`, errore: 'Right now is unreachable.', riprova: 'Try again', musica: 'Checking what is playing…' },
  es: { carico: 'Cargando ahora…', aggiorno: 'Actualizando…', vecchio: (h) => `Actualizado a las ${h}`, errore: 'Ahora no está disponible.', riprova: 'Reintentar', musica: 'Viendo qué suena…' },
  fr: { carico: 'Chargement de maintenant…', aggiorno: 'Actualisation…', vecchio: (h) => `Mis à jour à ${h}`, errore: 'Maintenant est injoignable.', riprova: 'Réessayer', musica: 'Je regarde ce qui joue…' },
  de: { carico: 'Jetzt wird geladen…', aggiorno: 'Aktualisiere…', vecchio: (h) => `Aktualisiert um ${h}`, errore: 'Jetzt ist nicht erreichbar.', riprova: 'Erneut versuchen', musica: 'Ich prüfe, was läuft…' },
  pt: { carico: 'Carregando agora…', aggiorno: 'Atualizando…', vecchio: (h) => `Atualizado às ${h}`, errore: 'Agora está indisponível.', riprova: 'Tentar de novo', musica: 'Vendo o que está tocando…' },
}

const names = new Map(Object.entries({
  'opencode-desktop': 'OpenCode', opencode: 'OpenCode', chrome: 'Chrome', msedge: 'Edge',
  'whatsapp-root': 'WhatsApp', whatsapp: 'WhatsApp', 'obs64': 'OBS Studio', 'telegram': 'Telegram',
  pythonw: 'Python', code: 'Visual Studio Code', explorer: 'Explorer', powershell: 'PowerShell',
  pwsh: 'PowerShell', spotify: 'Spotify', discord: 'Discord', firefox: 'Firefox', windowsterminal: 'Terminal',
}))
const appName = a => names.get(a.id) || a.name || a.id
const kinds = { 'iphone-16-pro': 'phone-pro', 'iphone-se-1': 'phone-se', 'ipad-2021': 'tablet', pavilion: 'laptop', desktop: 'desktop', epson: 'printer', lg: 'tv' }
const foregroundLabels = { it: 'In primo piano', en: 'In the foreground', es: 'En primer plano', fr: 'Au premier plan', de: 'Im Vordergrund', pt: 'Em primeiro plano', ru: 'На переднем плане', ja: '使用中', zh: '当前使用' }
const pixel = name => `/art/adesso-pixel/${name}.png`
const text = (e, s) => { if (e.textContent !== s) e.textContent = s }
const node = (tag, cls, label = '') => Object.assign(document.createElement(tag), { className: cls, textContent: label })
const picture = (src, cls = '') => Object.assign(new Image(), { className: cls, alt: '', decoding: 'async', src })
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let id = 0

const clocks = new Set()
let timer
function schedule() {
  clearInterval(timer)
  if (!clocks.size || document.hidden) return
  const pulse = () => { if (inScrollActive()) return; const now = Date.now(); for (const tick of clocks) tick(now) }
  pulse()
  timer = setInterval(pulse, 1000)
}
document.addEventListener('visibilitychange', schedule)

function icon(host, app, brand) {
  const mark = [app.icon, app.id].find(key => Object.hasOwn(ICONS, key))
  const fallback = () => host.replaceChildren(picture(pixel('01-finestra-attiva')))
  if (mark && brand) {
    host.innerHTML = brand(mark)
    return `#${ICONS[mark][0]}`
  }
  if (!/^[0-9a-f]{16}$/.test(app.icon)) { fallback(); return null }
  const img = picture(`/api/activity-icon/?icon=${app.icon}`)
  img.onerror = () => { if (img.parentNode === host) fallback() }
  host.replaceChildren(img)
  return img.src
}

export function monta(root, { lang = 'it', view = 'full', brand, assetUrl, presence = () => null, onPresence, testi = () => ({}) } = {}) {
  const [title, office, out, online, offline, apps, devices, connected, disconnected, playing, paused,
    empty, active, away, back, session, headphones, speakers, controller, fullscreen, charging, battery, showCover, showDisc] = labels[lang] || labels.en
  const st = STATO[lang] || STATO.en
  const full = view === 'full', compact = view === 'compact'
  const heading = `adesso-${++id}`
  root.lang = lang
  root.classList.remove('widget')
  root.classList.add('adesso-live')
  root.classList.toggle('is-compact', compact)
  root.dataset.view = view
  root.removeAttribute('aria-live')
  root.innerHTML = `<article class="al-card" aria-labelledby="${heading}">
    <header class="al-head">
      <h2 class="al-title" id="${heading}">${title}</h2>
      <span class="al-place" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg><span></span></span>
      <div class="al-stamps">
        <span class="al-pc" role="status" hidden></span>
        <span class="al-discord-status" hidden>${brand?.('discord') || ''}<span></span></span>
      </div>
    </header>
    <p class="al-stato loading-status" role="status" aria-live="polite" hidden><span class="al-stato__testo"></span><button type="button" class="loading-status__azione al-stato__riprova" hidden>${st.riprova}</button></p>
    <div class="al-scheletro" aria-hidden="true" inert hidden><span class="skeleton skeleton-line skeleton-line--breve"></span><span class="skeleton skeleton-line skeleton-line--media"></span><div class="al-scheletro__righe"><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i></div></div>
    <p class="al-music-attesa loading-status is-attesa" role="status" aria-live="polite" hidden>${st.musica}</p>
    <section class="al-music" aria-label="Spotify" hidden></section>
    <section class="al-app" hidden>
      <div class="al-app__banner">
        <span class="al-app__logo" aria-hidden="true"></span>
        <span class="al-app__text"><span class="al-app__eyebrow">${foregroundLabels[lang] || foregroundLabels.en}</span><strong class="al-app__name"></strong></span>
        <span class="al-app__time" hidden></span>
      </div>
      <div class="al-open" hidden><h3 class="al-heading">${apps} <b></b></h3><ul class="al-open-apps"></ul></div>
    </section>
    <ul class="al-sensors" hidden></ul>
    <section class="al-games" aria-label="Discord" hidden></section>
    <section class="al-devices" hidden><h3 class="al-heading">${devices} <b></b></h3><ul class="al-device-list"></ul></section>
    <p class="al-empty" hidden>${empty}</p>
  </article>`

  const $ = sel => root.querySelector(sel)
  const app = $('.al-app'), banner = $('.al-app__banner'), appTime = $('.al-app__time')
  const pc = $('.al-pc'), discord = $('.al-discord-status'), place = $('.al-place')
  const sensorList = $('.al-sensors'), deviceBox = $('.al-devices'), games = $('.al-games')
  const musicBox = $('.al-music')
  const statoBox = $('.al-stato'), statoTesto = $('.al-stato__testo'), statoRiprova = $('.al-stato__riprova')
  const scheletro = $('.al-scheletro'), attesaMusica = $('.al-music-attesa')
  statoRiprova.addEventListener('click', () => riprovaAttivita())
  const fmtOra = (ms) => {
    try { return new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' }).format(new Date(ms)) } catch { return '' }
  }
  const music = createMusic(musicBox, { brand, playing, paused, showCover, showDisc, view })
  let visible = !('IntersectionObserver' in window), destroyed = false, snapshot
  let ultimoMeta = { stato: 'attesa', aggiornato: 0, inCorso: false }
  let appKey, appSince, openKey, deviceKey, sensorKey, gameKey, sessionClock, sessionSince
  let gameClocks = []
  function tick(now) {
    if (appSince) text(appTime, playbackClock(now - appSince))
    if (sessionClock) text(sessionClock, playbackClock(now - sessionSince))
    for (const [el, start] of gameClocks) text(el, playbackClock(now - start))
    music.tick(now)
  }
  function sync() {
    const needed = visible && !!(appSince || sessionClock || gameClocks.length || music.running())
    if (clocks.has(tick) !== needed) {
      if (needed) clocks.add(tick)
      else clocks.delete(tick)
      schedule()
    }
    if (visible && !document.hidden) tick(Date.now())
  }
  const observer = visible ? null : new IntersectionObserver(entries => {
    if (destroyed) return
    for (const entry of entries) {
      if (entry.target === root) visible = entry.isIntersecting
      else music.visibility(entry.isIntersecting && entry.intersectionRatio >= .15)
    }
    sync()
  }, { threshold: [0, .15] })
  observer?.observe(root)
  observer?.observe(musicBox)

  function renderApp(current) {
    const key = current ? `${current.id}:${current.icon}:${current.name}` : ''
    app.hidden = !current
    if (appKey !== key) {
      const animate = appKey && visible && !document.hidden && !motion.matches
      appKey = key
      appSince = current ? current.since || Date.now() : 0
      if (current) {
        text($('.al-app__name'), appName(current))
        const color = icon($('.al-app__logo'), current, brand)
        banner.style.setProperty('--app', color?.startsWith('#') ? color : '#1446a0')
        if (color && !color.startsWith('#')) getPalette(color).then(palette => {
          if (!destroyed && key === appKey && palette) banner.style.setProperty('--app', palette[0])
        })
        if (animate) banner.animate?.([{ transform: 'translateY(4px)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 230, easing: 'ease-out' })
      }
    }
    if (!current) return
    appSince = current.since || appSince
    appTime.hidden = !appSince
    if (compact) return
    const others = (current.apps || []).filter(a => a.id !== current.id)
    const signature = JSON.stringify(others)
    if (openKey === signature) return
    openKey = signature
    $('.al-open').hidden = !others.length
    text($('.al-open b'), String(others.length + 1))
    const list = $('.al-open-apps')
    list.replaceChildren(...others.map(a => {
      const item = node('li', 'al-open-app')
      const logo = node('span', 'al-open-app__icon')
      logo.style.setProperty('--tilt', `${seedOf(a.id) % 9 - 4}deg`)
      icon(logo, a, brand)
      item.title = appName(a)
      item.append(logo, node('span', 'al-open-app__name', item.title))
      return item
    }))
  }

  function renderDevices(items) {
    const key = JSON.stringify(items)
    if (key === deviceKey) return
    deviceKey = key
    const list = (items || []).filter(d => Object.hasOwn(kinds, d.id) && typeof d.connected === 'boolean')
    deviceBox.hidden = !list.length
    text($('.al-devices b'), `${list.filter(d => d.connected).length}/${list.length}`)
    $('.al-device-list').replaceChildren(...list.map(device => {
      const item = node('li', 'al-device')
      item.dataset.state = device.connected ? 'connected' : 'disconnected'
      const image = node('span', 'al-device__icon')
      image.innerHTML = deviceIcon(kinds[device.id])
      const status = device.connected ? connected : disconnected
      item.title = `${device.name} · ${status}`
      item.append(image, node('span', 'al-device__name', device.name), node('span', 'al-sr-only', ` ${status}`))
      return item
    }))
  }

  function renderSensors(s) {
    const key = JSON.stringify(s)
    if (sensorKey === key) return
    sensorKey = key
    sessionClock = null
    sensorList.replaceChildren()
    const add = label => {
      const li = node('li', '', label)
      sensorList.append(li)
      return li
    }
    if (s?.since) {
      sessionSince = s.since
      sessionClock = node('b', '')
      add(`${session} `).append(sessionClock)
    }
    if (s?.audio) add(({ headphones, speakers, bluetooth: 'Bluetooth' })[s.audio])
    if (s?.controller) add(controller)
    if (s?.fullscreen) add(fullscreen)
    if (s?.battery != null) add(`${s.charging ? charging : battery} ${s.battery}%`)
    sensorList.hidden = !sensorList.childElementCount
  }

  function renderGames(profile) {
    const list = (profile?.activities || []).filter(a => [0, 1, 3, 5].includes(a.type))
    const key = JSON.stringify(list)
    if (key === gameKey) return
    gameKey = key
    gameClocks = []
    games.hidden = !list.length
    games.replaceChildren(...list.map(activity => {
      const row = node('div', 'al-game')
      const art = assetUrl?.(activity, 'large_image')
      if (art) {
        const img = picture(art)
        img.onerror = () => img.remove()
        row.append(img)
      }
      const info = node('div', '')
      info.append(node('span', '', testi().act?.[activity.type] || 'Discord'), node('strong', '', activity.name))
      for (const line of [activity.details, activity.state]) if (line) info.append(node('span', '', line))
      row.append(info)
      if (activity.timestamps?.start > 0) {
        const time = node('span', 'al-app__time')
        gameClocks.push([time, activity.timestamps.start])
        row.append(time)
      }
      return row
    }))
  }

  function render(value, change = false, meta = {}) {
    snapshot = value
    if (meta && typeof meta.stato === 'string') ultimoMeta = meta
    let usatiVecchi = false
    const data = key => {
      const section = value?.sections?.[key]
      if (!section || section.data == null) return null
      if (!(section.fresh && section.expiresAt > Date.now())) usatiVecchi = true
      return section.data
    }
    const profile = presence(), status = profile?.discord_status
    const where = data('location')?.value, on = data('pc')?.online, sensors = data('sensors')
    const state = sensors?.presence
    pc.hidden = on == null && !state
    const pcState = state || (on ? 'on' : 'off')
    if (pc.dataset.state !== pcState) pc.dataset.state = pcState
    text(pc, ({ active, away, back })[state] || (on ? online : offline))
    place.hidden = !where
    text(place.lastElementChild, where === 'ufficio' ? office : out)
    discord.hidden = !status || status === 'offline' || status === 'invisible' || (compact && !pc.hidden)
    if (status) {
      const label = testi().status?.[status] || status
      text(discord.lastElementChild, label)
      discord.title = `Discord · ${label}`
      discord.setAttribute('aria-label', discord.title)
    }
    renderApp(data('app'))
    if (!compact) renderGames(profile)
    if (full) {
      renderSensors(sensors)
      renderDevices(data('devices')?.items)
    }
    const sezioneSpotify = value?.sections?.spotify
    const track = data('spotify')
    music.update(track?.title ? track : null, sezioneSpotify, change)

    const stato = ultimoMeta.stato || (value ? 'pronto' : 'attesa')
    const inCarico = stato === 'attesa' && !value
    const errore = stato === 'errore' && !value
    const aggiornando = !!ultimoMeta.inCorso && !inCarico && !errore && !!value
    const vecchio = !inCarico && !errore && !aggiornando && !!value && (stato === 'vecchio' || usatiVecchi || ultimoMeta.stato === 'errore' || ultimoMeta.stato === 'attesa')
    root.dataset.stato = inCarico ? 'attesa' : aggiornando ? 'aggiorno' : errore ? 'errore' : vecchio ? 'vecchio' : 'pronto'
    scheletro.hidden = !inCarico
    if (inCarico) {
      statoBox.hidden = false
      statoBox.className = 'al-stato loading-status is-attesa'
      text(statoTesto, st.carico)
      statoRiprova.hidden = true
    } else if (aggiornando) {
      statoBox.hidden = false
      statoBox.className = 'al-stato loading-status is-attesa'
      text(statoTesto, st.aggiorno || STATO.en.aggiorno)
      statoRiprova.hidden = true
    } else if (errore) {
      statoBox.hidden = false
      statoBox.className = 'al-stato loading-status is-errore'
      text(statoTesto, st.errore)
      statoRiprova.hidden = false
    } else if (vecchio) {
      const quando = ultimoMeta.aggiornato || sezioneSpotify?.updatedAt || Math.max(0, ...Object.values(value?.sections || {}).map((s) => Number(s?.updatedAt) || 0))
      statoBox.hidden = false
      statoBox.className = 'al-stato loading-status'
      text(statoTesto, st.vecchio(fmtOra(quando) || '--:--'))
      statoRiprova.hidden = false
    } else {
      statoBox.hidden = true
      statoRiprova.hidden = true
    }
    attesaMusica.hidden = !(stato === 'attesa' && !track?.title)
    const vuoto = !inCarico && !errore && !track?.title && app.hidden && games.hidden && deviceBox.hidden && sensorList.hidden
    $('.al-empty').hidden = !vuoto
    sync()
  }
  const stop = ascoltaAttivita(render)
  const stopPresence = onPresence?.(() => render(snapshot))
  return () => {
    destroyed = true
    stop()
    stopPresence?.()
    observer?.disconnect()
    music.destroy()
    if (clocks.delete(tick)) schedule()
  }
}

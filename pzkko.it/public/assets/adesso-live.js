import { ascoltaAttivita } from './activity-feed.js'
import { spotifyPosition } from './spotify-time.js'
import { appIconMarkup, appIconUrl, deviceIcon } from './chat-icons.js'
import { ICONS } from './icons.js'

// Il cartoncino «adesso» usa la carta e i caratteri del muro pzkko.
// Il timbro compare solo con dati freschi; le sezioni senza dati restano nascoste.
const COPY = {
  it: ['adesso', 'In diretta', '', 'Acceso', 'Spento', 'Luogo', 'In ufficio', 'In giro per il mondo', 'App', 'Nessuna app', 'Dispositivi', 'Connesso', 'Non connesso', 'In riproduzione', 'In pausa', 'Nessun ascolto', 'Dispositivo', 'Nessuna attività in corso.'],
  en: ['right now', 'Live', '', 'On', 'Off', 'Place', 'At the office', 'Out in the world', 'App', 'No app', 'Devices', 'Connected', 'Disconnected', 'Playing', 'Paused', 'Nothing playing', 'Device', 'No activity right now.'],
  es: ['ahora', 'En directo', '', 'On', 'Off', 'Lugar', 'En la oficina', 'Fuera de casa', 'App', 'Sin app', 'Dispositivos', 'Conectado', 'Desconectado', 'Reproduciendo', 'En pausa', 'Nada sonando', 'Dispositivo', 'Ninguna actividad en curso.'],
  fr: ['maintenant', 'En direct', '', 'On', 'Off', 'Lieu', 'Au bureau', 'Ailleurs', 'App', 'Aucune app', 'Appareils', 'Connecté', 'Déconnecté', 'En lecture', 'En pause', 'Rien en écoute', 'Appareil', 'Aucune activité en cours.'],
  de: ['jetzt', 'Live', '', 'An', 'Aus', 'Ort', 'Im Büro', 'Unterwegs', 'App', 'Keine App', 'Geräte', 'Verbunden', 'Getrennt', 'Wiedergabe', 'Pause', 'Nichts gehört', 'Gerät', 'Derzeit keine Aktivität.'],
  pt: ['agora', 'Ao vivo', '', 'Ligado', 'Desligado', 'Local', 'No escritório', 'Fora de casa', 'App', 'Sem app', 'Dispositivos', 'Conectado', 'Desconectado', 'Tocando', 'Pausado', 'Nada ouvindo', 'Dispositivo', 'Nenhuma atividade em curso.'],
  ru: ['сейчас', 'В эфире', '', 'Включен', 'Выключен', 'Место', 'В офисе', 'Вне дома', 'Приложение', 'Нет приложения', 'Устройства', 'Подключено', 'Отключено', 'Воспроизведение', 'Пауза', 'Ничего не слушаю', 'Устройство', 'Сейчас нет активности.'],
  ja: ['いま', 'ライブ', '', 'オン', 'オフ', '場所', 'オフィス', '外出中', 'アプリ', 'アプリなし', 'デバイス', '接続済み', '未接続', '再生中', '一時停止', '再生なし', 'デバイス', '現在アクティビティはありません。'],
  zh: ['此刻', '实况', '', '开', '关', '地点', '在办公室', '外出中', '应用', '无应用', '设备', '已连接', '未连接', '播放中', '已暂停', '无播放', '设备', '当前没有活动。'],
}

const DEVICES = [
  ['iphone-16-pro', 'iPhone 16 Pro', 'phone-pro'],
  ['iphone-se-1', 'iPhone SE', 'phone-se'],
  ['desktop', 'PC', 'desktop'],
  ['epson', 'Epson', 'printer'],
  ['lg', 'LG', 'tv'],
]

let nextId = 0

function clock(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
    : `${minutes}:${String(rest).padStart(2, '0')}`
}

function rotazione(chiave) {
  let hash = 2166136261
  for (const character of String(chiave)) {
    hash ^= character.codePointAt(0)
    hash = Math.imul(hash, 16777619)
  }
  const gradi = ((hash >>> 0) % 2001) / 100 - 10
  const ampiezza = Math.max(3, Math.abs(gradi))
  return (gradi < 0 ? -ampiezza : ampiezza).toFixed(1)
}

export function monta(root, {
  lang = 'it',
  brand,
  compact = root.id === 'card-activity',
  presence = () => null,
  onPresence,
  testi = () => ({}),
  icons = {},
} = {}) {
  const [title, , unknown, on, off, place, office, world, appLabel, noApp, devicesLabel,
    connected, disconnected, playing, paused, idle, deviceLabel, nothing] = COPY[lang] || COPY.en
  const custom = testi() || {}
  const statusLabels = { online: 'online', idle: 'idle', dnd: 'dnd', offline: 'offline', ...(custom.status || {}) }
  const activityLabels = { 0: 'Playing a game', 1: 'Streaming', 3: 'Watching', 5: 'Competing', ...(custom.act || {}) }
  const deviceLabels = { desktop: 'desktop', web: 'browser', mobile: 'phone', ...(custom.devices || {}) }
  const deviceIcons = {
    desktop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3.2 3 15.8 0 19M12 2.5c-3 3.2-3 15.8 0 19"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 17a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM7 4v13h10V4z"/></svg>',
    ...icons,
  }
  const id = `adesso-${++nextId}`
  root.classList.add('adesso-live')
  root.classList.toggle('is-compact', compact)
  root.classList.remove('widget')
  root.removeAttribute('aria-live') // una sola regione di stato: il progresso non deve essere annunciato ogni secondo
  root.lang = lang

  root.innerHTML = `
    <article class="al-card" aria-labelledby="${id}-title">
      <header class="al-head">
        <div class="al-heading">
          <h2 class="al-title" id="${id}-title">${title}</h2>
          <span class="al-live al-presence" data-state="offline" role="status" aria-live="polite" aria-atomic="true"><span data-value="presence"></span></span>
        </div>
        <dl class="al-statuses">
          <div class="status-line" data-status="pc"><dt><span class="status-dot" aria-hidden="true"></span>PC</dt><dd data-value="pc"></dd></div>
          <div class="status-line" data-status="location"><dt><span class="status-dot" aria-hidden="true"></span>${place}:</dt><dd data-value="location"></dd></div>
        </dl>
      </header>
      <p class="al-empty" hidden>${nothing}</p>
      <section class="al-discord" aria-label="Discord" hidden><div class="al-games"></div></section>
      <div class="al-main">
        <div class="al-app">
          <h3 class="al-section-title">${appLabel}</h3>
          <div class="al-app__row">
            <span class="al-app__logo" role="img"></span>
            <span class="al-app__text"><b data-value="app-name"></b><span data-value="app"></span></span>
          </div>
        </div>
        <div class="al-devices">
          <h3 class="al-section-title">${devicesLabel}</h3>
          <ul class="al-device-list" role="list">${DEVICES.map(([deviceId, name, kind]) => `<li class="al-device" data-device="${deviceId}"><span class="al-device__icon" style="--r:${rotazione(deviceId)}deg" aria-hidden="true">${deviceIcon(kind)}</span><span class="al-device__text"><b>${name}</b><span class="sub" data-value="${deviceId}"></span></span></li>`).join('')}</ul>
        </div>
      </div>
      <div class="al-music">
        <div class="al-section-head"><h3 class="al-section-title"><span aria-hidden="true">${brand?.('spotify') || ''}</span>Spotify</h3><span class="al-playstate"></span></div>
        <div class="al-track">
          <div class="al-record"><img alt="" width="112" height="112" decoding="async" loading="lazy" hidden></div>
          <div class="al-track__lines"><b><a target="_blank" rel="noopener noreferrer"></a></b><span class="al-artists"></span><span class="al-album"></span><span class="al-output"></span></div>
        </div>
        <div class="al-timeline" hidden><div class="al-timeline__track"><div class="al-timeline__fill"></div></div><small></small></div>
      </div>
      <footer class="al-foot" hidden><span data-value="active-on"></span><div class="al-presence-devices"></div></footer>
    </article>`

  const find = (selector) => root.querySelector(selector)
  const values = new Map([...root.querySelectorAll('[data-value]')].map((element) => [element.dataset.value, element]))
  const setText = (element, value) => { if (element && element.textContent !== value) element.textContent = value }
  const setState = (key, state, value) => {
    const element = find(`[data-status="${key}"]`)
    if (element) element.dataset.state = state
    setText(values.get(key), value)
  }
  const stamp = find('.al-live'), empty = find('.al-empty')
  const discordSection = find('.al-discord'), gamesBox = find('.al-games')
  const statuses = find('.al-statuses'), main = find('.al-main')
  const foot = find('.al-foot'), presenceDevices = find('.al-presence-devices')
  const appSection = find('.al-app'), appLogo = find('.al-app__logo')
  const music = find('.al-music'), playstate = find('.al-playstate')
  const trackLink = find('.al-track__lines a'), artists = find('.al-artists'), album = find('.al-album'), output = find('.al-output')
  const cover = find('.al-record img'), timeline = find('.al-timeline'), bar = find('.al-timeline__fill'), times = find('.al-timeline small')
  let track = null, anchor = 0, frame = 0, logoKey = null, devicesKey = '', discordKey = ''
  let lastSnapshot = null

  function draw() {
    if (!track?.durationMs) return
    const position = spotifyPosition(track, anchor)
    const display = `${clock(position)} / ${clock(track.durationMs)}`
    bar.style.transform = `scaleX(${position / track.durationMs})`
    setText(times, display)
  }

  function tick() {
    frame = 0
    if (!root.isConnected || document.hidden) return
    draw()
    if (track?.isPlaying && track.durationMs) frame = requestAnimationFrame(tick)
  }

  function stopTick() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  }

  function syncTick() {
    const active = Boolean(track?.isPlaying && track.durationMs && root.isConnected && !document.hidden)
    if (active && !frame) frame = requestAnimationFrame(tick)
    else if (!active) stopTick()
    draw()
  }

  function renderDiscord(list) {
    const key = JSON.stringify(list.map((activity) => [activity.id, activity.name, activity.type, activity.details, activity.state]))
    if (key === discordKey) return
    discordKey = key
    gamesBox.replaceChildren()
    for (const activity of list) {
      const article = document.createElement('article')
      article.className = 'al-discord-game'
      const heading = document.createElement('h3')
      heading.className = 'al-section-title'
      heading.textContent = activityLabels[activity.type] || activityLabels[0]
      const lines = document.createElement('div')
      lines.className = 'al-track__lines'
      const name = document.createElement('b')
      name.textContent = activity.name || ''
      const details = document.createElement('span')
      details.className = 'al-album'
      details.textContent = activity.details || ''
      details.hidden = !activity.details
      const state = document.createElement('span')
      state.className = 'al-album'
      state.textContent = activity.state || ''
      state.hidden = !activity.state
      lines.append(name, details, state)
      article.append(heading, lines)
      gamesBox.append(article)
    }
    discordSection.hidden = !list.length
  }

  function render(snapshot) {
    lastSnapshot = snapshot
    const sections = snapshot?.sections || {}
    const fresh = (key) => Boolean(sections[key]?.fresh && sections[key].expiresAt > Date.now())
    const data = (key) => fresh(key) ? sections[key].data : null
    const hasSignal = Object.keys(sections).some(fresh)
    const profile = presence() || null
    const discordStatus = profile?.discord_status || 'offline'
    root.dataset.stato = discordStatus
    stamp.dataset.state = discordStatus
    setText(values.get('presence'), statusLabels[discordStatus] || discordStatus)
    const discord = (profile?.activities || []).filter((activity) => [0, 1, 3, 5].includes(activity.type))
    renderDiscord(discord)

    const online = data('pc')?.online
    setState('pc', online == null ? 'unknown' : online ? 'on' : 'off', online == null ? unknown : online ? on : off)
    const where = data('location')?.value
    setState('location', where || 'unknown', where === 'ufficio' ? office : where === 'mondo' ? world : unknown)

    const current = data('app')
    const appAvailable = Boolean(current)
    const appName = appAvailable ? String(current.name || '').replace(/-desktop$/i, '') : ''
    const appDescription = appAvailable ? appName : fresh('app') ? noApp : unknown
    appLogo.setAttribute('aria-label', `${appLabel}: ${appDescription}`)
    setText(values.get('app-name'), appName)
    setText(values.get('app'), appAvailable ? '' : appDescription)
    const logo = current && (ICONS[current.icon] ? current.icon : ICONS[current.id] ? current.id : null)
    const customIcon = current && !logo && /^[a-f0-9]{16}$/.test(current.icon) ? `/api/activity-icon?icon=${current.icon}` : null
    const fallback = current && !logo && !customIcon ? appIconUrl(current.id || current.icon || 'app') : null
    const nextLogoKey = current
      ? (logo ? `brand:${logo}` : customIcon ? `file:${current.icon}` : `fallback:${fallback}`)
      : 'empty'
    if (nextLogoKey !== logoKey) {
      logoKey = nextLogoKey
      appLogo.replaceChildren()
      appLogo.style.setProperty('--r', `${rotazione(current?.id || current?.icon || 'app')}deg`)
      appLogo.classList.toggle('is-generic', !current)
      if (logo) appLogo.innerHTML = brand?.(logo) || ''
      else if (customIcon) {
        const image = document.createElement('img')
        image.className = 'pixel-icon'
        image.alt = ''
        image.width = 40
        image.height = 40
        image.decoding = 'async'
        image.src = customIcon
        image.addEventListener('error', () => {
          appLogo.innerHTML = appIconMarkup(current?.id || current?.icon || 'app')
        }, { once: true })
        appLogo.append(image)
      } else if (fallback) appLogo.innerHTML = appIconMarkup(current.id || current.icon || 'app')
    }

    for (const [deviceId, name] of DEVICES) {
      const item = data('devices')?.items?.find((entry) => entry.id === deviceId)
      const connectedValue = item?.connected
      const state = connectedValue == null ? 'unknown' : connectedValue ? 'connected' : 'disconnected'
      const label = connectedValue == null ? unknown : connectedValue ? connected : disconnected
      const row = find(`[data-device="${deviceId}"]`)
      row.dataset.state = state
      setText(values.get(deviceId), label)
    }

    track = data('spotify')
    const hasTrack = Boolean(track?.title)
    const noActivity = !discord.length && !current && !hasTrack && (!hasSignal || (fresh('app') && fresh('spotify')))
    root.dataset.empty = String(noActivity)
    empty.hidden = !noActivity
    statuses.hidden = noActivity || !hasSignal
    main.hidden = noActivity || !hasSignal
    appSection.hidden = noActivity || !hasSignal
    music.hidden = noActivity || !hasTrack
    const musicState = !track ? 'unknown' : !hasTrack ? 'idle' : track.isPlaying ? 'playing' : 'paused'
    music.dataset.state = musicState
    setText(playstate, !track ? unknown : !hasTrack ? idle : track.isPlaying ? playing : paused)
    setText(trackLink, track?.title || '')
    trackLink.hidden = !hasTrack
    if (hasTrack && track.spotifyUrl) trackLink.href = track.spotifyUrl
    else trackLink.removeAttribute('href')
    setText(artists, track?.artists?.join(', ') || '')
    setText(album, track?.album || '')
    setText(output, track?.deviceName ? `${deviceLabel}: ${track.deviceName}` : '')
    const artwork = track?.artworkUrl || ''
    if (artwork !== cover.getAttribute('src')) {
      if (artwork) cover.src = artwork
      else cover.removeAttribute('src')
      cover.hidden = !artwork
    }
    cover.parentElement.hidden = !artwork
    timeline.hidden = !track?.durationMs
    anchor = track?.observedAt || sections.spotify?.updatedAt || 0
    syncTick()

    const activeDevices = [
      ['desktop', 'active_on_discord_desktop'],
      ['web', 'active_on_discord_web'],
      ['mobile', 'active_on_discord_mobile'],
    ].filter(([, property]) => profile?.[property])
    const nextDevicesKey = activeDevices.map(([deviceId]) => deviceId).join('|')
    if (nextDevicesKey !== devicesKey) {
      devicesKey = nextDevicesKey
      presenceDevices.replaceChildren()
      for (const [deviceId] of activeDevices) {
        const chip = document.createElement('span')
        chip.className = 'al-device-chip'
        chip.dataset.device = deviceId
        const icon = document.createElement('span')
        icon.className = 'al-device-chip__icon'
        icon.setAttribute('aria-hidden', 'true')
        icon.innerHTML = deviceIcons[deviceId] || ''
        chip.append(icon, document.createTextNode(deviceLabels[deviceId] || deviceId))
        presenceDevices.append(chip)
      }
    }
    foot.hidden = !activeDevices.length
    setText(values.get('active-on'), custom.activeOn || 'Active on')
  }

  cover.addEventListener('error', () => {
    cover.hidden = true
    cover.parentElement.hidden = true
    cover.removeAttribute('src')
  })
  const visibility = () => syncTick()
  document.addEventListener('visibilitychange', visibility)
  render(null)
  const unsubscribe = ascoltaAttivita(render)
  const unsubscribePresence = onPresence?.(() => render(lastSnapshot))
  return () => {
    stopTick()
    document.removeEventListener('visibilitychange', visibility)
    unsubscribe()
    unsubscribePresence?.()
  }
}

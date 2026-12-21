import { ascoltaAttivita } from './activity-feed.js'
import { spotifyPosition } from './spotify-time.js'
import { deviceIcon } from './chat-icons.js'
import { ICONS } from './icons.js'

// Il cartoncino «adesso» usa la carta e i caratteri del muro pzkko.
// Il timbro compare solo con dati freschi; le sezioni senza dati restano nascoste.
// I simbolini pixel (art/adesso-pixel) raccontano lo stato senza sostituire i loghi veri.
const PIXEL = (name) => `/art/adesso-pixel/${name}.png`
const pixel = (name, className = '') => `<img class="al-pixel${className ? ` ${className}` : ''}" src="${PIXEL(name)}" alt="" aria-hidden="true" width="18" height="18" decoding="async">`
// Segnaposto neutro per un'app senza logo vero né marchio conosciuto.
const GENERIC_APP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.5h17" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="6.5" cy="7.3" r=".8" fill="currentColor"/><circle cx="9" cy="7.3" r=".8" fill="currentColor"/></svg>'
const COPY = {
  it: ['adesso', 'Dal vivo', '', 'Acceso', 'Spento', 'Luogo', 'In ufficio', 'In giro per il mondo', 'App', 'Nessuna app', 'Dispositivi', 'Connesso', 'Non connesso', 'In riproduzione', 'In pausa', 'Nessun ascolto', 'Dispositivo', 'Nessuna attività in corso.', 'In diretta dal mio PC', 'PC spento', 'Aperte sul PC'],
  en: ['right now', 'Live', '', 'On', 'Off', 'Place', 'At the office', 'Out in the world', 'App', 'No app', 'Devices', 'Connected', 'Disconnected', 'Playing', 'Paused', 'Nothing playing', 'Device', 'No activity right now.', 'Live from my PC', 'PC off', 'Open on PC'],
  es: ['ahora', 'En vivo', '', 'On', 'Off', 'Lugar', 'En la oficina', 'Fuera de casa', 'App', 'Sin app', 'Dispositivos', 'Conectado', 'Desconectado', 'Reproduciendo', 'En pausa', 'Nada sonando', 'Dispositivo', 'Ninguna actividad en curso.', 'En directo desde mi PC', 'PC apagado', 'Abiertas en el PC'],
  fr: ['maintenant', 'En direct', '', 'On', 'Off', 'Lieu', 'Au bureau', 'Ailleurs', 'App', 'Aucune app', 'Appareils', 'Connecté', 'Déconnecté', 'En lecture', 'En pause', 'Rien en écoute', 'Appareil', 'Aucune activité en cours.', 'En direct depuis mon PC', 'PC éteint', 'Ouvertes sur le PC'],
  de: ['jetzt', 'Live', '', 'An', 'Aus', 'Ort', 'Im Büro', 'Unterwegs', 'App', 'Keine App', 'Geräte', 'Verbunden', 'Getrennt', 'Wiedergabe', 'Pause', 'Nichts gehört', 'Gerät', 'Derzeit keine Aktivität.', 'Live von meinem PC', 'PC aus', 'Auf dem PC offen'],
  pt: ['agora', 'Ao vivo', '', 'Ligado', 'Desligado', 'Local', 'No escritório', 'Fora de casa', 'App', 'Sem app', 'Dispositivos', 'Conectado', 'Desconectado', 'Tocando', 'Pausado', 'Nada ouvindo', 'Dispositivo', 'Nenhuma atividade em curso.', 'Ao vivo do meu PC', 'PC desligado', 'Abertas no PC'],
  ru: ['сейчас', 'В эфире', '', 'Включен', 'Выключен', 'Место', 'В офисе', 'Вне дома', 'Приложение', 'Нет приложения', 'Устройства', 'Подключено', 'Отключено', 'Воспроизведение', 'Пауза', 'Ничего не слушаю', 'Устройство', 'Сейчас нет активности.', 'В эфире с моего ПК', 'ПК выключен', 'Открыто на ПК'],
  ja: ['いま', 'ライブ', '', 'オン', 'オフ', '場所', 'オフィス', '外出中', 'アプリ', 'アプリなし', 'デバイス', '接続済み', '未接続', '再生中', '一時停止', '再生なし', 'デバイス', '現在アクティビティはありません。', 'PCからライブ', 'PCオフ', 'PCで開いているアプリ'],
  zh: ['此刻', '直播', '', '开', '关', '地点', '在办公室', '外出中', '应用', '无应用', '设备', '已连接', '未连接', '播放中', '已暂停', '无播放', '设备', '当前没有活动。', '来自我的 PC 直播', 'PC 已关闭', 'PC 上打开的'],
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

function hash32(text) {
  let hash = 2166136261
  for (const character of String(text)) {
    hash ^= character.codePointAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

// PRNG deterministico: lo stesso brano dà sempre le stesse macchie e le stesse
// particelle, un brano diverso le cambia tutte.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const colorDistance = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])
const rgb = (color) => `rgb(${color[0]} ${color[1]} ${color[2]})`

// Un colore CSS (rgb(...) o hsl(...)) -> [r, g, b]: serve per pesare la tinta del foglio.
const parseColor = (color) => {
  const value = String(color).trim()
  const rgbParts = value.match(/^rgba?\(([^)]+)\)$/)?.[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat)
  if (rgbParts?.length >= 3 && rgbParts.slice(0, 3).every(Number.isFinite)) return rgbParts.slice(0, 3)
  const hslParts = value.match(/^hsla?\(([^)]+)\)$/)?.[1].split(/[\s,/]+/).filter(Boolean)
  if (!hslParts?.length) return null
  const [h, s, l] = [parseFloat(hslParts[0]), parseFloat(hslParts[1]) / 100, parseFloat(hslParts[2]) / 100]
  if (![h, s, l].every(Number.isFinite)) return null
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}
// Luminanza percepita media dei colori: sotto ~0.42 la scritta sul foglio va chiara, non nera.
const isDarkPalette = (colors) => {
  const parsed = colors.map(parseColor).filter(Boolean)
  if (!parsed.length) return false
  const media = parsed.reduce((somma, [r, g, b]) => somma + (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, 0) / parsed.length
  return media < 0.42
}
// L'esatto colore opposto (complementare) di un colore: 255 - ogni canale.
const complement = (color) => {
  const parsed = parseColor(color)
  return parsed ? rgb(parsed.map((canale) => Math.round(255 - canale))) : color
}

// Palette dalla copertina: tre colori distinti campionati su una miniatura.
// Le copertine sono servite con CORS aperto (mzstatic e scdn), quindi il
// canvas non si sporca; se qualcosa va storto vale il fallback dal seed.
const paletteCache = new Map()
function paletteFromCover(url) {
  if (paletteCache.has(url)) return paletteCache.get(url)
  const promise = new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 24
        canvas.height = 24
        const context = canvas.getContext('2d', { willReadFrequently: true })
        context.drawImage(image, 0, 0, 24, 24)
        const { data } = context.getImageData(0, 0, 24, 24)
        const buckets = new Map()
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue
          const key = `${data[i] >> 4}/${data[i + 1] >> 4}/${data[i + 2] >> 4}`
          const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 }
          bucket.r += data[i]
          bucket.g += data[i + 1]
          bucket.b += data[i + 2]
          bucket.n++
          buckets.set(key, bucket)
        }
        const colors = []
        for (const bucket of [...buckets.values()].sort((a, b) => b.n - a.n)) {
          const color = [bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n].map(Math.round)
          if (colors.every((other) => colorDistance(color, other) > 48)) colors.push(color)
          if (colors.length === 3) break
        }
        resolve(colors.length ? colors.map(rgb) : null)
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
  paletteCache.set(url, promise)
  return promise
}

// Senza copertina (o canvas non leggibile) i colori nascono dal seed del brano.
function fallbackPalette(seed) {
  const rng = mulberry32(seed)
  const hue = Math.floor(rng() * 360)
  return [
    `hsl(${hue} 42% 52%)`,
    `hsl(${(hue + 42) % 360} 48% 42%)`,
    `hsl(${(hue + 205) % 360} 38% 58%)`,
  ]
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
  const [title, liveNow, unknown, , , place, office, world, , , devicesLabel,
    connected, disconnected, playing, paused, idle, deviceLabel, nothing,
    directOn, directOff, openOnPc] = COPY[lang] || COPY.en
  const custom = testi() || {}
  const statusLabels = { online: 'online', idle: 'idle', dnd: 'dnd', offline: 'offline', ...(custom.status || {}) }
  const activityLabels = { 0: 'Playing a game', 1: 'Streaming', 3: 'Watching', 5: 'Competing', ...(custom.act || {}) }
  const deviceLabels = { desktop: 'desktop', web: 'browser', mobile: 'phone', ...(custom.devices || {}) }
  const deviceIcons = {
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
          <p class="al-direct" data-state="unknown" hidden><span class="al-direct__dot" aria-hidden="true"></span><span data-value="pc"></span></p>
          <div class="al-stamps">
            <span class="al-live al-presence" data-state="offline" role="status" aria-live="polite" aria-atomic="true"><span data-value="presence"></span></span>
            <div class="status-line" data-status="location">
              <dt><span class="status-dot" aria-hidden="true"></span><span class="al-sr-only">${place}</span></dt>
              <dd data-value="location"></dd>
            </div>
          </div>
        </div>
        <span class="al-onair" aria-hidden="true" hidden><span class="al-onair__dot"></span>${liveNow}</span>
      </header>
      <span class="al-symbols" aria-hidden="true"></span>
      <p class="al-empty" hidden>${nothing}</p>
      <section class="al-discord" aria-label="Discord" hidden><div class="al-games"></div></section>
      <div class="al-main">
        <div class="al-app">
          <h3 class="al-section-title al-app__head">
            <span class="al-app__title">${openOnPc}</span>
            <span class="al-app__leader" aria-hidden="true"></span>
            <span class="al-app__count" data-value="app-count">0</span>
          </h3>
          <div class="al-app__banner">
            <span class="al-app__logo" role="img"></span>
            <span class="al-app__text"><b data-value="app-name"></b><span class="al-app__time" data-value="app-time" hidden></span></span>
          </div>
          <ul class="al-open-apps" role="list" hidden></ul>
        </div>
        <div class="al-devices">
          <h3 class="al-section-title">${devicesLabel}</h3>
          <ul class="al-device-list" role="list">${DEVICES.map(([deviceId, name, kind]) => `<li class="al-device" data-device="${deviceId}"><span class="al-device__icon" style="--r:${rotazione(deviceId)}deg" aria-hidden="true">${deviceIcon(kind)}</span><span class="al-device__text"><b>${name}</b><span class="sub" data-value="${deviceId}"></span></span></li>`).join('')}</ul>
        </div>
      </div>
      <div class="al-music">
        <div class="al-section-head"><h3 class="al-section-title"><span aria-hidden="true">${brand?.('spotify') || ''}</span>Spotify</h3><span class="al-playstate"><span></span></span></div>
        <div class="al-track">
          <div class="al-record"><img alt="" width="112" height="112" decoding="async" loading="lazy" hidden><span class="al-record__stack" aria-hidden="true"></span></div>
          <div class="al-track__lines"><b><a target="_blank" rel="noopener noreferrer"></a></b><span class="al-artists"></span><span class="al-album"></span><span class="al-output"><span class="al-output__icon" aria-hidden="true"></span><span class="al-output__text"></span></span></div>
        </div>
        <div class="al-timeline" hidden><div class="al-timeline__track"><div class="al-timeline__fill"></div></div><small>${pixel('11-tempo-trascorso', 'al-timeline__pixel')}<span class="al-timeline__clock"></span></small></div>
      </div>
      <footer class="al-foot" hidden><span data-value="active-on"></span><div class="al-presence-devices"></div></footer>
      <img class="al-sticker" alt="" aria-hidden="true" hidden decoding="async">
    </article>`

  const find = (selector) => root.querySelector(selector)
  const values = new Map([...root.querySelectorAll('[data-value]')].map((element) => [element.dataset.value, element]))
  const setText = (element, value) => { if (element && element.textContent !== value) element.textContent = value }
  const setState = (key, state, value) => {
    const element = find(`[data-status="${key}"]`)
    if (element) element.dataset.state = state
    setText(values.get(key), value)
  }
  const card = find('.al-card')
  const stamp = find('.al-live'), empty = find('.al-empty')
  const discordSection = find('.al-discord'), gamesBox = find('.al-games')
  const stamps = find('.al-stamps'), direct = find('.al-direct'), onair = find('.al-onair')
  const locationLine = find('[data-status="location"]'), main = find('.al-main')
  const foot = find('.al-foot'), presenceDevices = find('.al-presence-devices')
  const appSection = find('.al-app'), appBanner = find('.al-app__banner'), appLogo = find('.al-app__logo'), appCount = find('.al-app__count'), openApps = find('.al-open-apps')
  const music = find('.al-music'), playstate = find('.al-playstate')
  const trackLink = find('.al-track__lines a'), artists = find('.al-artists'), album = find('.al-album')
  const output = find('.al-output'), outputIcon = find('.al-output__icon'), outputText = find('.al-output__text')
  const cover = find('.al-record img'), stack = find('.al-record__stack'), timeline = find('.al-timeline'), bar = find('.al-timeline__fill'), times = find('.al-timeline__clock')
  const sticker = find('.al-sticker')
  const symbols = find('.al-symbols')
  let track = null, anchor = 0, frame = 0, logoKey = null, devicesKey = '', discordKey = '', appKey = '', lastAppId = null
  let openAppsKey = null
  let trackKey = null, liveKey = null, flashSeq = 0
  // Memoria del cambio brano: la canzone precedente resta qui per qualche
  // secondo, il tempo dell'animazione dalla vecchia alla nuova.
  const SONG_MEMORY_MS = 5000
  let lastSongKey = '', lastSong = null, previousSong = null, previousSongAt = 0, switchTimer = 0
  // Cartone colorato sotto la canzone: macchie e particelle calcolate dal
  // brano, colori presi dalla copertina. Una copertina rotta si riprova dopo
  // mezzo minuto invece di essere ritentata a ogni giro.
  let grooveKey = '', grooveSeed = 0, grooveArtwork = ''
  let brokenArtwork = '', brokenAt = 0
  let appCountValue = null, lastLocationState = null, currentForeground = null
  let timerAppId = '', timerSince = 0, timerLocalSince = 0
  const seenApps = new Set()
  let lastSnapshot = null

  function appBrand(app) {
    if (!app) return null
    return ICONS[app.icon] ? app.icon : ICONS[app.id] ? app.id : null
  }

  function appCustomIcon(app) {
    return app && !appBrand(app) && /^[a-f0-9]{16}$/.test(app.icon) ? `/api/activity-icon?icon=${app.icon}` : null
  }

  function appIconKey(app) {
    const mark = appBrand(app)
    if (mark) return `brand:${mark}`
    if (appCustomIcon(app)) return `file:${app.icon}`
    return `generic:${app?.id || app?.icon || 'app'}`
  }

  // Il colore dell'app: dal marchio se è conosciuto (ICONS porta il colore),
  // altrimenti dal pixel più vistoso della PNG del suo logo (il più saturo,
  // saltando trasparenti, bianchi, neri e grigi: la media li slaverebbe).
  // Senza logo vero è null. I fallimenti non si cachano in eterno: si riprova
  // dopo mezzo minuto, come le copertine rotte.
  const appColorCache = new Map(), appColorKo = new Map()
  const APP_COLOR_RIPROVA_MS = 30000
  function appColor(app) {
    const mark = appBrand(app)
    if (mark && ICONS[mark]?.[0]) return `#${ICONS[mark][0]}`
    const custom = appCustomIcon(app)
    if (!custom) return null
    if (appColorCache.has(custom)) return appColorCache.get(custom)
    if (Date.now() - (appColorKo.get(custom) || 0) < APP_COLOR_RIPROVA_MS) return null
    const promise = new Promise((resolve) => {
      const image = new Image()
      image.onload = () => {
        let color = null
        try {
          const canvas = document.createElement('canvas')
          canvas.width = 24
          canvas.height = 24
          const context = canvas.getContext('2d', { willReadFrequently: true })
          context.drawImage(image, 0, 0, 24, 24)
          const { data } = context.getImageData(0, 0, 24, 24)
          let best = 0, pick = null
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 200) continue
            const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255
            const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
            const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1))
            if (s < .35 || l > .93 || l < .07) continue
            const viva = s * (1 - Math.abs(l - .55) * 1.4)
            if (viva > best) { best = viva; pick = [data[i], data[i + 1], data[i + 2]] }
          }
          if (pick) color = rgb(pick)
        } catch { color = null }
        if (color) { appColorCache.set(custom, color); appColorKo.delete(custom) }
        else { appColorCache.delete(custom); appColorKo.set(custom, Date.now()) }
        resolve(color)
      }
      image.onerror = () => { appColorCache.delete(custom); appColorKo.set(custom, Date.now()); resolve(null) }
      image.src = custom
    })
    appColorCache.set(custom, promise)
    return promise
  }

  // Il nastro dell'app in primo piano si tinge del colore dell'app; se il
  // colore è chiaro la scritta sul nastro diventa scura.
  async function paintAppBanner(app) {
    const key = app ? appIconKey(app) : 'empty'
    let color = app ? appColor(app) : null
    if (color && typeof color.then === 'function') color = await color
    if (logoKey !== key) return // è cambiata l'app nel frattempo
    if (color) {
      appBanner.style.setProperty('--app', color)
      appBanner.classList.toggle('is-chiaro', !isDarkPalette([color]))
    } else {
      appBanner.style.removeProperty('--app')
      appBanner.classList.remove('is-chiaro')
    }
  }

  // Logo vero: marchio SVG se conosciuto, altrimenti la PNG estratta dal
  // sistema. Il segnaposto compare solo quando manca davvero il logo.
  function fillAppIcon(host, app, { pixelFallback = false } = {}) {
    host.replaceChildren()
    host.style.setProperty('--r', `${rotazione(app?.id || app?.icon || 'app')}deg`)
    const logo = appBrand(app)
    if (logo) { host.innerHTML = brand?.(logo) || ''; return }
    const custom = appCustomIcon(app)
    const placeholder = () => {
      host.replaceChildren()
      host.innerHTML = pixelFallback ? pixel('01-finestra-attiva', 'al-app__fallback') : GENERIC_APP
    }
    if (custom) {
      const image = document.createElement('img')
      image.className = 'pixel-icon'
      image.alt = ''
      image.width = 40
      image.height = 40
      image.decoding = 'async'
      image.src = custom
      image.addEventListener('error', () => {
        if (image.parentNode !== host) return
        placeholder()
      }, { once: true })
      host.append(image)
      return
    }
    placeholder()
  }

  function elapsedLabel(ms) {
    const total = Math.max(0, Math.floor(ms / 1000))
    if (total < 60) return `${total}s`
    const minutes = Math.floor(total / 60)
    if (minutes < 60) return `${minutes}m ${String(total % 60).padStart(2, '0')}s`
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
  }

  function refreshAppTime() {
    const element = values.get('app-time')
    if (!element || document.hidden) return
    const since = timerSince || timerLocalSince
    if (!currentForeground || !since) {
      element.hidden = true
      setText(element, '')
      return
    }
    element.hidden = false
    const label = elapsedLabel(Date.now() - since)
    if (element.textContent !== label) {
      element.textContent = label
      if (label) {
        element.classList.remove('is-tick')
        void element.offsetWidth
        element.classList.add('is-tick')
      }
    }
  }

  function renderOpenApps(list) {
    const key = list.map((app) => `${appIconKey(app)}|${app.id || ''}|${app.name || ''}`).join('~')
    if (key === openAppsKey) return
    openAppsKey = key
    openApps.replaceChildren()
    openApps.hidden = !list.length
    list.forEach((app, index) => {
      const item = document.createElement('li')
      item.className = 'al-open-app is-new'
      item.style.setProperty('--i', String(index))
      item.dataset.app = app.id || ''
      const label = String(app.name || app.id || '')
      if (label) item.title = label
      const icon = document.createElement('span')
      icon.className = 'al-open-app__icon'
      icon.setAttribute('aria-hidden', 'true')
      fillAppIcon(icon, app)
      const name = document.createElement('span')
      name.className = 'al-open-app__name'
      name.textContent = label
      item.append(icon, name)
      openApps.append(item)
    })
  }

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

  // Cambio brano: la copertina uscente scivola via mentre quella nuova entra.
  // L'animazione dura poco; la memoria del brano precedente resta per
  // SONG_MEMORY_MS e poi si svuota da sola.
  // La sezione Spotify si ri-anima a ogni brano e si tinge con la palette
  // della copertina (o con una tavolozza dal seed del brano se manca).
  function seedGroove(key, artworkUrl) {
    grooveKey = key
    grooveSeed = hash32(key)
    grooveArtwork = artworkUrl || ''
    music.classList.remove('is-new')
    void music.offsetWidth
    music.classList.add('is-new')
    applyPalette(key, grooveArtwork, grooveSeed)
  }

  async function applyPalette(key, artworkUrl, seed) {
    const colors = artworkUrl ? await paletteFromCover(artworkUrl) : null
    if (grooveKey !== key) return // nel frattempo è cambiato il brano
    const palette = colors?.length ? colors : fallbackPalette(seed)
    // Le variabili della palette stanno sulla sezione musica: è il cartone a righe.
    music.style.setProperty('--g1', palette[0])
    music.style.setProperty('--g2', palette[1] || palette[0])
    music.style.setProperty('--g3', palette[2] || palette[1] || palette[0])
    music.style.setProperty('--gp', palette[1] || palette[0])
    // Il foglio del cartoncino prende l'esatto colore opposto della palette
    // della copertina (la stessa ricerca di colori della striscia sotto); se il
    // colore opposto è scuro la scritta (l'inchiostro) diventa bianca.
    const foglio = [complement(palette[0]), complement(palette[1] || palette[0])]
    card.style.setProperty('--g1', foglio[0])
    card.style.setProperty('--g2', foglio[1])
    card.classList.add('is-tinta')
    card.classList.toggle('is-scuro', isDarkPalette(foglio))
  }

  // Sticker "brano nuovo": quando parte una canzone mai sentita da questo
  // browser compare uno sticker (scelto dall'hash del brano) per qualche
  // secondo, poi svanisce. I brani visti stanno in localStorage.
  const SEEN_KEY = 'pzkko.sticker.seen'
  let stickerTimer = 0, stickerOutTimer = 0
  function isNewSong(key) {
    try {
      const seen = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'))
      if (seen.has(key)) return false
      // Segno in ritardo: cosi tutte le istanze del cartoncino in pagina
      // vedono il brano come nuovo e fanno comparire il loro sticker.
      setTimeout(() => {
        try {
          const s = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'))
          s.add(key)
          localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-400)))
        } catch { /* storage non disponibile */ }
      }, 2500)
      return true
    } catch { return false }
  }
  function popSticker(songKey) {
    const num = (hash32(songKey) % 20) + 1
    clearTimeout(stickerTimer)
    clearTimeout(stickerOutTimer)
    sticker.src = `/art/sticker/sticker-${String(num).padStart(2, '0')}.png`
    sticker.hidden = false
    sticker.classList.remove('is-out', 'is-pop')
    void sticker.offsetWidth
    sticker.classList.add('is-pop')
    stickerOutTimer = setTimeout(() => {
      sticker.classList.add('is-out')
      stickerTimer = setTimeout(() => {
        sticker.hidden = true
        sticker.classList.remove('is-out', 'is-pop')
      }, 950)
    }, 7000)
  }

  function animateSongSwitch(from) {
    const record = cover.parentElement
    clearTimeout(switchTimer)
    music.classList.remove('is-switch')
    record.querySelector('.al-record__outgoing')?.remove()
    void music.offsetWidth // riavvia l'animazione anche su cambi ravvicinati
    if (from?.artworkUrl) {
      const outgoing = document.createElement('img')
      outgoing.className = 'al-record__outgoing'
      outgoing.src = from.artworkUrl
      outgoing.alt = ''
      outgoing.width = 112
      outgoing.height = 112
      outgoing.decoding = 'async'
      outgoing.setAttribute('aria-hidden', 'true')
      outgoing.addEventListener('error', () => outgoing.remove())
      record.append(outgoing)
    }
    music.classList.add('is-switch')
    switchTimer = setTimeout(() => {
      music.classList.remove('is-switch')
      record.querySelector('.al-record__outgoing')?.remove()
    }, 1400)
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
    // 10: il timbro «dal vivo» cambia segno quando arrivano dati freschi; la presenza Discord resta a parte.
    if (String(hasSignal) !== liveKey) {
      liveKey = String(hasSignal)
      const mark = stamp.querySelector('.al-live__pixel')
      if (hasSignal) {
        if (!mark) stamp.insertAdjacentHTML('afterbegin', pixel('10-dal-vivo', 'al-live__pixel'))
      } else mark?.remove()
    }

    const online = data('pc')?.online
    direct.dataset.state = online == null ? 'unknown' : online ? 'on' : 'off'
    setText(values.get('pc'), online == null ? '' : online ? directOn : directOff)
    const where = data('location')?.value
    setState('location', where || 'unknown', where === 'ufficio' ? office : where === 'mondo' ? world : unknown)
    const nextLocationState = where || 'unknown'
    if (lastLocationState && nextLocationState !== lastLocationState) {
      locationLine.classList.remove('is-stamped')
      void locationLine.offsetWidth
      locationLine.classList.add('is-stamped')
    }
    lastLocationState = nextLocationState

    const current = data('app')
    // Tutte le app aperte arrivano dal contratto; la prima è quella in primo
    // piano. Gli snapshot vecchi hanno solo l'app attiva.
    const appList = []
    if (current) {
      const seen = new Set()
      const add = (entry) => {
        if (!entry || typeof entry !== 'object' || appList.length >= 10) return
        const key = String(entry.id || entry.icon || entry.name || '')
        if (!key || seen.has(key)) return
        seen.add(key)
        appList.push(entry)
      }
      add(current)
      if (Array.isArray(current.apps)) for (const entry of current.apps) add(entry)
    }
    const foreground = appList[0] || null
    const openList = appList.slice(1)
    const appAvailable = Boolean(foreground)
    currentForeground = foreground
    const appName = appAvailable ? String(foreground.name || foreground.id || '') : ''
    appLogo.setAttribute('aria-label', appAvailable ? appName : '')
    setText(values.get('app-name'), appName)
    const nextLogoKey = foreground ? appIconKey(foreground) : 'empty'
    if (nextLogoKey !== logoKey) {
      logoKey = nextLogoKey
      const realIcon = Boolean(foreground && (appBrand(foreground) || appCustomIcon(foreground)))
      appLogo.replaceChildren()
      appLogo.classList.toggle('is-generic', !foreground)
      appLogo.classList.toggle('is-pixel', Boolean(foreground) && !realIcon)
      if (foreground) fillAppIcon(appLogo, foreground, { pixelFallback: true })
      paintAppBanner(foreground)
    } else if (foreground && appCustomIcon(foreground) && !appBanner.style.getPropertyValue('--app')) {
      // l'app non è cambiata ma il nastro è ancora senza colore: riprova a leggerlo
      // (appColor ha il suo mezzo minuto di pazienza tra un tentativo e l'altro)
      paintAppBanner(foreground)
    }
    // Il tempo sotto il nome riparte quando cambia l'app in primo piano.
    const appId = foreground ? String(foreground.id || foreground.icon || foreground.name || '') : ''
    const since = Number.isSafeInteger(current?.since) ? current.since : 0
    if (foreground) {
      if (appId !== timerAppId) {
        timerAppId = appId
        timerSince = since
        timerLocalSince = since ? 0 : Date.now()
      } else if (since && since !== timerSince) {
        timerSince = since
        timerLocalSince = 0
      }
    } else {
      timerAppId = ''
      timerSince = 0
      timerLocalSince = 0
    }
    const nextCount = appAvailable ? appList.length : 0
    if (nextCount !== appCountValue) {
      setText(values.get('app-count'), String(nextCount))
      if (appCountValue != null && appCount) {
        appCount.classList.remove('is-changed')
        void appCount.offsetWidth
        appCount.classList.add('is-changed')
      }
      appCountValue = nextCount
    }
    refreshAppTime()
    renderOpenApps(openList)
    // 01 e 02/12: la finestra attiva sostituisce l'icona generica; il cambio e il ritorno durano poco.
    const nextAppKey = appAvailable ? `app:${appId}` : fresh('app') ? 'empty-app' : 'unknown'
    if (nextAppKey !== appKey) {
      const previous = appKey
      appKey = nextAppKey
      if (appAvailable && previous.startsWith('app:')) {
        const returning = seenApps.has(appId) && lastAppId !== appId
        const flash = ++flashSeq
        symbols.innerHTML = pixel(returning ? '12-ritorno-app' : '02-cambio-app', 'al-symbols__flash')
        setTimeout(() => { if (flashSeq === flash) symbols.replaceChildren() }, 1600)
        if (appBanner) {
          appBanner.classList.remove('is-changed')
          void appBanner.offsetWidth
          appBanner.classList.add('is-changed')
          setTimeout(() => appBanner.classList.remove('is-changed'), 900)
        }
      }
      if (appAvailable) seenApps.add(appId)
      lastAppId = appId || lastAppId
    }

    for (const [deviceId, name] of DEVICES) {
      const item = data('devices')?.items?.find((entry) => entry.id === deviceId)
      const connectedValue = item?.connected
      const state = connectedValue == null ? 'unknown' : connectedValue ? 'connected' : 'disconnected'
      const label = connectedValue == null ? unknown : connectedValue ? connected : disconnected
      const row = find(`[data-device="${deviceId}"]`)
      row.dataset.state = state
      const icon = row.querySelector('.al-device__icon')
      if (icon) {
        icon.dataset.state = state
        const mark = icon.querySelector('.al-device__state')
        const wanted = connectedValue == null ? '' : connectedValue ? '04-connesso' : '05-scollegato'
        if ((mark?.getAttribute('src') || '').endsWith(wanted ? `${wanted}.png` : '') === false) {
          if (wanted) {
            if (!mark) {
              const image = document.createElement('img')
              image.className = 'al-device__state'
              image.alt = ''
              image.setAttribute('aria-hidden', 'true')
              image.width = 14
              image.height = 14
              image.decoding = 'async'
              icon.append(image)
            }
            const image = icon.querySelector('.al-device__state')
            image.src = PIXEL(wanted)
          } else mark?.remove()
        }
      }
      setText(values.get(deviceId), label)
    }

    track = data('spotify')
    const hasTrack = Boolean(track?.title)
    // Cambio brano: se prima c'era un'altra canzone la ricordiamo per qualche
    // secondo e animiamo il passaggio dalla precedente alla successiva.
    const songKey = hasTrack ? `${track.title}|${(track.artists || []).join(',')}` : ''
    if (songKey !== lastSongKey) {
      if (lastSongKey && songKey && lastSong) {
        previousSong = { title: lastSong.title, artists: lastSong.artists, artworkUrl: lastSong.artworkUrl }
        previousSongAt = Date.now()
        animateSongSwitch(previousSong)
      }
      lastSongKey = songKey
      // Il cartone si ri-semina a ogni brano; senza musica si svuota.
      if (songKey) {
        seedGroove(songKey, track?.artworkUrl || '')
        if (isNewSong(songKey)) popSticker(songKey)
      } else {
        // Senza musica il foglio resta del colore verde della pagina.
        grooveKey = ''
        grooveArtwork = ''
        card.style.setProperty('--g1', 'var(--p, #0eef0e)')
        card.style.setProperty('--g2', 'var(--p, #0eef0e)')
        card.classList.add('is-tinta')
        card.classList.remove('is-scuro')
      }
    }
    lastSong = hasTrack ? track : null
    if (previousSong && Date.now() - previousSongAt > SONG_MEMORY_MS) previousSong = null
    const noActivity = !discord.length && !current && !hasTrack && (!hasSignal || (fresh('app') && fresh('spotify')))
    root.dataset.empty = String(noActivity)
    empty.hidden = !noActivity
    stamps.hidden = noActivity || !hasSignal
    direct.hidden = noActivity || !hasSignal || online == null
    onair.hidden = noActivity || online !== true
    main.hidden = noActivity || !hasSignal
    appSection.hidden = noActivity || !hasSignal
    music.hidden = noActivity || !hasTrack
    const musicState = !track ? 'unknown' : !hasTrack ? 'idle' : track.isPlaying ? 'playing' : 'paused'
    music.dataset.state = musicState
    // 07 e 08: lo stato dell'ascolto, in forma e colore, accanto alla scritta.
    const nextTrackKey = hasTrack ? `${musicState}:${track?.title || ''}` : musicState
    if (nextTrackKey !== trackKey) {
      trackKey = nextTrackKey
      playstate.replaceChildren()
      if (hasTrack) playstate.insertAdjacentHTML('afterbegin', pixel(track.isPlaying ? '07-in-ascolto' : '08-in-pausa', 'al-playstate__pixel'))
      const label = document.createElement('span')
      playstate.append(label)
    }
    setText(playstate.lastElementChild, !track ? unknown : !hasTrack ? idle : track.isPlaying ? playing : paused)
    setText(trackLink, track?.title || '')
    trackLink.hidden = !hasTrack
    if (hasTrack && track.spotifyUrl) trackLink.href = track.spotifyUrl
    else trackLink.removeAttribute('href')
    setText(artists, track?.artists?.join(', ') || '')
    // 06: il nome dell'uscita audio, preceduto dalla cassa. Senza uscita non compare nulla.
    const deviceLine = track?.deviceName ? `${deviceLabel}: ${track.deviceName}` : ''
    setText(outputText, deviceLine)
    if (deviceLine !== output.dataset.line) {
      output.dataset.line = deviceLine
      outputIcon.innerHTML = deviceLine ? pixel('06-uscita-audio', 'al-output__pixel') : ''
    }
    output.hidden = !deviceLine
    // Una copertina che non carica non resta rotta: si nasconde, compare la pila
    // di dischi e si riprova dopo mezzo minuto invece di ritentare a ogni giro.
    const artwork = track?.artworkUrl || ''
    const broken = Boolean(artwork && artwork === brokenArtwork && Date.now() - brokenAt < 30_000)
    const shown = artwork && !broken ? artwork : ''
    if (shown !== (cover.getAttribute('src') || '')) {
      if (shown) cover.src = shown
      else cover.removeAttribute('src')
    }
    cover.hidden = !shown
    // La copertina è arrivata in ritardo rispetto al brano: il cartone prende
    // i suoi colori appena è disponibile.
    if (shown && shown !== grooveArtwork) {
      grooveArtwork = shown
      applyPalette(grooveKey, shown, grooveSeed)
    }
    // 09: senza copertina vera, la pila di dischi prende il suo posto.
    const showStack = hasTrack && !shown
    stack.hidden = !showStack
    if (showStack && !stack.hasChildNodes()) stack.innerHTML = pixel('09-coda-ascolto', 'al-record__stack-pixel')
    cover.parentElement.hidden = !shown
    setText(album, track?.album || '')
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
        icon.innerHTML = icons[deviceId] || deviceIcons[deviceId] || ''
        chip.append(icon, document.createTextNode(deviceLabels[deviceId] || deviceId))
        presenceDevices.append(chip)
      }
    }
    foot.hidden = !activeDevices.length
    setText(values.get('active-on'), custom.activeOn || 'Active on')
  }

  cover.addEventListener('error', () => {
    // Viene ricordato l'URL rotto: il render lo nasconde e lo riprova tra 30 s.
    brokenArtwork = cover.getAttribute('src') || ''
    brokenAt = Date.now()
  })
  const visibility = () => { syncTick(); refreshAppTime() }
  document.addEventListener('visibilitychange', visibility)
  render(null)
  const appClock = setInterval(refreshAppTime, 1000)
  const unsubscribe = ascoltaAttivita(render)
  const unsubscribePresence = onPresence?.(() => render(lastSnapshot))
  return () => {
    stopTick()
    clearInterval(appClock)
    document.removeEventListener('visibilitychange', visibility)
    unsubscribe()
    unsubscribePresence?.()
  }
}

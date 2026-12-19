// Widget pubblici del profilo Discord, in sola lettura. I dettagli dei giochi sono
// ridotti a nome e hash prima di entrare in cache; fallback e cache scaduta non
// bloccano mai la schermata. Il foglio di stile vive qui accanto.

const CACHE_MS = 24 * 60 * 60 * 1000
const HASH = /^[a-z0-9]+$/i
const MEMORIA = new Map()
const LIMITI = {
  want_to_play_games: 8,
  played_games: 8,
  favorite_games: 1,
  current_games: 2,
}
const DETTAGLIATI = new Set(['favorite_games', 'current_games'])
const ridotto = matchMedia('(prefers-reduced-motion: reduce)')
let istanze = 0

if (typeof document !== 'undefined') {
  const stile = document.createElement('link')
  stile.rel = 'stylesheet'
  stile.href = new URL('./discord-widgets.css', import.meta.url).href
  stile.dataset.discordWidgets = ''
  document.head.append(stile)
}

const TESTI = {
  it: {
    title: 'I tuoi widget', want_to_play_games: 'Giochi che voglio giocare', played_games: 'Giochi che mi piacciono',
    favorite_games: 'Gioco preferito', current_games: 'Giochi in rotazione', more: 'Mostra altri', less: 'Mostra meno',
    unknown: 'Gioco sconosciuto', cover: (n) => `Copertina di ${n}`,
  },
  en: {
    title: 'Your widgets', want_to_play_games: 'Want to play', played_games: 'Games I like',
    favorite_games: 'Favorite game', current_games: 'Games in rotation', more: 'Show more', less: 'Show less',
    unknown: 'Unknown game', cover: (n) => `Cover of ${n}`,
  },
  es: {
    title: 'Tus widgets', want_to_play_games: 'Juegos que quieres probar', played_games: 'Juegos que me gustan',
    favorite_games: 'Juego favorito', current_games: 'Juegos en rotación', more: 'Mostrar más', less: 'Mostrar menos',
    unknown: 'Juego desconocido', cover: (n) => `Portada de ${n}`,
  },
  fr: {
    title: 'Tes widgets', want_to_play_games: 'Jeux à essayer', played_games: 'Jeux que j’aime',
    favorite_games: 'Jeu favori', current_games: 'Jeux en rotation', more: 'Afficher plus', less: 'Afficher moins',
    unknown: 'Jeu inconnu', cover: (n) => `Jaquette de ${n}`,
  },
  de: {
    title: 'Deine Widgets', want_to_play_games: 'Spiele zum Ausprobieren', played_games: 'Spiele, die mir gefallen',
    favorite_games: 'Lieblingsspiel', current_games: 'Spiele in Rotation', more: 'Mehr anzeigen', less: 'Weniger anzeigen',
    unknown: 'Unbekanntes Spiel', cover: (n) => `Cover von ${n}`,
  },
  pt: {
    title: 'Os seus widgets', want_to_play_games: 'Jogos para experimentar', played_games: 'Jogos de que gosto',
    favorite_games: 'Jogo favorito', current_games: 'Jogos em rotação', more: 'Mostrar mais', less: 'Mostrar menos',
    unknown: 'Jogo desconhecido', cover: (n) => `Capa de ${n}`,
  },
  ru: {
    title: 'Ваши виджеты', want_to_play_games: 'Хочу попробовать', played_games: 'Любимые игры',
    favorite_games: 'Любимая игра', current_games: 'Игры в ротации', more: 'Показать ещё', less: 'Скрыть',
    unknown: 'Неизвестная игра', cover: (n) => `Обложка игры ${n}`,
  },
  ja: {
    title: 'あなたのウィジェット', want_to_play_games: 'プレイしたいゲーム', played_games: '好きなゲーム',
    favorite_games: 'お気に入りのゲーム', current_games: 'ローテーション中のゲーム', more: 'もっと見る', less: '表示を減らす',
    unknown: '不明なゲーム', cover: (n) => `${n}のカバー`,
  },
  zh: {
    title: '你的小组件', want_to_play_games: '想玩的游戏', played_games: '喜欢的游戏',
    favorite_games: '最喜欢的游戏', current_games: '正在轮换的游戏', more: '显示更多', less: '收起',
    unknown: '未知游戏', cover: (n) => `${n}的封面`,
  },
}

const HINTS = {
  it: { 20: 'Aggiungi fino a 20 giochi', 1: 'Scegli 1 gioco', 5: 'Aggiungi fino a 5 giochi' },
  en: { 20: 'Add up to 20 games', 1: 'Choose 1 game', 5: 'Add up to 5 games' },
  es: { 20: 'Añade hasta 20 juegos', 1: 'Elige 1 juego', 5: 'Añade hasta 5 juegos' },
  fr: { 20: 'Ajoute jusqu’à 20 jeux', 1: 'Choisis 1 jeu', 5: 'Ajoute jusqu’à 5 jeux' },
  de: { 20: 'Füge bis zu 20 Spiele hinzu', 1: 'Wähle 1 Spiel', 5: 'Füge bis zu 5 Spiele hinzu' },
  pt: { 20: 'Adiciona até 20 jogos', 1: 'Escolhe 1 jogo', 5: 'Adiciona até 5 jogos' },
  ru: { 20: 'Добавь до 20 игр', 1: 'Выбери 1 игру', 5: 'Добавь до 5 игр' },
  ja: { 20: '最大20個のゲームを追加', 1: '1つのゲームを選択', 5: '最大5個のゲームを追加' },
  zh: { 20: '最多添加20个游戏', 1: '选择1个游戏', 5: '最多添加5个游戏' },
}
const hintTesto = (type, lang) => {
  const h = HINTS[lang] || HINTS.en
  return type === 'favorite_games' ? h[1] : type === 'current_games' ? h[5] : h[20]
}

// Le etichette note hanno l'italiano; le altre lingue usano l'inglese. Un tag
// futuro non viene inventato: resta il valore reale arrivato da Discord.
const TAGS = {
  en: {
    noob: 'Noob', learning_the_ropes: 'Learning the Ropes', casual: 'Casual', getting_good: 'Getting Good',
    intermediate: 'Intermediate', expert: 'Expert', better_than_you: 'Better Than You', obsessed: 'Obsessed',
    love_it: 'Love It', kind_of_love_it: 'Kind of Love It', kind_of_hate_it: 'Kind of Hate It',
    rage_quitting: 'Rage Quitting', like_it: 'Like It', frustrated: 'Frustrated', too_easy: 'Too Easy',
    looking_for_group: 'Looking For Group', open_to_play: 'Open To Play', looking_for_tips: 'Looking For Tips',
    open_to_teach: 'Open To Teach', looking_to_discuss: 'Looking To Discuss',
  },
  it: {
    noob: 'Noob', learning_the_ropes: 'Sto imparando', casual: 'Casuale', getting_good: 'Mi sto mejorando',
    intermediate: 'Intermedio', expert: 'Esperto', better_than_you: 'Meglio di te', obsessed: 'Ossessionato',
    love_it: 'Lo adoro', kind_of_love_it: 'Mi piace abbastanza', kind_of_hate_it: 'Non mi piace granché',
    rage_quitting: 'Rage quit', like_it: 'Mi piace', frustrated: 'Frustrato', too_easy: 'Troppo facile',
    looking_for_group: 'Cerco un gruppo', open_to_play: 'Disponible a giocare', looking_for_tips: 'Cerco consigli',
    open_to_teach: 'Disponible a insegnare', looking_to_discuss: 'Voglio parlarne',
  },
}

function idNumerico(valore) {
  if (typeof valore === 'number' && !Number.isSafeInteger(valore)) return ''
  const id = String(valore ?? '').trim()
  return /^\d+$/.test(id) ? id : ''
}

function urlPulita(v) {
  if (typeof v !== 'string' || !v) return ''
  try {
    const url = new URL(v)
    return url.protocol === 'https:' && /^(?:media\.discordapp\.net|cdn\.discordapp\.com)$/.test(url.hostname) ? url.href : ''
  } catch {
    return ''
  }
}

function originalePulito(v) {
  if (typeof v !== 'string' || !v) return ''
  try {
    const url = new URL(v)
    return url.protocol === 'https:' && url.hostname === 'images.igdb.com' && url.pathname.startsWith('/igdb/image/upload/t_original/') ? url.href : ''
  } catch {
    return ''
  }
}

// Discord chiama la copertina `cover_image`: fuori da qui esiste solo `cover`.
function dettagliPuliti(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null
  if (typeof d.name !== 'string' || !d.name.trim()) return null
  const hash = (v) => (typeof v === 'string' && HASH.test(v) ? v : '')
  return {
    name: d.name.trim(),
    icon: hash(d.icon),
    cover: hash(d.cover_image) || hash(d.cover),
    splash: hash(d.splash),
    url: urlPulita(d.url),
    original: originalePulito(d.original),
  }
}

function fresco(entry) {
  const at = Number(entry?.at)
  const eta = Date.now() - at
  if (!Number.isFinite(at) || at <= 0 || eta < 0 || eta >= CACHE_MS) return null
  return dettagliPuliti(entry.v)
}

function leggiCache(id, store) {
  const memoria = fresco(MEMORIA.get(id))
  if (memoria) return memoria
  try {
    const raw = store?.get?.(`pzkko-game-v4-${id}`)
    if (!raw) return null
    const entry = typeof raw === 'string' ? JSON.parse(raw) : raw
    const v = fresco(entry)
    if (!v) return null
    MEMORIA.set(id, { at: Number(entry.at), v })
    return v
  } catch {
    return null
  }
}

function normalizza(raw) {
  if (!Array.isArray(raw)) return []
  const risultato = []
  raw.forEach((w, i) => {
    const type = w?.data?.type
    if (!Object.prototype.hasOwnProperty.call(LIMITI, type)) return
    const visti = new Set()
    const games = []
    for (const g of Array.isArray(w.data.games) ? w.data.games : []) {
      const id = idNumerico(g?.game_id)
      if (!id || visti.has(id)) continue
      visti.add(id)
      const comment = typeof g.comment === 'string' ? g.comment.trim() : ''
      const tags = Array.isArray(g.tags)
        ? [...new Set(g.tags.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean))]
        : []
      games.push({ id, comment, tags })
      if (type === 'favorite_games') break
    }
    if (games.length) risultato.push({
      key: `${type}:${String(w.id ?? '')}:${i}`,
      type,
      games,
      detailed: DETTAGLIATI.has(type),
      limit: LIMITI[type],
    })
  })
  return risultato
}

const tagTesto = (tag, lang) => TAGS[lang]?.[tag] || TAGS.en[tag] || tag

export function monta(host, {
  widgets = () => [],
  lang = () => 'en',
  api = '',
  fallback = {},
  store = {},
  esc,
}) {
  const prefisso = `dw-${++istanze}`
  const listener = new AbortController()
  const classeAggiunta = !host.classList.contains('dw')
  let generazione = 0
  let distrutto = false
  let richiesta = null
  let cardsCorrenti = []
  let dettagliCorrenti = new Map()
  let testiCorrenti = TESTI.en
  let langCorrente = 'en'
  const espansi = new Set(), sequenzeToggle = new Map()

  host.classList.add('dw')

  const vivo = (g) => !distrutto && g === generazione && host.isConnected
  const lingua = () => {
    try {
      const code = String(lang() || 'en').toLowerCase().split('-')[0]
      return TESTI[code] ? code : 'en'
    } catch {
      return 'en'
    }
  }

  function gameHtml(g, detailed, extra, nascosto, t) {
    const d = dettagliCorrenti.get(g.id)
    const name = d?.name || t.unknown
    const splash = d?.cover && d.cover === d.icon ? d.splash : ''
    const vertical = Boolean(d?.url?.includes('/external/') || d?.original || splash), hash = splash || d?.cover || d?.icon
    const src = d?.url || d?.original || (hash ? `https://cdn.discordapp.com/app-icons/${g.id}/${hash}.png?size=1024` : '')
    const srcset = d?.url && d?.original ? ` srcset="${esc(d.url)} 1x, ${esc(d.original)} 2x"` : ''
    const classe = `dw-game__media${vertical ? '' : ' dw-game__media--icon'}`
    const media = src
      ? `<span class="${classe}"><img class="dw-game__image" src="${esc(src)}"${srcset} alt="${esc(t.cover(name))}" width="${vertical ? 264 : 300}" height="${vertical ? 352 : 300}" loading="lazy" decoding="async" draggable="false"></span>`
      : `<span class="${classe} dw-game__media--empty" aria-hidden="true"></span>`
    // Oltre il limite resta marcato anche da aperto: Show less lo ritrova subito.
    const attributi = `${extra ? ' data-dw-extra' : ''}${nascosto ? ' hidden' : ''}`
    if (!detailed) {
      return `<li class="dw-game dw-game--cover" data-dw-game="${esc(g.id)}" tabindex="0" aria-label="${esc(name)}"${attributi}>${media}<span class="dw-game__name">${esc(name)}</span></li>`
    }
    const comment = g.comment ? `<p class="dw-game__comment">${esc(g.comment)}</p>` : ''
    const tags = g.tags.length
      ? `<ul class="dw-tags" role="list">${g.tags.map((tag) => `<li class="dw-tag">${esc(tagTesto(tag, langCorrente))}</li>`).join('')}</ul>`
      : ''
    return `<li class="dw-game dw-game--detail" data-dw-game="${esc(g.id)}"${attributi}>${media}<div class="dw-game__body"><span class="dw-game__name">${esc(name)}</span>${comment}${tags}</div></li>`
  }

  function cardHtml(w, i, t) {
    const listId = `${prefisso}-lista-${i}`
    const headId = `${prefisso}-testa-${i}`, subId = `${prefisso}-sotto-${i}`
    const aperto = espansi.has(w.key)
    const items = w.games.map((g, k) => gameHtml(g, w.detailed, k >= w.limit, k >= w.limit && !aperto, t)).join('')
    const label = aperto ? t.less : t.more
    const toggle = w.games.length > w.limit
      ? `<button type="button" class="dw-more" data-dw-toggle aria-expanded="${aperto}" aria-controls="${listId}" aria-label="${esc(`${label}: ${t[w.type]}`)}">${esc(label)}</button>`
      : ''
    return `<article class="dw-card" data-dw-card="${i}" aria-labelledby="${headId}" aria-describedby="${subId}"><h3 class="dw-card__title" id="${headId}">${esc(t[w.type])}</h3><p class="dw-card__subtitle" id="${subId}">${esc(hintTesto(w.type, langCorrente))}</p><ul class="${w.detailed ? 'dw-list' : 'dw-grid'}" id="${listId}" role="list">${items}</ul>${toggle}</article>`
  }

  function disegna(cards, g, code) {
    if (!vivo(g)) return
    sequenzeToggle.clear()
    cardsCorrenti = cards
    langCorrente = code
    testiCorrenti = TESTI[code] || TESTI.en
    if (!cards.length) {
      espansi.clear()
      host.hidden = true
      host.replaceChildren()
      return
    }
    const t = testiCorrenti
    host.hidden = false
    host.innerHTML = `<section class="dw__section" lang="${esc(code)}" aria-labelledby="${prefisso}-titolo"><h2 class="dw__title" id="${prefisso}-titolo">${esc(t.title)}</h2><div class="dw-cards">${cards.map((w, i) => cardHtml(w, i, t)).join('')}</div></section>`
  }

  async function recupero(id, g, signal) {
    if (!api) return null
    try {
      const r = await fetch(`${api}${encodeURIComponent(id)}`, { headers: { accept: 'application/json' }, signal })
      if (!vivo(g) || !r.ok) return null
      const j = await r.json()
      if (!vivo(g)) return null
      return dettagliPuliti(j)
    } catch {
      return null
    }
  }

  async function aggiorna() {
    if (distrutto || !host.isConnected) return
    const g = ++generazione
    richiesta?.abort()
    richiesta = null
    try {
      const code = lingua()
      let raw = []
      try { raw = widgets() } catch {}
      const cards = normalizza(raw)
      const dettagli = new Map()
      const daCaricare = []
      const ids = [...new Set(cards.flatMap((w) => w.games.map((g) => g.id)))]
      for (const id of ids) {
        const cached = leggiCache(id, store)
        if (cached) dettagli.set(id, cached)
        else {
          const riserva = dettagliPuliti(fallback?.[id])
          if (riserva) dettagli.set(id, riserva)
          daCaricare.push(id)
        }
      }
      dettagliCorrenti = dettagli
      disegna(cards, g, code) // fallback e nomi localizzati sono immediati, prima della rete
      if (!daCaricare.length) return

      const ac = new AbortController()
      richiesta = ac
      let cursore = 0
      let cambiato = false
      const worker = async () => {
        while (vivo(g)) {
          const i = cursore++
          if (i >= daCaricare.length) return
          const id = daCaricare[i]
          const v = await recupero(id, g, ac.signal)
          if (!vivo(g)) return
          if (!v) continue
          const entry = { at: Date.now(), v }
          MEMORIA.set(id, entry)
          dettagli.set(id, v)
          cambiato = true
          try { store?.set?.(`pzkko-game-v4-${id}`, JSON.stringify(entry)) } catch {}
        }
      }
      await Promise.all(Array.from({ length: Math.min(4, daCaricare.length) }, worker))
      if (vivo(g) && cambiato) disegna(cards, g, code)
    } catch {
      if (vivo(g)) {
        host.hidden = true
        host.replaceChildren()
      }
    } finally {
      if (g === generazione) richiesta = null
    }
  }

  host.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-dw-toggle]')
    if (!btn || !host.contains(btn)) return
    const card = btn.closest('[data-dw-card]')
    const w = cardsCorrenti[Number(card?.dataset.dwCard)]
    if (!w) return
    const seq = (sequenzeToggle.get(w.key) || 0) + 1
    sequenzeToggle.set(w.key, seq)
    const aperto = !espansi.has(w.key)
    if (aperto) espansi.add(w.key)
    else espansi.delete(w.key)
    card.getAnimations?.({ subtree: true })?.forEach((a) => a.cancel())
    const items = [...card.querySelectorAll('[data-dw-extra]')]
    const label = aperto ? testiCorrenti.less : testiCorrenti.more
    btn.setAttribute('aria-expanded', String(aperto))
    btn.setAttribute('aria-label', `${label}: ${testiCorrenti[w.type]}`)
    btn.textContent = label
    if (ridotto.matches) { for (const item of items) item.hidden = !aperto; return }
    if (aperto) {
      for (const item of items) item.hidden = false
      items.forEach((item, i) => item.animate([
        { opacity: 0, transform: 'translateY(8px) scale(.96)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 240, delay: i * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
      return
    }
    const animazioni = items.map((item, i) => item.animate([
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(-5px) scale(.97)' },
    ], { duration: 170, delay: i * 25, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' }))
    Promise.allSettled(animazioni.map((a) => a.finished)).then(() => {
      if (sequenzeToggle.get(w.key) !== seq || espansi.has(w.key)) return
      for (const item of items) item.hidden = true
      animazioni.forEach((a) => a.cancel())
    })
  }, { signal: listener.signal })

  function distruggi() {
    if (distrutto) return
    distrutto = true
    generazione++
    richiesta?.abort()
    listener.abort()
    espansi.clear()
    sequenzeToggle.clear()
    cardsCorrenti = []
    dettagliCorrenti = new Map()
    host.hidden = true
    host.replaceChildren()
    if (classeAggiunta) host.classList.remove('dw')
  }

  aggiorna() // il controller torna subito; la rete continua dentro aggiorna()
  return { aggiorna, distruggi }
}

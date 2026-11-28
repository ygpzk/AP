// La scheda #community (rifatta il 28.11): OLLARE con la faccia del server. La galassia viola e il bicchiere doppio
// sono la sua immagine d'invito vera (public/media/ollare/), l'icona è quella animata di Discord, lo stemma è quello
// del tag LEAN, i titoli sono scritti come i suoi canali (➥ʀᴜʟᴇꜱ). I numeri restano quelli pubblici: il bicchiere si
// riempie con la presenza (online ÷ membri) e i grillz hanno un dente per ognuno dei 14 boost del Tier 3.
//
// Si carica solo quando la scheda si apre (import dinamico da app.js) e rilegge /api/community, che a sua volta legge
// solo l'invito pubblico di Discord. Niente nomi, niente messaggi, niente canali vocali.
//
// Lo stile è community.css, qui accanto: lo carica questo modulo, src/site.css non lo contiene. Si muove solo con
// transform e opacity; fuori vista (.is-fuori) le animazioni si fermano.

const NUM = new Intl.NumberFormat('it-IT', { useGrouping: true })
const PCT = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const ORA = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  timeZone: 'Europe/Rome',
})
const GIORNO = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Rome' })

const TIER3 = 14 // i boost che servono per il Tier 3: i denti dei grillz
const OGNI = 5 * 60_000 // la scheda aperta si rilegge da sola (l'API tiene i numeri cinque minuti)

const ridotto = matchMedia('(prefers-reduced-motion: reduce)')
const puntatore = matchMedia('(hover: hover) and (pointer: fine)')

const stile = document.createElement('link')
stile.rel = 'stylesheet'
stile.href = new URL('./community.css', import.meta.url).pathname
const vestita = new Promise((ok) => { stile.addEventListener('load', ok); stile.addEventListener('error', ok) })
document.head.append(stile)

const REFRESH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0 .6 4"/><path d="M20 4v7h-7"/></svg>'
const EXT = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>'
const FRECCIA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
// il luccichio dei diamanti: una stella a quattro punte
const LUCE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.9 7.2 4.8 11.1 12 12-7.2.9-11.1 4.8-12 12-.9-7.2-4.8-11.1-12-12 7.2-.9 11.1-4.8 12-12Z"/></svg>'

// i titoli come i canali di OLLARE: freccia e maiuscoletto Unicode. Chi ascolta la pagina sente il testo vero.
const MINI = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', y: 'ʏ', z: 'ᴢ' }
const mini = (s) => [...String(s).toLowerCase()].map((c) => MINI[c] || c).join('')
const canale = (testo, tag = 'h3') => `<${tag} class="ol-canale"><span aria-hidden="true">➥${esc(mini(testo))}</span><span class="sr">${esc(testo)}</span></${tag}>`

const TESTI = {
  it: {
    kicker: 'Community · solo dati pubblici',
    onlineWord: 'online',
    membersWord: 'membri',
    join: 'Entra in OLLARE',
    refresh: 'Aggiorna',
    updating: 'Aggiorno…',
    updated: 'letto il',
    numbers: 'Numeri',
    members: 'Membri',
    online: 'Online ora',
    presence: 'Presenza',
    boost: 'Boost',
    membersNote: 'iscritti al server',
    onlineNote: 'presenze dichiarate',
    presenceNote: 'online ÷ membri',
    boostNote: (tier) => `Tier ${tier}`,
    cupTitle: 'Il bicchiere',
    cupLead: 'pieno al',
    cupAria: (p, on, tot) => `Presenza: ${p}%, ${on} online su ${tot} iscritti`,
    presenceLong: (on, tot) => `${on} persone online su ${tot} iscritte. Il bicchiere si riempie con chi c’è adesso: all’orlo vorrebbe dire tutti dentro.`,
    grillzTitle: 'I grillz',
    grillzSide: `Tier 3 = ${TIER3}`,
    grillzAria: (n) => `${n} boost su ${TIER3} necessari per il Tier 3`,
    boostLong: (n) => (n >= TIER3
      ? `${n} boost: un dente per ognuno dei ${TIER3} che servono al Tier 3, il resto è margine.`
      : `${n} boost: al Tier 3 ne servono ${TIER3}, un dente per boost.`),
    extra: 'di margine',
    missing: 'al Tier 3',
    serverTitle: 'Il server',
    tier: 'Tier',
    verification: 'Verifica',
    born: 'Nato il',
    tag: 'Tag',
    kind: 'Tipo',
    community: 'Community',
    days: (n) => (n === 1 ? 'da 1 giorno' : `da ${n} giorni`),
    castTitle: 'Sul palco',
    castText: 'Il podcast si fa in diretta sul palco @OLLARE PODCAST. Puntate, redattori e conto alla rovescia sono in bacheca.',
    castCta: 'Vai al podcast',
    methodSection: 'Metodo',
    methodOpen: 'Da dove arrivano i numeri',
    method: [
      { title: 'Fonte pubblica', text: 'Leggo l’endpoint pubblico degli inviti di Discord, con cache di cinque minuti. I numeri sono quelli che Discord dà a chiunque apra l’invito, e sono approssimativi: non misurano il traffico interno né le ore vocali.' },
      { title: 'Niente persone', text: 'Non leggo nomi, messaggi, canali vocali o attività individuali. Non c’è un bot dentro OLLARE e non c’è uno storico di chi entra o esce.' },
      { title: 'Vocali e clip: solo con un bot', text: 'Per ore vocali aggregate, zona clip ed eventi del podcast serve un bot autorizzato dagli admin del server. Qui non lo simulo e non lo faccio di nascosto.' },
    ],
    privacy: { label: 'Privacy', text: 'Questa scheda non usa cookie e non conserva dati personali: la funzione serverless tiene in memoria solo i conteggi aggregati per cinque minuti e un’impronta dell’IP per il limite di richieste.' },
    brand: { label: 'Marchi', text: 'OLLARE, il suo logo e le sue immagini appartengono ai suoi proprietari. Questa scheda non è affiliata a Discord Inc.' },
    avviso: 'Non riesco a rileggere adesso: restano i numeri dell’ultima lettura.',
    partial: 'Il server non ha risposto: restano i numeri dell’ultima lettura buona. Riprova fra poco.',
    verificaNomi: ['Nessuna', 'Bassa', 'Media', 'Alta', 'Molto alta'],
  },
  en: {
    kicker: 'Community · public data only',
    onlineWord: 'online',
    membersWord: 'members',
    join: 'Join OLLARE',
    refresh: 'Refresh',
    updating: 'Refreshing…',
    updated: 'read on',
    numbers: 'Numbers',
    members: 'Members',
    online: 'Online now',
    presence: 'Presence',
    boost: 'Boosts',
    membersNote: 'server members',
    onlineNote: 'reported presence',
    presenceNote: 'online ÷ members',
    boostNote: (tier) => `Tier ${tier}`,
    cupTitle: 'The cup',
    cupLead: 'filled to',
    cupAria: (p, on, tot) => `Presence: ${p}%, ${on} online out of ${tot} members`,
    presenceLong: (on, tot) => `${on} people online out of ${tot} members. The cup fills with who is here right now: to the brim would mean everybody in.`,
    grillzTitle: 'The grillz',
    grillzSide: `Tier 3 = ${TIER3}`,
    grillzAria: (n) => `${n} boosts out of the ${TIER3} needed for Tier 3`,
    boostLong: (n) => (n >= TIER3
      ? `${n} boosts: one tooth for each of the ${TIER3} Tier 3 takes, the rest is headroom.`
      : `${n} boosts: Tier 3 takes ${TIER3}, one tooth per boost.`),
    extra: 'headroom',
    missing: 'to Tier 3',
    serverTitle: 'The server',
    tier: 'Tier',
    verification: 'Verification',
    born: 'Born on',
    tag: 'Tag',
    kind: 'Type',
    community: 'Community',
    days: (n) => (n === 1 ? '1 day ago' : `${n} days ago`),
    castTitle: 'On stage',
    castText: 'The podcast goes out live on the @OLLARE PODCAST stage. Episodes, hosts and the countdown are on the board.',
    castCta: 'Go to the podcast',
    methodSection: 'Method',
    methodOpen: 'Where the numbers come from',
    method: [
      { title: 'Public source', text: 'I read Discord’s public invite endpoint, cached for five minutes. These are the numbers Discord gives anyone opening the invite, and they are approximate: they don’t measure internal traffic or voice hours.' },
      { title: 'No people', text: 'I don’t read names, messages, voice channels or individual activity. There is no bot inside OLLARE and no history of who joins or leaves.' },
      { title: 'Voice and clips: only with a bot', text: 'Aggregate voice hours, a clips zone and podcast events need a bot authorised by the server admins. I don’t simulate it and I don’t do it secretly.' },
    ],
    privacy: { label: 'Privacy', text: 'This tab uses no cookies and stores no personal data: the serverless function only keeps aggregate counts in memory for five minutes and a hash of the IP for rate limiting.' },
    brand: { label: 'Trademarks', text: 'OLLARE, its logo and its images belong to their owners. This tab is not affiliated with Discord Inc.' },
    avviso: 'I can’t refresh right now: the numbers from the last read stay.',
    partial: 'The server didn’t respond: the numbers from the last good read stay. Try again shortly.',
    verificaNomi: ['None', 'Low', 'Medium', 'High', 'Very high'],
  },
}

// Il server. Nome, descrizione e numeri sono la fotografia del 28.11.2026: se l'API non risponde la scheda resta
// leggibile e dice che sono quelli dell'ultima lettura. La descrizione è quella pubblica dell'invito e resta scritta
// qui: sul sito non entra testo libero deciso da altri.
const BASE = {
  codice: 'ollare', nome: 'OLLARE', nomeDiscord: '@OLLARE #0.2k', tag: 'LEAN', invito: 'https://discord.gg/ollare',
  descrizione: 'TG @OLLARE1312  ||  IG @OLLAREITALIA',
  icona: '/media/ollare/icona.webp', stemma: '/media/ollare/stemma.png',
  membri: 274, online: 70, boost: 21, tier: 3, verifica: 2, creato: '2026-11-15T09:06:06.259Z',
}
const RISERVA = { aggiornato: '2026-11-28T01:19:00.000Z', parziale: false, server: [BASE] }

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const num = (v) => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
const pct = (a, b) => (b > 0 ? (a / b) * 100 : 0)
const cdn = (u) => typeof u === 'string' && /^https:\/\/cdn\.discordapp\.com\/icons\/\d+\/[a-z0-9_]+\.(png|webp)\?[a-z0-9=&]+$/i.test(u)

function dataOra(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const p = Object.fromEntries(ORA.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.day}.${p.month}.${p.year} · ${p.hour}:${p.minute}`
}
function giorno(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const p = Object.fromEntries(GIORNO.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.day}.${p.month}.${p.year}`
}
const giorniDa = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000))

// i numeri salgono contando; un nuovo arrivo riparte da dove si era
const conti = new WeakMap()
function conta(el, a, scrivi) {
  const c = conti.get(el) || { v: 0, raf: 0 }
  cancelAnimationFrame(c.raf)
  conti.set(el, c)
  const da = c.v
  if (ridotto.matches || da === a || !el.isConnected) { c.v = a; el.textContent = scrivi(a); return }
  const t0 = performance.now(), dur = 1100
  const passo = (now) => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 4
    c.v = da + (a - da) * e
    el.textContent = scrivi(k < 1 ? c.v : a)
    if (k < 1) c.raf = requestAnimationFrame(passo); else c.v = a
  }
  c.raf = requestAnimationFrame(passo)
}
const interi = (v) => NUM.format(Math.round(v))
const percento = (v) => `${PCT.format(v)}%`

// ── i grillz: otto denti sopra e sei sotto, quattordici come i boost del Tier 3. Si accendono dal centro verso i lati,
// i canini sono le zanne. ──
const SOPRA = ['pre', 'zanna', 'lat', 'inc', 'inc', 'lat', 'zanna', 'pre']
const SOTTO = ['zanna', 'lat', 'inc', 'inc', 'lat', 'zanna']
const ORDINE_SOPRA = [6, 4, 2, 0, 1, 3, 5, 7] // il posto in fila di ogni dente: prima i due incisivi, poi verso fuori
const ORDINE_SOTTO = [12, 10, 8, 9, 11, 13]
const dente = (forma, posto) => `<i class="ol-dente ol-dente--${forma}" data-ol-dente="${posto}" style="--ol-n:${posto}"></i>`

// ── il bicchiere doppio di OLLARE visto di lato, trasparente per far vedere il livello ──
const BICCHIERE = `<svg class="ol-cup" viewBox="0 0 200 250" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="ol-dentro"><path d="M35 44h130l-21.5 176q-.6 5-5.6 5H62.1q-5 0-5.6-5Z"/></clipPath>
    <linearGradient id="ol-lean" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79bff"/><stop offset=".3" stop-color="#8a43ff"/><stop offset="1" stop-color="#4a12a8"/></linearGradient>
    <linearGradient id="ol-vetro" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".22" stop-color="#fff" stop-opacity=".1"/><stop offset=".7" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
    <linearGradient id="ol-orlo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cdbdea"/></linearGradient>
    <linearGradient id="ol-cubo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#e2ccff" stop-opacity=".7"/><stop offset="1" stop-color="#a877ff" stop-opacity=".75"/></linearGradient>
  </defs>
  <ellipse class="ol-cup__ombra" cx="100" cy="238" rx="62" ry="8"/>
  <path class="ol-cup__corpo" d="M27 40h146l-23 183q-1 9-10 9H60q-9 0-10-9Z"/>
  <g clip-path="url(#ol-dentro)">
    <g class="ol-cup__liv">
      <g class="ol-cup__onda"><path d="M-200 44q25-9 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V240H-200Z" fill="url(#ol-lean)"/></g>
      <g class="ol-cup__onda ol-cup__onda--2"><path d="M-200 48q25 8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V240H-200Z" fill="#bd95ff" opacity=".28"/></g>
      <circle class="ol-bolla" cx="76" cy="64" r="3"/><circle class="ol-bolla ol-bolla--2" cx="108" cy="70" r="2.2"/><circle class="ol-bolla ol-bolla--3" cx="126" cy="62" r="2.6"/><circle class="ol-bolla ol-bolla--4" cx="92" cy="68" r="1.8"/>
      <g class="ol-ghiaccio"><rect x="52" y="28" width="30" height="30" rx="6" fill="url(#ol-cubo)" transform="rotate(-14 67 43)"/><path d="M58 36l10-3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/></g>
      <g class="ol-ghiaccio ol-ghiaccio--2"><rect x="92" y="24" width="27" height="27" rx="6" fill="url(#ol-cubo)" transform="rotate(11 105 37)"/><path d="M99 31l9 1" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/></g>
      <g class="ol-ghiaccio ol-ghiaccio--3"><rect x="124" y="32" width="24" height="24" rx="5" fill="url(#ol-cubo)" transform="rotate(-24 136 44)"/></g>
    </g>
  </g>
  <path class="ol-cup__vetro" d="M27 40h146l-23 183q-1 9-10 9H60q-9 0-10-9Z" fill="url(#ol-vetro)"/>
  <path class="ol-cup__tacche" d="M148 91h13M144 136h11M138 181h11"/>
  <rect class="ol-cup__orlo" x="24" y="71" width="152" height="13" rx="6.5" fill="url(#ol-orlo)"/>
  <rect class="ol-cup__orlo" x="17" y="29" width="166" height="15" rx="7.5" fill="url(#ol-orlo)"/>
  <path class="ol-cup__riflesso" d="M45 96l15 112"/>
</svg>`

function markup(t) {
  const s = BASE
  return `<div class="ol is-nuova" data-ol>
  <div class="ol__cielo" aria-hidden="true"><i></i><i></i><i></i></div>

  <header class="ol-hero">
    <div class="ol-hero__foto" aria-hidden="true">
      <img src="/media/ollare/splash.webp" srcset="/media/ollare/splash-800.webp 800w, /media/ollare/splash.webp 1600w" sizes="(min-width: 900px) 820px, 100vw" alt="" width="1600" height="899" decoding="async">
    </div>
    <span class="ol-hero__velo" aria-hidden="true"></span>
    <div class="ol-luci" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((n) => `<i class="ol-luce ol-luce--${n}">${LUCE}</i>`).join('')}</div>
    <div class="ol-hero__corpo">
      <p class="ol-kicker"><i></i>${esc(t.kicker)}</p>
      <div class="ol-chi">
        <span class="ol-ico"><img src="${esc(s.icona)}" alt="" width="64" height="64" data-ol-icona><img class="ol-ico__viva" alt="" width="64" height="64" data-ol-viva hidden></span>
        <span class="ol-chi__nome" data-ol-campo="nome">${esc(s.nomeDiscord)}</span>
        <span class="ol-tag"><img src="${esc(s.stemma)}" alt="" width="16" height="16">${esc(s.tag)}</span>
      </div>
      <h2 class="ol-logo"><span class="ol-logo__t" aria-hidden="true">ollare</span><span class="sr">OLLARE</span></h2>
      <p class="ol-desc">${esc(s.descrizione)}</p>
      <p class="ol-presenti"><span><i class="ol-pallino ol-pallino--on"></i><b data-ol-conta="online">0</b> ${esc(t.onlineWord)}</span><span><i class="ol-pallino"></i><b data-ol-conta="membri">0</b> ${esc(t.membersWord)}</span></p>
      <div class="ol-azioni">
        <a class="ol-tasto ol-tasto--entra" href="${esc(s.invito)}" target="_blank" rel="noopener noreferrer">${esc(t.join)} ${EXT}</a>
        <button type="button" class="ol-tasto ol-tasto--vetro" data-ol-ricarica>${REFRESH}<span>${esc(t.refresh)}</span></button>
        <span class="ol-letto">${esc(t.updated)} <b data-ol-aggiornato>…</b></span>
      </div>
    </div>
  </header>

  <div class="ol__dentro">
    ${canale(t.numbers)}
    <div class="ol-cubi">
      <article class="ol-cubetto" style="--ol-n:0"><span>${esc(t.members)}</span><b data-ol-conta="membri">0</b><small>${esc(t.membersNote)}</small></article>
      <article class="ol-cubetto" style="--ol-n:1"><span>${esc(t.online)}</span><b data-ol-conta="online">0</b><small>${esc(t.onlineNote)}</small></article>
      <article class="ol-cubetto" style="--ol-n:2"><span>${esc(t.presence)}</span><b data-ol-conta="presenza">0%</b><small>${esc(t.presenceNote)}</small></article>
      <article class="ol-cubetto" style="--ol-n:3"><span>${esc(t.boost)}</span><b data-ol-conta="boost">0</b><small data-ol-campo="tier-nota">${esc(t.boostNote(s.tier))}</small></article>
    </div>

    <div class="ol-banco">
      <article class="ol-riquadro ol-bicchiere">
        <div class="ol-riquadro__testa">${canale(t.cupTitle)}<span>${esc(t.presenceNote)}</span></div>
        <div class="ol-bicchiere__scena">
          <div class="ol-bicchiere__cup" data-ol-cup role="img" aria-label="">${BICCHIERE}</div>
          <div class="ol-bicchiere__testo">
            <span>${esc(t.cupLead)}</span>
            <b data-ol-conta="presenza">0%</b>
            <p data-ol-campo="presenza-testo"></p>
          </div>
        </div>
      </article>

      <article class="ol-riquadro ol-grillz">
        <div class="ol-riquadro__testa">${canale(t.grillzTitle)}<span>${esc(t.grillzSide)}</span></div>
        <div class="ol-bocca" data-ol-bocca role="img" aria-label="">
          <div class="ol-arcata ol-arcata--su">${SOPRA.map((f, i) => dente(f, ORDINE_SOPRA[i])).join('')}</div>
          <div class="ol-arcata ol-arcata--giu">${SOTTO.map((f, i) => dente(f, ORDINE_SOTTO[i])).join('')}</div>
          <span class="ol-luce ol-luce--a" aria-hidden="true">${LUCE}</span><span class="ol-luce ol-luce--b" aria-hidden="true">${LUCE}</span><span class="ol-luce ol-luce--c" aria-hidden="true">${LUCE}</span>
        </div>
        <p class="ol-grillz__conto"><b data-ol-conta="boost">0</b><span>${esc(t.boost.toLowerCase())}</span><em data-ol-campo="margine" hidden></em></p>
        <p class="ol-fine" data-ol-campo="boost-testo"></p>
      </article>
    </div>

    ${canale(t.serverTitle)}
    <dl class="ol-targhe">
      <div><dt>${esc(t.tier)}</dt><dd data-ol-campo="tier">${s.tier}</dd></div>
      <div><dt>${esc(t.verification)}</dt><dd data-ol-campo="verifica">${esc(t.verificaNomi[s.verifica] || '—')}</dd></div>
      <div><dt>${esc(t.born)}</dt><dd><span data-ol-campo="creato">${giorno(s.creato)}</span> <small data-ol-campo="eta"></small></dd></div>
      <div><dt>${esc(t.tag)}</dt><dd><img src="${esc(s.stemma)}" alt="" width="14" height="14">${esc(s.tag)}</dd></div>
      <div><dt>${esc(t.kind)}</dt><dd>${esc(t.community)}</dd></div>
    </dl>

    <button type="button" class="ol-palco" data-ol-podcast>
      <span class="ol-palco__sx"><span class="ol-palco__k">${esc(t.castTitle)}</span><span class="ol-palco__nome">Giugnoh’s Cast</span></span>
      <span class="ol-palco__testo">${esc(t.castText)}</span>
      <span class="ol-palco__vai">${esc(t.castCta)} ${FRECCIA}</span>
    </button>

    <details class="ol-metodo">
      <summary><span class="ol-canale"><span aria-hidden="true">➥${esc(mini(t.methodSection))}</span><span class="sr">${esc(t.methodSection)}</span></span><span>${esc(t.methodOpen)}</span></summary>
      <ol>${t.method.map((m) => `<li><b>${esc(m.title)}</b><p>${esc(m.text)}</p></li>`).join('')}</ol>
    </details>
    <p class="ol-nota"><b>${esc(t.privacy.label)}.</b> ${esc(t.privacy.text)}</p>
    <p class="ol-nota"><b>${esc(t.brand.label)}.</b> ${esc(t.brand.text)}</p>
    <p class="ol-avviso" data-ol-avviso role="status" hidden></p>
  </div>
</div>`
}

function setCampo(root, campo, testo) {
  for (const el of root.querySelectorAll(`[data-ol-campo="${campo}"]`)) el.textContent = testo
}
function setConta(root, campo, valore, scrivi) {
  for (const el of root.querySelectorAll(`[data-ol-conta="${campo}"]`)) conta(el, valore, scrivi)
}

function applica(root, dati, t) {
  const d = (Array.isArray(dati?.server) ? dati.server : []).find((s) => s.codice === BASE.codice)
  const membri = num(d?.membri) ?? BASE.membri
  const online = num(d?.online) ?? BASE.online
  const boost = num(d?.boost) ?? BASE.boost
  const tier = num(d?.tier) ?? BASE.tier
  const verifica = num(d?.verifica) ?? BASE.verifica
  const creato = d?.creato || BASE.creato
  const presenza = pct(online, membri)

  setConta(root, 'membri', membri, interi)
  setConta(root, 'online', online, interi)
  setConta(root, 'presenza', presenza, percento)
  setConta(root, 'boost', boost, interi)
  setCampo(root, 'tier', String(tier))
  setCampo(root, 'tier-nota', t.boostNote(tier))
  setCampo(root, 'verifica', t.verificaNomi[verifica] || '—')
  setCampo(root, 'creato', giorno(creato))
  setCampo(root, 'eta', `· ${t.days(giorniDa(creato))}`)
  setCampo(root, 'presenza-testo', t.presenceLong(NUM.format(online), NUM.format(membri)))
  setCampo(root, 'boost-testo', t.boostLong(NUM.format(boost)))

  // il nome su Discord porta il contatore (#0.2k) e cambia: si prende solo finché è ancora quello di OLLARE
  const nome = typeof d?.nomeDiscord === 'string' ? d.nomeDiscord.trim() : ''
  if (nome.length <= 32 && /^@?OLLARE\b/i.test(nome)) setCampo(root, 'nome', nome)

  const cup = root.querySelector('[data-ol-cup]')
  if (cup) {
    cup.style.setProperty('--ol-liv', Math.min(1, presenza / 100).toFixed(4))
    cup.setAttribute('aria-label', t.cupAria(PCT.format(presenza), NUM.format(online), NUM.format(membri)))
  }
  const bocca = root.querySelector('[data-ol-bocca]')
  if (bocca) {
    bocca.setAttribute('aria-label', t.grillzAria(NUM.format(boost)))
    for (const el of bocca.querySelectorAll('[data-ol-dente]')) el.classList.toggle('is-acceso', Number(el.dataset.olDente) < boost)
    bocca.classList.toggle('is-piena', boost >= TIER3)
  }
  const margine = root.querySelector('[data-ol-campo="margine"]')
  if (margine) {
    margine.hidden = boost === TIER3
    margine.textContent = boost > TIER3 ? `+${NUM.format(boost - TIER3)} ${t.extra}` : `−${NUM.format(TIER3 - boost)} ${t.missing}`
    margine.classList.toggle('is-manca', boost < TIER3)
  }

  // l'icona: quella di Discord se l'API la dà (segue i cambi del server), con la sua versione animata sopra
  const img = root.querySelector('[data-ol-icona]')
  if (img && cdn(d?.icona)) img.src = d.icona
  const viva = root.querySelector('[data-ol-viva]')
  if (viva && cdn(d?.iconaAnim) && !ridotto.matches && !navigator.connection?.saveData && viva.dataset.src !== d.iconaAnim) {
    viva.dataset.src = d.iconaAnim
    const prova = new Image()
    prova.onload = () => { if (viva.isConnected) { viva.src = prova.src; viva.hidden = false } }
    prova.src = d.iconaAnim
  }

  const quando = dati?.aggiornato ? dataOra(dati.aggiornato) : null
  for (const el of root.querySelectorAll('[data-ol-aggiornato]')) if (quando) el.textContent = quando

  const avviso = root.querySelector('[data-ol-avviso]')
  if (avviso) {
    avviso.hidden = !dati?.parziale
    if (dati?.parziale) avviso.textContent = t.partial
  }
}

async function carica(root, t, { zitto = false } = {}) {
  const btn = root.querySelector('[data-ol-ricarica]')
  btn?.setAttribute('aria-busy', 'true')
  try {
    const r = await fetch('/api/community', { headers: { accept: 'application/json' }, cache: 'no-cache' })
    if (!r.ok) throw new Error(`community: ${r.status}`)
    const dati = await r.json()
    if (!Array.isArray(dati.server) || !dati.server.length) throw new Error('community: risposta vuota')
    applica(root, dati, t)
    return true
  } catch (e) {
    const avviso = root.querySelector('[data-ol-avviso]')
    if (avviso && !zitto) { avviso.hidden = false; avviso.textContent = t.avviso }
    console.warn(e)
    return false
  } finally {
    btn?.removeAttribute('aria-busy')
  }
}

let smonta = null

export function monta(root, { lang = 'it', vai } = {}) {
  smonta?.()
  const t = TESTI[lang] || TESTI.en
  const fine = new AbortController()
  const opt = { signal: fine.signal }

  root.innerHTML = markup(t)
  const ol = root.querySelector('[data-ol]')
  // finché il foglio non c'è la scheda tiene il posto e resta vuota; poi entra, e i numeri salgono
  ol.style.visibility = 'hidden'
  vestita.then(() => {
    if (fine.signal.aborted) return
    ol.style.removeProperty('visibility')
    applica(root, RISERVA, t)
    requestAnimationFrame(() => ol.classList.remove('is-nuova'))
    carica(root, t)
  })

  const btn = root.querySelector('[data-ol-ricarica]')
  btn?.addEventListener('click', async () => {
    if (btn.disabled) return
    const span = btn.querySelector('span')
    const testo = span?.textContent ?? ''
    const avviso = root.querySelector('[data-ol-avviso]')
    if (avviso) avviso.hidden = true
    btn.disabled = true
    if (span) span.textContent = t.updating
    await carica(root, t)
    if (span) span.textContent = testo
    btn.disabled = false
  }, opt)

  // dalla community al podcast in bacheca
  root.querySelector('[data-ol-podcast]')?.addEventListener('click', () => {
    if (typeof vai === 'function') vai('board')
    else location.hash = '#bacheca'
    // (il cambio di scheda passa da una transizione: si scorre quando la bacheca c'è)
    setTimeout(() => document.getElementById('cast-card')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 420)
  }, opt)

  // la foto e le luci seguono appena il mouse (--px e --py da -1 a 1, li legge community.css)
  const hero = root.querySelector('.ol-hero')
  if (hero && puntatore.matches && !ridotto.matches) {
    let raf = 0
    hero.addEventListener('pointermove', (e) => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const b = hero.getBoundingClientRect()
        hero.style.setProperty('--px', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3))
        hero.style.setProperty('--py', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3))
      })
    }, opt)
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0) }, opt)
  }

  // fuori vista (scheda chiusa compresa) le animazioni si fermano; i riquadri entrano quando ci si arriva
  const fuori = new IntersectionObserver(([v]) => ol.classList.toggle('is-fuori', !v.isIntersecting))
  fuori.observe(ol)
  const vista = new IntersectionObserver((voci) => {
    for (const v of voci) if (v.isIntersecting) { v.target.classList.add('is-vista'); vista.unobserve(v.target) }
  }, { threshold: 0.15 })
  for (const el of root.querySelectorAll('.ol-riquadro, .ol-cubi, .ol-targhe, .ol-palco')) vista.observe(el)

  // con la scheda aperta e in vista i numeri si rileggono da soli
  const giro = setInterval(() => {
    if (!ol.isConnected) return smonta?.()
    if (document.visibilityState === 'visible' && !ol.classList.contains('is-fuori') && ol.offsetParent) carica(root, t, { zitto: true })
  }, OGNI)

  smonta = () => { fine.abort(); fuori.disconnect(); vista.disconnect(); clearInterval(giro); smonta = null }
}

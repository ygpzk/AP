// pzkko.it: tutto quello che si cambia senza toccare il codice.

export const CONFIG = {
  // L'ID utente Discord. I dati dal vivo (avatar, decorazione, stato, giochi,
  // stato personalizzato, stile del nome) arrivano da Lanyard: bisogna restare
  // nel server https://discord.gg/lanyard. La musica no: viene dalla vetrina
  // (vetrina.js), cioè dal suo Spotify.
  discordId: '459791358899519498',

  // Il profilo pubblico (banner, tema, badge, widget, effetto e cornice)
  // arriva da dcdn.dstn.to; se non risponde si usano i valori qui sotto.
  profileApi: 'https://dcdn.dstn.to/profile/',
  profile: {
    username: 'pzkko',
    displayName: 'Giugnoh',
    // Voci eventualmente tenute ferme: con la lista vuota il sito segue il profilo principale live.
    // avatarSrc e bannerSrc restano le immagini locali usate dal primo disegno e come riserva.
    fisso: [],
    avatarSrc: '/media/profilo/avatar.webp',
    bannerSrc: '/media/profilo/banner.webp',
    // i pronomi: solo questo valore scritto a mano; il campo di Discord non viene mai letto
    pronouns: '★★★★★',
    avatar: 'a_b71a9576b9e96316215fe9de5f6044f9',
    banner: 'a_e7983c08c630fd5daac7cf631b42b350',
    bannerColor: '#110f10',
    theme: ['#0eef0e', '#0eef0e'],
    decoration: 'a_10b9f886b513b77ccdd67c8784f1a496',
    // lo stile del nome: carattere 4 (Jellybean), effetto 1 (tinta unita)
    nameStyle: { font_id: 4, effect_id: 1, colors: [] },
    // gli oggetti da collezione (SKU di Discord): effetto del profilo, cornice, decorazione
    effectSku: '1341506443978735616',
    frameSku: '1509183144786657413',
    decorationSku: '1144059132517826601',
    guild: { tag: 'SOLL', id: '703694620617343077', badge: 'cf24b58d644515f3f6b60c04eb705462' },
    badges: [
      { id: 'account_age', icon: '2f766b95be1f0bfcc69404ab898cf71a', description: 'Account Age' },
      { id: 'premium_tenure_1_month_v2', icon: '4f33c4a9c64ce221936bd256c356f91f', description: 'Earned 11/11/26. 1 month: Bronze', link: 'https://discord.com/settings/premium' },
      { id: 'guild_booster_lvl1', icon: '51040c70d4f20a921ad6674ff86fc95c', description: 'Server boosting since 11/11/26', link: 'https://discord.com/settings/guild-boosting' },
      { id: 'game_variety', icon: '1043a575492403efe4ec42efa451050c', description: 'Game Variety' },
      { id: 'quest_completed', icon: '7d9ae358c8c5e118768335dbe68b4fb8', description: 'Completed a Quest', link: 'https://discord.com/discovery/quests' },
      { id: 'legacy_username', icon: '6de6d34650760ba5551a79732e98ed60', description: 'Originally known as Pzkko#1631' },
      { id: 'game_time', icon: '7f60a090de6cfe230bbc32c482fbaf2c', description: 'Game Time' },
      { id: 'hypesquad_house_3', icon: '3aa41de486fa12454c3761e8e223442e', description: 'HypeSquad Balance' },
      { id: 'streaming', icon: 'dac8be3f227ad66655e402814c366f64', description: 'Streaming' },
    ],
    // Widget pubblici di riserva. La wishlist non è inclusa: i suoi oggetti non sono nei dati anonimi.
    widgets: [
      { id: '1576697216691867858', data: { type: 'want_to_play_games', games: [
        { game_id: '357607133254254632', comment: null, tags: [] },
        { game_id: '1445160676522856458', comment: null, tags: [] },
      ] } },
      { id: '1576697216691867859', data: { type: 'favorite_games', games: [{ game_id: '363413743335374859', comment: null, tags: ['love_it'] }] } },
      { id: '1576697216691867860', data: { type: 'current_games', games: [
        { game_id: '905961880789590076', comment: null, tags: ['open_to_play'] },
        { game_id: '359509759642042378', comment: null, tags: ['better_than_you'] },
        { game_id: '1402418703554842694', comment: null, tags: ['casual'] },
        { game_id: '1402418491272986635', comment: null, tags: ['expert'] },
        { game_id: '1158877933042143272', comment: null, tags: ['intermediate'] },
      ] } },
    ],
    connections: [
      { type: 'domain', name: 'pzkko.it', id: 'pzkko.it', verified: true },
      { type: 'github', name: 'ygpzk', id: '254122358', verified: true },
      { type: 'steam', name: 'ygpzk', id: '76561198971719489', verified: true },
      { type: 'twitch', name: 'pzkko', id: '502284033', verified: true },
    ],
  },

  // Dove Discord dà nome, immagini e misure di effetto, cornice e decorazione.
  collectiblesApi: 'https://discord.com/api/v9/collectibles-products/',
  // Nome e copertine native dei giochi, lette dal nostro endpoint con cache.
  gamesApi: '/api/copertina?id=',

  domain: 'pzkko.it',

  updated: '2026-12-21',
}

// Gli oggetti da collezione come li dà Discord, di riserva se la sua API non risponde.
// La cornice ha due livelli, dietro e davanti alla scheda.
const CDN = 'https://cdn.discordapp.com'
export const COLLECTIBLES = {
  '1341506443978735616': {
    name: 'Dreamy (Green)', type: 1,
    thumb: `${CDN}/assets/content/ca21f227ee69461169d762514ab0a6406d03274e4c01e970b8de7a491f19e9f1`,
    still: `${CDN}/assets/content/3c169ebbea33e4e9af70624b4ca6bf7962ca2529c157e61d40431872718d0828`,
    width: 450, height: 880,
    layers: [
      { src: `${CDN}/assets/content/1be63b5afd7e3c4b91563697c1dd41f753d5805529938c5613770979a936242e`, loop: false, duration: 2880, start: 0, loopDelay: 0 },
      { src: `${CDN}/assets/content/be21b3b0c5cf9260db3d3daefe555011863dec60a7935edc9d73ac7d96deddd9`, loop: true, duration: 2880, start: 3280, loopDelay: 4000 },
    ],
  },
  '1509183144786657413': {
    name: 'Crystals (Peridot)', type: 3, inner: 1200, top: 304, bottom: 0, side: 56,
    layers: [{ id: '1514423455905349705', order: 'front' }, { id: '1514423458833109165', order: 'back' }],
  },
  '1144059132517826601': { name: 'Smoke', type: 0 },
}

// Nome e hash delle copertine dei giochi, di riserva se l'endpoint Discord non risponde.
export const GAMES = {
  '357607133254254632': { name: 'Dead by Daylight', icon: '10e00dd3d2a7677eed99edb506d21c15', cover: 'dfe69a62ea01994e21b7a83e8c557684', splash: '21f6220ac81c817f2228e4e856b61d23', url: 'https://media.discordapp.net/external/FxYIQTXhsjMKgXiT-gsD-35SA7yjn83TPAUO1LGKQQQ/https/images.igdb.com/igdb/image/upload/t_cover_big/co5zky.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/co5zky.jpg' },
  '1445160676522856458': { name: 'Grand Theft Auto VI', icon: '251322eb2a778edc62ecce8d791e3701', cover: '0788ab1237f5801d9f72af6d34665327', url: 'https://media.discordapp.net/external/tDhPrIObgmZ8MDdKKV95uxOdLLskiOtSvv4KPTVFmDE/https/images.igdb.com/igdb/image/upload/t_cover_big/cocv1v.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/cocv1v.jpg' },
  '363413743335374859': { name: 'BeamNG.drive', icon: '7cdf03d0914abf557c372f81182b4039', cover: 'e544f466071449f4f7e2647378be8a3e', url: 'https://media.discordapp.net/external/2aYHuecDgIdnoUITKzMPVcFQ_J6831ns68gNkrH85d8/https/images.igdb.com/igdb/image/upload/t_cover_big/co1sym.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/co1sym.jpg' },
  '905961880789590076': { name: 'Forza Horizon 5', icon: '24b4df1622ea714f28adc2f31d7f28ff', cover: '2ba4307e20ff351996815f29b99e6b88', url: 'https://media.discordapp.net/external/olO3qKmkpgJUlGv3EnbIzI-v32TU71spN9MhYFkQqIc/https/images.igdb.com/igdb/image/upload/t_cover_big/co3ofx.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/co3ofx.jpg' },
  '359509759642042378': { name: 'Fallout 4', icon: '6c903026d4fc97559ba48ecf9cc4dc04', cover: 'ae9ed3bb6c8f4920930b1742cc9bc643', url: 'https://media.discordapp.net/external/hedvZk5L_k057eAeQ7cS-Zzp8RlE29vuJpmOxwC0qXc/https/images.igdb.com/igdb/image/upload/t_cover_big/co1yc6.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/co1yc6.jpg' },
  '1402418703554842694': { name: 'Fortnite', icon: 'c1864b38910c209afd5bf6423b672022', cover: 'c1864b38910c209afd5bf6423b672022', splash: 'b82e4ce1bb3835f5adfd9a1e766844ae', url: 'https://media.discordapp.net/external/lvG6CK-2FCpbfFcuct63Tbc-mJfN-2hdmhg5YqSjQQU/https/images.igdb.com/igdb/image/upload/t_cover_big/codvcy.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/codvcy.jpg' },
  '1402418491272986635': { name: 'Minecraft', icon: '166fbad351ecdd02d11a3b464748f66b', cover: '2975c144dc7e00ecf57018a4af98b1eb', url: 'https://media.discordapp.net/external/mrpD5JiPe6e4srxEZS1oDCHRzZ6WalHyJNUnTt31_aI/https/images.igdb.com/igdb/image/upload/t_cover_big/coa77e.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/coa77e.jpg' },
  '1158877933042143272': { name: 'Counter-Strike 2', icon: '558f5a26ecb3b17c3dea3d15c1df537a', cover: '694f0b895f21566723671fa6219c1001', url: 'https://media.discordapp.net/external/CvzUuPN49J7XokISbZZ-ImMQz_LyPAg0OsD7471QGHM/https/images.igdb.com/igdb/image/upload/t_cover_big/coaczd.jpg?size=1024&keep_aspect_ratio=true&format=webp', original: 'https://images.igdb.com/igdb/image/upload/t_original/coaczd.jpg' },
}

// I caratteri dei nomi di Discord (display name styles): id → famiglia, peso, spaziatura.
// Presi dal client di Discord; l'11 è gg sans, quello di tutti.
export const NAME_FONTS = {
  3: ['Sakura', 400, '.04em'], 4: ['Jellybean', 400, '0'], 6: ['Modern', 500, '.01em'], 7: ['Medieval', 400, '.02em'],
  8: ['8Bit', 400, '.02em'], 10: ['Vampyre', 400, '.01em'], 12: ['Tempo', 600, '.03em'], 13: ['Monkey Bars', 700, '0'],
  14: ['Mainframe', 700, '.03em'], 15: ['Headbang', 400, '0'], 16: ['Journal', 700, '0'], 17: ['Pricedown', 700, '0'],
}

// (27.11) Giugnoh's Cast, il podcast: il palco in bacheca (podcast.js). Si fa sul palco «@OLLARE PODCAST» del
// server OLLARE. Le puntate si scrivono qui, a mano, con l'ora italiana e il fuso (+01:00 d'inverno, +02:00
// d'estate); senza `fine`, una puntata resta «in onda» per `durata` minuti dall'inizio. Una puntata ha sempre
// un `titolo` (mai argomenti estratti); con `stato: 'rimandata'` non ha data e resta «a data da destinarsi».
// `spettatoriIeri` è il massimo in simultanea della puntata di ieri, scritto a mano. I redattori oltre a pzkko
// (che è questo profilo) stanno in /media/cast/redattori.json, con le loro foto: li rinfresca
// scripts/cast-profili.py. `cast` dà i soprannomi e l'ordine in cui compaiono.
export const PODCAST = {
  nome: "Giugnoh's Cast",
  invito: 'https://discord.gg/ollare',
  palco: 'https://discord.com/channels/1571451216893050891/1571499545337266276',
  nomePalco: '@OLLARE PODCAST',
  durata: 150,
  cast: [
    { id: '459791358899519498', username: 'pzkko', soprannome: 'Giugnoh' },
    { username: '_sericco_', soprannome: 'Maggioh' },
    { username: 'paky.glory_', soprannome: 'Aprileh' },
  ],
  spettatoriIeri: 17,
  puntate: [
    { n: 1, titolo: 'Attualità, Sessualità e Ambiente', inizio: '2026-11-26T23:00:00+01:00', fine: '2026-11-27T01:30:00+01:00', spettatori: 17 },
    { n: 2, stato: 'rimandata' },
  ],
  // il voto della bacheca: da mezza a cinque stelle, uno ogni sei ore e senza account; il browser tiene il proprio voto,
  // i conteggi (media e numero di voti) stanno sul server, in pzkko/voti.json
  voto: { ogniOre: 6 },
}

// I social. `icon` è il nome dell'icona in icons.js; `dark` il colore col tema scuro
// quando quello del marchio è nero, `light` col tema chiaro quando è troppo chiaro.
// Il primo gruppo è il profilo pzkko; `PERSONAL_SOCIALS` sono i profili personali,
// mostrati accanto a questi in «Altri social» e nel gruppo «Personale» della scheda.
export const SOCIALS = [
  { key: 'discord', name: 'Discord', handle: 'pzkko', url: 'https://discord.com/users/459791358899519498', icon: 'discord' },
  { key: 'instagram', name: 'Instagram', handle: 'pzkko', url: 'https://www.instagram.com/pzkko/', icon: 'instagram' },
  { key: 'x', name: 'X', handle: 'ygpzk', url: 'https://x.com/ygpzk', icon: 'x', dark: 'ffffff' },
  { key: 'threads', name: 'Threads', handle: 'pzkko', url: 'https://www.threads.com/@pzkko', icon: 'threads', dark: 'ffffff' },
  { key: 'twitch', name: 'Twitch', handle: 'pzkko', url: 'https://www.twitch.tv/pzkko', icon: 'twitch' },
  { key: 'kick', name: 'Kick', handle: 'pzkko', url: 'https://kick.com/pzkko', icon: 'kick', light: '3a9b0e' },
  { key: 'steam', name: 'Steam', handle: 'ygpzk', url: 'https://steamcommunity.com/profiles/76561198971719489', icon: 'steam', dark: 'ffffff' },
  { key: 'spotify', name: 'Spotify', handle: 'pzkko', url: 'https://open.spotify.com/user/31cmhsgssvyib5yi7nl6xeuv4rrm', icon: 'spotify', light: '169c46' },
  { key: 'reddit', name: 'Reddit', handle: 'u/yungpzkko', url: 'https://www.reddit.com/user/yungpzkko/', icon: 'reddit' },
  { key: 'snapchat', name: 'Snapchat', handle: 'albertopecchini', url: 'https://www.snapchat.com/add/albertopecchini', icon: 'snapchat', light: 'd4b800' },
  { key: 'github', name: 'GitHub', handle: 'ygpzk', url: 'https://github.com/ygpzk', icon: 'github', dark: 'ffffff' },
]

// I profili personali, accanto a quelli di pzkko. Lo script guard.mjs ammette
// questi nomi solo qui, in ig.js e nei dati di /media/ig/ (vedi il commento in
// guard.mjs). Il dominio personale resta fuori.
export const PERSONAL_SOCIALS = [
  { key: 'instagram-personale', name: 'Instagram', handle: 'albertoxpecchini', url: 'https://www.instagram.com/albertoxpecchini/', icon: 'instagram' },
  { key: 'tiktok', name: 'TikTok', handle: 'albertoxpecchini', url: 'https://www.tiktok.com/@albertoxpecchini', icon: 'tiktok', dark: 'ffffff' },
  { key: 'youtube', name: 'YouTube', handle: 'Giugnoh', url: 'https://www.youtube.com/@Giugnoh', icon: 'youtube' },
  { key: 'pinterest', name: 'Pinterest', handle: 'albertoxpecchini', url: 'https://www.pinterest.com/albertoxpecchini/', icon: 'pinterest' },
  { key: 'soundcloud', name: 'SoundCloud', handle: 'albertoxpecchini', url: 'https://soundcloud.com/albertoxpecchini', icon: 'soundcloud' },
  { key: 'telegram', name: 'Telegram', handle: 'albertopecchini', url: 'https://t.me/albertopecchini', icon: 'telegram' },
]

// I progetti per svago. Immagini e filmati sono catture vere dei progetti in funzione:
// stanno in /media/p/<key>/ e le elenca media.js (lo riscrive `npm run media`).
// `kind`: game (giochi), tool (programmi), site (siti). `tags`: [nome, icona di icons.js
// oppure colore]. I testi stanno in i18n.js sotto `projects`.
const GH = 'https://github.com/ygpzk/AP/tree/main'
// `play`: le cose che girano dentro il sito, [etichetta, indirizzo]. «qui:zero», «qui:roulette»…: sopra il profilo, senza
// finestra (openHere in app.js); un indirizzo vero (/serranda/): nella finestra dentro il sito (openApp).
// `art`: la miniatura, [colore 1, colore 2, carattere della scritta, motivo dello sfondo].
// `nuovo` (25.11): il giorno in cui è uscito; per tre settimane porta il timbro «nuovo» e passa avanti negli annunci.
export const PROJECTS = [
  { key: 'zero', title: 'PZK Zero', kind: 'game', featured: true, art: ['#ff8a1a', '#7a2d00', 'Mainframe', 'griglia'], tags: [['three.js', 'threejs'], ['JavaScript', 'javascript'], ['LCD 1-bit', '#ff8a1a']],
    play: [['PZK Zero', 'qui:zero'], ['Chat', 'qui:chat']] },
  { key: 'giochini', title: 'Casinò $pzk', kind: 'game', art: ['#0f7a3a', '#052612', 'Pricedown', 'rombi'], tags: [['three.js', 'threejs'], ['chiptune', '#9d00ff'], ['$pzk', '#7cc400']],
    play: [['Roulette', 'qui:roulette'], ['Blackjack', 'qui:blackjack'], ['Mine', 'qui:mine'], ['Dado', 'qui:dado'], ['Testa o croce', 'qui:moneta'], ['Virtual', 'qui:virtual']] },
  { key: 'serranda', title: 'Il Muro', kind: 'site', art: ['#8d9499', '#2f3336', 'Headbang', 'lamiera'], tags: [['HTML', 'html5'], ['CSS', 'css'], ['gpt-image-2', '#10a37f']],
    play: [['Il Muro', '/serranda/']] },
  { key: 'synesthesia', title: 'Synesthesia', kind: 'site', nuovo: '2026-11-25', art: ['#ebe7dd', '#0b0b0c', 'Modern', 'righe'], tags: [['HTML', 'html5'], ['CSS', 'css'], ['Vercel', 'vercel']],
    url: 'https://synesthesia-five-omega.vercel.app/' },
  { key: 'matricios', title: 'Matrici OS', kind: 'tool', art: ['#0d3b1e', '#020a05', '8Bit', 'righe'], tags: [['C#', 'csharp'], ['Windows', '#0078d4'], ['Terminal', '#3fb950']], code: `${GH}/MatriciOS`, download: 'https://github.com/ygpzk/AP/raw/main/MatriciOS/MatriciOS.exe' },
  // (22.11) la regia delle sovrimpressioni: installer .exe, guida dentro il sito e tutti i comandi
  { key: 'direttaos', title: 'Diretta OS', kind: 'tool', nuovo: '2026-11-22', art: ['#ccff00', '#9d00ff', 'Pricedown', 'griglia'], tags: [['Node.js', 'nodejs'], ['PowerShell', 'powershell'], ['FFmpeg', 'ffmpeg']],
    play: [['Guida all’installazione', '/direttaos/']], download: 'https://github.com/ygpzk/AP/releases/latest/download/DirettaOS-Setup.exe' },
  { key: 'lezioni', title: 'pzk$meeting', kind: 'tool', art: ['#ffd60a', '#b88700', 'Tempo', 'punti'], tags: [['Python', 'python'], ['Whisper', '#10a37f'], ['LaTeX', 'latex']],
    play: [['pzk$meeting', '/tools/lezioni/']] },
  { key: 'parole', title: 'Parole', kind: 'game', art: ['#e8501c', '#3b0f24', 'Jellybean', 'tessere'], tags: [['JavaScript', 'javascript'], ['$pzk', '#7cc400'], ['Dizionario italiano', '#e8501c']],
    play: [['Parole', 'qui:parole']] },
  { key: 'trivia', title: 'Trivia', kind: 'game', art: ['#16c05a', '#062b16', 'Medieval', 'colonne'], tags: [['JavaScript', 'javascript'], ['$pzk', '#7cc400'], ['Quiz', '#16c05a']],
    play: [['Trivia', 'qui:trivia']] },
  { key: 'angoli', title: 'Angoli', kind: 'game', nuovo: '2026-11-20', art: ['#b3121f', '#3a060b', 'Journal', 'righe'], tags: [['JavaScript', 'javascript'], ['SVG', '#e8b800'], ['Geometria', '#b3121f']],
    play: [['Angoli', 'qui:angoli']] },
  { key: 'pzkmaps', title: 'pzkmaps', kind: 'game', nuovo: '2026-11-20', art: ['#1f6feb', '#0a1a33', 'Sakura', 'griglia'], tags: [['JavaScript', 'javascript'], ['OpenStreetMap', '#7ebc6f'], ['Street View', '#4285f4']],
    play: [['pzkmaps', 'qui:pzkmaps']] },
  // le app singole (19.11): il virtual col suo tavolo, e le app del cercapersone da sole sullo schermo steso piatto
  // (telefono/schermo.js, «qui:app:<app di pzk os>»; «borsa» è la banca aperta sulla pagina della borsa)
  { key: 'virtual', title: 'Virtual', kind: 'game', art: ['#1f9d55', '#06301a', 'Tempo', 'righe'], tags: [['JavaScript', 'javascript'], ['Pixel art', '#1f9d55'], ['$pzk', '#7cc400']],
    play: [['Virtual', 'qui:virtual']] },
  { key: 'miniera', title: 'Miniera', kind: 'game', art: ['#f0b232', '#3a2500', 'Mainframe', 'griglia'], tags: [['JavaScript', 'javascript'], ['LCD 8-bit', '#ff8a1a'], ['$pzk', '#7cc400']],
    play: [['Miniera', 'qui:app:miniera']] },
  { key: 'borsa', title: 'Borsa $pzk', kind: 'tool', art: ['#23a55a', '#0a1f14', 'Modern', 'barre'], tags: [['JavaScript', 'javascript'], ['LCD 8-bit', '#ff8a1a'], ['PZK/EUR€', '#23a55a']],
    play: [['Borsa $pzk', 'qui:app:borsa']] },
  { key: 'conversioni', title: 'Convertitori', kind: 'tool', art: ['#00b8a9', '#062a2a', '8Bit', 'punti'], tags: [['JavaScript', 'javascript'], ['LCD 8-bit', '#ff8a1a'], ['BigInt', '#00b8a9']],
    play: [['Convertitori', 'qui:app:conversioni']] },
  // (20.11) la calcolatrice in stile Discord coi colori pzk (games/calcolatrice/, «qui:calcolatrice»); quella del
  // cercapersone resta il secondo tasto: i conti, ANS e gli ultimi risultati sono gli stessi
  { key: 'calcolatrice', title: 'Calcolatrice', kind: 'tool', nuovo: '2026-11-20', art: ['#5865f2', '#0e1238', 'Journal', 'tessere'], tags: [['Discord', 'discord'], ['LCD 8-bit', '#ff8a1a'], ['Topografia', '#5865f2']],
    play: [['Calcolatrice', 'qui:calcolatrice'], ['Su pzk os', 'qui:app:calcolatrice']] },
  { key: 'compilatore', title: 'Codice C', kind: 'tool', art: ['#3fb950', '#04130a', 'Mainframe', 'righe'], tags: [['C', '#5c6bc0'], ['GCC', '#3fb950'], ['LCD 8-bit', '#ff8a1a']],
    play: [['Codice C', 'qui:app:compilatore']] },
  { key: 'cucina', title: 'Cucina del Mincio', kind: 'game', art: ['#e8501c', '#3d1404', 'Sakura', 'rombi'], tags: [['JavaScript', 'javascript'], ['LCD 8-bit', '#ff8a1a'], ['Minigiochi', '#e8501c']],
    play: [['Cucina', 'qui:app:cucina']] },
  { key: 'rapina', title: 'Rapina', kind: 'game', art: ['#da373c', '#2a0507', 'Vampyre', 'lamiera'], tags: [['JavaScript', 'javascript'], ['LCD 8-bit', '#ff8a1a'], ['Multigiocatore', '#da373c']],
    play: [['Rapina', 'qui:app:rapina']] },
  // IL LABORATORIO (26.11): dieci strumenti nuovi che usano il browser fino in fondo (Web Audio, WebGL, Web MIDI,
  // Web Speech, Web Worker, sensori, OKLCH). Il motore e il foglio comune stanno in games/lab/; il brief per il disegno
  // è design/laboratorio-10-app.md. Le impostazioni restano nel browser; microfono e camera si spengono alla chiusura.
  { key: 'synth', title: 'Synth', kind: 'tool', nuovo: '2026-11-26', art: ['#ccff00', '#10120f', 'Mainframe', 'righe'], tags: [['Web Audio', '#ccff00'], ['Web MIDI', '#9d00ff'], ['JavaScript', 'javascript']],
    play: [['Synth', 'qui:synth']] },
  { key: 'batteria', title: 'Batteria', kind: 'game', nuovo: '2026-11-26', art: ['#e8501c', '#1b0d06', 'Headbang', 'tessere'], tags: [['Web Audio', '#ccff00'], ['Sequencer', '#e8501c'], ['JavaScript', 'javascript']],
    play: [['Batteria', 'qui:batteria']] },
  { key: 'theremin', title: 'Theremin', kind: 'game', nuovo: '2026-11-26', art: ['#ccff00', '#10120f', 'Modern', 'punti'], tags: [['Web Audio', '#ccff00'], ['Sensori', '#1f9d55'], ['JavaScript', 'javascript']],
    play: [['Theremin', 'qui:theremin']] },
  { key: 'spettro', title: 'Spettro', kind: 'tool', nuovo: '2026-11-26', art: ['#ccff00', '#0d100c', '8Bit', 'barre'], tags: [['Microfono', '#23864a'], ['FFT', '#ccff00'], ['Canvas', '#e8b800']],
    play: [['Spettro', 'qui:spettro']] },
  { key: 'specchio', title: 'Specchio', kind: 'tool', nuovo: '2026-11-26', art: ['#1f6feb', '#0b0d0a', 'Mainframe', 'griglia'], tags: [['WebGL', '#1f6feb'], ['Shader', '#9d00ff'], ['Webcam', '#da373c']],
    play: [['Specchio', 'qui:specchio']] },
  { key: 'sabbia', title: 'Sabbia', kind: 'game', nuovo: '2026-11-26', art: ['#d9b36c', '#0b0d0a', 'Jellybean', 'punti'], tags: [['Canvas', '#e8b800'], ['Automi cellulari', '#d9b36c'], ['Typed arrays', '#3fb950']],
    play: [['Sabbia', 'qui:sabbia']] },
  { key: 'plotter', title: 'Plotter', kind: 'tool', nuovo: '2026-11-26', art: ['#f4efe1', '#161616', 'Journal', 'righe'], tags: [['Web Worker', '#1446a0'], ['SVG', '#c98a00'], ['Generativo', '#b3121f']],
    play: [['Plotter', 'qui:plotter']] },
  { key: 'livella', title: 'Livella', kind: 'tool', nuovo: '2026-11-26', art: ['#8d7a4f', '#e8dfc7', 'Sakura', 'punti'], tags: [['DeviceOrientation', '#23864a'], ['Sensori', '#8d7a4f'], ['Vibrazione', '#7a1fa2']],
    play: [['Livella', 'qui:livella']] },
  { key: 'dettatura', title: 'Dettatura', kind: 'tool', nuovo: '2026-11-26', art: ['#f7f1df', '#1d1b18', 'Journal', 'righe'], tags: [['Web Speech', '#4285f4'], ['SpeechSynthesis', '#9d00ff'], ['Testo', '#161616']],
    play: [['Dettatura', 'qui:dettatura']] },
  { key: 'tavolozza', title: 'Tavolozza', kind: 'tool', nuovo: '2026-11-26', art: ['#b3121f', '#f2eee3', 'Monkey Bars', 'tessere'], tags: [['OKLCH', '#b3121f'], ['WCAG', '#1446a0'], ['CSS Color 4', 'css']],
    play: [['Tavolozza', 'qui:tavolozza']] },
  { key: 'wrapped', title: '5BT Wrapped', kind: 'tool', art: ['#1f6feb', '#0a0f1e', 'Modern', 'barre'], tags: [['Node.js', 'nodejs'], ['WhatsApp', '#25d366']] },
  { key: 'email', title: 'Posta OS', kind: 'tool', art: ['#9d00ff', '#2a0047', 'Monkey Bars', 'buste'], tags: [['C#', 'csharp'], ['Windows', '#0078d4'], ['HTML email', 'html5']] },
  { key: 'pulizia', title: 'Pulizia OS', kind: 'tool', art: ['#ccff00', '#5d7a00', 'Vampyre', 'scintille'], tags: [['C#', 'csharp'], ['Windows', '#0078d4'], ['Terminal', '#3fb950']] },
]

// Gli strumenti, in pillole come i ruoli di Discord: [nome, icona di icons.js].
// L’ordine racconta il percorso: web, runtime e linguaggi, 3D, AI, tecnica, media, infrastruttura.
// La stessa lista, con gli stessi nomi, sta nella sezione Strumenti di /studio/ del sito
// professionale: se cambia una voce, cambia in tutte e due (26.11.2026).
export const TOOLS = [
  // web
  ['HTML', 'html5'], ['CSS', 'css'], ['JavaScript', 'javascript'], ['TypeScript', 'typescript'],
  ['React', 'react'], ['Next.js', 'nextjs'], ['Astro', 'astro'], ['Svelte', 'svelte'],
  ['Tailwind CSS', 'tailwindcss'], ['GSAP', 'gsap'],
  // runtime e linguaggi
  ['Node.js', 'nodejs'], ['Bun', 'bun'], ['Vite', 'vite'], ['C#', 'csharp'], ['Rust', 'rust'],
  ['Python', 'python'], ['PowerShell', 'powershell'],
  // 3D, grafica e calcolo
  ['three.js', 'threejs'], ['Babylon.js', 'babylonjs'], ['WebGPU', 'webgpu'], ['WebAssembly', 'webassembly'],
  // AI
  ['Claude Code', 'claude'], ['Ollama', 'ollama'],
  // tecnica e disegno (26.11: la stessa lista di /studio/, rilievo compreso)
  ['AutoCAD', 'autocad'], ['cadwork', 'cadwork'], ['Archicad', 'archicad'], ['QGIS', 'qgis'],
  ['CloudCompare', 'cloudcompare'], ['Agisoft Metashape', 'metashape'], ['Pregeo e Docfa', 'pregeo'],
  ['Blender', 'blender'], ['Figma', 'figma'],
  // media
  ['Illustrator', 'illustrator'], ['InDesign', 'indesign'], ['Photoshop', 'photoshop'], ['DaVinci Resolve', 'davinciresolve'],
  ['FFmpeg', 'ffmpeg'], ['OBS Studio', 'obs'],
  // infrastruttura e pubblicazione
  ['Docker', 'docker'], ['PostgreSQL', 'postgresql'], ['Vercel', 'vercel'], ['Git', 'git'],
]

export const LANGS = [
  { code: 'it', name: 'Italiano', flag: 'it', locale: 'it-IT' },
  { code: 'en', name: 'English', flag: 'us', locale: 'en-US' },
  { code: 'es', name: 'Español', flag: 'es', locale: 'es-ES' },
  { code: 'fr', name: 'Français', flag: 'fr', locale: 'fr-FR' },
  { code: 'de', name: 'Deutsch', flag: 'de', locale: 'de-DE' },
  { code: 'pt', name: 'Português', flag: 'pt', locale: 'pt-PT' },
  { code: 'ru', name: 'Русский', flag: 'ru', locale: 'ru-RU' },
  { code: 'ja', name: '日本語', flag: 'jp', locale: 'ja-JP' },
  { code: 'zh', name: '中文', flag: 'cn', locale: 'zh-CN' },
]

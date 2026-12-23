export const FOGLI_CHAT = {
  'chat-bot': ['bot', 'bot-ride', 'bot-arrabbiato', 'bot-morto', 'bot-occhiolino', 'bot-triste', 'bot-pensa', 'bot-ricco'],
  'chat-attrezzi': ['canna', 'esca', 'fionda', 'fucile', 'pala', 'telefono', 'cornetto', 'caffe', 'lattina', 'mortadella', 'gratta', 'cassa-comune', 'cassa-rara', 'cassa-gonzaga', 'zaino', 'sacco'],
  'chat-pesci': ['alborella', 'cavedano', 'persico', 'carpa', 'luccio', 'pescegatto', 'anguilla', 'gambero', 'siluro', 'scarpa', 'carpa-oro', 'trota', 'tinca', 'lucioperca', 'rana', 'bottiglia'],
  'chat-animali': ['nutria', 'piccione', 'fagiano', 'lepre', 'anatra', 'cinghiale', 'zanzara', 'drago', 'volpe', 'riccio', 'cervo', 'cornacchia'],
  'chat-reperti': ['verme', 'formica', 'moneta-virgilio', 'anfora', 'osso', 'bottone', 'chiave-vecchia', 'tappo', 'fossile', 'tesoro', 'radice', 'sasso'],
  'chat-stati': ['pzk', 'eur', 'xp', 'livello', 'clessidra', 'teschio', 'trofeo', 'regalo', 'si', 'no', 'fuoco', 'sirena', 'lucchetto', 'cuore', 'banconota', 'fulmine'],
  'chat-slot': ['ciliegia', 'limone', 'sette', 'campana', 'diamante', 'chiocciola-oro', 'bar', 'trifoglio', 'anguria', 'uva', 'stella', 'dado'],
  'chat-giochi': ['carte', 'roulette', 'mina', 'gemma', 'testa', 'croce', 'dadi', 'quiz'],
  'chat-cibo': ['pzk-kola', 'estathe', 'frutti-bosco', 'zucca', 'tortelli', 'grissini', 'ramen', 'sbrisolona', 'mostarda', 'pomodoro'],
  'chat-roba': ['eastpak', 'ciao-px', 'landini', 'stampante', 'iphone-duo', 'stufa', 'bonsai', 'penne-bic', 'tucson', 'manuale-landini'],
  'chat-pzk': ['luckypzkko', 'gomma', 'tombino', 'lucchettone', 'citofono', 'pzkkonet', 'portachiavi', 'petizione', 'neon', 'portafoglio', 'pager', 'peluche', 'zero'],
  'chat-app': ['app-chat', 'app-shop', 'app-sfide', 'app-quiz', 'app-quest', 'app-giocatori', 'app-zaino', 'app-foto', 'app-banca', 'app-home', 'app-indietro', 'app-chiudi'],
  'chat-app2': ['app-virtual'],
  'chat-app3': ['app-profilo', 'app-account', 'app-conversioni', 'app-calcolatrice', 'app-compilatore', 'app-cucina', 'app-rapina', 'app-lavatrice', 'app-decifratore', 'app-pzkstore'],
  'chat-ufficio': ['cartaccia', 'lattina-vuota', 'graffette', 'tazza', 'mouse', 'cuffie', 'orologio', 'chiavetta', 'wallet-pzk'],
  'chat-cucina': ['farina', 'uova', 'burro', 'mandorle', 'riso', 'salamella', 'amaretti', 'parmigiano', 'prezzemolo', 'coltello', 'mattarello', 'mestolo', 'pentola', 'forno', 'risotto', 'luccio-salsa'],
  'chat-avatar': ['av-nutria', 'av-carpa', 'av-virgilio', 'av-rana', 'av-piccione', 'av-zanzara', 'av-zucca', 'av-gatto', 'av-gonzaga', 'av-tortello', 'av-pager', 'av-nonna'],
  'chat-miniera': ['app-miniera'],
  'chat-mestieri': ['rider', 'cameriere', 'barista', 'bidello', 'salumiere', 'tatuatore', 'streamer', 'sviluppatore', 'prof', 'influencer', 'avvocato', 'sindaco', 'imbianchino', 'pizzaiolo', 'meccanico', 'bagnino', 'spazzino', 'corriere', 'biscazziere', 'contrabbandiere'],
}

export const DOVE = Object.fromEntries(Object.entries(FOGLI_CHAT).flatMap(([f, pezzi]) => pezzi.map((p) => [p, f])))

export const esiste = (nome) => nome in DOVE
const immagini = {
  'app-home': 'programma-inizio',
  'app-chat': 'programma-messaggi',
  'app-shop': 'programma-negozio',
  'app-account': 'programma-conto',
  'app-quest': 'programma-missioni',
  'app-quiz': 'programma-domande',
  'app-virtual': 'programma-calcio',
  'app-pzkstore': 'programma-emporio',
  'av-pager': 'av-cercapersone',
  'wallet-pzk': 'borsellino-pzk',
  'pager': 'cercapersone',
  'rider': 'fattorino',
  'streamer': 'conduttore',
  'influencer': 'creatore',
  'mouse': 'puntatore',
  'app-banca': 'programma-banca',
  'app-chiudi': 'programma-chiudi',
  'app-foto': 'programma-foto',
  'app-giocatori': 'programma-giocatori',
  'app-indietro': 'programma-indietro',
  'app-sfide': 'programma-sfide',
  'app-zaino': 'programma-zaino',
  'app-calcolatrice': 'programma-calcolatrice',
  'app-compilatore': 'programma-compilatore',
  'app-conversioni': 'programma-conversioni',
  'app-cucina': 'programma-cucina',
  'app-decifratore': 'programma-decifratore',
  'app-lavatrice': 'programma-lavatrice',
  'app-profilo': 'programma-profilo',
  'app-rapina': 'programma-rapina',
  'app-miniera': 'programma-miniera'
}
export const src = (nome) => `/art/${DOVE[nome]}/${immagini[nome] ?? nome}.webp`
export const icona = (nome, classe = 'emo') => (esiste(nome) ? `<img class="${classe}" src="${src(nome)}" alt="${nome}" draggable="false">` : `<span class="emo manca" title="${nome}">${nome[0] ?? '?'}</span>`)
export const conIcone = (testo) => String(testo).replace(/:([a-z0-9-]+):/g, (m, n) => (esiste(n) ? icona(n) : m))

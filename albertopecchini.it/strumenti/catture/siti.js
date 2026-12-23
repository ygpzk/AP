export const formati = {
  desktop: { viewport: [1440, 900], scala: 1, larghezza: 1200 },
  desktopTall: { viewport: [1440, 900], scala: 1, larghezza: 1200, alta: 3400 },
  tablet: { viewport: [820, 1180], scala: 1, larghezza: 720 },
  mobile: { viewport: [390, 844], scala: 2, larghezza: 600, telefono: true },
  mobileTall: { viewport: [390, 844], scala: 2, larghezza: 600, telefono: true, alta: 2600 },
  iphone: { viewport: [402, 812], scala: 2, larghezza: 804, telefono: true, strisce: 2400, qualita: 78 },
}

const casa = (prefisso, percorso = '/') =>
  ['desktop', 'desktopTall', 'tablet', 'mobile', 'mobileTall'].map((formato) => ({
    file: `${prefisso}-${{ desktop: 'schermo', desktopTall: 'schermo-intera', tablet: 'tavoletta', mobile: 'telefono', mobileTall: 'telefono-intera' }[formato]}.webp`,
    percorso,
    formato,
  }))

const scorriA = (selettore, margine = 0) => (page) =>
  page.evaluate(
    (s, m) => {
      const el = document.querySelector(s)
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - m)
    },
    selettore,
    margine,
  )

export const siti = {
  'cascina-fontana': {
    catture: [
      ...casa('cascina'),
      { file: 'cascina-prodotti-schermo.webp', percorso: '/prodotti/', formato: 'desktop', prima: scorriA('#latte') },
      {
        file: 'cascina-galleria-tavoletta.webp',
        percorso: '/galleria/',
        formato: 'tablet',
        viewport: [820, 1093],
        prima: (page) => page.click('[data-photo="viale-platani"]'),
      },
      { file: 'cascina-contatti-telefono.webp', percorso: '/contatti/', formato: 'mobile' },
    ],
  },

  'albertopecchini-it': {
    url: 'https://www.albertopecchini.it',
    stile: 'html { scrollbar-gutter: auto !important; }',
    prima: (page) => page.evaluate(() => document.querySelector('[data-hero-go="0"]')?.click()),
    catture: [...casa('ap'), { file: 'ap-iphone', percorso: '/', formato: 'iphone' }],
  },

  'dario-donelli': {
    catture: casa('dd'),
  },

  'pzkko-it': {
    carica: 'domcontentloaded',
    prima: async (page) => {
      await page
        .waitForFunction(() => document.querySelectorAll('.tab').length >= 5 && [...document.querySelectorAll('#card img')].every((i) => i.complete), { timeout: 60_000, polling: 500 })
        .catch(() => console.log(`! ${page.url()}: il profilo non è arrivato`))
      await new Promise((r) => setTimeout(r, 3000))
      await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()))
      await page.evaluate(() => scrollTo(0, 0))
    },
    catture: [
      ...casa('pzk').filter((c) => !c.formato.endsWith('Tall')),
      { file: 'pzk-progetti-schermo.webp', percorso: '/#progetti', formato: 'desktop' },
      { file: 'pzk-messaggi-tavoletta.webp', percorso: '/#chat', formato: 'tablet', viewport: [820, 1093], prima: scorriA('#tabs', 12) },
      {
        file: 'pzk-casino-telefono.webp',
        percorso: '/#progetti/giochini',
        formato: 'mobile',
        prima: async (page) => {
          await page.waitForSelector('.pv.is-on', { timeout: 20_000 }).catch(() => console.log('! la scheda del casinò non si è aperta'))
          await page.evaluate(() => document.querySelector('.pv [data-go="1"]')?.click())
          await new Promise((r) => setTimeout(r, 1200))
        },
      },
    ],
  },
}

import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { responsiveImages } from './immagini.js'

const ROUTES_MODULE = '/sorgenti/modelli/percorsi.js'
const ENTRY_JS = 'sorgenti/avvio.js'
const ENTRY_CSS = 'sorgenti/principale.css'

const PAGE_CSS = [
  { entry: 'sorgenti/stili/stile.css', marker: 'data-canvas' },
  { entry: 'sorgenti/stili/aragosta.css', marker: 'data-aragosta' },
  { entry: 'sorgenti/stili/tempo.css', marker: 'data-tempo' },
  { entry: 'sorgenti/stili/visore.css', marker: 'data-viewer' },
  { entry: 'sorgenti/stili/posta.css', marker: 'data-email' },
  { entry: 'sorgenti/stili/riepilogo-5bt.css', marker: 'data-wrapped' },
]

const withPageCss = (html, href) => {
  const links = PAGE_CSS.filter((p) => html.includes(p.marker)).map((p) => `<link rel="stylesheet" href="${href(p.entry)}">`)
  return links.length ? html.replace('</head>', `${links.join('\n')}\n</head>`) : html
}

export default function sitePages() {
  let config

  return {
    name: 'site-pages',

    config(_, { isPreview }) {
      return {
        appType: isPreview ? 'mpa' : 'custom',
        build: {
          manifest: true,
          rolldownOptions: { input: { avvio: ENTRY_JS, principale: ENTRY_CSS, ...Object.fromEntries(PAGE_CSS.map((p) => [path.basename(p.entry, '.css'), p.entry])) } },
        },
      }
    },

    configResolved(resolved) {
      config = resolved
    },

    configureServer(server) {
      server.watcher.on('change', (file) => {
        const rel = path.relative(config.root, file).replaceAll('\\', '/')
        if (/^sorgenti\/(modelli|dati|disegni)\//.test(rel)) {
          server.moduleGraph.invalidateAll()
          server.ws.send({ type: 'full-reload' })
        }
      })

      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET') return next()
        const url = new URL(req.url, 'http://localhost')
        try {
          const accept = req.headers.accept || ''
          const looksLikeFile = /\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith('.html')
          if (looksLikeFile || url.pathname.startsWith('/@') || !accept.includes('text/html')) return next()

          const { renderRoute } = await server.ssrLoadModule(ROUTES_MODULE)
          const assets = { dev: true, scripts: ['/' + ENTRY_JS], styles: ['/' + ENTRY_CSS], preloadFonts: [] }
          const { html, status } = renderRoute(url.pathname, { assets })
          const out = await server.transformIndexHtml(req.url, withPageCss(html, (entry) => '/' + entry))
          res.statusCode = status
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(out)
        } catch (err) {
          server.ssrFixStacktrace(err)
          next(err)
        }
      })
    },

    async closeBundle() {
      if (config.command !== 'build') return
      const outDir = path.resolve(config.root, config.build.outDir)
      const manifest = JSON.parse(await fs.readFile(path.join(outDir, '.vite/manifest.json'), 'utf8'))

      const js = manifest[ENTRY_JS]
      const css = manifest[ENTRY_CSS]
      const assets = {
        dev: false,
        scripts: ['/' + js.file],
        styles: [...new Set([css?.file, ...(js.css || [])].filter(Boolean))].map((f) => '/' + f),
        preloadFonts: (await fs.readdir(path.join(outDir, 'assets')))
          .filter((f) => /^(hanken-grotesk-latin-wght-normal|fraunces-latin-opsz-normal).*\.woff2$/.test(f))
          .map((f) => '/assets/' + f),
      }

      const routesUrl = pathToFileURL(path.resolve(config.root, '.' + ROUTES_MODULE)).href
      const { routes, renderRoute, renderSitemap, renderRobots } = await import(routesUrl)

      const write = async (file, body) => {
        const target = path.join(outDir, file)
        await fs.mkdir(path.dirname(target), { recursive: true })
        await fs.writeFile(target, body)
      }

      const images = responsiveImages({ root: config.root, outDir, logger: config.logger })
      let count = 0
      let sheets = false
      for (const route of routes) {
        const page = withPageCss(renderRoute(route.path, { assets }).html, (entry) => '/' + manifest[entry].file)
        sheets ||= page.includes('/media/tavole/')
        await write(route.file || path.join(route.path, 'index.html'), images && !route.standalone ? await images.rewrite(page) : page)
        count++
      }
      if (!sheets) await fs.rm(path.join(outDir, 'media/tavole'), { recursive: true, force: true })
      const variants = images ? await images.flush() : null
      await write('sitemap.xml', renderSitemap())
      await write('robots.txt', renderRobots())
      const { ripulisci, controlla } = await import(pathToFileURL(path.resolve(config.root, 'strumenti/riservatezza.mjs')).href)
      await ripulisci(outDir)
      if (!controlla(outDir)) throw new Error('privacy: dati personali in dist/ (node strumenti/riservatezza.mjs dist per vederli)')
      await fs.rm(path.join(outDir, '.vite'), { recursive: true, force: true })

      config.logger.info(`\n  site-pages · ${count} pagine · sitemap.xml · robots.txt`)
      if (variants) config.logger.info(`  site-pages · immagini ridotte: ${variants.made} nuove, ${variants.cached} dalla cache`)
    },
  }
}

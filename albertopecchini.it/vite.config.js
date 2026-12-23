import { defineConfig } from 'vite'
import sitePages from './estensioni/pagine.js'
import apiDev from './estensioni/servizi-locali.js'

export default defineConfig({
  plugins: [apiDev(), sitePages()],
  build: {
    target: 'es2022',
    cssMinify: true,
    assetsInlineLimit: 0,
  },
  server: { port: 5173, strictPort: false, host: true, allowedHosts: ['.devtunnels.ms'] },
  preview: { host: true, allowedHosts: ['.devtunnels.ms'] },
})

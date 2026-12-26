import { readdirSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Elenco dei file generati: lo legge il service worker per far funzionare l'app senza rete. */
const precache = (): Plugin => ({
  name: 'precache',
  generateBundle(_, bundle) {
    const files = [...Object.keys(bundle).filter((f) => f.startsWith('assets/') && !/\.(woff|ttf)$/.test(f)), ...readdirSync('public/icons').map((f) => `icons/${f}`)]
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(files) })
  },
})

// In sviluppo (npm run dev) le chiamate /api vanno al backend locale; in Docker ci pensa nginx.
// npm run build:demo produce la versione per GitHub Pages: niente backend, i calcoli sono nel browser.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'demo' ? [precache()] : [])],
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify(mode === 'demo' ? '1' : '') },
  base: mode === 'demo' ? './' : '/',
  build: { chunkSizeWarningLimit: 900 },
  server: {
    port: 5182,
    proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: false } },
  },
}))

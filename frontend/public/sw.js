/* L'app funziona senza rete dopo la prima apertura. Attivo solo nella versione per GitHub Pages.
   - pagina: prima la rete, in mancanza la copia salvata;
   - file dello stesso sito: prima la copia salvata (i nomi cambiano a ogni versione);
   - altri siti: non intercettati. */
// Il numero va aumentato a ogni pubblicazione che cambia i file con nome fisso (icone, dati).
const CACHE = 'rosa-venti-v4'
const SHELL = ['./', 'manifest.webmanifest']

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const files = await (await fetch('precache.json', { cache: 'reload' })).json()
    await cache.addAll([...SHELL, ...files].map((f) => new Request(f, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('rosa-venti-') && key !== CACHE) await caches.delete(key)
    await self.clients.claim()
  })())
})

const save = async (request, response) => {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone())
  return response
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  const options = { ignoreVary: true }
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => save('./', r)).catch(() => caches.match('./', options)))
  } else {
    e.respondWith(caches.match(request, options).then((hit) => hit ?? fetch(request).then((r) => save(request, r))))
  }
})

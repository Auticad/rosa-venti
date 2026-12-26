import '@tabler/core/dist/css/tabler.min.css'
import 'katex/dist/katex.min.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import { DEMO } from './env'

// su GitHub Pages non c'e' un server che riporti gli indirizzi alla pagina iniziale
const Router = DEMO ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(<StrictMode><Router><App /></Router></StrictMode>)

if (DEMO && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* senza service worker serve la rete */ }) })
}

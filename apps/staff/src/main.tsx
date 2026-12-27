import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@laundrymoe/ui/styles/tokens.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      const announce = () => window.dispatchEvent(new CustomEvent('lm-update-ready', { detail: registration }))
      if (registration.waiting) announce()
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) announce()
        })
      })
    }).catch((error) => console.warn('PWA staf tidak dapat diaktifkan pada browser ini.', error))
  })
}

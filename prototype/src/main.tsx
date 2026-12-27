import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './customer.css'
import './onboarding.css'
import './address.css'
import './home.css'
import './tracking.css'
import './order-details.css'
import './cancellation.css'
import './reschedule.css'
import './support.css'
import './customer-motion.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Simpan prompt instalasi PWA agar bisa dipicu dari menu Akun
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ;(window as unknown as { __installPrompt?: Event }).__installPrompt = e
})
window.addEventListener('appinstalled', () => {
  delete (window as unknown as { __installPrompt?: Event }).__installPrompt
})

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
    }).catch((error) => console.warn('PWA tidak dapat diaktifkan pada browser ini.', error))
  })
}

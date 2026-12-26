import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { App } from './app/App'
import { isExpensesApp } from './lib/expensesApp'

// Give the standalone expenses app its own name when installed on a device
if (isExpensesApp) {
  document.title = 'Dentivo Expenses'
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', '/manifest-expenses.webmanifest')
}

// Registered here (not via vite-plugin-pwa's HTML injection) so the service
// worker only activates for the app shell (app.html), never the static
// landing page (index.html) at "/", which never loads this bundle.
registerSW({
  immediate: true,
  // Check for a new deployment every minute (and on every tab focus) so open
  // sessions pick up changes without a manual refresh. The service worker uses
  // skipWaiting + autoUpdate, which reloads the page once the update is ready.
  onRegisteredSW(_url, registration) {
    if (!registration) return
    const check = () => registration.update().catch(() => {})
    window.setInterval(check, 60 * 1000)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check()
    })
  },
})

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found. Make sure index.html has <div id="root">.')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
)

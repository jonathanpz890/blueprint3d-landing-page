import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

try {
  if (localStorage.getItem('print3d-lang') === 'en') {
    document.documentElement.lang = 'en'
    document.documentElement.dir = 'ltr'
  }
} catch {
  // Storage may be unavailable in a restricted browser.
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

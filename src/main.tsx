import '@fontsource-variable/inter/opsz.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

const appleDevice = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent)
document.documentElement.classList.add(appleDevice ? 'font-sf' : 'font-inter')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

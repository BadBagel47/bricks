import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { trackInputModality } from './ui/input-modality.ts'
import { cloudflareLink } from './net/links.ts'
import { registerOffline } from './offline/register.ts'

trackInputModality()
registerOffline()
// A Cloudflare room or lobby link (F-028) stays for the 2 Players screen, which removes its keys
// itself; anything else after # is taken out of the address.
if (location.hash && !cloudflareLink()) history.replaceState(history.state, '', `${location.pathname}${location.search}`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

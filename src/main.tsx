import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { trackInputModality } from './ui/input-modality.ts'
import { cloudflareLink, watchLinkCode } from './net/links.ts'
import { takeScreenPairing } from './screen-feed/index.tsx'
import { registerOffline } from './offline/register.ts'
import { trackViewportDip } from './ui/viewport-dip.ts'

trackInputModality()
trackViewportDip()
registerOffline()
// A Cloudflare room or lobby link (F-028) stays for the 2 Players screen, which removes its keys
// itself; so does a watch link (F-082). A screen pairing link (F-083) is stored first. Anything else
// after # is taken out of the address.
takeScreenPairing()
if (location.hash && !cloudflareLink() && !watchLinkCode()) history.replaceState(history.state, '', `${location.pathname}${location.search}`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

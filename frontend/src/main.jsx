// Contract: docs/contracts/ui.md
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createSfx } from './audio/index.js'
import { SfxProvider } from './audio/react.js'
import App from './App.jsx'
import './ui/styles.css'

const sfx = createSfx({ base: `${import.meta.env.BASE_URL}sfx/` })
if (import.meta.env.DEV) window.__sfx = sfx // dev-only handle for debugging sounds

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SfxProvider sfx={sfx}>
      <App />
    </SfxProvider>
  </StrictMode>,
)

import.meta.hot?.dispose(() => { sfx.destroy() })

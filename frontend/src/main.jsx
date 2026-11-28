// Contract: docs/contracts/ui.md
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createInput } from './input/index.js'
import { InputProvider } from './input/react.js'
import { createSfx } from './audio/index.js'
import { SfxProvider } from './audio/react.js'
import App from './App.jsx'
import './ui/styles.css'

const input = createInput({ target: window })
const sfx = createSfx()
if (import.meta.env.DEV) window.__sfx = sfx // dev-only handle for debugging sounds

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <InputProvider input={input}>
      <SfxProvider sfx={sfx}>
        <App />
      </SfxProvider>
    </InputProvider>
  </StrictMode>,
)

import.meta.hot?.dispose(() => { input.destroy(); sfx.destroy() })

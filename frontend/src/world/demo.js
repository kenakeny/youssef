// Contract: docs/contracts/world.md
// Dev-only: open /world-demo.html via `npm run dev`. Not part of the build.
// Dev-only: eyeball the world without the UI. Open /world-demo.html under `npm run dev`.
import { createInput } from '../input/index.js'
import { SECTION_IDS } from '../sections.js'
import { createWorld } from './index.js'

const canvas = document.getElementById('world')
const log = document.getElementById('log')

const input = createInput({ target: window })
const world = createWorld(canvas, input, {
  onEnter: (id) => {
    console.log('[world] onEnter', id)
    log.textContent = `onEnter(${id}) @ ${new Date().toLocaleTimeString()}`
  },
  onReady: () => console.log('[world] ready'),
})

document.getElementById('pause').addEventListener('click', () => world.pause())
document.getElementById('resume').addEventListener('click', () => world.resume())
const tp = document.getElementById('tp')
for (const id of SECTION_IDS) {
  const b = document.createElement('button')
  b.textContent = `→ ${id}`
  b.addEventListener('click', () => world.teleportTo(id))
  tp.appendChild(b)
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    world.destroy()
    input.destroy()
  })
}

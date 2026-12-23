# World contract (`frontend/src/world/`)

A small top-down pixel-art town on a `<canvas>`. Art direction: cozy 16-bit RPG village — grass with
speckles, dirt paths, trees, flowers, fences, a pond, buildings with coloured pitched roofs, windows and a
door, signposts. All drawn procedurally (no image files), crisp pixels.

## Rendering
- Internal resolution **320×180**, scaled up by the largest integer that fits the window (letterboxed),
  `imageSmoothingEnabled = false`, `image-rendering: pixelated`.
- Tile size 16 px. Map about 40×30 tiles; camera follows the player with smoothing, clamped to map edges.
- Pre-render static layers (ground, buildings) to offscreen canvases once; draw dynamic things (player,
  water shimmer, chimney smoke, NPC idle) each frame. Y-sort the player against buildings/trees.
- Fixed-timestep update at 60 Hz, render on rAF. Pausing stops updates but keeps the last frame drawn.

## Map (`world/map.js`, data only)
Six buildings, one per section id from `src/sections.js`, each with: `section`, `label`, roof colour,
footprint tiles, `door` tile. Each building hangs a name board (label in the 4×5 pixel font) over its door. Suggested: About = house, Experience = office tower / guild hall with a briefcase sign, Projects = big hall, Skills = workshop/forge,
GitHub = library/archive, Contact = post office. A start signpost near spawn shows the controls.
Solid tiles: buildings (except door), trees, water, fences.

## Player
- 4-direction sprite with a 2-frame walk cycle, facing the last move direction.
- Movement from `input.getMove()` (analog speed from stick magnitude), `run` held = 1.6× speed.
- Collision: axis-separated AABB vs solid tiles (slides along walls).
- **Mouse**: click on ground -> walk to that point (straight line, stops on collision); click on a building
  -> walk to its door, then enter. Cursor turns to a pointer over buildings.
- When the player stands on or faces a door within 1 tile, show a prompt bubble above it:
  `"<glyph(confirm, activeDevice)> Enter <label>"`. `confirm` then calls `onEnter(section)`.
- Standing near the pond shore shows `"<glyph(confirm, activeDevice)> Talk to duck"` above the pond duck;
  `confirm` (or clicking the duck/pond) cycles witty dialogue lines and unlocks an achievement on the 10th talk.
- Seven pixel coffee cups are scattered on walkable tiles around town; walking over them collects them and unlocks an achievement at 7/7.
- Day/night mode (`world.setNight(bool)`) adds a twilight veil, brighter lamp pools, and drifting fireflies.

## API (`world/index.js`)
```js
const world = createWorld(canvas, input, {
  onEnter: (sectionId) => {},     // player entered a building
  onReady: () => {},
  onStep: ({ surface, pace }) => {},
  onDuckTalk: ({ text, count, achievement }) => {},
  onCollect: ({ item, count, total, achievement }) => {},
  onAchievement: ({ id, title, description }) => {},
})
world.pause(); world.resume()     // App pauses while an overlay/menu is open
world.teleportTo(sectionId)       // fast travel: put the player outside that building's door
world.setNight(bool); world.isNight() // toggle twilight lighting + fireflies
world.destroy()                   // removes listeners, stops loop
```
- The world owns no DOM except the canvas and must not import from `ui/`.
- Handles canvas resize itself (ResizeObserver on the canvas parent).

## Tests
Vitest for pure logic only: collision/slide, door proximity, tile<->pixel helpers, map validity (every
section has exactly one reachable door, spawn not solid). Rendering is checked by running the app.

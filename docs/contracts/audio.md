# Audio contract (`frontend/src/audio/`)

Sound effects only — no music. Files are CC0 (public domain) from Kenney's "RPG Audio" and "Interface Sounds"
packs (plus "Impact Sounds" for footsteps), copied into `frontend/public/sfx/` with their license files. Credit is optional; the README gives it.

## API
```js
const sfx = createSfx()      // main.jsx, one per page, passed down with <SfxProvider sfx={sfx}>
sfx.play(name)               // -> true if a sound started; never throws
sfx.step(surface, pace)      // footstep; surface 'grass'|'dirt'|'stone', pace 1 = walk, 1.6 = run
sfx.muted / sfx.setMuted(b) / sfx.toggleMute() / sfx.subscribe(fn) -> unsubscribe
useSfx(), useMuted()         // React hooks (audio/react.js); outside a provider they are silent no-ops
```
- Web Audio; files are fetched and decoded on the first key/click/touch (browsers block audio before a
  gesture). Gamepad presses are not gestures, so a controller-only visitor hears sound after any key or click.
- Mute persists in `localStorage["portfolio.muted"]`. Default: sound on.

## Events
| name | file(s) | when |
|---|---|---|
| enter / leave | doorOpen_1 / doorClose_4 | a panel opens / closes |
| menuOpen / menuClose | bookOpen / bookClose | pause menu |
| travel | maximize_006 | fast travel from the menu (replaces menuClose + enter) |
| tab | bookFlip1–2 | L1/R1, Q/E in a tabbed panel |
| focus | tick_001 | focus moves inside an overlay (muted 250 ms after a door/book sound) |
| select | click_002 | any button or link is clicked/confirmed |

Mute toggles: HUD 🔊 button and "Sound: On/Off" in the pause menu.

## Footsteps
- The world calls `onStep({ surface, pace })` once per leg swap of the walk animation (`WALK_FRAME_T` =
  0.24 s at walking pace; legs swing at pace^0.6, so about 4 steps/s walking and 5.5 running), so the
  sound lands on the visible footfall. `world/surface.js` reads the ground under the feet: grass, dirt
  road (`#`), or plaza cobbles (`#` with path on all four sides, the same rule the renderer uses).
- Files: grass → `footstep_grass_*`, stone → `footstep_concrete_*`, dirt → `footstep_snow_*` pitched to 0.82.
- Smoothing: the surface mix eases toward the new ground (×0.55 per step), so the first steps across an
  edge play both surfaces; fade-in 4 ms (0.8 ms on stone, whose concrete taps peak in the first ms), fade-out
  by 0.34 s (no pile-up), low-pass on grass/dirt only, levels matched by measured loudness, ±5% pitch,
  ±12% gain, alternating ±0.12 stereo pan for left/right feet, quieter when the stick is half-tilted.

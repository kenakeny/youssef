# Input contract (`frontend/src/input/`)

One layer turns gamepad, keyboard and mouse into the same **actions**. Nothing outside `input/` reads
`keydown`, `navigator.getGamepads()` or gamepad button indices directly. Plain JS, no React, except `react.js`.

## Actions
| action     | meaning                         | Keyboard                    | PS controller (standard mapping)   |
|------------|---------------------------------|-----------------------------|------------------------------------|
| move       | analog vector, world walking    | WASD / arrows               | left stick (axes 0,1), D-pad       |
| up/down/left/right | discrete UI navigation  | WASD / arrows               | D-pad (12-15), left stick flick    |
| confirm    | interact / select               | Enter, Space, F             | Cross ✕ (button 0)                 |
| back       | close / cancel                  | Escape, Backspace*          | Circle ○ (button 1)                |
| menu       | open/close pause & fast travel  | M, Tab                      | Options (button 9)                 |
| tabPrev / tabNext | switch tabs inside panels | Q / E                       | L1 (4) / R1 (5)                    |
| run (held) | walk faster                     | Shift                       | Square □ (button 2) or R2 (7)      |

\* Backspace only counts as `back` when focus is not in a text input/textarea. While a text field is
focused, keyboard letters/Space/Enter/Backspace must NOT trigger actions (typing wins); Escape still does.
Gamepad always works.

Mouse is not mapped to actions; it is exposed as pointer events (below) and the world/ui decide what a
click means.

## API
```js
import { createInput } from './input'
const input = createInput({ target: window })   // starts listeners + a rAF gamepad poll

input.getMove()          // { x, y } in [-1,1], deadzone 0.2 radial, normalised so diagonal length <= 1
input.isHeld(action)     // boolean, e.g. 'run', 'confirm'
input.on(action, fn)     // fires on press edge; returns unsubscribe. fn receives { action, device, repeat }
                         // up/down/left/right auto-repeat while held: first after 350ms, then every 110ms
input.onPointer(fn)      // fn({ type: 'move'|'down'|'up'|'click', x, y, button, target }) client coords
input.activeDevice       // 'keyboard' | 'mouse' | 'gamepad'  — last device that produced input
input.onDeviceChange(fn) // returns unsubscribe
input.gamepadConnected   // boolean
input.rumble(ms, strength)  // optional haptics via gamepad.vibrationActuator; no-op if unsupported
input.destroy()
```
- `input/bindings.js` holds the tables above as data (rebinding = edit one file).
- `input/glyphs.js`: `glyph(action, device)` -> label for HUD hints, e.g. `('confirm','gamepad') -> '✕'`,
  `('confirm','keyboard') -> 'Enter'`, `('back','gamepad') -> '○'`.
- Stick-to-discrete: a stick push past 0.5 in a direction fires that direction once, then auto-repeat rules.
- Multiple gamepads: use the most recently active one.
- Gamepad connect/disconnect listeners update `gamepadConnected`.

## React glue (`input/react.js`)
```js
<InputProvider input={input}>…</InputProvider>
useInput()                         // the input instance
useInputAction(action, fn, deps, { enabled = true })
useActiveDevice()                  // re-renders on device change
```

## Tests
`frontend/src/input/*.test.js` with Vitest + jsdom: keyboard mapping, text-field suppression, deadzone and
normalisation, press-edge vs repeat timing (fake timers), device switching, glyphs. Fake the Gamepad API by
stubbing `navigator.getGamepads`. Run `npm test` in `frontend/`.

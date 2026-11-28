// Contract: docs/contracts/input.md
const KEYBOARD = {
  confirm: 'Enter',
  back: 'Esc',
  menu: 'M',
  tabPrev: 'Q',
  tabNext: 'E',
  run: 'Shift',
  up: 'W',
  down: 'S',
  left: 'A',
  right: 'D',
  move: 'WASD',
}

const GAMEPAD = {
  confirm: '✕',
  back: '○',
  menu: 'Options',
  tabPrev: 'L1',
  tabNext: 'R1',
  run: '□',
  up: '▲',
  down: '▼',
  left: '◀',
  right: '▶',
  move: 'L-stick',
}

/** glyph(action, device) */
/** Label for HUD hints. Mouse falls back to keyboard labels. */
export function glyph(action, device) {
  const table = device === 'gamepad' ? GAMEPAD : KEYBOARD
  return table[action] ?? ''
}

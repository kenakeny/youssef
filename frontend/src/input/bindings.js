// Contract: docs/contracts/input.md
// Input bindings as data. Rebinding = edit this file.
export const DIRECTIONS = ['up', 'down', 'left', 'right']

// KeyboardEvent.code (layout independent)
export const KEYBOARD = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  confirm: ['Enter', 'NumpadEnter', 'Space', 'KeyF'],
  back: ['Escape', 'Backspace'],
  menu: ['KeyM', 'Tab'],
  tabPrev: ['KeyQ'],
  tabNext: ['KeyE'],
  run: ['ShiftLeft', 'ShiftRight'],
}

// While a text field is focused only these codes act as actions.
export const TEXT_FIELD_ALLOWED = ['Escape']

// Standard gamepad mapping button indices.
export const GAMEPAD_BUTTONS = {
  confirm: [0],
  back: [1],
  run: [2, 7],
  tabPrev: [4],
  tabNext: [5],
  menu: [9],
  up: [12],
  down: [13],
  left: [14],
  right: [15],
}
export const GAMEPAD_AXES = { x: 0, y: 1 }

export const DEADZONE = 0.2
export const STICK_FLICK = 0.5
export const BUTTON_THRESHOLD = 0.5
export const REPEAT_DELAY = 350
export const REPEAT_INTERVAL = 110

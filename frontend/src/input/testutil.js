// Test helpers (not a test file).
import { vi } from 'vitest'

export const FAKE = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'Date', 'performance']

export const useFakeTimers = () => vi.useFakeTimers({ toFake: FAKE })

export function key(type, code, opts = {}, el = window) {
  el.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true, ...opts }))
}
export const down = (code, opts, el) => key('keydown', code, opts, el)
export const up = (code, opts, el) => key('keyup', code, opts, el)

export function makePad(extra = {}) {
  return {
    index: 0, connected: true, mapping: 'standard', timestamp: 1,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    ...extra,
  }
}

export function stubPads(pads) {
  Object.defineProperty(navigator, 'getGamepads', { value: () => pads, configurable: true })
}

export function unstubPads() {
  delete navigator.getGamepads
}

export const frame = () => vi.advanceTimersByTime(16)

export function collect(input, action) {
  const calls = []
  input.on(action, (e) => calls.push(e))
  return calls
}

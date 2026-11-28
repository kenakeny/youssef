// Contract: docs/contracts/ui.md
// Test helpers (not a test file).
import { render } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { InputProvider } from '../input/react.js'
import { createFocusStack, FocusProvider } from './focus.js'

export function createFakeInput(device = 'keyboard') {
  const actions = new Map()
  const pointers = new Set()
  const devices = new Set()
  const input = {
    activeDevice: device,
    gamepadConnected: false,
    on(action, fn) {
      if (!actions.has(action)) actions.set(action, new Set())
      actions.get(action).add(fn)
      return () => actions.get(action).delete(fn)
    },
    emit(action, dev = input.activeDevice) {
      for (const fn of [...(actions.get(action) ?? [])]) fn({ action, device: dev, repeat: false })
    },
    onPointer(fn) { pointers.add(fn); return () => pointers.delete(fn) },
    firePointer(ev) { for (const fn of [...pointers]) fn(ev) },
    onDeviceChange(fn) { devices.add(fn); return () => devices.delete(fn) },
    setDevice(d) { input.activeDevice = d; for (const fn of [...devices]) fn(d) },
    getMove: () => ({ x: 0, y: 0 }),
    isHeld: () => false,
    rumble: vi.fn(),
    destroy() {},
  }
  return input
}

const stacks = []
afterEach(() => { stacks.splice(0).forEach((s) => s.destroy()) })

export function renderWithInput(ui, { input = createFakeInput(), stack } = {}) {
  const s = stack ?? createFocusStack(input)
  stacks.push(s)
  const wrap = (node) => (
    <InputProvider input={input}><FocusProvider stack={s}>{node}</FocusProvider></InputProvider>
  )
  const result = render(wrap(ui))
  return { ...result, input, stack: s, rerender: (n) => result.rerender(wrap(n)) }
}

export const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  statusText: String(status),
  json: async () => body,
})

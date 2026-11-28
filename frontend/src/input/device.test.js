import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createInput } from './index.js'
import { down, frame, makePad, stubPads, unstubPads, useFakeTimers } from './testutil.js'

let input, pad
beforeEach(() => {
  useFakeTimers()
  pad = makePad()
  stubPads([pad])
  input = createInput({ target: window })
})
afterEach(() => { input.destroy(); unstubPads(); vi.useRealTimers() })

const pointer = (type, x = 5, y = 6) =>
  window.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }))

describe('active device', () => {
  it('switches keyboard -> mouse -> gamepad', () => {
    const seen = []
    input.onDeviceChange((d) => seen.push(d))
    pointer('pointermove')
    expect(input.activeDevice).toBe('mouse')
    down('KeyW')
    expect(input.activeDevice).toBe('keyboard')
    pad.buttons[0] = { pressed: true, value: 1 }
    frame()
    expect(input.activeDevice).toBe('gamepad')
    expect(seen).toEqual(['mouse', 'keyboard', 'gamepad'])
  })

  it('onDeviceChange fires only on real changes and can unsubscribe', () => {
    const fn = vi.fn()
    const off = input.onDeviceChange(fn)
    down('KeyW'); down('KeyS') // already keyboard
    expect(fn).not.toHaveBeenCalled()
    pointer('pointermove'); pointer('pointermove')
    expect(fn).toHaveBeenCalledTimes(1)
    off()
    down('KeyA')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('an idle connected pad does not steal the device', () => {
    pointer('pointermove')
    frame(); frame()
    expect(input.activeDevice).toBe('mouse')
  })
})

describe('pointer events', () => {
  it('onPointer receives type and client coords', () => {
    const events = []
    input.onPointer((e) => events.push(e))
    pointer('pointermove', 10, 20)
    pointer('pointerdown'); pointer('pointerup'); pointer('click')
    expect(events[0]).toMatchObject({ type: 'move', x: 10, y: 20 })
    expect(events.map((e) => e.type)).toEqual(['move', 'down', 'up', 'click'])
  })
})

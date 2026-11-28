import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createInput } from './index.js'
import { collect, frame, makePad, stubPads, unstubPads, useFakeTimers } from './testutil.js'

let input, pad, pads
beforeEach(() => {
  useFakeTimers()
  pad = makePad()
  pads = [pad]
  stubPads(pads)
  input = createInput({ target: window })
})
afterEach(() => { input.destroy(); unstubPads(); vi.useRealTimers() })

const press = (i, on = true) => { pad.buttons[i] = { pressed: on, value: on ? 1 : 0 } }

describe('stick', () => {
  it('inside the deadzone is zero', () => {
    pad.axes[0] = 0.1; pad.axes[1] = 0.1
    frame()
    expect(input.getMove()).toEqual({ x: 0, y: 0 })
  })

  it('full diagonal has length <= 1', () => {
    pad.axes[0] = 1; pad.axes[1] = 1
    frame()
    const { x, y } = input.getMove()
    expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.0001)
    expect(x).toBeGreaterThan(0)
  })

  it('partial push is rescaled past the deadzone', () => {
    pad.axes[0] = 0.6
    frame()
    const { x } = input.getMove()
    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(0.6)
  })
})

describe('buttons and discrete directions', () => {
  it('confirm fires once on the press edge', () => {
    const calls = collect(input, 'confirm')
    press(0)
    frame(); frame(); frame()
    expect(calls).toEqual([{ action: 'confirm', device: 'gamepad', repeat: false }])
    press(0, false); frame()
    press(0); frame()
    expect(calls).toHaveLength(2)
  })

  it('isHeld reflects gamepad buttons (run on R2)', () => {
    press(7); frame()
    expect(input.isHeld('run')).toBe(true)
    press(7, false); frame()
    expect(input.isHeld('run')).toBe(false)
  })

  it('D-pad down fires once then repeats', () => {
    const calls = collect(input, 'down')
    press(13)
    frame()
    expect(calls).toHaveLength(1)
    vi.advanceTimersByTime(400)
    expect(calls.length).toBeGreaterThan(1)
    expect(calls[1].repeat).toBe(true)
  })

  it('stick flick down fires once then repeats, and stops on release', () => {
    const calls = collect(input, 'down')
    pad.axes[1] = 0.8
    frame(); frame()
    expect(calls).toHaveLength(1)
    vi.advanceTimersByTime(400)
    expect(calls.length).toBeGreaterThan(1)
    pad.axes[1] = 0
    frame()
    const n = calls.length
    vi.advanceTimersByTime(1000)
    expect(calls).toHaveLength(n)
  })

  it('D-pad contributes to getMove', () => {
    press(15); frame()
    expect(input.getMove()).toEqual({ x: 1, y: 0 })
  })
})

describe('multiple pads and connection', () => {
  it('uses the most recently active pad', () => {
    const second = makePad({ index: 1, timestamp: 5 })
    pad.timestamp = 2
    pads.push(second)
    const calls = collect(input, 'confirm')
    press(0) // only on the older pad
    frame()
    expect(calls).toHaveLength(0)
    second.buttons[0] = { pressed: true, value: 1 }
    second.timestamp = 6
    frame()
    expect(calls).toHaveLength(1)
  })

  it('tracks connect/disconnect', () => {
    frame()
    expect(input.gamepadConnected).toBe(true)
    pads.length = 0
    window.dispatchEvent(new Event('gamepaddisconnected'))
    expect(input.gamepadConnected).toBe(false)
    pads.push(pad)
    window.dispatchEvent(new Event('gamepadconnected'))
    expect(input.gamepadConnected).toBe(true)
  })

  it('works with no getGamepads support', () => {
    unstubPads()
    frame()
    expect(input.gamepadConnected).toBe(false)
  })
})

describe('rumble', () => {
  it('is a no-op without an actuator', () => {
    frame()
    expect(() => input.rumble(100, 1)).not.toThrow()
  })

  it('calls playEffect with clamped strength', () => {
    const playEffect = vi.fn(() => Promise.resolve())
    pad.vibrationActuator = { playEffect }
    frame()
    input.rumble(120, 3)
    expect(playEffect).toHaveBeenCalledWith('dual-rumble', { duration: 120, strongMagnitude: 1, weakMagnitude: 1 })
  })
})

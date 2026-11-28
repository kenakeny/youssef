import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createInput } from './index.js'
import { down, up, collect, useFakeTimers } from './testutil.js'

let input
beforeEach(() => { useFakeTimers(); input = createInput({ target: window }) })
afterEach(() => { input.destroy(); vi.useRealTimers() })

describe('direction auto-repeat', () => {
  it('first after 350ms, then every 110ms, stops on keyup', () => {
    const calls = collect(input, 'down')
    down('ArrowDown')
    expect(calls).toHaveLength(1)
    vi.advanceTimersByTime(349)
    expect(calls).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(calls).toHaveLength(2)
    vi.advanceTimersByTime(110)
    expect(calls).toHaveLength(3)
    up('ArrowDown')
    vi.advanceTimersByTime(1000)
    expect(calls).toHaveLength(3)
  })

  it('only the first event has repeat:false', () => {
    const calls = collect(input, 'down')
    down('ArrowDown')
    vi.advanceTimersByTime(600)
    expect(calls.map((c) => c.repeat)).toEqual([false, true, true, true])
  })

  it('confirm never repeats', () => {
    const calls = collect(input, 'confirm')
    down('Enter')
    vi.advanceTimersByTime(2000)
    expect(calls).toHaveLength(1)
  })

  it('W and ArrowUp together do not double fire; releasing one keeps repeating', () => {
    const calls = collect(input, 'up')
    down('KeyW'); down('ArrowUp')
    expect(calls).toHaveLength(1)
    up('KeyW')
    vi.advanceTimersByTime(350)
    expect(calls).toHaveLength(2)
  })

  it('window blur stops repeats', () => {
    const calls = collect(input, 'down')
    down('ArrowDown')
    window.dispatchEvent(new Event('blur'))
    vi.advanceTimersByTime(1000)
    expect(calls).toHaveLength(1)
    expect(input.getMove()).toEqual({ x: 0, y: 0 })
  })
})

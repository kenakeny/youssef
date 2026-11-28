import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { createInput } from './index.js'
import { down, up, collect } from './testutil.js'

let input
beforeEach(() => { input = createInput({ target: window }) })
afterEach(() => input.destroy())

describe('keyboard mapping', () => {
  const cases = [
    ['KeyW', 'up'], ['ArrowUp', 'up'], ['KeyS', 'down'], ['ArrowLeft', 'left'], ['KeyD', 'right'],
    ['Enter', 'confirm'], ['Space', 'confirm'], ['KeyF', 'confirm'],
    ['Escape', 'back'], ['Backspace', 'back'],
    ['KeyM', 'menu'], ['Tab', 'menu'], ['KeyQ', 'tabPrev'], ['KeyE', 'tabNext'],
  ]
  it.each(cases)('%s fires %s', (code, action) => {
    const calls = collect(input, action)
    down(code)
    up(code)
    expect(calls).toEqual([{ action, device: 'keyboard', repeat: false }])
  })

  it('isHeld(run) follows Shift', () => {
    expect(input.isHeld('run')).toBe(false)
    down('ShiftLeft')
    expect(input.isHeld('run')).toBe(true)
    up('ShiftLeft')
    expect(input.isHeld('run')).toBe(false)
  })

  it('W+D gives a normalised diagonal', () => {
    down('KeyW'); down('KeyD')
    const { x, y } = input.getMove()
    expect(x).toBeCloseTo(0.7071, 3)
    expect(y).toBeCloseTo(-0.7071, 3)
  })

  it('opposite keys cancel to zero (no -0)', () => {
    down('KeyA'); down('KeyD')
    expect(Object.is(input.getMove().x, 0)).toBe(true)
  })

  it('ignores browser key repeat', () => {
    const calls = collect(input, 'confirm')
    down('Enter'); down('Enter', { repeat: true }); down('Enter', { repeat: true })
    expect(calls).toHaveLength(1)
  })

  it('ignores keys with Ctrl/Meta/Alt', () => {
    const calls = collect(input, 'tabNext')
    down('KeyE', { ctrlKey: true })
    expect(calls).toHaveLength(0)
  })

  it('unsubscribe works', () => {
    const calls = []
    const off = input.on('confirm', (e) => calls.push(e))
    down('Enter'); up('Enter')
    off()
    down('Enter')
    expect(calls).toHaveLength(1)
  })

  it('a throwing listener does not break others', () => {
    input.on('confirm', () => { throw new Error('boom') })
    const calls = collect(input, 'confirm')
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    down('Enter')
    spy.mockRestore()
    expect(calls).toHaveLength(1)
  })
})

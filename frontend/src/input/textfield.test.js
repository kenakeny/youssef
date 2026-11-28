import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { createInput } from './index.js'
import { down, collect } from './testutil.js'

let input, field
beforeEach(() => {
  input = createInput({ target: window })
  field = document.createElement('input')
  document.body.appendChild(field)
  field.focus()
})
afterEach(() => { input.destroy(); field.remove() })

describe('text field suppression', () => {
  it('typing keys fire nothing while an input is focused', () => {
    const all = ['confirm', 'back', 'up'].map((a) => collect(input, a))
    for (const code of ['KeyF', 'Space', 'Enter', 'Backspace', 'KeyW']) down(code, {}, field)
    expect(all.flat()).toHaveLength(0)
  })

  it('Escape still fires back', () => {
    const calls = collect(input, 'back')
    down('Escape', {}, field)
    expect(calls).toHaveLength(1)
  })

  it('Backspace fires back when focus is on body', () => {
    const calls = collect(input, 'back')
    down('Backspace', {}, document.body)
    expect(calls).toHaveLength(1)
  })

  it('does not preventDefault typing in a field', () => {
    const e = new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true, cancelable: true })
    field.dispatchEvent(e)
    expect(e.defaultPrevented).toBe(false)
  })
})

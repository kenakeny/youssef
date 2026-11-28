// Contract: docs/contracts/ui.md
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFocusStack, pickNext } from './focus.js'
import { createFakeInput } from './testutil.jsx'

const R = (left, top, width = 100, height = 40) => ({ left, top, width, height })
const c = (name, rect) => ({ el: name, rect })

describe('pickNext', () => {
  const from = R(200, 200)
  it('picks the aligned item over a closer off-axis one', () => {
    const aligned = c('aligned', R(200, 400))
    const off = c('off', R(420, 260))
    expect(pickNext(from, [off, aligned], 'down').el).toBe('aligned')
  })
  it('ignores items behind, and returns null when nothing qualifies', () => {
    expect(pickNext(from, [c('behind', R(200, 100))], 'down')).toBeNull()
    expect(pickNext(from, [c('wide', R(900, 230))], 'down')).toBeNull()
  })
  it('works in all four directions', () => {
    const items = [c('u', R(200, 100)), c('d', R(200, 300)), c('l', R(50, 200)), c('r', R(350, 200))]
    expect(pickNext(from, items, 'up').el).toBe('u')
    expect(pickNext(from, items, 'down').el).toBe('d')
    expect(pickNext(from, items, 'left').el).toBe('l')
    expect(pickNext(from, items, 'right').el).toBe('r')
  })
  it('reaches a wide card below a small item', () => {
    expect(pickNext(R(20, 0, 60, 30), [c('card', R(0, 60, 800, 80))], 'down').el).toBe('card')
  })
})

describe('createFocusStack', () => {
  afterEach(() => { document.body.innerHTML = '' })

  function mk(html) {
    const root = document.createElement('div')
    root.innerHTML = html
    document.body.appendChild(root)
    return root
  }
  const place = (el, left, top) => { el.getBoundingClientRect = () => ({ left, top, width: 100, height: 40, right: left + 100, bottom: top + 40 }) }
  const tick = () => Promise.resolve()

  it('sends back only to the top layer', () => {
    const input = createFakeInput()
    const stack = createFocusStack(input)
    const a = vi.fn(); const b = vi.fn()
    stack.push({ root: mk('<button data-focusable>x</button>'), onBack: a })
    stack.push({ root: mk('<button data-focusable>y</button>'), onBack: b })
    input.emit('back')
    expect(b).toHaveBeenCalledTimes(1)
    expect(a).not.toHaveBeenCalled()
    stack.destroy()
  })

  it('moves focus spatially and confirm clicks the focused element', async () => {
    const input = createFakeInput()
    const stack = createFocusStack(input)
    const root = mk('<button data-focusable id="a">a</button><button data-focusable id="b">b</button>')
    const [a, b] = root.querySelectorAll('button')
    place(a, 0, 0); place(b, 0, 100)
    const click = vi.fn(); b.addEventListener('click', click)
    stack.push({ root })
    await tick()
    expect(document.activeElement).toBe(a)
    input.emit('down')
    expect(document.activeElement).toBe(b)
    input.emit('confirm')
    expect(click).toHaveBeenCalledTimes(1)
    stack.destroy()
  })

  it('confirm on a data-field wrapper focuses its input; back returns to the wrapper without onBack', async () => {
    const input = createFakeInput()
    const stack = createFocusStack(input)
    const onBack = vi.fn()
    const root = mk('<label data-focusable data-field tabindex="-1">Name<input /></label>')
    const label = root.querySelector('label')
    stack.push({ root, onBack })
    await tick()
    expect(document.activeElement).toBe(label)
    input.emit('confirm')
    expect(document.activeElement).toBe(root.querySelector('input'))
    input.emit('back')
    expect(document.activeElement).toBe(label)
    expect(onBack).not.toHaveBeenCalled()
    input.emit('back')
    expect(onBack).toHaveBeenCalledTimes(1)
    stack.destroy()
  })

  it('pop restores the previous focus', async () => {
    const input = createFakeInput()
    const stack = createFocusStack(input)
    const outer = mk('<button id="outer">o</button>').querySelector('button')
    outer.focus()
    const layer = { root: mk('<button data-focusable>in</button>') }
    stack.push(layer)
    await tick()
    expect(document.activeElement).not.toBe(outer)
    stack.pop(layer)
    expect(document.activeElement).toBe(outer)
    stack.destroy()
  })

  it('hover focuses the focusable under the pointer, but only when the pointer actually moved', async () => {
    const input = createFakeInput()
    const stack = createFocusStack(input)
    const root = mk('<button data-focusable>a</button><button data-focusable>b</button>')
    const [a, b] = root.querySelectorAll('button')
    stack.push({ root })
    await tick()
    input.firePointer({ type: 'move', x: 5, y: 5, target: b })
    expect(document.activeElement).toBe(b)
    a.focus()
    input.firePointer({ type: 'move', x: 5, y: 5, target: b }) // same coords: ignored
    expect(document.activeElement).toBe(a)
    stack.destroy()
  })
})

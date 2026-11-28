import React from 'react'
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import { createInput } from './index.js'
import { InputProvider, useInput, useInputAction, useActiveDevice } from './react.js'
import { down } from './testutil.js'

const h = React.createElement
let input
beforeEach(() => { input = createInput({ target: window }) })
afterEach(() => { cleanup(); input.destroy() })

const wrap = (child) => h(InputProvider, { input }, child)

describe('react glue', () => {
  it('useActiveDevice re-renders on device change', () => {
    function Probe() { return h('span', { 'data-testid': 'd' }, useActiveDevice()) }
    const { getByTestId } = render(wrap(h(Probe)))
    expect(getByTestId('d').textContent).toBe('keyboard')
    act(() => { window.dispatchEvent(new MouseEvent('pointermove', { bubbles: true })) })
    expect(getByTestId('d').textContent).toBe('mouse')
  })

  it('useInputAction fires, uses the latest callback, and stops after unmount', () => {
    const fn = vi.fn()
    function Probe({ tag }) { useInputAction('confirm', () => fn(tag)); return null }
    const { rerender, unmount } = render(wrap(h(Probe, { tag: 'a' })))
    rerender(wrap(h(Probe, { tag: 'b' })))
    down('Enter')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('b')
    unmount()
    down('Space')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('enabled:false does not subscribe', () => {
    const fn = vi.fn()
    function Probe() { useInputAction('confirm', fn, [], { enabled: false }); return null }
    render(wrap(h(Probe)))
    down('Enter')
    expect(fn).not.toHaveBeenCalled()
  })

  it('useInput outside a provider throws', () => {
    function Probe() { useInput(); return null }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(h(Probe))).toThrow('useInput must be used inside <InputProvider>')
    spy.mockRestore()
  })
})

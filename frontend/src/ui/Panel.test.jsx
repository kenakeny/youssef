// Contract: docs/contracts/ui.md
import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Panel from './Panel.jsx'
import { createFakeInput, renderWithInput } from './testutil.jsx'

const TABS = [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }, { id: 'c', label: 'Gamma' }]

function Harness({ onClose }) {
  const [tab, setTab] = useState('a')
  return (
    <Panel id="t" title="Test" tabs={TABS} tab={tab} onTab={setTab} onClose={onClose}>
      <p>Showing {tab}</p>
    </Panel>
  )
}

describe('Panel', () => {
  it('closes on the back action', async () => {
    const onClose = vi.fn()
    const { input } = renderWithInput(<Panel id="t" title="Test" onClose={onClose}><p>hi</p></Panel>)
    await act(async () => {})
    input.emit('back')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes from the close button and from a backdrop mousedown, not from a body mousedown', async () => {
    const onClose = vi.fn()
    const { container } = renderWithInput(<Panel id="t" title="Test" onClose={onClose}><p>hi</p></Panel>)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.mouseDown(screen.getByText('hi'))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.mouseDown(container.querySelector('.overlay'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('cycles tabs with tabNext / tabPrev, wrapping around', async () => {
    const { input } = renderWithInput(<Harness onClose={() => {}} />)
    await act(async () => {})
    expect(screen.getByText('Showing a')).toBeTruthy()
    act(() => input.emit('tabNext')); expect(screen.getByText('Showing b')).toBeTruthy()
    act(() => input.emit('tabNext')); act(() => input.emit('tabNext'))
    expect(screen.getByText('Showing a')).toBeTruthy()
    act(() => input.emit('tabPrev')); expect(screen.getByText('Showing c')).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Gamma' }).getAttribute('aria-selected')).toBe('true')
  })

  it('labels the close button with the active device glyph', () => {
    const input = createFakeInput('gamepad')
    const { container } = renderWithInput(<Panel id="t" title="Test" onClose={() => {}}>x</Panel>, { input })
    expect(container.querySelector('.btn-close').textContent).toContain('○')
  })
})

// Contract: docs/contracts/ui.md
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HUD from './HUD.jsx'
import { createFakeInput, jsonResponse, renderWithInput } from './testutil.jsx'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ name: 'Ada', title: 'Engineer' })))
})
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('HUD', () => {
  it('shows keyboard hints, then gamepad glyphs after a device switch', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {}))) // profile never resolves: no async state update
    const input = createFakeInput('keyboard')
    const { container } = renderWithInput(<HUD mode="world" />, { input })
    const hints = () => container.querySelector('.hud-hints').textContent
    expect(hints()).toContain('Enter')
    act(() => input.setDevice('gamepad'))
    expect(hints()).toContain('✕')
    expect(hints()).not.toContain('Enter')
  })

  it('shows owner name once the profile loads, and nothing on failure', async () => {
    renderWithInput(<HUD mode="world" />)
    expect(await screen.findByText('Ada')).toBeTruthy()
  })

  it('stays silent when the profile request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    const { container } = renderWithInput(<HUD mode="world" />)
    await act(async () => {})
    expect(container.querySelector('[role=alert]')).toBeNull()
  })

  it('toasts when a controller connects', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    vi.useFakeTimers()
    const input = createFakeInput()
    renderWithInput(<HUD mode="world" />, { input })
    expect(screen.queryByText(/Controller connected/)).toBeNull()
    input.gamepadConnected = true
    act(() => { vi.advanceTimersByTime(500) })
    expect(screen.getByText(/Controller connected/)).toBeTruthy()
    act(() => { vi.advanceTimersByTime(3100) })
    expect(screen.queryByText(/Controller connected/)).toBeNull()
  })
})

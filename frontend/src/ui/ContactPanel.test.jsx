// Contract: docs/contracts/ui.md
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ContactPanel from './ContactPanel.jsx'
import { jsonResponse, renderWithInput } from './testutil.jsx'

const PROFILE = {
  name: 'Youssef Abdelazim',
  email: 'me@example.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/kenakeny', icon: 'github' },
    { label: 'LinkedIn', url: 'https://linkedin.com/in/someone', icon: 'linkedin' },
    { label: 'Email', url: 'mailto:me@example.com', icon: 'mail' },
  ],
}

beforeEach(() => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(PROFILE))))
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

const open = async () => {
  renderWithInput(<ContactPanel onClose={() => {}} />)
  await screen.findByText('me@example.com')
}

describe('ContactPanel', () => {
  it('shows email, GitHub handle and LinkedIn from the profile', async () => {
    await open()
    expect(screen.getByText('@kenakeny')).toBeTruthy()
    const links = screen.getAllByRole('link', { name: 'Open profile' })
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      'https://github.com/kenakeny', 'https://linkedin.com/in/someone',
    ])
    links.forEach((a) => expect(a.getAttribute('target')).toBe('_blank'))
    expect(screen.queryByRole('link', { name: 'Email' })).toBeNull()
  })

  it('Send email is a mailto link', async () => {
    await open()
    expect(screen.getByRole('link', { name: 'Send email' }).getAttribute('href')).toBe('mailto:me@example.com')
  })

  it('Copy writes to the clipboard and shows Copied! for ~1.5s', async () => {
    await open()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.useFakeTimers()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy' })) })
    expect(writeText).toHaveBeenCalledWith('me@example.com')
    expect(screen.getByText('Copied!')).toBeTruthy()
    act(() => { vi.advanceTimersByTime(1600) })
    expect(screen.queryByText('Copied!')).toBeNull()
  })

  it('falls back to selecting the address when the clipboard fails', async () => {
    await open()
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy' })) })
    expect(screen.queryByText('Copied!')).toBeNull()
    expect(window.getSelection().toString()).toBe('me@example.com')
  })

  it('shows an error with retry when the profile fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('x')))
    renderWithInput(<ContactPanel onClose={() => {}} />)
    await screen.findByText(/network error/i)
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
  })
})

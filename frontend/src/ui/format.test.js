// Contract: docs/contracts/ui.md
import { describe, expect, it } from 'vitest'
import { formatEducationEnd, formatMonth, formatRange, timeAgo } from './format.js'

describe('format', () => {
  it('formats months without timezone drift', () => {
    expect(formatMonth('2026-07')).toBe('Jul 2026')
    expect(formatMonth('2026-01')).toBe('Jan 2026')
  })
  it('formats ranges', () => {
    expect(formatRange('2026-07', '2026-08')).toBe('Jul 2026 – Aug 2026')
    expect(formatRange('2026-08', '2026-08')).toBe('Aug 2026')
    expect(formatRange('2026-07', null)).toBe('Jul 2026 – Present')
  })
  it('formats education end', () => {
    expect(formatEducationEnd('2027-06', true)).toBe('Expected Jun 2027')
    expect(formatEducationEnd('2027-06', false)).toBe('Jun 2027')
  })
  it('formats relative time', () => {
    const now = Date.parse('2026-11-24T00:00:00Z')
    expect(timeAgo('2026-11-21T00:00:00Z', now)).toBe('updated 3 days ago')
    expect(timeAgo('2026-11-23T23:59:50Z', now)).toBe('updated just now')
    expect(timeAgo('garbage', now)).toBe('')
  })
})

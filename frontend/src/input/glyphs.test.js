import { describe, it, expect } from 'vitest'
import { glyph } from './glyphs.js'

describe('glyph', () => {
  it('matches the contract examples', () => {
    expect(glyph('confirm', 'gamepad')).toBe('✕')
    expect(glyph('confirm', 'keyboard')).toBe('Enter')
    expect(glyph('back', 'gamepad')).toBe('○')
  })
  it('mouse uses keyboard labels', () => {
    expect(glyph('back', 'mouse')).toBe(glyph('back', 'keyboard'))
  })
  it('unknown action is empty', () => {
    expect(glyph('nope', 'gamepad')).toBe('')
  })
})

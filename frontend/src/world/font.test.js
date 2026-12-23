import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { glyph } from '../input/glyphs.js'
import { bubbleLayout } from './bubble.js'
import { measureText, drawText, glyphWidth } from './font.js'
import { PALETTE, ROOFS } from './palette.js'

function stubCtx() {
  const rects = []
  return { rects, fillStyle: null, fillRect: (x, y, w, h) => rects.push([x, y, w, h]) }
}

describe('bitmap font', () => {
  it('measures strings with a 1 px gap and treats lowercase as uppercase', () => {
    expect(measureText('')).toBe(0)
    expect(measureText('A')).toBe(glyphWidth('A'))
    expect(measureText('AB')).toBe(glyphWidth('A') + 1 + glyphWidth('B'))
    expect(measureText('enter')).toBe(measureText('ENTER'))
  })

  it('has glyphs for every key label the input layer can produce', () => {
    for (const device of ['keyboard', 'gamepad']) {
      for (const action of ['confirm', 'back', 'menu', 'run', 'move', 'up', 'down', 'left', 'right', 'tabPrev', 'tabNext']) {
        const label = glyph(action, device)
        const ctx = stubCtx()
        drawText(ctx, label, 0, 0, '#000')
        expect(ctx.rects.length, `${device}/${action} -> "${label}"`).toBeGreaterThan(0)
        // an unknown character renders as a hollow box, which is 4 wide; make sure no label relies on it
        for (const ch of label) expect(glyphWidth(ch)).toBeGreaterThan(0)
      }
    }
  })

  it('draws pixels inside the glyph box and returns the drawn width', () => {
    const ctx = stubCtx()
    const w = drawText(ctx, 'HI', 10, 20, '#fff')
    expect(w).toBe(measureText('HI'))
    for (const [x, y, rw, rh] of ctx.rects) {
      expect(x).toBeGreaterThanOrEqual(10)
      expect(x + rw).toBeLessThanOrEqual(10 + w)
      expect(y).toBeGreaterThanOrEqual(20)
      expect(y + rh).toBeLessThanOrEqual(25)
    }
  })

  it('draws unknown characters as a box instead of throwing', () => {
    const ctx = stubCtx()
    expect(() => drawText(ctx, '☃', 0, 0, '#fff')).not.toThrow()
    expect(ctx.rects.length).toBeGreaterThan(0)
  })

  it('supports $ for currency text without falling back to the unknown box', () => {
    const dollar = stubCtx()
    const unknown = stubCtx()
    drawText(dollar, '$', 0, 0, '#fff')
    drawText(unknown, '☃', 0, 0, '#fff')
    expect(dollar.rects).not.toEqual(unknown.rects)
  })
})

describe('bubble layout', () => {
  it('sizes a one-line prompt from the key cap and the text', () => {
    const l = bubbleLayout([{ key: 'ENTER', text: 'Enter About' }])
    expect(l.keyW).toBe(measureText('ENTER') + 4)
    expect(l.w).toBe(6 + l.keyW + l.gap + measureText('Enter About'))
    expect(l.h).toBe(11)
  })
  it('grows by 8 px per extra line and aligns text after the widest key', () => {
    const l = bubbleLayout([{ key: 'L-STICK', text: 'Move' }, { key: 'M', text: 'Menu' }])
    expect(l.h).toBe(19)
    expect(l.keyW).toBe(measureText('L-STICK') + 4)
  })
})

describe('palette', () => {
  it('only contains hex colours and roof pairs reference them', () => {
    for (const v of Object.values(PALETTE)) expect(v).toMatch(/^#[0-9a-f]{6}$/i)
    for (const [l, d] of Object.values(ROOFS)) {
      expect(Object.values(PALETTE)).toContain(l)
      expect(Object.values(PALETTE)).toContain(d)
    }
  })

  it('is the only place colours are written (no hex literals in drawing code)', () => {
    const files = ['tiles', 'sprites', 'bubble', 'index', 'util', 'camera', 'loop', 'physics', 'duck', 'collectibles']
    for (const f of files) {
      const src = readFileSync(resolve(process.cwd(), 'src/world', `${f}.js`), 'utf8') // vitest runs from frontend/
      expect(src, `${f}.js`).not.toMatch(/#[0-9a-fA-F]{6}\b/)
      expect(src, `${f}.js`).not.toMatch(/rgba?\(/)
    }
  })
})

import { describe, expect, it } from 'vitest'
import {
  createDuckDialogue, DUCK_ACHIEVEMENT, DUCK_LINES, DUCK_TENTH_LINE,
  isNearPond, isDuckHit, pondShoreTile,
} from './duck.js'
import { measureText } from './font.js'
import { wrapText } from './bubble.js'
import { MAP, TILE } from './map.js'
import { buildSolidGrid, feetOfTile, findPath, isSolid } from './physics.js'
import { duckPosition } from './tiles.js'

describe('pond duck dialogue', () => {
  it('cycles without repeats for interactions 1-9 and unlocks the achievement on the 10th', () => {
    const duck = createDuckDialogue({ random: () => 0.42 })
    const seen = new Set()
    for (let i = 1; i <= 9; i++) {
      const res = duck.next()
      expect(res.count).toBe(i)
      expect(res.achievement).toBeNull()
      expect(DUCK_LINES).toContain(res.text)
      expect(seen.has(res.text)).toBe(false)
      seen.add(res.text)
    }

    const tenth = duck.next()
    expect(tenth.count).toBe(10)
    expect(tenth.text).toBe(DUCK_TENTH_LINE)
    expect(tenth.achievement).toEqual(DUCK_ACHIEVEMENT)

    // Subsequent talks keep going without re-unlocking the achievement
    const eleventh = duck.next()
    expect(eleventh.count).toBe(11)
    expect(eleventh.achievement).toBeNull()
    expect(DUCK_LINES).toContain(eleventh.text)
  })

  it('wraps every duck line to fit comfortably inside the 320 px viewport', () => {
    for (const line of [...DUCK_LINES, DUCK_TENTH_LINE]) {
      const wrapped = wrapText(line, 175)
      expect(wrapped.length).toBeGreaterThan(0)
      for (const row of wrapped) {
        expect(measureText(row), `"${row}"`).toBeLessThanOrEqual(175)
      }
    }
  })

  it('detects pond proximity, duck hits, and finds a reachable shore tile', () => {
    const grid = buildSolidGrid(MAP)
    const shore = pondShoreTile(grid, MAP, MAP.spawn)
    expect(shore).not.toBeNull()
    expect(isSolid(grid, shore.x, shore.y)).toBe(false)
    expect(findPath(grid, MAP.spawn, shore)).not.toBeNull()

    expect(isNearPond(feetOfTile(shore.x, shore.y), MAP)).toBe(true)
    expect(isNearPond(feetOfTile(MAP.spawn.x, MAP.spawn.y), MAP)).toBe(false)

    const pos = duckPosition(MAP.pond, 0)
    expect(isDuckHit(pos.x, pos.y, pos, MAP)).toBe(true)
    expect(isDuckHit(MAP.spawn.x * TILE, MAP.spawn.y * TILE, pos, MAP)).toBe(false)
  })
})

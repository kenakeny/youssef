import { describe, it, expect } from 'vitest'
import { SECTION_IDS } from '../sections.js'
import { MAP, MAP_W, MAP_H, LEGAL_CHARS } from './map.js'
import { ROOFS } from './palette.js'
import { buildSolidGrid, isSolid, findPath, doorApproach, validateMap } from './physics.js'

describe('map data', () => {
  it('is 40x30 and uses only legal characters', () => {
    expect(MAP.ground.length).toBe(MAP_H)
    MAP.ground.forEach((row, y) => {
      expect(row.length, `row ${y}`).toBe(MAP_W)
      for (const c of row) expect(LEGAL_CHARS.includes(c), `row ${y} char ${c}`).toBe(true)
    })
  })

  it('has one building per section id, each exactly once', () => {
    const ids = MAP.buildings.map((b) => b.section)
    expect([...ids].sort()).toEqual([...SECTION_IDS].sort())
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every building a label, a known roof colour and a door on its bottom row', () => {
    for (const b of MAP.buildings) {
      expect(b.label.length).toBeGreaterThan(0)
      expect(ROOFS[b.roof]).toBeDefined()
      expect(b.door.y).toBe(b.y + b.h - 1)
      expect(b.door.x).toBeGreaterThanOrEqual(b.x)
      expect(b.door.x).toBeLessThan(b.x + b.w)
    }
  })

  it('keeps the player in: the outer ring is solid', () => {
    const g = buildSolidGrid(MAP)
    for (let x = 0; x < MAP_W; x++) {
      expect(isSolid(g, x, 0)).toBe(true)
      expect(isSolid(g, x, MAP_H - 1)).toBe(true)
    }
    for (let y = 0; y < MAP_H; y++) {
      expect(isSolid(g, 0, y)).toBe(true)
      expect(isSolid(g, MAP_W - 1, y)).toBe(true)
    }
  })

  it('spawn is walkable and every door and approach is reachable from it', () => {
    const g = buildSolidGrid(MAP)
    expect(isSolid(g, MAP.spawn.x, MAP.spawn.y)).toBe(false)
    for (const b of MAP.buildings) {
      const a = doorApproach(b)
      expect(isSolid(g, b.door.x, b.door.y), `${b.section} door`).toBe(false)
      expect(isSolid(g, a.x, a.y), `${b.section} approach`).toBe(false)
      expect(findPath(g, MAP.spawn, a), `${b.section} approach reachable`).not.toBeNull()
      expect(findPath(g, MAP.spawn, b.door), `${b.section} door reachable`).not.toBeNull()
    }
  })

  it('has no overlapping buildings and none on water / trees', () => {
    const seen = new Map()
    for (const b of MAP.buildings) {
      for (let y = b.y; y < b.y + b.h; y++) {
        for (let x = b.x; x < b.x + b.w; x++) {
          expect(seen.has(`${x},${y}`), `${b.section} overlaps at ${x},${y}`).toBe(false)
          seen.set(`${x},${y}`, b.section)
          expect('T~fLSs'.includes(MAP.ground[y][x])).toBe(false)
        }
      }
    }
  })

  it('validateMap finds nothing wrong', () => {
    expect(validateMap(MAP)).toEqual([])
  })
})

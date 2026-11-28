import { describe, it, expect } from 'vitest'
import { MAP } from './map.js'
import {
  pxToTile, tileToPx, tileCenter, feetOfTile, tileOfFeet, buildSolidGrid, isSolid,
  moveAndSlide, findDoorNear, findPath, facingVec, doorApproach, validateMap, PLAYER_BOX,
} from './physics.js'

/** Tiny map from ASCII rows; no buildings. */
const mini = (rows) => ({ w: rows[0].length, h: rows.length, ground: rows, buildings: [] })

describe('tile <-> pixel helpers', () => {
  it('converts px to tiles with floor semantics', () => {
    expect(pxToTile(0)).toBe(0)
    expect(pxToTile(15.99)).toBe(0)
    expect(pxToTile(16)).toBe(1)
    expect(pxToTile(-0.5)).toBe(-1)
  })
  it('round-trips tiles', () => {
    for (const t of [0, 1, 7, 39]) expect(pxToTile(tileToPx(t))).toBe(t)
    expect(tileCenter(2, 1)).toEqual({ x: 40, y: 24 })
  })
  it('feetOfTile and tileOfFeet agree', () => {
    for (const [x, y] of [[0, 0], [5, 7], [39, 29]]) {
      const f = feetOfTile(x, y)
      expect(tileOfFeet(f.x, f.y)).toEqual({ x, y })
    }
  })
  it('facingVec maps directions', () => {
    expect(facingVec('up')).toEqual({ x: 0, y: -1 })
    expect(facingVec('right')).toEqual({ x: 1, y: 0 })
  })
})

describe('moveAndSlide', () => {
  const wallCol = buildSolidGrid(mini([
    '...T....',
    '...T....',
    '...T....',
    '...T....',
    '...T....',
  ]))

  it('stops flush against a wall on x but slides on y', () => {
    const r = moveAndSlide(wallCol, { x: 30, y: 40 }, 20, 4)
    expect(r.hitX).toBe(true)
    expect(r.hitY).toBe(false)
    expect(r.x).toBe(48 - PLAYER_BOX.w / 2) // tile 3 starts at 48
    expect(r.y).toBeCloseTo(44, 6)
  })

  it('stops flush on y but slides on x (the reverse)', () => {
    const wallRow = buildSolidGrid(mini([
      '........',
      '........',
      '........',
      'TTTTTTTT',
      '........',
    ]))
    const r = moveAndSlide(wallRow, { x: 40, y: 40 }, 4, 20)
    expect(r.hitY).toBe(true)
    expect(r.hitX).toBe(false)
    expect(r.y).toBe(48) // feet flush against the top of row 3
    expect(r.x).toBeCloseTo(44, 6)
  })

  it('does not tunnel through a wall at huge deltas', () => {
    const r = moveAndSlide(wallCol, { x: 30, y: 40 }, 400, 0)
    expect(r.x).toBe(48 - PLAYER_BOX.w / 2)
    const l = moveAndSlide(wallCol, { x: 70, y: 40 }, -400, 0)
    expect(l.x).toBe(64 + PLAYER_BOX.w / 2) // tile 3 ends at 64
  })

  it('treats out-of-bounds as solid', () => {
    const g = buildSolidGrid(mini(['...', '...', '...']))
    expect(isSolid(g, -1, 0)).toBe(true)
    expect(isSolid(g, 0, 3)).toBe(true)
    const r = moveAndSlide(g, { x: 8, y: 12 }, -50, 0)
    expect(r.x).toBe(PLAYER_BOX.w / 2)
    expect(r.hitX).toBe(true)
  })

  it('moves freely in open ground', () => {
    const g = buildSolidGrid(mini(['.....', '.....', '.....']))
    expect(moveAndSlide(g, { x: 20, y: 24 }, 3, -2)).toEqual({ x: 23, y: 22, hitX: false, hitY: false })
  })
})

describe('buildSolidGrid on the real map', () => {
  const grid = buildSolidGrid(MAP)
  it('makes trees, water, fences, buildings and mailboxes solid but not doors', () => {
    expect(isSolid(grid, 0, 0)).toBe(true) // border tree
    expect(isSolid(grid, 6, 23)).toBe(true) // pond
    expect(isSolid(grid, 5, 12)).toBe(true) // fence
    for (const b of MAP.buildings) {
      expect(isSolid(grid, b.x, b.y)).toBe(true)
      expect(isSolid(grid, b.door.x, b.door.y)).toBe(false)
      if (b.mailbox) expect(isSolid(grid, b.mailbox.x, b.mailbox.y)).toBe(true)
    }
  })
})

describe('findDoorNear', () => {
  const b = MAP.buildings[0]
  const { x, y } = b.door
  it('matches when standing on the door tile', () => {
    const p = feetOfTile(x, y)
    expect(findDoorNear(p, 'down', MAP.buildings)).toBe(b)
  })
  it('matches from the tile below while facing up', () => {
    const p = feetOfTile(x, y + 1)
    expect(findDoorNear(p, 'up', MAP.buildings)).toBe(b)
  })
  it('does not match from below while facing away', () => {
    const p = feetOfTile(x, y + 1)
    expect(findDoorNear(p, 'down', MAP.buildings)).toBeNull()
    expect(findDoorNear(p, 'left', MAP.buildings)).toBeNull()
  })
  it('does not match two tiles away', () => {
    const p = feetOfTile(x, y + 2)
    expect(findDoorNear(p, 'up', MAP.buildings)).toBeNull()
  })
  it('works for every building via its approach tile', () => {
    for (const bb of MAP.buildings) {
      const a = doorApproach(bb)
      expect(findDoorNear(feetOfTile(a.x, a.y), 'up', MAP.buildings)).toBe(bb)
    }
  })
})

describe('findPath', () => {
  it('finds a shortest 4-neighbour path (exclusive start, inclusive goal)', () => {
    const g = buildSolidGrid(mini(['....', '.TT.', '....']))
    const p = findPath(g, { x: 0, y: 0 }, { x: 3, y: 2 })
    expect(p).not.toBeNull()
    expect(p.length).toBe(5)
    expect(p[p.length - 1]).toEqual({ x: 3, y: 2 })
  })
  it('returns [] when already there', () => {
    const g = buildSolidGrid(mini(['..']))
    expect(findPath(g, { x: 1, y: 0 }, { x: 1, y: 0 })).toEqual([])
  })
  it('returns null for a walled-off tile', () => {
    const g = buildSolidGrid(mini(['.....', '.TTT.', '.T.T.', '.TTT.', '.....']))
    expect(findPath(g, { x: 0, y: 0 }, { x: 2, y: 2 })).toBeNull()
  })
})

describe('validateMap', () => {
  it('rejects a map with a duplicated section and a short row', () => {
    const bad = {
      ...MAP,
      ground: MAP.ground.map((r, i) => (i === 3 ? r.slice(1) : r)),
    }
    expect(validateMap(bad).length).toBeGreaterThan(0)
    const dup = { ...MAP, buildings: [MAP.buildings[0], ...MAP.buildings.slice(0, 4)] }
    expect(validateMap(dup).length).toBeGreaterThan(0)
  })
})

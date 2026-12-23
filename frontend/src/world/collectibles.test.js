import { describe, expect, it } from 'vitest'
import { COFFEE_ACHIEVEMENT, COFFEE_SPOTS, createCollectibles } from './collectibles.js'
import { MAP } from './map.js'
import { buildSolidGrid, findPath, isSolid } from './physics.js'

describe('coffee collectibles', () => {
  it('places every coffee cup on a distinct, walkable, reachable tile', () => {
    const grid = buildSolidGrid(MAP)
    const keys = new Set()
    for (const spot of COFFEE_SPOTS) {
      const k = `${spot.tx},${spot.ty}`
      expect(keys.has(k), `duplicate spot ${k}`).toBe(false)
      keys.add(k)
      expect(isSolid(grid, spot.tx, spot.ty), `spot ${spot.id} is solid`).toBe(false)
      expect(findPath(grid, MAP.spawn, { x: spot.tx, y: spot.ty }), `spot ${spot.id} unreachable`).not.toBeNull()
    }
  })

  it('tracks pickups and unlocks Overcaffeinated on the final cup', () => {
    const bag = createCollectibles()
    expect(bag.count).toBe(0)
    expect(bag.total).toBe(COFFEE_SPOTS.length)

    for (let i = 0; i < bag.items.length; i++) {
      const item = bag.items[i]
      const res = bag.check({ x: item.x, y: item.y })
      expect(res).not.toBeNull()
      expect(res.count).toBe(i + 1)
      expect(res.total).toBe(COFFEE_SPOTS.length)
      if (i < bag.items.length - 1) {
        expect(res.achievement).toBeNull()
      } else {
        expect(res.achievement).toEqual(COFFEE_ACHIEVEMENT)
      }
      // Walking over the same spot again does nothing
      expect(bag.check({ x: item.x, y: item.y })).toBeNull()
    }
  })
})

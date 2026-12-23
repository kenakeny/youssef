// Contract: docs/contracts/world.md
// Scattered coffee-cup collectibles around town + procedural pixel cup & night fireflies.
import { TILE } from './map.js'
import { PALETTE as P } from './palette.js'
import { feetOfTile } from './physics.js'
import { ellipse, hash, rect } from './util.js'

// Seven walkable spots tucked around the town perimeter and pond.
// collectibles.test.js asserts every tile here is non-solid and reachable from spawn.
export const COFFEE_SPOTS = Object.freeze([
  { id: 'nw-grove', tx: 2, ty: 2 },
  { id: 'mid-north', tx: 12, ty: 4 },
  { id: 'ne-forge', tx: 36, ty: 4 },
  { id: 'east-meadow', tx: 36, ty: 15 },
  { id: 'pond-bank', tx: 14, ty: 24 },
  { id: 'sw-lane', tx: 2, ty: 20 },
  { id: 'se-corner', tx: 36, ty: 26 },
])

export const COFFEE_ACHIEVEMENT = {
  id: 'overcaffeinated',
  title: 'Overcaffeinated',
  description: `Collected all ${COFFEE_SPOTS.length} coffee cups around town`,
}

const PICKUP_RADIUS = 13

/** Create collectible state for one session. Pure logic (testable without canvas). */
export function createCollectibles(spots = COFFEE_SPOTS) {
  const items = spots.map((s) => {
    const pos = feetOfTile(s.tx, s.ty)
    return { ...s, x: pos.x, y: pos.y, collected: false }
  })
  let count = 0

  return {
    items,
    get count() { return count },
    get total() { return items.length },
    /** Check player position; returns { item, count, total, achievement } if a cup was just picked up. */
    check(player) {
      for (const item of items) {
        if (item.collected) continue
        if (Math.hypot(player.x - item.x, player.y - item.y) <= PICKUP_RADIUS) {
          item.collected = true
          count++
          return {
            item,
            count,
            total: items.length,
            achievement: count === items.length ? COFFEE_ACHIEVEMENT : null,
          }
        }
      }
      return null
    },
  }
}

/** Tiny animated pixel coffee mug with rising steam. */
export function drawCoffeeCup(ctx, sx, sy, t, seed = 0) {
  const bob = Math.round(Math.sin(t * 4 + seed) * 1.2)
  const x = Math.round(sx)
  const y = Math.round(sy) + bob
  // soft shadow on the ground (does not bob)
  ctx.globalAlpha = 0.28
  ellipse(ctx, P.outline, x, Math.round(sy) + 2, 4, 1.5)
  ctx.globalAlpha = 1
  // mug outline + cream body + handle
  rect(ctx, P.outline, x - 3, y - 5, 6, 6)
  rect(ctx, P.outline, x + 3, y - 4, 2, 4)
  rect(ctx, P.bubble, x - 2, y - 4, 4, 4)
  rect(ctx, P.bubble, x + 3, y - 3, 1, 2)
  // coffee liquid + subtle shading
  rect(ctx, P.wood1, x - 2, y - 4, 4, 1)
  rect(ctx, P.plaster2, x - 2, y - 1, 4, 1)
  // rising steam wisp
  const s = Math.floor(t * 4 + seed) % 3
  ctx.globalAlpha = 0.75
  rect(ctx, P.bubble, x - 1 + (s === 1 ? 1 : 0), y - 7 - s, 1, 1)
  rect(ctx, P.bubble, x + 1 - (s === 2 ? 1 : 0), y - 8 - ((s + 1) % 3), 1, 1)
  ctx.globalAlpha = 1
}

/** Gentle glowing fireflies drifting over the town when night mode is active. */
export function drawFireflies(ctx, map, camX, camY, t, view) {
  const count = 18
  for (let i = 0; i < count; i++) {
    const baseX = (hash(i, 1, 91) % (map.w - 4) + 2) * TILE
    const baseY = (hash(i, 2, 97) % (map.h - 4) + 2) * TILE
    const wx = baseX + Math.sin(t * 0.7 + i * 2.1) * 18
    const wy = baseY + Math.cos(t * 0.9 + i * 1.7) * 12
    const sx = Math.round(wx - camX)
    const sy = Math.round(wy - camY)
    if (sx < -4 || sx > view.w + 4 || sy < -4 || sy > view.h + 4) continue
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.5 + i * 1.9)
    if (pulse < 0.2) continue
    ctx.globalAlpha = pulse * 0.35
    rect(ctx, P.glow, sx - 1, sy - 1, 3, 3)
    ctx.globalAlpha = pulse * 0.95
    rect(ctx, P.flowerYellow, sx, sy, 1, 1)
  }
  ctx.globalAlpha = 1
}

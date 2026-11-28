// Contract: docs/contracts/world.md
// Pure collision / proximity helpers. No DOM, no canvas.
import { SECTION_IDS } from '../sections.js'
import { TILE, SOLID_CHARS, LEGAL_CHARS } from './map.js'

// Player position = FEET CENTRE in world pixels. The hitbox is 10x6, hanging up from the feet,
// so it fits through the 16 px door gap and lets the head overlap walls (top-down depth cue).
export const PLAYER_BOX = Object.freeze({ w: 10, h: 6 })
const EPS = 1e-6

/** Tile index containing a pixel coordinate. */
export const pxToTile = (px) => Math.floor(px / TILE)
/** Pixel coordinate of a tile's top-left edge. */
export const tileToPx = (t) => t * TILE
/** Pixel centre of a tile. */
export const tileCenter = (tx, ty) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 })
/** Where the player's feet stand when "on" a tile. */
export const feetOfTile = (tx, ty) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + 12 })
/** The tile the player occupies (taken at the middle of the hitbox). */
export const tileOfFeet = (x, y) => ({ x: pxToTile(x), y: pxToTile(y - PLAYER_BOX.h / 2) })

/** Unit vector for a facing name ('up', 'down', 'left', 'right'); zero for anything else. */
export function facingVec(dir) {
  switch (dir) {
    case 'up': return { x: 0, y: -1 }
    case 'down': return { x: 0, y: 1 }
    case 'left': return { x: -1, y: 0 }
    case 'right': return { x: 1, y: 0 }
    default: return { x: 0, y: 0 }
  }
}

/** The tile in front of a building's door, where the player stands to enter. */
export const doorApproach = (b) => ({ x: b.door.x, y: b.door.y + 1 })

/** Solid-tile grid from the ground layer plus building footprints (door tiles left open). */
export function buildSolidGrid(map) {
  const { w, h, ground, buildings } = map
  const grid = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (SOLID_CHARS.includes(ground[y][x])) grid[y * w + x] = 1
    }
  }
  for (const b of buildings) {
    for (let y = b.y; y < b.y + b.h; y++) {
      for (let x = b.x; x < b.x + b.w; x++) {
        if (x === b.door.x && y === b.door.y) { grid[y * w + x] = 0; continue }
        if (x >= 0 && y >= 0 && x < w && y < h) grid[y * w + x] = 1
      }
    }
    if (b.mailbox) grid[b.mailbox.y * w + b.mailbox.x] = 1
  }
  return { w, h, data: grid }
}

/** Is tile (tx, ty) solid? Anything outside the grid counts as solid. */
export function isSolid(grid, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= grid.w || ty >= grid.h) return true
  return grid.data[ty * grid.w + tx] === 1
}

/** Does the rect (left, top, width, height in px) overlap any solid tile? */
export function rectHitsSolid(grid, left, top, w, h) {
  const tx0 = pxToTile(left)
  const tx1 = pxToTile(left + w - EPS)
  const ty0 = pxToTile(top)
  const ty1 = pxToTile(top + h - EPS)
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) if (isSolid(grid, tx, ty)) return true
  }
  return false
}

const boxHits = (grid, x, y) =>
  rectHitsSolid(grid, x - PLAYER_BOX.w / 2, y - PLAYER_BOX.h, PLAYER_BOX.w, PLAYER_BOX.h)

function slideX(grid, x, y, dx) {
  const nx = x + dx
  if (!boxHits(grid, nx, y)) return { v: nx, hit: false }
  if (dx > 0) {
    const tr = pxToTile(nx + PLAYER_BOX.w / 2 - EPS)
    return { v: tr * TILE - PLAYER_BOX.w / 2, hit: true }
  }
  const tl = pxToTile(nx - PLAYER_BOX.w / 2)
  return { v: (tl + 1) * TILE + PLAYER_BOX.w / 2, hit: true }
}

function slideY(grid, x, y, dy) {
  const ny = y + dy
  if (!boxHits(grid, x, ny)) return { v: ny, hit: false }
  if (dy > 0) {
    const tb = pxToTile(ny - EPS)
    return { v: tb * TILE, hit: true }
  }
  const tt = pxToTile(ny - PLAYER_BOX.h)
  return { v: (tt + 1) * TILE + PLAYER_BOX.h, hit: true }
}

/**
 * Axis-separated move: x first, then y, snapping flush against the tile edge on contact so the
 * player slides along walls. `pos` is the feet centre. Large deltas are sub-stepped (no tunnelling).
 * Returns { x, y, hitX, hitY }.
 */
export function moveAndSlide(grid, pos, dx, dy) {
  let { x, y } = pos
  let hitX = false
  let hitY = false
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8))
  const sx = dx / steps
  const sy = dy / steps
  for (let i = 0; i < steps; i++) {
    if (sx !== 0) {
      const r = slideX(grid, x, y, sx)
      x = r.v
      if (r.hit) hitX = true
    }
    if (sy !== 0) {
      const r = slideY(grid, x, y, sy)
      y = r.v
      if (r.hit) hitY = true
    }
  }
  return { x, y, hitX, hitY }
}

/**
 * A door is "in reach" when the player stands on the door tile, or on a 4-neighbour of it while
 * facing it. Returns the building or null.
 */
export function findDoorNear(pos, facing, buildings) {
  const t = tileOfFeet(pos.x, pos.y)
  const f = facingVec(facing)
  for (const b of buildings) {
    const dx = b.door.x - t.x
    const dy = b.door.y - t.y
    if (dx === 0 && dy === 0) return b
    if (Math.abs(dx) + Math.abs(dy) === 1 && dx === f.x && dy === f.y) return b
  }
  return null
}

/** BFS over 4-neighbours. Returns tiles from `from` (exclusive) to `to` (inclusive), or null. */
export function findPath(grid, from, to) {
  if (from.x === to.x && from.y === to.y) return []
  if (isSolid(grid, to.x, to.y)) return null
  const key = (x, y) => y * grid.w + x
  const prev = new Map([[key(from.x, from.y), null]])
  const queue = [from]
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx
      const ny = cur.y + dy
      if (isSolid(grid, nx, ny) || prev.has(key(nx, ny))) continue
      prev.set(key(nx, ny), cur)
      if (nx === to.x && ny === to.y) {
        const out = [{ x: nx, y: ny }]
        let p = cur
        while (p && !(p.x === from.x && p.y === from.y)) { out.push(p); p = prev.get(key(p.x, p.y)) }
        return out.reverse()
      }
      queue.push({ x: nx, y: ny })
    }
  }
  return null
}

/** Returns a list of human-readable problems; empty means the map is valid. */
export function validateMap(map) {
  const errors = []
  const { w, h, ground, buildings, spawn } = map
  if (ground.length !== h) errors.push(`ground has ${ground.length} rows, expected ${h}`)
  ground.forEach((row, y) => {
    if (row.length !== w) errors.push(`row ${y} has ${row.length} columns, expected ${w}`)
    for (const c of row) if (!LEGAL_CHARS.includes(c)) errors.push(`row ${y}: illegal char '${c}'`)
  })
  if (errors.length) return errors

  const ids = buildings.map((b) => b.section).sort()
  if (JSON.stringify(ids) !== JSON.stringify([...SECTION_IDS].sort())) {
    errors.push(`buildings must cover each section exactly once, got ${ids.join(',')}`)
  }

  const claimed = new Map()
  for (const b of buildings) {
    const inB = b.x >= 1 && b.y >= 1 && b.x + b.w <= w - 1 && b.y + b.h <= h - 1
    if (!inB) errors.push(`${b.section}: footprint out of bounds`)
    const d = b.door
    if (d.y !== b.y + b.h - 1 || d.x < b.x || d.x >= b.x + b.w) {
      errors.push(`${b.section}: door must be on the footprint's bottom row`)
    }
    for (let y = b.y; y < b.y + b.h; y++) {
      for (let x = b.x; x < b.x + b.w; x++) {
        const c = ground[y]?.[x]
        if (c && 'T~fLSs'.includes(c)) errors.push(`${b.section}: footprint covers '${c}' at ${x},${y}`)
        const k = `${x},${y}`
        if (claimed.has(k)) errors.push(`${b.section} overlaps ${claimed.get(k)} at ${k}`)
        claimed.set(k, b.section)
      }
    }
    if (b.mailbox && claimed.has(`${b.mailbox.x},${b.mailbox.y}`)) {
      errors.push(`${b.section}: mailbox overlaps a building`)
    }
  }

  const grid = buildSolidGrid(map)
  if (isSolid(grid, spawn.x, spawn.y)) errors.push('spawn is solid')
  for (const b of buildings) {
    const ap = doorApproach(b)
    if (isSolid(grid, b.door.x, b.door.y)) errors.push(`${b.section}: door tile is solid`)
    if (isSolid(grid, ap.x, ap.y)) errors.push(`${b.section}: approach tile is solid`)
    if (findPath(grid, spawn, ap) === null) errors.push(`${b.section}: approach unreachable from spawn`)
    if (findPath(grid, spawn, b.door) === null) errors.push(`${b.section}: door unreachable from spawn`)
  }
  return errors
}

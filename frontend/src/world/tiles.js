// Contract: docs/contracts/world.md
// Static ground layer: grass, flowers, dirt paths, pond, fences. Drawn once to an offscreen canvas.
// All randomness comes from a coordinate hash, so every render is identical.
import { TILE } from './map.js'
import { PALETTE as P } from './palette.js'
import { hash, makeCanvas, rect, ellipse } from './util.js'

const T = TILE
const FLOWER_COLORS = [P.flowerPink, P.flowerYellow, P.flowerWhite]

// ---- terrain classification -------------------------------------------------------------
function buildTerrain(map) {
  const { w, h, ground } = map
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : ground[y][x])
  const terrain = []
  for (let y = 0; y < h; y++) {
    terrain.push([])
    for (let x = 0; x < w; x++) {
      const c = ground[y][x]
      if (c === '~') terrain[y].push('water')
      else if (c === '#') terrain[y].push('path')
      else if ('LSs'.includes(c)) {
        // a signpost / lamp stands on path if it is surrounded by path (e.g. in the plaza)
        const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => at(x + dx, y + dy) === '#').length
        terrain[y].push(n >= 2 ? 'path' : 'grass')
      } else terrain[y].push('grass')
    }
  }
  return { terrain, at }
}

// ---- grass ------------------------------------------------------------------------------
function drawGrass(ctx, px, py, tx, ty, flowers, waterSides) {
  rect(ctx, P.grass2, px, py, T, T)
  const zone = hash(tx >> 2, ty >> 2, 7) % 3 // low-frequency tone patches
  const nDark = 3 + (zone === 1 ? 2 : 0)
  const nLight = 3 + (zone === 2 ? 2 : 0)
  for (let i = 0; i < nDark; i++) {
    const x = hash(tx, ty, 10 + i) % 15
    const y = hash(tx, ty, 30 + i) % 16
    rect(ctx, P.grass1, px + x, py + y, 1 + (hash(tx, ty, 90 + i) % 2), 1)
  }
  for (let i = 0; i < nLight; i++) {
    rect(ctx, P.grass3, px + (hash(tx, ty, 20 + i) % 16), py + (hash(tx, ty, 40 + i) % 16), 1, 1)
  }
  if (hash(tx, ty, 50) % 3 === 0) {
    const x = 2 + (hash(tx, ty, 51) % 12)
    const y = 3 + (hash(tx, ty, 52) % 11)
    rect(ctx, P.grass4, px + x - 1, py + y - 1, 1, 1)
    rect(ctx, P.grass4, px + x + 1, py + y - 1, 1, 1)
    rect(ctx, P.grass3, px + x, py + y, 1, 1)
    rect(ctx, P.grass1, px + x, py + y + 1, 1, 1)
  }
  if (flowers) {
    const n = 3 + (hash(tx, ty, 60) % 3)
    for (let i = 0; i < n; i++) {
      const fx = 2 + (hash(tx, ty, 70 + i) % 12)
      const fy = 2 + (hash(tx, ty, 80 + i) % 11)
      const col = FLOWER_COLORS[hash(tx, ty, 100 + i) % 3]
      const x = px + fx
      const y = py + fy
      if (i < 2) {
        rect(ctx, col, x, y - 1, 1, 1)
        rect(ctx, col, x - 1, y, 3, 1)
        rect(ctx, col, x, y + 1, 1, 1)
        rect(ctx, col === P.flowerYellow ? P.flowerWhite : P.flowerYellow, x, y, 1, 1)
      } else {
        rect(ctx, col, x, y, 1, 1)
        rect(ctx, P.grass1, x, y + 1, 1, 1)
      }
    }
  }
  // soft bank where grass meets water
  for (const side of waterSides) {
    for (let i = 0; i < T; i++) {
      const col = hash(tx * 16 + i, ty, side.charCodeAt(0)) % 3 === 0 ? P.dirt1 : P.grass1
      if (side === 'n') rect(ctx, col, px + i, py, 1, 1)
      if (side === 's') rect(ctx, col, px + i, py + T - 1, 1, 1)
      if (side === 'w') rect(ctx, col, px, py + i, 1, 1)
      if (side === 'e') rect(ctx, col, px + T - 1, py + i, 1, 1)
    }
  }
}

// ---- dirt path --------------------------------------------------------------------------
function drawCobbles(ctx, px, py, tx, ty) {
  rect(ctx, P.dirt1, px, py, T, T) // mortar
  for (let row = 0; row < 2; row++) {
    const off = row === 0 ? 0 : 4
    for (let k = -1; k < 2; k++) {
      const x = px + off + k * 8
      const y = py + row * 8
      const x0 = Math.max(x + 1, px)
      const x1 = Math.min(x + 8, px + T)
      if (x1 <= x0) continue
      const tone = hash(tx * 2 + k + row, ty * 2 + row, 5) % 3 === 0 ? P.dirt3 : P.dirt2
      rect(ctx, tone, x0, y + 1, x1 - x0, 6)
      rect(ctx, P.dirt3, x0, y + 1, x1 - x0, 1) // top highlight
    }
  }
}

function drawPath(ctx, px, py, tx, ty, nb, cobble) {
  if (cobble) drawCobbles(ctx, px, py, tx, ty)
  else {
    rect(ctx, P.dirt2, px, py, T, T)
    for (let i = 0; i < 6; i++) {
      rect(ctx, P.dirt1, px + (hash(tx, ty, 200 + i) % 16), py + (hash(tx, ty, 210 + i) % 16), 1, 1)
    }
    for (let i = 0; i < 5; i++) {
      rect(ctx, P.dirt3, px + (hash(tx, ty, 220 + i) % 16), py + (hash(tx, ty, 230 + i) % 16), 1, 1)
    }
    if (hash(tx, ty, 240) % 4 === 0) {
      const x = px + 2 + (hash(tx, ty, 241) % 11)
      const y = py + 2 + (hash(tx, ty, 242) % 11)
      rect(ctx, P.dirt1, x, y + 1, 3, 1)
      rect(ctx, P.stone3, x, y, 2, 1)
      rect(ctx, P.stone2, x + 2, y, 1, 1)
    }
  }
  // ragged grass overhang + dark lip on every edge that touches non-path
  const overhang = (i, salt) => {
    const r = hash(tx * 16 + i, ty * 16 + i, salt) % 4
    return r === 0 ? 2 : r === 1 ? 0 : 1
  }
  for (let i = 0; i < T; i++) {
    if (!nb.n) {
      const d = overhang(i, 301)
      if (d) rect(ctx, P.grass2, px + i, py, 1, d)
      rect(ctx, P.dirt1, px + i, py + d, 1, 1)
    }
    if (!nb.s) {
      const d = overhang(i, 302)
      if (d) rect(ctx, P.grass2, px + i, py + T - d, 1, d)
      rect(ctx, P.dirt1, px + i, py + T - d - 1, 1, 1)
    }
    if (!nb.w) {
      const d = overhang(i, 303)
      if (d) rect(ctx, P.grass2, px, py + i, d, 1)
      rect(ctx, P.dirt1, px + d, py + i, 1, 1)
    }
    if (!nb.e) {
      const d = overhang(i, 304)
      if (d) rect(ctx, P.grass2, px + T - d, py + i, d, 1)
      rect(ctx, P.dirt1, px + T - d - 1, py + i, 1, 1)
    }
  }
  // inner corners (both sides path, diagonal is not)
  const corner = (cx, cy) => {
    rect(ctx, P.grass2, px + cx, py + cy, 2, 2)
    rect(ctx, P.dirt1, px + cx + (cx ? -1 : 2), py + cy, 1, 2)
    rect(ctx, P.dirt1, px + cx, py + cy + (cy ? -1 : 2), 2, 1)
  }
  if (nb.n && nb.w && !nb.nw) corner(0, 0)
  if (nb.n && nb.e && !nb.ne) corner(T - 2, 0)
  if (nb.s && nb.w && !nb.sw) corner(0, T - 2)
  if (nb.s && nb.e && !nb.se) corner(T - 2, T - 2)
}

// ---- water ------------------------------------------------------------------------------
function drawWater(ctx, px, py, tx, ty, nb) {
  rect(ctx, P.water2, px, py, T, T)
  for (let i = 0; i < 2; i++) {
    rect(ctx, P.water1, px + (hash(tx, ty, 400 + i) % 12), py + 3 + (hash(tx, ty, 410 + i) % 11), 3, 1)
    rect(ctx, P.water3, px + (hash(tx, ty, 420 + i) % 13), py + 3 + (hash(tx, ty, 430 + i) % 11), 2, 1)
  }
  const band = (i, depth, salt) => {
    // depth 0 = foam / lightest rim, 1 = light, 2 = dark inner edge
    const r = hash(tx * 16 + i, ty * 16 + i, salt) % 3
    if (depth === 0) return r === 0 ? P.water3 : P.foam
    if (depth === 1) return r === 0 ? P.foam : P.water3
    return r === 0 ? P.water2 : P.water1
  }
  for (let d = 0; d < 3; d++) {
    for (let i = 0; i < T; i++) {
      if (!nb.n) rect(ctx, band(i, d, 501), px + i, py + d, 1, 1)
      if (!nb.s) rect(ctx, band(i, d, 502), px + i, py + T - 1 - d, 1, 1)
      if (!nb.w) rect(ctx, band(i, d, 503), px + d, py + i, 1, 1)
      if (!nb.e) rect(ctx, band(i, d, 504), px + T - 1 - d, py + i, 1, 1)
    }
  }
  // round the convex corners
  const round = (x, y, dx, dy) => {
    rect(ctx, P.grass2, px + x, py + y, 2, 1)
    rect(ctx, P.grass2, px + x, py + y + dy, 1, 1)
    rect(ctx, P.foam, px + x + dx, py + y + dy, 1, 1)
  }
  if (!nb.n && !nb.w) round(0, 0, 1, 1)
  if (!nb.n && !nb.e) { rect(ctx, P.grass2, px + T - 2, py, 2, 1); rect(ctx, P.grass2, px + T - 1, py + 1, 1, 1) }
  if (!nb.s && !nb.w) { rect(ctx, P.grass2, px, py + T - 1, 2, 1); rect(ctx, P.grass2, px, py + T - 2, 1, 1) }
  if (!nb.s && !nb.e) { rect(ctx, P.grass2, px + T - 2, py + T - 1, 2, 1); rect(ctx, P.grass2, px + T - 1, py + T - 2, 1, 1) }
  // lily pads on open water
  if (nb.n && nb.s && nb.w && nb.e && hash(tx, ty, 600) % 4 === 0) {
    const x = px + 3 + (hash(tx, ty, 601) % 8)
    const y = py + 4 + (hash(tx, ty, 602) % 7)
    rect(ctx, P.grass1, x, y, 4, 3)
    rect(ctx, P.grass3, x + 1, y, 2, 1)
    rect(ctx, P.water2, x + 3, y + 1, 1, 1) // notch
    if (hash(tx, ty, 603) % 2 === 0) rect(ctx, P.flowerPink, x + 1, y - 1, 2, 1)
  }
}

// ---- fence ------------------------------------------------------------------------------
function drawFence(ctx, px, py, f) {
  const x0 = f.l ? 0 : 3
  const x1 = f.r ? T : T - 3
  // ground shadow
  ctx.globalAlpha = 0.3
  rect(ctx, P.outline, px + x0, py + 12, x1 - x0, 2)
  ctx.globalAlpha = 1
  for (const y of [3, 8]) {
    rect(ctx, P.outline, px + x0, py + y - 1, x1 - x0, 4)
    rect(ctx, P.wood3, px + x0, py + y, x1 - x0, 1)
    rect(ctx, P.wood2, px + x0, py + y + 1, x1 - x0, 1)
  }
  if (f.u || f.d) {
    const y0 = f.u ? 0 : 2
    const y1 = f.d ? T : 13
    rect(ctx, P.outline, px + 6, py + y0, 4, y1 - y0)
    rect(ctx, P.wood2, px + 7, py + y0, 2, y1 - y0)
  }
  // post
  rect(ctx, P.outline, px + 5, py + 0, 6, 14)
  rect(ctx, P.wood2, px + 6, py + 1, 4, 12)
  rect(ctx, P.wood3, px + 6, py + 1, 1, 12)
  rect(ctx, P.wood1, px + 9, py + 1, 1, 12)
  rect(ctx, P.wood3, px + 6, py + 1, 4, 1)
}

// ---- public -----------------------------------------------------------------------------
/** Render the whole ground layer once. Returns an offscreen canvas of map size in pixels. */
export function prerenderGround(map) {
  const { w, h, ground } = map
  const { canvas, ctx } = makeCanvas(w * T, h * T)
  const { terrain } = buildTerrain(map)
  const kindAt = (x, y, self) => (x < 0 || y < 0 || x >= w || y >= h ? self : terrain[y][x])

  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const px = tx * T
      const py = ty * T
      const k = terrain[ty][tx]
      if (k === 'water') {
        const is = (x, y) => kindAt(x, y, 'water') === 'water'
        drawWater(ctx, px, py, tx, ty, { n: is(tx, ty - 1), s: is(tx, ty + 1), w: is(tx - 1, ty), e: is(tx + 1, ty) })
      } else if (k === 'path') {
        const is = (x, y) => kindAt(x, y, 'path') === 'path'
        const nb = {
          n: is(tx, ty - 1), s: is(tx, ty + 1), w: is(tx - 1, ty), e: is(tx + 1, ty),
          nw: is(tx - 1, ty - 1), ne: is(tx + 1, ty - 1), sw: is(tx - 1, ty + 1), se: is(tx + 1, ty + 1),
        }
        const cobble = Object.values(nb).every(Boolean)
        drawPath(ctx, px, py, tx, ty, nb, cobble)
      } else {
        const waterSides = []
        const isW = (x, y) => kindAt(x, y, 'grass') === 'water'
        if (isW(tx, ty - 1)) waterSides.push('n')
        if (isW(tx, ty + 1)) waterSides.push('s')
        if (isW(tx - 1, ty)) waterSides.push('w')
        if (isW(tx + 1, ty)) waterSides.push('e')
        drawGrass(ctx, px, py, tx, ty, ground[ty][tx] === ',', waterSides)
      }
    }
  }
  // fences (flat details; the player is always drawn over the ground layer)
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      if (ground[ty][tx] !== 'f') continue
      const isF = (x, y) => ground[y]?.[x] === 'f'
      drawFence(ctx, tx * T, ty * T, { l: isF(tx - 1, ty), r: isF(tx + 1, ty), u: isF(tx, ty - 1), d: isF(tx, ty + 1) })
    }
  }
  return canvas
}

/** Moving highlight dashes on the visible water tiles. Called every frame with an integer camera. */
export function drawWaterShimmer(ctx, map, camX, camY, t, viewW = 320, viewH = 180) {
  const { w, h, ground } = map
  const tx0 = Math.max(0, Math.floor(camX / T))
  const ty0 = Math.max(0, Math.floor(camY / T))
  const tx1 = Math.min(w - 1, Math.floor((camX + viewW) / T))
  const ty1 = Math.min(h - 1, Math.floor((camY + viewH) / T))
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (ground[ty][tx] !== '~') continue
      const interior = (x, y) => ground[y]?.[x] === '~'
      for (let i = 0; i < 2; i++) {
        const phase = (hash(tx, ty, 700 + i) % 628) / 100
        const s = Math.sin(t * 1.6 + phase)
        if (s < 0.15) continue
        const drift = Math.floor((t * 3 + hash(tx, ty, 710 + i) % 8) % 8)
        let x = 2 + ((hash(tx, ty, 720 + i) + drift) % 9)
        const y = 4 + (hash(tx, ty, 730 + i) % 8)
        if (!interior(tx - 1, ty) && x < 3) x = 3
        const len = s > 0.7 ? 4 : 2
        rect(ctx, s > 0.7 ? P.foam : P.water3, tx * T + x - camX, ty * T + y - camY, len, 1)
      }
    }
  }
}

/** World-space position and facing direction of the paddling pond duck at time t. */
export function duckPosition(pond, t) {
  const cx = ((pond.x0 + pond.x1 + 1) / 2) * T
  const cy = ((pond.y0 + pond.y1 + 1) / 2) * T
  return {
    x: Math.round(cx + Math.sin(t * 0.35) * 16),
    y: Math.round(cy + Math.sin(t * 0.55 + 1) * 10 + Math.sin(t * 3) * 0.6),
    dir: Math.cos(t * 0.35) >= 0 ? 1 : -1,
  }
}

/** Little duck that paddles in the pond (the "NPC idle"). Drawn each frame, no sprite sheet needed. */
export function drawDuck(ctx, pond, camX, camY, t) {
  const pos = duckPosition(pond, t)
  const x = pos.x - camX
  const y = pos.y - camY
  const dir = pos.dir
  ctx.globalAlpha = 0.5
  ellipse(ctx, P.water1, x, y + 3, 6, 2)
  ctx.globalAlpha = 1
  const hx = dir > 0 ? x + 2 : x - 4
  rect(ctx, P.outline, x - 5, y - 1, 10, 5)
  rect(ctx, P.bubble, x - 4, y, 8, 3)
  rect(ctx, P.stone3, x - 4, y + 2, 8, 1)
  rect(ctx, P.outline, hx - 1, y - 5, 5, 6)
  rect(ctx, P.bubble, hx, y - 4, 3, 4)
  rect(ctx, P.ember, dir > 0 ? hx + 3 : hx - 2, y - 3, 2, 1)
  rect(ctx, P.outline, dir > 0 ? hx + 2 : hx, y - 3, 1, 1)
  rect(ctx, P.foam, dir > 0 ? x - 6 : x + 5, y - 1, 1, 1)
}

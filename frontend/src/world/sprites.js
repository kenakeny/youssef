// Contract: docs/contracts/world.md
// Everything with height or animation: buildings, trees, lamps, signs, mailbox, player, smoke.
// Static sprites are pre-rendered once to offscreen canvases (lazily, never at
// import time).
import { drawText, measureText } from './font.js'
import { TILE } from './map.js'
import { PALETTE as P, ROOFS } from './palette.js'
import { hash, makeCanvas, rect, disc, ellipse, shadowEllipse, outlineCanvas, stamp } from './util.js'

const T = TILE
export const BUILDING_PAD = { l: 4, r: 8, b: 4 }

// ---- building ---------------------------------------------------------------------------
const WALLS = {
  house: { base: P.plaster1, line: P.plaster2, brick: false },
  hall: { base: P.stone3, line: P.stone2, brick: true },
  forge: { base: P.stone2, line: P.stone1, brick: true },
  library: { base: P.plaster2, line: P.dirt3, brick: false },
  post: { base: P.plaster1, line: P.plaster2, brick: false },
  office: { base: P.dirt3, line: P.dirt2, brick: true },
}


/** Geometry of a building's sprite relative to the world. */
export function buildingLayout(b) {
  const topPad = b.chimney ? 26 : 16
  const W = b.w * T
  const H = b.h * T
  return {
    topPad, W, H,
    cw: W + BUILDING_PAD.l + BUILDING_PAD.r,
    ch: topPad + H + BUILDING_PAD.b,
    ox: BUILDING_PAD.l,
    oy: topPad,
    x: b.x * T - BUILDING_PAD.l,
    y: b.y * T - topPad,
  }
}

function drawRoof(ctx, L, D, xl, xr, top, bottom) {
  const rh = bottom - top
  const topInset = Math.round((xr - xl) * 0.2)
  for (let r = 0; r < rh; r++) {
    const inset = Math.round(topInset * (1 - r / (rh - 1)))
    const xs = xl + inset
    const xe = xr - inset
    const y = top + r
    const band = Math.floor(r / 4)
    const br = r % 4
    rect(ctx, br === 3 ? D : L, xs, y, xe - xs, 1)
    if (br < 3) for (let x = xs + (band % 2) * 3 + 2; x < xe - 1; x += 6) rect(ctx, D, x, y, 1, 1)
    rect(ctx, D, xs + 1, y, 2, 1) // hip facets
    rect(ctx, D, xe - 3, y, 2, 1)
    rect(ctx, P.outline, xs, y, 1, 1)
    rect(ctx, P.outline, xe - 1, y, 1, 1)
  }
  rect(ctx, P.outline, xl + topInset, top, xr - xl - topInset * 2, 1)
  ctx.globalAlpha = 0.4
  rect(ctx, P.bubble, xl + topInset + 3, top + 1, xr - xl - topInset * 2 - 6, 1)
  ctx.globalAlpha = 1
  rect(ctx, D, xl, bottom - 3, xr - xl, 2) // eave lip
  rect(ctx, P.outline, xl, bottom - 1, xr - xl, 1)
}

function drawWindow(ctx, x, y, lit) {
  rect(ctx, P.outline, x - 1, y - 1, 12, 12)
  rect(ctx, P.wood2, x, y, 10, 10)
  rect(ctx, lit ? P.glow : P.glass, x + 1, y + 1, 8, 8)
  if (lit) {
    rect(ctx, P.ember, x + 1, y + 5, 8, 4)
  } else {
    rect(ctx, P.water3, x + 2, y + 2, 2, 1)
    rect(ctx, P.water3, x + 2, y + 3, 1, 1)
  }
  rect(ctx, P.wood2, x + 4, y + 1, 2, 8) // mullions
  rect(ctx, P.wood2, x + 1, y + 4, 8, 2)
  rect(ctx, P.wood3, x - 1, y + 10, 12, 1) // sill
  ctx.globalAlpha = 0.3
  rect(ctx, P.outline, x, y + 11, 11, 1)
  ctx.globalAlpha = 1
}

function drawArch(ctx, cx, y, r) {
  for (let i = 0; i <= r; i++) {
    const half = Math.floor(Math.sqrt(r * r - i * i + 0.5))
    rect(ctx, P.outline, cx - half - 1, y - i, half * 2 + 2, 1)
  }
  for (let i = 0; i < r; i++) {
    const half = Math.floor(Math.sqrt((r - 1) * (r - 1) - i * i + 0.5))
    rect(ctx, P.glass, cx - half, y - i, half * 2, 1)
  }
  rect(ctx, P.water3, cx - 3, y - 3, 1, 1)
}

/** Pre-render one building. Returns { canvas, x, y, ...layout, smoke } in world coordinates. */
export function makeBuildingSprite(b) {
  const L = buildingLayout(b)
  const { canvas, ctx } = makeCanvas(L.cw, L.ch)
  const { W, H, ox, oy, topPad } = L
  const [roofL, roofD] = ROOFS[b.roof]
  const wall = WALLS[b.kind] ?? WALLS.house
  const roofTop = topPad - 14
  const eaveY = oy + Math.round(H * 0.42)
  const cx = ox + (b.door.x - b.x) * T + T / 2

  // drop shadow (down-right)
  ctx.globalAlpha = 0.3
  rect(ctx, P.outline, ox + W, eaveY + 2, 7, oy + H + 3 - eaveY - 2)
  rect(ctx, P.outline, ox + 5, oy + H, W + 2, 3)
  ctx.globalAlpha = 1

  // walls
  rect(ctx, P.outline, ox, eaveY, W, oy + H - eaveY)
  rect(ctx, wall.base, ox + 1, eaveY, W - 2, oy + H - eaveY - 1)
  for (let y = eaveY + 4, row = 0; y < oy + H - 3; y += 4, row++) {
    rect(ctx, wall.line, ox + 1, y, W - 2, 1)
    if (wall.brick) {
      for (let x = ox + 1 + (row % 2) * 4; x < ox + W - 1; x += 8) rect(ctx, wall.line, x, y - 3, 1, 3)
    }
  }
  rect(ctx, P.stone2, ox + 1, oy + H - 3, W - 2, 2) // foundation
  rect(ctx, P.stone1, ox + 1, oy + H - 2, W - 2, 1)

  // hall: stone columns flanking the facade
  if (b.kind === 'hall') {
    for (const x of [ox + 2, ox + W - 8]) {
      rect(ctx, P.outline, x - 1, eaveY + 2, 8, oy + H - eaveY - 4)
      rect(ctx, P.stone3, x, eaveY + 3, 6, oy + H - eaveY - 6)
      rect(ctx, P.stone2, x + 4, eaveY + 3, 2, oy + H - eaveY - 6)
      rect(ctx, P.stone3, x - 1, eaveY + 3, 8, 2)
      rect(ctx, P.stone2, x - 1, oy + H - 6, 8, 2)
    }
  }

  // name board over the door (drawn below, after the windows); windows it would cover are skipped
  const signText = b.label.toUpperCase()
  const signW = measureText(signText) + 8
  const signL = cx - Math.ceil(signW / 2)

  // windows
  const winY = eaveY + 7
  for (let k = -3; k <= 3; k++) {
    if (k === 0) continue
    const c = cx + k * 24
    if (Math.abs(k) < 1 || c - 5 < ox + 4 || c + 5 > ox + W - 4) continue
    if (c + 6 > signL - 2 && c - 6 < signL + signW + 2) continue
    if (b.kind === 'hall' && (c - 5 < ox + 10 || c + 5 > ox + W - 10)) continue
    drawWindow(ctx, c - 5, winY, b.kind === 'forge')
  }

  // door
  const dw = 12
  const dh = 13
  const dx = cx - dw / 2
  const dy = oy + H - 3 - dh
  rect(ctx, P.outline, dx - 1, dy - 1, dw + 2, dh + 1)
  rect(ctx, P.wood2, dx, dy, dw, dh)
  rect(ctx, P.wood3, dx, dy, dw, 1)
  rect(ctx, P.wood1, dx + 4, dy + 1, 1, dh - 1)
  rect(ctx, P.wood1, dx + 8, dy + 1, 1, dh - 1)
  rect(ctx, P.wood3, dx + 1, dy + 1, 1, dh - 1)
  rect(ctx, P.glow, dx + dw - 3, dy + 7, 1, 2)
  rect(ctx, P.stone3, dx - 2, oy + H - 3, dw + 4, 2) // step
  rect(ctx, P.stone2, dx - 2, oy + H - 1, dw + 4, 1)
  if (b.kind === 'hall' || b.kind === 'library') drawArch(ctx, cx, dy - 2, 6)

  // hanging name board: bracket + chains + wooden frame + parchment + name in the pixel font
  const boardY = eaveY + 5
  rect(ctx, P.wood1, signL + 1, eaveY + 3, signW - 2, 1)
  rect(ctx, P.outline, signL + 3, eaveY + 4, 1, 2)
  rect(ctx, P.outline, signL + signW - 4, eaveY + 4, 1, 2)
  rect(ctx, P.outline, signL, boardY, signW, 11)
  rect(ctx, P.wood3, signL + 1, boardY + 1, signW - 2, 9)
  rect(ctx, P.bubble, signL + 2, boardY + 2, signW - 4, 7)
  rect(ctx, roofD, signL + 2, boardY + 8, signW - 4, 1) // roof-coloured underline ties the sign to its building
  drawText(ctx, signText, signL + 4, boardY + 3, P.outline)

  // roof (drawn after walls so the eave overhangs them)
  drawRoof(ctx, roofL, roofD, ox - 4, ox + W + 4, roofTop, eaveY + 3)
  ctx.globalAlpha = 0.3
  rect(ctx, P.outline, ox + 1, eaveY + 3, W - 2, 3) // eave shadow on the wall
  ctx.globalAlpha = 1

  // dormer on the cosier buildings
  if (b.kind === 'house' || b.kind === 'post') {
    const mx = ox + Math.floor(W / 2) - 5
    const my = roofTop + 14
    rect(ctx, P.outline, mx - 1, my - 1, 12, 11)
    rect(ctx, roofD, mx, my, 10, 9)
    rect(ctx, P.glass, mx + 2, my + 2, 6, 6)
    rect(ctx, P.water3, mx + 3, my + 3, 1, 1)
    rect(ctx, P.plaster1, mx + 4, my + 2, 1, 6)
    rect(ctx, P.wood3, mx + 1, my + 8, 8, 1)
  }

  // forge chimney
  let smoke = null
  if (b.chimney) {
    const x = ox + b.chimney.dx * T + 3
    rect(ctx, P.outline, x - 1, 3, 12, roofTop + 24 - 3)
    rect(ctx, P.stone2, x, 4, 10, roofTop + 22 - 4)
    rect(ctx, P.stone1, x + 7, 4, 3, roofTop + 22 - 4)
    for (let y = 8; y < roofTop + 20; y += 4) rect(ctx, P.stone1, x, y, 10, 1)
    rect(ctx, P.outline, x - 2, 2, 14, 4)
    rect(ctx, P.stone3, x - 1, 3, 12, 2)
    rect(ctx, P.outline, x + 2, 2, 6, 1)
    smoke = { x: L.x + x + 5, y: L.y + 2 }
  }

  return { canvas, ...L, smoke }
}

// ---- trees ------------------------------------------------------------------------------
export const TREE = { w: 32, h: 40, baseY: 36 }

/** variant 0 round, 1 broad, 2 pine. Trunk base sits at y = TREE.baseY. */
export function makeTreeSprite(variant = 0) {
  const { canvas, ctx } = makeCanvas(TREE.w, TREE.h)
  const trunk = (h = 12) => {
    rect(ctx, P.wood2, 13, TREE.baseY - h, 6, h)
    rect(ctx, P.wood3, 13, TREE.baseY - h, 2, h)
    rect(ctx, P.wood1, 17, TREE.baseY - h, 2, h)
    rect(ctx, P.wood2, 12, TREE.baseY - 2, 8, 3) // root flare
    rect(ctx, P.wood1, 17, TREE.baseY - 1, 3, 2)
  }
  const speckle = (n, seed, cx, cy, r, col) => {
    for (let i = 0; i < n; i++) {
      const a = (hash(i, seed, 1) % 628) / 100
      const d = (hash(i, seed, 2) % 100) / 100
      rect(ctx, col, Math.round(cx + Math.cos(a) * r * d), Math.round(cy + Math.sin(a) * r * d), 1, 1)
    }
  }
  if (variant === 2) {
    trunk(6)
    // bottom tier first, smaller tiers stacked on top
    for (const [yb, wTier] of [[32, 24], [27, 20], [22, 16], [17, 11]]) {
      for (let i = 0; i < 8; i++) {
        const half = Math.round((wTier / 2) * ((i + 1) / 8))
        const y = yb - 8 + i
        rect(ctx, P.grass1, 16 - half, y, half * 2, 1)
        rect(ctx, P.grass2, 16 - half, y, Math.max(1, Math.round(half * 1.0)), 1)
        rect(ctx, P.grass3, 16 - half + 1, y, 1, 1)
      }
      rect(ctx, P.grass1, 16 - Math.round(wTier / 2), yb - 1, wTier, 1)
    }
    rect(ctx, P.grass4, 15, 7, 1, 2)
  } else {
    trunk(12)
    if (variant === 0) {
      disc(ctx, P.grass1, 16, 17, 14)
      disc(ctx, P.grass2, 15, 15, 12)
      disc(ctx, P.grass3, 12, 11, 7)
      disc(ctx, P.grass4, 10, 8, 3)
      speckle(14, 3, 17, 18, 10, P.grass1)
      speckle(8, 4, 12, 11, 6, P.grass4)
    } else {
      disc(ctx, P.grass1, 11, 19, 10)
      disc(ctx, P.grass1, 21, 18, 10)
      disc(ctx, P.grass1, 16, 12, 10)
      disc(ctx, P.grass2, 10, 17, 8)
      disc(ctx, P.grass2, 21, 16, 8)
      disc(ctx, P.grass2, 15, 10, 8)
      disc(ctx, P.grass3, 9, 14, 4)
      disc(ctx, P.grass3, 14, 8, 4)
      disc(ctx, P.grass4, 8, 12, 2)
      speckle(12, 7, 19, 19, 8, P.grass1)
      // a few berries
      rect(ctx, P.flowerPink, 20, 21, 1, 1)
      rect(ctx, P.flowerPink, 12, 22, 1, 1)
    }
  }
  outlineCanvas(canvas)
  ctx.globalCompositeOperation = 'destination-over'
  shadowEllipse(ctx, 17, TREE.baseY - 1, 11, 3, 0.3)
  ctx.globalCompositeOperation = 'source-over'
  return canvas
}

// ---- lamp, signs, mailbox ---------------------------------------------------------------
export const LAMP = { w: 16, h: 32, baseY: 29, lanternX: 8, lanternY: 7 }

export function makeLampSprite() {
  const { canvas, ctx } = makeCanvas(LAMP.w, LAMP.h)
  rect(ctx, P.stone2, 5, 26, 6, 3)
  rect(ctx, P.stone3, 5, 26, 6, 1)
  rect(ctx, P.stone1, 7, 10, 2, 17)
  rect(ctx, P.stone2, 7, 10, 1, 17)
  rect(ctx, P.stone1, 6, 24, 4, 2)
  rect(ctx, P.stone1, 3, 2, 10, 2) // cap
  rect(ctx, P.stone2, 5, 1, 6, 1)
  rect(ctx, P.stone1, 4, 4, 8, 7)
  rect(ctx, P.glow, 5, 5, 6, 5)
  rect(ctx, P.bubble, 6, 6, 2, 2)
  rect(ctx, P.stone1, 7, 4, 2, 7) // lantern bar
  rect(ctx, P.stone1, 4, 10, 8, 1)
  outlineCanvas(canvas)
  ctx.globalCompositeOperation = 'destination-over'
  shadowEllipse(ctx, 9, LAMP.baseY - 1, 6, 2, 0.3)
  ctx.globalCompositeOperation = 'source-over'
  return canvas
}

/** Warm light pool drawn every frame over the world; flickers slowly. */
export function drawLampGlow(ctx, sx, sy, t, seed, night = false) {
  const f = 0.5 + 0.5 * Math.sin(t * 5 + seed * 1.7) * Math.sin(t * 2.3 + seed)
  const boost = night ? 2.2 : 1
  const rx = night ? 26 : 15
  const ry = night ? 20 : 11
  ctx.globalAlpha = Math.min(0.42, (0.1 + f * 0.05) * boost)
  ellipse(ctx, P.glow, sx, sy + 2, rx, ry)
  ctx.globalAlpha = Math.min(0.55, (0.13 + f * 0.06) * boost)
  ellipse(ctx, P.glow, sx, sy + 2, Math.round(rx * 0.6), Math.round(ry * 0.6))
  ctx.globalAlpha = 0.5 + f * 0.3
  rect(ctx, P.glow, sx - 2, sy - 2, 5, 5)
  ctx.globalAlpha = 1
}

export const SIGN = { w: 20, h: 26, baseY: 23 }

/** Start signpost (big board) or small directional sign. */
export function makeSignSprite(big) {
  const { canvas, ctx } = makeCanvas(SIGN.w, SIGN.h)
  rect(ctx, P.wood2, 9, 10, 3, 14)
  rect(ctx, P.wood3, 9, 10, 1, 14)
  rect(ctx, P.wood1, 11, 10, 1, 14)
  if (big) {
    rect(ctx, P.wood2, 2, 2, 16, 11)
    rect(ctx, P.bubble, 3, 3, 14, 9)
    rect(ctx, P.wood1, 4, 5, 8, 1)
    rect(ctx, P.wood1, 4, 7, 10, 1)
    rect(ctx, P.wood1, 4, 9, 6, 1)
    rect(ctx, P.roofRedL, 13, 9, 3, 2) // little flag
    rect(ctx, P.wood3, 2, 2, 16, 1)
  } else {
    rect(ctx, P.wood2, 3, 5, 14, 7)
    rect(ctx, P.bubble, 4, 6, 12, 5)
    stamp(ctx, ['..#....', '..##...', '#####..', '..##...', '..#....'], 6, 6, { '#': P.wood1 })
    rect(ctx, P.wood3, 3, 5, 14, 1)
  }
  outlineCanvas(canvas)
  ctx.globalCompositeOperation = 'destination-over'
  shadowEllipse(ctx, 11, SIGN.baseY - 1, 6, 2, 0.3)
  ctx.globalCompositeOperation = 'source-over'
  return canvas
}

export const MAILBOX = { w: 14, h: 18, baseY: 15 }

export function makeMailboxSprite() {
  const { canvas, ctx } = makeCanvas(MAILBOX.w, MAILBOX.h)
  rect(ctx, P.wood2, 6, 9, 2, 6)
  rect(ctx, P.wood1, 7, 9, 1, 6)
  rect(ctx, P.roofBlueL, 2, 2, 10, 8)
  rect(ctx, P.roofBlueD, 2, 8, 10, 2)
  rect(ctx, P.bubble, 3, 3, 3, 1) // glint
  rect(ctx, P.outline, 4, 5, 6, 1) // slot
  rect(ctx, P.shirt, 11, 1, 2, 4) // flag
  rect(ctx, P.roofRedD, 11, 4, 2, 1)
  outlineCanvas(canvas)
  ctx.globalCompositeOperation = 'destination-over'
  shadowEllipse(ctx, 8, MAILBOX.baseY - 1, 5, 2, 0.3)
  ctx.globalCompositeOperation = 'source-over'
  return canvas
}

// ---- player -----------------------------------------------------------------------------
export const PLAYER_DIRS = ['down', 'up', 'left', 'right']
const FRAME = 16

function drawBody(ctx, f, shirtX, shirtW) {
  // legs (walk: one leg lifted each frame) + shoes
  const lift = (leg) => (f === 1 && leg === 0) || (f === 2 && leg === 1) ? 1 : 0
  for (const leg of [0, 1]) {
    const x = shirtX + 1 + leg * 3
    const l = lift(leg)
    rect(ctx, P.trousers, x, 13 + l, 3, 2 - l)
    if (!l) rect(ctx, P.wood1, x, 14, 3, 1)
  }
  rect(ctx, P.shirt, shirtX, 9, shirtW, 4)
  rect(ctx, P.roofRedD, shirtX, 12, shirtW, 1)
}

function drawFrame(ctx, dir, f) {
  const swing = f === 1 ? 1 : f === 2 ? -1 : 0
  if (dir === 'down' || dir === 'up') {
    drawBody(ctx, f, 4, 8)
    rect(ctx, P.shirt, 3, 9 + swing, 1, 3)
    rect(ctx, P.shirt, 12, 9 - swing, 1, 3)
    rect(ctx, P.skin, 3, 12 + swing, 1, 1)
    rect(ctx, P.skin, 12, 12 - swing, 1, 1)
    if (dir === 'down') {
      rect(ctx, P.skin, 4, 3, 8, 6)
      rect(ctx, P.hair, 4, 1, 8, 3)
      rect(ctx, P.hair, 3, 2, 1, 4)
      rect(ctx, P.hair, 12, 2, 1, 4)
      rect(ctx, P.hair, 4, 3, 3, 1)
      rect(ctx, P.hair, 9, 3, 3, 1)
      rect(ctx, P.outline, 6, 6, 1, 2)
      rect(ctx, P.outline, 9, 6, 1, 2)
      rect(ctx, P.flowerPink, 5, 8, 1, 1)
      rect(ctx, P.flowerPink, 10, 8, 1, 1)
    } else {
      rect(ctx, P.hair, 4, 1, 8, 7)
      rect(ctx, P.hair, 3, 2, 1, 5)
      rect(ctx, P.hair, 12, 2, 1, 5)
      rect(ctx, P.skin, 5, 8, 6, 1)
      rect(ctx, P.roofRedD, 6, 3, 2, 1) // hair shine
    }
  } else {
    // facing left (right is mirrored)
    const legs = [
      [[5, 2], [8, 2]],
      [[4, 2], [9, 1]],
      [[5, 1], [8, 2]],
    ][f]
    for (const [x, len] of legs) {
      rect(ctx, P.trousers, x, 15 - len, 3, len)
      if (len === 2) rect(ctx, P.wood1, x, 14, 3, 1)
    }
    rect(ctx, P.shirt, 5, 9, 6, 4)
    rect(ctx, P.roofRedD, 5, 12, 6, 1)
    rect(ctx, P.skin, 4, 3, 7, 6)
    rect(ctx, P.hair, 4, 1, 8, 3)
    rect(ctx, P.hair, 9, 3, 3, 5)
    rect(ctx, P.hair, 4, 3, 2, 1)
    rect(ctx, P.outline, 5, 6, 1, 2)
    rect(ctx, P.flowerPink, 5, 8, 1, 1)
    const ax = 7 - swing
    rect(ctx, P.roofRedD, ax, 9, 2, 3)
    rect(ctx, P.skin, ax, 12, 2, 1)
  }
}

/** 48x64 sheet: columns = idle / walk A / walk B, rows = down, up, left, right. */
export function makePlayerSheet() {
  const { canvas, ctx } = makeCanvas(FRAME * 3, FRAME * 4)
  PLAYER_DIRS.forEach((dir, row) => {
    for (let f = 0; f < 3; f++) {
      const tmp = makeCanvas(FRAME, FRAME)
      drawFrame(tmp.ctx, dir === 'right' ? 'left' : dir, f)
      outlineCanvas(tmp.canvas)
      if (dir === 'right') {
        ctx.save()
        ctx.translate(f * FRAME + FRAME, row * FRAME)
        ctx.scale(-1, 1)
        ctx.drawImage(tmp.canvas, 0, 0)
        ctx.restore()
      } else {
        ctx.drawImage(tmp.canvas, f * FRAME, row * FRAME)
      }
    }
  })
  return canvas
}

/** Seconds per leg swap at walking pace (one footstep sound per swap). */
export const WALK_FRAME_T = 0.24

/** player = { x, y (feet), facing, moving, animT }. sx/sy = camera offset (integers). */
export function drawPlayer(ctx, sheet, player, camX, camY, t) {
  const row = Math.max(0, PLAYER_DIRS.indexOf(player.facing))
  const frame = player.moving ? 1 + (Math.floor(player.animT / WALK_FRAME_T) % 2) : 0
  const bob = player.moving ? 0 : Math.floor(t / 0.5) % 2 === 0 ? 0 : -1
  const fx = Math.round(player.x) - camX
  const fy = Math.round(player.y) - camY
  shadowEllipse(ctx, fx, fy - 1, 5, 2, 0.3)
  ctx.drawImage(sheet, frame * FRAME, row * FRAME, FRAME, FRAME, fx - 8, fy - 15 + bob, FRAME, FRAME)
}

// ---- chimney smoke ----------------------------------------------------------------------
export function createSmoke() {
  const puffs = []
  let acc = 0
  let n = 0
  return {
    update(dt) {
      acc += dt
      while (acc >= 0.4) {
        acc -= 0.4
        n++
        puffs.push({ age: 0, life: 2.4 + (hash(n, 1) % 100) / 200, jx: (hash(n, 2) % 5) - 2, seed: hash(n, 3) % 100 })
      }
      for (const p of puffs) p.age += dt
      while (puffs.length && puffs[0].age > puffs[0].life) puffs.shift()
    },
    /** ox, oy = screen position of the chimney mouth. */
    draw(ctx, ox, oy) {
      for (const p of puffs) {
        const k = p.age / p.life
        const r = 1.5 + k * 3.5
        const x = ox + p.jx + p.age * 5 + Math.sin(p.age * 3 + p.seed) * 1.5
        const y = oy - p.age * 14
        ctx.globalAlpha = Math.max(0, 0.85 * (1 - k))
        ctx.fillStyle = k < 0.35 ? P.stone1 : k < 0.7 ? P.stone2 : P.stone3
        const s = Math.max(2, Math.round(r * 2))
        ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s)
      }
      ctx.globalAlpha = 1
    },
    get count() { return puffs.length },
  }
}

// Contract: docs/contracts/world.md
// Small shared helpers for procedural drawing. Nothing here touches a canvas at import time.
import { PALETTE as P } from './palette.js'

/** Deterministic integer hash of a tile coordinate (never Math.random: the ground must be stable). */
export function hash(x, y, s = 0) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return (n ^ (n >>> 16)) >>> 0
}
export const rnd = (x, y, s = 0) => hash(x, y, s) / 4294967296

export function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  return { canvas: c, ctx }
}

export function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** Pixel-crisp filled disc via scanlines. */
export function disc(ctx, color, cx, cy, r) {
  ctx.fillStyle = color
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r + r * 0.8 - dy * dy + 0.25))
    if (half < 0) continue
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1)
  }
}

/** Pixel-crisp filled ellipse via scanlines. */
export function ellipse(ctx, color, cx, cy, rx, ry) {
  ctx.fillStyle = color
  for (let dy = -ry; dy <= ry; dy++) {
    const t = 1 - (dy * dy) / (ry * ry + 0.5)
    const half = Math.floor(rx * Math.sqrt(Math.max(t, 0)) + 0.5)
    ctx.fillRect(cx - half, cy + dy, half * 2, 1)
  }
}

/** Translucent plum shadow. */
export function shadowEllipse(ctx, cx, cy, rx, ry, alpha = 0.3) {
  const prev = ctx.globalAlpha
  ctx.globalAlpha = alpha
  ellipse(ctx, P.outline, cx, cy, rx, ry)
  ctx.globalAlpha = prev
}

/** Paint a plum 1 px outline around every opaque pixel of a canvas (needs a 1 px transparent margin). */
export function outlineCanvas(canvas, color = P.outline) {
  const ctx = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const src = ctx.getImageData(0, 0, w, h)
  const a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src.data[(y * w + x) * 4 + 3])
  ctx.fillStyle = color
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a(x, y) > 0) continue
      if (a(x - 1, y) > 0 || a(x + 1, y) > 0 || a(x, y - 1) > 0 || a(x, y + 1) > 0) ctx.fillRect(x, y, 1, 1)
    }
  }
}

/** Stamp a bitmap given as strings; chars map to colours through `colors`, '.' is transparent. */
export function stamp(ctx, rows, x, y, colors) {
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const col = colors[rows[r][c]]
      if (!col) continue
      ctx.fillStyle = col
      ctx.fillRect(x + c, y + r, 1, 1)
    }
  }
}

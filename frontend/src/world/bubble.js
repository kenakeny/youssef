// Contract: docs/contracts/world.md
// Pixel speech/prompt bubble: cream box, plum outline, cut corners, tail, inverted key-cap pills.
import { drawText, measureText } from './font.js'
import { PALETTE as P } from './palette.js'
import { rect } from './util.js'

const ROW_H = 8 // pill height 7 + 1 gap
const PAD_X = 3
const PAD_Y = 2

/** Word-wrap text into lines that fit within maxPx in the bitmap font. */
export function wrapText(text, maxPx = 170) {
  const words = String(text).trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const lines = []
  let line = words[0]
  for (let i = 1; i < words.length; i++) {
    const next = `${line} ${words[i]}`
    if (measureText(next) <= maxPx) {
      line = next
    } else {
      lines.push(line)
      line = words[i]
    }
  }
  lines.push(line)
  return lines
}

/** lines: [{ key?: string, text: string }]. Pure, so it can be unit-tested. */
export function bubbleLayout(lines) {
  const keyW = Math.max(0, ...lines.map((l) => (l.key ? measureText(l.key) + 4 : 0)))
  const textW = Math.max(0, ...lines.map((l) => measureText(l.text)))
  const gap = keyW ? 3 : 0
  return {
    keyW,
    gap,
    w: PAD_X * 2 + keyW + gap + textW,
    h: PAD_Y * 2 + lines.length * ROW_H - 1,
  }
}

function cutBox(ctx, color, x, y, w, h) {
  rect(ctx, color, x + 1, y, w - 2, h)
  rect(ctx, color, x, y + 1, w, h - 2)
}

/**
 * Draw a bubble whose tail points at (cx, bottomY). Bobs 1 px and stays inside the view.
 * Returns the box rect.
 */
export function drawBubble(ctx, cx, bottomY, lines, t, view = { w: 320, h: 180 }) {
  const { keyW, gap, w, h } = bubbleLayout(lines)
  const bob = Math.floor(t * 2) % 2 === 0 ? 0 : -1
  const x = Math.min(Math.max(Math.round(cx - w / 2), 3), view.w - w - 3)
  const y = Math.max(3, Math.round(bottomY) - h - 5 + bob)
  const tx = Math.min(Math.max(Math.round(cx), x + 5), x + w - 6)

  cutBox(ctx, P.outline, x - 1, y - 1, w + 2, h + 2)
  cutBox(ctx, P.bubble, x, y, w, h)
  // tail
  rect(ctx, P.bubble, tx - 2, y + h, 5, 1)
  rect(ctx, P.outline, tx - 2, y + h + 1, 1, 1)
  rect(ctx, P.outline, tx + 2, y + h + 1, 1, 1)
  rect(ctx, P.bubble, tx - 1, y + h + 1, 3, 1)
  rect(ctx, P.outline, tx - 1, y + h + 2, 1, 1)
  rect(ctx, P.outline, tx + 1, y + h + 2, 1, 1)
  rect(ctx, P.bubble, tx, y + h + 2, 1, 1)
  rect(ctx, P.outline, tx, y + h + 3, 1, 1)

  lines.forEach((l, i) => {
    const ly = y + PAD_Y + i * ROW_H
    if (l.key) {
      const kw = measureText(l.key) + 4
      cutBox(ctx, P.outline, x + PAD_X, ly, kw, 7)
      drawText(ctx, l.key, x + PAD_X + 2, ly + 1, P.bubble)
    }
    drawText(ctx, l.text, x + PAD_X + keyW + gap, ly + 1, P.outline)
  })
  return { x, y, w, h }
}

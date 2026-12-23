import { useEffect, useRef, useState } from 'react'

const BITMAP = [
  '1000100111110010001',
  '1001000100000011001',
  '1010000100000011101',
  '1100000111100010111',
  '1010000100000010011',
  '1001000100000010001',
  '1000100111110010001',
]

const SIZE = 340
const CELL = 13
const MODES = ['playful', 'bouncy', 'orbit']

export default function KenCanvas({ palette }) {
  const canvasRef = useRef(null)
  const paletteRef = useRef(palette)
  paletteRef.current = palette

  const [modeIndex, setModeIndex] = useState(0)
  const modeRef = useRef(0)
  modeRef.current = modeIndex

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const cols = BITMAP[0].length
    const rows = BITMAP.length
    const startX = (SIZE - cols * CELL) / 2
    const startY = (SIZE - rows * CELL) / 2 - 4

    const blocks = []
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (BITMAP[r][c] === '1') {
          const letterIdx = c < 6 ? 0 : c < 13 ? 1 : 2
          const hx = startX + c * CELL
          const hy = startY + r * CELL
          blocks.push({
            hx,
            hy,
            x: reducedMotion ? hx : hx + (Math.random() - 0.5) * 48,
            y: reducedMotion ? hy : hy + (Math.random() - 0.5) * 48,
            vx: 0,
            vy: 0,
            letterIdx,
            phase: c * 0.35 + r * 0.25,
            rot: 0,
            vrot: 0,
          })
        }
      }
    }

    const sparks = Array.from({ length: 14 }, (_, i) => ({
      x: 28 + Math.random() * (SIZE - 56),
      y: 28 + Math.random() * (SIZE - 56),
      r: 2 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      ci: i % 4,
    }))

    const pointer = { x: SIZE / 2, y: SIZE / 2, active: false }

    const toLocal = (e) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((e.clientX - rect.left) / rect.width) * SIZE,
        y: ((e.clientY - rect.top) / rect.height) * SIZE,
      }
    }

    const onMove = (e) => {
      const pt = toLocal(e)
      pointer.x = pt.x
      pointer.y = pt.y
      pointer.active = true
    }
    const onLeave = () => { pointer.active = false }
    const onClick = (e) => {
      const pt = toLocal(e)
      setModeIndex((m) => (m + 1) % MODES.length)
      if (reducedMotion) return
      for (const b of blocks) {
        const dx = b.x - pt.x
        const dy = b.y - pt.y
        const dist = Math.max(18, Math.hypot(dx, dy))
        const kick = 150 / dist
        b.vx += (dx / dist) * kick * 4.2 + (Math.random() - 0.5) * 4
        b.vy += (dy / dist) * kick * 4.2 - 3.5
        b.vrot += (Math.random() - 0.5) * 0.35
      }
    }

    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('click', onClick)

    let rafId = 0
    const draw = (t) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== SIZE * dpr) {
        canvas.width = SIZE * dpr
        canvas.height = SIZE * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)

      const p = paletteRef.current
      const colors = [p.a1, p.a2, p.a3, p.a4]
      const mode = modeRef.current

      for (const s of sparks) {
        if (!reducedMotion) {
          s.x += s.vx
          s.y += s.vy
          if (s.x < 18 || s.x > SIZE - 18) s.vx *= -1
          if (s.y < 18 || s.y > SIZE - 18) s.vy *= -1
        }
        ctx.globalAlpha = 0.42
        ctx.fillStyle = colors[s.ci]
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      for (const b of blocks) {
        if (!reducedMotion) {
          const waveY = Math.sin(t * 0.003 + b.phase) * (mode === 1 ? 7 : 3.5)
          const waveX = mode === 2 ? Math.cos(t * 0.0025 + b.phase) * 5 : 0
          const tx = b.hx + waveX
          const ty = b.hy + waveY

          b.vx += (tx - b.x) * 0.085
          b.vy += (ty - b.y) * 0.085

          if (pointer.active) {
            const dx = b.x + CELL / 2 - pointer.x
            const dy = b.y + CELL / 2 - pointer.y
            const d = Math.hypot(dx, dy)
            if (d < 64 && d > 0.1) {
              const f = (1 - d / 64) * 2.4
              b.vx += (dx / d) * f
              b.vy += (dy / d) * f
              b.vrot += dx > 0 ? 0.02 : -0.02
            }
          }

          b.vx *= 0.84
          b.vy *= 0.84
          b.x += b.vx
          b.y += b.vy
          b.vrot += -b.rot * 0.1
          b.vrot *= 0.82
          b.rot += b.vrot
        }

        ctx.save()
        ctx.translate(b.x + CELL / 2, b.y + CELL / 2)
        ctx.rotate(b.rot)
        ctx.fillStyle = colors[b.letterIdx]
        if (ctx.roundRect) {
          ctx.beginPath()
          ctx.roundRect(-CELL / 2 + 1, -CELL / 2 + 1, CELL - 2.2, CELL - 2.2, 3)
          ctx.fill()
        } else {
          ctx.fillRect(-CELL / 2 + 1, -CELL / 2 + 1, CELL - 2.2, CELL - 2.2)
        }
        ctx.restore()
      }

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(rafId)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <div className="pf-ken-frame">
      <canvas
        ref={canvasRef}
        className="pf-ken-canvas"
        aria-label="Interactive playful KEN block illustration"
      />
      <div className="pf-ken-caption" aria-hidden="true">
        <span>hover or click KEN</span>
        <span className="pf-ken-mode">{MODES[modeIndex]}</span>
      </div>
    </div>
  )
}

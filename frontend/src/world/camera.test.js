import { describe, it, expect } from 'vitest'
import { desiredCamera, updateCamera, snapCamera } from './camera.js'

const view = { w: 320, h: 180 }
const map = { w: 640, h: 480 }

describe('camera', () => {
  it('centres on the target away from edges', () => {
    expect(desiredCamera({ x: 300, y: 200 }, view, map)).toEqual({ x: 140, y: 110 })
  })

  it('clamps at all four edges', () => {
    expect(desiredCamera({ x: 0, y: 200 }, view, map).x).toBe(0)
    expect(desiredCamera({ x: 9999, y: 200 }, view, map).x).toBe(map.w - view.w)
    expect(desiredCamera({ x: 300, y: 0 }, view, map).y).toBe(0)
    expect(desiredCamera({ x: 300, y: 9999 }, view, map).y).toBe(map.h - view.h)
  })

  it('centres a map that is smaller than the view', () => {
    expect(desiredCamera({ x: 10, y: 10 }, view, { w: 160, h: 100 })).toEqual({ x: -80, y: -40 })
  })

  it('converges toward the target and never overshoots', () => {
    const cam = { x: 0, y: 0 }
    const target = { x: 400, y: 300 }
    let prev = Infinity
    for (let i = 0; i < 240; i++) {
      updateCamera(cam, target, 1 / 60, view, map)
      const d = Math.hypot(240 - cam.x, 210 - cam.y)
      expect(d).toBeLessThanOrEqual(prev + 1e-9)
      prev = d
    }
    expect(cam.x).toBeCloseTo(240, 0)
    expect(cam.y).toBeCloseTo(210, 0)
  })

  it('snapCamera jumps immediately', () => {
    const cam = { x: 0, y: 0 }
    snapCamera(cam, { x: 300, y: 200 }, view, map)
    expect(cam).toEqual({ x: 140, y: 110 })
  })
})

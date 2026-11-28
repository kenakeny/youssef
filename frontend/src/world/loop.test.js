import { describe, it, expect } from 'vitest'
import { advance, createLoop, STEP } from './loop.js'

describe('advance', () => {
  it('runs one step per 1/60 s and keeps the remainder', () => {
    const a = advance(0, STEP)
    expect(a.steps).toBe(1)
    expect(a.acc).toBeCloseTo(0, 9)
    const b = advance(0, STEP * 2.5)
    expect(b.steps).toBe(2)
    expect(b.acc).toBeCloseTo(STEP * 0.5, 9)
  })

  it('accumulates small frames until a step is due', () => {
    let acc = 0
    let total = 0
    for (let i = 0; i < 4; i++) {
      const r = advance(acc, STEP / 4)
      acc = r.acc
      total += r.steps
    }
    expect(total).toBe(1)
  })

  it('caps steps per frame and drops the backlog', () => {
    const r = advance(0, 0.25)
    expect(r.steps).toBe(5)
    expect(r.acc).toBeLessThan(STEP)
  })

  it('clamps huge dt (tab was hidden)', () => {
    expect(advance(0, 60, STEP, 100).steps).toBeLessThanOrEqual(15) // 0.25 s / (1/60)
  })

  it('ignores negative dt', () => {
    expect(advance(0, -1).steps).toBe(0)
  })
})

describe('createLoop', () => {
  function fakeRaf() {
    let cb = null
    let id = 0
    return {
      raf: (fn) => { cb = fn; return ++id },
      caf: () => { cb = null },
      tick: (ts) => { const f = cb; cb = null; f?.(ts) },
      pending: () => cb !== null,
    }
  }

  it('updates at a fixed step and renders every frame', () => {
    const f = fakeRaf()
    let updates = 0
    let renders = 0
    const loop = createLoop({ update: () => updates++, render: () => renders++, raf: f.raf, caf: f.caf })
    loop.start()
    f.tick(0)
    f.tick(1000 / 30) // 2 steps
    expect(updates).toBe(2)
    expect(renders).toBe(2)
  })

  it('does neither update nor render while paused, and resumes without a catch-up burst', () => {
    const f = fakeRaf()
    let updates = 0
    let renders = 0
    const loop = createLoop({ update: () => updates++, render: () => renders++, raf: f.raf, caf: f.caf })
    loop.start()
    f.tick(0)
    f.tick(16.7)
    loop.pause()
    const u = updates
    const r = renders
    expect(f.pending()).toBe(false)
    f.tick(5000)
    expect(updates).toBe(u)
    expect(renders).toBe(r)
    loop.resume()
    f.tick(10000) // first frame after resume has dt = 0
    expect(updates).toBe(u)
    f.tick(10000 + 1000 / 60)
    expect(updates).toBe(u + 1)
  })

  it('renderOnce redraws while paused; stop halts everything', () => {
    const f = fakeRaf()
    let renders = 0
    const loop = createLoop({ update() {}, render: () => renders++, raf: f.raf, caf: f.caf })
    loop.start()
    loop.pause()
    loop.renderOnce()
    expect(renders).toBe(1)
    loop.stop()
    expect(loop.running).toBe(false)
    f.tick(100)
    expect(renders).toBe(1)
  })
})

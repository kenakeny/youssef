// Contract: docs/contracts/world.md
// Fixed-timestep loop: update at 60 Hz, render once per animation frame.
export const STEP = 1 / 60

/** Pure accumulator step. Returns how many fixed updates to run and the leftover time. */
export function advance(acc, dt, step = STEP, maxSteps = 5) {
  acc += Math.min(Math.max(dt, 0), 0.25)
  let steps = 0
  while (acc + 1e-9 >= step && steps < maxSteps) {
    acc -= step
    steps++
  }
  if (steps === maxSteps && acc >= step) acc %= step // drop the backlog instead of spiralling
  return { steps, acc: Math.max(acc, 0) }
}

/**
 * createLoop({ update(dt), render(), raf?, caf? })
 * While paused neither update nor render runs, so the last drawn frame stays on screen.
 */
export function createLoop({ update, render, raf, caf } = {}) {
  const request = raf ?? ((cb) => requestAnimationFrame(cb))
  const cancel = caf ?? ((id) => cancelAnimationFrame(id))
  let id = 0
  let running = false
  let paused = false
  let last = null
  let acc = 0

  function frame(ts) {
    if (!running || paused) return
    id = request(frame)
    const dt = last == null ? 0 : (ts - last) / 1000
    last = ts
    const r = advance(acc, dt)
    acc = r.acc
    for (let i = 0; i < r.steps; i++) update(STEP)
    render()
  }

  function schedule() {
    last = null // no giant catch-up dt after a pause
    acc = 0
    id = request(frame)
  }

  return {
    start() {
      if (running) return
      running = true
      paused = false
      schedule()
    },
    pause() {
      if (!running || paused) return
      paused = true
      cancel(id)
    },
    resume() {
      if (!running || !paused) return
      paused = false
      schedule()
    },
    stop() {
      running = false
      paused = false
      cancel(id)
    },
    /** Redraw without advancing time (after a resize while paused). */
    renderOnce() {
      render()
    },
    get running() { return running },
    get paused() { return paused },
  }
}

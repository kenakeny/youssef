// Contract: docs/contracts/world.md
// Pure camera maths. cam = { x, y } top-left in world px (floats; round only when drawing).

function clampAxis(v, view, map) {
  if (map <= view) return (map - view) / 2 // map smaller than the view: centre it
  return Math.min(Math.max(v, 0), map - view)
}

/** Top-left camera position that centres `target`, clamped to the map. */
export function desiredCamera(target, view, mapPx) {
  return {
    x: clampAxis(target.x - view.w / 2, view.w, mapPx.w),
    y: clampAxis(target.y - view.h / 2, view.h, mapPx.h),
  }
}

/** Exponential smoothing toward the target; frame-rate independent. */
export function updateCamera(cam, target, dt, view, mapPx, k = 8) {
  const d = desiredCamera(target, view, mapPx)
  const a = 1 - Math.exp(-k * dt)
  cam.x += (d.x - cam.x) * a
  cam.y += (d.y - cam.y) * a
  return cam
}

/** Jump straight to the target (teleports, first frame). */
export function snapCamera(cam, target, view, mapPx) {
  const d = desiredCamera(target, view, mapPx)
  cam.x = d.x
  cam.y = d.y
  return cam
}

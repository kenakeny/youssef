// Contract: docs/contracts/ui.md (Focus navigation)
// Spatial navigation for the topmost open layer (panel / pause menu).
import { createContext, createElement, useCallback, useContext, useEffect, useRef } from 'react'

const FOCUSABLE = '[data-focusable]'
const DIRS = ['up', 'down', 'left', 'right']

/**
 * Pick the best candidate in direction `dir`. Pure.
 * `primary` = centre distance along the direction; `ortho` = gap between the two rects on the
 * perpendicular axis (0 when they overlap, so wide cards under a small tab are still reachable).
 * Must be ahead of us and inside a ~63° cone; lowest primary + 2*ortho wins.
 */
export function pickNext(from, candidates, dir) {
  const cx = (r) => r.left + r.width / 2
  const cy = (r) => r.top + r.height / 2
  const gap = (a0, a1, b0, b1) => Math.max(0, Math.max(a0, b0) - Math.min(a1, b1))
  let best = null
  let bestScore = Infinity
  for (const c of candidates) {
    const r = c.rect
    const dx = cx(r) - cx(from)
    const dy = cy(r) - cy(from)
    const horizontal = dir === 'left' || dir === 'right'
    const primary = dir === 'right' ? dx : dir === 'left' ? -dx : dir === 'down' ? dy : -dy
    const ortho = horizontal
      ? gap(from.top, from.top + from.height, r.top, r.top + r.height)
      : gap(from.left, from.left + from.width, r.left, r.left + r.width)
    if (primary <= 1 || ortho > primary * 2) continue
    const score = primary + ortho * 2
    if (score < bestScore) { bestScore = score; best = c }
  }
  return best
}

const reducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function createFocusStack(input, { doc = document } = {}) {
  const layers = []
  const top = () => layers[layers.length - 1]
  const isTextEl = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')

  const usable = (el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.closest('[hidden]')
  const within = (root) => (root ? [...root.querySelectorAll(FOCUSABLE)].filter(usable) : [])
  const focusables = (layer) => within(layer.root)

  function setFocus(el) {
    el.focus({ preventScroll: true })
    el.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }

  function focusFirst(layer) {
    const root = layer.root
    if (!root || !root.isConnected) return
    const el = root.querySelector('[data-autofocus]')
      ?? within(root.querySelector('[data-panel-body]'))[0]
      ?? focusables(layer)[0]
    if (el) setFocus(el)
  }

  const current = (layer) => {
    const a = doc.activeElement
    const el = a?.closest?.(FOCUSABLE)
    return el && layer.root.contains(el) && focusables(layer).includes(el) ? el : null
  }

  function move(layer, dir) {
    const from = current(layer)
    if (!from) return focusFirst(layer)
    const fromRect = from.getBoundingClientRect()
    const cands = focusables(layer)
      .filter((el) => el !== from)
      .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    const next = pickNext(fromRect, cands, dir)
    if (next) return setFocus(next.el)
    if (dir === 'up' || dir === 'down') {
      const sc = layer.root.querySelector('[data-scroll]')
      if (sc) sc.scrollBy?.({ top: (dir === 'down' ? 1 : -1) * sc.clientHeight * 0.6, behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
  }

  function confirm(layer) {
    const el = current(layer)
    if (!el) return focusFirst(layer)
    if (el.hasAttribute('data-field')) {
      const inner = el.querySelector('input,textarea')
      if (inner) { inner.focus(); return }
    }
    el.click()
  }

  function back(layer) {
    const a = doc.activeElement
    if (isTextEl(a) && layer.root.contains(a)) {
      const wrap = a.closest(FOCUSABLE)
      if (wrap) { wrap.focus(); return }
    }
    layer.onBack?.()
  }

  const offs = []
  for (const d of DIRS) offs.push(input.on(d, () => { const l = top(); if (l) move(l, d) }))
  offs.push(input.on('confirm', () => { const l = top(); if (l) confirm(l) }))
  offs.push(input.on('back', () => { const l = top(); if (l) back(l) }))
  offs.push(input.on('tabPrev', () => { const l = top(); l?.onTabPrev?.() }))
  offs.push(input.on('tabNext', () => { const l = top(); l?.onTabNext?.() }))

  let lastX = null
  let lastY = null
  offs.push(input.onPointer((ev) => {
    if (ev.type !== 'move') return
    const moved = ev.x !== lastX || ev.y !== lastY
    lastX = ev.x
    lastY = ev.y
    const l = top()
    if (!moved || !l) return
    if (isTextEl(doc.activeElement) && l.root.contains(doc.activeElement)) return // don't steal focus while typing
    const el = ev.target?.closest?.(FOCUSABLE)
    if (el && l.root.contains(el) && el !== doc.activeElement && focusables(l).includes(el)) el.focus({ preventScroll: true })
  }))

  return {
    push(layer) {
      layer.restoreTo = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null
      layers.push(layer)
      queueMicrotask(() => { if (layers.includes(layer) && top() === layer) focusFirst(layer) })
    },
    pop(layer) {
      const i = layers.indexOf(layer)
      if (i === -1) return
      const wasTop = i === layers.length - 1
      layers.splice(i, 1)
      if (!wasTop) return
      const r = layer.restoreTo
      if (r && r.isConnected) r.focus({ preventScroll: true })
      else if (doc.activeElement && doc.activeElement !== doc.body) doc.activeElement.blur?.()
    },
    focusFirst,
    get depth() { return layers.length },
    destroy() { offs.forEach((f) => f()); layers.length = 0 },
  }
}

// ---- React glue -----------------------------------------------------------------------------
const FocusContext = createContext(null)

export function FocusProvider({ stack, children }) {
  return createElement(FocusContext.Provider, { value: stack }, children)
}

/** Registers `ref.current` as a focus layer while mounted. Returns focusFirst(). */
export function useFocusLayer(ref, handlers = {}) {
  const stack = useContext(FocusContext)
  const hRef = useRef(handlers)
  hRef.current = handlers
  const layerRef = useRef(null)
  useEffect(() => {
    if (!stack || !ref.current) return undefined
    const layer = {
      root: ref.current,
      onBack: () => hRef.current.onBack?.(),
      onTabPrev: () => hRef.current.onTabPrev?.(),
      onTabNext: () => hRef.current.onTabNext?.(),
    }
    layerRef.current = layer
    stack.push(layer)
    return () => { stack.pop(layer); layerRef.current = null }
  }, [stack, ref])
  return useCallback(() => { if (layerRef.current) stack.focusFirst(layerRef.current) }, [stack])
}

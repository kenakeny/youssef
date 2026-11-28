// Contract: docs/contracts/input.md
import {
  DIRECTIONS, KEYBOARD, TEXT_FIELD_ALLOWED, GAMEPAD_BUTTONS, GAMEPAD_AXES,
  DEADZONE, STICK_FLICK, BUTTON_THRESHOLD, REPEAT_DELAY, REPEAT_INTERVAL,
} from './bindings.js'

const raf = (cb) => (globalThis.requestAnimationFrame ?? ((f) => setTimeout(() => f(Date.now()), 16)))(cb)
const caf = (id) => (globalThis.cancelAnimationFrame ?? clearTimeout)(id)

// code -> actions
const CODE_ACTIONS = {}
for (const [action, codes] of Object.entries(KEYBOARD)) {
  for (const c of codes) (CODE_ACTIONS[c] ??= []).push(action)
}

const isTextField = (el) =>
  !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable === true)

const getPads = () =>
  [...(navigator.getGamepads?.() ?? [])].filter((p) => p && p.connected !== false)

/** createInput({ target: window }) */
export function createInput({ target = window } = {}) {
  const keysDown = new Set()
  let padActions = new Set()
  let stick = { x: 0, y: 0 }
  let dpad = { x: 0, y: 0 }
  const heldDirs = new Map() // direction -> { delayTimer, intervalTimer }
  const actionListeners = new Map()
  const pointerListeners = new Set()
  const deviceListeners = new Set()
  let activeDevice = 'keyboard'
  let connected = false
  let activePad = null
  let rafId = 0
  let destroyed = false

  const safe = (fn, arg) => { try { fn(arg) } catch (err) { console.error(err) } }

  function setDevice(d) {
    if (d === activeDevice) return
    activeDevice = d
    for (const fn of [...deviceListeners]) safe(fn, d)
  }

  function emit(action, device, repeat) {
    for (const fn of [...(actionListeners.get(action) ?? [])]) safe(fn, { action, device, repeat })
  }

  function isHeld(action) {
    return (KEYBOARD[action] ?? []).some((c) => keysDown.has(c)) || padActions.has(action)
  }

  function press(action, device) {
    if (!DIRECTIONS.includes(action)) return emit(action, device, false)
    if (heldDirs.has(action)) return
    const rec = {}
    heldDirs.set(action, rec)
    emit(action, device, false)
    rec.delayTimer = setTimeout(() => {
      emit(action, device, true)
      rec.intervalTimer = setInterval(() => emit(action, device, true), REPEAT_INTERVAL)
    }, REPEAT_DELAY)
  }

  function release(action) {
    const rec = heldDirs.get(action)
    if (!rec) return
    clearTimeout(rec.delayTimer)
    clearInterval(rec.intervalTimer)
    heldDirs.delete(action)
  }

  function releaseIfFree(action) {
    if (!isHeld(action)) release(action)
  }

  // --- keyboard ---
  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (isTextField(e.target) && !TEXT_FIELD_ALLOWED.includes(e.code)) return
    const actions = CODE_ACTIONS[e.code]
    if (!actions) return
    setDevice('keyboard')
    e.preventDefault()
    if (e.repeat || keysDown.has(e.code)) return
    keysDown.add(e.code)
    for (const a of actions) press(a, 'keyboard')
  }

  function onKeyUp(e) {
    if (!keysDown.delete(e.code)) return
    for (const a of CODE_ACTIONS[e.code] ?? []) releaseIfFree(a)
  }

  function resetAll() {
    keysDown.clear()
    padActions = new Set()
    for (const a of [...heldDirs.keys()]) release(a)
  }

  // --- pointer ---
  const pointerTypes = { pointermove: 'move', pointerdown: 'down', pointerup: 'up', click: 'click' }
  function onPointerEvent(e) {
    setDevice('mouse')
    const ev = { type: pointerTypes[e.type], x: e.clientX, y: e.clientY, button: e.button, target: e.target }
    for (const fn of [...pointerListeners]) safe(fn, ev)
  }

  // --- gamepad ---
  function onPadConnect() { connected = true }
  function onPadDisconnect() { connected = (navigator.getGamepads?.() ?? []).some(Boolean) }

  function poll() {
    if (destroyed) return
    const pads = getPads()
    connected = pads.length > 0
    activePad = pads.reduce((best, p) => (!best || p.timestamp > best.timestamp ? p : best), null)

    const next = new Set()
    let sx = 0, sy = 0
    if (activePad) {
      for (const [action, indices] of Object.entries(GAMEPAD_BUTTONS)) {
        if (indices.some((i) => { const b = activePad.buttons[i]; return b && (b.pressed || b.value > BUTTON_THRESHOLD) })) next.add(action)
      }
      sx = activePad.axes[GAMEPAD_AXES.x] ?? 0
      sy = activePad.axes[GAMEPAD_AXES.y] ?? 0
      if (sy < -STICK_FLICK) next.add('up')
      if (sy > STICK_FLICK) next.add('down')
      if (sx < -STICK_FLICK) next.add('left')
      if (sx > STICK_FLICK) next.add('right')
    }
    stick = { x: sx, y: sy }
    const down = (i) => !!activePad?.buttons[i] && (activePad.buttons[i].pressed || activePad.buttons[i].value > BUTTON_THRESHOLD)
    dpad = {
      x: (down(GAMEPAD_BUTTONS.right[0]) ? 1 : 0) - (down(GAMEPAD_BUTTONS.left[0]) ? 1 : 0),
      y: (down(GAMEPAD_BUTTONS.down[0]) ? 1 : 0) - (down(GAMEPAD_BUTTONS.up[0]) ? 1 : 0),
    }

    const added = [...next].filter((a) => !padActions.has(a))
    const dropped = [...padActions].filter((a) => !next.has(a))
    if (added.length || Math.hypot(sx, sy) > DEADZONE) setDevice('gamepad')
    padActions = next
    for (const a of dropped) releaseIfFree(a)
    for (const a of added) press(a, 'gamepad')

    rafId = raf(poll)
  }

  // --- public ---
  function getMove() {
    const kx = (isKeyHeld('right') ? 1 : 0) - (isKeyHeld('left') ? 1 : 0)
    const ky = (isKeyHeld('down') ? 1 : 0) - (isKeyHeld('up') ? 1 : 0)
    let gx = 0, gy = 0
    const m = Math.hypot(stick.x, stick.y)
    if (m > DEADZONE) {
      const k = Math.min(1, (m - DEADZONE) / (1 - DEADZONE)) / m
      gx = stick.x * k
      gy = stick.y * k
    }
    let x = kx + gx + dpad.x, y = ky + gy + dpad.y
    const len = Math.hypot(x, y)
    if (len > 1) { x /= len; y /= len }
    return { x: x || 0, y: y || 0 } // `|| 0` turns -0 into 0
  }

  function isKeyHeld(action) {
    return (KEYBOARD[action] ?? []).some((c) => keysDown.has(c))
  }

  function subscribe(set, fn) {
    set.add(fn)
    return () => set.delete(fn)
  }

  function rumble(ms, strength = 0.5) {
    const s = Math.min(1, Math.max(0, strength))
    try {
      const p = activePad?.vibrationActuator?.playEffect?.('dual-rumble', {
        duration: ms, strongMagnitude: s, weakMagnitude: s,
      })
      p?.catch?.(() => {})
    } catch { /* unsupported */ }
  }

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  for (const t of Object.keys(pointerTypes)) target.addEventListener(t, onPointerEvent)
  window.addEventListener('blur', resetAll)
  window.addEventListener('gamepadconnected', onPadConnect)
  window.addEventListener('gamepaddisconnected', onPadDisconnect)
  rafId = raf(poll)

  return {
    get activeDevice() { return activeDevice },
    get gamepadConnected() { return connected },
    getMove,
    isHeld,
    on(action, fn) {
      if (!actionListeners.has(action)) actionListeners.set(action, new Set())
      return subscribe(actionListeners.get(action), fn)
    },
    onPointer: (fn) => subscribe(pointerListeners, fn),
    onDeviceChange: (fn) => subscribe(deviceListeners, fn),
    rumble,
    destroy() {
      destroyed = true
      caf(rafId)
      target.removeEventListener('keydown', onKeyDown)
      target.removeEventListener('keyup', onKeyUp)
      for (const t of Object.keys(pointerTypes)) target.removeEventListener(t, onPointerEvent)
      window.removeEventListener('blur', resetAll)
      window.removeEventListener('gamepadconnected', onPadConnect)
      window.removeEventListener('gamepaddisconnected', onPadDisconnect)
      resetAll()
      actionListeners.clear()
      pointerListeners.clear()
      deviceListeners.clear()
    },
  }
}

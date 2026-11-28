// Contract: docs/contracts/audio.md
// Sound effects only (no music). Files are CC0 from Kenney, served from /sfx (see public/sfx/LICENSE-*).
// createSfx() -> { play(name), step(surface, pace), muted, setMuted(bool), toggleMute(), subscribe(fn), destroy() }

const five = (kind) => [0, 1, 2, 3, 4].map((i) => `footstep_${kind}_00${i}.ogg`)

// Footsteps per ground type. `rate` shifts the pitch (the dirt road reuses the snow crunch, lower),
// `cutoff` is an optional low-pass to soften the attack. The concrete files are 0.1 s taps whose
// whole punch is in the first millisecond, so stone gets no filter, a near-instant attack and more gain.
export const SURFACES = {
  grass: { files: five('grass'), volume: 0.42, rate: 1.0, cutoff: 2600, attack: 0.004 },
  dirt: { files: five('snow'), volume: 0.16, rate: 0.82, cutoff: 2000, attack: 0.004 },
  stone: { files: five('concrete'), volume: 0.36, rate: 0.92, cutoff: 0, attack: 0.0008 },
}

export const SOUNDS = {
  enter: { files: ['doorOpen_1.ogg'], volume: 0.5 },
  leave: { files: ['doorClose_4.ogg'], volume: 0.45 },
  menuOpen: { files: ['bookOpen.ogg'], volume: 0.55 },
  menuClose: { files: ['bookClose.ogg'], volume: 0.55 },
  tab: { files: ['bookFlip1.ogg', 'bookFlip2.ogg'], volume: 0.5 },
  focus: { files: ['tick_001.ogg'], volume: 0.25 },
  select: { files: ['click_002.ogg'], volume: 0.45 },
  travel: { files: ['maximize_006.ogg'], volume: 0.4 },
}

const MUTE_KEY = 'portfolio.muted'
const readMuted = (storage) => { try { return storage?.getItem(MUTE_KEY) === '1' } catch { return false } }
const writeMuted = (storage, v) => { try { storage?.setItem(MUTE_KEY, v ? '1' : '0') } catch { /* private mode */ } }

export function createSfx({
  base = '/sfx/',
  win = typeof window !== 'undefined' ? window : undefined,
  storage = win?.localStorage,
  fetchImpl = win?.fetch?.bind(win),
  random = Math.random,
} = {}) {
  const Ctx = win && (win.AudioContext || win.webkitAudioContext)
  let ctx = null
  let master = null
  let muted = readMuted(storage)
  const buffers = new Map() // file -> AudioBuffer | Promise
  const listeners = new Set()
  const lastIdx = {}

  function ensureCtx() {
    if (ctx || !Ctx) return ctx
    try {
      ctx = new Ctx()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 1
      master.connect(ctx.destination)
      preload()
    } catch { ctx = null }
    return ctx
  }

  function load(file) {
    if (buffers.has(file) || !ctx || !fetchImpl) return
    const p = fetchImpl(base + file)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() })
      .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .then((buf) => { buffers.set(file, buf) }, () => { buffers.set(file, null) })
    buffers.set(file, p)
  }
  function preload() { for (const s of [...Object.values(SOUNDS), ...Object.values(SURFACES)]) s.files.forEach(load) }

  // Browsers only allow audio after a user gesture: the first key/click/pad press unlocks it.
  const unlock = () => { ensureCtx(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}) }
  const gestures = ['pointerdown', 'keydown', 'touchstart']
  gestures.forEach((e) => win?.addEventListener(e, unlock, { capture: true, passive: true }))

  function pick(name, files) {
    if (files.length === 1) return files[0]
    let i = Math.floor(random() * files.length)
    if (i === lastIdx[name]) i = (i + 1) % files.length // never the same footstep twice in a row
    lastIdx[name] = i
    return files[i]
  }

  function play(name) {
    const s = SOUNDS[name]
    if (!s || muted) return false
    unlock() // gamepad presses aren't DOM gestures; try anyway (works once the page was clicked/keyed)
    if (!ctx || ctx.state !== 'running') return false
    const buf = buffers.get(pick(name, s.files))
    if (!buf || typeof buf.then === 'function') return false
    const src = ctx.createBufferSource()
    src.buffer = buf
    if (s.jitter) src.playbackRate.value = 1 + (random() * 2 - 1) * s.jitter
    const g = ctx.createGain()
    g.gain.value = s.volume ?? 1
    src.connect(g).connect(master)
    src.start()
    return true
  }

  // ---- footsteps --------------------------------------------------------------------------
  // `mix` eases toward the surface underfoot over ~3 steps, so crossing from grass to the road
  // blends the two instead of snapping. Each voice gets a short fade-in (no click), a fade-out
  // that cuts long tails (steps never pile up), small random gain/pitch, and alternating L/R pan.
  const mix = { grass: 1, dirt: 0, stone: 0 }
  let foot = 1
  function step(surface, pace = 1) {
    if (muted || !SURFACES[surface]) return 0
    unlock()
    if (!ctx || ctx.state !== 'running') return 0
    for (const k of Object.keys(mix)) mix[k] += ((k === surface ? 1 : 0) - mix[k]) * 0.55
    foot = -foot
    const p = Math.max(0.4, Math.min(pace, 1.6))
    const loud = 0.7 + 0.3 * (p / 1.6) // softer when creeping, fuller when running
    let voices = 0
    for (const [k, w] of Object.entries(mix)) {
      if (w < 0.06) continue
      const s = SURFACES[k]
      const buf = buffers.get(pick(`step:${k}`, s.files))
      if (!buf || typeof buf.then === 'function') continue
      const now = ctx.currentTime
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.playbackRate.value = s.rate * (1 + (random() * 2 - 1) * 0.05) * (p > 1.2 ? 1.04 : 1)
      const lp = s.cutoff ? ctx.createBiquadFilter?.() : null
      if (lp) { lp.type = 'lowpass'; lp.frequency.value = s.cutoff * (0.9 + random() * 0.2) }
      const g = ctx.createGain()
      const peak = s.volume * Math.sqrt(w) * loud * (0.88 + random() * 0.24)
      const len = Math.min(buf.duration ?? 0.4, 0.34)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(peak, now + s.attack)
      g.gain.setValueAtTime(peak, now + len * 0.75)
      g.gain.exponentialRampToValueAtTime(0.0001, now + len)
      let node = src
      if (lp) node = node.connect(lp)
      node = node.connect(g)
      const pan = ctx.createStereoPanner?.()
      if (pan) { pan.pan.value = foot * 0.12; node = node.connect(pan) }
      node.connect(master)
      src.start(now)
      src.stop(now + len + 0.02)
      voices++
    }
    return voices
  }

  function setMuted(v) {
    muted = !!v
    writeMuted(storage, muted)
    if (master) master.gain.value = muted ? 0 : 1
    listeners.forEach((fn) => fn(muted))
  }

  return {
    play,
    step,
    get muted() { return muted },
    setMuted,
    toggleMute() { setMuted(!muted) },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    destroy() {
      gestures.forEach((e) => win?.removeEventListener(e, unlock, { capture: true }))
      listeners.clear()
      ctx?.close?.().catch?.(() => {})
      ctx = null
    },
  }
}

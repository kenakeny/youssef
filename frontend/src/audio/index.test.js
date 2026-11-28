import { describe, expect, it, vi } from 'vitest'
import { createSfx, SURFACES } from './index.js'

function fakeWin() {
  const started = []
  const handlers = {}
  class Ctx {
    constructor() { this.state = 'running'; this.destination = {} }
    get currentTime() { return 0 }
    createGain() {
      const gain = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
      return { gain, connect: (n) => n }
    }
    createBufferSource() {
      const src = { buffer: null, playbackRate: { value: 1 }, connect: (n) => n, start: () => started.push(src), stop() {} }
      return src
    }
    decodeAudioData(ab, res) { res({ decoded: ab }) }
    resume() { return Promise.resolve() }
    close() { return Promise.resolve() }
  }
  const store = {}
  return {
    started,
    handlers,
    win: {
      AudioContext: Ctx,
      addEventListener: (e, fn) => { handlers[e] = fn },
      removeEventListener: (e) => { delete handlers[e] },
    },
    storage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v } },
    fetchImpl: vi.fn(async (url) => ({ ok: true, arrayBuffer: async () => url })),
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0))

describe('createSfx', () => {
  it('stays silent until a user gesture unlocks audio, then plays', async () => {
    const f = fakeWin()
    const sfx = createSfx(f)
    expect(f.fetchImpl).not.toHaveBeenCalled()
    f.handlers.pointerdown()
    await flush()
    expect(f.fetchImpl).toHaveBeenCalledWith('/sfx/doorOpen_1.ogg')
    expect(sfx.play('enter')).toBe(true)
    expect(f.started).toHaveLength(1)
    expect(sfx.play('nope')).toBe(false)
  })

  it('never repeats the same footstep twice in a row', async () => {
    const f = fakeWin()
    const sfx = createSfx({ ...f, random: () => 0 })
    f.handlers.keydown()
    await flush()
    sfx.step('grass'); sfx.step('grass')
    const [a, b] = f.started.map((s) => s.buffer.decoded)
    expect(a).not.toBe(b)
    expect(a).toMatch(/footstep_grass/)
  })

  it('blends surfaces at an edge instead of snapping, then settles on the new one', async () => {
    const f = fakeWin()
    const sfx = createSfx(f)
    f.handlers.keydown()
    await flush()
    expect(sfx.step('grass')).toBe(1)
    const files = (n) => f.started.slice(-n).map((s) => s.buffer.decoded)
    expect(sfx.step('stone')).toBe(2) // first step on the plaza: grass + concrete together
    expect(files(2).some((x) => /grass/.test(x)) && files(2).some((x) => /concrete/.test(x))).toBe(true)
    sfx.step('stone'); sfx.step('stone'); sfx.step('stone')
    expect(sfx.step('stone')).toBe(1)
    expect(files(1)[0]).toMatch(/concrete/)
    expect(sfx.step('lava')).toBe(0)
    expect(Object.keys(SURFACES)).toEqual(['grass', 'dirt', 'stone'])
  })

  it('mute is remembered and blocks playback', async () => {
    const f = fakeWin()
    const sfx = createSfx(f)
    const seen = []
    sfx.subscribe((m) => seen.push(m))
    sfx.toggleMute()
    expect(sfx.muted).toBe(true)
    expect(seen).toEqual([true])
    f.handlers.pointerdown()
    await flush()
    expect(sfx.play('select')).toBe(false)
    expect(createSfx(f).muted).toBe(true) // read back from storage
  })

  it('works without Web Audio (no throw, plays nothing)', () => {
    const sfx = createSfx({ win: { addEventListener() {}, removeEventListener() {} }, storage: null, fetchImpl: null })
    expect(sfx.play('step')).toBe(false)
    sfx.destroy()
  })
})

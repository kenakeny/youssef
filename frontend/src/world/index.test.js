import { describe, it, expect } from 'vitest'

// The production build cannot cover world/ yet (there is no main entry), so this guards the whole
// module graph: parse errors or bad imports in index/tiles/sprites/font/bubble show up here.
describe('world module graph', () => {
  it('imports cleanly (without touching a canvas) and exposes createWorld', async () => {
    const mod = await import('./index.js')
    expect(typeof mod.createWorld).toBe('function')
  })

  it('every drawing module exports what index.js needs', async () => {
    const sprites = await import('./sprites.js')
    for (const n of ['makeBuildingSprite', 'makeTreeSprite', 'makeLampSprite', 'makeSignSprite',
      'makeMailboxSprite', 'makePlayerSheet', 'drawPlayer', 'createSmoke', 'drawLampGlow']) {
      expect(typeof sprites[n], n).toBe('function')
    }
    const tiles = await import('./tiles.js')
    for (const n of ['prerenderGround', 'drawWaterShimmer', 'drawDuck']) expect(typeof tiles[n], n).toBe('function')
    expect(typeof (await import('./bubble.js')).drawBubble).toBe('function')
  })

  it('createSmoke is pure logic and spawns then expires puffs', async () => {
    const { createSmoke } = await import('./sprites.js')
    const s = createSmoke()
    for (let i = 0; i < 120; i++) s.update(1 / 60)
    expect(s.count).toBeGreaterThan(0)
    for (let i = 0; i < 60 * 10; i++) s.update(1 / 60)
    expect(s.count).toBeLessThan(10)
  })

  it('teleportTo-style lookup: building layout is computable without a canvas', async () => {
    const { buildingLayout } = await import('./sprites.js')
    const { MAP } = await import('./map.js')
    for (const b of MAP.buildings) {
      const l = buildingLayout(b)
      expect(l.cw).toBeGreaterThan(b.w * 16)
      expect(l.y).toBeLessThan(b.y * 16)
    }
  })
})

import { describe, expect, it } from 'vitest'
import { MAP } from './map.js'
import { surfaceAt } from './surface.js'

describe('surfaceAt', () => {
  it('tells grass, the dirt road and the brick plaza apart', () => {
    expect(surfaceAt(MAP, 2, 4)).toBe('grass')
    expect(surfaceAt(MAP, 19, 14)).toBe('stone') // spawn, middle of the plaza
    expect(surfaceAt(MAP, 8, 10)).toBe('dirt') // east-west road
    expect(surfaceAt(MAP, 6, 8)).toBe('dirt') // path up to the About door
    expect(surfaceAt(MAP, -1, 0)).toBe('grass')
  })
})

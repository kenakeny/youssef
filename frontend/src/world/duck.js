// Contract: docs/contracts/world.md
// Pond duck dialogue deck, proximity check, and shore approach helpers. Pure logic.
import { TILE } from './map.js'
import { isSolid } from './physics.js'

export const DUCK_LINES = [
  'Somehow started building a portfolio because he wanted controller support.',
  'What is this guy even doing at this point?',
  'Even AI is tired of him.',
  'I think he drinks coffee instead of water.',
  'He cancelled his AI subscriptions. Give it three days.',
  'His graduation project has more ablation studies than I have feathers.',
  "He built an entire hospital for robots. I still don't have a proper pond.",
  'Apparently everything needs a FastAPI backend.',
  "He calls it a side project. It's been three weeks.",
  'I asked for bread. He gave me an architecture diagram.',
  'He spent $12 on a domain. We are financially recovering.',
  'I am the only employee here with a healthy work-life balance.',
]

export const DUCK_TENTH_LINE = 'Why are you still talking to me? His projects are literally over there.'

export const DUCK_ACHIEVEMENT = {
  id: 'duck-whisperer',
  title: 'Duck Whisperer',
  description: 'Talked to the pond duck 10 times',
}

export const DUCK_SPEECH_DURATION = 5.5 // seconds

/**
 * Shuffled non-repeating dialogue deck with a special 10th-interaction payoff.
 * Using a shuffle-bag instead of pure Math.random() guarantees a visitor sees
 * 9 distinct jokes before hitting the 10th-talk achievement line.
 */
export function createDuckDialogue({ random = Math.random } = {}) {
  let count = 0
  let deck = []
  let lastLine = null

  function refill() {
    deck = [...DUCK_LINES]
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    // Avoid showing the exact same joke twice across a reshuffle boundary.
    if (deck.length > 1 && deck[deck.length - 1] === lastLine) {
      ;[deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]]
    }
  }

  return {
    next() {
      count++
      if (count === 10) {
        lastLine = DUCK_TENTH_LINE
        return { text: DUCK_TENTH_LINE, count, achievement: DUCK_ACHIEVEMENT }
      }
      if (deck.length === 0) refill()
      const text = deck.pop()
      lastLine = text
      return { text, count, achievement: null }
    },
    get count() { return count },
  }
}

/** True when the player is standing near any water tile of the pond (within `range` px). */
export function isNearPond(player, map, range = 26) {
  const { pond, ground } = map
  if (!pond) return false
  const minX = pond.x0 * TILE - range
  const maxX = (pond.x1 + 1) * TILE + range
  const minY = pond.y0 * TILE - range
  const maxY = (pond.y1 + 1) * TILE + range
  if (player.x < minX || player.x > maxX || player.y < minY || player.y > maxY) return false

  for (let ty = pond.y0; ty <= pond.y1; ty++) {
    for (let tx = pond.x0; tx <= pond.x1; tx++) {
      if (ground[ty]?.[tx] !== '~') continue
      const cx = tx * TILE + TILE / 2
      const cy = ty * TILE + TILE / 2
      if (Math.hypot(player.x - cx, player.y - cy) <= range + TILE / 2) return true
    }
  }
  return false
}

/** True when a world-space pointer point hits the duck or the pond water. */
export function isDuckHit(wx, wy, duckPos, map) {
  if (Math.hypot(wx - duckPos.x, wy - duckPos.y) <= 16) return true
  const tx = Math.floor(wx / TILE)
  const ty = Math.floor(wy / TILE)
  return map.ground[ty]?.[tx] === '~'
}

/** Nearest walkable shore tile adjacent to the pond water, relative to `fromTile`. */
export function pondShoreTile(grid, map, fromTile) {
  const { pond, ground } = map
  if (!pond) return null
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]]
  let best = null
  let bestD = Infinity
  for (let ty = pond.y0; ty <= pond.y1; ty++) {
    for (let tx = pond.x0; tx <= pond.x1; tx++) {
      if (ground[ty]?.[tx] !== '~') continue
      for (const [dx, dy] of dirs) {
        const sx = tx + dx
        const sy = ty + dy
        if (isSolid(grid, sx, sy)) continue
        const d = Math.hypot(sx - fromTile.x, sy - fromTile.y)
        if (d < bestD) {
          bestD = d
          best = { x: sx, y: sy }
        }
      }
    }
  }
  return best
}

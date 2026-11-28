// What the player is walking on, for footstep sounds. Mirrors tiles.js: a path tile whose four
// neighbours are all path is drawn as cobbles (the plaza); other path tiles are a dirt road.
import { tileOfFeet } from './physics.js'

const isPathChar = (c) => c === '#' || c === 'L' || c === 'S' || c === 's'

/** surfaceAt(map, tx, ty) -> 'grass' | 'dirt' | 'stone' */
export function surfaceAt(map, tx, ty) {
  const at = (x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h ? null : map.ground[y][x])
  if (at(tx, ty) !== '#') return 'grass'
  const cobble = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => isPathChar(at(tx + dx, ty + dy)))
  return cobble ? 'stone' : 'dirt'
}

/** Surface under the player's feet (pixel position). */
export function surfaceUnder(map, x, y) {
  const t = tileOfFeet(x, y)
  return surfaceAt(map, t.x, t.y)
}


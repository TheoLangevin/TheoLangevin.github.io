import { describe, expect, it } from 'vitest'
import { BASSE_COUR } from '../world/basseCour.js'
import { canStep } from '../world/path.js'
import { LEGEND, createTileMap } from '../world/tileMap.js'

const map = createTileMap(BASSE_COUR)

/** Every open tile a hen can reach from (x, y), walking as the game does. */
function reachable(from) {
  const seen = new Set([`${from.x},${from.y}`])
  const queue = [from]
  while (queue.length) {
    const { x, y } = queue.shift()
    for (const dx of [-1, 0, 1]) {
      for (const dy of [-1, 0, 1]) {
        const key = `${x + dx},${y + dy}`
        if ((dx || dy) && !seen.has(key) && canStep(map, x, y, dx, dy)) {
          seen.add(key)
          queue.push({ x: x + dx, y: y + dy })
        }
      }
    }
  }
  return seen
}

describe('the Basse-cour map', () => {
  it('is a full rectangle of known tiles', () => {
    for (const row of BASSE_COUR.rows) {
      expect(row).toHaveLength(map.width)
      for (const tile of row) expect(LEGEND[tile]).toBeTruthy()
    }
  })

  it('has one spawn, on open ground, in front of the henhouse', () => {
    expect(BASSE_COUR.rows.join('').split('s')).toHaveLength(2)
    expect(map.walkable(map.spawn.x, map.spawn.y)).toBe(true)
    expect(map.spawn.y).toBe(map.building.y1 + 1)
  })

  it('is closed all around: no hen walks off the map', () => {
    for (let x = 0; x < map.width; x++) {
      expect(map.walkable(x, 0)).toBe(false)
      expect(map.walkable(x, map.height - 1)).toBe(false)
    }
    for (let y = 0; y < map.height; y++) {
      expect(map.walkable(0, y)).toBe(false)
      expect(map.walkable(map.width - 1, y)).toBe(false)
    }
  })

  it('lets a hen reach every open tile from the spawn', () => {
    const seen = reachable(map.spawn)
    const unreachable = []
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.walkable(x, y) && !seen.has(`${x},${y}`)) unreachable.push(`${x},${y}`)
      }
    }
    expect(unreachable).toEqual([])
  })
})

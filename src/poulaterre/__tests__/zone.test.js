import { describe, expect, it } from 'vitest'
import { QUESTS } from '../game/quests.js'
import { newAdventure } from '../game/progress.js'
import { CREATURES } from '../world/creatures.js'
import { canStep } from '../world/path.js'
import { LEGEND, createTileMap, tilesOf } from '../world/tileMap.js'
import { ZONES, exitOpen } from '../world/zones.js'

/** Every open tile a hen can reach from (x, y), walking as the game does. */
function reachable(map, from) {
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

for (const zone of Object.values(ZONES)) {
  const map = createTileMap(zone)

  describe(`the map of ${zone.name}`, () => {
    it('is a full rectangle of known tiles', () => {
      for (const row of zone.rows) {
        expect(row).toHaveLength(map.width)
        for (const tile of row) expect(LEGEND[tile]).toBeTruthy()
      }
    })

    it('has one spawn, on open ground', () => {
      expect(tilesOf(zone, 's')).toHaveLength(1)
      expect(map.walkable(map.spawn.x, map.spawn.y)).toBe(true)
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
      const seen = reachable(map, map.spawn)
      const unreachable = []
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          if (map.walkable(x, y) && !seen.has(`${x},${y}`)) unreachable.push(`${x},${y}`)
        }
      }
      expect(unreachable).toEqual([])
    })

    it('only holds creatures and people the game knows', () => {
      for (const [char, kind] of Object.entries(zone.creatures ?? {})) {
        expect(CREATURES[kind]).toBeTruthy()
        expect(tilesOf(zone, char).length).toBeGreaterThan(0)
      }
      for (const char of Object.keys(zone.people ?? {})) expect(tilesOf(zone, char)).toHaveLength(1)
    })

    it('leads somewhere real, and back', () => {
      for (const [char, exit] of Object.entries(zone.exits ?? {})) {
        expect(tilesOf(zone, char).length).toBeGreaterThan(0)
        const target = ZONES[exit.vers]
        expect(target).toBeTruthy()
        expect(tilesOf(target, target.arrivals[zone.id])).toHaveLength(1)
      }
    })
  })
}

describe('the way between the zones', () => {
  it('keeps the east gate of the Basse-cour shut until Goupil is beaten and the quest handed in', () => {
    const goupil = QUESTS.findIndex((q) => q.id === 'goupil')
    expect(exitOpen('basse-cour', '>', { ...newAdventure(), quete: goupil }).ok).toBe(false)
    expect(exitOpen('basse-cour', '>', { ...newAdventure(), quete: goupil + 1 }).ok).toBe(true)
    expect(exitOpen('champs', '<', newAdventure()).ok).toBe(true)
  })

  it('puts the henhouse door over the Basse-cour spawn, and the story’s people where they belong', () => {
    const map = createTileMap(ZONES['basse-cour'])
    expect(map.spawn.y).toBe(map.building.y1 + 1)
    expect(Object.values(ZONES.champs.people)).toContain('pintade')
    expect(tilesOf(ZONES.champs, 'p')).toHaveLength(5)
  })
})

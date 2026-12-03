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

  it('keeps the Silo shut until Corbak is beaten and Mémé Pintade has given the oil', () => {
    const door = QUESTS.findIndex((q) => q.id === 'porte-du-silo')
    const before = exitOpen('champs', 'D', { ...newAdventure(), quete: door - 1, etat: 'en-cours' })
    expect(before.ok).toBe(false)
    expect(before.raison).toContain('Corbak')
    const unoiled = exitOpen('champs', 'D', { ...newAdventure(), quete: door })
    expect(unoiled.ok).toBe(false)
    expect(unoiled.raison).toContain('huile')
    expect(exitOpen('champs', 'D', { ...newAdventure(), quete: door, etat: 'en-cours' }).ok).toBe(true)
    expect(exitOpen('champs', 'D', { ...newAdventure(), quete: door + 3 }).ok).toBe(true)
  })

  it('keeps the old path to the Ferme shut until Gaston sends the hen after the Grand-Duc', () => {
    const path = QUESTS.findIndex((q) => q.id === 'sur-la-piste')
    expect(exitOpen('champs', '>', { ...newAdventure(), quete: path - 1, etat: 'a-rendre' }).raison).toContain('ronces')
    expect(exitOpen('champs', '>', { ...newAdventure(), quete: path }).raison).toContain('Gaston')
    expect(exitOpen('champs', '>', { ...newAdventure(), quete: path, etat: 'en-cours' }).ok).toBe(true)
    expect(exitOpen('champs', '>', { ...newAdventure(), quete: path + 2 }).ok).toBe(true)
    expect(exitOpen('ferme', '<', newAdventure()).ok).toBe(true)
  })

  it('hides five pages of the almanac at the Ferme, with Barnabé and the Grand-Duc', () => {
    expect(tilesOf(ZONES.ferme, 'i')).toHaveLength(5)
    expect(Object.values(ZONES.ferme.people)).toContain('barnabe')
    expect(Object.values(ZONES.ferme.creatures)).toContain('grandduc')
    const map = createTileMap(ZONES.ferme)
    expect(map.buildings.R).toBeTruthy()
    expect(map.buildings.Y).toBeTruthy()
  })

  it('keeps the Fermier’s door shut until Archibald sends the hen there', () => {
    const door = QUESTS.findIndex((q) => q.id === 'lumiere-chez-le-fermier')
    expect(exitOpen('ferme', 'D', { ...newAdventure(), quete: door - 1, etat: 'en-cours' }).raison).toContain('fermée')
    expect(exitOpen('ferme', 'D', { ...newAdventure(), quete: door }).raison).toContain('Archibald')
    expect(exitOpen('ferme', 'D', { ...newAdventure(), quete: door, etat: 'en-cours' }).ok).toBe(true)
    expect(exitOpen('maison', 'D', newAdventure()).ok).toBe(true)
  })

  it('sends the Fermier on rounds he can walk, with baskets to hide in and five letters to find', () => {
    const zone = ZONES.maison
    const map = createTileMap(zone)
    for (const [x, y] of zone.fermier.chemin) expect(map.walkable(x, y)).toBe(true)
    expect(tilesOf(zone, zone.cachettes).length).toBeGreaterThan(6)
    expect(tilesOf(zone, 'b')).toHaveLength(5)
    expect(Object.values(zone.people)).toContain('mistigri')
    expect(Object.values(ZONES.cave.creatures)).toContain('brutus')
    // The spawn is out of his lantern's reach at every stop of his rounds.
    for (const [x, y] of zone.fermier.chemin) expect(Math.hypot(x - map.spawn.x, y - map.spawn.y)).toBeGreaterThan(zone.fermier.vue)
  })

  it('puts the Silo door over the Champs tile right under it', () => {
    const [door] = tilesOf(ZONES.champs, 'D')
    const [below] = tilesOf(ZONES.champs, ZONES.champs.arrivals['silo-1'])
    expect(below).toEqual({ x: door.x, y: door.y + 1 })
    const silo = createTileMap(ZONES.champs).buildings.S
    expect(door.x).toBeGreaterThan(silo.x0)
    expect(door.y).toBe(silo.y1)
  })

  it('hides the ladder of each floor of the Silo behind a grille its levers lift', () => {
    for (const id of ['silo-1', 'silo-2']) {
      const zone = ZONES[id]
      const map = createTileMap(zone)
      expect(tilesOf(zone, 'L').length).toBeGreaterThan(0)
      for (const g of tilesOf(zone, '|')) map.closed.add(`${g.x},${g.y}`)
      const seen = reachable(map, map.spawn)
      const [ladder] = tilesOf(zone, 'U')
      expect(seen.has(`${ladder.x},${ladder.y}`)).toBe(false)
      for (const lever of tilesOf(zone, 'L')) {
        // Every lever stands next to a tile the hen can reach while the grille is down.
        const near = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => `${lever.x + dx},${lever.y + dy}`))
        expect(near.some((key) => seen.has(key))).toBe(true)
      }
    }
    expect(tilesOf(ZONES['silo-2'], 'L')).toHaveLength(3)
  })

  it('hides five notes of the Fermier in the Silo, and the people of chapter III', () => {
    const notes = ['silo-1', 'silo-2', 'silo-3'].reduce((n, id) => n + tilesOf(ZONES[id], 'n').length, 0)
    expect(notes).toBe(5)
    expect(Object.values(ZONES['silo-1'].people)).toContain('pepin')
    expect(Object.values(ZONES['silo-2'].people)).toContain('gaston')
    expect(Object.values(ZONES['silo-3'].creatures)).toContain('fouine')
  })

  it('puts the henhouse door over the Basse-cour spawn, and the story’s people where they belong', () => {
    const map = createTileMap(ZONES['basse-cour'])
    expect(map.spawn.y).toBe(map.building.y1 + 1)
    expect(Object.values(ZONES.champs.people)).toContain('pintade')
    expect(tilesOf(ZONES.champs, 'p')).toHaveLength(5)
  })
})

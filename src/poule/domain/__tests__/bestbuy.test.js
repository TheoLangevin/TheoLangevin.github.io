import { describe, expect, it as test } from 'vitest'
import { activeDuos, bestBuys, buyBuildings, freshCoop, globalMultiplier, refresh, toMilestone, validCoop } from '../coop.js'
import { buyWorldBuildings } from '../worlds.js'

const NOW = Date.parse('2026-12-02T12:00:00Z')

describe('meilleur achat', () => {
  test('payback of buildings and upgrades, and the best one', () => {
    const coop = { ...freshCoop(NOW), eggs: 1e6, buildings: { nest: 10, perch: 3 }, revealed: ['nest', 'straw', 'perch'] }
    const { buildings, best } = bestBuys(coop)
    expect(buildings.nest).toBeGreaterThan(0)
    expect(buildings.straw).toBeGreaterThan(0)
    expect(best).not.toBe(null)
    const all = [...Object.values(buildings), ...Object.values(bestBuys(coop).upgrades)].filter((v) => v != null)
    expect(best.seconds).toBe(Math.min(...all))
  })

  test('nothing to pay back on a fresh farm with nothing revealed', () => {
    expect(bestBuys(freshCoop(NOW)).best === null || bestBuys(freshCoop(NOW)).best.seconds > 0).toBe(true)
  })
})

describe('acheter jusqu’au palier', () => {
  test('toMilestone', () => {
    expect(toMilestone(0)).toBe(50)
    expect(toMilestone(73)).toBe(27)
    expect(toMilestone(399)).toBe(1)
    expect(toMilestone(400)).toBe(null)
  })
  test('buys exactly up to the next milestone', () => {
    const coop = { ...freshCoop(NOW), eggs: 1e12, buildings: { nest: 42 } }
    expect(buyBuildings(coop, 'nest', 'palier').buildings.nest).toBe(50)
    expect(buyBuildings({ ...coop, eggs: 1 }, 'nest', 'palier').buildings.nest).toBe(42)
  })
  test('worlds too', () => {
    const coop = freshCoop(NOW)
    expect(buyWorldBuildings(coop, 'nope', 'x', 'palier')).toBe(coop)
  })
})

describe('duos de poules', () => {
  test('two hens together give a hidden bonus, found once', () => {
    const base = { ...freshCoop(NOW), buildings: { nest: 10 }, hens: { fermiere: 1, grisette: 1 }, equipped: ['fermiere'] }
    const both = { ...base, equipped: ['fermiere', 'grisette'] }
    expect(activeDuos(base)).toEqual([])
    expect(activeDuos(both).map((d) => d.id)).toEqual(['family-farm'])
    expect(Math.abs(globalMultiplier(both) - (1 + 0.1 + 0.05 + 0.1)) < 1e-9).toBe(true)
    const { coop, duos } = refresh(both, NOW)
    expect(duos.map((d) => d.id)).toEqual(['family-farm'])
    expect(coop.duos).toEqual(['family-farm'])
    expect(validCoop(coop)).toBe(true)
    expect(refresh(coop, NOW).duos).toEqual([])
    expect(validCoop({ ...coop, duos: ['nope'] })).toBe(false)
  })
})

describe('visiter une ferme', () => {
  test('publicFarm shows buildings, hens and decor only', async () => {
    const { publicFarm } = await import('../save.js')
    const coop = { ...freshCoop(NOW), eggs: 123, buildings: { nest: 12, straw: 0 }, equipped: ['rousse'], skin: { hen: 'ninja', decor: 'farm' } }
    expect(publicFarm(coop)).toEqual({ b: { nest: 12 }, hens: ['rousse'], hen: 'ninja', decor: 'farm' })
  })
})

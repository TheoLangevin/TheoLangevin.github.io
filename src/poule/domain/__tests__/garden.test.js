import { describe, expect, it as test } from 'vitest'
import * as g from '../garden.js'
import { freshCoop, validCoop } from '../coop.js'

const NOW = Date.parse('2026-12-03T15:00:00Z')
const MIN = 60_000
const base = () => ({ ...freshCoop(NOW), eggs: 1e9, total: 1e9, lifetime: 1e9, garden: { ...g.freshGarden(), step: NOW } })

describe('potager', () => {
  test('plant, grow, ripe bonus, pick, wither', () => {
    let coop = g.plant(base(), 0, 'wheat', NOW, 100)
    expect(coop.eggs).toBe(1e9 - 6000)
    expect(g.plotState(coop.garden.plots[0], NOW + 5 * MIN).stage).toBe('growing')
    expect(g.gardenEffect(coop, 'prod', NOW + 11 * MIN)).toBe(0.01)
    expect(g.plant(coop, 0, 'wheat', NOW, 100)).toBe(null)
    expect(g.plant(coop, 1, 'corn', NOW, 100)).toBe(null)
    expect(g.plotState(coop.garden.plots[0], NOW + 5 * 3_600_000).stage).toBe('withered')
    const picked = g.pick(coop, 0, NOW + 11 * MIN, 100)
    expect(picked.eggs).toBe(18000)
    expect(validCoop(coop)).toBe(true)
  })

  test('two ripe parents may sprout a hybrid next to them', () => {
    let coop = g.plant(base(), 0, 'wheat', NOW, 1)
    coop = g.plant(coop, 2, 'carrot', NOW, 1)
    const later = NOW + 30 * MIN
    coop = { ...coop, garden: { ...coop.garden, step: later - 5 * MIN } }
    const { coop: grown, found } = g.gardenStep(coop, later, () => 0)
    expect(found.map((p) => p.id)).toEqual(['corn'])
    expect(grown.garden.plots[1].p).toBe('corn')
    expect(grown.garden.known).toContain('corn')
    expect(validCoop(grown)).toBe(true)
  })
})

describe('bourse', () => {
  test('prices are the same for everyone, move, and trade', () => {
    expect(g.stockPrice('milk', NOW)).toBe(g.stockPrice('milk', NOW + 1000))
    const day = Array.from({ length: 144 }, (_, i) => g.stockPrice('truffle', NOW + i * 10 * MIN))
    expect(Math.max(...day) / Math.min(...day)).toBeGreaterThan(1.5)
    let coop = g.buyStock(base(), 'corn', 3, NOW, 100)
    expect(g.holding(coop, 'corn').n).toBe(3)
    expect(validCoop(coop)).toBe(true)
    const sold = g.sellStock(coop, 'corn', 3, NOW, 100)
    expect(Math.abs(sold.coop.eggs - 1e9) < 3).toBe(true)
    expect(sold.coop.stocks).toEqual({})
    expect(g.buyStock(base(), 'corn', 99, NOW, 100).stocks.corn.n).toBe(20)
    // A farm that grew does not win by itself: the price at purchase rate counts.
    const later = g.sellStock(g.buyStock(base(), 'corn', 3, NOW, 100), 'corn', 3, NOW, 1e6)
    expect(Math.abs(later.coop.eggs - 1e9) < 3).toBe(true)
  })
})

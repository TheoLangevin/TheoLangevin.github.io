import { describe, expect, it as test } from 'vitest'
import { TROPHIES } from '../../config/coop.js'
import { COSMIC, LEGEND_DECOR, LEGEND_HEN, LEGEND_ITEMS, PLATINUM } from '../../config/legend.js'
import { UPGRADES } from '../../config/upgrades.js'
import { buyCosmic, cosmicCost, freshCoop, globalMultiplier, isLegend, refresh, upgradeCoop, validCoop } from '../coop.js'

const NOW = Date.parse('2026-12-01T12:00:00Z')
const allButOne = (coop) => ({ ...coop, trophies: TROPHIES.slice(0, -1).map((t) => t.id) })

describe('the Legend of the coop', () => {
  test('its road rewards exist and stay secret', () => {
    for (const id of LEGEND_ITEMS) {
      const item = UPGRADES.find((u) => u.id === id)
      expect(Boolean(item?.secret && item.exclusive)).toBe(true)
    }
  })

  test('the last trophy makes a legend, once, with its hen and decor', () => {
    const coop = { ...allButOne(freshCoop(NOW)), moves: 20 }
    expect(isLegend(coop)).toBe(false)
    const done = refresh(coop, NOW)
    expect(done.legend).toBe(true)
    expect(isLegend(done.coop)).toBe(true)
    expect(done.coop.legendAt).toBe(NOW)
    expect(done.coop.legendSeen).toBe(false)
    expect(done.coop.hens[LEGEND_HEN]).toBe(1)
    expect(done.coop.skin.decor).toBe(LEGEND_DECOR)
    expect(validCoop(done.coop)).toBe(true)
    const again = refresh(done.coop, NOW + 1000)
    expect(again.legend).toBe(false)
    expect(again.coop.legendAt).toBe(NOW)
  })

  test('platinum trophies only count for a legend, and add production', () => {
    const rich = { ...freshCoop(NOW), taps: 300000 }
    expect(refresh(rich, NOW).platinum).toEqual([])
    const legend = refresh({ ...allButOne(rich), moves: 20 }, NOW).coop
    expect(legend.platinum).toContain('pt-taps')
    const without = { ...legend, platinum: [] }
    expect(Math.abs(globalMultiplier(legend) / globalMultiplier(without) - 1.05) < 1e-9).toBe(true)
    expect(PLATINUM.length).toBe(10)
  })

  test('the Cosmic Nest: legends only, each level dearer, capped', () => {
    const plain = freshCoop(NOW)
    expect(cosmicCost(plain)).toBe(null)
    const legend = { ...refresh({ ...allButOne(plain), moves: 20 }, NOW).coop, eggs: COSMIC.base * 11 }
    expect(cosmicCost(legend)).toBe(COSMIC.base)
    const one = buyCosmic(legend)
    expect(one.cosmic).toBe(1)
    expect(cosmicCost(one)).toBe(COSMIC.base * COSMIC.growth)
    expect(buyCosmic(one)?.cosmic ?? null).toBe(2)
    expect(validCoop(one)).toBe(true)
    expect(validCoop({ ...one, cosmic: COSMIC.max + 1 })).toBe(false)
  })

  test('an older save gets the new fields', () => {
    const old = freshCoop(NOW)
    delete old.legendAt
    delete old.legendSeen
    delete old.platinum
    delete old.cosmic
    const up = upgradeCoop(old)
    expect(validCoop(up)).toBe(true)
    expect(up.legendAt).toBe(0)
  })
})

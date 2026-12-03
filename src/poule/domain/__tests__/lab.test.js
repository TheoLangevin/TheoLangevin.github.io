import { describe, expect, it as test } from 'vitest'
import * as c from '../coop.js'

const NOW = Date.parse('2026-12-03T15:00:00Z')
const base = () => ({ ...c.freshCoop(NOW), eggs: 1e12, total: 1e6, lifetime: 1e6, buildings: { nest: 10, straw: 2 } })

describe('recherches', () => {
  test('one at a time, finishes after its hours, lasts', () => {
    let coop = base()
    const before = c.globalMultiplier(coop)
    coop = c.startResearch(coop, 'rich-feed', NOW)
    expect(coop.eggs).toBe(1e12 - 5e4)
    expect(c.startResearch(coop, 'warm-nests', NOW)).toBe(null)
    expect(c.finishResearch(coop, NOW + 1000).done).toBe(null)
    const { coop: done, research } = c.refresh(coop, NOW + 16 * 60_000)
    expect(research.id).toBe('rich-feed')
    expect(c.labLevel(done, 'rich-feed')).toBe(1)
    expect(c.lasting(done, 'prod')).toBe(0.05)
    expect(c.globalMultiplier(done)).toBeGreaterThan(before)
    expect(c.researchCost(done, 'rich-feed')).toBe(5e4 * 12)
    expect(c.validCoop(done)).toBe(true)
  })
  test('rush with feathers', () => {
    const coop = c.startResearch({ ...base(), feathers: 5 }, 'night-lamps', NOW)
    expect(c.rushCost(coop, NOW)).toBe(1)
    const rushed = c.rushResearch(coop, NOW)
    expect(c.labLevel(rushed, 'night-lamps')).toBe(1)
    expect(c.offlineCap(rushed) - c.offlineCap(coop)).toBe(3600)
  })
})

describe('reliques', () => {
  test('found, worn, level up, sets', () => {
    expect(c.rollRelic('short', 0.99, 0, 0)).toBe(null)
    expect(c.rollRelic('long', 0.1, 0, 0).rarity).toBe('common')
    let coop = c.addRelic(base(), 'old-fork')
    expect(coop.relics.worn).toEqual(['old-fork'])
    expect(c.lasting(coop, 'prod')).toBe(0.05)
    coop = c.addRelic(coop, 'old-fork')
    expect(c.relicLevel(coop, 'old-fork')).toBe(2)
    expect(Math.abs(c.lasting(coop, 'prod') - 0.075) < 1e-9).toBe(true)
    coop = c.addRelic(c.addRelic(coop, 'straw-hat'), 'lucky-boots')
    expect(c.wornSets(coop)).toEqual(['farmer'])
    expect(c.addRelic(coop, 'compass').relics.worn.length).toBe(3)
    expect(c.toggleRelic(coop, 'old-fork').relics.worn).toEqual(['straw-hat', 'lucky-boots'])
    expect(c.validCoop(coop)).toBe(true)
  })
})

describe('défis de déménagement', () => {
  const ready = () => ({ ...base(), total: 1e15, lifetime: 1e15 })
  test('rules apply during the run, won once', () => {
    const moved = c.moveHouse(ready(), 'no-upgrades')
    expect(moved.coop.challenge.id).toBe('no-upgrades')
    expect(c.validCoop(moved.coop)).toBe(true)
    const rich = { ...moved.coop, eggs: 1e12 }
    expect(c.buyUpgrade(rich, c.shopUpgrades(c.buyBuildings(rich, 'nest', 30))[0]?.id ?? 'x')).toBe(rich)
    const won = c.refresh({ ...moved.coop, total: 2e9 }, NOW)
    expect(won.challengeWon.id).toBe('no-upgrades')
    expect(won.coop.challengesDone).toEqual(['no-upgrades'])
    expect(c.moveHouse({ ...won.coop, total: 1e18, lifetime: 1e18 }, 'no-upgrades').coop.challenge).toBe(null)
  })
  test('no tap, one building', () => {
    const noTap = c.moveHouse(ready(), 'no-tap').coop
    expect(c.tap(noTap, 5, NOW).eggs).toBe(noTap.eggs)
    let one = { ...c.moveHouse(ready(), 'one-building').coop, eggs: 1e9 }
    one = c.buyBuildings(one, 'nest', 1)
    expect(c.buyBuildings(one, 'straw', 1)).toBe(one)
  })
})

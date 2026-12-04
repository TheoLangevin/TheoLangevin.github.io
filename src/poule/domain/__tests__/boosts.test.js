import { describe, expect, it as test } from 'vitest'
import * as c from '../coop.js'

const NOW = Date.parse('2026-12-03T15:00:00Z')
const base = () => ({ ...c.freshCoop(NOW), eggs: 1e9, total: 1e9, lifetime: 1e9, buildings: { nest: 10 } })

describe('boosts', () => {
  test('a timed boost multiplies production, stacks time, ends', () => {
    let coop = c.addBoost(base(), 'prod-2', 2)
    const rate = c.production(coop)
    coop = c.useBoost(coop, 'prod-2', NOW).coop
    expect(coop.boosts['prod-2']).toBe(1)
    expect(c.boostFactor(coop, NOW + 1000, 'prod')).toBe(2)
    const ticked = c.tick(coop, 10, NOW + 10_000)
    expect(Math.abs(ticked.eggs - coop.eggs - rate * 2 * 10) < 1e-6).toBe(true)
    coop = c.useBoost(coop, 'prod-2', NOW + 60_000).coop
    expect(coop.activeBoosts[0].until).toBe(NOW + 60 * 60_000)
    expect(c.boostFactor(coop, NOW + 61 * 60_000, 'prod')).toBe(1)
    expect(c.useBoost(coop, 'prod-2', NOW)).toBe(null)
    expect(c.validCoop(coop)).toBe(true)
  })

  test('a warp lays its hours at once; taps get the tap boost', () => {
    const coop = c.addBoost(base(), 'warp-1')
    const { coop: after, eggs } = c.useBoost(coop, 'warp-1', NOW)
    expect(Math.abs(eggs - c.production(coop) * 3600) < 1e-6).toBe(true)
    expect(after.eggs).toBe(coop.eggs + eggs)
    const tapped = c.useBoost(c.addBoost(base(), 'tap-5'), 'tap-5', NOW).coop
    expect(c.tapValue(tapped, NOW + 1000) / c.tapValue(base(), NOW + 1000)).toBe(5)
  })
})

test('boosts never go past ×20, council included', () => {
  let coop = base()
  for (const id of ['prod-2', 'prod-3', 'prod-10']) coop = c.useBoost(c.addBoost(coop, id), id, NOW).coop
  const rate = c.production(coop)
  const ticked = c.tick(coop, 1, NOW + 1000, 2)
  expect(Math.abs(ticked.eggs - coop.eggs - rate * 20) < 1e-6).toBe(true)
})

describe('gérantes', () => {
  test('hire once, buy while cheap, pause', () => {
    let coop = base()
    const hired = c.hireManager(coop, 'nest')
    expect(hired.eggs).toBe(coop.eggs - c.managerCost(coop, 'nest'))
    expect(c.hireManager(hired, 'nest')).toBe(null)
    const { coop: after, bought } = c.managersBuy(hired)
    expect(bought).toBeGreaterThan(0)
    expect(after.buildings.nest).toBeGreaterThan(10)
    expect(c.validCoop(after)).toBe(true)
    coop = c.toggleManager(hired, 'nest')
    expect(c.managersBuy(coop).bought).toBe(0)
  })
})

describe('succès secrets', () => {
  test('state secrets unlock once and give a boost', () => {
    let coop = { ...base(), counters: { foxChased: 10 } }
    const { coop: next, secrets } = c.refresh(coop, NOW)
    expect(secrets.map((s) => s.id)).toContain('fox-hunter')
    expect(next.boosts['prod-10']).toBe(1)
    expect(c.refresh(next, NOW).secrets).toEqual([])
    expect(c.unlockSecret(next, 'fox-hunter')).toBe(null)
    expect(c.validCoop(next)).toBe(true)
    coop = c.unlockSecret(base(), 'tap-storm').coop
    expect(coop.secrets).toEqual(['tap-storm'])
    expect(c.stateSecrets(base(), Date.parse('2026-11-13T15:00:00'))).toContain('friday-13')
  })
})

import { describe, expect, it } from 'vitest'
import * as c from '../coop.js'

describe('production en direct', () => {
  it('compte la frénésie et les boosts de ponte, comme la ponte réelle', () => {
    const now = Date.parse('2026-12-15T10:00:00Z')
    let coop = { ...c.freshCoop(now), buildings: { nest: 10 } }
    const base = c.production(coop)
    expect(c.liveProduction(coop, now)).toBe(base)
    coop = c.addBoost(coop, 'prod-3')
    coop = c.useBoost(coop, 'prod-3', now).coop
    expect(c.liveProduction(coop, now)).toBe(base * 3)
    coop = { ...coop, frenzyUntil: now + 10_000 }
    expect(c.liveProduction(coop, now)).toBe(base * 9)
    // What tick lays over a second matches.
    const before = coop.eggs
    expect(Math.round(c.tick(coop, 1, now).eggs - before)).toBe(Math.round(base * 9))
  })
})

it('Toucher ×5 : chaque toucher compte 5 fois pour les trophées', () => {
  const now = Date.UTC(2026, 11, 17, 10)
  const base = { ...c.freshCoop(now), taps: 0 }
  expect(c.tap(base, 3, now).taps).toBe(3)
  const boosted = c.useBoost(c.addBoost(base, 'tap-5'), 'tap-5', now).coop
  expect(c.tap(boosted, 3, now).taps).toBe(15)
  // once the boost is over, back to one each
  expect(c.tap(boosted, 3, now + 11 * 60_000).taps).toBe(3)
})

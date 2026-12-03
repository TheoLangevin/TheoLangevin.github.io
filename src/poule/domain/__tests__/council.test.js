import { describe, expect, it as test } from 'vitest'
import * as c from '../coop.js'

const NOW = Date.parse('2026-12-03T15:00:00Z')
const id = '2026-12-03_abcdefghijklmnopqrstuvwxyz12'
const base = () => ({ ...c.freshCoop(NOW), eggs: 1e9, buildings: { nest: 10 } })

describe('Conseil des Légendes', () => {
  test('running events multiply for everyone', () => {
    const events = [
      { id, kind: 'double', until: NOW + 60_000, at: NOW - 1000 },
      { id: 'x', kind: 'golden-rain', until: NOW - 1, at: NOW - 60_000 },
    ]
    expect(c.councilFactor(events, NOW, 'prod')).toBe(2)
    expect(c.councilFactor(events, NOW, 'golden')).toBe(1)
    const coop = base()
    const ticked = c.tick(coop, 10, NOW, 2)
    expect(Math.abs(ticked.eggs - coop.eggs - c.production(coop) * 20) < 1e-6).toBe(true)
  })
  test('gifts and blessings taken once', () => {
    const gift = c.takeCouncilGift(base(), { id, kind: 'gift', until: NOW + 60_000 }, NOW)
    expect(gift.coop.boosts['prod-3']).toBe(1)
    expect(c.takeCouncilGift(gift.coop, { id, kind: 'gift', until: NOW + 60_000 }, NOW)).toBe(null)
    expect(c.validCoop(gift.coop)).toBe(true)
    const wave = c.takeCouncilGift(base(), { id, kind: 'frenzy-wave', until: NOW + 60_000 }, NOW)
    expect(wave.coop.frenzyUntil).toBeGreaterThan(NOW)
    expect(c.takeCouncilGift(base(), { id, kind: 'double', until: NOW + 60_000 }, NOW)).toBe(null)
    const blessed = c.takeBlessing(base(), { id })
    expect(blessed.boosts['prod-10']).toBe(1)
    expect(c.takeBlessing(blessed, { id })).toBe(null)
    expect(c.validCoop(blessed)).toBe(true)
  })
})

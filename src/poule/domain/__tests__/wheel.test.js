import { describe, expect, it as test } from 'vitest'
import { PRIZES, drawPrize, odds, prizePool, spunToday, validWheel } from '../wheel.js'
import { freshCoop, validCoop, wheelPrize } from '../coop.js'

describe('roue du jour', () => {
  test('odds sum to 100 %, rare prizes stay rare', () => {
    const all = odds({ coop: true })
    expect(Math.abs(all.reduce((a, p) => a + p.chance, 0) - 100) < 1e-9).toBe(true)
    const rare = all.filter((p) => p.rare).reduce((a, p) => a + p.chance, 0)
    expect(rare < 10).toBe(true)
    expect(rare > 3).toBe(true)
  })

  test('no farm prizes without a farm, no look when all owned', () => {
    expect(prizePool({ coop: false }).some((p) => p.coop)).toBe(false)
    expect(prizePool({ looks: false }).some((p) => p.look)).toBe(false)
    for (let i = 0; i < 200; i++) expect(drawPrize(Math.random, { coop: false }).coop).toBe(undefined)
  })

  test('draws follow the weights', () => {
    expect(drawPrize(() => 0).id).toBe(PRIZES[0].id)
    expect(drawPrize(() => 0.99999).id).toBe(PRIZES.at(-1).id)
  })

  test('once a day', () => {
    expect(spunToday({ day: '2026-12-03', prize: 'grain' }, '2026-12-03')).toBe(true)
    expect(spunToday({ day: '2026-12-02', prize: 'grain' }, '2026-12-03')).toBe(false)
    expect(spunToday(null, '2026-12-03')).toBe(false)
    expect(validWheel({ day: 'nope' })).toBe(null)
    expect(validWheel({ day: '2026-12-03', prize: 'x' })).toEqual({ day: '2026-12-03', prize: null })
  })

  test('farm prizes', () => {
    const now = Date.parse('2026-12-03T12:00:00Z')
    const coop = { ...freshCoop(now), buildings: { nest: 10 } }
    const byId = (id) => PRIZES.find((p) => p.id === id)
    const eggs = wheelPrize(coop, byId('eggs-60'), now)
    expect(eggs.eggs).toBeGreaterThan(100)
    expect(eggs.coop.eggs).toBe(coop.eggs + eggs.eggs)
    expect(wheelPrize(coop, byId('feather'), now).coop.feathers).toBe(coop.feathers + 1)
    expect(wheelPrize(coop, byId('fragments'), now).coop.fragments).toBe(coop.fragments + 3)
    expect(wheelPrize(coop, byId('frenzy'), now).coop.frenzyUntil).toBeGreaterThan(now)
    expect(validCoop(wheelPrize(coop, byId('ticket'), now).coop)).toBe(true)
  })
})

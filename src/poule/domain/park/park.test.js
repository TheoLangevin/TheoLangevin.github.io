import { describe, expect, it } from 'vitest'
import { HYBRIDS, PARK_UNLOCK, SPECIES, TRAINERS } from '../../config/park.js'
import * as c from '../coop.js'
import * as B from './battle.js'
import * as P from './park.js'

const NOW = Date.parse('2026-12-14T10:00:00Z')
const seq = (...xs) => {
  let i = 0
  return () => xs[i++ % xs.length]
}
const opened = () => ({ ...c.freshCoop(NOW), lifetime: PARK_UNLOCK, eggs: 1e30, buildings: { nest: 10 } })

describe('Poule Park', () => {
  it('s’ouvre à 10^24 œufs pondus, et la sauvegarde reste valide', () => {
    expect(P.isUnlocked(c.freshCoop(NOW))).toBe(false)
    expect(P.isUnlocked(opened())).toBe(true)
    expect(c.validCoop(opened())).toBe(true)
    // An old coop without park gets one.
    const old = c.freshCoop(NOW)
    delete old.park
    expect(c.upgradeCoop(old).park.plots.length).toBe(6)
  })

  it('fouilles : 3 gratuites par jour, puis des œufs, de plus en plus cher', () => {
    let coop = opened()
    for (let i = 0; i < 5; i++) {
      expect(P.digCost(coop, NOW)).toBe(0)
      coop = P.dig(coop, NOW, seq(0.1, 0.5, 0.5, 0.9)).coop
    }
    expect(Object.values(P.parkOf(coop).dna).reduce((a, b) => a + b, 0)).toBeGreaterThan(11)
    const first = P.digCost(coop, NOW)
    expect(first).toBeGreaterThan(0)
    const eggs = coop.eggs
    coop = P.dig(coop, NOW, Math.random).coop
    expect(coop.eggs).toBe(eggs - first)
    expect(P.digCost(coop, NOW)).toBe(first * 1.5)
    // A new day: free again.
    expect(P.digCost(coop, NOW + 86_400_000)).toBe(0)
  })

  it('couveuse : l’ADN donne un œuf, qui éclot à l’heure (ou avec de l’ambre)', () => {
    let coop = opened()
    coop = { ...coop, park: { ...P.parkOf(coop), dna: { dodo: 25 }, amber: 3 } }
    expect(P.canHatch(coop, 'dodo')).toBe(true)
    coop = P.startHatch(coop, 'dodo', NOW)
    expect(P.parkOf(coop).dna.dodo).toBe(15)
    expect(P.collectHatch(coop, 0, NOW + 60_000)).toBe(null)
    coop = P.skipHatch(coop, 0, NOW + 60_000)
    expect(P.parkOf(coop).amber).toBe(2)
    const { coop: next, creature } = P.collectHatch(coop, 0, NOW + 60_000, seq(0.5))
    expect(creature.s).toBe('dodo')
    expect(creature.g.every((g) => g > 1 && g < 1.05)).toBe(true)
    expect(P.parkOf(next).team).toEqual([creature.id])
    expect(c.validCoop(next)).toBe(true)
  })

  it('hybrides : il faut les deux parents au niveau 10', () => {
    const hybrid = HYBRIDS.find((h) => h.id === 'licorne')
    let coop = opened()
    const park = P.parkOf(coop)
    coop = {
      ...coop,
      park: {
        ...park,
        dna: { dodo: 40, coq: 40 },
        amber: 10,
        creatures: [
          { id: 1, s: 'dodo', lv: 10, g: [1, 1, 1], sh: false },
          { id: 2, s: 'coq', lv: 9, g: [1, 1, 1], sh: false },
        ],
        nextId: 3,
      },
    }
    expect(P.canHatch(coop, hybrid.id)).toBe(false)
    coop.park.creatures[1].lv = 10
    expect(P.canHatch(coop, hybrid.id)).toBe(true)
    coop = P.startHatch(coop, hybrid.id, NOW)
    expect(P.parkOf(coop).amber).toBe(5)
    expect(P.parkOf(coop).dna).toEqual({ dodo: 10, coq: 10 })
  })

  it('enclos, visiteurs et caisse : l’argent vient des poules exposées', () => {
    let coop = opened()
    const park = P.parkOf(coop)
    coop = { ...coop, park: { ...park, creatures: [1, 2, 3, 4].map((id) => ({ id, s: id < 4 ? 'rex' : 'dodo', lv: 1, g: [1, 1, 1], sh: false })), nextId: 5 } }
    coop = P.buildPlot(coop, 0, NOW)
    expect(P.plotPrice(coop)).toBe(300)
    coop = P.placeCreature(coop, 0, 1, NOW)
    coop = P.placeCreature(coop, 0, 2, NOW)
    // One species per enclosure.
    expect(P.placeCreature(coop, 0, 4, NOW)).toBe(null)
    expect(P.incomeOf(P.parkOf(coop))).toBe(20 * 2 * 0.03)
    expect(Math.abs(P.tillOf(coop, NOW + 10_000) - (12)) < 1e-3).toBe(true)
    // The till stops filling after 12 h.
    expect(Math.abs(P.tillOf(coop, NOW + 48 * 3600_000) - (1.2 * 12 * 3600)) < 1e-3).toBe(true)
    coop = P.collect(coop, NOW + 10_000)
    expect(P.parkOf(coop).money).toBe(12)
    expect(P.fameBonus(coop)).toBeGreaterThan(0.15)
    expect(c.globalMultiplier(coop)).toBeGreaterThan(c.globalMultiplier({ ...coop, park: { ...coop.park, earned: 0 } }))
    // A kiosk: +8 % per level for the fountain.
    coop = { ...coop, park: { ...coop.park, money: 500 } }
    coop = P.buildKiosk(coop, 0, 'fountain', NOW + 10_000)
    expect(P.parkOf(coop).money).toBe(200)
    expect(Math.abs(P.incomeOf(P.parkOf(coop)) - (1.2 * 1.08)) < 1e-3).toBe(true)
    // Feeding raises a level.
    coop = { ...coop, park: { ...coop.park, money: 1000 } }
    coop = P.feed(coop, 1, NOW + 10_000)
    expect(P.creatureOf(coop, 1).lv).toBe(2)
    expect(c.validCoop(coop)).toBe(true)
  })

  it('combat : déterministe, et la plus forte équipe gagne', () => {
    const strong = [{ s: 'rex', lv: 20, g: [1.1, 1.1, 1.1], sh: false }, { s: 'dragon', lv: 20, g: [1, 1, 1], sh: false }]
    const weak = [{ s: 'dodo', lv: 1, g: [1, 1, 1], sh: false }, { s: 'velo', lv: 1, g: [1, 1, 1], sh: false }]
    const one = B.simulate(strong, weak, 42)
    expect(one.winner).toBe('a')
    expect(B.simulate(strong, weak, 42).log).toEqual(one.log)
    expect(B.simulate(weak, strong, 7).winner).toBe('b')
    expect(one.log.some((e) => e.kind === 'ko')).toBe(true)
  })

  it('dresseurs : de plus en plus forts', () => {
    const power = (n) => B.trainerOf(n).team.reduce((a, x) => a + P.powerOf(x), 0)
    expect(power(1)).toBeLessThan(power(10))
    expect(power(10)).toBeLessThan(power(TRAINERS))
    expect(B.ratingChange(1000, 1200, true)).toBeGreaterThan(B.ratingChange(1000, 800, true))
    expect(SPECIES.every((s) => s.icon && s.skill)).toBe(true)
  })

  it('éclosions : 3 par jour au prix normal, puis de plus en plus cher', () => {
    let coop = opened()
    coop = { ...coop, park: { ...P.parkOf(coop), dna: { dodo: 500 }, incubators: [null, null, null] } }
    const take = () => {
      const before = P.parkOf(coop).dna.dodo
      coop = P.startHatch(coop, 'dodo', NOW)
      const after = P.parkOf(coop).dna.dodo
      coop = { ...coop, park: { ...coop.park, incubators: [null, null, null] } }
      return before - after
    }
    expect([take(), take(), take(), take(), take()]).toEqual([10, 10, 10, 20, 30])
    expect(P.hatchFactor(coop, NOW)).toBe(4)
    expect(P.hatchFactor(coop, NOW + 86_400_000)).toBe(1)
    expect(c.validCoop(coop)).toBe(true)
  })
})

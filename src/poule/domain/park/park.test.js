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
    // Two rexes: a rex wants to be alone (mood 40 − 15 = 25 → ×0.75).
    expect(P.happinessOf(P.parkOf(coop), 0).value).toBe(25)
    // The encyclopedia: rex and dodo seen, +2 % each.
    expect(Math.abs(P.incomeOf(P.parkOf(coop), NOW) - 20 * 2 * 0.75 * 0.03 * 1.04) < 1e-9).toBe(true)
    expect(Math.abs(P.tillOf(coop, NOW + 10_000) - (9.36)) < 1e-3).toBe(true)
    // The till stops filling after 12 h.
    expect(Math.abs(P.tillOf(coop, NOW + 48 * 3600_000) - (0.936 * 12 * 3600)) < 1e-3).toBe(true)
    coop = P.collect(coop, NOW + 10_000)
    expect(P.parkOf(coop).money).toBe(9)
    expect(P.fameBonus(coop)).toBeGreaterThan(0.14)
    expect(c.globalMultiplier(coop)).toBeGreaterThan(c.globalMultiplier({ ...coop, park: { ...coop.park, earned: 0 } }))
    // A kiosk: +8 % per level for the fountain.
    coop = { ...coop, park: { ...coop.park, money: 500 } }
    coop = P.buildKiosk(coop, 0, 'fountain', NOW + 10_000)
    expect(P.parkOf(coop).money).toBe(200)
    expect(Math.abs(P.incomeOf(P.parkOf(coop), NOW) - (0.9 * 1.12)) < 1e-3).toBe(true)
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

  it('éclosions : 6 par jour au prix normal, puis de plus en plus cher', () => {
    let coop = opened()
    coop = { ...coop, park: { ...P.parkOf(coop), dna: { dodo: 500 }, incubators: [null, null, null] } }
    const take = () => {
      const before = P.parkOf(coop).dna.dodo
      coop = P.startHatch(coop, 'dodo', NOW)
      const after = P.parkOf(coop).dna.dodo
      coop = { ...coop, park: { ...coop.park, incubators: [null, null, null] } }
      return before - after
    }
    expect(Array.from({ length: 8 }, take)).toEqual([10, 10, 10, 10, 10, 10, 20, 30])
    expect(P.hatchFactor(coop, NOW)).toBe(4)
    expect(P.hatchFactor(coop, NOW + 86_400_000)).toBe(1)
    expect(c.validCoop(coop)).toBe(true)
  })

  it('bonheur : décors aimés, taille du groupe, carnivore à côté', () => {
    let coop = opened()
    const park = P.parkOf(coop)
    const c = (id, s) => ({ id, s, lv: 1, g: [1, 1, 1], sh: false })
    coop = { ...coop, park: { ...park, money: 1e6, creatures: [c(1, 'dodo'), c(2, 'dodo'), c(3, 'rex')], nextId: 4 } }
    coop = P.buildPlot(coop, 0, NOW)
    coop = P.buildPlot(coop, 2, NOW)
    coop = P.placeCreature(coop, 0, 1, NOW)
    // Alone, the dodo is lonely: 40 − 20.
    expect(P.happinessOf(P.parkOf(coop), 0).value).toBe(20)
    coop = P.placeCreature(coop, 0, 2, NOW)
    expect(P.happinessOf(P.parkOf(coop), 0).value).toBe(60)
    coop = P.buyDecor(coop, 0, 'nest', NOW)
    coop = P.buyDecor(coop, 0, 'flowers', NOW)
    expect(P.happinessOf(P.parkOf(coop), 0).value).toBe(100)
    // A rex next door frightens them.
    coop = P.placeCreature(coop, 2, 3, NOW)
    expect(P.happinessOf(P.parkOf(coop), 0).value).toBe(75)
    expect(P.happinessOf(P.parkOf(coop), 0).reasons.some((r) => !r.good)).toBe(true)
    // A happy hen fights better.
    expect(P.statsIn(coop, P.creatureOf(coop, 1)).hp).toBeGreaterThan(P.statsOf(P.creatureOf(coop, 1)).hp)
    expect(c3valid(coop)).toBe(true)
  })

  it('labo, compétences, élevage, encyclopédie et ligues', () => {
    let coop = opened()
    const park = P.parkOf(coop)
    coop = {
      ...coop,
      park: {
        ...park,
        money: 1e7,
        amber: 50,
        dna: { velo: 200 },
        creatures: [
          { id: 1, s: 'velo', lv: 10, g: [1.2, 0.9, 1], sh: false },
          { id: 2, s: 'velo', lv: 9, g: [0.9, 1.15, 1.1], sh: false, m: 'albino' },
        ],
        nextId: 3,
      },
    }
    // Lab.
    expect(P.researchCost(P.parkOf(coop), 'digs')).toBe(2500)
    coop = P.buyResearch(coop, 'digs', NOW)
    expect(P.freeDigsLeft(coop, NOW)).toBe(6)
    // Skills: level 10 picks once.
    expect(P.pickDue(P.creatureOf(coop, 1))).toBe(0)
    expect(P.choosePick(coop, 2, 'vigor')).toBe(null)
    const hp = P.statsOf(P.creatureOf(coop, 1)).hp
    coop = P.choosePick(coop, 1, 'vigor')
    expect(P.statsOf(P.creatureOf(coop, 1)).hp).toBe(Math.round(hp * 1.15))
    expect(P.pickDue(P.creatureOf(coop, 1))).toBe(-1)
    // Breeding: genes from the best of both.
    coop = P.breed(coop, 1, 2, NOW, seq(0.5, 0.5, 0.5, 0.9, 0.9))
    const slot = P.parkOf(coop).incubators[0]
    expect(slot.s).toBe('velo')
    expect(slot.g).toEqual([1.2, 1.15, 1.1])
    const born = P.collectHatch(coop, 0, slot.until, seq(0.5)).creature
    expect(born.g).toEqual([1.2, 1.15, 1.1])
    expect(c3valid(coop)).toBe(true)
    // Encyclopedia.
    expect(P.dexEntry(P.parkOf(coop), 'velo').owned).toBe(2)
    expect(P.dexDone(P.parkOf(coop))).toBe(1)
    // Leagues: a reward the first time each week.
    coop = { ...coop, park: { ...coop.park, arena: { ...coop.park.arena, week: '2026-12-14', rating: 1090 } } }
    const up = P.arenaResult(coop, { won: true, delta: 20, week: '2026-12-14', day: '2026-12-14' })
    expect(up.promoted.id).toBe('silver')
    expect(P.parkOf(up.coop).amber).toBe(P.parkOf(coop).amber + 2)
    const again = P.arenaResult(up.coop, { won: true, delta: 5, week: '2026-12-14', day: '2026-12-14' })
    expect(again.promoted).toBe(null)
  })

  it('événements : arrivent, se répondent, se ratent', () => {
    let coop = opened()
    const park = P.parkOf(coop)
    coop = { ...coop, park: { ...park, money: 1e6, creatures: [{ id: 1, s: 'dodo', lv: 1, g: [1, 1, 1], sh: false }], nextId: 2 } }
    coop = P.buildPlot(coop, 0, NOW)
    coop = P.placeCreature(coop, 0, 1, NOW)
    coop = P.tickEvents(coop, NOW, seq(0))
    expect(P.eventOf(coop, NOW)).toBe(null)
    const later = P.parkOf(coop).nextEvent + 1
    coop = P.tickEvents(coop, later, seq(0.5))
    const event = P.eventOf(coop, later)
    expect(event).toBeTruthy()
    const vip = { ...coop, park: { ...coop.park, event: { id: 'press', until: later + 1000 } } }
    const out = P.answerEvent(vip, 0, later, seq(0.1))
    expect(out.outcome.boost.mult).toBe(2)
    expect(Math.abs(P.incomeOf(P.parkOf(out.coop), later) - 2 * P.baseIncome(P.parkOf(out.coop))) < 1e-9).toBe(true)
    expect(P.eventOf(out.coop, later)).toBe(null)
    // An unanswered event goes away.
    expect(P.eventOf(coop, later + 7 * 3600_000)).toBe(null)
  })
})

const c3valid = (coop) => c.validCoop(coop)

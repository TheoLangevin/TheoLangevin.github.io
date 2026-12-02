import { describe, expect, it as test } from 'vitest'
import { COOP_SKINS, PERKS } from '../../config/coop.js'
import { SWAPS, talentCost } from '../../config/feathers.js'
import {
  bossTries,
  buyPerk,
  buySkin,
  buyTalent,
  freeFeathers,
  freshCoop,
  globalMultiplier,
  goldenStays,
  hatch,
  henSlots,
  maxExpeditions,
  moveHouse,
  offlineCap,
  starDupes,
  swapFeathers,
  swapsLeft,
  tapValue,
  upgradeCoop,
  validCoop,
} from '../coop.js'

const NOW = Date.parse('2026-12-02T12:00:00Z')
const rich = (feathers) => ({ ...freshCoop(NOW), feathers, lifetime: feathers ** 3 * 1e9 })

describe('golden feathers', () => {
  test('ranks need the rank before', () => {
    const coop = rich(1000)
    expect(buyPerk(coop, 'golden-eye-2')).toBe(coop)
    const two = buyPerk(buyPerk(coop, 'golden-eye'), 'golden-eye-2')
    expect(two.perks).toEqual(['golden-eye', 'golden-eye-2'])
    expect(validCoop(two)).toBe(true)
    for (const perk of PERKS) if (perk.requires) expect(PERKS.some((p) => p.id === perk.requires)).toBe(true)
  })

  test('new perks change the rules they name', () => {
    let coop = rich(5000)
    for (const id of ['fourth-slot', 'fifth-slot', 'traveler', 'warrior-heart', 'soft-fusion', 'rolling-egg']) coop = buyPerk(coop, id)
    expect(henSlots(coop)).toBe(5)
    expect(maxExpeditions(coop)).toBe(4)
    expect(bossTries(coop)).toBe(4)
    expect(starDupes(coop)).toBe(2)
    expect(goldenStays(coop)).toBe(16)
    expect(validCoop(coop)).toBe(true)
  })

  test('talents: dearer each level, capped where they say, and they count', () => {
    expect([0, 1, 2, 3].map(talentCost)).toEqual([10, 26, 47, 70])
    let coop = rich(400)
    const base = globalMultiplier(coop)
    coop = buyTalent(buyTalent(coop, 'prod'), 'prod')
    expect(coop.talents.prod).toBe(2)
    expect(Math.abs(globalMultiplier(coop) / base - 1.1) < 1e-9).toBe(true)
    expect(freeFeathers(coop)).toBe(400 - 10 - 26)
    const taps = tapValue(coop)
    expect(tapValue(buyTalent(coop, 'tap')) > taps).toBe(true)
    let night = rich(100000)
    for (let i = 0; i < 30; i++) night = buyTalent(night, 'offline') ?? night
    expect(night.talents.offline).toBe(12)
    expect(offlineCap(night)).toBe(20 * 3600)
    expect(validCoop(night)).toBe(true)
    expect(buyTalent(rich(5), 'prod')).toBe(null)
  })

  test('feather looks cost feathers, never eggs', () => {
    const look = COOP_SKINS.find((s) => s.feathers)
    const poor = { ...rich(10), eggs: 1e30 }
    expect(buySkin(poor, look.id)).toBe(poor)
    const bought = buySkin(rich(look.feathers), look.id)
    expect(bought.skins).toContain(look.id)
    expect(freeFeathers(bought)).toBe(0)
  })

  test('swaps: a few a day, for tickets or fragments', () => {
    let coop = rich(1000)
    for (let i = 0; i < SWAPS.ticket.perDay; i++) coop = swapFeathers(coop, 'ticket', NOW)
    expect(coop.tickets).toBe(SWAPS.ticket.perDay)
    expect(swapFeathers(coop, 'ticket', NOW)).toBe(null)
    expect(swapsLeft(coop, 'ticket', NOW + 86400000)).toBe(SWAPS.ticket.perDay)
    coop = swapFeathers(coop, 'fragment', NOW)
    expect(coop.fragments).toBe(1)
    expect(freeFeathers(coop)).toBe(1000 - 3 * 25 - 40)
    expect(validCoop(coop)).toBe(true)
  })

  test('twin hatch sometimes gives two hens', () => {
    const coop = { ...buyPerk(rich(1000), 'twin-hatch'), eggs: 1e12 }
    let twins = 0
    for (let i = 0; i < 200; i++) if (hatch(coop, (i * 0.618) % 1, (i * 0.381) % 1)?.twin) twins++
    expect(twins > 0 && twins < 60).toBe(true)
  })

  test('memory of the estate keeps a tenth of each building', () => {
    const coop = { ...buyPerk(buyPerk(rich(1000), 'nest-memory'), 'nest-memory-2'), lifetime: 1e20, total: 1e20, buildings: { nest: 200, straw: 55 } }
    const moved = moveHouse(coop).coop
    expect(moved.buildings.nest).toBe(20)
    expect(moved.buildings.straw).toBe(5)
  })

  test('older saves get the new fields', () => {
    const old = freshCoop(NOW)
    delete old.talents
    delete old.featherSpent
    delete old.featherSwaps
    expect(validCoop(upgradeCoop(old))).toBe(true)
  })
})

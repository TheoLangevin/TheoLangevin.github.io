import { describe, expect, it as test } from 'vitest'
import { ADVENT, FINALE, SACK_COST, SACK_ITEMS, SLEIGH } from '../../config/christmas.js'
import { UPGRADES } from '../../config/upgrades.js'
import { ADVENT_DAYS } from '../../config/christmas.js'
import { claimXmas, freshCoop, receiveGift, validCoop } from '../coop.js'
import { adventOn, adventToday, boxState, claimFinale, freshAdvent, giftsLeft, openBox, openSack, playSleigh, sendGift, validAdvent } from '../advent.js'

const at = (iso) => Date.parse(iso)
const DEC5 = at('2026-12-05T10:00:00Z')

describe('advent calendar', () => {
  test('every reward item exists and is exclusive', () => {
    const ids = new Set(UPGRADES.map((u) => u.id))
    const all = [...ADVENT_DAYS.map((d) => d.item).filter(Boolean), ...SACK_ITEMS, ...FINALE.items]
    for (const id of all) {
      expect(ids.has(id)).toBe(true)
      expect(UPGRADES.find((u) => u.id === id).exclusive).toBe(true)
    }
    expect(ADVENT_DAYS.length).toBe(ADVENT.days)
  })

  test('opens today for free, missed days for snowflakes, never the future', () => {
    expect(adventOn(at('2026-11-30T23:00:00Z'))).toBe(false)
    expect(adventToday(DEC5)).toBe(5)
    let advent = freshAdvent()
    expect(boxState(advent, 6, DEC5)).toBe('locked')
    expect(openBox(advent, 6, DEC5)).toBe(null)
    const today = openBox(advent, 5, DEC5)
    expect(today.cost).toBe(0)
    expect(today.gift.items).toEqual(['fairy-lights'])
    advent = today.advent
    expect(openBox(advent, 5, DEC5)).toBe(null)
    expect(openBox(advent, 2, DEC5)).toBe(null) // no snowflakes yet
    advent = { ...advent, flakes: ADVENT.catchUp }
    const missed = openBox(advent, 2, DEC5)
    expect(missed.cost).toBe(ADVENT.catchUp)
    expect(missed.advent.flakes).toBe(60)
  })

  test('an item already owned turns into snowflakes', () => {
    const result = openBox(freshAdvent(), 5, DEC5, ['fairy-lights'])
    expect(result.gift.items).toEqual([])
    expect(result.advent.flakes).toBe(50)
  })

  test('after the 24th every box is a missed one, until the close', () => {
    const dec27 = at('2026-12-27T10:00:00Z')
    expect(boxState(freshAdvent(), 24, dec27)).toBe('missed')
    expect(adventOn(at('2027-01-06T20:00:00Z'))).toBe(true)
    expect(adventOn(at('2027-01-07T00:00:00Z'))).toBe(false)
  })

  test('the sleigh pays within the run and the day', () => {
    let advent = freshAdvent()
    const run = playSleigh(advent, { gifts: 100, stars: 5 }, DEC5)
    expect(run.flakes).toBe(SLEIGH.perRun)
    advent = run.advent
    advent = playSleigh(advent, { gifts: 100 }, DEC5).advent
    const third = playSleigh(advent, { gifts: 100 }, DEC5)
    expect(third.flakes).toBe(SLEIGH.perDay - 2 * SLEIGH.perRun)
    expect(playSleigh(third.advent, { gifts: 5 }, DEC5).flakes).toBe(0)
    expect(playSleigh(third.advent, { gifts: 5 }, at('2026-12-06T10:00:00Z')).flakes).toBe(10)
  })

  test('sacks: free ones first, then snowflakes; rare ones give a new item', () => {
    let advent = { ...freshAdvent(), sacks: 1, flakes: SACK_COST }
    const free = openSack(advent, DEC5, [], 0.7, 0)
    expect(free.free).toBe(true)
    expect(free.tier.id).toBe('rare')
    expect(free.gift.items).toEqual([SACK_ITEMS[0]])
    advent = free.advent
    const paid = openSack(advent, DEC5, [SACK_ITEMS[0]], 0.1, 0.9)
    expect(paid.free).toBe(false)
    expect(paid.tier.id).toBe('common')
    expect(paid.advent.flakes).toBe(paid.gift.flakes)
    expect(openSack(paid.advent, DEC5, [], 0.1, 0.1)).toBe(null)
    const legend = openSack({ ...freshAdvent(), sacks: 1 }, DEC5, SACK_ITEMS, 0.99, 0.5)
    expect(legend.tier.id).toBe('legend')
    expect(legend.gift.items).toEqual([])
    expect(legend.gift.tokens).toBeGreaterThan(0)
  })

  test('the finale needs the 24 boxes, comes once, then gives hens to send', () => {
    const half = { ...freshAdvent(), opened: [1, 2, 3] }
    expect(claimFinale(half)).toBe(null)
    const all = { ...freshAdvent(), opened: Array.from({ length: 24 }, (_, i) => i + 1) }
    const finale = claimFinale(all)
    expect(finale.gift.items).toEqual(FINALE.items)
    expect(claimFinale(finale.advent)).toBe(null)
    expect(giftsLeft(all)).toBe(0)
    let advent = finale.advent
    expect(giftsLeft(advent)).toBe(FINALE.gifts)
    for (let i = 0; i < FINALE.gifts; i++) advent = sendGift(advent)
    expect(sendGift(advent)).toBe(null)
    expect(validAdvent(advent)).toEqual(advent)
  })

  test('refuses broken states', () => {
    expect(validAdvent(null)).toBe(null)
    expect(validAdvent({ ...freshAdvent(), flakes: -1 })).toBe(null)
    expect(validAdvent({ ...freshAdvent(), opened: [1, 1, 99] }).opened).toEqual([1])
  })

  test('the coop gets the reindeer hen and the village once, and each elf hen once', () => {
    const coop = freshCoop(DEC5)
    expect(claimXmas(coop, false)).toBe(null)
    const won = claimXmas(coop, true)
    expect(won.hens.renne).toBe(1)
    expect(won.skin.decor).toBe('village')
    expect(validCoop(won)).toBe(true)
    expect(claimXmas(won, true)).toBe(null)
    const gift = receiveGift(won, 'abc_1')
    expect(gift.hens.lutine).toBe(1)
    expect(receiveGift(gift, 'abc_1')).toBe(null)
    expect(receiveGift(gift, 'abc_2').hens.lutine).toBe(2)
  })

  test('combos pay a bonus, the best score is kept', () => {
    const first = playSleigh(freshAdvent(), { gifts: 10, combos: 2, score: 300 }, DEC5)
    expect(first.flakes).toBe(10 * SLEIGH.perGift + 2 * SLEIGH.perCombo)
    expect(first.record).toBe(false)
    const second = playSleigh(first.advent, { gifts: 1, score: 500 }, DEC5)
    expect(second.record).toBe(true)
    expect(second.advent.sleigh.best).toBe(500)
    expect(playSleigh(second.advent, { score: 100 }, DEC5).advent.sleigh.best).toBe(500)
    expect(validAdvent(second.advent).sleigh.best).toBe(500)
  })
})

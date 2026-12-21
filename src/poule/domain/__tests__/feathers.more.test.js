import { expect, it as test } from 'vitest'
import { MASTERY_AT, SWAPS, talentCost, talentTotal } from '../../config/feathers.js'
import { SUMMIT_UNLOCK } from '../../config/summit.js'
import * as c from '../coop.js'
import * as S from '../summit.js'

const NOW = Date.UTC(2026, 11, 21, 12)
const rich = (extra = {}) => ({ ...c.freshCoop(NOW), feathers: 4e9, lifetime: SUMMIT_UNLOCK * 1e6, buildings: { nest: 10 }, ...extra })

test('talents : plus de plafond à 1000, et le total reste juste', () => {
  let sum = 0
  for (let k = 0; k < 1500; k++) sum += talentCost(k)
  expect(talentTotal(1500)).toBe(sum)
  const coop = rich({ talents: { prod: 1000 } })
  expect(c.validCoop(coop)).toBe(true)
  const next = c.buyTalent(coop, 'prod')
  expect(next.talents.prod).toBe(1001)
  expect(c.validCoop({ ...coop, feathers: 1e12, talents: { prod: 20000 } })).toBe(true)
})

test('Maîtrises : cachées avant le niveau 1000 de production, puis multiplient', () => {
  expect(c.buyTalent(rich({ talents: { prod: MASTERY_AT - 1 } }), 'm-prod')).toBe(null)
  const open = rich({ talents: { prod: MASTERY_AT } })
  const one = c.buyTalent(open, 'm-prod')
  expect(one.talents['m-prod']).toBe(1)
  expect(Math.abs(c.production(one) / c.production(open) - 1.2) < 1e-9).toBe(true)
  expect(c.freeFeathers(open) - c.freeFeathers(one)).toBe(1e7)
  expect(c.validCoop(one)).toBe(true)
  expect(c.tapEarned(c.buyTalent(open, 'm-tap'), 1, NOW) / c.tapEarned(open, 1, NOW)).toBeGreaterThan(1.29)
})

test('marché du Sommet : éclats, coffre, essai de Tour, quelques fois par jour', () => {
  const coop = rich({ summit: S.freshSummit() })
  const shards = c.swapFeathers(coop, 'shards', NOW)
  expect(shards.summit.shards).toBe(500)
  expect(c.freeFeathers(coop) - c.freeFeathers(shards)).toBe(SWAPS.shards.feathers)
  const chest = c.swapFeathers(coop, 'chest', NOW)
  expect(chest.summit.bag.length).toBe(1)
  expect(c.validCoop(chest)).toBe(true)
  // no try used: nothing to give back
  expect(c.swapFeathers(coop, 'climb', NOW)).toBe(null)
  const used = c.finishTowerFight(coop, 0, NOW).coop
  expect(c.swapFeathers(used, 'climb', NOW).summit.tower.tries).toBe(0)
  let s = coop
  for (let i = 0; i < SWAPS.shards.perDay; i++) s = c.swapFeathers(s, 'shards', NOW)
  expect(c.swapFeathers(s, 'shards', NOW)).toBe(null)
  expect(c.validCoop(s)).toBe(true)
  // closed summit: no market
  expect(c.swapFeathers({ ...c.freshCoop(NOW), feathers: 4e9 }, 'shards', NOW)).toBe(null)
})

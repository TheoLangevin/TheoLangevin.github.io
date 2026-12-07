import { expect, it as test } from 'vitest'
import * as c from './coop.js'
import { moveSpeedup, nextGoal } from './goal.js'

const NOW = Date.UTC(2026, 11, 7, 12)
const base = () => ({ ...c.freshCoop(NOW), calendar: { last: '2026-12-07', streak: 1 } })

test('objectif : une ferme neuve apprend à toucher la poule', () => {
  expect(nextGoal(c.freshCoop(NOW), NOW).id).toBe('tap')
})

test('objectif : cadeau de bienvenue, un nid qui pond déjà', () => {
  const s = c.welcomeCoop(NOW)
  expect(c.validCoop(s)).toBe(true)
  expect(c.production(s) > 0).toBe(true)
  expect(nextGoal({ ...s, lifetime: 20, total: 20 }, NOW).id).not.toBe('tap')
})

test('objectif : le déménagement quand il fait aller ×1,5 plus vite', () => {
  const rich = { ...base(), lifetime: 1e15, total: 1e15, eggs: 1e10, buildings: { nest: 50 }, revealed: ['nest'] }
  const goal = nextGoal(rich, NOW)
  expect(goal.id).toBe('move')
  expect(goal.part).toBe('prestige')
  expect(/Déménage : \+\d+ plumes d’or, ta ferme ira ×\d/.test(goal.title)).toBe(true)
  expect(moveSpeedup(rich) >= 1.5).toBe(true)
  // Already many feathers: a small gain is not pushed.
  const moved = { ...rich, feathers: c.featherGain(rich) - 1 }
  expect(nextGoal(moved, NOW).id).not.toBe('move')
})

test('objectif : la première plume approche, puis le meilleur achat', () => {
  const s = { ...base(), lifetime: 5e8, total: 5e8, eggs: 100, buildings: { nest: 5 }, revealed: ['nest'] }
  expect(nextGoal(s, NOW, (p) => p === 'goals').id).toBe('first-feather')
  const early = { ...s, lifetime: 1e4, total: 1e4 }
  expect(nextGoal(early, NOW, (p) => p === 'goals').id).toBe('buy')
})

test('objectif : un boost dans le sac se rappelle', () => {
  const s = { ...base(), lifetime: 1e4, total: 1e4, buildings: { nest: 5 }, revealed: ['nest'], boosts: { 'prod-2': 1 } }
  expect(nextGoal(s, NOW).id).toBe('boost')
})

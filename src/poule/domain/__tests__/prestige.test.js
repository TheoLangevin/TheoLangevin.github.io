import { describe, expect, it as test } from 'vitest'
import { LEVEL_REWARDS, MAX_LEVEL, levelFrame, xpForLevel } from '../../config/progression.js'
import { upgradeById } from '../../config/upgrades.js'
import { levelFromXp, levelProgress } from '../progression.js'

describe('niveaux de prestige', () => {
  test('the cap is 100, reached with enough XP', () => {
    expect(MAX_LEVEL).toBe(100)
    expect(levelFromXp(xpForLevel(73))).toBe(73)
    expect(levelFromXp(1e9)).toBe(100)
    expect(levelProgress(1e9).ratio).toBe(1)
  })
  test('every reward is a real look, never sold', () => {
    for (const [level, reward] of Object.entries(LEVEL_REWARDS)) {
      expect(Number(level) > 50 && Number(level) <= 100).toBe(true)
      for (const id of reward.items) {
        expect(upgradeById(id)?.exclusive).toBe(true)
        expect(upgradeById(id).prestige).toBe(Number(level))
      }
    }
  })
  test('frames by level', () => {
    expect(levelFrame(49)).toBe(null)
    expect(levelFrame(50).id).toBe('bronze')
    expect(levelFrame(85).id).toBe('diamond')
    expect(levelFrame(100).id).toBe('cosmic')
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { UPGRADES } from './upgrades.js'
import { ACHIEVEMENTS } from './achievements.js'

/**
 * The Firestore rules cap a save's lists. A cap below what the game lets a
 * player own refuses every sync of that player for good (PBO, Dec. 2026:
 * 51 items bought, rule at 50).
 */
const rules = readFileSync(new URL('../../../firestore.rules', import.meta.url), 'utf8')
const cap = (field) => Number(rules.match(new RegExp(`save\\.${field}\\.size\\(\\) <= (\\d+)`))[1])

describe('règles Firestore : de la marge pour tout ce qu’on peut posséder', () => {
  it('objets achetés', () => {
    expect(cap('upgrades')).toBeGreaterThanOrEqual(UPGRADES.length * 2)
  })
  it('succès', () => {
    expect(cap('achievements')).toBeGreaterThanOrEqual(ACHIEVEMENTS.length * 2)
  })
})

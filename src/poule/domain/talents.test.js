import { describe, expect, it } from 'vitest'
import { INSURANCE_DAILY_CAP, TALENTS } from '../config/talents.js'
import { talentEffects } from './talents.js'

describe('talents', () => {
  it('ne rendent jamais la route gagnante à coup sûr', () => {
    const max = Object.fromEntries(TALENTS.map((t) => [t.id, t.max]))
    const e = talentEffects(max)
    // The modes give back 95.5 %; Bec d'or on top must stay under 100 %.
    expect(0.955 * (1 + e.payout)).toBeLessThan(1)
    // Assurance is capped a day.
    expect(e.refundCap).toBe(INSURANCE_DAILY_CAP * max.insurance)
  })
})

import { describe, expect, it } from 'vitest'
import { RESEARCH } from '../../config/lab.js'
import * as c from '../coop.js'

const NOW = Date.parse('2026-12-15T10:00:00Z')
const withLevels = (coop, levels) => ({ ...coop, research: { levels, current: null } })

describe('arbre de recherche du labo', () => {
  it('ouvre les étages avec les niveaux faits, et gère prérequis et doctrines', () => {
    let coop = { ...c.freshCoop(NOW), eggs: 1e30, buildings: { nest: 10 } }
    expect(c.tierOpen(coop, 1)).toBe(true)
    expect(c.researchLock(coop, 'gene-hens')).toBe('tier')
    // 40 levels in floor 1 open floor 2.
    const floor1 = Object.fromEntries(RESEARCH.filter((r) => r.tier === 1).map((r) => [r.id, Math.min(r.max, 5)]))
    coop = withLevels(coop, floor1)
    expect(c.researchDone(coop)).toBe(40)
    expect(c.researchLock(coop, 'gene-hens')).toBe(null)
    expect(c.researchLock(coop, 'doctrine-industry')).toBe('requires')
    coop = withLevels(coop, { ...floor1, 'gene-hens': 5, 'strong-beaks': 10 })
    expect(c.researchLock(coop, 'doctrine-industry')).toBe(null)
    coop = withLevels(coop, { ...coop.research.levels, 'doctrine-industry': 1 })
    expect(c.researchLock(coop, 'doctrine-craft')).toBe('excluded')
    expect(c.startResearch(coop, 'doctrine-craft', NOW)).toBe(null)
    expect(c.validCoop(coop)).toBe(true)
  })

  it('les nouveaux effets comptent', () => {
    const coop = { ...c.freshCoop(NOW), eggs: 1e30, buildings: { nest: 10 } }
    const cost = c.buildingCost('nest', 10, coop)
    const cheap = withLevels(coop, { 'smart-frames': 10 })
    expect(c.buildingCost('nest', 10, cheap)).toBeLessThan(cost * 0.71)
    const party = withLevels(coop, { 'party-chem': 5 })
    expect(c.frenzyMultiplier(party)).toBe(4)
    const fast = withLevels(coop, { 'lab-robots': 10 })
    expect(c.researchHours(fast, 'rich-feed')).toBeLessThan(c.researchHours(coop, 'rich-feed'))
    const rich = withLevels({ ...coop, lifetime: 1e20 }, { 'feather-dust': 10 })
    expect(c.featherGain(rich)).toBeGreaterThan(c.featherGain({ ...coop, lifetime: 1e20 }))
  })
})

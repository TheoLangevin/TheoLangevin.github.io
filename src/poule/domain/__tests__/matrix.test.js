import { describe, expect, it } from 'vitest'
import { BLUE_REGRET, EGG_DELAY, RED_SPEED, STAGES } from '../../config/matrix.js'
import { TROPHIES } from '../../config/coop.js'
import { PLATINUM } from '../../config/legend.js'
import * as c from '../coop.js'
import * as M from '../matrix.js'

const NOW = Date.UTC(2026, 11, 20, 12)
const APEX = NOW - EGG_DELAY - 1000

/** A farm that reached the Apothéose. */
const apex = () => ({
  ...c.freshCoop(NOW),
  lifetime: 1e30,
  total: 1e28,
  moves: 88,
  buildings: { nest: 40, perch: 12 },
  hens: { fermiere: 5, platine: 5 },
  trophies: TROPHIES.map((t) => t.id),
  legendAt: APEX - 9e8,
  legendSeen: true,
  platinum: PLATINUM.map((t) => t.id),
  apexAt: APEX,
  apexSeen: true,
  claims: ['legend:pantheon', 'apex:firmament'],
})

describe('La pilule', () => {
  it('l’œuf apparaît 3 jours après l’Apothéose, jusqu’au choix', () => {
    expect(M.eggShown(apex(), APEX + 1000)).toBe(false)
    expect(M.eggShown(apex(), NOW)).toBe(true)
    expect(M.eggShown(c.freshCoop(NOW), NOW)).toBe(false)
    expect(c.validCoop(apex())).toBe(true)
  })

  it('pilule bleue : tout reste, le salon arrive, la rouge reste possible 30 jours, une fois', () => {
    const blue = M.takeBluePill(apex(), NOW)
    expect(blue.lifetime).toBe(1e30)
    expect(blue.skins.includes('salon')).toBe(true)
    expect(M.eggShown(blue, NOW)).toBe(false)
    expect(c.validCoop(blue)).toBe(true)
    expect(M.redOpen(blue, NOW + BLUE_REGRET - 1)).toBe(true)
    expect(M.redOpen(blue, NOW + BLUE_REGRET + 1)).toBe(false)
    const red = c.takeRedPill(blue, NOW + 1000)
    expect(red.matrix.regret).toBe(true)
    expect(M.redOpen(red, NOW + 2000)).toBe(false)
  })

  it('pilule rouge : tout repart de zéro, la ferme d’avant devient un souvenir', () => {
    const red = c.takeRedPill(apex(), NOW)
    expect(red.lifetime).toBe(0)
    expect(red.legendAt).toBe(0)
    expect(red.apexAt).toBe(0)
    expect(Object.keys(red.hens)).toEqual([])
    expect(red.claims).toEqual(['legend:pantheon', 'apex:firmament'])
    expect(red.matrix.memory.lifetime).toBe(1e30)
    expect(red.matrix.memory.moves).toBe(88)
    expect(red.matrix.memory.hens).toEqual(['fermiere', 'platine'])
    expect(c.validCoop(red)).toBe(true)
    // Nothing to take twice.
    expect(c.takeRedPill(red, NOW + 1)).toBe(null)
    expect(M.takeBluePill(red, NOW + 1)).toBe(null)
  })

  it('pilule rouge : production ×10, paliers de détraquage, puis la baguette', () => {
    const red = { ...c.takeRedPill(apex(), NOW), buildings: { nest: 10 } }
    const plain = { ...red, matrix: null }
    expect(Math.abs(c.production(red) / c.production(plain) - RED_SPEED) < 1e-9).toBe(true)
    expect(M.stageOf(red)).toBe(0)
    expect(M.stageOf({ ...red, lifetime: 2e6 })).toBe(2)
    expect(M.stageOf({ ...red, lifetime: 5e15 })).toBe(5)
    expect(M.grantWand({ ...red, lifetime: 5e15 }, NOW)).toBe(null)
    const done = M.grantWand({ ...red, lifetime: STAGES.at(-1).at }, NOW + 5)
    expect(done.matrix.wand).toBe(NOW + 5)
    expect(done.skin.decor).toBe('matrix')
    expect(M.stageOf(done)).toBe(0)
    expect(c.validCoop(done)).toBe(true)
  })

  it('création : vérifiée avant d’être envoyée', () => {
    expect(M.creationOf({ name: '  Poule   Néo ', emoji: '🐓', color: '#2ed47a', bonus: 'golden', motto: 'Il n’y a pas de poule.' })).toEqual({
      name: 'Poule Néo',
      emoji: '🐓',
      color: '#2ed47a',
      bonus: 'golden',
      motto: 'Il n’y a pas de poule.',
    })
    expect(M.creationOf({ name: 'X', emoji: '🐓', color: '#2ed47a', bonus: 'golden' })).toBe(null)
    expect(M.creationOf({ name: 'Bonne', emoji: '💣', color: '#2ed47a', bonus: 'golden' })).toBe(null)
    expect(M.creationOf({ name: 'Bonne', emoji: '🐓', color: '#2ed47a', bonus: 'x1000' })).toBe(null)
  })
})

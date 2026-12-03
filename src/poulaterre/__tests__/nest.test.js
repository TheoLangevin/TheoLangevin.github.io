import { describe, expect, it } from 'vitest'
import { BROODING, CHICKS, LAYING, MAX_CHICKS, hatch, layEggs, nextEggIn, pickChick, readNest, startBrooding, waitLabel } from '../game/nest.js'
import { newAdventure, readAdventure, writeAdventure } from '../game/progress.js'

const HOUR = 60 * 60 * 1000
const t0 = Date.UTC(2026, 11, 3, 12)

describe('laying', () => {
  it('starts counting the first time, then lays an egg every half hour', () => {
    let { adventure, pondus } = layEggs(newAdventure(), t0)
    expect(pondus).toBe(0)
    expect(adventure.ponte).toBe(t0)
    ;({ adventure, pondus } = layEggs(adventure, t0 + 1.6 * HOUR))
    expect(pondus).toBe(3)
    expect(adventure.oeufs).toBe(3)
    // The half-hour already under way is kept.
    expect(nextEggIn(adventure, t0 + 1.6 * HOUR)).toBe(0.4 * HOUR - 0)
  })

  it('stops at a full nest', () => {
    const { adventure, pondus } = layEggs({ ...newAdventure(), oeufs: 10, ponte: t0 }, t0 + 24 * HOUR)
    expect(pondus).toBe(2)
    expect(adventure.oeufs).toBe(LAYING.max)
    expect(nextEggIn(adventure, t0 + 24 * HOUR)).toBeNull()
    expect(layEggs(adventure, t0 + 48 * HOUR).pondus).toBe(0)
  })
})

describe('brooding and hatching', () => {
  it('needs an egg, one at a time, and room in the nest', () => {
    expect(startBrooding(newAdventure(), t0).ok).toBe(false)
    const { ok, adventure } = startBrooding({ ...newAdventure(), oeufs: 2 }, t0)
    expect(ok).toBe(true)
    expect(adventure).toMatchObject({ oeufs: 1, couvee: { fin: t0 + BROODING } })
    expect(startBrooding(adventure, t0).raison).toContain('déjà')
    const full = { ...newAdventure(), oeufs: 1, poussins: Array.from({ length: MAX_CHICKS }, (_, i) => ({ id: `c${i + 1}`, type: 'jaune', nom: 'Pioupiou' })) }
    expect(startBrooding(full, t0).ok).toBe(false)
  })

  it('hatches a chick once the time has come, who follows the hen if none does', () => {
    const { adventure: brooding } = startBrooding({ ...newAdventure(), oeufs: 1 }, t0)
    expect(hatch(brooding, t0 + BROODING - 1).poussin).toBeNull()
    const { adventure, poussin } = hatch(brooding, t0 + BROODING, () => 0.99)
    expect(poussin).toMatchObject({ id: 'c1', type: 'dore' })
    expect(adventure).toMatchObject({ couvee: null, compagnon: 'c1' })
    expect(adventure.poussins).toEqual([poussin])
  })

  it('gives each kind of chick its stated chance', () => {
    expect(CHICKS.reduce((sum, kind) => sum + kind.chance, 0)).toBe(100)
    expect(pickChick(0).id).toBe('jaune')
    expect(pickChick(0.2999).id).toBe('jaune')
    expect(pickChick(0.3).id).toBe('roux')
    expect(pickChick(0.979).id).toBe('bleu')
    expect(pickChick(0.98).id).toBe('dore')
  })

  it('survives the save, and garbage reads as an empty nest', () => {
    const { adventure } = hatch(startBrooding({ ...newAdventure(), oeufs: 3, ponte: t0 }, t0).adventure, t0 + BROODING, () => 0.1)
    expect(readAdventure(writeAdventure(adventure))).toMatchObject({ oeufs: 2, ponte: t0, poussins: adventure.poussins, compagnon: 'c1' })
    expect(readNest({ oeufs: 99, poussins: [{ id: 'x', type: 'licorne', nom: 'Bidule' }], compagnon: 'x' })).toEqual({
      oeufs: LAYING.max,
      ponte: null,
      couvee: null,
      poussins: [],
      compagnon: null,
    })
  })

  it('tells waits in minutes or hours', () => {
    expect(waitLabel(20 * 60 * 1000)).toBe('20 min')
    expect(waitLabel(65 * 60 * 1000)).toBe('1 h 05')
  })
})

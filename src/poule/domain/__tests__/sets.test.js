import { describe, expect, it as test } from 'vitest'
import { MAX_SETS } from '../../config/coop.js'
import { bestHens, deleteSet, freshCoop, saveSet, setWorn, upgradeCoop, validCoop, wearHens } from '../coop.js'

const NOW = Date.parse('2026-12-02T12:00:00Z')
const coopWith = (hens, equipped = []) => ({ ...freshCoop(NOW), hens, equipped })

describe('sets of hens', () => {
  test('save the perch, wear it back, edit and delete', () => {
    let coop = coopWith({ doree: 3, rousse: 1, fantome: 2 }, ['doree', 'rousse'])
    coop = saveSet(coop, { name: '  Nuit  ', icon: '🌙' })
    expect(coop.sets).toEqual([{ name: 'Nuit', icon: '🌙', hens: ['doree', 'rousse'] }])
    expect(validCoop(coop)).toBe(true)
    coop = wearHens(coop, ['fantome']).coop
    expect(setWorn(coop, coop.sets[0])).toBe(false)
    const back = wearHens(coop, coop.sets[0].hens)
    expect(back.missing).toEqual([])
    expect(setWorn(back.coop, coop.sets[0])).toBe(true)
    const over = saveSet(coop, { name: 'Jour', icon: '🏭', index: 0 })
    expect(over.sets[0]).toEqual({ name: 'Jour', icon: '🏭', hens: ['fantome'] })
    expect(deleteSet(over, 0).sets).toEqual([])
  })

  test('refuses empty names, unknown icons, an empty perch and too many sets', () => {
    const coop = coopWith({ doree: 1 }, ['doree'])
    expect(saveSet(coop, { name: '', icon: '🌙' })).toBe(null)
    expect(saveSet(coop, { name: 'A', icon: '💩' })).toBe(null)
    expect(saveSet(coopWith({ doree: 1 }), { name: 'A', icon: '🌙' })).toBe(null)
    let full = coop
    for (let i = 0; i < MAX_SETS; i++) full = saveSet(full, { name: `S${i}`, icon: '🌙' })
    expect(saveSet(full, { name: 'Trop', icon: '🌙' })).toBe(null)
  })

  test('a hen away on an expedition does not come, and the perch size holds', () => {
    const coop = { ...coopWith({ doree: 1, rousse: 1, fantome: 1, licorne: 1 }), expeditions: [{ hen: 'rousse', start: 0, end: 1, amount: 1, place: 'farm', trip: 'short', tickets: 0, fragments: 0 }] }
    const { coop: worn, missing } = wearHens(coop, ['doree', 'rousse', 'fantome', 'licorne'])
    expect(worn.equipped).toEqual(['doree', 'fantome', 'licorne'])
    expect(missing).toEqual(['rousse'])
  })

  test('suggestions pick the hens that fit, best first', () => {
    const coop = coopWith({ doree: 1, rousse: 1, fantome: 1, licorne: 1, phenix: 1 })
    const prod = bestHens(coop, 'prod')
    expect(prod.length).toBeGreaterThan(0)
    expect(prod.length <= 3).toBe(true)
    expect(bestHens(coop, 'nope')).toEqual([])
  })

  test('older saves get an empty list of sets', () => {
    const old = freshCoop(NOW)
    delete old.sets
    expect(upgradeCoop(old).sets).toEqual([])
  })
})

test('renaming a set keeps its hens', () => {
  let coop = saveSet(coopWith({ doree: 1, rousse: 1 }, ['doree']), { name: 'A', icon: '🌙' })
  coop = wearHens(coop, ['rousse']).coop
  const renamed = saveSet(coop, { name: 'B', icon: '✨', index: 0, keepHens: true })
  expect(renamed.sets[0]).toEqual({ name: 'B', icon: '✨', hens: ['doree'] })
})

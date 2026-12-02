import { describe, expect, it as test } from 'vitest'
import { DECOS, MAX_DECOS } from '../../config/farm.js'
import { freshCoop, upgradeCoop, validCoop } from '../coop.js'
import * as farm from '../farm.js'
import { publicFarm } from '../save.js'

const NOW = Date.parse('2026-12-02T12:00:00Z')
const coopWith = (extra = {}) => ({ ...freshCoop(NOW), eggs: 1e9, buildings: { nest: 10, straw: 3, perch: 2 }, ...extra })
const at = (coop, id) => farm.layoutOf(coop).items.find((it) => it.id === id)

describe('aménager la ferme', () => {
  test('buildings get default spots, off the henhouse and the paths', () => {
    const { items, paths } = farm.layoutOf(coopWith())
    expect(items.map((it) => it.id)).toEqual(['nest', 'straw', 'perch'])
    for (const it of items) {
      expect(farm.onHenhouse(it.x, it.y)).toBe(false)
      expect(paths.has(`${it.x},${it.y}`)).toBe(false)
    }
  })

  test('move a building to an empty tile, refuse the henhouse and taken tiles', () => {
    let coop = coopWith()
    const nest = at(coop, 'nest')
    coop = farm.moveItem(coop, nest, 8, 8)
    expect([at(coop, 'nest').x, at(coop, 'nest').y]).toEqual([8, 8])
    expect(validCoop(coop)).toBe(true)
    expect(farm.moveItem(coop, at(coop, 'nest'), 1, 1)).toBe(coop)
    const straw = at(coop, 'straw')
    expect(farm.moveItem(coop, at(coop, 'nest'), straw.x, straw.y)).toBe(coop)
    // Moving one keeps the others where they were.
    expect([at(coop, 'straw').x, at(coop, 'straw').y]).toEqual([straw.x, straw.y])
  })

  test('swap two items', () => {
    const coop = coopWith()
    const a = at(coop, 'nest')
    const b = at(coop, 'straw')
    const swapped = farm.swapItems(coop, a, b)
    expect([at(swapped, 'nest').x, at(swapped, 'nest').y]).toEqual([b.x, b.y])
    expect([at(swapped, 'straw').x, at(swapped, 'straw').y]).toEqual([a.x, a.y])
  })

  test('paths: draw and erase on empty tiles only', () => {
    let coop = coopWith()
    coop = farm.togglePath(coop, 9, 9)
    expect(farm.layoutOf(coop).paths.has('9,9')).toBe(true)
    coop = farm.togglePath(coop, 9, 9)
    expect(farm.layoutOf(coop).paths.has('9,9')).toBe(false)
    const nest = at(coop, 'nest')
    expect(farm.togglePath(coop, nest.x, nest.y)).toBe(coop)
  })

  test('decorations: bought with eggs, placed, stored, prices rise', () => {
    let coop = coopWith({ eggs: 10000 })
    const first = farm.decoCost(coop, 'flowers')
    coop = farm.buyDeco(coop, 'flowers', 9, 8)
    expect(coop.eggs).toBe(10000 - first)
    expect(farm.decoCost(coop, 'flowers')).toBeGreaterThan(first)
    expect(at(coop, 'flowers')).toMatchObject({ kind: 'deco', x: 9, y: 8 })
    expect(validCoop(coop)).toBe(true)
    coop = farm.storeDeco(coop, 0)
    expect(at(coop, 'flowers')).toBe(undefined)
    expect(farm.decosOwned(coop, 'flowers') - farm.decosPlaced(coop, 'flowers')).toBe(1)
    coop = farm.placeDeco(coop, 'flowers', 9, 7)
    expect(at(coop, 'flowers')).toMatchObject({ x: 9, y: 7 })
    expect(farm.placeDeco(coop, 'flowers', 9, 6)).toBe(null)
    expect(farm.buyDeco({ ...coop, eggs: 0 }, 'tree', 9, 6)).toBe(null)
    expect(farm.buyDeco(coop, 'statue', 9, 6)).toBe(null)
  })

  test('reset keeps the decorations in the shed', () => {
    let coop = farm.buyDeco(coopWith(), 'bush', 9, 9)
    coop = farm.resetFarm(coop)
    expect(coop.farm.deco).toEqual([])
    expect(coop.farm.decos).toEqual({ bush: 1 })
  })

  test('the save refuses broken farms', () => {
    const coop = coopWith()
    expect(validCoop({ ...coop, farm: { b: { nest: '1,1' }, deco: [], paths: null, decos: {} } })).toBe(false)
    expect(validCoop({ ...coop, farm: { b: {}, deco: [{ d: 'tree', at: '9,9' }], paths: null, decos: {} } })).toBe(false)
    expect(validCoop({ ...coop, farm: { b: {}, deco: [], paths: null, decos: { tree: MAX_DECOS + 1 } } })).toBe(false)
    const old = freshCoop(NOW)
    delete old.farm
    expect(upgradeCoop(old).farm).toBe(null)
    expect(DECOS.length).toBeGreaterThan(10)
  })

  test('visitors see the layout', () => {
    const coop = farm.buyDeco(coopWith(), 'tree', 9, 9)
    expect(publicFarm(coop).layout.deco).toEqual([{ d: 'tree', at: '9,9' }])
    expect(publicFarm(coopWith()).layout).toBe(undefined)
  })
})

import { describe, expect, it } from 'vitest'
import { STALE, alongRoute, createPresence, routeOf } from '../world/presence.js'
import { createTileMap } from '../world/tileMap.js'

/** A yard with a wall in the middle: going from left to right means going around. */
const yard = createTileMap({
  id: 'cour-de-test',
  rows: ['TTTTTTTTTT', 'T........T', 'T...TT...T', 'T...TT...T', 'T........T', 'TTTTTTTTTT'],
})

const present = (more) => ({ nom: 'Cocotte', couleur: 'rousse', niveau: 3, x: 1.5, y: 2.5, gx: 8.5, gy: 2.5, t: 1000, ...more })

describe('the other hens', () => {
  it('walk the same way around walls on every device', () => {
    const route = routeOf(yard, present())
    expect(route.at(-1)).toEqual({ x: 8.5, y: 2.5 })
    expect(route.some((p) => p.y < 2 || p.y > 4)).toBe(true) // around the wall, not through it
    expect(routeOf(yard, present())).toEqual(route)
    expect(routeOf(yard, present({ gx: 1.5, gy: 2.5 }))).toEqual([])
  })

  it('stand along their route as time goes by, then stop at the end', () => {
    const points = [{ x: 4, y: 0 }, { x: 4, y: 3 }]
    expect(alongRoute({ x: 0, y: 0 }, points, 2)).toEqual({ x: 2, y: 0, facing: 1, moving: true })
    expect(alongRoute({ x: 0, y: 0 }, points, 5)).toEqual({ x: 4, y: 1, facing: 1, moving: true })
    expect(alongRoute({ x: 0, y: 0 }, points, 99)).toEqual({ x: 4, y: 3, facing: 1, moving: false })
  })

  it('are heard, walked at a hen’s speed, and forgotten when they leave or go stale', () => {
    const presence = createPresence({ map: yard, speed: 2 })
    presence.hear(new Map([['bob', present({ x: 1.5, y: 1.5, gx: 7.5, gy: 1.5 })]]))
    const [bob] = presence.at(2000)
    expect(bob).toMatchObject({ uid: 'bob', nom: 'Cocotte', x: 3.5, y: 1.5, moving: true })
    expect(presence.at(10_000)[0]).toMatchObject({ x: 7.5, moving: false })
    expect(presence.count(2000)).toBe(1)
    expect(presence.at(1000 + STALE)).toEqual([])
    presence.hear(new Map())
    expect(presence.at(2000)).toEqual([])
  })
})

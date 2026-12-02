import { describe, expect, it } from 'vitest'
import { clearLine, findPath, routeTo, smoothPath } from '../world/path.js'
import { createTileMap } from '../world/tileMap.js'

/** A small map from text: '.' open, '#' wall. */
const grid = (...rows) => createTileMap({ rows })

const isConnected = (path) =>
  path.every((tile, i) => i === 0 || Math.max(Math.abs(tile.x - path[i - 1].x), Math.abs(tile.y - path[i - 1].y)) === 1)

describe('finding a path', () => {
  it('goes straight when nothing is in the way', () => {
    const map = grid('.....', '.....')
    expect(findPath(map, { x: 0, y: 0 }, { x: 4, y: 0 })).toEqual([0, 1, 2, 3, 4].map((x) => ({ x, y: 0 })))
  })

  it('goes around a wall, one tile at a time', () => {
    const map = grid('.....', '.###.', '.....')
    const path = findPath(map, { x: 0, y: 1 }, { x: 4, y: 1 })
    expect(isConnected(path)).toBe(true)
    expect(path.some(({ x, y }) => map.at(x, y) === '#')).toBe(false)
    expect(path.at(-1)).toEqual({ x: 4, y: 1 })
  })

  it('never cuts a corner', () => {
    // From (0,1) to (1,0): the diagonal would squeeze past the wall at (0,0).
    const map = grid('#.', '..')
    expect(findPath(map, { x: 0, y: 1 }, { x: 1, y: 0 })).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 0 },
    ])
  })

  it('says when there is no way', () => {
    const map = grid('..#..', '..#..')
    expect(findPath(map, { x: 0, y: 0 }, { x: 4, y: 0 })).toBeNull()
    expect(findPath(map, { x: 0, y: 0 }, { x: 2, y: 0 })).toBeNull()
  })

  it('gives the same path every time (other devices recompute it)', () => {
    const map = grid('........', '..##....', '..#..#..', '.....#..', '........')
    const first = JSON.stringify(findPath(map, { x: 0, y: 4 }, { x: 7, y: 0 }))
    for (let i = 0; i < 5; i++) expect(JSON.stringify(findPath(map, { x: 0, y: 4 }, { x: 7, y: 0 }))).toBe(first)
  })
})

describe('routing a tap', () => {
  it('walks to the nearest open tile when the tap lands on a wall', () => {
    const map = grid('.....', '..#..', '.....')
    const route = routeTo(map, { x: 0, y: 1 }, { x: 2, y: 1 })
    expect(route.goal).toEqual({ x: 1, y: 1 })
  })

  it('gives up when nothing open is close to the tap', () => {
    const map = grid('.#######', '.#######', '.#######')
    expect(routeTo(map, { x: 0, y: 0 }, { x: 7, y: 1 }, 2)).toBeNull()
  })
})

describe('smoothing a path', () => {
  it('cuts zigzags into straight lines when the way is clear', () => {
    const map = grid('......', '......', '......')
    const tiles = findPath(map, { x: 0, y: 0 }, { x: 5, y: 2 })
    expect(smoothPath(map, { x: 0.5, y: 0.5 }, tiles)).toEqual([{ x: 5.5, y: 2.5 }])
  })

  it('keeps every straight line clear of walls', () => {
    const map = grid('......', '.####.', '......')
    const from = { x: 0.5, y: 0.5 }
    const points = smoothPath(map, from, findPath(map, { x: 0, y: 0 }, { x: 5, y: 2 }))
    expect(points.at(-1)).toEqual({ x: 5.5, y: 2.5 })
    let at = from
    for (const point of points) {
      expect(clearLine(map, at, point)).toBe(true)
      at = point
    }
  })
})

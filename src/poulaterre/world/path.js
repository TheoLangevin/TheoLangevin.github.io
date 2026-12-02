/**
 * Finding a way across the map, on the tile grid: 8 directions, never cutting
 * a corner (a diagonal step needs both side tiles open). Everything here is
 * deterministic: the same map, start and goal give the same path on every
 * device, which step 3 relies on (other players' hens follow the path their
 * owner's device computed, from only the start and the goal).
 *
 * `grid` is { width, height, walkable(x, y) } (see tileMap.js).
 */

/** Neighbour steps, always in this order (ties resolve the same way everywhere). */
const STEPS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
]

const octile = (ax, ay, bx, by) => {
  const dx = Math.abs(ax - bx)
  const dy = Math.abs(ay - by)
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)
}

/** Whether a hen can step from (x, y) by (dx, dy) without cutting a corner. */
export function canStep(grid, x, y, dx, dy) {
  if (!grid.walkable(x + dx, y + dy)) return false
  if (dx !== 0 && dy !== 0) return grid.walkable(x + dx, y) && grid.walkable(x, y + dy)
  return true
}

/** A small binary heap of [priority, tie, id]; the lowest priority, then tie, then id comes out first. */
function createHeap() {
  const items = []
  const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])))
  return {
    get size() {
      return items.length
    },
    push(item) {
      items.push(item)
      let i = items.length - 1
      while (i > 0) {
        const parent = (i - 1) >> 1
        if (!less(items[i], items[parent])) break
        ;[items[i], items[parent]] = [items[parent], items[i]]
        i = parent
      }
    },
    pop() {
      const top = items[0]
      const last = items.pop()
      if (items.length) {
        items[0] = last
        let i = 0
        for (;;) {
          const l = i * 2 + 1
          const r = l + 1
          let m = i
          if (l < items.length && less(items[l], items[m])) m = l
          if (r < items.length && less(items[r], items[m])) m = r
          if (m === i) break
          ;[items[i], items[m]] = [items[m], items[i]]
          i = m
        }
      }
      return top
    },
  }
}

/**
 * The shortest list of tiles from `start` to `goal`, both included
 * ([{ x, y }, …]), or null when the goal cannot be reached.
 */
export function findPath(grid, start, goal) {
  if (!grid.walkable(start.x, start.y) || !grid.walkable(goal.x, goal.y)) return null
  const id = (x, y) => y * grid.width + x
  const startId = id(start.x, start.y)
  const goalId = id(goal.x, goal.y)
  const cost = new Map([[startId, 0]])
  const from = new Map()
  const done = new Set()
  const heap = createHeap()
  heap.push([octile(start.x, start.y, goal.x, goal.y), 0, startId])

  while (heap.size) {
    const [, , current] = heap.pop()
    if (current === goalId) break
    if (done.has(current)) continue
    done.add(current)
    const cx = current % grid.width
    const cy = (current - cx) / grid.width
    for (const [dx, dy, step] of STEPS) {
      if (!canStep(grid, cx, cy, dx, dy)) continue
      const next = id(cx + dx, cy + dy)
      const g = cost.get(current) + step
      if (g >= (cost.get(next) ?? Infinity)) continue
      cost.set(next, g)
      from.set(next, current)
      const h = octile(cx + dx, cy + dy, goal.x, goal.y)
      heap.push([g + h, h, next])
    }
  }

  if (!cost.has(goalId)) return null
  const tiles = []
  for (let at = goalId; at !== undefined; at = from.get(at)) {
    const x = at % grid.width
    tiles.push({ x, y: (at - x) / grid.width })
  }
  return tiles.reverse()
}

/**
 * Where to walk when the player taps `target`: the tile itself when it can be
 * reached, else the nearest reachable open tile within `radius` (ties go to
 * the side the hen comes from, then by row and column). Returns { goal, path } or null.
 */
export function routeTo(grid, start, target, radius = 3) {
  const candidates = []
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = target.x + dx
      const y = target.y + dy
      if (grid.walkable(x, y)) candidates.push({ x, y, d: Math.hypot(dx, dy), s: Math.hypot(x - start.x, y - start.y) })
    }
  }
  candidates.sort((a, b) => a.d - b.d || a.s - b.s || a.y - b.y || a.x - b.x)
  for (const { x, y } of candidates) {
    const path = findPath(grid, start, { x, y })
    if (path) return { goal: { x, y }, path }
  }
  return null
}

/** Whether a hen (a small box around the point) can go straight from a to b, in tile units. */
export function clearLine(grid, a, b, halfSize = 0.3) {
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const steps = Math.max(1, Math.ceil(length / 0.1))
  for (let i = 0; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps
    const y = a.y + ((b.y - a.y) * i) / steps
    for (const [ox, oy] of [
      [-halfSize, -halfSize],
      [halfSize, -halfSize],
      [-halfSize, halfSize],
      [halfSize, halfSize],
    ]) {
      if (!grid.walkable(Math.floor(x + ox), Math.floor(y + oy))) return false
    }
  }
  return true
}

/**
 * The tile path as points to walk to, from `from` (a position in tile units,
 * a tile's centre being x + 0.5), skipping the corners a straight line can
 * cut safely. The last point is always the goal's centre.
 */
export function smoothPath(grid, from, tiles) {
  const centre = ({ x, y }) => ({ x: x + 0.5, y: y + 0.5 })
  const points = []
  let current = from
  let i = 0
  while (i < tiles.length) {
    let j = tiles.length - 1
    while (j > i && !clearLine(grid, current, centre(tiles[j]))) j--
    current = centre(tiles[j])
    points.push(current)
    i = j + 1
  }
  return points
}

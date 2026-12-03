import { findPath, smoothPath } from './path.js'

/**
 * The other hens of the zone, as their players' devices sent them: where
 * each one stood (x, y), where she was walking to (gx, gy) and when (t, the
 * server's time). Every device finds the same way between the two (the path
 * finding is deterministic) and walks her along it at a hen's speed, so a
 * hen costs one message per route instead of a stream of positions. No DOM:
 * game.js feeds it what the backend hears and draws `at(now)`.
 */

/** Presences older than this (ms) are left out: a device that vanished without saying goodbye. */
export const STALE = 10 * 60 * 1000

const tileOf = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) })

/** The points a hen walks through from (x, y) to (gx, gy) on `map`: the same on every device. */
export function routeOf(map, present) {
  const from = { x: present.x, y: present.y }
  const goal = { x: present.gx, y: present.gy }
  if (Math.hypot(goal.x - from.x, goal.y - from.y) < 0.01) return []
  const tiles = findPath(map, tileOf(from), tileOf(goal))
  if (!tiles) return [goal]
  const points = smoothPath(map, from, tiles)
  const last = points.at(-1)
  if (!last || Math.hypot(last.x - goal.x, last.y - goal.y) > 0.01) points.push(goal)
  return points
}

/** Where a walker that left `from` along `points` stands after `distance` tiles: { x, y, facing, moving }. */
export function alongRoute(from, points, distance) {
  let here = { x: from.x, y: from.y }
  let left = Math.max(0, distance)
  let facing = 1
  for (const point of points) {
    const gap = Math.hypot(point.x - here.x, point.y - here.y)
    if (Math.abs(point.x - here.x) > 0.01) facing = point.x > here.x ? 1 : -1
    if (gap >= left) {
      const k = gap ? left / gap : 0
      return { x: here.x + (point.x - here.x) * k, y: here.y + (point.y - here.y) * k, facing, moving: true }
    }
    left -= gap
    here = { x: point.x, y: point.y }
  }
  return { ...here, facing, moving: false }
}

export function createPresence({ map, speed }) {
  /** uid → { present, route } */
  const others = new Map()

  return {
    /** The zone's presences as heard (uid → present), the player's own left out by the backend. */
    hear(presents) {
      for (const uid of [...others.keys()]) if (!presents.has(uid)) others.delete(uid)
      for (const [uid, present] of presents) {
        const known = others.get(uid)
        const same =
          known &&
          ['x', 'y', 'gx', 'gy', 't'].every((key) => known.present[key] === present[key])
        others.set(uid, { present, route: same ? known.route : routeOf(map, present) })
      }
    },

    /** How many other hens are here (fresh ones). */
    count: (now) => [...others.values()].filter(({ present }) => now - present.t < STALE).length,

    /** Every other hen at server time `now`: { uid, nom, couleur, niveau, titre, x, y, facing, moving }. */
    at(now) {
      const list = []
      for (const [uid, { present, route }] of others) {
        if (now - present.t >= STALE) continue
        const walked = (Math.max(0, now - present.t) / 1000) * speed
        const spot = alongRoute({ x: present.x, y: present.y }, route, walked)
        list.push({ uid, nom: present.nom, couleur: present.couleur, niveau: present.niveau, titre: present.titre ?? null, ...spot })
      }
      return list
    },
  }
}

/**
 * A hen walking along a list of points (tile units), at `speed` tiles per
 * second. Knows nothing about drawing or input, so it is tested on its own.
 */
export function createWalker({ x, y, speed = 3.5 }) {
  const state = { x, y, facing: 1, moving: false, distance: 0, goal: null } // goal: the end of the route being walked
  let points = []

  return {
    state,

    /** Replaces the route; the hen turns toward the first point right away. */
    walk(route) {
      points = route.slice()
      state.moving = points.length > 0
      state.goal = points.length ? { ...points.at(-1) } : null
      if (points.length) turnToward(points[0])
    },

    stop() {
      points = []
      state.moving = false
      state.goal = null
    },

    /** Puts the walker somewhere at once (a hen waking up at the henhouse, a fox back in its den). */
    place(x, y) {
      points = []
      state.x = x
      state.y = y
      state.moving = false
      state.goal = null
    },

    setSpeed(value) {
      speed = value
    },

    /** Looks toward a point without moving. */
    face(target) {
      turnToward(target)
    },

    /** Moves the hen by `dt` seconds of walking. */
    update(dt) {
      let budget = speed * dt
      while (budget > 0 && points.length) {
        const target = points[0]
        const dx = target.x - state.x
        const dy = target.y - state.y
        const gap = Math.hypot(dx, dy)
        turnToward(target)
        if (gap <= budget) {
          state.x = target.x
          state.y = target.y
          state.distance += gap
          budget -= gap
          points.shift()
        } else {
          state.x += (dx / gap) * budget
          state.y += (dy / gap) * budget
          state.distance += budget
          budget = 0
        }
      }
      state.moving = points.length > 0
    },

    /** Points still to walk to. */
    route: () => points.slice(),
  }

  function turnToward(target) {
    const dx = target.x - state.x
    if (Math.abs(dx) > 0.01) state.facing = dx > 0 ? 1 : -1
  }
}

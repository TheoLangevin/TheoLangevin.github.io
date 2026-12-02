/** Size of a tile, in sprite pixels. */
export const TILE = 16

/** What each map character is; `walk` says whether a hen can stand on it. */
export const LEGEND = Object.freeze({
  '.': { name: 'herbe', walk: true },
  ',': { name: 'fleurs', walk: true },
  ':': { name: 'chemin', walk: true },
  s: { name: 'herbe', walk: true },
  '#': { name: 'clôture', walk: false },
  T: { name: 'arbre', walk: false },
  '~': { name: 'mare', walk: false },
  o: { name: 'rocher', walk: false },
  h: { name: 'foin', walk: false },
  m: { name: 'mangeoire', walk: false },
  P: { name: 'poulailler', walk: false },
  // Grass under something that lives on the map (see world/sim.js).
  g: { name: 'tas de graines', walk: true },
  f: { name: 'terrier de renardeau', walk: true },
  G: { name: 'repaire de Goupil', walk: true },
  '*': { name: 'plume dorée', walk: true },
  V: { name: 'le Vieux Coq', walk: false },
})

/** Every tile holding `char`, as [{ x, y }], in reading order. */
export function tilesOf(zone, char) {
  const found = []
  zone.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === char) found.push({ x, y })
  })
  return found
}

/**
 * A zone's map, read from its rows (see basseCour.js). Coordinates are tile
 * columns (x) and rows (y); outside the map counts as a wall.
 */
export function createTileMap(zone) {
  const rows = zone.rows
  const width = rows[0].length
  const height = rows.length
  const at = (x, y) => (x >= 0 && y >= 0 && x < width && y < height ? rows[y][x] : 'T')
  const walkable = (x, y) => Boolean(LEGEND[at(x, y)]?.walk)

  let spawn = null
  let building = null
  rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      if (row[x] === 's' && !spawn) spawn = { x, y }
      if (row[x] === 'P') {
        building ??= { x0: x, y0: y, x1: x, y1: y }
        building.x0 = Math.min(building.x0, x)
        building.y0 = Math.min(building.y0, y)
        building.x1 = Math.max(building.x1, x)
        building.y1 = Math.max(building.y1, y)
      }
    }
  })

  return { zone, width, height, at, walkable, spawn, building }
}

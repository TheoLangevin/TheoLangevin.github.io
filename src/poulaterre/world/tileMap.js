/** Size of a tile, in sprite pixels. */
export const TILE = 16

/** What each map character is; `walk` says whether a hen can stand on it. */
export const LEGEND = Object.freeze({
  '.': { name: 'herbe', walk: true },
  ',': { name: 'fleurs', walk: true },
  ':': { name: 'chemin', walk: true },
  s: { name: 'point d’arrivée', walk: true },
  e: { name: 'point d’arrivée', walk: true },
  '#': { name: 'clôture', walk: false },
  T: { name: 'arbre', walk: false },
  '~': { name: 'mare', walk: false },
  o: { name: 'rocher', walk: false },
  h: { name: 'foin', walk: false },
  m: { name: 'mangeoire', walk: false },
  C: { name: 'maïs', walk: false },
  // Buildings, drawn as one picture over their tiles.
  P: { name: 'poulailler', walk: false },
  S: { name: 'silo', walk: false },
  // Ground under something that lives on the map (see world/sim.js).
  g: { name: 'tas de graines', walk: true },
  j: { name: 'tas de maïs', walk: true },
  f: { name: 'terrier de renardeau', walk: true },
  G: { name: 'repaire de Goupil', walk: true },
  r: { name: 'terrier de rat', walk: true },
  c: { name: 'perchoir de corbeau', walk: true },
  K: { name: 'nid de Corbak', walk: true },
  '*': { name: 'plume dorée', walk: true },
  p: { name: 'page du grimoire', walk: true },
  X: { name: 'cœur du labyrinthe', walk: true },
  // People stand in the way.
  V: { name: 'Archibald', walk: false },
  M: { name: 'Mémé Pintade', walk: false },
  E: { name: 'le Grand Épouvantail', walk: false },
  // Ways to other zones.
  '<': { name: 'sortie', walk: true },
  '>': { name: 'sortie', walk: true },
  // Chapter III: inside the Silo.
  W: { name: 'mur du Silo', walk: false },
  ';': { name: 'grain renversé', walk: true },
  B: { name: 'sacs de grain', walk: false },
  H: { name: 'tas de grain', walk: false },
  x: { name: 'caisse', walk: false },
  l: { name: 'lanterne', walk: false },
  O: { name: 'socle du Grain Sacré', walk: false },
  L: { name: 'levier', walk: false },
  '|': { name: 'grille', walk: true }, // shut while its floor's levers are not all pulled (see map.closed)
  D: { name: 'porte du Silo', walk: true },
  U: { name: 'échelle', walk: true },
  u: { name: 'échelle', walk: true },
  a: { name: 'point d’arrivée', walk: true },
  n: { name: 'note du Fermier', walk: true },
  y: { name: 'trou de souris', walk: true },
  w: { name: 'perchoir de chauve-souris', walk: true },
  J: { name: 'repaire de belette', walk: true },
  F: { name: 'repaire de Dame Fouine', walk: true },
  Z: { name: 'sommet du Silo', walk: true },
  Q: { name: 'Pépin', walk: false },
  N: { name: 'Gaston', walk: false },
  // Chapter IV: the Ferme Abandonnée.
  R: { name: 'grange', walk: false },
  Y: { name: 'tracteur', walk: false },
  v: { name: 'herbes hautes', walk: true },
  A: { name: 'Barnabé', walk: false },
  i: { name: 'page de l’Almanach', walk: true },
  z: { name: 'perchoir de buse', walk: true },
  k: { name: 'repaire de chat', walk: true },
  q: { name: 'perchoir de chouette', walk: true },
  I: { name: 'vieux chêne du Grand-Duc', walk: true },
  // Season 2: the Fermier's house and cellar.
  1: { name: 'maison du Fermier', walk: false },
  2: { name: 'table', walk: false },
  3: { name: 'panier', walk: true },
  4: { name: 'cuisinière', walk: false },
  5: { name: 'buffet', walk: false },
  6: { name: 'lit', walk: false },
  7: { name: 'fauteuil', walk: false },
  8: { name: 'bibliothèque', walk: false },
  9: { name: 'escalier de la cave', walk: true },
  0: { name: 'Mistigri', walk: false },
  b: { name: 'lettre du Fermier', walk: true },
  d: { name: 'point d’arrivée', walk: true },
})

/** Every tile holding `char`, as [{ x, y }], in reading order. */
export function tilesOf(zone, char) {
  const found = []
  zone.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === char) found.push({ x, y })
  })
  return found
}

/** The box { x0, y0, x1, y1 } around every tile holding `char`, or null. */
function boxOf(rows, char) {
  let box = null
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== char) continue
      box ??= { x0: x, y0: y, x1: x, y1: y }
      box.x0 = Math.min(box.x0, x)
      box.y0 = Math.min(box.y0, y)
      box.x1 = Math.max(box.x1, x)
      box.y1 = Math.max(box.y1, y)
    }
  })
  return box
}

/**
 * A zone's map, read from its rows (see basseCour.js). Coordinates are tile
 * columns (x) and rows (y); outside the map counts as a wall. `closed` holds
 * the tiles shut for now ("x,y": a grille down), which nobody walks through.
 */
export function createTileMap(zone) {
  const rows = zone.rows
  const width = rows[0].length
  const height = rows.length
  const at = (x, y) => (x >= 0 && y >= 0 && x < width && y < height ? rows[y][x] : 'T')
  const closed = new Set()
  const walkable = (x, y) => Boolean(LEGEND[at(x, y)]?.walk) && !closed.has(`${x},${y}`)
  const spawn = tilesOf(zone, 's')[0] ?? null
  const buildings = Object.fromEntries(
    ['P', 'S', 'R', 'Y', '1'].map((char) => [char, boxOf(rows, char)]).filter(([, box]) => box),
  )
  return { zone, width, height, at, walkable, closed, spawn, buildings, building: buildings.P ?? null }
}

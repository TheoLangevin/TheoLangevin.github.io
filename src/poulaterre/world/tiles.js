import { TILE, tilesOf } from './tileMap.js'

/**
 * The zone's ground and scenery, painted once into a canvas the size of the
 * map (one canvas pixel per sprite pixel). Two versions differ only by the
 * glints on the pond; the game shows them in turn.
 */

const C = {
  grass: '#6aab55',
  grassDark: '#57944a',
  grassLight: '#86c46c',
  dirt: '#c9a26b',
  dirtDark: '#a8834f',
  dirtLight: '#dcbb86',
  water: '#4aa3df',
  waterDark: '#2f7fb8',
  waterLight: '#b4e4fb',
  shore: '#3f7a3a',
  wood: '#9a6334',
  woodDark: '#5e3b1b',
  woodLight: '#c08a52',
  grain: '#f2d27a',
  roof: '#c0392b',
  roofDark: '#8e2a20',
  roofLight: '#e0604f',
  wall: '#c27a46',
  wallDark: '#8a4a28',
  door: '#4a2c16',
  window: '#f4e3a1',
  cornDark: '#3f6b2a',
  cornStalk: '#6fa83f',
  cornLight: '#9ccc5c',
  cornLeaf: '#5a9334',
  cob: '#f2cf4a',
  tassel: '#e8c25a',
  cornShadow: '#2f5220',
  metal: '#9aa3ad',
  metalDark: '#5d656e',
  metalLight: '#c7cdd3',
  rust: '#a5592e',
  lock: '#f4c430',
  // Inside the Silo.
  plank: '#8f5e34',
  plankDark: '#6b4325',
  plankLight: '#ab7745',
  plankSeam: '#4e2f19',
  wallTop: '#221c28',
  wallFace: '#59606b',
  wallFaceDark: '#3e444d',
  wallFaceLight: '#7d8690',
  burlap: '#c9a66b',
  burlapDark: '#9c7a45',
  burlapLight: '#e0c28a',
  twine: '#6b4a2a',
  mound: '#e2b84a',
  moundDark: '#b98a26',
  moundLight: '#f6dc7a',
  crate: '#a8743f',
  crateDark: '#6e4626',
  crateLight: '#c99258',
  flame: '#ffd34a',
  flameHot: '#fff3b0',
  glass: '#f6e7a8',
  stone: '#9a948c',
  stoneDark: '#6a645e',
  stoneLight: '#c2bcb2',
  daylight: '#bfe39a',
  moon: '#a9b8d8',
  // The Ferme Abandonnée.
  barn: '#8e3f2e',
  barnDark: '#5e2618',
  barnLight: '#a85a42',
  barnRoof: '#4e4440',
  barnRoofDark: '#36302d',
  barnRoofLight: '#6a605a',
  gap: '#1a1210',
  tractor: '#b0402a',
  tractorDark: '#6e2618',
  tractorLight: '#d06a4a',
  tyre: '#1e1c1c',
  tyreLight: '#3e3a3a',
  weed: '#3f7a3a',
  weedLight: '#7ab45a',
}

/** Sprites for single-tile scenery: o outline, L light, l mid, D dark, T trunk; other keys per sprite. */
const TREE = {
  palette: { o: '#183d1b', L: '#5cb35a', l: '#3f9a3f', D: '#2a6e2d', T: '#6b4423', t: '#4a2e17' },
  rows: [
    '.....oooooo.....',
    '...ooLLLLLLoo...',
    '..oLLLLlllLLLo..',
    '.oLLlllllllLLlo.',
    '.oLlllllllllllo.',
    'oLlllllllllllllo',
    'olllllllllllllDo',
    'olllllllllllllDo',
    'olllllllllllDDDo',
    '.olllllllllDDDo.',
    '.oDllllllDDDDDo.',
    '..oDDDDDDDDDDo..',
    '...ooooTToooo...',
    '......tTTt......',
    '......tTTt......',
    '.....ttTTtt.....',
  ],
}

const ROCK = {
  palette: { o: '#4f4f4f', L: '#d4d4d4', l: '#a3a3a3', D: '#7a7a7a' },
  rows: [
    '................',
    '................',
    '................',
    '................',
    '.......oooo.....',
    '.....ooLLLloo...',
    '....oLLLlllllo..',
    '...oLLllllllDo..',
    '..oLlllllllDDo..',
    '..olllllllDDDo..',
    '..olllllllDDDo..',
    '...oDllllDDDo...',
    '....ooDDDDoo....',
    '......oooo......',
    '................',
    '................',
  ],
}

const HAY = {
  palette: { o: '#7a5520', L: '#f7df92', l: '#e8c15a', D: '#c79a2e', s: '#8b5a2b' },
  rows: [
    '................',
    '................',
    '..oooooooooooo..',
    '.oLLLLLLLLLLLLo.',
    '.oLlLlLlLlLlLlo.',
    '.ollllllllllllo.',
    '.osssssssssssso.',
    '.olDlDlDlDlDlDo.',
    '.ollllllllllllo.',
    '.olDlDlDlDlDlDo.',
    '.osssssssssssso.',
    '.oDlDlDlDlDlDDo.',
    '.oDDDDDDDDDDDDo.',
    '..oooooooooooo..',
    '................',
    '................',
  ],
}

/** Tiles drawn as dirt path. */
const PATHS = ':se<>'

/** A tiny deterministic random generator per tile, so the map looks the same everywhere. */
function tileRandom(x, y, salt = 0) {
  let seed = (x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
}

function sprite(ctx, { palette, rows }, px, py) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = palette[row[i]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(px + i, py + j, 1, 1)
    }
  })
}

function dot(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function grass(ctx, px, py, x, y) {
  dot(ctx, C.grass, px, py, TILE, TILE)
  const rand = tileRandom(x, y)
  for (let k = 0; k < 4; k++) {
    const tx = px + 1 + Math.floor(rand() * 13)
    const ty = py + 2 + Math.floor(rand() * 12)
    dot(ctx, C.grassDark, tx, ty)
    dot(ctx, C.grassLight, tx + 1, ty - 1)
  }
}

function flowers(ctx, px, py, x, y) {
  grass(ctx, px, py, x, y)
  const rand = tileRandom(x, y, 1)
  const petals = ['#f6f1e7', '#f4c430', '#e86a8e', '#b48ce0'][Math.floor(rand() * 4)]
  for (let k = 0; k < 3; k++) {
    const fx = px + 2 + Math.floor(rand() * 11)
    const fy = py + 2 + Math.floor(rand() * 11)
    dot(ctx, petals, fx - 1, fy)
    dot(ctx, petals, fx + 1, fy)
    dot(ctx, petals, fx, fy - 1)
    dot(ctx, petals, fx, fy + 1)
    dot(ctx, '#f4b428', fx, fy)
  }
}

function dirt(ctx, px, py, x, y, map) {
  dot(ctx, C.dirt, px, py, TILE, TILE)
  const open = (dx, dy) => PATHS.includes(map.at(x + dx, y + dy))
  // Grass nibbles at the edges, where the path meets grass.
  const rand = tileRandom(x, y, 2)
  const edge = (side) => {
    for (let k = 0; k < TILE; k++) {
      if (rand() < 0.45) continue
      if (side === 'top') dot(ctx, C.grass, px + k, py)
      if (side === 'bottom') dot(ctx, C.grass, px + k, py + TILE - 1)
      if (side === 'left') dot(ctx, C.grass, px, py + k)
      if (side === 'right') dot(ctx, C.grass, px + TILE - 1, py + k)
    }
  }
  if (!open(0, -1)) edge('top')
  if (!open(0, 1)) edge('bottom')
  if (!open(-1, 0)) edge('left')
  if (!open(1, 0)) edge('right')
  for (let k = 0; k < 4; k++) {
    dot(ctx, rand() < 0.5 ? C.dirtDark : C.dirtLight, px + 2 + Math.floor(rand() * 12), py + 2 + Math.floor(rand() * 12))
  }
}

function water(ctx, px, py, x, y, map, frame) {
  dot(ctx, C.water, px, py, TILE, TILE)
  const wet = (dx, dy) => map.at(x + dx, y + dy) === '~'
  // Bank: a dark line of grass, then deep water, on every side facing land.
  if (!wet(0, -1)) dot(ctx, C.shore, px, py, TILE, 2), dot(ctx, C.waterDark, px, py + 2, TILE, 1)
  if (!wet(0, 1)) dot(ctx, C.waterDark, px, py + TILE - 2, TILE, 1), dot(ctx, C.shore, px, py + TILE - 1, TILE, 1)
  if (!wet(-1, 0)) dot(ctx, C.shore, px, py, 1, TILE), dot(ctx, C.waterDark, px + 1, py, 1, TILE)
  if (!wet(1, 0)) dot(ctx, C.waterDark, px + TILE - 2, py, 1, TILE), dot(ctx, C.shore, px + TILE - 1, py, 1, TILE)
  // Round the outer corners: a land corner gets a little curve of bank.
  const corner = (landX, landY, cx0, cy0, sx, sy) => {
    if (wet(landX, 0) || wet(0, landY)) return
    for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [0, 2], [0, 3]]) {
      dot(ctx, C.grass, cx0 + sx * i, cy0 + sy * j)
    }
    for (const [i, j] of [[4, 0], [2, 1], [3, 1], [1, 2], [1, 3], [0, 4]]) dot(ctx, C.shore, cx0 + sx * i, cy0 + sy * j)
  }
  corner(-1, -1, px, py, 1, 1)
  corner(1, -1, px + TILE - 1, py, -1, 1)
  corner(-1, 1, px, py + TILE - 1, 1, -1)
  corner(1, 1, px + TILE - 1, py + TILE - 1, -1, -1)
  const rand = tileRandom(x, y, 3 + frame)
  for (let k = 0; k < 2; k++) {
    dot(ctx, C.waterLight, px + 3 + Math.floor(rand() * 8), py + 4 + Math.floor(rand() * 8), 3, 1)
  }
}

function fence(ctx, px, py, x, y, map) {
  grass(ctx, px, py, x, y)
  const post = (dx, dy) => map.at(x + dx, y + dy) === '#'
  // Rails toward fence neighbours, then the post on top.
  if (post(-1, 0)) dot(ctx, C.woodDark, px, py + 5, 8, 2), dot(ctx, C.woodLight, px, py + 5, 8, 1), dot(ctx, C.woodDark, px, py + 10, 8, 2)
  if (post(1, 0)) dot(ctx, C.woodDark, px + 8, py + 5, 8, 2), dot(ctx, C.woodLight, px + 8, py + 5, 8, 1), dot(ctx, C.woodDark, px + 8, py + 10, 8, 2)
  if (post(0, -1)) dot(ctx, C.woodDark, px + 6, py, 4, 8), dot(ctx, C.wood, px + 7, py, 2, 8)
  if (post(0, 1)) dot(ctx, C.woodDark, px + 6, py + 8, 4, 8), dot(ctx, C.wood, px + 7, py + 8, 2, 8)
  dot(ctx, C.woodDark, px + 5, py + 2, 6, 12)
  dot(ctx, C.wood, px + 6, py + 3, 4, 10)
  dot(ctx, C.woodLight, px + 6, py + 3, 4, 1)
}

function feeder(ctx, px, py, x, y, map) {
  grass(ctx, px, py, x, y)
  const left = map.at(x - 1, y) !== 'm'
  const right = map.at(x + 1, y) !== 'm'
  const x0 = px + (left ? 2 : 0)
  const x1 = px + (right ? 14 : 16)
  dot(ctx, C.woodDark, x0, py + 5, x1 - x0, 8)
  dot(ctx, C.wood, x0 + (left ? 1 : 0), py + 6, x1 - x0 - (left ? 1 : 0) - (right ? 1 : 0), 6)
  dot(ctx, C.grain, x0 + (left ? 1 : 0), py + 6, x1 - x0 - (left ? 1 : 0) - (right ? 1 : 0), 2)
  dot(ctx, C.woodLight, x0 + (left ? 1 : 0), py + 9, x1 - x0 - (left ? 1 : 0) - (right ? 1 : 0), 1)
  if (left) dot(ctx, C.woodDark, x0 + 1, py + 13, 2, 2)
  if (right) dot(ctx, C.woodDark, x1 - 3, py + 13, 2, 2)
}

/** The henhouse, drawn over its tiles: red roof, plank walls, a door at the bottom. */
function henhouse(ctx, { x0, y0, x1, y1 }, spawn) {
  const px = x0 * TILE
  const py = y0 * TILE
  const w = (x1 - x0 + 1) * TILE
  const h = (y1 - y0 + 1) * TILE
  const roofH = Math.round(h * 0.42)
  // Walls.
  dot(ctx, C.wallDark, px + 3, py + roofH - 2, w - 6, h - roofH + 2)
  dot(ctx, C.wall, px + 4, py + roofH - 1, w - 8, h - roofH)
  for (let k = px + 9; k < px + w - 6; k += 6) dot(ctx, C.wallDark, k, py + roofH, 1, h - roofH - 1)
  // Roof: a trapezoid of shingles.
  for (let j = 0; j < roofH; j++) {
    const inset = Math.round(((roofH - j) * w) / (roofH * 3.2))
    dot(ctx, C.roofDark, px + inset, py + j, w - inset * 2, 1)
    dot(ctx, j % 4 === 3 ? C.roofDark : C.roof, px + inset + 1, py + j, w - inset * 2 - 2, 1)
  }
  dot(ctx, C.roofLight, px + Math.round(w / 3.2) + 1, py + 1, w - Math.round(w / 3.2) * 2 - 2, 1)
  dot(ctx, C.roofDark, px, py + roofH - 1, w, 2)
  // Round window under the ridge.
  const cx = px + w / 2
  dot(ctx, C.wallDark, cx - 3, py + 4, 6, 6)
  dot(ctx, C.window, cx - 2, py + 5, 4, 4)
  // Door with a ramp, above the spawn tile when it is right under the building.
  const under = spawn && spawn.y === y1 + 1 && spawn.x >= x0 && spawn.x <= x1
  const dx = under ? (spawn.x + 0.5) * TILE : cx
  dot(ctx, C.wallDark, dx - 7, py + h - 16, 14, 16)
  dot(ctx, C.door, dx - 6, py + h - 15, 12, 15)
  dot(ctx, C.woodLight, dx - 6, py + h - 3, 12, 1)
  dot(ctx, C.woodLight, dx - 6, py + h - 8, 12, 1)
}

/**
 * Corn: a dense block of stalks, cobs and tassels. Where the field meets open
 * ground above, tassels stick out; below, a strip of shadow.
 */
function corn(ctx, px, py, x, y, map) {
  const field = (dx, dy) => map.at(x + dx, y + dy) === 'C'
  dot(ctx, C.cornDark, px, py, TILE, TILE)
  const rand = tileRandom(x, y, 7)
  for (let k = 0; k < 4; k++) {
    const sx = px + 1 + k * 4 + Math.floor(rand() * 2)
    dot(ctx, C.cornStalk, sx, py, 2, TILE)
    dot(ctx, C.cornLight, sx, py, 1, TILE)
    // Leaves, alternating sides.
    for (let j = 2; j < TILE - 2; j += 4) {
      const side = (j / 4 + k) % 2 ? 1 : -1
      dot(ctx, C.cornLeaf, sx + (side > 0 ? 2 : -2), py + j + Math.floor(rand() * 2), 2, 1)
    }
    // A cob, now and then.
    if (rand() < 0.6) {
      const cy = py + 4 + Math.floor(rand() * 7)
      dot(ctx, C.cob, sx + (k % 2 ? 2 : -1), cy, 1, 3)
    }
  }
  if (!field(0, -1)) {
    for (let k = 0; k < 4; k++) {
      const sx = px + 1 + k * 4
      dot(ctx, C.tassel, sx, py, 2, 1)
      dot(ctx, C.tassel, sx + 1, py + 1, 1, 1)
    }
  }
  if (!field(0, 1)) dot(ctx, C.cornShadow, px, py + TILE - 2, TILE, 2)
}

/** The Silo: a tall grey drum, a dome, rivets, rust, and a padlocked door at the bottom (over its door tile, if any). */
function silo(ctx, { x0, y0, x1, y1 }, door) {
  const px = x0 * TILE
  const py = y0 * TILE
  const w = (x1 - x0 + 1) * TILE
  const h = (y1 - y0 + 1) * TILE
  const domeH = 14
  // Drum.
  dot(ctx, C.metalDark, px + 3, py + domeH - 2, w - 6, h - domeH + 2)
  dot(ctx, C.metal, px + 4, py + domeH - 1, w - 8, h - domeH)
  dot(ctx, C.metalLight, px + 8, py + domeH, 3, h - domeH - 1)
  for (let j = py + domeH + 6; j < py + h - 4; j += 10) dot(ctx, C.metalDark, px + 4, j, w - 8, 1)
  const rand = tileRandom(x0, y0, 9)
  for (let k = 0; k < 6; k++) dot(ctx, C.rust, px + 6 + Math.floor(rand() * (w - 14)), py + domeH + 4 + Math.floor(rand() * (h - domeH - 12)), 2, 2)
  // Dome, in steps.
  for (let j = 0; j < domeH; j++) {
    const inset = Math.round(((domeH - j) * (domeH - j)) / (domeH * 0.9)) + 2
    dot(ctx, C.metalDark, px + inset, py + j, w - inset * 2, 1)
    dot(ctx, C.roof, px + inset + 1, py + j, w - inset * 2 - 2, 1)
  }
  dot(ctx, C.roofLight, px + w / 2 - 3, py + 2, 6, 1)
  // Door, with a gold padlock.
  const cx = door ? (door.x + 0.5) * TILE : px + w / 2
  dot(ctx, C.metalDark, cx - 8, py + h - 18, 16, 18)
  dot(ctx, C.door, cx - 7, py + h - 17, 14, 17)
  dot(ctx, C.metalDark, cx - 7, py + h - 9, 14, 1)
  dot(ctx, C.lock, cx - 2, py + h - 11, 4, 4)
  dot(ctx, C.door, cx - 1, py + h - 10, 2, 1)
}

// ---- Inside the Silo ------------------------------------------------------------

/** The floor under everything inside: set per zone by paintInside (boards, or flagstones in a cellar). */
let insideFloor = null
function planks(ctx, px, py, x, y) {
  ;(insideFloor ?? woodPlanks)(ctx, px, py, x, y)
}

/** Floorboards running across, their joints staggered row by row. */
function woodPlanks(ctx, px, py, x, y, colors = C) {
  dot(ctx, colors.plank, px, py, TILE, TILE)
  const rand = tileRandom(x, y, 11)
  for (let j = 0; j < TILE; j += 4) {
    dot(ctx, colors.plankSeam, px, py + j, TILE, 1)
    dot(ctx, colors.plankLight, px, py + j + 1, TILE, 1)
    const joint = px + ((x * 5 + (j / 4) * 7 + y * 3) % TILE)
    dot(ctx, colors.plankSeam, joint, py + j, 1, 4)
    if (rand() < 0.35) dot(ctx, colors.plankDark, px + 2 + Math.floor(rand() * 11), py + j + 2, 2, 1)
  }
}

// ---- The Fermier's house and cellar -------------------------------------------------

const HOUSE = {
  plank: '#a87448',
  plankDark: '#8a5a32',
  plankLight: '#c08a58',
  plankSeam: '#6a4024',
  paper: '#e2d3a8',
  paperStripe: '#c8b682',
  wainscot: '#7a4e2c',
  trim: '#a87448',
  stone: '#6e6660',
  stoneDark: '#4a4440',
  stoneLight: '#8a827a',
  flag: '#5e5852',
  flagDark: '#3e3a36',
  flagLight: '#77706a',
}

const housePlanks = (ctx, px, py, x, y) => woodPlanks(ctx, px, py, x, y, HOUSE)

/** Cellar flagstones: big grey stones, dark mortar between them. */
function flagstones(ctx, px, py, x, y) {
  dot(ctx, HOUSE.flagDark, px, py, TILE, TILE)
  const rand = tileRandom(x, y, 31)
  for (const [sx, sy, w, h] of [
    [0, 0, 9, 7],
    [10, 0, 6, 7],
    [0, 8, 5, 8],
    [6, 8, 10, 8],
  ]) {
    dot(ctx, HOUSE.flag, px + sx, py + sy, w - 1, h - 1)
    dot(ctx, HOUSE.flagLight, px + sx, py + sy, w - 1, 1)
    if (rand() < 0.4) dot(ctx, HOUSE.flagDark, px + sx + 2, py + sy + 3, 2, 1)
  }
}

/** A wall of the house: flowered wallpaper over a wooden wainscot, where it faces the room. */
function wallpaper(ctx, px, py, x, y, map) {
  const solid = (dx, dy) => 'WT'.includes(map.at(x + dx, y + dy))
  dot(ctx, '#2a2024', px, py, TILE, TILE)
  if (!solid(0, 1)) {
    dot(ctx, HOUSE.paper, px, py + 2, TILE, TILE - 2)
    for (let k = 1; k < TILE; k += 4) dot(ctx, HOUSE.paperStripe, px + k, py + 2, 1, TILE - 8)
    const rand = tileRandom(x, y, 32)
    if (rand() < 0.5) dot(ctx, '#c07a6a', px + 5 + Math.floor(rand() * 6), py + 4 + Math.floor(rand() * 4), 2, 2)
    dot(ctx, HOUSE.trim, px, py + TILE - 6, TILE, 1)
    dot(ctx, HOUSE.wainscot, px, py + TILE - 5, TILE, 5)
    for (let k = 3; k < TILE; k += 5) dot(ctx, '#5e3a20', px + k, py + TILE - 5, 1, 5)
  }
  if (!solid(-1, 0)) dot(ctx, '#4a3a30', px, py, 1, TILE)
  if (!solid(1, 0)) dot(ctx, '#4a3a30', px + TILE - 1, py, 1, TILE)
}

/** A wall of the cellar: rough stones in staggered rows. */
function stoneWall(ctx, px, py, x, y, map) {
  const solid = (dx, dy) => 'WT'.includes(map.at(x + dx, y + dy))
  dot(ctx, '#1c1816', px, py, TILE, TILE)
  if (!solid(0, 1)) {
    dot(ctx, HOUSE.stoneDark, px, py + 3, TILE, TILE - 3)
    for (let j = 0; j < 3; j++) {
      const offset = j % 2 ? 4 : 0
      for (let k = -offset; k < TILE; k += 8) {
        const sx = Math.max(0, k)
        dot(ctx, HOUSE.stone, px + sx, py + 4 + j * 4, Math.min(7, TILE - sx, k + 7 - sx), 3)
        dot(ctx, HOUSE.stoneLight, px + sx, py + 4 + j * 4, Math.min(7, TILE - sx, k + 7 - sx), 1)
      }
    }
  }
  if (!solid(-1, 0)) dot(ctx, '#2c2622', px, py, 1, TILE)
  if (!solid(1, 0)) dot(ctx, '#2c2622', px + TILE - 1, py, 1, TILE)
}

/** A wooden table; its top runs on over neighbouring table tiles, legs at its corners. */
function table(ctx, px, py, x, y, map) {
  planks(ctx, px, py, x, y)
  const same = (dx, dy) => map.at(x + dx, y + dy) === map.at(x, y)
  const l = same(-1, 0) ? 0 : 1
  const r = same(1, 0) ? 0 : 1
  const t = same(0, -1) ? 0 : 2
  const b = same(0, 1) ? 0 : 3
  dot(ctx, '#5e3a20', px + l, py + t, TILE - l - r, TILE - t - b)
  dot(ctx, '#a8743f', px + l + (l ? 1 : 0), py + t + (t ? 1 : 0), TILE - l - r - (l ? 1 : 0) - (r ? 1 : 0), TILE - t - b - (t ? 1 : 0) - (b ? 2 : 0))
  if (!same(0, -1)) dot(ctx, '#c99258', px + l + 1, py + t + 1, TILE - l - r - 2, 1)
  if (!same(0, 1) && !same(-1, 0)) dot(ctx, '#5e3a20', px + 2, py + TILE - 3, 2, 3)
  if (!same(0, 1) && !same(1, 0)) dot(ctx, '#5e3a20', px + TILE - 4, py + TILE - 3, 2, 3)
}

/** A wicker basket with a cloth in it: a hen inside cannot be seen. */
function basket(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#7a5a2a', px + 1, py + 6, 14, 9)
  for (let j = 0; j < 8; j += 2) {
    for (let k = 0; k < 13; k += 3) dot(ctx, j % 4 ? '#c8a060' : '#a8803e', px + 2 + k + (j % 4 ? 1 : 0), py + 7 + j, 2, 1)
  }
  dot(ctx, '#e8dcc0', px + 3, py + 4, 10, 3)
  dot(ctx, '#c0392b', px + 5, py + 4, 2, 3)
  dot(ctx, '#7a5a2a', px + 2, py + 3, 12, 1)
}

/** The cast-iron stove, warm. */
function stove(ctx, px, py, x, y, map, frame) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#1e1e24', px + 1, py + 1, 14, 15)
  dot(ctx, '#3a3a44', px + 2, py + 2, 12, 5)
  dot(ctx, '#55555e', px + 4, py + 3, 3, 3)
  dot(ctx, '#55555e', px + 9, py + 3, 3, 3)
  dot(ctx, '#2a2a30', px + 3, py + 9, 10, 5)
  dot(ctx, frame ? '#f08a24' : '#d05a1a', px + 5, py + 11, 6, 2)
}

/** A tall cupboard with plates on show. */
function cupboard(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#4e2e16', px + 1, py, 14, 16)
  dot(ctx, '#8a5a32', px + 2, py + 1, 12, 14)
  dot(ctx, '#f4ecd8', px + 3, py + 2, 3, 3)
  dot(ctx, '#f4ecd8', px + 7, py + 2, 3, 3)
  dot(ctx, '#6a8ac0', px + 11, py + 2, 2, 3)
  dot(ctx, '#4e2e16', px + 2, py + 6, 12, 1)
  dot(ctx, '#4e2e16', px + 7, py + 7, 1, 8)
  dot(ctx, '#e0b04a', px + 6, py + 10, 1, 2)
  dot(ctx, '#e0b04a', px + 9, py + 10, 1, 2)
}

/** The Fermier's bed: a red-and-white quilt, a fat pillow. */
function bed(ctx, px, py, x, y, map) {
  planks(ctx, px, py, x, y)
  const same = (dx, dy) => map.at(x + dx, y + dy) === '6'
  dot(ctx, '#5e3a20', px, py, TILE, TILE)
  if (!same(0, -1)) {
    dot(ctx, '#f4ecd8', px + 1, py + 2, TILE - 2, 5)
    dot(ctx, '#d8ccb0', px + 1, py + 6, TILE - 2, 1)
  }
  const top = same(0, -1) ? 0 : 7
  for (let j = top; j < TILE - 1; j += 3) {
    for (let k = (j / 3) % 2 ? 0 : 3; k < TILE; k += 6) dot(ctx, '#c0392b', px + k, py + j, 3, 3)
  }
}

/** A green armchair. */
function armchair(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#1f3a24', px + 1, py + 2, 14, 13)
  dot(ctx, '#3f7a4a', px + 2, py + 3, 12, 6)
  dot(ctx, '#56985e', px + 3, py + 9, 10, 4)
  dot(ctx, '#3f7a4a', px + 1, py + 7, 2, 7)
  dot(ctx, '#3f7a4a', px + 13, py + 7, 2, 7)
  dot(ctx, '#2a1a10', px + 2, py + 14, 2, 2)
  dot(ctx, '#2a1a10', px + 12, py + 14, 2, 2)
}

/** A bookshelf full of almanacs. */
function bookshelf(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#4e2e16', px + 1, py, 14, 16)
  const colors = ['#c0392b', '#3f7a4a', '#2f5f8a', '#e0b04a', '#8e5cb8', '#a8743f']
  const rand = tileRandom(x, y, 33)
  for (const shelf of [1, 8]) {
    let k = 2
    while (k < 13) {
      const w = 1 + Math.floor(rand() * 2)
      dot(ctx, colors[Math.floor(rand() * colors.length)], px + k, py + shelf + Math.floor(rand() * 2), w, 6)
      k += w + 1
    }
    dot(ctx, '#8a5a32', px + 2, py + shelf + 6, 12, 1)
  }
}

/** The stairs down to the cellar: steps into the dark. */
function cellarStairs(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#0c0a0e', px + 1, py + 1, 14, 14)
  for (let j = 0; j < 4; j++) dot(ctx, ['#7a5030', '#5e3a20', '#42281a', '#2a1a10'][j], px + 2, py + 2 + j * 3, 12, 2)
}

/** The Fermier's house, from outside: stone walls, a red tiled roof, two lit windows, the door over its tile. */
function farmhouse(ctx, { x0, y0, x1, y1 }, door) {
  const px = x0 * TILE
  const py = y0 * TILE
  const w = (x1 - x0 + 1) * TILE
  const h = (y1 - y0 + 1) * TILE
  const roofH = Math.round(h * 0.46)
  dot(ctx, '#6e6458', px + 3, py + roofH - 2, w - 6, h - roofH + 2)
  dot(ctx, '#c8b898', px + 4, py + roofH - 1, w - 8, h - roofH)
  const rand = tileRandom(x0, y0, 34)
  for (let k = 0; k < 14; k++) dot(ctx, '#a89878', px + 6 + Math.floor(rand() * (w - 14)), py + roofH + 2 + Math.floor(rand() * (h - roofH - 6)), 3, 2)
  for (let j = 0; j < roofH; j++) {
    const inset = Math.round(((roofH - j) * w) / (roofH * 3.6))
    dot(ctx, '#7a2a1e', px + inset, py + j, w - inset * 2, 1)
    dot(ctx, j % 3 === 2 ? '#7a2a1e' : '#a8402e', px + inset + 1, py + j, w - inset * 2 - 2, 1)
  }
  dot(ctx, '#7a2a1e', px, py + roofH - 1, w, 2)
  // Chimney.
  dot(ctx, '#6e6458', px + w - 26, py + 2, 6, 10)
  // Two windows, lit.
  for (const wx of [px + 14, px + w - 26]) {
    dot(ctx, '#4e3a28', wx - 1, py + roofH + 5, 12, 11)
    dot(ctx, '#ffd34a', wx, py + roofH + 6, 10, 9)
    dot(ctx, '#4e3a28', wx + 4, py + roofH + 6, 1, 9)
    dot(ctx, '#4e3a28', wx, py + roofH + 10, 10, 1)
  }
  // The door, over its tile.
  const cx = door ? (door.x + 0.5) * TILE : px + w / 2
  dot(ctx, '#3a2414', cx - 7, py + h - 18, 14, 18)
  dot(ctx, '#6a4024', cx - 6, py + h - 17, 12, 17)
  dot(ctx, '#e0b04a', cx + 3, py + h - 9, 2, 2)
}

/** The Silo's wall: dark from above, corrugated metal where it faces the room below. */
function siloWall(ctx, px, py, x, y, map) {
  // Beyond the map counts as wall too.
  const solid = (dx, dy) => 'WT'.includes(map.at(x + dx, y + dy))
  dot(ctx, C.wallTop, px, py, TILE, TILE)
  if (!solid(0, 1)) {
    // A face: vertical ribs, a row of rivets, a dark foot.
    dot(ctx, C.wallFace, px, py + 4, TILE, TILE - 4)
    for (let k = 0; k < TILE; k += 4) {
      dot(ctx, C.wallFaceLight, px + k, py + 4, 1, TILE - 6)
      dot(ctx, C.wallFaceDark, px + k + 3, py + 4, 1, TILE - 6)
    }
    dot(ctx, C.wallFaceLight, px, py + 4, TILE, 1)
    for (let k = 2; k < TILE; k += 5) dot(ctx, C.wallFaceDark, px + k, py + 7, 1, 1)
    dot(ctx, C.wallFaceDark, px, py + TILE - 2, TILE, 2)
    const rand = tileRandom(x, y, 12)
    if (rand() < 0.4) dot(ctx, C.rust, px + 2 + Math.floor(rand() * 11), py + 9 + Math.floor(rand() * 3), 2, 2)
  } else {
    const rand = tileRandom(x, y, 13)
    if (rand() < 0.3) dot(ctx, '#2c2534', px + Math.floor(rand() * 12), py + Math.floor(rand() * 12), 3, 1)
  }
  // A thin rim where the wall meets the floor on its sides.
  if (!solid(-1, 0)) dot(ctx, C.wallFaceDark, px, py, 1, TILE)
  if (!solid(1, 0)) dot(ctx, C.wallFaceDark, px + TILE - 1, py, 1, TILE)
}

function spilled(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  const rand = tileRandom(x, y, 14)
  for (let k = 0; k < 9; k++) {
    dot(ctx, rand() < 0.6 ? C.grain : C.moundDark, px + 1 + Math.floor(rand() * 14), py + 1 + Math.floor(rand() * 14), 2, 1)
  }
}

/** A stack of grain sacks, tied with twine. */
function sacks(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  const bag = (bx, by, w, h) => {
    dot(ctx, C.burlapDark, bx, by, w, h)
    dot(ctx, C.burlap, bx + 1, by + 1, w - 2, h - 2)
    dot(ctx, C.burlapLight, bx + 1, by + 1, w - 2, 1)
    dot(ctx, C.twine, bx + Math.floor(w / 2) - 1, by, 2, 2)
    dot(ctx, C.burlapDark, bx + 2, by + h - 3, w - 4, 1)
  }
  bag(px + 1, py + 7, 8, 8)
  bag(px + 8, py + 8, 7, 7)
  bag(px + 4, py + 1, 8, 8)
  const rand = tileRandom(x, y, 15)
  if (rand() < 0.5) dot(ctx, C.roof, px + 6, py + 4, 3, 2)
}

/** A mound of grain; its edges curve in where the mound ends. */
function mound(ctx, px, py, x, y, map) {
  planks(ctx, px, py, x, y)
  const heap = (dx, dy) => map.at(x + dx, y + dy) === 'H'
  const top = heap(0, -1) ? 0 : 4
  const left = heap(-1, 0) ? 0 : 2
  const right = heap(1, 0) ? 0 : 2
  const bottom = heap(0, 1) ? 0 : 1
  dot(ctx, C.moundDark, px + left, py + top, TILE - left - right, TILE - top - bottom)
  dot(ctx, C.mound, px + left + (left ? 1 : 0), py + top + (top ? 1 : 0), TILE - left - right - (left ? 1 : 0) - (right ? 1 : 0), TILE - top - bottom - (top ? 1 : 0) - 2)
  if (!heap(0, -1)) dot(ctx, C.moundLight, px + left + 2, py + top + 1, TILE - left - right - 4, 1)
  const rand = tileRandom(x, y, 16)
  for (let k = 0; k < 7; k++) dot(ctx, rand() < 0.5 ? C.moundLight : C.moundDark, px + 3 + Math.floor(rand() * 10), py + top + 3 + Math.floor(rand() * 8), 1, 1)
}

function crate(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, C.crateDark, px + 1, py + 2, 14, 13)
  dot(ctx, C.crate, px + 2, py + 3, 12, 11)
  dot(ctx, C.crateLight, px + 2, py + 3, 12, 1)
  for (let k = 0; k < 10; k++) {
    dot(ctx, C.crateDark, px + 3 + k, py + 4 + k, 1, 1)
    dot(ctx, C.crateDark, px + 12 - k, py + 4 + k, 1, 1)
  }
  dot(ctx, C.crateDark, px + 1, py + 8, 14, 1)
}

/** A lantern on a post; its flame flickers between the two frames. */
function lantern(ctx, px, py, x, y, frame, ground = planks) {
  ground(ctx, px, py, x, y)
  dot(ctx, 'rgba(255, 211, 74, 0.25)', px + 2, py + 2, 12, 12)
  dot(ctx, C.woodDark, px + 7, py + 8, 2, 7)
  dot(ctx, C.woodDark, px + 5, py + 14, 6, 1)
  dot(ctx, C.metalDark, px + 4, py + 1, 8, 1)
  dot(ctx, C.metalDark, px + 4, py + 2, 1, 6)
  dot(ctx, C.metalDark, px + 11, py + 2, 1, 6)
  dot(ctx, C.metalDark, px + 4, py + 8, 8, 1)
  dot(ctx, C.glass, px + 5, py + 2, 6, 6)
  dot(ctx, frame ? C.flameHot : C.flame, px + 7, py + 3 + frame, 2, 4 - frame)
}

/** The empty pedestal where the Grain Sacré used to lie, dusted with flour. */
function pedestal(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, C.stoneDark, px + 2, py + 6, 12, 9)
  dot(ctx, C.stone, px + 3, py + 6, 10, 8)
  dot(ctx, C.stoneLight, px + 1, py + 4, 14, 3)
  dot(ctx, C.roofDark, px + 5, py + 2, 6, 3)
  dot(ctx, C.roof, px + 6, py + 2, 4, 2)
  dot(ctx, '#f4f1ea', px + 3, py + 13, 4, 1)
  dot(ctx, '#f4f1ea', px + 10, py + 12, 2, 1)
}

/** The plate a lever stands on (the handle is drawn live, world/render.js). */
function leverPlate(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, 'rgba(0, 0, 0, 0.25)', px + 3, py + 12, 10, 3)
}

/** The groove a grille drops into (the bars are drawn live while it is down). */
function groove(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, C.plankSeam, px, py + 12, TILE, 2)
  dot(ctx, C.metalDark, px, py + 13, TILE, 1)
}

/** The doorway to the Champs: daylight on the threshold. */
function doorway(ctx, px, py) {
  dot(ctx, C.wallTop, px, py, TILE, TILE)
  dot(ctx, C.daylight, px + 2, py, 12, TILE)
  dot(ctx, '#e8f6c8', px + 4, py, 8, TILE - 4)
  dot(ctx, C.metalDark, px + 1, py, 1, TILE)
  dot(ctx, C.metalDark, px + 14, py, 1, TILE)
}

/** A ladder up: rungs climbing to a dark hatch. */
function ladderUp(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, '#0c0a0e', px + 3, py, 10, 4)
  dot(ctx, C.woodDark, px + 4, py, 2, TILE)
  dot(ctx, C.woodDark, px + 10, py, 2, TILE)
  for (let j = 2; j < TILE; j += 3) dot(ctx, C.woodLight, px + 5, py + j, 6, 1)
}

/** A ladder down: a trapdoor open on the dark, the ladder's top rungs. */
function ladderDown(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  dot(ctx, C.woodDark, px + 1, py + 1, 14, 14)
  dot(ctx, '#0c0a0e', px + 2, py + 2, 12, 12)
  dot(ctx, C.wood, px + 4, py + 2, 2, 12)
  dot(ctx, C.wood, px + 10, py + 2, 2, 12)
  for (let j = 4; j < 14; j += 4) dot(ctx, C.woodLight, px + 5, py + j, 6, 1)
}

/** Moonlight falling through the dome on the floor. */
function moonlit(ctx, px, py, x, y) {
  planks(ctx, px, py, x, y)
  ctx.globalAlpha = 0.35
  dot(ctx, C.moon, px, py, TILE, TILE)
  ctx.globalAlpha = 1
}

// ---- The Ferme Abandonnée ----------------------------------------------------------

/** A filled circle of sprite pixels. */
function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r - j * j) + 0.3)
    ctx.fillRect(cx - half, cy + j, half * 2 + 1, 1)
  }
}

function weeds(ctx, px, py, x, y) {
  grass(ctx, px, py, x, y)
  const rand = tileRandom(x, y, 22)
  for (let k = 0; k < 7; k++) {
    const wx = px + 1 + Math.floor(rand() * 13)
    const tall = 5 + Math.floor(rand() * 6)
    dot(ctx, C.weed, wx, py + TILE - 2 - tall, 1, tall)
    dot(ctx, C.weedLight, wx + 1, py + TILE - tall, 1, tall - 2)
    if (rand() < 0.3) dot(ctx, '#d8c86a', wx, py + TILE - 3 - tall, 2, 1)
  }
}

/** The old well: a stone ring, black water, a little wooden roof. */
function well(ctx, px, py, x, y) {
  grass(ctx, px, py, x, y)
  disc(ctx, px + 8, py + 10, 6, C.stoneDark)
  disc(ctx, px + 8, py + 10, 5, C.stone)
  disc(ctx, px + 8, py + 10, 3, '#0c1418')
  dot(ctx, C.stoneLight, px + 4, py + 6, 8, 1)
  dot(ctx, C.woodDark, px + 2, py + 1, 2, 10)
  dot(ctx, C.woodDark, px + 12, py + 1, 2, 10)
  dot(ctx, C.roofDark, px + 1, py, 14, 3)
  dot(ctx, C.wood, px + 4, py + 4, 8, 1)
}

/** The ruined barn, drawn over its tiles: faded red planks with gaps, a holed roof, a door hanging open. */
function barn(ctx, { x0, y0, x1, y1 }) {
  const px = x0 * TILE
  const py = y0 * TILE
  const w = (x1 - x0 + 1) * TILE
  const h = (y1 - y0 + 1) * TILE
  const roofH = Math.round(h * 0.45)
  const rand = tileRandom(x0, y0, 21)
  // Walls.
  dot(ctx, C.barnDark, px + 2, py + roofH - 2, w - 4, h - roofH + 2)
  dot(ctx, C.barn, px + 3, py + roofH - 1, w - 6, h - roofH)
  for (let k = px + 7; k < px + w - 4; k += 5) {
    dot(ctx, C.barnDark, k, py + roofH, 1, h - roofH - 1)
    dot(ctx, C.barnLight, k + 1, py + roofH, 1, h - roofH - 1)
  }
  for (let k = 0; k < 8; k++) {
    const gx = px + 6 + Math.floor(rand() * (w - 14))
    const gy = py + roofH + 3 + Math.floor(rand() * (h - roofH - 12))
    dot(ctx, C.gap, gx, gy, 3, 2 + Math.floor(rand() * 5))
  }
  // Roof: a wide trapezoid of dark shingles, with holes.
  for (let j = 0; j < roofH; j++) {
    const inset = Math.round(((roofH - j) * w) / (roofH * 4))
    dot(ctx, C.barnRoofDark, px + inset, py + j, w - inset * 2, 1)
    dot(ctx, j % 4 === 3 ? C.barnRoofDark : C.barnRoof, px + inset + 1, py + j, w - inset * 2 - 2, 1)
  }
  dot(ctx, C.barnRoofLight, px + Math.round(w / 4) + 1, py + 1, w - Math.round(w / 4) * 2 - 2, 1)
  for (let k = 0; k < 5; k++) {
    const hx = px + 14 + Math.floor(rand() * (w - 32))
    const hy = py + 4 + Math.floor(rand() * (roofH - 10))
    dot(ctx, C.gap, hx, hy, 4 + Math.floor(rand() * 4), 3)
  }
  dot(ctx, C.barnRoofDark, px, py + roofH - 1, w, 2)
  // Hay loft, under the ridge.
  const cx = px + Math.round(w / 2)
  dot(ctx, C.barnDark, cx - 6, py + roofH + 2, 12, 9)
  dot(ctx, C.gap, cx - 5, py + roofH + 3, 10, 7)
  dot(ctx, C.grain, cx - 4, py + roofH + 7, 8, 3)
  // The door: one leaf hanging open on the dark, the other braced with a white X.
  const dy = py + h - 26
  dot(ctx, C.barnDark, cx - 17, dy - 1, 34, 27)
  dot(ctx, C.gap, cx - 16, dy, 16, 26)
  dot(ctx, C.barn, cx, dy, 16, 26)
  for (let k = 0; k < 16; k++) {
    dot(ctx, '#e8dcc8', cx + k, dy + Math.round(k * 1.6), 1, 1)
    dot(ctx, '#e8dcc8', cx + 15 - k, dy + Math.round(k * 1.6), 1, 1)
  }
  for (let k = 0; k < 10; k++) dot(ctx, C.barnLight, cx - 16 + Math.round(k * 0.6), dy + 2 + k * 2, 2, 2)
}

/** The old tractor: rusty red, a big wheel at the back, a small one in front, weeds growing through. */
function tractor(ctx, { x0, y0 }) {
  const px = x0 * TILE
  const py = y0 * TILE
  // Hood and engine.
  dot(ctx, C.tractorDark, px + 16, py + 9, 28, 14)
  dot(ctx, C.tractor, px + 17, py + 10, 26, 11)
  dot(ctx, C.tractorLight, px + 17, py + 10, 26, 2)
  for (let k = px + 22; k < px + 42; k += 4) dot(ctx, C.tractorDark, k, py + 14, 2, 5)
  // Seat and steering wheel.
  dot(ctx, C.tractorDark, px + 8, py + 6, 10, 12)
  dot(ctx, C.tyre, px + 6, py + 4, 8, 3)
  dot(ctx, C.metalDark, px + 18, py + 3, 2, 8)
  dot(ctx, C.tyre, px + 16, py + 2, 6, 2)
  // Exhaust pipe.
  dot(ctx, C.metalDark, px + 36, py + 1, 3, 9)
  dot(ctx, C.tyre, px + 36, py, 3, 1)
  // Wheels.
  disc(ctx, px + 11, py + 22, 9, C.tyre)
  disc(ctx, px + 11, py + 22, 6, C.tyreLight)
  disc(ctx, px + 11, py + 22, 3, C.tractor)
  disc(ctx, px + 39, py + 26, 5, C.tyre)
  disc(ctx, px + 39, py + 26, 2, C.tractor)
  // Rust and weeds.
  const rand = tileRandom(x0, y0, 23)
  for (let k = 0; k < 6; k++) dot(ctx, C.rust, px + 18 + Math.floor(rand() * 24), py + 11 + Math.floor(rand() * 9), 2, 1)
  for (let k = 0; k < 6; k++) {
    const wx = px + 20 + Math.floor(rand() * 14)
    dot(ctx, C.weedLight, wx, py + 24 + Math.floor(rand() * 4), 1, 4)
  }
}

/** The floor and walls of each kind of inside (zone.decor). */
const DECOR = {
  silo: { floor: woodPlanks, wall: siloWall },
  maison: { floor: housePlanks, wall: wallpaper },
  cave: { floor: flagstones, wall: stoneWall },
}

/** Paints a zone inside: the Silo, the Fermier's house, his cellar. */
function paintInside(ctx, map, frame) {
  const decor = DECOR[map.zone.decor] ?? DECOR.silo
  insideFloor = decor.floor
  try {
    paintInsideTiles(ctx, map, frame, decor)
  } finally {
    insideFloor = null
  }
}

function paintInsideTiles(ctx, map, frame, decor) {
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const px = x * TILE
      const py = y * TILE
      switch (map.at(x, y)) {
        case 'W':
          decor.wall(ctx, px, py, x, y, map)
          break
        case '2':
          table(ctx, px, py, x, y, map)
          break
        case '3':
          basket(ctx, px, py, x, y)
          break
        case '4':
          stove(ctx, px, py, x, y, map, frame)
          break
        case '5':
          cupboard(ctx, px, py, x, y)
          break
        case '6':
          bed(ctx, px, py, x, y, map)
          break
        case '7':
          armchair(ctx, px, py, x, y)
          break
        case '8':
          bookshelf(ctx, px, py, x, y)
          break
        case '9':
          cellarStairs(ctx, px, py, x, y)
          break
        case ';':
          spilled(ctx, px, py, x, y)
          break
        case 'B':
          sacks(ctx, px, py, x, y)
          break
        case 'H':
          mound(ctx, px, py, x, y, map)
          break
        case 'x':
          crate(ctx, px, py, x, y)
          break
        case 'l':
          lantern(ctx, px, py, x, y, frame)
          break
        case 'O':
          pedestal(ctx, px, py, x, y)
          break
        case 'L':
          leverPlate(ctx, px, py, x, y)
          break
        case '|':
          groove(ctx, px, py, x, y)
          break
        case 'D':
          if (map.zone.decor === 'maison') {
            planks(ctx, px, py, x, y)
            dot(ctx, '#6a4024', px + 2, py + 6, 12, 10)
            dot(ctx, '#3a2414', px + 2, py + 6, 12, 1)
          } else doorway(ctx, px, py)
          break
        case 'U':
          ladderUp(ctx, px, py, x, y)
          break
        case 'u':
          ladderDown(ctx, px, py, x, y)
          break
        case 'Z':
          moonlit(ctx, px, py, x, y)
          break
        default:
          planks(ctx, px, py, x, y)
      }
    }
  }
}

/** Paints the whole zone; `frame` (0 or 1) moves the glints on the water and the flames of the lanterns. */
export function paintZone(ctx, map, frame = 0) {
  if (map.zone.sol === 'plancher') return paintInside(ctx, map, frame)
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const px = x * TILE
      const py = y * TILE
      switch (map.at(x, y)) {
        case ',':
          flowers(ctx, px, py, x, y)
          break
        case ':':
        case 's':
        case 'e':
        case '<':
        case '>':
          dirt(ctx, px, py, x, y, map)
          break
        case '~':
          water(ctx, px, py, x, y, map, frame)
          break
        case '#':
          fence(ctx, px, py, x, y, map)
          break
        case 'm':
          feeder(ctx, px, py, x, y, map)
          break
        case 'T':
          grass(ctx, px, py, x, y)
          sprite(ctx, TREE, px, py)
          break
        case 'o':
          grass(ctx, px, py, x, y)
          sprite(ctx, ROCK, px, py)
          break
        case 'C':
          corn(ctx, px, py, x, y, map)
          break
        case 'h':
          grass(ctx, px, py, x, y)
          sprite(ctx, HAY, px, py)
          break
        case 'v':
          weeds(ctx, px, py, x, y)
          break
        case 'l':
          lantern(ctx, px, py, x, y, frame, grass)
          break
        case 'O':
          well(ctx, px, py, x, y)
          break
        default:
          grass(ctx, px, py, x, y)
      }
    }
  }
  if (map.buildings.R) barn(ctx, map.buildings.R)
  if (map.buildings['1']) farmhouse(ctx, map.buildings['1'], tilesOf(map.zone, 'D')[0])
  if (map.buildings.Y) tractor(ctx, map.buildings.Y)
  if (map.buildings.P) henhouse(ctx, map.buildings.P, map.spawn)
  if (map.buildings.S) silo(ctx, map.buildings.S, tilesOf(map.zone, 'D')[0])
}

/** The zone painted into a new canvas of map size. */
export function zoneLayer(map, frame = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = map.width * TILE
  canvas.height = map.height * TILE
  paintZone(canvas.getContext('2d'), map, frame)
  return canvas
}

import { TILE } from './tileMap.js'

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

/** The Silo: a tall grey drum, a dome, rivets, rust, and a padlocked door at the bottom. */
function silo(ctx, { x0, y0, x1, y1 }) {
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
  const cx = px + w / 2
  dot(ctx, C.metalDark, cx - 8, py + h - 18, 16, 18)
  dot(ctx, C.door, cx - 7, py + h - 17, 14, 17)
  dot(ctx, C.metalDark, cx - 7, py + h - 9, 14, 1)
  dot(ctx, C.lock, cx - 2, py + h - 11, 4, 4)
  dot(ctx, C.door, cx - 1, py + h - 10, 2, 1)
}

/** Paints the whole zone; `frame` (0 or 1) moves the glints on the water. */
export function paintZone(ctx, map, frame = 0) {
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
        default:
          grass(ctx, px, py, x, y)
      }
    }
  }
  if (map.buildings.P) henhouse(ctx, map.buildings.P, map.spawn)
  if (map.buildings.S) silo(ctx, map.buildings.S)
}

/** The zone painted into a new canvas of map size. */
export function zoneLayer(map, frame = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = map.width * TILE
  canvas.height = map.height * TILE
  paintZone(canvas.getContext('2d'), map, frame)
  return canvas
}

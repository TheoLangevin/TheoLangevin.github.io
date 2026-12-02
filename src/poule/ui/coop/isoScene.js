import { BUILDING_TIERS } from '../../config/coop.js'

/**
 * The farm in isometric view, drawn as an SVG string: an island of tiles,
 * a fence, the henhouse, the buildings owned (each with its own drawing and
 * a base in the colour of its level) and hens walking around, sorted back
 * to front. Pure: the component animates it.
 */

export const N = 8
const TW = 64
const TH = 32
export const iso = (x, y) => [((x - y) * TW) / 2, ((x + y) * TH) / 2]

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k)))
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`
}
const quad = (pts) => pts.map(([x, y]) => `${x},${y}`).join(' ')

function box(x, y, w, d, h, color) {
  const a = iso(x, y)
  const b = iso(x + w, y)
  const c = iso(x + w, y + d)
  const e = iso(x, y + d)
  const up = ([px, py]) => [px, py - h]
  return (
    `<polygon points="${quad([e, c, up(c), up(e)])}" fill="${shade(color, 0.78)}"/>` +
    `<polygon points="${quad([b, c, up(c), up(b)])}" fill="${shade(color, 0.6)}"/>` +
    `<polygon points="${quad([up(a), up(b), up(c), up(e)])}" fill="${shade(color, 1.08)}"/>`
  )
}

function roof(x, y, w, d, h, rh, color) {
  const b = iso(x + w, y)
  const c = iso(x + w, y + d)
  const e = iso(x, y + d)
  const a = iso(x, y)
  const m1 = iso(x, y + d / 2)
  const m2 = iso(x + w, y + d / 2)
  const up = ([px, py], k = h) => [px, py - k]
  return (
    `<polygon points="${quad([up(e), up(c), up(m2, h + rh), up(m1, h + rh)])}" fill="${shade(color, 0.9)}"/>` +
    `<polygon points="${quad([up(b), up(c), up(m2, h + rh)])}" fill="${shade(color, 0.62)}"/>` +
    `<polygon points="${quad([up(a), up(b), up(m2, h + rh), up(m1, h + rh)])}" fill="${shade(color, 1.1)}"/>`
  )
}

function plinth(x, y, level) {
  const pts = [iso(x - 0.1, y - 0.1), iso(x + 1.1, y - 0.1), iso(x + 1.1, y + 1.1), iso(x - 0.1, y + 1.1)]
  return `<polygon points="${quad(pts)}" fill="${BUILDING_TIERS[level - 1]?.color ?? '#a0703c'}" opacity=".9"/>`
}

/** One drawing per building of the farm; later ones stand as a monument with their emoji. */
const DRAW = {
  nest(x, y) {
    const [px, py] = iso(x + 0.5, y + 0.5)
    return (
      `<ellipse cx="${px}" cy="${py - 4}" rx="22" ry="11" fill="#8a5a2b"/><ellipse cx="${px}" cy="${py - 7}" rx="17" ry="7" fill="#c69253"/>` +
      [-8, 0, 8].map((o) => `<ellipse cx="${px + o}" cy="${py - 9}" rx="5" ry="6" fill="#7fc8f5" stroke="#fff"/>`).join('')
    )
  },
  straw: (x, y) => box(x + 0.2, y + 0.25, 0.6, 0.5, 16, '#e9c35a') + box(x + 0.3, y + 0.3, 0.4, 0.4, 28, '#f1d27a'),
  perch(x, y) {
    const [px, py] = iso(x + 0.5, y + 0.5)
    return `<rect x="${px - 20}" y="${py - 28}" width="40" height="6" rx="3" fill="#8a5a2b"/><rect x="${px - 16}" y="${py - 24}" width="4" height="22" fill="#6d4420"/><rect x="${px + 12}" y="${py - 24}" width="4" height="22" fill="#6d4420"/>`
  },
  waterer: (x, y) => box(x + 0.15, y + 0.3, 0.7, 0.4, 10, '#7a8794') + box(x + 0.2, y + 0.35, 0.6, 0.3, 11, '#5cc8ff'),
  feeder: (x, y) => box(x + 0.15, y + 0.3, 0.7, 0.4, 12, '#a0703c') + box(x + 0.2, y + 0.35, 0.6, 0.3, 13, '#e9c35a'),
  shed: (x, y) => box(x + 0.2, y + 0.2, 0.6, 0.6, 22, '#b98b5a') + roof(x + 0.15, y + 0.15, 0.7, 0.7, 22, 14, '#6d4420'),
  incubator(x, y) {
    const [px, py] = iso(x + 0.5, y + 0.5)
    return box(x + 0.2, y + 0.2, 0.6, 0.6, 20, '#f1e6c8') + `<circle cx="${px}" cy="${py - 28}" r="7" fill="#ffd36a" class="iso-glow"/>`
  },
  orchard(x, y) {
    let s = ''
    for (const [dx, dy] of [[0.25, 0.3], [0.7, 0.6]]) {
      const [px, py] = iso(x + dx, y + dy)
      s += `<rect x="${px - 2}" y="${py - 16}" width="4" height="16" fill="#6d4420"/><circle cx="${px}" cy="${py - 24}" r="11" fill="#3a8f2e"/><circle cx="${px - 4}" cy="${py - 26}" r="2.5" fill="#e8392c"/><circle cx="${px + 5}" cy="${py - 21}" r="2.5" fill="#e8392c"/>`
    }
    return s
  },
  silo(x, y) {
    const [px, py] = iso(x + 0.5, y + 0.5)
    return (
      `<rect x="${px - 14}" y="${py - 70}" width="28" height="66" fill="#cfd6de"/><rect x="${px}" y="${py - 70}" width="14" height="66" fill="#9aa4b0"/>` +
      `<ellipse cx="${px}" cy="${py - 4}" rx="14" ry="6" fill="#9aa4b0"/><path d="M${px - 15},${py - 70} Q${px},${py - 96} ${px + 15},${py - 70} Z" fill="#7a2418"/>` +
      [24, 44].map((o) => `<rect x="${px - 14}" y="${py - o - 2}" width="28" height="3" fill="#86909c"/>`).join('')
    )
  },
  mill(x, y) {
    const [px, py] = iso(x + 0.5, y + 0.75)
    return (
      box(x + 0.25, y + 0.25, 0.5, 0.5, 52, '#e8d4a8') +
      roof(x + 0.2, y + 0.2, 0.6, 0.6, 52, 14, '#7a4b2a') +
      `<g transform="translate(${px},${py - 46})"><g class="iso-blades">${[0, 90, 180, 270]
        .map((a) => `<rect x="-3" y="-30" width="6" height="30" rx="2" fill="#fff" stroke="#7a4b2a" transform="rotate(${a})"/>`)
        .join('')}<circle r="4" fill="#7a4b2a"/></g></g>`
    )
  },
  farm: (x, y) => box(x + 0.05, y + 0.1, 0.9, 0.8, 30, '#d9534f') + roof(x, y + 0.05, 1, 0.9, 30, 18, '#8a2f20'),
  greenhouse: (x, y) => box(x + 0.1, y + 0.15, 0.8, 0.7, 24, '#9fe3c4') + roof(x + 0.1, y + 0.15, 0.8, 0.7, 24, 14, '#c8f3e0'),
  rocket(x, y) {
    const [px, py] = iso(x + 0.5, y + 0.5)
    return `<path d="M${px},${py - 90} q14,22 12,60 h-24 q-2,-38 12,-60z" fill="#eef2f7"/><circle cx="${px}" cy="${py - 58}" r="6" fill="#5cc8ff"/><path d="M${px - 12},${py - 30} l-8,14 h8z M${px + 12},${py - 30} l8,14 h-8z" fill="#e8392c"/><path d="M${px - 6},${py - 30} q6,22 12,0z" fill="#ffc21a"/>`
  },
}

function monument(x, y, icon) {
  const [px, py] = iso(x + 0.5, y + 0.5)
  return box(x + 0.2, y + 0.2, 0.6, 0.6, 34, '#5a4a7a') + `<text x="${px}" y="${py - 44}" font-size="26" text-anchor="middle">${icon}</text>`
}

/** Tiles the buildings stand on (none on the paths, none on the henhouse). */
export const SPOTS = [
  [5, 0], [0, 5], [6, 1], [1, 6], [4, 1], [1, 4], [7, 0], [0, 7], [6, 4], [4, 6], [7, 2], [2, 7], [5, 2], [2, 5], [7, 5], [5, 7],
]

const HEN = `<ellipse cx="0" cy="2" rx="9" ry="3" fill="#0003"/><path d="M-4,0 v-4 M3,0 v-4" stroke="#f08a24" stroke-width="2"/><ellipse cx="0" cy="-10" rx="10" ry="8" fill="#fff"/><path d="M-9,-12 q-6,-6 -3,2z" fill="#e4e1d6"/><circle cx="7" cy="-18" r="5.5" fill="#fff"/><path d="M5,-23 q2,-4 4,0 q2,-3 3,1z" fill="#e8392c"/><path d="M12,-18 l5,1.5 -5,1.5z" fill="#f08a24"/><circle cx="8.5" cy="-19" r="1.2" fill="#1d1a12"/>`

const PALETTES = {
  day: { sky: ['#8fd3ff', '#d8f1ff'], grass: ['#8fd16a', '#86c862'], path: '#e7c98c', dirt: ['#8a5a2b', '#6d4420'] },
  night: { sky: ['#0b1430', '#24305a'], grass: ['#2f5a2e', '#2a522a'], path: '#7a6a4a', dirt: ['#4a3420', '#33230f'] },
  snow: { sky: ['#cfe3f2', '#f4f8fb'], grass: ['#f4f8fb', '#e8eef4'], path: '#c9d6e2', dirt: ['#8a7a6a', '#6d6050'] },
  gold: { sky: ['#ffe9a8', '#fff6d6'], grass: ['#e3b23c', '#d9a52e'], path: '#fff3c4', dirt: ['#a8741c', '#8a5c10'] },
  village: { sky: ['#0d1a3d', '#3a2a6a'], grass: ['#f4f8fb', '#e6eef6'], path: '#c9d6e2', dirt: ['#6d6050', '#55493c'] },
  zen: { sky: ['#ffd6e0', '#fff0f4'], grass: ['#a8d88a', '#9ccf7c'], path: '#e9e2d0', dirt: ['#7a5a3a', '#5e4428'] },
  mill: { sky: ['#9fd8ff', '#e6f6ff'], grass: ['#ff9a6b', '#ffb36b'], path: '#f1e3b8', dirt: ['#8a5a2b', '#6d4420'] },
  ocean: { sky: ['#0a3d6b', '#1d7fb3'], grass: ['#f3dfa8', '#ead39a'], path: '#bfe3ff', dirt: ['#7a5a3a', '#5e4428'] },
  cosmos: { sky: ['#0b0620', '#3b1d6a'], grass: ['#f2c94c', '#e6b73a'], path: '#fff3c4', dirt: ['#4a2a7a', '#341d5c'] },
  space: { sky: ['#0b0f2a', '#2b1d5c'], grass: ['#5a5a7a', '#525270'], path: '#8a8aa8', dirt: ['#3a3a55', '#2a2a40'] },
}

/**
 * @param {object} scene { width, height, time, palette, buildings: [{ id, icon, level }], hens: [{ x, y, flip, hop, badge }] }
 */
export function drawFarm({ width: W, height: H, time, palette = 'day', buildings, hens }) {
  const p = PALETTES[palette] ?? PALETTES.day
  const night = palette === 'night' || palette === 'space' || palette === 'village' || palette === 'cosmos'
  const village = palette === 'village'
  const scale = Math.min(W / (N * TW * 1.02), (H * 0.78) / ((N + 2.4) * TH))
  let s = `<defs><linearGradient id="iso-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#iso-sky)"/>`
  s += night
    ? Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 97) % W}" cy="${(i * 53) % (H * 0.35)}" r="${i % 3 ? 1 : 1.6}" fill="#fff" opacity=".8"/>`).join('') + `<circle cx="${W - 50}" cy="46" r="16" fill="#fff6cc"/>`
    : `<circle cx="${W - 50}" cy="46" r="20" fill="#fff3b0" opacity=".9"/>`
  s += `<g transform="translate(${W / 2},${H * 0.6 - ((N * TH) / 2) * scale}) scale(${scale})">`
  const left = iso(0, N)
  const right = iso(N, 0)
  const front = iso(N, N)
  s += `<polygon points="${quad([left, front, [front[0], front[1] + 22], [left[0], left[1] + 22]])}" fill="${p.dirt[0]}"/>`
  s += `<polygon points="${quad([right, front, [front[0], front[1] + 22], [right[0], right[1] + 22]])}" fill="${p.dirt[1]}"/>`
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      const path = (x === 3 || y === 3) && !(x < 3 && y < 3)
      const color = path ? p.path : p.grass[(x + y) % 2]
      s += `<polygon points="${quad([iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)])}" fill="${color}"/>`
    }
  }
  for (let i = 0; i <= N; i += 0.5) {
    const [fx, fy] = iso(i, 0)
    const [gx, gy] = iso(0, i)
    s += `<rect x="${fx - 1.5}" y="${fy - 16}" width="3" height="16" fill="#d9bd85"/><rect x="${gx - 1.5}" y="${gy - 16}" width="3" height="16" fill="#d9bd85"/>`
  }
  const [f1x, f1y] = iso(0, 0)
  const [f2x, f2y] = iso(N, 0)
  const [f3x, f3y] = iso(0, N)
  s += `<path d="M${f3x},${f3y - 12} L${f1x},${f1y - 12} L${f2x},${f2y - 12} M${f3x},${f3y - 6} L${f1x},${f1y - 6} L${f2x},${f2y - 6}" stroke="#e9d3a6" stroke-width="2.5" fill="none"/>`

  // The henhouse in the back corner, then buildings and hens back to front.
  const [dx, dy] = iso(1.5, 2.6)
  const items = [
    {
      depth: 3.2,
      svg:
        box(0.4, 0.4, 2, 1.8, 46, night ? '#8a2a20' : '#c0392b') +
        roof(0.3, 0.3, 2.2, 2, 46, 30, '#7a2418') +
        `<rect x="${dx - 9}" y="${dy - 30}" width="18" height="28" rx="8" fill="#4a1810"/>` +
        `<circle cx="${dx + 30}" cy="${dy - 34}" r="6" fill="${night ? '#ffd36a' : '#ffe7a3'}" stroke="#4a1810" stroke-width="2"/>`,
    },
  ]
  if (village) {
    // The Christmas village: a big tree by the henhouse and lights along the fence.
    const [tx, ty] = iso(3.5, 0.9)
    const lights = ['#e8392c', '#ffd84a', '#4fb3ff', '#4dffb4']
    let tree = `<rect x="${tx - 4}" y="${ty - 14}" width="8" height="14" fill="#6d4420"/>`
    for (let k = 0; k < 3; k++) tree += `<path d="M${tx - 34 + k * 8},${ty - 12 - k * 22} L${tx},${ty - 58 - k * 22} L${tx + 34 - k * 8},${ty - 12 - k * 22}z" fill="${k % 2 ? '#2f8f4a' : '#1f6b3a'}"/>`
    tree += `<path d="M${tx},${ty - 112} l4,9 10,1 -8,6 3,10 -9,-6 -9,6 3,-10 -8,-6 10,-1z" fill="#ffd84a" class="iso-spark"/>`
    for (let k = 0; k < 9; k++) tree += `<circle cx="${tx - 22 + ((k * 13) % 44)}" cy="${ty - 22 - ((k * 23) % 70)}" r="3" fill="${lights[k % 4]}" class="iso-spark"/>`
    items.push({ depth: 4.4, svg: tree })
    for (let i = 0; i < N * 2; i++) {
      const [lx, ly] = iso(i / 2 + 0.25, 0)
      const [mx, my] = iso(0, i / 2 + 0.25)
      s += `<circle cx="${lx}" cy="${ly - 12}" r="2.4" fill="${lights[i % 4]}" class="iso-spark"/><circle cx="${mx}" cy="${my - 12}" r="2.4" fill="${lights[(i + 2) % 4]}" class="iso-spark"/>`
    }
  }
  buildings.slice(0, SPOTS.length).forEach((b, i) => {
    const [x, y] = SPOTS[i]
    const draw = DRAW[b.id]
    let svg = plinth(x, y, b.level) + (draw ? draw(x, y) : monument(x, y, b.icon))
    if (b.level >= 4) {
      const [px, py] = iso(x + 0.5, y + 0.5)
      svg += `<circle cx="${px + 22}" cy="${py - 40}" r="3" fill="#fff" class="iso-spark"/><circle cx="${px - 20}" cy="${py - 56}" r="2" fill="#fff" class="iso-spark"/>`
    }
    items.push({ depth: x + y + 1, svg })
  })
  for (const h of hens) {
    const [hx, hy] = iso(h.x, h.y)
    const lift = h.hop > 0 ? -Math.sin(h.hop * Math.PI) * 18 : Math.abs(Math.sin(time / 120 + h.seed)) * 2
    const badge = h.badge ? `<text x="${hx}" y="${hy + lift - 34}" font-size="16" text-anchor="middle">${h.badge}</text>` : ''
    items.push({ depth: h.x + h.y, svg: `<g transform="translate(${hx},${hy + lift}) scale(${h.flip * 1.2},1.2)">${HEN}</g>${badge}` })
  }
  items.sort((a, b) => a.depth - b.depth)
  s += items.map((it) => it.svg).join('')
  s += '</g>'
  return s
}

/** Where hens may go: the paths and the open grass, not the henhouse nor right behind the big hen. */
const WALK = []
for (let x = 0; x < N; x++) {
  for (let y = 0; y < N; y++) {
    if (x < 3 && y < 3) continue
    if (x >= 5 && y >= 5 && Math.abs(x - y) < 2) continue
    WALK.push([x, y])
  }
}

/** Hens walk from spot to spot, wait a little, and go again. */
export function stepHens(hens, dt) {
  for (const h of hens) {
    if (h.hop > 0) h.hop = Math.max(0, h.hop - dt / 500)
    if (h.wait > 0) {
      h.wait -= dt
      continue
    }
    const dx = h.tx - h.x
    const dy = h.ty - h.y
    const d = Math.hypot(dx, dy)
    if (d < 0.05) {
      h.wait = 600 + Math.random() * 2400
      const spot = WALK[Math.floor(Math.random() * WALK.length)]
      h.tx = spot[0] + 0.2 + Math.random() * 0.6
      h.ty = spot[1] + 0.2 + Math.random() * 0.6
      continue
    }
    const v = 0.0009 * dt
    h.x += (dx / d) * Math.min(v, d)
    h.y += (dy / d) * Math.min(v, d)
    if (Math.abs(dx - dy) > 0.01) h.flip = dx - dy > 0 ? 1 : -1
  }
}

export const newHen = (seed, badge = null) => ({
  x: 3.2 + Math.random() * 0.6,
  y: 3.2 + Math.random() * 3,
  tx: 3.5,
  ty: 3.5,
  wait: Math.random() * 1500,
  hop: 0,
  flip: 1,
  seed,
  badge,
})

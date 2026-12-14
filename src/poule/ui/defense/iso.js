import { COLS, ENEMIES, ROWS, TOWERS } from '../../config/defense.js'
import { canBuildAt, decorCells, pathCells, pointAt, towerStats, waterCells } from '../../domain/defense/engine.js'

/**
 * « Défends la ferme » seen like an arena: the board stands upright on the
 * phone (COLS across, ROWS down), seen from above and a little in front, so
 * rows are a bit squashed and things stand up on their tiles.
 *
 * World pixels: wx = x · TW, wy = y · TH. Screen (CSS pixels):
 * sx = wx · zoom + ox, sy = wy · zoom + oy.
 */

export const TW = 64
/** A tile's depth on screen: the tilt of the view. */
export const TH = 50
/** Thickness of the board's slab, under its front edge. */
const SLAB = 16

const ENEMY = new Map(ENEMIES.map((e) => [e.id, e]))
const TOWER = new Map(TOWERS.map((t) => [t.id, t]))

/** The board's box in world pixels (slab and some headroom for tall things included). */
export const BOARD = Object.freeze({
  left: -TW * 0.15,
  right: COLS * TW + TW * 0.15,
  top: -TW * 0.75,
  bottom: ROWS * TH + SLAB + 6,
})

export const toWorld = (x, y) => ({ wx: x * TW, wy: y * TH })
export function toScreen(cam, x, y) {
  return { sx: x * TW * cam.zoom + cam.ox, sy: y * TH * cam.zoom + cam.oy }
}
/** A screen point (CSS pixels) back to the grid (fractional tiles). */
export function toGrid(cam, sx, sy) {
  return { x: (sx - cam.ox) / cam.zoom / TW, y: (sy - cam.oy) / cam.zoom / TH }
}
/** Radii on screen of a circle of `radius` tiles lying on the ground. */
const flat = (radius, tile) => [radius * tile, radius * tile * (TH / TW)]

/** The camera that shows the board in a `w` × `h` box: zoom `zoom`, centred. */
export function fitCamera(w, h, zoom = null) {
  const fitW = w / (BOARD.right - BOARD.left)
  const fitH = h / (BOARD.bottom - BOARD.top)
  const z = clampZoom(w, h, zoom ?? Math.min(fitW, fitH))
  return center({ zoom: z, ox: 0, oy: 0, w, h })
}
export function clampZoom(w, h, z) {
  const fitW = w / (BOARD.right - BOARD.left)
  const fitH = h / (BOARD.bottom - BOARD.top)
  return Math.max(Math.min(fitW, fitH), Math.min(2.4, z))
}
function center(cam) {
  const midX = (BOARD.left + BOARD.right) / 2
  const midY = (BOARD.top + BOARD.bottom) / 2
  return clampCamera({ ...cam, ox: cam.w / 2 - midX * cam.zoom, oy: cam.h / 2 - midY * cam.zoom })
}
/** Keeps the board on screen: no panning past its edges. */
export function clampCamera(cam) {
  const fit = (o, lo, hi, size) => {
    const a = lo * cam.zoom
    const b = hi * cam.zoom
    if (b - a <= size) return size / 2 - (a + b) / 2
    return Math.min(-a, Math.max(size - b, o))
  }
  return { ...cam, ox: fit(cam.ox, BOARD.left, BOARD.right, cam.w), oy: fit(cam.oy, BOARD.top, BOARD.bottom, cam.h) }
}
/** Zooms by `k` around a screen point. */
export function zoomAt(cam, k, sx, sy) {
  const z = clampZoom(cam.w, cam.h, cam.zoom * k)
  const g = (z - cam.zoom) / cam.zoom
  return clampCamera({ ...cam, zoom: z, ox: cam.ox - (sx - cam.ox) * g, oy: cam.oy - (sy - cam.oy) * g })
}

/* ---------- Sprites ---------- */

const sprites = new Map()
/**
 * An emoji as a ready bitmap (cached). Sizes snap to a few steps, so zooming
 * does not make a new canvas every frame (Safari on iPhone caps the memory
 * all canvases may use, and then draws nothing at all).
 */
export function sprite(emoji, px) {
  const step = Math.max(8, Math.min(192, Math.round(2 ** (Math.round(Math.log2(Math.max(8, px)) * 3) / 3))))
  const key = `${emoji}:${step}`
  let canvas = sprites.get(key)
  if (!canvas) {
    if (sprites.size > 160) {
      for (const old of sprites.values()) old.width = old.height = 0
      sprites.clear()
    }
    canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.ceil(step * 1.3)
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.font = `${step}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(emoji, canvas.width / 2, canvas.height / 2 + step * 0.06)
    }
    sprites.set(key, canvas)
  }
  return canvas
}
/** Draws an emoji standing with its feet at (x, y). */
function stand(ctx, emoji, x, y, px, flip = false) {
  const s = sprite(emoji, px)
  if (!s.width) return
  // The bitmap is drawn at the exact size asked for.
  const w = Math.ceil(Math.max(4, px) * 1.3)
  ctx.save()
  ctx.translate(x, y - w * 0.42)
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(s, -w / 2, -w / 2, w, w)
  ctx.restore()
}

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1, 7), 16)
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)))
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
}

/** A diamond path at a tile (screen space), `inset` 0–1 of its size. */
function diamond(ctx, cam, c, r, inset = 0, lift = 0) {
  const k = 0.5 - inset / 2
  const p = (x, y) => toScreen(cam, x, y)
  const n = p(c + 0.5 - k, r + 0.5 - k)
  const e = p(c + 0.5 + k, r + 0.5 - k)
  const s = p(c + 0.5 + k, r + 0.5 + k)
  const w = p(c + 0.5 - k, r + 0.5 + k)
  ctx.beginPath()
  ctx.moveTo(n.sx, n.sy - lift)
  ctx.lineTo(e.sx, e.sy - lift)
  ctx.lineTo(s.sx, s.sy - lift)
  ctx.lineTo(w.sx, w.sy - lift)
  ctx.closePath()
}

/** An isometric box on a tile: `size` of the tile, `h` high (screen px), three shaded faces. */
function box(ctx, cam, x, y, size, h, color) {
  const k = size / 2
  const p = (dx, dy) => toScreen(cam, x + dx, y + dy)
  const n = p(-k, -k)
  const e = p(k, -k)
  const s = p(k, k)
  const w = p(-k, k)
  // left face
  ctx.fillStyle = shade(color, 0.78)
  ctx.beginPath()
  ctx.moveTo(w.sx, w.sy)
  ctx.lineTo(s.sx, s.sy)
  ctx.lineTo(s.sx, s.sy - h)
  ctx.lineTo(w.sx, w.sy - h)
  ctx.fill()
  // right face
  ctx.fillStyle = shade(color, 0.62)
  ctx.beginPath()
  ctx.moveTo(s.sx, s.sy)
  ctx.lineTo(e.sx, e.sy)
  ctx.lineTo(e.sx, e.sy - h)
  ctx.lineTo(s.sx, s.sy - h)
  ctx.fill()
  // top
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(n.sx, n.sy - h)
  ctx.lineTo(e.sx, e.sy - h)
  ctx.lineTo(s.sx, s.sy - h)
  ctx.lineTo(w.sx, w.sy - h)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#1b214755'
  ctx.lineWidth = 1
  ctx.stroke()
  const top = toScreen(cam, x, y)
  return { sx: top.sx, sy: top.sy - h }
}

/* ---------- The ground, drawn once per camera zoom ---------- */

/**
 * The board's ground (grass, path, water, slab) for a camera, on its own
 * canvas in device pixels; redrawn only when the zoom changes.
 */
let groundCanvas = null
/** Safari on iPhone refuses canvases past about 16 million pixels. */
const GROUND_MAX = 3000
export function drawGround(map, cam, dpr) {
  const bw = BOARD.right - BOARD.left
  const bh = BOARD.bottom - BOARD.top
  const z = Math.min(cam.zoom * dpr, GROUND_MAX / bw, GROUND_MAX / bh)
  const w = Math.max(1, Math.ceil(bw * z))
  const h = Math.max(1, Math.ceil(bh * z))
  // One canvas, reused: a new one per zoom fills Safari's canvas memory.
  const canvas = groundCanvas ?? (groundCanvas = document.createElement('canvas'))
  canvas.width = w
  canvas.height = h
  canvas.scale = z
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  // A camera whose origin is the canvas' top-left corner.
  const local = { zoom: z, ox: -BOARD.left * z, oy: -BOARD.top * z }
  const { theme } = map
  const path = pathCells(map)
  const water = waterCells(map)

  // A low wall all around, like an arena's.
  const nw = toScreen(local, 0, 0)
  const far = toScreen(local, COLS, ROWS)
  const rim = TW * 0.12 * z
  ctx.fillStyle = shade(theme.grass, 0.38)
  ctx.beginPath()
  ctx.roundRect?.(nw.sx - rim, nw.sy - rim, far.sx - nw.sx + rim * 2, far.sy - nw.sy + rim + SLAB * z, rim * 1.5)
  ctx.fill()

  // The slab under the front edge.
  const slab = SLAB * z
  const corner = (x, y) => toScreen(local, x, y)
  const sw = corner(0, ROWS)
  const ss = corner(COLS, ROWS)
  const se = corner(COLS, 0)
  ctx.fillStyle = shade(theme.grass, 0.55)
  ctx.beginPath()
  ctx.moveTo(sw.sx, sw.sy)
  ctx.lineTo(ss.sx, ss.sy)
  ctx.lineTo(ss.sx, ss.sy + slab)
  ctx.lineTo(sw.sx, sw.sy + slab)
  ctx.fill()
  ctx.fillStyle = shade(theme.grass, 0.42)
  ctx.beginPath()
  ctx.moveTo(ss.sx, ss.sy)
  ctx.lineTo(se.sx, se.sy)
  ctx.lineTo(se.sx, se.sy + slab)
  ctx.lineTo(ss.sx, ss.sy + slab)
  ctx.fill()

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const key = `${c},${r}`
      if (water.has(key)) {
        diamond(ctx, local, c, r)
        ctx.fillStyle = theme.water
        ctx.fill()
        diamond(ctx, local, c, r, 0.45)
        ctx.fillStyle = '#ffffff30'
        ctx.fill()
        continue
      }
      diamond(ctx, local, c, r)
      ctx.fillStyle = path.has(key) ? theme.edge : (c + r) % 2 ? theme.grass : theme.grass2
      ctx.fill()
      if (path.has(key)) {
        diamond(ctx, local, c, r, 0.12)
        ctx.fillStyle = theme.path
        ctx.fill()
      }
      // a soft grid line
      diamond(ctx, local, c, r)
      ctx.strokeStyle = '#00000014'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }
  // Pebbles on the path, so it reads as a trail.
  ctx.fillStyle = '#00000022'
  for (const key of path) {
    const [c, r] = key.split(',').map(Number)
    const p = toScreen(local, c + 0.3, r + 0.6)
    const q = toScreen(local, c + 0.68, r + 0.35)
    ctx.beginPath()
    ctx.ellipse(p.sx, p.sy, 2.2 * z, 1.2 * z, 0, 0, Math.PI * 2)
    ctx.ellipse(q.sx, q.sy, 1.8 * z, 1 * z, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  return canvas
}

/* ---------- A frame ---------- */

const flyHeight = (tile) => tile * 0.55

/**
 * One frame. `view`: { cam (CSS-pixel camera), dpr, ground (from
 * drawGround), groundZoom, build (tower type being placed), selected (tower
 * id), aim (rain being aimed), t (real seconds), decor (decorCells) }.
 */
export function drawFrame(ctx, state, view) {
  const { dpr } = view
  // Everything below in device pixels.
  const cam = { zoom: view.cam.zoom * dpr, ox: view.cam.ox * dpr, oy: view.cam.oy * dpr }
  const tile = TW * cam.zoom
  // A boss arriving shakes the arena.
  const boss = state.fx.find((f) => f.kind === 'boss')
  if (boss && boss.ttl > boss.max - 0.6) {
    const k = (boss.ttl - (boss.max - 0.6)) / 0.6
    cam.ox += (Math.random() - 0.5) * tile * 0.18 * k
    cam.oy += (Math.random() - 0.5) * tile * 0.18 * k
  }
  ctx.fillStyle = state.map.theme.sky ?? '#1b2147'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (view.ground) {
    // Drawn at the camera's zoom, even while a newer ground is pending.
    const k = cam.zoom / (view.ground.scale || cam.zoom)
    ctx.drawImage(view.ground, cam.ox + BOARD.left * cam.zoom, cam.oy + BOARD.top * cam.zoom, view.ground.width * k, view.ground.height * k)
  }

  // Where the tower being placed may go.
  if (view.build) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!canBuildAt(state, c, r, view.build)) continue
        diamond(ctx, cam, c, r, 0.12)
        ctx.fillStyle = '#ffffff70'
        ctx.fill()
        ctx.strokeStyle = '#ffffffd0'
        ctx.lineWidth = Math.max(1, cam.zoom * 1.5)
        ctx.stroke()
      }
    }
  }

  // Between waves: arrows run along the paths, and the next wave waits at the hole.
  if (state.phase !== 'wave' || state.queue.length === 0) {
    const quiet = state.phase === 'ready' || state.phase === 'break'
    if (quiet) drawArrows(ctx, cam, state, tile, view)
    if (quiet && view.next?.length) drawPreview(ctx, cam, state, tile, view.next)
  }

  // Burning ground.
  for (const f of state.fires) {
    const p = toScreen(cam, f.x, f.y)
    ctx.fillStyle = `rgba(255, 110, 40, ${0.25 + 0.1 * Math.sin(view.t * 20)})`
    ctx.beginPath()
    ctx.ellipse(p.sx, p.sy, ...flat(f.r, tile), 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // The selected tower's reach (an ellipse on the ground).
  if (view.allRanges) {
    for (const t of state.towers) {
      const spec = TOWER.get(t.type)
      ring(ctx, cam, t.x, t.y, towerStats(state, t).range, tile, `${spec.color}22`, `${spec.color}aa`)
    }
  }
  const selected = state.towers.find((t) => t.id === view.selected)
  if (selected) {
    ring(ctx, cam, selected.x, selected.y, towerStats(state, selected).range, tile, '#ffffff30', '#ffffffc0')
    // What the next level would reach (dashed).
    if (selected.level < 4) {
      const next = towerStats(state, { ...selected, level: selected.level + 1 }).range
      ctx.setLineDash([tile * 0.12, tile * 0.1])
      ring(ctx, cam, selected.x, selected.y, next, tile, 'rgba(0,0,0,0)', '#ffc934')
      ctx.setLineDash([])
    }
  }
  // The tower being placed, under the finger, with its reach.
  if (view.build && view.ghost) {
    const g = view.ghost
    const spec = TOWER.get(view.build)
    const ok = canBuildAt(state, g.c, g.r, view.build)
    const range = towerStats(state, { type: view.build, level: 1, aura: 0, haste: 0, branch: null }).range
    ring(ctx, cam, g.c + 0.5, g.r + 0.5, range, tile, ok ? '#2ed47a33' : '#ff5a5f33', ok ? '#2ed47a' : '#ff5a5f')
    // Path tiles in reach light up.
    if (ok) {
      ctx.fillStyle = '#ffffff55'
      for (const key of state.pathSet) {
        const [c, r] = key.split(',').map(Number)
        if (Math.hypot(c - g.c, r - g.r) <= range) {
          diamond(ctx, cam, c, r, 0.3)
          ctx.fill()
        }
      }
    }
    const p = toScreen(cam, g.c + 0.5, g.r + 0.5)
    ctx.globalAlpha = 0.75
    stand(ctx, view.skins?.[spec.id] ?? spec.icon, p.sx, p.sy - tile * 0.12, tile * 0.55)
    ctx.globalAlpha = 1
  }

  // Things standing on the board, back to front.
  const things = []
  for (const d of view.decor) things.push({ depth: d.r + 0.6, kind: 'decor', d })
  for (const t of state.towers) things.push({ depth: t.y + (TOWER.get(t.type).onPath ? -0.5 : 0), kind: 'tower', t })
  for (const e of state.enemies) if (!e.flying) things.push({ depth: e.y, kind: 'enemy', e })
  for (const points of state.map.paths) {
    const end = points[points.length - 1]
    things.push({ depth: Math.min(end[1], ROWS - 1) + 0.7, kind: 'house', c: end[0], r: Math.min(end[1], ROWS - 1) })
    const [c0, r0] = points[0]
    const [c1, r1] = points[1]
    const hx = Math.min(COLS - 0.5, Math.max(0.5, c0 + 0.5 + Math.sign(c1 - c0)))
    const hy = Math.min(ROWS - 0.5, Math.max(0.5, r0 + 0.5 + Math.sign(r1 - r0)))
    things.push({ depth: hy - 0.6, kind: 'hole', x: hx, y: hy })
  }
  things.sort((a, b) => a.depth - b.depth)
  for (const it of things) {
    if (it.kind === 'decor') {
      const p = toScreen(cam, it.d.c + 0.5, it.d.r + 0.5)
      stand(ctx, it.d.icon, p.sx, p.sy + tile * 0.08, tile * 0.55)
    } else if (it.kind === 'hole') {
      const p = toScreen(cam, it.x, it.y)
      ctx.fillStyle = '#1b2147aa'
      ctx.beginPath()
      ctx.ellipse(p.sx, p.sy, tile * 0.28, tile * 0.2, 0, 0, Math.PI * 2)
      ctx.fill()
    } else if (it.kind === 'house') {
      const p = toScreen(cam, it.c + 0.5, it.r + 0.5)
      stand(ctx, '🏠', p.sx, p.sy + tile * 0.12, tile * 0.85)
    } else if (it.kind === 'tower') drawTower(ctx, cam, state, it.t, tile, view)
    else drawEnemy(ctx, cam, state, it.e, tile, view)
  }
  // Flyers above everything.
  for (const e of state.enemies) if (e.flying) drawEnemy(ctx, cam, state, e, tile, view)

  drawEffects(ctx, cam, state, tile, view)

  if (view.aim) {
    ctx.strokeStyle = '#ffffff'
    ctx.setLineDash([8, 8])
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, ctx.canvas.width - 8, ctx.canvas.height - 8)
    ctx.setLineDash([])
  }
}

function ring(ctx, cam, x, y, radius, tile, fill, stroke) {
  const p = toScreen(cam, x, y)
  ctx.fillStyle = fill
  ctx.strokeStyle = stroke
  ctx.lineWidth = Math.max(1.5, tile * 0.03)
  ctx.beginPath()
  ctx.ellipse(p.sx, p.sy, ...flat(radius, tile), 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
}

function drawTower(ctx, cam, state, t, tile, view) {
  const spec = TOWER.get(t.type)
  if (spec.onPath) {
    // A puddle on the path, no pedestal.
    const p = toScreen(cam, t.x, t.y)
    ctx.fillStyle = '#f0a92ecc'
    ctx.beginPath()
    ctx.ellipse(p.sx, p.sy, tile * 0.34, tile * 0.17, 0, 0, Math.PI * 2)
    ctx.fill()
    if (t.id === view.selected) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    stand(ctx, view.skins?.[spec.id] ?? spec.icon, p.sx, p.sy + tile * 0.05, tile * 0.3)
    pips(ctx, p.sx, p.sy + tile * 0.12, t.level, tile, t.branch)
    return
  }
  const h = tile * (0.12 + 0.06 * t.level)
  const top = box(ctx, cam, t.x, t.y, 0.78, h, t.id === view.selected ? '#ffffff' : spec.color)
  const s = towerStats(state, t)
  const recoil = t.cd > s.rate - 0.08 ? 0.9 : 1
  const bob = spec.id === 'rooster' || spec.id === 'gold' ? Math.sin(view.t * 3 + t.id) * tile * 0.02 : 0
  // Level 4 glows.
  if (t.level === 4) {
    ctx.fillStyle = t.branch === 'b' ? '#b9a3ff55' : '#ffc93455'
    ctx.beginPath()
    ctx.ellipse(top.sx, top.sy - tile * 0.16, tile * (0.34 + Math.sin(view.t * 4 + t.id) * 0.03), tile * 0.3, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  stand(ctx, view.skins?.[spec.id] ?? spec.icon, top.sx, top.sy + tile * 0.08 + bob, tile * 0.5 * recoil)
  pips(ctx, top.sx, top.sy + h * 0.5 + tile * 0.06, t.level, tile, t.branch)
  if (t.aura > 0) stand(ctx, '✨', top.sx + tile * 0.26, top.sy - tile * 0.1, tile * 0.2)
  if (t.haste > 0) stand(ctx, '⏩', top.sx - tile * 0.26, top.sy - tile * 0.1, tile * 0.18)
  // The sunflower's beam.
  if (t.type === 'sun' && t.beam && t.beam.hp > 0) {
    const e = toScreen(cam, t.beam.x, t.beam.y)
    const ey = e.sy - (t.beam.flying ? flyHeight(tile) : tile * 0.2)
    ctx.strokeStyle = `rgba(255, ${200 - t.heat * 30}, 40, 0.85)`
    ctx.lineWidth = Math.max(2, tile * (0.04 + t.heat * 0.02))
    ctx.beginPath()
    ctx.moveTo(top.sx, top.sy - tile * 0.2)
    ctx.lineTo(e.sx, ey)
    ctx.stroke()
  }
}

function pips(ctx, x, y, level, tile, branch = null) {
  for (let i = 0; i < level; i++) {
    ctx.fillStyle = level === 4 ? (branch === 'b' ? '#b9a3ff' : '#ffc934') : '#ffffff'
    ctx.strokeStyle = '#1b2147'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(x + (i - (level - 1) / 2) * tile * 0.11, y, tile * 0.04, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
}

function drawEnemy(ctx, cam, state, e, tile, view) {
  const spec = ENEMY.get(e.type)
  const size = tile * (spec.boss ? 0.85 : (spec.size ?? 0.55))
  const p = toScreen(cam, e.x, e.y)
  const lift = e.flying ? flyHeight(tile) + Math.sin(view.t * 6 + e.id) * tile * 0.05 : Math.abs(Math.sin(view.t * 9 + e.id)) * tile * 0.04
  // shadow on the ground
  ctx.fillStyle = e.flying ? '#00000022' : '#00000035'
  ctx.beginPath()
  ctx.ellipse(p.sx, p.sy, size * 0.34, size * 0.14, 0, 0, Math.PI * 2)
  ctx.fill()
  const hiddenNow = e.hidden && !e.seen
  // Hit: a white flash and a little squash.
  const struck = state.t - e.hitAt < 0.09
  if (struck) {
    ctx.fillStyle = '#ffffffaa'
    ctx.beginPath()
    ctx.ellipse(p.sx, p.sy - lift - size * 0.38, size * 0.48, size * 0.44, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (hiddenNow) ctx.globalAlpha = 0.35
  stand(ctx, spec.icon, p.sx, p.sy - lift + size * 0.1, size * (struck ? 1.08 : 1), e.dir > 0)
  ctx.globalAlpha = 1
  const headY = p.sy - lift - size * 0.95
  if (spec.crown) stand(ctx, '👑', p.sx, headY + size * 0.12, size * 0.42)
  if (e.slowUntil > state.t) {
    ctx.fillStyle = '#9ad8f555'
    ctx.beginPath()
    ctx.ellipse(p.sx, p.sy - lift - size * 0.4, size * 0.45, size * 0.45, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (e.poison) stand(ctx, '🫧', p.sx + size * 0.35, headY + size * 0.4, size * 0.3)
  if (e.hp < e.max) {
    const w = Math.max(tile * 0.4, size * 0.9)
    const h = Math.max(3, tile * 0.06)
    ctx.fillStyle = '#1b2147'
    ctx.fillRect(p.sx - w / 2 - 1, headY - 1, w + 2, h + 2)
    ctx.fillStyle = e.hp / e.max > 0.5 ? '#2ed47a' : e.hp / e.max > 0.25 ? '#ffc934' : '#ff5a5f'
    ctx.fillRect(p.sx - w / 2, headY, (w * Math.max(0, e.hp)) / e.max, h)
  }
}

function drawEffects(ctx, cam, state, tile, view) {
  const lifted = (x, y, h) => {
    const p = toScreen(cam, x, y)
    return { x: p.sx, y: p.sy - h }
  }
  for (const f of state.fx) {
    const k = f.ttl / f.max
    if (f.kind === 'shot' || f.kind === 'snipe' || f.kind === 'bee') {
      const a = lifted(f.x0, f.y0, tile * 0.5)
      const b = lifted(f.x, f.y, tile * 0.25)
      const u = 1 - k
      const x = a.x + (b.x - a.x) * u
      const y = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * tile * 0.25
      if (f.kind === 'snipe') {
        ctx.strokeStyle = `rgba(255, 255, 255, ${k})`
        ctx.lineWidth = Math.max(1.5, tile * 0.025)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      } else if (f.kind === 'bee') stand(ctx, '🐝', x, y, tile * 0.2)
      else {
        ctx.fillStyle = f.color
        ctx.strokeStyle = '#1b2147'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(x, y, tile * 0.07, tile * 0.09, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
    } else if (f.kind === 'mortar') {
      const a = lifted(f.x0, f.y0, tile * 0.5)
      const b = lifted(f.x, f.y, 0)
      const u = 1 - k
      const x = a.x + (b.x - a.x) * u
      const y = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * tile * 1.6
      ctx.fillStyle = '#3b2a1a'
      ctx.beginPath()
      ctx.arc(x, y, tile * 0.08, 0, Math.PI * 2)
      ctx.fill()
      ring(ctx, cam, f.x, f.y, 0.4 + u * 0.6, tile, `rgba(255, 90, 95, ${0.15 * u})`, `rgba(255, 90, 95, ${0.6 * u})`)
    } else if (f.kind === 'boom') {
      ring(ctx, cam, f.x, f.y, f.r * (1.2 - k * 0.4), tile, `rgba(255, 201, 52, ${0.5 * k})`, `rgba(255, 140, 40, ${0.7 * k})`)
      const p = lifted(f.x, f.y, tile * 0.2)
      stand(ctx, f.big ? '💥' : '🍿', p.x, p.y + tile * 0.2, tile * (f.big ? 0.5 : 0.35))
    } else if (f.kind === 'kick') {
      ring(ctx, cam, f.x, f.y, f.r * (1 - k * 0.5), tile, 'rgba(255,255,255,0)', `rgba(255, 255, 255, ${k})`)
    } else if (f.kind === 'zap') {
      ctx.strokeStyle = `rgba(185, 163, 255, ${k})`
      ctx.lineWidth = Math.max(2, tile * 0.05)
      ctx.beginPath()
      f.pts.forEach((pt, i) => {
        const p = lifted(pt.x, pt.y, i ? tile * 0.25 : tile * 0.5)
        const j = i ? (Math.random() - 0.5) * tile * 0.12 : 0
        ;(i ? ctx.lineTo : ctx.moveTo).call(ctx, p.x + j, p.y + j)
      })
      ctx.stroke()
    } else if (f.kind === 'bite') {
      const p = lifted(f.x, f.y, tile * 0.55)
      stand(ctx, '💢', p.x, p.y, tile * 0.26 * (1 + (1 - k) * 0.5))
    } else if (f.kind === 'pop') {
      const p = lifted(f.x, f.y, tile * (0.5 + (1 - k) * 0.5))
      ctx.globalAlpha = k
      ctx.font = `900 ${Math.round(tile * 0.24)}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffc934'
      ctx.strokeStyle = '#1b2147'
      ctx.lineWidth = 3
      ctx.strokeText(f.text, p.x, p.y)
      ctx.fillText(f.text, p.x, p.y)
      ctx.globalAlpha = 1
    } else if (f.kind === 'num') {
      const p = lifted(f.x + ((f.x * 7.3) % 0.3) - 0.15, f.y, tile * (0.75 + (1 - k) * 0.45))
      const size = Math.round(tile * (f.crit ? 0.34 : 0.22) * (k > 0.8 ? 1 + (k - 0.8) * 2 : 1))
      ctx.globalAlpha = Math.min(1, k * 2)
      ctx.font = `900 ${size}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = f.crit ? '#ffc934' : '#ffffff'
      ctx.strokeStyle = f.crit ? '#b8401a' : '#1b2147'
      ctx.lineWidth = Math.max(2, tile * 0.05)
      const text = f.crit ? `${f.text}!` : f.text
      ctx.strokeText(text, p.x, p.y)
      ctx.fillText(text, p.x, p.y)
      ctx.globalAlpha = 1
    } else if (f.kind === 'coin') {
      // From the enemy up to the gold counter, above the board.
      const a = lifted(f.x, f.y, tile * 0.4)
      const u = 1 - k
      const e = u * u
      const tx = ctx.canvas.width * 0.5
      const x = a.x + (tx - a.x) * e
      const y = a.y + (-tile * 0.4 - a.y) * e - Math.sin(u * Math.PI) * tile * 0.6
      stand(ctx, '🪙', x, y, tile * 0.22 * (1 - e * 0.4))
    } else if (f.kind === 'levelup') {
      const p = toScreen(cam, f.x, f.y)
      ring(ctx, cam, f.x, f.y, 0.3 + (1 - k) * (f.big ? 1.2 : 0.6), tile, 'rgba(0,0,0,0)', `rgba(255, 201, 52, ${k})`)
      for (let i = 0; i < (f.big ? 6 : 3); i++) {
        const a = (i / (f.big ? 6 : 3)) * Math.PI * 2 + (1 - k) * 2
        stand(ctx, '✨', p.sx + Math.cos(a) * tile * 0.45 * (1 - k * 0.5), p.sy - tile * 0.4 - (1 - k) * tile * 0.5, tile * 0.18)
      }
    } else if (f.kind === 'combo' || f.kind === 'gain') {
      const big = f.kind === 'combo'
      ctx.globalAlpha = Math.min(1, k * 3)
      const pop = k > 0.85 ? 1 + (k - 0.85) * 3 : 1
      ctx.font = `900 ${Math.round(tile * (big ? 0.42 : 0.3) * pop)}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = big ? '#ff8a3d' : '#ffc934'
      ctx.strokeStyle = '#1b2147'
      ctx.lineWidth = Math.max(3, tile * 0.07)
      const y = ctx.canvas.height * (big ? 0.2 : 0.12) - (1 - k) * tile * 0.5
      ctx.strokeText(f.text, ctx.canvas.width / 2, y)
      ctx.fillText(f.text, ctx.canvas.width / 2, y)
      ctx.globalAlpha = 1
    } else if (f.kind === 'boss') {
      const u = 1 - k
      ctx.fillStyle = `rgba(20, 10, 40, ${0.45 * Math.min(1, k * 2)})`
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      const slide = u < 0.15 ? (0.15 - u) / 0.15 : 0
      const x = ctx.canvas.width / 2 - slide * ctx.canvas.width
      const y = ctx.canvas.height * 0.4
      ctx.fillStyle = '#ff5a5f'
      ctx.fillRect(x - ctx.canvas.width / 2, y - tile * 0.55, ctx.canvas.width, tile * 1.1)
      ctx.font = `900 ${Math.round(tile * 0.5)}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff'
      ctx.fillText(`${f.icon} BOSS : ${f.text}`, x, y)
      ctx.textBaseline = 'alphabetic'
    } else if (f.kind === 'heal') {
      const p = lifted(f.x, f.y, tile * (0.7 + (1 - k) * 0.3))
      stand(ctx, '💚', p.x, p.y, tile * 0.22)
    } else if (f.kind === 'rain') {
      ring(ctx, cam, f.x, f.y, f.r, tile, `rgba(255, 255, 255, ${0.35 * k})`, `rgba(255, 255, 255, ${0.8 * k})`)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        const p = lifted(f.x + Math.cos(a) * f.r * 0.6, f.y + Math.sin(a) * f.r * 0.6, tile * 1.5 * k)
        stand(ctx, '🥚', p.x, p.y, tile * 0.26)
      }
    } else if (f.kind === 'leak') {
      ctx.fillStyle = `rgba(255, 90, 95, ${0.22 * k})`
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    } else if (f.kind === 'stolen') {
      ctx.globalAlpha = k
      ctx.font = `900 ${Math.round(tile * 0.4)}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ff5a5f'
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 4
      const y = ctx.canvas.height * (0.3 - (1 - k) * 0.08)
      ctx.strokeText(`🦝 ${f.text}`, ctx.canvas.width / 2, y)
      ctx.fillText(`🦝 ${f.text}`, ctx.canvas.width / 2, y)
      ctx.globalAlpha = 1
    } else if (f.kind === 'cluck') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${k})`
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, (1 - k) * ctx.canvas.width * 0.6, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
}

/** Little chevrons running from the hole to the hen house. */
function drawArrows(ctx, cam, state, tile, view) {
  ctx.fillStyle = '#ffffffb0'
  for (const path of state.paths) {
    for (let d = (view.t * 1.2) % 1; d < path.total; d += 1) {
      const a = pointAt(path, d)
      const b = pointAt(path, d + 0.1)
      const p = toScreen(cam, a.x, a.y)
      const q = toScreen(cam, b.x, b.y)
      const ang = Math.atan2(q.sy - p.sy, q.sx - p.sx)
      const fade = Math.min(1, d / 0.8, (path.total - d) / 0.8)
      ctx.globalAlpha = Math.max(0, fade) * 0.85
      ctx.save()
      ctx.translate(p.sx, p.sy)
      ctx.rotate(ang)
      const w = tile * 0.13
      ctx.beginPath()
      ctx.moveTo(w, 0)
      ctx.lineTo(-w * 0.6, -w * 0.8)
      ctx.lineTo(-w * 0.2, 0)
      ctx.lineTo(-w * 0.6, w * 0.8)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.globalAlpha = 1
}

/** The next wave's enemies, as a bubble by the entrance. */
function drawPreview(ctx, cam, state, tile, groups) {
  const start = state.paths[0].pts[1] ?? state.paths[0].pts[0]
  const p = toScreen(cam, start.x, start.y)
  const items = groups.slice(0, 4)
  const w = tile * (0.2 + items.length * 0.62)
  const h = tile * 0.5
  const x = Math.min(ctx.canvas.width - w - 4, Math.max(4, p.sx - w / 2))
  const y = Math.max(4, p.sy - tile * 1.3)
  ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(Date.now() / 600))
  ctx.fillStyle = '#1b2147dd'
  ctx.beginPath()
  ctx.roundRect?.(x, y, w, h, h / 2)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.font = `900 ${Math.round(tile * 0.2)}px Nunito, system-ui, sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  items.forEach((g, i) => {
    const cx = x + tile * (0.32 + i * 0.62)
    stand(ctx, ENEMY.get(g.type).icon, cx, y + h * 0.82, tile * 0.3)
    ctx.fillStyle = '#fff'
    ctx.fillText(`×${g.count}`, cx + tile * 0.14, y + h * 0.55)
  })
  ctx.textBaseline = 'alphabetic'
}

/** The decorations of a map (cached per map). */
const decorCache = new Map()
export function decorOf(map) {
  if (!decorCache.has(map.id)) decorCache.set(map.id, decorCells(map))
  return decorCache.get(map.id)
}

/** The tower under a screen point, by its pedestal's top (they stand up, so taps land above their tile). */
export function towerAtScreen(state, cam, sx, sy) {
  const tile = TW * cam.zoom
  let best = null
  for (const t of state.towers) {
    const p = toScreen(cam, t.x, t.y)
    const h = TOWER.get(t.type).onPath ? 0 : tile * (0.12 + 0.06 * t.level) + tile * 0.25
    const d = Math.hypot(sx - p.sx, (sy - (p.sy - h * 0.6)) * 0.8)
    if (d < tile * 0.42 && (!best || d < best.d)) best = { t, d }
  }
  return best?.t ?? null
}

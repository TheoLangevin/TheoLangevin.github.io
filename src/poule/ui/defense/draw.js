import { COLS, ENEMIES, ROWS, TOWERS } from '../../config/defense.js'
import { canBuildAt, decorCells, pathCells, towerStats } from '../../domain/defense/engine.js'

/**
 * Drawing « Défends la ferme » on a canvas: the board once per map (grass,
 * path, decorations, hen house), then each frame the towers, enemies and
 * effects. Emojis are drawn once into small bitmaps and reused.
 */

const ENEMY = new Map(ENEMIES.map((e) => [e.id, e]))
const TOWER = new Map(TOWERS.map((t) => [t.id, t]))
const sprites = new Map()

/** An emoji as a ready bitmap of `px` pixels (cached). */
export function sprite(emoji, px) {
  const key = `${emoji}:${px}`
  let canvas = sprites.get(key)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.ceil(px * 1.25)
    const ctx = canvas.getContext('2d')
    ctx.font = `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, canvas.width / 2, canvas.height / 2 + px * 0.06)
    sprites.set(key, canvas)
  }
  return canvas
}

function blit(ctx, emoji, x, y, px, flip = false) {
  const s = sprite(emoji, Math.round(px))
  if (flip) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-1, 1)
    ctx.drawImage(s, -s.width / 2, -s.height / 2)
    ctx.restore()
  } else ctx.drawImage(s, x - s.width / 2, y - s.height / 2)
}

/** The board of a map, drawn once at `tile` pixels per tile (device pixels). */
export function drawBoard(map, tile) {
  const canvas = document.createElement('canvas')
  canvas.width = COLS * tile
  canvas.height = ROWS * tile
  const ctx = canvas.getContext('2d')
  const { theme } = map
  const path = pathCells(map)
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      ctx.fillStyle = (c + r) % 2 ? theme.grass : theme.grass2
      ctx.fillRect(c * tile, r * tile, tile, tile)
    }
  }
  // The path: a rounded band along its segments.
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [width, color] of [
    [0.86, theme.edge],
    [0.72, theme.path],
  ]) {
    ctx.strokeStyle = color
    ctx.lineWidth = tile * width
    for (const points of map.paths) {
      ctx.beginPath()
      points.forEach(([c, r], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, (c + 0.5) * tile, (r + 0.5) * tile))
      ctx.stroke()
    }
  }
  // Little footprints on the path.
  ctx.fillStyle = '#0000001a'
  for (const key of path) {
    const [c, r] = key.split(',').map(Number)
    ctx.beginPath()
    ctx.arc((c + 0.35) * tile, (r + 0.4) * tile, tile * 0.04, 0, Math.PI * 2)
    ctx.arc((c + 0.62) * tile, (r + 0.6) * tile, tile * 0.04, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const d of decorCells(map)) blit(ctx, d.icon, (d.c + 0.5) * tile, (d.r + 0.5) * tile, tile * 0.62)
  // Entrances and the hen house.
  for (const points of map.paths) {
    const [c0, r0] = points[0]
    const [c1, r1] = points[1]
    const ex = Math.min(COLS - 0.5, Math.max(0.5, c0 + 0.5 + (c1 - c0) * 0.9))
    const ey = Math.min(ROWS - 0.5, Math.max(0.5, r0 + 0.5 + (r1 - r0) * 0.9))
    blit(ctx, '🕳️', ex * tile, ey * tile, tile * 0.5)
  }
  const ends = new Set(map.paths.map((p) => p[p.length - 1].join(',')))
  for (const end of ends) {
    const [c, r] = end.split(',').map(Number)
    blit(ctx, '🏠', (c + 0.5) * tile, (Math.min(r, ROWS - 1) + 0.25) * tile, tile * 0.9)
  }
  return canvas
}

/**
 * One frame. `view`: { tile, board (from drawBoard), build (a tower type
 * being placed), selected (tower id), aim (rain being aimed), t (seconds,
 * real time, for wobbles) }.
 */
export function drawFrame(ctx, state, view) {
  const { tile } = view
  ctx.drawImage(view.board, 0, 0)

  // Where the tower being placed may go.
  if (view.build) {
    ctx.fillStyle = '#ffffff40'
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (canBuildAt(state, c, r)) ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4)
  }

  // The selected tower's reach.
  const selected = state.towers.find((t) => t.id === view.selected)
  if (selected) {
    const s = towerStats(state, selected)
    ctx.fillStyle = '#ffffff26'
    ctx.strokeStyle = '#ffffffb0'
    ctx.lineWidth = Math.max(1, tile * 0.03)
    ctx.beginPath()
    ctx.arc(selected.x * tile, selected.y * tile, s.range * tile, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Towers: a round base in their colour, the emoji, level pips.
  for (const t of state.towers) {
    const spec = TOWER.get(t.type)
    const x = t.x * tile
    const y = t.y * tile
    ctx.fillStyle = '#00000033'
    ctx.beginPath()
    ctx.ellipse(x, y + tile * 0.32, tile * 0.36, tile * 0.12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = spec.color
    ctx.strokeStyle = t.id === view.selected ? '#ffffff' : '#1b2147'
    ctx.lineWidth = Math.max(1.5, tile * (t.id === view.selected ? 0.07 : 0.04))
    ctx.beginPath()
    ctx.arc(x, y, tile * 0.38, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    const recoil = t.cd > towerStats(state, t).rate - 0.08 ? 0.92 : 1
    blit(ctx, spec.icon, x, y - tile * 0.02, tile * 0.5 * recoil)
    for (let i = 0; i < t.level; i++) {
      ctx.fillStyle = t.level === 4 ? '#ffc934' : '#ffffff'
      ctx.strokeStyle = '#1b2147'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(x + (i - (t.level - 1) / 2) * tile * 0.15, y + tile * 0.4, tile * 0.055, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    if (t.aura > 0) blit(ctx, '✨', x + tile * 0.3, y - tile * 0.3, tile * 0.22)
  }

  // Enemies: emoji (facing their way), health bar, frost.
  const sorted = [...state.enemies].sort((a, b) => (a.flying === b.flying ? a.y - b.y : a.flying ? 1 : -1))
  for (const e of sorted) {
    const spec = ENEMY.get(e.type)
    const size = tile * (spec.boss ? 0.95 : (spec.size ?? 0.62))
    const x = e.x * tile
    const bob = Math.sin(view.t * 10 + e.id) * tile * 0.03
    const y = e.y * tile + bob - (e.flying ? tile * 0.15 : 0)
    if (!e.flying) {
      ctx.fillStyle = '#00000030'
      ctx.beginPath()
      ctx.ellipse(x, e.y * tile + size * 0.38, size * 0.38, size * 0.12, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    blit(ctx, spec.icon, x, y, size, e.dir > 0)
    if (spec.crown) blit(ctx, '👑', x, y - size * 0.55, size * 0.45)
    if (e.slowUntil > state.t) {
      ctx.fillStyle = '#9ad8f560'
      ctx.beginPath()
      ctx.arc(x, y, size * 0.5, 0, Math.PI * 2)
      ctx.fill()
    }
    if (e.hp < e.max) {
      const w = size * 0.9
      const h = Math.max(3, tile * 0.07)
      ctx.fillStyle = '#1b2147'
      ctx.fillRect(x - w / 2 - 1, y - size * 0.62 - 1, w + 2, h + 2)
      ctx.fillStyle = e.hp / e.max > 0.5 ? '#2ed47a' : e.hp / e.max > 0.25 ? '#ffc934' : '#ff5a5f'
      ctx.fillRect(x - w / 2, y - size * 0.62, (w * Math.max(0, e.hp)) / e.max, h)
    }
  }

  // Effects.
  for (const f of state.fx) {
    const k = f.ttl / f.max
    if (f.kind === 'shot') {
      const px = (f.x0 + (f.x - f.x0) * (1 - k)) * tile
      const py = (f.y0 + (f.y - f.y0) * (1 - k)) * tile
      ctx.fillStyle = f.color
      ctx.strokeStyle = '#1b2147'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(px, py, tile * 0.09, tile * 0.12, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    } else if (f.kind === 'boom') {
      ctx.fillStyle = `rgba(255, 201, 52, ${0.55 * k})`
      ctx.beginPath()
      ctx.arc(f.x * tile, f.y * tile, f.r * tile * (1.2 - k * 0.4), 0, Math.PI * 2)
      ctx.fill()
      blit(ctx, '🍿', f.x * tile, f.y * tile, tile * 0.4)
    } else if (f.kind === 'zap') {
      ctx.strokeStyle = `rgba(185, 163, 255, ${k})`
      ctx.lineWidth = Math.max(2, tile * 0.07)
      ctx.beginPath()
      f.pts.forEach((p, i) => {
        const jx = i ? (Math.random() - 0.5) * tile * 0.15 : 0
        ;(i ? ctx.lineTo : ctx.moveTo).call(ctx, p.x * tile + jx, p.y * tile + jx)
      })
      ctx.stroke()
    } else if (f.kind === 'bite') {
      blit(ctx, '💢', f.x * tile, f.y * tile - tile * 0.3, tile * 0.3 * (1 + (1 - k) * 0.5))
    } else if (f.kind === 'pop') {
      ctx.globalAlpha = k
      ctx.font = `900 ${Math.round(tile * 0.28)}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffc934'
      ctx.strokeStyle = '#1b2147'
      ctx.lineWidth = 3
      const y = (f.y - (1 - k) * 0.6) * tile
      ctx.strokeText(f.text, f.x * tile, y)
      ctx.fillText(f.text, f.x * tile, y)
      ctx.globalAlpha = 1
    } else if (f.kind === 'heal') {
      blit(ctx, '💚', f.x * tile, (f.y - 0.45 - (1 - k) * 0.3) * tile, tile * 0.25)
    } else if (f.kind === 'rain') {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.45 * k})`
      ctx.beginPath()
      ctx.arc(f.x * tile, f.y * tile, f.r * tile, 0, Math.PI * 2)
      ctx.fill()
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        blit(ctx, '🥚', (f.x + Math.cos(a) * f.r * 0.6) * tile, (f.y + Math.sin(a) * f.r * 0.6 - k * 0.8) * tile, tile * 0.3)
      }
    } else if (f.kind === 'leak') {
      ctx.fillStyle = `rgba(255, 90, 95, ${0.25 * k})`
      ctx.fillRect(0, 0, COLS * tile, ROWS * tile)
    } else if (f.kind === 'cluck') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${k})`
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc((COLS / 2) * tile, (ROWS / 2) * tile, (1 - k) * ROWS * tile * 0.6, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  // Aiming the rain.
  if (view.aim) {
    ctx.strokeStyle = '#ffffff'
    ctx.setLineDash([6, 6])
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, COLS * tile - 2, ROWS * tile - 2)
    ctx.setLineDash([])
  }
}

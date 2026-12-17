import { DECORS, HABITATS, KIOSK_SPOTS, KIOSKS, PARK_COLS, PARK_ROWS, PLOTS, RARITIES, speciesById } from '../../config/park.js'
import { happinessOf, moodIcon } from '../../domain/park/park.js'

/**
 * The Poule Park drawn like the defense arena: the map stands upright on the
 * phone, seen from above and a little in front. World: wx = x · TW, wy = y · TH.
 */
export const TW = 64
export const TH = 50
const SLAB = 14

/** Camera fitting the whole park in w × h CSS pixels. */
export function fitPark(w, h) {
  const bw = PARK_COLS * TW + TW * 0.3
  const bh = PARK_ROWS * TH + TW * 0.9 + SLAB
  const zoom = Math.min(w / bw, h / bh)
  return { zoom, ox: (w - PARK_COLS * TW * zoom) / 2, oy: (h - bh * zoom) / 2 + TW * 0.6 * zoom }
}
const P = (cam, x, y) => ({ x: x * TW * cam.zoom + cam.ox, y: y * TH * cam.zoom + cam.oy })
export const toGrid = (cam, sx, sy) => ({ x: (sx - cam.ox) / cam.zoom / TW, y: (sy - cam.oy) / cam.zoom / TH })

/** What a tap at (sx, sy) CSS pixels hits: { kind: 'plot' | 'kiosk', index } or null. */
export function hitAt(cam, sx, sy) {
  const { x, y } = toGrid(cam, sx, sy)
  const plot = PLOTS.findIndex((p) => x >= p.c && x < p.c + p.w && y >= p.r - 0.4 && y < p.r + p.h)
  if (plot >= 0) return { kind: 'plot', index: plot }
  const kiosk = KIOSK_SPOTS.findIndex((k) => Math.abs(x - (k.c + 0.5)) < 0.75 && Math.abs(y - (k.r + 0.5)) < 0.8)
  if (kiosk >= 0) return { kind: 'kiosk', index: kiosk }
  return null
}

const sprites = new Map()
function sprite(emoji, px) {
  const step = Math.max(8, Math.min(192, Math.round(2 ** (Math.round(Math.log2(Math.max(8, px)) * 3) / 3))))
  const key = `${emoji}:${step}`
  let c = sprites.get(key)
  if (!c) {
    if (sprites.size > 150) {
      for (const old of sprites.values()) old.width = old.height = 0
      sprites.clear()
    }
    c = document.createElement('canvas')
    c.width = c.height = Math.ceil(step * 1.3)
    const ctx = c.getContext('2d')
    if (ctx) {
      ctx.font = `${step}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(emoji, c.width / 2, c.height / 2 + step * 0.06)
    }
    sprites.set(key, c)
  }
  return c
}
/** An emoji standing at (x, y) (its feet), `px` tall. */
function stand(ctx, emoji, x, y, px, flip = false) {
  const s = sprite(emoji, px)
  if (!s.width) return
  const w = Math.ceil(px * 1.3)
  ctx.save()
  ctx.translate(x, y - w * 0.42)
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(s, -w / 2, -w / 2, w, w)
  ctx.restore()
}
const shadow = (ctx, x, y, w) => {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.beginPath()
  ctx.ellipse(x, y, w, w * 0.4, 0, 0, Math.PI * 2)
  ctx.fill()
}

const VISITORS = ['🧒', '👩', '👨', '🧓', '👧', '🧑', '👦', '👵']

/**
 * Draws a frame. `park` is coop.park; `t` the time in seconds; `dpr` the
 * pixel ratio; `selected` { kind, index } to outline; `prices` the plot's
 * next price (to show on free plots).
 */
export function drawPark(ctx, park, { cam, dpr, t, selected = null, price = null, visitors = 0 }) {
  const c = { zoom: cam.zoom * dpr, ox: cam.ox * dpr, oy: cam.oy * dpr }
  const tile = TW * c.zoom
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#bfe8ff'
  ctx.fillRect(0, 0, W, H)

  // Ground and its front edge.
  const a = P(c, 0, 0)
  const b = P(c, PARK_COLS, PARK_ROWS)
  ctx.fillStyle = '#3f7a3a'
  ctx.beginPath()
  ctx.roundRect?.(a.x - tile * 0.12, a.y - tile * 0.12, b.x - a.x + tile * 0.24, b.y - a.y + tile * 0.12 + SLAB * c.zoom, tile * 0.18)
  ctx.fill()
  for (let r = 0; r < PARK_ROWS; r++) {
    for (let col = 0; col < PARK_COLS; col++) {
      const p = P(c, col, r)
      ctx.fillStyle = (col + r) % 2 ? '#9edb7a' : '#94d470'
      ctx.fillRect(p.x, p.y, tile + 1, TH * c.zoom + 1)
    }
  }
  // The path up the middle, and the gate.
  const p0 = P(c, 3, 0)
  ctx.fillStyle = '#ecd29a'
  ctx.fillRect(p0.x, p0.y, tile * 2, TH * c.zoom * PARK_ROWS)
  ctx.fillStyle = '#d9bc7c'
  for (let r = 0; r < PARK_ROWS; r++) {
    const q = P(c, 3, r)
    ctx.fillRect(q.x + tile * 0.98, q.y, tile * 0.04, TH * c.zoom * 0.5)
  }
  const gate = P(c, 4, PARK_ROWS)
  stand(ctx, '🎪', gate.x, gate.y + tile * 0.05, tile * 0.8)

  // Things are drawn from back to front.
  const items = []

  PLOTS.forEach((spot, i) => {
    const plot = park.plots[i]
    const tl = P(c, spot.c + 0.08, spot.r + 0.08)
    const br = P(c, spot.c + spot.w - 0.08, spot.r + spot.h - 0.08)
    const w = br.x - tl.x
    const h = br.y - tl.y
    const isSel = selected?.kind === 'plot' && selected.index === i
    if (!plot) {
      ctx.setLineDash([tile * 0.12, tile * 0.08])
      ctx.strokeStyle = isSel ? '#ffffff' : '#ffffffaa'
      ctx.lineWidth = Math.max(2, tile * 0.04)
      ctx.strokeRect(tl.x, tl.y, w, h)
      ctx.setLineDash([])
      ctx.fillStyle = '#ffffff22'
      ctx.fillRect(tl.x, tl.y, w, h)
      ctx.font = `900 ${Math.round(tile * 0.32)}px Nunito, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffffffdd'
      ctx.fillText('＋', tl.x + w / 2, tl.y + h / 2)
      if (price != null) {
        ctx.font = `800 ${Math.round(tile * 0.2)}px Nunito, system-ui, sans-serif`
        ctx.fillText(price === 0 ? 'Gratuit' : `💰 ${Math.round(price)}`, tl.x + w / 2, tl.y + h / 2 + tile * 0.32)
      }
      return
    }
    const species = plot.s ? speciesById(plot.s) : null
    const hab = HABITATS[species?.habitat ?? 'meadow']
    ctx.fillStyle = hab.ground
    ctx.fillRect(tl.x, tl.y, w, h)
    // A few spots of texture.
    ctx.fillStyle = hab.accent
    for (let k = 0; k < 6; k++) {
      const fx = ((k * 37 + i * 13) % 100) / 100
      const fy = ((k * 61 + i * 29) % 100) / 100
      ctx.beginPath()
      ctx.ellipse(tl.x + fx * w, tl.y + fy * h, tile * 0.12, tile * 0.06, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    // Its decorations, at the back and in the corners.
    const spots = [
      [0.18, 0.5],
      [0.85, 0.42],
      [0.5, 0.88],
    ]
    ;(plot.d ?? []).forEach((id, k) => {
      const d = DECORS.find((x) => x.id === id)
      const [fx, fy] = spots[k] ?? spots[0]
      const gx = spot.c + 0.08 + fx * (spot.w - 0.16)
      const gy = spot.r + 0.08 + fy * (spot.h - 0.16)
      items.push({ depth: gy, draw: () => {
        const q = P(c, gx, gy)
        stand(ctx, d.icon, q.x, q.y, tile * (id === 'tree' ? 0.7 : 0.45))
      } })
    })
    // The fence: back and sides now, front with the animals.
    ctx.strokeStyle = isSel ? '#ffffff' : '#8a5a2b'
    ctx.lineWidth = Math.max(3, tile * 0.07)
    ctx.beginPath()
    ctx.moveTo(tl.x, br.y)
    ctx.lineTo(tl.x, tl.y)
    ctx.lineTo(br.x, tl.y)
    ctx.lineTo(br.x, br.y)
    ctx.stroke()
    items.push({ depth: spot.r + spot.h - 0.05, draw: () => fenceFront(ctx, tl, br, tile, isSel, plot.lv) })
    // Its animals wander inside.
    plot.ids.forEach((id, k) => {
      const creature = park.creatures.find((x) => x.id === id)
      if (!creature) return
      const s = speciesById(creature.s)
      const u = t * 0.25 + id * 1.7
      const fx = 0.5 + Math.sin(u) * 0.32 + Math.sin(u * 2.3 + k) * 0.06
      const fy = 0.55 + Math.cos(u * 0.8 + id) * 0.3
      const gx = spot.c + 0.08 + fx * (spot.w - 0.16)
      const gy = spot.r + 0.75 + fy * (spot.h - 0.9)
      const dir = Math.cos(u) * 0.32 + Math.cos(u * 2.3 + k) * 0.14
      const size = tile * (s.rarity === 'legendary' || s.rarity === 'hybrid' ? 0.82 : s.rarity === 'epic' ? 0.72 : 0.6)
      items.push({
        depth: gy,
        draw: () => {
          const q = P(c, gx, gy)
          const hop = Math.abs(Math.sin(t * 4 + id)) * tile * 0.04
          shadow(ctx, q.x, q.y, size * 0.32)
          stand(ctx, s.icon, q.x, q.y - hop, size, dir > 0)
          if (creature.sh && Math.sin(t * 3 + id) > 0.6) stand(ctx, '✨', q.x + size * 0.3, q.y - size * 0.7, size * 0.35)
        },
      })
    })
    // Its sign.
    if (species) {
      const sign = P(c, spot.c + spot.w / 2, spot.r + 0.1)
      items.push({
        depth: spot.r + 0.15,
        draw: () => {
          ctx.font = `800 ${Math.round(tile * 0.17)}px Nunito, system-ui, sans-serif`
          const label = plot.ids.length ? `${moodIcon(happinessOf(park, i).value)} ${species.label}` : species.label
          const tw = ctx.measureText(label).width + tile * 0.2
          ctx.fillStyle = RARITIES[species.rarity].color
          ctx.beginPath()
          ctx.roundRect?.(sign.x - tw / 2, sign.y - tile * 0.02, tw, tile * 0.26, tile * 0.08)
          ctx.fill()
          ctx.fillStyle = '#fff'
          ctx.textAlign = 'center'
          ctx.fillText(label, sign.x, sign.y + tile * 0.17)
        },
      })
    }
  })

  // Kiosks.
  KIOSK_SPOTS.forEach((spot, i) => {
    const k = park.kiosks[i]
    const q = P(c, spot.c + 0.5, spot.r + 0.75)
    const isSel = selected?.kind === 'kiosk' && selected.index === i
    items.push({
      depth: spot.r + 0.75,
      draw: () => {
        if (!k) {
          ctx.strokeStyle = isSel ? '#ffffff' : '#ffffff99'
          ctx.setLineDash([tile * 0.08, tile * 0.06])
          ctx.lineWidth = Math.max(2, tile * 0.035)
          ctx.beginPath()
          ctx.ellipse(q.x, q.y - tile * 0.15, tile * 0.32, tile * 0.22, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.font = `900 ${Math.round(tile * 0.24)}px Nunito, system-ui, sans-serif`
          ctx.textAlign = 'center'
          ctx.fillStyle = '#ffffffcc'
          ctx.fillText('＋', q.x, q.y - tile * 0.07)
          return
        }
        const spec = KIOSKS.find((x) => x.id === k.id)
        shadow(ctx, q.x, q.y, tile * 0.3)
        if (isSel) {
          ctx.strokeStyle = '#fff'
          ctx.lineWidth = Math.max(2, tile * 0.04)
          ctx.beginPath()
          ctx.ellipse(q.x, q.y, tile * 0.42, tile * 0.18, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
        stand(ctx, spec.icon, q.x, q.y, tile * 0.7)
        for (let n = 0; n < k.lv; n++) {
          ctx.fillStyle = '#ffc934'
          ctx.beginPath()
          ctx.arc(q.x - (k.lv - 1) * tile * 0.06 + n * tile * 0.12, q.y + tile * 0.12, tile * 0.04, 0, Math.PI * 2)
          ctx.fill()
        }
      },
    })
  })

  // Visitors stroll up and down the path.
  const n = Math.min(16, Math.ceil(Math.sqrt(visitors) * 1.4))
  for (let i = 0; i < n; i++) {
    const speed = 0.35 + ((i * 7) % 5) * 0.06
    const span = PARK_ROWS + 1
    const raw = (t * speed + i * 2.37) % (span * 2)
    const up = raw < span
    const gy = up ? PARK_ROWS + 0.4 - raw : raw - span - 0.4
    const lane = up ? 3.45 : 4.55
    const gx = lane + Math.sin(t + i) * 0.12
    if (gy < 0 || gy > PARK_ROWS + 0.3) continue
    items.push({
      depth: gy,
      draw: () => {
        const q = P(c, gx, gy)
        const hop = Math.abs(Math.sin(t * 6 + i)) * tile * 0.04
        shadow(ctx, q.x, q.y, tile * 0.12)
        stand(ctx, VISITORS[i % VISITORS.length], q.x, q.y - hop, tile * 0.36, !up)
      },
    })
  }

  items.sort((x, y) => x.depth - y.depth)
  for (const item of items) item.draw()

  // The front edge of the ground.
  ctx.fillStyle = '#2f5e2b'
  ctx.fillRect(a.x, b.y, b.x - a.x, SLAB * c.zoom)
}

function fenceFront(ctx, tl, br, tile, isSel, level) {
  ctx.strokeStyle = isSel ? '#ffffff' : '#8a5a2b'
  ctx.lineWidth = Math.max(3, tile * 0.07)
  ctx.beginPath()
  ctx.moveTo(tl.x, br.y)
  ctx.lineTo(br.x, br.y)
  ctx.stroke()
  // Posts.
  ctx.fillStyle = isSel ? '#ffffff' : '#6b4320'
  const posts = 6
  for (let i = 0; i <= posts; i++) {
    const x = tl.x + ((br.x - tl.x) * i) / posts
    ctx.fillRect(x - tile * 0.035, br.y - tile * 0.22, tile * 0.07, tile * 0.24)
  }
  // Level: a stripe per level on the left post.
  for (let n = 0; n < level; n++) {
    ctx.fillStyle = '#ffc934'
    ctx.fillRect(tl.x - tile * 0.05, br.y - tile * 0.2 + n * tile * 0.07, tile * 0.1, tile * 0.04)
  }
}

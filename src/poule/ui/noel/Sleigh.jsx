import { useEffect, useRef, useState } from 'react'
import { SLEIGH } from '../../config/christmas.js'

/**
 * The sleigh game: the hen drives Santa's sleigh along the bottom; gifts and
 * stars fall (catch them), coal too (dodge it: three and it is over).
 * Drag or move the pointer to steer. Calls onEnd({ gifts, stars }) once.
 */
const KINDS = [
  { id: 'gift', glyph: '🎁', weight: 0.68 },
  { id: 'star', glyph: '⭐', weight: 0.05 },
  { id: 'coal', glyph: '🪨', weight: 0.27 },
]

const pick = (roll) => {
  let acc = 0
  for (const kind of KINDS) {
    acc += kind.weight
    if (roll < acc) return kind
  }
  return KINDS[0]
}

export default function Sleigh({ onEnd }) {
  const canvas = useRef(null)
  const [hud, setHud] = useState({ gifts: 0, stars: 0, lives: SLEIGH.lives, left: SLEIGH.seconds })

  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = el.clientWidth
    const H = el.clientHeight
    el.width = W * dpr
    el.height = H * dpr
    ctx.scale(dpr, dpr)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const state = { x: W / 2, target: W / 2, items: [], pops: [], gifts: 0, stars: 0, lives: SLEIGH.lives, t: 0, spawn: 0, shake: 0, over: false }
    const flakes = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2, v: 20 + Math.random() * 40 }))

    const move = (event) => {
      const rect = el.getBoundingClientRect()
      state.target = Math.max(28, Math.min(W - 28, event.clientX - rect.left))
    }
    const key = (event) => {
      if (event.key === 'ArrowLeft') state.target = Math.max(28, state.target - 40)
      if (event.key === 'ArrowRight') state.target = Math.min(W - 28, state.target + 40)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', move)
    window.addEventListener('keydown', key)

    let last = performance.now()
    let frame = 0
    let hudAt = 0
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      state.t += dt
      const level = state.t / SLEIGH.seconds
      // Spawn: faster and faster.
      state.spawn -= dt
      if (state.spawn <= 0) {
        const kind = pick(Math.random())
        state.items.push({ kind, x: 20 + Math.random() * (W - 40), y: -20, v: 120 + level * 160 + Math.random() * 60, spin: Math.random() * 6 })
        state.spawn = Math.max(0.28, 0.75 - level * 0.45)
      }
      state.x += (state.target - state.x) * Math.min(1, dt * 14)
      const py = H - 48
      for (const it of state.items) {
        it.y += it.v * dt
        it.spin += dt * 2
        if (!it.done && Math.abs(it.y - py) < 26 && Math.abs(it.x - state.x) < 36) {
          it.done = true
          if (it.kind.id === 'coal') {
            state.lives -= 1
            state.shake = 0.3
            state.pops.push({ x: it.x, y: py - 30, text: '−❤️', t: 0, color: '#ff6b6b' })
          } else {
            if (it.kind.id === 'star') state.stars += 1
            else state.gifts += 1
            state.pops.push({ x: it.x, y: py - 30, text: it.kind.id === 'star' ? `+${SLEIGH.perStar}❄️` : `+${SLEIGH.perGift}❄️`, t: 0, color: '#ffffff' })
          }
        }
      }
      state.items = state.items.filter((it) => !it.done && it.y < H + 30)
      state.pops = state.pops.filter((p) => (p.t += dt) < 0.8)
      state.shake = Math.max(0, state.shake - dt)

      // Draw: night sky, snow, a soft hill, the falling things, the sleigh.
      ctx.save()
      if (state.shake && !reduce) ctx.translate((Math.random() - 0.5) * 8, 0)
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#0d1a3d')
      sky.addColorStop(1, '#3a2a6a')
      ctx.fillStyle = sky
      ctx.fillRect(-10, 0, W + 20, H)
      ctx.fillStyle = '#fff6cc'
      ctx.beginPath()
      ctx.arc(W - 46, 46, 20, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffffcc'
      for (const f of flakes) {
        f.y += f.v * dt
        f.x += Math.sin(state.t + f.r) * 10 * dt
        if (f.y > H) f.y = -4
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#eef4fb'
      ctx.beginPath()
      ctx.ellipse(W / 2, H + 40, W * 0.8, 70, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '30px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
      for (const it of state.items) {
        ctx.save()
        ctx.translate(it.x, it.y)
        ctx.rotate(Math.sin(it.spin) * 0.3)
        ctx.fillText(it.kind.glyph, 0, 0)
        ctx.restore()
      }
      ctx.font = '42px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
      ctx.fillText('🛷', state.x, py + 6)
      ctx.font = '28px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
      ctx.fillText('🐔', state.x + 4, py - 16 + Math.sin(state.t * 10) * 1.5)
      ctx.font = 'bold 16px system-ui'
      for (const p of state.pops) {
        ctx.globalAlpha = 1 - p.t / 0.8
        ctx.fillStyle = p.color
        ctx.fillText(p.text, p.x, p.y - p.t * 40)
      }
      ctx.globalAlpha = 1
      ctx.restore()

      const left = Math.max(0, SLEIGH.seconds - state.t)
      if (now - hudAt > 150) {
        hudAt = now
        setHud({ gifts: state.gifts, stars: state.stars, lives: state.lives, left: Math.ceil(left) })
      }
      if ((left <= 0 || state.lives <= 0) && !state.over) {
        state.over = true
        setHud({ gifts: state.gifts, stars: state.stars, lives: state.lives, left: Math.ceil(left) })
        onEnd({ gifts: state.gifts, stars: state.stars })
        return
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', move)
      window.removeEventListener('keydown', key)
    }
  }, [onEnd])

  return (
    <div className="sleigh">
      <div className="sleigh__hud" aria-live="off">
        <span>🎁 {hud.gifts}</span>
        <span>⭐ {hud.stars}</span>
        <span>{'❤️'.repeat(Math.max(0, hud.lives))}</span>
        <span>⏱ {hud.left} s</span>
      </div>
      <canvas ref={canvas} className="sleigh__canvas" aria-label="Le traîneau : glisse pour attraper les cadeaux et éviter le charbon" />
    </div>
  )
}

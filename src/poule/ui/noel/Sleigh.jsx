import { useEffect, useRef, useState } from 'react'
import { SLEIGH, SLEIGH_WAVES } from '../../config/christmas.js'

/**
 * The sleigh game: the hen drives Santa's sleigh along the bottom. Catch
 * gifts, socks and stars, dodge coal (three hits and it is over) and ice
 * (the sleigh slides). Cookies give a life back, the magnet pulls gifts in.
 * Three waves, each faster; the storm blows things sideways. Catches in a
 * row build a combo. Drag or move the pointer to steer.
 * Calls onEnd({ gifts, stars, combos, score }) once.
 */
const KINDS = {
  gift: { glyph: '🎁', good: true, points: 10 },
  sock: { glyph: '🧦', good: true, points: 15 },
  star: { glyph: '⭐', good: true, points: 50 },
  coal: { glyph: '🪨', points: 0 },
  ice: { glyph: '🧊', points: 0 },
  cookie: { glyph: '🍪', points: 20 },
  magnet: { glyph: '🧲', points: 20 },
}

const CATCH_LINES = ['Ho ho ho !', 'Poule-Express !', 'Dans la hotte !', 'Cot cot cot !', 'Joli !', 'Encore !']
const HIT_LINES = ['Aïe, mes plumes !', 'Pas le charbon !!', 'Cot… ouille !', 'Je suis sage pourtant !', 'Mon bec !']
const ICE_LINES = ['Ça glisse !', 'Waaah !', 'Freins gelés !']
const COMBO_LINES = ['Combo de Noël !', 'Le Père Noël est fier !', 'Poule de compétition !', 'Lutin d’or !']

const pickKind = (weights, roll) => {
  let acc = 0
  for (const [id, w] of Object.entries(weights)) {
    acc += w
    if (roll < acc) return id
  }
  return 'gift'
}
const lerp = ([a, b], t) => a + (b - a) * t
const any = (list) => list[Math.floor(Math.random() * list.length)]

export default function Sleigh({ onEnd }) {
  const canvas = useRef(null)
  const [hud, setHud] = useState({ score: 0, combo: 0, lives: SLEIGH.lives, left: SLEIGH.seconds })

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
    const s = {
      x: W / 2,
      vx: 0,
      target: W / 2,
      items: [],
      pops: [],
      gifts: 0,
      stars: 0,
      combos: 0,
      combo: 0,
      score: 0,
      lives: SLEIGH.lives,
      t: 0,
      spawn: 0.4,
      shake: 0,
      hit: 0,
      spin: 0,
      ice: 0,
      magnet: 0,
      wave: -1,
      banner: null,
      bubble: null,
      gust: 0,
      over: false,
    }
    const flakes = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2, v: 20 + Math.random() * 40 }))
    const say = (text, time = 1.1) => {
      s.bubble = { text, t: time }
    }

    const move = (event) => {
      const rect = el.getBoundingClientRect()
      s.target = Math.max(28, Math.min(W - 28, event.clientX - rect.left))
    }
    const key = (event) => {
      if (event.key === 'ArrowLeft') s.target = Math.max(28, s.target - 50)
      if (event.key === 'ArrowRight') s.target = Math.min(W - 28, s.target + 50)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', move)
    window.addEventListener('keydown', key)

    const pop = (x, y, text, color) => s.pops.push({ x, y, text, color, t: 0 })

    let last = performance.now()
    let frame = 0
    let hudAt = 0
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      s.t += dt
      const waveIndex = SLEIGH_WAVES.reduce((acc, w, i) => (s.t >= w.from ? i : acc), 0)
      const wave = SLEIGH_WAVES[waveIndex]
      const next = SLEIGH_WAVES[waveIndex + 1]
      const within = Math.min(1, (s.t - wave.from) / ((next?.from ?? SLEIGH.seconds) - wave.from))
      if (waveIndex !== s.wave) {
        s.wave = waveIndex
        s.banner = { text: `Vague ${waveIndex + 1} · ${wave.label}`, t: 2 }
      }

      // Wind: a gust now and then pushes everything sideways.
      if (wave.wind) {
        s.gust -= dt
        if (s.gust < -2.5) s.gust = 1.2 + Math.random()
      }
      const wind = wave.wind && s.gust > 0 ? Math.sin(s.t * 1.3) * 140 : 0

      s.spawn -= dt
      if (s.spawn <= 0) {
        const id = pickKind(wave.weights, Math.random())
        s.items.push({ id, x: 24 + Math.random() * (W - 48), y: -24, v: lerp(wave.speed, within) + Math.random() * 50, spin: Math.random() * 6, wob: Math.random() * 6 })
        s.spawn = lerp(wave.spawn, within) * (0.7 + Math.random() * 0.6)
      }

      // The sleigh: eases to the finger, slides on ice, drifts in the wind.
      if (s.ice > 0) {
        s.vx = (s.vx + (s.target - s.x) * 6 * dt) * 0.985
        s.x += s.vx * dt
      } else {
        s.vx = 0
        s.x += (s.target - s.x) * Math.min(1, dt * 14)
      }
      s.x = Math.max(24, Math.min(W - 24, s.x + wind * dt * 0.25))
      s.ice = Math.max(0, s.ice - dt)
      s.magnet = Math.max(0, s.magnet - dt)
      s.hit = Math.max(0, s.hit - dt)
      s.spin = Math.max(0, s.spin - dt)
      s.shake = Math.max(0, s.shake - dt)

      const py = H - 54
      for (const it of s.items) {
        it.y += it.v * dt
        it.spin += dt * 2
        it.x += (wind + Math.sin(s.t * 3 + it.wob) * (wave.wind ? 30 : 10)) * dt
        if (s.magnet > 0 && KINDS[it.id].good) it.x += (s.x - it.x) * Math.min(1, dt * 4)
        it.x = Math.max(14, Math.min(W - 14, it.x))
        if (!it.done && Math.abs(it.y - py) < 28 && Math.abs(it.x - s.x) < 38) {
          it.done = true
          const kind = KINDS[it.id]
          if (it.id === 'coal') {
            s.lives -= 1
            s.combo = 0
            s.shake = 0.35
            s.hit = 0.7
            s.spin = 0.6
            pop(it.x, py - 34, '−❤️', '#ff6b6b')
            say(any(HIT_LINES))
          } else if (it.id === 'ice') {
            s.ice = 3
            s.combo = 0
            pop(it.x, py - 34, 'Glissade !', '#bfe3ff')
            say(any(ICE_LINES))
          } else if (it.id === 'cookie') {
            s.lives = Math.min(SLEIGH.lives, s.lives + 1)
            s.score += kind.points
            pop(it.x, py - 34, '+❤️ Miam !', '#ffd84a')
            say('Miam, un biscuit !')
          } else if (it.id === 'magnet') {
            s.magnet = 6
            s.score += kind.points
            pop(it.x, py - 34, 'Aimant !', '#ff5cc8')
            say('Tout vient à moi !')
          } else {
            if (it.id === 'star') s.stars += 1
            else s.gifts += 1
            s.combo += 1
            const mult = 1 + Math.floor(s.combo / SLEIGH.comboStep)
            s.score += kind.points * mult
            pop(it.x, py - 34, mult > 1 ? `+${kind.points * mult} ×${mult}` : `+${kind.points}`, it.id === 'star' ? '#ffd84a' : '#ffffff')
            if (s.combo % SLEIGH.comboStep === 0) {
              s.combos += 1
              s.banner = { text: `Combo ×${mult} ! ${any(COMBO_LINES)}`, t: 1.3 }
              say(any(CATCH_LINES), 0.9)
            } else if (Math.random() < 0.08) say(any(CATCH_LINES), 0.8)
          }
        }
        // A gift that falls past breaks the combo.
        if (!it.done && !it.missed && it.y > H + 10) {
          it.missed = true
          if (KINDS[it.id].good && s.combo > 0) {
            s.combo = 0
            pop(it.x, H - 16, 'raté…', '#ffffff99')
          }
        }
      }
      s.items = s.items.filter((it) => !it.done && it.y < H + 30)
      s.pops = s.pops.filter((p) => (p.t += dt) < 0.9)
      if (s.banner && (s.banner.t -= dt) <= 0) s.banner = null
      if (s.bubble && (s.bubble.t -= dt) <= 0) s.bubble = null

      // Draw.
      ctx.save()
      if (s.shake && !reduce) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 4)
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      const storm = waveIndex === 2 ? '#2a1033' : waveIndex === 1 ? '#1a1f45' : '#0d1a3d'
      sky.addColorStop(0, storm)
      sky.addColorStop(1, '#3a2a6a')
      ctx.fillStyle = sky
      ctx.fillRect(-12, -6, W + 24, H + 12)
      ctx.fillStyle = '#fff6cc'
      ctx.beginPath()
      ctx.arc(W - 46, 46, 20, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffffcc'
      for (const f of flakes) {
        f.y += f.v * dt * (wave.wind ? 1.8 : 1)
        f.x += (Math.sin(s.t + f.r) * 10 + wind * 0.8) * dt
        if (f.y > H) f.y = -4
        if (f.x > W) f.x = 0
        if (f.x < 0) f.x = W
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = s.ice > 0 ? '#cfeaff' : '#eef4fb'
      ctx.beginPath()
      ctx.ellipse(W / 2, H + 40, W * 0.8, 70, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '30px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
      for (const it of s.items) {
        ctx.save()
        ctx.translate(it.x, it.y)
        ctx.rotate(Math.sin(it.spin) * 0.35)
        ctx.fillText(KINDS[it.id].glyph, 0, 0)
        ctx.restore()
      }
      // The magnet's pull.
      if (s.magnet > 0) {
        ctx.strokeStyle = `rgba(255, 92, 200, ${0.3 + 0.2 * Math.sin(s.t * 10)})`
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(s.x, py, 46 + Math.sin(s.t * 8) * 4, 0, Math.PI * 2)
        ctx.stroke()
      }
      // The sleigh tilts with its speed; spins when hit.
      const tilt = Math.max(-0.35, Math.min(0.35, ((s.target - s.x) / W) * 1.6)) + (s.spin > 0 ? (1 - s.spin / 0.6) * Math.PI * 2 : 0)
      ctx.save()
      ctx.translate(s.x, py)
      ctx.rotate(tilt)
      ctx.font = '44px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
      ctx.fillText('🛷', 0, 8)
      ctx.font = '30px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
      ctx.fillText(s.hit > 0 ? '😵' : '🐔', 4, -16 + Math.sin(s.t * 12) * 1.8)
      if (s.ice > 0) ctx.fillText('💨', -34, 6)
      ctx.restore()
      // Speech bubble.
      if (s.bubble) {
        ctx.font = 'bold 14px system-ui'
        const w = ctx.measureText(s.bubble.text).width + 18
        const bx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, s.x))
        const by = py - 74
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.roundRect?.(bx - w / 2, by - 14, w, 28, 12)
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(s.x - 6, by + 13)
        ctx.lineTo(s.x, by + 22)
        ctx.lineTo(s.x + 6, by + 13)
        ctx.fill()
        ctx.fillStyle = '#1d1a12'
        ctx.fillText(s.bubble.text, bx, by)
      }
      ctx.font = 'bold 17px system-ui'
      for (const p of s.pops) {
        ctx.globalAlpha = 1 - p.t / 0.9
        ctx.fillStyle = p.color
        ctx.fillText(p.text, p.x, p.y - p.t * 44)
      }
      ctx.globalAlpha = 1
      if (s.banner) {
        ctx.globalAlpha = Math.min(1, s.banner.t * 2)
        ctx.font = 'bold 20px system-ui'
        ctx.fillStyle = '#ffd84a'
        ctx.strokeStyle = '#0d1a3d'
        ctx.lineWidth = 5
        ctx.strokeText(s.banner.text, W / 2, H * 0.3, W - 20)
        ctx.fillText(s.banner.text, W / 2, H * 0.3, W - 20)
        ctx.globalAlpha = 1
      }
      ctx.restore()

      const left = Math.max(0, SLEIGH.seconds - s.t)
      if (now - hudAt > 120) {
        hudAt = now
        setHud({ score: s.score, combo: s.combo, lives: s.lives, left: Math.ceil(left) })
      }
      if ((left <= 0 || s.lives <= 0) && !s.over) {
        s.over = true
        setHud({ score: s.score, combo: s.combo, lives: s.lives, left: Math.ceil(left) })
        onEnd({ gifts: s.gifts, stars: s.stars, combos: s.combos, score: s.score, crashed: s.lives <= 0 })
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
        <span>🏆 {hud.score}</span>
        <span className={hud.combo >= SLEIGH.comboStep ? 'sleigh__combo is-hot' : 'sleigh__combo'}>🔥 {hud.combo}</span>
        <span>{'❤️'.repeat(Math.max(0, hud.lives))}{'🖤'.repeat(Math.max(0, SLEIGH.lives - hud.lives))}</span>
        <span>⏱ {hud.left} s</span>
      </div>
      <canvas ref={canvas} className="sleigh__canvas" aria-label="Le traîneau : glisse pour attraper les cadeaux et éviter le charbon" />
    </div>
  )
}

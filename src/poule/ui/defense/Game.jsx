import { useCallback, useEffect, useRef, useState } from 'react'
import { CARDS, ENEMIES, SPEEDS, SPELLS, TARGETING, TOWERS } from '../../config/defense.js'
import * as E from '../../domain/defense/engine.js'
import { challengesOf } from '../../domain/defense/progress.js'
import { useCoop } from '../../state/useCoop.js'
import { clampCamera, decorOf, drawFrame, drawGround, fitCamera, toGrid, towerAtScreen, zoomAt } from './iso.js'

const STEP = 1 / 30
const ENEMY = new Map(ENEMIES.map((e) => [e.id, e]))
const CARD = new Map(CARDS.map((c) => [c.id, c]))
const TOWER = new Map(TOWERS.map((t) => [t.id, t]))
const AUTO_KEY = 'poule.defense.auto'
const readAuto = () => {
  try {
    return localStorage.getItem(AUTO_KEY) === '1'
  } catch {
    return false
  }
}

/** What the HUD shows, read from the game ten times a second. */
const hudOf = (st) => ({
  gold: st.gold,
  lives: st.lives,
  maxLives: st.maxLives,
  wave: st.wave,
  waves: st.endless ? null : st.map.waves,
  phase: st.phase,
  countdown: Math.ceil(st.countdown),
  canCall: E.canCall(st),
  spells: { ...st.spells },
  next: st.wave < (st.endless ? Infinity : st.map.waves) ? E.waveOf(st.map, st.wave + 1, st.mods, st.endless ? -1 : st.map.waves) : null,
  towers: st.towers.length,
  draft: st.draft,
})

/**
 * A game of « Défends la ferme », full screen. `setup`: { mode, map, mods,
 * waves, twist, seed, label }. `onExit()` goes back to the menu,
 * `onRetry()` starts the same game again.
 */
export default function Game({ setup, tech, towers, skins, tutorial, onExit, onRetry, onNext }) {
  const finishDefense = useCoop((s) => s.finishDefense)
  const canvas = useRef(null)
  const wrap = useRef(null)
  const game = useRef(null)
  const view = useRef({ cam: null, dpr: 1, ground: null, groundZoom: 0, build: null, selected: null, aim: false, t: 0, decor: decorOf(setup.map), skins, ghost: null, allRanges: false, next: null })
  if (!game.current) game.current = E.newGame(setup.map, { tech, towers, mods: setup.mods, endless: setup.mode === 'endless', waves: setup.waves, seed: setup.seed })
  const [hud, setHud] = useState(() => hudOf(game.current))
  const [build, setBuild] = useState(null)
  const [selected, setSelected] = useState(null)
  const [aim, setAim] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const [end, setEnd] = useState(null)
  const [hint, setHint] = useState(tutorial ? 'build' : null)
  const [, force] = useState(0)
  const [crash, setCrash] = useState(null)
  const [auto, setAuto] = useState(readAuto)
  const [goldBump, setGoldBump] = useState(0)
  const lastGold = useRef(0)


  // The canvas fills its box; the camera starts centred on the board.
  useEffect(() => {
    const fit = () => {
      const el = canvas.current
      const box = wrap.current?.getBoundingClientRect()
      if (!el || !box || box.width < 10 || box.height < 10) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      el.width = Math.round(box.width * dpr)
      el.height = Math.round(box.height * dpr)
      el.style.width = `${box.width}px`
      el.style.height = `${box.height}px`
      const old = view.current.cam
      const cam = old && old.w ? clampCamera({ ...old, w: box.width, h: box.height }) : fitCamera(box.width, box.height)
      view.current = { ...view.current, cam, dpr }
    }
    fit()
    const watch = new ResizeObserver(fit)
    if (wrap.current) watch.observe(wrap.current)
    return () => watch.disconnect()
  }, [setup.map])

  useEffect(() => {
    view.current.next = hud.next
    if (hud.gold > lastGold.current) setGoldBump((n) => n + 1)
    lastGold.current = hud.gold
  }, [hud])

  useEffect(() => {
    view.current.build = build
    if (!build) view.current.ghost = null
    view.current.selected = selected
    view.current.aim = aim
  }, [build, selected, aim])

  // The loop: fixed steps of 1/30 s, times the speed; HUD ten times a second.
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const speedRef = useRef(speed)
  speedRef.current = speed
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let acc = 0
    let hudAt = 0
    const loop = (now) => {
      // Next frame first: an error below must not stop the game for good.
      raf = requestAnimationFrame(loop)
      try {
        frame(now)
      } catch (error) {
        if (!failed) {
          failed = true
          console.error(error)
          setCrash(String(error?.message ?? error))
        }
      }
    }
    let failed = false
    let groundAt = 0
    const frame = (now) => {
      const st = game.current
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      view.current.t += dt
      if (!pausedRef.current && !E.isOver(st)) {
        acc += dt * speedRef.current
        let n = 0
        while (acc >= STEP && n < 12) {
          E.step(st, STEP)
          acc -= STEP
          n++
        }
      }
      const ctx = canvas.current?.getContext('2d')
      const v = view.current
      if (ctx && v.cam) {
        // The ground is redrawn only when the zoom changed.
        // At most four times a second while zooming; scaled in between.
        if (!v.ground || (Math.abs(v.groundZoom - v.cam.zoom) > 1e-3 && now - groundAt > 250)) {
          v.ground = drawGround(setup.map, v.cam, v.dpr)
          v.groundZoom = v.cam.zoom
          groundAt = now
        }
        drawFrame(ctx, st, v)
      }
      if (now - hudAt > 100) {
        hudAt = now
        setHud(hudOf(st))
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // The end: recorded once.
  useEffect(() => {
    const st = game.current
    if (!hud || end || !(E.isOver(st) || (setup.mode === 'endless' && st.phase === 'lost'))) return
    const won = st.phase === 'won'
    const stars = E.starsOf(st)
    const challenges = setup.mode === 'map' ? E.challengesMet(st, challengesOf(setup.map.id).map((c) => c.id)) : []
    const gains = finishDefense({ mode: setup.mode, map: setup.map.id, won, stars, waves: st.cleared, kills: st.stats.kills, challenges })
    const best = E.bestTower(st)
    const mvp = best && best.dealt > 0 ? { icon: skins?.[best.type] ?? TOWER.get(best.type).icon, label: TOWER.get(best.type).label, level: best.level, dealt: Math.round(best.dealt), kills: best.kills } : null
    setEnd({ won, stars, waves: st.cleared, kills: st.stats.kills, lives: st.lives, gains, mvp, challenges, stats: { ...st.stats } })
    setBuild(null)
    setSelected(null)
  }, [hud, end, finishDefense, setup, skins])

  // Gestures: a tap acts, a drag pans, two fingers (or the wheel) zoom.
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const local = (event) => {
    const rect = canvas.current.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  const press = useRef(0)
  const cellAt = (p, lift = 0) => {
    const at = toGrid(view.current.cam, p.x, p.y - lift)
    return { c: Math.floor(at.x), r: Math.floor(at.y) }
  }
  const onDown = (event) => {
    canvas.current.setPointerCapture?.(event.pointerId)
    const p = local(event)
    pointers.current.set(event.pointerId, p)
    clearTimeout(press.current)
    if (pointers.current.size === 1) {
      gesture.current = { start: p, cam: view.current.cam, moved: false, touch: event.pointerType !== 'mouse' }
      if (build) view.current.ghost = cellAt(p)
      else {
        // A long press shows every tower's reach.
        press.current = setTimeout(() => {
          if (!gesture.current || gesture.current.moved) return
          gesture.current.moved = true
          gesture.current.ranges = true
          view.current.allRanges = true
        }, 380)
      }
    } else if (pointers.current.size === 2) {
      view.current.ghost = null
      const [a, b] = [...pointers.current.values()]
      gesture.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y), cam: view.current.cam, moved: true }
    }
  }
  const onMove = (event) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return
    const p = local(event)
    pointers.current.set(event.pointerId, p)
    const g = gesture.current
    if (pointers.current.size >= 2 && g.pinch) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      view.current.cam = zoomAt(g.cam, d / g.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2)
      return
    }
    const dx = p.x - g.start.x
    const dy = p.y - g.start.y
    if (!g.moved && Math.hypot(dx, dy) < 8) return
    g.moved = true
    clearTimeout(press.current)
    if (g.ranges) return
    // Placing a tower: it follows the finger, a little above it so it stays in sight.
    if (build) {
      g.placing = true
      view.current.ghost = cellAt(p, g.touch ? view.current.cam.zoom * 48 : 0)
      return
    }
    view.current.cam = clampCamera({ ...g.cam, ox: g.cam.ox + dx, oy: g.cam.oy + dy })
  }
  const onUp = (event) => {
    const g = gesture.current
    const p = pointers.current.get(event.pointerId) ?? local(event)
    pointers.current.delete(event.pointerId)
    clearTimeout(press.current)
    view.current.allRanges = false
    if (pointers.current.size === 0) gesture.current = null
    if (g?.placing && pointers.current.size === 0) {
      const at = view.current.ghost
      view.current.ghost = null
      if (at) place(at.c, at.r)
      return
    }
    if (g && !g.moved && pointers.current.size === 0) tap(p.x, p.y)
  }
  const onWheel = (event) => {
    const p = local(event)
    view.current.cam = zoomAt(view.current.cam, event.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y)
  }
  const zoomBy = (k) => {
    const cam = view.current.cam
    view.current.cam = zoomAt(cam, k, cam.w / 2, cam.h / 2)
  }

  const tap = (sx, sy) => {
    const st = game.current
    const cam = view.current.cam
    const at = toGrid(cam, sx, sy)
    const c = Math.floor(at.x)
    const r = Math.floor(at.y)
    if (aim) {
      if (E.cast(st, 'rain', at.x, at.y)) setAim(false)
      return
    }
    const tower = towerAtScreen(st, cam, sx, sy) ?? st.towers.find((t) => t.c === c && t.r === r)
    if (build) {
      view.current.ghost = null
      if (!place(c, r) && tower) {
        setBuild(null)
        setSelected(tower.id)
      }
      return
    }
    setSelected(tower ? tower.id : null)
  }
  const place = (c, r) => {
    const st = game.current
    if (!E.canBuildAt(st, c, r, build) || !E.build(st, build, c, r)) return false
    if (st.gold < E.buildCost(st, build)) setBuild(null)
    if (hint === 'build') setHint('wave')
    force((n) => n + 1)
    return true
  }

  // Leaving an endless game keeps its waves for the record.
  const quit = () => {
    const st = game.current
    if (setup.mode === 'endless' && !end && st.cleared > 0) {
      finishDefense({ mode: 'endless', map: setup.map.id, won: false, stars: 0, waves: st.cleared, kills: st.stats.kills })
    }
    onExit()
  }

  const call = useCallback(() => {
    const st = game.current
    E.callWave(st)
    if (hint === 'wave') setHint('upgrade')
    setHud(hudOf(st))
  }, [hint])

  // Auto: the next wave comes as soon as the last is beaten (with the early bonus).
  useEffect(() => {
    if (auto && !end && !paused && hud.canCall && hud.phase === 'break') call()
  }, [auto, end, paused, hud, call])
  const toggleAuto = () => {
    const next = !auto
    setAuto(next)
    try {
      localStorage.setItem(AUTO_KEY, next ? '1' : '0')
    } catch {
      /* private mode */
    }
  }

  const st = game.current
  const tower = st.towers.find((t) => t.id === selected)
  return (
    <div className="def-game">
      <header className="def-hud">
        <button type="button" className="def-hud__btn" onClick={() => setPaused(true)} aria-label="Pause">
          ⏸️
        </button>
        <span className="def-hud__stat" title="Œufs à protéger">
          🥚 <b>{hud.lives}</b>
        </span>
        <span className="def-hud__stat" title="Pièces">
          🪙{' '}
          <b key={goldBump} className={goldBump ? 'is-bump' : ''}>
            {hud.gold}
          </b>
        </span>
        <span className="def-hud__stat">
          🌊 <b>{hud.waves ? `${hud.wave}/${hud.waves}` : hud.wave}</b>
        </span>
        <button type="button" className={`def-hud__btn def-hud__auto${auto ? ' is-on' : ''}`} onClick={toggleAuto} aria-pressed={auto} title="Vagues automatiques">
          {auto ? '🔁' : '⏯️'}
        </button>
        <button type="button" className="def-hud__btn def-hud__speed" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>
          ×{speed}
        </button>
      </header>

      {setup.twist && hud.wave === 0 && (
        <p className="def-banner">
          {setup.twist.icon} <b>{setup.twist.label}</b> · {setup.twist.detail}
        </p>
      )}
      {hint && !end && (
        <p className="def-banner def-banner--hint">
          {hint === 'build' && '👇 Choisis une tour en bas, puis touche une case d’herbe près du chemin.'}
          {hint === 'wave' && '▶️ Quand tu es prêt, lance la vague. Les renards arrivent par le trou.'}
          {hint === 'upgrade' && '👆 Touche une de tes tours pour l’améliorer. Protège les œufs du poulailler 🏠 !'}
          <button type="button" onClick={() => setHint(null)} aria-label="Fermer">
            ✕
          </button>
        </p>
      )}

      <div className="def-board" ref={wrap}>
        {crash && <p className="def-crash">Oups, l'affichage a planté : {crash}</p>}
        <canvas
          ref={canvas}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onWheel={onWheel}
          aria-label="Le plateau : touche une case pour y bâtir, glisse pour placer, appui long pour voir les portées"
        />
        <div className="def-zoom" role="group" aria-label="Zoom">
          <button type="button" onClick={() => zoomBy(1.25)} aria-label="Zoomer">
            +
          </button>
          <button type="button" onClick={() => zoomBy(0.8)} aria-label="Dézoomer">
            −
          </button>
        </div>
      </div>

      {tower && <TowerPanel st={st} tower={tower} skins={skins} onClose={() => setSelected(null)} onChange={() => force((n) => n + 1)} />}
      <footer className="def-bar">
        <div className="def-bar__row">
          {hud.canCall ? (
            <button type="button" className="def-call" onClick={call}>
              ▶️ {hud.wave === 0 ? 'Lancer la vague' : 'Vague suivante'}
              {hud.phase === 'break' && <small className="def-call__bonus">+{Math.floor(hud.countdown * 2)} 🪙 en avance · {hud.countdown} s</small>}
              {hud.phase === 'wave' && <small>+10 🪙 en avance</small>}
            </button>
          ) : (
            <span className="def-call def-call--busy">🌊 Vague {hud.wave} en cours…</span>
          )}
          {SPELLS.map((s) => {
            const cd = hud.spells[s.id]
            return (
              <button
                key={s.id}
                type="button"
                className={`def-spell${aim && s.id === 'rain' ? ' is-on' : ''}`}
                disabled={cd > 0 || hud.wave === 0}
                onClick={() => {
                  if (s.target) {
                    setBuild(null)
                    setAim(!aim)
                  } else E.cast(game.current, s.id)
                }}
                aria-label={`${s.label} : ${s.detail}`}
              >
                <span aria-hidden="true">{s.icon}</span>
                {cd > 0 && <small>{Math.ceil(cd)}</small>}
              </button>
            )
          })}
        </div>
        <p className="def-next">
          {aim
            ? '🎯 Touche le plateau là où tomberont les œufs.'
            : build
              ? `${skins?.[build] ?? TOWER.get(build).icon} ${TOWER.get(build).label} : glisse ton doigt sur le plateau, lâche pour poser.`
              : hud.next && hud.phase !== 'wave'
                ? `Prochaine vague : ${hud.next.map((g) => `${ENEMY.get(g.type).icon}×${g.count}`).join('  ')}`
                : `🦊 ${game.current.enemies.length} en approche`}
        </p>
        <div className="def-shop" role="group" aria-label="Tours à bâtir">
          {TOWERS.map((t) => {
            const locked = towers && !towers.includes(t.id)
            const off = !locked && E.banned(st, t.id)
            return (
              <button
                key={t.id}
                type="button"
                className={`def-shop__tower${build === t.id ? ' is-on' : ''}${locked ? ' is-locked' : ''}`}
                disabled={locked || off || hud.gold < E.buildCost(st, t.id)}
                aria-pressed={build === t.id}
                onClick={() => {
                  setSelected(null)
                  setAim(false)
                  setBuild(build === t.id ? null : t.id)
                }}
                title={locked ? `${t.label} : s’ouvre à ${t.unlock} étoiles` : t.detail}
              >
                <span aria-hidden="true">{locked ? '🔒' : off ? '🚫' : (skins?.[t.id] ?? t.icon)}</span>
                <small>{locked ? `⭐${t.unlock}` : E.buildCost(st, t.id)}</small>
              </button>
            )
          })}
        </div>
      </footer>

      {hud.draft && !end && (
        <div className="def-overlay def-overlay--cards">
          <div className="def-cards">
            <h2>🃏 Choisis une carte</h2>
            <p className="muted">Son effet dure toute la partie.</p>
            <div className="def-cards__row">
              {hud.draft.map((card, i) => {
                const spec = CARD.get(card.id)
                const t = card.tower && TOWER.get(card.tower)
                return (
                  <button
                    key={`${card.id}-${card.tower ?? ''}`}
                    type="button"
                    className={`def-card${t ? ' def-card--tower' : ''}`}
                    style={{ animationDelay: `${i * 0.08}s` }}
                    onClick={() => {
                      E.pickCard(game.current, i)
                      setHud(hudOf(game.current))
                    }}
                  >
                    <span className="def-card__icon" aria-hidden="true">
                      {t ? (skins?.[t.id] ?? t.icon) : spec.icon}
                    </span>
                    <b>{spec.label}</b>
                    <small>{spec.detail.replace('{tower}', t?.label ?? '')}</small>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {paused && !end && (
        <div className="def-overlay">
          <div className="card def-dialog">
            <h2>Pause</h2>
            <button type="button" className="big big--play" onClick={() => setPaused(false)}>
              Reprendre
            </button>
            <button type="button" onClick={onRetry}>
              Recommencer
            </button>
            <button type="button" onClick={quit}>
              {setup.mode === 'endless' ? 'Arrêter (record gardé)' : 'Abandonner'}
            </button>
          </div>
        </div>
      )}

      {end && <EndDialog setup={setup} end={end} onExit={onExit} onRetry={onRetry} onNext={onNext} />}
    </div>
  )
}

/** The selected tower: level, what the next level gives, targeting, sale. */
function TowerPanel({ st, tower, skins, onClose, onChange }) {
  const spec = TOWERS.find((t) => t.id === tower.type)
  const now = E.towerStats(st, tower)
  const cost = E.upgradeCost(tower, st)
  const fork = tower.level === 3
  const next = cost && !fork ? E.towerStats(st, { ...tower, level: tower.level + 1 }) : null
  const four = tower.level === 4 ? (tower.branch === 'b' ? spec.branch : spec.special) : null
  const line = (label, a, b, unit = '') => (
    <li>
      {label} <b>{Math.round(a * 10) / 10}{unit}</b>
      {b != null && b !== a && <i> → {Math.round(b * 10) / 10}{unit}</i>}
    </li>
  )
  return (
    <footer className="def-bar def-panel">
      <div className="def-panel__head">
        <span className="def-panel__icon" aria-hidden="true">
          {skins?.[spec.id] ?? spec.icon}
        </span>
        <div>
          <b>
            {spec.label} · niv. {tower.level}
          </b>
          <small>{four ? `${tower.branch === 'b' ? '💜' : '⭐'} ${four.label} : ${four.detail}` : spec.detail}</small>
          <small className="def-panel__score">
            💥 {Math.round(tower.dealt ?? 0)} dégâts · 🦊 {tower.kills ?? 0}
          </small>
        </div>
        <button type="button" className="def-hud__btn" onClick={onClose} aria-label="Fermer">
          ✕
        </button>
      </div>
      <ul className="def-panel__stats">
        {spec.dmg && line('Dégâts', now.dmg, next?.dmg)}
        {spec.rate && line('Tirs/s', 1 / now.rate, next && 1 / next.rate)}
        {line('Portée', now.range, next?.range)}
        {spec.slow && line('Ralentit', now.slow * 100, next && next.slow * 100, ' %')}
        {spec.chain && line('Cibles', now.chain, next?.chain)}
        {spec.income && line('Or/vague', now.income, next?.income)}
        {spec.aura && line('Bonus voisines', now.aura * 100, next && next.aura * 100, ' %')}
      </ul>
      {spec.dmg && (
        <div className="segmented def-panel__target" role="group" aria-label="Cible">
          {TARGETING.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={tower.target === m.id}
              onClick={() => {
                E.setTargeting(st, tower.id, m.id)
                onChange()
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      {fork && (
        <div className="def-fork" role="group" aria-label="Choisis l’évolution du niveau 4">
          {[
            ['a', '⭐', spec.special],
            ['b', '💜', spec.branch],
          ].map(([id, mark, it]) => (
            <button
              key={id}
              type="button"
              className={`def-fork__opt def-fork__opt--${id}`}
              disabled={st.gold < cost}
              onClick={() => {
                E.upgrade(st, tower.id, id)
                onChange()
              }}
            >
              <b>
                {mark} {it.label}
              </b>
              <small>{it.detail}</small>
              <i>🪙 {cost}</i>
            </button>
          ))}
        </div>
      )}
      <div className="def-panel__actions">
        {!fork && (
          <button
            type="button"
            className="big big--cash"
            disabled={!cost || st.gold < cost}
            onClick={() => {
              E.upgrade(st, tower.id)
              onChange()
            }}
          >
            {cost ? 'Améliorer' : 'Niveau max'}
            {cost && <small>🪙 {cost}</small>}
          </button>
        )}
        <button
          type="button"
          className="def-sell"
          onClick={() => {
            E.sell(st, tower.id)
            onClose()
          }}
        >
          Revendre
          <small>+{E.sellValue(st, tower)} 🪙</small>
        </button>
      </div>
    </footer>
  )
}

function EndDialog({ setup, end, onExit, onRetry, onNext }) {
  const g = end.gains ?? {}
  const endless = setup.mode === 'endless'
  return (
    <div className="def-overlay">
      <div className="card def-dialog def-end">
        <p className="def-end__big" aria-hidden="true">
          {endless ? '🌊' : end.won ? '🏆' : '🦊'}
        </p>
        <h2>{endless ? `Vague ${end.waves} !` : end.won ? 'La ferme est sauvée !' : 'Les renards ont gagné…'}</h2>
        {!endless && end.won && (
          <p className="def-end__stars" aria-label={`${end.stars} étoiles sur 3`}>
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= end.stars ? 'is-on' : ''}>
                ★
              </span>
            ))}
          </p>
        )}
        <p className="muted">
          {end.kills} ennemis vaincus · {endless ? `${end.waves} vagues tenues` : `${end.lives} œufs sauvés`}
          {!end.won && !endless && ` · vague ${end.waves + 1}`}
        </p>
        {(g.medals > 0 || g.challenges?.length > 0 || g.grain > 0 || g.tickets > 0 || g.boosts?.length > 0 || g.newBest || g.daily) && (
          <ul className="def-gains">
            {g.newBest && <li>🎉 Nouveau record sur cette carte</li>}
            {g.daily && <li>📅 Défi du jour réussi{g.streak > 1 && ` · 🔥 ${g.streak} jours d’affilée`}</li>}
            {g.medals > 0 && <li>🎖️ +{g.medals} médaille{g.medals > 1 ? 's' : ''} pour l’Atelier</li>}
            {g.grain > 0 && <li>🌾 +{g.grain} grains pour ta ferme</li>}
            {g.tickets > 0 && <li>🎟️ +{g.tickets} ticket{g.tickets > 1 ? 's' : ''}</li>}
            {g.boosts?.length > 0 && <li>🚀 +{g.boosts.length} boost{g.boosts.length > 1 ? 's' : ''} dans ton sac</li>}
          </ul>
        )}
        {end.mvp && (
          <div className="def-mvp">
            <span className="def-mvp__icon" aria-hidden="true">
              {end.mvp.icon}
            </span>
            <div>
              <small>🏅 Meilleure tour</small>
              <b>
                {end.mvp.label} · niv. {end.mvp.level}
              </b>
              <small>
                💥 {end.mvp.dealt} dégâts · 🦊 {end.mvp.kills} vaincus
              </small>
            </div>
          </div>
        )}
        {end.stats && (end.stats.bestCombo >= 5 || end.stats.interest > 0 || end.stats.early > 0) && (
          <p className="muted def-recap">
            {end.stats.bestCombo >= 5 && `🔥 combo ×${end.stats.bestCombo}`}
            {end.stats.interest > 0 && ` · 🏦 +${end.stats.interest}`}
            {end.stats.early > 0 && ` · ⏩ +${end.stats.early}`}
          </p>
        )}
        {setup.mode === 'map' && end.won && (
          <ul className="def-challenges">
            {challengesOf(setup.map.id).map((c) => {
              const done = end.challenges?.includes(c.id)
              const fresh = g.challenges?.includes(c.id)
              return (
                <li key={c.id} className={done ? 'is-done' : ''}>
                  {done ? '✅' : '⬜'} {c.icon} {c.label}
                  {fresh && <b> +2 🎖️</b>}
                </li>
              )
            })}
          </ul>
        )}
        {!end.won && !endless && <p className="def-tip">💡 {tipFor(end)}</p>}
        <div className="def-end__actions">
          {end.won && onNext && setup.mode === 'map' && (
            <button type="button" className="big big--play" onClick={onNext}>
              Carte suivante
            </button>
          )}
          <button type="button" className={`big ${end.won && onNext ? 'big--soft' : 'big--play'}`} onClick={onRetry}>
            {end.won || endless ? 'Rejouer' : 'Réessayer'}
          </button>
          <button type="button" onClick={onExit}>
            Retour
          </button>
        </div>
      </div>
    </div>
  )
}

const TIPS = [
  'Les tours au coin d’un virage touchent le chemin deux fois.',
  'Une Poule des glaces devant un Canon à maïs : les ennemis restent dans l’explosion.',
  'Contre les loups et les sangliers blindés, mieux vaut de gros coups : Canon à maïs, Poule-robot au niveau 4.',
  'Les rapaces volent tout droit : seuls le Lance-œufs, la Poule des glaces et la Poule-robot les touchent.',
  'Lance la vague en avance quand tu es à l’aise : chaque seconde gagnée rapporte 2 pièces.',
  'La Poule dorée paie à chaque vague : posée tôt, elle rapporte gros.',
  'Les médailles de l’Atelier rendent tes tours plus fortes pour toujours.',
  'Tue le Hibou guérisseur en premier : mets tes tours sur « Le plus costaud » ou vise-le avec la Pluie d’œufs.',
]
const tipFor = (end) => TIPS[(end.kills + end.waves) % TIPS.length]

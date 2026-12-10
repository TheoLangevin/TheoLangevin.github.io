import { useCallback, useEffect, useRef, useState } from 'react'
import { COLS, ENEMIES, ROWS, SPEEDS, SPELLS, TARGETING, TOWERS } from '../../config/defense.js'
import * as E from '../../domain/defense/engine.js'
import { useCoop } from '../../state/useCoop.js'
import { drawBoard, drawFrame } from './draw.js'

const STEP = 1 / 30
const ENEMY = new Map(ENEMIES.map((e) => [e.id, e]))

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
})

/**
 * A game of « Défends la ferme », full screen. `setup`: { mode, map, mods,
 * waves, twist, seed, label }. `onExit()` goes back to the menu,
 * `onRetry()` starts the same game again.
 */
export default function Game({ setup, tech, tutorial, onExit, onRetry, onNext }) {
  const finishDefense = useCoop((s) => s.finishDefense)
  const canvas = useRef(null)
  const wrap = useRef(null)
  const game = useRef(null)
  const view = useRef({ tile: 40, board: null, build: null, selected: null, aim: false, t: 0 })
  if (!game.current) game.current = E.newGame(setup.map, { tech, mods: setup.mods, endless: setup.mode === 'endless', waves: setup.waves, seed: setup.seed })
  const [hud, setHud] = useState(() => hudOf(game.current))
  const [build, setBuild] = useState(null)
  const [selected, setSelected] = useState(null)
  const [aim, setAim] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const [end, setEnd] = useState(null)
  const [hint, setHint] = useState(tutorial ? 'build' : null)
  const [, force] = useState(0)


  // Sizes: the board fills the width, or the height left between the bars.
  useEffect(() => {
    const fit = () => {
      const el = canvas.current
      const box = wrap.current?.getBoundingClientRect()
      if (!el || !box) return
      const css = Math.floor(Math.min(box.width / COLS, box.height / ROWS))
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const tile = Math.floor(css * dpr)
      el.width = COLS * tile
      el.height = ROWS * tile
      el.style.width = `${COLS * css}px`
      el.style.height = `${ROWS * css}px`
      view.current = { ...view.current, tile, css, board: drawBoard(setup.map, tile) }
    }
    fit()
    const watch = new ResizeObserver(fit)
    if (wrap.current) watch.observe(wrap.current)
    return () => watch.disconnect()
  }, [setup.map])

  useEffect(() => {
    view.current.build = build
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
      if (ctx && view.current.board) drawFrame(ctx, st, view.current)
      if (now - hudAt > 100) {
        hudAt = now
        setHud(hudOf(st))
      }
      raf = requestAnimationFrame(loop)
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
    const gains = finishDefense({ mode: setup.mode, map: setup.map.id, won, stars, waves: st.cleared, kills: st.stats.kills })
    setEnd({ won, stars, waves: st.cleared, kills: st.stats.kills, lives: st.lives, gains })
    setBuild(null)
    setSelected(null)
  }, [hud, end, finishDefense, setup])

  const tileOf = (event) => {
    const rect = canvas.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * COLS
    const y = ((event.clientY - rect.top) / rect.height) * ROWS
    return { x, y, c: Math.floor(x), r: Math.floor(y) }
  }

  const onBoard = (event) => {
    const st = game.current
    const at = tileOf(event)
    if (aim) {
      if (E.cast(st, 'rain', at.x, at.y)) setAim(false)
      return
    }
    const tower = st.towers.find((t) => t.c === at.c && t.r === at.r)
    if (build) {
      if (E.build(st, build, at.c, at.r)) {
        if (st.gold < TOWERS.find((t) => t.id === build).cost[0]) setBuild(null)
        if (hint === 'build') setHint('wave')
      } else if (tower) {
        setBuild(null)
        setSelected(tower.id)
      }
      force((n) => n + 1)
      return
    }
    setSelected(tower ? tower.id : null)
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
          🪙 <b>{hud.gold}</b>
        </span>
        <span className="def-hud__stat">
          🌊 <b>{hud.waves ? `${hud.wave}/${hud.waves}` : hud.wave}</b>
        </span>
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
        <canvas ref={canvas} onPointerDown={onBoard} aria-label="Le plateau : touche une case pour y bâtir" />
      </div>

      {tower && <TowerPanel st={st} tower={tower} onClose={() => setSelected(null)} onChange={() => force((n) => n + 1)} />}
      <footer className="def-bar">
        <div className="def-bar__row">
          {hud.canCall ? (
            <button type="button" className="def-call" onClick={call}>
              ▶️ {hud.wave === 0 ? 'Lancer la vague' : 'Vague suivante'}
              {hud.phase === 'break' && <small>+{Math.floor(hud.countdown * 2)} 🪙 · {hud.countdown} s</small>}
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
              ? `${TOWERS.find((t) => t.id === build).icon} ${TOWERS.find((t) => t.id === build).label} : ${TOWERS.find((t) => t.id === build).detail}`
              : hud.next && hud.phase !== 'wave'
                ? `Prochaine vague : ${hud.next.map((g) => `${ENEMY.get(g.type).icon}×${g.count}`).join('  ')}`
                : `🦊 ${game.current.enemies.length} en approche`}
        </p>
        <div className="def-shop" role="group" aria-label="Tours à bâtir">
          {TOWERS.map((t) => {
            const off = E.banned(st, t.id)
            return (
              <button
                key={t.id}
                type="button"
                className={`def-shop__tower${build === t.id ? ' is-on' : ''}`}
                disabled={off || hud.gold < t.cost[0]}
                aria-pressed={build === t.id}
                onClick={() => {
                  setSelected(null)
                  setBuild(build === t.id ? null : t.id)
                }}
                title={t.detail}
              >
                <span aria-hidden="true">{off ? '🚫' : t.icon}</span>
                <small>{t.cost[0]}</small>
              </button>
            )
          })}
        </div>
      </footer>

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
function TowerPanel({ st, tower, onClose, onChange }) {
  const spec = TOWERS.find((t) => t.id === tower.type)
  const now = E.towerStats(st, tower)
  const cost = E.upgradeCost(tower)
  const next = cost ? E.towerStats(st, { ...tower, level: tower.level + 1 }) : null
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
          {spec.icon}
        </span>
        <div>
          <b>
            {spec.label} · niv. {tower.level}
          </b>
          <small>{tower.level === 4 ? `⭐ ${spec.special.label} : ${spec.special.detail}` : spec.detail}</small>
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
      {tower.level === 3 && <p className="def-next">Au niveau 4 : ⭐ {spec.special.label} — {spec.special.detail}</p>}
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
      <div className="def-panel__actions">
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
        {(g.medals > 0 || g.grain > 0 || g.tickets > 0 || g.boosts?.length > 0 || g.newBest || g.daily) && (
          <ul className="def-gains">
            {g.newBest && <li>🎉 Nouveau record sur cette carte</li>}
            {g.daily && <li>📅 Défi du jour réussi</li>}
            {g.medals > 0 && <li>🎖️ +{g.medals} médaille{g.medals > 1 ? 's' : ''} pour l’Atelier</li>}
            {g.grain > 0 && <li>🌾 +{g.grain} grains pour ta ferme</li>}
            {g.tickets > 0 && <li>🎟️ +{g.tickets} ticket{g.tickets > 1 ? 's' : ''}</li>}
            {g.boosts?.length > 0 && <li>🚀 +{g.boosts.length} boost{g.boosts.length > 1 ? 's' : ''} dans ton sac</li>}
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

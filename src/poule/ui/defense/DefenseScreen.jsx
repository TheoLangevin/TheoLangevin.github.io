import { useEffect, useState } from 'react'
import { ENEMIES, MAPS, MEDALS, STARS_PER_MAP, TECH, TOWERS } from '../../config/defense.js'
import * as P from '../../domain/defense/progress.js'
import { useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'
import Game from './Game.jsx'
import './defense.css'

const TABS = [
  { id: 'maps', label: '🗺️ Cartes' },
  { id: 'daily', label: '📅 Défi' },
  { id: 'endless', label: '🌊 Infini' },
  { id: 'workshop', label: '🎖️ Atelier' },
  { id: 'guide', label: '📖 Guide' },
]

/**
 * « Défends la ferme »: the menu (campaign, daily challenge, endless and its
 * weekly board, workshop, guide) and, once a game starts, the game full screen.
 */
export default function DefenseScreen() {
  const open = useCoop((s) => s.open)
  const coop = useCoop((s) => s.coop)
  const [tab, setTab] = useState('maps')
  const [setup, setSetup] = useState(null)
  const [round, setRound] = useState(0)

  useEffect(() => {
    try {
      localStorage.setItem('poule_defense_seen', '1')
    } catch {
      // private mode: the badge stays
    }
  }, [])

  useEffect(() => {
    let close = null
    let gone = false
    open().then((stop) => (gone ? stop() : (close = stop)))
    return () => {
      gone = true
      close?.()
    }
  }, [open])

  if (!coop) return <main className="screen" aria-busy="true" />
  const d = P.defenseOf(coop)
  const now = Date.now()

  if (setup) {
    const index = MAPS.findIndex((m) => m.id === setup.map.id)
    const next = setup.mode === 'map' && index < MAPS.length - 1 ? MAPS[index + 1] : null
    return (
      <Game
        key={round}
        setup={setup}
        tech={d.tech}
        towers={P.towersOpen(coop)}
        tutorial={d.played === 0 && setup.map.id === MAPS[0].id && setup.mode === 'map'}
        onExit={() => setSetup(null)}
        onRetry={() => setRound((n) => n + 1)}
        onNext={next && P.mapOpen(useCoop.getState().coop, index + 1) ? () => (setSetup({ mode: 'map', map: next, seed: round + 1 }), setRound((n) => n + 1)) : null}
      />
    )
  }

  const start = (s) => {
    setSetup({ seed: Date.now() % 100000, ...s })
    setRound((n) => n + 1)
  }

  return (
    <main className="screen def-menu">
      <section className="def-hero">
        <p className="def-hero__art" aria-hidden="true">
          🦊 🌽 🐔 🐕 🏠
        </p>
        <h1>Défends la ferme</h1>
        <p>Les renards veulent tes œufs : place tes poules et tes chiens le long du chemin, et tiens jusqu’à la dernière vague.</p>
        <p className="def-hero__chips">
          <span>
            ⭐ {P.totalStars(coop)}/{MAPS.length * STARS_PER_MAP}
          </span>
          <span>🎖️ {d.medals}</span>
          <span>🦊 {d.kills} vaincus</span>
        </p>
        {P.nextTower(coop) && (
          <p className="def-hero__next">
            Prochaine défense : {P.nextTower(coop).icon} <b>{P.nextTower(coop).label}</b> à {P.nextTower(coop).unlock} ⭐
          </p>
        )}
      </section>

      <div className="segmented def-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === 'daily' && !P.dailyDone(coop, now) && <i className="coop-sections__dot" />}
          </button>
        ))}
      </div>

      {tab === 'maps' && <Maps coop={coop} onPlay={(map) => start({ mode: 'map', map })} />}
      {tab === 'daily' && <Daily coop={coop} now={now} onPlay={(daily) => start({ mode: 'daily', map: daily.map, mods: { ...daily.twist.mods, seed: daily.day }, waves: daily.waves, twist: daily.twist, seed: daily.seed })} />}
      {tab === 'endless' && <Endless coop={coop} now={now} onPlay={(map) => start({ mode: 'endless', map })} />}
      {tab === 'workshop' && <Workshop coop={coop} />}
      {tab === 'guide' && <Guide />}
    </main>
  )
}

function Maps({ coop, onPlay }) {
  const d = P.defenseOf(coop)
  return (
    <ul className="def-maps">
      {MAPS.map((map, i) => {
        const open = P.mapOpen(coop, i)
        const stars = d.stars[map.id] ?? 0
        return (
          <li key={map.id} className={`card def-map${open ? '' : ' is-locked'}`} style={{ '--map': map.theme.grass, '--path': map.theme.path }}>
            <span className="def-map__icon" aria-hidden="true">
              {open ? map.icon : '🔒'}
            </span>
            <div className="def-map__body">
              <b>
                {i + 1}. {map.label}
              </b>
              <small>{open ? map.blurb : `Gagne « ${MAPS[i - 1].label} » pour l’ouvrir.`}</small>
              <span className="def-map__meta">
                <span className="def-stars" aria-label={`${stars} étoiles sur 3`}>
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={n <= stars ? 'is-on' : ''}>
                      ★
                    </span>
                  ))}
                </span>
                {map.waves} vagues
                {stars === 0 && open && ` · 1re victoire : +${MEDALS.win} 🎖️ et des cadeaux pour ta ferme`}
              </span>
            </div>
            <button type="button" className="def-play" disabled={!open} onClick={() => onPlay(map)}>
              {stars ? 'Rejouer' : 'Jouer'}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Daily({ coop, now, onPlay }) {
  const daily = P.dailyOf(now)
  const done = P.dailyDone(coop, now)
  return (
    <section className="card def-daily">
      <p className="def-daily__twist" aria-hidden="true">
        {daily.twist.icon}
      </p>
      <h2>Défi du jour</h2>
      <p>
        <b>
          {daily.map.icon} {daily.map.label}
        </b>{' '}
        · {daily.waves} vagues
      </p>
      <p className="def-daily__rule">
        <b>{daily.twist.label}</b> — {daily.twist.detail}
      </p>
      <p className="muted">
        Le même pour tout le monde aujourd’hui. Réussi : +{MEDALS.daily} 🎖️, un ticket et un boost Œufs dorés pour ta ferme (une fois par jour).
      </p>
      <button type="button" className="big big--play" onClick={() => onPlay(daily)}>
        {done ? 'Rejouer (déjà réussi ✓)' : 'Relever le défi'}
      </button>
    </section>
  )
}

function Endless({ coop, now, onPlay }) {
  const defenseBoard = useAccount((s) => s.defenseBoard)
  const [board, setBoard] = useState(null)
  const week = P.defenseWeek(now)
  const d = P.defenseOf(coop)
  const open = P.endlessOpen(coop)
  useEffect(() => {
    let live = true
    defenseBoard?.()
      .then((rows) => live && setBoard(rows))
      .catch(() => live && setBoard([]))
    return () => {
      live = false
    }
  }, [defenseBoard])
  return (
    <>
      <section className="card def-daily">
        <p className="def-daily__twist" aria-hidden="true">
          🌊
        </p>
        <h2>Mode infini</h2>
        <p>
          Carte de la semaine :{' '}
          <b>
            {week.map.icon} {week.map.label}
          </b>
        </p>
        <p className="muted">
          Les vagues ne s’arrêtent jamais et grossissent sans fin. Tiens le plus longtemps possible : +1 🎖️ toutes les 5 vagues de record, un ticket toutes les 10.
        </p>
        <p>
          Ton record cette semaine : <b>{P.weekBest(coop, now) || '—'}</b>
          {d.best[week.map.id] ? ` · de tous les temps : ${d.best[week.map.id]}` : ''}
        </p>
        <button type="button" className="big big--play" disabled={!open} onClick={() => onPlay(week.map)}>
          {open ? 'Jouer en infini' : `🔒 Gagne « ${MAPS[0].label} » d’abord`}
        </button>
      </section>
      <section className="card def-board-list">
        <h2>🏆 Classement de la semaine</h2>
        {board == null ? (
          <p className="muted">Chargement…</p>
        ) : board.length === 0 ? (
          <p className="muted">Personne encore cette semaine : à toi d’ouvrir le bal !</p>
        ) : (
          <ol>
            {board.map((row, i) => (
              <li key={row.uid ?? i}>
                <span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span> <b>{row.pseudo}</b> <i>vague {row.wave}</i>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}

function Workshop({ coop }) {
  const buy = useCoop((s) => s.buyDefenseTech)
  const d = P.defenseOf(coop)
  return (
    <section className="card def-workshop">
      <h2>🎖️ Atelier · {d.medals} médaille{d.medals > 1 ? 's' : ''}</h2>
      <p className="muted">
        Des améliorations pour toujours. Les médailles se gagnent avec les étoiles (+{MEDALS.star} chacune), la première victoire d’une carte (+{MEDALS.win}), le défi du jour (+
        {MEDALS.daily}) et les records en infini.
      </p>
      <ul className="coop-list">
        {TECH.map((t) => {
          const level = P.techLevel(coop, t.id)
          const cost = P.techCost(coop, t.id)
          return (
            <li key={t.id} className="coop-row">
              <span className="coop-row__icon" aria-hidden="true">
                {t.icon}
              </span>
              <div className="coop-row__body">
                <b>
                  {t.label} <small className="muted">{'●'.repeat(level)}{'○'.repeat(t.max - level)}</small>
                </b>
                <small className="muted">{t.detail}</small>
              </div>
              <button type="button" className="coop-buy" disabled={cost == null || d.medals < cost} onClick={() => buy(t.id)}>
                {cost == null ? 'Max' : `🎖️ ${cost}`}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Guide() {
  return (
    <>
      <section className="card def-guide">
        <h2>🛡️ Tes défenses</h2>
        <ul>
          {TOWERS.map((t) => (
            <li key={t.id}>
              <span aria-hidden="true">{t.icon}</span>
              <div>
                <b>
                  {t.label} · 🪙 {t.cost[0]}
                  {t.unlock ? ` · s’ouvre à ${t.unlock} ⭐` : ''}
                </b>
                <small>{t.detail}</small>
                <small>
                  ⭐ Niveau 4, {t.special.label} : {t.special.detail}
                </small>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="card def-guide">
        <h2>🦊 Les ennemis</h2>
        <ul>
          {ENEMIES.map((e) => (
            <li key={e.id}>
              <span aria-hidden="true">
                {e.crown ? '👑' : ''}
                {e.icon}
              </span>
              <div>
                <b>
                  {e.label}
                  {e.boss ? ' · boss' : ''}
                </b>
                <small>{e.detail ?? 'L’ennemi de base.'}</small>
                <small>Prend {e.lives} œuf{e.lives > 1 ? 's' : ''} s’il atteint le poulailler.</small>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="card def-guide">
        <h2>💡 Astuces</h2>
        <ul className="def-guide__tips">
          <li>Touche une tour pour l’améliorer, choisir sa cible ou la revendre.</li>
          <li>Les sorts de la poule (🥚 Pluie d’œufs, 📣 Cot-cot !) se rechargent tout seuls : sers-t’en dans les moments chauds.</li>
          <li>Lancer la vague en avance rapporte des pièces.</li>
          <li>3 étoiles : finir avec au moins 18 œufs sur 20. Les étoiles ouvrent de nouvelles défenses.</li>
          <li>Glisse le doigt pour te déplacer sur le plateau, pince ou utilise + et − pour zoomer.</li>
        </ul>
      </section>
    </>
  )
}

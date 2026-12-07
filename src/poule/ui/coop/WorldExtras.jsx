import { useEffect, useState } from 'react'
import { DECOS } from '../../config/farm.js'
import { CONSTELLATIONS, COUNTER, DREAM, FROST, STARS_PER, TIDE, VEIN, WORLD_STEPS, worldById } from '../../config/worlds.js'
import * as rules from '../../domain/worlds.js'
import { useCoop } from '../../state/useCoop.js'
import { eggs } from './format.js'

const clock = (seconds) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.ceil((seconds % 3600) / 60)
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`
}

/** Ticks every second while shown (timers of the tide, the vein…). */
function useNow() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

/** What a world gives the farm, in a line. */
export function perkLine(coop, world) {
  const value = Math.round(rules.perkOf(coop, world.id) * 100)
  return `${world.perk.label} ${world.perk.minus ? '−' : '+'}${value} %`
}

/** The world's tabs under its stage: its mechanic, its counter, its milestones. */
export function WorldExtras({ coop, tab }) {
  const world = worldById(coop.world)
  if (tab === 'fx') return <Mechanic coop={coop} world={world} />
  if (tab === 'shop') return <Counter coop={coop} world={world} />
  if (tab === 'steps') return <Steps coop={coop} world={world} />
  return null
}

/** How many things wait in a world's tabs (for their dots). */
export function worldBadges(coop, id, now) {
  return {
    fx:
      (id === 'pole' && rules.iceOf(coop) >= rules.iceCap(coop) * 0.5 && rules.iceOf(coop) > 0) ||
      (id === 'desert' && rules.veinReady(coop, now)) ||
      (id === 'island' && rules.tideOn(now)),
    steps: WORLD_STEPS.some((_, i) => rules.stepReady(coop, id, i)),
  }
}

function Mechanic({ coop, world }) {
  const now = useNow()
  const m = world.mechanic
  return (
    <section className="card coop-goal world-fx">
      <h2>
        {m.icon} {m.label}
      </h2>
      <p className="muted">{m.detail}</p>
      {world.id === 'island' && <Tide now={now} />}
      {world.id === 'pole' && <Frost coop={coop} />}
      {world.id === 'desert' && <Vein coop={coop} now={now} />}
      {world.id === 'city' && <Automata coop={coop} />}
      {world.id === 'nebula' && <Stars coop={coop} />}
      {world.id === 'dream' && (
        <p className="world-fx__state">
          💤 Après {DREAM.hours} h d’absence, le Pays des Songes produit ×{DREAM.factor} pendant tout le temps où tu étais parti.
        </p>
      )}
      <p className="world-fx__perk">
        🐔 Pour ta ferme : <b>{perkLine(coop, world)}</b> (niveau {rules.worldLevel(coop, world.id)}, +{Math.round(world.perk.per * 100)} % par niveau,
        jusqu’à {Math.round(world.perk.max * 100)} %)
      </p>
    </section>
  )
}

function Tide({ now }) {
  const high = rules.tideOn(now)
  return (
    <p className={`world-fx__state${high ? ' is-on' : ''}`}>
      {high ? `🌊 Marée haute : ×${TIDE.factor} encore ${clock(rules.tideLeft(now))}` : `🏖️ Marée basse · la mer monte dans ${clock(rules.tideLeft(now))}`}
    </p>
  )
}

function Frost({ coop }) {
  const breakIce = useCoop((s) => s.breakIce)
  const ice = rules.iceOf(coop)
  const cap = rules.iceCap(coop)
  return (
    <>
      <i className="coop-progress" style={{ '--ratio': cap > 0 ? Math.min(1, ice / cap) : 0 }} />
      <p className="world-fx__state">
        🧊 {eggs(ice)} ❄️ gelés {cap > 0 && ice >= cap ? '· plein, la glace ne grossit plus !' : `· jusqu’à ${FROST.capHours} h de production`}
      </p>
      <button type="button" className="big big--buy" disabled={ice <= 0} onClick={breakIce}>
        Briser la glace · +{eggs(ice * FROST.factor)} ❄️
      </button>
    </>
  )
}

function Vein({ coop, now }) {
  const dig = useCoop((s) => s.digVein)
  const [hits, setHits] = useState(0)
  const ready = rules.veinReady(coop, now)
  if (!ready) return <p className="world-fx__state">⛏️ Filon creusé · le prochain dans {clock(rules.veinNext(now))}</p>
  return (
    <>
      <p className="world-fx__state is-on">✨ Un filon brille ! +{eggs(rules.veinReward(coop))} 🪙</p>
      <i className="coop-progress" style={{ '--ratio': hits / VEIN.hits }} />
      <button
        type="button"
        className="big big--buy world-fx__dig"
        onPointerDown={(e) => {
          e.preventDefault()
          if (!e.isTrusted) return
          if (hits + 1 >= VEIN.hits) {
            setHits(0)
            dig()
          } else setHits(hits + 1)
        }}
      >
        ⛏️ Coup de pioche ({hits}/{VEIN.hits})
      </button>
    </>
  )
}

function Automata({ coop }) {
  const toggle = useCoop((s) => s.toggleAutomata)
  if (!rules.automataUnlocked(coop)) return <p className="world-fx__state">🔒 Achète une 🤖 Poule-robot pour réveiller les automates.</p>
  const on = rules.automataOn(coop)
  return (
    <>
      <p className={`world-fx__state${on ? ' is-on' : ''}`}>
        {on ? '🤖 Les automates achètent dans tous les mondes (quand un bâtiment coûte moins de 10 % de la monnaie)' : '😴 Automates à l’arrêt'}
      </p>
      <button type="button" className="big" onClick={toggle}>
        {on ? 'Arrêter les automates' : 'Allumer les automates'}
      </button>
    </>
  )
}

function Stars({ coop }) {
  const buy = useCoop((s) => s.buyStar)
  const cost = rules.starCost(coop)
  const can = coop.worlds.nebula.amount >= cost
  return (
    <>
      <p className="world-fx__state">Prochaine étoile : ✨ {eggs(cost)} (chaque étoile achetée fait monter le prix)</p>
      <ul className="world-stars">
        {CONSTELLATIONS.map((c) => {
          const n = rules.starsOf(coop, c.id)
          const full = n >= STARS_PER
          return (
            <li key={c.id} className={full ? 'is-full' : ''}>
              <span className="world-stars__icon" aria-hidden="true">
                {c.icon}
              </span>
              <div>
                <b>{c.label}</b>
                <small>
                  {c.detail} +{Math.round(c.per * 100)} % par étoile, +{Math.round(c.full * 100)} % complète
                </small>
                <span className="world-stars__dots" aria-label={`${n} étoiles sur ${STARS_PER}`}>
                  {Array.from({ length: STARS_PER }, (_, i) => (i < n ? '★' : '☆')).join(' ')}
                </span>
              </div>
              <button type="button" className="coop-buy" disabled={full || !can} onClick={() => buy(c.id)}>
                {full ? 'Complète' : `✨ ${eggs(cost)}`}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Counter({ coop, world }) {
  const buy = useCoop((s) => s.buyOffer)
  const now = Date.now()
  const cur = world.currency
  const decos = DECOS.filter((d) => d.world === world.id)
  return (
    <section className="card coop-goal">
      <h2>🏪 Comptoir</h2>
      <p className="muted">Ta monnaie de monde achète pour la ferme. Le prix double à chaque achat et repart à zéro chaque jour.</p>
      <ul className="coop-list">
        {COUNTER[world.id].map((offer) => {
          const done = rules.offerBought(coop, world.id, offer, now)
          const price = rules.offerPrice(coop, world.id, offer, now)
          const left = offer.max - done
          return (
            <li key={offer.id} className="coop-row">
              <span className="coop-row__icon" aria-hidden="true">
                {offer.icon}
              </span>
              <div className="coop-row__body">
                <b>{offer.label}</b>
                <small className="muted">{left > 0 ? `Encore ${left} aujourd’hui` : 'Plus rien aujourd’hui, reviens demain'}</small>
              </div>
              <button type="button" className="coop-buy" disabled={left <= 0 || coop.worlds[world.id].amount < price} onClick={() => buy(world.id, offer.id)}>
                {cur.icon} {eggs(price)}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="muted">
        🛠️ Décos du monde pour ta ferme ({decos.map((d) => d.icon).join(' ')}) : dans Décor, payées en {cur.icon} {cur.label}.
      </p>
    </section>
  )
}

function Steps({ coop, world }) {
  const claim = useCoop((s) => s.claimWorldStep)
  const cur = world.currency
  const lifetime = coop.worlds[world.id].lifetime
  return (
    <section className="card coop-goal">
      <h2>🏅 Paliers du monde</h2>
      <p className="muted">Selon tout ce que le monde a produit. Chaque palier se réclame une fois, pour toujours.</p>
      <ul className="coop-list">
        {WORLD_STEPS.map((step, i) => {
          const at = rules.stepAt(world.id, i)
          const done = rules.stepClaimed(coop, world.id, i)
          const ready = rules.stepReady(coop, world.id, i)
          return (
            <li key={step.at} className={`coop-row${done ? ' is-done' : ''}`}>
              <span className="coop-row__icon" aria-hidden="true">
                {step.monument ? DECOS.find((d) => d.id === `monument-${world.id}`).icon : step.icon}
              </span>
              <div className="coop-row__body">
                <b>{step.monument ? `${DECOS.find((d) => d.id === `monument-${world.id}`).label} (déco de ferme)` : step.label}</b>
                <small className="muted">
                  {cur.icon} {eggs(Math.min(lifetime, at))} / {eggs(at)} produits
                </small>
                {!done && <i className="coop-progress" style={{ '--ratio': Math.min(1, lifetime / at) }} />}
              </div>
              <button type="button" className="coop-buy" disabled={!ready} onClick={() => claim(world.id, i)}>
                {done ? '✓' : ready ? 'Prendre' : '🔒'}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

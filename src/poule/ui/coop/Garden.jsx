import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { GARDEN_SIDE, PICK_RETURN, PLANTS, STOCK_MAX, STOCK_SLOT, STOCKS } from '../../config/garden.js'
import * as rules from '../../domain/coop.js'
import * as g from '../../domain/garden.js'
import { useCoop } from '../../state/useCoop.js'
import { duration, eggs } from './format.js'

const PLANT = new Map(PLANTS.map((p) => [p.id, p]))

/** The vegetable garden: plots, seeds known, and the hybrids still to find. */
export default function Garden({ coop, now }) {
  const s = useCoop(useShallow((st) => ({ plant: st.plantSeed, pick: st.pickPlot })))
  const garden = g.gardenOf(coop)
  const [seed, setSeed] = useState(garden.known[0])
  const pps = rules.production(coop)
  const active = ['prod', 'golden', 'tap', 'offline', 'frenzy', 'hatch'].map((k) => [k, g.gardenEffect(coop, k, now)]).filter(([, v]) => v > 0)
  const label = { prod: 'production', golden: 'œufs dorés', tap: 'toucher', offline: 'hors ligne', frenzy: 's de frénésie', hatch: 'couveuse' }
  return (
    <section className="card garden">
      <h3 className="sheet__h">🌱 Potager</h3>
      <p className="muted">
        Plante, attends, et profite du bonus tant que la plante est mûre. Deux plantes mûres côte à côte peuvent faire pousser une graine hybride sur une case vide à côté d’elles…
      </p>
      {active.length > 0 && (
        <p className="garden__bonus">
          En ce moment :{' '}
          {active.map(([k, v]) => (k === 'frenzy' ? `+${v} ${label[k]}` : `${k === 'hatch' ? '−' : '+'}${Math.round(v * 100)} % ${label[k]}`)).join(' · ')}
        </p>
      )}
      <div className="garden__plots" style={{ gridTemplateColumns: `repeat(${GARDEN_SIDE}, 1fr)` }}>
        {garden.plots.map((plot, i) => {
          const st = g.plotState(plot, now)
          return (
            <button
              key={i}
              type="button"
              className={`garden__plot is-${st.stage}`}
              onClick={() => (st.stage === 'ripe' || st.stage === 'withered' ? s.pick(i) : st.stage === 'empty' && seed && s.plant(i, seed))}
              aria-label={st.plant ? `${st.plant.label} (${st.stage})` : 'Case vide'}
            >
              {st.stage === 'empty' && <span className="garden__plus">+</span>}
              {st.stage === 'growing' && (
                <>
                  <span className="garden__sprout">🌱</span>
                  <i style={{ width: `${Math.round(st.progress * 100)}%` }} />
                  <small>{duration((st.ripeAt - now) / 1000)}</small>
                </>
              )}
              {st.stage === 'ripe' && (
                <>
                  <span className="garden__ripe">{st.plant.icon}</span>
                  <small>{duration((st.until - now) / 1000)}</small>
                </>
              )}
              {st.stage === 'withered' && <span className="garden__dead">🥀</span>}
            </button>
          )
        })}
      </div>
      <p className="muted garden__tip">Touche une plante mûre pour la cueillir (×{PICK_RETURN} le prix de sa graine) ; elle ne donne alors plus son bonus.</p>
      <h3 className="sheet__h">Graines</h3>
      <ul className="garden__seeds">
        {PLANTS.map((p) =>
          garden.known.includes(p.id) ? (
            <li key={p.id}>
              <button type="button" aria-pressed={seed === p.id} onClick={() => setSeed(p.id)} disabled={coop.eggs < g.seedCost(p.id, pps)}>
                <span aria-hidden="true">{p.icon}</span>
                <b>{p.label}</b>
                <small>{p.detail}</small>
                <small>
                  ⏱️ {p.grow} min · 🥚 {eggs(g.seedCost(p.id, pps))}
                </small>
              </button>
            </li>
          ) : (
            <li key={p.id} className="is-unknown">
              <span aria-hidden="true">❔</span>
              <b>{p.rare ? 'Hybride rare' : 'Hybride'}</b>
              <small>{p.parents.map((id) => (garden.known.includes(id) ? PLANT.get(id).icon : '❔')).join(' + ')}</small>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}

function Chart({ points }) {
  const max = Math.max(...points)
  const min = Math.min(...points)
  const y = (v) => 36 - ((v - min) / (max - min || 1)) * 32
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${(i / (points.length - 1)) * 120},${y(v).toFixed(1)}`).join(' ')
  const up = points.at(-1) >= points.at(-2)
  return (
    <svg viewBox="0 0 120 40" preserveAspectRatio="none" className="bourse__chart" aria-hidden="true">
      <path d={d} fill="none" stroke={up ? 'var(--mint-deep, #1f9a58)' : 'var(--red, #ff5a5f)'} strokeWidth="2" />
    </svg>
  )
}

/** The egg exchange: prices move every few minutes, the same for everyone. */
export function Bourse({ coop, now }) {
  const s = useCoop(useShallow((st) => ({ buy: st.buyStock, sell: st.sellStock })))
  const pps = rules.production(coop)
  const next = (Math.floor(now / (STOCK_SLOT * 60_000)) + 1) * STOCK_SLOT * 60_000
  return (
    <section className="card bourse">
      <h3 className="sheet__h">📈 Bourse aux œufs</h3>
      <p className="muted">
        Les prix bougent toutes les {STOCK_SLOT} minutes, pareil pour tout le monde. Achète bas, revends haut ! (Le prix suit ta production au moment de l’achat ; {STOCK_MAX} lots
        au plus par produit.) Prochain cours dans {duration((next - now) / 1000)}.
      </p>
      {pps <= 0 && <p className="note">Il faut une ferme qui pond pour jouer en bourse.</p>}
      <ul className="bourse__list">
        {STOCKS.map((good) => {
          const history = g.stockHistory(good.id, now)
          const price = history.at(-1)
          const held = g.holding(coop, good.id)
          const value = price * (held.rate ?? pps) * held.n
          const change = (price / history.at(-2) - 1) * 100
          return (
            <li key={good.id}>
              <div className="bourse__head">
                <span aria-hidden="true">{good.icon}</span>
                <b>{good.label}</b>
                <span className={change >= 0 ? 'is-up' : 'is-down'}>
                  {change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(1).replace('.', ',')} %
                </span>
                <span className="bourse__price">🥚 {eggs(price * pps)}</span>
              </div>
              <Chart points={history} />
              <div className="bourse__row">
                <small>
                  {held.n ? `${held.n} lot${held.n > 1 ? 's' : ''} · vaut ${eggs(value)} (${value >= held.paid ? '+' : '−'}${eggs(Math.abs(value - held.paid))})` : 'Aucun lot'}
                </small>
                <button type="button" className="coop-buy coop-buy--ghost" disabled={!held.n} onClick={() => s.sell(good.id, held.n)}>
                  Tout vendre
                </button>
                <button type="button" className="coop-buy" disabled={held.n >= STOCK_MAX || coop.eggs < price * pps} onClick={() => s.buy(good.id, 1)}>
                  Acheter 1
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

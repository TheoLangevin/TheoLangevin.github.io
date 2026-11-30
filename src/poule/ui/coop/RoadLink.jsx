import { useShallow } from 'zustand/react/shallow'
import { FED_MINUTES, FED_MULTIPLIER, FEED_COST, OMELETTE_MAX, OMELETTE_XP } from '../../config/coop.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'
import { usePoule } from '../../state/usePoule.js'
import { duration, eggs } from './format.js'

/** The road and the coop, linked: grain from the road feeds the hens; omelettes from the coop boost the road. */
export default function RoadLink({ coop }) {
  const s = useCoop(useShallow((st) => ({ feed: st.feed, cook: st.cook })))
  const link = usePoule((st) => st.coopLink) ?? { omelettes: 0, xpBonus: 0 }
  const now = Date.now()
  const fed = rules.isFed(coop, now)
  const cost = rules.omeletteCost(coop)
  return (
    <section className="card roadlink">
      <div className="roadlink__side">
        <b>🌾 Mangeoire</b>
        <small className="muted">
          {fed
            ? `Poules nourries : production ×${FED_MULTIPLIER} encore ${duration((coop.fedUntil - now) / 1000)}`
            : `Gagne du grain en traversant la route : ${FEED_COST} grains = ×${FED_MULTIPLIER} pendant ${FED_MINUTES} min`}
        </small>
        <button type="button" className="coop-buy" disabled={!rules.feed(coop, now)} onClick={s.feed}>
          Nourrir · 🌾 {FEED_COST} <small>({eggs(coop.grain)} en stock)</small>
        </button>
      </div>
      <div className="roadlink__side">
        <b>🍳 Cuisine</b>
        <small className="muted">
          Une omelette = +{Math.round(OMELETTE_XP * 100)} % d’XP à ta prochaine partie. Trophées : +
          {Math.round(link.xpBonus * 1000) / 10} % d’XP sur la route.
        </small>
        <button type="button" className="coop-buy" disabled={coop.eggs < cost || link.omelettes >= OMELETTE_MAX} onClick={s.cook}>
          Cuisiner · 🥚 {eggs(cost)} <small>({link.omelettes}/{OMELETTE_MAX} prêtes)</small>
        </button>
      </div>
    </section>
  )
}

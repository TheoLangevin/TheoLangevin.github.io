import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { FED_MINUTES, FED_MULTIPLIER, FEED_COST, OMELETTE_MAX, OMELETTE_XP } from '../../config/coop.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'
import { usePoule } from '../../state/usePoule.js'
import { duration, eggs } from './format.js'

/**
 * The road and the coop, linked, in one slim bar: grain from the road feeds
 * the hens; omelettes from the coop boost the road. « ? » explains.
 */
export default function RoadLink({ coop }) {
  const s = useCoop(useShallow((st) => ({ feed: st.feed, cook: st.cook })))
  const link = usePoule((st) => st.coopLink) ?? { omelettes: 0, xpBonus: 0 }
  const [help, setHelp] = useState(false)
  const now = Date.now()
  const fed = rules.isFed(coop, now)
  const cost = rules.omeletteCost(coop)
  return (
    <section className="roadlink" aria-label="La route et la ferme">
      <button type="button" className="roadlink__btn" disabled={!rules.feed(coop, now)} onClick={s.feed}>
        <span aria-hidden="true">🌾</span>
        <span>
          <b>{fed ? `Nourries ×${FED_MULTIPLIER}` : 'Nourrir'}</b>
          <small>{fed ? `encore ${duration((coop.fedUntil - now) / 1000)}` : `${eggs(coop.grain)} grains · coût ${FEED_COST}`}</small>
        </span>
      </button>
      <button type="button" className="roadlink__btn" disabled={coop.eggs < cost || link.omelettes >= OMELETTE_MAX} onClick={s.cook}>
        <span aria-hidden="true">🍳</span>
        <span>
          <b>Omelette</b>
          <small>
            {link.omelettes}/{OMELETTE_MAX} · 🥚 {eggs(cost)}
          </small>
        </span>
      </button>
      <button type="button" className="roadlink__help" aria-expanded={help} aria-label="À quoi ça sert ?" onClick={() => setHelp(!help)}>
        ?
      </button>
      {help && (
        <p className="roadlink__note">
          Traverser la route rapporte du grain : {FEED_COST} grains = production ×{FED_MULTIPLIER} pendant {FED_MINUTES} min. Une omelette donne +
          {Math.round(OMELETTE_XP * 100)} % d’XP à ta prochaine partie ; tes trophées ajoutent +{Math.round(link.xpBonus * 1000) / 10} % d’XP sur la route.
        </p>
      )}
    </section>
  )
}

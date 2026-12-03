import { COOP_PRIZES, PITY, coopOdds } from '../../domain/wheel.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'
import { WheelDialog } from '../events/DailyWheel.jsx'
import { eggs as eggLabel } from './format.js'

/** The farm's wheel (« Roue du poulailler »): one free spin a day, farm prizes. */
export default function CoopWheel({ onClose }) {
  const coop = useCoop((s) => s.coop)
  const spin = useCoop((s) => s.spinCoopWheel)
  if (!coop) return null
  return (
    <WheelDialog
      title="🎡 Roue du poulailler"
      intro={`Un tour gratuit par jour pour ta ferme. Un lot rare ✨ est garanti au moins tous les ${PITY} tours${coop.wheelDry ? ` (encore ${PITY - coop.wheelDry} au plus)` : ''}.`}
      slices={COOP_PRIZES}
      spun={rules.coopWheelSpun(coop, Date.now())}
      oddsList={coopOdds()}
      onClose={onClose}
      spin={() => {
        const got = spin()
        if (!got) return null
        const { prize } = got
        const parts = []
        if (got.eggs) parts.push(`${eggLabel(got.eggs)} œufs`)
        for (const born of got.hatched) parts.push(`${born.hen.icon} ${born.hen.label} est née${born.twin ? ` (+ ${born.twin.label})` : ''}`)
        if (got.deco) parts.push(`${got.deco.icon} ${got.deco.label} dans ta remise`)
        if (prize.feathers) parts.push(`🪶 +${prize.feathers}`)
        if (prize.boost) parts.push('dans ton sac de boosts 🎒')
        const detail = parts.join(' · ') || 'Ajouté à ta ferme'
        return { prize, detail }
      }}
    />
  )
}

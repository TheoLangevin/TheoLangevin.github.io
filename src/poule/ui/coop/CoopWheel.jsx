import { COOP_PRIZES, coopOdds } from '../../domain/wheel.js'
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
      intro="Un tour gratuit par jour pour ta ferme : œufs, grains, tickets, décorations… et parfois une éclosion offerte ou des plumes d’or ✨."
      slices={COOP_PRIZES}
      spun={rules.coopWheelSpun(coop, Date.now())}
      oddsList={coopOdds()}
      onClose={onClose}
      spin={() => {
        const got = spin()
        if (!got) return null
        const { prize } = got
        const detail = prize.eggsMinutes || got.eggs
          ? `${eggLabel(got.eggs)} œufs pour ta ferme`
          : got.hatched
            ? `${got.hatched.hen.icon} ${got.hatched.hen.label} est née !${got.hatched.twin ? ` Et une jumelle : ${got.hatched.twin.label} !` : ''}`
            : got.deco
              ? `${got.deco.icon} ${got.deco.label} dans ta remise (🛠️ Aménager)`
              : 'Ajouté à ta ferme'
        return { prize, detail }
      }}
    />
  )
}

import { useAccount } from '../../state/useAccount.js'
import { usePoule } from '../../state/usePoule.js'
import { BagIcon, EggIcon, HomeIcon, TriangleIcon, TrophyIcon } from '../icons.jsx'

const LEFT = [
  { id: 'accueil', label: 'Accueil', Icon: HomeIcon },
  { id: 'poulailler', label: 'Ferme', Icon: EggIcon },
]
const RIGHT = [
  { id: 'classement', label: 'Social', Icon: TrophyIcon },
  { id: 'boutique', label: 'Boutique', Icon: BagIcon },
]

/** A floating bar: four places and, in the middle, the big Jouer button. A dot flags what waits. */
export default function TabBar({ route, go }) {
  const reward = useAccount(
    (state) =>
      Boolean(state.pendingReward) ||
      state.duels.list.some((duel) => duel.state === 'open' && duel.to.uid === state.user?.uid),
  )
  const inRound = usePoule((state) => Boolean(state.round))
  const farmNew = usePoule((state) => state.coopLink != null && !state.coopLink.visited)
  const badges = { classement: reward, poulailler: farmNew && route !== 'poulailler' }
  const tab = ({ id, label, Icon }) => (
    <button key={id} type="button" className="tabbar__tab" aria-current={route === id ? 'page' : undefined} onClick={() => go(id)}>
      <span className="tabbar__icon">
        <Icon />
        {badges[id] && <i className="tabbar__badge" aria-label="nouveau" />}
      </span>
      <span className="tabbar__label">{label}</span>
    </button>
  )

  return (
    <nav className="tabbar" aria-label="Écrans">
      <div className="tabbar__pill">
        {LEFT.map(tab)}
        <span aria-hidden="true" />
        {RIGHT.map(tab)}
      </div>
      <button
        type="button"
        className={`tabbar__play${inRound ? ' is-live' : ''}`}
        aria-current={route === 'jouer' ? 'page' : undefined}
        onClick={() => go('jouer')}
      >
        <TriangleIcon size={26} />
        <span>{inRound ? 'EN COURS' : 'JOUER'}</span>
      </button>
    </nav>
  )
}

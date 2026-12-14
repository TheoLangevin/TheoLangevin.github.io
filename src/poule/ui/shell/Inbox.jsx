import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { adventOn } from '../../domain/advent.js'
import { useAccount } from '../../state/useAccount.js'
import { usePoule } from '../../state/usePoule.js'
import { useCoop } from '../../state/useCoop.js'
import * as rules from '../../domain/coop.js'
import { plotState } from '../../domain/garden.js'
import * as worldRules from '../../domain/worlds.js'
import * as defenseRules from '../../domain/defense/progress.js'
import * as parkRules from '../../domain/park/park.js'
import { BOOSTS } from '../../config/boosts.js'
import Dialog from '../account/Dialog.jsx'
import { hasMissionReward } from '../missions/MissionsSheet.jsx'

/**
 * Everything that waits for the player, in one place: what can be collected
 * now (counted on the top bar) and what is on today.
 */
export function useInbox(go) {
  const p = usePoule(
    useShallow((state) => ({
      ready: state.phase === 'ready',
      reward: hasMissionReward(state),
      missions: state.missions,
      daily: state.daily,
      grain: state.coopLink?.grain ?? 0,
      omelettes: state.coopLink?.omelettes ?? 0,
      advent: state.advent,
      loadAdvent: state.loadAdvent,
      setChallenge: state.setChallenge,
      openMissions: state.openMissions,
      wheelInfo: state.wheelInfo,
      openWheel: state.openWheel,
      balance: state.balanceCents,
      inRound: Boolean(state.round),
    })),
  )
  const a = useAccount(
    useShallow((state) => ({
      pending: Boolean(state.pendingReward),
      duels: state.duels.list.filter((duel) => duel.state === 'open' && duel.to.uid === state.user?.uid).length,
    })),
  )
  const coop = useCoop((state) => state.coop)
  const noel = adventOn(Date.now())
  useEffect(() => {
    if (p.ready && noel) p.loadAdvent()
  }, [p.ready, noel, p.loadAdvent])

  const now = []
  const today = []
  if (noel && p.advent?.boxes.some((box) => box.state === 'today'))
    now.push({ id: 'advent', icon: '🎄', title: 'Calendrier de l’Avent', detail: 'La case du jour t’attend', action: 'Ouvrir', run: () => go('noel') })
  if (!p.wheelInfo().spun) now.push({ id: 'wheel', icon: '🎡', title: 'Roue du jour', detail: 'Ton tour gratuit t’attend', action: 'Tourner', run: () => p.openWheel(true) })
  if (p.reward) now.push({ id: 'missions', icon: '🎯', title: 'Récompense à prendre', detail: 'Missions et bonus du jour', action: 'Prendre', run: () => p.openMissions(true) })
  if (a.pending) now.push({ id: 'league', icon: '🏆', title: 'Résultats de ligue', detail: 'Ta récompense est arrivée', action: 'Voir', run: () => go('classement') })
  if (a.duels) now.push({ id: 'duels', icon: '⚔️', title: `${a.duels} duel${a.duels > 1 ? 's' : ''} pour toi`, detail: 'Un joueur te défie', action: 'Répondre', run: () => go('classement') })
  if (p.daily?.left > 0)
    today.push({
      id: 'daily',
      icon: p.daily.tournament ? '🏆' : '🏁',
      title: p.daily.tournament ? 'Tournoi du week-end' : 'Défi du jour',
      detail: `${p.daily.mode.label} · ${p.daily.left} essai${p.daily.left > 1 ? 's' : ''}`,
      action: 'Jouer',
      run: () => {
        if (!p.inRound) p.setChallenge(true)
        go('jouer')
      },
    })
  const done = p.missions.filter((m) => m.progress >= m.goal).length
  if (!p.reward && p.missions.length)
    today.push({ id: 'missions-day', icon: '🎯', title: 'Missions du jour', detail: `${done} sur ${p.missions.length}`, action: 'Voir', run: () => p.openMissions(true) })
  if (coop) {
    const t = Date.now()
    const toFarm = () => go('poulailler')
    if (!rules.coopWheelSpun(coop, t) && coop.lifetime > 1000)
      now.push({ id: 'coop-wheel', icon: '🎡', title: 'Roue du poulailler', detail: 'Ton tour gratuit de la ferme t’attend', action: 'Ferme', run: toFarm })
    const bag = BOOSTS.reduce((sum, b) => sum + (coop.boosts?.[b.id] ?? 0), 0)
    if (bag > 0) today.push({ id: 'boosts', icon: '🎒', title: `${bag} boost${bag > 1 ? 's' : ''} dans ton sac`, detail: 'À lancer quand tu veux, sous la ferme', action: 'Ferme', run: toFarm })
    const research = coop.research
    if (research && !research.current && (coop.moves >= 1 || Object.keys(research.levels).length)) today.push({ id: 'lab', icon: '🔬', title: 'Le Labo est libre', detail: 'Lance une nouvelle recherche', action: 'Labo', run: toFarm })
    const plots = coop.garden?.plots ?? []
    const replant = plots.filter((plot) => plotState(plot, t).stage === 'withered').length
    const steps = worldRules.stepsReady(coop)
    if (steps) now.push({ id: 'world-steps', icon: '🏅', title: `${steps} palier${steps > 1 ? 's' : ''} de monde à prendre`, detail: 'Dans les mondes, onglet Paliers', action: 'Mondes', run: toFarm })
    if (!defenseRules.dailyDone(coop, t)) {
      const daily = defenseRules.dailyOf(t)
      today.push({ id: 'defense-daily', icon: '🛡️', title: 'Le défi du jour de Défends la ferme', detail: `${daily.map.icon} ${daily.map.label} · ${daily.twist.label}`, action: 'Jouer', run: () => go('defense') })
    }
    if (parkRules.isUnlocked(coop)) {
      const toPark = () => go('park')
      const park = parkRules.parkOf(coop)
      const hatched = park.incubators.filter((x) => x && x.until <= t).length
      if (hatched) now.push({ id: 'park-hatch', icon: '🐣', title: `${hatched} œuf${hatched > 1 ? 's' : ''} prêt${hatched > 1 ? 's' : ''} à éclore`, detail: 'Dans la couveuse du Poule Park', action: 'Parc', run: toPark })
      const digs = parkRules.freeDigsLeft(coop, t)
      if (digs) today.push({ id: 'park-digs', icon: '⛏️', title: `${digs} fouille${digs > 1 ? 's' : ''} gratuite${digs > 1 ? 's' : ''}`, detail: 'De l’ADN de poules préhistoriques à déterrer', action: 'Parc', run: toPark })
      const income = parkRules.incomeOf(park)
      if (income > 0 && parkRules.tillOf(coop, t) >= income * 3600 * 6) now.push({ id: 'park-till', icon: '💰', title: 'La caisse du parc déborde', detail: 'Récolte-la avant qu’elle soit pleine', action: 'Parc', run: toPark })
    }
    if (worldRules.veinReady(coop, t)) today.push({ id: 'vein', icon: '⛏️', title: 'Un filon brille au Désert d’Or', detail: 'Creuse-le avant le prochain', action: 'Désert', run: toFarm })
    if (worldRules.isOpen(coop, 'pole') && worldRules.iceOf(coop) > 0 && worldRules.iceOf(coop) >= worldRules.iceCap(coop) * 0.99)
      now.push({ id: 'ice', icon: '🧊', title: 'La glace du Pôle est pleine', detail: 'Brise-la : elle rapporte le double', action: 'Pôle', run: toFarm })
    if (replant) today.push({ id: 'garden', icon: '🥀', title: `${replant} case${replant > 1 ? 's' : ''} du potager à replanter`, detail: 'Tes plantes ont fané', action: 'Potager', run: toFarm })
  }
  if (p.grain > 0) today.push({ id: 'grain', icon: '🌾', title: `${p.grain} grains pour ta ferme`, detail: 'Gagnés sur la route', action: 'Ferme', run: () => go('poulailler') })
  if (p.omelettes > 0) today.push({ id: 'omelettes', icon: '🍳', title: `${p.omelettes} omelette${p.omelettes > 1 ? 's' : ''}`, detail: '+50 % d’XP à ta prochaine partie', action: 'Jouer', run: () => go('jouer') })
  return { now, today }
}

function Row({ item, close, hot }) {
  return (
    <li className={`inbox__row${hot ? ' is-hot' : ''}`}>
      <span className="inbox__icon" aria-hidden="true">
        {item.icon}
      </span>
      <span className="inbox__text">
        <b>{item.title}</b>
        <small>{item.detail}</small>
      </span>
      <button
        type="button"
        className={hot ? 'inbox__go inbox__go--hot' : 'inbox__go'}
        onClick={() => {
          close()
          item.run()
        }}
      >
        {item.action}
      </button>
    </li>
  )
}

/** The « À faire » sheet. */
export default function Inbox({ go, open, onClose }) {
  const { now, today } = useInbox(go)
  if (!open) return null
  return (
    <Dialog title="À faire" onClose={onClose}>
      {now.length > 0 && (
        <>
          <p className="inbox__group">Maintenant</p>
          <ul className="inbox">
            {now.map((item) => (
              <Row key={item.id} item={item} close={onClose} hot />
            ))}
          </ul>
        </>
      )}
      {today.length > 0 && (
        <>
          <p className="inbox__group">Aujourd’hui</p>
          <ul className="inbox">
            {today.map((item) => (
              <Row key={item.id} item={item} close={onClose} />
            ))}
          </ul>
        </>
      )}
      {!now.length && !today.length && <p className="muted">Rien qui t’attend pour l’instant. Va traverser !</p>}
    </Dialog>
  )
}

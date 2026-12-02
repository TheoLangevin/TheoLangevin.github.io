import { useEffect } from 'react'
import { useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'

const MEDALS = ['🥇', '🥈', '🥉']

/** The weekly contest of the most beautiful farm: this week's hearts, last week's podium. */
export default function ContestSheet({ onClose }) {
  const contest = useCoop((s) => s.contest)
  const load = useCoop((s) => s.loadContest)
  const openPlayer = useAccount((s) => s.openPlayer)
  const signed = useAccount((s) => Boolean(s.user))
  useEffect(() => {
    load()
  }, [load])
  const row = (f, i) => (
    <li key={f.uid}>
      <button type="button" onClick={() => openPlayer(f.uid, { pseudo: f.pseudo })}>
        <span className="contest__rank">{MEDALS[i] ?? i + 1}</span>
        <b>{f.pseudo}</b>
        <span>❤️ {f.votes}</span>
      </button>
    </li>
  )
  return (
    <Dialog title="🏆 La plus belle ferme" onClose={onClose}>
      <div className="contest">
        <p className="muted">
          Visite les fermes des autres joueurs (classement, équipe) et donne un ❤️ à tes préférées, un par ferme et par semaine. Le lundi, le podium
          gagne une coupe à poser dans sa ferme et un badge sur son profil.
        </p>
        {!signed && <p className="note">Connecte-toi avec un pseudo pour voter et participer.</p>}
        <h3 className="sheet__h">Cette semaine</h3>
        {contest?.top?.length ? <ol className="contest__list">{contest.top.map(row)}</ol> : <p className="muted">Pas encore de ❤️ cette semaine : à toi de lancer le concours !</p>}
        {contest?.last?.length > 0 && (
          <>
            <h3 className="sheet__h">Podium de la semaine dernière</h3>
            <ol className="contest__list">{contest.last.map(row)}</ol>
          </>
        )}
      </div>
    </Dialog>
  )
}

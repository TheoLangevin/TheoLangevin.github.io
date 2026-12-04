import { useShallow } from 'zustand/react/shallow'
import { useAccount } from '../../state/useAccount.js'
import { usePoule } from '../../state/usePoule.js'
import Avatar from '../account/Avatar.jsx'
import { tokens } from '../format.js'
import { InboxIcon, UserIcon } from '../icons.jsx'
import { useInbox } from './Inbox.jsx'
import { levelFrame } from '../../config/progression.js'

/** The player (avatar with level, opens the profile), tokens, and what waits for them. */
export default function TopBar({ go, openInbox }) {
  const { ready, balance, progression } = usePoule(
    useShallow((state) => ({ ready: state.phase === 'ready', balance: state.balanceCents, progression: state.progression })),
  )
  const { user, pseudo, syncState } = useAccount(useShallow((state) => ({ user: state.user, pseudo: state.pseudo, syncState: state.sync.state })))
  const level = progression?.level ?? 1
  const ratio = progression?.ratio ?? 0
  const waiting = useInbox(go).now.length

  return (
    <header className="topbar">
      <button type="button" className={`topbar__me${levelFrame(level) ? ` topbar__me--${levelFrame(level).id}` : ''}`} onClick={() => go('profil')} aria-label={`Mon profil, niveau ${level}`} style={{ '--ratio': ratio }}>
        <span className="topbar__avatar">{user ? <Avatar user={user} size={38} /> : <UserIcon size={22} />}</span>
        <span className="topbar__level">{level}</span>
        {user && <i className={`topbar__dot topbar__dot--${syncState}`} aria-hidden="true" />}
      </button>
      <button type="button" className="topbar__who" onClick={() => go('profil')} tabIndex={-1} aria-hidden="true">
        <b>{pseudo ?? (user ? user.name?.split(' ')[0] : 'Invité')}</b>
        <small>Niveau {level} · {Math.round(ratio * 100)} %</small>
      </button>
      <span className="topbar__wallet pill pill--tokens" aria-live="polite">
        <i className="coin" aria-hidden="true" />
        <b>{ready ? tokens(balance) : '…'}</b>
      </span>
      <button type="button" className="topbar__inbox" onClick={openInbox} aria-label={waiting ? `À faire : ${waiting} chose${waiting > 1 ? 's' : ''} t’attendent` : 'À faire'}>
        <InboxIcon />
        {waiting > 0 && <i className="topbar__count">{waiting}</i>}
      </button>
    </header>
  )
}

import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { COUNCIL_EVENTS } from '../../config/council.js'
import * as rules from '../../domain/coop.js'
import { useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'
import { duration, eggs } from './format.js'

/** The council's events running now, shown to every farm. */
export function CouncilBanner({ now }) {
  const events = useCoop((s) => s.council?.events ?? [])
  const running = events.filter((e) => now < e.until && rules.councilKind(e))
  if (!running.length) return null
  return (
    <div className="council-banner" role="status">
      {running.map((e) => {
        const kind = rules.councilKind(e)
        return (
          <span key={e.id}>
            👑 {kind.icon} {kind.label} · offert par <b>{e.pseudo}</b> · {duration((e.until - now) / 1000)}
          </span>
        )
      })}
    </div>
  )
}

/**
 * The Legends' Council: for the players who finished the game. They watch
 * the world (biggest farms, latest feats, events running), set off one event
 * a day for everyone and bless one farm a day.
 */
export default function Council({ coop, now }) {
  const s = useCoop(useShallow((st) => ({ council: st.council, loadStats: st.loadCouncilStats, load: st.loadCouncil, fire: st.councilEvent, bless: st.bless })))
  const openPlayer = useAccount((st) => st.openPlayer)
  useEffect(() => {
    s.load()
    s.loadStats()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const stats = s.council?.stats
  const events = s.council?.events ?? []
  const today = rules.dayOf(now)
  const mine = events.some((e) => e.id.startsWith(today) && e.by === useAccount.getState().user?.uid)
  const total = (stats?.farms ?? []).reduce((a, f) => a + (f.coopEggs ?? 0), 0)
  return (
    <>
      <section className="card council">
        <h3 className="sheet__h">👑 Conseil des Légendes</h3>
        <p className="muted">Tu as terminé le jeu : veille sur les autres poulaillers. Chaque jour, lance un événement pour tout le monde et bénis une ferme.</p>
        <div className="council__stats">
          <div>
            <b>{stats?.farms?.length ?? '…'}</b>
            <small>fermes suivies</small>
          </div>
          <div>
            <b>{stats ? eggs(total) : '…'}</b>
            <small>œufs pondus (top 50)</small>
          </div>
          <div>
            <b>{events.filter((e) => now < e.until).length}</b>
            <small>événements en cours</small>
          </div>
        </div>
        <h3 className="sheet__h">Lancer un événement {mine ? '(fait aujourd’hui ✅)' : ''}</h3>
        <div className="council__events">
          {COUNCIL_EVENTS.map((k) => (
            <button key={k.id} type="button" disabled={mine} onClick={() => s.fire(k.id)}>
              <span aria-hidden="true">{k.icon}</span>
              <b>{k.label}</b>
              <small>
                {k.detail} · {k.minutes} min
              </small>
            </button>
          ))}
        </div>
        {events.length > 0 && (
          <>
            <h3 className="sheet__h">Derniers événements</h3>
            <ul className="council__log">
              {events.map((e) => (
                <li key={e.id}>
                  {rules.councilKind(e)?.icon} {rules.councilKind(e)?.label} · {e.pseudo} · {now < e.until ? `encore ${duration((e.until - now) / 1000)}` : 'terminé'}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section className="card council">
        <h3 className="sheet__h">🌍 Les poulaillers du monde</h3>
        <p className="muted">Touche une ferme pour la visiter ; ✨ la bénit (un boost Ponte ×10, une fois par jour).</p>
        <ol className="council__farms">
          {(stats?.farms ?? []).map((f, i) => (
            <li key={f.uid}>
              <button type="button" className="council__farm" onClick={() => openPlayer(f.uid, { pseudo: f.pseudo })}>
                <span>{i + 1}</span>
                <b>{f.pseudo}</b>
                <small>🥚 {eggs(f.coopEggs ?? 0)}</small>
              </button>
              <button type="button" className="council__bless" onClick={() => s.bless(f.uid, f.pseudo)} aria-label={`Bénir la ferme de ${f.pseudo}`}>
                ✨
              </button>
            </li>
          ))}
        </ol>
        {stats?.feed?.length > 0 && (
          <>
            <h3 className="sheet__h">Derniers exploits</h3>
            <ul className="council__log">
              {stats.feed.slice(0, 10).map((f) => (
                <li key={f.id ?? `${f.uid}-${f.at}`}>
                  <b>{f.pseudo}</b> · {f.kind === 'cashout' ? `×${f.mult} sur la route` : f.kind}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}

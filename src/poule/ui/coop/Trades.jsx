import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { MAX_OPEN_TRADES, SPECIAL_HENS } from '../../config/coop.js'
import { useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))
const henName = (id) => (id ? `${HEN.get(id)?.icon ?? ''} ${HEN.get(id)?.label ?? id}` : '🎁 rien (cadeau)')

/** Trades of special hens with the members of the player's family. */
export default function Trades({ coop }) {
  const a = useAccount(
    useShallow((st) => ({
      signedIn: st.status === 'signedIn' && Boolean(st.pseudo),
      me: st.user?.uid ?? null,
      mine: st.teams?.mine ?? null,
      loadTeams: st.loadTeams,
    })),
  )
  const s = useCoop(
    useShallow((st) => ({ social: st.social, load: st.loadSocial, offer: st.offerTrade, answer: st.answerTrade, cancel: st.cancelTrade })),
  )
  const [to, setTo] = useState('')
  const [give, setGive] = useState('')
  const [want, setWant] = useState('')

  useEffect(() => {
    if (!a.signedIn) return
    a.loadTeams()
    s.load()
  }, [a.signedIn]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!a.signedIn || !a.mine) {
    return (
      <section className="card coop-goal">
        <h2>🤝 Échanges en famille</h2>
        <p className="muted">Rejoins une famille poule (Classement → Familles poule) pour échanger tes poules spéciales avec ses membres.</p>
      </section>
    )
  }

  const members = a.mine.members.filter((uid) => uid !== a.me)
  const away = new Set(coop.expeditions.map((e) => e.hen))
  const mineHens = Object.keys(coop.hens).filter((id) => !away.has(id))
  const received = s.social.trades.filter((t) => t.to === a.me)
  const sent = s.social.trades.filter((t) => t.from === a.me)
  const target = members.includes(to) ? to : members[0] ?? ''
  const giving = mineHens.includes(give) ? give : mineHens[0] ?? ''

  return (
    <section className="card coop-goal">
      <h2>🤝 Échanges en famille</h2>
      <p className="muted">
        Propose une de tes poules contre une des leurs (ou en cadeau). Ta poule est mise de côté jusqu’à la réponse ; refusé
        ou annulé, elle revient. Un niveau de poule part à chaque échange.
      </p>

      {received.length > 0 && (
        <ul className="coop-list">
          {received.map((t) => (
            <li key={t.id} className="coop-row">
              <div className="coop-row__body">
                <b>{t.fromPseudo} te propose {henName(t.give)}</b>
                <small className="muted">Contre {henName(t.want)}</small>
              </div>
              <div className="trade__actions">
                <button type="button" className="coop-buy" disabled={Boolean(t.want) && !coop.hens[t.want]} onClick={() => s.answer(t, true)}>
                  Accepter
                </button>
                <button type="button" className="link-button" onClick={() => s.answer(t, false)}>
                  Refuser
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {sent.length > 0 && (
        <ul className="coop-list">
          {sent.map((t) => (
            <li key={t.id} className="coop-row">
              <div className="coop-row__body">
                <b>
                  À {t.toPseudo} : {henName(t.give)}
                </b>
                <small className="muted">Contre {henName(t.want)} · en attente</small>
              </div>
              <button type="button" className="link-button" onClick={() => s.cancel(t)}>
                Annuler
              </button>
            </li>
          ))}
        </ul>
      )}

      {members.length === 0 ? (
        <p className="note">Ta famille n’a pas encore d’autres membres.</p>
      ) : mineHens.length === 0 ? (
        <p className="note">Tu n’as pas encore de poule spéciale à proposer.</p>
      ) : (
        sent.length < MAX_OPEN_TRADES && (
          <div className="expedition-form">
            <select value={target} onChange={(e) => setTo(e.target.value)} aria-label="Membre">
              {members.map((uid) => (
                <option key={uid} value={uid}>
                  {a.mine.pseudos?.[uid] ?? 'Membre'}
                </option>
              ))}
            </select>
            <select value={giving} onChange={(e) => setGive(e.target.value)} aria-label="Je donne">
              {mineHens.map((id) => (
                <option key={id} value={id}>
                  Je donne : {henName(id)} (niv. {coop.hens[id]})
                </option>
              ))}
            </select>
            <select value={want} onChange={(e) => setWant(e.target.value)} aria-label="Je demande">
              <option value="">Je demande : rien (cadeau)</option>
              {SPECIAL_HENS.filter((h) => !h.event).map((h) => (
                <option key={h.id} value={h.id}>
                  Je demande : {henName(h.id)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="coop-sell"
              disabled={!target || !giving}
              onClick={() => s.offer(target, a.mine.pseudos?.[target] ?? 'Membre', giving, want || null)}
            >
              Proposer l’échange
            </button>
          </div>
        )
      )}
      {s.social.error && <p className="note">{s.social.error}</p>}
    </section>
  )
}

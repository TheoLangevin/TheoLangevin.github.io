import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { BOSSES, EXPEDITIONS, SPECIAL_HENS } from '../../config/coop.js'
import { WORLDS, worldById } from '../../config/worlds.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'
import { duration, eggs } from './format.js'
import './adventures.css'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))
const placeLabel = (id) => (id === 'farm' ? '🐔 La Ferme' : `${worldById(id).icon} ${worldById(id).label}`)
const currency = (id) => (id === 'farm' ? '🥚' : worldById(id).currency.icon)
const places = (coop) => ['farm', ...WORLDS.filter((w) => coop.worlds[w.id]).map((w) => w.id)]

/** Expeditions and bosses: things to come back for during the day. */
export default function Adventures({ coop }) {
  return (
    <>
      <Expeditions coop={coop} />
      <Bosses coop={coop} />
      <Fight coop={coop} />
    </>
  )
}

function Expeditions({ coop }) {
  const s = useCoop(useShallow((st) => ({ send: st.sendExpedition, claim: st.claimExpedition })))
  const now = Date.now()
  const away = new Set(coop.expeditions.map((e) => e.hen))
  const free = Object.keys(coop.hens).filter((id) => !away.has(id))
  const [hen, setHen] = useState('')
  const [place, setPlace] = useState('farm')
  const [kind, setKind] = useState('mid')
  const chosen = free.includes(hen) ? hen : free[0] ?? ''
  return (
    <section className="card coop-goal">
      <h2>🧭 Expéditions</h2>
      <p className="muted">
        Envoie une poule spéciale en mission : elle rapporte la monnaie du lieu (plus si elle est de haut niveau), des
        tickets et des fragments, mais son bonus s’arrête tant qu’elle est partie. {rules.maxExpeditions(coop)} à la fois.
      </p>
      {coop.expeditions.length > 0 && (
        <ul className="coop-list">
          {coop.expeditions.map((e) => {
            const done = now >= e.end
            return (
              <li key={e.hen} className="coop-row">
                <span className="coop-row__icon" aria-hidden="true">
                  {HEN.get(e.hen).icon}
                </span>
                <div className="coop-row__body">
                  <b>
                    {HEN.get(e.hen).label} · {placeLabel(e.place)}
                  </b>
                  <i className="coop-progress" style={{ '--ratio': Math.min(1, (now - e.start) / (e.end - e.start)) }} />
                  <small className="muted">
                    {done ? 'De retour !' : `Retour dans ${duration((e.end - now) / 1000)}`} · {currency(e.place)} {eggs(e.amount)}
                    {e.tickets ? ` · 🎟️ ${e.tickets}` : ''}
                    {e.fragments ? ` · 🧩 ${e.fragments}` : ''}
                  </small>
                </div>
                <button type="button" className="coop-buy" disabled={!done} onClick={() => s.claim(e.hen)}>
                  {done ? 'Récupérer' : '⏳'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {coop.expeditions.length < rules.maxExpeditions(coop) && free.length > 0 && (
        <div className="expedition-form">
          <select value={chosen} onChange={(e) => setHen(e.target.value)} aria-label="Poule">
            {free.map((id) => (
              <option key={id} value={id}>
                {HEN.get(id).icon} {HEN.get(id).label} (niv. {coop.hens[id]}){coop.equipped.includes(id) ? ' · au perchoir' : ''}
              </option>
            ))}
          </select>
          <select value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Lieu">
            {places(coop).map((id) => (
              <option key={id} value={id}>
                {placeLabel(id)}
              </option>
            ))}
          </select>
          <div className="segmented" role="group" aria-label="Durée">
            {EXPEDITIONS.map((trip) => (
              <button key={trip.id} type="button" aria-pressed={kind === trip.id} onClick={() => setKind(trip.id)}>
                {trip.label}
                {trip.tickets ? ` 🎟️${trip.tickets}` : ''}
                {trip.fragments ? ' 🧩' : ''}
              </button>
            ))}
          </div>
          <button type="button" className="coop-sell" disabled={!chosen} onClick={() => s.send(chosen, place, kind)}>
            Envoyer en expédition
          </button>
        </div>
      )}
    </section>
  )
}

function Bosses({ coop }) {
  const start = useCoop((st) => st.startFight)
  const now = Date.now()
  return (
    <section className="card coop-goal">
      <h2>⚔️ Boss du jour</h2>
      <p className="muted">
        Un boss par lieu. Tape-le pendant 60 s : battu, il paie gros et revient plus fort. {rules.bossTries(coop)} essais par boss et par
        jour. Les bonus « par toucher » de tes poules frappent plus fort.
      </p>
      <ul className="coop-list">
        {places(coop).map((id) => {
          const boss = BOSSES[id]
          const today = rules.bossToday(coop, id, now)
          return (
            <li key={id} className="coop-row">
              <span className="coop-row__icon boss-icon" aria-hidden="true">
                {boss.icon}
              </span>
              <div className="coop-row__body">
                <b>
                  {boss.label} · niv. {today.level}
                </b>
                <small className="muted">
                  {placeLabel(id)} · {eggs(today.hp)} PV · {today.left}/{rules.bossTries(coop)} essais
                </small>
              </div>
              <button type="button" className="coop-buy" disabled={today.left <= 0} onClick={() => start(id)}>
                Combattre
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The fight: the boss to tap, its life, the time left. */
function Fight({ coop }) {
  const s = useCoop(useShallow((st) => ({ fight: st.fight, tap: st.tap, close: st.closeFight })))
  const [hits, setHits] = useState([])
  const fight = s.fight
  // The summit's tower has its own fight screen (Summit.jsx).
  if (!fight || !BOSSES[fight.place]) return null
  const boss = BOSSES[fight.place]
  const left = Math.max(0, Math.ceil((fight.endsAt - Date.now()) / 1000))
  const life = Math.max(0, 1 - fight.damage / fight.hp)
  const onTap = (event) => {
    event.preventDefault()
    if (!event.isTrusted || fight.over) return
    const { laid } = s.tap()
    if (!laid) return
    const id = Math.random()
    setHits((list) => [...list.slice(-10), { id, x: 30 + Math.random() * 40, laid }])
    setTimeout(() => setHits((list) => list.filter((h) => h.id !== id)), 700)
  }
  return (
    <div className="bossfight" role="dialog" aria-label={`Combat contre ${boss.label}`}>
      <div className="bossfight__top">
        <b>
          {boss.label} · niv. {fight.level}
        </b>
        <span>⏱️ {left} s</span>
      </div>
      <div className="bossfight__life">
        <i style={{ width: `${life * 100}%` }} />
      </div>
      {!fight.over ? (
        <button type="button" className="bossfight__boss" onPointerDown={onTap} aria-label="Frapper le boss">
          <span key={Math.floor(fight.damage)}>{boss.icon}</span>
          {hits.map((h) => (
            <em key={h.id} style={{ left: `${h.x}%` }}>
              −{Math.round(h.laid * 10) / 10}
            </em>
          ))}
        </button>
      ) : (
        <div className="bossfight__result">
          {fight.result?.won ? (
            <>
              <b>Victoire ! 🏆</b>
              <span>
                +{currency(fight.place)} {eggs(fight.result.amount)}
                {fight.result.tickets ? ` · 🎟️ ${fight.result.tickets}` : ''}
              </span>
              <small>Il revient demain au niveau {fight.level + 1}.</small>
            </>
          ) : (
            <>
              <b>Il a résisté… 💥</b>
              <span>
                {Math.round((fight.damage / fight.hp) * 100)} % de ses PV. Réessaie, ou renforce tes poules (bonus par toucher).
              </span>
            </>
          )}
          <button type="button" className="coop-sell" onClick={s.close}>
            Retour au poulailler
          </button>
        </div>
      )}
    </div>
  )
}

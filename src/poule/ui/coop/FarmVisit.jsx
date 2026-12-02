import { useEffect, useState } from 'react'
import { BUILDINGS, HEN_DUOS, SPECIAL_HENS } from '../../config/coop.js'
import { useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'
import { eggs } from './format.js'
import IsoFarm from './IsoFarm.jsx'
import { validFarm } from '../../domain/farm.js'

/** A visited layout has no shed: count what is placed. */
const decosOf = (layout) => {
  const out = {}
  for (const d of layout.deco ?? []) out[d.d] = (out[d.d] ?? 0) + 1
  return out
}

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))

/** Another player's farm, as they see it: buildings, hens on the perch and decor. */
export default function FarmVisit({ uid, pseudo, farm, lifetime = 0, onClose }) {
  const vote = useCoop((s) => s.voteFarm)
  const votesOf = useCoop((s) => s.farmVotes)
  const [hearts, setHearts] = useState(null)
  useEffect(() => {
    let live = true
    if (uid) votesOf(uid).then((v) => live && setHearts(v)).catch(() => {})
    return () => {
      live = false
    }
  }, [uid, votesOf])
  const hens = (farm.hens ?? []).filter((id) => HEN.has(id))
  const layout = farm.layout && validFarm({ ...farm.layout, decos: decosOf(farm.layout) }) ? { ...farm.layout, decos: decosOf(farm.layout) } : null
  const coop = { buildings: farm.b ?? {}, equipped: hens, lifetime, skin: { hen: farm.hen, decor: farm.decor }, farm: layout }
  const top = BUILDINGS.filter((b) => (farm.b?.[b.id] ?? 0) > 0)
    .sort((a, b) => farm.b[b.id] * b.pps - farm.b[a.id] * a.pps)
    .slice(0, 4)
  const duos = HEN_DUOS.filter((d) => d.hens.every((id) => hens.includes(id)))
  return (
    <Dialog title={`La ferme de ${pseudo}`} onClose={onClose}>
      <div className="farm-visit">
        <section className={`coop-stage is-iso coop-decor--${farm.decor} farm-visit__stage`}>
          <IsoFarm coop={coop} />
          {lifetime > 0 && (
            <div className="coop-count">
              <b>{eggs(lifetime)}</b> œufs pondus
            </div>
          )}
        </section>
        {uid && (
          <div className="farm-visit__vote">
            <button
              type="button"
              className={`coop-buy${hearts?.voted ? ' coop-buy--ghost' : ''}`}
              disabled={!hearts || hearts.voted}
              onClick={async () => {
                const votes = await vote(uid, pseudo)
                if (votes != null) setHearts({ votes, voted: true })
              }}
            >
              {hearts?.voted ? '❤️ Tu as voté cette semaine' : '🤍 J’aime cette ferme'}
            </button>
            <span>
              ❤️ {hearts?.votes ?? '…'} cette semaine{farm.wins ? ` · 🏆 ${farm.wins} concours gagné${farm.wins > 1 ? 's' : ''}` : ''}
            </span>
          </div>
        )}
        {hens.length > 0 && (
          <>
            <h3 className="sheet__h">Au perchoir</h3>
            <ul className="farm-visit__hens">
              {hens.map((id) => (
                <li key={id}>
                  <span aria-hidden="true">{HEN.get(id).icon}</span> {HEN.get(id).label}
                </li>
              ))}
            </ul>
            {duos.length > 0 && <p className="note">Duo actif : {duos.map((d) => `${d.icon} ${d.label}`).join(', ')}</p>}
          </>
        )}
        {top.length > 0 && (
          <>
            <h3 className="sheet__h">Ses plus gros bâtiments</h3>
            <ul className="farm-visit__hens">
              {top.map((b) => (
                <li key={b.id}>
                  <span aria-hidden="true">{b.icon}</span> {b.label} × {farm.b[b.id]}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Dialog>
  )
}

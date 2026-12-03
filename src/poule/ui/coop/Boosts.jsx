import { BOOSTS } from '../../config/boosts.js'
import { SECRETS } from '../../config/secrets.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'

const clock = (ms) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** The bag of boosts (tap one to use it) and the boosts running, under the farm. */
export function BoostBar({ coop, now }) {
  const use = useCoop((s) => s.useBoost)
  const running = rules.runningBoosts(coop, now)
  const bag = BOOSTS.filter((b) => coop.boosts?.[b.id] > 0)
  if (!bag.length && !running.length) return null
  return (
    <section className="boost-bar" aria-label="Boosts">
      {running.map((b) => (
        <span key={b.id} className="boost-chip is-running">
          {b.icon} {b.label} · {clock(b.left)}
        </span>
      ))}
      {bag.map((b) => (
        <button key={b.id} type="button" className={`boost-chip${b.rarity === 'rare' ? ' is-rare' : ''}`} onClick={() => use(b.id)} title={b.detail}>
          {b.icon} {b.label}
          <small>{b.warpHours ? 'tout de suite' : b.detail}</small>
          <b>×{coop.boosts[b.id]}</b>
        </button>
      ))}
    </section>
  )
}

/** Secret achievements: found ones with their condition, the others as a mystery. */
export function Secrets({ coop }) {
  const found = new Set(coop.secrets ?? [])
  return (
    <section className="card secrets">
      <h3 className="sheet__h">
        🤫 Succès secrets · {found.size}/{SECRETS.length}
      </h3>
      <p className="muted">Ils ne sont écrits nulle part. Joue, essaie des choses bizarres… et parles-en aux autres. Chacun donne un boost.</p>
      <ul>
        {SECRETS.map((s) =>
          found.has(s.id) ? (
            <li key={s.id}>
              <span aria-hidden="true">{s.icon}</span>
              <span>
                <b>{s.label}</b>
                <small>{s.detail}</small>
              </span>
            </li>
          ) : (
            <li key={s.id} className="is-mystery">
              <span aria-hidden="true">❔</span>
              <span>
                <b>???</b>
                <small>Secret</small>
              </span>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}

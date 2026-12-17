import { useShallow } from 'zustand/react/shallow'
import { CHALLENGES, RELICS, RELIC_SETS, RELIC_SLOTS, RESEARCH, RESEARCH_TIERS, TIER_NAMES } from '../../config/lab.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'
import { duration, eggs } from './format.js'

const pct = (x) => `${Math.round(x * 100)} %`
const relicEffect = (r, level) => {
  const k = 1 + 0.5 * (level - 1)
  if (r.prod) return `+${pct(r.prod * k)} de production`
  if (r.golden) return `+${pct(r.golden * k)} d’œufs dorés`
  if (r.tap) return `+${pct(r.tap * k)} par toucher`
  if (r.offline) return `+${pct(r.offline * k)} hors ligne`
  if (r.hatch) return `−${pct(r.hatch * k)} couveuse`
  return ''
}

/** Research (one at a time, real hours), relics (worn, sets) and the challenges won. */
export default function Lab({ coop, now }) {
  const s = useCoop(useShallow((st) => ({ rushResearch: st.rushResearch, startResearch: st.startResearch, toggleRelic: st.toggleRelic, quitChallenge: st.quitChallenge })))
  const current = coop.research?.current
  const rush = rules.rushCost(coop, now)
  const sets = rules.wornSets(coop)
  return (
    <>
      <section className="card lab">
        <h3 className="sheet__h">🔬 Recherches</h3>
        <p className="muted">Des progrès pour toujours, même après un déménagement. Une recherche à la fois : elle avance même quand le jeu est fermé.</p>
        {current && (
          <div className="lab__current">
            <span>
              {RESEARCH.find((r) => r.id === current.id).icon} <b>{RESEARCH.find((r) => r.id === current.id).label}</b> · encore {duration(Math.max(0, (current.until - now) / 1000))}
            </span>
            <button type="button" className="coop-buy coop-buy--ghost" disabled={rules.freeFeathers(coop) < rush} onClick={s.rushResearch}>
              ⚡ Finir · 🪶 {rush}
            </button>
          </div>
        )}
        <p className="lab__done">
          🧪 <b>{rules.researchDone(coop)}</b> niveaux de recherche en tout
        </p>
        {[1, 2, 3, 4].map((tier) => {
          const open = rules.tierOpen(coop, tier)
          const list = RESEARCH.filter((r) => (r.tier ?? 1) === tier)
          const done = list.reduce((a, r) => a + rules.labLevel(coop, r.id), 0)
          const total = list.reduce((a, r) => a + r.max, 0)
          return (
            <div key={tier} className={`lab__tier${open ? '' : ' is-locked'}`}>
              <h4>
                {open ? '' : '🔒 '}Étage {tier} · {TIER_NAMES[tier]} <small>{open ? `${done}/${total}` : `s’ouvre à ${RESEARCH_TIERS[tier]} niveaux de recherche (${rules.researchDone(coop)}/${RESEARCH_TIERS[tier]})`}</small>
              </h4>
              {open && (
                <ul className="lab__list">
                  {list.map((r) => {
                    const level = rules.labLevel(coop, r.id)
                    const max = level >= r.max
                    const lock = rules.researchLock(coop, r.id)
                    const cost = max ? 0 : rules.researchCost(coop, r.id)
                    const need = r.requires && RESEARCH.find((x) => x.id === r.requires[0])
                    const other = r.excludes && RESEARCH.find((x) => x.id === r.excludes)
                    return (
                      <li key={r.id} className={`coop-row${r.excludes ? ' lab__doctrine' : ''}${lock === 'excluded' ? ' is-excluded' : ''}`}>
                        <span className="coop-row__icon" aria-hidden="true">
                          {r.icon}
                        </span>
                        <div className="coop-row__body">
                          <b>
                            {r.label} <small>niv. {level}/{r.max}</small>
                          </b>
                          <small>{r.detail}</small>
                          {lock === 'requires' && (
                            <small className="lab__need">
                              🔒 Il faut d’abord {need.icon} {need.label} niv. {r.requires[1]}
                            </small>
                          )}
                          {lock === 'excluded' && <small className="lab__need">Tu as choisi {other.label.replace('Doctrine : ', '')}</small>}
                          {r.excludes && !lock && level === 0 && <small className="lab__need">⚖️ Choix pour toujours : l’une OU l’autre doctrine</small>}
                          {!max && !lock && <small>⏱️ {duration(rules.researchHours(coop, r.id) * 3600)}</small>}
                        </div>
                        <button type="button" className="coop-buy" disabled={max || Boolean(lock) || Boolean(current) || coop.eggs < cost} onClick={() => s.startResearch(r.id)}>
                          {max ? 'Max' : lock ? '🔒' : `🥚 ${eggs(cost)}`}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}
      </section>

      <section className="card lab">
        <h3 className="sheet__h">
          🏺 Reliques · {coop.relics?.worn.length ?? 0}/{RELIC_SLOTS} portées
        </h3>
        <p className="muted">Les expéditions en rapportent parfois (plus souvent les longues). Une relique retrouvée monte de niveau. Porte les 3 reliques d’une série pour son bonus.</p>
        {Object.entries(RELIC_SETS).map(([set, info]) => (
          <div key={set} className={`lab__set${sets.includes(set) ? ' is-on' : ''}`}>
            <b>
              {info.label} {sets.includes(set) ? '✅' : ''}
            </b>
            <small>Série complète : {info.detail}</small>
            <div className="lab__relics">
              {RELICS.filter((r) => r.set === set).map((r) => {
                const level = rules.relicLevel(coop, r.id)
                const worn = coop.relics?.worn.includes(r.id)
                return level ? (
                  <button key={r.id} type="button" className={`lab__relic is-${r.rarity}${worn ? ' is-worn' : ''}`} onClick={() => s.toggleRelic(r.id)} aria-pressed={worn}>
                    <span aria-hidden="true">{r.icon}</span>
                    <b>{r.label}</b>
                    <small>
                      niv. {level} · {relicEffect(r, level)}
                    </small>
                  </button>
                ) : (
                  <span key={r.id} className="lab__relic is-unknown">
                    <span aria-hidden="true">❔</span>
                    <small>{r.rarity === 'legendary' ? 'Légendaire' : r.rarity === 'epic' ? 'Épique' : r.rarity === 'rare' ? 'Rare' : 'Commune'}</small>
                  </span>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="card lab">
        <h3 className="sheet__h">🏅 Défis de déménagement</h3>
        {coop.challenge ? (
          <p>
            Défi en cours : <b>{CHALLENGES.find((c) => c.id === coop.challenge.id).label}</b> ({CHALLENGES.find((c) => c.id === coop.challenge.id).rule}). Objectif :{' '}
            {eggs(coop.total)} / {eggs(CHALLENGES.find((c) => c.id === coop.challenge.id).goal)} œufs.{' '}
            <button type="button" className="link-button" onClick={s.quitChallenge}>
              Abandonner
            </button>
          </p>
        ) : (
          <p className="muted">Choisis un défi au moment de déménager (Plus → Déménager). Réussis-le pour des plumes et un bonus de production pour toujours.</p>
        )}
        <ul className="lab__challenges">
          {CHALLENGES.map((c) => (
            <li key={c.id} className={coop.challengesDone?.includes(c.id) ? 'is-done' : undefined}>
              <span aria-hidden="true">{c.icon}</span>
              <span>
                <b>{c.label}</b>
                <small>
                  {c.rule} · objectif {eggs(c.goal)} œufs · 🪶 {c.feathers} et +{pct(c.prod)} pour toujours
                </small>
              </span>
              {coop.challengesDone?.includes(c.id) && <i>✅</i>}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

/** In the move dialog: move house normally, or under a challenge. */
export function ChallengePicker({ coop, value, onChange }) {
  const open = CHALLENGES.filter((c) => !coop.challengesDone?.includes(c.id))
  if (!open.length) return null
  return (
    <div className="lab__picker">
      <b>Déménager avec un défi ?</b>
      <div className="chips">
        <button type="button" aria-pressed={!value} onClick={() => onChange(null)}>
          Sans défi
        </button>
        {open.map((c) => (
          <button key={c.id} type="button" aria-pressed={value === c.id} onClick={() => onChange(c.id)}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>
      {value && <small>{CHALLENGES.find((c) => c.id === value).rule}</small>}
    </div>
  )
}

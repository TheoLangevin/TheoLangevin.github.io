import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { HEN_DUOS, MAX_SETS, SET_NAME_MAX, SET_SITUATIONS, SPECIAL_HENS } from '../../config/coop.js'
import * as rules from '../../domain/coop.js'
import { useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))

/** Saving a set: a name and a situation's icon; over an existing set or as a new one. */
function SaveSet({ coop, index, onClose }) {
  const save = useCoop((s) => s.saveSet)
  const remove = useCoop((s) => s.deleteSet)
  const current = index >= 0 ? coop.sets[index] : null
  const [name, setName] = useState(current?.name ?? '')
  const [icon, setIcon] = useState(current?.icon ?? SET_SITUATIONS[0].icon)
  const submit = (keepHens) => (event) => {
    event?.preventDefault()
    if (save({ name, icon, index, keepHens })) onClose()
  }
  return (
    <Dialog title={current ? 'Modifier le set' : 'Nouveau set'} onClose={onClose}>
      <form className="hen-set-form" onSubmit={submit(Boolean(current))}>
        <p className="muted">
          {current ? 'Poules du set' : 'Le set garde les poules du perchoir'} :{' '}
          {(current?.hens ?? coop.equipped).map((id) => HEN.get(id)?.icon).join(' ') || 'aucune'}
        </p>
        <label>
          Nom
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={SET_NAME_MAX} placeholder="Ex. : Nuit, Boss, Matin…" required />
        </label>
        <div className="hen-set-form__icons" role="radiogroup" aria-label="Icône">
          {SET_SITUATIONS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={icon === t.icon} aria-label={t.label} onClick={() => setIcon(t.icon)}>
              {t.icon}
            </button>
          ))}
        </div>
        <button type="submit" className="coop-buy" disabled={!name.trim() || (!current && !coop.equipped.length)}>
          Enregistrer
        </button>
        {current && !rules.setWorn(coop, current) && (
          <button type="button" className="coop-buy coop-buy--ghost" disabled={!name.trim() || !coop.equipped.length} onClick={submit(false)}>
            Remplacer par le perchoir actuel {coop.equipped.map((id) => HEN.get(id)?.icon).join(' ')}
          </button>
        )}
        {current && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              remove(index)
              onClose()
            }}
          >
            Supprimer ce set
          </button>
        )}
      </form>
    </Dialog>
  )
}

/**
 * Sets of hens, like decks: the saved ones (one tap puts them on the perch),
 * and suggestions that pick the best hens owned for a situation.
 */
export default function HenSets({ coop }) {
  const s = useCoop(useShallow((st) => ({ wearSet: st.wearSet, wearBest: st.wearBest })))
  const [editing, setEditing] = useState(null)
  const sets = coop.sets ?? []
  const owned = Object.keys(coop.hens).length
  if (!owned) return null
  return (
    <section className="card hen-sets">
      <div className="hen-sets__head">
        <b>Sets de poules</b>
        <small className="muted">
          {sets.length}/{MAX_SETS}
        </small>
      </div>
      {sets.length > 0 && (
        <ul className="hen-sets__list">
          {sets.map((set, i) => {
            const worn = rules.setWorn(coop, set)
            return (
              <li key={`${set.name}-${i}`} className={worn ? 'is-worn' : undefined}>
                <button type="button" className="hen-set" onClick={() => s.wearSet(i)} aria-pressed={worn}>
                  <span className="hen-set__icon" aria-hidden="true">
                    {set.icon}
                  </span>
                  <span className="hen-set__text">
                    <b>{set.name}</b>
                    <small>{set.hens.map((id) => HEN.get(id)?.icon).join(' ')}</small>
                  </span>
                </button>
                <button type="button" className="hen-set__edit" aria-label={`Modifier ${set.name}`} onClick={() => setEditing(i)}>
                  ⋯
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {sets.length < MAX_SETS && (
        <button type="button" className="coop-buy hen-sets__new" disabled={!coop.equipped.length} onClick={() => setEditing(-1)}>
          + Enregistrer le perchoir actuel
        </button>
      )}
      <p className="hen-sets__label">Suggestions : les meilleures poules pour…</p>
      <div className="chips hen-sets__auto">
        {SET_SITUATIONS.map((t) => (
          <button key={t.id} type="button" onClick={() => s.wearBest(t.id)} disabled={!rules.bestHens(coop, t.id).length}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>
      {editing !== null && <SaveSet coop={coop} index={editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

/** Hen duos: the ones found (and on now), the others as a mystery. */
export function HenDuos({ coop }) {
  const found = new Set(coop.duos ?? [])
  const on = new Set(rules.activeDuos(coop).map((d) => d.id))
  return (
    <details className="card hen-duos">
      <summary>
        <b>Duos de poules</b>
        <small className="muted">
          {found.size}/{HEN_DUOS.length} découverts{on.size ? ` · ${on.size} actif${on.size > 1 ? 's' : ''}` : ''}
        </small>
      </summary>
      <p className="muted">Certaines poules s’entendent bien : mets-les ensemble au perchoir pour un bonus caché.</p>
      <ul>
        {HEN_DUOS.map((duo) =>
          found.has(duo.id) ? (
            <li key={duo.id} className={on.has(duo.id) ? 'is-on' : undefined}>
              <span aria-hidden="true">{duo.icon}</span>
              <span>
                <b>{duo.label}</b>
                <small>
                  {duo.hens.map((id) => HEN.get(id)?.icon).join(' + ')} · {duo.detail}
                </small>
              </span>
              {on.has(duo.id) && <i>actif</i>}
            </li>
          ) : (
            <li key={duo.id} className="is-mystery">
              <span aria-hidden="true">❔</span>
              <span>
                <b>???</b>
                <small>{duo.hens.some((id) => coop.hens[id]) ? `Avec ${HEN.get(duo.hens.find((id) => coop.hens[id])).label}…` : 'Deux poules à trouver'}</small>
              </span>
            </li>
          ),
        )}
      </ul>
    </details>
  )
}

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { BUILDINGS } from '../../config/coop.js'
import { DECOS, MAX_DECOS } from '../../config/farm.js'
import * as farm from '../../domain/farm.js'
import { useCoop } from '../../state/useCoop.js'
import { eggs } from './format.js'
import IsoFarm from './IsoFarm.jsx'

const BUILDING = new Map(BUILDINGS.map((b) => [b.id, b]))
const DECO = new Map(DECOS.map((d) => [d.id, d]))
const nameOf = (it) => (it.kind === 'building' ? `${BUILDING.get(it.id).icon} ${BUILDING.get(it.id).label}` : `${DECO.get(it.id).icon} ${DECO.get(it.id).label}`)
const same = (a, b) => a && b && a.kind === b.kind && a.id === b.id && a.index === b.index

const TOOLS = [
  { id: 'move', label: '✋ Déplacer' },
  { id: 'deco', label: '🌷 Décorer' },
  { id: 'path', label: '🛤️ Chemins' },
]

/**
 * Laying out the farm, Clash-of-Clans style: tap a building or a decoration,
 * then an empty tile to move it there (or another one to swap them); buy
 * decorations and place them; draw paths.
 */
export default function FarmEditor({ onClose }) {
  const coop = useCoop((s) => s.coop)
  const edit = useCoop((s) => s.editFarm)
  const [tool, setTool] = useState('move')
  const [selected, setSelected] = useState(null)
  const [deco, setDeco] = useState(null)
  const [hint, setHint] = useState(null)
  const [reset, setReset] = useState(false)
  const layout = farm.layoutOf(coop)
  const current = selected && layout.items.find((it) => same(it, selected))

  const onTile = (x, y) => {
    const there = farm.tileAt(coop, x, y, layout)
    if (there === 'henhouse' || there === 'outside') return setHint('Le poulailler reste dans son coin 🐔')
    const item = there && typeof there === 'object' ? there : null
    if (tool === 'path') {
      if (item) return setHint('Les chemins se posent sur une case libre')
      edit((c) => farm.togglePath(c, x, y))
      return setHint(null)
    }
    if (tool === 'deco') {
      if (!deco) return setHint('Choisis d’abord une décoration en bas')
      if (item) return setHint('Cette case est prise : choisis une case libre')
      const inShed = farm.decosOwned(coop, deco) > farm.decosPlaced(coop, deco)
      const ok = edit((c) => (inShed ? farm.placeDeco(c, deco, x, y) : farm.buyDeco(c, deco, x, y)))
      return setHint(ok ? `${DECO.get(deco).icon} posé${inShed ? '' : ' (acheté)'}` : 'Pas assez d’œufs')
    }
    // Move
    if (!current) {
      if (!item) return setHint('Touche un bâtiment ou une décoration pour le déplacer')
      setSelected(item)
      return setHint(null)
    }
    if (item && same(item, current)) return setSelected(null)
    if (item) edit((c) => farm.swapItems(c, current, item))
    else edit((c) => farm.moveItem(c, current, x, y))
    setSelected(null)
    setHint(null)
  }

  const status =
    hint ??
    (tool === 'move'
      ? current
        ? `${nameOf(current)} : touche une case libre (ou un autre élément pour échanger)`
        : 'Touche un bâtiment ou une décoration, puis la case où le mettre'
      : tool === 'path'
        ? 'Touche une case libre pour poser ou enlever un chemin'
        : deco
          ? `${DECO.get(deco).icon} ${DECO.get(deco).label} : touche une case libre`
          : 'Choisis une décoration, puis la case où la poser')

  return createPortal(
    <div className="farm-editor" role="dialog" aria-modal="true" aria-label="Aménager la ferme">
      <header className="farm-editor__head">
        <b>Aménager la ferme</b>
        <span className="farm-editor__eggs">🥚 {eggs(coop.eggs)}</span>
        <button type="button" className="farm-editor__done" onClick={onClose}>
          Terminé
        </button>
      </header>
      <section className={`coop-stage is-iso coop-decor--${coop.skin.decor} farm-editor__stage`}>
        <IsoFarm coop={coop} edit={{ selected: current ? [current.x, current.y] : null }} onTile={onTile} />
      </section>
      <p className="farm-editor__status" aria-live="polite">
        {status}
      </p>
      <div className="chips farm-editor__tools" role="tablist">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tool === t.id}
            onClick={() => {
              setTool(t.id)
              setSelected(null)
              setHint(null)
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tool === 'move' && (
        <div className="farm-editor__row">
          {current?.kind === 'deco' && (
            <button
              type="button"
              className="coop-buy coop-buy--ghost"
              onClick={() => {
                edit((c) => farm.storeDeco(c, current.index))
                setSelected(null)
                setHint(`${DECO.get(current.id).icon} rangé dans la remise`)
              }}
            >
              📦 Ranger
            </button>
          )}
          <button
            type="button"
            className="coop-buy coop-buy--ghost"
            onClick={() => {
              if (!reset) return setReset(true)
              edit(farm.resetFarm)
              setReset(false)
              setSelected(null)
              setHint('Ferme remise comme au début (les décorations sont dans la remise)')
            }}
          >
            {reset ? 'Sûr ? Toucher encore' : '↺ Disposition de départ'}
          </button>
        </div>
      )}
      {tool === 'deco' && (
        <ul className="farm-editor__decos">
          {DECOS.map((d) => {
            const locked = farm.decoLocked(coop, d.id)
            const shed = farm.decosOwned(coop, d.id) - farm.decosPlaced(coop, d.id)
            const cost = farm.decoCost(coop, d.id)
            const full = farm.decosTotal(coop) >= MAX_DECOS && shed <= 0
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={deco === d.id}
                  disabled={locked || full}
                  onClick={() => {
                    setDeco(d.id)
                    setHint(null)
                  }}
                >
                  <span className="farm-editor__deco-icon" aria-hidden="true">
                    {d.icon}
                  </span>
                  <small>{d.label}</small>
                  <b>{locked ? `🔒 ${d.need} trophées` : shed > 0 ? `${shed} en remise` : `🥚 ${eggs(cost)}`}</b>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>,
    document.body,
  )
}

import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BUILDINGS, SPECIAL_HENS } from '../../config/coop.js'
import { DECOS, JOB, MAX_DECOS, SEASONS } from '../../config/farm.js'
import { worldById } from '../../config/worlds.js'
import * as rules from '../../domain/coop.js'
import * as farm from '../../domain/farm.js'
import { useCoop } from '../../state/useCoop.js'
import { eggs } from './format.js'
import IsoFarm from './IsoFarm.jsx'

const BUILDING = new Map(BUILDINGS.map((b) => [b.id, b]))
const DECO = new Map(DECOS.map((d) => [d.id, d]))
const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))
const nameOf = (it) => {
  const thing = it.kind === 'building' ? BUILDING.get(it.id) : it.kind === 'hen' ? HEN.get(it.id) : DECO.get(it.id)
  return `${thing.icon} ${thing.label}`
}
const ZOOMS = [1, 1.6, 2.4]
const same = (a, b) => a && b && a.kind === b.kind && a.id === b.id && a.index === b.index

const TOOLS = [
  { id: 'move', label: '✋ Déplacer' },
  { id: 'deco', label: '🌷 Décorer' },
  { id: 'hens', label: '🐔 Au travail' },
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
  const [hen, setHen] = useState(null)
  const [zoom, setZoom] = useState(0)
  const pinch = useRef(null)
  const stageRef = useRef(null)
  const layout = farm.layoutOf(coop)
  const posts = rules.henSlots(coop)
  const working = farm.henPosts(coop)
  const guard = farm.foxGuard(coop)
  const next = farm.nextSize(coop)
  const season = farm.seasonOn()
  const grow = useCoop((s) => s.growFarm)

  const zoomTo = (level) => {
    const el = stageRef.current
    const k = Math.max(0, Math.min(ZOOMS.length - 1, level))
    if (k === zoom) return
    // Keep the middle of what is seen in the middle.
    const cx = el ? (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth : 0.5
    const cy = el ? (el.scrollTop + el.clientHeight / 2) / el.scrollHeight : 0.5
    setZoom(k)
    requestAnimationFrame(() => {
      if (!el) return
      el.scrollLeft = cx * el.scrollWidth - el.clientWidth / 2
      el.scrollTop = cy * el.scrollHeight - el.clientHeight / 2
    })
  }
  const touchStart = (event) => {
    if (event.touches.length === 2) {
      const [a, b] = event.touches
      pinch.current = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), zoom }
    }
  }
  const touchMove = (event) => {
    if (event.touches.length !== 2 || !pinch.current) return
    const [a, b] = event.touches
    const ratio = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.current.d
    if (ratio > 1.35) zoomTo(pinch.current.zoom + 1)
    if (ratio < 0.75) zoomTo(pinch.current.zoom - 1)
  }
  const lastTap = useRef(0)
  const current = selected && layout.items.find((it) => same(it, selected))

  const onTile = (x, y) => {
    // A double tap zooms in (then back out at the biggest).
    const now = Date.now()
    if (now - lastTap.current < 300 && tool === 'move' && !current) {
      lastTap.current = 0
      return zoomTo(zoom === ZOOMS.length - 1 ? 0 : zoom + 1)
    }
    lastTap.current = now
    const there = farm.tileAt(coop, x, y, layout)
    if (there === 'henhouse' || there === 'outside') return setHint('Le poulailler reste dans son coin 🐔')
    const item = there && typeof there === 'object' ? there : null
    if (tool === 'path') {
      if (item) return setHint('Les chemins se posent sur une case libre')
      edit((c) => farm.togglePath(c, x, y))
      return setHint(null)
    }
    if (tool === 'hens') {
      if (item?.kind === 'hen') {
        edit((c) => farm.unpostHen(c, item.id))
        return setHint(`${HEN.get(item.id).icon} rentre au perchoir`)
      }
      if (!hen) return setHint('Choisis d’abord une poule en bas')
      if (item) return setHint('Pose la poule sur une case libre, à côté d’un bâtiment')
      const ok = edit((c) => farm.postHen(c, hen, x, y, posts))
      return setHint(ok ? `${HEN.get(hen).icon} au travail !` : `${posts} poules au travail au plus`)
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
        : tool === 'hens'
          ? hen
            ? `${HEN.get(hen).icon} : touche une case à côté d’un bâtiment (+${JOB.near * 100} %, +${JOB.trade * 100} % si c’est son métier ⭐)`
            : `Choisis une poule (${working.length}/${posts} au travail). Touche une poule posée pour la renvoyer.`
        : deco
          ? `${DECO.get(deco).icon} ${DECO.get(deco).label} : touche une case libre`
          : 'Choisis une décoration, puis la case où la poser')

  return createPortal(
    <div className="farm-editor" role="dialog" aria-modal="true" aria-label="Aménager la ferme">
      <header className="farm-editor__head">
        <b>Aménager la ferme</b>
        <span className="farm-editor__eggs">🥚 {eggs(coop.eggs)}</span>
        <span className="farm-editor__guard" title="Protection contre le renard">
          🦊 {Math.round(guard * 100)} %
        </span>
        <button type="button" className="farm-editor__done" onClick={onClose}>
          Terminé
        </button>
      </header>
      <div className="farm-editor__view">
      <section
        ref={stageRef}
        className={`coop-stage is-iso coop-decor--${coop.skin.decor} farm-editor__stage`}
        onTouchStart={touchStart}
        onTouchMove={touchMove}
        onTouchEnd={() => (pinch.current = null)}
      >
        <div className="farm-editor__canvas" style={{ width: `${ZOOMS[zoom] * 100}%`, height: `${ZOOMS[zoom] * 100}%` }}>
          <IsoFarm coop={coop} edit={{ selected: current ? [current.x, current.y] : null }} onTile={onTile} />
        </div>
      </section>
        <div className="farm-editor__zoom">
          <button type="button" aria-label="Zoomer" onClick={() => zoomTo(zoom + 1)} disabled={zoom === ZOOMS.length - 1}>
            ＋
          </button>
          <button type="button" aria-label="Dézoomer" onClick={() => zoomTo(zoom - 1)} disabled={zoom === 0}>
            －
          </button>
        </div>
      </div>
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
          {next && (
            <button
              type="button"
              className="coop-buy"
              disabled={coop.trophies.length < next.trophies || rules.freeFeathers(coop) < next.feathers}
              onClick={() => grow() && setHint(`Terrain agrandi : ${next.size} × ${next.size} !`)}
            >
              ⤢ {next.size} × {next.size} · {coop.trophies.length < next.trophies ? `🔒 ${next.trophies} trophées` : `🪶 ${next.feathers}`}
            </button>
          )}
        </div>
      )}
      {tool === 'hens' && !Object.keys(coop.hens).length && <p className="muted farm-editor__status">Fais éclore des poules spéciales pour les mettre au travail.</p>}
      {tool === 'hens' && (
        <ul className="farm-editor__decos">
          {SPECIAL_HENS.filter((h) => coop.hens[h.id]).map((h) => {
            const at = working.includes(h.id)
            return (
              <li key={h.id}>
                <button
                  type="button"
                  aria-pressed={hen === h.id}
                  onClick={() => {
                    setHen(h.id)
                    setHint(null)
                  }}
                >
                  <span className="farm-editor__deco-icon" aria-hidden="true">
                    {h.icon}
                  </span>
                  <small>{h.label}</small>
                  <b>{at ? '🛠️ au travail' : h.bonus.buildings ? `⭐ ${Object.keys(h.bonus.buildings).map((id) => BUILDING.get(id)?.icon).join('')}` : 'libre'}</b>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {tool === 'deco' && (
        <ul className="farm-editor__decos">
          {DECOS.filter(
            (d) =>
              farm.decosOwned(coop, d.id) > 0 ||
              (d.season ? d.season === season : !farm.isGift(d.id) && (!d.world || coop.worlds?.[d.world])),
          ).map((d) => {
            const locked = farm.decoLocked(coop, d.id)
            const sale = farm.decoForSale(d.id)
            const shed = farm.decosOwned(coop, d.id) - farm.decosPlaced(coop, d.id)
            const cost = farm.decoCost(coop, d.id)
            const full = (farm.decosTotal(coop) >= MAX_DECOS || !sale) && shed <= 0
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
                  {d.season && <i className="farm-editor__season">{SEASONS[d.season].label}</i>}
                  {d.fox > 0 && <i className="farm-editor__fox">🦊 +{d.fox}</i>}
                  <b>
                    {locked
                      ? `🔒 ${d.need} trophées`
                      : shed > 0
                        ? `${shed} en remise`
                        : farm.isGift(d.id)
                          ? 'Gagnée'
                          : !sale
                            ? 'Hors saison'
                            : `${d.world ? worldById(d.world).currency.icon : '🥚'} ${eggs(cost)}`}
                  </b>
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

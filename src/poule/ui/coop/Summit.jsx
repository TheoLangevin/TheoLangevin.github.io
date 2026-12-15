import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useShallow } from 'zustand/react/shallow'
import {
  ESSENCE_BONUS,
  GEAR_BAG,
  GEAR_DROP_EVERY,
  GEAR_FUSE,
  RARITIES,
  SLOTS,
  STAT_LABELS,
  TOWER_FLOOR_BONUS,
  TOWER_SECONDS,
  TOWER_TRIES,
  VERTUS,
} from '../../config/summit.js'
import * as rules from '../../domain/coop.js'
import * as S from '../../domain/summit.js'
import { useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'
import { eggs } from './format.js'
import './summit.css'

const pct = (n) => `${Math.round(n * 1000) / 10}`.replace('.', ',')
const statLine = (stat) => (stat.key === 'frenzyPower' ? `+${pct(stat.value / 100)} × frénésie` : `+${pct(stat.value)} % ${STAT_LABELS[stat.key].toLowerCase()}`)

/* ---------- Transcendance ---------- */

export function Transcend({ coop }) {
  const s = useCoop(useShallow((st) => ({ transcend: st.transcend, buy: st.buyVertu })))
  const [confirm, setConfirm] = useState(false)
  const summit = S.summitOf(coop)
  const gain = S.essenceGain(coop)
  const free = S.freeEssence(coop)
  return (
    <>
      <section className="card summit-hero">
        <h2>🌟 Transcendance</h2>
        <p className="muted">
          Un déménagement en plus grand : ta ferme repart de zéro <b>et tous tes mondes se referment</b>. Tu gagnes aussi tes plumes
          d’or comme en déménageant. Poules, trophées, labo, reliques et équipement restent.
        </p>
        <dl className="summit-facts">
          <div>
            <dt>Essence</dt>
            <dd>
              🌟 {summit.essence} · ×{`${Math.round(S.essenceMultiplier(coop) * 10) / 10}`.replace('.', ',')} de production
            </dd>
          </div>
          <div>
            <dt>Prochaine Essence</dt>
            <dd>à {eggs(S.nextEssenceAt(coop))} œufs pondus en tout</dd>
          </div>
          <div>
            <dt>Transcendances</dt>
            <dd>{summit.ascends}</dd>
          </div>
        </dl>
        <button type="button" className="big big--buy summit-go" disabled={gain < 1} onClick={() => setConfirm(true)}>
          {gain < 1 ? 'Pas encore d’Essence à gagner' : `Transcender (+${gain} Essence)`}
        </button>
        <small className="muted">Chaque Essence gagnée donne +{Math.round(ESSENCE_BONUS * 100)} % de production pour toujours, même dépensée.</small>
      </section>

      <div className="feather-bank summit-bank">
        <span aria-hidden="true">🌟</span>
        <b>{free}</b>
        <span>Essence à dépenser en Vertus</span>
      </div>

      <ul className="coop-list">
        {VERTUS.map((v) => {
          const level = S.vertuLevel(coop, v.id)
          const cost = S.vertuCost(coop, v.id)
          const total = v.per * level
          return (
            <li key={v.id} className={`coop-row${level ? ' is-owned' : ''}`}>
              <span className="coop-row__icon" aria-hidden="true">
                {v.icon}
              </span>
              <div className="coop-row__body">
                <b>
                  {v.label} <small className="muted">niv. {level}/{v.max}</small>
                </b>
                <small>
                  {v.times ? `+${pct(v.per / 100)}` : `${v.minus ? '−' : '+'}${pct(v.per)} %`} {v.detail} par niveau
                  {level > 0 && ` · en tout ${v.times ? `+${pct(total / 100)}` : `${v.minus ? '−' : '+'}${pct(total)} %`}`}
                </small>
              </div>
              <button type="button" className="coop-buy" disabled={cost === null || free < cost} onClick={() => s.buy(v.id)}>
                {cost === null ? 'Max' : `🌟 ${cost}`}
              </button>
            </li>
          )
        })}
      </ul>

      {confirm && (
        <Dialog
          title="Transcender ?"
          onClose={() => setConfirm(false)}
          actions={
            <button
              type="button"
              className="big big--buy"
              onClick={() => {
                setConfirm(false)
                s.transcend()
              }}
            >
              Transcender (+{gain} Essence)
            </button>
          }
        >
          <ul className="portal-facts">
            <li>🏚️ Œufs, bâtiments et améliorations repartent de zéro</li>
            <li>🌀 Tous tes mondes se referment : il faudra rouvrir les portails</li>
            <li>🪶 Tu gagnes tes plumes d’or comme en déménageant</li>
            <li>
              🌟 +{gain} Essence : production ×{`${Math.round((1 + ESSENCE_BONUS * (summit.essence + gain)) * 10) / 10}`.replace('.', ',')} pour toujours
            </li>
            <li>🐔 Poules, trophées, labo, reliques, Tour et équipement restent</li>
          </ul>
        </Dialog>
      )}
    </>
  )
}

/* ---------- La Tour infinie ---------- */

export function Tower({ coop }) {
  const start = useCoop((st) => st.startTower)
  const towerBoard = useAccount((st) => st.towerBoard)
  const [board, setBoard] = useState(null)
  const now = Date.now()
  const today = S.towerToday(coop, now)
  useEffect(() => {
    let gone = false
    towerBoard?.()
      .then((rows) => !gone && setBoard(rows))
      .catch(() => !gone && setBoard([]))
    return () => {
      gone = true
    }
  }, [towerBoard, today.top])
  const tap = rules.towerDamage(coop)
  return (
    <>
      <section className="card summit-hero tower-hero">
        <h2>🗼 La Tour infinie</h2>
        <p className="muted">
          Tape le gardien pendant {TOWER_SECONDS} s. Tes coups continuent sur les étages suivants : tu grimpes tous ceux que tu bats
          d’un coup. {TOWER_TRIES} essais par jour, retour à l’étage 1 chaque lundi.
        </p>
        <div className="tower-floor">
          <span className="tower-floor__guard" aria-hidden="true">
            {S.guardianOf(today.floor)}
          </span>
          <div>
            <b>Étage {today.floor}</b>
            <small>{eggs(today.hp)} PV · tes coups : {`${Math.round(tap * 10) / 10}`.replace('.', ',')} chacun</small>
          </div>
        </div>
        <dl className="summit-facts">
          <div>
            <dt>Cette semaine</dt>
            <dd>étage {today.top} battu</dd>
          </div>
          <div>
            <dt>Record</dt>
            <dd>
              étage {today.best} · +{Math.round(today.best * TOWER_FLOOR_BONUS * 100)} % de production
            </dd>
          </div>
          <div>
            <dt>Éclats</dt>
            <dd>💎 {S.summitOf(coop).shards}</dd>
          </div>
        </dl>
        <button type="button" className="big big--buy summit-go" disabled={today.left <= 0} onClick={start}>
          {today.left > 0 ? `Grimper (${today.left}/${TOWER_TRIES} essais)` : 'Plus d’essai aujourd’hui'}
        </button>
        <small className="muted">
          Chaque étage battu donne des éclats 💎 ; tous les {GEAR_DROP_EVERY} étages, un objet d’équipement. Ton record donne +
          {Math.round(TOWER_FLOOR_BONUS * 100)} % de production par étage, pour toujours.
        </small>
      </section>

      <section className="card coop-goal">
        <h2>🏅 Classement de la semaine</h2>
        {board === null ? (
          <p className="muted">Chargement…</p>
        ) : board.length === 0 ? (
          <p className="muted">Personne n’a encore grimpé cette semaine (il faut un compte pour y apparaître).</p>
        ) : (
          <ol className="tower-board">
            {board.map((row, i) => (
              <li key={row.uid ?? i}>
                <span>{i < 3 ? ['🥇', '🥈', '🥉'][i] : `${i + 1}.`}</span>
                <b>{row.pseudo}</b>
                <span>étage {row.floor}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <TowerFight coop={coop} />
    </>
  )
}

function TowerFight({ coop }) {
  const s = useCoop(useShallow((st) => ({ fight: st.fight, tap: st.tap, close: st.closeFight })))
  const [hits, setHits] = useState([])
  const [, setClock] = useState(0)
  const fight = s.fight
  const live = fight?.place === 'tower' && !fight.over
  useEffect(() => {
    if (!live) return undefined
    const id = setInterval(() => setClock((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [live])
  if (!fight || fight.place !== 'tower') return null
  const reached = S.floorReached(fight.floor, fight.damage)
  const at = Math.max(fight.floor, reached + 1)
  // Life left on the floor being hit, counted from the floor just beaten.
  const from = at > fight.floor ? S.towerHp(at - 1) : 0
  const life = Math.max(0, Math.min(1, 1 - (fight.damage - from) / (S.towerHp(at) - from)))
  const left = Math.max(0, Math.ceil((fight.endsAt - Date.now()) / 1000))
  const onTap = (event) => {
    event.preventDefault()
    if (!event.isTrusted || fight.over) return
    const { laid } = s.tap()
    if (!laid) return
    const id = Math.random()
    setHits((list) => [...list.slice(-10), { id, x: 30 + Math.random() * 40, laid }])
    setTimeout(() => setHits((list) => list.filter((h) => h.id !== id)), 700)
  }
  const r = fight.result
  return createPortal(
    <div className="bossfight tower-fight" role="dialog" aria-label="Combat dans la Tour">
      <div className="bossfight__top">
        <b>
          🗼 Étage {at}
          {reached >= fight.floor && <small> · +{reached - fight.floor + 1} battu{reached > fight.floor ? 's' : ''}</small>}
        </b>
        <span>⏱️ {left} s</span>
      </div>
      <div className="bossfight__life">
        <i style={{ width: `${life * 100}%` }} />
      </div>
      {!fight.over ? (
        <button type="button" className="bossfight__boss" onPointerDown={onTap} aria-label="Frapper le gardien">
          <span key={at}>{S.guardianOf(at)}</span>
          {hits.map((h) => (
            <em key={h.id} style={{ left: `${h.x}%` }}>
              −{`${Math.round(h.laid * 10) / 10}`.replace('.', ',')}
            </em>
          ))}
        </button>
      ) : (
        <div className="bossfight__result">
          {r?.won ? (
            <>
              <b>
                {r.climbed > 1 ? `${r.climbed} étages d’un coup ! 🚀` : 'Étage battu ! 🏆'}
              </b>
              <span>
                Étage {r.from} → {r.to} · 💎 +{r.shards}
              </span>
              {r.items.map((item) => (
                <span key={item.id} className="tower-loot" style={{ '--rarity': RARITIES[item.r].color }}>
                  {SLOTS.find((x) => x.id === item.s).icon} {S.itemName(item)}
                </span>
              ))}
            </>
          ) : (
            <>
              <b>Le gardien a tenu… 💥</b>
              <span>{Math.round((r?.share ?? 0) * 100)} % de ses PV. Améliore tes éperons ou ta Force du sommet.</span>
            </>
          )}
          <button type="button" className="coop-sell" onClick={s.close}>
            Retour au Sommet
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}

/* ---------- Équipement ---------- */

export function Gear({ coop }) {
  const act = useCoop((st) => st.gear)
  const fuse = useCoop((st) => st.fuseGear)
  const [open, setOpen] = useState(null)
  const summit = S.summitOf(coop)
  const worn = summit.worn
  const isWorn = (id) => Object.values(worn).includes(id)
  const bag = [...summit.bag].sort((a, b) => b.r - a.r || b.l - a.l || a.id - b.id)
  const item = open !== null ? summit.bag.find((i) => i.id === open) : null
  return (
    <>
      <section className="card summit-hero">
        <h2>🛡️ Équipement</h2>
        <p className="muted">
          Les objets se trouvent dans la Tour. Un par emplacement ; améliore-les avec tes éclats 💎, fusionne-en {GEAR_FUSE} du même
          type et de la même rareté pour un objet plus rare.
        </p>
        <div className="gear-slots">
          {SLOTS.map((slot) => {
            const on = summit.bag.find((i) => i.id === worn[slot.id])
            return (
              <button
                key={slot.id}
                type="button"
                className={`gear-slot${on ? ' is-on' : ''}`}
                style={on ? { '--rarity': RARITIES[on.r].color } : undefined}
                onClick={() => on && setOpen(on.id)}
              >
                <span aria-hidden="true">{slot.icon}</span>
                <b>{on ? S.itemName(on) : slot.label}</b>
                <small>{on ? `niv. ${on.l}` : 'vide'}</small>
              </button>
            )
          })}
        </div>
        <p className="gear-shards">
          💎 <b>{summit.shards}</b> éclats · sac {summit.bag.length}/{GEAR_BAG}
        </p>
      </section>

      {bag.length === 0 ? (
        <p className="muted summit-empty">Ton sac est vide : grimpe dans la Tour pour trouver tes premiers objets.</p>
      ) : (
        <ul className="coop-list">
          {bag.map((i) => (
            <li key={i.id} className="coop-row gear-row" style={{ '--rarity': RARITIES[i.r].color }}>
              <span className="coop-row__icon" aria-hidden="true">
                {SLOTS.find((x) => x.id === i.s).icon}
              </span>
              <div className="coop-row__body">
                <b>
                  {S.itemName(i)} <small className="muted">niv. {i.l}</small>
                </b>
                <small>{S.itemStats(i).map(statLine).join(' · ')}</small>
                <small className="gear-rarity">
                  {RARITIES[i.r].label}
                  {isWorn(i.id) ? ' · équipé' : ''}
                </small>
              </div>
              <button type="button" className="coop-buy" onClick={() => setOpen(i.id)}>
                Voir
              </button>
            </li>
          ))}
        </ul>
      )}

      {item && (
        <ItemSheet
          coop={coop}
          item={item}
          worn={isWorn(item.id)}
          onClose={() => setOpen(null)}
          act={(action, id) => {
            act(action, id)
            if (action === 'salvage') setOpen(null)
          }}
          fuse={(ids) => {
            fuse(ids)
            setOpen(null)
          }}
        />
      )}
    </>
  )
}

function ItemSheet({ coop, item, worn, onClose, act, fuse }) {
  const cost = S.upgradeCost(item)
  const shards = S.summitOf(coop).shards
  const mates = S.fuseMates(coop, item.id)
  const canFuse = !worn && mates.length >= GEAR_FUSE && mates.some((m) => m.id === item.id)
  const fuseIds = canFuse ? [item.id, ...mates.filter((m) => m.id !== item.id).slice(0, GEAR_FUSE - 1).map((m) => m.id)] : []
  const next = { ...item, l: item.l + 1 }
  return (
    <Dialog title={`${SLOTS.find((x) => x.id === item.s).icon} ${S.itemName(item)}`} onClose={onClose}>
      <div className="gear-sheet" style={{ '--rarity': RARITIES[item.r].color }}>
        <p className="gear-rarity">
          {RARITIES[item.r].label} · niveau {item.l}/{RARITIES[item.r].max}
        </p>
        <ul className="portal-facts">
          {S.itemStats(item).map((stat) => (
            <li key={stat.key}>{statLine(stat)}</li>
          ))}
        </ul>
        {cost !== null && <p className="muted">Niveau suivant : {S.itemStats(next).map(statLine).join(' · ')}</p>}
        <div className="gear-actions">
          {worn ? (
            <button type="button" className="coop-sell" onClick={() => act('off', item.s)}>
              Retirer
            </button>
          ) : (
            <button type="button" className="big big--buy" onClick={() => act('wear', item.id)}>
              Équiper
            </button>
          )}
          <button type="button" className="coop-sell" disabled={cost === null || shards < cost} onClick={() => act('upgrade', item.id)}>
            {cost === null ? 'Niveau max' : `Améliorer · 💎 ${cost}`}
          </button>
          {item.r < RARITIES.length - 1 && (
            <button type="button" className="coop-sell" disabled={!canFuse} onClick={() => fuse(fuseIds)}>
              {canFuse ? `Fusionner ${GEAR_FUSE} → ${RARITIES[item.r + 1].label.toLowerCase()}` : `Fusion : ${Math.min(mates.length, GEAR_FUSE)}/${GEAR_FUSE} pareils`}
            </button>
          )}
          {!worn && (
            <button type="button" className="coop-sell summit-danger" onClick={() => act('salvage', item.id)}>
              Recycler · 💎 +{S.salvageValue(item)}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  )
}

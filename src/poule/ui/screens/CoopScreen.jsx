import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  BUILDINGS,
  BUILDING_TIERS,
  COOP_SKINS,
  HEN_MAX_LEVEL,
  HEN_RARITIES,
  MASS_FROM,
  MILESTONES,
  PERKS,
  SPECIAL_HENS,
  TROPHIES,
  TROPHY_BONUS,
  FEATHER_BONUS,
  CALENDAR,
  MARKET_DAILY_CAP,
  FAMILY_EVENT_GOAL,
  SETTLE_SHARE,
  FRAGMENTS_FOR_EGG,
  HEN_MAX_LEVEL as TOP_LEVEL,
  isNightHour,
  UNLOCKS,
} from '../../config/coop.js'
import * as rules from '../../domain/coop.js'
import { useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'
import { usePoule } from '../../state/usePoule.js'
import Dialog from '../account/Dialog.jsx'
import { tokens } from '../format.js'
import { duration, eggs } from '../coop/format.js'
import Mannequin from '../road/Mannequin.jsx'
import { CoopEstate } from '../coop/CoopYard.jsx'
import IsoFarm from '../coop/IsoFarm.jsx'
import { PortalOverlay, WorldBar, WorldView } from '../coop/Worlds.jsx'
import TapState from '../coop/TapState.jsx'
import RoadLink from '../coop/RoadLink.jsx'
import Adventures from '../coop/Adventures.jsx'
import Trades from '../coop/Trades.jsx'
import { FeastBanner, LegendFinale, LegendPanel, LegendTestBar } from '../coop/Legend.jsx'
import { ApexFinale, ApexPanel, ApexTestButton, RainBanner } from '../coop/Apotheosis.jsx'
import { APEX_RAIN } from '../../config/apotheosis.js'
import { CreatorConsole, Decompile, Glitches, MatrixEgg, MatrixTestBar, MemoryCard, PillScene, Wake, WandPanel } from '../coop/Matrix.jsx'
import './coop.css'
import { SWAPS, TALENTS, talentPrice } from '../../config/feathers.js'
import HenSets, { HenDuos } from '../coop/HenSets.jsx'
import BonusSheet from '../coop/BonusSheet.jsx'
import FarmEditor from '../coop/FarmEditor.jsx'
import ContestSheet from '../coop/ContestSheet.jsx'
import CoopWheel from '../coop/CoopWheel.jsx'
import { BoostBar, Secrets } from '../coop/Boosts.jsx'
import Lab, { ChallengePicker } from '../coop/Lab.jsx'
import Garden, { Bourse } from '../coop/Garden.jsx'
import Council, { CouncilBanner } from '../coop/Council.jsx'
import { Gear, Tower, Transcend } from '../coop/Summit.jsx'
import { summitOpen } from '../../domain/summit.js'
import { moveSpeedup, nextGoal } from '../../domain/goal.js'

/** What each unlock opens, in the order a player meets them. */
const PARTS = [
  { id: 'upgrades', tab: 'Améliorations', hint: 'les améliorations' },
  { id: 'trophies', tab: 'Trophées', hint: 'les trophées' },
  { id: 'golden', tab: null, hint: 'l’œuf doré' },
  { id: 'hens', tab: 'Poules', hint: 'les poules spéciales' },
  { id: 'market', tab: 'Marché', hint: 'le marché aux œufs' },
  { id: 'skins', tab: 'Look', hint: 'le look du poulailler' },
  { id: 'prestige', tab: '🚚 Déménager', hint: 'le déménagement et les plumes d’or' },
]
/** The four sections of the farm and the parts each holds. */
const SECTIONS = [
  { id: 'farm', label: 'Ferme', parts: ['build', 'upgrades', 'garden'] },
  { id: 'hens', label: 'Poules', parts: ['hens', 'adventures'] },
  { id: 'goals', label: 'Objectifs', parts: ['goals', 'prestige', 'trophies'] },
  { id: 'atelier', label: 'Atelier', parts: ['council', 'lab', 'bourse', 'secrets'] },
  { id: 'more', label: 'Plus', parts: ['estate', 'market', 'skins'] },
  { id: 'summit', label: '⛰️', parts: ['ascend', 'tower', 'gear'] },
]

/** When the newer parts open (one at a time, so a new player is not flooded). */
const OPENS = {
  garden: (coop) => coop.lifetime >= 1e6 || Boolean(coop.garden),
  bourse: (coop) => coop.lifetime >= 1e9 || Object.keys(coop.stocks ?? {}).length > 0,
  lab: (coop) => coop.moves >= 1 || Boolean(coop.research?.current) || Object.keys(coop.research?.levels ?? {}).length > 0,
  secrets: (coop) => (coop.secrets?.length ?? 0) > 0 || coop.lifetime >= 1e7,
  ascend: summitOpen,
  tower: summitOpen,
  gear: summitOpen,
}

/** Parts already seen by this player (for the « Nouveau ! » badge). */
function seenParts() {
  try {
    return new Set(JSON.parse(localStorage.getItem('poule_seen_parts') ?? '[]'))
  } catch {
    return new Set()
  }
}
function markSeen(id) {
  try {
    const seen = seenParts()
    if (seen.has(id)) return
    seen.add(id)
    localStorage.setItem('poule_seen_parts', JSON.stringify([...seen]))
  } catch {
    // Private mode.
  }
}
const RARITY = new Map(HEN_RARITIES.map((r) => [r.id, r]))

/** Le Poulailler: tap the hen, build the coop. Each part opens as the coop grows. */
export default function CoopScreen() {
  const { coop, open } = useCoop(useShallow((s) => ({ coop: s.coop, open: s.open })))
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem('coop-tab') || 'build'
    } catch {
      return 'build'
    }
  })

  useEffect(() => {
    let close = null
    let gone = false
    open().then((stop) => (gone ? stop() : (close = stop)))
    return () => {
      gone = true
      close?.()
    }
  }, [open])

  if (!coop) return <main className="screen" aria-busy="true" />

  const now = Date.now()
  const claimable =
    Boolean(rules.calendarToday(coop, now)) ||
    (coop.orders?.list ?? []).some((order, i) => !coop.orders.claimed.includes(i) && rules.orderProgress(coop, order).done >= order.goal)
  const seen = seenParts()
  const parts = [
    { id: 'build', label: 'Bâtiments' },
    ...(rules.unlocked(coop, 'upgrades') ? [{ id: 'goals', label: 'Commandes' }] : []),
    ...PARTS.filter((p) => p.tab && rules.unlocked(coop, p.id)).map((p) => ({ id: p.id, label: p.tab })),
    ...(rules.unlocked(coop, 'hens') ? [{ id: 'adventures', label: 'Aventures' }] : []),
    ...(Object.keys(coop.buildings).length > 0 && rules.unlocked(coop, 'upgrades') ? [{ id: 'estate', label: 'Domaine' }] : []),
    ...[
      { id: 'garden', label: '🌱 Potager' },
      { id: 'lab', label: '🔬 Labo' },
      { id: 'bourse', label: '📈 Bourse' },
      { id: 'secrets', label: '🤫 Secrets' },
    ].filter((p) => OPENS[p.id](coop)),
    ...(coop.legendAt ? [{ id: 'council', label: '👑 Conseil' }] : []),
    ...[
      { id: 'ascend', label: '🌟 Transcendance' },
      { id: 'tower', label: '🗼 Tour' },
      { id: 'gear', label: '🛡️ Équipement' },
    ].filter((p) => OPENS[p.id](coop)),
  ].map((p) => (OPENS[p.id] && !seen.has(p.id) ? { ...p, fresh: true } : p))
  // Four sections instead of nine tabs; each keeps its parts as sub-tabs.
  const sections = SECTIONS.map((section) => ({ ...section, parts: parts.filter((p) => section.parts.includes(p.id)) })).filter((section) => section.parts.length)
  const current = sections.find((section) => section.parts.some((p) => p.id === tab)) ?? sections[0]
  const shown = current.parts.some((p) => p.id === tab) ? tab : current.parts[0].id
  if (OPENS[shown]) markSeen(shown)
  const pick = (id) => {
    setTab(id)
    if (OPENS[id]) markSeen(id)
    try {
      sessionStorage.setItem('coop-tab', id)
    } catch {
      // Private mode.
    }
  }
  const next = PARTS.find((p) => !rules.unlocked(coop, p.id))

  if (coop.world !== 'farm') {
    return (
      <main className="screen screen--coop">
        <WorldBar coop={coop} />
        <WorldView coop={coop} />
        <RoadLink coop={coop} />
        <PortalOverlay />
        <Away />
      </main>
    )
  }

  return (
    <main className={`screen screen--coop${coop.apexAt ? ' coop--apex' : ''}`}>
      <LegendTestBar />
      <ApexTestButton />
      <MatrixTestBar />
      <Glitches coop={coop} />
      <WorldBar coop={coop} />
      <FeastBanner />
      <RainBanner />
      <Stage coop={coop} />
      <NextGoal coop={coop} now={now} shown={new Set(parts.map((p) => p.id))} pick={pick} />
      <CouncilBanner now={now} />
      <BoostBar coop={coop} now={now} />
      {(rules.unlocked(coop, 'upgrades') || coop.grain > 0) && <RoadLink coop={coop} />}
      <div className="coop-nav">
        {sections.length > 1 && (
          <div
            className={`segmented coop-sections${sections.some((x) => x.id === 'summit') ? ' has-summit' : ''}`}
            role="tablist"
            aria-label="Poulailler"
          >
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={section === current}
                onClick={() => pick(section.parts.some((p) => p.id === tab) ? tab : section.parts[0].id)}
              >
                {section.id === 'summit' ? <span aria-label="Sommet">⛰️</span> : section.label}
                {section.id === 'goals' && claimable && <i className="coop-sections__dot" aria-label="à récupérer" />}
                {section.parts.some((p) => p.fresh) && <i className="coop-sections__dot coop-sections__dot--new" aria-label="nouveau" />}
              </button>
            ))}
          </div>
        )}
        {current.parts.length > 1 && (
          <div className="chips coop-tabs" role="tablist" aria-label={current.label}>
            {current.parts.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={shown === t.id} onClick={() => pick(t.id)}>
                {t.label}
                {t.fresh && <span className="coop-new">Nouveau !</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      {next && (
        <div className="coop-next" aria-label="Prochaine nouveauté">
          <span>
            Bientôt : <b>{next.hint}</b>
          </span>
          <i style={{ '--ratio': Math.min(1, coop.lifetime / UNLOCKS[next.id]) }} />
        </div>
      )}
      {shown === 'build' && <Buildings coop={coop} />}
      {shown === 'goals' && <Goals coop={coop} />}
      {shown === 'adventures' && <Adventures coop={coop} />}
      {shown === 'upgrades' && <Upgrades coop={coop} />}
      {shown === 'hens' && <Hens coop={coop} />}
      {shown === 'trophies' && <Trophies coop={coop} />}
      {shown === 'market' && <Market coop={coop} />}
      {shown === 'skins' && <Skins coop={coop} />}
      {shown === 'prestige' && <Prestige coop={coop} />}
      {shown === 'estate' && <CoopEstate coop={coop} />}
      {shown === 'secrets' && <Secrets coop={coop} />}
      {shown === 'lab' && <Lab coop={coop} now={now} />}
      {shown === 'garden' && <Garden coop={coop} now={now} />}
      {shown === 'bourse' && <Bourse coop={coop} now={now} />}
      {shown === 'council' && <Council coop={coop} now={now} />}
      {shown === 'ascend' && <Transcend coop={coop} />}
      {shown === 'tower' && <Tower coop={coop} />}
      {shown === 'gear' && <Gear coop={coop} />}
      <LegendFinale />
      <ApexFinale />
      <PillScene />
      <Wake />
      <Decompile />
      <CreatorConsole />
      <PortalOverlay />
      <Away />
    </main>
  )
}

/** « Prochain objectif »: the one thing worth doing now, and a button to its part. */
function NextGoal({ coop, now, shown, pick }) {
  const goal = nextGoal(coop, now, (part) => shown.has(part))
  const go = goal.part && shown.has(goal.part) ? goal.part : null
  return (
    <section className={`card coop-goalcard coop-goalcard--${goal.id}`} aria-label="Prochain objectif">
      <span className="coop-goalcard__icon" aria-hidden="true">
        {goal.icon}
      </span>
      <div className="coop-goalcard__body">
        <small>Prochain objectif</small>
        <b>{goal.title}</b>
        <span>{goal.detail}</span>
        {goal.ratio != null && <i className="coop-progress" style={{ '--ratio': Math.min(1, goal.ratio) }} />}
      </div>
      {go && (
        <button
          type="button"
          className="coop-goalcard__go"
          onClick={() => {
            pick(go)
            document.querySelector('.coop-nav')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
        >
          Y aller
        </button>
      )}
    </section>
  )
}

/** The counter, the big hen and the golden egg. */
function Stage({ coop }) {
  const tap = useCoop((s) => s.tap)
  const golden = useCoop((s) => s.golden)
  const catchGolden = useCoop((s) => s.catchGolden)
  const fox = useCoop((s) => s.fox)
  const chaseFox = useCoop((s) => s.chaseFox)
  const tapShare = useCoop((s) => s.tapShare)
  const equipped = usePoule((s) => s.equipped)
  const [floaters, setFloaters] = useState([])
  const [squash, setSquash] = useState(0)
  const [bonus, setBonus] = useState(false)
  const [editing, setEditing] = useState(false)
  const [contestOpen, setContest] = useState(false)
  const [wheelOpen, setWheel] = useState(false)
  const stage = useRef(null)
  const now = Date.now()
  const frenzy = now < coop.frenzyUntil
  const skin = COOP_SKINS.find((s) => s.id === coop.skin.hen)
  // What is laid now, boosts included (the counter grows at this rate).
  const rain = useCoop((s) => s.rain)
  const pps = rules.liveProduction(coop, now) * (rain?.until > now ? APEX_RAIN.prod : 1)
  const boosts = rules.runningBoosts(coop, now).filter((b) => b.kind === 'prod' || b.kind === 'tap')
  const event = rules.activeEvent(now)

  const onTap = (event) => {
    event.preventDefault()
    // Taps made by a script (dispatched events) do not count.
    if (!event.isTrusted) return
    const { laid, lucky } = tap(1)
    if (laid > 0) window.dispatchEvent(new Event('coop:tap'))
    const box = stage.current.getBoundingClientRect()
    const id = Math.random()
    setFloaters((list) => [...list.slice(-12), { id, x: event.clientX - box.left, y: event.clientY - box.top, laid, lucky }])
    setTimeout(() => setFloaters((list) => list.filter((f) => f.id !== id)), 900)
    setSquash((n) => n + 1)
  }

  return (
    <>
    <section
      ref={stage}
      className={`coop-stage is-iso coop-decor--${coop.skin.decor}${frenzy ? ' is-frenzy' : ''}${coop.skin.decor === 'farm' && isNightHour(new Date().getHours()) ? ' is-dark' : ''}`}
    >
      <IsoFarm coop={coop} />
      {event && <div className="coop-snow" aria-hidden="true" />}
      {coop.apexAt > 0 && <div className="coop-apex-halo" aria-hidden="true" />}
      <MatrixEgg coop={coop} />
      {editing && <FarmEditor onClose={() => setEditing(false)} />}
      {wheelOpen && <CoopWheel onClose={() => setWheel(false)} />}
      {contestOpen && <ContestSheet onClose={() => setContest(false)} />}
      <div className="coop-count">
        <b>{eggs(coop.eggs)}</b> œufs
        <small>{pps > 0 ? `${eggs(pps)} par seconde` : 'Touche la poule pour pondre !'}</small>
        {event && <span className="coop-event">🎄 {event.label}</span>}
        <TapState share={tapShare} />
        {rules.isFed(coop, now) && <span className="coop-fed">🌾 Nourries ×2</span>}
        {rules.settling(coop) < 1 && (
          <span className="coop-settle">🚚 Les poules s’installent : {Math.floor(rules.settling(coop) * 100)} %</span>
        )}
        {frenzy && <span className="coop-frenzy">Frénésie ×{String(Math.round(rules.frenzyMultiplier(coop) * 10) / 10).replace('.', ',')} · {Math.ceil((coop.frenzyUntil - now) / 1000)} s</span>}
        {boosts.map((b) => (
          <span key={b.id} className="coop-frenzy coop-boostchip">
            {b.icon} {b.label} · {b.left >= 60_000 ? `${Math.ceil(b.left / 60_000)} min` : `${Math.ceil(b.left / 1000)} s`}
          </span>
        ))}
      </div>
      {bonus && <BonusSheet coop={coop} onClose={() => setBonus(false)} />}
      <button
        type="button"
        className={`coop-hen coop-hen--${skin.id}`}
        key={squash % 2}
        onPointerDown={onTap}
        aria-label={`Pondre, ${eggs(rules.tapValue(coop, now))} œufs par toucher`}
      >
        <Mannequin equipped={equipped ?? {}} size="large" />
        {skin.accessory && <span className="coop-hen__accessory" aria-hidden="true">{skin.accessory}</span>}
      </button>
      {floaters.filter((f) => f.laid > 0).map((f) => (
        <span key={f.id} className={`coop-float${f.lucky ? ' is-lucky' : ''}`} style={{ left: f.x, top: f.y }} aria-hidden="true">
          +{eggs(f.laid)}
        </span>
      ))}
      {golden && (
        <button
          key={golden.id}
          type="button"
          className="coop-golden"
          style={{ left: `${golden.x}%`, top: `${golden.y}%` }}
          onPointerDown={catchGolden}
          aria-label="Attraper l’œuf doré"
        >
          🥚
        </button>
      )}
      {fox && (
        <button
          key={fox.id}
          type="button"
          className="coop-fox"
          style={{ left: `${fox.x}%`, top: `${fox.y}%` }}
          onPointerDown={chaseFox}
          aria-label="Chasser le renard"
        >
          🦊
        </button>
      )}
    </section>
    <div className="coop-actions">
      <button type="button" onClick={() => setEditing(true)}>
        🛠️ <span>Décor</span>
      </button>
      <button type="button" className={rules.coopWheelSpun(coop, now) ? undefined : 'is-ready'} onClick={() => setWheel(true)}>
        🎡 <span>Roue</span>
      </button>
      <button type="button" onClick={() => setContest(true)}>
        🏆 <span>Top</span>
      </button>
      {pps > 0 && (
        <button type="button" onClick={() => setBonus(true)}>
          📊 <span>{rules.bonusSummary(coop, now).total}</span>
        </button>
      )}
    </div>
    </>
  )
}

function Buy({ cost, have, onClick, label, qty = 1 }) {
  return (
    <button type="button" className="coop-buy" disabled={have < cost} onClick={onClick} aria-label={label}>
      {qty > 1 && <small>×{qty}</small>}🥚 {eggs(cost)}
    </button>
  )
}

const MODES = [1, 10, 'palier', 'max']
const modeLabel = (m) => (m === 'max' ? 'Max' : m === 'palier' ? 'Palier' : `×${m}`)

function Buildings({ coop }) {
  const { buy, mode, setMode } = useCoop(useShallow((s) => ({ buy: s.buyBuilding, mode: s.buyMode, setMode: s.setBuyMode })))
  const { shown, next } = rules.visibleBuildings(coop)
  const total = rules.production(coop) || 1
  const buys = rules.bestBuys(coop)
  return (
    <>
    {buys.best?.kind === 'upgrade' && <BestUpgradeHint coop={coop} best={buys.best} />}
    {coop.bought >= 10 && (
      <div className="segmented coop-modes" role="group" aria-label="Quantité à acheter">
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
            {modeLabel(m)}
          </button>
        ))}
      </div>
    )}
    <ul className="coop-list">
      {shown.map((b) => {
        const n = rules.owned(coop, b.id)
        const qty = mode === 'max' ? Math.max(1, rules.affordable(coop, b.id)) : mode === 'palier' ? (rules.toMilestone(n) ?? 1) : mode === 100 ? 100 : mode
        const back = buys.buildings[b.id]
        const best = buys.best?.kind === 'building' && buys.best.id === b.id
        const cost = rules.buildingCostN(b.id, n, qty, coop)
        const pps = rules.buildingPps(coop, b.id) * rules.globalMultiplier(coop)
        const milestone = MILESTONES.find((m) => n < m)
        const level = rules.buildingLevel(n)
        const tier = BUILDING_TIERS[Math.max(0, level - 1)]
        const can = coop.eggs >= cost
        return (
          <li key={b.id} className={`coop-row coop-row--building${can ? ' is-affordable' : ''}${best ? ' is-best' : ''}`}>
            {best && <span className="coop-best" title="L’achat le plus rentable">⭐ Meilleur achat</span>}
            <span className="coop-row__tile" aria-hidden="true" style={n > 0 ? { '--tier': tier.color } : undefined}>
              {b.icon}
              {n > 0 && <i>{n}</i>}
            </span>
            <div className="coop-row__body">
              <b>
                {b.label}
                {n > 0 && <small className="coop-tier" style={{ '--tier': tier.color }}>{tier.label}</small>}
              </b>
              <small>
                {n ? `${eggs(pps)}/s · ${pps / total < 0.01 ? '< 1' : Math.round((pps / total) * 100)} %` : `+${eggs(b.pps * rules.globalMultiplier(coop))}/s chacun`}
                {b.mass && n > MASS_FROM && <span className="coop-mass"> · 💪 masse +{Math.round(rules.massBonus(coop, b.id) * 100)} %</span>}
                {b.mass && n > 0 && n <= MASS_FROM && <span className="coop-mass"> · 💪 masse dès {MASS_FROM + 1}</span>}
              </small>
              {back != null && <small className="coop-payback">⏱️ Remboursé en {payTime(back)}</small>}
              {n > 0 && rules.unlocked(coop, 'upgrades') && <Manager coop={coop} id={b.id} />}
              {n > 0 && milestone && (
                <span
                  className="coop-row__milestone"
                  role="img"
                  aria-label={`Niveau ${level + 1} à ${milestone} : production doublée (${n}/${milestone})`}
                  title={`Niveau ${level + 1} à ${milestone} : production ×2`}
                  style={{ '--ratio': n / milestone }}
                />
              )}
            </div>
            <Buy cost={cost} have={coop.eggs} onClick={() => buy(b.id)} label={`Acheter ${qty} ${b.label}`} qty={qty} />
          </li>
        )
      })}
      {next && (
        <li className="coop-row is-mystery">
          <span className="coop-row__icon" aria-hidden="true">❔</span>
          <div className="coop-row__body">
            <b>???</b>
            <small className="muted">Se révèle à {eggs(next.cost * 0.5)} œufs en poche</small>
          </div>
        </li>
      )}
    </ul>
    </>
  )
}

/** « Repayment » time, short: 45 s, 12 min, 3 h 20, 2 j. */
function payTime(seconds) {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} s`
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`
  if (seconds < 86400) {
    const h = Math.floor(seconds / 3600)
    const m = Math.round((seconds % 3600) / 60)
    return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
  }
  return `${Math.round(seconds / 86400)} j`
}

/** A building's hen manager: hire her once, then switch her on or off. */
function Manager({ coop, id }) {
  const hire = useCoop((s) => s.hireManager)
  const toggle = useCoop((s) => s.toggleManager)
  if (rules.hasManager(coop, id)) {
    const on = coop.managers[id]
    return (
      <button type="button" className={`coop-manager${on ? ' is-on' : ''}`} onClick={() => toggle(id)} aria-pressed={on}>
        👩‍💼 Gérante {on ? 'au travail' : 'en pause'}
      </button>
    )
  }
  const cost = rules.managerCost(coop, id)
  return (
    <button type="button" className="coop-manager" disabled={coop.eggs < cost} onClick={() => hire(id)}>
      👩‍💼 Gérante · 🥚 {eggs(cost)}
    </button>
  )
}

/** On the buildings tab, when the best buy is an upgrade: say so. */
function BestUpgradeHint({ coop, best }) {
  const upgrade = rules.shopUpgrades(coop).find((u) => u.id === best.id)
  if (!upgrade) return null
  return (
    <p className="coop-best-hint">
      ⭐ Meilleur achat en ce moment : <b>{upgrade.label}</b> (Améliorations), remboursé en {payTime(best.seconds)}
    </p>
  )
}

function Upgrades({ coop }) {
  const buy = useCoop((s) => s.buyUpgrade)
  const buys = rules.bestBuys(coop)
  const list = rules.shopUpgrades(coop).slice(0, 8)
  if (!list.length) return <p className="note">Achète d’autres bâtiments pour débloquer des améliorations.</p>
  return (
    <ul className="coop-list">
      {list.map((u) => (
        <li key={u.id} className={`coop-row${buys.best?.id === u.id ? ' is-best' : ''}`}>
          {buys.best?.id === u.id && <span className="coop-best">⭐ Meilleur achat</span>}
          <span className="coop-row__icon" aria-hidden="true">{u.building ? BUILDINGS.find((b) => b.id === u.building).icon : '👆'}</span>
          <div className="coop-row__body">
            <b>{u.label}</b>
            <small>{u.detail}</small>
            {buys.upgrades[u.id] != null && <small className="coop-payback">⏱️ Remboursé en {payTime(buys.upgrades[u.id])}</small>}
          </div>
          <Buy cost={u.cost} have={coop.eggs} onClick={() => buy(u.id)} label={`Acheter ${u.label}`} />
        </li>
      ))}
    </ul>
  )
}

function Hens({ coop }) {
  const s = useCoop(useShallow((st) => ({ hatch: st.hatch, toggle: st.toggleHen, fuse: st.fuse, fragments: st.hatchFragments })))
  const away = new Set(coop.expeditions.map((e) => e.hen))
  const cost = rules.hatchCost(coop)
  const slots = rules.henSlots(coop)
  return (
    <>
      <section className="card coop-incubator">
        <div>
          <b>Couveuse</b>
          <small className="muted">
            Fais éclore un œuf : une poule au hasard ({HEN_RARITIES.map((r) => `${r.label.toLowerCase()} ${Math.round(r.chance * 100)} %`).join(', ')}).
            Un doublon fait monter sa poule de niveau.
          </small>
        </div>
        {coop.tickets > 0 ? (
          <button type="button" className="coop-buy" onClick={s.hatch}>
            🎟️ Gratuit <small>({coop.tickets})</small>
          </button>
        ) : (
          <Buy cost={cost} have={coop.eggs} onClick={s.hatch} label="Faire éclore un œuf" />
        )}
      </section>
      {coop.fragments > 0 && (
        <section className="card coop-incubator">
          <div>
            <b>🧩 Fragments : {coop.fragments}/{FRAGMENTS_FOR_EGG}</b>
            <small className="muted">Ramenés par les longues expéditions : un œuf sûr d’être épique ou légendaire.</small>
          </div>
          <button type="button" className="coop-buy" disabled={coop.fragments < FRAGMENTS_FOR_EGG} onClick={s.fragments}>
            Faire éclore
          </button>
        </section>
      )}
      <Trades coop={coop} />
      <section className="card coop-collections">
        <b>Collections</b>
        <small className="muted">Toutes les poules d’une rareté : un bonus de production pour toujours.</small>
        <ul>
          {rules.collections(coop).map((c) => (
            <li key={c.id} className={c.done ? 'is-done' : ''} style={{ '--rarity': c.color }}>
              <span>{c.label}</span>
              <span>
                {c.got}/{c.total}
              </span>
              <b>+{Math.round(c.bonus * 100)} %</b>
            </li>
          ))}
        </ul>
      </section>
      {rules.settling(coop) < 1 && (
        <p className="note">
          🚚 Après le déménagement, tes poules s’installent : leurs bonus (et ceux des collections) sont à{' '}
          {Math.floor(rules.settling(coop) * 100)} %. Ils reviennent en entier quand le nouveau poulailler aura pondu{' '}
          {eggs(coop.lastRun * SETTLE_SHARE)} œufs.
        </p>
      )}
      <HenSets coop={coop} />
      <HenDuos coop={coop} />
      <p className="note">
        Places au perchoir : {coop.equipped.length}/{slots}. Touche une poule pour l’installer ou la retirer. Les poules
        n’agissent que sur le poulailler.
      </p>
      <ul className="coop-hens">
        {SPECIAL_HENS.filter(
          (hen) => (!hen.event || coop.hens[hen.id] || rules.activeEvent(Date.now())?.hen === hen.id) && (!hen.night || coop.hens[hen.id] || isNightHour(new Date().getHours())),
        ).map((hen) => {
          const level = coop.hens[hen.id]
          const on = coop.equipped.includes(hen.id)
          const rarity = RARITY.get(hen.rarity)
          return (
            <li key={hen.id}>
              <button
                type="button"
                className={`coop-hencard${on ? ' is-on' : ''}${level ? '' : ' is-locked'}${level > TOP_LEVEL ? ' is-star' : ''}`}
                style={{ '--rarity': rarity.color }}
                disabled={!level || away.has(hen.id) || (!on && coop.equipped.length >= slots)}
                onClick={() => s.toggle(hen.id)}
                aria-pressed={on}
              >
                <span className="coop-hencard__icon" aria-hidden="true">{level ? hen.icon : '❔'}</span>
                <b>{level ? hen.label : '???'}</b>
                <small style={{ color: rarity.color }}>{hen.event ? 'Événement' : hen.night ? '🌙 Nuit' : rarity.label}</small>
                {away.has(hen.id) && <small>🧭 En expédition</small>}
                {level ? (
                  <>
                    <small>
                      {hen.detail}
                      {level > 1 ? ` · ×${rules.henScale(coop, hen.id)}` : ''}
                    </small>
                    <span className="coop-stars" aria-label={level > TOP_LEVEL ? 'Étoilée' : `Niveau ${level}`}>
                      {level > TOP_LEVEL ? '🌟 Étoilée' : `${'★'.repeat(level)}${'☆'.repeat(TOP_LEVEL - level)}`}
                    </span>
                    {level === TOP_LEVEL && (coop.dupes[hen.id] ?? 0) > 0 && (
                      <small>
                        Doublons {coop.dupes[hen.id]}/{rules.starDupes(coop)}
                      </small>
                    )}
                  </>
                ) : (
                  <small className="muted">À découvrir</small>
                )}
              </button>
              {level === TOP_LEVEL && (coop.dupes[hen.id] ?? 0) >= rules.starDupes(coop) && (
                <button type="button" className="coop-buy coop-fuse" onClick={() => s.fuse(hen.id)}>
                  🌟 Fusionner
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Trophies({ coop }) {
  const got = coop.trophies.length
  const stats = [
    ['Œufs pondus en tout', eggs(coop.lifetime)],
    ['Depuis le dernier déménagement', eggs(coop.total)],
    ['Cette semaine', eggs(rules.weekEggs(coop))],
    ['Record de production', `${eggs(coop.bestPps)}/s`],
    ['Temps de jeu', duration(coop.played)],
    ['Touchers', eggs(coop.taps)],
    ['Bâtiments achetés', eggs(coop.bought)],
    ['Œufs éclos', eggs(coop.hatched)],
    ['Œufs dorés attrapés', eggs(coop.golden)],
    ['Déménagements', eggs(coop.moves)],
  ]
  return (
    <>
      <WandPanel coop={coop} />
      <MemoryCard coop={coop} />
      <ApexPanel coop={coop} />
      <LegendPanel coop={coop} />
      <section className="card coop-prestige">
        <h2>Statistiques</h2>
        <dl>
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="note">
        {got}/{TROPHIES.length} trophées · +{Math.round(got * TROPHY_BONUS * 100)} % de production. Ils restent même après un
        déménagement.
      </p>
      <ul className="coop-trophies">
        {TROPHIES.map((t) => {
          const done = coop.trophies.includes(t.id)
          return (
            <li key={t.id} className={done ? 'is-done' : ''} title={`${t.label} : ${t.detail}`}>
              <span aria-hidden="true">{t.icon}</span>
              <b>{t.label}</b>
              <small>{t.detail}</small>
              {!done && <i style={{ '--ratio': rules.trophyProgress(coop, t) }} />}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Market({ coop }) {
  const sell = useCoop((s) => s.sell)
  const now = Date.now()
  const perToken = rules.eggsPerToken(coop)
  const left = rules.marketLeft(coop, now)
  const could = Math.min(left, Math.floor((coop.eggs / perToken) * 100))
  return (
    <section className="card coop-market">
      <h2>Marché aux œufs</h2>
      <p className="muted">
        Échange tes œufs contre des jetons pour la route. Le prix suit ta production, et le marché n’achète que{' '}
        {tokens(MARKET_DAILY_CAP)} jetons par jour.
      </p>
      <dl>
        <div>
          <dt>1 jeton</dt>
          <dd>🥚 {eggs(perToken)}</dd>
        </div>
        <div>
          <dt>Reste aujourd’hui</dt>
          <dd>{tokens(left)} jetons</dd>
        </div>
      </dl>
      <button type="button" className="coop-sell" disabled={could <= 0} onClick={sell}>
        {left <= 0 ? 'Revenez demain' : could > 0 ? `Vendre pour ${tokens(could)} jetons` : 'Pas assez d’œufs'}
      </button>
    </section>
  )
}

function Skins({ coop }) {
  const s = useCoop(useShallow((st) => ({ buy: st.buySkin, wear: st.wearSkin })))
  const group = (kind, title) => (
    <>
      <h2 className="section-title">{title}</h2>
      <ul className="coop-list">
        {COOP_SKINS.filter(
          (skin) =>
            skin.kind === kind &&
            (!skin.event || coop.skins.includes(skin.id) || rules.activeEvent(Date.now())?.id === skin.event) &&
            (!skin.season || coop.skins.includes(skin.id)) &&
            (!skin.feathers || coop.skins.includes(skin.id)),
        ).map((skin) => {
          const has = coop.skins.includes(skin.id)
          const worn = coop.skin[kind] === skin.id
          return (
            <li key={skin.id} className="coop-row">
              <span className={`coop-row__icon coop-swatch coop-decor--${skin.id}`} aria-hidden="true">
                {skin.accessory ?? (kind === 'hen' ? '🐔' : '')}
              </span>
              <div className="coop-row__body">
                <b>{skin.label}</b>
                <small className="muted">
                  {worn ? 'Porté' : has ? 'À toi' : skin.event ? 'Événement : seulement pendant les fêtes' : 'À acheter'}
                </small>
              </div>
              {has ? (
                <button type="button" className="coop-buy" disabled={worn} onClick={() => s.wear(skin.id)}>
                  {worn ? 'Porté' : 'Porter'}
                </button>
              ) : (
                <Buy cost={skin.cost} have={coop.eggs} onClick={() => s.buy(skin.id)} label={`Acheter ${skin.label}`} />
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
  return (
    <>
      <p className="note">La grande poule porte aussi la tenue de la Boutique.</p>
      {group('hen', 'Poule')}
      {group('decor', 'Décor')}
    </>
  )
}

function Prestige({ coop }) {
  const s = useCoop(
    useShallow((st) => ({ move: st.moveHouse, buy: st.buyPerk, buyTalent: st.buyTalent, buySkin: st.buySkin, wear: st.wearSkin, swap: st.swapFeathers })),
  )
  const [confirm, setConfirm] = useState(false)
  const [challenge, setChallenge] = useState(null)
  const [view, setView] = useState('perks')
  const gain = rules.featherGain(coop)
  const free = rules.freeFeathers(coop)
  return (
    <>
      <section className="card coop-prestige">
        <h2>🚚 Déménager</h2>
        <p className="muted">
          Repars de zéro dans un poulailler neuf : œufs, bâtiments et améliorations s’en vont ; poules, looks et trophées
          restent. Tu gagnes des plumes d’or : chacune donne +{Math.round(FEATHER_BONUS * 100)} % de production pour
          toujours.
        </p>
        <dl>
          <div>
            <dt>Plumes d’or</dt>
            <dd>🪶 {coop.feathers} (+{Math.round(coop.feathers * FEATHER_BONUS * 100)} %)</dd>
          </div>
          <div>
            <dt>Prochaine plume</dt>
            <dd>à {eggs(rules.nextFeatherAt(coop))} œufs pondus en tout</dd>
          </div>
        </dl>
        <button type="button" className="coop-sell" disabled={gain < 1} onClick={() => setConfirm(true)}>
          {gain < 1 ? 'Pas encore de plume à gagner' : `Déménager (+${gain} plume${gain > 1 ? 's' : ''})`}
        </button>
        {gain >= 1 && (
          <p className="coop-prestige__why">
            ⚡ Après ce déménagement, ta ferme pondra <b>×{Math.round(moveSpeedup(coop, gain) * 10) / 10}</b> plus vite qu’aujourd’hui,
            pour toujours. Tu rattrapes ton niveau actuel en général en quelques minutes.
          </p>
        )}
      </section>
      <div className="feather-bank">
        <span aria-hidden="true">🪶</span>
        <b>{free}</b>
        <span>plume{free > 1 ? 's' : ''} à dépenser</span>
        <small>Dépenser une plume garde son bonus de production.</small>
      </div>
      <div className="chips feather-tabs" role="tablist" aria-label="Plumes d’or">
        {[
          ['perks', 'Atouts'],
          ['talents', 'Talents'],
          ['looks', 'Looks'],
          ['swaps', 'Échanges'],
        ].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}>
            {label}
          </button>
        ))}
      </div>
      {view === 'perks' && (
        <ul className="coop-list">
          {PERKS.filter((perk) => !perk.requires || coop.perks.includes(perk.requires) || coop.perks.includes(perk.id)).map((perk) => {
            const has = coop.perks.includes(perk.id)
            return (
              <li key={perk.id} className={`coop-row${has ? ' is-owned' : ''}`}>
                <span className="coop-row__icon" aria-hidden="true">{perk.icon}</span>
                <div className="coop-row__body">
                  <b>{perk.label}</b>
                  <small>{perk.detail}</small>
                </div>
                <button type="button" className="coop-buy" disabled={has || free < perk.cost} onClick={() => s.buy(perk.id)}>
                  {has ? 'Acquis' : `🪶 ${perk.cost}`}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {view === 'talents' && (
        <>
          <p className="note">Des talents sans fin : chaque niveau coûte un peu plus que le précédent.</p>
          <ul className="coop-list">
            {TALENTS.filter((t) => !t.mastery).map((t) => {
              const level = rules.talent(coop, t.id)
              const top = t.max !== null && level >= t.max
              const cost = talentPrice(t, level)
              const value = t.id === 'offline' ? level * t.each : Math.round(level * t.each * 100)
              return (
                <li key={t.id} className="coop-row">
                  <span className="coop-row__icon" aria-hidden="true">{t.icon}</span>
                  <div className="coop-row__body">
                    <b>
                      {t.label} · niv. {level}
                      {t.max !== null ? ` / ${t.max}` : ''}
                    </b>
                    <small>
                      {level > 0 ? `${t.id === 'hatch' ? '−' : '+'}${value} ${t.unit}` : `${t.id === 'hatch' ? '−' : '+'}${t.id === 'offline' ? t.each : Math.round(t.each * 100)} ${t.unit} par niveau`}
                    </small>
                  </div>
                  {t.max === null && !top ? (
                    <span className="talent-buys">
                      <button type="button" className="coop-buy" disabled={free < cost} onClick={() => s.buyTalent(t.id)}>
                        🪶 {eggs(cost)}
                      </button>
                      <button type="button" className="coop-sell" disabled={free < cost} onClick={() => s.buyTalent(t.id, 10)}>
                        ×10
                      </button>
                      <button type="button" className="coop-sell" disabled={free < cost} onClick={() => s.buyTalent(t.id, 100_000)}>
                        Max
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="coop-buy" disabled={top || free < cost} onClick={() => s.buyTalent(t.id)}>
                      {top ? 'Au max' : `🪶 ${eggs(cost)}`}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          {rules.masteryOpen(coop) && (
            <>
              <h3 className="talent-title">🌋 Maîtrises</h3>
              <p className="note">Au-delà des talents : chaque niveau multiplie, mais coûte bien plus cher que le précédent.</p>
              <ul className="coop-list">
                {TALENTS.filter((t) => t.mastery).map((t) => {
                  const level = rules.talent(coop, t.id)
                  const top = level >= t.max
                  const cost = talentPrice(t, level)
                  const now = t.times ? `×${eggs(t.times ** level)} ${t.unit}` : `+${t.id === 'm-time' ? level * t.each : Math.round(level * t.each * 100)} ${t.unit}`
                  const per = t.times ? `×${String(t.times).replace('.', ',')} ${t.unit} par niveau` : `+${t.id === 'm-time' ? t.each : Math.round(t.each * 100)} ${t.unit} par niveau`
                  return (
                    <li key={t.id} className="coop-row">
                      <span className="coop-row__icon" aria-hidden="true">{t.icon}</span>
                      <div className="coop-row__body">
                        <b>
                          {t.label} · niv. {level} / {t.max}
                        </b>
                        <small>{level > 0 ? now : per}</small>
                      </div>
                      <button type="button" className="coop-buy" disabled={top || free < cost} onClick={() => s.buyTalent(t.id)}>
                        {top ? 'Au max' : `🪶 ${eggs(cost)}`}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </>
      )}
      {view === 'looks' && (
        <ul className="coop-list">
          {COOP_SKINS.filter((skin) => skin.feathers).map((skin) => {
            const has = coop.skins.includes(skin.id)
            const worn = coop.skin[skin.kind] === skin.id
            return (
              <li key={skin.id} className="coop-row">
                <span className={`coop-row__icon coop-swatch coop-decor--${skin.id}`} aria-hidden="true">
                  {skin.accessory ?? ''}
                </span>
                <div className="coop-row__body">
                  <b>{skin.label}</b>
                  <small className="muted">{skin.kind === 'hen' ? 'Tenue de la grande poule' : 'Décor de la ferme'} · seulement en plumes</small>
                </div>
                {has ? (
                  <button type="button" className="coop-buy" disabled={worn} onClick={() => s.wear(skin.id)}>
                    {worn ? 'Porté' : 'Porter'}
                  </button>
                ) : (
                  <button type="button" className="coop-buy" disabled={free < skin.feathers} onClick={() => s.buySkin(skin.id)}>
                    🪶 {skin.feathers}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {view === 'swaps' && (
        <>
          <p className="note">Quelques échanges par jour, pour avancer la couveuse et les aventures.</p>
          <ul className="coop-list">
            {Object.entries(SWAPS).filter(([, swap]) => !swap.summit || summitOpen(coop)).map(([kind, swap]) => {
              const left = rules.swapsLeft(coop, kind, Date.now())
              return (
                <li key={kind} className="coop-row">
                  <span className="coop-row__icon" aria-hidden="true">{swap.icon}</span>
                  <div className="coop-row__body">
                    <b>{swap.label}</b>
                    <small>
                      Encore {left} aujourd’hui
                      {kind === 'ticket' ? ` · tu en as ${coop.tickets}` : kind === 'fragment' ? ` · tu en as ${coop.fragments}` : kind === 'shards' ? ` · tu en as ${coop.summit?.shards ?? 0}` : ''}
                    </small>
                  </div>
                  <button type="button" className="coop-buy" disabled={left <= 0 || free < swap.feathers} onClick={() => s.swap(kind)}>
                    🪶 {eggs(swap.feathers)}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {confirm && (
        <Dialog
          title="Déménager ?"
          onClose={() => setConfirm(false)}
          actions={
            <>
              <button type="button" className="link-button" onClick={() => setConfirm(false)}>
                Annuler
              </button>
              <button
                type="button"
                className="big big--buy"
                onClick={() => {
                  setConfirm(false)
                  s.move(challenge)
                  setChallenge(null)
                }}
              >
                Déménager
              </button>
            </>
          }
        >
          <p>
            Tu perds {eggs(coop.eggs)} œufs et tous tes bâtiments, et tu gagnes {gain} plume{gain > 1 ? 's' : ''} d’or.
            Tes poules spéciales devront s’installer : leurs bonus repartent de 0 et reviennent quand le nouveau
            poulailler aura pondu {eggs(coop.total * SETTLE_SHARE)} œufs.
          </p>
          <ChallengePicker coop={coop} value={challenge} onChange={setChallenge} />
        </Dialog>
      )}
    </>
  )
}

/** Daily calendar, the farmer's orders and the family goal. */
function Goals({ coop }) {
  const s = useCoop(useShallow((st) => ({ cal: st.claimCalendar, order: st.claimOrder, family: st.claimFamily })))
  const now = Date.now()
  const today = rules.calendarToday(coop, now)
  const streak = today ? today.streak - 1 : coop.calendar.streak
  const current = today ? today.day : ((coop.calendar.streak - 1) % CALENDAR.length) + 1
  return (
    <>
      <section className="card coop-goal">
        <h2>📅 Calendrier de la ferme</h2>
        <p className="muted">Reviens chaque jour : la récompense grandit jusqu’au 7ᵉ jour. Un jour manqué, et ça repart à 1.</p>
        <ol className="coop-calendar">
          {CALENDAR.map((step) => (
            <li
              key={step.day}
              className={step.day < current || (!today && step.day === current) ? 'is-done' : step.day === current && today ? 'is-today' : ''}
            >
              <b>J{step.day}</b>
              <span>{step.tickets ? `🎟️×${step.tickets}` : '🥚'}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="coop-sell" disabled={!today} onClick={s.cal}>
          {today ? `Récupérer le jour ${today.day}` : `Déjà récupéré · série de ${streak} jour${streak > 1 ? 's' : ''}`}
        </button>
      </section>

      <section className="card coop-goal">
        <h2>📦 Commandes du fermier</h2>
        <p className="muted">
          Trois commandes par jour. Chacune rapporte {eggs(rules.orderReward(coop))} œufs ; les trois ensemble, un ticket de
          couveuse{rules.activeEvent(now) ? ' et une Poule des Neiges' : ''}.
        </p>
        <ul className="coop-list">
          {(coop.orders?.list ?? []).map((order, index) => {
            const p = rules.orderProgress(coop, order)
            const claimed = coop.orders.claimed.includes(index)
            return (
              <li key={index} className="coop-row">
                <div className="coop-row__body">
                  <b>{p.label.replace(String(order.goal), eggs(order.goal))}</b>
                  <i className="coop-progress" style={{ '--ratio': p.done / p.goal }} />
                  <small className="muted">
                    {eggs(p.done)} / {eggs(p.goal)}
                  </small>
                </div>
                <button type="button" className="coop-buy" disabled={claimed || p.done < p.goal} onClick={() => s.order(index)}>
                  {claimed ? 'Livrée' : 'Livrer'}
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <Family coop={coop} claim={s.family} />
    </>
  )
}

function Family({ coop, claim }) {
  const { signedIn, mine, loadTeams, event } = useAccount(
    useShallow((st) => ({
      signedIn: st.status === 'signedIn' && Boolean(st.pseudo),
      mine: st.teams?.mine ?? null,
      loadTeams: st.loadTeams,
      event: st.teams?.event ?? null,
    })),
  )
  const claimEvent = useCoop((st) => st.claimFamilyEvent)
  useEffect(() => {
    if (signedIn) loadTeams()
  }, [signedIn, loadTeams])
  const total = mine?.coopWeek ?? 0
  return (
    <section className="card coop-goal">
      <h2>👨‍👩‍👧 Objectif de famille</h2>
      {!mine ? (
        <p className="muted">
          Rejoins une famille poule (Classement → Familles poule) : chaque semaine, vos œufs s’additionnent et chaque palier
          donne des tickets de couveuse à tous.
        </p>
      ) : (
        <>
          <p className="muted">
            {mine.name} · {eggs(total)} œufs pondus ensemble cette semaine (mis à jour à chaque synchronisation).
          </p>
          {event && <FamilyEvent coop={coop} event={event} claim={claimEvent} />}
          <ul className="coop-list">
            {rules.familySteps(coop, total).map((step) => (
              <li key={step.index} className="coop-row">
                <div className="coop-row__body">
                  <b>
                    {step.label} · {eggs(step.eggs)} œufs
                  </b>
                  <i className="coop-progress" style={{ '--ratio': Math.min(1, total / step.eggs) }} />
                </div>
                <button
                  type="button"
                  className="coop-buy"
                  disabled={!step.reached || step.claimed || rules.weekEggs(coop) <= 0}
                  onClick={() => claim(step.index, total)}
                >
                  {step.claimed ? 'Reçu' : `🎟️×${step.tickets}`}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** The family race: first weekend of the month, families' eggs add up toward a shared gauge. */
function FamilyEvent({ coop, event, claim }) {
  const now = Date.now()
  const fmt = (ms) => new Date(ms).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const claimed = coop.claims.includes(`event:${event.id}`)
  const mine = rules.eventEggs(coop, event.id)
  return (
    <div className="family-event">
      <b>🏁 Course des familles</b>
      {!event.active && !event.over && (
        <small className="muted">
          Le {fmt(event.from)} et le lendemain : les œufs de toutes les familles remplissent une jauge commune, et les 3
          meilleures familles gagnent des tickets.
        </small>
      )}
      {(event.active || event.over) && (
        <>
          <small className="muted">
            {event.active ? `En cours jusqu’à ${fmt(event.to)} minuit (UTC)` : 'Terminée'} · toutes les familles : {eggs(event.total)} /{' '}
            {eggs(FAMILY_EVENT_GOAL)}
          </small>
          <i className="coop-progress" style={{ '--ratio': Math.min(1, event.total / FAMILY_EVENT_GOAL) }} />
          <small>
            {event.rank ? `Ta famille est ${event.rank}ᵉ` : 'Ta famille n’a pas encore pondu'} · toi : {eggs(mine)} œufs
          </small>
          {event.over && (
            <button type="button" className="coop-buy" disabled={claimed || mine <= 0} onClick={claim}>
              {claimed ? 'Récompense reçue' : mine <= 0 ? 'Pas de participation' : 'Récupérer la récompense'}
            </button>
          )}
        </>
      )}
      {now < event.from && null}
    </div>
  )
}

/** What the coop laid while the game was closed. */
function Away() {
  const { away, dismiss } = useCoop(useShallow((s) => ({ away: s.away, dismiss: s.dismissAway })))
  if (!away || away.eggs < 1) return null
  return (
    <Dialog
      title="Pendant ton absence…"
      onClose={dismiss}
      actions={
        <button type="button" className="big big--buy" onClick={dismiss}>
          Super !
        </button>
      }
    >
      <p>
        En {duration(away.seconds)}, tes poules ont pondu <b>{eggs(away.eggs)} œufs</b>.
      </p>
    </Dialog>
  )
}

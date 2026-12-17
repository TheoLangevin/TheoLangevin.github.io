import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ARENA_FIGHTS,
  BREED_LEVEL,
  DECOR_SLOTS,
  DECORS,
  DEX_BONUS,
  DEX_FIGHT,
  DEX_STEPS,
  LEAGUES,
  MUTATIONS,
  PICKS,
  RESEARCH,
  SKILL_LEVELS,
  SPECIES,
  ARENA_REWARD,
  BASE_SPECIES,
  ENCLOSURE_ROOM,
  HATCH_DAILY,
  HYBRID_AMBER,
  HYBRID_DNA,
  HYBRID_LEVEL,
  HYBRIDS,
  INCUBATOR_PRICE,
  INCUBATORS,
  KIOSK_MAX,
  KIOSKS,
  LADDER_REWARD,
  PARK_UNLOCK,
  RARITIES,
  SKILLS,
  speciesById,
  TEAM_SIZE,
  TILL_HOURS,
  TRAINERS,
} from '../../config/park.js'
import { dayOf, weekOf } from '../../domain/coop.js'
import * as B from '../../domain/park/battle.js'
import * as P from '../../domain/park/park.js'
import { useAccount } from '../../state/useAccount.js'
import { TEST_PAGE, useCoop } from '../../state/useCoop.js'
import { eggs as fmt } from '../coop/format.js'
import { drawPark, fitPark, hitAt } from './parkDraw.js'
import './park.css'

const TABS = [
  { id: 'park', label: '🏞️ Parc' },
  { id: 'dig', label: '⛏️ Fouilles' },
  { id: 'nest', label: '🥚 Couveuse' },
  { id: 'zoo', label: '🦖 Poules' },
  { id: 'arena', label: '⚔️ Arène' },
  { id: 'lab', label: '🔬 Labo' },
]
const money = (n) => fmt(Math.floor(n))
const time = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`
  if (s >= 60) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`
  return `${s} s`
}

/** Le Poule Park: the park, digs, incubator, menagerie and arena. */
export default function ParkScreen() {
  const open = useCoop((s) => s.open)
  const coop = useCoop((s) => s.coop)
  const [tab, setTab] = useState('park')
  const [now, setNow] = useState(Date.now())
  const [fight, setFight] = useState(null)
  const [peek, setPeek] = useState(false)
  const tick = useCoop((s) => s.parkTick)

  useEffect(() => {
    let close = null
    let gone = false
    open().then((stop) => (gone ? stop() : (close = stop)))
    return () => {
      gone = true
      close?.()
    }
  }, [open])
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    try {
      localStorage.setItem('poule_park_seen', '1')
    } catch {
      // private mode
    }
    return () => clearInterval(id)
  }, [])
  // Park events come while the park is open.
  useEffect(() => {
    if (!coop || (!P.isUnlocked(coop) && !peek)) return
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [tick, Boolean(coop), peek])

  if (!coop) return <main className="screen" aria-busy="true" />
  if (!P.isUnlocked(coop) && !peek) return <Teaser coop={coop} onPeek={TEST_PAGE ? () => setPeek(true) : null} />
  const park = P.parkOf(coop)
  const ready = park.incubators.some((x) => x && x.until <= now)

  return (
    <main className="screen park">
      <section className="park-hero">
        <h1>🦖 Poule Park</h1>
        <p className="park-hero__chips">
          <span title="Argent du parc">💰 {money(park.money)}</span>
          <span title="Ambre">🟠 {park.amber}</span>
          <span title="Bonus de production de la ferme">🐔 +{Math.round(P.fameBonus(coop) * 100)} %</span>
          <span title="Visiteurs">🧑‍🤝‍🧑 {P.visitorsOf(park)}</span>
        </p>
      </section>

      <div className="segmented park-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === 'dig' && P.freeDigsLeft(coop, now) > 0 && <i className="coop-sections__dot" />}
            {t.id === 'nest' && ready && <i className="coop-sections__dot" />}
            {t.id === 'park' && P.eventOf(coop, now) && <i className="coop-sections__dot" />}
            {t.id === 'zoo' && park.creatures.some((c) => P.pickDue(c) >= 0) && <i className="coop-sections__dot" />}
          </button>
        ))}
      </div>

      {tab === 'park' && <Park coop={coop} now={now} />}
      {tab === 'dig' && <Digs coop={coop} now={now} />}
      {tab === 'nest' && <Nest coop={coop} now={now} />}
      {tab === 'zoo' && <Zoo coop={coop} />}
      {tab === 'arena' && <Arena coop={coop} now={now} onFight={setFight} />}
      {tab === 'lab' && <Lab coop={coop} />}
      {fight && <Fight fight={fight} onClose={() => setFight(null)} />}
    </main>
  )
}

function Teaser({ coop, onPeek }) {
  const progress = P.unlockProgress(coop)
  return (
    <main className="screen park">
      <section className="card park-teaser">
        <p className="park-teaser__art" aria-hidden="true">
          🦖 🦕 🥚 🦴
        </p>
        <h1>Poule Park</h1>
        <p>Des poules d’avant l’histoire dorment sous ta ferme. Pour les réveiller, il faut avoir pondu {fmt(PARK_UNLOCK)} œufs en tout.</p>
        <div className="park-bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <small className="muted">
          {fmt(coop.lifetime)} / {fmt(PARK_UNLOCK)} œufs pondus
        </small>
        {onPeek && (
          <button type="button" className="big" onClick={onPeek}>
            Entrer quand même (page de test)
          </button>
        )}
      </section>
    </main>
  )
}

/* ---------- The park ---------- */

function Park({ coop, now }) {
  const doIt = useCoop((s) => s.parkDo)
  const park = P.parkOf(coop)
  const [sel, setSel] = useState(null)
  const canvas = useRef(null)
  const wrap = useRef(null)
  const view = useRef({ cam: null, park, sel: null, price: null })
  view.current.park = park
  view.current.sel = sel
  view.current.price = P.plotPrice(coop)

  useEffect(() => {
    let raf = 0
    const fit = () => {
      const el = canvas.current
      const box = wrap.current?.getBoundingClientRect()
      if (!el || !box || box.width < 10 || box.height < 10) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      el.width = Math.round(box.width * dpr)
      el.height = Math.round(box.height * dpr)
      el.style.width = `${box.width}px`
      el.style.height = `${box.height}px`
      view.current.cam = fitPark(box.width, box.height)
      view.current.dpr = dpr
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (wrap.current) ro.observe(wrap.current)
    const loop = (ms) => {
      raf = requestAnimationFrame(loop)
      const v = view.current
      const ctx = canvas.current?.getContext('2d')
      if (!ctx || !v.cam) return
      try {
        drawPark(ctx, v.park, { cam: v.cam, dpr: v.dpr, t: ms / 1000, selected: v.sel, price: v.price, visitors: P.visitorsOf(v.park) })
      } catch (error) {
        console.error(error)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  const tap = (event) => {
    const box = canvas.current.getBoundingClientRect()
    const hit = view.current.cam && hitAt(view.current.cam, event.clientX - box.left, event.clientY - box.top)
    setSel(hit && !(sel && hit.kind === sel.kind && hit.index === sel.index) ? hit : null)
  }

  const till = P.tillOf(coop, now)
  const income = P.incomeOf(park, now)
  const shown = park.plots.some((p) => p?.ids.length)
  const boost = park.boost && park.boost.until > now ? park.boost : null
  return (
    <>
      <EventCard coop={coop} now={now} />
      <section className="card park-till">
        <div>
          <b>💰 Caisse : {money(till)}</b>
          <small className="muted">
            {income > 0 ? `${money(income * 3600)} / h · se remplit jusqu’à ${TILL_HOURS} h` : shown ? '' : 'Mets des poules dans un enclos pour attirer des visiteurs'}
          </small>
          {boost && (
            <small className={`park-boost${boost.mult < 1 ? ' is-down' : ''}`}>
              {boost.mult < 1 ? '⛈️' : '📣'} Recettes ×{String(boost.mult).replace('.', ',')} encore {time(boost.until - now)}
            </small>
          )}
        </div>
        <button type="button" className="big big--cash" disabled={till < 1} onClick={() => doIt('collect')}>
          Récolter
        </button>
      </section>
      <div className="park-board" ref={wrap}>
        <canvas ref={canvas} onClick={tap} aria-label="Le parc : touche un enclos ou un kiosque" />
      </div>
      {sel?.kind === 'plot' && <PlotSheet coop={coop} index={sel.index} onClose={() => setSel(null)} />}
      {sel?.kind === 'kiosk' && <KioskSheet coop={coop} index={sel.index} onClose={() => setSel(null)} />}
      {!sel && <p className="muted park-hint">Touche un enclos pour y mettre tes poules, ou un ＋ rond pour un kiosque.</p>}
    </>
  )
}

/** A panel over the bottom of the screen (above the tab bar), closed by its ✕ or a tap outside. */
function EventCard({ coop, now }) {
  const answer = useCoop((s) => s.parkAnswer)
  const [result, setResult] = useState(null)
  const event = P.eventOf(coop, now)
  const park = P.parkOf(coop)
  if (!event && !result) return null
  if (!event)
    return (
      <section className="card park-event park-event--done">
        <p>
          {result.ok ? '✅ ' : '❌ '}
          {[
            result.money && `💰 +${money(result.money)}`,
            result.amber && `🟠 +${result.amber}`,
            result.dna && `🧬 +${result.dna.n} ${speciesById(result.dna.species).label}`,
            result.creature && `🐣 ${speciesById(result.creature.s).label} rejoint le parc`,
            result.boost && `Recettes ×${String(result.boost.mult).replace('.', ',')} pendant ${result.boost.hours} h`,
          ]
            .filter(Boolean)
            .join(' · ') || 'C’est fait.'}
        </p>
        <button type="button" className="park-x" onClick={() => setResult(null)} aria-label="Fermer">
          ✕
        </button>
      </section>
    )
  return (
    <section className="card park-event">
      <h2>
        {event.icon} {event.title}
      </h2>
      <p>{event.text}</p>
      <div className="park-event__choices">
        {event.choices.map((choice, i) => {
          const cost = P.choiceCost(park, choice)
          return (
            <button key={choice.label} type="button" className="park-btn park-btn--soft" disabled={park.money < cost} onClick={() => setResult(answer(i))}>
              <b>{choice.label}</b>
              <small>
                {choice.detail}
                {cost > 0 && ` · 💰 ${money(cost)}`}
              </small>
            </button>
          )
        })}
      </div>
      <small className="muted">Reste {time(P.parkOf(coop).event.until - now)} pour répondre.</small>
    </section>
  )
}

/**
 * A panel over the bottom of the screen, closed by its ✕ or a tap outside.
 * Drawn in <body>: inside the scrolling screen, iPhones kept it under the tab bar.
 */
function Sheet({ title, onClose, children }) {
  return createPortal(
    <div className="park-layer">
      <button type="button" className="park-sheet__back" aria-label="Fermer" onClick={onClose} />
      <section className="card park-sheet" role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="park-x" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  )
}

function PlotSheet({ coop, index, onClose }) {
  const doIt = useCoop((s) => s.parkDo)
  const park = P.parkOf(coop)
  const plot = park.plots[index]
  if (!plot) {
    const price = P.plotPrice(coop)
    return (
      <Sheet title="Terrain libre" onClose={onClose}>
        <p className="muted">Un enclos accueille une seule espèce : {ENCLOSURE_ROOM[0]} poules au début, jusqu’à {ENCLOSURE_ROOM.at(-1)}.</p>
        <button type="button" className="big big--cash" disabled={price == null || park.money < price} onClick={() => doIt('buildPlot', index)}>
          Construire l’enclos
          <small>{price === 0 ? 'Gratuit' : `💰 ${money(price)}`}</small>
        </button>
      </Sheet>
    )
  }
  const species = plot.s ? speciesById(plot.s) : null
  const inside = plot.ids.map((id) => park.creatures.find((c) => c.id === id)).filter(Boolean)
  const room = P.roomOf(plot)
  // Free ones first; those already shown elsewhere say where (they move here).
  const candidates = park.creatures
    .filter((c) => !plot.ids.includes(c.id) && (!species || !plot.ids.length || c.s === plot.s))
    .map((c) => ({ c, where: P.plotOfCreature(park, c.id) }))
    .sort((a, b) => (a.where >= 0) - (b.where >= 0) || P.appealOf(b.c) - P.appealOf(a.c))
  const placeName = (i) => {
    const p = park.plots[i]
    return p?.s ? `l’enclos ${speciesById(p.s).icon} ${speciesById(p.s).label}` : 'un autre enclos'
  }
  const up = P.plotUpgradeCost(plot)
  return (
    <Sheet title={species ? `Enclos : ${species.icon} ${species.label}` : 'Enclos vide'} onClose={onClose}>
      <p className="muted">
        {inside.length}/{room} poules · niveau {plot.lv}
      </p>
      {species && inside.length > 0 && <Mood park={park} index={index} species={species} />}
      <Decors coop={coop} index={index} species={species} />
      <ul className="park-list">
        {inside.map((c) => (
          <li key={c.id}>
            <CreatureTag c={c} />
            <button type="button" className="park-btn park-btn--soft" onClick={() => doIt('removeCreature', c.id)}>
              Sortir
            </button>
          </li>
        ))}
      </ul>
      {inside.length < room && candidates.length > 0 && (
        <>
          <h3>Ajouter</h3>
          <ul className="park-list">
            {candidates.slice(0, 12).map(({ c, where }) => (
              <li key={c.id} className={where >= 0 ? 'is-elsewhere' : ''}>
                <span className="park-pick">
                  <CreatureTag c={c} />
                  {where >= 0 && <small className="park-where">🏞️ Déjà dans {placeName(where)}</small>}
                </span>
                <button type="button" className={`park-btn${where >= 0 ? ' park-btn--soft' : ''}`} onClick={() => doIt('placeCreature', index, c.id)}>
                  {where >= 0 ? 'La déplacer ici' : 'Mettre ici'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {candidates.length === 0 && inside.length < room && <p className="muted">Fais éclore des poules dans la couveuse pour remplir l’enclos.</p>}
      {up != null && (
        <button type="button" className="big" disabled={park.money < up} onClick={() => doIt('upgradePlot', index)}>
          Agrandir ({ENCLOSURE_ROOM[plot.lv]} places)
          <small>💰 {money(up)}</small>
        </button>
      )}
    </Sheet>
  )
}

function Mood({ park, index, species }) {
  const mood = P.happinessOf(park, index)
  return (
    <div className="park-mood">
      <p>
        <b>
          {P.moodIcon(mood.value)} Bonheur {mood.value} %
        </b>
        <small className="muted"> · visiteurs ×{String(Math.round((0.5 + mood.value / 100) * 100) / 100).replace('.', ',')}</small>
      </p>
      <span className="park-bar park-bar--mood">
        <span style={{ width: `${mood.value}%` }} />
      </span>
      <ul>
        {mood.reasons.map((r) => (
          <li key={r.text} className={r.good ? 'is-good' : 'is-bad'}>
            {r.good ? '＋' : '－'} {r.text}
          </li>
        ))}
      </ul>
      <small className="muted">
        {species.label} aime : {species.likes.map((id) => DECORS.find((d) => d.id === id)).map((d) => `${d.icon} ${d.label}`).join(', ')} · groupe de {species.group[0]} à {species.group[1]}
        {species.diet === 'herb' ? ' · a peur des carnivores à côté' : ' · carnivore'}
      </small>
    </div>
  )
}

function Decors({ coop, index, species }) {
  const doIt = useCoop((s) => s.parkDo)
  const park = P.parkOf(coop)
  const plot = park.plots[index]
  const [bye, setBye] = useState(null)
  const decors = plot.d ?? []
  return (
    <div className="park-decors">
      <h3>
        Décors ({decors.length}/{DECOR_SLOTS})
      </h3>
      {decors.length > 0 && (
        <p className="park-decors__mine">
          {decors.map((id, k) => {
            const d = DECORS.find((x) => x.id === id)
            return (
              <button
                key={k}
                type="button"
                className={`park-chip${bye === k ? ' is-bye' : ''}`}
                onClick={() => {
                  if (bye === k) {
                    doIt('removeDecor', index, k)
                    setBye(null)
                  } else setBye(k)
                }}
              >
                {d.icon} {bye === k ? 'Enlever ?' : d.label}
              </button>
            )
          })}
        </p>
      )}
      {decors.length < DECOR_SLOTS && (
        <div className="park-decors__shop">
          {DECORS.map((d) => {
            const liked = species?.likes.includes(d.id)
            return (
              <button key={d.id} type="button" className={`park-chip${liked ? ' is-liked' : ''}`} disabled={park.money < d.price} onClick={() => doIt('buyDecor', index, d.id)}>
                {d.icon} {d.label} {liked && '❤️'}
                <small>💰 {money(d.price)}</small>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function KioskSheet({ coop, index, onClose }) {
  const doIt = useCoop((s) => s.parkDo)
  const park = P.parkOf(coop)
  const here = park.kiosks[index]
  if (here) {
    const spec = KIOSKS.find((k) => k.id === here.id)
    const cost = P.kioskCost(here.id, here.lv)
    return (
      <Sheet title={`${spec.icon} ${spec.label} · niv. ${here.lv}`} onClose={onClose}>
        <p className="muted">
          +{Math.round(spec.per * here.lv * 100)} % de recettes pour tout le parc.
        </p>
        <button type="button" className="big big--cash" disabled={cost == null || park.money < cost} onClick={() => doIt('buildKiosk', index, here.id)}>
          {cost == null ? `Niveau max (${KIOSK_MAX})` : `Améliorer : +${Math.round(spec.per * 100)} %`}
          {cost != null && <small>💰 {money(cost)}</small>}
        </button>
      </Sheet>
    )
  }
  const built = new Set(park.kiosks.filter(Boolean).map((k) => k.id))
  return (
    <Sheet title="Emplacement de kiosque" onClose={onClose}>
      <ul className="park-list">
        {KIOSKS.filter((k) => !built.has(k.id)).map((k) => (
          <li key={k.id}>
            <span className="park-tag">
              <span className="park-tag__icon">{k.icon}</span>
              <span>
                <b>{k.label}</b>
                <small>+{Math.round(k.per * 100)} % de recettes par niveau</small>
              </span>
            </span>
            <button type="button" className="park-btn" disabled={park.money < k.price} onClick={() => doIt('buildKiosk', index, k.id)}>
              💰 {money(k.price)}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

function CreatureTag({ c, extra = null }) {
  const s = speciesById(c.s)
  return (
    <span className="park-tag">
      <span className="park-tag__icon" style={{ '--rar': RARITIES[s.rarity].color }}>
        {s.icon}
        {c.sh && <i className="park-shiny">✨</i>}
        {c.m && <i className="park-mutation">{MUTATIONS.find((m) => m.id === c.m)?.icon}</i>}
      </span>
      <span>
        <b>
          {s.label} · niv. {c.lv}
        </b>
        <small>
          <span style={{ color: RARITIES[s.rarity].color }}>{RARITIES[s.rarity].label}</span>
          {c.m && ` · ${MUTATIONS.find((m) => m.id === c.m)?.label}`} · gènes {P.geneScore(c)} %{extra && ` · ${extra}`}
        </small>
      </span>
    </span>
  )
}

/* ---------- Digs ---------- */

function Digs({ coop, now }) {
  const dig = useCoop((s) => s.parkDig)
  const park = P.parkOf(coop)
  const [found, setFound] = useState(null)
  const cost = P.digCost(coop, now)
  const free = P.freeDigsLeft(coop, now)
  const run = () => {
    const out = dig()
    if (out) setFound({ ...out, at: Date.now() })
  }
  const dnaRows = BASE_SPECIES.filter((s) => (park.dna[s.id] ?? 0) > 0)
  return (
    <>
      <section className="card park-dig">
        <p className="park-dig__art" aria-hidden="true">
          ⛏️🦴
        </p>
        <h2>Fouilles sous la ferme</h2>
        <p className="muted">Chaque fouille déterre l’ADN d’une poule disparue, et parfois de l’ambre.</p>
        <button type="button" className="big big--cash" disabled={cost == null || coop.eggs < (cost ?? 0)} onClick={run}>
          {cost == null ? 'Plus de fouilles aujourd’hui' : 'Creuser'}
          {cost != null && <small>{cost === 0 ? `Gratuit (encore ${free})` : `🥚 ${fmt(cost)}`}</small>}
        </button>
        {found && (
          <div key={found.at} className="park-found">
            <span className="park-found__icon">{speciesById(found.species).icon}</span>
            <b>
              +{found.dna} ADN de {speciesById(found.species).label}
            </b>
            <small style={{ color: RARITIES[speciesById(found.species).rarity].color }}>{RARITIES[speciesById(found.species).rarity].label}</small>
            {found.amber > 0 && <small>🟠 +{found.amber} ambre</small>}
          </div>
        )}
      </section>
      <section className="card">
        <h2>🧬 Ton ADN</h2>
        {dnaRows.length === 0 && <p className="muted">Rien encore : creuse !</p>}
        <ul className="park-list">
          {dnaRows.map((s) => {
            const need = RARITIES[s.rarity].dna
            const have = park.dna[s.id] ?? 0
            return (
              <li key={s.id}>
                <span className="park-tag">
                  <span className="park-tag__icon" style={{ '--rar': RARITIES[s.rarity].color }}>
                    {s.icon}
                  </span>
                  <span>
                    <b>{s.label}</b>
                    <span className="park-bar park-bar--small">
                      <span style={{ width: `${Math.min(100, (have / need) * 100)}%` }} />
                    </span>
                  </span>
                </span>
                <small>
                  {have}/{need}
                </small>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

/* ---------- Incubator ---------- */

function Nest({ coop, now }) {
  const doIt = useCoop((s) => s.parkDo)
  const hatch = useCoop((s) => s.parkHatch)
  const park = P.parkOf(coop)
  const [born, setBorn] = useState(null)
  const free = park.incubators.some((x) => !x)
  const today = P.hatchesToday(coop, now)
  const factor = P.hatchFactor(coop, now)
  return (
    <>
      <section className="card park-nest">
        <h2>🥚 Couveuse</h2>
        <p className={`park-hatches${factor > 1 ? ' is-dear' : ''}`}>
          {factor === 1
            ? `Éclosions du jour : ${today}/${HATCH_DAILY} au prix normal`
            : `Plus de ${HATCH_DAILY} éclosions aujourd’hui : la prochaine coûte ×${factor} (prix normal demain)`}
        </p>
        <div className="park-incubators">
          {park.incubators.map((slot, i) => {
            if (!slot) return <div key={i} className="park-incubator is-empty">Libre</div>
            const s = speciesById(slot.s)
            const left = slot.until - now
            return (
              <div key={i} className={`park-incubator${left <= 0 ? ' is-ready' : ''}`}>
                <span className="park-incubator__egg">{left <= 0 ? '🐣' : '🥚'}</span>
                <b>{s.label}</b>
                {left > 0 ? (
                  <>
                    <small>{time(left)}</small>
                    <button type="button" className="park-btn park-btn--soft" disabled={park.amber < P.skipCost(slot, now)} onClick={() => doIt('skipHatch', i)}>
                      🟠 {P.skipCost(slot, now)} : finir
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="park-btn"
                    onClick={() => {
                      const c = hatch(i)
                      if (c) setBorn({ ...c, at: Date.now() })
                    }}
                  >
                    Faire éclore !
                  </button>
                )}
              </div>
            )
          })}
        </div>
        {park.incubators.length <= INCUBATORS && (
          <button type="button" className="park-btn park-btn--soft" disabled={park.money < INCUBATOR_PRICE} onClick={() => doIt('buyIncubator')}>
            Une 3ᵉ couveuse · 💰 {money(INCUBATOR_PRICE)}
          </button>
        )}
        {born && (
          <div key={born.at} className="park-found park-found--born">
            <span className="park-found__icon">{speciesById(born.s).icon}</span>
            <b>
              {born.sh && '✨ '}
              {speciesById(born.s).label} est née !
            </b>
            <small>
              Gènes {P.geneScore(born)} % · PV {P.statsOf(born).hp} · Attaque {P.statsOf(born).atk} · Vitesse {P.statsOf(born).spd}
            </small>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Espèces</h2>
        <ul className="park-list">
          {BASE_SPECIES.map((s) => {
            const need = RARITIES[s.rarity].dna * factor
            const have = park.dna[s.id] ?? 0
            return (
              <li key={s.id}>
                <span className="park-tag">
                  <span className="park-tag__icon" style={{ '--rar': RARITIES[s.rarity].color }}>
                    {have > 0 || P.owns(coop, s.id) ? s.icon : '❔'}
                  </span>
                  <span>
                    <b>{have > 0 || P.owns(coop, s.id) ? s.label : '???'}</b>
                    <small>
                      <span style={{ color: RARITIES[s.rarity].color }}>{RARITIES[s.rarity].label}</span> · 🧬 {have}/{need} · {RARITIES[s.rarity].minutes >= 60 ? `${RARITIES[s.rarity].minutes / 60} h` : `${RARITIES[s.rarity].minutes} min`}
                    </small>
                  </span>
                </span>
                <button type="button" className="park-btn" disabled={!free || !P.canHatch(coop, s.id, now)} onClick={() => doIt('startHatch', s.id)}>
                  Couver
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <Breeding coop={coop} now={now} free={free} />

      <section className="card">
        <h2>🧪 Hybrides</h2>
        <p className="muted">
          Croise deux espèces : les deux parents au niveau {HYBRID_LEVEL}, {HYBRID_DNA * factor} ADN de chacun et {HYBRID_AMBER * factor} 🟠.
        </p>
        <ul className="park-list">
          {HYBRIDS.map((h) => {
            const [a, b] = h.parents.map(speciesById)
            const known = P.owns(coop, h.id)
            return (
              <li key={h.id}>
                <span className="park-tag">
                  <span className="park-tag__icon" style={{ '--rar': RARITIES.hybrid.color }}>
                    {known ? h.icon : '❔'}
                  </span>
                  <span>
                    <b>{known ? h.label : 'Hybride inconnu'}</b>
                    <small>
                      {a.icon} {a.label} {P.owns(coop, a.id, HYBRID_LEVEL) ? '✅' : `(niv. ${HYBRID_LEVEL})`} + {b.icon} {b.label} {P.owns(coop, b.id, HYBRID_LEVEL) ? '✅' : `(niv. ${HYBRID_LEVEL})`}
                    </small>
                  </span>
                </span>
                <button type="button" className="park-btn" disabled={!free || !P.canHatch(coop, h.id, now)} onClick={() => doIt('startHatch', h.id)}>
                  Croiser
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

function Breeding({ coop, now, free }) {
  const doIt = useCoop((s) => s.parkDo)
  const park = P.parkOf(coop)
  const ready = park.creatures.filter((c) => c.lv >= BREED_LEVEL)
  const species = [...new Set(ready.map((c) => c.s))].filter((id) => ready.filter((c) => c.s === id).length >= 2)
  const [pick, setPick] = useState({})
  return (
    <section className="card">
      <h2>💞 Élevage</h2>
      <p className="muted">
        Deux poules de la même espèce, niveau {BREED_LEVEL} ou plus : le petit prend les meilleurs gènes de ses parents (à ±4 %), et parfois une couleur rare. Ça compte comme une éclosion du jour.
      </p>
      {species.length === 0 && <p className="muted">Il te faut deux poules de la même espèce au niveau {BREED_LEVEL}.</p>}
      {species.map((id) => {
        const s = speciesById(id)
        const pool = ready.filter((c) => c.s === id).sort((a, b) => P.geneScore(b) - P.geneScore(a))
        const a = pool.find((c) => c.id === pick[id]?.[0]) ?? pool[0]
        const b = pool.find((c) => c.id === pick[id]?.[1] && c.id !== a.id) ?? pool.find((c) => c.id !== a.id)
        const need = P.breedNeeds(coop, id, now)
        const ok = free && park.money >= need.money && (park.dna[id] ?? 0) >= need.dna && park.amber >= need.amber
        const best = a.g.map((x, i) => Math.max(x, b.g[i]))
        const label = (c) => `${c.sh ? '✨ ' : ''}niv. ${c.lv} · gènes ${P.geneScore(c)} %${c.m ? ` · ${MUTATIONS.find((m) => m.id === c.m)?.label}` : ''}`
        return (
          <div key={id} className="park-breed">
            <b>
              {s.icon} {s.label}
            </b>
            <div className="park-breed__pair">
              {[a, b].map((c, k) => (
                <select
                  key={k}
                  value={c.id}
                  onChange={(e) => setPick({ ...pick, [id]: k === 0 ? [Number(e.target.value), b.id] : [a.id, Number(e.target.value)] })}
                  aria-label={k === 0 ? 'Premier parent' : 'Second parent'}
                >
                  {pool.map((x) => (
                    <option key={x.id} value={x.id}>
                      {label(x)}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            <small className="muted">
              Gènes attendus ≈ {Math.round(((best.reduce((x, y) => x + y, 0) / 3 - 0.85) / 0.35) * 100)} % · 💰 {money(need.money)}
              {need.dna > 0 && ` · 🧬 ${need.dna}`}
              {need.amber > 0 && ` · 🟠 ${need.amber}`}
            </small>
            <button type="button" className="park-btn" disabled={!ok || a.id === b.id} onClick={() => doIt('breed', a.id, b.id)}>
              Croiser
            </button>
          </div>
        )
      })}
    </section>
  )
}

/* ---------- Menagerie ---------- */

function Zoo({ coop }) {
  const [view, setView] = useState('mine')
  return (
    <>
      <div className="segmented park-sub" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'mine'} onClick={() => setView('mine')}>
          🦖 Mes poules
        </button>
        <button type="button" role="tab" aria-selected={view === 'dex'} onClick={() => setView('dex')}>
          📖 Encyclopédie
        </button>
      </div>
      {view === 'mine' ? <Mine coop={coop} /> : <Dex coop={coop} />}
    </>
  )
}

function Mine({ coop }) {
  const doIt = useCoop((s) => s.parkDo)
  const setTeam = useCoop((s) => s.parkTeam)
  const park = P.parkOf(coop)
  const [open, setOpen] = useState(null)
  const [bye, setBye] = useState(null)
  const list = [...park.creatures].sort((a, b) => (P.pickDue(b) >= 0) - (P.pickDue(a) >= 0) || P.powerOf(b, coop) - P.powerOf(a, coop))
  if (!list.length) {
    return (
      <section className="card">
        <h2>🦖 Ménagerie</h2>
        <p className="muted">Pas encore de poules préhistoriques : creuse, puis fais-les éclore dans la couveuse.</p>
      </section>
    )
  }
  return (
    <section className="card">
      <h2>
        🦖 Ménagerie <small className="muted">({list.length})</small>
      </h2>
      <ul className="park-list park-zoo">
        {list.map((c) => {
          const s = speciesById(c.s)
          const st = P.statsIn(coop, c)
          const cost = P.levelCost(c)
          const due = P.pickDue(c)
          const inTeam = park.team.includes(c.id)
          const where = P.plotOfCreature(park, c.id)
          const isOpen = open === c.id
          return (
            <li key={c.id} className={isOpen ? 'is-open' : ''}>
              <button type="button" className="park-zoo__head" onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen}>
                <CreatureTag c={c} extra={`⚡ ${P.powerOf(c, coop)}`} />
                <span className="park-zoo__marks">
                  {due >= 0 && <i className="park-new">Compétence !</i>}
                  {inTeam && '⚔️'}
                  {where >= 0 && '🏞️'}
                </span>
              </button>
              {isOpen && (
                <div className="park-zoo__body">
                  <p className="park-stats">
                    <span>❤️ {st.hp}</span>
                    <span>⚔️ {st.atk}</span>
                    <span>💨 {st.spd}</span>
                    <span>👀 {Math.round(P.appealOf(c) * 10) / 10}</span>
                  </p>
                  <p className="muted">
                    <b>{SKILLS[s.skill].label}</b> : {SKILLS[s.skill].detail}
                  </p>
                  {(c.k ?? []).length > 0 && (
                    <p className="park-picks">
                      {c.k.map((id, t) => {
                        const pick = PICKS[t].find((x) => x.id === id)
                        return (
                          <span key={id} className="park-chip is-on">
                            {pick.icon} {pick.label}
                          </span>
                        )
                      })}
                    </p>
                  )}
                  {due >= 0 && (
                    <div className="park-pickchoice">
                      <b>Niveau {SKILL_LEVELS[due]} : choisis une compétence (pour toujours)</b>
                      <div>
                        {PICKS[due].map((pick) => (
                          <button key={pick.id} type="button" className="park-btn park-btn--soft" onClick={() => doIt('choosePick', c.id, pick.id)}>
                            {pick.icon} {pick.label}
                            <small>{pick.detail}</small>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {due < 0 && (c.k ?? []).length < SKILL_LEVELS.length && <p className="muted">Prochaine compétence au niveau {SKILL_LEVELS[(c.k ?? []).length]}.</p>}
                  <p className="muted">{s.blurb}</p>
                  <div className="park-zoo__actions">
                    <button type="button" className="park-btn" disabled={!cost || park.money < cost} onClick={() => doIt('feed', c.id)}>
                      {cost ? `Nourrir → niv. ${c.lv + 1} · 💰 ${money(cost)}` : 'Niveau max'}
                    </button>
                    <button
                      type="button"
                      className="park-btn park-btn--soft"
                      disabled={!inTeam && park.team.length >= TEAM_SIZE}
                      onClick={() => setTeam(inTeam ? park.team.filter((x) => x !== c.id) : [...park.team, c.id])}
                    >
                      {inTeam ? 'Retirer de l’équipe' : park.team.length >= TEAM_SIZE ? 'Équipe complète' : 'Dans l’équipe'}
                    </button>
                    <button
                      type="button"
                      className="park-btn park-btn--danger"
                      onClick={() => {
                        if (bye === c.id) {
                          doIt('release', c.id)
                          setBye(null)
                          setOpen(null)
                        } else setBye(c.id)
                      }}
                    >
                      {bye === c.id ? 'Sûr ? Elle part pour toujours' : 'Relâcher'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="muted">Chaque niveau : +12 % de PV et d’attaque, et plus de visiteurs. Tes poules restent quand tu déménages.</p>
    </section>
  )
}

function Dex({ coop }) {
  const park = P.parkOf(coop)
  const done = P.dexDone(park)
  return (
    <section className="card">
      <h2>📖 Encyclopédie</h2>
      <p className="muted">
        {done}/{SPECIES.length * DEX_STEPS.length} étapes · chaque étape : +{Math.round(DEX_BONUS * 100)} % de recettes et +{DEX_FIGHT * 100} % de force en combat. En tout : +{Math.round(done * DEX_BONUS * 100)} % et +
        {Math.round(done * DEX_FIGHT * 1000) / 10} %.
      </p>
      <ul className="park-dex">
        {SPECIES.map((s) => {
          const e = P.dexEntry(park, s.id)
          const known = e.hatched > 0
          return (
            <li key={s.id} className={known ? '' : 'is-unknown'} style={{ '--rar': RARITIES[s.rarity].color }}>
              <span className="park-dex__icon">{known ? s.icon : '❔'}</span>
              <b>{known ? s.label : '???'}</b>
              <small>{known ? `${e.owned} au parc · niv. max ${e.best}` : RARITIES[s.rarity].label}</small>
              <span className="park-dex__steps">
                {DEX_STEPS.map((step) => (
                  <span key={step.id} title={step.label} className={step.test(e) ? 'is-done' : ''}>
                    {step.test(e) ? '★' : '☆'}
                  </span>
                ))}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="muted">★ : {DEX_STEPS.map((s) => s.label.toLowerCase()).join(' · ')}</p>
    </section>
  )
}

function Lab({ coop }) {
  const doIt = useCoop((s) => s.parkDo)
  const park = P.parkOf(coop)
  return (
    <section className="card">
      <h2>🔬 Labo du parc</h2>
      <p className="muted">Des recherches pour toujours, payées avec l’argent du parc.</p>
      <ul className="park-list">
        {RESEARCH.map((r) => {
          const level = P.labLevel(park, r.id)
          const cost = P.researchCost(park, r.id)
          return (
            <li key={r.id}>
              <span className="park-tag">
                <span className="park-tag__icon">{r.icon}</span>
                <span>
                  <b>
                    {r.label} · {level}/{r.max}
                  </b>
                  <small>{r.detail}</small>
                </span>
              </span>
              <button type="button" className="park-btn" disabled={cost == null || park.money < cost} onClick={() => doIt('buyResearch', r.id)}>
                {cost == null ? 'Max' : `💰 ${money(cost)}`}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------- Arena ---------- */

function Arena({ coop, now, onFight }) {
  const board = useAccount((s) => s.parkBoard)
  const me = useAccount((s) => s.pseudo)
  const park = P.parkOf(coop)
  const team = P.teamOf(coop)
  const [rows, setRows] = useState(null)
  const week = weekOf(now)
  const day = dayOf(now)
  const a = park.arena
  const rating = a.week === week ? a.rating : 1000
  const league = P.leagueOf(rating)
  const claimed = a.week === week ? (a.leagues ?? []) : []
  const fightsLeft = ARENA_FIGHTS - (a.week === week && a.day === day ? a.fights : 0)

  const load = useCallback(() => {
    board?.()
      .then((r) => setRows(r))
      .catch(() => setRows([]))
  }, [board])
  useEffect(() => load(), [load])

  const next = Math.min(TRAINERS, park.ladder + 1)
  const trainer = B.trainerOf(next)
  const rivals = (rows ?? [])
    .filter((r) => r.pseudo !== me && P.rivalTeam(r).length)
    .sort((x, y) => Math.abs(x.rating - rating) - Math.abs(y.rating - rating))
    .slice(0, 3)

  return (
    <>
      <section className="card">
        <h2>⚔️ Ton équipe</h2>
        {team.length === 0 ? (
          <p className="muted">Choisis jusqu’à {TEAM_SIZE} poules dans la Ménagerie (« Dans l’équipe »).</p>
        ) : (
          <ul className="park-team">
            {team.map((c) => (
              <li key={c.id}>
                <span className="park-team__icon">{speciesById(c.s).icon}</span>
                <small>niv. {c.lv}</small>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card park-ladder">
        <h2>🏆 Les dresseurs ({park.ladder}/{TRAINERS})</h2>
        {park.ladder >= TRAINERS ? (
          <p>Tu as battu la Championne du Parc ! Tu peux la défier encore pour le plaisir.</p>
        ) : (
          <p className="muted">
            Bats-les dans l’ordre. Première victoire contre chacun : 💰 {LADDER_REWARD.money}, 🟠 {LADDER_REWARD.amber}, 🧬 {LADDER_REWARD.dna}.
          </p>
        )}
        <div className="park-rival">
          <span>
            <b>{trainer.name}</b>
            <small className="muted">{trainer.title}</small>
          </span>
          <span className="park-rival__team">
            {trainer.team.map((c, i) => (
              <span key={i}>
                {speciesById(c.s).icon}
                <small>{c.lv}</small>
              </span>
            ))}
          </span>
          <button type="button" className="park-btn" disabled={!team.length} onClick={() => onFight({ kind: 'ladder', trainer: next, name: trainer.name, foe: trainer.team, mine: team.map((c) => ({ ...c, ...P.statsIn(coop, c) })), seed: Date.now() % 1e9 })}>
            Défier
          </button>
        </div>
      </section>

      <section className="card">
        <h2>🌍 L’arène de la semaine</h2>
        <p className="park-hero__chips park-hero__chips--dark">
          <span>
            {league.icon} {league.label}
          </span>
          <span>🏅 {rating} points</span>
          <span>
            🎯 {Math.max(0, fightsLeft)}/{ARENA_FIGHTS} combats aujourd’hui
          </span>
        </p>
        <p className="muted">
          Contre les équipes des autres joueurs. Victoire : 💰 {ARENA_REWARD.money}, 🟠 {ARENA_REWARD.amber}, 🧬 {ARENA_REWARD.dna} et des points.
        </p>
        <ol className="park-leagues">
          {LEAGUES.map((l) => (
            <li key={l.id} className={`${l.id === league.id ? 'is-here' : ''}${claimed.includes(l.id) ? ' is-claimed' : ''}`}>
              <span>{l.icon}</span>
              <small>{l.from}</small>
              {l.from > 0 && <small>{claimed.includes(l.id) ? '✅' : `🟠${l.reward.amber}`}</small>}
            </li>
          ))}
        </ol>
        <p className="muted">Chaque semaine, atteindre une ligue rapporte sa récompense (ambre et argent). Les points repartent de 1000 le lundi.</p>
        {rows == null && <p className="muted">Chargement…</p>}
        {rows != null && rivals.length === 0 && <p className="muted">Personne d’autre dans l’arène cette semaine pour l’instant. Ton équipe y apparaît dès ta prochaine synchro.</p>}
        {rivals.map((r) => (
          <div key={r.uid ?? r.pseudo} className="park-rival">
            <span>
              <b>{r.pseudo}</b>
              <small className="muted">{r.rating} points</small>
            </span>
            <span className="park-rival__team">
              {P.rivalTeam(r).map((c, i) => (
                <span key={i}>
                  {speciesById(c.s).icon}
                  <small>{c.lv}</small>
                </span>
              ))}
            </span>
            <button
              type="button"
              className="park-btn"
              disabled={!team.length || fightsLeft <= 0}
              onClick={() => onFight({ kind: 'arena', name: r.pseudo, rating: r.rating, myRating: rating, foe: P.rivalTeam(r), mine: team.map((c) => ({ ...c, ...P.statsIn(coop, c) })), seed: Date.now() % 1e9, week, day })}
            >
              Combattre
            </button>
          </div>
        ))}
        {rows?.length > 0 && (
          <ol className="park-board-list">
            {rows.slice(0, 10).map((r) => (
              <li key={r.uid ?? r.pseudo} className={r.pseudo === me ? 'is-me' : ''}>
                <span>{r.pseudo}</span>
                <b>{r.rating}</b>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  )
}

/* ---------- A fight, played step by step ---------- */

function Fight({ fight, onClose }) {
  const fought = useCoop((s) => s.parkFought)
  const [result] = useState(() => B.simulate(fight.mine, fight.foe, fight.seed))
  const [step, setStep] = useState(0)
  const [fast, setFast] = useState(false)
  const [gain, setGain] = useState(null)
  const done = useRef(false)
  const total = result.log.length
  const over = step >= total

  useEffect(() => {
    if (over) return
    const id = setTimeout(() => setStep((n) => n + 1), fast ? 120 : 520)
    return () => clearTimeout(id)
  }, [step, fast, over])

  useEffect(() => {
    if (!over || done.current) return
    done.current = true
    const won = result.winner === 'a'
    const delta = fight.kind === 'arena' ? B.ratingChange(fight.myRating, fight.rating, won) : 0
    setGain({ won, delta, reward: fought({ kind: fight.kind, won, trainer: fight.trainer ?? null, delta, week: fight.week, day: fight.day }) })
  }, [over, result, fight, fought])

  // Health of each fighter after `step` events.
  const hp = {}
  for (const f of [...result.a, ...result.b]) hp[`${f.side}${f.slot}`] = f.max
  for (const e of result.log.slice(0, step)) if (e.left != null) hp[e.to] = e.left
  const last = step > 0 ? result.log[step - 1] : null
  const row = (side, list) => (
    <div className={`park-fight__row park-fight__row--${side}`}>
      {list.map((f) => {
        const key = `${f.side}${f.slot}`
        const struck = last && last.to === key && last.dmg != null && last.kind !== 'heal'
        const acting = last && last.from === key
        return (
          <div key={key} className={`park-fighter${hp[key] <= 0 ? ' is-ko' : ''}${struck ? ' is-hit' : ''}${acting ? ' is-acting' : ''}`}>
            <span className="park-fighter__icon">{f.icon}</span>
            <small>
              {f.label} · {f.lv}
            </small>
            <span className="park-hp">
              <span style={{ width: `${(hp[key] / f.max) * 100}%` }} />
            </span>
            {struck && (
              <i key={step} className={`park-dmg${last.crit ? ' is-crit' : ''}`}>
                −{last.dmg}
                {last.crit && '!'}
              </i>
            )}
            {last && last.kind === 'heal' && last.to === key && <i key={step} className="park-dmg is-heal">+{last.dmg}</i>}
            {last && last.kind === 'dodge' && last.to === key && <i key={step} className="park-dmg is-dodge">Esquive !</i>}
          </div>
        )
      })}
    </div>
  )
  // In <body>, above the tab bar (see Sheet).
  return createPortal(
    <div className="park-layer park-fight" role="dialog" aria-label="Combat">
      <div className="park-fight__box">
        <p className="park-fight__vs">
          <b>{fight.name}</b>
        </p>
        {row('b', result.b)}
        <p className="park-fight__mid">⚔️</p>
        {row('a', result.a)}
        <p className="park-fight__me">
          <b>Toi</b>
        </p>
        {!over ? (
          <div className="park-fight__actions">
            <button type="button" className="park-btn park-btn--soft" onClick={() => setFast((x) => !x)}>
              {fast ? '×1' : '×4'}
            </button>
            <button type="button" className="park-btn park-btn--soft" onClick={() => setStep(total)}>
              Passer
            </button>
          </div>
        ) : (
          <div className="park-fight__end">
            <h2>{gain?.won ? '🏆 Victoire !' : '😵 Défaite…'}</h2>
            {fight.kind === 'arena' && gain && (
              <p>
                {gain.delta >= 0 ? '+' : ''}
                {gain.delta} points
              </p>
            )}
            {gain?.reward?.money != null && (
              <p>
                💰 +{gain.reward.money} · 🟠 +{gain.reward.amber} · 🧬 +{gain.reward.dna} {speciesById(gain.reward.species)?.label}
              </p>
            )}
            {gain?.reward?.league && (
              <p className="park-promo">
                {gain.reward.league.icon} Ligue {gain.reward.league.label} ! 🟠 +{gain.reward.league.reward.amber} · 💰 +{gain.reward.league.reward.money}
              </p>
            )}
            {fight.kind === 'ladder' && gain?.won && !gain.reward?.money && <p className="muted">Déjà battu : pas de nouvelle récompense.</p>}
            {!gain?.won && <p className="muted">Monte le niveau de tes poules, ou essaie une autre équipe.</p>}
            <button type="button" className="big" onClick={onClose}>
              Continuer
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}


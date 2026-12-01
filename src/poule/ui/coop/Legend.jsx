import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useShallow } from 'zustand/react/shallow'
import { SPECIAL_HENS, TROPHIES } from '../../config/coop.js'
import { COSMIC, LETTER, PLATINUM } from '../../config/legend.js'
import * as rules from '../../domain/coop.js'
import { useAccount } from '../../state/useAccount.js'
import { TEST_PAGE, useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'
import IsoFarm from './IsoFarm.jsx'
import { duration, eggs } from './format.js'
import './legend.css'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))

/** The letter of the First Hen. */
export function LegendLetter({ onClose }) {
  return (
    <Dialog
      title="📜 Une lettre pour toi"
      onClose={onClose}
      actions={
        <button type="button" className="big big--play" onClick={onClose}>
          Merci
        </button>
      }
    >
      <div className="legend-letter">
        {LETTER.map((line, i) => (
          <p key={line} className={i === LETTER.length - 1 ? 'legend-letter__sign' : undefined}>
            {line}
          </p>
        ))}
      </div>
    </Dialog>
  )
}

/** What the legend won, as cards. */
const GIFTS = [
  ['🥚', 'Poule Primordiale', '+50 % de production'],
  ['🌌', 'Ferme céleste', 'Le décor des Légendes'],
  ['👼', 'Poule Céleste', 'Skin pour la route'],
  ['✨', 'Voie lactée', 'Route et traînée d’or'],
  ['👑', 'Grande Ancienne', 'Titre'],
  ['🏛️', 'Panthéon', 'Ton nom, numéroté, pour toujours'],
  ['🪺', 'Nid cosmique', 'Nouveau : +25 % par niveau'],
  ['💠', 'Trophées de platine', `${PLATINUM.length} nouveaux défis`],
]

/**
 * The finale, when the coop's last trophy falls: the farm rises into the
 * stars, the hens parade, a golden egg hatches, the credits roll with the
 * player's own numbers, then the gifts.
 */
export function LegendFinale() {
  const { show, coop, close, legends } = useCoop(
    useShallow((s) => ({ show: s.legendShow, coop: s.coop, close: s.closeLegend, legends: s.legends.list })),
  )
  const pseudo = useAccount((s) => s.pseudo)
  const uid = useAccount((s) => s.user?.uid)
  const [step, setStep] = useState('rise')
  const [letter, setLetter] = useState(false)

  useEffect(() => {
    if (!show) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setStep('credits')
      return undefined
    }
    setStep('rise')
    const plan = [
      ['parade', 3200],
      ['egg', 7000],
      ['crack', 10200],
      ['credits', 12000],
    ]
    const timers = plan.map(([s, at]) => setTimeout(() => setStep(s), at))
    return () => timers.forEach(clearTimeout)
  }, [show])

  if (!show || !coop) return null
  const owned = Object.keys(coop.hens).map((id) => HEN.get(id)).filter(Boolean)
  const rank = uid ? legends.findIndex((l) => l.uid === uid) + 1 : 0
  const credits = [
    ['Œufs pondus en tout', eggs(coop.lifetime)],
    ['Poules spéciales réunies', String(owned.length)],
    ['Trophées', `${TROPHIES.length} / ${TROPHIES.length}`],
    ['Mondes ouverts', String(Object.keys(coop.worlds ?? {}).length)],
    ['Déménagements', String(coop.moves)],
    ['Touchers', eggs(coop.taps)],
    ['Œufs dorés attrapés', eggs(coop.golden)],
    ['Temps passé à la ferme', duration(coop.played)],
    ['Légende depuis le', new Date(coop.legendAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })],
  ]
  const after = (s) => ['parade', 'egg', 'crack', 'credits', 'gifts'].indexOf(step) >= ['parade', 'egg', 'crack', 'credits', 'gifts'].indexOf(s)

  return createPortal(
    <div className={`legend legend--${step}`} role="dialog" aria-modal="true" aria-label="La Légende du Poulailler">
      <div className="legend__stars" aria-hidden="true" />
      <div className="legend__farm" aria-hidden="true">
        <IsoFarm coop={{ ...coop, skin: { ...coop.skin, decor: 'cosmos' } }} />
      </div>

      {after('parade') && step !== 'credits' && step !== 'gifts' && (
        <div className="legend__parade" aria-hidden="true">
          {owned.slice(0, 24).map((hen, i) => (
            <span key={hen.id} style={{ '--i': i }}>
              {hen.icon}
            </span>
          ))}
        </div>
      )}

      {(step === 'egg' || step === 'crack') && (
        <div className={`legend__egg${step === 'crack' ? ' is-cracking' : ''}`} aria-hidden="true">
          <span className="legend__half legend__half--top" />
          <span className="legend__half legend__half--bottom" />
          <span className="legend__flash" />
        </div>
      )}

      {after('crack') &&
        Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="firework"
            style={{ '--x': `${12 + ((i * 37) % 76)}%`, '--y': `${10 + ((i * 23) % 34)}%`, '--d': `${0.2 + i * 0.45}s`, '--c': ['#ffd84a', '#ff5cc8', '#4dffb4', '#6a5cff', '#ff6b4a', '#bfe3ff'][i] }}
            aria-hidden="true"
          >
            {Array.from({ length: 12 }, (_, k) => (
              <i key={k} style={{ '--a': `${k * 30}deg` }} />
            ))}
          </div>
        ))}

      {step === 'credits' && (
        <div className="legend__credits">
          <div className="legend__roll">
            <div className="legend__roll-inner">
            <h2>LA POULE TRAVERSE</h2>
            <p className="legend__sub">Le Poulailler · Fin</p>
            <p className="legend__star">Avec {pseudo ?? 'toi'} dans le rôle de la Légende</p>
            <dl>
              {credits.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="legend__sub">Les poules</p>
            <p className="legend__hens">{owned.map((h) => h.icon).join(' ')}</p>
            <p className="legend__sub">Une ferme imaginée par Théo Langevin</p>
            <p className="legend__thanks">Merci d’avoir joué.</p>
            </div>
          </div>
          <button type="button" className="big big--cash legend__next" onClick={() => setStep('gifts')}>
            Voir mes récompenses
          </button>
        </div>
      )}

      {step === 'gifts' && (
        <div className="legend__gifts">
          <h2>Tu es une Légende{rank ? ` · n°${rank}` : ''}</h2>
          <p>Peu de gens arrivent jusqu’ici. Voici ce qui t’attend.</p>
          <ul>
            {GIFTS.map(([icon, title, detail], i) => (
              <li key={title} style={{ '--i': i }}>
                <span aria-hidden="true">{icon}</span>
                <b>{title}</b>
                <small>{detail}</small>
              </li>
            ))}
          </ul>
          <div className="legend__actions">
            <button type="button" className="big big--soft" onClick={() => setLetter(true)}>
              📜 La lettre
            </button>
            <button type="button" className="big big--play" onClick={close}>
              Continuer
            </button>
          </div>
        </div>
      )}

      {step !== 'credits' && step !== 'gifts' && (
        <button type="button" className="legend__skip" onClick={() => setStep('credits')}>
          Passer ›
        </button>
      )}
      {letter && <LegendLetter onClose={() => setLetter(false)} />}
    </div>,
    document.body,
  )
}

/** In the trophies, for a legend: replay, the letter, the Cosmic Nest and the platinum trophies. */
export function LegendPanel({ coop }) {
  const { replay, buyCosmic } = useCoop(useShallow((s) => ({ replay: s.replayLegend, buyCosmic: s.buyCosmic })))
  const [letter, setLetter] = useState(false)
  if (!coop.legendAt) return null
  const cost = rules.cosmicCost(coop)
  return (
    <section className="card legend-panel">
      <h2>👑 Légende du Poulailler</h2>
      <div className="legend-panel__actions">
        <button type="button" className="coop-buy" onClick={replay}>
          Revoir la fin
        </button>
        <button type="button" className="coop-buy" onClick={() => setLetter(true)}>
          📜 La lettre
        </button>
      </div>
      <div className="legend-panel__nest">
        <span aria-hidden="true">🪺</span>
        <span>
          <b>Nid cosmique · niv. {coop.cosmic}</b>
          <small className="muted">
            +{Math.round(COSMIC.bonus * 100)} % de production par niveau
            {cost === null ? ' · au maximum' : ''}
          </small>
        </span>
        {cost !== null && (
          <button type="button" className="coop-buy" disabled={coop.eggs < cost} onClick={buyCosmic}>
            🥚 {eggs(cost)}
          </button>
        )}
      </div>
      <h3>
        Trophées de platine{' '}
        <small className="muted">
          {coop.platinum.length}/{PLATINUM.length} · +5 % chacun
        </small>
      </h3>
      <ul className="legend-panel__platinum">
        {PLATINUM.map((t) => {
          const got = coop.platinum.includes(t.id)
          return (
            <li key={t.id} className={got ? 'is-got' : undefined}>
              <span aria-hidden="true">{t.icon}</span>
              <span>
                <b>{t.label}</b>
                <small className="muted">{t.detail}</small>
                {!got && <i style={{ '--ratio': rules.platinumProgress(coop, t) }} />}
              </span>
            </li>
          )
        })}
      </ul>
      {letter && <LegendLetter onClose={() => setLetter(false)} />}
    </section>
  )
}

/** The feast banner: shown in the coop while a new legend is being celebrated. */
export function FeastBanner() {
  const feast = useCoop((s) => s.feast)
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(timer)
  }, [])
  if (!feast || feast.until <= Date.now()) return null
  const minutes = Math.ceil((feast.until - Date.now()) / 60_000)
  return (
    <p className="feast-banner">
      🎉 <b>{feast.pseudo}</b> est devenu(e) une Légende : pluie d’œufs dorés pour tous, encore {minutes} min
    </p>
  )
}

/** The Pantheon, in Social: shown once someone got there (it stays a secret before). */
export function Pantheon() {
  const { list, load } = useCoop(useShallow((s) => ({ list: s.legends.list, load: s.loadLegends })))
  const uid = useAccount((s) => s.user?.uid)
  useEffect(() => {
    load()
  }, [load])
  if (!list.length) return null
  return (
    <section className="card pantheon">
      <h2>🏛️ Panthéon du Poulailler</h2>
      <p className="muted">Celles et ceux qui ont gagné tous les trophées de la ferme.</p>
      <ol>
        {list.map((l, i) => (
          <li key={l.uid} className={l.uid === uid ? 'is-me' : undefined}>
            <b>n°{i + 1}</b>
            <span>{l.pseudo}</span>
            <small className="muted">{l.at ? new Date(l.at).toLocaleDateString('fr-FR') : ''}</small>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Test page only (/poule-test/): a button to play the Legend without earning it. Nothing is saved. */
export function LegendTestBar() {
  const s = useCoop(useShallow((st) => ({ simulating: st.simulating, simulate: st.simulateLegend, stop: st.stopSimulation, replay: st.replayLegend })))
  const pseudo = useAccount((st) => st.pseudo)
  if (!TEST_PAGE) return null
  return (
    <div className={`legend-test${s.simulating ? ' is-on' : ''}`}>
      {s.simulating ? (
        <>
          <span>🧪 Simulation de la Légende · rien n’est enregistré</span>
          <button type="button" onClick={s.replay}>
            Revoir la fin
          </button>
          <button type="button" onClick={s.stop}>
            Arrêter
          </button>
        </>
      ) : (
        <button type="button" onClick={() => s.simulate(pseudo ?? 'Toi')}>
          🧪 Simuler la Légende (page de test)
        </button>
      )}
    </div>
  )
}

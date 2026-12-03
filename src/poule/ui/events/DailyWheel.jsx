import { useState } from 'react'
import { odds, prizePool } from '../../domain/wheel.js'
import { useCoop } from '../../state/useCoop.js'
import { usePoule } from '../../state/usePoule.js'
import Dialog from '../account/Dialog.jsx'
import { playSpin } from '../audio/sfx.js'
import { eggs as eggLabel } from '../coop/format.js'
import Confetti from '../road/Confetti.jsx'
import './events.css'

const SPIN_SECONDS = 4.2

/** The slices: every prize in play, the rare ones glowing. */
function Disc({ slices, rotation }) {
  const slice = 360 / slices.length
  const point = (angle, radius) => {
    const rad = ((angle - 90) * Math.PI) / 180
    return [100 + radius * Math.cos(rad), 100 + radius * Math.sin(rad)]
  }
  return (
    <svg viewBox="0 0 200 200" className="wheel__disc daily-wheel__disc" style={{ transform: `rotate(${rotation}deg)`, transitionDuration: `${SPIN_SECONDS}s` }} aria-hidden="true">
      {slices.map((p, i) => {
        const start = i * slice - slice / 2
        const [x1, y1] = point(start, 96)
        const [x2, y2] = point(start + slice, 96)
        const [tx, ty] = point(i * slice, 70)
        return (
          <g key={p.id}>
            <path d={`M100 100L${x1} ${y1}A96 96 0 0 1 ${x2} ${y2}Z`} fill={p.color} stroke="#2a2c35" strokeWidth="1.5" />
            <text x={tx} y={ty} transform={`rotate(${i * slice} ${tx} ${ty})`} textAnchor="middle" dominantBaseline="middle" fontSize="17">
              {p.icon}
            </text>
            {p.rare && <circle cx={point(i * slice, 88)[0]} cy={point(i * slice, 88)[1]} r="2.5" fill="#fff" className="daily-wheel__spark" />}
          </g>
        )
      })}
      <circle cx="100" cy="100" r="18" fill="#2a2c35" />
      <text x="100" y="101" textAnchor="middle" dominantBaseline="middle" fontSize="16">
        🐔
      </text>
    </svg>
  )
}

/**
 * A wheel dialog: `spin()` draws (and gives) the prize and returns
 * { prize, detail } or null; the wheel turns to it, then shows it.
 */
export function WheelDialog({ title, intro, slices, spun, spin, oddsList, onClose }) {
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState(null)
  const [showOdds, setShowOdds] = useState(false)

  const go = () => {
    if (spinning || spun) return
    const got = spin()
    if (!got) return
    const index = Math.max(0, slices.findIndex((p) => p.id === got.prize.id))
    const slice = 360 / slices.length
    // A few turns, then the prize under the pointer, a little off-centre so it feels real.
    const wobble = (Math.random() - 0.5) * slice * 0.6
    setRotation((r) => r - (r % 360) + 6 * 360 + (360 - index * slice) + wobble)
    setSpinning(true)
    playSpin(SPIN_SECONDS)
    setTimeout(() => {
      setResult({ prize: got.prize, detail: typeof got.detail === 'function' ? got.detail() : got.detail })
      setSpinning(false)
    }, SPIN_SECONDS * 1000 + 200)
  }

  const prize = result?.prize
  return (
    <Dialog
      title={title}
      onClose={spinning ? undefined : onClose}
      locked={spinning}
      actions={
        result ? (
          <button type="button" className="big big--play" onClick={onClose}>
            Super !
          </button>
        ) : (
          <button type="button" className="big big--play" onClick={go} disabled={spinning || spun}>
            {spun ? 'Reviens demain 🌙' : spinning ? 'Ça tourne…' : 'Tourner la roue'}
          </button>
        )
      }
    >
      <p className="muted">{intro}</p>
      <div className={`wheel daily-wheel${prize?.rare ? ' is-rare' : ''}`}>
        <span className="wheel__pointer" aria-hidden="true" />
        <Disc slices={slices} rotation={rotation} />
      </div>
      <p className="wheel__result daily-wheel__result" aria-live="polite">
        {prize ? (
          <>
            <b>
              {prize.icon} {prize.label}
              {prize.rare ? ' · RARE !' : ''}
            </b>
            <small>{result.detail}</small>
          </>
        ) : (
          ' '
        )}
      </p>
      {prize?.rare && <Confetti />}
      <button type="button" className="link-button" onClick={() => setShowOdds(!showOdds)}>
        {showOdds ? 'Masquer les chances' : 'Voir les chances'}
      </button>
      {showOdds && (
        <ul className="daily-wheel__odds">
          {oddsList.map((p) => (
            <li key={p.id}>
              <span>
                {p.icon} {p.label}
              </span>
              <b>{p.chance < 1 ? p.chance.toFixed(1).replace('.', ',') : Math.round(p.chance)} %</b>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}

/**
 * The wheel of the day (« Roue du jour »): one free spin a day. Tokens and
 * looks are given by the game; farm prizes go to the farm.
 */
export default function DailyWheel() {
  const open = usePoule((s) => s.wheelOpen)
  const setOpen = usePoule((s) => s.openWheel)
  const spin = usePoule((s) => s.spinWheel)
  const info = usePoule((s) => s.wheelInfo)()
  const hasCoop = useCoop((s) => Boolean(s.coop))
  const take = useCoop((s) => s.takeWheelPrize)
  const findSecret = useCoop((s) => s.findSecret)
  if (!open) return null
  return (
    <WheelDialog
      title="🎡 Roue du jour"
      intro="Un tour gratuit par jour. Surtout des jetons et des surprises… et parfois un vrai coup de pouce pour la ferme ✨."
      slices={prizePool({ coop: hasCoop })}
      spun={info.spun}
      oddsList={odds({ coop: hasCoop })}
      onClose={() => setOpen(false)}
      spin={() => {
        const got = spin({ coop: hasCoop })
        if (!got) return null
        const prize = got.prize
        return {
          prize,
          // Farm prizes are taken when the wheel stops.
          detail: () => {
            const eggs = prize.coop ? take(prize) : 0
            if (prize.id === 'jackpot') findSecret('jackpot')
            if (prize.boost) return 'Dans ton sac de boosts 🎒 (Ferme)'
            if (prize.eggsMinutes) return `${eggLabel(eggs)} œufs pour ta ferme`
            if (prize.look) return got.item ? `Nouveau look : ${got.item.label} (porté)` : 'Tu as déjà tous les looks !'
            return prize.coop ? 'Ajouté à ta ferme' : 'Ajouté à ton solde'
          },
        }
      }}
    />
  )
}

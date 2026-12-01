import { useCallback, useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ADVENT, FINALE, GIFT_WISHES, SACK_COST, SACK_TIERS, SLEIGH } from '../../config/christmas.js'
import { upgradeById } from '../../config/upgrades.js'
import { accountSync, useAccount } from '../../state/useAccount.js'
import { useCoop } from '../../state/useCoop.js'
import { pushNotice, usePoule } from '../../state/usePoule.js'
import Dialog from '../account/Dialog.jsx'
import { tokens } from '../format.js'
import Mannequin from '../road/Mannequin.jsx'
import Sleigh from './Sleigh.jsx'
import './noel.css'

/** The boxes, in a jumbled order like a real calendar. */
const ORDER = [7, 18, 3, 22, 11, 1, 15, 9, 24, 5, 13, 20, 2, 17, 10, 6, 21, 14, 4, 23, 8, 12, 19, 16]

/** What a reward holds, as cards: items worn by the hen, tokens, snowflakes, sacks. */
function Gifts({ gift }) {
  return (
    <ul className="noel-gifts">
      {gift.items.map((id, i) => {
        const item = upgradeById(id)
        return (
          <li key={id} className="noel-gift noel-gift--item" style={{ '--i': i }}>
            {item.slot === 'party' ? (
              <span className="noel-gift__confetti" aria-hidden="true">
                {item.colors.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
            ) : (
              <Mannequin equipped={{ [item.slot]: id }} />
            )}
            <b>{item.label}</b>
          </li>
        )
      })}
      {gift.tokens > 0 && (
        <li className="noel-gift" style={{ '--i': gift.items.length }}>
          <span className="noel-gift__big">🪙</span>
          <b>+{tokens(gift.tokens)} jetons</b>
        </li>
      )}
      {gift.flakes > 0 && (
        <li className="noel-gift" style={{ '--i': gift.items.length + 1 }}>
          <span className="noel-gift__big">❄️</span>
          <b>+{gift.flakes} flocons</b>
        </li>
      )}
      {gift.sacks > 0 && (
        <li className="noel-gift" style={{ '--i': gift.items.length + 2 }}>
          <span className="noel-gift__big">🎅</span>
          <b>
            {gift.sacks} hotte{gift.sacks > 1 ? 's' : ''} offerte{gift.sacks > 1 ? 's' : ''}
          </b>
        </li>
      )}
    </ul>
  )
}

function Calendar({ data, act }) {
  const [opening, setOpening] = useState(null)
  const [shown, setShown] = useState(null)

  const open = (box) => {
    if (box.state === 'locked' || box.state === 'opened' || opening) return
    if (box.state === 'missed' && data.advent.flakes < ADVENT.catchUp) {
      pushNotice({ kind: 'break', title: `Il faut ${ADVENT.catchUp} ❄️ pour une case manquée`, detail: 'Joue au traîneau pour en gagner' })
      return
    }
    setOpening(box.day)
    setTimeout(() => {
      const result = act('adventOpen', box.day)
      setOpening(null)
      if (result) {
        setShown(result)
        usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: box.day === 24 ? 10 : 4 } })
      }
    }, 750)
  }

  const done = data.advent.opened.length
  return (
    <>
      <p className="noel-progress">
        <span style={{ '--p': done / ADVENT.days }} />
        <b>
          {done} / {ADVENT.days} cases
        </b>
      </p>
      <ol className="advent">
        {ORDER.map((day) => {
          const box = data.boxes[day - 1]
          return (
            <li key={day} className={`advent__box advent__box--${box.state} ${opening === day ? 'is-opening' : ''} ${day === 24 ? 'advent__box--big' : ''}`}>
              <button type="button" onClick={() => open(box)} disabled={box.state === 'locked'} aria-label={`Case ${day} : ${box.state}`}>
                <span className="advent__inside" aria-hidden="true">
                  {box.item ? <Mannequin equipped={{ [upgradeById(box.item).slot]: box.item }} /> : box.sacks ? '🎅' : box.tokens ? '🪙' : '❄️'}
                </span>
                <span className="advent__door advent__door--l" aria-hidden="true" />
                <span className="advent__door advent__door--r" aria-hidden="true" />
                <span className="advent__num">{day}</span>
                {box.state === 'missed' && <span className="advent__price">❄️ {ADVENT.catchUp}</span>}
                {box.state === 'locked' && <span className="advent__lock">🔒</span>}
              </button>
            </li>
          )
        })}
      </ol>
      {shown && (
        <Dialog
          title={`Case ${shown.day} ${shown.day === 24 ? '🌟' : '🎄'}`}
          onClose={() => setShown(null)}
          actions={
            <button type="button" className="big big--play" onClick={() => setShown(null)}>
              Merci Père Noël !
            </button>
          }
        >
          <div className="noel-reveal">
            <div className="noel-reveal__rays" aria-hidden="true" />
            <Gifts gift={shown.gift} />
            {shown.cost > 0 && <p className="muted">Case rattrapée pour {shown.cost} ❄️</p>}
            {shown.gift.items.length > 0 && <p className="muted">Ajouté à ta collection : retrouve-le dans la Boutique.</p>}
          </div>
        </Dialog>
      )}
    </>
  )
}

function SleighTab({ data, act }) {
  const [phase, setPhase] = useState('ready')
  const [result, setResult] = useState(null)
  const today = new Date().toISOString().slice(0, 10)
  const won = data.advent.sleigh.day === today ? data.advent.sleigh.flakes : 0
  const end = useCallback(
    (score) => {
      const paid = act('adventSleigh', score)
      setResult({ ...score, ...(paid ?? { flakes: 0 }) })
      setPhase('done')
    },
    [act],
  )
  if (phase === 'play') return <Sleigh onEnd={end} />
  return (
    <div className="card noel-card">
      <h3>🛷 Le traîneau du Père Noël</h3>
      <p>Glisse ton doigt pour guider la poule. 3 vagues de plus en plus folles : tempête, puis pluie de charbon !</p>
      <ul className="sleigh-legend">
        <li>🎁🧦 cadeaux</li>
        <li>⭐ étoile ×5</li>
        <li>🔥 {SLEIGH.comboStep} d’affilée = combo</li>
        <li>🍪 +1 vie</li>
        <li>🧲 aimant</li>
        <li>🪨 charbon −1 vie</li>
        <li>🧊 ça glisse !</li>
      </ul>
      <p className="muted">
        Aujourd’hui : {won} / {SLEIGH.perDay} ❄️ gagnés · {SLEIGH.perRun} ❄️ max par partie
      </p>
      {phase === 'done' && result && (
        <div className="noel-result">
          <p className="sleigh-end__title">{result.crashed ? '💥 Le traîneau s’est crashé !' : '🏁 Tournée terminée !'}</p>
          <p>
            🏆 <b>{result.score}</b> points {result.record && <span className="sleigh-record">Nouveau record !</span>}
          </p>
          <p>
            🎁 {result.gifts} · ⭐ {result.stars} · 🔥 {result.combos} combo{result.combos > 1 ? 's' : ''} → <b>+{result.flakes} ❄️</b>
            {result.capped && <small> (limite atteinte)</small>}
          </p>
        </div>
      )}
      {data.advent.sleigh.best > 0 && <p className="muted">Ton record : {data.advent.sleigh.best} points</p>}
      <button type="button" className="big big--play" disabled={!data.on} onClick={() => setPhase('play')}>
        {phase === 'done' ? 'Rejouer' : 'Partir en tournée'}
      </button>
    </div>
  )
}

function Sacks({ data, act }) {
  const [phase, setPhase] = useState('idle')
  const [result, setResult] = useState(null)
  const free = data.advent.sacks
  const can = free > 0 || data.advent.flakes >= SACK_COST
  const open = () => {
    if (!can || phase === 'shake') return
    setPhase('shake')
    setTimeout(() => {
      const r = act('adventSack')
      if (!r) return setPhase('idle')
      setResult(r)
      setPhase('burst')
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: r.tier.id === 'legend' ? 12 : r.tier.id === 'rare' ? 6 : 2 } })
    }, 1300)
  }
  return (
    <div className="card noel-card">
      <h3>🎅 Les hottes mystères</h3>
      <p className="muted">{SACK_TIERS.map((t) => `${t.label} ${Math.round(t.chance * 100)} %`).join(' · ')}</p>
      <button
        type="button"
        className={`sack sack--${phase}`}
        style={{ '--tier': result?.tier.color ?? '#e8392c' }}
        onClick={open}
        disabled={!can}
        aria-label="Ouvrir une hotte"
      >
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M28 52q-6 50 32 58q38-8 32-58z" fill="#b8261b" />
          <path d="M28 52q32 12 64 0" stroke="#7a1810" strokeWidth="4" fill="none" />
          <path d="M34 50q4-26 26-30q22 4 26 30z" fill="#d73a2c" />
          <path d="M60 20q-8-10-16-4q4 6 16 4zM60 20q8-10 16-4q-4 6-16 4z" fill="#ffc21a" />
          <rect x="30" y="58" width="60" height="8" rx="4" fill="#ffffff" opacity=".9" />
          <text x="60" y="94" textAnchor="middle" fontSize="22">
            ❓
          </text>
        </svg>
        {phase === 'burst' && <span className="sack__rays" />}
      </button>
      <button type="button" className="big big--buy" onClick={open} disabled={!can || phase === 'shake'}>
        {free > 0 ? `Ouvrir une hotte offerte (${free})` : `Ouvrir une hotte · ${SACK_COST} ❄️`}
      </button>
      {phase === 'burst' && result && (
        <Dialog
          title={result.tier.label}
          onClose={() => setPhase('idle')}
          actions={
            <button type="button" className="big big--play" onClick={() => setPhase('idle')}>
              Ho ho ho !
            </button>
          }
        >
          <div className="noel-reveal" style={{ '--tier': result.tier.color }}>
            <div className="noel-reveal__rays" aria-hidden="true" />
            <Gifts gift={result.gift} />
          </div>
        </Dialog>
      )}
    </div>
  )
}

/** The finale: a night sky, the sleigh flying past, fireworks, then the gifts. */
function Finale({ data, act, onClose }) {
  const [step, setStep] = useState(data.advent.finale ? 'replay' : 'show')
  const [gift, setGift] = useState(null)
  const pseudo = useAccount((s) => s.pseudo)
  const claim = () => {
    const r = act('adventFinale')
    if (!r) return
    setGift(r.gift)
    setStep('gifts')
    useCoop.getState().claimXmas()
    usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 20 } })
  }
  return (
    <div className="finale" role="dialog" aria-modal="true" aria-label="La grande finale de Noël">
      <div className="finale__stars" aria-hidden="true" />
      <div className="finale__snow" aria-hidden="true" />
      <div className="finale__moon" aria-hidden="true" />
      <div className="finale__sleigh" aria-hidden="true">
        <span>🦌</span>
        <span>🦌</span>
        <span className="finale__ride">🛷🐔</span>
        <i className="finale__trail" />
      </div>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="firework" style={{ '--x': `${12 + ((i * 37) % 76)}%`, '--y': `${14 + ((i * 23) % 34)}%`, '--d': `${1.6 + i * 0.55}s`, '--c': ['#ffd84a', '#ff5cc8', '#4dffb4', '#6a5cff', '#ff6b4a', '#bfe3ff'][i] }} aria-hidden="true">
          {Array.from({ length: 12 }, (_, k) => (
            <i key={k} style={{ '--a': `${k * 30}deg` }} />
          ))}
        </div>
      ))}
      <div className="finale__village" aria-hidden="true">
        🏠🎄🏡⛪🎄🏠
      </div>
      <div className="finale__text">
        <h2>Joyeux Noël{pseudo ? `, ${pseudo}` : ''} !</h2>
        <p>Les 24 cases sont ouvertes. Le Père Noël a une dernière tournée pour toi…</p>
        {step === 'show' && (
          <button type="button" className="big big--play finale__cta" onClick={claim}>
            🎁 Ouvrir les cadeaux de la finale
          </button>
        )}
        {step === 'gifts' && gift && (
          <>
            <Gifts gift={gift} />
            <p className="finale__coop">🦌 La Poule-Renne (légendaire) et le décor Village de Noël t’attendent au Poulailler.</p>
            <p className="finale__coop">🧝 Et {FINALE.gifts} Poules Lutines à offrir à d’autres joueurs !</p>
          </>
        )}
        {step !== 'show' && (
          <button type="button" className="big big--buy finale__cta" onClick={onClose}>
            {step === 'gifts' ? 'Offrir des poules' : 'Fermer'}
          </button>
        )}
      </div>
    </div>
  )
}

function SendGifts({ data }) {
  const { user, pseudo } = useAccount(useShallow((s) => ({ user: s.user, pseudo: s.pseudo })))
  const [to, setTo] = useState('')
  const [wish, setWish] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const send = async (event) => {
    event.preventDefault()
    const sync = accountSync()
    if (!sync || busy || !to.trim()) return
    setBusy(true)
    setMessage(null)
    try {
      const target = await sync.sendHenGift(to.trim(), wish)
      usePoule.getState().loadAdvent()
      setMessage(`🧝 Poule Lutine envoyée à ${target.pseudo} !`)
      setTo('')
      usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 3 } })
    } catch (error) {
      const known = { 'unknown-player': 'Aucun joueur avec ce pseudo.', 'self-gift': 'Tu ne peux pas t’offrir une poule à toi-même 😉', 'no-gifts': 'Plus de poules à offrir.' }
      setMessage(known[error.message] ?? 'Envoi impossible pour le moment.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="card noel-card">
      <h3>🧝 Offrir des Poules Lutines</h3>
      <p>
        Il te reste <b>{data.giftsLeft}</b> / {FINALE.gifts} poules à offrir. Elles rejoignent le Poulailler de l’autre joueur (+15 % par toucher).
      </p>
      {!user || !pseudo ? (
        <p className="muted">Connecte-toi et choisis un pseudo (Profil) pour offrir des poules.</p>
      ) : (
        <form className="noel-send" onSubmit={send}>
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Pseudo du joueur" maxLength={20} aria-label="Pseudo du joueur" />
          <div className="noel-wishes" role="radiogroup" aria-label="Ton message">
            {GIFT_WISHES.map((w, i) => (
              <button key={w} type="button" role="radio" aria-checked={wish === i} className={wish === i ? 'is-on' : ''} onClick={() => setWish(i)}>
                {w}
              </button>
            ))}
          </div>
          <button type="submit" className="big big--play" disabled={busy || data.giftsLeft <= 0 || !to.trim()}>
            Envoyer une Poule Lutine
          </button>
        </form>
      )}
      {message && <p className="noel-result">{message}</p>}
    </div>
  )
}

/** Christmas: the calendar, the sleigh, the sacks and, at the end, the finale. */
export default function NoelScreen({ go }) {
  const { data, act, load, ready } = usePoule(
    useShallow((s) => ({ data: s.advent, act: s.adventDo, load: s.loadAdvent, ready: s.phase === 'ready' })),
  )
  const [tab, setTab] = useState('calendar')
  const [finale, setFinale] = useState(false)
  useEffect(() => {
    if (ready) load()
  }, [ready, load])
  if (!data) return <main className="screen" aria-busy="true" />

  const done = data.advent.opened.length >= ADVENT.days
  const tabs = [
    ['calendar', '🗓️ Calendrier'],
    ['sleigh', '🛷 Traîneau'],
    ['sacks', '🎅 Hottes'],
    ...(data.advent.finale ? [['gifts', '🧝 Offrir']] : []),
  ]
  return (
    <main className="screen screen--noel">
      <header className="noel-head">
        <div className="noel-head__snow" aria-hidden="true" />
        <button type="button" className="noel-back" onClick={() => go('accueil')} aria-label="Retour">
          ←
        </button>
        <h2>Le Noël de la Poule</h2>
        <p className="noel-wallet">
          <span>❄️ {data.advent.flakes}</span>
          <span>🎅 {data.advent.sacks}</span>
        </p>
        {!data.on && <p className="muted">Le calendrier ouvre le 1ᵉʳ décembre et ferme le 6 janvier.</p>}
      </header>

      {done && (
        <button type="button" className={`finale-open ${data.advent.finale ? '' : 'is-new'}`} onClick={() => setFinale(true)}>
          {data.advent.finale ? '🎆 Revoir la grande finale' : '🌟 Les 24 cases sont ouvertes : lance la grande finale !'}
        </button>
      )}

      <nav className="noel-tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {tab === 'calendar' && <Calendar data={data} act={act} />}
      {tab === 'sleigh' && <SleighTab data={data} act={act} />}
      {tab === 'sacks' && <Sacks data={data} act={act} />}
      {tab === 'gifts' && <SendGifts data={data} />}

      {finale && (
        <Finale
          data={data}
          act={act}
          onClose={() => {
            setFinale(false)
            if (data.advent.finale || usePoule.getState().advent?.advent.finale) setTab('gifts')
          }}
        />
      )}
    </main>
  )
}

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useShallow } from 'zustand/react/shallow'
import { APEX_CROWN, APEX_LETTER, APEX_RAIN } from '../../config/apotheosis.js'
import { SPECIAL_HENS, TROPHIES } from '../../config/coop.js'
import { PLATINUM } from '../../config/legend.js'
import { useAccount } from '../../state/useAccount.js'
import { usePoule } from '../../state/usePoule.js'
import { TEST_PAGE, useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'
import IsoFarm from './IsoFarm.jsx'
import { duration, eggs } from './format.js'
import './apotheosis.css'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))

/** The scenes of the finale, and when each one starts (ms). */
const PLAN = [
  ['omen', 0],
  ['quake', 5200],
  ['collapse', 10200],
  ['bang', 14600],
  ['genesis', 15400],
  ['name', 22500],
  ['egg', 30500],
  ['hen', 35500],
  ['credits', 41500],
]
const ORDER = [...PLAN.map(([s]) => s), 'gifts']
const OMEN = ['Dix trophées de platine.', 'Personne n’était censé arriver jusqu’ici.', 'La ferme ne tient plus.']

const buzz = (pattern) => {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Not every phone lets a page vibrate.
  }
}

/* ---------- The sky: one canvas for the black hole, the Big Bang, the galaxy and the name ---------- */

const rand = (a, b) => a + Math.random() * (b - a)
const COLORS = ['#ffffff', '#e8f4ff', '#9be7ff', '#c8a2ff', '#ff9ad5', '#fff3b0', '#7cf7c8']

/** Points of `text` drawn big in the middle of a w×h sky, to place the stars on. */
function textPoints(text, w, h, max) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  let size = Math.min(h * 0.22, 140)
  g.font = `900 ${size}px system-ui, sans-serif`
  while (g.measureText(text).width > w * 0.86 && size > 18) {
    size -= 2
    g.font = `900 ${size}px system-ui, sans-serif`
  }
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, h * 0.42)
  const data = g.getImageData(0, 0, w, h).data
  const step = Math.max(3, Math.round(size / 26))
  const points = []
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 128) points.push([x, y])
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[points[i], points[j]] = [points[j], points[i]]
  }
  return points.slice(0, max)
}

function Sky({ step, pseudo, hens }) {
  const canvas = useRef(null)
  const stepRef = useRef(step)
  const since = useRef(performance.now())
  useEffect(() => {
    stepRef.current = step
    since.current = performance.now()
  }, [step])

  useEffect(() => {
    const el = canvas.current
    const g = el.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let w = 0
    let h = 0
    let targets = []
    const resize = () => {
      w = el.clientWidth
      h = el.clientHeight
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      targets = textPoints(String(pseudo || 'Toi').toUpperCase(), Math.round(w), Math.round(h), 1400)
    }
    resize()
    window.addEventListener('resize', resize)

    const small = w * h < 500_000
    const N = small ? 1100 : 1600
    const stars = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), s: rand(0.4, 1.6), p: rand(0, 6.28) }))
    const cracks = Array.from({ length: 9 }, (_, k) => {
      const a = (k / 9) * Math.PI * 2 + rand(-0.2, 0.2)
      const pts = [[0, 0]]
      let r = 0
      while (r < 1.2) {
        r += rand(0.05, 0.12)
        const t = a + rand(-0.25, 0.25)
        pts.push([Math.cos(t) * r, Math.sin(t) * r])
      }
      return pts
    })
    // What falls into the black hole: the player's hens, eggs, feathers.
    const glyphs = [...hens, '🥚', '🪶', '🌾', '🥚', '🏠', '🐣']
    let debris = []
    let dust = []
    let rings = []
    let made = ''

    const bang = () => {
      dust = Array.from({ length: N }, (_, i) => {
        const a = rand(0, Math.PI * 2)
        const v = Math.pow(Math.random(), 0.5) * rand(6, 22)
        const arm = i % 3
        const r = Math.pow(Math.random(), 0.7) * Math.min(w, h) * 0.46 + 6
        return {
          x: w / 2,
          y: h / 2,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          c: COLORS[i % COLORS.length],
          s: rand(0.8, 2.4),
          arm,
          r,
          a: (arm * Math.PI * 2) / 3 + r * 0.022 + rand(-0.35, 0.35),
          t: i < targets.length ? targets[i] : null,
          tw: rand(0, 6.28),
        }
      })
      rings = [0, 140, 320].map((d) => ({ born: performance.now() + d }))
    }

    let raf = 0
    const frame = (now) => {
      const s = stepRef.current
      const t = (now - since.current) / 1000
      const cx = w / 2
      const cy = h / 2
      g.globalCompositeOperation = 'source-over'
      g.fillStyle = s === 'bang' ? 'rgba(255,255,255,0.35)' : 'rgba(3,2,12,0.32)'
      g.fillRect(0, 0, w, h)

      // Background stars, always.
      g.globalCompositeOperation = 'lighter'
      for (const st of stars) {
        const a = 0.35 + 0.35 * Math.sin(now / 700 + st.p)
        g.fillStyle = `rgba(220,235,255,${a})`
        g.fillRect(st.x * w, st.y * h, st.s, st.s)
      }

      if (s === 'quake') {
        const k = Math.min(1, t / 4.6)
        g.globalCompositeOperation = 'source-over'
        g.strokeStyle = `rgba(255,${Math.round(200 - 120 * k)},${Math.round(255 - 200 * k)},${0.4 + 0.5 * k})`
        g.lineWidth = 1.5 + 2 * k
        const R = Math.max(w, h) * 0.6
        for (const crack of cracks) {
          g.beginPath()
          const shown = Math.ceil(crack.length * k)
          crack.slice(0, shown).forEach(([x, y], i) => (i ? g.lineTo(cx + x * R, cy + y * R) : g.moveTo(cx + x * R, cy + y * R)))
          g.stroke()
        }
      }

      if (s === 'collapse') {
        if (made !== 'collapse') {
          made = 'collapse'
          debris = Array.from({ length: 90 }, (_, i) => ({ a: rand(0, 6.28), r: Math.max(w, h) * rand(0.5, 0.8), g: glyphs[i % glyphs.length], s: rand(16, 34), w: rand(0.02, 0.05) }))
        }
        const hole = Math.min(70, 8 + t * 22)
        // The accretion disk, turning.
        for (let i = 0; i < 3; i++) {
          g.save()
          g.translate(cx, cy)
          g.rotate(now / (300 + i * 140))
          g.scale(1, 0.38)
          const grd = g.createRadialGradient(0, 0, hole * 0.8, 0, 0, hole * (2.6 + i * 0.5))
          grd.addColorStop(0, 'rgba(255,240,200,0.9)')
          grd.addColorStop(0.35, ['rgba(255,140,60,0.55)', 'rgba(200,120,255,0.5)', 'rgba(120,220,255,0.45)'][i])
          grd.addColorStop(1, 'rgba(0,0,0,0)')
          g.fillStyle = grd
          g.beginPath()
          g.arc(0, 0, hole * (2.6 + i * 0.5), 0, Math.PI * 2)
          g.fill()
          g.restore()
        }
        g.globalCompositeOperation = 'source-over'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        for (const d of debris) {
          d.a += d.w * (1 + 140 / (d.r + 20))
          d.r *= 0.982
          if (d.r < hole) continue
          g.save()
          g.globalAlpha = Math.min(1, (d.r - hole) / 60)
          g.translate(cx + Math.cos(d.a) * d.r, cy + Math.sin(d.a) * d.r * 0.8)
          g.rotate(d.a * 2)
          g.font = `${Math.max(8, d.s * Math.min(1, d.r / 200))}px system-ui`
          g.fillText(d.g, 0, 0)
          g.restore()
        }
        g.fillStyle = '#000'
        g.beginPath()
        g.arc(cx, cy, hole, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = 'rgba(255,230,180,0.9)'
        g.lineWidth = 2
        g.stroke()
      }

      if ((s === 'bang' || s === 'genesis' || s === 'name' || s === 'egg' || s === 'hen') && made !== 'bang') {
        made = 'bang'
        bang()
      }

      if (dust.length && s !== 'collapse' && s !== 'quake' && s !== 'omen') {
        g.globalCompositeOperation = 'lighter'
        const galaxy = s === 'genesis' && t > 2.6
        const naming = s === 'name'
        const after = s === 'egg' || s === 'hen' || s === 'credits' || s === 'gifts'
        for (const p of dust) {
          if (naming && p.t) {
            p.x += (p.t[0] - p.x) * 0.06
            p.y += (p.t[1] - p.y) * 0.06
          } else if (galaxy || naming || after) {
            p.a += 0.9 / Math.sqrt(p.r + 30) / 10
            const gx = cx + Math.cos(p.a) * p.r
            const gy = cy + Math.sin(p.a) * p.r * 0.55
            const k = after ? 0.02 : 0.035
            p.x += (gx - p.x) * k
            p.y += (gy - p.y) * k
          } else {
            p.x += p.vx
            p.y += p.vy
            p.vx *= 0.955
            p.vy *= 0.955
          }
          const glow = naming && p.t ? 1 : 0.55 + 0.45 * Math.sin(now / 300 + p.tw)
          g.globalAlpha = after ? 0.5 * glow : glow
          g.fillStyle = p.c
          const size = naming && p.t ? p.s + 0.6 : p.s
          g.fillRect(p.x - size / 2, p.y - size / 2, size, size)
        }
        g.globalAlpha = 1
        // The Big Bang's shock waves.
        for (const ring of rings) {
          const age = (now - ring.born) / 1000
          if (age < 0 || age > 2.2) continue
          g.strokeStyle = `rgba(230,245,255,${0.8 * (1 - age / 2.2)})`
          g.lineWidth = 6 * (1 - age / 2.2) + 1
          g.beginPath()
          g.arc(cx, cy, age * Math.max(w, h) * 0.6, 0, Math.PI * 2)
          g.stroke()
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [pseudo, hens])

  return <canvas ref={canvas} className="apex__sky" aria-hidden="true" />
}

/* ---------- The finale ---------- */

const GIFTS = [
  ['💠', 'Poule de Platine', 'Au niveau max : +100 % de production, œufs dorés +50 %, toucher +50 %'],
  ['👑', 'Couronne de platine', `Toute ta production ×${APEX_CROWN}, pour toujours`],
  ['🌠', 'Pluie de platine', `Toute la basse-cour : production ×${APEX_RAIN.prod} et œufs dorés ×${APEX_RAIN.golden} pendant ${APEX_RAIN.minutes / 60} h, à ton nom`],
  ['🌌', 'Le Firmament', 'Ton nom, tout en haut, au-dessus du Panthéon'],
  ['✨', 'Ferme auréolée', 'Ta ferme brille de platine'],
  ['🐓', 'Poule de Platine', 'Skin de route : couronne, aura, voitures-comètes'],
  ['🌈', 'Route de platine', 'Route aurore et traînée prismatique'],
  ['🏷️', 'Être de Platine', 'Titre'],
]

export function ApexLetter({ onClose }) {
  return (
    <Dialog
      title="✉️ Un mot du fermier"
      onClose={onClose}
      actions={
        <button type="button" className="big big--play" onClick={onClose}>
          Merci Théo
        </button>
      }
    >
      <div className="legend-letter apex-letter">
        {APEX_LETTER.map((line, i) => (
          <p key={line} className={i === APEX_LETTER.length - 1 ? 'legend-letter__sign' : undefined}>
            {line}
          </p>
        ))}
      </div>
    </Dialog>
  )
}

export function ApexFinale() {
  const { show, coop, close, list } = useCoop(useShallow((s) => ({ show: s.apexShow, coop: s.coop, close: s.closeApex, list: s.apexList })))
  const pseudo = useAccount((s) => s.pseudo)
  const uid = useAccount((s) => s.user?.uid)
  const [step, setStep] = useState('omen')
  const [letter, setLetter] = useState(false)
  const [hens, setHens] = useState([])

  useEffect(() => {
    if (!show) return undefined
    setHens(Object.keys(useCoop.getState().coop?.hens ?? {}).map((id) => HEN.get(id)?.icon).filter(Boolean))
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStep('credits')
      return undefined
    }
    setStep('omen')
    const timers = PLAN.slice(1).map(([s, at]) => setTimeout(() => setStep(s), at))
    timers.push(setTimeout(() => buzz([60, 120, 60, 120, 60, 400]), 5200))
    timers.push(setTimeout(() => buzz([30, 30, 30, 30, 30, 30, 30, 30, 600]), 10200))
    timers.push(
      setTimeout(() => {
        buzz([250, 60, 500])
        usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 1000 } })
      }, 14600),
    )
    timers.push(setTimeout(() => usePoule.setState({ fx: { id: Date.now(), type: 'win', multiplier: 100 } }), 37000))
    return () => timers.forEach(clearTimeout)
  }, [show])

  if (!show || !coop) return null
  const after = (s) => ORDER.indexOf(step) >= ORDER.indexOf(s)
  const rank = uid ? list.findIndex((l) => l.uid === uid) + 1 : 0
  const owned = Object.keys(coop.hens).map((id) => HEN.get(id)).filter(Boolean)
  const credits = [
    ['Œufs pondus en tout', eggs(coop.lifetime)],
    ['Trophées', `${TROPHIES.length} / ${TROPHIES.length}`],
    ['Trophées de platine', `${PLATINUM.length} / ${PLATINUM.length}`],
    ['Poules réunies', String(owned.length)],
    ['Touchers', eggs(coop.taps)],
    ['Œufs dorés attrapés', eggs(coop.golden)],
    ['Déménagements', String(coop.moves)],
    ['Bâtiments achetés', eggs(coop.bought ?? 0)],
    ['Œufs éclos', eggs(coop.hatched ?? 0)],
    ['Nid cosmique', `niveau ${coop.cosmic}`],
    ['Temps passé à la ferme', duration(coop.played)],
    ['Légende depuis le', coop.legendAt ? new Date(coop.legendAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
    ['Apothéose le', new Date(coop.apexAt || Date.now()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })],
  ]
  const name = pseudo ?? 'toi'

  return createPortal(
    <div className={`apex apex--${step}`} role="dialog" aria-modal="true" aria-label="L’Apothéose">
      <Sky step={step} pseudo={pseudo ?? 'Toi'} hens={hens} />

      {(step === 'quake' || step === 'collapse') && (
        <div className="apex__farm" aria-hidden="true">
          <IsoFarm coop={{ ...coop, skin: { ...coop.skin, decor: 'cosmos' } }} />
        </div>
      )}

      {step === 'omen' && (
        <div className="apex__omen">
          {OMEN.map((line, i) => (
            <p key={line} style={{ '--i': i }}>
              {line}
            </p>
          ))}
        </div>
      )}
      {step === 'collapse' && <p className="apex__caption apex__caption--warn">Singularité</p>}
      {step === 'bang' && <div className="apex__flash" aria-hidden="true" />}
      {step === 'genesis' && <p className="apex__caption">Un nouvel univers…</p>}
      {step === 'name' && <p className="apex__caption apex__caption--low">…et il porte ton nom.</p>}

      {(step === 'egg' || step === 'hen') && (
        <div className={`apex__egg${step === 'hen' ? ' is-open' : ''}`} aria-hidden="true">
          <span className="apex__rays" />
          <span className="apex__shell apex__shell--top" />
          <span className="apex__shell apex__shell--bottom" />
          <span className="apex__hen">
            <i>👑</i>
            <b>🐓</b>
          </span>
        </div>
      )}
      {step === 'hen' && (
        <div className="apex__born">
          <b>Poule de Platine</b>
          <small>est née de ton univers</small>
        </div>
      )}

      {step === 'credits' && (
        <div className="apex__credits">
          <div className="apex__crawl">
            <div className="apex__crawl-inner">
              <p className="apex__kicker">Il y a très longtemps, dans une ferme pas si lointaine…</p>
              <h2>APOTHÉOSE</h2>
              <p className="apex__lead">
                {name} a gagné tous les trophées du poulailler, devint une Légende, puis gagna les dix trophées de platine. La ferme
                n’a pas tenu : elle s’est effondrée sur elle-même et un univers est né.
              </p>
              <dl>
                {credits.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="apex__sub">Les trophées de platine</p>
              <p className="apex__icons">{PLATINUM.map((t) => t.icon).join(' ')}</p>
              <p className="apex__sub">Les poules</p>
              <p className="apex__icons">{owned.map((h) => h.icon).join(' ')}</p>
              <p className="apex__sub">Avec {name} dans le rôle de l’Être de Platine</p>
              <p className="apex__sub">Une ferme imaginée, codée et arrosée par Théo Langevin</p>
              <p className="apex__end">Fin. Pour de vrai, cette fois.</p>
            </div>
          </div>
          <button type="button" className="big big--cash apex__next" onClick={() => setStep('gifts')}>
            Voir ce que tu as gagné
          </button>
        </div>
      )}

      {step === 'gifts' && (
        <div className="apex__gifts">
          <h2>Être de Platine{rank ? ` · n°${rank}` : ''}</h2>
          <p>Le sommet du sommet. Voici ta couronne.</p>
          <ul>
            {GIFTS.map(([icon, title, detail], i) => (
              <li key={`${icon}-${title}`} style={{ '--i': i }}>
                <span aria-hidden="true">{icon}</span>
                <b>{title}</b>
                <small>{detail}</small>
              </li>
            ))}
          </ul>
          <div className="apex__actions">
            <button type="button" className="big big--soft" onClick={() => setLetter(true)}>
              ✉️ Un mot de Théo
            </button>
            <button type="button" className="big big--play" onClick={close}>
              Revenir sur terre
            </button>
          </div>
        </div>
      )}

      {!after('credits') && (
        <button type="button" className="apex__skip" onClick={() => setStep('credits')}>
          Passer ›
        </button>
      )}
      {letter && <ApexLetter onClose={() => setLetter(false)} />}
    </div>,
    document.body,
  )
}

/** In the legend panel, once reached: replay and the letter. */
export function ApexPanel({ coop }) {
  const replay = useCoop((s) => s.replayApex)
  const [letter, setLetter] = useState(false)
  if (!coop.apexAt) return null
  return (
    <section className="card apex-panel">
      <h2>💠 Apothéose</h2>
      <p className="muted">
        Atteinte le {new Date(coop.apexAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · couronne de platine ×
        {APEX_CROWN}
      </p>
      <div className="legend-panel__actions">
        <button type="button" className="coop-buy" onClick={replay}>
          Revoir l’Apothéose
        </button>
        <button type="button" className="coop-buy" onClick={() => setLetter(true)}>
          ✉️ Le mot de Théo
        </button>
      </div>
      {letter && <ApexLetter onClose={() => setLetter(false)} />}
    </section>
  )
}

/** The Platinum Rain banner, in the coop, while someone's Apothéose is celebrated. */
export function RainBanner() {
  const rain = useCoop((s) => s.rain)
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(timer)
  }, [])
  if (!rain || rain.until <= Date.now()) return null
  const minutes = Math.ceil((rain.until - Date.now()) / 60_000)
  return (
    <p className="rain-banner">
      💠 <b>{rain.pseudo}</b> a atteint l’Apothéose : production ×{APEX_RAIN.prod} et œufs dorés ×{APEX_RAIN.golden} pour tous, encore{' '}
      {minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`}
    </p>
  )
}

/** The Firmament, in Social, above the Pantheon: shown once someone got there. */
export function Firmament() {
  const { list, load } = useCoop(useShallow((s) => ({ list: s.apexList, load: s.loadApex })))
  const uid = useAccount((s) => s.user?.uid)
  useEffect(() => {
    load()
  }, [load])
  if (!list.length) return null
  return (
    <section className="card firmament">
      <h2>🌌 Le Firmament</h2>
      <p>Au-dessus des Légendes : celles et ceux qui ont gagné tous les trophées de platine.</p>
      <ol>
        {list.map((l, i) => (
          <li key={l.uid} className={l.uid === uid ? 'is-me' : undefined}>
            <b>✦ {i + 1}</b>
            <span>{l.pseudo}</span>
            <small>{l.at ? new Date(l.at).toLocaleDateString('fr-FR') : ''}</small>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Test page only: a button to watch the Apothéose without earning it. Nothing is saved. */
export function ApexTestButton() {
  const simulate = useCoop((s) => s.simulateApex)
  const simulating = useCoop((s) => s.simulating)
  const pseudo = useAccount((s) => s.pseudo)
  if (!TEST_PAGE || simulating) return null
  return (
    <div className="legend-test">
      <button type="button" onClick={() => simulate(pseudo ?? 'Toi')}>
        🧪 Simuler l’Apothéose (page de test)
      </button>
    </div>
  )
}

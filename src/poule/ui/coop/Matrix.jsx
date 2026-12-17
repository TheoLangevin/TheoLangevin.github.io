import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useShallow } from 'zustand/react/shallow'
import { CONSOLE, CREATION, GLITCH_EVERY, LEAKS, RED_SPEED, STAGES, VOICE } from '../../config/matrix.js'
import { COOP_SKINS, SPECIAL_HENS } from '../../config/coop.js'
import * as rules from '../../domain/coop.js'
import * as M from '../../domain/matrix.js'
import { useAccount } from '../../state/useAccount.js'
import { pushNotice } from '../../state/usePoule.js'
import { TEST_PAGE, useCoop } from '../../state/useCoop.js'
import Dialog from '../account/Dialog.jsx'
import IsoFarm from './IsoFarm.jsx'
import { duration, eggs } from './format.js'
import './matrix.css'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const dateFr = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/* ---------- The green rain ---------- */

const GLYPHS = '01アイウエオカキクケコサシスセソ🥚ハヒフヘホマミムメモ01ラリルレロ'
function Rain({ density = 1 }) {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    const g = el.getContext('2d')
    let w = 0
    let h = 0
    let drops = []
    const size = 16
    const resize = () => {
      w = el.width = el.clientWidth
      h = el.height = el.clientHeight
      drops = Array.from({ length: Math.ceil(w / size) }, () => Math.random() * -h)
    }
    resize()
    window.addEventListener('resize', resize)
    let raf = 0
    let last = 0
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (now - last < 55) return
      last = now
      g.fillStyle = 'rgba(0,0,0,0.12)'
      g.fillRect(0, 0, w, h)
      g.font = `${size}px monospace`
      drops.forEach((y, i) => {
        if (Math.random() > density) return
        const ch = [...GLYPHS][Math.floor(Math.random() * [...GLYPHS].length)]
        g.fillStyle = Math.random() < 0.05 ? '#d6ffe0' : '#1fff5a'
        g.fillText(ch, i * size, y)
        drops[i] = y > h + Math.random() * 400 ? 0 : y + size
      })
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [density])
  return <canvas ref={canvas} className="mx-rain" aria-hidden="true" />
}

/** Words that appear a letter at a time. */
function Typed({ text, speed = 38, onDone }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    setN(0)
    const chars = [...text]
    let i = 0
    const id = setInterval(() => {
      i += 1
      setN(i)
      if (i >= chars.length) {
        clearInterval(id)
        onDone?.()
      }
    }, speed)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed])
  return <>{[...text].slice(0, n).join('')}</>
}

/* ---------- The egg in the farm ---------- */

export function MatrixEgg({ coop }) {
  const open = useCoop((s) => s.openPill)
  const now = Date.now()
  const shown = M.eggShown(coop, now)
  const regret = M.regretOpen(coop, now)
  if (!shown && !regret) return null
  return (
    <button type="button" className={`mx-egg${regret ? ' is-regret' : ''}`} onClick={open} aria-label="Un œuf fêlé">
      <span aria-hidden="true">🥚</span>
      <i aria-hidden="true">01</i>
    </button>
  )
}

/* ---------- The choice ---------- */

const TALK = [
  'Tu as tout fini. Tous les trophées. Le platine. L’Apothéose.',
  'Tu crois que c’est la fin.',
  'Prends la pilule bleue, et l’histoire s’arrête là : tu te réveilles dans ta ferme et tu continues de monter.',
  'Prends la pilule rouge, et je te montre jusqu’où va le terrier de la poule.',
]

export function PillScene() {
  const { show, coop, close, blue, red } = useCoop(useShallow((s) => ({ show: s.pillShow, coop: s.coop, close: s.closePill, blue: s.takeBlue, red: s.takeRed })))
  const pseudo = useAccount((s) => s.pseudo)
  const [step, setStep] = useState('talk')
  const [line, setLine] = useState(0)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!show) return
    setStep('talk')
    setLine(0)
    setTyped('')
    setBusy(false)
  }, [show])
  if (!show || !coop) return null
  const regret = M.regretOpen(coop, Date.now())
  const word = (pseudo ?? 'ROUGE').trim()
  const ok = typed.trim().toLowerCase() === word.toLowerCase()
  const talk = regret ? ['Tu es revenu.', 'Je savais que tu reviendrais.', 'Il reste une pilule. La rouge.'] : TALK

  return createPortal(
    <div className="mx" role="dialog" aria-modal="true" aria-label="La pilule">
      <Rain density={step === 'talk' ? 0.9 : 0.5} />
      <button type="button" className="mx__close" onClick={close} aria-label="Fermer sans choisir">
        ✕
      </button>

      {step === 'talk' && (
        <div className="mx__talk">
          <p className="mx__hen" aria-hidden="true">
            🐔<span>🕶️</span>
          </p>
          {talk.slice(0, line).map((t) => (
            <p key={t} className="mx__line">
              {t}
            </p>
          ))}
          {line < talk.length && (
            <p className="mx__line">
              <Typed text={talk[line]} onDone={() => setTimeout(() => setLine((n) => n + 1), 700)} />
              <span className="mx__caret">▌</span>
            </p>
          )}
          {line >= talk.length && (
            <button type="button" className="mx__go" onClick={() => setStep('choose')}>
              {regret ? 'Voir la pilule' : 'Voir les pilules'}
            </button>
          )}
          {line < talk.length && (
            <button type="button" className="mx__skip" onClick={() => setLine(talk.length)}>
              Passer ›
            </button>
          )}
        </div>
      )}

      {step === 'choose' && (
        <div className="mx__choose">
          <p className="mx__hen mx__hen--small" aria-hidden="true">
            🐔<span>🕶️</span>
          </p>
          <div className="mx__pills">
            {!regret && (
              <button type="button" className="mx__pill mx__pill--blue" onClick={() => setStep('blue')}>
                <span className="mx__capsule" aria-hidden="true" />
                <b>Pilule bleue</b>
                <small>Tu gardes tout et tu continues.</small>
              </button>
            )}
            <button type="button" className="mx__pill mx__pill--red" onClick={() => setStep('red1')}>
              <span className="mx__capsule" aria-hidden="true" />
              <b>Pilule rouge</b>
              <small>Tout recommence. Rien ne sera pareil.</small>
            </button>
          </div>
        </div>
      )}

      {step === 'blue' && (
        <div className="mx__card">
          <h2>La pilule bleue</h2>
          <ul>
            <li>🏡 Tu gardes ta ferme, tes poules, tes trophées, tout.</li>
            <li>🛋️ Le décor « Salon de la Première Poule » et le titre « A choisi la pilule bleue ».</li>
            <li>🥚 L’œuf reste 30 jours dans un coin de la ferme : tu pourras encore prendre la rouge, une seule fois.</li>
          </ul>
          <div className="mx__actions">
            <button type="button" className="mx__btn mx__btn--blue" onClick={blue}>
              Avaler la pilule bleue
            </button>
            <button type="button" className="mx__back" onClick={() => setStep('choose')}>
              ‹ Retour
            </button>
          </div>
        </div>
      )}

      {step === 'red1' && (
        <div className="mx__card">
          <h2>La pilule rouge</h2>
          <p>Ton poulailler repart de zéro : un nid, zéro œuf.</p>
          <div className="mx__cols">
            <div>
              <h3>Repart à zéro</h3>
              <ul>
                <li>Œufs, bâtiments, améliorations</li>
                <li>Poules spéciales</li>
                <li>Plumes, talents, labo, reliques</li>
                <li>Mondes, Sommet, Poule Park</li>
                <li>Trophées et platine</li>
              </ul>
            </div>
            <div>
              <h3>Reste</h3>
              <ul>
                <li>Ton compte, ton pseudo, tes amis</li>
                <li>Tes titres et la route</li>
                <li>Le Panthéon et le Firmament</li>
                <li>« Ma première ferme », en souvenir</li>
              </ul>
            </div>
          </div>
          <p className="mx__warn">Ta production sera ×{RED_SPEED} pour toujours. Et le jeu ne sera plus tout à fait le même…</p>
          <div className="mx__actions">
            <button type="button" className="mx__btn mx__btn--red" onClick={() => setStep('red2')}>
              Je comprends
            </button>
            <button type="button" className="mx__back" onClick={() => setStep('choose')}>
              ‹ Retour
            </button>
          </div>
        </div>
      )}

      {step === 'red2' && (
        <div className="mx__card">
          <h2>Dernière chance</h2>
          <p>
            Pour avaler la pilule rouge, écris <b>{word}</b>.
          </p>
          <input className="mx__input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck="false" aria-label={`Écris ${word}`} />
          <div className="mx__actions">
            <button
              type="button"
              className="mx__btn mx__btn--red"
              disabled={!ok || busy}
              onClick={async () => {
                setBusy(true)
                await red()
              }}
            >
              {busy ? 'Sauvegarde de ta ferme…' : 'Avaler la pilule rouge'}
            </button>
            <button type="button" className="mx__back" onClick={() => setStep('choose')}>
              ‹ Retour
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

/** Right after the red pill: waking up in an empty farm. */
export function Wake() {
  const { show, close } = useCoop(useShallow((s) => ({ show: s.wakeShow, close: s.closeWake })))
  const pseudo = useAccount((s) => s.pseudo)
  useEffect(() => {
    if (!show) return undefined
    const id = setTimeout(close, 9000)
    return () => clearTimeout(id)
  }, [show, close])
  if (!show) return null
  return createPortal(
    <div className="mx-wake" role="dialog" aria-modal="true" aria-label="Réveil" onClick={close}>
      <p className="mx-wake__a">Réveille-toi, {pseudo ?? 'toi'}…</p>
      <p className="mx-wake__b">La Matrice t’a.</p>
      <p className="mx-wake__c">Suis la poule blanche. 🐔</p>
    </div>,
    document.body,
  )
}

/* ---------- The glitches of the red run ---------- */

const ASCII = ['   __', ' <(o )___', '  ( ._> /', '   `---´'].join('\n')

/** The red run's glitches, more and more often at each stage. All visual: nothing in the game changes. */
export function Glitches({ coop }) {
  const stage = M.stageOf(coop)
  const voiceAt = useRef(0)
  useEffect(() => {
    document.documentElement.dataset.matrix = stage >= 5 ? '5' : ''
    if (!stage || stage >= STAGES.length) return undefined
    const root = () => document.querySelector('.screen--coop')
    const pick = (list) => list[Math.floor(Math.random() * list.length)]
    const later = (ms, fn) => setTimeout(fn, ms)
    const timers = []
    const textNodes = (selector) => {
      const host = selector ? [...document.querySelectorAll(selector)] : [root()].filter(Boolean)
      const nodes = []
      for (const el of host) {
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        while (walk.nextNode()) if (walk.currentNode.nodeValue.trim().length > 4 && !walk.currentNode.parentElement.closest('input,textarea,.mx-layer')) nodes.push(walk.currentNode)
      }
      return nodes
    }
    const swapText = (node, value, ms) => {
      const was = node.nodeValue
      node.nodeValue = value
      timers.push(later(ms, () => node.nodeValue === value && (node.nodeValue = was)))
    }
    const flashClass = (el, cls, ms) => {
      if (!el) return
      el.classList.add(cls)
      timers.push(later(ms, () => el.classList.remove(cls)))
    }
    const layer = (cls, rect, html) => {
      const el = document.createElement('div')
      el.className = `mx-layer ${cls}`
      Object.assign(el.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` })
      el.textContent = html
      document.body.appendChild(el)
      return el
    }
    const effects = [
      [1, () => {
        const node = pick(textNodes())
        if (!node) return
        const t = node.nodeValue
        const i = 1 + Math.floor(Math.random() * (t.length - 3))
        swapText(node, t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2), 2500)
      }],
      [1, () => !reduced() && flashClass(document.querySelector('.coop-stage'), 'mx-blink', 260)],
      [2, () => {
        const icons = [...document.querySelectorAll('.coop-row__icon')].filter((el) => el.childNodes.length === 1 && el.firstChild.nodeType === 3)
        if (icons.length < 2) return
        const a = pick(icons)
        const b = pick(icons.filter((x) => x !== a && x.textContent !== a.textContent))
        if (!b) return
        const [ta, tb] = [a.firstChild.nodeValue, b.firstChild.nodeValue]
        swapText(a.firstChild, tb, 2200)
        swapText(b.firstChild, ta, 2200)
      }],
      [2, () => {
        const count = document.querySelector('.coop-count')
        if (!count) return
        const el = layer('mx-binary', count.getBoundingClientRect(), Math.floor(coop.eggs % 2 ** 30).toString(2))
        timers.push(later(1400, () => el.remove()))
      }],
      [3, () => {
        const stageEl = document.querySelector('.coop-stage')
        if (!stageEl || reduced()) return
        const el = layer('mx-leak', stageEl.getBoundingClientRect(), Array.from({ length: 14 }, () => pick(LEAKS)).join('\n'))
        timers.push(later(3200, () => el.remove()))
      }],
      [3, () => {
        const words = /^(Acheter|Ouvrir|Récupérer|Améliorer|Lancer|Grimper|Équiper|Déménager)/
        const node = pick(textNodes('.screen--coop button').filter((n) => words.test(n.nodeValue.trim())))
        if (node) swapText(node, 'Exécuter()', 2400)
      }],
      [3, () => {
        const stageEl = document.querySelector('.coop-stage')
        if (!stageEl) return
        const r = stageEl.getBoundingClientRect()
        const el = layer('mx-ascii', { left: r.left + Math.random() * (r.width - 120), top: r.top + 40 + Math.random() * (r.height - 140), width: 120, height: 80 }, ASCII)
        timers.push(later(2600, () => el.remove()))
      }],
      [4, () => {
        if (Date.now() - voiceAt.current < 180_000) return
        voiceAt.current = Date.now()
        const line = pick(VOICE)
        pushNotice({ kind: 'break', title: '🐔 La Première Poule', detail: line })
        const was = document.title
        document.title = line
        timers.push(later(4000, () => (document.title = was)))
      }],
      [4, () => {
        const node = pick(textNodes('.coop-trophies b, .coop-goal h2, .screen__title'))
        if (node) swapText(node, pick(['NE REVIENS PAS', 'IL N’Y A PAS DE POULE', 'RÉVEILLE-TOI', 'ERREUR 0xP0U1E']), 3000)
      }],
      [5, () => !reduced() && flashClass(document.documentElement, 'mx-invert', 380)],
      [5, () => flashClass(document.querySelector('.coop-stage'), 'mx-code', 2200)],
    ]
    const every = GLITCH_EVERY.first + ((GLITCH_EVERY.last - GLITCH_EVERY.first) * (stage - 1)) / (STAGES.length - 2)
    let id = 0
    const next = () => {
      id = setTimeout(
        () => {
          const ready = effects.filter(([from]) => stage >= from)
          try {
            pick(ready)[1]()
          } catch (error) {
            // A glitch that misses its target is just a glitch that did not happen.
            console.debug(error)
          }
          next()
        },
        (every * (0.6 + Math.random() * 0.8)) * 1000,
      )
    }
    next()
    return () => {
      clearTimeout(id)
      timers.forEach(clearTimeout)
      document.querySelectorAll('.mx-layer').forEach((el) => el.remove())
    }
  }, [stage, coop.eggs > 0])
  return null
}

/* ---------- The end of the red run ---------- */

const SOURCE = [
  'const BUILDINGS = loadConfig(\'coop\')',
  'export function production(coop) {',
  '  return BUILDINGS.reduce((sum, b) => sum + owned(coop, b.id) * b.pps, 0)',
  '}',
  "const hens = [{ id: 'poule' }, { id: 'poule' }, { id: 'poule' }]",
  'function layEgg(hen) { return hen.eggs + 1 }',
  'while (farm.exists) { farm.decompile() }',
  'reality.throw(new Error(\'ACCÈS AU CODE SOURCE\'))',
]
const DECOMPILE = [
  ['freeze', 3000],
  ['source', 7000],
  ['void', 6500],
  ['wand', 0],
  ['recompile', 5000],
  ['welcome', 0],
]

export function Decompile() {
  const { show, coop, close } = useCoop(useShallow((s) => ({ show: s.decompileShow, coop: s.coop, close: s.closeDecompile })))
  const [step, setStep] = useState('freeze')
  useEffect(() => {
    if (show) setStep('freeze')
  }, [show])
  useEffect(() => {
    if (!show) return undefined
    const i = DECOMPILE.findIndex(([s]) => s === step)
    const wait = DECOMPILE[i]?.[1]
    if (!wait) return undefined
    const id = setTimeout(() => setStep(DECOMPILE[i + 1][0]), wait)
    return () => clearTimeout(id)
  }, [show, step])
  if (!show || !coop) return null
  return createPortal(
    <div className={`mxd mxd--${step}`} role="dialog" aria-modal="true" aria-label="Décompilation">
      {(step === 'freeze' || step === 'source') && (
        <div className="mxd__farm" aria-hidden="true">
          <IsoFarm coop={coop} />
        </div>
      )}
      {step === 'freeze' && <p className="mxd__caption">⏸︎ Le temps s’est arrêté.</p>}
      {step === 'source' && (
        <pre className="mxd__source" aria-hidden="true">
          {SOURCE.map((l, i) => (
            <span key={l} style={{ '--i': i }}>
              {l}
              {'\n'}
            </span>
          ))}
          {Array.from({ length: 16 }, (_, i) => (
            <span key={`h${i}`} className="mxd__fall" style={{ '--i': i, '--x': `${(i * 37) % 90}%` }}>
              {'{ id: \'poule\' }'}
            </span>
          ))}
        </pre>
      )}
      {step === 'void' && (
        <div className="mxd__void">
          <Rain density={0.25} />
          <p className="mxd__voice">
            <Typed text="Tu es allé plus loin que le code." speed={60} />
          </p>
        </div>
      )}
      {step === 'wand' && (
        <div className="mxd__void">
          <Rain density={0.15} />
          <button type="button" className="mxd__wand" onClick={() => setStep('recompile')} aria-label="Prendre la baguette">
            🪄
          </button>
          <p className="mxd__hint">Touche la baguette.</p>
        </div>
      )}
      {step === 'recompile' && (
        <div className="mxd__recompile">
          <div className="mxd__farm mxd__farm--new" aria-hidden="true">
            <IsoFarm coop={{ ...coop, skin: { ...coop.skin, decor: 'matrix' } }} />
          </div>
          <p className="mxd__caption">Recompilation…</p>
        </div>
      )}
      {step === 'welcome' && (
        <div className="mxd__welcome">
          <p className="mxd__big">🪄</p>
          <h2>Bienvenue de l’autre côté.</h2>
          <p>Tu n’es plus un joueur. Tu es un Créateur.</p>
          <ul>
            <li>🧪 Le mode Créateur : ta ferme en bac à sable, avec sa console</li>
            <li>🐣 L’atelier : crée une poule qui existera pour tous les joueurs</li>
            <li>🟩 Le décor « La Matrice » et le titre « Créateur »</li>
          </ul>
          <p className="mxd__sign">— Théo, le fermier</p>
          <button type="button" className="big big--play" onClick={close}>
            Prendre la baguette
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}

/* ---------- After: the memory, the wand ---------- */

/** « Ma première ferme »: the farm before the red pill, frozen. */
export function MemoryCard({ coop }) {
  const memory = coop.matrix?.memory
  if (!memory) return null
  const past = { ...rules.freshCoop(memory.at), buildings: memory.buildings, farm: memory.farm ?? undefined, lifetime: memory.lifetime, equipped: memory.equipped ?? [], hens: Object.fromEntries(memory.hens.map((h) => [h, 1])), skin: { ...rules.freshCoop(memory.at).skin, decor: memory.decor } }
  if (!past.farm) delete past.farm
  return (
    <section className="card mx-memory">
      <h2>🖼️ Ma première ferme</h2>
      <p className="muted">Avant la pilule rouge, le {dateFr(memory.at)}. On la regarde, on ne la rejoue pas.</p>
      <div className="mx-memory__farm" aria-hidden="true">
        <IsoFarm coop={past} />
      </div>
      <dl>
        <div>
          <dt>Œufs pondus</dt>
          <dd>{eggs(memory.lifetime)}</dd>
        </div>
        <div>
          <dt>Déménagements</dt>
          <dd>{memory.moves}</dd>
        </div>
        <div>
          <dt>Poules spéciales</dt>
          <dd>{memory.hens.length}</dd>
        </div>
        <div>
          <dt>Trophées</dt>
          <dd>
            {memory.trophies} · platine {memory.platinum}
          </dd>
        </div>
        <div>
          <dt>Temps passé</dt>
          <dd>{duration(memory.played)}</dd>
        </div>
      </dl>
    </section>
  )
}

/** The wand: the Creator mode and the workshop (one creation, checked by Théo). */
export function WandPanel({ coop }) {
  const { enter, mine, load } = useCoop(useShallow((s) => ({ enter: s.enterCreator, mine: s.myCreation, load: s.loadCreation })))
  const [form, setForm] = useState(false)
  useEffect(() => {
    if (coop.matrix?.wand) load()
  }, [coop.matrix?.wand, load])
  if (!coop.matrix?.wand) return null
  return (
    <section className="card mx-wand">
      <h2>🪄 Baguette du Créateur</h2>
      <p className="muted">Depuis le {dateFr(coop.matrix.wand)}.</p>
      <button type="button" className="big big--play" onClick={enter}>
        🧪 Entrer dans le mode Créateur
      </button>
      <small className="muted">Une copie de ta ferme, hors classement : la console y règle tout. Ta vraie ferme ne bouge pas.</small>
      <h3>🐣 L’atelier</h3>
      {mine ? (
        <p>
          {mine.emoji} <b>{mine.name}</b> ·{' '}
          {mine.status === 'accepted' ? 'acceptée par Théo, elle arrive bientôt dans le jeu !' : mine.status === 'refused' ? 'refusée par Théo.' : 'en attente de Théo.'}
        </p>
      ) : (
        <>
          <p className="muted">Crée une poule qui existera pour tous les joueurs, avec ton pseudo sur sa fiche. Une seule fois, validée par Théo.</p>
          <button type="button" className="coop-buy" onClick={() => setForm(true)}>
            Créer ma poule
          </button>
        </>
      )}
      {form && <Workshop onClose={() => setForm(false)} />}
    </section>
  )
}

function Workshop({ onClose }) {
  const send = useCoop((s) => s.submitCreation)
  const [entry, setEntry] = useState({ name: '', emoji: CREATION.emojis[0], color: CREATION.colors[3], bonus: CREATION.bonuses[0].id, motto: '' })
  const [state, setState] = useState('edit')
  const checked = M.creationOf(entry)
  const set = (patch) => setEntry((e) => ({ ...e, ...patch }))
  return (
    <Dialog
      title="🐣 L’atelier du Créateur"
      onClose={onClose}
      actions={
        <button
          type="button"
          className="big big--play"
          disabled={!checked || state === 'sending'}
          onClick={async () => {
            setState('sending')
            const ok = await send(checked)
            if (ok) onClose()
            else setState('error')
          }}
        >
          {state === 'sending' ? 'Envoi…' : 'Envoyer à Théo'}
        </button>
      }
    >
      <div className="mx-workshop">
        <div className="mx-workshop__preview" style={{ '--c': entry.color }}>
          <span aria-hidden="true">{entry.emoji}</span>
          <b>{entry.name || 'Ta poule'}</b>
          <small>{CREATION.bonuses.find((b) => b.id === entry.bonus).label}</small>
          {entry.motto && <i>« {entry.motto} »</i>}
        </div>
        <label>
          Nom ({CREATION.name} caractères)
          <input value={entry.name} maxLength={CREATION.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <fieldset>
          <legend>Emoji</legend>
          <div className="mx-workshop__grid">
            {CREATION.emojis.map((e) => (
              <button key={e} type="button" className={entry.emoji === e ? 'is-on' : undefined} onClick={() => set({ emoji: e })}>
                {e}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Couleur</legend>
          <div className="mx-workshop__grid">
            {CREATION.colors.map((c) => (
              <button key={c} type="button" aria-label={c} className={`mx-workshop__swatch${entry.color === c ? ' is-on' : ''}`} style={{ background: c }} onClick={() => set({ color: c })} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Bonus</legend>
          {CREATION.bonuses.map((b) => (
            <label key={b.id} className="mx-workshop__radio">
              <input type="radio" name="bonus" checked={entry.bonus === b.id} onChange={() => set({ bonus: b.id })} />
              {b.label}
            </label>
          ))}
        </fieldset>
        <label>
          Devise ({CREATION.motto} caractères)
          <input value={entry.motto} maxLength={CREATION.motto} onChange={(e) => set({ motto: e.target.value })} />
        </label>
        {state === 'error' && <p className="mx__warn">L’envoi n’a pas marché. Vérifie que tu es connecté avec un pseudo, puis réessaie.</p>}
      </div>
    </Dialog>
  )
}

/** The Creator's console, floating over the sandbox farm. */
export function CreatorConsole() {
  const { creator, coop, set, exit } = useCoop(useShallow((s) => ({ creator: s.creator, coop: s.coop, set: s.creatorSet, exit: s.exitCreator })))
  const [open, setOpen] = useState(true)
  if (!creator || !coop) return null
  const decors = COOP_SKINS.filter((s) => s.kind === 'decor')
  const log = (v) => Math.round(Math.log10(v) * 10) / 10
  return createPortal(
    <div className={`mx-console${open ? '' : ' is-folded'}`} role="region" aria-label="Console du Créateur">
      <div className="mx-console__head">
        <b>&gt; console_du_createur</b>
        <button type="button" onClick={() => setOpen((o) => !o)}>
          {open ? '▾' : '▸'}
        </button>
        <button type="button" onClick={exit}>
          Quitter
        </button>
      </div>
      {open && (
        <div className="mx-console__body">
          <label>
            production × {eggs(creator.prod)}
            <input type="range" min="0" max={Math.log10(CONSOLE.prod.max)} step="0.1" value={log(creator.prod)} onChange={(e) => set({ prod: 10 ** Number(e.target.value) })} />
          </label>
          <label>
            œufs dorés × {Math.round(creator.golden)}
            <input type="range" min={CONSOLE.golden.min} max={CONSOLE.golden.max} step="1" value={creator.golden} onChange={(e) => set({ golden: Number(e.target.value) })} />
          </label>
          <label>
            œufs = {eggs(coop.eggs)}
            <input type="range" min="0" max={Math.log10(CONSOLE.eggs.max)} step="1" value={Math.round(Math.log10(Math.max(1, coop.eggs)))} onChange={(e) => set({ eggs: 10 ** Number(e.target.value) })} />
          </label>
          <label>
            décor
            <select value={coop.skin.decor} onChange={(e) => set({ decor: e.target.value })}>
              {decors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => set({ hens: true })}>
            spawn(toutes_les_poules) · {SPECIAL_HENS.length}
          </button>
          <small>Bac à sable : rien n’est envoyé sur ton compte ni aux classements.</small>
        </div>
      )}
    </div>,
    document.body,
  )
}

/** Test page only: buttons for the pill, each glitch stage and the end. Nothing is saved. */
export function MatrixTestBar() {
  const s = useCoop(useShallow((st) => ({ simulating: st.simulating, pill: st.simulatePill, stage: st.simulateStage })))
  if (!TEST_PAGE || s.simulating) return null
  return (
    <div className="legend-test mx-test">
      <button type="button" onClick={s.pill}>
        🧪 Simuler la pilule
      </button>
      {STAGES.map((st, i) => (
        <button key={st.id} type="button" onClick={() => s.stage(i + 1)} title={st.label}>
          {i + 1 === STAGES.length ? '🪄' : `P${i + 1}`}
        </button>
      ))}
    </div>
  )
}

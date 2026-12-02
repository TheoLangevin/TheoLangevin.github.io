import { readAdventure, skillById } from '../game/progress.js'
import { createSaver } from '../game/saver.js'
import { h } from '../ui/dom.js'
import { BASSE_COUR } from './basseCour.js'
import { cameraAt, pickScale } from './camera.js'
import { createHud } from './hud.js'
import { createRenderer } from './render.js'
import { createSim } from './sim.js'
import { TILE, createTileMap } from './tileMap.js'
import { zoneLayer } from './tiles.js'

/** Seconds between two drawings: 30 images a second is plenty for pixel art and spares the battery. */
const FRAME = 1 / 30
/** Seconds between two automatic saves while something changes. */
const SAVE_EVERY = 8

const LEVEL_WORDS = [
  'Ta crête n’a jamais été aussi droite.',
  'Les vers de terre tremblent à ton passage.',
  'Ton bec brille d’une lueur nouvelle.',
  'Le Grand Coq Céleste t’adresse un clin d’œil.',
  'Quelque part, un renard a des frissons.',
]

/**
 * The Basse-cour, played solo: the simulation (sim.js), drawn by render.js,
 * with the HUD (hud.js) on top. `hen` is the saved hen (nom, couleur, xp,
 * graines, aventure). `onSave(snapshot)` writes progress to the account and
 * returns a promise; `onLeave(snapshot)` goes back to the hen screen.
 * Call start() once the element is in the page, dispose() when done.
 */
export function createGame({ hen, onSave, onLeave }) {
  const map = createTileMap(BASSE_COUR)
  const sim = createSim({ map, hen, adventure: readAdventure(hen.aventure) })
  const draw = createRenderer({ map, layers: [zoneLayer(map, 0), zoneLayer(map, 1)], plumage: hen.couleur })
  const saver = createSaver(onSave)
  saver.alreadySaved(sim.snapshot())
  const finePointer = globalThis.matchMedia?.('(pointer: fine)').matches ?? false

  const leave = () => {
    saver.save(sim.snapshot())
    onLeave(sim.snapshot())
  }
  const hud = createHud({ sim, finePointer, onLeave: leave })
  const canvas = h('canvas', {
    class: 'world-canvas',
    role: 'img',
    'aria-label': `${map.zone.name}. ${finePointer ? 'Clique' : 'Touche'} le sol pour déplacer ta poule.`,
  })
  const ctx = canvas.getContext('2d')
  const element = h('div', { class: 'world' }, canvas, hud.element)

  let ratio = 1
  let scale = 2
  let offset = { x: 0, y: 0 }
  let marker = null
  let floats = []
  let clock = 0
  let raf = 0
  let last = 0
  let pending = 0
  let lastSave = 0

  function resize() {
    ratio = globalThis.devicePixelRatio || 1
    canvas.width = Math.max(1, Math.round(element.clientWidth * ratio))
    canvas.height = Math.max(1, Math.round(element.clientHeight * ratio))
    scale = pickScale(element.clientWidth, element.clientHeight, ratio)
    ctx.imageSmoothingEnabled = false
    render()
  }

  function render() {
    const w = sim.state.hen.walker.state
    const camera = cameraAt(
      w.x * TILE,
      w.y * TILE,
      canvas.width / scale,
      canvas.height / scale,
      map.width * TILE,
      map.height * TILE,
    )
    offset = { x: Math.round(camera.x * scale), y: Math.round(camera.y * scale) }
    floats = floats.filter((f) => clock - f.at < 1)
    draw(
      ctx,
      { scale, ratio, offset, width: canvas.width, height: canvas.height },
      { state: sim.state, clock, floats, marker, fainted: sim.fainted() },
    )
    hud.update()
  }

  function handle(event) {
    switch (event.type) {
      case 'flottant':
        floats.push({ ...event, at: clock })
        break
      case 'marqueur':
        marker = { ...event, at: clock }
        if (event.genre !== 'non') hud.hideHint()
        break
      case 'niveau': {
        const unlocked = ['oeuf', 'ailes', 'cocorico'].map(skillById).find((s) => s.niveau === event.niveau)
        hud.announce(
          `Niveau ${event.niveau} !`,
          unlocked ? `Nouvelle compétence : ${unlocked.nom} !` : LEVEL_WORDS[event.niveau % LEVEL_WORDS.length],
        )
        saver.save(sim.snapshot())
        break
      }
      case 'dialogue':
        hud.showQuestDialog(true)
        break
      case 'quete-prete':
        hud.say('Quête accomplie ! Va voir Archibald près du poulailler.')
        break
      case 'quete-finie':
        hud.announce(
          'Quête accomplie !',
          event.titre ? `Nouveau titre : ${event.titre}` : 'Archibald est fier de toi. À sa façon.',
        )
        saver.save(sim.snapshot())
        break
      case 'goupil-vaincu':
        hud.announce('Goupil le Fourbe est vaincu !', 'Il s’enfuit en jurant qu’il reviendra. Il reviendra.')
        break
      case 'evanouie':
        hud.closeDialog()
        hud.announce('Tu t’évanouis…', 'Dans un nuage de plumes. Réveil au poulailler.')
        break
      case 'aggro':
        if (event.id === 'goupil') hud.say('Goupil le Fourbe t’a repérée ! Fuis ou combats !')
        break
      case 'plume':
        if (event.trouvees === sim.state.feathers.length) {
          hud.announce('Toutes les plumes dorées !', 'Le Grand Coq Céleste serait fier.')
        }
        saver.save(sim.snapshot())
        break
    }
  }

  function onPointerDown(event) {
    if (!event.isPrimary || event.button > 0) return
    event.preventDefault()
    hud.closeDialog()
    const box = canvas.getBoundingClientRect()
    const x = ((event.clientX - box.left) * ratio + offset.x) / scale / TILE
    const y = ((event.clientY - box.top) * ratio + offset.y) / scale / TILE
    sim.tap({ x, y })
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    // Walking follows the clock, even when the page draws slowly (up to half a second at once).
    const dt = Math.min(0.5, (now - last) / 1000)
    last = now
    clock += dt
    sim.update(dt)
    for (const event of sim.drainEvents()) handle(event)
    if (clock - lastSave > SAVE_EVERY) {
      lastSave = clock
      saver.save(sim.snapshot())
    }
    pending += dt
    if (pending < FRAME - 0.004) return
    pending = 0
    render()
  }

  function play() {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function pause() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  const onVisibility = () => {
    if (document.hidden) {
      pause()
      saver.save(sim.snapshot())
    } else play()
  }
  const resizeObserver = new ResizeObserver(resize)

  // Local demo only (/poulaterre/?demo on localhost): a handle for automated play tests.
  const local = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)
  if (local && new URLSearchParams(globalThis.location.search).has('demo')) {
    globalThis.__poulaterre = {
      sim,
      toScreen: (x, y) => ({
        x: (x * TILE * scale - offset.x) / ratio,
        y: (y * TILE * scale - offset.y) / ratio,
      }),
    }
  }

  return {
    element,

    start() {
      document.body.classList.add('in-world')
      canvas.addEventListener('pointerdown', onPointerDown)
      document.addEventListener('visibilitychange', onVisibility)
      resizeObserver.observe(element)
      resize()
      hud.announce(map.zone.name, map.zone.subtitle)
      document.fonts?.load(`600 13px "Pixelify Sans"`).then(render, () => {})
      play()
    },

    dispose() {
      pause()
      hud.dispose()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('visibilitychange', onVisibility)
      document.body.classList.remove('in-world')
    },
  }
}

import { readAdventure, skillById } from '../game/progress.js'
import { CHAPTERS } from '../game/quests.js'
import { createSaver } from '../game/saver.js'
import { h } from '../ui/dom.js'
import { cameraAt, pickScale } from './camera.js'
import { createHud } from './hud.js'
import { createRenderer } from './render.js'
import { createSim } from './sim.js'
import { TILE, createTileMap, tilesOf } from './tileMap.js'
import { zoneLayer } from './tiles.js'
import { exitOpen, zoneById } from './zones.js'

/** Seconds between two drawings: 30 images a second is plenty for pixel art and spares the battery. */
const FRAME = 1 / 30
/** Seconds between two automatic saves while something changes. */
const SAVE_EVERY = 8
/** CSS pixels the HUD covers at the top and the bottom: the camera may go that far past the map's edges, so nothing hides under it. */
const HUD_TOP = 150
const HUD_BOTTOM = 96

const LEVEL_WORDS = [
  'Ta crête n’a jamais été aussi droite.',
  'Les vers de terre tremblent à ton passage.',
  'Ton bec brille d’une lueur nouvelle.',
  'Le Grand Coq Céleste t’adresse un clin d’œil.',
  'Quelque part, un renard a des frissons.',
]

const VICTORIES = {
  goupil: ['Goupil le Fourbe est vaincu !', 'Il s’enfuit en jurant qu’il reviendra. Il reviendra.'],
  corbak: ['Corbak le Noir est vaincu !', 'Il lâche une clé rouillée et s’envole en croassant des injures.'],
}

/**
 * The world, played solo: one zone at a time (zones.js), simulated by sim.js,
 * drawn by render.js, with the HUD (hud.js) on top. `hen` is the saved hen
 * (nom, couleur, xp, graines, aventure). `onSave(snapshot)` writes progress
 * to the account and returns a promise; `onLeave(snapshot)` goes back to the
 * hen screen. Call start() once the element is in the page, dispose() when done.
 */
export function createGame({ hen, onSave, onLeave }) {
  /** A zone with its map, painted layers, drawing and simulation. */
  function buildWorld(adventure, xp, graines) {
    const zone = zoneById(adventure.zone)
    const map = createTileMap(zone)
    const sim = createSim({
      map,
      hen: { nom: hen.nom, xp, graines },
      adventure: { ...adventure, zone: zone.id },
      canLeave: (char, current) => exitOpen(zone.id, char, current),
    })
    const draw = createRenderer({ layers: [zoneLayer(map, 0), zoneLayer(map, 1)], plumage: hen.couleur })
    return { zone, map, sim, draw }
  }

  let world = buildWorld(readAdventure(hen.aventure), hen.xp, hen.graines)
  const saver = createSaver(onSave)
  saver.alreadySaved(world.sim.snapshot())
  const finePointer = globalThis.matchMedia?.('(pointer: fine)').matches ?? false

  const leave = () => {
    saver.save(world.sim.snapshot())
    onLeave(world.sim.snapshot())
  }
  const hud = createHud({ getSim: () => world.sim, finePointer, onLeave: leave })
  const canvas = h('canvas', {
    class: 'world-canvas',
    role: 'img',
    'aria-label': `${finePointer ? 'Clique' : 'Touche'} le sol pour déplacer ta poule.`,
  })
  const ctx = canvas.getContext('2d')
  const curtain = h('div', { class: 'world-curtain', 'aria-hidden': 'true' })
  const element = h('div', { class: 'world' }, canvas, hud.element, curtain)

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
  let travelling = false

  function resize() {
    ratio = globalThis.devicePixelRatio || 1
    canvas.width = Math.max(1, Math.round(element.clientWidth * ratio))
    canvas.height = Math.max(1, Math.round(element.clientHeight * ratio))
    scale = pickScale(element.clientWidth, element.clientHeight, ratio)
    ctx.imageSmoothingEnabled = false
    render()
  }

  function render() {
    const { map, sim, draw, zone } = world
    const w = sim.state.hen.walker.state
    const top = (HUD_TOP * ratio) / scale
    const bottom = (HUD_BOTTOM * ratio) / scale
    const camera = cameraAt(
      w.x * TILE,
      w.y * TILE + top,
      canvas.width / scale,
      canvas.height / scale,
      map.width * TILE,
      map.height * TILE + top + bottom,
    )
    offset = { x: Math.round(camera.x * scale), y: Math.round((camera.y - top) * scale) }
    floats = floats.filter((f) => clock - f.at < 1)
    const exitsOpen = Object.fromEntries(
      Object.keys(zone.exits ?? {}).map((char) => [char, exitOpen(zone.id, char, sim.state.adventure).ok]),
    )
    draw(
      ctx,
      { scale, ratio, offset, width: canvas.width, height: canvas.height },
      { state: sim.state, clock, floats, marker, fainted: sim.fainted(), exitsOpen },
    )
    hud.update()
  }

  /** The zone's title; the first time, its chapter card. */
  function announceZone() {
    const { zone, sim } = world
    const chapter = CHAPTERS[zone.id]
    if (chapter && !sim.state.adventure.zonesVues.includes(zone.id)) {
      hud.announce(chapter.numero, chapter.titre)
      sim.markSeen()
    } else {
      hud.announce(zone.name, zone.subtitle)
    }
    canvas.setAttribute('aria-label', `${zone.name}. ${finePointer ? 'Clique' : 'Touche'} le sol pour te déplacer.`)
  }

  /** Walks out of this zone into another, arriving at the tile that faces where the hen came from. */
  function travel(to) {
    if (travelling) return
    travelling = true
    const from = world.zone.id
    const snapshot = world.sim.snapshot()
    const target = zoneById(to)
    const arrival = tilesOf(target, target.arrivals?.[from] ?? 's')[0] ?? null
    const adventure = { ...readAdventure(snapshot.aventure), zone: target.id, pos: arrival }
    curtain.classList.add('closed')
    setTimeout(() => {
      hud.closeDialog()
      world = buildWorld(adventure, snapshot.xp, snapshot.graines)
      marker = null
      floats = []
      announceZone()
      saver.save(world.sim.snapshot())
      render()
      curtain.classList.remove('closed')
      travelling = false
    }, 350)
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
        saver.save(world.sim.snapshot())
        break
      }
      case 'dialogue':
        hud.showQuestDialog(event.qui)
        break
      case 'page':
        hud.showPage(event.numero, event.texte)
        saver.save(world.sim.snapshot())
        break
      case 'quete-prete':
        hud.say('Quête accomplie ! Va chercher ta récompense.')
        break
      case 'quete-finie':
        hud.announce(
          'Quête accomplie !',
          event.titre ? `Nouveau titre : ${event.titre}` : 'Les anciens sont fiers de toi. À leur façon.',
        )
        saver.save(world.sim.snapshot())
        break
      case 'chef-vaincu':
        if (VICTORIES[event.kind]) hud.announce(...VICTORIES[event.kind])
        saver.save(world.sim.snapshot())
        break
      case 'evanouie':
        hud.closeDialog()
        hud.announce('Tu t’évanouis…', 'Dans un nuage de plumes. Réveil un peu plus loin.')
        break
      case 'aggro':
        if (event.kind === 'goupil') hud.say('Goupil le Fourbe t’a repérée ! Fuis ou combats !')
        if (event.kind === 'corbak') hud.say('Corbak le Noir fond sur toi en croassant !')
        break
      case 'plume':
        if (event.trouvees === 6) hud.announce('Toutes les plumes dorées !', 'Le Grand Coq Céleste serait fier.')
        saver.save(world.sim.snapshot())
        break
      case 'lieu':
        if (event.id === 'coeur') hud.say('Te voici au cœur du labyrinthe, face au Grand Épouvantail.')
        break
      case 'batiment': {
        const building = Object.values(world.zone.buildings ?? {}).find((b) => b.id === event.id)
        const after = world.sim.state.adventure.titre === 'Briseuse de Corbeaux'
        if (building) hud.say(after && building.texteApres ? building.texteApres : building.texte)
        break
      }
      case 'sortie-fermee':
        hud.say(event.raison)
        break
      case 'sortie':
        travel(event.vers)
        break
    }
  }

  function onPointerDown(event) {
    if (!event.isPrimary || event.button > 0 || travelling) return
    event.preventDefault()
    hud.closeDialog()
    const box = canvas.getBoundingClientRect()
    const x = ((event.clientX - box.left) * ratio + offset.x) / scale / TILE
    const y = ((event.clientY - box.top) * ratio + offset.y) / scale / TILE
    world.sim.tap({ x, y })
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    // Walking follows the clock, even when the page draws slowly (up to half a second at once).
    const dt = Math.min(0.5, (now - last) / 1000)
    last = now
    clock += dt
    // The world waits while the player reads a dialogue or a page of the grimoire.
    if (!hud.isReading()) {
      const { sim } = world
      sim.update(dt)
      for (const event of sim.drainEvents()) handle(event)
    }
    if (clock - lastSave > SAVE_EVERY) {
      lastSave = clock
      saver.save(world.sim.snapshot())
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
      saver.save(world.sim.snapshot())
    } else play()
  }
  const resizeObserver = new ResizeObserver(resize)

  // Local demo only (/poulaterre/?demo on localhost): a handle for automated play tests.
  const local = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)
  if (local && new URLSearchParams(globalThis.location.search).has('demo')) {
    globalThis.__poulaterre = {
      get sim() {
        return world.sim
      },
      get zone() {
        return world.zone.id
      },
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
      announceZone()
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

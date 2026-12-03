import { SKILLS, readAdventure } from '../game/progress.js'
import { chickKind } from '../game/nest.js'
import { CHAPTERS, PEOPLE } from '../game/quests.js'
import { createSaver } from '../game/saver.js'
import { h } from '../ui/dom.js'
import { cameraAt, pickScale } from './camera.js'
import { createHud } from './hud.js'
import { createPresence } from './presence.js'
import { createRenderer } from './render.js'
import { HEN, createSim } from './sim.js'
import { TILE, createTileMap, tilesOf } from './tileMap.js'
import { zoneLayer } from './tiles.js'
import { exitOpen, zoneById } from './zones.js'

/** Seconds between two drawings: 30 images a second is plenty for pixel art and spares the battery. */
const FRAME = 1 / 30
/** Seconds between two automatic saves while something changes. */
const SAVE_EVERY = 8
/** Milliseconds between two messages about where the hen walks (others recompute the way between). */
const SEND_EVERY = 1000
/** Seconds without a tap before the hen leaves the zone's presence (a phone left on the table costs nothing). */
const IDLE = 5 * 60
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
  fouine: ['Dame Fouine est vaincue !', 'Elle lâche la moitié d’un grain doré et file dans un nuage de farine.'],
  grandduc: ['Le Grand-Duc est vaincu !', 'Il lâche quelque chose de doré et disparaît dans la nuit en hululant.'],
  brutus: ['Brutus est vaincu !', 'Il se roule sur le dos et réclame des caresses. Le livre de recettes est à toi.'],
}

const AGGRO = {
  goupil: 'Goupil le Fourbe t’a repérée ! Fuis ou combats !',
  corbak: 'Corbak le Noir fond sur toi en croassant !',
  fouine: 'Dame Fouine retrousse ses babines farineuses. En garde !',
  grandduc: 'Le Grand-Duc ouvre ses yeux orange. Il t’a vue.',
  brutus: 'Brutus se lève. Il est long. Très long. Et il n’a pas l’air content.',
}

const PLACES = {
  coeur: 'Te voici au cœur du labyrinthe, face au Grand Épouvantail.',
  sommet: 'Le sommet du Silo. La lune passe par la lucarne. Ça sent la farine… et la fouine.',
  nid: 'Le vieux chêne du Grand-Duc. Des plumes partout, des boutons, des cuillères… et une odeur de souris pas fraîche.',
  cuisine: 'La cuisine du Fermier. Ça sent la soupe, le vieux pain… et le complot.',
  livre: 'Le livre de recettes du Fermier, posé sur un tonneau. Page 47 : « Poule au pot ». Brr.',
}

/**
 * The world, played solo: one zone at a time (zones.js), simulated by sim.js,
 * drawn by render.js, with the HUD (hud.js) on top. `hen` is the saved hen
 * (nom, couleur, xp, graines, aventure). `onSave(snapshot)` writes progress
 * to the account and returns a promise; `onLeave(snapshot)` goes back to the
 * hen screen. `online` ({ join(zone, onChange), serverTime() }, or null) shows
 * the other hens of the zone, live: the player's own hen is sent as a route
 * (where she stands, where she goes), at most once a second. Call start()
 * once the element is in the page, dispose() when done.
 */
export function createGame({ hen, onSave, onLeave, online = null }) {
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
    const draw = createRenderer({ layers: [zoneLayer(map, 0), zoneLayer(map, 1)], plumage: hen.couleur, map })
    return { zone, map, sim, draw }
  }

  let world = buildWorld(readAdventure(hen.aventure), hen.xp, hen.graines)
  let presence = createPresence({ map: world.map, speed: HEN.vitesse })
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

  // ---- The other hens ------------------------------------------------------------

  let link = null // { zone, handle } while the hen is in the zone's presence
  let joining = false
  let lastSent = { at: -1e9, gx: NaN, gy: NaN, moving: false }
  let lastTapAt = 0
  let known = new Set()

  function connect() {
    if (!online || link || joining || document.hidden) return
    const zone = world.zone.id
    joining = true
    online
      .join(zone, (presents) => {
        if (world.zone.id !== zone) return
        presence.hear(presents)
        // Say hello to newcomers.
        const now = new Set(presents.keys())
        for (const uid of now) if (!known.has(uid) && presents.get(uid)?.nom) hud.say(`${presents.get(uid).nom} arrive par ici !`)
        known = now
      })
      .then((handle) => {
        joining = false
        if (world.zone.id !== zone || document.hidden) return handle.leave().catch(() => {})
        link = { zone, handle }
        lastSent = { at: -1e9, gx: NaN, gy: NaN, moving: false }
      })
      .catch((error) => {
        joining = false
        online = null // rules not published, offline…: play alone, quietly
        console.warn('Poulaterre : les autres poules ne sont pas joignables.', error)
      })
  }

  function disconnect() {
    if (link) link.handle.leave().catch(() => {})
    link = null
    known = new Set()
    presence.hear(new Map())
  }

  /** Sends where the hen walks, when it changed and at most once a second. */
  function shareRoute() {
    if (!link) return
    const w = world.sim.state.hen.walker.state
    const goal = w.moving && w.goal ? w.goal : { x: w.x, y: w.y }
    const changed = !(Math.hypot(goal.x - lastSent.gx, goal.y - lastSent.gy) < 0.5) || (lastSent.moving && !w.moving)
    const at = performance.now()
    if (!changed || at - lastSent.at < SEND_EVERY) return
    lastSent = { at, gx: goal.x, gy: goal.y, moving: w.moving }
    const round = (n) => Math.round(n * 100) / 100
    const { adventure } = world.sim.state
    link.handle
      .send({
        nom: hen.nom,
        couleur: hen.couleur,
        niveau: world.sim.state.hen.niveau,
        titre: adventure.titre ?? '',
        x: round(w.x),
        y: round(w.y),
        gx: round(goal.x),
        gy: round(goal.y),
      })
      .catch((error) => console.warn('Poulaterre : position non envoyée.', error))
  }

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
    const others = link ? presence.at(online.serverTime()) : []
    draw(
      ctx,
      { scale, ratio, offset, width: canvas.width, height: canvas.height },
      { state: sim.state, clock, floats, marker, fainted: sim.fainted(), exitsOpen, others },
    )
    hud.setOnline(others.length)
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
    disconnect()
    setTimeout(() => {
      hud.closeDialog()
      world = buildWorld(adventure, snapshot.xp, snapshot.graines)
      presence = createPresence({ map: world.map, speed: HEN.vitesse })
      connect()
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
        const unlocked = SKILLS.find((s) => s.niveau === event.niveau)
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
      case 'note':
      case 'almanach':
      case 'lettre':
        hud.showReading(event.type, event.numero, event.texte)
        saver.save(world.sim.snapshot())
        break
      case 'levier':
        hud.say(event.restants ? `Clac ! Encore ${event.restants} levier${event.restants > 1 ? 's' : ''} à tirer.` : 'Clac !')
        saver.save(world.sim.snapshot())
        break
      case 'grilles':
        hud.announce('Une grille se lève !', 'Dans un long grincement, le chemin de l’échelle s’ouvre.')
        break
      case 'plongeon':
        hud.say(
          event.kind === 'brutus'
            ? 'Brutus gronde et baisse la tête… Écarte-toi de la ligne rouge !'
            : 'Le Grand-Duc prend son envol… Écarte-toi de son ombre !',
        )
        break
      case 'atterrissage':
        if (!event.touche) hud.say(event.kind === 'brutus' ? 'Il fonce dans le vide ! Frappe-le !' : 'Raté ! Frappe pendant qu’il est au sol !')
        break
      case 'attrapee':
        hud.say('Le Fermier t’a vue ! « Encore une poule ! » Il te repose dehors, devant la porte.')
        break
      case 'rage':
        if (event.kind === 'fouine') hud.say('Dame Fouine entre dans une rage farineuse ! Elle frappe plus vite.')
        break
      case 'quete-prete':
        hud.say('Quête accomplie ! Va chercher ta récompense.')
        break
      case 'ponte':
        hud.announce(
          event.pondus > 1 ? `${event.pondus} œufs pondus !` : 'Un œuf pondu !',
          'Ils t’attendent au nid : journal, onglet Nid.',
        )
        saver.save(world.sim.snapshot())
        break
      case 'eclosion':
        hud.announce('Un poussin est né !', `${event.poussin.nom}, ${chickKind(event.poussin.type).nom.toLowerCase()}.`)
        saver.save(world.sim.snapshot())
        break
      case 'couvee':
        saver.save(world.sim.snapshot())
        break
      case 'corvee-prete':
        hud.say(`Corvée du jour accomplie ! Va voir ${PEOPLE[event.qui].nom}.`)
        break
      case 'corvee-finie':
        hud.announce('Corvée accomplie !', 'Reviens demain pour une nouvelle.')
        saver.save(world.sim.snapshot())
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
        if (AGGRO[event.kind]) hud.say(AGGRO[event.kind])
        break
      case 'plume':
        if (event.trouvees === 6) hud.announce('Toutes les plumes dorées !', 'Le Grand Coq Céleste serait fier.')
        saver.save(world.sim.snapshot())
        break
      case 'lieu':
        if (PLACES[event.id]) hud.say(PLACES[event.id])
        break
      case 'batiment': {
        // A building with a door says why the door is shut, if it is.
        const building = Object.values(world.zone.buildings ?? {}).find((b) => b.id === event.id)
        if (!building) break
        const door = building.porte ? exitOpen(world.zone.id, building.porte, world.sim.state.adventure) : { ok: true }
        hud.say(door.ok ? building.texte : door.raison)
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
    lastTapAt = clock
    connect()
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
    world.sim.countTime(dt)
    // The world waits while the player reads a dialogue or a page of the grimoire.
    if (!hud.isReading()) {
      const { sim } = world
      sim.update(dt)
      for (const event of sim.drainEvents()) handle(event)
    }
    if (link && clock - lastTapAt > IDLE) disconnect()
    shareRoute()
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
      disconnect()
      saver.save(world.sim.snapshot())
    } else {
      play()
      if (clock - lastTapAt <= IDLE) connect()
    }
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
      get others() {
        return link ? presence.at(online.serverTime()) : []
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
      connect()
    },

    dispose() {
      pause()
      disconnect()
      hud.dispose()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('visibilitychange', onVisibility)
      document.body.classList.remove('in-world')
    },
  }
}

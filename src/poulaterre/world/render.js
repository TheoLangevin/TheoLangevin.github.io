import {
  ALMANAC,
  ALMANAC_PALETTE,
  BAT,
  BAT_FLAP,
  BAT_PALETTE,
  BRUTUS,
  BRUTUS_PALETTE,
  BRUTUS_RUN,
  BUZZARD,
  BUZZARD_FLAP,
  BUZZARD_PALETTE,
  CAT,
  CHICK,
  CHICK_STEP,
  CAT_PALETTE,
  CAT_STEP,
  CORBAK,
  CORBAK_FLAP,
  CORBAK_PALETTE,
  CORN_PALETTE,
  CORN_PILE,
  CROW,
  CROW_FLAP,
  CROW_PALETTE,
  EGG_PALETTE,
  EGG_SPRITE,
  FEATHER,
  FEATHER_PALETTE,
  FERMIER,
  FERMIER_PALETTE,
  FERMIER_STEP,
  FOX,
  FOX_PALETTE,
  FOX_STRIDE,
  FOUINE,
  FOUINE_PALETTE,
  FOUINE_RUN,
  GASTON,
  GASTON_PALETTE,
  GOAT,
  GOAT_PALETTE,
  GOUPIL_PALETTE,
  GRAIN_PALETTE,
  GRAIN_PILE,
  GRANDDUC,
  GRANDDUC_FLY,
  GRANDDUC_PALETTE,
  GRILLE,
  GRILLE_PALETTE,
  LETTER,
  LETTER_PALETTE,
  LEVER,
  LEVER_DONE_PALETTE,
  LEVER_PALETTE,
  MISTIGRI,
  MISTIGRI_PALETTE,
  MOUSE,
  MOUSE_PALETTE,
  MOUSE_STEP,
  NOTE,
  NOTE_PALETTE,
  OWL,
  OWL_FLAP,
  OWL_PALETTE,
  PAGE,
  PAGE_PALETTE,
  PEPIN,
  PEPIN_PALETTE,
  PINTADE,
  PINTADE_PALETTE,
  RAT,
  RAT_PALETTE,
  RAT_STEP,
  ROOSTER,
  ROOSTER_PALETTE,
  SCARECROW,
  SCARECROW_PALETTE,
  SEWER_RAT_PALETTE,
  SPIDER,
  SPIDER_PALETTE,
  SPIDER_STEP,
  WEASEL,
  WEASEL_PALETTE,
  WEASEL_RUN,
  chickPalette,
  flashPalette,
} from '../art/creatures.js'
import { HEN, HEN_STRIDE, henPalette } from '../art/hen.js'
import { spriteImage } from '../art/spriteCache.js'
import { CHICKS } from '../game/nest.js'
import { currentQuest, dailyOf } from '../game/progress.js'
import { PEOPLE, giverOf, receiverOf } from '../game/quests.js'
import { TILE, tilesOf } from './tileMap.js'

/**
 * Draws the simulation (world/sim.js) on the canvas, at a whole-number
 * `scale` (device pixels per sprite pixel). Things stand back to front so the
 * lower one is in front; in a dark zone, a veil of night with holes of light
 * (the hen, lanterns, Gaston) comes next; names, health bars, signs and
 * floating numbers come last, on top of everything.
 */

const INK = '#3a2420'
const FLOAT_COLORS = {
  blanc: '#fff6dc',
  or: '#f4c430',
  degat: '#fff6dc',
  blessure: '#ff6b5b',
  soin: '#7ee081',
  graine: '#f2d27a',
}
const BEYOND = '#1d3b22'

/** Two frames (standing, moving) per kind of creature, and its palette. */
const CREATURE_ART = {
  renard: [FOX, FOX_STRIDE, FOX_PALETTE],
  goupil: [FOX, FOX_STRIDE, GOUPIL_PALETTE],
  rat: [RAT, RAT_STEP, RAT_PALETTE],
  corbeau: [CROW, CROW_FLAP, CROW_PALETTE],
  corbak: [CORBAK, CORBAK_FLAP, CORBAK_PALETTE],
  souris: [MOUSE, MOUSE_STEP, MOUSE_PALETTE],
  'chauve-souris': [BAT, BAT_FLAP, BAT_PALETTE],
  belette: [WEASEL, WEASEL_RUN, WEASEL_PALETTE],
  fouine: [FOUINE, FOUINE_RUN, FOUINE_PALETTE],
  buse: [BUZZARD, BUZZARD_FLAP, BUZZARD_PALETTE],
  chat: [CAT, CAT_STEP, CAT_PALETTE],
  chouette: [OWL, OWL_FLAP, OWL_PALETTE],
  grandduc: [GRANDDUC, GRANDDUC_FLY, GRANDDUC_PALETTE],
  egout: [RAT, RAT_STEP, SEWER_RAT_PALETTE],
  araignee: [SPIDER, SPIDER_STEP, SPIDER_PALETTE],
  brutus: [BRUTUS, BRUTUS_RUN, BRUTUS_PALETTE],
}
const PEOPLE_ART = {
  archibald: [ROOSTER, ROOSTER_PALETTE],
  pintade: [PINTADE, PINTADE_PALETTE],
  epouvantail: [SCARECROW, SCARECROW_PALETTE],
  pepin: [PEPIN, PEPIN_PALETTE],
  gaston: [GASTON, GASTON_PALETTE],
  barnabe: [GOAT, GOAT_PALETTE],
  mistigri: [MISTIGRI, MISTIGRI_PALETTE],
}

/** How far light reaches in a dark zone, in tiles. */
const LIGHT = { hen: 3.4, henLune: 4.4, lanterne: 2.4, gaston: 2.2, explosion: 2.2 }
/** Pitch dark (a floor of the Silo) or moonlight (a night outside): the veil's colour, how far the hen sees, how far labels show. */
const DARKNESS = {
  sombre: { couleur: 'rgba(6, 4, 12, 0.95)', poule: LIGHT.hen, portee: 1 },
  nuit: { couleur: 'rgba(10, 16, 40, 0.72)', poule: LIGHT.henLune, portee: 1.5 },
}
const PILE_ART = { graines: [GRAIN_PILE, GRAIN_PALETTE], mais: [CORN_PILE, CORN_PALETTE] }

export function createRenderer({ layers, plumage, map }) {
  const zone = map.zone
  const background = zone.fond ?? BEYOND
  const lanterns = tilesOf(zone, 'l').map((t) => ({ x: t.x + 0.5, y: t.y + 0.5 }))
  const darkness = zone.sombre ? DARKNESS.sombre : zone.nuit ? DARKNESS.nuit : null
  const veil = darkness ? document.createElement('canvas') : null
  const henFrames = [spriteImage(HEN, henPalette(plumage)), spriteImage(HEN_STRIDE, henPalette(plumage))]
  const creatureFrames = Object.fromEntries(
    Object.entries(CREATURE_ART).map(([key, [a, b, palette]]) => [
      key,
      {
        normal: [spriteImage(a, palette), spriteImage(b, palette)],
        flash: [spriteImage(a, flashPalette(palette)), spriteImage(b, flashPalette(palette))],
      },
    ]),
  )
  const peopleImages = Object.fromEntries(
    Object.entries(PEOPLE_ART).map(([id, [sprite, palette]]) => [id, spriteImage(sprite, palette)]),
  )
  const pileImages = Object.fromEntries(
    Object.entries(PILE_ART).map(([id, [sprite, palette]]) => [id, spriteImage(sprite, palette)]),
  )
  const feather = spriteImage(FEATHER, FEATHER_PALETTE)
  const page = spriteImage(PAGE, PAGE_PALETTE)
  const note = spriteImage(NOTE, NOTE_PALETTE)
  const findImages = {
    plume: feather,
    page,
    note,
    almanach: spriteImage(ALMANAC, ALMANAC_PALETTE),
    lettre: spriteImage(LETTER, LETTER_PALETTE),
  }
  const fermierFrames = [spriteImage(FERMIER, FERMIER_PALETTE), spriteImage(FERMIER_STEP, FERMIER_PALETTE)]
  const chickFrames = Object.fromEntries(
    CHICKS.map((kind) => [kind.id, [spriteImage(CHICK, chickPalette(kind.couleurs)), spriteImage(CHICK_STEP, chickPalette(kind.couleurs))]]),
  )
  const egg = spriteImage(EGG_SPRITE, EGG_PALETTE)
  const lever = [spriteImage(LEVER, LEVER_PALETTE), spriteImage(LEVER, LEVER_DONE_PALETTE)]
  const grille = spriteImage(GRILLE, GRILLE_PALETTE)

  /** Frames of other hens, by plumage. */
  const plumageFrames = new Map()
  const framesOf = (couleur) => {
    if (!plumageFrames.has(couleur)) {
      plumageFrames.set(couleur, [spriteImage(HEN, henPalette(couleur)), spriteImage(HEN_STRIDE, henPalette(couleur))])
    }
    return plumageFrames.get(couleur)
  }

  return function draw(ctx, view, scene) {
    const { scale, ratio, offset } = view
    const { state, clock, floats, marker, fainted, exitsOpen, others = [] } = scene
    const time = state.time

    /** World (tile units) → device pixels. */
    const at = (x, y) => ({ x: Math.round(x * TILE * scale) - offset.x, y: Math.round(y * TILE * scale) - offset.y })

    /** A sprite standing on its feet at (x, y) tile units. */
    function stand(image, x, y, { facing = 1, lift = 0, dx = 0, alpha = 1 } = {}) {
      const feet = at(x, y)
      const width = image.width * scale
      const height = image.height * scale
      const left = feet.x - width / 2 + dx * scale * facing
      const top = feet.y - height - lift * scale
      ctx.globalAlpha = alpha
      if (facing < 0) {
        ctx.save()
        ctx.translate(left + width, top)
        ctx.scale(-1, 1)
        ctx.drawImage(image, 0, 0, width, height)
        ctx.restore()
      } else {
        ctx.drawImage(image, left, top, width, height)
      }
      ctx.globalAlpha = 1
      return { x: feet.x, top }
    }

    function shadow(x, y, width) {
      const feet = at(x, y)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
      ctx.fillRect(feet.x - (width / 2) * scale, feet.y - scale, width * scale, 2 * scale)
    }

    function label(text, x, y, color = '#fff6dc', size = 13) {
      ctx.font = `600 ${Math.round(size * ratio)}px "Pixelify Sans", monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.lineJoin = 'round'
      ctx.lineWidth = Math.max(2, Math.round(3 * ratio))
      ctx.strokeStyle = INK
      ctx.strokeText(text, x, y)
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
    }

    /** The path of the Fermier's lantern light: a wedge from his hand, as wide as he sees. */
    function wedge(target, f) {
      const w = f.walker.state
      const c = at(w.x, w.y - 0.4)
      const r = f.vue * TILE * scale
      const facing = Math.atan2(f.dir.y, f.dir.x)
      const half = ((f.angle / 2) * Math.PI) / 180
      target.beginPath()
      target.moveTo(c.x, c.y)
      target.arc(c.x, c.y, r, facing - half, facing + half)
      target.closePath()
    }

    function bar(x, y, part, color) {
      const width = 14 * scale
      const height = 2 * scale
      ctx.fillStyle = INK
      ctx.fillRect(x - width / 2 - scale, y - scale, width + 2 * scale, height + 2 * scale)
      ctx.fillStyle = '#5a1e1e'
      ctx.fillRect(x - width / 2, y, width, height)
      ctx.fillStyle = color
      ctx.fillRect(x - width / 2, y, Math.max(0, Math.round(width * part)), height)
    }

    // Ground.
    ctx.fillStyle = background
    ctx.fillRect(0, 0, view.width, view.height)
    const layer = layers[Math.floor(clock / 0.7) % 2]
    const sx = Math.max(0, Math.floor(offset.x / scale))
    const sy = Math.max(0, Math.floor(offset.y / scale))
    const sw = Math.min(layer.width - sx, Math.ceil(view.width / scale) + 2)
    const sh = Math.min(layer.height - sy, Math.ceil(view.height / scale) + 2)
    if (sw > 0 && sh > 0) {
      ctx.drawImage(layer, sx, sy, sw, sh, sx * scale - offset.x, sy * scale - offset.y, sw * scale, sh * scale)
    }

    // Things on the ground, back to front.
    const things = []
    for (const p of state.piles) {
      if (time >= p.readyAt) things.push({ y: p.y, draw: () => stand(pileImages[p.spec.sprite], p.x, p.y + 0.15) })
    }
    for (const f of state.finds) {
      if (f.taken) continue
      things.push({
        y: f.y,
        draw: () => {
          const lift = 2 + (Math.floor(clock * 2 + f.x) % 2)
          shadow(f.x, f.y + 0.2, 4)
          const { x, top } = stand(findImages[f.type], f.x, f.y + 0.2, { lift })
          if (Math.floor(clock * 3 + f.y) % 3 === 0) {
            ctx.fillStyle = '#fffbe0'
            ctx.fillRect(x + 3 * scale, top - scale, scale, scale)
            ctx.fillRect(x + 2 * scale, top, 3 * scale, scale)
            ctx.fillRect(x + 3 * scale, top + scale, scale, scale)
          }
        },
      })
    }

    const quest = currentQuest(state.adventure)
    /** [mark, colour] over someone: gold for the story, blue for today's chore. */
    const markFor = (id) => {
      if (quest && state.adventure.etat === 'a-prendre' && giverOf(quest) === id) return ['!', '#f4c430']
      if (quest && state.adventure.etat === 'a-rendre' && receiverOf(quest) === id) return ['?', '#f4c430']
      const daily = dailyOf(state.adventure, id, state.today)
      if (daily?.etat === 'a-prendre') return ['!', '#7ec8ff']
      if (daily?.etat === 'a-rendre') return ['?', '#7ec8ff']
      return null
    }
    for (const l of state.levers) {
      things.push({ y: l.y, draw: () => stand(lever[l.pulled ? 1 : 0], l.x, l.y + 0.35, { facing: l.pulled ? -1 : 1 }) })
    }
    if (!state.grillesOpen) {
      for (const g of state.grilles) things.push({ y: g.y + 0.3, draw: () => stand(grille, g.x, g.y + 0.5) })
    }

    for (const person of state.people) {
      things.push({
        y: person.y,
        draw: () => {
          const still = person.id === 'epouvantail'
          if (person.id === 'gaston') {
            // A soft halo, pulsing.
            const c = at(person.x, person.y)
            ctx.globalAlpha = 0.25 + 0.1 * Math.sin(clock * 3)
            ctx.fillStyle = '#d8f04a'
            ctx.fillRect(c.x - 8 * scale, c.y - 6 * scale, 16 * scale, 10 * scale)
            ctx.globalAlpha = 1
          }
          shadow(person.x, person.y + 0.3, 10)
          const facing = still ? 1 : state.hen.walker.state.x < person.x ? -1 : 1
          const lift = still ? 0 : Math.floor(clock / 0.8) % 2
          const { x, top } = stand(peopleImages[person.id], person.x, person.y + 0.3, { facing, lift })
          const mark = markFor(person.id)
          if (mark) label(mark[0], x, top - 2 * scale + Math.round(Math.sin(clock * 5) * 2) * scale, mark[1], 22)
        },
      })
    }

    for (const creature of state.creatures) {
      if (creature.mode === 'mort') continue
      if (creature.dive && creature.spec.plongeon.style === 'charge') {
        // On the ground: he growls in place (shaking), then rushes along his line at the end.
        const d = creature.dive
        const t = Math.min(1, (time - d.start) / (d.at - d.start))
        const u = Math.max(0, (t - 0.75) / 0.25)
        const x = d.from.x + (d.x - d.from.x) * u
        const y = d.from.y + (d.y - d.from.y) * u
        things.push({
          y,
          draw: () => {
            const frames = creatureFrames[creature.spec.sprite]
            const set = u === 0 && Math.floor(clock * 10) % 2 ? frames.flash : frames.normal
            shadow(x, y + 0.3, 12)
            stand(set[u > 0 ? Math.floor(clock * 12) % 2 : 0], x, y + 0.3, {
              facing: d.x < d.from.x ? -1 : 1,
              dx: u === 0 ? (Math.floor(clock * 20) % 2 ? 1 : -1) : 0,
            })
          },
        })
        continue
      }
      if (creature.dive) {
        // In the air: from where it took off to where it will fall, high in the middle.
        const d = creature.dive
        const t = Math.min(1, (time - d.start) / (d.at - d.start))
        const x = d.from.x + (d.x - d.from.x) * t
        const y = d.from.y + (d.y - d.from.y) * t
        things.push({
          y: y + 2,
          draw: () => {
            const frames = creatureFrames[creature.spec.sprite].normal
            stand(frames[Math.floor(clock * 8) % 2], x, y + 0.3, { facing: d.x < d.from.x ? -1 : 1, lift: Math.round(Math.sin(Math.PI * t) * 34) })
          },
        })
        continue
      }
      things.push({
        y: creature.walker.state.y,
        draw: () => {
          const w = creature.walker.state
          const frames = creatureFrames[creature.spec.sprite]
          const flying = Boolean(creature.spec.vole)
          const stepping = w.moving && Math.floor(w.distance * 4) % 2 === 1
          const flapping = flying && (w.moving || creature.mode === 'chasse') && Math.floor(clock * 6) % 2 === 1
          const set = time - creature.hurtAt < 0.12 ? frames.flash : frames.normal
          const lunge = time - creature.strikeAt < 0.15 ? 2 : 0
          shadow(w.x, w.y + 0.3, flying ? 8 : 12)
          stand(set[stepping || flapping ? 1 : 0], w.x, w.y + 0.3, {
            facing: w.facing,
            dx: lunge,
            lift: flapping ? 2 : 0,
          })
        },
      })
    }

    const fermier = state.fermier
    if (fermier) {
      things.push({
        y: fermier.walker.state.y,
        draw: () => {
          const w = fermier.walker.state
          const striding = w.moving && Math.floor(w.distance * 3) % 2 === 1
          shadow(w.x, w.y + 0.3, 12)
          stand(fermierFrames[striding ? 1 : 0], w.x, w.y + 0.3, { facing: fermier.dir.x < -0.1 ? -1 : 1 })
        },
      })
    }

    const chick = state.poussin
    if (chick) {
      things.push({
        y: chick.walker.state.y,
        draw: () => {
          const w = chick.walker.state
          const stepping = w.moving && Math.floor(w.distance * 6) % 2 === 1
          const pecking = time - chick.strikeAt < 0.15
          shadow(w.x, w.y + 0.25, 6)
          stand(chickFrames[chick.type][stepping ? 1 : 0], w.x, w.y + 0.25, {
            facing: w.facing,
            lift: pecking ? -1 : w.moving ? 0 : Math.floor(clock / 0.5) % 2,
            dx: pecking ? 1 : 0,
            alpha: fainted ? 0.5 : 1,
          })
        },
      })
    }

    // The other hens of the zone (world/presence.js), a little see-through so the player's own stands out.
    for (const other of others) {
      things.push({
        y: other.y,
        draw: () => {
          const striding = other.moving && Math.floor(clock * 6) % 2 === 1
          shadow(other.x, other.y + 0.3, 10)
          stand(framesOf(other.couleur)[striding ? 1 : 0], other.x, other.y + 0.3, { facing: other.facing, alpha: 0.9 })
        },
      })
    }

    const hen = state.hen
    things.push({
      y: hen.walker.state.y,
      draw: () => {
        const w = hen.walker.state
        const striding = w.moving && Math.floor(w.distance * 4) % 2 === 1
        const pecking = time - hen.strikeAt < 0.15
        const lift = w.moving ? (striding ? 1 : 0) : fainted ? 0 : Math.floor(clock / 0.6) % 2
        shadow(w.x, w.y + 0.3, 10)
        stand(henFrames[striding ? 1 : 0], w.x, w.y + 0.3, {
          facing: w.facing,
          lift: hen.hidden ? -4 : pecking ? -2 : lift,
          dx: pecking ? 2 : 0,
          alpha: fainted ? 0.45 : hen.hidden ? 0.55 : 1,
        })
      },
    })
    things.sort((a, b) => a.y - b.y)
    for (const thing of things) thing.draw()

    // Eggs in flight, then their blasts.
    for (const e of state.eggs) {
      const t = Math.min(1, (time - e.thrown) / (e.lands - e.thrown))
      const x = e.from.x + (e.to.x - e.from.x) * t
      const y = e.from.y + (e.to.y - e.from.y) * t
      stand(egg, x, y, { lift: Math.round(Math.sin(Math.PI * t) * 20) + 6 })
    }
    for (const b of state.blasts) {
      const t = (time - b.at) / 0.5
      const c = at(b.x, b.y)
      if (b.kind === 'plongeon') {
        // Dust and feathers where the boss lands.
        ctx.globalAlpha = 1 - t
        for (let k = 0; k < 16; k++) {
          const angle = (k / 16) * Math.PI * 2
          const radius = (5 + t * 24) * scale
          ctx.fillStyle = k % 2 ? '#c9a26b' : '#e8dcc8'
          ctx.fillRect(Math.round(c.x + Math.cos(angle) * radius - scale), Math.round(c.y + Math.sin(angle) * radius * 0.5 - scale), 2 * scale, 2 * scale)
        }
        ctx.globalAlpha = 1
        continue
      }
      if (b.kind === 'tornade') {
        // Feathers whirling out from the hen.
        ctx.globalAlpha = 1 - t
        for (let k = 0; k < 14; k++) {
          const angle = (k / 14) * Math.PI * 2 + t * 5
          const radius = (6 + t * 26) * scale
          ctx.fillStyle = k % 3 ? '#fff6dc' : '#f4c430'
          ctx.fillRect(
            Math.round(c.x + Math.cos(angle) * radius - scale),
            Math.round(c.y - 4 * scale + Math.sin(angle) * radius * 0.6 - scale),
            3 * scale,
            2 * scale,
          )
        }
        ctx.globalAlpha = 1
        continue
      }
      const radius = (4 + t * 22) * scale
      ctx.globalAlpha = 1 - t
      ctx.fillStyle = t < 0.4 ? '#fff3b0' : '#f08a24'
      for (let k = 0; k < 12; k++) {
        const angle = (k / 12) * Math.PI * 2
        ctx.fillRect(
          Math.round(c.x + Math.cos(angle) * radius - 1.5 * scale),
          Math.round(c.y + Math.sin(angle) * radius * 0.6 - 1.5 * scale),
          3 * scale,
          3 * scale,
        )
      }
      ctx.globalAlpha = 1
    }

    // Night, with holes of light, in a dark zone.
    const lights = []
    if (veil) {
      const w = hen.walker.state
      lights.push({ x: w.x, y: w.y - 0.3, r: darkness.poule })
      for (const l of lanterns) lights.push({ x: l.x, y: l.y - 0.2, r: LIGHT.lanterne + 0.12 * Math.sin(clock * 7 + l.x) })
      for (const p of state.people) {
        if (p.id === 'gaston') lights.push({ x: p.x, y: p.y, r: LIGHT.gaston + 0.25 * Math.sin(clock * 3) })
      }
      for (const b of state.blasts) if (b.kind === 'oeuf') lights.push({ x: b.x, y: b.y, r: LIGHT.explosion })
      if (fermier) lights.push({ x: fermier.walker.state.x, y: fermier.walker.state.y - 0.4, r: 1.2 })
      if (veil.width !== view.width || veil.height !== view.height) {
        veil.width = view.width
        veil.height = view.height
      }
      const night = veil.getContext('2d')
      night.globalCompositeOperation = 'source-over'
      night.clearRect(0, 0, veil.width, veil.height)
      night.fillStyle = darkness.couleur
      night.fillRect(0, 0, veil.width, veil.height)
      night.globalCompositeOperation = 'destination-out'
      night.fillStyle = '#000'
      for (const light of lights) {
        const c = at(light.x, light.y)
        const r = light.r * TILE * scale
        // Three steps of light, like everything else here: in pixels, not in gradients.
        for (const [k, alpha] of [
          [1, 0.45],
          [0.72, 0.6],
          [0.45, 1],
        ]) {
          night.globalAlpha = alpha
          night.beginPath()
          night.arc(c.x, c.y, r * k, 0, Math.PI * 2)
          night.fill()
        }
      }
      if (fermier) {
        night.globalAlpha = 0.85
        wedge(night, fermier)
        night.fill()
      }
      night.globalAlpha = 1
      night.globalCompositeOperation = 'source-over'
      ctx.drawImage(veil, 0, 0)
    }
    const seen = (x, y) => !veil || lights.some((l) => Math.hypot(l.x - x, l.y - y) < l.r * darkness.portee)

    // The Fermier's lantern: a warm wedge on the floor, where a hen outside a basket gets caught.
    if (fermier) {
      ctx.globalAlpha = 0.16 + 0.03 * Math.sin(clock * 6)
      ctx.fillStyle = '#ffd34a'
      wedge(ctx, fermier)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Where a diving boss will fall: a shadow that grows, always visible, even at night.
    for (const creature of state.creatures) {
      if (!creature.dive) continue
      const d = creature.dive
      const t = Math.min(1, (time - d.start) / (d.at - d.start))
      const c = at(d.x, d.y + 0.2)
      if (creature.spec.plongeon.style === 'charge') {
        const o = at(d.from.x, d.from.y + 0.2)
        ctx.globalAlpha = Math.floor(clock * 8) % 2 ? 0.85 : 0.45
        ctx.strokeStyle = '#ff4a3a'
        ctx.lineWidth = Math.max(3, 3 * scale)
        ctx.setLineDash([4 * scale, 3 * scale])
        ctx.beginPath()
        ctx.moveTo(o.x, o.y)
        ctx.lineTo(c.x, c.y)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }
      const rx = Math.round((4 + t * 14) * scale)
      const ry = Math.round(rx * 0.45)
      ctx.globalAlpha = 0.35 + 0.35 * t
      ctx.fillStyle = '#000000'
      ctx.beginPath()
      ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = Math.floor(clock * 8) % 2 ? 0.9 : 0.5
      ctx.strokeStyle = '#ff4a3a'
      ctx.lineWidth = Math.max(2, scale)
      ctx.beginPath()
      ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    // Names, health bars and signs.
    for (const creature of state.creatures) {
      if (creature.mode === 'mort' || creature.dive) continue
      const w = creature.walker.state
      if (!seen(w.x, w.y)) continue
      const head = at(w.x, w.y + 0.3)
      const top = head.y - creatureFrames[creature.spec.sprite].normal[0].height * scale
      if (creature.spec.chef) {
        label(creature.enraged ? `${creature.spec.nom} · RAGE` : creature.spec.nom, head.x, top - 5 * scale, creature.enraged ? '#ff4a3a' : '#ff8a6b')
      }
      if (creature.pv < creature.spec.pv || creature.mode === 'chasse') {
        bar(head.x, top - 3 * scale, creature.pv / creature.spec.pv, '#e85d3a')
      }
    }
    for (const person of state.people) {
      const feet = at(person.x, person.y + 0.3)
      label(PEOPLE[person.id].nom, feet.x, feet.y + 14 * ratio, '#f6efe4', 11)
    }
    // One sign per exit, over its first tile: where it goes, and whether it is open.
    const signed = new Set()
    for (const exit of state.exits) {
      if (signed.has(exit.vers)) continue
      signed.add(exit.vers)
      const spot = at(exit.x, exit.y - 0.6)
      const open = exitsOpen?.[exit.char] ?? true
      label(open ? exit.panneau : `${exit.panneau} (fermé)`, spot.x, spot.y, open ? '#f6efe4' : '#ffb4a0', 12)
    }
    for (const other of others) {
      if (!seen(other.x, other.y)) continue
      const feet = at(other.x, other.y + 0.3)
      label(`${other.nom} · ${other.niveau}`, feet.x, feet.y - (HEN.height + 3) * scale, '#cfe8ff', 12)
    }
    {
      const w = hen.walker.state
      const feet = at(w.x, w.y + 0.3)
      label(hen.nom, feet.x, feet.y - (HEN.height + 3) * scale)
      if (hen.hidden) label('cachée', feet.x, feet.y + 14 * ratio, '#c8e6ff', 11)
      if (fainted) label('Zzz…', feet.x + 10 * scale, feet.y - (HEN.height - 2) * scale, '#fff6dc', 12)
    }

    // Where the last tap sent the hen.
    if (marker && clock - marker.at < 0.6) {
      const age = clock - marker.at
      const r = (3 + Math.round(age * 8)) * scale
      const c = at(marker.x, marker.y)
      const size = 2 * scale
      ctx.globalAlpha = 1 - age / 0.6
      ctx.fillStyle = { ok: '#fff6dc', non: '#d63031', cible: '#ff6b5b' }[marker.genre]
      for (const [dx, dy] of [
        [-r, 0],
        [r, 0],
        [0, -r],
        [0, r],
      ]) {
        ctx.fillRect(c.x + dx - size / 2, c.y + dy - size / 2, size, size)
      }
      ctx.globalAlpha = 1
    }

    // Floating numbers and words, rising and fading.
    for (const f of floats) {
      const age = clock - f.at
      const p = at(f.x, f.y - age * 0.9)
      ctx.globalAlpha = Math.max(0, 1 - age)
      label(f.texte, p.x, p.y, FLOAT_COLORS[f.couleur] ?? FLOAT_COLORS.blanc, 15)
      ctx.globalAlpha = 1
    }
  }
}

export { BEYOND }

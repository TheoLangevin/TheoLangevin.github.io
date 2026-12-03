import {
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
  FOX,
  FOX_PALETTE,
  FOX_STRIDE,
  GOUPIL_PALETTE,
  GRAIN_PALETTE,
  GRAIN_PILE,
  PAGE,
  PAGE_PALETTE,
  PINTADE,
  PINTADE_PALETTE,
  RAT,
  RAT_PALETTE,
  RAT_STEP,
  ROOSTER,
  ROOSTER_PALETTE,
  SCARECROW,
  SCARECROW_PALETTE,
  flashPalette,
} from '../art/creatures.js'
import { HEN, HEN_STRIDE, henPalette } from '../art/hen.js'
import { spriteImage } from '../art/spriteCache.js'
import { currentQuest } from '../game/progress.js'
import { PEOPLE, giverOf, receiverOf } from '../game/quests.js'
import { TILE } from './tileMap.js'

/**
 * Draws the simulation (world/sim.js) on the canvas, at a whole-number
 * `scale` (device pixels per sprite pixel). Things stand back to front so the
 * lower one is in front; names, health bars, signs and floating numbers come
 * last, on top of everything.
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
}
const PEOPLE_ART = {
  archibald: [ROOSTER, ROOSTER_PALETTE],
  pintade: [PINTADE, PINTADE_PALETTE],
  epouvantail: [SCARECROW, SCARECROW_PALETTE],
}
const PILE_ART = { graines: [GRAIN_PILE, GRAIN_PALETTE], mais: [CORN_PILE, CORN_PALETTE] }

export function createRenderer({ layers, plumage }) {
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
  const egg = spriteImage(EGG_SPRITE, EGG_PALETTE)

  return function draw(ctx, view, scene) {
    const { scale, ratio, offset } = view
    const { state, clock, floats, marker, fainted, exitsOpen } = scene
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
    ctx.fillStyle = BEYOND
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
          const { x, top } = stand(f.type === 'page' ? page : feather, f.x, f.y + 0.2, { lift })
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
    const markFor = (id) => {
      if (!quest) return null
      if (state.adventure.etat === 'a-prendre' && giverOf(quest) === id) return '!'
      if (state.adventure.etat === 'a-rendre' && receiverOf(quest) === id) return '?'
      return null
    }
    for (const person of state.people) {
      things.push({
        y: person.y,
        draw: () => {
          const still = person.id === 'epouvantail'
          shadow(person.x, person.y + 0.3, 10)
          const facing = still ? 1 : state.hen.walker.state.x < person.x ? -1 : 1
          const lift = still ? 0 : Math.floor(clock / 0.8) % 2
          const { x, top } = stand(peopleImages[person.id], person.x, person.y + 0.3, { facing, lift })
          const mark = markFor(person.id)
          if (mark) label(mark, x, top - 2 * scale + Math.round(Math.sin(clock * 5) * 2) * scale, '#f4c430', 22)
        },
      })
    }

    for (const creature of state.creatures) {
      if (creature.mode === 'mort') continue
      things.push({
        y: creature.walker.state.y,
        draw: () => {
          const w = creature.walker.state
          const frames = creatureFrames[creature.spec.sprite]
          const flying = creature.spec.sprite === 'corbeau' || creature.spec.sprite === 'corbak'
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
          lift: pecking ? -2 : lift,
          dx: pecking ? 2 : 0,
          alpha: fainted ? 0.45 : 1,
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

    // Names, health bars and signs.
    for (const creature of state.creatures) {
      if (creature.mode === 'mort') continue
      const w = creature.walker.state
      const head = at(w.x, w.y + 0.3)
      const top = head.y - creatureFrames[creature.spec.sprite].normal[0].height * scale
      if (creature.spec.chef) label(creature.spec.nom, head.x, top - 5 * scale, '#ff8a6b')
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
    {
      const w = hen.walker.state
      const feet = at(w.x, w.y + 0.3)
      label(hen.nom, feet.x, feet.y - (HEN.height + 3) * scale)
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

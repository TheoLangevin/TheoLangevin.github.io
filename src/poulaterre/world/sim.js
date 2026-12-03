import {
  DAILY_PEOPLE,
  FEATHER_COUNT,
  SKILLS,
  acceptDaily,
  acceptQuest,
  checkQuest,
  completeDaily,
  completeQuest,
  dailyOf,
  henStats,
  levelForXp,
  localDay,
  recordEvent,
  skillById,
  writeAdventure,
} from '../game/progress.js'
import { hatch, layEggs, startBrooding } from '../game/nest.js'
import { ALMANAC, LETTERS, NOTES, PAGES } from '../game/quests.js'
import { CREATURES } from './creatures.js'
import { clearLine, findPath, routeTo, smoothPath } from './path.js'
import { tilesOf } from './tileMap.js'
import { createWalker } from './walker.js'

/**
 * One zone played solo: the hen, what grows (piles), what fights back
 * (creatures, world/creatures.js), what can be found (golden feathers, pages
 * of the grimoire, notes of the Fermier), the people of the story, special
 * places, levers and the grilles they lift, and the exits to other zones —
 * all read from the zone's map and settings (basseCour.js, champs.js,
 * silo.js). No drawing and no DOM: game.js feeds it taps and time, draws its
 * state and reads its events (floating numbers, level ups, dialogues, zone
 * changes…). Positions are in tile units, a tile's centre being x + 0.5.
 * `rng` is injectable so tests are repeatable; `canLeave(char, adventure)`
 * says whether an exit is open ({ ok, raison }); `today` ('YYYY-MM-DD')
 * picks the daily chores; `now()` (milliseconds) lays eggs and hatches chicks.
 */

export { CREATURES }

export const HEN = Object.freeze({
  vitesse: 3.5,
  portee: 1.25, // tiles from a creature to peck it
  cadence: 0.8, // seconds between two pecks
  picorage: 0.8, // seconds to peck a pile
  regenAttente: 4, // seconds without being hit before healing
  regen: 3, // PV per second
  evanouissement: 2.5, // seconds before waking up
})

export const PILE_RESPAWN = 25
export const EGG = Object.freeze({ portee: 5, vol: 0.45, rayon: 1.6 })
export const TORNADO = Object.freeze({ rayon: 1.8, force: 1.3 })
/** The chick at the hen's side: how fast it trots, how close it pecks, how often, and how hard (a share of her attack). */
export const CHICK = Object.freeze({ vitesse: 4.2, portee: 1.2, cadence: 1.5, force: 0.3 })
const REACH = 1.0 // tiles from the hen for a creature to bite
const TALK = 1.6 // tiles from someone (or a lever) to talk to them (or pull it)

/** What each kind of find is called, which list of the adventure keeps it, and what it says when read. */
const FINDS = {
  plume: { liste: 'plumes', total: () => FEATHER_COUNT },
  page: { liste: 'pages', total: () => PAGES.length, textes: PAGES },
  note: { liste: 'notes', total: () => NOTES.length, textes: NOTES },
  almanach: { liste: 'almanach', total: () => ALMANAC.length, textes: ALMANAC },
  lettre: { liste: 'lettres', total: () => LETTERS.length, textes: LETTERS },
}
const FIND_NAMES = {
  page: 'Page du grimoire',
  note: 'Note du Fermier',
  almanach: 'Page de l’Almanach',
  lettre: 'Lettre du Fermier',
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const centre = (tile) => ({ x: tile.x + 0.5, y: tile.y + 0.5 })

export function createSim({
  map,
  hen: saved,
  adventure: savedAdventure,
  rng = Math.random,
  canLeave = () => ({ ok: true }),
  today = localDay(),
  now = () => Date.now(),
}) {
  const zone = map.zone
  const spawn = centre(map.spawn)
  const savedPos = savedAdventure.zone === zone.id ? savedAdventure.pos : null
  const start = savedPos && map.walkable(savedPos.x, savedPos.y) ? centre(savedPos) : spawn
  const startLevel = levelForXp(saved.xp)

  const state = {
    time: 0,
    today,
    zone: zone.id,
    adventure: savedAdventure,
    hen: {
      nom: saved.nom,
      walker: createWalker({ ...start, speed: HEN.vitesse }),
      xp: saved.xp,
      graines: saved.graines,
      niveau: startLevel,
      pv: henStats(startLevel).pvMax,
      target: null, // { kind: 'creature' | 'tas' | 'personne', id }
      peck: null, // { pile, until } while pecking a pile
      attackAt: 0,
      chaseAt: 0,
      hurtAt: -99,
      strikeAt: -99, // last peck, for the animation
      faintedUntil: 0,
      buffUntil: 0,
      safe: { x: Math.floor(start.x), y: Math.floor(start.y) }, // last tile that is not an exit
      leaving: false,
      hidden: false, // in a basket, where the Fermier cannot see her
      bouncedAt: -99,
    },
    piles: Object.entries(zone.piles ?? {}).flatMap(([char, spec]) =>
      tilesOf(zone, char).map((tile) => ({ ...centre(tile), spec, readyAt: 0 })),
    ),
    finds: Object.entries(zone.finds ?? {}).flatMap(([char, spec]) =>
      tilesOf(zone, char).map((tile, i) => {
        const id = `${spec.prefix}${i + 1}`
        return { ...centre(tile), id, type: spec.type, taken: savedAdventure[FINDS[spec.type].liste].includes(id) }
      }),
    ),
    people: Object.entries(zone.people ?? {}).flatMap(([char, id]) =>
      tilesOf(zone, char).map((tile) => ({ id, ...centre(tile), tile })),
    ),
    places: Object.entries(zone.places ?? {}).flatMap(([char, id]) =>
      tilesOf(zone, char).map((tile) => ({ id, ...centre(tile) })),
    ),
    exits: Object.entries(zone.exits ?? {}).flatMap(([char, exit]) =>
      tilesOf(zone, char).map((tile) => ({ char, ...exit, ...centre(tile), tile })),
    ),
    creatures: Object.entries(zone.creatures ?? {}).flatMap(([char, kind]) =>
      tilesOf(zone, char).map((tile, i) => makeCreature(CREATURES[kind].chef ? kind : `${kind}${i}`, kind, tile)),
    ),
    // Levers ("silo-2:l1"…), and the grilles they lift once every lever of the zone is pulled.
    levers: tilesOf(zone, 'L').map((tile, i) => {
      const id = `${zone.id}:l${i + 1}`
      return { id, ...centre(tile), tile, pulled: savedAdventure.leviers.includes(id) }
    }),
    grilles: tilesOf(zone, '|').map((tile) => ({ ...centre(tile), tile })),
    grillesOpen: true,
    // The Fermier on his rounds (zone.fermier): he puts back at the door any hen he sees outside a basket.
    fermier: zone.fermier
      ? {
          ...zone.fermier,
          walker: createWalker({ ...centre({ x: zone.fermier.chemin[0][0], y: zone.fermier.chemin[0][1] }), speed: zone.fermier.vitesse }),
          next: 1,
          waitUntil: 0,
          dir: { x: 0, y: 1 },
          last: centre({ x: zone.fermier.chemin[0][0], y: zone.fermier.chemin[0][1] }),
          caughtAt: -99,
        }
      : null,
    poussin: null, // the chick following the hen (game/nest.js), see follow()
    eggs: [],
    blasts: [], // { x, y, at, kind: 'oeuf' | 'tornade' | 'plongeon' }
    cooldowns: Object.fromEntries(SKILLS.map((skill) => [skill.id, 0])),
  }
  state.piles.forEach((pile, i) => (pile.id = i))
  state.grillesOpen = state.levers.every((lever) => lever.pulled)
  map.closed.clear()
  if (!state.grillesOpen) for (const g of state.grilles) map.closed.add(`${g.tile.x},${g.tile.y}`)
  const events = []
  const emit = (event) => events.push(event)
  const hen = state.hen
  /** Seconds played since this zone was entered (the saved total is in the adventure). */
  let played = 0
  const playtime = () => (savedAdventure.temps ?? 0) + played

  function makeCreature(id, kind, tile) {
    const spec = CREATURES[kind]
    const home = centre(tile)
    return {
      id,
      kind,
      spec,
      home,
      walker: createWalker({ ...home, speed: spec.vitesse / 2 }),
      pv: spec.pv,
      mode: 'flane', // 'flane' (wandering), 'chasse', 'retour', 'mort'
      thinkAt: rng() * 3,
      attackAt: 0,
      respawnAt: 0,
      hurtAt: -99,
      strikeAt: -99,
      dive: null, // { x, y, from, start, at } while a diving boss is in the air
      diveAt: 0,
    }
  }

  /** Can be pecked, hit by an egg or a tornado (not while in the air). */
  const reachable = (c) => c.mode !== 'mort' && !c.dive

  const henPos = () => hen.walker.state
  const fainted = () => state.time < hen.faintedUntil
  const stats = () => henStats(hen.niveau)
  const tileOf = (point) => ({ x: Math.floor(point.x), y: Math.floor(point.y) })
  const float = (at, texte, couleur = 'blanc') => emit({ type: 'flottant', x: at.x, y: at.y - 1, texte, couleur })

  /** Sends a walker toward a point (the nearest open tile when the point is blocked). */
  function walkTo(walker, point, radius = 2) {
    const route = routeTo(map, tileOf(walker.state), tileOf(point), radius)
    if (!route) return null
    walker.walk(smoothPath(map, { x: walker.state.x, y: walker.state.y }, route.path))
    return route.goal
  }

  // ---- Progress ------------------------------------------------------------

  function setAdventure(next) {
    if (next === state.adventure) return
    const before = state.adventure.etat
    state.adventure = next
    if (before !== 'a-rendre' && next.etat === 'a-rendre') emit({ type: 'quete-prete' })
    emit({ type: 'quete' })
  }

  /** The people whose chore of the day is done and waits to be handed in. */
  const readyChores = () => DAILY_PEOPLE.filter((id) => dailyOf(state.adventure, id, today)?.etat === 'a-rendre')

  function record(event) {
    const ready = readyChores()
    setAdventure(recordEvent(state.adventure, event, hen.niveau))
    for (const qui of readyChores()) if (!ready.includes(qui)) emit({ type: 'corvee-prete', qui })
  }

  function gainXp(amount, at) {
    hen.xp += amount
    float(at, `+${amount} XP`, 'or')
    const level = levelForXp(hen.xp)
    if (level > hen.niveau) {
      hen.niveau = level
      hen.pv = stats().pvMax
      emit({ type: 'niveau', niveau: level })
      setAdventure(checkQuest(state.adventure, level))
    }
  }

  function gainGrains(amount, at) {
    hen.graines += amount
    float({ x: at.x, y: at.y + 0.4 }, `+${amount} graine${amount > 1 ? 's' : ''}`, 'graine')
  }

  // ---- The nest ----------------------------------------------------------------

  /** A chick at the hen's side, for the chick the adventure says follows her. */
  function makeChick() {
    const chosen = state.adventure.poussins.find((p) => p.id === state.adventure.compagnon)
    if (!chosen) return null
    const me = henPos()
    return { ...chosen, walker: createWalker({ x: me.x - 0.6, y: me.y + 0.2, speed: CHICK.vitesse }), thinkAt: 0, attackAt: 0, strikeAt: -99 }
  }

  /** Eggs laid since last time, and the brooded egg hatching when its time has come. */
  function checkNest() {
    const laid = layEggs(state.adventure, now())
    if (laid.adventure !== state.adventure) setAdventure(laid.adventure)
    if (laid.pondus) emit({ type: 'ponte', pondus: laid.pondus })
    const born = hatch(state.adventure, now(), rng)
    if (born.poussin) {
      setAdventure(born.adventure)
      emit({ type: 'eclosion', poussin: born.poussin })
      if (!state.poussin) state.poussin = makeChick()
    }
  }

  function updateChick(dt) {
    const chick = state.poussin
    chick.walker.update(dt)
    const me = henPos()
    const c = chick.walker.state
    if (distance(c, me) > 8) chick.walker.place(me.x - 0.6, me.y + 0.2)
    const foe = hen.target?.kind === 'creature' ? state.creatures.find((x) => x.id === hen.target.id) : null
    if (foe && reachable(foe) && distance(foe.walker.state, me) < 4) {
      // Into the fight: peck what the hen pecks.
      if (distance(c, foe.walker.state) <= CHICK.portee) {
        chick.walker.stop()
        chick.walker.face(foe.walker.state)
        if (state.time >= chick.attackAt) {
          chick.attackAt = state.time + CHICK.cadence
          chick.strikeAt = state.time
          strike(foe, Math.max(1, Math.round(stats().attaque * CHICK.force)))
        }
      } else if (state.time >= chick.thinkAt) {
        chick.thinkAt = state.time + 0.4
        walkTo(chick.walker, foe.walker.state, 1)
      }
      return
    }
    // Otherwise, trot along behind her.
    if (distance(c, me) > 1.3 && state.time >= chick.thinkAt) {
      chick.thinkAt = state.time + 0.5
      walkTo(chick.walker, { x: me.x - 0.7 * (me.facing ?? 1), y: me.y + 0.2 }, 1)
    }
  }

  // ---- Fighting --------------------------------------------------------------

  const attackPower = () => Math.round(stats().attaque * (state.time < hen.buffUntil ? 1.5 : 1))

  function strike(creature, damage) {
    creature.pv -= damage
    creature.hurtAt = state.time
    float(creature.walker.state, `-${damage}`, 'degat')
    if (creature.pv <= 0) return kill(creature)
    const { rage } = creature.spec
    if (rage && !creature.enraged && creature.pv < creature.spec.pv * rage.seuil) {
      creature.enraged = true
      float(creature.walker.state, 'RAGE !', 'blessure')
      emit({ type: 'rage', kind: creature.kind })
    }
    if (creature.mode !== 'chasse') {
      creature.mode = 'chasse'
      creature.walker.setSpeed(creature.spec.vitesse)
      creature.thinkAt = 0
    }
  }

  function kill(creature) {
    creature.mode = 'mort'
    creature.pv = 0
    creature.enraged = false
    creature.respawnAt = state.time + creature.spec.reapparition
    creature.walker.stop()
    const at = { ...creature.walker.state }
    const [low, high] = creature.spec.graines
    gainXp(creature.spec.xp, at)
    gainGrains(low + Math.floor(rng() * (high - low + 1)), at)
    if (hen.target?.kind === 'creature' && hen.target.id === creature.id) hen.target = null
    if (creature.spec.chef) emit({ type: 'chef-vaincu', kind: creature.kind })
    record({ type: creature.spec.compte })
  }

  function hurtHen(amount, creature) {
    if (fainted()) return
    hen.pv -= amount
    hen.hurtAt = state.time
    creature.strikeAt = state.time
    float(henPos(), `-${amount}`, 'blessure')
    if (hen.pv <= 0) faint()
  }

  function faint() {
    hen.pv = 0
    hen.faintedUntil = state.time + HEN.evanouissement
    hen.target = null
    hen.peck = null
    hen.walker.stop()
    for (const creature of state.creatures) if (creature.mode === 'chasse') goHome(creature)
    emit({ type: 'evanouie' })
  }

  function wakeUp() {
    hen.faintedUntil = 0
    hen.pv = stats().pvMax
    hen.walker.place(spawn.x, spawn.y)
    hen.safe = tileOf(spawn)
    emit({ type: 'reveil' })
  }

  function goHome(creature) {
    if (creature.dive) creature.walker.place(creature.dive.x, creature.dive.y)
    creature.dive = null
    creature.diveAt = 0
    creature.mode = 'retour'
    creature.walker.setSpeed(creature.spec.vitesse)
    walkTo(creature.walker, creature.home, 1)
  }

  function revive(creature) {
    creature.mode = 'flane'
    creature.pv = creature.spec.pv
    creature.enraged = false
    creature.dive = null
    creature.diveAt = 0
    creature.walker.place(creature.home.x, creature.home.y)
    creature.walker.setSpeed(creature.spec.vitesse / 2)
    creature.thinkAt = state.time + 1 + rng() * 2
  }

  /**
   * A diving boss (spec.plongeon): every `tous` seconds it flies up, then
   * falls `delai` seconds later where the hen stood — hurting her if she did
   * not move away. Returns true while the dive takes its turn.
   */
  function dive(creature) {
    const { plongeon, cadence } = creature.spec
    if (creature.dive) {
      if (state.time < creature.dive.at) return true
      const { x, y } = creature.dive
      creature.dive = null
      creature.walker.place(x, y)
      creature.diveAt = state.time + plongeon.tous
      creature.attackAt = state.time + cadence
      state.blasts.push({ x, y, at: state.time, kind: 'plongeon' })
      const hit = !fainted() && distance(henPos(), { x, y }) <= plongeon.rayon
      if (hit) hurtHen(plongeon.degats, creature)
      emit({ type: 'atterrissage', kind: creature.kind, touche: hit })
      return true
    }
    if (!creature.diveAt) creature.diveAt = state.time + plongeon.tous
    if (state.time < creature.diveAt) return false
    const her = henPos()
    creature.walker.stop()
    creature.dive = { x: her.x, y: her.y, from: { x: creature.walker.state.x, y: creature.walker.state.y }, start: state.time, at: state.time + plongeon.delai }
    emit({ type: 'plongeon', kind: creature.kind })
    return true
  }

  // ---- The Fermier ------------------------------------------------------------

  /** Whether the Fermier sees a point: close by, or in front of him, in his lantern's reach, nothing in between. */
  function fermierSees(f, point) {
    const w = f.walker.state
    const dx = point.x - w.x
    const dy = point.y - w.y
    const gap = Math.hypot(dx, dy)
    if (gap < 0.9) return true
    if (gap > f.vue) return false
    if ((dx * f.dir.x + dy * f.dir.y) / gap < Math.cos(((f.angle / 2) * Math.PI) / 180)) return false
    return clearLine(map, w, point, 0)
  }

  function updateFermier(dt) {
    const f = state.fermier
    f.walker.update(dt)
    const w = f.walker.state
    const moved = Math.hypot(w.x - f.last.x, w.y - f.last.y)
    if (moved > 1e-4) f.dir = { x: (w.x - f.last.x) / moved, y: (w.y - f.last.y) / moved }
    f.last = { x: w.x, y: w.y }
    if (!w.moving) {
      const [tx, ty] = f.chemin[f.next]
      if (!f.waitUntil) f.waitUntil = state.time + f.pause
      else if (state.time >= f.waitUntil) {
        f.waitUntil = 0
        f.next = (f.next + 1) % f.chemin.length
        walkTo(f.walker, centre({ x: tx, y: ty }), 0)
      } else if (state.time >= f.waitUntil - f.pause / 2) {
        // Halfway through his pause he turns toward where he goes next.
        const gap = Math.hypot(tx + 0.5 - w.x, ty + 0.5 - w.y)
        if (gap > 0.01) f.dir = { x: (tx + 0.5 - w.x) / gap, y: (ty + 0.5 - w.y) / gap }
      }
    }
    if (fainted() || hen.leaving || hen.hidden || state.time - f.caughtAt < 2.5) return
    if (!fermierSees(f, henPos())) return
    // Caught: back at the front door, nothing lost but some pride.
    f.caughtAt = state.time
    hen.target = null
    hen.peck = null
    hen.walker.place(spawn.x, spawn.y)
    hen.safe = tileOf(spawn)
    float(spawn, 'Attrapée !', 'blessure')
    emit({ type: 'attrapee' })
  }

  // ---- Updates ---------------------------------------------------------------

  function updateCreature(creature, dt) {
    if (creature.mode === 'mort') {
      if (state.time >= creature.respawnAt) revive(creature)
      return
    }
    creature.walker.update(dt)
    const me = creature.walker.state
    const her = henPos()
    const gap = distance(me, her)
    const { spec } = creature

    if (creature.mode === 'flane' && spec.agressif && !fainted() && gap <= spec.vue) {
      creature.mode = 'chasse'
      creature.walker.setSpeed(spec.vitesse)
      creature.thinkAt = 0
      emit({ type: 'aggro', id: creature.id, kind: creature.kind })
    }

    if (creature.mode === 'chasse') {
      if (fainted() || distance(her, creature.home) > spec.laisse) return goHome(creature)
      if (spec.plongeon && dive(creature)) return
      if (gap <= REACH) {
        creature.walker.stop()
        creature.walker.face(her)
        if (state.time >= creature.attackAt) {
          creature.attackAt = state.time + (creature.enraged ? spec.rage.cadence : spec.cadence)
          hurtHen(spec.attaque, creature)
        }
      } else if (state.time >= creature.thinkAt) {
        creature.thinkAt = state.time + 0.4
        walkTo(creature.walker, her, 1)
      }
    } else if (creature.mode === 'retour') {
      if (!me.moving) {
        creature.mode = 'flane'
        creature.pv = spec.pv
        creature.enraged = false
        creature.walker.setSpeed(spec.vitesse / 2)
      }
    } else if (!me.moving && state.time >= creature.thinkAt) {
      creature.thinkAt = state.time + 2 + rng() * 3
      for (let tries = 0; tries < 6; tries++) {
        const x = Math.floor(creature.home.x + Math.floor(rng() * 7) - 3)
        const y = Math.floor(creature.home.y + Math.floor(rng() * 7) - 3)
        if (map.walkable(x, y) && findPath(map, tileOf(me), { x, y })) {
          walkTo(creature.walker, centre({ x, y }), 0)
          break
        }
      }
    }
  }

  /** Pulling a lever; the last one of the zone lifts its grilles. */
  function pull(lever) {
    hen.target = null
    hen.walker.stop()
    hen.walker.face(lever)
    if (lever.pulled) {
      float(lever, 'Déjà tiré', 'blanc')
      return
    }
    lever.pulled = true
    record({ type: 'levier', id: lever.id })
    const left = state.levers.filter((l) => !l.pulled).length
    float(lever, 'Clac !', 'or')
    emit({ type: 'levier', restants: left })
    if (left === 0 && !state.grillesOpen) {
      state.grillesOpen = true
      for (const g of state.grilles) map.closed.delete(`${g.tile.x},${g.tile.y}`)
      emit({ type: 'grilles' })
    }
  }

  /** Talking to someone: records the meeting (some quests ask for it) and opens the dialogue. */
  function talkTo(person) {
    hen.target = null
    hen.walker.stop()
    hen.walker.face(person)
    record({ type: 'rencontre', id: person.id })
    emit({ type: 'dialogue', qui: person.id })
  }

  function updateHen(dt) {
    if (hen.faintedUntil) {
      if (!fainted()) wakeUp()
      return
    }
    if (hen.leaving) return
    hen.walker.update(dt)
    const me = henPos()
    const here = tileOf(me)

    // An exit under her feet: leave if it is open, else step back.
    const exit = state.exits.find((e) => e.tile.x === here.x && e.tile.y === here.y)
    if (exit) {
      const open = canLeave(exit.char, state.adventure)
      if (open.ok) {
        hen.leaving = true
        hen.walker.stop()
        hen.target = null
        emit({ type: 'sortie', vers: exit.vers })
        return
      }
      hen.target = null
      walkTo(hen.walker, centre(hen.safe), 0)
      if (state.time - hen.bouncedAt > 2) emit({ type: 'sortie-fermee', raison: open.raison })
      hen.bouncedAt = state.time
    } else {
      hen.safe = here
    }
    hen.hidden = Boolean(zone.cachettes) && map.at(here.x, here.y) === zone.cachettes

    for (const find of state.finds) {
      if (find.taken || distance(me, find) > 0.6) continue
      find.taken = true
      record({ type: find.type, id: find.id })
      const kind = FINDS[find.type]
      const found = state.adventure[kind.liste].length
      if (find.type === 'plume') {
        float(find, `Plume dorée ! ${found}/${kind.total()}`, 'or')
        emit({ type: 'plume', trouvees: found })
      } else {
        // Pages and notes are read in the order they are found, so the story always reads right.
        float(find, `${FIND_NAMES[find.type]} ! ${found}/${kind.total()}`, 'or')
        emit({ type: find.type, numero: found, texte: kind.textes[found - 1] })
      }
    }

    for (const place of state.places) {
      if (distance(me, place) <= 0.7 && !state.adventure.lieux.includes(place.id)) {
        record({ type: 'lieu', id: place.id })
        emit({ type: 'lieu', id: place.id })
      }
    }

    const target = hen.target
    if (target?.kind === 'creature') {
      const creature = state.creatures.find((c) => c.id === target.id)
      if (!creature || creature.mode === 'mort') hen.target = null
      else if (creature.dive) {
        // Out of reach in the air: she waits (and had better step aside).
      } else if (distance(me, creature.walker.state) <= HEN.portee) {
        hen.walker.stop()
        hen.walker.face(creature.walker.state)
        if (state.time >= hen.attackAt) {
          hen.attackAt = state.time + HEN.cadence
          hen.strikeAt = state.time
          strike(creature, attackPower())
        }
      } else if (state.time >= hen.chaseAt) {
        hen.chaseAt = state.time + 0.35
        walkTo(hen.walker, creature.walker.state, 1)
      }
    } else if (target?.kind === 'tas') {
      const pile = state.piles[target.id]
      if (state.time < pile.readyAt) {
        hen.target = null
      } else if (!me.moving && distance(me, pile) < 0.35) {
        hen.target = null
        hen.peck = { pile, until: state.time + HEN.picorage }
      }
    } else if (target?.kind === 'personne') {
      const person = state.people.find((p) => p.id === target.id)
      if (distance(me, person) <= TALK) talkTo(person)
      else if (!me.moving) hen.target = null
    } else if (target?.kind === 'levier') {
      const lever = state.levers.find((l) => l.id === target.id)
      if (distance(me, lever) <= TALK) pull(lever)
      else if (!me.moving) hen.target = null
    }

    if (hen.peck) {
      hen.strikeAt = Math.floor(state.time / 0.2) % 2 ? state.time : hen.strikeAt
      if (state.time >= hen.peck.until) {
        const { pile } = hen.peck
        hen.peck = null
        if (state.time >= pile.readyAt) {
          const [low, high] = pile.spec.graines
          pile.readyAt = state.time + PILE_RESPAWN
          gainGrains(low + Math.floor(rng() * (high - low + 1)), pile)
          gainXp(pile.spec.xp, pile)
          record({ type: pile.spec.compte })
        }
      }
    }

    if (state.time - hen.hurtAt > HEN.regenAttente && hen.pv < stats().pvMax) {
      hen.pv = Math.min(stats().pvMax, hen.pv + HEN.regen * dt)
    }
  }

  function updateEggs() {
    state.eggs = state.eggs.filter((egg) => {
      if (state.time < egg.lands) return true
      state.blasts.push({ x: egg.to.x, y: egg.to.y, at: state.time, kind: 'oeuf' })
      let hits = 0
      for (const creature of state.creatures) {
        if (!reachable(creature) || distance(creature.walker.state, egg.to) > EGG.rayon) continue
        hits++
        strike(creature, egg.damage)
      }
      if (hits) record({ type: 'oeufs' })
      return false
    })
    state.blasts = state.blasts.filter((blast) => state.time - blast.at < 0.5)
  }

  // ---- Commands ----------------------------------------------------------------

  /** The thing under a tap (tile units): a creature, someone, a pile, a building, or the ground. */
  function tap(point) {
    if (fainted() || hen.leaving) return
    hen.peck = null
    const raised = { x: point.x, y: point.y + 0.3 } // sprites stand above their feet

    const creature = state.creatures
      .filter((c) => reachable(c) && distance(raised, c.walker.state) < 0.8)
      .sort((a, b) => distance(raised, a.walker.state) - distance(raised, b.walker.state))[0]
    if (creature) {
      hen.target = { kind: 'creature', id: creature.id }
      hen.chaseAt = 0
      emit({ type: 'marqueur', x: creature.walker.state.x, y: creature.walker.state.y, genre: 'cible' })
      return
    }

    const lever = state.levers.find((l) => distance(raised, l) < 0.8)
    if (lever) {
      if (distance(henPos(), lever) <= TALK) return pull(lever)
      hen.target = { kind: 'levier', id: lever.id }
      walkTo(hen.walker, lever, 1)
      return
    }

    const person = state.people.find((p) => distance(raised, p) < 0.8)
    if (person) {
      if (distance(henPos(), person) <= TALK) return talkTo(person)
      hen.target = { kind: 'personne', id: person.id }
      walkTo(hen.walker, person, 1)
      return
    }

    const tile = tileOf(point)
    const pile = state.piles.find((p) => Math.floor(p.x) === tile.x && Math.floor(p.y) === tile.y)
    if (pile && state.time >= pile.readyAt) {
      hen.target = { kind: 'tas', id: pile.id }
      walkTo(hen.walker, pile, 0)
      emit({ type: 'marqueur', x: pile.x, y: pile.y, genre: 'ok' })
      return
    }

    const building = Object.entries(map.buildings).find(
      ([, b]) => tile.x >= b.x0 && tile.x <= b.x1 && tile.y >= b.y0 && tile.y <= b.y1,
    )
    if (building && zone.buildings?.[building[0]]) {
      emit({ type: 'batiment', id: zone.buildings[building[0]].id })
    }

    hen.target = null
    const goal = walkTo(hen.walker, point, 3)
    emit({
      type: 'marqueur',
      x: (goal ?? tile).x + 0.5,
      y: (goal ?? tile).y + 0.5,
      genre: goal ? 'ok' : 'non',
    })
  }

  /** { ok: true } or { ok: false, raison } (in words for the player). */
  function useSkill(id) {
    const skill = skillById(id)
    if (!skill || fainted()) return { ok: false, raison: 'Pas maintenant.' }
    if (hen.niveau < skill.niveau) return { ok: false, raison: `Débloqué au niveau ${skill.niveau}.` }
    if (state.time < state.cooldowns[id]) return { ok: false, raison: 'Pas encore rechargé.' }
    if (hen.graines < skill.cout) return { ok: false, raison: `Il faut ${skill.cout} graines.` }

    if (id === 'oeuf') {
      const me = henPos()
      const inRange = (c) => reachable(c) && distance(me, c.walker.state) <= EGG.portee
      const targeted = state.creatures.find(
        (c) => hen.target?.kind === 'creature' && c.id === hen.target.id && inRange(c),
      )
      const creature =
        targeted ??
        state.creatures.filter(inRange).sort((a, b) => distance(me, a.walker.state) - distance(me, b.walker.state))[0]
      if (!creature) return { ok: false, raison: 'Aucun ennemi à portée.' }
      hen.graines -= skill.cout
      state.eggs.push({
        from: { x: me.x, y: me.y },
        to: { x: creature.walker.state.x, y: creature.walker.state.y },
        thrown: state.time,
        lands: state.time + EGG.vol,
        damage: Math.round((12 + 3 * hen.niveau) * (state.time < hen.buffUntil ? 1.5 : 1)),
      })
      hen.walker.face(creature.walker.state)
    } else if (id === 'ailes') {
      const heal = Math.round(stats().pvMax * 0.4)
      hen.pv = Math.min(stats().pvMax, hen.pv + heal)
      float(henPos(), `+${heal} PV`, 'soin')
    } else if (id === 'cocorico') {
      hen.buffUntil = state.time + skill.duree
      float(henPos(), 'COCORICO !', 'or')
    } else if (id === 'tornade') {
      const me = henPos()
      const around = state.creatures.filter((c) => reachable(c) && distance(me, c.walker.state) <= TORNADO.rayon)
      if (!around.length) return { ok: false, raison: 'Aucun ennemi autour de toi.' }
      hen.graines -= skill.cout
      hen.strikeAt = state.time
      const damage = Math.round(attackPower() * TORNADO.force)
      for (const creature of around) strike(creature, damage)
      state.blasts.push({ x: me.x, y: me.y, at: state.time, kind: 'tornade' })
    }
    state.cooldowns[id] = state.time + skill.recharge
    emit({ type: 'competence', id })
    return { ok: true }
  }

  function acceptCurrentQuest() {
    setAdventure(checkQuest(acceptQuest(state.adventure), hen.niveau))
  }

  function turnInQuest() {
    const { adventure, reward } = completeQuest(state.adventure)
    if (!reward) return null
    setAdventure(adventure)
    if (reward.graines) gainGrains(reward.graines, henPos())
    if (reward.xp) gainXp(reward.xp, henPos())
    emit({ type: 'quete-finie', titre: reward.titre ?? null })
    // The next quest may already be done (met someone, found pages…): say so at once.
    setAdventure(checkQuest(state.adventure, hen.niveau))
    return reward
  }

  // The chick at her side, and what the nest did while the player was away.
  state.poussin = makeChick()
  checkNest()

  return {
    state,
    map,

    update(dt) {
      state.time += dt
      updateHen(dt)
      if (state.poussin && !fainted()) updateChick(dt)
      if (Math.floor(state.time / 5) !== Math.floor((state.time - dt) / 5)) checkNest()
      if (state.fermier) updateFermier(dt)
      for (const creature of state.creatures) updateCreature(creature, dt)
      updateEggs()
    },

    tap,
    useSkill,
    acceptQuest: acceptCurrentQuest,
    turnInQuest,

    /** Takes today's chore of someone. */
    acceptDaily(qui) {
      setAdventure(acceptDaily(state.adventure, qui, today))
    },

    /** Hands today's chore of someone in; returns its reward, or null. */
    turnInDaily(qui) {
      const { adventure, reward } = completeDaily(state.adventure, qui, today)
      if (!reward) return null
      setAdventure(adventure)
      gainGrains(reward.graines, henPos())
      gainXp(reward.xp, henPos())
      emit({ type: 'corvee-finie', qui })
      return reward
    },

    /** Broods an egg: { ok } or { ok: false, raison }. */
    brood() {
      const result = startBrooding(state.adventure, now())
      if (!result.ok) return result
      setAdventure(result.adventure)
      emit({ type: 'couvee' })
      return { ok: true }
    },

    /** Chooses the chick that follows the hen (null: none). */
    follow(id) {
      if (id !== null && !state.adventure.poussins.some((p) => p.id === id)) return
      setAdventure({ ...state.adventure, compagnon: id })
      state.poussin = makeChick()
    },

    now,

    /** Time passes on screen, even while the player reads (the world itself waits). */
    countTime(dt) {
      played += dt
    },

    /** Seconds played in all. */
    playtime,

    /** Events since the last call (floating texts, level ups, dialogues, exits…). */
    drainEvents: () => events.splice(0),

    fainted,
    stats,

    /** Notes that the hen has seen this zone (its chapter card shows once). */
    markSeen() {
      record({ type: 'zone', id: zone.id })
    },

    /** What gets saved on the account: level, XP, grains and the adventure (with the zone and tile where the hen stands). */
    snapshot() {
      const at = fainted() ? spawn : henPos()
      return {
        niveau: hen.niveau,
        xp: hen.xp,
        graines: hen.graines,
        // Play time in whole minutes, so a hen standing still is not saved again every few seconds.
        aventure: writeAdventure({
          ...state.adventure,
          temps: Math.floor(playtime() / 60) * 60,
          zone: zone.id,
          pos: hen.leaving ? hen.safe : tileOf(at),
        }),
      }
    },
  }
}

import {
  FEATHER_COUNT,
  acceptQuest,
  checkQuest,
  completeQuest,
  henStats,
  levelForXp,
  recordEvent,
  skillById,
  writeAdventure,
} from '../game/progress.js'
import { findPath, routeTo, smoothPath } from './path.js'
import { tilesOf } from './tileMap.js'
import { createWalker } from './walker.js'

/**
 * The Basse-cour played solo: the hen, grain piles, fox cubs and Goupil le
 * Fourbe, golden feathers, the old rooster's quests. No drawing and no DOM:
 * game.js feeds it taps and time, draws its state and reads its events
 * (floating numbers, level ups, dialogues…). Positions are in tile units, a
 * tile's centre being x + 0.5. `rng` is injectable so tests are repeatable.
 */

export const FOXES = Object.freeze({
  renardeau: {
    nom: 'Renardeau',
    niveau: 1,
    pv: 12,
    attaque: 2,
    cadence: 1.4,
    vitesse: 2,
    xp: 12,
    graines: [1, 3],
    agressif: false,
    laisse: 7,
    reapparition: 20,
  },
  goupil: {
    nom: 'Goupil le Fourbe',
    niveau: 5,
    pv: 90,
    attaque: 6,
    cadence: 1.2,
    vitesse: 2.6,
    xp: 120,
    graines: [20, 25],
    agressif: true,
    vue: 3,
    laisse: 6,
    reapparition: 90,
  },
})

export const HEN = Object.freeze({
  vitesse: 3.5,
  portee: 1.25, // tiles from a fox to peck it
  cadence: 0.8, // seconds between two pecks
  picorage: 0.8, // seconds to peck a grain pile
  regenAttente: 4, // seconds without being hit before healing
  regen: 3, // PV per second
  evanouissement: 2.5, // seconds before waking up at the henhouse
})

export const PILE_RESPAWN = 25
export const EGG = Object.freeze({ portee: 5, vol: 0.45, rayon: 1.6 })
const FOX_REACH = 1.0

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export function createSim({ map, hen: saved, adventure: savedAdventure, rng = Math.random }) {
  const spawn = { x: map.spawn.x + 0.5, y: map.spawn.y + 0.5 }
  const savedPos = savedAdventure.pos
  const start =
    savedPos && map.walkable(savedPos.x, savedPos.y) ? { x: savedPos.x + 0.5, y: savedPos.y + 0.5 } : spawn
  const startLevel = levelForXp(saved.xp)

  const state = {
    time: 0,
    adventure: savedAdventure,
    dirty: false,
    hen: {
      nom: saved.nom,
      walker: createWalker({ ...start, speed: HEN.vitesse }),
      xp: saved.xp,
      graines: saved.graines,
      niveau: startLevel,
      pv: henStats(startLevel).pvMax,
      target: null, // { kind: 'renard' | 'tas' | 'coq', id }
      peck: null, // { pile, until } while pecking a grain pile
      attackAt: 0,
      chaseAt: 0,
      hurtAt: -99,
      strikeAt: -99, // last peck, for the animation
      faintedUntil: 0,
      buffUntil: 0,
    },
    piles: tilesOf(map.zone, 'g').map((tile, i) => ({ id: i, x: tile.x + 0.5, y: tile.y + 0.5, readyAt: 0 })),
    feathers: tilesOf(map.zone, '*').map((tile, i) => ({
      id: `p${i + 1}`,
      x: tile.x + 0.5,
      y: tile.y + 0.5,
      taken: savedAdventure.plumes.includes(`p${i + 1}`),
    })),
    npc: tilesOf(map.zone, 'V').map((tile) => ({ x: tile.x + 0.5, y: tile.y + 0.5, tile }))[0] ?? null,
    foxes: [
      ...tilesOf(map.zone, 'f').map((tile, i) => makeFox(`r${i}`, 'renardeau', tile)),
      ...tilesOf(map.zone, 'G').map((tile) => makeFox('goupil', 'goupil', tile)),
    ],
    eggs: [],
    blasts: [],
    cooldowns: { oeuf: 0, ailes: 0, cocorico: 0 },
  }
  const events = []
  const emit = (event) => events.push(event)
  const hen = state.hen

  function makeFox(id, kind, tile) {
    const spec = FOXES[kind]
    const home = { x: tile.x + 0.5, y: tile.y + 0.5 }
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
    }
  }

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
    state.dirty = true
    if (before !== 'a-rendre' && next.etat === 'a-rendre') emit({ type: 'quete-prete' })
    emit({ type: 'quete' })
  }

  function gainXp(amount, at) {
    hen.xp += amount
    float(at, `+${amount} XP`, 'or')
    state.dirty = true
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
    state.dirty = true
  }

  // ---- Fighting --------------------------------------------------------------

  const attackPower = () => Math.round(stats().attaque * (state.time < hen.buffUntil ? 1.5 : 1))

  function strike(fox, damage) {
    fox.pv -= damage
    fox.hurtAt = state.time
    float(fox.walker.state, `-${damage}`, 'degat')
    if (fox.pv <= 0) return kill(fox)
    if (fox.mode !== 'chasse') {
      fox.mode = 'chasse'
      fox.walker.setSpeed(fox.spec.vitesse)
      fox.thinkAt = 0
    }
  }

  function kill(fox) {
    fox.mode = 'mort'
    fox.pv = 0
    fox.respawnAt = state.time + fox.spec.reapparition
    fox.walker.stop()
    const at = { ...fox.walker.state }
    const [low, high] = fox.spec.graines
    gainXp(fox.spec.xp, at)
    gainGrains(low + Math.floor(rng() * (high - low + 1)), at)
    if (hen.target?.kind === 'renard' && hen.target.id === fox.id) hen.target = null
    if (fox.kind === 'goupil') emit({ type: 'goupil-vaincu' })
    setAdventure(recordEvent(state.adventure, { type: fox.kind === 'goupil' ? 'goupil' : 'renardeaux' }, hen.niveau))
  }

  function hurtHen(amount, fox) {
    if (fainted()) return
    hen.pv -= amount
    hen.hurtAt = state.time
    fox.strikeAt = state.time
    float(henPos(), `-${amount}`, 'blessure')
    if (hen.pv <= 0) faint()
  }

  function faint() {
    hen.pv = 0
    hen.faintedUntil = state.time + HEN.evanouissement
    hen.target = null
    hen.peck = null
    hen.walker.stop()
    for (const fox of state.foxes) if (fox.mode === 'chasse') goHome(fox)
    emit({ type: 'evanouie' })
  }

  function wakeUp() {
    hen.faintedUntil = 0
    hen.pv = stats().pvMax
    hen.walker.place(spawn.x, spawn.y)
    emit({ type: 'reveil' })
  }

  function goHome(fox) {
    fox.mode = 'retour'
    fox.walker.setSpeed(fox.spec.vitesse)
    walkTo(fox.walker, fox.home, 1)
  }

  function revive(fox) {
    fox.mode = 'flane'
    fox.pv = fox.spec.pv
    fox.walker.place(fox.home.x, fox.home.y)
    fox.walker.setSpeed(fox.spec.vitesse / 2)
    fox.thinkAt = state.time + 1 + rng() * 2
  }

  // ---- Updates ---------------------------------------------------------------

  function updateFox(fox, dt) {
    if (fox.mode === 'mort') {
      if (state.time >= fox.respawnAt) revive(fox)
      return
    }
    fox.walker.update(dt)
    const me = fox.walker.state
    const her = henPos()
    const gap = distance(me, her)

    if (fox.mode === 'flane' && fox.spec.agressif && !fainted() && gap <= fox.spec.vue) {
      fox.mode = 'chasse'
      fox.walker.setSpeed(fox.spec.vitesse)
      fox.thinkAt = 0
      emit({ type: 'aggro', id: fox.id })
    }

    if (fox.mode === 'chasse') {
      if (fainted() || distance(her, fox.home) > fox.spec.laisse) return goHome(fox)
      if (gap <= FOX_REACH) {
        fox.walker.stop()
        fox.walker.face(her)
        if (state.time >= fox.attackAt) {
          fox.attackAt = state.time + fox.spec.cadence
          hurtHen(fox.spec.attaque, fox)
        }
      } else if (state.time >= fox.thinkAt) {
        fox.thinkAt = state.time + 0.4
        walkTo(fox.walker, her, 1)
      }
    } else if (fox.mode === 'retour') {
      if (!me.moving) {
        fox.mode = 'flane'
        fox.pv = fox.spec.pv
        fox.walker.setSpeed(fox.spec.vitesse / 2)
      }
    } else if (!me.moving && state.time >= fox.thinkAt) {
      fox.thinkAt = state.time + 2 + rng() * 3
      for (let tries = 0; tries < 6; tries++) {
        const x = Math.floor(fox.home.x + Math.floor(rng() * 7) - 3)
        const y = Math.floor(fox.home.y + Math.floor(rng() * 7) - 3)
        if (map.walkable(x, y) && findPath(map, tileOf(me), { x, y })) {
          walkTo(fox.walker, { x: x + 0.5, y: y + 0.5 }, 0)
          break
        }
      }
    }
  }

  function updateHen(dt) {
    if (hen.faintedUntil) {
      if (!fainted()) wakeUp()
      return
    }
    hen.walker.update(dt)
    const me = henPos()

    for (const feather of state.feathers) {
      if (feather.taken || distance(me, feather) > 0.6) continue
      feather.taken = true
      const found = state.feathers.filter((f) => f.taken).length
      float(feather, `Plume dorée ! ${found}/${FEATHER_COUNT}`, 'or')
      emit({ type: 'plume', trouvees: found })
      setAdventure(recordEvent(state.adventure, { type: 'plume', id: feather.id }, hen.niveau))
    }

    const target = hen.target
    if (target?.kind === 'renard') {
      const fox = state.foxes.find((f) => f.id === target.id)
      if (!fox || fox.mode === 'mort') hen.target = null
      else if (distance(me, fox.walker.state) <= HEN.portee) {
        hen.walker.stop()
        hen.walker.face(fox.walker.state)
        if (state.time >= hen.attackAt) {
          hen.attackAt = state.time + HEN.cadence
          hen.strikeAt = state.time
          strike(fox, attackPower())
        }
      } else if (state.time >= hen.chaseAt) {
        hen.chaseAt = state.time + 0.35
        walkTo(hen.walker, fox.walker.state, 1)
      }
    } else if (target?.kind === 'tas') {
      const pile = state.piles[target.id]
      if (state.time < pile.readyAt) {
        hen.target = null
      } else if (!me.moving && distance(me, pile) < 0.35) {
        hen.target = null
        hen.peck = { pile, until: state.time + HEN.picorage }
      }
    } else if (target?.kind === 'coq') {
      if (distance(me, state.npc) <= 1.6) {
        hen.target = null
        hen.walker.stop()
        hen.walker.face(state.npc)
        emit({ type: 'dialogue' })
      } else if (!me.moving) {
        hen.target = null
      }
    }

    if (hen.peck) {
      hen.strikeAt = Math.floor(state.time / 0.2) % 2 ? state.time : hen.strikeAt
      if (state.time >= hen.peck.until) {
        const { pile } = hen.peck
        hen.peck = null
        if (state.time >= pile.readyAt) {
          pile.readyAt = state.time + PILE_RESPAWN
          gainGrains(1 + Math.floor(rng() * 2), pile)
          gainXp(3, pile)
          setAdventure(recordEvent(state.adventure, { type: 'tas' }, hen.niveau))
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
      state.blasts.push({ x: egg.to.x, y: egg.to.y, at: state.time })
      let hits = 0
      for (const fox of state.foxes) {
        if (fox.mode === 'mort' || distance(fox.walker.state, egg.to) > EGG.rayon) continue
        hits++
        strike(fox, egg.damage)
      }
      if (hits) setAdventure(recordEvent(state.adventure, { type: 'oeufs' }, hen.niveau))
      return false
    })
    state.blasts = state.blasts.filter((blast) => state.time - blast.at < 0.5)
  }

  // ---- Commands ----------------------------------------------------------------

  /** The thing under a tap (tile units): a fox, the rooster, a grain pile, or the ground. */
  function tap(point) {
    if (fainted()) return
    hen.peck = null
    const raised = { x: point.x, y: point.y + 0.3 } // sprites stand above their feet

    const fox = state.foxes
      .filter((f) => f.mode !== 'mort' && distance(raised, f.walker.state) < 0.8)
      .sort((a, b) => distance(raised, a.walker.state) - distance(raised, b.walker.state))[0]
    if (fox) {
      hen.target = { kind: 'renard', id: fox.id }
      hen.chaseAt = 0
      emit({ type: 'marqueur', x: fox.walker.state.x, y: fox.walker.state.y, genre: 'cible' })
      return
    }

    if (state.npc && distance(raised, state.npc) < 0.8) {
      if (distance(henPos(), state.npc) <= 1.6) {
        hen.target = null
        hen.walker.stop()
        hen.walker.face(state.npc)
        return emit({ type: 'dialogue' })
      }
      hen.target = { kind: 'coq' }
      walkTo(hen.walker, state.npc, 1)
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
      const inRange = (f) => f.mode !== 'mort' && distance(me, f.walker.state) <= EGG.portee
      const targeted = state.foxes.find((f) => hen.target?.kind === 'renard' && f.id === hen.target.id && inRange(f))
      const fox =
        targeted ??
        state.foxes.filter(inRange).sort((a, b) => distance(me, a.walker.state) - distance(me, b.walker.state))[0]
      if (!fox) return { ok: false, raison: 'Aucun renard à portée.' }
      hen.graines -= skill.cout
      state.eggs.push({
        from: { x: me.x, y: me.y },
        to: { x: fox.walker.state.x, y: fox.walker.state.y },
        thrown: state.time,
        lands: state.time + EGG.vol,
        damage: Math.round((12 + 3 * hen.niveau) * (state.time < hen.buffUntil ? 1.5 : 1)),
      })
      hen.walker.face(fox.walker.state)
      state.dirty = true
    } else if (id === 'ailes') {
      const heal = Math.round(stats().pvMax * 0.4)
      hen.pv = Math.min(stats().pvMax, hen.pv + heal)
      float(henPos(), `+${heal} PV`, 'soin')
    } else if (id === 'cocorico') {
      hen.buffUntil = state.time + skill.duree
      float(henPos(), 'COCORICO !', 'or')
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
    const at = state.npc ?? henPos()
    if (reward.graines) gainGrains(reward.graines, henPos())
    if (reward.xp) gainXp(reward.xp, henPos())
    emit({ type: 'quete-finie', titre: reward.titre ?? null, at })
    return reward
  }

  return {
    state,

    update(dt) {
      state.time += dt
      updateHen(dt)
      for (const fox of state.foxes) updateFox(fox, dt)
      updateEggs()
    },

    tap,
    useSkill,
    acceptQuest: acceptCurrentQuest,
    turnInQuest,

    /** Events since the last call (floating texts, level ups, dialogues…). */
    drainEvents: () => events.splice(0),

    fainted,
    stats,

    /** What gets saved on the account: level, XP, grains and the adventure (with where the hen stands). */
    snapshot() {
      const at = fainted() ? spawn : henPos()
      return {
        niveau: hen.niveau,
        xp: hen.xp,
        graines: hen.graines,
        aventure: writeAdventure({ ...state.adventure, pos: tileOf(at) }),
      }
    },
  }
}

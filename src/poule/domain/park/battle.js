import { ARENA_LOSS, ARENA_START, ARENA_WIN, BASE_SPECIES, HYBRIDS, MAX_LEVEL, MAX_ROUNDS, TEAM_SIZE, TRAINER_NAMES, TRAINERS, speciesById } from '../../config/park.js'
import { statsOf } from './park.js'

/**
 * Fights of the Poule Park: two teams of up to three creatures, automatic
 * and seeded (the same fight always plays the same way, so it can be shown
 * step by step). Each turn the fastest creature still standing acts.
 */

/** A small seeded random generator (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A fighter from a creature ({ s, lv, g, sh }) or from a published line ({ s, lv, hp, atk, spd, sh }). */
export function fighterOf(c, side, slot) {
  const st = c.hp != null ? { crit: 0.1, thorns: 0, leech: 0, ...c } : statsOf(c)
  const s = speciesById(c.s)
  return {
    side,
    slot,
    s: c.s,
    icon: s.icon,
    label: s.label,
    skill: s.skill,
    lv: c.lv,
    sh: Boolean(c.sh),
    max: st.hp,
    hp: st.hp,
    atk: st.atk,
    spd: st.spd,
    crit: st.crit ?? 0.1,
    thorns: st.thorns ?? 0,
    leech: st.leech ?? 0,
    charged: false,
    gauge: 0,
  }
}

const reduce = { tough: 0.85, shell: 0.75 }

/**
 * Plays a fight: { winner: 'a' | 'b', log, a, b } where log holds the
 * events in order ({ kind, from, to, dmg, crit, ... }) and a, b the fighters
 * as they ended.
 */
export function simulate(teamA, teamB, seed = 1) {
  const rng = seeded(seed)
  const a = teamA.slice(0, TEAM_SIZE).map((c, i) => fighterOf(c, 'a', i))
  const b = teamB.slice(0, TEAM_SIZE).map((c, i) => fighterOf(c, 'b', i))
  const log = []
  const id = (f) => `${f.side}${f.slot}`
  // War cries first.
  for (const side of [a, b]) {
    if (side.some((f) => f.skill === 'cry')) {
      for (const f of side) f.atk *= 1.1
      log.push({ kind: 'cry', from: id(side.find((f) => f.skill === 'cry')) })
    }
  }
  const alive = (side) => side.filter((f) => f.hp > 0)
  const foesOf = (f) => (f.side === 'a' ? b : a)
  const friendsOf = (f) => (f.side === 'a' ? a : b)

  const strike = (from, to, mult = 1, kind = 'hit') => {
    if (to.skill === 'fly' && rng() < 0.2) {
      log.push({ kind: 'dodge', from: id(from), to: id(to) })
      return
    }
    let atk = from.atk
    if (from.skill === 'rage' && from.hp < from.max / 2) atk *= 1.4
    if (from.skill === 'charge' && !from.charged && kind === 'hit') {
      atk *= 2
      from.charged = true
    }
    const crit = rng() < from.crit
    let dmg = atk * (0.85 + rng() * 0.3) * (crit ? 1.5 : 1) * mult * (reduce[to.skill] ?? 1)
    if (from.skill === 'bite' && kind === 'hit') dmg += to.max * 0.03
    dmg = Math.max(1, Math.round(dmg))
    to.hp = Math.max(0, to.hp - dmg)
    log.push({ kind, from: id(from), to: id(to), dmg, crit, left: to.hp })
    if (from.leech && from.hp > 0) {
      const heal = Math.round(dmg * from.leech)
      if (heal > 0 && from.hp < from.max) {
        from.hp = Math.min(from.max, from.hp + heal)
        log.push({ kind: 'heal', from: id(from), to: id(from), dmg: heal, left: from.hp })
      }
    }
    if (to.thorns && from.hp > 0 && to.hp > 0) {
      const back = Math.max(1, Math.round(dmg * to.thorns))
      from.hp = Math.max(0, from.hp - back)
      log.push({ kind: 'spikes', from: id(to), to: id(from), dmg: back, left: from.hp })
      if (from.hp === 0) log.push({ kind: 'ko', to: id(from) })
    }
    if (to.skill === 'spikes' && from.hp > 0) {
      const back = Math.max(1, Math.round(dmg * 0.2))
      from.hp = Math.max(0, from.hp - back)
      log.push({ kind: 'spikes', from: id(to), to: id(from), dmg: back, left: from.hp })
      if (from.hp === 0) log.push({ kind: 'ko', to: id(from) })
    }
    if (to.hp === 0) log.push({ kind: 'ko', to: id(to) })
  }

  let turns = 0
  while (alive(a).length && alive(b).length && turns < MAX_ROUNDS * TEAM_SIZE * 2) {
    turns++
    // Speed fills a gauge; the fullest acts (ties: side a first).
    const all = [...alive(a), ...alive(b)]
    let actor = all.reduce((best, f) => (f.gauge > best.gauge ? f : best))
    while (actor.gauge < 100) {
      for (const f of all) f.gauge += Math.max(1, f.spd)
      actor = all.reduce((best, f) => (f.gauge > best.gauge ? f : best))
    }
    actor.gauge -= 100
    const foes = alive(foesOf(actor))
    if (!foes.length) break
    if (actor.skill === 'heal') {
      const hurt = alive(friendsOf(actor)).reduce((w, f) => (f.hp / f.max < w.hp / w.max ? f : w))
      if (hurt.hp < hurt.max) {
        const heal = Math.round(hurt.max * 0.12)
        hurt.hp = Math.min(hurt.max, hurt.hp + heal)
        log.push({ kind: 'heal', from: id(actor), to: id(hurt), dmg: heal, left: hurt.hp })
      }
    }
    if (actor.skill === 'wave') {
      log.push({ kind: 'wave', from: id(actor) })
      for (const foe of foes) strike(actor, foe, 0.4, 'splash')
    }
    const target = alive(foesOf(actor))[0]
    if (target && actor.hp > 0) {
      strike(actor, target)
      if (actor.skill === 'swift' && rng() < 0.2 && alive(foesOf(actor))[0] && actor.hp > 0) strike(actor, alive(foesOf(actor))[0])
      if (actor.skill === 'fire') {
        const next = alive(foesOf(actor))[target.hp > 0 ? 1 : 0]
        if (next) strike(actor, next, 0.5, 'splash')
      }
    }
  }
  // Out of time: the side with the most health left (in share) wins.
  const left = (side) => side.reduce((acc, f) => acc + f.hp / f.max, 0)
  const winner = !alive(b).length ? 'a' : !alive(a).length ? 'b' : left(a) >= left(b) ? 'a' : 'b'
  return { winner, log, a, b }
}

/* ---------- The trainers' ladder ---------- */

/** Trainer n (1..TRAINERS): a team that grows in level and rarity. */
export function trainerOf(n) {
  const rng = seeded(n * 7919)
  const tiers = n < 6 ? ['common'] : n < 12 ? ['common', 'rare'] : n < 18 ? ['rare', 'epic'] : n < 26 ? ['epic', 'legendary'] : ['legendary', 'hybrid']
  const pool = [...BASE_SPECIES, ...HYBRIDS].filter((s) => tiers.includes(s.rarity))
  const size = n < 3 ? 2 : TEAM_SIZE
  const lv = Math.min(MAX_LEVEL, Math.round(1 + (n - 1) * 0.93))
  const team = Array.from({ length: size }, (_, i) => {
    const s = pool[Math.floor(rng() * pool.length) % pool.length]
    const g = 0.9 + (n / TRAINERS) * 0.12
    const c = { s: s.id, lv: Math.max(1, lv - (i === 0 ? 0 : 1)), g: [g, g, g], sh: n === TRAINERS && i === 0 }
    // Later trainers train too (players have happy hens, a lab and an encyclopedia).
    const st = statsOf(c)
    const k = 1 + 0.3 * (n / TRAINERS) ** 1.5
    return { ...c, ...st, hp: Math.round(st.hp * k), atk: Math.round(st.atk * k * 10) / 10 }
  })
  return { n, name: TRAINER_NAMES[(n - 1) % TRAINER_NAMES.length], title: n === TRAINERS ? 'Championne du Parc' : `Dresseur n° ${n}`, team }
}

/* ---------- The arena (other players) ---------- */

/** Points won or lost against a rival: more for beating a stronger one. */
export function ratingChange(mine, theirs, won) {
  const gap = Math.max(-400, Math.min(400, theirs - mine)) / 400
  return won ? Math.round(ARENA_WIN * (1 + gap * 0.6)) : -Math.round(ARENA_LOSS * (1 - gap * 0.5))
}
export const ARENA_FLOOR = 0
export const startRating = () => ARENA_START

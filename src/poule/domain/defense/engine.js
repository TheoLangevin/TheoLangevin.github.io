import {
  COLS,
  EARLY_GOLD,
  ENDLESS_GROWTH,
  ENEMIES,
  BOUNTY_GROWTH,
  HP_CURVE,
  HP_GROWTH,
  LIVES,
  ROWS,
  SELL_SHARE,
  SPELLS,
  STARS_AT,
  START_GOLD,
  TECH,
  TOWERS,
  WAVE_BREAK,
  WAVE_GOLD,
  WAVE_GOLD_PER,
} from '../../config/defense.js'

/**
 * The game of « Défends la ferme », as a plain state the screen draws. For
 * speed the state is mutated in place by `step` and the actions; nothing here
 * touches the page, so the whole game runs in tests and simulations.
 */

const ENEMY = new Map(ENEMIES.map((e) => [e.id, e]))
const TOWER = new Map(TOWERS.map((t) => [t.id, t]))
const SPELL = new Map(SPELLS.map((s) => [s.id, s]))
const TECH_BY = new Map(TECH.map((t) => [t.id, t]))

/** A small seeded random generator (mulberry32). */
export function rngOf(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const hashOf = (text) => [...String(text)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)

/* ---------- Paths ---------- */

/** A path from tile centres: its points (in tiles), cumulated lengths and total length. */
export function pathOf(points) {
  const pts = points.map(([c, r]) => ({ x: c + 0.5, y: r + 0.5 }))
  const lens = [0]
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  return { pts, lens, total: lens[lens.length - 1] }
}

/** The point at distance `d` along a path. */
export function pointAt(path, d) {
  const { pts, lens } = path
  if (d <= 0) return pts[0]
  for (let i = 1; i < pts.length; i++) {
    if (d <= lens[i]) {
      const k = (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1)
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k }
    }
  }
  return pts[pts.length - 1]
}

/** The board's tiles a path crosses, as "c,r" keys. */
export function pathCells(map) {
  const cells = new Set()
  for (const points of map.paths) {
    for (let i = 1; i < points.length; i++) {
      const [c0, r0] = points[i - 1]
      const [c1, r1] = points[i]
      const steps = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0))
      for (let s = 0; s <= steps; s++) {
        const c = Math.round(c0 + ((c1 - c0) * s) / steps)
        const r = Math.round(r0 + ((r1 - r0) * s) / steps)
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) cells.add(`${c},${r}`)
      }
    }
  }
  return cells
}

/** A few decorations on the grass (a tree, a rock…): they block building. Same for everyone on a map. */
export function decorCells(map) {
  const rng = rngOf(hashOf(`${map.id}:decor`))
  const path = pathCells(map)
  const out = []
  for (let tries = 0; out.length < 5 && tries < 200; tries++) {
    const c = Math.floor(rng() * COLS)
    const r = Math.floor(rng() * ROWS)
    const key = `${c},${r}`
    // never next to the path: those are the best spots, left to the player
    const near = [-1, 0, 1].some((dc) => [-1, 0, 1].some((dr) => path.has(`${c + dc},${r + dr}`)))
    if (!near && !out.some((o) => o.key === key)) out.push({ key, c, r, icon: map.theme.deco[out.length % map.theme.deco.length] })
  }
  return out
}

/* ---------- Waves ---------- */

/** Which enemies a wave can send, from the wave they first appear. */
const POOL = [
  ['fox', 1, 1],
  ['weasel', 3, 0.8],
  ['rat', 4, 0.32],
  ['wolf', 5, 2.6],
  ['hawk', 6, 1.1],
  ['owl', 8, 1.9],
  ['boar', 12, 4.2],
]

/**
 * A wave: groups of enemies, each { type, count, gap (s between two), at (s
 * after the wave starts) }. Same for every player for a map and wave number.
 */
export function waveOf(map, n, mods = {}, last = map.waves) {
  const rng = rngOf(hashOf(`${map.id}:${n}:${mods.seed ?? ''}`))
  const budget = 6 + 2.4 * n + 0.045 * n * n
  const pool = POOL.filter(([id, from]) => n >= from || (id === 'hawk' && mods.birds && n >= 2))
  const groups = []
  const fresh = pool.find(([, from]) => from === n)
  const picks = []
  if (fresh) picks.push(fresh)
  while (picks.length < Math.min(pool.length, n < 3 ? 1 : n < 9 ? 2 : 3)) {
    const p = pool[Math.floor(rng() * pool.length)]
    if (!picks.includes(p)) picks.push(p)
  }
  if (mods.birds && n >= 2 && !picks.some(([id]) => id === 'hawk')) picks.push(POOL.find(([id]) => id === 'hawk'))
  let at = 0
  picks.forEach(([type, , cost], i) => {
    const share = budget / picks.length
    const count = Math.max(1, Math.round(share / cost))
    const gap = type === 'rat' ? 0.35 : type === 'weasel' ? 0.55 : Math.max(0.6, 1.2 / ENEMY.get(type).speed)
    groups.push({ type, count, gap, at })
    at += count * gap * (i === 0 ? 0.6 : 0.8)
  })
  // Bosses: the last wave, and every tenth.
  if (n === last || n % 10 === 0) {
    const boss = n === last && last >= 20 ? 'bear' : 'king'
    groups.push({ type: boss, count: 1, gap: 1, at: at + 1 })
  }
  return groups
}

/** An enemy's health and bounty at a wave. */
export function enemyStats(state, type, n) {
  const e = ENEMY.get(type)
  const over = state.endless ? Math.max(0, n - state.map.waves) : 0
  // A harder map is a little tougher from the start, and grows much faster.
  const hard = state.map.hard
  const hp =
    e.hp *
    (1 + 0.3 * (hard - 1)) *
    (1 + HP_GROWTH * hard * (n - 1)) *
    (1 + HP_CURVE * hard * (n - 1) ** 2) *
    (state.mods.hp ?? 1) *
    (1 + ENDLESS_GROWTH) ** over
  const bounty = Math.round(e.bounty * (1 + BOUNTY_GROWTH * (n - 1)) * (state.mods.bounty ?? 1) * (1 + techOf(state, 'bounty')))
  return { hp, bounty: Math.max(1, bounty) }
}

/* ---------- The game ---------- */

/** A lasting upgrade's total effect. */
export const techOf = (state, id) => (state.tech?.[id] ?? 0) * (TECH_BY.get(id)?.per ?? 0)

/**
 * A new game on `map`. Options: tech (the workshop's levels), mods (a
 * twist's), endless, waves (how many to win; the map's by default), seed.
 */
export function newGame(map, { tech = {}, mods = {}, endless = false, waves = map.waves, seed = 1 } = {}) {
  const allMods = { ...(map.mods ?? {}), ...mods }
  const lives = allMods.lives ?? LIVES + (tech.lives ?? 0) * TECH_BY.get('lives').per
  const state = {
    map: { ...map, waves },
    mods: allMods,
    tech,
    endless,
    rng: rngOf(seed),
    paths: map.paths.map(pathOf),
    air: map.paths.map((p) => pathOf([p[0], p[p.length - 1]])),
    blocked: new Set([...pathCells(map), ...decorCells(map).map((d) => d.key)]),
    t: 0,
    gold: Math.round((START_GOLD + techOf({ tech }, 'start-gold')) * (allMods.startGold ?? 1)),
    lives,
    maxLives: lives,
    wave: 0,
    cleared: 0,
    phase: 'ready',
    countdown: 0,
    queue: [],
    active: [],
    enemies: [],
    towers: [],
    fx: [],
    spells: Object.fromEntries(SPELLS.map((s) => [s.id, 0])),
    nextId: 1,
    pathTurn: 0,
    stats: { kills: 0, leaked: 0, gold: 0, built: 0 },
  }
  return state
}

const towerAt = (state, c, r) => state.towers.find((t) => t.c === c && t.r === r)
export const canBuildAt = (state, c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS && !state.blocked.has(`${c},${r}`) && !towerAt(state, c, r)
export const towerSpec = (id) => TOWER.get(id)
export const banned = (state, id) => state.mods.banned === id

/** What a tower does at its level, with the workshop, the map and the golden auras. */
export function towerStats(state, tower) {
  const spec = TOWER.get(tower.type)
  const l = tower.level - 1
  const tech = (id) => techOf(state, id)
  const range = spec.range[l] * (state.mods.range ?? 1) * (tower.type === 'egg' ? 1 + tech('egg') : 1)
  const rateMod = tower.type === 'ice' ? 1 : (state.mods.rate ?? 1)
  return {
    range,
    dmg: (spec.dmg?.[l] ?? 0) * (1 + tower.aura) * (tower.type === 'dog' ? 1 + tech('dog') : 1),
    rate: (spec.rate?.[l] ?? 1) / rateMod,
    splash: (spec.splash?.[l] ?? 0) * (1 + tech('corn')),
    slow: Math.min(0.8, (spec.slow?.[l] ?? 0) + tech('ice')),
    chain: (spec.chain?.[l] ?? 0) + tech('zap'),
    income: Math.round((spec.income?.[l] ?? 0) * (1 + tech('gold'))),
    aura: spec.aura?.[l] ?? 0,
    special: tower.level === 4,
  }
}

/** Recomputes the golden hens' auras (after any build, upgrade or sale). */
function refreshAuras(state) {
  const golds = state.towers.filter((t) => t.type === 'gold')
  for (const t of state.towers) {
    t.aura = 0
    if (t.type === 'gold') continue
    for (const g of golds) {
      const s = towerStats(state, g)
      if (Math.hypot(g.c - t.c, g.r - t.r) <= s.range + 0.01) t.aura = Math.max(t.aura, s.aura)
    }
  }
}

/** What a tower cost in all (for its sale). */
export const towerSpent = (tower) => TOWER.get(tower.type).cost.slice(0, tower.level).reduce((a, b) => a + b, 0)
export const sellValue = (state, tower) => Math.floor(towerSpent(tower) * Math.min(0.95, SELL_SHARE + techOf(state, 'refund')))
export const upgradeCost = (tower) => (tower.level >= 4 ? null : TOWER.get(tower.type).cost[tower.level])

export function build(state, type, c, r) {
  const spec = TOWER.get(type)
  if (!spec || banned(state, type) || isOver(state) || !canBuildAt(state, c, r) || state.gold < spec.cost[0]) return null
  state.gold -= spec.cost[0]
  const tower = { id: state.nextId++, type, c, r, x: c + 0.5, y: r + 0.5, level: 1, cd: 0, aura: 0, target: 'first', shots: 0, kills: 0 }
  state.towers.push(tower)
  state.stats.built++
  refreshAuras(state)
  return tower
}

export function upgrade(state, id) {
  const tower = state.towers.find((t) => t.id === id)
  const cost = tower && upgradeCost(tower)
  if (!cost || isOver(state) || state.gold < cost) return false
  state.gold -= cost
  tower.level++
  refreshAuras(state)
  return true
}

export function sell(state, id) {
  const tower = state.towers.find((t) => t.id === id)
  if (!tower || isOver(state)) return false
  state.gold += sellValue(state, tower)
  state.towers = state.towers.filter((t) => t !== tower)
  refreshAuras(state)
  return true
}

export function setTargeting(state, id, mode) {
  const tower = state.towers.find((t) => t.id === id)
  if (tower) tower.target = mode
}

export const isOver = (state) => state.phase === 'won' || state.phase === 'lost'
const wavesToWin = (state) => (state.endless ? Infinity : state.map.waves)

/** Can the next wave come now (before the first, during a break, or once the current one is all out)? */
export const canCall = (state) => !isOver(state) && state.wave < wavesToWin(state) && (state.phase !== 'wave' || state.queue.length === 0)

/** Sends the next wave; early, it pays EARLY_GOLD per second the countdown had left. */
export function callWave(state) {
  if (!canCall(state)) return 0
  const early = state.phase === 'break' ? Math.floor(state.countdown * EARLY_GOLD) : state.phase === 'wave' ? 10 : 0
  state.gold += early
  state.wave++
  state.active.push(state.wave)
  for (const g of waveOf(state.map, state.wave, state.mods, state.endless ? -1 : state.map.waves)) {
    for (let i = 0; i < g.count; i++) state.queue.push({ at: state.t + g.at + i * g.gap, type: g.type, wave: state.wave })
  }
  state.queue.sort((a, b) => a.at - b.at)
  state.phase = 'wave'
  state.countdown = 0
  return early
}

/** Casts a spell (the rain on a point, in tiles). */
export function cast(state, id, x = 0, y = 0) {
  const spell = SPELL.get(id)
  if (!spell || isOver(state) || state.spells[id] > 0 || state.phase === 'ready') return false
  state.spells[id] = spell.cooldown * (1 - techOf(state, 'spells'))
  if (id === 'rain') {
    const dmg = spell.dmg * (1 + techOf(state, 'rain')) * (1 + 0.04 * state.wave)
    for (const e of state.enemies) if (Math.hypot(e.x - x, e.y - y) <= spell.radius) hit(state, e, dmg, true)
    state.fx.push({ kind: 'rain', x, y, r: spell.radius, ttl: 0.6, max: 0.6 })
  } else if (id === 'cluck') {
    for (const e of state.enemies) slow(e, spell.slow, spell.duration, state.t)
    state.fx.push({ kind: 'cluck', ttl: 0.8, max: 0.8 })
  }
  return true
}

function spawn(state, type, wave, at = null, along = null) {
  const e = ENEMY.get(type)
  const { hp, bounty } = enemyStats(state, type, wave)
  const pick = along ?? state.pathTurn++ % state.paths.length
  const enemy = {
    id: state.nextId++,
    type,
    hp,
    max: hp,
    bounty,
    speed: e.speed * (state.mods.speed ?? 1),
    armor: (e.armor ?? 0) + (state.mods.armor ?? 0),
    flying: Boolean(e.flying),
    path: pick,
    d: at ?? 0,
    x: 0,
    y: 0,
    slowUntil: 0,
    slowBy: 0,
    stunUntil: 0,
    wave,
    summonCd: 4,
    healCd: 1,
  }
  const path = enemy.flying ? state.air[pick] : state.paths[pick]
  const p = pointAt(path, enemy.d)
  enemy.x = p.x
  enemy.y = p.y
  enemy.progress = enemy.d / path.total
  state.enemies.push(enemy)
  return enemy
}

function slow(e, by, seconds, t) {
  if (by >= e.slowBy || e.slowUntil < t) e.slowBy = by
  e.slowUntil = Math.max(e.slowUntil, t + seconds)
}

/** Damages an enemy; `pierce` ignores its armor. */
function hit(state, e, dmg, pierce = false) {
  if (e.hp <= 0) return
  const done = pierce ? dmg : Math.max(dmg * 0.2, dmg - e.armor)
  e.hp -= done
  if (e.hp <= 0) {
    state.gold += e.bounty
    state.stats.gold += e.bounty
    state.stats.kills++
    // Treasure: golden hens at level 4 pay extra for what falls near them.
    for (const g of state.towers) {
      if (g.type === 'gold' && g.level === 4 && Math.hypot(g.x - e.x, g.y - e.y) <= towerStats(state, g).range) state.gold += 2
    }
    state.fx.push({ kind: 'pop', x: e.x, y: e.y, ttl: 0.4, max: 0.4, text: `+${e.bounty}` })
  }
}

function targets(state, tower, range, air) {
  return state.enemies.filter((e) => e.hp > 0 && (air || !e.flying) && Math.hypot(e.x - tower.x, e.y - tower.y) <= range)
}

function pick(list, mode, tower) {
  if (!list.length) return null
  if (mode === 'strong') return list.reduce((a, b) => (b.hp > a.hp ? b : a))
  if (mode === 'close') return list.reduce((a, b) => (Math.hypot(b.x - tower.x, b.y - tower.y) < Math.hypot(a.x - tower.x, a.y - tower.y) ? b : a))
  return list.reduce((a, b) => (b.progress > a.progress ? b : a))
}

function fire(state, tower) {
  const spec = TOWER.get(tower.type)
  const s = towerStats(state, tower)
  if (tower.type === 'gold') return false
  if (tower.type === 'ice' && s.special) {
    // Blizzard: everything around is slowed, all the time.
    for (const e of targets(state, tower, s.range, true)) slow(e, s.slow * 0.7, 0.3, state.t)
  }
  const inRange = targets(state, tower, s.range, spec.air)
  const target = pick(inRange, tower.target, tower)
  if (!target) return false
  tower.shots++
  if (tower.type === 'dog') {
    const bitten = s.special ? [target, ...inRange.filter((e) => e !== target).slice(0, 1)] : [target]
    for (const e of bitten) {
      hit(state, e, s.dmg)
      state.fx.push({ kind: 'bite', x: e.x, y: e.y, ttl: 0.18, max: 0.18 })
    }
  } else if (tower.type === 'egg') {
    const crit = s.special && tower.shots % 4 === 0
    hit(state, target, s.dmg * (crit ? 3 : 1))
    state.fx.push({ kind: 'shot', x0: tower.x, y0: tower.y, x: target.x, y: target.y, color: crit ? '#ffc934' : '#fff3d6', ttl: 0.16, max: 0.16 })
  } else if (tower.type === 'corn') {
    for (const e of state.enemies) {
      if (e.hp > 0 && !e.flying && Math.hypot(e.x - target.x, e.y - target.y) <= s.splash) {
        hit(state, e, s.dmg)
        if (s.special) e.stunUntil = Math.max(e.stunUntil, state.t + 0.35)
      }
    }
    state.fx.push({ kind: 'boom', x: target.x, y: target.y, r: s.splash, ttl: 0.35, max: 0.35 })
  } else if (tower.type === 'ice') {
    hit(state, target, s.dmg)
    slow(target, s.slow, 1.6, state.t)
    state.fx.push({ kind: 'shot', x0: tower.x, y0: tower.y, x: target.x, y: target.y, color: '#9ad8f5', ttl: 0.16, max: 0.16 })
  } else if (tower.type === 'zap') {
    const chain = [target]
    while (chain.length < s.chain) {
      const last = chain[chain.length - 1]
      const next = state.enemies
        .filter((e) => e.hp > 0 && !chain.includes(e) && Math.hypot(e.x - last.x, e.y - last.y) <= 1.6)
        .sort((a, b) => Math.hypot(a.x - last.x, a.y - last.y) - Math.hypot(b.x - last.x, b.y - last.y))[0]
      if (!next) break
      chain.push(next)
    }
    chain.forEach((e, i) => hit(state, e, s.dmg * 0.85 ** i, s.special))
    state.fx.push({ kind: 'zap', pts: [{ x: tower.x, y: tower.y }, ...chain.map((e) => ({ x: e.x, y: e.y }))], ttl: 0.2, max: 0.2 })
  }
  return true
}

/** Advances the game by `dt` seconds (call with small steps: 1/30 s or less). */
export function step(state, dt) {
  if (isOver(state)) return state
  state.t += dt
  for (const id of Object.keys(state.spells)) state.spells[id] = Math.max(0, state.spells[id] - dt)

  // Spawns.
  while (state.queue.length && state.queue[0].at <= state.t) {
    const next = state.queue.shift()
    spawn(state, next.type, next.wave)
  }

  // Enemies move, heal, summon; those at the hen house take eggs.
  for (const e of state.enemies) {
    if (e.hp <= 0) continue
    const spec = ENEMY.get(e.type)
    if (e.stunUntil <= state.t) {
      let speed = e.speed * (e.slowUntil > state.t ? 1 - e.slowBy : 1)
      if (spec.charge && e.hp < e.max / 2) speed *= 1.8
      e.d += speed * dt
    }
    const path = e.flying ? state.air[e.path] : state.paths[e.path]
    const p = pointAt(path, e.d)
    if (Math.abs(p.x - e.x) > 1e-4) e.dir = p.x > e.x ? 1 : -1
    e.x = p.x
    e.y = p.y
    e.progress = e.d / path.total
    if (spec.heal) {
      e.healCd -= dt
      if (e.healCd <= 0) {
        e.healCd = 1
        for (const o of state.enemies) if (o !== e && o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) <= 1.3) o.hp = Math.min(o.max, o.hp + o.max * spec.heal)
        state.fx.push({ kind: 'heal', x: e.x, y: e.y, ttl: 0.4, max: 0.4 })
      }
    }
    if (spec.summon) {
      e.summonCd -= dt
      if (e.summonCd <= 0) {
        e.summonCd = 6
        for (let i = 0; i < 3; i++) spawn(state, spec.summon, e.wave, Math.max(0, e.d - 0.3 * i), e.path)
      }
    }
    if (e.d >= path.total) {
      e.hp = 0
      e.leaked = true
      state.lives -= spec.lives
      state.stats.leaked += spec.lives
      state.fx.push({ kind: 'leak', ttl: 0.5, max: 0.5 })
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0)

  if (state.lives <= 0) {
    state.lives = 0
    state.phase = 'lost'
    return state
  }

  // Towers.
  for (const tower of state.towers) {
    tower.cd -= dt
    if (tower.cd <= 0 && fire(state, tower)) tower.cd = towerStats(state, tower).rate
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0)

  // Effects fade.
  for (const f of state.fx) f.ttl -= dt
  state.fx = state.fx.filter((f) => f.ttl > 0)

  // A wave (or several, called early) is over: pay, then win or break.
  if (state.phase === 'wave' && state.queue.length === 0 && state.enemies.length === 0) {
    for (const n of state.active) state.gold += WAVE_GOLD + WAVE_GOLD_PER * n
    const income = state.towers.reduce((a, t) => a + towerStats(state, t).income, 0) * state.active.length
    state.gold += income
    state.cleared = state.wave
    state.active = []
    if (state.wave >= wavesToWin(state)) state.phase = 'won'
    else {
      state.phase = 'break'
      state.countdown = WAVE_BREAK
    }
  } else if (state.phase === 'break') {
    state.countdown -= dt
    if (state.countdown <= 0) callWave(state)
  }
  return state
}

/** Stars for a won game: by eggs left. */
export function starsOf(state, at = STARS_AT) {
  if (state.phase !== 'won') return 0
  const left = state.lives / state.maxLives
  return left >= at[3] / LIVES ? 3 : left >= at[2] / LIVES ? 2 : 1
}

import {
  COLS,
  EARLY_GOLD,
  ENDLESS_GROWTH,
  ENEMIES,
  BOUNTY_GROWTH,
  CARD_EVERY,
  CARDS,
  COMBO_STEP,
  COMBO_WINDOW,
  INTEREST,
  INTEREST_CAP,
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
 *
 * Positions are in tiles on the flat grid (a tile's centre is c + 0.5,
 * r + 0.5); the screen projects them.
 */

const ENEMY = new Map(ENEMIES.map((e) => [e.id, e]))
const TOWER = new Map(TOWERS.map((t) => [t.id, t]))
const SPELL = new Map(SPELLS.map((s) => [s.id, s]))
const TECH_BY = new Map(TECH.map((t) => [t.id, t]))
const CARD = new Map(CARDS.map((c) => [c.id, c]))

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
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/* ---------- Paths and tiles ---------- */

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

/** Water (or lava) tiles of a map. */
export const waterCells = (map) => new Set((map.water ?? []).map(([c, r]) => `${c},${r}`))

/** A few decorations on the grass (a tree, a rock…): they block building. Same for everyone on a map. */
export function decorCells(map) {
  const rng = rngOf(hashOf(`${map.id}:decor`))
  const path = pathCells(map)
  const water = waterCells(map)
  const out = []
  for (let tries = 0; out.length < 5 && tries < 300; tries++) {
    const c = Math.floor(rng() * COLS)
    const r = Math.floor(rng() * ROWS)
    const key = `${c},${r}`
    // never next to the path: those are the best spots, left to the player
    const near = [-1, 0, 1].some((dc) => [-1, 0, 1].some((dr) => path.has(`${c + dc},${r + dr}`)))
    if (!near && !water.has(key) && !out.some((o) => o.key === key)) out.push({ key, c, r, icon: map.theme.deco[out.length % map.theme.deco.length] })
  }
  return out
}

/* ---------- Waves ---------- */

/** Which enemies a wave can send, from the wave they first appear, and what each costs of the wave's budget. */
const POOL = [
  ['fox', 1, 1],
  ['weasel', 3, 0.8],
  ['rat', 4, 0.32],
  ['wolf', 5, 2.6],
  ['hawk', 6, 1.1],
  ['owl', 8, 1.9],
  ['bat', 9, 0.6],
  ['boar', 12, 4.2],
  ['snake', 13, 1.4],
  ['raccoon', 15, 1.4],
  ['turtle', 16, 3],
  ['croc', 18, 5],
]
const FLYING = new Set(['hawk', 'bat'])

/** The bosses of a wave (none on most). */
export function bossesOf(n, last) {
  if (n === last) return last >= 30 ? ['king', 'eagle', 'bear'] : last >= 20 ? ['bear'] : ['king']
  if (n % 10 === 0) return [(n / 10) % 2 === 1 ? 'king' : 'eagle']
  return []
}

/**
 * A wave: groups of enemies, each { type, count, gap (s between two), at (s
 * after the wave starts) }. Same for every player for a map and wave number.
 */
export function waveOf(map, n, mods = {}, last = map.waves) {
  const rng = rngOf(hashOf(`${map.id}:${n}:${mods.seed ?? ''}`))
  const budget = 6 + 2.4 * n + 0.045 * n * n
  const pool = POOL.filter(([id, from]) => n >= from || (id === 'hawk' && mods.birds && n >= 2) || (id === map.favor && n >= 10))
  const groups = []
  const fresh = pool.find(([, from]) => from === n)
  const picks = []
  if (fresh) picks.push(fresh)
  while (picks.length < Math.min(pool.length, n < 3 ? 1 : n < 9 ? 2 : 3)) {
    const p = pool[Math.floor(rng() * pool.length)]
    if (!picks.includes(p)) picks.push(p)
  }
  const add = (id) => {
    const p = POOL.find(([x]) => x === id)
    if (!picks.includes(p)) picks.push(p)
  }
  if (mods.birds && n >= 2) add('hawk')
  if (map.favor && n >= 10 && n % 2 === 0) add(map.favor)
  let at = 0
  picks.forEach(([type, , cost], i) => {
    // Newcomers and flyers come in smaller numbers.
    const share =
      (budget / picks.length) * (FLYING.has(type) ? 0.5 : 1) * (fresh && type === fresh[0] && n > 5 ? 0.6 : 1) * (type === map.favor ? 0.5 : 1)
    const count = Math.max(1, Math.round(share / cost))
    const speed = ENEMY.get(type).speed
    const gap = type === 'rat' || type === 'bat' ? 0.35 : Math.max(0.55, 1.2 / speed)
    groups.push({ type, count, gap, at })
    at += count * gap * (i === 0 ? 0.6 : 0.8)
  })
  for (const boss of bossesOf(n, last)) {
    groups.push({ type: boss, count: 1, gap: 1, at: at + 1 })
    at += 4
  }
  return groups
}

/** A lasting upgrade's total effect. */
export const techOf = (state, id) => (state.tech?.[id] ?? 0) * (TECH_BY.get(id)?.per ?? 0)

/** An enemy's health and bounty at a wave. */
export function enemyStats(state, type, n) {
  const e = ENEMY.get(type)
  const over = state.endless ? Math.max(0, n - state.map.waves) : 0
  // A harder map is a little tougher from the start, and grows much faster.
  const hard = state.map.hard
  // Bosses are already huge: they grow slower with the waves.
  const growth = ((1 + HP_GROWTH * hard * (n - 1)) * (1 + HP_CURVE * hard * (n - 1) ** 2)) ** (e.boss ? 0.6 : 1)
  const hp = e.hp * (1 + 0.3 * (hard - 1)) * growth * (state.mods.hp ?? 1) * (1 + ENDLESS_GROWTH) ** over
  const bounty = Math.round(e.bounty * (1 + BOUNTY_GROWTH * (n - 1)) * (state.mods.bounty ?? 1) * (1 + techOf(state, 'bounty')))
  return { hp, bounty: Math.max(1, bounty) }
}

/* ---------- The game ---------- */

/**
 * A new game on `map`. Options: tech (the workshop's levels), mods (a
 * twist's), endless, waves (how many to win; the map's by default), seed,
 * towers (the ids the player may build; all by default).
 */
export function newGame(map, { tech = {}, mods = {}, endless = false, waves = map.waves, seed = 1, towers = null } = {}) {
  const allMods = { ...(map.mods ?? {}), ...mods }
  const lives = allMods.lives ?? LIVES + (tech.lives ?? 0) * TECH_BY.get('lives').per
  return {
    map: { ...map, waves },
    mods: allMods,
    tech,
    endless,
    allowed: new Set(towers ?? TOWERS.map((t) => t.id)),
    rng: rngOf(seed),
    paths: map.paths.map(pathOf),
    air: map.paths.map((p) => pathOf([p[0], p[p.length - 1]])),
    pathSet: pathCells(map),
    waterSet: waterCells(map),
    decorSet: new Set(decorCells(map).map((d) => d.key)),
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
    shells: [],
    fires: [],
    fx: [],
    spells: Object.fromEntries(SPELLS.map((s) => [s.id, 0])),
    nextId: 1,
    pathTurn: 0,
    stats: { kills: 0, leaked: 0, gold: 0, built: 0, stolen: 0, spells: 0, maxTowers: 0, early: 0, interest: 0, combos: 0, bestCombo: 0, cards: [], types: [] },
    perks: freshPerks(),
    draft: null,
    combo: { n: 0, until: 0 },
    src: null,
  }
}

/** What the cards picked so far add up to. */
const freshPerks = () => ({ dmg: 0, rate: 0, range: 0, bounty: 0, interest: 0, spells: 0, discount: 0, mud: 0, rust: 0, crit: 0, combo: 0, tower: {} })

const towerAt = (state, c, r) => state.towers.find((t) => t.c === c && t.r === r)
export const towerSpec = (id) => TOWER.get(id)
export const banned = (state, id) => state.mods.banned === id || !state.allowed.has(id)

/**
 * Can a tower go on this tile? Path traps go on the path, ducks may go on
 * water, the rest on free grass. Without `type`, any tower at all.
 */
export function canBuildAt(state, c, r, type = null) {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS || towerAt(state, c, r) || state.decorSet.has(`${c},${r}`)) return false
  const key = `${c},${r}`
  const spec = type && TOWER.get(type)
  if (state.pathSet.has(key)) return Boolean(spec?.onPath) || (!type && state.allowed.has('honey'))
  if (state.waterSet.has(key)) return Boolean(spec?.swims) || (!type && state.allowed.has('duck'))
  return !spec?.onPath
}

/** What a tower does at its level, with the workshop, the map and its neighbours' auras. */
export function towerStats(state, tower) {
  const spec = TOWER.get(tower.type)
  const l = tower.level - 1
  const tech = (id) => techOf(state, id)
  // Level 4 is one of two: the special (a) or the branch (b, plain numbers).
  const b = tower.level === 4 && tower.branch === 'b' ? spec.branch.mul : {}
  const m = (k) => b[k] ?? 1
  const perks = state.perks ?? freshPerks()
  const own = perks.tower[tower.type] ?? 0
  const range = spec.range[l] * (spec.onPath ? 1 : (state.mods.range ?? 1)) * (tower.type === 'egg' ? 1 + tech('egg') : 1) * m('range') * (1 + perks.range + own * 0.3)
  const rateMod = tower.type === 'ice' ? 1 : (state.mods.rate ?? 1)
  const dmgTech = { dog: tech('dog'), duck: tech('duck'), turkey: tech('turkey') }[tower.type] ?? 0
  const boost = (1 + perks.dmg) * (1 + own)
  return {
    range,
    minRange: spec.minRange ?? 0,
    dmg: (spec.dmg?.[l] ?? 0) * (1 + tower.aura) * (1 + dmgTech) * m('dmg') * boost,
    rate: ((spec.rate?.[l] ?? 1) * m('rate')) / rateMod / (1 + tower.haste) / (1 + perks.rate),
    splash: (spec.splash?.[l] ?? 0) * (1 + (tower.type === 'corn' ? tech('corn') : 0)) * m('splash'),
    slow: Math.min(0.85, (spec.slow?.[l] ?? 0) + (tower.type === 'ice' ? tech('ice') : 0) + (b.slow ?? 0)),
    chain: Math.max(1, (spec.chain?.[l] ?? 0) + tech('zap') + (b.chain ?? 0)),
    income: Math.round((spec.income?.[l] ?? 0) * (1 + tech('gold')) * m('income')),
    aura: spec.aura?.[l] ?? 0,
    haste: (spec.haste?.[l] ?? 0) * m('haste'),
    push: (spec.push?.[l] ?? 0) * m('push'),
    poison: (spec.poison?.[l] ?? 0) * (1 + tower.aura) * (1 + tech('hive')) * boost,
    stacks: (spec.stacks?.[l] ?? 0) + (b.stacks ?? 0),
    ramp: spec.ramp?.[l] ?? 0,
    special: tower.level === 4 && tower.branch !== 'b',
  }
}

/** Recomputes the auras: golden hens (damage) and roosters (speed), after any build, upgrade or sale. */
function refreshAuras(state) {
  const golds = state.towers.filter((t) => t.type === 'gold')
  const roosters = state.towers.filter((t) => t.type === 'rooster')
  for (const t of state.towers) {
    t.aura = 0
    t.haste = 0
  }
  for (const t of state.towers) {
    if (t.type === 'gold' || t.type === 'rooster') continue
    for (const g of golds) {
      const s = towerStats(state, g)
      if (Math.hypot(g.c - t.c, g.r - t.r) <= s.range + 0.01) t.aura = Math.max(t.aura, s.aura)
    }
    for (const g of roosters) {
      const s = towerStats(state, g)
      if (Math.hypot(g.c - t.c, g.r - t.r) <= s.range + 0.01) t.haste = Math.max(t.haste, s.haste)
    }
  }
}

/** What a tower cost in all (for its sale). */
export const towerSpent = (tower) => tower.spent ?? TOWER.get(tower.type).cost.slice(0, tower.level).reduce((a, b) => a + b, 0)
export const sellValue = (state, tower) => Math.floor(towerSpent(tower) * Math.min(0.95, SELL_SHARE + techOf(state, 'refund')))
const discounted = (state, cost) => Math.round(cost * (1 - (state?.perks?.discount ?? 0)))
export const upgradeCost = (tower, state = null) => (tower.level >= 4 ? null : discounted(state, TOWER.get(tower.type).cost[tower.level]))
export const buildCost = (state, type) => discounted(state, TOWER.get(type).cost[0])

export function build(state, type, c, r) {
  const spec = TOWER.get(type)
  const cost = spec && buildCost(state, type)
  if (!spec || banned(state, type) || isOver(state) || !canBuildAt(state, c, r, type) || state.gold < cost) return null
  state.gold -= cost
  const tower = { id: state.nextId++, type, c, r, x: c + 0.5, y: r + 0.5, level: 1, cd: 0, aura: 0, haste: 0, target: spec.target ?? 'first', shots: 0, heat: 0, beam: null, branch: null, dealt: 0, kills: 0, spent: cost, born: state.t }
  state.towers.push(tower)
  state.stats.built++
  state.stats.maxTowers = Math.max(state.stats.maxTowers, state.towers.length)
  if (!state.stats.types.includes(type)) state.stats.types.push(type)
  state.fx.push({ kind: 'levelup', x: tower.x, y: tower.y, ttl: 0.5, max: 0.5 })
  refreshAuras(state)
  return tower
}

/** Upgrades a tower; from level 3, `branch` picks its level 4 ('a': the special, 'b': the branch). */
export function upgrade(state, id, branch = 'a') {
  const tower = state.towers.find((t) => t.id === id)
  const cost = tower && upgradeCost(tower, state)
  if (!cost || isOver(state) || state.gold < cost) return false
  state.gold -= cost
  tower.spent = (tower.spent ?? 0) + cost
  tower.level++
  if (tower.level === 4) tower.branch = branch === 'b' ? 'b' : 'a'
  refreshAuras(state)
  state.fx.push({ kind: 'levelup', x: tower.x, y: tower.y, ttl: 0.7, max: 0.7, big: tower.level === 4 })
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
export const canCall = (state) => !isOver(state) && !state.draft && state.wave < wavesToWin(state) && (state.phase !== 'wave' || state.queue.length === 0)

/** Sends the next wave; early, it pays EARLY_GOLD per second the countdown had left. */
export function callWave(state) {
  if (!canCall(state)) return 0
  const early = state.phase === 'break' ? Math.floor(state.countdown * EARLY_GOLD) : state.phase === 'wave' ? 10 : 0
  state.gold += early
  state.stats.early += early
  if (early > 0) state.fx.push({ kind: 'gain', text: `+${early} 🪙 en avance !`, ttl: 1.2, max: 1.2 })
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
  state.spells[id] = spell.cooldown * (1 - techOf(state, 'spells')) * (1 - (state.perks?.spells ?? 0))
  state.stats.spells++
  state.src = null
  if (id === 'rain') {
    const dmg = spell.dmg * (1 + techOf(state, 'rain')) * (1 + 0.04 * state.wave)
    for (const e of state.enemies) if (Math.hypot(e.x - x, e.y - y) <= spell.radius) hit(state, e, dmg, { pierce: true, kind: 'splash' })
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
    speed: e.speed * (state.mods.speed ?? 1) * (1 - (state.perks?.mud ?? 0)),
    armor: Math.max(0, (e.armor ?? 0) + (state.mods.armor ?? 0) - (state.perks?.rust ?? 0)),
    flying: Boolean(e.flying),
    hidden: Boolean(e.hidden),
    seen: !e.hidden,
    path: pick,
    d: at ?? 0,
    x: 0,
    y: 0,
    dir: 1,
    slowUntil: 0,
    slowBy: 0,
    stunUntil: 0,
    poison: null,
    wave,
    summonCd: 4,
    healCd: 1,
    acc: 0,
    numAt: 0,
    hitAt: -1,
    crit: false,
  }
  const path = enemy.flying ? state.air[pick] : state.paths[pick]
  const p = pointAt(path, enemy.d)
  enemy.x = p.x
  enemy.y = p.y
  enemy.progress = enemy.d / path.total
  state.enemies.push(enemy)
  if (e.boss && at == null) state.fx.push({ kind: 'boss', text: e.label, icon: e.icon, ttl: 2.2, max: 2.2 })
  return enemy
}

function slow(e, by, seconds, t) {
  if (by >= e.slowBy || e.slowUntil < t) e.slowBy = by
  e.slowUntil = Math.max(e.slowUntil, t + seconds)
}

/**
 * Damages an enemy. `pierce` ignores its armor; `kind` ('shot', 'splash',
 * 'poison', 'beam') matters to shells; `boss` multiplies against bosses.
 */
function hit(state, e, dmg, { pierce = false, kind = 'shot', boss = 1, big = false } = {}) {
  if (e.hp <= 0) return
  const spec = ENEMY.get(e.type)
  let done = pierce ? dmg : Math.max(dmg * 0.2, dmg - e.armor)
  if (spec.shell && kind === 'shot') done *= spec.shell
  if (spec.boss) done *= boss
  const crit = kind !== 'poison' && (state.perks?.crit ?? 0) > 0 && state.rng() < state.perks.crit
  if (crit) done *= 2
  done = Math.min(done, e.hp)
  e.hp -= done
  // For the numbers that pop up, and the game's best tower.
  e.acc += done
  if (kind !== 'poison') e.hitAt = state.t
  if (crit || big) e.crit = true
  if (state.src) state.src.dealt += done
  if (e.hp <= 0) kill(state, e)
}

function kill(state, e) {
  const bounty = Math.round(e.bounty * (1 + (state.perks?.bounty ?? 0)))
  state.gold += bounty
  state.stats.gold += bounty
  state.stats.kills++
  if (state.src) state.src.kills++
  // Combos: kills close together.
  const combo = state.combo
  combo.n = combo.until >= state.t ? combo.n + 1 : 1
  combo.until = state.t + COMBO_WINDOW
  state.stats.bestCombo = Math.max(state.stats.bestCombo, combo.n)
  if (combo.n % COMBO_STEP === 0) {
    // Small money, big show: 2 pieces per step of the combo, 10 at most.
    const pay = Math.min(10, 2 * (combo.n / COMBO_STEP)) * (1 + (state.perks?.combo ?? 0))
    state.gold += pay
    state.stats.combos += pay
    state.fx.push({ kind: 'combo', n: combo.n, text: `×${combo.n} COMBO ! +${pay} 🪙`, ttl: 1.1, max: 1.1 })
  }
  // Treasure: golden hens at level 4 pay extra for what falls near them.
  for (const g of state.towers) {
    if (g.type === 'gold' && g.level === 4 && dist(g, e) <= towerStats(state, g).range) state.gold += 2
  }
  // Swarm: the poison jumps to the nearest neighbour.
  if (e.poison?.spread) {
    const next = state.enemies.filter((o) => o !== e && o.hp > 0 && dist(o, e) <= 1.5).sort((a, b) => dist(a, e) - dist(b, e))[0]
    if (next) next.poison = { ...e.poison, until: state.t + 4 }
  }
  state.fx.push({ kind: 'pop', x: e.x, y: e.y, ttl: 0.5, max: 0.5, text: `+${bounty}` })
  state.fx.push({ kind: 'coin', x: e.x, y: e.y, ttl: 0.7, max: 0.7 })
  if (e.acc > 0) {
    state.fx.push({ kind: 'num', x: e.x, y: e.y, text: String(Math.round(e.acc)), crit: e.crit, ttl: 0.7, max: 0.7 })
    e.acc = 0
  }
}

/** Can this tower see this enemy? Snakes hide unless close or near a rooster. */
const visible = (tower, e) => e.seen || dist(tower, e) <= 1.3

function targets(state, tower, s, air) {
  return state.enemies.filter((e) => {
    if (e.hp <= 0 || (!air && e.flying) || !visible(tower, e)) return false
    const d = dist(e, tower)
    return d <= s.range && d >= s.minRange
  })
}

function pick(list, mode, tower) {
  if (!list.length) return null
  if (mode === 'strong') return list.reduce((a, b) => (b.hp > a.hp ? b : a))
  if (mode === 'close') return list.reduce((a, b) => (dist(b, tower) < dist(a, tower) ? b : a))
  return list.reduce((a, b) => (b.progress > a.progress ? b : a))
}

/** One tower's turn; true when it fired (its cooldown starts). */
function fire(state, tower, dt) {
  const spec = TOWER.get(tower.type)
  const s = towerStats(state, tower)
  if (tower.type === 'gold' || tower.type === 'rooster') return false
  if (tower.type === 'honey') {
    // A trap on the path: everything walking in it sticks.
    for (const e of targets(state, tower, s, false)) {
      slow(e, s.slow, 0.25, state.t)
      if (s.special) hit(state, e, 14 * (1 + state.wave * 0.05) * dt, { pierce: true, kind: 'poison' })
    }
    return false
  }
  if (tower.type === 'ice' && s.special) {
    // Blizzard: everything around is slowed, all the time.
    for (const e of targets(state, tower, s, true)) slow(e, s.slow * 0.7, 0.3, state.t)
  }
  const inRange = targets(state, tower, s, spec.air)
  const target = pick(inRange, tower.target, tower)
  if (tower.type === 'sun' && (!target || target !== tower.beam)) tower.heat = 0
  tower.beam = tower.type === 'sun' ? target : null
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
    hit(state, target, s.dmg * (crit ? 3 : 1), { big: crit })
    state.fx.push({ kind: 'shot', x0: tower.x, y0: tower.y, x: target.x, y: target.y, color: crit ? '#ffc934' : '#fff3d6', ttl: 0.16, max: 0.16 })
  } else if (tower.type === 'duck') {
    hit(state, target, s.dmg, { pierce: s.special, boss: s.special ? 1.5 : 1 })
    state.fx.push({ kind: 'snipe', x0: tower.x, y0: tower.y, x: target.x, y: target.y, ttl: 0.2, max: 0.2 })
  } else if (tower.type === 'corn') {
    for (const e of state.enemies) {
      if (e.hp > 0 && !e.flying && dist(e, target) <= s.splash) {
        hit(state, e, s.dmg, { kind: 'splash' })
        if (s.special) e.stunUntil = Math.max(e.stunUntil, state.t + 0.35)
      }
    }
    state.fx.push({ kind: 'boom', x: target.x, y: target.y, r: s.splash, ttl: 0.35, max: 0.35 })
  } else if (tower.type === 'turkey') {
    // A shell: it lands 0.8 s later where the target was.
    state.shells.push({ x: target.x, y: target.y, at: state.t + 0.8, dmg: s.dmg, r: s.splash, fire: s.special, src: tower })
    state.fx.push({ kind: 'mortar', x0: tower.x, y0: tower.y, x: target.x, y: target.y, ttl: 0.8, max: 0.8 })
  } else if (tower.type === 'ice') {
    hit(state, target, s.dmg)
    slow(target, s.slow, 1.6, state.t)
    state.fx.push({ kind: 'shot', x0: tower.x, y0: tower.y, x: target.x, y: target.y, color: '#9ad8f5', ttl: 0.16, max: 0.16 })
  } else if (tower.type === 'zap') {
    const chain = [target]
    while (chain.length < s.chain) {
      const last = chain[chain.length - 1]
      const next = state.enemies
        .filter((e) => e.hp > 0 && !chain.includes(e) && dist(e, last) <= 1.6)
        .sort((a, b) => dist(a, last) - dist(b, last))[0]
      if (!next) break
      chain.push(next)
    }
    chain.forEach((e, i) => hit(state, e, s.dmg * 0.85 ** i, { pierce: s.special, kind: 'beam' }))
    state.fx.push({ kind: 'zap', pts: [{ x: tower.x, y: tower.y }, ...chain.map((e) => ({ x: e.x, y: e.y }))], ttl: 0.2, max: 0.2 })
  } else if (tower.type === 'hive') {
    const p = target.poison && target.poison.until > state.t ? target.poison : { dps: 0, stacks: 0 }
    target.poison = { dps: Math.max(p.dps, s.poison), stacks: Math.min(s.stacks, p.stacks + 1), until: state.t + 4, spread: s.special, src: tower }
    state.fx.push({ kind: 'bee', x0: tower.x, y0: tower.y, x: target.x, y: target.y, ttl: 0.3, max: 0.3 })
  } else if (tower.type === 'cow') {
    for (const e of inRange) {
      hit(state, e, s.dmg, { kind: 'splash' })
      // Each enemy is kicked back three times at most (no endless ping-pong).
      const boss = ENEMY.get(e.type).boss
      if ((e.kicked ?? 0) < 3) {
        e.kicked = (e.kicked ?? 0) + 1
        e.d = Math.max(0, e.d - s.push * (boss ? 0.25 : 1))
      }
      if (s.special) e.stunUntil = Math.max(e.stunUntil, state.t + 0.5)
    }
    state.fx.push({ kind: 'kick', x: tower.x, y: tower.y, r: s.range, ttl: 0.3, max: 0.3 })
  } else if (tower.type === 'sun') {
    tower.heat = Math.min(s.ramp, tower.heat + s.rate / 1.5)
    hit(state, target, s.dmg * s.rate * (1 + tower.heat), { kind: 'beam' })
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

  // Who can be seen: roosters unmask what hides near them.
  const roosters = state.towers.filter((t) => t.type === 'rooster')
  for (const e of state.enemies) {
    if (!e.hidden) continue
    e.seen = roosters.some((r) => dist(r, e) <= (r.level === 4 ? 3 : towerStats(state, r).range))
  }

  // Enemies move, heal, summon, suffer poison; those at the hen house take eggs.
  state.src = null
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
    // On screen (isometric) an enemy faces right when it goes towards +x or −y.
    if (Math.abs(p.x - e.x) > 1e-4) e.dir = p.x - e.x > 0 ? 1 : -1
    e.x = p.x
    e.y = p.y
    e.progress = e.d / path.total
    if (spec.regen) e.hp = Math.min(e.max, e.hp + e.max * spec.regen * dt)
    if (e.poison) {
      if (e.poison.until <= state.t) e.poison = null
      else {
        state.src = e.poison.src ?? null
        hit(state, e, e.poison.dps * e.poison.stacks * dt, { pierce: true, kind: 'poison' })
      }
      if (e.hp <= 0) continue
    }
    if (spec.heal) {
      e.healCd -= dt
      if (e.healCd <= 0) {
        e.healCd = 1
        for (const o of state.enemies) if (o !== e && o.hp > 0 && dist(o, e) <= 1.3) o.hp = Math.min(o.max, o.hp + o.max * spec.heal)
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
      if (spec.steal) {
        const stolen = Math.min(state.gold, Math.max(10, Math.floor(state.gold * spec.steal)))
        state.gold -= stolen
        state.stats.stolen += stolen
        state.fx.push({ kind: 'stolen', text: `−${stolen} 🪙`, ttl: 1, max: 1 })
      }
      state.fx.push({ kind: 'leak', ttl: 0.5, max: 0.5 })
    }
  }

  // Shells land; fires burn.
  for (const sh of state.shells) {
    if (sh.at > state.t) continue
    state.src = sh.src ?? null
    for (const e of state.enemies) if (e.hp > 0 && !e.flying && Math.hypot(e.x - sh.x, e.y - sh.y) <= sh.r) hit(state, e, sh.dmg, { kind: 'splash' })
    if (sh.fire) state.fires.push({ x: sh.x, y: sh.y, r: sh.r * 0.8, until: state.t + 2, dps: sh.dmg * 0.3, src: sh.src })
    state.fx.push({ kind: 'boom', x: sh.x, y: sh.y, r: sh.r, ttl: 0.4, max: 0.4, big: true })
    sh.done = true
  }
  state.shells = state.shells.filter((sh) => !sh.done)
  for (const f of state.fires) {
    state.src = f.src ?? null
    for (const e of state.enemies) if (e.hp > 0 && !e.flying && Math.hypot(e.x - f.x, e.y - f.y) <= f.r) hit(state, e, f.dps * dt, { pierce: true, kind: 'poison' })
  }
  state.fires = state.fires.filter((f) => f.until > state.t)
  state.enemies = state.enemies.filter((e) => e.hp > 0)

  if (state.lives <= 0) {
    state.lives = 0
    state.phase = 'lost'
    return state
  }

  // Towers.
  for (const tower of state.towers) {
    tower.cd -= dt
    state.src = tower
    if (tower.cd <= 0 && fire(state, tower, dt)) tower.cd = towerStats(state, tower).rate
  }
  state.src = null
  // Damage numbers: what each enemy took, a few times a second.
  for (const e of state.enemies) {
    if (e.acc >= 1 && e.numAt <= state.t && e.hp > 0) {
      state.fx.push({ kind: 'num', x: e.x, y: e.y, text: String(Math.round(e.acc)), crit: e.crit, ttl: 0.7, max: 0.7 })
      e.acc = 0
      e.crit = false
      e.numAt = state.t + 0.4
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0)

  // Effects fade.
  for (const f of state.fx) f.ttl -= dt
  state.fx = state.fx.filter((f) => f.ttl > 0)

  // A wave (or several, called early) is over: pay, then win or break.
  if (state.phase === 'wave' && state.queue.length === 0 && state.enemies.length === 0 && state.shells.length === 0) {
    // Interest first, on what was kept through the wave.
    const rate = INTEREST * (1 + (state.perks?.interest ?? 0))
    const interest = Math.min(INTEREST_CAP * (1 + (state.perks?.interest ?? 0)), Math.floor(state.gold * rate))
    if (interest > 0) {
      state.gold += interest
      state.stats.interest += interest
      state.fx.push({ kind: 'gain', text: `🏦 +${interest} 🪙 d’intérêts`, ttl: 1.4, max: 1.4 })
    }
    for (const n of state.active) state.gold += WAVE_GOLD + WAVE_GOLD_PER * n
    const income = state.towers.reduce((a, t) => a + towerStats(state, t).income, 0) * state.active.length
    state.gold += income
    state.cleared = state.wave
    state.active = []
    if (state.wave >= wavesToWin(state)) state.phase = 'won'
    else {
      state.phase = 'break'
      state.countdown = WAVE_BREAK
      if (state.cleared % CARD_EVERY === 0) state.draft = drawCards(state)
    }
  } else if (state.phase === 'break' && !state.draft) {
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

/* ---------- Cards ---------- */

/** Three cards to pick from (a tower card names one of the towers on the board, or one the player may build). */
export function drawCards(state) {
  const built = [...new Set(state.towers.map((t) => t.type))]
  const pool = CARDS.filter((c) => !c.tower).map((c) => ({ id: c.id }))
  const types = built.length ? built : [...state.allowed]
  for (const type of types) pool.push({ id: 'tower', tower: type })
  const out = []
  while (out.length < 3 && pool.length) {
    const i = Math.floor(state.rng() * pool.length)
    const [card] = pool.splice(i, 1)
    // Never two tower cards in one draw.
    if (card.tower && out.some((c) => c.tower)) continue
    out.push(card)
  }
  return out
}

/** Picks card `index` of the draw; its effect lasts the whole game. */
export function pickCard(state, index) {
  const card = state.draft?.[index]
  if (!card) return false
  const spec = CARD.get(card.id)
  const p = state.perks
  for (const [k, v] of Object.entries(spec.perk)) {
    if (k === 'gold') state.gold += v
    else if (k === 'lives') {
      state.lives += v
      state.maxLives += v
    } else if (k === 'spells') {
      p.spells = Math.min(0.6, p.spells + v)
      for (const id of Object.keys(state.spells)) state.spells[id] = 0
    } else p[k] += v
  }
  if (card.tower) p.tower[card.tower] = (p.tower[card.tower] ?? 0) + 0.35
  // Slower and weaker for what is already on the board too.
  if (spec.perk.mud || spec.perk.rust) {
    for (const e of state.enemies) {
      e.speed *= 1 - (spec.perk.mud ?? 0)
      e.armor = Math.max(0, e.armor - (spec.perk.rust ?? 0))
    }
  }
  state.stats.cards.push(card.tower ? `tower:${card.tower}` : card.id)
  state.draft = null
  refreshAuras(state)
  return true
}

/** The tower that did the most this game (damage, then kills), or null. */
export const bestTower = (state) => state.towers.reduce((a, t) => (!a || t.dealt > a.dealt ? t : a), null)

/** The challenges a finished game met (ids), from CHALLENGES. */
export function challengesMet(state, ids) {
  if (state.phase !== 'won') return []
  return ids.filter((id) => {
    if (id === 'perfect') return state.lives >= state.maxLives
    if (id === 'few') return state.stats.maxTowers <= 6
    if (id === 'nospell') return state.stats.spells === 0
    if (id.startsWith('no-')) return !state.stats.types.includes(id.slice(3))
    return false
  })
}

import { FINALE as XMAS_FINALE } from '../config/christmas.js'
import { COSMIC, LEGEND_DECOR, LEGEND_HEN, PLATINUM, PLATINUM_BONUS } from '../config/legend.js'
import { APEX_CROWN, APEX_HEN } from '../config/apotheosis.js'
import { RED_SPEED } from '../config/matrix.js'
import { matrixOf, redOpen, snapshot, validMatrix } from './matrix.js'
import { MASTERY_AT, OFFLINE_MAX_HOURS, SWAPS, TALENT_MAX_LEVEL, TALENTS, talentPrice, talentTotal } from '../config/feathers.js'
import {
  BOSS_BASE_HP,
  BOSS_WIN_POINTS,
  FAMILY_EVENT_GAUGE,
  FAMILY_EVENT_GOAL,
  FAMILY_EVENT_PODIUM,
  SEASON_DECOR,
  BOSS_GROWTH,
  BOSS_REWARD_SECONDS,
  BOSS_SECONDS,
  BOSS_TRIES,
  MAX_SETS,
  SET_NAME_MAX,
  SET_SITUATIONS,
  BOSSES,
  BUILDING_REVEAL,
  EXPEDITION_SHARE,
  EXPEDITIONS,
  FRAGMENT_LEGENDARY,
  FRAGMENTS_FOR_EGG,
  MAX_EXPEDITIONS,
  NIGHT_HEN_CHANCE,
  STAR_DUPES,
  STAR_LEVEL,
  STAR_SCALE,
  BUILDINGS,
  CALENDAR,
  CALENDAR_FLOOR,
  COLLECTION_BONUS,
  COOP_EVENTS,
  FAMILY_TIERS,
  ORDER_KINDS,
  ORDER_REWARD_FLOOR,
  ORDER_REWARD_SECONDS,
  ORDERS_PER_DAY,
  COOP_SKINS,
  COOP_UPGRADES,
  COST_GROWTH,
  DUPLICATE_SECONDS,
  FEATHER_BASE,
  FED_CAP_HOURS,
  FED_MINUTES,
  GOLDEN_STAYS,
  FED_MULTIPLIER,
  FEED_COST,
  OMELETTE_FLOOR,
  OMELETTE_SECONDS,
  TROPHY_XP,
  TROPHY_XP_CAP,
  FEATHER_BONUS,
  FRENZY_MULTIPLIER,
  FRENZY_SECONDS,
  GOLDEN_REWARDS,
  HATCH_FLOOR,
  HATCH_GROWTH,
  HATCH_SECONDS,
  HEN_LEVEL_STEP,
  HEN_MAX_LEVEL,
  HEN_RARITIES,
  HEN_SLOTS,
  MARKET_DAILY_CAP,
  MARKET_FLOOR,
  MARKET_SECONDS_PER_TOKEN,
  HEN_DUOS,
  MASS_FROM,
  MILESTONES,
  OFFLINE_CAP,
  OFFLINE_SHARE,
  PERKS,
  RAIN_SECONDS,
  SETTLE_SHARE,
  SPECIAL_HENS,
  TROPHIES,
  TROPHY_BONUS,
  UNLOCKS,
} from '../config/coop.js'
import { DECOS, MAX_DECOS } from '../config/farm.js'
import { BOOSTS, BOOST_CAP, BOOST_MAX, MANAGER_COST, MANAGER_SHARE } from '../config/boosts.js'
import { SECRETS, SECRET_IDS } from '../config/secrets.js'
import { BLESSING_BOOST, COUNCIL_EVENTS } from '../config/council.js'
import { CHALLENGES, RELICS, RELIC_CHANCE, RELIC_MAX_LEVEL, RELIC_RARITY, RELIC_SETS, RELIC_SLOTS, RESEARCH, RESEARCH_GROWTH, RESEARCH_TIERS } from '../config/lab.js'
import { freshDefense, validDefense } from './defense/progress.js'
import { fameBonus, freshPark, validPark } from './park/park.js'
import { foxTake, freshFarm, giveDeco, growLand, jobBoosts, landFeathers, validFarm } from './farm.js'
import { BOSS_RELIC_EVERY, BOSS_TROPHY_LEVEL, CONSTELLATIONS, STARS_PER, WORLDS } from '../config/worlds.js'
import { PITY, drawCoopPrize } from './wheel.js'
import { gardenEffect, validGarden, validStocks } from './garden.js'
import { chestItem, essenceGain, essenceMultiplier, finishTower, summitEffect, summitOf, summitOpen, towerOf, validSummit } from './summit.js'
import { addWorld, advanceWorlds, isOpen, perkOf, starBonus, validWorlds, worldFarmBonus, worldLevel, worldPerk, worldPps, worldsFarmBonus } from './worlds.js'

/** Pure rules of the coop. State is plain data; every function returns a new state. */

const byId = (list) => new Map(list.map((item) => [item.id, item]))
const BUILDING = byId(BUILDINGS)
const UPGRADE = byId(COOP_UPGRADES)
const HEN = byId(SPECIAL_HENS)
const SKIN = byId(COOP_SKINS)
const PERK = byId(PERKS)
const TALENT = byId(TALENTS)
const TROPHY = byId(TROPHIES)

export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10)

/** The part of a move that a move resets. */
function freshRun(perks = [], before = {}) {
  const memory = perks.includes('nest-memory')
  const buildings = memory ? { nest: 10, perch: 5 } : {}
  // « Mémoire du domaine »: a tenth of every building stays.
  if (perks.includes('nest-memory-2')) {
    for (const [id, n] of Object.entries(before)) {
      const kept = Math.floor(n * 0.1)
      if (kept > (buildings[id] ?? 0)) buildings[id] = kept
    }
  }
  return {
    eggs: 0,
    total: 0,
    buildings,
    upgrades: [],
    frenzyUntil: 0,
    rainUntil: 0,
  }
}

/** The very first farm: a nest already laying, the welcome gift. */
export function welcomeCoop(now = 0) {
  return { ...freshCoop(now), buildings: { nest: 1 }, revealed: ['nest'] }
}

export function freshCoop(now = 0) {
  return {
    ...freshRun(),
    lifetime: 0,
    taps: 0,
    revealed: [],
    hens: {},
    equipped: [],
    skins: ['classic', 'farm'],
    skin: { hen: 'classic', decor: 'farm' },
    trophies: [],
    golden: 0,
    moves: 0,
    feathers: 0,
    perks: [],
    market: { day: dayOf(now), sold: 0 },
    seen: now,
    ...LATER_FIELDS(),
  }
}

/** Fields added after the first version of the coop, with their defaults. */
const LATER_FIELDS = () => ({
  hatched: 0,
  bought: 0,
  bestPps: 0,
  played: 0,
  tickets: 0,
  orders: null,
  calendar: { last: null, streak: 0 },
  week: { id: '', start: 0 },
  family: { week: '', claimed: [] },
  worlds: {},
  world: 'farm',
  lastRun: 0,
  grain: 0,
  fedUntil: 0,
  expeditions: [],
  fragments: 0,
  bosses: {},
  dupes: {},
  month: { id: '', start: 0 },
  event: { id: '', start: 0 },
  claims: [],
  trades: {},
  legendAt: 0,
  legendSeen: false,
  /** L'Apothéose (config/apotheosis.js): when every platinum trophy was won, and whether its finale was seen. */
  apexAt: 0,
  apexSeen: false,
  /** La pilule (config/matrix.js): the choice after the Apothéose, the red run, the wand. */
  matrix: null,
  talents: {},
  sets: [],
  duos: [],
  farm: null,
  featherSpent: 0,
  featherSwaps: { day: '', ticket: 0, fragment: 0 },
  wheelDay: '',
  wheelDry: 0,
  boosts: {},
  activeBoosts: [],
  managers: {},
  secrets: [],
  counters: {},
  research: { levels: {}, current: null },
  relics: { owned: {}, worn: [] },
  challenge: null,
  challengesDone: [],
  garden: null,
  stocks: {},
  platinum: [],
  cosmic: 0,
  wshop: { day: '', n: {} },
  wsteps: [],
  summit: null,
  /** Resets done by the game on old saves (see RESETS): a new coop needs none of them. */
  resets: RESETS.length,
  defense: freshDefense(),
  park: freshPark(),
})

/** A saved coop from an older version, with the fields added since. */
export function upgradeCoop(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw
  const done = Number.isInteger(raw.resets) ? raw.resets : 0
  let coop = { ...LATER_FIELDS(), ...raw }
  for (let i = done; i < RESETS.length; i++) coop = RESETS[i](coop)
  return { ...coop, resets: Math.max(done, RESETS.length) }
}

/** Takes a world back to closed: its portal, buildings, boss and steps (decorations won stay in the shed). */
function closeWorld(coop, id) {
  if (!coop.worlds?.[id]) return coop
  const { [id]: _world, ...worlds } = coop.worlds
  const { [id]: _boss, ...bosses } = coop.bosses ?? {}
  return {
    ...coop,
    worlds,
    bosses,
    world: coop.world === id ? 'farm' : coop.world,
    wsteps: (coop.wsteps ?? []).filter((key) => !key.startsWith(`${id}:`)),
    // Hens away in that world come back to the farm with their haul.
    expeditions: (coop.expeditions ?? []).map((e) => (e.place === id ? { ...e, place: 'farm' } : e)),
  }
}

/**
 * One-time resets of old saves, in order; `coop.resets` counts the ones done.
 * 1. 15 Dec 2026: the Pays des Songes became much harder; every player starts it again.
 */
const RESETS = [(coop) => closeWorld(coop, 'dream')]

const has = (coop, perk) => coop.perks.includes(perk)
export const henSlots = (coop) => HEN_SLOTS + (has(coop, 'fourth-slot') ? 1 : 0) + (has(coop, 'fifth-slot') ? 1 : 0)
/** A talent's level (config/feathers.js). */
export const talent = (coop, id) => coop.talents?.[id] ?? 0
export const maxExpeditions = (coop) => MAX_EXPEDITIONS + (has(coop, 'traveler') ? 1 : 0)
export const bossTries = (coop) => BOSS_TRIES + (has(coop, 'warrior-heart') ? 1 : 0)
export const starDupes = (coop) => (has(coop, 'soft-fusion') ? 2 : STAR_DUPES)
export const fedMinutes = (coop) => FED_MINUTES * (has(coop, 'eternal-feeder') ? 2 : 1)
export const goldenStays = (coop) => GOLDEN_STAYS * (has(coop, 'rolling-egg') ? 2 : 1)

export function validCoop(value) {
  if (!value || typeof value !== 'object') return false
  const num = (n) => Number.isFinite(n) && n >= 0
  const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max
  if (![value.eggs, value.total, value.lifetime, value.frenzyUntil, value.rainUntil, value.seen].every(num)) return false
  if (value.total > value.lifetime * (1 + 1e-9) + 1) return false
  // Feathers grow with the cube root of the eggs laid: the late game passes a billion (Transcendance, moves).
  if (![value.taps, value.golden, value.moves, value.feathers].every((n) => int(n, Number.MAX_SAFE_INTEGER))) return false
  const isMap = (m) => Boolean(m) && typeof m === 'object' && !Array.isArray(m)
  if (!isMap(value.buildings) || !isMap(value.hens)) return false
  for (const [id, n] of Object.entries(value.buildings)) if (!BUILDING.has(id) || !int(n, 10000)) return false
  for (const [id, n] of Object.entries(value.hens)) if (!HEN.has(id) || !int(n, STAR_LEVEL) || n < 1) return false
  const listOk = (list, known) =>
    Array.isArray(list) && list.length <= known.size && new Set(list).size === list.length && list.every((id) => known.has(id))
  if (!listOk(value.upgrades, UPGRADE) || !listOk(value.revealed, BUILDING) || !listOk(value.skins, SKIN)) return false
  if (!listOk(value.trophies, TROPHY) || !listOk(value.perks, PERK)) return false
  if (value.perks.reduce((acc, id) => acc + PERK.get(id).cost, 0) > value.feathers) return false
  if (!listOk(value.equipped, HEN) || value.equipped.length > henSlots(value) || !value.equipped.every((id) => value.hens[id])) return false
  const { skin } = value
  if (!skin || !value.skins.includes(skin.hen) || !value.skins.includes(skin.decor)) return false
  if (SKIN.get(skin.hen).kind !== 'hen' || SKIN.get(skin.decor).kind !== 'decor') return false
  const m = value.market
  const day = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  if (!(isMap(m) && day(m.day) && int(m.sold, MARKET_DAILY_CAP))) return false
  if (![value.hatched, value.bought, value.tickets].every((n) => int(n, 1e12))) return false
  if (![value.played, value.bestPps, value.lastRun, value.grain, value.fedUntil].every(num)) return false
  const cal = value.calendar
  if (!isMap(cal) || !(cal.last === null || day(cal.last)) || !int(cal.streak, 1e6)) return false
  const week = value.week
  if (!isMap(week) || typeof week.id !== 'string' || week.id.length > 10 || !num(week.start) || week.start > value.lifetime) return false
  const fam = value.family
  if (!isMap(fam) || typeof fam.week !== 'string' || !Array.isArray(fam.claimed) || fam.claimed.length > FAMILY_TIERS.length) return false
  if (!fam.claimed.every((i) => int(i, FAMILY_TIERS.length - 1))) return false
  if (!validWorlds(value.worlds)) return false
  if (!int(value.fragments, 1e6) || !isMap(value.dupes) || !isMap(value.bosses)) return false
  if (!Object.entries(value.dupes).every(([id, n]) => HEN.has(id) && int(n, 1e6))) return false
  const places = (id) => id === 'farm' || Boolean(value.worlds[id])
  for (const [id, b] of Object.entries(value.bosses)) {
    if (!BOSSES[id] || !places(id) || !isMap(b) || !int(b.level, 1e4) || b.level < 1 || !day(b.day) || !int(b.tries, BOSS_TRIES + 1)) return false
    if (b.best !== undefined && !(num(b.best) && b.best <= 1)) return false
    if (b.won !== undefined && typeof b.won !== 'boolean') return false
  }
  for (const key of ['month', 'event']) {
    const m = value[key]
    if (!isMap(m) || typeof m.id !== 'string' || m.id.length > 10 || !num(m.start) || m.start > value.lifetime) return false
  }
  if (!num(value.legendAt) || !int(value.cosmic, COSMIC.max) || typeof value.legendSeen !== 'boolean') return false
  if (!num(value.apexAt) || typeof value.apexSeen !== 'boolean') return false
  if (!validMatrix(value.matrix)) return false
  if (!isMap(value.talents) || !Object.entries(value.talents).every(([id, n]) => TALENT.has(id) && int(n, TALENT.get(id).max ?? TALENT_MAX_LEVEL))) return false
  if (!['shards', 'chest', 'climb'].every((k) => value.featherSwaps?.[k] === undefined || int(value.featherSwaps[k], 100))) return false
  const sw = value.featherSwaps
  if (!int(value.featherSpent, Number.MAX_SAFE_INTEGER) || !isMap(sw) || !(sw.day === '' || day(sw.day)) || !int(sw.ticket, 100) || !int(sw.fragment, 100)) return false
  if (freeFeathers(value) < 0) return false
  if (!int(value.wheelDry, PITY)) return false
  if (!isMap(value.boosts) || !Object.entries(value.boosts).every(([id, n]) => BOOST.has(id) && int(n, BOOST_MAX))) return false
  if (!Array.isArray(value.activeBoosts) || value.activeBoosts.length > BOOSTS.length) return false
  if (!value.activeBoosts.every((b) => isMap(b) && BOOST.has(b.id) && num(b.until))) return false
  if (!isMap(value.managers) || !Object.entries(value.managers).every(([id, on]) => BUILDING.has(id) && typeof on === 'boolean')) return false
  if (!Array.isArray(value.secrets) || !value.secrets.every((id) => SECRET_IDS.has(id))) return false
  if (!validLab(value)) return false
  if (!validGarden(value.garden) || !validStocks(value.stocks)) return false
  if (!isMap(value.counters) || !Object.values(value.counters).every((n) => int(n, 1e9))) return false
  if (typeof value.wheelDay !== 'string' || (value.wheelDay && !/^\d{4}-\d{2}-\d{2}$/.test(value.wheelDay))) return false
  if (!validFarm(value.farm)) return false
  const ws = value.wshop
  if (!isMap(ws) || !(ws.day === '' || day(ws.day)) || !isMap(ws.n) || !Object.entries(ws.n).every(([k, n]) => k.length <= 40 && int(n, 10))) return false
  if (!validDefense(value.defense)) return false
  if (!validPark(value.park)) return false
  if (!Array.isArray(value.wsteps) || value.wsteps.length > 60 || !value.wsteps.every((k) => typeof k === 'string' && k.length <= 20)) return false
  const jobs = Object.keys(value.farm?.jobs ?? {})
  if (jobs.length > henSlots(value) || !jobs.every((id) => value.hens[id])) return false
  if (!Array.isArray(value.duos) || !value.duos.every((id) => HEN_DUOS.some((d) => d.id === id)) || new Set(value.duos).size !== value.duos.length) return false
  if (!Array.isArray(value.sets) || value.sets.length > MAX_SETS) return false
  for (const set of value.sets) {
    if (!isMap(set) || typeof set.name !== 'string' || set.name.length < 1 || set.name.length > SET_NAME_MAX) return false
    if (!SET_SITUATIONS.some((t) => t.icon === set.icon) || !Array.isArray(set.hens) || set.hens.length > 6) return false
    if (!set.hens.every((id) => HEN.has(id)) || new Set(set.hens).size !== set.hens.length) return false
  }
  if (!Array.isArray(value.platinum) || value.platinum.length > PLATINUM.length || !value.platinum.every((id) => PLATINUM.some((t) => t.id === id))) return false
  if (new Set(value.platinum).size !== value.platinum.length) return false
  if (!Array.isArray(value.claims) || value.claims.length > 100 || !value.claims.every((c) => typeof c === 'string' && c.length <= 40)) return false
  if (!isMap(value.trades) || Object.keys(value.trades).length > 200) return false
  if (!Object.entries(value.trades).every(([id, state]) => id.length <= 60 && (state === 'sent' || state === 'done'))) return false
  const ex = value.expeditions
  if (!Array.isArray(ex) || ex.length > MAX_EXPEDITIONS + 1 || new Set(ex.map((e) => e?.hen)).size !== ex.length) return false
  for (const e of ex) {
    if (!isMap(e) || !value.hens[e.hen] || value.equipped.includes(e.hen) || !places(e.place)) return false
    if (![e.start, e.end, e.amount].every(num) || e.end < e.start || !int(e.tickets, 10) || !int(e.fragments, 10)) return false
  }
  if (value.world !== 'farm' && !value.worlds[value.world]) return false
  if (!validSummit(value.summit)) return false
  const o = value.orders
  if (o === null) return true
  return (
    isMap(o) && day(o.day) && Array.isArray(o.list) && o.list.length <= ORDERS_PER_DAY &&
    o.list.every((order) => isMap(order) && ORDER_KINDS.some((k) => k.id === order.kind) && num(order.goal)) &&
    isMap(o.base) && Object.values(o.base).every(num) &&
    Array.isArray(o.claimed) && o.claimed.every((i) => int(i, ORDERS_PER_DAY - 1))
  )
}

/* ---------- What is shown: the coop opens up step by step ---------- */

export const unlocked = (coop, part) => coop.lifetime >= UNLOCKS[part] || (part === 'prestige' && coop.moves > 0)

export const owned = (coop, id) => coop.buildings[id] ?? 0

/** What the farm's buildings cost, the desert's perk off. */
export const costFactor = (coop) => (coop ? (1 - worldPerk(coop, 'cost')) * (1 - Math.min(0.6, lasting(coop, 'cost_'))) : 1)
export const buildingCost = (id, count, coop = null) => Math.ceil(BUILDING.get(id).cost * COST_GROWTH ** count * costFactor(coop))

/** Buildings to show: the ones revealed, plus the next one as a mystery. */
export function visibleBuildings(coop) {
  const shown = BUILDINGS.filter((b) => coop.revealed.includes(b.id) || owned(coop, b.id) > 0)
  const next = BUILDINGS.find((b) => !shown.includes(b))
  return { shown, next: next ?? null }
}

/* ---------- Bonuses ---------- */

/** How settled the hens are after a move: 0 right after it, 1 once the coop laid SETTLE_SHARE of the last one. */
export function settling(coop) {
  if (!(coop.lastRun > 0)) return 1
  // The Déménageuse speeds it up (read without settling, which it changes).
  const faster = Math.min(0.75, rawHenSum(coop, 'settle') + lasting(coop, 'settle'))
  return Math.min(1, coop.total / (coop.lastRun * SETTLE_SHARE * (1 - faster)))
}

/** Sum of one bonus of the equipped hens, by level, not settled. */
function rawHenSum(coop, key) {
  return coop.equipped.reduce((acc, id) => acc + (HEN.get(id).bonus[key] ?? 0) * levelScale(coop.hens[id]), 0)
}

/** A bonus of the equipped hens (settled), e.g. 'orders' or 'rain'. */
export const henSum = (coop, key) => sum(henBonuses(coop), key)

/** What the equipped hens add to a world: its own share plus the share for all worlds. */
export const worldHenBonus = (coop, id) =>
  henBonuses(coop).reduce((acc, bonus) => acc + (bonus.worlds?.[id] ?? 0) + (bonus.worlds?.all ?? 0), 0)

/** A hen's bonus factor by level: +HEN_LEVEL_STEP a level, and more once starred. */
export const levelScale = (level = 1) => (level >= STAR_LEVEL ? STAR_SCALE : 1 + HEN_LEVEL_STEP * (level - 1))

/** Bonuses of equipped hens, scaled by their level and by how settled they are. */
function scaled(raw, scale) {
  const bonus = {}
  for (const [key, value] of Object.entries(raw)) {
    bonus[key] = typeof value === 'number' ? value * scale : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, v * scale]))
  }
  return bonus
}

/** Duos whose two hens are on the perch (config/coop.js HEN_DUOS). */
export const activeDuos = (coop) => HEN_DUOS.filter((duo) => duo.hens.every((id) => coop.equipped.includes(id)))

function henBonuses(coop) {
  if (coop.challenge?.id === 'no-hens') return []
  const settled = settling(coop)
  return [
    ...coop.equipped.map((id) => scaled(HEN.get(id).bonus, levelScale(coop.hens[id]) * settled)),
    ...activeDuos(coop).map((duo) => scaled(duo.bonus, settled)),
  ]
}
const sum = (bonuses, key) => bonuses.reduce((acc, bonus) => acc + (bonus[key] ?? 0), 0)

/** Effective bonus of one hen at its level, for display. */
export function henScale(coop, id) {
  return levelScale(coop.hens[id])
}

export const milestoneCount = (count) => MILESTONES.filter((m) => count >= m).length
/** Level of a building (1 to 5): one more per milestone reached. */
export const buildingLevel = (count) => 1 + milestoneCount(count)

/** Mass effect of a small building: +`mass` per one owned beyond MASS_FROM. */
export const massBonus = (coop, id) => (BUILDING.get(id).mass ?? 0) * Math.max(0, owned(coop, id) - MASS_FROM)

const BOOST = new Map(BOOSTS.map((b) => [b.id, b]))
const boostsCache = new WeakMap()
/** What hens at work add to each building (domain/farm.js), computed once per coop. */
export function workBoosts(coop) {
  if (!coop.farm?.jobs) return {}
  if (!boostsCache.has(coop)) boostsCache.set(coop, jobBoosts(coop))
  return boostsCache.get(coop)
}

export function buildingPps(coop, id) {
  const count = owned(coop, id)
  if (!count) return 0
  let mult = 2 ** milestoneCount(count) * (1 + massBonus(coop, id)) * (1 + (workBoosts(coop)[id] ?? 0))
  for (const upgradeId of coop.upgrades) if (UPGRADE.get(upgradeId).building === id) mult *= 2
  mult *= 1 + henBonuses(coop).reduce((acc, bonus) => acc + (bonus.buildings?.[id] ?? 0), 0)
  // The city's perk: buildings run by a manager lay more.
  if (coop.managers?.[id]) mult *= 1 + worldPerk(coop, 'managed')
  return BUILDING.get(id).pps * count * mult
}

/** Global multiplier: hens, trophies and golden feathers. */
/**
 * Caches per coop object (coops are never changed in place): the farm screen
 * asks the same figures many times a render; small phones feel it.
 */
const memo = (fn) => {
  const cache = new WeakMap()
  return (coop) => {
    if (!coop || typeof coop !== 'object') return fn(coop)
    if (!cache.has(coop)) cache.set(coop, fn(coop))
    return cache.get(coop)
  }
}

export const globalMultiplier = memo(globalMultiplierOf)
function globalMultiplierOf(coop) {
  return (
    (1 + sum(henBonuses(coop), 'production') + sum(henBonuses(coop), 'pack') * coop.equipped.length) *
    (1 + TROPHY_BONUS * (1 + henSum(coop, 'trophies')) * coop.trophies.length) *
    (1 + FEATHER_BONUS * (1 + henSum(coop, 'feathers')) * coop.feathers) *
    (1 + collectionBonus(coop)) *
    (1 + worldsFarmBonus(coop)) *
    (1 + PLATINUM_BONUS * (coop.platinum?.length ?? 0)) *
    (coop.apexAt ? APEX_CROWN : 1) *
    (coop.matrix?.choice === 'red' ? RED_SPEED : 1) *
    (1 + 0.05 * talent(coop, 'prod')) *
    1.2 ** talent(coop, 'm-prod') *
    (1 + COSMIC.bonus * (coop.cosmic ?? 0)) *
    (1 + fameBonus(coop)) *
    (1 + lasting(coop, 'prod')) *
    (1 + starBonus(coop, 'prod')) *
    essenceMultiplier(coop)
  )
}

/**
 * Every bonus the coop stacks, grouped for the « Mes bonus » sheet. Each line
 * is { label, value, detail? }; `value` is ready to show.
 */
export function bonusSummary(coop, now = Date.now()) {
  const pct = (x) => `+${Math.round(x * 1000) / 10} %`.replace('.', ',')
  const times = (x) => `×${(Math.round(x * 100) / 100).toString().replace('.', ',')}`
  const settled = settling(coop)
  const henProd = sum(henBonuses(coop), 'production') + sum(henBonuses(coop), 'pack') * coop.equipped.length
  const trophies = TROPHY_BONUS * (1 + henSum(coop, 'trophies')) * coop.trophies.length
  const feathers = FEATHER_BONUS * (1 + henSum(coop, 'feathers')) * coop.feathers
  const prod = [
    ['🐔 Poules au perchoir', henProd, activeDuos(coop).length ? `dont duos : ${activeDuos(coop).map((d) => `${d.icon} ${d.label}`).join(', ')}` : undefined],
    ['🏆 Trophées', trophies, `${coop.trophies.length} trophée${coop.trophies.length > 1 ? 's' : ''}`],
    ['🪶 Plumes d’or', feathers, `${coop.feathers} plume${coop.feathers > 1 ? 's' : ''}`],
    ['📚 Collections', collectionBonus(coop)],
    ['🌍 Mondes', worldsFarmBonus(coop)],
    ['💠 Platine', PLATINUM_BONUS * (coop.platinum?.length ?? 0)],
    ...(coop.apexAt ? [['👑 Couronne de platine', APEX_CROWN - 1]] : []),
    ...(coop.matrix?.choice === 'red' ? [['🔴 Mémoire de la Matrice', RED_SPEED - 1]] : []),
    ['🎓 Talent production', 0.05 * talent(coop, 'prod')],
    ...(talent(coop, 'm-prod') ? [['🌋 Maîtrise de la ponte', 1.2 ** talent(coop, 'm-prod') - 1]] : []),
    ['🌌 Cosmos', COSMIC.bonus * (coop.cosmic ?? 0)],
    ['🦖 Poule Park', fameBonus(coop)],
    ['🌟 Essence', essenceMultiplier(coop) - 1, coop.summit?.essence ? `${coop.summit.essence} Essence` : undefined],
  ]
    .filter(([, value]) => value > 0)
    .map(([label, value, detail]) => ({ label, value: pct(value), detail }))
  const buildings = BUILDINGS.filter((b) => owned(coop, b.id) > 0).map((b) => {
    const count = owned(coop, b.id)
    const upgrades = coop.upgrades.filter((u) => UPGRADE.get(u).building === b.id).length
    const hens = henBonuses(coop).reduce((acc, bonus) => acc + (bonus.buildings?.[b.id] ?? 0), 0)
    const parts = [
      milestoneCount(count) && `paliers ×${2 ** milestoneCount(count)}`,
      upgrades && `améliorations ×${2 ** upgrades}`,
      hens > 0 && `poules ${pct(hens)}`,
      massBonus(coop, b.id) > 0 && `masse ${pct(massBonus(coop, b.id))}`,
      workBoosts(coop)[b.id] > 0 && `poules au travail ${pct(workBoosts(coop)[b.id])}`,
    ].filter(Boolean)
    const mult = 2 ** milestoneCount(count) * 2 ** upgrades * (1 + hens) * (1 + massBonus(coop, b.id)) * (1 + (workBoosts(coop)[b.id] ?? 0))
    return { label: `${b.icon} ${b.label} (${count})`, value: times(mult), detail: parts.join(' · ') || 'aucun bonus' }
  })
  const events = []
  if (now < coop.frenzyUntil) events.push({ label: '⚡ Frénésie', value: times(frenzyMultiplier(coop)) })
  if (isFed(coop, now)) events.push({ label: '🌾 Poules nourries', value: times(FED_MULTIPLIER) })
  for (const b of runningBoosts(coop, now)) events.push({ label: `${b.icon} Boost ${b.label}`, value: `${times(b.factor ?? 1)} · ${Math.ceil(b.left / 60000)} min` })
  if (settled < 1) events.push({ label: '🚚 Installation après déménagement', value: `${Math.floor(settled * 100)} %`, detail: 'Les bonus des poules et des collections montent avec' })
  const tapBase = tapValue(coop, 0) / eventMultiplier(coop, 0)
  const worlds = WORLDS.filter((w) => isOpen(coop, w.id)).map((w) => ({
    label: `${w.icon} ${w.label} (niv. ${worldLevel(coop, w.id)})`,
    value: `${w.perk.minus ? '−' : '+'}${Math.round(perkOf(coop, w.id) * 100)} %`,
    detail: `${w.perk.label} · et production ${pct(worldFarmBonus(coop, w.id))}`,
  }))
  for (const c of CONSTELLATIONS) {
    const n = coop.worlds?.nebula?.stars?.[c.id] ?? 0
    if (n) worlds.push({ label: `${c.icon} ${c.label} (${n}/${STARS_PER} étoiles)`, value: pct(c.per * n + (n >= STARS_PER ? c.full : 0)), detail: c.detail })
  }
  return {
    total: times(globalMultiplier(coop)),
    worlds,
    production: prod,
    buildings,
    events,
    others: [
      { label: '👆 Œufs par toucher', value: tapBase >= 1000 ? `${Math.round(tapBase).toLocaleString('fr-FR')}` : `${Math.round(tapBase * 10) / 10}`.replace('.', ',') },
      goldenTapChance(coop) > 0 && { label: '✨ Touchers en or (×20)', value: pct(goldenTapChance(coop)).slice(1), detail: 'Chance par toucher' },
      { label: '🥚 Œufs dorés', value: times(goldenSpeed(coop)), detail: 'Vitesse d’apparition' },
      { label: '⚡ Durée de la frénésie', value: `${Math.round(frenzySeconds(coop))} s` },
      { label: '🌙 Hors ligne', value: `${Math.round(offlineShare(coop) * 100)} %`, detail: `jusqu’à ${Math.round(offlineCap(coop) / 3600)} h d’absence` },
      { label: '🐔 Places au perchoir', value: String(henSlots(coop)) },
    ].filter(Boolean),
  }
}

/** Hen collections, by rarity: done when every hen of it (event hens aside) is owned. */
export function collections(coop) {
  return HEN_RARITIES.map((rarity) => {
    const hens = SPECIAL_HENS.filter((hen) => hen.rarity === rarity.id && !hen.event && !hen.night)
    const got = hens.filter((hen) => coop.hens[hen.id]).length
    return { ...rarity, got, total: hens.length, done: got === hens.length, bonus: COLLECTION_BONUS[rarity.id] }
  })
}
export const collectionBonus = (coop) => collections(coop).reduce((acc, c) => acc + (c.done ? c.bonus : 0), 0) * settling(coop)

/** Production per second, without the temporary frenzy. */
export const production = memo(productionOf)
function productionOf(coop) {
  return BUILDINGS.reduce((acc, b) => acc + buildingPps(coop, b.id), 0) * globalMultiplier(coop)
}

export const isFed = (coop, now) => now < coop.fedUntil
/** Eggs a second right now: production with the frenzy, the fed hens and the running Ponte boosts (as tick lays them). */
export const liveProduction = (coop, now) => production(coop) * eventMultiplier(coop, now) * Math.min(BOOST_CAP, boostFactor(coop, now, 'prod'))
/** The frenzy's multiplier (×3, more with the lab's party chemistry). */
export const frenzyMultiplier = (coop) => FRENZY_MULTIPLIER + lasting(coop, 'frenzyPower')
export const eventMultiplier = (coop, now) => (now < coop.frenzyUntil ? frenzyMultiplier(coop) : 1) * (isFed(coop, now) ? FED_MULTIPLIER : 1)

/* ---------- Boosts (config/boosts.js) ---------- */

/** The product of the active boosts of a kind ('prod', 'tap', 'golden') at `now`. */
export function boostFactor(coop, now, kind) {
  let factor = 1
  for (const b of coop.activeBoosts ?? []) {
    const boost = BOOST.get(b.id)
    if (boost?.kind === kind && now < b.until) factor *= boost.factor
  }
  return factor
}

/** Boosts still running at `now`, with their time left (ms). */
export const runningBoosts = (coop, now) =>
  (coop.activeBoosts ?? []).filter((b) => now < b.until).map((b) => ({ ...BOOST.get(b.id), left: b.until - now }))

/** Puts boosts in the bag. */
export function addBoost(coop, id, n = 1) {
  if (!BOOST.has(id)) return coop
  return { ...coop, boosts: { ...coop.boosts, [id]: Math.min(BOOST_MAX, (coop.boosts?.[id] ?? 0) + n) } }
}

/** Uses a boost from the bag: a timed one starts (or runs longer), a warp lays its hours now. */
export function useBoost(coop, id, now) {
  const boost = BOOST.get(id)
  if (!boost || !(coop.boosts?.[id] > 0)) return null
  const boosts = { ...coop.boosts, [id]: coop.boosts[id] - 1 }
  if (!boosts[id]) delete boosts[id]
  if (boost.warpHours) {
    const eggs = production(coop) * boost.warpHours * 3600
    return { coop: gain({ ...coop, boosts }, eggs), eggs }
  }
  const active = (coop.activeBoosts ?? []).filter((b) => now < b.until)
  const running = active.find((b) => b.id === id)
  const until = Math.max(running?.until ?? now, now) + boost.minutes * 60_000 * (1 + lasting(coop, 'boost'))
  const activeBoosts = running ? active.map((b) => (b.id === id ? { id, until } : b)) : [...active, { id, until }]
  return { coop: { ...coop, boosts, activeBoosts }, eggs: 0 }
}

/* ---------- Research, relics, challenges (config/lab.js) ---------- */

const RESEARCH_BY = new Map(RESEARCH.map((r) => [r.id, r]))
const RELIC = new Map(RELICS.map((r) => [r.id, r]))
const CHALLENGE = new Map(CHALLENGES.map((x) => [x.id, x]))

export const labLevel = (coop, id) => coop.research?.levels?.[id] ?? 0
export const relicLevel = (coop, id) => coop.relics?.owned?.[id] ?? 0

/** Relic sets fully worn. */
export const wornSets = (coop) =>
  Object.keys(RELIC_SETS).filter((set) => RELICS.filter((r) => r.set === set).every((r) => coop.relics?.worn?.includes(r.id)))

/** What research, worn relics (and their sets) and won challenges add, for a key. */
export function lasting(coop, key) {
  let total = 0
  for (const r of RESEARCH) total += (r[key] ?? 0) * labLevel(coop, r.id)
  for (const id of coop.relics?.worn ?? []) total += (RELIC.get(id)?.[key] ?? 0) * (1 + 0.5 * (relicLevel(coop, id) - 1))
  for (const set of wornSets(coop)) total += RELIC_SETS[set].bonus[key] ?? 0
  if (key === 'prod') for (const id of coop.challengesDone ?? []) total += CHALLENGE.get(id)?.prod ?? 0
  // Ripe plants of the garden count while they last (domain/garden.js), read once a minute.
  if (coop.garden) total += gardenEffect(coop, key, Math.floor(Date.now() / 60_000) * 60_000)
  // Le Sommet: Vertus, worn equipment, the tower's best floor.
  if (coop.summit) total += summitEffect(coop, key)
  return total
}

export const researchCost = (coop, id) => Math.ceil(RESEARCH_BY.get(id).cost * RESEARCH_GROWTH ** labLevel(coop, id))
export const researchHours = (coop, id) => {
  const r = RESEARCH_BY.get(id)
  return r.hours[Math.min(r.hours.length - 1, labLevel(coop, id))] * (1 - Math.min(0.6, lasting(coop, 'labSpeed')))
}

/** Research levels done in all. */
export const researchDone = (coop) => Object.values(coop.research?.levels ?? {}).reduce((a, n) => a + n, 0)
/** Whether a floor of the tree is open. */
export const tierOpen = (coop, tier) => researchDone(coop) >= (RESEARCH_TIERS[tier] ?? Infinity)
/**
 * Why a research can't be started (null when it can, eggs aside): its floor
 * is closed, it needs another research first, or the other doctrine was chosen.
 */
export function researchLock(coop, id) {
  const r = RESEARCH_BY.get(id)
  if (!r) return 'unknown'
  if (!tierOpen(coop, r.tier ?? 1)) return 'tier'
  if (r.requires && labLevel(coop, r.requires[0]) < r.requires[1]) return 'requires'
  if (r.excludes && labLevel(coop, r.excludes) > 0) return 'excluded'
  return null
}

/** Starts a research (one at a time) with eggs. */
export function startResearch(coop, id, now) {
  const r = RESEARCH_BY.get(id)
  if (!r || coop.research?.current || researchLock(coop, id) || labLevel(coop, id) >= r.max || coop.eggs < researchCost(coop, id)) return null
  return { ...coop, eggs: coop.eggs - researchCost(coop, id), research: { ...coop.research, current: { id, until: now + researchHours(coop, id) * 3_600_000 } } }
}

/** A research done at `now` goes up a level. Returns { coop, done } (done: the research, or null). */
export function finishResearch(coop, now) {
  const current = coop.research?.current
  if (!current || now < current.until) return { coop, done: null }
  const levels = { ...coop.research.levels, [current.id]: labLevel(coop, current.id) + 1 }
  return { coop: { ...coop, research: { levels, current: null } }, done: RESEARCH_BY.get(current.id) }
}

/** Speeds the research up with golden feathers: one feather per hour left (rounded up). */
export const rushCost = (coop, now) => (coop.research?.current ? Math.max(1, Math.ceil((coop.research.current.until - now) / 3_600_000)) : 0)
export function rushResearch(coop, now) {
  const cost = rushCost(coop, now)
  if (!cost || freeFeathers(coop) < cost) return null
  return finishResearch({ ...coop, featherSpent: (coop.featherSpent ?? 0) + cost, research: { ...coop.research, current: { ...coop.research.current, until: now } } }, now).coop
}

/** A relic an expedition may bring back. */
export function rollRelic(trip, roll, rollRarity, rollPick) {
  if (roll >= (RELIC_CHANCE[trip] ?? 0)) return null
  let acc = 0
  let rarity = 'common'
  for (const [r, p] of Object.entries(RELIC_RARITY)) {
    acc += p
    if (rollRarity < acc) {
      rarity = r
      break
    }
  }
  const pool = RELICS.filter((r) => r.rarity === rarity)
  return pool[Math.min(pool.length - 1, Math.floor(rollPick * pool.length))]
}

/** A relic found: new, or one level up (up to RELIC_MAX_LEVEL). */
export function addRelic(coop, id) {
  const relics = coop.relics ?? { owned: {}, worn: [] }
  const level = Math.min(RELIC_MAX_LEVEL, (relics.owned[id] ?? 0) + 1)
  const worn = relics.worn.length < RELIC_SLOTS && !relics.worn.includes(id) ? [...relics.worn, id] : relics.worn
  return { ...coop, relics: { owned: { ...relics.owned, [id]: level }, worn } }
}

/** Wears or takes off a relic owned. */
export function toggleRelic(coop, id) {
  const relics = coop.relics
  if (!relics?.owned[id]) return coop
  if (relics.worn.includes(id)) return { ...coop, relics: { ...relics, worn: relics.worn.filter((x) => x !== id) } }
  if (relics.worn.length >= RELIC_SLOTS) return coop
  return { ...coop, relics: { ...relics, worn: [...relics.worn, id] } }
}

/** How the challenge of this run stands: won (reward given), lost (out of time) or still on. */
export function checkChallenge(coop) {
  const ch = coop.challenge && CHALLENGE.get(coop.challenge.id)
  if (!ch) return { coop, won: null, lost: null }
  if (coop.total >= ch.goal) {
    return { coop: { ...coop, challenge: null, challengesDone: [...(coop.challengesDone ?? []), ch.id], feathers: coop.feathers + ch.feathers }, won: ch, lost: null }
  }
  if (ch.hours && coop.played - coop.challenge.played > ch.hours * 3600) return { coop: { ...coop, challenge: null }, won: null, lost: ch }
  return { coop, won: null, lost: null }
}

/** Gives up the challenge of this run (the run goes on, without the rule). */
export const quitChallenge = (coop) => ({ ...coop, challenge: null })

function validLab(value) {
  const isMap = (m) => Boolean(m) && typeof m === 'object' && !Array.isArray(m)
  const num = (n) => Number.isFinite(n) && n >= 0
  const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max
  const r = value.research
  if (!isMap(r) || !isMap(r.levels)) return false
  if (!Object.entries(r.levels).every(([id, n]) => RESEARCH_BY.has(id) && int(n, RESEARCH_BY.get(id).max))) return false
  if (r.current !== null && !(isMap(r.current) && RESEARCH_BY.has(r.current.id) && num(r.current.until))) return false
  const rel = value.relics
  if (!isMap(rel) || !isMap(rel.owned) || !Array.isArray(rel.worn) || rel.worn.length > RELIC_SLOTS) return false
  if (!Object.entries(rel.owned).every(([id, n]) => RELIC.has(id) && int(n, RELIC_MAX_LEVEL) && n >= 1)) return false
  if (!rel.worn.every((id) => rel.owned[id])) return false
  if (value.challenge !== null && !(isMap(value.challenge) && CHALLENGE.has(value.challenge.id) && num(value.challenge.played))) return false
  return Array.isArray(value.challengesDone) && value.challengesDone.every((id) => CHALLENGE.has(id))
}

/* ---------- The Legends' Council (config/council.js) ---------- */

const COUNCIL = new Map(COUNCIL_EVENTS.map((e) => [e.id, e]))
export const councilKind = (event) => COUNCIL.get(event.kind)

/** The product of the council's running events for a key ('prod', 'tap', 'golden'). */
export function councilFactor(events, now, key) {
  let factor = 1
  for (const e of events ?? []) if (now < e.until && now >= (e.at || 0)) factor *= COUNCIL.get(e.kind)?.[key] ?? 1
  return factor
}

const claimKey = (prefix, id) => `${prefix}:${id.slice(0, 10)}_${id.slice(-8)}`

/** A council event's one-off gift (a frenzy, a boost), taken once per farm. Returns { coop, event } or null. */
export function takeCouncilGift(coop, event, now) {
  const kind = COUNCIL.get(event.kind)
  const key = claimKey('cl', event.id)
  if (!kind || now >= event.until || (!kind.frenzy && !kind.boost) || coop.claims.includes(key)) return null
  let next = { ...coop, claims: [...coop.claims.slice(-99), key] }
  if (kind.frenzy) next = { ...next, frenzyUntil: Math.max(next.frenzyUntil, now) + frenzySeconds(next) * 1000 }
  if (kind.boost) next = addBoost(next, kind.boost)
  return { coop: next, event: kind }
}

/** A legend's blessing for this farm, taken once. */
export function takeBlessing(coop, blessing) {
  const key = claimKey('bl', blessing.id)
  if (coop.claims.includes(key)) return null
  return addBoost({ ...coop, claims: [...coop.claims.slice(-99), key] }, BLESSING_BOOST)
}

/* ---------- Secret achievements (config/secrets.js) ---------- */

const SECRET = new Map(SECRETS.map((x) => [x.id, x]))

/** Unlocks a secret (once) and gives its boost. Returns { coop, secret } or null. */
export function unlockSecret(coop, id) {
  const secret = SECRET.get(id)
  if (!secret || coop.secrets?.includes(id)) return null
  return { coop: addBoost({ ...coop, secrets: [...(coop.secrets ?? []), id] }, secret.reward), secret }
}

/** Secrets the farm's state shows (time-based ones come from the store). */
export function stateSecrets(coop, now) {
  const found = []
  const decos = coop.farm?.deco?.length ?? 0
  if (decos >= 30) found.push('decorator')
  if ((coop.farm?.paths?.length ?? 0) >= 40) found.push('road-builder')
  if (activeDuos(coop).length >= 2) found.push('double-duo')
  if ((coop.counters?.foxChased ?? 0) >= 10) found.push('fox-hunter')
  if ((coop.counters?.foxLost ?? 0) >= 5) found.push('fox-food')
  if (new Set(runningBoosts(coop, now).map((b) => b.id)).size >= 3) found.push('boost-stack')
  if (Object.values(coop.boosts ?? {}).reduce((a, b) => a + b, 0) >= 30) found.push('hoarder')
  if (Object.keys(coop.managers ?? {}).length >= 10) found.push('manager-team')
  if (coop.eggs < 1 && coop.total > 1e6) found.push('zero')
  const date = new Date(now)
  if (date.getHours() === 3) found.push('night-owl')
  if (date.getDay() === 5 && date.getDate() === 13) found.push('friday-13')
  if (date.getMonth() === 11 && date.getDate() === 25 && date.getHours() === 0) found.push('xmas-midnight')
  return found.filter((id) => !coop.secrets?.includes(id))
}

/** Counts an event (fox chased, fox raid…) for the secrets. */
export const count = (coop, key, n = 1) => ({ ...coop, counters: { ...coop.counters, [key]: Math.min(1e9, (coop.counters?.[key] ?? 0) + n) } })

/* ---------- Managers (config/boosts.js) ---------- */

export const managerCost = (coop, id) => Math.ceil(buildingCost(id, owned(coop, id), coop) * MANAGER_COST)
export const hasManager = (coop, id) => id in (coop.managers ?? {})

/** Hires the manager of a building (kept for ever, on at first). */
export function hireManager(coop, id) {
  if (!BUILDING.has(id) || hasManager(coop, id) || coop.eggs < managerCost(coop, id)) return null
  return { ...coop, eggs: coop.eggs - managerCost(coop, id), managers: { ...coop.managers, [id]: true } }
}

export const toggleManager = (coop, id) => (hasManager(coop, id) ? { ...coop, managers: { ...coop.managers, [id]: !coop.managers[id] } } : coop)

/**
 * What the managers on buy now: their buildings (one at a time) and the
 * upgrades of those buildings, while each costs at most MANAGER_SHARE of
 * the eggs in hand. Returns the coop and how many things were bought.
 */
export function managersBuy(coop, limit = 25) {
  const on = Object.keys(coop.managers ?? {}).filter((id) => coop.managers[id] && owned(coop, id) > 0)
  if (!on.length) return { coop, bought: 0 }
  let next = coop
  let bought = 0
  for (let round = 0; round < limit; round++) {
    let any = false
    for (const id of on) {
      const cost = buildingCost(id, owned(next, id), next)
      if (cost <= next.eggs * MANAGER_SHARE) {
        next = buyBuildings(next, id, 1)
        bought++
        any = true
      }
    }
    if (!any) break
  }
  for (const u of shopUpgrades(next)) {
    if (u.building && on.includes(u.building) && u.cost <= next.eggs * MANAGER_SHARE) {
      const after = buyUpgrade(next, u.id)
      if (after && after !== next) {
        next = after
        bought++
      }
    }
  }
  return { coop: next, bought }
}

/** Seconds of [now − seconds, now] that fall before `until` (ms). */
const overlap = (until, seconds, now) => Math.max(0, Math.min(now, until) - Math.max(now - seconds * 1000, 0)) / 1000

/** Production factor over a past span: the fed share of it counts FED_MULTIPLIER times. */
const fedFactor = (coop, seconds, now) => (seconds > 0 ? 1 + (overlap(coop.fedUntil, seconds, now) / seconds) * (FED_MULTIPLIER - 1) : 1)

/** Feeds the hens with grain from the road; null without enough grain or when fed to the cap. */
export function feed(coop, now) {
  const cap = now + FED_CAP_HOURS * 3_600_000
  if (coop.grain < FEED_COST || coop.fedUntil >= cap - 60_000) return null
  return { ...coop, grain: coop.grain - FEED_COST, fedUntil: Math.min(cap, Math.max(coop.fedUntil, now) + fedMinutes(coop) * 60_000) }
}

/** XP bonus the coop's trophies give on the road. */
export const coopXpBonus = (coop) => (coop ? Math.min(TROPHY_XP_CAP, coop.trophies.length * TROPHY_XP) : 0)

/** Eggs an omelette costs: a share of production, never less than the floor. */
export const omeletteCost = (coop) => Math.ceil(Math.max(OMELETTE_FLOOR, production(coop) * OMELETTE_SECONDS))

export function tapValue(coop, now = 0, { lucky = false } = {}) {
  let mult = (has(coop, 'gold-fingers-3') ? 8 : has(coop, 'gold-fingers-2') ? 5 : has(coop, 'gold-fingers') ? 3 : 1) * (1 + 0.1 * talent(coop, 'tap')) * 1.3 ** talent(coop, 'm-tap')
  let share = 0
  for (const id of coop.upgrades) {
    const upgrade = UPGRADE.get(id)
    if (upgrade.tap) mult *= upgrade.tap
    if (upgrade.tapPps) share += upgrade.tapPps
  }
  mult *= 1 + sum(henBonuses(coop), 'tap')
  mult *= 1 + lasting(coop, 'tap')
  mult *= 1 + worldPerk(coop, 'tap') + starBonus(coop, 'tap')
  const value = (mult + production(coop) * share) * eventMultiplier(coop, now) * Math.min(BOOST_CAP, boostFactor(coop, now, 'tap'))
  return lucky ? value * 20 : value
}

export const goldenTapChance = (coop) => sum(henBonuses(coop), 'goldenTap')
export const goldenSpeed = (coop) =>
  (1 + sum(henBonuses(coop), 'golden')) * (has(coop, 'golden-eye-2') ? 2 : has(coop, 'golden-eye') ? 1.5 : 1) * (1 + 0.05 * talent(coop, 'golden')) * (1 + 0.1 * talent(coop, 'm-gold')) * (1 + lasting(coop, 'golden')) * (1 + worldPerk(coop, 'golden') + starBonus(coop, 'golden'))
export const frenzySeconds = (coop) =>
  FRENZY_SECONDS + sum(henBonuses(coop), 'frenzy') + (has(coop, 'long-frenzy-2') ? 30 : has(coop, 'long-frenzy') ? 15 : 0) + lasting(coop, 'frenzy')
export const offlineCap = (coop) =>
  Math.min((OFFLINE_MAX_HOURS + 6 * talent(coop, 'm-time')) * 3600, (has(coop, 'light-sleep-2') ? 24 * 3600 : has(coop, 'light-sleep') ? 18 * 3600 : OFFLINE_CAP) + talent(coop, 'offline') * 3600) +
  lasting(coop, 'offlineHours') * 3600
export const offlineShare = (coop) =>
  OFFLINE_SHARE + sum(henBonuses(coop), 'offline') + (has(coop, 'light-sleep-2') ? 0.2 : has(coop, 'light-sleep') ? 0.1 : 0) + lasting(coop, 'offline') + worldPerk(coop, 'offline') + starBonus(coop, 'offline')

/* ---------- Earning ---------- */

const gain = (coop, eggs) => ({ ...coop, eggs: coop.eggs + eggs, total: coop.total + eggs, lifetime: coop.lifetime + eggs })

/** `n` taps at `now`, each counting for `share` (the tap guard's verdict); `rolls` are random numbers in [0,1) for lucky taps. */
export function tap(coop, n, now, rolls = [], share = 1) {
  return { ...gain(coop, tapEarned(coop, n, now, rolls, share)), taps: coop.taps + Math.max(0, Math.floor(n)) }
}

/**
 * What `tap` lays. Read it here rather than as the difference of the eggs:
 * with a huge stock, a small tap vanishes in the rounding of the difference.
 */
export function tapEarned(coop, n, now, rolls = [], share = 1) {
  const count = Math.max(0, Math.floor(n))
  const chance = goldenTapChance(coop)
  let earned = 0
  if (coop.challenge?.id !== 'no-tap') for (let i = 0; i < count; i += 1) earned += tapValue(coop, now, { lucky: chance > 0 && (rolls[i] ?? 1) < chance })
  return earned * share
}

/** Production over the `seconds` before `now`, honouring the frenzy window. */
export function tick(coop, seconds, now, extra = 1) {
  if (seconds <= 0) return coop
  const boosted = overlap(coop.frenzyUntil, seconds, now)
  const rate = production(coop) * Math.min(BOOST_CAP, boostFactor(coop, now, 'prod') * extra)
  const fed = fedFactor(coop, seconds, now)
  const grown = gain(advanceWorlds(coop, seconds * fed, 1, now), rate * (seconds + boosted * (frenzyMultiplier(coop) - 1)) * fed)
  return { ...grown, played: coop.played + seconds, bestPps: Math.max(coop.bestPps, rate * eventMultiplier(coop, now)) }
}

/** Eggs laid while away for `seconds` up to `now` (ms): a share of production, more while the hens were fed. */
export function offlineGain(coop, seconds, now = null, extraShare = 0) {
  const away = Math.min(Math.max(0, seconds), offlineCap(coop))
  const fed = now == null ? 1 : fedFactor(coop, away, now)
  return production(coop) * away * (offlineShare(coop) + extraShare) * fed
}

/* ---------- Spending ---------- */

export const canBuyBuilding = (coop, id) => BUILDING.has(id) && coop.eggs >= buildingCost(id, owned(coop, id), coop)

export function buyBuilding(coop, id) {
  return buyBuildings(coop, id, 1)
}

/** Price of the next `n` copies of a building. */
export function buildingCostN(id, count, n, coop = null) {
  const base = BUILDING.get(id).cost * COST_GROWTH ** count * costFactor(coop)
  return Math.ceil((base * (COST_GROWTH ** n - 1)) / (COST_GROWTH - 1))
}

/** How many copies the eggs in hand can buy (at most `cap`). */
export function affordable(coop, id, cap = 10000) {
  const base = BUILDING.get(id).cost * COST_GROWTH ** owned(coop, id) * costFactor(coop)
  const n = Math.floor(Math.log((coop.eggs * (COST_GROWTH - 1)) / base + 1) / Math.log(COST_GROWTH))
  let fit = Math.max(0, Math.min(cap, n))
  while (fit > 0 && buildingCostN(id, owned(coop, id), fit, coop) > coop.eggs) fit--
  return fit
}

/** Buys `n` copies at once ('max': as many as affordable); nothing when the eggs fall short. */
/** How many to buy to reach the next milestone (50, 100, 200, 400); null past the last. */
export const toMilestone = (count) => {
  const next = MILESTONES.find((m) => count < m)
  return next ? next - count : null
}

export function buyBuildings(coop, id, n) {
  if (!BUILDING.has(id)) return coop
  if (coop.challenge?.id === 'one-building' && Object.entries(coop.buildings).some(([b, count]) => count > 0 && b !== id)) return coop
  const count = n === 'max' ? affordable(coop, id) : n === 'palier' ? (toMilestone(owned(coop, id)) ?? 1) : n
  if (!(count >= 1)) return coop
  const cost = buildingCostN(id, owned(coop, id), count, coop)
  if (cost > coop.eggs) return coop
  return {
    ...coop,
    eggs: coop.eggs - cost,
    bought: coop.bought + count,
    buildings: { ...coop.buildings, [id]: owned(coop, id) + count },
  }
}

export function upgradeAvailable(coop, upgrade) {
  if (coop.upgrades.includes(upgrade.id)) return false
  return !upgrade.building || owned(coop, upgrade.building) >= upgrade.owned
}

/** Upgrades worth showing: available ones, cheapest first. */
export const shopUpgrades = (coop) => COOP_UPGRADES.filter((u) => upgradeAvailable(coop, u)).sort((a, b) => a.cost - b.cost)

export function buyUpgrade(coop, id) {
  if (coop.challenge?.id === 'no-upgrades') return coop
  const upgrade = UPGRADE.get(id)
  if (!upgrade || !upgradeAvailable(coop, upgrade) || coop.eggs < upgrade.cost) return coop
  return { ...coop, eggs: coop.eggs - upgrade.cost, upgrades: [...coop.upgrades, id] }
}

export function buySkin(coop, id, now = Date.now()) {
  const skin = SKIN.get(id)
  if (!skin || skin.season || coop.skins.includes(id)) return coop
  if (skin.feathers) return freeFeathers(coop) >= skin.feathers ? { ...coop, skins: [...coop.skins, id] } : coop
  if (coop.eggs < skin.cost) return coop
  if (skin.event && activeEvent(now)?.id !== skin.event) return coop
  return { ...coop, eggs: coop.eggs - skin.cost, skins: [...coop.skins, id] }
}

export function wearSkin(coop, id) {
  const skin = SKIN.get(id)
  if (!skin || !coop.skins.includes(id)) return coop
  return { ...coop, skin: { ...coop.skin, [skin.kind]: id } }
}

export function equipHen(coop, id) {
  if (!coop.hens[id] || coop.equipped.includes(id) || coop.equipped.length >= henSlots(coop)) return coop
  if (coop.expeditions.some((e) => e.hen === id)) return coop
  return { ...coop, equipped: [...coop.equipped, id] }
}

export const unequipHen = (coop, id) => ({ ...coop, equipped: coop.equipped.filter((hen) => hen !== id) })

/** A farm prize of the wheel of the day (domain/wheel.js). Returns the coop and the eggs given. */
export function wheelPrize(coop, prize, now) {
  let next = coop
  let eggs = 0
  if (prize.eggsMinutes) {
    eggs = Math.max(100, Math.floor(production(coop) * prize.eggsMinutes * 60))
    next = gain(next, eggs)
  }
  if (prize.grain) next = { ...next, grain: next.grain + prize.grain }
  if (prize.boost) next = addBoost(next, prize.boost)
  if (prize.tickets) next = { ...next, tickets: next.tickets + prize.tickets }
  if (prize.fragments) next = { ...next, fragments: next.fragments + prize.fragments }
  if (prize.feathers) next = { ...next, feathers: next.feathers + prize.feathers }
  if (prize.frenzy) next = { ...next, frenzyUntil: Math.max(next.frenzyUntil, now) + frenzySeconds(next) * 1000 * (prize.frenzy === true ? 1 : prize.frenzy) }
  return { coop: next, eggs }
}

/** Has the farm's wheel been spun today? */
export const coopWheelSpun = (coop, now) => coop.wheelDay === dayOf(now)

/**
 * Spins the farm's wheel (once a day). `rng` draws the prize, `rolls` are
 * [rarity, hen, deco] for a free hatch or a decoration.
 * Returns { coop, prize, eggs, hatched, deco } or null when already spun.
 */
export function spinCoopWheel(coop, now, rng, rolls = [Math.random(), Math.random(), Math.random(), Math.random(), Math.random()]) {
  if (coopWheelSpun(coop, now)) return null
  const dry = coop.wheelDry ?? 0
  const prize = drawCoopPrize(rng, dry >= PITY - 1)
  let next = { ...coop, wheelDay: dayOf(now), wheelDry: prize.rare ? 0 : dry + 1 }
  const hatched = []
  let deco = null
  let eggs = 0
  if (prize.deco) {
    if (Object.values(next.farm?.decos ?? {}).reduce((a, b) => a + b, 0) < MAX_DECOS) {
      // A decoration worth having: among those a few hours of laying would buy, one of the dearest.
      const budget = Math.max(20000, production(coop) * 4 * 3600)
      const pool = DECOS.filter((d) => !d.season && !d.contest && !d.need && d.cost <= budget).slice(-5)
      deco = pool[Math.min(pool.length - 1, Math.floor(rolls[2] * pool.length))]
      const farm = next.farm ?? freshFarm()
      next = { ...next, farm: { ...farm, decos: { ...farm.decos, [deco.id]: (farm.decos[deco.id] ?? 0) + 1 } } }
    } else {
      // A full shed: an hour of laying instead.
      const result = wheelPrize(next, { eggsMinutes: 60 }, now)
      next = result.coop
      eggs = result.eggs
    }
  }
  for (let i = 0; i < (prize.hatch ?? 0); i++) {
    const born = hatch({ ...next, tickets: next.tickets + 1 }, rolls[(i * 2) % rolls.length], rolls[(i * 2 + 1) % rolls.length])
    next = born.coop
    hatched.push(born)
  }
  if (prize.eggsMinutes || prize.grain || prize.tickets || prize.fragments || prize.feathers || prize.frenzy || prize.boost) {
    const result = wheelPrize(next, prize, now)
    next = result.coop
    eggs += result.eggs
  }
  return { coop: next, prize, eggs, hatched, deco }
}

/** The fox ran off with eggs (domain/farm.js foxTake). */
export function foxRaid(coop) {
  const stolen = foxTake(coop, production(coop))
  return { coop: count({ ...coop, eggs: coop.eggs - stolen }, 'foxLost'), stolen }
}

/** The player chased the fox: it drops what it carried, two minutes of production. */
export function foxChased(coop) {
  const found = Math.floor(production(coop) * 120)
  return { coop: count(gain(coop, found), 'foxChased'), found }
}

/** Makes the farm's land bigger, with feathers (domain/farm.js). */
export const growFarm = (coop) => growLand(coop, freeFeathers(coop))

/* ---------- Best buy ---------- */

/** Seconds of production a buy takes to pay back; null if it adds nothing to production. */
export function payback(coop, cost, after) {
  const gain = production(after) - production(coop)
  return gain > 0 ? cost / gain : null
}

/**
 * Payback of the next building of each kind and of each upgrade for sale,
 * and the best one (shortest payback) among them.
 */
export const bestBuys = memo(bestBuysOf)
function bestBuysOf(coop) {
  const buildings = {}
  for (const b of BUILDINGS) {
    if (!coop.revealed.includes(b.id) && !owned(coop, b.id)) continue
    const cost = buildingCost(b.id, owned(coop, b.id), coop)
    buildings[b.id] = payback(coop, cost, { ...coop, buildings: { ...coop.buildings, [b.id]: owned(coop, b.id) + 1 } })
  }
  const upgrades = {}
  for (const u of shopUpgrades(coop)) upgrades[u.id] = payback(coop, u.cost, { ...coop, upgrades: [...coop.upgrades, u.id] })
  let best = null
  for (const [kind, map] of [['building', buildings], ['upgrade', upgrades]]) {
    for (const [id, seconds] of Object.entries(map)) if (seconds != null && (!best || seconds < best.seconds)) best = { kind, id, seconds }
  }
  return { buildings, upgrades, best }
}

/* ---------- Sets of hens (config/coop.js SET_SITUATIONS) ---------- */

/** How good a hen (at its level) is for a situation. */
export function henScore(coop, id, weights) {
  const hen = HEN.get(id)
  if (!hen || !coop.hens[id]) return 0
  let score = 0
  for (const [key, value] of Object.entries(hen.bonus)) {
    const amount = typeof value === 'number' ? value : Object.values(value).reduce((a, b) => a + b, 0)
    score += amount * (weights[key] ?? 0)
  }
  return score * levelScale(coop.hens[id])
}

const ready = (coop, id) => coop.hens[id] && !coop.expeditions.some((e) => e.hen === id)

/** The best hens owned (and home) for a situation, as many as the perch holds. */
export function bestHens(coop, situationId) {
  const situation = SET_SITUATIONS.find((t) => t.id === situationId)
  if (!situation) return []
  return Object.keys(coop.hens)
    .filter((id) => ready(coop, id) && henScore(coop, id, situation.weights) > 0)
    .sort((a, b) => henScore(coop, b, situation.weights) - henScore(coop, a, situation.weights))
    .slice(0, henSlots(coop))
}

/** Puts these hens on the perch (those owned and home, up to the slots). Returns the coop and who could not come. */
export function wearHens(coop, hens) {
  const unique = [...new Set(hens)]
  const equipped = unique.filter((id) => ready(coop, id)).slice(0, henSlots(coop))
  const missing = unique.filter((id) => !equipped.includes(id))
  return { coop: { ...coop, equipped }, missing }
}

/** Saves the hens on the perch as a set (a new one, or over set `index`). */
export function saveSet(coop, { name, icon, index = -1, keepHens = false }) {
  const clean = String(name ?? '').trim().slice(0, SET_NAME_MAX)
  const sets = [...(coop.sets ?? [])]
  const hens = keepHens && sets[index] ? sets[index].hens : coop.equipped
  if (!clean || !SET_SITUATIONS.some((t) => t.icon === icon) || !hens.length) return null
  const set = { name: clean, icon, hens: [...hens] }
  if (index >= 0 && index < sets.length) sets[index] = set
  else if (sets.length >= MAX_SETS) return null
  else sets.push(set)
  return { ...coop, sets }
}

export const deleteSet = (coop, index) => ({ ...coop, sets: (coop.sets ?? []).filter((_, i) => i !== index) })

/** Is this set what the perch holds now? */
export const setWorn = (coop, set) => set.hens.length === coop.equipped.length && set.hens.every((id) => coop.equipped.includes(id))

/* ---------- Hens ---------- */

function pick(items, roll, weightOf) {
  const total = items.reduce((acc, item) => acc + weightOf(item), 0)
  let cursor = roll * total
  for (const item of items) {
    cursor -= weightOf(item)
    if (cursor < 0) return item
  }
  return items[items.length - 1]
}

export function drawHen(rollRarity, rollHen) {
  const rarity = pick(HEN_RARITIES, rollRarity, (r) => r.chance)
  const pool = SPECIAL_HENS.filter((hen) => hen.rarity === rarity.id && !hen.event && !hen.night)
  return pool[Math.min(pool.length - 1, Math.floor(rollHen * pool.length))]
}

/** A hen won: new joins at level 1, a duplicate levels it up, a maxed one turns into eggs. */
export function receiveHen(coop, hen) {
  const level = coop.hens[hen.id] ?? 0
  if (level < HEN_MAX_LEVEL) {
    return { coop: { ...coop, hens: { ...coop.hens, [hen.id]: level + 1 } }, fresh: level === 0, level: level + 1, eggs: 0 }
  }
  // At the top level, a duplicate is kept for a fusion, and pays a few eggs.
  const eggs = production(coop) * DUPLICATE_SECONDS
  const dupes = { ...coop.dupes, [hen.id]: (coop.dupes[hen.id] ?? 0) + 1 }
  return { coop: gain({ ...coop, dupes }, eggs), fresh: false, level, eggs, dupe: true }
}

/** Fuses a hen at the top level with STAR_DUPES duplicates: it becomes starred. */
export function fuseHen(coop, id) {
  const need = starDupes(coop)
  if (coop.hens[id] !== HEN_MAX_LEVEL || (coop.dupes[id] ?? 0) < need) return null
  return { ...coop, hens: { ...coop.hens, [id]: STAR_LEVEL }, dupes: { ...coop.dupes, [id]: coop.dupes[id] - need } }
}

/** A night hen, at random (or null if there is none). */
const nightHen = (roll) => {
  const pool = SPECIAL_HENS.filter((hen) => hen.night)
  return pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))] ?? null
}

/** Levels of special hens owned in all: the incubator gets dearer with each. */
export const henLevels = (coop) => Object.values(coop.hens).reduce((acc, level) => acc + level, 0)

export const hatchCost = (coop) =>
  Math.ceil(
    Math.max(HATCH_FLOOR, production(coop) * HATCH_SECONDS) *
      (1 + HATCH_GROWTH * henLevels(coop)) *
      (has(coop, 'cheap-hatch-2') ? 0.5 : has(coop, 'cheap-hatch') ? 0.7 : 1) *
      (1 - 0.03 * talent(coop, 'hatch')) *
      (1 - Math.min(0.5, henSum(coop, 'hatch'))) *
      (1 - Math.min(0.5, lasting(coop, 'hatch'))),
  )

/** Hatches an egg: with a ticket when there is one, else for eggs. */
export function hatch(coop, rollRarity, rollHen, { night = false, rollNight = 1 } = {}) {
  const cost = hatchCost(coop)
  const ticket = coop.tickets > 0
  if (!ticket && coop.eggs < cost) return null
  const hen = night && rollNight < NIGHT_HEN_CHANCE ? nightHen(rollHen) : drawHen(rollRarity, rollHen)
  const paid = ticket ? { ...coop, tickets: coop.tickets - 1 } : { ...coop, eggs: coop.eggs - cost }
  const result = { ...receiveHen({ ...paid, hatched: coop.hatched + 1 }, hen), hen, ticket }
  // « Couvée jumelle »: sometimes a second hen comes out of the same egg.
  const frac = (x) => x - Math.floor(x)
  if (has(coop, 'twin-hatch') && frac(rollHen * 977 + rollRarity * 13) < 0.1) {
    const twin = drawHen(frac(rollRarity * 311), frac(rollHen * 131))
    return { ...receiveHen(result.coop, twin), hen, ticket, twin }
  }
  return result
}

export function caughtGolden(coop, now, roll, rollRarity, rollHen, { night = false } = {}) {
  const counted = { ...coop, golden: coop.golden + 1 }
  const reward = pick(GOLDEN_REWARDS, roll, (r) => r.weight)
  if (reward.id === 'frenzy') {
    return { coop: { ...counted, frenzyUntil: Math.max(coop.frenzyUntil, now) + frenzySeconds(coop) * 1000 }, reward: 'frenzy' }
  }
  if (reward.id === 'rain') {
    const eggs = (production(coop) * RAIN_SECONDS + tapValue(coop) * 30) * (1 + henSum(coop, 'rain') + lasting(coop, 'rain'))
    return { coop: gain(counted, eggs), reward: 'rain', eggs }
  }
  const event = activeEvent(now)
  const hen =
    event && rollHen < 0.3
      ? SPECIAL_HENS.find((h) => h.id === event.hen)
      : night && rollRarity < 0.4
        ? nightHen(rollHen)
        : drawHen(rollRarity, rollHen)
  return { ...receiveHen(counted, hen), reward: 'hen', hen }
}

/* ---------- Trophies and reveals ---------- */

function statOf(coop, stat) {
  if (stat.startsWith('building:')) return owned(coop, stat.slice(9))
  if (stat === 'hens') return Object.keys(coop.hens).length
  if (stat === 'worlds') return Object.keys(coop.worlds ?? {}).length
  if (stat === 'henMax') return Object.values(coop.hens).some((level) => level >= HEN_MAX_LEVEL) ? 1 : 0
  if (stat === 'stars') return Object.values(coop.hens).filter((level) => level >= STAR_LEVEL).length
  return coop[stat] ?? 0
}

export const trophyProgress = (coop, trophy) => Math.min(1, statOf(coop, trophy.stat) / trophy.at)

/** Has every trophy of the coop: a Legend. */
export const isLegend = (coop) => coop.trophies.length >= TROPHIES.length

/**
 * Adds newly earned trophies (and, for a legend, platinum ones) and newly
 * revealed buildings; returns what is new. The last trophy makes the coop a
 * Legend, once: its hen and decor come with it (`legend: true`).
 */
export function refresh(coop, now = Date.now()) {
  const earned = TROPHIES.filter((t) => !coop.trophies.includes(t.id) && statOf(coop, t.stat) >= t.at)
  const revealed = BUILDINGS.filter(
    (b) => !coop.revealed.includes(b.id) && (owned(coop, b.id) > 0 || coop.eggs >= b.cost * BUILDING_REVEAL),
  )
  let next = coop
  if (earned.length || revealed.length) {
    next = { ...coop, trophies: [...coop.trophies, ...earned.map((t) => t.id)], revealed: [...coop.revealed, ...revealed.map((b) => b.id)] }
  }
  let legend = false
  if (isLegend(next) && !next.legendAt) {
    legend = true
    next = receiveHen({ ...next, legendAt: now }, HEN.get(LEGEND_HEN)).coop
    next = { ...next, skins: next.skins.includes(LEGEND_DECOR) ? next.skins : [...next.skins, LEGEND_DECOR], skin: { ...next.skin, decor: LEGEND_DECOR } }
  }
  const lab = finishResearch(next, now)
  next = lab.coop
  const challenge = checkChallenge(next)
  next = challenge.coop
  const secrets = []
  for (const id of stateSecrets(next, now)) {
    const result = unlockSecret(next, id)
    if (result) {
      next = result.coop
      secrets.push(result.secret)
    }
  }
  const duos = activeDuos(next).filter((duo) => !(next.duos ?? []).includes(duo.id))
  if (duos.length) next = { ...next, duos: [...(next.duos ?? []), ...duos.map((d) => d.id)] }
  const platinum = next.legendAt ? PLATINUM.filter((t) => !next.platinum.includes(t.id) && statOf(next, t.stat) >= t.at) : []
  if (platinum.length) next = { ...next, platinum: [...next.platinum, ...platinum.map((t) => t.id)] }
  // L'Apothéose: the last platinum trophy. Its hen comes at the top level, and the crown for good.
  let apex = false
  if (next.legendAt && !next.apexAt && next.platinum.length >= PLATINUM.length) {
    apex = true
    next = { ...next, apexAt: now, apexSeen: false, hens: { ...next.hens, [APEX_HEN]: HEN_MAX_LEVEL } }
  }
  return { coop: next, trophies: earned, platinum, legend, apex, duos, secrets, research: lab.done, challengeWon: challenge.won, challengeLost: challenge.lost }
}

export const platinumProgress = (coop, trophy) => Math.min(1, statOf(coop, trophy.stat) / trophy.at)

/** The Cosmic Nest's next level: its price, or null when out of reach (not a legend, or at the top). */
export const cosmicCost = (coop) => (coop.legendAt && coop.cosmic < COSMIC.max ? COSMIC.base * COSMIC.growth ** coop.cosmic : null)

export function buyCosmic(coop) {
  const cost = cosmicCost(coop)
  if (cost === null || coop.eggs < cost) return null
  return { ...coop, eggs: coop.eggs - cost, cosmic: coop.cosmic + 1 }
}

/* ---------- Moving house (prestige) ---------- */

export const feathersFor = (lifetime, bonus = 0) => Math.floor(Math.cbrt(lifetime / FEATHER_BASE) * (1 + bonus))
/** Feathers the eggs laid in all are worth, the nebula's perk on. */
const featherTarget = (coop) => feathersFor(coop.lifetime, worldPerk(coop, 'feathers') + lasting(coop, 'feathers'))
export const featherGain = (coop) => Math.max(0, featherTarget(coop) - coop.feathers)
/** Feathers spent on talents: every level bought so far. */
export const talentsSpent = (coop) =>
  Object.entries(coop.talents ?? {}).reduce((acc, [id, level]) => {
    const t = TALENT.get(id)
    if (!t?.mastery) return acc + talentTotal(level)
    let spent = 0
    for (let k = 0; k < level; k++) spent += talentPrice(t, k)
    return acc + spent
  }, 0)

/** The Maîtrises show past the 1000th production level (or once one is bought). */
export const masteryOpen = (coop) => talent(coop, 'prod') >= MASTERY_AT || TALENTS.some((t) => t.mastery && talent(coop, t.id) > 0)

export const freeFeathers = (coop) =>
  coop.feathers -
  coop.perks.reduce((acc, id) => acc + PERK.get(id).cost, 0) -
  talentsSpent(coop) -
  coop.skins.reduce((acc, id) => acc + (SKIN.get(id)?.feathers ?? 0), 0) -
  (coop.featherSpent ?? 0) -
  landFeathers(coop)

/** Buys the next level of a talent. */
export function buyTalent(coop, id) {
  const t = TALENT.get(id)
  const level = talent(coop, id)
  if (!t || level >= (t.max ?? TALENT_MAX_LEVEL) || (t.mastery && !masteryOpen(coop)) || freeFeathers(coop) < talentPrice(t, level)) return null
  return { ...coop, talents: { ...coop.talents, [id]: level + 1 } }
}

/** Today's swaps left for a kind ('ticket' or 'fragment'). */
export function swapsLeft(coop, kind, now) {
  const sw = coop.featherSwaps
  const used = sw?.day === dayOf(now) ? sw[kind] : 0
  return SWAPS[kind].perDay - (used ?? 0)
}

/** Swaps feathers for an incubator ticket or an adventure fragment, a few a day. */
export function swapFeathers(coop, kind, now) {
  const swap = SWAPS[kind]
  if (!swap || swapsLeft(coop, kind, now) <= 0 || freeFeathers(coop) < swap.feathers) return null
  if (swap.summit && !summitOpen(coop)) return null
  const today = dayOf(now)
  const sw = coop.featherSwaps?.day === today ? coop.featherSwaps : { day: today, ticket: 0, fragment: 0 }
  let got
  if (kind === 'ticket') got = { tickets: coop.tickets + 1 }
  else if (kind === 'fragment') got = { fragments: coop.fragments + 1 }
  else {
    const s = summitOf(coop)
    if (kind === 'shards') got = { summit: { ...s, shards: s.shards + 500 } }
    if (kind === 'climb') {
      const t = towerOf(coop, now)
      if (t.tries < 1) return null
      got = { summit: { ...s, tower: { ...t, tries: t.tries - 1 } } }
    }
    if (kind === 'chest') {
      const item = chestItem(coop)
      if (!item) return null
      got = { summit: { ...s, bag: [...s.bag, item], next: s.next + 1 } }
    }
  }
  return { ...coop, ...got, featherSpent: (coop.featherSpent ?? 0) + swap.feathers, featherSwaps: { ...sw, [kind]: (sw[kind] ?? 0) + 1 } }
}

/** Eggs laid in all moves needed for the next feather. */
export const nextFeatherAt = (coop) => ((Math.max(featherTarget(coop), coop.feathers) + 1) / (1 + worldPerk(coop, 'feathers'))) ** 3 * FEATHER_BASE

export function moveHouse(coop, challengeId = null) {
  const gained = featherGain(coop)
  if (gained < 1) return null
  const feathers = coop.feathers + gained
  const challenge = CHALLENGE.has(challengeId) && !coop.challengesDone?.includes(challengeId) ? { id: challengeId, played: coop.played } : null
  const moved = { ...coop, ...freshRun(coop.perks, coop.buildings), feathers, moves: coop.moves + 1, lastRun: coop.total, challenge }
  return { coop: refresh(moved).coop, gained }
}

/**
 * Transcendance (config/summit.js): a move that also closes every world, for
 * the Essence the lifetime brings. Feathers, hens, trophies, the lab and
 * everything else stay.
 */
export function transcend(coop) {
  const gained = essenceGain(coop)
  if (!summitOpen(coop) || gained < 1) return null
  const feathers = coop.feathers + featherGain(coop)
  let moved = { ...coop, ...freshRun(coop.perks, coop.buildings), feathers, moves: coop.moves + 1, lastRun: coop.total, challenge: null }
  for (const id of Object.keys(moved.worlds)) moved = closeWorld(moved, id)
  const s = summitOf(coop)
  moved = { ...moved, summit: { ...s, essence: s.essence + gained, ascends: s.ascends + 1 } }
  return { coop: refresh(moved).coop, gained }
}

export function buyPerk(coop, id) {
  const perk = PERK.get(id)
  if (!perk || has(coop, id) || freeFeathers(coop) < perk.cost) return coop
  if (perk.requires && !has(coop, perk.requires)) return coop
  const next = { ...coop, perks: [...coop.perks, id] }
  if (id === 'nest-memory') {
    next.buildings = { ...coop.buildings, nest: Math.max(10, owned(coop, 'nest')), perch: Math.max(5, owned(coop, 'perch')) }
  }
  return next
}

/* ---------- Egg market ---------- */

export function eggsPerToken(coop) {
  const discount = Math.min(0.5, sum(henBonuses(coop), 'market')) + (has(coop, 'haggler') ? 0.25 : 0)
  return Math.ceil(Math.max(MARKET_FLOOR, production(coop) * MARKET_SECONDS_PER_TOKEN) * (1 - Math.min(0.6, discount)))
}

const marketOf = (coop, now) => (coop.market.day === dayOf(now) ? coop.market : { day: dayOf(now), sold: 0 })

export const marketLeft = (coop, now) => MARKET_DAILY_CAP - marketOf(coop, now).sold

/** Sells eggs for tokens (cents): never above the daily cap, always whole cents. */
export function sellEggs(coop, now, wantedCents = Infinity) {
  const market = marketOf(coop, now)
  const perCent = eggsPerToken(coop) / 100
  const cents = Math.max(0, Math.min(wantedCents, Math.floor(coop.eggs / perCent), MARKET_DAILY_CAP - market.sold))
  if (cents <= 0) return { coop: { ...coop, market }, cents: 0 }
  return { coop: { ...coop, eggs: coop.eggs - cents * perCent, market: { day: market.day, sold: market.sold + cents } }, cents }
}

/* ---------- Events ---------- */

export const activeEvent = (now) => {
  const day = dayOf(now)
  return COOP_EVENTS.find((event) => day >= event.from && day <= event.to) ?? null
}

/* ---------- Days and weeks ---------- */

/** Monday (UTC) of the week of `now`, as "YYYY-MM-DD". */
export function weekOf(now) {
  const date = new Date(now)
  const back = (date.getUTCDay() + 6) % 7
  return dayOf(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - back))
}

const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

const statsOf = (coop) => ({ lifetime: coop.lifetime, taps: coop.taps, golden: coop.golden, hatched: coop.hatched, bought: coop.bought })

/** The day's orders: picked from the date among the kinds the coop has opened, goals set from its production. */
export function makeOrders(coop, now) {
  const day = dayOf(now)
  const kinds = ORDER_KINDS.filter((kind) => !kind.needs || unlocked(coop, kind.needs))
  const pool = [...kinds]
  const list = []
  let seed = hash(day)
  while (list.length < ORDERS_PER_DAY && pool.length) {
    const kind = pool.splice(seed % pool.length, 1)[0]
    seed = hash(`${seed}`)
    const goal = kind.seconds ? Math.max(kind.floor, Math.round(production(coop) * kind.seconds)) : kind.goal
    list.push({ kind: kind.id, goal })
  }
  return { day, list, base: statsOf(coop), claimed: [] }
}

/** New day: new orders. New week: the week's egg count starts over. */
export function rollDay(coop, now) {
  let next = coop
  if (next.orders?.day !== dayOf(now)) next = { ...next, orders: makeOrders(next, now) }
  if (next.week.id !== weekOf(now)) next = { ...next, week: { id: weekOf(now), start: next.lifetime } }
  if (next.family.week !== weekOf(now)) next = { ...next, family: { week: weekOf(now), claimed: [] } }
  if (next.month.id !== monthOf(now)) next = { ...next, month: { id: monthOf(now), start: next.lifetime } }
  const event = familyEventOf(now)
  if (event.active && next.event.id !== event.id) next = { ...next, event: { id: event.id, start: next.lifetime } }
  return next
}

export const monthOf = (now) => dayOf(now).slice(0, 7)
export const monthEggs = (coop, now) => (coop.month.id === monthOf(now) ? Math.max(0, coop.lifetime - coop.month.start) : 0)

/** The family event of the month of `now`: its id, its first weekend (UTC), and whether it is on. */
export function familyEventOf(now) {
  const date = new Date(now)
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const first = new Date(Date.UTC(year, month, 1))
  const saturday = 1 + ((6 - first.getUTCDay() + 7) % 7)
  const from = Date.UTC(year, month, saturday)
  const to = from + 2 * 86_400_000
  return { id: monthOf(now), from, to, active: now >= from && now < to, over: now >= to }
}

/** Eggs this coop laid during the family event `id` (0 if it took no part). */
export const eventEggs = (coop, id) => (coop.event.id === id ? Math.max(0, coop.lifetime - coop.event.start) : 0)

/** The day's boss score: each place's best fight today (up to 100), plus BOSS_WIN_POINTS per boss beaten. */
export function bossScore(coop, now) {
  return Math.round(
    Object.values(coop.bosses)
      .filter((b) => b.day === dayOf(now))
      .reduce((acc, b) => acc + (b.best ?? 0) * 100 + (b.won ? BOSS_WIN_POINTS : 0), 0),
  )
}

/** Wins of last month's coop season: its decor, once, for a top rank. */
export function claimSeason(coop, month, rank) {
  const key = `season:${month}`
  if (coop.claims.includes(key) || !(rank >= 1 && rank <= 10)) return null
  const skins = coop.skins.includes(SEASON_DECOR) ? coop.skins : [...coop.skins, SEASON_DECOR]
  return { ...coop, skins, claims: [...coop.claims.slice(-99), key] }
}

/**
 * Rewards of a family event that is over: the podium of families, and the
 * shared gauge when all families together reached its goal. Only for a coop
 * that laid eggs during it; once per event.
 */
export function claimFamilyEvent(coop, id, { rank, total }) {
  const key = `event:${id}`
  if (coop.claims.includes(key) || eventEggs(coop, id) <= 0) return null
  const podium = rank >= 1 && rank <= FAMILY_EVENT_PODIUM.length ? FAMILY_EVENT_PODIUM[rank - 1] : 0
  const gauge = total >= FAMILY_EVENT_GOAL
  const tickets = podium + (gauge ? FAMILY_EVENT_GAUGE.tickets : 0)
  const fragments = gauge ? FAMILY_EVENT_GAUGE.fragments : 0
  return {
    coop: { ...coop, tickets: coop.tickets + tickets, fragments: coop.fragments + fragments, claims: [...coop.claims.slice(-99), key] },
    tickets,
    fragments,
  }
}

/* ---------- Trades between family members ---------- */

/** One level of a hen leaves the coop (it is given): the hen goes when it was level 1. */
export function giveHen(coop, id) {
  const level = coop.hens[id] ?? 0
  if (!level || coop.expeditions.some((e) => e.hen === id)) return null
  const hens = { ...coop.hens }
  if (level > 1) hens[id] = Math.min(level, HEN_MAX_LEVEL) - 1
  else delete hens[id]
  return { ...coop, hens, equipped: level > 1 ? coop.equipped : coop.equipped.filter((h) => h !== id) }
}

/** Sends an offer: the hen given is held until the trade ends. */
export function offerTrade(coop, id, give) {
  if (coop.trades[id]) return null
  const next = giveHen(coop, give)
  return next && { ...next, trades: { ...next.trades, [id]: 'sent' } }
}

/** Accepts an offer received: gives the hen asked (if any), receives the hen offered. */
export function acceptTrade(coop, trade) {
  if (coop.trades[trade.id]) return null
  let next = coop
  if (trade.want) {
    next = giveHen(next, trade.want)
    if (!next) return null
  }
  next = receiveHen(next, HEN.get(trade.give)).coop
  return { ...next, trades: { ...next.trades, [trade.id]: 'done' } }
}

/** An offer of ours ended: accepted, we receive the hen asked; declined or cancelled, our hen comes back. */
export function settleTrade(coop, trade) {
  if (coop.trades[trade.id] !== 'sent') return null
  const back = trade.status === 'accepted' ? trade.want : trade.give
  const next = back ? receiveHen(coop, HEN.get(back)).coop : coop
  return { ...next, trades: { ...next.trades, [trade.id]: 'done' } }
}

export const weekEggs = (coop) => Math.max(0, coop.lifetime - coop.week.start)

export function orderProgress(coop, order) {
  const kind = ORDER_KINDS.find((k) => k.id === order.kind)
  const done = statsOf(coop)[kind.stat] - (coop.orders.base[kind.stat] ?? 0)
  return { label: kind.label(order.goal), done: Math.min(order.goal, Math.max(0, done)), goal: order.goal }
}

export const orderReward = (coop) => Math.max(ORDER_REWARD_FLOOR, production(coop) * ORDER_REWARD_SECONDS) * (1 + henSum(coop, 'orders'))

/** Collects a finished order. The third one adds a ticket (and, during an event, its hen). */
export function claimOrder(coop, index, now) {
  const order = coop.orders?.list[index]
  if (!order || coop.orders.claimed.includes(index)) return null
  const progress = orderProgress(coop, order)
  if (progress.done < progress.goal) return null
  const eggs = orderReward(coop)
  let next = gain({ ...coop, orders: { ...coop.orders, claimed: [...coop.orders.claimed, index] } }, eggs)
  const all = next.orders.claimed.length === next.orders.list.length
  let hen = null
  if (all) {
    next = { ...next, tickets: next.tickets + 1 }
    const event = activeEvent(now)
    if (event) {
      hen = SPECIAL_HENS.find((h) => h.id === event.hen)
      next = receiveHen(next, hen).coop
    }
  }
  return { coop: next, eggs, ticket: all, hen }
}

/** The calendar of the day: which day of the 7 it would pay, or null once collected today. */
export function calendarToday(coop, now) {
  const today = dayOf(now)
  if (coop.calendar.last === today) return null
  const yesterday = dayOf(now - 86_400_000)
  const streak = coop.calendar.last === yesterday ? coop.calendar.streak + 1 : 1
  return { streak, ...CALENDAR[(streak - 1) % CALENDAR.length] }
}

export function claimCalendar(coop, now) {
  const step = calendarToday(coop, now)
  if (!step) return null
  const eggs = Math.max(CALENDAR_FLOOR * step.day, production(coop) * step.seconds) * (1 + henSum(coop, 'calendar'))
  const next = gain({ ...coop, calendar: { last: dayOf(now), streak: step.streak }, tickets: coop.tickets + (step.tickets ?? 0) }, eggs)
  return { coop: next, eggs, day: step.day, tickets: step.tickets ?? 0 }
}

/** Family goal steps for `familyEggs` laid this week by the family: reached, and collected by this player. */
export function familySteps(coop, familyEggs) {
  return FAMILY_TIERS.map((tier, index) => ({
    ...tier,
    index,
    reached: familyEggs >= tier.eggs,
    claimed: coop.family.claimed.includes(index),
  }))
}

/** Collects a reached step of the family goal, once a week; needs eggs laid this week. */
export function claimFamily(coop, index, familyEggs) {
  const step = familySteps(coop, familyEggs)[index]
  if (!step || !step.reached || step.claimed || weekEggs(coop) <= 0) return null
  return {
    coop: { ...coop, tickets: coop.tickets + step.tickets, family: { ...coop.family, claimed: [...coop.family.claimed, index] } },
    tickets: step.tickets,
  }
}

/* ---------- Adventures: expeditions, fragments, bosses ---------- */

/** Production per second of a place: the farm or an opened world. */
export const placePps = (coop, place) => (place === 'farm' ? production(coop) : worldPps(coop, place))
const pay = (coop, place, amount) => (place === 'farm' ? gain(coop, amount) : addWorld(coop, place, amount))
const placeOk = (coop, place) => place === 'farm' || isOpen(coop, place)

/** Sends a special hen on an expedition: it leaves the perch until it comes back. */
export function sendExpedition(coop, hen, place, kind, now) {
  const trip = EXPEDITIONS.find((e) => e.id === kind)
  if (!trip || !coop.hens[hen] || !placeOk(coop, place) || coop.expeditions.length >= maxExpeditions(coop)) return null
  if (coop.expeditions.some((e) => e.hen === hen)) return null
  const seconds = trip.hours * 3600 * (has(coop, 'traveler') ? 0.75 : 1) * (1 - Math.min(0.5, lasting(coop, 'trip')))
  // The haul is what the full trip would bring (shorter boots don't make it smaller), bigger with the bags.
  const full = trip.hours * 3600 * (has(coop, 'traveler') ? 0.75 : 1)
  const amount = Math.max(100, placePps(coop, place) * full * EXPEDITION_SHARE * levelScale(coop.hens[hen]) * (1 + lasting(coop, 'haul')))
  const expedition = { hen, place, kind, start: now, end: now + seconds * 1000, amount, tickets: trip.tickets, fragments: trip.fragments }
  return { ...unequipHen(coop, hen), expeditions: [...coop.expeditions, expedition] }
}

/** Brings back a finished expedition: its haul, tickets and fragments. */
export function claimExpedition(coop, hen, now) {
  const e = coop.expeditions.find((x) => x.hen === hen)
  if (!e || now < e.end) return null
  const rest = coop.expeditions.filter((x) => x.hen !== hen)
  const paid = pay({ ...coop, expeditions: rest }, placeOk(coop, e.place) ? e.place : 'farm', e.amount)
  const found = rollRelic(e.trip, Math.random(), Math.random(), Math.random())
  const back = { ...paid, tickets: paid.tickets + e.tickets, fragments: paid.fragments + e.fragments }
  return { coop: found ? addRelic(back, found.id) : back, expedition: e, relic: found }
}

/** FRAGMENTS_FOR_EGG fragments hatch an epic or legendary hen. */
export function hatchFragments(coop, rollRarity, rollHen) {
  if (coop.fragments < FRAGMENTS_FOR_EGG) return null
  const rarity = rollRarity < FRAGMENT_LEGENDARY ? 'legendary' : 'epic'
  const pool = SPECIAL_HENS.filter((h) => h.rarity === rarity && !h.event && !h.night)
  const hen = pool[Math.min(pool.length - 1, Math.floor(rollHen * pool.length))]
  return { ...receiveHen({ ...coop, fragments: coop.fragments - FRAGMENTS_FOR_EGG }, hen), hen }
}

export const bossHp = (level) => Math.round(BOSS_BASE_HP * BOSS_GROWTH ** (level - 1))

/** A place's boss today: its level and the tries left. */
export function bossToday(coop, place, now) {
  const b = coop.bosses[place]
  const level = b?.level ?? 1
  const tries = b && b.day === dayOf(now) ? b.tries : 0
  return { level, hp: bossHp(level), left: Math.max(0, bossTries(coop) - tries) }
}

/** Damage of one tap on a boss (before the tap guard's share): the hens' tap bonus helps. */
export const bossTapDamage = (coop) => 1 + Math.min(3, henSum(coop, 'tap'))

/** Damage of one tap in the summit's tower: the boss tap, times the equipment's and the Vertus' strength. */
export const towerDamage = (coop) => bossTapDamage(coop) * (1 + lasting(coop, 'atk'))

/** Ends a fight with `damage` dealt. Beaten, the boss pays and comes back a level up. */
export function finishBoss(coop, place, damage, now, rolls = [Math.random(), Math.random()]) {
  if (!BOSSES[place] || !placeOk(coop, place)) return null
  const today = bossToday(coop, place, now)
  if (today.left <= 0) return null
  // No more than a person could tap in the time.
  const dealt = Math.min(damage, BOSS_SECONDS * 20 * bossTapDamage(coop))
  const won = dealt >= today.hp
  const level = won ? today.level + 1 : today.level
  const before = coop.bosses[place]?.day === dayOf(now) ? coop.bosses[place] : null
  const best = Math.max(before?.best ?? 0, Math.min(1, dealt / today.hp))
  const record = { level, day: dayOf(now), tries: bossTries(coop) - today.left + 1, best, won: Boolean(before?.won) || won }
  let next = { ...coop, bosses: { ...coop.bosses, [place]: record } }
  let amount = 0
  let tickets = 0
  if (won) {
    amount = Math.max(500, placePps(coop, place) * BOSS_REWARD_SECONDS)
    tickets = today.level % 5 === 0 ? 1 : 0
    next = { ...pay(next, place, amount), tickets: next.tickets + tickets }
  }
  // A world's boss: its trophy (a decoration) once, and now and then a relic.
  let trophy = null
  let relic = null
  if (won && place !== 'farm') {
    if (today.level >= BOSS_TROPHY_LEVEL) {
      const given = giveDeco(next, `trophy-${place}`)
      if (given) {
        next = given
        trophy = DECOS.find((d) => d.id === `trophy-${place}`)
      }
    }
    if (today.level % BOSS_RELIC_EVERY === 0) {
      relic = rollRelic('long', 0, rolls[0], rolls[1])
      if (relic) next = addRelic(next, relic.id)
    }
  }
  return { coop: next, won, amount, tickets, level: today.level, trophy, relic }
}

/* ---------- Christmas (config/christmas.js) ---------- */

/** The finale's coop rewards, once: the reindeer hen and the Christmas village decor. */
export function claimXmas(coop, finale) {
  if (!finale || coop.claims.includes('xmas:finale')) return null
  const next = receiveHen(coop, HEN.get(XMAS_FINALE.coopHen)).coop
  const skins = next.skins.includes(XMAS_FINALE.coopDecor) ? next.skins : [...next.skins, XMAS_FINALE.coopDecor]
  return { ...next, skins, skin: { ...next.skin, decor: XMAS_FINALE.coopDecor }, claims: [...next.claims.slice(-99), 'xmas:finale'] }
}

/** An elf hen sent by another player, once per gift. */
export function receiveGift(coop, giftId) {
  const key = `gift:${giftId}`
  if (coop.claims.includes(key)) return null
  return { ...receiveHen(coop, HEN.get(XMAS_FINALE.giftHen)).coop, claims: [...coop.claims.slice(-99), key] }
}

/** Ends a tower fight (domain/summit.js), with this coop's tap damage as the cap. */
export const finishTowerFight = (coop, damage, now, rolls = []) => finishTower(coop, damage, now, towerDamage(coop), rolls)

/**
 * La pilule rouge (config/matrix.js): the coop starts again from nothing.
 * The farm before is kept, frozen, as a memory; claims stay (nothing is
 * given twice); the account, titles and boards' past entries are not the
 * coop's and stay as they are.
 */
export function takeRedPill(coop, now) {
  if (!redOpen(coop, now)) return null
  const before = matrixOf(coop)
  const fresh = freshCoop(now)
  return {
    ...fresh,
    claims: coop.claims,
    matrix: { choice: 'red', at: now, regret: before?.choice === 'blue', start: now, memory: snapshot(coop, now), wand: 0, created: false },
  }
}

/**
 * Le Sommet (config/summit.js): Transcendance's Essence and Vertus, the
 * infinite tower and the hens' equipment. Pure rules on the coop; the parts
 * that need the farm (the move itself) live in domain/coop.js.
 */
import {
  ESSENCE_BONUS,
  ESSENCE_SCALE,
  GEAR_BAG,
  GEAR_DROP_EVERY,
  GEAR_DROP_MAX,
  GEAR_FUSE,
  GEAR_LEVEL_STEP,
  GEAR_UPGRADE,
  GEAR_UPGRADE_GROWTH,
  GUARDIANS,
  MAIN_STAT,
  MAX_FLOOR,
  RARITIES,
  SIDE_STATS,
  SLOTS,
  SUMMIT_UNLOCK,
  TOWER_FLOOR_BONUS,
  TOWER_GROWTH,
  TOWER_HP,
  TOWER_SECONDS,
  TOWER_TAPS_PER_SECOND,
  TOWER_TRIES,
  VERTUS,
  VERTU_GROWTH,
} from '../config/summit.js'

const VERTU = new Map(VERTUS.map((v) => [v.id, v]))
const SLOT = new Map(SLOTS.map((s) => [s.id, s]))

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10)
/** Monday of the week (UTC), like the coop's other weekly boards. */
export function weekOf(now) {
  const date = new Date(now)
  const back = (date.getUTCDay() + 6) % 7
  return dayOf(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - back))
}

export const freshTower = () => ({ week: '', floor: 1, top: 0, day: '', tries: 0, best: 0 })
export const freshSummit = () => ({ essence: 0, ascends: 0, vertus: {}, tower: freshTower(), shards: 0, bag: [], worn: {}, next: 1 })
export const summitOf = (coop) => coop?.summit ?? freshSummit()

/** Le Sommet opens at SUMMIT_UNLOCK eggs laid in all (and stays open after a Transcendance). */
export const summitOpen = (coop) => coop.lifetime >= SUMMIT_UNLOCK || summitOf(coop).ascends > 0

/* ---------- Transcendance: Essence and Vertus ---------- */

export const essenceFor = (lifetime) => (lifetime >= SUMMIT_UNLOCK ? Math.floor(ESSENCE_SCALE * Math.cbrt(lifetime / SUMMIT_UNLOCK)) : 0)
/** Essence a Transcendance would bring now. */
export const essenceGain = (coop) => Math.max(0, essenceFor(coop.lifetime) - summitOf(coop).essence)
/** Lifetime eggs for the next Essence. */
export const nextEssenceAt = (coop) => ((Math.max(essenceFor(coop.lifetime), summitOf(coop).essence) + 1) / ESSENCE_SCALE) ** 3 * SUMMIT_UNLOCK
/** Production factor of the Essence ever earned. */
export const essenceMultiplier = (coop) => 1 + ESSENCE_BONUS * summitOf(coop).essence

export const vertuLevel = (coop, id) => summitOf(coop).vertus[id] ?? 0
const priceAt = (vertu, level) => Math.ceil(vertu.cost * VERTU_GROWTH ** level)
export const vertuCost = (coop, id) => {
  const vertu = VERTU.get(id)
  return vertu && vertuLevel(coop, id) < vertu.max ? priceAt(vertu, vertuLevel(coop, id)) : null
}
export const essenceSpent = (coop) =>
  Object.entries(summitOf(coop).vertus).reduce((acc, [id, level]) => {
    let spent = 0
    for (let l = 0; l < level; l++) spent += priceAt(VERTU.get(id), l)
    return acc + spent
  }, 0)
export const freeEssence = (coop) => summitOf(coop).essence - essenceSpent(coop)

export function buyVertu(coop, id) {
  const cost = vertuCost(coop, id)
  if (cost === null || freeEssence(coop) < cost) return null
  const s = summitOf(coop)
  return { ...coop, summit: { ...s, vertus: { ...s.vertus, [id]: vertuLevel(coop, id) + 1 } } }
}

/* ---------- Equipment ---------- */

const statsOf = (item) => {
  const main = MAIN_STAT[item.s]?.[item.m]
  const side = item.x >= 0 ? SIDE_STATS[item.x] : null
  return { main, side }
}
/** An item's bonuses: [{ key, value }], from its slot, rarity and level. */
export function itemStats(item) {
  const { main, side } = statsOf(item)
  const size = RARITIES[item.r].mult * (1 + GEAR_LEVEL_STEP * item.l)
  const list = []
  if (main) list.push({ key: main.key, value: main.per * size })
  if (side) list.push({ key: side.key, value: side.per * size })
  return list
}
export const itemName = (item) => {
  const slot = SLOT.get(item.s)
  return `${slot.names[item.id % slot.names.length]} ${['', 'rare', 'épique', 'légendaire', 'mythique'][item.r]}`.trim()
}
export const wornItems = (coop) => {
  const s = summitOf(coop)
  return Object.values(s.worn)
    .map((id) => s.bag.find((item) => item.id === id))
    .filter(Boolean)
}
export function gearEffect(coop, key) {
  let total = 0
  for (const item of wornItems(coop)) for (const stat of itemStats(item)) if (stat.key === key) total += stat.value
  return total
}

/** Lasting bonus of the summit for a key: Vertus, worn items, and the tower's best floor (production). */
export function summitEffect(coop, key) {
  const s = coop?.summit
  if (!s) return 0
  let total = gearEffect(coop, key)
  for (const v of VERTUS) if (v.key === key) total += v.per * (s.vertus[v.id] ?? 0)
  if (key === 'prod') total += TOWER_FLOOR_BONUS * s.tower.best
  return total
}

/** A new item: rolls in [0,1) pick its main bonus (charms) and its side bonus (epic and above). */
export function makeItem(summit, slot, rarity, rolls = [Math.random(), Math.random()]) {
  const mains = MAIN_STAT[slot]
  const m = Math.min(mains.length - 1, Math.floor(rolls[0] * mains.length))
  let x = rarity >= 2 ? Math.min(SIDE_STATS.length - 1, Math.floor(rolls[1] * SIDE_STATS.length)) : -1
  // Never the same bonus twice on one item.
  if (x >= 0 && SIDE_STATS[x].key === mains[m].key) x = (x + 1) % SIDE_STATS.length
  return { id: summit.next, s: slot, r: rarity, m, x, l: 0 }
}
const addItem = (summit, item) => (summit.bag.length >= GEAR_BAG ? summit : { ...summit, bag: [...summit.bag, item], next: summit.next + 1 })

/** Rarity of an item found on floor `floor`: the higher, the better; `luck` (Vertu) raises every chance. */
export function rollRarity(floor, luck, roll) {
  const boost = 1 + luck
  const chances = [
    Math.min(0.08, (0.001 + 0.0005 * floor) * boost),
    Math.min(0.25, (0.01 + 0.002 * floor) * boost),
    Math.min(0.55, (0.06 + 0.004 * floor) * boost),
    Math.min(0.9, (0.3 + 0.006 * floor) * boost),
  ]
  // chances[i] is the chance of rarity 4 − i or better.
  for (let i = 0; i < chances.length; i++) if (roll < chances[i]) return 4 - i
  return 0
}

export const upgradeCost = (item) => (item.l >= RARITIES[item.r].max ? null : Math.ceil(GEAR_UPGRADE * GEAR_UPGRADE_GROWTH ** item.l * (item.r + 1)))

export function upgradeItem(coop, id) {
  const s = summitOf(coop)
  const item = s.bag.find((i) => i.id === id)
  const cost = item ? upgradeCost(item) : null
  if (cost === null || s.shards < cost) return null
  return { ...coop, summit: { ...s, shards: s.shards - cost, bag: s.bag.map((i) => (i.id === id ? { ...i, l: i.l + 1 } : i)) } }
}

export function wearItem(coop, id) {
  const s = summitOf(coop)
  const item = s.bag.find((i) => i.id === id)
  if (!item) return null
  return { ...coop, summit: { ...s, worn: { ...s.worn, [item.s]: id } } }
}

export function takeOff(coop, slot) {
  const s = summitOf(coop)
  if (!s.worn[slot]) return null
  const { [slot]: _gone, ...worn } = s.worn
  return { ...coop, summit: { ...s, worn } }
}

/** Shards back for an item: its base and half of what its levels cost. */
export function salvageValue(item) {
  let spent = 0
  for (let l = 0; l < item.l; l++) spent += Math.ceil(GEAR_UPGRADE * GEAR_UPGRADE_GROWTH ** l * (item.r + 1))
  return 2 * (item.r + 1) ** 2 + Math.floor(spent / 2)
}

export function salvageItem(coop, id) {
  const s = summitOf(coop)
  const item = s.bag.find((i) => i.id === id)
  if (!item || Object.values(s.worn).includes(id)) return null
  return { ...coop, summit: { ...s, shards: s.shards + salvageValue(item), bag: s.bag.filter((i) => i.id !== id) } }
}

/** Items that could be fused with this one: same slot and rarity, not worn. */
export const fuseMates = (coop, id) => {
  const s = summitOf(coop)
  const item = s.bag.find((i) => i.id === id)
  if (!item || item.r >= RARITIES.length - 1) return []
  return s.bag.filter((i) => i.s === item.s && i.r === item.r && !Object.values(s.worn).includes(i.id))
}

/**
 * Fuses GEAR_FUSE items of one slot and rarity (none worn) into one of the
 * next rarity, of that slot; the best level among them carries half over.
 */
export function fuseItems(coop, ids, rolls = [Math.random(), Math.random()]) {
  const s = summitOf(coop)
  if (!Array.isArray(ids) || ids.length !== GEAR_FUSE || new Set(ids).size !== GEAR_FUSE) return null
  const items = ids.map((id) => s.bag.find((i) => i.id === id))
  if (items.some((i) => !i || Object.values(s.worn).includes(i.id))) return null
  const [first] = items
  if (first.r >= RARITIES.length - 1 || items.some((i) => i.s !== first.s || i.r !== first.r)) return null
  const made = { ...makeItem(s, first.s, first.r + 1, rolls), l: Math.floor(Math.max(...items.map((i) => i.l)) / 2) }
  const bag = s.bag.filter((i) => !ids.includes(i.id))
  return { coop: { ...coop, summit: { ...s, bag: [...bag, made], next: s.next + 1 } }, item: made }
}

/** A gear chest bought with feathers (config/feathers.js SWAPS): an item as rare as the best floor allows. */
export function chestItem(coop, rolls = [Math.random(), Math.random(), Math.random(), Math.random()]) {
  const s = summitOf(coop)
  if (s.bag.length >= GEAR_BAG) return null
  const slot = SLOTS[Math.min(SLOTS.length - 1, Math.floor(rolls[0] * SLOTS.length))].id
  return makeItem(s, slot, rollRarity(Math.max(1, s.tower.best), summitEffect(coop, 'luck'), rolls[1]), [rolls[2], rolls[3]])
}

/* ---------- La Tour infinie ---------- */

export const towerHp = (floor) => TOWER_HP * TOWER_GROWTH ** (floor - 1)
export const guardianOf = (floor) => GUARDIANS[Math.floor((floor - 1) / 10) % GUARDIANS.length]

/** The tower as it stands at `now`: back to floor 1 on a new week, tries back each day. */
export function towerOf(coop, now) {
  const t = summitOf(coop).tower
  const week = weekOf(now)
  const day = dayOf(now)
  const fresh = t.week === week ? t : { ...t, week, floor: 1, top: 0 }
  return fresh.day === day ? fresh : { ...fresh, day, tries: 0 }
}

export function towerToday(coop, now) {
  const t = towerOf(coop, now)
  return { floor: t.floor, hp: towerHp(t.floor), left: Math.max(0, TOWER_TRIES - t.tries), top: t.top, best: t.best }
}

/** The floor reached by a fight that dealt `dealt` from `floor`: every floor whose life it beats. */
export function floorReached(floor, dealt) {
  let n = floor - 1
  while (n < MAX_FLOOR && towerHp(n + 1) <= dealt) n++
  return n
}

/**
 * Ends a tower fight that dealt `damage` (each tap worth `tapDamage`). Every
 * floor beaten is climbed; each new floor pays shards (half its number), and
 * every GEAR_DROP_EVERY floors an item (at most GEAR_DROP_MAX a fight).
 */
export function finishTower(coop, damage, now, tapDamage, rolls = []) {
  const t = towerOf(coop, now)
  if (t.tries >= TOWER_TRIES) return null
  const dealt = Math.min(Math.max(0, damage), TOWER_SECONDS * TOWER_TAPS_PER_SECOND * tapDamage)
  const cleared = floorReached(t.floor, dealt)
  const won = cleared >= t.floor
  let s = summitOf(coop)
  let shards = 0
  const items = []
  let roll = 0
  const next = () => (roll < rolls.length ? rolls[roll++] : Math.random())
  if (won) {
    const luck = summitEffect(coop, 'luck')
    for (let n = t.floor; n <= cleared; n++) {
      shards += Math.ceil(n / 2)
      if (n % GEAR_DROP_EVERY === 0 && items.length < GEAR_DROP_MAX && s.bag.length < GEAR_BAG) {
        const slot = SLOTS[Math.min(SLOTS.length - 1, Math.floor(next() * SLOTS.length))].id
        const item = makeItem(s, slot, rollRarity(n, luck, next()), [next(), next()])
        s = addItem(s, item)
        items.push(item)
      }
    }
  }
  const tower = {
    ...t,
    tries: t.tries + 1,
    floor: won ? cleared + 1 : t.floor,
    top: Math.max(t.top, won ? cleared : 0),
    best: Math.max(t.best, won ? cleared : 0),
  }
  return {
    coop: { ...coop, summit: { ...s, shards: s.shards + shards, tower } },
    won,
    from: t.floor,
    to: tower.floor,
    climbed: won ? cleared - t.floor + 1 : 0,
    shards,
    items,
    share: Math.min(1, dealt / towerHp(t.floor)),
  }
}

/** This week's board line: the highest floor beaten this week. */
export function towerEntry(coop, pseudo, now) {
  if (!coop?.summit || !pseudo) return null
  const t = towerOf(coop, now)
  return t.top > 0 ? { week: t.week, pseudo, floor: t.top } : null
}

/* ---------- Checks ---------- */

export function validSummit(s) {
  if (s === null || s === undefined) return true
  const isMap = (m) => Boolean(m) && typeof m === 'object' && !Array.isArray(m)
  const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max
  if (!isMap(s) || !int(s.essence, 1e7) || !int(s.ascends, 1e6) || !int(s.shards, 1e12) || !int(s.next, 1e9)) return false
  if (!isMap(s.vertus) || !Object.entries(s.vertus).every(([id, n]) => VERTU.has(id) && int(n, VERTU.get(id).max))) return false
  const t = s.tower
  if (!isMap(t) || typeof t.week !== 'string' || typeof t.day !== 'string' || t.week.length > 10 || t.day.length > 10) return false
  if (!int(t.floor, MAX_FLOOR + 1) || t.floor < 1 || !int(t.top, MAX_FLOOR) || !int(t.best, MAX_FLOOR) || !int(t.tries, TOWER_TRIES)) return false
  if (!Array.isArray(s.bag) || s.bag.length > GEAR_BAG) return false
  const ids = new Set()
  for (const i of s.bag) {
    if (!isMap(i) || !int(i.id, 1e9) || i.id >= s.next || ids.has(i.id) || !SLOT.has(i.s) || !int(i.r, RARITIES.length - 1)) return false
    if (!int(i.m, MAIN_STAT[i.s].length - 1) || !Number.isInteger(i.x) || i.x < -1 || i.x >= SIDE_STATS.length || !int(i.l, RARITIES[i.r].max)) return false
    ids.add(i.id)
  }
  if (!isMap(s.worn)) return false
  return Object.entries(s.worn).every(([slot, id]) => SLOT.has(slot) && ids.has(id) && s.bag.find((i) => i.id === id).s === slot)
}

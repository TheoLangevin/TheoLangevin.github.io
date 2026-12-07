import { BUILDINGS, SPECIAL_HENS } from '../config/coop.js'
import { DECO_GROWTH, DECOS, DEFAULT_SPOTS, FARM_SIZE, FARM_SIZES, FOX, HENHOUSE, JOB, MAX_DECOS, SEASONS, defaultPath } from '../config/farm.js'

/*
 * Tiles are written "x,y" (Firestore keeps no arrays inside arrays):
 * farm = { b: { buildingId: "x,y" }, deco: [{ d: decoId, at: "x,y" }], paths: ["x,y"] | null, decos: { decoId: count },
 *          size?: 10 | 12 | 14, jobs?: { henId: "x,y" } }
 * `paths: null` means the default paths, never touched.
 */

const DECO = new Map(DECOS.map((d) => [d.id, d]))
const BUILDING_IDS = new Set(BUILDINGS.map((b) => b.id))
const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))
const SIZES = new Set(FARM_SIZES.map((f) => f.size))
export const tileKey = (x, y) => `${x},${y}`
const parse = (k) => k.split(',').map(Number)
export const onHenhouse = (x, y) => x < HENHOUSE && y < HENHOUSE
const TILE = /^\d{1,2},\d{1,2}$/

export const freshFarm = () => ({ b: {}, deco: [], paths: null, decos: {} })
const farmOf = (coop) => coop.farm ?? freshFarm()
/** The side of the land (10, then 12 and 14 when made bigger). */
export const farmSize = (coop) => farmOf(coop).size ?? FARM_SIZE
const insideOf = (n) => (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < n && y < n
const standableOf = (n) => (k) => typeof k === 'string' && TILE.test(k) && insideOf(n)(...parse(k)) && !onHenhouse(...parse(k))

/**
 * Where everything stands: every building owned (its chosen tile, or the
 * first free default spot), the decorations placed, and the path tiles.
 * `items` lists them as { kind, id, x, y, index? }.
 */
export function layoutOf(coop, farm = farmOf(coop)) {
  const n = farm.size ?? FARM_SIZE
  const standable = standableOf(n)
  const taken = new Set()
  const items = []
  const paths = new Set(farm.paths ?? [])
  if (!farm.paths) for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (defaultPath(x, y)) paths.add(tileKey(x, y))
  const owned = BUILDINGS.filter((b) => (coop.buildings?.[b.id] ?? 0) > 0)
  const placed = new Set()
  for (const b of owned) {
    const at = farm.b[b.id]
    if (at && standable(at) && !taken.has(at)) {
      taken.add(at)
      placed.add(b.id)
      items.push({ kind: 'building', id: b.id, x: parse(at)[0], y: parse(at)[1] })
    }
  }
  for (const [id, at] of Object.entries(farm.jobs ?? {})) {
    if (!coop.hens?.[id] || taken.has(at) || !standable(at)) continue
    taken.add(at)
    items.push({ kind: 'hen', id, x: parse(at)[0], y: parse(at)[1] })
  }
  farm.deco.forEach(({ d, at }, index) => {
    if (taken.has(at) || !standable(at)) return
    taken.add(at)
    items.push({ kind: 'deco', id: d, x: parse(at)[0], y: parse(at)[1], index })
  })
  for (const b of owned) {
    if (placed.has(b.id)) continue
    const free = (x, y) => !taken.has(tileKey(x, y)) && !(farm.paths && paths.has(tileKey(x, y)))
    const spot = DEFAULT_SPOTS.find(([x, y]) => free(x, y)) ?? freeTiles(taken, paths, n)[0]
    if (!spot) continue
    taken.add(tileKey(...spot))
    items.push({ kind: 'building', id: b.id, x: spot[0], y: spot[1] })
  }
  for (const k of taken) paths.delete(k)
  return { items, paths, taken, size: n }
}

function freeTiles(taken, paths, n) {
  const out = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!onHenhouse(x, y) && !taken.has(tileKey(x, y)) && !paths.has(tileKey(x, y))) out.push([x, y])
  return out
}

/** What stands on a tile: an item, 'henhouse', 'path', 'outside' or null. */
export function tileAt(coop, x, y, layout = layoutOf(coop)) {
  if (!insideOf(layout.size)(x, y)) return 'outside'
  if (onHenhouse(x, y)) return 'henhouse'
  return layout.items.find((it) => it.x === x && it.y === y) ?? (layout.paths.has(tileKey(x, y)) ? 'path' : null)
}

/** The layout as it is now, written down (so moving one thing does not shuffle the others). */
function pinned(coop) {
  const farm = farmOf(coop)
  const { items, paths } = layoutOf(coop, farm)
  const b = { ...farm.b }
  for (const it of items) if (it.kind === 'building') b[it.id] = tileKey(it.x, it.y)
  return { ...farm, b, paths: [...paths] }
}

const emptyAt = (coop, x, y) => {
  if (!insideOf(farmSize(coop))(x, y) || onHenhouse(x, y)) return false
  const there = tileAt(coop, x, y)
  return !there || there === 'path'
}

/** Moves a building or a decoration to an empty tile (a path under it goes). */
export function moveItem(coop, item, x, y) {
  if (!emptyAt(coop, x, y)) return coop
  const farm = pinned(coop)
  const at = tileKey(x, y)
  const paths = farm.paths.filter((k) => k !== at)
  if (item.kind === 'building') {
    if (!farm.b[item.id] || !(coop.buildings?.[item.id] > 0)) return coop
    return { ...coop, farm: { ...farm, paths, b: { ...farm.b, [item.id]: at } } }
  }
  if (item.kind === 'hen') {
    if (!farm.jobs?.[item.id]) return coop
    return { ...coop, farm: { ...farm, paths, jobs: { ...farm.jobs, [item.id]: at } } }
  }
  if (!farm.deco[item.index]) return coop
  return { ...coop, farm: { ...farm, paths, deco: farm.deco.map((d, i) => (i === item.index ? { ...d, at } : d)) } }
}

/** Swaps the tiles of two items. */
export function swapItems(coop, a, b) {
  const farm = pinned(coop)
  const at = (it) => (it.kind === 'building' ? farm.b[it.id] : it.kind === 'hen' ? farm.jobs?.[it.id] : farm.deco[it.index]?.at)
  const pa = at(a)
  const pb = at(b)
  if (!pa || !pb) return coop
  const put = (f, it, pos) =>
    it.kind === 'building'
      ? { ...f, b: { ...f.b, [it.id]: pos } }
      : it.kind === 'hen'
        ? { ...f, jobs: { ...f.jobs, [it.id]: pos } }
        : { ...f, deco: f.deco.map((d, i) => (i === it.index ? { ...d, at: pos } : d)) }
  return { ...coop, farm: put(put(farm, a, pb), b, pa) }
}

/** Draws or erases a path tile (only on an empty tile). */
export function togglePath(coop, x, y) {
  if (!emptyAt(coop, x, y)) return coop
  const farm = pinned(coop)
  const k = tileKey(x, y)
  const paths = farm.paths.includes(k) ? farm.paths.filter((p) => p !== k) : [...farm.paths, k]
  return { ...coop, farm: { ...farm, paths } }
}

export const decosOwned = (coop, id) => farmOf(coop).decos[id] ?? 0
export const decosPlaced = (coop, id) => farmOf(coop).deco.filter((d) => d.d === id).length
/** Decorations won, never bought (contest cups, monuments, boss trophies): they do not count in MAX_DECOS. */
export const isGift = (id) => Boolean(DECO.get(id)?.contest || DECO.get(id)?.monument || DECO.get(id)?.boss)
const bought = (decos) => Object.entries(decos).reduce((a, [id, n]) => a + (isGift(id) ? 0 : n), 0)
export const decosTotal = (coop) => bought(farmOf(coop).decos)
/** At most this many decorations placed on the farm. */
export const MAX_PLACED = 60
export const decoCost = (coop, id) => Math.ceil(DECO.get(id).cost * DECO_GROWTH ** decosOwned(coop, id))
export const decoLocked = (coop, id) =>
  (DECO.get(id)?.need ?? 0) > coop.trophies.length || Boolean(DECO.get(id)?.world && !coop.worlds?.[DECO.get(id).world])

/** The season on at this date (config/farm.js SEASONS), or null. */
export function seasonOn(now = Date.now()) {
  const month = new Date(now).getMonth() + 1
  return Object.keys(SEASONS).find((id) => SEASONS[id].months.includes(month)) ?? null
}

/** Can this decoration be bought now? (Seasonal ones only in their months.) */
export const decoForSale = (id, now = Date.now()) => !isGift(id) && (!DECO.get(id)?.season || DECO.get(id).season === seasonOn(now))

/* ---------- The farm contest ---------- */

/** Weeks won at the farm contest (its cups). */
export const contestWins = (coop) => DECOS.filter((d) => d.contest).reduce((acc, d) => acc + decosOwned(coop, d.id), 0)

/** A decoration won once (a monument, a boss trophy): straight to the shed; null when already owned. */
export function giveDeco(coop, id) {
  if (!DECO.has(id) || decosOwned(coop, id) > 0) return null
  const farm = farmOf(coop)
  return { ...coop, farm: { ...farm, decos: { ...farm.decos, [id]: 1 } } }
}

/** The cup for a rank (1-3) of a week's contest, once per week; null when already claimed or no cup. */
export function claimContest(coop, week, rank) {
  const cup = DECOS.find((d) => d.contest === rank)
  const claim = `contest:${week}`
  if (!cup || coop.claims?.includes(claim)) return null
  const farm = farmOf(coop)
  return {
    ...coop,
    claims: [...(coop.claims ?? []).slice(-99), claim],
    farm: { ...farm, decos: { ...farm.decos, [cup.id]: decosOwned(coop, cup.id) + 1 } },
  }
}

/** Buys a decoration; placed on the tile given when it is empty, else kept in the shed. */
export function buyDeco(coop, id, x, y, now = Date.now()) {
  if (!DECO.has(id) || decoLocked(coop, id) || !decoForSale(id, now) || decosTotal(coop) >= MAX_DECOS) return null
  const cost = decoCost(coop, id)
  const world = DECO.get(id).world
  const purse = world ? coop.worlds[world].amount : coop.eggs
  if (purse < cost) return null
  const farm = farmOf(coop)
  const paid = world
    ? { ...coop, worlds: { ...coop.worlds, [world]: { ...coop.worlds[world], amount: purse - cost } } }
    : { ...coop, eggs: coop.eggs - cost }
  const next = { ...paid, farm: { ...farm, decos: { ...farm.decos, [id]: decosOwned(coop, id) + 1 } } }
  return x == null ? next : (placeDeco(next, id, x, y) ?? next)
}

/** Puts a decoration from the shed on an empty tile. */
export function placeDeco(coop, id, x, y) {
  if (decosPlaced(coop, id) >= decosOwned(coop, id) || !emptyAt(coop, x, y) || farmOf(coop).deco.length >= MAX_PLACED) return null
  const farm = pinned(coop)
  const at = tileKey(x, y)
  return { ...coop, farm: { ...farm, paths: farm.paths.filter((k) => k !== at), deco: [...farm.deco, { d: id, at }] } }
}

/** Puts a placed decoration back in the shed. */
export function storeDeco(coop, index) {
  const farm = pinned(coop)
  if (!farm.deco[index]) return coop
  return { ...coop, farm: { ...farm, deco: farm.deco.filter((_, i) => i !== index) } }
}

/** The farm as it comes: buildings on their default spots, default paths; decorations go to the shed, hens off work. */
export const resetFarm = (coop) => {
  const farm = farmOf(coop)
  return { ...coop, farm: { ...freshFarm(), decos: farm.decos, ...(farm.size ? { size: farm.size } : {}) } }
}

/* ---------- Hens at work ---------- */

export const henPosts = (coop) => Object.keys(farmOf(coop).jobs ?? {}).filter((id) => coop.hens?.[id])

/** Posts a special hen on an empty tile (up to `posts` hens at work). */
export function postHen(coop, id, x, y, posts) {
  if (!coop.hens?.[id] || !HEN.has(id) || !emptyAt(coop, x, y)) return null
  const farm = pinned(coop)
  const jobs = { ...(farm.jobs ?? {}) }
  if (!jobs[id] && henPosts(coop).length >= posts) return null
  const at = tileKey(x, y)
  jobs[id] = at
  return { ...coop, farm: { ...farm, paths: farm.paths.filter((k) => k !== at), jobs } }
}

/** Sends a hen back from work. */
export function unpostHen(coop, id) {
  const farm = pinned(coop)
  if (!farm.jobs?.[id]) return coop
  const jobs = { ...farm.jobs }
  delete jobs[id]
  return { ...coop, farm: { ...farm, jobs } }
}

/** Is it this hen's trade (her bonus names this building)? */
export const henTrade = (henId, buildingId) => Boolean(HEN.get(henId)?.bonus.buildings?.[buildingId])

/**
 * What hens at work add to each building: JOB.near per hen on a tile next
 * to it (diagonals too), JOB.trade when it is her trade.
 */
export function jobBoosts(coop, layout = layoutOf(coop)) {
  const boosts = {}
  const hens = layout.items.filter((it) => it.kind === 'hen')
  if (!hens.length) return boosts
  for (const b of layout.items) {
    if (b.kind !== 'building') continue
    for (const h of hens) {
      if (Math.max(Math.abs(h.x - b.x), Math.abs(h.y - b.y)) !== 1) continue
      boosts[b.id] = (boosts[b.id] ?? 0) + (henTrade(h.id, b.id) ? JOB.trade : JOB.near)
    }
  }
  return boosts
}

/* ---------- The night fox ---------- */

/** How well the decorations placed guard the farm (0 to 1). */
export function foxGuard(coop) {
  const points = farmOf(coop).deco.reduce((acc, { d }) => acc + (DECO.get(d)?.fox ?? 0), 0)
  return Math.min(1, points / FOX.guard)
}

/** Eggs the fox takes when it gets in. */
export const foxTake = (coop, pps) => Math.floor(Math.min(coop.eggs * FOX.steal, pps * FOX.maxMinutes * 60))

/* ---------- Bigger land ---------- */

/** The next size the land can grow to, or null. */
export function nextSize(coop) {
  const i = FARM_SIZES.findIndex((f) => f.size === farmSize(coop))
  return FARM_SIZES[i + 1] ?? null
}

/** Feathers spent on land (counted by freeFeathers). */
export const landFeathers = (coop) => FARM_SIZES.filter((f) => f.size <= farmSize(coop)).reduce((acc, f) => acc + (f.feathers ?? 0), 0)

/** Makes the land bigger; `free` is the player's free feathers. */
export function growLand(coop, free) {
  const next = nextSize(coop)
  if (!next || coop.trophies.length < next.trophies || free < next.feathers) return null
  return { ...coop, farm: { ...pinned(coop), size: next.size } }
}

/** Is this a farm the save may hold? */
export function validFarm(farm) {
  if (farm == null) return true
  if (typeof farm !== 'object' || Array.isArray(farm)) return false
  const { b, deco, paths, decos } = farm
  if (farm.size != null && !SIZES.has(farm.size)) return false
  const standable = standableOf(farm.size ?? FARM_SIZE)
  const jobs = farm.jobs ?? {}
  if (typeof jobs !== 'object' || Array.isArray(jobs) || Object.keys(jobs).length > 6) return false
  if (!Object.entries(jobs).every(([id, at]) => HEN.has(id) && standable(at))) return false
  if (!b || typeof b !== 'object' || Array.isArray(b) || !Array.isArray(deco) || !(paths === null || Array.isArray(paths))) return false
  if (!decos || typeof decos !== 'object' || Array.isArray(decos)) return false
  if (!Object.entries(b).every(([id, at]) => BUILDING_IDS.has(id) && standable(at))) return false
  if (!Object.entries(decos).every(([id, n]) => DECO.has(id) && Number.isInteger(n) && n >= 0)) return false
  if (bought(decos) > MAX_DECOS || deco.length > MAX_PLACED) return false
  if (!deco.every((x) => x && DECO.has(x.d) && standable(x.at) && Object.keys(x).length === 2)) return false
  if (DECOS.some((d) => deco.filter((x) => x.d === d.id).length > (decos[d.id] ?? 0))) return false
  if (paths && (paths.length > 14 * 14 || !paths.every((k) => typeof k === 'string' && TILE.test(k)))) return false
  return true
}

/** What visitors see: the layout, without the shed. */
export function publicLayout(coop) {
  const farm = coop.farm
  if (!farm) return null
  return { b: farm.b, deco: farm.deco, paths: farm.paths, ...(farm.size ? { size: farm.size } : {}), ...(farm.jobs ? { jobs: farm.jobs } : {}) }
}

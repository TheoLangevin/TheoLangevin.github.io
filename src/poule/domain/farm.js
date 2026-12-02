import { BUILDINGS } from '../config/coop.js'
import { DECO_GROWTH, DECOS, DEFAULT_SPOTS, FARM_SIZE, HENHOUSE, MAX_DECOS, defaultPath } from '../config/farm.js'

/*
 * Tiles are written "x,y" (Firestore keeps no arrays inside arrays):
 * farm = { b: { buildingId: "x,y" }, deco: [{ d: decoId, at: "x,y" }], paths: ["x,y"] | null, decos: { decoId: count } }
 * `paths: null` means the default paths, never touched.
 */

const DECO = new Map(DECOS.map((d) => [d.id, d]))
const BUILDING_IDS = new Set(BUILDINGS.map((b) => b.id))
export const tileKey = (x, y) => `${x},${y}`
const parse = (k) => k.split(',').map(Number)
const inside = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < FARM_SIZE && y < FARM_SIZE
export const onHenhouse = (x, y) => x < HENHOUSE && y < HENHOUSE
const TILE = /^\d,\d$/
const standable = (k) => typeof k === 'string' && TILE.test(k) && inside(...parse(k)) && !onHenhouse(...parse(k))

export const freshFarm = () => ({ b: {}, deco: [], paths: null, decos: {} })
const farmOf = (coop) => coop.farm ?? freshFarm()

/**
 * Where everything stands: every building owned (its chosen tile, or the
 * first free default spot), the decorations placed, and the path tiles.
 * `items` lists them as { kind, id, x, y, index? }.
 */
export function layoutOf(coop, farm = farmOf(coop)) {
  const taken = new Set()
  const items = []
  const paths = new Set(farm.paths ?? [])
  if (!farm.paths) for (let x = 0; x < FARM_SIZE; x++) for (let y = 0; y < FARM_SIZE; y++) if (defaultPath(x, y)) paths.add(tileKey(x, y))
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
  farm.deco.forEach(({ d, at }, index) => {
    if (taken.has(at) || !standable(at)) return
    taken.add(at)
    items.push({ kind: 'deco', id: d, x: parse(at)[0], y: parse(at)[1], index })
  })
  for (const b of owned) {
    if (placed.has(b.id)) continue
    const free = (x, y) => !taken.has(tileKey(x, y)) && !(farm.paths && paths.has(tileKey(x, y)))
    const spot = DEFAULT_SPOTS.find(([x, y]) => free(x, y)) ?? freeTiles(taken, paths)[0]
    if (!spot) continue
    taken.add(tileKey(...spot))
    items.push({ kind: 'building', id: b.id, x: spot[0], y: spot[1] })
  }
  for (const k of taken) paths.delete(k)
  return { items, paths, taken }
}

function freeTiles(taken, paths) {
  const out = []
  for (let y = 0; y < FARM_SIZE; y++) for (let x = 0; x < FARM_SIZE; x++) if (!onHenhouse(x, y) && !taken.has(tileKey(x, y)) && !paths.has(tileKey(x, y))) out.push([x, y])
  return out
}

/** What stands on a tile: an item, 'henhouse', 'path', 'outside' or null. */
export function tileAt(coop, x, y, layout = layoutOf(coop)) {
  if (!inside(x, y)) return 'outside'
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
  if (!inside(x, y) || onHenhouse(x, y)) return false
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
  if (!farm.deco[item.index]) return coop
  return { ...coop, farm: { ...farm, paths, deco: farm.deco.map((d, i) => (i === item.index ? { ...d, at } : d)) } }
}

/** Swaps the tiles of two items. */
export function swapItems(coop, a, b) {
  const farm = pinned(coop)
  const at = (it) => (it.kind === 'building' ? farm.b[it.id] : farm.deco[it.index]?.at)
  const pa = at(a)
  const pb = at(b)
  if (!pa || !pb) return coop
  const put = (f, it, pos) =>
    it.kind === 'building' ? { ...f, b: { ...f.b, [it.id]: pos } } : { ...f, deco: f.deco.map((d, i) => (i === it.index ? { ...d, at: pos } : d)) }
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
export const decosTotal = (coop) => Object.values(farmOf(coop).decos).reduce((a, b) => a + b, 0)
export const decoCost = (coop, id) => Math.ceil(DECO.get(id).cost * DECO_GROWTH ** decosOwned(coop, id))
export const decoLocked = (coop, id) => (DECO.get(id)?.need ?? 0) > coop.trophies.length

/** Buys a decoration; placed on the tile given when it is empty, else kept in the shed. */
export function buyDeco(coop, id, x, y) {
  if (!DECO.has(id) || decoLocked(coop, id) || decosTotal(coop) >= MAX_DECOS) return null
  const cost = decoCost(coop, id)
  if (coop.eggs < cost) return null
  const farm = farmOf(coop)
  const next = { ...coop, eggs: coop.eggs - cost, farm: { ...farm, decos: { ...farm.decos, [id]: decosOwned(coop, id) + 1 } } }
  return x == null ? next : (placeDeco(next, id, x, y) ?? next)
}

/** Puts a decoration from the shed on an empty tile. */
export function placeDeco(coop, id, x, y) {
  if (decosPlaced(coop, id) >= decosOwned(coop, id) || !emptyAt(coop, x, y)) return null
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

/** The farm as it comes: buildings on their default spots, default paths; decorations go to the shed. */
export const resetFarm = (coop) => ({ ...coop, farm: { ...freshFarm(), decos: farmOf(coop).decos } })

/** Is this a farm the save may hold? */
export function validFarm(farm) {
  if (farm == null) return true
  if (typeof farm !== 'object' || Array.isArray(farm)) return false
  const { b, deco, paths, decos } = farm
  if (!b || typeof b !== 'object' || Array.isArray(b) || !Array.isArray(deco) || !(paths === null || Array.isArray(paths))) return false
  if (!decos || typeof decos !== 'object' || Array.isArray(decos)) return false
  if (!Object.entries(b).every(([id, at]) => BUILDING_IDS.has(id) && standable(at))) return false
  if (!Object.entries(decos).every(([id, n]) => DECO.has(id) && Number.isInteger(n) && n >= 0)) return false
  if (Object.values(decos).reduce((a, n) => a + n, 0) > MAX_DECOS) return false
  if (!deco.every((x) => x && DECO.has(x.d) && standable(x.at) && Object.keys(x).length === 2)) return false
  if (DECOS.some((d) => deco.filter((x) => x.d === d.id).length > (decos[d.id] ?? 0))) return false
  if (paths && (paths.length > FARM_SIZE * FARM_SIZE || !paths.every((k) => typeof k === 'string' && TILE.test(k)))) return false
  return true
}

/** What visitors see: the layout, without the shed. */
export function publicLayout(coop) {
  const farm = coop.farm
  if (!farm) return null
  return { b: farm.b, deco: farm.deco, paths: farm.paths }
}

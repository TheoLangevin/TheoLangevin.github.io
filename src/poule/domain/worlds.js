import { FEATHER_BONUS, MILESTONES } from '../config/coop.js'
import {
  AUTOMATA,
  CONSTELLATIONS,
  COUNTER,
  DREAM,
  FROST,
  STAR_BASE,
  STAR_GROWTH,
  STARS_PER,
  TIDE,
  VEIN,
  WORLD_STEPS,
  FACTORY_BOOST,
  PORTAL_GIFT_FIRST,
  WORLD_COST_GROWTH,
  WORLD_FARM_BONUS,
  WORLD_TAP_SHARE,
  WORLDS,
  worldById,
  worldScale,
} from '../config/worlds.js'
import { addBoost, addRelic, dayOf, production, rollRelic, worldHenBonus } from './coop.js'
import { giveDeco } from './farm.js'
import { summitEffect } from './summit.js'

/** Pure rules of the worlds beyond the farm. `coop.worlds` maps an opened world to { amount, lifetime, buildings }. */

const freshWorld = (world) => {
  const gift = world.buildings[0].cost * PORTAL_GIFT_FIRST
  return { amount: gift, lifetime: gift, buildings: {} }
}

export const isOpen = (coop, id) => Boolean(coop.worlds?.[id])

/** The next world to open (in order), or null. */
export const nextWorld = (coop) => WORLDS.find((world) => !isOpen(coop, world.id)) ?? null

export function validWorlds(worlds) {
  if (!worlds || typeof worlds !== 'object' || Array.isArray(worlds)) return false
  return Object.entries(worlds).every(([id, w]) => {
    const world = worldById(id)
    if (!world || !w || typeof w !== 'object') return false
    if (![w.amount, w.lifetime].every((n) => Number.isFinite(n) && n >= 0) || w.amount > w.lifetime * (1 + 1e-9) + 1) return false
    if (!w.buildings || typeof w.buildings !== 'object') return false
    if (w.ice !== undefined && !(Number.isFinite(w.ice) && w.ice >= 0)) return false
    if (w.vein !== undefined && !(Number.isInteger(w.vein) && w.vein >= 0)) return false
    if (w.auto !== undefined && typeof w.auto !== 'boolean') return false
    if (w.stars !== undefined) {
      if (!w.stars || typeof w.stars !== 'object' || Array.isArray(w.stars)) return false
      if (!Object.entries(w.stars).every(([c, n]) => CONSTELLATIONS.some((x) => x.id === c) && Number.isInteger(n) && n >= 0 && n <= STARS_PER)) return false
    }
    return Object.entries(w.buildings).every(
      ([bid, n]) => world.buildings.some((b) => b.id === bid) && Number.isInteger(n) && n >= 0 && n <= 10000,
    )
  })
}

/** A portal's price in eggs (the summit's Passe-mondes takes off up to half). */
export const portalCost = (coop, id) => (worldById(id)?.portal ?? Infinity) * (1 - Math.min(0.5, summitEffect(coop, 'portal')))

/** Opens a world's portal: needs the one before it opened, costs eggs only. */
export function openPortal(coop, id) {
  const index = WORLDS.findIndex((world) => world.id === id)
  if (index < 0 || isOpen(coop, id) || (index > 0 && !isOpen(coop, WORLDS[index - 1].id))) return null
  const cost = portalCost(coop, id)
  if (coop.eggs < cost) return null
  return { ...coop, eggs: coop.eggs - cost, worlds: { ...coop.worlds, [id]: freshWorld(WORLDS[index]) } }
}

export const worldOwned = (coop, id, bid) => coop.worlds[id]?.buildings[bid] ?? 0

export const worldCost = (world, building, count, n = 1) => {
  const growth = world.growth ?? WORLD_COST_GROWTH
  const base = building.cost * growth ** count
  return Math.ceil((base * (growth ** n - 1)) / (growth - 1))
}

/** Share the world's factories add to its production. */
export const factoryBoost = (coop, id) =>
  worldById(id).buildings.filter((b) => b.factory).reduce((acc, b) => acc + worldOwned(coop, id, b.id) * FACTORY_BOOST, 0)

/** Production per second of one building of a world (milestones, factories, feathers). */
export function worldBuildingPps(coop, id, building) {
  const count = worldOwned(coop, id, building.id)
  if (!count || building.factory) return 0
  const milestones = MILESTONES.filter((m) => count >= m).length
  return building.pps * count * 2 ** milestones * (1 + factoryBoost(coop, id) + worldHenBonus(coop, id)) * (1 + FEATHER_BONUS * coop.feathers)
}

export const worldPps = (coop, id) =>
  isOpen(coop, id) ? worldById(id).buildings.reduce((acc, b) => acc + worldBuildingPps(coop, id, b), 0) : 0

export const worldTapValue = (coop, id) => worldScale(worldById(id)) + worldPps(coop, id) * WORLD_TAP_SHARE

/** Adds `amount` of a world's currency. */
export const addWorld = (coop, id, amount) => add(coop, id, amount)

const add = (coop, id, amount) => {
  const w = coop.worlds[id]
  return { ...coop, worlds: { ...coop.worlds, [id]: { ...w, amount: w.amount + amount, lifetime: w.lifetime + amount } } }
}

export const tapWorld = (coop, id, n, share = 1) =>
  isOpen(coop, id) ? add(coop, id, worldTapValue(coop, id) * Math.max(0, Math.floor(n)) * share) : coop

/**
 * Every opened world produces for `seconds` (times `share`, for the time
 * away). `now` (ms) puts the island's tide at that moment; without it (time
 * away) the tide counts on average and the dream world dreams.
 */
export function advanceWorlds(coop, seconds, share = 1, now = null) {
  let next = coop
  for (const id of Object.keys(coop.worlds ?? {})) {
    const pps = worldPps(coop, id)
    if (!(pps > 0)) continue
    let made = pps * seconds * share
    if (id === 'island') made *= now == null ? 1 + ((TIDE.factor - 1) * TIDE.high) / TIDE.every : tideOn(now) ? TIDE.factor : 1
    if (id === 'dream' && now == null) made *= dreamFactor(seconds)
    if (id === 'pole') {
      const w = next.worlds.pole
      const frozen = Math.min(made * FROST.share, Math.max(0, iceCap(coop) - (w.ice ?? 0)))
      next = add(next, id, made - frozen)
      next = { ...next, worlds: { ...next.worlds, pole: { ...next.worlds.pole, ice: (w.ice ?? 0) + frozen } } }
      continue
    }
    next = add(next, id, made)
  }
  return next
}

/* ---------- What a world gives the farm ---------- */

/** A world's level: one per power of ten it produced in all. */
export const worldLevel = (coop, id) => (isOpen(coop, id) ? Math.floor(Math.log10(1 + coop.worlds[id].lifetime)) : 0)

/** A world's own perk for the farm, at its level. */
export const perkOf = (coop, id) => {
  const perk = worldById(id).perk
  return Math.min(perk.max, perk.per * worldLevel(coop, id))
}

/** The sum of the worlds' perks of a kind (tap, offline, cost, managed, feathers, golden). */
export const worldPerk = (coop, key) => WORLDS.reduce((acc, w) => acc + (w.perk.key === key && isOpen(coop, w.id) ? perkOf(coop, w.id) : 0), 0)

/* ---------- Mechanics ---------- */

/** Island: is the tide high at `now`, and seconds until it changes. */
export const tideOn = (now) => (now / 1000) % TIDE.every < TIDE.high
export const tideLeft = (now) => {
  const t = (now / 1000) % TIDE.every
  return Math.ceil(t < TIDE.high ? TIDE.high - t : TIDE.every - t)
}

/** Dream world: how much more the time away pays there. */
export const dreamFactor = (seconds) => 1 + (DREAM.factor - 1) * Math.min(1, seconds / (DREAM.hours * 3600))

/** Pole: the most ice that can wait, and breaking it (it pays FROST.factor times). */
export const iceCap = (coop) => worldPps(coop, 'pole') * FROST.capHours * 3600
export const iceOf = (coop) => coop.worlds?.pole?.ice ?? 0
export function breakIce(coop) {
  const ice = iceOf(coop)
  if (!isOpen(coop, 'pole') || ice <= 0) return null
  const next = add(coop, 'pole', ice * FROST.factor)
  return { coop: { ...next, worlds: { ...next.worlds, pole: { ...next.worlds.pole, ice: 0 } } }, gained: ice * FROST.factor }
}

/** Desert: the vein of the moment (one per VEIN.every), its reward, and digging it. */
export const veinWindow = (now) => Math.floor(now / 1000 / VEIN.every)
export const veinReady = (coop, now) => isOpen(coop, 'desert') && coop.worlds.desert.vein !== veinWindow(now)
export const veinReward = (coop) =>
  Math.max(worldById('desert').buildings[0].cost * VEIN.floor, worldPps(coop, 'desert') * VEIN.seconds)
export function digVein(coop, now) {
  if (!veinReady(coop, now)) return null
  const gained = veinReward(coop)
  const next = add(coop, 'desert', gained)
  return { coop: { ...next, worlds: { ...next.worlds, desert: { ...next.worlds.desert, vein: veinWindow(now) } } }, gained }
}
export const veinNext = (now) => Math.ceil(VEIN.every - ((now / 1000) % VEIN.every))

/** City: automata, once a robot hen is bought; on unless switched off. */
export const automataUnlocked = (coop) => worldOwned(coop, 'city', AUTOMATA.need) > 0
export const automataOn = (coop) => automataUnlocked(coop) && coop.worlds.city.auto !== false
export const toggleAutomata = (coop) =>
  automataUnlocked(coop) ? { ...coop, worlds: { ...coop.worlds, city: { ...coop.worlds.city, auto: !automataOn(coop) } } } : coop

/** The automata buy, in every world, the cheapest building while it costs at most AUTOMATA.share of the currency. */
export function automataBuy(coop, limit = 25) {
  if (!automataOn(coop)) return { coop, bought: 0 }
  let next = coop
  let bought = 0
  for (const id of Object.keys(coop.worlds)) {
    const world = worldById(id)
    if (world.manual) continue
    for (let i = 0; i < limit; i++) {
      const { shown } = visibleWorldBuildings(next, id)
      const cheapest = shown
        .filter((b) => !worldBuildingLock(next, id, b.id))
        .map((b) => ({ b, cost: worldCost(world, b, worldOwned(next, id, b.id)) }))
        .sort((a, b) => a.cost - b.cost)[0]
      if (!cheapest || cheapest.cost > next.worlds[id].amount * AUTOMATA.share) break
      next = buyWorldBuildings(next, id, cheapest.b.id, 1)
      bought++
    }
  }
  return { coop: next, bought }
}

/** Nebula: constellations. */
export const starsOf = (coop, cid) => coop.worlds?.nebula?.stars?.[cid] ?? 0
export const starsBought = (coop) => Object.values(coop.worlds?.nebula?.stars ?? {}).reduce((a, n) => a + n, 0)
export const starCost = (coop) => STAR_BASE * STAR_GROWTH ** starsBought(coop)
export function buyStar(coop, cid) {
  if (!isOpen(coop, 'nebula') || !CONSTELLATIONS.some((c) => c.id === cid) || starsOf(coop, cid) >= STARS_PER) return null
  const cost = starCost(coop)
  const w = coop.worlds.nebula
  if (w.amount < cost) return null
  return { ...coop, worlds: { ...coop.worlds, nebula: { ...w, amount: w.amount - cost, stars: { ...(w.stars ?? {}), [cid]: starsOf(coop, cid) + 1 } } } }
}
/** What the stars add to a kind of bonus (prod, tap, golden, offline). */
export const starBonus = (coop, key) =>
  CONSTELLATIONS.filter((c) => c.key === key).reduce((acc, c) => {
    const n = starsOf(coop, c.id)
    return acc + c.per * n + (n >= STARS_PER ? c.full : 0)
  }, 0)

/* ---------- Counters ---------- */

const shopOf = (coop, now) => (coop.wshop?.day === dayOf(now) ? coop.wshop : { day: dayOf(now), n: {} })
const offerKey = (id, offer) => `${id}:${offer.id}`
export const offerBought = (coop, id, offer, now) => shopOf(coop, now).n[offerKey(id, offer)] ?? 0
export const offerPrice = (coop, id, offer, now) =>
  Math.ceil(Math.max(worldById(id).buildings[1].cost, worldPps(coop, id) * offer.seconds) * 2 ** offerBought(coop, id, offer, now))

/** Buys an offer of a world's counter; `rolls` (3 numbers in [0,1)) pick a relic. Returns { coop, relic? } or null. */
export function buyOffer(coop, id, offerId, now, rolls = [Math.random(), Math.random(), Math.random()]) {
  const offer = COUNTER[id]?.find((o) => o.id === offerId)
  if (!offer || !isOpen(coop, id) || offerBought(coop, id, offer, now) >= offer.max) return null
  const price = offerPrice(coop, id, offer, now)
  const w = coop.worlds[id]
  if (w.amount < price) return null
  const shop = shopOf(coop, now)
  let next = {
    ...coop,
    worlds: { ...coop.worlds, [id]: { ...w, amount: w.amount - price } },
    wshop: { day: shop.day, n: { ...shop.n, [offerKey(id, offer)]: offerBought(coop, id, offer, now) + 1 } },
  }
  let relic = null
  if (offer.boost) next = addBoost(next, offer.boost)
  if (offer.grain) next = { ...next, grain: next.grain + offer.grain }
  if (offer.tickets) next = { ...next, tickets: next.tickets + offer.tickets }
  if (offer.fragments) next = { ...next, fragments: next.fragments + offer.fragments }
  if (offer.eggSeconds) {
    const eggs = production(coop) * offer.eggSeconds
    next = { ...next, eggs: next.eggs + eggs, total: next.total + eggs, lifetime: next.lifetime + eggs }
  }
  if (offer.relic) {
    relic = rollRelic('long', 0, rolls[1], rolls[2])
    if (relic) next = addRelic(next, relic.id)
  }
  return { coop: next, relic }
}

/* ---------- Milestones ---------- */

/** What a step needs in a world: WORLD_STEPS' amounts times the world's scale. */
export const stepAt = (id, index) => WORLD_STEPS[index].at * (worldById(id).buildings[0].cost / 20)
export const stepClaimed = (coop, id, index) => (coop.wsteps ?? []).includes(`${id}:${index}`)
export const stepReady = (coop, id, index) => isOpen(coop, id) && !stepClaimed(coop, id, index) && coop.worlds[id].lifetime >= stepAt(id, index)
export const stepsReady = (coop) =>
  WORLDS.reduce((acc, w) => acc + WORLD_STEPS.filter((_, i) => stepReady(coop, w.id, i)).length, 0)

/** Claims a step: its reward; the last one gives the world's monument. */
export function claimStep(coop, id, index) {
  if (!stepReady(coop, id, index)) return null
  const step = WORLD_STEPS[index]
  let next = { ...coop, wsteps: [...(coop.wsteps ?? []), `${id}:${index}`] }
  if (step.tickets) next = { ...next, tickets: next.tickets + step.tickets }
  if (step.fragments) next = { ...next, fragments: next.fragments + step.fragments }
  for (const [boost, n] of Object.entries(step.boosts ?? {})) next = addBoost(next, boost, n)
  if (step.monument) next = giveDeco(next, `monument-${id}`) ?? next
  return next
}

/** Buys `n` buildings of a world ('max': as many as affordable). */
/**
 * What a world's building still waits for, in a world with a `chain`: that many
 * of the building before it. Null when it can be bought.
 */
export function worldBuildingLock(coop, id, bid) {
  const world = worldById(id)
  const index = world?.buildings.findIndex((b) => b.id === bid) ?? -1
  if (!world?.chain || index < 1) return null
  const before = world.buildings[index - 1]
  const owned = worldOwned(coop, id, before.id)
  return owned >= world.chain ? null : { building: before, need: world.chain, owned }
}

export function buyWorldBuildings(coop, id, bid, n) {
  const world = worldById(id)
  const building = world?.buildings.find((b) => b.id === bid)
  if (!building || !isOpen(coop, id) || worldBuildingLock(coop, id, bid)) return coop
  const owned = worldOwned(coop, id, bid)
  const amount = coop.worlds[id].amount
  let count = n
  if (n === 'palier') count = (MILESTONES.find((m) => owned < m) ?? owned + 1) - owned
  if (n === 'max') {
    count = 0
    while (count < 10000 && worldCost(world, building, owned, count + 1) <= amount) count++
  }
  if (!(count >= 1)) return coop
  const cost = worldCost(world, building, owned, count)
  if (cost > amount) return coop
  const w = coop.worlds[id]
  return {
    ...coop,
    bought: coop.bought + count,
    worlds: { ...coop.worlds, [id]: { ...w, amount: w.amount - cost, buildings: { ...w.buildings, [bid]: owned + count } } },
  }
}

/** What one world adds to the farm's production. */
export const worldFarmBonus = (coop, id) => (isOpen(coop, id) ? WORLD_FARM_BONUS * Math.log10(1 + coop.worlds[id].lifetime) : 0)
export const worldsFarmBonus = (coop) => WORLDS.reduce((acc, world) => acc + worldFarmBonus(coop, world.id), 0)

/** A building of a world shows once its world holds half its price (or owns it); plus the next as a mystery. */
export function visibleWorldBuildings(coop, id) {
  const world = worldById(id)
  const w = coop.worlds[id]
  const shown = world.buildings.filter((b, i) => i === 0 || worldOwned(coop, id, b.id) > 0 || w.lifetime >= b.cost / 2)
  return { shown, next: world.buildings.find((b) => !shown.includes(b)) ?? null }
}

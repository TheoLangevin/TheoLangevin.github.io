import {
  AMBER_MINUTES,
  APPEAL_PER_LEVEL,
  ARENA_START,
  BASE_SPECIES,
  DIG,
  DIG_GROWTH,
  DIG_SECONDS,
  ENCLOSURE_ROOM,
  ENCLOSURE_UPGRADE,
  FAME_BONUS,
  FREE_DIGS,
  GENE_MAX,
  GENE_MIN,
  HATCH_DAILY,
  HYBRID_AMBER,
  HYBRID_DNA,
  HYBRID_LEVEL,
  INCUBATOR_PRICE,
  INCUBATORS,
  KIOSK_MAX,
  KIOSK_SPOTS,
  KIOSKS,
  LEVEL_COST,
  LEVEL_GROWTH,
  LEVEL_STEP,
  MAX_CREATURES,
  MAX_LEVEL,
  MAX_PAID_DIGS,
  MONEY_PER_APPEAL,
  PARK_UNLOCK,
  PLOT_PRICES,
  PLOTS,
  RARITIES,
  SHINY_CHANCE,
  SPECIES,
  speciesById,
  TEAM_SIZE,
  TILL_HOURS,
  TRAINERS,
  VARIETY,
} from '../../config/park.js'
import { dayOf, production, weekOf } from '../coop.js'

/**
 * The Poule Park's rules, pure: every action takes the coop and returns the
 * next coop (or null when it cannot be done). The park lives in coop.park.
 *
 * A creature: { id, s (species), lv, g: [hp, atk, spd] genes, sh (shiny) }.
 * Money made while the park is open goes to the till (`pending` plus what
 * accrued since `tillAt`); collecting moves it to `money`.
 */

export const freshPark = () => ({
  dna: {},
  amber: 0,
  money: 0,
  earned: 0,
  pending: 0,
  tillAt: 0,
  nextId: 1,
  creatures: [],
  incubators: [null, null],
  plots: PLOTS.map(() => null),
  kiosks: KIOSK_SPOTS.map(() => null),
  digs: { day: '', n: 0 },
  hatches: { day: '', n: 0 },
  ladder: 0,
  team: [],
  arena: { week: '', rating: ARENA_START, best: ARENA_START, day: '', fights: 0, wins: 0 },
})

export const parkOf = (coop) => ({ ...freshPark(), ...(coop.park ?? {}) })
const withPark = (coop, park) => ({ ...coop, park })

/** The park opens at PARK_UNLOCK eggs laid in all (the screens check it; the test page may peek). */
export const isUnlocked = (coop) => (coop.lifetime ?? 0) >= PARK_UNLOCK
/** Share of the way to the park's opening (0..1, on a log scale from 10^18). */
export const unlockProgress = (coop) => Math.max(0, Math.min(1, (Math.log10(1 + (coop.lifetime ?? 0)) - 18) / (Math.log10(PARK_UNLOCK) - 18)))

/* ---------- Creatures ---------- */

export const creatureOf = (coop, id) => parkOf(coop).creatures.find((c) => c.id === id) ?? null

/** A creature's stats at its level. */
export function statsOf(creature) {
  const s = speciesById(creature.s)
  const k = (1 + LEVEL_STEP * (creature.lv - 1)) * (creature.sh ? 1.1 : 1)
  const g = creature.g ?? [1, 1, 1]
  return {
    hp: Math.round(s.hp * g[0] * k),
    atk: Math.round(s.atk * g[1] * k * 10) / 10,
    spd: Math.round(s.spd * g[2] * (1 + (creature.lv - 1) * 0.02) * 10) / 10,
  }
}
/** A creature's power, to sort them: roughly what it does in a fight. */
export const powerOf = (creature) => {
  const s = statsOf(creature)
  return Math.round(s.hp * 0.4 + s.atk * 4 + s.spd * 3)
}
/** Quality of the genes, 0..100 (100: every stat at the best roll). */
export const geneScore = (creature) => Math.round(((creature.g.reduce((a, b) => a + b, 0) / 3 - GENE_MIN) / (GENE_MAX - GENE_MIN)) * 100)

export const levelCost = (creature) => (creature.lv >= MAX_LEVEL ? null : Math.round(LEVEL_COST * LEVEL_GROWTH ** (creature.lv - 1)))

/** Feeds a creature up a level, paid with park money. */
export function feed(coop, id, now = Date.now()) {
  const park = parkOf(coop)
  const creature = park.creatures.find((c) => c.id === id)
  const cost = creature && levelCost(creature)
  if (!cost || park.money < cost) return null
  const settled = settle(park, now)
  return withPark(coop, {
    ...settled,
    money: settled.money - cost,
    creatures: settled.creatures.map((c) => (c.id === id ? { ...c, lv: c.lv + 1 } : c)),
  })
}

/* ---------- Digs ---------- */

export function digCost(coop, now) {
  const digs = parkOf(coop).digs
  const n = digs.day === dayOf(now) ? digs.n : 0
  if (n < FREE_DIGS) return 0
  if (n >= FREE_DIGS + MAX_PAID_DIGS) return null
  return Math.max(1, production(coop)) * DIG_SECONDS * DIG_GROWTH ** (n - FREE_DIGS)
}
export const digsLeft = (coop, now) => {
  const digs = parkOf(coop).digs
  return FREE_DIGS + MAX_PAID_DIGS - (digs.day === dayOf(now) ? digs.n : 0)
}
export const freeDigsLeft = (coop, now) => {
  const digs = parkOf(coop).digs
  return Math.max(0, FREE_DIGS - (digs.day === dayOf(now) ? digs.n : 0))
}

/** The species a dig finds: a rarity by its chances, then one of its species. */
export function rollSpecies(rng) {
  let x = rng()
  for (const [id, r] of Object.entries(RARITIES)) {
    if (r.find <= 0) continue
    if (x < r.find) {
      const pool = BASE_SPECIES.filter((s) => s.rarity === id)
      return pool[Math.floor(rng() * pool.length) % pool.length]
    }
    x -= r.find
  }
  return BASE_SPECIES[0]
}

/** Digs once: { coop, found: { species, dna, amber } } or null (no digs left, or not enough eggs). */
export function dig(coop, now, rng = Math.random) {
  const cost = digCost(coop, now)
  if (cost == null || coop.eggs < cost) return null
  const park = parkOf(coop)
  const species = rollSpecies(rng)
  const dna = Math.round((DIG.dna[0] + Math.floor(rng() * (DIG.dna[1] - DIG.dna[0] + 1))) * RARITIES[species.rarity].haul)
  const amber = rng() < DIG.amberChance ? DIG.amber[0] + Math.floor(rng() * (DIG.amber[1] - DIG.amber[0] + 1)) : 0
  const day = dayOf(now)
  const next = {
    ...park,
    dna: { ...park.dna, [species.id]: (park.dna[species.id] ?? 0) + dna },
    amber: park.amber + amber,
    digs: { day, n: (park.digs.day === day ? park.digs.n : 0) + 1 },
  }
  return { coop: { ...withPark(coop, next), eggs: coop.eggs - cost }, found: { species: species.id, dna, amber } }
}

/* ---------- Incubator ---------- */

export const incubatorCount = (coop) => parkOf(coop).incubators.length
export const owns = (coop, speciesId, level = 1) => parkOf(coop).creatures.some((c) => c.s === speciesId && c.lv >= level)

/** Hatches started today. */
export const hatchesToday = (coop, now) => {
  const h = parkOf(coop).hatches ?? { day: '', n: 0 }
  return h.day === dayOf(now) ? h.n : 0
}
/** What today's next hatch costs, as a multiple of the normal price (1 for the first HATCH_DAILY). */
export const hatchFactor = (coop, now) => Math.max(1, hatchesToday(coop, now) - HATCH_DAILY + 2)

/** What hatching a species takes now: { dna: { id: n }, amber, factor }, and whether the parents are ready. */
export function hatchNeeds(coop, speciesId, now = Date.now()) {
  const s = speciesById(speciesId)
  if (!s) return null
  const factor = hatchFactor(coop, now)
  if (s.rarity === 'hybrid') {
    const [a, b] = s.parents
    return {
      dna: { [a]: HYBRID_DNA * factor, [b]: HYBRID_DNA * factor },
      amber: HYBRID_AMBER * factor,
      factor,
      parents: s.parents,
      parentsReady: owns(coop, a, HYBRID_LEVEL) && owns(coop, b, HYBRID_LEVEL),
    }
  }
  return { dna: { [speciesId]: RARITIES[s.rarity].dna * factor }, amber: 0, factor, parents: null, parentsReady: true }
}
export function canHatch(coop, speciesId, now = Date.now()) {
  const park = parkOf(coop)
  const need = hatchNeeds(coop, speciesId, now)
  if (!need || !need.parentsReady || park.amber < need.amber) return false
  if (park.creatures.length + park.incubators.filter(Boolean).length >= MAX_CREATURES) return false
  if (!park.incubators.some((slot) => !slot)) return false
  return Object.entries(need.dna).every(([id, n]) => (park.dna[id] ?? 0) >= n)
}

export function startHatch(coop, speciesId, now) {
  if (!canHatch(coop, speciesId, now)) return null
  const park = parkOf(coop)
  const need = hatchNeeds(coop, speciesId, now)
  const dna = { ...park.dna }
  for (const [id, n] of Object.entries(need.dna)) dna[id] -= n
  const slot = park.incubators.findIndex((x) => !x)
  const minutes = RARITIES[speciesById(speciesId).rarity].minutes
  const incubators = park.incubators.map((x, i) => (i === slot ? { s: speciesId, until: now + minutes * 60_000 } : x))
  const day = dayOf(now)
  const hatches = { day, n: hatchesToday(coop, now) + 1 }
  return withPark(coop, { ...park, dna, amber: park.amber - need.amber, incubators, hatches })
}

/** Amber to finish an incubation now. */
export const skipCost = (slot, now) => (slot ? Math.max(1, Math.ceil((slot.until - now) / 60_000 / AMBER_MINUTES)) : null)
export function skipHatch(coop, index, now) {
  const park = parkOf(coop)
  const slot = park.incubators[index]
  const cost = skipCost(slot, now)
  if (!slot || slot.until <= now || park.amber < cost) return null
  return withPark(coop, { ...park, amber: park.amber - cost, incubators: park.incubators.map((x, i) => (i === index ? { ...x, until: now } : x)) })
}

/** Hatches a ready egg: { coop, creature }. */
export function collectHatch(coop, index, now, rng = Math.random) {
  const park = parkOf(coop)
  const slot = park.incubators[index]
  if (!slot || slot.until > now) return null
  const gene = () => Math.round((GENE_MIN + rng() * (GENE_MAX - GENE_MIN)) * 100) / 100
  const creature = { id: park.nextId, s: slot.s, lv: 1, g: [gene(), gene(), gene()], sh: rng() < SHINY_CHANCE }
  const next = {
    ...park,
    nextId: park.nextId + 1,
    creatures: [...park.creatures, creature],
    incubators: park.incubators.map((x, i) => (i === index ? null : x)),
  }
  // The first ones go to the team by themselves.
  if (next.team.length < TEAM_SIZE) next.team = [...next.team, creature.id]
  return { coop: withPark(coop, next), creature }
}

export function buyIncubator(coop, now) {
  const park = parkOf(coop)
  if (park.incubators.length > INCUBATORS || park.money < INCUBATOR_PRICE) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, money: settled.money - INCUBATOR_PRICE, incubators: [...settled.incubators, null] })
}

/** Lets a creature go back to the wild (frees room); it leaves its enclosure and the team. */
export function release(coop, id, now) {
  const park = settle(parkOf(coop), now)
  if (!park.creatures.some((c) => c.id === id)) return null
  return withPark(coop, {
    ...park,
    creatures: park.creatures.filter((c) => c.id !== id),
    plots: park.plots.map((p) => (p ? { ...p, ids: p.ids.filter((x) => x !== id) } : p)),
    team: park.team.filter((x) => x !== id),
  })
}

/* ---------- Enclosures, kiosks and money ---------- */

export const plotPrice = (coop) => PLOT_PRICES[parkOf(coop).plots.filter(Boolean).length] ?? null
export const roomOf = (plot) => ENCLOSURE_ROOM[(plot?.lv ?? 1) - 1]

export const appealOf = (creature) => {
  const s = speciesById(creature.s)
  return RARITIES[s.rarity].appeal * (1 + APPEAL_PER_LEVEL * (creature.lv - 1)) * (creature.sh ? 2 : 1)
}
export function kioskBonus(park) {
  return park.kiosks.reduce((acc, k) => acc + (k ? KIOSKS.find((x) => x.id === k.id).per * k.lv : 0), 0)
}
/** The park's draw: appeal of every creature on show, more for variety. */
export function parkAppeal(park) {
  const shown = new Set(park.plots.flatMap((p) => p?.ids ?? []))
  const creatures = park.creatures.filter((c) => shown.has(c.id))
  const species = new Set(creatures.map((c) => c.s)).size
  return creatures.reduce((acc, c) => acc + appealOf(c), 0) * (1 + VARIETY * Math.max(0, species - 1))
}
/** Park money a second. */
export const incomeOf = (park) => parkAppeal(park) * MONEY_PER_APPEAL * (1 + kioskBonus(park))
/** Visitors walking in the park (to show). */
export const visitorsOf = (park) => Math.round(parkAppeal(park) * 4)

/** What the till holds now. */
export function tillOf(coop, now) {
  const park = parkOf(coop)
  if (!park.tillAt) return park.pending
  const seconds = Math.min(TILL_HOURS * 3600, Math.max(0, (now - park.tillAt) / 1000))
  return park.pending + incomeOf(park) * seconds
}
/** Puts what accrued into `pending`, from now on at the park's current income. */
function settle(park, now) {
  if (!park.tillAt) return { ...park, tillAt: now }
  const seconds = Math.min(TILL_HOURS * 3600, Math.max(0, (now - park.tillAt) / 1000))
  return { ...park, pending: park.pending + incomeOf(park) * seconds, tillAt: now }
}
export function collect(coop, now) {
  const park = settle(parkOf(coop), now)
  const gain = Math.floor(park.pending)
  if (gain <= 0) return null
  return withPark(coop, { ...park, pending: park.pending - gain, money: park.money + gain, earned: park.earned + gain })
}

export function buildPlot(coop, index, now) {
  const park = parkOf(coop)
  const price = plotPrice(coop)
  if (!PLOTS[index] || park.plots[index] || price == null || park.money < price) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, money: settled.money - price, plots: settled.plots.map((p, i) => (i === index ? { lv: 1, s: null, ids: [] } : p)) })
}
export const plotUpgradeCost = (plot) => (plot && plot.lv < ENCLOSURE_ROOM.length ? ENCLOSURE_UPGRADE[plot.lv - 1] : null)
export function upgradePlot(coop, index, now) {
  const park = parkOf(coop)
  const plot = park.plots[index]
  const cost = plotUpgradeCost(plot)
  if (!cost || park.money < cost) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, money: settled.money - cost, plots: settled.plots.map((p, i) => (i === index ? { ...p, lv: p.lv + 1 } : p)) })
}

/** Where a creature is shown (plot index) or -1. */
export const plotOfCreature = (park, id) => park.plots.findIndex((p) => p?.ids.includes(id))

/** Puts a creature in an enclosure (one species per enclosure; it leaves the one it was in). */
export function placeCreature(coop, index, id, now) {
  const park = parkOf(coop)
  const plot = park.plots[index]
  const creature = park.creatures.find((c) => c.id === id)
  if (!plot || !creature || plot.ids.includes(id)) return null
  if (plot.s && plot.s !== creature.s && plot.ids.length > 0) return null
  if (plot.ids.length >= roomOf(plot)) return null
  const settled = settle(park, now)
  const plots = settled.plots.map((p, i) => {
    if (!p) return p
    if (i === index) return { ...p, s: creature.s, ids: [...p.ids, id] }
    const ids = p.ids.filter((x) => x !== id)
    return { ...p, ids, s: ids.length ? p.s : null }
  })
  return withPark(coop, { ...settled, plots })
}
export function removeCreature(coop, id, now) {
  const park = parkOf(coop)
  if (plotOfCreature(park, id) < 0) return null
  const settled = settle(park, now)
  const plots = settled.plots.map((p) => {
    if (!p) return p
    const ids = p.ids.filter((x) => x !== id)
    return { ...p, ids, s: ids.length ? p.s : null }
  })
  return withPark(coop, { ...settled, plots })
}

export const kioskCost = (kioskId, level) => {
  const k = KIOSKS.find((x) => x.id === kioskId)
  return k && level < KIOSK_MAX ? Math.round(k.price * k.growth ** level) : null
}
/** Builds a kiosk on an empty spot, or raises the one there. */
export function buildKiosk(coop, spot, kioskId, now) {
  const park = parkOf(coop)
  if (spot < 0 || spot >= KIOSK_SPOTS.length) return null
  const here = park.kiosks[spot]
  if (here && here.id !== kioskId) return null
  if (!here && park.kiosks.some((k) => k?.id === kioskId)) return null
  const level = here?.lv ?? 0
  const cost = kioskCost(kioskId, level)
  if (cost == null || park.money < cost) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, money: settled.money - cost, kiosks: settled.kiosks.map((k, i) => (i === spot ? { id: kioskId, lv: level + 1 } : k)) })
}

/** The farm's production bonus from the park's fame. */
export const fameBonus = (coop) => FAME_BONUS * Math.log10(1 + (coop.park?.earned ?? 0))

/* ---------- Team ---------- */

export function setTeam(coop, ids) {
  const park = parkOf(coop)
  const team = [...new Set(ids)].filter((id) => park.creatures.some((c) => c.id === id)).slice(0, TEAM_SIZE)
  return withPark(coop, { ...park, team })
}
export const teamOf = (coop) => {
  const park = parkOf(coop)
  return park.team.map((id) => park.creatures.find((c) => c.id === id)).filter(Boolean)
}

/** Money, DNA (of a species of the player's) and amber won. */
export function reward(coop, { money = 0, dna = 0, amber = 0, ladder = null }, rng = Math.random) {
  const park = parkOf(coop)
  const known = [...new Set(park.creatures.map((c) => c.s))].filter((id) => speciesById(id).rarity !== 'hybrid')
  const species = known.length ? known[Math.floor(rng() * known.length) % known.length] : BASE_SPECIES[0].id
  return {
    coop: withPark(coop, {
      ...park,
      money: park.money + money,
      earned: park.earned + money,
      amber: park.amber + amber,
      dna: dna ? { ...park.dna, [species]: (park.dna[species] ?? 0) + dna } : park.dna,
      ladder: ladder != null ? Math.max(park.ladder, ladder) : park.ladder,
    }),
    species,
  }
}

/* ---------- Arena board ---------- */

/** The line published on this week's arena board (null without a team). */
export function parkEntry(coop, pseudo, now) {
  if (!coop?.park || !pseudo) return null
  const team = teamOf(coop)
  if (!team.length) return null
  const a = parkOf(coop).arena
  const week = weekOf(now)
  return { week, pseudo, rating: a.week === week ? a.rating : ARENA_START, team: team.map((c) => ({ s: c.s, lv: c.lv, sh: c.sh, ...statsOf(c) })) }
}

/** A rival's published team, checked and capped at what its species and level allow. */
export function rivalTeam(line) {
  if (!Array.isArray(line?.team)) return []
  return line.team
    .slice(0, TEAM_SIZE)
    .filter((c) => c && speciesById(c.s) && Number.isInteger(c.lv) && c.lv >= 1 && c.lv <= MAX_LEVEL)
    .map((c) => {
      const cap = statsOf({ s: c.s, lv: c.lv, g: [GENE_MAX, GENE_MAX, GENE_MAX], sh: true })
      const n = (x, max) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(1, Math.min(max, x)) : max / 2)
      return { s: c.s, lv: c.lv, sh: Boolean(c.sh), hp: n(c.hp, cap.hp), atk: n(c.atk, cap.atk), spd: n(c.spd, cap.spd) }
    })
}

/* ---------- Save check ---------- */

const isMap = (m) => Boolean(m) && typeof m === 'object' && !Array.isArray(m)
const int = (n, max = 1e12) => Number.isInteger(n) && n >= 0 && n <= max
const num = (n, max = 1e15) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max
const SPECIES_IDS = new Set(SPECIES.map((s) => s.id))

export function validPark(p) {
  if (p === undefined) return true
  if (!isMap(p)) return false
  if (!isMap(p.dna) || !Object.entries(p.dna).every(([k, n]) => SPECIES_IDS.has(k) && int(n, 1e7))) return false
  if (!int(p.amber, 1e7) || !num(p.money) || !num(p.earned) || !num(p.pending) || !num(p.tillAt, 1e14) || !int(p.nextId, 1e7)) return false
  const creature = (c) =>
    isMap(c) &&
    int(c.id, 1e7) &&
    SPECIES_IDS.has(c.s) &&
    Number.isInteger(c.lv) &&
    c.lv >= 1 &&
    c.lv <= MAX_LEVEL &&
    Array.isArray(c.g) &&
    c.g.length === 3 &&
    c.g.every((x) => typeof x === 'number' && x >= GENE_MIN - 0.01 && x <= GENE_MAX + 0.01) &&
    typeof c.sh === 'boolean'
  if (!Array.isArray(p.creatures) || p.creatures.length > MAX_CREATURES || !p.creatures.every(creature)) return false
  const ids = new Set(p.creatures.map((c) => c.id))
  if (ids.size !== p.creatures.length) return false
  if (!Array.isArray(p.incubators) || p.incubators.length < INCUBATORS || p.incubators.length > INCUBATORS + 1) return false
  if (!p.incubators.every((x) => x === null || (isMap(x) && SPECIES_IDS.has(x.s) && num(x.until, 1e14)))) return false
  if (!Array.isArray(p.plots) || p.plots.length !== PLOTS.length) return false
  const plot = (x) =>
    x === null ||
    (isMap(x) &&
      Number.isInteger(x.lv) &&
      x.lv >= 1 &&
      x.lv <= ENCLOSURE_ROOM.length &&
      (x.s === null || SPECIES_IDS.has(x.s)) &&
      Array.isArray(x.ids) &&
      x.ids.length <= ENCLOSURE_ROOM[x.lv - 1] &&
      x.ids.every((id) => ids.has(id)))
  if (!p.plots.every(plot)) return false
  if (!Array.isArray(p.kiosks) || p.kiosks.length !== KIOSK_SPOTS.length) return false
  if (!p.kiosks.every((k) => k === null || (isMap(k) && KIOSKS.some((x) => x.id === k.id) && Number.isInteger(k.lv) && k.lv >= 1 && k.lv <= KIOSK_MAX))) return false
  if (!isMap(p.digs) || typeof p.digs.day !== 'string' || p.digs.day.length > 10 || !int(p.digs.n, 100)) return false
  if (p.hatches !== undefined && (!isMap(p.hatches) || typeof p.hatches.day !== 'string' || p.hatches.day.length > 10 || !int(p.hatches.n, 1000))) return false
  if (!int(p.ladder, TRAINERS)) return false
  if (!Array.isArray(p.team) || p.team.length > TEAM_SIZE || !p.team.every((id) => ids.has(id))) return false
  const a = p.arena
  if (!isMap(a) || typeof a.week !== 'string' || a.week.length > 10 || !int(a.rating, 100000) || !int(a.best, 100000)) return false
  if (typeof a.day !== 'string' || a.day.length > 10 || !int(a.fights, 100) || !int(a.wins, 1e7)) return false
  return true
}

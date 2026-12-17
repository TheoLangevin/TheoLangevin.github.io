import {
  AMBER_MINUTES,
  BREED_DNA,
  BREED_LEVEL,
  BREED_PRICE,
  DECOR_SLOTS,
  DECORS,
  DEX_BONUS,
  DEX_FIGHT,
  DEX_STEPS,
  EVENT_HOURS,
  EVENT_STAYS,
  EVENTS,
  HAPPY,
  LEAGUES,
  MUTATION_CHANCE,
  MUTATIONS,
  NEIGHBOURS,
  PICKS,
  RESEARCH,
  SKILL_LEVELS,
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
  arena: { week: '', rating: ARENA_START, best: ARENA_START, day: '', fights: 0, wins: 0, leagues: [] },
  lab: {},
  event: null,
  nextEvent: 0,
  boost: null,
  dex: {},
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
  const p = pickEffects(creature)
  return {
    hp: Math.round(s.hp * g[0] * k * (1 + p.hp)),
    atk: Math.round(s.atk * g[1] * k * (1 + p.atk) * 10) / 10,
    spd: Math.round(s.spd * g[2] * (1 + (creature.lv - 1) * 0.02) * (1 + p.spd) * 10) / 10,
    crit: Math.round((0.1 + p.crit) * 100) / 100,
    thorns: p.thorns,
    leech: p.leech,
  }
}

/** What the skills a hen picked add up to. */
export function pickEffects(creature) {
  const out = { hp: 0, atk: 0, spd: 0, crit: 0, thorns: 0, leech: 0 }
  ;(creature.k ?? []).forEach((id, tier) => {
    const pick = PICKS[tier]?.find((x) => x.id === id)
    if (pick) for (const key of Object.keys(out)) out[key] += pick[key] ?? 0
  })
  return out
}

/** A hen's stats in the player's park: its enclosure's mood, the lab's training and the encyclopedia. */
export function statsIn(coop, creature) {
  const park = parkOf(coop)
  const base = statsOf(creature)
  const m = fightMult(park, creature)
  return { ...base, hp: Math.round(base.hp * m), atk: Math.round(base.atk * m * 10) / 10 }
}
export function fightMult(park, creature) {
  const where = plotOfCreature(park, creature.id)
  const mood = where >= 0 ? happinessOf(park, where).value : 50
  return (0.9 + (0.2 * mood) / 100) * (1 + 0.05 * labLevel(park, 'train')) * (1 + DEX_FIGHT * dexDone(park))
}
/** A creature's power, to sort them: roughly what it does in a fight. */
export const powerOf = (creature, coop = null) => {
  const s = coop ? statsIn(coop, creature) : statsOf(creature)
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
    dex: noteDex(settled, creature.s, { best: creature.lv + 1 }),
  })
}

/* ---------- Digs ---------- */

export function digCost(coop, now) {
  const digs = parkOf(coop).digs
  const n = digs.day === dayOf(now) ? digs.n : 0
  const free = FREE_DIGS + labLevel(parkOf(coop), 'digs')
  if (n < free) return 0
  if (n >= free + MAX_PAID_DIGS) return null
  return Math.max(1, production(coop)) * DIG_SECONDS * DIG_GROWTH ** (n - free)
}
export const digsLeft = (coop, now) => {
  const digs = parkOf(coop).digs
  return FREE_DIGS + labLevel(parkOf(coop), 'digs') + MAX_PAID_DIGS - (digs.day === dayOf(now) ? digs.n : 0)
}
export const freeDigsLeft = (coop, now) => {
  const digs = parkOf(coop).digs
  return Math.max(0, FREE_DIGS + labLevel(parkOf(coop), 'digs') - (digs.day === dayOf(now) ? digs.n : 0))
}

/** The species a dig finds: a rarity by its chances (the lab's Flair favours the rarer), then one of its species. */
export function rollSpecies(rng, flair = 0, floor = null) {
  const weights = Object.entries(RARITIES)
    .filter(([id, r]) => r.find > 0 && (!floor || id !== 'common'))
    .map(([id, r]) => [id, r.find * (id === 'common' ? 1 : 1 + 0.15 * flair)])
  const total = weights.reduce((a, [, w]) => a + w, 0)
  let x = rng() * total
  for (const [id, find] of weights) {
    const r = { find }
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
  const species = rollSpecies(rng, labLevel(park, 'rare'))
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
  const minutes = RARITIES[speciesById(speciesId).rarity].minutes * (1 - 0.12 * labLevel(park, 'incub'))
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
  const creature = newCreature(park, slot.s, rng, slot.g, slot.m)
  const next = {
    ...park,
    nextId: park.nextId + 1,
    creatures: [...park.creatures, creature],
    incubators: park.incubators.map((x, i) => (i === index ? null : x)),
    dex: noteDex(park, creature.s, { hatched: 1, shiny: creature.sh }),
  }
  // The first ones go to the team by themselves.
  if (next.team.length < TEAM_SIZE) next.team = [...next.team, creature.id]
  return { coop: withPark(coop, next), creature }
}

/** A new hen: its genes rolled (the lab's Sélection raises the floor) or given (breeding), maybe shiny. */
function newCreature(park, s, rng, genes = null, mutation = null) {
  const floor = Math.min(GENE_MAX - 0.05, GENE_MIN + 0.025 * labLevel(park, 'genes'))
  const gene = () => Math.round((floor + rng() * (GENE_MAX - floor)) * 100) / 100
  const creature = { id: park.nextId, s, lv: 1, g: genes ?? [gene(), gene(), gene()], sh: rng() < SHINY_CHANCE + 0.02 * labLevel(park, 'shiny') }
  if (mutation) creature.m = mutation
  return creature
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
  const mutation = MUTATIONS.find((m) => m.id === creature.m)
  return RARITIES[s.rarity].appeal * (1 + APPEAL_PER_LEVEL * (creature.lv - 1)) * (creature.sh ? 2 : 1) * (1 + (mutation?.appeal ?? 0))
}
export function kioskBonus(park) {
  return park.kiosks.reduce((acc, k) => acc + (k ? KIOSKS.find((x) => x.id === k.id).per * k.lv : 0), 0)
}
/** The park's draw: appeal of every creature on show, more for variety. */
export function parkAppeal(park) {
  const species = new Set()
  let total = 0
  park.plots.forEach((plot, i) => {
    if (!plot?.ids.length) return
    const mood = 0.5 + happinessOf(park, i).value / 100
    for (const id of plot.ids) {
      const c = park.creatures.find((x) => x.id === id)
      if (!c) continue
      species.add(c.s)
      total += appealOf(c) * mood
    }
  })
  return total * (1 + VARIETY * Math.max(0, species.size - 1))
}
/** Park money a second, without events' boosts. */
export const baseIncome = (park) => parkAppeal(park) * MONEY_PER_APPEAL * (1 + kioskBonus(park) + 0.1 * labLevel(park, 'ads') + DEX_BONUS * dexDone(park))
/** Park money a second now (an event may boost or cut it for a while). */
export const incomeOf = (park, now = Date.now()) => baseIncome(park) * (park.boost && park.boost.until > now ? park.boost.mult : 1)
/** What the park earns from `from` to `to` (ms), boosts included. */
function earned(park, from, to) {
  const base = baseIncome(park)
  const b = park.boost
  if (!b || b.until <= from) return (base * (to - from)) / 1000
  const boosted = Math.max(0, Math.min(to, b.until) - from)
  return (base * (boosted * b.mult + (to - from - boosted))) / 1000
}
/** Visitors walking in the park (to show). */
export const visitorsOf = (park) => Math.round(parkAppeal(park) * 4)

/** What the till holds now. */
export function tillOf(coop, now) {
  const park = parkOf(coop)
  if (!park.tillAt) return park.pending
  const end = Math.min(now, park.tillAt + TILL_HOURS * 3_600_000)
  return park.pending + earned(park, park.tillAt, Math.max(park.tillAt, end))
}
/** Puts what accrued into `pending`, from now on at the park's current income. */
function settle(park, now) {
  if (!park.tillAt) return { ...park, tillAt: now }
  const end = Math.min(now, park.tillAt + TILL_HOURS * 3_600_000)
  return { ...park, pending: park.pending + earned(park, park.tillAt, Math.max(park.tillAt, end)), tillAt: now }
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
/* ---------- Happiness ---------- */

/**
 * An enclosure's mood (0..100) and why: its decorations against what the
 * species likes, its group size, and meat-eaters next door.
 */
export function happinessOf(park, index) {
  const plot = park.plots[index]
  const s = plot?.s ? speciesById(plot.s) : null
  if (!plot || !s || !plot.ids.length) return { value: 50, reasons: [] }
  const reasons = []
  let value = HAPPY.base
  const pool = [...(plot.d ?? [])]
  let liked = 0
  for (const like of s.likes) {
    const at = pool.indexOf(like)
    if (at >= 0) {
      pool.splice(at, 1)
      liked++
    }
  }
  if (liked) reasons.push({ good: true, text: `${liked} décor${liked > 1 ? 's' : ''} qu’elle aime`, value: HAPPY.like * liked })
  value += HAPPY.like * liked
  const n = plot.ids.length
  const [min, max] = s.group
  if (n < min) {
    value += HAPPY.lonely
    reasons.push({ good: false, text: `Se sent seule (aime être ${min} à ${max})`, value: HAPPY.lonely })
  } else if (n > max) {
    value += HAPPY.crowded
    reasons.push({ good: false, text: `Trop nombreuses (aime être ${min} à ${max})`, value: HAPPY.crowded })
  } else {
    value += HAPPY.group
    reasons.push({ good: true, text: 'Bonne taille de groupe', value: HAPPY.group })
  }
  if (s.diet === 'herb') {
    const scary = (NEIGHBOURS[index] ?? []).some((j) => {
      const other = park.plots[j]
      return other?.s && other.ids.length && speciesById(other.s).diet === 'meat'
    })
    if (scary) {
      value += HAPPY.scared
      reasons.push({ good: false, text: 'Une carnivore dans l’enclos voisin', value: HAPPY.scared })
    }
  }
  return { value: Math.max(0, Math.min(100, value)), reasons }
}
export const moodIcon = (value) => (value >= 75 ? '😄' : value >= 50 ? '🙂' : value >= 30 ? '😐' : '😟')

/** Adds a decoration to an enclosure (DECOR_SLOTS at most). */
export function buyDecor(coop, index, decorId, now) {
  const park = parkOf(coop)
  const plot = park.plots[index]
  const decor = DECORS.find((d) => d.id === decorId)
  if (!plot || !decor || (plot.d ?? []).length >= DECOR_SLOTS || park.money < decor.price) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, money: settled.money - decor.price, plots: settled.plots.map((p, i) => (i === index ? { ...p, d: [...(p.d ?? []), decorId] } : p)) })
}
/** Takes a decoration away (no refund). */
export function removeDecor(coop, index, slot, now) {
  const park = parkOf(coop)
  const plot = park.plots[index]
  if (!plot?.d?.[slot]) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, plots: settled.plots.map((p, i) => (i === index ? { ...p, d: p.d.filter((_, k) => k !== slot) } : p)) })
}

/* ---------- Lab ---------- */

export const labLevel = (park, id) => park.lab?.[id] ?? 0
export function researchCost(park, id) {
  const r = RESEARCH.find((x) => x.id === id)
  const level = labLevel(park, id)
  return r && level < r.max ? Math.round(r.price * r.growth ** level) : null
}
export function buyResearch(coop, id, now) {
  const park = parkOf(coop)
  const cost = researchCost(park, id)
  if (cost == null || park.money < cost) return null
  const settled = settle(park, now)
  return withPark(coop, { ...settled, money: settled.money - cost, lab: { ...settled.lab, [id]: labLevel(settled, id) + 1 } })
}

/* ---------- Events ---------- */

/** Brings an event when one is due (and drops one left unanswered too long). */
export function tickEvents(coop, now, rng = Math.random) {
  const park = parkOf(coop)
  if (!park.plots.some((p) => p?.ids.length)) return null
  if (park.event && park.event.until > now) return null
  if (park.event && park.event.until <= now) return withPark(coop, { ...park, event: null, nextEvent: now + EVENT_HOURS * 3_600_000 * (0.75 + rng() * 0.5) })
  if (park.nextEvent > now) return null
  if (!park.nextEvent) return withPark(coop, { ...park, nextEvent: now + EVENT_HOURS * 3_600_000 * (0.5 + rng() * 0.5) })
  const event = EVENTS[Math.floor(rng() * EVENTS.length) % EVENTS.length]
  return withPark(coop, { ...park, event: { id: event.id, until: now + EVENT_STAYS * 3_600_000 }, nextEvent: now + EVENT_HOURS * 3_600_000 * (0.75 + rng() * 0.5) })
}
export const eventOf = (coop, now) => {
  const e = parkOf(coop).event
  return e && e.until > now ? EVENTS.find((x) => x.id === e.id) : null
}
const hourly = (park) => baseIncome(park) * 3600
/** What a choice costs now (park money), or 0. */
export const choiceCost = (park, choice) => (choice.cost ? Math.max(choice.min ?? 0, Math.round(choice.cost * hourly(park))) : 0)

/** Answers the event: { coop, outcome: { ok, money, amber, dna, boost, creature } } or null. */
export function answerEvent(coop, index, now, rng = Math.random) {
  const event = eventOf(coop, now)
  const choice = event?.choices[index]
  if (!choice) return null
  let park = settle(parkOf(coop), now)
  const cost = choiceCost(park, choice)
  if (park.money < cost) return null
  park = { ...park, money: park.money - cost, event: null }
  const ok = choice.chance == null || rng() < choice.chance
  const out = choice.outcome ?? (ok ? choice.win : choice.lose)
  const result = { ok, cost }
  if (out.money) {
    const money = Math.max(200, Math.round(out.money * hourly(park)))
    park = { ...park, money: park.money + money, earned: park.earned + money }
    result.money = money
  }
  if (out.amber) {
    park = { ...park, amber: park.amber + out.amber }
    result.amber = out.amber
  }
  if (out.boost) {
    park = { ...park, boost: { mult: out.boost.mult, until: now + out.boost.hours * 3_600_000 } }
    result.boost = out.boost
  }
  if (out.dig) {
    const species = rollSpecies(rng, labLevel(park, 'rare'), out.dig)
    const dna = Math.round(8 * RARITIES[species.rarity].haul)
    park = { ...park, dna: { ...park.dna, [species.id]: (park.dna[species.id] ?? 0) + dna } }
    result.dna = { species: species.id, n: dna }
  }
  if (out.egg && park.creatures.length < MAX_CREATURES) {
    const pool = BASE_SPECIES.filter((x) => x.rarity === 'common')
    const s = pool[Math.floor(rng() * pool.length) % pool.length]
    const creature = newCreature(park, s.id, rng)
    park = { ...park, nextId: park.nextId + 1, creatures: [...park.creatures, creature], dex: noteDex(park, s.id, { hatched: 1, shiny: creature.sh }) }
    result.creature = creature
  }
  return { coop: withPark(coop, park), outcome: result }
}

/* ---------- Skills picked with levels ---------- */

/** The next skill tier a hen may pick now (index in SKILL_LEVELS), or -1. */
export function pickDue(creature) {
  const tier = (creature.k ?? []).length
  return tier < SKILL_LEVELS.length && creature.lv >= SKILL_LEVELS[tier] ? tier : -1
}
export function choosePick(coop, id, pick) {
  const park = parkOf(coop)
  const creature = park.creatures.find((c) => c.id === id)
  const tier = creature ? pickDue(creature) : -1
  if (tier < 0 || !PICKS[tier].some((x) => x.id === pick)) return null
  return withPark(coop, { ...park, creatures: park.creatures.map((c) => (c.id === id ? { ...c, k: [...(c.k ?? []), pick] } : c)) })
}

/* ---------- Breeding ---------- */

const BREED_RARITY = { common: 1, rare: 2, epic: 4, legendary: 8, hybrid: 12 }
/** What breeding two hens of a species takes now: { money, dna, amber } (more after the day's normal hatches). */
export function breedNeeds(coop, speciesId, now) {
  const s = speciesById(speciesId)
  const factor = hatchFactor(coop, now)
  const hybrid = s.rarity === 'hybrid'
  return { money: BREED_PRICE * BREED_RARITY[s.rarity] * factor, dna: hybrid ? 0 : BREED_DNA * factor, amber: hybrid ? 3 * factor : 0 }
}
/** Two hens of one species, both at BREED_LEVEL: an egg whose genes come from the best of both, sometimes a new colour. */
export function breed(coop, idA, idB, now, rng = Math.random) {
  const park = parkOf(coop)
  const a = park.creatures.find((c) => c.id === idA)
  const b = park.creatures.find((c) => c.id === idB)
  if (!a || !b || a.id === b.id || a.s !== b.s || a.lv < BREED_LEVEL || b.lv < BREED_LEVEL) return null
  const slot = park.incubators.findIndex((x) => !x)
  if (slot < 0 || park.creatures.length + park.incubators.filter(Boolean).length >= MAX_CREATURES) return null
  const need = breedNeeds(coop, a.s, now)
  if (park.money < need.money || (park.dna[a.s] ?? 0) < need.dna || park.amber < need.amber) return null
  const g = a.g.map((x, i) => {
    const best = Math.max(x, b.g[i])
    return Math.round(Math.min(GENE_MAX, Math.max(GENE_MIN, best * (0.96 + rng() * 0.08))) * 100) / 100
  })
  let m = null
  const inherited = [a.m, b.m].filter(Boolean)
  if (inherited.length && rng() < 0.5) m = inherited[Math.floor(rng() * inherited.length) % inherited.length]
  else if (rng() < MUTATION_CHANCE) {
    const pool = MUTATIONS.filter((x) => !x.rare || inherited.length === 2)
    m = pool[Math.floor(rng() * pool.length) % pool.length].id
  }
  const minutes = RARITIES[speciesById(a.s).rarity].minutes * (1 - 0.12 * labLevel(park, 'incub'))
  const settled = settle(park, now)
  return withPark(coop, {
    ...settled,
    money: settled.money - need.money,
    amber: settled.amber - need.amber,
    dna: need.dna ? { ...settled.dna, [a.s]: settled.dna[a.s] - need.dna } : settled.dna,
    incubators: settled.incubators.map((x, i) => (i === slot ? { s: a.s, until: now + minutes * 60_000, g, ...(m ? { m } : {}) } : x)),
    hatches: { day: dayOf(now), n: hatchesToday(coop, now) + 1 },
  })
}

/* ---------- Encyclopedia ---------- */

function noteDex(park, s, { hatched = 0, best = 0, shiny = false }) {
  const e = park.dex?.[s] ?? { hatched: 0, best: 0, shiny: false }
  return { ...park.dex, [s]: { hatched: e.hatched + hatched, best: Math.max(e.best, best || 0), shiny: e.shiny || Boolean(shiny) } }
}
/** A species' page: what was noted, and the hens owned now (older parks noted nothing). */
export function dexEntry(park, s) {
  const e = park.dex?.[s] ?? { hatched: 0, best: 0, shiny: false }
  const owned = park.creatures.filter((c) => c.s === s)
  return {
    hatched: Math.max(e.hatched, owned.length),
    best: Math.max(e.best, ...owned.map((c) => c.lv), 0),
    shiny: e.shiny || owned.some((c) => c.sh),
    owned: owned.length,
  }
}
/** Encyclopedia milestones done, in all. */
export function dexDone(park) {
  let n = 0
  for (const s of SPECIES) {
    const e = dexEntry(park, s.id)
    n += DEX_STEPS.filter((step) => step.test(e)).length
  }
  return n
}

/* ---------- Arena leagues ---------- */

export const leagueOf = (rating) => [...LEAGUES].reverse().find((l) => rating >= l.from) ?? LEAGUES[0]

/**
 * After an arena fight: points, today's fights, and a reward the first time
 * this week a league is reached. { coop, league, promoted }.
 */
export function arenaResult(coop, { won, delta, week, day }) {
  const park = parkOf(coop)
  const a = { ...freshPark().arena, ...park.arena }
  const fresh = a.week !== week
  const rating = Math.max(0, (fresh ? ARENA_START : a.rating) + delta)
  const league = leagueOf(rating)
  const seen = fresh ? [] : (a.leagues ?? [])
  const promoted = !seen.includes(league.id) && league.from > 0 ? league : null
  const arena = {
    week,
    rating,
    best: Math.max(fresh ? ARENA_START : a.best, rating),
    day,
    fights: (a.day === day && !fresh ? a.fights : 0) + 1,
    wins: a.wins + (won ? 1 : 0),
    leagues: promoted ? [...seen, league.id] : seen,
  }
  let next = { ...park, arena }
  if (promoted) next = { ...next, amber: next.amber + promoted.reward.amber, money: next.money + promoted.reward.money, earned: next.earned + promoted.reward.money }
  return { coop: withPark(coop, next), league, promoted }
}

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
  return { week, pseudo, rating: a.week === week ? a.rating : ARENA_START, team: team.map((c) => ({ s: c.s, lv: c.lv, sh: c.sh, ...statsIn(coop, c) })) }
}

/** A rival's published team, checked and capped at what its species and level allow. */
export function rivalTeam(line) {
  if (!Array.isArray(line?.team)) return []
  return line.team
    .slice(0, TEAM_SIZE)
    .filter((c) => c && speciesById(c.s) && Number.isInteger(c.lv) && c.lv >= 1 && c.lv <= MAX_LEVEL)
    .map((c) => {
      // The best the game allows: top genes, shiny, the strongest skills, a happy hen, a full lab and encyclopedia.
      const top = statsOf({ s: c.s, lv: c.lv, g: [GENE_MAX, GENE_MAX, GENE_MAX], sh: true, k: ['vigor', 'quick', 'thorns'] })
      const fury = statsOf({ s: c.s, lv: c.lv, g: [GENE_MAX, GENE_MAX, GENE_MAX], sh: true, k: ['fury'] })
      const m = 1.1 * 1.25 * (1 + DEX_FIGHT * SPECIES.length * DEX_STEPS.length)
      const n = (x, max) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(1, Math.min(max, x)) : max / 2)
      const f = (x, max) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0)
      return {
        s: c.s,
        lv: c.lv,
        sh: Boolean(c.sh),
        hp: n(c.hp, top.hp * m),
        atk: n(c.atk, fury.atk * m),
        spd: n(c.spd, top.spd),
        crit: f(c.crit, 0.22) || 0.1,
        thorns: f(c.thorns, 0.12),
        leech: f(c.leech, 0.15),
      }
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
    typeof c.sh === 'boolean' &&
    (c.k === undefined || (Array.isArray(c.k) && c.k.length <= SKILL_LEVELS.length && c.k.every((id, t) => PICKS[t]?.some((x) => x.id === id)))) &&
    (c.m === undefined || MUTATIONS.some((x) => x.id === c.m))
  if (!Array.isArray(p.creatures) || p.creatures.length > MAX_CREATURES || !p.creatures.every(creature)) return false
  const ids = new Set(p.creatures.map((c) => c.id))
  if (ids.size !== p.creatures.length) return false
  if (!Array.isArray(p.incubators) || p.incubators.length < INCUBATORS || p.incubators.length > INCUBATORS + 1) return false
  const genes = (g) => g === undefined || (Array.isArray(g) && g.length === 3 && g.every((x) => typeof x === 'number' && x >= GENE_MIN - 0.01 && x <= GENE_MAX + 0.01))
  if (!p.incubators.every((x) => x === null || (isMap(x) && SPECIES_IDS.has(x.s) && num(x.until, 1e14) && genes(x.g) && (x.m === undefined || MUTATIONS.some((m) => m.id === x.m))))) return false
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
      x.ids.every((id) => ids.has(id)) &&
      (x.d === undefined || (Array.isArray(x.d) && x.d.length <= DECOR_SLOTS && x.d.every((d) => DECORS.some((y) => y.id === d)))))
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
  if (a.leagues !== undefined && (!Array.isArray(a.leagues) || a.leagues.length > LEAGUES.length || !a.leagues.every((id) => LEAGUES.some((l) => l.id === id)))) return false
  if (p.lab !== undefined && (!isMap(p.lab) || !Object.entries(p.lab).every(([k, n]) => RESEARCH.some((r) => r.id === k && int(n, r.max))))) return false
  if (p.event != null && (!isMap(p.event) || !EVENTS.some((e) => e.id === p.event.id) || !num(p.event.until, 1e14))) return false
  if (p.nextEvent !== undefined && !num(p.nextEvent, 1e14)) return false
  if (p.boost != null && (!isMap(p.boost) || !num(p.boost.mult, 10) || !num(p.boost.until, 1e14))) return false
  const entry = (e) => isMap(e) && int(e.hatched, 1e6) && int(e.best, MAX_LEVEL) && typeof e.shiny === 'boolean'
  if (p.dex !== undefined && (!isMap(p.dex) || !Object.entries(p.dex).every(([k, e]) => SPECIES_IDS.has(k) && entry(e)))) return false
  return true
}

import { ADVENT, ADVENT_DAYS, FINALE, FLAKES_MAX, SACK_COMMON, SACK_COST, SACK_ITEMS, SACK_LEGEND_TOKENS, SACK_TIERS, SLEIGH } from '../config/christmas.js'

/**
 * The advent calendar, pure rules. The state is kept in the save:
 * { opened: [days], flakes, sacks (free sacks to open), sleigh: { day, flakes },
 *   sacksOpened, finale, sent }.
 * Items the player already owns become snowflakes, so nothing is lost.
 */

/** Snowflakes paid back for an item already owned. */
export const OWNED_FLAKES = 50

export const freshAdvent = () => ({ opened: [], flakes: 0, sacks: 0, sleigh: { day: '', flakes: 0, best: 0 }, sacksOpened: 0, finale: false, sent: 0 })

const int = (value, max) => Number.isInteger(value) && value >= 0 && value <= max

export function validAdvent(raw) {
  if (!raw || typeof raw !== 'object') return null
  const opened = Array.isArray(raw.opened) ? [...new Set(raw.opened.filter((d) => Number.isInteger(d) && d >= 1 && d <= ADVENT.days))].sort((a, b) => a - b) : null
  if (!opened) return null
  const sleigh = raw.sleigh && typeof raw.sleigh.day === 'string' && raw.sleigh.day.length <= 10 && int(raw.sleigh.flakes, 10000) ? raw.sleigh : { day: '', flakes: 0 }
  const best = int(raw.sleigh?.best, 1e7) ? raw.sleigh.best : 0
  if (!int(raw.flakes, FLAKES_MAX) || !int(raw.sacks, 100) || !int(raw.sacksOpened, 100000) || !int(raw.sent, FINALE.gifts)) return null
  return { opened, flakes: raw.flakes, sacks: raw.sacks, sleigh: { day: sleigh.day, flakes: sleigh.flakes, best }, sacksOpened: raw.sacksOpened, finale: raw.finale === true, sent: raw.sent }
}

const isoDay = (now) => new Date(now).toISOString().slice(0, 10)

/** Is the Christmas event on (the calendar, the sleigh, the sacks)? */
export const adventOn = (now) => {
  const day = isoDay(now)
  return day >= ADVENT.open && day <= ADVENT.close
}

/** The last box that can be opened today without paying (0 before the 1st, 24 once past). */
export function adventToday(now) {
  if (!adventOn(now)) return isoDay(now) > ADVENT.close ? ADVENT.days : 0
  const date = new Date(now)
  if (date.getUTCFullYear() > ADVENT.year) return ADVENT.days
  return Math.min(ADVENT.days, date.getUTCDate())
}

/** 'opened', 'today' (free), 'missed' (snowflakes), or 'locked' (not yet). */
export function boxState(advent, day, now) {
  if (advent.opened.includes(day)) return 'opened'
  const today = adventToday(now)
  const past = isoDay(now) > `${ADVENT.year}-12-${String(ADVENT.days).padStart(2, '0')}`
  if (day > today) return 'locked'
  return day === today && !past ? 'today' : 'missed'
}

const clampFlakes = (n) => Math.min(FLAKES_MAX, n)

/** What a reward gives, items already owned turned into snowflakes. */
function give(advent, reward, owned) {
  const items = []
  let flakes = reward.flakes ?? 0
  for (const item of reward.items ?? []) {
    if (owned.includes(item) || items.includes(item)) flakes += OWNED_FLAKES
    else items.push(item)
  }
  return {
    advent: { ...advent, flakes: clampFlakes(advent.flakes + flakes), sacks: advent.sacks + (reward.sacks ?? 0) },
    gift: { items, tokens: reward.tokens ?? 0, flakes, sacks: reward.sacks ?? 0 },
  }
}

/** Opens a box: free on its day, for ADVENT.catchUp snowflakes when missed. Null if it cannot be opened. */
export function openBox(advent, day, now, owned = []) {
  const state = boxState(advent, day, now)
  if (!adventOn(now) || state === 'opened' || state === 'locked') return null
  const cost = state === 'missed' ? ADVENT.catchUp : 0
  if (advent.flakes < cost) return null
  const box = ADVENT_DAYS.find((b) => b.day === day)
  const paid = { ...advent, flakes: advent.flakes - cost, opened: [...advent.opened, day].sort((a, b) => a - b) }
  const result = give(paid, { items: box.item ? [box.item] : [], tokens: box.tokens, flakes: box.flakes, sacks: box.sacks }, owned)
  return { ...result, cost, day }
}

export const adventDone = (advent) => advent.opened.length >= ADVENT.days

/** Snowflakes for one sleigh run, within the run's and the day's limits. */
export function playSleigh(advent, { gifts = 0, stars = 0, combos = 0, score = 0 }, now) {
  if (!adventOn(now)) return null
  const day = isoDay(now)
  const already = advent.sleigh.day === day ? advent.sleigh.flakes : 0
  const earned = Math.max(0, Math.floor(gifts) * SLEIGH.perGift + Math.floor(stars) * SLEIGH.perStar + Math.floor(combos) * SLEIGH.perCombo)
  const flakes = Math.max(0, Math.min(earned, SLEIGH.perRun, SLEIGH.perDay - already))
  const before = advent.sleigh.best ?? 0
  const points = Math.max(0, Math.min(1e7, Math.floor(score) || 0))
  return {
    advent: { ...advent, flakes: clampFlakes(advent.flakes + flakes), sleigh: { day, flakes: already + flakes, best: Math.max(before, points) } },
    flakes,
    capped: flakes < earned,
    left: SLEIGH.perDay - already - flakes,
    record: points > before && before > 0,
    best: Math.max(before, points),
  }
}

/** Which tier a roll in [0, 1) gives. */
export function sackTier(roll) {
  let acc = 0
  for (const tier of SACK_TIERS) {
    acc += tier.chance
    if (roll < acc) return tier
  }
  return SACK_TIERS[SACK_TIERS.length - 1]
}

const between = ([min, max], roll) => Math.round(min + (max - min) * roll)

/**
 * Opens a mystery sack: a free one if there is any, else SACK_COST snowflakes.
 * Null if neither. `rollTier` picks the tier, `roll` what comes out.
 */
export function openSack(advent, now, owned, rollTier, roll) {
  if (!adventOn(now)) return null
  const free = advent.sacks > 0
  if (!free && advent.flakes < SACK_COST) return null
  const paid = { ...advent, sacks: advent.sacks - (free ? 1 : 0), flakes: advent.flakes - (free ? 0 : SACK_COST), sacksOpened: advent.sacksOpened + 1 }
  const tier = sackTier(rollTier)
  const left = SACK_ITEMS.filter((id) => !owned.includes(id))
  const pick = left[Math.min(left.length - 1, Math.floor(roll * left.length))]
  let reward
  if (tier.id === 'common') {
    reward = roll < 0.5 ? { tokens: between(SACK_COMMON.tokens, roll * 2) } : { flakes: between(SACK_COMMON.flakes, (roll - 0.5) * 2) }
  } else if (tier.id === 'rare') {
    // Every sack item owned: a rare sack pays back more than it cost.
    reward = pick ? { items: [pick] } : { flakes: SACK_COST + 50 }
  } else {
    reward = { items: pick ? [pick] : [], tokens: SACK_LEGEND_TOKENS }
  }
  return { ...give(paid, reward, owned), tier, free }
}

/** The finale, once: needs the 24 boxes. */
export function claimFinale(advent, owned = []) {
  if (advent.finale || !adventDone(advent)) return null
  return give({ ...advent, finale: true }, { items: FINALE.items, tokens: FINALE.tokens }, owned)
}

/** Elf hens left to send. */
export const giftsLeft = (advent) => (advent.finale ? FINALE.gifts - advent.sent : 0)

export function sendGift(advent) {
  if (giftsLeft(advent) <= 0) return null
  return { ...advent, sent: advent.sent + 1 }
}

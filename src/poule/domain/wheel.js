/**
 * The wheel of the day (« Roue du jour »): one free spin a day. Mostly fun
 * prizes (tokens, a look from the shop, eggs for the farm), and now and then
 * something that really helps the farm (fragments, a frenzy, a golden feather).
 *
 * `weight` out of the total gives the odds, shown to the player. `coop`
 * prizes need a farm; without one they are left out of the draw.
 */
export const PRIZES = Object.freeze([
  { id: 'tokens-20', icon: '🪙', label: '20 jetons', tokens: 2000, weight: 230, color: '#ffd84a' },
  { id: 'eggs-5', icon: '🥚', label: '5 min de ponte', eggsMinutes: 5, coop: true, weight: 170, color: '#fff3d6' },
  { id: 'tokens-50', icon: '💰', label: '50 jetons', tokens: 5000, weight: 150, color: '#ffb347' },
  { id: 'grain', icon: '🌾', label: '30 grains', grain: 30, coop: true, weight: 110, color: '#d9f2a6' },
  { id: 'look', icon: '🎁', label: 'Un look surprise', look: true, weight: 70, color: '#c9a7ff' },
  { id: 'tokens-100', icon: '💎', label: '100 jetons', tokens: 10000, weight: 70, color: '#7fd3ff' },
  { id: 'ticket', icon: '🎟️', label: '1 ticket d’expédition', tickets: 1, coop: true, weight: 60, color: '#ffc2d1' },
  { id: 'frenzy', icon: '⚡', label: 'Frénésie tout de suite', frenzy: true, coop: true, rare: true, weight: 35, color: '#ff8a3d' },
  { id: 'fragments', icon: '🧩', label: '3 fragments de poule', fragments: 3, coop: true, rare: true, weight: 25, color: '#9be7c4' },
  { id: 'tokens-250', icon: '🤑', label: '250 jetons', tokens: 25000, weight: 25, color: '#5fd38a' },
  { id: 'eggs-60', icon: '🍀', label: '1 h de ponte', eggsMinutes: 60, coop: true, rare: true, weight: 10, color: '#3fbf6f' },
  { id: 'feather', icon: '🪶', label: '1 plume d’or', feathers: 1, coop: true, rare: true, weight: 4, color: '#ffe08a' },
  { id: 'jackpot', icon: '🎰', label: 'JACKPOT 1 000 jetons', tokens: 100000, rare: true, weight: 3, color: '#ff4d6d' },
])

const PRIZE = new Map(PRIZES.map((p) => [p.id, p]))
export const prizeById = (id) => PRIZE.get(id) ?? null

/** The prizes in play (no farm prizes without a farm, no look when all are owned). */
export const prizePool = ({ coop = true, looks = true } = {}) => PRIZES.filter((p) => (coop || !p.coop) && (looks || !p.look))

/** Odds of each prize in play, in percent. */
export function odds(options) {
  const pool = prizePool(options)
  const total = pool.reduce((sum, p) => sum + p.weight, 0)
  return pool.map((p) => ({ ...p, chance: (p.weight / total) * 100 }))
}

/** Draws a prize with `rng()` in [0, 1). */
export function drawPrize(rng, options) {
  const pool = prizePool(options)
  const total = pool.reduce((sum, p) => sum + p.weight, 0)
  let pick = rng() * total
  for (const p of pool) {
    pick -= p.weight
    if (pick < 0) return p
  }
  return pool.at(-1)
}

/** Has today's spin been used? `state` is { day, prize } or null. */
export const spunToday = (state, today) => state?.day === today

/** What a save may hold. */
export function validWheel(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (typeof raw.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.day)) return null
  return { day: raw.day, prize: PRIZE.has(raw.prize) ? raw.prize : null }
}

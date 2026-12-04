/**
 * Boosts: kept in the farm's bag and used when the player wants (Egg, Inc.
 * style). Timed ones multiply production (`prod`), taps (`tap`) or how often
 * golden eggs come (`golden`) for `minutes`; the same boost used again adds
 * its time. A warp lays `warpHours` of production at once.
 */
export const BOOSTS = Object.freeze([
  { id: 'prod-2', icon: '🚀', label: 'Ponte ×2', detail: '30 min', kind: 'prod', factor: 2, minutes: 30, rarity: 'common' },
  { id: 'prod-3', icon: '🔥', label: 'Ponte ×3', detail: '15 min', kind: 'prod', factor: 3, minutes: 15, rarity: 'common' },
  { id: 'prod-10', icon: '💥', label: 'Ponte ×10', detail: '5 min', kind: 'prod', factor: 10, minutes: 5, rarity: 'rare' },
  { id: 'tap-5', icon: '👆', label: 'Toucher ×5', detail: '10 min', kind: 'tap', factor: 5, minutes: 10, rarity: 'common' },
  { id: 'golden-3', icon: '✨', label: 'Œufs dorés ×3', detail: '15 min', kind: 'golden', factor: 3, minutes: 15, rarity: 'common' },
  { id: 'warp-1', icon: '⏩', label: 'Saut d’1 h', detail: '1 h de ponte tout de suite', warpHours: 1, rarity: 'common' },
  { id: 'warp-6', icon: '⏭️', label: 'Saut de 6 h', detail: '6 h de ponte tout de suite', warpHours: 6, rarity: 'rare' },
])

/** Boosts, council events included, never multiply laying (or taps) by more than this. */
export const BOOST_CAP = 20

/** At most this many of each boost in the bag. */
export const BOOST_MAX = 99

/**
 * Managers: a hen manager per building buys it (and its upgrades) on her
 * own, whenever one costs at most MANAGER_SHARE of the eggs in hand. Hired
 * once for MANAGER_COST × the building's price now, kept for ever.
 */
export const MANAGER_COST = 50
export const MANAGER_SHARE = 0.1

/**
 * Spending golden feathers beyond the perks (config/coop.js PERKS): endless
 * talents, feather-only looks (COOP_SKINS with `feathers`) and a few daily
 * swaps. Spending a feather keeps its production bonus. Never tokens: the
 * road's economy stays out of it.
 */

/** Talents: bought level by level, each one dearer. `max` null = no end. */
export const TALENTS = Object.freeze(
  [
    { id: 'prod', icon: '🏭', label: 'Production', each: 0.05, unit: '% de production', max: null },
    { id: 'tap', icon: '👆', label: 'Toucher', each: 0.1, unit: '% par toucher', max: null },
    { id: 'offline', icon: '🌙', label: 'Hors ligne', each: 1, unit: 'h hors ligne (48 h au plus)', max: 24 },
    { id: 'golden', icon: '✨', label: 'Chance dorée', each: 0.05, unit: '% d’œufs dorés', max: 20 },
    { id: 'hatch', icon: '🐣', label: 'Couveuse', each: 0.03, unit: '% sur les éclosions', max: 16 },
    // Les Maîtrises: past the 1000th production level, each level multiplies
    // (`times`) or adds; their price grows by `growth` from `base`.
    { id: 'm-prod', icon: '🌋', label: 'Maîtrise de la ponte', times: 1.2, unit: 'production', max: 30, base: 1e7, growth: 4, mastery: true },
    { id: 'm-tap', icon: '⚡', label: 'Maîtrise du toucher', times: 1.3, unit: 'par toucher', max: 30, base: 5e6, growth: 4, mastery: true },
    { id: 'm-gold', icon: '🌟', label: 'Maîtrise de l’or', each: 0.1, unit: '% d’œufs dorés', max: 20, base: 5e6, growth: 3, mastery: true },
    { id: 'm-time', icon: '🕰️', label: 'Maîtrise du temps', each: 6, unit: 'h hors ligne en plus du plafond', max: 8, base: 2e7, growth: 5, mastery: true },
  ].map((talent) => Object.freeze(talent)),
)
/** Levels at most of the endless talents (production, touch). */
export const TALENT_MAX_LEVEL = 1_000_000
/** The Maîtrises show once the production talent reaches this level. */
export const MASTERY_AT = 1000

/** Feathers for the next level of a talent at `level`: 10, 26, 47, 70, 95… */
export const talentCost = (level) => Math.round(10 * (level + 1) ** 1.4)

/** Feathers for the next level of a given talent (the Maîtrises have their own price). */
export const talentPrice = (talent, level) => (talent.mastery ? Math.round(talent.base * talent.growth ** level) : talentCost(level))

const sums = [0]
/** Feathers for the first `level` levels of an endless talent (sums kept, so a million levels stay quick). */
export function talentTotal(level) {
  for (let k = sums.length - 1; k < level; k++) sums.push(sums[k] + talentCost(k))
  return sums[level]
}

/** Hours offline at most, whatever the talents. */
export const OFFLINE_MAX_HOURS = 48

/** Daily swaps: feathers for an incubator ticket or an adventure fragment. */
export const SWAPS = Object.freeze({
  ticket: { label: 'Ticket de couveuse', icon: '🎟️', feathers: 25, perDay: 3 },
  fragment: { label: 'Fragment d’aventure', icon: '🧩', feathers: 40, perDay: 3 },
  // Le marché du Sommet (config/summit.js): only once the summit is open.
  shards: { label: '500 éclats de Tour', icon: '💎', feathers: 5e6, perDay: 5, summit: true },
  chest: { label: 'Coffre d’équipement', icon: '🎁', feathers: 2e7, perDay: 3, summit: true },
  climb: { label: 'Essai de Tour en plus', icon: '🗼', feathers: 5e7, perDay: 1, summit: true },
})

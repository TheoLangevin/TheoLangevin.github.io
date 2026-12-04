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
  ].map((talent) => Object.freeze(talent)),
)
export const TALENT_MAX_LEVEL = 1000

/** Feathers for the next level of a talent at `level`: 10, 26, 47, 70, 95… */
export const talentCost = (level) => Math.round(10 * (level + 1) ** 1.4)

/** Hours offline at most, whatever the talents. */
export const OFFLINE_MAX_HOURS = 48

/** Daily swaps: feathers for an incubator ticket or an adventure fragment. */
export const SWAPS = Object.freeze({
  ticket: { label: 'Ticket de couveuse', icon: '🎟️', feathers: 25, perDay: 3 },
  fragment: { label: 'Fragment d’aventure', icon: '🧩', feathers: 40, perDay: 3 },
})

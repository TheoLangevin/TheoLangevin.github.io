/**
 * Research (Egg, Inc. style): permanent upgrades that take real hours, one
 * at a time. Kept for ever, moves included. Level n+1 costs `cost` × GROWTH^n
 * eggs and takes `hours[n]` (the last value for the levels beyond).
 */
export const RESEARCH_GROWTH = 12
export const RESEARCH = Object.freeze([
  { id: 'rich-feed', icon: '🌽', label: 'Grain enrichi', detail: '+5 % de production par niveau', max: 10, cost: 5e4, hours: [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12], prod: 0.05 },
  { id: 'warm-nests', icon: '🧶', label: 'Nids isolés', detail: '+2 % de ponte hors ligne par niveau', max: 10, cost: 1e5, hours: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14], offline: 0.02 },
  { id: 'night-lamps', icon: '🔦', label: 'Veilleuses', detail: '+1 h de hors-ligne par niveau', max: 8, cost: 2e5, hours: [1, 2, 3, 4, 6, 8, 10, 12], offlineHours: 1 },
  { id: 'gold-detector', icon: '📡', label: 'Détecteur d’or', detail: '+5 % d’œufs dorés par niveau', max: 10, cost: 3e5, hours: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14], golden: 0.05 },
  { id: 'strong-beaks', icon: '🦷', label: 'Becs musclés', detail: '+10 % par toucher par niveau', max: 10, cost: 1e5, hours: [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12], tap: 0.1 },
  { id: 'cosy-incubator', icon: '🌡️', label: 'Couveuse douillette', detail: '−3 % sur la couveuse par niveau', max: 10, cost: 5e5, hours: [1, 2, 3, 4, 6, 8, 10, 12, 14, 16], hatch: 0.03 },
  { id: 'long-party', icon: '🎶', label: 'Fête prolongée', detail: '+3 s de frénésie par niveau', max: 10, cost: 4e5, hours: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14], frenzy: 3 },
  { id: 'slow-clock', icon: '⏳', label: 'Horloge lente', detail: '+10 % de durée des boosts par niveau', max: 5, cost: 1e6, hours: [2, 4, 8, 12, 16], boost: 0.1 },
])

/**
 * Relics (Egg, Inc. artifacts): expeditions now and then bring one back.
 * RELIC_SLOTS are worn; a relic found again goes up a level (up to
 * RELIC_MAX_LEVEL, +50 % of its effect each). Wearing the 3 relics of a set
 * adds the set's bonus.
 */
export const RELIC_SLOTS = 3
export const RELIC_MAX_LEVEL = 5
/** Chance a returning expedition brings a relic, by trip. */
export const RELIC_CHANCE = Object.freeze({ short: 0.08, medium: 0.18, long: 0.35 })
export const RELICS = Object.freeze([
  { id: 'old-fork', icon: '🔱', label: 'Fourche ancienne', set: 'farmer', rarity: 'common', prod: 0.05 },
  { id: 'straw-hat', icon: '👒', label: 'Chapeau de paille', set: 'farmer', rarity: 'common', offline: 0.03 },
  { id: 'lucky-boots', icon: '🥾', label: 'Bottes porte-bonheur', set: 'farmer', rarity: 'rare', golden: 0.08 },
  { id: 'compass', icon: '🧭', label: 'Boussole', set: 'explorer', rarity: 'common', tap: 0.15 },
  { id: 'old-map', icon: '🗺️', label: 'Vieille carte', set: 'explorer', rarity: 'rare', prod: 0.08 },
  { id: 'spyglass', icon: '🔭', label: 'Longue-vue', set: 'explorer', rarity: 'epic', golden: 0.15 },
  { id: 'gold-feather', icon: '🪶', label: 'Plume fossile', set: 'ancient', rarity: 'rare', hatch: 0.05 },
  { id: 'amber-egg', icon: '🟠', label: 'Œuf d’ambre', set: 'ancient', rarity: 'epic', prod: 0.12 },
  { id: 'dino-claw', icon: '🦖', label: 'Griffe de dinosaure', set: 'ancient', rarity: 'legendary', tap: 0.4 },
  { id: 'star-shard', icon: '🌠', label: 'Éclat d’étoile', set: 'cosmic', rarity: 'epic', golden: 0.2 },
  { id: 'moon-rock', icon: '🌑', label: 'Pierre de lune', set: 'cosmic', rarity: 'epic', offline: 0.08 },
  { id: 'comet-egg', icon: '☄️', label: 'Œuf de comète', set: 'cosmic', rarity: 'legendary', prod: 0.25 },
])
export const RELIC_SETS = Object.freeze({
  farmer: { label: 'Fermier d’antan', bonus: { prod: 0.1 }, detail: '+10 % de production' },
  explorer: { label: 'Grand explorateur', bonus: { golden: 0.15 }, detail: '+15 % d’œufs dorés' },
  ancient: { label: 'Âge des dinosaures', bonus: { tap: 0.5 }, detail: '+50 % par toucher' },
  cosmic: { label: 'Poussière d’étoiles', bonus: { prod: 0.25 }, detail: '+25 % de production' },
})
/** Odds of each rarity when a relic is found. */
export const RELIC_RARITY = Object.freeze({ common: 0.55, rare: 0.3, epic: 0.12, legendary: 0.03 })

/**
 * Moving challenges (Clicker Heroes): move house under a rule; lay `goal`
 * eggs in that run to win the reward (once): feathers and a lasting bonus.
 */
export const CHALLENGES = Object.freeze([
  { id: 'no-hens', icon: '🚫🐔', label: 'Ferme sans stars', rule: 'Les poules spéciales ne donnent aucun bonus', goal: 1e9, feathers: 5, prod: 0.05 },
  { id: 'no-tap', icon: '🙅', label: 'Mains dans les poches', rule: 'Toucher la poule ne pond rien', goal: 1e9, feathers: 5, prod: 0.05 },
  { id: 'one-building', icon: '1️⃣', label: 'Monoculture', rule: 'Un seul type de bâtiment (le premier acheté)', goal: 1e8, feathers: 8, prod: 0.08 },
  { id: 'no-upgrades', icon: '🧱', label: 'À l’ancienne', rule: 'Aucune amélioration', goal: 1e9, feathers: 8, prod: 0.08 },
  { id: 'speedrun', icon: '⏱️', label: 'Contre la montre', rule: 'Pondre l’objectif en moins de 2 h de jeu', goal: 1e10, feathers: 10, prod: 0.1, hours: 2 },
])

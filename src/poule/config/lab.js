/**
 * Research (Egg, Inc. style): permanent upgrades that take real hours, one
 * at a time. Kept for ever, moves included. Level n+1 costs `cost` × GROWTH^n
 * eggs and takes `hours[n]` (the last value for the levels beyond).
 *
 * A tree in four floors (`tier`): a floor opens once RESEARCH_TIERS[tier]
 * research levels are done in all. Some need another research first
 * (`requires`: [id, level]); the two doctrines of a floor exclude each other
 * (`excludes`): one or the other, for good.
 *
 * Effects (summed by `lasting` in domain/coop.js): prod, tap, golden,
 * offline, offlineHours, hatch, frenzy (seconds), boost (duration), cost
 * (buildings cheaper), feathers (on a move), settle (after a move), rain,
 * trip (shorter expeditions), haul (bigger expedition hauls), frenzyPower
 * (added to the frenzy's ×), labSpeed (shorter research).
 */
export const RESEARCH_GROWTH = 12
/** Research levels done in all to open each floor. */
export const RESEARCH_TIERS = Object.freeze({ 1: 0, 2: 40, 3: 90, 4: 140 })
export const TIER_NAMES = Object.freeze({ 1: 'Ferme', 2: 'Biotechnologie', 3: 'Science des œufs', 4: 'Cosmologie' })
const H2 = [2, 3, 4, 6, 8, 10, 12, 14, 16, 18]
const H3 = [4, 6, 8, 10, 12, 16, 20, 24, 28, 32]
const H4 = [8, 12, 16, 20, 24, 30, 36, 42, 48, 60]
export const RESEARCH = Object.freeze([
  { id: 'rich-feed', tier: 1, icon: '🌽', label: 'Grain enrichi', detail: '+5 % de production par niveau', max: 10, cost: 5e4, hours: [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12], prod: 0.05 },
  { id: 'warm-nests', tier: 1, icon: '🧶', label: 'Nids isolés', detail: '+2 % de ponte hors ligne par niveau', max: 10, cost: 1e5, hours: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14], offline: 0.02 },
  { id: 'night-lamps', tier: 1, icon: '🔦', label: 'Veilleuses', detail: '+1 h de hors-ligne par niveau', max: 8, cost: 2e5, hours: [1, 2, 3, 4, 6, 8, 10, 12], offlineHours: 1 },
  { id: 'gold-detector', tier: 1, icon: '📡', label: 'Détecteur d’or', detail: '+5 % d’œufs dorés par niveau', max: 10, cost: 3e5, hours: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14], golden: 0.05 },
  { id: 'strong-beaks', tier: 1, icon: '🦷', label: 'Becs musclés', detail: '+10 % par toucher par niveau', max: 10, cost: 1e5, hours: [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12], tap: 0.1 },
  { id: 'cosy-incubator', tier: 1, icon: '🌡️', label: 'Couveuse douillette', detail: '−3 % sur la couveuse par niveau', max: 10, cost: 5e5, hours: [1, 2, 3, 4, 6, 8, 10, 12, 14, 16], hatch: 0.03 },
  { id: 'long-party', tier: 1, icon: '🎶', label: 'Fête prolongée', detail: '+3 s de frénésie par niveau', max: 10, cost: 4e5, hours: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14], frenzy: 3 },
  { id: 'slow-clock', tier: 1, icon: '⏳', label: 'Horloge lente', detail: '+10 % de durée des boosts par niveau', max: 5, cost: 1e6, hours: [2, 4, 8, 12, 16], boost: 0.1 },

  { id: 'gene-hens', tier: 2, icon: '🧬', label: 'Poules sélectionnées', detail: '+10 % de production par niveau', max: 10, cost: 1e14, hours: H2, prod: 0.1 },
  { id: 'smart-frames', tier: 2, icon: '🪵', label: 'Charpente maligne', detail: 'Bâtiments 3 % moins chers par niveau', max: 10, cost: 2e14, hours: H2, cost_: 0.03 },
  { id: 'feather-dust', tier: 2, icon: '🪶', label: 'Poudre de plume', detail: '+4 % de plumes en déménageant par niveau', max: 10, cost: 5e14, hours: H2, feathers: 0.04 },
  { id: 'pro-movers', tier: 2, icon: '🚚', label: 'Déménageurs pros', detail: 'Les poules s’installent 6 % plus vite par niveau', max: 10, cost: 3e14, hours: H2, settle: 0.06 },
  { id: 'rain-maker', tier: 2, icon: '🌧️', label: 'Faiseur de pluie', detail: '+15 % de pluie d’œufs par niveau', max: 8, cost: 2e14, hours: H2, rain: 0.15 },
  { id: 'seven-league', tier: 2, icon: '👢', label: 'Bottes de sept lieues', detail: 'Expéditions 5 % plus courtes par niveau', max: 8, cost: 4e14, hours: H2, trip: 0.05 },
  { id: 'doctrine-industry', tier: 2, icon: '🏭', label: 'Doctrine : ferme industrielle', detail: '+100 % de production (exclut la ferme artisanale)', max: 1, cost: 5e15, hours: [24], prod: 1, requires: ['gene-hens', 5], excludes: 'doctrine-craft' },
  { id: 'doctrine-craft', tier: 2, icon: '✋', label: 'Doctrine : ferme artisanale', detail: '+300 % par toucher et +20 s de frénésie (exclut la ferme industrielle)', max: 1, cost: 5e15, hours: [24], tap: 3, frenzy: 20, requires: ['strong-beaks', 10], excludes: 'doctrine-industry' },

  { id: 'quantum-yolk', tier: 3, icon: '⚛️', label: 'Jaune quantique', detail: '+15 % de production par niveau', max: 10, cost: 1e18, hours: H3, prod: 0.15 },
  { id: 'golden-gene', tier: 3, icon: '🌟', label: 'Gène doré', detail: '+10 % d’œufs dorés par niveau', max: 10, cost: 2e18, hours: H3, golden: 0.1 },
  { id: 'party-chem', tier: 3, icon: '🧪', label: 'Chimie de la fête', detail: 'Frénésie +0,2 au multiplicateur par niveau (×3 → ×4)', max: 5, cost: 5e18, hours: H3, frenzyPower: 0.2, requires: ['long-party', 10] },
  { id: 'lab-robots', tier: 3, icon: '🤖', label: 'Robots de labo', detail: 'Recherches 6 % plus courtes par niveau', max: 10, cost: 3e18, hours: H3, labSpeed: 0.06 },
  { id: 'big-bags', tier: 3, icon: '🎒', label: 'Grandes sacoches', detail: '+15 % de butin d’expédition par niveau', max: 8, cost: 2e18, hours: H3, haul: 0.15, requires: ['seven-league', 4] },
  { id: 'deep-sleep', tier: 3, icon: '😴', label: 'Sommeil profond', detail: '+3 % de ponte hors ligne et +30 min par niveau', max: 8, cost: 4e18, hours: H3, offline: 0.03, offlineHours: 0.5 },
  { id: 'doctrine-gold', tier: 3, icon: '💰', label: 'Doctrine : ruée vers l’or', detail: '+100 % d’œufs dorés et +50 % de pluie (exclut les maîtres du temps)', max: 1, cost: 5e19, hours: [36], golden: 1, rain: 0.5, requires: ['golden-gene', 5], excludes: 'doctrine-time' },
  { id: 'doctrine-time', tier: 3, icon: '⌛', label: 'Doctrine : maîtres du temps', detail: '+50 % de durée des boosts et +30 % hors ligne (exclut la ruée vers l’or)', max: 1, cost: 5e19, hours: [36], boost: 0.5, offline: 0.3, requires: ['deep-sleep', 4], excludes: 'doctrine-gold' },

  { id: 'star-feed', tier: 4, icon: '🌠', label: 'Grain stellaire', detail: '+25 % de production par niveau', max: 10, cost: 1e23, hours: H4, prod: 0.25 },
  { id: 'void-nests', tier: 4, icon: '🕳️', label: 'Nids du vide', detail: 'Bâtiments 5 % moins chers par niveau', max: 6, cost: 2e23, hours: H4, cost_: 0.05, requires: ['smart-frames', 10] },
  { id: 'phoenix', tier: 4, icon: '🔥', label: 'Plumes de phénix', detail: '+6 % de plumes en déménageant par niveau', max: 10, cost: 5e23, hours: H4, feathers: 0.06, requires: ['feather-dust', 10] },
  { id: 'time-loop', tier: 4, icon: '🔁', label: 'Boucle temporelle', detail: 'Recherches 5 % plus courtes et boosts +10 % par niveau', max: 6, cost: 3e23, hours: H4, labSpeed: 0.05, boost: 0.1, requires: ['lab-robots', 10] },
  { id: 'cosmic-touch', tier: 4, icon: '👆', label: 'Toucher cosmique', detail: '+50 % par toucher par niveau', max: 10, cost: 2e23, hours: H4, tap: 0.5 },
  { id: 'omega-egg', tier: 4, icon: 'Ω', label: 'Œuf oméga', detail: '+500 % de production : le sommet de la science', max: 1, cost: 1e26, hours: [72], prod: 5, requires: ['star-feed', 10] },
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

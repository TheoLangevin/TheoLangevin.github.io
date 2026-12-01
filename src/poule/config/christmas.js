/**
 * Christmas 2026: the advent calendar, Santa's mystery sacks, the sleigh
 * mini-game and the finale. Days are UTC. Rewards are looks only (shop items
 * marked `xmas` in config/upgrades.js), tokens, snowflakes and sacks: never the
 * odds of the road.
 */

const t = (tokens) => tokens * 100

/** The calendar opens on the 1st; boxes are opened up to the last day, the finale and sacks stay a little longer. */
export const ADVENT = Object.freeze({
  year: 2026,
  days: 24,
  open: '2026-12-01',
  close: '2027-01-06',
  /** A missed box costs snowflakes. */
  catchUp: 40,
})

/** Snowflakes ❄️: won in the sleigh game and some boxes; they open sacks and missed boxes. */
export const FLAKES_MAX = 9999

/** The sleigh: one run lasts this long; caught gifts give snowflakes, up to a daily limit. */
export const SLEIGH = Object.freeze({
  seconds: 45,
  lives: 3,
  perGift: 2,
  perStar: 10,
  /** Every COMBO_STEP catches in a row: a bonus. */
  comboStep: 5,
  perCombo: 4,
  perRun: 90,
  perDay: 220,
})

/** The three waves of a run (seconds from the start). */
export const SLEIGH_WAVES = Object.freeze([
  { from: 0, label: 'Tournée tranquille', spawn: [0.7, 0.5], speed: [120, 200], weights: { gift: 0.62, sock: 0.08, star: 0.04, coal: 0.2, ice: 0.03, cookie: 0.01, magnet: 0.02 } },
  { from: 15, label: 'Tempête de neige !', wind: true, spawn: [0.5, 0.38], speed: [190, 270], weights: { gift: 0.5, sock: 0.08, star: 0.05, coal: 0.26, ice: 0.06, cookie: 0.02, magnet: 0.03 } },
  { from: 30, label: 'Pluie de charbon !!', wind: true, spawn: [0.36, 0.24], speed: [260, 360], weights: { gift: 0.44, sock: 0.06, star: 0.06, coal: 0.36, ice: 0.04, cookie: 0.02, magnet: 0.02 } },
])

/** Santa's mystery sack: costs snowflakes; the tiers say what can come out. */
export const SACK_COST = 100
export const SACK_TIERS = Object.freeze([
  { id: 'common', label: 'Hotte en toile', chance: 0.6, color: '#c98a4b' },
  { id: 'rare', label: 'Hotte en velours', chance: 0.32, color: '#e8392c' },
  { id: 'legend', label: 'Hotte dorée', chance: 0.08, color: '#ffc21a' },
])
/** What a canvas sack gives: tokens or snowflakes back, between these. */
export const SACK_COMMON = Object.freeze({ tokens: [t(100), t(400)], flakes: [40, 90] })
/** Items only found in sacks (a rare sack gives one not owned yet). */
export const SACK_ITEMS = Object.freeze(['snowman-hat', 'red-ribbon', 'pine', 'confetti-frost', 'aurora-trail', 'title-reindeer', 'star-topper'])
/** A golden sack: an item of the sacks if one is left, and tokens. */
export const SACK_LEGEND_TOKENS = t(1500)

/**
 * The 24 boxes. Each holds one or more of: an item (id), tokens (cents),
 * snowflakes, sacks (free mystery sacks).
 */
export const ADVENT_DAYS = Object.freeze([
  { day: 1, item: 'elf-hat' },
  { day: 2, flakes: 60 },
  { day: 3, item: 'snowballs' },
  { day: 4, tokens: t(300) },
  { day: 5, item: 'fairy-lights' },
  { day: 6, sacks: 1, note: 'Saint-Nicolas' },
  { day: 7, item: 'candy-cane' },
  { day: 8, flakes: 80 },
  { day: 9, item: 'title-elf' },
  { day: 10, item: 'holly' },
  { day: 11, tokens: t(500) },
  { day: 12, item: 'gingerbread' },
  { day: 13, sacks: 1, flakes: 40 },
  { day: 14, item: 'jingle' },
  { day: 15, item: 'confetti-xmas' },
  { day: 16, flakes: 120 },
  { day: 17, item: 'antlers' },
  { day: 18, item: 'frost' },
  { day: 19, tokens: t(800) },
  { day: 20, item: 'gold-stars' },
  { day: 21, sacks: 2 },
  { day: 22, item: 'title-snow-queen' },
  { day: 23, item: 'gingerbread-road' },
  { day: 24, item: 'title-xmas-2026', sacks: 3, tokens: t(1000) },
])

/** The finale, once the 24 boxes are open: exclusive looks, the coop's hen and decor, hens to give. */
export const FINALE = Object.freeze({
  items: ['aurora', 'comet', 'confetti-finale', 'northpole', 'title-xmas-legend'],
  tokens: t(2500),
  coopHen: 'renne',
  coopDecor: 'village',
  /** Elf hens the player can send to other players. */
  gifts: 10,
  giftHen: 'lutine',
})

/** Short wishes that go with a hen sent (no free text: nothing to moderate). */
export const GIFT_WISHES = Object.freeze([
  'Joyeux Noël ! 🎄',
  'Bonnes fêtes à ta ferme ! 🐔',
  'Une poule pour ton sapin ✨',
  'De la part du Père Noël 🎅',
  'Que tes œufs soient dorés ! 🥚',
])

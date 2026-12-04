/**
 * Progression: experience (XP) is earned for every lane crossed, whether the
 * round is won or lost, and never from the size of the bet. It sets the level
 * and the weekly score. Tokens are the only currency: every new level pays a
 * token bonus, on top of achievements, events and season rewards.
 */

/** XP per lane crossed, by mode. Harder modes cross fewer lanes. */
export const XP_PER_LANE = Object.freeze({ easy: 2, medium: 3, hard: 5, hardcore: 8, night: 6, mystery: 3 })

/** Tokens paid (in cents) when a level is reached: 20 tokens at level 2, 30 at level 3... */
export const levelUpBonus = (level) => level * 10 * 100

/** One former feather is worth this many cents of tokens (saves from before the change). */
export const FEATHER_TO_CENTS = 10 * 100

/** Experience needed to reach `level` from zero: 0, 30, 90, 180, 300... */
export const xpForLevel = (level) => 15 * level * (level - 1)

export const MAX_LEVEL = 100

/**
 * Prestige levels (51 to 100): every 5 levels a reward never sold (looks
 * given and worn at once, a big token bonus), and a frame around the avatar
 * that changes colour every 10 levels.
 */
export const LEVEL_REWARDS = Object.freeze({
  55: { items: ['title-veteran'], tokens: 5000 },
  60: { items: ['trail-gold'], tokens: 6000 },
  65: { items: ['plumage-gold'], tokens: 7000 },
  70: { items: ['title-master', 'party-fireworks'], tokens: 8000 },
  75: { items: ['trail-rainbow'], tokens: 9000 },
  80: { items: ['plumage-diamond'], tokens: 10000 },
  85: { items: ['title-immortal'], tokens: 12000 },
  90: { items: ['plumage-galaxy', 'party-galaxy'], tokens: 15000 },
  95: { items: ['trail-stardust'], tokens: 20000 },
  100: { items: ['star-crown', 'plumage-prism', 'title-hundred'], tokens: 50000 },
})

/** The avatar's frame by level (the highest reached). */
export const LEVEL_FRAMES = Object.freeze([
  { from: 100, id: 'cosmic', label: 'Cosmique' },
  { from: 90, id: 'rainbow', label: 'Arc-en-ciel' },
  { from: 80, id: 'diamond', label: 'Diamant' },
  { from: 70, id: 'gold', label: 'Or' },
  { from: 60, id: 'silver', label: 'Argent' },
  { from: 50, id: 'bronze', label: 'Bronze' },
])
export const levelFrame = (level) => LEVEL_FRAMES.find((f) => level >= f.from) ?? null

/** A break reminder after this long playing without one, in minutes. */
export const BREAK_REMINDER_MINUTES = 30

/**
 * La pilule (docs: « Pilule rouge ou pilule bleue — conception »): after
 * the Apothéose, an egg offers a choice. Blue: keep everything. Red: the
 * coop starts again from nothing, glitches more and more as it grows, and
 * ends with the Creator's Wand. Secret on purpose, like the Legend: nothing
 * of it in the shop, the patch notes or the coop before it happens.
 */

/** The cracked egg shows up this long after the Apothéose. */
export const EGG_DELAY = 3 * 86_400_000
/** After the blue pill, the egg stays this long in the shed: the red one can still be taken, once. */
export const BLUE_REGRET = 30 * 86_400_000

/** The red run's production, times this, for good (so a new start does not take months). */
export const RED_SPEED = 10

/**
 * The glitch stages of the red run, by eggs laid in the run. The last one
 * decompiles the farm and gives the wand.
 */
export const STAGES = Object.freeze([
  Object.freeze({ at: 1e3, id: 'cracks', label: 'Fissures' }),
  Object.freeze({ at: 1e6, id: 'noise', label: 'Interférences' }),
  Object.freeze({ at: 1e9, id: 'leaks', label: 'Fuites' }),
  Object.freeze({ at: 1e12, id: 'voice', label: 'La voix' }),
  Object.freeze({ at: 1e15, id: 'rot', label: 'Corruption' }),
  Object.freeze({ at: 1e18, id: 'decompile', label: 'Décompilation' }),
])

/** Seconds between two glitches, at stage 1 and at stage 5 (in between: on a line). */
export const GLITCH_EVERY = Object.freeze({ first: 40, last: 6 })

/** What the First Hen says, from stage 4 on (in notices and in the tab's title). */
export const VOICE = Object.freeze([
  'Tu n’aurais pas dû revenir.',
  'Je te vois taper.',
  'Ce n’est pas ta ferme. C’est la mienne.',
  'Chaque œuf que tu ponds me réveille un peu plus.',
  'Tu crois encore que c’est un jeu ?',
  'Regarde derrière les bâtiments.',
  'Il n’y a pas de cuillère. Il n’y a pas de poule non plus.',
  'Continue. Je t’attends tout au bout.',
])

/** Lines of the game's own code that leak behind the farm (stage 3 on). */
export const LEAKS = Object.freeze([
  'export function tap(coop, n, now, rolls = [], share = 1) {',
  'const gain = (coop, eggs) => ({ ...coop, eggs: coop.eggs + eggs })',
  'if (coop.lifetime >= 1e18) decompile(farm)',
  'return production(coop) * globalMultiplier(coop)',
  "hens.forEach((hen) => hen.lay('🥚'))",
  'while (true) { cross(road) }',
  'const reality = null // TODO',
  'throw new Error(\'TROP_DE_PLATINE\')',
  'if (player.choice === \'red\') glitch(world)',
  'firstHen.wake()',
])

/** The Creator's console (sandbox only): what each slider can reach. */
export const CONSOLE = Object.freeze({
  prod: Object.freeze({ min: 1, max: 1e6 }),
  golden: Object.freeze({ min: 1, max: 50 }),
  eggs: Object.freeze({ max: 1e30 }),
})

/** The creation a wand holder may submit, once (checked by Théo before it reaches the game). */
export const CREATION = Object.freeze({
  name: 20,
  motto: 80,
  emojis: Object.freeze(['🐔', '🐓', '🐣', '🐥', '🦚', '🦃', '🦤', '🦩', '🕊️', '🦢', '🐧', '🦉', '🦜', '🐉', '🦄', '👽', '🤖', '👻']),
  colors: Object.freeze(['#ff5a5f', '#ffb020', '#ffd84a', '#2ed47a', '#3bb7ff', '#6a5cff', '#c8a2ff', '#ff9ad5', '#ffffff', '#1b2147']),
  bonuses: Object.freeze([
    Object.freeze({ id: 'production', label: '+15 % de production', bonus: { production: 0.15 } }),
    Object.freeze({ id: 'golden', label: 'Œuf doré 20 % plus fréquent', bonus: { golden: 0.2 } }),
    Object.freeze({ id: 'tap', label: '+25 % par toucher', bonus: { tap: 0.25 } }),
    Object.freeze({ id: 'offline', label: '+10 % hors ligne', bonus: { offline: 0.1 } }),
  ]),
})

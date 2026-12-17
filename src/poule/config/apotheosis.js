/**
 * L'Apothéose: what happens to the Legend who wins every platinum trophy
 * (config/legend.js). Secret on purpose, like the Legend: nothing of it is
 * listed in the shop, the patch notes or the coop before it happens.
 */

/** The coop's rewards: a unique hen (given at its top level) and a crown. */
export const APEX_HEN = 'platine'
/** The Platinum Crown: the whole production, times this, for good. */
export const APEX_CROWN = 2

/** The road's rewards (secret shop items, config/upgrades.js). */
export const APEX_ITEMS = Object.freeze(['skin-platine', 'platinum-road', 'prism-trail', 'title-apex'])

/**
 * When someone reaches it, every farm gets the Platinum Rain for a while:
 * production and golden eggs, with their name on the banner.
 */
export const APEX_RAIN = Object.freeze({ minutes: 120, prod: 2, golden: 5 })

/** The letter of the last scene, signed by the farmer. */
export const APEX_LETTER = Object.freeze([
  'Salut,',
  'Si tu lis ça, tu as fait quelque chose que je n’avais pas prévu : tu as tout fini. Même le platine. Même la Singularité, même les 250 Poules originelles.',
  'Quand j’ai codé ces trophées, je me suis dit que personne n’irait jusque-là. C’était un mur, pas un objectif. Tu l’as traversé comme une poule traverse la route : sans regarder.',
  'Alors ta ferme a implosé, un univers est né, et il porte ton nom. Toute la basse-cour reçoit la Pluie de platine en ton honneur, et ton nom brille tout en haut du Firmament.',
  'Il n’y a plus de trophée après celui-là. Il reste ta ferme, tes poules, et les gens qui jouent avec toi. C’est le plus important.',
  'Merci. Vraiment.',
  'Théo, le fermier 🐓',
])

/**
 * The Legend of the coop: what happens once every trophy of the coop is
 * earned. Secret on purpose: nothing of it is listed in the shop, the patch
 * notes or the coop before it happens.
 */

/** The coop's own rewards: a unique hen and a decor. */
export const LEGEND_HEN = 'primordiale'
export const LEGEND_DECOR = 'cosmos'

/** The road's rewards (secret shop items, config/upgrades.js). */
export const LEGEND_ITEMS = Object.freeze(['skin-celeste', 'milkyway', 'gold-trail', 'title-ancient'])

/**
 * New Game+: the Cosmic Nest, bought level by level (each ×10 dearer), each
 * level adding to the whole production.
 */
export const COSMIC = Object.freeze({ base: 1e18, growth: 10, bonus: 0.25, max: 20 })

/** Platinum trophies, for legends only: harder, and each worth more. */
export const PLATINUM_BONUS = 0.05
export const PLATINUM = Object.freeze(
  [
    { id: 'pt-eggs-15', icon: '♾️', label: 'Œuf de l’infini', detail: '1 million de milliards d’œufs pondus', stat: 'lifetime', at: 1e15 },
    { id: 'pt-eggs-17', icon: '🕳️', label: 'Singularité', detail: '100 millions de milliards d’œufs pondus', stat: 'lifetime', at: 1e17 },
    { id: 'pt-taps', icon: '🖐️', label: 'Main d’or', detail: '250 000 touchers', stat: 'taps', at: 250000 },
    { id: 'pt-golden', icon: '👑', label: 'Roi Midas', detail: '250 œufs dorés attrapés', stat: 'golden', at: 250 },
    { id: 'pt-moves', icon: '🌍', label: 'Grande nomade', detail: '50 déménagements', stat: 'moves', at: 50 },
    { id: 'pt-hatched', icon: '🐣', label: 'Couveuse infernale', detail: '500 œufs éclos', stat: 'hatched', at: 500 },
    { id: 'pt-bought', icon: '🏗️', label: 'Bâtisseuse', detail: '10 000 bâtiments achetés', stat: 'bought', at: 10000 },
    { id: 'pt-stars', icon: '🌟', label: 'Constellation', detail: '5 poules étoilées', stat: 'stars', at: 5 },
    { id: 'pt-origin', icon: '🐓', label: 'Aux origines', detail: 'Posséder 250 « Poule originelle »', stat: 'building:origin', at: 250 },
    { id: 'pt-cosmic', icon: '🪺', label: 'Gardienne du Nid', detail: 'Nid cosmique au niveau 5', stat: 'cosmic', at: 5 },
  ].map((trophy) => Object.freeze(trophy)),
)

/** When someone becomes a legend, every player gets golden eggs this many times as often, for this long. */
export const FEAST = Object.freeze({ minutes: 60, golden: 3 })

/** The letter of the First Hen, shown in the finale and kept in the trophies. */
export const LETTER = Object.freeze([
  'Chère éleveuse, cher éleveur,',
  'Je suis la Première Poule, celle qui a pondu le tout premier œuf de cette ferme, bien avant les silos, les fusées et les mondes lointains.',
  'Tu as tout bâti. Tu as tapé des milliers de fois, déménagé, recommencé, ouvert des portails, nourri tes poules du grain gagné sur la route. Chaque trophée de cette ferme porte ton nom.',
  'Peu de gens arrivent jusqu’ici. Ton nom est désormais gravé au Panthéon, et toute la basse-cour fête ton arrivée.',
  'Mais une ferme n’est jamais finie : le Nid cosmique t’attend, et les trophées de platine aussi.',
  'Merci d’avoir joué. Prends soin de tes poules.',
  'La Première Poule 🐓 — et Théo, le fermier',
])

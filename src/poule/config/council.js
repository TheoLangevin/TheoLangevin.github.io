/**
 * The Legends' Council (« Conseil des Légendes »): a world for the players
 * who finished the game. Each legend may, once a day, set off an event for
 * every farm (an « admin abuse » of their own) and bless one player's farm.
 */
export const COUNCIL_EVENTS = Object.freeze([
  { id: 'golden-rain', icon: '🌧️', label: 'Pluie d’œufs dorés', detail: 'Œufs dorés ×5 pour tout le monde', minutes: 20, golden: 5 },
  { id: 'double', icon: '🚀', label: 'Ponte mondiale ×2', detail: 'Toutes les fermes pondent ×2', minutes: 30, prod: 2 },
  { id: 'tap-party', icon: '👆', label: 'Fête du toucher', detail: 'Touchers ×5 pour tout le monde', minutes: 15, tap: 5 },
  { id: 'frenzy-wave', icon: '⚡', label: 'Vague de frénésie', detail: 'Une frénésie offerte à chaque ferme', minutes: 15, frenzy: true },
  { id: 'gift', icon: '🎁', label: 'Pluie de cadeaux', detail: 'Un boost Ponte ×3 pour chaque joueur', minutes: 60, boost: 'prod-3' },
])
/** A blessing gives the farm blessed this boost. */
export const BLESSING_BOOST = 'prod-10'
/** How often players check the council's events (ms). */
export const COUNCIL_POLL = 120_000

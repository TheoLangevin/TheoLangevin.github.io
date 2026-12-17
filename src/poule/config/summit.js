/**
 * Le Sommet: what the coop offers its oldest farms, once they laid
 * SUMMIT_UNLOCK eggs in all.
 *
 * - Transcendance: a second, bigger move. The run and every world start
 *   again; the coop earns Essence. Each Essence ever earned adds
 *   ESSENCE_BONUS to production, and Essence buys Vertus (a tree of
 *   lasting bonuses).
 * - La Tour infinie: a boss with endless floors. A fight lasts
 *   TOWER_SECONDS; every floor whose life the taps beat is climbed at once.
 *   The floor goes back to 1 each week (the weekly board); the best floor
 *   ever reached gives a lasting production bonus.
 * - L'équipement: items found in the tower, worn on the hens (four slots),
 *   levelled with shards, fused three into one of the next rarity.
 */

export const SUMMIT_UNLOCK = 1e27

/* ---------- Transcendance ---------- */

/** Essence for a lifetime: ESSENCE_SCALE × cube root of (lifetime / SUMMIT_UNLOCK). */
export const ESSENCE_SCALE = 10
/** Production added by each Essence ever earned (spent or not). */
export const ESSENCE_BONUS = 0.5

/**
 * The Vertus: `key` is the bonus (same keys as the lab's research), `per`
 * what one level adds, `cost` the first level's price in Essence (each next
 * level ×VERTU_GROWTH).
 */
export const VERTU_GROWTH = 1.5
export const VERTUS = Object.freeze(
  [
    { id: 'abundance', icon: '🌾', label: 'Abondance', key: 'prod', per: 0.5, max: 25, cost: 1, detail: 'de production' },
    { id: 'hand', icon: '✋', label: 'Main céleste', key: 'tap', per: 1, max: 20, cost: 1, detail: 'par toucher' },
    { id: 'strength', icon: '💪', label: 'Force du sommet', key: 'atk', per: 0.25, max: 30, cost: 1, detail: 'de dégâts dans la Tour' },
    { id: 'aura', icon: '✨', label: 'Aura dorée', key: 'golden', per: 0.25, max: 20, cost: 2, detail: 'd’œufs dorés' },
    { id: 'quill', icon: '🪶', label: 'Plume astrale', key: 'feathers', per: 0.05, max: 20, cost: 2, detail: 'de plumes en déménageant' },
    { id: 'dreamer', icon: '🌙', label: 'Rêveur', key: 'offline', per: 0.05, max: 10, cost: 2, detail: 'de ponte hors ligne' },
    { id: 'architect', icon: '📐', label: 'Architecte', key: 'cost_', per: 0.02, max: 10, cost: 3, detail: 'sur le prix des bâtiments', minus: true },
    { id: 'chronos', icon: '⏳', label: 'Chronos', key: 'labSpeed', per: 0.03, max: 10, cost: 3, detail: 'de vitesse au labo' },
    { id: 'ecstasy', icon: '🎉', label: 'Extase', key: 'frenzyPower', per: 0.25, max: 10, cost: 3, detail: 'de multiplicateur de frénésie', times: true },
    { id: 'smith', icon: '🔨', label: 'Chance du forgeron', key: 'luck', per: 0.1, max: 10, cost: 4, detail: 'de chance d’objets rares' },
    { id: 'gates', icon: '🌀', label: 'Passe-mondes', key: 'portal', per: 0.1, max: 5, cost: 5, detail: 'sur le prix des portails', minus: true },
  ].map(Object.freeze),
)

/* ---------- La Tour infinie ---------- */

export const TOWER_SECONDS = 30
export const TOWER_TRIES = 3
/** Life of floor n: TOWER_HP × TOWER_GROWTH^(n − 1). */
export const TOWER_HP = 150
export const TOWER_GROWTH = 1.13
/** Taps a second a person can reach (caps the damage of a fight). */
export const TOWER_TAPS_PER_SECOND = 20
/** Each floor of the best ever adds this to production. */
export const TOWER_FLOOR_BONUS = 0.01
/** The floor's guardian, by tens of floors. */
export const GUARDIANS = Object.freeze(['🐺', '🦂', '🐍', '🦅', '🐊', '🦍', '🐉', '👹', '💀', '👁️'])
export const MAX_FLOOR = 100000

/* ---------- L'équipement ---------- */

export const SLOTS = Object.freeze([
  Object.freeze({ id: 'head', icon: '🪖', label: 'Casque', names: ['Casque', 'Heaume', 'Crête d’acier', 'Couronne'] }),
  Object.freeze({ id: 'body', icon: '🦺', label: 'Plastron', names: ['Plastron', 'Cotte', 'Gilet', 'Armure'] }),
  Object.freeze({ id: 'feet', icon: '🥾', label: 'Éperons', names: ['Éperons', 'Bottes', 'Serres', 'Griffes'] }),
  Object.freeze({ id: 'charm', icon: '📿', label: 'Amulette', names: ['Amulette', 'Talisman', 'Médaillon', 'Grigri'] }),
])

/** What a slot gives: its main bonus, `per` for a common item at level 0. */
export const MAIN_STAT = Object.freeze({
  head: [{ key: 'tap', per: 0.5 }],
  body: [{ key: 'prod', per: 0.25 }],
  feet: [{ key: 'atk', per: 0.2 }],
  charm: [
    { key: 'golden', per: 0.2 },
    { key: 'offline', per: 0.05 },
    { key: 'frenzyPower', per: 0.2 },
    { key: 'feathers', per: 0.02 },
  ],
})
/** The second bonus of epic items and above: a share of the main one's size. */
export const SIDE_STATS = Object.freeze([
  { key: 'atk', per: 0.08 },
  { key: 'prod', per: 0.1 },
  { key: 'tap', per: 0.2 },
  { key: 'golden', per: 0.08 },
])

export const RARITIES = Object.freeze([
  Object.freeze({ id: 0, label: 'Commun', mult: 1, max: 10, color: '#9aa4b2' }),
  Object.freeze({ id: 1, label: 'Rare', mult: 2, max: 15, color: '#3b82f6' }),
  Object.freeze({ id: 2, label: 'Épique', mult: 4, max: 20, color: '#a855f7' }),
  Object.freeze({ id: 3, label: 'Légendaire', mult: 8, max: 25, color: '#f59e0b' }),
  Object.freeze({ id: 4, label: 'Mythique', mult: 16, max: 30, color: '#ef4444' }),
])
/** Each level adds this share of the item's base. */
export const GEAR_LEVEL_STEP = 0.2
/** Shards for the next level: GEAR_UPGRADE × GEAR_UPGRADE_GROWTH^level × (rarity + 1). */
export const GEAR_UPGRADE = 5
export const GEAR_UPGRADE_GROWTH = 1.35
/** Items fused into one of the next rarity. */
export const GEAR_FUSE = 3
export const GEAR_BAG = 40
/** Every this many floors climbed for the first time in the week, an item. */
export const GEAR_DROP_EVERY = 5
/** At most this many items from one fight. */
export const GEAR_DROP_MAX = 3

/** Names of a bonus key, as the item and the tree show it. */
export const STAT_LABELS = Object.freeze({
  prod: 'Production',
  tap: 'Toucher',
  atk: 'Dégâts (Tour)',
  golden: 'Œufs dorés',
  offline: 'Hors ligne',
  frenzyPower: 'Frénésie',
  feathers: 'Plumes',
})

/**
 * The worlds beyond the farm. Each one opens through a portal paid in eggs,
 * has its own currency, its own buildings and a factory that boosts them.
 * What a world produces in all (its lifetime) boosts the farm's eggs:
 * WORLD_FARM_BONUS per power of ten. Worlds stay through moves.
 */

/** How fast a world's buildings get dearer (a world may set its own `growth`). */
export const WORLD_COST_GROWTH = 1.17
/** Each factory adds this share to its world's production. */
export const FACTORY_BOOST = 0.05
/** Farm production bonus per power of ten a world produced in all. */
export const WORLD_FARM_BONUS = 0.1
/** What a tap lays in a world: the world's scale (see worldScale), plus this share of its production per second. */
export const WORLD_TAP_SHARE = 0.01
/** Currency given when a portal opens: enough for this many of the world's first building. */
export const PORTAL_GIFT_FIRST = 5

/** Buildings of a world, scaled: costs ×`cost`, production ×`pps`. */
const ladder = (names, cost, pps, factory) =>
  names.map(([id, icon, label], index) => {
    const base = [20, 250, 3500, 50000, 800000, 1.5e7][index]
    const rate = [0.2, 2, 22, 260, 3200, 45000][index]
    return id === factory.id
      ? { id, icon, label, cost: base * cost * 2, pps: 0, factory: true }
      : { id, icon, label, cost: base * cost, pps: rate * pps }
  })

export const WORLDS = Object.freeze(
  [
    {
      id: 'island',
      icon: '🏝️',
      label: 'L’Île aux Coquillages',
      currency: { icon: '🐚', label: 'coquillages' },
      portal: 5e8,
      hat: '🤿',
      perk: { key: 'tap', per: 0.05, max: 1, label: 'Toucher' },
      mechanic: { icon: '🌊', label: 'Marées', detail: 'Toutes les 3 h, la marée monte 20 min : production de l’île ×3.' },
      blurb: 'Des poules en vacances, des coquillages à perte de vue.',
      buildings: ladder(
        [
          ['shell-beach', '🏖️', 'Plage à coquillages'],
          ['crab', '🦀', 'Crabe ramasseur'],
          ['hut', '🛖', 'Paillote'],
          ['shell-factory', '🏭', 'Usine à nacre'],
          ['reef', '🪸', 'Récif de corail'],
          ['pirate', '🏴‍☠️', 'Navire pirate'],
        ],
        1,
        1,
        { id: 'shell-factory' },
      ),
    },
    {
      id: 'pole',
      icon: '🏔️',
      label: 'Le Pôle Plumé',
      currency: { icon: '❄️', label: 'cristaux de givre' },
      portal: 5e10,
      hat: '🧣',
      perk: { key: 'offline', per: 0.01, max: 0.25, label: 'Hors ligne' },
      mechanic: { icon: '🧊', label: 'Givre', detail: 'Une partie de la production gèle. Brise la glace : elle rapporte le double.' },
      blurb: 'Il fait −40°, les poules portent des écharpes.',
      buildings: ladder(
        [
          ['igloo', '🛖', 'Igloo douillet'],
          ['penguin', '🐧', 'Pingouin livreur'],
          ['sled', '🛷', 'Traîneau à givre'],
          ['ice-factory', '🏭', 'Usine à glaçons'],
          ['aurora', '🌌', 'Aurore boréale'],
          ['glacier', '🏔️', 'Glacier éternel'],
        ],
        8,
        3,
        { id: 'ice-factory' },
      ),
    },
    {
      id: 'desert',
      icon: '🏜️',
      label: 'Le Désert d’Or',
      currency: { icon: '🪙', label: 'pépites' },
      portal: 5e12,
      hat: '🤠',
      perk: { key: 'cost', per: 0.01, max: 0.2, label: 'Prix des bâtiments', minus: true },
      mechanic: { icon: '⛏️', label: 'Filons', detail: 'Toutes les 4 h, un filon apparaît. Creuse-le pour une grosse pépite.' },
      blurb: 'Ruée vers l’or, version poulailler.',
      buildings: ladder(
        [
          ['sieve', '🥘', 'Tamis à pépites'],
          ['camel', '🐪', 'Caravane de chameaux'],
          ['mine', '⛏️', 'Mine d’or'],
          ['gold-factory', '🏭', 'Fonderie'],
          ['oasis', '🌴', 'Oasis secrète'],
          ['sphinx', '🗿', 'Sphinx à œufs'],
        ],
        60,
        9,
        { id: 'gold-factory' },
      ),
    },
    {
      id: 'city',
      icon: '🏙️',
      label: 'La Cité Mécanique',
      currency: { icon: '⚙️', label: 'engrenages' },
      portal: 5e14,
      hat: '🦾',
      perk: { key: 'managed', per: 0.03, max: 0.6, label: 'Bâtiments à gérante' },
      mechanic: { icon: '🤖', label: 'Automates', tab: 'Robots', detail: 'Dès la première poule-robot, des automates achètent les bâtiments des mondes à ta place.' },
      blurb: 'Des poules-robots et des usines à perte de vue.',
      buildings: ladder(
        [
          ['gearbox', '🧰', 'Boîte à engrenages'],
          ['robot', '🤖', 'Poule-robot'],
          ['assembly', '🦿', 'Chaîne de montage'],
          ['mega-factory', '🏭', 'Méga-usine'],
          ['reactor', '⚛️', 'Réacteur à œufs'],
          ['ai', '🧠', 'Cerveau central'],
        ],
        500,
        27,
        { id: 'mega-factory' },
      ),
    },
    {
      id: 'nebula',
      icon: '🌌',
      label: 'La Nébuleuse',
      currency: { icon: '✨', label: 'poussières d’étoile' },
      portal: 5e16,
      hat: '🪐',
      perk: { key: 'feathers', per: 0.01, max: 0.25, label: 'Plumes d’or' },
      mechanic: { icon: '✨', label: 'Constellations', tab: 'Étoiles', detail: 'Achète des étoiles avec la poussière : des bonus pour toujours.' },
      blurb: 'Au-delà des étoiles, la poule devient légende.',
      buildings: ladder(
        [
          ['comet', '☄️', 'Comète à œufs'],
          ['ufo', '🛸', 'Soucoupe poulette'],
          ['star', '⭐', 'Étoile couveuse'],
          ['star-factory', '🏭', 'Forge stellaire'],
          ['quasar', '💫', 'Quasar'],
          ['big-egg', '🥚', 'Œuf cosmique'],
        ],
        4000,
        81,
        { id: 'star-factory' },
      ),
    },
    {
      id: 'dream',
      icon: '🌙',
      label: 'Le Pays des Songes',
      currency: { icon: '🫧', label: 'bulles de rêve' },
      portal: 1e25,
      /**
       * The last world is the hardest: dear portal, very dear buildings, very
       * steep prices, each building needs `chain` of the one before it, and
       * the city's automata do not buy here.
       */
      growth: 1.35,
      chain: 25,
      manual: true,
      hat: '🎩',
      perk: { key: 'golden', per: 0.03, max: 0.6, label: 'Œufs dorés' },
      mechanic: { icon: '💤', label: 'Rêves', detail: 'Plus tu es parti longtemps, plus le rêve rapporte : jusqu’à ×3 au retour.' },
      blurb: 'Là où dorment les poules, tout devient possible.',
      buildings: ladder(
        [
          ['cloud', '☁️', 'Nuage-oreiller'],
          ['unicorn', '🦄', 'Licorne pondeuse'],
          ['carousel', '🎠', 'Manège enchanté'],
          ['dream-factory', '🏭', 'Fabrique à rêves'],
          ['rainbow', '🌈', 'Arc-en-ciel'],
          ['moon', '🌙', 'Lune couveuse'],
        ],
        3.2e7,
        243,
        { id: 'dream-factory' },
      ),
    },
  ].map((world) => Object.freeze({ ...world, buildings: Object.freeze(world.buildings.map(Object.freeze)) })),
)

export const worldById = (id) => WORLDS.find((world) => world.id === id) ?? null

/**
 * What a bare tap lays in a world: 10 seconds of its first building, like on
 * the farm (a tap is worth 10 nests a second). Taps help to start, buildings
 * carry the world.
 */
export const WORLD_TAP_SECONDS = 10
export const worldScale = (world) => world.buildings[0].pps * WORLD_TAP_SECONDS

/** A world's level: one per power of ten it produced in all. Its perk grows with it. */
export const PERK_HINT = 'par puissance de dix produite dans le monde'

/* ---------- World mechanics ---------- */

/** Island tides: every `every` seconds, the sea is high for `high` seconds. */
export const TIDE = Object.freeze({ every: 3 * 3600, high: 20 * 60, factor: 3 })
/** Pole frost: this share of the pole's production freezes, up to `capHours` of production; broken, it pays `factor` times. */
export const FROST = Object.freeze({ share: 0.4, capHours: 2, factor: 2 })
/** Desert veins: one every `every` seconds; it pays `seconds` of the desert's production (at least `floor` × the first building) after `hits` taps. */
export const VEIN = Object.freeze({ every: 4 * 3600, seconds: 1800, floor: 25, hits: 25 })
/** City automata: they buy a world's building while it costs at most `share` of the currency in hand. */
export const AUTOMATA = Object.freeze({ share: 0.1, need: 'robot' })
/** Dreams: time away counts up to `factor` times in the dream world (reached after `hours`). */
export const DREAM = Object.freeze({ factor: 3, hours: 8 })

/** Nebula constellations: stars bought with stardust, each adds `per`; the whole constellation adds `full` more. */
export const CONSTELLATIONS = Object.freeze([
  { id: 'lyre', icon: '🎵', label: 'La Lyre', key: 'prod', per: 0.03, full: 0.15, detail: 'Production de la ferme' },
  { id: 'eagle', icon: '🦅', label: 'L’Aigle', key: 'tap', per: 0.06, full: 0.3, detail: 'Toucher' },
  { id: 'swan', icon: '🦢', label: 'Le Cygne', key: 'golden', per: 0.04, full: 0.2, detail: 'Œufs dorés' },
  { id: 'dragon', icon: '🐉', label: 'Le Dragon', key: 'offline', per: 0.01, full: 0.05, detail: 'Ponte hors ligne' },
])
export const STARS_PER = 5
/** Price of the n-th star bought (all constellations): STAR_BASE × STAR_GROWTH^n. */
export const STAR_BASE = 2e6
export const STAR_GROWTH = 5

/* ---------- Counters: world currency for the farm ---------- */

/**
 * Each world sells two things for the farm. Price: `seconds` of the world's
 * production (at least its second building's price), doubled at each buy of
 * the day; at most `max` a day.
 */
export const COUNTER = Object.freeze({
  island: [
    { id: 'boost-prod-2', icon: '🚀', label: 'Boost Ponte ×2', boost: 'prod-2', seconds: 1200, max: 4 },
    { id: 'boost-tap-5', icon: '👆', label: 'Boost Toucher ×5', boost: 'tap-5', seconds: 900, max: 4 },
  ],
  pole: [
    { id: 'grain', icon: '🌾', label: '50 grains', grain: 50, seconds: 1200, max: 5 },
    { id: 'boost-warp-1', icon: '⏩', label: 'Saut d’1 h', boost: 'warp-1', seconds: 2400, max: 3 },
  ],
  desert: [
    { id: 'tickets', icon: '🎟️', label: '2 tickets', tickets: 2, seconds: 1800, max: 4 },
    { id: 'fragments', icon: '🧩', label: '3 fragments', fragments: 3, seconds: 1800, max: 4 },
  ],
  city: [
    { id: 'boost-prod-3', icon: '🔥', label: 'Boost Ponte ×3', boost: 'prod-3', seconds: 1800, max: 3 },
    { id: 'eggs', icon: '🥚', label: '30 min de ponte', eggSeconds: 1800, seconds: 1800, max: 4 },
  ],
  nebula: [
    { id: 'boost-golden-3', icon: '✨', label: 'Boost Œufs dorés ×3', boost: 'golden-3', seconds: 1800, max: 3 },
    { id: 'relic', icon: '🔮', label: 'Une relique', relic: true, seconds: 7200, max: 1 },
  ],
  dream: [
    { id: 'boost-prod-10', icon: '💥', label: 'Boost Ponte ×10', boost: 'prod-10', seconds: 3600, max: 2 },
    { id: 'boost-warp-6', icon: '⏭️', label: 'Saut de 6 h', boost: 'warp-6', seconds: 7200, max: 1 },
  ],
})

/* ---------- Milestones of a world ---------- */

/**
 * What a world produced in all, times its scale (its first building's price
 * / 20), unlocks these steps once each.
 */
export const WORLD_STEPS = Object.freeze([
  { at: 1e5, icon: '🎟️', label: '3 tickets', tickets: 3 },
  { at: 1e8, icon: '🚀', label: '2 boosts Ponte ×3', boosts: { 'prod-3': 2 } },
  { at: 1e11, icon: '🧩', label: '10 fragments et un saut de 6 h', fragments: 10, boosts: { 'warp-6': 1 } },
  { at: 1e14, icon: '🏛️', label: 'Le monument du monde, pour ta ferme', monument: true },
])

/** Boss trophies: beating a world's boss at this level gives its trophy (a farm decoration), once. */
export const BOSS_TROPHY_LEVEL = 10
/** Every this many levels, a beaten world boss also leaves a relic. */
export const BOSS_RELIC_EVERY = 10

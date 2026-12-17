/**
 * Le Poulailler: a clicker next to the road. Tapping the big hen lays eggs;
 * buildings lay eggs on their own; special hens and upgrades multiply them.
 *
 * Eggs are their own currency. They reach tokens only through the egg market,
 * capped per day (MARKET_DAILY_CAP), so the clicker can never flood the game's
 * economy: balances, leagues, talents and the pass keep their meaning.
 * Special hens act on the coop only, never on tokens or on the road's odds.
 */

const t = (tokens) => tokens * 100

/** Buildings: each one lays `pps` eggs per second; the price grows ×COST_GROWTH per one owned. */
export const COST_GROWTH = 1.15
export const BUILDINGS = Object.freeze(
  [
    { id: 'nest', icon: '🪺', label: 'Nid douillet', cost: 15, pps: 0.1, mass: 0.02 },
    { id: 'straw', icon: '🌾', label: 'Botte de paille', cost: 50, pps: 0.4, mass: 0.015 },
    { id: 'perch', icon: '🪵', label: 'Perchoir', cost: 100, pps: 1, mass: 0.01 },
    { id: 'waterer', icon: '🚰', label: 'Abreuvoir', cost: 400, pps: 3, mass: 0.01 },
    { id: 'feeder', icon: '🥣', label: 'Mangeoire automatique', cost: 1100, pps: 8, mass: 0.01 },
    { id: 'shed', icon: '🛖', label: 'Cabane de jardin', cost: 4000, pps: 22 },
    { id: 'incubator', icon: '🔆', label: 'Couveuse', cost: 12000, pps: 47 },
    { id: 'orchard', icon: '🍎', label: 'Verger picoreur', cost: 40000, pps: 120 },
    { id: 'silo', icon: '🏭', label: 'Silo à grain', cost: 130000, pps: 260 },
    { id: 'mill', icon: '🌬️', label: 'Moulin à vent', cost: 450000, pps: 650 },
    { id: 'farm', icon: '🚜', label: 'Élevage industriel', cost: 1400000, pps: 1400 },
    { id: 'greenhouse', icon: '🌴', label: 'Serre tropicale', cost: 5000000, pps: 3500 },
    { id: 'rocket', icon: '🚀', label: 'Fusée à œufs', cost: 20000000, pps: 7800 },
    { id: 'lab', icon: '🧪', label: 'Labo à omelettes', cost: 75000000, pps: 20000 },
    { id: 'chocolate', icon: '🍫', label: 'Usine à œufs en chocolat', cost: 330000000, pps: 60000 },
    { id: 'cloud', icon: '☁️', label: 'Perchoir dans les nuages', cost: 1.5e9, pps: 180000 },
    { id: 'moon', icon: '🌕', label: 'Base lunaire', cost: 7e9, pps: 500000 },
    { id: 'pyramid', icon: '🔺', label: 'Pyramide de l’œuf', cost: 3.5e10, pps: 1.4e6 },
    { id: 'portal', icon: '🌀', label: 'Portail temporel', cost: 1.8e11, pps: 4e6 },
    { id: 'volcano', icon: '🌋', label: 'Volcan à œufs durs', cost: 1e12, pps: 1.2e7 },
    { id: 'dragon', icon: '🐉', label: 'Nid de dragon', cost: 6e12, pps: 3.5e7 },
    { id: 'galaxy', icon: '🌌', label: 'Galaxie poulette', cost: 4e13, pps: 1.1e8 },
    { id: 'blackhole', icon: '🕳️', label: 'Trou noir cocotte', cost: 3e14, pps: 3.5e8 },
    { id: 'multiverse', icon: '🪐', label: 'Multivers du poulet', cost: 2.5e15, pps: 1.2e9 },
    { id: 'origin', icon: '🐓', label: 'Poule originelle', cost: 2.5e16, pps: 4.5e9 },
].map((building) => Object.freeze(building)),
)

/**
 * Upgrades, bought once with eggs. `building` doubles one building's eggs
 * (needs `owned` of it); `tap` multiplies each tap; `tapPps` adds a share of
 * the production per second to each tap.
 */
export const COOP_UPGRADES = Object.freeze(
  [
    { id: 'tap-1', label: 'Doigts de fée', detail: 'Chaque toucher pond 2 fois plus', cost: 100, tap: 2 },
    { id: 'tap-2', label: 'Gants de fermier', detail: 'Chaque toucher pond 2 fois plus', cost: 5000, tap: 2 },
    { id: 'tap-3', label: 'Main verte', detail: 'Chaque toucher pond aussi 1 % de la production/s', cost: 50000, tapPps: 0.01 },
    { id: 'tap-4', label: 'Toucher magique', detail: 'Chaque toucher pond aussi 3 % de la production/s', cost: 5000000, tapPps: 0.03 },
    ...BUILDINGS.flatMap((building) => [
      { id: `${building.id}-1`, label: `${building.label} ×2`, detail: `Production des « ${building.label} » doublée`, cost: building.cost * 10, building: building.id, owned: 1 },
      { id: `${building.id}-2`, label: `${building.label} ×2 (bis)`, detail: `Encore doublée`, cost: building.cost * 50, building: building.id, owned: 10 },
      { id: `${building.id}-3`, label: `${building.label} ×2 (ter)`, detail: `Encore doublée`, cost: building.cost * 500, building: building.id, owned: 25 },
    ]),
  ].map((upgrade) => Object.freeze(upgrade)),
)

/** Rarities of special hens, with their chance when an egg hatches. */
export const HEN_RARITIES = Object.freeze([
  { id: 'common', label: 'Commune', chance: 0.6, color: '#9aa4b2' },
  { id: 'rare', label: 'Rare', chance: 0.28, color: '#3b82f6' },
  { id: 'epic', label: 'Épique', chance: 0.1, color: '#a855f7' },
  { id: 'legendary', label: 'Légendaire', chance: 0.02, color: '#f59e0b' },
])

/**
 * Special hens: three can be placed in the coop at a time. Bonuses (also:
 * worlds { id | all: share }, hatch, orders, calendar, rain, pack per hen
 * placed, settle (faster settling), feathers, trophies — shares):
 * tap / production / buildings ({ id: share }) / golden (golden egg more
 * often) / frenzy (seconds added) / offline (share kept while away) /
 * market (fewer eggs per token) / goldenTap (chance a tap is worth ×50).
 */
export const SPECIAL_HENS = Object.freeze(
  [
    { id: 'cocotte', icon: '🐔', label: 'Cocotte', rarity: 'common', bonus: { tap: 0.25 }, detail: '+25 % par toucher' },
    { id: 'poulette', icon: '🐣', label: 'Poulette', rarity: 'common', bonus: { buildings: { nest: 0.5, perch: 0.5 } }, detail: 'Nids et perchoirs +50 %' },
    { id: 'grisette', icon: '🪶', label: 'Grisette', rarity: 'common', bonus: { production: 0.05 }, detail: '+5 % de production' },
    { id: 'rousse', icon: '🦊', label: 'La Rousse', rarity: 'common', bonus: { golden: 0.15 }, detail: 'Œuf doré 15 % plus fréquent' },
    { id: 'mecanique', icon: '🤖', label: 'Poule Mécanique', rarity: 'rare', bonus: { buildings: { feeder: 0.3, incubator: 0.3 } }, detail: 'Mangeoires et couveuses +30 %' },
    { id: 'fermiere', icon: '👩‍🌾', label: 'Poule Fermière', rarity: 'rare', bonus: { production: 0.1 }, detail: '+10 % de production' },
    { id: 'pressee', icon: '⚡', label: 'Poule Pressée', rarity: 'rare', bonus: { frenzy: 8 }, detail: 'Frénésie +8 s' },
    { id: 'marchande', icon: '💼', label: 'Poule Marchande', rarity: 'rare', bonus: { market: 0.2 }, detail: 'Marché : 20 % d’œufs en moins par jeton' },
    { id: 'fantome', icon: '👻', label: 'Poule Fantôme', rarity: 'epic', bonus: { offline: 0.15 }, detail: 'Hors ligne : +15 % de la production' },
    { id: 'disco', icon: '🪩', label: 'Poule Disco', rarity: 'epic', bonus: { tap: 0.6 }, detail: '+60 % par toucher' },
    { id: 'savante', icon: '🎓', label: 'Poule Savante', rarity: 'epic', bonus: { production: 0.18 }, detail: '+18 % de production' },
    { id: 'doree', icon: '👑', label: 'Poule Dorée', rarity: 'legendary', bonus: { goldenTap: 0.01, production: 0.2 }, detail: '+20 % de production, 1 % de touchers en or (×20)' },
    // Added in the second batch: more ways to play.
    { id: 'picoreuse', icon: '🌱', label: 'Picoreuse', rarity: 'common', bonus: { buildings: { straw: 0.5, waterer: 0.5 } }, detail: 'Paille et abreuvoirs +50 %' },
    { id: 'bavarde', icon: '🗣️', label: 'La Bavarde', rarity: 'common', bonus: { orders: 0.25 }, detail: 'Commandes du fermier +25 % d’œufs' },
    { id: 'matinale', icon: '⏰', label: 'La Matinale', rarity: 'common', bonus: { calendar: 0.25 }, detail: 'Calendrier de la ferme +25 %' },
    { id: 'cabaniere', icon: '🛖', label: 'Cabanière', rarity: 'common', bonus: { buildings: { shed: 0.4, feeder: 0.4 } }, detail: 'Cabanes et mangeoires +40 %' },
    { id: 'rondelette', icon: '🍞', label: 'Rondelette', rarity: 'common', bonus: { tap: 0.15, production: 0.02 }, detail: '+15 % par toucher, +2 % de production' },
    { id: 'plongeuse', icon: '🤿', label: 'Plongeuse', rarity: 'rare', bonus: { worlds: { island: 0.25 } }, detail: 'Île aux Coquillages +25 %' },
    { id: 'skieuse', icon: '⛷️', label: 'Skieuse', rarity: 'rare', bonus: { worlds: { pole: 0.25 } }, detail: 'Pôle Plumé +25 %' },
    { id: 'jardiniere', icon: '🧺', label: 'Jardinière', rarity: 'rare', bonus: { buildings: { orchard: 0.3, greenhouse: 0.3 } }, detail: 'Vergers et serres +30 %' },
    { id: 'meuniere', icon: '🌬️', label: 'Meunière', rarity: 'rare', bonus: { buildings: { mill: 0.3, silo: 0.3 } }, detail: 'Moulins et silos +30 %' },
    { id: 'mere', icon: '🪺', label: 'Mère Couveuse', rarity: 'rare', bonus: { hatch: 0.15 }, detail: 'Éclosions 15 % moins chères' },
    { id: 'pluie', icon: '🌧️', label: 'Faiseuse de pluie', rarity: 'rare', bonus: { rain: 0.4 }, detail: 'Pluie d’œufs dorés +40 %' },
    { id: 'chercheuse', icon: '🤠', label: 'Chercheuse d’or', rarity: 'epic', bonus: { worlds: { desert: 0.25 } }, detail: 'Désert d’Or +25 %' },
    { id: 'ingenieuse', icon: '🔧', label: 'Ingénieuse', rarity: 'epic', bonus: { worlds: { city: 0.25 } }, detail: 'Cité Mécanique +25 %' },
    { id: 'astronome', icon: '🔭', label: 'Astronome', rarity: 'epic', bonus: { worlds: { nebula: 0.25 } }, detail: 'Nébuleuse +25 %' },
    { id: 'meneuse', icon: '📣', label: 'Meneuse', rarity: 'epic', bonus: { pack: 0.03 }, detail: '+3 % de production par poule installée' },
    { id: 'demenageuse', icon: '📦', label: 'Déménageuse', rarity: 'epic', bonus: { settle: 0.5 }, detail: 'Les poules s’installent 2× plus vite après un déménagement' },
    { id: 'phenix', icon: '🔥', label: 'Phénix', rarity: 'legendary', bonus: { feathers: 0.25 }, detail: 'Plumes d’or 25 % plus efficaces' },
    { id: 'licorne', icon: '🦄', label: 'Licorne', rarity: 'legendary', bonus: { trophies: 0.5 }, detail: 'Trophées 50 % plus efficaces' },
    { id: 'reine', icon: '🐝', label: 'Reine des mondes', rarity: 'legendary', bonus: { worlds: { all: 0.15 } }, detail: 'Tous les mondes +15 %' },
    { id: 'oracle', icon: '🔮', label: 'Oracle', rarity: 'legendary', bonus: { golden: 0.3, frenzy: 5, rain: 0.2 }, detail: 'Œuf doré +30 % fréquent, frénésie +5 s, pluie +20 %' },
    // Night hens: hatched or won only at night (20 h – 8 h, the player's time).
    { id: 'chouette', icon: '🦉', label: 'Chouette', rarity: 'rare', night: true, bonus: { offline: 0.15 }, detail: 'Hors ligne : +15 % de la production' },
    { id: 'chauvepoule', icon: '🦇', label: 'Chauve-poule', rarity: 'rare', night: true, bonus: { tap: 0.3 }, detail: '+30 % par toucher' },
    { id: 'lune', icon: '🌙', label: 'Poule de Lune', rarity: 'epic', night: true, bonus: { production: 0.12, golden: 0.15 }, detail: '+12 % de production, œuf doré 15 % plus fréquent' },
    { id: 'neige', icon: '☃️', label: 'Poule des Neiges', rarity: 'epic', event: 'noel', bonus: { production: 0.15, golden: 0.25 }, detail: '+15 % de production, œuf doré 25 % plus fréquent' },
    // Christmas finale (config/christmas.js): never hatched, only won or given.
    { id: 'renne', icon: '🦌', label: 'Poule-Renne', rarity: 'legendary', event: 'noel-finale', bonus: { production: 0.2, offline: 0.1 }, detail: '+20 % de production, +10 % hors ligne' },
    { id: 'lutine', icon: '🧝', label: 'Poule Lutine', rarity: 'rare', event: 'noel-gift', bonus: { tap: 0.15, golden: 0.1 }, detail: '+15 % par toucher, œuf doré 10 % plus fréquent' },
    // The Legend's hen (config/legend.js): never hatched, only earned by finishing every trophy.
    { id: 'primordiale', icon: '🥚', label: 'Poule Primordiale', rarity: 'legendary', event: 'legend', bonus: { production: 0.5, golden: 0.3 }, detail: '+50 % de production, œuf doré 30 % plus fréquent' },
    // L'Apothéose (config/apotheosis.js): every platinum trophy. Given at its top level.
    { id: 'platine', icon: '💠', label: 'Poule de Platine', rarity: 'legendary', event: 'apex', bonus: { production: 1, golden: 0.5, tap: 0.5 }, detail: '+100 % de production, œuf doré 50 % plus fréquent, +50 % par toucher' },
  ].map((hen) => Object.freeze(hen)),
)

export const HEN_SLOTS = 3
/** A duplicate hen levels up the one owned (up to HEN_MAX_LEVEL); each level adds half the base bonus. */
export const HEN_MAX_LEVEL = 5
export const HEN_LEVEL_STEP = 0.25

/**
 * The coop starts bare: only the hen to tap. Each part shows up once the
 * eggs laid in all moves reach its threshold, so a new player learns one
 * thing at a time. Buildings show up one by one (see BUILDING_REVEAL).
 */
export const UNLOCKS = Object.freeze({
  upgrades: 50,
  trophies: 500,
  golden: 3000,
  hens: 25000,
  market: 200000,
  skins: 2e6,
  prestige: 2e8,
})
/** A building shows up once the eggs in hand reach this share of its price (and stays). */
export const BUILDING_REVEAL = 0.5

/** Owning this many of one building doubles its eggs, for each step reached. */
export const MILESTONES = Object.freeze([50, 100, 200, 400])
/**
 * Mass effect: the small buildings (those with `mass`) lay `mass` more per
 * one owned beyond MASS_FROM, so a big flock of them stays worth it.
 */
export const MASS_FROM = 25
/** A building's level: one more per milestone reached, each with its look. */
export const BUILDING_TIERS = Object.freeze([
  { label: 'Bois', color: '#a0703c' },
  { label: 'Bronze', color: '#cd7f32' },
  { label: 'Argent', color: '#c0c7d0' },
  { label: 'Or', color: '#ffc21a' },
  { label: 'Diamant', color: '#7fe3ff' },
])

/** Each trophy adds this share to production; trophies stay through moves. */
export const TROPHY_BONUS = 0.02
const fmt = (n) => (n >= 1e9 ? `${n / 1e9} Md` : n >= 1e6 ? `${n / 1e6} M` : n.toLocaleString('fr-FR'))
export const TROPHIES = Object.freeze(
  [
    ...[
      [1e3, 'Premier panier'],
      [1e5, 'Omelette géante'],
      [1e7, 'Marché de gros'],
      [1e9, 'Empire de l’œuf'],
      [1e11, 'Œuf cosmique'],
      [1e13, 'Big Bang de l’œuf'],
    ].map(([n, label]) => ({ id: `eggs-${n}`, icon: '🥚', label, detail: `${fmt(n)} œufs pondus en tout`, stat: 'lifetime', at: n })),
    ...[
      [100, 'Doigt agile'],
      [1000, 'Tendinite'],
      [10000, 'Pianiste'],
      [50000, 'Marteau-piqueur'],
    ].map(([n, label]) => ({ id: `taps-${n}`, icon: '👆', label, detail: `${fmt(n)} touchers`, stat: 'taps', at: n })),
    ...BUILDINGS.flatMap((b) =>
      [10, 50, 100].map((n) => ({ id: `${b.id}-${n}`, icon: b.icon, label: `${b.label} ×${n}`, detail: `Posséder ${n} « ${b.label} »`, stat: `building:${b.id}`, at: n })),
    ),
    ...[
      [3, 'Basse-cour'],
      [6, 'Collectionneur'],
      [12, 'Grande basse-cour'],
      [24, 'Éleveuse de renom'],
      [32, 'Toutes les poules !'],
    ].map(([n, label]) => ({ id: `hens-${n}`, icon: '🐔', label, detail: `${n} poules spéciales`, stat: 'hens', at: n })),
    { id: 'hen-max', icon: '⭐', label: 'Poule étoilée', detail: `Une poule au niveau ${5}`, stat: 'henMax', at: 1 },
    ...[
      [1, 'Ruée vers l’or'],
      [10, 'Chasseur d’or'],
      [50, 'Midas'],
    ].map(([n, label]) => ({ id: `golden-${n}`, icon: '🌟', label, detail: `${n} œufs dorés attrapés`, stat: 'golden', at: n })),
    ...[
      [1, 'Passe-muraille'],
      [2, 'Globe-trotteuse'],
      [3, 'Exploratrice'],
      [4, 'Cosmopoule'],
      [5, 'Maîtresse des mondes'],
    ].map(([n, label]) => ({ id: `worlds-${n}`, icon: '🌀', label, detail: `${n} monde${n > 1 ? 's' : ''} ouvert${n > 1 ? 's' : ''}`, stat: 'worlds', at: n })),
    ...[
      [1, 'Nouveau départ'],
      [5, 'Nomade'],
      [20, 'Éternel retour'],
    ].map(([n, label]) => ({ id: `moves-${n}`, icon: '🚚', label, detail: `${n} déménagement${n > 1 ? 's' : ''}`, stat: 'moves', at: n })),
  ].map((trophy) => Object.freeze(trophy)),
)

/**
 * Prestige: « Déménager » resets eggs, buildings and upgrades for golden
 * feathers (hens, skins and trophies stay). Feathers earned in all are
 * floor(sqrt(lifetime / FEATHER_BASE)); each one adds FEATHER_BONUS to
 * production, and they are also spent on permanent perks (spending keeps the bonus).
 * Feathers never change the egg market's daily cap.
 */
/**
 * After a move the special hens settle in: their bonuses (and the hen
 * collections') start at 0 and come back as the new coop lays eggs, in full
 * once it has laid SETTLE_SHARE of what the last coop laid.
 */
export const SETTLE_SHARE = 0.1

export const FEATHER_BASE = 1e9
export const FEATHER_BONUS = 0.03
export const PERKS = Object.freeze(
  [
    { id: 'nest-memory', icon: '🧠', label: 'Mémoire du nid', detail: 'Chaque déménagement commence avec 10 nids et 5 perchoirs', cost: 1 },
    { id: 'golden-eye', icon: '👁️', label: 'Œil de lynx', detail: 'Œuf doré 50 % plus fréquent', cost: 3 },
    { id: 'gold-fingers', icon: '🫳', label: 'Doigts d’or', detail: 'Chaque toucher pond 3 fois plus', cost: 5 },
    { id: 'light-sleep', icon: '😴', label: 'Sommeil léger', detail: 'Hors ligne : jusqu’à 18 h et +10 % de production', cost: 8 },
    { id: 'cheap-hatch', icon: '🐣', label: 'Couveuse bénie', detail: 'Éclosions 30 % moins chères', cost: 12 },
    { id: 'fourth-slot', icon: '🏠', label: 'Grand perchoir', detail: 'Une 4ᵉ place pour une poule spéciale', cost: 20 },
    { id: 'haggler', icon: '🤝', label: 'Marchandeur', detail: 'Marché : 25 % d’œufs en moins par jeton', cost: 30 },
    { id: 'long-frenzy', icon: '🔥', label: 'Frénésie durable', detail: 'Frénésie +15 s', cost: 50 },
    // Second and third ranks: each needs the one before.
    { id: 'golden-eye-2', icon: '👁️', label: 'Œil de lynx II', detail: 'Œuf doré 2 fois plus fréquent (au lieu de +50 %)', cost: 60, requires: 'golden-eye' },
    { id: 'gold-fingers-2', icon: '🫳', label: 'Doigts d’or II', detail: 'Chaque toucher pond 5 fois plus', cost: 80, requires: 'gold-fingers' },
    { id: 'light-sleep-2', icon: '😴', label: 'Sommeil léger II', detail: 'Hors ligne : jusqu’à 24 h et +20 % de production', cost: 100, requires: 'light-sleep' },
    { id: 'cheap-hatch-2', icon: '🐣', label: 'Couveuse bénie II', detail: 'Éclosions 50 % moins chères', cost: 120, requires: 'cheap-hatch' },
    { id: 'long-frenzy-2', icon: '🔥', label: 'Frénésie durable II', detail: 'Frénésie +30 s', cost: 150, requires: 'long-frenzy' },
    { id: 'nest-memory-2', icon: '🧠', label: 'Mémoire du domaine', detail: 'Chaque déménagement garde 10 % de chaque bâtiment', cost: 200, requires: 'nest-memory' },
    { id: 'gold-fingers-3', icon: '🫳', label: 'Doigts d’or III', detail: 'Chaque toucher pond 8 fois plus', cost: 250, requires: 'gold-fingers-2' },
    { id: 'fifth-slot', icon: '🏡', label: 'Perchoir royal', detail: 'Une 5ᵉ place pour une poule spéciale', cost: 300, requires: 'fourth-slot' },
    // New perks.
    { id: 'twin-hatch', icon: '🐥', label: 'Couvée jumelle', detail: '10 % de chances qu’une éclosion donne deux poules', cost: 75 },
    { id: 'rolling-egg', icon: '🥚', label: 'Œuf qui roule', detail: 'L’œuf doré reste 2 fois plus longtemps', cost: 90 },
    { id: 'traveler', icon: '🧭', label: 'Grand voyageur', detail: 'Une 4ᵉ expédition, et des expéditions 25 % plus courtes', cost: 120 },
    { id: 'warrior-heart', icon: '⚔️', label: 'Cœur de guerrière', detail: '+1 essai par boss et par jour', cost: 150 },
    { id: 'soft-fusion', icon: '🔗', label: 'Fusion douce', detail: 'Fusionner demande 2 doublons au lieu de 3', cost: 200 },
    { id: 'eternal-feeder', icon: '🌾', label: 'Mangeoire éternelle', detail: 'Nourries 2 fois plus longtemps', cost: 250 },
  ].map((perk) => Object.freeze(perk)),
)

/** Skins of the big hen (CSS look) and backdrops of the coop, bought with eggs. */
export const COOP_SKINS = Object.freeze(
  [
    { id: 'classic', kind: 'hen', label: 'Classique', cost: 0 },
    { id: 'ninja', kind: 'hen', label: 'Poule ninja', cost: 50000, accessory: '🥷' },
    { id: 'zombie', kind: 'hen', label: 'Poule zombie', cost: 500000, accessory: '🧟' },
    { id: 'space', kind: 'hen', label: 'Poule de l’espace', cost: 5000000, accessory: '👨‍🚀' },
    { id: 'gold', kind: 'hen', label: 'Poule en or massif', cost: 100000000, accessory: '✨' },
    { id: 'farm', kind: 'decor', label: 'La ferme', cost: 0 },
    { id: 'barn-night', kind: 'decor', label: 'Grange de nuit', cost: 200000 },
    { id: 'station', kind: 'decor', label: 'Station spatiale', cost: 20000000 },
    { id: 'snow', kind: 'decor', label: 'Ferme enneigée', cost: 1000, event: 'noel' },
    { id: 'golden-farm', kind: 'decor', label: 'Ferme dorée', cost: null, season: true },
    { id: 'village', kind: 'decor', label: 'Village de Noël', cost: null, season: true },
    { id: 'cosmos', kind: 'decor', label: 'Ferme céleste', cost: null, season: true },
    // La pilule (config/matrix.js): the blue pill's salon, the wand's Matrix.
    { id: 'salon', kind: 'decor', label: 'Salon de la Première Poule', cost: null, season: true },
    { id: 'matrix', kind: 'decor', label: 'La Matrice', cost: null, season: true },
    // Bought with golden feathers only (config/feathers.js).
    { id: 'peacock', kind: 'hen', label: 'Poule paon', cost: null, feathers: 60, accessory: '🦚' },
    { id: 'viking', kind: 'hen', label: 'Poule viking', cost: null, feathers: 120, accessory: '🪓' },
    { id: 'witch', kind: 'hen', label: 'Poule sorcière', cost: null, feathers: 200, accessory: '🧙' },
    { id: 'zen', kind: 'decor', label: 'Ferme japonaise', cost: null, feathers: 100 },
    { id: 'mill', kind: 'decor', label: 'Moulin hollandais', cost: null, feathers: 150 },
    { id: 'ocean', kind: 'decor', label: 'Ferme sous la mer', cost: null, feathers: 300 },
  ].map((skin) => Object.freeze(skin)),
)

/** A rare egg drops on a tap with this chance; it hatches a special hen. */
export const RARE_EGG_CHANCE = 1 / 500
/** The incubator sells an egg to hatch for this many seconds of production (at least the floor). */
export const HATCH_SECONDS = 900
/** Each level of special hen owned makes the incubator this much dearer. */
export const HATCH_GROWTH = 0.12
export const HATCH_FLOOR = 2000
/** A hen already at its top level gives this many seconds of production instead. */
export const DUPLICATE_SECONDS = 300

/** The golden egg: crosses the screen every so often; caught, it gives one of these. */
export const GOLDEN_EVERY = Object.freeze({ min: 120, max: 300 })
export const GOLDEN_STAYS = 8
export const FRENZY_MULTIPLIER = 3
export const FRENZY_SECONDS = 20
export const RAIN_SECONDS = 180
export const GOLDEN_REWARDS = Object.freeze([
  { id: 'frenzy', weight: 0.5 },
  { id: 'rain', weight: 0.46 },
  { id: 'hen', weight: 0.04 },
])

/** While the game is closed the coop lays this share of its production, for at most OFFLINE_CAP seconds. */
export const OFFLINE_SHARE = 0.25
export const OFFLINE_CAP = 12 * 3600
/** Gaps shorter than this count as played (the game ticks while open). */
export const ONLINE_GAP = 90

/** The egg market: eggs to tokens, at most this many tokens a day (UTC). */
export const MARKET_DAILY_CAP = t(800)
/** A token costs this many seconds of production (at least the floor), so the market scales with the coop. */
export const MARKET_SECONDS_PER_TOKEN = 36
export const MARKET_FLOOR = 100

/** Most taps one call may count (the screen sends taps in small batches). */
export const MAX_TAPS_PER_CALL = 200

/* ---------- Coming back every day ---------- */

/**
 * Orders of the farmer: three a day (UTC), the same kinds for everyone that
 * day. Goals scale with the coop. Each pays eggs; all three add an
 * incubator ticket (a free hatch).
 */
export const ORDERS_PER_DAY = 3
export const ORDER_KINDS = Object.freeze([
  { id: 'eggs', label: (goal) => `Pondre ${goal} œufs`, stat: 'lifetime', seconds: 1800, floor: 1000 },
  { id: 'taps', label: (goal) => `Toucher la poule ${goal} fois`, stat: 'taps', goal: 400 },
  { id: 'golden', label: (goal) => `Attraper ${goal} œufs dorés`, stat: 'golden', goal: 2, needs: 'golden' },
  { id: 'hatch', label: (goal) => `Faire éclore ${goal} œufs`, stat: 'hatched', goal: 2, needs: 'hens' },
  { id: 'buy', label: (goal) => `Acheter ${goal} bâtiments`, stat: 'bought', goal: 30 },
])
/** An order pays this many seconds of production (at least the floor). */
export const ORDER_REWARD_SECONDS = 900
export const ORDER_REWARD_FLOOR = 500

/** The farm calendar: come back each day; day 7 is the big one, then it starts over. */
export const CALENDAR = Object.freeze([
  { day: 1, seconds: 300 },
  { day: 2, seconds: 600 },
  { day: 3, seconds: 900, tickets: 1 },
  { day: 4, seconds: 1200 },
  { day: 5, seconds: 1500 },
  { day: 6, seconds: 1800 },
  { day: 7, seconds: 3600, tickets: 2 },
])
export const CALENDAR_FLOOR = 300

/** Every hen of a rarity collected adds this share to production (event hens aside). */
export const COLLECTION_BONUS = Object.freeze({ common: 0.03, rare: 0.05, epic: 0.08, legendary: 0.12 })

/** Family goal: the eggs laid this week by the family's members; each step pays tickets once a week. */
export const FAMILY_TIERS = Object.freeze([
  { label: 'Bronze', eggs: 1e6, tickets: 1 },
  { label: 'Argent', eggs: 1e8, tickets: 1 },
  { label: 'Or', eggs: 1e10, tickets: 2 },
  { label: 'Platine', eggs: 1e12, tickets: 2 },
  { label: 'Diamant', eggs: 1e14, tickets: 3 },
])

/** Winning a road round at this multiplier or more charges the coop's frenzy (outside challenge, tournament, duel). */
export const BOOST_MULTIPLIER = 3
export const BOOST_SECONDS = 20
export const BOOST_CAP = 120

/** Limited events: their hen and decor can only be won (or bought) between these days (UTC, inclusive). */
export const COOP_EVENTS = Object.freeze([
  { id: 'noel', label: 'Noël à la ferme', from: '2026-12-01', to: '2026-12-31', hen: 'neige', decor: 'snow' },
])

/* ---------- The road and the coop feed each other ---------- */

/** Grain earned per lane crossed on the road (outside challenge, tournament, duel), by mode; doubled when cashed out. */
export const GRAIN_PER_LANE = Object.freeze({ easy: 1, medium: 1.5, hard: 2, hardcore: 3, night: 2, mystery: 1.5 })
/** Feeding the hens: this much grain doubles production (farm and worlds) for FED_MINUTES, up to FED_CAP_HOURS ahead. */
export const FEED_COST = 50
export const FED_MULTIPLIER = 2
export const FED_MINUTES = 15
export const FED_CAP_HOURS = 4

/** Omelettes: cooked from eggs in the coop, each gives the next road round this XP bonus. */
export const OMELETTE_XP = 0.5
export const OMELETTE_MAX = 10
export const OMELETTE_SECONDS = 1200
export const OMELETTE_FLOOR = 1000
/** Each coop trophy gives this XP bonus on the road, up to the cap. */
export const TROPHY_XP = 0.005
export const TROPHY_XP_CAP = 0.25

/* ---------- Adventures ---------- */

/** Expeditions: a special hen leaves for a place (the farm or a world); while away it gives no bonus. */
export const EXPEDITIONS = Object.freeze([
  { id: 'short', label: '1 h', hours: 1, tickets: 0, fragments: 0 },
  { id: 'mid', label: '4 h', hours: 4, tickets: 1, fragments: 0 },
  { id: 'long', label: '8 h', hours: 8, tickets: 2, fragments: 1 },
])
export const MAX_EXPEDITIONS = 3
/** An expedition brings back this share of the place's production over its length (more with the hen's level). */
export const EXPEDITION_SHARE = 0.5
/** Fragments of hen: this many hatch a sure epic or legendary hen. */
export const FRAGMENTS_FOR_EGG = 5
export const FRAGMENT_LEGENDARY = 0.2

/** Bosses: one per place, a fight of BOSS_SECONDS of taps; beaten, it comes back one level stronger. */
export const BOSSES = Object.freeze({
  farm: { icon: '🦊', label: 'Renard géant' },
  island: { icon: '🦀', label: 'Crabe géant' },
  pole: { icon: '🦣', label: 'Mammouth des neiges' },
  desert: { icon: '🦂', label: 'Scorpion d’or' },
  city: { icon: '🤖', label: 'Méga-robot' },
  nebula: { icon: '👾', label: 'Envahisseur cosmique' },
  dream: { icon: '🐉', label: 'Dragon des songes' },
})
export const BOSS_SECONDS = 60
export const BOSS_TRIES = 3
export const BOSS_BASE_HP = 300
export const BOSS_GROWTH = 1.12
/** A boss beaten pays this many seconds of the place's production; every 5th level, a ticket too. */
export const BOSS_REWARD_SECONDS = 900

/** Fusion: a hen at the top level plus this many duplicates becomes a starred hen. */
export const STAR_DUPES = 3
export const STAR_LEVEL = 6
export const STAR_SCALE = 2.5

/** Night (the player's time): night hens can come, and the time away from a night pays more. */
export const NIGHT_FROM = 20
export const NIGHT_TO = 8
export const NIGHT_OFFLINE = 0.15
export const NIGHT_HEN_CHANCE = 0.15
export const isNightHour = (hour) => hour >= NIGHT_FROM || hour < NIGHT_TO

/** Things lying on the road (normal rounds only): never tokens, so the game's payout stays the same. */
export const PICKUP_CHANCE = 0.6
export const PICKUPS = Object.freeze([
  { id: 'grain', icon: '🌾', label: 'Sac de grain', weight: 0.5, grain: 15 },
  { id: 'eggs', icon: '🥚', label: 'Panier d’œufs', weight: 0.3, seconds: 120 },
  { id: 'xp', icon: '⭐', label: 'Étoile', weight: 0.2, xp: 10 },
])

/* ---------- With the others ---------- */

/** Coop season: eggs laid in the month (UTC); the top 10 of a month win its exclusive decor. */
export const SEASON_TOP = 10
export const SEASON_DECOR = 'golden-farm'

/** Boss board of the day: a place's best fight today counts up to 100 points, a boss beaten 50 more. */
export const BOSS_WIN_POINTS = 50

/**
 * Family event: the first weekend (Saturday and Sunday, UTC) of each month.
 * Eggs laid then by family members add up: the families' total fills a
 * shared gauge, and the best families win tickets.
 */
export const FAMILY_EVENT_GOAL = 1e15
export const FAMILY_EVENT_PODIUM = Object.freeze([10, 6, 4])
export const FAMILY_EVENT_GAUGE = Object.freeze({ tickets: 5, fragments: 1 })

/** Trades between members of a family: open offers a player may have at once. */
export const MAX_OPEN_TRADES = 5

/**
 * Sets of hens (like decks): the hens on the perch saved under a name, to
 * swap in one tap. SET_SITUATIONS also pick the best hens owned for a need
 * by weighing their bonuses.
 */
export const MAX_SETS = 6
export const SET_NAME_MAX = 20
export const SET_SITUATIONS = Object.freeze([
  { id: 'prod', icon: '🏭', label: 'Production', weights: { production: 1, buildings: 0.5, settle: 0.2 } },
  { id: 'night', icon: '🌙', label: 'Nuit / absence', weights: { offline: 1.5, production: 0.5 } },
  { id: 'golden', icon: '✨', label: 'Chasse dorée', weights: { golden: 1, goldenTap: 1, rain: 0.8, frenzy: 0.02 } },
  { id: 'tap', icon: '👆', label: 'Toucher et boss', weights: { tap: 1, goldenTap: 0.5 } },
  { id: 'worlds', icon: '🌍', label: 'Mondes', weights: { worlds: 1, production: 0.3 } },
  { id: 'hatch', icon: '🐣', label: 'Couveuse', weights: { hatch: 1, pack: 0.5, market: 0.3 } },
])

/**
 * Hen duos: two hens on the perch together give a hidden bonus on top of
 * their own (same keys as a hen's `bonus`). Found by trying; once found,
 * a duo shows in the album.
 */
export const HEN_DUOS = Object.freeze([
  { id: 'gold-fever', icon: '🔥', label: 'Fièvre de l’or', hens: ['rousse', 'doree'], bonus: { golden: 0.3, goldenTap: 0.01 }, detail: 'Œufs dorés +30 %, +1 % de touchers en or' },
  { id: 'dance-floor', icon: '🕺', label: 'Piste de danse', hens: ['cocotte', 'disco'], bonus: { tap: 0.5 }, detail: '+50 % par toucher' },
  { id: 'farmyard', icon: '🌾', label: 'Basse-cour au complet', hens: ['poulette', 'picoreuse'], bonus: { buildings: { nest: 0.5, straw: 0.5, perch: 0.5, waterer: 0.5 } }, detail: 'Nids, paille, perchoirs et abreuvoirs +50 %' },
  { id: 'family-farm', icon: '🏡', label: 'Ferme familiale', hens: ['fermiere', 'grisette'], bonus: { production: 0.1 }, detail: '+10 % de production' },
  { id: 'storm', icon: '⛈️', label: 'Tempête', hens: ['pressee', 'pluie'], bonus: { frenzy: 10, rain: 0.3 }, detail: 'Frénésie +10 s, pluie +30 %' },
  { id: 'all-nighter', icon: '🌙', label: 'Nuit blanche', hens: ['fantome', 'matinale'], bonus: { offline: 0.15 }, detail: '+15 % de ponte hors ligne' },
  { id: 'model-factory', icon: '⚙️', label: 'Usine modèle', hens: ['mecanique', 'meuniere'], bonus: { buildings: { feeder: 0.3, incubator: 0.3, mill: 0.3, silo: 0.3 } }, detail: 'Mangeoires, couveuses, moulins et silos +30 %' },
  { id: 'stargazers', icon: '🌠', label: 'Tête dans les étoiles', hens: ['savante', 'astronome'], bonus: { production: 0.15 }, detail: '+15 % de production' },
  { id: 'gossip', icon: '🛒', label: 'Commères du marché', hens: ['marchande', 'bavarde'], bonus: { market: 0.2, orders: 0.2 }, detail: 'Marché +20 %, commandes +20 %' },
  { id: 'great-split', icon: '🌊', label: 'Grand écart', hens: ['plongeuse', 'skieuse'], bonus: { worlds: { all: 0.1 } }, detail: 'Tous les mondes +10 %' },
  { id: 'myths', icon: '🌈', label: 'Créatures de légende', hens: ['phenix', 'licorne'], bonus: { production: 0.25 }, detail: '+25 % de production' },
  { id: 'cozy-move', icon: '🧸', label: 'Nid tout neuf', hens: ['mere', 'demenageuse'], bonus: { hatch: 0.1, production: 0.05 }, detail: 'Couveuse 10 % moins chère, +5 % de production' },
])

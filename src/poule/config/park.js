/**
 * Le Poule Park: the coop's late game. Hens from before history (dino hens)
 * are dug up as DNA, hatched in the incubator, crossed into hybrids, shown
 * in enclosures to visitors who pay, and sent to fight in the arena.
 * It opens once the coop has laid PARK_UNLOCK eggs in all; it stays through moves.
 */

/** Eggs laid in all (lifetime) to open the park. */
export const PARK_UNLOCK = 1e24

/* ---------- Species ---------- */

/**
 * Rarities: how often digs find their DNA (and how much more: `haul`), the DNA a hatch takes, the
 * incubation time and what one creature brings in visitors (appeal).
 */
export const RARITIES = Object.freeze({
  common: { label: 'Commune', color: '#9aa3b5', find: 0.6, dna: 10, haul: 1, minutes: 10, appeal: 1 },
  rare: { label: 'Rare', color: '#3d8bff', find: 0.28, dna: 20, haul: 1.5, minutes: 30, appeal: 3 },
  epic: { label: 'Épique', color: '#a259ff', find: 0.1, dna: 30, haul: 2.5, minutes: 120, appeal: 8 },
  legendary: { label: 'Légendaire', color: '#ffb020', find: 0.02, dna: 45, haul: 4, minutes: 360, appeal: 20 },
  hybrid: { label: 'Hybride', color: '#ff4f8b', find: 0, dna: 0, haul: 0, minutes: 480, appeal: 45 },
})

/**
 * `hp`, `atk`, `spd`: level 1 stats. `habitat`: the enclosure's ground.
 * `skill`: what it does in a fight (see SKILLS). Hybrids have `parents`.
 */
export const SPECIES = Object.freeze(
  [
    { id: 'dodo', icon: '🦤', label: 'Dodo-poule', rarity: 'common', habitat: 'meadow', hp: 60, atk: 8, spd: 5, skill: 'tough', blurb: 'Un peu lente, très solide, toujours contente.' },
    { id: 'velo', icon: '🦎', label: 'Vélocipoule', rarity: 'common', habitat: 'jungle', hp: 45, atk: 12, spd: 9, skill: 'swift', blurb: 'Elle court plus vite que son ombre.' },
    { id: 'coq', icon: '🐓', label: 'Coq des cavernes', rarity: 'common', habitat: 'meadow', hp: 55, atk: 10, spd: 7, skill: 'cry', blurb: 'Il chantait déjà avant le premier matin.' },
    { id: 'tricera', icon: '🦏', label: 'Tricératopoule', rarity: 'rare', habitat: 'meadow', hp: 90, atk: 11, spd: 4, skill: 'charge', blurb: 'Trois cornes, un caractère de cochon.' },
    { id: 'ankylo', icon: '🐢', label: 'Ankylopoule', rarity: 'rare', habitat: 'desert', hp: 110, atk: 7, spd: 3, skill: 'shell', blurb: 'Une carapace et une queue-massue.' },
    { id: 'ptero', icon: '🦅', label: 'Ptéropoule', rarity: 'rare', habitat: 'cliff', hp: 50, atk: 13, spd: 11, skill: 'fly', blurb: 'Elle plane au-dessus du parc.' },
    { id: 'sarco', icon: '🐊', label: 'Sarcopoule', rarity: 'rare', habitat: 'lagoon', hp: 85, atk: 13, spd: 5, skill: 'bite', blurb: 'Des dents partout, même dans le bec.' },
    { id: 'stego', icon: '🦔', label: 'Stégopoule', rarity: 'epic', habitat: 'jungle', hp: 105, atk: 14, spd: 5, skill: 'spikes', blurb: 'Qui s’y frotte s’y pique.' },
    { id: 'brachio', icon: '🦕', label: 'Brachiopoule', rarity: 'epic', habitat: 'jungle', hp: 160, atk: 10, spd: 3, skill: 'tough', blurb: 'Son cou dépasse les nuages.' },
    { id: 'mosa', icon: '🐋', label: 'Mosapoule', rarity: 'epic', habitat: 'lagoon', hp: 130, atk: 15, spd: 6, skill: 'wave', blurb: 'La reine des lagons préhistoriques.' },
    { id: 'rex', icon: '🦖', label: 'Poulosaure Rex', rarity: 'legendary', habitat: 'jungle', hp: 140, atk: 21, spd: 6, skill: 'rage', blurb: 'La star du parc. Les visiteurs crient (de joie).' },
    { id: 'dragon', icon: '🐉', label: 'Dragopoule', rarity: 'legendary', habitat: 'cliff', hp: 125, atk: 19, spd: 10, skill: 'fire', blurb: 'On dit qu’elle couve dans un volcan.' },
    // Hybrids: crossed in the lab from two species.
    { id: 'archeo', icon: '🦚', label: 'Archéopoule', rarity: 'hybrid', habitat: 'cliff', parents: ['ptero', 'velo'], hp: 95, atk: 20, spd: 14, skill: 'fly', blurb: 'La toute première poule à plumes… paraît-il.' },
    { id: 'tank', icon: '🦣', label: 'Tankosaure', rarity: 'hybrid', habitat: 'desert', parents: ['tricera', 'ankylo'], hp: 230, atk: 16, spd: 4, skill: 'shell', blurb: 'Rien ne l’arrête, surtout pas une clôture.' },
    { id: 'levia', icon: '🦑', label: 'Léviapoule', rarity: 'hybrid', habitat: 'lagoon', parents: ['brachio', 'mosa'], hp: 210, atk: 19, spd: 6, skill: 'wave', blurb: 'Elle vit au fond du lagon. Très au fond.' },
    { id: 'dracorex', icon: '🐲', label: 'Dracorex', rarity: 'hybrid', habitat: 'cliff', parents: ['rex', 'dragon'], hp: 200, atk: 30, spd: 9, skill: 'rage', blurb: 'Le cauchemar des renards.' },
    { id: 'licorne', icon: '🦄', label: 'Licornepoule', rarity: 'hybrid', habitat: 'meadow', parents: ['dodo', 'coq'], hp: 120, atk: 17, spd: 10, skill: 'heal', blurb: 'Personne ne sait comment c’est arrivé.' },
  ].map((species) => Object.freeze(species)),
)
export const speciesById = (id) => SPECIES.find((s) => s.id === id) ?? null
export const BASE_SPECIES = Object.freeze(SPECIES.filter((s) => s.rarity !== 'hybrid'))
export const HYBRIDS = Object.freeze(SPECIES.filter((s) => s.rarity === 'hybrid'))

export const HABITATS = Object.freeze({
  meadow: { label: 'Prairie', ground: '#8fd36b', accent: '#6fb84f' },
  jungle: { label: 'Jungle', ground: '#4f9d58', accent: '#3a7d43' },
  desert: { label: 'Désert', ground: '#e9cf8b', accent: '#d4b66a' },
  cliff: { label: 'Falaise', ground: '#b9a993', accent: '#9a8a74' },
  lagoon: { label: 'Lagon', ground: '#59b8de', accent: '#3d9cc4' },
})

/** Fighting skills. */
export const SKILLS = Object.freeze({
  tough: { label: 'Costaude', detail: 'Encaisse 15 % de dégâts en moins.' },
  swift: { label: 'Fulgurante', detail: '20 % de chances de frapper deux fois.' },
  cry: { label: 'Cri de guerre', detail: 'Au début du combat, +10 % d’attaque à toute l’équipe.' },
  charge: { label: 'Charge', detail: 'Sa première attaque fait double dégâts.' },
  shell: { label: 'Carapace', detail: 'Encaisse 25 % de dégâts en moins.' },
  fly: { label: 'Vol', detail: '20 % de chances d’esquiver une attaque.' },
  bite: { label: 'Morsure', detail: 'Ses coups saignent : +3 % des PV max de la cible.' },
  spikes: { label: 'Piquants', detail: 'Renvoie 20 % des dégâts reçus.' },
  wave: { label: 'Raz-de-marée', detail: 'Frappe toute l’équipe adverse à 40 %.' },
  rage: { label: 'Rage', detail: '+40 % d’attaque sous la moitié de ses PV.' },
  fire: { label: 'Souffle de feu', detail: 'Frappe aussi la poule suivante à 50 %.' },
  heal: { label: 'Soin', detail: 'Soigne l’alliée la plus blessée de 12 % de ses PV max.' },
})

/* ---------- Digs ---------- */

/** Free digs a day; then each dig costs eggs: DIG_SECONDS of production, ×DIG_GROWTH at each paid dig of the day. */
export const FREE_DIGS = 5
export const DIG_SECONDS = 120
export const DIG_GROWTH = 1.5
export const MAX_PAID_DIGS = 10
/** What a dig gives: DNA of one species (`dna` min..max, × its rarity's haul), sometimes amber. */
export const DIG = Object.freeze({ dna: [4, 9], amberChance: 0.3, amber: [1, 2] })

/* ---------- Incubator and creatures ---------- */

export const INCUBATORS = 2
/**
 * Hatches a day at the normal price; after that, each one takes more DNA
 * (and amber): ×2 for the first extra one, ×3 for the next, and so on.
 */
export const HATCH_DAILY = 3
/** A third incubator, bought with park money. */
export const INCUBATOR_PRICE = 5000
/** Amber skips an incubation: one amber per this many minutes left (at least one). */
export const AMBER_MINUTES = 60
/** A creature's genes: each stat × (GENE_MIN..GENE_MAX), rolled at hatch. */
export const GENE_MIN = 0.85
export const GENE_MAX = 1.2
/** Chance a hatch is shiny (✨): +10 % stats, ×2 appeal. */
export const SHINY_CHANCE = 0.03
export const MAX_LEVEL = 30
/** Each level adds this share of the level 1 stats. */
export const LEVEL_STEP = 0.12
/** Feeding a creature to its next level: LEVEL_COST × LEVEL_GROWTH^(level − 1) park money. */
export const LEVEL_COST = 60
export const LEVEL_GROWTH = 1.35
export const MAX_CREATURES = 60

/** Crossing two species: both owned at HYBRID_LEVEL, and this DNA of each parent plus amber. */
export const HYBRID_LEVEL = 10
export const HYBRID_DNA = 30
export const HYBRID_AMBER = 5

/* ---------- The park ---------- */

/**
 * The park's map (8 × 12, seen like the defense arena): a path up the
 * middle, six enclosure plots and six kiosk spots.
 */
export const PARK_COLS = 8
export const PARK_ROWS = 12
export const PLOTS = Object.freeze([
  { c: 0, r: 0, w: 3, h: 3 },
  { c: 5, r: 0, w: 3, h: 3 },
  { c: 0, r: 4, w: 3, h: 3 },
  { c: 5, r: 4, w: 3, h: 3 },
  { c: 0, r: 8, w: 3, h: 3 },
  { c: 5, r: 8, w: 3, h: 3 },
])
export const KIOSK_SPOTS = Object.freeze([
  { c: 1, r: 3 },
  { c: 6, r: 3 },
  { c: 1, r: 7 },
  { c: 6, r: 7 },
  { c: 1, r: 11 },
  { c: 6, r: 11 },
])
/** Building the n-th enclosure (the first one is free). */
export const PLOT_PRICES = Object.freeze([0, 300, 1500, 6000, 25000, 100000])
/** Creatures an enclosure holds, by its level (1..3); the next level's price. */
export const ENCLOSURE_ROOM = Object.freeze([3, 5, 8])
export const ENCLOSURE_UPGRADE = Object.freeze([2000, 20000])

/** Kiosks: each level adds `per` to the park's income (×), up to 5 levels; level n costs price × growth^(n−1). */
export const KIOSKS = Object.freeze([
  { id: 'drinks', icon: '🥤', label: 'Buvette', per: 0.1, price: 400, growth: 3 },
  { id: 'shop', icon: '🛍️', label: 'Boutique souvenirs', per: 0.15, price: 900, growth: 3 },
  { id: 'fries', icon: '🍟', label: 'Friterie', per: 0.12, price: 600, growth: 3 },
  { id: 'carousel', icon: '🎠', label: 'Manège', per: 0.2, price: 2500, growth: 3.5 },
  { id: 'photo', icon: '📸', label: 'Photo avec un dino', per: 0.18, price: 1800, growth: 3.5 },
  { id: 'fountain', icon: '⛲', label: 'Fontaine', per: 0.08, price: 300, growth: 3 },
])
export const KIOSK_MAX = 5

/**
 * Money: each point of appeal brings this much a second. Appeal of a
 * creature: its rarity's × (1 + APPEAL_PER_LEVEL × (level − 1)) × 2 if shiny.
 * Each species on show adds VARIETY to the whole.
 */
export const MONEY_PER_APPEAL = 0.03
export const APPEAL_PER_LEVEL = 0.08
export const VARIETY = 0.06
/** The till fills while away, up to this many hours. */
export const TILL_HOURS = 12

/** The farm's production: + FAME_BONUS per power of ten of money the park made in all. */
export const FAME_BONUS = 0.15

/* ---------- Arena ---------- */

export const TEAM_SIZE = 3
export const MAX_ROUNDS = 40
/** Trainers to beat one after the other (the ladder); each a team scaled up. */
export const TRAINERS = 30
/** Fights against other players a day; points won or lost. */
export const ARENA_FIGHTS = 5
export const ARENA_START = 1000
export const ARENA_WIN = 25
export const ARENA_LOSS = 12
/** Rewards: a ladder win (first time), an arena win. */
export const LADDER_REWARD = Object.freeze({ amber: 2, money: 500, dna: 10 })
export const ARENA_REWARD = Object.freeze({ amber: 1, money: 300, dna: 6 })

export const TRAINER_NAMES = Object.freeze([
  'Mamie Germaine',
  'Le fermier d’à côté',
  'Capitaine Plumeau',
  'Docteur Coquille',
  'La Comtesse de Basse-Cour',
  'Gaston le Rancher',
  'Professeure Fossile',
  'Le Gardien du Volcan',
  'Les jumeaux Ergot',
  'La Reine des Œufs',
])

/**
 * The shop catalog. Goodies change how the hen, the road and the party look,
 * or how the game handles, never the chance of crossing a lane: the odds stay
 * the ones the mode shows.
 *
Every item is paid in tokens (the game's chips, in cents like every amount).
 * `level` is the level needed to buy it. `exclusive` items cannot be bought: they are season
 * rewards (domain/seasons.js). `secret` items are not listed: the shop
 * reveals them to players who look for them. One item per slot can be worn at a time, except
 * perks, which are always on once owned.
 */

const t = (tokens) => tokens * 100

export const SLOTS = Object.freeze([
  { id: 'hat', label: 'Chapeaux' },
  { id: 'neck', label: 'Cou' },
  { id: 'plumage', label: 'Plumages' },
  { id: 'trail', label: 'Traînées' },
  { id: 'road', label: 'Routes' },
  { id: 'party', label: 'Confettis' },
  { id: 'title', label: 'Titres' },
  { id: 'skin', label: 'Skins' },
  { id: 'perk', label: 'Atouts' },
])

export const UPGRADES = Object.freeze(
  [
    // Hats
    { id: 'cap', slot: 'hat', label: 'Casquette', currency: 'tokens', cost: t(400), level: 1 },
    { id: 'shades', slot: 'hat', label: 'Lunettes de soleil', currency: 'tokens', cost: t(900), level: 2 },
    { id: 'helmet', slot: 'hat', label: 'Casque de chantier', currency: 'tokens', cost: t(1600), level: 4 },
    { id: 'crown', slot: 'hat', label: 'Couronne', currency: 'tokens', cost: t(4000), level: 8 },
    { id: 'beanie', slot: 'hat', label: 'Bonnet', currency: 'tokens', cost: t(800), level: 1 },
    { id: 'beret', slot: 'hat', label: 'Béret', currency: 'tokens', cost: t(1200), level: 1 },
    { id: 'party-hat', slot: 'hat', label: 'Chapeau de fête', currency: 'tokens', cost: t(1500), level: 1 },
    { id: 'chef', slot: 'hat', label: 'Toque de chef', currency: 'tokens', cost: t(2000), level: 2 },
    { id: 'cowboy', slot: 'hat', label: 'Chapeau de cowboy', currency: 'tokens', cost: t(2500), level: 2 },
    { id: 'pirate', slot: 'hat', label: 'Bicorne de pirate', currency: 'tokens', cost: t(3000), level: 3 },
    { id: 'top-hat', slot: 'hat', label: 'Haut-de-forme', currency: 'tokens', cost: t(4000), level: 4 },
    { id: 'viking', slot: 'hat', label: 'Casque viking', currency: 'tokens', cost: t(5000), level: 5 },
    { id: 'wizard', slot: 'hat', label: 'Chapeau de mage', currency: 'tokens', cost: t(7000), level: 6 },
    { id: 'halo', slot: 'hat', label: 'Auréole', currency: 'tokens', cost: t(12000), level: 8 },
    { id: 'laurel', slot: 'hat', label: 'Couronne de laurier', exclusive: true, level: 1 },
    // Hidden in the shop (tap the hen in the dressing room a few times).
    {
      id: 'cone',
      slot: 'hat',
      label: 'Ceci n’est pas un chapeau',
      description: 'Un plot de chantier. Clairement pas un chapeau.',
      secret: true,
      currency: 'tokens',
      cost: t(4444),
      level: 1,
    },

    // Around the neck
    { id: 'bow-tie', slot: 'neck', label: 'Nœud papillon', currency: 'tokens', cost: t(600), level: 1 },
    { id: 'scarf', slot: 'neck', label: 'Écharpe', currency: 'tokens', cost: t(1000), level: 1 },
    { id: 'bell', slot: 'neck', label: 'Clochette', currency: 'tokens', cost: t(1800), level: 2 },
    { id: 'gold-chain', slot: 'neck', label: 'Chaîne en or', currency: 'tokens', cost: t(6000), level: 5 },
    { id: 'medal', slot: 'neck', label: 'Médaille du podium', exclusive: true, level: 1 },

    // Plumage
    {
      id: 'russet',
      slot: 'plumage',
      label: 'Roux',
      currency: 'tokens',
      cost: t(600),
      level: 1,
      colors: ['#d9793b', '#b85f27'],
    },
    {
      id: 'ink',
      slot: 'plumage',
      label: 'Noir',
      currency: 'tokens',
      cost: t(1400),
      level: 3,
      colors: ['#2e2f36', '#1d1e24'],
    },
    {
      id: 'gold',
      slot: 'plumage',
      label: 'Doré',
      currency: 'tokens',
      cost: t(5000),
      level: 10,
      colors: ['#ffcf33', '#e0a400'],
    },
    {
      id: 'pink',
      slot: 'plumage',
      label: 'Rose bonbon',
      currency: 'tokens',
      cost: t(1500),
      level: 1,
      colors: ['#ff9ec7', '#e66fa3'],
    },
    {
      id: 'sky',
      slot: 'plumage',
      label: 'Bleu ciel',
      currency: 'tokens',
      cost: t(1500),
      level: 1,
      colors: ['#8fd3ff', '#57aee6'],
    },
    {
      id: 'mint',
      slot: 'plumage',
      label: 'Menthe',
      currency: 'tokens',
      cost: t(2000),
      level: 2,
      colors: ['#9ff0c8', '#5fcf98'],
    },
    {
      id: 'lavender',
      slot: 'plumage',
      label: 'Lavande',
      currency: 'tokens',
      cost: t(2500),
      level: 3,
      colors: ['#c9b3ff', '#9c82e6'],
    },
    {
      id: 'rainbow',
      slot: 'plumage',
      label: 'Arc-en-ciel',
      currency: 'tokens',
      cost: t(8000),
      level: 6,
      colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#b06bff'],
    },
    {
      id: 'galaxy',
      slot: 'plumage',
      label: 'Galaxie',
      currency: 'tokens',
      cost: t(10000),
      level: 7,
      colors: ['#2b1055', '#7597de', '#d16ba5'],
    },

    // Trails
    {
      id: 'dust',
      slot: 'trail',
      label: 'Poussière',
      currency: 'tokens',
      cost: t(800),
      level: 2,
      trail: { shape: 'round', colors: ['#c9b9a0'] },
    },
    {
      id: 'sparkles',
      slot: 'trail',
      label: 'Étincelles',
      currency: 'tokens',
      cost: t(2600),
      level: 6,
      trail: { shape: 'diamond', colors: ['#ffc21a'] },
    },
    {
      id: 'hearts',
      slot: 'trail',
      label: 'Cœurs',
      currency: 'tokens',
      cost: t(1000),
      level: 1,
      trail: { shape: 'glyph', glyph: '♥', colors: ['#ff5c8a', '#ff9ec7'] },
    },
    {
      id: 'bubbles',
      slot: 'trail',
      label: 'Bulles',
      currency: 'tokens',
      cost: t(1200),
      level: 1,
      trail: { shape: 'ring', colors: ['#8fd3ff', '#ffffff'] },
    },
    {
      id: 'notes',
      slot: 'trail',
      label: 'Notes de musique',
      currency: 'tokens',
      cost: t(2000),
      level: 2,
      trail: { shape: 'glyph', glyph: '♪', colors: ['#ffffff', '#c9b3ff'] },
    },
    {
      id: 'coins',
      slot: 'trail',
      label: 'Pièces',
      currency: 'tokens',
      cost: t(3500),
      level: 3,
      trail: { shape: 'coin', colors: ['#ffc21a', '#e0a400'] },
    },
    {
      id: 'flames',
      slot: 'trail',
      label: 'Flammes',
      currency: 'tokens',
      cost: t(5000),
      level: 5,
      trail: { shape: 'flame', colors: ['#ff6b2c', '#ffc21a'] },
    },
    {
      id: 'stars',
      slot: 'trail',
      label: 'Étoiles filantes',
      currency: 'tokens',
      cost: t(7500),
      level: 6,
      trail: { shape: 'glyph', glyph: '★', colors: ['#fff3a8', '#ffc21a'] },
    },

    // Road themes
    { id: 'beach', slot: 'road', label: 'Bord de mer', currency: 'tokens', cost: t(2500), level: 1 },
    { id: 'snow', slot: 'road', label: 'Route enneigée', currency: 'tokens', cost: t(3000), level: 2 },
    { id: 'desert', slot: 'road', label: 'Route 66', currency: 'tokens', cost: t(4000), level: 3 },
    { id: 'forest', slot: 'road', label: 'Chemin forestier', currency: 'tokens', cost: t(4000), level: 3 },
    { id: 'neon', slot: 'road', label: 'Néon', currency: 'tokens', cost: t(8000), level: 5 },
    { id: 'moon', slot: 'road', label: 'Base lunaire', currency: 'tokens', cost: t(12000), level: 7 },

    // Confetti palettes
    {
      id: 'confetti-gold',
      slot: 'party',
      label: 'Pluie d’or',
      currency: 'tokens',
      cost: t(1500),
      level: 1,
      colors: ['#ffc21a', '#fff1a8', '#e0a400', '#ffffff'],
    },
    {
      id: 'confetti-candy',
      slot: 'party',
      label: 'Bonbons',
      currency: 'tokens',
      cost: t(1500),
      level: 1,
      colors: ['#ff9ec7', '#8fd3ff', '#9ff0c8', '#c9b3ff'],
    },
    {
      id: 'confetti-tricolore',
      slot: 'party',
      label: 'Tricolore',
      currency: 'tokens',
      cost: t(2500),
      level: 2,
      colors: ['#1f4fbf', '#ffffff', '#e8392c'],
    },

    // Titles, shown next to the pseudo on the leaderboard and the profile
    { id: 'title-chick', slot: 'title', label: 'Poussin', currency: 'tokens', cost: t(500), level: 1 },
    { id: 'title-daredevil', slot: 'title', label: 'Casse-cou', currency: 'tokens', cost: t(3000), level: 3 },
    { id: 'title-road-king', slot: 'title', label: 'Reine de la route', currency: 'tokens', cost: t(9000), level: 6 },
    { id: 'title-legend', slot: 'title', label: 'Légende', currency: 'tokens', cost: t(25000), level: 10 },
    { id: 'title-champion', slot: 'title', label: 'Championne du jour', exclusive: true, level: 1 },
    { id: 'title-podium', slot: 'title', label: 'Sur le podium', exclusive: true, level: 1 },

    // Christmas, limited: on sale only while the event runs (config/calendar.js).
    { id: 'santa', slot: 'hat', label: 'Bonnet de Noël', currency: 'tokens', cost: t(1200), level: 1, limited: 'christmas' },
    { id: 'xmas-scarf', slot: 'neck', label: 'Écharpe de Noël', currency: 'tokens', cost: t(900), level: 1, limited: 'christmas' },
    {
      id: 'snowflakes',
      slot: 'trail',
      label: 'Flocons',
      currency: 'tokens',
      cost: t(1500),
      level: 1,
      limited: 'christmas',
      trail: { shape: 'glyph', glyph: '❄', colors: ['#ffffff', '#bfe3ff'] },
    },

    // Prestige levels 55 to 100 (config/progression.js LEVEL_REWARDS): never sold.
    { id: 'title-veteran', slot: 'title', label: 'Vétérane', exclusive: true, prestige: 55, level: 1 },
    { id: 'title-master', slot: 'title', label: 'Maîtresse de la route', exclusive: true, prestige: 70, level: 1 },
    { id: 'title-immortal', slot: 'title', label: 'Immortelle', exclusive: true, prestige: 85, level: 1 },
    { id: 'title-hundred', slot: 'title', label: '★ Centenaire ★', exclusive: true, prestige: 100, level: 1 },
    { id: 'trail-gold', slot: 'trail', label: 'Sillage d’or', exclusive: true, prestige: 60, level: 1, trail: { shape: 'glyph', glyph: '✧', colors: ['#ffd84a', '#ffb703', '#fff3b0'] } },
    { id: 'trail-rainbow', slot: 'trail', label: 'Arc-en-ciel', exclusive: true, prestige: 75, level: 1, trail: { shape: 'round', colors: ['#ff4d6d', '#ffb703', '#ffd84a', '#5fd38a', '#4cc9f0', '#9b5de5'] } },
    { id: 'trail-stardust', slot: 'trail', label: 'Poussière d’étoiles', exclusive: true, prestige: 95, level: 1, trail: { shape: 'glyph', glyph: '✷', colors: ['#ffffff', '#c9b6ff', '#ffd84a', '#7fd3ff'] } },
    { id: 'plumage-gold', slot: 'plumage', label: 'Or massif', exclusive: true, prestige: 65, level: 1, colors: ['#ffd84a', '#e0a800', '#fff3b0', '#b8860b'] },
    { id: 'plumage-diamond', slot: 'plumage', label: 'Diamant', exclusive: true, prestige: 80, level: 1, colors: ['#f2fdff', '#9fe3ff', '#ffffff', '#c9b6ff'] },
    { id: 'plumage-galaxy', slot: 'plumage', label: 'Galaxie', exclusive: true, prestige: 90, level: 1, colors: ['#2a1f5c', '#6a5cff', '#ff5cc8', '#1b1440'] },
    { id: 'plumage-prism', slot: 'plumage', label: 'Prisme', exclusive: true, prestige: 100, level: 1, colors: ['#ff4d6d', '#ffd84a', '#4cc9f0', '#9b5de5'] },
    { id: 'party-fireworks', slot: 'party', label: 'Feu d’artifice', exclusive: true, prestige: 70, level: 1, colors: ['#ff4d6d', '#ffd84a', '#4cc9f0', '#ffffff'] },
    { id: 'party-galaxy', slot: 'party', label: 'Pluie cosmique', exclusive: true, prestige: 90, level: 1, colors: ['#6a5cff', '#ff5cc8', '#ffd84a', '#ffffff'] },
    { id: 'star-crown', slot: 'hat', label: 'Couronne étoilée', exclusive: true, prestige: 100, level: 1 },

    // Christmas 2026: the advent calendar, Santa's mystery sacks and the finale (config/christmas.js).
    // Exclusive: never sold, only won.
    { id: 'elf-hat', slot: 'hat', label: 'Bonnet de lutin', exclusive: true, xmas: true, level: 1 },
    { id: 'antlers', slot: 'hat', label: 'Bois de renne', exclusive: true, xmas: true, level: 1 },
    { id: 'holly', slot: 'hat', label: 'Couronne de houx', exclusive: true, xmas: true, level: 1 },
    { id: 'star-topper', slot: 'hat', label: 'Étoile du sapin', exclusive: true, xmas: true, level: 1 },
    { id: 'snowman-hat', slot: 'hat', label: 'Chapeau de bonhomme de neige', exclusive: true, xmas: true, level: 1 },
    { id: 'fairy-lights', slot: 'neck', label: 'Guirlande lumineuse', exclusive: true, xmas: true, level: 1 },
    { id: 'jingle', slot: 'neck', label: 'Grelot d’or', exclusive: true, xmas: true, level: 1 },
    { id: 'red-ribbon', slot: 'neck', label: 'Ruban de cadeau', exclusive: true, xmas: true, level: 1 },
    { id: 'candy-cane', slot: 'plumage', label: 'Sucre d’orge', exclusive: true, xmas: true, level: 1, colors: ['#ffffff', '#e8392c', '#fff4f4', '#c92a1f'] },
    { id: 'gingerbread', slot: 'plumage', label: 'Pain d’épice', exclusive: true, xmas: true, level: 1, colors: ['#b5713a', '#8a5226'] },
    { id: 'frost', slot: 'plumage', label: 'Givre', exclusive: true, xmas: true, level: 1, colors: ['#ffffff', '#cfeaff', '#8fc8f5'] },
    { id: 'pine', slot: 'plumage', label: 'Sapin', exclusive: true, xmas: true, level: 1, colors: ['#3a8f52', '#1f5c33'] },
    { id: 'aurora', slot: 'plumage', label: 'Aurore boréale', exclusive: true, xmas: true, finale: true, level: 1, colors: ['#4dffb4', '#6a5cff', '#ff5cc8'] },
    { id: 'gold-stars', slot: 'trail', label: 'Pluie d’étoiles', exclusive: true, xmas: true, level: 1, trail: { shape: 'glyph', glyph: '★', colors: ['#ffd84a', '#fff3b0'] } },
    { id: 'aurora-trail', slot: 'trail', label: 'Voile d’aurore', exclusive: true, xmas: true, level: 1, trail: { shape: 'glyph', glyph: '✦', colors: ['#4dffb4', '#6a5cff', '#ff5cc8'] } },
    { id: 'snowballs', slot: 'trail', label: 'Boules de neige', exclusive: true, xmas: true, level: 1, trail: { shape: 'round', colors: ['#ffffff', '#e3f1ff'] } },
    { id: 'comet', slot: 'trail', label: 'Comète du traîneau', exclusive: true, xmas: true, finale: true, level: 1, trail: { shape: 'glyph', glyph: '✶', colors: ['#ffd84a', '#ffffff', '#ff5cc8'] } },
    { id: 'confetti-xmas', slot: 'party', label: 'Confettis de Noël', exclusive: true, xmas: true, level: 1, colors: ['#e8392c', '#1f9d55', '#ffc21a', '#ffffff'] },
    { id: 'confetti-frost', slot: 'party', label: 'Tempête de givre', exclusive: true, xmas: true, level: 1, colors: ['#bfe3ff', '#ffffff', '#8fc8f5'] },
    { id: 'confetti-finale', slot: 'party', label: 'Feu d’artifice de Noël', exclusive: true, xmas: true, finale: true, level: 1, colors: ['#ffd84a', '#ff5cc8', '#4dffb4', '#6a5cff', '#ffffff'] },
    { id: 'gingerbread-road', slot: 'road', label: 'Route en pain d’épice', exclusive: true, xmas: true, level: 1 },
    { id: 'northpole', slot: 'road', label: 'Pôle Nord', exclusive: true, xmas: true, finale: true, level: 1 },
    { id: 'title-elf', slot: 'title', label: 'Lutin en chef', exclusive: true, xmas: true, level: 1 },
    { id: 'title-snow-queen', slot: 'title', label: 'Reine des flocons', exclusive: true, xmas: true, level: 1 },
    { id: 'title-reindeer', slot: 'title', label: 'Renne d’honneur', exclusive: true, xmas: true, level: 1 },
    { id: 'title-xmas-2026', slot: 'title', label: 'Poule de Noël 2026', exclusive: true, xmas: true, level: 1 },
    { id: 'title-xmas-legend', slot: 'title', label: 'Légende de Noël', exclusive: true, xmas: true, finale: true, level: 1 },

    // The Legend of the coop (config/legend.js): secret, never sold, only earned.
    {
      id: 'skin-celeste',
      slot: 'skin',
      label: 'Poule Céleste',
      description: 'Ailes de lumière et auréole ; les voitures deviennent des étoiles filantes.',
      exclusive: true,
      secret: true,
      legend: true,
      skin: 'celeste',
      level: 1,
    },
    { id: 'milkyway', slot: 'road', label: 'Voie lactée', exclusive: true, secret: true, legend: true, level: 1 },
    { id: 'gold-trail', slot: 'trail', label: 'Traînée d’or', exclusive: true, secret: true, legend: true, level: 1, trail: { shape: 'glyph', glyph: '✦', colors: ['#ffd84a', '#fff3b0', '#ffc21a'] } },
    { id: 'title-ancient', slot: 'title', label: 'Grande Ancienne', exclusive: true, secret: true, legend: true, level: 1 },

    // L'Apothéose (config/apotheosis.js): every platinum trophy. Secret, never sold.
    {
      id: 'skin-platine',
      slot: 'skin',
      label: 'Poule de Platine',
      description: 'Plumes de platine, couronne et aura prismatique ; les voitures deviennent des comètes.',
      exclusive: true,
      secret: true,
      legend: true,
      apex: true,
      skin: 'platine',
      level: 1,
    },
    { id: 'platinum-road', slot: 'road', label: 'Route de platine', exclusive: true, secret: true, legend: true, apex: true, level: 1 },
    {
      id: 'prism-trail',
      slot: 'trail',
      label: 'Traînée prismatique',
      exclusive: true,
      secret: true,
      legend: true,
      apex: true,
      level: 1,
      trail: { shape: 'glyph', glyph: '◆', colors: ['#e8f4ff', '#9be7ff', '#c8a2ff', '#ff9ad5', '#fff3b0'] },
    },
    { id: 'title-apex', slot: 'title', label: 'Être de Platine', exclusive: true, secret: true, legend: true, apex: true, level: 1 },

    // La pilule (config/matrix.js): one title for each road taken. Secret, never sold.
    { id: 'title-blue-pill', slot: 'title', label: 'A choisi la pilule bleue', exclusive: true, secret: true, legend: true, matrix: true, level: 1 },
    { id: 'title-creator', slot: 'title', label: 'Créateur', exclusive: true, secret: true, legend: true, matrix: true, level: 1 },

    // Game skins: they change the hen and the traffic together.
    {
      id: 'skin-roadworks',
      slot: 'skin',
      label: 'Chantier',
      description: 'La poule devient un plot, les voitures des bulldozers. Offert aux joueurs de la bêta.',
      exclusive: true,
      beta: true,
      skin: 'roadworks',
      level: 1,
    },

    // Season pass and tournament rewards (exclusive).
    { id: 'title-pass-regular', slot: 'title', label: 'Habituée de la saison', exclusive: true, pass: true, level: 1 },
    { id: 'title-pass-tireless', slot: 'title', label: 'Infatigable', exclusive: true, pass: true, level: 1 },
    {
      id: 'confetti-pass',
      slot: 'party',
      label: 'Confettis de saison',
      exclusive: true,
      pass: true,
      level: 1,
      colors: ['#7c5cff', '#ffd23f', '#ff4d6d', '#22d3ee', '#ffffff'],
    },
    {
      id: 'trail-pass',
      slot: 'trail',
      label: 'Traînée de saison',
      exclusive: true,
      pass: true,
      level: 1,
      trail: { shape: 'glyph', glyph: '✦', colors: ['#c4b5fd', '#ffd23f'] },
    },
    {
      id: 'plumage-pass',
      slot: 'plumage',
      label: 'Plumage de saison',
      exclusive: true,
      pass: true,
      level: 1,
      colors: ['#7c5cff', '#4c2fd1'],
    },
    {
      id: 'plumage-pass-diamond',
      slot: 'plumage',
      label: 'Poule de diamant',
      description: 'Le dernier palier du pass de saison.',
      exclusive: true,
      pass: true,
      level: 1,
      colors: ['#e0f7ff', '#8fd3ff', '#b9a6ff', '#ffffff'],
    },
    { id: 'title-tournament', slot: 'title', label: 'Reine du tournoi', exclusive: true, level: 1 },

    // Perks
    {
      id: 'turbo',
      slot: 'perk',
      label: 'Pas rapide',
      description: 'La poule saute deux fois plus vite.',
      currency: 'tokens',
      cost: t(700),
      level: 1,
    },
    {
      id: 'autocash',
      slot: 'perk',
      label: 'Encaissement auto',
      description: 'Encaisse tout seul au multiplicateur que vous fixez.',
      currency: 'tokens',
      cost: t(1500),
      level: 3,
    },
  ].map((item) => Object.freeze(item)),
)

const BY_ID = Object.freeze(Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, upgrade])))

export const upgradeById = (id) => BY_ID[id] ?? null

/** Default plumage when none is worn. */
export const WHITE_PLUMAGE = Object.freeze({ color: '#ffffff', shade: '#e4e1d6' })

/** Default confetti colours. */
export const DEFAULT_CONFETTI = ['#ffc21a', '#e8392c', '#2f7de1', '#1f9d55', '#ffffff', '#f08a24']

/** Choices offered for the auto cash-out target. */
export const AUTOCASH_TARGETS = [1.5, 2, 3, 5, 10]

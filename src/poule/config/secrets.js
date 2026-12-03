/**
 * Secret achievements: apart from the trophies, no hint, odd conditions.
 * Players find them by chance and talk about them. Each gives a boost
 * (config/boosts.js). `detail` shows only once found.
 */
export const SECRETS = Object.freeze([
  { id: 'tap-storm', icon: '🌪️', label: 'Doigt de tornade', detail: '100 touchers en 10 secondes', reward: 'tap-5' },
  { id: 'night-owl', icon: '🦉', label: 'Insomnie', detail: 'Passer à la ferme entre 3 h et 4 h du matin', reward: 'prod-3' },
  { id: 'twelve', icon: '🕛', label: 'Midi douze', detail: 'Toucher la poule à 12 h 12', reward: 'prod-2' },
  { id: 'friday-13', icon: '🐈‍⬛', label: 'Vendredi 13', detail: 'Jouer un vendredi 13', reward: 'golden-3' },
  { id: 'xmas-midnight', icon: '🎅', label: 'Minuit de Noël', detail: 'Être à la ferme entre minuit et 1 h le 25 décembre', reward: 'prod-10' },
  { id: 'jackpot', icon: '🎰', label: 'Main chanceuse', detail: 'Décrocher un jackpot à une roue', reward: 'warp-6' },
  { id: 'decorator', icon: '🎨', label: 'Architecte paysagiste', detail: 'Poser 30 décorations', reward: 'golden-3' },
  { id: 'road-builder', icon: '🛤️', label: 'Ponts et chaussées', detail: 'Avoir 40 cases de chemin', reward: 'warp-1' },
  { id: 'double-duo', icon: '💞', label: 'Coup de foudre', detail: 'Avoir deux duos actifs en même temps', reward: 'prod-3' },
  { id: 'fox-hunter', icon: '🏹', label: 'Chasseur de renards', detail: 'Chasser 10 renards', reward: 'prod-10' },
  { id: 'fox-food', icon: '🍗', label: 'Garde-manger du renard', detail: 'Se faire voler 5 fois par le renard', reward: 'warp-1' },
  { id: 'boost-stack', icon: '🧨', label: 'Tout donner', detail: 'Avoir 3 boosts actifs à la fois', reward: 'prod-10' },
  { id: 'hoarder', icon: '🐿️', label: 'Écureuil', detail: 'Garder 30 boosts dans son sac', reward: 'warp-6' },
  { id: 'manager-team', icon: '👩‍💼', label: 'Direction générale', detail: 'Embaucher 10 gérantes', reward: 'warp-6' },
  { id: 'zero', icon: '0️⃣', label: 'Table rase', detail: 'Dépenser ses œufs jusqu’à moins de 1', reward: 'prod-2' },
])

export const SECRET_IDS = new Set(SECRETS.map((s) => s.id))

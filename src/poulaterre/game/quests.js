/**
 * The quests of Archibald, the old rooster of the Basse-cour, in order.
 * objectif.type: 'tas' (grain piles pecked), 'renardeaux' (fox cubs beaten),
 * 'oeufs' (exploding eggs that hit a fox), 'plumes' (golden feathers found,
 * all time), 'niveau' (level reached), 'goupil' (Goupil le Fourbe beaten).
 * Counts start when the quest is accepted, except 'plumes' and 'niveau'.
 */
export const QUESTS = Object.freeze([
  {
    id: 'premier-grain',
    titre: 'Le Premier Grain',
    intro:
      'Approche, jeune plume. Toute légende commence le ventre vide. Picore cinq tas de graines, et nous verrons si tu as l’étoffe d’une héroïne. Ou au moins d’une poule.',
    objectif: { type: 'tas', n: 5, texte: 'tas picorés' },
    fin: 'Cinq tas ! Les anciens n’en espéraient que trois. Les anciens sont souvent déçus, mais pas aujourd’hui.',
    recompense: { xp: 20, graines: 5 },
  },
  {
    id: 'menace-rousse',
    titre: 'La Menace Rousse',
    intro:
      'Des renardeaux rôdent au sud de la Basse-cour. Petits, roux, et persuadés d’être terrifiants. Montre-leur ton bec. Trois suffiront pour qu’ils racontent l’histoire à leurs cousins.',
    objectif: { type: 'renardeaux', n: 3, texte: 'renardeaux vaincus' },
    fin: 'Ils ont fui en glapissant. Les bardes parleront de ce jour. Enfin, ils en parleront si on les paie.',
    recompense: { xp: 40, graines: 10 },
  },
  {
    id: 'arme-ultime',
    titre: 'L’Arme Ultime',
    intro:
      'Il existe une technique interdite, transmise de poule en poule depuis l’aube des temps : l’Œuf Explosif. Atteins le niveau 2, puis lance-en un sur un renardeau. Ne demande pas comment ça marche. Personne ne sait.',
    objectif: { type: 'oeufs', n: 1, texte: 'œuf explosif lancé sur un renard' },
    fin: 'BOUM. Magnifique. Tu as les plumes roussies, mais c’est le prix de la grandeur.',
    recompense: { xp: 30, graines: 6 },
  },
  {
    id: 'plumes-destin',
    titre: 'Les Plumes du Destin',
    intro:
      'La légende parle de plumes dorées, semées par le Grand Coq Céleste lors de sa dernière mue. On dit qu’elles se cachent là où les arbres s’écartent, aux confins de la forêt. Rapporte-m’en trois.',
    objectif: { type: 'plumes', n: 3, texte: 'plumes dorées trouvées' },
    fin: 'Elles brillent… Le Grand Coq Céleste avait une mue magnifique. Garde-les, elles te vont mieux qu’à moi.',
    recompense: { xp: 60, graines: 20 },
  },
  {
    id: 'entrainement',
    titre: 'L’Entraînement du Héros',
    intro:
      'Une rumeur court dans les terriers : un renard plus grand, plus rusé, plus fourbe, se terre au sud-est. Avant de l’affronter, entraîne-toi. Huit renardeaux. Et ne te plains pas, à ton âge je… bon, je picorais aussi.',
    objectif: { type: 'renardeaux', n: 8, texte: 'renardeaux vaincus' },
    fin: 'Tes ailes sont plus fermes, ton bec plus vif, ton regard plus… perçant. Tu es prête.',
    recompense: { xp: 80, graines: 15 },
  },
  {
    id: 'goupil',
    titre: 'Goupil le Fourbe',
    intro:
      'Le voici, le fléau de la Basse-cour : Goupil le Fourbe, borgne, roublard, et très mal élevé. Il guette dans le coin sombre du sud-est. Monte en niveau, garde tes œufs, et va lui montrer de quel bois se chauffe une poule.',
    objectif: { type: 'goupil', n: 1, texte: 'Goupil le Fourbe vaincu' },
    fin: 'Goupil s’enfuit, la queue entre les pattes ! La Basse-cour est sauvée… pour aujourd’hui. On te nommera désormais Fléau des Goupils.',
    recompense: { xp: 150, graines: 50, titre: 'Fléau des Goupils' },
  },
])

/** What the rooster says once every quest is done. */
export const EPILOGUE =
  'Le Grain Sacré n’est pas ici, héroïne. Les vieux grimoires parlent des Champs de Maïs, au-delà du portail de l’est… Mais le chemin n’est pas encore tracé. Reviens à la prochaine mise à jour.'

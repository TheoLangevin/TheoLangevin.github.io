/**
 * The story, in order: the quests, who gives them (`donneur`) and who takes
 * them back (`rendu`, the giver when absent), the people met on the way and
 * the pages of the Grimoire du Grain Sacré.
 *
 * objectif.type: counted from the moment the quest is accepted —
 *   'tas' (grain piles), 'mais' (corn piles), 'renardeaux', 'rats', 'corbeaux',
 *   'oeufs' (exploding eggs that hit), 'goupil', 'corbak';
 * or true whatever the moment —
 *   'plumes' (golden feathers found), 'pages' (grimoire pages found),
 *   'niveau' (level reached), 'rencontre' (someone met: objectif.cible),
 *   'lieu' (somewhere reached: objectif.cible).
 */

export const CHAPTERS = Object.freeze({
  'basse-cour': { numero: 'Chapitre I', titre: 'La Basse-cour' },
  champs: { numero: 'Chapitre II', titre: 'Les Champs de Maïs' },
})

/** People of the story: name, how they introduce themselves, what they say when they have nothing to give. */
export const PEOPLE = Object.freeze({
  archibald: {
    nom: 'Archibald',
    titre: 'Archibald, le Vieux Coq',
    repos: 'Va, jeune plume. Mémé Pintade t’attend dans les Champs de Maïs, au-delà du portail de l’est. Et salue-la de ma part. De loin.',
  },
  pintade: {
    nom: 'Mémé Pintade',
    titre: 'Mémé Pintade, oracle des épis',
    repos: 'Mes rhumatismes annoncent de la pluie. Ou des corbeaux. Avec mes rhumatismes, c’est souvent la même chose.',
  },
  epouvantail: {
    nom: 'Le Grand Épouvantail',
    titre: 'Le Grand Épouvantail',
    repos: 'Le Grand Épouvantail ne dit rien. Il est très sage. Ou très en paille.',
  },
})

export const QUESTS = Object.freeze([
  // ---- Chapitre I : La Basse-cour -------------------------------------------
  {
    id: 'premier-grain',
    titre: 'Le Premier Grain',
    donneur: 'archibald',
    intro:
      'Approche, jeune plume. Toute légende commence le ventre vide. Picore cinq tas de graines, et nous verrons si tu as l’étoffe d’une héroïne. Ou au moins d’une poule.',
    objectif: { type: 'tas', n: 5, texte: 'tas picorés' },
    fin: 'Cinq tas ! Les anciens n’en espéraient que trois. Les anciens sont souvent déçus, mais pas aujourd’hui.',
    recompense: { xp: 20, graines: 5 },
  },
  {
    id: 'menace-rousse',
    titre: 'La Menace Rousse',
    donneur: 'archibald',
    intro:
      'Des renardeaux rôdent au sud de la Basse-cour. Petits, roux, et persuadés d’être terrifiants. Montre-leur ton bec. Trois suffiront pour qu’ils racontent l’histoire à leurs cousins.',
    objectif: { type: 'renardeaux', n: 3, texte: 'renardeaux vaincus' },
    fin: 'Ils ont fui en glapissant. Les bardes parleront de ce jour. Enfin, ils en parleront si on les paie.',
    recompense: { xp: 40, graines: 10 },
  },
  {
    id: 'arme-ultime',
    titre: 'L’Arme Ultime',
    donneur: 'archibald',
    intro:
      'Il existe une technique interdite, transmise de poule en poule depuis l’aube des temps : l’Œuf Explosif. Atteins le niveau 2, puis lance-en un sur un renardeau. Ne demande pas comment ça marche. Personne ne sait.',
    objectif: { type: 'oeufs', n: 1, texte: 'œuf explosif lancé sur un ennemi' },
    fin: 'BOUM. Magnifique. Tu as les plumes roussies, mais c’est le prix de la grandeur.',
    recompense: { xp: 30, graines: 6 },
  },
  {
    id: 'plumes-destin',
    titre: 'Les Plumes du Destin',
    donneur: 'archibald',
    intro:
      'La légende parle de plumes dorées, semées par le Grand Coq Céleste lors de sa dernière mue. On dit qu’elles se cachent là où les arbres s’écartent, aux confins de la forêt. Rapporte-m’en trois.',
    objectif: { type: 'plumes', n: 3, texte: 'plumes dorées trouvées' },
    fin: 'Elles brillent… Le Grand Coq Céleste avait une mue magnifique. Garde-les, elles te vont mieux qu’à moi.',
    recompense: { xp: 60, graines: 20 },
  },
  {
    id: 'entrainement',
    titre: 'L’Entraînement du Héros',
    donneur: 'archibald',
    intro:
      'Une rumeur court dans les terriers : un renard plus grand, plus rusé, plus fourbe, se terre au sud-est. Avant de l’affronter, entraîne-toi. Huit renardeaux. Et ne te plains pas, à ton âge je… bon, je picorais aussi.',
    objectif: { type: 'renardeaux', n: 8, texte: 'renardeaux vaincus' },
    fin: 'Tes ailes sont plus fermes, ton bec plus vif, ton regard plus… perçant. Tu es prête.',
    recompense: { xp: 80, graines: 15 },
  },
  {
    id: 'goupil',
    titre: 'Goupil le Fourbe',
    donneur: 'archibald',
    intro:
      'Le voici, le fléau de la Basse-cour : Goupil le Fourbe, borgne, roublard, et très mal élevé. Il guette dans le coin sombre du sud-est. Monte en niveau, garde tes œufs, et va lui montrer de quel bois se chauffe une poule.',
    objectif: { type: 'goupil', n: 1, texte: 'Goupil le Fourbe vaincu' },
    fin: 'Goupil s’enfuit, la queue entre les pattes ! La Basse-cour est sauvée… pour aujourd’hui. On te nommera désormais Fléau des Goupils.',
    recompense: { xp: 150, graines: 50, titre: 'Fléau des Goupils' },
  },

  // ---- Chapitre II : Les Champs de Maïs ------------------------------------
  {
    id: 'au-dela-du-portail',
    titre: 'Au-delà du Portail',
    donneur: 'archibald',
    rendu: 'pintade',
    intro:
      'Tu as vaincu Goupil. Le moment est venu de te confier un secret : le Grain Sacré n’a jamais été dans la Basse-cour. Le vieux grimoire parle des Champs de Maïs, à l’est. Le portail est ouvert. Là-bas vit Mémé Pintade, oracle des épis. Elle radote, mais elle sait tout.',
    objectif: { type: 'rencontre', cible: 'pintade', n: 1, texte: 'Mémé Pintade rencontrée' },
    fin: 'Ah, te voilà, la petite de la Basse-cour ! Archibald m’a écrit. Enfin, il a crié très fort depuis l’autre côté de la clôture. Bienvenue dans les Champs.',
    recompense: { xp: 60, graines: 20 },
  },
  {
    id: 'epis-d-or',
    titre: 'Les Épis d’Or',
    donneur: 'pintade',
    intro:
      'Avant de parler de prophéties, on mange. Picore six tas de maïs : ça forge le caractère et ça tient au corps.',
    objectif: { type: 'mais', n: 6, texte: 'tas de maïs picorés' },
    fin: 'Voilà une poule qui a de l’appétit. Les prophéties aiment les poules qui ont de l’appétit.',
    recompense: { xp: 100, graines: 25 },
  },
  {
    id: 'guerre-des-rats',
    titre: 'La Guerre des Rats',
    donneur: 'pintade',
    intro:
      'Les rats des champs grignotent mes épis et se moquent de mes rhumatismes. Ils nichent au sud-ouest, entre les rangs de maïs. Six. Montre-leur ce qu’une poule de la Basse-cour sait faire.',
    objectif: { type: 'rats', n: 6, texte: 'rats des champs vaincus' },
    fin: 'Les rats ont battu en retraite dans leurs galeries. Ils ne se moqueront plus de mes rhumatismes. Ils se moqueront d’autre chose, mais c’est un progrès.',
    recompense: { xp: 120, graines: 30 },
  },
  {
    id: 'grimoire',
    titre: 'Le Grimoire Déchiré',
    donneur: 'pintade',
    intro:
      'Le Grimoire du Grain Sacré a été déchiré par les corbeaux, et ses pages semées aux quatre coins des champs, et même dans le labyrinthe. Retrouve-en quatre : elles racontent l’histoire que personne ne me laisse jamais finir.',
    objectif: { type: 'pages', n: 4, texte: 'pages du grimoire trouvées' },
    fin: 'Tu les as lues ? Alors tu sais. Le Grain Sacré dort dans le Silo, et c’est Corbak le Noir qui en garde la clé.',
    recompense: { xp: 150, graines: 30 },
  },
  {
    id: 'plumes-noires',
    titre: 'Plumes Noires',
    donneur: 'pintade',
    intro:
      'Les corbeaux de Corbak patrouillent au nord-est et au sud-est. Ils sont rapides, ils sont méchants, et ils ont très mauvais goût en matière de dieux. Abats-en cinq.',
    objectif: { type: 'corbeaux', n: 5, texte: 'corbeaux vaincus' },
    fin: 'Cinq de moins ! Corbak doit être furieux. Excellent : un corbeau furieux fait des erreurs.',
    recompense: { xp: 180, graines: 40 },
  },
  {
    id: 'coeur-du-labyrinthe',
    titre: 'Le Cœur du Labyrinthe',
    donneur: 'pintade',
    intro:
      'Au cœur du labyrinthe de maïs, au nord, se dresse l’Épouvantail que les corbeaux vénèrent. Va le voir. Je veux savoir s’il est vraiment sage. Moi, je pense que c’est un sac de paille.',
    objectif: { type: 'lieu', cible: 'coeur', n: 1, texte: 'cœur du labyrinthe atteint' },
    fin: 'Il ne t’a rien dit ? Évidemment. C’est un sac de paille. Mais ne le répète pas aux corbeaux.',
    recompense: { xp: 150, graines: 30 },
  },
  {
    id: 'corbak',
    titre: 'Corbak le Noir',
    donneur: 'pintade',
    intro:
      'Il est temps. Corbak le Noir niche près du Silo, à l’est, et garde la clé. Il est fort, il est vif, il croasse comme un tonnerre enrhumé. Prends tes œufs, bats des ailes, et pousse ton plus beau cocorico.',
    objectif: { type: 'corbak', n: 1, texte: 'Corbak le Noir vaincu' },
    fin: 'La clé du Silo ! Le Grain Sacré n’a jamais été aussi proche. Les corbeaux t’appelleront désormais Briseuse de Corbeaux. Enfin, ils t’appelleront comme ça de loin.',
    recompense: { xp: 400, graines: 80, titre: 'Briseuse de Corbeaux' },
  },
])

/** Who says what once the whole story so far is done. */
export const EPILOGUE = Object.freeze({
  qui: 'pintade',
  texte:
    'La porte du Silo est rouillée et la clé tourne mal. Il faudra de l’huile… et du courage. Le Silo et la Ferme Abandonnée t’attendent : ce sera le Chapitre III. Reviens à la prochaine mise à jour.',
})

/** The Grimoire du Grain Sacré, page by page (ids g1… match the pages of the Champs, in reading order of the map). */
export const PAGES = Object.freeze([
  'Au commencement était le Grain. Et le Grain était bon. Le Grand Coq Céleste le picora, puis un deuxième, puis tous les autres. Tous, sauf un.',
  'Ce dernier grain, le Fermier le cacha au plus profond du Silo, derrière une porte que nul bec ne saurait ouvrir. Les anciens l’appelèrent le Grain Sacré. Le Fermier, lui, l’appelait « le grain de secours ».',
  'Puis vinrent les corbeaux, noirs et bavards. Ils trouvèrent l’Épouvantail planté au milieu du maïs et le prirent pour un dieu : il ne bougeait jamais, il devait donc être très sage.',
  'Le plus grand d’entre eux, Corbak, se proclama Grand Prêtre de l’Épouvantail. Il vola la clé du Silo au Fermier distrait et jura de la garder jusqu’à la fin des temps. Ou au moins jusqu’au goûter.',
  'Il est écrit qu’une poule viendra de la Basse-cour, le bec haut et la crête droite. Elle aura probablement faim. Elle reprendra la clé, et le Silo s’ouvrira.',
])

/** Where the quests of a giver happen, so the tracker can say where to go. */
export const giverOf = (quest) => quest.donneur
export const receiverOf = (quest) => quest.rendu ?? quest.donneur

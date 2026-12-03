/**
 * The story, in order: the quests, who gives them (`donneur`) and who takes
 * them back (`rendu`, the giver when absent), the people met on the way and
 * the pages of the Grimoire du Grain Sacré.
 *
 * objectif.type: counted from the moment the quest is accepted —
 *   'tas' (grain piles), 'mais' (corn piles), 'renardeaux', 'rats', 'corbeaux',
 *   'souris', 'chauves-souris', 'belettes', 'buses', 'chats', 'chouettes',
 *   'egouts' (sewer rats), 'araignees', 'oeufs' (exploding eggs that hit),
 *   'goupil', 'corbak', 'fouine', 'grandduc', 'brutus';
 * or true whatever the moment —
 *   'plumes' (golden feathers found), 'pages' (grimoire pages found),
 *   'notes' (notes of the Fermier found), 'almanach' (pages of the almanac found),
 *   'lettres' (letters of the Fermier found),
 *   'niveau' (level reached),
 *   'rencontre' (someone met: objectif.cible), 'lieu' (somewhere reached: objectif.cible).
 */

export const CHAPTERS = Object.freeze({
  'basse-cour': { numero: 'Chapitre I', titre: 'La Basse-cour' },
  champs: { numero: 'Chapitre II', titre: 'Les Champs de Maïs' },
  'silo-1': { numero: 'Chapitre III', titre: 'Le Silo' },
  ferme: { numero: 'Chapitre IV', titre: 'La Ferme Abandonnée' },
  maison: { numero: 'Saison 2 · Chapitre V', titre: 'L’Ombre du Fermier' },
})

/**
 * People of the story: name, how they introduce themselves, `genre` (f or m,
 * for « touche-la » or « touche-le »), what they say when they have nothing to give.
 */
export const PEOPLE = Object.freeze({
  archibald: {
    nom: 'Archibald',
    genre: 'm',
    titre: 'Archibald, le Vieux Coq',
    repos: 'Va, jeune plume. Mémé Pintade t’attend dans les Champs de Maïs, au-delà du portail de l’est. Et salue-la de ma part. De loin.',
  },
  pintade: {
    nom: 'Mémé Pintade',
    genre: 'f',
    titre: 'Mémé Pintade, oracle des épis',
    repos: 'Mes rhumatismes annoncent de la pluie. Ou des corbeaux. Avec mes rhumatismes, c’est souvent la même chose.',
  },
  epouvantail: {
    nom: 'Le Grand Épouvantail',
    genre: 'm',
    titre: 'Le Grand Épouvantail',
    repos: 'Le Grand Épouvantail ne dit rien. Il est très sage. Ou très en paille.',
  },
  pepin: {
    nom: 'Pépin',
    genre: 'm',
    titre: 'Pépin, souris repentie',
    repos: 'Je tiens les comptes de ta victoire. Pour l’instant : beaucoup de courage, quelques graines, zéro fouine. Continue.',
  },
  gaston: {
    nom: 'Gaston',
    genre: 'm',
    titre: 'Gaston, ver luisant',
    repos: 'Je brille, donc je suis. Enfin, surtout la nuit. Ici, c’est tout le temps la nuit, alors je suis beaucoup.',
  },
  barnabe: {
    nom: 'Barnabé',
    genre: 'm',
    titre: 'Barnabé, le bouc de la ferme',
    repos: 'Je rumine. Pas des idées noires : de l’herbe. Mais parfois les deux.',
  },
  mistigri: {
    nom: 'Mistigri',
    genre: 'm',
    titre: 'Mistigri, chat de la maison (retraité)',
    repos: 'Je ne chasse plus rien. Sauf les courants d’air, et encore, quand ils passent tout près.',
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

  // ---- Chapitre III : Le Silo ------------------------------------------------
  {
    id: 'porte-du-silo',
    titre: 'La Porte du Silo',
    donneur: 'pintade',
    rendu: 'pepin',
    intro:
      'La clé tourne mal ? Tiens, voilà de l’huile. De tournesol, première pression à froid : je la gardais pour ma salade. Graisse la serrure et entre dans le Silo. On raconte que quelqu’un y vit encore. Quelqu’un de gentil, j’espère : c’est plus facile à interroger.',
    objectif: { type: 'rencontre', cible: 'pepin', n: 1, texte: 'habitant du Silo rencontré' },
    fin: 'Une poule ! Ne me mange pas, je suis tout petit et plein d’os. Je m’appelle Pépin. J’étais le comptable de Dame Fouine, la Meunière. Elle m’a renvoyé parce que je comptais trop bien.',
    recompense: { xp: 150, graines: 30 },
  },
  {
    id: 'souris-grises',
    titre: 'Les Souris Grises',
    donneur: 'pepin',
    intro:
      'Dame Fouine a pris le Silo, et ses souris grises montent la garde au rez-de-grain. Elles sont petites, mais elles mordent en bande. Huit, et elles comprendront que le vent a tourné.',
    objectif: { type: 'souris', n: 8, texte: 'souris grises vaincues' },
    fin: 'Huit ! J’ai tout noté. Je note toujours tout. C’est pour ça que je n’ai plus de travail.',
    recompense: { xp: 250, graines: 40 },
  },
  {
    id: 'la-grille',
    titre: 'La Grille Rouillée',
    donneur: 'pepin',
    rendu: 'gaston',
    intro:
      'L’échelle du premier étage est derrière une grille, au nord. Le levier qui la lève est caché derrière les sacs, à l’ouest : Dame Fouine n’aime pas qu’on monte. Là-haut, il fait noir comme dans un terrier. Cherche Gaston : lui, il éclaire.',
    objectif: { type: 'rencontre', cible: 'gaston', n: 1, texte: 'Gaston rencontré au premier étage' },
    fin: 'Bonsoir ! Ou bonjour ? Ici, on ne sait jamais. Je suis Gaston, ver luisant de mon état. Je suis la seule lumière de l’étage, alors on vient souvent me voir. Surtout les papillons.',
    recompense: { xp: 200, graines: 30 },
  },
  {
    id: 'ailes-de-cuir',
    titre: 'Les Ailes de Cuir',
    donneur: 'gaston',
    intro:
      'Les chauves-souris de l’étage me prennent pour une veilleuse. Elles volent dans le noir et attaquent tout ce qui bouge. Toi, par exemple. Abats-en six, et reste près des lanternes : on y voit venir les coups.',
    objectif: { type: 'chauves-souris', n: 6, texte: 'chauves-souris vaincues' },
    fin: 'Six de moins ! L’étage est presque calme. On entend même les souris ronfler.',
    recompense: { xp: 300, graines: 40 },
  },
  {
    id: 'carnet-du-fermier',
    titre: 'Le Carnet du Fermier',
    donneur: 'gaston',
    intro:
      'Le Fermier tenait un carnet. Quand Dame Fouine l’a chassé, les pages se sont envolées dans tout le Silo, surtout dans le noir de cet étage. Retrouve-en quatre : elles disent ce qui est arrivé au Grain Sacré.',
    objectif: { type: 'notes', n: 4, texte: 'notes du Fermier trouvées' },
    fin: 'Alors c’est vrai : le Grain Sacré est tout en haut, et Dame Fouine le garde comme un trésor. Ou comme un casse-croûte. Avec elle, c’est la même chose.',
    recompense: { xp: 350, graines: 40 },
  },
  {
    id: 'dame-fouine',
    titre: 'Dame Fouine la Meunière',
    donneur: 'gaston',
    intro:
      'L’échelle du sommet est au nord, derrière une grille que trois leviers lèvent ensemble : un à l’ouest, un à l’est, un tout au nord-ouest. Là-haut t’attendent Dame Fouine et ses belettes. Elle est vive, elle est rusée, et quand elle se fâche, elle frappe encore plus vite : ne monte pas avant le niveau 14, garde tes œufs et ta tornade. Je t’éclairerais bien le chemin, mais j’ai peur.',
    objectif: { type: 'fouine', n: 1, texte: 'Dame Fouine vaincue' },
    fin: 'Tu as vaincu Dame Fouine ! Et le Grain Sacré ? Comment ça, « la moitié » ? Tu veux dire qu’il est coupé en deux ? Oh, que c’est contrariant. Pour la peine, on t’appellera Gardienne du Demi-Grain.',
    recompense: { xp: 700, graines: 150, titre: 'Gardienne du Demi-Grain' },
  },

  // ---- Chapitre IV : La Ferme Abandonnée ------------------------------------
  {
    id: 'sur-la-piste',
    titre: 'Sur la Piste du Grand-Duc',
    donneur: 'gaston',
    rendu: 'barnabe',
    intro:
      'Le Grand-Duc est parti vers l’est, au-delà des Champs. Un vieux chemin y mène, au bout des Champs, derrière les ronces. Elles s’écarteront pour toi : elles ont entendu parler de Dame Fouine. Là-bas, dans la Ferme Abandonnée, vit encore quelqu’un, paraît-il. Un barbu.',
    objectif: { type: 'rencontre', cible: 'barnabe', n: 1, texte: 'habitant de la Ferme rencontré' },
    fin: 'Une poule ! Ici ! Personne ne vient jamais ici. Je suis Barnabé, le bouc de la ferme. Quand le Fermier est parti, les bêtes sont parties aussi. Moi, je suis resté : je n’avais rien de prévu.',
    recompense: { xp: 300, graines: 50 },
  },
  {
    id: 'les-buses',
    titre: 'Les Buses de la Cour',
    donneur: 'barnabe',
    intro:
      'Les buses tournent au-dessus de la cour et piquent sur tout ce qui a des plumes. Ce qui, sans vouloir te vexer, est ton cas. Abats-en six, qu’on puisse brouter tranquille.',
    objectif: { type: 'buses', n: 6, texte: 'buses vaincues' },
    fin: 'Six ! Le ciel est plus calme. Enfin, autant qu’un ciel peut l’être quand un Grand-Duc y traîne.',
    recompense: { xp: 400, graines: 50 },
  },
  {
    id: 'almanach',
    titre: 'L’Almanach du Fermier',
    donneur: 'barnabe',
    intro:
      'Le Fermier consultait son Almanach pour tout : semer, récolter, se lever, se recoucher. Le vent en a dispersé les pages dans la ferme. Rapporte-m’en quatre : on y parle du Grand-Duc, et de ce qu’il aime.',
    objectif: { type: 'almanach', n: 4, texte: 'pages de l’Almanach trouvées' },
    fin: 'Tout ce qui brille, hein ? Boutons, cuillères, grains dorés… Le Grand-Duc collectionne. Et ta moitié de Grain Sacré brille beaucoup. Garde-la bien au chaud sous ton aile.',
    recompense: { xp: 450, graines: 50 },
  },
  {
    id: 'les-matous',
    titre: 'Les Matous Mercenaires',
    donneur: 'barnabe',
    intro:
      'Le Grand-Duc a engagé des chats de gouttière pour garder la grange. Des mercenaires : ils travaillent pour des souris. Littéralement, il les paie en souris. Montre-leur que les poules ne sont pas au menu. Cinq.',
    objectif: { type: 'chats', n: 5, texte: 'chats de gouttière vaincus' },
    fin: 'Ils ont filé sur les toits en jurant. Les chats jurent beaucoup. Surtout quand ils perdent contre une poule.',
    recompense: { xp: 500, graines: 60 },
  },
  {
    id: 'les-chouettes',
    titre: 'Les Guetteuses du Verger',
    donneur: 'barnabe',
    intro:
      'Les chouettes font le guet dans le verger, au nord-est. Elles voient tout la nuit, et ici, c’est toujours la nuit. Tant qu’elles veillent, le Grand-Duc sait où tu es. Six.',
    objectif: { type: 'chouettes', n: 6, texte: 'chouettes vaincues' },
    fin: 'Le verger dort enfin. Le Grand-Duc est seul, maintenant. Seul, et très, très grand.',
    recompense: { xp: 550, graines: 60 },
  },
  {
    id: 'grand-duc',
    titre: 'Le Grand-Duc',
    donneur: 'barnabe',
    intro:
      'Il perche dans le vieux chêne, au sud-est. Quand il prend son envol, regarde le sol : son ombre te dira où il va tomber. Écarte-toi, et frappe quand il se pose. Niveau 18 conseillé, et des œufs plein les poches.',
    objectif: { type: 'grandduc', n: 1, texte: 'Grand-Duc vaincu' },
    fin: 'Il s’enfuit dans la nuit… et il a lâché ceci. L’autre moitié du Grain Sacré ! Les deux moitiés se recollent toutes seules, dans un grand « clic » doré. Le Grain Sacré. Entier. Je ne pensais pas voir ça avant ma retraite. Je suis déjà à la retraite, mais quand même.',
    recompense: { xp: 900, graines: 200 },
  },
  {
    id: 'retour-du-grain',
    titre: 'Le Retour du Grain',
    donneur: 'barnabe',
    rendu: 'archibald',
    intro:
      'Ce grain-là appartient à la Basse-cour. Rapporte-le à ton vieux coq, Archibald. Et dis-lui que Barnabé le salue. Il comprendra. Ou pas : il est un peu sourd.',
    objectif: { type: 'rencontre', cible: 'archibald', n: 1, texte: 'Grain Sacré rapporté à Archibald' },
    fin: 'Le… le Grain Sacré ? Entier ? Je l’ai cherché toute ma vie, et c’est une poule de la Basse-cour qui me le rapporte. Barnabé te salue ? Ce vieux bouc ! Les bardes chanteront ce jour. Désormais, on t’appellera Reine du Grain Sacré.',
    recompense: { xp: 1000, graines: 250, titre: 'Reine du Grain Sacré' },
  },

  // ---- Saison 2 · Chapitre V : L’Ombre du Fermier --------------------------
  {
    id: 'lumiere-chez-le-fermier',
    titre: 'Une Lumière chez le Fermier',
    donneur: 'archibald',
    rendu: 'mistigri',
    intro:
      'Le Fermier est revenu. Sa maison, au nord-est de la Ferme Abandonnée, est éclairée toutes les nuits. Va voir ce qu’il mijote. Et ne te fais pas voir : un Fermier qui voit une poule pense tout de suite à la casserole.',
    objectif: { type: 'rencontre', cible: 'mistigri', n: 1, texte: 'habitant de la maison rencontré' },
    fin: 'Une poule, chez le Fermier ? Tu as du cran. Je suis Mistigri, le chat de la maison. À la retraite. Je ne chasse plus rien, je surveille. Surtout l’intérieur de mes paupières.',
    recompense: { xp: 500, graines: 80 },
  },
  {
    id: 'pas-de-loup',
    titre: 'À Pas de Loup',
    donneur: 'mistigri',
    intro:
      'Le Fermier fait sa ronde avec sa lanterne. S’il te voit, il te pose dehors, devant la porte, en grommelant. Quand sa lumière approche, cache-toi dans un panier. Va jusqu’à la cuisine, à l’ouest, sans te faire prendre. Ou en te faisant prendre, mais moins.',
    objectif: { type: 'lieu', cible: 'cuisine', n: 1, texte: 'cuisine atteinte' },
    fin: 'La cuisine ! Elle sent la soupe et le complot. Tu es douée : tu marches comme un chat. Enfin, comme une poule qui aurait pris des cours.',
    recompense: { xp: 600, graines: 80 },
  },
  {
    id: 'courrier',
    titre: 'Le Courrier du Fermier',
    donneur: 'mistigri',
    intro:
      'Le Fermier reçoit du courrier qu’il ne range jamais. Moi, je dors dessus. Les lettres traînent dans toute la maison : bureau, chambre, salon, cuisine… Trouves-en quatre. Elles disent pourquoi il est revenu.',
    objectif: { type: 'lettres', n: 4, texte: 'lettres du Fermier trouvées' },
    fin: '« Retrouver une poule »… Je n’aime pas cette phrase. Une poule nourrie au Grain Sacré, pour un concours de poule au pot. C’est toi, la poule. Il faut lui prendre sa recette.',
    recompense: { xp: 700, graines: 80 },
  },
  {
    id: 'rats-de-cave',
    titre: 'Les Rats de la Cave',
    donneur: 'mistigri',
    intro:
      'La recette est à la cave. L’escalier part de la cuisine. En bas, des rats d’égout mangent le pain du Fermier, et le Fermier accuse le chat. Moi. Fais-en six de moins, que je retrouve ma réputation.',
    objectif: { type: 'egouts', n: 6, texte: 'rats d’égout vaincus' },
    fin: 'Six ! Le Fermier va enfin me présenter des excuses. Non, je plaisante. Mais il me donnera peut-être du jambon.',
    recompense: { xp: 750, graines: 90 },
  },
  {
    id: 'toiles',
    titre: 'Les Toiles de la Cave',
    donneur: 'mistigri',
    intro:
      'Les araignées de la cave ont tissé partout, même sur Brutus, qui ne bouge pas beaucoup quand il dort. Elles mordent, et elles ont huit yeux pour te voir venir. Cinq.',
    objectif: { type: 'araignees', n: 5, texte: 'araignées vaincues' },
    fin: 'Le chemin de Brutus est dégagé. Je ne sais pas si c’est une bonne nouvelle.',
    recompense: { xp: 800, graines: 90 },
  },
  {
    id: 'brutus',
    titre: 'Brutus',
    donneur: 'mistigri',
    intro:
      'Au fond de la cave, Brutus, le chien du Fermier, garde le livre de recettes. Il fonce sur tout ce qui bouge. Quand il gronde et baisse la tête, une ligne rouge te montre sa course : écarte-toi, et frappe quand il s’arrête. Niveau 22 conseillé.',
    objectif: { type: 'brutus', n: 1, texte: 'Brutus vaincu' },
    fin: 'Tu as la recette ! Page 47 : « Poule au pot du dimanche ». Arrache-la. Voilà. Le Fermier fera une soupe aux cailloux. On t’appellera désormais Ennemie de la Casserole.',
    recompense: { xp: 1400, graines: 250, titre: 'Ennemie de la Casserole' },
  },
])

/** Who says what once the whole story so far is done. */
export const EPILOGUE = Object.freeze({
  qui: 'mistigri',
  texte:
    'Le Fermier a cherché sa recette toute la nuit, puis il a fait une soupe aux cailloux. Mais ce matin, il a parlé de la Foire du Canton, dimanche, au village, où viendront toutes les poules de la région. Toutes. Ce sera le Chapitre VI : La Foire du Canton. Reviens à la prochaine mise à jour.',
})

/** The Grimoire du Grain Sacré, page by page (ids g1… match the pages of the Champs, in reading order of the map). */
export const PAGES = Object.freeze([
  'Au commencement était le Grain. Et le Grain était bon. Le Grand Coq Céleste le picora, puis un deuxième, puis tous les autres. Tous, sauf un.',
  'Ce dernier grain, le Fermier le cacha au plus profond du Silo, derrière une porte que nul bec ne saurait ouvrir. Les anciens l’appelèrent le Grain Sacré. Le Fermier, lui, l’appelait « le grain de secours ».',
  'Puis vinrent les corbeaux, noirs et bavards. Ils trouvèrent l’Épouvantail planté au milieu du maïs et le prirent pour un dieu : il ne bougeait jamais, il devait donc être très sage.',
  'Le plus grand d’entre eux, Corbak, se proclama Grand Prêtre de l’Épouvantail. Il vola la clé du Silo au Fermier distrait et jura de la garder jusqu’à la fin des temps. Ou au moins jusqu’au goûter.',
  'Il est écrit qu’une poule viendra de la Basse-cour, le bec haut et la crête droite. Elle aura probablement faim. Elle reprendra la clé, et le Silo s’ouvrira.',
])

/** The notebook of the Fermier, read in the order the notes are found (ids n… on the floors of the Silo). */
export const NOTES = Object.freeze([
  'Lundi. J’ai rangé le grain de secours tout en haut du Silo. Personne n’ira le chercher là-haut. Surtout pas moi : l’échelle grince.',
  'Mardi. Des souris dans le Silo. J’ai engagé une fouine pour les chasser. Elle a l’air honnête. Elle porte un tablier.',
  'Mercredi. La fouine a mangé trois souris, deux sacs de farine et mon casse-croûte. Elle dit qu’elle est meunière, maintenant. Les autres souris travaillent pour elle.',
  'Jeudi. La fouine a fermé les grilles et ne veut plus me rendre le grain de secours. Elle dit qu’il est « à moitié à elle ». Je n’ai pas compris quelle moitié.',
  'Vendredi. Tant pis, j’achèterai du grain en ville. Si une poule lit ceci : le grain de secours est un peu sacré. Ne le donne pas à la fouine. Ni à Archibald.',
])

/** The Fermier's almanac, read in the order its pages are found (ids a… at the Ferme Abandonnée). */
export const ALMANAC = Object.freeze([
  'Janvier. Si le coq chante avant l’aube, il fera jour. S’il chante après, il fera jour quand même.',
  'Mars. Semer quand la lune est pleine. Ou quand on y pense.',
  'Juin. Le Grand-Duc revient nicher dans le vieux chêne. Ne pas le déranger : il a très mauvais caractère et de très grandes serres.',
  'Septembre. Le Grand-Duc aime tout ce qui brille : boutons, cuillères, grains dorés. Ranger le grain de secours au Silo. Bien fermer.',
  'Décembre. Si le Grand-Duc hulule trois fois, il gèlera. S’il hulule quatre fois, il a un rhume.',
])

/** The Fermier's letters, read in the order they are found (ids m… in his house). */
export const LETTERS = Object.freeze([
  'Cher cousin, la ferme te manque ? Reviens donc ! Le grand concours de la Poule au Pot a lieu à la Foire du Canton, dimanche en huit. Gérard.',
  'Facture. Un sac de grain de secours : impayé. Une lanterne : impayée. Un chien : impayé, mais il n’a pas l’air de s’en soucier.',
  'Cher Monsieur, nous avons le regret de vous informer que votre poule n’a pas été retenue au concours de l’an dernier. Motif : elle a mordu le jury.',
  'Note pour moi-même : une poule nourrie au Grain Sacré ferait la meilleure poule au pot du canton. Retrouver ce grain. Retrouver une poule.',
  'Cher Gérard, j’ai la recette. Page 47. Je la garde à la cave, avec Brutus. Personne ne s’approchera de Brutus. Même pas moi.',
])

/**
 * Daily chores (« corvées du jour »): each person the hen has met offers one
 * a day, picked from their list by the date (game/progress.js, dailyOf).
 * Counted like quests, from the moment accepted; `type` is one of TOTALS.
 */
export const DAILY = Object.freeze({
  archibald: [
    {
      id: 'renardeaux',
      titre: 'Les Renardeaux du Jour',
      type: 'renardeaux',
      n: 6,
      texte: 'renardeaux chassés',
      intro: 'Les renardeaux sont revenus rôder au sud. Ils reviennent toujours : c’est leur seul talent. Chasses-en six.',
      recompense: { xp: 80, graines: 15 },
    },
    {
      id: 'tas',
      titre: 'Le Grand Picorage',
      type: 'tas',
      n: 8,
      texte: 'tas de graines picorés',
      intro: 'Une poule qui ne picore pas est une poule qui rouille. Huit tas, n’importe où, et ne laisse rien.',
      recompense: { xp: 70, graines: 20 },
    },
  ],
  pintade: [
    {
      id: 'rats',
      titre: 'Les Rats du Jour',
      type: 'rats',
      n: 6,
      texte: 'rats des champs vaincus',
      intro: 'Les rats sont revenus dans mes épis. Ils ont dû apprendre que tu étais occupée ailleurs. Six.',
      recompense: { xp: 160, graines: 30 },
    },
    {
      id: 'corbeaux',
      titre: 'Les Corbeaux du Jour',
      type: 'corbeaux',
      n: 4,
      texte: 'corbeaux vaincus',
      intro: 'Mes rhumatismes annoncent des corbeaux. Mes rhumatismes ont toujours raison. Quatre.',
      recompense: { xp: 180, graines: 30 },
    },
    {
      id: 'mais',
      titre: 'La Dégustation',
      type: 'mais',
      n: 8,
      texte: 'tas de maïs picorés',
      intro: 'Picore huit tas de maïs et dis-moi s’il est bon cette année. Moi, je n’ai plus les dents. Je n’en ai jamais eu, remarque.',
      recompense: { xp: 140, graines: 40 },
    },
  ],
  pepin: [
    {
      id: 'souris',
      titre: 'Le Recensement',
      type: 'souris',
      n: 8,
      texte: 'souris grises vaincues',
      intro: 'Les souris grises recrutent. J’ai compté huit nouvelles têtes au rez-de-grain. Je compte toujours tout. Huit.',
      recompense: { xp: 260, graines: 40 },
    },
  ],
  gaston: [
    {
      id: 'chauves-souris',
      titre: 'La Veilleuse',
      type: 'chauves-souris',
      n: 6,
      texte: 'chauves-souris vaincues',
      intro: 'Les chauves-souris me prennent encore pour une veilleuse. Abats-en six, que je puisse briller en paix.',
      recompense: { xp: 320, graines: 45 },
    },
    {
      id: 'grain-renverse',
      titre: 'Le Grain Renversé',
      type: 'tas',
      n: 6,
      texte: 'tas de grain picorés',
      intro: 'Il traîne du grain partout dans le Silo, et personne ne le picore : les souris ont peur du noir. Six tas.',
      recompense: { xp: 200, graines: 40 },
    },
  ],
  barnabe: [
    {
      id: 'buses',
      titre: 'Le Ciel Dégagé',
      type: 'buses',
      n: 5,
      texte: 'buses vaincues',
      intro: 'Les buses sont revenues tourner au-dessus de mon pré. Elles m’empêchent de ruminer. Cinq.',
      recompense: { xp: 450, graines: 60 },
    },
    {
      id: 'chats',
      titre: 'Les Matous du Jour',
      type: 'chats',
      n: 4,
      texte: 'chats de gouttière vaincus',
      intro: 'Des chats de gouttière cherchent du travail depuis que le Grand-Duc est parti. Montre-leur qu’il n’y en a pas. Quatre.',
      recompense: { xp: 470, graines: 60 },
    },
    {
      id: 'chouettes',
      titre: 'Les Insomniaques',
      type: 'chouettes',
      n: 4,
      texte: 'chouettes vaincues',
      intro: 'Les chouettes du verger hululent toute la nuit. Moi, je voudrais dormir. Quatre, et je te devrai une sieste.',
      recompense: { xp: 500, graines: 60 },
    },
  ],
  mistigri: [
    {
      id: 'egouts',
      titre: 'La Cave Propre',
      type: 'egouts',
      n: 5,
      texte: 'rats d’égout vaincus',
      intro: 'Les rats d’égout remontent toujours. Cinq de moins, et le Fermier ne m’accusera pas aujourd’hui.',
      recompense: { xp: 600, graines: 70 },
    },
    {
      id: 'araignees',
      titre: 'Le Grand Ménage',
      type: 'araignees',
      n: 4,
      texte: 'araignées vaincues',
      intro: 'Les araignées retissent leurs toiles chaque nuit. Quatre, que la cave reste praticable.',
      recompense: { xp: 650, graines: 70 },
    },
  ],
})

/** Where the quests of a giver happen, so the tracker can say where to go. */
export const giverOf = (quest) => quest.donneur
export const receiverOf = (quest) => quest.rendu ?? quest.donneur

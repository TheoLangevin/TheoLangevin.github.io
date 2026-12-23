// Toutes les données de jeu : on peut équilibrer ou ajouter du contenu ici sans toucher au code.

export const NOURRITURE = {
  biberon:   { nom: 'Biberon', faim: 38, soif: 25, joie: 12, rumen: 6, prix: 0, niv: 1, agneau: true, desc: 'Du lait tiède. Réservé aux agneaux.' },
  foin:      { nom: 'Foin', faim: 16, soif: -3, joie: 2, rumen: 11, prix: 0, niv: 1, desc: 'La base de tout. À volonté, et excellent pour la rumination.' },
  carotte:   { nom: 'Carotte', faim: 9, soif: 3, joie: 7, rumen: 0, prix: 4, niv: 1, desc: 'Croquante. À cultiver au potager.' },
  granules:  { nom: 'Granulés', faim: 26, soif: -8, joie: 6, rumen: -17, prix: 5, niv: 1, desc: 'Très nourrissants, mais trop de grain ballonne.' },
  pomme:     { nom: 'Pomme', faim: 11, soif: 5, joie: 10, rumen: -6, prix: 6, niv: 2, desc: 'Sucrée. Une de temps en temps.' },
  pissenlit: { nom: 'Pissenlit', faim: 6, soif: 2, joie: 9, rumen: 5, prix: 3, niv: 2, desc: 'Se cueille au pré à la belle saison.' },
  luzerne:   { nom: 'Luzerne', faim: 15, soif: 1, joie: 6, rumen: 7, prix: 6, niv: 3, desc: 'Riche en protéines : la laine pousse mieux.', laine: 1 },
  betterave: { nom: 'Betterave', faim: 14, soif: 5, joie: 8, rumen: -2, prix: 7, niv: 4, desc: 'Se mange, ou teint la laine en rose.' },
  myrtille:  { nom: 'Myrtilles', faim: 5, soif: 4, joie: 13, rumen: -2, prix: 9, niv: 5, desc: 'Une friandise, ou une teinture violette.' },
  citrouille:{ nom: 'Citrouille', faim: 20, soif: 9, joie: 9, rumen: 2, prix: 12, niv: 6, desc: 'Un festin d’automne.' },
  biscuit:   { nom: 'Biscuit au miel', faim: 8, soif: -5, joie: 18, rumen: -9, prix: 10, niv: 3, desc: 'La récompense rêvée pour apprendre un tour.' },
};

export const CULTURES = {
  carotte:   { nom: 'Carottes', h: 0.25, donne: 4, prix: 5, niv: 4, c: '#f08a3c' },
  pissenlit: { nom: 'Pissenlits', h: 0.1, donne: 3, prix: 3, niv: 4, c: '#f7d04a' },
  oignon:    { nom: 'Oignons', h: 0.75, donne: 3, prix: 6, niv: 6, c: '#d99a4e', teinture: 'jaune', desc: 'Pour teindre en jaune. Jamais à manger : l’oignon est toxique pour les brebis.' },
  betterave: { nom: 'Betteraves', h: 1, donne: 3, prix: 8, niv: 5, c: '#a5305c', teinture: 'rose' },
  luzerne:   { nom: 'Luzerne', h: 1.5, donne: 5, prix: 8, niv: 5, c: '#8f7fd0' },
  guede:     { nom: 'Guède', h: 3, donne: 3, prix: 10, niv: 7, c: '#5f8fd8', teinture: 'bleu', desc: 'La plante du bleu pastel. Pour la teinture.' },
  thym:      { nom: 'Thym', h: 2, donne: 3, prix: 8, niv: 5, c: '#9a8fc0', desc: 'Pour les tisanes quand elle s’enrhume.' },
  myrtille:  { nom: 'Myrtilles', h: 5, donne: 6, prix: 14, niv: 8, c: '#5a56a8', teinture: 'violet' },
  citrouille:{ nom: 'Citrouille', h: 10, donne: 2, prix: 15, niv: 8, c: '#f08a2c' },
};
export const RECETTES_TEINTURE = {
  rose: { betterave: 2 }, jaune: { oignon: 2 }, bleu: { guede: 2 }, violet: { myrtille: 3 },
  vert: { oignon: 1, guede: 1 }, corail: { betterave: 1, oignon: 1 }, nuit: { guede: 2, myrtille: 2 },
};

export const SOINS = {
  thym:       { nom: 'Tisane de thym', soigne: 'rhume', desc: 'Au miel, bien chaude.', prix: 8 },
  bicarbonate:{ nom: 'Eau pétillante au bicarbonate', soigne: 'ballonnement', desc: 'Fait passer les gaz du rumen.', prix: 8 },
  vermifuge:  { nom: 'Vermifuge', soigne: 'parasites', desc: 'Contre les vers de l’herbe.', prix: 14 },
  bandage:    { nom: 'Baume et bandage', soigne: 'boiterie', desc: 'Après avoir limé les sabots.', prix: 10 },
  compresse:  { nom: 'Compresse fraîche', soigne: 'coupdechaud', desc: 'Fait redescendre la température.', prix: 6 },
};
export const MALADIES = {
  rhume:       { nom: 'un rhume', signes: 'Elle éternue, nez rouge, un peu de fièvre.', conseil: 'Tisane de thym, au chaud, et un vêtement si elle est tondue.' },
  ballonnement:{ nom: 'un ballonnement', signes: 'Ventre gonflé, elle ne rumine plus.', conseil: 'Bicarbonate, foin, et des caresses sur le ventre.' },
  parasites:   { nom: 'des parasites', signes: 'Intérieur des paupières pâle, elle maigrit.', conseil: 'Vermifuge, puis une litière propre.' },
  boiterie:    { nom: 'un sabot douloureux', signes: 'Elle boite, les sabots sont trop longs.', conseil: 'Limer les sabots, puis baume et bandage.' },
  coupdechaud: { nom: 'un coup de chaud', signes: 'Elle halète, température élevée.', conseil: 'Compresse, eau, ombre… et une tonte.' },
};

// Tricots : pelotes nécessaires, chaleur, prix de vente, motif de mailles à suivre (e = endroit, v = envers)
export const TRICOTS = {
  bandeau:   { nom: 'Bandeau', pelotes: 1, chaud: 2, vente: 26, niv: 6, place: 'tete', rang: 10 },
  echarpe:   { nom: 'Écharpe', pelotes: 2, chaud: 4, vente: 48, niv: 6, place: 'cou', rang: 14 },
  bonnet:    { nom: 'Bonnet à pompon', pelotes: 2, chaud: 4, vente: 52, niv: 7, place: 'tete', rang: 14 },
  chaussettes:{ nom: 'Chaussettes', pelotes: 3, chaud: 3, vente: 74, niv: 8, place: 'pattes', rang: 18 },
  pull:      { nom: 'Pull-over', pelotes: 5, chaud: 12, vente: 135, niv: 9, place: 'corps', rang: 24 },
};
export const ACCESSOIRES = {
  noeud:      { nom: 'Nœud papillon', prix: 40, niv: 2, place: 'tete' },
  noel:       { nom: 'Bonnet de Noël', prix: 60, niv: 1, place: 'tete', chaud: 4, saison: 'noel' },
  paille:     { nom: 'Chapeau de paille', prix: 70, niv: 4, place: 'tete', frais: 4 },
  fleurs:     { nom: 'Couronne de fleurs', prix: 90, niv: 5, place: 'tete' },
  lunettes:   { nom: 'Lunettes rondes', prix: 85, niv: 6, place: 'yeux' },
  beret:      { nom: 'Béret', prix: 95, niv: 7, place: 'tete', chaud: 2 },
  couronne:   { nom: 'Couronne royale', prix: 400, niv: 12, place: 'tete' },
};
export const COLLIERS = [['#c8324f', 'Rouge'], ['#2f7fc1', 'Bleu'], ['#e6a020', 'Moutarde'], ['#3f8f5a', 'Sapin'], ['#8a5cc2', 'Prune'], ['#3a3340', 'Ardoise']];

export const DECO = {
  tapis_rond:  { nom: 'Tapis tressé', slot: 'sol', prix: 60, niv: 3, confort: 3 },
  tapis_rouge: { nom: 'Tapis à carreaux', slot: 'sol', prix: 90, niv: 5, confort: 4 },
  tapis_lune:  { nom: 'Tapis de lune', slot: 'sol', prix: 160, niv: 9, confort: 6 },
  fanions:     { nom: 'Fanions', slot: 'plafond', prix: 50, niv: 2, confort: 2 },
  ampoules:    { nom: 'Guirlande lumineuse', slot: 'plafond', prix: 110, niv: 4, confort: 4 },
  tableau_mer: { nom: 'Tableau de montagne', slot: 'mur', prix: 80, niv: 4, confort: 3 },
  horloge:     { nom: 'Horloge à coucou', slot: 'mur', prix: 130, niv: 6, confort: 3 },
  etoile:      { nom: 'Grande étoile', slot: 'mur', prix: 70, niv: 3, confort: 3 },
  sapin:       { nom: 'Sapin décoré', slot: 'coin', prix: 120, niv: 1, confort: 5 },
  poele:       { nom: 'Poêle à bois', slot: 'coin', prix: 260, niv: 7, confort: 6, chaud: 7 },
  tournesol:   { nom: 'Pot de tournesols', slot: 'coin', prix: 75, niv: 3, confort: 3 },
};
export const SLOTS = { sol: 'Au sol', mur: 'Au mur', plafond: 'Au plafond', coin: 'Dans le coin' };

export const TOURS = {
  bele: { nom: 'Chante', niv: 5, anim: 'bele' }, tourne: { nom: 'Tourne', niv: 5, anim: 'tourne' },
  patte: { nom: 'Donne la patte', niv: 5, anim: 'patte' }, assis: { nom: 'Assise', niv: 6, anim: 'assis' },
  hop: { nom: 'Saute', niv: 6, anim: 'hop' }, salut: { nom: 'Salue', niv: 8, anim: 'salut' }, danse: { nom: 'Danse', niv: 10, anim: 'danse' },
};

export const JEUX = {
  saut:      { nom: 'Saute-mouton', niv: 2, energie: 9, desc: 'Un tap pour sauter, un second en l’air. Attrape les grelots.' },
  cueillette:{ nom: 'La cueillette', niv: 3, energie: 8, desc: 'Glisse pour attraper les fruits, évite les cailloux.' },
  chorale:   { nom: 'La chorale', niv: 5, energie: 5, desc: 'Répète la mélodie bêlée par les moutons.' },
  troupeau:  { nom: 'Le troupeau', niv: 7, energie: 8, desc: 'Guide le chien pour rentrer tout le monde à l’enclos.' },
};

// Ce que chaque niveau de complicité ouvre
export const PALIERS = {
  2: 'Le pré, la balle et Saute-mouton', 3: 'Le bain et La cueillette', 4: 'Le potager', 5: 'Les tours, l’examen et La chorale',
  6: 'La tonte et l’atelier laine', 7: 'La teinture et Le troupeau', 8: 'Les chaussettes et les myrtilles', 9: 'Le pull-over', 10: 'La danse', 12: 'La couronne royale',
};
export const OUVRE = { pre: 2, balle: 2, bain: 3, potager: 4, tours: 5, examen: 5, tonte: 6, atelier: 6, teinture: 7, commandes: 6 };
export const seuil = (n) => Math.round(26 * Math.pow(n - 1, 1.62)); // complicité totale pour atteindre le niveau n

export const SAVOIRS = [
  ['Mémoire d’éléphant', 'Une brebis peut reconnaître une cinquantaine de visages de moutons, et s’en souvenir pendant deux ans.'],
  ['Des pupilles à l’horizontale', 'Ses pupilles en fente couchée lui donnent un champ de vision d’environ 300 degrés : elle voit presque derrière elle.'],
  ['Quatre estomacs en un', 'Rumen, réseau, feuillet, caillette : elle avale vite, puis remâche tranquillement couchée. C’est la rumination.'],
  ['Debout en une heure', 'Un agneau en forme se lève et cherche à téter dans l’heure qui suit sa naissance.'],
  ['Pas de dents en haut', 'À l’avant, la mâchoire du haut n’a pas d’incisives mais un bourrelet dur, contre lequel elle coupe l’herbe.'],
  ['39 °C, tout va bien', 'La température normale d’une brebis tourne autour de 39 °C. Un humain serait au lit !'],
  ['Une laine qui ne s’arrête pas', 'La laine des races domestiques pousse sans fin : il faut les tondre au moins une fois par an.'],
  ['Shrek, le mouton fugueur', 'En Nouvelle-Zélande, Shrek s’est caché six ans des tondeurs. À son retour, sa toison pesait 27 kg.'],
  ['Un pull qui respire', 'La laine peut absorber environ 30 % de son poids en eau sans paraître mouillée, et elle tient chaud même humide.'],
  ['La lanoline', 'La laine est naturellement grasse. Cette graisse, la lanoline, l’imperméabilise et sert à fabriquer des baumes.'],
  ['Lire dans la paupière', 'Les éleveurs regardent la couleur de l’intérieur de la paupière : rose vif c’est bon signe, pâle peut révéler des vers.'],
  ['Gare au grain', 'Trop de céréales d’un coup rend le rumen acide et fait gonfler le ventre. Le foin doit rester la base.'],
  ['Jamais seule', 'La brebis est un animal de troupeau : isolée, son cœur s’accélère. La présence d’un visage connu l’apaise.'],
  ['Oignon interdit', 'Oignons et brebis ne font pas bon ménage : en quantité, ils abîment ses globules rouges.'],
  ['Le langage des oreilles', 'Oreilles souples sur les côtés : détendue. Pointées en arrière : inquiète. Elles bougent sans arrêt.'],
  ['Dolly', 'Née en Écosse en 1996, la brebis Dolly est le premier mammifère cloné à partir d’une cellule adulte.'],
];

export const BADGES = {
  premier: ['Bienvenue au monde', 'Accompagner la naissance de Bouclette', (S) => S.stats.naissance >= 1],
  caresses: ['Main douce', 'Faire 100 caresses', (S) => S.stats.caresse >= 100],
  coin: ['Juste là !', 'Trouver son endroit préféré', (S) => S.stats.coinTrouve >= 1],
  repas: ['Table ouverte', 'Servir 50 repas', (S) => S.stats.repas >= 50],
  gouts: ['Fin palais', 'Découvrir tous ses goûts', (S) => Object.keys(S.gouts).length >= 9],
  propre: ['Comme un sou neuf', 'Terminer 5 bains', (S) => S.stats.bain >= 5],
  tonte: ['Première toison', 'Tondre Bouclette', (S) => S.stats.tonte >= 1],
  tonte5: ['Maître tondeur', 'Réussir 5 tontes sans stress', (S) => S.stats.tonteDouce >= 5],
  tricot: ['Point mousse', 'Tricoter un vêtement', (S) => S.stats.tricot >= 1],
  couture: ['Haute couture', 'Tricoter 10 vêtements trois étoiles', (S) => S.stats.tricot3 >= 10],
  arc: ['Arc-en-ciel', 'Réaliser les 7 teintures', (S) => Object.keys(S.teintures).length >= 7],
  jardin: ['Main verte', 'Récolter 30 fois', (S) => S.stats.recolte >= 30],
  tour1: ['Bonne élève', 'Apprendre un tour par cœur', (S) => Object.values(S.tours).some((v) => v >= 100)],
  tours: ['Bête de scène', 'Apprendre les 7 tours', (S) => Object.values(S.tours).filter((v) => v >= 100).length >= 7],
  medecin: ['Docteur Laine', 'Guérir 5 maladies avec le bon remède', (S) => S.stats.soin >= 5],
  saut: ['Compter les moutons', 'Dépasser 300 m à Saute-mouton', (S) => S.records.saut >= 300],
  chorale: ['Oreille absolue', 'Répéter 10 notes à La chorale', (S) => S.records.chorale >= 10],
  troupeau: ['Berger confirmé', 'Finir la manche 5 du Troupeau', (S) => S.records.troupeau >= 5],
  voix: ['Conversation', 'Lui parler 10 fois', (S) => S.stats.voix >= 10],
  photo: ['Album de famille', 'Prendre 10 photos', (S) => S.stats.photo >= 10],
  serie: ['Fidèle au poste', 'Venir 7 jours', (S) => S.stats.jours >= 7],
  poule: ['Pourquoi a-t-elle traversé ?', 'Croiser une poule bien connue', (S) => S.stats.poule >= 1],
  neige: ['Boule de laine', 'Sortir au pré sous la neige', (S) => S.stats.neige >= 1],
  grande: ['Grande fille', 'Voir Bouclette devenir une brebis', (S) => S.croissance >= 1],
};

export const MISSIONS = [
  { id: 'caresse', n: 15, t: 'Faire 15 caresses', g: 8 }, { id: 'repas', n: 4, t: 'Servir 4 repas', g: 8 },
  { id: 'eau', n: 2, t: 'Lui donner à boire 2 fois', g: 6 }, { id: 'brosse', n: 60, t: 'Brosser 60 boucles', g: 10 },
  { id: 'paille', n: 1, t: 'Changer la litière', g: 8 }, { id: 'crotte', n: 3, t: 'Ramasser 3 crottes', g: 8 },
  { id: 'balle', n: 5, t: 'Lancer la balle 5 fois', g: 10, niv: 2 }, { id: 'partie', n: 2, t: 'Jouer 2 parties', g: 14, niv: 2 },
  { id: 'bain', n: 1, t: 'Donner un bain complet', g: 16, niv: 3 }, { id: 'arrose', n: 3, t: 'Arroser 3 plants', g: 8, niv: 4 },
  { id: 'recolte', n: 2, t: 'Faire 2 récoltes', g: 12, niv: 4 }, { id: 'tour', n: 4, t: 'Réussir 4 tours', g: 14, niv: 5 },
  { id: 'voix', n: 1, t: 'Lui parler', g: 6 }, { id: 'photo', n: 1, t: 'Prendre une photo', g: 6 }, { id: 'pre', n: 1, t: 'L’emmener au pré', g: 6, niv: 2 },
];

export const VILLAGEOIS = ['Mamie Rosette', 'Le facteur', 'Lucien le boulanger', 'La maîtresse', 'Petit Émile', 'Docteur Colza', 'Capucine', 'Le vieux Marcel', 'La fanfare', 'Madame Prune'];
export const TRAITS = {
  gourmande: ['Gourmande', 'Les repas lui font encore plus plaisir.'], caline: ['Câline', 'Les caresses rapprochent plus vite.'],
  joueuse: ['Joueuse', 'Les jeux la fatiguent moins.'], courageuse: ['Courageuse', 'Elle stresse peu à la tonte et tombe moins malade.'], curieuse: ['Curieuse', 'Elle apprend ses tours plus vite.'],
};

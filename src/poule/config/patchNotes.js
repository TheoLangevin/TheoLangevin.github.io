/**
 * What changed, newest first. The app shows the notes the player has not
 * seen yet once, after an update; all of them stay in Profil → Nouveautés.
 * Add an entry at the top with each update players can notice.
 */
export const PATCH_NOTES = Object.freeze([
  {
    id: '2026-12-04-unites',
    date: '4 déc. 2026',
    title: 'Plus grands nombres et hors-ligne plus long ⏳',
    items: [
      'Deux nouvelles unités au-delà des trillions : Td (trilliard, 10²¹) et Qn (quadrillion, 10²⁴). Fini les « 1 000 Tn » !',
      'Hors ligne : ta ferme pond maintenant 12 h sans toi (au lieu de 8 h), 18 h avec Sommeil léger, 24 h avec Sommeil léger II.',
      'Le talent Hors ligne monte jusqu’à 24 niveaux, pour aller jusqu’à 48 h d’absence au total.',
    ],
  },
  {
    id: '2026-12-04-niveau-100',
    date: '4 déc. 2026',
    title: 'Niveau maximum : 100 ! 🌟',
    items: [
      'Le niveau maximum passe de 50 à 100.',
      'Tous les 5 niveaux à partir de 55, une récompense de prestige jamais vendue (portée tout de suite) et un gros bonus de jetons : titres Vétérane, Maîtresse de la route, Immortelle, sillages d’or, arc-en-ciel et poussière d’étoiles, plumages Or massif, Diamant et Galaxie, feu d’artifice…',
      'Niveau 100 : la Couronne étoilée, le plumage Prisme, le titre ★ Centenaire ★ et 50 000 jetons.',
      'Ton avatar change de cadre tous les 10 niveaux dès 50 : bronze, argent, or, diamant, arc-en-ciel… puis cosmique. Les paliers sont visibles dans ton profil.',
    ],
  },
  {
    id: '2026-12-03-potager',
    date: '3 déc. 2026',
    title: 'Potager et Bourse aux œufs 🌱📈',
    items: [
      '🌱 Potager (Ferme → Potager) : plante blé, carottes, tournesols et trèfles. Mûres, elles donnent un bonus pendant des heures. Deux plantes mûres côte à côte peuvent faire pousser une graine hybride à côté… 7 hybrides à découvrir, jusqu’au mythique Arbre à œufs.',
      '📈 Bourse (Plus → Bourse) : Maïs, Lait, Laine et Truffe changent de prix toutes les 10 minutes, pareil pour tout le monde. Achète bas, revends haut ! Pense à vendre avant de déménager.',
    ],
  },
  {
    id: '2026-12-03-labo',
    date: '3 déc. 2026',
    title: 'Le Labo : recherches, reliques et défis 🔬',
    items: [
      '🔬 Recherches (Ferme → Plus → Labo) : 8 progrès permanents (production, hors ligne, œufs dorés, toucher, couveuse, frénésie, durée des boosts). Ils prennent de vraies heures, même jeu fermé, et restent après un déménagement. Pressé ? Finis-les avec des plumes d’or.',
      '🏺 Reliques : les expéditions en rapportent parfois (surtout les longues). Porte-en 3, fais-les monter de niveau, complète une série pour un gros bonus.',
      '🏅 Défis de déménagement : déménage avec une règle (sans poules spéciales, sans toucher, un seul bâtiment, sans améliorations, contre la montre). Réussis-le pour des plumes et un bonus de production pour toujours.',
    ],
  },
  {
    id: '2026-12-03-boosts',
    date: '3 déc. 2026',
    title: 'Boosts, gérantes et… secrets 🤫',
    items: [
      '🎒 Boosts : Ponte ×2, ×3 ou ×10, Toucher ×5, Œufs dorés ×3, sauts d’1 h ou 6 h de ponte. Garde-les dans ton sac sous la ferme et touche-en un quand tu veux. Gagne-les aux roues.',
      '👩‍💼 Gérantes : embauche une gérante par bâtiment (une fois pour toutes). Elle le rachète, avec ses améliorations, dès que ça coûte moins de 10 % de tes œufs. Tu peux la mettre en pause.',
      '🤫 Il y a désormais des succès secrets. Aucun indice. Bonne chance…',
    ],
  },
  {
    id: '2026-12-03-roue-poulailler',
    date: '3 déc. 2026',
    title: 'La Roue du poulailler 🎡',
    items: [
      'Sur la ferme, le bouton 🎡 doré qui bouge t’offre un tour gratuit par jour, en plus de la Roue du jour.',
      'Que des gros lots pour la ferme : 30 min à 1 h de ponte, 100 grains, 2 à 5 tickets de couveuse, une belle décoration, 5 fragments, une méga frénésie…',
      'Lots rares ✨ : 6 h de ponte, double éclosion offerte, 25 fragments, 3 plumes d’or, et le 🌈 JACKPOT (24 h de ponte + une éclosion + une plume). Un lot rare est garanti au moins tous les 10 tours.',
    ],
  },
  {
    id: '2026-12-03-roue',
    date: '3 déc. 2026',
    title: 'La Roue du jour 🎡',
    items: [
      'Un tour gratuit par jour (Accueil → Aujourd’hui, ou la boîte de réception).',
      'Surtout des jetons, des looks surprise et des œufs pour ta ferme… et, plus rarement, une frénésie, des fragments de poule, 1 h de ponte, une plume d’or ou le JACKPOT de 1 000 jetons.',
      'Les chances de chaque lot sont affichées sous la roue.',
    ],
  },
  {
    id: '2026-12-03-boutons',
    date: '3 déc. 2026',
    title: 'Confort de jeu 👆',
    items: [
      'Le bouton Jouer a maintenant la même taille et la même place qu’Avancer : en enchaînant les manches, ton doigt ne tombe plus sur la mise ni sur « Tapis ».',
      'Android : un appui long ne sélectionne plus le texte (fini la fenêtre Google qui s’ouvrait en bas).',
    ],
  },
  {
    id: '2026-12-02-ferme-vivante',
    date: '2 déc. 2026',
    title: 'Ferme vivante : concours, renard, poules au travail 🦊',
    items: [
      '🏆 Concours de la plus belle ferme : donne un ❤️ aux fermes que tu visites (un par ferme et par semaine). Chaque lundi, le podium gagne une coupe à poser et un badge.',
      '🎄 Décorations de saison : sapin, bonhomme de neige, guirlande et cadeau géant en décembre. Ensuite, Halloween, Pâques et l’été. Elles sont gardées à vie.',
      '🦊 La nuit, un renard rôde. Touche-le pour le chasser. Sinon, clôtures, lanternes et épouvantail le font fuir… ou il vole des œufs. Ta protection s’affiche dans l’éditeur.',
      '🐔 Au travail : pose une poule spéciale à côté d’un bâtiment pour +10 %, +30 % si c’est son métier ⭐.',
      '⤢ Agrandis ton terrain en 12 × 12 puis 14 × 14 (trophées + plumes), et zoome dans l’éditeur (boutons, pincer ou double toucher).',
    ],
  },
  {
    id: '2026-12-02-amenager',
    date: '2 déc. 2026',
    title: 'Aménage ta ferme 🛠️',
    items: [
      'Le terrain s’agrandit (10 × 10) : tous tes bâtiments ont maintenant leur place.',
      'Bouton « 🛠️ Aménager » sur la ferme : déplace tes bâtiments case par case (touche un bâtiment puis une case, ou un autre bâtiment pour les échanger).',
      'Décorations à acheter avec tes œufs : fleurs, arbres, bancs, lanternes, mare aux canards, fontaine… et 3 décorations rares débloquées par les trophées. Elles restent quand tu déménages.',
      'Dessine tes chemins. Tes amis voient ta ferme telle que tu l’as aménagée quand ils la visitent.',
    ],
  },
  {
    id: '2026-12-02-duos',
    date: '2 déc. 2026',
    title: 'Meilleur achat, paliers, duos de poules et visites 🏡',
    items: [
      '⏱️ Chaque bâtiment et chaque amélioration indique en combien de temps il est remboursé. Le plus rentable porte le badge ⭐ Meilleur achat.',
      'Nouveau mode d’achat « Palier » : il achète juste ce qu’il faut pour atteindre 50, 100, 200 ou 400 (il remplace ×100).',
      '🤝 Duos de poules : certaines paires au perchoir donnent un bonus caché. 12 duos sont à découvrir dans Ferme → Poules.',
      '🏡 Touche un joueur dans le classement ou dans ton équipe, puis « Visiter sa ferme » pour voir ses bâtiments et ses poules.',
    ],
  },
  {
    id: '2026-12-02-bonus',
    date: '2 déc. 2026',
    title: 'Mes bonus et effet de masse 💪',
    items: [
      'Nouveau bouton « 📊 Mes bonus » sur la ferme : le multiplicateur total, ce que rapportent poules, trophées, plumes, collections, mondes et talents, le détail par bâtiment, le toucher, les œufs dorés et le hors ligne.',
      'Effet de masse : au-delà de 25, chaque Nid douillet ajoute +2 % à tous les nids, chaque Botte de paille +1,5 %, et chaque Perchoir, Abreuvoir et Mangeoire +1 %. Avoir beaucoup de petits bâtiments rapporte un peu plus.',
    ],
  },
  {
    id: '2026-12-02-sets',
    date: '2 déc. 2026',
    title: 'Sets de poules : ton deck pour chaque situation 🃏',
    items: [
      'Ferme → Poules : enregistre les poules du perchoir en set (jusqu’à 6), avec un nom et une icône.',
      'Un toucher sur un set installe ses poules. Les poules en expédition restent dehors et on te le dit.',
      'Suggestions : Production, Nuit / absence, Chasse dorée, Toucher et boss, Mondes, Couveuse. Le jeu installe tes meilleures poules pour ça.',
      'Le « ⋯ » d’un set permet de le renommer, de le remplacer par le perchoir actuel ou de le supprimer.',
    ],
  },
  {
    id: '2026-12-02-plumes',
    date: '2 déc. 2026',
    title: 'Enfin de quoi dépenser vos plumes d’or 🪶',
    items: [
      'Nouvel onglet « Plumes » (Ferme → Plus) : Atouts, Talents, Looks et Échanges.',
      'Atouts de rang II et III (Œil de lynx II, Doigts d’or III, Perchoir royal pour une 5ᵉ poule…) et 6 nouveaux : Couvée jumelle, Œuf qui roule, Grand voyageur, Cœur de guerrière, Fusion douce, Mangeoire éternelle.',
      'Talents sans fin : production, toucher, hors ligne, chance dorée et couveuse, niveau après niveau.',
      'Looks seulement en plumes : Poule paon, viking, sorcière, Ferme japonaise, Moulin hollandais, Ferme sous la mer.',
      'Échanges du jour : des plumes contre des tickets de couveuse ou des fragments d’aventure.',
    ],
  },
  {
    id: '2026-12-01-refonte',
    date: '1ᵉʳ déc. 2026',
    title: 'La Basse-Cour : le jeu fait peau neuve',
    items: [
      'Nouvel accueil : la route en un geste (Jouer ou Rejouer la même mise), les choses du jour et ta ferme.',
      'Nouvelle barre : Accueil, Ferme, Social, Boutique, et le gros bouton JOUER au milieu. Ton profil s’ouvre depuis ton avatar.',
      '📬 « À faire » : missions, calendrier, défi du jour, duels et grains au même endroit, avec un seul compteur.',
      'Pendant une partie, la route prend tout l’écran ; les modes s’affichent en cartes avec leur risque.',
      'Ferme en 4 sections (Ferme, Poules, Objectifs, Plus), cabine d’essayage dans la Boutique, raccourcis et choix du thème (Auto, Clair, Sombre) dans le Profil.',
    ],
  },
  {
    id: '2026-12-01-traineau',
    date: '1ᵉʳ déc. 2026',
    title: 'Le traîneau se corse 🛷',
    items: [
      'Trois vagues : tournée tranquille, tempête de neige (le vent souffle les cadeaux… et ton traîneau), puis pluie de charbon.',
      'Combos : 5 cadeaux d’affilée multiplient tes points et rapportent des flocons en plus. Un cadeau raté casse le combo !',
      'Nouveaux objets : 🧦 chaussette, 🍪 biscuit (+1 vie), 🧲 aimant à cadeaux, 🧊 glaçon (ça glisse !).',
      'La poule parle, tourne sur elle-même quand elle prend du charbon, et ton record est gardé.',
      'Le Noël de la Poule est maintenant lisible en mode sombre.',
    ],
  },
  {
    id: '2026-12-01-noel',
    date: '1ᵉʳ déc. 2026',
    title: 'Le Noël de la Poule 🎄',
    items: [
      '🗓️ Calendrier de l’Avent (le sapin en haut de l’écran) : une case par jour jusqu’au 24, avec plus de 25 cosmétiques exclusifs (bois de renne, guirlande lumineuse, plumage sucre d’orge, route en pain d’épice, titres…).',
      '🛷 Le traîneau du Père Noël : attrape les cadeaux, évite le charbon, et gagne des flocons ❄️ (pour rattraper une case manquée).',
      '🎅 Les hottes mystères : en toile, en velours ou dorée, avec des objets qu’on ne trouve que dedans.',
      '🌟 Les 24 cases ouvertes ? Une grande finale t’attend : feu d’artifice, la Poule-Renne légendaire et le Village de Noël au Poulailler… et 10 Poules Lutines à offrir à d’autres joueurs.',
    ],
  },
  {
    id: '2026-11-30-iso',
    date: '30 nov. 2026',
    title: 'La ferme en relief',
    items: [
      'Le Poulailler passe en vue isométrique : une vraie petite ferme, avec sa grange, sa clôture et ses chemins.',
      'Chaque bâtiment a son dessin (grange, silo, moulin qui tourne, serre, fusée…) sur un socle à la couleur de son niveau.',
      'Des poules se baladent dans la cour ; tes poules spéciales portent leur emblème. À chaque toucher, l’une d’elles saute.',
      'La ferme passe en nuit le soir, et suit tes décors (grange de nuit, neige, ferme dorée, station spatiale).',
    ],
  },
  {
    id: '2026-11-30-together',
    date: '30 nov. 2026',
    title: 'Le Poulailler à plusieurs',
    items: [
      '🏅 Badges sur les profils : œufs pondus, trophées et mondes ouverts du Poulailler.',
      '⚔️ Classement « Boss du jour » : jusqu’à 100 points par boss selon ton meilleur combat, 50 de plus s’il est battu.',
      '📅 Saison du Poulailler : classement des œufs pondus dans le mois ; le top 10 gagne le décor Ferme dorée.',
      '🤝 Échanges de poules spéciales entre membres d’une famille poule (onglet Poules).',
      '🏁 Course des familles, le premier week-end de chaque mois : une jauge commune et des tickets pour le podium.',
    ],
  },
  {
    id: '2026-11-30-adventures',
    date: '30 nov. 2026',
    title: 'Aventures !',
    items: [
      '🛣️ Sur la route, un objet traîne parfois sur une voie : sac de grain, panier d’œufs ou étoile d’XP, à ramasser en passant.',
      '🧭 Expéditions (onglet Aventures) : envoie une poule spéciale 1 h, 4 h ou 8 h ; elle ramène monnaie, tickets et fragments, mais son bonus s’arrête pendant ce temps.',
      '🧩 5 fragments = un œuf épique ou légendaire assuré.',
      '⚔️ Boss du jour : un boss par lieu, 60 s pour le battre à coups de touchers, 3 essais par jour ; battu, il paie gros et revient plus fort.',
      '🌟 Fusion : une poule au niveau 5 + 3 doublons devient étoilée (bonus ×2,5, look doré).',
      '🌙 La nuit (20 h – 8 h) : la ferme passe en décor nocturne, 3 poules de nuit à attraper, et plus d’œufs quand tu pars la nuit.',
    ],
  },
  {
    id: '2026-11-30-link',
    date: '30 nov. 2026',
    title: 'La route et le Poulailler, main dans la main',
    items: [
      '🌾 Chaque voie traversée rapporte du grain (plus en Difficile et Hardcore, ×2 quand tu encaisses).',
      'Au Poulailler, la mangeoire : 50 grains = production ×2 pendant 15 min (jusqu’à 4 h), à la ferme et dans les mondes.',
      'Les portails des mondes demandent aussi du grain.',
      '🍳 Cuisine des omelettes avec tes œufs : chacune donne +50 % d’XP à ta prochaine partie (10 en réserve).',
      'Tes trophées du Poulailler donnent jusqu’à +25 % d’XP sur la route.',
      'Le défi du jour, le tournoi et les duels restent à égalité : rien de tout ça n’y compte.',
    ],
  },
  {
    id: '2026-11-30-worlds-start',
    date: '30 nov. 2026',
    title: 'Mondes : départ plus rapide',
    items: [
      'Un toucher dans un monde rapporte selon la production du monde, comme à la ferme.',
      'En ouvrant un portail, tu reçois de quoi acheter 5 premiers bâtiments.',
    ],
  },
  {
    id: '2026-11-27-fair',
    date: '27 nov. 2026',
    title: 'Poulailler sans bots',
    items: [
      'Au plus 20 touchers comptés par seconde, et les rythmes trop réguliers (auto-clickers) ne comptent plus.',
      'Après 2 minutes à tapoter sans pause, la poule fatigue et pond moins à chaque toucher ; une pause de 5 s et c’est reparti.',
    ],
  },
  {
    id: '2026-11-27-hens',
    date: '27 nov. 2026',
    title: '20 nouvelles poules et rééquilibrage',
    items: [
      '20 nouvelles poules spéciales (32 en tout) : poules des mondes, Meneuse, Déménageuse, Phénix, Licorne, Reine des mondes, Oracle…',
      'Nouveaux bonus : commandes, calendrier, pluie d’œufs, couveuse, mondes, trophées, plumes d’or, installation après un déménagement.',
      'Œuf doré rééquilibré : il passe moins souvent, la frénésie est ×3 pendant 20 s et la pluie d’œufs plus petite.',
      'Couveuse : plus chère à chaque poule et à chaque niveau obtenus ; un doublon au maximum rapporte moins.',
      'Bonus des poules réduits : niveaux (+25 % par niveau), collections (+3 à +12 %) et quelques poules trop fortes.',
    ],
  },
  {
    id: '2026-11-27-move',
    date: '27 nov. 2026',
    title: 'Déménagement réparé',
    items: [
      'Corrigé : le Poulailler ne se sauvegardait plus depuis ce matin, ce qui annulait les déménagements et bloquait le marché.',
      'Après un déménagement, tes poules spéciales doivent s’installer : leurs bonus (et ceux des collections) repartent de 0.',
      'Ils reviennent peu à peu, en entier quand le nouveau poulailler a pondu 10 % des œufs de l’ancien.',
    ],
  },
  {
    id: '2026-11-27-worlds',
    date: '27 nov. 2026',
    title: '5 nouveaux mondes',
    items: [
      'Ouvre des portails avec tes œufs : L’Île aux Coquillages 🏝️, Le Pôle Plumé 🏔️, Le Désert d’Or 🏜️, La Cité Mécanique 🏙️ et La Nébuleuse 🌌.',
      'Chaque monde a sa monnaie (coquillages, cristaux de givre, pépites, engrenages, poussières d’étoile), ses 6 bâtiments et son ambiance animée.',
      'Les usines boostent tout leur monde, et chaque monde booste les œufs de ta ferme pour toujours.',
      'Les mondes restent après un déménagement.',
      'Nouveau : la Boîte à idées (Profil) pour proposer la suite du jeu et voter pour les idées des autres.',
    ],
  },
  {
    id: '2026-11-27-goals',
    date: '27 nov. 2026',
    title: 'Objectifs du Poulailler',
    items: [
      'Calendrier de la ferme : une récompense chaque jour, de plus en plus grosse jusqu’au 7ᵉ jour.',
      'Commandes du fermier : 3 missions par jour, et un ticket de couveuse si tu fais les trois.',
      'Objectif de famille : les œufs de ta famille poule s’additionnent chaque semaine, chaque palier donne des tickets.',
      'Collections de poules : réunis toutes les poules d’une rareté pour un bonus permanent.',
      'Achat ×10, ×100 et Max pour les bâtiments.',
      'Classement des poulaillers (Classement → Poulailler) et statistiques dans Trophées.',
      'Gagner une partie à ×3 ou plus donne 20 s de frénésie au Poulailler.',
      'Dès le 1ᵉʳ décembre : Noël à la ferme, avec la neige, la Poule des Neiges et la Ferme enneigée.',
    ],
  },
  {
    id: '2026-11-26-estate',
    date: '26 nov. 2026',
    title: '25 bâtiments et le domaine',
    items: [
      '18 nouveaux bâtiments, de la Botte de paille à la Poule originelle : il y en a maintenant 25.',
      'Des nouveaux dès le début (paille, abreuvoir, cabane, verger, moulin…) et d’autres pour des mois de jeu.',
      'Le domaine : une bande à faire défiler sous la cour, avec tous tes bâtiments et ceux qui restent à découvrir.',
      'Les plumes d’or s’obtiennent plus lentement, pour que la progression dure.',
    ],
  },
  {
    id: '2026-11-26-scene',
    date: '26 nov. 2026',
    title: 'Un vrai poulailler',
    items: [
      'Chaque bâtiment acheté apparaît dans la cour du poulailler.',
      'Les bâtiments ont des niveaux : bois, bronze, argent, or puis diamant, à 50, 100, 200 et 400 exemplaires.',
      'Tes poules spéciales installées au perchoir se promènent dans la cour.',
      'Ce journal des nouveautés, aussi dans Profil.',
    ],
  },
  {
    id: '2026-11-26-coop',
    date: '26 nov. 2026',
    title: 'Le Poulailler',
    items: [
      'Nouvel onglet : touche la poule pour pondre des œufs, achète des bâtiments qui pondent pour toi.',
      'Tout se débloque petit à petit : améliorations, trophées, œuf doré, poules spéciales, marché, looks, déménagement.',
      '12 poules spéciales, de commune à légendaire, avec 5 niveaux chacune.',
      'Le marché aux œufs rachète jusqu’à 800 jetons par jour.',
      'Les équipes deviennent les Familles poule, menées par leur papa poule.',
    ],
  },
  {
    id: '2026-11-25-features',
    date: '25 nov. 2026',
    title: 'Ligues du jour, talents et pass',
    items: [
      'Les ligues se règlent chaque jour à minuit (UTC).',
      'Talents dans la Boutique : Instinct, Bec d’or, Assurance, Second souffle.',
      'Pass de saison : 30 paliers, des jetons et des objets exclusifs.',
      'Tournoi du week-end : 5 essais, mêmes routes pour tous, récompenses ×3.',
      'Nouveaux sons, musique d’ambiance et vibrations.',
    ],
  },
])

export const LATEST_NOTES = PATCH_NOTES[0].id

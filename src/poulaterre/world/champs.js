/**
 * Les Champs de Maïs (chapter II): 40 × 30 tiles. Same format as
 * basseCour.js; new characters:
 *   C  corn (a wall)         S  the Silo (one building)   E  the Grand Épouvantail
 *   M  Mémé Pintade          j  corn pile                 r  field rat
 *   c  crow                  K  Corbak le Noir            p  a page of the grimoire
 *   X  the heart of the maze (a place)                    <  the way back to the Basse-cour
 * The maze in the north was generated once (seeded) and pasted here.
 */
export const CHAMPS = Object.freeze({
  id: 'champs',
  name: 'Les Champs de Maïs',
  subtitle: 'Niveaux 5 à 10 · Danger : corbeaux',
  creatures: { r: 'rat', c: 'corbeau', K: 'corbak' },
  people: { M: 'pintade', E: 'epouvantail' },
  piles: { j: { compte: 'mais', graines: [3, 5], xp: 8, sprite: 'mais' } },
  finds: { p: { type: 'page', prefix: 'g' } },
  places: { X: 'coeur' },
  buildings: {
    S: {
      id: 'silo',
      texte: 'Le Silo. Sa porte est fermée par une énorme serrure rouillée. On dit que Corbak le Noir en garde la clé.',
      texteApres: 'Le Silo. La clé est à toi, mais la serrure grince et résiste : il faudra de l’huile. Chapitre III, bientôt.',
    },
  },
  exits: { '<': { vers: 'basse-cour', panneau: '← Basse-cour' } },
  arrivals: { 'basse-cour': 's' },
  rows: Object.freeze([
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT..........j......CCCCCCCCCCCCC...C.pTT',
    'TT....,CCCCCCCCC...CEX...Cp....C.c.C..TT',
    'TT.....CCCCCCCCC...CCCCC.CCCCC.C....c.TT',
    'TT.............j,..C...C.......C.CC...TT',
    'TT.......CCCCCCCCC,C.C.CCCCCCC.C.....CTT',
    'TT.......CCCCCCCCC.C.C...CpC...C..c...TT',
    'TT........j........CCC.C.C.C.CCC....c.TT',
    'TT...,hCCCCCCCCC...C...C...C...CT....,TT',
    'TThh...CCCCCCCCC...C.CCCCCCCCC.C.SSSS.TT',
    'TT..M.........j....C...........C.SSSS.TT',
    'TT.......CCCCCCCCC.CCCCC.CCCCCCC.SSSS.TT',
    'TT.......CCCCCCCCC......:,.......SSSS.TT',
    'T<::.....,............,.:......,.SSSS.TT',
    'T<:s:::::::::::::::::::::::::::::::::.TT',
    'TT....................................TT',
    'TT..............r.....................TT',
    'TT.....CCCCCCCCC.....j......CCC..T....TT',
    'TT.....CCCCCCCCC........c...CCC,...K.,TT',
    'TT.........r...r.........,............TT',
    'TT....,..CCCCCCCCC....CCC.........T..TTT',
    'TT.......CCCCCCCCC.,,.CCC.j....,......TT',
    'TT.......r....r,.j....CCC....c........TT',
    'TT.....CCCCCCCCC...,...........CCC.CC.TT',
    'TT..,..CCCCCCCCC.,.CCC.........CCC.CC.TT',
    'TT......j...r...,..CCC,...CCC........pTT',
    'TT..,............p,.j.....CCC....j....TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ]),
})

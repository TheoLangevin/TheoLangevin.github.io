/**
 * La Basse-cour, the starting zone: 40 × 30 tiles of 16 × 16 pixels.
 * One character per tile (the legend is in tileMap.js):
 *   .  grass       ,  flowers     :  dirt path    s  where hens appear
 *   #  fence       T  tree        ~  pond         o  rock
 *   h  hay bale    m  feeder      P  henhouse (drawn as one building)
 *   g  grain pile  f  fox cub     G  Goupil le Fourbe   V  the old rooster
 *   *  a golden feather (hidden in the forest clearings)
 *   >  the east gate, toward the Champs de Maïs   e  where hens arrive from the Champs
 * Editing the zone is editing this text; a test checks it stays playable
 * (closed border, every open tile reachable from the spawn).
 */
export const BASSE_COUR = Object.freeze({
  id: 'basse-cour',
  name: 'La Basse-cour',
  subtitle: 'Zone de départ · Danger : quasi nul (sauf au sud-est)',
  // What lives on the map, by character (see world/sim.js).
  creatures: { f: 'renardeau', G: 'goupil' },
  people: { V: 'archibald' },
  piles: { g: { compte: 'tas', graines: [1, 2], xp: 3, sprite: 'graines' } },
  finds: { '*': { type: 'plume', prefix: 'p' } },
  places: {},
  buildings: {
    P: { id: 'poulailler', texte: 'Le poulailler. Ça sent la paille, l’œuf frais et la sieste.' },
  },
  exits: { '>': { vers: 'champs', panneau: 'Champs de Maïs →' } },
  arrivals: { champs: 'e' },
  rows: Object.freeze([
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT*TTTTTTT*TTTTTTTTTTTTTTTTTTT',
    'TT....................................TT',
    'TT.##################################.TT',
    'TT.#.,...........,.g........,..,....#.TT',
    'TT.#..PPPP...,..T.........~~~~......#.TT',
    'TT.#..PPPP..mm........,,.~~~~~~~....#,.T',
    'TT.#..PPPP.......g.......~~~~~~~....#.TT',
    'TT.#....s..V..............~~~~~.....#.TT',
    'T*.#....:,...........,.....~~~..g...#.TT',
    'TT.#.g.,:...g..o....................#.TT',
    'TT.#....:.............g.......,.....#.TT',
    'TT.#.T..:.............,....g..o..,..#.TT',
    'TTo#....:.....g................,....#.TT',
    'TT.#..g.:...........................::>T',
    'TT.#...,:::::::::::::::::::::::::::::e>T',
    'TT.#...............::.,.............#.TT',
    'TT.#.......f...,...::....f.......T..#.TT',
    'T*.#.,.............::,..............#.TT',
    'TT.#....,f.,.......::,.o............#.TT',
    'TT.#.,,..,....T....::....,.......,..#oTT',
    'TT.#.,.............::...,...f...hh..#.TT',
    'TT.#.h.............::......,.....h.T#.TT',
    'TT.#,......o...f...::....T..........#.TT',
    'TT.#.........,.....::.............G.#.*T',
    'TT.#...............::.....f....T...T#.TT',
    'TT.################::################.TT',
    'TT.................::.................TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTT*TTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ]),
})

/**
 * La Basse-cour, the starting zone: 40 × 30 tiles of 16 × 16 pixels.
 * One character per tile (the legend is in tileMap.js):
 *   .  grass       ,  flowers     :  dirt path    s  where hens appear
 *   #  fence       T  tree        ~  pond         o  rock
 *   h  hay bale    m  feeder      P  henhouse (drawn as one building)
 * Editing the zone is editing this text; a test checks it stays playable
 * (closed border, every open tile reachable from the spawn).
 */
export const BASSE_COUR = Object.freeze({
  id: 'basse-cour',
  name: 'La Basse-cour',
  subtitle: 'Zone de départ · Danger : quasi nul',
  rows: Object.freeze([
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT.TTTTTTT.TTTTTTTTTTTTTTTTTTT',
    'TT....................................TT',
    'TT.##################################.TT',
    'TT.#.,...........,..........,..,....#.TT',
    'TT.#..PPPP...,..T.........~~~~......#.TT',
    'TT.#..PPPP..mm........,,.~~~~~~~....#,.T',
    'TT.#..PPPP...............~~~~~~~....#.TT',
    'TT.#....s.................~~~~~.....#.TT',
    'T..#....:,...........,.....~~~......#.TT',
    'TT.#...,:......o....................#.TT',
    'TT.#....:.....................,.....#.TT',
    'TT.#.T..:.............,.......o..,..#.TT',
    'TTo#....:.....,................,....#.TT',
    'TT.#....:...........................::TT',
    'TT.#...,::::::::::::::::::::::::::::::TT',
    'TT.#...............::.,.............#.TT',
    'TT.#...........,...::............T..#.TT',
    'T..#.,.............::,..............#.TT',
    'TT.#....,..,.......::,.o............#.TT',
    'TT.#.,,..,....T....::....,.......,..#oTT',
    'TT.#.,.............::...,.......hh..#.TT',
    'TT.#.h.............::......,.....h..#.TT',
    'TT.#,......o.......::....T..........#.TT',
    'TT.#.........,.....::...............#..T',
    'TT.#...............::...............#.TT',
    'TT.################::################.TT',
    'TT.................::.................TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTT.TTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ]),
})

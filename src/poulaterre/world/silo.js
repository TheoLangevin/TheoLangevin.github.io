/**
 * Le Silo (chapter III): three floors of 32 × 24 tiles, one zone each, linked
 * by ladders. Same format as basseCour.js; new characters:
 *   W  the Silo's wall        .  floorboards (inside)    ;  spilled grain
 *   B  sacks of grain         H  a mound of grain        x  crates
 *   l  a lantern              O  the empty pedestal of the Grain Sacré
 *   L  a lever                |  a grille: shut until every lever of the floor is pulled
 *   D  the door to the Champs U  a ladder up             u  a ladder down
 *   a  where hens arrive from the floor above            n  a note of the Fermier
 *   y  grey mouse   w  bat   J  weasel   F  Dame Fouine
 *   Q  Pépin        N  Gaston (who glows)                 Z  the top of the Silo (a place)
 * The first floor (les Ténèbres) is dark: only the hen, the lanterns and Gaston give light.
 */

const INSIDE = { sol: 'plancher', fond: '#140e0b' }

export const SILO_1 = Object.freeze({
  ...INSIDE,
  id: 'silo-1',
  name: 'Le Silo · Rez-de-grain',
  subtitle: 'Niveaux 10 à 12 · Danger : souris grises',
  creatures: { y: 'souris' },
  people: { Q: 'pepin' },
  piles: { g: { compte: 'tas', graines: [4, 7], xp: 12, sprite: 'graines' } },
  finds: { n: { type: 'note', prefix: 'na' } },
  places: {},
  exits: {
    D: { vers: 'champs', panneau: '↓ Champs' },
    U: { vers: 'silo-2', panneau: 'Étage ↑' },
  },
  arrivals: { champs: 's', 'silo-2': 'a' },
  rows: Object.freeze([
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWW......U.....WWWWWWWWWW',
    'WWWWWWWW....BB..a..x....WWWWWWWW',
    'WWWWWW..............x.....WWWWWW',
    'WWWWWWWWWWWWWWW||WWWWWWWWWWWWWWW',
    'WWWW..B..BB...........BB....WWWW',
    'WWW...B............g....B....WWW',
    'WWW...B..............y.......WWW',
    'WW.L..B...y..;.;..;...........WW',
    'WW....B.....;HHHHHH........y..WW',
    'WW..;.B.....;HHHHHH;....xx....WW',
    'WW.;..B..g...HHHHHH;....xx....WW',
    'WW....B.......;.;;......xxx.n.WW',
    'WW..g.B.......................WW',
    'WWW...B.....y......y....y....WWW',
    'WWW......y............xx.....WWW',
    'WWWW.B.....................BWWWW',
    'WWWWWB....................BWWWWW',
    'WWWWWW..g..l......Q......gWWWWWW',
    'WWWWWWWW............l...WWWWWWWW',
    'WWWWWWWWWW.....s......WWWWWWWWWW',
    'WWWWWWWWWWWWWWWDWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  ]),
})

export const SILO_2 = Object.freeze({
  ...INSIDE,
  id: 'silo-2',
  name: 'Le Silo · Les Ténèbres',
  subtitle: 'Niveaux 11 à 13 · Danger : chauves-souris',
  sombre: true,
  creatures: { w: 'chauve-souris', y: 'souris' },
  people: { N: 'gaston' },
  piles: { g: { compte: 'tas', graines: [5, 8], xp: 14, sprite: 'graines' } },
  finds: { n: { type: 'note', prefix: 'nb' } },
  places: {},
  exits: {
    u: { vers: 'silo-1', panneau: '↓ Rez-de-grain' },
    U: { vers: 'silo-3', panneau: 'Sommet ↑' },
  },
  arrivals: { 'silo-1': 's', 'silo-3': 'a' },
  rows: Object.freeze([
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWW......U.....WWWWWWWWWW',
    'WWWWWWWW.....x..a...B...WWWWWWWW',
    'WWWWWW....................WWWWWW',
    'WWWWWWWWWWWWWWW||WWWWWWWWWWWWWWW',
    'WWWWL....B.l........n..y....WWWW',
    'WWW..........BBBBBB..........WWW',
    'WWW....xBBBB..........xxxx...WWW',
    'WW...w.x.......gw.....x.......WW',
    'WW.....x.y............x...w...WW',
    'WW.....xl...xxxxxxxx..x......LWW',
    'WWL....x....B..;...B..x.......WW',
    'WW....gx....B..HHn.B.....BBBB.WW',
    'WW.n...x..w.B...;..B.w........WW',
    'WWW....x....B.HHHH.B......l..WWW',
    'WWWBBBBB................x...nWWW',
    'WWWW...............BBB..x...WWWW',
    'WWWWW....xxxx.y.........x..wWWWW',
    'WWWWWw............N...g.x.WWWWWW',
    'WWWWWWWW.......s........WWWWWWWW',
    'WWWWWWWWWW.....u......WWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  ]),
})

export const SILO_3 = Object.freeze({
  ...INSIDE,
  id: 'silo-3',
  name: 'Le Silo · Le Sommet',
  subtitle: 'Niveaux 13 à 15 · Danger : Dame Fouine',
  creatures: { J: 'belette', F: 'fouine' },
  people: {},
  piles: { g: { compte: 'tas', graines: [6, 9], xp: 16, sprite: 'graines' } },
  finds: {},
  places: { Z: 'sommet' },
  exits: { u: { vers: 'silo-2', panneau: '↓ Les Ténèbres' } },
  arrivals: { 'silo-2': 's' },
  rows: Object.freeze([
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWW............WWWWWWWWWW',
    'WWWWWWWW..BB...O....BB..WWWWWWWW',
    'WWWWWWW.......;.;........WWWWWWW',
    'WWWWWW....................WWWWWW',
    'WWWWW..........F...........WWWWW',
    'WWWW..B......;...........B..WWWW',
    'WWWW..B..........;.......B..WWWW',
    'WWWW....J..............J....WWWW',
    'WWWW................HH......WWWW',
    'WWWW.l....HH;......;HH;...l.WWWW',
    'WWWW.....;HH................WWWW',
    'WWWW.........x...x..........WWWW',
    'WWWW................J.......WWWW',
    'WWWWW..B................B..WWWWW',
    'WWWWWW......g..Z.......B..WWWWWW',
    'WWWWWWW..l........g......WWWWWWW',
    'WWWWWWWW.......s......l.WWWWWWWW',
    'WWWWWWWWWW.....u......WWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  ]),
})

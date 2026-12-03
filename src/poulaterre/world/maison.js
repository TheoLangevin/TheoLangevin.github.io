/**
 * La Maison du Fermier and its cellar (season 2, chapter V). Same format as
 * basseCour.js; new characters:
 *   2  a table     4  the stove     5  a cupboard    6  the bed
 *   7  an armchair 8  a bookshelf   9  the stairs down to the cellar
 *   3  a basket: a hen inside cannot be seen          b  a letter of the Fermier
 *   0  Mistigri, the house cat      d  where hens arrive from the cellar
 *   D  the front door               X  the kitchen (a place) / the recipe book (a place)
 * The Fermier walks his rounds through the house with a lantern (`fermier`:
 * the tiles he walks between, in order, his speed, how far and how wide he
 * sees). A hen he sees outside a basket is put back at the front door.
 * The cellar is pitch dark, like the middle floor of the Silo.
 */

export const MAISON = Object.freeze({
  id: 'maison',
  name: 'La Maison du Fermier',
  subtitle: 'Niveaux 18 à 22 · Danger : le Fermier',
  sol: 'plancher',
  decor: 'maison',
  fond: '#150f0c',
  nuit: true,
  creatures: {},
  people: { 0: 'mistigri' },
  piles: {},
  finds: { b: { type: 'lettre', prefix: 'm' } },
  places: { X: 'cuisine' },
  cachettes: '3',
  fermier: Object.freeze({
    chemin: [[19, 17], [19, 9], [8, 9], [8, 14], [10, 20], [16, 17], [22, 17], [30, 16], [31, 9], [24, 9]],
    vitesse: 1.7,
    vue: 3.2,
    angle: 80,
    pause: 1.2,
  }),
  exits: {
    D: { vers: 'ferme', panneau: '↓ Ferme' },
    9: { vers: 'cave', panneau: 'Cave ↓' },
  },
  arrivals: { ferme: 's', cave: 'd' },
  rows: Object.freeze([
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WW8..........lWBB.......BWW.5....666..WW',
    'WW8.......b..WW.........BWW......666..WW',
    'WW...222.....WW......3...WW...........WW',
    'WW...........WW..x.......WW..........bWW',
    'WW..3........WW.....b.xx.WW.........3.WW',
    'WW...........WWB.........WW...........WW',
    'WWWWWWW.WWWWWWWWWWW..WWWWWWWWWWW.WWWWWWW',
    'WW........................l...........WW',
    'WW...3........................3.......WW',
    'WWWWWWWW.WWWWWWWWWW..WWWWWWWWWW.WWWWWWWW',
    'WW9........55.W..........W...........lWW',
    'WW.d..........W..........W..3........8WW',
    'WW...3........W.3........W...........8WW',
    'WW.....X......W..........W...7...7...8WW',
    'WW4...........W..........W............WW',
    'WW4...........W.......................WW',
    'WW....2222.....................22.....WW',
    'WW....2222...............W.....22.....WW',
    'WW............W........3.W............WW',
    'WW.b.......3..W..3....0..W..........b.WW',
    'WWl...........W....s.....W............WW',
    'WWWWWWWWWWWWWWWWWWWDWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  ]),
})

export const CAVE = Object.freeze({
  id: 'cave',
  name: 'La Cave du Fermier',
  subtitle: 'Niveaux 19 à 25 · Danger : Brutus',
  sol: 'plancher',
  decor: 'cave',
  fond: '#0b0908',
  sombre: true,
  creatures: { r: 'egout', w: 'araignee', F: 'brutus' },
  people: {},
  piles: { g: { compte: 'tas', graines: [8, 12], xp: 24, sprite: 'graines' } },
  finds: {},
  places: { X: 'livre' },
  exits: { U: { vers: 'maison', panneau: 'Cuisine ↑' } },
  arrivals: { maison: 's' },
  rows: Object.freeze([
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WW..........xx...X..xx..........WW',
    'WW.w........xx......xx........w.WW',
    'WW..............F...............WW',
    'WW......WW..............WW......WW',
    'WW......WW..............WW......WW',
    'WW..............................WW',
    'WW....r.......BBBBBB.......r....WW',
    'WW..............................WW',
    'WWl............................lWW',
    'WW...xxxx.xxxx......xxxx.xxxx...WW',
    'WW..............................WW',
    'WW..r.....g.....w......g.....r..WW',
    'WW..............................WW',
    'WW......WW..............WW......WW',
    'WW......WW..............WW......WW',
    'WW.HHH......................HHH.WW',
    'WW.HHH..........g...........HHH.WW',
    'WW.........r..........r.........WW',
    'WW..w.........l.s..l.........w..WW',
    'WW..............U...............WW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  ]),
})

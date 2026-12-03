/**
 * La Ferme Abandonnée (chapter IV): 40 × 30 tiles, east of the Champs, at
 * night. Same format as basseCour.js; new characters:
 *   R  the ruined barn (one building)    Y  the old tractor (one building)
 *   O  the old well                       v  tall weeds          l  a lantern
 *   A  Barnabé, the goat                  i  a page of the almanac
 *   z  buzzard   k  alley cat   q  owl    I  the Grand-Duc       X  his oak (a place)
 *   <  the way back to the Champs
 * The night is a veil of moonlight: the hen, the lanterns and the moon light the way.
 */
export const FERME = Object.freeze({
  id: 'ferme',
  name: 'La Ferme Abandonnée',
  subtitle: 'Niveaux 15 à 20 · Danger : le Grand-Duc',
  nuit: true,
  fond: '#0e1712',
  creatures: { z: 'buse', k: 'chat', q: 'chouette', I: 'grandduc' },
  people: { A: 'barnabe' },
  piles: { g: { compte: 'tas', graines: [7, 10], xp: 20, sprite: 'graines' } },
  finds: { i: { type: 'almanach', prefix: 'a' } },
  places: { X: 'nid' },
  buildings: {
    R: { id: 'grange', texte: 'La grange du Fermier. Le toit fuit, les portes pendent, et ça sent encore le foin d’il y a dix ans.' },
    Y: { id: 'tracteur', texte: 'Le vieux tracteur du Fermier. Il ne démarre plus depuis longtemps. Une famille de souris y a fait son nid.' },
  },
  exits: { '<': { vers: 'champs', panneau: '← Champs de Maïs' } },
  arrivals: { champs: 's' },
  rows: Object.freeze([
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT.........................v..........TT',
    'TT.i..RRRRRRRRR...kv...........q....i.TT',
    'TT.v..RRRRRRRRRhh....z.......T..T..T..TT',
    'TT....RRRRRRRRR..........v....q.......TT',
    'TT...oRRRRRRRRR..v........v......q....TT',
    'TT..v.RRRRRRRRR.z.......g....T..T..T..TT',
    'TT....RRRRRRRRR..........k............TT',
    'TT...k....:.....k.o...YYY.........q...TT',
    'TT........:..A........YYY....T..T..T..TT',
    'TT..h..g..:l........::::::::..q.....q.TT',
    'TT.......v:.....v...:....l............TT',
    'TT....v...:..o...g..:k............v...TT',
    'T<:.......:.........:..v..z....i......TT',
    'T<:s:::::::::::::::::.....hh.........vTT',
    'TT...l.v...........l.:................TT',
    'TT...........zv......:..v.....TTTTTT..TT',
    'TT...............O...:.......T......T.TT',
    'TT..###..#####.......:....g..T......T.TT',
    'TT..#........#.....v.:......l.......T.TT',
    'TT..#...z..v.#.......::::::::....T..T.TT',
    'TT..#...h....#..................I...T.TT',
    'TT..........g...~~~~~~............X.T.TT',
    'TT..#.v..l...#.~~~~~~~~.z....T......T.TT',
    'TT..#.i......#..~~~~~~....o..T......T.TT',
    'TT..#####...##.........i......TTTTTT..TT',
    'TTv...........v.........hv............TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ]),
})

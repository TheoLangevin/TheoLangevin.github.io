/**
 * La Ferme Abandonnée (chapter IV): 40 × 30 tiles, east of the Champs, at
 * night. Same format as basseCour.js; new characters:
 *   R  the ruined barn (one building)    Y  the old tractor (one building)
 *   O  the old well                       v  tall weeds          l  a lantern
 *   A  Barnabé, the goat                  i  a page of the almanac
 *   z  buzzard   k  alley cat   q  owl    I  the Grand-Duc       X  his oak (a place)
 *   <  the way back to the Champs
 *   1  the Fermier's house (season 2), D its door, e where hens come out of it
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
    // Tapping the house says why its door is shut (zones.js), or this once it opens.
    1: { id: 'maison', porte: 'D', texte: 'La maison du Fermier. Une lanterne passe derrière les volets. Entre sans bruit.' },
  },
  exits: {
    '<': { vers: 'champs', panneau: '← Champs de Maïs' },
    D: { vers: 'maison', panneau: 'Maison' },
  },
  arrivals: { champs: 's', maison: 'e' },
  rows: Object.freeze([
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT.........................v..1111111.TT',
    'TT.i..RRRRRRRRR...kv..........1111111.TT',
    'TT.v..RRRRRRRRRhh....z......q.1111111.TT',
    'TT....RRRRRRRRR..........v....1111111.TT',
    'TT...oRRRRRRRRR..v........v...111D111.TT',
    'TT..v.RRRRRRRRR.z.......g..T.....e.q..TT',
    'TT....RRRRRRRRR..........k..q....:...iTT',
    'TT...k....:.....k.o...YYY.....T..:..T.TT',
    'TT........:..A........YYY........:....TT',
    'TT..h..g..:l........::::::::::::::...qTT',
    'TT.......v:.....v...:....l............TT',
    'TT....v...:..o...g..:k........Tq..q.T.TT',
    'T<:.......:.........:..v..z...........TT',
    'T<:s:::::::::::::::::.....hh...i...T.vTT',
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

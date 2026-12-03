/**
 * Everything else that lives in the Basse-cour, as text sprites (see hen.js
 * for the format). All face right; the game mirrors them to face left.
 */

const sprite = (rows) => Object.freeze({ width: rows[0].length, height: rows.length, rows: Object.freeze(rows) })

const FOX_BODY = [
  '............o..o..',
  '...........oboobo.',
  '.oo........obbbbo.',
  'owwo......obbebbbo',
  'owbbo.....obbbbbbk',
  'obbbo.oooooobbwwwo',
  '.obbboobbbbbbbwwo.',
  '..obbbbbbbbbbbbo..',
  '...obbbbbbbbbbo...',
  '...odbbbbbbbbbo...',
  '....odwwwwwwddo...',
]

/** A fox cub standing, and mid-stride. o outline, b fur, d shade, w white, k paws and nose, e eye. */
export const FOX = sprite([...FOX_BODY, '.....okko..okko...', '.....okko..okko...', '......kk....kk....'])
export const FOX_STRIDE = sprite([...FOX_BODY, '.....okko...okko..', '....okko....okko..', '....kk.......kk...'])

export const FOX_PALETTE = Object.freeze({
  o: '#3a2018',
  b: '#e07a2e',
  d: '#b8561c',
  w: '#f6efe4',
  k: '#2a1a14',
  e: '#140f0f',
})

/** Goupil le Fourbe: the same shape, darker fur, one yellow eye that has seen things. */
export const GOUPIL_PALETTE = Object.freeze({
  o: '#2a1410',
  b: '#8e3b22',
  d: '#5e2414',
  w: '#d9cbb8',
  k: '#1a0f0c',
  e: '#f4c430',
})

/** Archibald, the old rooster: white, tall comb, long tail. */
export const ROOSTER = sprite([
  '.......k.k.k....',
  '......krkrkrk...',
  '......krrrrrk...',
  '.kk..kbhhbbbk...',
  'kbbk.khbbbebkk..',
  'kbhbkkbbbbbbyyk.',
  'kbbbkbbbbbbbykk.',
  '.kbbbkbbbbbbrk..',
  '.kbbbbbbbbbbrk..',
  '..kbbbbddddbbk..',
  '..kbbbdhhhdbbk..',
  '...kbbbddddbk...',
  '....kkbbbbkk....',
  '......kkkk......',
  '.......l..l.....',
  '......ll.ll.....',
])

export const ROOSTER_PALETTE = Object.freeze({
  k: '#3a2420',
  b: '#e8e4dc',
  d: '#b9b2a6',
  h: '#ffffff',
  r: '#d63031',
  y: '#f4b428',
  e: '#140f0f',
  l: '#f0962a',
})

/** A grain pile, ready to be pecked. */
export const GRAIN_PILE = sprite([
  '....yYy.....',
  '..yYyyYyy...',
  '.yyYyyyYyYy.',
  'yYyyYyyyyYyy',
  '.dddddddddd.',
])

export const GRAIN_PALETTE = Object.freeze({ y: '#f2d27a', Y: '#c99a2e', d: '#4f8a3f' })

/** A golden feather, shed by the Great Celestial Rooster. */
export const FEATHER = sprite([
  '...o...',
  '..oGo..',
  '..oGgo.',
  '.oGGgo.',
  '.oGGgo.',
  '.oGGgo.',
  '..oGgo.',
  '..oGo..',
  '...s...',
  '...s...',
])

export const FEATHER_PALETTE = Object.freeze({ o: '#8a6412', G: '#f7d54a', g: '#d9a81e', s: '#8a6412' })

/** An exploding egg, in flight. */
export const EGG_SPRITE = sprite(['.ooo.', 'owwwo', 'owwwo', 'owwso', '.ooo.'])

export const EGG_PALETTE = Object.freeze({ o: '#7a6a55', w: '#fffaf0', s: '#e0d6c3' })

/** The same sprite all white: the flash of a creature that just got hit. */
export const flashPalette = (palette) => Object.fromEntries(Object.keys(palette).map((key) => [key, '#ffffff']))

// ---- Chapter II: Les Champs de Maïs ------------------------------------------

/** Mémé Pintade: a guinea fowl in a purple shawl. */
export const PINTADE = sprite([
  '..........y.....',
  '.........kyk....',
  '........kuuuk...',
  '........kueuk...',
  '........kuuunn..',
  '........kkurk...',
  '...kkkkkvvvvk...',
  '..kgggvvvvvvvk..',
  '.kgwggvvvvvvvgk.',
  'kgggwgggvvgwggk.',
  'kgwgggwgggwgggk.',
  'kggwgggwgggwggk.',
  '.kgggwgggwgggk..',
  '..kkgggggggkk...',
  '....kkkkkkk.....',
  '.....l...l......',
  '....ll..ll......',
])

export const PINTADE_PALETTE = Object.freeze({
  k: '#2a2430',
  y: '#c9a26b',
  u: '#dfe8f2',
  e: '#140f0f',
  n: '#e0b04a',
  r: '#d63031',
  v: '#8e5cb8',
  g: '#5b5a6e',
  w: '#f4f1ea',
  l: '#e0b04a',
})

/** The Grand Épouvantail, worshipped by crows. */
export const SCARECROW = sprite([
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '..HHHHHHHHHHHH..',
  '....ssssssss....',
  '....skssssks....',
  '....ssssssss....',
  '....sskkkkss....',
  '.....ssssss.....',
  'wwwrrrrrrrrrrwww',
  'w.wrRrRrRrRrrw.w',
  '...rrRrRrRrRr...',
  '....rRrRrRrr....',
  '....rrrrrrrr....',
  '.......tt.......',
  '.......tt.......',
  '.......tt.......',
  '......wttw......',
  '.....w.tt.w.....',
])

export const SCARECROW_PALETTE = Object.freeze({
  h: '#6b4423',
  H: '#8a5a2e',
  s: '#e2cfa0',
  k: '#3a2420',
  w: '#f0d26a',
  r: '#c0392b',
  R: '#8e2a20',
  t: '#7a5230',
})

const RAT_BODY = [
  '..........kk....',
  '.........kpk....',
  '...kkkkkkgggk...',
  '..kgggggggggekk.',
  '.kggggggggggggnk',
  '.kgGggggggggkk..',
  '..kgGgggggggk...',
]

/** A field rat, and mid-scurry. */
export const RAT = sprite([...RAT_BODY, 'tt.kkgkkkkgk....', '..t.kk...kk.....'])
export const RAT_STEP = sprite([...RAT_BODY, 'tt.kkgkkkgkk....', '..t..kk.kk......'])

export const RAT_PALETTE = Object.freeze({
  k: '#2e2a2a',
  p: '#e8a0a8',
  g: '#8a8580',
  G: '#b4b0aa',
  e: '#140f0f',
  n: '#e8a0a8',
  t: '#d88a92',
})

const CROW_LOWER = [
  '..obvvbbbbbbo...',
  '.obvbbbbbbbbo...',
  'obbbbbbbbbbo....',
  'oddbbbbbbbo.....',
  '.oddddbbbo......',
  '...oooooo.......',
  '.....y..y.......',
  '....yy.yy.......',
]

/** A crow, wings folded and wings up. */
export const CROW = sprite([
  '................',
  '..........ooo...',
  '.........obbbo..',
  '........obbebyy.',
  '.........obbbo..',
  '...oooooobbbbo..',
  ...CROW_LOWER,
])
export const CROW_FLAP = sprite([
  '.oo.............',
  '.ovo......ooo...',
  '..ovo....obbbo..',
  '..ovvo..obbebyy.',
  '...ovvo..obbbo..',
  '...ovvvoobbbbo..',
  ...CROW_LOWER,
])

export const CROW_PALETTE = Object.freeze({
  o: '#0e0e14',
  b: '#2b2b3a',
  d: '#17171f',
  v: '#4b4b6e',
  e: '#f6efe4',
  y: '#e0b020',
})

/** Corbak le Noir: a crow with a crown, a purple sheen and a red eye. */
export const CORBAK = sprite(['..........g.g.g.', '..........ggggg.', ...CROW.rows])
export const CORBAK_FLAP = sprite(['..........g.g.g.', '..........ggggg.', ...CROW_FLAP.rows])
export const CORBAK_PALETTE = Object.freeze({ ...CROW_PALETTE, b: '#2e2240', v: '#7a4fb0', e: '#ff3b3b', g: '#f4c430' })

/** A pile of corn kernels. */
export const CORN_PILE = sprite(['....yYy.....', '..yYyoYyy...', '.yyYoyyYyYy.', 'yYyyYyoyyYyy', '.dddddddddd.'])
export const CORN_PALETTE = Object.freeze({ y: '#f6c94a', Y: '#d99a1e', o: '#f9e27a', d: '#4f8a3f' })

/** A torn page of the Grimoire du Grain Sacré, with its wax seal. */
export const PAGE = sprite([
  '.pppppp.',
  'pPPPPPPp',
  'pPllllPp',
  'pPPPPPPp',
  'pPllllPp',
  'pPPPPPPp',
  'pPlllPRp',
  'pPPPPRRp',
  '.pppppp.',
])
export const PAGE_PALETTE = Object.freeze({ p: '#8a6a3a', P: '#f6e7c1', l: '#8a7a5a', R: '#c0392b' })

// ---- Chapter III: Le Silo ------------------------------------------------------

const MOUSE_BODY = [
  '.....kk.....',
  '....kppk....',
  '..kkkggggk..',
  '.kgggggggek.',
  'kgGggggggggn',
  '.kgGgggggkk.',
]

/** A grey mouse of Dame Fouine's guard, and mid-scurry. */
export const MOUSE = sprite([...MOUSE_BODY, 'tt.kgk.kgk..', '..t.k...k...'])
export const MOUSE_STEP = sprite([...MOUSE_BODY, 'tt.kgkkgk...', '..t..k.k....'])

export const MOUSE_PALETTE = Object.freeze({
  k: '#2e2a30',
  p: '#f0a8b8',
  g: '#9a98a2',
  G: '#c4c2cc',
  e: '#140f0f',
  n: '#f0a8b8',
  t: '#e8a0b0',
})

/** A bat of the dark floor, wings out and wings up. */
export const BAT = sprite([
  '.....o....o.....',
  '.....oo..oo.....',
  'o....obbbbo....o',
  'oo..obebbebo..oo',
  'owo.obbbbbbo.owo',
  'owwoobbffbboowwo',
  '.owwwobbbbowwwo.',
  '..owwwoooowwwo..',
  '...ooo....ooo...',
])
export const BAT_FLAP = sprite([
  'oo...o....o...oo',
  'owo..oo..oo..owo',
  'owwo.obbbbo.owwo',
  '.owwobebbebowwo.',
  '..owobbbbbbowo..',
  '...oobbffbboo...',
  '.....obbbbo.....',
  '......oooo......',
  '................',
])

export const BAT_PALETTE = Object.freeze({ o: '#120c16', b: '#4a3a52', w: '#6e5a78', e: '#ff4a4a', f: '#f6efe4' })

const WEASEL_HEAD = ['...............kk...', '..............kbbk..']
const WEASEL_BODY = [
  '.............kbbbbkk',
  '.kkk.........kbebbwn',
  'kbbbk.kkkkkkkkbbbww.',
  '.kbbbkbbbbbbbbbbbwk.',
  '..kkbbbbbbbbbbbbwwk.',
  '....kbwwwwwwwwwwwk..',
]
const WEASEL_LEGS = ['....kbk.......kbk...', '....kk........kk....']
const WEASEL_STRIDE = ['.....kbk.....kbk....', '.....kk......kk.....']

/** A weasel of the top floor, long and quick, standing and mid-stride. */
export const WEASEL = sprite([...WEASEL_HEAD, ...WEASEL_BODY, ...WEASEL_LEGS])
export const WEASEL_RUN = sprite([...WEASEL_HEAD, ...WEASEL_BODY, ...WEASEL_STRIDE])

export const WEASEL_PALETTE = Object.freeze({ k: '#2a1810', b: '#8a5a2e', w: '#f0e2c0', e: '#140f0f', n: '#2a1810' })

/** Dame Fouine la Meunière: a darker weasel in a miller's cap and a floury apron. */
const MILLER_CAP = ['..............cccc..', '.............cccccc.']
export const FOUINE = sprite([...MILLER_CAP, ...WEASEL_BODY, ...WEASEL_LEGS])
export const FOUINE_RUN = sprite([...MILLER_CAP, ...WEASEL_BODY, ...WEASEL_STRIDE])

export const FOUINE_PALETTE = Object.freeze({
  k: '#1c0f08',
  b: '#5e3a22',
  w: '#fbf6ea',
  e: '#ffcf3b',
  n: '#1c0f08',
  c: '#ffffff',
})

/** Pépin, a mouse who used to keep Dame Fouine's books: glasses and a green waistcoat. */
export const PEPIN = sprite([
  '.kk...kk....',
  'kppk.kppk...',
  'kppkkkppkk..',
  '.kgggggggk..',
  '.kgqeqqeqgnk',
  '..kgggggggk.',
  '...kwwwwk...',
  '..kbbbbbbk..',
  '.kgbbwwbbgk.',
  '.kgbbbbbbgk.',
  '..kbbbbbbk..',
  '...kgkkgk...',
  't..kk..kk...',
  '.tt.........',
])

export const PEPIN_PALETTE = Object.freeze({
  k: '#2e2a30',
  p: '#f0a8b8',
  g: '#a8a6b0',
  q: '#e0b04a',
  e: '#140f0f',
  n: '#f0a8b8',
  w: '#f4f1ea',
  b: '#3f7a4a',
  t: '#e8a0b0',
})

/** Gaston, the glowworm: the only light of the dark floor. */
export const GASTON = sprite([
  '.........kk.',
  '........khhk',
  '........khek',
  '.kkkkkkkkhk.',
  'kyyykssssssk',
  'kyYyksksksk.',
  '.kkk.k.k.k..',
])

export const GASTON_PALETTE = Object.freeze({
  k: '#1e2a14',
  h: '#7a8a44',
  e: '#140f0f',
  s: '#4a5a2a',
  y: '#d8f04a',
  Y: '#ffffb0',
})

/** A page of the Fermier's notebook: blue lines and a doodle of a grain. */
export const NOTE = sprite([
  'pppppp..',
  'pWWWWWp.',
  'pWbbbWWp',
  'pWWWWWWp',
  'pWbbbbWp',
  'pWWWWWWp',
  'pWbbWyWp',
  'pWWWyyWp',
  'pppppppp',
])
export const NOTE_PALETTE = Object.freeze({ p: '#6a5a4a', W: '#fbf6e6', b: '#6a8ac0', y: '#e0b020' })

/** A lever on its iron plate, handle tilted left (pulled: drawn mirrored). */
export const LEVER = sprite([
  '.rr.......',
  '.rrk......',
  '...k......',
  '....k.....',
  '....k.....',
  '.....k....',
  '.....k....',
  '..mmmmmm..',
  '.mMMMMMMm.',
  '.mMllMMMm.',
  '.mmmmmmmm.',
])
export const LEVER_PALETTE = Object.freeze({ r: '#d63031', k: '#3a3a44', m: '#2a2a30', M: '#6d737c', l: '#e8473a' })
export const LEVER_DONE_PALETTE = Object.freeze({ ...LEVER_PALETTE, r: '#5cbf4a', l: '#7ee081' })

/** A grille down: iron bars with spikes, a little taller than its tile. */
export const GRILLE = sprite([
  'oooooooooooooooo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  ...Array.from({ length: 14 }, () => '.oMo..oMo..oMo..'),
  '.oMo..oMo..oMo..',
  '.oMo..oMo..oMo..',
  '..o....o....o...',
])
export const GRILLE_PALETTE = Object.freeze({ o: '#1e1e24', M: '#7d8690' })

// ---- Chapter IV: La Ferme Abandonnée ----------------------------------------------

/** A buzzard of the farmyard, wings out and wings up. */
export const BUZZARD = sprite([
  '............ooo...',
  '...........obbbo..',
  '..........obbeboyy',
  '.oooooooooobbbbo..',
  'owwwwwwwwwobbbbbo.',
  '.owwwwwwwwocccbbo.',
  '..oowwwwwwoccccbo.',
  '....ooooooccccbo..',
  '.........occcbo...',
  '.........ottto....',
  '..........y..y....',
  '.........yy.yy....',
])
export const BUZZARD_FLAP = sprite([
  '..oo........ooo...',
  '..owo......obbbo..',
  '...owwo...obbeboyy',
  '....owwwoobbbbo...',
  '.....owwwobbbbbo..',
  '......owwocccbbo..',
  '.......oooccccbo..',
  '..........occcbo..',
  '.........occcbo...',
  '.........ottto....',
  '..........y..y....',
  '.........yy.yy....',
])
export const BUZZARD_PALETTE = Object.freeze({
  o: '#2a1a10',
  b: '#8a5a2e',
  w: '#a8743f',
  c: '#e8d2a0',
  e: '#140f0f',
  y: '#e0b020',
  t: '#6b4423',
})

/** An owl on watch in the orchard, wings folded and wings open. */
export const OWL = sprite([
  '.oo......oo.',
  '.oboooooobo.',
  'obbbbbbbbbbo',
  'obwwwbbwwwbo',
  'obwEwbbwEwbo',
  'obwwwyywwwbo',
  'obbwwwwwwbbo',
  'obbbccccbbbo',
  'obbcdccdcbbo',
  '.obbccccbbo.',
  '..obbbbbbo..',
  '...yy..yy...',
])
export const OWL_FLAP = sprite([
  '.oo......oo.',
  '.oboooooobo.',
  'obbbbbbbbbbo',
  'obwwwbbwwwbo',
  'obwEwbbwEwbo',
  'obwwwyywwwbo',
  'vobwwwwwwbov',
  'vobbccccbbov',
  '.vbcdccdcbv.',
  '..obccccbo..',
  '..obbbbbbo..',
  '...yy..yy...',
])
export const OWL_PALETTE = Object.freeze({
  o: '#2a1e14',
  b: '#b08a5a',
  w: '#f4ead2',
  E: '#1a1010',
  y: '#d8a020',
  c: '#f0e0c0',
  d: '#8a6a3a',
  v: '#c8a070',
})

/** An alley cat, hired by the Grand-Duc to guard the barn. */
export const CAT = sprite([
  '..........o...o.',
  '..........oo.oo.',
  't.........obbbbo',
  'ot........obebeo',
  '.ot......obbbbbn',
  '..ot.oooooobbbbo',
  '...obbbbbbbbbbo.',
  '...obbbbbbbbbbo.',
  '...obdbbbbbbdbo.',
  '...obo.....obo..',
  '...oo......oo...',
])
export const CAT_STEP = sprite([
  '..........o...o.',
  '..........oo.oo.',
  't.........obbbbo',
  'ot........obebeo',
  '.ot......obbbbbn',
  '..ot.oooooobbbbo',
  '...obbbbbbbbbbo.',
  '...obbbbbbbbbbo.',
  '...obdbbbbbbdbo.',
  '....obo...obo...',
  '....oo....oo....',
])
export const CAT_PALETTE = Object.freeze({ o: '#141218', b: '#3e3a46', d: '#2a2730', e: '#f0d020', n: '#e08a9a', t: '#3e3a46' })

/** The Grand-Duc: a great horned owl with orange eyes, perched and in flight. */
export const GRANDDUC = sprite([
  '....oo............oo....',
  '....obo..........obo....',
  '.....oboooooooooobo.....',
  '....obbbbbbbbbbbbbbo....',
  '...obbffffffffffffbbo...',
  '...obfOOOffffffOOOfbo...',
  '...obfOEOffffffOEOfbo...',
  '...obfOOOffyyffOOOfbo...',
  '...obbfffffyyfffffbbo...',
  '..obbbbbccccccccbbbbbo..',
  '..obwbbccdccccdccbbwbo..',
  '..obwbbcdccccccdcbbwbo..',
  '..obwbbccdccccdccbbwbo..',
  '...obwbbccccccccbbwbo...',
  '....obbbbbbbbbbbbbbo....',
  '.....oooooooooooooo.....',
  '.......yy.yyyy.yy.......',
])
export const GRANDDUC_FLY = sprite([
  '....oo............oo....',
  '....obo..........obo....',
  '.....oboooooooooobo.....',
  '....obbbbbbbbbbbbbbo....',
  '...obbffffffffffffbbo...',
  '...obfOOOffffffOOOfbo...',
  '...obfOEOffffffOEOfbo...',
  '...obfOOOffyyffOOOfbo...',
  'oo.obbfffffyyfffffbbo.oo',
  'owwobbbbccccccccbbbbowwo',
  'owwwobbccdccccdccbbowwwo',
  '.owwwobcdccccccdcbowwwo.',
  '..owwwobcdccccdcbowwwo..',
  '...oowobccccccccbowoo...',
  '....obbbbbbbbbbbbbbo....',
  '.....oooooooooooooo.....',
  '.......yy.yyyy.yy.......',
])
export const GRANDDUC_PALETTE = Object.freeze({
  o: '#1e140c',
  b: '#7a5030',
  f: '#c8a070',
  O: '#f08a20',
  E: '#140a04',
  y: '#3a2a1a',
  c: '#d8b888',
  d: '#6a4424',
  w: '#9a6a40',
})

/** Barnabé, the old goat who stayed at the farm. */
export const GOAT = sprite([
  '..........hh....',
  '.........h..h...',
  '.........ohhwo..',
  '........owwwwwo.',
  '........owwewwwo',
  '........owwwwwwn',
  '.........owwwwo.',
  '..oooooooowbbo..',
  '.owwwwwwwwwwbo..',
  'owwwwwwwwwwwo...',
  'owgwwwwwwwwwo...',
  'owwwwwwwwwwgo...',
  '.owwwwwwwwwwo...',
  '..ogo.....ogo...',
  '..ogo.....ogo...',
  '..oko.....oko...',
])
export const GOAT_PALETTE = Object.freeze({
  h: '#c8b48a',
  o: '#3a3028',
  w: '#efe9dd',
  e: '#140f0f',
  n: '#d89aa0',
  b: '#a8a094',
  g: '#c4bcae',
  k: '#2a2420',
})

/** A page of the Fermier's almanac: a crescent moon and a line of forecast. */
export const ALMANAC = sprite([
  'pppppp..',
  'pGGGGGp.',
  'pGyyGGGp',
  'pGyGGGGp',
  'pGyyGGGp',
  'pGGGGGGp',
  'pGbbbbGp',
  'pGGGGGGp',
  'pppppppp',
])
export const ALMANAC_PALETTE = Object.freeze({ p: '#4a3a2a', G: '#e8dcb8', y: '#e0b020', b: '#8a6a4a' })

// ---- Season 2 · Chapter V: L'Ombre du Fermier -----------------------------------

/** The Fermier, in his straw hat, with his lantern: walking, and mid-stride. */
export const FERMIER = sprite([
  '.....hhhhh......',
  '....hHHHHHh.....',
  '..hhhhhhhhhhh...',
  '....ossssso.....',
  '....osesssso....',
  '....osssssno....',
  '....obbbbbo.....',
  '.....obbbo......',
  '...ocuuuuco.....',
  '..occuuuucco....',
  '..ocuuuuuuco....',
  '..ocuuuuuucso...',
  '..ocuuuuuuc.l...',
  '..osuuuuuuo.lll.',
  '...ouuuuuuo.lYl.',
  '...ouuuuuuo.lYl.',
  '...ouuuuuuo.lll.',
  '...ouuuuuuo.....',
  '...ouuuouuo.....',
  '...ouuo.ouuo....',
  '...ouuo..ouo....',
  '...ouuo..ouo....',
  '...obbo..obbo...',
  '..obbbo..obbbo..',
  '..oooo...oooo...',
])
export const FERMIER_STEP = sprite([
  '.....hhhhh......',
  '....hHHHHHh.....',
  '..hhhhhhhhhhh...',
  '....ossssso.....',
  '....osesssso....',
  '....osssssno....',
  '....obbbbbo.....',
  '.....obbbo......',
  '...ocuuuuco.....',
  '..occuuuucco....',
  '..ocuuuuuuco....',
  '..ocuuuuuucso...',
  '..ocuuuuuuc.l...',
  '..osuuuuuuo.lll.',
  '...ouuuuuuo.lYl.',
  '...ouuuuuuo.lYl.',
  '...ouuuuuuo.lll.',
  '...ouuuuuuo.....',
  '...ouuuouuo.....',
  '...ouuo.ouuo....',
  '..ouuo...ouo....',
  '..ouuo....ouo...',
  '..obbo....obbo..',
  '.obbbo....obbbo.',
  '.oooo.....oooo..',
])
export const FERMIER_PALETTE = Object.freeze({ h: '#d8b060', H: '#b08a40', o: '#2a1a10', s: '#e8b890', e: '#140f0f', n: '#d08870', b: '#9a948c', c: '#c0392b', u: '#3a5a8a', l: '#3a3a44', Y: '#ffd34a' })

/** Mistigri, the retired house cat, sitting with his eyes half shut. */
export const MISTIGRI = sprite([
  '....o..o....',
  '....oooo....',
  '...oyyyyo...',
  '...okykyo...',
  '...oyynyo...',
  '....oyyo....',
  '...oyyyyo...',
  '..oyYyyYyo..',
  '..oyyYyyyo..',
  '..oyyyyyyoo.',
  '..oyyyyyyoyo',
  '...oooooooo.',
])
export const MISTIGRI_PALETTE = Object.freeze({ o: '#3a2010', y: '#e08a3a', Y: '#b0602a', k: '#3a2010', n: '#e8a0a8' })

/** A sewer rat of the cellar: the field rat's shape, darker. */
export const SEWER_RAT_PALETTE = Object.freeze({ ...RAT_PALETTE, k: '#141212', g: '#57524c', G: '#77726b', p: '#c08088', n: '#c08088', t: '#b87a84' })

/** A cellar spider, legs one way and the other. */
export const SPIDER = sprite([
  '.o...oooo...o.',
  '..o.obbbbo.o..',
  'oo.obbbbbbo.oo',
  '..obbebbebbo..',
  'oo.obbbbbbo.oo',
  '..o.obbbbo.o..',
  '.o...oooo...o.',
])
export const SPIDER_STEP = sprite([
  'o....oooo....o',
  '.o..obbbbo..o.',
  '..oobbbbbboo..',
  'oo.obebbebo.oo',
  '..oobbbbbboo..',
  '.o..obbbbo..o.',
  'o....oooo....o',
])
export const SPIDER_PALETTE = Object.freeze({ o: '#14101a', b: '#3a2e48', e: '#e83a3a' })

/** Brutus, the Fermier's (very long) dog, with his spiked collar. */
export const BRUTUS = sprite([
  '..............oo....',
  '.............obbo...',
  '............obbbbo..',
  '...........obbebbbo.',
  '...........obbbbbbbn',
  '.o.........obwwwbbo.',
  'obo......oocscscoo..',
  '.obooooooobbbbbbbo..',
  '..obbbbbbbbbbbbbbo..',
  '..obbbbbbbbbbbbbbo..',
  '..obdbbbbbbbbbdbbo..',
  '..obbo.......obbo...',
  '..obbo.......obbo...',
  '..oooo.......oooo...',
])
export const BRUTUS_RUN = sprite([
  '..............oo....',
  '.............obbo...',
  '............obbbbo..',
  '...........obbebbbo.',
  '...........obbbbbbbn',
  '.o.........obwwwbbo.',
  'obo......oocscscoo..',
  '.obooooooobbbbbbbo..',
  '..obbbbbbbbbbbbbbo..',
  '..obbbbbbbbbbbbbbo..',
  '..obdbbbbbbbbbdbbo..',
  '...obbo.....obbo....',
  '...obbo.....obbo....',
  '...oooo.....oooo....',
])
export const BRUTUS_PALETTE = Object.freeze({ o: '#2a1a10', b: '#a06a3a', w: '#f6efe4', e: '#140f0f', n: '#1a1010', c: '#3a3a44', s: '#d8d8e0', d: '#7a4a28' })

/** A letter of the Fermier, with a red stamp. */
export const LETTER = sprite([
  'ooooooooo',
  'oWWWWWWWo',
  'oWoWWWoWo',
  'oWWoWoWWo',
  'oWWWoWWWo',
  'oWWWWWRWo',
  'ooooooooo',
])
export const LETTER_PALETTE = Object.freeze({ o: '#6a5a4a', W: '#f4ecd8', R: '#c0392b' })

// ---- The nest ---------------------------------------------------------------------

/** A chick, standing and mid-step (b body, d wing; colours per kind of chick, game/nest.js). */
const CHICK_BODY = ['....bb..', '...bbeby', '...bbbb.', '.dbbbbb.', 'ddbbbbbd', '.dddddd.']
export const CHICK = sprite([...CHICK_BODY, '..y..y..'])
export const CHICK_STEP = sprite([...CHICK_BODY, '.y...y..'])
export const chickPalette = (couleurs) => Object.freeze({ ...couleurs, e: '#140f0f', y: '#e08a20' })

/** An egg in the nest, for the HUD. */
export const NEST_EGG = EGG_SPRITE

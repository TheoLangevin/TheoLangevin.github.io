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

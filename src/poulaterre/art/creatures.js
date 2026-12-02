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

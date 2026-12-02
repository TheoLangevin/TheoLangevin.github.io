import { plumageById } from '../config.js'

/**
 * The hen, 16 × 18 pixels, facing right. Each character is one pixel:
 *   .  transparent        k  outline
 *   b  plumage            d  plumage shade       h  plumage highlight
 *   r  comb and wattle    y  beak                e  eye         l  legs
 * b, d and h come from the player's plumage (config.js); the rest is fixed.
 */
export const HEN = Object.freeze({
  width: 16,
  height: 18,
  rows: Object.freeze([
    '................',
    '........k.k.k...',
    '.......krkrkrk..',
    '.......krrrrrk..',
    '......kbhhbbbk..',
    '......khbbbebkk.',
    '......kbbbbbbyyk',
    '.k....kbbbbbbyk.',
    'kbk...kbbbbbrk..',
    'khbk..kbbbbbrk..',
    'khbbkkbbbbbbbk..',
    'kbbbbbbddddbbk..',
    '.kbbbbdhhhdbbk..',
    '.kbbbbbddddbk...',
    '..kkbbbbbbkk....',
    '....kkkkkk......',
    '.....l..l.......',
    '....ll.ll.......',
  ]),
})

/** The same hen mid-stride: legs apart. Alternating it with HEN makes her walk. */
export const HEN_STRIDE = Object.freeze({
  width: HEN.width,
  height: HEN.height,
  rows: Object.freeze([...HEN.rows.slice(0, -2), '....l....l......', '...ll...ll......']),
})

/** Colours every hen shares. */
export const HEN_FIXED_COLORS = Object.freeze({
  k: '#3a2420',
  r: '#d63031',
  y: '#f4b428',
  e: '#140f0f',
  l: '#f0962a',
})

/** The full palette of a hen with this plumage. */
export const henPalette = (plumageId) => ({ ...HEN_FIXED_COLORS, ...plumageById(plumageId).colors })

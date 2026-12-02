import { paintSprite } from './pixels.js'

/**
 * Text sprites painted once into small canvases (one canvas pixel per sprite
 * pixel), so the game loop draws an image per sprite instead of hundreds of
 * rectangles. Drawn scaled with smoothing off, they stay sharp.
 */
const cache = new Map()

export function spriteImage(sprite, palette) {
  const key = `${sprite.rows.join('/')}|${Object.entries(palette).join(',')}`
  let image = cache.get(key)
  if (!image) {
    image = document.createElement('canvas')
    image.width = sprite.width
    image.height = sprite.height
    paintSprite(image.getContext('2d'), sprite, palette, 0, 0, 1)
    cache.set(key, image)
  }
  return image
}

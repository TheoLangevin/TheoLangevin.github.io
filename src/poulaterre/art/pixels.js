/**
 * Pixel art drawn from text sprites (see hen.js): one character per pixel,
 * looked up in a palette, '.' left transparent. Drawing at a whole-number
 * scale keeps every pixel square and sharp.
 */
export function paintSprite(ctx, sprite, palette, x, y, scale) {
  sprite.rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = palette[row[i]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x + i * scale, y + j * scale, scale, scale)
    }
  })
}

/**
 * A canvas sized for `sprite` at `scale` CSS pixels per sprite pixel, sharp on
 * high-density screens. `extraRows` leaves room for a bounce.
 */
export function spriteCanvas(sprite, scale, extraRows = 0) {
  const ratio = Math.max(1, Math.round(globalThis.devicePixelRatio ?? 1))
  const canvas = document.createElement('canvas')
  canvas.width = sprite.width * scale * ratio
  canvas.height = (sprite.height + extraRows) * scale * ratio
  canvas.style.width = `${sprite.width * scale}px`
  canvas.style.height = `${(sprite.height + extraRows) * scale}px`
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  return { canvas, ctx, pixel: scale * ratio }
}

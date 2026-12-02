import { HEN, henPalette } from '../art/hen.js'
import { paintSprite, spriteCanvas } from '../art/pixels.js'

const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * A hen on a canvas, bobbing gently (one pixel, twice a second) unless the
 * player asked for reduced motion. Call `dispose()` when its screen goes away.
 */
export function createHenView(plumageId, { scale = 8, bob = true } = {}) {
  const { canvas, ctx, pixel } = spriteCanvas(HEN, scale, 1)
  canvas.className = 'hen'
  canvas.setAttribute('role', 'img')
  let plumage = plumageId
  let up = false

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    paintSprite(ctx, HEN, henPalette(plumage), 0, up ? 0 : pixel, pixel)
  }

  const timer = bob && !calm() ? setInterval(() => ((up = !up), draw()), 500) : null
  draw()

  return {
    canvas,
    setPlumage(id, label) {
      plumage = id
      if (label) canvas.setAttribute('aria-label', label)
      draw()
    },
    dispose: () => clearInterval(timer),
  }
}

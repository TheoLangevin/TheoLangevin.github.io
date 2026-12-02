/**
 * The view onto the map. Sizes are in sprite pixels: `scale` device pixels
 * per sprite pixel, a whole number so pixel art stays sharp.
 */

/** Device pixels per sprite pixel for a screen: about 12 tiles across its short side, 2 to 5 CSS pixels per sprite pixel. */
export function pickScale(cssWidth, cssHeight, ratio = 1) {
  const short = Math.min(cssWidth, cssHeight)
  const css = Math.min(5, Math.max(2, Math.round(short / (16 * 12))))
  return Math.max(1, Math.round(css * ratio))
}

/**
 * Top-left corner of the view (sprite pixels) centred on (focusX, focusY),
 * kept inside the map; a map smaller than the view is centred instead.
 */
export function cameraAt(focusX, focusY, viewWidth, viewHeight, mapWidth, mapHeight) {
  const axis = (focus, view, size) =>
    size <= view ? (size - view) / 2 : Math.min(size - view, Math.max(0, focus - view / 2))
  return { x: axis(focusX, viewWidth, mapWidth), y: axis(focusY, viewHeight, mapHeight) }
}

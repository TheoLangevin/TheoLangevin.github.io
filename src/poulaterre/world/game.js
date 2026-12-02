import { HEN, HEN_STRIDE, henPalette } from '../art/hen.js'
import { spriteImage } from '../art/spriteCache.js'
import { h } from '../ui/dom.js'
import { BASSE_COUR } from './basseCour.js'
import { cameraAt, pickScale } from './camera.js'
import { routeTo, smoothPath } from './path.js'
import { TILE, createTileMap } from './tileMap.js'
import { zoneLayer } from './tiles.js'
import { createWalker } from './walker.js'

/** Seconds between two drawings: 30 images a second is plenty for pixel art and spares the battery. */
const FRAME = 1 / 30
/** Beyond the map's edge, on screens larger than the map. */
const BEYOND = '#1d3b22'
const INK = '#3a2420'
const PAPER = '#fff6dc'

/**
 * The Basse-cour, played alone (step 2): the map, the player's hen walking
 * where they tap, a camera that follows her. `onLeave` goes back to the hen
 * screen. Call start() once the element is in the page, dispose() when done.
 */
export function createGame({ hen, onLeave }) {
  const map = createTileMap(BASSE_COUR)
  const layers = [zoneLayer(map, 0), zoneLayer(map, 1)]
  const walker = createWalker({ x: map.spawn.x + 0.5, y: map.spawn.y + 0.5 })
  const palette = henPalette(hen.couleur)
  const henFrames = [spriteImage(HEN, palette), spriteImage(HEN_STRIDE, palette)]
  const finePointer = globalThis.matchMedia?.('(pointer: fine)').matches ?? false

  const canvas = h('canvas', {
    class: 'world-canvas',
    role: 'img',
    'aria-label': `${map.zone.name}. ${finePointer ? 'Clique' : 'Touche'} le sol pour déplacer ta poule.`,
  })
  const ctx = canvas.getContext('2d')
  const hint = h('p', { class: 'world-hint' }, `${finePointer ? 'Clique sur' : 'Touche'} le sol pour te déplacer.`)
  const element = h(
    'div',
    { class: 'world' },
    canvas,
    h(
      'div',
      { class: 'world-top' },
      h('div', { class: 'world-chip' }, h('strong', {}, `Niv. ${hen.niveau}`), ` ${hen.nom}`),
      h('button', { class: 'btn btn-small', type: 'button', onclick: () => onLeave() }, 'Poulailler'),
    ),
    h(
      'div',
      { class: 'world-banner', 'aria-hidden': 'true' },
      h('strong', {}, map.zone.name),
      h('span', {}, map.zone.subtitle),
    ),
    hint,
  )

  let ratio = 1 // device pixels per CSS pixel
  let scale = 2 // device pixels per sprite pixel
  let offset = { x: 0, y: 0 } // top-left of the view, device pixels
  let marker = null // where the last tap sent the hen
  let clock = 0
  let raf = 0
  let last = 0
  let pending = 0

  function resize() {
    ratio = globalThis.devicePixelRatio || 1
    canvas.width = Math.max(1, Math.round(element.clientWidth * ratio))
    canvas.height = Math.max(1, Math.round(element.clientHeight * ratio))
    scale = pickScale(element.clientWidth, element.clientHeight, ratio)
    ctx.imageSmoothingEnabled = false
    render()
  }

  /** Sprite pixels → device pixels on the canvas. */
  const toScreen = (sx, sy) => ({ x: Math.round(sx * scale) - offset.x, y: Math.round(sy * scale) - offset.y })

  function render() {
    const camera = cameraAt(
      walker.state.x * TILE,
      walker.state.y * TILE,
      canvas.width / scale,
      canvas.height / scale,
      map.width * TILE,
      map.height * TILE,
    )
    offset = { x: Math.round(camera.x * scale), y: Math.round(camera.y * scale) }

    ctx.fillStyle = BEYOND
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    drawGround()
    drawMarker()
    drawHen()
  }

  /** Only the part of the map in view, from whole sprite pixels, so it stays sharp. */
  function drawGround() {
    const layer = layers[Math.floor(clock / 0.7) % 2]
    const sx = Math.max(0, Math.floor(offset.x / scale))
    const sy = Math.max(0, Math.floor(offset.y / scale))
    const sw = Math.min(layer.width - sx, Math.ceil(canvas.width / scale) + 2)
    const sh = Math.min(layer.height - sy, Math.ceil(canvas.height / scale) + 2)
    if (sw <= 0 || sh <= 0) return
    ctx.drawImage(layer, sx, sy, sw, sh, sx * scale - offset.x, sy * scale - offset.y, sw * scale, sh * scale)
  }

  /** A little burst of four pixels where the hen is heading (red when she cannot get there). */
  function drawMarker() {
    if (!marker) return
    const age = clock - marker.at
    if (age > 0.6) return (marker = null)
    const r = 3 + Math.round(age * 8)
    const { x, y } = toScreen(marker.x * TILE, marker.y * TILE)
    const size = 2 * scale
    ctx.globalAlpha = 1 - age / 0.6
    ctx.fillStyle = marker.ok ? PAPER : '#d63031'
    for (const [dx, dy] of [
      [-r, 0],
      [r, 0],
      [0, -r],
      [0, r],
    ]) {
      ctx.fillRect(x + dx * scale - size / 2, y + dy * scale - size / 2, size, size)
    }
    ctx.globalAlpha = 1
  }

  function drawHen() {
    const { state } = walker
    // Feet a little below the tile's centre; the sprite stands on them.
    const feet = toScreen(state.x * TILE, state.y * TILE + 5)
    const striding = state.moving && Math.floor(state.distance * 4) % 2 === 1
    const lift = state.moving ? (striding ? 1 : 0) : Math.floor(clock / 0.6) % 2
    const image = henFrames[striding ? 1 : 0]
    const width = HEN.width * scale
    const height = HEN.height * scale
    const left = feet.x - width / 2
    const top = feet.y - height - lift * scale

    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
    ctx.fillRect(feet.x - 5 * scale, feet.y - scale, 10 * scale, 2 * scale)

    if (state.facing < 0) {
      ctx.save()
      ctx.translate(left + width, top)
      ctx.scale(-1, 1)
      ctx.drawImage(image, 0, 0, width, height)
      ctx.restore()
    } else {
      ctx.drawImage(image, left, top, width, height)
    }

    // The hen's name above her head.
    const size = Math.round(13 * ratio)
    ctx.font = `600 ${size}px "Pixelify Sans", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(2, Math.round(3 * ratio))
    ctx.strokeStyle = INK
    ctx.strokeText(hen.nom, feet.x, top - 2 * scale)
    ctx.fillStyle = PAPER
    ctx.fillText(hen.nom, feet.x, top - 2 * scale)
  }

  function onPointerDown(event) {
    if (!event.isPrimary || event.button > 0) return
    event.preventDefault()
    const box = canvas.getBoundingClientRect()
    const sx = ((event.clientX - box.left) * ratio + offset.x) / scale
    const sy = ((event.clientY - box.top) * ratio + offset.y) / scale
    const target = { x: Math.floor(sx / TILE), y: Math.floor(sy / TILE) }
    const start = { x: Math.floor(walker.state.x), y: Math.floor(walker.state.y) }
    const route = routeTo(map, start, target)
    if (!route) {
      marker = { x: target.x + 0.5, y: target.y + 0.5, at: clock, ok: false }
      return
    }
    walker.walk(smoothPath(map, { x: walker.state.x, y: walker.state.y }, route.path))
    marker = { x: route.goal.x + 0.5, y: route.goal.y + 0.5, at: clock, ok: true }
    hint.classList.add('done')
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    clock += dt
    walker.update(dt)
    pending += dt
    if (pending < FRAME - 0.004) return
    pending = 0
    render()
  }

  function play() {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function pause() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  const onVisibility = () => (document.hidden ? pause() : play())
  const resizeObserver = new ResizeObserver(resize)

  return {
    element,

    start() {
      document.body.classList.add('in-world')
      canvas.addEventListener('pointerdown', onPointerDown)
      document.addEventListener('visibilitychange', onVisibility)
      resizeObserver.observe(element)
      resize()
      // The name is drawn in the pixel font: draw again once it has loaded.
      document.fonts?.load(`600 13px "Pixelify Sans"`).then(render, () => {})
      play()
    },

    dispose() {
      pause()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('visibilitychange', onVisibility)
      document.body.classList.remove('in-world')
    },
  }
}

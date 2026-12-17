import { useEffect, useRef } from 'react'
import { BUILDINGS, isNightHour, SPECIAL_HENS } from '../../config/coop.js'
import { DECOS } from '../../config/farm.js'
import { buildingLevel, owned } from '../../domain/coop.js'
import { layoutOf } from '../../domain/farm.js'
import { drawFarm, newHen, pickTile, stepHens, walkable } from './isoScene.js'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))
const BUILDING = new Map(BUILDINGS.map((b) => [b.id, b]))
const ICONS = Object.fromEntries(DECOS.map((d) => [d.id, d.icon]))
const HEN_ICONS = Object.fromEntries(SPECIAL_HENS.map((h) => [h.id, h.icon]))
const PALETTE = { 'barn-night': 'night', station: 'space', snow: 'snow', 'golden-farm': 'gold', village: 'village', cosmos: 'cosmos', salon: 'salon', matrix: 'matrix', zen: 'zen', mill: 'mill', ocean: 'ocean' }

/** What the scene shows of a coop: where things stand (with the buildings' level), hens, palette. */
function sceneOf(coop) {
  const { items, paths, taken, size } = layoutOf(coop)
  const placed = items.map((it) =>
    it.kind === 'building' ? { ...it, icon: BUILDING.get(it.id).icon, level: buildingLevel(owned(coop, it.id)) } : it,
  )
  const plain = 2 + Math.min(4, Math.floor(Math.log10(coop.lifetime + 1) / 2))
  const badges = coop.equipped.map((id) => HEN.get(id)?.icon ?? null)
  const palette = PALETTE[coop.skin.decor] ?? (isNightHour(new Date().getHours()) ? 'night' : 'day')
  const walkKey = `${size}:${[...taken].sort().join(';')}`
  return { items: placed, paths, palette, hens: plain + badges.length, badges, taken, walkKey, size }
}

/**
 * The farm in isometric view: the buildings the player owns (each on a base
 * of its level's colour), the decorations and paths they laid out, and hens
 * walking around (special hens on the perch carry their emoji). Drawn straight
 * into an SVG, outside React's renders.
 *
 * With `edit` ({ selected: [x, y] | null }) a grid shows, and `onTile(x, y)`
 * gets the tile tapped.
 */
export default function IsoFarm({ coop, edit = null, onTile = null }) {
  const svg = useRef(null)
  const latest = useRef(null)
  latest.current = { ...sceneOf(coop), edit }
  const tap = useRef(onTile)
  tap.current = onTile

  useEffect(() => {
    const element = svg.current
    if (!element) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let hens = []
    let frame = 0
    let last = performance.now()
    let walkKey = null
    let walk = walkable()
    const tick = (time) => {
      const scene = latest.current
      if (scene.walkKey !== walkKey) {
        walkKey = scene.walkKey
        walk = walkable(scene.taken, scene.size)
      }
      while (hens.length < scene.hens) hens.push(newHen(hens.length))
      hens.length = scene.hens
      hens.forEach((h, i) => (h.badge = scene.badges[i] ?? null))
      const dt = Math.min(64, time - last)
      last = time
      if (!reduce) stepHens(hens, dt, walk)
      element.innerHTML = drawFarm({
        width: element.clientWidth,
        height: element.clientHeight,
        time,
        palette: scene.palette,
        items: scene.items,
        paths: scene.paths,
        icons: ICONS,
        henIcons: HEN_ICONS,
        size: scene.size,
        hens: scene.edit ? [] : hens,
        edit: scene.edit,
      })
      if (!reduce) {
        for (const blades of element.querySelectorAll('.iso-blades')) blades.setAttribute('transform', `rotate(${(time / 20) % 360})`)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // A tap on the big hen makes a hen of the yard hop.
    const hop = () => {
      const h = hens[Math.floor(Math.random() * hens.length)]
      if (h && h.hop <= 0) h.hop = 1
    }
    window.addEventListener('coop:tap', hop)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('coop:tap', hop)
    }
  }, [])

  const click = (event) => {
    if (!tap.current) return
    const box = svg.current.getBoundingClientRect()
    const tile = pickTile(event.clientX - box.left, event.clientY - box.top, box.width, box.height, true, latest.current.size)
    if (tile) tap.current(...tile)
  }

  return <svg ref={svg} className={`iso-farm${edit ? ' iso-farm--edit' : ''}`} aria-hidden={!onTile} onClick={onTile ? click : undefined} />
}

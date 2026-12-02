import { useEffect, useRef } from 'react'
import { BUILDINGS, isNightHour, SPECIAL_HENS } from '../../config/coop.js'
import { buildingLevel, owned } from '../../domain/coop.js'
import { drawFarm, newHen, stepHens } from './isoScene.js'

const HEN = new Map(SPECIAL_HENS.map((h) => [h.id, h]))
const PALETTE = { 'barn-night': 'night', station: 'space', snow: 'snow', 'golden-farm': 'gold', village: 'village', cosmos: 'cosmos', zen: 'zen', mill: 'mill', ocean: 'ocean' }

/** What the scene shows of a coop: buildings owned (with their level), hens, palette. */
function sceneOf(coop) {
  const buildings = BUILDINGS.filter((b) => owned(coop, b.id) > 0).map((b) => ({
    id: b.id,
    icon: b.icon,
    level: buildingLevel(owned(coop, b.id)),
  }))
  const plain = 2 + Math.min(4, Math.floor(Math.log10(coop.lifetime + 1) / 2))
  const badges = coop.equipped.map((id) => HEN.get(id)?.icon ?? null)
  const palette = PALETTE[coop.skin.decor] ?? (isNightHour(new Date().getHours()) ? 'night' : 'day')
  return { buildings, palette, hens: plain + badges.length, badges }
}

/**
 * The farm in isometric view: the buildings the player owns, each on a base
 * of its level's colour, and hens walking around (special hens on the perch
 * carry their emoji). Drawn straight into an SVG, outside React's renders.
 */
export default function IsoFarm({ coop }) {
  const svg = useRef(null)
  const latest = useRef(sceneOf(coop))
  latest.current = sceneOf(coop)

  useEffect(() => {
    const element = svg.current
    if (!element) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let hens = []
    let frame = 0
    let last = performance.now()
    const tick = (time) => {
      const scene = latest.current
      while (hens.length < scene.hens) hens.push(newHen(hens.length))
      hens.length = scene.hens
      hens.forEach((h, i) => (h.badge = scene.badges[i] ?? null))
      const dt = Math.min(64, time - last)
      last = time
      if (!reduce) stepHens(hens, dt)
      element.innerHTML = drawFarm({
        width: element.clientWidth,
        height: element.clientHeight,
        time,
        palette: scene.palette,
        buildings: scene.buildings,
        hens,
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

  return <svg ref={svg} className="iso-farm" aria-hidden="true" />
}

import { describe, expect, it } from 'vitest'
import { cameraAt, pickScale } from '../world/camera.js'
import { createWalker } from '../world/walker.js'

describe('a walking hen', () => {
  it('walks at her speed and stops at the end of her route', () => {
    const hen = createWalker({ x: 0, y: 0, speed: 2 })
    hen.walk([
      { x: 2, y: 0 },
      { x: 2, y: 2 },
    ])
    hen.update(0.5)
    expect(hen.state).toMatchObject({ x: 1, y: 0, moving: true, facing: 1 })
    hen.update(1)
    expect(hen.state).toMatchObject({ x: 2, y: 1, moving: true })
    hen.update(10)
    expect(hen.state).toMatchObject({ x: 2, y: 2, moving: false, distance: 4 })
  })

  it('faces where she goes, and keeps facing that way going straight up or down', () => {
    const hen = createWalker({ x: 5, y: 5 })
    hen.walk([{ x: 3, y: 5 }])
    expect(hen.state.facing).toBe(-1)
    hen.update(10)
    hen.walk([{ x: 3, y: 1 }])
    hen.update(10)
    expect(hen.state.facing).toBe(-1)
  })

  it('takes a new route at once, from where she stands', () => {
    const hen = createWalker({ x: 0, y: 0, speed: 1 })
    hen.walk([{ x: 10, y: 0 }])
    hen.update(1)
    hen.walk([{ x: 1, y: 3 }])
    hen.update(1)
    expect(hen.state.x).toBe(1)
    expect(hen.state.y).toBe(1)
  })
})

describe('the camera', () => {
  it('keeps the hen in the middle, but never shows past the map', () => {
    expect(cameraAt(320, 240, 200, 100, 640, 480)).toEqual({ x: 220, y: 190 })
    expect(cameraAt(10, 10, 200, 100, 640, 480)).toEqual({ x: 0, y: 0 })
    expect(cameraAt(630, 470, 200, 100, 640, 480)).toEqual({ x: 440, y: 380 })
  })

  it('centres a map smaller than the screen', () => {
    expect(cameraAt(100, 100, 800, 600, 640, 480)).toEqual({ x: -80, y: -60 })
  })

  it('zooms by whole device pixels, about 12 tiles across the short side', () => {
    expect(pickScale(390, 844, 3)).toBe(6)
    expect(pickScale(1280, 800, 2)).toBe(8)
    expect(pickScale(320, 480, 1)).toBe(2)
    expect(pickScale(2560, 1440, 1)).toBe(5)
  })
})

import { describe, expect, it } from 'vitest'
import { headingTo, isNeedleStill, shortestTurn, swingNeedle, type Needle } from './compassNeedle'

const FRAME_SECONDS = 1 / 60

function swingFor(seconds: number, start: Needle, heading: number): Needle[] {
  const swings = [start]
  for (let elapsed = 0; elapsed < seconds; elapsed += FRAME_SECONDS) swings.push(swingNeedle(swings.at(-1)!, heading, FRAME_SECONDS))
  return swings
}

describe('heading of a point', () => {
  const centre = { x: 100, y: 100 }

  it.each([
    ['above', { x: 100, y: 0 }, 0],
    ['on the right', { x: 200, y: 100 }, 90],
    ['below', { x: 100, y: 200 }, 180],
    ['on the left', { x: 0, y: 100 }, -90],
  ])('%s', (_, point, heading) => {
    expect(headingTo(centre, point)).toBeCloseTo(heading)
  })
})

describe('shortest turn', () => {
  it('never goes past half a turn', () => {
    expect(shortestTurn(170, -170)).toBe(20)
    expect(shortestTurn(-170, 170)).toBe(-20)
    expect(shortestTurn(10, 100)).toBe(90)
  })

  it('counts from an angle beyond a full turn', () => {
    expect(shortestTurn(725, 0)).toBe(-5)
    expect(shortestTurn(-725, 0)).toBe(5)
  })
})

describe('compass needle', () => {
  it('settles on its heading within three seconds', () => {
    expect(isNeedleStill(swingFor(3, { angle: 0, velocity: 0 }, 120).at(-1)!, 120)).toBe(true)
  })

  it('swings a little past its heading, like a real one', () => {
    const farthest = Math.max(...swingFor(2, { angle: 0, velocity: 0 }, 100).map(({ angle }) => angle))
    expect(farthest).toBeGreaterThan(101)
    expect(farthest).toBeLessThan(130)
  })

  it('takes the shortest way round', () => {
    const { angle } = swingFor(3, { angle: 170, velocity: 0 }, -170).at(-1)!
    expect(angle).toBeCloseTo(190, 0)
  })

  it('does not fly off after a long pause', () => {
    const { angle } = swingNeedle({ angle: 0, velocity: 0 }, 90, 60)
    expect(Math.abs(angle)).toBeLessThan(90)
  })
})

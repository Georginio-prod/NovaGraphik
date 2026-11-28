import { describe, expect, it } from 'vitest'
import { bearingOf, polarPoint, spokePoints, turnTowards } from './compass'

const CENTER = { x: 100, y: 100 }

describe('bearingOf', () => {
  it('spreads directions evenly clockwise from north', () => {
    expect([0, 1, 2, 3].map((i) => bearingOf(i, 4))).toEqual([0, 90, 180, 270])
  })

  it('returns north when there is no direction', () => {
    expect(bearingOf(0, 0)).toBe(0)
  })
})

describe('polarPoint', () => {
  it('points up for north and right for east', () => {
    const north = polarPoint(CENTER, 50, 0)
    const east = polarPoint(CENTER, 50, 90)
    expect(north.x).toBeCloseTo(100)
    expect(north.y).toBeCloseTo(50)
    expect(east.x).toBeCloseTo(150)
    expect(east.y).toBeCloseTo(100)
  })
})

describe('spokePoints', () => {
  it('tapers from the center to a tip at the given length', () => {
    expect(spokePoints(CENTER, 50, 5, 0)).toBe('95,100 100,50 105,100')
  })
})

describe('turnTowards', () => {
  it('turns directly when the target is close', () => {
    expect(turnTowards(0, 90)).toBe(90)
  })

  it('takes the short way across north', () => {
    expect(turnTowards(315, 0)).toBe(360)
    expect(turnTowards(0, 315)).toBe(-45)
  })

  it('keeps accumulating after several laps', () => {
    expect(turnTowards(720, 45)).toBe(765)
  })
})

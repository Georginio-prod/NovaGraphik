// Geometry of the Nova compass rose: one bearing per service, measured in
// degrees clockwise from north, as on a real compass.

export interface Point {
  x: number
  y: number
}

const FULL_TURN = 360
const HALF_TURN = 180
const QUARTER_TURN = 90

/** Bearing of the `index`-th of `count` evenly spaced directions. */
export function bearingOf(index: number, count: number): number {
  return count > 0 ? (index * FULL_TURN) / count : 0
}

/** Point `radius` away from `center` along `bearing`. */
export function polarPoint(center: Point, radius: number, bearing: number): Point {
  const radians = ((bearing - QUARTER_TURN) * Math.PI) / HALF_TURN
  return {
    x: center.x + radius * Math.cos(radians),
    y: center.y + radius * Math.sin(radians),
  }
}

/** SVG `points` of a spoke tapering from `halfWidth` at the center to a tip. */
export function spokePoints(center: Point, length: number, halfWidth: number, bearing: number): string {
  const tip = polarPoint(center, length, bearing)
  const left = polarPoint(center, halfWidth, bearing - QUARTER_TURN)
  const right = polarPoint(center, halfWidth, bearing + QUARTER_TURN)
  return [left, tip, right].map(({ x, y }) => `${round(x)},${round(y)}`).join(' ')
}

/**
 * Next cumulative needle angle when turning from `current` to `bearing`,
 * taking the short way round so the needle never spins a full lap.
 */
export function turnTowards(current: number, bearing: number): number {
  const delta = ((((bearing - current) % FULL_TURN) + FULL_TURN + HALF_TURN) % FULL_TURN) - HALF_TURN
  return current + delta
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}

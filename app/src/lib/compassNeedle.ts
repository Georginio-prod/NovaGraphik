// A compass needle: it takes the shortest way to its heading, swings a little past it
// and settles. Only the arithmetic lives here, the 404 page draws it.

export interface Point {
  x: number
  y: number
}

export interface Needle {
  /** Degrees clockwise from the top; keeps counting past a full turn. */
  angle: number
  /** Degrees per second. */
  velocity: number
}

const FULL_TURN_DEGREES = 360
const HALF_TURN_DEGREES = 180
/** How hard the heading pulls the needle, per second squared: about one swing a second. */
const PULL = 42
/** Friction per second: one light swing past the heading, then still. */
const FRICTION = 6.5
/** Longest time to compute in one go: after a pause (hidden tab, slow start), the needle would fly off. */
export const MAX_SWING_SECONDS = 1 / 30
const STILL_ANGLE_DEGREES = 0.05
const STILL_VELOCITY = 0.5

/** Direction of `to` seen from `from`, in degrees clockwise from the top. */
export function headingTo(from: Point, to: Point): number {
  return (Math.atan2(to.x - from.x, from.y - to.y) * HALF_TURN_DEGREES) / Math.PI
}

/** Signed turn from one angle to another by the shortest way, at most half a turn. */
export function shortestTurn(fromDegrees: number, toDegrees: number): number {
  const turn = (toDegrees - fromDegrees) % FULL_TURN_DEGREES
  if (turn > HALF_TURN_DEGREES) return turn - FULL_TURN_DEGREES
  if (turn < -HALF_TURN_DEGREES) return turn + FULL_TURN_DEGREES
  return turn
}

/** The needle `seconds` later (at most MAX_SWING_SECONDS), called by `heading`. */
export function swingNeedle(needle: Needle, heading: number, seconds: number): Needle {
  const step = Math.min(seconds, MAX_SWING_SECONDS)
  const velocity = needle.velocity + (shortestTurn(needle.angle, heading) * PULL - needle.velocity * FRICTION) * step
  return { angle: needle.angle + velocity * step, velocity }
}

export function isNeedleStill(needle: Needle, heading: number): boolean {
  return Math.abs(shortestTurn(needle.angle, heading)) < STILL_ANGLE_DEGREES && Math.abs(needle.velocity) < STILL_VELOCITY
}

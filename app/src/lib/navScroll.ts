// Scroll behaviour of the floating navbar ("boussole repliable"): while the reader
// scrolls down, the bar folds into a small capsule (compass + page title) docked on the
// right, away from the text; it unfolds
// on the way back up, when the capsule is tapped, or when keyboard focus enters it.

/** Past this scroll offset, scrolling down folds the bar. */
export const FOLD_AFTER_PX = 120
/** Scroll distance in one direction needed before the direction counts (ignores jitter). */
export const SCROLL_DIRECTION_THRESHOLD_PX = 8
/** How far the compass turns for every scrolled pixel. */
export const COMPASS_DEGREES_PER_PX = 0.12
/** Gap between the folded capsule and the right edge of the window. */
export const CAPSULE_EDGE_GAP_PX = 8

const FULL_TURN_DEGREES = 360

export interface ScrollDirection {
  /** Offset where the current direction was last confirmed. */
  anchorY: number
  isScrollingUp: boolean
}

export interface NavFoldState {
  scrollY: number
  isScrollingUp: boolean
  hasKeyboardFocus: boolean
  isOpenedByReader: boolean
}

export const INITIAL_SCROLL_DIRECTION: ScrollDirection = { anchorY: 0, isScrollingUp: true }

/** Updates the scroll direction once the reader has moved far enough from the last anchor. */
export function trackScrollDirection(
  direction: ScrollDirection,
  scrollY: number,
  threshold = SCROLL_DIRECTION_THRESHOLD_PX,
): ScrollDirection {
  const distance = scrollY - direction.anchorY
  if (Math.abs(distance) < threshold) return direction
  return { anchorY: scrollY, isScrollingUp: distance < 0 }
}

/** The bar folds only while reading downwards and nobody is reaching for it. */
export function shouldFoldNav({ scrollY, isScrollingUp, hasKeyboardFocus, isOpenedByReader }: NavFoldState): boolean {
  const wantsFullNav = isScrollingUp || hasKeyboardFocus || isOpenedByReader
  return scrollY > FOLD_AFTER_PX && !wantsFullNav
}

/**
 * How far past the bar's right end the folded capsule goes, so it docks against the
 * page's right edge (scrollbar excluded), in the page margin, rather than over the centred content.
 */
export function capsuleShift(pageRight: number, barRight: number): number {
  return Math.max(0, pageRight - CAPSULE_EDGE_GAP_PX - barRight)
}

/** Angle of the compass for a scroll offset, kept within one turn. */
export function compassAngle(scrollY: number): number {
  const angle = (Math.max(0, scrollY) * COMPASS_DEGREES_PER_PX) % FULL_TURN_DEGREES
  return Math.round(angle * 10) / 10
}

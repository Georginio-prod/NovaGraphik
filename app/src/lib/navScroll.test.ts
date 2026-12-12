import { describe, expect, it } from 'vitest'
import {
  CAPSULE_EDGE_GAP_PX,
  FOLD_AFTER_PX,
  INITIAL_SCROLL_DIRECTION,
  SCROLL_DIRECTION_THRESHOLD_PX,
  capsuleShift,
  compassAngle,
  shouldFoldNav,
  trackScrollDirection,
  type NavFoldState,
} from './navScroll'

function foldState(overrides: Partial<NavFoldState>): NavFoldState {
  return {
    scrollY: FOLD_AFTER_PX + 400,
    isScrollingUp: false,
    hasKeyboardFocus: false,
    isOpenedByReader: false,
    ...overrides,
  }
}

describe('trackScrollDirection', () => {
  it('ignores movements smaller than the threshold', () => {
    const direction = trackScrollDirection(INITIAL_SCROLL_DIRECTION, SCROLL_DIRECTION_THRESHOLD_PX - 1)

    expect(direction).toBe(INITIAL_SCROLL_DIRECTION)
  })

  it('detects scrolling down once the threshold is reached', () => {
    const direction = trackScrollDirection(INITIAL_SCROLL_DIRECTION, 300)

    expect(direction).toEqual({ anchorY: 300, isScrollingUp: false })
  })

  it('detects scrolling back up from the last anchor', () => {
    const direction = trackScrollDirection({ anchorY: 900, isScrollingUp: false }, 880)

    expect(direction).toEqual({ anchorY: 880, isScrollingUp: true })
  })

  it('accumulates small steps until they add up to the threshold', () => {
    const halfStep = SCROLL_DIRECTION_THRESHOLD_PX / 2
    const afterOneStep = trackScrollDirection({ anchorY: 500, isScrollingUp: true }, 500 + halfStep)
    const afterTwoSteps = trackScrollDirection(afterOneStep, 500 + 2 * halfStep)

    expect(afterOneStep.isScrollingUp).toBe(true)
    expect(afterTwoSteps.isScrollingUp).toBe(false)
  })
})

describe('shouldFoldNav', () => {
  it('folds while reading downwards past the fold limit', () => {
    expect(shouldFoldNav(foldState({}))).toBe(true)
  })

  it('never folds near the top of the page', () => {
    expect(shouldFoldNav(foldState({ scrollY: FOLD_AFTER_PX }))).toBe(false)
  })

  it('unfolds when scrolling back up', () => {
    expect(shouldFoldNav(foldState({ isScrollingUp: true }))).toBe(false)
  })

  it('unfolds while keyboard focus is inside the navbar', () => {
    expect(shouldFoldNav(foldState({ hasKeyboardFocus: true }))).toBe(false)
  })

  it('unfolds when the reader taps the capsule', () => {
    expect(shouldFoldNav(foldState({ isOpenedByReader: true }))).toBe(false)
  })
})

describe('capsuleShift', () => {
  it('pushes the capsule from the bar end to the page edge on wide screens', () => {
    const pageRight = 1425
    const barRight = 1312

    expect(capsuleShift(pageRight, barRight)).toBe(pageRight - CAPSULE_EDGE_GAP_PX - barRight)
  })

  it('keeps the capsule at the bar end when the bar already reaches the edge', () => {
    expect(capsuleShift(375, 375 - CAPSULE_EDGE_GAP_PX)).toBe(0)
  })

  it('never pulls the capsule inside the bar', () => {
    expect(capsuleShift(768, 768 - 4)).toBe(0)
  })
})

describe('compassAngle', () => {
  it('starts upright at the top of the page', () => {
    expect(compassAngle(0)).toBe(0)
  })

  it('turns with the scroll offset', () => {
    expect(compassAngle(500)).toBe(60)
  })

  it('wraps after a full turn', () => {
    expect(compassAngle(3100)).toBe(12)
  })

  it('stays upright on negative overscroll', () => {
    expect(compassAngle(-80)).toBe(0)
  })
})

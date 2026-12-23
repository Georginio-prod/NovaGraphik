import { describe, expect, it } from 'vitest'
import { COVERAGE_OPTIONS, COVERAGE_PLANS, cheaperPlan, clampOption, coverageDetails, coverageExtras, coveragePlan, moveToPlan, type CoverageOptionId } from './coverage'

const basic = coveragePlan('basic')
const standard = coveragePlan('standard')
const option = (id: CoverageOptionId) => COVERAGE_OPTIONS.find((candidate) => candidate.id === id)!

describe('coverage packages', () => {
  it('starts at 150 000 with two 4K cameras, a photo camera, 20 minutes and 20 photos', () => {
    expect(basic.price).toBe(150_000)
    expect(coverageDetails(basic.includes, 'fr')).toBe('2 caméras 4K, 1 appareil photo, vidéo de 20 min max, 20 photos')
  })

  it('brings drones from the standard package on', () => {
    expect(basic.includes.drones).toBe(0)
    expect(coverageDetails({ ...standard.includes, hasUsbKey: true }, 'en')).toBe(
      '3 4K cameras, 1 photo camera, 1 drone, video up to 30 min, 50 photos, USB stick',
    )
  })
})

describe('coverageExtras', () => {
  it('costs nothing for the package as it is, USB stick included', () => {
    expect(coverageExtras(basic, { ...basic.includes, hasUsbKey: true })).toBe(0)
  })

  it('adds up each option, by whole steps', () => {
    const job = { ...basic.includes, cameras: 3, videoMinutes: 40, photos: 50 }
    expect(coverageExtras(basic, job)).toBe(35_000 + 2 * 15_000 + 3 * 5_000)
  })
})

describe('clampOption', () => {
  it('never goes below the package nor past the most on offer', () => {
    expect([0, 2, 5, 99, Number.NaN].map((typed) => clampOption(basic, option('cameras'), typed))).toEqual([2, 2, 5, 8, 2])
  })

  it('rounds a typed amount up to a whole step', () => {
    expect(clampOption(basic, option('photos'), 33)).toBe(40)
    expect(clampOption(basic, option('videoMinutes'), 9999)).toBe(180)
  })
})

describe('cheaperPlan', () => {
  it('stays silent while the package is the best price', () => {
    expect(cheaperPlan(COVERAGE_PLANS, basic, basic.includes)).toBeNull()
    expect(cheaperPlan(COVERAGE_PLANS, basic, { ...basic.includes, drones: 1 })).toBeNull()
  })

  it('points to the package that covers the same for less', () => {
    expect(basic.price + coverageExtras(basic, standard.includes)).toBeGreaterThan(standard.price)
    expect(cheaperPlan(COVERAGE_PLANS, basic, standard.includes)).toEqual({ plan: standard, total: 250_000 })
  })
})

describe('moveToPlan', () => {
  it('keeps what the client added', () => {
    const job = { ...basic.includes, photos: 80, hasUsbKey: true }
    expect(moveToPlan(basic, standard, job)).toEqual({ ...standard.includes, photos: 80, hasUsbKey: true })
  })

  it('comes back to the price of a smaller package when nothing was added', () => {
    expect(moveToPlan(standard, basic, standard.includes)).toEqual(basic.includes)
  })
})

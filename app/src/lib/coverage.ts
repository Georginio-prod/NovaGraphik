import { getLocale, messagesFor } from '@/i18n'
import type { Locale } from '@/i18n/locales'

// Event coverage: three packages the client then adjusts — cameras, drones, length
// of the video, photos. A package never goes below what it includes; each addition
// has its own price. All the coverage prices of the site are in this file.

export interface CoverageJob {
  cameras: number
  photoCameras: number
  drones: number
  /** Longest the video can be. */
  videoMinutes: number
  photos: number
  /** Included in every package, handed over when the client asks for it. */
  hasUsbKey: boolean
}

export type CoveragePlanId = 'basic' | 'standard' | 'premium'
export type CoverageOptionId = 'cameras' | 'photoCameras' | 'drones' | 'videoMinutes' | 'photos'

export interface CoveragePlan {
  id: CoveragePlanId
  price: number
  includes: CoverageJob
}

export interface CoverageOption {
  id: CoverageOptionId
  /** How much one press of "+" adds, at `stepPrice`. */
  step: number
  stepPrice: number
  max: number
}

export const COVERAGE_PLANS: CoveragePlan[] = [
  {
    id: 'basic',
    price: 150_000,
    includes: { cameras: 2, photoCameras: 1, drones: 0, videoMinutes: 20, photos: 20, hasUsbKey: false },
  },
  {
    id: 'standard',
    price: 250_000,
    includes: { cameras: 3, photoCameras: 1, drones: 1, videoMinutes: 30, photos: 50, hasUsbKey: false },
  },
  {
    id: 'premium',
    price: 400_000,
    includes: { cameras: 4, photoCameras: 2, drones: 2, videoMinutes: 60, photos: 100, hasUsbKey: false },
  },
]

export const COVERAGE_OPTIONS: CoverageOption[] = [
  { id: 'cameras', step: 1, stepPrice: 35_000, max: 8 },
  { id: 'photoCameras', step: 1, stepPrice: 25_000, max: 4 },
  { id: 'drones', step: 1, stepPrice: 60_000, max: 3 },
  { id: 'videoMinutes', step: 10, stepPrice: 15_000, max: 180 },
  { id: 'photos', step: 10, stepPrice: 5_000, max: 500 },
]

export function coveragePlan(id: CoveragePlanId): CoveragePlan {
  return COVERAGE_PLANS.find((plan) => plan.id === id)!
}

/** What one option costs on top of the package. */
export function optionPrice(plan: CoveragePlan, option: CoverageOption, job: CoverageJob): number {
  const added = Math.max(0, job[option.id] - plan.includes[option.id])
  return Math.ceil(added / option.step) * option.stepPrice
}

/** Everything the client added to the package. */
export function coverageExtras(plan: CoveragePlan, job: CoverageJob): number {
  return COVERAGE_OPTIONS.reduce((sum, option) => sum + optionPrice(plan, option, job), 0)
}

/** A typed amount, by whole steps, between what the package includes and the most on offer. */
export function clampOption(plan: CoveragePlan, option: CoverageOption, amount: number): number {
  const min = plan.includes[option.id]
  if (!Number.isFinite(amount)) return min
  const steps = Math.ceil((Math.min(option.max, Math.max(min, Math.round(amount))) - min) / option.step)
  return min + steps * option.step
}

/** The client moves to another package: it comes as it is, with what they had added to the first one. */
export function moveToPlan(from: CoveragePlan, to: CoveragePlan, job: CoverageJob): CoverageJob {
  const moved: CoverageJob = { ...to.includes, hasUsbKey: job.hasUsbKey }
  for (const option of COVERAGE_OPTIONS) {
    if (job[option.id] > from.includes[option.id]) moved[option.id] = clampOption(to, option, job[option.id])
  }
  return moved
}

/** The package that does the whole job for less than the current one with its additions, if any. */
export function cheaperPlan(
  plans: readonly CoveragePlan[],
  current: CoveragePlan,
  job: CoverageJob,
): { plan: CoveragePlan; total: number } | null {
  const totals = [current, ...plans].map((plan) => ({ plan, total: plan.price + coverageExtras(plan, job) }))
  const best = totals.reduce((lowest, candidate) => (candidate.total < lowest.total ? candidate : lowest))
  return best.plan.id === current.id ? null : best
}

/** "3 caméras 4K, 1 appareil photo, 1 drone, vidéo de 30 min max, 50 photos, clé USB" */
export function coverageDetails(job: CoverageJob, locale: Locale = getLocale()): string {
  const { amounts, usbKey } = messagesFor(locale).coverage
  const parts = COVERAGE_OPTIONS.filter(({ id }) => job[id] > 0).map(({ id }) => amounts[id](job[id]))
  return [...parts, ...(job.hasUsbKey ? [usbKey] : [])].join(', ')
}

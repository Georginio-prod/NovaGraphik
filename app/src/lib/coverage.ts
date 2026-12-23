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
  /** Handed over on a USB stick: free when the package includes it, otherwise billed on top, in the quote. */
  hasUsbKey: boolean
}

export type CoveragePlanId = 'basic' | 'standard' | 'premium'
export type CoverageOptionId = 'cameras' | 'photoCameras' | 'drones' | 'videoMinutes' | 'photos'

export interface CoveragePlan {
  id: CoveragePlanId
  price: number
  includes: CoverageJob
  /** Where the event decides how many come, the most at the same price; `includes` has the least. */
  upTo?: Partial<Record<CoverageOptionId, number>>
  /** Short advertising videos made on top of the event's own. */
  creativeVideos: number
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
    creativeVideos: 0,
  },
  {
    id: 'standard',
    price: 250_000,
    includes: { cameras: 3, photoCameras: 1, drones: 1, videoMinutes: 30, photos: 50, hasUsbKey: true },
    creativeVideos: 0,
  },
  {
    id: 'premium',
    price: 400_000,
    includes: { cameras: 5, photoCameras: 3, drones: 2, videoMinutes: 60, photos: 100, hasUsbKey: true },
    upTo: { cameras: 6, photoCameras: 4 },
    creativeVideos: 2,
  },
]

export const COVERAGE_OPTIONS: CoverageOption[] = [
  { id: 'cameras', step: 1, stepPrice: 35_000, max: 8 },
  { id: 'photoCameras', step: 1, stepPrice: 25_000, max: 6 },
  { id: 'drones', step: 1, stepPrice: 60_000, max: 3 },
  { id: 'videoMinutes', step: 10, stepPrice: 15_000, max: 180 },
  { id: 'photos', step: 10, stepPrice: 5_000, max: 500 },
]

export function coveragePlan(id: CoveragePlanId): CoveragePlan {
  return COVERAGE_PLANS.find((plan) => plan.id === id)!
}

/** The most the package covers at its own price. */
function includedUpTo(plan: CoveragePlan, id: CoverageOptionId): number {
  return plan.upTo?.[id] ?? plan.includes[id]
}

/** The client asked for the USB stick and the package does not offer it. */
export function isUsbKeyBilled(plan: CoveragePlan, job: CoverageJob): boolean {
  return job.hasUsbKey && !plan.includes.hasUsbKey
}

/** What one option costs on top of the package. */
export function optionPrice(plan: CoveragePlan, option: CoverageOption, job: CoverageJob): number {
  const added = Math.max(0, job[option.id] - includedUpTo(plan, option.id))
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
  const moved: CoverageJob = { ...to.includes, hasUsbKey: to.includes.hasUsbKey || isUsbKeyBilled(from, job) }
  for (const option of COVERAGE_OPTIONS) {
    if (job[option.id] > includedUpTo(from, option.id)) moved[option.id] = clampOption(to, option, job[option.id])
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

export type CoverageFeatureId = CoverageOptionId | 'creativeVideos' | 'usbKey'

export interface CoverageFeature {
  id: CoverageFeatureId
  text: string
  /** How many come is settled with the client, by the event: "5 à 6 caméras 4K". */
  dependsOnEvent: boolean
}

const EQUIPMENT: readonly CoverageFeatureId[] = ['cameras', 'photoCameras', 'drones']

/** What the client gets, in the order it is read: equipment, videos, photos, USB stick. */
export function coverageFeatures(plan: CoveragePlan, job: CoverageJob, locale: Locale = getLocale()): CoverageFeature[] {
  const text = messagesFor(locale).coverage
  const optionFeature = (id: CoverageOptionId): CoverageFeature[] => {
    const amount = job[id]
    if (!amount) return []
    const most = includedUpTo(plan, id)
    const dependsOnEvent = amount === plan.includes[id] && most > amount
    return [{ id, dependsOnEvent, text: dependsOnEvent ? text.range(amount, text.amounts[id](most)) : text.amounts[id](amount) }]
  }
  const creativeVideos: CoverageFeature[] = plan.creativeVideos
    ? [{ id: 'creativeVideos', text: text.creativeVideos(plan.creativeVideos), dependsOnEvent: false }]
    : []
  const usbKey = plan.includes.hasUsbKey ? text.usbKeyOffered : job.hasUsbKey ? text.usbKeyBilled : text.usbKeyOnRequest
  return [
    ...optionFeature('cameras'),
    ...optionFeature('photoCameras'),
    ...optionFeature('drones'),
    ...creativeVideos,
    ...optionFeature('videoMinutes'),
    ...optionFeature('photos'),
    { id: 'usbKey', text: usbKey, dependsOnEvent: false },
  ]
}

/** The features in one line; "selon l'événement" is said once, after the last one it applies to. */
function joinFeatures(features: readonly CoverageFeature[], locale: Locale): string {
  const { byEvent } = messagesFor(locale).coverage
  const lastByEvent = features.map(({ dependsOnEvent }) => dependsOnEvent).lastIndexOf(true)
  return features.map(({ text }, index) => (index === lastByEvent ? byEvent(text) : text)).join(', ')
}

/** "3 caméras 4K, 1 appareil photo, 1 drone, vidéo de l'événement de 30 min max, 50 photos, clé USB offerte" */
export function coverageDetails(plan: CoveragePlan, job: CoverageJob, locale: Locale = getLocale()): string {
  const hasUsbKey = plan.includes.hasUsbKey || job.hasUsbKey
  return joinFeatures(coverageFeatures(plan, job, locale).filter(({ id }) => id !== 'usbKey' || hasUsbKey), locale)
}

/** The package as it is, in a few lines: the equipment together, then each thing delivered. */
export function coverageHighlights(plan: CoveragePlan, locale: Locale = getLocale()): string[] {
  const features = coverageFeatures(plan, plan.includes, locale)
  const isEquipment = ({ id }: CoverageFeature) => EQUIPMENT.includes(id)
  return [joinFeatures(features.filter(isEquipment), locale), ...features.filter((feature) => !isEquipment(feature)).map(({ text }) => text)]
}

import { getLocale, localeTag } from '@/i18n'
import type { Locale } from '@/i18n/locales'

// Prints priced per square metre (tarpaulins, stickers): the visitor gives the
// size of one copy, the price follows the surface of all of them. Sizes are kept
// in whole centimetres, so surfaces and prices stay exact.

export interface PrintJob {
  widthCm: number
  heightCm: number
  /** Cut to shape, priced per square metre on top of the print (stickers only). */
  isCut: boolean
}

export type LengthUnit = 'm' | 'cm'

/** One square metre: the size the grid price is given for. */
export const DEFAULT_PRINT_JOB: PrintJob = { widthCm: 100, heightCm: 100, isCut: false }

/** Smaller orders are billed as one square metre: a 5 cm sticker does not cost 4 FCFA. */
export const MIN_BILLED_SQUARE_METERS = 1

/** 50 m a side: past it, it is a quote of its own. */
export const MAX_SIDE_CM = 5000
const MIN_SIDE_CM = 1

const CM_PER_UNIT: Record<LengthUnit, number> = { m: 100, cm: 1 }
const CM2_PER_SQUARE_METER = 10_000
const NO_BREAK_SPACE = '\u00a0'

/** Surface of all the copies. */
export function printedSquareMeters({ widthCm, heightCm }: PrintJob, copies: number): number {
  return (widthCm * heightCm * copies) / CM2_PER_SQUARE_METER
}

export function billedSquareMeters(job: PrintJob, copies: number): number {
  return Math.max(MIN_BILLED_SQUARE_METERS, printedSquareMeters(job, copies))
}

/** A typed side in centimetres, comma or point accepted ("1,5" m → 150); null when it is not a length. */
export function parseSide(text: string, unit: LengthUnit): number | null {
  const value = Number(text.trim().replace(/\s/g, '').replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0) return null
  return Math.min(MAX_SIDE_CM, Math.max(MIN_SIDE_CM, Math.round(value * CM_PER_UNIT[unit])))
}

export function formatSide(centimeters: number, unit: LengthUnit, locale: Locale = getLocale()): string {
  return new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 2, useGrouping: false }).format(centimeters / CM_PER_UNIT[unit])
}

/** "3 × 2 m", kept on one line. */
export function formatPrintSize({ widthCm, heightCm }: PrintJob, locale: Locale = getLocale()): string {
  return [formatSide(widthCm, 'm', locale), '×', formatSide(heightCm, 'm', locale), 'm'].join(NO_BREAK_SPACE)
}

/** "6 m²" */
export function formatSquareMeters(squareMeters: number, locale: Locale = getLocale()): string {
  return `${new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 2 }).format(squareMeters)}${NO_BREAK_SPACE}m²`
}

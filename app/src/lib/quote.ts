import type { PricingItem } from './api'
import { getLocale, localeTag, messagesFor } from '@/i18n'
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales'
import {
  coverageDetails,
  coverageExtras,
  coveragePlan,
  isUsbKeyBilled,
  type CoverageJob,
  type CoveragePlan,
  type CoveragePlanId,
} from './coverage'
import { DEFAULT_PRINT_JOB, billedSquareMeters, formatPrintSize, formatSquareMeters, type PrintJob } from './printArea'
import type { PriceLine, QuoteEmailEstimate } from '../../../supabase/functions/send-quote/quote-email.ts'

// Instant quote estimate behind the calculator, built from the public pricing
// grid (/espace-nova/tarifs). Grid prices are free text written by the admin:
// "25 000", "3 000 – 7 000", "50 000 / 500 ex.", "2 000 / m²" or "Sur devis" ("25,000" on
// the English site).

export interface PriceRange {
  min: number
  max: number
}

export type Price = { kind: 'range'; range: PriceRange } | { kind: 'onQuote' }

export interface PricingGroup<Item extends PricingItem = PricingItem> {
  title: string
  icon: string
  items: Item[]
}

export interface QuoteLine {
  name: string
  /** Price of the whole quantity. */
  price: Price
  /** The one-week discount applies to it (set per pricing group in /espace-nova/tarifs). */
  hasWeekDiscount: boolean
  /** How many: prestations, or copies when the grid price is given per batch. */
  quantity: number
  /** The quantity the grid price is for: the batch size ("50 000 / 500 ex." → 500), else 1. */
  baseQuantity: number
  /** Unit of the copies ("ex.") when the grid price is given per batch; empty otherwise. */
  unit: string
  /** The size printed, when the grid price is given per square metre. */
  print: PrintedArea | null
  /** The event coverage: its package, and the job as the client adjusted it. */
  coverage: { plan: CoveragePlan; job: CoverageJob } | null
}

export interface PrintedArea extends PrintJob {
  /** Surface billed for all the copies. */
  squareMeters: number
}

/** The batch a grid price is given for: "50 000 / 500 ex." → 500 "ex.". */
export interface PriceBatch {
  size: number
  unit: string
}

export type DeadlineId = 'week' | 'standard' | 'express'

export interface Deadline {
  id: DeadlineId
  /** Share added to (or, when negative, taken off) the priced lines: 0.2 for +20 %, -0.1 for -10 %. */
  priceAdjustmentRate: number
}

export interface QuoteEstimate {
  lines: QuoteLine[]
  /** Sum of the priced lines before the deadline adjustment; null when nothing is priced. */
  subtotal: PriceRange | null
  /**
   * Signed amount the deadline adds (express) or takes off (one week), bound by
   * bound with the subtotal (a discount's min is then above its max); null at
   * the standard deadline.
   */
  adjustment: PriceRange | null
  total: PriceRange | null
  /** Some selected lines are priced on quote only. */
  hasOnQuote: boolean
  /** Selected lines the chosen deadline's discount leaves at the grid price. */
  linesWithoutDiscount: QuoteLine[]
}

/** Delivery within 24 h costs 20 % more: the team reshuffles its schedule for it. */
export const EXPRESS_SURCHARGE_RATE = 0.2
/** A whole week lets the team plan the work around its schedule: 10 % off. */
export const WEEK_DISCOUNT_RATE = -0.1

/** The usual 48 h turnaround, at the grid price. */
export const STANDARD_DEADLINE: Deadline = { id: 'standard', priceAdjustmentRate: 0 }
export const WEEK_DEADLINE: Deadline = { id: 'week', priceAdjustmentRate: WEEK_DISCOUNT_RATE }
export const EXPRESS_DEADLINE: Deadline = { id: 'express', priceAdjustmentRate: EXPRESS_SURCHARGE_RATE }

export const DEADLINES: Deadline[] = [WEEK_DEADLINE, STANDARD_DEADLINE, EXPRESS_DEADLINE]

export function deadlineById(deadlineId: DeadlineId): Deadline {
  return DEADLINES.find(({ id }) => id === deadlineId) ?? STANDARD_DEADLINE
}

// Thousand separators: spaces in French, commas in the automatic English ("25,000").
const AMOUNT_PATTERN = /\d[\d\s  .,]*/g
const UNIT_SEPARATOR = '/'
const SQUARE_METER_PATTERN = /^\s*m[²2]\s*$/i
// Deadline adjustments are rounded to the nearest 100 FCFA, like the grid itself.
const ROUNDING_FCFA = 100
const PERCENT = 100

const MINUS_SIGN = '−'

export const DEFAULT_GROUP_ICON = 'sparkles'

// The text helpers below speak the site's current language unless given a locale.

export function deadlineLabel({ id }: Deadline, locale: Locale = getLocale()): string {
  return messagesFor(locale).quote.deadlines[id]
}

/** Groups the flat pricing grid rows by their group title, keeping the grid order. */
export function groupPricingItems<Item extends PricingItem>(items: Item[]): PricingGroup<Item>[] {
  const groups = new Map<string, PricingGroup<Item>>()
  for (const item of items) {
    const title = item.group_title || messagesFor().quote.otherServices
    const group = groups.get(title) ?? { title, icon: item.group_icon || DEFAULT_GROUP_ICON, items: [] }
    groups.set(title, { ...group, items: [...group.items, item] })
  }
  return [...groups.values()]
}

/** Reads a grid price; the part after "/" (a unit such as "500 ex.") is ignored. */
export function parsePrice(label: string): Price {
  const [amountPart] = label.split(UNIT_SEPARATOR)
  const amounts = (amountPart.match(AMOUNT_PATTERN) ?? []).map(toAmount).filter((amount) => amount > 0)
  if (!amounts.length) return { kind: 'onQuote' }
  return { kind: 'range', range: { min: Math.min(...amounts), max: Math.max(...amounts) } }
}

/** Null when the price is for one prestation, not for a batch of copies. */
export function priceBatch(label: string): PriceBatch | null {
  if (isAreaPrice(label)) return null
  const [, unitPart] = label.split(UNIT_SEPARATOR)
  const size = toAmount(unitPart?.match(AMOUNT_PATTERN)?.[0] ?? '')
  if (!size) return null
  return { size, unit: unitPart.replace(AMOUNT_PATTERN, '').trim() }
}

/** The price is for one square metre: "2 000 / m²". */
export function isAreaPrice(label: string): boolean {
  return SQUARE_METER_PATTERN.test(label.split(UNIT_SEPARATOR)[1] ?? '')
}

/** A grid price with its currency and unit: "25 000 FCFA", "50 000 FCFA / 500 ex.", "2 000 FCFA / m²". */
export function formatGridPrice(label: string, locale: Locale = getLocale()): string {
  const price = parsePrice(label)
  const unit = label.split(UNIT_SEPARATOR)[1]?.trim()
  const amount = formatPrice(price, locale)
  return unit && price.kind === 'range' ? `${amount} / ${unit}` : amount
}

export type QuoteItem = Pick<PricingItem, 'name' | 'price'> &
  Partial<Pick<PricingItem, 'group_week_discount'>> & {
    /** Prestations, or copies for a batch price; the grid's own quantity when left out. */
    quantity?: number
    /** Size of one copy, for a price per square metre; one square metre when left out. */
    print?: PrintJob
    /** FCFA per square metre when the print is cut to shape. */
    cuttingRate?: number
    coveragePlan?: CoveragePlanId
    /** The coverage as adjusted; what the package includes when left out. */
    coverage?: CoverageJob
  }

/**
 * Estimate for the selected grid items and the chosen deadline. A surcharge
 * applies to every line; a discount only to the lines whose group allows it.
 */
export function estimateQuote(items: QuoteItem[], deadline: Deadline): QuoteEstimate {
  const lines = items.map(toQuoteLine)
  const isDiscount = deadline.priceAdjustmentRate < 0
  const adjustedLines = isDiscount ? lines.filter(({ hasWeekDiscount }) => hasWeekDiscount) : lines
  const subtotal = sumPricedLines(lines)
  const adjustedSubtotal = deadline.priceAdjustmentRate ? sumPricedLines(adjustedLines) : null
  const adjustment = adjustedSubtotal && scaleRange(adjustedSubtotal, deadline.priceAdjustmentRate)
  return {
    lines,
    subtotal,
    adjustment,
    total: subtotal && adjustment ? addRanges(subtotal, adjustment) : subtotal,
    hasOnQuote: lines.some(isPartlyOnQuote),
    linesWithoutDiscount: isDiscount ? lines.filter(({ hasWeekDiscount }) => !hasWeekDiscount) : [],
  }
}

// The USB stick asked for with the Basic coverage has no price in the grid either.
function isPartlyOnQuote({ price, coverage }: QuoteLine): boolean {
  return price.kind === 'onQuote' || Boolean(coverage && isUsbKeyBilled(coverage.plan, coverage.job))
}

// A batch price is spread over its copies: 1 000 flyers at "50 000 / 500 ex." cost 100 000.
function toQuoteLine(item: QuoteItem): QuoteLine {
  if (isAreaPrice(item.price)) return toPrintLine(item)
  if (item.coveragePlan) return toCoverageLine(item, item.coveragePlan)
  const { name, price, group_week_discount = true, quantity } = item
  const batch = priceBatch(price)
  const baseQuantity = batch?.size ?? 1
  const count = quantity ?? baseQuantity
  return {
    name,
    price: scalePrice(parsePrice(price), count / baseQuantity),
    hasWeekDiscount: group_week_discount,
    quantity: count,
    baseQuantity,
    unit: batch?.unit ?? '',
    print: null,
    coverage: null,
  }
}

// A price per square metre follows the surface of all the copies, cutting included.
function toPrintLine({ name, price, group_week_discount = true, quantity = 1, print, cuttingRate = 0 }: QuoteItem): QuoteLine {
  const job = print ?? DEFAULT_PRINT_JOB
  const isCut = job.isCut && cuttingRate > 0
  const squareMeters = billedSquareMeters(job, quantity)
  return {
    name,
    price: scalePrice(addToPrice(parsePrice(price), isCut ? cuttingRate : 0), squareMeters),
    hasWeekDiscount: group_week_discount,
    quantity,
    baseQuantity: 1,
    unit: '',
    print: { ...job, isCut, squareMeters },
    coverage: null,
  }
}

// One event, at the price of the package and of what the client added to it.
function toCoverageLine({ name, price, group_week_discount = true, coverage }: QuoteItem, planId: CoveragePlanId): QuoteLine {
  const plan = coveragePlan(planId)
  const job = coverage ?? plan.includes
  return {
    name,
    price: addToPrice(parsePrice(price), coverageExtras(plan, job)),
    hasWeekDiscount: group_week_discount,
    quantity: 1,
    baseQuantity: 1,
    unit: '',
    print: null,
    coverage: { plan, job },
  }
}

function addToPrice(price: Price, amount: number): Price {
  if (price.kind === 'onQuote') return price
  return { kind: 'range', range: { min: price.range.min + amount, max: price.range.max + amount } }
}

function scalePrice(price: Price, factor: number): Price {
  if (price.kind === 'onQuote' || factor === 1) return price
  const scale = (amount: number) => Math.round(amount * factor)
  return { kind: 'range', range: { min: scale(price.range.min), max: scale(price.range.max) } }
}

/** "× 3", or "1 000 ex." for copies. */
export function quantityLabel({ quantity, unit }: Pick<QuoteLine, 'quantity' | 'unit'>, locale: Locale = getLocale()): string {
  return unit ? `${formatAmount(quantity, locale)} ${unit}` : `× ${formatAmount(quantity, locale)}`
}

/**
 * The line's name, with its quantity when it is not the grid's own ("Visuel réseaux
 * sociaux (× 3)"), or what is printed ("Impression sur bâche (3 × 2 m, × 2, 12 m²)").
 */
export function lineLabel(line: QuoteLine, locale: Locale = getLocale()): string {
  if (line.print) return `${line.name} (${printDetails(line, line.print, locale)})`
  if (line.coverage) return `${line.name} (${coverageDetails(line.coverage.plan, line.coverage.job, locale)})`
  return line.quantity === line.baseQuantity ? line.name : `${line.name} (${quantityLabel(line, locale)})`
}

function printDetails(line: QuoteLine, print: PrintedArea, locale: Locale): string {
  return [
    formatPrintSize(print, locale),
    line.quantity > 1 && quantityLabel(line, locale),
    formatSquareMeters(print.squareMeters, locale),
    print.isCut && messagesFor(locale).quote.withCutting,
  ]
    .filter(Boolean)
    .join(', ')
}

function sumPricedLines(lines: QuoteLine[]): PriceRange | null {
  const ranges = lines.flatMap(({ price }) => (price.kind === 'range' ? [price.range] : []))
  return ranges.length ? ranges.reduce(addRanges) : null
}

/** Amount with the language's thousand separators, without the currency. */
export function formatAmount(amount: number, locale: Locale = getLocale()): string {
  return new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: 0 }).format(amount)
}

export function formatFcfa(amount: number, locale: Locale = getLocale()): string {
  return `${formatAmount(amount, locale)} ${messagesFor(locale).common.currency}`
}

/**
 * How much the total moved, signed ("+50 000 FCFA", "−3 000 à 7 000 FCFA");
 * null when it did not move or when either side has no figure.
 */
export function describeTotalChange(previous: PriceRange | null, next: PriceRange | null): string | null {
  if (!previous || !next) return null
  const change = { min: next.min - previous.min, max: next.max - previous.max }
  const isIncrease = change.min >= 0 && change.max >= 0
  const isDecrease = change.min <= 0 && change.max <= 0
  if (isIncrease === isDecrease) return null
  return formatSignedRange(change)
}

/** A range that moves one way, signed: "+5 000 FCFA", "−2 500 à 3 000 FCFA". */
export function formatSignedRange(range: PriceRange, locale: Locale = getLocale()): string {
  const sign = range.max <= 0 ? MINUS_SIGN : '+'
  return `${sign}${formatRange(absoluteRange(range), locale)}`
}

export function formatRange({ min, max }: PriceRange, locale: Locale = getLocale()): string {
  if (min === max) return formatFcfa(min, locale)
  return `${formatAmount(min, locale)} ${messagesFor(locale).quote.rangeSeparator} ${formatFcfa(max, locale)}`
}

export function formatPrice(price: Price, locale: Locale = getLocale()): string {
  return price.kind === 'range' ? formatRange(price.range, locale) : messagesFor(locale).quote.onQuote
}

/** "+20 %", "−10 %". */
export function formatAdjustmentRate(rate: number): string {
  const sign = rate < 0 ? MINUS_SIGN : '+'
  return `${sign}${Math.round(Math.abs(rate) * PERCENT)} %`
}

/** Plain-text recap of the estimate: one line per prestation, the deadline, then the total. */
export function quoteRecap(estimate: QuoteEstimate, deadline: Deadline, locale: Locale = getLocale()): string {
  const text = messagesFor(locale).quote
  const lines = estimate.lines.map((line) => `- ${lineLabel(line, locale)} : ${formatPrice(line.price, locale)}`)
  const adjustment = estimate.adjustment
    ? ` ${text.recapSurcharge(formatAdjustmentRate(deadline.priceAdjustmentRate), formatSignedRange(estimate.adjustment, locale))}`
    : ''
  const deadlineLine = `${text.recapDeadline} : ${deadlineLabel(deadline, locale)}${adjustment}`
  const total = estimate.total ? formatRange(estimate.total, locale) : text.recapOnQuote
  const onQuote = estimate.hasOnQuote ? text.recapExcludingOnQuote : ''
  return [...lines, deadlineLine, `${text.recapEstimate} : ${total}${onQuote}`].join('\n')
}

/** Message prefilled on WhatsApp, in the visitor's language. */
export function quoteSummary(estimate: QuoteEstimate, deadline: Deadline): string {
  return [messagesFor().quote.whatsappGreeting, quoteRecap(estimate, deadline)].join('\n')
}

// The quote request email goes to Nova's team: it is written in French, and
// names the visitor's language when it is not French, so the team can answer in it.

/** Selected prestations, as listed in the quote request email. */
export function quoteServices(estimate: QuoteEstimate): string {
  return estimate.lines.map((line) => lineLabel(line, DEFAULT_LOCALE)).join(', ') || messagesFor(DEFAULT_LOCALE).quote.noService
}

/** The estimate laid out line by line in the quote request email; null when nothing is selected. */
export function quoteEmailEstimate(estimate: QuoteEstimate, deadline: Deadline): QuoteEmailEstimate | null {
  if (!estimate.lines.length) return null
  const { recapEstimate, recapExcludingOnQuote, onQuote } = messagesFor(DEFAULT_LOCALE).quote
  return {
    lines: estimate.lines.map((line) => ({
      label: lineLabel(line, DEFAULT_LOCALE),
      price: formatPrice(line.price, DEFAULT_LOCALE),
    })),
    deadline: deadlinePriceLine(estimate, deadline),
    total: {
      label: estimate.total && estimate.hasOnQuote ? `${recapEstimate}${recapExcludingOnQuote}` : recapEstimate,
      price: estimate.total ? formatRange(estimate.total, DEFAULT_LOCALE) : onQuote,
    },
  }
}

function deadlinePriceLine({ adjustment }: QuoteEstimate, deadline: Deadline): PriceLine {
  const { recapDeadline, noSurcharge } = messagesFor(DEFAULT_LOCALE).quote
  const label = `${recapDeadline} : ${deadlineLabel(deadline, DEFAULT_LOCALE)}`
  if (!adjustment) return { label, price: noSurcharge }
  return {
    label: `${label}, ${formatAdjustmentRate(deadline.priceAdjustmentRate)}`,
    price: formatSignedRange(adjustment, DEFAULT_LOCALE),
  }
}

/**
 * The whole request as plain text, for the fallback email: the visitor's
 * language, their own notes, then the estimate recap.
 */
export function quoteRequestMessage(
  notes: string,
  estimate: QuoteEstimate,
  deadline: Deadline,
  visitorLocale: Locale = DEFAULT_LOCALE,
): string {
  const language = visitorLanguage(visitorLocale)
  const languageNote = language && `Langue du visiteur : ${language}`
  const recap = estimate.lines.length ? quoteRecap(estimate, deadline, DEFAULT_LOCALE) : ''
  return [languageNote, notes.trim(), recap].filter(Boolean).join('\n\n')
}

/** The visitor's language, named in French ("anglais"); empty when it is French. */
export function visitorLanguage(visitorLocale: Locale): string {
  if (visitorLocale === DEFAULT_LOCALE) return ''
  return new Intl.DisplayNames([localeTag(DEFAULT_LOCALE)], { type: 'language' }).of(visitorLocale) ?? visitorLocale
}

function toAmount(text: string): number {
  return Number(text.replace(/\D/g, ''))
}

function addRanges(a: PriceRange, b: PriceRange): PriceRange {
  return { min: a.min + b.min, max: a.max + b.max }
}

function absoluteRange({ min, max }: PriceRange): PriceRange {
  const [low, high] = [Math.abs(min), Math.abs(max)].sort((a, b) => a - b)
  return { min: low, max: high }
}

function scaleRange({ min, max }: PriceRange, rate: number): PriceRange {
  const round = (amount: number) => Math.round((amount * rate) / ROUNDING_FCFA) * ROUNDING_FCFA
  return { min: round(min), max: round(max) }
}

import type { PricingItem } from './api'

// Instant quote estimate behind the configurator, built from the public pricing
// grid (/admin/tarifs). Grid prices are free text written by the admin:
// "25 000", "3 000 – 7 000", "50 000 / 500 ex." or "Sur devis".

export interface PriceRange {
  min: number
  max: number
}

export type Price = { kind: 'range'; range: PriceRange } | { kind: 'onQuote' }

export interface PricingGroup {
  title: string
  icon: string
  items: PricingItem[]
}

export interface QuoteLine {
  name: string
  price: Price
  /** The one-week discount applies to it (set per pricing group in /admin/tarifs). */
  hasWeekDiscount: boolean
}

export interface Deadline {
  label: string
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
export const STANDARD_DEADLINE: Deadline = { label: 'Pas pressé (48 h)', priceAdjustmentRate: 0 }
export const WEEK_DEADLINE: Deadline = { label: 'Une semaine', priceAdjustmentRate: WEEK_DISCOUNT_RATE }
export const EXPRESS_DEADLINE: Deadline = { label: 'Express (24 h)', priceAdjustmentRate: EXPRESS_SURCHARGE_RATE }

export const DEADLINES: Deadline[] = [WEEK_DEADLINE, STANDARD_DEADLINE, EXPRESS_DEADLINE]

const AMOUNT_PATTERN = /\d[\d\s  .]*/g
const UNIT_SEPARATOR = '/'
// Deadline adjustments are rounded to the nearest 100 FCFA, like the grid itself.
const ROUNDING_FCFA = 100
const PERCENT = 100

const fcfaFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

const MINUS_SIGN = '−'

const UNGROUPED_TITLE = 'Autres'
export const DEFAULT_GROUP_ICON = 'sparkles'

/** Groups the flat pricing grid rows by their group title, keeping the grid order. */
export function groupPricingItems(items: PricingItem[]): PricingGroup[] {
  const groups = new Map<string, PricingGroup>()
  for (const item of items) {
    const title = item.group_title || UNGROUPED_TITLE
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

export type QuoteItem = Pick<PricingItem, 'name' | 'price'> & Partial<Pick<PricingItem, 'group_week_discount'>>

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
    hasOnQuote: lines.some(({ price }) => price.kind === 'onQuote'),
    linesWithoutDiscount: isDiscount ? lines.filter(({ hasWeekDiscount }) => !hasWeekDiscount) : [],
  }
}

function toQuoteLine({ name, price, group_week_discount = true }: QuoteItem): QuoteLine {
  return { name, price: parsePrice(price), hasWeekDiscount: group_week_discount }
}

function sumPricedLines(lines: QuoteLine[]): PriceRange | null {
  const ranges = lines.flatMap(({ price }) => (price.kind === 'range' ? [price.range] : []))
  return ranges.length ? ranges.reduce(addRanges) : null
}

/** Amount with French thousand separators, without the currency. */
export function formatAmount(amount: number): string {
  return fcfaFormatter.format(amount)
}

export function formatFcfa(amount: number): string {
  return `${formatAmount(amount)} FCFA`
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
export function formatSignedRange(range: PriceRange): string {
  const sign = range.max <= 0 ? MINUS_SIGN : '+'
  return `${sign}${formatRange(absoluteRange(range))}`
}

export function formatRange({ min, max }: PriceRange): string {
  return min === max ? formatFcfa(min) : `${formatAmount(min)} à ${formatFcfa(max)}`
}

export function formatPrice(price: Price): string {
  return price.kind === 'range' ? formatRange(price.range) : 'Sur devis'
}

/** "+20 %", "−10 %". */
export function formatAdjustmentRate(rate: number): string {
  const sign = rate < 0 ? MINUS_SIGN : '+'
  return `${sign}${Math.round(Math.abs(rate) * PERCENT)} %`
}

const WHATSAPP_GREETING = 'Bonjour Nova Graphik, voici mon projet :'
const NO_SERVICE_PLACEHOLDER = 'Aucune prestation'

/** Plain-text recap of the estimate: one line per prestation, the deadline, then the total. */
export function quoteRecap(estimate: QuoteEstimate, deadline: Deadline): string {
  const lines = estimate.lines.map(({ name, price }) => `- ${name} : ${formatPrice(price)}`)
  const deadlineLine = estimate.adjustment
    ? `Délai : ${deadline.label} (${formatAdjustmentRate(deadline.priceAdjustmentRate)}, soit ${formatSignedRange(estimate.adjustment)})`
    : `Délai : ${deadline.label}`
  const total = estimate.total ? `Estimation : ${formatRange(estimate.total)}` : 'Estimation : sur devis'
  const onQuote = estimate.hasOnQuote ? ' (hors éléments sur devis)' : ''
  return [...lines, deadlineLine, `${total}${onQuote}`].join('\n')
}

/** Message prefilled on WhatsApp. */
export function quoteSummary(estimate: QuoteEstimate, deadline: Deadline): string {
  return [WHATSAPP_GREETING, quoteRecap(estimate, deadline)].join('\n')
}

/** Selected prestations, as listed in the quote request email. */
export function quoteServices(estimate: QuoteEstimate): string {
  return estimate.lines.map(({ name }) => name).join(', ') || NO_SERVICE_PLACEHOLDER
}

/** Message of the quote request email: the visitor's own notes, then the estimate recap. */
export function quoteRequestMessage(notes: string, estimate: QuoteEstimate, deadline: Deadline): string {
  const recap = estimate.lines.length ? quoteRecap(estimate, deadline) : ''
  return [notes.trim(), recap].filter(Boolean).join('\n\n')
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

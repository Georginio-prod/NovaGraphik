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
}

export interface Deadline {
  label: string
  /** Share added to the priced lines, e.g. 0.2 for +20 %. */
  surchargeRate: number
}

export interface QuoteEstimate {
  lines: QuoteLine[]
  /** Sum of the priced lines before the deadline surcharge; null when nothing is priced. */
  subtotal: PriceRange | null
  surcharge: PriceRange | null
  total: PriceRange | null
  /** Some selected lines are priced on quote only. */
  hasOnQuote: boolean
}

/** Any imposed deadline costs 20 % more: the team reshuffles its schedule for it. */
export const DEADLINE_SURCHARGE_RATE = 0.2

export const DEADLINES: Deadline[] = [
  { label: 'Pas pressé', surchargeRate: 0 },
  { label: 'Sous une semaine', surchargeRate: DEADLINE_SURCHARGE_RATE },
  { label: 'Urgent (48\u00a0h)', surchargeRate: DEADLINE_SURCHARGE_RATE },
]

/** Query parameter that carries the quote summary to the contact form. */
export const QUOTE_SUMMARY_PARAM = 'projet'

const AMOUNT_PATTERN = /\d[\d\s  .]*/g
const UNIT_SEPARATOR = '/'
// Surcharged amounts are rounded to the nearest 100 FCFA, like the grid itself.
const ROUNDING_FCFA = 100

const fcfaFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

const UNGROUPED_TITLE = 'Autres'
const DEFAULT_GROUP_ICON = 'sparkles'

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

/** Estimate for the selected grid items and the chosen deadline. */
export function estimateQuote(items: Pick<PricingItem, 'name' | 'price'>[], deadline: Deadline): QuoteEstimate {
  const lines = items.map(({ name, price }) => ({ name, price: parsePrice(price) }))
  const ranges = lines.flatMap(({ price }) => (price.kind === 'range' ? [price.range] : []))
  const subtotal = ranges.length ? ranges.reduce(addRanges) : null
  const surcharge = subtotal && deadline.surchargeRate > 0 ? scaleRange(subtotal, deadline.surchargeRate) : null
  return {
    lines,
    subtotal,
    surcharge,
    total: subtotal && surcharge ? addRanges(subtotal, surcharge) : subtotal,
    hasOnQuote: lines.some(({ price }) => price.kind === 'onQuote'),
  }
}

export function formatFcfa(amount: number): string {
  return `${fcfaFormatter.format(amount)} FCFA`
}

export function formatRange({ min, max }: PriceRange): string {
  return min === max ? formatFcfa(min) : `${fcfaFormatter.format(min)} à ${formatFcfa(max)}`
}

export function formatPrice(price: Price): string {
  return price.kind === 'range' ? formatRange(price.range) : 'Sur devis'
}

export function formatSurchargeRate(rate: number): string {
  return `+${Math.round(rate * 100)} %`
}

/** Plain-text recap sent on WhatsApp or prefilled in the contact form. */
export function quoteSummary(estimate: QuoteEstimate, deadline: Deadline): string {
  const lines = estimate.lines.map(({ name, price }) => `- ${name} : ${formatPrice(price)}`)
  const deadlineLine = estimate.surcharge
    ? `Délai : ${deadline.label} (${formatSurchargeRate(deadline.surchargeRate)}, soit ${formatRange(estimate.surcharge)})`
    : `Délai : ${deadline.label}`
  const total = estimate.total ? `Estimation : ${formatRange(estimate.total)}` : 'Estimation : sur devis'
  const onQuote = estimate.hasOnQuote ? ' (hors éléments sur devis)' : ''
  return ['Bonjour Nova Graphik, voici mon projet :', ...lines, deadlineLine, `${total}${onQuote}`].join('\n')
}

function toAmount(text: string): number {
  return Number(text.replace(/\D/g, ''))
}

function addRanges(a: PriceRange, b: PriceRange): PriceRange {
  return { min: a.min + b.min, max: a.max + b.max }
}

function scaleRange({ min, max }: PriceRange, rate: number): PriceRange {
  const round = (amount: number) => Math.round((amount * rate) / ROUNDING_FCFA) * ROUNDING_FCFA
  return { min: round(min), max: round(max) }
}

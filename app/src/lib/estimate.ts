import type { PricingItem } from './api'

// Instant estimate built from the pricing grid (/admin/tarifs). Grid prices are
// free text written by the admin: "25 000", "3 000 – 7 000", "50 000 / 500 ex."
// or "Sur devis".

export interface PriceRange {
  min: number
  max: number
}

export type Price = { kind: 'range'; range: PriceRange } | { kind: 'onQuote' }

export interface Estimate {
  /** Sum of every priced line; null when nothing selected has a price. */
  total: PriceRange | null
  /** Some selected lines are priced on quote only. */
  hasOnQuote: boolean
  lines: { name: string; price: Price }[]
}

const AMOUNT_PATTERN = /\d[\d\s  .]*/g
const UNIT_SEPARATOR = '/'
const fcfaFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

/** Reads a grid price; the part after "/" (a unit such as "500 ex.") is ignored. */
export function parsePrice(label: string): Price {
  const [amountPart] = label.split(UNIT_SEPARATOR)
  const amounts = (amountPart.match(AMOUNT_PATTERN) ?? []).map(toAmount).filter((amount) => amount > 0)
  if (!amounts.length) return { kind: 'onQuote' }
  return { kind: 'range', range: { min: Math.min(...amounts), max: Math.max(...amounts) } }
}

/** Estimate for the selected grid items. */
export function estimate(items: Pick<PricingItem, 'name' | 'price'>[]): Estimate {
  const lines = items.map(({ name, price }) => ({ name, price: parsePrice(price) }))
  const ranges = lines.flatMap(({ price }) => (price.kind === 'range' ? [price.range] : []))
  return {
    total: ranges.length ? ranges.reduce(addRanges) : null,
    hasOnQuote: lines.some(({ price }) => price.kind === 'onQuote'),
    lines,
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

/** Plain-text recap sent with the quote request or the WhatsApp message. */
export function estimateSummary(result: Estimate, delay: string): string {
  const lines = result.lines.map(({ name, price }) => `- ${name} : ${formatPrice(price)}`)
  const total = result.total ? `Estimation : ${formatRange(result.total)}` : 'Estimation : sur devis'
  const onQuote = result.hasOnQuote ? ' (hors éléments sur devis)' : ''
  return [...lines, `${total}${onQuote}`, `Délai souhaité : ${delay}`].join('\n')
}

function toAmount(text: string): number {
  return Number(text.replace(/\D/g, ''))
}

function addRanges(a: PriceRange, b: PriceRange): PriceRange {
  return { min: a.min + b.min, max: a.max + b.max }
}

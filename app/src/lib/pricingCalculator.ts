import { nameKey, takesPlaceOf, type GridItem } from './pricingGrid'
import { coveragePlan, moveToPlan, type CoverageJob } from './coverage'
import { DEFAULT_PRINT_JOB, type PrintJob } from './printArea'
import { isAreaPrice, priceBatch, type QuoteItem } from './quote'

// The pricing page's calculator: the lines the visitor picks in the price list, and
// the typical projects that pick several at once. Their prestations are found by
// their French name in the grid; one the grid no longer has is simply left out.

export type StarterId = 'brand' | 'event' | 'social' | 'web'

interface StarterLine {
  /** French name of the prestation in the pricing grid. */
  name: string
  /** Prestations, or copies for a batch price; the grid's own quantity when left out. */
  quantity?: number
}

export interface Starter {
  id: StarterId
  icon: string
  lines: StarterLine[]
}

export const STARTERS: Starter[] = [
  {
    id: 'brand',
    icon: 'rocket',
    lines: [
      { name: 'Logo professionnel' },
      { name: 'Charte graphique complète' },
      { name: 'Carte de visite + impression' },
      { name: 'Pack réseaux sociaux (10 visuels)' },
    ],
  },
  {
    id: 'event',
    icon: 'calendar',
    lines: [
      { name: "Carte d'invitation / Menu / Certificat" },
      { name: 'Flyer A5 (conception + impression)' },
      { name: 'Kakémono / Roll-up' },
      { name: 'Visuel réseaux sociaux', quantity: 3 },
      { name: "Affiche d'événement grand format" },
    ],
  },
  {
    id: 'social',
    icon: 'megaphone',
    lines: [
      { name: 'Pack réseaux sociaux (10 visuels)' },
      { name: 'Mini animation / teaser (motion)' },
      { name: 'Photomontage / Retouche pro', quantity: 3 },
    ],
  },
  {
    id: 'web',
    icon: 'monitor',
    lines: [
      { name: 'Maquette de site web (UI/UX)' },
      { name: 'Bannière web / publicité digitale', quantity: 2 },
      { name: 'Email marketing / signature mail' },
    ],
  },
]

export interface CalculatorLine {
  id: number
  /** Prestations, or copies. */
  quantity: number
  /** Size of one copy, for the prints priced per square metre. */
  print?: PrintJob
  /** The event coverage as adjusted by the client. */
  coverage?: CoverageJob
}

/** What the quantity rules read in a grid row. */
type Countable = Pick<GridItem, 'price' | 'quantityStep' | 'coveragePlan'>

/** Highest quantity the stepper allows: past it, it is a quote of its own. */
export const MAX_QUANTITY = 100_000

/** The starter's prestations found in the grid, with their quantity. */
export function starterLines(
  starter: Starter,
  frenchItems: readonly (Pick<GridItem, 'id' | 'name'> & Countable)[],
): CalculatorLine[] {
  const byName = new Map(frenchItems.map((item) => [nameKey(item.name), item]))
  return starter.lines.flatMap(({ name, quantity }) => {
    const item = byName.get(nameKey(name))
    return item ? [{ ...newLine(item), ...(quantity && { quantity }) }] : []
  })
}

/** A row as it joins the list: the grid's own quantity, one square metre for a print, the package as it is for an event. */
export function newLine(item: Pick<GridItem, 'id'> & Countable): CalculatorLine {
  const line = { id: item.id, quantity: minQuantity(item) }
  if (item.coveragePlan) return { ...line, coverage: coveragePlan(item.coveragePlan).includes }
  return isAreaPrice(item.price) ? { ...line, print: DEFAULT_PRINT_JOB } : line
}

/** The list with one more row; a package takes the place of the other one, keeping what the client added to it. */
export function addLine(lines: readonly CalculatorLine[], item: GridItem, items: ReadonlyMap<number, GridItem>): CalculatorLine[] {
  if (lines.some(({ id }) => id === item.id)) return [...lines]
  const line = newLine(item)
  const replaced = lines.find(({ id }) => {
    const other = items.get(id)
    return other && takesPlaceOf(item, other)
  })
  if (!replaced) return [...lines, line]
  const previousPlan = items.get(replaced.id)?.coveragePlan
  if (item.coveragePlan && previousPlan && replaced.coverage) {
    line.coverage = moveToPlan(coveragePlan(previousPlan), coveragePlan(item.coveragePlan), replaced.coverage)
  }
  return lines.map((existing) => (existing.id === replaced.id ? line : existing))
}

/**
 * What the estimate prices, in the list's order: the rows still in the grid, then
 * the needs outside it, which have no price and are left to the quote.
 */
export function quoteItems(
  lines: readonly CalculatorLine[],
  extras: readonly string[],
  items: ReadonlyMap<number, GridItem>,
): QuoteItem[] {
  const picked = lines.flatMap((line) => {
    const item = items.get(line.id)
    return item ? [{ ...item, ...line }] : []
  })
  return [...picked, ...extras.map((name) => ({ name, price: '' }))]
}

/** Copies start at the grid's batch (100 cards, 500 flyers), prestations at one. */
export function minQuantity({ price }: Countable): number {
  return priceBatch(price)?.size ?? 1
}

/** How much one press of "+" adds: 50 cards, a batch of 500 flyers, one prestation. */
export function quantityStep(item: Countable): number {
  return item.quantityStep ?? minQuantity(item)
}

/**
 * A typed quantity, kept whole and within bounds. Copies sold by a set step are
 * rounded up to it: 130 cards are ordered as 150.
 */
export function clampQuantity(quantity: number, item: Countable): number {
  const min = minQuantity(item)
  if (!Number.isFinite(quantity)) return min
  const whole = Math.min(MAX_QUANTITY, Math.max(min, Math.round(quantity)))
  const step = item.quantityStep
  return step ? min + Math.ceil((whole - min) / step) * step : whole
}

import type { PricingItem } from './api'
import { priceBatch } from './quote'

// Starting lists of the pricing page's calculator: a typical project picks the
// grid prestations it usually needs, which the visitor then adjusts. Prestations
// are found by their French name in the grid (/espace-nova/tarifs); one the grid no
// longer has is simply left out.

export type StarterId = 'brand' | 'event' | 'social' | 'web' | 'blank'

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
  { id: 'blank', icon: 'pen-line', lines: [] },
]

export interface CalculatorLine {
  id: number
  quantity: number
}

/** Highest quantity the stepper allows: past it, it is a quote of its own. */
export const MAX_QUANTITY = 100_000

/** The starter's prestations found in the grid, with their quantity. */
export function starterLines(starter: Starter, frenchItems: readonly Pick<PricingItem, 'id' | 'name' | 'price'>[]): CalculatorLine[] {
  const byName = new Map(frenchItems.map((item) => [nameKey(item.name), item]))
  return starter.lines.flatMap(({ name, quantity }) => {
    const item = byName.get(nameKey(name))
    return item ? [{ id: item.id, quantity: quantity ?? quantityStep(item.price) }] : []
  })
}

/** Copies go by whole batches (500 flyers at a time), prestations one by one. */
export function quantityStep(price: string): number {
  return priceBatch(price)?.size ?? 1
}

/** A typed quantity, kept whole and within bounds: never below one step. */
export function clampQuantity(quantity: number, price: string): number {
  const step = quantityStep(price)
  if (!Number.isFinite(quantity)) return step
  return Math.min(MAX_QUANTITY, Math.max(step, Math.round(quantity)))
}

// Accents, case and punctuation aside, so a small edit of a name in the grid still matches.
function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/gi, '')
    .toLowerCase()
}

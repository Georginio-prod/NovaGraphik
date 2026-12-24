import { describe, expect, it } from 'vitest'
import type { PricingFormula, PricingItem } from './api'
import { heroFormulas } from './pricingFormulas'
import { completePricingGrid } from './pricingGrid'

const plainSpaces = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ')
const formula = (id: number, name: string, price: string): PricingFormula => ({
  id, name, price, features: ['Logo simple', ''], is_hot: id === 2 ? 1 : 0, position: id, visible: 1,
})
const FORMULAS = [formula(1, 'Basique', '25 000'), formula(2, 'Standard', '50 000'), formula(3, 'Premium', '100 000')]
const ROWS: PricingItem[] = [
  { id: 1, group_title: 'Identité visuelle', group_icon: 'palette', group_week_discount: true, name: 'Logo', description: '', price: '25 000', position: 0, visible: 1 },
]
const grid = completePricingGrid(ROWS, 'fr', FORMULAS)

describe('heroFormulas', () => {
  it('runs through three design packages, motion design, then three event coverages', () => {
    const shown = heroFormulas(FORMULAS, grid, 'fr').map(({ family, name, price }) => `${family} ${name} ${plainSpaces(price)}`)
    expect(shown).toEqual([
      'design Basique 25 000',
      'design Standard 50 000',
      'design Premium 100 000',
      'motion Motion design 35 000',
      'coverage Basique 150 000',
      'coverage Standard 250 000',
      'coverage Premium 400 000',
    ])
  })

  it('leads each package to its row in the calculator', () => {
    const ids = new Set(grid.map(({ id }) => id))
    expect(heroFormulas(FORMULAS, grid, 'fr').every(({ itemId }) => ids.has(itemId))).toBe(true)
  })

  it('shows the design packages alone until the price list is loaded', () => {
    expect(heroFormulas(FORMULAS, [], 'fr')).toHaveLength(3)
  })
})

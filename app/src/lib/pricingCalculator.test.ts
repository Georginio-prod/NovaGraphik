import { describe, expect, it } from 'vitest'
import { MAX_QUANTITY, STARTERS, clampQuantity, minQuantity, newLine, quantityStep, quoteItems, starterLines } from './pricingCalculator'
import type { GridItem } from './pricingGrid'

const GRID = [
  { id: 1, name: 'Logo professionnel', price: '25 000' },
  { id: 2, name: 'Charte graphique complète', price: '50 000' },
  { id: 6, name: 'Flyer A5 (conception + impression)', price: '50 000 / 500 ex.' },
  { id: 11, name: 'Visuel réseaux sociaux', price: '5 000' },
  { id: 20, name: "Affiche d'événement grand format", price: 'Sur devis' },
]
const starter = (id: string) => STARTERS.find((option) => option.id === id)!

describe('starterLines', () => {
  it('picks the starter prestations found in the grid, leaving out the missing ones', () => {
    expect(starterLines(starter('brand'), GRID)).toEqual([
      { id: 1, quantity: 1 },
      { id: 2, quantity: 1 },
    ])
  })

  it('starts copies at one batch and keeps the starter quantities', () => {
    expect(starterLines(starter('event'), GRID)).toEqual([
      { id: 6, quantity: 500 },
      { id: 11, quantity: 3 },
      { id: 20, quantity: 1 },
    ])
  })

  it('matches names whatever their accents or case', () => {
    expect(starterLines(starter('brand'), [{ id: 9, name: 'LOGO PROFESSIONNEL', price: '25 000' }])).toEqual([{ id: 9, quantity: 1 }])
  })
})

describe('quoteItems', () => {
  const itemsById = new Map(GRID.map((item) => [item.id, item as GridItem]))

  it('prices the rows with the quantity set in the list, in its order', () => {
    const items = quoteItems([{ id: 11, quantity: 3 }, { id: 1, quantity: 1 }], [], itemsById)
    expect(items.map(({ name, quantity }) => [name, quantity])).toEqual([
      ['Visuel réseaux sociaux', 3],
      ['Logo professionnel', 1],
    ])
  })

  it('leaves out a row the grid no longer has', () => {
    expect(quoteItems([{ id: 404, quantity: 1 }], [], itemsById)).toEqual([])
  })

  it('lists the needs outside the grid last, without a price', () => {
    const items = quoteItems([{ id: 1, quantity: 1 }], ['Enseigne lumineuse'], itemsById)
    expect(items.at(-1)).toEqual({ name: 'Enseigne lumineuse', price: '' })
  })
})

describe('quantities', () => {
  const flyer = { price: '50 000 / 500 ex.' }
  const visual = { price: '5 000' }
  const cards = { price: '15 000 / 100 ex.', quantityStep: 50 }

  it('starts at the grid quantity', () => {
    expect([flyer, visual, cards].map(minQuantity)).toEqual([500, 1, 100])
  })

  it('steps copies by batch, cards by 50 and prestations one by one', () => {
    expect([flyer, visual, cards].map(quantityStep)).toEqual([500, 1, 50])
  })

  it('keeps a typed quantity whole, never below the minimum nor above the maximum', () => {
    expect(clampQuantity(2.6, visual)).toBe(3)
    expect(clampQuantity(0, visual)).toBe(1)
    expect(clampQuantity(120, flyer)).toBe(500)
    expect(clampQuantity(750, flyer)).toBe(750)
    expect(clampQuantity(Number.NaN, flyer)).toBe(500)
    expect(clampQuantity(10_000_000, visual)).toBe(MAX_QUANTITY)
  })

  it('rounds cards up to the next 50', () => {
    expect([80, 100, 101, 130, 150].map((typed) => clampQuantity(typed, cards))).toEqual([100, 100, 150, 150, 150])
  })

  it('starts a print at one square metre', () => {
    expect(newLine({ id: 7, price: '2 000 / m²' })).toEqual({ id: 7, quantity: 1, print: { widthCm: 100, heightCm: 100, isCut: false } })
  })
})

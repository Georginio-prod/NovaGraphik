import { describe, expect, it } from 'vitest'
import { MAX_QUANTITY, STARTERS, clampQuantity, quantityStep, starterLines } from './pricingCalculator'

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

  it('starts from an empty list', () => {
    expect(starterLines(starter('blank'), GRID)).toEqual([])
  })
})

describe('quantities', () => {
  it('steps copies by batch and prestations one by one', () => {
    expect(quantityStep('50 000 / 500 ex.')).toBe(500)
    expect(quantityStep('5 000')).toBe(1)
  })

  it('keeps a typed quantity whole, never below one step nor above the maximum', () => {
    expect(clampQuantity(2.6, '5 000')).toBe(3)
    expect(clampQuantity(0, '5 000')).toBe(1)
    expect(clampQuantity(120, '50 000 / 500 ex.')).toBe(500)
    expect(clampQuantity(Number.NaN, '50 000 / 500 ex.')).toBe(500)
    expect(clampQuantity(10_000_000, '5 000')).toBe(MAX_QUANTITY)
  })
})

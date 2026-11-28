import { describe, expect, it } from 'vitest'
import { estimate, estimateSummary, formatRange, parsePrice } from './estimate'

// Intl uses narrow no-break spaces as thousands separators in French.
const plain = (text: string) => text.replace(/[  ]/g, ' ')

describe('parsePrice', () => {
  it('reads a fixed price', () => {
    expect(parsePrice('25 000')).toEqual({ kind: 'range', range: { min: 25000, max: 25000 } })
  })

  it('reads a range written with a dash', () => {
    expect(parsePrice('50 000 – 100 000')).toEqual({ kind: 'range', range: { min: 50000, max: 100000 } })
  })

  it('ignores the unit after the slash', () => {
    expect(parsePrice('50 000 / 500 ex.')).toEqual({ kind: 'range', range: { min: 50000, max: 50000 } })
  })

  it('treats a price without figures as on quote', () => {
    expect(parsePrice('Sur devis')).toEqual({ kind: 'onQuote' })
  })
})

describe('estimate', () => {
  it('adds the minimums and the maximums of the selected items', () => {
    const result = estimate([
      { name: 'Logo professionnel', price: '25 000' },
      { name: 'Retouche', price: '3 000 – 7 000' },
    ])
    expect(result.total).toEqual({ min: 28000, max: 32000 })
    expect(result.hasOnQuote).toBe(false)
  })

  it('flags items priced on quote and leaves them out of the total', () => {
    const result = estimate([
      { name: 'Affiche grand format', price: 'Sur devis' },
      { name: 'Bannière', price: '15 000' },
    ])
    expect(result.total).toEqual({ min: 15000, max: 15000 })
    expect(result.hasOnQuote).toBe(true)
  })

  it('has no total when nothing selected has a price', () => {
    expect(estimate([{ name: 'Affiche', price: 'Sur devis' }]).total).toBeNull()
    expect(estimate([]).total).toBeNull()
  })
})

describe('formatRange', () => {
  it('shows a single amount when the range is closed', () => {
    expect(plain(formatRange({ min: 25000, max: 25000 }))).toBe('25 000 FCFA')
  })

  it('shows both bounds otherwise', () => {
    expect(plain(formatRange({ min: 28000, max: 32000 }))).toBe('28 000 à 32 000 FCFA')
  })
})

describe('estimateSummary', () => {
  it('lists each line, the total and the delay', () => {
    const summary = plain(estimateSummary(estimate([{ name: 'Logo professionnel', price: '25 000' }]), 'Urgent'))
    expect(summary).toBe('- Logo professionnel : 25 000 FCFA\nEstimation : 25 000 FCFA\nDélai souhaité : Urgent')
  })
})

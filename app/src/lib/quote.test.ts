import { describe, expect, it } from 'vitest'
import {
  DEADLINES,
  deadlineById,
  deadlineLabel,
  describeTotalChange,
  estimateQuote,
  formatPrice,
  formatAdjustmentRate,
  formatRange,
  formatSignedRange,
  groupPricingItems,
  lineLabel,
  parsePrice,
  priceBatch,
  quoteEmailEstimate,
  quoteRecap,
  quoteRequestMessage,
  quoteServices,
  quoteSummary,
  EXPRESS_DEADLINE,
  STANDARD_DEADLINE,
  WEEK_DEADLINE,
} from './quote'
import type { PricingItem } from './api'

const NO_RUSH = STANDARD_DEADLINE
const URGENT = EXPRESS_DEADLINE

// Intl uses narrow no-break spaces as thousand separators in fr-FR.
const plainSpaces = (text: string) => text.replace(/[  ]/g, ' ')

describe('parsePrice', () => {
  it('reads a single amount', () => {
    expect(parsePrice('25 000')).toEqual({ kind: 'range', range: { min: 25000, max: 25000 } })
  })

  it('reads a range', () => {
    expect(parsePrice('3 000 – 7 000')).toEqual({ kind: 'range', range: { min: 3000, max: 7000 } })
  })

  it('ignores the unit after the slash', () => {
    expect(parsePrice('50 000 / 500 ex.')).toEqual({ kind: 'range', range: { min: 50000, max: 50000 } })
  })

  it('reads the English thousand separators', () => {
    expect(parsePrice('3,000 – 7,000')).toEqual({ kind: 'range', range: { min: 3000, max: 7000 } })
  })

  it('treats a price without amount as on quote', () => {
    expect(parsePrice('Sur devis')).toEqual({ kind: 'onQuote' })
  })
})

describe('estimateQuote', () => {
  const logo = { name: 'Logo professionnel', price: '25 000' }
  const retouche = { name: 'Retouche', price: '3 000 – 7 000' }
  const affiche = { name: 'Affiche grand format', price: 'Sur devis' }

  it('adds the priced lines at the grid price on the standard 48 h deadline', () => {
    const estimate = estimateQuote([logo, retouche], NO_RUSH)

    expect(estimate.total).toEqual({ min: 28000, max: 32000 })
    expect(estimate.adjustment).toBeNull()
  })

  it('adds 20 % when a deadline is imposed', () => {
    const estimate = estimateQuote([logo, retouche], URGENT)

    expect(estimate.subtotal).toEqual({ min: 28000, max: 32000 })
    expect(estimate.adjustment).toEqual({ min: 5600, max: 6400 })
    expect(estimate.total).toEqual({ min: 33600, max: 38400 })
  })

  it('takes 10 % off when the visitor can wait a week', () => {
    const estimate = estimateQuote([logo, retouche], WEEK_DEADLINE)

    expect(estimate.adjustment).toEqual({ min: -2800, max: -3200 })
    expect(estimate.total).toEqual({ min: 25200, max: 28800 })
  })

  it('leaves the groups without the week discount at the grid price', () => {
    const website = { name: 'Maquette de site web', price: '50 000', group_week_discount: false }

    const estimate = estimateQuote([logo, website], WEEK_DEADLINE)

    expect(estimate.adjustment).toEqual({ min: -2500, max: -2500 })
    expect(estimate.total).toEqual({ min: 72500, max: 72500 })
    expect(estimate.linesWithoutDiscount.map(({ name }) => name)).toEqual(['Maquette de site web'])
  })

  it('still surcharges the groups without the week discount on express', () => {
    const website = { name: 'Maquette de site web', price: '50 000', group_week_discount: false }

    const estimate = estimateQuote([website], URGENT)

    expect(estimate.adjustment).toEqual({ min: 10000, max: 10000 })
    expect(estimate.linesWithoutDiscount).toEqual([])
  })

  it('has no adjustment when only groups without the discount are picked for a week', () => {
    const website = { name: 'Maquette de site web', price: '50 000', group_week_discount: false }

    const estimate = estimateQuote([website], WEEK_DEADLINE)

    expect(estimate.adjustment).toBeNull()
    expect(estimate.total).toEqual({ min: 50000, max: 50000 })
  })

  it('rounds the adjustment to the nearest 100 FCFA', () => {
    const estimate = estimateQuote([{ name: 'Signature mail', price: '8 250' }], URGENT)

    expect(estimate.adjustment).toEqual({ min: 1700, max: 1700 })
  })

  it('flags lines priced on quote and leaves them out of the total', () => {
    const estimate = estimateQuote([logo, affiche], URGENT)

    expect(estimate.total).toEqual({ min: 30000, max: 30000 })
    expect(estimate.hasOnQuote).toBe(true)
  })

  it('has no total when nothing selected is priced', () => {
    const estimate = estimateQuote([affiche], URGENT)

    expect(estimate.total).toBeNull()
    expect(estimate.adjustment).toBeNull()
  })
})

describe('DEADLINES', () => {
  it('goes from one week (-10 %) to the standard 48 h to express 24 h (+20 %)', () => {
    expect(DEADLINES.map((deadline) => deadline.priceAdjustmentRate)).toEqual([-0.1, 0, 0.2])
  })

  it('finds a deadline by its id', () => {
    expect(deadlineById('express')).toBe(EXPRESS_DEADLINE)
  })
})

describe('formatting', () => {
  it('formats a range in FCFA', () => {
    expect(plainSpaces(formatRange({ min: 50000, max: 100000 }))).toBe('50 000 à 100 000 FCFA')
  })

  it('formats a range in English', () => {
    expect(formatRange({ min: 50000, max: 100000 }, 'en')).toBe('50,000 to 100,000 FCFA')
  })

  it('names prices on quote in each language', () => {
    expect([formatPrice({ kind: 'onQuote' }, 'fr'), formatPrice({ kind: 'onQuote' }, 'en')]).toEqual(['Sur devis', 'On quote'])
  })

  it('formats a surcharge rate as a signed percentage', () => {
    expect(formatAdjustmentRate(0.2)).toBe('+20 %')
  })

  it('formats a discount rate with a true minus', () => {
    expect(formatAdjustmentRate(-0.1)).toBe('−10 %')
  })

  it('signs a negative range with a true minus and positive bounds', () => {
    expect(plainSpaces(formatSignedRange({ min: -2500, max: -3000 }))).toBe('−2 500 à 3 000 FCFA')
  })
})

describe('describeTotalChange', () => {
  const describeChange = (...args: Parameters<typeof describeTotalChange>) => {
    const change = describeTotalChange(...args)
    return change && plainSpaces(change)
  }

  it('signs an increase', () => {
    expect(describeChange({ min: 25000, max: 25000 }, { min: 75000, max: 75000 })).toBe('+50 000 FCFA')
  })

  it('signs a decrease with a true minus and a positive range', () => {
    expect(describeChange({ min: 78000, max: 82000 }, { min: 75000, max: 75000 })).toBe('−3 000 à 7 000 FCFA')
  })

  it('stays silent when the total does not move', () => {
    expect(describeChange({ min: 25000, max: 25000 }, { min: 25000, max: 25000 })).toBeNull()
  })

  it('stays silent when either side has no figure', () => {
    expect(describeChange(null, { min: 25000, max: 25000 })).toBeNull()
    expect(describeChange({ min: 25000, max: 25000 }, null)).toBeNull()
  })

  it('stays silent when the bounds move in opposite directions', () => {
    expect(describeChange({ min: 10000, max: 20000 }, { min: 12000, max: 18000 })).toBeNull()
  })
})

describe('quoteSummary', () => {
  it('lists the lines, the deadline surcharge and the total', () => {
    const estimate = estimateQuote([{ name: 'Logo professionnel', price: '25 000' }], URGENT)

    expect(plainSpaces(quoteSummary(estimate, URGENT))).toBe(
      [
        'Bonjour Nova Graphik, voici mon projet :',
        '- Logo professionnel : 25 000 FCFA',
        'Délai : Express (24 h) (+20 %, soit +5 000 FCFA)',
        'Estimation : 30 000 FCFA',
      ].join('\n'),
    )
  })
})

describe('deadlineLabel', () => {
  it('names each deadline in the requested language', () => {
    expect(DEADLINES.map((deadline) => deadlineLabel(deadline, 'en'))).toEqual(['One week', 'No rush (48\u00a0h)', 'Express (24\u00a0h)'])
  })
})

describe('quoteServices', () => {
  it('lists the selected prestations', () => {
    const estimate = estimateQuote(
      [
        { name: 'Logo professionnel', price: '25 000' },
        { name: 'Charte graphique complète', price: '50 000' },
      ],
      NO_RUSH,
    )

    expect(quoteServices(estimate)).toBe('Logo professionnel, Charte graphique complète')
  })

  it('refers to the message when nothing is selected', () => {
    expect(quoteServices(estimateQuote([], NO_RUSH))).toBe('Décrit dans son message')
  })
})

describe('quoteEmailEstimate', () => {
  const logo = { name: 'Logo professionnel', price: '25 000' }
  const affiche = { name: 'Affiche grand format', price: 'Sur devis' }

  const spaced = (line?: { label: string; price: string }) =>
    line && { label: plainSpaces(line.label), price: plainSpaces(line.price) }

  it('is empty when nothing is selected', () => {
    expect(quoteEmailEstimate(estimateQuote([], NO_RUSH), NO_RUSH)).toBeNull()
  })

  it('gives each prestation its price', () => {
    const email = quoteEmailEstimate(estimateQuote([logo, affiche], NO_RUSH), NO_RUSH)

    expect(email?.lines.map(spaced)).toEqual([
      { label: 'Logo professionnel', price: '25 000 FCFA' },
      { label: 'Affiche grand format', price: 'Sur devis' },
    ])
  })

  it('shows what the express deadline adds', () => {
    const email = quoteEmailEstimate(estimateQuote([logo], URGENT), URGENT)

    expect(spaced(email?.deadline)).toEqual({ label: 'Délai : Express (24 h), +20 %', price: '+5 000 FCFA' })
    expect(spaced(email?.total)).toEqual({ label: 'Estimation', price: '30 000 FCFA' })
  })

  it('keeps the normal price on the standard deadline', () => {
    const email = quoteEmailEstimate(estimateQuote([logo], NO_RUSH), NO_RUSH)

    expect(spaced(email?.deadline)).toEqual({ label: 'Délai : Pas pressé (48 h)', price: 'prix normal' })
  })

  it('says when the total leaves out prestations on quote', () => {
    const email = quoteEmailEstimate(estimateQuote([logo, affiche], NO_RUSH), NO_RUSH)

    expect(email?.total.label).toBe('Estimation (hors éléments sur devis)')
  })

  it('has no figure when everything is on quote', () => {
    const email = quoteEmailEstimate(estimateQuote([affiche], NO_RUSH), NO_RUSH)

    expect(email?.total).toEqual({ label: 'Estimation', price: 'Sur devis' })
  })
})

describe('quoteRequestMessage', () => {
  const logoEstimate = estimateQuote([{ name: 'Logo professionnel', price: '25 000' }], NO_RUSH)

  it('puts the visitor notes before the estimate recap', () => {
    const message = quoteRequestMessage('  Pour le lancement de ma boutique.  ', logoEstimate, NO_RUSH)

    expect(plainSpaces(message)).toBe(
      [
        'Pour le lancement de ma boutique.',
        '',
        '- Logo professionnel : 25 000 FCFA',
        'Délai : Pas pressé (48 h)',
        'Estimation : 25 000 FCFA',
      ].join('\n'),
    )
  })

  it('sends the recap alone when there are no notes', () => {
    expect(quoteRequestMessage('', logoEstimate, NO_RUSH)).toBe(quoteRecap(logoEstimate, NO_RUSH))
  })

  it('writes the recap in French and names the language of an English-speaking visitor', () => {
    const message = quoteRequestMessage('For my shop launch.', logoEstimate, NO_RUSH, 'en')

    expect(plainSpaces(message)).toBe(
      [
        'Langue du visiteur : anglais',
        '',
        'For my shop launch.',
        '',
        '- Logo professionnel : 25 000 FCFA',
        'Délai : Pas pressé (48 h)',
        'Estimation : 25 000 FCFA',
      ].join('\n'),
    )
  })

  it('sends the notes alone when no prestation is selected', () => {
    const message = quoteRequestMessage('Un projet hors grille.', estimateQuote([], NO_RUSH), NO_RUSH)

    expect(message).toBe('Un projet hors grille.')
  })
})

describe('groupPricingItems', () => {
  const row = (overrides: Partial<PricingItem>): PricingItem => ({
    id: 1,
    group_title: 'Identité visuelle',
    group_icon: 'palette',
    group_week_discount: true,
    name: 'Logo',
    description: '',
    price: '25 000',
    position: 0,
    visible: 1,
    ...overrides,
  })

  it('groups rows by title in grid order', () => {
    const groups = groupPricingItems([
      row({ id: 1, group_title: 'Identité visuelle' }),
      row({ id: 2, group_title: 'Supports imprimés', group_icon: 'printer' }),
      row({ id: 3, group_title: 'Identité visuelle' }),
    ])

    expect(groups.map((group) => [group.title, group.items.map((item) => item.id)])).toEqual([
      ['Identité visuelle', [1, 3]],
      ['Supports imprimés', [2]],
    ])
  })

  it('files untitled rows under a default group and icon', () => {
    const [group] = groupPricingItems([row({ group_title: '', group_icon: '' })])

    expect([group.title, group.icon]).toEqual(['Autres', 'sparkles'])
  })
})

describe('quantities', () => {
  it('reads the batch a price is given for', () => {
    expect(priceBatch('50 000 / 500 ex.')).toEqual({ size: 500, unit: 'ex.' })
    expect(priceBatch('25 000')).toBeNull()
  })

  it('multiplies a prestation by its quantity, ranges included', () => {
    const estimate = estimateQuote(
      [
        { name: 'Visuel réseaux sociaux', price: '5 000', quantity: 3 },
        { name: 'Photomontage', price: '3 000 – 7 000', quantity: 2 },
      ],
      NO_RUSH,
    )
    expect(estimate.total).toEqual({ min: 21000, max: 29000 })
  })

  it('spreads a batch price over its copies', () => {
    const flyer = { name: 'Flyer A5', price: '50 000 / 500 ex.' }
    expect(estimateQuote([flyer], NO_RUSH).total).toEqual({ min: 50000, max: 50000 })
    expect(estimateQuote([{ ...flyer, quantity: 1500 }], NO_RUSH).total).toEqual({ min: 150000, max: 150000 })
  })

  it('names the quantity only when it is not the grid one', () => {
    const [single, three, copies] = estimateQuote(
      [
        { name: 'Logo', price: '25 000' },
        { name: 'Visuel', price: '5 000', quantity: 3 },
        { name: 'Flyer A5', price: '50 000 / 500 ex.', quantity: 1000 },
      ],
      NO_RUSH,
    ).lines
    expect(lineLabel(single, 'fr')).toBe('Logo')
    expect(lineLabel(three, 'fr')).toBe('Visuel (× 3)')
    expect(plainSpaces(lineLabel(copies, 'fr'))).toBe('Flyer A5 (1 000 ex.)')
  })

  it('shows the quantities in the recap sent to Nova', () => {
    const estimate = estimateQuote([{ name: 'Visuel', price: '5 000', quantity: 4 }], NO_RUSH)
    expect(plainSpaces(quoteRecap(estimate, NO_RUSH, 'fr'))).toContain('- Visuel (× 4) : 20 000 FCFA')
  })
})

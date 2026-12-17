import { describe, expect, it } from 'vitest'
import {
  DEADLINES,
  deadlineLabel,
  describeTotalChange,
  estimateQuote,
  formatPrice,
  formatRange,
  formatSurchargeRate,
  groupPricingItems,
  parsePrice,
  quoteRecap,
  quoteRequestMessage,
  quoteServices,
  quoteSummary,
  type Deadline,
} from './quote'
import type { PricingItem } from './api'

const NO_RUSH: Deadline = { id: 'relaxed', surchargeRate: 0 }
const URGENT: Deadline = { id: 'urgent', surchargeRate: 0.2 }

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

  it('treats a price without amount as on quote', () => {
    expect(parsePrice('Sur devis')).toEqual({ kind: 'onQuote' })
  })
})

describe('estimateQuote', () => {
  const logo = { name: 'Logo professionnel', price: '25 000' }
  const retouche = { name: 'Retouche', price: '3 000 – 7 000' }
  const affiche = { name: 'Affiche grand format', price: 'Sur devis' }

  it('adds the priced lines without surcharge when there is no deadline', () => {
    const estimate = estimateQuote([logo, retouche], NO_RUSH)

    expect(estimate.total).toEqual({ min: 28000, max: 32000 })
    expect(estimate.surcharge).toBeNull()
  })

  it('adds 20 % when a deadline is imposed', () => {
    const estimate = estimateQuote([logo, retouche], URGENT)

    expect(estimate.subtotal).toEqual({ min: 28000, max: 32000 })
    expect(estimate.surcharge).toEqual({ min: 5600, max: 6400 })
    expect(estimate.total).toEqual({ min: 33600, max: 38400 })
  })

  it('rounds the surcharge to the nearest 100 FCFA', () => {
    const estimate = estimateQuote([{ name: 'Signature mail', price: '8 250' }], URGENT)

    expect(estimate.surcharge).toEqual({ min: 1700, max: 1700 })
  })

  it('flags lines priced on quote and leaves them out of the total', () => {
    const estimate = estimateQuote([logo, affiche], URGENT)

    expect(estimate.total).toEqual({ min: 30000, max: 30000 })
    expect(estimate.hasOnQuote).toBe(true)
  })

  it('has no total when nothing selected is priced', () => {
    const estimate = estimateQuote([affiche], URGENT)

    expect(estimate.total).toBeNull()
    expect(estimate.surcharge).toBeNull()
  })
})

describe('DEADLINES', () => {
  it('surcharges every imposed deadline by 20 %, never the relaxed one', () => {
    expect(DEADLINES.map((deadline) => deadline.surchargeRate)).toEqual([0, 0.2, 0.2])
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

  it('formats a surcharge rate as a percentage', () => {
    expect(formatSurchargeRate(0.2)).toBe('+20 %')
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
        'Délai : Urgent (48 h) (+20 %, soit 5 000 FCFA)',
        'Estimation : 30 000 FCFA',
      ].join('\n'),
    )
  })
})

describe('deadlineLabel', () => {
  it('names each deadline in the requested language', () => {
    expect(DEADLINES.map((deadline) => deadlineLabel(deadline, 'en'))).toEqual(['No rush', 'Within a week', 'Urgent (48\u00a0h)'])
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

  it('shows a dash when nothing is selected', () => {
    expect(quoteServices(estimateQuote([], NO_RUSH))).toBe('Aucune prestation')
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
        'Délai : Pas pressé',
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
        'Délai : Pas pressé',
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

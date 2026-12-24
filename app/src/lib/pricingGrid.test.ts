import { describe, expect, it } from 'vitest'
import type { PricingItem } from './api'
import { completePricingGrid } from './pricingGrid'
import { addLine, clampQuantity, newLine, quantityStep } from './pricingCalculator'
import { STANDARD_DEADLINE, WEEK_DEADLINE, estimateQuote, formatGridPrice, lineLabel, quoteServices } from './quote'

const plainSpaces = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ')

const row = (overrides: Partial<PricingItem>): PricingItem => ({
  id: 1,
  group_title: 'Supports imprimés',
  group_icon: 'printer',
  group_week_discount: true,
  name: 'Flyer A5',
  description: '',
  price: '50 000 / 500 ex.',
  position: 0,
  visible: 1,
  ...overrides,
})
const ROWS = [
  row({ id: 1, name: 'Logo professionnel', price: '25 000', group_title: 'Identité visuelle', group_icon: 'palette' }),
  row({
    id: 5,
    name: 'Carte de visite + impression',
    price: '15 000',
    i18n_auto: { en: { name: 'Business Cards + Printing', price: '15,000' } } as PricingItem['i18n_auto'],
  }),
  row({ id: 14, name: 'Mini animation / teaser (motion)', price: '30 000', group_title: 'Supports numériques', group_icon: 'share-2' }),
  row({ id: 20, name: 'Affiche', price: 'Sur devis', group_title: 'Autres prestations', group_icon: 'sparkles' }),
]
const grid = completePricingGrid(ROWS, 'fr')
const item = (name: string, items = grid) => items.find((candidate) => candidate.name === name)!
const total = (name: string, line: Partial<ReturnType<typeof newLine>>) => {
  const found = item(name)
  return estimateQuote([{ ...found, ...newLine(found), ...line }], STANDARD_DEADLINE).total?.min
}

describe('completePricingGrid', () => {
  it('lists the added prestations in their own groups', () => {
    expect(grid.map(({ group_title, name }) => `${group_title}: ${name}`)).toEqual([
      'Identité visuelle: Logo professionnel',
      'Supports imprimés: Carte de visite + impression',
      'Impression grand format: Impression sur bâche',
      'Impression grand format: Impression sur autocollant',
      'Motion design: Mini animation / teaser (motion)',
      'Motion design: Motion design',
      'Reportage & événement: Reportage Basique',
      'Reportage & événement: Reportage Standard',
      'Reportage & événement: Reportage Premium',
      'Autres prestations: Affiche',
    ])
  })

  it('opens the visual identity with the design packages of the dashboard', () => {
    const formula = { id: 2, name: 'Standard', price: '50 000', features: ['Logo + charte', '2 propositions'], is_hot: 1, position: 1, visible: 1 }
    const [first] = completePricingGrid(ROWS, 'fr', [formula])
    expect(first).toMatchObject({ name: 'Formule Standard', group_title: 'Identité visuelle', description: 'Logo + charte, 2 propositions', price: '50 000' })
  })

  it('waits for the dashboard rows', () => {
    expect(completePricingGrid([], 'fr')).toEqual([])
  })

  it('lets a row of the dashboard take the place of a print', () => {
    const own = completePricingGrid([...ROWS, row({ id: 30, name: 'Impression sur Bâche', price: '2 500 / m²' })], 'fr')
    expect(own.filter(({ name }) => /bâche/i.test(name)).map(({ id }) => id)).toEqual([30])
  })

  it('speaks English on the English site', () => {
    const english = completePricingGrid(ROWS, 'en')
    expect(english.map(({ name, price }) => `${name}: ${price}`)).toEqual([
      'Logo professionnel: 25 000',
      'Business Cards + Printing: 15,000 / 100 copies',
      'Banner printing (tarpaulin): 2,000 / m²',
      'Sticker printing: 1,500 / m²',
      'Mini animation / teaser (motion): 30 000',
      'Motion design: 35,000 / 45 s',
      'Basic event coverage: 150,000',
      'Standard event coverage: 250,000',
      'Premium event coverage: 400,000',
      'Affiche: Sur devis',
    ])
  })
})

describe('business cards', () => {
  it('cost 15 000 for 100, then half of it for each 50 more', () => {
    const cards = 'Carte de visite + impression'
    expect(quantityStep(item(cards))).toBe(50)
    expect([100, 150, 200, 500].map((quantity) => total(cards, { quantity }))).toEqual([15000, 22500, 30000, 75000])
  })
})

describe('prints per square metre', () => {
  const print = (widthCm: number, heightCm: number, isCut = false) => ({ widthCm, heightCm, isCut })

  it('prices a tarpaulin at 2 000 a square metre', () => {
    expect(total('Impression sur bâche', {})).toBe(2000)
    expect(total('Impression sur bâche', { print: print(300, 200) })).toBe(12000)
    expect(total('Impression sur bâche', { print: print(150, 90), quantity: 2 })).toBe(5400)
  })

  it('prices a sticker at 1 500 a square metre, 2 200 when cut to shape', () => {
    expect(total('Impression sur autocollant', { print: print(200, 100) })).toBe(3000)
    expect(total('Impression sur autocollant', { print: print(200, 100, true) })).toBe(4400)
  })

  it('never charges cutting on a tarpaulin', () => {
    expect(total('Impression sur bâche', { print: print(200, 100, true) })).toBe(4000)
  })

  it('bills one square metre at least', () => {
    expect(total('Impression sur autocollant', { print: print(5, 5), quantity: 10 })).toBe(1500)
    expect(total('Impression sur autocollant', { print: print(10, 10), quantity: 200 })).toBe(3000)
  })

  it('tells Nova the size, the copies, the surface and the cutting', () => {
    const sticker = item('Impression sur autocollant')
    const estimate = estimateQuote([{ ...sticker, quantity: 2, print: print(150, 100, true) }], STANDARD_DEADLINE)
    expect(plainSpaces(quoteServices(estimate))).toBe('Impression sur autocollant (1,5 × 1 m, × 2, 3 m², avec découpe)')
    expect(plainSpaces(lineLabel(estimate.lines[0], 'en'))).toContain('(1.5 × 1 m, × 2, 3 m², cut to shape)')
  })
})

describe('motion design', () => {
  it('costs 35 000 for each 45 seconds', () => {
    expect([45, 90, 135].map((quantity) => total('Motion design', { quantity }))).toEqual([35000, 70000, 105000])
    expect(clampQuantity(60, item('Motion design'))).toBe(90)
  })
})

describe('event coverage', () => {
  const basic = item('Reportage Basique')

  it('starts at the price of the package', () => {
    expect(total('Reportage Basique', {})).toBe(150_000)
  })

  it('follows what the client adds, and tells Nova', () => {
    const coverage = { ...newLine(basic).coverage!, drones: 1, photos: 40, hasUsbKey: true }
    const estimate = estimateQuote([{ ...basic, coverage }], STANDARD_DEADLINE)
    expect(estimate.total?.min).toBe(150_000 + 60_000 + 10_000)
    expect(quoteServices(estimate)).toBe(
      'Reportage Basique (2 caméras 4K, 1 appareil photo, 1 drone, vidéo de l’événement de 20 min max, 40 photos, clé USB facturée en plus)',
    )
    // The USB stick is priced in the quote.
    expect(estimate.hasOnQuote).toBe(true)
  })

  it('has no discount for waiting a week', () => {
    expect(estimateQuote([basic], WEEK_DEADLINE).total?.min).toBe(150_000)
  })
})

describe('packages in the list', () => {
  const formulas = [1, 2].map((id) => ({ id, name: `F${id}`, price: '25 000', features: [], is_hot: 0, position: id, visible: 1 }))
  const items = completePricingGrid(ROWS, 'fr', formulas)
  const byId = new Map(items.map((entry) => [entry.id, entry]))
  const listOf = (...names: string[]) => names.reduce((lines, name) => addLine(lines, item(name, items), byId), [] as ReturnType<typeof addLine>)
  const namesOf = (lines: ReturnType<typeof addLine>) => lines.map(({ id }) => byId.get(id)?.name)

  it('holds one package of each family, next to the other prestations', () => {
    const lines = listOf('Formule F1', 'Logo professionnel', 'Reportage Basique', 'Formule F2', 'Reportage Premium', 'Motion design')
    expect(namesOf(lines)).toEqual(['Formule F2', 'Logo professionnel', 'Reportage Premium', 'Motion design'])
  })

  it('takes to the other package what the client had added', () => {
    const [basic] = listOf('Reportage Basique')
    const adjusted = [{ ...basic, coverage: { ...basic.coverage!, photos: 80 } }]
    const [standard] = addLine(adjusted, item('Reportage Standard', items), byId)
    expect(standard.coverage).toMatchObject({ drones: 1, videoMinutes: 30, photos: 80 })
  })

  it('leaves the list as it is when the prestation is already there', () => {
    expect(listOf('Reportage Basique', 'Reportage Basique')).toHaveLength(1)
  })
})

describe('formatGridPrice', () => {
  it('puts the unit after the currency', () => {
    const labels = ['25 000', '15 000 / 100 ex.', '2 000 / m²', '3 000 – 7 000', 'Sur devis']
    expect(labels.map((label) => plainSpaces(formatGridPrice(label, 'fr')))).toEqual([
      '25 000 FCFA',
      '15 000 FCFA / 100 ex.',
      '2 000 FCFA / m²',
      '3 000 à 7 000 FCFA',
      'Sur devis',
    ])
  })
})

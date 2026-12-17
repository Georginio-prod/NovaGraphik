import { describe, expect, it } from 'vitest'
import { balancedColumns, partnerKey, partnerTestimonials } from './partners'

describe('balancedColumns', () => {
  it('fills every row when a column count allows it', () => {
    expect(balancedColumns(10, 3, 5)).toBe(5)
    expect(balancedColumns(9, 3, 5)).toBe(3)
    expect(balancedColumns(8, 3, 5)).toBe(4)
    expect(balancedColumns(10, 2, 3)).toBe(2)
  })

  it('otherwise leaves the fewest empty cells, preferring more columns', () => {
    expect(balancedColumns(7, 3, 5)).toBe(4)
    expect(balancedColumns(11, 3, 5)).toBe(4)
  })
})

const PARTNERS = [
  { name: 'Pharmacie Aurore', logo_url: 'aurore.jpg' },
  { name: 'Yurimel kids', logo_url: 'yurimel.jpg' },
  { name: 'OuraGrove', logo_url: '' },
]

const BUILT_IN = [
  { author_name: 'Pharmacie Aurore', author_role: 'Pharmacie', quote: 'Des supports clairs.' },
  { author_name: 'Yurimel kids', author_role: 'Bébés', quote: 'Des visuels doux.' },
]

const names = (shown: { author_name: string }[]) => shown.map((testimonial) => testimonial.author_name)

describe('partnerKey', () => {
  it('ignores case, accents and spaces', () => {
    expect(partnerKey(' Dély  Beauty-House ')).toBe(partnerKey('dely beauty house'))
  })
})

describe('partnerTestimonials', () => {
  it('shows the built-in texts with the logo of each partner', () => {
    const shown = partnerTestimonials(BUILT_IN, [], PARTNERS)
    expect(shown.map(({ author_name, logo }) => [author_name, logo])).toEqual([
      ['Pharmacie Aurore', 'aurore.jpg'],
      ['Yurimel kids', 'yurimel.jpg'],
    ])
  })

  it('never shows a testimonial from someone who is not a partner', () => {
    const fictional = { author_name: 'Studio Visiosphere', author_role: 'Direction marketing', quote: 'Grâce à Nova…' }
    expect(names(partnerTestimonials(BUILT_IN, [fictional], PARTNERS))).toEqual(['Pharmacie Aurore', 'Yurimel kids'])
  })

  it('lets a dashboard testimonial replace a partner’s built-in text, in place', () => {
    const rewritten = { author_name: 'pharmacie aurore', author_role: 'Officine', quote: 'Notre nouveau texte.' }
    const [first] = partnerTestimonials(BUILT_IN, [rewritten], PARTNERS)
    expect(first).toMatchObject({ quote: 'Notre nouveau texte.', author_role: 'Officine', logo: 'aurore.jpg' })
  })

  it('adds a dashboard testimonial for a partner the code has no text for', () => {
    const added = { author_name: 'OuraGrove', author_role: 'Partenaire', quote: 'Merci Nova.' }
    expect(names(partnerTestimonials(BUILT_IN, [added], PARTNERS))).toEqual(['Pharmacie Aurore', 'Yurimel kids', 'OuraGrove'])
  })

  it('drops a built-in text once its partner is removed', () => {
    expect(names(partnerTestimonials(BUILT_IN, [], [PARTNERS[0]]))).toEqual(['Pharmacie Aurore'])
  })

  it('shows the built-in texts while the partners are not loaded yet', () => {
    expect(names(partnerTestimonials(BUILT_IN, [], []))).toEqual(['Pharmacie Aurore', 'Yurimel kids'])
  })
})

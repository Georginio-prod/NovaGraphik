import { describe, expect, it } from 'vitest'
import { completePartners, partnerKey, partnerLink, partnerTestimonials, wallFillers } from './partners'

describe('wallFillers', () => {
  it('completes the last row, ending on « Devenir partenaire »', () => {
    expect(wallFillers(10, 4)).toEqual(['count', 'join'])
    expect(wallFillers(11, 4)).toEqual(['join'])
    expect(wallFillers(9, 4)).toEqual(['yours', 'count', 'join'])
  })

  it('adds nothing when the rows are already full', () => {
    expect(wallFillers(12, 4)).toEqual([])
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

describe('completePartners', () => {
  const stored = PARTNERS.map((partner, index) => ({ ...partner, id: index + 1, position: index, visible: 1 }))

  it('adds the partners of the code after those of the dashboard', () => {
    expect(completePartners(stored).map(({ name }) => name)).toEqual([...PARTNERS.map(({ name }) => name), 'J Group'])
  })

  it('leaves the place to a dashboard partner of the same name', () => {
    const own = { id: 20, name: 'J GROUP', logo_url: 'autre.jpg', position: 0, visible: 1 }
    const shown = completePartners([own, ...stored])
    expect(shown.filter(({ name }) => partnerKey(name) === partnerKey('J Group'))).toEqual([own])
  })

  it('stays empty while the partners are not loaded', () => {
    expect(completePartners([])).toEqual([])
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

describe('partnerLink', () => {
  it("gives a partner's page whatever the spelling of its name", () => {
    expect(partnerLink('W3frame')).toBe('https://www.w3frame.com/')
    expect(partnerLink('  yurimel KIDS ')).toBe('https://www.tiktok.com/@yurimelkids')
    expect(partnerLink('Dely Beauty House')).toBe('https://www.tiktok.com/@delybeautyhouse')
  })

  it('gives nothing for a partner without a page yet', () => {
    expect(partnerLink('Pharmacie Aurore')).toBeNull()
    expect(partnerLink('')).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { partnerKey, partnerLogoFor } from './partners'

const PARTNERS = [
  { name: 'Pharmacie Aurore', logo_url: 'aurore.jpg' },
  { name: 'Yurimel kids', logo_url: 'yurimel.jpg' },
  { name: 'OuraGrove', logo_url: '' },
]

describe('partnerKey', () => {
  it('ignores case, accents and spaces', () => {
    expect(partnerKey(' Dély  Beauty-House ')).toBe(partnerKey('dely beauty house'))
  })
})

describe('partnerLogoFor', () => {
  it('finds the logo of the partner who signed', () => {
    expect(partnerLogoFor('Yurimel Kids', PARTNERS)).toBe('yurimel.jpg')
  })

  it('is empty for an author who is not a partner', () => {
    expect(partnerLogoFor('Studio Visiosphere', PARTNERS)).toBe('')
  })

  it('is empty for a partner without a logo', () => {
    expect(partnerLogoFor('OuraGrove', PARTNERS)).toBe('')
  })

  it('is empty for an unsigned testimonial', () => {
    expect(partnerLogoFor('  ', PARTNERS)).toBe('')
  })
})

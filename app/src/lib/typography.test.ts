import { describe, expect, it } from 'vitest'
import { bindPunctuation } from './typography'

describe('bindPunctuation', () => {
  it('binds a closing mark to the word before it', () => {
    expect(bindPunctuation('Votre site est-il à votre image ?')).toBe('Votre site est-il à votre image\u00a0?')
    expect(bindPunctuation('Kakémono, affiche : briller !')).toBe('Kakémono, affiche\u00a0: briller\u00a0!')
  })

  it('binds both French quotation marks to what they enclose', () => {
    expect(bindPunctuation('Il dit « oui » souvent')).toBe('Il dit «\u00a0oui\u00a0» souvent')
  })

  it('leaves the other spaces and English punctuation alone', () => {
    expect(bindPunctuation('Is your website still you? Yes, it is.')).toBe('Is your website still you? Yes, it is.')
  })
})

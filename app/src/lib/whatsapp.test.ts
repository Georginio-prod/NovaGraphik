import { describe, expect, it } from 'vitest'
import { whatsappHref, whatsappMessage } from './whatsapp'

describe('whatsappHref', () => {
  it('keeps only the digits of the phone number', () => {
    expect(whatsappHref('+228 97 99 63 46')).toBe('https://wa.me/22897996346')
  })

  it('encodes the pre-filled message', () => {
    expect(whatsappHref('+228 97 99 63 46', 'Bonjour & merci')).toBe(
      'https://wa.me/22897996346?text=Bonjour%20%26%20merci',
    )
  })

  it('leaves out a blank message', () => {
    expect(whatsappHref('22897996346', '   ')).toBe('https://wa.me/22897996346')
  })
})

describe('whatsappMessage', () => {
  it('names the project the visitor was looking at', () => {
    expect(whatsappMessage.project('Extra Café')).toContain('« Extra Café »')
  })
})

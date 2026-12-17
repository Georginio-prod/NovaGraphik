import { describe, expect, it } from 'vitest'
import type { NewFeedback } from './api'
import { cleanFeedback, formSubmitFields, invalidFeedbackFields, wantsReply } from './feedback'

function feedback(overrides: Partial<NewFeedback> = {}): NewFeedback {
  return {
    topic: 'site',
    message: 'Le formulaire de devis est un peu long sur mobile.',
    name: '',
    email: '',
    phone: '',
    show_name: false,
    ...overrides,
  }
}

describe('invalidFeedbackFields', () => {
  it('accepts an anonymous message', () => {
    expect(invalidFeedbackFields(feedback())).toEqual([])
  })

  it('accepts a message with full contact details', () => {
    expect(invalidFeedbackFields(feedback({ name: 'Afi', email: 'afi@exemple.tg', phone: '+228 90 12 34 56' }))).toEqual([])
  })

  it('asks for a name to publish with it', () => {
    expect(invalidFeedbackFields(feedback({ show_name: true, name: '  ' }))).toEqual(['name'])
  })

  it('accepts a named publication', () => {
    expect(invalidFeedbackFields(feedback({ show_name: true, name: 'Afi Mensah' }))).toEqual([])
  })

  it('counts the message without its surrounding spaces', () => {
    expect(invalidFeedbackFields(feedback({ message: '   Bravo   ' }))).toEqual(['message'])
  })

  it('refuses a message over 1000 characters', () => {
    expect(invalidFeedbackFields(feedback({ message: 'a'.repeat(1001) }))).toEqual(['message'])
  })

  it('refuses a malformed e-mail', () => {
    expect(invalidFeedbackFields(feedback({ email: 'afi@exemple' }))).toEqual(['email'])
  })

  it('ignores an e-mail made of spaces', () => {
    expect(invalidFeedbackFields(feedback({ email: '   ' }))).toEqual([])
  })
})

describe('cleanFeedback', () => {
  it('trims every text', () => {
    expect(cleanFeedback(feedback({ message: ' Très clair ! ', name: ' Afi ', email: ' afi@exemple.tg ', phone: ' +228 90 ' }))).toEqual({
      topic: 'site',
      message: 'Très clair !',
      name: 'Afi',
      email: 'afi@exemple.tg',
      phone: '+228 90',
      show_name: false,
    })
  })
})

describe('formSubmitFields', () => {
  it('lets Nova answer the visitor by e-mail', () => {
    expect(formSubmitFields(feedback({ email: 'afi@exemple.tg' }))._replyto).toBe('afi@exemple.tg')
  })

  it('says how the visitor wants to be published', () => {
    expect(formSubmitFields(feedback({ show_name: true, name: 'Afi' })).Publication).toBe('Avec son nom (Afi)')
    expect(formSubmitFields(feedback()).Publication).toBe('Anonyme')
  })
})

describe('wantsReply', () => {
  it('is false without e-mail or phone', () => {
    expect(wantsReply({ email: ' ', phone: '' })).toBe(false)
  })

  it('is true with a phone only', () => {
    expect(wantsReply({ email: '', phone: '+228 90 12 34 56' })).toBe(true)
  })
})

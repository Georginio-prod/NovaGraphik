import { describe, expect, it } from 'vitest'
import { clockParts, deckDepth, leadSentence } from './pageHeroes'

describe('deckDepth', () => {
  it('puts the active card in front', () => {
    expect(deckDepth(2, 2, 4)).toBe(0)
  })

  it('counts the cards after the active one as further back', () => {
    expect(deckDepth(3, 2, 4)).toBe(1)
  })

  it('sends the cards before the active one to the back of the deck', () => {
    expect(deckDepth(1, 2, 4)).toBe(3)
  })
})

describe('leadSentence', () => {
  it('keeps only the first sentence', () => {
    expect(leadSentence('Oui, bien sûr. Comptez deux jours.', 100)).toBe('Oui, bien sûr.')
  })

  it('keeps a text without final punctuation whole', () => {
    expect(leadSentence('Sur devis', 100)).toBe('Sur devis')
  })

  it('cuts a long sentence after a whole word', () => {
    expect(leadSentence('Nous livrons vos fichiers sources sans frais.', 22)).toBe('Nous livrons vos…')
  })

  it('does not end a cut sentence on a comma', () => {
    expect(leadSentence('Logos, affiches, flyers et cartes.', 17)).toBe('Logos, affiches…')
  })
})

describe('clockParts', () => {
  it('reads the time in the given time zone', () => {
    expect(clockParts(new Date('2026-12-17T09:05:00Z'), 'Africa/Lome')).toEqual({ hours: '09', minutes: '05' })
  })

  it('uses a 24-hour clock', () => {
    expect(clockParts(new Date('2026-12-17T21:30:00Z'), 'Africa/Lome')).toEqual({ hours: '21', minutes: '30' })
  })
})

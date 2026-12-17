import { describe, expect, it } from 'vitest'
import { clockParts, deckDepth, fillRibbon, initials, leadSentence, orbitAngles, splitOrbits } from './pageHeroes'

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

describe('orbitAngles', () => {
  it('starts at the top of the circle', () => {
    expect(orbitAngles(4)[0]).toBe(-90)
  })

  it('spreads the items evenly', () => {
    expect(orbitAngles(4)).toEqual([-90, 0, 90, 180])
  })

  it('shifts every item by the offset', () => {
    expect(orbitAngles(2, 45)).toEqual([-45, 135])
  })

  it('returns no angle for no item', () => {
    expect(orbitAngles(0)).toEqual([])
  })
})

describe('splitOrbits', () => {
  it('fills the inner orbit first', () => {
    expect(splitOrbits([1, 2, 3], 4, 8)).toEqual({ inner: [1, 2, 3], outer: [] })
  })

  it('sends the overflow to the outer orbit and drops what is left', () => {
    expect(splitOrbits([1, 2, 3, 4, 5, 6], 2, 3)).toEqual({ inner: [1, 2], outer: [3, 4, 5] })
  })
})

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Atelier Sahel Studio')).toBe('AS')
  })

  it('capitalises a single word', () => {
    expect(initials('téranga')).toBe('T')
  })

  it('ignores extra spaces', () => {
    expect(initials('  Kara   Digital ')).toBe('KD')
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

describe('fillRibbon', () => {
  it('repeats the words until the ribbon is long enough', () => {
    expect(fillRibbon(['Flyer', 'Affiche'], 5)).toEqual(['Flyer', 'Affiche', 'Flyer', 'Affiche', 'Flyer', 'Affiche'])
  })

  it('drops duplicates and blanks', () => {
    expect(fillRibbon(['Flyer', ' ', 'Flyer '], 1)).toEqual(['Flyer'])
  })

  it('stays empty without words', () => {
    expect(fillRibbon([], 8)).toEqual([])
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

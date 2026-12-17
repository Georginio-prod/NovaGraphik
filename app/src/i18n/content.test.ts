import { describe, expect, it } from 'vitest'
import { localizeRow, mergeTranslation } from './content'

describe('localizeRow', () => {
  const service = {
    id: 1,
    icon: 'palette',
    title: 'Identité visuelle',
    description: 'Logos & charte graphique.',
    i18n: { en: { title: 'Visual identity', description: '' } },
  }

  it('shows the translated texts in English', () => {
    expect(localizeRow(service, 'en').title).toBe('Visual identity')
  })

  it('keeps the French text where the translation is empty', () => {
    expect(localizeRow(service, 'en').description).toBe('Logos & charte graphique.')
  })

  it('returns French rows untouched', () => {
    expect(localizeRow(service, 'fr')).toBe(service)
  })

  it('keeps untranslated rows in French', () => {
    const row = { title: 'Accueil', i18n: {} }
    expect(localizeRow(row, 'en')).toBe(row)
  })

  it('shows the automatic translation of a row added from the dashboard', () => {
    const row = { title: 'Nos valeurs', i18n: {}, i18n_auto: { en: { title: 'Our values' } } }
    expect(localizeRow(row, 'en').title).toBe('Our values')
  })

  it("prefers the admin's own English over the automatic one", () => {
    const row = {
      title: 'Nos valeurs',
      i18n: { en: { title: 'What we stand for' } },
      i18n_auto: { en: { title: 'Our values' } },
    }
    expect(localizeRow(row, 'en').title).toBe('What we stand for')
  })
})

describe('mergeTranslation', () => {
  it('merges list items one by one, keeping their untranslated fields', () => {
    const items = [
      { icon: 'star', title: 'Rapide', desc: 'En 48 h' },
      { icon: 'gem', title: 'Premium', desc: 'Sur mesure' },
    ]

    expect(mergeTranslation(items, [{ title: 'Fast' }])).toEqual([
      { icon: 'star', title: 'Fast', desc: 'En 48 h' },
      { icon: 'gem', title: 'Premium', desc: 'Sur mesure' },
    ])
  })

  it('translates a list of strings, falling back on empty entries', () => {
    expect(mergeTranslation(['Logo simple', '1 proposition'], ['Simple logo', ''])).toEqual(['Simple logo', '1 proposition'])
  })

  it('adds fields the French row does not have, such as a translated eyebrow', () => {
    expect(mergeTranslation({ type: 'Qui sommes-nous' }, { eyebrow: 'About us' })).toEqual({
      type: 'Qui sommes-nous',
      eyebrow: 'About us',
    })
  })
})

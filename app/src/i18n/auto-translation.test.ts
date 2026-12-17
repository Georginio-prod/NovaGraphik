import { describe, expect, it } from 'vitest'
import {
  buildAutoTranslations,
  isAutoTranslatedTable,
  isUpToDate,
  sourceTexts,
  textsToTranslate,
  type AutoTranslations,
} from '../../../supabase/functions/_shared/auto-translation.ts'

const customSection = {
  id: 7,
  type: 'Nos valeurs',
  title: 'Ce qui nous guide',
  body: '',
  data: { buttonLabel: 'Découvrir', items: [{ title: 'Exigence', desc: 'Le détail compte.' }, { icon: 'star' }] },
}

describe('sourceTexts', () => {
  it('lists every text a visitor reads in a section added from the dashboard', () => {
    expect(sourceTexts('sections', customSection)).toEqual([
      { path: 'eyebrow', french: 'Nos valeurs' },
      { path: 'title', french: 'Ce qui nous guide' },
      { path: 'data.buttonLabel', french: 'Découvrir' },
      { path: 'data.items.0.title', french: 'Exigence' },
      { path: 'data.items.0.desc', french: 'Le détail compte.' },
    ])
  })

  it('reads lists of plain texts', () => {
    const formula = { name: 'Basic', price: '25 000', features: ['Logo simple', '', 'Fichiers HD'] }
    expect(sourceTexts('pricing_formulas', formula).map((text) => text.path)).toEqual([
      'name',
      'price',
      'features.0',
      'features.2',
    ])
  })

  it('has nothing to translate in a table without visitor texts', () => {
    expect(isAutoTranslatedTable('partners')).toBe(false)
    expect(sourceTexts('partners', { name: 'Acme' })).toEqual([])
  })
})

describe('textsToTranslate', () => {
  const texts = [
    { path: 'title', french: 'Ce qui nous guide' },
    { path: 'data.buttonLabel', french: 'Voir plus' },
  ]
  const auto: AutoTranslations = {
    en: { title: 'What guides us', data: { buttonLabel: 'Discover' } },
    sources: { en: { title: 'Ce qui nous guide', 'data.buttonLabel': 'Découvrir' } },
  }

  it('keeps translations made from the current French', () => {
    expect(textsToTranslate(texts, auto).map((text) => text.path)).not.toContain('title')
  })

  it('translates again a text whose French changed', () => {
    expect(textsToTranslate(texts, auto).map((text) => text.path)).toEqual(['data.buttonLabel'])
  })

  it('translates every text of a new row', () => {
    expect(textsToTranslate(texts, {})).toEqual(texts)
  })
})

describe('buildAutoTranslations', () => {
  it('nests translated list items at their index and records their French', () => {
    const texts = sourceTexts('sections', customSection)
    const translated = new Map(texts.map((text) => [text.path, `EN ${text.french}`]))

    const auto = buildAutoTranslations(texts, {}, translated)

    expect(auto.en).toEqual({
      eyebrow: 'EN Nos valeurs',
      title: 'EN Ce qui nous guide',
      data: { buttonLabel: 'EN Découvrir', items: [{ title: 'EN Exigence', desc: 'EN Le détail compte.' }] },
    })
    expect(auto.sources?.en?.['data.items.0.desc']).toBe('Le détail compte.')
  })

  it('drops the translation of a text the row no longer has', () => {
    const previous: AutoTranslations = {
      en: { title: 'Old', body: 'Gone' },
      sources: { en: { title: 'Titre', body: 'Texte supprimé' } },
    }

    const auto = buildAutoTranslations([{ path: 'title', french: 'Titre' }], previous, new Map())

    expect(auto).toEqual({ en: { title: 'Old' }, sources: { en: { title: 'Titre' } } })
  })
})

describe('isUpToDate', () => {
  const texts = [{ path: 'title', french: 'Titre' }]

  it('is true when every text has a current translation and nothing else is kept', () => {
    expect(isUpToDate(texts, { en: { title: 'Title' }, sources: { en: { title: 'Titre' } } })).toBe(true)
  })

  it('is false while a removed text still has a translation', () => {
    const auto = { en: { title: 'Title', body: 'Body' }, sources: { en: { title: 'Titre', body: 'Corps' } } }
    expect(isUpToDate(texts, auto)).toBe(false)
  })
})

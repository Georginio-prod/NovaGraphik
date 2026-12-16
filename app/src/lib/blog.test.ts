import { describe, expect, it } from 'vitest'
import { ALL_CATEGORIES, articleCategories, filterByCategory, hasReadableDate, sortNewestFirst } from './blog'
import type { Article } from './api'

const article = (overrides: Partial<Article>): Article => ({
  id: 1,
  title: 'Article',
  slug: 'article',
  category: 'Identité visuelle',
  excerpt: '',
  body: '',
  cover_image: '',
  date: '',
  position: 0,
  visible: 1,
  ...overrides,
})

describe('hasReadableDate', () => {
  it('accepts a French date label', () => {
    expect(hasReadableDate(article({ date: '15 déc. 2026' }))).toBe(true)
  })

  it('flags a label to fix', () => {
    expect(hasReadableDate(article({ date: 'décembre' }))).toBe(false)
  })
})

describe('sortNewestFirst', () => {
  it('puts the most recent article first', () => {
    const june = article({ id: 1, date: '06 juin 2026' })
    const december = article({ id: 2, date: '15 déc. 2026' })
    const april = article({ id: 3, date: '28 avr. 2026' })

    expect(sortNewestFirst([june, december, april]).map(({ id }) => id)).toEqual([2, 1, 3])
  })

  it('keeps undated articles after the dated ones, in their admin order', () => {
    const undatedA = article({ id: 1, date: '' })
    const dated = article({ id: 2, date: '06 juin 2026' })
    const undatedB = article({ id: 3, date: 'à venir' })

    expect(sortNewestFirst([undatedA, dated, undatedB]).map(({ id }) => id)).toEqual([2, 1, 3])
  })
})

describe('articleCategories', () => {
  it('starts with "Tous" and lists each category once, in order of appearance', () => {
    const articles = [
      article({ category: 'Web' }),
      article({ category: 'Print ' }),
      article({ category: 'Web' }),
      article({ category: '' }),
    ]

    expect(articleCategories(articles)).toEqual([ALL_CATEGORIES, 'Web', 'Print'])
  })
})

describe('filterByCategory', () => {
  const web = article({ id: 1, category: 'Web' })
  const print = article({ id: 2, category: 'Print' })

  it('keeps every article for "Tous"', () => {
    expect(filterByCategory([web, print], ALL_CATEGORIES)).toEqual([web, print])
  })

  it('keeps only the chosen category', () => {
    expect(filterByCategory([web, print], 'Print')).toEqual([print])
  })
})

import { describe, expect, it } from 'vitest'
import { articleCategories, filterByCategory, hasReadableDate, newspaperLayout, pullQuote, sortNewestFirst } from './blog'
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
    const articles = [
      article({ id: 1, date: '06 juin 2026' }),
      article({ id: 2, date: '15 déc. 2026' }),
      article({ id: 3, date: '28 avr. 2026' }),
    ]

    expect(sortNewestFirst(articles, articles).map(({ id }) => id)).toEqual([2, 1, 3])
  })

  it('keeps undated articles after the dated ones, in their admin order', () => {
    const articles = [
      article({ id: 1, date: '' }),
      article({ id: 2, date: '06 juin 2026' }),
      article({ id: 3, date: 'à venir' }),
    ]

    expect(sortNewestFirst(articles, articles).map(({ id }) => id)).toEqual([2, 1, 3])
  })

  it('orders translated articles by the date of their French row', () => {
    const french = [article({ id: 1, date: '06 juin 2026' }), article({ id: 2, date: '15 déc. 2026' })]
    const english = [article({ id: 1, date: 'June 6, 2026' }), article({ id: 2, date: 'Dec 15, 2026' })]

    expect(sortNewestFirst(english, french).map(({ date }) => date)).toEqual(['Dec 15, 2026', 'June 6, 2026'])
  })
})

describe('articleCategories', () => {
  it('lists each category once, in order of appearance', () => {
    const articles = [
      article({ category: 'Web' }),
      article({ category: 'Print ' }),
      article({ category: 'Web' }),
      article({ category: '' }),
    ]

    expect(articleCategories(articles)).toEqual(['Web', 'Print'])
  })
})

describe('filterByCategory', () => {
  const web = article({ id: 1, category: 'Web' })
  const print = article({ id: 2, category: 'Print' })

  it('keeps every article when no category is chosen', () => {
    expect(filterByCategory([web, print], null)).toEqual([web, print])
  })

  it('keeps only the chosen category', () => {
    expect(filterByCategory([web, print], 'Print')).toEqual([print])
  })
})

describe('newspaperLayout', () => {
  const sentence = (word: string) => `${word} ${'x'.repeat(40)}.`

  it('puts one paragraph on each side of the photo when they are alike', () => {
    expect(newspaperLayout([sentence('Un'), sentence('Deux')])).toEqual({
      left: [sentence('Un')],
      right: [sentence('Deux')],
      below: [],
    })
  })

  it('cuts a paragraph between two sentences to balance the columns', () => {
    const long = [sentence('Un'), sentence('Deux'), sentence('Trois'), sentence('Quatre')].join(' ')
    expect(newspaperLayout([long])).toEqual({
      left: [`${sentence('Un')} ${sentence('Deux')}`],
      right: [`${sentence('Trois')} ${sentence('Quatre')}`],
      below: [],
    })
  })

  it('sends what does not fit beside the photo below it, keeping every sentence in order', () => {
    const paragraphs = Array.from({ length: 40 }, (_, index) => `${sentence(`P${index}`)} ${sentence(`Q${index}`)}`)
    const { left, right, below } = newspaperLayout(paragraphs)
    expect(left.join(' ').length).toBeLessThanOrEqual(960)
    expect(right.join(' ').length).toBeLessThanOrEqual(960)
    expect(below.length).toBeGreaterThan(0)
    expect([...left, ...right, ...below].join(' ')).toBe(paragraphs.join(' '))
  })

  it('leaves every column empty for an empty article', () => {
    expect(newspaperLayout([])).toEqual({ left: [], right: [], below: [] })
  })
})

describe('pullQuote', () => {
  it('quotes the sentence the article ends on', () => {
    expect(pullQuote(['Premier paragraphe assez long pour compter ici.', "Un site à votre image, c'est un lien que vous partagez avec fierté."])).toBe(
      "Un site à votre image, c'est un lien que vous partagez avec fierté.",
    )
  })

  it('skips a closing question and a short call to action', () => {
    expect(
      pullQuote(['Nous dessinons des mascottes qui ont du caractère au quotidien. Envie de donner un visage à votre marque ? Parlons-en.']),
    ).toBe('Nous dessinons des mascottes qui ont du caractère au quotidien.')
  })

  it('gives nothing when no sentence can stand alone', () => {
    expect(pullQuote(['Court.', 'Parlons-en.'])).toBeNull()
    expect(pullQuote([`${'x'.repeat(200)}.`])).toBeNull()
  })
})

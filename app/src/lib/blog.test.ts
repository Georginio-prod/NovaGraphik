import { describe, expect, it } from 'vitest'
import {
  articleCategories,
  articleEyebrow,
  articleParagraphs,
  codeArticle,
  completeArticles,
  coverRatio,
  filterByCategory,
  hasReadableDate,
  pullQuote,
  sortNewestFirst,
} from './blog'
import { CHRISTMAS_ARTICLE } from './christmas'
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

describe('completeArticles', () => {
  const stored = [article({ id: 1, slug: 'un', date: '15 déc. 2026' }), article({ id: 2, slug: 'deux', date: '06 juin 2026' })]

  it('adds the articles of the code, which lead when they are the newest', () => {
    const shown = completeArticles(stored)
    expect(sortNewestFirst(shown, shown).map(({ slug }) => slug)).toEqual([CHRISTMAS_ARTICLE.slug, 'un', 'deux'])
  })

  it('leaves the head of the blog to a newer dashboard article', () => {
    const newer = article({ id: 3, slug: 'trois', date: '02 janv. 2027' })
    const shown = completeArticles([...stored, newer])
    expect(sortNewestFirst(shown, shown)[0]).toBe(newer)
  })

  it('leaves the place to a dashboard article at the same address', () => {
    const own = article({ id: 20, slug: CHRISTMAS_ARTICLE.slug })
    expect(completeArticles([own, ...stored])).toEqual([own, ...stored])
  })

  it('stays empty while the articles are not loaded', () => {
    expect(completeArticles([])).toEqual([])
  })
})

describe('codeArticle', () => {
  it('finds an article of the code by its address', () => {
    expect(codeArticle(CHRISTMAS_ARTICLE.slug)).toBe(CHRISTMAS_ARTICLE)
    expect(codeArticle('inconnu')).toBeNull()
  })
})

describe('articleEyebrow', () => {
  it('joins the category and the date', () => {
    expect(articleEyebrow(article({ category: 'Web & UX/UI ', date: '15 déc. 2026' }))).toBe('Web & UX/UI · 15 déc. 2026')
  })

  it('leaves out what is not filled in', () => {
    expect(articleEyebrow(article({ category: '', date: '15 déc. 2026' }))).toBe('15 déc. 2026')
    expect(articleEyebrow(article({ category: 'Web', date: '' }))).toBe('Web')
  })
})

describe('articleParagraphs', () => {
  it('cuts the text at its blank lines, whatever the line endings', () => {
    expect(articleParagraphs(article({ body: 'Un.\n\nDeux,\nsuite.\r\n\r\nTrois. ' }))).toEqual(['Un.', 'Deux,\nsuite.', 'Trois.'])
  })

  it('gives nothing for an article without text', () => {
    expect(articleParagraphs(article({ body: '' }))).toEqual([])
  })
})

describe('coverRatio', () => {
  it('keeps the format recorded with the cover', () => {
    expect(coverRatio('/cover.jpg?ar=1181-1417')).toBeCloseTo(0.833, 3)
    expect(coverRatio('/cover.jpg?ar=1131-1600')).toBeCloseTo(0.707, 3)
  })

  it('crops a landscape cover to a square and a very tall one to a poster', () => {
    expect(coverRatio('/cover.jpg?ar=16-9')).toBe(1)
    expect(coverRatio('/cover.jpg?ar=9-16')).toBe(0.7)
  })

  it('falls back to an upright format when the cover does not say its own', () => {
    expect(coverRatio('/cover.jpg')).toBeCloseTo(0.833, 3)
    expect(coverRatio('')).toBeCloseTo(0.833, 3)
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

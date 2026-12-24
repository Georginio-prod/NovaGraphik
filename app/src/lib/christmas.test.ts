import { afterEach, describe, expect, it, vi } from 'vitest'
import { localizeRow } from '@/i18n/content'
import sitePages from '../../../scripts/site-pages.mjs?raw'
import { articleParagraphs, coverRatio, hasReadableDate, pullQuote } from './blog'
import {
  CHRISTMAS_ARTICLE,
  isChristmasGreetingDue,
  isChristmasGreetingOn,
  rememberChristmasGreeting,
} from './christmas'
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH, pageTitle } from './seo'

const inEnglish = localizeRow(CHRISTMAS_ARTICLE, 'en')

describe('isChristmasGreetingOn', () => {
  it('welcomes visitors until the last evening of the year', () => {
    expect(isChristmasGreetingOn(new Date(2026, 11, 24, 9))).toBe(true)
    expect(isChristmasGreetingOn(new Date(2026, 11, 31, 23, 59, 59))).toBe(true)
  })

  it('stops by itself in January', () => {
    expect(isChristmasGreetingOn(new Date(2027, 0, 1))).toBe(false)
    expect(isChristmasGreetingOn(new Date(2027, 11, 24))).toBe(false)
  })
})

describe('isChristmasGreetingDue', () => {
  const visit = ({ on = new Date(2026, 11, 24, 9), webdriver = false } = {}) => {
    const stored = new Map<string, string>()
    vi.useFakeTimers({ now: on, toFake: ['Date'] })
    vi.stubGlobal('navigator', { webdriver })
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
  }

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('greets each visitor once per visit', () => {
    visit()
    expect(isChristmasGreetingDue()).toBe(true)
    rememberChristmasGreeting()
    expect(isChristmasGreetingDue()).toBe(false)
  })

  it('stays out of the prerendered pages', () => {
    visit({ webdriver: true })
    expect(isChristmasGreetingDue()).toBe(false)
  })

  it('is over when the year is', () => {
    visit({ on: new Date(2027, 0, 1) })
    expect(isChristmasGreetingDue()).toBe(false)
  })

  it('still greets a visitor whose browser refuses storage', () => {
    visit()
    const refuse = () => {
      throw new Error('SecurityError')
    }
    vi.stubGlobal('sessionStorage', { getItem: refuse, setItem: refuse })
    expect(rememberChristmasGreeting).not.toThrow()
    expect(isChristmasGreetingDue()).toBe(true)
  })
})

describe('the Christmas article', () => {
  it('can be sorted by its date and shows its poster whole', () => {
    expect(hasReadableDate(CHRISTMAS_ARTICLE)).toBe(true)
    expect(coverRatio(CHRISTMAS_ARTICLE.cover_image)).toBeCloseTo(1410 / 2000, 3)
  })

  it('is in the sitemap, whatever the dashboard holds', () => {
    expect(sitePages).toContain(`'/blogs/${CHRISTMAS_ARTICLE.slug}'`)
  })

  it.each([
    ['French', CHRISTMAS_ARTICLE],
    ['English', inEnglish],
  ])('fits in search results in %s', (_, { title, excerpt }) => {
    expect(pageTitle(title, '').length).toBeLessThanOrEqual(MAX_TITLE_LENGTH)
    expect(excerpt.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
  })

  it('is fully translated, paragraph by paragraph', () => {
    const translated = ['title', 'category', 'date', 'excerpt', 'body'] as const
    for (const field of translated) expect(inEnglish[field]).not.toBe(CHRISTMAS_ARTICLE[field])
    expect(articleParagraphs(inEnglish)).toHaveLength(articleParagraphs(CHRISTMAS_ARTICLE).length)
  })

  it('ends on the wish of the poster, quoted in large type', () => {
    const paragraphs = articleParagraphs(CHRISTMAS_ARTICLE)
    expect(pullQuote(paragraphs)).toBe(paragraphs.at(-1))
    expect(paragraphs.at(-1)).toBe(
      "Toute l'équipe Nova Graphik Visu vous souhaite un Noël rempli de joie, de lumière et de moments partagés.",
    )
  })
})

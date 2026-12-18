import { describe, expect, it } from 'vitest'
import {
  countryName,
  describeTrend,
  fillDailyGaps,
  frenchPagePath,
  pageLabel,
  rankCountries,
  rankPages,
  trendPercent,
} from './audience'

describe('frenchPagePath', () => {
  it('keeps a French path', () => {
    expect(frenchPagePath('/grille-tarifaire')).toBe('/grille-tarifaire')
  })

  it('turns an English page into its French path', () => {
    expect(frenchPagePath('/en/pricing')).toBe('/grille-tarifaire')
  })

  it('turns the English home page into the home page', () => {
    expect(frenchPagePath('/en')).toBe('/')
  })

  it('keeps the slug of an English content page', () => {
    expect(frenchPagePath('/en/portfolio/logo-identites')).toBe('/portfolio/logo-identites')
  })

  it('ignores a trailing slash and the query string', () => {
    expect(frenchPagePath('/contact/?utm_source=facebook')).toBe('/contact')
  })
})

describe('pageLabel', () => {
  it('names a known page', () => {
    expect(pageLabel('/grille-tarifaire')).toBe('Grille tarifaire')
  })

  it('names a content page after its kind and slug', () => {
    expect(pageLabel('/portfolio/developpeur-web-web3')).toBe('Projet : Developpeur web web3')
  })

  it('falls back to the path for an unknown page', () => {
    expect(pageLabel('/tarifs')).toBe('/tarifs')
  })
})

describe('rankPages', () => {
  it('merges the French and English versions of a page', () => {
    const ranked = rankPages(
      [
        { path: '/partenaires', pageviews: 24, visitors: 5 },
        { path: '/en/partners', pageviews: 4, visitors: 2 },
      ],
      10,
    )
    expect(ranked).toEqual([{ path: '/partenaires', label: 'Partenaires', pageviews: 28, visitors: 7, share: 1 }])
  })

  it('sorts by page views and keeps the limit', () => {
    const ranked = rankPages(
      [
        { path: '/contact', pageviews: 10, visitors: 4 },
        { path: '/', pageviews: 30, visitors: 12 },
        { path: '/blogs', pageviews: 20, visitors: 2 },
      ],
      2,
    )
    expect(ranked.map((page) => page.path)).toEqual(['/', '/blogs'])
  })

  it('gives each page its part of all the page views', () => {
    const [home] = rankPages(
      [
        { path: '/', pageviews: 30, visitors: 12 },
        { path: '/contact', pageviews: 10, visitors: 4 },
      ],
      1,
    )
    expect(home.share).toBe(0.75)
  })

  it('returns nothing without visits', () => {
    expect(rankPages([], 5)).toEqual([])
  })
})

describe('fillDailyGaps', () => {
  const today = new Date('2026-12-17T15:00:00Z')

  it('gives one entry per day, ending today', () => {
    const filled = fillDailyGaps([], 3, today)
    expect(filled.map((entry) => entry.day)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17'])
  })

  it('puts days without visits at zero and keeps the others', () => {
    const filled = fillDailyGaps([{ day: '2026-12-16', visitors: 4, pageviews: 9 }], 3, today)
    expect(filled).toEqual([
      { day: '2026-12-15', visitors: 0, pageviews: 0 },
      { day: '2026-12-16', visitors: 4, pageviews: 9 },
      { day: '2026-12-17', visitors: 0, pageviews: 0 },
    ])
  })

  it('drops the partial day before the period', () => {
    const filled = fillDailyGaps([{ day: '2026-12-14', visitors: 1, pageviews: 1 }], 3, today)
    expect(filled.every((entry) => entry.visitors === 0)).toBe(true)
  })
})

describe('trendPercent', () => {
  it('measures a rise', () => {
    expect(trendPercent(15, 10)).toBe(50)
  })

  it('measures a fall', () => {
    expect(trendPercent(5, 10)).toBe(-50)
  })

  it('has no trend without a previous period', () => {
    expect(trendPercent(12, 0)).toBeNull()
  })
})

describe('describeTrend', () => {
  it('says how many times more for a big rise', () => {
    expect(describeTrend(50, 7)).toBe('7,1 fois plus')
  })

  it('gives the percentage for a small rise', () => {
    expect(describeTrend(112, 100)).toBe('12 % de plus')
  })

  it('gives the percentage for a fall', () => {
    expect(describeTrend(92, 100)).toBe('8 % de moins')
  })

  it('says when nothing changed', () => {
    expect(describeTrend(40, 40)).toBe('autant')
  })

  it('has nothing to say without a previous period', () => {
    expect(describeTrend(12, 0)).toBeNull()
  })
})

describe('countryName', () => {
  it('names a country in French', () => {
    expect(countryName('TG')).toBe('Togo')
  })

  it('accepts a lowercase code', () => {
    expect(countryName('ci')).toBe('Côte d’Ivoire')
  })

  it('names a missing country', () => {
    expect(countryName(null)).toBe('Pays inconnu')
  })

  it('keeps a code Intl does not know', () => {
    expect(countryName('not-a-code')).toBe('not-a-code')
  })
})

describe('rankCountries', () => {
  const countries = [
    { countryCode: 'US', visitors: 16, pageviews: 30 },
    { countryCode: 'TG', visitors: 27, pageviews: 302 },
    { countryCode: 'CI', visitors: 2, pageviews: 7 },
    { countryCode: 'GB', visitors: 2, pageviews: 2 },
    { countryCode: null, visitors: 3, pageviews: 3 },
  ]

  it('puts the country with the most visitors first', () => {
    const [first] = rankCountries(countries, 10)
    expect(first).toEqual({ code: 'tg', name: 'Togo', visitors: 27, share: 0.54 })
  })

  it('names visitors without a country', () => {
    const unknown = rankCountries(countries, 10).find((country) => country.code === null)
    expect(unknown?.name).toBe('Pays inconnu')
  })

  it('gathers the countries past the limit in « Autres pays »', () => {
    const ranked = rankCountries(countries, 3)
    expect(ranked.map((country) => [country.name, country.visitors])).toEqual([
      ['Togo', 27],
      ['États-Unis', 16],
      ['Autres pays', 7],
    ])
  })

  it('returns nothing without visits', () => {
    expect(rankCountries([], 5)).toEqual([])
  })
})

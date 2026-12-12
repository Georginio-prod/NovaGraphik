import { describe, expect, it } from 'vitest'
import type { PortfolioItem } from './api'
import {
  buildShowcaseSlides,
  pickBackdrops,
  showcaseWord,
  showcaseWordSize,
  slidePosition,
  splitAccent,
  wrapIndex,
} from './hero'

function portfolioItem(overrides: Partial<PortfolioItem>): PortfolioItem {
  return {
    id: 1,
    title: 'Projet',
    slug: 'projet',
    category: 'Logo',
    description: '',
    cover_image: 'https://cdn.example/cover.jpg',
    images: [],
    external_url: '',
    position: 0,
    visible: 1,
    ...overrides,
  }
}

describe('showcaseWord', () => {
  it('keeps a short category whole, in capitals', () => {
    expect(showcaseWord('Web Projet')).toBe('WEB PROJET')
  })

  it('keeps accented capitals', () => {
    expect(showcaseWord('Evènementiel')).toBe('EVÈNEMENTIEL')
  })

  it('drops an admin note written after dots', () => {
    expect(showcaseWord('Motion design....COMING')).toBe('MOTION')
  })

  it('reduces a long category to its first word', () => {
    expect(showcaseWord('Shooting-Photo évènementielle')).toBe('SHOOTING')
  })
})

describe('showcaseWordSize', () => {
  it('caps a short word at the maximum size', () => {
    expect(showcaseWordSize('LOGO')).toBe('min(15vw, 33.75vw, 230px)')
  })

  it('shrinks a long word so it stays on one line', () => {
    expect(showcaseWordSize('EVÈNEMENTIEL')).toBe('min(15vw, 11.25vw, 230px)')
  })
})

describe('buildShowcaseSlides', () => {
  it('makes one slide per category from its first project', () => {
    const items = [
      portfolioItem({ slug: 'logo-a', category: 'Logo' }),
      portfolioItem({ slug: 'logo-b', category: 'Logo' }),
      portfolioItem({ slug: 'flyer-a', category: 'Flyers' }),
    ]

    const slides = buildShowcaseSlides(items, 6)

    expect(slides.map((slide) => slide.slug)).toEqual(['logo-a', 'flyer-a'])
  })

  it('skips projects without an image cover', () => {
    const items = [
      portfolioItem({ slug: 'no-cover', category: 'Logo', cover_image: '' }),
      portfolioItem({ slug: 'video', category: 'Logo', cover_image: 'https://cdn.example/reel.mp4' }),
      portfolioItem({ slug: 'image', category: 'Logo' }),
    ]

    expect(buildShowcaseSlides(items, 6).map((slide) => slide.slug)).toEqual(['image'])
  })

  it('cycles through the charter tones', () => {
    const items = ['A', 'B', 'C', 'D', 'E', 'F'].map((category) => portfolioItem({ slug: category, category }))

    const tones = buildShowcaseSlides(items, 6).map((slide) => slide.tone)

    expect(tones).toEqual(['marine', 'encre', 'sarcelle', 'papier', 'nuit', 'marine'])
  })

  it('stops at the maximum number of slides', () => {
    const items = ['A', 'B', 'C'].map((category) => portfolioItem({ slug: category, category }))

    expect(buildShowcaseSlides(items, 2)).toHaveLength(2)
  })
})

describe('pickBackdrops', () => {
  it('returns distinct image covers up to the maximum', () => {
    const items = [
      portfolioItem({ cover_image: 'https://cdn.example/a.jpg' }),
      portfolioItem({ cover_image: 'https://cdn.example/a.jpg' }),
      portfolioItem({ cover_image: 'https://cdn.example/clip.mov' }),
      portfolioItem({ cover_image: 'https://cdn.example/b.jpg' }),
      portfolioItem({ cover_image: 'https://cdn.example/c.jpg' }),
    ]

    expect(pickBackdrops(items, 2)).toEqual(['https://cdn.example/a.jpg', 'https://cdn.example/b.jpg'])
  })

  it('returns an empty list when no project has a cover', () => {
    expect(pickBackdrops([portfolioItem({ cover_image: '' })], 4)).toEqual([])
  })
})

describe('wrapIndex', () => {
  it('loops forward past the last slide', () => {
    expect(wrapIndex(5, 5)).toBe(0)
  })

  it('loops backward before the first slide', () => {
    expect(wrapIndex(-1, 5)).toBe(4)
  })

  it('returns 0 when there is nothing to show', () => {
    expect(wrapIndex(3, 0)).toBe(0)
  })
})

describe('slidePosition', () => {
  it('places slides before, on and after the active one', () => {
    expect([0, 1, 2].map((index) => slidePosition(index, 1))).toEqual(['past', 'active', 'future'])
  })
})

describe('splitAccent', () => {
  it('isolates the accented word, whatever its case', () => {
    expect(splitAccent("L'essence du Raffinement visuel.", 'raffinement')).toEqual({
      before: "L'essence du ",
      accent: 'Raffinement',
      after: ' visuel.',
    })
  })

  it('leaves a title without the word untouched', () => {
    expect(splitAccent('Donnons vie à votre marque.', 'raffinement')).toEqual({
      before: 'Donnons vie à votre marque.',
      accent: '',
      after: '',
    })
  })
})

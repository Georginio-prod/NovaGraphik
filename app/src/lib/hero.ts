import type { PortfolioItem } from './api'
import { isVideoUrl } from './media'

// Pure helpers behind the two motion heroes: the living home hero (portfolio
// covers cross-fading behind the title) and the editorial portfolio hero (one
// slide per category, a giant word behind a floating visual).

/** Charter tones a showcase slide repaints the portfolio hero with, in order. */
export const SHOWCASE_TONES = ['marine', 'encre', 'sarcelle', 'papier', 'nuit'] as const
export type ShowcaseTone = (typeof SHOWCASE_TONES)[number]

export interface ShowcaseSlide {
  slug: string
  title: string
  category: string
  /** The category set as the giant decorative word. */
  word: string
  cover: string
  tone: ShowcaseTone
}

export type SlidePosition = 'past' | 'active' | 'future'

export interface AccentedText {
  before: string
  accent: string
  after: string
}

// Categories longer than this are reduced to their first word for the giant
// type ("Shooting-Photo évènementielle" → "SHOOTING").
const MAX_WORD_LENGTH = 12
// Admin notes appended after dots ("Motion design....COMING") are not shown.
const TRAILING_NOTE = /\.{2,}.*$/
const WORD_SEPARATOR = /[\s-]+/

// The giant word fills at most ~92 % of the viewport width: Cormorant capitals
// average 0.68 em, so 92 / 0.68 ≈ 135 vw shared between the letters.
const WORD_WIDTH_BUDGET_VW = 135
const WORD_MAX_VW = 15
const WORD_MAX_PX = 230

export function showcaseWord(category: string): string {
  const label = category.replace(TRAILING_NOTE, '').trim()
  const word = label.length <= MAX_WORD_LENGTH ? label : label.split(WORD_SEPARATOR)[0]
  return word.toLocaleUpperCase('fr-FR')
}

/** CSS font-size that keeps a giant word on one line across the viewport. */
export function showcaseWordSize(word: string): string {
  const perLetterVw = WORD_WIDTH_BUDGET_VW / Math.max(word.length, 1)
  return `min(${WORD_MAX_VW}vw, ${perLetterVw.toFixed(2)}vw, ${WORD_MAX_PX}px)`
}

function hasImageCover({ cover_image }: Pick<PortfolioItem, 'cover_image'>): boolean {
  return Boolean(cover_image) && !isVideoUrl(cover_image)
}

/** One slide per category: the first project of each category that has an image cover. */
export function buildShowcaseSlides(items: PortfolioItem[], maxSlides: number): ShowcaseSlide[] {
  const firstByCategory = new Map<string, PortfolioItem>()
  for (const item of items) {
    if (item.category && hasImageCover(item) && !firstByCategory.has(item.category)) {
      firstByCategory.set(item.category, item)
    }
  }
  return [...firstByCategory.values()].slice(0, maxSlides).map((item, index) => ({
    slug: item.slug,
    title: item.title,
    category: item.category,
    word: showcaseWord(item.category),
    cover: item.cover_image,
    tone: SHOWCASE_TONES[index % SHOWCASE_TONES.length],
  }))
}

/** The first distinct image covers, used as the home hero's cross-fading backdrop. */
export function pickBackdrops(items: PortfolioItem[], maxBackdrops: number): string[] {
  const covers = items.filter(hasImageCover).map((item) => item.cover_image)
  return [...new Set(covers)].slice(0, maxBackdrops)
}

/** Keeps a carousel index inside [0, count), looping in both directions. */
export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0
  return ((index % count) + count) % count
}

export function slidePosition(index: number, activeIndex: number): SlidePosition {
  if (index === activeIndex) return 'active'
  return index < activeIndex ? 'past' : 'future'
}

/** Splits a title around its accented word (case-insensitive), for the lime italic. */
export function splitAccent(text: string, accentWord: string): AccentedText {
  const start = text.toLocaleLowerCase('fr-FR').indexOf(accentWord.toLocaleLowerCase('fr-FR'))
  if (!accentWord || start < 0) return { before: text, accent: '', after: '' }
  const end = start + accentWord.length
  return { before: text.slice(0, start), accent: text.slice(start, end), after: text.slice(end) }
}

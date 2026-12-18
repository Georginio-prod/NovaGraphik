import type { Article } from './api'
import { parseFrenchDate } from './frenchDate'

// The blog lists articles newest first and filters them by category. Article
// dates are French labels typed in /espace-nova/blogs (see frenchDate.ts); the English
// site shows translated dates, so the order always comes from the French rows.

type DatedArticle = Pick<Article, 'id' | 'date'>

/**
 * `articles` newest first, by the date of their French row in `frenchArticles`.
 * Articles with an unreadable date keep their admin order, after the dated ones.
 */
export function sortNewestFirst<T extends Pick<Article, 'id'>>(articles: T[], frenchArticles: readonly DatedArticle[]): T[] {
  const frenchDates = new Map(frenchArticles.map(({ id, date }) => [id, parseFrenchDate(date)]))
  return articles
    .map((article) => ({ article, time: frenchDates.get(article.id) ?? Number.NaN }))
    .sort((a, b) => sortKey(b.time) - sortKey(a.time))
    .map(({ article }) => article)
}

export function hasReadableDate({ date }: Pick<Article, 'date'>): boolean {
  return !Number.isNaN(parseFrenchDate(date))
}

/** Each category once, in order of first appearance. */
export function articleCategories(articles: Article[]): string[] {
  const categories = articles.map(({ category }) => category.trim()).filter(Boolean)
  return [...new Set(categories)]
}

/** The articles of `category`, or all of them when no category is chosen. */
export function filterByCategory(articles: Article[], category: string | null): Article[] {
  if (category === null) return articles
  return articles.filter((article) => article.category.trim() === category)
}

function sortKey(time: number): number {
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time
}

/** An article laid out like a newspaper page around its photo. */
export interface NewspaperLayout {
  /** Paragraphs in the column left of the photo. */
  left: string[]
  /** Paragraphs in the column right of the photo. */
  right: string[]
  /** What does not fit beside the photo, across the page below it. */
  below: string[]
}

/** Most text a column beside the photo holds before the rest goes below it. */
const SIDE_COLUMN_MAX_CHARS = 900
const SENTENCE_END = /(?<=[.!?…»])\s+/

/**
 * Shares an article's paragraphs out like a newspaper: about as much text in
 * the column on each side of the photo (half the article each, up to
 * SIDE_COLUMN_MAX_CHARS), then the rest across the page below. A paragraph may
 * carry on from one column to the next, cut between two sentences.
 */
export function newspaperLayout(paragraphs: readonly string[]): NewspaperLayout {
  const sentences = paragraphs.flatMap((paragraph, paragraphIndex) =>
    paragraph
      .split(SENTENCE_END)
      .filter(Boolean)
      .map((text) => ({ text, paragraphIndex })),
  )
  const totalChars = sentences.reduce((sum, { text }) => sum + text.length, 0)
  const sideBudget = Math.min(Math.ceil(totalChars / 2), SIDE_COLUMN_MAX_CHARS)

  const parts: { text: string; paragraphIndex: number }[][] = [[], [], []]
  let part = 0
  let partChars = 0
  for (const sentence of sentences) {
    // Moves on to the next column at the sentence break closest to the budget.
    if (part < 2 && partChars > 0 && partChars + sentence.text.length / 2 > sideBudget) {
      part += 1
      partChars = 0
    }
    parts[part]!.push(sentence)
    partChars += sentence.text.length
  }

  const toParagraphs = (part: { text: string; paragraphIndex: number }[]) =>
    part.reduce<{ index: number; texts: string[] }[]>((grouped, { text, paragraphIndex }) => {
      const last = grouped.at(-1)
      if (last?.index === paragraphIndex) last.texts.push(text)
      else grouped.push({ index: paragraphIndex, texts: [text] })
      return grouped
    }, []).map(({ texts }) => texts.join(' '))

  const [left, right, below] = parts.map(toParagraphs)
  return { left: left!, right: right!, below: below! }
}

/** Bounds of a sentence worth quoting at the foot of an article. */
const PULL_QUOTE_MIN_CHARS = 40
const PULL_QUOTE_MAX_CHARS = 180

/**
 * The take-away quoted at the foot of an article: its last statement long enough
 * to stand alone, skipping a closing question or call ("Parlons-en."). Null when
 * the article has none.
 */
export function pullQuote(paragraphs: readonly string[]): string | null {
  const sentences = paragraphs.flatMap((paragraph) => paragraph.split(SENTENCE_END)).map((sentence) => sentence.trim())
  const quote = [...sentences]
    .reverse()
    .find(
      (sentence) =>
        sentence.length >= PULL_QUOTE_MIN_CHARS && sentence.length <= PULL_QUOTE_MAX_CHARS && !sentence.endsWith('?'),
    )
  return quote ?? null
}

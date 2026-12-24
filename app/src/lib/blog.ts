import type { Article } from './api'
import { CHRISTMAS_ARTICLE } from './christmas'
import { parseFrenchDate } from './frenchDate'
import { aspectCss } from './media'

// The blog lists articles newest first and filters them by category. Article
// dates are French labels typed in /espace-nova/blogs (see frenchDate.ts); the English
// site shows translated dates, so the order always comes from the French rows.

type DatedArticle = Pick<Article, 'id' | 'date'>

/** Articles kept in the code. Their negative ids never meet a stored row's. */
const CODE_ARTICLES: readonly Article[] = [CHRISTMAS_ARTICLE]

/**
 * The articles to show: those of the code and the dashboard's. A dashboard
 * article at the same address takes the place of the code's. Nothing is added to
 * an empty list: the articles are not loaded yet.
 */
export function completeArticles(stored: readonly Article[]): Article[] {
  if (!stored.length) return []
  const known = new Set(stored.map(({ slug }) => slug))
  return [...CODE_ARTICLES.filter(({ slug }) => !known.has(slug)), ...stored]
}

/** The article of the code at this address, or null. */
export function codeArticle(slug: string): Article | null {
  return CODE_ARTICLES.find((article) => article.slug === slug) ?? null
}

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

/** Category and date, above an article's title. */
export function articleEyebrow({ category, date }: Pick<Article, 'category' | 'date'>): string {
  return [category, date].map((part) => part.trim()).filter(Boolean).join(' · ')
}

/** An article's text, cut at its blank lines. */
export function articleParagraphs({ body }: Pick<Article, 'body'>): string[] {
  return (body || '').split(/\r?\n\s*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
}

/** Format of a cover that does not say its own (width / height). */
const COVER_RATIO_DEFAULT = 5 / 6
/** Beside the text, a cover goes from a poster (A4 upright) to a square; the rest is cropped. */
const COVER_RATIO_MIN = 0.7
const COVER_RATIO_MAX = 1

/** Width / height of the frame that shows a cover beside the article's text. */
export function coverRatio(coverUrl: string | undefined | null): number {
  const [width, height] = aspectCss(coverUrl).split('/').map(Number)
  if (!width || !height) return COVER_RATIO_DEFAULT
  return Math.min(Math.max(width / height, COVER_RATIO_MIN), COVER_RATIO_MAX)
}

const SENTENCE_END = /(?<=[.!?…»])\s+/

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

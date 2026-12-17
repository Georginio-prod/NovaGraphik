import type { Article } from './api'
import { parseFrenchDate } from './frenchDate'

// The blog lists articles newest first and filters them by category. Article
// dates are French labels typed in /admin/blogs (see frenchDate.ts); the English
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

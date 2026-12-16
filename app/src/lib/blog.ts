import type { Article } from './api'
import { parseFrenchDate } from './frenchDate'

// The blog lists articles newest first and filters them by category. Article
// dates are French labels typed in /admin/blogs (see frenchDate.ts).

export const ALL_CATEGORIES = 'Tous'

/** Newest first; articles with an unreadable date keep their admin order, after the dated ones. */
export function sortNewestFirst<T extends Pick<Article, 'date'>>(articles: T[]): T[] {
  return articles
    .map((article) => ({ article, time: parseFrenchDate(article.date) }))
    .sort((a, b) => sortKey(b.time) - sortKey(a.time))
    .map(({ article }) => article)
}

export function hasReadableDate({ date }: Pick<Article, 'date'>): boolean {
  return !Number.isNaN(parseFrenchDate(date))
}

/** "Tous" then each category in order of first appearance. */
export function articleCategories(articles: Article[]): string[] {
  const categories = articles.map(({ category }) => category.trim()).filter(Boolean)
  return [ALL_CATEGORIES, ...new Set(categories)]
}

export function filterByCategory(articles: Article[], category: string): Article[] {
  if (category === ALL_CATEGORIES) return articles
  return articles.filter((article) => article.category.trim() === category)
}

function sortKey(time: number): number {
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time
}

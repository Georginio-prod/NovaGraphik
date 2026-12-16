import type { Article } from './api'

// The blog lists articles newest first and filters them by category. Article
// dates are free text typed in /admin/blogs ("06 juin 2026", "15 déc. 2026").

export const ALL_CATEGORIES = 'Tous'

const MONTH_INDEX: Record<string, number> = {
  janv: 0, janvier: 0,
  fevr: 1, fev: 1, fevrier: 1,
  mars: 2,
  avr: 3, avril: 3,
  mai: 4,
  juin: 5,
  juil: 6, juillet: 6,
  aout: 7,
  sept: 8, septembre: 8,
  oct: 9, octobre: 9,
  nov: 10, novembre: 10,
  dec: 11, decembre: 11,
}

const DATE_PATTERN = /^(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})$/

/** Timestamp of a French date label, or NaN when the label can't be read. */
export function parseArticleDate(label: string): number {
  const match = withoutAccents(label.trim().toLowerCase()).match(DATE_PATTERN)
  if (!match) return Number.NaN
  const [, day, month, year] = match
  const monthIndex = MONTH_INDEX[month]
  return monthIndex === undefined ? Number.NaN : Date.UTC(Number(year), monthIndex, Number(day))
}

/** Newest first; articles with an unreadable date keep their admin order, after the dated ones. */
export function sortNewestFirst(articles: Article[]): Article[] {
  const dated = articles.map((article) => ({ article, time: parseArticleDate(article.date) }))
  return dated
    .sort((a, b) => sortKey(b.time) - sortKey(a.time))
    .map(({ article }) => article)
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

function withoutAccents(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

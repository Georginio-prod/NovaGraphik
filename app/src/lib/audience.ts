import { localePath } from '@/i18n/locales'

// The public site's audience as the `site-stats` Edge Function returns it
// (PostHog $pageview events of novagraphikvisu.com), and how the dashboard
// reads it: one row per page whatever its language, named in plain words.

export const AUDIENCE_PERIODS = [7, 30, 90] as const
export type AudiencePeriod = (typeof AUDIENCE_PERIODS)[number]

export interface AudienceTotals {
  visitors: number
  pageviews: number
  sessions: number
  previousVisitors: number
  previousPageviews: number
}

export interface DailyAudience {
  /** UTC day, YYYY-MM-DD. */
  day: string
  visitors: number
  pageviews: number
}

export interface PageAudience {
  path: string
  pageviews: number
  visitors: number
}

export interface SiteAudience {
  days: AudiencePeriod
  totals: AudienceTotals
  daily: DailyAudience[]
  pages: PageAudience[]
}

export interface RankedPage extends PageAudience {
  label: string
  /** Part of all the period's page views, from 0 to 1. */
  share: number
}

const PAGE_LABELS: Record<string, string> = {
  '/': 'Accueil',
  '/portfolios': 'Portfolios',
  '/blogs': 'Blog',
  '/promotions': 'Promotions',
  '/contact': 'Contact',
  '/partenaires': 'Partenaires',
  '/grille-tarifaire': 'Grille tarifaire',
  '/site-web-vtc': 'Site web VTC',
  '/faq': 'FAQ',
  '/politique-de-confidentialite': 'Politique de confidentialité',
}

// Pages made from CMS content: /portfolio/<slug> and the like.
const CONTENT_PAGE_KINDS: Record<string, string> = {
  portfolio: 'Projet',
  blogs: 'Article',
  equipe: 'Équipe',
  promotions: 'Promotion',
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000

/** The French spelling of a visited path, so /en/pricing and /grille-tarifaire count as one page. */
export function frenchPagePath(path: string): string {
  const pathname = path.split(/[?#]/)[0]
  const withoutTrailingSlash = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return localePath(withoutTrailingSlash || '/', 'fr')
}

/** « Grille tarifaire », « Projet : Logo identites »… or the path itself when the page is unknown. */
export function pageLabel(frenchPath: string): string {
  const knownPage = PAGE_LABELS[frenchPath]
  if (knownPage) return knownPage

  const [kind, slug, ...rest] = frenchPath.split('/').filter(Boolean)
  const contentKind = CONTENT_PAGE_KINDS[kind]
  const isContentPage = contentKind && slug && rest.length === 0
  return isContentPage ? `${contentKind} : ${humanizeSlug(slug)}` : frenchPath
}

function humanizeSlug(slug: string): string {
  const words = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * The most viewed pages, French and English versions merged. A visitor who
 * read both versions counts twice in `visitors`: PostHog only gives unique
 * visitors per URL.
 */
export function rankPages(pages: PageAudience[], limit: number): RankedPage[] {
  const merged = new Map<string, PageAudience>()
  for (const { path, pageviews, visitors } of pages) {
    const frenchPath = frenchPagePath(path)
    const known = merged.get(frenchPath)
    merged.set(frenchPath, {
      path: frenchPath,
      pageviews: (known?.pageviews ?? 0) + pageviews,
      visitors: (known?.visitors ?? 0) + visitors,
    })
  }

  const totalPageviews = pages.reduce((sum, page) => sum + page.pageviews, 0)
  return [...merged.values()]
    .sort((a, b) => b.pageviews - a.pageviews)
    .slice(0, limit)
    .map((page) => ({ ...page, label: pageLabel(page.path), share: totalPageviews ? page.pageviews / totalPageviews : 0 }))
}

/** One entry per day of the period, ending `today`, days without visits at zero. */
export function fillDailyGaps(daily: DailyAudience[], days: number, today: Date): DailyAudience[] {
  const byDay = new Map(daily.map((entry) => [entry.day, entry]))
  const lastDay = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  return Array.from({ length: days }, (_, index) => {
    const day = new Date(lastDay - (days - 1 - index) * MILLISECONDS_PER_DAY).toISOString().slice(0, 10)
    return byDay.get(day) ?? { day, visitors: 0, pageviews: 0 }
  })
}

/** Change from the previous period, in percent; null when there was nothing to compare with. */
export function trendPercent(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

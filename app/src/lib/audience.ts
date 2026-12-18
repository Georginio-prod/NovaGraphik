import { localePath } from '@/i18n/locales'

// The public site's audience as the `site-stats` Edge Function returns it
// (PostHog $pageview events of novagraphikvisu.com), and how the dashboard
// reads it: one row per page whatever its language, named in plain words.

export const AUDIENCE_PERIODS = [1, 7, 30, 90] as const
export type AudiencePeriod = (typeof AUDIENCE_PERIODS)[number]

/** The one-day period covers the last 24 hours and is drawn hour by hour. */
export const ONE_DAY: AudiencePeriod = 1

interface PeriodWords {
  /** Period button. */
  button: string
  /** Opens the summary: « Ces 30 derniers jours, … ». */
  during: string
  /** The period just before, for the trends: « … que les 30 jours d'avant ». */
  before: string
}

export const PERIOD_WORDS: Record<AudiencePeriod, PeriodWords> = {
  1: { button: '24 heures', during: 'Ces dernières 24 heures', before: "les 24 heures d'avant" },
  7: { button: '7 jours', during: 'Ces 7 derniers jours', before: "les 7 jours d'avant" },
  30: { button: '30 jours', during: 'Ces 30 derniers jours', before: "les 30 jours d'avant" },
  90: { button: '90 jours', during: 'Ces 90 derniers jours', before: "les 90 jours d'avant" },
}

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

export interface HourlyAudience {
  /** Start of the UTC hour, ISO 8601 (2026-12-17T14:00:00Z). */
  hour: string
  visitors: number
  pageviews: number
}

export interface PageAudience {
  path: string
  pageviews: number
  visitors: number
}

export interface CountryAudience {
  /** ISO 3166 code from PostHog's GeoIP, null when the address gave no country. */
  countryCode: string | null
  visitors: number
  pageviews: number
}

export interface SiteAudience {
  days: AudiencePeriod
  totals: AudienceTotals
  /** Day by day; empty for the one-day period. */
  daily: DailyAudience[]
  /** Hour by hour; only for the one-day period. */
  hourly: HourlyAudience[]
  pages: PageAudience[]
  countries: CountryAudience[]
}

export interface RankedCountry {
  /** Lowercase ISO code, for the flag; null for « Pays inconnu » and « Autres pays ». */
  code: string | null
  name: string
  visitors: number
  /** Part of all the period's visitors, from 0 to 1. */
  share: number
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

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000
const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR
const HOURS_PER_DAY = 24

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

/** One entry per hour of the last 24, ending with the hour `now` is in, hours without visits at zero. */
export function fillHourlyGaps(hourly: HourlyAudience[], now: Date): HourlyAudience[] {
  const byHour = new Map(hourly.map((entry) => [Date.parse(entry.hour), entry]))
  const currentHour = Math.floor(now.getTime() / MILLISECONDS_PER_HOUR) * MILLISECONDS_PER_HOUR
  return Array.from({ length: HOURS_PER_DAY }, (_, index) => {
    const start = currentHour - (HOURS_PER_DAY - 1 - index) * MILLISECONDS_PER_HOUR
    return byHour.get(start) ?? { hour: new Date(start).toISOString().replace('.000Z', 'Z'), visitors: 0, pageviews: 0 }
  })
}

/** Change from the previous period, in percent; null when there was nothing to compare with. */
export function trendPercent(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

// From this ratio on, « 3 fois plus » reads better than « +200 % ».
const MULTIPLE_FROM_RATIO = 2

/**
 * The change from the previous period in plain words: « 7 fois plus »,
 * « 12 % de plus », « 8 % de moins », « autant ». Null when there was nothing
 * to compare with.
 */
export function describeTrend(current: number, previous: number): string | null {
  const percent = trendPercent(current, previous)
  if (percent === null) return null
  if (percent === 0) return 'autant'
  const ratio = current / previous
  if (ratio >= MULTIPLE_FROM_RATIO) return `${formatDecimal(ratio)} fois plus`
  return percent > 0 ? `${percent} % de plus` : `${-percent} % de moins`
}

function formatDecimal(value: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)
}

const UNKNOWN_COUNTRY = 'Pays inconnu'
const OTHER_COUNTRIES = 'Autres pays'
const countryNames = new Intl.DisplayNames(['fr'], { type: 'region' })

/** « Togo », « États-Unis »… from an ISO code; « Pays inconnu » without one. */
export function countryName(countryCode: string | null): string {
  if (!countryCode) return UNKNOWN_COUNTRY
  try {
    return countryNames.of(countryCode.toUpperCase()) ?? countryCode
  } catch {
    return countryCode // Not a region code Intl knows.
  }
}

/** The countries with the most visitors; the rest are gathered in « Autres pays ». */
export function rankCountries(countries: CountryAudience[], limit: number): RankedCountry[] {
  const totalVisitors = countries.reduce((sum, country) => sum + country.visitors, 0)
  const shareOf = (visitors: number) => (totalVisitors ? visitors / totalVisitors : 0)
  const sorted = [...countries].sort((a, b) => b.visitors - a.visitors)
  const hasOthers = sorted.length > limit
  const shown = hasOthers ? sorted.slice(0, limit - 1) : sorted

  const ranked: RankedCountry[] = shown.map(({ countryCode, visitors }) => ({
    code: countryCode?.toLowerCase() ?? null,
    name: countryName(countryCode),
    visitors,
    share: shareOf(visitors),
  }))
  if (!hasOthers) return ranked

  const otherVisitors = sorted.slice(limit - 1).reduce((sum, country) => sum + country.visitors, 0)
  return [...ranked, { code: null, name: OTHER_COUNTRIES, visitors: otherVisitors, share: shareOf(otherVisitors) }]
}

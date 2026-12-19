import ENGLISH_SEGMENTS from './english-segments.json'
import { DASHBOARD_PATH } from '@/lib/dashboardPaths'

// Supported languages and the URL scheme that carries them.
// ----------------------------------------------------------------------------
// French is the default and keeps the historical, unprefixed URLs. English
// lives under /en, with English words for the page segments
// (/grille-tarifaire → /en/pricing). Content slugs (/portfolio/<slug>) are
// shared by both languages.

export const LOCALES = ['fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'fr'

/** BCP 47 tags, for Intl formatting. */
export const LOCALE_TAGS: Record<Locale, string> = { fr: 'fr-FR', en: 'en-US' }

/**
 * Language offered to readers of neither French nor English (hreflang "x-default").
 * The alternates name languages without a country, so that search engines offer
 * them everywhere: "fr-FR" would leave out Belgium or Switzerland.
 */
export const INTERNATIONAL_LOCALE: Locale = 'en'

/** Open Graph locale codes. */
export const OG_LOCALES: Record<Locale, string> = { fr: 'fr_FR', en: 'en_US' }

const EN_SEGMENT = 'en'
const EN_PREFIX = `/${EN_SEGMENT}`

// First path segment of each page whose English URL uses an English word
// (a JSON file, so the build scripts read the same list).
const EN_SEGMENTS: Record<string, string> = ENGLISH_SEGMENTS
const FR_SEGMENTS: Record<string, string> = Object.fromEntries(
  Object.entries(EN_SEGMENTS).map(([fr, en]) => [en, fr]),
)

// Areas that exist in one language only (the French back office).
const UNTRANSLATED_AREAS = [DASHBOARD_PATH]

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale)
}

/** Language of a site path: "/en/…" is English, anything else French. */
export function localeFromPath(path: string): Locale {
  return firstSegment(splitPath(path).pathname) === EN_SEGMENT ? 'en' : DEFAULT_LOCALE
}

/**
 * The same page in `locale`, from a path written in either language:
 * localePath('/grille-tarifaire', 'en') → '/en/pricing'. External links,
 * in-page anchors and the back office are returned unchanged.
 */
export function localePath(path: string, locale: Locale): string {
  if (!isSitePath(path)) return path
  const { pathname, suffix } = splitPath(path)
  if (UNTRANSLATED_AREAS.some((area) => pathname === area || pathname.startsWith(`${area}/`))) return path

  const segments = frenchSegments(pathname)
  if (locale === DEFAULT_LOCALE) return `/${segments.join('/')}${suffix}`

  const [first, ...rest] = segments
  const englishSegments = first ? [EN_SEGMENTS[first] ?? first, ...rest] : []
  return `${[EN_PREFIX, ...englishSegments].join('/')}${suffix}`
}

function isSitePath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//')
}

function splitPath(path: string): { pathname: string; suffix: string } {
  const suffixStart = path.search(/[?#]/)
  return suffixStart < 0
    ? { pathname: path, suffix: '' }
    : { pathname: path.slice(0, suffixStart), suffix: path.slice(suffixStart) }
}

function firstSegment(pathname: string): string | undefined {
  return pathname.split('/').find(Boolean)
}

/** The path's segments as French URLs spell them, without the /en prefix. */
function frenchSegments(pathname: string): string[] {
  const segments = pathname.split('/').filter(Boolean)
  if (segments[0] !== EN_SEGMENT) return segments
  const [first, ...rest] = segments.slice(1)
  return first ? [FR_SEGMENTS[first] ?? first, ...rest] : []
}

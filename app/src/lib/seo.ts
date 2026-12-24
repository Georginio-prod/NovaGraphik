// Central SEO configuration & helpers.
// ----------------------------------------------------------------------------
// The app is a Vue SPA, so per-page <title>/<meta> are managed at runtime with
// unhead (see composables/useSeo). These constants and builders provide the
// brand defaults, absolute URLs and JSON-LD structured data shared by the pages.
import { SITE_URL } from '@/lib/site'

export { SITE_URL }

/** Brand name used in titles and structured data. */
export const SITE_NAME = 'Nova Graphik Visu'

/** Default Open Graph image (1200×630, in app/public). */
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-cover.jpg`

// Google cuts longer titles and descriptions in its results.
export const MAX_TITLE_LENGTH = 65
export const MAX_DESCRIPTION_LENGTH = 160

const SCHEMA_CONTEXT = 'https://schema.org'
const ORGANIZATION_ID = `${SITE_URL}/#organization`

// The agency works remotely with clients anywhere; these are its main markets.
const AREAS_SERVED = [
  { '@type': 'Country', name: 'Togo' },
  { '@type': 'Country', name: 'France' },
  { '@type': 'Continent', name: 'Europe' },
  { '@type': 'Continent', name: 'Africa' },
]

export type JsonLd = Record<string, unknown>

/** Build an absolute canonical URL from a route path (e.g. "/portfolios"). */
export function absoluteUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${clean}`
}

/** A shared image's full URL: the site's own images ("/assets/…") need its domain. */
export function sharedImageUrl(image: string | undefined): string {
  if (!image) return DEFAULT_OG_IMAGE
  return image.startsWith('/') ? absoluteUrl(image) : image
}

/**
 * Compose a full <title>: "Page | Nova Graphik Visu". The home page has no page
 * title and uses the brand with its tagline ("Nova Graphik Visu | <homeTagline>").
 * A long title (an article's) goes without the brand rather than being cut.
 */
export function pageTitle(title: string | undefined, homeTagline: string): string {
  const ownTitle = title?.trim()
  if (!ownTitle) return `${SITE_NAME} | ${homeTagline}`
  const brandedTitle = `${ownTitle} | ${SITE_NAME}`
  return brandedTitle.length <= MAX_TITLE_LENGTH ? brandedTitle : ownTitle
}

/** CMS text as a meta description: on one line, cut between two words when too long. */
export function metaDescription(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= MAX_DESCRIPTION_LENGTH) return line
  const roomForText = MAX_DESCRIPTION_LENGTH - '…'.length
  const lastSpace = line.lastIndexOf(' ', roomForText)
  const end = lastSpace > 0 ? lastSpace : roomForText
  return `${line.slice(0, end).replace(/[\s,;:.]+$/, '')}…`
}

/** The agency, described on every page. */
export function organizationJsonLd(opts: {
  description: string
  email?: string
  phone?: string
  /** "City, Country", as typed in the dashboard settings. */
  location?: string
  sameAs?: string[]
}): JsonLd {
  const sameAs = (opts.sameAs ?? []).filter(Boolean)
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE_NAME,
    url: absoluteUrl('/'),
    logo: `${SITE_URL}/icon-192.png`,
    image: DEFAULT_OG_IMAGE,
    description: opts.description,
    areaServed: AREAS_SERVED,
    ...(opts.email ? { email: opts.email } : {}),
    ...(opts.phone ? { telephone: opts.phone } : {}),
    ...(opts.location ? { address: postalAddress(opts.location) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  }
}

function postalAddress(location: string): JsonLd {
  const [city, country] = location.split(',').map((part) => part.trim())
  return {
    '@type': 'PostalAddress',
    addressLocality: city,
    ...(country ? { addressCountry: country } : {}),
  }
}

export function blogPostingJsonLd(article: {
  title: string
  description: string
  path: string
  language: string
  image?: string
  /** "2026-12-15"; left out when unknown. */
  datePublished?: string
}): JsonLd {
  const url = absoluteUrl(article.path)
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    inLanguage: article.language,
    url,
    mainEntityOfPage: url,
    image: sharedImageUrl(article.image),
    author: { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') },
    publisher: { '@id': ORGANIZATION_ID },
    ...(article.datePublished ? { datePublished: article.datePublished } : {}),
  }
}

/** The page's place in the site, from the home page down to the page itself. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]): JsonLd {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  }
}

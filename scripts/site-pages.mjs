// What the build scripts (sitemap, prerender) know of the site's pages.
// Mirrors app/src/i18n/locales.ts and app/src/router.ts, reading the same
// segment list: the scripts run on plain Node and cannot import the app's
// TypeScript on every build host.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const EN_SEGMENTS = JSON.parse(
  readFileSync(resolve(__dirname, '../app/src/i18n/english-segments.json'), 'utf8'),
)

export const SITE_URL = 'https://novagraphikvisu.com'

/** French paths of the pages that exist whatever the CMS holds. */
export const STATIC_PAGES = [
  '/', '/portfolios', '/blogs', '/promotions', '/contact', '/partenaires', '/grille-tarifaire',
  '/location', '/site-web-vtc', '/faq', '/politique-de-confidentialite',
  // The article kept in the code (app/src/lib/christmas.ts).
  '/blogs/joyeux-noel-2026',
]

/** English URL of a French site path: "/grille-tarifaire" → "/en/pricing". */
export function englishPath(frenchPath) {
  const [first, ...rest] = frenchPath.split('/').filter(Boolean)
  if (!first) return '/en'
  return ['/en', EN_SEGMENTS[first] ?? first, ...rest].join('/')
}
